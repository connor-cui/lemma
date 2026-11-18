// A speakable form of a choice's sanitized HTML (UI-A-04, §9.9 items 1 and 3), computed at build time.
// The accessible-name algorithm flattens KaTeX's MathML, so "179/760" becomes "179 760". The page gives
// each choice radio an explicit name (`aria-labelledby` → the letter plus a hidden span holding this
// text) and leaves the visible choice markup exactly as the pipeline produced it.
//
// This reads the HTML; it never rewrites it. Input is the render pipeline's sanitized output, so a small
// tag tokenizer is enough: subtrees marked aria-hidden="true" (KaTeX's visual HTML) are skipped, and
// <math> subtrees are spoken from their MathML structure.

interface Node {
  tag: string;
  attrs: Record<string, string>;
  children: (Node | string)[];
}

const VOID = new Set(['br', 'img', 'hr', 'wbr', 'input', 'meta', 'link', 'col', 'area', 'source']);

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  minus: '−',
  times: '×',
  middot: '·',
  le: '≤',
  ge: '≥',
  ne: '≠',
  pi: 'π',
};

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function parseAttrs(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of src.matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    const name = (m[1] ?? '').toLowerCase();
    if (name) out[name] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

/** Parses well-formed (sanitized) HTML into a tree. Comments are dropped. */
export function parseHtml(html: string): Node {
  const root: Node = { tag: '#root', attrs: {}, children: [] };
  const stack: Node[] = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s[^>]*?)?)(\/?)>|([^<]+)/g;
  for (const m of html.matchAll(re)) {
    const top = stack[stack.length - 1] as Node;
    if (m[5] !== undefined) {
      top.children.push(decode(m[5]));
    } else if (m[1] !== undefined) {
      const tag = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i]?.tag === tag) {
          stack.length = i;
          break;
        }
      }
    } else if (m[2] !== undefined) {
      const tag = m[2].toLowerCase();
      const node: Node = { tag, attrs: parseAttrs(m[3] ?? ''), children: [] };
      top.children.push(node);
      if (m[4] !== '/' && !VOID.has(tag)) stack.push(node);
    }
  }
  return root;
}

const OPERATORS: Record<string, string> = {
  '+': 'plus',
  '-': 'minus',
  '−': 'minus',
  '±': 'plus or minus',
  '×': 'times',
  '⋅': 'times',
  '·': 'times',
  '*': 'times',
  '÷': 'divided by',
  '/': 'divided by',
  '=': 'equals',
  '≠': 'is not equal to',
  '<': 'is less than',
  '>': 'is greater than',
  '≤': 'is at most',
  '≥': 'is at least',
  '%': 'percent',
  '!': 'factorial',
  '…': 'dot dot dot',
  '⋯': 'dot dot dot',
  '°': 'degrees',
  '∘': 'degrees',
  '′': 'prime',
};

const IDENTIFIERS: Record<string, string> = {
  π: 'pi',
  θ: 'theta',
  α: 'alpha',
  β: 'beta',
  γ: 'gamma',
  '∞': 'infinity',
};

const ORDINAL: Record<string, string> = { '2': 'square', '3': 'cube', '4': 'fourth', '5': 'fifth' };

function textOf(n: Node | string): string {
  if (typeof n === 'string') return n;
  return n.children.map(textOf).join('');
}

function elems(n: Node): Node[] {
  return n.children.filter((c): c is Node => typeof c !== 'string');
}

/** True for a single number or identifier, which needs no "the fraction … end fraction" bracketing. */
function simple(n: Node): boolean {
  if (n.tag === 'mn' || n.tag === 'mi') return true;
  if (n.tag === 'mrow') {
    const kids = elems(n);
    return kids.length === 1 && simple(kids[0] as Node);
  }
  return false;
}

function speakMath(n: Node | string): string {
  if (typeof n === 'string') return n.trim();
  const kids = elems(n);
  const k = (i: number) => speakMath(kids[i] ?? '');
  switch (n.tag) {
    case 'annotation':
    case 'annotation-xml':
      return '';
    case 'semantics':
      return k(0);
    case 'mn':
      return textOf(n).trim();
    case 'mi': {
      const t = textOf(n).trim();
      return IDENTIFIERS[t] ?? t;
    }
    case 'mo': {
      const t = textOf(n).trim();
      return OPERATORS[t] ?? t;
    }
    case 'mtext':
      return textOf(n).trim();
    case 'mspace':
      return '';
    case 'mfrac': {
      const [a, b] = [kids[0], kids[1]];
      if (a && b && simple(a) && simple(b)) return `${k(0)} over ${k(1)}`;
      return `the fraction ${k(0)} over ${k(1)}, end fraction`;
    }
    case 'msqrt':
      return `the square root of ${kids.map(speakMath).join(' ')}, end root`;
    case 'mroot': {
      const idx = textOf(kids[1] ?? '').trim();
      return `the ${ORDINAL[idx] ?? `${idx}th`} root of ${k(0)}, end root`;
    }
    case 'msup': {
      const e = textOf(kids[1] ?? '').trim();
      if (e === '2') return `${k(0)} squared`;
      if (e === '3') return `${k(0)} cubed`;
      if (e === '∘' || e === '°') return `${k(0)} degrees`;
      if (e === '′') return `${k(0)} prime`;
      return `${k(0)} to the power ${k(1)}`;
    }
    case 'msub':
      return `${k(0)} sub ${k(1)}`;
    case 'msubsup':
      return `${k(0)} sub ${k(1)} to the power ${k(2)}`;
    case 'mover':
    case 'munder':
    case 'munderover':
      return kids.map(speakMath).join(' ');
    default:
      return kids.length ? kids.map(speakMath).filter(Boolean).join(' ') : textOf(n).trim();
  }
}

function speakNode(n: Node | string): string {
  if (typeof n === 'string') return n;
  if (n.attrs['aria-hidden'] === 'true') return '';
  if (n.tag === 'math') return ` ${speakMath(n)} `;
  if (n.tag === 'img') return n.attrs.alt ? ` ${n.attrs.alt} ` : '';
  if (n.tag === 'script' || n.tag === 'style') return '';
  return n.children.map(speakNode).join('');
}

/** "179 over 760", "the square root of 2, end root", plain text unchanged. Whitespace collapsed. */
export function speakableText(html: string): string {
  return speakNode(parseHtml(html)).replace(/\s+/g, ' ').trim();
}
