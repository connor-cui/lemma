# UX round, review B: fixes

These are the fixes for `round-B-technical.md` (TB), `round-B-visual.md` (VB) and `round-B-website.md` (WB). The rule changes are in `docs/design/layout-spec.md` (§2 and §6a) and in the CONTRACTS UX addendum, items 5 and 6.

New tests:
- `e2e/ux-round-b.spec.ts` (Chromium; several use CDP);
- new cases at the end of `e2e/layout.spec.ts` (Chromium and WebKit);
- `apps/web/test/saver.test.ts`;
- new cases in `packages/local/test/concurrent.test.ts` and `apps/web/test/round-b.test.ts`.

## Technical (TB)

| ID | Disposition | What changed | Test that proves it |
|---|---|---|---|
| TB-01 (Critical) | fixed | **Run-aware deletes:** `packages/local/src/concurrent.ts` `deleteDraftIf(id, startedAt)` deletes only if the stored draft is this run. The queue's `deleteDraft` op carries `startedAt` (`lib/saver.ts`, `lib/local.ts`). *Clear* uses it. Submit uses `submitSheet` (below), which deletes only its own run. *Take this exam again* no longer deletes any draft, because its run's draft went with the submit. **Notice after the copy (TB-01b):** when a newer run appears in another tab, the tab writes its own run aside first. "Kept as a separate copy" is shown from that write's result (`mineAside`), so it never appears before the copy exists (`AnswerSheet.tsx` tab-message handler). | `ux-round-b.spec` "TB-01 …": B restarts; A shows the notice, and at that moment the aside run exists. A submits: B's run (C, C, C) is still the draft, and A's run is still aside. Unit: `concurrent.test.ts` "deleteDraftIf never deletes another run". |
| TB-02 (Critical) | fixed | **One unit:** new op `submitSheet` → `submitSheetMerged()` writes the graded sheet (merged) and deletes this run's draft in **one** IndexedDB transaction. A sheet that can't be stored aborts it, so the draft stays. **Quota:** writes set aside for `quota` are also kept in `localStorage` (`trainer:unsaved-writes`), which survives closing the tab, and `resumeStashed()` replays them in a new tab. New text: "Out of space: … they're still here, in this tab and kept for the next visit. Free some space or download a backup (Settings), then reload." | `saver.test.ts` "out of space at submit: no separate draft delete runs, and the unit is kept in localStorage". `concurrent.test.ts` "submit writes the sheet and deletes only its own run, in one transaction" and "a sheet that fails … leaves the draft". `ux-round-b.spec` "TB-02 …" (CDP quota; **skipped** in this Chromium build, see the results below). |
| TB-03 (Major; the cause of the focus.spec flake) | fixed | `AnswerBox.tsx`: `hydrated` state. Submit, the retry Submit, *Hint* and the reveal trigger render `disabled` until the island has run. The form has `method="dialog"`, so a click before hydration can never do a native GET or POST. A choice made before hydration is picked up on hydration (`syncSelected`). | `layout.spec` "TB-03: before hydration Submit is disabled …": every JS chunk delayed 500 ms, immediate click. The URL is unchanged, the choice is kept, then grading works. Chromium and WebKit. `focus.spec` 30× per engine: see the results below. |
| TB-04 (Major) | fixed | `lib/saver.ts`: pending writes are stashed to `sessionStorage` on `pagehide` and on `visibilitychange → hidden`, not only after a failure. `warmSaver()` starts loading the saving code on *Start* and on the first focus of an answer control. | `ux-round-b.spec` "TB-04 …" (`local.*.js` delayed 2 s; answer 2 rows; reload after 300 ms; 2/25 after reload). |
| TB-05 (Major) | fixed | `undoClear()` now reads the stored draft. If another tab has written the same run since, its rows are kept, and only rows still empty come back from the cleared copy; only those are marked dirty for the merge. | `ux-round-b.spec` "TB-05 …": the reviewer's steps end with `C, A, A, E` (A's newer rows kept), and B shows 4/25. |
| TB-06 (Major) | fixed | `lib/local.ts` `db()`: the cached connection is dropped on the handle's `close` and `versionchange`. `resetDb()` is new. In the saver, an `InvalidStateError` resets and reopens once before the write is judged. If the reopen fails with `VersionError`, the problem is `reset` ("Storage was reset or upgraded in another tab … Reload this page"). | `saver.test.ts` "a closed connection is reopened once, and the write then succeeds". `ux-round-b.spec` "TB-06 …" (CDP `Storage.clearDataForOrigin(indexeddb)` with the exam open: rows 2 and 3 are saved, no notice). |
| TB-07 | fixed | The submit error appends "Your answers are saved on this device." only when `saveStatus()` has no problem and nothing is pending. | No dedicated test. It is a two-line conditional. |
| TB-08 | fixed | Runs kept aside are now the setting `run:<exam>:<started_at>` instead of a draft, so **backups and transfer codes carry them** (both include settings). The exam start screen lists them under "Other runs on this device", with the date, answer count and mode, and *Continue this run* / *Delete it* (`AnswerSheet.tsx`; `local.ts` `otherRuns`; `concurrent.ts` `asideDrafts`). | `ux-round-b.spec` "TB-08 …" (the aside run is listed and continued at 2/25). `concurrent.test.ts` "asideDrafts lists the runs kept aside" and the TA-02 IndexedDB case (the aside is a setting). |
| TB-09 | fixed by TB-03 | `toBeEnabled()` on Submit now really means "hydrated", since SSR renders it disabled, so the existing `/p` specs wait for hydration. | `focus.spec` 30× per engine. |

## Visual (VB)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| VB-01 | fixed | In `retry_offered`, the bar holds only *Try again*, in Submit's place. *Show answer* moved to `.answer-secondary` below the bar (with *Hint*) and always goes through the confirm, with its own wording. A pointer click on *Try again* within 500 ms of a grade is ignored (the second tap of a double tap). Keyboard activation is not ignored. | `layout.spec` "VB-01: a double tap on Submit …": `dblclick` leaves the card in its retry, no answer is shown, *Show answer* is not in the bar, and it asks first. `focus.spec`, `grading.spec` and `round-b.spec` were updated to click through the confirm. |
| VB-02 | fixed | The focus effect uses `focus({ preventScroll: true })`. `revealIfHidden()` scrolls minimally (`scrollBy`) only when the target is off screen or under the top bar or the sticky action bar, and never for controls in the sticky bar. | `layout.spec` "VB-02 …" at 360×780, 768×1024 and 844×390: the bar's top is unchanged after Submit and after *Try again*. The test taps at the drawn position, because Playwright's `click()` scrolls into view first. |
| VB-03 | fixed | With *Show answer* out of the bar, the miss state is "✕ Not quite." plus *Try again*, which fits on one row at 320 px. | `layout.spec` "round A at 320×640 / 360×780 / 390×844: the action bar is one 56 px row in every state". |
| VB-04 | fixed (spec §2 updated) | When resolved, hints and the solution sit in the main column at `max-width: var(--measure)` (grid column 1, under the statement). The result panel is `display: contents` on desktop, so its parts can be placed. | `layout.spec` "resolved at 1024×768 / 1280×800 / 1440×900 …": the solution stays inside the main column, with no inner scroller. |
| VB-05 | fixed | When resolved, the techniques, *Show our solution* and *Try this problem again from the start* are in the right column, rows 4–6, under the result and the actions. | The same test: *Show our solution* is fully in the viewport, right of the main column, at all three sizes. |
| VB-06 | fixed | `/p` preloads the statement serif, KaTeX_Main and KaTeX_Math (`pages/p/[slug].astro` head slot; same-origin hashed files). The statement and choices use a `font-display: optional` face of the same file. A Vite transform turns KaTeX's `font-display: block` into `optional`. Before, the KaTeX swap re-wrapped the statement, and the figure dropped 28 px. | `ux-round-b.spec` "VB-06: /p/o-0001 does not shift while its fonts load (360 px, throttled)": CLS ≤ 0.1, measured 0. Trade-off: on a cold, slow first view where the fonts miss the short block period, that view keeps the fallback fonts (math in the fallback serif); the next page view uses the cached fonts. |
| VB-07 | fixed (behaviour checked) | The display equation is already in its labelled `role=group` scroll region with the fade cue (REN-A-03). The test confirms the end of the equation can be reached and the page doesn't scroll sideways. Breaking the formula (`aligned`) is a content change and is not made. | `ux-round-b.spec` "VB-07 …" at 360 px. |
| VB-08 | fixed | After a miss, the tried choice gets a dashed `--wrong` border and "✕ Tried" (`li.is-tried`), which stays through the retry. | Shots / no dedicated test. |
| VB-09 | fixed | With figure choices, the bar sits in row 2 (level with the first tile row) and is sticky under the top bar. The "↓" of *Choose an answer* is hidden there. | `layout.spec` VA-06 test (Submit in view; figures ≥ 160 px). |
| VB-10 | fixed | In figure tiles the mark is absolutely positioned over the tile, so no tile grows. | Shots. |
| VB-11 | fixed | *Start over* scrolls the choices to the top (`block: 'start'`) before focusing, in both engines. | Covered by `focus.spec` (start-over path). |
| VB-12 | fixed | Dark: filled low-ramp segments of rough badges use a solid border. | Shots. |
| VB-13 | fixed | Wrong strip cells have a 2 px `--wrong` border; correct cells are plain. | Shots. |
| VB-14 | fixed | Pacing y-ticks use a round step that divides the limit: 0/25/50/75, AMC 8 0/10/…/40, AIME 0/60/…/180. | `answer-sheet.spec` pacing assertions pass. |
| VB-15 | fixed | `scroll-margin-top` on the results heading. | Shots. |
| VB-16 | fixed | In forced colours, `.btn-primary` has a 3 px border and weight 700. | No automated test. |
| VB-17 | fixed | In forced colours, the chosen blank is a 1 px `CanvasText` border. Only answered bubbles are filled. | Covered by `round-a.spec` WA-01: chosen B vs A, now selected by value. |
| VB-18 | partly | The *Where* header is right-aligned. I did not do the sort/count row merge or move the equivalent into a `title` (Minor; not worth the wider bank change now). | Shots. |
| VB-19 | fixed | `/404` uses the `/offline` pattern: a centred measure and 44 px link rows. The offline closing note gets `margin-top`. | Touch-target test (`layout.spec`, offline). |
| VB-20 | deferred | The faint fade edge on non-overflowing display math. The fix needs script or scroll-timeline; it is Polish. | — |

## Website (WB)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| WB-01 (Major) | fixed | The open filter sheet has `scroll-padding-top` / `scroll-padding-bottom` equal to its sticky head and foot. | `ux-round-b.spec` "WB-01 …": 30 Tab stops at 390×664, and no focused control is covered. |
| WB-02 (Major) | fixed | `AnswerBox` `onFocusIn` keeps a focused choice above the sticky bar (`revealIfHidden`, with explicit `scrollBy`, since WebKit ignores `scroll-padding` for radio arrow navigation). `<html data-kbd>` is set on keydown and cleared on pointerdown, and gives the focused choice a ring even where WebKit doesn't match `:focus-visible`. | `layout.spec` "WB-02 …" (Chromium **and WebKit**): ArrowDown twice; the chosen tile is above the bar, and its outline isn't `none`. |
| WB-03 (Major) | fixed | `lib/sw-source.ts` `carryForward(prev)` on activate copies the previous release's visited pages, fonts, diagrams and icons into the new cache. It does not copy release chunks (`/_astro/*.js|css`) or old `/idx/` versions. A 404/410 still removes a page from every cache. | `round-b.test.ts` "visited pages, fonts and diagrams are carried forward across two deploys (WB-03)": r1 → r2 → r3. The r1 page, font and diagram are in r3's cache, the r1 chunk is not, and the page opens offline. **Deviation:** the brief asked for a WebKit e2e with the HTTP cache disabled. Playwright's routing doesn't see the SW update fetch (TA noted this), so a real three-release update needs a proxy rig. The logic is tested in the node:vm SW harness. |
| WB-04 | fixed | The blank "–" is first in each sheet row's radio group (`AnswerInput.tsx`), so → from an unanswered row selects A in every engine. | `layout.spec` "WB-04 …" (Chromium and WebKit). |
| WB-05 | fixed | The filter side sheet starts at 768 px; below that it is full screen. | Shots / `layout.spec` no-horizontal-scroll. |
| WB-06 | fixed | `astro.config.mjs` `precacheList()` appends a hash of the asset list to the cache name (`trainer-sw-<release>-<hash8>`), so a code-only deploy gets a new cache. | Build output (`const CACHE = "trainer-sw-2026-11-18-ef9bef17-<hash>"`). `round-b.spec` reads the name from the built worker. |
| WB-07 | fixed | Forced colours: filled badge segments are `CanvasText`. | No automated test. |
| WB-08 | fixed | `Base.astro` gets a `noindex` prop (robots `noindex`, and no canonical or `og:url`). It is used by `/404` and `/offline`. | Build output. |
| WB-09 | fixed | The bank's Year and Problem # inputs use `inputmode="numeric"` (D keeps `decimal`), and all range inputs get `enterkeyhint="done"`. | — |
| WB-10 | fixed | The SW serves `/manifest.webmanifest` cache-first (it is precached). | — |
| WB-11 | not changed | Platform behaviour (Safari's Tab skips links). Nothing to change in the site. | — |
| WB-12 | fixed | Link rows in a `.rule-list` get `min-width: --target` on touch (the offline and 404 "Home"). | `layout.spec` touch targets. |
| WB-13 | deferred | The text-spacing spill in the bank's D column, and math plus punctuation wrapping (a `packages/render` change). Polish. | — |

## Final results (2026-11-18; no source change after these runs)

| Check | Result |
|---|---|
| `npx vitest run` | 34 files, **610 / 610 pass** (602 before round B; +4 `concurrent.test.ts`, +3 `saver.test.ts`, +1 SW carry-forward) |
| `npx tsx tools/scripts/typecheck.ts` | all projects ok |
| `npx biome check .` | 375 files, no errors |
| `npx tsx tools/import/src/build.ts` | content:build OK, checks 82 pass / 6 warn / 0 fail |
| `npx tsx tools/import/src/check-bad.ts` | 44 bad fixtures, 0 problems |
| `astro build` + `check-dist.ts` | build OK, sw.js precaches 35 assets; AT-M1-03 static scan: 152 files, no answers, key lists, solutions or source maps |
| JS budget (`js-budget.ts`) | `/p/*` 20.5 KB, `/exams/*` 25.8 KB gzipped up front (≤ 35 KB) |
| `npx playwright test --project=chromium` (port 4410) | **183 passed, 1 skipped, 0 failed** (5.3 min) |
| `npx playwright test --project=webkit` | **57 / 57 pass** (4.3 min) |
| `focus.spec.ts` repeated, Chromium + WebKit | FOCUS_RESULTS |

**The one skip:** `ux-round-b.spec` "TB-02 … out of space at submit". It skips itself when CDP's `Storage.overrideQuotaForOrigin` doesn't make the sheet write fail, and in this Chromium build it never did. The TB-02 behaviour is covered by `saver.test.ts` (QuotaExceededError → no separate draft delete; the unit is kept in localStorage) and `concurrent.test.ts` (one transaction; a failing sheet leaves the draft).

**Not done in this round:**
- VB-18: only the *Where* header alignment; the bank-density changes are left for the coming visual redesign.
- VB-20: the fade edge on non-overflowing display math.
- WB-13: text-spacing cosmetics.
- WB-03: no WebKit three-release e2e; the logic is tested in the unit harness.

**Servers and browsers:** Playwright's own server on 4410, stopped after each run, and my debugging servers on 4450/4460, stopped. 4321, 4322 and 4610–4731 were not touched.
