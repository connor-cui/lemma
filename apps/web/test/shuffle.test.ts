// The shuffler's pure core (apps/web/src/lib/shuffle.ts): pool decoding, AMC 10/12 dedupe, URL filters,
// the seeded no-repeat queue and the streak.
import { describe, expect, it } from 'vitest';
import {
  applyShuffle,
  DEFAULT_SHUFFLE,
  dedupe,
  draw,
  entriesFrom,
  forPool,
  freshState,
  type PoolMeta,
  type PoolRow,
  parseShuffle,
  peek,
  poolKey,
  record,
  seededShuffle,
  serializeShuffle,
} from '../src/lib/shuffle';

const META: PoolMeta = {
  families: ['amc10', 'amc12', 'aime'],
  labels: { 'amc10-2019b': '2019 AMC 10B (renamed)' },
  formats: { 'aime-2020i': 'short_answer' },
  tpl: { 'amc10-2019b': '2019_AMC_10B_Problems/Problem_{n}' },
  dupes: [['amc10-2019b-2', 'amc12-2019b-4']],
  years: [2019, 2020],
};
const row = (
  family: string,
  examId: string,
  year: number,
  n: number,
  topicMask: number,
  shown: number,
  hasText: boolean,
): PoolRow => ({
  family,
  examId,
  year,
  n,
  topicMask,
  shown,
  hasText,
  label: `${examId} label #${n}`,
});
const ROWS: PoolRow[] = [
  row('amc10', 'amc10-2019b', 2019, 1, 1, 1, true),
  row('amc10', 'amc10-2019b', 2019, 2, 2, 1.5, true),
  row('amc10', 'amc10-2019b', 2019, 3, 0, 2, false),
  row('amc12', 'amc12-2019b', 2019, 1, 1, 3, true),
  row('amc12', 'amc12-2019b', 2019, 4, 2, 3.5, true),
  row('aime', 'aime-2020i', 2020, 1, 4, 4, true),
  row('aime', 'aime-2020i', 2020, 2, 4, 5, true),
  row('orig', '', 0, 1, 0, 1, true),
];

describe('pool', () => {
  it('builds entries from bank rows: labels, formats, links; originals left out', () => {
    const e = entriesFrom(ROWS, META);
    expect(e).toHaveLength(7);
    expect(e[0]).toMatchObject({ id: 'amc10-2019b-1', label: '2019 AMC 10B (renamed)', format: 'mc5', d: 1 });
    expect(e[0]?.solutionUrl).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2019_AMC_10B_Problems/Problem_1',
    );
    expect(e[3]).toMatchObject({ label: 'amc12-2019b label', solutionUrl: null });
    expect(e[5]?.format).toBe('short_answer');
    expect(e[2]?.hasText).toBe(false);
  });

  it('dedupes AMC 10/12 shared problems, keeping the AMC 10 copy', () => {
    const ids = dedupe(entriesFrom(ROWS, META)).map((e) => e.id);
    expect(ids).toContain('amc10-2019b-2');
    expect(ids).not.toContain('amc12-2019b-4');
    expect(ids).toHaveLength(6);
  });

  it('filters by contest, year, number, topic, difficulty and text', () => {
    const all = dedupe(entriesFrom(ROWS, META));
    const bits = new Map([
      ['t0', 0],
      ['t1', 1],
    ]);
    const ids = (q: string) =>
      applyShuffle(all, parseShuffle(q, ['amc10', 'amc12', 'aime']), bits).map((e) => e.id);
    expect(ids('?c=aime')).toEqual(['aime-2020i-1', 'aime-2020i-2']);
    expect(ids('?c=amc10&text=0')).toHaveLength(3);
    expect(ids('?c=amc10')).toHaveLength(2);
    // The problem-number filter is gone; an old link's n= is ignored.
    expect(ids('?n=2-4')).toEqual(ids(''));
    expect(ids('?t=t0')).toEqual(['amc10-2019b-1', 'amc12-2019b-1']);
    expect(ids('?d=3-4')).toEqual(['amc12-2019b-1', 'aime-2020i-1']);
    expect(ids('?y=2020-')).toHaveLength(2);
  });

  it('round-trips filters through the URL; the pool key ignores "more of what I missed"', () => {
    const f = {
      ...DEFAULT_SHUFFLE,
      c: ['amc10', 'aime'],
      y: [2019, 2020] as [number, number],
      text: false,
      miss: true,
    };
    const qs = serializeShuffle(f);
    expect(qs).toBe('?c=amc10,aime&y=2019-2020&text=0&miss=1');
    expect(parseShuffle(`${qs}&n=1-5`, ['amc10', 'aime'])).toEqual(f);
    expect(parseShuffle(qs, ['amc10', 'aime'])).toEqual(f);
    expect(poolKey(f)).toBe(poolKey({ ...f, miss: false }));
    expect(serializeShuffle(DEFAULT_SHUFFLE)).toBe('');
  });
});

describe('queue', () => {
  const ids = Array.from({ length: 25 }, (_, i) => `p-${i + 1}`);

  it('is a seeded permutation', () => {
    expect(seededShuffle(ids, 7)).toEqual(seededShuffle(ids, 7));
    expect(seededShuffle(ids, 7)).not.toEqual(seededShuffle(ids, 8));
    expect([...seededShuffle(ids, 7)].sort()).toEqual([...ids].sort());
  });

  it('never repeats until the pool is exhausted, then starts a new round without an immediate repeat', () => {
    let s = forPool(freshState(12345), 'k');
    const out: string[] = [];
    for (let i = 0; i < 60; i++) {
      const next = peek(s, ids);
      const r = draw(s, ids, false);
      if (out.length % 25 !== 0 || out.length === 0) expect(r.id).toBe(next);
      s = r.state;
      out.push(r.id ?? '');
    }
    expect(new Set(out.slice(0, 25)).size).toBe(25);
    expect(new Set(out.slice(25, 50)).size).toBe(25);
    expect(out[25]).not.toBe(out[24]);
    expect(out[50]).not.toBe(out[49]);
  });

  it('survives a restore: the stored state continues the same order', () => {
    let s = forPool(freshState(99), 'k');
    for (let i = 0; i < 10; i++) s = draw(s, ids, false).state;
    const copy = JSON.parse(JSON.stringify(s));
    expect(draw(copy, ids, false).id).toBe(draw(s, ids, false).id);
  });

  it('a new pool starts its own round', () => {
    let s = forPool(freshState(1), 'a');
    s = draw(s, ids, false).state;
    const t = forPool(s, 'b');
    expect(t.seen).toEqual([]);
    expect(forPool(s, 'a')).toBe(s);
  });

  it('weights toward misses when asked', () => {
    let s = forPool(freshState(5), 'k');
    s = record(s, 'p-3', 'wrong');
    s = record(s, 'p-4', 'skip');
    let hits = 0;
    for (let i = 0; i < 200; i++) {
      const r = draw(s, ids, true);
      if (r.state.again && (r.id === 'p-3' || r.id === 'p-4')) hits++;
      s = { ...r.state, missed: ['p-3', 'p-4'] };
    }
    expect(hits).toBeGreaterThan(40);
    expect(hits).toBeLessThan(120);
  });

  it('empty pool draws nothing', () => {
    expect(draw(freshState(1), [], false).id).toBeNull();
  });
});

describe('streak', () => {
  it('counts solves, resets on a miss, leaves skips alone', () => {
    let s = freshState(1);
    s = record(s, 'a', 'correct');
    s = record(s, 'b', 'correct');
    expect(s.streak).toBe(2);
    s = record(s, 'c', 'skip');
    expect(s.streak).toBe(2);
    expect(s.missed).toEqual(['c']);
    s = record(s, 'd', 'wrong');
    expect(s.streak).toBe(0);
    expect(s.best).toBe(2);
    s = record(s, 'c', 'correct');
    expect(s.missed).toEqual(['d']);
  });
});

describe('subject filter (t=geo): every topic of the subject', async () => {
  const { topicFilterMask } = await import('../src/lib/shuffle');
  const bits = new Map([
    ['alg.linear', 0],
    ['geo.triangles', 14],
    ['geo.circles', 15],
    ['nt.primes', 10],
  ]);
  it('maps a subject prefix to all its topic bits, a topic to its bit, and ignores unknown values', () => {
    expect(topicFilterMask('geo', bits)).toBe((1 << 14) | (1 << 15));
    expect(topicFilterMask('geo.circles', bits)).toBe(1 << 15);
    expect(topicFilterMask('', bits)).toBeUndefined();
    expect(topicFilterMask('geo.nothing', bits)).toBeUndefined();
    expect(topicFilterMask('chem', bits)).toBeUndefined();
  });
});
