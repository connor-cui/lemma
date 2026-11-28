// Build-time plain-text previews of statements for the problem finder (one line per problem, like the
// snippet in LeetCode / Codeforces / AoPS search lists). KaTeX output is replaced by a readable form of its
// TeX source (\frac{1}{3} → 1/3), and the visual duplicate (span.katex-html, aria-hidden) is dropped.

const ENT: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

/** Commands that become a symbol. A command name ends at the first non-letter (\leq15 is "≤15"). */
const SYMBOL: Record<string, string> = {
  cdot: '·',
  bullet: '·',
  times: '×',
  div: '÷',
  le: '≤',
  leq: '≤',
  leqslant: '≤',
  ge: '≥',
  geq: '≥',
  geqslant: '≥',
  ne: '≠',
  neq: '≠',
  equiv: '≡',
  approx: '≈',
  sim: '~',
  cong: '≅',
  pi: 'π',
  theta: 'θ',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Delta: 'Δ',
  epsilon: 'ε',
  lambda: 'λ',
  mu: 'μ',
  sigma: 'σ',
  phi: 'φ',
  omega: 'ω',
  angle: '∠',
  triangle: '△',
  infty: '∞',
  pm: '±',
  mp: '∓',
  ldots: '…',
  cdots: '…',
  dots: '…',
  circ: '°',
  degree: '°',
  perp: '⊥',
  parallel: '∥',
  in: '∈',
  cup: '∪',
  cap: '∩',
  subset: '⊂',
  subseteq: '⊆',
  to: '→',
  rightarrow: '→',
  Rightarrow: '⇒',
  implies: '⇒',
  iff: '⇔',
  sum: 'Σ',
  prod: 'Π',
  int: '∫',
  lfloor: '⌊',
  rfloor: '⌋',
  lceil: '⌈',
  rceil: '⌉',
  mid: '|',
  vert: '|',
  lvert: '|',
  rvert: '|',
  langle: '⟨',
  rangle: '⟩',
  quad: ' ',
  qquad: ' ',
  enspace: ' ',
  thinspace: ' ',
};
/** Commands that vanish (sizing, style) while their argument, if any, stays. */
const DROP = new Set([
  'left',
  'right',
  'big',
  'Big',
  'bigg',
  'Bigg',
  'bigl',
  'bigr',
  'Bigl',
  'Bigr',
  'displaystyle',
  'textstyle',
  'scriptstyle',
  'limits',
  'nolimits',
  'boxed',
  'phantom',
  'hspace',
  'vspace',
]);
/** Commands whose one argument is kept as is. */
const WRAP = new Set([
  'text',
  'textbf',
  'textit',
  'textrm',
  'textsf',
  'texttt',
  'mbox',
  'mathcal',
  'mathbb',
  'mathbf',
  'mathrm',
  'mathit',
  'mathscr',
  'mathsf',
  'mathfrak',
  'operatorname',
  'overline',
  'underline',
  'overrightarrow',
  'overleftrightarrow',
  'overarc',
  'overset',
  'widehat',
  'widetilde',
  'hat',
  'vec',
  'bar',
  'tilde',
  'dot',
  'ddot',
  'boldsymbol',
  'pmb',
  'emph',
  'textup',
]);

/** A small brace-aware reader: reads groups with nested braces, so \frac{2^{n+4}}{2(2^{n+3})} works. */
class Tex {
  i = 0;
  constructor(readonly s: string) {}
  /** One argument: a {…} group or a single token (\frac12 → "1", "2"). */
  arg(): string {
    while (this.s[this.i] === ' ') this.i++;
    const c = this.s[this.i];
    if (c === undefined) return '';
    if (c === '{') {
      let depth = 0;
      const start = ++this.i;
      while (this.i < this.s.length) {
        const ch = this.s[this.i];
        if (ch === '\\') this.i += 2;
        else {
          if (ch === '{') depth++;
          else if (ch === '}') {
            if (depth === 0) break;
            depth--;
          }
          this.i++;
        }
      }
      const inner = this.s.slice(start, this.i);
      this.i++;
      return convert(inner);
    }
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(this.s.slice(this.i));
      const tok = m ? m[0] : '\\';
      this.i += tok.length;
      return convert(tok);
    }
    this.i++;
    return c;
  }
  /** An optional [..] argument (\sqrt[3]{x}). */
  opt(): string | null {
    while (this.s[this.i] === ' ') this.i++;
    if (this.s[this.i] !== '[') return null;
    const end = this.s.indexOf(']', this.i);
    if (end < 0) return null;
    const v = this.s.slice(this.i + 1, end);
    this.i = end + 1;
    return convert(v);
  }
}

/**
 * Script marks for the problem finder (TYPO-07): in a statement preview, ^a and _a become a run between
 * SUP or SUB and END, which the finder sets as <sup>/<sub>, so `x^2` reads as x². Other callers keep the
 * plain `^`/`_` form (texToText). The marks are control characters, so they never meet real text.
 */
export const SUP = '\u0001';
export const SUB = '\u0002';
export const END = '\u0003';
let marks = false;

const simple = (x: string) => /^[\w.′']+$/.test(x.trim());
const wrap = (x: string) => (simple(x) ? x.trim() : `(${x.trim()})`);

function convert(tex: string): string {
  const r = new Tex(tex);
  let out = '';
  while (r.i < tex.length) {
    const c = tex[r.i] ?? '';
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(tex.slice(r.i));
      const name = m?.[1] ?? '';
      r.i += (m?.[0] ?? '\\').length;
      if (name === 'frac' || name === 'dfrac' || name === 'tfrac' || name === 'cfrac') {
        const a = r.arg();
        const b = r.arg();
        // A mixed number keeps a space: 12\frac12 → "12 1/2".
        if (/\d$/.test(out)) out += ' ';
        out += `${wrap(a)}/${wrap(b)}`;
      } else if (name === 'binom' || name === 'dbinom' || name === 'tbinom') {
        const a = r.arg();
        const b = r.arg();
        out += `C(${a}, ${b})`;
      } else if (name === 'sqrt') {
        const n = r.opt();
        const a = r.arg();
        const root = n === null ? '√' : n === '3' ? '∛' : n === '4' ? '∜' : `${n}√`;
        out += simple(a) ? `${root}${a}` : `${root}(${a})`;
      } else if (name === 'pmod') {
        out += ` (mod ${r.arg()})`;
      } else if (name === 'bmod' || name === 'mod') {
        out += ' mod ';
      } else if (WRAP.has(name)) {
        out += r.arg();
      } else if (name === 'hspace' || name === 'vspace' || name === 'phantom') {
        r.arg();
        out += ' ';
      } else if (DROP.has(name)) {
        // nothing
      } else if (SYMBOL[name] !== undefined) {
        out += SYMBOL[name];
      } else if (name === ',' || name === ';' || name === ':' || name === '!' || name === ' ') {
        out += ' ';
      } else if (name === '\\') {
        out += ' ';
      } else if (name.length === 1) {
        out += name; // \% \$ \{ \} \#
      } else {
        out += name; // an unknown command: its name reads better than nothing (\log → "log")
      }
    } else if (c === '^' || c === '_') {
      r.i++;
      const a = r.arg();
      if (a === '°') out += '°';
      else if (marks) out += `${c === '^' ? SUP : SUB}${a.trim()}${END}`;
      else out += `${c}${simple(a) ? a : `(${a})`}`;
    } else if (c === '{' || c === '}') {
      // A bare group: read it as one argument.
      if (c === '{') out += r.arg();
      else r.i++;
    } else if (c === '~') {
      out += ' ';
      r.i++;
    } else if (c === '&') {
      out += ' ';
      r.i++;
    } else {
      out += c;
      r.i++;
    }
  }
  return out;
}

/** A readable one-line form of a TeX fragment. */
export function texToText(tex: string): string {
  return convert(tex).replace(/\^°/g, '°').replace(/\s+/g, ' ').trim();
}

/** Statement HTML (build-time KaTeX) → plain text, at most `max` characters. */
export function statementPreview(html: string, max = 150): string {
  let out = '';
  let i = 0;
  let skipDepth = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    const text = lt === -1 ? html.slice(i) : html.slice(i, lt);
    if (skipDepth === 0) out += text;
    if (lt === -1) break;
    const gt = html.indexOf('>', lt);
    if (gt === -1) break;
    const tag = html.slice(lt, gt + 1);
    i = gt + 1;
    if (skipDepth > 0) {
      if (/^<span\b/.test(tag)) skipDepth++;
      else if (tag === '</span>') skipDepth--;
      continue;
    }
    if (/^<span\b[^>]*class="katex-html"/.test(tag)) {
      skipDepth = 1;
      continue;
    }
    if (/^<math\b/.test(tag)) {
      // The TeX source is in the annotation; skip the rest of the MathML.
      const end = html.indexOf('</math>', i);
      const inner = html.slice(i, end === -1 ? html.length : end);
      const ann = /<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/.exec(inner)?.[1] ?? '';
      marks = true;
      try {
        out += ` ${texToText(decode(ann))} `;
      } finally {
        marks = false;
      }
      i = end === -1 ? html.length : end + '</math>'.length;
      continue;
    }
    if (/^<\/?(?:p|div|br|li)\b/.test(tag)) out += ' ';
  }
  let s = decode(out)
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:?!)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s+-(?=[A-Za-z])/g, '-')
    .trim();
  if (s.length > max) s = `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
  return s;
}

/** A preview without its script marks (x^2 → x2), for search. */
export const previewPlain = (s: string) => [SUP, SUB, END].reduce((t, m) => t.replaceAll(m, ''), s);

export type PreviewPart = string | { tag: 'sup' | 'sub'; parts: PreviewPart[] };

/** A marked preview as text runs and nested <sup>/<sub> groups; an unclosed group ends with the string. */
export function previewParts(s: string): PreviewPart[] {
  const root: PreviewPart[] = [];
  const stack: PreviewPart[][] = [root];
  let text = '';
  const flush = () => {
    if (text) (stack[stack.length - 1] as PreviewPart[]).push(text);
    text = '';
  };
  for (const ch of s) {
    if (ch === SUP || ch === SUB) {
      flush();
      const parts: PreviewPart[] = [];
      (stack[stack.length - 1] as PreviewPart[]).push({ tag: ch === SUP ? 'sup' : 'sub', parts });
      stack.push(parts);
    } else if (ch === END) {
      flush();
      if (stack.length > 1) stack.pop();
    } else text += ch;
  }
  flush();
  return root;
}

function decode(s: string): string {
  return s
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENT[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
