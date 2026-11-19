# UX round, review A: fixes

These are the fixes for `round-A-visual.md` (VA), `round-A-technical.md` (TA) and `round-A-website.md` (WA), plus TEC-13. The coordinator's decisions on spec questions are now in `docs/design/layout-spec.md` (§1 token table, §2, §3, the new §6a, and §8).

File references give the place in the file, since line numbers move. Shots of the changed pages are in `docs/reviews/ux/shots/fix-A/` (390, 1024, 1280).

New tests:
- `e2e/round-a.spec.ts` (Chromium);
- new cases in `e2e/layout.spec.ts` (Chromium and WebKit);
- two CLS tests in `e2e/perf.spec.ts`;
- `packages/local/test/concurrent.test.ts`;
- `apps/web/test/round-b.test.ts` (SW).

`focus.spec.ts` now runs in WebKit as well (`playwright.config.ts` `CROSS_ENGINE`).

## Technical (TA) and TEC-13

| ID | Disposition | What changed | Test that proves it |
|---|---|---|---|
| TA-01 (Critical) | fixed | `packages/local/src/concurrent.ts` `clearSheetSlot`: in one transaction, a graded sheet in `sheet:<exam>` is first kept as `sheet:<exam>:<submitted_at>` (unless that copy exists), then the slot is set to null. A new queue op `clearSheet` (`lib/saver.ts`, `lib/local.ts` `clearSheet`). `AnswerSheet.tsx` `takeAgain()` uses it instead of `setting … null`, and now waits for the write before showing the fresh sheet, as it did before the queue. | `round-a.spec` "TA-01: Take this exam again in the copy tab keeps both graded sheets" (the reviewer's steps; both sheets remain, slot null). `concurrent.test.ts` "Take this exam again never deletes a graded sheet". |
| TA-02 | fixed | `mergeDraft`: on a different `started_at` the **newer** run owns `drafts[<exam>]`, and the older run is written beside it as `drafts[<exam>:<started_at>]` (`asideDraftId`). Nothing is overwritten. The result says `mineAside`. `AnswerSheet.tsx`: the "restarted" notice shows only in the tab whose run went aside, or on a message whose slot run is newer. New wording: "… Your answers here are kept as a separate copy on this device; reload this page to continue the other sheet." The tab that restarted is told nothing false. | `round-a.spec` "TA-02 …": A answers 1–4; B clears, restarts and answers 10–12; A gets the notice and answers 5. The slot holds B's run (C, C, C), the aside holds A's five rows, B has no notice, a fresh tab shows 3/25. Unit: `concurrent.test.ts` "two runs of one exam (TA-02)". |
| TA-03 | fixed | `lib/saver.ts` rewritten. `classify()` sorts errors into three kinds. A zod, `DataError`, `DataCloneError` or `ConstraintError` failure is refused data. `QuotaExceededError` is out of space. Anything else is retried with backoff, at most 5 times. Refused and out-of-space writes go to a quarantine list (kept in the stash), so the queue moves on. New notice texts, `refused` and `quota` (`components/SaveNotice.tsx`). `offline` is used only when `navigator.onLine === false`. | `round-a.spec` "TA-03 …": a stash with a draft the schema refuses (`active_ms: 1.5`). The later rows B and C reach IndexedDB, the notice is `refused`, not "offline", and after a reload the sheet resumes at 2/25. |
| TA-04 | fixed | `AnswerBox.tsx` focus effect: the request is retried on following frames, up to 30, until the target exists, is enabled and holds focus. A newer request cancels an older one (`focusToken`). | `layout.spec` "focus after Submit, H and Show our solution lands on the next thing (TA-04)" at 390×844, **in Chromium and WebKit**. `focus.spec.ts` now also runs in WebKit. |
| TA-05 | fixed | The same retry: a request made while Submit is still `disabled={busy}` lands once it is enabled. Two immediate `expect(await focused(page))` checks in `focus.spec.ts` are now `expect.poll(() => focused(page))`. They still require focus on an input, but no longer race the frame on which it lands. | `focus.spec.ts` with `--repeat-each=10`: Chromium + WebKit, see the results below. |
| TA-06 | fixed | `islands/AnswerInput.tsx`: no `maxLength` and no silent `slice`. More than 3 digits, or a minus sign, keeps the typed text and shows "Enter a whole number from 0 to 999." beside the row (`aria-invalid`, `aria-describedby`); the row counts as blank until fixed. Other characters are still stripped, and full-width digits still work. | `round-a.spec` "TA-06 …" (1000 and -7 show the error; 100 clears it; the count goes 0 → 1). |
| TA-07 | fixed | An import failure while online is `load`: "this page couldn't load the part that saves your answers … reload". It no longer says "a new version is out". `blocked` now says the answers are kept only in this tab. | `saving.spec` TEC-02 test, updated to `data-problem="load"` (TA-07 changed the cause name). |
| TA-08 | fixed (coordinator decision) | `interactive-widget=resizes-content` removed from the viewport meta (`layouts/Base.astro`). The spec is updated. | Viewport meta in the build; the WebKit runs log no viewport error. VA-10 goes away with it, since the keyboard no longer resizes the layout viewport. |
| TA-09 | fixed | After a `sheet` message, the running tab marks every row dirty and writes its draft again. The grading tab sends the message only after its `deleteDraft`, so the rewrite isn't deleted. New text: "… Your answers here are still saved: submit to keep this sheet as a separate copy, or reload to see those results." | `round-a.spec` "TA-09 …" (after A grades, B's next answer is stored with A and B's rows). |
| TA-10 | fixed | `resumeStashed()` puts stashed jobs **ahead** of anything queued (after the running job, if one is running). | Code-level fix; the TA-02 and TA-03 runs cover replay-after-reload. No ordering test of its own. |
| TEC-13 | fixed (coordinator decision) | `concurrent.ts` `compareCards` and `putCardMerged`. The slot keeps the further-along card: a later `epoch` (start over) wins, then resolved beats retry beats unanswered, then more tries, then more hints. `AnswerBox.tsx` changes: <br>• the card is saved through a `card` op; <br>• `refreshCard()` re-reads it on `visibilitychange`, on `focus`, on a `card` BroadcastChannel message, and **before every grade**; <br>• a further-along card is adopted (`applySaved`); <br>• when the re-read before grading finds one, it is shown instead of grading, with "This problem was answered in another tab …"; <br>• *Try this problem again from the start* bumps the epoch. | `round-a.spec` "TEC-13: a stale tab cannot turn a resolved practice card back" (the BroadcastChannel path). `round-a.spec` "TEC-13: grading in a stale tab first re-reads the card" (a card written behind the page's back; no `/api/grade` request; the result is "Correct"). `concurrent.test.ts` "practice cards from two tabs". |

## Visual (VA)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| VA-01 | fixed | The bar is one row in every state. While retrying the status line is hidden, and the result line says "One try left."; the full sentence is a note below the bar (`.retry-note` in `.answer-secondary`). Below 1024 px the result line is 15 px, `nowrap` with an ellipsis (`components.css`, phone block). | `layout.spec` "the action bar is one 56 px row in every state …": unanswered, selected, miss, retry and resolved, each ≤ 56 px, in Chromium and WebKit. |
| VA-02 | fixed | The *Try again* / *Submit* buttons have distinct `key`s, and `onTryAgain` calls `preventDefault()`. A field error is shown **inside** the bar in place of the selection text, so it is never under the bar (`AnswerBox.tsx`). | The same test: no `.field-error` after *Try again*, and focus on the first choice. |
| VA-03 | fixed | Statement figures put *Enlarge* and the *Description* toggle on one row: `.plate-figure` is a grid, and an open description spans the full width. From 1024 px the cap is height-aware: `--fig-max-h: max(12rem, min(100dvh − 26rem, 26rem))` (`tokens.css`). `plate.spec` reads the cap from the page, so the width rule follows it. | `layout.spec` `/p` at 1024×768, **1280×800** and 1440×900: the statement's last child is on screen, besides the figure, the first choice and Submit (o-0001, o-0004). `plate.spec` passes. |
| VA-04 | fixed (coordinator decision) | Exam aside `minmax(14rem, 1fr)` with a 24 px gap (`components.css` `.exam-layout`), so the sheet is 712 px wide and two columns at 1024×768. | `layout.spec` "AMC sheet at **1024×768**: all 25 rows are on screen at once, in two columns", alongside 768×1024 and 1280×800. |
| VA-05 | fixed (coordinator decision) | Once the card is resolved (`.answer-form.is-resolved`), at desktop the panel's wrappers become `display: contents` inside the problem grid. <br>• The statement is on the left. <br>• The choices with their marks, the result and the actions are on the right. <br>• Hints and the solution span both columns below. <br>• The aside is no longer sticky or a scroll box. | `layout.spec` "resolved at 1280: … the solution reads at full width (VA-05)": the solution is wider than the main column, the aside is `contents`, and there is no inner scroller. |
| VA-06 | fixed (coordinator decision) | With figure choices, the choice grid goes in the main column under the statement, 3 + 2. The right column (`minmax(16rem, 20rem)`) keeps only the result and the actions. Figures measure 164 px at 1024 and about 170 px at 1280. A choice figure's visible link is "Enlarge"; the rest of the name ("the figure for choice A") is visually hidden. The phone layout is unchanged, so `PHONE_CHOICE_COLUMN_PX = 158` still holds (`plate.spec` 375 px passes). | `layout.spec` "/p/o-0005 at 1024×768 / 1280×800: figure choices sit under the statement at 160 px or more" (Chromium and WebKit). `plate.spec` (width rule, both widths). |
| VA-07 | fixed | `.choice input` now covers the whole tile (`inset: 0`), so the focused radio's box is the tile's. | Covered by `plate.spec` (choice column) and `layout.spec`. There is no dedicated scroll test. |
| VA-08 | fixed | In a set that contains a fraction, every choice is at least 56 px with 6 px of vertical padding (`.choices:has(.mfrac) .choice`). | Shots in `fix-A/`; no automated test. |
| VA-09 | fixed | `.problem-aside .answer-bar { margin-top: 12px }` at desktop. | Shots. |
| VA-10 | fixed by TA-08 | Without `interactive-widget`, Android Chrome no longer shrinks the layout viewport for the keyboard, so the 480 px height rule can't flip a tablet to one pane while typing. The height term stays for phones in landscape. | Per the spec's rule. On-device check still advised. |
| VA-11 | fixed | Desktop rows use `9.5rem minmax(8rem, 1fr) 14rem 6.5rem`. D and its equivalent stay on one line; "Rough guess" is visually hidden on desktop rows but still read by screen readers. | Shots (`problems_1024_light.png`); WA-04 test below. |
| VA-12 | fixed | In dark mode, the filled `ramp-0` and `ramp-1` segments of the badge and the histogram get an `--ink-2` border (9.2:1 on the dark paper), so a filled low segment differs from an empty one. `contrast.test.ts` was not extended. | Shots. |
| VA-13 | fixed | While the tablet side sheet is open, the list moves left of it (`padding-right: 360px`) and shows ID and difficulty only. | `round-a.spec` "VA-13: the tablet filter sheet leaves the ID and difficulty columns visible". |
| VA-14 | fixed | Results at ≥ 1024 px: `grid-template-columns: minmax(0, 1fr) var(--col-chart-phone)`. | `round-a.spec` "VA-14: graded at 1024 px, the pacing chart gets its full 343 px". |
| VA-15 | fixed | No separator glyphs: the options are spaced with `column-gap` (`components.css` `.rs-options`). | Shots. |
| VA-16 | fixed | `.link-btn { gap: 0.25em }`. | Shots. |
| VA-17 | fixed | The phone bar is full-bleed. Its paper and its 1 px rule are drawn as `box-shadow`s out to the viewport edges, clipped to the bar's height (ink overflow only, so no sideways scroll). | `layout.spec` "no horizontal scroll from 320 to 1920 px" passes; shots. |
| VA-18 | fixed | At `max-height: 479px` the top bar is static, and the sheet header sticks at the top. | `round-a.spec` "WA-05 …" (844×390: top bar static, action bar sticky). |
| VA-19 | partly | The keys line is shortened to "Keys here: A–E choose · Enter submit · H hint", so there is no orphan. Statement figures stay left-aligned. They line up with the statement text, and centring would add an offset that `plate.spec`'s column rule and C19 don't model. It is Polish, so I left it. | Shots. |

## Website (WA)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| WA-01 | fixed | `@media (forced-colors: active)` (`components.css`): <br>• a chosen choice gets a 3 px `Highlight` outline, and its letter is filled with `Highlight` / `HighlightText` (`forced-color-adjust: none`); <br>• chosen sheet bubbles are filled the same way; the chosen blank gets a `Highlight` border; <br>• `.topnav a` border is `Canvas`, and the current page's is `Highlight`; <br>• the pressed histogram bar is `Highlight`. | `round-a.spec` "forced colours (WA-01)" (Chromium `emulateMedia({ forcedColors: 'active' })`): a chosen bubble and choice letter differ from unchosen ones, and the current nav link differs from the others. |
| WA-02 | fixed | <br>• **Bank:** one header and one list from the first paint. While the index loads, the list holds `min(expected, 50)` placeholder rows with the real rows' heights (72 / 56 / 52 px). `expected` is the bank's size, passed from `pages/problems/index.astro`. The swap moves nothing. <br>• **Settings:** the "Checking storage…" placeholder has the loaded block's shape (headline, two lines, disabled buttons). | `perf.spec` "no layout shift while /problems fills in": 412 px throttled (150 ms, 1.6 Mbit/s, 4× CPU) and 1366×768. The same pair for `/settings`. All CLS ≤ 0.1. Before: 0.61 throttled. |
| WA-03 | fixed | `components/DifficultyCurve.astro`: the table is in `<div class="table-scroll" role="region" tabindex="0" aria-label="Curve as a table, scrollable">` with `overflow-x: auto` and `position: relative`. The `position` keeps the visually hidden link text from widening the page from outside the scroll box, which was the real cause. | `round-a.spec` "WA-03 …" (`/` and `/about/difficulty` at 320 px with the table open: no page scroll, the region is visible). |
| WA-04 | fixed | Phone bank rows are now a flex row with a forced break. Line 2 keeps the difficulty whole (badge, D, equivalent with its number), and the topics take what is left, ending in an ellipsis. | `round-a.spec` "WA-04: at 320 / 412 px a bank row keeps the whole equivalent". `layout.spec` rows are all 72 px. |
| WA-05 | fixed | See VA-18. | `round-a.spec` "WA-05 …". |
| WA-06 | fixed | The bank uses `(min-width: 1024px) and (min-height: 480px)` for the rail, like `/p` and the exam page. | `layout.spec` no-horizontal-scroll; shots. |
| WA-07 | fixed | `islands/StorageStatus.tsx`: over `http://` only the headline says it. The persistence line and the *Ask the browser to keep my data* button are not rendered. The usage line says "storage size isn't available over http://". *Download a backup* stays. | Not automatable here: loopback is a secure context. Needs the LAN check from website.md §6. |
| WA-08 | fixed (coordinator decision) | `lib/sw-source.ts`: activate keeps the current cache and the previous release's cache. The previous one is named in a small `trainer-sw-meta` cache. Activate deletes the rest. At most two release caches are on disk, about 0.4 MB each today; this bound is in the file header and in spec §6a. | `round-b.test.ts` "activate keeps the previous release one more time, and no older one (WA-08)" (r1 → r2 → r3 leaves r2 and r3, and the old tab's chunk is found). The updated "activate deletes every cache …" case expects the meta cache. |
| WA-09 | fixed | On phones and coarse pointers, `.wordmark` and `.table-link` are at least 44 × 44, and breadcrumb links are at least 44 px wide. | `round-a.spec` "WA-09: the wordmark is a 44 px target on a phone". `layout.spec` touch targets. |
| WA-10 | partly | The 404 page has its own description, and `og:image` (the 512 px icon) is emitted once `site` is real. `robots.txt` stays "allow all": the spec says so, and the coordinator didn't change it. I didn't add `Disallow: /` for tunnel hosts. | Build output. |

## Spec changes (`docs/design/layout-spec.md`)

- **§1:** height-aware `--fig-max-h` at ≥ 1024 px.
- **§2:**
  - no `interactive-widget`;
  - the bar is one row;
  - figure choices go in the main column;
  - resolved problems span both columns;
  - Enlarge and Description share one row.
- **§3:** exam aside `minmax(14rem, 1fr)` with a 24 px gap; results aside 343 px.
- **New §6a:** the SW keeps the previous release; practice cards in two tabs; take-again and two-run rules.
- **§8:** the sheet is checked at 1024×768 too, and the statement's last line is on screen at 1024×768 and 1280×800.

## Final results (2026-11-18, the last code change was before these runs)

| Check | Result |
|---|---|
| `npx vitest run` | 33 files, **602 / 602 pass** (596 before round A; +5 `concurrent.test.ts`, +1 SW test) |
| `npx tsx tools/scripts/typecheck.ts` | all projects ok |
| `npx biome check .` | 371 files, no errors |
| `npx tsx tools/import/src/build.ts` | content:build OK, checks 82 pass / 6 warn / 0 fail |
| `npx tsx tools/import/src/check-bad.ts` | 44 bad fixtures, 0 problems |
| `astro build` + `check-dist.ts` | build OK, sw.js precaches 35 assets; AT-M1-03 static scan: 152 files, no answers, key lists, solutions or source maps |
| `npx playwright test --project=chromium` (port 4410) | **161 passed, 1 failed**. The failure was `round-b.spec.ts:93` (SW takedown), which expected a single cache; the WA-08 meta cache is now there by decision. I updated the test to expect the release cache plus `trainer-sw-meta`, and it passes on rerun (1/1). I did not rerun the whole Chromium suite after that one-line test change. |
| `npx playwright test --project=webkit` | **44 / 44 pass** (determinism, grading, smoke, layout and now focus) |
| `focus.spec.ts --repeat-each=10`, Chromium + WebKit | **179 passed, 1 failed** (see below) |

### Still flaky (for round B)

- **`focus.spec.ts:87` "/p: a reload after one miss resumes 'Not quite' with no fresh try (GRD-A-12)", Chromium only: 1 failure in 10** (0 in 10 in WebKit).
  - *Try again* was "not found" for 10 s after the wrong Submit, so the card never reached `retry_offered`.
  - That run took 2.4 h of wall time for 180 tests (about 4 min normally), so the machine was probably suspended or starved during it. That may be the whole cause.
  - Best code-side guess: the new `await refreshCard()` before grading, or the `focus` / `visibilitychange` re-read, adopts the card that was just saved while the grade is in flight. A card from the *same* tab is never "further along" than its own state, so this shouldn't happen, but the timing is new in round A.
  - The other flaky cases from the first 10× run (`focus.spec:36` in both engines, `focus.spec:212` in WebKit) did not recur after the `expect.poll` change and the `takeAgain` wait.

### Servers and browsers

My servers were Playwright's own on 4410 (it stops when each run ends) and a screenshot server on 4450 (it exited by itself during a rebuild). Neither is listening. I launched no other browsers, and 4321, 4322 and 4610–4631 were not touched.
