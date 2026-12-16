import { describe, expect, it } from 'vitest';
import { choiceEm, choiceLayout, choicesFitRow } from '../src/lib/choice-width';

const tex = (mathml: string) =>
  `<span class="katex"><span class="katex-mathml"><math><semantics><mrow>${mathml}</mrow><annotation encoding="application/x-tex">x</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span>1234567890</span></span></span>`;

describe('choice row width estimate', () => {
  it('letters-only and short numbers fit a row', () => {
    expect(choicesFitRow(['', '', '', '', ''])).toBe(true);
    expect(choicesFitRow(['$3.63', '$5.13', '$6.30', '$7.45', '$9.07'])).toBe(true);
    expect(
      choicesFitRow([
        tex('<mn>12</mn>'),
        tex('<mn>14</mn>'),
        tex('<mn>16</mn>'),
        tex('<mn>18</mn>'),
        tex('<mn>20</mn>'),
      ]),
    ).toBe(true);
  });

  it('measures the MathML, not KaTeX visual copy, and a fraction by its wider part', () => {
    const half = tex('<mfrac><mn>1</mn><mn>2</mn></mfrac>');
    expect(choiceEm(half)).toBeLessThan(1);
    expect(choiceEm(tex('<mn>80</mn><mo>−</mo><mn>20</mn><mi>π</mi>'))).toBeGreaterThan(2.4);
  });

  it('long text, tables and display math stay stacked', () => {
    expect(choicesFitRow(['II only', 'I and II', 'II and IV', 'I, II and IV', 'I and III'])).toBe(false);
    expect(choiceEm('<table><tr><td>1</td></tr></table>')).toBe(Number.POSITIVE_INFINITY);
    expect(choicesFitRow(['1', '2', '3', '4'])).toBe(false);
  });
});

describe('choice layout tiers (round 2)', () => {
  it('short answers are a row everywhere', () => {
    expect(choiceLayout(['', '', '', '', ''])).toBe('row');
  });

  it('fractions with square roots tile: KaTeX draws a root as an svg, which is not a figure', () => {
    // 2020 AMC 12A #14: sqrt(2)/4, sqrt(2)/2, 3/4, 3 sqrt(2)/5, 2 sqrt(2)/3.
    const svgRoot =
      '<span class="katex-html" aria-hidden="true"><svg width="400em"><path d="M0 0"/></svg></span>';
    const surd = (n: string, d: string) =>
      `<span class="katex"><span class="katex-mathml"><math><semantics><mrow><mfrac><mrow>${n}<msqrt><mn>2</mn></msqrt></mrow><mn>${d}</mn></mfrac></mrow></semantics></math></span>${svgRoot}</span>`;
    expect(choiceEm(surd('', '4'))).toBeLessThan(2.4);
    expect(
      choiceLayout([
        surd('', '4'),
        surd('', '2'),
        tex('<mfrac><mn>3</mn><mn>4</mn></mfrac>'),
        surd('<mn>3</mn>', '5'),
        surd('<mn>2</mn>', '3'),
      ]),
    ).toBe('row');
    expect(
      choiceEm('<span class="katex"><span class="katex-html"><svg></svg></span></span><img src="x">'),
    ).toBe(Number.POSITIVE_INFINITY);
  });

  it('answers up to 4.5 em tile five across from 1024 px', () => {
    const c = tex('<mn>80</mn><mo>−</mo><mn>20</mn><mi>π</mi>');
    expect(choiceLayout([c, c, c, c, c])).toBe('row-wide');
  });

  it('mid-length text takes two columns on desktop; long text stays stacked', () => {
    expect(
      choiceLayout(['II only', 'IV only', 'I and III only', 'II and IV only', 'I, II and IV only']),
    ).toBe('half');
    const long = 'The sum of the two smaller numbers is even';
    expect(choiceLayout([long, long, long, long, long])).toBe('stack');
    expect(choiceLayout(['1', '2', '3', '4'])).toBe('stack');
  });
});
