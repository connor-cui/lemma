// KaTeX 0.19.1 wrapper with the blueprint §6.2 settings. Content is untrusted: trust is off, the
// strict callback fails `htmlExtension` and `symbolNotInFont`, expansion and size are bounded, and
// every call gets a fresh copy of the frozen macro table. Content may not define macros (`\def`,
// `\gdef`, `\newcommand`, ... are rejected before KaTeX runs), so nothing can leak between calls.
// See docs/m1/deviations-content.md for why the object handed to KaTeX is a copy, not frozen.

import katex from 'katex';
import { MAX_FORMULA_BYTES, MAX_FORMULA_HTML_BYTES, MAX_NESTING_DEPTH } from './limits';
import macroMapV1 from './macro-map.v1.json' with { type: 'json' };
import macrosV1 from './macros.v1.json' with { type: 'json' };

export const KATEX_VERSION: string = katex.version;
export const MACROS_VERSION = 'v1';

/** Strict codes that always fail rendering (§6.2). */
export const FATAL_STRICT_CODES: ReadonlySet<string> = new Set(['htmlExtension', 'symbolNotInFont']);

export interface StrictNote {
  code: string;
  message: string;
}

export type MathErrorKind = 'parse' | 'strict' | 'macro_definition' | 'too_large' | 'internal';

export class MathRenderError extends Error {
  constructor(
    readonly kind: MathErrorKind,
    message: string,
    readonly code?: string,
    readonly unknownMacro?: string,
  ) {
    super(message);
    this.name = 'MathRenderError';
  }
}

export interface RenderMathOptions {
  display: boolean;
  output?: 'htmlAndMathml' | 'mathml' | 'html';
  /**
   * 'callback' (default): the production strict callback; non-fatal strict notes are collected.
   * 'ignore': strict notes are ignored (used by C01, which checks parsing only).
   */
  strict?: 'callback' | 'ignore';
  /** Extra macros merged over macros.v1 (C16 uses the macro-map table as macros). */
  extraMacros?: Readonly<Record<string, string>>;
}

export interface MathRender {
  html: string;
  notes: StrictNote[];
}

/** The macro-map table expressed as KaTeX macros, for rendering pre-normalization source (C16). */
export function macroMapAsMacros(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of macroMapV1.entries) out[e.from] = e.to;
  return out;
}

export function macroMapTable(): { version: string; entries: { from: string; arity: number; to: string }[] } {
  return macroMapV1;
}

export function macrosV1Table(): Readonly<Record<string, string>> {
  return MACROS_V1;
}

/** The macro table, frozen once; never handed to KaTeX directly. */
const MACROS_V1: Readonly<Record<string, string>> = Object.freeze({ ...macrosV1 });

/** Macro-defining primitives. Content may not define macros (the table is the only source). */
const MACRO_DEFINITION =
  /\\(def|gdef|edef|xdef|let|futurelet|global|newcommand|renewcommand|providecommand)(?![A-Za-z])/;

/**
 * Memo of renderMath results (M2 scale: ~16k imported problems, each field rendered by several
 * checks and the build). Rendering is a pure function of the span and options, so a hit returns
 * the same HTML and notes (or rethrows the same error). Bounded: the oldest entries go first.
 */
const MEMO_MAX = 10_000;
/** Only short spans are memoized (the repeated ones: choices, small formulas); long ones would hold too much memory. */
const MEMO_TEX_MAX = 160;
const memo = new Map<string, { ok: MathRender } | { err: unknown }>();

/** Renders one math span. Throws MathRenderError on any parse error or fatal strict code. */
export function renderMath(tex: string, opts: RenderMathOptions): MathRender {
  if (tex.length > MEMO_TEX_MAX) return renderMathUncached(tex, opts);
  const key = JSON.stringify([
    tex,
    opts.display,
    opts.output ?? '',
    opts.strict ?? 'callback',
    opts.extraMacros ?? null,
  ]);
  const hit = memo.get(key);
  if (hit) {
    if ('err' in hit) throw hit.err;
    return { html: hit.ok.html, notes: hit.ok.notes.map((n) => ({ ...n })) };
  }
  let entry: { ok: MathRender } | { err: unknown };
  try {
    const r = renderMathUncached(tex, opts);
    // Flat copy: KaTeX output is a concatenation tree that holds far more memory than its length.
    entry = { ok: { html: Buffer.from(r.html, 'utf8').toString('utf8'), notes: r.notes } };
  } catch (e) {
    entry = { err: e };
  }
  if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string);
  memo.set(key, entry);
  if ('err' in entry) throw entry.err;
  return { html: entry.ok.html, notes: entry.ok.notes.map((n) => ({ ...n })) };
}

function renderMathUncached(tex: string, opts: RenderMathOptions): MathRender {
  const notes: StrictNote[] = [];
  const strictMode = opts.strict ?? 'callback';
  // §13.1 formula cap, checked before KaTeX sees the input.
  const bytes = utf8Bytes(tex);
  if (bytes > MAX_FORMULA_BYTES)
    throw new MathRenderError('too_large', `formula is ${bytes} bytes (cap ${MAX_FORMULA_BYTES}, §13.1)`);
  const depth = nestingDepth(tex);
  if (depth > MAX_NESTING_DEPTH)
    throw new MathRenderError('too_large', `nesting depth ${depth} (cap ${MAX_NESTING_DEPTH}, §13.1)`);
  const def = MACRO_DEFINITION.exec(tex);
  if (def)
    throw new MathRenderError('macro_definition', `macro definitions are not allowed in content: ${def[0]}`);
  // A fresh copy of the frozen table per call. KaTeX itself writes to the macros object while it
  // parses environments (aligned, cases, array set \cr), so the object it receives cannot be
  // frozen; isolation comes from the per-call copy plus the definition ban above.
  const macros: Record<string, string> = { ...MACROS_V1, ...(opts.extraMacros ?? {}) };
  const strict = (code: string, message: string): 'error' | 'ignore' => {
    if (strictMode === 'ignore') return 'ignore';
    if (FATAL_STRICT_CODES.has(code)) return 'error';
    notes.push({ code, message });
    return 'ignore';
  };
  try {
    const html = katex.renderToString(tex, {
      displayMode: opts.display,
      output: opts.output ?? 'htmlAndMathml',
      throwOnError: true,
      trust: false,
      strict,
      maxExpand: 500,
      maxSize: 10,
      globalGroup: false,
      macros,
    });
    const out = utf8Bytes(html);
    if (out > MAX_FORMULA_HTML_BYTES)
      throw new MathRenderError(
        'too_large',
        `rendered formula is ${out} bytes (cap ${MAX_FORMULA_HTML_BYTES}, §13.1)`,
      );
    return { html, notes };
  } catch (e) {
    throw e instanceof MathRenderError ? e : classifyError(e);
  }
}

/**
 * Deepest nesting of `{…}` groups, `\left…\right` and `\begin…\end` in a span (REN-B-08/14).
 * An escaped character (`\{`, `\}`) is not a group.
 */
export function nestingDepth(tex: string): number {
  let depth = 0;
  let max = 0;
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === '\\') {
      const word = /^\\([A-Za-z]+)/.exec(tex.slice(i, i + 8));
      if (word?.[1] === 'left' || word?.[1] === 'begin') depth += 1;
      else if (word?.[1] === 'right' || word?.[1] === 'end') depth -= 1;
      i += word ? word[0].length - 1 : 1;
    } else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    if (depth > max) max = depth;
  }
  return max;
}

function classifyError(e: unknown): MathRenderError {
  if (e instanceof katex.ParseError) {
    const msg = e.message;
    const strictMatch = /strict mode is set to 'error': .*\[(\w+)\]/.exec(msg);
    if (strictMatch) return new MathRenderError('strict', msg, strictMatch[1]);
    const undef = /Undefined control sequence: (\\[A-Za-z@]+|\\.)/.exec(msg);
    return new MathRenderError('parse', msg, undefined, undef?.[1]);
  }
  if (e instanceof TypeError && /not extensible|read only|frozen/i.test(e.message)) {
    return new MathRenderError(
      'macro_definition',
      `macro definitions are not allowed in content: ${e.message}`,
    );
  }
  return new MathRenderError('internal', e instanceof Error ? e.message : String(e));
}

const encoder = new TextEncoder();

/** UTF-8 byte length (the unit of the §13.1 caps). */
export function utf8Bytes(s: string): number {
  return encoder.encode(s).length;
}
