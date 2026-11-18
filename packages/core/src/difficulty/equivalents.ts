// Position equivalents (§7.8) [R2-13] and level in contest terms (§8.9.3).
// Per contest, a monotone table position → median D (isotonic smoothing), inverted by linear interpolation.

import { CONTESTS } from '../contests';
import type { Contest, RatingState } from '../types';
import { positionPriorD, toDisplayRaw } from './scale';

/** One contest's monotone table: positions ascending, D non-decreasing. */
export interface EquivalentsTable {
  contest: Contest;
  n: number[];
  d: number[];
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
}

/** Weighted pool-adjacent-violators: the non-decreasing fit to `ys` with weights `ws`. */
export function isotonic(ys: readonly number[], ws: readonly number[]): number[] {
  const blocks: { v: number; w: number; len: number }[] = [];
  ys.forEach((y, i) => {
    blocks.push({ v: y, w: ws[i] ?? 1, len: 1 });
    for (;;) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (!a || !b || a.v <= b.v) break;
      const w = a.w + b.w;
      blocks.splice(blocks.length - 2, 2, { v: (a.v * a.w + b.v * b.w) / w, w, len: a.len + b.len });
    }
  });
  const out: number[] = [];
  for (const b of blocks) for (let k = 0; k < b.len; k++) out.push(b.v);
  return out;
}

/**
 * Build one table per contest from the release's item table: per position the median D over years,
 * then isotonic smoothing weighted by item count (§7.8). Contests with no items are omitted.
 */
export function buildEquivalents(
  items: readonly { contest: Contest; n: number; d: number }[],
): EquivalentsTable[] {
  const order: Contest[] = ['amc8', 'amc10', 'amc12', 'aime'];
  const out: EquivalentsTable[] = [];
  for (const contest of order) {
    const byN = new Map<number, number[]>();
    for (const it of items) {
      if (it.contest !== contest) continue;
      const list = byN.get(it.n) ?? [];
      list.push(it.d);
      byN.set(it.n, list);
    }
    if (byN.size === 0) continue;
    const ns = [...byN.keys()].sort((a, b) => a - b);
    const meds = ns.map((n) => median(byN.get(n) ?? []));
    const ws = ns.map((n) => (byN.get(n) ?? []).length);
    out.push({ contest, n: ns, d: isotonic(meds, ws) });
  }
  return out;
}

/** Tables from the position prior alone (rough-guess era, §7.6): positions 1..N per contest. */
export function priorEquivalents(): EquivalentsTable[] {
  return (Object.keys(CONTESTS) as Contest[]).map((contest) => {
    const n = Array.from({ length: CONTESTS[contest].nProblems }, (_, i) => i + 1);
    return { contest, n, d: n.map((k) => positionPriorD(contest, k)) };
  });
}

/** Continuous position for D, or 'below' / 'above' the table's range; null for an empty table or a non-finite D. */
export function positionFor(d: number, table: EquivalentsTable): number | 'below' | 'above' | null {
  const { n, d: ds } = table;
  const first = ds[0];
  const last = ds[ds.length - 1];
  const n0 = n[0];
  const nLast = n[n.length - 1];
  if (first === undefined || last === undefined || n0 === undefined || nLast === undefined) return null;
  if (!Number.isFinite(d)) return null;
  if (d < first) return 'below';
  if (d > last) return 'above';
  // A flat run equal to d maps to the middle of the run.
  let lo = -1;
  let hi = -1;
  ds.forEach((v, i) => {
    if (v === d) {
      if (lo < 0) lo = i;
      hi = i;
    }
  });
  if (lo >= 0) return ((n[lo] ?? 0) + (n[hi] ?? 0)) / 2;
  for (let i = 1; i < ds.length; i++) {
    const a = ds[i - 1] ?? 0;
    const b = ds[i] ?? 0;
    if (d > a && d < b) {
      const na = n[i - 1] ?? 0;
      const nb = n[i] ?? 0;
      return na + ((d - a) / (b - a)) * (nb - na);
    }
  }
  return nLast;
}

/** D at a (possibly fractional) position by linear interpolation; used by "AMC 10 #11–15 level" facets. */
export function displayAtPosition(pos: number, table: EquivalentsTable): number | null {
  const { n, d } = table;
  const n0 = n[0];
  const nl = n[n.length - 1];
  if (n0 === undefined || nl === undefined) return null;
  if (pos <= n0) return d[0] ?? null;
  if (pos >= nl) return d[d.length - 1] ?? null;
  for (let i = 1; i < n.length; i++) {
    const na = n[i - 1] ?? 0;
    const nb = n[i] ?? 0;
    if (pos <= nb) {
      const a = d[i - 1] ?? 0;
      const b = d[i] ?? 0;
      return a + ((pos - na) / (nb - na)) * (b - a);
    }
  }
  return d[d.length - 1] ?? null;
}

/** D range for a position range, e.g. AMC 10 #11–15 → [D at 11, D at 15] (§7.8 bank facet). */
export function positionRangeToDisplay(
  lo: number,
  hi: number,
  table: EquivalentsTable,
): [number, number] | null {
  const a = displayAtPosition(lo, table);
  const b = displayAtPosition(hi, table);
  return a === null || b === null ? null : [a, b];
}

/**
 * The item a D belongs to, so its own contest's equivalent never contradicts its row (UI-B-07):
 * "2023 AMC 10A #25 · above AMC 10 #25" or a rough "#4 · about AMC 10 #6".
 */
export interface OwnPosition {
  contest: Contest;
  /** The item's problem number in its contest. */
  n: number;
  /** The badge's rating state. A rough D *is* the position prior, so it maps to the item's own number. */
  state?: RatingState;
}

/**
 * Position in `table` for `d`, as "#n" (rounded) or 'below'/'above'. For the item's own contest
 * (`own.contest === table.contest`) it is never 'below'/'above' (clamped to the table's ends) and,
 * for a rough rating, it is the item's own number.
 */
function positionText(
  d: number,
  table: EquivalentsTable,
  own?: OwnPosition,
): { kind: 'about'; n: number } | { kind: 'below' | 'above'; n: number } | null {
  const pos = positionFor(d, table);
  if (pos === null) return null;
  const n0 = table.n[0] ?? 1;
  const nl = table.n[table.n.length - 1] ?? n0;
  if (own && own.contest === table.contest) {
    if (own.state === 'rough') return { kind: 'about', n: own.n };
    if (pos === 'below') return { kind: 'about', n: n0 };
    if (pos === 'above') return { kind: 'about', n: nl };
  }
  if (pos === 'below') return { kind: 'below', n: n0 };
  if (pos === 'above') return { kind: 'above', n: nl };
  return { kind: 'about', n: Math.round(pos) };
}

/**
 * "about AMC 10 #14" (CONTRACTS). Outside the table: "below AMC 10 #1" / "above AIME #15".
 * Returns '' for an empty table. Pass `own` (the item's contest, number and rating state) wherever
 * the text sits next to an item: for the item's own contest the text is never "below"/"above", and
 * a rough rating reads as the item's own number (UI-B-07).
 */
export function positionEquivalent(d: number, table: EquivalentsTable, own?: OwnPosition): string {
  const label = CONTESTS[table.contest].label;
  const p = positionText(d, table, own);
  return p === null ? '' : `${p.kind} ${label} #${p.n}`;
}

/**
 * Several contests in one line: "about AMC 10 #14 / AMC 12 #9 / AIME #2" (§7.8). Contests where D is
 * outside the table are left out; if none is in range, the first table's below/above text is used.
 * With `own`, the item's own contest comes first and is always present (see `positionEquivalent`).
 */
export function positionEquivalents(
  d: number,
  tables: readonly EquivalentsTable[],
  own?: OwnPosition,
): string {
  const parts: string[] = [];
  const ordered = own
    ? [...tables.filter((t) => t.contest === own.contest), ...tables.filter((t) => t.contest !== own.contest)]
    : tables;
  for (const t of ordered) {
    const p = positionText(d, t, own);
    if (p?.kind === 'about') parts.push(`${CONTESTS[t.contest].label} #${p.n}`);
  }
  if (parts.length > 0) return `about ${parts.join(' / ')}`;
  const first = tables[0];
  return first ? positionEquivalent(d, first, own) : '';
}

/** 5-problem buckets: AMC #1–5 … #21–25, AIME #1–5 … #11–15 (§8.9.2, §8.9.3). */
export function positionBuckets(contest: Contest): [number, number][] {
  const out: [number, number][] = [];
  for (let lo = 1; lo <= CONTESTS[contest].nProblems; lo += 5) out.push([lo, lo + 4]);
  return out;
}

export interface ContestLevel {
  contest: Contest;
  lo: number;
  hi: number;
  /** "About AMC 10 #11–15 level". */
  label: string;
  /** Until the §8.2 replay check passes the level is one bucket marked rough. */
  rough: boolean;
}

function clampPos(pos: number | 'below' | 'above' | null, table: EquivalentsTable): number {
  const n0 = table.n[0] ?? 1;
  const nl = table.n[table.n.length - 1] ?? n0;
  if (pos === 'below' || pos === null) return n0;
  if (pos === 'above') return nl;
  return pos;
}

/**
 * Level in contest terms (§8.9.3): θ_g → D → position on the goal contest's table.
 * Single-θ form: the 5-problem bucket containing the median, marked rough. With a P10–P90 range
 * (after the replay check passes), the range maps to a position range and is not rough.
 */
export function levelInContestTerms(
  theta: number | { p10: number; p90: number },
  table: EquivalentsTable,
): ContestLevel {
  const label = CONTESTS[table.contest].label;
  if (typeof theta === 'number') {
    const pos = Math.round(clampPos(positionFor(toDisplayRaw(theta), table), table));
    const bucket = positionBuckets(table.contest).find(([lo, hi]) => pos >= lo && pos <= hi) ?? [1, 5];
    const [lo, hi] = bucket;
    return { contest: table.contest, lo, hi, label: `About ${label} #${lo}–${hi} level`, rough: true };
  }
  const a = Math.round(clampPos(positionFor(toDisplayRaw(theta.p10), table), table));
  const b = Math.round(clampPos(positionFor(toDisplayRaw(theta.p90), table), table));
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const range = lo === hi ? `#${lo}` : `#${lo}–${hi}`;
  return { contest: table.contest, lo, hi, label: `About ${label} ${range} level`, rough: false };
}
