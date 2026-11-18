// Normalization (§6.3). Writes only to processed source and logs every transform.
// Order: entity unescape -> math tokenization -> other transforms (crlf, delimiter unification,
// trimming whitespace inside delimiters, NFC outside math, macro mapping).
// Never automatic: brace removal, term reordering, \text{} rewrites, \pmod <-> \bmod, AI cleanup.

import { macroMapTable } from './katex';
import { serialize, type Token, tokenize } from './tokenize';

export type TransformRule =
  | 'entity_unescape'
  | 'crlf'
  | 'delimiters'
  | 'trim_math_ws'
  | 'nfc_text'
  | 'macro_map';

export const TRANSFORM_ORDER: readonly TransformRule[] = [
  'entity_unescape',
  'crlf',
  'delimiters',
  'trim_math_ws',
  'nfc_text',
  'macro_map',
];

export interface TransformLogEntry {
  rule: TransformRule;
  count: number;
  examples: { before: string; after: string }[];
}

export interface NormalizeResult {
  processed: string;
  transforms: TransformLogEntry[];
}

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

/** Characters with TeX meaning. A numeric entity that decodes to one of these creates TeX syntax. */
export const TEX_SPECIAL_CHARS = new Set(['\\', '$', '{', '}', '%', '#', '^', '_', '~', '&']);

/**
 * Unescapes HTML entities once (no double decoding: `&amp;lt;` becomes `&lt;`). This is a transport
 * decoding applied only to author source at import; it is never applied to processed source, so it
 * is deliberately not idempotent (a second pass would decode `&lt;` again; REN-A-08).
 * `texSyntax` lists numeric entities that decoded to a TeX-special character or to any printable
 * ASCII character: they can create delimiters or commands that the C16 baseline would not see, so
 * C16 fails on them (REN-A-07, REN-B-07).
 */
export function entityUnescape(src: string): { out: string; count: number; texSyntax: string[] } {
  let count = 0;
  const texSyntax: string[] = [];
  const out = src.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,8});/g, (m, body: string) => {
    let ch: string | undefined;
    const numeric = body.startsWith('#');
    if (body.startsWith('#x') || body.startsWith('#X'))
      ch = safeCodePoint(Number.parseInt(body.slice(2), 16));
    else if (numeric) ch = safeCodePoint(Number.parseInt(body.slice(1), 10));
    else ch = NAMED_ENTITIES[body];
    if (ch === undefined) return m;
    // Any numeric entity for printable ASCII is reported too (REN-B-07): `\&#40;` would build a
    // `\(` delimiter and `\&#104;ref` a control word that the C16 baseline cannot see. Authors
    // type ASCII directly.
    if (numeric && (TEX_SPECIAL_CHARS.has(ch) || /^[\x20-\x7e]$/.test(ch))) texSyntax.push(m);
    count += 1;
    return ch;
  });
  return { out, count, texSyntax };
}

function safeCodePoint(cp: number): string | undefined {
  if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return undefined;
  return String.fromCodePoint(cp);
}

/**
 * Trims whitespace just inside math delimiters. Trailing whitespace is kept when it is a control
 * space, i.e. preceded by an odd number of backslashes (`\(5\ \)` keeps its `\ `).
 */
export function trimMathWhitespace(body: string): string {
  let out = body.replace(/^\s+/, '');
  const m = /\s+$/.exec(out);
  if (m) {
    const before = out.slice(0, m.index);
    const bs = /\\+$/.exec(before);
    const escaped = bs !== null && bs[0].length % 2 === 1;
    out = escaped ? `${before}${out.slice(m.index, m.index + 1)}` : before;
  }
  return out;
}

/** Applies the versioned macro map inside one math body. */
export function applyMacroMap(body: string): { out: string; count: number } {
  let out = body;
  let count = 0;
  for (const e of macroMapTable().entries) {
    let i = 0;
    let result = '';
    while (i < out.length) {
      const at = out.indexOf(e.from, i);
      if (at < 0) {
        result += out.slice(i);
        break;
      }
      // Must be a real control word: not preceded by an escaping backslash, not followed by a letter.
      const prevBs = /\\*$/.exec(out.slice(0, at))?.[0].length ?? 0;
      const after = out[at + e.from.length];
      if (prevBs % 2 === 1 || (after !== undefined && /[A-Za-z]/.test(after))) {
        result += out.slice(i, at + e.from.length);
        i = at + e.from.length;
        continue;
      }
      if (e.arity === 0) {
        result += out.slice(i, at) + e.to;
        i = at + e.from.length;
        count += 1;
        continue;
      }
      // arity 1: only a brace-group argument is rewritten; anything else is left untouched.
      let j = at + e.from.length;
      while (out[j] === ' ') j += 1;
      if (out[j] !== '{') {
        result += out.slice(i, at + e.from.length);
        i = at + e.from.length;
        continue;
      }
      const close = matchBrace(out, j);
      if (close < 0) {
        result += out.slice(i, at + e.from.length);
        i = at + e.from.length;
        continue;
      }
      const arg = out.slice(j + 1, close);
      // A function replacement: `$'`, `$&` etc. in the argument are literal text (REN-A-06).
      result += out.slice(i, at) + e.to.replace('#1', () => arg);
      i = close + 1;
      count += 1;
    }
    out = result;
  }
  return { out, count };
}

function matchBrace(s: string, open: number): number {
  let depth = 0;
  for (let k = open; k < s.length; k++) {
    const ch = s[k];
    if (ch === '\\') {
      k += 1;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return k;
    }
  }
  return -1;
}

export function normalizeSource(src: string): NormalizeResult {
  const logs = new Map<TransformRule, TransformLogEntry>();
  const log = (rule: TransformRule, before: string, after: string, count = 1) => {
    if (count === 0 || before === after) return;
    const e = logs.get(rule) ?? { rule, count: 0, examples: [] };
    e.count += count;
    if (e.examples.length < 3) e.examples.push({ before: before.slice(0, 80), after: after.slice(0, 80) });
    logs.set(rule, e);
  };

  // 1. entity unescape (before tokenization)
  const ent = entityUnescape(src);
  log('entity_unescape', src, ent.out, ent.count);

  // 2. math tokenization
  const { tokens } = tokenize(ent.out);

  // 3. other transforms
  const out: Token[] = tokens.map((t) => {
    if (t.type === 'anchor') return t;
    if (t.type === 'text') {
      let v = t.value;
      const lf = v.replace(/\r\n?/g, '\n');
      log('crlf', v, lf, (v.match(/\r\n?/g) ?? []).length);
      v = lf;
      const nfc = v.normalize('NFC');
      log('nfc_text', v, nfc);
      v = nfc;
      return { ...t, value: v };
    }
    let body = t.body;
    const lf = body.replace(/\r\n?/g, '\n');
    log('crlf', body, lf, (body.match(/\r\n?/g) ?? []).length);
    body = lf;
    if (t.delim === '$' || t.delim === '$$') {
      const to = t.delim === '$' ? '\\(' : '\\[';
      log('delimiters', `${t.delim}${body}${t.delim}`, `${to}${body}${to === '\\(' ? '\\)' : '\\]'}`);
    }
    const trimmed = trimMathWhitespace(body);
    log('trim_math_ws', body, trimmed);
    body = trimmed;
    const mm = applyMacroMap(body);
    log('macro_map', body, mm.out, mm.count);
    body = mm.out;
    const delim = t.display ? '\\[' : '\\(';
    return { ...t, body, delim };
  });

  const transforms = TRANSFORM_ORDER.flatMap((r) => {
    const e = logs.get(r);
    return e ? [e] : [];
  });
  return { processed: serialize(out), transforms };
}
