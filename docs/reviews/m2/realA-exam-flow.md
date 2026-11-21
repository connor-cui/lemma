# Visual critique, real library, round A: exam flow

Date 2026-11-19. Lens: exam flow (the timed mock exam as a stressed student uses it for 75 minutes: the question/answer-list split, arrows, flags, the blank count, the timer's visual weight, how fast you can answer and move on, and whether the answer list ever leaves the screen).
Build: `apps/web/dist` as delivered, served by wrangler on 127.0.0.1:5270, driven by headless Chromium (Playwright 1.65) at 1440×900, 1280×800, 1024×768, 1024×600, 900×700, 768×1024, 844×390 and 390×844, light (and one dark pass at 1280×800).
Exams driven: 2023 AMC 10A (start, run, flag, rail picker, all 25 questions, submit, graded), 2019 AMC 12B, 2024 AMC 10B (fallback sheet), 2024 AIME I, 2023 IMO, 2019 USAMO (Day 1 to End Day 1), 2023 HMMT February Guts, 1985 AHSME.
Screenshots: `docs/reviews/m2/shots/realA-exam-flow/`. Offline and the service worker are out of scope.

## 1. Verdict: 6/10

The split exam itself is good: the 25-row answer list is a calm, readable card that fits at 1024×768 and up, answering by A–E plus → works, rows jump to their question, flags and the blank count update live, and the confirm and results screens are clear. Three things keep it well below 8.
- **Every question scrolls at laptop size.** At 1280×800 choice E is below the fold on all 25 questions of 2023 AMC 10A, because 240 px of page chrome sits above the question.
- **The sticky header is see-through.** Once you scroll, statement text runs through the timer, and on short questions the "stationary" list slides under that header.
- **Most of the library has no mock mode, or a different one.** 861 tournament rounds have no timer at all. 101 AMC/AHSME/AJHSME/AIME exams that have a key fall back to the old paper sheet or to a bare link list, because one problem lacks text. The AMC start page also shows every question before the timer starts.

## 2. Problems, worst first

### EXAM-RA-01 · Critical · Choice E is below the fold on every question at 1280×800; the question scrolls under its own header
- **Where:** `/exams/amc10/2023a` running, 1280×800 (`amc10-run-1280x800-q1.png`, `amc10-run-1280-q17.png`, `amc10-run-1280-q24.png`), 1024×768 and 1024×600 (`amc10-run-1024x600-light.png`).
- **Measured:**
  - Bottom of choice E, after the page's own post-Start scroll (scrollY 44), for Q1–Q25: 896, 928, 800, 864, 800, 960, 917, 992, 928, 896, 1235, 936, 896, 949, 1310, 960, 864, 864, 906, 1179, 1192, 1299, 928, 1395, 1077. **0 of 25** fit in 800 px; even Q3 and Q5 (two-line statements) end at exactly 800.
  - Chrome above the statement: page H1 (40 px) and meta line, a 48 px gap, the sheet header (56 px), the "2023 AMC 10A #1" source line, then the 44 px question header. The statement starts at y = 340 (1280×800) and y = 384 at scroll 0. That is 240–330 px, or 30–41 % of the screen, before the first word of the problem.
  - Choice tiles are 62 px tall with 10 px gaps: 350 px for five one-number answers ("20", "24", "25"…).
  - At 1024×600 only the statement and choice A are visible. At 844×390 (phone landscape) the first screen shows **no statement at all**: the header, question title and bottom bar fill it (`amc10-run-844x390-light.png`).
  - Result: answering every question means scroll down, click, scroll up to reach →. Over 25 questions that is about 50 extra scroll gestures.
- **Benchmark:** Bluebook (College Board's public "Test Preview" guide) gives the question the whole viewport between a slim top bar (section, timer) and a fixed bottom bar (question navigator, Back/Next). There is no page title, and the answer choices sit beside or directly under the stem with no page scroll for typical items. AoPS's own mock-contest pages also drop the site chrome while a contest is running.
- **Fix:**
  - `apps/web/src/styles/m2.css`: while `main:has([data-testid="split-exam"])` is running, hide `.exam-head` (the H1 and meta; the timer header already names the exam through `aria-label`). Make `.split-exam > .sheet-header` hold "2023 AMC 10A · Q 7/25" on the left and the timer centred. That saves about 150 px.
  - Drop the `.q-source` line ("2023 AMC 10A #1") from the running view (the header already says it). Pull `.q-title` into the sticky header row so the arrows never scroll away.
  - `apps/web/src/styles/components.css` `.choice` in `.split-exam`: `min-height: 48px; padding-block: 8px;` with a 6 px gap. For choices whose rendered width is under 12 ch (most AMC numbers), lay them out `grid-template-columns: repeat(5, minmax(0,1fr))`, one row of five 56 px tiles as on the printed paper. Five stacked tiles then take 270 px instead of 350, or 56 px in one row.
  - Target: on 1280×800, choice E of every question with ≤ 4 statement lines and no figure ends above y = 760, and at least 20 of the 25 2023 AMC 10A questions need no scroll.

### EXAM-RA-02 · Critical · The sticky timer header is translucent: statement text runs through the clock
- **Where:** any running exam once it scrolls; 1280×800 (`amc10-run-1280-scrolled.png`, crop `amc10-run-1280-header-bleed-crop.png`), 1280 Q1 (`amc10-run-1280-q1-maxscroll.png`), AIME (`aime-2024i-run-1280-scrolled.png`), 844×390 (`amc10-run-844x390-scrolled.png`).
- **Measured:**
  - `.split-exam > .sheet-header` has `background: color-mix(in srgb, var(--paper) 88%, transparent)` with a 16 px backdrop blur (`apps/web/src/styles/m2.css` lines 309–315).
  - In the rendered screenshots the statement lines ("…if AC and CB are edges and AB is…", "will they be when they meet?", "YOUR ANSWER", "2024 AIME I #1") are clearly legible *through* the 1:14:51 clock and the "2/25 done" count, at the same weight as the clock's neighbours.
  - The clock is the one thing a stressed student glances at every few minutes. Two layers of text collide there.
  - This overrides the older `components.css` rule that made the header opaque on purpose ("Opaque over the rows (CMPB-08)").
- **Benchmark:** Bluebook's timer bar and Linear's sticky headers are fully opaque with a 1 px bottom rule. Apple uses translucency only over imagery, never over body text that sits right behind numerals.
- **Fix:** in `apps/web/src/styles/m2.css`, `.split-exam > .sheet-header { background: var(--paper); backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: 0 1px 0 var(--rule); }`. Make it full-bleed (`margin-inline: calc(50% - 50vw); padding-inline: calc(50vw - 50%)`) so nothing shows at its sides either.

### EXAM-RA-03 · Major · The "stationary" answer list slides under the header on short questions and on short screens
- **Where:** 1280×800 on Q1 scrolled to the end (`amc10-run-1280-q1-maxscroll.png`); 1024×600 (`amc10-run-1024x600-scrolled.png`).
- **Measured:**
  - 1280×800, Q1, max scroll (425 px): the rail card's top is at y = 59 and its first number at y = 100, both under the sticky header (52–108). The "0 answered · 25 blank" summary and row 1 are hidden behind the "Submit sheet" button.
  - Cause: the rail is `position: sticky` inside a grid row only as tall as the question column. When the question is shorter than the rail's sticky range, the containing block ends and pushes the rail up.
  - 1024×600: the rail is 514 px tall in a 474 px max-height box and its top reaches y = −92 at scroll 600, so rows 1–5 and the summary go under the header. The contract promised "compact 30 px rows on short screens", but the rows are already 30 px, and there is no shorter variant.
  - The contract says "The list stays fixed while questions change". It does while you change questions, but not while you scroll one.
- **Benchmark:** Bluebook's question navigator is a fixed-position popover, independent of item length. Khan Academy's exercise sidebar uses `position: fixed` inside its own scroll container.
- **Fix:** in `apps/web/src/styles/m2.css`:
  - Give the split grid row `min-height: calc(100dvh - var(--topbar-h) - var(--sheet-header-h))`, or put `align-self: start` on the rail with the question column `min-height: 100%`, so the sticky range always covers the rail.
  - Under `@media (max-height: 700px)`, use 26 px rows and drop the per-row flag column in favour of a flag mark inside the number cell. 13 rows × 26 = 338 px fits in 600 − 52 − 56.
  - Once EXAM-RA-01 removes the page head, the rail starts 150 px higher, which also helps.

### EXAM-RA-04 · Major · 969 exams (76 %) have no split mock exam; the fallbacks are three unrelated templates
- **Where:** `/exams/hmmt/2023-february-guts` (`hmmt-2023f-guts-start-1280.png`, `hmmt-guts-390.png`), `/exams/ahsme/1985` (`ahsme-1985-start-1280.png`), `/exams/amc10/2024b` (`amc10-2024b-start-1280.png`, `amc10-2024b-run-1280.png`), `/exams` (`exams-index-1280.png`).
- **Measured** (from `apps/web/src/data/generated/exams.json`, 1,268 exams):
  - **Tournaments:** all 861 `mixed` exams (HMMT, PUMaC, SMT, BMT, CMIMC…), 761 of them with full text, render as one long stacked page with a free-text field per problem and **no timer and no Start**. 2023 HMMT February Guts is 14,600 px tall at 1280 and 16,506 px at 390, which is 32 problems in a 60-minute round with no way to time it.
  - **MC/AIME with a key but no text** (101 exams): `has_text` is false when even one problem lacks text. 2024 AMC 10B (only #3 missing), 2023 AMC 8 (#2, #8) and 2025 AIME II (#3) drop to the M1 bubble sheet with "Read problems: Paper", although 22–24 of their 25 statements exist. Newer, popular exams are hit: 2024 AMC 10B, 2025 AMC 12A/B, 2025 AMC 8, 2025 AIME II.
  - **AHSME/AJHSME** without text (38 + 13): 1985 AHSME (29 of 30 statements present, key `aops_import`) shows "Timed, scored runs of this exam aren't available yet" and 30 bare links ("1985 AHSME #1"…), 49 px apart, with no statement, no sheet and no timer. Even the M1 answer sheet that AMC exams fall back to is missing.
  - **Exams index:** the only signal of which exams run on screen is a 13 px grey "Problems on screen" line on some cards (in the 2020–2026 AMC 8 group, 1 of 6). The page intro still says "Take any past exam from your own copy: paper, a PDF, or another site."
- **Benchmark:** amctrainer.com and AoPS's For The Win run every contest in one timed template. Bluebook has exactly one test shell for every module.
- **Fix:**
  - `apps/web/src/pages/exams/[contest]/[exam].astro`: when `has_text` is false but ≥ 80 % of rows have text, still render the split exam, and show the missing ones as "Problem 3 isn't on screen: open it on AoPS ↗" inside the question pane, with the rail row still answerable.
  - For AHSME/AJHSME with a key, render the M1 answer sheet (as AMC already does), not the link list.
  - For `mixed` rounds, reuse `SplitView` with per-row free-text cells (the rail's AIME field already exists), a round timer from the round metadata (Guts 60 min; Algebra/Geometry/Combo 50 min per HMMT's published format), and self-check at the end.
  - `apps/web/src/pages/exams/index.astro`: show a 20 px "Timed on screen" chip (icon + text) on cards that open the split exam, and rewrite the intro to "Take any past exam on screen, timed and graded."

### EXAM-RA-05 · Major · The AMC/AIME start page shows every question, with choices, before the timer starts
- **Where:** `/exams/amc10/2023a` (`amc10-start-1280.png`, 8,465 px tall), `/exams/aime/2024i` (5,417 px), `/exams/amc12/2019b` (7,982 px).
- **Measured:**
  - All 25 statements and their choices render in full under "Questions", starting at y = 300, beside the "Start timed exam" card.
  - A student who opens the page to start a mock reads Q1–Q3 before pressing Start, so the 75-minute timing and the score are no longer a clean mock.
  - The start card's own copy is stale: "Keep your paper or PDF open beside this sheet" on an exam that now runs on screen.
  - There is a 100 px empty band between the meta line (y = 200) and "Questions" (y = 300), with the start card floating at y = 236 on the right.
  - The proof exams do the opposite: `/exams/imo/2023` lists no problems at all and leaves the left 60 % empty (`imo-2023-start-1280.png`), although its source line says "On this page".
- **Benchmark:** Bluebook and the AoPS mock-contest pages show the rules, the time and the problem count on the start screen. The problems appear only once the clock runs.
- **Fix:** in `apps/web/src/pages/exams/[contest]/[exam].astro`:
  - Put the full list inside `<details class="q-preview"><summary>Preview all 25 questions (spoils a timed run)</summary>…</details>`, collapsed by default and open by default only when a graded run exists.
  - Put the start card on the left at reading width, with the rules (time, scoring, keys: A–E, ←/→, F).
  - Replace the stale line with "The timer starts when you press Start. Answers save on this device."
  - Use the same template for proof exams (with Day 1 / Day 2 in place of the scoring line).

### EXAM-RA-06 · Major · Answer-and-move costs two actions and about 450 px of pointer travel; no key advances from an AIME field
- **Where:** split exam, 1280×800 and 1440×900 (`amc10-run-1280-afterB.png`), AIME 390×844 (`aime-run-390-focus.png`).
- **Measured:**
  - Choosing an answer keeps you on the question (correct: no auto-advance). The only Next is the 44 px → at (806, 286), top right of the question column. Choice tiles are centred around x = 386, y = 530–820, so the pointer travels 450–600 px up and right for each of 25 questions, after scrolling back up (EXAM-RA-01).
  - The arrows also scroll away with the question (`.q-title` reaches y = −86 at scroll 400).
  - Keyboard: A–E then → works. On AIME, typing "204" and pressing → or Enter leaves you on Q1, because arrows are off in a field (per contract) and Enter does nothing. The only way on is Tab-Tab-Tab or the mouse.
  - Enter, N, J and PageDown do nothing on MC either.
- **Benchmark:** Bluebook puts **Next** at the bottom right in a fixed bar, the natural end of reading the choices. Khan Academy's "Check / Next" sits directly below the answer area.
- **Fix:**
  - `apps/web/src/islands/SplitView.tsx`: render a second "Next question →" button (primary-outline, 44 px tall) directly under the last choice, left-aligned with it, plus "← Previous" beside it.
  - Make Enter in an AIME field commit and advance (`onKeyDown: if (e.key==='Enter') { commit(); go(+1); }`), and add `N` = next / `P` = previous for MC. Update the `.kbd-hints` line ("Keys: ←/→ or Enter · A–E · F flag").
  - After EXAM-RA-01, keep `.q-title` with its arrows inside the sticky header.

### EXAM-RA-07 · Minor · The rail's quick-answer picker is clipped: choice E is half hidden
- **Where:** click a right-column rail answer (rows 14–25), 1280×800 and 1440×900 (`amc10-run-1280-railpick.png`, `amc12-run-1440-railpick-crop.png`).
- **Measured:**
  - The `.rail-picker` popover spans x = 1036–1230 at 1280 and x = 1116–1310 at 1440, but the rail card (`overflow: auto`) ends at x = 1200 / 1280.
  - The E button (1189–1221 / 1269–1301) is cut through the middle. Its buttons are 32×32 (below the 44 px target the rest of the exam uses).
  - The popover also covers rows 21–23 and their flags.
- **Fix** in `apps/web/src/styles/m2.css` `.rail-picker`: anchor it to the row's right edge (`right: 0; left: auto`) for the second column, or render it as a row-wide inline strip under the row (A B C D E Blank in 40 px cells) that pushes the rows below it down. Use `min-width: 40px; min-height: 40px` per button.

### EXAM-RA-08 · Minor · The timer has no visual weight change and no low-time state
- **Where:** sheet header, all widths.
- **Measured:**
  - `.sheet-timer` is 19 px/600 (`--fs-h3`) ink, the same colour and weight from 1:14:59 to 0:00:00. `AnswerSheet.tsx` announces 5 and 1 minutes only to screen readers (`setAnnounce`); there is no class or colour change.
  - There is no "Hide timer" control. Bluebook offers one because some students find a ticking clock stressful, and shows a visible 5-minute reminder.
  - On phones the count "0/25 done" sits at 13 px next to it, while the blank count, which matters more at the end, lives only in the rail or bottom chip.
- **Fix:**
  - `apps/web/src/islands/AnswerSheet.tsx`: set `data-low="5"` / `data-low="1"` on `.sheet-timer` from `remaining`.
  - `m2.css`: `.sheet-timer[data-low] { color: var(--warn-ink); }` plus a 2 px underline (shape, not only colour), and at `data-low="1"` a one-time toast "1 minute left. 7 blank." with the blank count.
  - Add "Hide timer" to the ⋯ menu (it keeps showing the time in the last 5 minutes).

### EXAM-RA-09 · Minor · Duplicate and competing controls
- **Where:** phone and tablet bottom bar (`amc10-run-390x844-light.png`, `amc10-run-768x1024-light.png`), desktop rail.
- **Measured:**
  - Below 840 px both the header arrows (←/→ at y = 276) and the bottom bar Prev/Next are on screen, and both Flag buttons too. That makes four navigation targets and two flag targets for one action each.
  - On desktop, Submit appears twice: the dark header button and a light rail button 520 px below it.
  - 25 outline flag icons stay on the rail at all times. A flagged row is told apart only by a filled versus outline 16 px glyph (`amc10-run-1280-flag-q2.png`).
  - The bottom-sheet tiles (48×48, 5×5) show no flag state at all (`amc10-run-390x844-light-sheet.png`).
- **Fix:**
  - `m2.css`: below 840 px hide `.q-arrow` and `.q-flag` in the question header (the bar has them).
  - In the rail show the flag glyph only on hover/focus or when on (`.rail-flag:not(.is-on){opacity:0}` with `.rail-row:hover .rail-flag, .rail-flag:focus-visible{opacity:1}`), and tint flagged rows with a 3 px left bar.
  - In the sheet tiles, draw a corner flag on flagged tiles.
  - Keep one Submit in the header. In the rail, replace the second Submit with "Jump to first blank" (now buried in ⋯).

### EXAM-RA-10 · Polish · The submit confirm does not mention flags
- **Where:** `amc10-1280-confirm.png`.
- **Measured:** "Submit your sheet? 4 answered, 21 blanks. Each blank scores 1.5." With 1 question flagged, the dialog does not say so, and it offers no "Review flagged" action.
- **Fix:** in `AnswerSheet.tsx`'s confirm, add "· 1 flagged" and a secondary "Review flagged (1)" button that jumps to the first flagged question.

## 3. Proposed system for exam flow

**Running layout** (≥ 840 px):

| Zone | Height | Content |
|---|---|---|
| Top bar | 52 px (keep) | Lemma, nav |
| Exam bar, opaque, sticky | 56 px | "2023 AMC 10A · Q 7 / 25", ← →, Flag on the left; timer centred (19 px/600, tabular); "7 blank", ⋯ and Submit on the right |
| Question pane | rest | statement at `--measure`, figure capped at 40 % of the viewport height, choices, "← Previous · Next question →" row |
| Rail | sticky, `top: 52+56+8` | 30 px rows (26 px when `max-height: 700px`), two columns for > 15 rows |

- Page title and meta hidden while running; shown again on results.
- Choices: 48 px min height, 6 px gap. Short numeric choice sets go in one row of five 56 px tiles.
- Budget at 1280×800: about 120 px chrome, then about 680 px of question. Choice E is visible for ≥ 80 % of AMC questions without scrolling.

**Phone** (< 840 px): the opaque 48 px exam bar (timer + "Q 7/25 · 7 blank" + Submit) and the 64 px bottom bar (Prev · list chip · Flag · Next) are the only controls. The question header loses its own arrows and flag. In landscape below 500 px tall, the exam bar and bottom bar merge into one 48 px bottom row.

**Keys:** A–E answer; ← / → or P / N move; Enter in an AIME field commits and moves; F flag; L opens the list; Esc closes it.

**Timer states:** normal → `data-low="5"` (warn colour + underline) → `data-low="1"` (toast with blank count) → 0 (the existing "Time's up" dialog). There is an optional Hide timer.

**Flags:** the rail shows them only when on (filled 16 px glyph + 3 px left bar on the row). The sheet tiles get a corner flag. The confirm dialog counts them.

**Coverage:** one exam shell for mc5, int_0_999, mixed and proof. Missing statements degrade per problem, never per exam.

## 4. Keep

- The split model: one question left, a stable 25-row list right, two columns of 13 + 12. All 25 rows plus Submit fit at 1024×768, 1280×800 and 1440×900 at the top of a run (last row y = 655–685).
- The live "n answered · n blank" summary, the current-row bar, row click to jump, and the inline rail picker (once unclipped).
- Keyboard A–E, ←/→, F, with the `kbd-hints` line under the question.
- No auto-advance after choosing (a misclick never moves you off the question).
- The phone bottom bar with the "Q 1/25 · 25 blank" chip and the 5×5 sheet of 48 px tiles.
- The confirm dialog wording, the official-scoring line, and the results card: big score, a 5×5 ✓/✕/– strip, *Rework my misses*, *Take this exam again*, pacing.
- Proof exams: Day 1 / Day 2, the 4:30:00 day timer, the Not tried / Idea / Solved / Written chips in both the pane and the rail, and the End Day 1 confirm.
- Dark mode of the run (`amc10-run-1280x800-dark.png`): the rail and choices keep their structure, and the inverted primary reads well.
