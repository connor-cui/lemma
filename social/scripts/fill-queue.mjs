// Fills every free publishing hour with a new AMC challenge reel, so the account posts as often as
// the publisher allows (owner, 2026-12-12: "post as often as physically possible").
//
// The publisher (social/publish/publish.mjs) runs hourly at :07 and posts one due post per run, so
// the real limit is one post per hour. This script maps every queued post to the run that will
// publish it, then puts a new AMC challenge reel into each hour that has none, from now until
// --days ahead. It leaves QUIET_HOURS free (3-6 am ET) as slack, so a skipped or late GitHub run
// doesn't push every later post back.
//
// Each new post is a render spec only (CI renders the reel about 3 hours before it posts). The
// answer letter and value come from the problem bank's answer key, so the pinned comment is right by
// construction. Problems already used anywhere in social/queue/ are skipped, and only short problems
// with five choices and no diagram are picked.
//
// Every post it writes passes reel.mjs --check (the problem fits the frame) or is replaced.
//
// Usage (repo root):  node social/scripts/fill-queue.mjs [--days 7] [--from <ISO>] [--max 200] [--dry]
// Env: LEMMA_PROBLEM_SOURCE=site|local (see lib.mjs), FILL_EXAMS="amc10-2024a amc8-2019 ..." to override.
// Prints each post it writes; a curated post (custom hook, worked solution) can replace any of them.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProblem, OUT_ROOT } from './lib.mjs';

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const DAYS = Number(arg('--days', 7));
const MAX = Number(arg('--max', 200));
const DRY = process.argv.includes('--dry');
const NO_CHECK = process.argv.includes('--no-check'); // skip the layout check (not recommended)
const HERE = dirname(fileURLToPath(import.meta.url));
const FROM = Date.parse(arg('--from', new Date(Date.now() + 75 * 60e3).toISOString()));
const QUIET_HOURS = new Set([3, 4, 5, 6]); // ET hours left free as slack

// ---------- ET time helpers (US Eastern, DST-aware enough for scheduling) ----------
function etOffsetHours(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const nthSunday = (month, n) => {
    const first = new Date(Date.UTC(y, month, 1)).getUTCDay();
    return Date.UTC(y, month, 1 + ((7 - first) % 7) + 7 * (n - 1), 7); // 2 am ET ~ 7 UTC
  };
  const dstStart = nthSunday(2, 2); // 2nd Sunday of March
  const dstEnd = nthSunday(10, 1); // 1st Sunday of November
  return ms >= dstStart && ms < dstEnd ? -4 : -5;
}
function etParts(ms) {
  const off = etOffsetHours(ms);
  const d = new Date(ms + off * 3600e3);
  return {
    y: d.getUTCFullYear(),
    mo: d.getUTCMonth() + 1,
    da: d.getUTCDate(),
    h: d.getUTCHours(),
    mi: d.getUTCMinutes(),
    off,
  };
}
const pad = (n) => String(n).padStart(2, '0');
// The hourly run (at :07) that publishes a post scheduled at ms.
const runOf = (ms) => {
  const r = Math.floor(ms / 3600e3) * 3600e3 + 7 * 60e3;
  return ms <= r ? r : r + 3600e3;
};

// ---------- what's already queued ----------
const used = new Set();
const busyRuns = new Set();
for (const name of existsSync(OUT_ROOT) ? readdirSync(OUT_ROOT) : []) {
  const f = join(OUT_ROOT, name, 'post.json');
  if (!existsSync(f)) continue;
  let m;
  try {
    m = JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    continue;
  }
  for (const id of [m.problem, m.render?.problem]) if (id) used.add(id);
  if (m.status === 'published' || m.status === 'hold' || !m.scheduled) continue;
  busyRuns.add(runOf(Date.parse(m.scheduled)));
}

// ---------- free slots ----------
const slots = [];
for (let r = runOf(FROM); r < FROM + DAYS * 86400e3; r += 3600e3) {
  const p = etParts(r);
  if (QUIET_HOURS.has(p.h) || busyRuns.has(r)) continue;
  // schedule on the hour, so it is due for exactly this run
  const at = r - 7 * 60e3;
  const q = etParts(at);
  slots.push({
    run: r,
    date: `${q.y}-${pad(q.mo)}-${pad(q.da)}`,
    iso: `${q.y}-${pad(q.mo)}-${pad(q.da)}T${pad(q.h)}:00:00${q.off === -4 ? '-04:00' : '-05:00'}`,
  });
}
if (!slots.length) {
  console.log('queue already full: no free hours');
  process.exit(0);
}

// ---------- candidate problems ----------
const DEFAULT_EXAMS = [];
for (let y = 2025; y >= 2010; y--)
  for (const v of ['a', 'b']) DEFAULT_EXAMS.push(`amc10-${y}${v}`, `amc12-${y}${v}`);
DEFAULT_EXAMS.push('amc10-2021fa', 'amc10-2021fb', 'amc12-2021fa', 'amc12-2021fb');
for (let y = 2020; y >= 2010; y--) DEFAULT_EXAMS.push(`amc8-${y}`);
const EXAMS = (process.env.FILL_EXAMS || '').split(/\s+/).filter(Boolean);
const exams = EXAMS.length ? EXAMS : DEFAULT_EXAMS;

const plain = (s) =>
  s
    .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√$1')
    .replace(/\\(text|textbf|mathrm|emph)\{([^{}]*)\}/g, '$2')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\pi/g, 'π')
    .replace(/\\le(q)?/g, '≤')
    .replace(/\\ge(q)?/g, '≥')
    .replace(/\\%/g, '%')
    .replace(/\\textdollar\s*|\\\$/g, '$')
    .replace(/\{,\}/g, ',')
    .replace(/[{}]/g, '')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// "amc10-2024b-7" -> ["2024 AMC 10B Problem 7", "2024 AMC 10B #7"]
function labels(id) {
  const m = id.match(/^(amc8|amc10|amc12)-(\d{4})(fa|fb|a|b)?-(\d+)$/);
  if (!m) return [id, id];
  const [, c, y, v, n] = m;
  const contest = c.replace('amc', 'AMC ');
  const ex =
    v === 'fa'
      ? `${y} Fall ${contest}A`
      : v === 'fb'
        ? `${y} Fall ${contest}B`
        : `${y} ${contest}${(v || '').toUpperCase()}`;
  return [`${ex} Problem ${n}`, `${ex} #${n}`];
}

function ok(p) {
  if (!p?.statement || !p.choices || p.choices.length !== 5) return false;
  if ((p.diagrams || []).length) return false;
  if (/<img|\[asy|asy\]|figure|diagram|shown|picture|\.png|\.svg|graph below|table below/i.test(p.statement))
    return false;
  if (p.statement.length > 240) return false;
  if (p.choices.some((c) => c.src.length > 26)) return false;
  return true;
}

const order = []; // interleave exams so consecutive posts differ: problem 1-12 of each exam, easy first
for (let n = 1; n <= 12; n++) for (const ex of exams) order.push(`${ex}-${n}`);

const HOOKS = [
  (s) => `${s}.<br>No calculator. Beat the clock.`,
  (s) => `Can you solve ${s}<br>before the timer?`,
  (s) => `${s}.<br>Most people rush this one.`,
  (s) => `${s}.<br>Pause if you need to.`,
  (s) => `Real contest problem.<br>${s}. Go.`,
];

const made = []; // [slotIndex, dirName, line]
let hookIx = 0;
let cursor = 0; // position in `order`
const free = slots.map((_, k) => k); // slot indexes still empty
const want = () => Math.min(free.length, MAX - made.length);

async function fillRound() {
  const round = [];
  while (round.length < want() && cursor < order.length) {
    const id = order[cursor++];
    if (used.has(id)) continue;
    let p;
    try {
      p = await loadProblem(id);
    } catch {
      continue;
    }
    if (!ok(p)) continue;
    if (p.id && p.id !== id && used.has(p.id)) continue; // same problem on the AMC 10 and 12
    if (p.id) used.add(p.id);
    const ch = p.choices.find((c) => c.label === p.answer);
    if (!ch) continue;
    used.add(id);
    const k = free[round.length];
    const slot = slots[k];
    const n = Number(id.match(/-(\d+)$/)[1]);
    const sec = n <= 5 ? 10 : n <= 9 ? 15 : 20;
    const [label, short] = labels(p.id || id); // e.g. "2024 AMC 10B Problem 7", "2024 AMC 10B #7"
    const isAmc8 = id.startsWith('amc8');
    const stmt = plain(p.statement);
    const hook = HOOKS[hookIx++ % HOOKS.length](short);
    const tags = isAmc8
      ? '#AMC8 #mathcompetition #mathchallenge #mathpuzzle #mathteacher'
      : '#AMC10 #AMC12 #mathcompetition #mathchallenge #mathpuzzle';
    const caption = `${label}. ⏱️ ${sec} seconds, no calculator.

Comment A–E before you check the pinned comment. Send this to a friend who's taking the AMC.

More real AMC 10/12 and AIME problems, free, no account: link in bio (lemma.math-prep.workers.dev)

${tags}

Problem © Mathematical Association of America (AMC).
`;
    const pinned = `Answer: (${p.answer}) ${plain(ch.src)}.
Got it in ${sec} seconds? Practice the whole ${label.replace(/ Problem \d+$/, '')} free (no account): link in bio.
`;
    const post = {
      status: 'approved',
      title: `AMC challenge: ${label}`,
      type: 'reel',
      problem: id,
      scheduled: slot.iso,
      video: 'reel.mp4',
      cover: 'cover.jpg',
      pinned_comment: 'pinned_comment.txt',
      alt_text: `AMC challenge reel, ${label}: ${stmt.slice(0, 320)} Five answer choices, a ${sec}-second countdown, then Comment A to E. The answer is not shown.`,
      answer_shown_in_media: false,
      app_audio_suggestion: 'Original lo-fi bed and clock ticks are baked in; no added song needed.',
      source: 'fill-queue.mjs',
      render: { kind: 'reel', problem: id, answer: p.answer, hook, seconds: sec },
    };
    const name = `${slot.date}-reel-${id}`;
    round.push([k, name, `${slot.iso}  ${id}  (${p.answer})`]);
    if (DRY) continue;
    const dir = join(OUT_ROOT, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'post.json'), `${JSON.stringify(post, null, 2)}\n`);
    writeFileSync(join(dir, 'caption.txt'), caption);
    writeFileSync(join(dir, 'pinned_comment.txt'), pinned);
  }
  return round;
}

// Write a round, run reel.mjs --check on it (layout only, a few seconds each), drop the posts whose
// problem doesn't fit the frame, and refill their hours with the next problems. Repeat until clean.
for (let pass = 0; pass < 8 && want() > 0 && cursor < order.length; pass++) {
  const round = await fillRound();
  if (!round.length) break;
  let failed = new Set();
  if (!DRY && !NO_CHECK) {
    const out = spawnSync(process.execPath, [join(HERE, 'reel.mjs'), '--check', ...round.map((r) => r[1])], {
      encoding: 'utf8',
      env: process.env,
      maxBuffer: 64 << 20,
    });
    const text = `${out.stdout}
${out.stderr}`;
    failed = new Set([...text.matchAll(/^FAIL (\S+?):/gm)].map((m) => m[1]));
    const passed = new Set([...text.matchAll(/^ok (\S+)/gm)].map((m) => m[1]));
    if (!passed.size && !failed.size) {
      // the checker itself didn't run (no browser, missing deps): stop, keep what was written
      console.error(
        `layout check could not run; nothing removed. Fix it, then run reel.mjs --check on the new posts.\n${text.slice(-2000)}`,
      );
      process.exit(2);
    }
    for (const r of round) if (!passed.has(r[1])) failed.add(r[1]); // no verdict = treat as failed
    for (const name of failed) rmSync(join(OUT_ROOT, name), { recursive: true, force: true }); // written by this run
    console.log(`pass ${pass + 1}: ${round.length - failed.size} fit, ${failed.size} too long (replaced)`);
  }
  for (const r of round) {
    if (failed.has(r[1])) continue;
    made.push(r);
    free.splice(free.indexOf(r[0]), 1);
  }
}
made.sort((a, b) => a[0] - b[0]);
console.log(made.map((r) => r[2]).join(`\n`));
console.log(
  `${DRY ? 'would write' : 'wrote'} ${made.length} posts; ${slots.length} free hours in the next ${DAYS} days`,
);
