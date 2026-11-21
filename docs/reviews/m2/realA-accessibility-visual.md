# Visual critique: accessibility (visual), real library, round A

Lens: low vision at 200% and 400% zoom, forced colours, colour-blind simulation of every state, focus visibility, reduced motion, text spacing.
Build: `apps/web/dist` as is, served by wrangler on 127.0.0.1:5290. Headless Chromium 1255 through Playwright 1.65.1, one browser at a time.
Screenshots: `docs/reviews/m2/shots/realA-accessibility-visual/` (140 files; names are given below).

How I measured:
- **Zoom.** 400% = a 320×256 CSS-px viewport (WCAG 1.4.10 reference for a 1280×1024 screen). 200% = 640×400. I checked 13 page states for `scrollWidth − innerWidth`, for elements that cross the viewport edge outside a scroll container, and for sticky/fixed height as a share of the viewport, both at the top of the page and after scrolling.
- **Focus.** I pressed Tab 45 times on 6 pages at 1280×800 (light and dark), 390×844 and 320×256. At each stop I recorded the outline or box-shadow, the ring-to-background ratio, and whether a fixed or sticky layer covered the element's centre or corners (`elementFromPoint`).
- **Forced colours.** `forcedColors: 'active'` in light and dark, applied to the problem states (selected, after one miss, revealed, solved), the exam (running, confirm, graded), the IMO proof sheet, `/problems` and the landing page.
- **Colour-vision deficiency.** Machado 2009 full-severity matrices (protan, deutan, tritan) and achromatopsia, applied as an `feColorMatrix` filter in linear RGB on `<html>`. Filenames are `cvd-<state>-<type>.png`.
- **Text spacing.** The WCAG 1.4.12 bookmarklet values (line-height 1.5, letter-spacing .12em, word-spacing .16em, paragraph spacing 2em) at 1280 and 390, followed by a scan for newly clipped boxes.
- **Reduced motion.** With `reducedMotion: 'reduce'` I scanned every element for a computed `transition-duration` or `animation-duration` above 20 ms, on 7 pages.

## 1. Verdict: 6/10

The foundations are better than most study sites. Every one of the roughly 500 focus stops I recorded has a solid 2 px ring at a 2 px offset, at 7.17:1 (light) or 7.45:1 (dark) against the paper. Reduced motion leaves zero transitions or animations on all 7 pages. Text spacing clips nothing except one chip. Answer states hold up under all four CVD simulations because each one has a glyph and a word (✓ "Correct answer", ✕ "Tried", hollow vs filled badge). The real library breaks two things a low-vision student meets at once:
- `/exams` scrolls sideways by 1,232–1,294 px on every phone width and at 400% zoom.
- On desktop, at 100–125% zoom, a problem page squeezes the statement into a 131 px column the moment it is answered or revealed.

Forced colours also hide keyboard focus on the answer choices: every card wears the same CanvasText ring. Two sticky bars eat 44% of the screen at 400% in the exam. Fixing the top three items in the table below would lift this lens to about 8.

| ID | Severity | One line |
|---|---|---|
| A11Y-01 | Critical | `/exams` overflows horizontally by 1,232–1,294 px at 320/360/390 px (WCAG 1.4.10) |
| A11Y-02 | Critical | Answered or revealed problem pages collapse the statement to 131 px at ≥1024 px (cross-lens; components found it too) |
| A11Y-03 | Major | Forced colours: every choice card shows the same 2 px CanvasText outline, so focus and selection can't be told apart (2.4.7) |
| A11Y-04 | Major | Exam at 400%: two sticky bars cover 112 of 256 px (44%), and the question stem starts below the fold |
| A11Y-05 | Major | Split-bar status chip truncates "Q 1/25 · 25 blank" at 390 (121/140 px) and 320 (95/127 px); the blank count is lost |
| A11Y-06 | Minor | Sticky bars are 85% translucent with no blur, so body text ghosts through behind the timer and the nav |
| A11Y-07 | Minor | Forced colours: the score bar vanishes, unselected letter badges lose their circle, and "Reveal all answers" renders as plain text |
| A11Y-08 | Minor | Phone contest chips wrap "AMC / 8" onto two lines inside a pill |
| A11Y-09 | Minor | Figure alt text is generic ("Figure 1 for problem 4") on all raster AoPS diagrams |
| A11Y-10 | Polish | The focus ring on the programmatically focused "Question 3 of 25" heading looks like a text field |
| A11Y-11 | Polish | The zoom dialog at 400% opens at 3.5×, which shows a 1008 px image through a 288 px window; there is no "fit" step |

## 2. Problems, worst first

### A11Y-01: Critical. `/exams` scrolls sideways on every phone and at 400% zoom

- **Where:** `/exams` at 320×256 (= 400% zoom), 360×740 and 390×844, light and dark. Shots: `400z-exams-segmented.png`, `390-exams-segmented.png`, `spacing-390-exams.png`.
- **Measured:** `document.scrollWidth − innerWidth` = **1,294 px at 320, 1,262 px at 360, 1,232 px at 390** (0 at 640 and 768). The cause is `nav.segmented-phone > ul.segmented`, which is `display: inline-flex; flex-wrap: nowrap` with 19 contest chips totalling 1,606 px, inside a parent with `overflow-x: visible`. The whole document gets wider, so every exam card, heading and paragraph on the page can be panned off to the left (the 390 shot shows the page already shifted by `scrollIntoView`). Inside the 44 px pills, "AMC 8", "AMC 10" and "AMC 12" wrap onto two lines (A11Y-08). This fails WCAG 1.4.10 Reflow on the single most important index page. On iOS Safari the page can also shrink-to-fit, which makes every line of text about 25% of its intended size.
- **Benchmark:** apple.com's product sub-nav (for example the iPhone family row) is a horizontally scrolling strip with its own `overflow-x: auto` and edge fades, so the page body never widens. GOV.UK's "service navigation" wraps its items instead. Both keep `document.scrollWidth == innerWidth` at 320.
- **Fix** (`apps/web/src/styles/landing.css`, after the RA-BRAND-08 block at about line 499), with wrapping as the preferred option:
  ```css
  .segmented-phone .segmented { display: flex; flex-wrap: wrap; row-gap: var(--sp-2); }
  .segmented-phone .segmented a { white-space: nowrap; }
  ```
  If 19 chips wrapping to 5–6 rows is too tall, use a scroller instead: `.segmented-phone { overflow-x: auto; scrollbar-width: thin; scroll-padding-inline: var(--sp-4); }`, keep `nowrap` on the `a`, and add `mask-image` fades only as static CSS. Add an e2e assertion to `e2e/static-scan.spec.ts` or `e2e/a11y.spec.ts`: `scrollWidth <= innerWidth` for `/exams` at 320.

### A11Y-02: Critical (cross-lens). Answering a problem collapses its statement to 131 px

- **Where:** `/p/amc12-2023a-9`, `/p/amc12-2023a-10` and every Tier C page, at 1280×800, 1280×900 and 1440×900, after a final miss (revealed) or a correct answer (solved). Shots: `layout-reveal-1280x800.png`, `state-solved.png`, `cvd-revealed-*.png`. The cvd-revealed shots show only the result line because the choices had collapsed off-screen.
- **Measured:** the statement goes from 622 px to **131 px** (about 12 characters a line at 19 px serif) and the choice fieldset from 622 px to **267 px**. The figure shrinks from 288 to 113 px. The grid becomes `131px 0 0 0 0 0 0 27.8px ×5`, and after the reveal the choices sit 454 px above the viewport. For a low-vision user at 110–125% zoom (still ≥1024 CSS px on most laptops) the statement turns into a one-word-per-line column. The components critic found the same cause (`realA-components.md` §1); I'm confirming it independently because it is the most damaging zoom-adjacent defect.
- **Cause:** `.problem-layout.is-stacked` (`apps/web/src/styles/m2.css` about line 966) sets a 1-column template. The M1 rules `.problem-layout:has(.is-resolved) …` in `apps/web/src/styles/components.css` (lines 1320–1410) still place children at `grid-column: 1 / span 7` and `8 / span 5`, which creates 11 implicit tracks.
- **Fix:** in `components.css`, change each `.problem-layout:has(.is-resolved)` and `.problem-layout:has(.choices-figures)` selector in that range to `.problem-layout:not(.is-stacked):has(…)`. Add a regression check to `e2e/plate.spec.ts`: after a reveal at 1280×800, `.statement` width ≥ 560 px.

### A11Y-03: Major. In forced colours, keyboard focus on a choice is invisible

- **Where:** `/p/amc12-2023a-10`, 1280×800, `forced-colors: active`, keyboard focus on choice A (Tab, then ↓↑). Shot: `forced-light-choice-focus.png`. Also `forced-light-miss1-selected.png` and `forced-dark-exam-running.png`.
- **Measured:** the computed style of the focused, checked card A and of the unfocused card B is identical: `outline: solid 2px rgb(0,0,0); border: solid 1px rgb(0,0,0); box-shadow: none`. The rest-state rule `.choice { outline: 2px solid transparent }` (components.css line 602) is repainted as CanvasText by forced colours, so **every** card wears a double ring all the time. The normal focus ring is a `box-shadow`, which forced colours removes. Nothing marks focus, and the selection shows only in the 26 px letter badge (Highlight fill). The selected rule `outline: 3px solid Highlight` (line 3456) loses to the focus rule's `outline-color: transparent` when the card is focused. That fails 2.4.7 Focus Visible for Windows High Contrast users on the core interaction, in both problems and exams.
- **Benchmark:** the GOV.UK Design System puts `outline: 3px solid transparent` **only on `:focus`**, never at rest. The ring therefore appears in forced colours exactly when focus arrives, and the rest state draws from `border` alone.
- **Fix** (`components.css`):
  ```css
  .choice { outline: none; }                                   /* line 602: drop the rest-state transparent outline */
  .choice:has(input:focus-visible) { outline: 2px solid transparent; outline-offset: 2px; }  /* only while focused */
  @media (forced-colors: active) {
    .choice { border: 1px solid CanvasText; }
    .choice:has(input:checked), .choice.is-selected { border: 3px solid Highlight; outline: none; }
    .choice:has(input:focus-visible) { outline: 3px solid CanvasText; outline-offset: 3px; }
    .choice-letter { border: 1px solid CanvasText; }           /* A11Y-07: keep the badge circle */
  }
  ```
  Border carries state and outline carries focus, so the two never compete. Do the same for `.tile` and `.rail-ans` (rail-ans already looks correct in `forced-dark-exam-running.png`).

### A11Y-04: Major. At 400% zoom the exam leaves 56% of the screen for the question

- **Where:** `/exams/amc10/2023a` after Start, 320×256. Shots: `400z-exam-running.png`, `400z-exam-running-scrolled.png`. At 200%: `200z-exam-running.png`.
- **Measured:** sticky `.sheet-header` (56 px: timer, Submit, ⋯) plus sticky `.split-bar` (56 px: Prev, chip, flag, Next) = **112 of 256 px (44%)**. That leaves 144 px of content, which fits about 1.5 answer cards at 400%. Right after Start the stem is not on screen at all: the first view is the title, the timer row and "Question 1 of" half-hidden under the bottom bar. At 200% (640×400) the two bars take 112/400 = 28%, which is acceptable. No focused control was fully hidden at any size (0 obscured stops), so this is not a hard 2.4.11 failure, but at 400% it makes the exam close to unusable.
- **Benchmark:** Apple's sticky "product bar" drops away when the viewport is short. Bluebook (College Board) keeps a single bottom toolbar, and the timer in its header can be hidden by the student.
- **Fix** (`apps/web/src/styles/m2.css`, split-exam section):
  ```css
  @media (max-height: 480px) {
    main:has([data-testid="split-exam"]) .sheet-header { position: static; }
    .split-bar { padding-block: var(--sp-1); }   /* 56 → 48 px; targets stay 44 px */
  }
  ```
  Then move focus to the question heading after Start (`scrollIntoView({block:'start'})`), so the first screen shows the stem rather than the exam title.

### A11Y-05: Major. The split-bar chip truncates the blank count

- **Where:** exam running, `.split-bar .split-chip`, at 390×844 DPR 1 and 320×256. Shots: `400z-exam-running.png` (reads "1/25 · 25 blar"), `spacing-390-exam-running.png`.
- **Measured:** `clientWidth/scrollWidth` = **121/140 at 390** and **95/127 at 320**, with `overflow: hidden; text-overflow: ellipsis`. Under 1.4.12 text spacing at 390 it is 103/151. The cut text is the number a stressed student checks ("25 blank"). It holds at 390 only with DPR 2 font hinting, so it is fragile.
- **Fix** (`m2.css`, `.split-chip`): let the chip shrink its content instead of clipping it. Render "1/25 · 25 blank" as two spans and hide the second below 400 px: `.split-chip-blank { display: none }` in `@media (max-width: 399px)`, with the full string kept in `aria-label`. Alternatively, wrap with `white-space: normal; line-height: 1.1; font-size: var(--fs-small)` so it can take two lines inside the 44 px height. Don't use `text-overflow` on status text.

### A11Y-06: Minor. Translucent sticky bars show the text beneath

- **Where:** `.split-bar`, `.sheet-header` and `.topbar` at any size while scrolled. Shots: `focus-390-dark-bar_Next__.png` ("YOUR ANSWER" shows behind "1:14:59"), `focus-390-exam-splitbar-next.png` ("E 27" behind the bar), `400z-exam-running-scrolled.png` ("© MAA · from the AoPS Wiki" behind Prev/Next).
- **Measured:** the background is `color(srgb .965 .961 .949 / 0.85)` with `backdrop-filter: none`. That is 15% bleed-through of ink text, which drops the timer's effective contrast and adds visual noise for low-vision users. `prefers-contrast: more` correctly turns all three solid (`rgb(246,245,242)`), but few users set it.
- **Fix** (`m2.css` and `chrome.css`): either make the bars solid `var(--paper)` by default, or add `backdrop-filter: blur(12px) saturate(1.2)` (static CSS, so CSP-safe). Apple's global nav pairs about 80% translucency with a 20 px blur, so nothing underneath stays legible.

### A11Y-07: Minor. Forced-colours gaps in the results and choices

- **Where:** `forced-dark-exam-graded.png`, `forced-light-miss1-selected.png`.
- **Measured:**
  - The score bar under "Answered 2, correct 0, blank 23" disappears completely, because a background fill is dropped in forced colours.
  - Unselected choice letter badges lose their circle (A11Y-03 fix covers this).
  - "Reveal all answers" and "Show all 25 rows" render in CanvasText rather than LinkText or ButtonText. They look like plain text, while every other link is yellow.
  - On the pacing chart the axis and dots survive.
- **Fix** (`components.css` forced-colours block at line 3455):
  - Score bar: `.score-bar { border: 1px solid CanvasText } .score-bar > span { forced-color-adjust: none; background: CanvasText }`.
  - Link-styled buttons: `.link-btn, .btn-tertiary { color: LinkText }`.

### A11Y-08: Minor. Contest chips wrap their own label

- See A11Y-01. "AMC 8", "AMC 10" and "AMC 12" break into two lines inside 44 px pills at 320–390. Fix: `white-space: nowrap` on `.segmented-phone .segmented a`.

### A11Y-09: Minor. Diagram alt text says nothing about the diagram

- **Where:** every raster AoPS figure I checked: `aime-1983-4`, `amc12-2023a-9`, `amc10-2023a` #11/#15/#20/#22/#24. The alt is "Figure 1 for problem N", and the caption under the zoomed image repeats it (`400z-dark-aime-1983-4-zoom.png`).
- **Why it's in this lens:** low-vision users who magnify the figure and still can't resolve thin 1 px AoPS strokes have no text fallback. The "description" row in visual-spec §C20 is not filled for imported problems.
- **Fix:** in `tools/import/src/content.ts`, carry the AoPS `[asy]` source or a short generated description into `diagrams[].alt`. Until then, phrase the generic alt as "Diagram for problem N (no text description yet)" so the gap is honest.

### A11Y-10: Polish. The heading focus ring looks like an input

- **Where:** exam running after ←/→. "Question 3 of 25" gets a 2 px accent rectangle (`state-exam-running.png`, `forced-dark-exam-running.png`).
- **Fix** (`m2.css`): `.q-head h2[tabindex="-1"]:focus-visible { outline: none; box-shadow: inset 4px 0 0 var(--accent); }`. That draws a left bar matching the rail's current-row bar, so the heading reads as "you are here" rather than a field. Keep the outline under forced colours.

### A11Y-11: Polish. The zoom view has no "fit" step

- **Where:** "Enlarge figure" at 320×256: the dialog shows 1008×954 px of a 504 px source through a 288 px window, at a fixed 3.5× (`400z-dark-aime-1983-4-zoom.png`). The Close button is reachable (y 8–52) and focus lands on it, which is good.
- **Fix** (`apps/web/src/components/DiagramPlate.astro` plus its script): at `max-width: 480px`, open at fit-to-width (`data-natural` → 100%), then offer 2× and 3.5× buttons.

### Out-of-lens note

- `/exams/imo/2023` at 1280 shows an empty left column (8 of 12 columns blank, `1280-dark-imo-2023.png`). Proof exams don't list their problems before Start, unlike AMC start pages. That's for the layout and exam-flow critics.

## 3. What passed (measured)

| Check | Result |
|---|---|
| Reflow at 400% (320×256), 12 of 13 states | 0 px horizontal overflow. Only `/exams` fails. The AIME start page puts one wide display equation (`.math-display`, 304/429 px) in its own scroller, which 1.4.10 allows |
| Reflow at 200% (640×400), 13 states | 0 px overflow everywhere |
| Focus ring, light and dark, 1280/390/320 | 100% of stops show a solid 2 px outline at 2 px offset, or the 2+2 px box-shadow ring. Ring contrast 6.01–7.81:1. 0 stops hidden under a sticky layer |
| Reduced motion | 0 elements with transition or animation > 20 ms on 7 pages. `scroll-behavior: auto` |
| Text spacing (1.4.12), 1280 and 390 | 0 new clipped boxes, except A11Y-05 |
| CVD: protan, deutan, tritan, achromatopsia | Selected (ink badge), tried (hollow ✕ + "Tried"), correct (filled ✓ + "Correct answer" + ring), graded tiles (✕ / – / ✓ + border style) all stay distinct by shape and word. Blue vs. orange stays separable under deutan and protan (`cvd-solved-deut.png`) |
| `prefers-contrast: more` | Sticky bars become opaque |
| Forced colours, exam rail and graded strip | Answered = Highlight pill, blank = dashed, flagged = filled vs. outline flag, wrong = 3 px dashed, current row = boxed |
| Smallest text | 12 px (overlines, the bank's "Contest" label); footer legal 13 px |
| Rail blank-bubble dashed border | 3.5:1 light, 3.9:1 dark (non-text ≥ 3:1) |

## 4. Proposed system for this lens

1. **Reflow contract.** Nothing may set `nowrap` on a list wider than 320 px unless it has its own `overflow-x: auto`. Add a Playwright gate over every route family at 320×256: `scrollWidth <= innerWidth`, plus `.statement` width ≥ min(560, viewport − 32) after answer, reveal and solve.
2. **Sticky budget.** The total of sticky and fixed chrome must stay ≤ 25% of viewport height. Under `(max-height: 480px)`, only one bar may be sticky (the bottom split-bar), and it is 48 px.
3. **Focus channels.** Outline is focus only, at `:focus-visible`: 2 px `--accent` (`#2d46b9` light, 7.17:1; `#8fa2f5` dark, 7.45:1), offset 2 px. Border and fill are state. No rest-state transparent outlines. In forced colours: focus = 3 px CanvasText outline at offset 3 px; selected = 3 px Highlight border; correct = 3 px solid CanvasText border; tried or wrong = 3 px dashed CanvasText border; blank = 1 px dotted.
4. **Status text never truncates.** Status chips (count, blank, timer) wrap or drop a secondary span at narrow widths. They never use `text-overflow`.
5. **Opaque chrome over text.** Sticky bars are `--paper` at 100%, or 85% with ≥ 12 px backdrop blur. They are never translucent without blur.
6. **Forced-colours coverage.** Every element that carries meaning through a background fill (score bar, dmeter, selected chip, filled flag) needs a matching rule in a forced-colours block, using `forced-color-adjust: none` + CanvasText or Highlight, or a border.
7. **Figure fallback.** Every diagram has an alt that describes it, or says plainly that no description exists yet. The zoom view opens at fit-to-width on phones.

## 5. Keep

- The 2+2 px focus ring and its contrast (7.17 / 7.45:1), and the `html[data-kbd]` fallback.
- Redundant encoding of every answer state (glyph + word + ring style). It is the reason CVD simulation passes cleanly.
- Blue for correct and orange for wrong (the right pair under Machado deutan and protan).
- The forced-colours treatment of the exam rail and the graded strip (Highlight pills, dashed vs. solid vs. dotted).
- `prefers-reduced-motion` handling (zero residual motion) and the `prefers-contrast: more` opaque bars.
- One DOM order at every width. Reflow is clean on 12 of 13 page types at 400%, including the 16,811-row bank and long AHSME lists.
- Light diagram plates in dark mode (C20) and the zoom dialog's focus landing on Close.
