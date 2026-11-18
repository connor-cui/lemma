// Data for DifficultyCurve (§7.11): 0.5-D bins, counts per contest, confidence mix, position ranges.
// Items are binned by the D the badge prints, `displayForState(d, state)` (round-A rule 1), so a bar,
// the bank's D facet and its filter always agree with the number shown.

import { DISPLAY_STEP_SOLID } from '@trainer/core/config/defaults';
import type { EquivalentsTable } from '@trainer/core/difficulty/equivalents';
import { positionFor } from '@trainer/core/difficulty/equivalents';
import { displayForState } from '@trainer/core/difficulty/scale';
import type { RatingState } from '@trainer/core/types';
import { CONTEST_LABEL, type ContestId } from './routes';

export const BIN_WIDTH = 0.5;
export const N_BINS = 20;

export type CurveContest = ContestId | 'orig';

export interface CurveItem {
  d: number;
  state: RatingState;
  contest: CurveContest;
}

export interface Bin {
  lo: number;
  hi: number;
  count: number;
  solid: number;
  /** Rough guesses + early ratings, for hatching bars made mostly of them. */
  unsure: number;
}

/** Bin of a displayed D. A displayed 10.0 falls in the last bin. */
export function binIndex(shown: number): number {
  return Math.max(0, Math.min(N_BINS - 1, Math.floor(shown / BIN_WIDTH + 1e-9)));
}

/**
 * The inclusive D filter range that selects exactly the bin [lo, hi): displayed values sit on a
 * 0.25 grid, so [lo, hi) is [lo, hi − 0.25]. The last bin keeps 10.
 */
export function bandRange(lo: number, hi: number): [number, number] {
  return [lo, hi >= 10 ? 10 : hi - DISPLAY_STEP_SOLID];
}

export function bins(items: readonly Pick<CurveItem, 'd' | 'state'>[]): Bin[] {
  const out: Bin[] = Array.from({ length: N_BINS }, (_, i) => ({
    lo: i * BIN_WIDTH,
    hi: (i + 1) * BIN_WIDTH,
    count: 0,
    solid: 0,
    unsure: 0,
  }));
  for (const it of items) {
    const b = out[binIndex(displayForState(it.d, it.state))];
    if (!b) continue;
    b.count++;
    if (it.state === 'solid') b.solid++;
    else b.unsure++;
  }
  return out;
}

export function fmtD(d: number): string {
  return Number.isInteger(d) ? d.toFixed(1) : String(d);
}

/** "about AMC 12 #12–16", "below AMC 10 #1" or "above AIME #15" for a D range. */
export function equivRange(lo: number, hi: number, table: EquivalentsTable | undefined): string {
  if (!table) return '';
  const label = CONTEST_LABEL[table.contest as ContestId];
  const a = positionFor(lo, table);
  const b = positionFor(hi, table);
  const first = table.n[0] ?? 1;
  const last = table.n[table.n.length - 1] ?? first;
  if (a === 'above') return `above ${label} #${last}`;
  if (b === 'below') return `below ${label} #${first}`;
  const pa = typeof a === 'number' ? Math.round(a) : first;
  const pb = typeof b === 'number' ? Math.round(b) : last;
  return pa === pb ? `about ${label} #${pa}` : `about ${label} #${pa}–${pb}`;
}

/** Accessible name for a bar (§7.11): "4 problems rated 3.0 to 3.5 (about AMC 12 #12–16), 0 solid". */
export function barName(bin: Bin, equiv: string): string {
  const noun = bin.count === 1 ? 'problem' : 'problems';
  const eq = equiv ? ` (${equiv})` : '';
  return `${bin.count} ${noun} rated ${fmtD(bin.lo)} to ${fmtD(bin.hi)}${eq}, ${bin.solid} solid`;
}

/** 1-D bands from the 0.5-D bins (pairs merged), so each bar keeps a 24 px target at phone width. */
export function mergePairs(b: readonly Bin[]): Bin[] {
  const out: Bin[] = [];
  for (let i = 0; i + 1 < b.length; i += 2) {
    const x = b[i] as Bin;
    const y = b[i + 1] as Bin;
    out.push({
      lo: x.lo,
      hi: y.hi,
      count: x.count + y.count,
      solid: x.solid + y.solid,
      unsure: x.unsure + y.unsure,
    });
  }
  return out;
}

/** Bank URL for a band: the inclusive D range that matches the band exactly (see `bandRange`). */
export function bandHref(lo: number, hi: number, contest?: string): string {
  const [a, b] = bandRange(lo, hi);
  return `/problems?${contest ? `c=${contest}&` : ''}d=${fmtD(a)}-${fmtD(b)}`;
}
