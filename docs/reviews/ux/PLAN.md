# UX round: plan and handover (2026-11-18)

The user asked: make the trainer work on any device; set up visual, technical and website agents plus a deep
research agent to find the optimal UI layout; and make sure everything works. They first asked for this to move to
the Claude CLI, then said to continue in the same session; the workflow and double refinement are unchanged.

## State at handover

- M1 committed on `m1-walking-skeleton` (`282edef`, `aa5b8f3`). Uncommitted: `.claude/agents/*.md` (the three
  reusable reviewer agents) and this folder.
- **Public link (Quick Tunnel):** `https://packet-copyright-remain-hear.trycloudflare.com`, served by
  `wrangler dev --port 4322 --ip 127.0.0.1 --tunnel` in a PowerShell window titled "Trainer public link (close to
  stop)". Checked: pages 200, grading works (o-0001 A wrong, B right), `/cdn-cgi/local/explorer/*` is 404 through
  the tunnel. The link changes every restart. It serves the `apps/web/dist` build from the committed code; rebuild
  and restart the window after UI changes. The user plans to publish properly later (Cloudflare deploy).
- The three audits were started and then stopped at handover (before writing reports) so two sessions don't run
  the same plan. Partial screenshots in `shots/visual/` can be overwritten.

## Remaining steps

1. **Audits (parallel, background).** Agent types `visual-reviewer`, `technical-qa`, `website-qa`
   (`.claude/agents/`). Ports 4610 / 4620 (+4621 without `TRAINER_RL_OFF`) / 4630 (+4631 LAN on 0.0.0.0).
   Reports: `docs/reviews/ux/{visual,technical,website}.md`. Website-qa also covers access modes: LAN over HTTP
   (192.168.134.109) vs the HTTPS tunnel (it must not open a tunnel itself).
2. **Deep research** (deep-research skill), title **"Optimal math trainer layouts"**, notes in
   `research_notes/Optimal math trainer layouts/`, report `reports/Optimal math trainer layouts.md`. Build on
   `reports/Competition math trainer research.md` and its notes (`ui_ux_references.md`). Four researchers:
   - problem-solving screens in existing platforms (AoPS Alcumus, Brilliant, Khan Academy, LIVE, amctrainer,
     Bluebook digital SAT, Desmos test mode, LeetCode split panes) per device class;
   - evidence on solving math on screens (line length, math typography, figure next to text / spatial
     contiguity, scratch work, timer visibility and test anxiety, feedback placement, paper vs digital testing);
   - responsive/adaptive patterns (Material 3 window size classes, Apple HIG, NN/g: thumb zones, bottom sheets vs
     side panels, sticky action bars, on-screen keyboard, tablet + stylus, foldables, container queries, PWA);
   - exam answer sheet, question navigation, review flags, results and progress pages, faceted bank filtering on
     mobile (Bluebook, TestNav, NN/g faceted search).
3. **Layout spec** `docs/design/layout-spec.md` from the research and audits: per device class, per page.
4. **Implement** (one writer per file set; web: `apps/web`, `e2e`).
5. **Review round A** (fresh visual/technical/website agents against the spec) → fixes.
6. **Review round B** (different reviewers, re-check A's fixes in the running site) → fixes.
7. **Final run**: vitest, tsc, biome, build + static scan, Playwright Chromium + WebKit, bench; rebuild and
   restart the public link; report. Commit only when the user asks.

Rules carried over: no sign-ins or account creation, the user's email stays private, stop every server you start
(`taskkill //PID <pid> //T //F`), one writer per file, commit only on request.
