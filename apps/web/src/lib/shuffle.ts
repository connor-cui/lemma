// The random problem shuffler's pure core (M2 CONTRACTS "Shuffler at /shuffle"): the pool (built from the
// bank index files plus a little page metadata), filters that live in the URL, AMC 10/12 dedupe, and a seeded no-repeat queue whose
// position is kept on the device. Dependency-light and unit-tested; the Shuffler island runs it.
//
// Queue rule: the filtered pool is shuffled with a seeded PRNG and served in that order, skipping
// anything already served this round, so nothing repeats until the pool is exhausted; then a new round
// starts with the next seed (and never opens with the problem just shown). The order is recomputed from
// (pool, filters, seed, round), so only the seed, the round, the position and the ids served this round
// are stored. "More of what I missed" (optional) serves a missed or skipped problem from the pool with
// probability MISS_P, instead of the next queued one.

/** [from, to], either end open. Same URL form as the bank: "1-5", "3", "-5", "16-". */
export type Range = [number | null, number | null];

function num(s: string): number | null {
  if (s.trim() === '') return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

export function parseRange(s: string | null): Range {
  if (s === null || s === '') return [null, null];
  const i = s.indexOf('-');
  if (i < 0) {
    const v = num(s);
    return [v, v];
  }
  return [num(s.slice(0, i)), num(s.slice(i + 1))];
}

export function formatRange(r: Range): string | null {
  if (r[0] === null && r[1] === null) return null;
  const f = (v: number) => String(Math.round(v * 100) / 100);
  return `${r[0] === null ? '' : f(r[0])}-${r[1] === null ? '' : f(r[1])}`;
}

/**
 * What the page adds to the bank index (M2 scale: the pool is the bank's per-family index files, cached
 * by the service worker, so a 10k-problem library adds nothing to the page HTML but this): exam labels and
 * formats that differ from the family default, AoPS link templates (without the common prefix), and the
 * AMC 10/12 duplicate groups.
 */
export interface PoolMeta {
  families: string[];
  /** exam_id → label, only where it differs from the label built from the id. */
  labels: Record<string, string>;
  /** exam_id → answer format, only where it differs from the family default. */
  formats: Record<string, string>;
  /** exam_id → solution link template ("{n}" for the number), without AOPS_PREFIX when it had it. */
  tpl: Record<string, string>;
  /** Groups of problem ids that are the same problem (statement hash or dup_of). */
  dupes: string[][];
  years: [number, number];
}

export const AOPS_PREFIX = 'https://artofproblemsolving.com/wiki/index.php/';

export function familyFormat(family: string): string {
  if (family === 'aime') return 'int_0_999';
  if (family === 'usamo' || family === 'usajmo' || family === 'imo') return 'proof';
  if (['amc8', 'amc10', 'amc12', 'ahsme', 'ajhsme'].includes(family)) return 'mc5';
  return 'mixed';
}

export interface Entry {
  id: string;
  examId: string;
  label: string;
  contest: string;
  format: string;
  year: number;
  n: number;
  topicMask: number;
  d: number;
  hasText: boolean;
  dupKey: string;
  solutionUrl: string | null;
}

/** The bank-row fields the pool needs (lib/bank.ts BankRow). */
export interface PoolRow {
  family: string;
  examId: string;
  year: number;
  n: number;
  topicMask: number;
  shown: number;
  hasText: boolean;
  label: string;
}

export function entriesFrom(rows: readonly PoolRow[], meta: PoolMeta): Entry[] {
  const dup = new Map<string, string>();
  for (const g of meta.dupes) for (const id of g) dup.set(id, g[0] ?? id);
  const out: Entry[] = [];
  for (const r of rows) {
    if (r.family === 'orig' || !r.examId) continue;
    const id = `${r.examId}-${r.n}`;
    const tpl = meta.tpl[r.examId];
    const base = meta.labels[r.examId] ?? r.label.replace(/ #\d+$/, '');
    out.push({
      id,
      examId: r.examId,
      label: base,
      contest: r.family,
      format: meta.formats[r.examId] ?? familyFormat(r.family),
      year: r.year,
      n: r.n,
      topicMask: r.topicMask,
      d: r.shown,
      hasText: r.hasText,
      dupKey: dup.get(id) ?? '',
      solutionUrl: tpl
        ? `${/^https?:/.test(tpl) ? '' : AOPS_PREFIX}${tpl.replace('{n}', String(r.n))}`
        : null,
    });
  }
  return out;
}

/**
 * Duplicates (the same problem in the AMC 10 and the AMC 12, or in two rounds): one entry per group. The
 * group's key is its canonical id (the copy with its own page, listed first by the page), so that copy is
 * kept; a group without its canonical in the pool keeps its first entry.
 */
export function dedupe(entries: readonly Entry[]): Entry[] {
  const keep = new Map<string, Entry>();
  for (const e of entries) {
    if (!e.dupKey) continue;
    const k = keep.get(e.dupKey);
    if (!k || e.id === e.dupKey) keep.set(e.dupKey, e);
  }
  return entries.filter((e) => !e.dupKey || keep.get(e.dupKey) === e);
}

export interface ShuffleFilters {
  c: string[];
  y: Range;
  t: string;
  d: Range;
  /** Only problems with their text on screen (default on). */
  text: boolean;
  /** "More of what I missed". */
  miss: boolean;
}

export const DEFAULT_SHUFFLE: ShuffleFilters = {
  c: [],
  y: [null, null],
  t: '',
  d: [null, null],
  text: true,
  miss: false,
};

export function parseShuffle(search: string, contests: readonly string[]): ShuffleFilters {
  const p = new URLSearchParams(search);
  const c = (p.get('c') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => contests.includes(s));
  return {
    c,
    y: parseRange(p.get('y')),
    // An old link's problem-number range (n=) is ignored: that filter is gone (density review).
    t: p.get('t') ?? '',
    d: parseRange(p.get('d')),
    text: p.get('text') !== '0',
    miss: p.get('miss') === '1',
  };
}

export function serializeShuffle(f: ShuffleFilters): string {
  const out: string[] = [];
  const add = (k: string, v: string | null) => {
    if (v !== null && v !== '') out.push(`${k}=${encodeURIComponent(v).replace(/%2C/g, ',')}`);
  };
  add('c', f.c.join(','));
  add('y', formatRange(f.y));
  add('t', f.t);
  add('d', formatRange(f.d));
  if (!f.text) add('text', '0');
  if (f.miss) add('miss', '1');
  return out.length ? `?${out.join('&')}` : '';
}

/** The queue's identity: the filters that choose the pool ("more of what I missed" doesn't). */
export function poolKey(f: ShuffleFilters): string {
  return serializeShuffle({ ...f, miss: false });
}

function within(v: number, r: Range): boolean {
  const [a, b] = r[0] !== null && r[1] !== null && r[0] > r[1] ? [r[1], r[0]] : r;
  return (a === null || v >= a) && (b === null || v <= b);
}

/** Subject groups of the topic filter: `t=geo` matches any geometry topic (the diagnostic links here). */
export const SUBJECT_GROUPS = [
  ['alg', 'Algebra'],
  ['geo', 'Geometry'],
  ['nt', 'Number theory'],
  ['comb', 'Combinatorics'],
] as const;

/**
 * The topic filter as a bit mask: one topic (`t=geo.circles`), or a whole subject (`t=geo`, every
 * topic id under `geo.`). Undefined for no filter or an unknown value (an old link is ignored).
 */
export function topicFilterMask(t: string, topicBits: ReadonlyMap<string, number>): number | undefined {
  let mask = 0;
  for (const [id, b] of topicBits) if (id === t || id.startsWith(`${t}.`)) mask |= 1 << b;
  return t && mask ? mask : undefined;
}

export function applyShuffle(
  entries: readonly Entry[],
  f: ShuffleFilters,
  topicBits: ReadonlyMap<string, number>,
): Entry[] {
  const mask = topicFilterMask(f.t, topicBits);
  return entries.filter(
    (e) =>
      (f.c.length === 0 || f.c.includes(e.contest)) &&
      within(e.year, f.y) &&
      within(e.d, f.d) &&
      (mask === undefined || (e.topicMask & mask) !== 0) &&
      (!f.text || e.hasText),
  );
}

/** mulberry32: small, fast, good enough for a shuffle. Returns floats in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string's 32-bit FNV-1a hash, to give each pool its own order from one device seed. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Fisher–Yates with a seeded PRNG. */
export function seededShuffle<T>(xs: readonly T[], seed: number): T[] {
  const out = xs.slice();
  const r = rng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** What the device keeps for the shuffler (settings `shuffle:state`). */
export interface ShuffleState {
  v: 1;
  seed: number;
  key: string;
  round: number;
  pos: number;
  seen: string[];
  current: string | null;
  /** The current problem was served again from the misses (fresh tries). */
  again: boolean;
  streak: number;
  best: number;
  missed: string[];
  draws: number;
  /** The current problem was resolved here (a reload shows it resolved, and doesn't count it twice). */
  done?: string | null;
}

export function freshState(seed: number): ShuffleState {
  return {
    v: 1,
    seed: seed >>> 0,
    key: '',
    round: 0,
    pos: 0,
    seen: [],
    current: null,
    again: false,
    streak: 0,
    best: 0,
    missed: [],
    draws: 0,
  };
}

export function isShuffleState(v: unknown): v is ShuffleState {
  if (!v || typeof v !== 'object') return false;
  const s = v as ShuffleState;
  return (
    s.v === 1 &&
    typeof s.seed === 'number' &&
    typeof s.key === 'string' &&
    Number.isInteger(s.round) &&
    Number.isInteger(s.pos) &&
    Array.isArray(s.seen) &&
    Array.isArray(s.missed) &&
    typeof s.streak === 'number'
  );
}

export const MISS_P = 0.35;

function orderFor(ids: readonly string[], s: Pick<ShuffleState, 'seed' | 'key' | 'round'>): string[] {
  return seededShuffle(ids, (s.seed ^ hash32(s.key)) + s.round * 0x9e3779b1);
}

/** Puts the state on the queue for `key` (a new pool starts at its first round). */
export function forPool(s: ShuffleState, key: string): ShuffleState {
  if (s.key === key) return s;
  return { ...s, key, round: 0, pos: 0, seen: [] };
}

/**
 * The next problem and the state after serving it. `ids` is the filtered, deduplicated pool in a stable
 * order (the page's order); `miss` turns on "more of what I missed".
 */
export function draw(
  s0: ShuffleState,
  ids: readonly string[],
  miss: boolean,
): { id: string | null; state: ShuffleState } {
  if (ids.length === 0) return { id: null, state: { ...s0, current: null, again: false, done: null } };
  const s: ShuffleState = { ...s0, seen: s0.seen.slice(), draws: s0.draws + 1, done: null };
  const inPool = new Set(ids);
  if (miss) {
    const r = rng(s.seed + s.draws * 7919)();
    const cand = s.missed.filter((m) => inPool.has(m) && m !== s.current);
    if (cand.length > 0 && r < MISS_P) {
      const pick = cand[Math.floor(rng(s.seed + s.draws * 104729)() * cand.length)] as string;
      return { id: pick, state: { ...s, current: pick, again: true } };
    }
  }
  const seen = new Set(s.seen);
  let order = orderFor(ids, s);
  let pos = s.pos;
  while (pos < order.length && seen.has(order[pos] as string)) pos++;
  if (pos >= order.length) {
    // Round over: a fresh order, not opening with the problem just shown.
    s.round += 1;
    s.seen = [];
    seen.clear();
    order = orderFor(ids, s);
    pos = 0;
    if (order.length > 1 && order[0] === s.current) pos = 1;
  }
  const id = order[pos] as string;
  s.pos = pos + 1;
  s.seen.push(id);
  // A served miss leaves the retry list only once it is solved; serving it from the queue counts too.
  return { id, state: { ...s, current: id, again: s.missed.includes(id) } };
}

/** The id the queue would serve next (no misses), to fetch it ahead for offline use. */
export function peek(s: ShuffleState, ids: readonly string[]): string | null {
  const seen = new Set(s.seen);
  const order = orderFor(ids, s);
  for (let p = s.pos; p < order.length; p++) if (!seen.has(order[p] as string)) return order[p] as string;
  return null;
}

export type Outcome = 'correct' | 'wrong' | 'skip';

/** Streak and misses after an outcome: a solve adds one (and clears the miss); a miss or a reveal ends
 *  the streak; a skip leaves the streak alone but goes on the retry list. */
export function record(s: ShuffleState, id: string, o: Outcome): ShuffleState {
  const missed = s.missed.filter((m) => m !== id);
  if (o === 'correct') {
    const streak = s.streak + 1;
    return { ...s, streak, best: Math.max(s.best, streak), missed };
  }
  missed.push(id);
  // Bounded, oldest first out.
  const capped = missed.slice(-500);
  return o === 'wrong' ? { ...s, streak: 0, missed: capped } : { ...s, missed: capped };
}
