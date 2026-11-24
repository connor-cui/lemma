// pnpm content:build â€” CONTENT_DIR (default fixtures/content) â†’ build/content.sqlite,
// build/check-report.json, apps/web/src/data/generated/*.json, apps/web/public/idx/v<hash>/*.json,
// apps/web/public/d/<sha256>.svg and apps/web/src/lib/keys.generated.ts (CONTRACTS "Build outputs").
//
// Enforces: the publish gate (Â§6.8), the rights build invariant (Â§5.7), stable append-only
// problem_idx (Â§10.4), no answers/hints/solutions in public outputs (AT-M1-03), and the static
// file-count ceiling (Â§18.2). Exits non-zero when a `published: true` record is blocked.

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import {
  aopsExamUrl,
  aopsProblemUrlTemplate,
  CONTEST_LABEL,
  type Contest,
  liveExamUrl,
  liveProblemUrlTemplate,
} from '@trainer/content-schema';
import {
  type CheckResult,
  c19Warnings,
  extensionFor,
  isRasterMime,
  KATEX_VERSION,
  type LoadedDiagram,
  labelMetrics,
  longDescHtml,
  recordAttributionHtml,
  recordRenderHash,
  renderProblem,
  sanitizeSvg,
  type TierORecord,
} from '@trainer/render';
import {
  FAMILIES,
  type Family,
  FLAG,
  type IndexItem,
  VARIANT_CODE,
  writeBankIndex,
} from '../../index-builder/src/index';
import { type Content, loadContent } from './content';
import { contestPass } from './contest-pass';
import * as core from './core-adapter';
import { gateTierB, gateTierC, gateTierO } from './gate';
import { statementHashOf } from './hash';
import { appendIds, assertIdxStable, IdxStabilityError } from './idx';
import {
  type BuildPaths,
  contentDir,
  DEFAULT_BUILD_PATHS,
  FIXTURE_CONTENT_DIR,
  posixRel,
  REPO_ROOT,
  WEB_DIR,
} from './paths';
import {
  c20Notice,
  checkAllAsync,
  loadErrorRows,
  printRows,
  summarize,
  toRows,
  writeReport,
  yieldToLoop,
} from './report';
import { gitTrackedLeaks, listFiles, scanPublic } from './scan';
import { type Difficulty, writeStore } from './store';
import { refreshTrivialReport } from './trivial/import';

export const STATIC_FILE_LIMIT = 18_000;
/** Author-estimate SD inflation for Tier O originals (Â§7.4, START). */
const AUTHOR_SD_PLUS = 0.5;

const round = (x: number, k = 4) => Math.round(x * 10 ** k) / 10 ** k;

/** Stored D: unrounded clamped display value, 3 decimals (CONTRACTS round-A rule 1). */
export function storedD(b: number): number {
  return core.toDisplayStored(b);
}

/** The item's own place, for an exam item (core's OwnPosition). Originals have none. */
export type OwnPosition = NonNullable<Parameters<typeof core.positionEquivalent>[2]>;

/**
 * Position equivalent of the D a student sees (the badge value), so text and number agree (Â§7.8).
 * Exam items pass their own `{ contest, n, state }` (UI-B-07): the text then never puts the item
 * "above" or "below" its own position, and a rough rating (which *is* the position prior) reads as
 * the item's own number.
 */
export function equivFor(
  d: number,
  state: core.RatingState,
  table: core.EquivalentsTable,
  own?: OwnPosition,
): string {
  return core.positionEquivalent(core.displayForState(d, state), table, own);
}

function writeJson(file: string, data: unknown): number {
  mkdirSync(dirname(file), { recursive: true });
  const body = `${JSON.stringify(data, null, 2)}\n`;
  writeFileSync(file, body);
  return Buffer.byteLength(body);
}

function readJsonIf<T>(file: string): T | null {
  try {
    return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : null;
  } catch {
    return null;
  }
}

/** Previously published idx mappings: the last build's lock file and the generated outputs. */
/**
 * The real library (content/) and the fixtures each keep their own idx lock (M2: both are built on
 * one machine). The generated outputs count only when the last build was of the same directory.
 */
function dirId(dir: string): string {
  return createHash('sha256').update(dir).digest('hex').slice(0, 8);
}

function previousIdx(paths: BuildPaths, dir: string): { source: string; map: Record<string, number> }[] {
  const out: { source: string; map: Record<string, number> }[] = [];
  const lockName = `problem_idx.last-${dirId(dir)}.json`;
  const lock = readJsonIf<Record<string, number>>(join(paths.buildDir, lockName));
  if (lock) out.push({ source: `build/${lockName}`, map: lock });
  const from = existsSync(join(paths.buildDir, 'generated-from.txt'))
    ? readFileSync(join(paths.buildDir, 'generated-from.txt'), 'utf8').trim()
    : dirId(dir);
  if (from !== dirId(dir)) return out;
  const probs = readJsonIf<{ id: string; idx: number }[]>(join(paths.generatedDir, 'problems.json'));
  if (Array.isArray(probs))
    out.push({ source: 'generated problems.json', map: Object.fromEntries(probs.map((p) => [p.id, p.idx])) });
  const exams = readJsonIf<{ problems: { problem_id: string; idx: number }[] }[]>(
    join(paths.generatedDir, 'exams.json'),
  );
  if (Array.isArray(exams)) {
    out.push({
      source: 'generated exams.json',
      map: Object.fromEntries(exams.flatMap((e) => e.problems.map((p) => [p.problem_id, p.idx]))),
    });
  }
  return out;
}

export interface BuildSummary {
  ok: boolean;
  blocked: { record: string; reasons: string[] }[];
  outputs: { path: string; bytes: number }[];
  /** Tier C records published (M2), and warnings they carry (listed, not blocking). */
  publishedC?: string[];
  warningsC?: { record: string; warnings: string[] }[];
}

export interface BuildOptions {
  updateSnapshot?: boolean;
  quiet?: boolean;
  /** Output locations (default: the real web app and build/; tests pass a scratch dir, REN-B-13). */
  paths?: BuildPaths;
  /** Content directory (default: CONTENT_DIR or fixtures/content). */
  contentDir?: string;
  /** Per-record Tier C check cache in build/ (default on; tests turn it off). */
  checkCache?: boolean;
}

/**
 * The bank index's D field (CONTRACTS round-B rule 1, GRD-B-03): the stored 3-decimal D in
 * thousandths, so the bank decodes exactly the D that problems.json and exams.json carry.
 */
export function dMilli(d: number): number {
  return Math.round(d * 1000);
}

/** Smallest label of a published diagram at natural size in CSS px (2 decimals), or null. */
function labelPxNatural(d: Parameters<typeof labelMetrics>[0]): number | null {
  const m = labelMetrics(d);
  return m.problems.length === 0 && m.labelPxNatural !== null
    ? Math.round(m.labelPxNatural * 100) / 100
    : null;
}

/**
 * KaTeX must be one version for the renderer (markup) and the web app (katex.min.css and fonts);
 * C15 cannot see CSS (REN-B-11a). Returns a problem string, or null when they agree.
 */
export function katexVersionMismatch(webDir = WEB_DIR): string | null {
  try {
    const req = createRequire(join(webDir, 'package.json'));
    const web = (JSON.parse(readFileSync(req.resolve('katex/package.json'), 'utf8')) as { version: string })
      .version;
    return web === KATEX_VERSION
      ? null
      : `apps/web resolves katex@${web}; the renderer uses katex@${KATEX_VERSION}`;
  } catch (e) {
    return `cannot resolve katex from apps/web (${e instanceof Error ? e.message : String(e)})`;
  }
}

export async function build(opts: BuildOptions = {}): Promise<BuildSummary> {
  const log = opts.quiet ? () => {} : (...a: unknown[]) => console.log(...a);
  const paths = opts.paths ?? DEFAULT_BUILD_PATHS;
  const { buildDir, generatedDir, publicDir, keysFile, webDir } = paths;
  const builtAt = new Date().toISOString();
  const t0 = Date.now();
  const dir = opts.contentDir ?? contentDir();
  log(`content:build  CONTENT_DIR=${posixRel(REPO_ROOT, dir)}`);
  const content: Content = loadContent(dir);
  const outputs: { path: string; bytes: number }[] = [];
  const blocked: { record: string; reasons: string[] }[] = [];
  let ok = true;

  if (content.errors.length > 0) {
    const rows = loadErrorRows(content.errors);
    writeReport(rows, join(buildDir, 'check-report.json'));
    printRows(rows);
    log('content failed schema validation; nothing built');
    return { ok: false, blocked, outputs };
  }

  // 1. Checks ------------------------------------------------------------------------------
  const tChecks = Date.now();
  log(
    `loaded ${content.exams.length} exam(s), ${content.problems.length} original(s), ${content.contest.length} contest problem(s) in ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );
  const results = await checkAllAsync([...content.exams, ...content.problems], (done, total) =>
    log(`checks: ${done}/${total} records (${((Date.now() - tChecks) / 1000).toFixed(0)} s)`),
  );
  // Tier C streams one record at a time with a resumable per-record cache (contest-pass.ts).
  const passC = await contestPass(
    content.contest,
    opts.checkCache === false
      ? null
      : join(buildDir, `check-cache-${createHash('sha256').update(dir).digest('hex').slice(0, 8)}.ndjson`),
    (s2) => log(s2),
    dir,
  );
  for (const [id, e] of passC) results.set(id, e.results);
  const rows = toRows(results.values());
  writeReport(rows, join(buildDir, 'check-report.json'));
  const s = summarize(rows);
  log(`checks: ${s.pass} pass, ${s.warn} warn, ${s.fail} fail`);
  const c20 = c20Notice(
    rows,
    [...content.problems, ...content.contest].filter((p) => p.diagrams.length > 0).map((p) => p.id),
  );
  if (c20) log(`note: ${c20}`);

  // 2. problem_idx: stable and append-only ------------------------------------------------
  const exams = [...content.exams].sort((a, b) => (a.id < b.id ? -1 : 1));
  const problems = [...content.problems].sort((a, b) => (a.id < b.id ? -1 : 1));
  const allIds = [
    ...exams.flatMap((e) => e.exam.problems.map((p) => `${e.id}-${p.n}`)),
    ...problems.map((p) => p.id),
  ];
  let idx: Record<string, number>;
  try {
    for (const prev of previousIdx(paths, dir)) assertIdxStable(prev.map, content.idx, prev.source);
    const { next, added } = appendIds(content.idx, allIds);
    assertIdxStable(content.idx, next, 'problem_idx.json');
    idx = next;
    if (added.length > 0) {
      const sorted = Object.fromEntries(Object.entries(next).sort((a, b) => a[1] - b[1]));
      writeFileSync(join(dir, 'problem_idx.json'), `${JSON.stringify(sorted, null, 2)}\n`);
      log(`problem_idx: appended ${added.length} id(s)`);
    }
  } catch (e) {
    if (e instanceof IdxStabilityError) {
      console.error(e.message);
      return { ok: false, blocked, outputs };
    }
    throw e;
  }

  // 3. Publish gate --------------------------------------------------------------------------
  const publishedO = new Set<string>();
  const publishedB = new Set<string>();
  const linksB = new Set<string>();
  for (const rec of problems) {
    const g = gateTierO(rec, results.get(rec.id) ?? []);
    if (g.publish) publishedO.add(rec.id);
    else {
      blocked.push({ record: rec.id, reasons: g.reasons });
      if (rec.problem.published) ok = false;
    }
  }
  // An exam with imported text (Tier C records) that is blocked, typically because its Answer Key
  // page was not saved yet, is reported but does not fail the build (M2 bulk imports). Every other
  // blocked exam fails the build, as in M1.
  const importedExams = new Set(content.contest.map((c) => c.problem.exam_id));
  for (const rec of exams) {
    const g = gateTierB(rec, results.get(rec.id) ?? []);
    if (g.publish) {
      publishedB.add(rec.id);
      if (g.links && rec.exam.links?.enabled) linksB.add(rec.id);
    } else {
      blocked.push({ record: rec.id, reasons: g.reasons });
      if (!importedExams.has(rec.id)) ok = false;
    }
  }
  // Tier C (M2): a blocked import is reported, but it does not fail the build: imports are bulk
  // content, and one unparsable formula must not take the whole site down. `ok` stays true.
  const contestRecs = [...content.contest].sort((a, b) =>
    a.problem.exam_id === b.problem.exam_id
      ? a.problem.n - b.problem.n
      : a.problem.exam_id < b.problem.exam_id
        ? -1
        : 1,
  );
  const publishedC = new Set<string>();
  const warningsC: { record: string; warnings: string[] }[] = [];
  for (const rec of contestRecs) {
    const pass = passC.get(rec.id);
    const g = gateTierC(
      rec,
      results.get(rec.id) ?? [],
      publishedB.has(rec.problem.exam_id),
      pass?.renderFailures,
    );
    if (g.publish) {
      publishedC.add(rec.id);
      if (g.warnings.length > 0) warningsC.push({ record: rec.id, warnings: g.warnings });
    } else blocked.push({ record: rec.id, reasons: g.reasons });
  }
  /** Exams whose every problem has a published Tier C record (`has_text`). */
  const hasText = new Set(
    exams
      .filter((e) => publishedB.has(e.id))
      .filter((e) => e.exam.problems.every((p) => publishedC.has(`${e.id}-${p.n}`)))
      .map((e) => e.id),
  );

  // 4. Difficulty: position prior only (Â§7.6 "Rough guess") --------------------------------
  // D is stored UNROUNDED (clamped, 3 decimals) and rounded once, at display time, with
  // displayForState (CONTRACTS round-A rule 1; GRD-A-01/02/14). Equivalents tables are built from
  // the unrounded D, and `equiv` is the equivalent of the value the badge shows.
  const difficulty = new Map<string, Difficulty>();
  const sdDisplay = new Map<string, number>();
  const raw = new Map<string, { contest: Contest; b: number; sd: number; d: number; n?: number }>();
  const ratingOf = new Map(
    content.contest.flatMap((c) =>
      c.problem.source_rating !== undefined ? [[c.id, c.problem.source_rating]] : [],
    ),
  );
  for (const rec of exams) {
    for (const p of rec.exam.problems) {
      const id = `${rec.id}-${p.n}`;
      const rating = ratingOf.get(id);
      const { b, sd } =
        rating !== undefined
          ? core.priorFromRating(rating, rec.exam.year)
          : core.priorFor(rec.exam.contest, p.n, rec.exam.year, rec.exam.n_problems);
      raw.set(`${rec.id}-${p.n}`, { contest: rec.exam.contest, b, sd, d: storedD(b), n: p.n });
    }
  }
  for (const rec of problems) {
    const band = rec.problem.intended_band;
    const prior = core.priorFor(band.contest, band.n, band.year);
    const sd = prior.sd + AUTHOR_SD_PLUS;
    raw.set(rec.id, { contest: band.contest, b: prior.b, sd, d: storedD(prior.b) });
  }
  const itemTable = exams
    .filter((e) => publishedB.has(e.id))
    .flatMap((e) =>
      e.exam.problems.map((p) => ({ contest: e.exam.contest, n: p.n, d: raw.get(`${e.id}-${p.n}`)?.d ?? 0 })),
    );
  const built = core.buildEquivalents(
    itemTable.filter((x): x is typeof x & { contest: core.Contest } => core.isCoreContest(x.contest)),
  );
  const tables: core.EquivalentsTable[] = core
    .priorEquivalents()
    .map((t) => built.find((x) => x.contest === t.contest) ?? t);
  for (const [id, r] of raw) {
    const sdD = core.sdToDisplay(r.sd);
    const state = core.ratingState(sdD, 0);
    const table = tables.find((t) => t.contest === r.contest);
    difficulty.set(id, {
      b: round(r.b),
      sd: round(r.sd),
      d: r.d,
      state,
      // Exam items carry their own position (UI-B-07); originals have none.
      // Proof olympiads have no equivalents table (core models AMC/AIME only): a rough rating is
      // the position prior, so it reads as the item's own number, as for the other contests.
      equiv:
        !table && r.n !== undefined && !core.isCoreContest(r.contest)
          ? `about ${CONTEST_LABEL[r.contest]} #${r.n}`
          : table
            ? equivFor(
                r.d,
                state,
                table,
                r.n === undefined || !core.isCoreContest(r.contest)
                  ? undefined
                  : { contest: r.contest, n: r.n, state },
              )
            : '',
    });
    sdDisplay.set(id, round(sdD));
  }

  // 5. Render published originals and their diagrams ------------------------------------------
  const dDir = join(publicDir, 'd');
  rmSync(dDir, { recursive: true, force: true });
  mkdirSync(dDir, { recursive: true });
  // Contest solutions (tools/scripts/load-solutions.ts): their text lives only in D1, served by
  // /api/solution on click. Here: the ids that have one (a has_solution flag, no text) and the figures
  // they draw on, copied byte for byte under the same content-addressed names as problem figures.
  const solutionIds = new Set(readJsonIf<{ ids: string[] }>(join(dir, 'solutions', 'index.json'))?.ids ?? []);
  const solutionImgDir = join(dir, 'solutions', 'img');
  if (existsSync(solutionImgDir)) {
    for (const f of readdirSync(solutionImgDir)) {
      if (/^[0-9a-f]{64}\.(?:png|gif|jpg|svg)$/.test(f)) copyFileSync(join(solutionImgDir, f), join(dDir, f));
    }
  }
  const displayAssets = new Map<string, string>();
  const rendered = new Map<
    string,
    {
      statement_html: string;
      choices: { label: string; html: string }[] | null;
      hints: { level: number; html: string }[];
      solution_html: string;
    }
  >();
  const problemsJson: unknown[] = [];
  const snapshot: Record<string, string> = {};
  /**
   * Publishes one statement or choice figure. SVG is sanitized (as in M1); raster figures (PNG, GIF,
   * JPEG; M2 Tier C) are copied byte for byte, never re-encoded, redrawn or generated.
   */
  const publishDiagram = (recId: string, d: LoadedDiagram) => {
    if (d.meta.role.startsWith('solution_') || !d.display.bytes) return null;
    let bytes: Buffer;
    let ext: string;
    if (isRasterMime(d.meta.mime)) {
      bytes = Buffer.from(d.display.bytes);
      ext = extensionFor(d.meta.mime);
    } else {
      const svg = sanitizeSvg(new TextDecoder().decode(d.display.bytes));
      bytes = Buffer.from(`${svg.svg}\n`, 'utf8');
      ext = 'svg';
    }
    const sha = createHash('sha256').update(bytes).digest('hex');
    writeFileSync(join(dDir, `${sha}.${ext}`), bytes);
    displayAssets.set(`${recId}-d${d.meta.n}`, sha);
    return {
      n: d.meta.n,
      role: d.meta.role,
      url: `/d/${sha}.${ext}`,
      width: d.meta.width,
      height: d.meta.height,
      alt: d.meta.alt,
      long_desc_html: longDescHtml(d.meta.long_desc),
      not_to_scale: d.meta.not_to_scale,
      // Whenever C19 warns for this asset (small or unmeasurable labels, every raster figure), the
      // page offers zoom. A narrow variant is measured against its own width.
      tap_to_enlarge: c19Warnings(d).length > 0,
      // Smallest label at natural size in CSS px (null: no labels or unmeasurable), so the zoom
      // view can size itself to reach 11 px (DIA-B-02, web side).
      label_px_natural: labelPxNatural(d),
    };
  };
  for (const rec of problems) {
    const r = renderProblem(rec);
    snapshot[rec.id] = recordRenderHash(rec);
    const out = {
      statement_html: r.statement.html,
      choices: rec.problem.choices ? r.choices.map((c) => ({ label: c.label, html: c.render.html })) : null,
      hints: r.hints.map((h) => ({ level: h.level, html: h.render.html })),
      solution_html: r.solution.html,
    };
    rendered.set(rec.id, out);
    if (!publishedO.has(rec.id)) continue;
    // Solution diagrams would reveal the solution: they never reach public/d. Statement and
    // choice diagrams (role statement | choice_A â€¦ choice_E) are all published in diagrams[];
    // the web app renders choice_X inside choice X (CONTRACTS round-A rule 4).
    const diagrams = rec.diagrams.flatMap((d) => publishDiagram(rec.id, d) ?? []);
    problemsJson.push({
      id: rec.id,
      slug: rec.id,
      idx: idx[rec.id],
      tier: 'O',
      format: rec.problem.format,
      statement_html: out.statement_html,
      choices: out.choices,
      diagrams,
      topics: rec.problem.topics,
      techniques: rec.problem.techniques,
      difficulty: difficulty.get(rec.id),
      attribution_html: recordAttributionHtml(rec),
    });
  }

  // 5b. Tier C contest problems (M2): same shape as Tier O plus tier 'C', exam_id, n, source_url.
  // No answers, hints or solutions; grading goes through /api/grade with the exam's key.
  const examById = new Map(exams.map((e) => [e.id, e]));
  let emitted = 0;
  for (const rec of contestRecs) {
    if (++emitted % 200 === 0) await yieldToLoop();
    const pass = passC.get(rec.id);
    if (!pass) continue;
    snapshot[rec.id] = pass.renderHash;
    if (!publishedC.has(rec.id)) continue;
    const p = rec.problem;
    const exam = examById.get(p.exam_id);
    const slot = exam?.exam.problems.find((x) => x.n === p.n);
    const diagrams = rec.diagrams.flatMap((d) => publishDiagram(rec.id, d) ?? []);
    const choices = p.choices ? pass.choices : null;
    problemsJson.push({
      id: rec.id,
      slug: rec.id,
      idx: idx[rec.id],
      tier: 'C',
      format: p.format,
      statement_html: pass.statement_html,
      choices,
      diagrams,
      // Primary subject (algebra | geometry | number_theory | combinatorics), from content/topics.json.
      ...(slot?.subject ? { subject: slot.subject } : {}),
      topics: slot?.topics ?? [],
      techniques: slot?.techniques ?? [],
      difficulty: difficulty.get(rec.id),
      attribution_html: recordAttributionHtml(rec),
      exam_id: p.exam_id,
      n: p.n,
      // Labels (M2): "2019 AMC 10B #17"; problem_id stays `${exam_id}-${n}`.
      contest: exam?.exam.contest ?? null,
      year: exam?.exam.year ?? null,
      variant: exam?.exam.variant ?? null,
      ...(exam?.exam.round ? { round: exam.exam.round } : {}),
      source_label: exam ? `${exam.exam.label} #${p.n}` : rec.id,
      source_url: p.source_url,
      // Shared problems (AMC 10/12, USAJMO/USAMO, any repeat found by hash): the canonical id. The
      // record still carries the text, so its own page and mock exam render; the shuffler dedupes.
      dup_of: p.dup_of,
      statement_hash: statementHash(rec),
      ...(solutionIds.has(rec.id) ? { has_solution: true } : {}),
    });
  }

  // 6. Exams -----------------------------------------------------------------------------------
  const examsJson = exams
    .filter((e) => publishedB.has(e.id))
    .map((rec) => {
      const e = rec.exam;
      let links: Record<string, string> | null = null;
      if (linksB.has(rec.id) && e.links) {
        links = {};
        if (content.links.aops_enabled && e.links.aops) {
          links.aops_exam_url = aopsExamUrl(e.links.aops.slug);
          links.aops_solution_url_template = aopsProblemUrlTemplate(
            e.links.aops.slug,
            e.links.aops.problem_tpl,
          );
        }
        if (content.links.live_enabled && e.links.live) {
          links.live_exam_url = liveExamUrl(e.links.live.path);
          links.live_solution_url_template = liveProblemUrlTemplate(
            e.links.live.path,
            e.links.live.problem_tpl,
          );
        }
        if (Object.keys(links).length === 0) links = null;
      }
      return {
        exam_id: e.exam_id,
        contest: e.contest,
        year: e.year,
        variant: e.variant,
        label: e.label,
        n_problems: e.n_problems,
        answer_format: e.answer_format,
        key_grade: rec.key?.grade ?? null,
        // Every problem has a published Tier C record: the page is the split-screen mock exam (M2).
        has_text: hasText.has(rec.id),
        links,
        ...(e.round ? { round: e.round, round_label: e.round_label ?? e.round } : {}),
        problems: e.problems.map((p) => {
          const id = `${e.exam_id}-${p.n}`;
          return {
            problem_id: id,
            idx: idx[id],
            n: p.n,
            format: p.format ?? e.answer_format,
            has_text: publishedC.has(id),
            ...(p.subject ? { subject: p.subject } : {}),
            topics: p.topics,
            techniques: p.techniques,
            difficulty: difficulty.get(id),
          };
        }),
      };
    });

  // 7. Bank index ------------------------------------------------------------------------------
  const topicIds = content.taxonomy.topics.map((t) => t.id);
  const techIds = content.taxonomy.techniques.map((t) => t.id);
  const items: IndexItem[] = [];
  for (const rec of exams) {
    if (!publishedB.has(rec.id)) continue;
    // Imported exams list only problems whose text published (no text-less rows, M2).
    const imported = importedExams.has(rec.id);
    for (const p of rec.exam.problems) {
      const id = `${rec.id}-${p.n}`;
      if (imported && !publishedC.has(id)) continue;
      const d = difficulty.get(id) as Difficulty;
      items.push({
        family: rec.exam.contest as Family,
        problemIdx: idx[id] as number,
        year: rec.exam.year,
        variant: rec.exam.variant,
        number: p.n,
        topics: p.topics,
        techniques: p.techniques,
        d: d.d,
        stateCode: core.STATE_CODE[d.state],
        flags:
          (p.has_diagram ? FLAG.hasDiagram : 0) |
          (rec.key?.grade === 'placeholder' ? FLAG.placeholderKey : 0) |
          (linksB.has(rec.id) ? FLAG.solutionLinks : 0) |
          (publishedC.has(id) ? FLAG.hasText : 0),
      });
    }
  }
  for (const rec of problems) {
    if (!publishedO.has(rec.id)) continue;
    const d = difficulty.get(rec.id) as Difficulty;
    items.push({
      family: 'orig',
      problemIdx: idx[rec.id] as number,
      year: 0,
      variant: '',
      number: Number(rec.id.slice(2)),
      topics: rec.problem.topics,
      techniques: rec.problem.techniques,
      d: d.d,
      stateCode: core.STATE_CODE[d.state],
      flags: (rec.problem.diagrams.length > 0 ? FLAG.hasDiagram : 0) | FLAG.onScreen,
    });
  }
  // The bank decodes dMilli / 1000, which must be exactly the stored D (GRD-B-03).
  for (const it of items) {
    if (dMilli(it.d) / 1000 !== it.d) {
      ok = false;
      console.error(`bank index: D ${it.d} of problem_idx ${it.problemIdx} is not a 3-decimal value`);
    }
  }
  const bank = writeBankIndex(publicDir, items, topicIds, techIds);
  for (const f of Object.values(bank.files)) outputs.push({ path: f.path, bytes: f.bytes });

  // 8. Generated JSON --------------------------------------------------------------------------
  const h = createHash('sha256');
  for (const [p, b] of content.files) h.update(`${p}\0`).update(b).update('\0');
  const contentHash = h.digest('hex');
  const gen = (name: string, data: unknown) => {
    const p = join(generatedDir, name);
    outputs.push({ path: p, bytes: writeJson(p, data) });
  };
  gen('problems.json', problemsJson);
  gen('exams.json', examsJson);
  gen('equivalents.json', tables);
  gen('meta.json', {
    release_id: `${builtAt.slice(0, 10)}-${contentHash.slice(0, 8)}`,
    content_hash: contentHash,
    built_at: builtAt,
    idx_version: bank.version,
  });
  gen('taxonomy.json', {
    version: content.taxonomy.version,
    topics: content.taxonomy.topics.map((t, bit) => ({ ...t, bit })),
    techniques: content.taxonomy.techniques.map((t, bit) => ({ ...t, bit })),
    families: [...FAMILIES],
    tuple: [
      'problem_idx',
      'year',
      'variantCode',
      'number',
      'topicMask',
      'techMask',
      'dMilli',
      'stateCode',
      'flags',
    ],
    variant_codes: VARIANT_CODE,
    state_codes: core.STATE_CODE,
    flag_bits: FLAG,
  });

  // 9. Worker-only keys and solutions --------------------------------------------------------
  const KEYS: Record<string, { format: 'mc5' | 'int_0_999'; answer: string; accepted?: string[] }> = {};
  /** M2 tournament keys: `int` (any integer) and `expr` (an exact expression), Worker only. */
  const EXTRA_KEYS: Record<string, { format: 'int' | 'expr'; answer: string; accepted?: string[] }> = {};
  const EXAMS: Record<string, { contest: string; problem_ids: string[] }> = {};
  const SOLUTIONS: Record<string, { hints: { level: number; html: string }[]; solution_html: string }> = {};
  for (const rec of exams) {
    // Proof exams (USAMO, USAJMO, IMO) have no key and are never graded.
    if (!publishedB.has(rec.id) || !rec.key || rec.exam.answer_format === 'proof') continue;
    const ids: string[] = [];
    for (const p of rec.exam.problems) {
      const id = `${rec.id}-${p.n}`;
      const format = p.format ?? rec.exam.answer_format;
      // A voided problem has no correct answer, and open/proof problems have none: never graded.
      if (rec.key.void.includes(p.n)) continue;
      const answer = rec.key.entries[0]?.answers[p.n - 1] ?? '';
      const accepted = rec.key.accepted_alt[String(p.n)];
      const extra = accepted?.length ? { accepted } : {};
      if (format === 'mc5' || format === 'int_0_999') KEYS[id] = { format, answer, ...extra };
      else if (format === 'int' || format === 'expr') EXTRA_KEYS[id] = { format, answer, ...extra };
      else continue;
      ids.push(id);
    }
    EXAMS[rec.id] = { contest: rec.exam.contest, problem_ids: ids };
  }
  for (const rec of problems) {
    if (!publishedO.has(rec.id)) continue;
    const p = rec.problem;
    KEYS[rec.id] = {
      format: p.format,
      answer: p.answer,
      ...(p.accepted_alt.length ? { accepted: p.accepted_alt } : {}),
    };
    const r = rendered.get(rec.id);
    if (r) SOLUTIONS[rec.id] = { hints: r.hints, solution_html: r.solution_html };
  }
  const keysTs = [
    '// GENERATED by tools/import/src/build.ts. Do not edit. Git-ignored.',
    '// Imported ONLY by Worker endpoints (apps/web/src/pages/api/*). Never import it from a page or island.',
    '',
    "export const KEYS: Record<string, { format: 'mc5' | 'int_0_999'; answer: string; accepted?: string[] }> =",
    `  ${JSON.stringify(KEYS, null, 2).replace(/\n/g, '\n  ')};`,
    '',
    'export const EXAMS: Record<string, { contest: string; problem_ids: string[] }> =',
    `  ${JSON.stringify(EXAMS, null, 2).replace(/\n/g, '\n  ')};`,
    '',
    'export const SOLUTIONS: Record<string, { hints: { level: number; html: string }[]; solution_html: string }> =',
    `  ${JSON.stringify(SOLUTIONS, null, 2).replace(/\n/g, '\n  ')};`,
    '',
    '// M2 tournament keys (format int: any integer; expr: an exact expression, compare as written).',
    "export const EXTRA_KEYS: Record<string, { format: 'int' | 'expr'; answer: string; accepted?: string[] }> =",
    `  ${JSON.stringify(EXTRA_KEYS)};`,
    '',
  ].join('\n');
  mkdirSync(dirname(keysFile), { recursive: true });
  writeFileSync(keysFile, keysTs);
  outputs.push({ path: keysFile, bytes: Buffer.byteLength(keysTs) });

  // 10. Content store ------------------------------------------------------------------------
  mkdirSync(buildDir, { recursive: true });
  const dbFile = join(buildDir, 'content.sqlite');
  const store = writeStore(dbFile, {
    content,
    idx,
    results,
    publishedO,
    publishedB,
    linksB,
    difficulty,
    sdDisplay,
    rendered,
    displayAssets,
    publishedC,
    builtAt,
    scale: core.SCALE_V1,
  });
  outputs.push({ path: dbFile, bytes: readFileSync(dbFile).length });
  writeJson(join(buildDir, `problem_idx.last-${dirId(dir)}.json`), idx);
  writeFileSync(join(buildDir, 'generated-from.txt'), `${dirId(dir)}\n`);
  writeJson(join(buildDir, 'render-snapshot.json'), snapshot);
  if (opts.updateSnapshot) {
    const rel = Object.fromEntries(
      Object.entries(snapshot).filter(([id]) => publishedO.has(id) || publishedC.has(id)),
    );
    writeJson(join(dir, 'release', 'render-snapshot.json'), rel);
    log('release snapshot updated');
  } else if (publishedO.size > 0 && !existsSync(join(dir, 'release', 'render-snapshot.json'))) {
    // Without a baseline C15 passes everything as "first release", so a renderer upgrade would
    // re-render every statement silently (REN-B-05, CONTRACTS round-B rule 5).
    ok = false;
    console.error(
      'no release snapshot (release/render-snapshot.json) for a content dir with published originals; run content:build --update-snapshot for a first release',
    );
  }
  // Always the real web app: that is where katex.min.css is served from.
  const katexProblem = katexVersionMismatch(WEB_DIR);
  if (katexProblem) {
    ok = false;
    console.error(`KaTeX version mismatch: ${katexProblem}`);
  }
  for (const f of listFiles(dDir)) outputs.push({ path: f, bytes: readFileSync(f).length });

  // 11. Static scan (AT-M1-03) and file count -------------------------------------------------
  const publicFiles = [...listFiles(generatedDir), ...listFiles(publicDir)];
  const findings = scanPublic(publicFiles, webDir, content.problems);
  if (findings.length > 0) {
    ok = false;
    console.error('public outputs leak answers or solutions:');
    for (const f of findings) console.error(`  ${f.file}: ${f.problem}`);
  }
  // M2: imported contest content (content/, content-inbox/, imported figures) is never committed.
  const tracked = gitTrackedLeaks(REPO_ROOT);
  if (tracked.findings.length > 0) {
    ok = false;
    console.error('imported contest content is tracked by git (remove it with git rm --cached):');
    for (const f of tracked.findings) console.error(`  ${f}`);
  }
  const staticCount = listFiles(publicDir).length;
  if (staticCount >= STATIC_FILE_LIMIT) {
    ok = false;
    console.error(`static file count ${staticCount} â‰¥ ${STATIC_FILE_LIMIT}`);
  }

  // 12. Report -----------------------------------------------------------------------------------
  log(`published: ${publishedO.size} original(s), ${publishedB.size} exam(s) (${linksB.size} with links)`);
  log(
    `published: ${publishedC.size} contest problem(s) with text (Tier C), ${hasText.size} exam(s) complete (has_text)`,
  );
  for (const b of blocked) {
    log(`blocked ${b.record}:`);
    for (const r of b.reasons) log(`  - ${r}`);
  }
  for (const w of warningsC) {
    log(`published with warnings ${w.record}:`);
    for (const r of w.warnings) log(`  - ${r}`);
  }
  log(
    `store: ${Object.entries(store.tables)
      .filter(([, n]) => n > 0)
      .map(([t, n]) => `${t}=${n}`)
      .join(' ')}`,
  );
  log(`static files under apps/web/public: ${staticCount} (limit ${STATIC_FILE_LIMIT})`);
  for (const o of outputs) log(`  ${posixRel(REPO_ROOT, o.path)}  ${o.bytes} B`);
  // A Trivial import report in build/ learns what this build published and blocked.
  if (refreshTrivialReport(buildDir, new Map(blocked.map((b) => [b.record, b.reasons])), publishedC, dir))
    log(`import report updated: ${posixRel(REPO_ROOT, join(buildDir, 'import-report.md'))}`);
  log(`build time ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  log(ok ? 'content:build OK' : 'content:build FAILED');
  return { ok, blocked, outputs, publishedC: [...publishedC], warningsC };
}

/**
 * Hash of a Tier C problem's text as a student reads it (statement and choices, whitespace
 * collapsed), so the same problem on AMC 10 and AMC 12 gets the same hash (M2 shuffler dedupe).
 */
export function statementHash(rec: {
  fields: readonly { kind: string; name: string; processed: string }[];
  problem?: { diagrams?: readonly { sha256: string }[] };
}): string {
  return statementHashOf(
    rec.fields
      .filter((f) => f.kind === 'statement' || f.kind === 'choice')
      .map((f) => [f.name, f.processed] as const),
    (rec.problem?.diagrams ?? []).map((d) => d.sha256),
  );
}

/** Exposed for tests: results by record for the current content directory. */
export type { CheckResult, TierORecord };

const isMain = process.argv[1] && /build\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  // A build that dies without its OK/FAILED line must never look like success (M2 scale).
  process.on('unhandledRejection', (e) => {
    console.error('content:build FAILED: unhandled rejection', e);
    process.exit(1);
  });
  let finished = false;
  process.on('exit', (code) => {
    if (!finished && code === 0) {
      console.error('content:build FAILED: exited before finishing (killed, or out of memory?)');
      process.exitCode = 1;
    }
  });
  const r = await build({
    updateSnapshot: process.argv.includes('--update-snapshot'),
    // --fixtures: the synthetic/fixture library (tests, e2e); default: content/ when present.
    ...(process.argv.includes('--fixtures') ? { contentDir: FIXTURE_CONTENT_DIR } : {}),
  });
  finished = true;
  process.exitCode = r.ok ? 0 : 1;
}
