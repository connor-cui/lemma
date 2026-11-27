import { describe, expect, it } from 'vitest';
import { glueMathPunct } from '../src/lib/glue';

const k = (x: string) =>
  `<span class="katex"><span class="katex-mathml">${x}</span><span class="katex-html"><span>${x}</span></span></span>`;

describe('glueMathPunct', () => {
  it('wraps a formula with the punctuation after it', () => {
    expect(glueMathPunct(`<p>at ${k('E')}. A smaller</p>`)).toBe(
      `<p>at <span class="mx">${k('E')}.</span> A smaller</p>`,
    );
    expect(glueMathPunct(`<p>is ${k('x')}?</p>`)).toBe(`<p>is <span class="mx">${k('x')}?</span></p>`);
  });

  it('leaves formulas without punctuation alone', () => {
    const html = `<p>${k('a')} and ${k('b')} are</p>`;
    expect(glueMathPunct(html)).toBe(html);
  });

  it('handles several formulas in one paragraph', () => {
    expect(glueMathPunct(`<p>${k('a')}, ${k('b')}.</p>`)).toBe(
      `<p><span class="mx">${k('a')},</span> <span class="mx">${k('b')}.</span></p>`,
    );
  });
});
