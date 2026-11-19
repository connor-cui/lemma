# Visual re-review, round A: components

Lens: buttons, choice cards, figure tiles, the AIME field, the action bar, the exam bubble track and sheet header, the results strip and score block, dialogs, menus, inputs, checkboxes and radios, chips, and cards. Every state was checked, along with motion and feedback.
Build: `apps/web/dist` as delivered (not rebuilt). Served by wrangler on **127.0.0.1:5041**. Port 5040 was already bound on `0.0.0.0` by a Windows system service (svchost/CDPSvc, PID 9632), so wrangler could not use it.
Driven with Playwright Chromium at 390×844, 768×1024, 1280×800 and 1440×900, light and dark, at DPR 2. Extra probes ran at 320, 360, 1023 and 1024 px and with `reducedMotion: 'reduce'`.
Screenshots: `docs/reviews/visual/shots/roundA-components/` (149 files, named `<page>-<state>-<device>-<scheme>.png`).
States exercised:
- Problem page: idle, hover, press, keyboard focus, mouse select, grading in flight (API delayed 1.8 s), miss, retry open, retry selected, solved, reveal confirm, revealed.
- AIME field: idle, focus, invalid ("1234"), wrong, correct.
- Figure choices: idle, select, miss, solve.
- Exam: idle, fresh, running (11 answered), hover, press, focus, overflow menu, confirm dialog, graded.
- Bank: rail, checked checkbox, chip, phone filter sheet.
- Also settings, exams-index card hover and the zoom dialog.

Benchmarks: the computed-style measurements of apple.com/iphone, stripe.com, linear.app, brilliant.org and duolingo.com from the round-0 critique (`critic-components.md` §2) are reused as the reference. The comparisons below cite those numbers.

## 1. Verdict: 7/10 (was 4/10)

This is a different product. Every control now has a hover, a press (`scale(.98)`), a 120 ms transition (0 s under reduced motion), a pill or 12/16 px radius from a single scale, and a shadow ladder. The choice card's states are distinct and spent-looking where they should be: a hollow ring at rest, a filled ink disc when selected, a hollow orange ✕ on a wash with dimmed text when tried, and a filled blue ✓ on a wash when correct. The exam sheet is now a calm bubble track. The results strip rewards success with filled cells. Dialogs have elevation, a blurred backdrop and correct button order on phones. All eight Critical/Major items from round 0 are fixed or substantially fixed.

The score stops at 7 for three reasons:
- **New Critical:** on desktop (≥ 1024 px), a mouse click on a figure-choice tile does not select it the first time. The page scrolls under the pointer between mousedown and mouseup (CMPR-01).
- **Major:** the running-exam header overflows its card on 360–390 px phones once the count reaches two digits, and causes horizontal scroll at 360 (CMPR-02).
- **Unfinished:** the AIME field's invalid state, the identical fills of the disabled primary and the enabled secondary, a native file picker and a 0-px grab handle still look unfinished.

Fix CMPR-01 and CMPR-02 and this lens is an 8.

## 2. Round-0 items: status in the running build

| ID | Round-0 item | Status | Evidence (measured) |
|---|---|---|---|
| CMP-01 Critical | No hover, press or motion | **Fixed** | `.choice` hover: border `#e3e0d9 → #cdc9bf`, shadow `--shadow-1 → --shadow-2`, badge ring `#858a94 → #5f6572` (`p-hover-laptop-light.png`). Press: `matrix(.98,…)` on choice, bubble and `.btn`. Primary hover `#1b1d22 → #33363d`. Secondary hover adds a 1 px `#cdc9bf` inset ring. Tertiary hover underlines. `transition-duration: .12s` on `.choice`, `.btn`, bubbles and badges; `0s` under reduced motion, where the spinner becomes a static "…". |
| CMP-02 Critical | Correct, selected and link all blue | **Fixed** | Selected badge `rgb(27,29,34)` filled with a white letter and a 2 px ink ring (1 px border + 1 px inset). Correct: card `#e8f2fa`, 2 px `#0a66a3` ring, filled `#0a66a3` badge with a white ✓, and "Correct answer" in `#0a66a3`. The previously selected styling is gone (`p-solved-laptop-*.png`). The result banner is a `#e8f2fa` 12 px-radius block with "✓ **Correct.** The answer is (B)." |
| CMP-03 Major | Tried card shows selection and error at once | **Fixed** | After a miss, (C) has fill `#fcefe6`, a 1.5 px solid `#a84e0a` ring (1 px border + 0.5 px inset), a hollow badge with ✕ in `#a84e0a`, text `#4a4f59` (`--ink-2`), "Tried" in `#a84e0a` and `cursor: not-allowed`. No ink anywhere, no dash (`p-miss-laptop-light.png`, `p-miss-phone-dark.png`). |
| CMP-04 Major | Submit enabled with no selection; busy looks like disabled | **Mostly fixed** | Empty: `#efede8` fill with `#5f6572` text, switching to `#1b1d22` on select. Busy: "Checking…" plus a `::after` spinner (`animation: spin`), `cursor: progress`, width locked (144 → 144 px), `aria-busy="true"` (`p-busy-laptop-light.png`). **Open:** the empty state uses `data-empty="true"`, not the `aria-disabled="true"` that spec §3.1 and §8.5-21 require, so assistive tech announces an available "Submit". Cursor is `pointer`, not `not-allowed`. The fill is identical to the enabled Hint button (CMPR-04). |
| CMP-05 Major | Results strip shouts failure and hides success | **Fixed** | Square 67 px cells (59 px on phone), radius 8. Correct: `#e8f2fa` fill with a `#0a66a3` number and a 12 px ✓ badge. Wrong: `#fcefe6` fill with a 1.5 px `#a84e0a` ring. Blank: transparent with a 1 px dashed `#cdc9bf` border. Hover adds `--shadow-2`. Score 72 px/600 (56 px on phone) with "out of 150" at 21 px `--ink-2`. 8 px proportion bar. All on a 16 px-radius `--surface` card (`exam-graded-laptop-light.png`). |
| CMP-06 Major | Exam sheet is 150 identical boxes | **Fixed** | Track: `#efede8` pill 200×40, five 36 px borderless circles in `--ink-2`. Chosen: `--action` disc with `bubble-in` 0.9→1. Hover: `--surface` disc on the track. Focus: 2 px paper + 2 px accent ring. Rows are 44 px (52 on phone) with no dividers, a `--line` rule every fifth row, and a 3 px `--action` inset bar on the last-touched row. Nothing is filled on a fresh sheet (`exam-running-fresh-*.png`). Minor leftovers in CMPR-06. |
| CMP-07 Major | Incoherent radii and borders | **Fixed** | Measured: `.btn` 999 px, `.choice` 12, cards and dialog 16, inputs and select 8, strip cells 8, menu 8 (items 4), kbd and checkbox 4, badges and bubbles 50 %. Secondary buttons are borderless `--surface-2` pills, so they no longer read as inputs. Exceptions: the native file input (0 px) and the phone sheet grab bar (CMPR-07). |
| CMP-08 Major | Dialogs have no elevation or hierarchy | **Fixed** | `dialog[open]`: `#fff`, radius 16, `0 20px 50px rgb(16 18 24/.18), 0 2px 6px …`, first child `margin-top: 0`, backdrop `rgba(15,17,22,.45)` + `blur(4px)`, 200 ms entry. Laptop buttons are right-aligned. Phone buttons are `column-reverse` full width (310 px), so the primary sits at the thumb. The reveal confirmation is a `--surface-2` 12 px card with "Show the answer" as the primary. Polish in CMPR-10. |
| CMP-09 Major | Chips and toggles are native defaults | **Fixed** | Chip: 32 px pill, `#eceffb` fill, `#2d46b9` 14/500, padding 12/6, a 20 px circular × that tints to accent 15 % on hover, and a `::before` that brings the hit area to 44 px. Checkbox: `appearance: none`, 20 px, radius 4, 1 px `--rule`; checked is an ink fill with a rotated-border tick. Radio: ink ring with a dot. The phone filter sheet has a 16 px top radius and `--shadow-3`. The grab bar has 0 px height (CMPR-07). |
| CMP-10 Minor | Input states incomplete | **Partly fixed** | Done: AIME field is 112×48, Plex Mono 24 px, centred, radius 8, with a `--accent` border and a 3 px 25 % halo on focus. **Not done:** after typing "1234" and submitting, `aria-invalid` is `null` and the border stays the focus blue. The error "✕ Enter a whole number…" appears 76 px below the field in the action bar, beside Submit (`aime-invalid-laptop-light.png`). Graded wrong turns the field to the disabled look (`#efede8`/`#5f6572`), not a 2 px `--wrong` ring (`aime-wrong-*.png`). Range placeholders "0"/"10" still read as entered values. |
| CMP-11 Minor | Action bar and sheet header cramped and flat | **Fixed (phone bar); regression in the header** | Phone bar: 85 % paper with `backdrop-filter`, `--edge-bottom-bar`, "Choose ↓" as a tertiary button, 44 px pill. Sheet header: 56 px, translucent, 44 px circular "⋯". It now overflows on narrow phones (CMPR-02). |
| CMP-12 Minor | Pastel dark accent fills | **Fixed** | Dark primary is a `#eceae4` pill with `#15161a` text. Dark chosen bubbles are near-white discs. No filled control uses `--accent`. |
| CMP-13 Minor | Three unsystematic button tiers | **Mostly fixed** | Primary, secondary and tertiary are consistent everywhere. Tertiary is `--accent` 500 with no underline at rest. Stacked phone buttons are still not `width: 100%` (results: 192 px vs 183 px, `exam-graded-phone-dark.png`). |
| CMP-14 Polish | kbd, letter padding, variant-link, overflow menu | **Fixed** | kbd keycaps have a bottom shadow. Choice padding is 12/16 with a 32 px badge. The overflow menu is a `--surface` card with radius 8, `--shadow-2`, 44 px items, `--surface-hover` hover and the danger item below a `--line` rule. |

**None of the round-0 Critical items reproduces.**

## 3. New problems, worst first

### CMPR-01 Critical: a mouse click on a figure-choice tile does not select it on desktop
- **Where:** `/p/o-0005` at every width ≥ 1024 px (1024, 1280 and 1440 tested), light and dark. Screenshots: `fig-before-click-laptop-light.png` and `fig-after-first-click-laptop-light.png`.
- **Measured:** at 1280×800 the aside's `.answer-bar` is `position: sticky` and sits *above* the choices (bar top 264 px, tile top 280 px).
  - On mousedown, the radio takes focus. `onFocusIn` then calls `revealIfHidden()` (`apps/web/src/islands/AnswerBox.tsx` ll. 316–328), which treats any sticky bar as a *bottom* obstruction (`bottom = formBar.getBoundingClientRect().top` = 264).
  - It decides the tile is hidden and runs `scrollBy(0, 300)`. The tile moves under the pointer, so mouseup lands on a different node and the `click` is retargeted to `UL.choices`.
  - Result: `input.checked` stays `false` and Submit still says "Choose an answer first." A second click scrolls the page again (to 164) and only then selects.
  - At 1023 px (bar at the bottom) the same click works. Text choices on `/p/o-0001` are unaffected because they fit above the bar.
- **Benchmark:** no reference product moves content under a pressed control. Apple's HIG and Material both forbid layout shift between press and release.
- **Fix** (`AnswerBox.tsx`):
  - Scroll only for keyboard focus.
  - Treat a sticky bar as a bottom obstruction only when it is actually pinned to the bottom.

  ```ts
  function onFocusIn(e: FocusEvent) {
    warmSaver();
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement && t.closest('fieldset.answer-inputs') && t.matches(':focus-visible'))
      revealIfHidden(t);
  }
  // in revealIfHidden:
  const sticky = formBar && getComputedStyle(formBar).position === 'sticky'
    && getComputedStyle(formBar).bottom !== 'auto';
  ```

  Add an e2e check: at 1280×800, `page.click('li[data-choice="B"] .choice')` on `/p/o-0005` leaves `input[value=B]` checked and `scrollY` unchanged.

### CMPR-02 Major: the running-exam header overflows its card on 360–390 px phones
- **Where:** `/exams/amc10/2023a`, running. Screenshots: `exam-running-header-360-dark.png` and `exam-running-phone-dark.png`.
- **Measured:** the header is timer + count + "Submit sheet" (long label) + the 44 px "⋯".
  - At 390 the card spans x 16–374. With "0/25 done" the "⋯" sits at 330–374. With "11/25 done" (8 px wider) it moves to **338–382**, 8 px outside the card and clipped by the card edge.
  - At **360** the overflow is there from the start (`scrollWidth` 374, then 382 against a 360 viewport). The page scrolls sideways and the menu button is half off-screen.
  - At 320 the short "Submit" label switches in and everything fits. The breakpoint for the short label is too low.
- **Benchmark:** Apple's sticky "Buy" subnav and iOS toolbars collapse labels before they overflow. Nothing in the bar is ever clipped.
- **Fix** (`components.css`, `.sheet-header`):
  - Show `.btn-label-short` below 420 px instead of 340.
  - Give `.sheet-count` `min-width: 0; overflow: hidden; text-overflow: ellipsis`.
  - Set `.sheet-header { flex-wrap: nowrap; gap: var(--sp-2); }` with the primary at `flex: none`.
  - Add a 360×800 case with 11+ answers to `layout.spec.ts` (no horizontal scroll, "⋯" inside the card).

### CMPR-03 Major: the AIME field has no invalid state, and the error sits in the wrong place
- **Where:** `/p/o-0002`, all widths. Screenshots: `aime-invalid-*.png` and `aime-wrong-*.png`.
- **Measured:**
  - After "1234" and Submit, the field keeps `border-color: #2d46b9` and the accent halo, and `aria-invalid` is not set.
  - The message "✕ Enter a whole number from 0 to 999." is in the action bar at y = 348 (field bottom 272). On phones it shares the sticky bar's single row with Submit, 140 px below the field.
  - After a wrong grade, the field takes the *disabled* look (`#efede8` fill, `#5f6572` digits) instead of the spec's 2 px `--wrong` ring. A miss therefore looks like "locked", not like "this was wrong".
- **Benchmark:** Stripe Checkout fields turn their border red with a red halo and put the message directly under the field. Brilliant marks a wrong numeric entry with an orange outline and keeps the digits legible.
- **Fix:**
  - Set `aria-invalid="true"` and `aria-describedby` on the field when the client-side range check fails.
  - Style it: `.int-answer input[aria-invalid="true"] { border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-wash); }`.
  - Render the message as `.field-error` directly after the hint, inside the fieldset.
  - Graded miss: `.answer-form [data-graded="wrong"] .int-answer input { border: 2px solid var(--wrong); background: var(--surface); color: var(--ink-2); }`.

### CMPR-04 Minor: the empty Submit and the enabled Hint are the same pill
- **Where:** `/p/*` idle and retry. Screenshot: `p-idle-laptop-light.png`. Also `/settings` ("Check the code").
- **Measured:** both are `#efede8` with radius 999 and no border. Only the text differs (`#5f6572` against `#1b1d22`, 5.0:1 against 16.9:1). Side by side they read as two secondary buttons, or as two disabled ones. Submit's `cursor` is `pointer`.
- **Benchmark:** Duolingo's inactive "Check" is a flat grey *with* a dashed or no lip, and its active secondaries have a border and lip, so the two never coincide. Apple greys a disabled pill to about 40 % alpha of its *own* fill colour, which keeps its identity.
- **Fix:** keep the primary's shape cue while empty: `background: var(--surface); box-shadow: inset 0 0 0 1px var(--line-strong); color: var(--ink-3); cursor: not-allowed`. Add `aria-disabled="true"` alongside `data-empty`, so the 8.5-21 check passes and screen readers say "dimmed".

### CMPR-05 Minor: a solved-on-retry card erases the first miss
- **Where:** `/p/o-0001`, miss (C) then solve (B). Screenshot: `p-solved-laptop-dark.png`.
- **Measured:** after the correct second answer, (C) goes back to the rest look (white, no mark). The student's own history ("I tried C") disappears, while the reveal path keeps "Your answer".
- **Fix:** keep `li.is-tried` after resolution with the spent look minus `cursor: not-allowed`, and the mark "Tried".

### CMPR-06 Minor: the blank control reads as punctuation
- **Where:** exam sheet, all widths. Screenshot: `exam-running-laptop-light.png`, `exam-row-blank-hover-laptop-light.png`.
- **Measured:** the "–" blank control sits *between* the row number and the track (x 136–172 against track 176). Its colour is `#5f6572` when blank and `#4a4f59` when a letter is chosen, a 1.15:1 change that is invisible. So "1 – A B C D E" reads as "1 –" punctuation. Spec §3.7 puts the control *after* the track and makes it act as "clear" when a letter is chosen. Its 36 px hover disc (`#f2f0eb` on white, 1.07:1) is also barely visible.
- **Fix:** move `.tile-blank` after `.track` in `AnswerInput.tsx`. Hide it with `visibility: hidden` until a letter is chosen. Then show it as a 28 px circular "×"/"–" in `--ink-2` with `--surface-2` on hover and `aria-label="Clear problem n"`.

### CMPR-07 Minor: three controls are still default or broken
- `/settings`: `input[type=file]` is the native grey "Choose File" in Arial, radius 0 (`settings-file-laptop-light.png`). Fix: `input[type=file]::file-selector-button { /* .btn secondary tokens */ font: inherit; border: 0; border-radius: var(--radius-pill); background: var(--surface-2); padding: 0 20px; height: 44px; margin-right: var(--sp-3); }`.
- The phone filter sheet's `.facet-sheet-grab` measures **36×0 px**: the grab bar is invisible (`bank-sheet-phone-light.png`). Fix: add `height: 4px; display: block`.
- The sort `select` keeps `appearance: auto` (a native arrow and Windows focus). Fix: `appearance: none` with a CSS-drawn chevron (two-border `::after` on the label; no image, so CSP-safe).

### CMPR-08 Minor: the difficulty meter reads as missing-glyph boxes
- **Where:** bank rows and "About this problem" (`bank-difficulty-badge-zoom-light.png`).
- **Measured:** five 6×12 px segments with 2 px gaps. For "rough" ratings, the empty segments get a dotted 1 px outline and the filled one a 35 % tint. At 1× this renders as "▯⬚⬚⬚⬚" next to the number, which looks like tofu.
- **Fix:** a single 32×6 px pill track (`--surface-2`) with a filled portion of `width: calc(var(--d) * 10%)` set by class (`.d-10` … `.d-100`, so no inline style), in the ramp colour. Rough ratings get a 1.5 px stroke in the step colour, per spec §2.3.5.

### CMPR-09 Polish: the results strip still makes misses louder than corrects, especially in dark
- **Measured:** wrong cells carry fill + a 1.5 px ring; correct cells carry fill only. In dark, the correct wash `#142431` on the `#1d1f24` card is 1.1:1, so correct cells sit *recessed* while wrong cells glow with an `#f0a35e` ring (`exam-graded-phone-dark.png`).
- **Fix:** give correct cells a 1 px `color-mix(in srgb, var(--correct) 45%, transparent)` inset ring, and soften the wrong ring to 1 px. The two then carry equal weight and the glyph decides.

### CMPR-10 Polish
- Dialog button order on desktop is [primary][secondary], both right-aligned. Apple and Windows platform convention (and Stripe) put the confirming action **rightmost**. Use `flex-direction: row-reverse` at ≥ 640 to match the phone's thumb order.
- In the dialog, the dark secondary `#26292f` on the `#1d1f24` surface is 1.15:1, so "Keep working" has almost no shape. Use `--surface-hover` with a 1 px `--line-strong` inset ring inside dialogs.
- Stacked phone result buttons are not full width (CMP-13 leftover): set `.results .btn-row > .btn { width: 100% }` below 640.
- The "Try again" pill sits 4 px under the result banner on desktop (banner bottom 618, button top 622). Use `--sp-3`.
- Choice cards in one list have unequal heights (58 px against 70 px for the KaTeX fraction). Set `min-height: 64px` so the list reads as one set.

## 4. Proposed system: deltas only

The visual-spec §3 system is right and is now mostly built. Keep it as is, with these specific changes:

| Component | Change |
|---|---|
| Choice focus/scroll | Scroll-into-view only on `:focus-visible`. Never scroll on pointer focus. A sticky bar is a bottom obstruction only if `bottom ≠ auto`. |
| Primary, empty | `--surface` fill, 1 px `--line-strong` inset ring, `--ink-3` text, `cursor: not-allowed`, plus `aria-disabled="true"`. Distinct from the secondary (`--surface-2`, no ring). |
| AIME field | Invalid: `--danger` border + 3 px `--danger-wash` halo + message under the field. Graded wrong: 2 px `--wrong`, `--surface` fill, `--ink-2` digits. Graded correct: 2 px `--correct` (already done). |
| Sheet header | Short label below 420 px. Count truncates. The "⋯" never leaves the card. |
| Blank control | After the track. Hidden until a letter is chosen, then a 28 px clear button. |
| Strip | Correct cell gets a 1 px 45 % `--correct` inset ring. Wrong ring is 1 px. |
| Dialog buttons | `row-reverse` at ≥ 640. Secondary inside a dialog uses `--surface-hover` + 1 px `--line-strong` ring. |
| File input, select | `::file-selector-button` as a secondary pill. `select { appearance: none }` with a CSS chevron. |
| Grab bar | 36×4 px, `--line-strong`, pill. |
| Difficulty meter | 32×6 px pill with a class-driven fill fraction. No dotted segments. |

All of these changes are stylesheet CSS or a change to an existing handler. None adds an inline style or runtime style, the JS growth is a few bytes, and C20 plates are unaffected.

## 5. Keep

- The whole choice-card state table as built: the hollow → filled-ink → hollow-✕-on-wash → filled-✓-on-wash progression, with words. It separates the states without colour and is the best part of the redesign.
- The bubble track with nothing filled on a fresh sheet, the `bubble-in` scale, the five-row banding and the last-touched inset bar.
- The pill/12/16 radius scale, the three-level shadow ladder, and 120 ms with `--ease` everywhere with a correct reduced-motion fallback (0 s, static "…").
- The busy Submit: a fixed width, "Checking…", a spinner and `aria-busy`.
- Dialog elevation and backdrop. The phone `column-reverse` full-width buttons with the primary nearest the thumb.
- The near-white dark-mode primary and chosen bubbles.
- Filter chips with a 44 px hit area through `::before`, and the custom checkbox and radio.
- The translucent phone action bar, and "Choose ↓" as a tertiary button.
- 44 px targets throughout, the accent focus ring drawn outside cards and bubbles, and no focus ring on mouse selection (verified: mouse-selected card shadow has no accent ring).
