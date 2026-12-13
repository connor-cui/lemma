// Cover for a quant puzzle reel: ChatGPT's art underneath (social/formats/chatgpt-assist.md), Claude's
// text on top: the lime "Quant Interview Question" header, "#N. <name>" and a short question, all inside
// the central 3:4 that the profile grid shows. No answer on the cover.
//   node social/scripts/quant-cover.mjs <art.png> <out.jpg> <number> "<name>" "<question>"
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, esc, findBrowser, scratch, sharp, url } from './lib.mjs';

const [art, out, number, name, question] = process.argv.slice(2);
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:#000;overflow:hidden;font-family:'Segoe UI',system-ui,sans-serif}
.art{position:absolute;inset:0;background:url(${url(art)}) center/cover no-repeat}
.shade{position:absolute;inset:0;background:linear-gradient(#000 0%,rgba(0,0,0,.85) 17%,rgba(0,0,0,0) 32%,rgba(0,0,0,0) 66%,rgba(0,0,0,.88) 80%,#000 100%)}
.head{position:absolute;left:0;right:0;top:300px;text-align:center}
.t{font-size:76px;font-weight:800;font-style:italic;color:#b8f03a;letter-spacing:-.01em}
.s{margin-top:18px;font-size:42px;font-weight:600;color:#d6d6d6}
.q{position:absolute;left:90px;right:90px;top:1440px;text-align:center;font-size:66px;font-weight:800;color:#fff;line-height:1.2}
.q b{background:#e5484d;padding:2px 14px;border-radius:12px;white-space:nowrap}
</style></head><body><div class="art"></div><div class="shade"></div>
<div class="head"><div class="t">Quant Interview Question</div><div class="s">#${esc(number)}. ${esc(name)}</div></div>
<div class="q">${esc(question).replace(/\*(.+?)\*/g, '<b>$1</b>')}</div></body></html>`;
const tmp = scratch('qcover-');
const f = join(tmp, 'cover.html');
writeFileSync(f, html);
const browser = await chromium.launch({ executablePath: findBrowser() });
try {
  const tab = await (await browser.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  await tab.goto(url(f));
  await tab.evaluate(() => document.fonts.ready);
  await sharp(await tab.screenshot({ type: 'png' }))
    .jpeg({ quality: 92 })
    .toFile(out);
} finally {
  await browser.close();
}
console.log('wrote', out);
