// Renders "solve it in 10 seconds" Reels for social/queue/<post>/ as 1080x1920 H.264/AAC MP4s.
//
// Each reel is one HTML page (KaTeX + site fonts, via lib.mjs) whose state is a pure function of
// time, window.frame(t). Playwright screenshots it at 30 fps into a scratch folder on D:
// (social/.tmp), ffmpeg synthesises the sound effects (clock ticks, cue tones), music.mjs writes an
// original lo-fi music bed (no third-party music, so the API can post it as is), and ffmpeg mixes
// both and muxes everything into reel.mp4.
//
// Owner rule: challenge reels never reveal the answer. After the countdown the reel holds on a
// "Comment A-E / Answer in the pinned comment" card, then fades back to the opening frame so it
// loops. No highlighted choice, no solution steps, no answer ding. The answer and solution live in
// the post folder pinned_comment.txt, posted from the account and pinned after publishing. It also writes cover.jpg and
// a few check frames (check-*.jpg in the scratch folder) for proofreading.
//
// Usage (from the repo root):  node social/scripts/reel.mjs [post-dir-name ...]
// A post-dir-name not in REELS is rendered from the "render" spec in its post.json (see below).
// Output: social/queue/<post>/ (or $LEMMA_SOCIAL_OUT/<post>/). Problems come from content/, or from
// the live site when content/ is missing; browser and ffmpeg are found as lib.mjs describes.
// Never publishes anything.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  C,
  chromium,
  esc,
  expectAnswer,
  findBrowser,
  findFfmpeg,
  fontCss,
  KATEX_CSS,
  loadProblem,
  OUT_ROOT,
  SITE,
  scratch,
  sharp,
  tex,
  url,
} from './lib.mjs';
import { renderMusic, seedOf, writeWav } from './music.mjs';

// Music level under the ticks and cues (music.mjs peaks at about -1 dB before this).
const MUSIC_GAIN = 0.32;

const W = 1080,
  H = 1920,
  FPS = 30;
const SAFE_TOP = 250,
  SAFE_BOTTOM = 1480; // critical content stays inside this band

// ---------- reel definitions ----------
// Times in seconds. Countdown runs [t0, t0 + dur). The comment card appears at commentAt and the
// share line at cta.at; both stay until the loop point. The last ~0.7 s fades back to the opening
// state so the reel loops. Do not add an answer, steps, or a highlighted choice here.

const REELS = {
  '2026-12-02-reel-amc10-2024a-1': async () => {
    const p = await loadProblem('amc10-2024a-1');
    expectAnswer(p, 'A'); // 9901*101 = 1,000,001; 99*10101 = 999,999; difference 2
    return {
      p,
      hook: 'AMC 10 Problem 1.<br>No calculator. 10 seconds.',
      total: 16,
      countdown: { t0: 1, dur: 10 },
      commentAt: 11,
      cta: { at: 12.5 },
    };
  },
  '2026-12-07-reel-amc10-2024b-1': async () => {
    const p = await loadProblem('amc10-2024b-1');
    expectAnswer(p, 'B'); // 1012 people to the left, 1009 to the right, plus the person: 2022
    return {
      p,
      hook: 'AMC 10 Problem 1.<br>Count carefully. 10 seconds.',
      total: 16,
      countdown: { t0: 1, dur: 10 },
      commentAt: 11,
      cta: { at: 12.5 },
    };
  },
  '2026-12-11-reel-amc10-2022b-7': async () => {
    const p = await loadProblem('amc10-2022b-7');
    expectAnswer(p, 'B'); // rs = 36, r != s integers: 4 positive + 4 negative pairs, 8 values of k
    return {
      p,
      hook: 'AMC 10 Problem 7.<br>How many values of k? 10 seconds.',
      total: 16,
      countdown: { t0: 1, dur: 10 },
      commentAt: 11,
      cta: { at: 12.5 },
    };
  },
  '2026-12-06-reel-amc10-2024a-5': async () => {
    const p = await loadProblem('amc10-2024a-5');
    expectAnswer(p, 'D'); // 2024 = 2^3 * 11 * 23, so n! needs 23: n = 23
    return {
      p,
      hook: 'AMC 10 Problem 5.<br>One factorial. 10 seconds.',
      total: 16,
      countdown: { t0: 1, dur: 10 },
      commentAt: 11,
      cta: { at: 12.5 },
    };
  },
};

// A post can also describe its reel in post.json, so a plan PR needs no code:
//   "render": { "kind": "reel", "problem": "amc10-2024a-7", "answer": "B",
//               "hook": "AMC 10 Problem 7.<br>No calculator. 10 seconds.", "seconds": 10 }
// "answer" is checked against the bank (the reel never shows it). Timing follows the reels above.
function fromPostJson(name) {
  const file = join(OUT_ROOT, name, 'post.json');
  if (!existsSync(file)) return null;
  const spec = JSON.parse(readFileSync(file, 'utf8')).render;
  if (!spec || spec.kind !== 'reel') return null;
  for (const k of ['problem', 'answer', 'hook'])
    if (!spec[k]) throw new Error(`${name}: post.json render.${k} is missing`);
  return async () => {
    const p = await loadProblem(spec.problem);
    expectAnswer(p, spec.answer);
    const dur = Number(spec.seconds || 10);
    return {
      p,
      hook: spec.hook,
      total: dur + 6,
      countdown: { t0: 1, dur },
      commentAt: dur + 1,
      cta: { at: dur + 2.5 },
    };
  };
}

// ---------- page ----------

function pageHtml(r) {
  const { p } = r;
  const short = p.choices.every((c) => c.src.replace(/\\\(|\\\)/g, '').length <= 5);
  const chips = p.choices
    .map((c) => `<div class="chip" data-label="${c.label}"><b>${c.label}</b><span>${tex(c.src)}</span></div>`)
    .join('');
  const loop = r.total - 0.7;
  const { t0, dur } = r.countdown;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${url(KATEX_CSS)}"><style>${fontCss}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:${C.bg};color:${C.ink};overflow:hidden}
body{font-family:LemmaSerif,serif;padding:${SAFE_TOP}px 80px 0}
.row{display:flex;justify-content:space-between;align-items:center;font-family:LemmaSans,sans-serif}
.brand{font-weight:600;font-size:34px;letter-spacing:.05em}
.pill{font-size:30px;font-weight:600;color:#fff;background:${C.accent};padding:12px 26px;border-radius:999px}
h1{margin-top:36px;font-family:LemmaSans,sans-serif;font-weight:600;font-size:66px;line-height:1.14;letter-spacing:-.01em}
.stmt{margin-top:44px;font-size:60px;line-height:1.36}
.stmt .katex{font-size:1.04em;white-space:nowrap}
.chips{margin-top:40px;display:grid;gap:18px;grid-template-columns:${short ? 'repeat(5,1fr)' : '1fr 1fr'}}
.chip{position:relative;background:#fff;border:3px solid ${C.line};border-radius:18px;padding:16px 8px;text-align:center;font-size:52px;transform-origin:center}
.chip b{display:block;font-family:LemmaSans,sans-serif;font-weight:600;font-size:28px;color:${C.accent};margin-bottom:4px}
.stage{position:relative;margin-top:60px;height:430px}
.stage > *{position:absolute;left:0;right:0}
.timer{top:0;display:flex;flex-direction:column;align-items:center;font-family:LemmaSans,sans-serif}
.num{font-size:170px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.num.hot{color:#c2410c}
.bar{margin-top:22px;width:100%;height:18px;border-radius:9px;background:${C.line};overflow:hidden}
.fill{height:100%;background:${C.accent};transform-origin:left center}
.lab{margin-top:20px;font-size:38px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${C.muted}}
.comment{top:20px;text-align:center;font-family:LemmaSans,sans-serif}
.comment .big{font-size:84px;font-weight:600;color:${C.accent}}
.comment .sub{margin-top:14px;font-size:38px;color:${C.muted}}
.cta{top:345px;font-family:LemmaSans,sans-serif;text-align:center;background:${C.ink};color:#fff;border-radius:20px;padding:22px 20px}
.cta .big{font-size:44px;font-weight:600}
.cta .sub{margin-top:6px;font-size:30px;color:#c9ccd3}
.foot{position:absolute;left:80px;right:80px;top:${SAFE_BOTTOM - 10}px;font-family:LemmaSans,sans-serif;font-size:26px;color:${C.muted};text-align:center}
</style></head><body>
<div class="row"><span class="brand">LEMMA</span><span class="pill">${esc(p.short)}</span></div>
<h1>${r.hook}</h1>
<div class="stmt">${tex(p.statement)}</div>
<div class="chips">${chips}</div>
<div class="stage" id="stage">
  <div class="timer" data-in="0" data-out="${r.commentAt}" data-back="${loop}">
    <div class="num" id="num">${dur}</div>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="lab">Pause and solve</div>
  </div>
  <div class="comment" data-in="${r.commentAt}" data-out="${loop}">
    <div class="big">Comment A&ndash;E</div>
    <div class="sub">Answer in the pinned comment</div>
  </div>
  <div class="cta" data-in="${r.cta.at}" data-out="${loop}">
    <div class="big">Send this to your AMC partner</div>
    <div class="sub">More AMC 10/12 + AIME practice: link in bio</div>
  </div>
</div>
<div class="foot">${SITE} &middot; Problem &copy; MAA (AMC)</div>
<script>
const T0=${t0}, D=${dur}, LOOP=${loop}, F=0.35;
const cl=(x)=>Math.max(0,Math.min(1,x));
const ease=(x)=>x*x*(3-2*x);
const items=[...document.querySelectorAll('[data-in]')];
const num=document.getElementById('num'), fill=document.getElementById('fill');
window.frame=(t)=>{
  for(const el of items){
    const a=+el.dataset.in, b=+el.dataset.out, back=el.dataset.back?+el.dataset.back:1e9;
    let o=a<=0?1:cl((t-a)/F);
    o=Math.min(o,cl((b-t)/F));
    o=Math.max(o,cl((t-back)/F));
    o=ease(o);
    el.style.opacity=o;
    el.style.transform='translateY('+((1-o)*28).toFixed(1)+'px)';
  }
  const left=T0+D-t;
  const shown=t<T0?D:Math.max(1,Math.ceil(left));
  num.textContent=t>=LOOP?D:shown;
  num.classList.toggle('hot',t>=T0&&t<LOOP&&shown<=3);
  fill.style.transform='scaleX('+(t>=LOOP?1:cl(left/D)).toFixed(4)+')';
};
window.frame(0);
</script></body></html>`;
}

// ---------- audio (original, synthesised with ffmpeg's aevalsrc) ----------

function audioExpr(r) {
  const terms = [];
  const at = (a, body, k) => `gte(t,${a})*${body}*exp(-${k}*max(t-${a},0))`;
  const tone = (a, f, amp, k) => at(a, `${amp}*sin(2*PI*${f}*t)`, k);
  // (the music bed comes from music.mjs and is mixed in under these sound effects)
  // clock: tick on each second, quieter tock on the half second, last three ticks brighter
  const { t0, dur } = r.countdown;
  for (let i = 0; i < dur; i++) {
    const a = t0 + i;
    const loud = i >= dur - 3;
    terms.push(tone(a, loud ? 2600 : 2200, loud ? 0.32 : 0.22, 90));
    terms.push(tone(a, 1100, 0.08, 60));
    terms.push(tone(a + 0.5, 1500, 0.1, 110));
  }
  // "comment now" cue: two soft rising notes
  terms.push(tone(r.commentAt, 659.25, 0.16, 5), tone(r.commentAt + 0.16, 880, 0.16, 5));
  // CTA: gentle low note
  terms.push(tone(r.cta.at, 523.25, 0.1, 4), tone(r.cta.at + 0.12, 783.99, 0.08, 4));
  return terms.join('+');
}

// ---------- render ----------

const { ffmpeg: FFMPEG, ffprobe: FFPROBE } = findFfmpeg();
// --check: layout checks only (no frames, no video); prints "ok <name>" or "FAIL <name>: why" and keeps going.
const CHECK = process.argv.includes('--check');
const argNames = process.argv.slice(2).filter((a) => a !== '--check');
const names = argNames.length ? argNames : Object.keys(REELS);
const browser = await chromium.launch({ executablePath: findBrowser() });
try {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const tab = await ctx.newPage();
  for (const name of names) {
    try {
      const make = REELS[name] || fromPostJson(name);
      if (!make) throw new Error(`unknown reel ${name} (not in REELS, no render spec in post.json)`);
      const r = await make();
      const outDir = join(OUT_ROOT, name);
      mkdirSync(outDir, { recursive: true });
      const tmp = scratch(`reel-${name}-`);
      const f = join(tmp, 'page.html');
      writeFileSync(f, pageHtml(r));
      await tab.goto(url(f));
      await tab.evaluate(() => document.fonts.ready);

      // long statements: shrink the statement (and the hook a little) until the stage fits the safe
      // band, down to 44px statement text; the check below still fails anything that won't fit
      for (let size = 56; size >= 44; size -= 4) {
        const bottom = await tab.evaluate(
          () => document.getElementById('stage').getBoundingClientRect().bottom,
        );
        if (bottom <= SAFE_BOTTOM) break;
        await tab.evaluate((s) => {
          document.querySelector('.stmt').style.fontSize = `${s}px`;
          document.querySelector('h1').style.fontSize = `${Math.round(s * 1.05)}px`;
          for (const c of document.querySelectorAll('.chip')) c.style.fontSize = `${Math.min(52, s)}px`;
        }, size);
      }

      // layout checks: nothing critical below the safe band; no answer markup in the page
      const box = await tab.evaluate(() => {
        const s = document.getElementById('stage').getBoundingClientRect();
        const leak = document.querySelectorAll('.step,.right,.dim,.final').length > 0;
        return { bottom: s.bottom, leak };
      });
      if (box.bottom > SAFE_BOTTOM)
        throw new Error(`${name}: stage ends at ${box.bottom}px, past ${SAFE_BOTTOM}`);
      if (box.leak)
        throw new Error(`${name}: answer markup found; challenge reels must not reveal the answer`);
      if (CHECK) {
        console.log(`ok ${name}`);
        continue;
      }

      const n = Math.round(r.total * FPS);
      for (let i = 0; i < n; i++) {
        await tab.evaluate((t) => window.frame(t), i / FPS);
        await tab.screenshot({
          path: join(tmp, `f${String(i).padStart(5, '0')}.jpg`),
          type: 'jpeg',
          quality: 95,
        });
      }
      // cover: the opening state with the timer full
      await tab.evaluate(() => window.frame(0.5));
      const png = await tab.screenshot({ type: 'png' });
      await sharp(png)
        .toColorspace('srgb')
        .withMetadata({ icc: 'srgb' })
        .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
        .toFile(join(outDir, 'cover.jpg'));
      for (const t of [0, 6, r.commentAt + 1, r.cta.at + 1.5, r.total - 1, r.total - 0.4, r.total - 0.05]) {
        copyFileSync(
          join(tmp, `f${String(Math.min(n - 1, Math.round(t * FPS))).padStart(5, '0')}.jpg`),
          join(tmp, `check-${t}.jpg`),
        );
      }

      const expr = audioExpr(r).replace(/,/g, '\\,');
      const musicWav = join(tmp, 'music.wav');
      writeWav(musicWav, renderMusic({ seconds: r.total, mood: 'calm', seed: seedOf(name) }));
      const mp4 = join(outDir, 'reel.mp4');
      execFileSync(FFMPEG, [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-framerate',
        String(FPS),
        '-i',
        join(tmp, 'f%05d.jpg'),
        '-f',
        'lavfi',
        '-i',
        `aevalsrc=exprs=${expr}:s=48000:d=${r.total}`,
        '-i',
        musicWav,
        '-filter_complex',
        `[1:a]lowpass=f=9000,pan=stereo|c0=c0|c1=c0[fx];[2:a]volume=${MUSIC_GAIN}[m];` +
          `[fx][m]amix=inputs=2:normalize=0:duration=first,afade=t=out:st=${r.total - 0.6}:d=0.6,alimiter=limit=0.8[a]`,
        '-map',
        '0:v',
        '-map',
        '[a]',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '18',
        '-profile:v',
        'high',
        '-level:v',
        '4.1',
        '-r',
        String(FPS),
        '-g',
        String(FPS * 2),
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_range',
        'tv',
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
      const probe = JSON.parse(
        execFileSync(FFPROBE, [
          '-v',
          'error',
          '-show_format',
          '-show_streams',
          '-of',
          'json',
          mp4,
        ]).toString(),
      );
      const v = probe.streams.find((s) => s.codec_type === 'video');
      const a = probe.streams.find((s) => s.codec_type === 'audio');
      const info = {
        duration_s: Number(Number(probe.format.duration).toFixed(2)),
        width: v.width,
        height: v.height,
        fps: v.r_frame_rate,
        video_codec: `${v.codec_name} (${v.profile}), ${v.pix_fmt}`,
        audio_codec: `${a.codec_name} (${a.profile}), ${a.sample_rate} Hz, ${a.channels} ch`,
        size_mb: Number((statSync(mp4).size / 1048576).toFixed(2)),
      };
      writeFileSync(join(tmp, 'probe.json'), JSON.stringify(info, null, 2));
      console.log(`wrote ${mp4}`, JSON.stringify(info), `\nscratch: ${tmp}`);
      for (let i = 0; i < n; i++) rmSync(join(tmp, `f${String(i).padStart(5, '0')}.jpg`));
    } catch (e) {
      if (!CHECK) throw e;
      console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
}
