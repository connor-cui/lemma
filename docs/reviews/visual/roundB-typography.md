# Round B (final) re-review: typography

Lens: typefaces, scale and ratios, weights, line length and leading, math against text, numerals, small text, hierarchy built from type.

**Method.** I served the current `apps/web/dist` with wrangler on 127.0.0.1:5110 (no rebuild) and drove it with Playwright Chromium.
- **Viewports:** 390×844, 768×1024, 1024×768, 1280×800 and 1440×900, each in light and dark (`colorScheme`).
- **Theme setting:** I also used Settings → Appearance: *Dark* on a light system and *Light* on a dark system.
- **States:** home; `/p/o-0001` idle, after a miss, solved and with the solution open; `/p/o-0002` (AIME); `/p/o-0005` (figure choices); the exam idle, running (7 answers), at the confirm dialog and graded, with the pacing table open; `/problems`, `/exams`, `/about/difficulty`, `/about/sources` and `/settings`.
- **Measurements:** I recorded computed styles for every visible text node in `main` across 135 page states, plus targeted geometry (pacing chart, table heads, baselines, the AIME field).

Screenshots are in `docs/reviews/visual/shots/roundB-typography/` and named `<state>-<device>-<scheme>.png`. Two-times detail crops are `crop-*@2x.png`, and the theme-setting shots are `theme-*.png`.

## 1. Verdict: 8/10 (round 0: 5, round A: 7.5)

The type system is now finished, not just correct.
- **Round A fixes:** the pacing chart is legible, with 12 px ticks 8.5 px clear of the markers and no axis title. The hero is 3 balanced lines. The timer has a voice (19/24 600 tabular). Ledes breathe at 21/32. Every page H1 is now Source Serif 600, which gives the product a consistent booklet voice from the landing page to the settings page.
- **§8.1 holds in every state I recorded.** There are zero ≥ 28 px elements without negative tracking, and no synthetic weights. The only 700 is KaTeX's real `KaTeX_Main-Bold` for `\textbf{(B)}`. Nothing in content is below 14 px outside the overline, caption, tick and kbd roles.
- **Why it is not a 9:**
  - A stray red "✕" glyph sits under every empty AIME field before the student has typed anything. That is a state signal shown at the wrong time, and it is the most visible defect left.
  - On `/p` the serif H1 and the sans h2 are the same 24 px, so the section head looks larger than the page title.
  - Small finishing points remain: table heads still wrap, the inline difficulty badge drops off the baseline, and the levels list on the difficulty page has an inverted hierarchy.

The light and dark themes, including the new manual theme choice, use identical metrics. Serif 400 at 20 px on `#15161a` shows no halation, so no weight compensation is needed.

## 2. Round-A items: status (measured in the running site)

| ID | Sev. | Status | Measured now |
|---|---|---|---|
| RA-TYPO-01 Pacing labels collide | Major | **Fixed** | The x ticks are 12 px with top at y = 1011.0. The markers end at 1002.5, so the gap is **8.5 px**. There is no "Problem number" text; the caption says "across, the problem number; up, minutes from the start". The y "0" (985–1000) sits left of the axis start (x 882) and is lifted off the x-axis line. The y ticks are 12 px. See `crop-pacing-1280@2x.png` and `crop-pacing-390@2x.png`. |
| RA-TYPO-02 Landing H1 4 lines | Minor | **Fixed** | `max-width` is 551 px (18ch at 56) with `text-wrap: balance`, giving **3 lines** at every width: "Past AMC and / AIME exams, / graded and timed." That is 180 px at 1280 and 120 px at 390. See `home-laptop-light.png`, `home-phone-light.png` and `crop-home-h1-*@2x.png`. |
| RA-TYPO-03 Timer voice | Minor | **Fixed** | `.sheet-timer` is 19/24 600 tabular at 1280 and 17/24 at 390, against 15/600 for "Submit sheet" and 14/400 `--ink-2` for "7/25 done". See `crop-sheet-header-*@2x.png`. |
| RA-TYPO-04 Stacked fraction in choices | Minor | **Not fixed (deferred to render owner)** | Choices are still wrapped in `\displaystyle`, so B "27/2" makes its card 70 px against 64 px for the other cards (66 px against 64 px on phone). See `crop-choice-fraction@2x.png`. Also see RB-TYPO-07: the solution does the opposite. |
| RA-TYPO-05 Table heads wrap | Minor | **Partly fixed** | The heads are now sentence case 14/20 500 `--ink-2`, so the shouting caps are gone. In the 352 px aside they still wrap: "Entered / at", "Time since previous / entry" and "Entry / order", with a 57 px header row. See `exam-graded-laptop-light-full.png` and RB-TYPO-03. |
| RA-TYPO-06 Figure-link baseline step | Polish | **Fixed** | "Enlarge figure 1" and "Description of figure 1" text boxes both measure top = −435.0 and bottom = −417.0, so there is no step. |
| RA-TYPO-07 Lede leading | Polish | **Fixed** | 21/32 at ≥ 1024 (ratio 1.52) and 19/28 below. |
| RA-TYPO-08 Mini-curve crowding | Polish | **Partly fixed** | "This problem" now has its own row above the bars (y 342–360 against the heading at 316–334) with clearance. The row labels "AMC 10" and "AIME" are still right-aligned under the "10" tick, so the right edge reads "10 / AMC 10 / AIME". See `crop-mini-curve@2x.png` and RB-TYPO-06. |
| `text-wrap: pretty` | — | **Done** | Computes on `.t-prose`, `.t-lede`, card meta and notices. |

§8.1 acceptance, re-run:
1. **Pass.** Display ÷ body is 3.5 (56/16) and 2.25 on phone.
2. **Pass.** The `/p` H1 is 24 (21 on phone); other H1s are 40/44 (32 on tablet, 28 on phone); the score is 72 (56 on phone).
3. **Pass in substance.** The only < 14 px nodes outside the exempt selectors are `legend` elements styled as overlines without the `.t-overline` class: "Your answer" and the bank facets "Contest", "Difficulty" and so on. Add the class so the e2e selector matches what the eye sees.
4. **Pass.** Only 400, 500 and 600 come from the site faces. The one 700 is KaTeX bold, which is a real face and is loaded.
5. **Pass.** 0 of 135 states have a ≥ 28 px element without negative tracking.
6. **Pass.** h1 is `normal`; the timer, score, row numbers and table cells are tabular.

## 3. New problems, worst first

### RB-TYPO-01 · Major · A red "✕" appears under every empty AIME field before any input
- **Where:** `/p/o-0002` (and every `int_0_999` problem), idle, all widths and both themes. See `crop-aime-field-idle-1280@2x.png`, `crop-aime-field-idle-390@2x.png` and `p2-aime-laptop-light.png`.
- **Measured:**
  - `p.field-error#answer-o-0002-err` is empty but has `display: block`, an 11 × 20 box, and `::before { content: "✕ " }` in `--danger`.
  - So on a fresh page a lone red ✕ sits between the field and its label "A whole number from 0 to 999".
  - This pushes the label and hint down 20 px.
  - It tells a student they are wrong before they have typed.
- **Benchmark:** Stripe Checkout and Apple ID forms render no error glyph until there is an error message: the icon and the text are one unit.
- **Fix (`apps/web/src/styles/components.css`):**
  ```css
  .field-error:empty { display: none; }
  /* or scope the glyph: */
  .field-error:not(:empty)::before { content: "✕ "; }
  ```
  `aria-describedby` can keep pointing at the empty node; an empty description is ignored. Add an e2e check that the error box on idle `/p/o-0002` has height 0 or `display: none`.

### RB-TYPO-02 · Minor · On `/p`, the section h2 looks larger than the page H1
- **Where:** `/p/*` "About this problem", all widths. See `p1-solution-laptop-light-full.png` and `p2-aime-laptop-light.png`.
- **Measured:**
  - The H1 "Original problem 1" is Source Serif 4 600, 24/32.
  - The h2 "About this problem" is IBM Plex Sans 600, 24/32.
  - Same size, but Plex's x-height (~0.52 em) is about 9 % taller than Source Serif's (~0.475 em), and Plex 600 is darker, so the h2 reads as the bigger head.
  - On phone the result is the same: both are 21/28.
  - The H1 was moved to the serif face in round A (RA-BRAND-02) without demoting the `/p` h2s, which the spec's `/p` exception ("H1 uses h2 size") had assumed.
- **Benchmark:** Khan Academy exercise pages and Brilliant lessons keep a page title one clear step above in-page section heads (≥ 1.2×) or move the section heads to a label role.
- **Fix (`apps/web/src/pages/p/[slug].astro` and `components.css`):** on `/p` only, set the section heads (`About this problem` and the like) with the `h3` role:
  ```css
  .problem-page h2 {
    font-size: var(--fs-h3);
    line-height: var(--lh-h3);
    letter-spacing: var(--tr-h3);
  }
  ```
  That gives 19/24 (17/24 on phone) and a 1.26× step under the 24 px H1. Alternatively use `t-overline` as the section label ("ABOUT THIS PROBLEM"), matching "SOLUTION" and "YOUR ANSWER" already on the page. I prefer the overline for consistency on this page.

### RB-TYPO-03 · Minor · Pacing table heads still wrap to two lines
- **Where:** exam graded → "Pacing as a table", 1280 and 390. See `exam-graded-laptop-light-full.png`.
- **Measured:**
  - The heads are 14/20 500 in a 352 px aside (358 px on phone). Three of the four heads wrap, with a single word on the second line ("at", "entry", "order").
  - The header row is 57 px against 41 px body rows.
  - The cells are only "0:00" and single digits, so the columns are as wide as the words force them to be.
- **Benchmark:** Apple Fitness and Stripe tables keep column heads to one line. They use short labels and a caption or `abbr` for the long form.
- **Fix (`apps/web/src/islands/PacingChart.tsx` or `ResultsView.tsx` and `components.css`):**
  - Rename the heads to "#", "At", "Gap" and "Order", with `<abbr title="Time since previous entry">Gap</abbr>`.
  - Add `th { white-space: nowrap }`.
  - Put the long definitions in the table `caption` (`small`, `--ink-2`).

### RB-TYPO-04 · Minor · The inline difficulty badge drops off the text baseline
- **Where:** bank rows (`crop-bank-row@2x.png`), `/about/difficulty` "for example …" (`crop-difficulty-levels@2x.png`) and the `/p` difficulty line.
- **Measured:**
  - **Bank:** the "D ≈ 1.0" text box is 342.5–360.5, while the neighbouring "≈ #1" is 340.5–358.5, a **2 px** step on the same line.
  - **Difficulty page:** the badge starts at x 433, only **1 px** after "example" (ends at 432), and its text sits about 3 px below the sentence baseline. The sentence's final period then floats up beside it ("2.5·").
- **Benchmark:** Linear's inline status chips and GitHub's inline labels share the text baseline and keep a ≥ 0.25 em space before them.
- **Fix (`apps/web/src/components/DifficultyBadge.tsx` styles in `components.css`):**
  ```css
  .dbadge { display: inline-flex; align-items: baseline; gap: var(--sp-1); vertical-align: baseline; }
  .dmeter { align-self: center; }
  ```
  In prose, put a real space before the badge in the markup ("for example ⟨badge⟩.") and keep the period inside the same text run.

### RB-TYPO-05 · Minor · The "How sure we are" list on `/about/difficulty` inverts its hierarchy
- **Where:** `/about/difficulty`, all widths. See `difficulty-laptop-light.png` and `crop-difficulty-levels@2x.png`.
- **Measured:** each item stacks three runs:
  - the term ("Rough guess", 17/26 400 `--ink-2`);
  - a detail ("Based only on …", 14/20 400 `--ink-2`);
  - the main sentence ("Shown with ≈ and rounded to 0.5 …", 17/26 400 `--ink`).

  The term, which is what a reader scans for, is the quietest of the three. The 14 px middle line breaks the 17 px prose rhythm.
- **Benchmark:** Stripe Docs and Apple's support definition lists set the term in 500/600 `--ink` and the description in one prose run under it.
- **Fix (`apps/web/src/pages/about/difficulty.astro`):** use `<dl>`. Set `dt` to `t-prose` 500 `--ink` ("Rough guess"). Set `dd` to one `t-prose` 400 `--ink-2` paragraph that merges the detail and the sentence ("Based only on where it sits in the exam. Shown with ≈ and rounded to 0.5, for example …"). Use an 8 px gap between `dt` and `dd`, and 24 px between items.

### RB-TYPO-06 · Polish · Mini-curve row labels sit under the last tick
- **Where:** `/p` "About this problem" and the landing curve. See `crop-mini-curve@2x.png`.
- **Measured:**
  - "AMC 10" and "AIME" are right-aligned at x ≈ 470, directly under the "10" tick label, so the column reads "10 / AMC 10 / AIME".
  - "All problems · 45" (12/500) is indented 9 px from the chart's left edge (89 against 80).
- **Fix (`apps/web/src/components/DifficultyCurve.astro`):**
  - Put the row labels in a 64 px left gutter (`text-anchor: end` at x = gutter − 8), aligned with the "0" tick column.
  - Alternatively, prefix the first value ("AMC 10 #1 … #25") and drop the trailing label.
  - Start the heading at x = 0.

### RB-TYPO-07 · Polish · Fraction style is inverted between choices and solutions
- **Where:** `/p/o-0001` choices against the solution. See `crop-choice-fraction@2x.png` and `crop-solution@2x.png`.
- **Measured:**
  - The choices force `\displaystyle`, so "27/2" is two storeys and the card is 70 px.
  - The solution's displayed equation `[AEF] = 36 - 9 - \tfrac92 - 9 = \tfrac{27}{2}` uses text-style fractions, 26 px tall on a centred display line.
  - The large fractions sit where a single baseline is wanted, and the small ones sit where display size is wanted.
- **Fix:** this belongs to content and render (C15 hashes), and it pairs with RA-TYPO-04:
  - render choice values in text style (drop the `\displaystyle` wrapper in `packages/render`);
  - add a content lint (`packages/render/src/checks`) that warns on `\tfrac` inside display math.

### RB-TYPO-08 · Polish · A faint vertical line at the right edge of display math
- **Where:** the solution display equation and the `/p/o-0002` statement display. See `crop-solution@2x.png` (right edge) and `p2-aime-laptop-light.png` (x ≈ 710).
- **Measured:** a 1 px light-grey vertical stroke appears at the right edge of the `.math-display` box (`overflow-x: auto`) even when nothing overflows. It looks like a scroll-shadow or edge that is always drawn.
- **Fix (`components.css`):** draw the overflow cue only when the box actually scrolls. One option is the `background-attachment: local` shadow technique, whose cue vanishes when content fits. Another is a `.math-display[data-overflows]` class set at build time by measured width. The current always-on edge looks like a rendering glitch next to the math.

## 4. Proposed system (deltas only; keep §2.2 as shipped)

| Token / rule | Now | Proposed | Why |
|---|---|---|---|
| `.field-error` | glyph always drawn | `:empty { display: none }` | RB-TYPO-01 |
| `/p` section heads | `h2` 24/32 Plex (= H1 size) | `t-overline`, or `h3` 19/24 on `/p` only | RB-TYPO-02 |
| `th` in narrow tables | wraps | `white-space: nowrap`; short labels + `abbr` + caption | RB-TYPO-03 |
| `.dbadge` | flex, centred | `inline-flex; align-items: baseline; .dmeter { align-self: center }`; leading space in markup | RB-TYPO-04 |
| Definition lists (docs) | term `--ink-2` 400, detail 14 px | `dt` prose 500 `--ink`; `dd` prose 400 `--ink-2`, one run | RB-TYPO-05 |
| Overline legends | styled, no class | add `.t-overline` to `legend` so the §8.1-3 selector matches | acceptance hygiene |
| Mono | spec says transfer code only | also `.int-answer input` (Plex Mono 24/400, tabular digits); amend §2.2 | the AIME field uses it and it is right there |
| Choice math | `\displaystyle` | text style; display math uses `\frac` (content lint) | RA-TYPO-04 / RB-TYPO-07 (render owner) |

The rest of the scale stays exactly as it is: display 56/60, score 72/72, title 40/44, h2 24/32, h3 19/24, lede 21/32, statement 20/32, prose 17/26, body 16/24, ui 15/20, small 14/20, caption 13/16, tick, overline and kbd at 12/16. Tracking stays at −0.02, −0.03, −0.02, −0.012 and +0.06 em.

## 5. Keep

- **Serif H1s on every page,** with sans h2/h3/UI below them. The landing display, page titles, wordmark and statements now share one face, so the product reads as one booklet. Only the `/p` collision in RB-TYPO-02 needs care.
- **The role-token system** (`--fs/--lh/--tr-<role>` and the `.t-<role>` classes). It is the reason §8.1 can be asserted and why it passed in all 135 states I recorded.
- **The score block:** 72/72 tabular with −0.03 em tracking, "out of 150" at 21 `--ink-2` on the same baseline, and a 16/24 summary (`crop-score-block@2x.png`).
- **The timer at h3 size beside a 14 px count:** the clock is now the loudest thing in the sheet header without colour.
- **The pacing chart's typography:** 12 px tabular ticks, 8 px clear of the data, and the axis meaning in the caption.
- **Statement setting:** Source Serif 20/32 at ≥ 1280 and 18/28 on phone. KaTeX is at 1.1 em, and inline `\overline` and `\triangle` don't disturb the leading.
- **The weight ladder:** 400 text, 500 labels, letters, nav and bank titles, 600 heads, primary actions, status pills and chosen states.
- **The balanced 3-line hero** and `text-wrap: pretty` on prose and ledes.
- **Themes:** the manual Light/Dark/System choice changes colour only. Metrics are identical (`theme-dark-on-light-system-*.png`, `theme-light-on-dark-system-*.png`), and diagrams stay on the light plate.
