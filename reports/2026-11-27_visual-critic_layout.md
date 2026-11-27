# Visual critique: layout lens

Date: 2026-11-27 · Site: https://lemma.math-prep.workers.dev (live, deployed today) · Critic: visual-critic (layout)
Screenshots: `reports/2026-11-27_visual-critic_shots/layout/` (462 files; names are `<page>-<width>-<top|mid|bot>.png`
for the idle survey, plus the state captures named in each finding).

Method: headless Edge (Playwright 1.65, separate instance) at 320×568, 375×667, 768×1024, 1024×768, 1280×800 and
1440×900, light theme. Each of the 15 route types was captured at top, middle and bottom, and `scrollWidth >
clientWidth` was checked at every width and in every state I drove: the home specimen; the exam read view, a timed
run, an untimed run, the submit dialog and the results; an AIME untimed run with a typed answer; the problem page
(wrong, second try, revealed, solution confirm, solution shown, chat open); shuffle; a practice mini run to its
results; diagnostic Q1 to Q5; progress, settings, the two about pages and a 404. Dark theme was checked at 375 and
1280 on the home, problem and exam pages, and the page heights match light to the pixel, so the layouts are the
same and I don't repeat dark below. I measured with DOM rects and computed styles, not by eye. I read the source
but did not edit it.

---

## 1. Verdict: 6/10

The base is sound. There is one 1120 px well with 16/32 px gutters, an opaque sticky top bar, scroll-padding tied
to the bar heights, and, best of all, **no page-level sideways scroll in any of the roughly 140 page × width ×
state combinations**. That is rarer than it should be. What drags the score down is what happens where layers
meet. Two stylesheets define `.mini-bar`, so the running mini's sticky header breaks on every phone. The Ask Lemma
button rides over the top bar. A 144 px sticky Submit plate covers answer tiles on desktop shuffle. The problem
map hides 70 % of itself in an unmarked side-scroller on phones. Across pages the grid has no single system: at
1280 the second column starts at seven different x positions, the H1 starts at six different heights, and the gaps
between card pairs are 12, 24, 32 or 48 px. The parts each work, but they read like four design rounds stacked
(`components.css` → `density.css` → `m2.css` → page CSS) rather than one layout.

---

## 2. Problems, worst first

Severity uses the brief's scale: **high** (content hidden or broken), **med** (a real cost to the task or a clear
inconsistency), **low** (polish).

### LAY-01 · high · Running mini: the sticky header is transparent, squashed to 44 px, and the clock wraps mid-number
- **Where:** /mini → Practice mini, every width; worst at 320 and 375. `mini-run-375-q1.png`,
  `mini-run-320-scrolled.png`, `mini-run-1280-q1.png`.
- **What:** the header reads "AMC 10 · / Practice mini | 14:5 / 8 | 0 of 5 / answered | Finish": the clock breaks
  between "14:5" and "8". Mid-scroll at 320 the choice tiles A and B show *through* the sticky bar, overprinting
  the clock and the count. Measured computed style of `div.mini-bar`: `display:flex` (mini.css says grid),
  `background: rgba(0,0,0,0)` (mini.css says `--paper`), `height:44px`, `padding:0`, `flex:1 1 0%`. Its children are
  72 px tall inside a 44 px box.
- **Root cause:** a class-name collision. `components.css:2870 .mini-bar {flex:1; height:var(--target);
  padding:0; background:none; display:flex; align-items:flex-end}` is the *difficulty mini-curve bar button*.
  It is the same specificity as `mini.css:209 .mini-bar` and wins on the properties mini.css doesn't override
  (`height`, `flex`, `display` through cascade order, `background`).
- **Benchmark:** Khan's exercise bar and Apple's local nav are fixed-height, opaque or blurred bars with a single
  row (`docs/design/references/exemplars.md` §Khan 4, `apple.md` §10).
- **Fix:** rename the curve bar. In `components.css:2861–2900` and the island that renders it, change `.mini-bar` to
  `.mini-curve-bar`; the same goes for `components.css:3376`. Then harden the running bar in `mini.css`:
  ```css
  .mini-bar { height: auto; flex: none; }           /* belt and braces after the rename */
  .mini-clock { white-space: nowrap; }
  .mini-bar-title, .mini-bar-count { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 639px) {
    .mini-bar { grid-template-columns: minmax(0,1fr) auto auto; }   /* title | clock | Finish */
    .mini-bar-count { grid-column: 1; grid-row: 2; }
  }
  ```

### LAY-02 · high · Ask Lemma button covers the logo and home link once the answer bar scrolls under the top bar
- **Where:** /p/amc10-2025a-10 at 375 (any page with an `.answer-bar`, below 1024). Show the solution, then scroll
  to about y = 800. `fab-sol-375-y800.png`, `prob-solshown-375-sol.png`.
- **What:** the FAB sits at x 16–60, y 16–60, *on top of* the wordmark in the sticky top bar (`elementFromPoint(38,38)`
  returns `button.ask-fab`). The FAB is anchor-positioned to `--answer-bar`
  (`chat.css:499–507`). When the in-flow bar passes under the 48 px top bar, the anchor is still inside the
  viewport, so `position-try-fallbacks: --ask-corner` never fires, and `z-index:21` beats the top bar's 20.
- **Fix** (`chat.css`, inside `@supports (anchor-name)` → `@media (max-width:1023px), (max-height:479px)`): reserve the
  top-bar zone in the FAB's margin box, so the fallback triggers as soon as the bar slides under the chrome:
  ```css
  body:has(.answer-bar) .ask-fab {
    margin-top: calc(var(--topbar-h) + var(--sp-2));
    top: calc(anchor(top) + (var(--actionbar-h) - var(--target)) / 2 - var(--topbar-h) - var(--sp-2));
  }
  @position-try --ask-corner { margin: 0; inset: auto calc(var(--gutter) + env(safe-area-inset-right))
    calc(var(--sp-4) + env(safe-area-inset-bottom)) auto; }
  ```
  Also lower `.ask-fab` to `z-index: 19` so the top bar always wins.

### LAY-03 · high · Desktop shuffle: a 144 × 44 sticky Submit plate covers the answer tiles
- **Where:** /shuffle at 1280×800 and 1024×768 whenever the problem has a figure or long choices.
  `shuffle-1280-top.png` (Submit covers tiles A and B), `shuffle-overlap-1280-0.png`.
- **What:** `density.css:1674 .shuffle-problem .answer-form > .answer-bar {position:sticky; bottom:0;
  background:var(--paper); box-shadow:0 0 0 8px var(--paper)}`. The bar is only as wide as its one button (144 px),
  so it reads as a stray paper rectangle laid over the choices. Measured over 6 random loads: the bar sat at
  y 756–800 over choice D (y 762–861) in one, and over tiles A and B in the survey shot.
- **Benchmark:** Khan's sticky action bar runs the full width with a top edge; the content above it scrolls clear
  (exemplars.md §Khan 4). Lemma's own phone `.answer-bar` (components.css:1185) does this already.
- **Fix:** on ≥1024 make the shuffle like the problem page: figure in the right column, choices above the fold,
  and no sticky bar. Delete `density.css:1674–1680`. If a sticky Submit is wanted on desktop, make it full-column:
  `margin-inline: 0; padding-block: var(--sp-2); box-shadow: 0 -1px 0 var(--line); width: 100%;` and add
  `scroll-padding-bottom: calc(var(--target) + var(--sp-5))` on `html` for that page.

### LAY-04 · high · Problem map on phones and tablets: 70 % of each exam row is hidden in an unmarked side-scroller
- **Where:** /problems/amc10 (and every /problems/<contest>) at 320, 375 and 768; the /progress map behaves the
  same. `problems_amc10-375-top.png`, `problems_amc10-375-mid.png`, `problems_amc10-768-top.png`.
- **What:** `.pgrid-wrap {overflow-x:auto}` (m2.css:1894) holds a 25-column table. Client/scroll widths: 343/1157
  at 375 (problems 7–25 hidden), 304/1157 at 320, and 704/1157 at 768 (problems 15–25 hidden). There's no fade, no
  shadow and no "scroll" hint. The visible part looks complete, because columns 1–6 form a neat block.
- **Benchmark:** the exam results strip already reflows to 5 columns on phones (`exam-results-375-top.png`).
  Bluebook and the AMC answer form both group 25 answers in fives.
- **Fix** (m2.css): below 1024, drop the table layout and give each exam a 5 × 5 block:
  ```css
  @media (max-width: 1023px) {
    .pgrid, .pgrid tbody { display: block; }
    .pgrid thead { display: none; }
    .pgrid tr { display: grid; grid-template-columns: repeat(5, minmax(var(--target), 1fr));
                gap: var(--sp-1); margin-bottom: var(--sp-4); }
    .pgrid tbody th.pgrid-exam { grid-column: 1 / -1; text-align: left; padding: 0 0 var(--sp-1); }
  }
  @media (min-width: 640px) and (max-width: 1023px) { .pgrid tbody { display: grid;
    grid-template-columns: repeat(2, minmax(0,1fr)); column-gap: var(--sp-6); } }
  ```
  On a 343 px column, 5 cells of 64 px plus 4 px gaps gives 336 px, so every target is over 44 px and nothing
  scrolls.

### LAY-05 · med · Ask Lemma button covers content mid-page on phones
- **Where:** 375: the mini "Practice mini" button (`mini-375-top.png`), the exam start card's last line
  (`exams_amc10_2025a-375-top.png`), result-strip cells 15 and 20 (`exam-results-375-top.png`), the chips on the exam
  list (`exams-375-mid.png`), and the second hero button at 320 (`home-320-top.png`).
- **What:** on pages without an answer bar, the 44 px FAB is fixed at bottom-right, 16 px from the edges. The footer
  padding only clears it at the *end* of the page (`chat.css:521`). It covers 44 × 44 px of the right column on
  every scroll position.
- **Fix:** on phones without an answer bar, put the FAB in the top bar like 640–1023 (the 44 px icon slot to the
  left of the links). At 320 with the wordmark text hidden there is room: 4 links take 251 px, the mark 44 px and the
  icon 44 px, about 339 px against 304 px available. That's too tight, so drop the text links to 3 (move "Problems"
  under a "More" icon) or keep the FAB and hide it while a `.btn`, `.card` or `input` is within 60 px of the corner.
  The cheapest working option is `body:not(:has(.answer-bar)) main { padding-bottom: calc(var(--target) +
  var(--sp-6)); }` together with `.ask-fab { bottom: max(var(--sp-4), env(safe-area-inset-bottom)) }` and *hiding
  the FAB while scrolling down* (CSS `animation-timeline: scroll()` with `animation-range`, no JS, CSP-safe).

### LAY-06 · med · Timed exam: the whole question pane scrolls sideways at 1024, and long display math is clipped silently on phones
- **Where:** /exams/amc10/2025a, Start timed exam, Q5 (the sequence). 1024×768: `exam-run-1024-q5.png`.
  320: `exam-run-320-q5.png`.
- **What:** at 1024, `.split-exam .split-q` has `overflow-y:auto`, which computes `overflow-x:auto`.
  clientWidth 603 against scrollWidth 634, so the entire question, choices and buttons shift 31 px sideways on a
  trackpad swipe. At 320 the display math sits in a 304 px scroller with 597 px of content and no cue; the visible
  "…3, 4, 5" looks like the end of the sequence. Separately, `m2.css:1313 padding: 0 var(--sp-2) var(--sp-5) 4px`
  puts the question pane 4 px right of the header's left edge (84 vs 80 at 1280, 36 vs 32 at 1024).
- **Fix** (m2.css): `.split-exam .split-q { overflow-x: hidden; padding-left: 0; }`. Keep the focus rings with
  `outline-offset: -2px` on choices. Then give long math its own scroller with a visible cue (base.css):
  ```css
  .katex-display { overflow-x: auto; overflow-y: hidden; padding-bottom: var(--sp-1);
    mask-image: linear-gradient(to right, #000 calc(100% - var(--sp-5)), transparent);
    scrollbar-width: thin; }
  .katex-display:not(:hover):not(:focus-within) { scrollbar-color: var(--line-strong) transparent; }
  ```
  (A static mask is fine under the CSP; it is stylesheet CSS, not inline style.)

### LAY-07 · med · Tablet portrait (768–839): the exam bar floats mid-screen above a 260–300 px empty band, and the answer list is gone
- **Where:** timed or untimed exam and diagnostic at 768×1024. `aime-untimed-768-typed.png` (bar at y 508, empty to
  y 830), `diag-q1-768.png`, `exam-run-768-q5.png`.
- **What:** the split layout starts at `min-width: 840px` (m2.css:341). At 768 the page is single-pane. The sticky
  `.split-bar` comes to rest straight after short questions, with dead paper below it and then the site footer. A 704 px
  column has room for the 220 px answer list that is the core of exam flow.
- **Benchmark:** Bluebook keeps the question navigator one tap away and pinned to the bottom edge. Apple's sticky
  bars sit at the viewport edge, never mid-page.
- **Fix** (m2.css): (a) lower the split to 720 px wide with a narrow list: `@media (min-width: 720px) and (min-height:
  480px) { .split-body { grid-template-columns: minmax(0,1fr) 216px; } }`, which with the diagnostic-style 5-column
  tile sheet (LAY-11) fits 5 × 40 + 4 × 4 = 216 px. (b) Wherever the bar remains, pin it:
  `main:has(.split-exam) { display:flex; flex-direction:column; min-height: calc(100dvh - var(--topbar-h)); }
  .split-exam { flex: 1; display:flex; flex-direction:column; } .split-exam .split-bar { margin-top: auto; }`.
  (c) Hide the footer during a run: `body:has(.split-exam:not(.split-review)) .footer { display:none; }`. It's a
  distraction during a 75-minute timed test anyway (`exam-run-375-bot.png` shows the footer under the bar).

### LAY-08 · med · Phone exam: 160 px of chrome plus uncapped figures push the question and choices below the fold
- **Where:** timed exam Q15 at 320×568 and 375×667. `exam-run-320-q15-scrolled.png`.
- **What:** the sticky chrome is top bar 48 + sheet header 56 + bottom bar 56 = 160 px, which is 28 % of a 568 px
  screen and 24 % of 667. `--fig-cap: 100000px` on phones (tokens.css:189) lets a figure run about 300 px tall, so
  at 320 the question and every choice start below the first screen.
- **Fix:** (tokens.css) `--fig-cap: min(40svh, 18rem)` below 640, since Enlarge is already there. (chrome.css) during a
  run, hide the site bar and lift the sheet header:
  `body:has(.split-exam:not(.split-review)) .topbar { display:none; }
  @media (max-width: 839px) { main:has(.split-exam) .sheet-header { top: 0; } }`, and fix `--topbar-h` in
  scroll-padding to match (`html:has(.split-exam) { scroll-padding-top: calc(var(--sheet-header-h) + 8px); }`).
  That gives back 48 px and keeps the timer and Submit visible.

### LAY-09 · med · No single column grid: seven second-column starts, six H1 heights, four card gaps
- **Where:** all pages at 1280 (measured with DOM).
- **What:**
  | Page | 2nd column x | gap to it | H1 top (y) |
  |---|---|---|---|
  | / (hero card) | 656 | 40 | 185 |
  | /settings | 656 | 32 | 100 |
  | /about/sources | 664 | 48 | 100 |
  | /shuffle (side card) | 750 | 48 | 84 |
  | /about/difficulty | 753 | ~43 | 100 |
  | /mini (leaderboard) | 780 | 24 | 100 |
  | /p/… (figure) | 813 | 48 | 116 |
  | /exams/… (rail) | 848 | 32 | 132 |
  Card-pair gaps: 12 px (home exam cards, `home-1440-bot.png`), 24 (mini), 32 (home features, settings), 48
  (sources). Phone H1 tops: 64 (shuffle, which uses `--space-page-top` 16 instead of 32), 80, 88, 124, 132.
- **Benchmark:** `docs/design/references/apple.md` §8, "Everything on a page aligns to the same left edge";
  exemplars.md: Stripe flex gaps come only from 4/8/16/32/64.
- **Fix:** only three page templates, all on the 12-column `.grid` (base.css:284) with `--col-gap` 32 at ≥1280:
  **Doc** (H1 + 7/5 split: main `grid-column: 1 / span 7`, aside `8 / span 5`, so the second column starts at
  x = 80 + 7 × 96 = 752); **Tool** (problem, exam, shuffle, diagnostic: main `1 / span 8`, rail `9 / span 4`, so
  x = 848); **Index** (exams, problems: rail `1 / span 3`, list `4 / span 9`, so x = 368). Retire the bespoke
  splits in `landing.css` (656), `density.css` sources (664), `mini.css` (780) and `.problem-layout` (813, which is
  `grid-column: 8 / span 5` *with* a negative margin). Card grids use `gap: var(--col-gap)`, never 12 px. All pages
  get `main { padding-top: var(--space-page-top) }`; delete the shuffle override.

### LAY-10 · med · The chat panel blurs out the problem it is meant to discuss
- **Where:** /p/… with Ask Lemma open. 1280: `chat-open-1280.png` (440 px modal sheet; the page behind is blurred
  and inert). 768: `chat-open-768.png` (a 720 px-tall sheet whose middle 420 px is empty). 375: `chat-focus-375.png`.
- **What:** a tutor chat about a problem you can't see means switching back and forth from memory. At 768 the sheet
  covers 70 % of the screen, mostly with empty space.
- **Benchmark:** Brilliant and Khan keep hints *beside* or *under* the exercise, never over it (exemplars.md §Khan 1,
  "content rail plus one problem column").
- **Fix** (chat.css): at ≥1024, make the panel non-modal and push the page instead of covering it:
  `body:has(.chat-panel[open]) .container { max-width: calc(100vw - 400px - 2 * var(--gutter)); margin-left: 0; }`,
  panel width 400 px, no backdrop and no blur. At 640–1023 use `height: auto; max-height: 60dvh` so the sheet hugs
  its content and the figure stays visible above it. On phones keep the sheet, but open it at 60 % with the
  statement visible above (a "peek" detent).

### LAY-11 · med · Two layouts for the same answer sheet, and a list that doesn't fill its card
- **Where:** timed exam (`exam-run-1440-q5.png`): two columns of 13 + 12 text rows on a 30 px pitch, flag icons
  73 px from the cell. Diagnostic (`diag-q5-1280.png`): a 5 × 5 grid of 48 px tiles with the number above the
  letter.
- **What:** two flows that are the same task use different sheet layouts. The exam's two-column list splits
  1–13 / 14–25, so problem 14 sits beside 1, which breaks the AMC "fifths" grouping. Below it in the card,
  "Go to first blank" leaves about 40 px of slack.
- **Fix:** adopt the diagnostic's 5 × 5 tile grid in the exam `.split-rail` (one renderer). Show the flag as a corner
  mark on the tile and the flag action in the question head, which already has a Flag button. 25 tiles at 48 px with
  4 px gaps is 256 px, which fits the 340 px rail with room for the 5-wide fifths labels. Apple.md §4 asks for
  "hairlines between every 5 rows only"; the 5 × 5 grid gives that grouping for free.

### LAY-12 · med · Problem page: the answer row reflows when validation or state appears
- **Where:** /p/… at 1280, press Submit with nothing chosen. Before: `p_amc10-2025a-10-1280-top.png`. After:
  `prob-wrong-1280.png` (first run).
- **What:** the desktop grid (density.css:1105) places Submit in column 1 and the reveal buttons in column 2. The
  "Choose an answer first" line joins column 1, so column 2's two buttons wrap and jump from x 272 to x 445 and from
  one row to two (+56 px height). After a wrong answer, the whole grid is swapped out (`:has(.result-line:not(:empty))`)
  and the reveal buttons drop under a new hint line (`prob-try1-1280.png`). Three different arrangements of the same
  four buttons in one session.
- **Fix:** keep one arrangement for every state:
  ```css
  .problem-layout.is-stacked .answer-form { grid-template-columns: auto auto 1fr; grid-template-rows: auto auto; }
  .answer-form > .answer-bar { grid-area: 1 / 1; }
  .answer-form > .answer-secondary { grid-area: 1 / 2; margin-top: 0; }
  .answer-form > .field-error, .answer-form > .result-line { grid-area: 2 / 1 / 3 / -1; min-height: var(--lh-small); }
  ```
  The `min-height` reserves the message line, so nothing shifts when it fills.

### LAY-13 · med · The choices take four different shapes across templates
- **Where:** at 375, /p/… shows 3 + 2 tiles (`prob-wrong-375.png`); the exam shows full-width stacked rows
  (`exam-run-375-q1.png`); the mini shows 3 + 2 tiles (`mini-run-375-q1.png`); shuffle shows stacked rows
  (`shuffle-375-top.png`). At 1280 the mini uses tall tiles with the letter *above* the value (`mini-run-1280-q1.png`),
  the problem page uses 5-across letter-beside tiles, and the exam uses full-width rows.
- **What:** the student meets a different answer layout on each page. The 3 + 2 wrap leaves an empty sixth slot and
  splits A–E across rows.
- **Fix:** one rule in `components.css .choices`: phones (< 640) are always stacked full-width rows (52 px,
  `--row-h`), matching the exam. ≥ 640 is 5 across when every choice is short (`.choices.is-short`, set at build time
  from the choice lengths), otherwise stacked rows capped at `--measure`. Delete the mini's vertical tile variant in
  mini.css.

### LAY-14 · med · The first screen on a phone holds no problem (home) and no results (/problems)
- **Where:** `home-375-top.png`: the specimen problem card starts at y ≈ 650 of 667. `problems-375-top.png`: the
  search box, 13 chips and 4 selects fill the whole first screen; the first result is at about y 690.
- **What:** for a practice site, the product *is* the problem. Lemma's own spec puts the specimen at the phone
  statement size precisely so it reads above the fold.
- **Benchmark:** exemplars.md §Khan 5 calls Khan's sign-up panels pushing the exercise below the fold a "weak point".
  Brilliant's phone landing shows an interactive card in the first viewport.
- **Fix:** home (landing.css): below 640, cut the hero to eyebrow + H1 + one button and move the stats line and the
  second and third CTAs under the specimen. With H1 at 3 lines × 40 = 120, a lede trimmed to 2 lines (56) and one
  44 px button, the card starts at about y 330. /problems (ProblemFinder): below 640, show search plus the 4 contest
  chips, put everything else behind a "Filters (n)" pill opening a sheet (the BankFilter sheet already exists), and
  give the selects `grid-template-columns: 1fr 1fr` so their right edges align (they are now 172/158 and 139/123 px
  wide with ragged right edges at 339 and 285).

### LAY-15 · low · Home at 1024: the specimen statement squeezes into a 22-character column
- **Where:** `home-1024-top.png`. The card is 468 px wide; the statement column is 205 px ("Square ABCD has side /
  length 6. Point E is the / midpoint of…", 7 lines), and Submit, Show answer and Show solution break onto two rows.
- **Fix** (landing.css): `@media (min-width:1024px) and (max-width:1279px) { .specimen .statement.fig-first {
  display:flex; flex-direction:column; } .specimen .plate-figure { max-width: 60%; margin-inline: auto; } }`. Or put
  the hero on a 5/7 split instead of 6/6 at that band (`.hero-copy {grid-column: 1 / span 5}`, `.specimen {grid-column:
  6 / span 7}`).

### LAY-16 · low · Problem page lower band: three columns with three tops and an orphaned label
- **Where:** /p/… at 1280 and 1440, bottom. `p_amc10-2025a-10-1440-bot.png`.
- **What:** "© MAA" at y 630, "All problems · 4395" at 648 and the Previous card at 654 are misaligned. "About this
  problem" floats alone 64 px above "Topics". "· about AMC 10 #10" wraps to its own line with a leading dot.
  "How difficulty ratings work" sits 120 px below the chart with empty space between.
- **Fix:** put the band on the Tool template (LAY-09): meta `1 / span 4`, curve `5 / span 4`, pager and "more like
  this" `9 / span 4`, all `align-self:start`, with one shared `margin-top: var(--sp-7)` and the attribution line moved
  *above* the band in its own row. Give the difficulty value `white-space: nowrap` per item and drop the separator dot
  when it wraps (use `gap` on a flex row instead of a literal "·").

### LAY-17 · low · /problems/<contest>: the legend floats top-right, misaligned and wrapping
- **Where:** `problems_amc10-1280-top.png`, `problems_amc10-768-top.png`.
- **What:** the legend block starts at y 138 against the breadcrumb at 112 and the H1 at 124. The fifth item ("not on
  this site") wraps onto its own line at 1280. The "Hide solved" checkbox top-aligns to the text cap height, not
  its centre.
- **Fix:** move the legend and the toggle into one row directly above the first grid
  (`display:flex; flex-wrap:wrap; gap: var(--sp-2) var(--sp-5); align-items:center; margin: var(--sp-5) 0 var(--sp-3)`),
  with the toggle pushed right by `margin-left:auto`, and `align-items:center` on the checkbox label.

### LAY-18 · low · Results card: rows of ten leave a 190 px empty band; the exam jump grid orphans "25"
- **Where:** `exam-results-1280-top.png` (strip y 252–406; card to y 617; the right half is empty below the strip).
  `exams_amc10_2025a-1280-top.png` (the "Go to a question" grid has 8 columns, so 25 sits alone on a 4th row).
- **Fix:** `density.css:733` → `grid-template-columns: repeat(5, minmax(var(--target), 1fr)); max-width: 280px;`.
  At 52 px pitch the 5 × 5 is 260 px tall, which matches the left column. `density.css:467 .exam-nav-grid
  {grid-template-columns: repeat(5, minmax(40px, 1fr));}` (15 for AIME gives 5 × 3, also clean).

### LAY-19 · low · Exams index: irregular year columns at 1280; 15,652 px (23 screens) on a phone
- **Where:** `exams-1280-top.png`: the AMC 10 2020–2025 block puts year labels at x 320, 499, 678 and 857, and the
  2021 row breaks the rhythm with "AMC 10 / AMC 10" (Fall) chips. Row rules run full width under 2025 but stop at
  480 under 2021. `exams-375-mid.png`: the tournament chips wrap two per row, and the page is 15,652 px tall at 375
  (18,590 at 320).
- **Fix:** lay each decade as a real table: `grid-template-columns: 4rem repeat(auto-fill, minmax(5.5rem, 1fr))`,
  one year per row, and label the Fall pair "Fall A / Fall B". On phones collapse every contest except the first
  (`<details>` closed by default below 640) and shorten tournament chips to their round code ("Alg A", "Comb B",
  "Geo A", "NT B", "Team"), which fits 4 per row.

### LAY-20 · low · Problem page at 768: three right edges
- **Where:** `p_amc10-2025a-10-768-top.png`. The statement and figure end at x 641, the choices and Save at 645,
  and the sticky bar's Submit at 736.
- **Fix:** cap the sticky bar's content at the same measure: `.answer-bar > * { max-width: calc(var(--measure) +
  var(--gutter)); }`, or let the statement column run the full 704 px at 640–1023 (`.problem-main {max-width:none}`),
  since 704 px at 18 px is about 75 characters, inside the 690–800 px reading band in exemplars.md.

### LAY-21 · low · Phone answer bar truncates the feedback line
- **Where:** `prob-wrong-375.png`: "✕ Not (A). One tr…" is cut by `white-space:nowrap; overflow:hidden`
  (components.css:1196).
- **Fix:** let the result line take two lines inside the bar (`white-space: normal; display:-webkit-box;
  -webkit-line-clamp:2; line-height: var(--lh-caption); font-size: var(--fs-caption)`). Or move the long half
  ("One try left") to the line under the choices, which already exists in the desktop layout.

### LAY-22 · low · Solution reading at ≥1024: the right 5 columns sit empty for 1,400 px
- **Where:** `prob-solshown-1280-sol.png`. The figure scrolls away and the solution (which refers to it) runs alone
  in the left column.
- **Fix:** make the figure column sticky while the solution is open:
  `.problem-layout:has(.solution[open]) .problem-figure-col { position: sticky; top: calc(var(--topbar-h) + var(--sp-5)); align-self: start; }`.

### LAY-23 · low · Home 1440: "Ready for a full exam?" is centred against cards that start 75 px higher
- **Where:** `home-1440-bot.png`: heading cap at y 465, cards start at 405; card gap 12 px against the 32 px used
  everywhere else on the page.
- **Fix** (landing.css): `align-items: start` on that section's grid, and `gap: var(--col-gap)` on the card grid.

### LAY-24 · low · Settings: two-column masonry leaves a 240 px hole
- **Where:** `settings-1280-top.png`. The left Appearance card ends at y 351 and the right Local data card at
  535, so "Send your progress" starts at 591 on both sides.
- **Fix:** one column at `--col-sheet` (720 px) for settings. It's a form, and forms read top-down; or
  `grid-auto-flow: dense` with the labels moved inside the cards.

### LAY-25 · low · The spacing scale and breakpoints are leaking
- **What:** off-scale literals in layout properties: 2 px (×16), 6 px (×6), 3 px, 10 px, 18 px and 26 px
  (`density.css:335,342 margin-top: 26px`; `chat.css:13 padding: 0 18px 0 14px`; `m2.css:1532 padding-top:10px`;
  `components.css:2594 calc(var(--sp-1) + 2px)`). There are **20+ distinct width breakpoints** (359, 379, 399, 419,
  479, 559, 599, 639, 640, 720, 768, 840, 960, 1023, 1024, 1100, 1200, 1280), plus height gates at 479 and 480,
  spread over 11 files. Several layers restyle the same selector (`.answer-form` has rules in components, density and
  m2; `.mini-bar` collides, see LAY-01).
- **Fix:** see §3. Add a stylelint rule (`declaration-property-value-allowed-list` for
  margin/padding/gap/inset → `var(--sp-*)`, `0`, `1px`, `2px` only), and a `@custom-media` set compiled by Astro's
  PostCSS (`--phone`, `--tablet`, `--desktop`, `--wide`).

---

## 3. Proposed layout system

**Breakpoints (four, width-only, plus one short-screen gate)**

| Name | Query | Columns | Gutter | Col gap | Notes |
|---|---|---|---|---|---|
| phone | < 640 | 4 | 16 (8 below 360) | 16 | one column; sticky bottom action bar |
| tablet | 640–1023 | 8 | 32 | 24 | exam split from 720 (LAY-07) |
| desktop | 1024–1279 | 12 | 32 | 24 | Tool template rail appears |
| wide | ≥ 1280 | 12 | auto (1120 well) | 32 | column = 64 px, pitch 96 px |
| short | max-height 479 | n/a | n/a | n/a | the only height gate: one pane, no sticky rail |

**Spacing scale (4 px base, keep the tokens, enforce them).** `--sp-1` 4 · `--sp-2` 8 · `--sp-3` 12 · `--sp-4` 16 ·
`--sp-5` 24 · `--sp-6` 32 · `--sp-7` 48 · `--sp-8` 64 · `--sp-9` 96. Hairlines (1 px) and strokes (2 px) are the only
literals. Rhythm rules:
- inside a component: 4/8/12/16;
- between siblings in a stack (statement → choices → actions): 24 (`--sp-5`);
- between page blocks: 48 (`--sp-7`), with 64 above the footer on the landing;
- page top: 32 on phone, 48 from 1024, on *every* page (shuffle included);
- card padding: 24 at ≥640 and 16 on phones; card gaps = `--col-gap`.

**Templates (12-column spans at ≥1024)**

| Template | Pages | Spans | 2nd column x at 1280 |
|---|---|---|---|
| Doc | about/*, settings, progress, 404 | text `1/span 7`, aside `8/span 5`; single-column forms at `--col-sheet` 720 | 752 |
| Tool | /p, /shuffle, exam read and run, diagnostic, mini run | main `1/span 8`, rail `9/span 4` (rail 352 px, sticky, `top: topbar + 24`) | 848 |
| Index | /exams, /problems, /problems/<c> | rail `1/span 3`, list `4/span 9` | 368 |
| Landing | / | hero `1/span 5` + specimen `6/span 7`; card rows in `span 4` | 560 |

**Sticky chrome budget.** Never more than 112 px of sticky chrome on a phone (top bar 48 + one 56 px bar, or sheet
header 56 + bottom bar 56 during a run, with the site bar hidden). Every sticky bar is full-width, opaque or
`--paper` at 85 % with blur, has a 1 px edge, and feeds `scroll-padding`. No partial-width sticky plates. No fixed
element may sit over the top bar (`z-index`: topbar 20 > sheets 19 > FAB 18 > bars 15).

**Figures.** Phone cap `min(40svh, 18rem)`; tablet `min(45vh, 20rem)` (as now); desktop height-aware cap (as now).
A figure goes in the Tool rail whenever the statement is ≤ 6 lines; otherwise above the question at ≤ 60 % of the
column. Make it sticky while the solution is open.

**Answer grids.** Every 25-item grid (results strip, jump grid, answer sheet, problem map row) is 5 × 5 with 4 px
gaps and ≥ 44 px cells; AIME's 15 is 5 × 3. One component, one CSS block.

**Choices.** Phone: stacked 52 px rows. ≥ 640: 5 across when `.is-short`, otherwise stacked rows at `--measure`. No
3 + 2 wraps.

---

## 4. Keep

- **Zero page-level horizontal overflow** at 320–1440 in every route and every state driven. Keep the 8 px gutter
  below 360 that makes this possible at 320.
- One well token (`--well` 1120) and one container (`base.css .container`); the 12/8/4 `.grid` exists and only needs
  to be *used* everywhere.
- The opaque sticky top bar with a scroll-driven edge (chrome.css), and scroll-padding computed from bar heights.
- The desktop timed exam: a height-locked split where the question pane scrolls and **the answer list never leaves
  the screen** at 1024–1440 (`exam-run-1440-q5.png`). This is the best layout on the site.
- The exam read view's sticky rail with its own scroll (max-height = viewport − top), and the Start card at the top
  of it.
- The diagnostic's 5 × 5 answer tiles; the phone results strip's 5-column reflow.
- The height-aware desktop figure cap (`--fig-max-h`) on the problem page, which puts figure and choices on one screen
  at 1280×800.
- Identical layout in light and dark (heights match to the pixel), with plates staying light (C20).
- Footer spacing: 48 px from the last block on every page, consistent.
