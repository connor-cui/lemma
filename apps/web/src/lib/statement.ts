// Splits statement_html on the build's diagram anchors (deviations-content.md "Statement HTML
// structure"). The pieces are inserted verbatim: the render pipeline emits the final markup, including
// the display-math scroll regions (§9.9 item 11), and the web app never edits it (CONTRACTS, round-A
// fix contract rule 2; REN-A-03).

export type StatementPart = { kind: 'html'; html: string } | { kind: 'diagram'; n: number };

const ANCHOR = /<div class="diagram-anchor" data-diagram="(\d+)"><\/div>/g;

export function splitStatement(html: string): StatementPart[] {
  const out: StatementPart[] = [];
  let last = 0;
  for (const m of html.matchAll(ANCHOR)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: 'html', html: html.slice(last, idx) });
    out.push({ kind: 'diagram', n: Number(m[1]) });
    last = idx + m[0].length;
  }
  if (last < html.length) out.push({ kind: 'html', html: html.slice(last) });
  return out;
}
