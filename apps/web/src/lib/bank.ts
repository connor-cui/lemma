// Bank index decoding, URL-encoded facets and filtering (§9.4.7, §10.4). Pure, so it is unit-tested and
// runs in the BankFilter island. Tuples: [problem_idx, year, variantCode, number, topicMask, techMask,
// dMilli, stateCode, flags] (CONTRACTS round-B rule 1; codes from taxonomy.json). dMilli is
// Math.round(d × 1000) of the stored 3-decimal D, so the bank decodes exactly the D the problem pages use
// and rounds it once, with displayForState (GRD-B-03).
import { displayForState } from '@trainer/core/difficulty/scale';
import type { RatingState } from '@trainer/core/types';
import {
  CONTEST_LABEL,
  CONTEST_ORDER,
  type ContestId,
  examIdFrom,
  examLabel,
  examProblemPath,
  problemPath,
  slugFromNumber,
  textProblemPath,
} from './routes';

export type Family = ContestId | 'orig';
export const FAMILIES: Family[] = [...CONTEST_ORDER, 'orig'];
export const FAMILY_LABEL: Record<Family, string> = { ...CONTEST_LABEL, orig: 'Original problems' };

/** Decoding options from taxonomy.json: the `hasText` flag bit (M2) and the variant codes. */
export interface DecodeOpts {
  /** Flag bit set on exam rows whose text is on this site: they link to /p/<exam_id>-<n>. */
  textFlag?: number;
  /** Variant letter per code, from taxonomy `variant_codes` (M2 fixtures add codes such as `z`). */
  variants?: readonly string[];
  /** problem_idx → exam_id for exams whose id the tuple can't rebuild (tournament rounds; rounds.json). */
  examOf?: ReadonlyMap<number, string>;
  /** exam_id → label where the build's label differs from the one built from the id (M2). */
  labels?: Readonly<Record<string, string>>;
}

/** taxonomy `variant_codes` ({'': 0, a: 1, …}) → letters by code. */
export function variantsByCode(codes: Record<string, number>): string[] {
  const out: string[] = [];
  for (const [v, c] of Object.entries(codes)) out[c] = v;
  return out;
}

export const FLAG = { hasDiagram: 1, placeholderKey: 2, onScreen: 4, solutionLinks: 8 } as const;
const STATES: RatingState[] = ['rough', 'early', 'solid'];

export type Tuple = [number, number, number, number, number, number, number, number, number];

export interface BankRow {
  idx: number;
  family: Family;
  year: number;
  variantCode: number;
  n: number;
  topicMask: number;
  techMask: number;
  /** Unrounded D from the index (dMilli / 1000). Never shown or binned directly (round-A rule 1). */
  d: number;
  /** D as displayed: `displayForState(d, state)`. The badge, the D facet, its filter and sort use it. */
  shown: number;
  state: RatingState;
  flags: number;
  label: string;
  href: string;
  onScreen: boolean;
  hasDiagram: boolean;
  /** The exam id ('' for originals). */
  examId: string;
  /** Its text is published on this site (taxonomy flag bit `hasText`, M2). */
  hasText: boolean;
}

/**
 * Divisor for the tuple's D field, from its name in taxonomy.json `tuple[6]`: `dMilli` (CONTRACTS round-B
 * rule 1) → 1000. `d20` is the pre-round-B index, still decoded while a build made before the change is
 * being served; nothing else is accepted.
 */
export function dDivisor(field: string): number {
  if (field === 'dMilli') return 1000;
  if (field === 'd20') return 20;
  throw new Error(`unknown bank index D field: ${field}`);
}

export function decodeFamily(
  family: Family,
  tuples: readonly Tuple[],
  dField = 'dMilli',
  opts: DecodeOpts = {},
): BankRow[] {
  const div = dDivisor(dField);
  return tuples.map(([idx, year, variantCode, n, topicMask, techMask, dq, stateCode, flags]) => {
    const orig = family === 'orig';
    const slug = orig ? slugFromNumber(n) : '';
    const examId = orig
      ? ''
      : opts.examOf?.get(idx)
        ? (opts.examOf.get(idx) as string)
        : opts.variants?.[variantCode] !== undefined
          ? `${family}-${year}${opts.variants[variantCode]}`
          : examIdFrom(family as ContestId, year, variantCode);
    const text = !orig && opts.textFlag !== undefined && (flags & opts.textFlag) !== 0;
    const variant = examId.slice(examId.indexOf('-') + 1 + String(year).length);
    const state = STATES[stateCode] ?? 'rough';
    const d = dq / div;
    return {
      idx,
      family,
      year,
      variantCode,
      n,
      topicMask,
      techMask,
      d,
      shown: displayForState(d, state),
      state,
      flags,
      // One visible name per original: "Original problem 3", as on its page (UI-B-09).
      label: orig
        ? `Original problem ${n}`
        : `${opts.labels?.[examId] ?? examLabel(family as ContestId, year, variant)} #${n}`,
      href: orig ? problemPath(slug) : text ? textProblemPath(examId, n) : examProblemPath(examId, n),
      onScreen: text || (flags & FLAG.onScreen) !== 0,
      hasDiagram: (flags & FLAG.hasDiagram) !== 0,
      examId,
      hasText: text,
    };
  });
}

export type Range = [number | null, number | null];

export interface Filters {
  c: Family[];
  y: Range;
  n: Range;
  t: string[];
  tm: 'any' | 'all';
  d: Range;
  q: 'any' | 'solid';
  dg: boolean;
  w: 'all' | 'here' | 'copy';
  sort: 'contest' | 'd_asc' | 'd_desc';
  page: number;
}

export const DEFAULT_FILTERS: Filters = {
  c: [],
  y: [null, null],
  n: [null, null],
  t: [],
  tm: 'any',
  d: [null, null],
  q: 'any',
  dg: false,
  w: 'all',
  sort: 'contest',
  page: 1,
};

function num(s: string | undefined): number | null {
  if (s === undefined || s.trim() === '') return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

/** "1-5" → [1, 5]; "3" → [3, 3]; "-5" → [null, 5]; "16-" → [16, null]. */
export function parseRange(s: string | null): Range {
  if (s === null || s === '') return [null, null];
  const i = s.indexOf('-');
  if (i < 0) {
    const v = num(s);
    return [v, v];
  }
  return [num(s.slice(0, i)), num(s.slice(i + 1))];
}

function fmtNum(v: number): string {
  return String(Math.round(v * 100) / 100);
}

export function formatRange(r: Range): string | null {
  if (r[0] === null && r[1] === null) return null;
  return `${r[0] === null ? '' : fmtNum(r[0])}-${r[1] === null ? '' : fmtNum(r[1])}`;
}

export function parseFilters(search: string): Filters {
  const p = new URLSearchParams(search);
  const list = (k: string) =>
    (p.get(k) ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  const c = list('c').filter((x): x is Family => (FAMILIES as string[]).includes(x));
  const tm = p.get('tm') === 'all' ? 'all' : 'any';
  const q = p.get('q') === 'solid' ? 'solid' : 'any';
  const w0 = p.get('w');
  const w = w0 === 'here' || w0 === 'copy' ? w0 : 'all';
  const s0 = p.get('sort');
  const sort = s0 === 'd_asc' || s0 === 'd_desc' ? s0 : 'contest';
  const page = Math.max(1, Math.floor(num(p.get('page') ?? undefined) ?? 1));
  return {
    c,
    y: parseRange(p.get('y')),
    n: parseRange(p.get('n')),
    t: list('t'),
    tm,
    d: parseRange(p.get('d')),
    q,
    dg: p.get('dg') === '1',
    w,
    sort,
    page,
  };
}

/** Query string with only non-default facets, in the §9.4.7 order. */
export function serializeFilters(f: Filters): string {
  const p: string[] = [];
  const add = (k: string, v: string | null) => {
    if (v !== null && v !== '') p.push(`${k}=${encodeURIComponent(v).replace(/%2C/g, ',')}`);
  };
  add('c', f.c.join(','));
  add('y', formatRange(f.y));
  add('n', formatRange(f.n));
  add('t', f.t.join(','));
  if (f.t.length > 1 && f.tm === 'all') add('tm', 'all');
  add('d', formatRange(f.d));
  if (f.q === 'solid') add('q', 'solid');
  if (f.dg) add('dg', '1');
  if (f.w !== 'all') add('w', f.w);
  if (f.sort !== 'contest') add('sort', f.sort);
  if (f.page > 1) add('page', String(f.page));
  return p.length ? `?${p.join('&')}` : '';
}

/** True when both ends are set and From is larger than To (the UI flags it; filtering swaps them). */
export function isInverted(r: Range): boolean {
  return r[0] !== null && r[1] !== null && r[0] > r[1];
}

function inRange(v: number, r: Range): boolean {
  const [lo, hi] = isInverted(r) ? [r[1], r[0]] : r;
  return (lo === null || v >= lo) && (hi === null || v <= hi);
}

export type FacetKey = 'c' | 'y' | 'n' | 't' | 'd' | 'q' | 'dg' | 'w';

/** Rows matching every facet except `skip` (used for live facet counts). */
export function applyFilters(
  rows: readonly BankRow[],
  f: Filters,
  topicBits: ReadonlyMap<string, number>,
  skip?: FacetKey,
): BankRow[] {
  let tMask = 0;
  for (const id of f.t) {
    const b = topicBits.get(id);
    if (b !== undefined) tMask |= 1 << b;
  }
  const useT = skip !== 't' && tMask !== 0;
  return rows.filter((r) => {
    if (skip !== 'c' && f.c.length > 0 && !f.c.includes(r.family)) return false;
    if (skip !== 'y' && r.family !== 'orig' && !inRange(r.year, f.y)) return false;
    if (skip !== 'y' && r.family === 'orig' && (f.y[0] !== null || f.y[1] !== null)) return false;
    if (skip !== 'n' && !inRange(r.n, f.n)) return false;
    if (useT) {
      const hit = r.topicMask & tMask;
      if (f.tm === 'all' ? hit !== tMask : hit === 0) return false;
    }
    if (skip !== 'd' && !inRange(r.shown, f.d)) return false;
    if (skip !== 'q' && f.q === 'solid' && r.state !== 'solid') return false;
    if (skip !== 'dg' && f.dg && !r.hasDiagram) return false;
    if (skip !== 'w' && f.w === 'here' && !r.onScreen) return false;
    if (skip !== 'w' && f.w === 'copy' && r.onScreen) return false;
    return true;
  });
}

const FAMILY_ORDER = new Map(FAMILIES.map((f, i) => [f, i]));

export function sortRows(rows: BankRow[], sort: Filters['sort']): BankRow[] {
  const out = [...rows];
  if (sort === 'contest') {
    out.sort(
      (a, b) =>
        (FAMILY_ORDER.get(a.family) ?? 0) - (FAMILY_ORDER.get(b.family) ?? 0) ||
        b.year - a.year ||
        a.variantCode - b.variantCode ||
        a.n - b.n,
    );
  } else {
    const s = sort === 'd_asc' ? 1 : -1;
    out.sort((a, b) => s * (a.shown - b.shown) || s * (a.d - b.d) || a.idx - b.idx);
  }
  return out;
}

/** Number of active facets, for the phone "Filters (3)" button. */
export function activeFacetCount(f: Filters): number {
  let k = 0;
  if (f.c.length) k++;
  if (f.y[0] !== null || f.y[1] !== null) k++;
  if (f.n[0] !== null || f.n[1] !== null) k++;
  if (f.t.length) k++;
  if (f.d[0] !== null || f.d[1] !== null) k++;
  if (f.q === 'solid') k++;
  if (f.dg) k++;
  if (f.w !== 'all') k++;
  return k;
}

/** Clears one facet. */
export function clearFacet(f: Filters, key: FacetKey): Filters {
  const next: Filters = { ...f, page: 1 };
  switch (key) {
    case 'c':
      next.c = [];
      break;
    case 'y':
      next.y = [null, null];
      break;
    case 'n':
      next.n = [null, null];
      break;
    case 't':
      next.t = [];
      next.tm = 'any';
      break;
    case 'd':
      next.d = [null, null];
      break;
    case 'q':
      next.q = 'any';
      break;
    case 'dg':
      next.dg = false;
      break;
    case 'w':
      next.w = 'all';
      break;
  }
  return next;
}

/** Zero results: the single active facet whose removal recovers the most rows (§9.4.7 States). */
export function bestRemoval(
  rows: readonly BankRow[],
  f: Filters,
  topicBits: ReadonlyMap<string, number>,
): { key: FacetKey; count: number } | null {
  const keys: FacetKey[] = ['c', 'y', 'n', 't', 'd', 'q', 'dg', 'w'];
  let best: { key: FacetKey; count: number } | null = null;
  for (const key of keys) {
    if (activeFacetCount(clearFacet(f, key)) === activeFacetCount(f)) continue;
    const count = applyFilters(rows, f, topicBits, key).length;
    if (count > 0 && (!best || count > best.count)) best = { key, count };
  }
  return best;
}

/** rounds.json ({exam_id: problem_idx[]}) → problem_idx → exam_id. */
export function examOfIdx(rounds: Record<string, number[]>): Map<number, string> {
  const m = new Map<number, string>();
  for (const [id, idxs] of Object.entries(rounds)) for (const i of idxs) m.set(i, id);
  return m;
}

/** Fetches rounds.json beside the family files; an index without it (older builds) maps nothing. */
export async function loadRounds(idxBase: string): Promise<Map<number, string>> {
  try {
    const res = await fetch(`${idxBase}rounds.json`);
    return res.ok ? examOfIdx((await res.json()) as Record<string, number[]>) : new Map();
  } catch {
    return new Map();
  }
}
