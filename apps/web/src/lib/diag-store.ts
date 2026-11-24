// What the diagnostic keeps on this device (settings store, so Settings' backup file and transfer code
// carry it to another browser): the test in progress under `diag:run`, and each finished diagnostic
// under `diag:res:<id>`. Plain records; readers check the shape, so a damaged import is ignored.

import type { Outcome, ScoredItem } from './diag-score';
import type { Band, Format, FormItem, PastDiagnostic, Subject } from './diagnostic';
import { SUBJECTS } from './diagnostic';
import { type ContestId, examLabel } from './routes';

export const RUN_KEY = 'diag:run';
export const RESULT_PREFIX = 'diag:res:';
export const resultKey = (id: string) => `${RESULT_PREFIX}${id}`;
/** Mistake review progress for one diagnostic: { [item index]: 'fixed' | 'shown' }. */
export const REVIEW_PREFIX = 'diag:rev:';
export const reviewKey = (id: string) => `${REVIEW_PREFIX}${id}`;
export type ReviewState = 'fixed' | 'shown';

export function isReview(x: unknown): x is Record<string, ReviewState> {
  return (
    !!x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    Object.values(x as Record<string, unknown>).every((v) => v === 'fixed' || v === 'shown')
  );
}

/** The response for "I don't know": scored wrong, recorded as skipped. */
export const IDK = '?';

/** Default time limit (the AMC 10/12's 75 minutes). */
export const DEFAULT_MINUTES = 75;

export interface DiagRun {
  v: 1;
  id: string;
  kind: 'baseline' | 'retest';
  /** Diagnostics taken before this one on this device. */
  index: number;
  seed: number;
  items: FormItem[];
  /** A–E, digits, IDK, or null (blank). */
  responses: (string | null)[];
  /** ms from the start to each item's last change. */
  answered_at: (number | null)[];
  flags: number[];
  cur: number;
  /** null: untimed. */
  limit_ms: number | null;
  started_at: number;
}

export interface DiagResult {
  v: 1;
  id: string;
  kind: 'baseline' | 'retest';
  index: number;
  started_at: number;
  submitted_at: number;
  limit_ms: number | null;
  total_ms: number;
  items: FormItem[];
  responses: (string | null)[];
  /** Graded at submission; null for blank and "I don't know". */
  correct: (boolean | null)[];
  /** The rating at submission (the page recomputes it with the current model). */
  rating: { mean: number; sd: number };
}

const SUBJ = new Set<string>(SUBJECTS);
const BAND = new Set<string>(['E', 'M', 'H', 'A']);

function isItem(x: unknown): x is FormItem {
  const it = x as FormItem;
  return (
    !!it &&
    typeof it.id === 'string' &&
    SUBJ.has(it.s) &&
    typeof it.d === 'number' &&
    (it.f === 'mc5' || it.f === 'int_0_999') &&
    BAND.has(it.band) &&
    typeof it.points === 'number' &&
    (it.block === 'core' || it.block === 'target')
  );
}

export function isRun(x: unknown): x is DiagRun {
  const r = x as DiagRun;
  return (
    !!r &&
    r.v === 1 &&
    typeof r.id === 'string' &&
    Array.isArray(r.items) &&
    r.items.length > 0 &&
    r.items.every(isItem) &&
    Array.isArray(r.responses) &&
    r.responses.length === r.items.length &&
    typeof r.started_at === 'number'
  );
}

export function isResult(x: unknown): x is DiagResult {
  const r = x as DiagResult;
  return (
    !!r &&
    r.v === 1 &&
    typeof r.id === 'string' &&
    Array.isArray(r.items) &&
    r.items.length > 0 &&
    r.items.every(isItem) &&
    Array.isArray(r.correct) &&
    r.correct.length === r.items.length &&
    Array.isArray(r.responses) &&
    typeof r.submitted_at === 'number'
  );
}

export function outcomeOf(response: string | null, correct: boolean | null): Outcome {
  if (correct === true) return 'right';
  if (response === null || response === IDK) return 'skip';
  return 'wrong';
}

export function scoredItems(r: DiagResult): ScoredItem[] {
  return r.items.map((it, i) => ({
    s: it.s,
    d: it.d,
    f: it.f,
    points: it.points,
    outcome: outcomeOf(r.responses[i] ?? null, r.correct[i] ?? null),
    block: it.block,
    topicMask: it.topicMask,
  }));
}

/** A finished diagnostic as the retest assembler reads it. */
export function toPast(r: DiagResult, subjects?: Partial<Record<Subject, number>>): PastDiagnostic {
  return {
    submitted_at: r.submitted_at,
    rating: r.rating.mean,
    ...(subjects ? { subjects } : {}),
    items: r.items.map((it, i) => ({
      id: it.id,
      s: it.s,
      d: it.d,
      f: it.f as Format,
      topicMask: it.topicMask,
      outcome: outcomeOf(r.responses[i] ?? null, r.correct[i] ?? null),
    })),
  };
}

/* ------------------------------------------------------------------- test lifecycle --- */

/** An empty timed test that ran out is dropped, not scored (DQ-03). */
export const EXPIRED_EMPTY_NOTE =
  "Your timed test ran out with nothing answered, so it wasn't scored and its problems stay unseen. Start again whenever you're ready.";

/**
 * What to do with a stored test in progress when the page opens:
 * - `drop`: it was already graded (another tab submitted it), so it is never resumed;
 * - `discard`: a timed test past its deadline with nothing answered: not scored, its problems not used up;
 * - `submit`: past its deadline with some answers: graded as it stands;
 * - `resume`: carry on.
 */
export function runDecision(
  run: DiagRun,
  hasResult: boolean,
  now: number,
): 'drop' | 'discard' | 'submit' | 'resume' {
  if (hasResult) return 'drop';
  if (run.limit_ms !== null && now >= run.started_at + run.limit_ms) {
    return run.responses.some((r) => r !== null) ? 'submit' : 'discard';
  }
  return 'resume';
}

/**
 * Writes a result only if none is stored under its id yet (compare-and-set against a second tab that
 * already submitted the same test). Returns false, writing nothing, when one exists.
 */
export async function saveResultOnce(
  res: DiagResult,
  io: {
    read: (key: string) => Promise<unknown>;
    write: (key: string, value: unknown) => Promise<void> | void;
  },
): Promise<boolean> {
  if (isResult(await io.read(resultKey(res.id)))) return false;
  await io.write(resultKey(res.id), res);
  return true;
}

/**
 * The AIME field as typed: a whole number from 0 to 999 (digits only, after NFKC so full-width digits
 * count), or an error to show under the field. Nothing is rewritten: `12.5`, `-5` and `1000` are errors,
 * never `125`, `5` or `100`.
 */
export function aimeInput(raw: string): { value: string | null; error: string | null } {
  const t = raw.normalize('NFKC').trim();
  if (t === '') return { value: null, error: null };
  if (/^\d{1,3}$/.test(t)) return { value: t, error: null };
  return { value: null, error: 'Enter a whole number from 0 to 999.' };
}

export function newId(now: number): string {
  let rnd = '';
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    rnd = (a[0] ?? 0).toString(36);
  } catch {
    rnd = Math.floor(Math.random() * 2 ** 32).toString(36);
  }
  return `${now.toString(36)}${rnd.slice(0, 4)}`;
}

export function randomSeed(): number {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] ?? 1;
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
}

/** "Nov 23, 2026". */
export function fmtDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

/**
 * Short labels for a list of tests, oldest first ("Nov 24"), numbered when several fall on the same day
 * ("Nov 24", "Nov 24 (2)"), so chart and table labels never repeat.
 */
export function testLabels(times: readonly number[]): string[] {
  const seen = new Map<string, number>();
  return times.map((t) => {
    const d = fmtDate(t).replace(/, \d{4}$/, '');
    const k = (seen.get(d) ?? 0) + 1;
    seen.set(d, k);
    return k === 1 ? d : `${d} (${k})`;
  });
}

export const BAND_LABEL: Record<Band, string> = { E: 'Easy', M: 'Medium', H: 'Hard', A: 'AIME' };

/** "2019 AMC 10B #17" from a problem id ("amc10-2019b-17"). */
export function sourceOf(id: string): string {
  const m = /^([a-z0-9]+)-(\d{4})([a-z]*)-(\d+)$/.exec(id);
  if (!m) return id;
  const [, c, y, v, n] = m;
  return `${examLabel(c as ContestId, Number(y), v ?? '')} #${n}`;
}
