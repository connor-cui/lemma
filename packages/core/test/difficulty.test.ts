// Display scale (§7.3), rating states (§7.7) and position equivalents (§7.8, §8.9.3).
import { describe, expect, it } from 'vitest';
import {
  buildEquivalents,
  CONTESTS,
  type Contest,
  displayAtPosition,
  formatDisplay,
  fromDisplay,
  isotonic,
  levelInContestTerms,
  positionEquivalent,
  positionEquivalents,
  positionPriorD,
  positionRangeToDisplay,
  priorEquivalents,
  priorLogit,
  ratingLabel,
  ratingState,
  SANITY_BANDS,
  SCALE_V1,
  sdToDisplay,
  stateLabel,
  toDisplay,
  toDisplayRaw,
} from '../src/index';

describe('display scale', () => {
  it('round trip on the 0.25 grid', () => {
    for (let k = 0; k <= 40; k++) {
      const d = k / 4;
      expect(toDisplay(fromDisplay(d))).toBe(d);
    }
  });

  it('toDisplay is monotone non-decreasing, clamped to [0, 10], in 0.25 steps', () => {
    let prev = Number.NEGATIVE_INFINITY;
    for (let b = -15; b <= 20; b += 0.01) {
      const d = toDisplay(b);
      expect(d).toBeGreaterThanOrEqual(prev);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(10);
      expect(Number.isInteger(d * 4)).toBe(true);
      prev = d;
    }
    expect(toDisplay(-100)).toBe(0);
    expect(toDisplay(100)).toBe(10);
    expect(fromDisplay(5)).toBeGreaterThan(fromDisplay(4));
  });

  it('anchors: AMC 10 #1–5 median → 1.25, AMC 12 #21–25 median → 4.0', () => {
    const med = (c: Contest, lo: number, hi: number) => {
      const ds: number[] = [];
      for (let n = lo; n <= hi; n++) ds.push(toDisplayRaw(priorLogit(c, n).b));
      return ds.sort((a, b) => a - b)[Math.floor(ds.length / 2)] ?? Number.NaN;
    };
    expect(med('amc10', 1, 5)).toBeCloseTo(1.25, 10);
    expect(med('amc12', 21, 25)).toBeCloseTo(4.0, 10);
    expect(SCALE_V1.beta).toBeGreaterThan(0);
  });

  it('position prior stays inside every sanity band', () => {
    for (const [c, lo, hi, dLo, dHi] of SANITY_BANDS) {
      for (let n = lo; n <= hi; n++) {
        const d = positionPriorD(c, n);
        expect(d, `${c} #${n}`).toBeGreaterThanOrEqual(dLo);
        expect(d, `${c} #${n}`).toBeLessThanOrEqual(dHi);
      }
    }
  });

  it('position prior is monotone in position and has a wider SD off the AMC 10/12 block', () => {
    for (const c of Object.keys(CONTESTS) as Contest[]) {
      for (let n = 2; n <= CONTESTS[c].nProblems; n++) {
        expect(priorLogit(c, n).b).toBeGreaterThanOrEqual(priorLogit(c, n - 1).b);
      }
    }
    expect(priorLogit('aime', 5).sd).toBeGreaterThan(priorLogit('amc10', 5).sd);
    expect(priorLogit('amc10', 5, 2023)).toEqual(priorLogit('amc10', 5));
  });

  it('granularity by state: solid 0.25, early 0.5, rough ≈ 0.5', () => {
    expect(formatDisplay(3.3, 'solid')).toBe('3.25');
    expect(formatDisplay(3.3, 'early')).toBe('3.5');
    expect(formatDisplay(3.3, 'rough')).toBe('≈ 3.5');
    expect(formatDisplay(3.0, 'solid')).toBe('3.0');
    expect(sdToDisplay(1)).toBeCloseTo(SCALE_V1.beta, 12);
  });
});

describe('rating states (§7.7)', () => {
  it('rough when there is no empirical observation', () => {
    expect(ratingState(0.1, 0)).toBe('rough');
    expect(ratingState(2, 0)).toBe('rough');
  });

  it('sd_D threshold 0.35 (strict) and n_clean threshold 30', () => {
    expect(ratingState(0.349, 30)).toBe('solid');
    expect(ratingState(0.35, 30)).toBe('early');
    expect(ratingState(0.349, 29)).toBe('early');
    expect(ratingState(0.351, 31)).toBe('early');
    expect(ratingState(0.5, 1)).toBe('early');
  });

  it('official statistics, inflation, contest offsets and ADVI', () => {
    expect(ratingState(0.3, 0, { officialStat: true })).toBe('solid');
    expect(ratingState(0.3, 0, { officialStat: true, officialInflated: true })).toBe('early');
    expect(ratingState(0.3, 40, { contest: 'aime', offsetSd: 0.25 })).toBe('early');
    expect(ratingState(0.3, 40, { contest: 'aime', offsetSd: 0.19 })).toBe('solid');
    expect(ratingState(0.3, 40, { contest: 'amc8' })).toBe('early');
    expect(ratingState(0.3, 40, { contest: 'amc12' })).toBe('solid');
    expect(ratingState(0.3, 40, { method: 'ADVI' })).toBe('early');
  });

  it('labels', () => {
    expect(stateLabel('rough')).toBe('Rough guess');
    expect(stateLabel('early')).toBe('Early rating');
    expect(stateLabel('solid')).toBe('Solid rating');
    expect(ratingLabel('early', 23)).toBe('Early rating · 23 tries');
    expect(ratingLabel('early', 1)).toBe('Early rating · 1 try');
    expect(ratingLabel('solid', 214, { officialData: true })).toBe(
      'Solid rating · 214 tries · official MAA data',
    );
    expect(ratingLabel('rough', 0)).toBe('Rough guess');
  });
});

describe('position equivalents (§7.8)', () => {
  const tables = priorEquivalents();
  const t = (c: Contest) => tables.find((x) => x.contest === c) ?? { contest: c, n: [], d: [] };

  it('reads "about", "below" and "above"', () => {
    expect(positionEquivalent(2.0, t('amc10'))).toBe('about AMC 10 #13');
    expect(positionEquivalent(0.2, t('amc10'))).toBe('below AMC 10 #1');
    expect(positionEquivalent(8, t('aime'))).toBe('above AIME #15');
    expect(positionEquivalents(2.5, tables)).toBe('about AMC 10 #18 / AMC 12 #11 / AIME #3');
    expect(positionEquivalents(9, tables)).toBe('above AMC 8 #25');
  });

  it('inverts the table: D at a position maps back to that position', () => {
    for (const c of ['amc10', 'amc12', 'aime'] as Contest[]) {
      for (let n = 1; n <= CONTESTS[c].nProblems; n++) {
        const d = displayAtPosition(n, t(c)) ?? Number.NaN;
        expect(positionEquivalent(d, t(c))).toBe(`about ${CONTESTS[c].label} #${n}`);
      }
    }
    expect(positionRangeToDisplay(11, 15, t('amc10'))).toEqual([
      displayAtPosition(11, t('amc10')),
      displayAtPosition(15, t('amc10')),
    ]);
  });

  it('buildEquivalents takes per-position medians and smooths them to be monotone', () => {
    const items = [
      { contest: 'amc10' as const, n: 1, d: 1.0 },
      { contest: 'amc10' as const, n: 1, d: 1.5 },
      { contest: 'amc10' as const, n: 1, d: 1.25 },
      { contest: 'amc10' as const, n: 2, d: 1.0 }, // violates monotonicity
      { contest: 'amc10' as const, n: 3, d: 2.0 },
      { contest: 'aime' as const, n: 1, d: 2.5 },
    ];
    const out = buildEquivalents(items);
    expect(out.map((x) => x.contest)).toEqual(['amc10', 'aime']);
    // medians [1.25, 1.0, 2.0] with weights [3, 1, 1] → pooled (1.25·3 + 1.0)/4 = 1.1875
    expect(out[0]?.d).toEqual([1.1875, 1.1875, 2.0]);
    expect(out[0]?.n).toEqual([1, 2, 3]);
    // A flat run maps to its middle position.
    expect(positionEquivalent(1.1875, out[0] ?? t('amc10'))).toBe('about AMC 10 #2');
    expect(isotonic([3, 2, 1], [1, 1, 1])).toEqual([2, 2, 2]);
  });

  it('level in contest terms (§8.9.3): one rough 5-problem bucket, or a range', () => {
    const theta = fromDisplay(displayAtPosition(13, t('amc10')) ?? 0);
    expect(levelInContestTerms(theta, t('amc10'))).toEqual({
      contest: 'amc10',
      lo: 11,
      hi: 15,
      label: 'About AMC 10 #11–15 level',
      rough: true,
    });
    const p10 = fromDisplay(displayAtPosition(12, t('amc10')) ?? 0);
    const p90 = fromDisplay(displayAtPosition(15, t('amc10')) ?? 0);
    expect(levelInContestTerms({ p10, p90 }, t('amc10')).label).toBe('About AMC 10 #12–15 level');
    expect(levelInContestTerms(-20, t('amc10')).lo).toBe(1);
    expect(levelInContestTerms(20, t('aime')).hi).toBe(15);
  });
});
