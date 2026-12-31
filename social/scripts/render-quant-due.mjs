// Renders queued quant reels that have words but no video yet: a post.json with "quant": "<puzzle id>"
// and no reel.mp4. Run by .github/workflows/instagram-render-quant.yml inside the pull request.
//
// Usage: node social/scripts/render-quant-due.mjs [--list]
// Needs python with edge-tts. Writes reel.mp4, cover.jpg and check.jpg (a contact sheet to review)
// into the post folder. Never publishes.
// Reels open cold (the puzzle moving from frame 0) unless post.json has "opening": "logo".

import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..', '..');
const QUEUE = join(ROOT, 'social', 'queue');

const due = readdirSync(QUEUE).flatMap((name) => {
  const file = join(QUEUE, name, 'post.json');
  if (!existsSync(file) || existsSync(join(QUEUE, name, 'reel.mp4'))) return [];
  const { quant, opening } = JSON.parse(readFileSync(file, 'utf8'));
  return quant ? [{ name, id: quant, cold: opening !== 'logo' }] : [];
});

if (process.argv.includes('--list')) {
  for (const d of due) console.log(d.name);
  process.exit(0);
}

const { findFfmpeg } = await import('./lib.mjs');
const { PUZZLES } = await import('./quant-puzzles.mjs');

function render(id, cold) {
  if (!PUZZLES[id]) throw new Error(`unknown puzzle ${id}`);
  const draft = join(ROOT, 'social', 'drafts', id);
  const flags = cold ? ['--cold'] : [];
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  rmSync(join(draft, 'vo'), { recursive: true, force: true });
  // The first pass only writes lines.json: it stops there because the voice doesn't exist yet.
  spawnSync('node', ['social/scripts/quant-reel.mjs', id, '--preview', ...flags], { cwd: ROOT, stdio: 'ignore' });
  run('python', 'social/scripts/tts.py', join(draft, 'lines.json'), join(draft, 'vo'));
  run('node', 'social/scripts/quant-reel.mjs', id, ...flags);
  const suffix = cold ? '-cold' : '';
  return { video: join(draft, `reel${suffix}.mp4`), cover: join(draft, `cover${suffix}.jpg`) };
}

function contactSheet(video, out) {
  const { ffmpeg, ffprobe } = findFfmpeg();
  const probe = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video];
  const seconds = Number(execFileSync(ffprobe, probe, { encoding: 'utf8' }));
  const sheet = `fps=10/${seconds},scale=300:-1,tile=5x2`;
  execFileSync(ffmpeg, ['-y', '-v', 'error', '-i', video, '-vf', sheet, '-frames:v', '1', out]);
}

let failed = 0;
for (const { name, id, cold } of due) {
  const dir = join(QUEUE, name);
  try {
    const { video, cover } = render(id, cold);
    contactSheet(video, join(dir, 'check.jpg'));
    copyFileSync(cover, join(dir, 'cover.jpg'));
    copyFileSync(video, join(dir, 'reel.mp4'));
    console.log(`rendered ${name}${cold ? ' (cold open)' : ''}`);
  } catch (e) {
    failed++;
    console.error(`${name}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
