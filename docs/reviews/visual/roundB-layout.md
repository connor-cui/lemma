# Visual re-review, round B (final): layout

Lens: grid, alignment, whitespace and density, rhythm, above-the-fold content, grouping, reading order, template consistency.

**Build reviewed:** `apps/web/dist` as delivered (not rebuilt), served by `wrangler dev` on port 5130, 2026-11-19, Chromium headless.

**Viewports:** 360×740, 390×844, 768×1024, 1024×768, 1280×800, 1440×900 and 1920×1080, all light. 390 and 1280 were also run in dark. Layout is identical in dark: 24 of 24 dark page metrics match light to the pixel.

**Pages:** `/`, `/exams`, `/p/o-0001` (text choices, figure), `/p/o-0005` (figure choices), `/p/o-0002` (AIME field), `/exams/amc10/2023a`, `/exams/aime/2024i`, `/problems`, `/settings`, `/about/sources`, `/about/difficulty` and the 404.

**States:**
- `/p/o-0001`: selected, after a miss, and solved after a retry.
- AMC 10 exam: running (at the top, and scrolled with the sheet header stuck), and graded (8 answered, 2 wrong).
- AIME exam: running, at 1280 and 390.
- All states at all seven widths.

**Screenshots:** `docs/reviews/visual/shots/roundB-layout/`.
- Page shots are `<page>-<width>[-dark][-fold].png`. `-fold` is the first screen; the others are full pages.
- State shots are `p1-{selected,miss,solved}-<w>`, `exam-running[-scrolled]-<w>`, `exam-graded-<w>` and `aime-running-<w>-fold`.
- The raw rectangles are in `metrics.json` (pages) and `metrics-states.json` (states). All y values below are page coordinates in CSS px.

## 1. Verdict

**Layout score: 7.5/10** (round 0: 4; round A: 7).

All three round-A Majors are fixed in the running site:
- The exams index is one card grid.
- The landing hero columns are centred on each other, and the CTAs and choice (C) are on the first screen.
- The phone exam page puts the start card or score first.

The grid is now very solid. Across 84 page and width combinations, the top bar, the H1 and the footer share one left edge (16 / 16 / 32 / 32 / 80 / 160 / 400), and nothing scrolls sideways from 360 to 1920. The desktop problem page meets every §4.2 target.

What still holds it below 8 is a set of smaller, template-level problems:
- **The AIME answer sheet** is 15 abutting boxes in a 720 px card, and it doesn't fit one screen at 1280×800.
- **On phones and tablets**, the graded exam's "By problem" heading touches the score card (0 px gap).
- **Every AIME-format problem** shows a stray red "✕" error line under an empty field.
- **Two empty half-pages remain:** the landing difficulty band, and the "after" region of `/p`, where the attribution still floats 122 px below the question.

Fixing LB-01 to LB-03, which are all CSS-sized, would take this to 8.

## 2. Status of the round-A Critical and Major items

| ID | Was | Status | Measured now |
|---|---|---|---|
| LAYOUT-R01 exams index | Major | **Fixed** | One `.grid` of cards with the contest as an overline. At 1280 the cards are at 80–437 and 461–819, both at y = 317–457. At 360 they stack, 16 px from the edge. Residue (Polish, LB-09): cols 9–12 stay empty, and on this short page the footer ends at y ≈ 640, leaving 160 px (1280×800) to 440 px (1920×1080) of bare tint under it (`exams-1920-fold.png`) |
| LAYOUT-R02 landing hero balance and fold | Major | **Fixed** | `.landing-hero` spans 148–768. The text block is centred against the specimen (148–732), with the CTAs at 600–644. At 1280×800 the overline, H1 (3 lines), lede, both CTAs and choice (C) (bottom 707) are all on the first screen. At 1024×768 the CTAs end at 703, and C at 733. "How it works with your own copy ›" now closes the third feature card. Residues: LB-05 (the difficulty band void) and LB-10 (an empty pocket inside the specimen) |
| LAYOUT-R03 phone exam order | Major | **Fixed** | 390 idle: head (113–225), start card (257–551), topics (575–619), reading source (643–731), preview (755–2113). 390 graded: score card at 257, rows, pacing, then the reading source last at 2464. "Answer sheet" appears once; the start card is "Take this exam". New residue: LB-02, the zero gap under the score card on P/T |
| Landing fold | (R02) | **Fixed** | See R02. At 390×844 both CTAs end at y = 412 (target ≤ 600), and the specimen's top is at 462 |
| Figure-choice column and fold (R06) | Minor | **Partly fixed** | At 1280 and 1440 the answer column is at col 8 (752 / 832), the same line as `/p/o-0001`, and Submit (276) is level with the first tile row (280). Still open: (1) **at 1024** the figure-choice aside is at col 9 (x = 688), while the text page uses col 8 (606), so they are 82 px apart; (2) the 3 + 2 set ends at 808, plus Enlarge to about 840, so it is past the 800 fold at 1280 and past 768 at 1024 (831). It fits only at 1440×900 and 1920. See LB-04 |
| Problem-page Z reading (R05) | Minor | **Fixed** | At 1280×800 the stem's first line is at 200, choice A at 224 (Δ 24, at target), and the figure plate is 306 tall. The question is at 640–672, level with Submit (610–654), so the eye goes across, not back up. 128 px stays clear below the question (target ≥ 96). At 1024×768: question 602–631, Submit 608–652, plate 274. At 1920×1080 the layout is identical, with the plate still 306 tall (see LB-11) |
| Results spacing (R04) | Minor | **Fixed on desktop, not on P/T** | D/W: the score card ends at 735, and "By problem" and "Pacing" both start at 799 (64 px, same top line). The strip cells are 80 px and all 25 are on screen at 1280×800 (294–710). P/T: "By problem" starts at **exactly** the card's bottom (1035 = 1035 at 390; 1003 = 1003 at 768). See LB-02 |
| /p "after" region (R07) | Minor | **Partly fixed** | Prev/Next are on the grid (Next in cols 8–12). But the attribution is still at 794–810, **122 px below the question** (672) in idle and 142 px below in solved. It follows the aside's bottom (774), not the stem's. See LB-06 |
| Settings groups (R08) | Minor | **Partly fixed** | Split into Appearance, Local data, Send and Bring. But the gaps between groups are 72 / 72 / 40 px (spec `--sp-6` = 32), and "Move your progress" is a free-standing paragraph between cards, a third grouping level. See LB-08 |
| Bank overhang (R09) | Polish | **Fixed** | The rows and the header rule span 368–1200 at 1280 |
| Sheet card padding (R10) | Polish | **Fixed (as documented)** | 24 px from 1280; 16 px at 1024 to keep the 25-row rule |

The layout-spec §8 functional rules still hold in what I measured:
- the stem by y ≤ 150 on phones (132);
- Submit on screen at 390 (bar at 788–844);
- 25 AMC rows on screen while running at 768 / 1024 / 1280 / 1440 / 1920 when the sheet is scrolled to its first row;
- the phone action bar is one row in the miss state;
- no sideways scroll at any width.

## 3. Problems, worst first

### LB-01 · Major: the AIME answer sheet is a stack of touching boxes in an empty card, and doesn't fit one screen

**Where:** `/exams/aime/2024i` idle and running, at 1280 (`exams_aime_2024i-1280-fold.png`, `aime-running-1280-fold.png`), 768 and 1440.

**Measured:**
- At 1280, the fields are 96 × 44 at x = 145, one per 44 px row (y = 370, 414, 458 …). That means **0 px between fields**: their borders touch, and the column reads as one ruled spreadsheet strip.
- The card is 736 px wide (80–816), and the fields use only 145–241. That leaves **575 px of white card**, 78 % of its width.
- While running, the card spans 269–1131, so rows 10–15 are below the 800 fold. At 390 the rows are 52 px with an 8 px gap, so the problem is specific to the ≥ 640 `--row-h` of 44.
- §4.3 keeps AIME in one column because "15 rows fit". They fit at 768×1024 but not at 1280×800 or 1024×768, which is the same promise §8 makes for AMC.

**Benchmark:** the paper AIME answer form and the official MAA online answer entry both lay the 15 answers out as a compact grid with clear gutters, never as one long ruled strip. Linear's and Stripe's form layouts keep at least 8–12 px between stacked inputs.

**Fix** (`components.css`, the AIME sheet rules):
- Give each field breathing room inside its row: a 36 px visible field inside the 44 px row, centred, matching the AMC bubbles' 36-in-44.
- Use two columns from the same 584 px container breakpoint as AMC: rows 1–8 on the left and 9–15 on the right. That is 8 × 44 = 352 px of rows, so the whole sheet ends at about y = 700 at 1280×800.

```css
@container (min-width: 584px) {
  .sheet-int .rows {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: repeat(8, var(--row-h));
    grid-auto-flow: column;
    column-gap: var(--sp-6);
  }
}
.sheet-int input { height: 36px; align-self: center; }
```

(Use the real class names in `AnswerSheet.tsx`.) Extend `layout.spec.ts` "all rows on screen" to the AIME sheet at 1024×768 and 1280×800.

### LB-02 · Major: on phones and tablets the results block has no section gap; "By problem" touches the score card

**Where:** graded AMC exam at 360, 390 and 768 (`exam-graded-390.png`, `exam-graded-768.png`).

**Measured:**
- `.score-card` bottom equals the "By problem" `h3` top: 1005 / 1005 at 360, 1035 / 1035 at 390, 1003 / 1003 at 768. **0 px.**
- At 1024 and up the same pair is 735 → 799 (64 px), so the R04 fix landed only inside the desktop media query.
- On the phone this is the most-viewed screen after an exam. The heading reads as a caption of the card above it.

There are two smaller things on the same screen:
- **The strip is pushed below the fold on phones.** It spans 702–1010 at 390, so rows 4–5 are below 844, because three stacked full-width actions (Rework, Take again, Reveal: about 170 px) sit between the score and the strip.
- **The scoring sentence repeats the head's meta line** ("25 problems · 75 minutes").

**Benchmark:**
- Apple's order-status and Fitness summaries put the summary visual (rings, progress) directly under the number, with the actions after it.
- Duolingo's lesson-end screen shows the stat tiles first and the buttons last.

**Fix** (`components.css`, results):
- Move the section-gap rule out of the `min-width: 1024px` block: `[data-testid="results"] > .score-card + * { margin-top: var(--space-section); }` (48 on P/T).
- Below 1024, order the score card's children as score → bar → strip → actions, using `order` on the strip inside the card's flex column. The DOM order is unchanged.
- The strip then ends at about y = 700 at 390.

### LB-03 · Major: every AIME-format problem shows a stray red "✕" under the empty answer field

**Where:** `/p/o-0002` idle at every width (`p_o-0002-1280-fold.png` at 752,290; `p_o-0002-390-fold.png` at 16,402).

**Measured:**
- The empty `<p class="field-error" hidden>` renders a 24 px line containing the `::before` "✕ ".
- `.field-error { display: block }` (components.css, about line 916) overrides the UA `[hidden] { display: none }`, because author rules beat UA rules. No `[hidden]` reset exists in `base.css` (the only `[hidden]` rule is `.results-row[hidden]`).

The result:
- **Before any input**, the field looks like it is already in error.
- **The label "A whole number from 0 to 999"** is pushed 24 px further from its field (it sits *under* the field via `order: 3`).
- This is a layout-visible regression of CMPR-03.

**Fix** (`base.css`): add `[hidden] { display: none !important; }`, the standard reset, which also protects every other island. Or scope it: `.field-error:empty, .field-error[hidden] { display: none; }`.

While there: put the field's label above the field (`order: 0`) and the hint below. The label is the question's instruction, and every benchmark form (Stripe Checkout, Apple ID) puts labels above inputs. Add a visual-system assertion that `.field-error` has zero height when idle.

### LB-04 · Minor: the figure-choice page still misses the fold, and its aside line differs at 1024

**Where:** `/p/o-0005` at 1024×768 and 1280×800 (`p_o-0005-1280-fold.png`).

**Measured:**
- Each tile is 208 × 244: a 40 px letter row, then a 198 px plate, then 6 px. *Enlarge* sits **outside** the tile (y = 544), so the row pitch is 284.
- Row 2 ends at 808 (1280) or 799 (1024), with *Enlarge* below it, so the 3 + 2 set never fits the first screen except at ≥ 900 tall.
- At 1024 the aside is at x = 688 (col 9), while `/p/o-0001` puts it at 606 (col 8).

**Why the round-A fix was refused, and a fix that respects C20:** overlaying the letter on the plate was refused because of C20, which is right. Instead, merge the letter row and the Enlarge row into **one 36 px footer row inside the tile, under the plate**:
- `(A)` on the left; *Enlarge* as a 44 px-hit tertiary on the right.
- No theme-coloured pixel touches the plate, and the tile becomes 198 + 36 + 2 × 4 ≈ 242.
- Two rows plus an 8 px gap = 492, so they end at about y = 772 at 1280×800 and about 768 at 1024×768.

**Benchmark:** Brilliant's and Khan Academy's image-choice tiles carry the letter or radio in a caption strip below the image, not above it.

**Also:** at 1024, make the figure-choice tile area cols 1–7 and the aside cols 8–12, so there is one aside line per template family, as `/p/o-0001` already does.

### LB-05 · Minor: the landing difficulty band is half empty on desktop

**Where:** `/` at 1024–1920 (`home-1280.png`, y = 1152–1580).

**Measured:**
- The curve's plot spans about x = 88–632. Its caption, the "Curve as a table" disclosure and the note all stack in the same left half.
- **x = 656–1200 is empty for 430 px.** The note that §4.1 placed in cols 9–12 was moved under the chart (RA-BRAND-07). This is now the largest void on the page, right after the dense hero and the 3-up features.

**Benchmark:** Stripe's and Linear's data bands pair a chart with a short text column: chart in 7–8 columns, explanatory copy and the link in the remaining 4–5, top-aligned.

**Fix** (`landing.css`):
- At D/W: the H2 in cols 1–12; `DifficultyCurve` in cols 1–8; the legend sentence, the note and "Curve as a table" in cols 9–12, top-aligned with the plot (`align-self: start`).
- If the copy column feels thin, add the "How difficulty works ›" link there. Do the same in the `/p` "about" block (LB-06).

### LB-06 · Minor: the `/p` "after" region floats; attribution 122 px from its problem, curve in a left half, Next card alone

**Where:** `/p/o-0001` at 1024–1920, idle and solved (`p_o-0001-1280.png`, `p1-solved-1280.png`).

**Measured:**
- The question ends at 672, while the attribution is at 794 (idle) or 814 (solved). It follows row 2's height, which is set by the aside (bottom 774 / 790), not by the stem.
- "About this problem" uses x = 80–590. The curve is at 88–470, so cols 6–12 are empty for about 450 px.
- The lone Next card is at 1369–1441 in cols 8–12, 70 px below the last content, with nothing beside it.

**Fix** (`components.css`, `.problem-layout` at ≥ 1024):

```css
.problem-aside { grid-row: 2 / span 2; }   /* the aside spans the body row and the after row */
.problem-after { grid-column: 1 / 8; grid-row: 3; align-self: start; }
.problem-after > .attribution { margin-top: var(--sp-5); }
```

- The attribution then sits 24 px under the question, and "About this problem" follows at `--space-section`.
- Put the Prev/Next pager in a full-width row 4 with Prev in cols 1–6 and Next in cols 7–12, or let Next close the aside column under the next-step block.
- The DOM order is unchanged (CSS placement only), so focus order and the layout-spec rule hold.
- When the aside is sticky (idle), keep `align-self: start` on the aside so spanning two rows doesn't stretch it.

### LB-07 · Minor: on a 360×740 phone the question sentence sits under the action bar

**Where:** `/p/o-0001` at 360×740, first screen (`p_o-0001-360-fold.png`).

**Measured:**
- The plate is 328 × 328 (260–588), *Enlarge* is at 614, and the question is at 662–690. The bar starts at 684, so **the question's last 6 px are under the bar**, and no choice is visible.
- At 390×844, choice A (740) is half under the bar (788).
- On phones a square figure takes 44 % of the screen (`--fig-max-h` = `min(60vh, 26rem)` = 444, so the cap never binds for a square figure).

**Benchmark:** Apple's iOS Books and Brilliant's mobile lessons cap inline figures at about 40 % of the viewport height and leave "Expand" for detail.

**Fix** (`tokens.css`): phone `--fig-max-h: min(40svh, 22rem)`, which is 296 at 740 and 338 at 844. Centre the plate when it's narrower than the column.
- The question then lands at about 630 at 360×740, above the bar, and choice A at about 706 at 390×844.
- Also reduce the gap between the *Enlarge* row and the question from 48 to `--sp-5`, so the question stays visibly attached to its figure.

### LB-08 · Minor: Settings group spacing is uneven and has a third grouping level

**Where:** `/settings` at 1280 and 1440 (`settings-1440.png`).

**Measured:**
- Card → next overline gaps are 72 (Appearance → Local data), 72 (Local data → Move) and 40 (Send → Bring).
- "Move your progress" is an overline plus a 3-line paragraph outside any card, followed by two overline-captioned cards: three levels of grouping where the §4.6 grouped-list pattern has two.
- The warn notice is 614 px wide inside a 686 px card content box.

**Benchmark:** Apple's iOS Settings and Linear's settings use one gap between every group (32–35 pt) and a footnote *under* a group rather than an intro between groups.

**Fix:**
- One rule: `.settings-group + .settings-group { margin-top: var(--sp-6); }`.
- Move the "Each browser keeps its own copy …" paragraph into a `small` footnote under the Bring card. Or make "Move your progress" one card with two inset-separated rows, "Send" and "Bring".
- Let the notice fill the card (`max-width: none`).

### LB-09 · Polish: short pages leave the footer floating mid-screen

**Where:** `/exams`, the 404 and offline at 1280–1920 (`exams-1920-fold.png`, `nope-404-1280.png`).

**Measured:** the footer ends at about y = 640 at 1280×800 (160 px of empty tint below it) and at the same y at 1920×1080 (440 px). On the exams index, cols 9–12 are also empty.

**Fix** (`base.css`):

```css
body { min-height: 100svh; display: flex; flex-direction: column; }
main { flex: 1 0 auto; }
```

This is a sticky-footer layout with no JS. On `/exams`, while there are exactly 2 cards, span each 6 columns (`.exam-grid-all:has(> :nth-child(2):last-child) > * { grid-column: span 6 }`) so the row fills the well.

### LB-10 · Polish: the landing specimen has an empty pocket, and the tablet specimen is half empty

**Where:** `/` at 1280 (`home-1280.png`, x = 681–960 by y = 285–465) and at 768 (`home-768.png`).

**Measured:**
- **At 1280:** the figure floats right of the one-line question, leaving a 280 × 180 white pocket beside it.
- **At 768:** the specimen is 704 wide but its figure is 240 wide and left-aligned, so the right 400 px of the card are empty for 240 px of height. The 1024+ float isn't used.

**Fix:**
- From 640, float the figure at the **start** of the statement (right, `shape-outside` not needed), so the stem wraps around it and the question follows under the stem. Because the specimen is `inert` and `aria-hidden`, its order can be changed freely.
- Or, at T, cap the specimen at cols 1–6 and centre it.

### LB-11 · Polish: wide screens don't use the height they have

**Where:** `/p/o-0001` at 1920×1080 (`p_o-0001-1920-fold.png`).

**Measured:**
- The plate stays 306 px tall (cap `18rem`) with 400 px empty below the action column on the first screen.
- The well stays 1120 px, so 58 % of the width is used. The width cap is right per §2.1, but the figure cap ignores the 280 px of extra height.

**Fix:** `--fig-max-h: max(12rem, min(100dvh - 32rem, 24rem))` from 1024. That gives 18rem at 800 tall, 22rem at 900 and 24rem at 1080, and keeps the §4.2 1280×800 numbers unchanged.

### LB-12 · Polish: small phone-row inconsistencies

- **Phone footer** (`home-390.png`): the three links wrap as 2 + 1 ("Settings" alone). At 768 the wordmark and promise sit inline, while at 390 and 1280 they stack. Use one rule: links in a `flex-wrap` row with `--sp-5` gaps, and the promise always under the wordmark.
- **`/p` "About" `dl` at 390** (`p_o-0002-390-fold.png`): a 144 px label column leaves 214 px for values, so the topic chips wrap into two rows and the difficulty line truncates. Below 640, stack the `dt` above the `dd`.
- **Phone exam preview rows:** the 214 px bubble track is left-aligned in a 324 px card, leaving 66 px of dead space on the right. Centre the track or let the bubbles flex to fill (`flex: 1` on each bubble, max 52 px).

## 4. Proposed system (deltas to the visual spec)

Keep §2.1 (grid), §2.4 (spacing) and the §4 templates. Add or amend these:

| Rule | Value |
|---|---|
| Hero block → next section | `--space-section` at **every** width (48 P/T, 64 D/W). Never 0 or `--sp-5`. Applies to results, the landing hero and the `/p` head |
| `[hidden]` reset | `[hidden] { display: none !important }` in `base.css`. Islands rely on `hidden`, so component `display` rules must not resurrect it |
| AIME sheet | Two columns (1–8 \| 9–15) from the 584 px sheet container. Field 36 px visible in the 44 px row. All 15 rows on one screen at 1024×768 and 1280×800 (add to `layout.spec`) |
| Results order below 1024 | Score → progress bar → strip → actions → (gap) → By problem → Pacing → reading source |
| Aside line per family | `/p` (text, figure and AIME) at col 8 at **both** D (1024) and W. Exam at col 9 (graded 8–12 at D). Bank at col 4 |
| `/p` grid rows | Head in row 1. Body in cols 1–7 row 2. Aside in cols 8–12 rows 2–3. After in cols 1–7 row 3. Pager full width in row 4. Attribution `--sp-5` under the body |
| Figure tile | Plate + one 36 px footer row (letter left, Enlarge right) inside the tile. 2 rows ≤ 100dvh − 280 at ≥ 1024 |
| Figure caps | Phone `min(40svh, 22rem)`; tablet `min(45vh, 20rem)` (unchanged); D/W `max(12rem, min(100dvh − 32rem, 24rem))` |
| Chart bands (landing, `/p` about, `/about/difficulty`) | Chart cols 1–8, legend, note and table toggle cols 9–12, top-aligned. Stack below 1024 |
| Short pages | Sticky footer via `body` flex column. Two-item card grids span 6 + 6 |
| Settings | One `--sp-6` gap between all groups. Group intros become footnotes under the group |

## 5. Keep

- **One well, one left edge.** The top bar, the H1 and the footer agree to 0 px on all 84 page × width combinations from 360 to 1920 (16 / 16 / 32 / 32 / 80 / 160 / 400). Protect this with §8.4-13.
- **The desktop `/p` split.** The aside at col 8 (752 at 1280), the stem and choice A within 24 px, the question level with Submit, and a 306 px figure. These are exactly the §4.2 numbers.
- **The landing hero.** Centred columns, a 3-line H1, the CTAs at 600–644, and choice (C) on the first screen at 1024 and 1280. Also the 3-up feature row with the sources link closing card 3, and 96 px bands.
- **The exams index.** The compact one-grid mode with contest overlines, which switches back to sections at 4+ exams.
- **The exam page.**
  - The aside x is stable across idle, running and graded (848 at 1280).
  - The 64 px results gap with "By problem" and "Pacing" sharing a top line on desktop.
  - The 80 px strip on screen at 1280×800.
  - The phone order: start card or score first, reading source last.
  - The sticky sheet header and 25 AMC rows on screen.
- **The bank.** The 3 | 9 rail, the toolbar sharing the first facet's top line, 52 px rows that no longer overhang, and the phone two-line rows.
- **The phone `/p` head.** The back link, and the stem at y = 132. Also the one-row action bar with *Try again* in the primary slot after a miss.
- **Dark mode** changes no geometry.
