// Round-B fixes in core: own-position equivalents (UI-B-07, GRD-B-15), full-width folding (GRD-B-14),
// duplicate JSON keys (GRD-B-12), one rework per row (GRD-B-06) and exam-sheet timing (GRD-B-07).
import { describe, expect, it } from 'vitest';
import {
  CONTESTS,
  type Contest,
  changedAfterTimeUp,
  displayForState,
  duplicateJsonKey,
  examRowEvent,
  examTotalMs,
  foldFullWidth,
  openReworkTargets,
  positionEquivalent,
  positionEquivalents,
  positionPriorD,
  priorEquivalents,
  type RatingState,
  REWORK_REVEAL,
  recordAttempt,
  validateResponse,
} from '../src/index';

const tables = priorEquivalents();
const t = (c: Contest) => tables.find((x) => x.contest === c) ?? { contest: c, n: [], d: [] };

describe('position equivalents next to an item never contradict its row (UI-B-07)', () => {
  it("the reviewer's rows: #25 is not 'above AMC 10 #25'; rough #4 is not 'about AMC 10 #6'", () => {
    const top = (t('amc10').d.at(-1) ?? 0) + 0.5;
    expect(positionEquivalent(top, t('amc10'))).toBe('above AMC 10 #25');
    expect(positionEquivalent(top, t('amc10'), { contest: 'amc10', n: 25, state: 'early' })).toBe(
      'about AMC 10 #25',
    );
    // A rough D is the position prior, shown rounded to 0.5: d 1.325 shows 1.5, which maps to #6.
    const shown = displayForState(1.325, 'rough');
    expect(positionEquivalent(shown, t('amc10'))).toBe('about AMC 10 #6');
    expect(positionEquivalent(shown, t('amc10'), { contest: 'amc10', n: 4, state: 'rough' })).toBe(
      'about AMC 10 #4',
    );
    // Another contest's table is unaffected by `own`.
    expect(positionEquivalent(top, t('amc8'), { contest: 'amc10', n: 25, state: 'early' })).toBe(
      positionEquivalent(top, t('amc8')),
    );
  });

  it('for every contest, position, shown D and state: never "above"/"below" for the own contest', () => {
    const states: RatingState[] = ['rough', 'early', 'solid'];
    for (const c of Object.keys(CONTESTS) as Contest[]) {
      for (let n = 1; n <= CONTESTS[c].nProblems; n++) {
        for (let k = 0; k <= 100; k++) {
          const raw = -1 + k * 0.1;
          for (const state of states) {
            const shown = displayForState(raw, state);
            const own = { contest: c, n, state };
            const text = positionEquivalent(shown, t(c), own);
            expect(text).toMatch(new RegExp(`^about ${CONTESTS[c].label} #\\d+$`));
            if (state === 'rough') expect(text).toBe(`about ${CONTESTS[c].label} #${n}`);
            expect(positionEquivalents(shown, tables, own).startsWith(`about ${CONTESTS[c].label} #`)).toBe(
              true,
            );
          }
        }
      }
    }
  });

  it('the multi-contest line (§7.8, GRD-B-15) puts the own contest first', () => {
    const d = positionPriorD('amc12', 9);
    expect(positionEquivalents(d, tables)).toBe('about AMC 10 #16 / AMC 12 #9 / AIME #2');
    expect(positionEquivalents(d, tables, { contest: 'amc12', n: 9, state: 'early' })).toBe(
      'about AMC 12 #9 / AMC 10 #16 / AIME #2',
    );
    // Rough: the own contest reads the item's own number even when the shown D is rounded away.
    expect(
      positionEquivalents(displayForState(d, 'rough'), tables, { contest: 'amc12', n: 9, state: 'rough' }),
    ).toMatch(/^about AMC 12 #9( \/|$)/);
  });
});

describe('full-width folding instead of NFKC (GRD-B-14)', () => {
  it('folds IME full-width forms only', () => {
    expect(foldFullWidth('１２')).toBe('12');
    expect(foldFullWidth('（ｃ）')).toBe('(c)');
    expect(foldFullWidth('　７　')).toBe(' 7 ');
    expect(foldFullWidth(null)).toBeNull();
    expect(validateResponse('int_0_999', foldFullWidth('０７'))).toEqual({ ok: true, value: '7' });
    expect(validateResponse('mc5', foldFullWidth('Ｃ'))).toEqual({ ok: true, value: 'C' });
  });

  it.each([
    ['⑦', 'int_0_999'],
    ['⁷', 'int_0_999'],
    ['𝟕', 'int_0_999'],
    ['㉗', 'int_0_999'],
    ['Ⅽ', 'mc5'],
    ['Ⓒ', 'mc5'],
    ['⒞', 'mc5'],
  ] as const)('%s is no longer an answer', (raw, format) => {
    expect(foldFullWidth(raw)).toBe(raw);
    expect(validateResponse(format, foldFullWidth(raw)).ok).toBe(false);
  });
});

describe('duplicate JSON keys (GRD-B-12)', () => {
  it.each([
    ['{"reveal":false,"reveal":true,"items":[]}', 'reveal'],
    ['{"level":5,"level":2}', 'level'],
    ['{"items":[{"problem_id":"a","problem_id":"b"}]}', 'problem_id'],
    ['{"a":1,"\\u0061":2}', 'a'],
    ['{ "a" : 1 , "a" : 2 }', 'a'],
  ])('%s → %s', (text, key) => {
    expect(duplicateJsonKey(text)).toBe(key);
  });

  it.each([
    '{"items":[{"a":1},{"a":2}],"a":3}',
    '{"a":{"b":1},"b":2}',
    '{"a":"}\\"{,\\"a\\":","b":["a","a"]}',
    '[1,2,{"x":[{"x":1}]}]',
    '{"__proto__":1,"constructor":2}',
    'not json',
    '',
  ])('no duplicate in %s', (text) => {
    expect(duplicateJsonKey(text)).toBeNull();
  });

  it('is iterative: 100,000 levels do not overflow', () => {
    const deep = `${'{"a":'.repeat(100_000)}1${'}'.repeat(100_000)}`;
    expect(duplicateJsonKey(deep)).toBeNull();
    expect(duplicateJsonKey(`${'['.repeat(100_000)}${']'.repeat(100_000)}`)).toBeNull();
  });
});

describe('one rework per row (GRD-B-06)', () => {
  const results = [true, false, null, false, false];
  it('a ✕ row reworked and graded is closed; a blank rework or no rework keeps it open', () => {
    expect(openReworkTargets(results, {})).toEqual([1, 3, 4]);
    expect(
      openReworkTargets(results, {
        '2': { correct: false },
        '4': { correct: null },
        '5': { correct: true },
      }),
    ).toEqual([3]);
    // A revealed answer closes a row too.
    expect(openReworkTargets(results, {}, { '4': 'C' })).toEqual([1, 4]);
    expect(REWORK_REVEAL).toBe(true);
  });
});

describe('exam-sheet timing (GRD-B-07)', () => {
  const H = 3_600_000;
  it('a timed sheet resumed the next day logs at most its limit', () => {
    expect(examTotalMs({ startedAt: 0, submittedAt: 24 * H, limitMs: 75 * 60_000 })).toBe(75 * 60_000);
    expect(examTotalMs({ startedAt: 0, submittedAt: 30 * 60_000, limitMs: 75 * 60_000 })).toBe(30 * 60_000);
  });

  it('practice uses tracked visible time when present, else wall time', () => {
    expect(examTotalMs({ startedAt: 0, submittedAt: 24 * H, limitMs: null, activeMs: 50 * 60_000 })).toBe(
      50 * 60_000,
    );
    expect(examTotalMs({ startedAt: 0, submittedAt: 24 * H, limitMs: null })).toBe(24 * H);
    expect(examTotalMs({ startedAt: 10, submittedAt: 5, limitMs: null, activeMs: 99 })).toBe(0);
  });

  it('rows changed after time is up log timeout, which is never clean', () => {
    const limitMs = 75 * 60_000;
    expect(changedAfterTimeUp(limitMs + 1, limitMs)).toBe(true);
    expect(changedAfterTimeUp(limitMs, limitMs)).toBe(false);
    expect(changedAfterTimeUp(limitMs + 1, null)).toBe(false);
    expect(examRowEvent(true, { answeredAtMs: limitMs + 5_000, limitMs })).toEqual({ kind: 'timeout' });
    expect(examRowEvent(true, { answeredAtMs: 60_000, limitMs })).toEqual({ kind: 'answer', correct: true });
    expect(examRowEvent(null, { answeredAtMs: null, limitMs })).toEqual({ kind: 'exam_blank' });
    expect(examRowEvent(false, { answeredAtMs: limitMs + 1, limitMs: null })).toEqual({
      kind: 'answer',
      correct: false,
    });
    const rec = recordAttempt(examRowEvent(true, { answeredAtMs: limitMs + 5_000, limitMs }), {
      format: 'mc5',
      source: 'exam_sheet',
      timingMode: 'exam_total',
      timeMs: limitMs,
      answeredAtMs: limitMs + 5_000,
      firstEver: true,
    });
    expect(rec).toMatchObject({ outcome: 'timeout', is_clean: false, y: null, s: 0 });
  });
});
