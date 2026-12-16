# Lemma

Free AMC 10/12 and AIME trainer, live at lemma.math-prep.workers.dev. Branch 10 of the
personal OS (`D:/os/CLAUDE.md`). Quote this repo's path in shell commands; in Git Bash
use the `D:/` form (`D:/Connor's_Drive/...`), not `/d/...`.

## You are the Lemma Lead
The main session in this repo runs the team. Turn the owner's goals into tasks, hand
each to one room, read what comes back, and decide what's next.

| Room | Agents |
|---|---|
| Build | the main session or a parallel session in its own worktree |
| QA lab | technical-qa, website-qa |
| Design studio | visual-reviewer, visual-critic (one lens each) |
| Social | instagram-manager (drafts only; publishing is a separate approved-post script) |
| Research | competitor-researcher |

- Workers write full reports to `reports/YYYY-MM-DD_<agent>_<topic>.md` and return a short summary.
- Anything public or hard to undo (deploys, posts, replies) waits for the owner's OK.

## Keep Lemma HQ current
Lemma HQ is the team's floor plan page: https://claude.ai/artifact/Q7EHwowd4CQhj1x49NDtnW
(source `ops/hq/lemma-hq.html`).
- When a room starts or finishes a task, update that room's chip (Working / Idle /
  Needs you), its "Now" or "Last" line with the date, and the "Waiting on you" list.
- Then publish `ops/hq/lemma-hq.html` with the Artifact tool, passing that URL as `url`
  (read it first if this conversation hasn't), and update `STATUS.md`.

## Reel formats
- Quant puzzle reels (owner, 2026-12-11; look updated 2026-12-12) follow `social/formats/quant-puzzle-reel.md`: serif
  title + one firm logo (Jane Street or HRT) intro, pictogram people, a puzzle that runs as a live animation, lime header, word-by-word captions with red key
  words, deep AI voice, Lemma-logo end card saying "Leave your answers below, and visit Lemma Math to practice" with the link.
  Read it before making one; renderer `social/scripts/quant-reel.mjs`, voice `social/scripts/tts.py`.
- Instagram posts ONLY this format now (owner, 2026-12-12): no AMC challenge reels or carousels;
  `fill-queue.mjs` is retired and the old AMC posts sit in `social/shelved/amc/`. More posts = more new puzzles.
- Posting (owner, 2026-12-15): 2 posts a day. 9 am ET is a refined repeat of a popular reel, 9 pm ET is an experiment
  (new puzzle, scene or hook). One version per puzzle. View counts and repeat rules: `social/repeats.md`. Keep token use low.
  The cloud Social task queues them (Sundays and Wednesdays) and GitHub renders them in the PR: a post.json with
  `"quant": "<puzzle id>"` and no reel.mp4. Nothing runs on the owner's PC.
