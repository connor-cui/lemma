// Rich-text rendering of processed source: prose + \( \) / \[ \] math + {{diagram:n}} anchors.
//
// Output structure (consumed verbatim by apps/web; never modified after sanitizing):
//   <p>prose and inline math</p>
//   <div class="math-display" tabindex="0" role="group" aria-label="Equation (scrolls sideways if wide)">
//     display math</div>                                   (one block per \[ \]; the scroll-region
//                                                            attributes are final, CONTRACTS round-A rule 2)
//   <div class="diagram-anchor" data-diagram="n"></div>    (block level, after the sentence that
//                                                            contains the anchor, §6.5 rule 2)
// Blocks are siblings, so a consumer can split the string on the anchor divs and insert a figure
// plate between the pieces without re-parsing or altering the sanitized markup.

import { MathRenderError, type RenderMathOptions, renderMath, type StrictNote } from './katex';
import { canonicalHtml, MATH_DISPLAY_OPEN, sanitizeKatexHtml } from './sanitize';
import { type Token, tokenize } from './tokenize';

export interface MathFailure {
  tex: string;
  display: boolean;
  kind: MathRenderError['kind'];
  message: string;
  code?: string;
  unknownMacro?: string;
}

export interface RichRender {
  /** Sanitized HTML (publishable). */
  html: string;
  /** Pre-sanitize HTML. */
  rawHtml: string;
  /** Sanitizer removals (non-zero means the input was unsafe or malformed; C13). */
  removed: number;
  removedNames: string[];
  /** True when the sanitizer output equals the parse-normalized input (C13). */
  sanitizerStable: boolean;
  anchors: number[];
  failures: MathFailure[];
  notes: (StrictNote & { tex: string })[];
  /** Backslash commands found in prose (outside math), which are not supported. */
  proseCommands: string[];
}

export interface RichOptions {
  /** Render inline only (choices): no paragraphs, no anchors. */
  inline?: boolean;
  /** With `inline`: set math in display style (\displaystyle), so fractions in choices are full size. */
  displayStyle?: boolean;
  strict?: RenderMathOptions['strict'];
}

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

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderProse(raw: string, proseCommands: string[]): string {
  const value = raw.replace(/[ \t\r\n]+/g, ' ');
  let out = '';
  let i = 0;
  while (i < value.length) {
    const c = value[i] ?? '';
    if (c === '\\') {
      const pair = value.slice(i, i + 2);
      const mapped = PROSE_ESCAPES[pair];
      if (mapped !== undefined) {
        out += escapeHtml(mapped);
        i += 2;
        continue;
      }
      const cmd = /^\\([A-Za-z]+|.)/.exec(value.slice(i));
      // Unbalanced math delimiters left in prose are a C03 (delimiter balance) problem, not C01.
      if (!cmd || !['\\(', '\\)', '\\[', '\\]'].includes(cmd[0])) proseCommands.push(cmd ? cmd[0] : '\\');
      out += escapeHtml(cmd ? cmd[0] : '\\');
      i += cmd ? cmd[0].length : 1;
      continue;
    }
    if (c === '~') {
      out += ' ';
      i += 1;
      continue;
    }
    out += escapeHtml(c);
    i += 1;
  }
  return out;
}

type Block =
  | { kind: 'p'; parts: string[] }
  | { kind: 'display'; html: string }
  | { kind: 'anchor'; n: number };

const SENTENCE_END = /[.?!](?=\s|$)["')”’]*/;

export function renderRich(processedSrc: string, opts: RichOptions = {}): RichRender {
  const { tokens } = tokenize(processedSrc);
  const failures: MathFailure[] = [];
  const notes: (StrictNote & { tex: string })[] = [];
  const proseCommands: string[] = [];
  const anchors: number[] = [];
  const blocks: Block[] = [];
  let pendingAnchors: number[] = [];
  let lastProseEndsSentence = false;

  const current = (): { kind: 'p'; parts: string[] } => {
    const last = blocks[blocks.length - 1];
    if (last && last.kind === 'p') return last;
    const p = { kind: 'p' as const, parts: [] as string[] };
    blocks.push(p);
    return p;
  };
  const pushProse = (html: string) => {
    const p = current();
    const prev = p.parts[p.parts.length - 1];
    p.parts.push(prev === undefined || prev.endsWith(' ') ? html.replace(/^ +/, '') : html);
  };
  const flushAnchors = () => {
    for (const n of pendingAnchors) blocks.push({ kind: 'anchor', n });
    pendingAnchors = [];
  };
  const math = (t: Extract<Token, { type: 'math' }>, display: boolean, prefix = ''): string => {
    try {
      const r = renderMath(prefix + t.body, { display, strict: opts.strict ?? 'callback' });
      for (const n of r.notes) notes.push({ ...n, tex: t.body });
      return r.html;
    } catch (e) {
      const err =
        e instanceof MathRenderError
          ? e
          : new MathRenderError('internal', e instanceof Error ? e.message : String(e));
      failures.push({
        tex: t.body,
        display,
        kind: err.kind,
        message: err.message,
        ...(err.code ? { code: err.code } : {}),
        ...(err.unknownMacro ? { unknownMacro: err.unknownMacro } : {}),
      });
      return `<code class="math-error">${escapeHtml(t.body)}</code>`;
    }
  };

  if (opts.inline) {
    let html = '';
    for (const t of tokens) {
      if (t.type === 'text') html += renderProse(t.value, proseCommands);
      else if (t.type === 'math') html += math(t, false, opts.displayStyle ? '\\displaystyle ' : '');
      else if (t.n !== null) anchors.push(t.n);
    }
    return finish(html.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, ''), { anchors, failures, notes, proseCommands });
  }

  for (const t of tokens) {
    if (t.type === 'anchor') {
      if (t.n !== null) {
        anchors.push(t.n);
        pendingAnchors.push(t.n);
        // Already at a sentence boundary (or at the start of a block): place the figure here.
        const last = blocks[blocks.length - 1];
        if (last?.kind !== 'p' || last.parts.length === 0 || lastProseEndsSentence) {
          flushAnchors();
          lastProseEndsSentence = false;
        }
      }
      continue;
    }
    if (t.type === 'math') {
      if (t.display) {
        blocks.push({ kind: 'display', html: math(t, true) });
        flushAnchors();
      } else {
        current().parts.push(math(t, false));
      }
      lastProseEndsSentence = false;
      continue;
    }
    // Prose: split into paragraphs on blank lines; place pending anchors after the sentence end.
    const paras = t.value.split(/\n[ \t]*\n/);
    paras.forEach((para, idx) => {
      if (idx > 0) {
        flushAnchors();
        blocks.push({ kind: 'p', parts: [] });
      }
      let rest = para;
      while (pendingAnchors.length > 0) {
        const m = SENTENCE_END.exec(rest);
        if (!m) break;
        const cut = m.index + m[0].length;
        pushProse(renderProse(rest.slice(0, cut), proseCommands));
        flushAnchors();
        rest = rest.slice(cut).replace(/^\s+/, '');
        if (rest.length > 0) blocks.push({ kind: 'p', parts: [] });
      }
      if (rest.length > 0) {
        pushProse(renderProse(rest, proseCommands));
        lastProseEndsSentence = /[.?!]["')”’]*\s*$/.test(rest);
      }
    });
  }
  flushAnchors();

  const html = blocks
    .map((b) => {
      if (b.kind === 'anchor') return `<div class="diagram-anchor" data-diagram="${b.n}"></div>`;
      if (b.kind === 'display') return `${MATH_DISPLAY_OPEN}${b.html}</div>`;
      const inner = b.parts.join('').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
      return inner.length > 0 ? `<p>${inner}</p>` : '';
    })
    .join('');
  return finish(html, { anchors, failures, notes, proseCommands });
}

/**
 * A flat copy of a string. KaTeX builds its output by concatenation, and V8 keeps such strings as
 * trees of pieces that use many times their length; at M2 scale (17k problems) that matters.
 */
export function flatString(s: string): string {
  return s.length === 0 ? s : Buffer.from(s, 'utf8').toString('utf8');
}

function finish(
  rawHtml: string,
  rest: Pick<RichRender, 'anchors' | 'failures' | 'notes' | 'proseCommands'>,
): RichRender {
  const s = sanitizeKatexHtml(rawHtml);
  const sanitizerStable = s.removed === 0 && s.html === canonicalHtml(rawHtml);
  return {
    html: flatString(s.html),
    rawHtml,
    removed: s.removed,
    removedNames: s.removedNames,
    sanitizerStable,
    ...rest,
  };
}
