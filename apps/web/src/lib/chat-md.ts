// Markdown-lite plus math for the tutor's replies (MathChat). Everything is HTML-escaped first; the only
// markup that comes out is what this file writes (p, br, strong, em, code, pre, ul/ol/li) and KaTeX's own
// output for $…$, $$…$$, \(…\) and \[…\]. No links, images or raw HTML pass through. Lazy-loaded with
// the chat panel, so it never counts toward a page's first-load JavaScript.

/** Renders TeX to HTML (KaTeX's renderToString once it has loaded). */
export type TexRenderer = (tex: string, display: boolean) => string;

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Before KaTeX loads, or when it can't parse: the TeX itself, readable, in its delimiters. */
function texFallback(tex: string, display: boolean): string {
  const t = esc(display ? `$$${tex}$$` : `$${tex}$`);
  return display ? `<code class="chat-tex is-display">${t}</code>` : `<code class="chat-tex">${t}</code>`;
}

// Private-use marker characters, which never appear in model text after the strip below.
const OPEN = '';
const CLOSE = '';

function inline(s: string): string {
  return s
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)([\s\S]*?\S)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');
}

export function renderChatMarkdown(src: string, tex?: TexRenderer): string {
  const slots: string[] = [];
  const keep = (html: string) => `${OPEN}${slots.push(html) - 1}${CLOSE}`;
  const math = (body: string, display: boolean) => {
    const t = body.trim();
    if (!t) return display ? '$$$$' : '$$';
    let html = texFallback(t, display);
    if (tex) {
      try {
        html = tex(t, display);
      } catch {
        // Keep the fallback.
      }
    }
    return keep(display ? `<span class="chat-math-display">${html}</span>` : html);
  };

  let s = src.replace(/[]/g, '').replace(/\r\n?/g, '\n');
  // Code first, so math and emphasis inside code stay literal.
  s = s.replace(
    /```[^\n]*\n([\s\S]*?)(?:```|$)/g,
    (_m, code: string) =>
      `\n${keep(`<pre class="chat-code"><code>${esc(code.replace(/\n$/, ''))}</code></pre>`)}\n`,
  );
  s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => keep(`<code>${esc(code)}</code>`));
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_m, b: string) => math(b, true));
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_m, b: string) => math(b, true));
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_m, b: string) => math(b, false));
  // Inline $…$: no newline inside, not "$5 and $6" (a closing $ followed by a digit is a price).
  s = s.replace(/\$(?=\S)((?:\\\$|[^$\n])+?)\$(?!\d)/g, (m, b: string) =>
    /\s$/.test(b) ? m : math(b, false),
  );

  const out: string[] = [];
  let para: string[] = [];
  let list = null as { tag: 'ul' | 'ol'; items: string[] } | null;
  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map((l) => inline(esc(l))).join('<br>')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list)
      out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(esc(i))}</li>`).join('')}</${list.tag}>`);
    list = null;
  };
  for (const raw of s.split('\n')) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d{1,3}[.)]\s+(.*)$/.exec(line);
    const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (line.trim() === '') {
      flushPara();
      flushList();
    } else if (/^\s*(?:-{3,}|\*{3,})\s*$/.test(line)) {
      flushPara();
      flushList();
    } else if (bullet || numbered) {
      flushPara();
      const tag = bullet ? 'ul' : 'ol';
      if (list?.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list?.items.push((bullet ?? numbered)?.[1] ?? '');
    } else if (heading) {
      flushPara();
      flushList();
      out.push(`<p class="chat-h"><strong>${inline(esc(heading[1] ?? ''))}</strong></p>`);
    } else if (
      new RegExp(`^${OPEN}\\d+${CLOSE}$`).test(line.trim()) &&
      /^<pre/.test(slots[Number(line.trim().slice(1, -1))] ?? '')
    ) {
      flushPara();
      flushList();
      out.push(line.trim());
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return out
    .join('')
    .replace(new RegExp(`${OPEN}(\\d+)${CLOSE}`, 'g'), (_m, i: string) => slots[Number(i)] ?? '');
}
