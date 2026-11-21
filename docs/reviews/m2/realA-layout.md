# Visual critique, real library, round A: layout

Date 2026-11-19. Lens: layout (grid, alignment, whitespace and density, rhythm, above-the-fold content, grouping, template consistency).
Build: `apps/web/dist` as delivered, served by wrangler on 127.0.0.1:5230, driven by headless Chromium (Playwright 1.65) at 390×844, 768×1024, 1024×768 (exam run), 1280×800 and 1440×900, light scheme (one dark pass of a problem page).
Screenshots: `docs/reviews/m2/shots/realA-layout/` (file names are `<page>-<width>-<scheme>[-full].png`; `-full` is capped at four screen heights).
Offline and the service worker are out of scope.

## 1. Verdict: 5/10

The grid and spacing system from the visual redesign hold up well. Every page shares the 1120 px well, left edges line up (x = 80 at 1280, 160 at 1440, 16 at 390), the top block rhythm is consistent, and the running AMC split exam fits all 25 rows on screen at 1024×768, 1280×800 and 1440×900. Problem pages on phones read cleanly.

What breaks is scale and template drift.
- **Phone overflow:** `/exams` scrolls sideways on a phone (the document is 1622 px wide at 390).
- **Index length:** the exams index is 26,813 px tall at 1280 (33 screens) and 44,333 px at 390 (52 screens), with cards that hold two short lines in 140 px.
- **Four exam templates:** an exam page can be one of four unrelated templates, and the IMO/USAMO one leaves the left 60 % of the page empty.
- **Single-column desktop:** every real problem page and the shuffler are one 622 px column on desktop, with the right 44 % of the well empty and Submit at y = 1162 on a 800 px screen.
- **Running-exam chrome:** the running exam spends 240 px (30 % of 800) on chrome before the question, so choice E of a four-line Q1 is off-screen at 1280×800 and 1024×768. Once the page scrolls, the "stationary" answer list slides under the sticky header.

## 2. Problems, worst first

### LAYOUT-RA-01 · Critical · `/exams` scrolls horizontally on phones
- **Where:** `/exams`, 390×844 (`exams-390-light.png`).
- **Measured:**
  - `document.scrollWidth` = 1622 at a 390 viewport, and `window.scrollTo(300,0)` scrolls to 300.
  - The cause is `ul.segmented`: `display:inline-flex`, `overflow-x: visible`, 19 items ("AMC 8 … GiM"), 1606 px wide.
  - The labels "AMC 8", "AMC 10" and "AMC 12" also wrap to two lines inside their pills (60 px tall pills next to 44 px ones).
- **Spec broken:** layout-spec §8 "No horizontal scroll from 320 to 1920 px". Visual-spec §4.4 assumed a two-item segmented control. With 19 contests it is the wrong control.
- **Benchmark:** Apple's product-category strips and Linear's view tabs scroll *inside* their own track (`overflow-x:auto`, `scroll-snap`), never the page.
- **Fix** (`apps/web/src/pages/exams/index.astro` markup and its `.segmented` rule in `apps/web/src/styles/components.css`):
  - Replace the 19-item pill row with three group jumps plus a `<select>`. The groups: "MAA (AMC 8 · 10 · 12 · AIME · AHSME · AJHSME)", "Olympiads (USAJMO · USAMO · IMO)" and "Tournaments (HMMT · PUMaC · …)".
  - Or at minimum: `.segmented { display:flex; max-width:100%; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none; }`, `.segmented a { white-space:nowrap; flex:none; scroll-snap-align:start; }`.

### LAYOUT-RA-02 · Critical · Exams index is 33–52 screens long; card density too low for 1,268 exams
- **Where:** `/exams` at 1280×800 (`exams-1280-light-full.png`, `exams-1280-hmmt.png`, `exams-1280-ahsme.png`) and 390 (`exams-390-light-full.png`).
- **Measured:**
  - Page height is 26,813 px at 1280 and 30,854 at 768, which is 33 and 30 screens. At 390 it is 44,333 px, which is 52 screens.
  - Sections start at AMC 8 y = 316, AIME 3136, IMO 7656, HMMT 13,660, GiM 26,240. A student looking for HMMT scrolls 17 screens.
  - Each exam card is 357×140 px and holds about 40 px of text (title + "25 problems · 75 minutes") plus a redundant "Open ›". That is 6 exams per 800 px screen.
  - There are 237 `<details>` decade/year groups. Their `summary` is `display:flex`, which removes the disclosure marker in Chromium, so "2010–2019 10 exams" reads as a heading, not a control. HMMT alone stacks 27 collapsed year rows at 60 px pitch (1,620 px of headings).
  - "Problems on screen" appears on some cards and not others in the same row, so card heights and rhythm vary (AHSME 1999 vs 1997).
- **Benchmark:**
  - The AoPS Wiki contest index uses one row per year, with the A/B/I/II variants as links on that row (about 28–32 px per year).
  - Apple's support "browse by product" pages use a dense grid of 2-line tiles about 72 px tall.
  - Linear's list views use 36–44 px rows.
- **Fix** (`apps/web/src/pages/exams/index.astro`, `apps/web/src/components/ExamCard.astro`, `apps/web/src/styles/components.css`):
  1. Switch to a **year table**: one 44 px row per year per contest, with the variants as compact link chips ("10A · 10B" / "Fall A · Fall B"; HMMT rows list rounds as chips: "Algebra · Geometry · Combinatorics · Guts · Team").
  2. At D/W, make it a two-column page: a sticky contest index in cols 1–3 (19 links, 32 px each, grouped MAA / Olympiad / Tournament) and the year tables in cols 4–12.
  3. Keep cards only for "In progress" / "Recent" exams at the top.
  4. Give `summary` an explicit chevron (`summary::before{content:"";…rotate on [open]}`) so collapsed decades read as controls.
  5. Show text availability as a single icon column, not an optional third line.
  - **Target:** the whole index under 6 screens at 1280 and under 12 at 390.

### LAYOUT-RA-03 · Major · Real problem pages and the shuffler leave 44 % of the desktop well empty, and Submit is two screens down
- **Where:** `/p/amc10-2019b-8` at 1280×800 (`p-amc10-2019b-8-1280-light.png`, `-full.png`), `/p/ahsme-1972-21`, `/shuffle` at 1440×900 (`shuffle-1440-light-full.png`).
- **Measured:**
  - Tier C pages use `.problem-layout.is-stacked` (`apps/web/src/pages/p/[slug].astro:138`). The statement and answers are one 622 px column (cols 1–7). Cols 8–12 (466 px) stay empty from y = 52 to the footer.
  - At 1280×800, choice A starts at y = 782 (18 px visible) and Submit at y = 1162.
  - On `/shuffle` at 1440×900, choice A is at y = 1020 and Submit at 1400. The 425×400 figure is not capped by `--fig-max-h`.
  - For comparison, the original `/p/o-0001` keeps the split: choice A at y = 224, beside the stem.
  - The source comment calls the stack "the user's rule for every question page", so I don't propose undoing it. But the layout-spec rule, "the student can see the whole problem (stem, figure and choices) and the main action without scrolling", now fails on most desktop problem pages. Layout-spec §2 and visual-spec §4.2 still describe the split for these pages.
- **Benchmark:** Brilliant and Khan Academy exercise pages stack question → answers too, but in a **centred** 640–720 px column with short answer tiles laid horizontally. Their Check button sits within one screen of the stem.
- **Fix** (keeps the stacked rule; `apps/web/src/styles/m2.css` `.problem-layout.is-stacked`, `apps/web/src/islands/AnswerBox.tsx` class hooks, `apps/web/src/pages/shuffle.astro`):
  - (a) When every choice's rendered width is ≤ 7rem (true for about 80 % of AMC choices: integers, short radicals), lay choices in one row: `.choices.is-compact{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--sp-2)}` with 56 px tiles. That saves 300 px (5×72 → 1×64) and puts Submit at about y = 860 → 560 on `amc10-2019b-8`.
  - (b) Put Submit on the same row as the result line, directly under the choices. Move "Show answer without trying" and the keys line below.
  - (c) Use cols 9–12 for the "About this problem" block (difficulty, curve, source, Prev/Next) as a sticky meta rail. Or centre the 7-column stack in the well (`grid-column: 3 / span 8`) so the page doesn't read as left-aligned with a void.
  - (d) Apply `--fig-max-h` in `/shuffle` as on `/p`.
  - (e) Update layout-spec §2/§8 and visual-spec §4.2 to record the stacked decision and the new acceptance check: "choice E and Submit on screen at 1280×800 for a ≤ 4-line stem without figure".

### LAYOUT-RA-04 · Major · Running exam: 240 px of chrome above the question; choice E off-screen; answer list slides under the header
- **Where:** `/exams/amc10/2023a` after *Start timed exam* (`amc10-2023a-run-1280-q1.png`, `-q11-scrolled.png`, `amc10-2023a-run-1024-*.png`, `amc10-2023a-run-390-q1.png`).
- **Measured:**
  - **Chrome above the question:** the page scrolls only the breadcrumb away. The H1 "2023 AMC 10A" (64–108), the meta line (126) and 44 px of air stay, so the sheet header sits at y = 168 and the question title at 270. On the 4-line Q1, choice E is at 788–852 on 1280×800 and 772–836 on 1024×768, so it is off-screen. On 390×844, choice D (748) sits under the bottom bar (788).
  - **List under the header:** after scrolling to the end (1024×768), the rail is at y = −9 and row 1 at y = 32, under the 52 px top bar and the 56 px sticky header (52–108). At 1280 row 1 is at y = 100, also under the header. The rail is `position:sticky` with top 116, but its containing block (`.split-exam`) is only as tall as the question (docH 1225–1245), so it gets pushed up. The contract's "stationary answer list" is stationary only while the page is not scrolled.
  - **Duplicate Submit:** "Submit sheet" appears twice, 400 px apart (header and rail).
  - **Clipped chip:** on the phone the bar chip clips its text: `scrollWidth` 140 > `clientWidth` 121 ("ǫ 11/25 · 25 blank" in `-390-q11-scrolled.png`).
- **Benchmark:** Bluebook (from College Board's public guides) gives the running test the whole viewport. A thin header holds the section name, timer and tools, the question pane and answer pane each scroll independently, and the page itself never scrolls.
- **Fix** (`apps/web/src/islands/AnswerSheet.tsx` start handler, `apps/web/src/styles/m2.css`):
  - While running at ≥ 840 px, make the split a fixed-height app frame: `.split-exam{height:calc(100dvh - var(--topbar-h)); display:grid; grid-template-rows:var(--sheet-header-h) 1fr}`. Use `.split-question{overflow:auto}` and `.split-rail{position:static; overflow:auto}`, and hide the page head (`.exam-head{display:none}` while `[data-running]`). Put the exam name in the sheet header ("2023 AMC 10A · 1:14:57").
  - That gives the question 692 px at 1280×800 instead of 560, and the list can never leave the screen.
  - Drop the rail's own Submit (keep the header's).
  - On phones, apply the same head-hiding, and let the chip shrink: `.split-chip{min-width:0;overflow:hidden;text-overflow:ellipsis}`, or shorten it to "11/25 · 25 ○".

### LAYOUT-RA-05 · Major · Four exam-page templates with different skeletons; the proof start page is half empty
- **Where:** `/exams/amc10/2023a` (`ex-amc10-2023a-1280-light.png`), `/exams/imo/2023` and `/exams/usamo/2019` (`ex-imo-2023-1280-light.png`), `/exams/ahsme/1985` (`ex-ahsme-1985-1280-light-full.png`), `/exams/hmmt/2015-february-algebra` (`ex-hmmt-1280-light-full.png`).
- **Measured:**
  - **AMC/AIME:** a "Questions" list in cols 1–8, with the start card in cols 9–12. The list header is at y = 312 and the card at y = 236, so they are 76 px out of line, against visual-spec §4.3 "top-aligned".
  - **IMO/USAMO:** **no question list at all** (`grep -c qp-item` = 0), although `/p/imo-2023-1…6` exist. Cols 1–8 are blank from y = 236 to 790 (736×554 px of nothing), and the page is 951 px tall. The brief says start pages "now list every question"; proof exams don't.
  - **AHSME (no timed run):** a white card of 30 identical blue links "1985 AHSME #n" at 49 px pitch, with no statement previews. The one missing problem reads "read it on AoPS AoPS ↗".
  - **HMMT round:** no start card or timer (meta still says "60 minutes"). Each problem repeats about 150 px of chrome: attribution, "YOUR ANSWER", a 310 px field, a two-line hint, and "Solution at the source". The problems have no dividers, unlike the AMC list.
  - A student moving between contests meets four different page skeletons.
- **Benchmark:** Apple's product pages keep one template per page type and vary content, not structure. AoPS's contest pages all share one "Problem n" list.
- **Fix:** define one exam-page skeleton in `apps/web/src/pages/exams/[contest]/[exam].astro`:
  1. Head.
  2. Aside (cols 9–12, top-aligned with the first content line): start card / timer card / "not timed yet" note, then sources and topics.
  3. Main (cols 1–8): the question list, with the same `.qp-item` row for every format. mc5 shows choices inline, int and proof show a one-line format note, tournament rows show the inline field.
  - For proof exams, render the 6 statements grouped "Day 1 / Day 2".
  - For AHSME without text, show the list with statements when they exist (most AHSME problems have Tier C records).
  - For HMMT, move the per-problem attribution to one line under the H1, and the "Type your answer…" hint into the aside once.
  - Align the list header with the start card (`align-self:start` on both, no `margin-top` on `.qp-head`).

### LAYOUT-RA-06 · Major · Bank at scale: the contest facet fills the rail, and the Topics column is empty
- **Where:** `/problems` at 1280×800 (`bank-1280-light.png`, `bank-1280-scrolled.png`, `bank-1280-light-full.png`), 390 (`bank-390-light.png`).
- **Measured:**
  - **Rail:** it is sticky and scrolls internally (716 px). The 19 contest checkboxes plus "Original problems" fill it from y = 248 to 720. Difficulty is at 936, Year at 1276 and Topic at 1368 (rail coordinates), so every facet after Contest needs a nested scroll.
  - **Topics column:** it is 424 px wide (cols 4.5–9) and shows nothing on 25 of the first 50 rows and "· figure" on the rest. Real problems have `topics: []`.
  - **Rows:** 52 px rows carry only "2026 AMC 8 #1" and a difficulty glyph, so a row says nothing about the problem.
  - **Phone:** every row on the phone shows a "Shown here" badge, which no longer distinguishes anything.
  - **Count:** "16816 problems" has no thousands separator.
  - **Lede:** "Past AMC and AIME problems to read from your own copy" no longer matches the library.
- **Benchmark:**
  - AoPS Alcumus and Brilliant list problems with a one-line statement preview.
  - Linear's filter rail collapses long option lists behind "Show n more" after 6–8 items.
- **Fix** (`apps/web/src/islands/BankFilter.tsx`, `apps/web/src/lib/bank.ts`, `apps/web/src/pages/problems/index.astro`):
  - Group the contest facet as MAA (8 items) · Olympiad (3) · Tournaments (10, collapsed behind "Tournaments (10) ▸"). Show 8 by default.
  - Replace the Topics column with a one-line, ellipsised statement excerpt (plain text, `--ink-2`, up to 90 characters). Hide the column header when no row has topics.
  - Make the column grid `11rem 1fr 9rem` (problem · excerpt · difficulty).
  - Drop the "Shown here" badge when every row is shown here.
  - Format the count with `Intl.NumberFormat`.

### LAYOUT-RA-07 · Minor · Landing hero is vertically centred, not top-aligned, and describes the old product
- **Where:** `/` at 1280×800 and 1440×900 (`landing-1280-light-full.png`).
- **Measured:**
  - The specimen card's top is at y = 148 and the overline at 236, so the text block is centred against the card (h1 at 256). Visual-spec §4.1 says "top-aligned", and the 88 px offset leaves a dead band above the H1.
  - **Copy:** the specimen is still original problem 1, and the copy says "Past AMC and AIME exams… Work from your own copy" and "Pick a past AMC or AIME". Nothing on the first screen shows the 16,811 problems, the 19 contests or the shuffler, apart from a secondary button.
- **Fix** (`apps/web/src/pages/index.astro`):
  - `.hero{align-items:start}`.
  - Add a band under the hero: a compact contest strip ("AMC 8 · 10 · 12 · AIME · Olympiads · Tournaments — 1,268 exams") linking to the grouped `/exams` from RA-02.
  - Use a real AMC problem with a raster figure as the specimen (the plate already handles them).

### LAYOUT-RA-08 · Minor · Sticky exam header lets content show through
- **Where:** running exam scrolled, 1280 and 390 (`amc10-2023a-run-1280-q11-scrolled.png`, `-390-q11-scrolled.png`).
- **Measured:** `.split-exam > .sheet-header` uses `background: color-mix(var(--paper) 88%, transparent)` plus `backdrop-filter`. In the Chromium capture the stem text ("will they be when they meet?") and "YOUR ANSWER" are legible behind the timer, so two text layers collide at the most-read spot on the screen.
- **Fix** (`apps/web/src/styles/m2.css:309`): use an opaque `background: var(--paper)` and a `box-shadow: var(--edge-top)` on the header. It is the timer's bar, and legibility beats translucency. This also goes away with RA-04's fixed frame.

### LAYOUT-RA-09 · Minor · Exam start page: large dead band between the head and the list on phones
- **Where:** `/exams/amc10/2023a` at 390 (`ex-amc10-2023a-390-light-full.png`).
- **Measured:** "About these sources" ends at about y = 700 and "Questions" starts at y = 800, a gap of about 96 px against the 48 px `--space-section`. The sources and topics `<details>` sit between the start card and the questions, so the first question starts at y ≈ 920, more than a full screen down.
- **Fix** (`apps/web/src/pages/exams/[contest]/[exam].astro`): on P/T, order the page as head → start card → Questions → sources/topics. Set `margin-top: var(--space-section)` on `.qp-head`, not section + h2 margins stacked.

### LAYOUT-RA-10 · Polish
- **Prev/Next cards:** on `/p` they have unequal widths (640 / 448 px at 1280; `p-amc10-2019b-8-1280-light-full.png`). Use two equal halves: `grid-template-columns: 1fr 1fr`.
- **Empty Topics row:** "Topics" in "About this problem" is a label with no value on every real problem. Hide it when empty.
- **AIME hint:** the AIME running question shows the format twice ("A whole number from 0 to 999" and "* Answer is an integer from 0 to 999 (leading zeros optional)"). Keep one.
- **Card label:** "Open ›" on every exam card repeats what the card (a whole-card link) already says. Remove it to save about 24 px per card.
- **Exam list labels:** each item is labelled "2023 AMC 10A #n" 25 times on its own exam page. Use "1", "2"… in a 40 px number gutter (like a booklet), which saves a line per problem (about 25×22 px).

## 3. Proposed system for this lens

**Page skeletons (one per page type, on the existing 12-column grid, 1120 well):**

| Page type | D/W (≥ 1024) | P (< 640) |
|---|---|---|
| Index (`/exams`) | Sticky contest index cols 1–3 (32 px links in 3 groups) · year tables cols 4–12 (44 px rows, variant/round chips) | Group select + year tables (52 px rows) |
| Exam start (all formats) | Question list cols 1–8 · aside cols 9–12 top-aligned with the list's first line | Head → start card → list → sources/topics |
| Exam running (≥ 840) | Fixed frame `100dvh − topbar`: 56 px header (exam name · timer · Submit), question pane `1fr` scrolls, rail 340 px scrolls, page never scrolls | Head hidden, question, 56 px bottom bar |
| Problem / shuffle (stacked) | Content cols 1–8 (or centred 3–10), meta rail cols 9–12 sticky (source, difficulty, Prev/Next) | Single column + action bar |
| Bank | Rail cols 1–3 (grouped facets, ≤ 8 visible options each) · list cols 4–12 (`11rem 1fr 9rem`, 52 px rows with excerpt) | 72 px rows with excerpt line |

**Density targets:**
- Exams index: ≤ 6 screens at 1280×800, ≤ 12 at 390×844.
- Bank: the first 3 facets on the first screen of the rail.
- Running exam: question title at y ≤ 130 and choice E on screen for a ≤ 5-line stem at 1024×768.
- `/p` stacked: Submit at y ≤ 800 at 1280×800 for a ≤ 4-line stem with no figure, or with a figure ≤ 288 px when choices are compact.

**Spacing:** keep the §2.4 scale. Add one rule: `section + section` never stacks with a heading's own margin, so only one `--space-section` applies.

**New acceptance checks for `e2e/layout.spec.ts`:**
- `/exams`: no horizontal scroll at 320–1920. `scrollHeight` ≤ 6 × innerHeight at 1280×800.
- Running split at 1024×768 and 1280×800: row 1 of the list is fully on screen after `scrollTo(0, 1e5)`.
- `/exams/imo/2023`: 6 statements rendered.
- `.split-chip`: `scrollWidth ≤ clientWidth` at 360 and 390.

## 4. Keep

- The 1120 px well, 32/16 gutters and shared left edge across every page (verified x = 80/160/32/16).
- The phone problem page: stem by y = 132, a full-width plate, choices in flow, and a one-row sticky action bar (`p-amc8-2024-19-390-light.png`).
- The running AMC list: 25 rows in two columns (13 + 12) at 30 px pitch, all on screen at 1024, 1280 and 1440 before scrolling. The 44 px ← → controls flank the question title.
- The phone bottom sheet's 5×5 tile grid (`amc10-2023a-run-390-sheet.png`).
- The exam start page's question list for AMC/AIME: statements with inline choices separated by hairlines, at a 622 px measure.
- The figure cap on `/p` (288 px at 1280×800, 384 px at 1440×900), and wide rasters scaling to the column (2068 px AMC 8 2024 #19 → 604 px).

## Method notes

- One headless Chromium at a time, closed after each script. Wrangler on 5230 was stopped at the end (`taskkill /T`), and port 5230 was verified free. No source, tests or config were edited.
- Benchmarks are cited from public-page knowledge. No competitor screenshots were taken this round, to stay within the 6 GB memory budget.
