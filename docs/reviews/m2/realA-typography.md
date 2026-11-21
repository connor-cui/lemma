# Visual critique, real library: typography (realA)

Lens: typography. Build: `apps/web/dist` as served by wrangler on 127.0.0.1:5210, real library (16,8xx problems, 1,268 exams). Driven with headless Chromium at 1280×800 and 390×844, light and dark (dark on landing, an exam page and two problem pages). Every number below comes from `getComputedStyle` / `getBoundingClientRect` in the live page. Screenshots: `docs/reviews/m2/shots/realA-typography/`.

## 1. Verdict: 7/10

The type system from visual-spec §2.2 is really there and holds up on real content. The tokens resolve correctly at every width: display 56/60 at 1280 and 36/40 at 390, title 40/44 and 28/32, `/p` H1 24/32 and 21/28, statement 20/32 and 18/28. Only weights 400/500/600 occur, Plex Sans 500 is loaded, nothing ≥ 28 px goes without negative tracking, and timer and sheet counts use tabular figures. Real AMC, AIME, HMMT, BMT and IMO statements read calmly on `/p` at about 62–66 characters per line. What keeps the score below 8 is that the most-read surfaces don't render math the way `/p` does. On every exam start page, every running mock exam and every tournament round page, KaTeX comes out at **1.21em instead of 1.1em** because of stylesheet order. Numerals and variables then sit visibly larger than the serif around them ("45 miles" next to "18 miles"). Beyond that, the scale breaks at real-library size in a few places: contest chips wrap to two lines on phones, a punctuation mark lands at the start of a line on about 1 in 40 inline formulas, choice rows lose their shared baseline when a choice holds a fraction, and the counts have no thousands separators.

## 2. Problems, worst first

### TYPO-R01 · Major: KaTeX renders at 1.21em on exam and round pages (1.1em everywhere else)
- **Where:** `/exams/amc10/2023a`, `/exams/aime/2024i`, `/exams/amc12/2019b`, `/exams/hmmt/2023-february-geometry`, both before Start and in the running exam, at every width and in both themes. Shots: `amc10-2023a@1280.png`, `amc10-2023a@1280-running.png`, `amc10-2023a@1280-choices-zoom.png`, `hmmt-2023-geo@1280.png`.
- **Measured:** `.katex` font-size ÷ parent font-size is **1.210** on all four exam pages (24.2 px math in 20 px serif at 1280, 21.78 px in 18 px at 390). It is **1.100** on `/`, `/shuffle` and every `/p/*` page (22 px in 20 px). Cause: on exam pages the CSS order is `Base.css` then `katex.css`, while on `/p` and `/` it is `katex.css` then `Base.css`. `katex.min.css` sets `.katex{font:1.21em/1.2 …}`, which has the same specificity as the project's `.katex{font-size:1.1em}` (components.css:285), so the later file wins.
- **Effect:** in "Cities A and B are 45 miles apart … at 18 miles per hour" the 45 (math) is 21 % larger than the 18 (text). In AMC 10A #3, "less than 2023 are divisible by 5" shows the same jump. Single-letter variables tower over the x-height. Because 1.1 is the ratio that matches Source Serif 4's x-height (about 0.475) to KaTeX_Main's (about 0.431), 1.21 is simply wrong, not a matter of taste.
- **Benchmark:** the AoPS Wiki and Brilliant both size inline math so its x-height matches the body text. The spec itself (§2.2 statement row: "KaTeX 1.1em") is the benchmark here.
- **Fix:** make the override order-independent. In `apps/web/src/styles/components.css` change the rule to `.katex.katex { font-size: 1.1em; }` (or `:where(main) .katex`, `.statement .katex, .qp-choices .katex, .choice .katex`). Alternatively, import `katex/dist/katex.min.css` once in `apps/web/src/layouts/Base.astro` before `tokens.css` and drop the per-component imports in `ProblemStatement.astro`, `Specimen.astro` and `pages/shuffle.astro`. Add an e2e assertion: the katex/parent ratio is 1.10 ± 0.01 on `/exams/amc10/2023a`.

### TYPO-R02 · Major: phone contest chips on /exams wrap to two lines, and the row is 1,622 px wide
- **Where:** `/exams` at 390×844. Shot: `exams@390.png`.
- **Measured:** the `ul.segmented` inside `.segmented-phone` is 1,622 px wide, and `document.scrollWidth` is 1,622 against a 390 viewport, so the whole page scrolls sideways by 1,232 px. Chips with `white-space: normal` break "AMC 8", "AMC 10" and "AMC 12" into two lines (48 px tall, 66 px wide, 16 px/500), while "AIME" stays on one line (44 px). The control was built for 4 contests and now holds about 20.
- **Benchmark:** Apple's product-category scrollers and Linear's filter chips keep labels on one line (`nowrap`) inside a container that scrolls horizontally with snap, and the page itself never scrolls sideways.
- **Fix:** `apps/web/src/styles/landing.css`. Use `.segmented-phone { overflow-x: auto; scroll-snap-type: x proximity; overscroll-behavior-x: contain; }`, `.segmented-phone .segmented { display: flex; width: max-content; }` and `.segmented-phone .segmented a { white-space: nowrap; scroll-snap-align: start; }`. Better still, given 20 contests, replace it with a `<select>`-style jump or group the chips (AMC · AIME/Olympiad · Historic · Tournaments).

### TYPO-R03 · Minor (high frequency): punctuation orphaned at the start of a line after inline math
- **Where:** the landing hero specimen at 1280 ("…side length 6 / **.** Point E…", `landing@1280.png`); `/exams/aime/2024i` at 1280 ("$\frac{m\sqrt n}{p}$ / **,** where"); `/exams/hmmt/2023-february-geometry` at 1280 ("CA = 15 / **.** Suppose") and at 390 ("ABCDEF / **.**"); `/exams/amc10/2023a` at 390 ("3 / **?**"); `/exams/amc12/2019b` at 390 ("E / **;** point").
- **Measured:** a script checked each inline `.katex` immediately followed by `.,;:?!)` and whether the punctuation glyph starts a new line. Result: 1 of 41 to 46 such pairs per exam page, so about 2.5 %. Across 16k problems that is hundreds of visible orphans, and one of them is in the hero that every visitor sees first.
- **Cause:** `.katex` is an atomic inline (`white-space: nowrap`), so the line breaker treats the boundary between it and the following text node as a break opportunity.
- **Fix:** at build time in `packages/render/src/statement.ts` (KaTeX post-processing), wrap each inline `.katex` span together with any directly following run of `[.,;:?!)]+` in `<span class="nobr">…</span>`, and add `.nobr { white-space: nowrap; }` to `apps/web/src/styles/components.css`. This stays static, so it is CSP-safe.

### TYPO-R04 · Minor: choice rows on exam start pages lose a common baseline when a choice holds a fraction
- **Where:** `/exams/amc10/2023a` #2 at 1280 (`amc10-2023a@1280-choices-zoom.png`), and every list with `\frac` choices.
- **Measured:** `.qp-choices` is `display:flex; flex-wrap:wrap` with the default `align-items: stretch`. "(A) 1⁴⁄₅" grows to about 40 px tall, while "(B) 2" and "(D) 3" sit at the top of their boxes, so the letter labels jump about 8 px between neighbours. The labels are Plex Sans 16 px/600 and the values KaTeX at 19.4 px (1.21 × 16, see R01).
- **Fix:** add `align-items: baseline;` to `.qp-choices` in `apps/web/src/styles/m2.css` (around line 1082). Once R01 is fixed, the values drop to 17.6 px and sit closer to the 16 px labels.

### TYPO-R05 · Minor: counts have no thousands separators
- **Where:** `/problems` ("16816 problems", facet counts "(1307)", "(3413)", "(1751)"); `/shuffle` ("15860 problems", "1 of 15860 this round"); the `/p` curve ("All problems · 4395"). Shots: `problems@1280.png`, `shuffle@1280.png`.
- **Effect:** five-digit numbers in tabular Plex are hard to read at a glance. Every benchmark (Stripe dashboards, Khan Academy, Linear counts) groups them as 16,816.
- **Fix:** format with a shared `fmtCount = new Intl.NumberFormat('en-US')` in `apps/web/src/lib/` and use it in `islands/BankFilter.tsx`, `islands/Shuffler.tsx`, `components/DifficultyCurve.astro` and the facet count markup in `pages/problems/index.astro`. Keep `tabular-nums`.

### TYPO-R06 · Minor: missing space, "…problem numbers fall.All ratings…"
- **Where:** the difficulty legend on every `/p` page (`p-imo-2023-1@1280-full.png`, `p-aime-2012i-7@390-full.png`).
- **Cause:** in `apps/web/src/components/DifficultyCurve.astro:207-209`, the text "numbers fall." is followed by a `{…}` expression on a new line, and Astro drops the whitespace between them.
- **Fix:** write `numbers fall.{' '}{allRough ? …}`. On an IMO problem the legend also says "typical AMC 10 and AIME problem numbers" under an axis labelled AMC 10 / AIME; that copy should follow the contest.

### TYPO-R07 · Minor: repeated full-contest labels turn into a wall of identical type
- **Where:** `/exams/amc10/2023a` puts the overline "2023 AMC 10A #1 … #25" (12 px/500, +0.06em, 25 times) above each question. On `/exams/hmmt/2023-february-geometry` each problem gets an H2 "2023 HMMT February Geometry #n" (19 px/600, 10 times). On `/exams/ahsme/1985` (`ahsme-1985@1280.png`) there are 30 underlined accent links reading "1985 AHSME #n". The running exam shows "2023 AMC 10A #1" directly above "Question 1 of 25".
- **Effect:** the only part that changes, the number, is the last token. The eye has to read 20 characters of repeated prefix to find it, and the overline costs a 12 px text node per question (the 12 px floor is meant for group labels, not item labels).
- **Fix:** in `pages/exams/[contest]/[exam].astro`, label items "#1"/"Problem 1" in the `h3` role (17/19 px, 600, `tabular-nums`) and keep the full name in the `id` and `aria-label`. For AHSME and other statement-less lists, render a numbered `ol` with the number in `ui` 500 tabular and "Open problem ›" as the link, not a 30-row stack of underlined accent text. In the running exam (`islands/AnswerSheet.tsx`), drop the overline above "Question n of N".

### TYPO-R08 · Minor: two hints, both starting with "*", under every AIME and free-answer field
- **Where:** `/p/aime-2012i-7` at 390 shows "A whole number from 0 to 999" and then "* Answer is an integer from 0 to 999 (leading zeros optional)" (`p-aime-2012i-7@390-full.png`). HMMT and BMT free fields show "* Type your answer; it stays on this device…".
- **Effect:** two small grey lines say the same thing, and the leading asterisk reads like a footnote marker with no footnote. Spec §5 (AIME field) asks for exactly one hint in `small` `--ink-3`.
- **Fix:** in `apps/web/src/lib/formats.ts`, remove the `* ` prefix from `AIME_NOTE` and `FREE_NOTE`, and render only one of label or hint (`pages/p/[slug].astro:232`, `components/QuestionPanel.astro:100`, `islands/Shuffler.tsx:145`). "Leading zeros optional" can go into the label: "A whole number from 0 to 999 (leading zeros optional)".

### TYPO-R09 · Polish: in the running exam, the page title outranks the question
- **Where:** `amc10-2023a@1280-running.png`, `aime-2024i@1280-running.png`.
- **Measured:** the H1 "2023 AMC 10A" stays 40/44 serif 600 above the bar, and the working heading "Question 1 of 25" is 24 px. The timer "1:14:58" is 19 px/600 next to 14 px "0/25 done". The biggest type on screen is the one thing the student doesn't need for 75 minutes.
- **Fix:** while `[data-state=running]`, set the exam header H1 to the `h2` role (24/32) in `apps/web/src/styles/m2.css`, or fold it into the bar as `small` text. This leaves "Question n" (24 px) and the statement (20 px serif) as the top of the hierarchy.

### TYPO-R10 · Polish: bank rows are typographically identical at 16k scale
- **Where:** `/problems` (`problems@1280.png`). Each row is "2026 AMC 8 #n" in 14 px/500 with an often-empty Topics column. Where a topic exists it starts with an orphan separator ("· figure"), and the difficulty cell is "D ≈ 1.0 ≈ #3".
- **Fix:** in `islands/BankFilter.tsx`, render the topic list without a leading "· " (join with " · " between items only), and give the row a one-line statement preview in `small` `--ink-2` with `text-overflow: ellipsis`, the way Alcumus and Brilliant list items, so that rows differ in their text. Explain the `≈ #n` cell in the column header ("Like AMC #").

Out of lens, noted for the other critics: proof exam start pages (`/exams/imo/2023`, `/exams/usamo/2019`, `imo-2023@1280.png`) list no questions, which leaves an empty left column, unlike the AMC and AIME start pages. The `/problems` lede still says "Past AMC and AIME problems" for a library that is mostly tournaments.

## 3. Proposed system for typography (deltas only; §2.2 stands)

| Item | Target |
|---|---|
| Inline math | `.katex` = **1.10em** on every route, independent of CSS order (`.katex.katex`). Display math 1.10em, `overflow-x:auto` (already there). |
| Math + punctuation | build-time `span.nobr` around each inline `.katex` and its trailing `[.,;:?!)]+` |
| Choice rows (list view) | `align-items: baseline`; letter in `ui` 15/20 600 Plex, value in `statement` size; gap `--sp-5` |
| Item labels in lists | `#n` / "Problem n" in `h3` (17/24 → 19/24) 600 tabular; no 12 px overline per item; full name only in `aria-label` |
| Counts | `Intl.NumberFormat('en-US')` grouping on all counts ≥ 1,000; `tabular-nums` |
| Phone chips | `white-space: nowrap`, 44 px single-line height, scroller `overflow-x:auto`, page `scrollWidth == innerWidth` |
| Running exam | H1 drops to `h2` (24/32) while running; "Question n of N" 24/32 600; timer stays `ui`+ 19 px 600 tabular |
| Field hints | one line, `small` 14/20 `--ink-3`, no "*" |
| E2E guards | katex ratio 1.10 ± 0.01 on `/exams/amc10/2023a` and `/p/*`; `/exams` at 390 has `scrollWidth ≤ 390`; no `.katex + text` starting a line with punctuation on three sample exam pages |

## 4. Keep

- The two-face pairing: Source Serif 4 for statements and titles, Plex Sans for UI. With KaTeX at 1.1em (as on `/p`), real 1950s AHSME, modern AMC, HMMT and IMO text sit together without seams (`p-amc12-2006a-16@1280.png`, `p-ahsme-1952-24@1280-dark.png`).
- Statement 20/32 at wide, 18/28 on phones. The measure is about 62–66 characters on `/p` (622 px) and 65 on exam pages (677 px), and about 40 characters on phones. Never change this.
- `/p` H1 at h2 size (24 px) so the statement outranks the title.
- Weight discipline (only 400/500/600, no faux bold), negative tracking on all type ≥ 28 px, tabular figures on timer and counts.
- Dark mode type: same scale, ink contrast reads cleanly, and diagrams stay on light plates.
- The landing H1 at 56/60 serif, a display ÷ body ratio of 3.5.
