import { describe, expect, it } from 'vitest';
import { appendIds, assertIdxStable, IdxStabilityError } from '../src/idx';

describe('problem_idx is stable and append-only', () => {
  it('appends new ids after the current maximum without touching existing ones', () => {
    const { next, added } = appendIds({ a: 0, b: 1 }, ['a', 'c', 'b', 'd']);
    expect(next).toEqual({ a: 0, b: 1, c: 2, d: 3 });
    expect(added).toEqual(['c', 'd']);
  });

  it('fails when a mapping changes', () => {
    expect(() => assertIdxStable({ a: 0, b: 1 }, { a: 0, b: 2 }, 'prev')).toThrow(IdxStabilityError);
  });

  it('fails when a mapping disappears', () => {
    expect(() => assertIdxStable({ a: 0, b: 1 }, { a: 0 }, 'prev')).toThrow(/removed/);
  });

  it('fails when two ids share an idx', () => {
    expect(() => assertIdxStable({}, { a: 0, b: 0 }, 'prev')).toThrow(/used by both/);
  });

  it('accepts pure appends', () => {
    expect(() => assertIdxStable({ a: 0 }, { a: 0, b: 1 }, 'prev')).not.toThrow();
  });
});
