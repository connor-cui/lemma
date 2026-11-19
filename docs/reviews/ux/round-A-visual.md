# Round A visual review of the layout round (2026-11-18)

Reviewer: `visual-reviewer` agent (did not write the code). Build: `apps/web/dist` as built from the working tree
(newer than every file in `apps/web/src`), served with `wrangler dev --port 4610 --ip 127.0.0.1 --var
TRAINER_RL_OFF:1 --persist-to .wrangler/state-4610`, driven by throwaway Playwright scripts (Chromium; WebKit for
the phone bar and the Try-again check). Sizes: 390×844, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080, plus 360×780,
844×390 (phone landscape) and simulated on-screen keyboards (390×500, 1024×420). Light and dark.
Screenshots: `docs/reviews/ux/shots/round-A-visual/` (59 PNGs, `<page>[-state]_<width>_<scheme>.png`, viewport
shots unless named `-full`). All values are CSS px measured in the DOM. "y" is from the top of the viewport unless
I say "document".

Compared against `docs/design/layout-spec.md` §1–§5 and the implementer's record `fixes-layout.md`; earlier IDs are
from `visual.md` (VIS-nn).

## 1. Summary

Most of the spec is built as written and works. The phone action bar is sticky in Chromium and WebKit (Submit at
y = 795 of 844 on every problem). Problem pages are two panes from 1024 px, and every problem's figure, first choice and
Submit are on screen from 1024×768 up. The AMC sheet is two columns at 768 and ≥ 1280. The results strip, the 72 px
bank rows, the bottom filter bar and the light plates in dark mode (including the zoom dialog) all hold.
There are six Major problems. In the **retry state the phone bar grows to 149 px** and covers the figure. **Try again
shows "Choose an answer first." straight away** in both engines (a Preact button-reuse bug), and on phones that
error sits half under the bar. On `o-0001` at **1024×768 and 1280×800 the question sentence is below the fold**, even
though the layout test passes, because the test only checks the figure and the first choice. At **1024×768 the sheet
stays one column** (14 of 25 rows on screen). A 14rem aside would make it two columns and put all 25 rows on one
screen, and I checked that by injecting the CSS. **Solutions open in the 384 px sticky aside** and scroll in two
directions inside it. **Figure choices shrink to 95 px on desktop**, against 147 px on a phone. In those last three cases,
following the spec literally gives a worse page than an alternative I measured. Everything else is Minor or Polish:
row rhythm, the dark-mode badge, tablet edge cases and separators.

## 2. Earlier Majors: re-check

| VIS | Status in the running site | Evidence |
|---|---|---|
| VIS-01 (`/p` ≥ 1024, figure vs answer) | **Fixed.** Grid 608 + 48 + 384 (528 at 1024). Choices start at y = 110 and Submit is at y = 372–402 at every desktop size. Figure 416×416 (`o-0001`), 590×369 (`o-0004`, 510×319 at 1024). **Remaining:** the question sentence after the figure is off screen at 1024×768 and 1280×800 (VA-03). | `p-o-0001_1024_light.png`, `p-o-0001_1440_light.png`, `p-o-0004_1024_light.png` |
| VIS-02 (figure choices) | **Fixed on phone and tablet:** 2-up at 390 (figures 147 px, tiles 175×267), 3-up at 768 (169 px). **Regressed on desktop:** 95 px figures in the aside (VA-06). | `p-o-0005-full_390_light.png`, `p-o-0005_768_light.png`, `p-o-0005_1280_light.png` |
| VIS-03 (phone Submit) | **Fixed.** The bar is sticky at 788–844 in Chromium and WebKit (still at 788 after scrolling 300 px, docking at its natural place at 600). After a miss the page scrolls so that the result (y = 714) and *Try again* are on screen. **Remaining:** the retry state (VA-01, VA-02). | `p-o-0001_390_light.png`, `p-o-0005-webkit_390_light.png`, `p-o-0001-miss_390_light.png` |
| VIS-04 (choice size, display math) | **Fixed.** Choices are 18 px (phone) and 19 px (desktop), with fractions in display style. **Remaining:** uneven rows and a tight fit (VA-09). | `p-o-0003_390_light.png`, `p-o-0003_1440_light.png` |
| VIS-05 (reading source on phone) | **Fixed.** The source line sits at document y = 296, above *Take as exam* (y = 422). Topics are in a `<details>` at y = 767. | `exam-amc10-2023a-idle_390_light.png` |
| VIS-06 (sheet fits one screen) | **Fixed at 768 and ≥ 1280:** two columns of 344 px. With the sheet header at the top, all 25 rows are on screen at 768×1024, 1280×800, 1440×900 and 1920×1080. **Not fixed at 1024×768:** one column, 14 of 25 rows (VA-04). | `exam-amc10-2023a-sheet_768_light.png`, `…sheet_1280_light.png`, `…sheet_1024_light.png` |

Minor VIS items, checked: the VIS-07 strip is a 5×5 grid of 56×44 cells linking to the rows, with topics on line 2
and the topic table hidden once graded. VIS-08: all 45 rows are 72 px at both 360 and 390. VIS-09: the filter sheet
has a 44 px *Close*, and *Clear all* / *Show 45 problems* stay at y = 792–836 after scrolling the sheet to the end.
VIS-10: the facets are in the specified order. VIS-11: aligned columns with a header row, see VA-12. VIS-13: the
banner is 40 px on desktop and 60 px at 390 (one line in a 44 px target). VIS-14: the `/settings` measure is centred
at 1920 (x = 672 + 576). VIS-15: "AMC 8 · no problems yet". There is no horizontal scroll at any size I tested.

## 3. Findings

| ID | Page | Device class | Severity | What I saw | Why it matters | Concrete fix | Screenshot |
|---|---|---|---|---|---|---|---|
| VA-01 | `/p/*` retry state | Phone, tablet (< 1024) | **Major** | After *Try again*, the sticky bar holds "Choose an answer ↓", the 17 px bold message "Try again: one more answer, then the answer is shown." on 2 lines, and *Submit* + *Show answer*. It is **149 px tall** (695–844 of 844, 18 % of the screen), sticky from the first line of the problem. Scrolled to the top, it covers the figure's lower edge and *Enlarge*. On desktop the same block is 140 px, but static. | The spec gives the bar `--actionbar-h` (56 px) and says feedback must never cover content. In the second try, when the student most needs to see the figure again, a sixth of the phone is chrome. | `AnswerBox.tsx` + `components.css`. Keep the bar one row: drop `answer-bar-status` while `retrying`, and move the long explanation out of the bar into `.answer-secondary` (or shorten it to "1 try left" in the bar). Add `.answer-bar .result-line{font-size:var(--fs-15);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` below 1024. In `layout.spec`, assert that the bar is ≤ 56 px + safe area in **every** state (unanswered, selected, miss, retry, resolved). | `p-o-0001-retry-top_390_light.png`, `p-o-0001-retry_390_light.png` |
| VA-02 | `/p/*` *Try again* | All | **Major** | A mouse click on *Try again* immediately shows the field error **"Choose an answer first."**. Seen in Chromium and WebKit, at 390 and 1440. Cause: the `type="button"` *Try again* and the `type="submit"` *Submit* that replaces it are the same Preact DOM node. The re-render runs in the microtask after the click listener, before the activation behaviour, so the click submits the empty form. At 390 in Chromium the error (y = 685–707) is half under the bar's top edge (695). | The student did nothing wrong and is told off in orange text that is half hidden. It looks broken, right at the moment of a miss. | `AnswerBox.tsx`: give the buttons distinct keys (`key="try-again"` and `key="submit-retry"`), or call `e.preventDefault()` in `onTryAgain`. Below 1024, render `.field-error` inside the bar, or give it `scroll-margin-bottom` equal to the bar, so it is never under it. Add an e2e check that no `.field-error` exists after *Try again*. | `p-o-0001-retry_390_light.png` (orange text under the bar) |
| VA-03 | `/p/o-0001` (figure, then the question) | Laptop 1024×768 and 1280×800; phone | **Major** | The question "What is the area of △AEF?" comes after the figure and sits at y = 792–822. It is below the fold at 768 and 800, and visible only from 1440×900. `layout.spec` passes because it checks the figure's bottom and the first choice, not the end of the statement. On the phone the same sentence is at 786–814, exactly under the bar (788–844). The figure chrome costs 70 px of this: *Enlarge figure 1* (y = 727) and *Description of figure 1* (y = 752) are on separate lines. | This breaks the spec's one rule ("the whole problem … without scrolling") on the most common laptop size. Without the question, the student reads a figure without knowing what to find. | (a) In `DiagramPlate.astro`/`components.css`, put *Enlarge* and the *Description* disclosure on one row (`.plate-figure figcaption{display:flex;gap:var(--sp-4);align-items:center}`). That saves about 25–44 px on every width. (b) Make the desktop cap height-aware in `tokens.css`: `@media (min-width:1024px){:root{--fig-max-h:min(calc(100dvh - 26rem),26rem)}}`, which gives 352 px at 768 and 384 at 800. Together they bring the question's bottom to about 735 at 768 and 765 at 800. (c) In `layout.spec`, assert that the last child of `.statement` is on screen. | `p-o-0001_1024_light.png`, `p-o-0001_390_light.png` |
| VA-04 | `/exams/amc10/*` sheet | Tablet landscape / small laptop 1024×768 | **Major** | The sheet container is 672 px, below the 700 px threshold, so it is one column. Each row is 672 px wide, but its content ends at 324 px, leaving 348 px of blank rule. With the sheet header at the top, **14 of 25** rows are on screen, and the sheet is 25 × 45 = 1,125 px. The aside is 256 px and holds three short links and two disclosures. **Tested alternative** (CSS injected into the page, no source changed): `grid-template-columns:minmax(0,var(--col-sheet)) minmax(14rem,1fr); column-gap:var(--sp-5)` makes the sheet 712 px, which gives two columns. The last row ends at y = 689, so **25 of 25 rows** are on screen. | 1024×768 is the iPad in landscape and the smallest laptop class. It is the device most likely to sit beside a paper booklet, and it's the one width where the one-screen sheet (VIS-06) still fails. One column here is not right. | `components.css` `.exam-layout` at ≥ 1024: aside `minmax(14rem,1fr)`, `column-gap: var(--sp-5)`. Or keep 16rem and lower the container query to `@container (min-width: 672px)` with `.sheet-rows-mc5{column-gap:var(--sp-5)}` ((672 − 24) / 2 = 324 = row content). Add 1024×768 to the `layout.spec` sheet test. | `exam-amc10-2023a-sheet_1024_light.png` (now), `exam-amc10-sheet-ALT-proposal_1024_light.png` (proposal) |
| VA-05 | `/p/*` after *Show our solution* | Laptop, wide (≥ 1024) | **Major** | The solution renders inside the sticky aside: 384 px wide, `max-height` 688 px at 768. On `o-0003` the aside content is **1,040 px** in that 688 px box, and its display math is **589 px wide in a 370 px box**. That is a horizontal scroller (with fade) inside a vertical scroller, inside a scrolling page. At 1440×900 it is still 1,040 in 820. The 608 px main column beside it is empty below three lines. `o-0001`: 921 in 688; `o-0004`: 958 in 688. The page itself also scrolls 12 px when focus moves to the solution. | Reading a worked solution is the review step. Two nested scroll areas, with the wheel scrolling whichever one is under the pointer, and a 35–40 character measure for math, make it worse than the phone, where the solution flows at 356 px with no inner scroll. Following the spec ("solution after reveal" in the panel) looks worse here than one column. | `components.css`: once resolved, stop the aside being a scroll box: `.problem-aside:has(.result-panel){position:static;max-height:none;overflow:visible}`. Better still, switch the resolved problem to one column at the 38rem measure, so the solution gets 608 px: `.problem-layout:has(.solution-body){grid-template-columns:minmax(0,var(--col-main))}`. The DOM order stays the same: statement, then choices with marks, then solution. The side-by-side review in spec §7 can replace this later. | `p-o-0003-solution_1024_light.png`, `p-o-0001-solution_1024_light.png` |
| VA-06 | `/p/o-0005` (figure choices) | Laptop, wide (≥ 1024) | **Major** | The spec's "3 + 2 in the aside" makes 123×207 px tiles with **95×95 px figures**, smaller than on the phone (147) or tablet (169), and below the 120 px natural size. The main column (608 px) holds one 30 px line. Each tile's link "Enlarge the figure for choice A" wraps to 2 lines. | Comparing shapes is the task. The desktop shows them smallest, while two thirds of the grid is empty. | `components.css`: swap the column widths when the choices are figures: `.problem-layout:has(.choices-figures){grid-template-columns:minmax(0,24rem) minmax(0,var(--col-main))}`, with `.problem-aside .choices-figures{grid-template-columns:repeat(3,minmax(0,1fr))}`. That gives about 196 px tiles and about 170 px figures, with the one-line stem in the 24rem column. Shorten the visible link to "Enlarge" and keep "the figure for choice A" in a `.visually-hidden` span (`DiagramPlate.astro`). | `p-o-0005_1280_light.png`, `p-o-0005_1024_dark.png`, `p-o-0005_768_light.png` |
| VA-07 | `/p/o-0005` keyboard | Phone | Minor | After *Choose an answer ↓*, ArrowDown to (E) puts the E tile at y = 684–899 with the bar at 788. Its figure is under the bar and off screen. `scroll-padding-bottom` works on the focused element, which is the 44×44 invisible radio at the tile's top-left (684–728, visible), not the 215 px tile. | The focused choice must be fully visible (WCAG 2.4.11). | `components.css`: let the radio cover the whole tile (`.choice input{inset:0;width:auto;height:auto}`), so scroll-into-view uses the tile's box. | `p-o-0005-full_390_light.png` |
| VA-08 | `/p/*` choices | All | Minor | Row heights are uneven. `o-0001`: 46/50/46/46/46 on phone and 46/52/46/46/46 on desktop, because only (B) has a fraction. A display-style fraction fills its tile with about 2 px to the border (`o-0003`, numerator at y = 112 in a tile starting at 110). | Five options read as a set. One taller row, and fractions touching the border, break the rhythm the tiles are meant to give. | `components.css`: `.choices:has(.mfrac) .choice{min-height:56px;padding-block:6px}` (or `--row-h`-based), so every row in a set has the same height and a fraction gets 6 px of air. | `p-o-0003_1440_light.png`, `p-o-0001_1440_light.png` |
| VA-09 | `/p/*` desktop panel | Laptop, wide | Minor | The bar row (result line, *Submit* / *Try again*) touches choice (E): E's bottom is at 378 and the bar's top at 378, a 0 px gap, against 8 px between choices. | The primary action reads as a sixth choice. | `.problem-aside .answer-bar{margin-top:var(--sp-3)}` at ≥ 1024. | `p-o-0001-miss_1440_light.png` |
| VA-10 | `/p/o-0002` (AIME field) | Tablet landscape with soft keyboard | Minor | With `interactive-widget=resizes-content`, Android Chrome shrinks the viewport when the keyboard opens. At 1024×768 → 1024×420, the `(min-height:480px)` condition fails, so the page **flips from two panes to one** while the student types. The field jumps from x = 608, y = 140 to x = 208, y = 315. At 390×844 → 390×500 the behaviour is right: field at 395–439, bar at 444–500, directly above the keyboard. | A layout swap on focus is disorienting, and it happens only to tablet users. The height rule exists for phones in landscape, but phones are < 1024 wide anyway (the largest is about 932), so the height term only ever affects tablets and short desktop windows. | `components.css` (both `@media (min-width:1024px) and (min-height:480px)` blocks and the matching `max-height:479px` ones): drop the height term, or narrow it to `(max-height:479px) and (max-width:959px)`. | `p-o-0002-keyboard_1024x420_light.png`, `p-o-0002-keyboard_390x500_light.png` |
| VA-11 | `/problems` rows | Laptop 1024–1279 (difficulty: all desktop) | Minor | At 1024 the topics column is **92 px** and truncates ("Linear equati…", "Digits and ba…"). At every desktop width the difficulty cell wraps to two lines (46 px in a 52 px row: "D ≈ 1.0 Rough guess" / "about AMC 10 #1"), so the rows are effectively 2-line rows with about 3 px of padding. | The aligned columns from VIS-11 are there, but the difficulty column, the one meant to be scanned, is the cramped one. | `components.css` `.problem-row a` at ≥ 1024: `grid-template-columns:10rem minmax(8rem,1fr) auto 6.5rem`. Drop the "Rough guess" word on desktop rows (the hatched glyph and the column header carry it, as below 400 px), so "D ≈ 1.0 · about AMC 10 #1" fits on one line. Or allow 60 px rows. | `problems_1024_light.png`, `problems_1920_dark.png` |
| VA-12 | Difficulty badge, histogram | Dark, all widths | Minor | Dark mode reverses the ramp, so the easiest step `--ramp-0` is `#00224E` on `--paper #15161A`, about **1.1:1**. The filled segment of a D ≈ 1 badge is close to invisible; only the outline and "D ≈ 1.0" show. Light mode (`#FEE838`) is clearly visible. | The badge is the product's main signal. Non-text contrast must be ≥ 3:1 (WCAG 1.4.11), and `contrast.test.ts` doesn't check the ramp against the paper. | `components.css`: in dark mode give `.dbadge-seg.ramp-0`, `.ramp-1` a 1px `--ink-3` inner outline (`box-shadow: inset 0 0 0 1px var(--ink-3)`), or lift the dark ramp's first two steps. Add ramp-vs-`--paper` pairs to `contrast.test.ts`. | `badge-crop_1440_dark.png` vs `badge-crop_1440_light.png` |
| VA-13 | `/problems` filter side sheet | Tablet (640–1023) | Minor | The 360 px sheet covers x = 408–768, which is exactly the Difficulty and Where columns. Only the ID and topics stay visible. | Spec §4 says "the results stay visible" so the count and the effect show live. The column a difficulty filter changes is hidden. | `components.css`: while the sheet is open, `.bank:has(.facet-rail.is-open) .problem-row a{grid-template-columns:9rem minmax(0,1fr)}` and hide topics, showing difficulty in column 2. Or reserve `padding-right:360px` on the list. | `problems-filters_768_light.png` |
| VA-14 | Exam results, pacing | 1024–1279 | Minor | The pacing chart in the 256 px aside renders at 256×149 with 13 px labels (17 px at 343). VA-04 would narrow that aside further. | The chart is unreadable at that size, and it's the timed-results payoff. | At ≥ 1024 in the results state: `.exam-layout:has([data-testid="results"]){grid-template-columns:minmax(0,1fr) var(--col-chart-phone)}`, so the chart gets ≥ 343 px. The sheet isn't on screen any more, so the 720 px column isn't needed. | `exam-amc10-2023a-results_1024_light.png` |
| VA-15 | Reading-source line | 1024 aside; 390, 1280 | Polish | At 1024 the line wraps after "My PDF (soon)", leaving a stray "·" at the start of line 2 (x = 745). At 390 and 1280 the "·" before *Web page* is drawn underlined, inside the link's 44 px hit box. | It looks like a glitch on the exam page's first line. | `.reading-source` list: draw the separators as `li + li::before{content:"·";text-decoration:none;padding-inline:.4em}` outside the `<a>`, with `display:inline-block`. Or use a `flex-wrap` row with `column-gap` and no glyph. | `exam-amc10-2023a-sheet_1024_light.png`, `exam-amc10-2023a-idle_390_light.png` |
| VA-16 | `/p/*` bar link | Phone, tablet | Polish | It reads "Choose an answer↓", with no space. The `inline-flex` touch-target rule removes the leading space of the `aria-hidden` span. Desktop shows "answer ↓". | Small, but it's the bar's main label. | `.link-btn{gap:.25em}`, or a non-breaking space in `AnswerBox.tsx`. | `p-o-0001_390_light.png` |
| VA-17 | `/p/*` bar edge | Tablet portrait, phone landscape | Polish | The bar's top rule spans the container plus the gutters (x = 56–712 at 768, 94–750 at 844 landscape), not the viewport, so it reads as a floating line. | Fixed and sticky bars read as screen chrome when they run edge to edge. | `.answer-bar{margin-inline:calc(50% - 50vw);padding-inline:max(var(--gutter),calc(50vw - 50%))}` below 1024, or a full-width `box-shadow` / `border-image` trick. | `p-o-0001_768_light.png`, `p-o-0001_844x390_light.png` |
| VA-18 | `/p/*` | Phone landscape (844×390) | Polish | The 48 px sticky top bar and the 56 px sticky action bar take 104 of 390 px (27 %). The figure is 234 px. | Little room is left for the statement. | `@media (max-height:479px){.topbar{position:static}}`; keep only the action bar sticky. | `p-o-0001_844x390_light.png` |
| VA-19 | Statement figures | Tablet, desktop | Polish | Figures are left-aligned in the 608 px column: at 768 the `o-0001` plate is 433 px, leaving 175 px empty on the right. The *Keys in this panel …* line ends with a one-word last line ("hint.") in the 384 px aside. | Paper booklets centre figures, and the orphan looks unfinished. | `.statement .plate-figure{margin-inline:auto}` (check it against C19 / `plate.spec`). Shorten the hint to "A–E choose · Enter submit · H hint". | `p-o-0001_768_light.png`, `p-o-0001_1440_light.png` |

Checked and fine (no finding): the zoom dialog is a modal in the top layer and covers the action bar (the element at
the bar's position is the dialog), and its plate stays light in dark mode. On a 390×500 "keyboard" viewport the AIME
field and the bar both sit above the keyboard. Hints (2 levels) fit the desktop aside without inner scroll (568 / 568
at 1024×768). After a hint on the phone, the page scrolls so the hint is visible and the bar docks above it. After grading,
the results heading starts at the top (scrollY 190 desktop / 350 phone), with the strip fully visible below it. The
AIME sheet stays one column (15 × 45 = 675 px) and fits at 1280×800 once scrolled. The light plates hold in dark
mode at every size. `/settings` and `/about/*` are centred at ≥ 1440.

## 4. Do the spec's choices work? (answers to the brief)

- **Phone sticky bar:** right choice. It never covers the zoom dialog, and the keyboard case works. It does cover
  content in two cases: the oversized retry state (VA-01), and tall figure tiles whose focus target is smaller than
  the tile (VA-07). The safe-area padding is in the CSS (`env(safe-area-inset-bottom)`). I couldn't measure it on a
  notched device in Playwright.
- **Desktop answer aside:** right for choices, hints and the result. It is the wrong container for the solution
  (VA-05) and for figure choices (VA-06). At 1024×768 the unanswered panel is 464–623 px tall, which fits. It
  overflows only with the solution.
- **Figure height caps:** 26rem (416 px) at ≥ 1024 keeps `o-0001` legible (labels about 19 px). The cap should be
  height-aware so that the question after the figure fits (VA-03). It does not need to be smaller in width.
- **Two-column sheet threshold:** 700 px is right in principle. Keeping 1024×768 at one column is not: shrinking the
  aside by 2 rem gets all 25 rows on one screen (VA-04, tested).
- **Choice math in display style:** better to read. It needs equal row heights and 6 px of vertical padding (VA-08).
- **Results strip:** works. The 56×44 cells are bigger than the spec's 24 px minimum, which is fine on touch. The
  pacing chart needs ≥ 343 px (VA-14).
- **Bank:** the phone rows and the sheet work as specified. The desktop difficulty column wraps (VA-11), and the
  tablet side sheet hides the column being filtered (VA-13).

## 5. Layout recommendations per device class

- **Phone (360–430):** keep everything as built, with two changes. Cap the bar at one 56 px row in every state, so the
  retry message moves out of it (VA-01, VA-02). Put the figure controls on one row, so the question line after the
  figure clears the bar (VA-03b).
- **Tablet portrait (768):** as built. Optionally lay out short text choices in two columns
  (`.choices:not(.choices-figures){grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))}`, behind a container
  query). At 768×1024 only choice (A) of `o-0001` is on the first screen today. The filter side sheet should keep the
  difficulty column visible (VA-13).
- **Tablet landscape / small laptop (1024×768):** two panes regardless of a soft keyboard (VA-10). A height-aware
  figure cap (VA-03). Exam page with aside `minmax(14rem,1fr)`, so the AMC sheet is two columns and fits (VA-04).
  Results with a 343 px chart aside (VA-14).
- **Laptop (1280–1440):** as built for unanswered problems. When a problem is resolved, go to one column so the
  solution reads at 608 px (VA-05). Figure-choice problems swap the column widths (VA-06). Bank rows keep D on one
  line (VA-11).
- **Wide (1920):** as built. The 1040 px problem grid and the 1136 px exam grid are centred with nothing stretched.
  The extra width is the place for the §7 side-by-side solution review when it comes.

## 6. What already works (keep)

- One DOM order with CSS-only placement: the focus order and the live result region are the same at every width.
- The sticky bar implemented as sticky inside `display:contents` wrappers. It works in WebKit too, and docks
  naturally at the end of the panel.
- The two-pane `/p` at ≥ 1024: choices start at y = 110, on the same line as the H1, and Submit is never lower than
  y = 531 (`o-0005`).
- The two-column bubble sheet, which reads like paper, with the accent rule on the last-changed row.
- The results strip: ✓ / ✕ / – with a number in each cell, each cell a link, correct cells outlined in the accent colour.
- The bank's fixed 72 / 56 / 52 px rows and the bottom action bar of the filter sheet.
- Light plates in dark mode, including the zoom view. The chips that name their filter type.
- The tokens in `tokens.css` (§1), now used by the components, which made VA-03 and VA-04 one-line fixes.
