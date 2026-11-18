// Display scale D (0–10), scale v1 (§7.3), and the position prior used before the base fit (§7.6).

import {
  ANCHOR_A1_B,
  ANCHOR_A1_D,
  ANCHOR_A2_B,
  ANCHOR_A2_D,
  DISPLAY_MAX,
  DISPLAY_MIN,
  DISPLAY_STEP_EARLY,
  DISPLAY_STEP_ROUGH,
  DISPLAY_STEP_SOLID,
  POPULATION_OFFSET_SD,
  POSITION_PRIOR_D,
  POSITION_PRIOR_SD,
  YEAR_TERM_SD,
} from '../config/defaults';
import type { Contest, RatingState } from '../types';

/** Affine map D = α + β·b, fixed by the two anchors (§7.3). Frozen per scale version. */
export const SCALE_V1 = (() => {
  const beta = (ANCHOR_A2_D - ANCHOR_A1_D) / (ANCHOR_A2_B - ANCHOR_A1_B);
  const alpha = ANCHOR_A1_D - beta * ANCHOR_A1_B;
  return { id: 'v1', alpha, beta } as const;
})();

function clampD(d: number): number {
  return Math.min(DISPLAY_MAX, Math.max(DISPLAY_MIN, d));
}

function assertFinite(x: number, what: string): void {
  if (!Number.isFinite(x)) throw new RangeError(`${what} must be a finite number: ${x}`);
}

/** Distance from .5 inside which a value counts as an exact tie (absorbs float noise from α + β·b). */
const TIE_EPS = 1e-9;

/**
 * Nearest integer with ties to even (banker's rounding). Half-up rounding biases every tie upward
 * (GRD-A-01); ties to even move half of them down and half up, so the mean error stays 0.
 */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  if (Math.abs(x - f - 0.5) <= TIE_EPS) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

/**
 * Unrounded, clamped D for a logit b. This is the value to store (CONTRACTS, Round-A rule 1); round it
 * only at display time, once, with `displayForState`. Throws on NaN or ±Infinity (a broken fit must
 * fail the build rather than print "NaN" or a silently clamped 0 / 10).
 */
export function toDisplayRaw(b: number): number {
  assertFinite(b, 'b');
  return clampD(SCALE_V1.alpha + SCALE_V1.beta * b);
}

/** Decimals kept when D is stored in generated JSON and the bank index (CONTRACTS, Round-A rule 1). */
export const STORED_D_DECIMALS = 3;

/** The stored form of D for a logit b: unrounded, clamped D to 3 decimals (no 0.25/0.5 rounding). */
export function toDisplayStored(b: number): number {
  const k = 10 ** STORED_D_DECIMALS;
  return roundHalfEven(toDisplayRaw(b) * k) / k;
}

/**
 * Round D to a step (0.25 or 0.5), clamped to [0, 10]. Ties go to the even multiple of the step
 * (1.25 → 1.0 and 1.75 → 2.0 at step 0.5), so rounding has no upward bias. Steps are powers of two,
 * so `d / step` is exact and the tie test is exact for any stored D.
 */
export function roundDisplay(d: number, step: number): number {
  assertFinite(d, 'D');
  if (!(step > 0) || !Number.isFinite(step)) throw new RangeError(`step must be positive: ${step}`);
  return clampD(roundHalfEven(d / step) * step);
}

/**
 * D for a logit b in 0.25 steps. For display only: never store this value (CONTRACTS, Round-A rule 1);
 * store `toDisplayStored(b)` and round with `displayForState` when showing it.
 */
export function toDisplay(b: number): number {
  return roundDisplay(toDisplayRaw(b), DISPLAY_STEP_SOLID);
}

/** Logit b for a display value D (inverse of the affine map; no clamping of b). */
export function fromDisplay(d: number): number {
  return (d - SCALE_V1.alpha) / SCALE_V1.beta;
}

/** Convert a logit SD to D units (sd_D, §7.7). */
export function sdToDisplay(sdLogit: number): number {
  return Math.abs(SCALE_V1.beta) * sdLogit;
}

/** Display granularity per state (§7.3): solid 0.25, early 0.5, rough 0.5. */
export function displayStep(state: RatingState): number {
  if (state === 'solid') return DISPLAY_STEP_SOLID;
  return state === 'early' ? DISPLAY_STEP_EARLY : DISPLAY_STEP_ROUGH;
}

/**
 * D rounded to the state's granularity: the one and only rounding step (§7.3). `d` must be the
 * unrounded D (`toDisplayRaw`/`toDisplayStored`); passing an already-rounded D rounds twice.
 * The badge, the curve bin, the bank D facet and `difficulty.equiv` all use this value.
 */
export function displayForState(d: number, state: RatingState): number {
  return roundDisplay(d, displayStep(state));
}

/**
 * Text for a D value: "3.25" (solid), "3.5" (early), "≈ 3.5" (rough guess) (§7.3, §7.7).
 * The number printed is exactly `displayForState(d, state)`. A non-finite D prints "–" instead of "NaN".
 */
export function formatDisplay(d: number, state: RatingState): string {
  if (!Number.isFinite(d)) return state === 'rough' ? '≈ –' : '–';
  const v = displayForState(d, state);
  const s = Number.isInteger(v) ? v.toFixed(1) : String(v);
  return state === 'rough' ? `≈ ${s}` : s;
}

/** Position prior in D by linear interpolation of the START knots (clamped at the ends). */
export function positionPriorD(contest: Contest, n: number): number {
  const knots = POSITION_PRIOR_D[contest];
  const first = knots[0];
  const last = knots[knots.length - 1];
  if (!first || !last) return 0;
  if (n <= first[0]) return first[1];
  if (n >= last[0]) return last[1];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1];
    const b = knots[i];
    if (a && b && n <= b[0]) return a[1] + ((n - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return last[1];
}

/**
 * Prior item difficulty (logits) from contest and position (§7.4 hierarchical prior, §7.6 rough guess).
 * The year term γ_y has prior mean 0 (μ₁₀(y) = 0, §7.2), so `year` does not move the mean in v1; its
 * SD (0.2) is always included, with the position-prior SD and the AMC 8 / AIME offset SD (§7.5).
 */
export function priorLogit(contest: Contest, n: number, _year?: number): { b: number; sd: number } {
  const b = fromDisplay(positionPriorD(contest, n));
  const off = POPULATION_OFFSET_SD[contest];
  const sd = Math.sqrt(POSITION_PRIOR_SD * POSITION_PRIOR_SD + off * off + YEAR_TERM_SD * YEAR_TERM_SD);
  return { b, sd };
}
