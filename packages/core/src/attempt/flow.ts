// Retry before reveal (§8.6 step 1) as a pure reducer, plus exam-sheet rework helpers.
// The reducer also returns the AttemptEvent to log, so runners and the outcome table stay in step.

import type { AttemptEvent } from './outcome';

export type CardPhase = 'unanswered' | 'retry_offered' | 'resolved';

export interface CardState {
  phase: CardPhase;
  /** Graded submissions so far (first + retry). */
  graded: number;
  /** Set once resolved. */
  resolvedBy: 'correct' | 'second_miss' | 'show_answer' | 'revealed_before' | null;
  /** The answer may be shown (after a second miss or on request, §8.6). */
  answerVisible: boolean;
  /** Solution links / inline solution exist in the DOM only after resolution (§8.6 step 3). */
  solutionsVisible: boolean;
  /** Technique hint taken before the retry. */
  techniqueHint: boolean;
  /** Tier O ladder hints viewed before the current submission. */
  hintsUsed: number;
}

export type CardAction =
  | { type: 'graded'; correct: boolean }
  | { type: 'show_answer' }
  | { type: 'technique_hint' }
  | { type: 'ladder_hint' };

export interface CardOptions {
  /** Settings → Training → retry before reveal (default on). */
  retryBeforeReveal: boolean;
}

export const initialCard: CardState = {
  phase: 'unanswered',
  graded: 0,
  resolvedBy: null,
  answerVisible: false,
  solutionsVisible: false,
  techniqueHint: false,
  hintsUsed: 0,
};

function resolve(s: CardState, by: NonNullable<CardState['resolvedBy']>): CardState {
  return { ...s, phase: 'resolved', resolvedBy: by, answerVisible: true, solutionsVisible: true };
}

/**
 * Advance a card. Returns the new state and the event to log (null if nothing is logged).
 * - First miss with retry on → `retry_offered` (*Try again* / *Show answer*), answer hidden.
 * - Miss on the retry, or first miss with retry off → resolved, answer shown.
 * - *Show answer* before any answer → `revealed`; after a miss → resolved with no new row.
 */
export function cardReducer(
  state: CardState,
  action: CardAction,
  opts: CardOptions,
): { state: CardState; event: AttemptEvent | null } {
  if (state.phase === 'resolved') return { state, event: null };
  switch (action.type) {
    case 'technique_hint':
      return state.phase === 'retry_offered'
        ? { state: { ...state, techniqueHint: true, hintsUsed: Math.max(1, state.hintsUsed) }, event: null }
        : { state, event: null };
    case 'ladder_hint':
      return { state: { ...state, hintsUsed: Math.min(2, state.hintsUsed + 1) }, event: null };
    case 'show_answer':
      if (state.phase === 'unanswered') {
        return { state: resolve(state, 'revealed_before'), event: { kind: 'revealed' } };
      }
      return { state: resolve(state, 'show_answer'), event: { kind: 'show_answer_after_miss' } };
    case 'graded': {
      const retry = state.phase === 'retry_offered';
      const event: AttemptEvent = {
        kind: 'answer',
        correct: action.correct,
        retry,
        hintsUsed: state.hintsUsed,
        techniqueHint: state.techniqueHint,
      };
      const next = { ...state, graded: state.graded + 1 };
      if (action.correct) return { state: resolve(next, 'correct'), event };
      if (!retry && opts.retryBeforeReveal) {
        return { state: { ...next, phase: 'retry_offered' }, event };
      }
      return { state: resolve(next, 'second_miss'), event };
    }
  }
}

/**
 * Whether the next `/api/grade` call for this card should pass `reveal: true` (§10.5): on the retry
 * (a second miss reveals the answer), or always when retry-before-reveal is off.
 */
export function gradeRevealFlag(state: CardState, opts: CardOptions): boolean {
  return state.phase === 'retry_offered' || !opts.retryBeforeReveal;
}

/** *Rework my misses* reopens only ✕ rows (§8.6, AT-M1-06); returns their indices. Blanks stay closed. */
export function reworkTargets(results: readonly (boolean | null)[]): number[] {
  const out: number[] = [];
  results.forEach((r, i) => {
    if (r === false) out.push(i);
  });
  return out;
}

/** "Reworked: 3 of 5 fixed" (§9.4.3). `reworked[i]` is the regrade of target i. */
export function reworkSummaryLine(reworked: readonly (boolean | null)[]): string {
  const fixed = reworked.filter((r) => r === true).length;
  return `Reworked: ${fixed} of ${reworked.length} fixed`;
}

/**
 * Rows *Rework my misses* still offers (§8.6 step 1, GRD-B-06): ✕ rows with no graded rework yet and
 * no revealed answer. Each row gets one rework, like the card's one retry; a rework left blank
 * (`correct: null`) does not use it up. Grade the rework with `reveal: REWORK_REVEAL` so a second miss
 * shows the answer, as on the card. Keys of `rework` and `answers` are row numbers ("1" = row 0).
 */
export function openReworkTargets(
  results: readonly (boolean | null)[],
  rework: Readonly<Record<string, { correct: boolean | null } | undefined>>,
  answers: Readonly<Record<string, string | undefined>> = {},
): number[] {
  return reworkTargets(results).filter((i) => {
    const key = String(i + 1);
    if (answers[key] !== undefined) return false;
    const rw = rework[key];
    return rw === undefined || rw.correct === null;
  });
}

/** `/api/grade` `reveal` flag for a rework batch: a rework is the row's one retry (§8.6 step 1). */
export const REWORK_REVEAL = true;
