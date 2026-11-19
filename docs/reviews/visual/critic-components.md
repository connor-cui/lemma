# Visual critique: components

Lens: buttons, choices, answer tiles, inputs, chips, cards, dialogs, sheets, the action bar and the results strip, in every state, with their motion and feedback.
Build: `apps/web/dist`, served by wrangler on 127.0.0.1:4840. Driven with Playwright at 390×844, 768×1024, 1280×800 and 1440×900, in light and dark, at DPR 2.
Screenshots: `docs/reviews/visual/shots/components/` (110 files; names are `<page>-<state>-<device>-<scheme>.png`).
Benchmarks: computed styles measured on apple.com/iphone, stripe.com, linear.app, brilliant.org and duolingo.com (public pages, 1280×800, screenshots kept out of the repo).

## 1. Verdict: 4/10

The components work and are accessible. Targets are 44 px, focus rings are visible, forced-colours support is careful, and the states are logically complete. They still look like unstyled HTML with a border added. Every control is the same flat 1 px `#8a8f99` outline on paper, and four unrelated radii are in use (2, 4, 6 and 0 px). The site has **no hover feedback on any answer control, no pressed state, no transitions, and not one shadow or elevation** (measured: `transitionDuration: 0s` and `boxShadow: none` on every element of `/p/o-0001`; the only animation, `.fade-in`, is defined but used nowhere). The moments that matter most to a student, choosing, submitting, being wrong and being right, all look alike. "Correct" is drawn in a blue (`#0b6ba8`) that sits next to the selection blue (`#2d46b9`). The exam sheet is a wall of 150 identical outlined boxes. Apple, Brilliant and Duolingo all make the primary choice and its feedback feel physical. Here nothing responds until the server answers.

## 2. Problems, worst first

### CMP-01 Critical: answer controls give no feedback before the grade (no hover, no press, no motion)
- **Where:** `/p/*` choices (`p-hover-choice-laptop-light.png` is pixel-identical to `p-idle-laptop-light.png`), exam tiles (`exam-running-laptop-light.png`: the cursor is on row 14 C and nothing shows it), all `.btn`.
- **Measured:** `components.css` has no `:hover` or `:active` rule for `.choice`, `.tile`, `.chip` or `.strip-cell`. The `.btn:hover` rule changes the background from `#fbfaf7` to `#f1efe9`, a ΔL of about 2, which is invisible. `.btn-primary:hover` only **adds an underline** to the label (`p-miss-laptop-light.png`: "Try again" is underlined like a link). No element has a transition. Selecting a choice snaps from outline to fill in 0 ms.
- **Benchmarks:** Stripe buttons carry 0.24–0.3 s transitions on background, colour and transform. Linear uses 0.16 s. Brilliant's primary has a 2 px border and a `0 4px 0` solid bottom shadow that collapses when pressed (measured), so a tap feels like pushing a key. Duolingo answer cards use a 2 px border, 12–16 px radius and a 4 px bottom "lip" that disappears on `:active`.
- **Fix** (`components.css`, `base.css`):
  ```css
  .choice, .tile > span, .btn, .chip, .variant-link {
    transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease, transform 80ms ease;
  }
  @media (hover: hover) {
    .choice:hover:not(:has(input:disabled)) { border-color: var(--ink-3); background: var(--surface-hover); }
    .tile input:not(:disabled):hover + span { border-color: var(--ink-3); background: var(--surface-hover); }
    .btn:hover { background: var(--surface-hover); border-color: var(--ink-3); }
    .btn-primary:hover { background: var(--accent-hover); text-decoration: none; }
  }
  .choice:active, .tile input:active + span, .btn:active { transform: scale(0.98); }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0ms !important; transform: none !important; } }
  ```
  The new tokens are in §3.

### CMP-02 Critical: "correct", "selected" and "link" are all blue, so success has no identity
- **Where:** `p-solved-laptop-light.png`, `aime-correct-*`, `exam-graded-*` (the ✓ cells).
- **Measured:** the correct choice keeps the selection fill (`--accent-wash #e8ecfa`) and the accent letter tile (`#2d46b9`). Only its border becomes 2 px `#0b6ba8`, a cyan-blue with a hue difference of about 25° from the accent. "✓ Correct. The answer is (D)." is the same blue as the links under it. In the results strip a correct cell has a *quieter* border than a blank one (both `--rule-soft`) and only a small blue tick. A student who got it right gets less visual reward than one who got it wrong. Wrong answers are a loud 2 px orange box (CMP-05).
- **Benchmarks:** Duolingo and Brilliant both give success a distinct hue (green) plus a shape cue (a filled banner and a tick), shown in a footer or sheet that slides in. Khan Academy uses a green check badge on the chosen option. The project's colour-blind-safe pairing (blue/orange, Okabe-Ito) is a sound choice and can stay. Then the *accent* must stop being blue, or "correct" must not be.
- **Fix:** keep `--correct` and `--wrong` as the only two state hues and move selection off blue. Either (a) make selection neutral ink (letter tile filled `--ink`, card border `--ink`, wash `--paper-2`), which Apple does for its configurators: chosen options get a 2 px dark ring, and colour is kept for actions; or (b) keep the indigo accent and change `--correct` to a teal-green such as `#00796b` light / `#4fd1c5` dark, checked for deuteranopia alongside the orange. On a graded card, *replace* the selection styling with the state styling: fill `--correct-wash`, 2 px `--correct` border, a ✓ badge in the letter position, and a result banner on the same wash. See §3.

### CMP-03 Major: the tried and wrong choice shows selection and error at once
- **Where:** `p-miss-laptop-light.png`, `p-miss-phone-dark.png`.
- **Measured:** after a miss, (C) keeps the selected fill (indigo wash, filled indigo letter) and gains a **dashed** 1 px orange border plus "✕ Tried". In dark mode it is a periwinkle tile on a navy card with an orange dashed outline: three signals on one row. A dashed border usually means a drop zone or a draft, not an error. During the retry nothing is selected, yet one card still looks selected.
- **Fix:** after a miss, clear the selection styling from the tried card and draw it as *spent*: background `--paper-2`, text `--ink-3`, a solid 1 px `--wrong` border, the letter tile with a ✕ in `--wrong`, and `cursor: not-allowed` if it is locked. Remove `border-style: dashed` (`components.css`, `li.is-tried .choice`).

### CMP-04 Major: the primary button is enabled before any answer is chosen, and disabled and busy look the same
- **Where:** `p-idle-*` and `aime-idle-*`: a full indigo "Submit" with nothing selected. The grading request shows no busy state.
- **Measured:** the idle and selected Submit are identical (`p-idle-laptop-light.png` vs `p-selected-laptop-light.png`). Pressing it with nothing chosen gives a text prompt instead. While grading, `disabled={busy}` gives `opacity: .6` and the label does not change, so on a slow phone the button simply looks faded. `.btn[disabled]` (opacity 0.6 on `--paper`) is also how "Clear all" looks in the filter sheet (`bank-sheet-phone-light.png`): grey text on a grey border, which reads as broken rather than unavailable.
- **Benchmarks:** Duolingo's "Check" stays grey until an option is picked, then turns to the brand colour. That is the clearest "you can go now" signal in ed-tech. Stripe and Apple swap the label for a spinner or progress while a request is in flight.
- **Fix:** with no selection, render Submit as `aria-disabled="true"` (it stays focusable, which keeps the prompt behaviour) styled with `background: var(--paper-2); color: var(--ink-3); border-color: var(--rule-soft)`. When a choice is made, transition it to `--accent`. While grading, keep its width, show "Checking…" and a 14 px CSS spinner (a border-top ring with `animation: spin 700ms linear infinite`, which stays within CSP because it is plain stylesheet CSS), and set `aria-busy`. Use a separate disabled style (`--ink-3` text, `--rule-soft` border, no opacity) so disabled text stays legible.

### CMP-05 Major: the results strip shouts failure and hides success
- **Where:** `exam-graded-laptop-light.png`, `exam-graded-phone-dark.png`.
- **Measured:** 10 of 25 cells have a 2 px `#b3530a` border (dark: `#f0a35e`). Correct cells use a `--rule-soft` border with a 15 px tick. Blanks use a `--rule-soft` border with an en-dash. Cells are 2 px-radius rectangles, about 56×44 px. The mark sits at the far right, away from the number, so each cell reads as "1   ✕" with a gap. The score "31.5" is 29 px with "out of 150" at 15 px bold, and there is no visual framing (no card or progress ring).
- **Benchmarks:** Apple Fitness and Activity summaries and Duolingo's lesson-complete screen use *filled* tiles in the state colour at low saturation, with the number centred and a glyph badge. The score is a hero number (48–64 px) in a card with a supporting ratio bar.
- **Fix** (`.result-strip`, `.strip-cell`): use square cells (`aspect-ratio: 1`, `min-width: var(--target)`), radius `--radius-sm` (6 px), the number centred at 15/600 and the glyph as an 8 px badge in the top-right corner. Fills: correct `--correct-wash` with `--correct` ink, wrong `--wrong-wash` with `--wrong` ink, blank transparent with a dashed `--rule-soft` border (here dashed correctly means empty). Drop the 2 px borders; the fill carries the state. Score: 48 px/700 tabular, "/150" at 19 px in `--ink-2` on the same baseline, on a `--surface` card with a 6 px segmented bar showing correct, blank and wrong proportions.

### CMP-06 Major: the exam sheet is 150 identical outlined boxes
- **Where:** `exam-running-fresh-*`, `exam-running-laptop-light.png`, `exam-running-phone-dark.png`.
- **Measured:** each row has 6 tiles of 44×44 px with a 1 px `#626875` or `#8a8f99` border, 6 px radius and 4 px gaps. Rows are 45 px tall, so the **tiles touch the row dividers**: there is 0.5 px of air above and below, and the 1 px row rule merges with the tile edges. The blank column is pre-selected in `--paper-2`, so a fresh sheet is a column of grey squares next to five columns of outlined ones, and the eye cannot find the content. At phone width the first row slides under the sticky header with the tiles cut through (`exam-running-phone-dark.png`, row 1). In dark mode, chosen tiles are `#8fa2f5` pastel blocks, the brightest objects on the screen by far.
- **Benchmarks:** a paper Scantron, the metaphor here, uses *circles* with light tint and fills only the chosen one. Apple's segmented controls draw unselected options with no borders on a single tinted track; only the selection is a raised white pill with a shadow.
- **Fix:** draw each row's A–E as a **segmented track**: one `--surface-sunken` rounded rect (radius 10 px) holding five borderless 40 px circles (`border-radius: 50%`) with the letter in `--ink-2`. On hover, a `--surface-hover` fill. When chosen, a filled `--ink` circle (or `--accent` if the accent stays) with `--on-accent` text and a 120 ms scale from 0.9 to 1. Hit areas stay 44 px through padding. Make "blank" a quiet text button ("–") outside the track, and show *nothing* selected until a letter is chosen; the blank state is then simply no fill. Give rows `min-height: 52px` with the tiles centred so they never touch the dividers. Add `scroll-margin-top: calc(var(--topbar-h) + var(--sheet-header-h) + 8px)` to `.sheet-row`.

### CMP-07 Major: the radius and border system is incoherent and looks default
- **Measured radii:** buttons, inputs, chips, the segmented control, `.overflow` and the strip cells all use `--radius-input` = **2 px**. Choices, letter tiles, sheet tiles and variant links use 6 px. The skeleton uses 4 px. Dialog, plate, overflow menu and sheets use 0 px. So a 6 px choice card sits directly above a 2 px Submit (`p-idle-laptop-light.png`), and a 6 px letter tile sits inside a 6 px card with 4 px padding, so the inner radius is not concentric (it should be about 2 px, or the outer 10 px). Every border is the same `--rule #8a8f99` at 1 px, a 3.4:1 mid-grey. Inputs, secondary buttons, cards, chips and tiles therefore have the same visual weight, and secondary buttons look like text fields (`aime-error-phone-light.png`: "Hint" and the number input are the same box).
- **Benchmarks:** Apple uses 980 px pills for every action button (measured: 44 px tall, 21 px side padding, 17 px/400) and 12–18 px radii for cards, a two-level system. Stripe uses 4 px everywhere, consistently. Linear uses 9999 px for buttons and 8 px for cards. Brilliant uses 54–60 px pills. None mixes 2 px and 6 px on neighbouring controls.
- **Fix:** replace `--radius-input` and `--radius-tile` with a scale: `--radius-sm: 6px` (inputs, chips, kbd, strip cells), `--radius-md: 10px` (choice cards, the segmented track), `--radius-lg: 14px` (dialogs, sheets, cards) and `--radius-pill: 999px` (all `.btn`). Nested radii follow outer = inner + padding. Split borders into `--border-control: #b9b6ad` (inputs, light) and `--border-subtle: --rule-soft` (cards and dividers). Give secondary buttons a filled `--surface-sunken` background with no border, so they stop looking like inputs.

### CMP-08 Major: the dialog and the reveal confirmation have no elevation, shape or hierarchy
- **Where:** `exam-confirm-laptop-light.png`, `p-reveal-confirm-laptop-dark.png`.
- **Measured:** the `<dialog>` has 0 px radius, a 1 px `--rule` border, no shadow and 16 px padding, but about 90 px of empty space above the heading against 60 px below the buttons. The default UA `margin`/`h2` top margin is not reset, so the content sits low. The backdrop is a flat `rgb(0 0 0/40%)` with no blur. On the reveal-answer confirmation, "Show the answer" (the consequential action) and "Cancel" are identical secondary buttons, drawn inside a left-rule "notice" that looks like a quote, not a decision.
- **Benchmarks:** Apple sheets and alerts use a 14–20 px radius, a large soft shadow (`0 20px 60px rgb(0 0 0/.25)`), a blurred backdrop, a centred title and full-width stacked buttons on phones. Stripe dialogs use a 1 px hairline border, an 8 px radius and a `0 15px 35px rgb(50 50 93/.1)` shadow.
- **Fix** (`base.css` `dialog`): `border: 0; border-radius: var(--radius-lg); padding: 24px; box-shadow: var(--shadow-3); max-width: min(420px, calc(100vw - 32px));` plus `dialog > :first-child { margin-top: 0 }` and `dialog::backdrop { background: rgb(15 17 22 / .45); backdrop-filter: blur(4px); }`. Make the buttons right-aligned on desktop and stacked full-width on phones, with the confirming action as `.btn-primary`. Give the reveal confirmation the same card treatment (a `--surface` card with radius and shadow) instead of `.notice`. Animate the dialog open with `opacity 0→1, translateY(8px)→0, 160ms` (stylesheet `@starting-style` or `[open]` keyframes; no script).

### CMP-09 Major: chips, toggles and filter controls are native defaults
- **Where:** `bank-filtered-laptop-light.png`, `bank-sheet-phone-light.png`.
- **Measured:** the active-filter chip "Contest AMC 8 ×" is a 44 px-tall, 2 px-radius outlined rectangle, the same shape as a button and an input. The × is a 13 px text glyph. Checkboxes and radios are UA controls with `accent-color`, 20 px; on Windows they look like 2010-era form controls next to the flat chrome. The facet sheet's legends have about 56 px of space above the first option ("Contest" → "AMC 8") but 24 px elsewhere. The Difficulty and Problem number fieldsets show a doubled rule. With 0 results the mini-curve collapses to ten grey dashes under a bare "Difficulty" label with 120 px of nothing (`bank-filtered-laptop-light.png`).
- **Benchmarks:** Linear and Notion filter chips are 28–32 px pills with a tinted fill (`--accent-wash`), 13 px/500 text and a 16 px circular × button. Apple uses custom 22 px rounded checkboxes and switch toggles for binary settings.
- **Fix:** `.chip { min-height: 32px; padding: 0 6px 0 12px; border: 0; border-radius: var(--radius-pill); background: var(--accent-wash); color: var(--accent-ink); font-size: var(--fs-13); font-weight: 500 }`, with the × as a 20 px circle that darkens on hover. Keep a 44 px hit area through a transparent `::before` with `inset: -6px 0`. Style checkboxes with `appearance: none`: 20 px, `--radius-sm` minus 2 px, a 1.5 px `--border-control` border, and when checked an `--accent` fill with an SVG tick as a CSS `mask` (a data URI, so it stays CSP-safe). Normalise `legend` spacing to `margin-bottom: var(--sp-2)` and remove the doubled `border-bottom`/`border-top`.

### CMP-10 Minor: input states are incomplete
- **Where:** `aime-error-phone-light.png`, `aime-focus-*`.
- **Measured:** on an invalid entry ("1234") the field keeps its grey border. The only error signal is orange text placed in the action bar, 110 px below the field and level with Submit. Focus draws the global 2 px accent outline with a 2 px offset around a 1 px grey border, a double-box look. Placeholder digits in the range inputs ("0", "10") are `--ink-3` and look like entered values. The input is 6.5 em wide at 19 px, but its digits are not centred and not monospaced.
- **Fix:** add `input[aria-invalid="true"] { border-color: var(--wrong); box-shadow: 0 0 0 3px var(--wrong-wash) }` and put the message directly under the field with a ✕ glyph. Use focus as `border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-ring); outline: none` on inputs (keeping a 2 px outline under forced colours). For the AIME field use `font: 600 var(--fs-23)/1 var(--font-mono); letter-spacing: .08em; text-align: center; width: 5ch + padding`, so it reads as a 3-digit answer box like the paper AIME grid.

### CMP-11 Minor: the sticky action bar and sheet header are cramped and flat
- **Where:** `p-idle-phone-light.png`, `exam-running-phone-dark.png`.
- **Measured:** the sheet header is 48 px tall with a 44 px button inside (2 px of air), so the button looks jammed against both edges. The "…" overflow button is a 2 px-radius outlined square. The phone action bar uses only a 1 px `--rule-soft` hairline; content scrolling under it gets no separation (no shadow, no blur). "Choose an answer ↓" is an underlined link in the slot where status text belongs.
- **Benchmarks:** iOS toolbars and Apple's sticky "Buy" bar on product pages (apple.com/iphone subnav) use a translucent surface with `backdrop-filter: saturate(180%) blur(20px)`, a 52 px bar with a 36 px pill button, and a hairline.
- **Fix:** bar `min-height: 60px` with 40 px pill buttons and `background: color-mix(in srgb, var(--paper) 85%, transparent); backdrop-filter: blur(16px)`, plus `box-shadow: 0 -1px 0 var(--rule-soft), 0 -8px 24px rgb(0 0 0 / .04)` (dark: `.3`). Sheet header 56 px with a 40 px button. Show the status as plain `--ink-2` text ("Pick A–E") rather than a link.

### CMP-12 Minor: in dark mode the accent fills are pastel and too loud
- **Where:** every dark `btn-primary` and selected tile (`p-miss-phone-dark.png` "Try again", `exam-graded-phone-dark.png` "Rework my misses").
- **Measured:** `--accent #8fa2f5` with dark text works out to about 8:1, which is accessible, but it reads as a disabled or pastel button, and 12 selected tiles in that colour dominate the sheet. Apple's dark-mode blue is `#2997ff` (measured on apple.com/iphone, border colour), a saturated mid-tone with white text.
- **Fix:** dark `--accent-fill: #4c63e6` with `--on-accent: #ffffff` (about 5.0:1, AA for 15 px/600 text and above) for filled controls. Keep `#8fa2f5` as `--accent-text` for links on dark paper.

### CMP-13 Minor: secondary actions are all underlined links, so there are three tiers of button with no system
- **Measured:** the problem panel mixes a filled primary (Submit), an outlined secondary (Hint), an underlined `.link-btn` ("Show answer without trying"), a disclosure with a triangle ("Description of figure 1") and a plain underlined link ("Try this problem again from the start"), all within 200 px (`p-solved-laptop-light.png`). On the exam idle page the two primary choices stack with ragged widths (438 vs 305 px, `exam-idle-phone-light.png`).
- **Fix:** define three button tiers and use only those: **primary** (filled pill), **secondary** (tinted pill, no border) and **tertiary** (text button at `--accent-text`, no underline at rest, underline on hover). Underlined text is for inline prose links only. Stacked phone buttons get `width: 100%`.

### CMP-14 Polish
- `kbd` hints use a 2 px-radius, 1 px `--rule` box. Make them 4 px radius with a `0 1px 0 var(--rule)` bottom shadow and a `--paper-2` fill, the standard keycap look (GitHub, Linear).
- The letter tile in a choice is 36 px, while the card padding is 4 px on the left and 12 px on the right, so the letter is crowded against the edge. Use 12 px all round with a 32 px tile.
- The `.variant-link` (exam year tiles) is the only link with a hover border change. Bring it into the button system.
- The `.overflow-menu` has no radius, shadow or item hover, so it looks like a misplaced `fieldset`.

## 3. Proposed component system

Add the following tokens to `tokens.css`. Each is one declaration per line, so `contrast.test.ts` can still parse the file. Hex values are light / dark.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--surface` | `#ffffff` | `#1d1f24` | cards, dialogs, choice cards at rest |
| `--surface-sunken` | `#f1efe9` | `#121317` | segmented track, secondary buttons |
| `--surface-hover` | `#ecebe6` | `#262930` | hover fill on any control |
| `--border-control` | `#b9b6ad` | `#4a4e57` | inputs, unselected choice cards (3:1 against paper where needed for 1.4.11: use `--rule` on inputs) |
| `--accent` | `#2d46b9` | `#4c63e6` | primary fill |
| `--accent-hover` | `#24399a` | `#5d73ee` | primary hover |
| `--accent-text` | `#2d46b9` | `#8fa2f5` | links, tertiary buttons |
| `--accent-ring` | `#2d46b940` | `#8fa2f566` | focus halo (use as box-shadow; keep the 2 px outline for `:focus-visible` on non-inputs) |
| `--correct` | `#0b6ba8` → *or* `#00796b` | `#56b4e9` → *or* `#4fd1c5` | see CMP-02 |
| `--correct-wash` | `#e3f1fa` | `#13283a` | graded-correct card and strip cell |
| `--wrong-wash` | `#fbeee3` | `#3a2414` | graded-wrong card and strip cell |
| `--shadow-1` | `0 1px 2px rgb(16 18 24 / .06), 0 1px 1px rgb(16 18 24 / .04)` | `0 1px 2px rgb(0 0 0 / .4)` | resting cards, choice cards |
| `--shadow-2` | `0 4px 12px rgb(16 18 24 / .08)` | `0 4px 12px rgb(0 0 0 / .5)` | hovered cards, menus |
| `--shadow-3` | `0 20px 50px rgb(16 18 24 / .18)` | `0 20px 50px rgb(0 0 0 / .6)` | dialogs, sheets |
| `--radius-sm` / `-md` / `-lg` / `-pill` | 6 / 10 / 14 / 999 px | same | see CMP-07 |
| `--dur-1` / `--dur-2` | 120 / 200 ms | same | state changes / enter and exit |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | same | all transitions |

**Buttons:** height 44 px on phones and 40 px on pointer-fine desktops, with the hit area kept at 44 px. Pill radius, padding 0 20 px, 15 px/600, a 6 px icon gap. Primary: `--accent` fill, white text, `--accent-hover` on hover, `scale(.98)` on press. Secondary: `--surface-sunken` fill, `--ink` text, no border, `--surface-hover` on hover. Tertiary: transparent, `--accent-text`, underline only on hover. Disabled: `--surface-sunken` with `--ink-3` text and no opacity change. Busy: label becomes "Checking…" with a 14 px spinner and a fixed width.

**Choice card:** `--surface` with `--shadow-1`, a 1 px `--border-control` border and `--radius-md`; padding 12 px, gap 12 px, min-height 56 px. Letter tile 32 px circle (or 8 px radius), `--surface-sunken`, 15/600. States:
- hover: border `--ink-3` with `--shadow-2`;
- selected: border 2 px `--ink` (or `--accent`), letter filled, wash `--paper-2`, 120 ms;
- focus-visible: 2 px outline at 2 px offset, as now;
- tried: `--paper-2` with `--ink-3` text and a solid `--wrong` border, letter ✕;
- correct: `--correct-wash` with a 2 px `--correct` border, letter ✓ in white on `--correct`;
- your wrong pick after reveal: `--wrong-wash` with a 2 px `--wrong` border, letter ✕;
- locked: no hover, `cursor: default`.

**Result banner** (replaces the bare result line): a full-width card under the choices (desktop) or the action bar's top row (phone). `--correct-wash` or `--wrong-wash`, `--radius-md`, a 20 px glyph and 17/600 text in the state ink. It enters with `opacity` and `translateY(4px)` over 200 ms (no motion when reduced motion is set).

**Exam sheet row:** 52 px high. Number 32 px right-aligned, 15/600 tabular. Track: `--surface-sunken`, radius 22 px, padding 2 px, holding five 40 px circles in `--ink-2`; the chosen one is filled `--ink` (or `--accent`) with white text. The blank control is a separate 32 px tertiary "–" that is quiet when nothing is chosen. The last-touched row gets a 3 px accent bar on its left edge (keep this idea; it works).

**Results strip:** square cells at 44–56 px, `--radius-sm`, filled with the state wash, number centred, 10 px glyph badge top-right. Score 48/700 with "/150" at 19/400 in `--ink-2`, plus a segmented proportion bar (6 px, `--radius-pill`).

**Dialog and sheet:** `--surface`, `--radius-lg`, `--shadow-3`, padding 24 px, title 23/600 with `margin-top: 0`, buttons right-aligned (desktop) or stacked full-width (phone), backdrop `rgb(15 17 22/.45)` with a 4 px blur, and a 160 ms enter. The phone filter sheet slides up from the bottom with a 14 px top radius and a 36×4 px grab handle.

**Inputs:** 44 px, `--radius-sm`, 1 px `--rule` border (keeps 3:1), `--surface` fill. On focus, `--accent` border plus a 3 px `--accent-ring` halo. Invalid: `--wrong` border plus a `--wrong-wash` halo, with the message directly below. AIME field: mono 23/600 centred, 5ch.

**Chips:** 32 px pill, `--accent-wash` fill, 13/500, 20 px circular ×, 44 px hit area through a pseudo-element.

All of this is stylesheet CSS: no inline styles, no runtime style injection, no new JS (the CSP and the 35 KB budget are unaffected). It is compatible with forced colours, given the existing `@media (forced-colors)` blocks extended to the new fills. Plates stay light (C20).

## 4. Keep

- 44 px targets everywhere and the careful `scroll-padding`, so focus is never hidden under sticky bars.
- The visible 2 px focus ring and the `html[data-kbd]` fallback for WebKit arrow keys.
- The forced-colours work (Highlight fills for selection, 3 px primary border): extend it, don't drop it.
- The blue/orange colour-blind-safe state pairing as a principle, and the glyph-plus-word redundancy ("✕ Tried", "✓ Correct answer") so state never relies on colour alone.
- The last-touched row marker on the sheet, the quiet blank tile (as an idea), and the results strip cells linking to their rows.
- The single-row sticky action bar on phones with Submit in thumb reach, and Submit sitting apart from the choices (VA-09).
- Using the statement serif inside the choices, so options read like the problem.
