---
state: active
updated: 2026-12-13
waiting_on_me: "Record the launch reel voiceover (script and reel v4 in Gmail, 2026-12-03) and send it back; post the reel Thu Dec 3 or Fri Dec 4 7:30 pm ET; post the carousel the day after; pin the answer comment after each challenge reel; add the bio link"
next: "Critics' fix list done; waiting on the owner for the next task"
---

# Lemma status

- Live at lemma.math-prep.workers.dev. Last commit 2026-11-25: problem of the day and problem map.
- In progress (uncommitted): a "mini" feature (page, API, DB migration 0002).
- Team: technical-qa, website-qa, visual-reviewer, visual-critic, instagram-manager (drafts only).
- Approval rules in `.claude/settings.json`: deploys ask first; Instagram publish/API calls are denied.
- Instagram: @lemma_math_prep linked to the Lemma Publisher Meta app (Unified login, token checked 2026-11-26). Merged reels publish automatically; carousels need R2 hosting or a manual post.
- Lemma HQ redesigned 2026-11-26 as a robot workshop (one station per room; robots type when working, sleep when idle, wave a sign when they need you).
- Post-time emails (PR #6, merged and tested 2026-11-27): when a post is due, the owner gets the media, caption, pinned comment and sound by email (GitHub issue by default; Gmail with attachments if GMAIL_* secrets are set).
- Instagram schedule moved one day earlier (PR #8, 2026-11-27): launch Sun Nov 29 7:45 pm ET by hand; reels Tue Dec 1 4 pm and Sat Dec 5 8 pm; carousel Thu Dec 3 7:30 pm by hand.
- Hourly publisher trigger live 2026-11-27: Cloudflare Worker `lemma-publisher-trigger` (ops/publisher-trigger/) starts the Instagram publish workflow at :05 every hour with a GitHub token (Actions: write, this repo only), because GitHub's own schedule ran only every 7-10 hours.
- Design 2026-11-27: unslop polish deployed (sentence-case labels, no italic/700, headline without period). Five visual critics then walked the whole live site (6–7/10); fix list in reports/2026-11-27_visual-critics_summary.md, top 6 fixes (18adeaf) deployed 2026-11-27, version 0ca662d6. Batch 2 (1745dab) deployed 2026-11-27, version f13a8c04: AIME exam field flags 1000 instead of cutting it to 100, Next problem button, I-don't-know hover, button nowrap, theme focus ring, shuffle Submit no longer covers answers, /progress nav highlight, almonds typo (content/ is gitignored, so that fix is local only). Batch 3 (344e149) deployed 2026-11-27, version c69f52bc: Progress in the nav (720+ px) and footer, phone problem maps in 5x5 blocks, one status colour table (tried = dashed, no amber), exam bar pinned to the bottom with the footer hidden mid-exam, phone figures capped, results headline by outcome + Take another exam, Another practice mini. Type consistency (#16, ba27a97) deployed 2026-11-28, version c76e6eca: one lede/score/timer/card-title style, curly quotes (with a test), sup/sub in bank previews, SVG line icons for check, cross and arrows.
- Lead routine now runs Sun, Tue, Thu at 7 a.m. ET (was daily), to save usage.
- Instagram cadence changed to one post every day (owner, 2026-12-06): agent rules, plan.md and the Saturday Social routine now plan 7 posts a week. Dec 7-13 has nothing rendered yet (PR #10, cloud runs still blocked from the live site).
- Quant puzzles #2-#8 (2026-12-12, branch claude/instagram-quant-batch-2): new animated scenes beyond dice (ants on a triangle and a square, broken stick, coin flips until HH and HT) plus two dice puzzles, each in A (firm-logo opener) and B (cold open), queued one puzzle a day Dec 14-20 (A at 12 pm ET, 1 pm on Sat; B at 9 pm, 4 pm on Sun), around PR #23's AMC posts. Covers: ChatGPT object art with Claude's header and question on top (captions say "AI voiceover and visuals"). Merging the PR approves all 12 posts; the owner pins each answer comment.
- Quant puzzles #9-#15 (2026-12-12, branch claude/instagram-quant-batch-3): a second daily quant slot Dec 14-20 (A 9 am, B 6 pm ET; Sat A 8 am), taking the account to 5 posts a day on the owner's ask to maximize followers and impressions. New dice puzzles (even product, first die bigger, seven with no doubles, perfect-square product, all different) and coins (HTH, HHH), all with ChatGPT covers.
- 2026-12-12 (owner: post now, 5-10 a day minimum): posting started today. PR #27 moved the quant posts to Dec 12-18 (first one, puzzle #9A, went live 11:45 am ET). PR #28 adds 31 AMC challenge reels (CI renders each from the bank 3 hours ahead): 8 posts a day Dec 13-18, 7 today, 6 on Dec 19 and 5 on Dec 20 until new quant puzzles fill those days.
- 2026-12-12 (owner): quant puzzle reels ONLY. 156 unpublished AMC posts moved to social/shelved/amc/; fill-queue.mjs retired; more quant puzzles (#16-#23) being rendered.
- 2026-12-12: quant puzzles #16-#23 (A/B) rendered and queued: A today 2-11 pm ET, B Dec 13 7 am-4 pm ET (16 posts).
- 2026-12-12 evening (owner): 5 posts a day (9/12/3/6/9 ET), hard animated quant puzzles only. 18 easy-dice posts moved to social/shelved/easy/; the 17 kept posts respaced through Dec 16 noon. Waiting on the owner's reference image for the intro look.
- 2026-12-12 night (owner): new standard look: Computer Modern serif intro with ONE firm logo (Jane Street or HRT), pictogram-people scenes, Lemma Math end card with link, intro page as cover. New hard puzzle #24 (lost boarding pass, answer 1/2) in the people style; all 17 queued reels re-rendered in the new look; 5 a day through Dec 16 6 pm.
- 2026-12-13 (owner): 4 posts a day at 9 am, 1 pm, 5 pm, 9 pm ET (2 new puzzles a day, A and B), same standard look. The 19 queued posts respaced through Dec 17 5 pm.
- 2026-12-13 (daily quant run): new scenes queue (people) and pond (frog); puzzles #25 no change at the cinema (1/11) and #26 the last lily pad (all 11 pads 1/11) queued A/B Dec 17 9 pm, Dec 18 9 am/1 pm/5 pm ET; queue runs through Dec 18 5 pm.
- Research room daily scan 2026-12-13: no new reel views verifiable (no fetch access); 10 hard puzzle ideas with scripted answers in reports/2026-12-13_competitor-researcher_daily.md; social/insights.md rewritten.
