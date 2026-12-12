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
- Quant puzzle reels (owner, 2026-12-11) follow `social/formats/quant-puzzle-reel.md`: firm-logo
  intro, a puzzle that runs as a live animation, lime header, word-by-word captions with red key
  words, deep AI voice, Lemma-logo end card saying "Leave your answers in the comments below".
  Read it before making one; renderer `social/scripts/quant-reel.mjs`, voice `social/scripts/tts.py`.
- ChatGPT is linked for reel and image generation only (owner, 2026-12-12): in a local session,
  prompt it in the built-in browser pane (chatgpt.com, the owner's sign-in) for art it does better
  (illustrated objects, backgrounds, covers, B-roll) and composite it under Claude's own text,
  math and simulations. Rules and the who-makes-what split: `social/formats/chatgpt-assist.md`.
  Unfinished work (paused 2026-12-12): read `social/formats/chatgpt-HANDOFF.md` before continuing.
