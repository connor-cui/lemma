// Frontier by problem number (§8.9.2): first-attempt accuracy per 5-problem bucket, last 30 days vs
// the previous 30. Omits count as not correct and are reported separately.

import { FRONTIER_MIN_N, FRONTIER_WINDOW_DAYS } from './config/defaults';
import { positionBuckets } from './difficulty/equivalents';
import type { Contest } from './types';

const DAY = 86_400_000;

export interface FrontierAttempt {
  /** Problem number in its exam. */
  n: number;
  /** Attempt time (ms since epoch). */
  ts: number;
  /** Only first attempts count. */
  isFirst: boolean;
  /** true / false, or null for an omit (blank). */
  correct: boolean | null;
  /** From a timed exam (for the timed-only toggle). */
  timed?: boolean;
}

export interface FrontierWindow {
  n: number;
  correct: number;
  omits: number;
  /** correct / n, or null when n < 5 ("not enough yet"). */
  accuracy: number | null;
}

export interface FrontierBucket {
  lo: number;
  hi: number;
  current: FrontierWindow;
  previous: FrontierWindow;
}

function windowOf(list: readonly FrontierAttempt[]): FrontierWindow {
  const n = list.length;
  const correct = list.filter((a) => a.correct === true).length;
  const omits = list.filter((a) => a.correct === null).length;
  return { n, correct, omits, accuracy: n >= FRONTIER_MIN_N ? correct / n : null };
}

/** Frontier strip for one contest's attempts (§8.9.2). */
export function frontier(
  contest: Contest,
  attempts: readonly FrontierAttempt[],
  nowMs: number,
  opts: { timedOnly?: boolean; windowDays?: number } = {},
): FrontierBucket[] {
  const w = (opts.windowDays ?? FRONTIER_WINDOW_DAYS) * DAY;
  const firsts = attempts.filter((a) => a.isFirst && (!opts.timedOnly || a.timed === true));
  return positionBuckets(contest).map(([lo, hi]) => {
    const inBucket = firsts.filter((a) => a.n >= lo && a.n <= hi);
    const cur = inBucket.filter((a) => a.ts > nowMs - w && a.ts <= nowMs);
    const prev = inBucket.filter((a) => a.ts > nowMs - 2 * w && a.ts <= nowMs - w);
    return { lo, hi, current: windowOf(cur), previous: windowOf(prev) };
  });
}

function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

/** "#16–20: 38% → 52% (21 problems)"; buckets with too few attempts say "not enough yet". */
export function frontierLine(b: FrontierBucket): string {
  const head = `#${b.lo}–${b.hi}:`;
  const cur = b.current.accuracy;
  if (cur === null)
    return `${head} not enough yet (${b.current.n} ${b.current.n === 1 ? 'problem' : 'problems'})`;
  const prev = b.previous.accuracy;
  const trend = prev === null ? pct(cur) : `${pct(prev)} → ${pct(cur)}`;
  const omits = b.current.omits > 0 ? `; ${b.current.omits} left blank` : '';
  return `${head} ${trend} (${b.current.n} problems${omits})`;
}
