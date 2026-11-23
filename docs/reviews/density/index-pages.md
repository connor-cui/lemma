# Density review: index pages

Lens: **density** (empty area, dead zones, content beside content). Build served from `apps/web/dist` on
127.0.0.1:5630 (wrangler, local), headless Chromium, viewports 1440×900, 1280×800, 1024×768, 390×844, light theme.
Screenshots: `docs/reviews/density/shots/index-pages/` (`<page>-<width>-fold.png`, `-full.png`; open filter
panel: `shuffle-filters-open-<width>.png`). Raw numbers: `docs/reviews/density/index-pages-metrics.json`.

**Method.** The page is rasterised on an 8 px grid. *Box coverage* marks text line boxes, images/SVG, controls and
any element with its own background or 3+ borders (cards, chips, inputs). *Ink* counts text, media and controls
only. The largest empty rectangle (LER) is computed on the box grid. The site well is 1120 px (x 160–1280 at
1440 and 1280; gutters 32 px from 640, 16 px on phones), so all margins already meet the brief's minimums.
Desktop numbers below are at 1440 unless stated.

## Verdict

At desktop widths most index pages use only the left two-thirds of a 1120 px well. Box coverage above the fold
runs 9–32% on 8 of 10 pages, and the top-right quadrant of the viewport is 2–17% covered on every page except
the landing. That top-right emptiness is the "majority of page is white" the user describes. The pattern repeats
for one reason: single-column templates capped at 8/12 columns (`.doc`), 960 px (`.finder`), 7/12 columns
(`.problem-layout.is-stacked` in Shuffle), or rows holding only 2–6 chips (`.year-row`). Phones are fine
(coverage 43–65%, no dead quadrants). The exception is the Shuffle filter panel, which is 1,558 px tall on a phone
because of a one-per-line contest list. Density score: **4/10 desktop, 7/10 phone.**

## Measurements

| Page | Fold box % 1440 | Quadrants TL/TR/BL/BR | Full box % | Page height | Main content width | Largest empty rect (fold, 1440) |
|---|---|---|---|---|---|---|
| `/` | 45 | 31/53/39/57 | 36 | 1557 | 1120 (6+6 cols) | 1440×104 at y 40 (hero top pad); full page 760×416 at (680,1008), right of the closing band |
| `/problems` | 26 | 32/**13**/30/29 | 27 | 4122 | **960** of 1120 | 320×616 at (1120,40), right rail beside list |
| `/problems/amc10` | 37 | 25/**3**/55/65 | 49 | 1721 | 1120 | 792×280 at (648,40), right of the page head |
| `/problems/hmmt` | 26 | 24/**3**/43/32 | 38 | 3491 | 1120, rows scroll to 2248 | 776×280 at (664,40); also right ~60% of every 10-problem row |
| `/shuffle` (closed) | 32 | 42/**14**/65/**9** | 27 | 1409 | **622** of 1120 | **656×496 at (784,344): the whole bottom-right** |
| `/shuffle` filters open | — | — | — | panel 1120×1198 | 4 cols of 250 px | 845×936 inside the panel (≈ 59% of it), right of the contest list |
| `/exams` | 18 | 28/**3**/27/13 | 31 | **9904** | 864 tables, chips use 69 of 796 px per year row | 360×800 at (1080,40); full page 416×8776 left rail below the index |
| `/about/difficulty` | 17 | 28/**4**/31/**4** | 22 | 2106 | 736 (8/12) | 632×800 at (808,40): the entire right side |
| `/about/sources` | 18 | 38/**5**/24/**6** | 18 | 1595 | 736 | 544×800 at (896,40) |
| `/settings` | 29 | 27/**7**/59/20 | 32 | 1849 | 736 | 544×800 at (896,40) |
| 404 | 9 | 15/2/10/9 | 9 | 900 | ~410 | 864×728 at (576,40) |

At 1280 the pattern is the same (TR 3–17%). At 1024: TR 4–18%, Shuffle LER 320×424 at (704,280). Phones at 390:
fold box 43–65%, LER at most 392×264 (404 only). No horizontal page scroll at any width.

## Problems, worst first

### DENS-01 Critical: Shuffle filter panel is one long contest column with a ~845×936 px void beside it
*Where:* `/shuffle`, Filters open, all desktop widths (`shuffle-filters-open-1440.png`); phone
(`shuffle-filters-open-390.png`).
*Measured:* the panel is 1120×1198. `.shuffle-facets` is `repeat(auto-fill, minmax(14rem,1fr))`, so Contest,
Year, Problem number and Difficulty share row 1. The Contest column lists 19 checkboxes at 52 px each (1004 px
tall), so row 1 is 1004 px tall while Year, Number and Difficulty hold 68 px each. The empty rectangle right of the
contests is 845×936, about 59% of the panel. Topic and the toggles sit alone in row 2 with 50% of that row empty.
On a phone the panel is 1,558 px, 1,004 of which is the contest list.
*Fix (user-requested):*
- **Remove the Problem number facet.** Delete the `<fieldset>` "Problem number" (Shuffler.tsx ~L467–502) and
  `f.n` from the active-filter count (L397). Keep `n` in the URL/state parsing so old links still load, and ignore
  it. Problem numbers mean different things across contests (AIME #15 vs AMC #25 vs HMMT Guts #36).
- **Reorder:** row 1 = Topic | Year | Difficulty (3 equal columns); row 2 = Contest, full width, as an n×m
  checkbox grid; row 3 = the two toggles inline.
- CSS in `apps/web/src/styles/m2.css`:
  ```css
  .shuffle-facets { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sp-4) var(--sp-5); }
  .shuffle-facets > .shuffle-contests, .shuffle-facets > .shuffle-toggles { grid-column: 1 / -1; }
  .shuffle-contests { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
                      column-gap: var(--sp-4); row-gap: 0; }
  .shuffle-contests > legend { grid-column: 1 / -1; }      /* legend spans the grid */
  .shuffle-toggles { display: flex; flex-wrap: wrap; gap: 0 var(--sp-5); }
  @media (max-width: 639px) { .shuffle-facets { grid-template-columns: 1fr; }
    .shuffle-contests { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  ```
  In JSX, move Topic/Year/Difficulty before Contest, give the contest fieldset `class="shuffle-facet
  shuffle-contests"`, and group the contests MAA / Olympiad / Tournaments (as on `/exams`) using sub-legends that
  span the grid. Keep `.check` at `min-height: var(--target)` (44 px) so tap targets hold.
- *Targets:* at 1440, 19 contests fit in 7 columns × 3 rows ≈ 140 px. Panel height goes 1198 → **≈ 400 px**,
  with internal empty area < 25%. At 390, 2 columns × 10 rows; panel height 1558 → **≈ 800 px**.

### DENS-02 Critical: Shuffle problem is a 622 px column; the bottom-right quadrant is 9% covered
*Where:* `/shuffle` closed, 1440/1280/1024 (`shuffle-1440-full.png`).
*Measured:* the article is `.problem-layout.is-stacked`, so `.problem-main` takes cols 1–7 = 622 px (statement at
20 px is about 62 characters per line). The choices, Submit, Show answer and Skip stack beneath it in the same
622 px. The LER is 656×496 at (784,344), and the full-page LER is 480×928, covering everything right of the
problem. Streak/Best sits alone at the far right of the filter row.
*Fix:* drop `is-stacked` from the Shuffler article (Shuffler.tsx `class="problem-layout is-stacked
shuffle-problem"`) so the standard ≥1024 layout applies: statement in cols 1–7, a sticky `.problem-aside` in
cols 8–12 holding the answer form, Submit / Show answer / Skip in one `.btn-row`, and the key hints. If the
markup can't be split, add to `m2.css`:
```css
@media (min-width:1024px){ .shuffle-problem .problem-main{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);column-gap:var(--col-gap)}
  .shuffle-problem .problem-main > .shuffle-head,.shuffle-problem .problem-main > .statement,.shuffle-problem .problem-main > .shuffle-attribution{grid-column:1}
  .shuffle-problem .answer-form,.shuffle-problem .shuffle-actions,.shuffle-problem .kbd-hints{grid-column:2;grid-row:1 / span 4;align-self:start;position:sticky;top:calc(var(--topbar-h) + var(--sp-5))} }
```
Put Submit, Show answer and Skip on one row (`.btn-row`, not three stacked buttons 68 px apart). *Targets:*
fold box 32% → **≥ 50%**, BR quadrant 9% → **≥ 40%**, statement column stays ≤ 64ch, answers 460 px wide beside
it, page height 1409 → ≈ 1000.

### DENS-03 Major: Landing specimen hides choices D and E (the "answers aren't all showing" report)
*Where:* `/` hero, every width (`home-1440-fold.png`, `home-390-full.png`).
*Measured:* `landing.css` L154 `.specimen-choices > li:nth-child(n + 4) { display:none }` and a 48 px fade
(`.specimen::after`). DOM check: A 12, B 27/2, C 14 shown; **D 15 and E 18 hidden**. It is deliberate (RA-BRAND-01
fold budget), but to a user it looks like a broken problem. The specimen card is 544×528 and starts at y 148.
*Fix:* show all five as one compact row. The choices are short numbers, so lay them out horizontally:
```css
.specimen-choices{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--sp-2)}
.specimen-choices .choice{min-height:56px;padding:var(--sp-2);justify-content:center}
@media (max-width:639px){.specimen-choices{grid-template-columns:repeat(3,minmax(0,1fr))}}
```
Delete the `nth-child(n + 4)` rule and the `::after` fade. Three stacked tiles take 214 px (437–651) and five
inline tiles take about 64 px, so the card gets **shorter** (528 → ≈ 400 px) while showing A–E. *Target:* all 5
choices visible at 1440/1280/1024; on the 390 phone the card plus "Try this problem" stay inside 2 screens.
Also cut the hero's top padding: the LER at fold is the 104 px band at y 40–144 above the hero (`--sp-9` margin).

### DENS-04 Major: `/exams` year rows use 9% of their width; the page is 9,904 px tall (14,908 on a phone)
*Where:* `/exams`, all widths (`exams-1440-fold.png`).
*Measured:* 207 `.year-row`s, each 864 px wide, put 2 chips (A, B: 69 px) in a 796 px track, leaving 91% of every
row empty. The TR quadrant is 3% covered. The left contest index ends at y≈984, leaving a 416×8776 empty rail
below it (the index is sticky, so this is acceptable).
*Fix* (`m2.css` `.year-rows`): flow the year rows into columns instead of one per line:
```css
.year-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(11rem,1fr));column-gap:var(--sp-5)}
.year-row{grid-template-columns:3rem auto}           /* year + its chips */
.year-row:nth-child(-n + 4){border-top:0}
```
At 864 px that is 4 years per line. *Target:* AMC 10's 2020–2025 block goes from 14 rows (≈ 690 px) to 4 rows
(≈ 200 px), page height 9904 → **≈ 4,000 px**, TR quadrant ≥ 25%. On a phone, 2 per line (14,908 → ≈ 8,000).

### DENS-05 Major: Doc pages (`/about/difficulty`, `/about/sources`, `/settings`) leave the right 384 px empty for the whole page
*Measured:* `.doc` is capped at 8/12 columns (736 px at 1440). The TR and BR quadrants are 4–7% covered, and
the LER is 632×800 (difficulty), 544×800 (sources, settings), i.e. the entire right third, on every scroll position.
*Fix* (components.css `.doc` and the page markup). Keep prose at ≤ 64ch, but use cols 9–12:
- `/about/difficulty`: at ≥1024 use a 2-column grid. Put "The scale" + "How sure we are" + "Position
  equivalents" in cols 1–7, and move **The curve** chart (now 544 px wide, at the bottom, y 1270–1740) into a
  sticky right column, cols 8–12 (≈ 460 px). Page height 2106 → ≈ 1300; TR ≥ 40%.
- `/settings`: cards in a 2×2 grid at ≥1024 (`.settings{display:grid;grid-template-columns:1fr
  1fr;gap:var(--sp-5)}`, `.doc.settings{max-width:none}`): Appearance | Local data on row 1, Send progress | Bring
  progress here on row 2, and the explainer paragraph full width. Also merge the duplicated overlines "MOVE YOUR
  PROGRESS / SEND YOUR PROGRESS". Page height 1849 → ≈ 1150.
- `/about/sources`: put "Getting a copy" and "Ways to read" side by side (cols 1–6 / 7–12), or add a right-rail
  "On this page" TOC. LER 544×800 → < 300×300.

### DENS-06 Major: `/problems` finder capped at 960 px inside a 1120 px well; 320 px right rail empty
*Measured:* `.finder{max-width:960px}` (m2.css ~L1997). The well is 1120, so the list, search and filters stop at
x 1120 while the nav runs to 1280. The TR quadrant is 13% covered, LER 320×616 at (1120,40). The page head also
holds two save controls ("Saved for later (0)" button and "Saved (0)" chip), which is 2 rows (≈ 90 px) for one
function.
*Fix:* `.finder{max-width:none}` and at ≥1280 a two-column finder:
`grid-template-columns:minmax(0,1fr) 17rem`. Search and list go on the left. On the right, a sticky rail holds the
filter selects stacked (difficulty, status, year, sort), the Random problem button, the count and Saved. Snippets
then run ≈ 820 px (still one line, truncated). Drop the duplicate "Saved (0)" chip. *Target:* TR ≥ 40%, the list
starts ≈ 120 px higher (y 616 → ≈ 480).

### DENS-07 Minor: Contest grids leave the page-head's right half empty; HMMT short rounds use 40% of the row
*Where:* `/problems/amc10`, `/problems/hmmt` (TR quadrant 3%, LER ≈ 790×280 at (648,40)).
*Fix:* at ≥1024 put the legend ("not tried / solved / missed …"), "Hide solved" and the two CTAs in the head's
right half (`.page-head{display:grid;grid-template-columns:1fr auto;align-items:end}`). This raises the grid by
≈ 110 px. HMMT: Guts rows are 36 problems (scrollWidth 2248 in a 1120 box, so they scroll sideways while the
10-problem rows fill 40%). Wrap the grid cells at 18 per line (`grid-template-columns:
repeat(18, 2.25rem)` inside the row) or put each round type in its own table with its own column count, so
nothing hides past the right edge.

### DENS-08 Minor: Landing closing band and 404
Landing full-page LER 760×416 at (680,1008), right of "Ready for a full exam?". Put the CTA band in a 6+6 grid with
the three "proof" numbers (16,926 problems · 1,268 exams · …) as large figures on the right, or drop the band's
`--space-landing` top margin from 96 → 64 px. 404: 9% coverage, LER 864×728. Add a contest chip row and the
search box (from `/problems`) under the buttons, so the page offers a way on rather than a blank screen.

## Proposed density system

- **Well:** keep 1120 px with 32 px gutters (16 px phone). **Every page template uses all 12 columns at ≥1024**:
  prose stays ≤ 64ch, and the remaining columns carry a rail (answer panel, filters, chart, TOC, or second card).
- **Template rule:** fold box coverage ≥ 45% desktop and ≥ 50% phone; no viewport quadrant < 20% covered above the
  fold; LER above the fold ≤ 25% of the viewport (≈ 600×500 at 1440×900).
- **Rows of chips/checkboxes:** never one per line when the label is < 12 characters. Use `auto-fill,
  minmax(8.5rem,1fr)` grids (checkbox lists), and `minmax(11rem,1fr)` for year+chips groups.
- **Rails:** 17–20rem (272–320 px) for filters; 5/12 columns (≈ 460 px) for answer panels and charts; sticky at
  `top: calc(var(--topbar-h) + var(--sp-5))`.
- **Vertical rhythm:** section gaps `--space-section` ≤ 64 px on index pages. The doc pages and landing use 88–96
  px gaps between sections, which makes them feel emptier on top of the horizontal emptiness.

## Keep

- The 1120 well, 32/16 px gutters and one left edge: margins are comfortable and consistent.
- The AMC 10 year×number grid is the densest page (49% full, 61% at 1024) and reads well. Keep the square cells.
- The landing hero's 6+6 split with the specimen. Only the hidden D/E and the top padding need work.
- Phone layouts: 43–65% fold coverage, no horizontal scroll anywhere.

Constraints respected by all fixes: CSS only plus small markup reorders (no runtime inline styles, so the CSP
hashes are unaffected); KaTeX untouched; no new JS beyond removing a fieldset (the budget shrinks); tap targets
stay at 44 px; statement measure stays ≤ 64ch.
