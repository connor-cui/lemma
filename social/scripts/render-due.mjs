// Renders queued posts whose media is missing, so a plan PR only needs post.json, caption.txt and
// pinned_comment.txt (with a "render" spec in post.json; see reel.mjs and render.mjs).
//
// Run by .github/workflows/instagram-render-pr.yml when an Instagram PR opens or changes: it renders
// the media from the live site and commits it to the PR branch, so the owner sees the real videos
// before merging (merging is still the approval; the publisher's check is unchanged).
// It picks every social/queue/<post>/ whose post.json has a "render" spec, whose "scheduled" time is
// less than RENDER_LEAD_HOURS (default 3) away and not more than a day past, and whose media is
// missing; then runs reel.mjs or render.mjs for it. The PR workflow passes a lead of 400 hours.
//
// Usage (from the repo root):
//   node social/scripts/render-due.mjs --list   print the posts that need rendering now; render nothing
//   node social/scripts/render-due.mjs          render them
// Env: RENDER_LEAD_HOURS, RENDER_NOW=<ISO time> (pretend it's this time), LEMMA_SOCIAL_OUT (queue dir).
// Imports nothing outside node: so --list works before pnpm install.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE = resolve(ROOT, process.env.LEMMA_SOCIAL_OUT || 'social/queue');
const LEAD_MS = Number(process.env.RENDER_LEAD_HOURS || 3) * 3600e3;
const NOW = process.env.RENDER_NOW ? Date.parse(process.env.RENDER_NOW) : Date.now();
const LIST = process.argv.includes('--list');

function media(meta) {
  if (meta.render.kind === 'reel') return [meta.video || 'reel.mp4', meta.cover || 'cover.jpg'];
  return meta.slides || ['post.jpg'];
}

const due = [];
for (const name of existsSync(QUEUE) ? readdirSync(QUEUE).sort() : []) {
  const file = join(QUEUE, name, 'post.json');
  if (!existsSync(file)) continue;
  let meta;
  try {
    meta = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`${name}: post.json is not valid JSON (${e.message})`);
    process.exitCode = 1;
    continue;
  }
  if (!meta.render || ['published', 'rejected'].includes(meta.status)) continue;
  const when = Date.parse(meta.scheduled);
  if (Number.isNaN(when)) continue;
  // due within the lead time; a post that is already late still gets rendered (up to a day late)
  if (when - NOW > LEAD_MS || NOW - when > 24 * 3600e3) continue;
  const missing = media(meta).filter((f) => !existsSync(join(QUEUE, name, f)));
  if (!missing.length) continue;
  due.push({ name, kind: meta.render.kind, scheduled: meta.scheduled, missing });
}

if (LIST) {
  for (const d of due) console.log(d.name);
  process.exit();
}
if (!due.length) {
  console.log('Nothing to render.');
  process.exit();
}

const failed = [];
for (const d of due) {
  const script = d.kind === 'reel' ? 'reel.mjs' : 'render.mjs';
  console.log(`\n== ${d.name}: ${d.kind}, scheduled ${d.scheduled}, missing ${d.missing.join(', ')}`);
  try {
    execFileSync(process.execPath, [join(ROOT, 'social', 'scripts', script), d.name], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    const meta = JSON.parse(readFileSync(join(QUEUE, d.name, 'post.json'), 'utf8'));
    const still = media(meta).filter((f) => !existsSync(join(QUEUE, d.name, f)));
    if (still.length) throw new Error(`still missing ${still.join(', ')}`);
  } catch (e) {
    console.error(`${d.name}: render failed: ${e.message}`);
    failed.push(d.name);
  }
}
if (failed.length) {
  console.error(`\nRender failed for: ${failed.join(', ')}`);
  process.exitCode = 1;
}
