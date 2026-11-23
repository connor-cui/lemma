// Problem statement text for the tutor (POST /api/ask). problems.json is 135 MB, far over a Worker's
// size limit, so the statement is read at request time from the built page in the Worker's static
// assets (the ASSETS binding) and turned into plain text with LaTeX: each KaTeX span becomes $tex$ from
// its <annotation>. Pages hold no answers, so neither does this text. Server-only.
import { examPath, isInline } from './routes';

/** Problem ids are `o-0001`, `amc10-2023a-17`, `hmmt-1998-february-algebra-3`: lowercase words and dashes. */
export const PROBLEM_ID = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
export const MAX_PROBLEM_CHARS = 4000;

/** Where a problem's statement is published: its own /p page, or its round's page for a tournament. */
export function problemSource(
  id: string,
): { path: string; statementId: string; panelId: string | null } | null {
  if (!PROBLEM_ID.test(id) || id.length > 96) return null;
  const contest = id.slice(0, id.indexOf('-'));
  if (isInline(contest)) {
    const cut = id.lastIndexOf('-');
    const n = id.slice(cut + 1);
    if (!/^[0-9]{1,3}$/.test(n)) return null;
    return { path: examPath(id.slice(0, cut)), statementId: `st-q${n}`, panelId: `question-${n}` };
  }
  return { path: `/p/${id}`, statementId: `st-${id}`, panelId: null };
}

/** Index just past the element that opens at `start` (a `<tag ...>`), counting nested same-name tags. */
export function elementEnd(html: string, start: number, tag: string): number {
  const re = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*>`, 'gi');
  re.lastIndex = start;
  let depth = 0;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[1] === '/' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return html.length;
}

/** The whole element whose opening tag carries `id="<id>"`, or null. */
function elementById(html: string, id: string): string | null {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) return null;
  const open = html.lastIndexOf('<', at);
  const tag = /^<([a-z][a-z0-9]*)/i.exec(html.slice(open))?.[1];
  if (!tag) return null;
  return html.slice(open, elementEnd(html, open, tag));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Replaces each KaTeX render (class `katex-display`, then `katex`) with its TeX source in delimiters. */
// Slot markers (private-use characters): the TeX goes back in after the tag strip, since decoded TeX can
// hold `<` and `>`.
const SLOT_OPEN = '';
const SLOT_CLOSE = '';
const SLOT = new RegExp(`${SLOT_OPEN}(\\d+)${SLOT_CLOSE}`, 'g');

function katexToTex(html: string, cls: string, open: string, close: string, slots: string[]): string {
  const marker = `<span class="${cls}"`;
  let out = '';
  let i = 0;
  for (let at = html.indexOf(marker, i); at >= 0; at = html.indexOf(marker, i)) {
    const end = elementEnd(html, at, 'span');
    const tex = /<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/.exec(
      html.slice(at, end),
    );
    const math = tex ? `${open}${decodeEntities(tex[1] ?? '').trim()}${close}` : '';
    out += `${html.slice(i, at)}${SLOT_OPEN}${slots.push(math) - 1}${SLOT_CLOSE}`;
    i = end;
  }
  return out + html.slice(i);
}

/** Statement HTML (build-time KaTeX) as plain text with $…$ math and [Figure: alt] notes. */
export function htmlToText(html: string): string {
  const slots: string[] = [];
  let s = katexToTex(html.replace(/[]/g, ''), 'katex-display', '\n$$', '$$\n', slots);
  s = katexToTex(s, 'katex', '$', '$', slots);
  s = s
    .replace(/<img\b[^>]*\balt="([^"]+)"[^>]*>/gi, (_m, alt: string) => ` [Figure: ${alt}] `)
    // Figure chrome (the zoom dialog, its buttons) and anything not prose.
    .replace(/<(script|style|svg|dialog|button|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|figure|figcaption|ol|ul)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(s)
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(SLOT, (_m, n: string) => slots[Number(n)] ?? '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The statement and (when present) the answer choices, from a built problem or round page. */
export function extractProblemText(
  page: string,
  src: { statementId: string; panelId: string | null },
): string | null {
  const statement = elementById(page, src.statementId);
  if (!statement) return null;
  let text = htmlToText(statement);
  const scope = src.panelId ? (elementById(page, src.panelId) ?? '') : page;
  const choices: string[] = [];
  const re = /<li data-choice="([A-E])"/g;
  for (let m = re.exec(scope); m !== null; m = re.exec(scope)) {
    const li = scope.slice(m.index, elementEnd(scope, m.index, 'li'));
    const body = /<span class="choice-text"/.exec(li);
    if (!body) continue;
    const span = li.slice(body.index, elementEnd(li, body.index, 'span'));
    choices.push(`(${m[1]}) ${htmlToText(span).replace(/\s+/g, ' ')}`);
  }
  if (choices.length > 0) text += `\n\nChoices:\n${choices.join('\n')}`;
  if (text.length > MAX_PROBLEM_CHARS) text = `${text.slice(0, MAX_PROBLEM_CHARS)}…`;
  return text || null;
}

/** The subset of the Workers static-assets binding used here. */
export interface AssetFetcher {
  fetch: (request: Request) => Promise<Response>;
}

/** Reads the problem's page from static assets; null when it has no published text (or on any failure). */
export async function loadProblemText(
  assets: AssetFetcher | undefined,
  origin: string,
  id: string,
): Promise<string | null> {
  const src = problemSource(id);
  if (!assets || !src) return null;
  try {
    const res = await assets.fetch(new Request(new URL(src.path, origin), { method: 'GET' }));
    if (!res.ok) return null;
    return extractProblemText(await res.text(), src);
  } catch {
    return null;
  }
}
