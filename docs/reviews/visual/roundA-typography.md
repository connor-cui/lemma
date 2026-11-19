# Round A re-review: typography

Lens: typefaces, scale and ratios, weights, line length and leading, math against text, numerals, small text, hierarchy built from type.
The current `apps/web/dist` was served with wrangler on 127.0.0.1:5010 (no rebuild). I measured with Playwright Chromium: computed styles for every visible text node in `main`, `document.fonts`, and bounding boxes. Viewports were 390×844, 768×1024, 1280×800 and 1440×900, in light and dark.
States covered: home; `/p/o-0001` idle, selected, after a miss, solved and with the solution open; `/p/o-0002` (AIME); `/p/o-0005` (figure choices); the exam idle, running, at the confirm dialog and graded; the bank, `/exams`, `/about/difficulty` and `/settings`.
Screenshots are in `docs/reviews/visual/shots/roundA-typography/` and are named `<state>-<device>-<scheme>.png`. Detail crops at 2× are `crop-*@2x.png`.

## 1. Verdict: 7.5/10 (was 5/10)

The redesign closes every Critical and Major item from the first round. The scale now has a top. The landing H1 is Source Serif 4 at 56/60 with −0.02em tracking (3.5× the 16 px body), page titles are 40/44, and the score is 72/72 tabular with "out of 150" sitting on the same baseline. Weight discipline is real: on every page and state I measured, every text node is 400, 500 or 600. There is no synthetic 700 or 900, and Plex Sans 500 is loaded. Every element of 28 px or more has negative tracking, and the 12–13 px sizes now appear only in the exempt roles (overlines, captions, ticks, kbd).
It reads as a designed product now and no longer as a documentation page. Three things keep it below 8:
- The pacing chart is still typographically broken: the tick labels collide with the data markers, and the axis title sits 1 px under the ticks.
- The landing H1 is forced to 4 lines by a 14ch cap.
- A handful of finish issues: stacked fractions in choices, wrapped uppercase table heads, a 2 px baseline step in the figure-link row, and a 15 px timer that has no more presence than a button label.

## 2. First-round items: status

| ID | Sev. | Status | Measured now |
|---|---|---|---|
| TYPO-01 Scale has no top | Critical | **Fixed** | Landing H1 is 56/60 at ≥1024, 44/48 on tablet and 36/40 on phone (`home-*-light.png`). Page H1s are 40/44 at ≥1024, 32/36 on tablet and 28/32 on phone (`bank-laptop-light.png`, `exams-laptop-light-2x.png`). h2 is 24/32 (21/28 on phone) and h3 19/24. Display ÷ body is 3.5 on desktop and 2.25 on phone, which meets §8.1-1. The `/p` H1 is 24/32 at 1280 and 21/28 on phone, which meets §8.1-2. |
| TYPO-02 Score set like a heading | Critical | **Fixed** | `.score-num` is 72/72, 600, −2.16 px (−0.03em), tabular on desktop, 64 on tablet and 56 on phone. `.score-of` is 21/28 400 `--ink-2`, and its baseline matches the numeral's (`crop-score@2x.png`). The summary is 16/24. The score is now the largest object on the page (`exam-graded-laptop-light.png`). |
| TYPO-03 Weight as the only tool, 600 everywhere | Major | **Fixed** | Plex 500 is loaded. On a running exam, 600 nodes fell from 208 to 15 (the timer, the chosen bubbles and the button). Row numbers and bubble letters are 15/500 `--ink-2`. The choice letter is 500 at rest and 600 only when filled. The AIME second label is gone, and its hint is `small` `--ink-3`. The legend is now an overline. |
| TYPO-04 Small text dominates, 11 px ticks | Major | **Fixed** (one residue) | No content node in `main` is under 14 px outside the exempt roles. Bank cells are 14/20 and the title cell 15/500. The smallest is 12 px (overlines, `th` heads, strip glyphs, kbd), and nothing is under 12. Residue: the pacing axis title still sits 1 px below its ticks (8 px required). See RA-TYPO-01. |
| TYPO-05 Body 15 px | Major | **Fixed** | `body` is 16/24. `.t-prose` is 17/26 at ≥1024 (feature cards). The lede is 21/28 on desktop and 19/28 on phone. |
| TYPO-06 No tracking | Major | **Fixed** | Display −0.02em, title −0.02em, h2 −0.012em, score −0.03em, wordmark −0.01em. The ≥28 px-without-negative-tracking count is 0 across all 86 recorded states (§8.1-5). |
| TYPO-07 Faux bold | Minor | **Fixed** | 0 nodes outside {400, 500, 600}. `strong` computes to 600, including "(B)" in the result line. |
| TYPO-08 Underlines everywhere | Minor | **Fixed** | Nav, breadcrumb and footer links are `--ink-2` with no underline. In-prose links use a 45 % `currentColor` underline. Actions are tertiary buttons with no underline. |
| TYPO-09 Wordmark = nav text | Minor | **Fixed** | "Lemma" is Source Serif 4 600, 19/24 (17 on phone), −0.01em, against 15/500 nav. |
| TYPO-10 Global tabular-nums | Minor | **Fixed** | h1 `font-variant-numeric: normal`. Tabular on the timer, count, sheet numbers, score, `td`/`th` and SVG ticks. |
| TYPO-11 Mismatched heading line-heights | Minor | **Fixed** | Every role is a size/line-height pair. "Answer sheet" is 19/24 and no longer 17/30. |
| TYPO-12 Three faces in a choice, display fractions | Polish | **Not fixed** (out of scope by spec §3.2) | "27/2" is still a two-storey `\displaystyle \frac` (`crop-choice-fraction@2x.png`), so card B is 68 px against 56 px for the others. |
| TYPO-13 Fussy kbd hint | Polish | **Fixed** | kbd is Plex 12/16 500 on `--surface-2` with a hairline (`crop-kbd@2x.png`). |

None of the first-round Critical items reproduce.

## 3. New problems, worst first

### RA-TYPO-01 · Major · Pacing chart labels collide with the data and with the axis title
- **Where:** exam graded, all widths. `crop-pacing@2x.png`, `exam-graded-laptop-light-full.png`.
- **Measured at 1280:**
  - The x-tick labels are 13 px with top at y = 751.0.
  - The miss/correct markers on the zero line span y = 746.5–753.5, so they overlap the tick text by 2.5 px. The "1" tick (x = 890) sits under the first marker (x = 891) and the "5" tick (x = 938) under the fifth (x = 939).
  - The axis title "Problem number" has top 769.0 and the ticks have bottom 768.0, leaving a 1 px gap. Spec §3.18 and TYPO-04 ask for ≥ 8 px.
  - The y-axis "0" label sits on the same line as the x-axis.
  - Ticks are 13 px, against the 12 px `tick` role.
- **Benchmark:** Stripe's dashboard charts and Apple's Health/Fitness-style charts keep tick labels clear of the plot by an 8–12 px gutter. Axis titles are dropped and moved to the caption, which this page already has ("When you entered each answer, in minutes…").
- **Fix (`apps/web/src/islands/PacingChart.tsx`):**
  - Move the x-tick baseline to `plotBottom + 8 + 12` (cap height clear of markers of radius ≤ 4).
  - Delete the "Problem number" SVG `<text>` and add "x: problem number, y: minutes" to the caption.
  - Otherwise place it at `tickBaseline + 8 + 12`.
  - Set tick `font-size` to `var(--fs-tick)` (12).
  - Offset the y-axis "0" label to `plotBottom - 4` with `dominant-baseline: auto`, or omit "0" on y. Note that "0" on x is not drawn.

### RA-TYPO-02 · Minor · The landing H1 is capped at 14ch, so it always wraps to 4 lines
- **Where:** home, every width. `home-laptop-light.png`, `home-phone-light.png`, `crop-home-h1@2x.png`.
- **Measured:**
  - `max-width` computes to 428.8 px at 56 px. That leaves 4 lines × 60 = 240 px of headline ("Past AMC and / AIME exams, / graded and / timed.") inside a 544 px text column.
  - On phone the cap is 276 px against 358 px available, so it is also 4 lines (160 px). The last line is the one word "timed."
  - `text-wrap` is `wrap`.
  - On phone the 4-line H1 pushes the CTAs to y = 420. That still passes §8.4-19, but it costs a line of specimen.
- **Benchmark:** Apple's product heroes run 2–3 lines and balance them ("text-wrap: balance" on apple.com headlines). Linear's 64 px H1 is 2 lines at ~18–20ch. Brilliant's is 2 lines.
- **Fix (`apps/web/src/styles/landing.css`):** `.landing-h1 { max-width: 18ch; text-wrap: balance; }`. That gives 3 lines on desktop ("Past AMC and AIME / exams, graded / and timed.") and 3 on phone, saving 60 and 40 px. `text-wrap` is static CSS, so the CSP is unaffected.

### RA-TYPO-03 · Minor · The running-exam timer has the same voice as a button label
- **Where:** exam running, sheet header. `crop-sheet-header@2x.png`.
- **Measured:** the timer "1:14:59" is 15/20/600 tabular, the same size and weight as "Submit sheet" beside it, with "7/25 done" at 14/400. The only clock on a 75-minute exam is the smallest bold on the screen next to the 72 px score that follows it.
- **Benchmark:** Apple's Clock and Timer UI use the numeral as the hero. Exam UIs such as Bluebook give the timer ~18–20 px with a hide toggle. Duolingo's timed challenges use ~20 px semibold numerals.
- **Fix (`apps/web/src/styles/components.css`, `.sheet-timer`):** `font-size: var(--fs-h3); line-height: var(--lh-h3); font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: 0` (17/24 phone, 19/24 desktop). It fits in the 56 px header. No colour change, per §3.8.

### RA-TYPO-04 · Minor · Stacked fractions in answer choices (carry-over of TYPO-12)
- **Where:** `/p/o-0001` choice B, the landing specimen. `crop-choice-fraction@2x.png`.
- **Measured:** `\displaystyle \frac{27}{2}` renders 2 lines tall. Card B is 68 px against 56 px for A/C/D/E, and the numeral "27" sits 10 px above the badge letter's centre.
- **Fix:** this is the content/render owner's call (spec §3.2). In `packages/render`, render mc choice values without `\displaystyle` (text-style `\frac`, or `\tfrac`), so values share one baseline at the 56 px card height. It is flagged so it isn't lost, and it doesn't count against WP-A/WP-B.

### RA-TYPO-05 · Minor · Uppercase overline table heads wrap in narrow columns
- **Where:** exam graded, "Pacing as a table" (`crop-pacing-table@2x.png`), and the running-exam Topics table.
- **Measured:** the `th` cells use the overline treatment (12/16, 500, +0.06em, uppercase). In the 352 px aside, "ENTERED / AT", "TIME SINCE / PREVIOUS ENTRY" and "ENTRY / ORDER" each break onto 2 lines (header row 49 px). Tracked caps across a line break read as shouting.
- **Fix (`components.css`):** `th { white-space: nowrap }` for `.num` heads, and shorten the copy to "At", "Gap", "Order" with `abbr title`. Alternatively keep `th` in sentence case: `small` 500 `--ink-2` with no transform. Overline caps should stay one line by construction.

### RA-TYPO-06 · Polish · A 2 px baseline step in the figure-link row
- **Where:** `/p` under every plate, all widths. `crop-figure-links@2x.png`.
- **Measured:** "Enlarge figure 1" (a `button.btn-tertiary`, `display: flex`) and "Description of figure 1" (a `summary`, `display: list-item`) are both 14/20 500 with top = 622. The flex button centres its text in its 24 px box, though, while the summary sets it on the line box, so the baselines differ by about 2 px.
- **Fix:** `.plate-actions { display: flex; align-items: baseline; gap: var(--sp-4) }` and `.plate-zoom { display: inline-flex; align-items: baseline }`. Alternatively give both `line-height: var(--lh-small)` and `padding-block: 2px`.

### RA-TYPO-07 · Polish · Lede leading is tight at 21 px
- **Where:** landing, `/problems`, `/exams` ledes at ≥1024 (`bank-laptop-light.png`, `exams-laptop-light-2x.png`).
- **Measured:** 21/28 is a ratio of 1.33. The ledes run 2–3 lines at 544 px (about 60 characters).
- **Benchmark:** Apple's 21 px intro copy is set ~21/29–30 (1.38–1.43). Brilliant sets its lede at 18/27 (1.5).
- **Fix (`tokens.css`):** `--lh-lede: 32px` at ≥1024 (1.52), and keep 19/28 below.

### RA-TYPO-08 · Polish · Mini difficulty curve: the labels crowd each other
- **Where:** `/p` "About this problem" (`p1-solution-laptop-light-full.png`, y ≈ 1355–1500).
- **Measured:** the "This problem" marker label (12/500) sits directly under "All problems · 45" with ~1 px between their boxes, and the marker line passes through it. The position rows "#1 #15 #25" and "#1 #8 #15" are 12 px with no column alignment to the ticks above.
- **Fix (`DifficultyCurve.astro`):** place the marker label above the plot top with ≥ 4 px clearance, or put it inside the plot to the right of the marker line (`text-anchor: start`, x + 4). Right-align the row labels ("AMC 10", "AIME") in a fixed 64 px gutter.

## 4. Proposed system adjustments

The §2.2 type system is right, and I would keep it as shipped. The only token deltas:

| Token | Now | Proposed | Why |
|---|---|---|---|
| `--lh-lede` (≥1024) | 28px | **32px** | RA-TYPO-07 |
| `.landing-h1` max-width | 14ch | **18ch + `text-wrap: balance`** | RA-TYPO-02 |
| `.sheet-timer` | `ui` 15/20 600 | **`h3` 17/24 → 19/24, 600, tabular** | RA-TYPO-03 |
| Pacing ticks | 13px, 1 px to axis title | **`tick` 12/16; ticks ≥ 8 px below markers; axis title removed to caption** | RA-TYPO-01 |
| `th` (overline) | wraps | **`white-space: nowrap` or sentence-case `small` 500** | RA-TYPO-05 |
| `h2`, `h3`, `p`, `li` | none | **`text-wrap: pretty`** on `.t-prose`, `.t-lede` and card copy | Removes one-word last lines ("used.", "timed.") such as "Timed, 0 / minutes used." in the score block |

## 5. Keep

- **The role-token system** (`--fs/--lh/--tr-<role>` and the `.t-<role>` classes). It is what made this round measurable, and §8.1 now passes in every state I recorded.
- **The serif display and wordmark against the Plex UI.** It gives the brand a booklet voice without a third family, and it reuses the statement serif.
- **The score block:** 72 px tabular numeral, baseline-aligned 21 px "out of 150" in `--ink-2`, and 16 px summary.
- **The weight ladder:** 400 text, 500 labels/letters/nav, 600 headings, the primary action and chosen states. Chosen bubbles and letters going 500 → 600 when filled is a nice touch.
- **Statement typography:** Source Serif 20/32 at ≥1280 and 18/28 on phone, 66 characters per line at 1280 and 41 on phone, with KaTeX at 22 px over 20 px text (1.1em). x-heights still match, and inline math doesn't disturb the leading even with `\overline` and `\triangle`.
- **The overline as group label** ("YOUR ANSWER", "SOLUTION", "ORIGINAL PROBLEM 1", bank facets). It is used sparingly and always on one line, except the `th` case above.
- **Quiet chrome:** nav, breadcrumb and footer in `--ink-2` with no underline, and the 45 % underline for in-prose links.
- **Dark mode:** the same sizes. Serif 400 on `#15161a` shows no halation at 18–20 px (`p1-solved-laptop-dark.png`, `p1-idle-phone-dark.png`).
