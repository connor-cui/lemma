// Keep punctuation with the formula before it (visual critics 2026-11-27, TYPO-03). Browsers may break a
// line between a KaTeX span and the "." or "?" right after it, which starts a line with ". A smaller …".
// At build time each inline `<span class="katex">…</span>` followed by closing punctuation is wrapped in
// `<span class="mx">`, which CSS sets to `white-space: nowrap`. No runtime script, so the CSP is unchanged.

const OPEN = '<span class="katex">';
const PUNCT = /^[.,;:?!)\]’”%]+/;

/** End index (exclusive) of the span element that opens at `start`, or -1 if unbalanced. */
function spanEnd(html: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < html.length) {
    const open = html.indexOf('<span', i);
    const close = html.indexOf('</span>', i);
    if (close === -1) return -1;
    if (open !== -1 && open < close) {
      depth++;
      i = open + 5;
    } else {
      depth--;
      i = close + 7;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** `html` with every inline formula glued to the punctuation that follows it. */
export function glueMathPunct(html: string): string {
  if (!html.includes(OPEN)) return html;
  let out = '';
  let from = 0;
  for (;;) {
    const start = html.indexOf(OPEN, from);
    if (start === -1) break;
    const end = spanEnd(html, start);
    if (end === -1) break;
    const p = PUNCT.exec(html.slice(end, end + 8));
    if (p) {
      out += `${html.slice(from, start)}<span class="mx">${html.slice(start, end)}${p[0]}</span>`;
      from = end + p[0].length;
    } else {
      out += html.slice(from, end);
      from = end;
    }
  }
  return out + html.slice(from);
}
