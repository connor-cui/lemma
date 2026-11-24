# Diagnostic: technical QA

Date: 2026-11-24. Build under test: `apps/web/dist` as found (real library, pool `/idx/vcb0c7e3317/diagnostic.json`,
3,846 rows), served by `LEMMA_LOCAL=1 node tools/scripts/serve.mjs` on :4321 (rate limit on, local D1). Headless
Chromium (Playwright from `@playwright/test`), one browser at a time, at 1280×800 and 390×844, plus 800×600, 1024×700,
900×1000 and 320×568 where noted. Scripts are in the session scratchpad (`diagqa/s1.mjs` … `s15.mjs`). No source was
edited. The server and every browser were stopped at the end, and the screenshots and outputs were deleted.

## 1. Summary

The diagnostic works end to end on the real pool. Baselines and retests assemble correctly: 25 items, the right
formats and bands, 10 targeted items on a retest, and no overlap with earlier diagnostics or attempted problems
across three retests. Grading is one `/api/grade` batch with `reveal:false`. The 429 backoff (10/20/40/60 s) and
"Try grading again" keep the answers. Timer expiry auto-submits, and reload resumes the test. Every number on the
results page matched an independent recount. The progress page, backup file and transfer code all carry
diagnostics. There were no console errors, no failed requests, no requests to other hosts, and no horizontal
scroll at 390 or 320 px.

What's wrong:

| Rank | ID | Issue |
|---|---|---|
| **Major** | DQ-01 | Two tabs on one test: the second tab brings the finished test back and **overwrites the graded result** (a right answer was replaced by "I don't know"). |
| **Major** | DQ-02 | Desktop test layout: the page H1 stays in place, so the test frame is 112 px taller than a 1280×800 window. "I don't know", "Next question" and Clear start below the fold, and there are two scroll areas (window 353 px, and the question pane). |
| **Major** | DQ-03 | A timed test left alone (tab closed, nothing answered) auto-submits on return as a full diagnostic: a 0-right retest, a "drop" on progress, 25 pool items used up, and a targeted block aimed at problems never tried. |
| Minor | DQ-04 | The "Submit test needs two clicks" report was **not reproduced** in 30+ probes (details in §4). Two layout factors that make it plausible are named. |
| Minor | DQ-05 | AIME field silently rewrites input: `12.5` becomes `125`, `-5` becomes `5`, `1000` becomes `100`. The problem page keeps `12.5` and validates it instead. |
| Minor | DQ-06 | Ask Lemma comes back while the test is grading or "isn't graded yet". |
| Minor | DQ-07 | The "Your last diagnostic" card shows a negative rating (`-0.3`). Progress shows the same test as `0.0`. |
| Minor | DQ-08 | Pool exhaustion: forms shrink silently (to 5 AIME items after about 125 retests). With nothing left, the error says "Check your connection". |
| Minor | DQ-09 | "Practise near your level (D 1.7–3.0)" but the button links `d=1.5-3`. The text uses the overall rating, the link uses the subject estimate. |
| Minor | DQ-10 | Progress chart and subject table: same-day tests get identical x labels ("Nov 24" ×4). |
| Minor | DQ-11 | Content: about 26 contest files lost a currency `$` (12 of them certain, with cents amounts). Current importer code does not strip `\$` inside math, so the loss is upstream (§6). |
| Polish | DQ-12 | Import plan says "50 answers and 3 other saved items" and doesn't mention diagnostics. 429 `Retry-After` is ignored. |

### Suite results

- `npx vitest run` (repo root): **45 files, 952 tests, all passed** (18.8 s).
- `npx playwright test --project=chromium`: **not run.** The E2E suite needs the fixture site in `.e2e-web/`, which
  doesn't exist (`npx tsx e2e/build-fixture-site.ts` does a full content and Astro build). On this 6 GB machine,
  with the :4321 server and a browser already running (about 400 MB free; two headless renderers crashed with
  "Target crashed" during this session), I didn't build it. `e2e/diagnostic.spec.ts` was read, not run.

## 2. Flow matrix

| Flow | 1280×800 | 390×844 | Notes / script |
|---|---|---|---|
| Landing CTA "Find your level: 25-question diagnostic" → /diagnostic; nav "Diagnostic" `aria-current` | works | works | s1, s14 |
| Baseline timed: 75:00 clock, 21 MC + 4 AIME, bands EEEEEE MMMMMMMMM HHHHHH AAAA, subjects 7/7/5/6 | works | works | s1 |
| Baseline untimed ("Untimed" in header) | works | works | s9, s11 |
| Source hidden during test (no attribution, no "AMC/AIME" text in the question) | works | works | s1 |
| Keyboard: A–E answer (also with a radio focused), F flag, ← → move (radio arrow keys don't change the answer) | works | n/a | s1 |
| Flag (header / bottom bar), tile shows flag, sheet summary "1 flagged" | works | works | s1, s14 |
| Back/forward between questions, tiles, phone sheet jump (focus to heading) | works | works | s1, s14 |
| AIME input: junk → blank; leading zeros (`0`+key) graded right; Enter → next question | works | works | s1 |
| AIME input `12.5` / `-5` / `1000` | **partly** (DQ-05) | same | s1 |
| "I don't know" toggle on/off; Clear; blank count | works | works | s1 |
| Confirm dialog text "20 answered, 4 "I don't know", 1 blank. 1 flagged…" | works | works | s1, s14 |
| Submit opens on first click (sticky header) | works in every probe (DQ-04) | works | s2–s7, s12 |
| Reload mid-test: same question, answers, flag, clock (1:04:59 → 1:04:57) | works | works | s1, s10 |
| Leave test via nav, browser Back: resumes; Forward/Back again | works | — | s13 |
| Timer expiry auto-submits (clock fast-forward), "timed, 75 min" | works | works | s10 |
| Reopen after deadline: auto-submits | works, but see DQ-03 | — | s10 |
| Discard (⋯ → Discard → confirm) clears `diag:run` | works | — | s11 |
| Grading: one batch, 20 items, `reveal:false`; response has `correct` only | works | works | s1, curl |
| 429 ×5: countdown 10/20/40/60 s, 5 calls, then "Too many tries…" + "Try grading again"; answers kept; reload resumes | works | — | s9 |
| 503 then 200: one retry after 10 s → results | works | — | s9 |
| No keys or answers in `diagnostic.json` (no "answer"/"solution") or `/diagnostic` HTML | works | — | curl |
| Results numbers: points, right/wrong/skipped, 4 subject cards, 25-row table, misses list = wrong + skipped | works (all matched recount) | works | s1, s11 |
| Retry a miss: wrong → "One try left"; wrong again → answer shown + "Show solution"; right → "Correct" | works | works | s11 |
| Show answer without trying (AIME): inline confirm "This counts as viewed…" | works | — | s11 |
| Show solution: KaTeX (11 spans, 0 `.katex-error`); figures in statements load | works | works | s11 |
| Shuffle links: `/shuffle?c=amc8,amc10,amc12,aime&t=nt&d=1-3` → 311 problems, 6 filters | works (text/link mismatch DQ-09) | — | s1, s11 |
| Retest 1/2/3 on the real pool: 25 items, 10 target + 15 core, 0 overlap with earlier diagnostics, 0 overlap with 1,923 marked-attempted problems, 0 duplicates | works | — | s11 |
| Targeted block reported separately ("1 of 10", "1 of 10", "6 of 10") = recount | works | — | s11 |
| Change verdict ("Within the margin… beyond ±1.1/1.2/1.3"), familiarity note | works | — | s11 |
| Pool exhaustion | **partly** (DQ-08) | — | exhaust.mts |
| Progress: empty state; 1 test (band rect); 4 tests (polyline, list, latest vs first) | works (labels DQ-10) | works | s11, s13, s14 |
| Settings: transfer code out → in (2 diagnostics arrive, home says "Take a retest"); second import "Nothing new" | works | — | s13 |
| Refused import: junk code, truncated code (clear messages) | works | — | s13 |
| Backup file download (36 KB, 2 `diag:res:`) → import on a fresh device → 2 diagnostics | works | — | s13 |
| Clearing data (IndexedDB deleted) → progress empty state | works | — | s13 |
| `?r=nonexistent` → home | works | — | s13 |
| Results Back/Forward (`?r=` ↔ home) | works | — | s13 |
| Ask Lemma hidden during the test | works | works | s1 |
| Ask Lemma during grading / grading error | **broken** (DQ-06) | — | s13 |
| Two tabs | **broken** (DQ-01) | — | s15 |
| Desktop test frame fits the window | **broken** (DQ-02) | n/a (phone layout fine) | s14 |
| Horizontal scroll at 390 and 320 (landing, home, test, results with an open miss, progress) | — | none (0 px) | s14 |
| Console errors / failed requests / other hosts | none in any run (only the deliberately mocked 429/503) | none | all |

## 3. Findings

### DQ-01 (Major): a second tab overwrites a graded result

**Repro (s15):** start an untimed diagnostic in tab 1. Open `/diagnostic` in tab 2; it shows the same test.
In tab 1, answer Q1 correctly (B), then Submit and confirm. Results show "1 of 25 right". In tab 2 (still showing
the test), click "I don't know". `diag:run` is back, with the same id and `responses[0] = "?"`. Submit in tab 2:
`diag:res:<id>` now holds `responses[0] = "?"`, so the right answer is gone and the stored result is wrong. Tab 2
also logs a second set of exam-sheet attempts.

**Expected:** a test that is already graded can't be resumed or re-graded. **Actual:** the last tab wins.

**Cause:** `Runner.tsx:67-77` `save()` writes the whole run from the tab's own state on every change. Nothing checks
that the run is still current. `Runner.tsx:260-262` writes `resultKey(run.id)` unconditionally, and
`Diagnostic.tsx` (load effect, around lines 66-80) resumes any `diag:run`, even one whose id already has a result.

**Fix:** before `save()` and in `submit()`, read `diag:res:<run.id>`. If it exists, stop and show "This test was
submitted in another tab" with a link to `?r=<id>`. On load, drop a `diag:run` whose id already has a result. Also
listen for a `BroadcastChannel('diag')` message on submit so open tabs stop at once.

### DQ-02 (Major): the desktop test frame is taller than the window

**Repro (s14, screenshot taken then deleted):** at 1280×800, start a diagnostic. Measured at scroll 0: the H1 spans
100–144, the sheet header 176–232 and `.split-body` 248–912, with the question footer (`.q-foot`: "I don't know",
"Next question", Clear, key hints) at 802–874. The viewport is 800 px tall, so the footer is off-screen. The window
scrolls 353 px, and the question pane also scrolls inside itself. At 800×600 and 1024×700 the header sits at
148/176 px until the window scrolls.

**Expected:** as in the split mock exam, the header sits under the top bar and the frame fills the window.
**Actual:** the page H1 ("Diagnostic") stays, and the frame overflows by the H1's height.

**Cause:** the mock exam hides its page head with `main:has([data-testid="split-exam"]) .exam-head`
(`styles/m2.css:1183`), and also changes main's padding and the header position (m2.css:1222, 1258, 1296). The
diagnostic's root is `data-testid="diag-exam"` (`Runner.tsx:365`) and its head is `.diag-head`, so none of those rules
match. `diagnostic.css:647` hides only the lede. The `.split-body` height (m2.css:1302) assumes the header sits
directly under the top bar.

**Fix:** in `diagnostic.css`, give `.diag-page:has([data-testid="diag-exam"]) .diag-head` the visually-hidden rules
from m2.css:1183. Then either extend the `main:has(...)` selectors in m2.css to `[data-testid="diag-exam"]`, or add
`split-exam` as a second testid hook. Add an E2E check that `.q-foot` is in the viewport at 1280×800.

### DQ-03 (Major): an abandoned timed test becomes a full diagnostic

**Repro (s10):** with Playwright's clock, finish a baseline, then start a timed retest and answer nothing. Close the
tab. Reopen `/diagnostic` 160 minutes later. It auto-submits with no grade request (nothing answered) and shows
"Retest 1 · timed, 75 min" with a full results page. A blank retest after a real baseline shows as "a clear drop"
(or "within the margin") on `/progress`. Its 25 items are now excluded for good, and the next targeted block aims
at 25 "mistakes" the student never tried.

**Cause:** `Runner.tsx:119-121` submits whenever the deadline has passed, whatever was answered. `gradeAll` returns all
`null` for an empty sheet (`Runner.tsx:206-208`), and the result is stored like any other.

**Fix:** if nothing (or almost nothing, say under 3 items) was answered at expiry, don't score it. Offer "Discard
this test" or "Start again", or store it flagged `incomplete` and leave it out of progress, the change verdict and
the targeted block. The docs' "past the deadline it submits" rule should get that exception.

### DQ-04 (Minor, not reproduced): "Submit test" needs two clicks

**Probes run** (all opened the dialog on the first click). These were real mouse down/up with event logging
(s2, s12), touch taps in mobile emulation (s7), and synthetic `showModal()` (s6). Viewports: 1280×800, 1024×700,
900×1000, 800×600, 390×844. States:
- scroll 0, scroll 40 (header not stuck yet), scroll halfway, scroll max;
- focus in the AIME field with an answer typed (blur on mousedown);
- focus on the `q-title` heading after Next or ←/→;
- right after clicking a choice card;
- after a wheel scroll over the question pane.

In every probe the button didn't move between mousedown and mouseup, and `elementFromPoint` at the button's centre
was the button.

**What the code shows:** `Runner.tsx:383-391` calls `showModal()` straight from `onClick`. Nothing in the diagnostic
handles pointerdown, outside clicks or focus in a way that could swallow it. Two factors make the reported symptom
plausible on a real device:
1. **DQ-02.** Until the window has scrolled about 124 px, the "sticky" header isn't stuck, and the page has two
   scroll areas. A click that lands while a wheel or trackpad scroll is still settling can end outside the button.
2. `html { scroll-padding-top: topbar + 56 + 8 }` (`base.css:15`) puts the whole sticky header inside the scroll
   padding. Chromium didn't scroll on focus there, but other engines may.

**Suggested:** fix DQ-02 first. Then add the E2E case from `critic-ux.md` S7 (800×600, AIME answer typed, scroll
halfway, one click, expect `#diag-submit-h` visible), in WebKit too, because the cross-engine list in
`playwright.config.ts` doesn't include `diagnostic.spec.ts`.

### DQ-05 (Minor): the AIME field silently changes what was typed

**Repro (s1):** on an AIME question, typing `12.5` gives `125`, `-5` gives `5`, `1000` gives `100`, and full-width
`０１２` gives `012`. In each case "Your answer: …" shows the changed number and it is graded. The same problem's
own page (`/p/<id>`) keeps `12.5` in the field and validates it (s15).

**Cause:** `Runner.tsx:166-171` (`onAnsInput`) strips every non-digit and slices to 3 characters. The split exam does
the same (`SplitView.tsx` `onQInput`).

**Fix:** leave the value as typed. Store only `/^\d{1,3}$/` values and show the problem page's inline error
("A whole number from 0 to 999") otherwise. At minimum, never merge digits across a `.` or `-`, and never truncate
a longer number.

### DQ-06 (Minor): Ask Lemma comes back during grading

**Repro (s13):** delay `/api/grade` by 4 s and submit. While "Grading your answers…" shows, the Ask Lemma button is
visible. The same happens on the "Your test isn't graded yet" screen, where the test can still be resumed.

**Cause:** `MathChat.tsx:16` looks for `[data-testid="diag-exam"]`. `Runner.tsx:295-319` replaces the whole test with
`data-testid="diag-grading"` while grading or after an error.

**Fix:** add `[data-testid="diag-grading"]` to `examRunning()`, or keep a `diag-exam` wrapper around the grading card.

### DQ-07 (Minor): a negative rating on the home card

**Repro (s13):** a diagnostic with 1 of 25 right. `/diagnostic` shows "Your last diagnostic … rating **-0.3**".
`/progress` shows "Latest 0.0" for the same test.

**Cause:** `Diagnostic.tsx:216` formats the stored `last.rating.mean` with `toFixed(1)` and doesn't use `fmtRating`,
which clamps to 0–10. It also uses the rating saved at submission rather than recomputing it.

**Fix:** use `fmtRating(scoreDiagnostic(scoredItems(last)).rating.mean)`, as Results and Progress do.

### DQ-08 (Minor): pool exhaustion

**Repro (`exhaust.mts`, the real pool through `assembleBaseline`/`assembleRetest`, each test marked seen):**
retests 1–100 are 25 items with 10 targeted. Subject balance drifts after about 75 retests (r75 has number theory 1,
r100 has combinatorics 1). r125 has 20 items, and from r126 every form is **5 AIME items** (the MC pool is used up,
with 700 AIME rows left). No notice says the form is short. With nothing left, `start.ts:47` throws
`'empty form'`, and `Diagnostic.tsx:114` shows "The problems couldn't be loaded. Check your connection". In the
browser, marking 1,923 of 3,846 problems as attempted still gave full forms with zero overlap (s11).

**Fix:** have `buildRun` return a reason. Show "You've seen almost every problem the diagnostic uses" when the pool
is exhausted, and "This retest is shorter (N problems)" when `items.length < 25`. Not urgent on the real pool.

### DQ-09 (Minor): practice range text doesn't match the link

**Repro (s1):** results say "Practise near your level (D 1.7–3.0)", but "Practise algebra" links `d=1.5-3`, and
the "Triangles" chip links `d=1.5-3.5`.

**Cause:** `Results.tsx:340` prints overall rating −0.5 to +0.75, unrounded. `Results.tsx:348` and `shuffleHref`
(`Results.tsx:45-49`) use the *subject* estimate rounded out to halves.

**Fix:** print the range each button actually uses, or build both from the same numbers.

### DQ-10 (Minor): same-day progress labels

**Repro (s11):** after four diagnostics on one day, the chart x labels and the subject table headers are all
"Nov 24" (`Progress.tsx:70`, `:151`).

**Fix:** label by "Baseline / Retest n", with the date in a tooltip or a second line. Add the time when dates repeat.

### DQ-11 (Minor, content): lost currency "$"

See §6.

### DQ-12 (Polish)

- The import plan reads "It brings 50 answers and 3 other saved items" (s13). Diagnostics are counted as
  "other saved items", including a `diag:run: null` record. Name them: "and 2 diagnostics".
- On a 429, `Retry-After` is ignored (`Runner.tsx:200-216` uses a fixed 10/20/40/60 s). Use the header when present.
- Points are out of 58/62/62/61 on different forms, so the progress list's "18 of 58" and "32 of 61" aren't
  comparable. The rating is; consider dropping points from the list.
- `t=nt` on /shuffle matches any problem with a number-theory *topic tag* (`lib/shuffle.ts` `topicFilterMask`), not
  the primary subject the diagnostic scored. That is fine for practice, but it differs from the subject card.
- Code review only (not exercised): the ⋯ menu (`Runner.tsx:392`) has no outside-click or Escape close, unlike
  `AnswerSheet.tsx:178-186`, and it stays open after "Jump to first blank".

## 4. Notes on what was checked and how

- **No leaks before grading:** `/diagnostic` HTML has no `"answer"`. `diagnostic.json` (116,814 B) has no
  "answer"/"solution" and contains only `[id, subject, D×100, flags, mask]`. No graded marks appear in the DOM
  during the test. The `/api/grade` reply with `reveal:false` is `{"problem_id","correct"}` only.
- **Results recount (s1):** right 14, wrong 6, skipped 5, points 31/58. The subject lines ("3 of 7 right · 7 of 16
  points · 2 skipped", etc.), 25 table rows, 14 "Right" and 11 misses all matched a recount from the stored run and
  the server keys.
- **Retest checks (s11):** 1,923 fake attempt records were put in IndexedDB first. Baseline: 0 of 25 overlap.
  Retests 1–3: blocks `{core:15, target:10}`, overlap 0 with earlier diagnostics, 0 with attempts (including the
  retried misses), 0 duplicates, AIME 3/2/2. The targeted score shown equalled the recount every time.

## 5. Gaps in automated coverage (proposed tests)

| Gap | Proposed test |
|---|---|
| Two tabs (DQ-01) | E2E: two pages, submit in one, act in the other; expect a "submitted in another tab" notice and an unchanged `diag:res`. |
| Desktop frame fits (DQ-02) | E2E at 1280×800 and 800×600: `.q-foot` and `.diag-rail` bottom ≤ `innerHeight` at scroll 0; H1 not visible. |
| One-click submit (DQ-04) | E2E in Chromium and WebKit at 800×600: AIME typed, scroll halfway, one `mouse.click` on `diag-submit`, dialog open. |
| Timer expiry and reopen after deadline | E2E with `page.clock`: fast-forward 75 min, expect results "timed, 75 min"; reopen past the deadline with no answers, expect a discard offer (DQ-03). |
| Grading backoff | E2E with `page.route` returning 429 ×5 under `page.clock`: countdown text, 5 calls, "Try grading again", answers kept after reload. |
| AIME input rules (DQ-05) | Unit/E2E: `12.5`, `-5`, `1000` are not graded as other numbers. |
| Ask Lemma during grading (DQ-06) | E2E: delayed grade route; Ask Lemma hidden. |
| Transfer and backup carry diagnostics | E2E: make code → new context → paste → `/progress` lists N; backup file the same. (The settings note claims it; no test checks it.) |
| Retest on a realistic pool | Unit: `assembleRetest` on the real `diagnostic.json` for r = 1..30 (25 items, 10 target, no overlap, every subject ≥ 4). The current unit test uses a synthetic pool. |
| Exhaustion message (DQ-08) | Unit: `buildRun` with everything excluded returns a reason; UI shows the exhausted-pool text. |
| Results/link consistency (DQ-09) | Unit on `Results`: the printed D range equals the first button's `d=`. |
| WebKit | Add `diagnostic` to `CROSS_ENGINE` in `playwright.config.ts`; the split exam already runs there. |

## 6. Content: lost currency "$" (read-only)

**Scan** (`diagqa/dollars.mjs`: all 17,037 problem YAMLs in `content/contest/**`, statement and choices). It looks
for a math span holding only a number, in a statement with money words, in a field with no `\$`, and skips numbers
followed by a unit word. 67 files kept an escaped dollar, all as `\$` in prose (e.g. `paid \$\(0.50\)`). The scan
found:

- **33 strong hits in 12 files:** cents-style amounts `\(x.yy\)` in a money problem. Of those, 8 files are
  AMC 8/10/12. They include amc12-2006a #9 (statement), amc12-2006b #14 (statement and choices), amc10-2013a #1
  and amc12-2011a #1 (choices), amc12-2004a #1, amc8-2003 #11, amc10-2003b #4 (an empty `\(\,\)` span survived
  where the `\$` didn't), ahsme-1996 #7 (statement), ahsme-1964 #9, ahsme-1964 #14 and ajhsme-1996 #10.
- **19 weaker hits in 15 more files:** an integer right after a money verb ("for", "costs", "pays", …). Most of
  these are false positives (counts of balloons, points and the like). Likely real ones include
  amc12-2014b #4 and ahsme-1961 #17.
- **Estimate:** about **12–20 files** (roughly 35–45 fields) truly lost a `$`. That is about 26 files flagged in
  total: amc12 10, amc10 4, amc8 4, ahsme 4, ajhsme 2, tournaments 2. Some flagged choices may never have had a
  `$` in the original (amc12-2011a #1's statement writes "dollars"). Check them against the saved source pages
  (not fetched here).
- **Diagnostic impact:** these AMC problems are in the diagnostic pool (amc12-2006a-9 is a pool row), so a student
  can meet a price without its dollar sign on a test.

**Where the `\$` goes:** not in the current `tools/import/src` code.
- I fed synthetic Trivial-style HTML through `parseTrivialProblem` (`diagqa/dollar-parse.mts`, run with tsx).
  a synthetic `\(\$1.00\)` comes out unchanged, and `\textbf{(A) } \$1.05 …` choices become `\(\$1.05\)`.
- `splitTexText` (`aops/parse.ts:220-243`), `trimSeparators` (`aops/tex.ts:232-256`) and `repairSource`
  (`trivial/repair.ts:229-258`) all keep `\$`.
- The only `$` removals in the import are:
  - `trivial/import.ts:382`: tournament *answers* only (`.replace(/^\$+|\$+$/g, '')`).
  - `trivial/repair.ts:135-136`: **inside converted tabular cells**, `cell.replace(/\$/g, '')` strips every `$`,
    including the `$` of a `\$`, which leaves a stray `\`. That is a real bug for money tables, but it doesn't
    explain these statements.
  - `aops/tex.ts:50`: `altToMath` for saved AoPS pages, which already guards a trailing `\$`.
- So the dollar was most likely already missing in the Trivial data set's own `$\$1.00$` → `\(1.00\)` conversion
  (or in an earlier importer version whose cache was reused). The raw data folder
  (`content-inbox/trivial/public/data`) isn't on disk to confirm.
- Side finding from the same run: a literal `\$4` in the HTML *prose* comes out as `\\\$4` (`escapeProse`,
  `aops/tex.ts:86`, escapes the backslash too). That renders as a backslash before the dollar, if the source ever
  has one.

**Suggested fix (not applied):**
1. Add an import or `check` rule (`packages/render/src/checks/source.ts` already warns on an unescaped `$`). Flag a
   math span that is only `\d+\.\d\d` in a statement with money words or a money-only choice set.
2. Re-import or hand-patch the flagged files from the saved AoPS pages (the `aops` path keeps `\$`), checking each
   against the original.
3. Fix `repair.ts:136` to remove only unescaped `$`.
