// Exam-sheet timing and row outcomes (§8.3, GRD-B-07).

import type { AttemptEvent } from './outcome';

/**
 * The `exam_total` time to log for a submitted sheet (§8.3). Uses `activeMs` (visible time summed
 * over every visit) when the page tracked it, else wall time from start to submit; never more than
 * the wall time, and for a timed sheet never more than the limit. So a timed sheet resumed the next
 * day logs at most its limit, not the day in between.
 */
export function examTotalMs(a: {
  startedAt: number;
  submittedAt: number;
  /** The time limit of a timed sheet; null for untimed practice. */
  limitMs: number | null;
  activeMs?: number | null;
}): number {
  const wall = Math.max(0, a.submittedAt - a.startedAt);
  const active =
    a.activeMs !== undefined && a.activeMs !== null && Number.isFinite(a.activeMs)
      ? Math.min(Math.max(0, a.activeMs), wall)
      : wall;
  return a.limitMs === null ? active : Math.min(active, Math.max(0, a.limitMs));
}

/** A timed sheet's row was last changed after time ran out (its `answered_at_ms` is past the limit). */
export function changedAfterTimeUp(answeredAtMs: number | null, limitMs: number | null): boolean {
  return limitMs !== null && answeredAtMs !== null && answeredAtMs > limitMs;
}

/**
 * The event to log for one row of a submitted sheet (§8.3 table). On a timed sheet, a row changed
 * after time's up logs `timeout` ("Timed out in a timed session": not clean, no learner update)
 * whatever its grade; otherwise a blank logs `exam_blank` and an answer logs `answer`.
 */
export function examRowEvent(
  result: boolean | null,
  row: { answeredAtMs: number | null; limitMs: number | null },
): AttemptEvent {
  if (changedAfterTimeUp(row.answeredAtMs, row.limitMs)) return { kind: 'timeout' };
  if (result === null) return { kind: 'exam_blank' };
  return { kind: 'answer', correct: result };
}
