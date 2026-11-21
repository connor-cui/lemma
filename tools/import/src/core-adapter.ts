// Adapter over @trainer/core (written concurrently by the core worker against CONTRACTS.md).
// Imports by the contract names and fails with a clear message if the package or a function is
// missing, instead of a confusing TypeError deep inside the build.

type Core = typeof import('@trainer/core');

let core: Core;
try {
  core = await import('@trainer/core');
} catch (e) {
  throw new Error(
    `@trainer/core could not be imported (${e instanceof Error ? e.message : String(e)}). ` +
      'The content build needs priorLogit, toDisplayStored, displayForState, ratingState and positionEquivalent from packages/core ' +
      '(CONTRACTS.md "@trainer/core"). Wait for the core worker, or check packages/core/src/index.ts.',
  );
}

const REQUIRED = [
  'priorLogit',
  'toDisplayStored',
  'displayForState',
  'ratingState',
  'positionEquivalent',
  'buildEquivalents',
  'priorEquivalents',
  'sdToDisplay',
] as const;
const missing = REQUIRED.filter((name) => typeof (core as Record<string, unknown>)[name] !== 'function');
if (missing.length > 0) {
  throw new Error(`@trainer/core is missing ${missing.join(', ')} (CONTRACTS.md "@trainer/core").`);
}

export const {
  priorLogit,
  toDisplayStored,
  displayForState,
  ratingState,
  positionEquivalent,
  buildEquivalents,
  priorEquivalents,
  sdToDisplay,
} = core;
export const SCALE_V1: { id: string; alpha: number; beta: number } | undefined = (
  core as Record<string, unknown>
).SCALE_V1 as { id: string; alpha: number; beta: number } | undefined;
export type EquivalentsTable = import('@trainer/core').EquivalentsTable;
export type RatingState = import('@trainer/core').RatingState;
export type Contest = import('@trainer/core').Contest;

/** Bank-index state codes (CONTRACTS `stateCode`): rough 0, early 1, solid 2. */
export const STATE_CODE: Record<RatingState, number> = { rough: 0, early: 1, solid: 2 };

/**
 * Position prior for the proof olympiads (M2), which @trainer/core's priorLogit does not cover:
 * D by problem slot within the day (1/4 easiest, 3/6 hardest), clamped to the 0–10 scale, with the
 * AIME prior SD plus 0.5 (no calibration data at all). START values, documented in
 * docs/m2/impl-pipeline.md; replace when core models these contests.
 */
export const PROOF_PRIOR_D: Readonly<Record<'usamo' | 'usajmo' | 'imo', readonly [number, number, number]>> =
  {
    usajmo: [7.5, 8.5, 9.25],
    usamo: [8.25, 9.25, 9.75],
    imo: [8.5, 9.5, 10],
  };

type AnyContest = import('@trainer/content-schema').Contest;

export function isCoreContest(c: string): c is Contest {
  return c === 'amc8' || c === 'amc10' || c === 'amc12' || c === 'aime';
}

/** priorLogit for every contest the content schema knows (core contests delegate to core). */
export function priorFor(
  contest: AnyContest,
  n: number,
  year?: number,
  nProblems?: number,
): { b: number; sd: number } {
  if (isCoreContest(contest)) return priorLogit(contest, n, year);
  // Tournaments: a position prior across the round (D 2 to 8), with a wide SD. A source rating,
  // when the data has one, replaces it (priorFromRating). START values.
  if (
    contest !== 'usamo' &&
    contest !== 'usajmo' &&
    contest !== 'imo' &&
    contest !== 'ahsme' &&
    contest !== 'ajhsme'
  ) {
    const total = Math.max(2, nProblems ?? 10);
    const d = 2 + (6 * (Math.min(n, total) - 1)) / (total - 1);
    return { b: core.fromDisplay(d), sd: priorLogit('aime', 15, year).sd + 0.8 };
  }
  // AHSME / AJHSME: the AMC 12 / AMC 8 prior at the same relative position (n of 30-50 mapped to
  // 1-25), with 0.3 extra SD for the different eras. START values.
  if (contest === 'ahsme' || contest === 'ajhsme') {
    const total = nProblems ?? (contest === 'ahsme' ? 30 : 25);
    const pos = Math.max(1, Math.min(25, Math.round((n / total) * 25)));
    const p = priorLogit(contest === 'ahsme' ? 'amc12' : 'amc8', pos, year);
    return { b: p.b, sd: p.sd + 0.3 };
  }
  const slot = ((n - 1) % 3) as 0 | 1 | 2;
  const d = Math.min(10, PROOF_PRIOR_D[contest][slot]);
  const sd = priorLogit('aime', 15, year).sd + 0.5;
  return { b: core.fromDisplay(d), sd };
}

/** A difficulty rating from the source data (0-10 D scale) as a logit prior with a wide SD. */
export function priorFromRating(rating: number, year?: number): { b: number; sd: number } {
  const d = Math.max(0, Math.min(10, rating));
  return { b: core.fromDisplay(d), sd: priorLogit('aime', 15, year).sd + 0.8 };
}
