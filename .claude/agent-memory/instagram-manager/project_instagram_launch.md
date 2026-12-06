---
name: project-instagram-launch
description: Lemma Instagram launch status (account not created as of 2026-11-25), every-other-day launch week incl. an owner-requested launch reel, and open owner decisions
metadata:
  type: project
---

**Cadence changed 2026-12-06 (owner): post once every day, 7 a week.** The every-other-day notes below are history.

As of 2026-11-25 the Lemma Instagram account does not exist yet. Launch week, re-timed on
2026-11-25 to every other day (owner: 3-4 posts a week): Mon 11-30 16:00 launch announcement reel
(`2026-11-30-announce-lemma`), Wed 12-02 16:00 reel amc10-2024a-1, Fri 12-04 19:30 carousel
amc10-2023b-8, Sun 12-06 20:00 reel amc10-2024a-5. All live on branch claude/instagram-launch-week,
PR #1. No insights exist yet, so there is no data on which post types or times perform best.

The launch reel is an owner-requested exception to [[feedback-content-format]] (no product
posts): real screen recordings of the live site + motion graphics, original ffmpeg beat. Its build
scripts live only in git-ignored `social/.tmp/announce/` (record.mjs, compose.mjs) in the main repo.

**Why:** the owner rejected v1 on 2026-11-25 but explicitly asked for one polished launch reel.

**How to apply:** don't make more product reels unless asked; keep the feed puzzle-first. Before
drafting, check the open decisions at the end of plan.md. On 2026-11-25 the live diagnostic could
not start (index `diagnostic.json` was `[]`); re-check before promoting the diagnostic. The owner
decided MAA permission isn't needed; don't raise it. Keep the credit line. "No account; answers stay
on this device" is safe to repeat. Other sessions edit app code at the same time, so only write
under social/ and keep scratch on D: (social/.tmp), never C:.
