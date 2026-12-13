// Art inbox: receives images from the ChatGPT tab in the Claude browser pane and saves them to disk.
// ChatGPT's page security blocks fetches to localhost, but it can postMessage to a window it opened.
//   node social/scripts/art-inbox.mjs            (listens on 127.0.0.1:47123, saves under social/.tmp/chatgpt/)
// In the ChatGPT tab (javascript), for an <img> of generated art:
//   const w = window.open('http://127.0.0.1:47123/');  ... wait for load ...
//   w.postMessage({ name: '<post>/<file>.png', blob }, '*');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.tmp', 'chatgpt');
const PAGE = `<!doctype html><title>Lemma art inbox</title><body style="font:16px system-ui;background:#111;color:#eee">
<p>Lemma art inbox: waiting for images.</p><ul id=l></ul><script>
window.addEventListener('message', async (e) => {
  const { name, blob } = e.data || {};
  if (!name || !blob) return;
  const r = await fetch('/save?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
  const t = await r.text();
  document.getElementById('l').insertAdjacentHTML('beforeend', '<li>' + t + '</li>');
  e.source && e.source.postMessage({ saved: name, reply: t }, '*');
});
if (window.opener) window.opener.postMessage({ inboxReady: true }, '*');
</script>`;

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'GET') { res.setHeader('content-type', 'text/html'); res.end(PAGE); return; }
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = (url.searchParams.get('name') || '').replace(/\\/g, '/');
    if (!/^[\w.-]+(\/[\w.-]+)*\.(png|jpg|jpeg|webp|mp4)$/.test(name) || name.includes('..')) {
      res.statusCode = 400; res.end('bad name'); return;
    }
    const out = path.join(ROOT, name);
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(out, buf);
      console.log('saved', out, buf.length);
      res.end(`saved ${name} (${buf.length} bytes)`);
    });
    return;
  }
  res.statusCode = 404; res.end();
}).listen(47123, '127.0.0.1', () => console.log('art inbox on http://127.0.0.1:47123/ ->', ROOT));
