# M1 report: walking skeleton

Date: 2026-11-18. Branch `m1-walking-skeleton`, nothing committed yet.

M1 is built and has been through both independent review rounds the blueprint requires (§15.2). Every Critical and Major finding from both rounds is fixed and covered by a test. The final integrated run passes everything that can run on this machine. Three checks need CI or real hardware: Firefox, Lighthouse and the Asymptote container. They are listed under "Not verified here".

## Final integrated run

| Check | Result |
|---|---|
| Unit tests (Vitest, all packages and tools) | 584 / 584 pass, 32 files |
| Type check (`tsc -p`, every project) | 13 / 13 clean |
| Lint and format (Biome) | clean, 360 files |
| `content:build` | OK: 5 originals and 2 exams published |
| `check:content` (good fixtures) | 82 pass, 6 acknowledged warnings, 0 fail |
| `check:fixtures-bad` | 44 bad fixtures, each fails its own check only |
| Site build + AT-M1-03 static scan | OK: 134 static files; no answers, key lists, solutions or source maps in `dist/` |
| Browser tests (Playwright) | 113 / 113 pass, Chromium and WebKit |
| CPU benchmark (AT-M1-14) | `/api/grade` p99 0.53 ms (target < 2); full-path stub p99 1.8 ms (target < 5) |

## Acceptance tests (§18.3)

| AT | Status | Where it's checked |
|---|---|---|
| 01 Bad fixtures | pass | `check:fixtures-bad` (44) |
| 02 Good fixtures | pass | `check:content` |
| 03 Static scan | pass | build-time scan + `e2e/static-scan.spec.ts` |
| 04 Grading with retry | pass | `e2e/grading.spec.ts`, `focus.spec.ts` |
| 05 Answer sheet | pass | `e2e/answer-sheet.spec.ts` |
| 06 Rework and reveal | pass | `e2e/answer-sheet.spec.ts` (one rework per row since round B) |
| 07 Accessibility | pass | `e2e/a11y.spec.ts`: axe, all templates, light and dark |
| 08 CSP | pass | CSP listener in every E2E; KaTeX pixel diff vs no-CSP |
| 09 Contrast tokens | pass | `apps/web/test` contrast unit test |
| 10 Responsive | pass | `e2e/responsive.spec.ts`, `targets.spec.ts` |
| 11 Bank filter | pass | `e2e/bank.spec.ts` |
| 12 Attempt record | pass | `packages/core` unit tables |
| 13 Determinism | pass in Chromium and WebKit (digest 347498350) | `e2e/determinism.spec.ts`; **Firefox runs in CI only** |
| 14 CPU | pass | `tools/bench/src/worker.ts` |
| 15 Performance | pass by in-browser measurement | `e2e/perf.spec.ts` asserts LCP ≤ 2.5 s, CLS ≤ 0.1 and ≤ 35 KB gzipped JS under mobile throttling, and passed in the final run. **Lighthouse itself runs in CI only** |
| 16 `surfaceFor` | pass | `packages/core` unit table |
| 17 Splits and pacing | pass | `e2e/answer-sheet.spec.ts` with Playwright's clock |
| 18 Diagram plate | pass | `e2e/plate.spec.ts`: C20 on every plate and zoom plate, widths, zoom enlarges |
| 19 Persistence | pass | `e2e/persistence.spec.ts` |
| 20 Backup and transfer | pass | `packages/local` tests (transfer code ≈ 23 KB for 600 problems) + `e2e/round-b.spec.ts` round trip |
| 21 Links | pass | content unit tests + C18 bad fixture |
| 22 Quick log | pass at unit level | `packages/core`. The quick-log UI is deferred to M2 (recorded) |
| 23 Outbound isolation | pass | every E2E fails on any other host |
| 24 Viewer spike | report delivered | `spike/pdf-viewer/report.md`, synthetic PDFs. **Real booklets pending** (see below) |

## Double refinement (§15.2)

| Round | Areas | Findings | Critical | Major | Outcome |
|---|---|---|---|---|---|
| A | rendering, diagram fidelity, UI, grading/security | 75 | 1 | 21 | all Critical/Major fixed; `docs/reviews/*-A.md`, `fixes-A-*.md` |
| B | same four, different reviewers, round-B focus | 61 | 1 | 13 | all Critical/Major fixed; `docs/reviews/*-B.md`, `fixes-B-*.md` |

Round B also re-checked round A's Critical and Major fixes against the running site instead of trusting the dispositions. Two of them were incomplete (zoom on phones, and the rounding fix not reaching the bank); both were fixed in round B. The cross-package rules each round agreed on are in `docs/m1/CONTRACTS.md`.

The most important things the reviews caught:
- **Rendering:** invisible bidi characters could reverse digits on screen; the answer-giveaway check could be dodged with an equivalent TeX spelling or by colouring the right choice; a TeX `%` comment could leak into the page source; the renderer-upgrade check had no baseline.
- **Diagrams:** figures never scaled up; the label-size check missed common SVG constructs; the dark-plate check never ran; choice diagrams were published but not shown; one o-0004 label sat in the wrong sub-angle (redrawn).
- **UI:** one tap could wipe an in-progress exam; focus was lost after most actions; fractions in answer choices read badly to screen readers; the iOS install card promised a transfer feature that didn't exist yet (it's now built: Settings → "Move your progress").
- **Data:** difficulty was rounded twice, so the number and its "about AMC 10 #n" disagreed; importing a transfer code could overwrite newer progress, and later (in the other direction) replace a graded sheet; the service worker kept serving a withdrawn page offline; a hint was forgotten on reload, so the next answer counted as clean.

## Decisions made during M1 (recorded in `docs/m1/deviations-coordinator.md`)

- In *Take as exam*, answers entered after time is up don't count toward the official score, as in the real contest. They're graded and shown, with the score they would have given.
- Technique tags stay hidden until a problem is resolved. §8.6 (tags are a hint) wins over §9.3.
- The C19 label-size formula in blueprint §6.5 converted units twice. The corrected formula, which also accounts for the plate's padding and the 2× upscale cap, is in CONTRACTS.
- Fonts (IBM Plex, Source Serif 4) are self-hosted from npm, never fetched from a font CDN. The typography bake-off (`docs/design/bakeoff/`) confirmed the blueprint's choices.

## What needs you

1. **Real answer keys.** The two fixture exams (`amc10-2023a`, `aime-2024i`) use placeholder keys, and the site shows a banner saying so. Real keys must be entered twice per §5.6 before anything goes public. D12 (which exams to start with) is still open; M1 assumed those two.
2. **The viewer spike on real booklets.** AT-M1-24's report covers synthetic PDFs. Running it on your own booklet PDFs needs you to provide them; they stay on your machine.
3. **The MAA request** (`docs/rights/maa_request_draft.md`) is ready for you to edit and send once there is a preview deployment to link to. Ask counsel first (D3).
4. **Deployment and accounts.** Nothing has been deployed and no accounts were created. `wrangler.jsonc` has placeholder IDs for D1 and the rate limiter, which get filled in when you create them on your Cloudflare account.
5. **Commit.** Nothing is committed; say the word and I'll commit M1 on `m1-walking-skeleton`.

## Not verified here (needs CI or real hardware)

- **Firefox:** Playwright's Firefox won't launch in this sandbox ("spawn UNKNOWN"). It's configured and runs in CI.
- **Lighthouse CI:** chrome-launcher can't spawn Chrome here. The dependency bug that broke LCP is fixed (tslib), and CI on Linux runs `pnpm lhci`.
- **Asymptote sandbox:** neither Asymptote nor Docker is installed here. The sandbox logic is unit-tested with mocks; the container job is in `.github/workflows/ci.yml` but has never run.
- **Real devices:** VoiceOver and TalkBack reading of math and radios, Safari's 7-day storage eviction and Home Screen storage, `persist()` and Wake Lock, the numeric keypad with the sticky header, pinch-zoom in the zoom view, Android's install prompt (§15.3, before Alpha A).

## Known deferrals (each with its reason in the deviations and fixes files)

Quick-log UI; the PDF split view; the per-problem status column on exam pages; bank search; the "Today" landing for returning visitors; the theme switch; checking a review decision's `checks_hash` in the gate; the multi-contest position line (needs M2 tables); a visible "Saved on this device" cue or `pagehide` flush for the rare attempt lost when leaving within milliseconds of answering; the rate-limit budget for a whole school behind one IP.
