// AT-M1-12 (attempt record per §8.3) and AT-M1-22 (quick log: self_report, s = 0.5, never clean).
import { describe, expect, it } from 'vitest';
import {
  type AttemptContext,
  type AttemptEvent,
  capWallClock,
  classifyOutcome,
  isClean,
  recordAttempt,
  timingModeFor,
} from '../src/index';

const onScreen: AttemptContext = { format: 'mc5', source: 'on_screen', timeMs: 60_000, firstEver: true };
const examSheet: AttemptContext = {
  format: 'mc5',
  source: 'exam_sheet',
  timeMs: 75 * 60_000,
  answeredAtMs: 30 * 60_000,
  firstEver: true,
};

type Row = {
  name: string;
  event: AttemptEvent;
  ctx?: AttemptContext;
  outcome: string;
  y: number | null;
  s: number;
  is_first: boolean;
  is_clean: boolean;
  source?: string;
  timing_mode?: string;
  extra?: Record<string, unknown>;
};

// One row per line of the §8.3 table (plus the split rows the table lists with "/").
const table: Row[] = [
  {
    name: 'correct, no hint',
    event: { kind: 'answer', correct: true },
    outcome: 'correct',
    y: 1,
    s: 1,
    is_first: true,
    is_clean: true,
  },
  {
    name: 'correct after Tier O hint 1',
    event: { kind: 'answer', correct: true, hintsUsed: 1 },
    outcome: 'correct',
    y: 0.7,
    s: 1,
    is_first: true,
    is_clean: false,
    extra: { hints_used: 1 },
  },
  {
    name: 'correct after Tier O hint 2',
    event: { kind: 'answer', correct: true, hintsUsed: 2 },
    outcome: 'correct',
    y: 0.4,
    s: 1,
    is_first: true,
    is_clean: false,
    extra: { hints_used: 2 },
  },
  {
    name: 'wrong (first attempt)',
    event: { kind: 'answer', correct: false },
    outcome: 'wrong',
    y: 0,
    s: 1,
    is_first: true,
    is_clean: true,
  },
  {
    name: 'retry correct',
    event: { kind: 'answer', correct: true, retry: true },
    outcome: 'correct',
    y: 1,
    s: 0.5,
    is_first: false,
    is_clean: false,
    extra: { c: 0.25 },
  },
  {
    name: 'retry correct after technique hint',
    event: { kind: 'answer', correct: true, retry: true, techniqueHint: true },
    outcome: 'correct',
    y: 0.7,
    s: 0.5,
    is_first: false,
    is_clean: false,
    extra: { hints_used: 1, technique_hint: true, c: 0.25 },
  },
  {
    name: 'retry wrong',
    event: { kind: 'answer', correct: false, retry: true },
    outcome: 'wrong',
    y: 0,
    s: 0.5,
    is_first: false,
    is_clean: false,
  },
  {
    name: 'exam blank (AMC)',
    event: { kind: 'exam_blank' },
    ctx: examSheet,
    outcome: 'omit',
    y: null,
    s: 0,
    is_first: true,
    // Omits enter calibration as two bounds (§7.4), so a first, timed exam-sheet blank is clean.
    is_clean: true,
    source: 'exam_sheet',
    timing_mode: 'exam_total',
    extra: { answered_at_ms: 30 * 60_000 },
  },
  {
    name: 'answer viewed before answering',
    event: { kind: 'revealed' },
    outcome: 'revealed',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'I saw the answer first',
    event: { kind: 'revealed', sawAnswerFirst: true },
    outcome: 'revealed',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
    extra: { saw_answer_first: true },
  },
  {
    name: 'skip < 30 s',
    event: { kind: 'skip', elapsedMs: 29_999 },
    outcome: 'skip',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: "couldn't find it",
    event: { kind: 'unavailable' },
    outcome: 'unavailable',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'skip ≥ 30 s',
    event: { kind: 'skip', elapsedMs: 30_000 },
    outcome: 'skip',
    y: 0,
    s: 0.5,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'too hard',
    event: { kind: 'too_hard' },
    outcome: 'too_hard',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'too easy',
    event: { kind: 'too_easy' },
    outcome: 'too_easy',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'served, never answered',
    event: { kind: 'abandoned' },
    outcome: 'abandoned',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'timed out',
    event: { kind: 'timeout' },
    outcome: 'timeout',
    y: null,
    s: 0,
    is_first: true,
    is_clean: false,
  },
  {
    name: 'quick log ✓',
    event: { kind: 'quick_log', mark: 'correct' },
    outcome: 'correct',
    y: 1,
    s: 0.5,
    is_first: true,
    is_clean: false,
    source: 'self_report',
    timing_mode: 'none',
  },
  {
    name: 'quick log ✕',
    event: { kind: 'quick_log', mark: 'wrong' },
    outcome: 'wrong',
    y: 0,
    s: 0.5,
    is_first: true,
    is_clean: false,
    source: 'self_report',
    timing_mode: 'none',
  },
  {
    name: 'quick log blank',
    event: { kind: 'quick_log', mark: 'blank' },
    outcome: 'omit',
    y: null,
    s: 0.5,
    is_first: true,
    is_clean: false,
    source: 'self_report',
    timing_mode: 'none',
  },
];

describe('§8.3 outcome table (AT-M1-12)', () => {
  for (const row of table) {
    it(row.name, () => {
      const ctx = row.ctx ?? onScreen;
      const rec = recordAttempt(row.event, ctx);
      expect(rec).not.toBeNull();
      expect(rec).toMatchObject({
        outcome: row.outcome,
        y: row.y,
        s: row.s,
        is_first: row.is_first,
        is_clean: row.is_clean,
        source: row.source ?? ctx.source,
        timing_mode: row.timing_mode ?? timingModeFor(ctx.source),
        ...row.extra,
      });
    });
  }

  it('Show answer after a miss logs no new row', () => {
    expect(recordAttempt({ kind: 'show_answer_after_miss' }, onScreen)).toBeNull();
    expect(classifyOutcome({ kind: 'show_answer_after_miss' })).toBeNull();
  });

  it('AIME retry keeps the guessing floor at 0', () => {
    const rec = recordAttempt(
      { kind: 'answer', correct: true, retry: true },
      { ...onScreen, format: 'int_0_999' },
    );
    expect(rec?.c).toBe(0);
    expect(recordAttempt({ kind: 'answer', correct: true }, onScreen)?.c).toBe(0.2);
  });
});

describe('clean conditions (§8.3)', () => {
  const correct: AttemptEvent = { kind: 'answer', correct: true };

  it('re-attempts (not first ever) are s = 0.5 and never clean', () => {
    const rec = recordAttempt(correct, { ...onScreen, firstEver: false });
    expect(rec).toMatchObject({ s: 0.5, is_first: false, is_clean: false });
  });

  it('time floor: 20 s for visible_active and wall_clock', () => {
    expect(recordAttempt(correct, { ...onScreen, timeMs: 19_999 })?.is_clean).toBe(false);
    expect(recordAttempt(correct, { ...onScreen, timeMs: 20_000 })?.is_clean).toBe(true);
    expect(recordAttempt(correct, { ...onScreen, timeMs: null })?.is_clean).toBe(false);
    const ws: AttemptContext = {
      format: 'mc5',
      source: 'worksheet',
      timingMode: 'wall_clock',
      firstEver: true,
    };
    expect(recordAttempt(correct, { ...ws, timeMs: 19_999 })?.is_clean).toBe(false);
    expect(recordAttempt(correct, { ...ws, timeMs: 20_000 })?.is_clean).toBe(true);
  });

  it('time floor: exam sheet total ≥ 10 minutes', () => {
    expect(recordAttempt(correct, { ...examSheet, timeMs: 10 * 60_000 - 1 })?.is_clean).toBe(false);
    expect(recordAttempt(correct, { ...examSheet, timeMs: 10 * 60_000 })?.is_clean).toBe(true);
  });

  it('worksheet without Start (timing none) is not clean', () => {
    const rec = recordAttempt(correct, {
      format: 'mc5',
      source: 'worksheet',
      timeMs: 90_000,
      firstEver: true,
    });
    expect(rec).toMatchObject({ timing_mode: 'none', time_ms: null, is_clean: false });
  });

  it('wall-clock time is capped at 30 minutes', () => {
    const rec = recordAttempt(correct, {
      format: 'mc5',
      source: 'worksheet',
      timingMode: 'wall_clock',
      timeMs: 45 * 60_000,
      firstEver: true,
    });
    expect(rec?.time_ms).toBe(30 * 60_000);
    expect(capWallClock(-5)).toBe(0);
  });

  it('web_pointer and self_report are never clean', () => {
    const web = recordAttempt(correct, {
      format: 'mc5',
      source: 'web_pointer',
      timeMs: 75 * 60_000,
      firstEver: true,
    });
    expect(web).toMatchObject({ timing_mode: 'exam_total', is_clean: false });
    const self = recordAttempt(correct, {
      format: 'mc5',
      source: 'self_report',
      timeMs: 60_000,
      firstEver: true,
    });
    expect(self?.is_clean).toBe(false);
  });

  it('pdf_viewer: clean unless the file has solution markers', () => {
    const pdf: AttemptContext = { format: 'mc5', source: 'pdf_viewer', timeMs: 60_000, firstEver: true };
    expect(recordAttempt(correct, pdf)).toMatchObject({ timing_mode: 'visible_active', is_clean: true });
    expect(recordAttempt(correct, { ...pdf, pdfHasSolutionMarkers: true })?.is_clean).toBe(false);
  });

  it('solution viewed before or I saw the answer first: not clean', () => {
    expect(recordAttempt(correct, { ...onScreen, solutionViewedBefore: true })?.is_clean).toBe(false);
    expect(recordAttempt(correct, { ...onScreen, sawAnswerFirst: true })?.is_clean).toBe(false);
  });

  it('isClean rejects non-response outcomes even when every other condition holds', () => {
    const base = {
      is_first: true,
      hints_used: 0,
      technique_hint: false,
      solution_viewed_before: false,
      saw_answer_first: false,
      source: 'on_screen' as const,
      timing_mode: 'visible_active' as const,
      time_ms: 60_000,
    };
    for (const outcome of [
      'skip',
      'timeout',
      'revealed',
      'too_hard',
      'too_easy',
      'abandoned',
      'unavailable',
    ] as const) {
      expect(isClean({ ...base, outcome })).toBe(false);
    }
    expect(isClean({ ...base, outcome: 'correct' })).toBe(true);
  });

  it('default timing per source', () => {
    expect(timingModeFor('on_screen')).toBe('visible_active');
    expect(timingModeFor('pdf_viewer')).toBe('visible_active');
    expect(timingModeFor('exam_sheet')).toBe('exam_total');
    expect(timingModeFor('worksheet')).toBe('none');
    expect(timingModeFor('worksheet', { startTapped: true })).toBe('wall_clock');
    expect(timingModeFor('self_report')).toBe('none');
    expect(timingModeFor('web_pointer')).toBe('exam_total');
  });
});
