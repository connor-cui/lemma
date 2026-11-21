# M2 web implementation

Date 2026-11-19. Owner: web. Implements the "Web" section of `docs/m2/CONTRACTS.md`, built against the
pipeline's real generated data (`npx tsx tools/import/src/build.ts` on `fixtures/content`, which now has
the synthetic Tier C exams `amc10-1999z`, `aime-1999z` and `imo-1999z`).

## What was built

### Tier C problem pages (`/p/<exam_id>-<n>`)
- `src/pages/p/[slug].astro` renders Tier O and Tier C from one template. Tier C gets its exam in the
  breadcrumb and H1 ("1999 AMC 10Z #3"), Prev/Next inside its exam, the exam's difficulty, and the
  attribution line from the build ("© MAA · from the AoPS Wiki").
- The answer panel is the same `AnswerBox` with two new props: `hintLevels={0}` (no hint ladder, no H key
  hint) and `solutionUrl` (the problem's `source_url`): once resolved, "Solution on AoPS ↗" replaces
  *Show our solution*. Retry before reveal, the saved card and the two-tab rules are unchanged.
- Proof problems get `SelfAssess` (Not tried / Idea / Solved / Written up), stored as
  `assess:<problem_id>` through the saver, plus the AoPS link. Nothing is graded.

### Shuffler (`/shuffle`)
- `src/pages/shuffle.astro` embeds a compact pool of every exam problem (exam row + per-problem
  `[exam, n, topicMask, d×100, hasText, dupKey]`); `src/lib/shuffle.ts` is the pure core (unit-tested in
  `apps/web/test/shuffle.test.ts`); `src/islands/Shuffler.tsx` is the island.
- Filters (contest multi, year range, problem-number range, topic, difficulty range, "Only problems with
  text" on by default, "More of what I missed") live in the URL (`?c=amc10,aime&y=2010-&n=1-10&t=…&d=…&
  text=0&miss=1`, `history.replaceState`).
- Queue: a seeded Fisher–Yates order (mulberry32, seed per device, mixed with a hash of the filters) served
  without repeats until the pool is exhausted; then the next round, never opening with the problem just
  shown. Only seed, round, position, the ids served this round, streak, best and misses are stored
  (`settings shuffle:state`, through the saver). "More of what I missed" serves a miss or skip with
  probability 0.35 per draw.
- Dedupe of AMC 10/12 shared problems: the build's `statement_hash` (present on Tier C records), else
  `dup_of`, else a SHA-256 of the rendered statement + choices. The AMC 10 copy is kept.
- Each problem: source line ("1999 AMC 10Z #7") as the focused H2, the statement, plates and choices
  fetched from the problem's own `/p/` page (DOMParser; the service worker caches every page fetched, and
  the next queued problem is fetched ahead, so seen and queued problems work offline; an uncached one
  offline says so and offers another), the same `AnswerBox` (retry before reveal, card saved), Skip /
  Next, a streak (+1 on a solve, reset by a final miss or a reveal, skip leaves it) and Best.
  Problems without text on the site (filter off) show A–E or the 0–999 field with "Read it on AoPS ↗".
- Keys: A–E, Enter (submit, or Next once resolved), N next, S skip; never in a text field.

### Split-screen mock exam (`/exams/<contest>/<exam>` when `has_text`)
- A separate island, `src/islands/SplitExam.tsx`, wraps the M1 `AnswerSheet` and hands it a `split`
  hook object (a function prop, never serialized); its children are `QuestionPanel.astro` panels (one
  per problem: build-time KaTeX statement, `DiagramPlate` for raster or SVG figures on the C20 light
  plate, the /p choice cards or the AIME field). Timer, pacing, two-tab drafts, Undo, submit, scoring and
  `ResultsView` are the unchanged M1 code paths; only the running view is new
  (`src/islands/SplitView.tsx`). M1 answer-sheet pages keep the plain `AnswerSheet` island and never
  download the split view.
- Left: one question; ← and → on both sides of "Question 7 of 25", a Flag toggle, "Clear my answer".
  Right (≥ 840 px wide and ≥ 480 px tall; 65/35 from 840, a 340 px rail from 1200): a sticky,
  stationary list in two columns (13 + 12 AMC, 8 + 7 AIME), 30 px rows: number (jumps), the chosen letter
  (opens a small A–E/Blank picker; letters and Backspace typed on the row answer it directly) or the AIME
  field itself, and a flag. Blank rows show a dashed "–"; the current row is filled with the 3 px ink bar.
  Summary: "n answered · n blank · n flagged".
- Below 840 px (and phones in landscape): a sticky bottom bar (Prev · "Q 7/25 · 7 blank" · Flag · Next);
  the chip opens a modal bottom sheet of 48 px tiles (5 × 5, AIME 5 × 3) showing letter and flag.
- Keys (only from the page body or inside the exam; never with a dialog open): ← → move (also on a choice
  radio, where ↑ ↓ still move between choices; off while any text field, such as the AIME box, has
  focus), A–E answer the current question (or the focused list row), F flags.
- Flags and the current question are kept per run in `settings split:<exam_id>` (matched to the run's
  `started_at`, owned by SplitExam), so a reload restores the question shown, the flags and (as before)
  every answer.
- On Start the exam scrolls to the top of the screen; while it runs the page breadcrumb is hidden (the top
  bar stays).
- Zoom for plates that arrive after load: DiagramPlate's script now delegates its clicks from the
  document (same behaviour, also works for the panels mounted at Start); the shuffler, which has no
  DiagramPlate on its page, uses the same logic from `src/lib/zoom.ts`.

### Proof exams (USAMO, USAJMO, IMO)
- `src/islands/ProofExam.tsx`: Day 1 / Day 2 (3 + 3), a 4.5 h timer per day (untimed option), the same
  split layout with self-assessment chips in the list (and under the question), End Day confirm, then a
  summary with each self-assessment and "Solution on AoPS ↗". Kept in `settings proof-exam:<exam_id>`;
  every mark also goes to `assess:<problem_id>`, so the problem page and the shuffler agree.

### Navigation and the rest
- Top bar: Shuffle · Exams · Problems · About (About hides below 480 px; it is in the footer). Landing
  secondary action "Try a problem" → "Shuffle problems" (the specimen keeps "Try this problem ›").
- `/exams` lists proof contests; cards for text exams add "Problems on screen"; proof cards read
  "two days of 4.5 hours". `/problems` loads the families the build lists (taxonomy `families`), decodes
  variant codes from taxonomy (`z`), and links `hasText` rows (flag bit 16) to their `/p/` page.
- Footer legal line: once Tier C text is published it says the problems are © MAA (IMO © IMO) from the
  AoPS Wiki, instead of "This site hosts no MAA problem text."
- Styles: `src/styles/m2.css` (imported after components.css), tokens only, light and dark, forced
  colours, reduced motion and transparency.
- JS budget script now also budgets `/shuffle`. A Rollup `manualChunks` rule (astro.config.mjs) keeps the
  storage helpers (saver, persist, tabsync, idb-read, sheet, api, SaveNotice) in one `store` chunk: with
  the new islands Rollup had split them into seven small chunks and the M1 exam page went over the
  perf.spec transfer budget (33.9 KB at HEAD → 37.3 KB; now 30.9 KB).
- `public/_headers`: `/d/*` forced `Content-Type: image/svg+xml`, so every PNG/GIF figure failed to
  decode. The type now comes from the extension (SVG still `image/svg+xml`, csp.spec checks it).

## Deviations and notes
- **List rows answer through a picker, not five bubbles.** Five bubbles per row don't fit two columns in a
  340 px rail at ≥ 24 px targets, and one column of 25 doesn't fit 768 px tall. The row shows the chosen
  letter; clicking it opens A–E/Blank, and typing a letter on the row answers it. The open picker covers
  neighbouring rows, so that one axe state skips `target-size`.
- **Phone sheet is modal** (`<dialog>`), not the nonmodal sheet the research sketched: Escape/Back close
  it and focus returns; tiles jump, answering stays in the question view (keeps the keyboard off the
  sheet).
- **No attempt log for proof problems**: the log schema (`packages/`) has no `proof` format; only
  self-assessment is stored.
- **Tier C pages are not in the sitemap** (rights caution; the sitemap only exists with a real site).
- **AnswerBox fix**: the 500 ms double-tap guard started at 0, so *Try again* pressed within half a second
  of a reload was ignored (`performance.now()` starts at page load). It now starts at −∞.
- Coordinator notes handled: `Exam.key_grade` is `string | null` (proof exams); raster `/d/*.png|gif`
  figures render on the light plate (the `_headers` fix above) and are covered by plate.spec (raster
  figures skip only the SVG label measurement) and an m2-pages dark-plate test.
- Contract shapes matched what the pipeline shipped (`tier`, `exam_id`, `n`, `source_url`,
  `statement_hash`, `has_text`, `hasText` flag bit 16, families `usamo/usajmo/imo`, variant `z`). One
  difference: Tier C exams have `links: null`, so the shuffler takes each problem's solution link from its
  page's attribution link (`source_url`).
- Offline for the shuffler is by design (SW caches fetched pages) but not covered by e2e: the suite runs
  with service workers blocked.

## Tests
- `npx vitest run`: 811 passed (web: 169 + 9 new shuffle-core tests in `apps/web/test/shuffle.test.ts`).
- `npx tsx tools/scripts/typecheck.ts`: all ok. `npx biome check .`: clean.
- Build + `scripts/check-dist.ts`: static scan OK (219 files). `scripts/js-budget.ts` (gz, up front):
  `/exams/amc10/1999z` 30.5 KB, `/exams/imo/1999z` 18.4 KB, `/exams/amc10/2023a` 26.1 KB, `/p/*` ≤ 21.2
  KB, `/shuffle` 27.7 KB (all ≤ 35 KB). Transfer measured perf.spec-style (headers and idle chunks
  included): M1 exam 30.9 KB, `/shuffle` 33.1 KB (the storage code loads on the first action, not at
  open), split exam 37.3 KB (not in perf.spec's page list; up-front gz is 30.5 KB).
- Chromium full suite: **298 passed, 1 skipped** (pre-existing skip). New: `split-exam.spec` 9,
  `shuffle.spec` 5, `proof-exam.spec` 2, `m2-pages.spec` 7 (Tier C page, nav, axe light+dark on every new
  page and state, no horizontal scroll 320–1920, raster plates in dark).
- WebKit: the M1 cross-engine set 122 passed + 1 timeout in `visual-system` "text sizes at 1280" that
  passed on rerun (load flake); the M2 specs are added to `CROSS_ENGINE` and pass in WebKit (one
  phone proof test timed out once under load, passed 3/3 on repeat; hardened with an enabled check).
- Updated existing tests for the new fixture data only: bank unit + e2e and the a11y `/problems` case
  are pinned to the M1 exams (`y=2000-`), brand's exams-index count reads exams.json (proof exams have no
  key), plate.spec skips SVG label measurement for raster figures.

## Screenshots
`docs/m2/shots/` (git-ignored): exam-1280, exam-1280-dark, exam-1024, exam-768, exam-aime-1024, exam-aime-raster-1280,
exam-390, exam-390-sheet (dark), results-1280, proof-1280, proof-summary-1280, shuffle-1280,
shuffle-retry-1280, shuffle-390 (dark), p-tierc-1280.

## Round 2: question pages, formats, labels, scale (user request, 2026-11-19)

**Statement first, answer directly underneath.** Tier C `/p/<id>` pages and the shuffler use
`.problem-layout.is-stacked`: one column at the reading measure at every width, the statement and its
figures, then the answer area (no side panel). The split exam's left pane already read that way. Tier O
originals keep the M1 split (statement | answer panel), because visual spec §4.2 and layout.spec still bind
it; say if they should stack too.

**Never a bare row or a fake.** A problem without text (Tier B in the shuffler with "Only problems with
text" off, a Tier C record with an empty statement, a proof exam with no imported text) shows
"Statement not available — read it on AoPS ↗" with the problem's AoPS link. Letter-only AMC choices no
longer print "Choice A". An mc5 record with no imported choices still gets A–E.

**Input follows the format** (`src/lib/formats.ts` `answerKind`): `mc5` → A–E choice cards; `int_0_999`
→ the 0–999 field with "* Answer is an integer from 0 to 999 (leading zeros optional)" under it
(validation unchanged; the field's label stays "A whole number from 0 to 999"); `proof` →
self-assessment; anything else → `FreeAnswer` (free text kept on this device as `free:<id>`, with a short
note and the AoPS link; exams in such a format list their problems instead of a sheet).

**Labels.** "1999 AIME (synthetic) #4" / "2019 AMC 10B #17" on the split exam's question header
(`q-label`), the shuffler's source line, the exam cards and the bank rows. The bank and the shuffler build
labels from the id and take the exam's own label from a small map wherever it differs.

**Scale** (checked on a scratch build of 402 exams / 6,587 problems / 1,300 with text; the real import
hadn't landed when this was done, so rerun once it does):
- `/shuffle` no longer embeds the pool. It fetches the bank index (one immutable, SW-cached file per
  family, the files `/problems` reads) and the page adds only labels/formats that differ, AoPS link
  templates and the AMC 10/12 duplicate groups (one JSON string prop). Scale HTML: 47 KB (8.7 KB gz).
  Seen-count is a Set lookup (it was O(n²)).
- `/exams`: contests with 12+ exams are split into decade disclosures (newest open) under a heading with
  the count and year range; one `ExamStatuses` island fills every card's status from two IndexedDB reads
  (was one island per card). Scale HTML 245 KB (11 KB gz).
- `/problems`: unchanged paging (50 a page), per-family index fetch.
- Timings at 412 px with 4× CPU slowdown on the scale build: shuffler first problem 3.6 s (all family
  files + its page), skip → next 0.7 s; bank rows 1.2–1.5 s, bank filter 1.1 s; exams index 0.8 s; exam
  page ready 1.3 s. Build: 44 s, 1,860 static files.
- JS (gz, up front, fixture build): `/shuffle` 31.6 KB, split exam 30.7 KB, M1 exam 26.2 KB, `/p` 21.2 KB,
  `/exams` 13.6 KB, `/problems` 21.6 KB.

**Tests added:** m2-pages "question layout and inputs" (statement-above-answer at 1280 and 390 on /p and
the shuffler; the AIME note on /p, the split exam and the shuffler; the label header; the no-text fallback
with its AoPS link; labels in bank rows and exam cards). Shuffle unit tests now build the pool from bank
rows (`entriesFrom`).

**Every contest the importer knows** (content-schema `eras.ts`: AJHSME, AHSME and ten short-answer
tournaments besides AMC/AIME/olympiads): labels, the exams index, the bank facets and the shuffler accept
them (`routes.ts` `CONTEST_ORDER`/`CONTEST_LABEL`). Timed, scored exam runs stay with the contests core
scores (AMC 8/10/12, AIME; `SCORED_CONTESTS`) and the proof olympiads; any other exam page lists its
problems, each opening on its own page with the input its format needs (A–E for AHSME/AJHSME; the
free-text field for tournaments' `mixed` answers). Problems without text in that list show the AoPS
fallback. The meta line names © MAA / © IMO only for those contests. The shuffler reads each problem's
input from its own page, so a per-problem format beats the exam's.
**Open item for the coordinator:** whole-exam scoring for AHSME/AJHSME needs core's `CONTESTS` and
`officialScore` to know them (packages/, not mine); until then their exam pages are problem lists.

## Round 3: the real library (16,811 problems with text, 1,268 exams)

**File budget.** The first real build had 19,433 files (limit 18,000; Cloudflare allows 20,000). Now
**9,282** files, without raising the limit:
- Tournament rounds (HMMT, PUMaC, SMT, BMT, CMIMC, CMM, CMWMC, DMM, MMATHS, GiM: 9,611 problems in 861
  rounds) show every problem on the round's exam page, statement first and its answer (free text, or
  self-assessment for `open`/`proof`) under it, at `/exams/<contest>/<round>#question-<n>`. No /p pages
  for them (`routes.ts` `INLINE_CONTESTS`, `textProblemPath`).
- Duplicates (`dup_of`, 541 outside tournaments) have no page; `/_redirects` (built from
  `src/pages/redirects.txt.ts`, renamed by the build hook) sends `/p/<dup>` to the canonical page with a
  301 (541 rules; the static-rule limit is 2,000).
- `/p` pages left: about 6,700; exams 1,268; figures 1,196.
**Hook order.** The precache step runs before the budget check (integrations order), so a budget failure
can't leave sw.js with its marker. The precache list is the shell's chunks and the bank index only
(57 files) and the build fails above 400.
**check-dist** is one pass: each file read once; key entries found through quoted ids and a Set of key
ids; answer lists through candidate runs (10+ letters A–E, 10+ comma tokens) checked against a Set of
list forms; solution text through 8-word shingles started only at words that begin a secret shingle.
Real dist: **31 s** (was 28 min and a crash). It also fails on a precache list over 400.
**Unit tests** read fixture data from their own scratch build of `fixtures/content`
(`apps/web/test/fixture-data.ts`, the import tool's `scratchBuildPaths`), never from
src/data/generated: 844 vitest tests pass with the real library in place.
**Ids for tournament rows.** The bank tuple can't encode a round, so `/idx/<version>/rounds.json`
(exam_id → problem_idx list, generated by `src/pages/idx/[v]/rounds.json.ts`) lets /problems and /shuffle
name and link those rows.
**Formats** from the contract: `open` is self-assessed (like `proof`); `int` and `expr` get the
free-text field (not graded here; `EXTRA_KEYS` grading would need the Worker API to accept them).
**Scale numbers (real build):** `astro build` 119 s; dist/client 363 MB, 9,282 files; check-dist 31 s.
HTML: /exams 810 KB (26 KB gz; contests with 12+ exams grouped by decade, 60+ by year, newest open),
/shuffle 180 KB (21 KB gz; no pool in the page), /problems 96 KB (13 KB gz), an AMC exam page 282 KB
(22 KB gz), a tournament round 67 KB (10 KB gz), a /p page 42 KB (9 KB gz). problems.json (135 MB) is
build-time only: no client chunk contains it (largest client chunk is the lazily loaded storage code,
114 KB).

**apps/web always holds the real library.** The e2e suite runs against a separate fixture site:
`npx tsx e2e/build-fixture-site.ts` copies apps/web into `.e2e-web/apps/web` (git-ignored; node_modules,
packages and fixtures through junctions), runs the fixture content build there (`scratchBuildPaths`),
builds and scans it; then `E2E_WEB_DIR=.e2e-web/apps/web E2E_PORT=4930 npx playwright test`. The specs
read generated data through `WEB` (e2e/fixtures.ts), and playwright.config's webServer uses that dir.
**The user's :4321 server** (wrangler dev) doesn't see a rebuilt dist/client when its file watcher has
failed (EBUSY on Windows): pages 404 until it reloads. Touching `dist/server/entry.mjs` after a build
makes it reload without stopping it; I do that after every real build.
**Offline:** set aside per the user; the precache list stays at the shell's 58 chunk/index files.
**Solution links** read "Solution on AoPS ↗" only for AoPS URLs, else "Solution at the source ↗"
(tournaments link their official problem sets).
