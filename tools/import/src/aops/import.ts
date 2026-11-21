// pnpm content:import — saved AoPS Wiki pages in content-inbox/ → CONTENT_DIR (default content/).
// M2 CONTRACTS "Inbox and importer". Nothing here fetches anything: the pages are files the user
// saved in their own browser ("Webpage, complete"). Figures are copied byte for byte.
//
// Writes, per exam:
//   exams/<exam_id>.yaml            metadata (existing tags are kept)
//   keys/<exam_id>.yaml             from the Answer Key page, grade aops_import
//   contest/<exam_id>/<n>.yaml      one Tier C record per problem that parsed
//   contest/<exam_id>/img/<sha256>.<ext>  the figures, unchanged
// and appends new problem ids to problem_idx.json. A report goes to build/import-report.{md,json}.
//
//   pnpm content:import [--inbox content-inbox] [--out content] [--date YYYY-MM-DD] [--dry-run]

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import {
  answerFormatFor,
  type ContestProblem,
  ContestProblemSchema,
  type Exam,
  ExamSchema,
  GrantsFileSchema,
  type Key,
  KeySchema,
  parseYaml,
  problemCountFor,
  timeLimitSeconds,
} from '@trainer/content-schema';
import { extensionFor, inspectSvg, rasterInfo, runChecks, sniffMime } from '@trainer/render';
import { stringify } from 'yaml';
import { loadContent } from '../content';
import { gateTierB, gateTierC } from '../gate';
import { appendIds } from '../idx';
import { BUILD_DIR, FIXTURE_CONTENT_DIR, isFixturePath, posixRel, REPO_ROOT } from '../paths';
import { parseHtml } from './html';
import { identifyTitle, type PageIdentity, pageTitle, problemUrl } from './page';
import { type Format, type ParsedProblem, parseAnswerKeyPage, parseProblemsPage } from './parse';

export const IMPORTER_ID = 'lemma-aops-import/1';
export const MAA_GRANT = 'aops-wiki-maa';
export const IMO_GRANT = 'aops-wiki-imo';
const MAX_PAGE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const OFFICIAL_GRADES = new Set([
  'official_double',
  'official_booklet',
  'official_key_page',
  'secondary_agreed',
]);

export interface ImportOptions {
  inbox?: string;
  out?: string;
  /** Where the report goes (default build/). */
  reportDir?: string;
  /** Import date written into the records (default: today, UTC). */
  date?: string;
  dryRun?: boolean;
  quiet?: boolean;
  /** Seed a new content directory from fixtures/content (grants, taxonomy, originals). Default true. */
  bootstrap?: boolean;
}

export interface ProblemOutcome {
  n: number;
  status: 'imported' | 'unchanged' | 'skipped';
  reason?: string;
  notes?: string[];
  /** Build-gate result after the import (check fails that will block publication). */
  blocked?: string[];
  warnings?: string[];
}

export interface PageReport {
  file: string;
  title: string;
  kind?: PageIdentity['kind'];
  examId?: string;
  status: 'imported' | 'partial' | 'skipped' | 'failed';
  reason?: string;
  notes: string[];
  problems?: ProblemOutcome[];
  key?: { answers: number; written: boolean; notes: string[] };
}

export interface ImportReport {
  inbox: string;
  out: string;
  date: string;
  dryRun: boolean;
  pages: PageReport[];
  exams: {
    examId: string;
    label: string;
    imported: number;
    of: number;
    key: boolean;
    examBlocked: string[];
    publishable: number;
  }[];
  written: string[];
  bootstrapped: boolean;
}

const sha256 = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function listPages(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (d: string, depth: number) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) {
        // A saved page's assets folder holds no pages to import.
        if (!/_files$/i.test(name) && depth < 3) walk(p, depth + 1);
      } else if (/\.html?$/i.test(name)) out.push(p);
    }
  };
  walk(dir, 0);
  return out;
}

export function within(root: string, p: string): boolean {
  const r = relative(resolve(root), resolve(p));
  return r === '' || (!r.startsWith('..') && !isAbsolute(r));
}

/**
 * The saved copy of an <img src>: a relative path next to the page (what "Webpage, complete"
 * writes), or, for a remote URL, the same file name in the page's `<name>_files/` folder.
 */
export function resolveImage(
  htmlFile: string,
  inbox: string,
  src: string,
): { path: string } | { error: string } {
  const clean = src.replace(/[?#].*$/, '');
  if (/^data:/i.test(src)) return { error: 'embedded data: image (not supported)' };
  let candidate: string;
  if (/^(https?:)?\/\//i.test(clean)) {
    let name: string;
    try {
      name = decodeURIComponent(basename(new URL(clean, 'https://x/').pathname));
    } catch {
      return { error: `unreadable image URL ${src.slice(0, 80)}` };
    }
    const folder = join(dirname(htmlFile), `${basename(htmlFile).replace(/\.html?$/i, '')}_files`);
    candidate = join(folder, name);
    if (!existsSync(candidate))
      return { error: `image ${name} was not saved (save the page as "Webpage, complete")` };
  } else {
    let rel: string;
    try {
      rel = decodeURIComponent(clean);
    } catch {
      rel = clean;
    }
    candidate = resolve(dirname(htmlFile), rel);
  }
  if (!within(inbox, candidate)) return { error: `image path leaves the inbox (${src.slice(0, 80)})` };
  if (!existsSync(candidate) || !statSync(candidate).isFile())
    return { error: `image file missing: ${posixRel(inbox, candidate)}` };
  return { path: candidate };
}

export interface ImageFile {
  bytes: Buffer;
  sha: string;
  mime: string;
  ext: string;
  width: number;
  height: number;
}

export function readImage(path: string): ImageFile | { error: string } {
  const st = statSync(path);
  if (st.size > MAX_IMAGE_BYTES) return { error: `image ${basename(path)} is larger than 5 MB` };
  const bytes = readFileSync(path);
  const mime = sniffMime(bytes);
  let width: number | null = null;
  let height: number | null = null;
  if (mime === 'image/svg+xml') {
    const i = inspectSvg(bytes.toString('utf8'));
    if (!i.ok) return { error: `SVG ${basename(path)}: ${i.error}` };
    width = i.width;
    height = i.height;
  } else if (mime === 'image/png' || mime === 'image/gif' || mime === 'image/jpeg') {
    const r = rasterInfo(bytes);
    if (r) {
      width = r.width;
      height = r.height;
    }
  } else return { error: `${basename(path)} is not a PNG, GIF, JPEG or SVG image` };
  if (!width || !height) return { error: `can't read the size of ${basename(path)}` };
  return { bytes, sha: sha256(bytes), mime, ext: extensionFor(mime), width, height };
}

export function writeText(file: string, text: string, dryRun: boolean, written: string[]): boolean {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return false;
  if (!dryRun) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  written.push(file);
  return true;
}

export function yamlText(header: string[], data: unknown): string {
  return `${header.map((l) => `# ${l}`).join('\n')}\n${stringify(data, { lineWidth: 0 })}`;
}

export function readYamlIf(file: string): unknown {
  if (!existsSync(file)) return null;
  try {
    return parseYaml(readFileSync(file, 'utf8'), file);
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------------------------------------
// Content directory bootstrap

export const DECISION_GRANTS = [
  {
    id: MAA_GRANT,
    kind: 'user_decision',
    holder: 'Mathematical Association of America',
    basis: 'user_decision',
    covers: ['metadata', 'statement', 'choices', 'diagram'],
    tiers: ['C'],
    attribution: '© MAA · from the AoPS Wiki',
    link_text: 'AoPS Wiki',
    document_ref: 'docs/m2/CONTRACTS.md "User decisions" (2026-11-19): no permission request',
    granted_at: '2026-11-19',
    revoked_at: null,
  },
  {
    id: IMO_GRANT,
    kind: 'user_decision',
    holder: 'International Mathematical Olympiad',
    basis: 'user_decision',
    covers: ['metadata', 'statement', 'choices', 'diagram'],
    tiers: ['C'],
    attribution: '© IMO · from the AoPS Wiki',
    link_text: 'AoPS Wiki',
    document_ref: 'docs/m2/CONTRACTS.md "User decisions" (2026-11-19): no permission request',
    granted_at: '2026-11-19',
    revoked_at: null,
  },
] as const;

function copyTree(from: string, to: string) {
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const a = join(from, name);
    const b = join(to, name);
    if (statSync(a).isDirectory()) copyTree(a, b);
    else if (!existsSync(b)) copyFileSync(a, b);
  }
}

/**
 * A new content directory starts from the fixtures' shared files (grants, links, taxonomy,
 * problem_idx) and the Tier O originals with their diagrams and release snapshot, so the site keeps
 * its own problems. Synthetic fixture exams are not copied.
 */
export function bootstrap(out: string, dryRun: boolean, written: string[]): boolean {
  if (existsSync(join(out, 'rights', 'grants.yaml'))) return false;
  if (dryRun) {
    written.push(join(out, 'rights', 'grants.yaml'));
    return true;
  }
  mkdirSync(out, { recursive: true });
  for (const f of ['links.yaml', 'taxonomy.yaml', 'problem_idx.json', 'rights/grants.yaml']) {
    const to = join(out, f);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(FIXTURE_CONTENT_DIR, f), to);
    written.push(to);
  }
  copyTree(join(FIXTURE_CONTENT_DIR, 'problems'), join(out, 'problems'));
  copyTree(join(FIXTURE_CONTENT_DIR, 'diagrams'), join(out, 'diagrams'));
  copyTree(join(FIXTURE_CONTENT_DIR, 'release'), join(out, 'release'));
  return true;
}

/** Appends the user_decision grants to rights/grants.yaml when they are missing. */
export function ensureDecisionGrants(out: string, dryRun: boolean, written: string[], notes: string[]) {
  const file = join(out, 'rights', 'grants.yaml');
  if (!existsSync(file)) return;
  const text = readFileSync(file, 'utf8');
  const parsed = GrantsFileSchema.safeParse(parseYaml(text, file));
  const have = new Set(parsed.success ? parsed.data.grants.map((g) => g.id) : []);
  const missing = DECISION_GRANTS.filter((g) => !have.has(g.id));
  if (missing.length === 0) return;
  const block = stringify(missing, { lineWidth: 0 })
    .split('\n')
    .map((l) => (l ? `  ${l}` : l))
    .join('\n');
  const add = `\n  # M2: the site owner's decision to publish imported AoPS Wiki contest text (Tier C).\n${block}`;
  if (!dryRun) writeFileSync(file, `${text.replace(/\s*$/, '\n')}${add}`);
  written.push(file);
  notes.push(`added grant(s) ${missing.map((g) => g.id).join(', ')} to rights/grants.yaml`);
}

// ------------------------------------------------------------------------------------------------
// Records

function grantFor(page: PageIdentity): string {
  return page.contest === 'imo' ? IMO_GRANT : MAA_GRANT;
}

function examRecord(
  page: PageIdentity,
  date: string,
  existing: Exam | null,
  diagrams: Map<number, boolean>,
): Exam {
  const n = problemCountFor(page.contest);
  const format = answerFormatFor(page.contest);
  const prev = new Map((existing?.problems ?? []).map((p) => [p.n, p]));
  return {
    exam_id: page.examId,
    contest: page.contest,
    year: page.year,
    variant: page.variant,
    label: page.label,
    n_problems: n,
    answer_format: format,
    time_limit_s: existing?.time_limit_s ?? timeLimitSeconds(page.contest),
    rights: existing?.rights ?? 'facts',
    tagged_by: existing?.tagged_by ?? 'aops-import',
    tagged_at: existing?.tagged_at ?? date,
    links:
      existing?.links ??
      (page.slug
        ? {
            enabled: true,
            aops: {
              slug: page.slug,
              problem_tpl: '{slug}/Problem_{n}',
              verified_by: 'aops-import (saved page title)',
              verified_at: date,
            },
            live: null,
          }
        : null),
    problems: Array.from({ length: n }, (_, i) => {
      const p = prev.get(i + 1);
      return {
        n: i + 1,
        topics: p?.topics ?? [],
        techniques: p?.techniques ?? [],
        has_diagram: diagrams.get(i + 1) ?? p?.has_diagram ?? false,
      };
    }),
  };
}

/** Plain object for YAML, with optional keys dropped. */
export function examYaml(e: Exam): Record<string, unknown> {
  return {
    exam_id: e.exam_id,
    contest: e.contest,
    year: e.year,
    variant: e.variant,
    label: e.label,
    n_problems: e.n_problems,
    answer_format: e.answer_format,
    ...(e.time_limit_s ? { time_limit_s: e.time_limit_s } : {}),
    ...(e.round ? { round: e.round, round_label: e.round_label ?? e.round } : {}),
    rights: e.rights,
    tagged_by: e.tagged_by,
    tagged_at: e.tagged_at,
    links: e.links,
    problems: e.problems,
  };
}

interface ExamWork {
  page: PageIdentity;
  problemsPages: {
    file: string;
    sha: string;
    parsed: ReturnType<typeof parseProblemsPage>;
    report: PageReport;
  }[];
  keyPage: { file: string; sha: string; doc: ReturnType<typeof parseHtml>; report: PageReport } | null;
}

export async function runImport(opts: ImportOptions = {}): Promise<ImportReport> {
  const log = opts.quiet ? () => {} : (...a: unknown[]) => console.log(...a);
  const inbox = resolve(REPO_ROOT, opts.inbox ?? 'content-inbox');
  const out = resolve(REPO_ROOT, opts.out ?? process.env.CONTENT_DIR ?? 'content');
  const date = opts.date ?? today();
  const dryRun = opts.dryRun ?? false;
  const fixtureOut = isFixturePath(out);
  const written: string[] = [];
  const pages: PageReport[] = [];
  const globalNotes: string[] = [];

  const bootstrapped = opts.bootstrap === false ? false : bootstrap(out, dryRun, written);
  ensureDecisionGrants(out, dryRun, written, globalNotes);

  // 1. Read and classify every page --------------------------------------------------------------
  const work = new Map<string, ExamWork>();
  for (const file of listPages(inbox)) {
    const rel = posixRel(inbox, file);
    const bytes = readFileSync(file);
    if (bytes.length > MAX_PAGE_BYTES) {
      pages.push({ file: rel, title: '', status: 'skipped', reason: 'larger than 20 MB', notes: [] });
      continue;
    }
    const doc = parseHtml(bytes.toString('utf8'));
    const title = pageTitle(doc, basename(file));
    const id = identifyTitle(title);
    if (!id.ok) {
      pages.push({ file: rel, title, status: 'skipped', reason: id.reason, notes: [] });
      continue;
    }
    const page = id.page;
    const report: PageReport = {
      file: rel,
      title,
      kind: page.kind,
      examId: page.examId,
      status: 'imported',
      notes: [],
    };
    pages.push(report);
    if (page.synthetic && !fixtureOut) {
      report.status = 'skipped';
      report.reason = 'synthetic (made-up) fixture page; it imports only into fixtures/';
      continue;
    }
    const w = work.get(page.examId) ?? { page, problemsPages: [], keyPage: null };
    work.set(page.examId, w);
    const sha = sha256(bytes);
    if (page.kind === 'answer_key') {
      if (w.keyPage) {
        report.status = 'skipped';
        report.reason = `a second Answer Key page for ${page.examId} (using ${w.keyPage.file})`;
      } else w.keyPage = { file, sha, doc, report };
      continue;
    }
    const format = answerFormatFor(page.contest) as Format;
    const parsed = parseProblemsPage(doc, page, format);
    report.notes.push(...parsed.notes);
    w.problemsPages.push({ file, sha, parsed, report });
    if (page.kind === 'problems') w.page = { ...page };
  }

  // 2. Per exam: key, problems, figures, metadata -----------------------------------------------
  const examSummaries: ImportReport['exams'] = [];
  const importedIds: string[] = [];
  for (const [examId, w] of [...work].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const examPage = w.problemsPages.find((p) => p.report.kind === 'problems');
    const page = w.page;
    const format = answerFormatFor(page.contest) as Format;
    const nProblems = problemCountFor(page.contest);
    const examFile = join(out, 'exams', `${examId}.yaml`);
    const keyFile = join(out, 'keys', `${examId}.yaml`);
    const existingExamRaw = readYamlIf(examFile);
    const existingExam = existingExamRaw ? (ExamSchema.safeParse(existingExamRaw).data ?? null) : null;

    // Answer key.
    let keyWritten = false;
    if (w.keyPage) {
      const kr = w.keyPage.report;
      if (format === 'proof') {
        kr.status = 'skipped';
        kr.reason = 'proof contests have no answer key';
      } else {
        const k = parseAnswerKeyPage(w.keyPage.doc, format, nProblems);
        if ('error' in k) {
          kr.status = 'failed';
          kr.reason = k.error;
        } else {
          kr.notes.push(...k.notes);
          const prevRaw = readYamlIf(keyFile);
          const prev = prevRaw ? (KeySchema.safeParse(prevRaw).data ?? null) : null;
          if (prev && OFFICIAL_GRADES.has(prev.grade)) {
            const diff = k.answers.flatMap((a, i) => (prev.entries[0]?.answers[i] === a ? [] : [i + 1]));
            kr.notes.push(
              diff.length === 0
                ? `kept the existing ${prev.grade} key (it agrees with this page)`
                : `kept the existing ${prev.grade} key; this page differs on #${diff.join(', #')}`,
            );
            kr.key = { answers: k.answers.length, written: false, notes: [] };
          } else {
            // Same answers as last time: keep the first import date, so a re-import changes nothing.
            const same =
              prev?.grade === 'aops_import' &&
              JSON.stringify(prev.entries[0]?.answers) === JSON.stringify(k.answers) &&
              JSON.stringify(prev.accepted_alt) === JSON.stringify(k.accepted);
            const enteredAt = (same && prev?.entries[0]?.entered_at) || date;
            const key: Key = {
              exam_id: examId,
              grade: 'aops_import',
              entries: [
                {
                  entered_by: 'aops-import',
                  entered_at: enteredAt,
                  booklet_sha256: null,
                  answers: k.answers,
                },
              ],
              accepted_alt: k.accepted,
              void: [],
            };
            const data = {
              exam_id: key.exam_id,
              grade: key.grade,
              entries: key.entries.map((e) => ({
                ...e,
                answers: format === 'int_0_999' ? e.answers.map(Number) : e.answers,
              })),
              ...(Object.keys(key.accepted_alt).length ? { accepted_alt: key.accepted_alt } : {}),
            };
            const text = yamlText(
              [
                `Answer key parsed by ${IMPORTER_ID} from a saved AoPS Wiki "Answer Key" page.`,
                `Source: ${basename(w.keyPage.file)} (sha256 ${w.keyPage.sha.slice(0, 16)}...), ${enteredAt}.`,
                'Grade aops_import: one secondary source, published on the user_decision grant. Worker only.',
              ],
              data,
            );
            keyWritten = writeText(keyFile, text, dryRun, written) || existsSync(keyFile);
            kr.key = { answers: k.answers.length, written: true, notes: [] };
          }
        }
      }
    }

    // Problems: the Problems page first, then single-problem pages for gaps.
    const chosen = new Map<number, { p: ParsedProblem; from: ExamWork['problemsPages'][number] }>();
    const ordered = [...w.problemsPages].sort((a, b) =>
      a.report.kind === b.report.kind ? 0 : a.report.kind === 'problems' ? -1 : 1,
    );
    const outcomes = new Map<ExamWork['problemsPages'][number], ProblemOutcome[]>();
    for (const src of ordered) {
      const list: ProblemOutcome[] = [];
      outcomes.set(src, list);
      for (const f of src.parsed.failures) list.push({ n: f.n ?? 0, status: 'skipped', reason: f.reason });
      for (const p of src.parsed.problems) {
        if (p.n < 1 || p.n > nProblems) {
          list.push({ n: p.n, status: 'skipped', reason: `problem ${p.n} > ${nProblems} for this contest` });
          continue;
        }
        if (chosen.has(p.n)) {
          list.push({ n: p.n, status: 'skipped', reason: 'already imported from another page', notes: [] });
          continue;
        }
        chosen.set(p.n, { p, from: src });
      }
    }

    const hasDiagram = new Map<number, boolean>();
    const okIds = new Set<number>();
    for (const [n, { p, from }] of [...chosen].sort((a, b) => a[0] - b[0])) {
      const list = outcomes.get(from) as ProblemOutcome[];
      const outcome: ProblemOutcome = { n, status: 'imported', notes: [...p.notes] };
      // Figures: copy the saved bytes, unchanged.
      const diagrams: ContestProblem['diagrams'] = [];
      let failed: string | null = null;
      for (const f of p.figures) {
        const r = resolveImage(from.file, inbox, f.src);
        if ('error' in r) {
          failed = `figure ${f.n}: ${r.error}`;
          break;
        }
        const img = readImage(r.path);
        if ('error' in img) {
          failed = `figure ${f.n}: ${img.error}`;
          break;
        }
        const rel = `contest/${examId}/img/${img.sha}.${img.ext}`;
        const dest = join(out, rel);
        if (!existsSync(dest)) {
          if (!dryRun) {
            mkdirSync(dirname(dest), { recursive: true });
            writeFileSync(dest, img.bytes);
          }
          written.push(dest);
        }
        const nts = p.notToScale && f.role === 'statement';
        const base = f.alt ?? `Figure ${f.n} for problem ${n}`;
        diagrams.push({
          n: f.n,
          role: f.role,
          file: rel,
          sha256: img.sha,
          mime: img.mime,
          width: img.width,
          height: img.height,
          source: 'aops_image',
          source_file: basename(r.path),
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
      }
      if (failed) {
        list.push({ n, status: 'skipped', reason: failed });
        continue;
      }
      hasDiagram.set(
        n,
        diagrams.some((d) => d.role === 'statement'),
      );
      const file = join(out, 'contest', examId, `${n}.yaml`);
      const prevRaw = readYamlIf(file) as Record<string, unknown> | null;
      const prev = prevRaw ? (ContestProblemSchema.safeParse(prevRaw).data ?? null) : null;
      const record = {
        id: `${examId}-${n}`,
        tier: 'C' as const,
        exam_id: examId,
        n,
        format,
        rights: grantFor(page),
        statement: p.statement,
        choices: p.choices,
        diagrams: diagrams.map((d) => ({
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
        source_url: problemUrl(
          from.report.kind === 'problem' ? { ...page, kind: 'problem' } : page,
          n,
          p.sectionId,
        ),
        source: {
          page: basename(from.file),
          page_sha256: from.sha,
          section: p.sectionId,
          imported_at: date,
          importer: IMPORTER_ID,
        },
        ...(page.synthetic ? { synthetic: true } : {}),
        // Human edits survive a re-import.
        ...(prev?.withdrawn ? { withdrawn: true } : {}),
        ...(prev?.acks.length ? { acks: prev.acks } : {}),
        ...(prev?.strict_allow.length ? { strict_allow: prev.strict_allow } : {}),
        ...(prev?.c05_override ? { c05_override: prev.c05_override } : {}),
      };
      const sameText =
        prev &&
        prev.statement === record.statement &&
        JSON.stringify(prev.choices) === JSON.stringify(record.choices) &&
        JSON.stringify(prev.diagrams.map((d) => d.sha256)) ===
          JSON.stringify(record.diagrams.map((d) => d.sha256));
      if (sameText && prev) record.source.imported_at = prev.source.imported_at;
      const check = ContestProblemSchema.safeParse(record);
      if (!check.success) {
        list.push({
          n,
          status: 'skipped',
          reason: `record does not validate: ${check.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
        });
        continue;
      }
      const text = yamlText(
        [
          page.synthetic
            ? 'SYNTHETIC fixture problem: made up for tests, NOT a real contest problem.'
            : `Imported by ${IMPORTER_ID} from a saved AoPS Wiki page. Never commit this file.`,
          `${page.label} #${n}. Statement and choices as on the page; figures copied byte for byte.`,
        ],
        record,
      );
      const changed = writeText(file, text, dryRun, written);
      if (!changed) outcome.status = 'unchanged';
      okIds.add(n);
      importedIds.push(`${examId}-${n}`);
      list.push(outcome);
    }

    // Exam metadata (written even when only the key page was saved, so the key has an exam).
    const exam = examRecord(page, date, existingExam, hasDiagram);
    const examCheck = ExamSchema.safeParse(exam);
    if (!examCheck.success) {
      globalNotes.push(
        `${examId}: exam metadata does not validate (${examCheck.error.issues.map((i) => i.message).join('; ')})`,
      );
    } else {
      writeText(
        examFile,
        yamlText(
          [
            page.synthetic
              ? 'SYNTHETIC fixture exam (variant z): made-up problems for tests; it never collides with a real exam.'
              : `Exam metadata written by ${IMPORTER_ID}. Topic and technique tags may be added by hand; a re-import keeps them.`,
          ],
          examYaml(exam),
        ),
        dryRun,
        written,
      );
    }

    for (const [src, list] of outcomes) {
      src.report.problems = list.sort((a, b) => a.n - b.n);
      const imported = list.filter((o) => o.status !== 'skipped').length;
      if (src.report.kind === 'problems') {
        src.report.status =
          imported === 0
            ? 'failed'
            : imported < nProblems || list.some((o) => o.status === 'skipped')
              ? 'partial'
              : 'imported';
        if (imported === 0 && !src.report.reason) src.report.reason = 'no problem could be imported';
      } else src.report.status = imported > 0 ? 'imported' : 'failed';
    }
    examSummaries.push({
      examId,
      label: page.label,
      imported: okIds.size,
      of: nProblems,
      key: format === 'proof' ? true : keyWritten || existsSync(keyFile),
      examBlocked: [],
      publishable: 0,
    });
    if (!examPage)
      globalNotes.push(
        `${examId}: no "Problems" page saved (only ${w.keyPage ? 'the Answer Key' : 'single problem pages'})`,
      );
  }

  // 3. problem_idx: append-only ------------------------------------------------------------------
  const idxFile = join(out, 'problem_idx.json');
  const idx = existsSync(idxFile)
    ? (JSON.parse(readFileSync(idxFile, 'utf8')) as Record<string, number>)
    : {};
  const allIds = examSummaries.flatMap((e) => Array.from({ length: e.of }, (_, i) => `${e.examId}-${i + 1}`));
  const { next, added } = appendIds(idx, allIds);
  if (added.length > 0) {
    const sorted = Object.fromEntries(Object.entries(next).sort((a, b) => a[1] - b[1]));
    writeText(idxFile, `${JSON.stringify(sorted, null, 2)}\n`, dryRun, written);
  }

  // 4. Gate preview: what content:build will publish ---------------------------------------------
  if (!dryRun && examSummaries.length > 0 && existsSync(join(out, 'rights', 'grants.yaml'))) {
    const content = loadContent(out);
    for (const e of content.errors) globalNotes.push(`${posixRel(out, e.file)}: ${e.message}`);
    for (const s of examSummaries) {
      const examRec = content.exams.find((x) => x.id === s.examId);
      const examGate = examRec
        ? gateTierB(examRec, runChecks(examRec))
        : { publish: false, reasons: ['no exam record'] };
      s.examBlocked = examGate.publish ? [] : examGate.reasons;
      for (const rec of content.contest.filter((c) => c.problem.exam_id === s.examId)) {
        const g = gateTierC(rec, runChecks(rec), examGate.publish);
        if (g.publish) s.publishable += 1;
        for (const pr of pages) {
          const o =
            pr.examId === s.examId
              ? pr.problems?.find((x) => x.n === rec.problem.n && x.status !== 'skipped')
              : undefined;
          if (!o) continue;
          if (!g.publish) o.blocked = g.reasons;
          if (g.warnings.length) o.warnings = g.warnings;
        }
      }
    }
  }

  const report: ImportReport = {
    inbox: posixRel(REPO_ROOT, inbox),
    out: posixRel(REPO_ROOT, out),
    date,
    dryRun,
    pages,
    exams: examSummaries,
    written: written.map((f) => posixRel(REPO_ROOT, f)),
    bootstrapped,
  };
  const reportDir = opts.reportDir ?? BUILD_DIR;
  mkdirSync(reportDir, { recursive: true });
  writeFileSync(join(reportDir, 'import-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  const md = reportMarkdown(report, globalNotes);
  writeFileSync(join(reportDir, 'import-report.md'), md);
  log(md);
  log(`report: ${posixRel(REPO_ROOT, join(reportDir, 'import-report.md'))}`);
  return report;
}

export function reportMarkdown(r: ImportReport, notes: readonly string[] = []): string {
  const L: string[] = [];
  L.push(`# Import report (${r.date})${r.dryRun ? ' — dry run, nothing written' : ''}`, '');
  L.push(`Inbox \`${r.inbox}\` (${r.pages.length} page(s)) → \`${r.out}\`.`);
  if (r.bootstrapped)
    L.push(`New content directory: seeded from fixtures/content (grants, taxonomy, originals).`);
  L.push('');
  if (r.exams.length > 0) {
    L.push('| Exam | Problems imported | Key | Will publish |', '|---|---|---|---|');
    for (const e of r.exams)
      L.push(
        `| ${e.label} (\`${e.examId}\`) | ${e.imported} / ${e.of} | ${e.key ? 'yes' : '**missing**'} | ${e.examBlocked.length ? '**exam blocked**' : `${e.publishable} / ${e.of}`} |`,
      );
    L.push('');
  }
  for (const e of r.exams) {
    L.push(`## ${e.label}`);
    if (!e.key) L.push(`- No answer key yet: save the "${e.label} Answer Key" page too, then import again.`);
    for (const b of e.examBlocked) L.push(`- Exam blocked: ${b}`);
    for (const p of r.pages.filter((x) => x.examId === e.examId)) {
      L.push(
        `- ${p.kind === 'answer_key' ? 'Answer Key' : p.kind === 'problem' ? 'Single problem page' : 'Problems page'} \`${p.file}\`: ${p.status}${p.reason ? ` (${p.reason})` : ''}`,
      );
      if (p.key) L.push(`  - ${p.key.answers} answers${p.key.written ? ' written' : ''}`);
      for (const n of p.notes) L.push(`  - note: ${n}`);
      for (const o of p.problems ?? []) {
        if (o.status === 'skipped') L.push(`  - #${o.n} **skipped**: ${o.reason}`);
        for (const b of o.blocked ?? []) L.push(`  - #${o.n} imported, but **blocked at build**: ${b}`);
        for (const w of o.warnings ?? []) L.push(`  - #${o.n} warning: ${w}`);
        for (const n of o.notes ?? []) L.push(`  - #${o.n} note: ${n}`);
      }
    }
    L.push('');
  }
  const skipped = r.pages.filter(
    (p) => !p.examId || (p.status === 'skipped' && !r.exams.some((e) => e.examId === p.examId)),
  );
  if (skipped.length > 0) {
    L.push('## Pages not imported');
    for (const p of skipped) L.push(`- \`${p.file}\` "${p.title}": ${p.reason ?? p.status}`);
    L.push('');
  }
  if (notes.length > 0) {
    L.push('## Notes');
    for (const n of notes) L.push(`- ${n}`);
    L.push('');
  }
  L.push(
    `Next: \`CONTENT_DIR=${r.out} pnpm content:build\` (then \`pnpm build\` with the same CONTENT_DIR) publishes what passed.`,
  );
  return `${L.join('\n')}\n`;
}

// The command line (`pnpm content:import`) lives in ../import-cli.ts.
