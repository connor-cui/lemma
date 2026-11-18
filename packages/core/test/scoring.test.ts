// AT-M1-05 scoring (AMC 6 / 1.5 / 0, AMC 8 and AIME 1 per correct) against hand-computed totals,
// plus AT-M1-22's hollow point for quick-logged exams.
import { describe, expect, it } from 'vitest';
import { lastScoresLine, officialScore, resultsSummaryLine, scoreBreakdown, scorePoint } from '../src/index';

/** Build a results array: c correct, w wrong, b blank (in that order). */
function sheet(c: number, w: number, b: number): (boolean | null)[] {
  return [...Array(c).fill(true), ...Array(w).fill(false), ...Array(b).fill(null)];
}

describe('officialScore', () => {
  it('AMC 10: 16 correct, 6 wrong, 3 blank = 96 + 4.5 = 100.5', () => {
    expect(officialScore('amc10', sheet(16, 6, 3))).toBe(100.5);
  });

  it('AMC 12: hand-computed totals', () => {
    expect(officialScore('amc12', sheet(25, 0, 0))).toBe(150);
    expect(officialScore('amc12', sheet(0, 0, 25))).toBe(37.5);
    expect(officialScore('amc12', sheet(0, 25, 0))).toBe(0);
    expect(officialScore('amc12', sheet(14, 4, 7))).toBe(84 + 10.5);
  });

  it('mixed order is the same as counts', () => {
    const r = [true, null, false, true, null, true, false, false, true, null];
    // 4 correct × 6 + 3 blank × 1.5 = 28.5
    expect(officialScore('amc10', r)).toBe(28.5);
  });

  it('AMC 8 and AIME: 1 per correct, no blank credit', () => {
    expect(officialScore('amc8', sheet(18, 4, 3))).toBe(18);
    expect(officialScore('aime', sheet(7, 5, 3))).toBe(7);
  });

  it('breakdown and max', () => {
    expect(scoreBreakdown('amc10', sheet(16, 6, 3))).toEqual({
      score: 100.5,
      correct: 16,
      wrong: 6,
      blank: 3,
      max: 150,
    });
    expect(scoreBreakdown('aime', []).max).toBe(15);
    expect(resultsSummaryLine(sheet(16, 6, 3))).toBe('Answered 22, correct 16, blank 3');
  });
});

describe('score chart helpers (§8.9.1)', () => {
  it('quick-logged exams are hollow points', () => {
    expect(scorePoint('amc10', sheet(20, 2, 3), 1000, { quickLog: true })).toEqual({
      dateMs: 1000,
      score: 124.5,
      hollow: true,
    });
    expect(scorePoint('amc10', sheet(20, 2, 3), 1000).hollow).toBe(false);
  });

  it('last-3 line', () => {
    expect(lastScoresLine('amc10', [90, 96, 102, 108])).toBe('Last 3 AMC 10 exams: 96, 102, 108.');
    expect(lastScoresLine('aime', [5])).toBe('Last 1 AIME exam: 5.');
    expect(lastScoresLine('aime', [])).toBeNull();
  });
});
