# Density review: exam pages

Lens: **density**. How much of each screen is empty, where content could sit beside other content, and dead zones.
Build: the current `apps/web/dist` (real library), served by `wrangler dev` on 127.0.0.1:5620 and driven by one headless
Chromium at 1440×900, 1280×800, 1024×768 and 390×844, light theme. The server and browser were closed afterwards.

Screenshots are in `shots/exam-pages/`, named `<exam>-<state>-<width>.png`, with `-full.jpg` for full pages at 1440 and 390.
The **red dashed box** on each PNG marks the largest empty rectangle above the fold, inside the content well.

## How it was measured

- **Content boxes**: line boxes of visible text, images, SVG, form controls and buttons, plus any element with a fill
  that differs from the page background, a full border or a shadow (cards, tiles, inputs). These were painted onto an
  8 px grid. Everything else counts as empty.
- **Coverage** is the percentage of grid cells inside the content well that are covered. The well is the 1120 px
  centred column (960 px at 1024 and 358 px at 390); the side margins are left out, since they are wanted. "Fold" means
  the top bar to the bottom of the first screen. "Page" means the top bar to the footer.
- **LER** is the largest empty rectangle as x,y,w,h in page pixels, with its share of the region.
- Line length uses the widest statement paragraph: width in px and approximate characters per line (cpl). The cpl is
  pulled down by KaTeX, so read it as a floor.

## Verdict

**4/10 on density at desktop widths, 8/10 on phones.** The phone layouts are tight and fine, and the running exam
above the fold is acceptable. Every **idle exam page** at ≥ 1024 px is a long left column of statements next to a
right rail that ends about 700 px down the page. From there to the footer the right third of the well is blank:
**440 × 7744 px on the 2023 AMC 10A at 1440**, which is 35% of the well and an empty strip ten screens tall. This is
the user's "the whole bottom right is blank". Tournament rounds are worse (28% coverage), and AHSME and AJHSME also
have an overlap bug. A 184 px band beside every exam title is empty in every state, and the review modes leave a third
of the screen empty under a one-line rail.

## Numbers by page

### Idle start pages

| Page | 1440 fold / page | 1280 fold / page | 1024 fold / page | 390 fold / page | Dead zone at 1440 (page LER) |
|---|---|---|---|---|---|
| AMC 8 2023 | 43 / 39 % | 43 / 36 | 46 / 39 | 52 / 71 | 440×10312 at (840,1592): **34%** |
| AMC 10 2023A | 38 / 36 | 42 / 34 | 46 / 37 | 52 / 69 | 440×7744 at (840,888): **35%** |
| AMC 12 2019B | 39 / 34 | 41 / 32 | 46 / 35 | 52 / 64 | 440×6024 at (840,1992): 30% |
| AIME 2024 I | 40 / 41 | 43 / 40 | 47 / 43 | 54 / 67 | 440×2880 at (840,1144): 24% |
| USAMO 2019 | 32 / 29 | 32 / 30 | 36 / 32 | 55 / 54 | 408×1168 at (856,728): 21% |
| IMO 2023 | 41 / 34 | 42 / 32 | 45 / 34 | 54 / 66 | 352×2688 at (912,728): 25% |
| AHSME 1985 | 33 / 30 | 31 / 28 | 33 / 29 | 36 / 55 | 384×9832 at (880,400): **33%** |
| AJHSME 1990 | 44 / 33 | 40 / 30 | 43 / 32 | 43 / 59 | 392×8840 at (872,400): **34%** |
| HMMT Feb 2026 Geometry | 29 / 28 | 31 / 28 | 35 / 31 | 54 / 62 | 488×4240 at (776,720): **38%** |
| PUMaC 2025 Geometry A | 29 / 29 | 31 / 29 | 35 / 33 | 62 / 64 | 488×3872 at (776,352): **40%** |

At 1440 and 1280 the LER above the fold is the same on every AMC, AIME and proof page: **about 856×184 px beside the
title** (x 424 → 1280, y 48 → 232), which is 17–20% of the first screen.

Column widths at 1440: the well is 1120 px. The question list takes 736 px (cols 1–8), with statements 677 px wide at
20 px serif, about 64ch. The rail takes 352 px (cols 9–12) and holds the start card (330 px tall), "Read problems"
(88 px) and the collapsed "Topics by problem" (24 px), so it ends at **y ≈ 726**. Grid rows are 330 / 88 / **7861 px**:
the third row (the aside) is 1fr tall and holds 24 px of content. Tournament rounds cap `.inline-round` at
`--measure`, so the problem column is only **614 px** in a 736 px track, and their rail is 44 + 24 px of content.

### Running, results and review (AMC 10 2023A, AIME 2024 I, USAMO 2019)

| State | 1440 fold / page | 1280 | 1024 | 390 | Largest empty above the fold at 1440 |
|---|---|---|---|---|---|
| AMC running (Fill in untimed) | 57 / 53 | 65 / 60 | 73 / 67 | 80 / 70 | 832×256 below the Keys line (22%) |
| AIME running | 44 / 41 | 50 / 46 | 54 / 49 | 70 / 61 | 792×416 at (488,488): **35%** |
| USAMO running (Work untimed) | 29 / 27 | 33 / 30 | 36 / 33 | 46 / 46 | 752×448 at (528,456): **35%** |
| AMC results | 62 / 53 | 67 / 53 | 71 / 54 | 83 / 68 | 856×184 title band (17%) |
| AIME results | 51 / 51 | 58 / 52 | 60 / 53 | 82 / 67 | 888×184 title band (18%) |
| AMC Rework mistakes (1 item) | 44 / 39 | 49 / 44 | 55 / 49 | n/a* | 496×576 at (784,328), under the rail: **30%** |
| AIME Rework mistakes | 35 / 31 | 40 / 35 | 42 / 37 | 74 / 62 | 848×448 at (432,456): **40%** |
| AMC Review skipped (22) | 65 / 58 | 70 / 64 | 79 / 71 | 86 / 71 | 520×256 (14%) |
| AIME Review skipped (14) | 38 / 34 | 43 / 38 | 48 / 43 | 53 / 53 | 504×608 at (432,296): **32%** |

\*At 390 the scripted answers did not register, so there was no mistake to rework. The other phone states were captured.
The scripted run answered only 1–3 questions per exam, so the results pages show mostly blank rows. That shortens the
"By problem" list but does not change the score card or the rail findings.

Phone (390): 16 px gutters, statements 358 px (about 30–38 cpl), and 52–62% coverage above the fold. The only phone
dead band is about 80 px above "Questions" on idle pages (LER 360×80 at y 704), below three collapsed disclosures
(Topics, Read problems, About these sources). No phone page has a dead zone over 12% of the fold.

## Problems, worst first

### DENS-01 Critical: the idle exam page's right rail ends at y ≈ 726 and the rest is a blank strip ten screens tall
- Where: every idle AMC 8/10/12, AIME, USAMO, IMO, AHSME and AJHSME page at ≥ 1024 px. See `amc10-2023a-start-1440-full.jpg`
  and `amc8-2023-start-1440-full.jpg`.
- Measured at 1440: right column empty from y 888 to 8632, **440×7744 px (35% of the well)** on AMC 10 2023A and
  **440×10312 (34%)** on AMC 8. Page coverage is 34–39%. The grid's third row is 7861 px tall and holds a 24 px
  `<details>` summary.
- Fix (`components.css` §exam-layout, `[exam].astro` aside):
  1. Make the aside sticky inside its long row. It already sits in the 1fr row, so no markup move is needed:
     ```css
     @media (min-width: 1024px) and (min-height: 480px) {
       .exam-layout > .exam-aside { position: sticky; top: calc(var(--topbar-h) + var(--sp-4)); align-self: start; }
     }
     ```
  2. Give that aside real content: a **question navigator**, a grid of numbered links to `#preview-n`
     (`grid-template-columns: repeat(5, 1fr)`, 40 px cells, 4 px gap: 25 cells = 5×5 ≈ 216 px tall, 15 = 5×3, 30 = 5×6).
     Below it, the topics table open by default at ≥ 1024 (two columns, `#` and topic, 13 px), with a
     `max-height: calc(100dvh - topbar - 260px); overflow:auto`. The start card's buttons should follow too: wrap the
     start card, reading source and aside in one `<div class="exam-rail">` (cols 9–12, `grid-row: 1 / -1`, sticky) for
     the idle state only.
  - Target: the rail is visible at every scroll position; page coverage ≥ 50% at 1440 (from 36%); no empty rectangle
    taller than one viewport.

### DENS-02 Major: tournament rounds (HMMT, PUMaC) use 614 of 1120 px, with a 44 px rail
- Where: `hmmt-2026feb-geo-start-1440.png`, `pumac-2025-geo-a-start-1440.png`.
- Measured at 1440: fold coverage 29%, page 28%. The problem column is 614 px (`.inline-round { max-width: var(--measure) }`
  inside a 736 px track). The rail has "Read problems" (44 px) and Topics (24 px). LER 488×552 above the fold (24–28%)
  and **488×4240 down the page (38–40%)**. Each problem block is 360–420 px tall for a 3–4-line statement: the answer
  input is 384 px wide on its own row, plus a help line, the attribution and the solution link, then a 64 px section gap.
- Fix (`m2.css` `.inline-round`, `.inline-q`, `FreeAnswer`):
  - At ≥ 1280, set the answer beside the statement:
    `.inline-q { display:grid; grid-template-columns: minmax(0,1fr) 240px; column-gap: var(--sp-6); }` with the
    statement and attribution in col 1 and `.free-answer` in col 2 (`align-self:start`). Drop the round gap from
    `--space-section` (64) to `--sp-6` (32) and separate problems with a 1 px `--line` rule instead.
  - Give the rail the same sticky navigator as DENS-01 (#1–#10, marking which ones have a typed answer).
  - Target: problem column 736 px (statement still ≤ 64ch, since the 240 px answer column takes the rest); each problem
    ≤ 260 px tall; page coverage ≥ 45%; height 5131 → about 3300 px.

### DENS-03 Major: AHSME and AJHSME stack the "Untimed" card on top of the question list (overlap), and the rail is empty
- Where: `ahsme-1985-start-1440.png` and `ajhsme-1990-start-1440.png`. The card's bottom edge cuts through the
  "Questions" heading.
- Measured: `.exam-sheet` (the free-format card, 736×86 at y 236) and `.sheet-preview` (736×9932 at y 236) occupy the
  same cells, because `m2.css:1047` `.exam-layout.is-list > .exam-sheet { grid-column: 1 / span 8; grid-row: 1 / span 3 }`
  matches pages that also render the question preview. Right column: 384×9832 empty (33%).
- Fix (`m2.css` around line 1047): limit the rule to inline rounds and send the card to the rail elsewhere:
  ```css
  .exam-layout.is-list:has(.inline-round) > .exam-sheet { grid-column: 1 / span 8; grid-row: 1 / span 3; }
  .exam-layout.is-list:not(:has(.inline-round)) > .exam-sheet { grid-column: 9 / span 4; grid-row: 1; }
  ```
  Then apply DENS-01 (a sticky navigator whose cells link to `/p/<id>`). Target: no overlap; coverage ≥ 45%.

### DENS-04 Major: review modes (Rework mistakes, Review skipped) and AIME and proof running leave a third of the screen empty
- Where: `amc10-2023a-rework-1440.png`, `aime-2024i-rework-1440.png`, `aime-2024i-skipped-1440.png`,
  `aime-2024i-running-1440.png` and `usamo-2019-running-1440.png`.
- Measured at 1440:
  - Rework with one item: the rail is an 84 px card, leaving **496×576 empty under it (30%)**.
  - AIME skipped: `.rail-rows.rail-review` forces one column, so 14 rows run 15 × 30 px = 470 px down a 340 px card
    whose right half is empty (each row uses 95 of 314 px). LER 504×608 (32%).
  - AIME running: the answer field is 112 px wide on its own row with a 2-line hint under it, and LER 792×416 (35%).
  - USAMO running: the self-assess rail is 3 × 52 px, with LER 752×448 (35%).
- Fix (`m2.css`):
  - `.rail-rows.rail-review`: keep the two-column, column-flow layout of the running rail whenever there are more than
    8 items (`grid-template-rows: repeat(ceil(n/2), auto)`, set as a class `rail-rN` from `SplitView`, as `rail-r13`
    and `rail-r8` already are). The rail goes 470 → about 240 px tall.
  - AIME answer row: put the field and its hint on one line
    (`.split-q .aime-answer { display:flex; gap: var(--sp-4); align-items:center }`), with the field at 160 px and 48 px
    tall, and fold "Next question" and "Blank so far" into the same row. About 120 px is saved.
  - In review and proof modes, move the explanatory note ("Only the question you got wrong…", 1 line across 1120 px at
    y 146) into the rail card. Show the item's topic and difficulty (already public after grading) in the rail under
    the list, so the rail carries the context the left column can't.
  - Target: largest empty rectangle above the fold < 25% in every running and review state (now 30–40%).

### DENS-05 Major: an empty 856×184 band beside every exam title, plus a 64 px dead gap before "Questions"
- Where: every desktop exam page in idle and results states (red box in `*-start-1440.png` and `*-results-1440.png`).
- Measured: `.exam-head` is 1120×104 at y 100, but the breadcrumb, h1 and meta use about 260–600 px of that width.
  The LER above the fold is **856×184 (17–20%)** on every page. Then there is a 32 px row gap. On idle pages, the
  `#qp-h` "Questions" heading has `margin-top: 64px` (`--space-section`), so the left column's first 64 px under the
  start card's top edge are empty (`h2top 300` vs `.q-preview` top 236). The first statement starts at y 433 at 1440.
- Fix:
  - Move `.exam-head` into the 12-column grid as cols 1–8, row 1, and start the rail (start card) at row 1. The rail
    then begins at y 100 instead of 236, and the first statement rises about 136 px. In `[exam].astro`, render the head
    inside `.exam-layout`, or give the page a wrapper grid with `.exam-head { grid-column: 1 / span 8 }`.
  - `.q-preview > h2:first-child, .q-preview > #qp-h { margin-top: 0 }` (`m2.css`). This saves 64 px.
  - Target: the first statement at y ≤ 300 at 1440 (from 433); title-band LER < 8% of the fold.

### DENS-06 Minor: the results score card wastes its right side and its bottom-left corner
- Where: `amc10-2023a-results-1440.png`.
- Measured: the score card is 1120×466. `.result-strip` is capped at `max-width: calc(5*80px + 4*4px)` = 416 px in a
  544 px track, leaving 128 px of empty card. The score column ends about 100 px above the card's bottom. Then there is
  a 64 px `margin-bottom: var(--space-section)` gap before "By problem". In untimed mode the pacing slot is empty, so
  the right rail holds only "Read problems" (88 px) beside a 736 px list.
- Fix (`components.css:2248`): for AMC, use `grid-template-columns: repeat(10, minmax(var(--target), 1fr)); max-width: none`
  (25 cells = 10/10/5, 48 px cells). The strip goes 416 → 156 px tall and the card 466 → about 330 px. Change the score
  card's `margin-bottom` from `--space-section` to `--sp-6`. When there is no pacing chart, open the topics table in
  the rail with each row's difficulty, which is public after grading.
  - Target: "By problem" first row above the fold at 1440 (now at y 880).

### DENS-07 Polish: on phones, three collapsed disclosures and an 80 px gap sit before the questions
- Where: `amc10-2023a-start-390.png`.
- Measured: after the start card, Topics (44 px), Read problems (108 px) and About these sources come before
  "Questions", then an 80 px empty band (LER 360×80 at y 704). "Questions" starts at y 802, on the second screen.
- Fix: on < 640 px, put "Read problems" in one line under the start card's note (`.reading-source .rs-line` inline,
  13 px), move Topics after the question list, and set `#qp-h { margin-top: var(--sp-5) }`. Target: "Questions" and the
  first statement start above y 650.

## Proposed density system for exam pages

- **Well**: keep 1120 px with 32 px gutters (≥ 640) and 16 px (phone). Margins stay.
- **Desktop grid (≥ 1024)**: main area in cols 1–8 (736 px at 1440, 632 px at 1024) and the rail in cols 9–12
  (352 / 304 px). **The rail is sticky** (`top: topbar + 16px`) on every exam page state, so the right column is never
  an empty strip.
- **Rail contents per state**:
  - Idle: start card, then a question navigator (5-column grid of 40 px cells), then topics (open).
  - Running: the answer list (two columns, as now).
  - Review: the answer list in two columns, plus the review note, plus topic and difficulty for the current item.
  - Results: pacing or topics with difficulty.
- **Vertical rhythm on exam pages**: 32 px between major blocks, not 64 (`--space-section` stays 64 for marketing
  pages). Headings that open a column have `margin-top: 0`.
- **Statements**: ≤ 64ch (677 px at 20 px serif). This holds now and must not grow; density comes from using the rail,
  not from wider text.
- **Targets**: at ≥ 1024, every exam state has ≥ 45% page coverage inside the well, a largest empty rectangle < 25% of
  the fold, and no empty rectangle taller than one viewport. Phones stay at ≥ 50% fold coverage.

## Keep

- The running AMC split at 1280 and 1024 (65–73% fold coverage). The two-column answer rail (13 + 12) is dense and
  stays beside the question.
- Phone layouts: 16 px gutters, a full-width statement, the sticky bottom bar, and 70–86% coverage while running.
- 64ch statements at 20 px serif. Line length is right, so don't widen the text to fill space.

Constraints checked: every fix is static CSS or build-time markup (CSP hashes unaffected, no inline styles). KaTeX
stays build-time, diagram plates are untouched, and no new JS is needed: the navigator is plain anchors and
`position: sticky`.
