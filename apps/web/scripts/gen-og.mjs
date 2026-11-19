// Share card (RA-BRAND-05): public/og.png, 1200 × 630, the mark, the wordmark in Source Serif 4 600, the
// descriptor and the promise. Rendered once from local files (the self-hosted fonts and the mark), with no
// network access, by the Playwright Chromium the e2e suite already uses. Re-run after a rename:
//   node apps/web/scripts/gen-og.mjs
// The name and copy come from src/lib/site.ts, so the file never hard-codes the product name.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { chromium } = require('@playwright/test');

const site = readFileSync(`${web}src/lib/site.ts`, 'utf8');
const grab = (name) => new RegExp(`export const ${name} = '([^']+)'`).exec(site)?.[1] ?? '';
const NAME = grab('SITE_NAME');
if (!NAME) throw new Error('SITE_NAME not found in site.ts');

const font = (pkg, file) =>
  readFileSync(`${web}node_modules/@fontsource/${pkg}/files/${file}`).toString('base64');
const serif600 = font('source-serif-4', 'source-serif-4-latin-600-normal.woff2');
const sans400 = font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2');
const sans500 = font('ibm-plex-sans', 'ibm-plex-sans-latin-500-normal.woff2');
// The o-0001 figure alone (no statement, no choices, so no answer can leak), on its light plate (RB-BRAND-07).
const problems = JSON.parse(readFileSync(`${web}src/data/generated/problems.json`, 'utf8'));
const fig = problems.find((p) => p.slug === 'o-0001')?.diagrams?.find((d) => d.role === 'statement');
const figSvg = fig ? readFileSync(`${web}public${fig.url}`).toString('base64') : '';
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;font-weight:600;src:url(data:font/woff2;base64,${serif600}) format('woff2')}
@font-face{font-family:P;font-weight:400;src:url(data:font/woff2;base64,${sans400}) format('woff2')}
@font-face{font-family:P;font-weight:500;src:url(data:font/woff2;base64,${sans500}) format('woff2')}
html,body{margin:0;width:1200px;height:630px;background:#f6f5f2;color:#1b1d22}
body{position:relative;overflow:hidden;font-family:P}
.grid{position:absolute;inset:0;background-image:radial-gradient(circle,#cdc9bf 1.2px,transparent 1.6px);background-size:28px 28px;opacity:.7}
.text{position:absolute;left:88px;top:150px;width:560px}
.brand{display:flex;align-items:center;gap:24px}
.brand svg{width:96px;height:96px}
.name{font:600 120px/1 S;letter-spacing:-.02em;margin:0}
.promise{font:400 40px/52px P;color:#1b1d22;margin:36px 0 0}
.shot{position:absolute;right:88px;top:95px;width:400px;height:440px;background:#fff;border-radius:28px;
  box-shadow:0 20px 50px rgb(16 18 24/.14),0 2px 6px rgb(16 18 24/.06);display:flex;align-items:center;justify-content:center}
.plate{background:#fbfaf7;border:1px solid #e3e0d9;border-radius:6px;padding:16px;line-height:0}
.plate img{width:300px;height:auto}
</style></head><body><div class="grid"></div>
<div class="text"><div class="brand"><svg viewBox="0 0 24 24" fill="none" stroke="#1b1d22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4 L4 20 L20 20 Z"/><path d="M4 15 H9 V20"/></svg>
<p class="name">${esc(NAME)}</p></div>
<p class="promise">Past AMC &amp; AIME exams, graded and timed.</p></div>
${figSvg ? `<div class="shot"><div class="plate"><img alt="" src="data:image/svg+xml;base64,${figSvg}"></div></div>` : ''}
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  // Offline: everything is inline, so any request would be a mistake.
  await page.route('**/*', (r) => (r.request().url().startsWith('data:') ? r.continue() : r.abort()));
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(`${web}public/og.png`, await page.screenshot({ type: 'png' }));
} finally {
  await browser.close();
}
console.log('wrote public/og.png');
