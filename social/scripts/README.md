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
