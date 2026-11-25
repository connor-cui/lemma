import { describe, expect, it } from 'vitest';
import { clip, problemDescription, statementText, texToText } from '../src/lib/meta';

// A statement as the build renders it: KaTeX's MathML copy with the TeX annotation, then the hidden
// visual copy (which must not be read twice).
const katex = (tex: string, glyphs: string) =>
  `<span class="katex"><span class="katex-mathml"><math><semantics><mrow><mi>${glyphs}</mi></mrow><annotation encoding="application/x-tex">${tex}</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="mord">${glyphs}</span></span></span>`;

describe('meta descriptions', () => {
  it('turns TeX into readable text', () => {
    expect(texToText('\\frac{a}{b}')).toBe('a/b');
    expect(texToText('x \\le \\sqrt{2}')).toBe('x ≤ √2');
    expect(texToText('p_0=(0,0)')).toBe('p_0=(0,0)');
  });

  it('reads each formula once, without the visual copy, and drops figures', () => {
    const html = `<p>Made-up: the ant starts at ${katex('p_0=(0,0)', 'p0=(0,0)')} and walks.</p><p>{{diagram:1}}</p><p>Where is ${katex('p_{2015}', 'p2015')}?</p>`;
    expect(statementText(html)).toBe('Made-up: the ant starts at p_0=(0,0) and walks. Where is p_2015?');
  });

  it('fits a description in about 155 characters, starting with the name', () => {
    const long = `<p>${'Made-up words that go on and on '.repeat(10)}</p>`;
    const d = problemDescription('2015 AMC 10B Problem 24', long, 'Try it free, graded on screen.');
    expect(d.startsWith('2015 AMC 10B Problem 24: Made-up words')).toBe(true);
    expect(d.endsWith('Try it free, graded on screen.')).toBe(true);
    expect(d.length).toBeLessThanOrEqual(160);
  });

  it('clips at a word boundary', () => {
    expect(clip('one two three four five', 12)).toBe('one two…');
    expect(clip('short', 12)).toBe('short');
  });
});
