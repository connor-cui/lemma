// The Tier C pass of content:build (M2 scale: ~17k contest problems on a 6 GB machine).
//
// One record at a time: run the checks, keep only what the outputs need (the published HTML, the
// render hash, the math-failure list), then drop the record's renders. Results are cached per
// record in build/check-cache.ndjson, keyed by a hash of everything the checks read, so an
// interrupted or repeated build resumes instead of starting from zero.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  writeSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type CheckResult,
  forgetRender,
  RENDERER_ID,
  recordRenderHash,
  renderProblem,
  runChecks,
  type TierCRecord,
} from '@trainer/render';
import { yieldToLoop } from './report';

/** Bump when a check, the gate's render rule or the cached output shape changes. */
export const CHECK_CACHE_VERSION = 'tier-c-pass/1';

export interface ContestPassEntry {
  key: string;
  id: string;
  results: CheckResult[];
  /** Fields with math that failed to render (the gate's build invariant). */
  renderFailures: string[];
  statement_html: string;
  choices: { label: string; html: string }[] | null;
  renderHash: string;
}

/** Everything the checks of a Tier C record read, hashed. */
export function contestKey(rec: TierCRecord, today: string): string {
  const h = createHash('sha256');
  h.update(`${CHECK_CACHE_VERSION}\n${RENDERER_ID}\n${today}\n${rec.fixtureMode}\n`);
  h.update(JSON.stringify(rec.problem));
  h.update(JSON.stringify(rec.exam));
  h.update(`\n${rec.answer}\n${rec.keyGrade}\n${rec.snapshot?.[rec.id] ?? ''}\n`);
  h.update(JSON.stringify(rec.grants));
  for (const d of rec.diagrams) {
    h.update(`${d.meta.file}:`);
    if (d.display.bytes) h.update(d.display.bytes);
  }
  return h.digest('hex');
}

function loadCache(file: string): Map<string, ContestPassEntry> {
  const out = new Map<string, ContestPassEntry>();
  if (!existsSync(file)) return out;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    try {
      const e = JSON.parse(line) as ContestPassEntry;
      out.set(e.key, e);
    } catch {
      // A line cut short by an interrupted build: ignore it.
    }
  }
  return out;
}

/** Records per child process when many records need checking (keeps each process's heap small). */
export const WORKER_CHUNK = 2000;
/** Below this many uncached records the pass runs in-process. */
export const WORKER_MIN = 1500;

/**
 * Runs the uncached part of the pass in child processes, WORKER_CHUNK records each, so memory
 * never accumulates across the whole library (jsdom and KaTeX garbage outruns the collector in one
 * long process on a 6 GB machine). Each child appends to the cache; the parent then reads it.
 */
function runWorkers(
  contentDirPath: string,
  cacheFile: string,
  total: number,
  log: (s: string) => void,
): void {
  const req = createRequire(import.meta.url);
  const tsxCli = join(dirname(req.resolve('tsx/package.json')), 'dist', 'cli.mjs');
  const worker = join(dirname(fileURLToPath(import.meta.url)), 'contest-pass-worker.ts');
  for (let start = 0; start < total; start += WORKER_CHUNK) {
    const end = Math.min(total, start + WORKER_CHUNK);
    const t = Date.now();
    const r = spawnSync(
      process.execPath,
      [tsxCli, worker, contentDirPath, cacheFile, String(start), String(end)],
      {
        stdio: ['ignore', 'inherit', 'inherit'],
        env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=1536' },
      },
    );
    if (r.status !== 0)
      throw new Error(
        `Tier C check worker for records ${start}-${end} failed (exit ${r.status ?? r.signal})`,
      );
    log(
      `contest checks: records ${start}-${end} checked in a worker (${((Date.now() - t) / 1000).toFixed(0)} s)`,
    );
  }
}

export async function contestPass(
  records: readonly TierCRecord[],
  cacheFile: string | null,
  log: (s: string) => void,
  contentDirPath?: string,
  /** Worker mode: only append to the cache (the parent compacts it). */
  appendOnly = false,
): Promise<Map<string, ContestPassEntry>> {
  const today = new Date().toISOString().slice(0, 10);
  let cache = cacheFile ? loadCache(cacheFile) : new Map<string, ContestPassEntry>();
  if (cacheFile && contentDirPath) {
    const misses = records.filter((r) => {
      const e = cache.get(contestKey(r, today));
      return !e || e.id !== r.id;
    }).length;
    if (misses >= WORKER_MIN) {
      log(`contest checks: ${misses} record(s) to check; using worker processes`);
      cache = new Map();
      runWorkers(contentDirPath, cacheFile, records.length, log);
      cache = loadCache(cacheFile);
    }
  }
  if (cacheFile) mkdirSync(dirname(cacheFile), { recursive: true });
  const out = new Map<string, ContestPassEntry>();
  const t0 = Date.now();
  let hits = 0;
  let done = 0;
  let pending: string[] = [];
  const flush = () => {
    if (cacheFile && pending.length > 0) appendFileSync(cacheFile, pending.join(''));
    pending = [];
  };
  for (const rec of records) {
    const key = contestKey(rec, today);
    let e = cache.get(key);
    if (e && e.id === rec.id) hits += 1;
    else {
      const results = runChecks(rec);
      const r = renderProblem(rec);
      e = {
        key,
        id: rec.id,
        results,
        renderFailures: r.fields
          .filter((f) => f.render.failures.length > 0 || f.render.html.includes('math-error'))
          .map((f) => `${f.name} has ${f.render.failures.length} math span(s) that failed to render`),
        statement_html: r.statement.html,
        choices: rec.problem.choices ? r.choices.map((c) => ({ label: c.label, html: c.render.html })) : null,
        renderHash: recordRenderHash(rec),
      };
      pending.push(`${JSON.stringify(e)}\n`);
      if (pending.length >= 200) flush();
    }
    // Only the strings above are kept; the record's full renders go.
    forgetRender(rec);
    out.set(rec.id, e);
    done += 1;
    if (done % 100 === 0) await yieldToLoop();
    if (done % 1000 === 0)
      log(
        `contest checks: ${done}/${records.length} (${hits} cached) ${((Date.now() - t0) / 1000).toFixed(0)} s`,
      );
  }
  flush();
  // Keep the cache to the current records (drops entries for changed or removed problems).
  if (cacheFile && !appendOnly) {
    const tmp = `${cacheFile}.tmp`;
    const fd = openSync(tmp, 'w');
    for (const e of out.values()) writeSync(fd, `${JSON.stringify(e)}\n`);
    closeSync(fd);
    renameSync(tmp, cacheFile);
  }
  log(
    `contest checks: ${records.length} record(s), ${hits} from the cache, ${((Date.now() - t0) / 1000).toFixed(0)} s`,
  );
  return out;
}
