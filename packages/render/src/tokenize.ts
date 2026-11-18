// Math tokenization of author source (§6.3 step 2). Source is prose with math in \( \), \[ \],
// $ $ or $$ $$, and {{diagram:n}} anchors. Inside math a backslash always consumes the next
// character, so `\\)` is a line break followed by `)` rather than a closing delimiter.
// `\$` in prose is a literal dollar. A `$` followed by a digit or whitespace is treated as
// currency, never as an opening delimiter (§6.3: single `$` is ambiguous beside money).

export type Delim = '\\(' | '\\[' | '$' | '$$';

export type Token =
  | { type: 'text'; value: string; start: number; end: number }
  | { type: 'math'; body: string; delim: Delim; display: boolean; start: number; end: number }
  | { type: 'anchor'; n: number | null; raw: string; start: number; end: number };

export type TokenIssue =
  | { kind: 'unclosed'; delim: Delim; pos: number }
  | { kind: 'stray_close'; delim: '\\)' | '\\]'; pos: number }
  | { kind: 'currency'; pos: number }
  | { kind: 'bad_anchor'; raw: string; pos: number };

export interface TokenizeResult {
  tokens: Token[];
  issues: TokenIssue[];
}

const ANCHOR_RE = /^\{\{\s*diagram\s*:\s*([^}]*?)\s*\}\}/;

/** Finds the end of a math body starting at `from`, honouring backslash pairs. Returns the index of the closer. */
function findCloser(src: string, from: number, closer: string): number {
  let i = from;
  while (i < src.length) {
    const c = src[i];
    if (closer.startsWith('\\')) {
      if (c === '\\') {
        if (src.startsWith(closer, i)) return i;
        i += 2;
        continue;
      }
    } else {
      // closer is $ or $$
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (src.startsWith(closer, i)) return i;
    }
    i += 1;
  }
  return -1;
}

/**
 * `$` followed by a digit opens math only for a short closed span with no whitespace that is not
 * followed by an alphanumeric (`$6$` is math; `$5 and $6` and `$2.50` are money).
 */
function shortNumericMath(src: string, open: number): boolean {
  const end = findCloser(src, open + 1, '$');
  if (end < 0 || end - open - 1 > 24) return false;
  const body = src.slice(open + 1, end);
  const after = src[end + 1];
  return !/\s/.test(body) && (after === undefined || !/[A-Za-z0-9]/.test(after));
}

export function tokenize(src: string): TokenizeResult {
  const tokens: Token[] = [];
  const issues: TokenIssue[] = [];
  let text = '';
  let textStart = 0;
  const flushText = (end: number) => {
    if (text.length > 0) tokens.push({ type: 'text', value: text, start: textStart, end });
    text = '';
  };
  const addText = (s: string, pos: number) => {
    if (text.length === 0) textStart = pos;
    text += s;
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1];
    if (c === '\\' && (next === '(' || next === '[')) {
      const delim: Delim = next === '(' ? '\\(' : '\\[';
      const closer = next === '(' ? '\\)' : '\\]';
      const end = findCloser(src, i + 2, closer);
      if (end < 0) {
        issues.push({ kind: 'unclosed', delim, pos: i });
        addText(src.slice(i), i);
        i = src.length;
        break;
      }
      flushText(i);
      tokens.push({
        type: 'math',
        body: src.slice(i + 2, end),
        delim,
        display: delim === '\\[',
        start: i,
        end: end + 2,
      });
      i = end + 2;
      continue;
    }
    if (c === '\\' && (next === ')' || next === ']')) {
      issues.push({ kind: 'stray_close', delim: next === ')' ? '\\)' : '\\]', pos: i });
      addText(c + next, i);
      i += 2;
      continue;
    }
    if (c === '\\' && next !== undefined) {
      // Escaped character in prose (\$, \%, \\, ...): keep verbatim.
      addText(c + next, i);
      i += 2;
      continue;
    }
    if (c === '$') {
      if (next === '$') {
        const end = findCloser(src, i + 2, '$$');
        if (end < 0) {
          issues.push({ kind: 'unclosed', delim: '$$', pos: i });
          addText(src.slice(i), i);
          i = src.length;
          break;
        }
        flushText(i);
        tokens.push({
          type: 'math',
          body: src.slice(i + 2, end),
          delim: '$$',
          display: true,
          start: i,
          end: end + 2,
        });
        i = end + 2;
        continue;
      }
      if (next === undefined || /[\s.,]/.test(next) || (/\d/.test(next) && !shortNumericMath(src, i))) {
        issues.push({ kind: 'currency', pos: i });
        addText(c, i);
        i += 1;
        continue;
      }
      const end = findCloser(src, i + 1, '$');
      if (end < 0) {
        issues.push({ kind: 'unclosed', delim: '$', pos: i });
        addText(c, i);
        i += 1;
        continue;
      }
      flushText(i);
      tokens.push({
        type: 'math',
        body: src.slice(i + 1, end),
        delim: '$',
        display: false,
        start: i,
        end: end + 1,
      });
      i = end + 1;
      continue;
    }
    if (c === '{' && next === '{') {
      const m = ANCHOR_RE.exec(src.slice(i));
      if (m) {
        flushText(i);
        const nStr = m[1] ?? '';
        const n = /^[1-9]\d*$/.test(nStr) ? Number(nStr) : null;
        if (n === null) issues.push({ kind: 'bad_anchor', raw: m[0], pos: i });
        tokens.push({ type: 'anchor', n, raw: m[0], start: i, end: i + m[0].length });
        i += m[0].length;
        continue;
      }
    }
    addText(c ?? '', i);
    i += 1;
  }
  flushText(src.length);
  return { tokens, issues };
}

/** Serializes tokens back to source using the canonical \( \) / \[ \] delimiters. */
export function serialize(tokens: readonly Token[]): string {
  return tokens
    .map((t) => {
      if (t.type === 'text') return t.value;
      if (t.type === 'anchor') return t.raw;
      return t.display ? `\\[${t.body}\\]` : `\\(${t.body}\\)`;
    })
    .join('');
}

/** Prose with math removed (for regex checks such as C05). */
export function proseOf(tokens: readonly Token[]): string {
  return tokens
    .filter((t) => t.type === 'text')
    .map((t) => (t as { value: string }).value)
    .join(' ');
}
