// AT-M1-04 (AIME "7" = "07" = "007") and mc5 letter grading (§6.9).
import { describe, expect, it } from 'vitest';
import { type AnswerKey, gradeAll, gradeOne, normalizeResponse, validateResponse } from '../src/index';

describe('int_0_999', () => {
  const key: AnswerKey = { format: 'int_0_999', answer: '7' };

  it('"7", "07" and "007" are equal', () => {
    expect(gradeOne(key, '7')).toBe(true);
    expect(gradeOne(key, '07')).toBe(true);
    expect(gradeOne(key, '007')).toBe(true);
    expect(gradeOne({ format: 'int_0_999', answer: '007' }, '7')).toBe(true);
    expect(gradeOne(key, ' 7 ')).toBe(true);
  });

  it('wrong values and zero', () => {
    expect(gradeOne(key, '70')).toBe(false);
    expect(gradeOne(key, '700')).toBe(false);
    expect(gradeOne({ format: 'int_0_999', answer: '0' }, '000')).toBe(true);
    expect(normalizeResponse('int_0_999', '000')).toBe('0');
    expect(normalizeResponse('int_0_999', '999')).toBe('999');
  });

  it('blank is null; invalid input is rejected and grades as blank', () => {
    expect(gradeOne(key, '')).toBeNull();
    expect(gradeOne(key, '   ')).toBeNull();
    expect(gradeOne(key, null)).toBeNull();
    expect(validateResponse('int_0_999', '1000')).toEqual({ ok: false, reason: 'int_range' });
    expect(validateResponse('int_0_999', '-7')).toEqual({ ok: false, reason: 'int_range' });
    expect(validateResponse('int_0_999', '7.0')).toEqual({ ok: false, reason: 'int_range' });
    expect(validateResponse('int_0_999', '')).toEqual({ ok: true, value: null });
    expect(gradeOne(key, 'abc')).toBeNull();
  });
});

describe('mc5', () => {
  const key: AnswerKey = { format: 'mc5', answer: 'C' };

  it('letters grade case-insensitively, with optional parentheses', () => {
    expect(gradeOne(key, 'C')).toBe(true);
    expect(gradeOne(key, 'c')).toBe(true);
    expect(gradeOne(key, '(C)')).toBe(true);
    expect(gradeOne(key, ' (c) ')).toBe(true);
    for (const wrong of ['A', 'B', 'D', 'E']) expect(gradeOne(key, wrong)).toBe(false);
  });

  it('invalid letters are rejected; blank is null', () => {
    expect(validateResponse('mc5', 'F')).toEqual({ ok: false, reason: 'mc5_letter' });
    expect(validateResponse('mc5', 'AB')).toEqual({ ok: false, reason: 'mc5_letter' });
    expect(gradeOne(key, '')).toBeNull();
    expect(gradeOne(key, undefined)).toBeNull();
  });

  it('accepted alternatives', () => {
    const k: AnswerKey = { format: 'mc5', answer: 'B', accepted: ['D'] };
    expect(gradeOne(k, 'B')).toBe(true);
    expect(gradeOne(k, 'd')).toBe(true);
    expect(gradeOne(k, 'A')).toBe(false);
  });

  it('gradeAll keeps order and blanks', () => {
    const keys: AnswerKey[] = [
      { format: 'mc5', answer: 'A' },
      { format: 'mc5', answer: 'B' },
      { format: 'mc5', answer: 'C' },
    ];
    expect(gradeAll(keys, ['a', null, 'D'])).toEqual([true, null, false]);
  });
});
