// AT-M1-13 determinism: deterministic exp and softmax picks against a committed golden file.
// The same goldenSoftmaxVectors / digestPicks are run in Chromium, WebKit and Firefox by the web e2e.
import { describe, expect, it } from 'vitest';
import {
  createRng,
  deriveSeed,
  digestPicks,
  exp,
  type GoldenSoftmaxCase,
  goldenSoftmaxVectors,
  hashString,
  mulberry32,
  pCorrect,
  pCorrectUncertain,
  quantizeScore,
  sigmoid,
  softmaxPick,
  softmaxPickTopK,
  softmaxPickWithP,
  softmaxProbs,
} from '../src/index';
import golden from './golden/softmax.json';

const view = new DataView(new ArrayBuffer(8));
function hex(x: number): string {
  view.setFloat64(0, x, false);
  return (
    view.getUint32(0, false).toString(16).padStart(8, '0') +
    view.getUint32(4, false).toString(16).padStart(8, '0')
  );
}

describe('deterministic exp', () => {
  it('matches the committed bit patterns', () => {
    for (const [x, bits] of golden.exp as [number, string][]) expect(hex(exp(x)), `exp(${x})`).toBe(bits);
  });

  it('is accurate to a few ulps against Math.exp', () => {
    for (let i = 0; i <= 20_000; i++) {
      const x = -700 + i * 0.07;
      const rel = Math.abs(exp(x) - Math.exp(x)) / Math.exp(x);
      expect(rel).toBeLessThan(1e-15);
    }
  });

  it('edge cases', () => {
    expect(exp(0)).toBe(1);
    expect(exp(Number.NaN)).toBeNaN();
    expect(exp(710)).toBe(Number.POSITIVE_INFINITY);
    expect(exp(-746)).toBe(0);
    expect(exp(-740)).toBeGreaterThan(0); // subnormal range
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(-800)).toBe(0);
    expect(sigmoid(800)).toBe(1);
  });
});

describe('response model (§7.1)', () => {
  it('guessing floor 0.2 for mc5, 0 for int', () => {
    expect(pCorrect(0, 0, 'mc5')).toBeCloseTo(0.6, 15);
    expect(pCorrect(0, 0, 'int_0_999')).toBe(0.5);
    expect(pCorrect(-50, 0, 'mc5')).toBeCloseTo(0.2, 12);
    expect(pCorrect(-50, 0, 'int_0_999')).toBeCloseTo(0, 12);
    expect(pCorrect(0, 0, 'mc5', { retry: true })).toBeCloseTo(0.625, 15);
    expect(pCorrect(0, 0, 'int_0_999', { retry: true })).toBe(0.5);
  });

  it('prior-only items shrink z toward 0', () => {
    expect(pCorrectUncertain(2, 0, 1, 'int_0_999')).toBeLessThan(pCorrect(2, 0, 'int_0_999'));
    expect(pCorrectUncertain(2, 0, 0, 'int_0_999')).toBe(pCorrect(2, 0, 'int_0_999'));
  });
});

describe('PRNG', () => {
  it('mulberry32 is reproducible and in [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const k = r.nextInt(5);
      expect(Number.isInteger(k) && k >= 0 && k < 5).toBe(true);
    }
  });

  it('seed helpers are stable', () => {
    expect(deriveSeed(1, 2)).toBe(deriveSeed(1, 2));
    expect(deriveSeed(1, 2)).not.toBe(deriveSeed(1, 3));
    expect(hashString('session-abc')).toBe(hashString('session-abc'));
    expect(hashString('')).toBe(0x811c9dc5);
  });
});

describe('softmax (§8.5.2, §8.5.4)', () => {
  it('golden vectors: 10k seeded cases reproduce the committed picks', () => {
    const cases = goldenSoftmaxVectors(golden.n, golden.baseSeed);
    const picks = cases.map((c) => c[2]);
    expect(picks).toEqual(golden.picks);
    expect(digestPicks(picks)).toBe(golden.digest);
    expect(cases.slice(0, golden.sample.length)).toEqual(golden.sample as GoldenSoftmaxCase[]);
  });

  it('pick frequencies follow the softmax probabilities', () => {
    const w = [0, Math.log(3), -1000];
    const p = softmaxProbs(w);
    expect(p[0]).toBeCloseTo(0.25, 5);
    expect(p[1]).toBeCloseTo(0.75, 5);
    let ones = 0;
    const N = 20_000;
    for (let s = 0; s < N; s++) {
      const k = softmaxPick(w, deriveSeed(99, s));
      expect(k).not.toBe(2);
      if (k === 1) ones++;
    }
    expect(ones / N).toBeGreaterThan(0.73);
    expect(ones / N).toBeLessThan(0.77);
  });

  it('quantization makes 1e-9 noise irrelevant', () => {
    expect(quantizeScore(1.2345674)).toBeCloseTo(1.234567, 12);
    for (let s = 0; s < 500; s++) {
      expect(softmaxPick([0.1, 0.2, 0.3], s)).toBe(softmaxPick([0.1 + 1e-9, 0.2 - 1e-9, 0.3], s));
    }
  });

  it('top-K: picks only among the K best and maps back to original indices', () => {
    const scores = [-5, 3, 2.5, -4, 2.9, -10];
    for (let s = 0; s < 500; s++) {
      const { index, p } = softmaxPickTopK(scores, s, 3);
      expect([1, 2, 4]).toContain(index);
      expect(p).toBeGreaterThan(0);
    }
    expect(softmaxPick([], 1)).toBe(-1);
    expect(softmaxPick([5], 1)).toBe(0);
  });

  it('top-K one-pass selection matches a full sort (ties to lower index)', () => {
    const rand = mulberry32(42);
    for (let c = 0; c < 300; c++) {
      const n = 1 + Math.floor(rand() * 400);
      // Coarse values force many ties.
      const scores = Array.from({ length: n }, () => Math.round(rand() * 20) / 4 - 2);
      const k = 1 + Math.floor(rand() * 60);
      const ref = scores
        .map((v, i) => ({ s: quantizeScore(v), i }))
        .sort((a, b) => (b.s !== a.s ? b.s - a.s : a.i - b.i))
        .slice(0, k);
      const seed = Math.floor(rand() * 2 ** 31);
      const want = softmaxPickWithP(
        ref.map((o) => o.s),
        seed,
      );
      const got = softmaxPickTopK(scores, seed, k);
      expect(got.index).toBe(ref[want.index]?.i);
      expect(got.p).toBe(want.p);
    }
  });
});
