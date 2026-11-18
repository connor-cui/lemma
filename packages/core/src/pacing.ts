// Pacing from answer-entry splits (§8.9.4) [R2-09]. `answered_at_ms` is ms from exam start to the
// row's last change (§8.3). Splits show when answers were *entered*, and are never used for calibration.

import {
  PACE_BLANK_CHECK_BEFORE_END_MS,
  PACE_LATE_WINDOW_MS,
  PACE_MIN_IN_ORDER,
  PACE_OWN_MEDIAN_MIN_EXAMS,
} from './config/defaults';

/** One answer-sheet row. A row with `answered_at_ms === null` was never filled (blank). */
export interface SheetRow {
  n: number;
  answered_at_ms: number | null;
}

export interface PacingSplit {
  n: number;
  answeredAtMs: number | null;
  /** answered_at in minutes (the pacing chart's y). */
  cumulativeMin: number | null;
  /** Time since the previous entry in time order (first entry: since exam start). */
  splitMs: number | null;
  /** 1-based entry order, or null for a blank row. */
  entryOrder: number | null;
}

const MIN = 60_000;

function entered(rows: readonly SheetRow[]): { n: number; at: number }[] {
  const out: { n: number; at: number }[] = [];
  for (const r of rows) if (r.answered_at_ms !== null) out.push({ n: r.n, at: r.answered_at_ms });
  // Time order; equal times keep problem order so the result is deterministic.
  return out.sort((a, b) => (a.at !== b.at ? a.at - b.at : a.n - b.n));
}

/** Per-problem splits, returned in problem-number order (AT-M1-17). */
export function pacingSplits(rows: readonly SheetRow[]): PacingSplit[] {
  const order = entered(rows);
  const info = new Map<number, { split: number; order: number }>();
  let prev = 0;
  order.forEach((e, i) => {
    info.set(e.n, { split: e.at - prev, order: i + 1 });
    prev = e.at;
  });
  return [...rows]
    .sort((a, b) => a.n - b.n)
    .map((r) => {
      const x = info.get(r.n);
      return {
        n: r.n,
        answeredAtMs: r.answered_at_ms,
        cumulativeMin: r.answered_at_ms === null ? null : r.answered_at_ms / MIN,
        splitMs: x ? x.split : null,
        entryOrder: x ? x.order : null,
      };
    });
}

/** Even-pace reference line from (0, 0) to (N, total minutes). */
export function evenPaceLine(nProblems: number, totalMs: number): { n: number; minutes: number }[] {
  const out: { n: number; minutes: number }[] = [];
  for (let n = 0; n <= nProblems; n++) out.push({ n, minutes: (n * totalMs) / nProblems / MIN });
  return out;
}

export interface PacingChart {
  /** Cumulative minutes against problem number, entered rows only. */
  points: { n: number; minutes: number }[];
  evenPace: { n: number; minutes: number }[];
  /** The student's own median line, only after 3 exams (§8.9.4). */
  ownMedian: { n: number; minutes: number }[] | null;
}

/** Data for PacingChart: points, the even-pace line and (optionally) the own-median line. */
export function pacingChart(
  rows: readonly SheetRow[],
  totalMs: number,
  history: readonly (readonly SheetRow[])[] = [],
): PacingChart {
  const points = pacingSplits(rows)
    .filter((s) => s.cumulativeMin !== null)
    .map((s) => ({ n: s.n, minutes: s.cumulativeMin ?? 0 }));
  return { points, evenPace: evenPaceLine(rows.length, totalMs), ownMedian: ownMedianLine(history) };
}

function medianOf(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? (s[m] ?? null) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
}

/** Per problem, the median answered-at minute over past exams; null before 3 exams. */
export function ownMedianLine(
  exams: readonly (readonly SheetRow[])[],
): { n: number; minutes: number }[] | null {
  if (exams.length < PACE_OWN_MEDIAN_MIN_EXAMS) return null;
  const byN = new Map<number, number[]>();
  for (const rows of exams) {
    for (const r of rows) {
      if (r.answered_at_ms === null) continue;
      const list = byN.get(r.n) ?? [];
      list.push(r.answered_at_ms / MIN);
      byN.set(r.n, list);
    }
  }
  return [...byN.keys()].sort((a, b) => a - b).map((n) => ({ n, minutes: medianOf(byN.get(n) ?? []) ?? 0 }));
}

/** "52:10": whole minutes, then seconds (minutes are not split into hours, matching "70:00"). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/** Compress problem numbers into ranges: [3, 5, 6, 7] → "#3, #5–7". */
export function formatRanges(ns: readonly number[]): string {
  const s = [...new Set(ns)].sort((a, b) => a - b);
  const parts: string[] = [];
  let i = 0;
  while (i < s.length) {
    const start = s[i] ?? 0;
    let end = start;
    while (s[i + 1] === end + 1) {
      i++;
      end = s[i] ?? end;
    }
    parts.push(start === end ? `#${start}` : `#${start}–${end}`);
    i++;
  }
  return parts.join(', ');
}

/** Earliest entry among rows numbered ≥ fromN, or null. */
export function firstEntryAtOrAfter(
  rows: readonly SheetRow[],
  fromN: number,
): { n: number; atMs: number } | null {
  const e = entered(rows).find((x) => x.n >= fromN);
  return e ? { n: e.n, atMs: e.at } : null;
}

/** "You entered your first answer at #16 or later at 52:10" (§8.9.4), or null if none was entered. */
export function firstLateEntryLine(rows: readonly SheetRow[], fromN: number): string | null {
  const e = firstEntryAtOrAfter(rows, fromN);
  return e ? `You entered your first answer at #${fromN} or later at ${formatClock(e.atMs)}` : null;
}

/** Rows with no answer entered by `atMs` (blank at that moment). */
export function blankRowsAt(rows: readonly SheetRow[], atMs: number): number[] {
  return rows
    .filter((r) => r.answered_at_ms === null || r.answered_at_ms > atMs)
    .map((r) => r.n)
    .sort((a, b) => a - b);
}

/** "Rows still blank at 70:00: #22–25" (checked 5 min before the end), or null if none (§8.9.4). */
export function blankAtLine(
  rows: readonly SheetRow[],
  totalMs: number,
  beforeEndMs = PACE_BLANK_CHECK_BEFORE_END_MS,
): string | null {
  const at = totalMs - beforeEndMs;
  const blank = blankRowsAt(rows, at);
  return blank.length > 0 ? `Rows still blank at ${formatClock(at)}: ${formatRanges(blank)}` : null;
}

/**
 * Share of rows entered in order: the longest run of entries whose problem numbers increase in time
 * order (longest increasing subsequence), over all rows. Blank rows count as not in order.
 */
export function inOrderFraction(rows: readonly SheetRow[]): number {
  if (rows.length === 0) return 0;
  const seq = entered(rows).map((e) => e.n);
  const tails: number[] = [];
  for (const x of seq) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((tails[mid] ?? 0) < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length / rows.length;
}

export interface PaceSummary {
  /** Median minutes per problem, #1–10 and #11–20, or null without qualifying data. */
  median1to10Min: number | null;
  median11to20Min: number | null;
  /** Exams that met the ≥ 80% in-order rule. */
  examsUsed: number;
}

/** Progress "Pace" (§8.9.4): medians of splits from exams with ≥ 80% of rows entered in order. */
export function paceSummary(exams: readonly (readonly SheetRow[])[]): PaceSummary {
  const early: number[] = [];
  const mid: number[] = [];
  let used = 0;
  for (const rows of exams) {
    if (inOrderFraction(rows) < PACE_MIN_IN_ORDER) continue;
    used++;
    for (const s of pacingSplits(rows)) {
      if (s.splitMs === null) continue;
      if (s.n >= 1 && s.n <= 10) early.push(s.splitMs / MIN);
      else if (s.n >= 11 && s.n <= 20) mid.push(s.splitMs / MIN);
    }
  }
  return { median1to10Min: medianOf(early), median11to20Min: medianOf(mid), examsUsed: used };
}

export interface LateAccuracy {
  late: { n: number; correct: number };
  earlier: { n: number; correct: number };
}

/**
 * "Accuracy on answers entered in the last 10 minutes" vs earlier (§8.9.4).
 * `results[i]` grades `rows[i]` (true / false / null for blank); blanks are skipped.
 */
export function lateAccuracy(
  rows: readonly SheetRow[],
  results: readonly (boolean | null)[],
  totalMs: number,
  windowMs = PACE_LATE_WINDOW_MS,
): LateAccuracy {
  const out: LateAccuracy = { late: { n: 0, correct: 0 }, earlier: { n: 0, correct: 0 } };
  rows.forEach((r, i) => {
    const g = results[i];
    if (r.answered_at_ms === null || g === null || g === undefined) return;
    const bucket = r.answered_at_ms > totalMs - windowMs ? out.late : out.earlier;
    bucket.n++;
    if (g) bucket.correct++;
  });
  return out;
}

export interface BlankVsGuess {
  /** Rows left blank at submission. */
  blank: number;
  /** Answers entered in the late window (likely guesses) and how many were right. */
  lateEntered: number;
  lateCorrect: number;
}

/** The blank-vs-guess summary under the pacing chart (§8.9.4; window = the late-accuracy window). */
export function blankVsGuess(
  rows: readonly SheetRow[],
  results: readonly (boolean | null)[],
  totalMs: number,
  windowMs = PACE_LATE_WINDOW_MS,
): BlankVsGuess {
  const blank = results.filter((r) => r === null).length;
  const { late } = lateAccuracy(rows, results, totalMs, windowMs);
  return { blank, lateEntered: late.n, lateCorrect: late.correct };
}
