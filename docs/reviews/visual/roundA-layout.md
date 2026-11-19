# Visual re-review, round A: layout

Lens: grid, alignment, whitespace and density, rhythm, above-the-fold content, grouping, reading order, template consistency.

**Build reviewed:** `apps/web/dist` (not rebuilt), served by `wrangler dev` on port 5030, 2026-11-19. Chromium headless.

**Viewports:** 390×844, 768×1024, 1024×768, 1280×800, 1440×900, light; 390 and 1280 also dark.

**States:** `/p/o-0001` idle, selected, after a miss and solved (390, 768, 1280, 1440); `/p/o-0005` and `/p/o-0002` idle; the AMC 10 exam idle, running (at scroll 0 and with the sheet header stuck) and graded (all five widths); the AIME exam idle; `/`, `/exams`, `/problems`, `/settings`, `/about/sources`, `/about/difficulty` and the 404.

**Screenshots:** `docs/reviews/visual/shots/roundA-layout/`, named `<page>-<viewport>[-dark][-fold].png`. `-fold` is the first screen; the rest are full pages. State shots are `p1-<state>-<vp>`, `exam-running-<vp>`, `exam-running-scrolled-<w>` and `exam-graded-<vp>`. The raw measurements are in `metrics.json` and `metrics-states.json` in the same folder.

## 1. Verdict

**Layout score: 7/10** (round 0: 4/10).

The redesign fixed the structural problem. There is now one well and one 12-column grid, and every template is expressed as column spans:
- The top bar, the H1 and the footer share one left edge on all 70 page and viewport combinations measured: x = 16 / 32 / 32 / 80 / 160.
- Section gaps are now 48 / 64 / 96 px instead of 8–32.
- The problem page's answer column starts level with the stem.
- The graded exam has a real results block.

What keeps it from an 8:
- **The exams index** is two lone cards in a mostly empty page.
- **The landing hero** has a 380 px dead zone under the text column.
- **On phones, the exam page** puts the reading-source line ahead of the start card and the score, contrary to §4.3.
- **The figure-choice problem** uses a different column split from the text-choice problem.
- **The results page** has a 24 px seam where a section gap belongs.

None of these is Critical.

## 2. Status of the round-0 Critical and Major items

| ID | Was | Status | Measured now |
|---|---|---|---|
| LAYOUT-01 one grid, one left edge | Critical | **Fixed** | The top bar, `main h1` and footer agree to 0 px on all 12 routes at every width: 16 (390), 32 (768), 32 (1024), 80 (1280), 160 (1440). The doc pages sit at 160 at 1440 and are no longer centred (`settings-w1440.png`). Asides land on column lines: `/p` choices at 752 (col 8 = 80 + 7 × 96), exam aside at 848 (col 9). No horizontal scroll anywhere (scrollWidth = viewport) |
| LAYOUT-02 Z-reading on `/p` | Critical | **Partly fixed** | At 1280×800 the stem's first line is at y = 202 and choice A's top at 224 (Δ 22, target ≤ 24). The figure plate is 338 px including chrome (image 320). The question is at 670–702, leaving 98 px clear (target ≥ 96, so it passes by 2 px). Submit is at 574–618. The two columns now start together, but the question still lands **112 px below choice E's bottom (558)**, level with the Hint row. The eye still goes stem → figure → question (bottom left) → back up to the choices. It's milder: about 450 px of travel, not 650. See LAYOUT-R05 |
| LAYOUT-03 macro rhythm | Major | **Fixed** (small residue) | H2 gaps are 64 px on desktop and 48 on phone (`/p`, `/about/*`). Landing bands are 96 apart (hero bottom 966 → features 1062 → difficulty 1316). The footer follows 128 px later on the landing page. Settings groups are 64 apart. The off-scale values that remain are the 0.25 em icon gaps in tertiary buttons (3.5 / 3.75 px), `summary` padding of 10 px, and a 1 em `ul` margin (18 / 20 px) on `/p`. These are cosmetic |
| LAYOUT-04 results hierarchy | Major | **Fixed** (residue in R04) | The score numeral is 72 px. The score is in cols 1–6 and the strip in cols 7–12 of one 1120 px card (y = 269–669, fully above the 800 fold). The 17 blanks collapse to one line. The page is 1,600 px tall (was 2,365). The aside x is 848 idle, running and graded (it was jumping 49 px) |
| LAYOUT-05 landing focal point | Major | **Partly fixed** | The product specimen is now the hero visual (cols 7–12), the features are a 3-up row, and the bands are 96 apart. However, the text column ends at y = 584 while the specimen runs to 930, leaving 382 px of empty column. "How it works with your own copy ›" is still an orphaned link, with 108 px above it and 140 below. See R02 |
| LAYOUT-06 tablet `/p` | Major | **Fixed** | The content edge is 32, the same as the top bar. Choice A is at y = 778, above the bar at 968 (it was 864). The figure is capped (plate about 338 px) |
| LAYOUT-07 bank rail and list | Major | **Fixed** (polish residue) | At 1280 the "CONTEST" legend is at y = 240 and "45 problems" at 240, so they share a top line. The list starts at col 4 (x = 368), the "Where" column is gone, and "≈ #1" replaces "about AMC 10 #1". Rows overhang the column by 8 px on each side (360–1208, past the well's 1200). See R09 |
| LAYOUT-08 exam start screen | Major | **Fixed** on desktop, **regressed order** on phone | At 1280 the sheet preview is in cols 1–8 and the start card in cols 9–12, both top-aligned at y = 269. The fixture line is a ribbon under the top bar, with its text on the x = 80 edge. On phones, see R03 |

The Minor and Polish items:
- **Fixed:** LAYOUT-09 (the phone stem now starts at y = 133, was 204), LAYOUT-11, and LAYOUT-12.
- **Fixed with residue:** LAYOUT-10. The `dl` is clean, but there is only a lone "Next" card in cols 7–12 (R07).
- **Mostly fixed:** LAYOUT-13. The statement is now 20/32 at wide and 19/28 at desktop.

## 3. New problems, worst first

### LAYOUT-R01 · Major: the exams index is two lone cards and 760 px of empty page

**Where:** `/exams` at 1280×800 (`exams-d1280.png`) and 1440.

**Measured:**
- Each contest gets its own H2 section with one card in cols 1–4 (80–437 × 381–509, then 80–437 × 617–745).
- x = 437–1200 is empty for the full height of the content.
- Including the fixture line, the content is 270–745 px tall and the page is 970 px.

The spec's per-contest sections (§4.4) are right for 20 exams but wrong for 2. With the current catalogue, the first page a student opens to take an exam looks unfinished, which is exactly what principle 7 forbids.

**Benchmark:** Apple's Store "Shop by product" rows and Linear's changelog index both switch to a single row when the set is small. They never leave one tile per row.

**Fix** (WP-B, `landing.css` / `exams/index.astro`): when every contest has ≤ 3 exams, render one `.grid` of cards with the contest as an `overline` inside each card ("AMC 10" above "2023 AMC 10A"), cols 1–4 / 5–8 / 9–12. Keep the per-contest H2 sections only once some contest has ≥ 4 exams. This is a build-time switch, so it adds no JS.

### LAYOUT-R02 · Major: the landing hero is lopsided, and the last link is orphaned

**Where:** `/` at 1024, 1280 and 1440 (`home-d1280.png`).

**Measured:**
- The text column runs from y = 148 to the CTA bottom at 584. The specimen runs from 148 to 930, with "Try this problem ›" at 954.
- So there is 382 px of dead column under the CTAs, and the hero's visual weight is entirely on the right.
- The H1 at 14ch takes four lines (176–416).
- "How it works with your own copy ›" sits alone at y = 1852: 108 px after the difficulty band and 140 px before the footer. It belongs to no band.

**Benchmark:** Linear's and Stripe's split heroes vertically centre the text block against the visual, or make the text block sticky so it travels with the visual. Neither leaves a top-aligned text stub.

**Fix** (`landing.css`):
- On D/W, `.landing-hero > .hero-text { align-self: center; }`. Or keep the top alignment and make it `position: sticky; top: calc(var(--topbar-h) + var(--sp-9))`, which is pure CSS.
- Widen the H1 to `max-width: 16ch` so it wraps in three lines.
- Move "How it works with your own copy ›" into the features band, as the closing link of the "Nothing to sign up for" card (that card has one line of copy and looks empty), or put it under the hero CTAs.

### LAYOUT-R03 · Major: on phones, the exam page puts the reading source before the start card and the score

**Where:** `/exams/amc10/2023a` at 390, idle (`exams_amc10_2023a-p390-fold.png`) and graded (`exam-graded-p390.png`).

**Measured:**
- **Idle:** the meta line ends at y = 215. "Read problems: Paper / Web page: AoPS Wiki" and "About these sources" take 270–330. Only then does the start card begin, at 369.
- **Graded:** the same source block sits at 253–291 above the results card (369). The strip starts at about y = 800, so it is below the 844 fold.
- §4.3 specifies phone idle as "start card, then the reading-source line", and graded as "score block, strip, rows, then pacing", with the source at the end.
- There is also a second "Answer sheet" H2: the start card and the sheet preview both carry the title (y = 397 and 773 on the phone; 289 and 305 on desktop). That makes two identical headings 24 px apart in the reading order.

**Fix** (`components.css`, exam page): below 1024, give the aside's reading-source block `order` after the start card / results. The exam layout is already a grid or flex container on phones, so this is CSS-only, and the DOM order rule still holds because only visual order changes inside one region. Rename the start card's title "Start" or "Before you start", or drop it (the H1 already names the exam).

### LAYOUT-R04 · Minor: the results block is not separated from what follows, and the strip fills only half its span

**Where:** exam graded at 1280 (`exam-graded-d1280.png`).

**Measured:**
- The score card ends at y = 669, and the rows and "Pacing" start at 693. That is a 24 px gap between the page's hero block and the next section (the spec's section gap is 64).
- The strip occupies x = 656–1008 inside a span that ends at 1176. Its cells are 66 px, which leaves 168 px of white card on the right.
- The rows column has no heading, while the Pacing column has an H2. "Pacing" sits at y = 705 and the "Blank (17)" line at 715, so the two tops don't share a line.

**Fix:**
- `[data-testid="results"] > .score-card + * { margin-top: var(--space-section); }`.
- Let the strip fill cols 7–12: `grid-template-columns: repeat(5, minmax(44px, 1fr))` with `aspect-ratio: 1`. That gives about 96 px cells at 1280, which is still within the 800 fold (5 × 96 + 4 × 8 = 512 px + 48 padding, ending at about y = 829). If that overflows, cap the cells at 80 px and centre the strip in its span.
- Give the rows an H2 "By problem" so it sits level with "Pacing".

### LAYOUT-R05 · Minor: the question still trails the choices on desktop `/p`

**Where:** `/p/o-0001` at 1024 and 1280 (`p_o-0001-d1280-fold.png`).

**Measured:** choices A–E span 224–558, and the question sits at 670–702. Only 2 px of the 96 px clear-below budget is left.

**Fix:**
- From 1024, cap the statement figure at `min(calc(100dvh - 32rem), 18rem)`. That is about 288 px at 800 tall and puts the question at about y = 640.
- Reduce the gap above *Enlarge / Description* from 12 to 8.
- The question then sits within about 80 px of choice E, level with Submit, so the eye goes across, not back up. The spec's ≥ 160 px figure floor (VA-06) still holds.

### LAYOUT-R06 · Minor: the figure-choice page uses a different column split and doesn't fit two rows at 1280×800

**Where:** `/p/o-0005` at 1024 and 1280 (`p_o-0005-d1280-fold.png`).

**Measured:**
- The tiles span cols 1–8 (80–816), with Submit at col 9 (848).
- `/p/o-0001` puts its aside at col 8 (752). So the two problem pages, one link apart, have aside edges 96 px apart.
- Each tile is 240 × 308: a 40 px badge row, the plate and an *Enlarge* link below. The second row ends at y = 904 (831 at 1024), below the fold.
- The two-screen rule in the layout spec passes, but the 3 + 2 set never fits one screen.

**Fix:**
- Overlay the letter badge on the plate's top-left, as §3.3 already specifies ("overlaid at the top-left at 28 px"). That removes the 40 px badge row.
- Make *Enlarge* a 44 px overlay icon button at the bottom-right.
- Each tile becomes about 240 × 240, and two rows plus a gap end at about y = 768 at 1280×800.
- Keep the 8 | 4 split, but document it as the "figure-choice" variant in §4.2. Better still, use 1–7 | 8–12 for both, with three tiles at about 200 px.

### LAYOUT-R07 · Minor: the "after" region on `/p` is loose

**Where:** `/p/o-0001` at 1280 (`p_o-0001-d1280.png`).

**Measured:**
- The attribution line stands alone at y = 805, 96 px below the question and 66 px above "About this problem". It belongs to neither block.
- The curve's inner labels start at x = 89, not 80.
- The single "Next" card is in cols 7–12 (646–1200). Its left edge, 646, matches no other line on the page (the aside is at 752).

**Fix:**
- Put the attribution 24 px under the problem body: `.problem-after > .attribution { margin-top: calc(-1 * var(--space-section) + var(--sp-5)) }`. Better, give the first `h2` the section gap and the attribution none.
- Remove the curve SVG's left inset.
- Make the Next card span cols 8–12 (matching the aside) or 1–12. When there is no "Previous", keep an empty cols 1–6 slot so it doesn't float.

### LAYOUT-R08 · Minor: Settings groups don't follow the grouped-list spec

**Where:** `/settings` (`settings-w1440.png`).

**Measured:**
- "Move your progress" is one 640 px tall card. In it, the intro paragraph, then "Send your progress" (h3 with 24 px above it), then "Bring progress here" (36 px above).
- The sub-groups are separated inconsistently and only by text weight.
- §4.6 asks for 52 / 44 px rows with inset separators, the label on the left and the control on the right.

**Fix:** split this into two cards ("Send your progress" and "Bring progress here"), each with its `overline`, 32 px apart. Inside each card, use rows with `--line` separators inset 16 px.

### LAYOUT-R09 · Polish: bank rows and the header rule overhang the well

**Where:** `/problems` at 1280 (`problems-d1280-fold.png`).

**Measured:** the rows and the header rule span x = 360–1208. The Sort select ends at 1200, so the rule pokes 8 px past it and past the footer edge. The same thing happens at 768 (24–744) and 390 (8–382).

**Fix:** keep the hover bleed but clip the rules. Either draw the divider with an inset `box-shadow` on the cell content, or use `margin-inline: 0` with `padding-inline: var(--sp-2)` on the row and its hover background, so nothing passes the 1200 line.

### LAYOUT-R10 · Polish: the sheet card's padding differs from the other cards

The exam sheet card uses 16 px padding at 1280, while the score card, the start card and Settings use 24. The card also spans 720 px (`--col-sheet`) inside a 736 px span, which leaves a 48 px gutter to the aside instead of 32.

**Fix:** pad the card at `--sp-5` from 640, and let it fill cols 1–8. The two-column sheet still triggers from 700 px.

## 4. Proposed system (deltas only)

The §2.1 grid, the §2.4 spacing roles and the §4 templates are working, so keep them. These are the additions:

| Rule | Value |
|---|---|
| Hero block → next section (results, landing hero) | `--space-section` (64 desktop, 48 phone), never `--sp-5` |
| One aside line per template family | `/p` text and figure choices: aside at col 8. Exam and bank: col 9 / col 4. Document both in §4 |
| Lone-item sections | If a section would hold ≤ 1 card per row at D/W, merge sections into one `.grid` |
| Split heroes | The text column is centred or sticky against the visual. Never top-aligned above a void of more than 120 px |
| Figure tiles | Badge and Enlarge are overlaid. Tile height = plate height. 2 rows ≤ 100dvh − 280 px at ≥ 1024 |
| Phone exam order | Head → start card (or score + strip) → sheet / rows → pacing → reading source → topics |
| Overhang | Nothing paints past the well edge except full-bleed ribbons (top bar, fixture line, footer rule) |

## 5. Keep

- **The single well and grid.** Every left edge matches at every width. This is now the site's strongest layout property; protect it with the existing §8.4-13 e2e check.
- **The `/p` desktop split:** the head row spanning 1–12, the stem and aside starting together, and the 320 px figure cap.
- **The phone `/p` head:** the "‹ Original problems" back link, and the stem at y = 133.
- **The exam:** idle preview plus a top-aligned start card; the stable aside at x = 848 across idle, running and graded; 25 rows on screen with the sticky header at 768, 1024, 1280 and 1440; the collapsed blanks.
- **The bank:** the toolbar sharing its top line with the first facet, and the 3 | 9 rail.
- **The rhythm:** 96 px landing bands, 64 / 48 H2 gaps, and doc pages left on the grid.
- **The fixture line** as one ribbon under the top bar, with its text on the well edge.
