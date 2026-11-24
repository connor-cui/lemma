# Visual review after the spacing/density pass (layout lens)

Independent read of the 92 before/after pairs in `shots/` and the diagnostic `../diagnostic/shots/after-*.png`.
No browser, server or build was run; this comes from the images and the CSS only. I formed this view before
reading `spacing-fixes.md` and compared at the end (§5).

## 1. Verdict

**Clearly better: 6/10 before, 7.5/10 now.** The pass did what it set out to do on problem pages. Short MC
choices now sit in a row, so statement, choices and Submit all land in the first screen at every desktop and
tablet width for short-choice problems. The landing page is about 300 px shorter and no longer has its dead
128 px band, and /shuffle's page head is now one line. The rhythm also works: the gap from the statement to
"Your answer" (36) is twice the gap inside the statement (16), and the solution blocks are spaced apart.

What still holds the score down is a set of edge cases rather than the system:
- Two overlaps the pass missed: the wordmark still collides with the nav at 360, and on tablet "Open ›" sits on top of the exam meta.
- The Ask Lemma button covers answer controls at several sizes.
- The row-tile cap is sized for a 360 px phone, so short fractions still stack on desktop.
- The diagnostic pages were not touched, and they now look like a different product.

## 2. Page by page

B = before, A = after. File names are `shots/after-*.png` unless a path is given.

| Page / size | Verdict | What remains (file) |
|---|---|---|
| Landing D2/D3/W | **Better** | The specimen's Submit sits 2 px under the tiles and offset from "Choose ↓". That is the phone answer bar inside a desktop card (`15-landing-D2`). The FAB overlaps the corner of the third feature card at 1280. |
| Landing T | **Better, 1 new bug** | "Open ›" overlaps "40 minutes" / "75 minutes" on all four exam cards, and the cards fall 3 + 1 (`15-landing-T`). The FAB covers the specimen's Submit at the fold. |
| Landing P | Better | "19 contests" wraps onto a line of its own, and the eyebrow leaves "HMMT AND MORE" orphaned (`15-landing-P`). |
| /shuffle D1/D2/D3 | Better | With the long choices of 1975 AHSME #8, Submit is still below the fold at 1280×800: choices start at y = 615 and five 56 px rows follow (`01-shuffle-D2`). The rail ends at y = 493, leaving a quiet but acceptable empty block under it. |
| /shuffle bare (letters only) | **Much better** | Submit is at y = 500 (`02-shuffle-bare-D2`). |
| /shuffle P | Better | The FAB covers the right end of tile A (`01-shuffle-P`). At 320 it covers statement text (`26e-x320-X`). |
| /p MC short D1–W | **Much better** | There is an orphan 56 px gap between the title and the statement where the topic line used to be (title baseline 148 → statement 188, `03-…-D2`). The rail opens with "© MAA" above "About this problem", and the rail top (115) does not line up with the breadcrumb (96). Below "Keys here" the left column leaves a 620×220 empty block beside the rail, which is acceptable. |
| /p MC short T | Better | The sticky bar is 736 px wide while the content column is 612, so Submit's right edge does not line up with the tiles (`03-…-T`). |
| /p MC short P / 320 | Better | 3 + 2 tiles, with Submit at about y = 595. At 320 the disc sits above the value, giving 90 px tiles; acceptable. |
| /p fraction choices (2020 AMC 12A #14) D2/D3 | **Same** | √2/4, 3/4, 3√2/5 and similar still get five full-width rows (`05-…-D2`), although there is room for five across at ≥1024 (the landing specimen fits 27/2 easily). |
| /p solved D2/P | Better spacing; **state is worse** | In the row tiles the A–E disc is replaced by ✕/✓, so the feedback line "Not (B). The answer is (D)." points at letters no longer on screen. "Tried" and "Your answer" now differ only by fill (`06-solved-D2`). |
| /p figure D2/D3 | **Mixed** | The figure floats from where it sits in the source (after item (d)), so the first 300 px beside the statement are empty. That is an empty band of about 390×300 at top right, with the figure sitting next to the answers instead of the text (`08-figure-D2`). |
| /p figure T | Better | The FAB covers tile E (`08-figure-T`). |
| /p figure choices D/P | Same | On the phone, "Labels are small: enlarge the figure…" is repeated under all five choices (`09-figchoices-P`). |
| /p original (o-0001) | Better | On the phone the figure is about 360 px tall and pushes the choices to the fold (`07-o-0001-P`). |
| AIME D2 / P | Same | "Show solution" wraps to a second row on its own under "Show answer without trying" (`10-aime-D2`). |
| Proof P/D | Same | Fine. |
| /exams D/P | Slightly better | Fine. The year rows with stray "AMC 10" chips are a content issue, not spacing. |
| Exam idle D/P | Same | Fine. |
| /problems D1–D3 | **Better** | The rail starts at 1024 and the rows are tighter. |
| /problems/amc10 D2 | Better | There is still about 150 px of air between the decade links and "Other contests". |
| /settings D2/D3 | **Worse** | The Theme card is stretched to 286 px to match Local data, which leaves a white block of about 200 px under one row. Row 2 is not stretched, so the rule is applied inconsistently. The FAB covers the textarea edge (`23-settings-D2`). |
| 404 | Better | Fine. |
| Ask Lemma panel D/P | Same | Send is centred on a 70 px textarea instead of sitting at its bottom or top (`25-ask-P`). Minor. |
| Header 320 | **Better** | Only the mark shows and nothing overlaps (`26-nav-X`). |
| Header 360 | **Still broken** | "Lemma" runs into "Shuffle" with zero gap (`26-nav-N`, `26b-nav-p-N`). |
| Dark (all) | Same as light | No dark-only spacing issues. |
| Diagnostic start 1440 | Inconsistent | The card is 704 px wide and leaves about 400 px of empty well to its right. Its bullets run at 14 px at a narrower measure than its 17 px lede (`diagnostic/shots/after-start-1440`). |
| Diagnostic run 1280 / 390 | **Inconsistent** | 12, 15, 18, 30 and 36 are five full-width rows, not the row tiles /p now uses. The header and footer rules run to x = 820 while the tiles stop at 697. The "Keys:" line shows on the phone, and "Next question →" repeats the bottom bar's "Next →" (`after-run-1280x800`, `after-run-390x844`). |
| Diagnostic review 390 | Inconsistent | The stacked tiles show "Correct answer" and "Tried" as words, while /p row tiles hide them. |
| Progress 1440 | Sparse | The card is 1120 wide but its content uses the left 600. The subject table is 1120 wide with its only value column at x = 835, about 600 px from the labels (`after-progress-1440`). |
| Results 1440 | OK, long | "What to work on" uses half the width and leaves the right half empty. The misses list is 1120 wide, so the eye travels a long way from topic to "Try again". |

## 3. Answers to the specific questions

- **One-row tiles.** They read well. Letter disc, value and 8 px gutters are clear, and phone 3 + 2 is a good
  compromise. Hiding the "Correct answer" word is fine, because the feedback line says it in words. Replacing the
  letter with ✕/✓ is not fine. Keep the letter, and carry the state on the tile (fill, border) plus a small corner glyph.
- **/shuffle long choices at 1280×800.** Submit is still below the fold (bottom about 948). Tightening the CSS
  alone won't recover 150 px. Two fixes are needed: a two-column choice tier for mid-length answers, and an
  answer bar that sticks to the bottom at desktop as it already does on tablet.
- **Ask Lemma over Submit on phones.** It no longer covers Submit on the measured /p phone page. It does cover
  the specimen's Submit on tablet, tile E on the tablet figure page, tile A on phone /shuffle, statement text at
  320, and the settings textarea at 1280. Spacing tweaks can't fix a fixed button meeting in-flow content; it
  has to dock.
- **320 header.** Hiding the wordmark there is acceptable, since the mark keeps the brand and the name stays for
  screen readers. The breakpoint is wrong, though: it has to cover 360 too.
- **Diagnostic consistency.** No. These pages use none of the new patterns: no row tiles, keyboard hints on
  touch, rules wider than the column, and three different card widths (704, 1120, 1120).

## 4. Remaining issues, ranked

### Must-fix

1. **Wordmark collides with the nav at 360 px** (`26-nav-N`, `26b-nav-p-N`). In `chrome.css`, change
   `@media (max-width: 359px)` (the `.wordmark-text` hide) to `@media (max-width: 379px)`. Also add
   `.topbar .container { column-gap: var(--sp-3); } .wordmark { flex-shrink: 0; }` so no width can make the two touch.
2. **Tablet landing: "Open ›" overlaps the exam meta, and the cards fall 3 + 1** (`15-landing-T`). In
   `density.css`, after `.landing-close-exams .exam-card { min-height: 0 }`, add:
   `.landing-close-exams .exam-card { padding-bottom: calc(var(--sp-4) + var(--lh-ui) + var(--sp-2)); }`
   and `@media (min-width: 640px) and (max-width: 1023px) { .landing-close-exams { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`.
3. **The Ask Lemma button covers answer controls** (`15-landing-T`, `08-figure-T`, `01-shuffle-P`,
   `26e-x320-X`, `23-settings-D2`).
   - Below 1024 on pages with an answer bar, hide the floating button with
     `body:has(.answer-bar) .chat-fab { display: none }` in `chat.css`. Put a 44 px icon button in the sticky bar
     to the left of Submit instead. The "Choose ↓" cue can move beside it or go, since the tiles are right above.
   - At ≥1024, keep the button in the outer margin when there is room:
     `right: max(var(--sp-4), calc((100vw - var(--container-max)) / 2 - 3.5rem))`.
   - When there is not room (1024–1365), switch to the 48 px icon-only circle.
   - On the landing specimen, don't use the phone bar at all (see should-fix 7).

### Should-fix

4. **/shuffle long choices push Submit below the fold at 1280×800** (`01-shuffle-D2`).
   - (a) Add a second build/runtime tier in `choice-width.ts`, `choicesFitHalf` (every choice ≤ about 11 em),
     which adds `.choices-2col`. In `density.css` add
     `@media (min-width: 1024px) { .choices-2col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sp-2); } }`.
     Five rows become three, saving about 112 px.
   - (b) Let the answer bar stick at desktop as it already does on tablet: in `density.css`,
     `@media (min-width: 1024px) { .problem-layout .answer-bar { position: sticky; bottom: 0; background: var(--bg); } }`,
     with the same top hairline only while it is stuck. (b) alone guarantees Submit is on screen.
5. **The row cap is sized for the phone, so short fractions and surds stack on desktop** (`05-p-amc12-2020a-14-D2`).
   Keep `CHOICE_ROW_MAX_EM = 2.4` for all widths, and add `CHOICE_ROW_WIDE_MAX_EM ≈ 4.5` that emits
   `.choices-row-wide`. Lay that out as `repeat(5, 1fr)` from 1024 (or 768 if it fits the 612 column) and stacked
   below.
6. **The state disc replaces the letter in row tiles** (`06-solved-D2`, `06-solved-P`).
   - In the row-tile rules in `components.css`, keep the A–E letter in the disc for every state. Fill the disc
     accent for correct, and draw an orange ring for your answer.
   - Show ✓/✕ as a 16 px badge at `top: -6px; right: -6px` on the tile.
   - Give "Tried" a dashed border so it differs from "Your answer" by more than fill.
7. **Landing specimen action row** (`15-landing-D2`, `15-landing-T`). The specimen should match /p: Submit,
   Show answer without trying and Show solution in one row, 16 px under the tiles. In `landing.css`,
   `.specimen .answer-bar { position: static; margin-top: var(--sp-4); padding: 0; border: 0; background: none; }`
   and `.specimen .choose-cue { display: none; }` from 640. Submit goes first.
8. **The figure float leaves an empty band beside the statement** (`08-figure-D2`, `08-figure-D3`). In
   `p/[slug].astro`, hoist `.plate-figure` to the first child of `.statement` when the layout is `has-figure`.
   The float in `density.css` (`.statement > .plate-figure`) then starts at the statement top and the text wraps
   beside it. The figure keeps its alt text, so reading order is still sensible.
9. **The stretched Theme card on /settings** (`23-settings-D2`). Revert §11's stretch with
   `.doc.settings { align-items: start; }` and drop the `flex: 1 1 auto` on `.settings-group > .card` in
   `density.css`. Better still, put Theme as a one-line control in the page head.
10. **Bring the diagnostic pages onto the same system** (`diagnostic/shots/after-*`).
    - Use `choicesFitRow` and the row tiles in the run: pass a `row` flag in `idx/[v]/diagnostic.json.ts` and use
      the same class in `islands/diagnostic/*`.
    - In `diagnostic.css`, cap the question head and foot rules at the measure:
      `max-width: calc(var(--measure) + 2 * var(--sp-1))`.
    - Hide the keyboard-hints line with `@media (pointer: coarse)`.
    - Drop "Next question →" on the phone, where the bottom bar already has Next.
    - Use one well for start, results and progress: the /p grid (65ch main column plus a 18rem rail). The start
      card goes in the main column, with "what you get" or a last result in the rail.
    - Cap the progress subject table at `max-width: 36rem` and the results misses list at `48rem`.
11. **AIME action row wraps** (`10-aime-D2`). Put input and Submit on one row and the two secondary buttons on a
    row under them, the same as MC. In `components.css`, under the AIME answer block, give the secondary group
    `flex-basis: 100%`.

### Nice-to-have

12. Close the orphan title-to-statement gap on /p now that the topic line is hidden. Set `.problem-head`
    margin-bottom to `var(--sp-5)` when it has no meta line (`03-…-D2`).
13. Rail order on /p: start with "About this problem" level with the H1, and move "© MAA · from the AoPS Wiki"
    to the foot of the rail or under the answer, as /shuffle does.
14. Phone landing: make the stats a 2×2 grid
    (`.landing-proof { display: grid; grid-template-columns: repeat(2, auto); }` under 480) and shorten the
    eyebrow so it does not orphan.
15. Figure choices on the phone: show the "Labels are small…" note once, above the grid (`09-figchoices-P`).
16. Phone figures: `max-height: 38vh` on `.plate-figure img` below 640 (`07-o-0001-P`).
17. Tablet sticky bar: match its inner width to the 612 column, so Submit's right edge lines up with the tiles
    (`03-…-T`).
18. /problems/amc10: cut the about-150 px band above "Other contests" to `--space-section` (48).
19. Chat: align Send to the bottom of the textarea (`chat.css`, `align-items: end`).
20. /p at 1024: the difficulty row wraps with a leading "·" (`04-…-D1`). Use `white-space: nowrap` on
    "· about AMC 12 #1".

## 5. Compared with `spacing-fixes.md`

- **Agree:** §1, 2, 3, 4, 6, 7, 8, 10, 13, 14 and 15a are real improvements, and the measurements match what the
  images show.
- **Disagree, §11 (settings equal heights):** it trades ragged cards for a big white empty card, which is worse.
- **Incomplete, wordmark fix:** "under 360" misses the 360 px phone itself, which is still broken in their own
  `after-26-nav-N`.
- **Understated, FAB:** the "Partly" row covers phones only. The worse cases are tablet: the specimen's Submit and
  tile E on the figure page.
- **Missed:**
  - the tablet exam-card overlap and 3 + 1 grid;
  - the figure float band;
  - the letter lost from state discs in row tiles;
  - the desktop fraction stacking, which is the direct result of a single phone-sized cap;
  - the AIME action-row wrap.
- **Diagnostic "not edited":** correct as stated, and it is the main consistency gap that remains.
