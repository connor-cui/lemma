// TeX helpers for the AoPS importer: turning a LaTeX image's `alt` into a math span, escaping prose
// for the statement source format (prose + \( \) / \[ \] + {{diagram:n}}), and splitting the
// `\textbf{(A) }…\qquad\textbf{(B) }…` answer-choice line on its (A)–(E) markers. Everything that
// can't be split unambiguously is reported, never guessed.

export interface MathSpan {
  body: string;
  display: boolean;
  /** Something worth telling the user (e.g. "alt without $ delimiters"). */
  note?: string;
}

/** True when `s` has an unescaped `$` (more than one formula in one alt). */
function hasBareDollar(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') {
      i += 1;
      continue;
    }
    if (s[i] === '$') return true;
  }
  return false;
}

/** Ensures a math body doesn't end in an odd backslash (which would eat the closing delimiter). */
function safeEnd(body: string): string {
  const m = /\\+$/.exec(body);
  return m && m[0].length % 2 === 1 ? `${body} ` : body;
}

/**
 * Math from a MediaWiki LaTeX image's alt: `$…$`, `$$…$$`, `\[…\]`, `\(…\)`, a bare
 * `\begin{align*}…`, or (with a note) an undelimited body. `centered` is the `latexcenter` class.
 */
export function altToMath(altRaw: string, centered: boolean): MathSpan | { error: string } {
  const alt = altRaw.replace(/\r\n?/g, '\n').trim();
  if (!alt) return { error: 'LaTeX image without alt text' };
  let body: string;
  let display: boolean;
  let note: string | undefined;
  if (alt.length >= 4 && alt.startsWith('$$') && alt.endsWith('$$')) {
    body = alt.slice(2, -2);
    display = true;
  } else if (alt.startsWith('\\[') && alt.endsWith('\\]')) {
    body = alt.slice(2, -2);
    display = true;
  } else if (alt.startsWith('\\(') && alt.endsWith('\\)')) {
    body = alt.slice(2, -2);
    display = centered;
  } else if (alt.length >= 2 && alt.startsWith('$') && alt.endsWith('$') && !alt.endsWith('\\$')) {
    body = alt.slice(1, -1);
    display = centered;
  } else if (/^\\begin\{/.test(alt)) {
    body = alt;
    display = true;
  } else {
    body = alt;
    display = centered;
    note = 'LaTeX alt without $ delimiters (used as written)';
  }
  body = body.trim();
  if (!body) return { error: `empty formula in alt ${JSON.stringify(alt.slice(0, 40))}` };
  if (hasBareDollar(body))
    return { error: `alt holds more than one formula (${JSON.stringify(alt.slice(0, 60))})` };
  // Environments KaTeX sets only in display mode.
  if (/\\begin\{(align|gather|equation|eqnarray|multline)\*?\}/.test(body)) display = true;
  const out: MathSpan = { body: safeEnd(body), display };
  if (note) out.note = note;
  return out;
}

/** Invisible characters the wiki sometimes carries (zero-width spaces, soft hyphens, BOM, LRM/RLM). */
const STRIP_INVISIBLE = /\u00ad|\u200b|\u200c|\u200d|\u200e|\u200f|\u2060|\ufeff/g;

export function stripInvisible(s: string): { out: string; removed: number } {
  let removed = 0;
  const out = s.replace(STRIP_INVISIBLE, () => {
    removed += 1;
    return '';
  });
  return { out, removed };
}

/**
 * Escapes plain page text for the statement source: `\`, `$`, `{` and `}` are TeX-special there.
 * A dollar the text already escapes (`\$`, as TeX-in-text sources write money) stays one `\$`:
 * escaping its backslash too would show a backslash before the dollar.
 */
export function escapeProse(s: string): string {
  return s.replace(/\\\$|[\\${}]/g, (m) => (m === '\\$' ? '\\$' : `\\${m}`));
}

// ------------------------------------------------------------------------------------------------
// Answer choices

/** A piece of a problem section: page text, a formula, a figure, or a paragraph break. */
export type Seg =
  | { t: 'text'; s: string }
  | { t: 'math'; s: string; display: boolean }
  | { t: 'fig'; k: number }
  | { t: 'para' };

export interface Marker {
  seg: number;
  start: number;
  end: number;
  letter: string;
}

const SPACE = String.raw`(?:\s|\\[ ,;:!]|~|\\q?quad\b|\\enspace\b|\\hspace\*?\{[^{}]*\})*`;
const CMD = String.raw`\\(?:textbf|mathbf|textrm|mathrm|text|textsf|mathsf|textit|mathit|textnormal|mbox|rm|bf)`;
/**
 * Wrapped choice markers inside math: `\textbf{(A) }`, `\mathrm{(A)}`, `\text{(A)\ }`, `{\bf (A)}`,
 * `(\mathrm{A})`, `\textbf{(A)\qquad}`.
 */
const WRAPPED_MARKERS: readonly RegExp[] = [
  new RegExp(String.raw`${CMD}\s*\{${SPACE}\(\s*([A-E])\s*\)${SPACE}\}`, 'g'),
  // `\textbf{{(B)}}`: the marker in a redundant inner group.
  new RegExp(String.raw`${CMD}\s*\{\s*\{${SPACE}\(\s*([A-E])\s*\)${SPACE}\}${SPACE}\}`, 'g'),
  new RegExp(String.raw`\{\s*\\(?:bf|rm|sf|it)\s*\(\s*([A-E])\s*\)${SPACE}\}`, 'g'),
  new RegExp(String.raw`\(\s*${CMD}\s*\{\s*([A-E])\s*\}\s*\)`, 'g'),
];
/** Bare `(A)` markers (inside math or in text), used only when no wrapped marker is present. */
const BARE_MARKER = /\(\s*([A-E])\s*\)/g;

function markersIn(segs: readonly Seg[], res: readonly RegExp[]): Marker[] {
  const out: Marker[] = [];
  segs.forEach((seg, i) => {
    if (seg.t !== 'math' && seg.t !== 'text') return;
    for (const re of res) {
      for (const m of seg.s.matchAll(re)) {
        const at = m.index ?? 0;
        out.push({ seg: i, start: at, end: at + m[0].length, letter: m[1] ?? '' });
      }
    }
  });
  return out.sort((a, b) => a.seg - b.seg || a.start - b.start);
}

/** The last A, B, C, D, E run of consecutive markers (statement text may mention "(A)" earlier). */
function lastRun(ms: readonly Marker[]): Marker[] | null {
  for (let i = ms.length - 5; i >= 0; i--) {
    const run = ms.slice(i, i + 5);
    if (run.map((m) => m.letter).join('') === 'ABCDE') return run;
  }
  return null;
}

/**
 * `\\mathrm{(A) 5}`, `\\text{(B) Monday}`: a wrapper that holds the marker AND the choice. Rewritten to
 * `\\textbf{(A) }\\mathrm{ 5}` so the marker splits cleanly and the choice keeps its font.
 */
const WRAPPER_HOLDS_CHOICE =
  /\\(mathrm|text|textrm|textbf|mathbf|mbox|rm)\s*\{\s*\(\s*([A-E])\s*\)((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g;

/** `\mathrm{\textbf{(A)} \ -50 }`: a font wrapper around a bold marker and its choice. */
const WRAPPER_HOLDS_BOLD_MARKER =
  /\\(mathrm|text|textrm|mbox|rm)\s*\{\s*(\\textbf\s*\{\s*\(\s*[A-E]\s*\)\s*\})((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g;

export function unwrapChoiceWrappers(segs: readonly Seg[]): Seg[] {
  return segs.map((s) =>
    s.t === 'math'
      ? {
          ...s,
          s: s.s
            .replace(
              WRAPPER_HOLDS_BOLD_MARKER,
              (_m, cmd: string, marker: string, rest: string) =>
                `${marker}${rest.trim() ? `\\${cmd}{${rest}}` : ''}`,
            )
            .replace(
              WRAPPER_HOLDS_CHOICE,
              (_m, cmd: string, l: string, rest: string) =>
                `\\textbf{(${l}) }${rest.trim() ? `\\${cmd}{${rest}}` : ''}`,
            ),
        }
      : s,
  );
}

/**
 * Lenient wrapped markers, for source typos: `\textbf{A}` (no parentheses), `\textbf{(a) }`
 * (lower case), `\textbf{A. }` (2026 style), `\textbf{(4)}` (a digit for a letter).
 */
const LENIENT_MARKER = new RegExp(
  String.raw`${CMD}\s*\{${SPACE}(?:\(\s*([A-Ea-e1-5])\s*\)|([A-E])\s*\.?)${SPACE}\}`,
  'g',
);

function lenientMarkersIn(segs: readonly Seg[]): Marker[] {
  const out: Marker[] = [];
  segs.forEach((seg, i) => {
    if (seg.t !== 'math') return;
    for (const m of seg.s.matchAll(LENIENT_MARKER)) {
      const at = m.index ?? 0;
      out.push({ seg: i, start: at, end: at + m[0].length, letter: (m[1] ?? m[2] ?? '').toUpperCase() });
    }
  });
  return out;
}

/**
 * A run of five wrapped markers in which the source has a typo: either every marker reads A–E in a
 * lenient form (`\textbf{A. }`), or four are well-formed (A)–(E) markers and the remaining one sits
 * where the missing letter belongs (`\textbf{A}`, `\textbf{(a)}`, `\textbf{(4)}`). That one gets
 * its position's letter. Anything looser is not a choice line.
 */
export function lenientRun(segs: readonly Seg[]): Marker[] | null {
  const strict = markersIn(segs, WRAPPED_MARKERS);
  const overlaps = (a: Marker, b: Marker) => a.seg === b.seg && a.start < b.end && b.start < a.end;
  const lenient = lenientMarkersIn(segs).filter((l) => !strict.some((s) => overlaps(s, l)));
  const all = [
    ...strict.map((m) => ({ m, strict: true })),
    ...lenient.map((m) => ({ m, strict: false })),
  ].sort((a, b) => a.m.seg - b.m.seg || a.m.start - b.m.start);
  for (let i = all.length - 5; i >= 0; i--) {
    const run = all.slice(i, i + 5);
    const off = run.filter((r, k) => r.m.letter !== 'ABCDE'[k]);
    const ok =
      off.length === 0 ||
      (off.length === 1 &&
        run.filter((r) => r.strict).length === 4 &&
        !(off[0] as { strict: boolean }).strict);
    if (ok) return run.map((r, k) => ({ ...r.m, letter: 'ABCDE'[k] as string }));
  }
  return null;
}

/** Finds the choice markers: wrapped markers in math first, then bare (A) markers in math or text. */
export function findChoiceMarkers(segs: readonly Seg[]): Marker[] | null {
  const wrapped = lastRun(markersIn(segs, WRAPPED_MARKERS));
  if (wrapped) return wrapped;
  return lastRun(markersIn(segs, [BARE_MARKER])) ?? lenientRun(segs);
}

const EDGE_SEP =
  /^(?:\s|\\[ ,;:!]|~|\\q?quad\b|\\enspace\b|\\hfill\b|\\newline\b|\\\\|&|\\hspace\*?\{[^{}]*\}|\\text\{\s*\}|\\mbox\{\s*\}|\\displaystyle\b)+/;
const EDGE_SEP_END =
  /(?:\s|\\[ ,;:!]|~|\\q?quad|\\enspace|\\hfill|\\newline|\\\\|&|\\hspace\*?\{[^{}]*\}|\\text\{\s*\}|\\mbox\{\s*\}|[,;])+$/;

/** Separators trimmed from both ends of a choice's math. */
export function trimSeparators(tex: string): string {
  let s = tex;
  for (let k = 0; k < 8; k++) {
    const before = s;
    s = s.replace(EDGE_SEP, '');
    // Never cut an escaped character's backslash: `\ ` at the end stays only if it is escaped twice.
    s = s.replace(EDGE_SEP_END, (m, off: number) => {
      const prev = s.slice(0, off);
      const slashes = /\\*$/.exec(prev)?.[0].length ?? 0;
      return slashes % 2 === 1 ? m.slice(0, 1) : '';
    });
    // A control space split from its space (`\qquad\` + line break) is a separator too: a lone
    // trailing backslash would escape the closing delimiter.
    s = s.trimEnd();
    const tail = /\\+$/.exec(s);
    if (tail && tail[0].length % 2 === 1) s = s.slice(0, -1);
    if (s === before) break;
  }
  return s.trim();
}

function braceBalance(tex: string): number {
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth < 0) return -1;
    }
  }
  return depth;
}

function envBalance(tex: string): boolean {
  const begins = (tex.match(/\\begin\{/g) ?? []).length;
  const ends = (tex.match(/\\end\{/g) ?? []).length;
  return begins === ends;
}

/** One parsed answer choice: its pieces (text and math) and an optional figure index. */
export interface ChoicePieces {
  label: string;
  segs: Seg[];
  fig: number | null;
}

export type SplitResult =
  | { ok: true; before: Seg[]; after: Seg[]; choices: ChoicePieces[] }
  | { ok: false; error: string };

/**
 * Splits a section's segments at the (A)–(E) markers. `before` is the statement; `after` is
 * anything that follows choice (E)'s formula or paragraph (kept in the statement, reported).
 */
export function splitChoices(input: readonly Seg[]): SplitResult {
  const first = splitChoicesOnce(input);
  if (first.ok || !/unbalanced braces|not found/.test(first.error)) return first;
  // Second try: the wrapper holds marker and choice together.
  const unwrapped = unwrapChoiceWrappers(input);
  const again = splitChoicesOnce(unwrapped);
  return again.ok ? again : first;
}

function splitChoicesOnce(segs: readonly Seg[]): SplitResult {
  const run = findChoiceMarkers(segs);
  if (!run) return { ok: false, error: 'answer choices (A)–(E) not found' };
  const first = run[0] as Marker;
  const last = run[4] as Marker;
  const before: Seg[] = segs.slice(0, first.seg);
  const head = segs[first.seg];
  if (head && (head.t === 'math' || head.t === 'text')) {
    const pre = head.s.slice(0, first.start);
    const keep = head.t === 'math' ? trimSeparators(pre) : pre;
    if (keep.trim()) before.push({ ...head, s: keep });
  }
  // Where choice E ends: the end of its formula when the marker is inside math, else the end of its paragraph.
  // A marker alone in its formula (`$	extbf{(E)}$` followed by a figure) also takes the rest of its paragraph.
  const lastSeg = segs[last.seg];
  let endSeg = last.seg;
  const restOfFormula = lastSeg?.t === 'math' ? trimSeparators(lastSeg.s.slice(last.end)) : '';
  if (lastSeg?.t === 'text' || (lastSeg?.t === 'math' && !restOfFormula)) {
    while (endSeg + 1 < segs.length && segs[endSeg + 1]?.t !== 'para') endSeg += 1;
  }
  // `\textbf{(E)}` alone in its paragraph with its figure in the next one (the other choices get
  // theirs because the next marker closes them): take that figure paragraph.
  if (!segsHaveContent(segs, last, endSeg)) {
    let j = endSeg + 1;
    while (segs[j]?.t === 'para') j += 1;
    if (segs[j]?.t === 'fig') {
      let k = j;
      while (k + 1 < segs.length && segs[k + 1]?.t !== 'para') k += 1;
      const para = segs.slice(j, k + 1);
      if (
        para.filter((s) => s.t === 'fig').length === 1 &&
        para.every((s) => s.t === 'fig' || (s.t === 'text' && !s.s.trim()))
      )
        endSeg = k;
    }
  }
  const after = segs.slice(endSeg + 1);
  const choices: ChoicePieces[] = [];
  for (let k = 0; k < 5; k++) {
    const m = run[k] as Marker;
    const next = run[k + 1];
    const pieces: Seg[] = [];
    const stopSeg = next ? next.seg : endSeg;
    for (let i = m.seg; i <= stopSeg; i++) {
      const seg = segs[i];
      if (!seg) continue;
      const from = i === m.seg ? m.end : 0;
      const to = next && i === next.seg ? next.start : undefined;
      if (seg.t === 'math' || seg.t === 'text') {
        const s = seg.s.slice(from, to);
        if (s.length > 0) pieces.push({ ...seg, s });
      } else if (seg.t === 'fig') pieces.push(seg);
      else if (seg.t === 'para' && i !== stopSeg) pieces.push(seg);
    }
    const label = m.letter;
    const figs = pieces.filter((p): p is Extract<Seg, { t: 'fig' }> => p.t === 'fig');
    if (figs.length > 1) return { ok: false, error: `choice ${label} holds ${figs.length} figures` };
    const cleaned: Seg[] = [];
    for (const p of pieces) {
      if (p.t === 'math') {
        const s = trimSeparators(p.s);
        if (!s) continue;
        const bal = braceBalance(s);
        if (bal !== 0)
          return {
            ok: false,
            error: `choice ${label}: unbalanced braces after splitting (${JSON.stringify(s.slice(0, 50))})`,
          };
        if (!envBalance(s))
          return { ok: false, error: `choice ${label}: a \\begin…\\end environment spans several choices` };
        cleaned.push({ t: 'math', s, display: false });
      } else if (p.t === 'text') {
        const s = p.s.replace(/\s+/g, ' ').replace(/^[\s,;]+|[\s,;]+$/g, '');
        if (s) cleaned.push({ t: 'text', s });
      }
    }
    choices.push({ label, segs: cleaned, fig: figs[0]?.k ?? null });
  }
  const empty = choices.filter((c) => c.segs.length === 0 && c.fig === null);
  // A bare `(A) (B) (C) (D) (E)` row under a figure that draws the five options: the choices are
  // letters only and the figure stays in the statement.
  if (empty.length === 5 && before.some((s) => s.t === 'fig')) return { ok: true, before, after, choices };
  if (empty.length > 0) return { ok: false, error: `choice ${(empty[0] as ChoicePieces).label} is empty` };
  return { ok: true, before, after, choices };
}

/** True when choice E (from its marker to `endSeg`) holds any text, formula or figure. */
function segsHaveContent(segs: readonly Seg[], last: Marker, endSeg: number): boolean {
  for (let i = last.seg; i <= endSeg; i++) {
    const seg = segs[i];
    if (!seg || seg.t === 'para') continue;
    if (seg.t === 'fig') return true;
    const s = i === last.seg ? seg.s.slice(last.end) : seg.s;
    if ((seg.t === 'math' ? trimSeparators(s) : s.trim()) !== '') return true;
  }
  return false;
}
