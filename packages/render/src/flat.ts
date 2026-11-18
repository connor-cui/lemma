// Rendered-form text of a field, for C10's leak test (REN-B-02). C10 must compare what a student
// sees, not how the source spells it: `\dfrac{17}{24}`, `\tfrac{17}{24}` and `\frac{17}{24}` render
// the same fraction; `\sqrt2` and `\sqrt{2}` the same root; `1{2}3`, `\text{1}\!\text{23}`, a
// ZWSP-split `1​23` and full-width `１２３` all read "123".
//
// Each math span is rendered to MathML with the production settings and flattened structurally:
//   mfrac → (a)/(b)   msqrt → sqrt(a)   mroot → root(a,b)   msup → a^(b)   msub → a_(b)
//   msubsup → a_(b)^(c)   munder/mover/munderover → their base and scripts in order
//   mstyle, mrow, mpadded, mphantom-free wrappers → their children   mspace → nothing
// Token text (mi, mn, mo, mtext, ms) goes through perceivedText (NFKC, invisibles removed, U+2212
// as `-`); whitespace inside math is dropped. Annotations (the TeX source, including any `%`
// comment) are ignored. Prose goes through perceivedText with the §6.3 prose escapes applied.
// Finally a parenthesized group of letters, digits and dots is unwrapped: (17)/(24) → 17/24.

import { renderMath } from './katex';
import { getWindow } from './sanitize';
import { tokenize } from './tokenize';
import { perceivedText } from './unicode';

const PROSE_ESCAPES: Readonly<Record<string, string>> = {
  '\\$': '$',
  '\\%': '%',
  '\\&': '&',
  '\\#': '#',
  '\\_': '_',
  '\\{': '{',
  '\\}': '}',
  '\\\\': '\\',
};

function flatNode(el: Element): string {
  const name = el.localName;
  const kids = Array.from(el.children);
  const k = (i: number) => (kids[i] ? flatNode(kids[i] as Element) : '');
  switch (name) {
    case 'annotation':
    case 'annotation-xml':
    case 'mspace':
      return '';
    case 'mphantom':
      // Takes space but shows nothing.
      return '';
    case 'semantics':
      return k(0);
    case 'mi':
    case 'mn':
    case 'mo':
    case 'mtext':
    case 'ms':
      return perceivedText(el.textContent ?? '').replace(/\s+/g, '');
    case 'mfrac':
      return `(${k(0)})/(${k(1)})`;
    case 'msqrt':
      return `sqrt(${kids.map((c) => flatNode(c)).join('')})`;
    case 'mroot':
      return `root(${k(0)},${k(1)})`;
    case 'msup':
      return `${k(0)}^(${k(1)})`;
    case 'msub':
      return `${k(0)}_(${k(1)})`;
    case 'msubsup':
      return `${k(0)}_(${k(1)})^(${k(2)})`;
    default:
      return kids.map((c) => flatNode(c)).join('');
  }
}

/** Unwraps `(x)` where x is only letters, digits and dots, repeatedly: (17)/(24) → 17/24. */
function unwrapSimple(s: string): string {
  let prev = '';
  let out = s;
  while (prev !== out) {
    prev = out;
    out = out.replace(/\(([\p{L}\p{N}.]+)\)/gu, '$1');
  }
  return out;
}

/** Flattened rendered text of one math span; falls back to the TeX body if it does not render (C01). */
export function flatMath(tex: string, display = false): string {
  let html: string;
  try {
    html = renderMath(tex, { display, output: 'mathml', strict: 'ignore' }).html;
  } catch {
    return perceivedText(tex).replace(/\s+/g, '');
  }
  const w = getWindow();
  const doc = new w.DOMParser().parseFromString(`<root>${html}</root>`, 'application/xml');
  const math = doc.getElementsByTagNameNS('http://www.w3.org/1998/Math/MathML', 'math')[0];
  if (!math || doc.getElementsByTagName('parsererror').length > 0)
    return perceivedText(tex).replace(/\s+/g, '');
  return unwrapSimple(flatNode(math));
}

function flatProse(s: string): string {
  return perceivedText(s.replace(/\\[$%&#_{}\\]/g, (m) => PROSE_ESCAPES[m] ?? m).replace(/~/g, ' '));
}

/**
 * Flattened rendered text of a whole field (processed source). Math spans sit inline where they
 * occur; prose keeps its (collapsed) whitespace so `1 of 23` is not read as 123.
 */
export function flatField(processed: string): string {
  const { tokens } = tokenize(processed);
  let out = '';
  for (const t of tokens) {
    if (t.type === 'text') out += flatProse(t.value);
    else if (t.type === 'math') out += flatMath(t.body, t.display);
  }
  return unwrapSimple(out.replace(/\s+/g, ' ').trim());
}

/** Plain text (alt text, long descriptions, SVG metadata) as perceived, for the same comparison. */
export function flatPlain(s: string): string {
  return unwrapSimple(perceivedText(s).replace(/\s+/g, ' ').trim());
}
