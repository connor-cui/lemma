# Visual critique, real library: math and diagrams (realA)

Lens: math and diagrams. Build: `apps/web/dist`, served by wrangler on 127.0.0.1:5260 with the real library (16,816 problem records, 1,268 exams). I drove it with one headless Chromium at 390×844, 1280×800 and 1440×900, in light and dark, plus DPR 2 and 3 crops of plates. Every number comes from `getComputedStyle` / `getBoundingClientRect` in the live page, or from a streaming scan of `apps/web/src/data/generated/problems.json`, which I read line by line and never loaded whole. Two of the sweeps run without images: 186 problems with long `\text` choices and 400 random slugs, each at 390 and 1280. Screenshots: `docs/reviews/m2/shots/realA-math-diagrams/`.

Library facts behind the findings:
- 1,275 diagrams on 1,232 problems. 1,268 are AoPS PNGs and 7 are SVGs. 1,265 sit in the statement and 10 are choice figures.
- PNG natural width: p10 287, median 504, p90 950, max 2,068 px. 37 are under 200 px and 110 are over 1,000 px.
- 1,248 of the 1,268 PNGs have the generic alt "Figure n for problem n". In 57 of them the number in that alt is wrong.
- 0 `katex-error` spans, 0 leaked TeX commands, 0 `[asy]` blocks. 2,294 statements have display math and 1,353 problems have fraction choices.

## 1. Verdict: 6/10

Plain text-and-math problems read well: KaTeX is clean, no TeX leaks across 16.8k records, display math sits in a scroll box with an edge cue, and the C20 light plates hold in dark mode. AoPS PNGs are 96 % transparent, so they take the plate tone with no halo. Three things keep the score down:

- **Enlarging raster figures is broken.** The zoom view applies the SVG rule (2× natural) to bitmaps. A 1,284 px AoPS PNG opens at 2,568 px, which is 7.6× its size on the page on a phone. The first frame is an empty plate, and on desktop you see one label.
- **Figures push the answers off screen in the timed exam.** At 1280×800 and 1440×900 the first choice lands below the fold on figure questions: y = 818, 914 and 1,010 px.
- **The real library breaks layouts the fixtures never did.**
  - 150+ problem pages scroll sideways at 390 because a `\text{…}` choice can't wrap (156 of 186 pages with long `\text` choices).
  - The one Tier C figure-choice problem squeezes its statement into a 194 px column at 1280.
  - The IMO/USAMO start page says "Read problems: On this page" and shows no problems.
  - About 190–280 figures render at under half their natural size, so their labels are roughly 5–10 px.

None of these is a matter of taste, and most are a few lines of CSS or a build-time rule.

## 2. Problems, worst first

### MD-R01 · Critical: the zoom view blows rasters up to 2× natural (4–8× the size on the page) and opens on blank plate
- **Where:** every raster figure. Shots: `p-amc10-2023a-20@390-zoom.png` and `p-amc10-2023a-20@1280-zoom-dark.png` (2023 AMC 10A #20).
- **Measured:** natural 1,284 px. In the zoom view the image is **2,568 px** wide. The bar reads "Shown at 7.6× the size on the page" at 390 and "4.2×" at 1280. At 390 the pan region is 356×722 against a 2,584×860 image. It opens centred, on the white gap between the two grids, so the first frame is an **empty plate** (blank apart from the caption). At 1280 the first frame shows a fraction of each grid and one letter label ("B", "G"). Because the bitmap is upscaled 2×, it is soft at every DPR. `zoomWidth()` in `apps/web/src/lib/figure.ts` takes max(2W, 1.5 × inline, label rule), and for a PNG over about 640 px that always exceeds the viewport. That covers about 25 % of the 1,268 rasters (p75 width 670).
- **Benchmark:** Apple's product galleries and the AoPS Wiki image viewer open on fit-to-screen, then let the user zoom in. Brilliant's figure zoom fills the viewport with the whole figure. None of them opens beyond 1× bitmap pixels by default.
- **Fix:** in `apps/web/src/lib/figure.ts`, branch on the file type. For raster (`/\.(png|gif|jpe?g)$/`), open at **fit**: `w = min(natural, panClientWidth, panClientHeight × W/H)`, and never below the inline width × 1.25. Offer one "Actual size" toggle that sets `w = natural` (1× bitmap, which is the sharpest a PNG gets). Keep 2W for SVG. In `DiagramPlate.astro`, pass `data-raster` on the zoom `<img>`, and change the static fallback `zoomWidth` to `max-width:100%` for raster. Since the zoom view then fits, centring the scroll is moot. Word the bar "Whole figure · tap Actual size to read labels".

### MD-R02 · Major: in the running exam, a figure pushes every choice below the fold on desktop
- **Where:** `/exams/amc10/2023a` after Start. Shots: `exam-amc10-2023a@1280-running-q11.png`, `…-q20.png`, `…-q24-dark.png`, `…@1440-running-q15.png`.
- **Measured:** first choice top, against the viewport height:

  | Question | Viewport | Figure (W×H) | First choice top | Below the fold by |
  |---|---|---|---|---|
  | Q11 | 1280×800 | 306×306 at y = 436 | 818 | 18 px; "YOUR ANSWER" itself sits at 797 |
  | Q20 | 1280×800 | 677×239 | 783 | most of the row |
  | Q24 | 1280×800 | 348×306 | 914 | 114 px |
  | Q15 | 1440×900 | 402×402 (cap 24rem) | 1,010 | 110 px |

  Above the question the page spends **about 230 px** on the exam H1 and meta plus the timer row, then 60 px on the question header. The figure cap (`--fig-max-h`) was tuned for `/p`, where the head is shorter. layout-spec's rule that the whole problem and its answer are on screen fails exactly on the geometry questions where flicking between figure and choices matters most.
- **Benchmark:** Bluebook (College Board's public guides) keeps the figure beside the stem and the answers in a fixed pane. The question area never scrolls choices out of reach. Brilliant puts figures to the side of short stems on wide screens.
- **Fix:** do two things.
  1. **Tighten the cap inside the split exam** (`apps/web/src/styles/m2.css`): `[data-testid="split-exam"] { --fig-cap: max(10rem, min(calc(100dvh - 38rem), 18rem)); }`. That gives 224 px at 800 tall and 288 at 900.
  2. **Put narrow figures beside the stem at ≥ 1024.** At build time in `DiagramPlate.astro`, add `class="plate-figure is-narrow"` when `W/H ≤ 1.3`. In the split-exam question panel, use `.qp-body:has(.is-narrow) { display:grid; grid-template-columns: minmax(0,1fr) auto; column-gap: var(--sp-5); }` with the figure in column 2 and capped at `--fig-cap` tall. Q11, Q15 and Q24 then fit with all five choices on screen.

  Also, once running, collapse the 2-line exam head to a 1-line title in the timer row (`main:has([data-testid="split-exam"]) .exam-head h1 { font-size: var(--fs-h2) }`, or hide the meta line). That buys about 90 px.

### MD-R03 · Major: long `\text{…}` choices can't wrap, so about 150 problem pages scroll sideways on phones
- **Where:** `/p/ahsme-1998-20` (choice E "There is not enough information to determine the number."), `/p/ahsme-1950-37` (717 px), `/p/ahsme-1951-10` (837 px). Statements too: `/p/ahsme-1976-11` (**1,113 px**) and `/p/aime-1993-3` (676 px, a `\begin{array}` data table). Shots: `p-ahsme-1998-20@390.png`, `p-ahsme-1950-37@390.png`, `p-aime-1993-3@390.png`, `p-ahsme-1976-11@390.png`.
- **Measured:** 339 choices on 150 problems hold a `\text` run of 35 or more characters. Of the 186 pages swept with 30+ character runs, **156 have `scrollWidth > 390`** at 390×844: AHSME 126, AMC 12 13, AMC 10 8, AJHSME 7, AMC 8 2. None does at 1280.
  - Mechanism: KaTeX turns the spaces in `\text` into `&nbsp;` inside an inline-block `.base`, so the run is unbreakable. `ul.choices` is a grid with an implicit `auto` column, so one 575 px choice widens **all five** rows and the page.
  - In `aime-1993-3` the table's value columns are cut off at the right edge, and the page itself pans sideways, not just the table.
  - On exam pages the effect is worse: the sideways scroll affects the whole page.
- **Benchmark:** the AoPS Wiki wraps these choices as text (they are images there, but the booklet sets them as prose). Khan Academy's renderer typesets prose choices as text, never as math.
- **Fix:**
  1. **Build time** (`tools/import/src/content.ts`, choice splitter): when a choice's TeX is `\text{…}` or `\mathrm{(X)}\ \text{…}` with fewer than 3 math tokens, emit it as plain HTML text with inline KaTeX for the math only. Do the same for statement `\text` runs of 30 or more characters (12 problems).
  2. **CSS safety net** (`apps/web/src/styles/components.css`): `ul.choices { grid-template-columns: minmax(0, 1fr); }`, `.choice-body { min-width: 0; overflow-x: auto; }`. Put block arrays in the statement in the same scroll box as `.math-display` (`packages/render/src/statement.ts`: wrap `\begin{array}`/`tabular` output in `<div class="math-display" tabindex="0">`).
  3. **Test:** add an e2e sweep: `/p/ahsme-1998-20`, `/p/ahsme-1976-11` and `/p/aime-1993-3` have `scrollWidth === 390`.

### MD-R04 · Major: the IMO and USAMO start pages show no problems despite "Read problems: On this page"
- **Where:** `/exams/imo/2023` and `/exams/usamo/2019` before Start, at every width. Shot: `exam-imo-2023@1280.png`.
- **Measured:** 0 `.statement` and 0 `.katex` on the page. The 8-column left area is empty (about 700×560 px of bare paper at 1280), and the right card holds the only content. After "Start Day 1" or "Work untimed" there are 77 KaTeX nodes and the problems render well (`exam-imo-2023@1280-day1.png`). AMC/AIME start pages list every question before you start (`exam-aime-2024i@1280.png`). Proof exams, which are the ones students most want to read first, don't.
- **Fix:** render the same question list in the proof-exam start template that the AMC/AIME pages use (`apps/web/src/pages/exams/[contest]/[exam].astro`, the `format === 'proof'` branch), grouped "Day 1 / Day 2". If that is deliberately deferred, remove "On this page" from the Read-problems row so it doesn't promise content.

### MD-R05 · Major: on phones, wide AoPS figures shrink to 0.18–0.5× and their labels to about 5–10 px
- **Where:** `/p/ajhsme-1998-23` (1,904×350 shown at 340×63, **0.18×**), exam Q20 at 390 (1,284 → 340 px, **0.26×**; the cell letters R/B/W/G are about 6 px, `exam-amc10-2023a@390-running-q20.png`), `/exams/hmmt/1998-february-geometry` #1 and #9 (0.36–0.39×).
- **Measured:** AoPS labels are about 20–22 px at natural size (measured on 2011 AMC 10B #9 at 0.95×). Modelling the plate rule over all 1,263 raster statement figures, labels at about ≤ 10 px:

  | Width | Figures under 0.5× (labels ≈ ≤ 10 px) | Figures under 0.35× | Figures upscaled over 1.25× |
  |---|---|---|---|
  | 390 | **284** | 116 | 108 |
  | 1280 | **192** | 44 | 110 |

  The phone hint "Labels are small: enlarge the figure to read them." prints under **every** raster at 390, including the label-free triangles in AJHSME 1998 #23. Then MD-R01 makes "enlarge" fail.
- **Benchmark:** Apple's spec pages let wide technical diagrams scroll horizontally inside a frame with an edge cue instead of shrinking type below 11 px. The project's own `.math-display` already does this.
- **Fix:**
  - In `DiagramPlate.astro`, for rasters only, give the image a floor scale of 0.5×. The plate is `overflow-x:auto` with the same `local`-attachment edge shadow as `.math-display`, and the image width is `max(column − 18, 0.5 × W)`, capped at 2W as now. Wide figures then pan, with the start of the figure in view.
  - Show the "Labels are small" hint only when the static inequality `W > 2 × 340` holds (build time), not on every raster.
  - C19's 343 px column rule is unaffected for SVG.

### MD-R06 · Major: a Tier C figure-choice problem squeezes its statement into a 194 px column on desktop
- **Where:** `/p/amc8-2006-10` at 1280. Shot: `p-amc8-2006-10@1280.png`. Compare `/p/o-0005`, a Tier O problem that is fine at 640 px.
- **Measured:** `.problem-layout.is-stacked` has `grid-template-columns: minmax(0,1fr)` (m2.css:969). The `:has(.choices-figures)` rules in components.css:1383–1399 still place children at `grid-column: 1 / span 8`, which creates 7 implicit columns. The computed template is `194px 0 0 0 0 0 0 15px 15px…`. The statement wraps to 10 lines of 2–4 words, the choice figures are 95 px (0.38×), and Submit floats to the right of tile C.
- **Fix:** in `apps/web/src/styles/m2.css`, inside the same media query: `.problem-layout.is-stacked:has(.choices-figures) :is(.problem-main, .answer-form > *, .answer-form > astro-slot > *, .hints, .solution-body, .answer-inputs, .answer-bar, .answer-secondary) { grid-column: 1 / -1; grid-row: auto; }`. Or scope the components.css block with `:not(.is-stacked)`. Add `/p/amc8-2006-10` to `e2e/plate.spec.ts` with an assertion that the statement is at least 560 px wide at 1280.

### MD-R07 · Minor: KaTeX at 1.21em on every exam and round page (shared with TYPO-R01)
- **Measured:** the `.katex`/parent ratio is **1.21** on `/exams/amc10/2023a`, `/exams/aime/2024i`, `/exams/amc12/2019b`, the HMMT rounds and the running IMO/USAMO days, against **1.10** on `/`, `/shuffle` and `/p/*`. In "a 9-kilometer-long walk … for 4 hours" (2024 AIME I #1) the 9 is 24.2 px next to a 20 px "4". This matters most here because exam pages are where students read 25 problems in a row.
- **Fix:** `.katex.katex { font-size: 1.1em; }` in `apps/web/src/styles/components.css`, or load `katex.min.css` before `tokens.css` once in `Base.astro`. TYPO-R01 has the details.

### MD-R08 · Minor: figure alt text is generic, and wrong on 57 figures, and the zoom view prints it as the caption
- **Where:** the zoom caption reads "Figure 1 for problem 20". On the AMC 10A 2023 exam, Q11's figure is announced and captioned "Figure 1 for problem 9", and Q24's is captioned "…problem 18", because the AMC 12 numbering came in with the shared problems.
- **Measured:** 1,248 of 1,268 PNG alts are "Figure n for problem n", and 57 carry a number that differs from the problem's own. The zoom view shows this alt as visible body text under the figure, so a sighted user sees the wrong number too.
- **Fix:** in `tools/import/src/content.ts`, build the fallback alt from the record's own `exam_id`/`n` ("Figure for 2023 AMC 10A Problem 11"), never from the source page. In `DiagramPlate.astro`, don't print a generic alt as the zoom caption (hide `<p>{d.alt}</p>` when it matches `/^Figure \d+ for problem/`).

### MD-R09 · Minor: fraction choices are set in display style, so rows grow and their heights differ
- **Where:** `/p/amc10-2011b-9` (row heights 70/64/70/76/70), the landing specimen (B "27/2" is 70 against 64), `/p/ajhsme-1998-23` at 390 (all five rows 66 px with stacked 22 px numerals).
- **Measured:** every choice is wrapped in `\displaystyle` (`<mstyle displaystyle="true">`). A 5-choice list with fractions costs about 30 px more than one without, and mixed lists look ragged. The booklet and the AoPS Wiki set `\frac` choices in text style inline. Students recognise answers faster when the rows are even.
- **Fix:** in `packages/render/src/problem.ts`, render choices with `displayMode:false` and no `\displaystyle` (keep `\dfrac` only where the source asks for it), and give rows `min-height: var(--row-h)` with `align-items:center`, so every row is 64 px. Keep 1.1em.

### MD-R10 · Polish: tournament PDF crops are opaque white and some carry stray source text
- **Where:** `/exams/hmmt/1998-february-geometry`. The figures are 91–97 % opaque white, so a #fff box shows inside the #fbfaf7 plate (`exams-hmmt-1998-feb-geo-9@1280.png`). #9's figure includes a cut line of the PDF's own statement ("…dius 6, and O₁O₂ = 20, calculate (TR)(TS).") above the drawing. `/p/aime-1996-1` (111 px, opaque) is upscaled 2× and soft at DPR 2 (`p-aime-1996-1@1280-dpr2-plate.png`).
- **Fix:** in the content pipeline (`tools/import`), add a warning when a raster's top 15 % holds text-like rows, so the crop gets reviewed. Map pure white to transparent for PNGs with ≥ 85 % #fff pixels (C15 hash change, so do it as a content task). In `DiagramPlate.astro`, cap the upscale for rasters at 1.5× natural (2× stays for SVG).

## 3. Proposed system for this lens

| Element | Target |
|---|---|
| Inline math | KaTeX 1.10em everywhere (one stylesheet order). Inline `.katex` + trailing punctuation wrapped in `.nobr` at build time |
| Display math, arrays, tables | Always in `.math-display` (scroll box with edge cue, `tabindex=0`). Never widens the page |
| Prose in choices | Plain HTML text when the choice is `\text{…}`. `ul.choices { grid-template-columns: minmax(0,1fr) }` |
| Fraction choices | Text style, row `min-height: var(--row-h)`, `align-items:center` |
| SVG figures | min(column − 18, 2W, cap × W/H) as now. Zoom 2W |
| Raster figures | Scale in [0.5×, 1.5×] of natural. Under 0.5× the plate pans (edge cue) instead of shrinking. Zoom opens at fit, plus an "Actual size" (1×) toggle |
| Figure cap | `/p`: as now. Split exam: `max(10rem, min(100dvh − 38rem, 18rem))`. Narrow figures (W/H ≤ 1.3) beside the stem at ≥ 1024 |
| Hint text | "Labels are small" only when W > 680 (raster) or `label_px_natural × scale` < 11 (SVG) |
| Alt fallback | "Figure k for {exam label} Problem {n}" from the record itself. Never shown as a visible caption |
| Guards (e2e) | `scrollWidth === innerWidth` at 390 on a fixed sample of 20 known-wide problems. First choice top < `innerHeight` on exam Q11/Q24 at 1280×800. Statement width ≥ 560 on `/p/amc8-2006-10` |

## 4. Keep

- Build-time KaTeX across 16.8k statements: 0 render errors, 0 leaked TeX commands, MathML present for AT.
- `.math-display` with the background-attachment edge cue: real long displays (2019 AMC 12A #21, 156 px of overflow at 390) scroll inside the statement, and the page stays put.
- C20 plates: #fbfaf7 in both themes, 6 px radius, 18 px chrome. AoPS PNGs are transparent, so they sit cleanly on the plate in dark mode (`p-amc10-2011b-9@1280-dark.png`).
- Figures stay where the source puts them, including mid-statement (HMMT 1998 #1, #2, #5: stem, then figure, then question), which matches the booklet.
- Statement measure: 622 px at 20/32 on `/p` and 677 at 20/32 on exam pages, both in the Source Serif statement face.
- The "Figure not drawn to scale." line, taken from the source and printed under the plate.
