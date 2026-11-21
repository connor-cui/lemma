// Speakable names for choices with math (UI-A-04): read from the MathML, never by editing the HTML.
import { afterAll, describe, expect, it } from 'vitest';
import { speakableText } from '../src/lib/speech';
import { fixtureBuild } from './fixture-data';

// The fixture library (not src/data/generated, which holds the real library since M2).
const fx = await fixtureBuild();
afterAll(() => fx.cleanup());

const katex = (mathml: string, visual = '<span>1</span><span>2</span>') =>
  `<span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow>${mathml}</mrow><annotation encoding="application/x-tex">x</annotation></semantics></math></span><span class="katex-html" aria-hidden="true">${visual}</span></span>`;

describe('speakableText', () => {
  it('reads a fraction as "a over b", skipping the aria-hidden visual copy', () => {
    expect(speakableText(katex('<mfrac><mn>179</mn><mn>760</mn></mfrac>'))).toBe('179 over 760');
  });

  it('brackets compound fractions, roots and powers', () => {
    expect(speakableText(katex('<mfrac><mrow><mn>1</mn><mo>+</mo><mi>x</mi></mrow><mn>2</mn></mfrac>'))).toBe(
      'the fraction 1 plus x over 2, end fraction',
    );
    expect(speakableText(katex('<msqrt><mn>2</mn></msqrt>'))).toBe('the square root of 2, end root');
    expect(speakableText(katex('<msup><mi>x</mi><mn>2</mn></msup>'))).toBe('x squared');
    expect(speakableText(katex('<msup><mn>2</mn><mn>10</mn></msup>'))).toBe('2 to the power 10');
    expect(speakableText(katex('<mo>−</mo><mn>3</mn><mi>π</mi>'))).toBe('minus 3 pi');
  });

  it('keeps plain text and entities, and joins text with math', () => {
    expect(speakableText('<p>Tom &amp; Jerry</p>')).toBe('Tom & Jerry');
    expect(speakableText(`<span>about ${katex('<mn>12</mn>')} cm</span>`)).toBe('about 12 cm');
  });

  it('no generated choice reads as two bare numbers in a row', () => {
    const problems =
      fx.json<{ id: string; choices: { label: string; html: string }[] | null }[]>('problems.json');
    for (const p of problems) {
      for (const c of p.choices ?? []) {
        const s = speakableText(c.html);
        // A figure-only choice has empty HTML; the page names it from the figure's alt text.
        if (c.html.trim() !== '') expect(s.length, `${p.id} ${c.label}`).toBeGreaterThan(0);
        expect(s, `${p.id} ${c.label}: "${s}"`).not.toMatch(/\d\s+\d/);
      }
    }
  });
});
