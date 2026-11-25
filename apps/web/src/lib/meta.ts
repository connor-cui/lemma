import { parseHtml } from './speech';

// Search snippets (SEO plan 2026-11-25, reports/Lemma search ranking plan.md): a page's meta description
// from its own statement, so 8,000 problem pages don't share one boilerplate line. Build time only.
// KaTeX output carries the source TeX in <annotation>; that is turned into plain readable text
// (\frac{a}{b} → a/b, \sqrt{2} → √2, \le → ≤), and everything else is the statement's prose.

const SYMBOLS: [RegExp, string][] = [
  [/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2'],
  [/\\sqrt\{([^{}]*)\}/g, '√$1'],
  [/\\(?:le|leq)\b/g, '≤'],
  [/\\(?:ge|geq)\b/g, '≥'],
  [/\\(?:ne|neq)\b/g, '≠'],
  [/\\cdot\b/g, '·'],
  [/\\times\b/g, '×'],
  [/\\pi\b/g, 'π'],
  [/\\theta\b/g, 'θ'],
  [/\\infty\b/g, '∞'],
  [/\\(?:triangle)\b/g, '△'],
  [/\\angle\b/g, '∠'],
  [/\\(?:circ)\b/g, '°'],
  [/\\(?:ldots|cdots|dots)\b/g, '…'],
  [/\\%/g, '%'],
  [/\\\$/g, '$'],
];

/** Readable plain text for a TeX snippet: common symbols kept, commands and braces dropped. */
export function texToText(tex: string): string {
  let s = tex;
  for (let i = 0; i < 3; i++) for (const [re, to] of SYMBOLS) s = s.replace(re, to);
  return s
    .replace(/\\(?:text|textbf|mathrm|mathbf|operatorname|overline|overarc|widehat)\{([^{}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\^\s*(\d)/g, '^$1')
    .replace(/\s+/g, ' ')
    .trim();
}

type HNode = ReturnType<typeof parseHtml>;

function findAnnotation(n: HNode): string | null {
  for (const c of n.children) {
    if (typeof c === 'string') continue;
    if (c.tag === 'annotation') return c.children.filter((x): x is string => typeof x === 'string').join('');
    const t = findAnnotation(c);
    if (t !== null) return t;
  }
  return null;
}

/** Text of a parsed node: each formula once (its TeX annotation), KaTeX's visual copy and figures skipped. */
function textOf(n: HNode | string): string {
  if (typeof n === 'string') return n;
  // A formula: only its TeX annotation (the MathML glyphs beside it would repeat it).
  if (n.tag === 'math') {
    const tex = findAnnotation(n);
    return tex === null ? '' : ` ${texToText(tex)} `;
  }
  if (n.attrs['aria-hidden'] === 'true' || n.tag === 'img' || n.tag === 'script' || n.tag === 'style')
    return '';
  if (n.tag === 'figure' || (n.attrs.class ?? '').split(' ').includes('diagram')) return ' ';
  return n.children.map(textOf).join(n.tag === 'p' || n.tag === 'li' ? ' ' : '');
}

/** A statement's text for a description: math as plain text, figures and markup dropped. */
export function statementText(html: string): string {
  return textOf(parseHtml(html))
    .replace(/\{\{diagram:\d+\}\}/g, ' ')
    .replace(/\s+([,.;:?!)])/g, '$1')
    .replace(/([(])\s+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** At most `max` characters, cut at a word boundary with an ellipsis. */
export function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.5 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

/** "2019 AMC 10A Problem 12: Real numbers x and y satisfy …" within ~155 characters. */
export function problemDescription(name: string, statementHtml: string, tail: string): string {
  const room = 155 - name.length - tail.length - 3;
  const text = statementText(statementHtml);
  return text && room > 40 ? `${name}: ${clip(text, room)} ${tail}` : `${name}. ${tail}`;
}
