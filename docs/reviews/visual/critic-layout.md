# Visual critique: layout

Lens: grid, alignment, whitespace and density, rhythm (spacing scale), above-the-fold content, grouping, top-to-bottom reading order, consistency of page templates.

**Build reviewed:** `apps/web/dist`, served by `wrangler dev` on port 4830, 2026-11-18.

**Viewports:** 390×844, 768×1024, 1280×800 and 1440×900, light; 390 and 1280 also dark.

**States covered:**
- `/p/o-0001` before an answer, with a choice selected, after a miss and solved.
- `/p/o-0005` (figure choices) and `/p/o-0002` (AIME field).
- The AMC 10 exam idle, running and graded; the AIME exam idle.
- `/`, `/problems`, `/exams`, `/settings` and `/about/sources`.

**Screenshots:** `docs/reviews/visual/shots/layout/`, named `<page>-<viewport>[-dark][-fold].png`. `-fold` is the first screen and the rest are full pages. Measurements are in `shots/layout/metrics.json`. Full-page phone shots draw the sticky action bar wherever it was stuck when the shot was taken. That is a capture artefact, not a bug.

**Benchmarks:** these were measured headless at 1280×800 on public pages only, with nothing signed in:
- apple.com/education and apple.com/ipad-air;
- brilliant.org;
- khanacademy.org;
- linear.app/method;
- stripe.com and notion.com (phone only; the desktop loads timed out).

The comparison screenshots are in the scratchpad, not in the repo.

## 1. Verdict

**Layout score: 4/10.**

The functional layout rules work:
- The phone action bar, the two-column AMC sheet and the sticky exam header all hold.
- Submit is on screen at every width.
- No page scrolls sideways.

The visual layout is not a system, though. It is a set of separate fixes from earlier review rounds:
- The same 1280 px window has **three different left edges**: 72 px for the top bar, home, bank and exams, 120 px for `/p` and 152 px for `/p` with figure choices. Doc pages jump from left-aligned at 1280 to centred at 1440.
- Almost every gap on every page is 8, 12 or 16 px. On `/`, 207 of 250 measured margins are 8 px, and nothing between sections is larger than 32 px. As a result, sections don't separate, nothing is grouped by space, and every page reads as one long run of equally weighted blocks.
- On the problem page the eye has to zig-zag. The question sentence sits at y = 743 of 800, bottom left, and the choices start at y = 110, top right.

Apple and Brilliant feel calm because they use a few large, consistent intervals inside one shared content well. This site uses many small intervals and no shared well.

## 2. Problems, worst first

### LAYOUT-01 · Critical: no shared grid; three left edges and four content widths at one viewport

**Where:** every page at 1280×800 and 1440×900. See `home-d1280.png`, `p1-d1280-fold.png`, `p5-d1280.png`, `settings-d1280.png` and `settings-w1440.png`.

**Measured:**

| Page at 1280 | Left edge of H1 | Width |
|---|---|---|
| Top bar wordmark, footer | 72 | 1136 |
| `/`, `/problems`, `/exams`, exam page | 72 | 1136 (home 644) |
| `/p/o-0001` | **120** | 608 + 384 |
| `/p/o-0005` | **152** | 608 |
| `/p/o-0005` "About this problem" | **120** | n/a (on the same page as the 152 edge) |
| `/settings`, `/about/sources` at 1280 | 72 | 576 |
| `/settings`, `/about/sources` at 1440 | **432** (centred) | 576, while the top bar is at 152 |

On `/p/o-0005` the H1 sits at x = 152 and the "About this problem" H2 sits at x = 120, so one page has two left edges. Every page template invents its own width:
- `--col-main` + `--col-aside` + 48 is centred, and wider at 1440;
- `--col-sheet` + 14rem;
- `--rail` + 1fr;
- `--measure`.

None of them align with the top bar's 1200 px container (`.container`, `base.css:135`). Moving between pages makes the content jump sideways by 48–80 px. Nothing on the site gives the eye a stable vertical line to read from.

**What the benchmarks do:**
- Apple uses one 980 px content well (x = 150–1130 at 1280). The global nav, the local nav ("Education … How to Buy"), the hero text and every section heading start on that line (`apple-edu-1280.png`: the H2s start at x = 150).
- Khan Academy uses x = 80 for every section at 1280.
- Brilliant centres everything on a single axis and stops there.

**Fix:** use one well and one 12-column grid for every template (proposed system in §3). In `base.css`:
- `.container { max-width: calc(1120px + 2 * var(--gutter)); }`;
- add `.grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 32px; }`.

Then express every page layout as column spans, not as its own `max-width`:
- `.problem-layout`, `.problem-after`, `.exam-layout`, the bank layout and the doc pages in `components.css` lines 1620–1815 and 1225–1260;
- this removes the centred `max-width: calc(var(--col-main) + var(--col-aside) + var(--sp-7))`.

The doc pages should not switch alignment at 1440. Make them always left-aligned on the grid (cols 1–8), or always centred (cols 3–10).

### LAYOUT-02 · Critical: the problem page reads in a Z; the question and the choices are about 650 px apart

**Where:** `/p/o-0001` at 1280×800 and 1440×900, every state (`p1-d1280-fold.png`, `p1-miss-d1280.png`, `p1-solved-d1280.png`).

**Measured at 1280×800:**
- The breadcrumb and H1 take y = 80–150, the attribution y = 174, and the stem lines y = 198–258.
- The figure is 400×400 at y = 274–675, and the "Enlarge / Description" row is at y = 690.
- The question "What is the area of △AEF?" is at **y ≈ 743**, 57 px from the bottom of the window.
- The answer column starts at **y = 90** ("Your answer"), and choice A is at y = 110–166, in the top right.

To answer, the student reads down the left column, reaches the question at the bottom left, then jumps about 650 px up and to the right to the choices. The question, which is the most important sentence, has the least prominent position on the screen.

The answer column is also aligned to the breadcrumb (y = 90), not to the H1 (116) or the stem (198). Its first tile lines up with nothing on the left.

The two rules in layout-spec §2 ("whole problem on screen", "Submit on screen") pass, but only barely. They pass because the figure cap (`--fig-max-h`, `max(12rem, min(100dvh − 26rem, 26rem))`) uses up nearly every pixel. That leaves no room for spacing.

**What a benchmark does:** Brilliant's problem cards (the carousel on brilliant.org, `brilliant-1280.png`) always run prompt, then figure, then answers, top to bottom on one axis, with the answers directly under the question. Apple's product pages never put a call to action level with a header far from the content it acts on. The "Buy" control sits beside the product name and price.

**Fix:** pick one of two layouts.

**A. Keep two columns, but move the aside's start down to the stem.**
- In `components.css` ≥ 1024 px, put the breadcrumb, H1 and attribution in a header row that spans all 12 columns.
- Then the `problem-layout` grid starts with the stem in cols 1–7 and the answer panel in cols 8–12, both at the stem's first line.
- Lower the desktop figure cap to `min(calc(100dvh - 30rem), 20rem)` (about 320 px at 800 px tall). The question then lands at about y = 640, with 160 px of margin, while choices A–E are at 198–520.
- Give the question sentence its own block with 24 px above it (`.statement .question { margin-top: 24px }`), so it reads as the question, not as a trailing line of the stem.

**B. One centred column, with choices as a five-across row (my preference for MC).**
- The well is 8 columns (736 px): stem, figure capped at 320 px, question, then **a 5 × 1 row of choice tiles** (each about 136 px wide; most AMC choices are short).
- The row falls back to the current stack when any choice is wider than its tile (the `has-long-choice` class is set at build time from the rendered width estimate; no runtime styles).
- Submit goes right-aligned on the row below.
- Total height: header 120, stem 60, figure 320, question 40, choices 72, actions 56, gaps 96. That is about 764 px, so it fits at 1280×800, and from 900 px tall it fits with margin.
- This matches the paper booklet, where the choices sit on one line under the question. The eye only moves downward.

Either way, the result line and *Try again* stay level with the choices (spec §2 VB-09). The functional rules survive.

### LAYOUT-03 · Major: there is no macro rhythm; nothing above 32 px separates sections

**Where:** all pages. Distinct margin, padding and gap values were collected from every element in `<main>`:
- `/` at 1280: 8 px ×207, 12 px ×13, 32 px ×2, 16 px ×2. The largest gap between any two sections is 32 px (`h2 { margin-top: var(--sp-6) }`, `base.css:41`).
- `/p/o-0001`: 8 px ×98, 12 px ×27, 16 px ×10, 6 px ×10, 4 px ×8, and also **off-scale** values: 19, 10, 3.75 and 3.25 px. 48 px appears twice and 24 px once.
- `/problems`: 8 px ×161, 2 px ×138, 12 px ×28, and the off-scale 7.5 px.
- The tokens `--sp-7` (48), `--sp-8` (64, used only by `main` padding-bottom) and `--sp-9` (96) are effectively unused.

The result is that a section boundary (32) is barely bigger than a paragraph gap (12). On `/p` the "About this problem" block starts 32 px below the question, so it reads as more of the problem. On the results page, "Results" at 32 px, the score, the strip and the row list are all spaced 8–16 px apart. The score doesn't stand apart, and the list reads as one wall.

**Benchmarks:** section padding at 1280 is:
- Apple Education: 100–144 px top and bottom;
- Khan Academy: 88 px;
- Brilliant: 88–131 px.

On phones:
- Apple: 96–112 px;
- Khan: 48 px;
- Brilliant: 56–64 px.

Tool pages need less than marketing pages. Still, every one of these sites keeps at least a **3:1 ratio** between a section gap and a paragraph gap. Here the ratio is 32:12, about 2.7:1, and in practice 1.3:1, because headings carry their own 12 px bottom margin.

**Fix:** use a role-based spacing scale (§3) and enforce it.
- **Section:** 64 px desktop, 48 px phone.
- **Group:** 24 px.
- **Item:** 12 px.
- **Inline:** 8 px.

In `base.css`:
- `h2 { margin-top: var(--space-section) }`, where `--space-section` is 48 px on phone and 64 px from 1024 px;
- `section + section { margin-top: var(--space-section) }`.

Remove the off-scale literals (6, 10, 19, 3.25, 3.75, 7.5 px). `grep -n "px" components.css` lists them alongside the token uses.

### LAYOUT-04 · Major: the exam results page has no hierarchy; the score is small and the list is 1,300 px of equal rows

**Where:** `/exams/amc10/2023a` graded, at 1280×800 (`exam-graded-d1280-full.png`) and 390 (`exam-graded-p390-full.png`).

**Measured:**
- The "Results" H2 is at y = 318, and the score "36 out of 150" is at y = 348–378, with a 37 px numeral and "out of 150" at 13 px.
- The strip is at y = 427–662.
- Then come 25 result rows of 52 px each, y = 768–2088. **20 of the 25 rows say "– Blank"**, with the same height and weight as the misses.
- The page is 2,365 px tall at 1280.
- At grading, the aside moves 49 px sideways (from x = 816 to x = 865). "Read problems" stays first in the aside (y = 270) after the exam is over, which pushes Pacing down to y = 403.
- The score doesn't dominate the page. It is smaller than the H1 "2023 AMC 10A" (29 px, top of the page).

**Benchmarks:**
- Duolingo's and Khan's end-of-lesson screens give the result one hero block, with the number at 2–3× the page heading, and put the detail below.
- Apple's comparison pages collapse long uniform lists ("Compare all models") behind a summary.

**Fix:**
- **Score block:** the numeral is 64 px (`--fs-score: 4rem`), with "out of 150" and "Answered 5 · correct 1 · blank 20" stacked beside it. Put the strip (5 × 5) on the right of the same block on desktop, cols 1–5 and 6–12, so the score and the strip read as one unit at the top of the page.
- **Section gaps:** 64 px before the rows.
- **Rows:** show only the misses and the corrects as full rows. Collapse the blanks into one line, "Blank (20): #4, #6–7, #9–25", with a "Show all 25 rows" disclosure. That cuts about 1,040 px.
- **Aside:** after grading, drop the reading source to the bottom of the aside, or remove it. Keep the aside column at a fixed grid span (cols 9–12) in both states so it doesn't jump 49 px.

In `components.css` (`.exam-layout:has([data-testid="results"])`, line 1256), stop changing `grid-template-columns` on grading. Use the same 8 + 4 span in both states. 4 columns at 1120 px is 256 px plus gutters. If the chart needs 343 px, use 7 + 5.

### LAYOUT-05 · Major: the landing page has no focal point and ends at 60% of the screen

**Where:** `/` at 1280×800 (`home-d1280.png`) and 390 (`home-p390.png`).

**Measured at 1280:**
- The page is a 50/50 split: text in cols x = 72–716 and four stacked mini histograms in x = 748–1208.
- The content ends at y = 580, and the footer rule is at 646. 154 px of empty screen remains below the footer, so the page looks unfinished, not airy.
- The H1 is 29 px.
- The three value statements are full-width ruled rows (y = 256–420), which is the settings-list pattern, not a landing pattern.
- "How it works with your own copy" is an orphaned link at y = 432.
- The right column's four charts (All, AMC 8 empty, AMC 10, AMC 12 empty, AIME) have the same visual weight as the headline. Two of them say "no problems yet", so the most prominent visual on the page is an empty state.

At 390 the order is right: headline, CTAs, then chart. But the charts take 1.5 screens of a 1,405 px page.

**Benchmarks:**
- Brilliant (`brilliant-1280.png`): a centred H1 at 54 px, x = 374–905, a 552 px subhead, two CTAs on one row, then **the product itself**, a fan of real problem cards, all above the fold.
- Apple Education: a full-bleed hero, a centred 3-line subhead about 540 px wide, then sections at 144 px intervals.
- Linear's method page centres a 688 px headline block.

All three lead with one idea and one visual.

**Fix:**
- **Hero:** centred on cols 3–10, 96 px top padding, with a larger H1 (the type critic owns the size; layout needs about 2× body). The subhead's width caps at 36rem, and the two CTAs go on one row.
- **Hero visual:** directly under the hero, a real rendered problem card (o-0001's statement and choices, as static HTML; no answer) at cols 3–10. It shows the product the way Brilliant does.
- **Value props:** the three statements become a **3-column row** (cols 1–4, 5–8 and 9–12) at 64 px below, each with a short bold lead and one sentence. On phones they stack with 24 px gaps.
- **Difficulty:** the curve becomes its own section, 64 px below, with one chart ("All problems") and a contest switcher or a small-multiples row. Contests with no problems become the one text line the spec already asks for (§5).
- **Footer:** sits after a 96 px section gap, so the page fills 800 px naturally.

### LAYOUT-06 · Major: the tablet problem page puts the choices below the fold, and its margins don't match the chrome

**Where:** `/p/o-0001` at 768×1024 (`p1-t768-fold.png`).

**Measured:**
- The content column is `--measure`, x = 80–688. The top bar is at x = 24.
- The figure is 434×434 at y = 276–710, and the question is at y ≈ 795.
- Choice A is at **y = 864**, and the sticky bar is at 966–1024. On the first screen the student sees choice A's label and the top of B's fraction, and nothing else.
- The rule "the whole problem without scrolling back and forth" (spec, top) only holds here through the bar's "Choose an answer ↓" link.

**Fix:**
- From 640–1023 px, cap figures at `min(45vh, 20rem)`, about 320 px.
- Lay text choices out as a 5-across row (LAYOUT-02 B), or as a 3 + 2 grid when they are long.
- Choices then start at about y = 700 and end at about y = 780, above the bar.
- Align the tablet content column to the top bar. Either the top bar uses the same centred `--measure` well on tablet, or the content uses the full gutter. Don't use both.

### LAYOUT-07 · Major: the bank's rail and list don't share a top line; one column is 45 copies of the same words

**Where:** `/problems` at 1280 (`bank-d1280-fold.png`).

**Measured:**
- The H1 and intro span the full 1136 px (y = 80–150).
- The first rail heading "Contest" is at y = 172, while the list's first element (Sort) is at y = 178–222. "45 problems" is at y = 248, and the table header at y = 290.
- The rail and list start 6 px apart, and the table header lines up with nothing in the rail.
- Rail facet headings have a ruled divider above them, except "Contest" (no rule) and "Problem number" (whose rule is closer to its inputs than to its heading).
- The "Where" column (7rem) says "From your copy" on 40 of 45 rows.
- The Difficulty column repeats the problem number ("about AMC 10 #1" next to "2023 AMC 10A #1").

**Benchmarks:**
- Linear's issue list and Apple's Store filter pages start the rail and the results on the same top line, under a full-width header. The header carries the result count and the sort, not a separate row.

**Fix:**
- Put "45 problems" and Sort on one toolbar row at the top of the list column. Make the rail's first heading share that row's baseline.
- Use the same 1 px rule (or none) above every facet, with 24 px between facets.
- Drop the "Where" column to an icon or a muted tag shown only on the "Shown here" originals.
- Shorten "about AMC 10 #1" to "≈ #1" in the bank, where the contest is already in the row title.
- Grid: rail cols 1–3, list cols 4–12.

### LAYOUT-08 · Major: the exam start screen is a tall stack of small blocks with nothing in the right half

**Where:** `/exams/amc10/2023a` idle at 1280 (`exam-d1280.png`).

**Measured:**
- The fixture notice is at y = 96–136, the breadcrumb at 152, the H1 at 188, the meta at 236 and a rule at 270.
- "Answer sheet" H2 at 318, the explanation at 368, the CTAs at 395–439 and the note at 463.
- The right column ("Read problems") starts at y = 270, level with the rule, not with the H1.
- The page ends at y = 480, with 320 px of empty window.
- The sheet itself, the thing the student came to use, is invisible until Start.
- The fixture banner sits *above* the breadcrumb, so the page's wayfinding starts 72 px lower than on every other page.

**Benchmarks:** Apple puts global notices in a full-bleed ribbon *above* the local nav (`apple-edu-1280.png`, "Explore the positive student outcomes…"), never inside the content column.

**Fix:**
- Move the fixture notice into a full-width ribbon directly under the top bar, shared by every page that needs it (`layouts/Base.astro`).
- Start the exam page with the breadcrumb at the standard page top.
- On the idle screen, show the **sheet preview** (the 25 rows, disabled, at 40% opacity) in cols 1–8, with the start card (CTAs and timer note) overlaid or placed in the aside at cols 9–12, top-aligned with the H1. The student sees what they're about to fill in, and the page fills the screen.

### LAYOUT-09 · Minor: the phone problem header takes 128 px before the first word of the problem

**Where:** `/p/o-0001` at 390 (`p1-p390-fold.png`).

**Measured:** the top bar is 0–48, the breadcrumb 82–104, the H1 128–158 and the attribution 172–190. The stem starts at y = 204. That is 24% of the 844 px screen spent before the problem starts, on a page whose spec rule is to put the problem first.

**Fix:**
- On phones, replace the three-level breadcrumb with a single "‹ Original problems" back link on the H1's row (as Apple's local nav does on phones).
- Move the attribution under the problem, above "About this problem". It's licence text, not reading context.
- This saves about 60 px, so the question lands at about y = 690 instead of 750.

### LAYOUT-10 · Minor: "About this problem" is a ragged definition list

**Where:** `/p/*` at 1280 (`p1-d1280.png`, y = 806–1260).

**Measured:** the Difficulty row spreads "D ≈ 1.5" (x = 245), "Rough guess" (x = 307) and "about AMC 10 #6" (x = **532**) across the width. They are three floating fragments with no column headers. The "Next" button is left-aligned alone at y = 1216, far from the problem it continues.

**Fix:**
- Use a two-column `dl` (label 8rem, value 1fr), with each value on one line: "D ≈ 1.5 · rough guess · about AMC 10 #6", and the explanation below in muted text.
- Put Prev/Next in a full-width row of two cards (Prev on the left, Next on the right) at the end of the grid, the pattern Apple's support articles and most docs sites use.

### LAYOUT-11 · Minor: the settings and doc pages leave 560 px empty at 1280, then centre at 1440

**Where:** `/settings` and `/about/sources` (`settings-d1280.png`, `settings-w1440.png`).

**Measured:** at 1280 the 576 px column sits at x = 72, and x = 648–1208 is empty. At 1440 the same column jumps to x = 432 while the top bar stays at x = 152. This is the same drift as LAYOUT-01, and the spec's "centred" rule (§5) only kicks in at one breakpoint.

**Fix:** use doc pages at cols 1–8 at every width, with an optional on-page table of contents in cols 10–12 from 1280 px. Either way, don't change alignment at a breakpoint.

### LAYOUT-12 · Polish: a missing space on /exams

**Where:** `/exams` intro (`exams-d1280.png`), "…show your pacing.Where to get copies of past exams." There is no space before the link (`apps/web/src/pages/exams/index.astro`).

### LAYOUT-13 · Polish: a vertical rhythm the 4 px grid doesn't hold

The statement's line height is 30 px at ≥ 1024 (`--lh-statement`), and h1/h2/h3 use 36, 30 and 26 px. 30 and 26 are off the 4 px grid that the spacing tokens use. Over a statement, a figure and a choice stack, the baselines drift from the 4 px rhythm, and the aside's tiles (56 px pitch plus 8 px gaps) never line up with the left column's lines.

**Fix:**
- Statement at 19/28 or 20/32.
- Headings at 36/40, 24/32 and 20/28.
- Keep every block height a multiple of 4.

## 3. Proposed system for layout

### 3.1 Well and grid

| Width | Gutter (side) | Columns | Column gap | Well (max) |
|---|---|---|---|---|
| < 640 | 16 | 4 | 16 | 100% |
| 640–1023 | 32 | 8 | 24 | 100% (≤ 736 centred for reading pages) |
| 1024–1279 | 32 | 12 | 24 | 100% |
| ≥ 1280 | auto | 12 | 32 | **1120 px**, centred (64 px columns) |

```css
/* base.css */
:root { --well: 1120px; --col-gap: 16px; }
@media (min-width: 640px)  { :root { --col-gap: 24px; } }
@media (min-width: 1280px) { :root { --col-gap: 32px; } }
.container { max-width: calc(var(--well) + 2 * var(--gutter)); margin-inline: auto; padding-inline: var(--gutter); }
.grid { display: grid; grid-template-columns: repeat(var(--cols, 4), minmax(0, 1fr)); column-gap: var(--col-gap); }
@media (min-width: 640px)  { .grid { --cols: 8; } }
@media (min-width: 1024px) { .grid { --cols: 12; } }
```

The top bar, the content and the footer use the same `.container`, so all three share the left edge, at x = 80 at 1280 and x = 160 at 1440.

### 3.2 Page templates (spans at ≥ 1024 px)

| Template | Pages | Main | Aside | Notes |
|---|---|---|---|---|
| **Read** | `/settings`, `/about/*`, `/offline`, 404 | 1–8 (736 px ≈ 64ch at 18 px) | optional TOC 10–12 | Always left on the grid |
| **Problem** | `/p/*` | 1–7 (640 px) | 8–12 (448 px), starts at the stem's top | The header row spans 1–12; or the single column 1–8 with a choice row (LAYOUT-02 B) |
| **Sheet** | exam pages | 1–8 (736 px, AMC two-column) | 9–12, the same span idle, running and graded | Graded: a score block spans 1–12 first |
| **Rail** | `/problems` | 4–12 | rail 1–3 (256 px) | The toolbar row and the rail's first heading share a baseline |
| **Landing** | `/`, `/exams` | hero 3–10 centred; feature rows 1–4 / 5–8 / 9–12 | none | Sections 96 px apart |

### 3.3 Spacing scale and roles (4 px base)

| Token | px | Role |
|---|---|---|
| `--space-1` | 4 | icon to label, tight inline |
| `--space-2` | 8 | inline items, tile gaps |
| `--space-3` | 12 | label to control, paragraph gap in UI text |
| `--space-4` | 16 | items in a group, card padding (phone) |
| `--space-5` | 24 | **group** gap; heading to its content; card padding (desktop) |
| `--space-6` | 32 | header block to the content start |
| `--space-7` | 48 | **section** gap, phone and tablet |
| `--space-8` | 64 | **section** gap, desktop tool pages |
| `--space-9` | 96 | section gap, landing; landing hero top |
| `--space-10` | 128 | landing hero top at ≥ 1280 (optional) |

**Rules:**
- A section gap is at least 3× the paragraph gap: 48/64 against 12/16.
- A heading sits **closer to what follows than to what precedes it**: margin-top is the section gap and margin-bottom 12. This proximity is what groups sections; it is missing today.
- Only token values appear in `components.css`. Add a stylelint rule (`declaration-property-value-allowed-list` for margin/padding/gap allowing `var(--space-*)`, `0` and `auto`) so off-scale literals can't return.

### 3.4 Vertical rhythm

- Every line height and block height is a multiple of 4.
- Body: 16/24 (UI) and 18/28 (statement, phone).
- Statement on desktop: 19/28 or 20/32.
- Headings: H1 36/40 (type critic to confirm size), H2 24/32, H3 20/28.
- Choice tiles: 56 px tall with 8 px gaps (64 px pitch).
- AMC sheet rows: 44 px (fits 13 rows in 572 px, as today).

### 3.5 Page-top block (all templates)

- The fixture notice is a full-bleed ribbon under the top bar, not in the column.
- Page top padding: 32 px phone, 48 px desktop.
- Breadcrumb (or the phone back link) → 8 → H1 → 8 → meta line → 32 → content.
- The aside starts at "content", never at the breadcrumb.

### 3.6 Above-the-fold targets

| Page and viewport | Must be on the first screen |
|---|---|
| `/p` at 1280×800 and 1024×768 | stem, figure (≤ 320 px), question with ≥ 96 px clear below, all choices, Submit |
| `/p` at 768×1024 | the same, with choices above the sticky bar |
| `/p` at 390×844 | the stem's first line by y ≤ 150, the sticky bar |
| Exam graded at 1280×800 | the score block and the whole 5 × 5 strip, plus the first two miss rows |
| Exam idle at 1280×800 | H1, start CTAs, and the top 8 rows of the sheet preview |
| `/` at 1280×800 | H1, subhead, CTAs and the top half of the product card |

## 4. Keep

- **DOM order is the same at every width, and CSS alone moves the panel** (spec §2). Any grid rewrite must keep it.
- **The phone sticky action bar**: one row, 56 px plus the safe area, states in place, never a modal.
- **The AMC two-column sheet** (1–13 | 14–25) from a 700 px container, using a container query. It's the best layout on the site and mirrors paper.
- **The sticky running header on the exam** (timer, "5/25 done", Submit sheet) at 390 (`exam-running-p390.png`). It's compact and well grouped.
- **Bank rows on phone**: fixed 72 px, two lines, the surface on the right. The density is right.
- **Figure-choice tiles** at 3 + 2 on desktop with overlay marks, so no tile grows.
- **The 44 px touch targets, no horizontal scroll (320–1920), and `--measure` ≈ 64ch** for reading text.
- **The height-aware figure cap** as a concept. Tighten the value (LAYOUT-02), but keep the idea.
- **Light plates for diagrams in dark mode** (C20). They read well in `p1-d1280-dark.png`, and the layout doesn't change between themes.
