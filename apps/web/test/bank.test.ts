// Bank index decoding and URL facets (§9.4.7, AT-M1-11 logic), statement splitting and routes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { displayForState } from '@trainer/core/difficulty/scale';
import { afterAll, describe, expect, it } from 'vitest';
import {
  applyFilters,
  bestRemoval,
  dDivisor,
  decodeFamily,
  type Family,
  parseFilters,
  parseRange,
  serializeFilters,
  sortRows,
  type Tuple,
} from '../src/lib/bank';
import { bandHref, bandRange, bins, equivRange, mergePairs } from '../src/lib/curve';
import { examLabel, examPath, splitExamId } from '../src/lib/routes';
import { splitStatement } from '../src/lib/statement';
import { fixtureBuild } from './fixture-data';

// The fixture library, built into a scratch directory (not src/data/generated, which holds the real
// library since M2), so these counts never depend on what the site was last built from.
const fx = await fixtureBuild();
afterAll(() => fx.cleanup());
const meta = fx.json<{ idx_version: string }>('meta.json');
const taxonomy = fx.json<{ topics: { id: string; bit: number }[]; tuple: string[] }>('taxonomy.json');
const problemsJson = fx.json<{ idx: number; difficulty: { d: number; state: string } }[]>('problems.json');
const examsJson =
  fx.json<{ problems: { idx: number; difficulty: { d: number; state: string } }[] }[]>('exams.json');
const idxDir = join(fx.publicDir, 'idx', meta.idx_version);
const rows = (['amc8', 'amc10', 'amc12', 'aime', 'orig'] as Family[]).flatMap((f) =>
  decodeFamily(f, JSON.parse(readFileSync(join(idxDir, `${f}.json`), 'utf8')) as Tuple[], taxonomy.tuple[6]),
);
const bits = new Map(taxonomy.topics.map((t) => [t.id, t.bit]));

describe('bank index', () => {
  it('decodes the fixture families with labels and links', () => {
    const aime3 = rows.find((r) => r.family === 'aime' && r.n === 3);
    expect(aime3?.label).toBe('2024 AIME I #3');
    expect(aime3?.href).toBe('/exams/aime/2024i#p3');
    expect(aime3?.onScreen).toBe(false);
    const o1 = rows.find((r) => r.family === 'orig' && r.n === 1);
    expect(o1?.label).toBe('Original problem 1');
    expect(o1?.href).toBe('/p/o-0001');
    expect(o1?.onScreen).toBe(true);
    expect(o1?.hasDiagram).toBe(true);
  });

  // The M1 exams only (y=2000-): M2 adds the synthetic 1999 Tier C fixtures.
  it('c=aime&n=1-5 matches the fixture count', () => {
    expect(applyFilters(rows, parseFilters('?c=aime&n=1-5&y=2000-'), bits)).toHaveLength(5);
    expect(applyFilters(rows, parseFilters('?c=aime,amc10&n=1-5&y=2000-'), bits)).toHaveLength(10);
  });

  it('parses and re-serializes every facet in the §9.4.7 order', () => {
    const q =
      '?c=amc10,amc12&y=2012-2024&n=16-25&t=comb.counting&d=3-5&q=solid&dg=1&w=copy&sort=d_asc&page=2';
    const f = parseFilters(q);
    expect(f.c).toEqual(['amc10', 'amc12']);
    expect(f.y).toEqual([2012, 2024]);
    expect(f.d).toEqual([3, 5]);
    expect(serializeFilters(f)).toBe(q);
    expect(parseRange('-5')).toEqual([null, 5]);
    expect(parseRange('16-')).toEqual([16, null]);
    expect(serializeFilters(parseFilters(''))).toBe('');
  });

  it('topic Any/All, figure, surface and difficulty facets', () => {
    const fig = applyFilters(rows, parseFilters('?dg=1'), bits);
    expect(fig.every((r) => r.hasDiagram)).toBe(true);
    expect(applyFilters(rows, parseFilters('?w=here'), bits).every((r) => r.onScreen)).toBe(true);
    const any = applyFilters(rows, parseFilters('?t=geo.area,geo.polygons'), bits).length;
    const all = applyFilters(rows, parseFilters('?t=geo.area,geo.polygons&tm=all'), bits).length;
    expect(all).toBeLessThanOrEqual(any);
    expect(applyFilters(rows, parseFilters('?d=0-1'), bits).every((r) => r.shown <= 1)).toBe(true);
  });

  it('suggests the removal that recovers the most', () => {
    // The M1 exams only (y=2000-): M2 adds the synthetic 1999 Tier C fixtures.
    const f = parseFilters('?c=aime&d=9-10&y=2000-');
    expect(applyFilters(rows, f, bits)).toHaveLength(0);
    expect(bestRemoval(rows, f, bits)).toEqual({ key: 'd', count: 15 });
  });

  it('sorts by contest order or difficulty', () => {
    const asc = sortRows(rows, 'd_asc');
    for (let i = 1; i < asc.length; i++) expect((asc[i]?.d ?? 0) >= (asc[i - 1]?.d ?? 0)).toBe(true);
    expect(sortRows(rows, 'contest')[0]?.family).toBe('amc10');
  });
});

describe('displayed D is the one value everything uses (round-A rule 1, GRD-A-02)', () => {
  it('each row carries displayForState(d, state)', () => {
    for (const r of rows) expect(r.shown).toBe(displayForState(r.d, r.state));
  });

  it('every curve bin and its bank link select exactly the same rows', () => {
    const fine = bins(rows);
    const coarse = mergePairs(fine);
    for (const b of [...fine, ...coarse]) {
      const [lo, hi] = bandRange(b.lo, b.hi);
      const href = bandHref(b.lo, b.hi);
      const viaLink = applyFilters(rows, parseFilters(href.slice(href.indexOf('?'))), bits);
      expect(viaLink.length, `${b.lo}-${b.hi} -> ${href}`).toBe(b.count);
      for (const r of viaLink) expect(r.shown >= lo && r.shown <= hi).toBe(true);
    }
    expect(fine.reduce((a, b) => a + b.count, 0)).toBe(rows.length);
  });

  it('bins a rough item at its badge value, not its raw D', () => {
    const item = { d: 1.3, state: 'rough' as const };
    const shown = displayForState(item.d, item.state);
    const bin = bins([item]).find((x) => x.count === 1);
    expect(bin?.lo).toBe(Math.floor(shown / 0.5) * 0.5);
  });

  it('swaps an inverted range instead of matching nothing (UI-A-11)', () => {
    const fwd = applyFilters(rows, parseFilters('?d=1-3'), bits).length;
    expect(fwd).toBeGreaterThan(0);
    expect(applyFilters(rows, parseFilters('?d=3-1'), bits).length).toBe(fwd);
  });
});

describe('statement and routes', () => {
  it('splits on diagram anchors and inserts the pieces verbatim (REN-A-03)', () => {
    const math =
      '<div class="math-display" tabindex="0" role="group" aria-label="Equation (scrolls sideways if wide)">x</div>';
    const html = `<p>A</p><div class="diagram-anchor" data-diagram="1"></div><p>B</p>${math}`;
    const parts = splitStatement(html);
    expect(parts.map((p) => p.kind)).toEqual(['html', 'diagram', 'html']);
    expect(parts[1]).toEqual({ kind: 'diagram', n: 1 });
    expect(parts[0]).toEqual({ kind: 'html', html: '<p>A</p>' });
    expect(parts[2]).toEqual({ kind: 'html', html: `<p>B</p>${math}` });
    // Re-joining the pieces with the anchors gives back the input byte for byte.
    const plain = '<p>x</p><div class="math-display">y</div>';
    expect(splitStatement(plain)).toEqual([{ kind: 'html', html: plain }]);
  });

  it('maps exam ids to routes and labels', () => {
    expect(splitExamId('amc10-2021fa')).toEqual({ contest: 'amc10', exam: '2021fa' });
    expect(examPath('aime-2024ii')).toBe('/exams/aime/2024ii');
    expect(examLabel('amc10', 2023, 'a')).toBe('2023 AMC 10A');
    expect(examLabel('aime', 2024, 'i')).toBe('2024 AIME I');
    expect(examLabel('amc10', 2021, 'fa')).toBe('2021 AMC 10 Fall A');
    expect(examLabel('amc12', 2001, '')).toBe('2001 AMC 12');
  });

  it('position ranges read "about AMC 10 #a–b" and say below/above outside the table', () => {
    const t = { contest: 'amc10' as const, n: [1, 2, 3], d: [1, 2, 3] };
    expect(equivRange(1, 2, t)).toBe('about AMC 10 #1–2');
    expect(equivRange(0, 0.5, t)).toBe('below AMC 10 #1');
    expect(equivRange(4, 5, t)).toBe('above AMC 10 #3');
  });
});

// CONTRACTS round-B rule 1 (GRD-B-03): the index carries dMilli = round(d × 1000) of the stored D, so the
// bank decodes exactly the D the pages use and rounds it once.
describe('bank index D (dMilli)', () => {
  it('names the D field dMilli in taxonomy.json (waits on the pipeline rebuild)', () => {
    expect(taxonomy.tuple[6]).toBe('dMilli');
  });

  it('decodes D as dMilli / 1000 and rounds it once for display', () => {
    const t: Tuple = [7, 0, 0, 3, 0, 0, 125, 2, 4];
    const [r] = decodeFamily('orig', [t]);
    expect(r?.d).toBe(0.125);
    // 0.125 solid shows 0.0 on the page (ties to even); the old d20 grid rounded it up to 0.25.
    expect(r?.shown).toBe(displayForState(0.125, 'solid'));
    expect(dDivisor('dMilli')).toBe(1000);
    expect(dDivisor('d20')).toBe(20);
    expect(() => dDivisor('d10')).toThrow();
  });

  it('every bank row has exactly the stored D of problems.json / exams.json (waits on the pipeline rebuild)', () => {
    const stored = new Map<number, { d: number; state: string }>();
    for (const p of problemsJson) stored.set(p.idx, p.difficulty);
    for (const e of examsJson) for (const p of e.problems) stored.set(p.idx, p.difficulty);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      const s = stored.get(r.idx);
      expect(s, `idx ${r.idx}`).toBeDefined();
      expect(r.d, `idx ${r.idx}`).toBe(s?.d);
      expect(r.state).toBe(s?.state);
      expect(r.shown).toBe(displayForState(s?.d ?? 0, r.state));
    }
  });
});
