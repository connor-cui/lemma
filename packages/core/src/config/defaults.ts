// Starting values (START, Appendix B). Every tunable number used by @trainer/core lives here,
// named and tagged with its blueprint section. Values marked "core choice" are not given in the
// blueprint and are recorded in docs/m1/deviations-core.md.

import type { Contest } from '../types';

// ── §7.1 / §8.2 Response model ───────────────────────────────────────────────────────────────
/** Guessing floor c for 5-choice items (§7.1). */
export const GUESS_FLOOR_MC5 = 0.2;
/** Guessing floor c for integer (AIME) items (§7.1). */
export const GUESS_FLOOR_INT = 0;
/** Guessing floor c′ for an mc5 retry with one choice eliminated (§8.2, §8.3). AIME stays 0. */
export const RETRY_GUESS_FLOOR_MC5 = 0.25;

// ── §7.2 Reference population ────────────────────────────────────────────────────────────────
/** Prior SD of the year term in the item prior, logits (§7.2). */
export const YEAR_TERM_SD = 0.2;

// ── §7.3 Display scale (scale v1) ────────────────────────────────────────────────────────────
/** Anchor A1: AMC 10 #1–5 pooled median lands on this D (§7.3). */
export const ANCHOR_A1_D = 1.25;
/** Anchor A2: AMC 12 #21–25 pooled median lands on this D (§7.3). */
export const ANCHOR_A2_D = 4.0;
/** START logit of anchor group A1 until the base fit freezes it (core choice, §7.6). */
export const ANCHOR_A1_B = -2.0;
/** START logit of anchor group A2 until the base fit freezes it (core choice, §7.6). */
export const ANCHOR_A2_B = 3.0;
/** Display clamp (§7.3). */
export const DISPLAY_MIN = 0;
export const DISPLAY_MAX = 10;
/** Display granularity by state (§7.3): solid 0.25, early 0.5, rough "≈" 0.5. */
export const DISPLAY_STEP_SOLID = 0.25;
export const DISPLAY_STEP_EARLY = 0.5;
export const DISPLAY_STEP_ROUGH = 0.5;

/** Sanity bands in D (§7.3): checked, not enforced. [contest, from #, to #, lo D, hi D]. */
export const SANITY_BANDS: ReadonlyArray<readonly [Contest, number, number, number, number]> = [
  ['amc10', 11, 15, 1.5, 2.5],
  ['amc10', 21, 25, 2.5, 4.0],
  ['amc12', 11, 20, 2.5, 3.5],
  ['aime', 1, 3, 1.5, 3.0],
  ['aime', 7, 10, 3.5, 4.5],
  ['aime', 13, 15, 5.5, 7.0],
  ['amc8', 1, 5, 0.5, 1.25],
];

/**
 * Position prior in D (§7.6 "Before the base fit": the AoPS position-group table mapped to D).
 * Piecewise-linear knots [position, D], chosen to hit the §7.3 anchors and the middle of each
 * sanity band (core choice: the AoPS wiki table itself could not be retrieved, see research notes).
 */
export const POSITION_PRIOR_D: Readonly<Record<Contest, ReadonlyArray<readonly [number, number]>>> = {
  amc8: [
    [1, 0.5],
    [5, 1.0],
    [15, 1.5],
    [25, 2.0],
  ],
  amc10: [
    [1, 1.0],
    [3, 1.25],
    [5, 1.4],
    [13, 2.0],
    [18, 2.5],
    [23, 3.25],
    [25, 3.75],
  ],
  amc12: [
    [1, 1.25],
    [5, 1.75],
    [11, 2.5],
    [15, 3.0],
    [20, 3.5],
    [23, 4.0],
    [25, 4.5],
  ],
  aime: [
    [1, 2.0],
    [2, 2.25],
    [3, 2.5],
    [5, 3.25],
    [8.5, 4.0],
    [11, 4.75],
    [14, 6.25],
    [15, 6.5],
  ],
};

/** Prior SD of the position prior itself, logits ("wide σ", §7.4; core choice). */
export const POSITION_PRIOR_SD = 1.0;
/** Extra prior SD from the unidentified population offsets μ₈, μ_AIME (§7.5; core choice). */
export const POPULATION_OFFSET_SD: Readonly<Record<Contest, number>> = {
  amc8: 0.5,
  amc10: 0,
  amc12: 0,
  aime: 0.5,
};

// ── §7.7 Confidence states ───────────────────────────────────────────────────────────────────
/** Solid requires sd_D below this (§7.7). */
export const SOLID_MAX_SD_D = 0.35;
/** Solid requires at least this many clean attempts, unless an un-inflated official statistic exists (§7.7). */
export const SOLID_MIN_N_CLEAN = 30;
/** AMC 8 / AIME items can be solid only when their population offset SD is below this, logits (§7.5). */
export const SOLID_MAX_OFFSET_SD = 0.2;

// ── §8.2 / §8.3 Outcomes and weights ─────────────────────────────────────────────────────────
/** y for a correct answer after Tier O hint 1 / hint 2 (§8.3). */
export const HINT_Y: readonly [number, number] = [0.7, 0.4];
/** y for a correct retry after the technique hint (§8.2, §8.3). */
export const TECHNIQUE_HINT_RETRY_Y = 0.7;
/** Attempt weight s for a first attempt (§8.2). */
export const WEIGHT_FIRST = 1.0;
/** Attempt weight s for re-attempts, review items, retries and self-reported outcomes (§8.2). */
export const WEIGHT_REATTEMPT = 0.5;
/** Skips at or above this elapsed time are scored y = 0 at s = 0.5 (§8.3). */
export const SKIP_SCORED_MIN_MS = 30_000;

// ── §8.3 Clean attempts and timing ───────────────────────────────────────────────────────────
/** Time floor for visible_active and wall_clock attempts (§8.3). */
export const CLEAN_MIN_ITEM_MS = 20_000;
/** Time floor for an exam sheet's total time (§8.3). */
export const CLEAN_MIN_EXAM_MS = 10 * 60_000;
/** Wall-clock times are capped at this (§8.3). */
export const WALL_CLOCK_CAP_MS = 30 * 60_000;
/**
 * Whether an attempt with timing_mode `none` (worksheet row without *Start*) may be clean.
 * §8.3 lists the time floor as a requirement, so the literal reading is false (core choice).
 */
export const CLEAN_ALLOW_UNTIMED = false;

// ── §8.5 Selection and determinism ───────────────────────────────────────────────────────────
/** Softmax considers only the top K scores for on-screen picks (§8.5.2). */
export const SOFTMAX_TOP_K = 50;
/** Softmax temperature (§8.5.2, §8.5.3). */
export const SOFTMAX_TEMPERATURE = 1.0;
/** Scores are quantized to this step before softmax (§8.5.4). */
export const SCORE_QUANTUM = 1e-6;

// ── §8.9 Progress analytics ──────────────────────────────────────────────────────────────────
/** Frontier windows: last 30 days vs the previous 30 days (§8.9.2). */
export const FRONTIER_WINDOW_DAYS = 30;
/** Frontier buckets with fewer attempts than this say "not enough yet" (§8.9.2). */
export const FRONTIER_MIN_N = 5;
/** Pace uses exams where at least this share of rows was entered in order (§8.9.4). */
export const PACE_MIN_IN_ORDER = 0.8;
/** The student's own median pacing line appears after this many exams (§8.9.4). */
export const PACE_OWN_MEDIAN_MIN_EXAMS = 3;
/** "Accuracy on answers entered in the last 10 minutes" window (§8.9.4). */
export const PACE_LATE_WINDOW_MS = 10 * 60_000;
/** "Rows still blank at 70:00" on a 75-minute AMC: checked this long before the end (§8.9.4; core choice). */
export const PACE_BLANK_CHECK_BEFORE_END_MS = 5 * 60_000;
/** "First answer at #16 or later" threshold, AMC; AIME uses #11 (§8.9.4; AIME value is a core choice). */
export const PACE_LATE_SECTION_START: Readonly<Record<Contest, number>> = {
  amc8: 16,
  amc10: 16,
  amc12: 16,
  aime: 11,
};

// ── §10.7 / §12.1 Local persistence (moved from @trainer/local during M1 integration) ─────────
/** Attempts kept on the device (§10.7: "attempts (last 5,000)"). */
export const ATTEMPTS_CAP = 5000;
/** Attempts carried in a transfer code (§10.7 item 3). */
export const TRANSFER_ATTEMPTS = 200;
/** Target size for a transfer code, in characters (§10.7 item 3, AT-M1-20). */
export const TRANSFER_MAX_CHARS = 32 * 1024;
/** Install prompt: show after the 2nd session or the 1st saved exam (§10.7 item 2). */
export const INSTALL_PROMPT_MIN_SESSIONS = 2;
export const INSTALL_PROMPT_MIN_EXAMS = 1;
/** A dismissed card returns after 30 days, at most once (§10.7 item 2). */
export const INSTALL_PROMPT_RESHOW_DAYS = 30;
export const INSTALL_PROMPT_MAX_DISMISSALS = 2;
/** Backup nudge after 50 attempts, then monthly (§10.7 item 5). */
export const BACKUP_NUDGE_FIRST_ATTEMPTS = 50;
export const BACKUP_NUDGE_INTERVAL_DAYS = 30;
export const DAY_MS = 86_400_000;
/** Day numbers in blobs are days since 2020-01-01 UTC (§12.1). */
export const DAY_EPOCH_MS = Date.UTC(2020, 0, 1);
