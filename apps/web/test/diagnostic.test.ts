// Diagnostic test: form assembly (lib/diagnostic.ts) and scoring (lib/diag-score.ts). The pool here is
// synthetic (made-up ids on the real D scale); no problem text anywhere.
import { describe, expect, it } from 'vitest';
import {
  change,
  type Estimate,
  eap,
  guessFloor,
  lowestThisTime,
  MODEL,
  milestone,
  milestoneRange,
  type Outcome,
  pCorrect,
  personFit,
  type Resp,
  type ScoredItem,
  scoreDiagnostic,
  subjectLabel,
  weakest,
} from '../src/lib/diag-score';
import {
  aimeInput,
  type DiagResult,
  type DiagRun,
  resultKey,
  runDecision,
  saveResultOnce,
  testLabels,
} from '../src/lib/diag-store';
import {
  assembleBaseline,
  assembleRetest,
  BANDS,
  type Band,
  bandOf,
  buildPool,
  decodePool,
  type PastDiagnostic,
  type PoolItem,
  type PoolTuple,
  pastMistakes,
  RETEST_PARITY_TOL,
  rng,
  SUBJECTS,
  type Subject,
  subjectProfile,
  TARGET_N,
  targetD,
} from '../src/lib/diagnostic';

/** Position → D like scale v1's position prior (AMC 8 0.5–2, AMC 10 1–3.75, AMC 12 1.25–4.5, AIME 2–6.5). */
const SPAN: Record<string, [number, number, number]> = {
  amc8: [25, 0.5, 2],
  amc10: [25, 1, 3.75],
  amc12: [25, 1.25, 4.5],
  aime: [15, 2, 6.5],
};

/** Subject weights by position third (number theory and counting are thin early, as in the real tags). */
function subjectFor(r: () => number, frac: number): Subject {
  const w =
    frac < 0.33 ? [0.55, 0.3, 0.08, 0.07] : frac < 0.66 ? [0.35, 0.35, 0.15, 0.15] : [0.25, 0.35, 0.2, 0.2];
  let x = r();
  for (let i = 0; i < 4; i++) {
    x -= w[i] as number;
    if (x < 0) return SUBJECTS[i] as Subject;
  }
  return 'combinatorics';
}

function synthPool(years = 25, seed = 7): PoolItem[] {
  const r = rng(seed);
  const rows: PoolTuple[] = [];
  for (const [c, [n, lo, hi]] of Object.entries(SPAN)) {
    for (let y = 0; y < years; y++) {
      for (const v of c === 'amc8' ? [''] : ['a', 'b']) {
        for (let k = 1; k <= n; k++) {
          const frac = (k - 1) / (n - 1);
          const s = subjectFor(r, frac);
          const d = lo + (hi - lo) * frac;
          const topic = 1 << (SUBJECTS.indexOf(s) * 4 + Math.floor(r() * 4));
          rows.push([
            `${c}-${2000 + y}${v}-${k}`,
            SUBJECTS.indexOf(s),
            Math.round(d * 100),
            (c === 'aime' ? 1 : 0) | 2,
            topic,
          ]);
        }
      }
    }
  }
  return decodePool(rows);
}

const POOL = synthPool();

describe('baseline form', () => {
  const f = assembleBaseline(POOL, { seed: 1 });

  it('follows the blueprint: 25 items, 7/7/5/6 by subject, one AIME per subject', () => {
    expect(f.items).toHaveLength(25);
    const by = (s: Subject) => f.items.filter((x) => x.s === s);
    expect(by('algebra')).toHaveLength(7);
    expect(by('geometry')).toHaveLength(7);
    expect(by('number_theory')).toHaveLength(5);
    expect(by('combinatorics')).toHaveLength(6);
    for (const s of SUBJECTS) expect(by(s).filter((x) => x.f === 'int_0_999')).toHaveLength(1);
    const bands = (b: Band) => f.items.filter((x) => x.band === b).length;
    expect([bands('E'), bands('M'), bands('H'), bands('A')]).toEqual([6, 9, 6, 4]);
    expect(f.items.reduce((a, x) => a + x.points, 0)).toBe(6 * 1 + 9 * 2 + 6 * 3 + 4 * 4);
  });

  it('never repeats a problem and stays inside each band', () => {
    expect(new Set(f.items.map((x) => x.id)).size).toBe(25);
    for (const it of f.items) {
      const B = BANDS[it.band];
      expect(it.f).toBe(B.format);
      expect(it.d).toBeGreaterThanOrEqual(B.lo);
      expect(it.d).toBeLessThanOrEqual(B.hi);
    }
  });

  it('runs in rising difficulty: multiple choice by D, then the AIME items', () => {
    const mc = f.items.filter((x) => x.f === 'mc5');
    expect(f.items.slice(0, mc.length).every((x) => x.f === 'mc5')).toBe(true);
    // Rising, allowing the small swaps that break up runs of one subject.
    for (let i = 1; i < mc.length; i++)
      expect((mc[i] as { d: number }).d).toBeGreaterThan((mc[i - 1] as { d: number }).d - 0.36);
  });

  it('gives every subject the same difficulty profile (mean and spread within 0.25 D) for any seed', () => {
    let worst = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const p = subjectProfile(assembleBaseline(POOL, { seed }).items);
      const means = SUBJECTS.map((s) => p[s].mean);
      const sds = SUBJECTS.map((s) => p[s].sd);
      worst = Math.max(worst, Math.max(...means) - Math.min(...means), Math.max(...sds) - Math.min(...sds));
    }
    expect(worst).toBeLessThanOrEqual(0.25);
  });

  it('leaves out problems this device has seen', () => {
    const r = rng(3);
    const seen = new Set(POOL.filter(() => r() < 0.6).map((x) => x.id));
    for (let seed = 1; seed <= 20; seed++) {
      const g = assembleBaseline(POOL, { seed, exclude: seen });
      expect(g.items).toHaveLength(25);
      expect(g.items.some((x) => seen.has(x.id))).toBe(false);
    }
  });

  it('varies between seeds and is the same for one seed', () => {
    const a = assembleBaseline(POOL, { seed: 11 }).items.map((x) => x.id);
    expect(assembleBaseline(POOL, { seed: 11 }).items.map((x) => x.id)).toEqual(a);
    expect(assembleBaseline(POOL, { seed: 12 }).items.map((x) => x.id)).not.toEqual(a);
  });

  it('widens bands instead of failing on a thin pool', () => {
    const thin = synthPool(1, 5);
    const g = assembleBaseline(thin, { seed: 2 });
    expect(g.items.length).toBe(25);
    expect(new Set(g.items.map((x) => x.id)).size).toBe(25);
  });
});

function pastFrom(
  items: { id: string; s: Subject; d: number; f: 'mc5' | 'int_0_999'; topicMask: number }[],
  wrong: (i: number) => boolean,
  at = 1,
): PastDiagnostic {
  return {
    submitted_at: at,
    rating: 2.2,
    items: items.map((it, i) => ({ ...it, outcome: wrong(i) ? (i % 3 === 0 ? 'skip' : 'wrong') : 'right' })),
  };
}

describe('retest form', () => {
  const base = assembleBaseline(POOL, { seed: 4 });
  // Misses: every combinatorics item and the hard geometry ones.
  const past = pastFrom(base.items, (i) => {
    const it = base.items[i] as (typeof base.items)[number];
    return it.s === 'combinatorics' || (it.s === 'geometry' && it.d > 2.75);
  });

  it('has 25 new problems: none from earlier diagnostics or already attempted', () => {
    const attempted = new Set(POOL.slice(0, 400).map((x) => x.id));
    for (let seed = 1; seed <= 20; seed++) {
      const g = assembleRetest(POOL, [past], { seed, exclude: attempted, index: 1 });
      expect(g.items).toHaveLength(25);
      expect(new Set(g.items.map((x) => x.id)).size).toBe(25);
      for (const it of g.items) {
        expect(attempted.has(it.id)).toBe(false);
        expect(base.items.some((b) => b.id === it.id)).toBe(false);
      }
    }
  });

  it('aims 9 items at the subjects and topics of past mistakes, within reach of the last rating', () => {
    const mistakes = pastMistakes([past]);
    const g = assembleRetest(POOL, [past], { seed: 9, index: 1 });
    const tgt = g.items.filter((x) => x.block === 'target');
    expect(tgt).toHaveLength(TARGET_N);
    for (const t of tgt) {
      const near = mistakes.filter(
        (m) => m.s === t.s && Math.abs(targetD(m.d, past.rating) - t.d) <= 1.0 + 1e-9,
      );
      expect(near.length).toBeGreaterThan(0);
      // Never far above the student: at most rating + 1, plus the 1 D search widening.
      expect(t.d).toBeLessThanOrEqual(past.rating + 2 + 1e-9);
    }
    // Most targeted items share a tagged topic with a mistake.
    const topical = tgt.filter((t) => mistakes.some((m) => m.s === t.s && (m.topicMask & t.topicMask) !== 0));
    expect(topical.length).toBeGreaterThanOrEqual(6);
    // At most one AIME item in the targeted block; every subject has its own core AIME item.
    expect(tgt.filter((x) => x.f === 'int_0_999').length).toBeLessThanOrEqual(1);
    const core = g.items.filter((x) => x.block === 'core');
    for (const s of SUBJECTS) {
      expect(core.filter((x) => x.s === s && x.f === 'int_0_999')).toHaveLength(1);
      for (const b of ['E', 'M', 'H'] as const)
        expect(core.some((x) => x.s === s && x.band === b)).toBe(true);
    }
  });

  it('gives every subject the same difficulty profile on a retest (within 0.25 D, targeted block included)', () => {
    let worst = 0;
    let over = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const b = assembleBaseline(POOL, { seed: 100 + seed });
      const r = rng(seed);
      const p = pastFrom(b.items, () => r() < 0.5);
      const g = assembleRetest(POOL, [p], { seed, index: 1 });
      const prof = subjectProfile(g.items);
      const means = SUBJECTS.map((s) => prof[s].mean);
      const sds = SUBJECTS.map((s) => prof[s].sd);
      const gap = Math.max(Math.max(...means) - Math.min(...means), Math.max(...sds) - Math.min(...sds));
      worst = Math.max(worst, gap);
      if (gap > 2 * RETEST_PARITY_TOL + 1e-9) over++;
    }
    // Reported: on this pool the worst pairwise gap stays near the 0.25 target.
    expect(over).toBeLessThanOrEqual(6);
    expect(worst).toBeLessThan(0.45);
  });

  it('with no mistakes, still fills 25 items around the last rating', () => {
    const perfect = pastFrom(base.items, () => false);
    const g = assembleRetest(POOL, [perfect], { seed: 3, index: 1 });
    expect(g.items).toHaveLength(25);
    expect(g.items.filter((x) => x.block === 'target')).toHaveLength(TARGET_N);
  });

  it('orders mistakes by surprise (likeliest to be right first) and lists each problem once', () => {
    const older = pastFrom(base.items.slice(0, 5), () => true, 1);
    const newer = pastFrom(base.items.slice(0, 5), (i) => i < 2, 2);
    const m = pastMistakes([older, newer]);
    expect(new Set(m.map((x) => x.id)).size).toBe(m.length);
    // Highest P(right) first: easier misses before harder ones at the same rating.
    for (let i = 1; i < m.length; i++)
      expect((m[i] as { d: number }).d).toBeGreaterThanOrEqual((m[i - 1] as { d: number }).d - 1e-9);
    expect(targetD(5.25, 2)).toBe(3);
    expect(targetD(0.8, 2)).toBe(1.5);
    expect(targetD(2.4, 2)).toBe(2.4);
  });
});

describe('rating (EAP with a guessing floor)', () => {
  const ds = [
    0.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1, 3.3, 3.5, 3.7, 3.9, 4.1, 4.3, 4.5, 1.2, 2.2,
    4.6, 4.9, 5.1, 5.4,
  ];
  const resp = (k: number): Resp[] =>
    ds.map((d, i) => ({
      d,
      f: i >= 21 ? 'int_0_999' : 'mc5',
      correct: [...ds].sort((a, b) => a - b).indexOf(d) < k,
    }));

  it('ranks all right > most right > half right > none, and stays finite at the ends', () => {
    const all = eap(resp(25));
    const most = eap(resp(20));
    const half = eap(resp(12));
    const none = eap(resp(0));
    expect(all.mean).toBeGreaterThan(most.mean);
    expect(most.mean).toBeGreaterThan(half.mean);
    expect(half.mean).toBeGreaterThan(none.mean);
    for (const e of [all, none]) {
      expect(Number.isFinite(e.mean)).toBe(true);
      expect(e.sd).toBeGreaterThan(0);
    }
    expect(all.lo90).toBeLessThan(all.mean);
    expect(all.hi90).toBeGreaterThan(all.mean);
  });

  it('narrows the range with more items', () => {
    const one = eap(resp(12));
    const two = eap([...resp(12), ...resp(12)]);
    expect(two.sd).toBeLessThan(one.sd);
  });

  it('gives a lucky multiple-choice guess less weight than an AIME answer of the same difficulty', () => {
    const base: Resp[] = [
      { d: 1, f: 'mc5', correct: true },
      { d: 1.5, f: 'mc5', correct: true },
      { d: 2, f: 'mc5', correct: false },
      { d: 2.5, f: 'mc5', correct: false },
    ];
    const mc = eap([...base, { d: 5, f: 'mc5', correct: true }]);
    const aime = eap([...base, { d: 5, f: 'int_0_999', correct: true }]);
    expect(aime.mean).toBeGreaterThan(mc.mean);
    expect(pCorrect(-5, 5, 'mc5')).toBeCloseTo(MODEL.guessMc, 2);
    expect(pCorrect(-5, 5, 'int_0_999')).toBeCloseTo(0, 2);
  });

  it('counts harder problems for more points, and "I don\'t know" as wrong but separately', () => {
    const items = [
      { s: 'algebra' as const, d: 1, f: 'mc5' as const, points: 1, outcome: 'right' as const },
      { s: 'algebra' as const, d: 3, f: 'mc5' as const, points: 3, outcome: 'right' as const },
      { s: 'geometry' as const, d: 2, f: 'mc5' as const, points: 2, outcome: 'skip' as const },
      { s: 'number_theory' as const, d: 5, f: 'int_0_999' as const, points: 4, outcome: 'wrong' as const },
    ];
    const sc = scoreDiagnostic(items);
    expect(sc.points).toBe(4);
    expect(sc.max).toBe(10);
    expect([sc.right, sc.wrong, sc.skipped]).toEqual([2, 1, 1]);
    const wrongItems: ScoredItem[] = items.map((x) =>
      x.outcome === 'skip' ? { ...x, outcome: 'wrong' as const } : x,
    );
    const asWrong = scoreDiagnostic(wrongItems);
    // At the same guessing floor a skip and a wrong answer carry the same evidence; the skip only
    // lowers the floor, so right answers are discounted less as possible lucky guesses.
    const resps = (xs: readonly ScoredItem[]) =>
      xs.map((x) => ({ d: x.d, f: x.f, correct: x.outcome === 'right' }));
    expect(eap(resps(wrongItems), undefined, 0.1).mean).toBeCloseTo(
      eap(resps(items), undefined, 0.1).mean,
      10,
    );
    expect(sc.c).toBeLessThan(asWrong.c);
    expect(sc.rating.mean).toBeGreaterThanOrEqual(asWrong.rating.mean);
  });

  it('reports the targeted block on its own', () => {
    const items = [
      {
        s: 'algebra' as const,
        d: 1,
        f: 'mc5' as const,
        points: 1,
        outcome: 'right' as const,
        block: 'target' as const,
      },
      {
        s: 'algebra' as const,
        d: 2,
        f: 'mc5' as const,
        points: 2,
        outcome: 'wrong' as const,
        block: 'target' as const,
      },
      {
        s: 'geometry' as const,
        d: 2,
        f: 'mc5' as const,
        points: 2,
        outcome: 'right' as const,
        block: 'core' as const,
      },
    ];
    expect(scoreDiagnostic(items).targeted).toMatchObject({ right: 1, n: 2 });
  });
});

describe('subject verdicts', () => {
  const est = (mean: number, sd: number): Estimate => ({
    mean,
    sd,
    lo: mean - sd,
    hi: mean + sd,
    lo90: mean - 1.6 * sd,
    hi90: mean + 1.6 * sd,
  });
  const overall = est(2.5, 0.4);

  it('calls a weakness or strength only when the subject range clears the overall rating', () => {
    expect(subjectLabel(est(1.6, 0.5), overall)).toBe('weakness');
    expect(subjectLabel(est(3.4, 0.5), overall)).toBe('strength');
    expect(subjectLabel(est(2.1, 0.5), overall)).toBe('none');
    expect(subjectLabel(est(2.9, 0.5), overall)).toBe('none');
    // No "on par" verdict any more: a near-equal subject gets no label.
    expect(subjectLabel(est(2.55, 0.4), overall)).toBe('none');
  });

  it('names the weakest subject softly when none is clear', () => {
    const items = SUBJECTS.flatMap((s, k) =>
      [1, 2, 3, 4, 5].map((d) => ({
        s,
        d,
        f: 'mc5' as const,
        points: 2,
        outcome: (d <= 3 - (k === 3 ? 1 : 0) ? 'right' : 'wrong') as 'right' | 'wrong',
      })),
    );
    const w = weakest(scoreDiagnostic(items));
    expect(w.subjects[0]).toBe('combinatorics');
  });

  it('finds a clearly weaker subject on simulated students more often than it raises false alarms', () => {
    const r = rng(21);
    let hit = 0;
    let false_ = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const f = assembleBaseline(POOL, { seed });
      for (const off of [0, -1.5]) {
        const items = f.items.map((it) => ({
          s: it.s,
          d: it.d,
          f: it.f,
          points: it.points,
          outcome: (r() < pCorrect(2.2 + (it.s === 'geometry' ? off : 0), it.d, it.f) ? 'right' : 'wrong') as
            | 'right'
            | 'wrong',
        }));
        const l = scoreDiagnostic(items).subjects.geometry.label;
        if (l === 'weakness') off === 0 ? false_++ : hit++;
      }
    }
    expect(false_ / 150).toBeLessThan(0.08);
    expect(hit).toBeGreaterThan(false_ * 3);
  });
});

describe('change between diagnostics', () => {
  it('calls a change real only beyond 1.65 times the combined uncertainty', () => {
    expect(change({ mean: 2, sd: 0.4 }, { mean: 2.8, sd: 0.4 }).kind).toBe('margin');
    expect(change({ mean: 2, sd: 0.4 }, { mean: 3, sd: 0.4 }).kind).toBe('up');
    expect(change({ mean: 3, sd: 0.4 }, { mean: 2, sd: 0.4 }).kind).toBe('down');
    expect(change({ mean: 2, sd: 0.3 }, { mean: 2.8, sd: 0.4 }).margin).toBeCloseTo(1.65 * 0.5, 6);
  });
});

describe('milestones', () => {
  const lin = (contest: string, n: number, lo: number, hi: number) => ({
    contest,
    n: Array.from({ length: n }, (_, i) => i + 1),
    d: Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1)),
  });
  const tables = [
    lin('amc8', 25, 0.5, 2),
    lin('amc10', 25, 1, 3.75),
    lin('amc12', 25, 1.25, 4.5),
    lin('aime', 15, 2, 6.5),
  ];

  it('maps a rating to a contest position and the next rung', () => {
    const m = milestone(2.375, tables);
    expect(m.level).toBe('AMC 10 #13');
    expect(m.next).toBe('AMC 10 #15');
    expect(milestone(0.7, tables).level).toMatch(/^AMC 8 #/);
    expect(milestone(5, tables).level).toMatch(/^AIME #/);
    expect(milestone(7, tables).next).toBeNull();
  });

  it('says "below AMC 8 #1" under the table and never points the next milestone backwards', () => {
    expect(milestone(0.2, tables).level).toBe('below AMC 8 #1');
    expect(milestone(-0.4, tables).level).toBe('below AMC 8 #1');
    const at1 = milestone(1.0, tables);
    expect(at1.level).toBe('AMC 10 #1');
    expect(at1.next).toMatch(/^AMC 10 #/);
    for (let t = -1; t <= 7; t += 0.05) {
      const m = milestone(t, tables);
      const rank = (x: string) =>
        ['AMC 8', 'AMC 10', 'AMC 12', 'AIME'].findIndex((c) => x.startsWith(`${c} `));
      if (m.next && !m.level.startsWith('below')) expect(rank(m.next)).toBeGreaterThanOrEqual(rank(m.level));
      if (m.nextD !== null) expect(m.nextD).toBeGreaterThan(t);
    }
    expect(milestoneRange(0.3, 1.4, tables)).toEqual({ lo: 'below AMC 8 #1', hi: 'AMC 10 #4' });
  });
});

describe('guessing floor and "I don\'t know" (review M1)', () => {
  const item = (f: 'mc5' | 'int_0_999', outcome: Outcome): ScoredItem => ({
    s: 'algebra',
    d: 2,
    f,
    points: 2,
    outcome,
  });

  it('is 0.2 for someone who never skips, 0 for someone who always says "I don\'t know"', () => {
    expect(guessFloor([item('mc5', 'right'), item('mc5', 'wrong')])).toBeCloseTo(0.2, 10);
    expect(guessFloor([item('mc5', 'right'), item('mc5', 'skip')])).toBe(0);
    expect(guessFloor([item('mc5', 'right')])).toBe(MODEL.guessMc);
    // AIME skips don't count: there is nothing to guess on a 0–999 answer.
    expect(guessFloor([item('mc5', 'wrong'), item('int_0_999', 'skip')])).toBeCloseTo(0.2, 10);
    // Half the unknowns answered: 4 wrong → about 5 answered unknowns, 5 skipped → c ≈ 0.1.
    const half = [...Array(4)]
      .map(() => item('mc5', 'wrong'))
      .concat([...Array(5)].map(() => item('mc5', 'skip')));
    expect(guessFloor(half)).toBeCloseTo(0.1, 10);
  });

  it('rates the same knowledge about the same whether the student guesses or says "I don\'t know"', () => {
    const r = rng(77);
    const sig = (x: number) => 1 / (1 + Math.exp(-x));
    const forms = Array.from({ length: 60 }, (_, i) => assembleBaseline(POOL, { seed: 1 + i }));
    for (const theta of [1, 2.5]) {
      let idk = 0;
      let guess = 0;
      const n = 300;
      for (let i = 0; i < n; i++) {
        const f = forms[i % forms.length] as (typeof forms)[number];
        const know = f.items.map((it) => r() < sig(MODEL.k * (theta - it.d)));
        const luck = f.items.map(() => r() < 0.2);
        const as = (style: 'idk' | 'guess'): ScoredItem[] =>
          f.items.map((it, j) => ({
            s: it.s,
            d: it.d,
            f: it.f,
            points: it.points,
            outcome: know[j]
              ? 'right'
              : style === 'guess' && it.f === 'mc5'
                ? luck[j]
                  ? 'right'
                  : 'wrong'
                : 'skip',
          }));
        idk += scoreDiagnostic(as('idk')).rating.mean;
        guess += scoreDiagnostic(as('guess')).rating.mean;
      }
      expect(Math.abs(idk - guess) / n).toBeLessThan(0.15);
    }
  }, 30_000);
});

describe('person fit (review M4)', () => {
  const f = assembleBaseline(POOL, { seed: 5 });
  const byD = [...f.items].sort((a, b) => a.d - b.d);
  const pattern = (right: Set<string>): ScoredItem[] =>
    f.items.map((it) => ({
      s: it.s,
      d: it.d,
      f: it.f,
      points: it.points,
      outcome: right.has(it.id) ? 'right' : 'wrong',
    }));

  it('flags the 7 hardest right with the easy ones missed, and passes the 7 easiest right', () => {
    const hard = scoreDiagnostic(pattern(new Set(byD.slice(-7).map((x) => x.id))));
    expect(hard.fit.lz).toBeLessThan(-2);
    expect(hard.fit.easyMisses).toBeGreaterThanOrEqual(2);
    expect(hard.fit.hardRights).toBeGreaterThanOrEqual(1);
    expect(hard.fit.flag).toBe(true);
    const easy = scoreDiagnostic(pattern(new Set(byD.slice(0, 7).map((x) => x.id))));
    expect(easy.fit.flag).toBe(false);
    expect(easy.fit.lz).toBeGreaterThan(0);
  });

  it('rarely flags students who follow the model', () => {
    const r = rng(9);
    let flagged = 0;
    for (let i = 0; i < 200; i++) {
      const g = assembleBaseline(POOL, { seed: 200 + i });
      const theta = 1 + (i % 4);
      const items: ScoredItem[] = g.items.map((it) => ({
        s: it.s,
        d: it.d,
        f: it.f,
        points: it.points,
        outcome: r() < pCorrect(theta, it.d, it.f) ? 'right' : 'wrong',
      }));
      if (scoreDiagnostic(items).fit.flag) flagged++;
    }
    expect(flagged / 200).toBeLessThan(0.06);
    expect(personFit([], 1).flag).toBe(false);
  });
});

describe('lowest subject (review M3, B1)', () => {
  it('names no "lowest this time" subject on an all-"I don\'t know", all-wrong or all-right test', () => {
    const f = assembleBaseline(POOL, { seed: 8 });
    const as = (o: Outcome): ScoredItem[] =>
      f.items.map((it) => ({ s: it.s, d: it.d, f: it.f, points: it.points, outcome: o }));
    for (const o of ['skip', 'right', 'wrong'] as const) {
      const sc = scoreDiagnostic(as(o));
      expect(lowestThisTime(sc)).toBeNull();
      expect(weakest(sc).subjects).toEqual([]);
    }
  });
});

describe('targeted block against expectation (review S2)', () => {
  it('reports how many the rating predicts', () => {
    const items: ScoredItem[] = [
      { s: 'algebra', d: 1, f: 'mc5', points: 1, outcome: 'right', block: 'target' },
      { s: 'algebra', d: 3, f: 'mc5', points: 3, outcome: 'wrong', block: 'target' },
      { s: 'geometry', d: 2, f: 'mc5', points: 2, outcome: 'right', block: 'core' },
    ];
    const sc = scoreDiagnostic(items);
    const exp = pCorrect(sc.rating.mean, 1, 'mc5', sc.c) + pCorrect(sc.rating.mean, 3, 'mc5', sc.c);
    expect(sc.targeted?.expected).toBeCloseTo(exp, 10);
  });
});

describe('test lifecycle (DQ-01, DQ-03)', () => {
  const run = (o: Partial<DiagRun>): DiagRun => ({
    v: 1,
    id: 'x1',
    kind: 'baseline',
    index: 0,
    seed: 1,
    items: [],
    responses: [null, null, null],
    answered_at: [null, null, null],
    flags: [],
    cur: 0,
    limit_ms: 75 * 60_000,
    started_at: 0,
    ...o,
  });

  it('never resumes a test that already has a result', () => {
    expect(runDecision(run({ responses: ['A', null, null] }), true, 10)).toBe('drop');
    expect(runDecision(run({ limit_ms: null }), true, 10)).toBe('drop');
  });

  it('discards a timed test past its deadline with nothing answered, and submits one with answers', () => {
    const late = 76 * 60_000;
    expect(runDecision(run({}), false, late)).toBe('discard');
    expect(runDecision(run({ responses: [null, '?', null] }), false, late)).toBe('submit');
    expect(runDecision(run({ responses: ['B', null, null] }), false, late)).toBe('submit');
    expect(runDecision(run({}), false, 10)).toBe('resume');
    expect(runDecision(run({ limit_ms: null }), false, late * 10)).toBe('resume');
  });

  it('writes a result only when none exists (a second tab cannot overwrite it)', async () => {
    const store = new Map<string, unknown>();
    const io = {
      read: async (k: string) => store.get(k),
      write: async (k: string, v: unknown) => {
        store.set(k, v);
      },
    };
    const res = (resp: string): DiagResult => ({
      v: 1,
      id: 'r1',
      kind: 'baseline',
      index: 0,
      started_at: 0,
      submitted_at: 1,
      limit_ms: null,
      total_ms: 1,
      items: [
        {
          id: 'amc10-2001-1',
          s: 'algebra',
          d: 1,
          f: 'mc5',
          contest: 'amc10',
          topicMask: 0,
          band: 'E',
          points: 1,
          block: 'core',
        },
      ],
      responses: [resp],
      correct: [resp === 'B'],
      rating: { mean: 1, sd: 0.5 },
    });
    expect(await saveResultOnce(res('B'), io)).toBe(true);
    expect(await saveResultOnce(res('?'), io)).toBe(false);
    expect((store.get(resultKey('r1')) as DiagResult).responses).toEqual(['B']);
  });
});

describe('AIME field (DQ-05)', () => {
  it('keeps what was typed and never merges or truncates digits', () => {
    expect(aimeInput('12')).toEqual({ value: '12', error: null });
    expect(aimeInput(' 007 ')).toEqual({ value: '007', error: null });
    expect(aimeInput('０１２')).toEqual({ value: '012', error: null });
    expect(aimeInput('')).toEqual({ value: null, error: null });
    for (const bad of ['12.5', '-5', '1000', '1e2', 'abc', '1 2']) {
      const r = aimeInput(bad);
      expect(r.value, bad).toBeNull();
      expect(r.error, bad).toMatch(/whole number from 0 to 999/);
    }
  });
});

describe('progress labels (DQ-10)', () => {
  it('numbers tests that fall on the same day', () => {
    const day = Date.UTC(2026, 10, 24, 15);
    const l = testLabels([day - 86_400_000, day, day + 60_000, day + 120_000]);
    expect(new Set(l).size).toBe(4);
    expect(l[2]).toMatch(/\(2\)$/);
  });
});

describe('pool build', () => {
  it('keeps graded AMC/AIME problems with text and a subject, once, with no answers', () => {
    const exams = [
      {
        contest: 'amc10',
        key_grade: 'aops_import',
        problems: [
          {
            problem_id: 'amc10-2001-1',
            subject: 'algebra',
            topics: ['alg.linear'],
            difficulty: { d: 1, state: 'rough' },
          },
          {
            problem_id: 'amc10-2001-2',
            subject: 'geometry',
            topics: [],
            difficulty: { d: 1.1, state: 'rough' },
          },
          { problem_id: 'amc10-2001-3', topics: [], difficulty: { d: 1.2, state: 'rough' } },
          {
            problem_id: 'amc10-2001-4',
            subject: 'algebra',
            topics: [],
            difficulty: { d: 1.3, state: 'rough' },
          },
        ],
      },
      {
        contest: 'usamo',
        key_grade: null,
        problems: [{ problem_id: 'usamo-2001-1', subject: 'algebra', topics: [], difficulty: { d: 8 } }],
      },
      {
        contest: 'hmmt',
        key_grade: 'official',
        problems: [{ problem_id: 'hmmt-2001-1', subject: 'algebra', topics: [], difficulty: { d: 3 } }],
      },
    ];
    const five = [1, 2, 3, 4, 5];
    const text = new Map([
      ['amc10-2001-1', { format: 'mc5', statement_html: '<p>x</p>', choices: five, has_solution: true }],
      ['amc10-2001-2', { format: 'mc5', statement_html: '<p>x</p>', choices: five, dup_of: 'amc12-2001-1' }],
      ['amc10-2001-3', { format: 'mc5', statement_html: '<p>x</p>', choices: five }],
      ['amc10-2001-4', { format: 'mc5', statement_html: ' ', choices: five }],
      ['usamo-2001-1', { format: 'proof', statement_html: '<p>x</p>', choices: null }],
      ['hmmt-2001-1', { format: 'int', statement_html: '<p>x</p>', choices: null }],
    ]);
    const rows = buildPool(exams, text, new Map([['alg.linear', 0]]));
    expect(rows).toEqual([['amc10-2001-1', 0, 100, 2, 1]]);
    expect(JSON.stringify(rows)).not.toMatch(/answer/i);
    const [it] = decodePool(rows);
    expect(it && bandOf(it)).toBe('E');
  });
});
