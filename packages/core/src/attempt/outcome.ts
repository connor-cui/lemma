// Outcome classification and the attempt record (§8.2, §8.3 table, §8.6). AT-M1-12 tests every row.

import {
  HINT_Y,
  SKIP_SCORED_MIN_MS,
  TECHNIQUE_HINT_RETRY_Y,
  WEIGHT_FIRST,
  WEIGHT_REATTEMPT,
} from '../config/defaults';
import { guessFloor } from '../model';
import type { AnswerFormat, AttemptSource, Outcome, TimingMode } from '../types';
import { capWallClock, isClean } from './clean';

/** What happened on a card or sheet row. One event maps to one §8.3 table row. */
export type AttemptEvent =
  /** An answer was graded. `retry` = the one retry after a miss (§8.6); hints are those used before it. */
  | { kind: 'answer'; correct: boolean; retry?: boolean; hintsUsed?: number; techniqueHint?: boolean }
  /** An AMC/AIME sheet row left blank at submission. */
  | { kind: 'exam_blank' }
  /** Answer viewed before answering, or *I saw the answer first*. */
  | { kind: 'revealed'; sawAnswerFirst?: boolean }
  /** *Show answer* after a miss: resolves the item, logs no new row. */
  | { kind: 'show_answer_after_miss' }
  | { kind: 'skip'; elapsedMs: number }
  /** *Couldn't find it* (§5.3 rule 5). */
  | { kind: 'unavailable' }
  | { kind: 'too_hard' }
  | { kind: 'too_easy' }
  /** Served, never answered (piggybacked, §10.5). */
  | { kind: 'abandoned' }
  | { kind: 'timeout' }
  /** Quick log ✓ / ✕ / blank (§8.10); always `self_report`. */
  | { kind: 'quick_log'; mark: 'correct' | 'wrong' | 'blank' };

export interface OutcomeClass {
  outcome: Outcome;
  /** Scored outcome for the learner model; null = no update. */
  y: number | null;
  /** Attempt weight s (0 when y is null). */
  s: number;
  retry: boolean;
  hintsUsed: number;
  techniqueHint: boolean;
}

function weight(firstEver: boolean, retry: boolean): number {
  return firstEver && !retry ? WEIGHT_FIRST : WEIGHT_REATTEMPT;
}

/** y for a correct answer given the hints used before it (§8.3): 1.0, or 0.7 / 0.4 after hints. */
function correctY(hintsUsed: number, techniqueHint: boolean): number {
  if (hintsUsed <= 0) return 1;
  if (techniqueHint) return TECHNIQUE_HINT_RETRY_Y;
  return hintsUsed === 1 ? HINT_Y[0] : HINT_Y[1];
}

/**
 * Classify an event per the §8.3 table. Returns null for *Show answer* after a miss (no new row).
 * `firstEver` = the user has no earlier attempt at this item; re-attempts and review items use s = 0.5 (§8.2).
 */
export function classifyOutcome(event: AttemptEvent, firstEver = true): OutcomeClass | null {
  const none = (outcome: Outcome): OutcomeClass => ({
    outcome,
    y: null,
    s: 0,
    retry: false,
    hintsUsed: 0,
    techniqueHint: false,
  });
  switch (event.kind) {
    case 'answer': {
      const retry = event.retry === true;
      const techniqueHint = event.techniqueHint === true;
      // Using the technique hint before the retry logs hints_used = 1 on the retry (§8.6 step 2).
      const hintsUsed = Math.max(event.hintsUsed ?? 0, techniqueHint ? 1 : 0);
      return {
        outcome: event.correct ? 'correct' : 'wrong',
        y: event.correct ? correctY(hintsUsed, techniqueHint) : 0,
        s: weight(firstEver, retry),
        retry,
        hintsUsed,
        techniqueHint,
      };
    }
    case 'exam_blank':
      return none('omit');
    case 'revealed':
      return none('revealed');
    case 'show_answer_after_miss':
      return null;
    case 'skip':
      return event.elapsedMs >= SKIP_SCORED_MIN_MS
        ? { ...none('skip'), y: 0, s: WEIGHT_REATTEMPT }
        : none('skip');
    case 'unavailable':
      return none('unavailable');
    case 'too_hard':
      return none('too_hard');
    case 'too_easy':
      return none('too_easy');
    case 'abandoned':
      return none('abandoned');
    case 'timeout':
      return none('timeout');
    case 'quick_log':
      // ✓ → y 1, ✕ → y 0, blank → omit; all at s = 0.5. Blanks are ignored by the learner model (§8.2).
      if (event.mark === 'blank') return { ...none('omit'), s: WEIGHT_REATTEMPT };
      return {
        ...none(event.mark),
        y: event.mark === 'correct' ? 1 : 0,
        s: WEIGHT_REATTEMPT,
      };
  }
}

/** Default timing mode per source (§8.3). */
export function timingModeFor(
  source: AttemptSource,
  opts: { startTapped?: boolean; inSheet?: boolean } = {},
): TimingMode {
  switch (source) {
    case 'on_screen':
    case 'pdf_viewer':
      return 'visible_active';
    case 'exam_sheet':
      return 'exam_total';
    case 'worksheet':
      return opts.startTapped ? 'wall_clock' : 'none';
    case 'web_pointer':
      return opts.inSheet === false ? 'none' : 'exam_total';
    case 'self_report':
      return 'none';
  }
}

export interface AttemptContext {
  format: AnswerFormat;
  source: AttemptSource;
  /** Defaults to timingModeFor(source). */
  timingMode?: TimingMode;
  /** Per-item time (visible_active, wall_clock) or the exam's total time (exam_total). */
  timeMs?: number | null;
  /** exam_sheet rows: ms from exam start to the row's last change (pacing only, §8.3). */
  answeredAtMs?: number | null;
  /** No earlier attempt by this user at this item. */
  firstEver: boolean;
  solutionViewedBefore?: boolean;
  sawAnswerFirst?: boolean;
  pdfHasSolutionMarkers?: boolean;
}

/** The attempt record computed locally (§10.5 `/api/attempt` item fields + model terms y, s, c). */
export interface AttemptRecord {
  outcome: Outcome;
  y: number | null;
  s: number;
  /** Guessing floor used to score this row (c′ = 0.25 on an mc5 retry). */
  c: number;
  source: AttemptSource;
  timing_mode: TimingMode;
  time_ms: number | null;
  answered_at_ms: number | null;
  is_first: boolean;
  is_clean: boolean;
  hints_used: number;
  technique_hint: boolean;
  solution_viewed_before: boolean;
  saw_answer_first: boolean;
}

/**
 * Build the full record for an event: outcome, y, s, c, is_first, is_clean, source and timing_mode.
 * Returns null when the event logs no row (*Show answer* after a miss). Quick-log events are always
 * `self_report` with timing `none`.
 */
export function recordAttempt(event: AttemptEvent, ctx: AttemptContext): AttemptRecord | null {
  const cls = classifyOutcome(event, ctx.firstEver);
  if (!cls) return null;
  const quick = event.kind === 'quick_log';
  const source: AttemptSource = quick ? 'self_report' : ctx.source;
  const timing: TimingMode = quick ? 'none' : (ctx.timingMode ?? timingModeFor(source));
  let time = timing === 'none' ? null : (ctx.timeMs ?? null);
  if (timing === 'wall_clock' && time !== null) time = capWallClock(time);
  const sawFirst =
    ctx.sawAnswerFirst === true || (event.kind === 'revealed' && event.sawAnswerFirst === true);

  const rec: AttemptRecord = {
    outcome: cls.outcome,
    y: cls.y,
    s: cls.s,
    c: guessFloor(ctx.format, { retry: cls.retry }),
    source,
    timing_mode: timing,
    time_ms: time,
    answered_at_ms: ctx.answeredAtMs ?? null,
    is_first: ctx.firstEver && !cls.retry,
    is_clean: false,
    hints_used: cls.hintsUsed,
    technique_hint: cls.techniqueHint,
    solution_viewed_before: ctx.solutionViewedBefore === true,
    saw_answer_first: sawFirst,
  };
  rec.is_clean = isClean({ ...rec, pdf_has_solution_markers: ctx.pdfHasSolutionMarkers === true });
  return rec;
}
