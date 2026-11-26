// Shared pieces for the Instagram renderers (render.mjs for still slides, reel.mjs for Reels).
//
// Loads problems from the bank (content/contest + content/keys) and typesets TeX with the same
// KaTeX build and fonts the site uses, so math in posts matches the site character for character.
// When content/ is missing (a cloud checkout: the bank is git-ignored), problems come from the live
// site instead: statement and choices from the exam page's KaTeX TeX annotations, the answer from
// the public grading API (revealed, then confirmed by grading it). LEMMA_PROBLEM_SOURCE=site|local
// forces one source; LEMMA_SITE_URL overrides the site. Nothing here publishes anything.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '..', '..');
const PNPM = join(ROOT, 'node_modules', '.pnpm');
const req = createRequire(import.meta.url);
const mod = (dir, name) => req(join(PNPM, dir, 'node_modules', name));

export const katex = mod('katex@0.19.1', 'katex');
export const YAML = mod('yaml@2.9.1', 'yaml');
export const sharp = mod('sharp@0.35.5_@types+node@26.6.6', 'sharp');
export const { chromium } = mod('playwright-core@1.65.1', 'playwright-core');

export const KATEX_CSS = join(PNPM, 'katex@0.19.1/node_modules/katex/dist/katex.min.css');
const SERIF = join(PNPM, '@fontsource+source-serif-4@5.3.1/node_modules/@fontsource/source-serif-4/files');
const SANS = join(PNPM, '@fontsource+ibm-plex-sans@5.3.0/node_modules/@fontsource/ibm-plex-sans/files');
export const url = (p) => pathToFileURL(p).href.replace(/'/g, '%27');

export const SITE = 'lemma.math-prep.workers.dev';
export const SITE_URL = (process.env.LEMMA_SITE_URL || `https://${SITE}`).replace(/\/$/, '');
export const MAA = 'Problem \u00a9 Mathematical Association of America (AMC).';
const LOCAL_FFMPEG_DIR = 'D:/tools/ffmpeg/ffmpeg-9.1-full_build/bin';

// Where rendered posts are written (default social/queue). Tests point it at social/.tmp/...
export const OUT_ROOT = resolve(ROOT, process.env.LEMMA_SOCIAL_OUT || 'social/queue');

// Site palette.
export const C = {
  bg: '#f6f5f2',
  ink: '#1b1d22',
  muted: '#5b606b',
  line: '#e3e0d9',
  accent: '#2d46b9',
  accentBg: '#eceffb',
  good: '#1f7a4d',
  goodBg: '#e3f3ea',
};

export const fontCss = `
@font-face{font-family:LemmaSerif;src:url(${url(join(SERIF, 'source-serif-4-latin-400-normal.woff2'))});font-weight:400}
@font-face{font-family:LemmaSerif;src:url(${url(join(SERIF, 'source-serif-4-latin-600-normal.woff2'))});font-weight:600}
@font-face{font-family:LemmaSans;src:url(${url(join(SANS, 'ibm-plex-sans-latin-400-normal.woff2'))});font-weight:400}
@font-face{font-family:LemmaSans;src:url(${url(join(SANS, 'ibm-plex-sans-latin-600-normal.woff2'))});font-weight:600}
`;

// Scratch space stays inside the repo, under social/.tmp (git-ignored; never the C: temp folder).
export function scratch(prefix) {
  const base = join(ROOT, 'social', '.tmp');
  mkdirSync(base, { recursive: true });
  return mkdtempSync(join(base, prefix));
}

// ---------- problems ----------

export const PROBLEM_SOURCE =
  process.env.LEMMA_PROBLEM_SOURCE || (existsSync(join(ROOT, 'content', 'contest')) ? 'local' : 'site');

// Async so the live-site path can fetch; callers await it either way.
export async function loadProblem(id) {
  return PROBLEM_SOURCE === 'site' ? loadProblemFromSite(id) : loadProblemLocal(id);
}

function loadProblemLocal(id) {
  const m = id.match(/^(.*)-(\d+)$/);
  if (!m) throw new Error(`bad problem id ${id}`);
  const [, exam, n] = m;
  const p = YAML.parse(readFileSync(join(ROOT, 'content/contest', exam, `${n}.yaml`), 'utf8'));
  if (!p.statement && p.dup_of) return { ...loadProblemLocal(p.dup_of), alias: id };
  const key = YAML.parse(readFileSync(join(ROOT, 'content/keys', `${exam}.yaml`), 'utf8'));
  const answer = key.entries.at(-1).answers[Number(n) - 1];
  return { ...p, id, answer, label: examLabel(exam, n), short: examShort(exam, n) };
}

const examPages = new Map();
async function examPage(exam) {
  if (!examPages.has(exam)) {
    const m = exam.match(/^([a-z0-9]+?)-(\d{4}.*)$/);
    if (!m) throw new Error(`bad exam id ${exam}`);
    const u = `${SITE_URL}/exams/${m[1]}/${m[2]}`;
    const res = await fetch(u);
    if (!res.ok) throw new Error(`${u}: HTTP ${res.status}`);
    examPages.set(exam, await res.text());
  }
  return examPages.get(exam);
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    const l = e.toLowerCase();
    if (l[0] === '#')
      return String.fromCodePoint(l[1] === 'x' ? parseInt(l.slice(2), 16) : Number(l.slice(1)));
    return ENT[l] ?? all;
  });

// Index just past the </span> that closes the <span ...> starting at i.
function spanEnd(html, i) {
  const re = /<span\b|<\/span>/g;
  re.lastIndex = i;
  let depth = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[0] === '</span>' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  throw new Error('unbalanced <span> in site HTML');
}

// Site HTML (KaTeX output) back to the bank's source form: text with \( \) and \[ \] TeX spans.
// KaTeX keeps each formula's original TeX in <annotation encoding="application/x-tex">.
export function htmlToSrc(html) {
  const parts = []; // [isTex, text]
  let i = 0;
  const open = /<span class="katex(-display)?"[^>]*>/g;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const end = spanEnd(html, m.index);
    const ann = html
      .slice(m.index, end)
      .match(/<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/);
    if (!ann) throw new Error('KaTeX span without a TeX annotation');
    const t = decode(ann[1]).trim();
    parts.push([false, html.slice(i, m.index)], [true, m[1] ? `\\[${t}\\]` : `\\(${t}\\)`]);
    i = end;
    open.lastIndex = end;
  }
  parts.push([false, html.slice(i)]);
  const text = (h) =>
    decode(
      h
        .replace(/<figure[\s\S]*?<\/figure>/g, '')
        .replace(/<\/p>\s*<p[^>]*>/g, '\n\n')
        .replace(/<br\s*\/?>/g, '\n')
        .replace(/<[^>]+>/g, ''),
    );
  return parts
    .map(([isTex, s]) => (isTex ? s : text(s)))
    .join('')
    .trim();
}

async function api(path, body) {
  const res = await fetch(`${SITE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: SITE_URL },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${j.error ?? ''}`);
  return j;
}

async function loadProblemFromSite(id) {
  const m = id.match(/^(.*)-(\d+)$/);
  if (!m) throw new Error(`bad problem id ${id}`);
  const [, exam, n] = m;
  const html = await examPage(exam);
  const at = html.indexOf(`id="preview-${n}"`);
  if (at < 0) throw new Error(`${id}: not on ${SITE_URL}'s exam page`);
  const next = html.indexOf('<li class="qp-item"', at);
  const item = html.slice(at, next < 0 ? html.indexOf('</ol>', at) : next);
  const st = item.match(
    new RegExp(
      `<div class="statement" id="qp-${n}">([\\s\\S]*?)</div>\\s*(?:<p class="qp-choices">|</li>|$)`,
    ),
  );
  if (!st) throw new Error(`${id}: no statement on the site`);
  const statement = htmlToSrc(st[1]);
  const ch = item.match(/<p class="qp-choices">([\s\S]*)<\/p>/);
  const choices = ch
    ? ch[1]
        .split('<span class="qp-choice">')
        .slice(1)
        .map((c) => {
          const lm = c.match(/^<strong>\(([A-E])\)<\/strong>\s*/);
          if (!lm) throw new Error(`${id}: unreadable choice`);
          const body = c.slice(lm[0].length).replace(/<\/span>\s*$/, '');
          // The site sets choices in \displaystyle; the bank's source does not have it.
          return { label: lm[1], src: htmlToSrc(body).replace(/\\\(\\displaystyle\s*/g, '\\(') };
        })
    : [];
  // The answer: revealed by the public grading API, then confirmed by grading that answer.
  const r = await api('/api/grade', { reveal: true, items: [{ problem_id: id, response: null }] });
  const raw = r.results?.[0]?.answer;
  if (!raw) throw new Error(`${id}: the site returned no answer`);
  // Integer answers (AIME) are numbers in the bank's keys; keep the same type.
  const answer = !choices.length && /^\d+$/.test(raw) ? Number(raw) : raw;
  const g = await api('/api/grade', { reveal: false, items: [{ problem_id: id, response: raw }] });
  if (g.results?.[0]?.correct !== true) throw new Error(`${id}: the site does not grade ${raw} as correct`);
  return {
    id,
    exam_id: exam,
    n: Number(n),
    format: choices.length ? 'mc5' : 'int',
    statement,
    choices,
    answer,
    source: 'site',
    label: examLabel(exam, n),
    short: examShort(exam, n),
  };
}

// Stop if the key no longer says what the hand-written solution assumes.
export function expectAnswer(p, letter) {
  if (p.answer !== letter) throw new Error(`${p.id}: key says ${p.answer}, solution assumes ${letter}`);
  return p.choices.find((c) => c.label === letter);
}

function parseExam(exam) {
  const m = exam.match(/^(amc10|amc12|aime)-(\d{4})([ab]|i{1,2})?$/);
  if (!m) return null;
  const [, c, y, s = ''] = m;
  const name = c === 'aime' ? 'AIME' : c === 'amc10' ? 'AMC 10' : 'AMC 12';
  const suffix = c === 'aime' ? (s ? ` ${s.toUpperCase()}` : '') : s.toUpperCase();
  return { y, contest: `${name}${suffix}` };
}
export function examLabel(exam, n) {
  const e = parseExam(exam);
  return e ? `${e.y} ${e.contest} \u00b7 Problem ${n}` : `${exam} #${n}`;
}
export function examShort(exam, n) {
  const e = parseExam(exam);
  return e ? `${e.y} ${e.contest} #${n}` : `${exam} #${n}`;
}

export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Text with \( \) and \[ \] TeX spans to HTML.
export function tex(src) {
  let out = '';
  const re = /\\\((.+?)\\\)|\\\[(.+?)\\\]/gs;
  let last = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(last, m.index));
    const display = m[2] !== undefined;
    out += katex.renderToString((m[1] ?? m[2]).trim(), { displayMode: display, throwOnError: true });
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

// ---------- tools ----------

// Browser for playwright: $LEMMA_BROWSER (or $CHROME_PATH), then a system Edge/Chrome, then
// playwright's own chromium (returns undefined so playwright picks it; install it in the cloud with
// `pnpm exec playwright install --with-deps chromium`).
export function findBrowser() {
  const env = process.env.LEMMA_BROWSER || process.env.CHROME_PATH;
  if (env) {
    if (!existsSync(env)) throw new Error(`LEMMA_BROWSER=${env} does not exist`);
    return env;
  }
  const c = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  const hit = c.find((p) => existsSync(p));
  if (hit) return hit;
  console.log("No system Edge/Chrome found; using playwright's bundled chromium.");
  return undefined;
}

// ffmpeg + ffprobe: $FFMPEG/$FFPROBE, then the local build on D:, then PATH, then the ffmpeg-static
// and ffprobe-static npm packages installed into a temp folder (outside the workspace and lockfile).
let ff;
export function findFfmpeg() {
  if (ff) return ff;
  const works = (bin) => spawnSync(bin, ['-version'], { stdio: 'ignore' }).status === 0;
  if (process.env.FFMPEG) {
    ff = {
      ffmpeg: process.env.FFMPEG,
      ffprobe: process.env.FFPROBE || process.env.FFMPEG.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1'),
    };
  } else if (existsSync(`${LOCAL_FFMPEG_DIR}/ffmpeg.exe`)) {
    ff = { ffmpeg: `${LOCAL_FFMPEG_DIR}/ffmpeg.exe`, ffprobe: `${LOCAL_FFMPEG_DIR}/ffprobe.exe` };
  } else if (works('ffmpeg') && works('ffprobe')) {
    ff = { ffmpeg: 'ffmpeg', ffprobe: 'ffprobe' };
  } else {
    const dir = join(tmpdir(), 'lemma-ffmpeg');
    const r = createRequire(join(dir, 'package.json'));
    const get = () => ({ ffmpeg: r('ffmpeg-static'), ffprobe: r('ffprobe-static').path });
    try {
      ff = get();
    } catch {
      console.log(`Fetching ffmpeg-static and ffprobe-static into ${dir} (not the workspace) ...`);
      mkdirSync(dir, { recursive: true });
      execFileSync(
        'npm',
        [
          'install',
          '--prefix',
          dir,
          '--no-save',
          '--no-package-lock',
          '--no-audit',
          '--no-fund',
          'ffmpeg-static@5',
          'ffprobe-static@3',
        ],
        { stdio: 'inherit', shell: process.platform === 'win32' },
      );
      ff = get();
    }
  }
  for (const [k, v] of Object.entries(ff)) if (!works(v)) throw new Error(`${k} at ${v} does not run`);
  return ff;
}
