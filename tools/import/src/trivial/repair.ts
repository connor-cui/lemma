// Source repairs for the Trivial data set: TeX that real LaTeX accepts but KaTeX 0.19 cannot set.
// Each repair keeps the author's text and layout; nothing is reworded. Applied to the statement and
// choice sources after parsing, before the KaTeX check; a problem that still fails is skipped as before.
//
//   tabular        \begin{tabular}[t]{|c|l|}…\end{tabular} → \begin{array}{|c|l|}…\end{array}, each
//                  cell set in text mode (\text{…}) as tabular does, unless it holds math-only commands
//   array options  \begin{array}[t]{r} → \begin{array}{r}; @{…} column glue dropped from the spec
//   makebox        \makebox[5mm]{} (an empty box of a given width) → \hspace{5mm}
//   cent           \(30\text{¢}\) → 30¢ in prose (KaTeX has no metrics for ¢ in its fonts)

export interface RepairResult {
  out: string;
  /** Names of the repairs applied (for the import notes). */
  applied: string[];
}

/** Index of the brace that closes the group opened at `open` (honouring escapes); -1 when unclosed. */
function closeBrace(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** A column spec KaTeX accepts: `@{…}` glue removed, `p{…}`/`m{…}`/`b{…}` → `l`, `*{n}{x}` expanded. */
export function katexColumnSpec(spec: string): string {
  let out = '';
  let i = 0;
  while (i < spec.length) {
    const c = spec[i] as string;
    if ((c === '@' || c === '!' || c === '>' || c === '<') && spec[i + 1] === '{') {
      const end = closeBrace(spec, i + 1);
      if (end < 0) return spec;
      i = end + 1;
      continue;
    }
    if ((c === 'p' || c === 'm' || c === 'b') && spec[i + 1] === '{') {
      const end = closeBrace(spec, i + 1);
      if (end < 0) return spec;
      out += 'l';
      i = end + 1;
      continue;
    }
    if (c === '*' && spec[i + 1] === '{') {
      const e1 = closeBrace(spec, i + 1);
      const e2 = e1 >= 0 && spec[e1 + 1] === '{' ? closeBrace(spec, e1 + 1) : -1;
      const n = Number(spec.slice(i + 2, e1));
      if (e2 < 0 || !Number.isInteger(n) || n < 1 || n > 40) return spec;
      out += katexColumnSpec(spec.slice(e1 + 2, e2)).repeat(n);
      i = e2 + 1;
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

/** Commands that only work in math mode: a cell holding one stays in math mode. */
const MATH_ONLY =
  /\\(?:boxed|frac|dfrac|tfrac|sqrt|cdot|times|div|pm|le|leq|ge|geq|ne|neq|sum|prod|int|overline|underbrace|overbrace|binom|left|right|alpha|beta|gamma|theta|pi|infty|circ|star|square|blacksquare|triangle|angle|bigstar)(?![A-Za-z])|[\^_]/;

/** Splits a tabular body into cells and separators (`&`, `\\`, `\hline`), honouring groups and `$…$`. */
function convertTabularBody(body: string): string {
  let out = '';
  let cell = '';
  let depth = 0;
  let inDollar = false;
  const flush = () => {
    out += convertCell(cell);
    cell = '';
  };
  for (let i = 0; i < body.length; i++) {
    const c = body[i] as string;
    if (c === '\\') {
      const word = /^\\([A-Za-z]+|.)/.exec(body.slice(i));
      const w = word ? word[0] : '\\';
      if (depth === 0 && !inDollar && (w === '\\\\' || w === '\\hline' || w === '\\cline')) {
        flush();
        if (w === '\\cline') {
          const m = /^\\cline\s*\{[^{}]*\}/.exec(body.slice(i));
          out += m ? m[0] : w;
          i += (m ? m[0].length : w.length) - 1;
        } else {
          out += w === '\\\\' ? ' \\\\ ' : '\\hline ';
          i += w.length - 1;
          // An optional row gap `\\[2pt]` stays with the row break.
          if (w === '\\\\') {
            const gap = /^\[[^\]]*\]/.exec(body.slice(i + 1));
            if (gap) {
              out += gap[0];
              i += gap[0].length;
            }
          }
        }
        continue;
      }
      cell += w;
      i += w.length - 1;
      continue;
    }
    if (c === '$') inDollar = !inDollar;
    else if (!inDollar && c === '{') depth += 1;
    else if (!inDollar && c === '}') depth -= 1;
    if (c === '&' && depth === 0 && !inDollar) {
      flush();
      out += ' & ';
      continue;
    }
    cell += c;
  }
  flush();
  return out;
}

/** The cell with its inline `$…$` math removed (escaped `\$` is text, not a delimiter). */
function outsideInlineMath(cell: string): string {
  let out = '';
  let inMath = false;
  for (let i = 0; i < cell.length; i++) {
    const c = cell[i] as string;
    if (c === '\\') {
      if (!inMath) out += cell.slice(i, i + 2);
      i += 1;
      continue;
    }
    if (c === '$') {
      inMath = !inMath;
      continue;
    }
    if (!inMath) out += c;
  }
  return out;
}

/** Removes the `$` delimiters of a cell's inline math; a literal `\$` (money) stays. */
export function stripMathDollars(cell: string): string {
  let out = '';
  for (let i = 0; i < cell.length; i++) {
    const c = cell[i] as string;
    if (c === '\\') {
      out += cell.slice(i, i + 2);
      i += 1;
    } else if (c !== '$') out += c;
  }
  return out;
}

function convertCell(raw: string): string {
  let cell = raw.trim();
  // Keep a trailing control space (`\ `): trimming its space would leave a backslash that escapes `}`.
  const bs = /\\+$/.exec(cell);
  if (bs && bs[0].length % 2 === 1) cell += ' ';
  if (cell === '' || cell === '{}' || /^\\ $/.test(cell)) return cell;
  // Already a single text group: leave it.
  if (/^\\text\{/.test(cell) && closeBrace(cell, 5) === cell.length - 1) return cell;
  // Text cells are text mode in tabular; inline `$…$` inside \text{} is math again (KaTeX supports it).
  // A literal `\$` (money) is neither a delimiter nor dropped.
  const outside = outsideInlineMath(cell);
  if (MATH_ONLY.test(outside)) return stripMathDollars(cell);
  return `\\text{${cell}}`;
}

/** Rewrites every tabular environment in a math body as a KaTeX array. */
export function tabularToArray(tex: string): string {
  let s = tex;
  for (let guard = 0; guard < 20; guard++) {
    const m = /\\begin\{tabular\}\s*(?:\[[a-z]\])?\s*\{/.exec(s);
    if (!m) break;
    const specOpen = m.index + m[0].length - 1;
    const specClose = closeBrace(s, specOpen);
    if (specClose < 0) break;
    // The matching \end{tabular}, skipping nested tabulars.
    let depth = 1;
    let j = specClose + 1;
    let endAt = -1;
    const re = /\\(begin|end)\{tabular\}/g;
    re.lastIndex = j;
    for (let t = re.exec(s); t; t = re.exec(s)) {
      depth += t[1] === 'begin' ? 1 : -1;
      if (depth === 0) {
        endAt = t.index;
        j = t.index + t[0].length;
        break;
      }
    }
    if (endAt < 0) break;
    const spec = katexColumnSpec(s.slice(specOpen + 1, specClose));
    const body = convertTabularBody(s.slice(specClose + 1, endAt));
    s = `${s.slice(0, m.index)}\\begin{array}{${spec}}${body}\\end{array}${s.slice(j)}`;
  }
  return s;
}

/** `\begin{array}[t]{…}` → `\begin{array}{…}`; `@{…}` glue and p{…} columns rewritten in the spec. */
export function fixArraySpecs(tex: string): string {
  let s = tex.replace(/\\begin\{array\}\s*\[[a-z]\]\s*\{/g, '\\begin{array}{');
  let from = 0;
  for (let guard = 0; guard < 50; guard++) {
    const at = s.indexOf('\\begin{array}{', from);
    if (at < 0) break;
    const open = at + '\\begin{array}'.length;
    const close = closeBrace(s, open);
    if (close < 0) break;
    const spec = s.slice(open + 1, close);
    const fixed = katexColumnSpec(spec);
    s = `${s.slice(0, open + 1)}${fixed}${s.slice(close)}`;
    from = open + 1 + fixed.length;
  }
  return s;
}

/** Repairs one math body; returns it unchanged when nothing applies. */
export function repairMath(tex: string, applied: Set<string>): string {
  let s = tex;
  if (/\\begin\{tabular\}/.test(s)) {
    const t = tabularToArray(s);
    if (t !== s) applied.add('tabular');
    s = t;
  }
  if (/\\begin\{array\}\s*\[|\\begin\{array\}\{[^}]*[@*pmb!<>]\{/.test(s)) {
    const t = fixArraySpecs(s);
    if (t !== s) applied.add('array options');
    s = t;
  }
  if (/\\vspace\*?\s*\{/.test(s)) {
    // Vertical glue only (KaTeX has no \vspace); rows keep their own spacing.
    const t = s.replace(/\\vspace\*?\s*\{\s*[0-9.]+\s*(?:mm|cm|pt|em|ex|in)\s*\}/g, '');
    if (t !== s) applied.add('vspace');
    s = t;
  }
  if (/\\makebox\s*\[/.test(s)) {
    const t = s.replace(/\\makebox\s*\[\s*([0-9.]+\s*(?:mm|cm|pt|em|ex|in))\s*\]\s*\{\s*\}/g, '\\hspace{$1}');
    if (t !== s) applied.add('makebox');
    s = t;
  }
  return s;
}

/** Finds the end of a math span opened at `from` (after its delimiter), honouring escapes. */
function closeMath(s: string, from: number, closer: string): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') {
      if (s.startsWith(closer, i)) return i;
      i += 1;
    }
  }
  return -1;
}

const CENT = /^\s*([0-9][0-9.,]*)\s*\\(?:text|mbox|textrm|mathrm)\s*\{\s*¢\s*\}\s*$/;

/** Repairs every \( \) / \[ \] span of a statement or choice source. */
export function repairSource(src: string): RepairResult {
  const applied = new Set<string>();
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '\\' && (src[i + 1] === '(' || src[i + 1] === '[')) {
      const display = src[i + 1] === '[';
      const end = closeMath(src, i + 2, display ? '\\]' : '\\)');
      if (end < 0) {
        out += src.slice(i);
        break;
      }
      const body = src.slice(i + 2, end);
      const cent = display ? null : CENT.exec(body);
      if (cent) {
        out += `${cent[1]}¢`;
        applied.add('cent');
      } else out += `${src.slice(i, i + 2)}${repairMath(body, applied)}${src.slice(end, end + 2)}`;
      i = end + 2;
      continue;
    }
    if (src[i] === '\\') {
      out += src.slice(i, i + 2);
      i += 2;
      continue;
    }
    out += src[i];
    i += 1;
  }
  return { out, applied: [...applied] };
}
