// Build-time estimate of how wide a multiple-choice answer renders, in em of the statement font
// (density fix: short answers sit five to a row from 640 px, 3 + 2 on phones). Calibrated against the
// rendered widths of 2,088 choices from 446 problem pages (docs/reviews/density/spacing-fixes.md).
// Runs only in the page build, never in the browser bundle.
import { parseHtml } from './speech';

type N = ReturnType<typeof parseHtml>;
type Kid = N | string;

const REL = new Set([':', '=', '<', '>', '≤', '≥', '≠', '≈', '∼', '≅', '→', '⇒', '∣', '|']);
const BIN = new Set(['+', '-', '−', '±', '∓', '×', '÷', '·', '⋅', '∗', '∘', '∪', '∩']);

function chars(s: string, perChar: number): number {
  let w = 0;
  for (const ch of s)
    w += ch === ' ' ? 0.25 : /[.,;:'!|]/.test(ch) ? 0.28 : /[A-Z]/.test(ch) ? perChar * 1.35 : perChar;
  return w;
}

function textOf(n: Kid): string {
  return typeof n === 'string' ? n : n.children.map(textOf).join('');
}

function elems(n: N): N[] {
  return n.children.filter((c): c is N => typeof c !== 'string');
}

function mathEm(n: Kid): number {
  if (typeof n === 'string') return chars(n.trim(), 0.52);
  const k = elems(n);
  switch (n.tag) {
    case 'annotation':
      return 0;
    case 'mo': {
      const t = textOf(n).trim();
      if (REL.has(t)) return 1.5;
      if (BIN.has(t)) return 1.22;
      return chars(t, 0.5);
    }
    case 'mn':
    case 'mi':
    case 'mtext':
      return chars(textOf(n), 0.52);
    case 'msup':
    case 'msub':
      return mathEm(k[0] ?? '') + 0.72 * mathEm(k[1] ?? '');
    case 'msubsup':
      return mathEm(k[0] ?? '') + 0.72 * Math.max(mathEm(k[1] ?? ''), mathEm(k[2] ?? ''));
    case 'mfrac':
      return Math.max(mathEm(k[0] ?? ''), mathEm(k[1] ?? '')) + 0.3;
    case 'msqrt':
      return 0.9 + k.reduce((s, c) => s + mathEm(c), 0);
    case 'mroot':
      return 1.1 + mathEm(k[0] ?? '');
    case 'mspace':
      return 0.3;
    default:
      return n.children.reduce((s, c) => s + mathEm(c), 0);
  }
}

function nodeEm(n: Kid): number {
  if (typeof n === 'string') return chars(n.replace(/\s+/g, ' '), 0.5);
  if (n.tag === 'math') return mathEm(n);
  // KaTeX's visual copy duplicates the MathML; the MathML alone is measured.
  if ((n.attrs.class ?? '').split(/\s+/).includes('katex-html')) return 0;
  return n.children.reduce((s, c) => s + nodeEm(c), 0);
}

/** A table, image, figure, line break or display math can't sit in a tile. KaTeX's visual copy is skipped:
    it draws every square root as an <svg>, which is not a figure (round 2: surds can tile now). */
function blocked(n: Kid): boolean {
  if (typeof n === 'string') return false;
  const cls = (n.attrs.class ?? '').split(/\s+/);
  if (cls.includes('katex-html')) return false;
  if (cls.includes('katex-display') || ['table', 'img', 'svg', 'figure', 'br'].includes(n.tag)) return true;
  return n.children.some(blocked);
}

/** Estimated rendered width of a choice's HTML in em, or Infinity for anything that can't sit in a tile. */
export function choiceEm(html: string): number {
  const tree = parseHtml(html);
  if (blocked(tree)) return Number.POSITIVE_INFINITY;
  return nodeEm(tree);
}

/** The widest choice that still fits a row tile at the narrowest common width (360 px phone: about 2.9 em of text room; the estimate runs up to 1.2x low). */
export const CHOICE_ROW_MAX_EM = 2.4;

/** True when all five choices are short enough to sit in one row of tiles. */
export function choicesFitRow(htmls: readonly string[]): boolean {
  return htmls.length === 5 && htmls.every((h) => choiceEm(h) <= CHOICE_ROW_MAX_EM);
}

/**
 * Round 2: the widest choice that still fits a five-across tile on desktop (from 1024 px the choices
 * column is 614 px, so a tile is 116 px; with the letter disc above the answer that leaves about 5.1 em
 * of the 20 px statement font). In the 446-page sample the widest rendered choice at 4.5 em is 4.9 em.
 */
export const CHOICE_ROW_WIDE_MAX_EM = 4.5;

/**
 * Round 2: the widest choice for two columns on desktop (a 303 px tile leaves about 11.2 em beside the
 * disc). The estimate runs up to 1.3x low, so the cap is 9 em: the widest rendered choice under it in the
 * sample is 9.2 em (184 px of 225).
 */
export const CHOICE_HALF_MAX_EM = 9;

/** How five text choices are laid out: one row everywhere, one row from 1024 px, two columns from 1024 px, or stacked. */
export type ChoiceLayout = 'row' | 'row-wide' | 'half' | 'stack';

export function choiceLayout(htmls: readonly string[]): ChoiceLayout {
  if (htmls.length !== 5) return 'stack';
  const widest = Math.max(...htmls.map(choiceEm));
  if (widest <= CHOICE_ROW_MAX_EM) return 'row';
  if (widest <= CHOICE_ROW_WIDE_MAX_EM) return 'row-wide';
  if (widest <= CHOICE_HALF_MAX_EM) return 'half';
  return 'stack';
}

/** The class each layout adds to `ul.choices` (styles/density.css). */
export const CHOICE_LAYOUT_CLASS: Record<ChoiceLayout, string> = {
  row: 'choices-row',
  'row-wide': 'choices-row-wide',
  half: 'choices-2col',
  stack: '',
};
