# Visual and layout review (UX round, 2026-11-18)

Reviewer: `visual-reviewer` agent (did not write the code). Build: the committed `apps/web/dist`, served with
`wrangler dev --port 4610 --ip 127.0.0.1 --var TRAINER_RL_OFF:1` and driven with throwaway Playwright scripts
(Chromium) at 360×780, 390×844, 430×932, 768×1024, 1024×768, 1280×800, 1440×900 and 1920×1080, light and dark.
Screenshots are in `docs/reviews/ux/shots/visual/` (60 PNGs, `<page>_<width>_<scheme>.png`). Full-page shots carry a
dashed magenta line at the first-screen fold. State suffixes: `-idle` (sheet not started), `-sheet` (practice
untimed, 20/25 filled), `-results` (graded), `-miss` (after one wrong submit, viewport only), `-resolved`.
`problems-filters` is the phone filter sheet. All pixel values are CSS px measured in the DOM. "y" means distance
from the top of the document.

Scope: the layout itself. Items already fixed in `docs/reviews/ui-A.md` and `ui-B.md` are not reported again. I
re-checked UI-B-03 (the result line after a miss now sits above the buttons and is on screen: y = 428–450 of 844 on
`o-0001`, 672–694 on `o-0003`) and UI-A-09 (wide math now has a right-edge fade on `o-0003` at 360/390). No spec
exists yet (`docs/design/layout-spec.md`), so I compared against blueprint §9.2–§9.8.

## 1. Summary

Every page is one column, capped at a 1200 px container, with a 280 px rail on `/problems` and a 560 px | rest split
on the exam page at ≥ 1024 px. That holds up on phones: no page scrolls sideways at any width, targets are 44 px, and
the type scale and the light diagram plates hold in both themes. On laptops and tablets it is the wrong layout for
the two solving surfaces. On `/p`, a figure (498 × 498 px at ≥ 768 px) pushes the choices and *Submit* below the fold
on every laptop size (choices start at y = 940 at both 1440 × 900 and 1024 × 768). The student can never see the
figure and the answer area at the same time, while the right 52 % of the container (676 px at 1440) is empty. On
phones, *Submit* sits 240–1,080 px below the fold, because the sticky answer bar in §9.4.5 isn't built. On the exam
page, the sheet uses 324 of its 560 px. The right column repeats all 25 row numbers in a topic table. At 1440 × 900
only 11 of the 25 rows fit on screen, and on phones the reading-source links are 1,800 px down, under the sheet.
Choice text is set at 15 px in a 46 px tile while the statement is 18–19 px, so fraction choices (179/760) render
with 13 px digit boxes. My main recommendations: a two-column problem page at ≥ 1024 px (statement | sticky answer
panel), a sticky bottom answer bar on phones, a two-column "bubble sheet" (1–13 | 14–25) wherever the content is at
least 700 px wide, figure choices in a grid, and the reading source moved into the exam header. Section 3 gives the
layout per device class.

## 2. Findings

| ID | Page | Device class | Severity | What I saw | Why it matters | Concrete fix | Screenshot |
|---|---|---|---|---|---|---|---|
| VIS-01 | `/p/*` with a figure (`o-0001`, `o-0004`) | Tablet landscape, laptop, wide (≥ 1024) | **Major** | One 612 px column (72 cpl at 19 px). The `o-0001` figure is 498 × 498 px. Choices start at y = 940 and *Submit* at y = 1218, so both are below the fold at 1024 × 768, 1280 × 800 and 1440 × 900 and only just visible at 1920 × 1080. On `o-0004` the choices start at y = 831 and *Submit* at 1109. After a miss the page scrolls to 465, which takes the figure off screen (result line at y = 737). Container right of the column: 524 px empty at 1440, 916 px of empty viewport at 1920. | Students read the figure, then choose. They currently have to scroll back and forth between the figure and the choices (spatial contiguity). Above the fold on a laptop you get the breadcrumb, the statement and most of a figure, but no way to answer. | Two-column grid in `pages/p/[slug].astro`. Wrap breadcrumb + H1 + attribution + `ProblemStatement` in `.problem-main` and `AnswerBox` in `.problem-aside`. In `components.css`, at `@media (min-width: 1024px)`: `.problem-layout{display:grid;grid-template-columns:minmax(0,38rem) minmax(20rem,24rem);gap:var(--sp-7);justify-content:center;align-items:start}` and `.problem-aside{position:sticky;top:calc(var(--topbar-h) + var(--sp-4));max-height:calc(100dvh - var(--topbar-h) - var(--sp-5));overflow:auto}`. Cap statement figures with `.statement .plate img{max-height:min(60vh,26rem);width:auto}`. "About this problem", the curve and prev/next go below the grid, spanning both columns. | `p_o-0001_1440_light.png`, `p_o-0001_1024_light.png`, `p_o-0001_1920_light.png`, `p_o-0001-miss_1440_light.png`, `p_o-0004_1440_light.png` |
| VIS-02 | `/p/o-0005` (figure choices) | All | **Major** | The five figure choices are stacked as full-width tiles, each 276 px tall. The figure inside is 250 px wide, so 340 px of each 612 px tile is empty. The choice list is 1,572 px tall. *Submit* is at y = 1910 (1440) and 1922 (390). The question (one line) and choice E are never on screen together. | Comparing five shapes is the whole task. One shape per screen turns it into a memory test. | In `components.css`: `.choices:has(.plate-choice){grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))}` and `.choice:has(.plate-choice){flex-direction:column;align-items:stretch}`, with the letter as a top-left badge. Set `.plate-choice img{width:100%;max-width:12rem}`. Phone: 2 per row (163 px each), so 3 rows ≈ 560 px. Desktop: 5 in one row inside the 38 rem column, or 3 + 2 in the aside. | `p_o-0005_1440_light.png`, `p_o-0005_390_light.png` |
| VIS-03 | `/p/*` | Phone (360–430) | **Major** | No sticky answer bar (§9.4.5 specifies one; deviation recorded in M1). *Submit* is below the fold on 3 of 5 problems at 390 × 844 (`o-0001`: y = 1086, `o-0004`: 1003, `o-0005`: 1922). On `o-0001`, the first choice straddles the fold (808–854). After a choice there's no visible confirmation without scrolling. | The primary action is out of reach of the thumb and out of sight. The phone flow is "read, scroll, choose, scroll, submit". | Add an `ActionBar` inside `AnswerBox.tsx` below 640 px: `position:sticky;bottom:0;min-height:56px;padding-bottom:env(safe-area-inset-bottom);border-top:1px solid var(--rule-soft);background:var(--paper)`. Before a choice: "Choose an answer ↓" (scrolls to the fieldset). After: "(B) selected · *Submit*". After grading: the result line plus *Try again* / *Show answer*. Keep the full choice list in the flow (choices can be long or figures). Set `html{scroll-padding-bottom:72px}` so focus is never hidden under the bar (§9.9 item 5). | `p_o-0001_390_light.png`, `p_o-0004_390_light.png`, `p_o-0001-miss_390_light.png` |
| VIS-04 | `/p/*` choices | All | **Major** | `.choice` uses the statement face but inherits the 15 px UI size (`choice-text` computed 15 px). The statement is 18 px on phone and 19 px on desktop. Inline fractions use KaTeX text style: in `o-0003` a choice fraction is 19 px tall against 23 px in the statement, with 13 px digit boxes, and 179/760 vs 189/760 vs 191/760 is hard to tell apart. `o-0001` (B) 27/2 looks the same. | AMC choices are often fractions and radicals that differ by one digit. They are the text the student compares most closely, and they're set smaller than anything else on the page. | `components.css`: `.choice{font-size:18px;line-height:28px}`, and 19/30 at ≥ 1024 (use the statement token, see VIS-16). Render choice math in display style at build time (wrap choice TeX in `\displaystyle`, or `\dfrac` in `lib/statement.ts` / the import pipeline). That makes fraction rows about 40 px tall, and the tiles' 44 px minimum height still holds. | `p_o-0003-miss_390_light.png`, `p_o-0001_1440_light.png` |
| VIS-05 | `/exams/{c}/{e}` | Phone, tablet portrait (< 1024) | **Major** | Order: banner, H1, meta, sheet (25 rows, y = 376–1676 at 390), then *Read problems* at y = 1816 and the topic table at y = 2218–3232. The page is 3,455 px. A student who reads from *A web page* has to scroll past the whole sheet to find the AoPS link. After grading, the topic list sits under 25 results rows. | §9.4.3 puts the reading-source control in the header. On a phone, the source is the first thing a student needs, before row 1. | In `pages/exams/[contest]/[exam].astro` below 1024 px, render a compact source line above the sheet: "Read problems: Paper · My PDF · Web page ↗", as a 44 px segmented control or a link row, with the warning text in a `<details>`. Move the topic table into a `<details class="topics">` "Topics by problem (25)" below the sheet, or into result rows (VIS-07). | `amc10-idle_390_light.png`, `amc10-sheet_390_light.png`, `amc10-results_390_light.png` |
| VIS-06 | `/exams/{c}/{e}` sheet | Tablet portrait, laptop, wide | **Major** | `.sheet` is 560 px wide, but a row's content (32 px number + 6 × 44 px tiles + 4 px gaps) ends at 324 px, so 236 px of each row is blank rule. Rows are 45 px tall at ≥ 640, so 25 rows take 1,125 px. Only 11 rows fit on screen at 1440 × 900, and 13 at 390 × 844. The right column (544 px at 1440) is the reading-source list plus a 25-row topic table that repeats the row numbers. At 768 the sheet is still one 560 px column in a 720 px container. | A paper bubble sheet fits on one page. Students glance between paper and sheet, and scrolling the sheet loses their place (the *last changed* rule helps, but only if it's on screen). | Make it a two-column bubble sheet when the sheet's container is ≥ 700 px: `.sheet{max-width:720px;container-type:inline-size}` and `@container (min-width:700px){.sheet-rows{columns:2;column-gap:var(--sp-6)}.sheet-row{break-inside:avoid}}`. Rows 1–13 go left and 14–25 right, top to bottom as on paper. That's 13 × 44 = 572 px, so the whole sheet plus its 48 px header fits at 768 × 1024 and at ≥ 1280 × 800 once the banner is one line (VIS-13). At ≥ 1024 with *Paper*, use `grid-template-columns:minmax(0,720px) minmax(16rem,1fr)`, with the aside holding the reading source and a compact topic list. AIME (15 rows, 675 px) can stay one column. | `amc10-sheet_1440_light.png`, `amc10-sheet_1920_light.png`, `amc10-sheet_768_light.png`, `amc10-sheet_1024_light.png` |
| VIS-07 | Results (exam page) | All | Minor | The score block is followed by 25 rows of equal weight. 15 of the 20 answered rows read "✕ Incorrect · you answered (B)", so the 5 ✓ rows don't stand out. Topics aren't in the rows; they're in the separate table (to the right at ≥ 1024, at y ≈ 2300 on phone). Results are 2,101 px at 1440 and 3,833 px at 390. | After grading, the questions are "which ones, and what kind". Cross-referencing row numbers with another table is work. | Under the score, add a 25-cell strip: a 5 × 5 grid of 24 px cells with ✓/✕/– glyphs and numbers, each linking to its row. In each result row, put the topic words on line 2 (no spoiler once graded). Hide the separate topic table in the results state. At ≥ 1024 put the pacing chart (timed) in the aside instead of below. | `amc10-results_1440_light.png`, `amc10-results_390_light.png` |
| VIS-08 | `/problems` rows | Phone | Minor | §9.4.7 asks for two-line rows. At 390, 33 of 45 rows are 95 px (three lines: the position equivalent wraps) and 12 are 71 px. The list is 3,988 px for 45 rows, and the uneven heights break the scan rhythm. | Scanning D down a list needs a steady rhythm and a fixed position for the badge. | `ProblemRow` in `BankFilter.tsx` + CSS: line 1 = ID with the surface label on the right; line 2 = badge + "D ≈ 2.0" + equiv on one `nowrap` line; topics on line 3, or truncated with `text-overflow:ellipsis`. Below 400 px drop the word "Rough guess" (the hatched glyph and the facet carry it). Fix rows at 72 px. | `problems_390_light.png` |
| VIS-09 | `/problems` filter sheet | Phone | Minor | The full-screen sheet puts *Show 45 problems* in the top bar (y = 0–61). The sheet is 1,832 px tall. There's no *Clear all* and no visible close control apart from that button. | The primary action is in the hardest place to reach with a thumb, and it scrolls away from the facets at the bottom (Difficulty, Rating quality). | `components.css` `.facet-sheet-bar`: split into a top header ("Filters", *Close* ×, 44 px) and a bottom bar `position:sticky;bottom:0;padding-bottom:env(safe-area-inset-bottom)` holding *Clear all* and *Show n problems*. | `problems-filters_390_light.png` |
| VIS-10 | `/problems` rail | Laptop, wide | Minor | The sticky rail is 812 px tall at 1440 × 900, but its content is 1,707 px. Facet order is Contest, Year, Problem number, Topic (11 checkboxes, y = 575–1300), then **Difficulty at y = 1302**, Rating quality and Figure. The product's lead filter (difficulty with its mini-curve) needs an inner scroll on every laptop. | §9.1 principle 5 spends boldness on the difficulty curve, but here the bank hides it. | Reorder in `BankFilter.tsx`: Contest, Difficulty (mini-curve), Problem #, Rating quality, Year, Topic (first 6 plus "More topics (5)"), Figure, Where. | `problems_1440_light.png`, `problems_1024_light.png` |
| VIS-11 | `/problems` rows | Laptop, wide | Minor | Rows are 832 × 71 px. The ID, topic and badge are packed in the left ~400 px, and the surface label sits alone at the far right. The badge's x-position shifts with the topic length (from about 352 px to 505 px from the row's left edge), so difficulty can't be scanned down a column. | Desktop is where students compare many rows. Aligned columns make the D values readable as a column. | At ≥ 1024: `.problem-row a{grid-template-columns:11rem minmax(0,1fr) 15rem 7rem;align-items:baseline}` (ID · topics · difficulty · surface), at 52 px rows. Add a header row. | `problems_1440_light.png`, `problems_1920_light.png` |
| VIS-12 | `/exams` | Laptop, wide | Minor | "Where to get copies of past exams" is a fifth grid child, so it lands under the AMC 8 column (x = 152, y = 443) as if it belonged to AMC 8. | Misleading grouping. | In `pages/exams/index.astro`, move the link out of `.contest-cols` (place it after the grid, or in the lede). | `exams_1440_light.png` |
| VIS-13 | Exam pages, `/exams` | Phone | Minor | The fixture banner runs to 3 lines (88 px) on phone, above the breadcrumb on every exam page. It pushes the H1 from y = 72 to 186 on `/exams` and the sheet start to y = 298. (UI-B-20 covers the wording; this is the space.) | It costs the first screen on the surface where the sheet should start high. | Make it one line ("Practice key, not yet checked · details") with `<details>`, or put it in the meta line under the H1. | `exams_390_light.png`, `amc10-idle_390_light.png` |
| VIS-14 | Single-column pages (`/p`, `/settings`, `/about/*`) | Wide (≥ 1440) | Polish | Content is a 612 px column, left-aligned in a 1200 px container. At 1920 it spans x = 392–1004, the nav ends at 1288, and the right 916 px of the viewport is empty. | It looks unfinished on wide monitors, and the eye's left and right axes don't line up with the nav. | `/p`: fixed by VIS-01. Doc pages: either `.container-doc{max-width:calc(68ch + 2*var(--gutter) + 18rem)}` with a right "On this page / related" aside, or accept left alignment and narrow the topbar container to match (`max-width:960px`) on doc pages. | `p_o-0001_1920_light.png`, `settings_1440_light.png`, `about-sources_1440_light.png` |
| VIS-15 | `/` curve | All | Polish | AMC 8 · 0 and AMC 12 · 0 are drawn as empty small multiples, about 72 px of blank plot each (144 px). On phone they sit across the fold. | Empty charts read as broken or loading. | In `DifficultyCurve.astro`, render a contest with 0 items as one 18 px text line ("AMC 8 · no problems yet"). | `home_390_light.png`, `home_1440_light.png` |
| VIS-16 | Tokens / CSS | All | Polish | Off-token literals: statement `18px/28px` and `19px/30px` in `.statement` (18 isn't on the 13·15·17·19·23 scale), `.sheet` 560 px, `.curve` 560/400/343 px, `.pacing` 560/343 px, `.sheet-dialog` 420 px, `.sheet-row` 52/44 px with a 4 px gap, `.choice-letter` 36 px, `.facet-option` and `.chip` 32 px, `.row-num` 32 px. The same widths recur in different components. | Changing the layout per device class (section 3) means touching each literal. Tokens make the spec enforceable. | Add to `tokens.css`: `--fs-statement` (18 → 19 at 1024), `--lh-statement`, `--row-h` (52 → 44 at 640), `--tile` 44px, `--col-sheet`, `--col-aside` 24rem, `--col-chart` 560px, `--col-chart-phone` 343px, `--target-sm` 32px. Use them in `components.css`. | n/a |
| VIS-17 | `/p/*` | Tablet portrait (768) | Polish | The 68 ch measure gives 612 px, and at 18 px that is 76 characters per line (`ch` is the digit "0", which is wider than the average letter). At 1024+ and 19 px it's 72. The `o-0001` figure is 498 px wide at 768. | Slightly over the 45–75 band, and the figure takes most of the 1024 px screen height. | `--measure: 64ch` (≈ 68 cpl). Cap figures with `max-height:min(60vh,26rem)` (the same rule as VIS-01). | `p_o-0001_768_light.png` |

Not findings (checked): no horizontal page scroll at any width. Dark mode keeps the plates at `#FBFAF7` (rule C20)
and reverses the ramp; the primary button is light blue with dark text, which is legible. The sticky sheet header
measures 48 px at 390 and 49 at 360. The landing H1 and both buttons sit above the fold at 360, 390 and 430.

## 3. Layout recommendations per device class

Breakpoints stay as §9.2 (phone < 640, tablet 640–1023, desktop ≥ 1024, wide ≥ 1440). Add one rule: decide sheet
columns by **container width** (container queries), not viewport, so the same component works in a split view.
"Fold" targets below are for the smallest common height in each class (phone 780, tablet portrait 1024, laptop 768–800).

### 3.1 Phone (360–430 px, portrait)

- **Chrome:** 48 px top bar. No bottom tab bar until Train/Review/Progress exist. On `/p` and the running sheet,
  the bottom edge belongs to the action bar.
- **`/p`:** one column, 16 px gutters, statement 18/28 (41–49 cpl measured, fine). Figures full width (328–398 px)
  with *Enlarge*. Choices in the flow at statement size (VIS-04). Figure choices in a 2-up grid (VIS-02). **Sticky
  bottom action bar** (56 px + safe area): "Choose an answer ↓", then "(B) · *Submit*", then the result line with
  *Try again* / *Show answer* (VIS-03). "About this problem" and the curve come after the answer area, as now. Fold
  target: statement start plus the action bar.
- **Exam page:** H1 + meta (one-line fixture note), then the **source line** (Paper · My PDF · Web page ↗), then
  *Take as exam* / *Practice untimed*. Running: 48 px sticky header (timer · count · *Submit* · ⋯) and 52 px rows in
  one column (13 rows per screen at 844). Topics in a disclosure below. Results: score, 5 × 5 summary strip, then
  rows with topics on line 2, then pacing (343 × 200).
- **Bank:** sticky "Filters (n)" + sort bar. Fixed 72 px two-line rows (VIS-08). The filter sheet has its action bar
  at the bottom (VIS-09).
- **Landing / Exams / Settings / About:** as now (they work). Collapse empty curve multiples. On Exams, use a
  segmented contest jump and 52 px year rows with 44 px variant tiles (as built).

### 3.2 Small tablet portrait (768 px; 640–1023)

- **`/p`:** still one column, centred measure (64 ch ≈ 600 px at 18 px). Figures capped at `min(60vh, 26rem)`. Keep
  the bottom action bar: thumb reach matters less here, but it keeps *Submit* and the result on screen while the
  figure fills the view.
- **Exam page:** the content width is 720 px, so use the **two-column bubble sheet** (1–13 | 14–25, 572 px tall).
  With the 48 px header and the source line it fits in 1024 px with no scrolling. Topics go in a disclosure below.
  Later, with *My PDF*: the PDF above, with a docked answer bar for the current problem, per §9.4.3.
- **Bank:** one list with aligned columns (ID · topic · D · surface) at 56 px rows. "Filters (n)" opens a 360 px
  **side sheet** from the right instead of full screen, so results stay visible and the count updates live.
- **Landing:** switch to the 7/5 two-column layout from 768 (the content is short: 348 px left column at 768).

### 3.3 Tablet landscape / small laptop (1024–1279 px, heights 768–800)

- **`/p`: two columns.** `problem-main` (statement + figure, ≤ 38 rem) | `problem-aside` (24 rem, sticky under the
  top bar): choices at statement size, *Submit* / *Hint* / *Show answer without trying*, result line, hints, and the
  solution after reveal. Five text choices (5 × 54 px) plus actions take about 330 px, which fits beside any figure
  at 768 px height. Figure choices go in a 3 + 2 grid in the aside, or a 5-up row under the statement. "About this
  problem", the curve and prev/next go below, spanning both columns. Fold target: statement, figure and all choices.
- **Exam page (Paper / Web):** two-column bubble sheet (≈ 700 px) | 16–20 rem aside (reading source, then a compact
  topics list in small type). The sheet header stays sticky. At 768 px height expect a short scroll (≈ 140 px)
  unless the banner is one line.
- **Exam page (My PDF, future):** PDF pane `1fr` (continuous scroll, current crop outlined) | one-column sheet at
  360 px, sticky with its own scroll (§9.4.3).
- **Bank:** 280 px sticky rail (Difficulty second, VIS-10) | an aligned-column list.

### 3.4 Laptop (1280–1440 px, heights 800–900)

- Same as 3.3, centred in the 1200 px container. `/p` grid:
  `grid-template-columns:minmax(0,38rem) minmax(20rem,24rem); gap:48px; justify-content:center`, about 1,000 px
  total, so the page reads as one object instead of a left strip.
- **Results:** rows (with topics) on the left; on the right the score summary strip and the pacing chart (560 ×
  240), sticky.
- **Keyboard:** show the shortcut hints (A–E, Enter, H) in the aside on `/p`, where they belong (§9.4.5).

### 3.5 Wide (≥ 1440, up to 1920)

- Don't stretch measures or rows. Keep the 1200 px container (or 1280 for split views).
- **`/p`:** the two columns plus an optional third **scratch pane** (toggle `\`, 20 rem), or the solution beside the
  statement after reveal, as a side-by-side review.
- **Bank:** rows | **preview pane** (§9.4.7): rail 280 | list 480 | preview 1fr, with Back/Next in the preview.
- **Exam page with PDF:** the PDF pane gets the extra width. The sheet stays 360 px.
- Doc pages: a right aside ("On this page", related links), or narrow the container to match (VIS-14).

### 3.6 Cross-cutting

- One **answer panel component** (choices + actions + result) that can render in the flow (phone), as a bottom bar
  (phone/tablet) or as a sticky aside (≥ 1024). It's the same DOM order with different CSS, so focus order and live
  regions don't change.
- Sticky elements feed `scroll-padding` (top: top bar + sheet header; bottom: the action bar), so focus is never
  obscured.
- Diagram plates stay light in dark mode. On wide dark screens, cap them at `26rem` to limit glare from a 498 px
  bright square.
- Tokens for the layout widths (VIS-16), so the spec can name them: `--col-main 38rem`, `--col-aside 24rem`,
  `--col-sheet 720px`, `--col-sheet-split 360px`, `--rail 280px`.

## 4. What already works (keep)

- The type system: Source Serif 4 statements at 18/28 and 19/30, Plex Sans UI at 15/22, KaTeX at 1.1 em, and the
  13–37 px scale. It reads well in both themes.
- Statement measure on phones (41–49 cpl) and desktop (72 cpl). Wide display math scrolls inside its block with a
  fade cue.
- The answer sheet on phones: 44 × 44 tiles, 52 px rows, a 48 px sticky header with timer, count and *Submit*, the
  accent rule on the last-changed row, and a quiet blank tile (UI-B-06).
- After a miss, the result line sits above *Try again* and is on screen on phones. Resolved choices carry
  "✕ Your answer" and "✓ Correct answer" labels, not only colour.
- The landing page: H1, one sentence and both buttons above the fold at 360–430. The 7/5 split at ≥ 1024 fits in
  one screen at 1440 × 900.
- The bank's desktop rail and URL-driven filters. Live counts beside every facet. The phone full-screen sheet as a
  modal with focus return.
- Restraint: rules and numbering instead of cards, no shadows, the difficulty curve as the one bold element, and
  light diagram plates in dark mode (C20).
- No horizontal page scroll anywhere from 360 to 1920 px. All primary targets are ≥ 44 px on phone.
