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

const W = 1080,
  H = 1920,
  FPS = 30;
const DRAFTS = resolve(ROOT, 'social', 'drafts');
const FIRMS = resolve(ROOT, 'social', 'brand', 'firms');
const LIME = '#b8f03a',
  RED = '#e5484d',
  BLUE = '#bdbdbd';

// ---------- puzzles ----------
// lines: what the voice says (also in lines.json for tts.py). Line 0 plays over the logo intro.
// rows[i].line: the voice line that introduces that row. keys: words to box in red, per line.
const PUZZLES = {
  'dice-multiple-of-6': {
    number: 1,
    name: 'Twelve loaded dice',
    lines: [
      'Can you solve this quant interview puzzle?',
      'You roll twelve dice.',
      'These three land on six half the time.',
      'These three land on one, three quarters of the time.',
      'These three are fair.',
      'And these three only ever land on two or five.',
      'What is the probability that the total is a multiple of six?',
      'Leave your answers in the comments below.',
    ],
    keys: [['quant', 'interview'], ['twelve'], ['six'], ['three', 'quarters'], ['fair'], ['two', 'five'], ['multiple', 'of', 'six'], []],
    popLine: 1,
    rows: [
      { line: 2, faces: [6, 6, 3], odds: [1, 1, 1, 1, 1, 5], label: '\\(P(6) = \\dfrac12\\)' },
      { line: 3, faces: [1, 1, 4], odds: [15, 1, 1, 1, 1, 1], label: '\\(P(1) = \\dfrac34\\)' },
      { line: 4, faces: [2, 5, 3], odds: [1, 1, 1, 1, 1, 1], label: '\\(P(k) = \\dfrac16\\)' },
      { line: 5, faces: [5, 2, 2], odds: [0, 1, 0, 0, 1, 0], label: '\\(P(2) = P(5) = \\dfrac12\\)' },
    ],
    answer:
      '1/6. Look at the total mod 6. Whatever the other eleven dice add up to, the fair die adds 1, 2, 3, 4, 5 or 6 with equal chance, and those hit every remainder mod 6 exactly once. So exactly 1 in 6 of its outcomes makes the total a multiple of 6, no matter how the rigged dice are loaded.',
  },
};

// ---------- timeline from the voice ----------

function timeline(P, voDir, cold) {
  const wj = JSON.parse(readFileSync(join(voDir, 'words.json'), 'utf8'));
  if (wj.lines.length !== P.lines.length) throw new Error('words.json has a different number of lines; rerun tts.py');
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
  return { wj, starts, INTRO, cold, popAt, tumbleEnd, endAt, total: endAt + 0.35 + wj.lines[last].words.at(-1).end + 1.8 };
}

// ---------- dice simulation ----------
// The dice tumble when they land, then sit on their rest faces while the rows are explained. During
// the question they keep re-rolling with their real odds while a counter tracks the total and how
// often it is a multiple of 6: the puzzle runs on screen, like the elevators in QuantProf's 1M-view reel.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function simulate(P, T, seed) {
  const r = rng(seed);
  const pick = (odds) => {
    const sum = odds.reduce((a, b) => a + b, 0);
    let x = r() * sum;
    for (let f = 0; f < 6; f++) if ((x -= odds[f]) < 0) return f + 1;
    return 6;
  };
  const anyFace = () => 1 + Math.floor(r() * 6);
  const rest = P.rows.flatMap((row) => row.faces);
  const ev = [];
  for (let t = T.popAt + (T.cold ? 0 : 0.15); t < T.tumbleEnd; t += 0.09) ev.push({ t, faces: rest.map(anyFace), shake: 1 });
  ev.push({ t: T.tumbleEnd, faces: rest });
  const q0 = T.starts[T.starts.length - 2];
  let n = 0,
    hits = 0;
  for (let t = q0 + 0.2; t < T.endAt - 0.8; t += 0.62) {
    ev.push({ t, faces: rest.map(anyFace), shake: 1 }, { t: t + 0.1, faces: rest.map(anyFace), shake: 1 });
    const faces = P.rows.flatMap((row) => row.faces.map(() => pick(row.odds)));
    const total = faces.reduce((a, b) => a + b, 0);
    n++;
    if (total % 6 === 0) hits++;
    ev.push({ t: t + 0.2, faces, total, n, hits, hit: total % 6 === 0 });
  }
  return { ev, hits, n };
}

// ---------- page ----------

const PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};
function die(n, k) {
  const pips = [1, 2, 3, 4, 5, 6]
    .map(
      (f) =>
        `<g class="f" data-f="${f}"${f === n ? '' : ' style="display:none"'}>${PIPS[f].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.2" fill="url(#pip)"/>`).join('')}</g>`,
    )
    .join('');
  const rot = ((seedOf(`d${k}`) % 15) - 7) * 0.9;
  return `<svg class="die" viewBox="-6 -6 112 112" style="--r:${rot.toFixed(1)}deg">
<rect class="glow" x="-2" y="-2" width="104" height="104" rx="23" fill="none" stroke="${LIME}" stroke-width="6"/>
<rect x="3" y="3" width="94" height="94" rx="19" fill="url(#ivory)" stroke="#bdb39f" stroke-width="1.5"/>
<rect x="7" y="6" width="86" height="40" rx="16" fill="#fff" opacity=".35"/>${pips}</svg>`;
}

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
        .map((r) => `<span class="w${r.k ? ' kb' : ''}" data-at="${r.at.toFixed(3)}">${esc(r.text.join(' '))}</span>`)
        .join(' ');
      const intro = i === 0 && !T.cold;
      return `<div class="cap${intro ? ' cap0' : ''}" data-in="${s.toFixed(3)}" data-out="${(intro ? T.INTRO : next).toFixed(3)}">${words}</div>`;
    })
    .join('');
}

function pageHtml(P, T) {
  const SIM = T.sim;
  const DIE = 116,
    GAP = 26,
    ROW = DIE + GAP,
    TOP = 440,
    LEFT = 64;
  let k = 0;
  const popAt = T.cold ? -0.15 : T.popAt; // cold open: dice already on screen at frame 0
  const grid = P.rows
    .map((r, i) => {
      const on = T.starts[r.line];
      const off = r.line + 1 < T.starts.length ? T.starts[r.line + 1] : T.endAt;
      return r.faces
        .map((f, j) => {
          const html = `<div class="cell" data-rest="${f}" data-pop="${(popAt + 0.15 + k * 0.05).toFixed(3)}" data-hi="${on.toFixed(3)}" data-lo="${off.toFixed(3)}" style="left:${LEFT + j * (DIE + GAP)}px;top:${TOP + i * ROW}px">${die(f, k)}</div>`;
          k++;
          return html;
        })
        .join('');
    })
    .join('');
  const labelX = LEFT + 3 * DIE + 2 * GAP + 18;
  const labels = P.rows
    .map(
      (r, i) => `<div class="lab" data-hi="${T.starts[r.line].toFixed(3)}" data-lo="${(r.line + 1 < T.starts.length - 1 ? T.starts[r.line + 1] : T.endAt).toFixed(3)}" style="left:${labelX}px;top:${TOP + i * ROW + DIE / 2}px">
<div class="arrow" data-grow="${T.starts[r.line].toFixed(3)}"><i></i><b></b></div>
<div class="write m" data-write="${(T.starts[r.line] + 0.3).toFixed(3)}" data-dur="0.8">${tex(r.label)}</div></div>`,
    )
    .join('');
  const logo = (file, h) => `<img src="${url(join(FIRMS, file))}" style="height:${h}px">`;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${url(KATEX_CSS)}"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:#000;color:#f4f4f4;overflow:hidden}
body{position:relative;font-family:KaTeX_Main,serif}
.scene{position:absolute;inset:0}
.card{position:absolute;left:230px;width:620px;height:160px;border-radius:28px;background:#f4f4f4;display:flex;align-items:center;justify-content:center;}
.tag{position:absolute;left:0;right:0;text-align:center;font-family:'Segoe UI',system-ui,sans-serif}
.tag.a{top:985px;font-size:46px;font-weight:600;color:#e8e8e8}
.tag.b{top:1060px;font-size:26px;color:#8b8b8b}
.head{position:absolute;left:0;right:0;top:240px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif}
.head .t{font-size:60px;font-weight:800;font-style:italic;color:${LIME};letter-spacing:-.01em}
.head .s{margin-top:14px;font-size:32px;font-weight:600;color:#bdbdbd}
.cell{position:absolute;width:${DIE}px;height:${DIE}px}
.die{width:100%;height:100%;transform:rotate(var(--r));filter:drop-shadow(0 6px 8px rgba(0,0,0,.55));overflow:visible}
.glow{opacity:0}
.sim{position:absolute;left:64px;right:150px;top:996px;font-family:'Segoe UI',system-ui,sans-serif;font-size:36px;color:#bdbdbd;display:flex;align-items:baseline;gap:14px}
.sim b{color:#fff;font-size:44px;font-variant-numeric:tabular-nums;min-width:56px}
.sim b.hit{color:${LIME}}
.sim i{font-style:normal;color:${LIME};font-weight:700}
.sim .r{margin-left:auto;font-variant-numeric:tabular-nums}
.lab{position:absolute;display:flex;align-items:center;gap:18px;transform:translateY(-50%)}
.lab.on .arrow i{background:${LIME}}
.lab.on .arrow b{border-left-color:${LIME}}
.arrow{position:relative;width:56px;height:20px;transform-origin:left center}
.arrow i{position:absolute;left:0;top:8px;width:42px;height:4px;background:${BLUE};border-radius:2px}
.arrow b{position:absolute;right:0;top:0;border-left:18px solid ${BLUE};border-top:10px solid transparent;border-bottom:10px solid transparent}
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
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs>
<radialGradient id="ivory" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#fffdf6"/><stop offset=".65" stop-color="#ece4d2"/><stop offset="1" stop-color="#cfc4ac"/></radialGradient>
<radialGradient id="pip" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient>
</defs></svg>

<div class="scene" id="intro" data-in="0" data-out="${T.INTRO}">
  <div class="card" id="c1">${logo('jane-street.svg', 104)}</div>
  <div class="card" id="c2">${logo('hrt.svg', 100)}</div>
  <div class="card" id="c3">${logo('sig.png', 68)}</div>
  <div class="tag a write" data-write="1.95" data-dur="0.7">The kind of puzzle quant firms ask</div>
  <div class="tag b" data-in="2.3" data-out="99">Not affiliated with or endorsed by these firms.</div>
</div>

<div class="scene" data-in="${T.INTRO}" data-out="${T.endAt}">
  <div class="head"><div class="t">Quant Interview Question</div><div class="s">#${P.number}. ${esc(P.name)}</div></div>
  ${grid}${labels}
  <div class="sim" id="sim"><span>Total</span> <b id="tot">0</b> <i id="ok"></i><span class="r" id="runs"></span></div>
  <div class="foot"><b>@lemma_math_prep</b> &middot; leave your answer below</div>
</div>
${captions(P, T)}
<div class="scene" data-in="${T.endAt}" data-out="999">
  <div class="end"><div class="tile" id="tile"><svg viewBox="0 0 24 24" fill="none" stroke="#f6f5f2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(12 12) scale(0.72) translate(-12 -12)"><path d="M4 4 L4 20 L20 20 Z"/><path d="M4 15 H9 V20"/></g></svg></div>
  <div class="a">${T.wj.lines
    .at(-1)
    .words.map((w, i, a) => `<span class="w" data-at="${(T.starts.at(-1) + w.start).toFixed(3)}">${esc(w.w)}</span>${i === Math.floor(a.length / 2) - 1 ? '<br>' : ' '}`)
    .join('')}</div>
  <div class="b">Follow <b>@lemma_math_prep</b> for more</div></div>
</div>
<script>
const INTRO=${T.INTRO};
const cl=(x)=>Math.max(0,Math.min(1,x));
const ease=(x)=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const back=(x)=>{const c=1.70158;x=cl(x)-1;return 1+(c+1)*x*x*x+c*x*x};
const $=(s)=>[...document.querySelectorAll(s)];
const scenes=$('.scene,.cap'), pops=$('[data-pop]'), grows=$('[data-grow]'), labs=$('.lab'), writes=$('[data-write]'), words=$('.w'), tags=$('.tag.b');
const tile=document.getElementById('tile');
const c1=document.getElementById('c1'),c2=document.getElementById('c2'),c3=document.getElementById('c3'),intro=document.getElementById('intro');
// logo intro: Jane Street pops in the middle, slides up as HRT sweeps in from the right, then SIG from the left
function introAt(t){
  const p1=back((t-0.12)/0.45), up=ease((t-0.95)/0.45), in2=ease((t-0.95)/0.5), in3=ease((t-1.45)/0.5);
  const y1=560-up*190, y2=560, y3=750;
  c1.style.top=y1+'px'; c1.style.opacity=cl((t-0.12)/0.2); c1.style.transform='scale('+(0.55+0.45*p1).toFixed(3)+')';
  c2.style.top=y2+'px'; c2.style.opacity=in2>0?1:0; c2.style.transform='translateX('+((1-in2)*1100).toFixed(1)+'px)';
  c3.style.top=y3+'px'; c3.style.opacity=in3>0?1:0; c3.style.transform='translateX('+(-(1-in3)*1100).toFixed(1)+'px)';
  const out=ease((t-(INTRO-0.35))/0.35);
  intro.style.opacity=1-out; intro.style.transform='scale('+(1+out*0.12).toFixed(3)+')';
}
const EV=${JSON.stringify(SIM.ev.map((e) => ({ ...e, t: +e.t.toFixed(3) })))};
const cells=$('.cell'), sim=document.getElementById('sim'), tot=document.getElementById('tot'), ok=document.getElementById('ok'), runs=document.getElementById('runs');
function dice(t){
  let e=null, s=null; for(const x of EV){ if(x.t<=t){ e=x; if(x.total!==undefined) s=x; } else break; }
  cells.forEach((c,i)=>{ const f=e?e.faces[i]:+c.dataset.rest; for(const g of c.querySelectorAll('.f')) g.style.display=+g.dataset.f===f?'':'none';
    const j=e&&e.shake?(((i*37+Math.floor(t*30))%9)-4):0; c.querySelector('.die').style.translate=(j*2)+'px '+(-Math.abs(j)*2)+'px'; c.querySelector('.die').style.rotate=(j*3)+'deg'; });
  sim.style.opacity=s?1:0;
  if(s){ tot.textContent=s.total; tot.classList.toggle('hit',s.hit); ok.textContent=s.hit?'multiple of 6':''; runs.textContent=s.hits+' of '+s.n+' rolls'; }
}
window.frame=(t)=>{
  dice(t);
  for(const s of scenes) s.style.display = t>=+s.dataset.in && t<+s.dataset.out ? '' : 'none';
  for(const g of tags) g.style.opacity=cl((t-+g.dataset.in)/0.3);
  introAt(t);
  for(const p of pops){const x=(t-+p.dataset.pop)/0.3; p.style.opacity=cl(x*3);
    const hi=t>=+p.dataset.hi&&t<+p.dataset.lo; p.style.transform='scale('+((x<=0?0:back(x))*(hi?1.03:1)).toFixed(3)+')';
    p.querySelector('.glow').style.opacity=hi?1:0;}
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
    terms.push(tone(0.12, 220, 0.12, 7), tone(0.12, 440, 0.05, 9)); // logo hit
    terms.push(sweep(0.95, 300, 1200, 0.45, 0.05), sweep(1.45, 300, 1200, 0.45, 0.05)); // swooshes
    terms.push(sweep(T.INTRO - 0.35, 1400, 250, 0.4, 0.05));
    for (let k = 0; k < 12; k++) terms.push(tone(T.popAt + 0.15 + k * 0.05 + 0.1, 700 + (k % 4) * 90, 0.05, 40));
  }
  for (const r of P.rows) terms.push(tone(T.starts[r.line], 330, 0.07, 18));
  // dice rattle while they tumble, and a soft chime when a roll's total is a multiple of 6
  for (const [i, e] of T.sim.ev.entries()) {
    if (e.shake) terms.push(tone(+e.t.toFixed(3), 1500 + (i % 5) * 160, 0.035, 70));
    if (e.hit) terms.push(tone(+e.t.toFixed(3), 1046.5, 0.07, 7));
  }
  terms.push(tone(T.endAt, 523.25, 0.08, 6), tone(T.endAt + 0.1, 783.99, 0.06, 6));
  return terms.join('+');
}

// ---------- render ----------

// --cold renders the A/B variant without the logo intro: reel-cold.mp4 and cover-cold.jpg
const COLD = process.argv.includes('--cold');
const id = process.argv.slice(2).find((a) => !a.startsWith('--')) || Object.keys(PUZZLES)[0];
const suffix = COLD ? '-cold' : '';
const P = PUZZLES[id];
if (!P) throw new Error(`unknown puzzle ${id}`);
const outDir = join(DRAFTS, id);
const voDir = join(outDir, 'vo');
mkdirSync(outDir, { recursive: true });
// The lines that lay out the problem (everything between the intro hook and the closing line) are
// read a touch faster than the hook and the ending (owner, 2026-12-11).
const PROBLEM_RATE = '+6%';
const voLines = P.lines.map((text, i) => (i > 0 && i < P.lines.length - 1 ? { text, rate: PROBLEM_RATE } : text));
writeFileSync(join(outDir, 'lines.json'), `${JSON.stringify(voLines, null, 1)}\n`);
if (existsSync(join(voDir, 'words.json'))) {
  const old = JSON.parse(readFileSync(join(voDir, 'words.json'), 'utf8')).lines.map((l) => l.rate);
  const want = voLines.map((l) => (typeof l === 'string' ? undefined : l.rate));
  if (want.some((r, i) => r && r !== old[i])) throw new Error('voice speeds changed; rerun tts.py');
}
if (!existsSync(join(voDir, 'words.json')))
  throw new Error(`no voice yet: python social/scripts/tts.py "${join(outDir, 'lines.json')}" "${voDir}"`);
const T = timeline(P, voDir, COLD);
// pick a seed whose run shows one or two multiples of 6 (about what 1/6 predicts), so it looks fair
for (let seed = seedOf(id); ; seed++) {
  const sm = simulate(P, T, seed);
  if (sm.hits >= 1 && sm.hits <= 2) {
    T.sim = sm;
    break;
  }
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
  const n = Math.round(T.total * FPS);
  for (let i = 0; i < n; i++) {
    await tab.evaluate((t) => window.frame(t), i / FPS);
    await tab.screenshot({ path: join(tmp, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  const checks = [0.05, 0.5, 1.2, 2.6, T.starts[2] + 1.5, T.starts[5] + 2, T.endAt - 0.2, T.endAt + 1];
  for (const [i, t] of checks.entries()) {
    await tab.evaluate((x) => window.frame(x), t);
    await tab.screenshot({ path: join(tmp, `check-${i}.png`) });
  }
  await tab.evaluate((x) => window.frame(x), T.endAt - 0.2);
  await sharp(await tab.screenshot({ type: 'png' }))
    .jpeg({ quality: 92 })
    .toFile(join(outDir, `cover${suffix}.jpg`));
} finally {
  await browser.close();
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
  '-y', '-hide_banner', '-loglevel', 'error', ...inputs,
  '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
  '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', mp4,
]);
for (let i = 0; i < Math.round(T.total * FPS); i++) rmSync(join(tmp, `f${String(i).padStart(5, '0')}.jpg`));
console.log(`wrote ${mp4} (${(statSync(mp4).size / 1048576).toFixed(2)} MB, ${T.total.toFixed(1)} s)\nchecks: ${tmp}`);
