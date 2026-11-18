// Canonical MathML for C16 (normalization round trip, §6.6).
//
// Canonicalization (specified here, as §6.6 requires):
//  1. Render each math span with KaTeX `output: 'mathml'` (same settings as production).
//  2. Parse as XML. Take the <math> element; drop <annotation> and <annotation-xml>; unwrap
//     <semantics> to its first child.
//  3. Unwrap every <mrow> that has exactly one element child; drop empty <mrow/>.
//  4. Drop whitespace-only text nodes; NFC-normalize token text; trim it for mi, mn and mo only
//     (mtext and ms keep their spaces, which KaTeX renders as visible non-breaking spaces).
//  5. Drop the `xmlns` attribute; keep every other attribute (including `display`), sorted by name.
//  6. Serialize as an S-expression: (name[a=1,b=2] "text" (child ...) ...).
// The canonical form of a whole field is the list of its math spans' canonical forms, in order,
// plus the NFC-normalized prose between them with whitespace runs collapsed to one space.

import { renderMath } from './katex';
import { getWindow } from './sanitize';
import { tokenize } from './tokenize';

const TOKEN_ELEMENTS = new Set(['mi', 'mn', 'mo', 'mtext', 'ms']);
/** Token elements whose text is compared untrimmed. */
const TEXT_TOKENS = new Set(['mtext', 'ms']);

function canonNode(node: Element): string {
  const name = node.localName;
  const attrs = Array.from(node.attributes)
    .filter((a) => a.name !== 'xmlns' && !a.name.startsWith('xmlns:'))
    .map((a) => `${a.name}=${a.value}`)
    .sort();
  const head = attrs.length > 0 ? `${name}[${attrs.join(',')}]` : name;
  if (TOKEN_ELEMENTS.has(name) && node.children.length === 0) {
    // Text tokens (mtext, ms) keep their spaces: KaTeX renders `\text{if }` with a visible
    // (non-breaking) space, so trimming would equate sources that render differently (REN-A-09).
    const raw = (node.textContent ?? '').normalize('NFC');
    const text = TEXT_TOKENS.has(name) ? raw : raw.trim();
    return `(${head} ${JSON.stringify(text)})`;
  }
  const kids: string[] = [];
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) {
      const t = (child.textContent ?? '').normalize('NFC').trim();
      if (t.length > 0) kids.push(JSON.stringify(t));
    } else if (child.nodeType === 1) {
      const c = simplify(child as Element);
      if (c) kids.push(canonNode(c));
    }
  }
  return kids.length > 0 ? `(${head} ${kids.join(' ')})` : `(${head})`;
}

function simplify(el: Element): Element | null {
  let cur: Element = el;
  for (;;) {
    const name = cur.localName;
    if (name === 'annotation' || name === 'annotation-xml') return null;
    if (name === 'semantics') {
      const first = cur.firstElementChild;
      if (!first) return null;
      cur = first;
      continue;
    }
    if (name === 'mrow') {
      const elems = Array.from(cur.children);
      const hasText = Array.from(cur.childNodes).some(
        (n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '',
      );
      if (elems.length === 0 && !hasText) return null;
      if (elems.length === 1 && !hasText) {
        cur = elems[0] as Element;
        continue;
      }
    }
    return cur;
  }
}

/** Canonical form of a KaTeX MathML string (the output of `output: 'mathml'`). */
export function canonicalMathML(mathml: string): string {
  const w = getWindow();
  const doc = new w.DOMParser().parseFromString(`<root>${mathml}</root>`, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) throw new Error('MathML is not well-formed XML');
  const math = doc.getElementsByTagNameNS('http://www.w3.org/1998/Math/MathML', 'math')[0];
  if (!math) throw new Error('no <math> element');
  const s = simplify(math);
  return s ? canonNode(s) : '(math)';
}

export function canonicalTex(
  tex: string,
  display: boolean,
  extraMacros?: Readonly<Record<string, string>>,
): string {
  const r = renderMath(tex, {
    display,
    output: 'mathml',
    strict: 'ignore',
    ...(extraMacros ? { extraMacros } : {}),
  });
  return canonicalMathML(r.html);
}

export interface FieldCanon {
  ok: boolean;
  parts: string[];
  error?: string;
}

/**
 * Canonical form of a whole source field. `extraMacros` lets C16 render pre-normalization source
 * with the macro-map table defined as macros.
 */
export function canonicalField(src: string, extraMacros?: Readonly<Record<string, string>>): FieldCanon {
  const { tokens } = tokenize(src.replace(/\r\n?/g, '\n'));
  const parts: string[] = [];
  try {
    for (const t of tokens) {
      if (t.type === 'math') parts.push(canonicalTex(t.body, t.display, extraMacros));
      else if (t.type === 'anchor') parts.push(`{{diagram:${t.n ?? '?'}}}`);
      else {
        const prose = t.value.normalize('NFC').replace(/\s+/g, ' ').trim();
        if (prose.length > 0) parts.push(JSON.stringify(prose));
      }
    }
  } catch (e) {
    return { ok: false, parts, error: e instanceof Error ? e.message : String(e) };
  }
  return { ok: true, parts };
}
