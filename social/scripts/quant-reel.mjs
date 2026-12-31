// Renders a "quant interview puzzle" reel in the format studied in social/formats/quant-puzzle-reel.md
// (QuantProf's reels): pure black; an opening of quant-firm logo cards; a fixed green italic header;
// objects pop in; arrows grow and LaTeX labels write on row by row; the active row lights up lime;
// word-by-word captions synced to a deep AI voice, with key words in red boxes; a follow card.
// The answer is never shown (it goes in the pinned comment).
//
// Usage (from the repo root):
//   python social/scripts/tts.py social/drafts/<id>/lines.json social/drafts/<id>/vo   (voice + word timings)
//   node social/scripts/quant-reel.mjs [id]
// Output: social/drafts/<id>/reel.mp4, cover.jpg, voiceover.txt. Timing comes from vo/words.json, so
// the cut follows the voice. Logos: social/brand/firms/ (Wikimedia Commons files). Never publishes.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, esc, findBrowser, findFfmpeg, KATEX_CSS, ROOT, scratch, sharp, tex, url } from './lib.mjs';
import { renderMusic, seedOf, writeWav } from './music.mjs';
import { PUZZLES } from './quant-puzzles.mjs';
import { SCENES } from './quant-scenes.mjs';

const W = 1080,
  H = 1920,
  FPS = 30;
const DRAFTS = resolve(ROOT, 'social', 'drafts');
const FIRMS = resolve(ROOT, 'social', 'brand', 'firms');
const LIME = '#b8f03a',
  RED = '#e5484d',
  BLUE = '#bdbdbd';

// Puzzles live in social/scripts/quant-puzzles.mjs; their scenes (dice, ants, stick, coins) in
// social/scripts/quant-scenes.mjs.

// The logo intro is fully drawn by 0.45 s: Instagram uses the 0.5 s frame as the grid thumbnail of
// an API-posted reel, and a half-written title there made every tile read "Quant In / Ques".
const LOGO_AT = 0.2;

// ---------- timeline from the voice ----------

function timeline(P, voDir, cold) {
  const wj = JSON.parse(readFileSync(join(voDir, 'words.json'), 'utf8'));
  if (wj.lines.length !== P.lines.length)
    throw new Error('words.json has a different number of lines; rerun tts.py');
  // line 0 plays over the logo intro; the last line ("leave your answers...") plays over the end card.
  // Cold open (--cold, the A/B test against the logos): no intro; the dice are on screen and tumbling
  // from frame 0 while the hook is spoken, and settle as the next line starts.
  const INTRO = cold ? 0 : 3.1;
  const starts = [cold ? 0.15 : 0.45];
  let t = cold ? 0.15 + wj.lines[0].words.at(-1).end + 0.35 : INTRO;
  const last = wj.lines.length - 1;
  for (let i = 1; i < last; i++) {
    starts.push(t);
    t += wj.lines[i].words.at(-1).end + 0.45;
  }
  const endAt = t + 1.2; // hold on the full question
  starts.push(endAt + 0.35);
  const popAt = cold ? 0 : starts[P.popLine];
  const tumbleEnd = cold ? starts[P.popLine] + 0.3 : popAt + 1.35;
  return {
    wj,
    starts,
    INTRO,
    cold,
    popAt,
    tumbleEnd,
    endAt,
    total: endAt + 0.35 + wj.lines[last].words.at(-1).end + 1.8,
  };
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- page ----------

function captions(P, T) {
  return T.wj.lines
    .slice(0, -1) // the end card shows the last line itself
    .map((l, i) => {
      const s = T.starts[i];
      const next = i + 1 < T.starts.length - 1 ? T.starts[i + 1] : T.endAt;
      const keys = new Set(P.keys[i] || []);
      // consecutive key words share one red box, which appears with its first word
      const runs = [];
      for (const w of l.words) {
        const k = keys.has(w.w.toLowerCase().replace(/[^a-z0-9]/g, ''));
        const prev = runs.at(-1);
        if (k && prev?.k) prev.text.push(w.w);
        else runs.push({ k, at: s + w.start, text: [w.w] });
      }
      const words = runs
        .map(
          (r) =>
            `<span class="w${r.k ? ' kb' : ''}" data-at="${r.at.toFixed(3)}">${esc(r.text.join(' '))}</span>`,
        )
        .join(' ');
      const intro = i === 0 && !T.cold;
      return `<div class="cap${intro ? ' cap0' : ''}" data-in="${s.toFixed(3)}" data-out="${(intro ? T.INTRO : next).toFixed(3)}">${words}</div>`;
    })
    .join('');
}

// when the closing line says "Lemma" (the Lemma Math name and link appear then)
const lmAt = (T) => (T.wj.lines.at(-1).words.find((w) => /^lemma/i.test(w.w)) || { start: 0.3 }).start;

function pageHtml(P, T) {
  const S = T.scene;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${url(KATEX_CSS)}"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:#000;color:#f4f4f4;overflow:hidden}
body{position:relative;font-family:KaTeX_Main,serif}
.scene{position:absolute;inset:0}
.ititle{position:absolute;left:0;right:0;top:300px;text-align:center;font-family:KaTeX_Main,serif;font-weight:700;font-size:112px;line-height:1.12;color:#f2f2f2}
.ilogo{position:absolute;left:0;right:0;top:600px;height:380px;display:flex;align-items:center;justify-content:center}
.ilogo img{filter:brightness(0) invert(1)}
.itopic{position:absolute;left:0;right:0;top:1030px;text-align:center;font-family:KaTeX_Main,serif;font-size:66px;color:#f2f2f2}
.tag{position:absolute;left:0;right:0;text-align:center;font-family:'Segoe UI',system-ui,sans-serif}
.tag.b{top:1560px;font-size:26px;color:#8b8b8b}
.head{position:absolute;left:0;right:0;top:240px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif}
.head .t{font-size:60px;font-weight:800;font-style:italic;color:${LIME};letter-spacing:-.01em}
.head .s{margin-top:14px;font-size:32px;font-weight:600;color:#bdbdbd}
.sim{position:absolute;left:64px;right:150px;top:996px;font-family:'Segoe UI',system-ui,sans-serif;font-size:36px;color:#bdbdbd;display:flex;align-items:baseline;gap:14px}
.sim b{color:#fff;font-size:44px;font-variant-numeric:tabular-nums;min-width:56px}
.sim b.hit{color:${LIME}}
.sim i{font-style:normal;color:${LIME};font-weight:700}
.sim .r{margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}
.sim b.bad{color:${RED}}
.sim .dim{color:#8a8a8a}
${S.css}
.m{font-size:46px;white-space:nowrap}
.m .katex{font-size:1em}
.cap{position:absolute;left:90px;right:90px;top:1075px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif;font-weight:700;
  font-size:58px;line-height:1.5;color:#fff}
.cap0{top:1160px}
.w{display:inline-block;padding:0}
.kb{display:inline-block;background:${RED};padding:3px 10px;margin:0 -4px;line-height:1.15;border-radius:10px}
.foot{position:absolute;left:0;right:0;top:1345px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif;font-size:30px;color:#9a9a9a}
.foot b{color:#fff}
.end{position:absolute;left:0;right:0;top:600px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif}
.end .tile{width:280px;height:280px;margin:0 auto;border-radius:62px;background:#1b1d22;border:8px solid #fff;box-shadow:0 0 0 1px rgba(255,255,255,.2)}
.end .tile svg{width:100%;height:100%}
.end .a{margin-top:64px;font-size:64px;font-weight:700;line-height:1.25;color:#fff}
.end .b{margin-top:28px;font-size:38px;color:#aaa}
.end .b b{color:#fff}
.end .lm{margin-top:56px;font-family:KaTeX_Main,serif;font-size:60px;font-weight:700;color:#fff}
.end .url{margin-top:14px;font-size:44px;font-weight:700;color:${LIME}}
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs>
<radialGradient id="ivory" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#fffdf6"/><stop offset=".65" stop-color="#ece4d2"/><stop offset="1" stop-color="#cfc4ac"/></radialGradient>
<radialGradient id="pip" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient>
</defs></svg>

<div class="scene" id="intro" data-in="0" data-out="${T.INTRO}">
  <div class="ititle write" data-write="0" data-dur="0.25">Quant Interview<br>Question</div>
  <div class="ilogo" id="c1">${FIRM.svg}</div>
  <div class="itopic write" data-write="0.25" data-dur="0.2">${esc(TOPIC)} #${P.number}</div>
  <div class="tag b" data-in="0.15" data-out="99">Not affiliated with or endorsed by ${FIRM.name}.</div>
</div>

<div class="scene" data-in="${T.INTRO}" data-out="${T.endAt}">
  <div class="head"><div class="t">Quant Interview Question</div><div class="s">#${P.number}. ${esc(P.name)}</div></div>
  ${S.html}
  <div class="sim" id="sim"><span id="simL"></span> <i id="ok"></i><span class="r" id="runs"></span></div>
  <div class="foot"><b>@lemma_math_prep</b> &middot; leave your answer below</div>
</div>
${captions(P, T)}
<div class="scene" data-in="${T.endAt}" data-out="999">
  <div class="end"><div class="tile" id="tile"><svg viewBox="0 0 24 24" fill="none" stroke="#f6f5f2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(12 12) scale(0.72) translate(-12 -12)"><path d="M4 4 L4 20 L20 20 Z"/><path d="M4 15 H9 V20"/></g></svg></div>
  <div class="a">${T.wj.lines
    .at(-1)
    .words.map(
      (w, i, a) =>
        `<span class="w" data-at="${(T.starts.at(-1) + w.start).toFixed(3)}">${esc(w.w)}</span>${i === Math.floor(a.length / 2) - 1 ? '<br>' : ' '}`,
    )
    .join('')}</div>
  <div class="lm"><span class="w" data-at="${(T.starts.at(-1) + lmAt(T)).toFixed(3)}">Lemma Math</span></div>
  <div class="url"><span class="w" data-at="${(T.starts.at(-1) + lmAt(T) + 0.3).toFixed(3)}">lemma.math-prep.workers.dev</span></div>
  <div class="b">Follow <b>@lemma_math_prep</b> for tomorrow's puzzle</div></div>
</div>
<script>
const INTRO=${T.INTRO};
const cl=(x)=>Math.max(0,Math.min(1,x));
const ease=(x)=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const back=(x)=>{const c=1.70158;x=cl(x)-1;return 1+(c+1)*x*x*x+c*x*x};
const $=(s)=>[...document.querySelectorAll(s)];
const scenes=$('.scene,.cap'), pops=$('[data-pop]'), grows=$('[data-grow]'), labs=$('.lab'), writes=$('[data-write]'), words=$('.w'), tags=$('.tag.b');
const tile=document.getElementById('tile');
const c1=document.getElementById('c1'),intro=document.getElementById('intro');
// logo intro (owner, 2026-12-12): serif title writes on, one firm logo pops in the middle, topic line writes on
function introAt(t){
  const p1=back((t-${LOGO_AT})/0.25);
  c1.style.opacity=cl((t-${LOGO_AT})/0.1); c1.style.transform='scale('+(0.55+0.45*p1).toFixed(3)+')';
  const out=ease((t-(INTRO-0.35))/0.35);
  const push=0.04*ease(t/(INTRO-0.35));
  intro.style.opacity=1-out; intro.style.transform='scale('+(1+push+out*0.12).toFixed(3)+')';
}
const sim=document.getElementById('sim'), simL=document.getElementById('simL'), okEl=document.getElementById('ok'), runsEl=document.getElementById('runs');
// The cold open runs the puzzle from frame 0, so run lists get long: keep the last three on one line.
function lastRuns(r){ const i=r.indexOf(': '); if(i<0) return r; const xs=r.slice(i+2).split(', '); return xs.length>3 ? r.slice(0,i+2)+'&hellip; '+xs.slice(-3).join(', ') : r; }
function setSim(on,l,hit,ok,r){ sim.style.opacity=on?1:0; if(!on) return; simL.innerHTML=l; okEl.textContent=ok||''; runsEl.innerHTML=lastRuns(r||''); }
${S.js}
window.frame=(t)=>{
  scene(t);
  for(const s of scenes) s.style.display = t>=+s.dataset.in && t<+s.dataset.out ? '' : 'none';
  for(const g of tags) g.style.opacity=cl((t-+g.dataset.in)/0.3);
  introAt(t);
  for(const p of pops){const x=(t-+p.dataset.pop)/0.3; p.style.opacity=cl(x*3);
    const hi=t>=+p.dataset.hi&&t<+p.dataset.lo; p.style.transform='scale('+((x<=0?0:back(x))*(hi?1.03:1)).toFixed(3)+')';
    const gl=p.querySelector('.glow'); if(gl) gl.style.opacity=hi?1:0;}
  for(const l of labs) l.classList.toggle('on', t>=+l.dataset.hi&&t<+l.dataset.lo);
  for(const g of grows){const x=cl((t-+g.dataset.grow)/0.3); g.style.opacity=x>0?1:0; g.style.transform='scaleX('+x.toFixed(3)+')';}
  for(const w of writes){const x=cl((t-+w.dataset.write)/+w.dataset.dur); w.style.clipPath='inset(-30px '+((1-x)*100).toFixed(2)+'% -30px -4px)'; w.style.opacity=x>0?1:0;}
  const tp=(t-${T.endAt})/0.45; tile.style.transform='scale('+(tp<=0?0.6:0.6+0.4*back(tp)).toFixed(3)+')'; tile.style.opacity=cl(tp*3);
  for(const w of words){const x=cl((t-+w.dataset.at)/0.12); w.style.opacity=x; w.style.transform='translateY('+((1-x)*10).toFixed(1)+'px)';}
};
window.frame(0);
</script></body></html>`;
}

// ---------- audio ----------

function sfxExpr(P, T) {
  const terms = [];
  const tone = (a, f, amp, k) => `gte(t,${a})*${amp}*sin(2*PI*${f}*t)*exp(-${k}*max(t-${a},0))`;
  const sweep = (a, f0, f1, d, amp) =>
    `gte(t,${a})*lt(t,${a + d})*${amp}*sin(2*PI*(${f0}*(t-${a})+${(f1 - f0) / (2 * d)}*(t-${a})*(t-${a})))*sin(PI*(t-${a})/${d})`;
  if (!T.cold) {
    terms.push(tone(LOGO_AT, 220, 0.12, 7), tone(LOGO_AT, 440, 0.05, 9)); // logo hit
    terms.push(sweep(T.INTRO - 0.35, 1400, 250, 0.4, 0.05));
  }
  const S = T.scene;
  S.pops.forEach((t, k) => {
    terms.push(tone(+t.toFixed(3), 700 + (k % 4) * 90, 0.05, 40));
  });
  for (const t of S.ticks) terms.push(tone(+t.toFixed(3), 330, 0.07, 18));
  // the scene's own sounds: dice rattles, footsteps, crashes, chimes on a hit
  for (const [t, f, amp, k] of S.sfx) if (t >= 0 && t < T.total) terms.push(tone(+t.toFixed(3), f, amp, k));
  terms.push(tone(T.endAt, 523.25, 0.08, 6), tone(T.endAt + 0.1, 783.99, 0.06, 6));
  return terms.join('+');
}

// ---------- render ----------

// --cold renders the A/B variant without the logo intro: reel-cold.mp4 and cover-cold.jpg
const COLD = process.argv.includes('--cold');
// --preview renders only the check frames (into social/drafts/<id>/checks/), to look before a full render
const PREVIEW = process.argv.includes('--preview');
const id = process.argv.slice(2).find((a) => !a.startsWith('--')) || Object.keys(PUZZLES)[0];
const suffix = COLD ? '-cold' : '';
const P = PUZZLES[id];
// One firm per reel, Jane Street or HRT only (owner, 2026-12-12): P.firm, else alternate by puzzle number.
const FIRM_LOGOS = {
  'jane-street': { name: 'Jane Street', file: 'jane-street.svg', h: 330 },
  hrt: { name: 'HRT', file: 'hrt.svg', h: 300 },
};
const firmKey = P.firm || (P.number % 2 ? 'hrt' : 'jane-street');
const FIRM = {
  ...FIRM_LOGOS[firmKey],
  svg: `<img src="${url(join(FIRMS, FIRM_LOGOS[firmKey].file))}" style="height:${FIRM_LOGOS[firmKey].h}px">`,
};
// The topic line under the logo, like "Geometric probability #5".
const TOPIC =
  P.topic ||
  {
    coins: 'Expected value',
    stick: 'Geometric probability',
    ants: 'Probability',
    dice: 'Probability',
    plane: 'Probability',
  }[P.scene] ||
  'Probability';
if (!P) throw new Error(`unknown puzzle ${id}`);
const outDir = join(DRAFTS, id);
const voDir = join(outDir, 'vo');
mkdirSync(outDir, { recursive: true });
// The lines that lay out the problem (everything between the intro hook and the closing line) are
// read a touch faster than the hook and the ending (owner, 2026-12-11).
const PROBLEM_RATE = '+6%';
const voLines = P.lines.map((text, i) =>
  i > 0 && i < P.lines.length - 1 ? { text, rate: PROBLEM_RATE } : text,
);
writeFileSync(join(outDir, 'lines.json'), `${JSON.stringify(voLines, null, 1)}\n`);
if (existsSync(join(voDir, 'words.json'))) {
  const old = JSON.parse(readFileSync(join(voDir, 'words.json'), 'utf8')).lines.map((l) => l.rate);
  const want = voLines.map((l) => (typeof l === 'string' ? undefined : l.rate));
  if (want.some((r, i) => r && r !== old[i])) throw new Error('voice speeds changed; rerun tts.py');
}
if (!existsSync(join(voDir, 'words.json')))
  throw new Error(`no voice yet: python social/scripts/tts.py "${join(outDir, 'lines.json')}" "${voDir}"`);
const T = timeline(P, voDir, COLD);
// pick a seed whose live run looks typical and doesn't give the answer away (each puzzle's seedOk)
const build = SCENES[P.scene];
if (!build) throw new Error(`unknown scene ${P.scene}`);
for (let seed = seedOf(id + suffix); ; seed++) {
  const sc = build(P, T, rng(seed));
  if (sc.ok) {
    T.scene = sc;
    break;
  }
  if (seed > seedOf(id + suffix) + 20000) throw new Error('no seed passed seedOk');
}
writeFileSync(
  join(outDir, 'voiceover.txt'),
  `Voice: ${T.wj.voice}, pitch ${T.wj.pitch}, rate ${T.wj.rate} (edge-tts)\n\n${P.lines
    .map((line, i) => `${String(i + 1).padStart(2, '0')}  ${T.starts[i].toFixed(2)}s  ${line}`)
    .join('\n')}\n\nAnswer (pinned comment only): ${P.answer}\n`,
);

const { ffmpeg: FFMPEG } = findFfmpeg();
const tmp = scratch(`quant-${id}${suffix}-`);
const browser = await chromium.launch({ executablePath: findBrowser() });
try {
  const tab = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  const f = join(tmp, 'page.html');
  writeFileSync(f, pageHtml(P, T));
  await tab.goto(url(f));
  await tab.evaluate(() => document.fonts.ready);
  const n = PREVIEW ? 0 : Math.round(T.total * FPS);
  for (let i = 0; i < n; i++) {
    await tab.evaluate((t) => window.frame(t), i / FPS);
    await tab.screenshot({
      path: join(tmp, `f${String(i).padStart(5, '0')}.jpg`),
      type: 'jpeg',
      quality: 93,
    });
  }
  const q = T.starts[T.starts.length - 2];
  const checks = [0.05, 1.2, 2.6, T.starts[1] + 1, T.starts[2] + 1, q + 1.5, T.endAt - 0.2, T.endAt + 1];
  for (const [i, t] of checks.entries()) {
    await tab.evaluate((x) => window.frame(x), t);
    const cdir = PREVIEW ? join(outDir, 'checks') : tmp;
    mkdirSync(cdir, { recursive: true });
    await tab.screenshot({ path: join(cdir, `check${suffix}-${i}.png`) });
  }
  // Cover (owner, 2026-12-12): the logo intro page (serif title, firm logo, topic) without captions for A;
  // the full-question frame for the cold open.
  if (COLD) await tab.evaluate((x) => window.frame(x), T.endAt - 0.2);
  else
    await tab.evaluate((x) => {
      window.frame(x);
      for (const c of document.querySelectorAll('.cap')) c.style.display = 'none';
    }, T.INTRO - 0.45);
  await sharp(await tab.screenshot({ type: 'png' }))
    .jpeg({ quality: 92 })
    .toFile(join(outDir, `cover${suffix}.jpg`));
} finally {
  await browser.close();
}
if (PREVIEW) {
  console.log(`preview checks in ${join(outDir, 'checks')}`);
  process.exit(0);
}

const music = join(tmp, 'music.wav');
writeWav(music, renderMusic({ seconds: T.total, mood: 'calm', seed: seedOf(id) }));
const inputs = ['-framerate', String(FPS), '-i', join(tmp, 'f%05d.jpg')];
inputs.push('-f', 'lavfi', '-i', `aevalsrc=exprs=${sfxExpr(P, T).replace(/,/g, '\\,')}:s=48000:d=${T.total}`);
inputs.push('-i', music);
let graph = `[1:a]pan=stereo|c0=c0|c1=c0[fx];[2:a]volume=0.13[m]`;
let mix = '[fx][m]';
T.wj.lines.forEach((l, i) => {
  inputs.push('-i', join(voDir, l.file));
  const ms = Math.round(T.starts[i] * 1000);
  graph += `;[${3 + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.6,adelay=${ms}|${ms}[v${i}]`;
  mix += `[v${i}]`;
});
graph += `;${mix}amix=inputs=${2 + T.wj.lines.length}:normalize=0:duration=first,afade=t=out:st=${T.total - 0.8}:d=0.8,alimiter=limit=0.9[a]`;
const mp4 = join(outDir, `reel${suffix}.mp4`);
execFileSync(FFMPEG, [
  '-y',
  '-hide_banner',
  '-loglevel',
  'error',
  ...inputs,
  '-filter_complex',
  graph,
  '-map',
  '0:v',
  '-map',
  '[a]',
  '-vf',
  'format=yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '18',
  '-r',
  String(FPS),
  '-c:a',
  'aac',
  '-b:a',
  '160k',
  '-ar',
  '48000',
  '-ac',
  '2',
  '-shortest',
  '-movflags',
  '+faststart',
  mp4,
]);
for (let i = 0; i < Math.round(T.total * FPS); i++) rmSync(join(tmp, `f${String(i).padStart(5, '0')}.jpg`));
console.log(
  `wrote ${mp4} (${(statSync(mp4).size / 1048576).toFixed(2)} MB, ${T.total.toFixed(1)} s)\nchecks: ${tmp}`,
);
