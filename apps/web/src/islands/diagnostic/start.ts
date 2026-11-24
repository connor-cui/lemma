// Builds a new diagnostic run in the browser (loaded on Start): fetches the item pool, collects every
// problem this device has seen (attempts anywhere on the site, and earlier diagnostics), and assembles
// a baseline or a retest form that leaves them all out.
import { scoreDiagnostic } from '../../lib/diag-score';
import { type DiagResult, type DiagRun, newId, randomSeed, scoredItems, toPast } from '../../lib/diag-store';
import {
  assembleBaseline,
  assembleRetest,
  decodePool,
  type PoolTuple,
  SUBJECTS,
  type Subject,
} from '../../lib/diagnostic';
import { readAllRecords } from '../../lib/idb-read';

/** Fewer new problems than this and no test is built: it couldn't place you. */
export const MIN_FORM = 5;

/** The pool has too few problems this device hasn't seen. */
export class PoolExhausted extends Error {
  constructor(readonly available: number) {
    super('pool exhausted');
  }
}

/**
 * A new run, or PoolExhausted. A form shorter than FORM_N (the pool is running out of new problems)
 * still runs; the caller tells the student it is shorter.
 */
export async function buildRun(o: {
  idxBase: string;
  history: readonly DiagResult[];
  timed: boolean;
  minutes: number;
}): Promise<DiagRun> {
  const [res, attempts] = await Promise.all([
    fetch(`${o.idxBase}diagnostic.json`),
    readAllRecords<{ problem_id?: string }>('attempts'),
  ]);
  if (!res.ok) throw new Error(String(res.status));
  const pool = decodePool((await res.json()) as PoolTuple[]);
  const exclude = new Set<string>();
  for (const a of attempts) if (typeof a.problem_id === 'string') exclude.add(a.problem_id);
  for (const h of o.history) for (const it of h.items) exclude.add(it.id);
  const seed = randomSeed();
  const now = Date.now();
  let form: ReturnType<typeof assembleBaseline>;
  if (o.history.length === 0) {
    form = assembleBaseline(pool, { seed, exclude });
  } else {
    const past = o.history.map((h) => {
      const sc = scoreDiagnostic(scoredItems(h));
      const subjects = Object.fromEntries(SUBJECTS.map((s) => [s, sc.subjects[s].est.mean])) as Record<
        Subject,
        number
      >;
      return toPast(h, subjects);
    });
    form = assembleRetest(pool, past, { seed, exclude, index: o.history.length });
  }
  // Nearly every pool problem already seen (DQ-08): say so, never "check your connection".
  if (form.items.length < MIN_FORM) throw new PoolExhausted(form.items.length);
  const n = form.items.length;
  return {
    v: 1,
    id: newId(now),
    kind: form.kind,
    index: o.history.length,
    seed,
    items: form.items,
    responses: Array(n).fill(null),
    answered_at: Array(n).fill(null),
    flags: [],
    cur: 0,
    limit_ms: o.timed ? o.minutes * 60_000 : null,
    started_at: now,
  };
}
