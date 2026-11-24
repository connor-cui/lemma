// The diagnostic test's pure core (docs/m2/diagnostic.md): the item pool (built at build time into
// /idx/v<hash>/diagnostic.json, no answers), the blueprint, and the form assembly that runs in the
// browser so a form can leave out every problem this device has already seen. Dependency-free and
// unit-tested (apps/web/test/diagnostic.test.ts); the Diagnostic island runs it.
//
// Baseline form: 25 items. Algebra 7, geometry 7, number theory 5, combinatorics 5, plus one flex
// medium item (combinatorics on the baseline, so it has 6). Every subject has one AIME ceiling item;
// the rest are spread over Easy / Medium / Hard, and the items are chosen so every subject's mean
// difficulty and spread hit the same targets (pairwise within ±0.25 D, enforced by a small search).
//
// Retest form: 25 unseen items. 9 targeted at the subjects and topics of past misses and skips (new
// problems near the last rating, the most surprising misses and the lowest subject first), plus 16
// balanced: every subject one Easy, Medium, Hard and AIME problem, with the same parity search as the
// baseline run on the whole form (the targeted block counts but is never swapped).

export const SUBJECTS = ['algebra', 'geometry', 'number_theory', 'combinatorics'] as const;
export type Subject = (typeof SUBJECTS)[number];

export const SUBJECT_NAME: Record<Subject, string> = {
  algebra: 'Algebra',
  geometry: 'Geometry',
  number_theory: 'Number theory',
  combinatorics: 'Combinatorics',
};

/** Taxonomy topic-id prefix of each subject (`alg.linear` is algebra); the shuffler's subject filter. */
export const SUBJECT_PREFIX: Record<Subject, string> = {
  algebra: 'alg',
  geometry: 'geo',
  number_theory: 'nt',
  combinatorics: 'comb',
};

export type Format = 'mc5' | 'int_0_999';
export type Band = 'E' | 'M' | 'H' | 'A';

/**
 * Difficulty bands on Lemma's D scale (scale v1, where AMC 10 #25 sits near D 3.75, AMC 12 #25 near
 * 4.5 and AIME #15 near 6.5). MC bands: Easy = AMC 8 middle to AMC 10 #6, Medium = AMC 10 #6–18,
 * Hard = AMC 10 #19+ / AMC 12 #14+. The AIME ceiling is AIME #9–13 (D 4.15–5.75): above almost every
 * AMC problem but still within reach of strong students, so it carries information at the top.
 */
export const BANDS: Record<Band, { name: string; lo: number; hi: number; points: number; format: Format }> = {
  E: { name: 'Easy', lo: 0.75, hi: 1.5, points: 1, format: 'mc5' },
  M: { name: 'Medium', lo: 1.5, hi: 2.75, points: 2, format: 'mc5' },
  H: { name: 'Hard', lo: 2.75, hi: 4.5, points: 3, format: 'mc5' },
  A: { name: 'AIME', lo: 4.15, hi: 5.75, points: 4, format: 'int_0_999' },
};

export const BAND_ORDER: Band[] = ['E', 'M', 'H', 'A'];

/** Contests the diagnostic draws from (the AMC itself: no AHSME/AJHSME, no proofs, no tournaments). */
export const POOL_CONTESTS = ['amc8', 'amc10', 'amc12', 'aime'] as const;

/** Rating state codes in the pool (higher is more trustworthy). */
export const STATE_RANK: Record<string, number> = { rough: 0, early: 1, solid: 2 };

/* --------------------------------------------------------------------------------- pool --- */

/**
 * One pool row as published: [id, subject index, D × 100, flags, topic mask]. flags: bit 0 = AIME
 * short answer (else five-choice), bit 1 = has a written solution, bits 2–3 = rating state rank.
 * No answers, no text.
 */
export type PoolTuple = [string, number, number, number, number];

export interface PoolItem {
  id: string;
  s: Subject;
  d: number;
  f: Format;
  contest: string;
  topicMask: number;
  sol: boolean;
  state: number;
}

/** The fields the pool needs from the build's exams and Tier C problems (lib/data.ts shapes). */
export interface PoolExam {
  contest: string;
  key_grade: string | null;
  problems: {
    problem_id: string;
    subject?: string;
    topics?: string[];
    difficulty?: { d: number; state?: string } | null;
  }[];
}

export interface PoolText {
  format: string;
  statement_html: string;
  choices: unknown[] | null;
  dup_of?: string | null;
  has_solution?: boolean;
  subject?: string;
}

/**
 * The published pool: every AMC 8/10/12 and AIME problem with text on this site, a primary subject,
 * a graded format and a key; AMC 10/12 duplicates count once (the `dup_of` copy is left out).
 */
export function buildPool(
  exams: readonly PoolExam[],
  text: ReadonlyMap<string, PoolText>,
  topicBits: ReadonlyMap<string, number>,
): PoolTuple[] {
  const out: PoolTuple[] = [];
  const seen = new Set<string>();
  for (const e of exams) {
    if (!(POOL_CONTESTS as readonly string[]).includes(e.contest) || e.key_grade === null) continue;
    for (const q of e.problems) {
      const t = text.get(q.problem_id);
      if (!t || t.dup_of || seen.has(q.problem_id)) continue;
      if (t.statement_html.trim() === '') continue;
      const f = t.format;
      if (f !== 'mc5' && f !== 'int_0_999') continue;
      if (f === 'mc5' && (t.choices?.length ?? 0) !== 5) continue;
      const s = SUBJECTS.indexOf((q.subject ?? t.subject) as Subject);
      const d = q.difficulty?.d;
      if (s < 0 || typeof d !== 'number' || !Number.isFinite(d)) continue;
      let mask = 0;
      for (const id of q.topics ?? []) {
        const b = topicBits.get(id);
        if (b !== undefined) mask |= 1 << b;
      }
      const state = STATE_RANK[q.difficulty?.state ?? 'rough'] ?? 0;
      const flags = (f === 'int_0_999' ? 1 : 0) | (t.has_solution ? 2 : 0) | (state << 2);
      seen.add(q.problem_id);
      out.push([q.problem_id, s, Math.round(d * 100), flags, mask]);
    }
  }
  return out;
}

export function decodePool(rows: readonly PoolTuple[]): PoolItem[] {
  const out: PoolItem[] = [];
  for (const r of rows) {
    if (!Array.isArray(r) || typeof r[0] !== 'string') continue;
    const s = SUBJECTS[r[1]];
    if (!s) continue;
    out.push({
      id: r[0],
      s,
      d: r[2] / 100,
      f: (r[3] & 1) === 1 ? 'int_0_999' : 'mc5',
      contest: r[0].slice(0, r[0].indexOf('-')),
      topicMask: r[4] >>> 0,
      sol: (r[3] & 2) === 2,
      state: (r[3] >> 2) & 3,
    });
  }
  return out;
}

/** The band an item falls in by its own difficulty (AIME items are always the ceiling band). */
export function bandOf(it: Pick<PoolItem, 'd' | 'f'>): Band {
  if (it.f === 'int_0_999') return 'A';
  if (it.d < BANDS.M.lo) return 'E';
  if (it.d < BANDS.H.lo) return 'M';
  return 'H';
}

/** Counts per subject × band (the pool report in docs/m2/diagnostic.md). */
export function poolCounts(pool: readonly PoolItem[]): Record<Subject, Record<Band, number>> {
  const out = Object.fromEntries(SUBJECTS.map((s) => [s, { E: 0, M: 0, H: 0, A: 0 }])) as Record<
    Subject,
    Record<Band, number>
  >;
  for (const it of pool) {
    for (const b of BAND_ORDER) {
      const B = BANDS[b];
      if (B.format === it.f && it.d >= B.lo && it.d <= B.hi) out[it.s][b]++;
    }
  }
  return out;
}

/* ---------------------------------------------------------------------------- blueprint --- */

export type Blueprint = Record<Subject, Record<Band, number>>;

export const BASELINE_BLUEPRINT: Blueprint = {
  algebra: { E: 2, M: 2, H: 2, A: 1 },
  geometry: { E: 2, M: 2, H: 2, A: 1 },
  number_theory: { E: 1, M: 2, H: 1, A: 1 },
  combinatorics: { E: 1, M: 2, H: 1, A: 1 },
};

/**
 * The 25th item: one Medium in a rotating subject. The baseline gives it to combinatorics (counting and
 * probability are the most common gap on the AMC 10/12, and its pool at medium difficulty is deep
 * enough); retests rotate it.
 */
export const BASELINE_FLEX: Subject = 'combinatorics';

/** Retest: 9 items aimed at past mistakes, then 16 balanced (one per subject × band). */
export const TARGET_N = 9;
export const FORM_N = 25;
/** At most this many AIME items in a retest's targeted block (the core already has one per subject). */
export const TARGET_AIME_MAX = 1;

/** Every subject aims at this difficulty profile (D): mean and population SD of its items. */
export const PARITY_TOL = 0.1;
/**
 * Retests: every subject within this of the average subject profile (so any two within 2× this). The
 * targeted block is fixed by the mistakes, so the baseline's ±0.1 is out of reach; ±0.125 keeps any
 * two subjects within 0.25 D in mean and spread.
 */
export const RETEST_PARITY_TOL = 0.125;

/** Nominal D of an item placed in each band (band centres, used only to set the parity targets). */
const NOMINAL: Record<Band, number> = { E: 1.15, M: 2.1, H: 3.4, A: 4.8 };

function meanSd(xs: readonly number[]): { mean: number; sd: number } {
  if (xs.length === 0) return { mean: 0, sd: 0 };
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
  return { mean, sd: Math.sqrt(v) };
}

function slotsOf(bp: Blueprint, flex: Subject | null): { s: Subject; band: Band }[] {
  const out: { s: Subject; band: Band }[] = [];
  for (const s of SUBJECTS)
    for (const b of BAND_ORDER) for (let i = 0; i < bp[s][b]; i++) out.push({ s, band: b });
  if (flex) out.push({ s: flex, band: 'M' });
  return out;
}

/** The parity targets: the average of the subjects' nominal means and spreads under the baseline. */
export const PARITY_TARGET = (() => {
  const slots = slotsOf(BASELINE_BLUEPRINT, BASELINE_FLEX);
  const per = SUBJECTS.map((s) => meanSd(slots.filter((x) => x.s === s).map((x) => NOMINAL[x.band])));
  return {
    mean: per.reduce((a, p) => a + p.mean, 0) / per.length,
    sd: per.reduce((a, p) => a + p.sd, 0) / per.length,
  };
})();

/* ------------------------------------------------------------------------------ random --- */

/** mulberry32 (the shuffler's PRNG): floats in [0, 1). */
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

function pickOne<T>(xs: readonly T[], r: () => number): T | undefined {
  return xs.length === 0 ? undefined : xs[Math.floor(r() * xs.length)];
}

/* ---------------------------------------------------------------------------- the form --- */

export type Block = 'core' | 'target';

export interface FormItem {
  id: string;
  s: Subject;
  d: number;
  f: Format;
  contest: string;
  topicMask: number;
  band: Band;
  points: number;
  block: Block;
}

export interface Form {
  kind: 'baseline' | 'retest';
  seed: number;
  /** The baseline's flex Medium; retests have none (every subject gets the same four core bands). */
  flex: Subject | null;
  items: FormItem[];
}

/** The band and points come from the problem's own difficulty, not the slot it filled (a widened slot
 *  can hold a problem from the next band). */
function toFormItem(it: PoolItem, block: Block): FormItem {
  const band = bandOf(it);
  return {
    id: it.id,
    s: it.s,
    d: it.d,
    f: it.f,
    contest: it.contest,
    topicMask: it.topicMask,
    band,
    points: BANDS[band].points,
    block,
  };
}

/** Index of the pool for quick candidate lists. */
class Candidates {
  private bySf = new Map<string, PoolItem[]>();
  constructor(pool: readonly PoolItem[], exclude: ReadonlySet<string>) {
    for (const it of pool) {
      if (exclude.has(it.id)) continue;
      const k = `${it.s}|${it.f}`;
      const list = this.bySf.get(k) ?? [];
      list.push(it);
      this.bySf.set(k, list);
    }
  }

  of(s: Subject, f: Format): PoolItem[] {
    return this.bySf.get(`${s}|${f}`) ?? [];
  }

  /**
   * Items for a band slot: inside the band, widened in 0.25 steps (then the whole format) until there
   * are `want` to choose from. Items with a written solution and the best rating state are preferred
   * while enough of them remain.
   */
  forBand(s: Subject, band: Band, want: number, used: ReadonlySet<string>): PoolItem[] {
    const B = BANDS[band];
    const all = this.of(s, B.format).filter((it) => !used.has(it.id));
    for (const w of [0, 0.25, 0.5, 0.75, 1, 1.5]) {
      const lo = B.lo - w;
      const hi = B.hi + w;
      const inBand = all.filter(
        (it) => it.d >= lo && (band === 'H' || band === 'A' ? it.d <= hi : it.d < hi),
      );
      if (inBand.length >= want) return prefer(inBand, want);
    }
    return prefer(all, 1);
  }
}

/** The trustworthy subset (written solution, best rating state) when it still has `want` items. */
function prefer(xs: PoolItem[], want: number): PoolItem[] {
  const sol = xs.filter((x) => x.sol);
  const base = sol.length >= want ? sol : xs;
  const best = Math.max(0, ...base.map((x) => x.state));
  const top = base.filter((x) => x.state === best);
  return top.length >= want ? top : base;
}

interface Slot {
  s: Subject;
  band: Band;
  cands: PoolItem[];
  pick: PoolItem | null;
}

interface Parity {
  /** The profile every subject aims at (fixed for the baseline, the subjects' average on a retest). */
  target: (stats: { mean: number; sd: number }[]) => { mean: number; sd: number };
  tol: number;
}

const BASELINE_PARITY: Parity = { target: () => PARITY_TARGET, tol: PARITY_TOL };

const RETEST_PARITY: Parity = {
  target: (st) => ({
    mean: st.reduce((a, x) => a + x.mean, 0) / st.length,
    sd: st.reduce((a, x) => a + x.sd, 0) / st.length,
  }),
  tol: RETEST_PARITY_TOL,
};

/** A subject's profile by the problems' own subjects (a thin pool can fill a slot from another subject). */
function subjectStats(
  slots: readonly Slot[],
  fixed: readonly FormItem[],
  s: Subject,
): { mean: number; sd: number } {
  const ds = slots.filter((x) => x.pick?.s === s).map((x) => (x.pick as PoolItem).d);
  for (const f of fixed) if (f.s === s) ds.push(f.d);
  return meanSd(ds);
}

function dev(st: { mean: number; sd: number }, t: { mean: number; sd: number }): number {
  return (st.mean - t.mean) ** 2 + (st.sd - t.sd) ** 2;
}

function withinTol(st: { mean: number; sd: number }, t: { mean: number; sd: number }, tol: number): boolean {
  return Math.abs(st.mean - t.mean) <= tol && Math.abs(st.sd - t.sd) <= tol;
}

/**
 * Fills band slots with random distinct items, then (with `parity`) moves picks inside their bands
 * until every subject's mean and spread are within the tolerance of the targets (or the search ends).
 * `fixed` items (a retest's targeted block) count in each subject's profile but are never swapped. A
 * subject with nothing left to swap is passed over and the search goes on with the next one.
 */
function fillSlots(
  want: { s: Subject; band: Band }[],
  C: Candidates,
  used: Set<string>,
  r: () => number,
  parity: Parity | null,
  fixed: readonly FormItem[] = [],
): Slot[] {
  const slots: Slot[] = [];
  for (const w of want) {
    const need = want.filter((x) => x.s === w.s && x.band === w.band).length;
    const cands = C.forBand(w.s, w.band, need + 2, used);
    const free = cands.filter((c) => !used.has(c.id));
    let pick = pickOne(free, r) ?? null;
    if (!pick) {
      // A thin pool (fixtures): any unused item of the band's format, in any subject.
      const any = SUBJECTS.flatMap((s) => C.of(s, BANDS[w.band].format)).filter((c) => !used.has(c.id));
      pick = pickOne(any, r) ?? null;
    }
    if (pick) used.add(pick.id);
    slots.push({ s: w.s, band: w.band, cands, pick });
  }
  if (!parity) return slots;
  const stuck = new Set<Subject>();
  const fails = new Map<Subject, number>();
  for (let iter = 0; iter < 4000; iter++) {
    const stats = SUBJECTS.map((s) => subjectStats(slots, fixed, s));
    const tgt = parity.target(stats);
    // The subject furthest from the targets that still has something to swap.
    let worst: Subject | null = null;
    let worstDev = -1;
    for (let i = 0; i < SUBJECTS.length; i++) {
      const s = SUBJECTS[i] as Subject;
      const st = stats[i] as { mean: number; sd: number };
      if (stuck.has(s) || withinTol(st, tgt, parity.tol)) continue;
      const v = dev(st, tgt);
      if (v > worstDev) {
        worstDev = v;
        worst = s;
      }
    }
    if (worst === null) break;
    const w: Subject = worst;
    const mine = slots.filter((x) => x.pick?.s === w && x.cands.length > 1);
    const slot = pickOne(mine, r);
    if (!slot?.pick) {
      stuck.add(w);
      continue;
    }
    const cur = slot.pick;
    let best: PoolItem | null = null;
    let bestDev = worstDev;
    for (let k = 0; k < 12; k++) {
      const c = pickOne(slot.cands, r);
      if (!c || used.has(c.id) || c.s !== w) continue;
      slot.pick = c;
      const v = dev(subjectStats(slots, fixed, w), tgt);
      if (v < bestDev - 1e-12) {
        bestDev = v;
        best = c;
      }
    }
    slot.pick = cur;
    if (best) {
      used.delete(cur.id);
      used.add(best.id);
      slot.pick = best;
      fails.set(w, 0);
    } else {
      // No better swap in many tries: leave this subject and keep improving the others.
      const k = (fails.get(w) ?? 0) + 1;
      fails.set(w, k);
      if (k >= 60) stuck.add(w);
    }
  }
  return slots;
}

/**
 * Rising difficulty with the subjects interleaved: the multiple-choice items by D (ties in random
 * order), then the AIME items by D, as on the contests. A run of one subject is broken by swapping in
 * the next item of another subject when it is within 0.35 D.
 */
export function orderForm(items: readonly FormItem[], r: () => number): FormItem[] {
  const keyed = items.map((it) => ({ it, k: r() }));
  const sortBy = (a: (typeof keyed)[number], b: (typeof keyed)[number]) => a.it.d - b.it.d || a.k - b.k;
  const mc = keyed
    .filter((x) => x.it.f === 'mc5')
    .sort(sortBy)
    .map((x) => x.it);
  const aime = keyed
    .filter((x) => x.it.f !== 'mc5')
    .sort(sortBy)
    .map((x) => x.it);
  for (let i = 1; i < mc.length; i++) {
    const prev = mc[i - 1] as FormItem;
    if ((mc[i] as FormItem).s !== prev.s) continue;
    for (let j = i + 1; j < mc.length; j++) {
      const c = mc[j] as FormItem;
      if (c.d - (mc[i] as FormItem).d > 0.35) break;
      if (c.s !== prev.s) {
        mc.splice(j, 1);
        mc.splice(i, 0, c);
        break;
      }
    }
  }
  return [...mc, ...aime];
}

export interface AssembleOptions {
  seed: number;
  /** Problem ids this device has seen: attempted anywhere, or on an earlier diagnostic. */
  exclude?: ReadonlySet<string>;
}

/** The baseline form (blueprint above, subject parity enforced). */
export function assembleBaseline(pool: readonly PoolItem[], opts: AssembleOptions): Form {
  const r = rng(opts.seed);
  const C = new Candidates(pool, opts.exclude ?? new Set());
  const used = new Set<string>();
  const slots = fillSlots(slotsOf(BASELINE_BLUEPRINT, BASELINE_FLEX), C, used, r, BASELINE_PARITY);
  const items = slots.filter((x) => x.pick).map((x) => toFormItem(x.pick as PoolItem, 'core'));
  return { kind: 'baseline', seed: opts.seed, flex: BASELINE_FLEX, items: orderForm(items, r) };
}

/** Parity check of a form's core: per subject mean and spread of D. */
export function subjectProfile(
  items: readonly Pick<FormItem, 's' | 'd'>[],
): Record<Subject, { n: number; mean: number; sd: number }> {
  return Object.fromEntries(
    SUBJECTS.map((s) => {
      const ds = items.filter((x) => x.s === s).map((x) => x.d);
      return [s, { n: ds.length, ...meanSd(ds) }];
    }),
  ) as Record<Subject, { n: number; mean: number; sd: number }>;
}

/* ------------------------------------------------------------------------------ retests --- */

/** What a retest needs from an earlier diagnostic. */
export interface PastItem {
  id: string;
  s: Subject;
  d: number;
  f: Format;
  topicMask: number;
  /** Right, wrong, or skipped ("I don't know" or blank). */
  outcome: 'right' | 'wrong' | 'skip';
}

export interface PastDiagnostic {
  submitted_at: number;
  items: PastItem[];
  rating: number;
  /** Subject estimates (D), to aim the fill-in at the weakest subject. */
  subjects?: Partial<Record<Subject, number>>;
}

/** The retest core: every subject one Easy, Medium, Hard and AIME problem (16 items). */
export const RETEST_BLUEPRINT: Blueprint = Object.fromEntries(
  SUBJECTS.map((s) => [s, { E: 1, M: 1, H: 1, A: 1 }]),
) as Blueprint;

function sharesTopic(a: number, b: number): boolean {
  return (a & b) !== 0;
}

/**
 * P(right) for a past item at that test's rating: lib/diag-score's model (k 1.45, the five-choice
 * floor 0.2), repeated here so the form code stays independent of the scoring module.
 */
function pastP(rating: number, it: Pick<PastItem, 'd' | 'f'>): number {
  const c = it.f === 'mc5' ? 0.2 : 0;
  return c + (1 - c) / (1 + Math.exp(-1.45 * (rating - it.d)));
}

/**
 * Past misses and skips, each problem once (its newest diagnostic), most surprising first: the misses
 * the student was likeliest to get right at that test's rating. An easy miss says more about a gap than
 * a missed AIME #12.
 */
export function pastMistakes(history: readonly PastDiagnostic[]): PastItem[] {
  const out: { it: PastItem; p: number; age: number }[] = [];
  const seen = new Set<string>();
  const newest = [...history].sort((a, b) => b.submitted_at - a.submitted_at);
  newest.forEach((h, age) => {
    for (const it of h.items) {
      if (it.outcome === 'right' || seen.has(it.id)) continue;
      seen.add(it.id);
      out.push({ it, p: pastP(h.rating, it), age });
    }
  });
  return out
    .sort((a, b) => b.p - a.p || a.age - b.age)
    .slice(0, 40)
    .map((x) => x.it);
}

/** Where a targeted item for a miss is aimed: the miss's D, kept between rating − 0.5 and rating + 1. */
export function targetD(d: number, rating: number): number {
  return Math.min(rating + 1, Math.max(rating - 0.5, d));
}

/**
 * The targeted block: new problems like the ones missed or skipped before. Round-robin over the
 * subjects, lowest estimate first; within a subject the most surprising miss first. Each time it takes
 * an unseen problem of the same subject, sharing a tagged topic when one is tagged, near the miss's
 * difficulty kept within reach (targetD: a missed AIME #12 for a 2.0 student becomes a problem near
 * 3.0), within 0.3 D (widened to 0.6 and 1.0). An AIME miss aimed below the AIME band, or past the
 * AIME cap, is matched with a multiple-choice problem. With fewer mistakes than slots, the rest come
 * from the two lowest subjects just above the last rating; with none, every subject in turn.
 */
function targetedBlock(
  history: readonly PastDiagnostic[],
  C: Candidates,
  used: Set<string>,
  r: () => number,
  n = TARGET_N,
): FormItem[] {
  const out: FormItem[] = [];
  const mistakes = pastMistakes(history);
  const last = [...history].sort((a, b) => b.submitted_at - a.submitted_at)[0];
  const rating = last?.rating ?? 2;
  const est = last?.subjects ?? {};
  const order = [...SUBJECTS].sort((a, b) => (est[a] ?? rating) - (est[b] ?? rating));
  let aime = 0;
  const take = (it: PoolItem) => {
    used.add(it.id);
    if (it.f === 'int_0_999') aime++;
    out.push(toFormItem(it, 'target'));
  };
  const pickFor = (m: PastItem): PoolItem | undefined => {
    const t = targetD(m.d, rating);
    const f: Format = m.f === 'int_0_999' && aime < TARGET_AIME_MAX && t >= BANDS.A.lo ? 'int_0_999' : 'mc5';
    const all = C.of(m.s, f).filter((c) => !used.has(c.id));
    for (const w of [0.3, 0.6, 1.0]) {
      const near = all.filter((c) => Math.abs(c.d - t) <= w);
      const topical = m.topicMask ? near.filter((c) => sharesTopic(c.topicMask, m.topicMask)) : [];
      const pick = pickOne(topical.length > 0 ? topical : near, r);
      if (pick) return pick;
    }
    return undefined;
  };
  const queues = order.map((s) => mistakes.filter((m) => m.s === s));
  const next = order.map(() => 0);
  let progress = true;
  while (out.length < n && progress && mistakes.length > 0) {
    progress = false;
    for (let k = 0; k < order.length && out.length < n; k++) {
      const q = queues[k] as PastItem[];
      for (let tries = 0; tries < q.length; tries++) {
        const m = q[(next[k] as number) % q.length] as PastItem;
        next[k] = (next[k] as number) + 1;
        const pick = pickFor(m);
        if (pick) {
          take(pick);
          progress = true;
          break;
        }
      }
    }
  }
  if (out.length < n) {
    // Weakest subjects first; with no mistakes at all, every subject in turn.
    const focus = mistakes.length > 0 ? order.slice(0, 2) : order;
    let i = 0;
    let misses = 0;
    while (out.length < n && misses < focus.length * 3) {
      const s = focus[i % focus.length] as Subject;
      i++;
      const target = Math.min(4.4, rating + 0.3);
      const all = C.of(s, 'mc5').filter((c) => !used.has(c.id));
      let pick: PoolItem | undefined;
      for (const w of [0.3, 0.6, 1.0, 2.0]) {
        pick = pickOne(
          all.filter((c) => Math.abs(c.d - target) <= w),
          r,
        );
        if (pick) break;
      }
      if (pick) take(pick);
      else misses++;
    }
  }
  return out;
}

/**
 * A retest: the targeted block, then the core (every subject Easy / Medium / Hard / AIME), with the
 * parity search run over the whole form so the subjects' difficulty profiles match (the targeted block
 * counts but is never swapped), topped up from any subject if the pool ran short. All items are new to
 * this device. `index` is the number of diagnostics taken before (≥ 1).
 */
export function assembleRetest(
  pool: readonly PoolItem[],
  history: readonly PastDiagnostic[],
  opts: AssembleOptions & { index?: number },
): Form {
  const r = rng(opts.seed);
  const excl = new Set(opts.exclude ?? []);
  for (const h of history) for (const it of h.items) excl.add(it.id);
  const C = new Candidates(pool, excl);
  const used = new Set<string>();
  const target = targetedBlock(history, C, used, r);
  const slots = fillSlots(slotsOf(RETEST_BLUEPRINT, null), C, used, r, RETEST_PARITY, target);
  const core = slots.filter((x) => x.pick).map((x) => toFormItem(x.pick as PoolItem, 'core'));
  const items = [...target, ...core];
  // Top up to 25 (a short targeted block): Medium items, subjects in turn.
  let k = 0;
  while (items.length < FORM_N && k < 40) {
    const s = SUBJECTS[k % SUBJECTS.length] as Subject;
    k++;
    const c = pickOne(
      C.forBand(s, 'M', 1, used).filter((x) => !used.has(x.id)),
      r,
    );
    if (c) {
      used.add(c.id);
      items.push(toFormItem(c, 'core'));
    }
  }
  return { kind: 'retest', seed: opts.seed, flex: null, items: orderForm(items.slice(0, FORM_N), r) };
}
