# Visual critique, real library, round A: mobile and touch

Date 2026-11-19. Lens: mobile and touch (phones and tablets in both orientations, thumb reach, the bottom bar and sheets, the on-screen keyboard, tap targets, scroll and gesture conflicts, safe areas).
Build: `apps/web/dist` as delivered, served by wrangler on 127.0.0.1:5280. Driven by headless Chromium (Playwright 1.65) with `hasTouch` at 320×568, 360×740, 390×844, 740×360, 844×390, 768×1024, 1024×768 and 1180×820, mostly light, with one dark pass of the running exam. Taps use `locator.tap()` (touch events). The on-screen keyboard is simulated by shrinking the viewport to 390×508. That is close to Chrome Android's resize behaviour, not to iOS.
Screenshots: `docs/reviews/m2/shots/realA-mobile-touch/`.
Offline and the service worker are out of scope.

## 1. Verdict: 6/10

The phone basics are good. Nearly every control in the static pages measures at least 44 px. The problem page keeps Submit in a one-row sticky bar. The mock exam switches to a bottom bar with Prev, a status chip, Flag and Next below 840 px, and in landscape on phones too, as the contract says. The question-list bottom sheet uses 48 px tiles. AIME fields bring up the numeric keypad at 24 px.

The real library breaks this in several places:
- **Exam bars:** on Chromium and Android, the two exam bars let the question text show through. A minifier dropped the blur, so the bars are just 85–88 % opaque.
- **Horizontal scroll:** `/exams` and every tournament round page scroll sideways on a phone.
- **Status chip:** the bottom-bar chip clips its own text at every phone width.
- **Tablet rail:** on a touch tablet in landscape, the answer rail uses 28 px targets with 2 px gaps.
- **Shuffle filters:** the shuffler's filters open as a 1,558 px inline panel that pushes the problem off the screen.
- **Room for the answer:** on a 390×844 phone, only 10 of the 25 questions in 2023 AMC 10A show choice E without scrolling, and 3 don't show choice A. Part of the reason is that the question header repeats Prev, Flag and Next, which are already in the bottom bar.

Fixing the first four items (all CSS) would bring this to about 8.

## 2. Problems, worst first

### MOB-RA-01 · Critical · `/exams` and tournament round pages scroll sideways on phones
- **Where:** `/exams` at 390×844 (`exams-390x844.png`). `/exams/hmmt/2023-february-guts` at 390×844 and 360×740 (`exams_hmmt_2023-february-guts-390x844.png`, `-360x740.png`).
- **Measured:**
  - `/exams`: `scrollWidth` = **1622** at a 390 viewport. The cause is `ul.segmented`, with 19 pills in one 1,606 px row. "AMC 8/10/12" wrap to two lines inside their pills, making them 60 px tall next to 44 px ones.
  - HMMT Guts: `scrollWidth` = **394** at 390 and **394** at 360 (34 px of sideways pan). The "Your answer" field is 378 px wide and its right edge is cut off.
  - Cause: a display formula in one problem (`math` 202 px wide, right edge at 555) sets the min-content width of the `.inline-round` grid's implicit column, so every `.free-answer` grows to 378 px.
- **Why it matters for touch:**
  - Once a page is wider than the viewport, every vertical flick on iOS and Android can drift sideways, and a pinch can lock at the wrong zoom.
  - On `/exams` (44,333 px tall at 390, 52 screens) the student scrolls a lot, so it drifts often.
- **Benchmark:** Apple's product-page sub-nav (apple.com/iphone) keeps a single row that scrolls inside itself (`overflow-x:auto`, `scroll-snap`). The page itself never scrolls sideways. Khan Academy's course switcher folds into a select on phones.
- **Fix:**
  - `apps/web/src/pages/exams/index.astro` and its styles: `.segmented { display:flex; overflow-x:auto; scroll-snap-type:x proximity; overscroll-behavior-x:contain; scrollbar-width:none; max-width:100%; }` and `.segmented a { white-space:nowrap; scroll-snap-align:start; }`. Below 600 px, a `<select>` "Jump to contest" is simpler still.
  - `apps/web/src/styles/m2.css`: `.inline-round { grid-template-columns: minmax(0, 1fr); }`, plus `.inline-q .katex-display { overflow-x:auto; overflow-y:hidden; }` so a wide formula scrolls inside its own box.

### MOB-RA-02 · Major · The exam's timer row and bottom bar are see-through on Chromium (blur lost in the build)
- **Where:** running exam at 390×844, light and dark (`aime-390-header-scrolled-crop.png`, `amc10-390-dark-q15-bars-top.png`, `amc10-390-dark-q15-bars-bottom.png`, `amc10-390-q15.png`).
- **Measured:**
  - In Chromium, the computed `backdrop-filter` of `.split-exam > .sheet-header` and of `.split-bar` is **`none`**. The backgrounds are `paper / 0.88` and `paper / 0.85`.
  - The built CSS (`_astro/Base.*.css`) keeps only `-webkit-backdrop-filter:saturate(1.8)blur(16px)` for both rules. The minifier collapsed the source pair in `m2.css` and dropped the unprefixed property, which Chromium needs.
  - Result: the statement's serif text is clearly readable under "1:14:56 0/25 done" and under the Prev/chip/Next bar. In the Q15 shot, the figure's circles run through the bar.
  - The timer is the one number a stressed student glances at, and it now sits on top of moving text.
  - The problem page's `.answer-bar` and the top bar don't have this problem: they are opaque `var(--paper)`.
- **Benchmark:** iOS and apple.com use translucency only with a real blur (material). Where blur isn't available, they fall back to an opaque fill. Linear's sticky headers are opaque.
- **Fix:**
  - In `apps/web/src/styles/m2.css`, make `.split-exam > .sheet-header` and `.split-bar` `background: var(--paper)` by default.
  - If you want glass, add it inside `@supports (backdrop-filter: blur(1px)) { … }`, and check `dist` after the build. One way is a grep in `apps/web/scripts/check-dist.ts` that fails when `-webkit-backdrop-filter` appears without `backdrop-filter`.
  - Alternatively, pin the Lightning CSS `targets` in `apps/web/astro.config.mjs` so the unprefixed property is kept.

### MOB-RA-03 · Major · The bottom-bar chip cuts its own text at every phone width
- **Where:** running AMC exam, Q15, at 390, 360 and 320 (`amc10-390-q15.png`, `amc10-360x740-q15.png`, `amc10-320x568-q15.png`).
- **Measured:**
  - `.split-chip` `scrollWidth`/`clientWidth`: 145/121 at 390, 130/91 at 360, 132/95 at 320.
  - The chip is `display:inline-flex; justify-content:center; overflow:hidden`. Centred overflow clips both ends, and `text-overflow: ellipsis` has no effect on a flex container. So at 390 it reads "Q 15/25 · 25 blank" with the Q and the k cut, and at 360 it reads "15/25 · 25 bla".
  - The chip is the only phone view of the blank count, which is the number that decides 1.5 points per question.
  - From Q10 on (two-digit numbers), it is always clipped.
- **Benchmark:** Bluebook's phone-width navigator button ("Question 7 of 25 ⌃") keeps the question number and drops secondary text first. iOS tab bars shorten labels instead of cropping glyphs.
- **Fix:** `apps/web/src/styles/m2.css`:
  - Make the chip `display:block; text-align:center; min-width:0; overflow:hidden; text-overflow:ellipsis` (with `justify-content` removed). Put the blank count in its own span that hides below 400 px: `@container` or `@media (max-width: 399px) { .chip-blank { display:none } }`, which leaves "15/25 ▾".
  - Or make Prev and Next icon-only 44×44 buttons below 400 px (`.split-prev, .split-next { width:44px; padding:0 }`, with the text in a visually hidden span). That frees about 80 px, enough for the full "Q 15/25 · 24 blank" (145 px) at 360.
  - The markup is in `apps/web/src/islands/` (the split exam island).

### MOB-RA-04 · Major · On touch tablets in landscape, the answer rail uses 28 px targets with 2 px gaps
- **Where:** `/exams/amc12/2019b` running, 1024×768 and 1180×820, i.e. iPad landscape (`amc12-1024x768-rail-picker.png`, `amc10-1180x820-q15.png`).
- **Measured:**
  - `.rail-row` is 30 px tall.
  - The targets measure `.rail-num` 32×30, `.rail-ans` 44×28 and `.rail-flag` 28×28.
  - The vertical gap between adjacent `.rail-ans` is **2 px**.
  - The A–E picker buttons are **32×32**, and the picker covers rows 4–6 and 17–19.
  - Nothing in `m2.css` changes this under `(pointer: coarse)`. The only coarse rules are `.kbd-hints` and `.facet-option` in `components.css`.
  - The layout spec sets `--target: 44px` as the touch minimum. Its WEB-06/07 notes apply it "at 390 px" only, but the rail is the place where a tablet user enters 25 answers under time pressure.
  - With a 9 mm fingertip (about 34 CSS px on an iPad), a 28 px row with 2 px gaps means hitting the neighbouring question's answer or flag.
- **Benchmark:** Apple HIG gives 44 pt for every touch target. Bluebook on iPad uses a full-height question navigator popover with roughly 48 px cells, not a dense rail.
- **Fix:** `apps/web/src/styles/m2.css`:
  ```css
  @media (pointer: coarse) {
    .rail-row { min-height: 44px; }
    .rail-ans { height: 36px; width: 52px; }
    .rail-flag, .rail-num { min-width: 44px; height: 44px; }
    .rail-picker { grid-template-columns: repeat(5, 44px); }
    .rail-picker button { width: 44px; height: 44px; }
  }
  ```
  13 rows × 44 px = 572 px, which still fits the 516 px rail at 1180×820 if the rail scrolls, and fits at 1366×1024. On a coarse pointer below 1200×900, using the bottom bar plus the sheet (48 px tiles), as on phones, is also acceptable.

### MOB-RA-05 · Major · The shuffler's filters open inline, 1,558 px tall, with no way back to the problem
- **Where:** `/shuffle` at 390×844, Filters opened (`shuffle-390-filters.png`). Compare `/problems` (`problems-390-filters.png`).
- **Measured:**
  - Shuffle: `details.shuffle-filters` opens to **1,558 px** (1.8 screens) above the problem. There is no Close, Apply or "Show n problems" control at the end. To get back you scroll about 1,500 px or find the summary again.
  - The 21 checkboxes are 20×20 inside 52 px rows (the rows are fine as targets).
  - `/problems` does it right: a full-screen sheet with a grabber, a 44 px Close at the top, and a sticky "Clear all / Show 16816 problems" footer in thumb reach.
- **Benchmark:** Duolingo and Khan Academy mobile filters, and Apple's App Store filter sheet, are always modal sheets with a primary action at the bottom.
- **Fix:** reuse the bank's filter sheet (`apps/web/src/islands/BankFilter.tsx` and its `.filter-sheet` styles) in the shuffler island below 768 px, with the footer button reading "Shuffle 15860 problems". Keep `<details>` inline only at ≥ 1024 px.

### MOB-RA-06 · Major · The question header repeats the bottom bar, costing about 70 px of answer space on phones
- **Where:** running exam at 390×844 (`amc10-390-after-start.png`, `amc10-390-q15.png`).
- **Measured:**
  - At 390×844, the chrome above the question is 48 px (top bar) + 56 px (sticky timer row) + about 76 px (source line "2023 AMC 10A #1" plus the header row with ←, Flag and →, 44 px each).
  - Below the question is the 56 px bar.
  - Three of these controls duplicate Prev, Flag and Next in the bar, so six navigation buttons are on screen at once, and the top three are out of thumb reach (y = 256).
  - Walking all 25 questions of 2023 AMC 10A at 390×844 with the default landing scroll:
    - **choice E is fully visible on only 10/25** questions (bar top 788);
    - choice A is below the bar on Q11, Q15 and Q24 (first choice bottom at 916, 1038 and 966), so the student has to scroll before answering anything.
  - The landing scroll also drifts by 10 px per Next (scrollY 20 → 30 → … → 180, then 172). Early questions land with the exam title showing and later ones without it, and the source line ends up half under the see-through timer row (MOB-RA-02).
- **Benchmark:** Bluebook's phone-width layout has one bottom nav (Back, the "Question n of N" popover, Next) and no header arrows. iOS puts primary navigation in the bottom bar and only a title on top.
- **Fix:**
  - `apps/web/src/styles/m2.css`: `@media (max-width: 839.98px), (max-height: 479.98px) { .q-arrow, .q-flag { display:none; } }`. That is the same condition that shows `.split-bar`, so the controls stay reachable.
  - Fold the source line into the `h3` row ("Question 15 of 25 · 2023 AMC 10A #15", in `--fs-small`).
  - Make every question change land at one place: `scrollTo({ top: questionTop - topbar - sheetHeader - 8 })` on each Next and Prev instead of relative focus scrolling. This is in the split exam island in `apps/web/src/islands/`.
  - Together these reclaim about 70 px, which puts choice E on screen for roughly 15/25 questions.

### MOB-RA-07 · Major · The question sheet ignores a tap on the scrim, and its Close button is the farthest point from the thumb
- **Where:** running exam, chip tapped, at 390×844 (`amc10-390-sheet-open.png`).
- **Measured:**
  - The sheet is a `<dialog class="split-sheet">` 396 px tall at y = 448.
  - A touch tap on the dimmed area (195, 200) leaves it **open**. The only ways out are Close (78×44, top-right, y = 464) and the Escape key.
  - Choosing a tile does close it (good).
  - The bank's filter sheet has a grabber, so it looks swipeable, but the exam sheet has none, so the two sheets behave differently.
  - Also, the contract says "Answering: … straight in the list row", but on phones the sheet tiles only navigate. That is fine for speed, but worth stating.
- **Benchmark:** iOS sheets and Material bottom sheets close on scrim tap and on a downward drag.
- **Fix:** in the split exam island, add `dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); })`. The `::backdrop` click lands on the dialog element itself. Add a 36×5 px grabber at the top, matching the bank sheet. Optionally, put a second "Back to question" button full-width at the bottom of the sheet (thumb zone).

### MOB-RA-08 · Major · On AIME, the keyboard's "Next" key doesn't go to the next question
- **Where:** `/exams/aime/2024i` running, 390×844, keyboard simulated (`aime-390-q1.png`, `aime-390-q-after-enter.png`).
- **Measured:**
  - The field is well set up: `type=text inputmode=numeric pattern=[0-9]* enterkeyhint=next autocomplete=off`, 112×48, 24 px text (no iOS zoom on focus).
  - Typing "204" and pressing Enter saves the answer (the chip goes to "14 blank"), but focus stays in Q1's field and the question doesn't change.
  - The keyboard shows a **Next** key that does nothing visible, so the student must close the keyboard and reach for the bar's Next.
  - With the keyboard simulated (viewport 508), focusing the field puts it at 278–326, clear of the bar at 452. The bar re-pins above the keyboard, as layout-spec §3 intends.
- **Fix:** in the AIME answer handler of the split exam island, on Enter go to the next question and focus its field with `preventScroll` (or change `enterkeyhint` to `done` if staying is intended). Also set `html:has(.split-bar) { scroll-padding-bottom: calc(var(--actionbar-h) + env(safe-area-inset-bottom) + 16px); }` in `m2.css`. The current 16 px default lets a focused choice or field scroll under the 56 px bar. The problem page already has this rule for `.answer-bar` (`components.css:1214`).

### MOB-RA-09 · Minor · Tournament free-answer fields get autocorrect and auto-capitals
- **Where:** `/exams/hmmt/2023-february-guts` and HMMT problems in `/shuffle`, at 390.
- **Measured:** the `.free-answer input` has no `inputmode`, `enterkeyhint`, `autocapitalize`, `autocorrect` or `spellcheck` attributes. Mobile keyboards will capitalise "sqrt(2)" to "Sqrt(2)" and autocorrect "pi" or "n". Enter does nothing.
- **Fix:** in `apps/web/src/islands/FreeAnswer.tsx`, add `autocapitalize="off" autocorrect="off" spellcheck={false} enterkeyhint="done"`. On round pages, Enter should move to the next problem's field.

### MOB-RA-10 · Minor · The proof-exam bottom bar floats mid-screen
- **Where:** `/exams/imo/2023` → Start Day 1, at 390×844 (`imo-390-day1.png`).
- **Measured:** the content is short, so the sticky `.split-bar` sits in flow at y = 722, with a 66 px empty band below it. On AMC questions the bar is at y = 788, so the thumb target moves between exam types.
- **Fix:** in `m2.css`, give the split exam a minimum height of `min-height: calc(100dvh - var(--topbar-h))` with the bar `margin-top:auto` in a flex column, so the bar always rests on the bottom edge.

### MOB-RA-11 · Minor · Inline source links and "official problem set" links are short targets
- **Where:** every Tier C page ("AoPS Wiki", 59×17). HMMT round pages ("official problem set", 343×33, 32 times on one page).
- **Measured:** under the 44 px `--target`. They pass WCAG 2.5.8 because they are inline in a sentence. But on the round page they sit directly above the answer field (8 px gap), so a tap aimed at the field can open the external site.
- **Fix:** add `.attribution a { padding-block: 12px; margin-block: -12px; }` (the hit area grows, the line doesn't) to the `@media (max-width:1023px),(pointer:coarse)` block in `apps/web/src/styles/components.css:3402`. Also add `margin-bottom: var(--sp-4)` between the attribution and `.free-answer`.

### MOB-RA-12 · Polish · `env(safe-area-inset-*)` does nothing without `viewport-fit=cover`
- **Where:** `<meta name="viewport" content="width=device-width, initial-scale=1">` in `apps/web/src/layouts/Base.astro`.
- **Measured:** the bars add `env(safe-area-inset-bottom)`, but without `viewport-fit=cover` iOS reports 0. In landscape on notched iPhones, Safari letterboxes the page, and the bottom bars sit over the home indicator zone only through Safari's own inset.
- **Fix:** use either `width=device-width, initial-scale=1, viewport-fit=cover` together with `padding-inline: max(var(--gutter), env(safe-area-inset-left))` on `.split-bar`, `.answer-bar` and `.topbar`, or remove the dead `env()` terms. Test on a real iPhone, since WebKit wasn't used here.

### MOB-RA-13 · Polish · The figure is pushed off-screen after a miss, and the enlarged view starts mid-figure
- **Where:** `/p/amc10-2023a-15` at 390 (`p-amc10-2023a-15-390-after-submit.png`, `p-amc10-2023a-15-390-zoom.png`).
- **Measured:**
  - After a wrong answer, the page scrolls to y = 792. The statement and figure are fully off-screen while "Try again" is offered, so retrying a geometry problem means scrolling up 800 px.
  - Enlarge opens a full-screen dialog at about 3× (1008 px image in a 356 px plate). It starts scrolled to the horizontal centre but the vertical top, and the dialog itself also scrolls by 16 px (860 in 844), so there are two nested scrollers.
- **Fix:** in `apps/web/src/islands/AnswerBox.tsx`, after a miss, scroll so that the bottom of the figure (or the statement) is visible above the choices. On phones the choices themselves are enough; the result already sits in the bar. In `apps/web/src/components/DiagramPlate.astro`, open the zoom centred on both axes and size the dialog to `100dvh` with `overflow:hidden` so only the plate scrolls.

## 3. Proposed system for mobile and touch

- **Touch target:** `--target: 44px` applies to every interactive element under `(pointer: coarse)`, at any width, with at least 4 px between adjacent targets. Inline links in prose get extended hit areas with negative margins.
- **Phone exam layout (portrait, < 840 px):**
  - Top: the top bar (48), then a sticky opaque timer row (48–56), then the question title row with no arrows.
  - Bottom: one opaque 56 px bar (+ safe area): `[←] [15/25 · 24 blank ▾] [⚑] [→]`. ← and → are 44×44 icons below 400 px, and the chip shows the full text at ≥ 400 px.
  - Every question change lands with the title row 8 px under the timer row.
  - `scroll-padding-bottom` = bar + 16 px on every page with a bottom bar.
- **Phone landscape (height < 480):** the top bar is static (as now). Timer and bar together take at most 112 px of 390 (29 %).
- **Sheets:** one sheet component for the question list, bank filters and shuffle filters:
  - a 36×5 grabber;
  - closes on scrim tap, Escape and drag-down;
  - primary action full-width at the bottom, inside the thumb zone (bottom 40 % of the screen);
  - `max-height: 85dvh`, `overscroll-behavior: contain`.
- **Tablets (coarse, ≥ 840):** the rail rows are 44 px tall. Otherwise, use the phone bar and sheet.
- **Keyboards:** numeric answers use `inputmode=numeric`, `enterkeyhint=next`, and Enter goes to the next question. Text answers use `autocapitalize=off`, `autocorrect=off`, `spellcheck=false`, and 16 px or more font.
- **Materials:** sticky bars are opaque `var(--paper)`, or glass only under `@supports (backdrop-filter: blur(1px))`, with a dist check.
- **Overflow:** the page `scrollWidth` equals the viewport width from 320 px up. Wide math scrolls inside `.katex-display`, and chip rows scroll inside themselves.

## 4. Keep

- The problem page at 390: Submit is in a one-row sticky bar on first paint (y = 794). After a miss, "Not (A). One try left." and "Try again" sit in the bar, with Show answer kept away from it.
- The bottom-bar exam pattern below 840 px and on landscape phones (844×390 and 740×360 switch to it correctly). Its 48 px 5×5 tiles, and closing the sheet when a tile is picked.
- The AIME field setup: numeric keypad, 24 px text, no zoom on focus. The bar re-pins above the keyboard.
- The bank's full-screen filter sheet with its sticky "Show n problems" footer.
- Tap-to-enlarge on every raster figure, with a pannable plate and `touch-action: manipulation` (no double-tap zoom delay).
- 44 px nav links, breadcrumbs, disclosure summaries and footer links. The 52 px bank rows.
- No swipe gestures on the question area, so vertical scrolling never accidentally changes the question. A horizontal swipe with a 120 px or longer threshold, limited to the statement area, is a possible future addition, but not needed.
