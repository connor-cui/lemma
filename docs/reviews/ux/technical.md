# UX round: functional QA (technical)

Reviewer: technical-qa agent (did not write the code). Date: 2026-11-18. Target: committed M1 (`aa5b8f3`), the
`apps/web/dist` build as it stood before the layout implementer started rebuilding. Every code reference below
was re-checked with `git show HEAD:<path>`. Servers used: 4620 (`--var TRAINER_RL_OFF:1`, own `--persist-to`
state dir) and 4621 (rate limit on). Both were stopped and the ports checked free at the end. Scripts and raw
output: `C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\tqa\`.

## 1. Summary

The main flows work online in a single tab: grading with retry, the hint ladder, reveal, solutions, start over,
reload resume, exam timing, AMC and AIME scoring, rework, reveal all, take again, transfer codes and backup
files. The API held up against malformed input, and the rate limit works.

The defects show up when the network or the tab setup isn't ideal, which is normal on phones:

- **Answers are silently not saved when the storage code can't load.** The IndexedDB writer (`lib/local`) is a
  lazy chunk. The service worker doesn't precache it, and a failed import is cached as `null` for the rest of
  the page's life. An exam started offline, or on a tab left open across a deploy, still says "Your answers
  save on this device", but nothing is saved. After a reload the answers, or a graded result, are gone
  (TEC-01, TEC-02).
- **Two tabs on the same exam lose data.** The last tab to write wins the draft, and a stale tab's submit
  overwrites the other tab's graded sheet without keeping a copy (TEC-03).
- **`/problems` doesn't work offline** even though it is precached. Its island chunk isn't cached, so the page
  shows "Show 0 problems" with no message (TEC-04).

Suite results (run from the repo root, before the rebuild started):

| Suite | Result |
|---|---|
| `npx vitest run` | **584 / 584 pass**, 32 files (18.7 s) |
| `E2E_PORT=4620 npx playwright test --project=chromium` | **106 / 106 pass** (4.6 min) |

WebKit wasn't re-run, so the M1 report's 113 total isn't re-confirmed here. Note that Playwright defaults to
port **4321, the user's server**, and has `reuseExistingServer` on (TEC-10).

## 2. Flow matrix

| Flow | Status | Notes |
|---|---|---|
| Practice: wrong → Try again → right | works | Inputs lock after a miss; focus goes to *Try again*, then to the first choice |
| Practice: reload after a miss | works | Restores "Not quite", the checked choice and the buttons |
| Hint ladder (2 levels), reload keeps hints | works | The button goes after level 2; 2 hints come back after reload |
| Reveal without trying (confirm / cancel) | partly | Works and logs `revealed`. *Cancel* drops focus to `<body>` (TEC-05) |
| Show our solution, try again from the start, reload after start over | works | |
| Integer field on `/p/o-0002` | partly | `4.5`, `-7` and `abc` are refused clearly; `０４５` grades as 45. A 4-digit entry is silently cut to 3 digits and graded (TEC-06) |
| Keyboard only (arrows + Enter) | works | Enter submits; focus goes to the result line |
| Practice offline → online | works | "Couldn't reach the grader…"; a retry after reconnecting grades normally |
| Practice in two tabs | partly | Each tab keeps its own card, so tab 2 gets a fresh first try after tab 1 missed (TEC-13) |
| Exam: timer, reload mid-exam, time's up, late answer | works | 1:15:00 → 44:59 after 30 min; the reload keeps time and answers; at 0:00 the alert fires; the late row isn't counted |
| AMC scoring 6 / 1.5 / 0 | works | 10 right + 10 blank (late row counts as blank) = 75; "with it you'd have scored 79.5" is correct |
| Rework (one per row), reveal all, take again (archived copy) | works | After rework, the score stays 75 and 13 rows are resolved; `sheet:amc10-2023a:<ts>` is kept |
| AIME integer sheet, Enter moves to the next field | works | Non-digits are stripped; `009` grades as 9; 3 of 15 |
| Exam offline (page visited online first) | **broken** | TEC-01 |
| Exam/card across a release (old lazy chunk 404) | **broken** | TEC-02 |
| Exam in two tabs | **broken** | TEC-03 |
| Bank `/problems` online | not re-run | The scripted run was cut short by the rebuild; the suite's `bank.spec.ts` passes |
| Bank `/problems` offline | **broken** | TEC-04 |
| Backup download | works | `trainer-backup-2026-11-18.json`, 968 B |
| Transfer code: make, self-import, garbage/truncated codes, import on device B | works | Clear refusal messages. A "Nothing new" plan still offers *Bring it over* (TEC-08). In the clipboard-less headless run, *Copy* falls back to "Select the code and copy it." |
| Backup file import: same data, wrong format, not JSON | works | "Nothing new…", "This file is not a trainer backup.", "…(not JSON)." |
| Storage blocked (private mode / locked-down device) | partly | Grading works and Settings explains. The exam page still promises saving, and *Make a transfer code* says the code "could not be read" (TEC-07) |
| Service worker: first visit claims the page and precaches the shell | works | The first-visited page is cached when the next request goes through the worker |
| Offline navigation to an unvisited page | works | Shows "You're offline" |
| API: malformed, oversize, wrong type, cross-origin, wrong method, unknown path | works | 400 / 413 / 415 / 403 / 405 / JSON 404; no 5xx |
| API: no answer leak before reveal | works | `reveal:false` replies carry no `answer` |
| Rate limit (4621) | works | 30 × 200, then 429 with `Retry-After: 60`; `/api/solution` has its own bucket |
| Console / network / other hosts | works | No errors online, no requests to other hosts. The only console errors were the offline/skew ones below |

## 3. Findings

| ID | Area | Severity | Repro (run) | Expected vs actual | Likely cause | Suggested fix |
|---|---|---|---|---|---|---|
| TEC-01 | Offline exam | **Critical** (data loss) | Fresh context with the SW allowed: open `/`, then `/exams/amc10/2023a` online. Go offline (`context.setOffline(true)`), *Take as exam*, answer rows 1–3, then reload. Script `offline.cjs` | Expected: the draft is saved and resumes after the reload. Actual: the header shows 3/25, but IndexedDB has **no draft** (`drafts: []`). After the reload the start screen is back and the answers are gone. The page said "Your answers save on this device as you go." | `AnswerSheet.tsx:105` memoizes `import('../lib/local').catch(() => null)`, so one failed import disables every later write. `sw-source.ts:18` `SHELL_PATHS` precaches only pages, and chunks are cached only once fetched (`asset()`), so `local.*.js` (and `zod`/`backup` deps) aren't there offline. Cached chunks after an online visit: AnswerSheet, preact, idb-read and others, but no `local` | Load `lib/local` at hydration (or `<link rel=modulepreload>`), so it is fetched and cached while online. Precache every `/_astro/*` chunk in the SW install (emit a build manifest into `sw.js`). Don't memoize a rejected import: retry it. If a write fails, show "Not saved on this device" instead of the "saved" copy |
| TEC-02 | Release update (deploy skew) | **Critical** (data loss) | Open `/exams/amc10/2023a`, then make `/_astro/local.*.js` return 404 (what an old tab sees after a deploy deletes the old chunk). *Practice untimed*, answer 3 rows, restore the route, submit, reload. Then the same on `/p/o-0005`. Script `misc.cjs skew` | Expected: the result is saved, or the student is told it isn't. Actual: results show "39 out of 150", and **after the reload the sheet is back at the start screen: the graded result is lost**. On the card, "✓ Correct" shows with no notice, and after the reload the card is empty: the attempt was never logged | Same as TEC-01. `AnswerSheet.tsx:362-388` skips every write when `lib` is null; `AnswerBox.tsx:213-244` swallows the import failure. The new SW's `activate` deletes the old cache, so old chunks aren't available from it either | As TEC-01. Also, on an import failure, retry `import()` with a cache-busting fallback, or prompt "A new version is ready, reload (your answers are kept in this tab until then)". Keep the sheet result in memory and write it once a retry succeeds |
| TEC-03 | Exam, two tabs | **Major** (data loss) | Tab A: *Practice untimed*, rows 1–5 right. Tab B opens the same exam (restores 4/25), answers rows 6–10. Back in A, answer row 11. A fresh tab C shows **6/25**: B's 5 answers are gone. Submit A (64.5), then submit B (78). Only `sheet:amc10-2023a` (78) remains, and A shows 78 after a reload. Script `twotab.cjs` | Expected: no answers dropped, and a graded sheet is never overwritten without a copy. Actual: the draft is last-writer-wins, and B's submit replaces A's graded sheet with no archived copy (only *Take again* archives) | `AnswerSheet.tsx:225-240` writes the whole row set from the tab's own state. `:364` `putSetting(resultKey(examId), res)` overwrites unconditionally | Before writing, read the stored draft/sheet: if it is newer than this tab's copy, merge rows or show "This exam changed in another tab, reload". On submit, archive an existing different `sheet:<id>` under its `submitted_at`. Optionally use a `BroadcastChannel` to lock the other tab |
| TEC-04 | Bank offline | **Major** | After the TEC-01 setup (SW active, `/problems` never opened), go offline and open `/problems` | Expected: precached bank, or a clear "offline" message. Actual: the shell renders "Show 0 problems" and empty facets, with no message. Console: `Error hydrating /_astro/BankFilter.Cd9DBBGM.js … Failed to fetch dynamically imported module` | `/problems` is in `SHELL_PATHS` (`sw-source.ts:18`), but its island chunk and `/idx/v*/` files aren't | Precache the chunks (as TEC-01) and the current index files. Until then, server-render a "Problems unavailable offline" fallback that hydration replaces |
| TEC-05 | Practice, focus | Minor | `/p/o-0004`: *Show answer without trying* → *Cancel* | Expected: focus returns to *Show answer without trying*. Actual: `document.activeElement` is `<body>` | `AnswerBox.tsx:505-513` requests `reveal-trigger`, but the focused *Cancel* unmounts and the focus effect finds nothing focusable in that render. No test covers it (`focus.spec.ts` covers the confirm path only) | Focus the trigger in a `useLayoutEffect` keyed on `confirmReveal`, or render the trigger before removing the group. Add a test |
| TEC-06 | Integer answer (`/p`) | Minor | `/p/o-0002`: fill `1000` → the field holds `100` → *Submit* → "✕ Not quite." | Expected: "Enter a whole number from 0 to 999." with no try used. Actual: silently cut to 100, graded, and the first try is used (a paste does the same) | `maxlength={3}` on the slot input (`src/pages/p/[slug].astro:127`) truncates before validation runs | Drop `maxlength` (or allow 4 characters) and let `validateResponse` refuse it |
| TEC-07 | Storage blocked | Minor | Context whose `indexedDB` getter throws: the card grades fine. On `/exams/amc10/2023a`, *Take as exam* is enabled and the page says answers save. On `/settings`, *Make a transfer code* says "This could not be read. Copy the whole code (or choose the file) again." Script `misc.cjs private` | Expected: the exam page says answers won't be kept, and *Make a code* says storage is blocked. Actual: misleading copy on both | `transfer.ts:33` maps every non-typed error to `DAMAGED`. The exam page doesn't check whether storage works | Map a storage-open failure to "This browser isn't letting the site store data…". Show the same notice on exam pages when `readRecord`/`db()` fails |
| TEC-08 | Transfer | Polish | Paste this device's own code → *Check the code* | The plan says "Nothing new: this device already has everything in it." and still offers *Bring it over* | `MoveProgress.tsx:39-49` always renders the apply button | Hide the apply button (show *Done*) when the summary has nothing to add |
| TEC-09 | Exam results copy | Polish | The TEC-01-style timed run in `exam.cjs`: 16 answered, 1 after time | The summary says "Answered 16, correct 11" while the score counts the late row as a blank; only the late note reconciles them | `resultsSummaryLine(result.results)` ignores `late` | Say "correct 11 (1 after time)" |
| TEC-10 | Test harness | Minor | Read `playwright.config.ts:7` (`E2E_PORT ?? 4321`) and `:43` (`reuseExistingServer: !CI`) | A plain `npx playwright test` reuses whatever listens on 4321, which is the **user's** server (possibly an old build, rate limit on), and reports its results as the suite's | Port default collides with the user's dev port | Default to a dedicated port (e.g. 4391), or set `reuseExistingServer: false` |
| TEC-11 | Local servers | Minor | Start a second `wrangler dev` from `apps/web` while another agent's runs | The second one dies: `SQLITE_BUSY (SQLITE_BUSY_RECOVERY)`, "The Workers runtime failed to start". Fixed with `--persist-to <own dir>` | All instances share `apps/web/.wrangler/state` (the D1/rate-limit sqlite) | Add `--persist-to` to the agent briefs and the Playwright `webServer` command |
| TEC-13 | Practice, two tabs | Minor | Open `/p/o-0003` in two tabs. Tab 1 answers wrong (retry offered); tab 2 then answers | Tab 2 gets a fresh first try ("✕ Not quite." on what is really the second miss, answer not shown); each tab logs its own attempts and the last write wins `card:o-0003` | The card is read only on mount (`AnswerBox.tsx:108-146`) | Re-read the card on `visibilitychange`/focus before grading, or listen on a `BroadcastChannel` |

### Checked and fine (no finding)

- Rate limit: 30 requests, then 429 with API headers and `Retry-After: 60`; the client's 429 copy is plain
  words. A spoofed `CF-Connecting-IP` gets a new bucket in `wrangler dev`. That only matters off Cloudflare:
  every LAN client of a `wrangler dev --ip 0.0.0.0` server without the header shares one `noip` bucket
  (`grade.ts:217`), which is worth knowing for classroom LAN tests.
- `/api/grade/` still answers the platform's 308 (known, GRD-B-13).

### Not confirmed (cut short by the mid-audit rebuild; re-check)

- In one transfer run, after *Bring it over* on device B, the status line stayed empty, with no error and no
  plan, and B's own newer card was kept. The scripted re-check hung on a page whose markup was changing
  under it (**changed during audit**), so this is unverified. At HEAD, `MoveProgress.tsx:145` does set the
  status.
- Code reading only: *Download a backup* and *Ask the browser to keep my data* (`StorageStatus.tsx:106-128`)
  have no `try/catch`. With storage blocked they would throw an unhandled rejection and show nothing.
  "Saved <file>." is shown even if the user cancels the download.
- Before hydration (slow phones), the SSR'd answer `<form>` with no `action` submits as a GET (`?answer=B`)
  and reloads the page. This wasn't driven in a browser.

## 4. Gaps in automated coverage

| Gap | Proposed test |
|---|---|
| Offline exam with the SW active (TEC-01) | `round-b`-style spec with `serviceWorkers: 'allow'`: visit, `setOffline(true)`, start, answer, reload, expect the draft rows |
| Missing lazy chunk / deploy skew (TEC-02) | `page.route('**/_astro/local.*.js', 404)` before the first write; expect either a saved result after the route is lifted and the page reloaded, or a visible "not saved" notice |
| Two tabs on one exam and one card (TEC-03, TEC-13) | Two pages in one context; assert no rows are lost and both graded sheets are kept |
| `/problems` offline (TEC-04) | After SW install and a visit to `/`, go offline and load `/problems`; expect rows or an explicit offline message |
| Reveal *Cancel* focus (TEC-05) | Extend `focus.spec.ts`: after Cancel, `activeElement` is the trigger |
| 4-digit integer on `/p` (TEC-06) | Fill `1000`, expect the range error and no grade request |
| Storage blocked (TEC-07) | `addInitScript` making `indexedDB` throw; check the exam page notice and the transfer-code message |
| Rate limit in the browser | A spec against a server without `TRAINER_RL_OFF` (own port): 31st submit shows "Too many tries…" and keeps the answer |
| "Nothing new" import (TEC-08) | Self-import in `round-b.spec.ts`; expect no apply button |
