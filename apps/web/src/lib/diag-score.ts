// Diagnostic scoring (docs/m2/diagnostic.md "Scoring"). Pure and dependency-light; unit-tested in
// apps/web/test/diagnostic.test.ts. Every diagnostic and retest is scored by this one model, so ratings
// sit on one scale (Lemma's D scale, the scale every problem's difficulty is shown on).
//
// Model: a Rasch (1PL) curve with a guessing floor (3PL with a = k, c fixed per student):
//     P(correct | θ) = c + (1 − c) · σ(k · (θ − d))
// θ and d are both in D units. c = 0 for AIME short answers. For five-choice AMC items c is set from the
// student's own answers (guessFloor): 0.2 for someone who answers everything, falling toward 0 the more
// often they choose "I don't know", so an honest skip is not rated below a guess.
// Rating: EAP (posterior mean) on a grid, under a weak normal prior; the likely range is ±1 posterior SD,
// and the 90% range comes from the posterior quantiles.
// Subjects: the same EAP on that subject's items only, with the prior centred on the overall rating
// (a computable stand-in for Haberman's augmented subscores), so thin evidence shrinks toward overall.
import { SUBJECTS, type Subject } from './diagnostic';

export const MODEL = {
  /**
   * Logits per D point. Lemma's scale v1 maps logits b to D by D = 2.35 + 0.55·b (1/0.55 = 1.82 logits
   * per D). Item difficulties are still rough position-based guesses (prior SD ≈ 1.3 logits), which
   * flattens the effective curve by about 0.8, so k = 1.45. (The research report's k ≈ 0.7 assumed a
   * 1–10 community scale on which the AMC spans 6+ points; on D the whole AMC 8–12 range spans about 4,
   * and k = 0.7 would give a student at AMC 10 #12 level only a 66% chance on AMC 10 #1.)
   */
  k: 1.45,
  /** D at logit 0 on scale v1 (documentation only: the centre cancels in θ − d). */
  center: 2.35,
  /** Weak prior on ability: centred near AMC 10 #13, SD 1.25 D (about 1.8 logits). */
  priorMean: 2.0,
  priorSd: 1.25,
  /** The guessing floor of a five-choice item for a student who answers everything (1 in 5). */
  guessMc: 0.2,
  guessAime: 0,
  /**
   * Subject prior SD around the overall rating: 0.7 D ≈ 1 logit. A tighter prior (the report's 0.5–0.7
   * logits) shrinks a 5–7 item subject so hard that a 1 D gap is almost never seen (simulated: 5%).
   */
  subjectPriorSd: 0.7,
  /** −3 keeps the all-wrong posterior (mean −0.35, 5th percentile −1.3) from being cut off. */
  grid: { min: -3, max: 9.5, step: 0.02 },
} as const;

/** Points by band: Easy 1, Medium 2, Hard 3, AIME 4 (lib/diagnostic BANDS). */

export interface Resp {
  d: number;
  f: 'mc5' | 'int_0_999';
  correct: boolean;
}

export interface Estimate {
  mean: number;
  sd: number;
  /** ±1 SD (the "likely range"). */
  lo: number;
  hi: number;
  /** 5th and 95th percentiles. */
  lo90: number;
  hi90: number;
}

const GRID: number[] = (() => {
  const out: number[] = [];
  const { min, max, step } = MODEL.grid;
  for (let i = 0; min + i * step <= max + 1e-9; i++) out.push(min + i * step);
  return out;
})();

const sigma = (x: number) => 1 / (1 + Math.exp(-x));

/** P(right): `c` is the five-choice guessing floor (default 0.2); AIME items have none. */
export function pCorrect(theta: number, d: number, f: Resp['f'], c: number = MODEL.guessMc): number {
  const g = f === 'mc5' ? c : MODEL.guessAime;
  return g + (1 - g) * sigma(MODEL.k * (theta - d));
}

/** EAP estimate of θ (D units) from responses under a normal prior. */
export function eap(
  resps: readonly Resp[],
  prior: { mean: number; sd: number } = { mean: MODEL.priorMean, sd: MODEL.priorSd },
  c: number = MODEL.guessMc,
): Estimate {
  const logp = GRID.map((t) => {
    let lp = -0.5 * ((t - prior.mean) / prior.sd) ** 2;
    for (const r of resps) {
      const p = pCorrect(t, r.d, r.f, c);
      lp += Math.log(r.correct ? p : 1 - p);
    }
    return lp;
  });
  const top = Math.max(...logp);
  const w = logp.map((l) => Math.exp(l - top));
  const z = w.reduce((a, b) => a + b, 0);
  let mean = 0;
  for (let i = 0; i < GRID.length; i++) mean += (GRID[i] as number) * (w[i] as number);
  mean /= z;
  let v = 0;
  for (let i = 0; i < GRID.length; i++) v += ((GRID[i] as number) - mean) ** 2 * (w[i] as number);
  const sd = Math.sqrt(v / z);
  const q = (p: number) => {
    let acc = 0;
    for (let i = 0; i < GRID.length; i++) {
      acc += (w[i] as number) / z;
      if (acc >= p) return GRID[i] as number;
    }
    return GRID[GRID.length - 1] as number;
  };
  return { mean, sd, lo: mean - sd, hi: mean + sd, lo90: q(0.05), hi90: q(0.95) };
}

/** A rating for display: clamped to the 0–10 scale, one decimal (the raw value stays internal). */
export function fmtRating(x: number): string {
  return (Math.round(Math.min(10, Math.max(0, x)) * 10) / 10).toFixed(1);
}

/* ------------------------------------------------------------------------- the result --- */

export type Outcome = 'right' | 'wrong' | 'skip';

export interface ScoredItem {
  s: Subject;
  d: number;
  f: Resp['f'];
  points: number;
  outcome: Outcome;
  block?: 'core' | 'target';
  topicMask?: number;
}

/**
 * The five-choice guessing floor for this response pattern: 0.2 × the estimated share of the MC
 * problems the student didn't know that they answered anyway. A guesser's unknowns come out about 80%
 * wrong and 20% lucky, so the answered unknowns number about wrong / 0.8; skips ("I don't know" and
 * blanks) are unknowns not answered. Someone who never skips keeps 0.2; someone who always says "I don't
 * know" gets 0, so their right answers are not discounted as possible lucky guesses.
 */
export function guessFloor(items: readonly Pick<ScoredItem, 'f' | 'outcome'>[]): number {
  const mc = items.filter((x) => x.f === 'mc5');
  const wrong = mc.filter((x) => x.outcome === 'wrong').length;
  const skip = mc.filter((x) => x.outcome === 'skip').length;
  if (wrong + skip === 0) return MODEL.guessMc;
  const answered = wrong / (1 - MODEL.guessMc);
  return MODEL.guessMc * Math.min(1, answered / (answered + skip));
}

/** A subject verdict: only a clear weakness or strength is named; otherwise none. */
export type SubjectLabel = 'strength' | 'weakness' | 'none';

export const LABEL_TEXT: Record<SubjectLabel, string> = {
  strength: 'Strength',
  weakness: 'Likely weakness',
  none: '',
};

export interface SubjectResult {
  s: Subject;
  est: Estimate;
  right: number;
  n: number;
  skipped: number;
  points: number;
  max: number;
  label: SubjectLabel;
}

/** Person fit: does the pattern follow the model (easy right, hard wrong)? */
export interface PersonFit {
  /** Standardized log-likelihood (lz): near 0 for a typical pattern, very negative for an odd one. */
  lz: number;
  /** Misses on problems the student was more likely than not to get right (P ≥ EASY_P). */
  easyMisses: number;
  /** Right answers on problems they'd solve (without guessing) at most 25% of the time. */
  hardRights: number;
  /** lz < −2 with at least two easy misses and one hard right (about 1% of typical patterns). */
  flag: boolean;
}

/**
 * "Easy" for the person-fit counts: P(right) ≥ 0.5 at the rating. (The review proposed 0.75, but below
 * a rating of about 1.3 no problem on a baseline reaches 75%, so the flag could never fire for the
 * low-rated, inconsistent patterns it is for; 0.5 keeps the false-flag rate about 1%, simulated.)
 */
export const EASY_P = 0.5;

export interface DiagScore {
  rating: Estimate;
  /** The five-choice guessing floor used for this test (guessFloor). */
  c: number;
  points: number;
  max: number;
  right: number;
  wrong: number;
  skipped: number;
  n: number;
  subjects: Record<Subject, SubjectResult>;
  /** Retests: the block aimed at past mistakes, reported on its own against what the rating predicts. */
  targeted: { right: number; n: number; expected: number } | null;
  fit: PersonFit;
}

/** Smallest subject-vs-overall gap (D) that can be called a strength or weakness. */
export const MIN_GAP = 0.25;
/** "Lowest this time" needs this lead (D) over the next lowest subject. */
export const LOWEST_LEAD = 0.15;

/**
 * The subject verdict. The subject's likely range is ±1 posterior SD (its estimate is already shrunk
 * toward the overall rating). "Likely weakness" / "Strength" only when that whole range sits below /
 * above the overall rating and the gap is at least MIN_GAP; otherwise no verdict. Simulated on real
 * baseline forms (docs/m2/diagnostic.md): with no real gap a subject is called weak about 3% of the
 * time; a subject truly 1 D weaker is called weak about 1 time in 5. ("On par" was dropped: a 5–7 item
 * subject's SD stays near 0.56 on one form, so a claim of "no gap" never had the evidence.)
 */
export function subjectLabel(subject: Estimate, overall: Estimate): SubjectLabel {
  const diff = subject.mean - overall.mean;
  if (subject.hi < overall.mean && diff <= -MIN_GAP) return 'weakness';
  if (subject.lo > overall.mean && diff >= MIN_GAP) return 'strength';
  return 'none';
}

/** lz person-fit at θ (Drasgow, Levine and Williams 1985), with the easy-miss and hard-right counts. */
export function personFit(resps: readonly Resp[], theta: number, c: number = MODEL.guessMc): PersonFit {
  let l0 = 0;
  let e = 0;
  let v = 0;
  let easyMisses = 0;
  let hardRights = 0;
  for (const r of resps) {
    const p = Math.min(1 - 1e-9, Math.max(1e-9, pCorrect(theta, r.d, r.f, c)));
    const lp = Math.log(p);
    const lq = Math.log(1 - p);
    l0 += r.correct ? lp : lq;
    e += p * lp + (1 - p) * lq;
    v += p * (1 - p) * (lp - lq) ** 2;
    if (!r.correct && p >= EASY_P) easyMisses++;
    if (r.correct && sigma(MODEL.k * (theta - r.d)) <= 0.25) hardRights++;
  }
  const lz = v > 0 ? (l0 - e) / Math.sqrt(v) : 0;
  return { lz, easyMisses, hardRights, flag: lz < -2 && easyMisses >= 2 && hardRights >= 1 };
}

export function scoreDiagnostic(items: readonly ScoredItem[]): DiagScore {
  const resp = (it: ScoredItem): Resp => ({ d: it.d, f: it.f, correct: it.outcome === 'right' });
  const c = guessFloor(items);
  const rating = eap(items.map(resp), undefined, c);
  const subjects = {} as Record<Subject, SubjectResult>;
  for (const s of SUBJECTS) {
    const mine = items.filter((it) => it.s === s);
    const est = eap(mine.map(resp), { mean: rating.mean, sd: MODEL.subjectPriorSd }, c);
    subjects[s] = {
      s,
      est,
      right: mine.filter((x) => x.outcome === 'right').length,
      n: mine.length,
      skipped: mine.filter((x) => x.outcome === 'skip').length,
      points: mine.filter((x) => x.outcome === 'right').reduce((a, x) => a + x.points, 0),
      max: mine.reduce((a, x) => a + x.points, 0),
      label: mine.length === 0 ? 'none' : subjectLabel(est, rating),
    };
  }
  const tgt = items.filter((x) => x.block === 'target');
  return {
    rating,
    c,
    points: items.filter((x) => x.outcome === 'right').reduce((a, x) => a + x.points, 0),
    max: items.reduce((a, x) => a + x.points, 0),
    right: items.filter((x) => x.outcome === 'right').length,
    wrong: items.filter((x) => x.outcome === 'wrong').length,
    skipped: items.filter((x) => x.outcome === 'skip').length,
    n: items.length,
    subjects,
    targeted:
      tgt.length > 0
        ? {
            right: tgt.filter((x) => x.outcome === 'right').length,
            n: tgt.length,
            expected: tgt.reduce((a, x) => a + pCorrect(rating.mean, x.d, x.f, c), 0),
          }
        : null,
    fit: personFit(items.map(resp), rating.mean, c),
  };
}

/**
 * The subject that came out lowest, when it is lower than the next one by at least LOWEST_LEAD and the
 * test is neither all right nor all wrong (then every subject sits at the same floor or ceiling).
 */
export function lowestThisTime(score: DiagScore): Subject | null {
  if (score.right === 0 || score.right === score.n) return null;
  const all = SUBJECTS.map((s) => score.subjects[s])
    .filter((x) => x.n > 0)
    .sort((a, b) => a.est.mean - b.est.mean);
  const [a, b] = all;
  if (!a || !b || b.est.mean - a.est.mean < LOWEST_LEAD) return null;
  return a.s;
}

/**
 * Weakest subjects for "What to work on": every "Likely weakness", weakest first; when none is clear,
 * the lowest subject if it leads (lowestThisTime), marked soft; otherwise none.
 */
export function weakest(score: DiagScore): { subjects: Subject[]; soft: boolean } {
  const all = SUBJECTS.map((s) => score.subjects[s]).filter((x) => x.n > 0);
  const weak = all.filter((x) => x.label === 'weakness').sort((a, b) => a.est.mean - b.est.mean);
  if (weak.length > 0) return { subjects: weak.map((x) => x.s), soft: false };
  const low = lowestThisTime(score);
  return { subjects: low ? [low] : [], soft: true };
}

/* ------------------------------------------------------------------------------- change --- */

export type ChangeKind = 'up' | 'down' | 'margin';

/** z for the change rule: one-sided 95% ("did I improve?"), 1.65 standard errors. */
export const CHANGE_Z = 1.65;

/**
 * A change between two diagnostics is called real only when it is more than 1.65 standard errors of the
 * difference, 1.65·√(SD₁² + SD₂²) (about 1.0 D for two baselines); otherwise it is "within the margin".
 * Simulated: a false "clear gain" 3% of the time with no change, a true 1 D gain found 40% of the time.
 */
export function change(
  before: Pick<Estimate, 'mean' | 'sd'>,
  after: Pick<Estimate, 'mean' | 'sd'>,
): {
  kind: ChangeKind;
  delta: number;
  margin: number;
} {
  const delta = after.mean - before.mean;
  const margin = CHANGE_Z * Math.sqrt(before.sd ** 2 + after.sd ** 2);
  return { kind: delta > margin ? 'up' : delta < -margin ? 'down' : 'margin', delta, margin };
}

/** Retests sooner than this after the previous one carry the familiarity note. */
export const FAMILIARITY_DAYS = 21;

/* --------------------------------------------------------------------------- milestones --- */

export interface EquivTable {
  contest: string;
  n: number[];
  d: number[];
}

const LABEL: Record<string, string> = { amc8: 'AMC 8', amc10: 'AMC 10', amc12: 'AMC 12', aime: 'AIME' };
/** Contest order on the ladder: a next milestone is never on a lower contest than the level. */
const RANK: Record<string, number> = { amc8: 0, amc10: 1, amc12: 2, aime: 3 };

/** D at a position by linear interpolation on a contest's equivalents table. */
export function dAt(table: EquivTable, pos: number): number | null {
  const { n, d } = table;
  if (n.length === 0) return null;
  if (pos <= (n[0] as number)) return d[0] as number;
  for (let i = 1; i < n.length; i++) {
    const nb = n[i] as number;
    if (pos <= nb) {
      const na = n[i - 1] as number;
      const a = d[i - 1] as number;
      const b = d[i] as number;
      return a + ((pos - na) / (nb - na)) * (b - a);
    }
  }
  return d[d.length - 1] as number;
}

/** Position for a D on a table (rounded), or null outside it. */
export function posAt(table: EquivTable, x: number): number | null {
  const { n, d } = table;
  if (n.length === 0 || x < (d[0] as number) || x > (d[d.length - 1] as number)) return null;
  for (let i = 1; i < d.length; i++) {
    const a = d[i - 1] as number;
    const b = d[i] as number;
    if (x <= b) {
      const na = n[i - 1] as number;
      const nb = n[i] as number;
      return Math.round(b === a ? (na + nb) / 2 : na + ((x - a) / (b - a)) * (nb - na));
    }
  }
  return n[n.length - 1] as number;
}

/** The milestone ladder, easiest first (contest, problem number). */
export const LADDER: [string, number][] = [
  ['amc8', 10],
  ['amc8', 20],
  ['amc10', 5],
  ['amc10', 10],
  ['amc10', 15],
  ['amc10', 20],
  ['amc10', 25],
  ['amc12', 25],
  ['aime', 5],
  ['aime', 10],
  ['aime', 15],
];

/** The contest position for a rating, and which contest's table it was read from. */
function levelAt(theta: number, tables: readonly EquivTable[]): { level: string; contest: string } {
  const t = (c: string) => tables.find((x) => x.contest === c);
  const amc8 = t('amc8');
  const amc10 = t('amc10');
  const amc12 = t('amc12');
  const aime = t('aime');
  const at = (tab: EquivTable | undefined) => (tab ? posAt(tab, theta) : null);
  if (amc10 && theta < (amc10.d[0] as number)) {
    const p = at(amc8);
    return { level: p !== null ? `AMC 8 #${p}` : 'below AMC 8 #1', contest: 'amc8' };
  }
  const p10 = at(amc10);
  if (p10 !== null) return { level: `AMC 10 #${p10}`, contest: 'amc10' };
  const p12 = at(amc12);
  if (p12 !== null) return { level: `AMC 12 #${p12}`, contest: 'amc12' };
  const pa = at(aime);
  if (pa !== null) return { level: `AIME #${pa}`, contest: 'aime' };
  if (aime && theta > (aime.d[aime.d.length - 1] as number))
    return { level: 'beyond AIME #15', contest: 'aime' };
  const p8 = at(amc8);
  return p8 !== null
    ? { level: `AMC 8 #${p8}`, contest: 'amc8' }
    : { level: 'below AMC 8 #1', contest: 'amc8' };
}

/**
 * "You're solving at about AMC 10 #12 level" (the position where a student at this rating solves
 * about half the problems, a bit more on multiple choice) and the next rung of the ladder above it,
 * never on a lower contest than the level itself.
 */
export function milestone(
  theta: number,
  tables: readonly EquivTable[],
): { level: string; next: string | null; nextD: number | null } {
  const { level, contest } = levelAt(theta, tables);
  const rank = RANK[contest] ?? 0;
  for (const [c, n] of LADDER) {
    if ((RANK[c] ?? 0) < rank) continue;
    const tab = tables.find((x) => x.contest === c);
    if (!tab) continue;
    const d = dAt(tab, n);
    if (d !== null && d > theta + 0.05) return { level, next: `${LABEL[c] ?? c} #${n}`, nextD: d };
  }
  return { level, next: null, nextD: null };
}

/** Both ends of the likely range as contest positions, with the same rules as the level. */
export function milestoneRange(
  lo: number,
  hi: number,
  tables: readonly EquivTable[],
): { lo: string; hi: string } {
  return { lo: levelAt(lo, tables).level, hi: levelAt(hi, tables).level };
}
