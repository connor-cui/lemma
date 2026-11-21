// A small, forgiving HTML parser for saved AoPS Wiki pages (M2 importer). No dependencies: it builds
// an element tree good enough for MediaWiki output saved by a browser ("Webpage, complete"), and
// tolerates the usual mess: unclosed <p> and <li>, stray end tags, attributes without quotes,
// comments, raw-text elements and wrapper divs. Input is untrusted; nothing here executes or
// fetches anything, and the tree is bounded by the input size.

export interface Element {
  type: 'el';
  tag: string;
  attrs: Record<string, string>;
  children: Node[];
  parent: Element | null;
}

export interface Text {
  type: 'text';
  text: string;
}

export interface Comment {
  type: 'comment';
  text: string;
}

export type Node = Element | Text | Comment;

const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'noscript', 'xmp']);
/** Block-level starts that implicitly close an open <p>. */
const CLOSES_P = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'center',
  'details',
  'div',
  'dl',
  'fieldset',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
]);

const NAMED: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  times: '×',
  divide: '÷',
  minus: '−',
  deg: '°',
  middot: '·',
  rarr: '→',
  larr: '←',
  le: '≤',
  ge: '≥',
  ne: '≠',
  pi: 'π',
  copy: '©',
  shy: '\u00ad',
  thinsp: ' ',
  ensp: ' ',
  emsp: ' ',
  zwj: '\u200d',
  zwnj: '\u200c',
  lrm: '\u200e',
  rlm: '\u200f',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  sup2: '²',
  sup3: '³',
  prime: '′',
  Prime: '″',
  bull: '•',
  sdot: '⋅',
  plusmn: '±',
  infin: '∞',
  eacute: 'é',
  egrave: 'è',
  ouml: 'ö',
  uuml: 'ü',
  auml: 'ä',
  ccedil: 'ç',
};

/** Decodes character references. Unknown named references are kept as written. */
export function decodeEntities(s: string): string {
  if (!s.includes('&')) return s;
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#\d{1,7}|[A-Za-z][A-Za-z0-9]{1,31});?/g, (m, ref: string) => {
    if (ref.startsWith('#')) {
      const cp = ref[1] === 'x' || ref[1] === 'X' ? Number.parseInt(ref.slice(2), 16) : Number(ref.slice(1));
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return '�';
      return String.fromCodePoint(cp);
    }
    const v = NAMED[ref];
    // Without a semicolon only the classic entities are honoured (as browsers do for these).
    if (v === undefined || (!m.endsWith(';') && !['amp', 'lt', 'gt', 'quot', 'nbsp'].includes(ref))) return m;
    return v;
  });
}

function parseAttrs(src: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of src.matchAll(re)) {
    const name = (m[1] ?? '').toLowerCase();
    if (!name || name in attrs) continue;
    attrs[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function el(tag: string, attrs: Record<string, string>, parent: Element | null): Element {
  return { type: 'el', tag, attrs, children: [], parent };
}

/** Parses an HTML document into a tree rooted at a synthetic `#document` element. */
export function parseHtml(html: string): Element {
  const root = el('#document', {}, null);
  let cur = root;
  const append = (n: Node) => {
    cur.children.push(n);
  };
  const openTags = () => {
    const out: string[] = [];
    for (let e: Element | null = cur; e && e !== root; e = e.parent) out.push(e.tag);
    return out;
  };
  const closeTo = (tag: string): boolean => {
    for (let e: Element | null = cur; e && e !== root; e = e.parent) {
      if (e.tag === tag) {
        cur = e.parent ?? root;
        return true;
      }
    }
    return false;
  };
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) {
      append({ type: 'text', text: decodeEntities(html.slice(i)) });
      break;
    }
    if (lt > i) append({ type: 'text', text: decodeEntities(html.slice(i, lt)) });
    i = lt;
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      const stop = end < 0 ? n : end;
      append({ type: 'comment', text: html.slice(i + 4, stop) });
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (html.startsWith('<!', i) || html.startsWith('<?', i)) {
      const end = html.indexOf('>', i);
      i = end < 0 ? n : end + 1;
      continue;
    }
    const m = /^<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(html.slice(i, i + 65536));
    if (!m) {
      // A lone '<' in text.
      append({ type: 'text', text: '<' });
      i += 1;
      continue;
    }
    i += m[0].length;
    const closing = m[1] === '/';
    const tag = (m[2] ?? '').toLowerCase();
    let rest = m[3] ?? '';
    if (closing) {
      if (tag === 'p' && !openTags().includes('p')) {
        // </p> without <p>: browsers insert an empty paragraph; nothing to keep.
        continue;
      }
      closeTo(tag);
      continue;
    }
    const selfClosing = /\/\s*$/.test(rest);
    if (selfClosing) rest = rest.replace(/\/\s*$/, '');
    if (CLOSES_P.has(tag) && cur.tag === 'p') cur = cur.parent ?? root;
    if (tag === 'li') {
      // A new <li> closes the previous one in the same list.
      for (let e: Element | null = cur; e && e !== root; e = e.parent) {
        if (e.tag === 'ul' || e.tag === 'ol') break;
        if (e.tag === 'li') {
          cur = e.parent ?? root;
          break;
        }
      }
    }
    const node = el(tag, parseAttrs(rest), cur);
    append(node);
    if (VOID.has(tag) || selfClosing) continue;
    if (RAW_TEXT.has(tag)) {
      const close = html.toLowerCase().indexOf(`</${tag}`, i);
      const stop = close < 0 ? n : close;
      const body = html.slice(i, stop);
      node.children.push({ type: 'text', text: tag === 'title' ? decodeEntities(body) : body });
      const gt = close < 0 ? -1 : html.indexOf('>', close);
      i = gt < 0 ? n : gt + 1;
      continue;
    }
    cur = node;
  }
  return root;
}

// ------------------------------------------------------------------------------------------------
// Queries

export function* walk(node: Node): Generator<Node> {
  yield node;
  if (node.type === 'el') for (const c of node.children) yield* walk(c);
}

export function elements(node: Node): Element[] {
  const out: Element[] = [];
  for (const n of walk(node)) if (n.type === 'el') out.push(n);
  return out;
}

export function hasClass(e: Element, cls: string): boolean {
  return (e.attrs.class ?? '').split(/\s+/).includes(cls);
}

export function find(node: Node, pred: (e: Element) => boolean): Element | null {
  for (const n of walk(node)) if (n.type === 'el' && pred(n)) return n;
  return null;
}

export function findAll(node: Node, pred: (e: Element) => boolean): Element[] {
  return elements(node).filter(pred);
}

/** Text content (raw-text elements such as <script> and <style> excluded). */
export function textOf(node: Node): string {
  if (node.type === 'text') return node.text;
  if (node.type === 'comment') return '';
  if (node.tag === 'script' || node.tag === 'style' || node.tag === 'noscript') return '';
  return node.children.map(textOf).join('');
}

export function isHeading(e: Element): boolean {
  return /^h[1-6]$/.test(e.tag);
}

export function headingLevel(e: Element): number {
  return Number(e.tag.slice(1));
}
