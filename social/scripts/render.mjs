// Renders Instagram still slides (carousels, problem images) for social/queue/<post>/ as
// 1080x1350 sRGB JPEGs. Reels are made by reel.mjs.
//
// Math is typeset with the same KaTeX build the site uses, from the problem bank YAML
// (content/contest/<exam>/<n>.yaml, answers from content/keys/<exam>.yaml), so statements and
// choices match the site character for character. Pages are laid out in HTML, screenshotted with
// the system Edge/Chrome through playwright-core, then encoded with sharp.
//
// Usage (from the repo root):  node social/scripts/render.mjs [post-dir-name ...]
// With no arguments it renders every post defined in POSTS below.
// The rejected first drafts (2026-11-25) are kept as images in social/archive/rejected-2026-11-25/.
//
// Output goes to social/queue/<post>/ (or $LEMMA_SOCIAL_OUT/<post>/). Problems come from content/,
// or from the live site when content/ is missing (see lib.mjs).
//
// This script never publishes anything. It only writes image files.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  C,
  chromium,
  esc,
  expectAnswer,
  findBrowser,
  fontCss,
  KATEX_CSS,
  loadProblem,
  MAA,
  OUT_ROOT,
  SITE,
  scratch,
  sharp,
  tex,
  url,
} from './lib.mjs';

const W = 1080;
const H = 1350;

// ---------- slide templates ----------

const css = `${fontCss}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:${C.bg};color:${C.ink}}
body{display:flex;flex-direction:column;padding:72px 84px 60px;font-family:LemmaSerif,serif}
.top{display:flex;justify-content:space-between;align-items:center;font-family:LemmaSans,sans-serif}
.brand{font-weight:600;font-size:34px;letter-spacing:.04em}
.tag{font-size:28px;font-weight:600;color:#fff;background:${C.accent};padding:10px 24px;border-radius:999px}
main{flex:1;display:flex;flex-direction:column;justify-content:center}
.hook{font-family:LemmaSans,sans-serif;font-weight:600;font-size:64px;line-height:1.12;letter-spacing:-.01em}
.stmt{margin-top:40px;font-size:56px;line-height:1.38}
.stmt .katex{font-size:1.04em;white-space:nowrap}
.chips{margin-top:44px;display:grid;grid-template-columns:repeat(5,1fr);gap:18px}
.chip{background:#fff;border:3px solid ${C.line};border-radius:16px;padding:14px 6px;text-align:center;font-size:50px}
.chip b{display:block;font-family:LemmaSans,sans-serif;font-weight:600;font-size:26px;color:${C.accent}}
.chip.right{background:${C.goodBg};border-color:${C.good}}
.chip.right b{color:${C.good}}
.swipe{margin-top:44px;align-self:flex-end;font-family:LemmaSans,sans-serif;font-weight:600;font-size:40px;color:${C.accent}}
h2{font-family:LemmaSans,sans-serif;font-size:30px;font-weight:600;color:${C.accent};letter-spacing:.06em;text-transform:uppercase}
h1{margin-top:18px;font-family:LemmaSans,sans-serif;font-size:66px;line-height:1.14;font-weight:600;letter-spacing:-.01em}
p{font-size:48px;line-height:1.42;margin-top:30px}
p .katex{font-size:1em;white-space:nowrap}
.big{font-size:70px;text-align:center;margin-top:36px}
.big .katex{font-size:1em}
.cycle{margin-top:40px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.cycle div{background:#fff;border:3px solid ${C.line};border-radius:16px;padding:18px 0;text-align:center;font-size:44px}
.cycle div small{display:block;font-family:LemmaSans,sans-serif;font-size:26px;color:${C.muted};margin-bottom:6px}
.cycle div.hit{border-color:${C.accent};background:${C.accentBg}}
.ans{margin-top:40px;align-self:flex-start;font-family:LemmaSans,sans-serif;font-size:48px;font-weight:600;background:${C.good};color:#fff;padding:18px 34px;border-radius:16px}
.warn{margin-top:40px;border-left:8px solid #c2410c;background:#fff;padding:24px 30px;font-size:42px;line-height:1.4;border-radius:0 14px 14px 0}
.warn b{font-family:LemmaSans,sans-serif;color:#c2410c}
.foot{font-family:LemmaSans,sans-serif;font-size:26px;color:${C.muted};display:flex;justify-content:space-between;align-items:flex-end;gap:24px;border-top:2px solid #cdc9bf;padding-top:24px}
.foot .site{font-weight:600;color:${C.ink};font-size:30px}
.page{font-weight:600;font-size:30px;color:${C.ink}}
`;

function page({ tag, body, credit = true, pageNo }) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${url(KATEX_CSS)}"><style>${css}</style></head><body>
<div class="top"><span class="brand">LEMMA</span><span class="tag">${esc(tag)}</span></div>
<main>${body}</main>
<div class="foot"><div><div class="site">${SITE}</div><div>${credit ? esc(MAA) : 'Free AMC 10/12 and AIME practice'}</div></div>${pageNo ? `<span class="page">${pageNo}</span>` : ''}</div>
</body></html>`;
}

const chips = (p, reveal) =>
  `<div class="chips">${p.choices.map((c) => `<div class="chip${reveal && c.label === p.answer ? ' right' : ''}"><b>${c.label}</b>${tex(c.src)}</div>`).join('')}</div>`;

function cycleRow(base, vals, hitIdx) {
  return `<div class="cycle">${vals.map((v, i) => `<div class="${i === hitIdx ? 'hit' : ''}"><small>${tex(`\\(${base}^{${i + 1}}\\)`)}</small>${v}</div>`).join('')}</div>`;
}

// ---------- the posts ----------

const POSTS = {
  // Solution carousel, 7 slides. Answer (A) 0, checked by hand and against the site's answer:
  // 7^2024 + 7^2025 + 7^2026 = 7^2024 (1 + 7 + 49) = 57 * 7^2024 = 19 * 3 * 7^2024, divisible by 19.
  '2026-12-09-carousel-amc10-2024b-7': async () => {
    const p = await loadProblem('amc10-2024b-7');
    expectAnswer(p, 'A');
    const tag = p.short;
    const n = 7;
    const pg = (i) => `${i}/${n}`;
    return [
      page({
        tag,
        pageNo: pg(1),
        body: `<div class="hook">Three giant powers of 7.<br>No calculator. Can you spot the shortcut?</div>
<div class="stmt">${tex(p.statement)}</div>${chips(p, false)}<div class="swipe">Comment A&ndash;E, then swipe for the trick &rarr;</div>`,
      }),
      page({
        tag,
        pageNo: pg(2),
        body: `<h2>Step 1</h2><h1>Do not compute the powers. Factor.</h1>
<p>${tex('The three terms share \\(7^{2024}\\):')}</p>
<div class="big">${tex('\\(7^{2024}(1 + 7 + 7^2)\\)')}</div>`,
      }),
      page({
        tag,
        pageNo: pg(3),
        body: `<h2>Step 2</h2><h1>The bracket is small.</h1>
<div class="big">${tex('\\(1 + 7 + 49 = 57\\)')}</div>
<p>So the whole sum is ${tex('\\(57\\cdot 7^{2024}\\)')}.</p>`,
      }),
      page({
        tag,
        pageNo: pg(4),
        body: `<h2>Step 3</h2><h1>Look at 57.</h1>
<div class="big">${tex('\\(57 = 3\\cdot 19\\)')}</div>
<p>The factor 19 is exactly the number we divide by.</p>`,
      }),
      page({
        tag,
        pageNo: pg(5),
        body: `<h2>Step 4</h2><h1>So the remainder is 0.</h1>
<p>${tex('\\(19\\) divides \\(57\\cdot 7^{2024}\\), so nothing is left over.')}</p>
<div class="ans">Answer: (A) 0</div>${chips(p, true)}`,
      }),
      page({
        tag,
        pageNo: pg(6),
        body: `<h2>The pattern</h2><h1>Sums of consecutive powers factor.</h1>
<div class="warn"><b>Habit:</b> ${tex('when you see \\(a^n + a^{n+1} + a^{n+2}\\), pull out the smallest power first.')} The big exponent disappears into one factor.</div>`,
      }),
      page({
        tag: 'Your turn',
        pageNo: pg(7),
        body: `<h1>Send this to your AMC partner.</h1>
<p>More AMC 10, AMC 12 and AIME problems, free, with answer checking: link in bio.</p>`,
      }),
    ];
  },
  // Solution carousel, 9 slides. Answer (A) 7, checked against content/keys/amc10-2023b.yaml:
  // units digit of 2^2023: cycle 2,4,8,6 and 2023 = 4*505 + 3 -> 8;
  // units digit of 3^2022: cycle 3,9,7,1 and 2022 = 4*505 + 2 -> 9; 8 + 9 = 17 -> 7.
  '2026-12-04-carousel-amc10-2023b-8': async () => {
    const p = await loadProblem('amc10-2023b-8');
    expectAnswer(p, 'A');
    const tag = p.short;
    const n = 9;
    const pg = (i) => `${i}/${n}`;
    return [
      page({
        tag,
        pageNo: pg(1),
        body: `<div class="hook">One digit. Two giant powers.<br>Can you get it without a calculator?</div>
<div class="stmt">${tex(p.statement)}</div>${chips(p, false)}<div class="swipe">Comment A&ndash;E, then swipe for the trick &rarr;</div>`,
      }),
      page({
        tag,
        pageNo: pg(2),
        body: `<h2>Step 1</h2><h1>Only the last digit of each base matters.</h1>
<p>${tex('The units digit of \\(2022^{2023}\\) is the units digit of \\(2^{2023}\\).')}</p>
<p>${tex('The units digit of \\(2023^{2022}\\) is the units digit of \\(3^{2022}\\).')}</p>`,
      }),
      page({
        tag,
        pageNo: pg(3),
        body: `<h2>Step 2</h2><h1>Powers of 2 repeat every 4.</h1>
${cycleRow(2, [2, 4, 8, 6], -1)}
<p>${tex('Then \\(2^5 = 32\\) ends in \\(2\\) again, and the pattern \\(2, 4, 8, 6\\) repeats forever.')}</p>`,
      }),
      page({
        tag,
        pageNo: pg(4),
        body: `<h2>Step 3</h2><h1>Find 2023 in the cycle.</h1>
<div class="big">${tex('\\(2023 = 4\\cdot 505 + 3\\)')}</div>
<p>${tex('Remainder \\(3\\) means the third entry:')}</p>${cycleRow(2, [2, 4, 8, 6], 2)}
<p>${tex('So \\(2^{2023}\\) ends in \\(8\\).')}</p>`,
      }),
      page({
        tag,
        pageNo: pg(5),
        body: `<h2>Step 4</h2><h1>Powers of 3 cycle every 4, too.</h1>
${cycleRow(3, [3, 9, 7, 1], -1)}
<p>${tex('\\(3^4 = 81\\) ends in \\(1\\), so the next power starts over at \\(3\\).')}</p>`,
      }),
      page({
        tag,
        pageNo: pg(6),
        body: `<h2>Step 5</h2><h1>Find 2022 in the cycle.</h1>
<div class="big">${tex('\\(2022 = 4\\cdot 505 + 2\\)')}</div>
<p>${tex('Remainder \\(2\\) means the second entry:')}</p>${cycleRow(3, [3, 9, 7, 1], 1)}
<p>${tex('So \\(3^{2022}\\) ends in \\(9\\).')}</p>`,
      }),
      page({
        tag,
        pageNo: pg(7),
        body: `<h2>Step 6</h2><h1>Add the units digits.</h1>
<div class="big">${tex('\\(8 + 9 = 17\\)')}</div>
<p>${tex('Only the last digit counts, so the sum ends in \\(7\\).')}</p>
<div class="ans">Answer: (A) 7</div>${chips(p, true)}`,
      }),
      page({
        tag,
        pageNo: pg(8),
        body: `<h2>The trap</h2><h1>When the remainder is 0, take the 4th entry.</h1>
<div class="warn"><b>Example:</b> ${tex('\\(2024 = 4\\cdot 506\\) leaves remainder \\(0\\), so \\(2^{2024}\\) ends in \\(6\\), not \\(2\\).')}</div>
<p>Count the cycle as positions 1, 2, 3, 4, with remainder 0 sitting in position 4.</p>`,
      }),
      page({
        tag: 'Your turn',
        pageNo: pg(9),
        body: `<h1>Send this to your AMC partner.</h1>
<p>Then try ${tex('\\(7^{2024}\\)')}: what is its units digit? Comment it.</p>
<p>More AMC 10, AMC 12 and AIME problems, free, with answer checking: link in bio.</p>`,
      }),
    ];
  },
};

// A solution carousel can also be described in post.json, so a plan PR needs no code. Text fields
// take inline TeX like \\(2^{10}\\) (escape backslashes in JSON):
//   "render": { "kind": "carousel", "problem": "amc10-2023b-8", "answer": "A",
//     "hook": "One digit. Two giant powers.",
//     "steps": [ { "title": "Only the last digit matters.", "lines": ["..."], "big": "\\(8+9=17\\)" } ],
//     "trap": { "title": "...", "text": "..." },          (optional)
//     "your_turn": "Then try \\(7^{2024}\\): what is its units digit? Comment it." }
// Slides: the problem, one per step (the answer goes on the last step), the trap, "your turn".
// post.json "slides" must list them: ["post.jpg", "slide-2.jpg", ...]; at most 10.
function fromPostJson(name) {
  const file = join(OUT_ROOT, name, 'post.json');
  if (!existsSync(file)) return null;
  const meta = JSON.parse(readFileSync(file, 'utf8'));
  const s = meta.render;
  if (!s || s.kind !== 'carousel') return null;
  for (const k of ['problem', 'answer', 'hook', 'steps', 'your_turn'])
    if (!s[k] || (k === 'steps' && !s.steps.length))
      throw new Error(`${name}: post.json render.${k} is missing`);
  const n = 1 + s.steps.length + (s.trap ? 1 : 0) + 1;
  const want = Array.from({ length: n }, (_, i) => (i === 0 ? 'post.jpg' : `slide-${i + 1}.jpg`));
  if (n > 10) throw new Error(`${name}: ${n} slides (max 10)`);
  if (JSON.stringify(meta.slides) !== JSON.stringify(want))
    throw new Error(`${name}: post.json "slides" should be ${JSON.stringify(want)}`);
  return async () => {
    const p = await loadProblem(s.problem);
    expectAnswer(p, s.answer);
    const tag = p.short;
    const pg = (i) => `${i}/${n}`;
    const value = p.choices.find((c) => c.label === p.answer)?.src || '';
    const slides = [
      page({
        tag,
        pageNo: pg(1),
        body: `<div class="hook">${s.hook}</div>
<div class="stmt">${tex(p.statement)}</div>${chips(p, false)}<div class="swipe">Comment A&ndash;E, then swipe for the solution &rarr;</div>`,
      }),
    ];
    s.steps.forEach((st, i) => {
      const last = i === s.steps.length - 1;
      slides.push(
        page({
          tag,
          pageNo: pg(slides.length + 1),
          body: `<h2>Step ${i + 1}</h2><h1>${tex(st.title)}</h1>
${st.big ? `<div class="big">${tex(st.big)}</div>` : ''}${(st.lines || []).map((l) => `<p>${tex(l)}</p>`).join('')}
${last ? `<div class="ans">Answer: (${p.answer}) ${tex(value)}</div>${chips(p, true)}` : ''}`,
        }),
      );
    });
    if (s.trap)
      slides.push(
        page({
          tag,
          pageNo: pg(slides.length + 1),
          body: `<h2>The trap</h2><h1>${tex(s.trap.title)}</h1><div class="warn">${tex(s.trap.text)}</div>`,
        }),
      );
    slides.push(
      page({
        tag: 'Your turn',
        pageNo: pg(n),
        body: `<h1>Send this to your AMC partner.</h1>
<p>${tex(s.your_turn)}</p>
<p>More AMC 10, AMC 12 and AIME problems, free, with answer checking: link in bio.</p>`,
      }),
    );
    return slides;
  };
}

// ---------- render ----------

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(POSTS);
const tmp = scratch('slides-');
const browser = await chromium.launch({ executablePath: findBrowser() });
try {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const tab = await ctx.newPage();
  for (const name of names) {
    const make = POSTS[name] || fromPostJson(name);
    if (!make) throw new Error(`unknown post ${name} (not in POSTS, no render spec in post.json)`);
    const slides = await make();
    mkdirSync(join(OUT_ROOT, name), { recursive: true });
    for (const [i, html] of slides.entries()) {
      const f = join(tmp, `${name}-${i}.html`);
      writeFileSync(f, html);
      await tab.goto(url(f));
      await tab.evaluate(() => document.fonts.ready);
      const overflow = await tab.evaluate(() => document.body.scrollHeight > window.innerHeight);
      if (overflow) throw new Error(`${name} slide ${i + 1} overflows ${H}px`);
      const png = await tab.screenshot({ type: 'png' });
      const out = join(OUT_ROOT, name, i === 0 ? 'post.jpg' : `slide-${i + 1}.jpg`);
      await sharp(png)
        .toColorspace('srgb')
        .withMetadata({ icc: 'srgb' })
        .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
        .toFile(out);
      const kb = Math.round(statSync(out).size / 1024);
      if (kb > 8 * 1024) throw new Error(`${out} is over 8 MB`);
      console.log(`wrote ${out} (${kb} KB)`);
    }
  }
} finally {
  await browser.close();
}
