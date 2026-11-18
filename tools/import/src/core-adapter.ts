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
