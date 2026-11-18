import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  canonicalField,
  entityUnescape,
  macroMapAsMacros,
  normalizeSource,
  TRANSFORM_ORDER,
  trimMathWhitespace,
} from '../src/index';

interface Fixture {
  rule: string;
  why: string;
  input: string;
  expected: string;
  logged: boolean;
}

const dir = join(import.meta.dirname, 'fixtures', 'normalize');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const load = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Fixture;

describe('normalization fixtures (§6.3: one good and one bad per rule)', () => {
  it('has a good and a bad fixture for every transform', () => {
    for (const rule of TRANSFORM_ORDER) {
      expect(files).toContain(`${rule}.good.json`);
      expect(files).toContain(`${rule}.bad.json`);
    }
  });

  for (const f of files) {
    const fx = load(f);
    it(`${f}: ${fx.why}`, () => {
      const r = normalizeSource(fx.input);
      expect(r.processed).toBe(fx.expected);
      const logged = r.transforms.some((t) => t.rule === fx.rule && t.count > 0);
      expect(logged).toBe(fx.logged);
      if (f.endsWith('.good.json')) {
        // C16: the transform preserves canonical MathML.
        const before = canonicalField(entityUnescape(fx.input).out, macroMapAsMacros());
        const after = canonicalField(r.processed);
        expect(before.ok && after.ok).toBe(true);
        expect(after.parts).toEqual(before.parts);
      }
    });
  }
});

describe('normalization details', () => {
  it('never removes braces or rewrites \\pmod', () => {
    const src = 'Find \\(x^{10} \\pmod{7}\\) and \\(\\text{ab}\\).';
    expect(normalizeSource(src).processed).toBe(src);
  });

  it('logs transforms in the specified order', () => {
    const r = normalizeSource('&amp; $x$\r\n\\(\\overarc{AB}\\)');
    const order = r.transforms.map((t) => t.rule);
    expect(order).toEqual([...order].sort((a, b) => TRANSFORM_ORDER.indexOf(a) - TRANSFORM_ORDER.indexOf(b)));
    expect(order).toContain('entity_unescape');
    expect(order).toContain('delimiters');
    expect(order).toContain('macro_map');
  });

  it('keeps a control space but trims a space after a line break', () => {
    expect(trimMathWhitespace('5\\ ')).toBe('5\\ ');
    expect(trimMathWhitespace('a\\\\ ')).toBe('a\\\\');
    expect(trimMathWhitespace('  x  ')).toBe('x');
  });

  it('is idempotent', () => {
    const once = normalizeSource('Let $x$ be \\( y \\) and $$z$$.').processed;
    expect(normalizeSource(once).processed).toBe(once);
  });
});
