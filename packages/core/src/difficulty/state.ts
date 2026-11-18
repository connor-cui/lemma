// Rating confidence states and their visible labels (§7.7) [R2-14].

import { SOLID_MAX_OFFSET_SD, SOLID_MAX_SD_D, SOLID_MIN_N_CLEAN } from '../config/defaults';
import type { Contest, InternalRatingState, RatingState } from '../types';

/** Optional evidence beyond sd and n_clean that the full §7.7 rule uses. */
export interface RatingEvidence {
  /** An MAA/E2H statistic exists for the item (so it is not prior-only even with n_clean = 0). */
  officialStat?: boolean;
  /** That statistic's σ was inflated (omit rate or fit A/B disagreement, §7.4). */
  officialInflated?: boolean;
  /** Item contest; AMC 8 / AIME need a population offset SD below 0.2 logit to be solid (§7.5). */
  contest?: Contest;
  offsetSd?: number;
  /** Fitting method; any ADVI output caps the item at early (§7.6). */
  method?: string;
}

/**
 * State from sd_D (posterior SD in D units, incl. offset uncertainty) and the clean-attempt count.
 * - rough (prior_only): no empirical observation: n_clean = 0 and no official statistic.
 * - solid (calibrated): sd_D < 0.35 and (n_clean ≥ 30 or an un-inflated official statistic) and
 *   (AMC 10/12 or offset SD < 0.2) and method ≠ ADVI.
 * - early (provisional): otherwise.
 * With only (sd, nClean) given, contest gating is skipped and the official-statistic path is off.
 */
export function ratingState(sd: number, nClean: number, ev: RatingEvidence = {}): RatingState {
  const hasOfficial = ev.officialStat === true;
  if (nClean <= 0 && !hasOfficial) return 'rough';
  const enoughData = nClean >= SOLID_MIN_N_CLEAN || (hasOfficial && ev.officialInflated !== true);
  const linked =
    ev.contest === undefined ||
    ev.contest === 'amc10' ||
    ev.contest === 'amc12' ||
    (ev.offsetSd !== undefined && ev.offsetSd < SOLID_MAX_OFFSET_SD);
  const notAdvi = (ev.method ?? '').toLowerCase() !== 'advi';
  return sd < SOLID_MAX_SD_D && enoughData && linked && notAdvi ? 'solid' : 'early';
}

const LABELS: Record<RatingState, string> = {
  rough: 'Rough guess',
  early: 'Early rating',
  solid: 'Solid rating',
};

/** "Rough guess", "Early rating" or "Solid rating" (CONTRACTS). */
export function stateLabel(state: RatingState): string {
  return LABELS[state];
}

const INTERNAL: Record<RatingState, InternalRatingState> = {
  rough: 'prior_only',
  early: 'provisional',
  solid: 'calibrated',
};

/** Internal §7.7 state name. */
export function internalState(state: RatingState): InternalRatingState {
  return INTERNAL[state];
}

const DETAIL: Record<RatingState, string> = {
  rough: 'Based only on where it sits in the exam.',
  early: 'Based on some real attempts; may move.',
  solid: 'Based on lots of attempts and official MAA data.',
};

/**
 * Detail text shown with the label (§7.7). The solid text names only the evidence that was used
 * (GRD-A-21): "official MAA data" only when `officialData` is set, "lots of attempts" only when the
 * clean-attempt count reached the solid threshold (or is unknown and no official data was used).
 */
export function stateDetail(
  state: RatingState,
  opts: { officialData?: boolean; nClean?: number } = {},
): string {
  if (state !== 'solid') return DETAIL[state];
  const official = opts.officialData === true;
  const manyAttempts = opts.nClean === undefined ? !official : opts.nClean >= SOLID_MIN_N_CLEAN;
  if (official && manyAttempts) return DETAIL.solid;
  if (official) return 'Based on official MAA data.';
  return 'Based on lots of attempts.';
}

/**
 * Full label with the evidence count: "Rough guess", "Early rating · 23 tries",
 * "Solid rating · 214 tries · official MAA data" (§7.7, §9.3 ConfidenceTag).
 */
export function ratingLabel(
  state: RatingState,
  tries: number,
  opts: { officialData?: boolean } = {},
): string {
  if (state === 'rough') return LABELS.rough;
  const count = `${tries} ${tries === 1 ? 'try' : 'tries'}`;
  const official = state === 'solid' && opts.officialData ? ' · official MAA data' : '';
  return `${LABELS[state]} · ${count}${official}`;
}

/** Compact state codes for the bank index tuple (CONTRACTS `stateCode`): rough 0, early 1, solid 2. */
export const STATE_CODE: Record<RatingState, number> = { rough: 0, early: 1, solid: 2 };
