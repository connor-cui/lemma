import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { END, previewParts, previewPlain, SUB, SUP, statementPreview } from '../src/lib/preview';

const math = (tex: string) =>
  `<span class="katex"><math><semantics><annotation encoding="application/x-tex">${tex}</annotation></semantics></math></span>`;

describe('bank snippets (TYPO-07)', () => {
  it('marks exponents and subscripts, nested', () => {
    const s = statementPreview(`<p>Find ${math('x^{log_{2} x} = 2^5')}.</p>`);
    expect(s).toBe(`Find x${SUP}log${SUB}2${END} x${END} = 2${SUP}5${END}.`);
    expect(previewPlain(s)).toBe('Find xlog2 x = 25.');
    expect(previewParts(s)).toEqual([
      'Find x',
      { tag: 'sup', parts: ['log', { tag: 'sub', parts: ['2'] }, ' x'] },
      ' = 2',
      { tag: 'sup', parts: ['5'] },
      '.',
    ]);
  });

  it('closes a group cut off by the length limit', () => {
    expect(previewParts(`a${SUP}bc`)).toEqual(['a', { tag: 'sup', parts: ['bc'] }]);
  });
});

/** Every source file that holds site copy. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === 'generated' ? [] : files(p);
    return /\.(astro|tsx)$/.test(n) ? [p] : [];
  });
}

describe('quotes (TYPO-08)', () => {
  it('uses curly apostrophes in copy', () => {
    const bad: string[] = [];
    for (const f of files(join(__dirname, '../src'))) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/^\s*(\/\/|\*|\/\*|import\b)/.test(line)) return;
          if (/[A-Za-z]'[A-Za-z]/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(bad).toEqual([]);
  });
});
