// Renders a contest solution from /api/solution: sanitized HTML (built by tools/import/src/trivial/
// solutions.ts: only p, br, strong, em, u, sub, sup, lists, code, blockquote, div, https links and
// /d/ figures) whose text still holds TeX in \( \) and \[ \] (the data set's delimiters; a bare $ is a
// price). Only text between tags is touched: each math span is decoded from HTML and replaced by
// KaTeX's output (trust off), or by the escaped TeX in <code> when KaTeX throws. Lazy-loaded with the
// solution panel, never up front.

/**
 * The build's KaTeX macro table (packages/render/src/macros.v1.json, which statements are rendered
 * with), so solution TeX such as \textdollar renders the same way. A test keeps the two equal.
 */
export const SOLUTION_MACROS: Readonly<Record<string, string>> = {
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\C': '\\mathbb{C}',
  '\\lcm': '\\operatorname{lcm}',
  '\\dg': '^\\circ',
  '\\textdollar': '\\$',
  '\\mathdollar': '\\$',
  '\\textgreater': '>',
  '\\textless': '<',
  '\\overarc': '\\overgroup',
};

/** Renders TeX to HTML (KaTeX's renderToString once it has loaded). */
export type TexRenderer = (tex: string, display: boolean) => string;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Decodes the character references the sanitizer writes, plus numeric ones. */
export function decodeText(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, r: string) => {
    const k = r.toLowerCase();
    if (k === 'amp') return '&';
    if (k === 'lt') return '<';
    if (k === 'gt') return '>';
    if (k === 'quot') return '"';
    if (k === 'apos') return "'";
    if (k === 'nbsp') return ' ';
    const cp = k.startsWith('#x') ? Number.parseInt(k.slice(2), 16) : Number(k.slice(1));
    return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
  });
}

const MATH = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;

function mathIn(text: string, tex: TexRenderer): string {
  return text.replace(MATH, (m, d?: string, i?: string) => {
    const display = d !== undefined;
    const src = decodeText((d ?? i ?? '').trim());
    if (!src) return m;
    try {
      const html = tex(src, display);
      return display ? `<span class="solution-math-display">${html}</span>` : html;
    } catch {
      return `<code class="solution-tex">${esc(display ? `\\[${src}\\]` : `\\(${src}\\)`)}</code>`;
    }
  });
}

/**
 * Replaces the math in the text runs of `html` (the sanitized solution). Display math cut by a <br>
 * is joined back first.
 */
export function renderSolutionMath(html: string, tex: TexRenderer): string {
  const joined = html.replace(/(\\\[[^<]*?)<br>([^<]*?\\\])/g, '$1 $2');
  return joined
    .split(/(<[^>]*>)/)
    .map((part) => (part.startsWith('<') ? part : mathIn(part, tex)))
    .join('');
}
