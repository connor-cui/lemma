# Visual critique: components and interaction states

**Lens:** components (buttons, choices, inputs, chips, cards, tables, timers, dialogs, sheets, notices, chat panel, focus, every state, radii, icons)
**Site:** https://lemma.math-prep.workers.dev (live, deployed 2026-11-27)
**Date:** 2026-11-27
**Method:** headless Edge (Playwright 1.65), 375×812 (DPR 2, touch) and 1280×800, light and dark. I drove every component through its states with the mouse and the keyboard, measured them with computed styles, and read the source CSS to find root causes. I made no edits to the repo. I did not import or clear data, and I put nothing on the mini leaderboard (practice minis only; the ranked mini was never started).
**Screenshots:** `reports/2026-11-27_visual-critic_shots/components/` (281 files). File names follow `<component>-<state>-<width>-<theme>.png`. Files starting `el-` are element crops at DPR 2–3. Files starting `page-` are full pages.
**Benchmarks:** measured values come from `docs/design/references/exemplars.md` (Khan Academy, Stripe, Stripe Docs, Linear, Vercel, Notion, Brilliant) and `apple.md`. I fetched no third-party pages for this pass.

---

## 1. Verdict

**6 / 10.** The token layer is disciplined. Every radius but one comes from a token. Targets are 44 px. Choice cards get a proper paper-plus-accent double focus ring. Confirm dialogs are calm and put the safe action first. Dark mode keeps parity. Under that layer, the components break in their *less common states*, and a student under time pressure lands in exactly those states:

- On desktop, the grader-error state pushes the reveal buttons into a 92 px column that overlaps the sidebar.
- The problem-map legend renders all five state swatches the same.
- On a phone, the sticky bar cuts off the one line that says whether you were right.
- The selected theme option has no focus ring.
- The Ask Lemma button scrolls off the top of the screen on phones.

Around those bugs there is a lot of drift:

- Four different "white pill with grey text" meanings: disabled, idle primary, secondary, and enabled-but-empty.
- Three chip shapes.
- Three focus-ring styles.
- Four "wrong" glyphs.
- Two separate problem-map components that encode the same states differently.
- Eight control heights.

None of this is hard to fix, but together it makes the product feel assembled rather than designed.

---

## 2. Problems (worst first)

Severity uses the brief's scale: **High** (breaks a state, hides information, or fails WCAG), **Med** (inconsistent or misleading, costs time), **Low** (polish).

### COMP-01 · High · The grader-error state breaks the action row on desktop
- **Where:** problem page `/p/amc10-2025a-12`, 1280, light (dark is the same), state: choice selected → Submit → network error. Shots: `prob-grade-error-viewport-1280-light.png` and `prob-grade-error-1280-light.png`.
- **What's wrong:** when `Couldn't reach the grader…` appears, *Show answer without trying* is squeezed to **92 × 80 px**, its label wraps onto four lines ("Show / answer / without / trying"), and *Show solution* drops to 95 × 44 at x = 694. Both sit on top of the sidebar's *Curve as a table* link and the *Previous* pager card. The error message itself is fine.
- **Root cause:** `.btn` (`base.css:312`) has no `white-space: nowrap` and nothing stops it shrinking. The `.field-error` added to `.answer-bar` takes flex space, so the buttons that follow get compressed instead of wrapping.
- **Benchmark:** Khan Academy's 66 px action bar keeps *Check* and *Skip* at a fixed size in every state (exemplars §3, line 78). Errors never reflow the buttons.
- **Fix:**
  ```css
  /* base.css .btn */
  .btn { white-space: nowrap; flex-shrink: 0; }
  /* components.css, desktop answer-bar: the error gets its own line above the actions */
  .answer-bar .field-error { flex: 1 1 100%; order: -1; margin: 0 0 var(--sp-2); }
  ```

### COMP-02 · High · The problem-map legend shows five identical swatches
- **Where:** `/problems/amc10` (and every `/problems/<contest>` page), every width and theme. Shots: `page-bank10-1280-light.png`, `el-map-legend-after-1280-light.png`.
- **What's wrong:** the legend reads "[7] not tried [7] solved [7] missed [7] tried [7] not on this site". All five chips are the same white square with a grey border, while the grid above them shows blue fills, orange washes and dashed borders. The legend is the only key to those colours, so the map is effectively unlabelled.
- **Root cause:** in `m2.css` (around line 1946 and below), the state rules are `.cell.is-solved`, `.cell.is-missed` and so on. The legend markup is `<span class="cell-demo is-solved">`, so no state rule ever matches it.
- **Benchmark:** any chart key must use the chart's exact marks. Lemma's own `/progress` legend does this correctly (`progress-after-1280-light.png`).
- **Fix:** widen each selector to `.cell.is-solved, .cell-demo.is-solved { … }`, and do the same for `is-missed`, `is-tried` and `is-none`.

### COMP-03 · High · The theme segmented control loses its focus ring on the selected option (WCAG 2.4.7)
- **Where:** `/settings`, Theme (Light / Dark / System), both widths and themes, state: Tab into the control, then use the arrow keys. Shot: `el-theme-seg-arrow-light.png`. Computed `:focus-visible` = true, `box-shadow: none`, `outline: 0`.
- **What's wrong:** in a radio group the focused option is always the checked one, so a keyboard user never sees a focus indicator here.
- **Root cause:** `components.css:3977` (`.theme-choice label:has(input:checked) { … box-shadow: none; }`) comes after the focus rule at `:3866` and has the same specificity, so it wins.
- **Fix:** add after line 3977:
  ```css
  .theme-choice label:has(input:checked:focus-visible) {
    box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent);
  }
  ```

### COMP-04 · High · The phone action bar cuts off the result and error lines
- **Where:** problem page, 375, light and dark. States: first miss (`prob-miss1-viewport-375-light.png`: "✕ **Not (A).** One tr…"), grader error (`prob-grade-error-375-light.png`: "✕ Couldn't reach t…"). The same happens on `/shuffle` and in the home specimen on a phone.
- **What's wrong:** the line that tells you how many tries are left, or why nothing happened, is clipped to about 20 characters. The rule "One row in every normal state (VA-01)" (`components.css:1197–1206`, `white-space: nowrap; text-overflow: ellipsis`) trades away the most important text in the bar.
- **Benchmark:** Khan's sticky bar puts its progress label next to the button but never truncates feedback. Feedback goes on the choice and in a full line (exemplars line 144: "Mark the choice itself … and write one line of text").
- **Fix:** allow two lines and shorten the copy.
  ```css
  .answer-bar .result-line { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font-size: var(--fs-small); line-height: 1.3; }
  ```
  Copy changes: "Not (A). 1 try left." and "No connection. Try again." The full sentence stays in the `role=status` text.

### COMP-05 · High · On phones the Ask Lemma button scrolls off the screen with the answer bar
- **Where:** `/p/amc10-2025a-10` and `/`, 375, light. Measured with `fab-scroll-*.png`:

  | scrollY | answer bar top | FAB top |
  |---|---|---|
  | 0 | 756 | 762 |
  | 600 | 192 | 198 |
  | 900 | −107 | **−101** |
  | 1400 | −594 | **−588** |

  On the home page, at 1400 the FAB is at −155. On the way out it slides over the sticky header (`home-spec-solution-375-light.png`, where the FAB is clipped at the top-left over the logo).
- **What's wrong:** the comment in `chat.css` says "once the bar has scrolled away, the button falls back to the corner", but it doesn't. `position-visibility: always` keeps it pinned to the anchor, and `position-try-fallbacks: --ask-corner` only triggers when the box overflows the containing block. So the tutor can't be reached at exactly the moment a student is reading the solution and wants to ask about it. On the home page the FAB also jumps between the bottom-right corner (scroll 0–300) and the bar's left slot (600+).
- **Fix (no inline style, CSP-safe):** in `MathChat.tsx`, use an `IntersectionObserver` on `.answer-bar` to toggle `body.bar-away`, then:
  ```css
  @media (max-width: 1023px) {
    body.bar-away .ask-fab {
      position-anchor: none; inset: auto calc(var(--gutter) + env(safe-area-inset-right)) calc(var(--sp-4) + env(safe-area-inset-bottom)) auto;
    }
  }
  ```
  The simpler alternative is to keep it in the corner on phones at all times and give the bar `padding-right` for it.

### COMP-06 · High · Buttons in the figure-zoom dialog break mid-word on phones
- **Where:** `/p/amc10-2025a-10` → *Enlarge figure 1*, 375, dark (light is the same). Shot: `prob-zoom-375-dark.png`.
- **What's wrong:** the zoom bar's buttons render as "Actual / size" and "**Clo / se**" on two lines inside 44 px-tall pills. The caption ("Whole figure. Enlarge it to read small labels.") takes the rest of the width.
- **Root cause:** `.zoom-bar` (`components.css:434`) is a flex row with no `min-width: 0` on `.label`, and `.btn` has no nowrap (see COMP-01).
- **Fix:** add `.zoom-bar .label { flex: 1 1 0; min-width: 0; }` and `.zoom-bar .btn { flex: none; white-space: nowrap; }`. On widths under 400 px, swap *Close* for a 44 px ✕ icon button with `aria-label="Close"`, matching the chat panel.

### COMP-07 · High · Two problem-map components encode the same states differently
- **Where:** `/problems/amc10` (`el-map-row-after-1280-light.png`) vs `/progress` (`progress-after-1280-light.png`), same session: 2025 A #2 and #10 solved, #3 revealed, #1 one miss.

  | State | /problems/amc10 | /progress |
  |---|---|---|
  | Solved | blue fill | blue fill |
  | Missed | orange **wash** with orange border | orange **solid** fill |
  | Tried | **dashed** brown border | **yellow wash**, solid border |
  | Cell size | 32 px | 26 px |
  | Row order | 2025 A, then 2025 B | 2025 B, then 2025 A |

- **What's wrong:** a student who learns the map on one page misreads it on the other.
- **Fix:** one `.cell` component in one stylesheet, used by both `ProblemMap.tsx` and the bank grid. Recommended encoding, which survives colour-blindness and greyscale because shape carries the state:
  - solved = `--correct` fill, white numeral;
  - missed = `--wrong-wash` fill, 1.5 px `--wrong` border, numeral in `--wrong`;
  - tried = `--surface` fill, 1.5 px **dashed** `--wrong` border;
  - not tried = `--surface`, 1 px `--line-strong`;
  - not on site = no border, `--ink-4` numeral.

  Use one size: 32 px desktop, 28 px phone. Use one row order: chronological A before B.

### COMP-08 · Med · One look stands for four meanings: disabled, idle primary, secondary and empty
- **Where:**
  - Exam *← Previous* on question 1: `disabled=true`, white fill, `#5F6572` text, 1 px border (`exam-running-1280-light.png`).
  - Problem *Submit* before a choice: enabled (`data-empty`), white, `#5F6572` (`prob-idle-1280-light.png`). Pressing it gives an error.
  - Settings *Check the code*: enabled, the same white outline (`page-settings-1280-light.png`).
  - Chat *Send* when empty: disabled, the same look.
  - Meanwhile the actual secondary buttons (*Show answer without trying*, *Show solution*) also use a white outline. *Fill in untimed*, *Practice mini* and *Next question* use a grey fill (`--surface-2`).
- **What's wrong:** the user can't tell "not available" from "available, low emphasis". On the problem page the reveal buttons look more active than Submit.
- **Benchmark:** Khan's *Check* is solid grey `#B8B9BB` until a choice exists, then solid accent (exemplars line 78). Stripe's secondary is white with a coloured 1 px border and coloured text (line 30), which is clearly not a disabled state.
- **Fix:** see §3.2. In short: disabled = `--surface-2` fill, `--ink-4` text, no border, `cursor: not-allowed`. Secondary = `--surface-2` fill and `--ink` text everywhere (it is already the `.btn` default; drop the outline variant on `.btn-reveal`). Outline is reserved for toggles that are off. Idle Submit with `data-empty` uses the disabled look but stays focusable (`aria-disabled="true"`).

### COMP-09 · Med · Submit moves between answer states
- **Where:** problem page, 1280 light (`prob-selected` → `prob-miss1` → `prob-miss2`):
  - Submit's top moves from y = 97 to y = 157 (+60 px) when the result banner is inserted above it.
  - It disappears when the card resolves, leaving a 40 px gap above *Solution on AoPS*.
  - In the home specimen (1280 dark, `home-spec-wrong-1280-dark.png`), Submit jumps from the left of the action row to the right of the inline result.
- **What's wrong:** after a miss, a student's pointer or thumb is on a spot that no longer holds the button.
- **Benchmark:** exemplars line 128 and 141: "Keep *Submit* in the same spot in every state" (Khan).
- **Fix:** put the result banner **below** the action row on desktop (`.problem-aside .answer-bar .result-line { order: 2; }`), or reserve its height with `min-height` on an always-present empty `.result-line`. When resolved, replace Submit with the next action (*Next problem* / *Try again from the start*) in the same slot instead of removing it.

### COMP-10 · Med · Pressed toggles use the primary-button fill
- **Where:**
  - Exam *Flag* → *Flagged*: solid `--action` black pill, the same as *Submit sheet* 300 px to the right (`exam-flagged1-1280-light.png`).
  - Phone exam bar: the flag becomes a solid black circle next to *Next* (`exam-answered-flagged-375-light.png`).
  - Finder contest chips, mini tabs and progress tabs: selected = solid black.
  - Theme control: selected = solid black.
  - Save toggle on: blue ring plus blue wash (`prob-save-on-1280-dark.png`), a different language again.
- **What's wrong:** "pressed" and "primary" look the same, so on the exam screen there are two black pills competing. The Save toggle uses a third style.
- **Benchmark:** exemplars line 198: `--accent-wash` is for "active filter chip". Stripe Docs gives the selected segment an accent ring (line 39).
- **Fix:** one toggle-on style for every `aria-pressed="true"`, `role=tab[aria-selected=true]` and chip: `background: var(--accent-wash); color: var(--accent); box-shadow: inset 0 0 0 1.5px var(--accent);` plus a leading ✓ glyph on multi-select chips. Keep solid ink only for the single primary action and the selected answer.

### COMP-11 · Med · Three chip shapes, and tags that look like buttons
- **Where:**
  - `fchip` pills, 36 px, r = 999 (finder filters, mini tabs, progress tabs).
  - Rectangular contest chips, 40 px, r = 8, 1 px border (bank "Other contests", Problems "Browse by year", the 404 page: `page-e404-1280-light.png`).
  - Topic tags *Circles* / *Area* / *Digits and bases*: grey pills, not focusable, not links (absent from the Tab order: `prob-tab*.png`), visually the same as `.btn`.
  - The single-select tabs (`role=tab`) look exactly like the multi-select filter toggles on `/problems`.
- **Fix:**
  - Navigation chips (links to a contest) become text links in a wrapped list, or `.btn` secondary at 36 px.
  - Filters keep `fchip`, with a ✓ when on (COMP-10).
  - Tabs become an underline tab bar, 2 px `--accent` underline on the selected tab, like the top nav.
  - Topic tags lose the pill: 13 px `--ink-2` text separated by " · " (as the "More like this" cards already do), or become real links to the filtered finder.

### COMP-12 · Med · Four "wrong" glyphs, and blanks shown as wrong
- **Where:**
  - Choice tile: outlined ⊗ badge overlapping the corner (`prob-miss1-1280-light.png`).
  - Result line: plain ✕.
  - Exam results grid: superscript ✕ / ✓ / – at about 8 px (`exam-results-full-1280-light.png`).
  - Mini results: filled orange circle with a white ✗ (`mini-after-loop-1280-light.png`). In the mini, **blanks are shown with the same ✗ as wrong answers**; the exam results use "–" for blank.
- **Fix:** one SVG sprite (§3.7) with `check`, `cross` and `dash`, all 16 px with a 1.75 px stroke. Badges are a 16 px circle in the state colour with a white glyph, placed **inside** the tile corner (`top: 4px; right: 4px`) rather than half outside it. Mini results: blank = dash in `--ink-3`.

### COMP-13 · Med · Mini *Finish* ends the run with no confirmation
- **Where:** `/mini`, practice mini, 1280. *Finish* (82 × 44, solid black) sits 30 px from the clock. One click at 0:04 with 5 blanks went straight to "0/5" (`mini-after-loop-1280-light.png`). Exam and diagnostic both confirm ("Submit your sheet? 2 answered, 23 blanks…", `exam-submit-confirm-1280-light.png`).
- **Fix:** reuse the exam's confirm `<dialog>` whenever any answer is blank (and always for the ranked mini): "Finish with 5 blank? Blanks score 0." with *Keep working* / *Finish*.

### COMP-14 · Med · The Submit button is silently disabled for 1–8 s while the page loads
- **Where:** `/` specimen and problem pages, cold load, 1280. Measured time until `astro-island[ssr]` cleared and Submit enabled: 1.3 s, 5.4 s and >8 s (one run never finished within 8 s). During that time the choices work (native radios), Submit looks exactly like its idle-empty state, and A–E / Enter do nothing. In my first two runs the keys simply didn't work (`home-spec-selected-1280-light.png` shows the E focus ring but no selection).
- **Fix:** while not hydrated, add `aria-busy="true"` and a `.is-loading` class to the form, showing a 2 px indeterminate bar on the top edge of the action row (with `prefers-reduced-motion: reduce` → static). Also queue a pre-hydration Submit: store the choice in `sessionStorage` on `change` from a tiny inline-hashed script and auto-submit on hydrate.

### COMP-15 · Med · Three focus-ring styles
- **Where:**
  - Global: `:focus-visible` = 2 px `--accent` outline, offset 2 (`base.css:100`).
  - Choices and segments: a paper-plus-accent double ring as box-shadow.
  - Text inputs: 1 px accent border plus a 3 px halo at 25 % accent (`base.css:621`). The halo is about 1.4:1 against paper.
  - Finder search: the above **plus** a 2–3 px ink outer ring (`finder-empty-1280-light.png`), which reads as a heavy black box.
  - Programmatic focus on the result line: a tight square rectangle hugging the text (`home-spec-right-1280-dark.png`).
- **Fix:** one token, `--ring: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent);`, applied as `box-shadow` everywhere (inputs included, and the border stays `--line-strong`). For `[tabindex="-1"]` status targets: `outline-offset: 4px; border-radius: var(--radius-sm)`, or no ring, since the screen-reader announcement already covers them.

### COMP-16 · Med · Chat panel: math spacing, raw LaTeX while streaming, weak loading state, no error path tested
- **Where:** problem page → Ask Lemma → "What does tangent mean here?"
  - Desktop light (`chat-reply-1280-light.png`): inline math loses the space before it ("chordCD", "lineCD", "onAB").
  - Phone dark while streaming (`chat-reply-375-dark.png`): raw `\(\overline{` is visible mid-sentence.
  - Loading state: the word "Thinking…" in `--ink-3`, with no motion or skeleton (`chat-sending-375-dark.png`).
  - Good: *Send* becomes *Stop* while streaming, Esc returns focus to the FAB, and the textarea keeps focus.
- **Fix:**
  - Render streamed text only up to the last complete math delimiter, and hold any open `\(` / `$` segment back until it closes.
  - Set `margin-inline: .15em` on inline `.katex` in `.chat-msg`, or keep the surrounding whitespace text nodes.
  - Loading: three 6 px dots pulsing at a 1.2 s stagger inside an assistant bubble, static under reduced motion.

### COMP-17 · Med · The AIME field silently rewrites what you type
- **Where:** `/exams/aime/2025i` → *Fill in untimed*, 1280 light.
  - Typing `1000` leaves `100` (`aime-input-toolarge-1280-light.png`), and the status says "Your answer: 100."
  - `-5` → `5`; `abc` → empty.
  - `aria-invalid` is never set and no message appears.
- **What's wrong:** a student who mistypes 1000 for 100 (or the reverse) gets a different answer recorded with no warning. The red `[aria-invalid]` style in `base.css:629` is never used.
- **Fix:** accept the raw keystroke, then validate on input and on blur. For more than 3 digits or a non-digit, keep the text, set `aria-invalid="true"` and show a `.field-error` under the field: "Whole number 0–999". Don't save until it is valid.

### COMP-18 · Med · The phone header drops Diagnostic and About, and the wrong tab is current on /progress
- **Where:** every page at 375. *Diagnostic* and *About* render at 0 × 0, and there is no menu or "More" control. The footer has no Diagnostic link either. On `/progress`, *Diagnostic* has `aria-current="page"` and the active underline.
- **Fix:** add a 44 px "More" button (⋯ or "Menu") at the right end of the phone nav that opens the existing `<dialog>` sheet pattern with the full link list. Give `/progress` no current item, or add Progress to the nav.

### COMP-19 · Low · Keyboard hints on touch phones, after resolution, and with a double separator
- **Where:**
  - "Keys here: A–E choose · Enter submit" and "Keys: Enter submit · N next · S skip" appear at 375 with `hasTouch` (`page-shuffle-375-light.png`).
  - They stay after the problem resolves, when the keys no longer do anything (`prob-miss2-1280-light.png`).
  - AIME desktop reads "Enter in a field: next **· ·** F flag" (`aime-input-focus-1280-light.png`).
- **Fix:** `@media (hover: none) and (pointer: coarse) { .keys-hint { display: none; } }`. Hide the hint when the form has `.is-resolved`. Remove the empty middle segment in the AIME hint builder.

### COMP-20 · Low · Labels and close affordances drift
- **What's wrong:**
  - The same solution control is called *Show solution*, *Show our solution* and *Show the solution*.
  - The answer-clearing control is *Clear my answer* (exam) and *Clear* (diagnostic).
  - *Close* is a text pill (zoom, exam sheet) or a ✕ icon (chat).
  - After the solution opens there is no *Hide solution* (`sol.mjs` check: the only buttons left are *Save* and *Try this problem again…*).
- **Fix:**
  - Use one verb set: *Show solution* / *Hide solution*, *Show answer*, *Clear answer*.
  - Use one close control for every dialog and sheet: a 44 px ✕ icon button in the top-right, `aria-label="Close"`.
  - Make the solution control a real toggle (`aria-expanded`).

### COMP-21 · Low · Ask Lemma shows on /offline
- **Where:** `/offline`, 375 (`page-offline-375-light.png`). The chat needs a connection.
- **Fix:** the offline template sets `data-no-chat` on `<body>`; then `body[data-no-chat] .ask-fab { display: none; }`.

### COMP-22 · Low · *Enlarge figure* looks like a caption
- **Where:** problem and exam pages, all widths. `.plate-zoom` is 14 px, w600, `--ink-2`, no icon, 24 px tall (`prob-idle-1280-light.png`). On phones a second line ("Labels are small: enlarge the figure to read them.") sits above it.
- **Fix:** a 16 px magnifier icon plus "Enlarge" in `--accent`, with a minimum target of 32 × 24 (it is inline, so 24 px meets 2.5.8). Merge the "Labels are small" line into its accessible name.

### COMP-23 · Low · Mixed icon set
- **What's wrong:** SVG line icons (chat bubble, bookmark, flag) sit next to font glyphs (← → ⋯ ✓ ✕ ⊗ ▾ ▶ › ↗). The Plex arrows in `.q-arrow` render about 1.2 px thick against the 1.8 px SVG strokes. *Tournaments ▾* uses a text caret while the selects use an SVG caret. Disclosure triangles are the native ▶.
- **Fix:** a single inline SVG sprite (build-time, no runtime inline styles): 20 px grid, 1.75 px stroke, round caps. Icons: `arrow-left`, `arrow-right`, `more`, `check`, `cross`, `dash`, `flag`, `flag-filled`, `bookmark`, `bookmark-filled`, `chat`, `chevron-down`, `chevron-right`, `external`, `zoom`, `close`.

### COMP-24 · Low · The exam rail's current row draws a "[" bracket
- **Where:** `/exams/amc10/2025a` timed exam, 1280. In `exam-flagged1-1280-light.png` and `aime-input-toolarge-1280-light.png`, the current question row has a thick left border on a row with rounded left corners only, and the grey fill stops after the flag column. It reads as a typographic bracket.
- **Fix:** `.rail-row.is-current { background: var(--surface-2); border-radius: var(--radius-sm); box-shadow: inset 3px 0 0 var(--ink); }` across the full row width, with no `border-left`.

### COMP-25 · Low · Too many control heights
- **What's wrong:** measured heights are 24 (tertiary), 28 (rail chips and flags), 32 (map cells), 36 (fchips, Save), 40 (exam tiles), 44 (buttons, inputs), 48 (choice rows, sheet tiles), 52 (finder search), 56 (mini choice tiles) and 60 (specimen tiles). Neighbouring controls on the same page don't line up: the finder's 52 px search box sits beside 36 px chips and 44 px selects.
- **Benchmark:** exemplars line 106: 32–40 px for normal desktop buttons, 44–48 px for the main CTA and phones. Linear uses two sizes (32, 44) and Vercel two (32, 40).
- **Fix:** four sizes. `--h-sm: 32px` (chips, cells, inline toggles, with a 44 px hit area via `::before` on touch), `--h-md: 44px` (buttons, inputs, selects, search), `--h-lg: 48px` (answer choices, sheet tiles), `--h-xl: 56px` (phone action bar).

### COMP-26 · Low · Thin search empty state
- **Where:** `/problems`, search "zzqqxxnotaword" (`finder-empty-1280-light.png`). The empty state is one centred line: "No problems match. Reset the filters". It doesn't say what was searched or which filters are on, and the sidebar still says "3,846 problems".
- **Fix:** "No problems match **"zzqqxxnotaword"** in AMC 8, AMC 12, AIME." then two buttons, *Clear search* (secondary) and *Reset filters* (tertiary). Update the count to "0 problems".

### COMP-27 · Low · A hairline cuts the ⋯ button in the phone exam header
- **Where:** `/exams/amc10/2025a` timed, 375, light and dark (`exam-running-375-light.png`, `exam-menu-375-dark.png`). A 1 px vertical line sits on the right edge of the 44 px ⋯ circle at x = 359.
- **Fix:** check `.sheet-header`'s sticky background or shadow on its right edge. `box-shadow: 0 1px 0 var(--line-strong)` should be bottom-only, and the header needs `padding-right: 0` and `overflow: visible`.

---

## 3. Proposed component system

### 3.1 Tokens to add or change (`tokens.css`)
```css
:root {
  --h-sm: 32px; --h-md: 44px; --h-lg: 48px; --h-xl: 56px;
  --ring: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent);
  --btn-disabled-bg: var(--surface-2);   /* light #efede8, dark #26292f */
  --btn-disabled-ink: var(--ink-4);      /* decorative; disabled is exempt from 1.4.3, keep ≥ 2.5:1 anyway */
  --toggle-on-bg: var(--accent-wash);    /* #eceffb / dark #232a4a */
  --toggle-on-ink: var(--accent);        /* #2d46b9 on wash 6.81:1; dark #8fa2f5 on #232a4a ≈ 6.0:1 */
  --toggle-on-ring: inset 0 0 0 1.5px var(--accent);
}
```

### 3.2 Buttons (one component, five variants)

| Variant | Fill / text | Border | Use | Heights |
|---|---|---|---|---|
| primary | `--action` / `--on-action` | none | One per view: Submit, Start, Finish, Submit sheet | 44 (48 in the phone bar) |
| secondary | `--surface-2` / `--ink` | none (hover: inset 1 px `--line-strong`) | Show solution, Fill in untimed, Next question, Keep working | 44 |
| tertiary | transparent / `--accent` | none, underline on hover | Inline actions (Try again, Go to first blank, Reset filters) | 24 inline, 44 in bars |
| danger | `--danger-wash` / `--danger` | none | Clear the sheet (keep as is) | 44 |
| icon | `--surface-2` circle / `--ink` | none | ←, →, ⋯, ✕, flag | 44 × 44 |

- **States, all variants:** hover = one step darker (`--action-hover`, `--surface-hover`). Pressed = `--action-press` plus `transform: translateY(1px)` (reduced motion: none). Focus = `--ring`. Disabled or `aria-disabled` = `--btn-disabled-bg` / `--btn-disabled-ink`, no border, `cursor: not-allowed`. Loading = label swaps ("Checking…") at a fixed `min-width` plus a 14 px spinner (keep the current behaviour).
- **Always:** `white-space: nowrap; flex-shrink: 0;`. Labels must fit; at narrow widths, stack the buttons (`flex-direction: column`) rather than wrap the text.
- **Outline buttons are retired.** An outline means only "toggle off".

### 3.3 Toggles, chips and tabs
- **Toggle off:** `--surface` fill, 1 px `--line-strong` ring, `--ink-2` text, height `--h-sm`, pill.
- **Toggle on:** `--toggle-on-bg`, `--toggle-on-ink`, `--toggle-on-ring`, with a leading 14 px check on multi-select chips. Applies to filter chips, *Flag* (then labelled "Flagged" with a filled flag), *Save* (then "Saved" with a filled bookmark) and *I don't know*.
- **Segmented control (theme, timed / untimed):** off as above. Selected = `--surface` fill plus `--shadow-1` (the original `components.css:3860` rule; drop the ink-fill override at `:3977`). Focus = `--ring` on top of that.
- **Tabs (`role=tab`):** text 14 px w500 `--ink-2`; selected = `--ink` with a 2 px `--accent` underline, matching the top nav. No pill.
- **Tags (non-interactive):** plain 13 px `--ink-2` text joined by " · ". Never pill-shaped.

### 3.4 Answer choice (MC tile and row) state table

| State | Fill | Border / ring | Letter badge | Mark |
|---|---|---|---|---|
| idle | `--surface` | 1 px `--line` plus `--shadow-1` | 1.5 px `--ink-3` outline | — |
| hover (pointer) | `--surface` | 1 px `--line-strong` | — | — |
| focus | — | adds `--ring` | — | — |
| selected | `--surface` | inset 1.5 px `--ink` | **filled `--ink`, white letter** | — |
| tried (first miss) | `--wrong-wash` | 1.5 px **dashed** `--wrong` | `--wrong` outline | `cross` 16 px badge inside the corner |
| wrong (final) | `--wrong-wash` | 1.5 px solid `--wrong` | filled `--wrong` | `cross` |
| correct | `--correct-wash` | 1.5 px solid `--correct` | filled `--correct` | `check` |
| revealed answer (not chosen) | `--surface` | 1.5 px solid `--correct` | `--correct` outline | `check` |
| disabled after resolve | `--surface` at 100 % | `--line` | `--ink-4` | — |

This keeps Khan's rule: selection is ink, feedback is colour plus glyph, never colour alone. It also takes blue off the selection, so *correct* (blue) and *focus* (blue) are the only blue cues, and a selected-and-focused tile reads as ink plus ring.

### 3.5 Inputs
- **Text, number, search, select, textarea:** height `--h-md` (search too: 44, not 52). Radius `--radius-sm` (8) for all; the search box drops from r = 12 to 8. 1 px `--line-strong`; focus = `--ring` (the border colour doesn't change). Invalid = 1.5 px `--danger` plus a `.field-error` line below with a `cross` icon and `aria-describedby`.
- **AIME field:** 3ch-wide monospace digits as now. Validate rather than filter (COMP-17).

### 3.6 Surfaces: cards, dialogs, sheets, menus, and nested radii
- **Rule:** inner radius = outer radius − inset, rounded to a token, never larger than the outer.

  | Container | Radius | Padding | Inner controls |
  |---|---|---|---|
  | Card | `--radius-lg` 16 | 24 | radius ≤ 12 (choice tiles 12 ✓, banners 12 ✓, inputs 8 ✓) |
  | Dialog | 16 | 24 | buttons as above |
  | Bottom sheet | 16 on top corners only | — | drag handle 36 × 4 px `--line-strong` (missing today) |
  | Menu popover | 12 | 4 | items r = 8 with 4 px inset (today the items are r = 4 at a 0 inset; the last item has a bottom-only radius) |

- **Shadows:** `--shadow-1` for resting cards, `--shadow-2` for menus and the FAB, `--shadow-3` for dialogs only. Cards on hover: `--shadow-2`, no transform (already the case).
- **Close:** every dialog and sheet gets the same 44 px icon ✕ button in the top-right. Keep the footer *Cancel* where the dialog asks a question.

### 3.7 Icons
- One SVG sprite: 20 px box, 1.75 px stroke, `stroke-linecap: round`, `currentColor`.
- Sizes: 16 px inline in text, 20 px in buttons.
- Status glyphs `check` / `cross` / `dash` come only from the sprite; no Unicode ✓ ✕ ⊗ ✗.

### 3.8 Feedback and notices
- **Result line:** one line, two at most. Glyph plus bold lead ("Not (A).") plus rest. On desktop it is a 12 px-radius wash banner below the action row. In the phone bar it is two-line clamped, 14 px.
- **Inline confirm** (reveal answer or solution): keep the current wash panel with primary plus *Cancel*. It is a good pattern.
- **Modal confirm** (submit, finish, clear): keep, with the safe action first.
- **Loading:** buttons show "Checking…" at a fixed width. Panels show a 2 px indeterminate bar. Chat shows three dots. Reduced motion → static "Loading…".
- **Empty states:** a heading line ("No problems match …"), one sentence, one or two actions.

### 3.9 Phone action bar
- 56 px tall plus the safe-area inset.
- Left: chat FAB slot, 44 px, which reverts to the corner when the bar scrolls away (COMP-05).
- Middle: status or result, two-line clamp.
- Right: primary action at a fixed width of 144 px.
- The bar's background matches the card it belongs to (`--surface` inside cards, `--paper` on the page). Today the specimen's bar is a beige band across a white card (`home-spec-wrong-375-light.png`).

---

## 4. Keep (survives any redesign)

1. **Token discipline.** Every `border-radius` but two uses a token, there are only 4 radius steps plus the pill, and colours come from paired light and dark tokens.
2. **44 px targets** on nearly all buttons, nav links and sheet tiles. Rail flags (28) and chips (36) still meet 2.5.8.
3. **The double focus ring on choice cards** (paper gap plus accent), plus the `html[data-kbd]` fallback and the forced-colours rules.
4. **Inline reveal confirmation** ("This counts as viewed…" with *Show the answer* / *Cancel*) instead of a modal (`home-spec-revealconfirm-1280-light.png`).
5. **Confirm dialogs:** short title, counts in the body, safe action first. The danger variant uses a tinted fill, not solid red (`exam-clear-confirm-375-light.png`).
6. **"Checking…" keeps Submit's width** and shows a spinner (`prob-grading-loading-1280-light.png`). Double-tap protection.
7. **The phone exam bar** (*← Prev*, *Q n/25 · k blank* chip, flag, *Next →*) and the *All questions* sheet with 48 px tiles (`exam-sheet-open-375-light.png`).
8. **The AIME rail with inline fields:** answering straight from the rail is excellent for a 3-hour exam.
9. **The chat panel's structure:** side panel from 840 px, bottom sheet on phones, starter chips, *Send* → *Stop*, the disclaimer under the input, and focus returning to the FAB on Esc.
10. **The Save toggle semantics:** `aria-pressed`, the label switches to "Saved", the icon fills. Keep these and restyle per §3.3.
11. **The theme segmented control** as a pattern, once the focus bug is fixed.
12. **Results "rework" actions:** *Rework mistakes (1)* / *Review skipped problems (23)* with counts in the labels.

---

## Appendix: notes for other lenses (outside components; not scored)
- **Math:** "parallel to $\overline{AB}$**.**" puts the period at the start of the next line on `/p/amc10-2025a-10` at 1280. Needs a no-break join between math and the punctuation after it.
- **Chat:** the tutor answered "hi" with a 👋 emoji and a generic greeting.
- **Housekeeping:** every script closed its own browser. Two `msedge.exe` processes were running at the end (PIDs 27028 and 13888, 48 MB and 10 MB). I couldn't confirm whether they were leftover headless instances or the user's own Edge, and the check on their command lines was refused, so I left them alone. I started no server and opened no ports.
