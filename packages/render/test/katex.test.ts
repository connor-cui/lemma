import katex from 'katex';
import { describe, expect, it } from 'vitest';
import {
  canonicalHtml,
  KATEX_VERSION,
  MathRenderError,
  macroMapTable,
  macrosV1Table,
  RENDERER_ID,
  renderMath,
  sanitizeKatexHtml,
} from '../src/index';

function err(fn: () => unknown): MathRenderError {
  try {
    fn();
  } catch (e) {
    if (e instanceof MathRenderError) return e;
    throw e;
  }
  throw new Error('expected a MathRenderError');
}

describe('KaTeX wrapper (§6.2 settings)', () => {
  it('is pinned to 0.19.1 with DOMPurify 3.4.17', () => {
    expect(KATEX_VERSION).toBe('0.19.1');
    expect(RENDERER_ID).toBe('katex@0.19.1+dompurify@3.4.17');
  });

  it('renders HTML and MathML', () => {
    const { html } = renderMath('\\frac{1}{2}', { display: false });
    expect(html).toContain('<math');
    expect(html).toContain('katex-html');
  });

  it('fails htmlExtension (\\htmlClass) through the strict callback', () => {
    const e = err(() => renderMath('\\htmlClass{x}{y}', { display: false }));
    expect(e.kind).toBe('strict');
    expect(e.code).toBe('htmlExtension');
  });

  it('fails symbolNotInFont through the strict callback', () => {
    const e = err(() => renderMath('\\text{\u2603}', { display: false }));
    expect(e.kind).toBe('strict');
    expect(e.code).toBe('symbolNotInFont');
  });

  it('collects non-fatal strict notes instead of warning on the console', () => {
    const r = renderMath('\u00e9', { display: false });
    expect(r.notes.map((n) => n.code)).toContain('unicodeTextInMathMode');
    expect(renderMath('\u00e9', { display: false, strict: 'ignore' }).notes).toEqual([]);
  });

  it('does not trust content: \\href renders no link', () => {
    const { html } = renderMath('\\href{javascript:alert(1)}{x}', { display: false });
    expect(html).not.toContain('<a ');
    expect(html).not.toMatch(/href="javascript/);
  });

  it('lists unknown macros', () => {
    const e = err(() => renderMath('\\notamacro{1}', { display: false }));
    expect(e.kind).toBe('parse');
    expect(e.unknownMacro).toBe('\\notamacro');
  });

  it('rejects macro definitions in content, so nothing can leak between calls', () => {
    expect(err(() => renderMath('\\gdef\\leak{1}\\leak', { display: false })).kind).toBe('macro_definition');
    expect(err(() => renderMath('\\newcommand{\\leak}{1}', { display: false })).kind).toBe(
      'macro_definition',
    );
    expect(err(() => renderMath('\\leak', { display: false })).kind).toBe('parse');
    // A longer control word that merely starts with "let" is not a definition.
    expect(err(() => renderMath('\\letter', { display: false })).kind).toBe('parse');
  });

  it('keeps the frozen macro table unchanged while KaTeX parses environments', () => {
    const before = JSON.stringify(macrosV1Table());
    expect(Object.isFrozen(macrosV1Table())).toBe(true);
    renderMath('\\begin{cases} a & b \\\\ c & d \\end{cases}', { display: true });
    expect(JSON.stringify(macrosV1Table())).toBe(before);
  });

  it('bounds macro expansion (maxExpand 500)', () => {
    const many = Array.from({ length: 600 }, () => '\\R').join('');
    expect(err(() => renderMath(many, { display: false })).message).toMatch(/Too many expansions/);
  });

  it('has macros.v1 available', () => {
    expect(renderMath('\\R', { display: false }).html).toContain('mathbb');
  });

  it('maps only macros KaTeX does not already define (C16 relies on this)', () => {
    for (const e of macroMapTable().entries) {
      expect(() => katex.renderToString(e.from, { throwOnError: true }), e.from).toThrow(
        /Undefined control sequence/,
      );
    }
  });

  it('produces output DOMPurify leaves unchanged for typical contest math', () => {
    for (const tex of [
      'x^{10} + \\sqrt{2}',
      '\\frac{1}{1\\cdot 2\\cdot 3} + \\cdots',
      '\\angle ABC = 102^\\circ',
      '\\overline{AB} \\parallel \\overrightarrow{CD}',
      '\\left(\\frac{a}{b}\\right)^2 \\le \\binom{n}{k}',
      '\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}',
      '\\overgroup{AB}',
      '\\textbf{(B)}\\ \\tfrac92',
    ]) {
      const { html } = renderMath(tex, { display: true });
      const s = sanitizeKatexHtml(html);
      expect(s.removedNames, tex).toEqual([]);
      expect(s.html, tex).toBe(canonicalHtml(html));
    }
  });

  it('documents the KaTeX 0.19.1 \\overset MathML defect that DOMPurify drops', () => {
    const { html } = renderMath('\\overset{\\frown}{AB}', { display: false });
    expect(sanitizeKatexHtml(html).removed).toBeGreaterThan(0);
  });
});
