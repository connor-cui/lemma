# UX round, review A: functional QA (TA-nn)

Reviewer: functional QA. I didn't write this code and didn't edit any source, test, fixture or config. I checked the
changes in `docs/reviews/ux/fixes-layout.md` and the "UX round 1" addendum in `docs/m1/CONTRACTS.md` against
the build in `apps/web/dist` (release `2026-11-18-ef9bef17`). That build was current: no file in `src/` was newer
than `dist/client/sw.js`.

Setup:
- `wrangler dev` on 4620 (`--persist-to .wrangler/state-4620`, `TRAINER_RL_OFF:1`).
- On 4621, a small reverse proxy to 4620 that I could switch to "a new release is deployed". After the switch,
  `/sw.js` comes back with a new cache name and the old `/_astro/local.*.js` returns 404. This is a real
  service-worker update over HTTP. Playwright's `context.route` doesn't see the SW script's update fetch, so
  routing alone can't simulate it.
- Playwright suites on `E2E_PORT=4622`.

The scripts are in `C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\ra\`:
`tabs.cjs`, `saver.cjs`, `dep3.cjs` + `proxy.cjs`, `upd.cjs`, `kb.cjs`/`kb2.cjs`/`kb3.cjs`, `flows.cjs`, `esc.cjs`,
`misc.cjs` and `nav.cjs`. Every server I started has been stopped.

## 1. Summary

The TEC-01/02/04 fixes hold up in a real deploy and offline:
- Offline after install: the exam saves, resumes in a new tab, and gives an honest grader error.
- A real SW update in an old tab: rows and the graded sheet are kept, with reload and with tab close.
- After a transient chunk 404, the queue retries (3 import attempts in 20 s) and clears the notice by itself
  once the chunk is back (8.5 s).
- With storage blocked, the notice and the start text are honest.

TEC-03 (two tabs) is only partly fixed:
- **One graded sheet can still be destroyed** (TA-01, Critical).
- A restarted run in one tab is silently overwritten by the other. Both tabs are told something untrue (TA-02).

The saver queue has a head-of-line failure mode. One write that keeps failing blocks every later write for the
life of the tab, and the stash keeps it across reloads. The notice blames the network (TA-03).

In WebKit below 1024 px (the `display: contents` layout), focus after Submit, Hint and Show solution falls to
`<main>`/`<body>` (TA-04). The same one-shot focus code makes one Chromium e2e test flaky (TA-05).

Layout and keyboard flows otherwise work:
- A–E, H and Enter fire only inside the panel.
- The reveal confirm works.
- AIME on `/p` refuses 1000, -5 and 12.5 without using a try.
- The results strip links focus their row.
- Bank filter sheet: Show, Escape, Back/Forward and zero results all work.

### Suite results (2026-11-18, this build)

| Suite | Result |
|---|---|
| `npx vitest run` | 33 files, **596 / 596 pass** (the record says 593; tests were added since) |
| `E2E_PORT=4622 npx playwright test --project=chromium` | **133 passed, 1 failed** (4.3 min). The failure is `focus.spec.ts:103` "/p: a server error … focus stays on Submit". Rerun `--repeat-each=5`: **4 passed, 1 failed**. It's flaky, not broken; see TA-05. |
| `E2E_PORT=4622 npx playwright test --project=webkit` | **27 / 27 pass** (1.4 min) |

The record's "134/134" for Chromium did not reproduce here.

## 2. Flow matrix

| Flow | Result | Notes |
|---|---|---|
| TEC-01: exam offline after SW install (start, answer, close tab, new tab) | works | `saver.cjs offline`: rows 1,2 in IDB, new tab "Answered 2/25", no notice. Offline submit says "Couldn't reach the grader … Your answers are saved on this device." |
| TEC-02: old tab across a real deploy (SW update, old cache deleted, old chunk 404) | works | `dep3.cjs reload/close/warm`: the cache moves to `-next`. The old tab saves rows and the graded sheet with no notice (the storage chunk was already loaded), and the sheet survives both reload and closing the tab. |
| TEC-02: storage chunk 404 before first use (e2e route) | works, partly honest | Notice `update`. It retries with backoff and clears by itself when the chunk comes back. The text claims "a new version is out" for any import failure while online, so a transient 5xx would be described the same way (TA-07). |
| Stash replay after reload | works / broken | It works when the write can succeed. A write that can never succeed blocks everything after it (TA-03). |
| Leaving the page during a pending write (submit then navigate at once; answer then reload at once) | works | `nav.cjs`, `misc.cjs`: the card, the attempt and the draft row all persisted. |
| Quota errors | not reproducible | `Storage.overrideQuotaForOrigin(1 byte)` didn't make small IDB writes fail in Chromium. By code, a `QuotaExceededError` would show the `offline` text (TA-03). |
| TEC-07: storage blocked (`indexedDB` throws) | works | `/p` grades and shows the `blocked` notice; the exam start text warns. |
| TEC-03: two tabs, rows merged | works | Existing e2e passes, and `tabs.cjs late`: A's sheet included B's row 20, adopted through BroadcastChannel. |
| TEC-03: two tabs, second sheet kept as a copy | works | `sheet:<exam>` and `sheet:<exam>:<ts>` |
| TEC-03: then *Take this exam again* in the copy tab | **broken** | TA-01: the other tab's graded sheet is deleted. |
| TEC-03: restart in one tab while the other runs | **broken** | TA-02 |
| Two tabs on one practice card (TEC-13, deferred) | broken (known) | A resolved "Correct"; stale tab B answered wrong; A reloads and shows "✕ Not quite.". The card was overwritten, as the record says. |
| TEC-04: `/problems` offline after install | works | e2e |
| `/p` keyboard (Chromium, 390 and 1280) | works | A letter outside the panel does nothing. D + Enter → *Try again* focused. *Try again* → first input. H → hint 1 focused, H → hint 2. Correct → result focused. Solution → solution focused. Reveal → *Show the answer* → result. |
| `/p` keyboard (WebKit, 390 px) | partly | TA-04: after a wrong Submit focus is on `body`; H shows the hint but focus stays on the radio; the Hint button sends focus to `main`; Show solution sends it to `body`. At 1280 px only H/Hint focus differs. |
| AIME on `/p` (TEC-06) | works | 1000, -5 and 12.5 → "Enter a whole number from 0 to 999.", focus on the field, no try used |
| AIME on the answer sheet | partly | TA-06: "1000" becomes "100" and "-7" becomes "7" without a word. Full-width "１２" → "12" is good. |
| Results strip links | works | Cell 3 → `#result-p3`, row focused, top 104 px (below the sticky bar) |
| Bank filter sheet (phone, both engines) | works | Opens with focus on Close. AIME → "Show 15 problems", URL `?c=aime`. Show → focus on "Filters (1)" with chip "Contest AIME". Back → 45, Forward → 15. Escape closes and returns focus. Zero results show the "Remove Years 1900–1901 (15 would match)" notice. |
| Console / network / foreign hosts | partly | Chromium: no errors and no foreign requests. WebKit: a console error on every page (TA-08). |

## 3. Findings

| ID | Area | Severity | Repro (run) | Expected vs actual | Likely cause | Suggested fix |
|---|---|---|---|---|---|---|
| TA-01 | Two tabs / graded sheets | **Critical** (data loss) | `tabs.cjs again`: (1) Tab B: Practice untimed, answer 1–5. (2) Tab A opens the same exam (restores 5 rows) and answers 6. (3) B submits, so `sheet:amc10-2023a` is B's. (4) A submits: "Another tab graded this exam first, so these results are kept as a separate copy", stored as `sheet:amc10-2023a:<A.ts>`. (5) In A: *Take this exam again* → *Start over*. | Expected: both graded sheets stay on the device; the dialog says "The graded sheet stays saved on this device". Actual: settings are now `sheet:amc10-2023a=null` and `sheet:amc10-2023a:<A.ts>`. **B's graded sheet is gone.** | `islands/AnswerSheet.tsx` `takeAgain()` (~l.545–553): it keeps *this tab's* `result` under `:<submitted_at>`, then `enqueue({op:'setting', key: resultKey, value: null})`. That is a plain `putSetting` and clears the slot whatever is in it. It isn't merged like `putSheetMerged`. | Clear the slot only if it still holds this tab's `submitted_at` (a merged "clear-if" op in `concurrent.ts`). Otherwise leave it, or move the slot's sheet to `:<its submitted_at>` first. Test: the steps above, then assert both sheets exist. |
| TA-02 | Two tabs / restarted run | Major (data loss with false notices) | `tabs.cjs restart`: (1) A: Practice untimed, answers 1–4. (2) B opens the exam (4/25), ⋯ → *Clear the sheet*, starts again, answers 10–12. The stored draft is B's run. (3) A answers 5. (4) Close B, then A; open a fresh tab. | Expected: neither run is overwritten without a true warning. Actual: as soon as B writes, A says "This exam was restarted in another tab … **this tab's answers were saved over it**", though A has saved nothing. A's next change then overwrites B's run (draft = rows 1–5, A's `started_at`). B now shows the same text, which is false for B: its rows 10–12 were the ones overwritten. The fresh tab shows 5/25, and B's run is lost. | `packages/local/src/concurrent.ts` `mergeDraft` (l.294–296): on a different `started_at` it returns `mine` and the caller writes it. `AnswerSheet.tsx` `onTabMessage` (~l.317) sets `restarted` on *receiving*. The copy in `OTHER_TAB.restarted` (l.46–47) is the same in both directions. | On conflict, don't write over a newer run. Keep this tab's run aside, e.g. `draft:<exam>:<started_at>`, or stop autosaving and ask. Give the receiving tab its own text, e.g. "… was restarted in another tab. Reload to continue that sheet; this tab's answers are not being saved." |
| TA-03 | Saver queue | Major | `saver.cjs poison`: on the exam page, put one write that today's schema refuses into `sessionStorage['trainer:pending-writes']` (a draft with `active_ms: 1.5`, the exact failure TEC-01 found). Reload, start, answer 1 and 2, wait 3 s, reload. | Expected: a write that can never succeed is dropped or set aside, and later writes still save. Actual: notice `offline`, "couldn't store your answers … **reconnect to the internet**", while `navigator.onLine` is true. **Rows 1–2 never reach IDB.** After a reload the sheet isn't running, and the stash now has 2 entries (poison + the real draft). It blocks again on every load in that tab. A stash from release N replayed by release N+1 with a stricter schema would do this in real use, and so would a quota error. | `lib/saver.ts` `drain()` l.135–149: any `run()` error leaves the job at `queue[0]` forever (head-of-line), and every failure that isn't "IDB won't open" is labelled `offline`. `resumeStashed()` l.216 also appends stashed jobs *after* anything already queued. | Classify the errors. A zod/`DataError` is permanent: drop the job (or move it to a "couldn't save" list) and go on. `QuotaExceededError` gets its own text ("This device is out of storage space …"). Use `offline` only when `navigator.onLine === false` or the import failed. Cap retries per job. |
| TA-04 | `/p` focus, WebKit < 1024 px | Major (keyboard/VO users on iPad/iPhone) | `kb2.cjs` and `kb3.cjs` (WebKit, 390×844 and 1023×844): pick D, Submit. Focus goes to `MAIN` instead of *Try again*. Calling `.focus()` on the button by hand works. Also H → the hint shows but focus stays on the radio; the Hint button → `main`; Show solution → `body`. At 1024 px (form `display:block`), *Try again* gets focus. Chromium is right at both sizes. | Expected: focus on *Try again* / the new hint / the solution, as in Chromium. Actual: focus is lost to the page. | `islands/AnswerBox.tsx` l.196–207: the focus effect is one-shot (`focusNext.current = null` "either way"). If WebKit can't focus the target in that commit (newly inserted in a `display: contents` subtree, or still `disabled={busy}`), the request is dropped. `AnswerSheet.tsx` (l.120–131) already retries for up to 8 renders for exactly this reason. | Use the AnswerSheet retry pattern (retry until `document.activeElement === el`, up to N renders or rAFs). Add a WebKit 390 px focus test: wrong answer → *Try again* focused; H → hint focused. |
| TA-05 | Test reliability | Minor | `E2E_PORT=4622 npx playwright test --project=chromium e2e/focus.spec.ts -g "server error is in plain words" --repeat-each=5`: 1 of 5 fails. It also failed in the full run. | Expected: Submit focused after a 500 from `/api/grade`. Actual (intermittent): focus is "inactive". | Same as TA-04: `requestFocus('submit')` lands while Submit is still `disabled={busy}` (l.503), and the one-shot effect drops it. | The fix for TA-04. Don't weaken the test. |
| TA-06 | Answer sheet, AIME fields | Minor | `flows.cjs`: `/exams/aime/2024i`, Practice untimed. Type `1000` in row 1 and `-7` in row 2. | Expected: as on `/p` (TEC-06), "Enter a whole number from 0 to 999." Actual: the field silently becomes "100" and "7". A typo like 1050 is graded as 105 without warning. (The record notes this was left on purpose.) | `islands/AnswerInput.tsx` l.58 `maxLength={3}`, and l.66–70 `.replace(/[^0-9]/g,'').slice(0,3)` | Keep the digits filter. Drop the silent `slice`/`maxLength`; show the row's inline error for > 3 digits or a minus sign. |
| TA-07 | Save notice copy | Minor | `upd.cjs`: route `local.*.js` → 404 while online, and answer a row. | Expected: the text matches the cause. Actual: "a new version of the site is out" for any import failure while online (a CDN 5xx or a captive portal too). The `blocked` text says answers "are lost when you leave the page" even though the sessionStorage stash would replay them after a reload of the same tab. | `lib/saver.ts` l.129, `components/SaveNotice.tsx` TEXT | Say "This page couldn't load the part that saves …; reload to save them", and say "new version" only if `sw.js`/release metadata confirms it. |
| TA-08 | Console, WebKit | Polish | Any page in WebKit (`kb.cjs`, `flows.cjs`). | Expected: no console errors. Actual: `error: Viewport argument key "interactive-widget" not recognized and ignored.` on every load. | `layouts/Base.astro` l.50 | Accept it (comment it as known), or drop the key. A WebKit e2e console check would flag it. |
| TA-09 | Two tabs, "graded" notice | Minor | `tabs.cjs late`: A submits while B is running. B shows "… your answers in this tab are still saved." | Expected: a true statement. Actual: A's submit runs `deleteDraft`, so B's rows exist only as far as A adopted them. Here A had adopted B's row 20, so nothing was lost this time. A row B changes after A's last adopt is not saved anywhere. A reload of B shows A's results. | `AnswerSheet.tsx` `OTHER_TAB.graded` (l.43–44); `submit()` deletes the draft unconditionally. | "… Submit here to keep this tab's sheet as a separate copy, or reload to see those results." Or have B re-write its draft after a `sheet` message. |
| TA-10 | Saver queue ordering (code review) | Minor | By reading only, not run. `enqueue()` l.177–186 removes the older waiting draft of the same exam and pushes the merged one at the end. If a `deleteDraft` (Clear) sits between them, the new draft goes after it, which is correct. But `resumeStashed()` (l.216) pushes stashed (older) jobs *after* any job already queued on the new page. | Expected: stashed writes run before newer writes. Actual: the order depends on the island calling `resumeStashed()` before its first write. Both islands do today. | `lib/saver.ts` l.216 | `queue.unshift(...)` the stashed jobs, or replay them at module load. |

TEC-13 (two tabs on one card) is still open, as the record says: `misc.cjs` shows a stale tab turning a resolved
"Correct" card into "Not quite".

## 4. Gaps in automated coverage

| Gap | Proposed test |
|---|---|
| A real service-worker update across a release. `saving.spec` only routes the chunk to 404, with the SW blocked. | Serve a modified `sw.js` (new cache name) through a proxy or a second dist. Old tab: answer, submit. Assert the old cache is deleted and the sheet persists after reload *and* after closing the tab (`dep3.cjs` shows the shape). |
| Take again after a "separate copy" (TA-01) | The `tabs.cjs again` steps; assert that every `sheet:` key with a score is kept. |
| Restart in one tab while the other runs (TA-02) | The `tabs.cjs restart` steps; assert that B's rows are kept somewhere and that A's notice is true. |
| A permanently failing write (TA-03) | Seed the stash with an invalid draft (or stub `local.saveDraftMerged` to throw a `DataError`). Assert that later rows still save and that the notice isn't `offline`. |
| Retry/backoff recovery without a reload | Route the chunk to 404, answer, unroute, and wait under 30 s: the notice clears and the row is in IDB (`upd.cjs`). |
| WebKit focus after Submit, Hint and Solution at 390 px (TA-04) | Add `focus.spec` cases to the WebKit project at phone size. |
| AIME sheet input over 3 digits or with a minus (TA-06) | Fill `1000`; expect an inline error, not a silent "100". |
| Two tabs on one card (TEC-13) | Resolve in A, answer wrong in a stale B, reload A; expect "Correct" (or an explicit conflict). |
| WebKit console clean | Collect `console.error` in `smoke.spec` for WebKit too. |
