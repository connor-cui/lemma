// Clean attempts: eligibility for item calibration (§8.3).

import {
  CLEAN_ALLOW_UNTIMED,
  CLEAN_MIN_EXAM_MS,
  CLEAN_MIN_ITEM_MS,
  WALL_CLOCK_CAP_MS,
} from '../config/defaults';
import type { AttemptSource, Outcome, TimingMode } from '../types';

/** Fields isClean reads; an AttemptRecord satisfies it. */
export interface CleanInput {
  outcome: Outcome;
  /** User's first attempt at the item (not a retry, re-attempt or review). */
  is_first: boolean;
  hints_used: number;
  technique_hint: boolean;
  solution_viewed_before: boolean;
  saw_answer_first: boolean;
  source: AttemptSource;
  timing_mode: TimingMode;
  /** Per-item time for visible_active / wall_clock; the exam's total time for exam_total. */
  time_ms: number | null;
  /** pdf_viewer only: the loaded file's text layer contains solution markers (§10.6.3). */
  pdf_has_solution_markers?: boolean;
}

/** Outcomes that carry a response and can enter calibration. `omit` enters only as two bounds (§7.4). */
const CALIBRATION_OUTCOMES: ReadonlySet<Outcome> = new Set<Outcome>(['correct', 'wrong', 'omit']);

/** Sources never clean in R1: web_pointer waits for the §7.4 residual comparison; self_report never. */
const NEVER_CLEAN_SOURCES: ReadonlySet<AttemptSource> = new Set<AttemptSource>([
  'web_pointer',
  'self_report',
]);

/** The §8.3 time floor: ≥ 20 s for visible_active / wall_clock, ≥ 10 min for an exam sheet's total. */
export function meetsTimeFloor(timing: TimingMode, timeMs: number | null): boolean {
  if (timing === 'none') return CLEAN_ALLOW_UNTIMED;
  if (timeMs === null || !Number.isFinite(timeMs)) return false;
  if (timing === 'exam_total') return timeMs >= CLEAN_MIN_EXAM_MS;
  return timeMs >= CLEAN_MIN_ITEM_MS;
}

/**
 * Clean per §8.3: first attempt; no hint or solution before answering; no *I saw the answer first*;
 * source ∉ {web_pointer, self_report}; time floor met; and for pdf_viewer no solution markers in the file.
 * Retries are never clean (is_first = false). Only correct / wrong / omit outcomes can be clean.
 */
export function isClean(a: CleanInput): boolean {
  if (!CALIBRATION_OUTCOMES.has(a.outcome)) return false;
  if (!a.is_first) return false;
  if (a.hints_used > 0 || a.technique_hint || a.solution_viewed_before || a.saw_answer_first) return false;
  if (NEVER_CLEAN_SOURCES.has(a.source)) return false;
  if (a.source === 'pdf_viewer' && a.pdf_has_solution_markers === true) return false;
  return meetsTimeFloor(a.timing_mode, a.time_ms);
}

/** Wall-clock times are capped at 30 minutes (§8.3). */
export function capWallClock(ms: number): number {
  return Math.min(Math.max(0, ms), WALL_CLOCK_CAP_MS);
}
