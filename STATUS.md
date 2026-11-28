---
state: active
updated: 2026-11-28
waiting_on_me: "Post the launch reel from your phone Sun Nov 29 ~7:45 pm ET with the song; pin the answer comment after each challenge reel posts; post the Thu Dec 3 carousel by hand; add the bio link in the Instagram app"
next: "Deploy the type-consistency batch (ba27a97) once the owner says go; critics' fix list is then done"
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
- Design 2026-11-27: unslop polish deployed (sentence-case labels, no italic/700, headline without period). Five visual critics then walked the whole live site (6–7/10); fix list in reports/2026-11-27_visual-critics_summary.md, top 6 fixes (18adeaf) deployed 2026-11-27, version 0ca662d6. Batch 2 (1745dab) deployed 2026-11-27, version f13a8c04: AIME exam field flags 1000 instead of cutting it to 100, Next problem button, I-don't-know hover, button nowrap, theme focus ring, shuffle Submit no longer covers answers, /progress nav highlight, almonds typo (content/ is gitignored, so that fix is local only). Batch 3 (344e149) deployed 2026-11-27, version c69f52bc: Progress in the nav (720+ px) and footer, phone problem maps in 5x5 blocks, one status colour table (tried = dashed, no amber), exam bar pinned to the bottom with the footer hidden mid-exam, phone figures capped, results headline by outcome + Take another exam, Another practice mini. Type consistency (#16, ba27a97) committed 2026-11-28, not deployed yet: one lede/score/timer/card-title style, curly quotes (with a test), sup/sub in bank previews, SVG line icons for check, cross and arrows.
- Lead routine now runs Sun, Tue, Thu at 7 a.m. ET (was daily), to save usage.
