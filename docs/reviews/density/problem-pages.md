# Density review: problem pages (`/p/<id>`) and inline tournament rounds

Lens: **density**. How much of each screen is empty, where the dead zones are, and where content could sit beside
other content. Current build (`apps/web/dist`, release 2026-11-23), served with `wrangler dev` on 5610, measured
with headless Chromium at 1440×900, 1280×800, 1024×768 and 390×844. Screenshots are in
`docs/reviews/density/shots/problem-pages/` and are named `<page>-<width>-<state>[-full].png`.

## How it was measured

A script run in the page rasterised every content box onto an 8 px grid. Content boxes are text line boxes,
images, SVG figures, inputs and buttons, and any element with its own fill, border or shadow (cards, choices,
plates, pager cards). It then reported:

- **empty %**: the share of the viewport (fold) or of the whole document (full) that no content box covers. These
  figures **include the outer page margins**, which are 22% of the width at 1440, 12.5% at 1280, 6% at 1024 and
  8% at 390. Subtract those to get the share that is empty inside the well;
- **largest empty rectangle (LER)** in the fold, found with the maximal-rectangle histogram method;
- column geometry: well, main column, rail, the first choice, Submit, and the figure.

Pages checked: AMC 8 (`amc8-2023-5`), AMC 10 (`amc10-2022a-10`), AMC 12 with fraction choices
(`amc12-2020a-14`), AIME (`aime-2024i-2`), IMO (`imo-2023-1`), USAMO (`usamo-2019-1`), USAJMO (`usajmo-2019-1`),
AHSME (`ahsme-1975-10`), AJHSME with a figure (`ajhsme-1990-10`), an original (`o-0001`), a raster figure
(`amc10-2000-5`), figure choices (`amc8-2006-10`) and an HMMT round with inline problems
(`/exams/hmmt/2015-february-algebra`). States checked: unanswered on every page and viewport. A miss (retry) and
resolved were checked at 1440, 1024 and 390 on AMC 8, AMC 12, AIME, figure choices and the original. Proof pages
were checked in the "Solved" state. (`amc8-2023-5` turned out to have no figure, so `ajhsme-1990-10` and
`amc10-2000-5` cover the figure cases.)

## Verdict

**4/10 on desktop, 7/10 on phone.** Phones are fine: 21–31% of the fold is empty on multiple-choice pages, and the
stack is tight. Desktop is where the user's complaint holds. Every contest page uses one 622 px reading column and
a 336 px rail that ends around y = 634. Everything below the rail, plus a 98 px strip to its right, is dead on every
page. Short pages (AIME, proofs) are 69–72% empty at 1440. Figure pages push the choices below the fold while the
right half sits empty beside them. The HMMT round page is the worst case: its right 45% stays blank for 5,000 px.
Most of this is fixable with grid changes in `m2.css` and one markup change for figures. None of the fixes needs
to shrink the margins or widen the reading measure.

## Measurements (empty % of the area, fold / full page)

| Page | State | 1440 | 1280 | 1024 | 390 |
|---|---|---|---|---|---|
| AMC 8 | unanswered | 57.4 / 60.0 | 48.6 / 55.6 | 40.9 / 48.1 | 20.8 / 34.0 |
| AMC 8 | miss | 55.3 / 60.1 | – | 38.1 / 48.0 | 20.7 / 34.8 |
| AMC 8 | resolved | 56.2 / 58.1 | – | 38.2 / 45.5 | 21.4 / 34.4 |
| AMC 10 | unanswered | 50.5 / 59.6 | 46.7 / 56.2 | 39.0 / 49.2 | 24.5 / 34.3 |
| AMC 12 (fractions) | unanswered | 58.2 / 59.7 | 49.4 / 55.3 | 41.2 / 48.3 | 28.1 / 34.2 |
| AMC 12 (fractions) | miss | 55.2 / 59.6 | – | 39.2 / 48.6 | 27.5 / 35.0 |
| AMC 12 (fractions) | resolved | 56.4 / 57.9 | – | 39.2 / 45.9 | 27.1 / 35.7 |
| AIME | unanswered | **71.5** / 71.5 | 65.9 / 67.2 | 60.7 / 61.2 | 43.4 / 43.4 |
| AIME | miss | 69.0 / 69.0 | – | 57.6 / 58.0 | 45.8 / 44.0 |
| AIME | resolved | 69.7 / 69.7 | – | 58.1 / 58.9 | 48.9 / 45.5 |
| IMO (proof) | unanswered or Solved | 69.0 / 69.0 | 62.7 / 64.2 | 57.0 / 57.9 | 45.7 / 44.3 |
| USAMO (proof) | unanswered | 68.5 / 68.5 | 63.1 / 63.8 | 58.0 / 57.8 | 57.1 / 47.3 |
| USAJMO (proof) | unanswered | 60.0 / 61.8 | 55.4 / 57.8 | 47.9 / 49.6 | 35.0 / 39.7 |
| AHSME | unanswered | 60.8 / 61.6 | 54.2 / 57.5 | 46.5 / 50.4 | 30.6 / 35.0 |
| AJHSME (figure) | unanswered | 50.6 / 60.2 | 49.6 / 58.3 | 42.7 / 51.8 | 25.0 / 35.4 |
| Raster figure (AMC 10 2000 #5) | unanswered | 53.9 / 63.0 | 53.5 / 61.4 | 47.4 / 54.8 | 30.5 / 35.2 |
| Figure choices (AMC 8 2006 #10) | unanswered | 55.0 / 63.3 | 48.3 / 59.2 | 40.0 / 51.8 | 25.2 / 42.1 |
| Figure choices | resolved | 55.0 / 61.4 | – | 40.0 / 49.4 | 25.2 / 42.7 |
| Original (o-0001) | unanswered | 58.2 / 66.9 | 55.4 / 66.2 | 49.2 / 60.7 | 23.6 / 34.5 |
| HMMT round (inline) | unanswered | **74.7 / 80.5** | 70.4 / 78.1 | 66.0 / 73.9 | 55.7 / 49.9 |

Geometry at 1440×900 on every contest `/p` page:

- well: x 160–1280 (1,120 px);
- main column: x 160–782 (622 px), 20 px statement, about 62 characters per line;
- column gap: 64 px;
- rail: x 846–1182 (336 px), content ending at y ≈ 606–634;
- **dead strip right of the rail: 98 px** (x 1182–1280), on every page, at 1280 too (rail x 766–1102, well ending at
  1200).

At 1024 the rail is flush (main 560, gap 64, rail 336), so no strip appears there.

---

## Problems, worst first

### DEN-01 · Critical · HMMT and other inline tournament rounds: the right 45% is blank for the whole page

- **Where:** `/exams/hmmt/2015-february-algebra` at 1440, 1280 and 1024
  (`hmmt-round-1440-unanswered.png`, `hmmt-round-1440-scrolled.png`, `hmmt-round-1440-unanswered-full.png`).
- **Measured at 1440:**
  - `.exam-sheet` spans 8 columns (736 px), but `.inline-round` is capped at `--measure`, so 614 px are used and
    122 px of the sheet are dead;
  - `.exam-aside` (x 928–1280) holds only "Read problems: On this page · Paper", "About these sources" and
    "Topics by problem (10)", about 100 px tall, and nothing else;
  - **the dead zone is x ≈ 790–1280 × y 360–5,516, about 490 × 5,150 px**;
  - the fold is 74.7% empty and the full page 80.5%; the document is 5,757 px tall;
  - each problem is 442–550 px tall, and 148 px of each is the answer block (label, a 384 px field, two lines of
    hint, and the solution link), stacked under the statement: 1,480 px of 4,704 in all;
  - the gaps between problems are `--space-section` (64 px) × 9 = 576 px.
- **Benchmark:** Brilliant and Khan Academy exercise lists put the response control beside the prompt on desktop
  and stack them only on narrow screens. AoPS wiki contest pages run the text at full measure with nothing in an
  empty side column.
- **Fix:**
  - `m2.css` around line 1045 (`.exam-layout.is-list`): from 1024 up, give the sheet all 12 columns and move the
    aside **above** it as one horizontal row:
    `.exam-layout.is-list > .exam-aside { grid-column: 1 / -1; grid-row: 1; display: flex; flex-wrap: wrap; gap: var(--sp-3) var(--sp-6); }`
    and `.exam-layout.is-list > .exam-sheet { grid-column: 1 / -1; grid-row: 2; }`.
  - `m2.css` around line 1053 (`.inline-round`): drop `max-width: var(--measure)`.
  - Make each `.inline-q` a two-column grid on desktop:
    `@media (min-width:1024px){ .inline-q { display:grid; grid-template-columns: minmax(0, var(--measure)) minmax(15rem, 1fr); column-gap: var(--sp-7); align-items:start } .inline-q > :is(.inline-q-head, .q-panel) { grid-column:1 } .inline-q > :not(.inline-q-head, .q-panel) { grid-column:2; grid-row: 1 / span 2; } }`.
    This puts the answer field, hint and solution link level with the problem's heading, to the right of the
    statement.
  - Shorten the hint to one line ("Stays on this device; check it against the official solution").
  - Change the gap between problems to `--sp-7` (48 px) with a 1 px `--line` top border on each `.inline-q`.
- **Target at 1440:**
  - statement column 640 px, answer column ≈ 400 px, well fully used;
  - each problem ≈ statement height + 40 px (≈ 260–360 px instead of 442–550);
  - round ≈ 3,100 px instead of 5,280;
  - **full page empty below 55%, fold below 50%**.
- **Phone:** unchanged layout. Only the hint gets shorter, which saves 20 px per problem.

### DEN-02 · Major · Contest pages with a figure: the answer is pushed below the fold while the right half is empty

- **Where:** `amc10-2000-5` (raster) and `ajhsme-1990-10` (SVG) at 1440, 1280 and 1024
  (`raster-1440-unanswered.png`, `ajhsme-fig-1440-unanswered.png`).
- **Measured:**
  - raster at 1440: the figure plate is 622 × 430 px in the reading column, **the first choice is at y = 974 and
    Submit at y = 1,276, both below the 900 px fold**;
  - raster at 1280: first choice at 878, Submit at 1,180 on an 800 px fold;
  - AJHSME at 1440: first choice at 782, Submit at 1,084;
  - meanwhile the rail ends at y ≈ 634, so **x 782–1280 × y 634–1,440 (≈ 498 × 806 px) is empty beside the
    choices**;
  - the fold is 54% empty, yet the answer is not visible.
- **Benchmark:** printed AMC booklets and AoPS Alcumus set the figure beside or to the right of the stem, so the
  stem, figure and choices fit one screen. Brilliant puts the diagram in a side panel on desktop.
- **Fix (one markup change and CSS):**
  - In `src/pages/p/[slug].astro`, when a contest problem has statement diagrams and its choices are not
    figures, add `has-figure` to `.problem-layout`.
  - Have `ProblemStatement` also emit the figure plates in a sibling `<div class="statement-figures">`, right
    after `.statement` in DOM order. The reading order stays statement → figure → answer. Below 1024 it stays
    inline exactly as now.
  - CSS in `m2.css`, at ≥ 1024 × 480:
    - `.container:has(> .problem-layout.has-figure)` keeps its grid, but the figure takes the top of the right
      column and the rail moves under it:
      `.problem-layout.has-figure > .problem-main { display: contents }`;
    - on the container, use `grid-template-areas: "head figs" "stem figs" "answer rail" "answer rail"`;
    - `.statement-figures { grid-area: figs; position: sticky; top: calc(var(--topbar-h) + var(--sp-5)); max-height: calc(100dvh - var(--topbar-h) - var(--sp-7)); }`;
    - plates use `max-width: 100%` of the rail column and `max-height: var(--fig-cap)`.
  - Keep C20: the plate stays `#fbfaf7` in dark mode.
- **Target at 1440:**
  - the figure (≈ 434 × 300) sits beside the stem;
  - the first choice moves from y 974 to ≈ 470 and Submit from 1,276 to ≈ 770, **inside the fold**;
  - fold empty below 40%, and no empty rectangle larger than 10% of the viewport.
- **Rule check:** the user's M2 rule ("statement and figures, then the answer directly under them") still holds
  in DOM order and on phones and tablets. On desktop the figure sits beside the text instead of between the text
  and the answer. Confirm this with the user before building it.

### DEN-03 · Major · The rail is capped at 21rem and ends at y ≈ 634, leaving a 98 px strip and a dead bottom-right on every contest page

- **Where:** every contest `/p` page at 1280 and 1440, in every state
  (`amc8-fig-1440-unanswered.png`, `amc12-frac-1440-resolved-full.png`).
- **Measured at 1440:**
  - container grid: `minmax(0, calc(64ch + 8px)) minmax(15rem, 21rem)` with a 64 px gap, which adds up to
    ≈ 630 + 64 + 336 = 1,030 of 1,120, so **98 px are dead at the right of the well**;
  - the rail's content is about 500 px tall (difficulty, curve, 3 lines of curve explanation, "Curve as a table",
    pager cards);
  - below it, the right column is empty to the end of the page: 498 × 266 px in the fold on AMC 8, and
    498 × 806 px on the raster page;
  - the pager cards are 158 px each and wrap "2020 AMC 12A #13" onto two lines inside a 336 px rail.
- **Fix (in `m2.css` around line 1680):**
  - `grid-template-columns: minmax(0, calc(var(--measure) + 2 * var(--sp-1))) minmax(18rem, 1fr); column-gap: var(--sp-7);`
    gives a rail of ≈ 450 px at 1440 and ≈ 410 at 1280, flush with the well and the top bar's right edge;
  - let the curve chart grow to `--col-chart` (560) within it;
  - put the pager cards on one row with `flex: 1 1 0` so the titles fit on one line;
  - move the 3-line "Difficulty runs from 0…" note inside the "Curve as a table" `<details>`, which saves ≈ 70 px.
- **What fills the freed rail space:** a "Next up" block under the pager, with two or three problems of the same
  topic and similar difficulty, which the build already knows (topics and D). That gives the right column a job
  below the fold instead of ending at 634, and it costs no JS. For figure pages, DEN-02 puts the figure there.
- **Target:**
  - right-edge strip 98 → 0 px;
  - rail content to ≈ y 800 at 1440 (with Next up);
  - **largest empty rectangle in the well below 12% of the viewport** (now 15.5% including the margin, and
    498 × 266 inside the well).

### DEN-04 · Major · Short-answer pages (AIME and proofs) are 69–72% empty at 1440, and the answer block is tall for one field

- **Where:**
  - `aime-2024i-2`: 71.5% at 1440, 65.9% at 1280, 60.7% at 1024;
  - `imo-2023-1`: 69%;
  - `usamo-2019-1`: 68.5%.
  - Screenshots: `aime-1440-unanswered.png`, `imo-1440-unanswered.png`, `aime-1024-unanswered.png`.
- **Measured (AIME at 1440):**
  - the stem is 2 lines;
  - the answer block stacks the label, a 112 × 48 field, a 2-line hint, a 144 × 44 Submit and a 230 × 44
    "Show answer without trying", **≈ 260 px for one 3-digit field**;
  - the content ends at y 544 and the footer starts at 723;
  - the largest empty rectangle is x 392–848 × y 240–784 (456 × 544, 19% of the viewport), directly right of the
    narrow field;
  - IMO: the content ends at 476, and x 0–848 × 472–752 is empty (18%);
  - USAMO at 390: the four self-assessment chips wrap to two rows, with "Written up" alone on row 2 (52 px).
- **Fix:**
  - `.int-answer` (AnswerBox AIME markup in `src/islands/AnswerBox.tsx`, styles in `m2.css` near line 997): lay
    out `field (7rem) | Submit | "Show answer" as .btn-tertiary` on one row with
    `display:grid; grid-template-columns: 7rem auto auto; gap: var(--sp-3); align-items:center`;
  - make the hint one line beneath: "Whole number 0–999; leading zeros optional." This saves ≈ 110 px;
  - on proof pages, put "Solution on AoPS ↗" on the chip row's end (`.proof-panel .btn-row`, `justify-content:
    space-between`);
  - make the chips `min-width: auto; padding-inline: var(--sp-4)` so all four fit in 358 px on a phone;
  - with DEN-03's "Next up" block, these pages get more useful content above the fold instead of a blank.
- **Target:** answer block 260 → 150 px; fold empty at 1440 below 55% (most of what remains is the
  22% margin and the footer); proof chips on one row at 390.

### DEN-05 · Major · Figure-choice tiles wrap 3 + 2 in the 622 px column, so Submit falls below the fold and a tile-sized hole is left

- **Where:** `amc8-2006-10` at 1440 and 1280 (`figchoices-1440-unanswered.png`).
- **Measured:**
  - tiles are 203 × 247 in a 3-across grid, with a 30 px "Enlarge" link under each, so the choices are two rows,
    ≈ 560 px;
  - the third cell of row 2 is empty (203 × 277);
  - Submit is at y 937 on a 900 px fold;
  - the right column is empty below y 634 beside the second row (498 × 300).
- **Fix:**
  - At ≥ 1280, when `.choices-figures` is present, let the choice list span the full well:
    `.container:has(.choices-figures) > .problem-layout { grid-column: 1 / -1 }`, with the rail placed under the
    stem in column 2 rows 1–2 only;
  - `.problem-layout.is-stacked .choices-figures { grid-template-columns: repeat(5, minmax(0,1fr)) }` gives tiles
    ≈ 205 px wide at 1440, which keeps VB-09's ≥ 160 px figure rule;
  - move "Enlarge" into the tile's top-right corner as a 32 px icon button with a 44 px hit area
    (`components.css` around line 756), which saves 30 px per row.
  - At 1024 use `repeat(3, …)` as now, but with the corner Enlarge.
- **Target at 1440:** one tile row (≈ 250 px), Submit at ≈ y 640, in the fold; no orphan cell.

### DEN-06 · Minor · Originals use a different template, with a dead box beside a 400 px figure

- **Where:** `o-0001` at 1440 and 1024 (`orig-1440-unanswered.png`).
- **Measured:**
  - the statement column is 1–7 (640 px) and the choices sit on the right (x 832–1280);
  - the figure is a 400 px plate in a 640 px column, leaving x 562–782 × 280–712 empty;
  - "About this problem" sits below the fold at y 794–1,390 instead of in a rail, so the full page is 66.9% empty
    against 60% on contest pages;
  - a user moving between contest and original problems sees two different page shapes.
- **Fix:** give originals the contest template (`is-stacked` plus the DEN-02 figure column) in
  `src/pages/p/[slug].astro` line 141, so one template serves every problem.
- **Target:** the same geometry as DEN-02, with the full page below 55% empty.

### DEN-07 · Minor · Phone gaps that add height without content

- **Where:** 390 × 844, all contest pages (`amc8-fig-390-unanswered-full.png`, `usamo-390-unanswered.png`).
- **Measured:**
  - multiple-choice pages are well packed (21–31% of the fold empty);
  - choices are 64 px tall with 8 px gaps (5 × 64 + 32 = 352 px) for values like "1250";
  - between the © line and "About this problem" there is a 48 px section gap, and between "How difficulty
    ratings work" and the pager another ≈ 56 px;
  - HMMT answer blocks are 168 px each on a phone.
- **Fix:**
  - `--space-section` inside `.problem-after` drops to `--sp-6` (32 px) on phones;
  - choices can go to `min-height: 52px` with `padding-block: var(--sp-2)` on phones too (desktop is already
    48 px), which saves 60 px and keeps the 44 px target;
  - shorten the HMMT hint as in DEN-01.
- **Target:** about 100 px less scroll per page; the fold stays below 30% empty.

### DEN-08 · Polish · The resolved and miss states don't change the geometry

- **Measured:**
  - after a miss, empty drops by only 2–3 points (the "Tried" mark and the result line);
  - resolved adds a 44 px result banner and two links under the choices;
  - the rail is identical in every state (`amc12-frac-1440-resolved-full.png`).
- **Note:** resolved is when the rail could do more work. Swap the curve for "Next up" and "Similar problems"
  first (DEN-03), and keep the curve in the `<details>`. No new dead zones appear in these states, so this is only
  an opportunity.

---

## Proposed density system for problem pages

| Element | Now (1440) | Target (1440) | Target (1024) | Phone (390) |
|---|---|---|---|---|
| Outer margin | 160 px | 160 px (keep) | 32 px | 16 px |
| Reading column | 622 px, 20 px type, ≈ 62 chars | same (keep ≤ 64ch) | 560 px | 358 px |
| Column gap | 64 px | 48 px | 48 px | – |
| Right column (rail or figure) | 336 px, 98 px dead strip | `minmax(18rem, 1fr)` ≈ 450 px, flush | ≈ 370 px | stacks below |
| Figure (contest) | in the reading column, up to 622 × 430 | right column, sticky, ≤ 450 × `--fig-cap` | right column ≤ 370 | inline, full width |
| AIME answer row | 260 px stacked | one row, 150 px | one row | one row (field + Submit) |
| Figure-choice tiles | 3 + 2 (203 px) | 5 across (≈ 205 px), full well | 3 + 2 with corner Enlarge | 2 across |
| Rail below the fold | empty from y ≈ 634 | "Next up" (2–3 similar problems) | same | below the pager |
| Inline tournament round | 614 px column, aside of 3 links | statement 640 + answer column ≈ 400 per problem | statement 560 + 15rem | stacked |
| Fold empty target, multiple choice | 50–58% | ≤ 45% (including 22% margin) | ≤ 35% | ≤ 30% |
| Fold empty target, short or proof | 69–72% | ≤ 55% | ≤ 45% | ≤ 40% |
| Largest empty rectangle inside the well | up to 498 × 806 | ≤ 12% of the viewport | ≤ 12% | – |

Constraints checked: no inline styles added (the CSP stays hash-based); the figure column is static markup from
the build (KaTeX and figures are untouched); plates stay light in dark mode (C20); "Next up" is server-rendered
links, so it adds 0 KB of JS; tap targets stay ≥ 44 px; the reading measure stays ≤ 64ch, under the 80-character
limit.

## Keep

- The 64ch, 20 px reading column. Its line length is right; the problem is what sits beside it, not its width.
- The phone layout: a sticky answer bar, the choices directly under the stem, and 21–31% of the fold empty.
- The sticky rail idea (LAYOUT-RA-03 and CP-03). It only needs to be wider and to have content below the curve.
- The 160 px outer margins at 1440. The complaint is about empty space inside the well, not the gutters.
