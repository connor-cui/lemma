import { describe, expect, it } from 'vitest';
import {
  attemptMark,
  better,
  buildSchedule,
  cardMark,
  type DailyDay,
  type DailySchedule,
  dailyAt,
  dailyStreak,
  dayIndex,
  localDate,
} from '../src/lib/practice-map';

const cands: DailyDay[] = Array.from({ length: 50 }, (_, i) => [`amc10-2020a-${i + 1}`, `#${i + 1}`, 300]);

describe('daily schedule', () => {
  it('never repeats a problem while candidates remain', () => {
    const days = buildSchedule(cands, 50);
    expect(days).toHaveLength(50);
    expect(new Set(days.map((d) => d[0])).size).toBe(50);
  });

  it("doesn't depend on the candidates' order", () => {
    const a = buildSchedule(cands, 20).map((d) => d[0]);
    const b = buildSchedule([...cands].reverse(), 20).map((d) => d[0]);
    expect(b).toEqual(a);
  });

  it('wraps past the end instead of going blank', () => {
    const s: DailySchedule = { start: '2026-11-01', days: buildSchedule(cands, 10) };
    expect(dailyAt(s, 10)).toEqual(s.days[0]);
    expect(dailyAt(s, -1)).toEqual(s.days[9]);
  });

  it('counts calendar days across a month and a year end', () => {
    expect(dayIndex('2026-11-01', '2026-11-01')).toBe(0);
    expect(dayIndex('2026-11-01', '2026-12-01')).toBe(30);
    expect(dayIndex('2026-11-01', '2027-01-01')).toBe(61);
    expect(localDate(new Date(2026, 10, 5, 23, 59))).toBe('2026-11-05');
  });
});

describe('daily streak', () => {
  const s: DailySchedule = { start: '2026-11-01', days: buildSchedule(cands, 30) };
  const id = (k: number) => s.days[k]?.[0] ?? '';

  it('an unsolved today keeps yesterday’s streak', () => {
    const solved = new Set([id(8), id(9)]);
    expect(dailyStreak(s, 10, (x) => solved.has(x))).toBe(2);
  });

  it('today counts once solved, and a gap ends the streak', () => {
    const solved = new Set([id(6), id(8), id(9), id(10)]);
    expect(dailyStreak(s, 10, (x) => solved.has(x))).toBe(3);
  });

  it('is zero with nothing solved', () => {
    expect(dailyStreak(s, 10, () => false)).toBe(0);
  });
});

describe('marks', () => {
  it('reads cards and attempts, and solved beats missed beats tried', () => {
    expect(cardMark({ phase: 'resolved', resolvedBy: 'correct' })).toBe('solved');
    expect(cardMark({ phase: 'resolved', resolvedBy: 'revealed' })).toBe('missed');
    expect(cardMark({ phase: 'retry_offered' })).toBe('tried');
    expect(cardMark({ phase: 'fresh' })).toBeNull();
    expect(attemptMark('correct')).toBe('solved');
    expect(attemptMark('omit')).toBeNull();
    expect(better('missed', 'solved')).toBe('solved');
    expect(better('solved', 'tried')).toBe('solved');
    expect(better(undefined, 'tried')).toBe('tried');
  });
});
