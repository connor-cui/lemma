---
name: project-week2-blocked-render
description: Week of 2026-12-07 was planned but not rendered because the cloud environment blocked lemma.math-prep.workers.dev
metadata:
  type: project
---

2026-11-28 weekly run: launch week (11-29 to 12-05) was already merged, so planned Dec 7 reel
amc10-2024b-1 (B), Dec 9 carousel amc10-2024b-7 (A), Dec 11 reel amc10-2022b-7 (B). Script entries
added to reel.mjs / render.mjs; copy drafted in social/drafts/ (hold, no media), PR claude/instagram-week-2026-12-07.

**Lesson:** the Default cloud environment has an empty host allowlist, so the site is unreachable
(curl: CONNECT 403) and rendering from the site fails. update_environment needs a person, so a
scheduled run cannot fix it. The owner must add lemma.math-prep.workers.dev to the environment allowlist.
Node fetch also needs NODE_USE_ENV_PROXY=1 and NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt. Statements
for the three problems were never seen, so check them before posting. Playwright chromium is at
/opt/pw-browsers/chromium (set LEMMA_BROWSER).

2026-12-05 re-run: site still blocked (CONNECT 403); content/ absent, so no problem text available offline. PR #10 left as plan-only; nothing rendered. Owner must allow lemma.math-prep.workers.dev, then re-run.
