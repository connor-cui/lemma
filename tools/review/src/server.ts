// pnpm review — minimal local review page (§6.7), Node http only, bound to 127.0.0.1, never deployed.
// For each record: author source, processed source with the transform log, rendered output
// (desktop width and a 375 px column), each diagram at natural size and at 343 px with its C19
// result, the check results, and Approve / Send back / Reject. A decision is appended to
// <CONTENT_DIR>/reviews/YYYY-MM.jsonl with the hash of the check results the reviewer saw; the
// server refuses a decision whose hash no longer matches (a check changed since the page loaded).

import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ReviewDecisionSchema } from '@trainer/content-schema';
import {
  ackId,
  type CheckRecord,
  type CheckResult,
  checksHash,
  labelMetrics,
  PHONE_COLUMN_PX,
  PLATE_CHROME_PX,
  renderProblem,
  runChecks,
  sanitizeSvg,
  type TierORecord,
} from '@trainer/render';
import { loadContent } from '../../import/src/content';
import { contentDir } from '../../import/src/paths';

const HOST = '127.0.0.1';
const PORT = Number(process.env.REVIEW_PORT ?? 4400);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const KATEX_DIST = join(ROOT, 'packages', 'render', 'node_modules', 'katex', 'dist');

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const CSP =
  "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

function send(
  res: ServerResponse,
  status: number,
  type: string,
  body: string | Buffer,
  extra: Record<string, string> = {},
) {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...extra,
  });
  res.end(body);
}

function load(): { records: CheckRecord[]; results: Map<string, CheckResult[]>; errors: string[] } {
  const content = loadContent(contentDir());
  const records: CheckRecord[] = [...content.exams, ...content.problems];
  const results = new Map(records.map((r) => [r.id, runChecks(r)]));
  return { records, results, errors: content.errors.map((e) => `${e.file}: ${e.message}`) };
}

function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · review</title><link rel="stylesheet" href="/katex/katex.min.css">
<style>
body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1200px;padding:16px;color:#1B1D22;background:#FBFAF7}
pre{white-space:pre-wrap;background:#F1EFE9;padding:8px;border:1px solid #DAD7CF;font-size:13px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}
.phone{width:375px;max-width:100%;border:1px solid #8A8F99;padding:16px;box-sizing:border-box}
.phone .math-display,.desk .math-display{overflow-x:auto}
.plate{background:#FBFAF7;padding:8px;border:1px solid #8A8F99;display:inline-block}
.dark{background:#15161A;padding:12px;display:inline-block}
.pass{color:#0B6BA8}.warn{color:#B3530A}.fail{color:#B3530A;font-weight:700}
table{border-collapse:collapse}td,th{border:1px solid #DAD7CF;padding:4px 8px;text-align:left;vertical-align:top}
.diagram-anchor{border-top:1px dashed #8A8F99;margin:8px 0}
</style></head><body>${body}</body></html>`;
}

function resultCell(r: CheckResult): string {
  // Warnings show the result_id an acknowledgement must carry (acks are bound to the exact result).
  const id = r.result === 'warn' ? ` <code title="result_id for an ack">result_id ${ackId(r)}</code>` : '';
  return `<tr><td>${r.check}</td><td class="${r.result}">${r.result}</td><td>${esc(r.message)}${id}</td></tr>`;
}

function indexPage(): string {
  const { records, results, errors } = load();
  const rows = records
    .map((r) => {
      const res = results.get(r.id) ?? [];
      const f = res.filter((x) => x.result === 'fail').length;
      const w = res.filter((x) => x.result === 'warn').length;
      return `<tr><td><a href="/r/${encodeURIComponent(r.id)}">${esc(r.id)}</a></td><td>${r.kind === 'tier_o' ? 'O' : 'B'}</td><td class="${f ? 'fail' : w ? 'warn' : 'pass'}">${f} fail, ${w} warn</td></tr>`;
    })
    .join('');
  const errs = errors.length ? `<h2>Load errors</h2><pre>${esc(errors.join('\n'))}</pre>` : '';
  return page(
    'Records',
    `<h1>Content review</h1><p>CONTENT_DIR: ${esc(contentDir())}</p>${errs}<table><tr><th>Record</th><th>Tier</th><th>Checks</th></tr>${rows}</table>`,
  );
}

function recordPage(id: string): string | null {
  const { records, results } = load();
  const rec = records.find((r) => r.id === id);
  if (!rec) return null;
  const res = results.get(id) ?? [];
  const hash = checksHash(res);
  let body = `<p><a href="/">← all records</a></p><h1>${esc(id)}</h1>`;
  if (rec.kind === 'tier_o') body += originalSections(rec);
  else if (rec.kind === 'tier_c')
    body += `<h2>Contest problem (Tier C)</h2><pre>${esc(JSON.stringify(rec.problem, null, 2))}</pre>`;
  else
    body += `<h2>Exam metadata</h2><pre>${esc(JSON.stringify(rec.exam, null, 2))}</pre><h2>Key</h2><pre>${esc(JSON.stringify(rec.key, null, 2))}</pre>`;
  body += `<h2>Checks</h2><table>${res.map(resultCell).join('')}</table><p>checks hash <code>${hash}</code></p>`;
  body += `<h2>Decision</h2><form method="post" action="/decide">
<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="checks_hash" value="${hash}">
<p><label>Reviewer <input name="reviewer" required maxlength="80"></label></p>
<p><label>Note<br><textarea name="note" rows="3" cols="60" maxlength="2000"></textarea></label></p>
<button name="decision" value="approve">Approve</button> <button name="decision" value="send_back">Send back</button> <button name="decision" value="reject">Reject</button></form>`;
  return page(id, body);
}

function originalSections(rec: TierORecord): string {
  const r = renderProblem(rec);
  const fields = rec.fields
    .map(
      (
        f,
      ) => `<h3>${esc(f.name)}</h3><div class="cols"><div><b>Author source</b><pre>${esc(f.source)}</pre></div>
<div><b>Processed source</b>${f.supplied ? ' (stored, not re-normalized)' : ''}<pre>${esc(f.processed)}</pre>
<b>Transform log</b><pre>${esc(f.transforms.map((t) => `${t.rule} ×${t.count}${t.examples.map((e) => `\n  ${e.before}  →  ${e.after}`).join('')}`).join('\n') || '(none)')}</pre></div></div>`,
    )
    .join('');
  const rendered = `<div class="desk">${r.statement.html}</div>${
    r.choices.length ? `<ol type="A">${r.choices.map((c) => `<li>${c.render.html}</li>`).join('')}</ol>` : ''
  }`;
  const diagrams = rec.diagrams
    .map((d) => {
      const m = labelMetrics(d);
      const src = `/asset/${encodeURIComponent(rec.id)}/${d.meta.n}`;
      return `<h3>Diagram ${d.meta.n} (${esc(d.meta.role)}, ${esc(d.meta.method)}${d.meta.not_to_scale ? ', not to scale' : ''})</h3>
<p>Natural size:</p><div class="dark"><div class="plate"><img src="${src}" width="${d.meta.width}" height="${d.meta.height}" alt="${esc(d.meta.alt)}"></div></div>
<p>At the 343 px phone column, image ${PHONE_COLUMN_PX - PLATE_CHROME_PX} px wide at most (smallest label ${m.pxPhone === null ? 'n/a' : `${m.pxPhone.toFixed(1)} px`}${m.problems.length ? `; ${esc(m.problems.join('; '))}` : ''}):</p><div class="plate" style="width:${PHONE_COLUMN_PX - PLATE_CHROME_PX}px"><img src="${src}" width="${Math.min(PHONE_COLUMN_PX - PLATE_CHROME_PX, 2 * d.meta.width)}" alt="${esc(d.meta.alt)}"></div>
<p><b>Alt:</b> ${esc(d.meta.alt)}</p><ul>${d.meta.long_desc.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
<p>alt_gives_away_answer: ${d.meta.alt_gives_away_answer} · not_to_scale reviewed: ${d.meta.not_to_scale_reviewed} · status: ${esc(d.meta.validation_status)}</p>`;
    })
    .join('');
  const hints = r.hints.map((h) => `<h3>Hint ${h.level}</h3>${h.render.html}`).join('');
  return `<h2>Sources</h2>${fields}<h2>Rendered (desktop)</h2>${rendered}<h2>Rendered (375 px)</h2><div class="phone">${rendered}</div>
<h2>Diagrams</h2>${diagrams || '<p>none</p>'}<h2>Hints and solution</h2>${hints}<h3>Solution</h3>${r.solution.html}
<p>Answer: <b>${esc(rec.problem.answer)}</b></p>`;
}

async function readBody(req: IncomingMessage, limit = 16_384): Promise<string> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > limit) throw new Error('body too large');
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function decide(form: URLSearchParams): { ok: boolean; message: string } {
  const id = form.get('id') ?? '';
  const { records, results } = load();
  const rec = records.find((r) => r.id === id);
  if (!rec) return { ok: false, message: 'unknown record' };
  const hash = checksHash(results.get(id) ?? []);
  if (form.get('checks_hash') !== hash)
    return { ok: false, message: 'check results changed since the page loaded; reload and review again' };
  const now = new Date().toISOString();
  const parsed = ReviewDecisionSchema.safeParse({
    decision_id: randomUUID(),
    content_id: rec.kind === 'tier_o' ? `${id}@v${rec.problem.version}` : `exam:${id}`,
    diagram_id: null,
    reviewer: (form.get('reviewer') ?? '').trim(),
    decision: form.get('decision'),
    checks_hash: hash,
    note: form.get('note') ?? '',
    decided_at: now,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => i.message).join('; ') };
  const dir = join(contentDir(), 'reviews');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${now.slice(0, 7)}.jsonl`);
  appendFileSync(file, `${JSON.stringify(parsed.data)}\n`);
  return { ok: true, message: `${parsed.data.decision} recorded in ${file}` };
}

function serveKatex(res: ServerResponse, rel: string) {
  const p = normalize(join(KATEX_DIST, rel));
  if (!p.startsWith(KATEX_DIST + sep) || !existsSync(p)) return send(res, 404, 'text/plain', 'not found');
  const type = p.endsWith('.css')
    ? 'text/css'
    : p.endsWith('.woff2')
      ? 'font/woff2'
      : p.endsWith('.woff')
        ? 'font/woff'
        : 'application/octet-stream';
  send(res, 200, type, readFileSync(p));
}

export function startServer(port = PORT) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://${HOST}:${port}`);
      if (req.method === 'GET' && url.pathname === '/')
        return send(res, 200, 'text/html; charset=utf-8', indexPage());
      if (req.method === 'GET' && url.pathname.startsWith('/r/')) {
        const html = recordPage(decodeURIComponent(url.pathname.slice(3)));
        return html
          ? send(res, 200, 'text/html; charset=utf-8', html)
          : send(res, 404, 'text/plain', 'not found');
      }
      if (req.method === 'GET' && url.pathname.startsWith('/katex/'))
        return serveKatex(res, url.pathname.slice(7));
      if (req.method === 'GET' && url.pathname.startsWith('/asset/')) {
        const [, , id, n] = url.pathname.split('/');
        const { records } = load();
        const rec = records.find((r) => r.id === decodeURIComponent(id ?? ''));
        const d = rec?.kind === 'tier_o' ? rec.diagrams.find((x) => String(x.meta.n) === n) : undefined;
        if (!d?.display.bytes) return send(res, 404, 'text/plain', 'not found');
        const svg = sanitizeSvg(new TextDecoder().decode(d.display.bytes)).svg;
        return send(res, 200, 'image/svg+xml', svg, {
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        });
      }
      if (req.method === 'POST' && url.pathname === '/decide') {
        const origin = req.headers.origin;
        if (origin && origin !== `http://${HOST}:${port}`)
          return send(res, 403, 'text/plain', 'cross-origin request refused');
        const r = decide(new URLSearchParams(await readBody(req)));
        return send(
          res,
          r.ok ? 200 : 409,
          'text/html; charset=utf-8',
          page('Decision', `<p>${esc(r.message)}</p><p><a href="/">back</a></p>`),
        );
      }
      send(res, 404, 'text/plain', 'not found');
    } catch (e) {
      send(res, 500, 'text/plain', `error: ${e instanceof Error ? e.message : String(e)}`);
    }
  });
  server.listen(port, HOST, () =>
    console.log(`review: http://${HOST}:${port}/  (CONTENT_DIR ${contentDir()})`),
  );
  return server;
}

const isMain = process.argv[1] && /server\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) startServer();
