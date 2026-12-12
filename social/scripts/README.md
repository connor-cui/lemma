# Rendering posts

`render.mjs` makes images and carousels (1080x1350 JPEG). `reel.mjs` makes reels (1080x1920 MP4 plus
`cover.jpg`). Each script writes the posts it defines into `social/queue/<post>/`.
`music.mjs` writes the original music under each reel (no samples, no dependencies); to make a track
on its own: `node social/scripts/music.mjs out.wav 32 launch`.

## In the cloud (no content/ folder)

Run these from the repo root on Linux (a Claude Code cloud session or a CI runner):

```sh
pnpm install --frozen-lockfile && pnpm exec playwright install --with-deps chromium
node social/scripts/render.mjs && node social/scripts/reel.mjs
```

To render specific posts, add their folder names: `node social/scripts/reel.mjs 2026-12-06-reel-amc10-2024a-5`.
Then commit the queue folders on a `claude/*` branch and open a pull request (see `social/README.md`).

## How the scripts find what they need

- **Problems.** If `content/contest/` exists, statements, choices and answers come from the bank, as
  before. If it doesn't (a cloud checkout, since the bank is git-ignored), they come from the live
  site. The statement and choices are read from the TeX in the exam page
  (`/exams/<contest>/<year><variant>`). The answer comes from `POST /api/grade` with reveal, and is
  then checked by grading it. You can force a source with `LEMMA_PROBLEM_SOURCE=site` or `local`, and
  point at another deploy with `LEMMA_SITE_URL`.
- **Browser.** The scripts look for `LEMMA_BROWSER` (or `CHROME_PATH`) first, then a system Edge or
  Chrome, then playwright's bundled chromium (`pnpm exec playwright install chromium`).
- **ffmpeg.** The scripts look for `FFMPEG` and `FFPROBE` first, then `D:/tools/ffmpeg/...`, then
  `ffmpeg` and `ffprobe` on PATH. As a last resort, they install the `ffmpeg-static` and
  `ffprobe-static` npm packages into `<os temp>/lemma-ffmpeg`. That folder is outside the workspace,
  so the lockfile doesn't change.
- **Output.** Files go to `social/queue/` by default, or to `LEMMA_SOCIAL_OUT=<dir>` (used for tests).
  Scratch files go in `social/.tmp/`, which git ignores.

Fonts and KaTeX come from `node_modules`, so a cloud render matches a local one. Tested on
2026-11-25: a reel and a 9-slide carousel rendered from the live site matched the existing queue
files pixel for pixel.

Nothing here publishes. Publishing is `social/publish/publish.mjs`, run by GitHub Actions after a
pull request is merged.

## Quant puzzle reels (scenes) and ChatGPT cover art

- `quant-puzzles.mjs`: one entry per puzzle (voice lines, red key words, scene, answer for the
  pinned comment, the tempting wrong answer, and `seedOk`, which picks a live run that looks typical and
  doesn't give the answer away). `quant-scenes.mjs`: the scenes, each running the puzzle live on
  screen: `dice` (rows of fair or loaded dice, re-rolling with a counter), `ants` (ants walking the
  edges of a triangle or square, collisions flash red), `stick` (a stick cut at two random points,
  pieces tested against half the length, the triangle drawn when it works), `coins` (flips until a
  pattern like HH, each try listed). Every scene keeps the same structure: lime "Quant Interview
  Question" header, word-by-word captions with red key words, deep AI voice, live counter, Lemma end
  card, answer only in the pinned comment.
- Make one: `python social/scripts/tts.py social/drafts/<id>/lines.json social/drafts/<id>/vo`
  (run `node social/scripts/quant-reel.mjs <id> --preview` once first to write lines.json), then
  `node social/scripts/quant-reel.mjs <id>` (A, logo opener) and `... <id> --cold` (B, cold open).
  `--preview` renders only the check frames into `social/drafts/<id>/checks/`.
- Covers with ChatGPT art (`social/formats/chatgpt-assist.md`): ChatGPT makes the object art in the
  "Lemma Reels" project; it can't be downloaded from the browser pane, so the image is shown 2x2 at
  1030x1828 and each quarter is screenshotted (the pane must be visible on screen), then
  `node social/scripts/stitch-art.mjs <art.png> <tl> <tr> <bl> <br>` joins them at 1080x1920 and
  `node social/scripts/quant-cover.mjs <art.png> <cover.jpg> <N> "<name>" "<question with *red words*>"`
  puts Claude's header and question on top.

## fill-queue.mjs: RETIRED (owner, 2026-12-12: quant puzzle reels only)

Don't run this: the account posts only animated quant puzzle reels now. Kept for reference.

### What it did

`node social/scripts/fill-queue.mjs --days 7` puts a new AMC challenge reel into every hour of the
next 7 days that the publisher would otherwise leave empty (it posts one per hourly run at :07),
except 3-6 am ET, which stay free as slack for late or skipped GitHub runs. Problems come from the
bank (no diagram, short, five choices, never used before; the AMC 10/12 duplicates count once), the
answer and its value come from the answer key, and every post passes `reel.mjs --check` (the problem
fits the frame) or is swapped for another. Each post is a render spec only: CI renders it 3 hours
before it goes out. The daily Social routine runs this, then upgrades the next day's hooks and
pinned comments by hand.

`node social/scripts/reel.mjs --check <post>...` runs only the layout checks and prints `ok` or
`FAIL` for each post, without rendering frames.
