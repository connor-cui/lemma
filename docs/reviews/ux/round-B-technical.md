# UX round B: functional / technical review (TB-nn)

Reviewer: functional QA, round B. I did not write this code and did not edit any source, test, fixture or
config file. Build under test: `apps/web/dist` from 2026-11-18 17:05 (release `2026-11-18-ef9bef17`), served
by `wrangler dev` on 4720 (`TRAINER_RL_OFF:1`, `--persist-to .wrangler/state-4720`). A rate-limited server ran
on 4721 (`.wrangler/state-4721`), and a small release-simulating proxy also ran on 4721 at a different time.
The suites used `E2E_PORT=4722`. All servers and browsers I started are stopped.
Scripts: `C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\qa\*.cjs`.

## 1. Summary

The fixes for the earlier rounds mostly hold: offline start, an old tab across two real service-worker
updates, rows merged between tabs, a second graded sheet kept as a copy, and *Take again* in the copy tab
(TA-01). The saving design still has four ways to lose a student's work, and all four reproduce:

- **TB-01 (Critical).** Submitting the *older* run of an exam deletes the *newer* run that another tab
  started. `deleteDraft` doesn't check which run it deletes. *Clear the sheet* and *Take again* behave the same
  way. The "restarted" notice also claims a copy was kept when none exists yet.
- **TB-02 (Critical).** Out of space at submit: the graded sheet is set aside, but the draft is still
  deleted. Close the tab and the whole exam, answers and grade, is gone.
- **TB-03 (Major).** *Submit* on `/p` works before the island hydrates. A click then does a native GET to
  `?answer=X`, the page reloads and the answer is gone. **This is the root cause of the flaky
  `focus.spec.ts:87`. It is a product bug as well as a test bug.**
- **TB-04 (Major).** A reload or tab close shortly after an answer loses it. The queue is copied to
  sessionStorage only after a failure, never on `pagehide`, and the storage chunk loads only on the first write.
- **TB-05 (Major).** *Undo* after *Clear the sheet* marks every row dirty. It silently overwrites the other
  tab's newer answers, and that tab's screen reverts to match.
- **TB-06 (Major).** Once the IndexedDB connection is closed (site data cleared, or another tab upgrades the
  DB), no write in that tab ever succeeds. The notice blames "couldn't load the part that saves".

### Suite results (run from the repo root)

| Suite | Result |
|---|---|
| `npx vitest run` | **602 passed / 602**, 33 files, 0 failed |
| `E2E_PORT=4722 npx playwright test --project=chromium` | **162 passed / 162**, 0 failed, 0 flaky (6.3 min) |
| `E2E_PORT=4722 npx playwright test --project=webkit` | **44 passed / 44**, 0 failed (5.2 min) |
| `focus.spec.ts:87` alone, `--repeat-each=30`, Chromium | **30 / 30 passed** (it is flaky only when the chunk loads slowly, see TB-03) |

## 2. Flow matrix (round-B focus: saving and data loss)

| Flow | Status | Evidence / repro |
|---|---|---|
| TEC-01: offline start (SW installed, exam opened once online). Go offline, *Take as exam*, rows 1–3, close every tab, open a new tab offline | works | `offline.cjs`: the draft is in IDB, the new tab shows 3/25 with no notice. Submitting offline says "Couldn't reach the grader … saved". Back online, submit scores and saves |
| TEC-01: `/p` uncached while offline | works | Shows the *You're offline* page |
| TEC-02: old tab across **two** real SW updates (rel1→rel2→rel3). The proxy changes `CACHE`, rel2/rel3 404 every `/_astro/*`, the rel1 cache is deleted at rel3, and the HTTP cache is cleared | works | `deploy.cjs`, `deploy2.cjs … nocache`: the old exam tab saves rows 1–4 and the old `/p` tab saves its card. Both survive a reload and a tab close. Caches at rel3: `REL2`, `REL3`, meta |
| TEC-03: two tabs, rows merged; second sheet kept as `sheet:<exam>:<ts>` | works | e2e `saving.spec` and `orders.cjs O5` |
| TA-01: *Take again* in the copy tab keeps both sheets | works | `orders.cjs O5`: both tabs *Take again* gives `sheet:<exam>=null` and two copies |
| TA-02: restart in another tab, then the older tab **submits** | **broken** | TB-01 |
| TA-02: "restarted" notice is true | **partly** | TB-01 (b): the notice shows before any copy exists, and the copy can't be reached from the UI (TB-08) |
| TA-09: other tab grades, this tab rewrites its rows | works | `orders.cjs O2` (until the grading tab presses *Take again*: TB-01 (c)) |
| Two tabs: clear in B, A keeps typing, B *Undo* | **broken** | TB-05 |
| Two tabs on one practice card (correct in A; stale B adopts; start over in A; stale B adopts epoch 1 and is locked after A's miss) | works | `cards.cjs`, `cards2.cjs` |
| TA-03: a refused write is set aside | works | e2e `round-a.spec` TA-03 |
| Quota exceeded mid-exam and at submit | **broken** | TB-02 (`quota.cjs`, CDP `Storage.overrideQuotaForOrigin`) |
| Storage blocked (`IDBFactory.open` throws) | works | `blocked.cjs`: start-screen promise text changes; `blocked` notice on exam and `/p`; `/settings` says so. Text contradiction: TB-07 |
| Permanently failing writes (connection closed under the page) | **broken** | TB-06 (`closed.cjs clear`, `closed.cjs upgrade`) |
| Reload / close mid-write | **broken** | TB-04 (`midwrite.cjs`) |
| `/p` Submit before hydration | **broken** | TB-03 (`prehydrate.cjs`, `flakerepro.cjs`) |
| TA-04/TA-05 focus after Submit, H, solution (WebKit + Chromium) | works | `focus.spec` + `layout.spec` green in both engines |
| TEC-04: `/problems` offline after install | works | `offline.cjs`: facets and counts render offline |
| API: malformed / wrong type / oversize / wrong method / cross-origin | works | `curl`: 400 invalid JSON, 400 invalid request, 413 at 200 KB, 415 text/plain, 405 GET, 403 without Origin or with a foreign Origin, 404 unknown `/api/*` |
| API rate limit (no `TRAINER_RL_OFF`) | works | 30 × 200, then 429 with `Retry-After: 60`. `/api/solution` has its own bucket. The client text for 429 is plain words |
| Answer/solution leaks before reveal | no leak in pages/bundles | `dist/client/_astro` has no problem ids or `"answer":"X"` pairs. e2e `static-scan` green. The API returns the key with `reveal:true` and serves `level:0` on request, which is the stateless design (§10.5) |

## 3. Findings

| ID | Area | Severity | Repro (run) | Expected vs actual | Likely cause | Suggested fix |
|---|---|---|---|---|---|---|
| TB-01 | Two tabs / exam runs | **Critical** (data loss) | `restart_submit.cjs`. (1) A: *Practice untimed*, rows 1–4 = A. (2) B opens the exam (4/25), ⋯ → *Clear the sheet*, *Practice untimed*, rows 10–12 = C. IDB: `drafts=[amc10-2023a: 10,11,12]`. (3) Close B. A shows "This exam was restarted in another tab. Your answers here are kept as a separate copy…". (4) A: *Submit sheet* without typing. | Expected: B's newer run (and A's own run) stay on the device. Actual: `drafts: []`. B's run is **deleted**, and A's rows 1–4 were never kept aside. **(b)** At step 3 the notice says A's answers "are kept as a separate copy", but IDB has only B's draft: the aside copy is written only on A's *next* write (`mergeDraft` conflict path), not when the notice shows. **(c)** The same unconditional delete happens in *Take again* (`orders.cjs O2`): after A grades and presses *Take again*, `drafts: []` while B is still running and says "Your answers here are still saved". B's rows survive only because B's hide handler rewrites them on close. | `AnswerSheet.tsx:453-455` (submit), `:537` (clear), `:567` (take again) enqueue `{op:'deleteDraft', id: examId}`, which is `lib/local.ts` `deleteDraft` → a plain `db.delete('drafts', id)`. It never compares `started_at`. The message path `AnswerSheet.tsx:338` sets `restarted` without writing aside. | Make `deleteDraft` run-aware: `{op:'deleteDraft', id, startedAt}`, in one readwrite tx delete only if `stored.started_at === startedAt`. When `setOtherTab('restarted')` fires from a message, write this tab's run aside at once (`asideDraftId`) before showing the notice. Test: e2e "older run submits after a restart elsewhere keeps the newer draft". |
| TB-02 | Saver / quota | **Critical** (data loss) | `quota.cjs submit close`. Practice untimed, rows 1–3 saved. CDP `Storage.overrideQuotaForOrigin(quotaSize = usage)`. Row 4 still saves (small write). *Submit sheet*: score shown, notice `quota`. IDB `drafts: [], sheets: []`. The stash holds the sheet. Lift the quota, **close the tab**, open the exam: start screen, nothing on the device. (`quota.cjs submit reload`: a reload of the same tab recovers it from sessionStorage.) | Expected: when the graded sheet can't be stored, the draft stays, so closing the tab loses nothing. Actual: the sheet is quarantined, but the `deleteDraft` queued behind it runs (deletes need no space), and the work survives only in this tab's sessionStorage. The notice says "Free some space … then reload", but a close (or crash) loses the exam. | `lib/saver.ts:197-203`: a `quota`/`refused` failure calls `setAside` and `continue`s, so later dependent ops still run. `AnswerSheet.tsx:444-458` queues `sheet` and `deleteDraft` as independent jobs. | Make the delete depend on the sheet: one op `submitSheet {sheet, deleteDraftIf}` done in one transaction, or skip a queued `deleteDraft` for exam X while a `sheet` for X is quarantined. Under quota, also copy the quarantine to `localStorage` (it survives a tab close), not only sessionStorage. Test: vitest saver test with a fake `putSheet` that throws `QuotaExceededError`: `deleteDraft` must not run. |
| TB-03 | `/p` before hydration; **root cause of the focus.spec:87 flake** | **Major** (a flow fails, the answer is lost) | `prehydrate.cjs`: delay `/_astro/AnswerBox.*.js` by 4 s, check (B), click *Submit*. The page navigates to `/p/o-0004?answer=B` and reloads: no result, no *Try again*, nothing selected. `flakerepro.cjs 1 10 150` uses the test's exact waits (`toBeEnabled` on Submit), with only 150 ms extra latency on `/_astro/*.js`: **10/10** runs never show *Try again*, all 10 through the native GET. With no latency: 0/15 (and 0/15 at 4× CPU throttling), which matches the rare suite failure. | Expected: Submit does nothing (or is disabled) until the island has hydrated. Actual: the server-rendered `<form class="answer-form" novalidate>` has an **enabled** `<button type="submit">` (dist `p/o-0004.html`). Before hydration a click is a native form GET to the same URL. On a slow phone the student's first answer reloads the page and is lost. Offline under the SW, the GET to `?answer=` falls back to the cached page (`ignoreSearch`). The implementer's hypothesis is **not** the cause: `refreshCard()` before grading returns `false` when nothing is stored (`compareCards(undefined…)`), and the single-tab test stores nothing before its first submit. | `AnswerBox.tsx:586` renders `disabled={busy}`, which is false in SSR. The test (`e2e/focus.spec.ts:92`) waits for `toBeEnabled()`, which the SSR markup already satisfies. | Product: render Submit (and the inputs) `disabled` until mounted (a `hydrated` state set in `useEffect`), or give the SSR form `onsubmit` protection, e.g. `action="javascript:"` is CSP-blocked, so prefer the disabled-until-mounted state, or `method="dialog"`-like no-op. Test: wait for `astro-island:not([ssr])` or a `data-ready` attribute before interacting; add an e2e that delays the chunk and asserts no navigation. Both, not just the test. |
| TB-04 | Saver / reload or close mid-write | **Major** (data loss, narrow window) | `midwrite.cjs`. No added latency: answer rows 1, 2, close the tab at once, and the new tab has only row 1. With `/_astro/local.*.js` delayed 2 s (a slow phone's first write): answer 1, 2, reload or close after 300 ms, and **the whole run is gone** (start screen, `drafts: []`). | Expected: an answer the page shows is either saved or survives a reload of the tab. Actual: a queued write that hasn't failed yet lives only in memory. `stash()` runs only when a problem is already published (`saver.ts:243`) or after a failure, and nothing runs on `pagehide`. The 113 KB storage chunk is imported lazily on the first write, so the window is the chunk's download time. | `lib/saver.ts:84-92`, `:243`. No `pagehide`/`visibilitychange` stash. `loadLocal()` runs only from `drain()`. | Stash synchronously on `pagehide` and on `visibilitychange→hidden` whenever `queue.length > 0`. Prefetch `./local` on idle after *Start* / on first focus of an answer control. Test: e2e that delays `local.*.js`, answers, reloads, and expects the row. |
| TB-05 | Two tabs / *Undo* clear | **Major** (silent data loss) | `orders.cjs O4`. A: rows 1–3 = A. B opens, ⋯ → *Clear the sheet*. A changes row 1 to C and answers row 4 = E (IDB `1=C,2=A,3=A,4=E`). B: *Undo*. IDB is now `1=A,2=A,3=A`, and A's **screen** silently switches back to row 1 = A, row 4 blank, with no notice. | Expected: Undo restores B's rows without overwriting newer rows another tab wrote, or says so. Actual: A's two answers are gone from storage and from A's screen. | `AnswerSheet.tsx:549` `undoClear` sets `dirty = all rows`, so `mergeDraft` takes every row from B. A adopts the stored rows on the `draft` message (`:335-339`, `adopt`). | On undo, mark dirty only rows the stored draft doesn't have (or whose stored `answered_at_ms` is older than the cleared copy). Better: if the slot holds the same run with newer rows, merge instead of restoring wholesale. Test: e2e of these steps. |
| TB-06 | Saver / closed IndexedDB connection | **Major** (writes stop for good, misleading text) | `closed.cjs clear`: exam running, row 1 saved. CDP `Storage.clearDataForOrigin(indexeddb)` (what "Clear site data" does with the tab open). Answer rows 2, 3. After 2 s, 6 s and 18 s: notice `load`, IDB empty. `closed.cjs upgrade` (another tab opens `trainer` at v3, as a future release would): same result, rows 2–3 never saved. | Expected: the tab reopens the database and saves, or says the real reason. Actual: every write fails with `InvalidStateError` against the closed handle. `drain()` checks `await local.db()`, which returns the **cached** closed connection, so the failure isn't detected as `blocked`. It is retried 5× and then quarantined as `refused` ("Later answers are still being saved", false). Meanwhile the notice says the page "couldn't load the part that saves" (false). | `lib/local.ts:21-29` caches `dbPromise` forever. `packages/local/src/db.ts:65` closes on `versionchange` but nobody resets the promise, and there is no `onclose`. `lib/saver.ts:175-190`. | Reset `dbPromise` on `onclose`/`onversionchange`, and on `InvalidStateError` reopen once before classifying. A `VersionError` on reopen is a new cause ("a newer version of the site is open; reload"). Test: vitest with fake-indexeddb, close the handle, write → succeeds after reopen. |
| TB-07 | Exam submit error text | Minor | `blocked500.cjs`: storage blocked, `/api/grade` → 503, submit. The notice says "Not saved … gone when you close it". The error under the button says "Grading isn't working right now … **Your answers are saved on this device.**" | Expected: the error claims "saved" only when the draft really is stored. Actual: two contradictory sentences on one screen (same under `quota`/`load`). | `AnswerSheet.tsx:40`, `:497` append `SAVED` unconditionally. | Append `SAVED` only when `saveStatus().problem === null && pending === 0`, else the SaveNotice's sentence. |
| TB-08 | Aside drafts unreachable | Minor | After TA-02's flow, `drafts[amc10-2023a:<started_at>]` exists (e2e TA-02). No page reads `drafts[<exam>:*]` (`grep` of `apps/web/src`), and backups exclude drafts (`packages/local/src/backup.ts:4`). | Expected: "kept as a separate copy on this device" means the student can get it back. Actual: the copy is invisible and not exportable. It only grows the DB. | `concurrent.ts` `asideDraftId`. No reader. | List aside runs on the exam start screen ("An unfinished sheet from <time> — resume / discard"), or change the notice text to say the answers are not continued. |
| TB-09 | `/p` test-only flake follow-up | Polish | `grep astro-island e2e/` finds no hydration wait. Every `/p` spec starts with `expect(Submit).toBeEnabled()` (`focus.spec.ts:44,92,109`, others) | These are all open to the TB-03 race under load | as TB-03 | A shared fixture helper `await hydrated(page)` |

Not findings, noted: (1) the limiter key trusts `CF-Connecting-IP`, so locally a spoofed header gets a fresh
bucket (3 × 200 with varied values). Cloudflare overwrites that header in production, so this is fine there.
(2) A stash copied by Chrome's *Duplicate tab* (which copies sessionStorage) would be replayed by both
tabs. Logs use fresh ULIDs, so attempts could be logged twice. I reasoned this from `saver.ts:262-277` and did
not run it.

## 4. Gaps in automated coverage

| Gap | Proposed test |
|---|---|
| An older run submits after a newer run was started elsewhere (TB-01) | e2e: TA-02 steps, close B, A submits; expect `drafts['amc10-2023a']` = B's rows |
| *Take again* while another tab is still running the graded run (TB-01c) | e2e: O2 steps; check IDB *before* B is hidden or closed |
| Quota at submit (TB-02) | e2e (Chromium): `Storage.overrideQuotaForOrigin` to current usage, submit, close, new tab; expect the draft or the sheet. Also vitest on `saver` ordering |
| Pre-hydration Submit (TB-03) | e2e: `page.route('/_astro/AnswerBox*.js', delay)`, click Submit, expect no navigation |
| Reload/close mid-write (TB-04) | e2e: delay `local.*.js` 2 s, answer, reload, expect the row |
| Undo clear vs. another tab (TB-05) | e2e: O4 steps |
| Closed IDB connection (TB-06) | vitest with fake-indexeddb: `db.close()` under `lib/local`, then `saveDraftMerged` succeeds |
| Old tab across two SW releases with chunks gone from the network | e2e with a route-level fake release (like `deploy.cjs`): rel2 and rel3 `sw.js` differ only in `CACHE`. Today `saving.spec` covers only a 404 on the chunk |
| Rate limit through the real binding | `apps/web/test/grade.test.ts` covers 429 with a fake limiter; nothing exercises the wrangler `API_RL` binding. Add a small e2e project or script that starts one server without `TRAINER_RL_OFF` and expects the 31st request to be 429 |
