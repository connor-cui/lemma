// AT-M1-17: splits and pacing from a scripted 75-minute AMC 10 sheet (§8.9.4).
import { describe, expect, it } from 'vitest';
import {
  blankAtLine,
  blankVsGuess,
  examDurationMs,
  firstLateEntryLine,
  formatClock,
  formatRanges,
  inOrderFraction,
  lateAccuracy,
  officialScore,
  ownMedianLine,
  paceSummary,
  pacingChart,
  pacingSplits,
  type SheetRow,
} from '../src/index';

const at = (m: number, s = 0) => (m * 60 + s) * 1000;

// Script: rows 1–23 entered roughly in order; row 5 was changed again at 45:00; 24–25 left blank.
const script: [number, number | null][] = [
  [1, at(2)],
  [2, at(4)],
  [3, at(6, 30)],
  [4, at(9)],
  [5, at(45)],
  [6, at(13, 30)],
  [7, at(16)],
  [8, at(19)],
  [9, at(22)],
  [10, at(25)],
  [11, at(28)],
  [12, at(31, 30)],
  [13, at(35)],
  [14, at(38)],
  [15, at(42)],
  [16, at(52, 10)],
  [17, at(55)],
  [18, at(58, 30)],
  [19, at(62)],
  [20, at(66)],
  [21, at(69)],
  [22, at(72, 30)],
  [23, at(74)],
  [24, null],
  [25, null],
];
const rows: SheetRow[] = script.map(([n, t]) => ({ n, answered_at_ms: t }));

// Hand-computed table: [n, split (ms since previous entry in time order), entry order].
const expected: [number, number | null, number | null][] = [
  [1, at(2), 1],
  [2, at(2), 2],
  [3, at(2, 30), 3],
  [4, at(2, 30), 4],
  [5, at(3), 15],
  [6, at(4, 30), 5],
  [7, at(2, 30), 6],
  [8, at(3), 7],
  [9, at(3), 8],
  [10, at(3), 9],
  [11, at(3), 10],
  [12, at(3, 30), 11],
  [13, at(3, 30), 12],
  [14, at(3), 13],
  [15, at(4), 14],
  [16, at(7, 10), 16],
  [17, at(2, 50), 17],
  [18, at(3, 30), 18],
  [19, at(3, 30), 19],
  [20, at(4), 20],
  [21, at(3), 21],
  [22, at(3, 30), 22],
  [23, at(1, 30), 23],
  [24, null, null],
  [25, null, null],
];

// Grades for the same rows (true / false / blank).
const results: (boolean | null)[] = rows.map(({ n }) => {
  if (n >= 24) return null;
  return ![9, 16, 18, 20, 22, 23].includes(n);
});

const total = examDurationMs('amc10');

describe('pacing splits (AT-M1-17)', () => {
  it('per-problem splits match the hand-computed table', () => {
    const got = pacingSplits(rows).map((s) => [s.n, s.splitMs, s.entryOrder]);
    expect(got).toEqual(expected);
  });

  it('chart points are cumulative minutes; even pace runs 0 → 75 min', () => {
    const chart = pacingChart(rows, total);
    expect(chart.points).toHaveLength(23);
    expect(chart.points[0]).toEqual({ n: 1, minutes: 2 });
    expect(chart.points.find((p) => p.n === 16)?.minutes).toBeCloseTo(52 + 10 / 60, 10);
    expect(chart.evenPace).toHaveLength(26);
    expect(chart.evenPace[0]).toEqual({ n: 0, minutes: 0 });
    expect(chart.evenPace[25]).toEqual({ n: 25, minutes: 75 });
    expect(chart.evenPace[10]?.minutes).toBe(30);
    expect(chart.ownMedian).toBeNull();
  });

  it('summary lines', () => {
    expect(firstLateEntryLine(rows, 16)).toBe('You entered your first answer at #16 or later at 52:10');
    expect(blankAtLine(rows, total)).toBe('Rows still blank at 70:00: #22–25');
    expect(formatClock(at(52, 10))).toBe('52:10');
    expect(formatClock(at(152, 5))).toBe('152:05');
    expect(formatRanges([3, 5, 6, 7, 9])).toBe('#3, #5–7, #9');
  });

  it('in-order share and the pace medians', () => {
    expect(inOrderFraction(rows)).toBe(22 / 25);
    const pace = paceSummary([rows]);
    expect(pace.examsUsed).toBe(1);
    expect(pace.median1to10Min).toBe(2.75);
    expect(pace.median11to20Min).toBe(3.5);
    // A sheet entered mostly backwards is excluded (< 80% in order).
    const backwards = rows.map((r) => ({
      n: r.n,
      answered_at_ms: r.answered_at_ms === null ? null : at(80 - r.n * 3),
    }));
    expect(paceSummary([backwards]).examsUsed).toBe(0);
  });

  it('late accuracy and blank-vs-guess', () => {
    expect(lateAccuracy(rows, results, total)).toEqual({
      late: { n: 4, correct: 1 },
      earlier: { n: 19, correct: 16 },
    });
    expect(blankVsGuess(rows, results, total)).toEqual({ blank: 2, lateEntered: 4, lateCorrect: 1 });
    expect(officialScore('amc10', results)).toBe(105);
  });

  it('own median line appears after 3 exams', () => {
    expect(ownMedianLine([rows, rows])).toBeNull();
    const shifted = rows.map((r) => ({
      ...r,
      answered_at_ms: r.answered_at_ms === null ? null : r.answered_at_ms + at(1),
    }));
    const line = ownMedianLine([rows, shifted, shifted]);
    expect(line?.find((p) => p.n === 1)?.minutes).toBe(3);
    expect(line?.some((p) => p.n === 24)).toBe(false);
  });
});
