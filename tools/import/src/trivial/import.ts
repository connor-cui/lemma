// pnpm content:import --source trivial — the local Trivial data set (github.com/vqbc/trivial,
// public/data: AoPS Wiki contest pages pre-rendered to HTML with \( \) math, plus tournament
// problem sets) → CONTENT_DIR (default content/). Nothing is fetched: the data set was cloned by
// hand into content-inbox/trivial/. Writes the same files as the AoPS page importer:
//   exams/<exam_id>.yaml, keys/<exam_id>.yaml (grade aops_import), contest/<exam_id>/<n>.yaml,
//   contest/<exam_id>/img/<sha256>.png (figures copied byte for byte)
// plus build/import-report.{md,json}: counts per contest and year, every skipped problem with its
// reason, every KaTeX failure, the duplicates found and which record is canonical.
//
// Community solutions in the data are never read into the content: problems link to their source.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import {
  AOPS_WIKI_BASE,
  answerFormatFor,
  CONTEST_LABEL,
  type Contest,
  type ContestProblem,
  ContestProblemSchema,
  type Exam,
  ExamSchema,
  examIdFor,
  examLabel,
  GrantsFileSchema,
  isProofContest,
  isTournament,
  isValidExam,
  type ProblemAnswerFormat,
  parseYaml,
  timeLimitSeconds,
} from '@trainer/content-schema';
import { renderRich, runChecks, validAnswer } from '@trainer/render';
import { stringify } from 'yaml';
import { parseHtml } from '../aops/html';
import {
  bootstrap,
  ensureDecisionGrants,
  examYaml,
  IMO_GRANT,
  MAA_GRANT,
  readImage,
  readYamlIf,
  today,
  within,
  writeText,
  yamlText,
} from '../aops/import';
import { identifyTitle } from '../aops/page';
import { type ParsedProblem, type ProblemFailure, parseKeyItem, parseSection } from '../aops/parse';
import { loadContent } from '../content';
import { gateTierB, gateTierC } from '../gate';
import { statementHashOf } from '../hash';
import { appendIds } from '../idx';
import { BUILD_DIR, posixRel, REPO_ROOT } from '../paths';
import { yieldToLoop } from '../report';
import { repairSource } from './repair';

export const TRIVIAL_IMPORTER_ID = 'lemma-trivial-import/1';
export const DEFAULT_DATA = 'content-inbox/trivial/public/data';

/** Tournament organisations in the data set: contest id, label prefix in the test name, rights holder. */
export const TOURNAMENTS: readonly { contest: Contest; prefix: string; holder: string }[] = [
  { contest: 'hmmt', prefix: 'HMMT', holder: 'Harvard-MIT Mathematics Tournament' },
  { contest: 'pumac', prefix: 'PUMaC', holder: 'Princeton University Mathematics Competition' },
  { contest: 'smt', prefix: 'SMT', holder: 'Stanford Math Tournament' },
  { contest: 'bmt', prefix: 'BMT', holder: 'Berkeley Math Tournament' },
  { contest: 'cmimc', prefix: 'CMIMC', holder: 'Carnegie Mellon Informatics and Mathematics Competition' },
  { contest: 'cmm', prefix: 'CMM', holder: 'Caltech Math Meet' },
  { contest: 'cmwmc', prefix: 'CMWMC', holder: "Carnegie Mellon Women's Mathematics Competition" },
  { contest: 'dmm', prefix: 'DMM', holder: 'Duke Math Meet' },
  {
    contest: 'mmaths',
    prefix: 'MMATHS',
    holder: 'Math Majors of America Tournament for High Schools (Yale)',
  },
  { contest: 'gim', prefix: 'GiM', holder: 'Girls in Math at Yale' },
];

export function tournamentGrant(contest: Contest): string {
  return `${contest}-official`;
}

export interface TrivialOptions {
  /** The data folder (with aops/ and tournaments/). Default content-inbox/trivial/public/data. */
  data?: string;
  out?: string;
  reportDir?: string;
  date?: string;
  dryRun?: boolean;
  quiet?: boolean;
  bootstrap?: boolean;
  /** Audit (d) problem counts (default true; unit tests with small synthetic tests turn it off). */
  auditCounts?: boolean;
  /** Skip the post-import check and gate run (faster; the report then has no "blocked" counts). */
  skipChecks?: boolean;
  /** Parse cache folder (default build/trivial-cache): makes an interrupted import resumable. */
  cacheDir?: string;
}

/**
 * Per-test parse cache. Bump CACHE_VERSION whenever parsing, KaTeX checks or figure handling
 * change, so stale results are never reused. The key is the test file's sha256.
 */
const CACHE_VERSION = `${TRIVIAL_IMPORTER_ID}+cache-3`;

/**
 * mc5 problems whose five answer choices exist only as pictures inside the problem's figures (each
 * labelled (A)–(E) in the image; checked by eye on 2026-11-22), with no choice text in the data.
 * They import with letter-only choices and every figure in the statement. Add an id only after
 * looking at its figures: a problem whose choices are simply missing must stay skipped.
 */
export const CHOICES_IN_FIGURE: ReadonlySet<string> = new Set([
  'ahsme-1969-31',
  'ajhsme-1988-24',
  'ajhsme-1989-11',
  'ajhsme-1992-16',
  'ajhsme-1992-20',
  'ajhsme-1993-5',
  'ajhsme-1994-4',
  'ajhsme-1994-15',
  'ajhsme-1994-18',
  'ajhsme-1998-18',
  'amc8-1999-20',
  'amc8-2000-4',
  'amc8-2001-19',
  'amc12-2002a-25',
  'amc8-2003-23',
  'amc8-2003-24',
  'amc10-2015b-8',
  'amc8-2019-5',
  'amc8-2022-4',
  'amc8-2022-10',
  'amc8-2023-2',
  'amc8-2025-13',
]);

interface CacheEntry {
  version: string;
  problems: Omit<Built, 'exam' | 'test'>[];
  audit: AuditFinding[];
  passed: Record<string, number>;
  notes: string[];
  /** Figure path in the content dir → its source file in the data. */
  figures: Record<string, string>;
}

function readCache(file: string): CacheEntry | null {
  try {
    if (!existsSync(file)) return null;
    const c = JSON.parse(readFileSync(file, 'utf8')) as CacheEntry;
    return c.version === CACHE_VERSION ? c : null;
  } catch {
    return null;
  }
}

function writeCache(file: string, c: CacheEntry): void {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, JSON.stringify(c));
}

interface RawProblem {
  page?: string;
  problem?: string;
  answer?: string | null;
  /** Answer letters boxed in the AoPS solutions (audit only; the solution text is not kept). */
  boxed?: string[];
  /** A number the data skips (tournament rounds): listed, never published. */
  missing?: boolean;
}

/** Letters a solution boxes as its answer: `\boxed{\textbf{(E) }27}`, `\boxed{(C)}`, `\boxed{\text{B}}`. */
export function boxedLetters(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/\\boxed\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) {
    const body = m[1] ?? '';
    const l =
      /\(\s*([A-E])\s*\)/.exec(body) ??
      /^\s*(?:\\(?:textbf|mathrm|text|mathbf)\s*\{\s*)?([A-E])\s*\}?\s*$/.exec(body);
    if (l?.[1]) out.push(l[1]);
  }
  return out;
}

/** Problems per test the contest calls for (audit d); null when the contest has no fixed count. */
export function expectedCount(contest: Contest, year: number): number | null {
  switch (contest) {
    case 'amc8':
    case 'amc10':
    case 'amc12':
    case 'ajhsme':
      return 25;
    case 'aime':
      return 15;
    case 'ahsme':
      return year < 1960 ? 50 : year < 1968 ? 40 : year < 1974 ? 35 : 30;
    case 'usamo':
      return year <= 1995 ? 5 : 6;
    case 'usajmo':
      return 6;
    case 'imo':
      return year === 1960 || year === 1962 ? 7 : 6;
    default:
      return null;
  }
}

interface RawTest {
  file: string;
  source: 'aops' | 'tournaments';
  test: string;
  year: number;
  url?: string;
  problems: Record<string, RawProblem>;
  sha: string;
}

interface ExamId {
  examId: string;
  contest: Contest;
  year: number;
  variant: Exam['variant'];
  round?: string;
  roundLabel?: string;
  label: string;
  slug: string | null;
}

export type SkipReason = string;

export interface ProblemOutcome {
  id: string;
  n: number;
  status: 'canonical' | 'dup' | 'skipped';
  dup_of?: string;
  dupKind?: 'page' | 'hash';
  reason?: SkipReason;
  katex?: string[];
  blocked?: string[];
  warnings?: string[];
}

export interface AuditFinding {
  check: 'a' | 'b' | 'c' | 'd' | 'e';
  id: string;
  message: string;
}

export interface TestReport {
  file: string;
  source: 'aops' | 'tournaments';
  test: string;
  examId: string | null;
  contest: string | null;
  year: number;
  n: number;
  status: 'imported' | 'skipped';
  reason?: string;
  examBlocked?: string[];
  problems: ProblemOutcome[];
  notes: string[];
}

export interface TrivialReport {
  data: string;
  out: string;
  date: string;
  dryRun: boolean;
  tests: TestReport[];
  inventory: { family: string; source: string; tests: number; problems: number; imported: boolean }[];
  written: number;
  /** The first written files (repo-relative), for the report. */
  writtenFiles: string[];
  removed: number;
  bootstrapped: boolean;
  checked: boolean;
  notes: string[];
  /** Accuracy audit (a)–(e): every failure; failing problems are excluded from publishing. */
  audit: { findings: AuditFinding[]; passed: Record<string, number> };
}

const sha256 = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function readTests(data: string, notes: string[]): RawTest[] {
  const out: RawTest[] = [];
  for (const source of ['aops', 'tournaments'] as const) {
    const dir = join(data, source);
    if (!existsSync(dir)) {
      notes.push(`no ${source}/ folder in the data`);
      continue;
    }
    for (const f of readdirSync(dir).sort()) {
      if (!/^\d{4}_.*\.json$/.test(f)) continue;
      const bytes = readFileSync(join(dir, f));
      try {
        const t = JSON.parse(bytes.toString('utf8')) as Partial<RawTest> & { year?: number | string };
        if (!t.test || !t.problems || typeof t.problems !== 'object') {
          notes.push(`${source}/${f}: not a test file (no test/problems)`);
          continue;
        }
        out.push({
          file: `${source}/${f}`,
          source,
          test: String(t.test),
          year: Number(t.year ?? f.slice(0, 4)),
          ...(t.url ? { url: String(t.url) } : {}),
          // Keep only what the importer reads: community solutions are never loaded into content.
          problems: Object.fromEntries(
            Object.entries(t.problems as Record<string, RawProblem & { solutions?: unknown }>).map(
              ([k, p]) => [
                k,
                {
                  ...(p.page ? { page: p.page } : {}),
                  ...(p.problem ? { problem: p.problem } : {}),
                  answer: p.answer ?? null,
                  ...(source === 'aops' && typeof p.solutions === 'string'
                    ? { boxed: boxedLetters(p.solutions) }
                    : {}),
                },
              ],
            ),
          ),
          sha: sha256(bytes),
        });
      } catch (e) {
        notes.push(`${source}/${f}: unreadable JSON (${(e as Error).message})`);
      }
    }
  }
  return out;
}

/** Exam identity of a test: AoPS families from the title, tournaments from organisation + round. */
export function identifyTest(t: Pick<RawTest, 'source' | 'test' | 'year'>): ExamId | { error: string } {
  if (t.source === 'aops') {
    const id = identifyTitle(`${t.test} Problems`);
    if (!id.ok) return { error: id.reason };
    const p = id.page;
    return {
      examId: p.examId,
      contest: p.contest,
      year: p.year,
      variant: p.variant,
      label: p.label,
      slug: p.slug,
    };
  }
  const org = TOURNAMENTS.find((o) => t.test === o.prefix || t.test.startsWith(`${o.prefix} `));
  if (!org)
    return { error: `tournament "${t.test}" is not one of ${TOURNAMENTS.map((o) => o.prefix).join(', ')}` };
  const roundLabel = t.test.slice(org.prefix.length).trim() || 'Round';
  const round = slugify(roundLabel) || 'round';
  if (!isValidExam(org.contest, t.year, '')) return { error: `no ${org.prefix} exam in ${t.year}` };
  return {
    examId: examIdFor(org.contest, t.year, '', round),
    contest: org.contest,
    year: t.year,
    variant: '',
    round,
    roundLabel,
    label: examLabel(org.contest, t.year, '', roundLabel),
    slug: null,
  };
}

/** A tournament answer's format: no answer → open; an integer → int; anything else → expr. */
export function tournamentFormat(answer: string | null | undefined): {
  format: ProblemAnswerFormat;
  answer: string | null;
} {
  if (answer === null || answer === undefined) return { format: 'open', answer: null };
  const a = String(answer)
    .replace(/^\$+|\$+$/g, '')
    .replace(/^\\\(|\\\)$/g, '')
    .trim();
  if (!a) return { format: 'open', answer: null };
  if (/^-?\d+$/.test(a)) return { format: 'int', answer: a.replace(/^(-?)0+(?=\d)/, '$1') };
  if (/[\r\n]/.test(a) || a.length > 400) return { format: 'open', answer: null };
  return { format: 'expr', answer: a };
}

interface Built {
  id: string;
  exam: ExamId;
  test: RawTest;
  n: number;
  format: ProblemAnswerFormat;
  answer: string | null;
  accepted: string[];
  /** Problem text, or a page reference to another test's problem. */
  parsed: ParsedProblem | null;
  pageRef: string | null;
  diagrams: ContestProblem['diagrams'];
  sourceUrl: string;
  rating?: number;
  outcome: ProblemOutcome;
  hash?: string;
}

const KATEX_LIMIT = 6;

/** KaTeX failures of a parsed problem's statement and choices (empty: everything renders). */
export function katexFailures(p: Pick<ParsedProblem, 'statement' | 'choices'>): string[] {
  const out: string[] = [];
  const field = (name: string, src: string, inline: boolean) => {
    const r = renderRich(src, inline ? { inline: true, displayStyle: true } : {});
    for (const f of r.failures)
      out.push(
        `${name}: ${f.message.split('\n')[0]?.slice(0, 160)} in ${JSON.stringify(f.tex.slice(0, 80))}`,
      );
    for (const c of r.proseCommands) out.push(`${name}: unsupported command outside math ${c}`);
  };
  field('statement', p.statement, false);
  for (const c of p.choices ?? []) field(`choice_${c.label}`, c.src, true);
  return out;
}

/** A statement paragraph that starts with raw MediaWiki heading markup (`==Solution`, `== This page…`). */
export const RAW_WIKI_HEADING = /(?:^|\n)[ \t]*==+[ \t]*\S/;

/**
 * Parses one Trivial problem (HTML with \( \) math) into statement, choices and figures: the
 * choice split, the CHOICES_IN_FIGURE letters-only path, then the KaTeX source repairs. reportNotes
 * go to the import report.
 */
export function parseTrivialProblem(
  pid: string,
  n: number,
  html: string,
  format: ProblemAnswerFormat,
): { result: ParsedProblem | ProblemFailure; reportNotes: string[] } {
  const reportNotes: string[] = [];
  const parseFormat = format === 'mc5' ? 'mc5' : format === 'proof' ? 'proof' : 'int_0_999';
  const nodes = parseHtml(html).children;
  let r = parseSection(n, `Problem_${n}`, nodes, parseFormat, { texInText: true });
  // Choices drawn inside the problem's figures (checked by eye): letters only, figures kept.
  if ('reason' in r && format === 'mc5' && CHOICES_IN_FIGURE.has(pid)) {
    const whole = parseSection(n, `Problem_${n}`, nodes, 'int_0_999', { texInText: true });
    if (!('reason' in whole) && whole.figures.length > 0) {
      r = {
        ...whole,
        choices: ['A', 'B', 'C', 'D', 'E'].map((label) => ({ label, src: '' })),
        notes: [...whole.notes, 'the answer choices are drawn in the figure (letters only)'],
      };
      reportNotes.push('answer choices are drawn in the figure; imported with letters only');
    }
  }
  if ('reason' in r) return { result: r, reportNotes };
  // A paragraph of raw wiki heading markup ("==Video Solution", "== This page has some problems with
  // rendering…") is page furniture the wiki failed to render: it and everything after it are dropped.
  const furniture = r.statement.search(RAW_WIKI_HEADING);
  if (furniture >= 0) {
    r = { ...r, statement: r.statement.slice(0, furniture).trimEnd() };
    reportNotes.push('dropped unrendered wiki heading text after the statement');
  }
  const st = repairSource(r.statement);
  const applied = new Set(st.applied);
  const choices = r.choices?.map((c) => {
    const x = repairSource(c.src);
    for (const a of x.applied) applied.add(a);
    return { ...c, src: x.out };
  });
  if (applied.size > 0) {
    r = { ...r, statement: st.out, choices: choices ?? null };
    reportNotes.push(`TeX repaired for KaTeX (${[...applied].join(', ')})`);
  }
  return { result: r, reportNotes };
}

function grantOf(contest: Contest): string {
  if (contest === 'imo') return IMO_GRANT;
  if (isTournament(contest)) return tournamentGrant(contest);
  return MAA_GRANT;
}

/** Appends the tournament organisations' user_decision grants to rights/grants.yaml when missing. */
function ensureTournamentGrants(out: string, dryRun: boolean, written: string[], notes: string[]) {
  const file = join(out, 'rights', 'grants.yaml');
  if (!existsSync(file)) return;
  const text = readFileSync(file, 'utf8');
  const parsed = GrantsFileSchema.safeParse(parseYaml(text, file));
  const have = new Set(parsed.success ? parsed.data.grants.map((g) => g.id) : []);
  const missing = TOURNAMENTS.filter((o) => !have.has(tournamentGrant(o.contest))).map((o) => ({
    id: tournamentGrant(o.contest),
    kind: 'user_decision',
    holder: o.holder,
    basis: 'user_decision',
    covers: ['metadata', 'statement', 'choices', 'diagram'],
    tiers: ['C'],
    attribution: `© ${o.holder} · from the official problem set`,
    link_text: 'official problem set',
    document_ref:
      'User request relayed by the coordinator, 2026-11-19: import every notable test in the local Trivial data. Extends the AoPS decision to tournament problem sets; confirm with the site owner.',
    granted_at: '2026-11-19',
    revoked_at: null,
  }));
  if (missing.length === 0) return;
  const block = stringify(missing, { lineWidth: 0 })
    .split('\n')
    .map((l) => (l ? `  ${l}` : l))
    .join('\n');
  const add = `\n  # M2: tournament problem sets from the Trivial data set (Tier C), on the site owner's request.\n${block}`;
  if (!dryRun) writeFileSync(file, `${text.replace(/\s*$/, '\n')}${add}`);
  written.push(file);
  notes.push(`added grant(s) ${missing.map((g) => g.id).join(', ')} to rights/grants.yaml`);
}

/** Order for picking the canonical copy of a repeated problem: earliest year, then contest order. */
const CONTEST_ORDER: readonly string[] = [
  'ahsme',
  'ajhsme',
  'amc8',
  'amc12',
  'amc10',
  'aime',
  'usamo',
  'usajmo',
  'imo',
  ...TOURNAMENTS.map((t) => t.contest),
];

function canonicalOrder(a: Built, b: Built): number {
  return (
    a.exam.year - b.exam.year ||
    CONTEST_ORDER.indexOf(a.exam.contest) - CONTEST_ORDER.indexOf(b.exam.contest) ||
    (a.exam.examId < b.exam.examId ? -1 : a.exam.examId > b.exam.examId ? 1 : 0) ||
    a.n - b.n
  );
}

export async function runTrivialImport(opts: TrivialOptions = {}): Promise<TrivialReport> {
  const t0 = Date.now();
  const log = opts.quiet ? () => {} : (...a: unknown[]) => console.log(...a);
  const data = resolve(REPO_ROOT, opts.data ?? DEFAULT_DATA);
  const out = resolve(REPO_ROOT, opts.out ?? process.env.CONTENT_DIR ?? 'content');
  const date = opts.date ?? today();
  const dryRun = opts.dryRun ?? false;
  const written: string[] = [];
  const notes: string[] = [];
  const bootstrapped = opts.bootstrap === false ? false : bootstrap(out, dryRun, written);
  ensureDecisionGrants(out, dryRun, written, notes);

  const raw = readTests(data, notes);
  log(`trivial: ${raw.length} test file(s) in ${posixRel(REPO_ROOT, data)}`);
  let ratings: Record<string, Record<string, [number, string]>> = {};
  const idxFile = join(data, 'tournaments', 'index.json');
  if (existsSync(idxFile)) {
    try {
      ratings = JSON.parse(readFileSync(idxFile, 'utf8'));
    } catch {
      notes.push('tournaments/index.json is unreadable (no difficulty ratings)');
    }
  }
  if (raw.some((t) => t.source === 'tournaments')) ensureTournamentGrants(out, dryRun, written, notes);

  const audit: AuditFinding[] = [];
  const passed: Record<string, number> = {};
  const cacheDir = opts.cacheDir ?? join(BUILD_DIR, 'trivial-cache');
  let cacheHits = 0;
  // 1. Identify tests and build every problem -----------------------------------------------------
  const tests: TestReport[] = [];
  const built = new Map<string, Built>();
  const examOf = new Map<string, { exam: ExamId; test: RawTest; report: TestReport }>();
  for (const t of raw) {
    // Let jsdom's WeakRef-tracked NodeIterators (DOMPurify) be collected between tests.
    await yieldToLoop();
    if (tests.length % 100 === 0 && tests.length > 0)
      log(`trivial: ${tests.length}/${raw.length} tests read (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    const keys = Object.keys(t.problems).sort((a, b) => Number(a) - Number(b));
    const report: TestReport = {
      file: t.file,
      source: t.source,
      test: t.test,
      examId: null,
      contest: null,
      year: t.year,
      n: keys.length,
      status: 'imported',
      problems: [],
      notes: [],
    };
    tests.push(report);
    const id = identifyTest(t);
    if ('error' in id) {
      report.status = 'skipped';
      report.reason = id.error;
      continue;
    }
    if (examOf.has(id.examId)) {
      report.status = 'skipped';
      report.reason = `same exam id ${id.examId} as ${examOf.get(id.examId)?.test.file}`;
      continue;
    }
    if (keys.some((k) => !/^[1-9]\d{0,1}$/.test(k))) {
      report.status = 'skipped';
      report.reason = `problem numbers are not 1..99 (${keys.join(',').slice(0, 60)})`;
      continue;
    }
    if (keys.some((k, i) => k !== String(i + 1))) {
      // AoPS tests must be complete; a tournament round with gaps keeps its real numbers, and the
      // missing numbers are listed as "not in the data".
      if (t.source === 'aops') {
        report.status = 'skipped';
        report.reason = `problem numbers are not 1..${keys.length} (${keys.join(',').slice(0, 60)})`;
        continue;
      }
      const max = Number(keys[keys.length - 1]);
      const have = new Set(keys);
      for (let i = 1; i <= max; i++)
        if (!have.has(String(i))) t.problems[String(i)] = { answer: null, missing: true };
      keys.splice(0, keys.length, ...Array.from({ length: max }, (_, i) => String(i + 1)));
      report.n = max;
      report.notes.push(
        `numbers missing from the data: ${Array.from({ length: max }, (_, i) => i + 1)
          .filter((i) => !have.has(String(i)))
          .join(', ')}`,
      );
    }
    // Audit (a): the file name, the test title and the year agree with the exam identity.
    const fileTitle = basename(t.file, '.json').replace(/_/g, ' ');
    const fileYear = Number(fileTitle.slice(0, 4));
    const titleOk =
      fileYear === t.year &&
      id.year === t.year &&
      (t.source === 'aops'
        ? fileTitle === t.test
        : fileTitle.replace(/^\d{4} /, '').startsWith(t.test.split(' ')[0] ?? ''));
    if (!titleOk) {
      audit.push({
        check: 'a',
        id: id.examId,
        message: `file ${t.file}, title "${t.test}", year ${t.year} do not agree with ${id.examId}`,
      });
      report.status = 'skipped';
      report.reason = 'audit (a): file name, title and year disagree';
      continue;
    }
    passed.a = (passed.a ?? 0) + 1;
    // Audit (d): problems per test.
    const want = expectedCount(id.contest, id.year);
    if (want !== null && keys.length !== want && opts.auditCounts !== false) {
      audit.push({
        check: 'd',
        id: id.examId,
        message: `${keys.length} problems; ${id.label} should have ${want}`,
      });
      report.status = 'skipped';
      report.reason = `audit (d): ${keys.length} problems, expected ${want}`;
      continue;
    }
    passed.d = (passed.d ?? 0) + 1;
    report.examId = id.examId;
    report.contest = id.contest;
    examOf.set(id.examId, { exam: id, test: t, report });
    const examFormat = answerFormatFor(id.contest);
    // Resumable: a test whose file and importer version are unchanged reuses its cached parse.
    const cacheFile = join(cacheDir, `${t.sha.slice(0, 32)}.json`);
    const cached = readCache(cacheFile);
    if (cached) {
      audit.push(...cached.audit);
      for (const [k2, v] of Object.entries(cached.passed)) passed[k2] = (passed[k2] ?? 0) + v;
      report.notes.push(...cached.notes);
      for (const c of cached.problems) {
        report.problems.push(c.outcome);
        built.set(c.id, { ...c, exam: id, test: t });
      }
      for (const [dest, src] of Object.entries(cached.figures)) {
        const destAbs = join(out, dest);
        if (!existsSync(destAbs) && existsSync(src) && !dryRun) {
          mkdirSync(join(destAbs, '..'), { recursive: true });
          writeFileSync(destAbs, readFileSync(src));
          written.push(destAbs);
        }
      }
      cacheHits += 1;
      continue;
    }
    const auditStart = audit.length;
    const passedStart = { ...passed };
    const notesStart = report.notes.length;
    const figSources: Record<string, string> = {};
    for (const k of keys) {
      const n = Number(k);
      const p = t.problems[k] as RawProblem;
      const pid = `${id.examId}-${n}`;
      const outcome: ProblemOutcome = { id: pid, n, status: 'canonical' };
      report.problems.push(outcome);
      // Format and answer.
      let format: ProblemAnswerFormat;
      let answer: string | null = null;
      let accepted: string[] = [];
      if (examFormat === 'mixed') {
        const f = tournamentFormat(p.answer);
        format = f.format;
        answer = f.answer;
      } else {
        format = examFormat;
        if (format !== 'proof') {
          const k2 = typeof p.answer === 'string' ? parseKeyItem(p.answer, format) : null;
          if (k2 && validAnswer(format, k2.answer)) {
            answer = k2.answer;
            accepted = k2.alt;
          } else
            report.notes.push(
              `#${n}: answer ${JSON.stringify(p.answer)} is not a valid ${format} answer (voided: never graded)`,
            );
        } else if (p.answer) report.notes.push(`#${n}: a proof problem with an answer in the data (ignored)`);
      }
      // Audit (b): AMC-style answers are A–E and AIME answers integers 0–999 (invalid ones are voided above).
      if (format === 'mc5' || format === 'int_0_999') {
        if (answer !== null) passed.b = (passed.b ?? 0) + 1;
        else
          audit.push({
            check: 'b',
            id: pid,
            message: `answer ${JSON.stringify(p.answer)} is not a valid ${format} answer`,
          });
      }
      // Audit (c): the letter the AoPS solutions box agrees with the key.
      let boxedMismatch: string | null = null;
      if (format === 'mc5' && answer !== null && p.boxed && p.boxed.length > 0) {
        const counts = new Map<string, number>();
        for (const l of p.boxed) counts.set(l, (counts.get(l) ?? 0) + 1);
        const top = [...counts].sort((x, y) => y[1] - x[1])[0]?.[0];
        if (top !== answer && !accepted.includes(top ?? '')) {
          boxedMismatch = `solutions box (${[...counts].map(([l, c]) => `${l}×${c}`).join(', ')}) but the key says ${answer}`;
          audit.push({ check: 'c', id: pid, message: boxedMismatch });
        } else passed.c = (passed.c ?? 0) + 1;
      }
      const rating = ratings[`${t.year} ${t.test}`]?.[k]?.[0];
      const b: Built = {
        id: pid,
        exam: id,
        test: t,
        n,
        format,
        answer,
        accepted,
        parsed: null,
        pageRef: p.page ?? null,
        diagrams: [],
        sourceUrl: '',
        ...(typeof rating === 'number' && rating >= 0 && rating <= 10 ? { rating } : {}),
        outcome,
      };
      built.set(pid, b);
      if (boxedMismatch) {
        outcome.status = 'skipped';
        outcome.reason = `audit (c): ${boxedMismatch}`;
        continue;
      }
      if (format !== 'proof' && format !== 'open' && answer === null && examFormat !== 'mixed') {
        outcome.status = 'skipped';
        outcome.reason = `no valid answer in the data (${JSON.stringify(p.answer)}); the problem is voided`;
        continue;
      }
      if (p.page) {
        b.sourceUrl = `${AOPS_WIKI_BASE}${p.page.replace(/ /g, '_')}`;
        continue;
      }
      if (!p.problem) {
        outcome.status = 'skipped';
        outcome.reason = p.missing ? 'this number is not in the data' : 'no problem text in the data';
        continue;
      }
      b.sourceUrl =
        t.source === 'aops'
          ? `${AOPS_WIKI_BASE}${`${t.test} Problems/Problem ${n}`.replace(/ /g, '_')}`
          : (t.url ?? '');
      if (!/^https:\/\/[^\s"'<>]+$/.test(b.sourceUrl)) {
        outcome.status = 'skipped';
        outcome.reason = `no https source URL in the data (${JSON.stringify(t.url ?? null)})`;
        continue;
      }
      const parsedT = parseTrivialProblem(pid, n, p.problem, format);
      for (const note of parsedT.reportNotes) report.notes.push(`#${n}: ${note}`);
      const r = parsedT.result;
      if ('reason' in r) {
        outcome.status = 'skipped';
        outcome.reason = r.reason;
        continue;
      }
      const kx = katexFailures(r);
      if (kx.length > 0) {
        outcome.status = 'skipped';
        outcome.reason = `KaTeX cannot render ${kx.length} span(s)`;
        outcome.katex = kx.slice(0, KATEX_LIMIT);
        continue;
      }
      // Figures: the original image bytes, unchanged.
      let figError: string | null = null;
      for (const f of r.figures) {
        const rel = f.src.replace(/^https?:\/\/[^/]+/, '').replace(/^\/?data\//, '');
        const file = resolve(data, decodeURIComponent(rel));
        if (!within(data, file) || !existsSync(file)) {
          figError = `figure ${f.n}: ${f.src} is not in the data`;
          break;
        }
        const img = readImage(file);
        if ('error' in img) {
          figError = `figure ${f.n}: ${img.error}`;
          break;
        }
        const dest = `contest/${id.examId}/img/${img.sha}.${img.ext}`;
        const nts = r.notToScale && f.role === 'statement';
        const base = f.alt ?? `Figure ${f.n} for problem ${n}`;
        b.diagrams.push({
          n: f.n,
          role: f.role,
          file: dest,
          sha256: img.sha,
          mime: img.mime,
          width: img.width,
          height: img.height,
          source: 'aops_image',
          source_file: basename(file),
          method: 'original',
          derived_from: null,
          variant: 'default',
          not_to_scale: nts,
          not_to_scale_reviewed: false,
          ...(nts ? { not_to_scale_evidence: 'the statement says the figure is not drawn to scale' } : {}),
          alt: nts ? `Figure not drawn to scale. ${base}` : base,
          long_desc: [],
          alt_author: f.alt ? 'aops_wiki' : 'import_fallback',
          alt_reviewed_by: null,
          alt_gives_away_answer: false,
          validation_status: 'auto_pass',
          reviewed_by: [],
        });
        const destAbs = join(out, dest);
        figSources[dest] = file;
        if (!existsSync(destAbs)) {
          if (!dryRun) {
            mkdirSync(join(destAbs, '..'), { recursive: true });
            writeFileSync(destAbs, img.bytes);
          }
          written.push(destAbs);
        }
      }
      if (figError) {
        outcome.status = 'skipped';
        outcome.reason = figError;
        continue;
      }
      b.parsed = r;
      b.hash = statementHashOf(
        [['statement', r.statement], ...(r.choices ?? []).map((c) => [`choice_${c.label}`, c.src] as const)],
        b.diagrams.map((d) => d.sha256),
      );
    }
    if (!dryRun)
      writeCache(cacheFile, {
        version: CACHE_VERSION,
        problems: report.problems.map((o) => {
          const { exam: _e, test: _t, ...rest } = built.get(o.id) as Built;
          return rest;
        }),
        audit: audit.slice(auditStart),
        passed: Object.fromEntries(
          Object.entries(passed)
            .map(([k2, v]) => [k2, v - (passedStart[k2] ?? 0)] as const)
            .filter(([, v]) => v !== 0),
        ),
        notes: report.notes.slice(notesStart),
        figures: figSources,
      });
  }
  if (cacheHits > 0) log(`trivial: ${cacheHits} test(s) reused from the parse cache`);

  // 2. Duplicates: page references, then the statement hash across every contest -------------------
  const resolveCanonical = (b: Built, seen = new Set<string>()): Built | string => {
    if (!b.pageRef) return b;
    if (seen.has(b.id)) return `page references form a cycle at ${b.id}`;
    seen.add(b.id);
    const t = identifyTitle(b.pageRef);
    if (!t.ok || t.page.kind !== 'problem' || t.page.n === undefined)
      return `unreadable page reference ${b.pageRef}`;
    const target = built.get(`${t.page.examId}-${t.page.n}`);
    if (!target) return `page reference ${b.pageRef}: that problem is not in the data`;
    return resolveCanonical(target, seen);
  };
  for (const b of built.values()) {
    if (!b.pageRef || b.outcome.status === 'skipped') continue;
    const c = resolveCanonical(b);
    if (typeof c === 'string') {
      b.outcome.status = 'skipped';
      b.outcome.reason = c;
    } else if (c.outcome.status === 'skipped' || !c.parsed) {
      b.outcome.status = 'skipped';
      b.outcome.reason = `same problem as ${c.id}, which was skipped (${c.outcome.reason ?? 'no text'})`;
    } else if (c.format !== b.format) {
      b.outcome.status = 'skipped';
      b.outcome.reason = `same problem as ${c.id}, but format ${b.format} ≠ ${c.format}`;
    } else {
      b.outcome.status = 'dup';
      b.outcome.dup_of = c.id;
      b.outcome.dupKind = 'page';
      if (b.answer !== c.answer)
        examOf.get(b.exam.examId)?.report.notes.push(`#${b.n}: answer ${b.answer} ≠ ${c.answer} of ${c.id}`);
    }
  }
  const byHash = new Map<string, Built[]>();
  for (const b of built.values()) {
    if (b.outcome.status !== 'canonical' || !b.hash) continue;
    const list = byHash.get(b.hash) ?? [];
    list.push(b);
    byHash.set(b.hash, list);
  }
  for (const list of byHash.values()) {
    if (list.length < 2) continue;
    list.sort(canonicalOrder);
    const canon = list[0] as Built;
    for (const b of list.slice(1)) {
      if (b.format !== canon.format) {
        examOf
          .get(b.exam.examId)
          ?.report.notes.push(`#${b.n}: same text as ${canon.id} but format ${b.format}; kept both`);
        continue;
      }
      b.outcome.status = 'dup';
      b.outcome.dup_of = canon.id;
      b.outcome.dupKind = 'hash';
    }
  }

  // Audit (e): no two published records share a statement hash unless one is dup_of the other.
  {
    const seen = new Map<string, string>();
    let ok = 0;
    for (const b of built.values()) {
      if (b.outcome.status !== 'canonical' || !b.hash) continue;
      const other = seen.get(b.hash);
      if (other && built.get(other)?.format === b.format) {
        audit.push({ check: 'e', id: b.id, message: `same statement hash as ${other} without dup_of` });
        b.outcome.status = 'skipped';
        b.outcome.reason = `audit (e): same statement as ${other}`;
      } else {
        seen.set(b.hash, b.id);
        ok += 1;
      }
    }
    passed.e = ok;
  }

  // 3. Write exams, keys and records ----------------------------------------------------------------
  const keep = new Set<string>();
  for (const [examId, { exam, test, report }] of examOf) {
    const list = report.problems.map((o) => built.get(o.id) as Built);
    const n = list.length;
    const examFormat = answerFormatFor(exam.contest);
    const examFile = join(out, 'exams', `${examId}.yaml`);
    const prevRaw = readYamlIf(examFile);
    const prev = prevRaw ? (ExamSchema.safeParse(prevRaw).data ?? null) : null;
    const prevP = new Map((prev?.problems ?? []).map((p) => [p.n, p]));
    const record: Exam = {
      exam_id: examId,
      contest: exam.contest,
      year: exam.year,
      variant: exam.variant,
      label: exam.label,
      n_problems: n,
      answer_format: examFormat,
      time_limit_s: prev?.time_limit_s ?? timeLimitSeconds(exam.contest),
      ...(exam.round ? { round: exam.round, round_label: exam.roundLabel ?? exam.round } : {}),
      rights: 'facts',
      tagged_by: prev?.tagged_by ?? 'trivial-import',
      tagged_at: prev?.tagged_at ?? date,
      links:
        prev?.links ??
        (exam.slug
          ? {
              enabled: true,
              aops: {
                slug: exam.slug,
                problem_tpl: '{slug}/Problem_{n}',
                verified_by: 'trivial-import (page title)',
                verified_at: date,
              },
              live: null,
            }
          : null),
      problems: list.map((b) => {
        const pp = prevP.get(b.n);
        const canon = b.outcome.dup_of ? built.get(b.outcome.dup_of) : b;
        return {
          n: b.n,
          topics: pp?.topics ?? [],
          techniques: pp?.techniques ?? [],
          has_diagram: (canon?.diagrams ?? []).some((d) => d.role === 'statement'),
          ...(examFormat === 'mixed' ? { format: b.format } : {}),
        };
      }),
    };
    const check = ExamSchema.safeParse(record);
    if (!check.success) {
      report.status = 'skipped';
      report.reason = `exam metadata does not validate: ${check.error.issues.map((i) => i.message).join('; ')}`;
      for (const o of report.problems)
        if (o.status !== 'skipped') Object.assign(o, { status: 'skipped', reason: 'exam skipped' });
      continue;
    }
    writeText(
      examFile,
      yamlText(
        [
          `Exam metadata written by ${TRIVIAL_IMPORTER_ID} from ${test.file}. Topic tags added by hand are kept.`,
        ],
        examYaml(record),
      ),
      dryRun,
      written,
    );
    // Key: every graded slot; a problem without a usable answer is `void` (never graded).
    if (!isProofContest(exam.contest)) {
      const voids: number[] = [];
      const answers = list.map((b) => {
        const ok = b.answer !== null && b.format !== 'open' && validAnswer(b.format, b.answer);
        if (!ok) voids.push(b.n);
        return ok ? (b.format === 'int_0_999' ? Number(b.answer) : (b.answer as string)) : 'void';
      });
      const accepted = Object.fromEntries(
        list.filter((b) => b.accepted.length).map((b) => [String(b.n), b.accepted]),
      );
      const key = {
        exam_id: examId,
        grade: 'aops_import',
        ...(voids.length ? { void: voids } : {}),
        entries: [{ entered_by: 'trivial-import', entered_at: date, booklet_sha256: null, answers }],
        ...(Object.keys(accepted).length ? { accepted_alt: accepted } : {}),
      };
      const keyFile = join(out, 'keys', `${examId}.yaml`);
      const prevKey = readYamlIf(keyFile) as {
        entries?: { entered_at?: string; answers?: unknown[] }[];
      } | null;
      if (prevKey && JSON.stringify(prevKey.entries?.[0]?.answers) === JSON.stringify(answers)) {
        const at = prevKey.entries?.[0]?.entered_at;
        if (at && key.entries[0]) key.entries[0].entered_at = at;
      }
      writeText(
        keyFile,
        yamlText(
          [
            `Answer key from ${test.file} (Trivial data set; AoPS Wiki / official answers), by ${TRIVIAL_IMPORTER_ID}.`,
            'Grade aops_import: one secondary source, published on the user_decision grant. Worker only.',
          ],
          key,
        ),
        dryRun,
        written,
      );
    }
    for (const b of list) {
      if (b.outcome.status === 'skipped') continue;
      const file = join(out, 'contest', examId, `${b.n}.yaml`);
      keep.add(file);
      const prevRec = readYamlIf(file) as Record<string, unknown> | null;
      const prevC = prevRec ? (ContestProblemSchema.safeParse(prevRec).data ?? null) : null;
      const common = {
        id: b.id,
        tier: 'C' as const,
        exam_id: examId,
        n: b.n,
        format: b.format,
        rights: grantOf(exam.contest),
      };
      const text = b.outcome.dup_of
        ? { dup_of: b.outcome.dup_of }
        : {
            statement: b.parsed?.statement,
            choices: b.parsed?.choices ?? null,
            diagrams: b.diagrams.map((d) => ({
              n: d.n,
              role: d.role,
              file: d.file,
              sha256: d.sha256,
              mime: d.mime,
              width: d.width,
              height: d.height,
              source_file: d.source_file,
              not_to_scale: d.not_to_scale,
              ...(d.not_to_scale_evidence ? { not_to_scale_evidence: d.not_to_scale_evidence } : {}),
              alt: d.alt,
              alt_author: d.alt_author,
            })),
          };
      const rec = {
        ...common,
        ...text,
        ...(b.rating !== undefined ? { source_rating: b.rating } : {}),
        source_url: b.sourceUrl,
        source: {
          page: test.file,
          page_sha256: test.sha,
          section: `Problem_${b.n}`,
          imported_at:
            prevC &&
            JSON.stringify(prevC.statement) ===
              JSON.stringify(b.outcome.dup_of ? undefined : b.parsed?.statement) &&
            prevC.dup_of === (b.outcome.dup_of ?? null)
              ? prevC.source.imported_at
              : date,
          importer: TRIVIAL_IMPORTER_ID,
        },
        ...(prevC?.withdrawn ? { withdrawn: true } : {}),
        ...(prevC?.acks.length ? { acks: prevC.acks } : {}),
        ...(prevC?.strict_allow.length ? { strict_allow: prevC.strict_allow } : {}),
        ...(prevC?.c05_override ? { c05_override: prevC.c05_override } : {}),
      };
      const v = ContestProblemSchema.safeParse(rec);
      if (!v.success) {
        keep.delete(file);
        b.outcome.status = 'skipped';
        b.outcome.reason = `record does not validate: ${v.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`;
        continue;
      }
      writeText(
        file,
        yamlText(
          [
            `Imported by ${TRIVIAL_IMPORTER_ID} from ${test.file}. Never commit this file.`,
            `${exam.label} #${b.n}.`,
          ],
          rec,
        ),
        dryRun,
        written,
      );
    }
  }
  // Records this importer wrote before but no longer produces (the problem now fails) are removed.
  let removed = 0;
  const contestRoot = join(out, 'contest');
  if (existsSync(contestRoot) && !dryRun) {
    for (const examId of readdirSync(contestRoot)) {
      const d = join(contestRoot, examId);
      if (!statSync(d).isDirectory()) continue;
      for (const f of readdirSync(d)) {
        if (!f.endsWith('.yaml')) continue;
        const file = join(d, f);
        if (keep.has(file)) continue;
        if (readFileSync(file, 'utf8').includes(`importer: ${TRIVIAL_IMPORTER_ID}`)) {
          rmSync(file);
          removed += 1;
        }
      }
    }
  }

  // 4. problem_idx: append-only ----------------------------------------------------------------------
  const idxPath = join(out, 'problem_idx.json');
  const idx = existsSync(idxPath)
    ? (JSON.parse(readFileSync(idxPath, 'utf8')) as Record<string, number>)
    : {};
  const ids = [...examOf.values()]
    .filter((e) => e.report.status === 'imported')
    .sort((a, b) => a.exam.year - b.exam.year || (a.exam.examId < b.exam.examId ? -1 : 1))
    .flatMap((e) => e.report.problems.map((o) => o.id));
  const { next, added } = appendIds(idx, ids);
  if (added.length > 0) {
    const sorted = Object.fromEntries(Object.entries(next).sort((a, b) => a[1] - b[1]));
    writeText(idxPath, `${JSON.stringify(sorted, null, 2)}\n`, dryRun, written);
  }
  log(
    `trivial: written ${written.length} file(s), removed ${removed} stale record(s) in ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );

  // 5. Checks and the publish gate, as content:build will run them ------------------------------------
  let checked = false;
  if (!dryRun && !opts.skipChecks) {
    const t1 = Date.now();
    const content = loadContent(out);
    for (const e of content.errors.slice(0, 50)) notes.push(`${posixRel(out, e.file)}: ${e.message}`);
    if (content.errors.length > 50) notes.push(`… and ${content.errors.length - 50} more load errors`);
    const examGate = new Map<string, { publish: boolean; reasons: string[] }>();
    for (const rec of content.exams) examGate.set(rec.id, gateTierB(rec, runChecks(rec)));
    const outcomes = new Map<string, ProblemOutcome>();
    for (const t of tests) for (const o of t.problems) outcomes.set(o.id, o);
    let k = 0;
    for (const rec of content.contest) {
      if (++k % 100 === 0) await yieldToLoop();
      const o = outcomes.get(rec.id);
      if (!o) continue;
      const g = gateTierC(rec, runChecks(rec), examGate.get(rec.problem.exam_id)?.publish ?? false);
      if (!g.publish) o.blocked = g.reasons;
      if (g.warnings.length) o.warnings = g.warnings;
    }
    for (const t of tests) {
      const g = t.examId ? examGate.get(t.examId) : undefined;
      if (g && !g.publish) t.examBlocked = g.reasons;
    }
    checked = true;
    log(
      `trivial: checks and gate over ${content.contest.length} record(s) in ${((Date.now() - t1) / 1000).toFixed(1)} s`,
    );
  }

  // 6. Inventory and report ---------------------------------------------------------------------------
  const inventory = new Map<string, TrivialReport['inventory'][number]>();
  for (const t of raw) {
    const family =
      t.source === 'aops'
        ? t.test
            .replace(/^\d{4} (Fall )?/, '')
            .replace(/(AMC (8|10|12))[ABP]?$/, '$1')
            .replace(/^AIME (I|II)$/, 'AIME')
        : (TOURNAMENTS.find((o) => t.test.startsWith(o.prefix))?.prefix ?? t.test.split(' ')[0] ?? t.test);
    const key = `${t.source}:${family}`;
    const row = inventory.get(key) ?? { family, source: t.source, tests: 0, problems: 0, imported: false };
    row.tests += 1;
    row.problems += Object.keys(t.problems).length;
    row.imported ||= tests.some((x) => x.file === t.file && x.status === 'imported');
    inventory.set(key, row);
  }
  const report: TrivialReport = {
    data: posixRel(REPO_ROOT, data),
    out: posixRel(REPO_ROOT, out),
    date,
    dryRun,
    tests,
    inventory: [...inventory.values()],
    written: written.length,
    writtenFiles: written.slice(0, 200).map((f) => posixRel(REPO_ROOT, f)),
    removed,
    bootstrapped,
    checked,
    notes,
    audit: { findings: audit, passed },
  };
  const reportDir = opts.reportDir ?? BUILD_DIR;
  mkdirSync(reportDir, { recursive: true });
  writeFileSync(join(reportDir, 'import-report.json'), `${JSON.stringify(report, null, 1)}\n`);
  const md = trivialReportMarkdown(report);
  writeFileSync(join(reportDir, 'import-report.md'), md);
  log(md.split('\n').slice(0, 60).join('\n'));
  log(`report: ${posixRel(REPO_ROOT, join(reportDir, 'import-report.md'))}`);
  return report;
}

/**
 * Folds content:build's publish results into a saved Trivial import report (build/import-report.*),
 * so the report says what was published and what was blocked, without a second check pass.
 */
export function refreshTrivialReport(
  reportDir: string,
  blocked: ReadonlyMap<string, readonly string[]>,
  published: ReadonlySet<string>,
  /** The content directory that was built; a report for another directory is left alone. */
  contentDirPath?: string,
): boolean {
  const file = join(reportDir, 'import-report.json');
  if (!existsSync(file)) return false;
  let r: TrivialReport;
  try {
    r = JSON.parse(readFileSync(file, 'utf8')) as TrivialReport;
  } catch {
    return false;
  }
  if (!Array.isArray(r.inventory) || !Array.isArray(r.tests)) return false;
  if (contentDirPath && r.out !== posixRel(REPO_ROOT, contentDirPath)) return false;
  for (const t of r.tests) {
    t.examBlocked = t.examId && blocked.has(t.examId) ? [...(blocked.get(t.examId) ?? [])] : undefined;
    if (!t.examBlocked) delete t.examBlocked;
    for (const o of t.problems) {
      delete o.blocked;
      if (o.status === 'skipped') continue;
      const b = blocked.get(o.id);
      if (b) o.blocked = [...b];
      else if (!published.has(o.id)) o.blocked = ['not published by content:build (no record loaded)'];
    }
  }
  r.checked = true;
  writeFileSync(file, `${JSON.stringify(r, null, 1)}\n`);
  writeFileSync(join(reportDir, 'import-report.md'), trivialReportMarkdown(r));
  return true;
}

/** Per-contest coverage: tests, problems, canonical, duplicates, skipped, blocked, published. */
export function coverage(r: TrivialReport): {
  contest: string;
  tests: number;
  imported: number;
  problems: number;
  canonical: number;
  dupPage: number;
  dupHash: number;
  skipped: number;
  katex: number;
  blocked: number;
  published: number;
  years: string;
}[] {
  const rows = new Map<string, ReturnType<typeof coverage>[number] & { ys: Set<number> }>();
  for (const t of r.tests) {
    const c = t.contest ?? `(${t.test.split(' ')[0]})`;
    const row =
      rows.get(c) ??
      ({
        contest: c,
        tests: 0,
        imported: 0,
        problems: 0,
        canonical: 0,
        dupPage: 0,
        dupHash: 0,
        skipped: 0,
        katex: 0,
        blocked: 0,
        published: 0,
        years: '',
        ys: new Set<number>(),
      } as ReturnType<typeof coverage>[number] & { ys: Set<number> });
    row.tests += 1;
    row.ys.add(t.year);
    if (t.status === 'imported') row.imported += 1;
    row.problems += t.n;
    if (t.status !== 'imported') row.skipped += t.n;
    for (const o of t.problems) {
      if (o.status === 'skipped') {
        row.skipped += 1;
        if (o.katex) row.katex += 1;
        continue;
      }
      if (o.status === 'canonical') row.canonical += 1;
      else if (o.dupKind === 'page') row.dupPage += 1;
      else row.dupHash += 1;
      if (o.blocked || t.examBlocked) row.blocked += 1;
      else row.published += 1;
    }
    rows.set(c, row);
  }
  return [...rows.values()].map(({ ys, ...row }) => {
    const y = [...ys].sort();
    return { ...row, years: y.length ? `${y[0]}–${y[y.length - 1]}` : '' };
  });
}

export function trivialReportMarkdown(r: TrivialReport): string {
  const L: string[] = [];
  L.push(`# Import report: Trivial data set (${r.date})${r.dryRun ? ', dry run (nothing written)' : ''}`, '');
  L.push(
    `Data \`${r.data}\` → \`${r.out}\`. ${r.written} file(s) written, ${r.removed} stale record(s) removed.`,
  );
  if (r.bootstrapped)
    L.push('New content directory: seeded from fixtures/content (grants, taxonomy, the five originals).');
  if (!r.checked)
    L.push('Checks were not run (`--no-checks` or dry run): "Blocked" and "Will publish" are not known yet.');
  L.push('');
  L.push('## Coverage per contest', '');
  L.push(
    '| Contest | Years | Tests (imported) | Problems | Text | Dup (page) | Dup (hash) | Skipped | KaTeX fail | Blocked | Will publish |',
  );
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  const cov = coverage(r);
  const tot = {
    tests: 0,
    imported: 0,
    problems: 0,
    canonical: 0,
    dupPage: 0,
    dupHash: 0,
    skipped: 0,
    katex: 0,
    blocked: 0,
    published: 0,
  };
  for (const c of cov) {
    L.push(
      `| ${CONTEST_LABEL[c.contest as Contest] ?? c.contest} | ${c.years} | ${c.tests} (${c.imported}) | ${c.problems} | ${c.canonical} | ${c.dupPage} | ${c.dupHash} | ${c.skipped} | ${c.katex} | ${c.blocked} | ${c.published} |`,
    );
    for (const k of Object.keys(tot) as (keyof typeof tot)[]) tot[k] += c[k];
  }
  L.push(
    `| **All** | | ${tot.tests} (${tot.imported}) | ${tot.problems} | ${tot.canonical} | ${tot.dupPage} | ${tot.dupHash} | ${tot.skipped} | ${tot.katex} | ${tot.blocked} | ${tot.published} |`,
    '',
  );
  L.push(
    '"Text" = canonical records with their own statement. "Dup" records reuse the canonical record\'s text (`dup_of`): "page" means the data says the problem is another test\'s, "hash" means the statement hash found the same problem elsewhere. "Will publish" counts both.',
    '',
  );
  L.push('## Accuracy audit', '');
  const names: Record<string, string> = {
    a: '(a) year, contest, variant and number match the source title',
    b: '(b) AMC answers A–E, AIME answers 0–999',
    c: '(c) the letter boxed in the AoPS solutions matches the key',
    d: '(d) problems per test match the contest (25/15/6, AHSME by era)',
    e: '(e) no repeated statement hash outside dup_of',
  };
  L.push('| Check | Passed | Failed (excluded) |', '|---|---|---|');
  for (const k of ['a', 'b', 'c', 'd', 'e'])
    L.push(
      `| ${names[k]} | ${r.audit.passed[k] ?? 0} | ${r.audit.findings.filter((f) => f.check === k).length} |`,
    );
  L.push('');
  for (const f of r.audit.findings) L.push(`- (${f.check}) ${f.id}: ${f.message}`);
  L.push('');
  L.push(
    '## Data inventory',
    '',
    '| Source | Family | Tests | Problems | Imported |',
    '|---|---|---|---|---|',
  );
  for (const i of r.inventory)
    L.push(`| ${i.source} | ${i.family} | ${i.tests} | ${i.problems} | ${i.imported ? 'yes' : 'no'} |`);
  L.push('');
  L.push('## Per test', '');
  L.push(
    'Each line: exam, problems with text that will publish / problems in the data, then what is missing.',
    '',
  );
  for (const t of r.tests) {
    const pub = t.problems.filter((o) => o.status !== 'skipped' && !o.blocked && !t.examBlocked).length;
    const parts: string[] = [];
    if (t.status !== 'imported') parts.push(`**test skipped**: ${t.reason}`);
    if (t.examBlocked) parts.push(`**exam blocked**: ${t.examBlocked.join('; ')}`);
    const sk = t.problems.filter((o) => o.status === 'skipped');
    const bl = t.problems.filter((o) => o.status !== 'skipped' && o.blocked);
    if (sk.length) parts.push(`skipped #${sk.map((o) => o.n).join(', #')}`);
    if (bl.length) parts.push(`blocked #${bl.map((o) => o.n).join(', #')}`);
    L.push(`- ${t.examId ?? t.file}: ${pub}/${t.n}${parts.length ? ` (${parts.join('; ')})` : ''}`);
  }
  L.push('', '## Skipped problems', '');
  for (const t of r.tests)
    for (const o of t.problems) if (o.status === 'skipped' && !o.katex) L.push(`- ${o.id}: ${o.reason}`);
  L.push('', '## KaTeX failures (problem skipped)', '');
  for (const t of r.tests)
    for (const o of t.problems)
      if (o.katex) {
        L.push(`- ${o.id}: ${o.reason}`);
        for (const k of o.katex) L.push(`  - ${k}`);
      }
  L.push('', '## Blocked at build (imported, but a check fails)', '');
  for (const t of r.tests)
    for (const o of t.problems)
      if (o.blocked) L.push(`- ${o.id}: ${o.blocked.slice(0, 2).join('; ').slice(0, 300)}`);
  L.push('', '## Duplicates (canonical record ← duplicate)', '');
  for (const t of r.tests)
    for (const o of t.problems) if (o.status === 'dup') L.push(`- ${o.dup_of} ← ${o.id} (${o.dupKind})`);
  L.push('', '## Notes', '');
  for (const n of r.notes) L.push(`- ${n}`);
  for (const t of r.tests) for (const n of t.notes) L.push(`- ${t.examId ?? t.file} ${n}`);
  L.push('');
  return `${L.join('\n')}\n`;
}
