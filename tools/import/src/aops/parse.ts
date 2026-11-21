// Parses a saved AoPS Wiki page (MediaWiki output) into problems or an answer key (M2 importer).
//
// Defensive by design: the parser walks the content area in document order, so wrapper divs,
// `<div class="mw-heading">` heading wrappers, `<p>` splits and inline vs display LaTeX images all
// land in the same linear stream. Anything it can't turn into statement source without guessing
// (a LaTeX image without alt text, a table, choices that don't split into (A)–(E)) fails that one
// problem with a reason; the rest of the page still imports.

import { type Element, elements, find, hasClass, headingLevel, isHeading, type Node, textOf } from './html';
import type { PageIdentity } from './page';
import { altToMath, escapeProse, type Seg, splitChoices, stripInvisible } from './tex';

export interface ParsedFigure {
  /** Diagram number (anchor `{{diagram:n}}`), in order of appearance. */
  n: number;
  role: 'statement' | 'choice_A' | 'choice_B' | 'choice_C' | 'choice_D' | 'choice_E';
  /** The <img src> as written on the page. */
  src: string;
  /** The page's alt, when it is a usable description (not Asymptote code or a file name). */
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface ParsedChoice {
  label: string;
  src: string;
  diagram_role?: ParsedFigure['role'];
}

export interface ParsedProblem {
  n: number;
  sectionId: string;
  statement: string;
  choices: ParsedChoice[] | null;
  figures: ParsedFigure[];
  notes: string[];
  notToScale: boolean;
}

export interface ProblemFailure {
  n: number | null;
  sectionId: string | null;
  reason: string;
}

export interface ParsedProblemsPage {
  problems: ParsedProblem[];
  failures: ProblemFailure[];
  notes: string[];
}

export type Format = 'mc5' | 'int_0_999' | 'proof';

// ------------------------------------------------------------------------------------------------
// Content area and linearization

/** The wiki article body: `.mw-parser-output`, else `#mw-content-text`, `#bodyContent`, `#content`, `<body>`. */
export function contentRoot(doc: Element): Element {
  return (
    find(doc, (e) => hasClass(e, 'mw-parser-output')) ??
    find(doc, (e) => e.attrs.id === 'mw-content-text') ??
    find(doc, (e) => e.attrs.id === 'bodyContent') ??
    find(doc, (e) => e.attrs.id === 'content') ??
    find(doc, (e) => e.tag === 'body') ??
    doc
  );
}

type Item =
  | { kind: 'heading'; el: Element; level: number; text: string; id: string }
  | { kind: 'block'; node: Node };

const SKIP_CLASSES = [
  'mw-editsection',
  'toc',
  'printfooter',
  'catlinks',
  'mw-jump-link',
  'noprint',
  'navbox',
];

function skippable(e: Element): boolean {
  if (e.attrs.id === 'toc' || e.attrs.id === 'catlinks' || e.attrs.id === 'siteSub') return true;
  return SKIP_CLASSES.some((c) => hasClass(e, c));
}

function headingText(h: Element): string {
  const parts: string[] = [];
  const visit = (n: Node) => {
    if (n.type === 'text') parts.push(n.text);
    else if (n.type === 'el' && !skippable(n) && n.tag !== 'script' && n.tag !== 'style')
      for (const c of n.children) visit(c);
  };
  visit(h);
  return parts
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/\[\s*edit\s*\]/gi, '')
    .trim();
}

function headingId(h: Element, text: string): string {
  const span = find(h, (e) => hasClass(e, 'mw-headline') && Boolean(e.attrs.id));
  return span?.attrs.id || h.attrs.id || text.replace(/\s+/g, '_');
}

function containsHeading(e: Element): boolean {
  return elements(e).some((x) => x !== e && isHeading(x));
}

/** The content area as a flat stream of headings and blocks, in document order. */
export function linearize(root: Element): Item[] {
  const out: Item[] = [];
  const visit = (n: Node) => {
    if (n.type === 'comment') return;
    if (n.type === 'text') {
      if (n.text.trim()) out.push({ kind: 'block', node: n });
      return;
    }
    if (skippable(n)) return;
    if (isHeading(n)) {
      const text = headingText(n);
      out.push({ kind: 'heading', el: n, level: headingLevel(n), text, id: headingId(n, text) });
      return;
    }
    if (containsHeading(n)) {
      for (const c of n.children) visit(c);
      return;
    }
    out.push({ kind: 'block', node: n });
  };
  for (const c of root.children) visit(c);
  return out;
}

// ------------------------------------------------------------------------------------------------
// Blocks to segments

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'center',
  'blockquote',
  'li',
  'dd',
  'dt',
  'ul',
  'ol',
  'dl',
  'section',
  'article',
  'figure',
  'figcaption',
  'h4',
  'h5',
  'h6',
]);
const UNSUPPORTED = new Set([
  'table',
  'pre',
  'math',
  'svg',
  'iframe',
  'video',
  'audio',
  'form',
  'canvas',
  'object',
]);
const IGNORED = new Set(['style', 'noscript', 'link', 'meta', 'input', 'button', 'hr']);

const IMAGE_FILE = /\.(png|gif|jpe?g|svg|webp)$/i;

function isAsyAlt(alt: string): boolean {
  return /^\s*\[asy\]/i.test(alt) || /\b(size|draw|unitsize|label|filldraw|dot)\s*\(/.test(alt);
}

function isLatexImg(e: Element): boolean {
  return ['latex', 'latexcenter', 'latexleft', 'latexright', 'mwe-math-fallback-image-inline', 'tex'].some(
    (c) => hasClass(e, c),
  );
}

/** The usable alt of a figure: none for Asymptote code, file names or very short strings. */
function figureAlt(alt: string | undefined): string | null {
  const a = (alt ?? '').replace(/\s+/g, ' ').trim();
  if (a.length < 10 || isAsyAlt(a) || IMAGE_FILE.test(a) || /^\$|\\\[|\\\(/.test(a)) return null;
  return a.length > 250 ? null : a;
}

interface SegCtx {
  segs: Seg[];
  figures: { src: string; alt: string | null; width: number | null; height: number | null }[];
  errors: string[];
  notes: string[];
  /**
   * Text already carries TeX as \( \) and \[ \] (pre-rendered data sets such as Trivial): math
   * is split out of the text, every <img> is a figure, and a bare "Solution" paragraph ends the problem.
   */
  texInText: boolean;
}

/** Finds the closing delimiter of a math span, honouring backslash pairs; -1 when unclosed. */
function closeAt(s: string, from: number, closer: string): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') {
      if (s.startsWith(closer, i)) return i;
      i += 1;
    }
  }
  return -1;
}

/**
 * Splits text holding \( \) / \[ \] math into text and math segments. A lone `$` stays text
 * (it is escaped as a literal dollar later). Returns an error for an unclosed delimiter.
 */
export function splitTexText(s: string): Seg[] | { error: string } {
  const out: Seg[] = [];
  let text = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] === '\\' && (s[i + 1] === '(' || s[i + 1] === '[')) {
      const display = s[i + 1] === '[';
      const end = closeAt(s, i + 2, display ? '\\]' : '\\)');
      if (end < 0)
        return { error: `unclosed ${display ? '\\[' : '\\('} in ${JSON.stringify(s.slice(i, i + 40))}` };
      if (text) out.push({ t: 'text', s: text });
      text = '';
      const body = s.slice(i + 2, end).trim();
      if (body) out.push({ t: 'math', s: body, display });
      i = end + 2;
      continue;
    }
    text += s[i];
    i += 1;
  }
  if (text) out.push({ t: 'text', s: text });
  return out;
}

function dim(v: string | undefined): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function pushText(ctx: SegCtx, s: string) {
  const { out, removed } = stripInvisible(s);
  if (removed > 0)
    ctx.notes.push(`removed ${removed} invisible character(s) (zero-width space, soft hyphen, …)`);
  if (!out) return;
  if (ctx.texInText && /\\[([]/.test(out)) {
    const parts = splitTexText(out);
    if ('error' in parts) {
      ctx.errors.push(parts.error);
      return;
    }
    for (const part of parts) {
      if (part.t === 'text') pushPlain(ctx, part.s);
      else {
        if (part.t === 'math' && part.display) pushPara(ctx);
        ctx.segs.push(part);
        if (part.t === 'math' && part.display) pushPara(ctx);
      }
    }
    return;
  }
  pushPlain(ctx, out);
}

function pushPlain(ctx: SegCtx, out: string) {
  const last = ctx.segs[ctx.segs.length - 1];
  if (last?.t === 'text') last.s += out;
  else ctx.segs.push({ t: 'text', s: out });
}

function pushPara(ctx: SegCtx) {
  const last = ctx.segs[ctx.segs.length - 1];
  if (last && last.t !== 'para') ctx.segs.push({ t: 'para' });
}

function imageToSeg(e: Element, ctx: SegCtx) {
  const alt = e.attrs.alt ?? '';
  const centered = hasClass(e, 'latexcenter');
  // LaTeX renders are PNG files; an SVG, GIF or JPEG is always a figure, whatever its class.
  const srcPath = (e.attrs.src ?? '').replace(/[?#].*$/, '');
  const notARender = /\.(svg|gif|jpe?g|webp)$/i.test(srcPath);
  if (!ctx.texInText && isLatexImg(e) && !isAsyAlt(alt) && !notARender) {
    if (!('alt' in e.attrs) || !alt.trim()) {
      ctx.errors.push(
        `a LaTeX image (${e.attrs.src ?? 'no src'}) has no alt text, so its formula is unknown`,
      );
      return;
    }
    const m = altToMath(alt, centered);
    if ('error' in m) {
      ctx.errors.push(m.error);
      return;
    }
    if (m.note) ctx.notes.push(m.note);
    if (m.display) pushPara(ctx);
    ctx.segs.push({ t: 'math', s: m.body, display: m.display });
    if (m.display) pushPara(ctx);
    return;
  }
  const src = e.attrs.src ?? '';
  if (!src) {
    ctx.errors.push('an image without src');
    return;
  }
  ctx.figures.push({ src, alt: figureAlt(alt), width: dim(e.attrs.width), height: dim(e.attrs.height) });
  // The renderer places a figure after the sentence it sits in, so no paragraph break is needed.
  ctx.segs.push({ t: 'fig', k: ctx.figures.length });
}

function toSegs(n: Node, ctx: SegCtx) {
  if (n.type === 'comment') return;
  if (n.type === 'text') {
    pushText(ctx, n.text);
    return;
  }
  const e = n;
  if (skippable(e) || IGNORED.has(e.tag)) return;
  if (e.tag === 'sup' && hasClass(e, 'reference')) return;
  if (e.tag === 'script') {
    const type = (e.attrs.type ?? '').toLowerCase();
    if (type.startsWith('math/tex')) {
      const body = e.children
        .map((c) => (c.type === 'text' ? c.text : ''))
        .join('')
        .trim();
      if (!body) return;
      const display = type.includes('mode=display');
      if (display) pushPara(ctx);
      ctx.segs.push({ t: 'math', s: body, display });
      if (display) pushPara(ctx);
    }
    return;
  }
  if (e.tag === 'img') {
    imageToSeg(e, ctx);
    return;
  }
  if (e.tag === 'br') {
    pushText(ctx, ' ');
    return;
  }
  if (UNSUPPORTED.has(e.tag)) {
    ctx.errors.push(`a <${e.tag}> in the problem (not supported; check the problem on the page)`);
    return;
  }
  if ((e.tag === 'sup' || e.tag === 'sub') && e.children.every((c) => c.type === 'text')) {
    const t = textOf(e).trim();
    if (t) {
      const esc = t.replace(/[\\{}$&#%_^~]/g, (c) => `\\${c}`);
      ctx.segs.push({ t: 'math', s: `{}${e.tag === 'sup' ? '^' : '_'}{\\text{${esc}}}`, display: false });
    }
    return;
  }
  if (e.tag === 'ol') {
    // Keep the numbering of an ordered list ("1. ...") as text.
    pushPara(ctx);
    let k = 0;
    for (const c of e.children) {
      if (c.type === 'el' && c.tag === 'li') {
        k += 1;
        pushPara(ctx);
        pushText(ctx, `${k}. `);
        for (const cc of c.children) toSegs(cc, ctx);
        pushPara(ctx);
      } else toSegs(c, ctx);
    }
    pushPara(ctx);
    return;
  }
  const block = BLOCK_TAGS.has(e.tag);
  if (block) pushPara(ctx);
  for (const c of e.children) toSegs(c, ctx);
  if (block) pushPara(ctx);
}

/** A "Solution" / "See also" link paragraph: where the problem statement ends. */
function isSolutionLink(n: Node, bareToo = false): boolean {
  if (n.type !== 'el') return false;
  const t = textOf(n).replace(/\s+/g, ' ').trim();
  if (!t) return false;
  const hasLink = bareToo || elements(n).some((x) => x.tag === 'a');
  return hasLink && /^(\[?\s*)?(solutions?|see also|video solutions?|solution \d+)\s*\]?$/i.test(t);
}

// ------------------------------------------------------------------------------------------------
// Serialization

const WS = /[ \t\r\n\f]+/g;

function cleanText(s: string): string {
  return s.replace(WS, ' ');
}

function serializeStatement(segs: readonly Seg[], figN: (k: number) => number): string {
  let out = '';
  for (const s of segs) {
    if (s.t === 'text') out += escapeProse(cleanText(s.s));
    else if (s.t === 'math') out += s.display ? `\n\\[${s.s}\\]\n` : `\\(${s.s}\\)`;
    else if (s.t === 'fig') out += ` {{diagram:${figN(s.k)}}} `;
    else out += '\n\n';
  }
  return out
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function serializeChoice(segs: readonly Seg[]): string {
  return segs
    .map((s) => (s.t === 'text' ? escapeProse(cleanText(s.s)) : s.t === 'math' ? `\\(${s.s}\\)` : ' '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const NOT_TO_SCALE = /\bnot\s+(?:necessarily\s+)?(?:drawn\s+)?to\s+scale\b/i;

/** Turns one problem section's blocks into a parsed problem, or a failure reason. */
export function parseSection(
  n: number,
  sectionId: string,
  blocks: readonly Node[],
  format: Format,
  opts: { texInText?: boolean } = {},
): ParsedProblem | ProblemFailure {
  const ctx: SegCtx = { segs: [], figures: [], errors: [], notes: [], texInText: opts.texInText ?? false };
  for (const b of blocks) {
    if (isSolutionLink(b, ctx.texInText)) break;
    toSegs(b, ctx);
  }
  while (ctx.segs[0]?.t === 'para') ctx.segs.shift();
  while (ctx.segs[ctx.segs.length - 1]?.t === 'para') ctx.segs.pop();
  if (ctx.errors.length > 0) return { n, sectionId, reason: [...new Set(ctx.errors)].join('; ') };
  if (ctx.segs.every((s) => s.t === 'para' || (s.t === 'text' && !s.s.trim())))
    return { n, sectionId, reason: 'empty problem section' };

  let statementSegs: Seg[] = ctx.segs;
  let choices: ParsedChoice[] | null = null;
  const roles = new Map<number, ParsedFigure['role']>();
  const notes = [...new Set(ctx.notes)];
  if (format === 'mc5') {
    const split = splitChoices(ctx.segs);
    if (!split.ok) return { n, sectionId, reason: split.error };
    statementSegs = [...split.before];
    const trailing = split.after.filter((s) => s.t !== 'para' && !(s.t === 'text' && !s.s.trim()));
    if (trailing.length > 0) {
      statementSegs.push({ t: 'para' }, ...split.after);
      notes.push('content after the answer choices was kept at the end of the statement');
    }
    choices = split.choices.map((c) => {
      const out: ParsedChoice = { label: c.label, src: serializeChoice(c.segs) };
      if (c.fig !== null) {
        const role = `choice_${c.label}` as ParsedFigure['role'];
        roles.set(c.fig, role);
        out.diagram_role = role;
      }
      return out;
    });
  }
  const figN = (k: number) => k;
  const statement = serializeStatement(statementSegs, figN);
  if (!statement.replace(/\{\{diagram:\d+\}\}/g, '').trim())
    return { n, sectionId, reason: 'empty statement' };
  const prose = statementSegs
    .filter((s): s is Extract<Seg, { t: 'text' }> => s.t === 'text')
    .map((s) => s.s)
    .join(' ');
  const notToScale = NOT_TO_SCALE.test(prose);
  const figures: ParsedFigure[] = ctx.figures.map((f, i) => ({
    n: i + 1,
    role: roles.get(i + 1) ?? 'statement',
    src: f.src,
    alt: f.alt,
    width: f.width,
    height: f.height,
  }));
  // A figure inside the choice region that no choice claimed would have no anchor.
  const anchored = new Set(statementSegs.flatMap((s) => (s.t === 'fig' ? [s.k] : [])));
  for (const f of figures)
    if (f.role === 'statement' && !anchored.has(f.n))
      return {
        n,
        sectionId,
        reason: `figure ${f.n} sits between the answer choices without belonging to one`,
      };
  return { n, sectionId, statement, choices, figures, notes, notToScale };
}

const PROBLEM_HEADING = /^problem\s*#?\s*(\d{1,2})\b/i;

/** Parses every "Problem n" section of a Problems page (or the "Problem" section of a single-problem page). */
export function parseProblemsPage(doc: Element, page: PageIdentity, format: Format): ParsedProblemsPage {
  const items = linearize(contentRoot(doc));
  const problems: ParsedProblem[] = [];
  const failures: ProblemFailure[] = [];
  const notes: string[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < items.length; i++) {
    const h = items[i];
    if (h?.kind !== 'heading') continue;
    let n: number | null = null;
    if (page.kind === 'problem') {
      if (/^problem\b/i.test(h.text) && !seen.has(page.n ?? 0)) n = page.n ?? null;
    } else {
      const m = PROBLEM_HEADING.exec(h.text);
      if (m) n = Number(m[1]);
    }
    if (n === null) continue;
    const blocks: Node[] = [];
    for (let j = i + 1; j < items.length; j++) {
      const it = items[j];
      if (!it || it.kind === 'heading') break;
      blocks.push(it.node);
    }
    if (seen.has(n)) {
      failures.push({ n, sectionId: h.id, reason: `a second "Problem ${n}" section (kept the first)` });
      continue;
    }
    seen.add(n);
    const r = parseSection(n, h.id, blocks, format);
    if ('reason' in r) failures.push(r);
    else problems.push(r);
  }
  if (problems.length === 0 && failures.length === 0) notes.push('no "Problem n" headings found on the page');
  return { problems, failures, notes };
}

// ------------------------------------------------------------------------------------------------
// Answer Key pages

export interface ParsedKey {
  answers: string[];
  /** Problem number → extra accepted answers ("C or D" on the key page). */
  accepted: Record<string, string[]>;
  notes: string[];
}

/** One answer from a key list item: "C", "(C)", "C.", "033", "C or D", "C, D". */
export function parseKeyItem(
  raw: string,
  format: 'mc5' | 'int_0_999',
): { answer: string; alt: string[] } | null {
  const t = raw.replace(/\s+/g, ' ').trim();
  if (format === 'mc5') {
    const one = /^\(?\s*([A-E])\s*\)?\.?$/i.exec(t);
    if (one) return { answer: (one[1] ?? '').toUpperCase(), alt: [] };
    const many = /^\(?([A-E])\)?(?:\s*(?:,|or|and|\/|&)\s*\(?([A-E])\)?)+\.?$/i.exec(t);
    if (many) {
      const letters = [...t.toUpperCase().matchAll(/[A-E]/g)].map((m) => m[0]);
      return { answer: letters[0] ?? '', alt: [...new Set(letters.slice(1))] };
    }
    return null;
  }
  // "080 or 081 (both were accepted)": every listed value is accepted; a parenthetical note is dropped.
  const core = t.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const vals = core.split(/\s*(?:,|\bor\b|\band\b|\/)\s*/).filter(Boolean);
  if (vals.length === 0 || vals.some((v) => !/^0*\d{1,3}\.?$/.test(v))) return null;
  const nums = vals.map((v) => Number(v.replace(/\.$/, '')));
  if (nums.some((v) => v > 999)) return null;
  const [first, ...rest] = nums.map(String);
  return { answer: first as string, alt: [...new Set(rest)].filter((x) => x !== first) };
}

/** The answers on an Answer Key page: the first ordered list with enough items. */
export function parseAnswerKeyPage(
  doc: Element,
  format: 'mc5' | 'int_0_999',
  nProblems: number,
): ParsedKey | { error: string } {
  const root = contentRoot(doc);
  const lists = elements(root).filter((e) => e.tag === 'ol' || e.tag === 'ul');
  const list = lists.find(
    (l) => l.children.filter((c) => c.type === 'el' && c.tag === 'li').length >= nProblems,
  );
  if (!list) return { error: `no list with ${nProblems} answers on the Answer Key page` };
  const items = list.children.filter((c): c is Element => c.type === 'el' && c.tag === 'li');
  if (items.length !== nProblems)
    return { error: `the answer list has ${items.length} items for ${nProblems} problems` };
  const answers: string[] = [];
  const accepted: Record<string, string[]> = {};
  const notes: string[] = [];
  const bad: string[] = [];
  items.forEach((li, i) => {
    const text = textOf(li);
    const r = parseKeyItem(text, format);
    if (!r) {
      bad.push(`#${i + 1} ${JSON.stringify(text.trim().slice(0, 30))}`);
      return;
    }
    answers.push(r.answer);
    if (r.alt.length > 0) {
      accepted[String(i + 1)] = r.alt;
      notes.push(
        `#${i + 1}: the key lists more than one answer (${[r.answer, ...r.alt].join(', ')}); all are accepted`,
      );
    }
  });
  if (bad.length > 0) return { error: `unreadable answers: ${bad.join(', ')}` };
  return { answers, accepted, notes };
}
