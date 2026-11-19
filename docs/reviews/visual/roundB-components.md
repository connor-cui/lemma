# Visual re-review, round B (final): components

Lens: buttons, choice cards, figure tiles, the AIME field, the action bar, the exam bubble track, sheet header and clear control, the results strip and score block, dialogs, menus, inputs (text, number, textarea, file, select), checkboxes and radios, the segmented theme choice, chips, sheets and cards. Every state was checked, along with motion and feedback.

Build: `apps/web/dist` as delivered (not rebuilt). Served by wrangler on **127.0.0.1:5140**. The server and every browser were closed afterwards; ports 4321/4322 and the user's processes were not touched.

How it was driven: Playwright Chromium at DPR 2, at 390×844, 768×1024, 1280×800 and 1440×900, light and dark. Extra probes ran at 320, 360, 375, 414, 1023 and 1024 px. Input came from real `mouse.down/up` at tile coordinates (no auto-scroll), touch emulation (`hasTouch`, `isMobile`, `tap()`) and the keyboard (Tab, arrows, letter keys, Escape).

Screenshots: `docs/reviews/visual/shots/roundB-components/` (261 files, `<page>-<state>-<device>-<scheme>.png`).

Benchmarks: the computed-style measurements of apple.com, stripe.com (Checkout fields), linear.app, brilliant.org and duolingo.com recorded in round 0 (`critic-components.md` §2) are reused. They are cited below as principles, not re-scraped.

## 1. Verdict: 7.5/10 (round 0: 4, round A: 7)

Every round-A Critical and Major is fixed in the running site.
- **CMPR-01:** one mouse press selects every figure tile at 1023, 1024, 1280 and 1440 px, from three scroll positions, in both themes, and the page never moves. Taps on phones work the same way.
- **CMPR-02:** the running-exam header stays inside its card from 320 to 414 px, at 11 and 25 answers.
- **CMPR-03:** the AIME field has real invalid, wrong and correct states.

The system now reads as one family. It has pill buttons with a press scale, a single radius scale, a three-step shadow ladder, a clear state ladder on the choice cards, a calm bubble track, a rewarding results strip, elevated dialogs, and a styled file picker, select and segmented control.

Two new defects stop it at 8. Both are one- or two-line fixes:
- **CMPB-01:** a stray red **✕** sits under the empty AIME field on every AIME problem, before the student has done anything.
- **CMPB-02:** on desktop, the empty Submit jumps 173 px sideways under the pointer when its prompt appears. This is the same class of bug as CMPR-01.

Fix those two and this lens is a solid 8. The Minor list below is what separates 8 from 9.

## 2. Round-A items: status in the running build

| ID | Round-A item | Status | Evidence (measured in the running site) |
|---|---|---|---|
| CMPR-01 Critical | Figure tile needs two clicks on desktop | **Fixed** | Real `mouse.down`/`up` on all five tiles of `/p/o-0005`, from `scrollY` 0, 200 and 400, at 1023, 1024, 1280 and 1440 px, light and dark: 54/54 visible presses checked the radio, and `scrollY` never changed. Touch at 390 px: 5/5 taps, no scroll. The keyboard path still reveals the tile (`fig-keyboard-focus-D-1280-light.png`). |
| CMPR-02 Major | Running-exam header overflows at 360/390 | **Fixed** | Timed run with 11 and then 25 answers. At 320, 360, 375, 390 and 414 px, `scrollWidth == clientWidth`. "⋯" right edge vs card right edge: 311/312, 327/344, 342/359, 357/374, 381/398. The short "Submit" label applies below 420 px. Header 56 px (`exam-header-11-360-dark.png`, `exam-header-25-sticky-360-light.png`). |
| CMPR-03 Major | AIME field has no invalid state | **Fixed, with a regression (CMPB-01)** | "1234" then Submit gives `aria-invalid="true"` and `aria-describedby="…-hint …-err"`, a 1 px `#b42318` border with a 3 px `#fdecea` halo, and "✕ Enter a whole number from 0 to 999." 8 px under the field. Typing clears it. Empty Submit gives "Enter your answer first." in the same place. A graded miss is a 2 px `#a84e0a` ring on a white field with `#4a4f59` digits. Correct is a 2 px `#0a66a3` ring (`aime-invalid-*.png`, `aime-wrong-*.png`, `aime-correct-*.png`). |
| CMPR-04 Minor | Empty Submit looks like Hint | **Fixed (look)** | Empty Submit: `#fff` with a 1 px `#cdc9bf` inset ring, `#5f6572` text, `not-allowed`. Hint: `#efede8`, `#1b1d22`. Dark: `#1d1f24` with a `#3b3e46` ring, against `#26292f`. They no longer coincide. `aria-disabled` is still absent, by decision (fixes-A). |
| CMPR-05 Minor | Solved-on-retry erases the miss | **Fixed** | After A ✕ then B ✓, (A) keeps the "Tried" wash and ✕ (`p-solved-laptop-dark.png`, `fig-solved-1280-dark.png`). |
| CMPR-06 Minor | Blank control reads as punctuation | **Fixed (see CMPB-03)** | The control is drawn after the track and is invisible until a letter is chosen. It is then a 36 px "×" (span `--ink-2` 600) with a `--surface-2` hover disc. Clicking it clears the row: "12/25" becomes "11/25" (`exam-clear-hover-laptop-light.png`). |
| CMPR-07 Minor | File input, select and grab bar | **Fixed** | `::file-selector-button`: 44 px pill, `#efede8`, Plex Sans. Select: `appearance: none`, 189×44, radius 8, gradient chevron, focus `#2d46b9` border with a 3 px 25 % halo. Grab bar: 36×4, `#cdc9bf` (`settings-full-*`, `bank-select-focus-*`). |
| CMPR-08 Minor | Difficulty meter looks like tofu | **Changed; new problem (CMPB-06)** | Now a 32×6 px pill with a class-driven fill, but see CMPB-06. |
| CMPR-09 Polish | Strip misses louder than corrects | **Fixed** | Correct cells have a 1 px `--correct-line` ring, so the two states carry equal weight in both themes (`exam-graded-phone-dark.png`). |
| CMPR-10 Polish | Dialog order, dark secondary, stacked buttons, gaps | **Fixed** | Dialog at ≥ 640: [Keep working][Submit sheet], primary rightmost (x 547 → 693 at 1280). The dark secondary has a ring. Phone: full-width 308 px stacked, primary at the bottom. Results buttons are full width on phones. Text choices are ≥ 64 px. |

## 3. Problems, worst first

### CMPB-01 Major: a stray red ✕ is permanently drawn under the AIME field
- **Where:** `/p/o-0002` (every `int_0_999` problem), every width, both themes. It shows idle, focused, wrong, retry and correct. Screenshots: `aime-idle-laptop-light.png`, `aime-wrong-phone-dark.png`.
- **Measured:** the error paragraph is `p.field-error[data-field-error][hidden]` with empty text.
  - `.field-error { display: block }` (`components.css` l. 916) overrides the UA `[hidden] { display: none }`.
  - Its `::before { content: "✕ " }` therefore renders an 11×20 px `#b42318` cross 8 px below the empty field.
  - Before typing anything, the student sees an error mark. After a miss it sits between the orange ring and the hint as an orphan glyph.
  - A scan of 12 pages for `[hidden]` elements that still render found only this one.
- **Benchmark:** Stripe Checkout and Apple ID forms reserve no glyph until a message exists; the error row is absent until it has text.
- **Fix** (`components.css`):
  ```css
  .field-error[hidden] { display: none; }
  .field-error:empty::before { content: none; }
  ```
  - Safer still, add `[hidden] { display: none !important; }` to `base.css`, as most resets do.
  - Add a test: on `/p/o-0002` idle, `[data-field-error]` has a zero-size bounding box.

### CMPB-02 Major: on desktop, the empty Submit jumps 173 px sideways when its prompt appears
- **Where:** `/p/*` at ≥ 1024 px, idle, pressing Submit with nothing chosen. Screenshots: `p-idle-laptop-light.png` vs `p-empty-submit-laptop-light.png`.
- **Measured:**
  - At 1280 the Submit pill moves from x 752 to **x 925** (1440: 832 → 1005), because "✕ Choose an answer first." is inserted before it in the same flex row of `.answer-bar`.
  - A second click on the same spot lands on the bare `DIV.answer-bar` and does nothing.
  - The message's text top (y ≈ 1176 at 2×) also sits about 9 px above the pill's centre line.
  - On phones the status slot already exists, so Submit does not move horizontally. It does move 14 px vertically (y 742 → 728 at 390) as the bar grows.
- **Benchmark:** the same rule as CMPR-01. Apple's HIG and Material forbid moving a control between press and feedback. Duolingo keeps "Check" fixed and shows the prompt in a band above it.
- **Fix** (`components.css`, desktop aside):
  - Make the bar a two-row grid, so the message takes its own row *above* the button and the button never moves horizontally: `.problem-aside .answer-bar { display: grid; grid-template-columns: auto 1fr; } .problem-aside .answer-bar .field-error { grid-column: 1 / -1; grid-row: 1; }`.
  - Or put the "Choose an answer first" message under the choices, as the AIME field already does.
  - Phones: give the status slot a fixed `min-height: 44px` so the bar does not grow.
  - Test: at 1280, `submit.boundingBox().x` is unchanged after an empty click.

### CMPB-03 Minor: the clear "×" on every answered row reads as a column of wrong marks
- **Where:** exam sheet, running, all widths. Screenshots: `exam-running-laptop-light.png`, `exam-header-25-sticky-360-light.png`.
- **Measured:**
  - Each answered row shows a 600-weight "×" in `--ink-2` (`#4a4f59`, 8.6:1 on white), 36 px from the track.
  - With 25 answers that makes 25 identical crosses down the right edge of the sheet. In a test context, "×" next to an answer is the universal grading mark for "wrong", and the strip later uses ✕ for exactly that.
  - It adds a sixth mark to every row of an instrument that is meant to look calm.
- **Benchmark:** Google Forms, Typeform and Apple Reminders show the clear affordance only on hover/focus of the row, or as a text "Clear" in a menu. iOS shows its clear "×" only in the focused field.
- **Fix:**
  - Show the control only on the last-touched row (`.sheet-row.is-last`), on row hover (`@media (hover: hover) .sheet-row:hover`), and on `:focus-visible`, which already works.
  - Draw it as `--ink-3`, 400 weight, inside a 28 px `--surface-2` disc, so it reads as a button and not a mark.
  - On touch devices keep it on the last-touched row only. Long-press is not needed, because tapping the chosen bubble again could clear it (as in a paper-style toggle).

### CMPB-04 Minor: two different disabled-button looks
- **Where:** `/p/*` empty Submit (white plus `#cdc9bf` ring) vs `/settings` "Check the code" disabled (`#efede8` fill, `#5f6572` text, no ring). Screenshots: `p-idle-laptop-light.png`, `settings-full-laptop-light.png`.
- **Measured:** same role ("cannot act yet"), two treatments. The settings one is the spec §3.1 look, and it is identical to an enabled secondary except for the text tone (5.0:1 vs 16.9:1).
- **Fix:** one token pair for "not yet available":
  ```css
  .btn:disabled, .btn[aria-disabled="true"], .btn-primary[data-empty="true"] {
    background: var(--surface); box-shadow: inset 0 0 0 1px var(--line-strong);
    color: var(--ink-3); cursor: not-allowed;
  }
  ```
  Spec §3.1 should be amended to match.

### CMPB-05 Minor: text fields outside the AIME box have no invalid state
- **Where:**
  - `/settings` transfer code: "not-a-code" then Check (`settings-code-bad-phone-dark.png`).
  - `/problems` rail number fields: problem # "30" (max 25) (`bank-num-invalid-laptop-light.png`).
- **Measured:**
  - Settings: the textarea keeps its `#858a94` border and has no `aria-invalid`. The message renders *below the Check button*, 77 px under the field.
  - Bank: `validity.valid === false`, but the border is unchanged, no message appears, and the list silently drops to "0 problems".
  - The placeholders ("0", "10", "1983", "2026") are `--ink-3` (`#5f6572`, 5.0:1) against `--ink` values, so they still read as entered values.
- **Fix:** reuse the CMPR-03 pattern: `[aria-invalid="true"]` with a `--danger` border, a 3 px `--danger-wash` halo, and the message directly under the field, linked with `aria-describedby`. For the range pairs, clamp on blur or show "1–25" as the message. Make the placeholders read as hints by prefixing them ("min 1", "max 25") rather than making them lighter, which would hurt contrast.

### CMPB-06 Minor: the new difficulty meter reads as an "off" toggle switch
- **Where:** bank rows and "About this problem". Screenshots: `bank-filtered-phone-dark.png`, `bank-cb-focus-laptop-light.png`, `p-reveal-confirm-phone-light.png`.
- **Measured:**
  - A 32×6 px pill with a dashed outline ("rough" ratings, which is every fixture row) and a fill of D/10.
  - At D ≈ 1.0 the fill is 3 px, so the pill looks empty with a dot at the left edge. Repeated down the list, the rows look like a column of switched-off toggles or loading capsules.
  - On a phone the dashed pill plus dot is the most visually odd object on the page.
- **Benchmark:** Linear's priority icon and Brilliant's level bars use 3–4 discrete *vertical* bars. Apple Fitness rings use a solid track. None uses a dashed horizontal capsule at caption size.
- **Fix:**
  - Use a solid `--surface-2` track with a minimum visible fill of 6 px: `min-width: 6px` on the fill.
  - Mark "rough" with a word or an "≈" prefix (already present as "D ≈"), not a dashed outline.
  - Alternatively, five 3×10 px vertical bars with 2 px gaps filled by `round(D/2)`, which reads as a level meter at any size.

### CMPB-07 Polish: graded-correct AIME digits are dimmed
- **Measured:** after a correct "45", the field shows `#4a4f59` digits (`--ink-2`). `.answer-form[data-graded] .int-answer input:disabled` (0,4,1) beats `.answer-form[data-graded="correct"] .int-answer input { color: var(--ink) }` (0,3,1).
- **Fix:** add `:disabled` to the correct rule, or lower the generic rule's specificity with `:where()`.

### CMPB-08 Polish: translucent bars ghost the content under them
- **Where:** the top bar on `/p/*` after scrolling (`p-revealed-laptop-light.png`: the H1 "Original problem 3" shows through behind the "Lemma" wordmark). The sticky sheet header on phones (`exam-header-25-sticky-360-light.png`: a grey smudge from a chosen bubble above "Submit").
- **Measured:** `color(srgb .96 .96 .95 / .85)` with `saturate(1.8) blur(16px)`. Large serif headings and solid ink discs still show through at 15 %, as legible shapes under the wordmark.
- **Benchmark:** Apple's global nav uses about 80 % alpha but a 20 px blur over mostly photographic content. Linear's header is opaque above text. For a text-dense page, opaque reads cleaner.
- **Fix:** raise the bar alpha to 92 % and the blur to 24 px, or go opaque `--paper` with only the `--edge-top` hairline.

### CMPB-09 Polish
- **Figure-tile marks, dark:** the "Correct answer" and "Tried" chips on the tile header strip have their own darker pill background, which shows as a patch on the wash (`fig-solved-1280-dark.png`). Make the chip background `transparent` (or the same wash) in dark.
- **Phone filter sheet:** the "PROBLEM NUMBER" overline is cut in half under the sticky sheet head, with no fade (`bank-sheet-checked-phone-light.png`). Add `box-shadow: var(--edge-top)` or a 12 px `mask-image` fade to the head when scrolled.
- **Results strip:** the 12 px ✓/✕/– badges sit about 4 px from the cell's top-right corner and touch the ring visually at 1× (`exam-graded-laptop-light.png`). Use an 8 px inset.
- **Hints** render as a bare numbered list under the buttons (`hint-1-laptop-light.png`). Put them on the info notice (`--surface-2`, radius 12, padding 12/16), so a hint reads as a component and not as page text.
- **Display-math overflow shadow:** the right-edge scroll hint on wide display math is a heavy dark radial smudge in light mode (`p-revealed-laptop-light.png`, x ≈ 1350). Use a 16 px `--paper`-to-transparent mask instead of a dark shadow.
- **Landing specimen:** it shows (A) in the *selected* state while the answer is (B), so the hero demonstrates picking a wrong answer (`landing-laptop-light.png`). Show it unselected, or with the correct answer, which is a brand/copy call.

## 4. Proposed system: deltas only

Spec §3 stands and is built. Change only these:

| Component | Change |
|---|---|
| `[hidden]` | `base.css`: `[hidden] { display: none !important; }`. No component may override it. |
| Prompt next to a primary | The message gets its own row above (desktop) or a fixed-height slot (phone). A primary never moves between press and feedback. |
| Disabled / not-yet button | One look for `:disabled`, `aria-disabled` and `data-empty`: `--surface` fill, 1 px `--line-strong` inset ring, `--ink-3` text, `not-allowed`. |
| Invalid field (all inputs, textarea, number) | `aria-invalid` + `--danger` border + 3 px `--danger-wash` halo + message directly under the field (`aria-describedby`). Same as the AIME field today. |
| Sheet clear control | Visible only on the last-touched row, on row hover and on focus. `--ink-3` 400 "×" in a 28 px `--surface-2` disc. |
| Difficulty meter | Solid `--surface-2` track, ramp fill with a 6 px minimum, no dashed outline. "Rough" is said in words. Or a five-bar vertical level meter. |
| Translucent bars | 92 % alpha, 24 px blur, or opaque on text pages. |
| Hint | Info notice card (`--surface-2`, `--radius-md`, 12/16 padding). |

All of these are stylesheet changes plus, for CMPB-02, markup order in `AnswerBox.tsx`. None adds runtime styles or inline scripts, the JS cost is zero, and C20 plates, KaTeX and the CSP are unaffected.

## 5. Keep

- The choice-card state ladder: a hollow letter, a filled ink letter, a hollow ✕ on the wrong wash with "Tried", and a filled ✓ on the correct wash with "Correct answer". It now survives a solve on retry. The same ladder works on figure tiles.
- Desktop selection by one press, with no page movement. Touch taps work. Keyboard focus reveals hidden tiles and draws the 2 + 2 px accent ring outside the card.
- The busy Submit: "Checking…", a spinner, width locked (144 px), `aria-busy`, and Hint dimmed during the request.
- The AIME field's invalid, wrong and correct rings, and the message under the field (once the stray glyph goes).
- The bubble track: a fresh sheet with nothing filled, near-white discs in dark, the five-row banding, and the last-touched bar. The 56 px sheet header with a short label below 420 px, which never overflows.
- The overflow menu: a 16 px card with `--shadow-2`, 44 px items, and the danger item below a rule.
- Dialogs: 16 px radius, `--shadow-3`, a blurred backdrop, primary rightmost on desktop, and full-width stacked buttons on phones with the primary at the thumb. The dark secondary has a ring.
- The results block: a 72 px score, a three-segment proportion bar, square cells with equal-weight correct/wrong rings and a dashed blank, and full-width phone buttons.
- The segmented theme choice: a white raised thumb on a `--surface-2` track, a 2 + 2 px focus ring, and arrow keys that change the theme live.
- The styled file picker, select chevron, custom checkbox and radio, 32 px filter chips with a 44 px hit area, and the phone filter sheet with a sticky "Clear all / Show n problems" foot.
- 44 px targets everywhere, the 120 ms `--ease` transitions and `scale(.98)` press, and the zero-duration reduced-motion fallback.
