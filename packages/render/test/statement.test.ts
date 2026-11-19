import { describe, expect, it } from 'vitest';
import { canonicalMathML, canonicalTex, renderMath, renderRich, sanitizeSvg, tokenize } from '../src/index';

const strip = (html: string) =>
  html.replace(/<span class="katex(-display)?">[\s\S]*?<\/annotation><\/semantics><\/math><\/span>/g, '[M]');

describe('statement rendering', () => {
  it('places a mid-sentence anchor after the sentence, at block level', () => {
    const r = renderRich('Square \\(ABCD\\) is shown {{diagram:1}} with side 6. What is its area?');
    expect(r.anchors).toEqual([1]);
    const html = r.html;
    const i = html.indexOf('<div class="diagram-anchor" data-diagram="1"></div>');
    expect(i).toBeGreaterThan(0);
    expect(html.slice(0, i)).toMatch(/with side 6\.<\/p>$/);
    expect(html.slice(i)).toMatch(/<p>What is its area\?<\/p>$/);
  });

  it('keeps an anchor that already follows a sentence where it is', () => {
    const r = renderRich('In \\(\\triangle ABC\\), \\(AB = 3\\). {{diagram:1}} Find \\(BC\\).');
    expect(strip(r.html)).toMatch(/<\/p><div class="diagram-anchor" data-diagram="1"><\/div><p>Find /);
  });

  it('puts display math in its own block and splits paragraphs on blank lines', () => {
    const r = renderRich('Let\n\\[x = 1.\\]\nThen.\n\nNext paragraph.');
    const html = strip(r.html);
    expect(html).toMatch(
      /^<p>Let<\/p><div class="math-display" tabindex="0" role="group" aria-label="Equation \(scrolls sideways if wide\)">/,
    );
    expect(html).toMatch(/<p>Then\.<\/p><p>Next paragraph\.<\/p>$/);
  });

  it('escapes prose and keeps the sanitizer output stable', () => {
    const r = renderRich('Costs \\$5 & <b>bold</b>~ok.');
    expect(r.html).toBe('<p>Costs $5 &amp; &lt;b&gt;bold&lt;/b&gt;&nbsp;ok.</p>');
    expect(r.sanitizerStable).toBe(true);
  });

  it('reports backslash commands in prose', () => {
    expect(renderRich('See \\textbf{this}.').proseCommands).toEqual(['\\textbf']);
  });

  it('renders inline choices without paragraphs', () => {
    const r = renderRich('\\(\\frac{27}{2}\\)', { inline: true });
    expect(r.html.startsWith('<span class="katex">')).toBe(true);
  });
});

describe('tokenizer', () => {
  it('treats a backslash pair inside math as one unit', () => {
    const t = tokenize('\\(a \\\\) b\\)');
    expect(t.tokens).toHaveLength(1);
    expect(t.tokens[0]).toMatchObject({ type: 'math', body: 'a \\\\) b' });
  });

  it('flags currency, unclosed and stray delimiters, and bad anchors', () => {
    expect(tokenize('costs $5 now').issues.map((i) => i.kind)).toEqual(['currency']);
    expect(tokenize('open \\(x').issues.map((i) => i.kind)).toEqual(['unclosed']);
    expect(tokenize('stray \\) here').issues.map((i) => i.kind)).toEqual(['stray_close']);
    expect(tokenize('{{diagram:x}}').issues.map((i) => i.kind)).toEqual(['bad_anchor']);
  });
});

describe('mathml-canon (C16)', () => {
  it('distinguishes x^{10} from x^10', () => {
    expect(canonicalTex('x^{10}', false)).not.toBe(canonicalTex('x^10', false));
  });

  it('ignores whitespace, annotations and single-child mrows', () => {
    expect(canonicalTex('x+1', false)).toBe(canonicalTex('  x  +  1 ', false));
    expect(canonicalTex('{x}', false)).toBe(canonicalTex('x', false));
    const ml = renderMath('a', { display: false, output: 'mathml' }).html;
    expect(canonicalMathML(ml)).not.toContain('annotation');
  });

  it('keeps display mode as part of the canonical form', () => {
    expect(canonicalTex('x', true)).not.toBe(canonicalTex('x', false));
  });
});

describe('SVG sanitization (DOMPurify SVG profile)', () => {
  it('removes scripts, foreignObject, event handlers and external references', () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="10" height="10" onload="alert(1)"><script>alert(1)</script><foreignObject><div>x</div></foreignObject><image xlink:href="https://evil.example/x.png"/><use href="#a"/><rect fill="url(https://evil.example/p)" width="1" height="1"/><a href="javascript:alert(1)"><text>A</text></a></svg>`;
    const s = sanitizeSvg(dirty);
    expect(s.removed).toBeGreaterThan(0);
    for (const bad of [
      'script',
      'foreignObject',
      'onload',
      'image',
      'evil.example',
      'javascript',
      '<use',
      '<a',
    ]) {
      expect(s.svg).not.toContain(bad);
    }
  });

  it('leaves a clean hand-authored SVG unchanged and well-formed', () => {
    const clean =
      '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><title>t</title><path d="M0 0L5 5" stroke="#000"></path><text x="1" y="9" font-size="8">A</text></svg>';
    const s = sanitizeSvg(clean);
    expect(s.removed).toBe(0);
    expect(s.problems).toEqual([]);
    expect(s.svg).toBe(clean);
  });

  it('rejects an SVG without the SVG namespace', () => {
    expect(sanitizeSvg('<svg width="1" height="1"></svg>').problems).toContain('missing SVG xmlns');
  });
});

describe('choice display style (UX layout spec §2)', () => {
  it('sets inline choice math in display style when asked', () => {
    const src = String.raw`\(\frac{27}{2}\)`;
    const plain = renderRich(src, { inline: true });
    const big = renderRich(src, { inline: true, displayStyle: true });
    expect(plain.failures).toEqual([]);
    expect(big.failures).toEqual([]);
    // Text-style fractions use KaTeX's reduced sizing; display style does not.
    expect(plain.html).toMatch(/reset-size6 size3/);
    expect(big.html).not.toMatch(/reset-size6 size3/);
  });
});
