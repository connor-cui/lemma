import { describe, expect, it } from 'vitest';
import { checkBoundaries, FIXTURE_NAMES, loadFixture, warningKeys } from '../scripts/truth-check';
import { DETECTOR_VERSION, detect } from '../src/detect';
import type { PageText, TextItemLite } from '../src/types';

describe('detect() against the synthetic text layers', () => {
  for (const name of FIXTURE_NAMES) {
    it(`${name}: status, warnings, markers and boundaries match the ground truth`, () => {
      const { layer, truth } = loadFixture(name);
      const r = detect(layer.pages, { expected: truth.n });
      expect(r.detector_version).toBe(DETECTOR_VERSION);
      expect(r.status).toBe(truth.expected.status);
      expect(r.has_solution_markers).toBe(truth.expected.has_solution_markers);
      if (r.status !== 'failed') expect(warningKeys(r)).toEqual([...truth.expected.warnings].sort());
      const b = checkBoundaries(r, truth);
      expect(b.wrong).toEqual([]);
      const inText = truth.problems.filter((p) => p.number_in_text).length;
      expect(b.correct.length).toBe(inText);
      expect(r.crops.length).toBe(truth.n);
    });
  }

  it('infers the problem count and format when not told', () => {
    const { layer } = loadFixture('synthetic-aime');
    const r = detect(layer.pages);
    expect(r.expected).toBe(15);
    expect(r.format).toBe('int');
    const amc = detect(loadFixture('synthetic-single').layer.pages);
    expect(amc.expected).toBe(25);
    expect(amc.format).toBe('mc5');
  });

  it('finds two columns and drops the repeated header and footer', () => {
    const r = detect(loadFixture('synthetic-two-column').layer.pages, { expected: 25 });
    expect(r.pages.map((p) => p.columns)).toEqual([1, 2, 2, 2]);
    expect(r.pages.every((p) => p.header_footer_lines === 2)).toBe(true);
    // Problem 10 crosses a page break: two or more segments on consecutive pages.
    const c10 = r.crops[9] ?? [];
    expect(new Set(c10.map((s) => s.page)).size).toBeGreaterThan(1);
  });

  it('marks the scanned-like file failed so the manual-box fallback takes over', () => {
    const r = detect(loadFixture('synthetic-scanned').layer.pages, { expected: 25 });
    expect(r.status).toBe('failed');
    expect(r.crops.every((c) => c === null)).toBe(true);
    expect(r.missing.length).toBe(25);
  });
});

/* Small hand-built layers for the edge cases. */
const item = (str: string, x: number, y: number, size = 11): TextItemLite => ({
  str,
  transform: [size, 0, 0, size, x, y],
  width: str.length * size * 0.45,
  height: size,
  hasEOL: false,
});

function page(n: number, lines: [string, number, number][]): PageText {
  return { page: n, view: [0, 0, 612, 792], items: lines.map(([s, x, y]) => item(s, x, y)) };
}

function simpleBooklet(n: number, extra: (k: number) => [string, number, number][] = () => []): PageText[] {
  const lines: [string, number, number][] = [];
  let y = 740;
  for (let k = 1; k <= n; k++) {
    lines.push([`${k}.`, 54, y], [`Placeholder statement for problem ${k} in a test layer.`, 72, y]);
    y -= 14;
    lines.push(...extra(k).map(([s, x, dy]) => [s, x, y - dy] as [string, number, number]));
    lines.push(['(A) 1 (B) 2 (C) 3 (D) 4 (E) 5', 72, y - 14]);
    y -= 44;
  }
  return [page(1, lines)];
}

describe('detect() edge cases', () => {
  it('accepts a clean list', () => {
    const r = detect(simpleBooklet(10), { expected: 10 });
    expect(r.status).toBe('accepted');
    expect(r.found).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const c3 = r.crops[2]?.[0];
    expect(c3?.y1).toBeCloseTo(740 - 2 * 58 + 11 + 6, 5);
    expect(c3?.y0).toBeCloseTo(740 - 3 * 58 + 11 + 6, 5);
  });

  it('flags an unpunctuated duplicate as resolved but a punctuated one as ambiguous', () => {
    // "4 apples" at the left edge inside problem 4: the real "4." wins and the file stays accepted.
    const soft = detect(
      simpleBooklet(6, (k) => (k === 4 ? [['4 apples are left over.', 54, 0]] : [])),
      {
        expected: 6,
      },
    );
    expect(soft.status).toBe('accepted');
    // A second "4." inside problem 4 makes the boundary ambiguous.
    const hard = detect(
      simpleBooklet(6, (k) => (k === 4 ? [['4. again', 54, 0]] : [])),
      { expected: 6 },
    );
    expect(hard.status).toBe('partial');
    expect(hard.warnings.map((w) => w.code)).toContain('duplicate_number');
  });

  it('ignores numbers away from the left edge and keeps the chain past a missing number', () => {
    const pages = simpleBooklet(6);
    const p = pages[0] as PageText;
    p.items = p.items.filter((i) => i.str !== '3.');
    p.items.push(item('5', 120, 700));
    const r = detect(pages, { expected: 6 });
    expect(r.status).toBe('partial');
    expect(r.found).toEqual([1, 2, 4, 5, 6]);
    expect(r.crops[2]).toBeNull();
    expect(warningKeys(r)).toEqual(['may_include_next:2', 'missing_number:3']);
  });

  it('detects solution markers', () => {
    const r = detect(
      simpleBooklet(3, (k) => (k === 2 ? [['Answer: (B)', 72, 28]] : [])),
      { expected: 3 },
    );
    expect(r.has_solution_markers).toBe(true);
    expect(r.solution_marker_samples).toEqual(['Answer: (B)']);
  });
});
