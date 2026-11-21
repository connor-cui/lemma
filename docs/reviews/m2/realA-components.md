# Visual critique, real library, round A: components

Date 2026-11-19. Lens: components (buttons, choices, answer tiles, inputs, toggles, chips, cards, dialogs, sheets, the action bar, the rail and results strip, every state).
Build: `apps/web/dist` as delivered, served by wrangler on 127.0.0.1:5240 (`--persist-to .wrangler/state-5240`). It was driven by one headless Chromium (Playwright 1.65) at 390×844 (touch), 900×1000, 1024×768, 1280×800 and 1440×900, in light and dark.
Screenshots: `docs/reviews/m2/shots/realA-components/`. `p-expr-1280.png` is the 404 page: tournament problems such as `hmmt-2018-february-geometry-2` have no `/p` page, so they were reviewed on their round page and in `/shuffle`.
Offline and the service worker are out of scope.

## 1. Verdict: 5/10

Most of the component kit holds up with real content. The choice card states (rest, hover, selected, tried, correct, your answer), the AIME field, the confirm dialog, the rail popover picker, the phone list sheet, the filter sheet and the results strip all look calm, consistent and modern in both themes, and focus rings are visible everywhere I tested.

Two defects pull the score down:
- **Layout collapse on resolve (Critical).** At 1024 px and wider, the "resolved" component state collapses the page layout on every real problem page and in the shuffler. The statement shrinks to 131 px (one word per line), and in the shuffler to 0 px (one letter per line). Figure-choice problems are broken the same way before any answer is given.
- **Dead difficulty meter (Major).** The difficulty meter is blank on all 16,811 rows because of a cascade-order bug.

Below those, the button system inverts its own hierarchy: disabled controls are drawn as white outlined pills that look more prominent than the enabled grey ones next to them. The phone exam also shows two full sets of navigation controls, and the proof self-assessment control fills its *default* state in black. Fix 01–03 and this lens is a 7. Fix 04–07 as well and it reaches 8 or more.

## 2. Problems, worst first

### CMP-RA-01 · Critical · The resolved state (and figure choices) collapses the problem layout at ≥ 1024 px
- **Where:**
  - `/p/<id>` after the second miss, after "Show answer" or after a correct answer: `p-mc-1280-resolved-top.png`, `p-mc-1280-dark-resolved.png`, `p-amc10-revealed-1440.png`, `p-aime-revealed-1280.png`.
  - `/shuffle` after "Show answer": `shuffle-revealed-1280.png`.
  - Figure-choice problems at rest: `/p/amc8-2006-10`, `p-figchoices-1280.png`.
- **Measured** (`.statement` width / `.problem-layout` `grid-template-columns`):

  | Page and state | Width | Statement before → after | Grid after |
  |---|---|---|---|
  | `/p/amc12-2012b-22`, resolved | 1280 | 622 → **131 px** (figure 474 → 113 px) | `131px 0 0 0 0 0 0 27.8px ×5` |
  | `/p/amc10-2023a-1`, revealed | 1024 | 622 → **187 px** | n/a |
  | `/p/amc10-2023a-1`, revealed | 1440 | 622 → **131 px** (statement 640 px tall) | n/a |
  | `/p/aime-2015ii-15`, revealed | 1280 | 622 → **22 px** | n/a |
  | `/shuffle`, revealed | 1280 | 622 → **0 px** (one character per line) | n/a |
  | `/p/amc8-2006-10` (figure choices), at rest | 1280 | **194 px** | n/a |

  - At 900 px the layout is fine (609 px), so the break starts at the 1024 breakpoint.
  - The choices jump to x = 435, 267 px wide, in what looks like a second column.
- **Cause:** the M1 rules in `apps/web/src/styles/components.css` lines 1310–1410 are still active:
  - `.problem-layout:has(.is-resolved)` and `.problem-layout:has(.choices-figures)` turn the aside into `display: contents`.
  - They then place its children at `grid-column: 8 / span 5` of a 12-column grid.
  - The M2 single-column `.problem-layout.is-stacked` (`apps/web/src/styles/m2.css:969`) defines only one track, so those placements create implicit columns that squeeze column 1.
- **Benchmark:** Brilliant and Khan Academy keep the question exactly where it was when the answer is checked. Feedback appears below or beside the answer, and the statement never reflows. A reveal state must not move the content the student is reading.
- **Fix** (`apps/web/src/styles/components.css`):
  1. Scope every rule from lines 1310–1410 to the two-column template only. Change `.problem-layout:has(.is-resolved)` to `.problem-layout:not(.is-stacked):has(.is-resolved)`, and do the same for `:has(.choices-figures)`.
  2. In the `.is-stacked` block in `m2.css` (≥ 1024), add `.problem-layout.is-stacked > * { grid-column: 1 / -1; }` as a guard.
  3. Add an e2e check to `e2e/visual-system.spec.ts`: at 1280 × 800, after "Show answer" on `/p/amc10-2023a-1`, `/shuffle` and `/p/amc8-2006-10`, `.statement` is at least 560 px wide.

### CMP-RA-02 · Major · The difficulty meter is blank on every row
- **Where:** `/problems` rows, the "About this problem" block on `/p`, and the shuffler. Zoom: `problems-meter-zoom.png`.
- **Measured:**
  - Sorted hardest first, 1959 IMO #3 (D ≈ 10.0) carries five `.dmeter-bar.ramp-7` bars. All five compute to `rgb(239,237,232)`, which is `--surface-2`, the same fill as an empty bar.
  - A D ≈ 0.5 row (`ramp-0` on bar 1) looks identical.
  - Filled bars also lose their 1 px edge (`.dmeter-bar[class*="ramp-"] { box-shadow: none }`). That leaves 3 × 10 px bars at about 1.07:1 against `--paper`: the meter shows nothing, on 16,811 rows.
- **Cause:** `.dmeter-bar { background: var(--surface-2) }` at `components.css:4165` comes after `.ramp-N { background: var(--ramp-N) }` at `components.css:6–29` and has the same specificity, so it wins.
- **Fix** (`components.css`): make the base rule lose. Use `:where(.dmeter-bar) { background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--line-strong); }`, or repeat the ramp with higher specificity: `.dmeter-bar.ramp-0 { background: var(--ramp-0) } … .dmeter-bar.ramp-7 { … }`. Add a unit or e2e check that a `ramp-7` bar's computed background differs from `--surface-2`.

### CMP-RA-03 · Major · Disabled buttons look more important than enabled ones
- **Where:**
  - Running exam Q1, the "←" arrow (`exam-amc10-run-1280.png`).
  - Phone bar "← Prev" (`exam-amc12-run-selected-390.png`).
  - Bank "Previous" (`problems-1280-light.png`).
  - Submit before a choice (`p-submit-disabled-zoom.png`, `shuffle-390.png`).
  - Dark retry state (`p-mc-1280-dark-retry.png`).
- **Measured:**
  - Disabled: `background: #fff` (`--surface`), `box-shadow: inset 0 0 0 1px #cdc9bf`, label `#5f6572`.
  - The enabled secondary beside it: `#efede8`, no ring, label `#1b1d22`.
  - On `--paper` `#f6f5f2`, the disabled pill is the *brighter* surface and the *only* one with an edge, so it reads as an outlined, raised button. On the exam header row, the disabled "←" looks like the one to press and the live "→" looks inert.
  - This comes from `components.css:4255` (CMPB-04) and `components.css:3703` (`data-empty`). Both override the visual-spec §3.1 value (`--surface-2` fill, no ring).
- **Benchmark:**
  - Apple HIG: disabled controls *recede* (lower contrast, no added chrome).
  - Brilliant's and Khan Academy's disabled "Check" is a flat grey fill with a muted label, never an outline that the enabled state lacks.
- **Fix** (`components.css:3703` and `:4255`): `background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--ink-3);`.
  - It keeps a shape but sits below the grey secondary.
  - For `data-empty` Submit, keep the label at `--ink-2` so the "Choose an answer first" press stays discoverable.
  - In dark, use the same tokens (`--line` `#2e3138`).

### CMP-RA-04 · Major · Duplicate controls: two nav sets on phones, two "Submit sheet" on desktop
- **Where:**
  - Phone: `/exams/amc12/2019b` running at 390 (`exam-amc12-run-selected-390.png`).
  - Desktop: `exam-amc10-run-1280.png`.
- **Measured:**
  - **Phone:** the question header has "←" (16,246), "Flag" (278,246) and "→" (330,246), each 44 × 44. The sticky bar has "← Prev", "Q 1/25 · 24 blank", "Flag" and "Next →" at y = 794. That is seven controls for three actions, and the header shows its own "1/25 done" while the chip says "24 blank".
  - **Desktop:** a primary "Submit sheet" sits in the sheet header (1016,174) and a second, secondary "Submit sheet" at the rail foot (873,683). These are two looks for one irreversible action, 509 px apart.
- **Benchmark:** Bluebook (from the College Board's public guides) has one Back/Next pair at the bottom and one question-navigator button. Its submit lives only at the end of the module.
- **Fix:**
  - `apps/web/src/styles/m2.css`: inside `@media (max-width: 839px)`, add `.q-arrow, .q-flag { display: none; }` and keep the bar, which is in thumb reach.
  - In `apps/web/src/islands/SplitView.tsx`, drop the rail-foot Submit, or turn it into a tertiary "Review blanks (20)" that jumps to the first blank.

### CMP-RA-05 · Major · Proof self-assessment fills its default state
- **Where:** `/exams/imo/2023` running (`exam-imo-run-1280.png`) and `/p/usamo-2019-1` (`p-proof-1280.png`).
- **Measured:**
  - "Not tried" (the default checked radio) is a filled `#1b1d22` pill with white 600 text on every row: three in the rail plus one in the panel.
  - That is the same fill as the primary button and the chosen-answer bubble, so before any work the page shows four black "answers".
  - The real progress states (Idea, Solved, Written up) are grey and look *less* chosen than the empty default.
  - This contradicts visual-spec §3.7 ("Blank chosen (default): nothing filled").
- **Fix** (`.proof-assess` and `.rail-proof` in `m2.css` around lines 467 and 522):
  - Checked "none" gets a transparent fill with `--ink-3` text and no ring.
  - "Idea" gets `--surface-2` with a 1.5 px `--action` ring.
  - "Solved" and "Written up" get the `--action` fill. "Written up" also gets a leading ✓.
  - The rail then shows how far you got at a glance, as a ramp.

### CMP-RA-06 · Major · The answer rail is noisy at rest, and flagged rows are hard to find
- **Where:** `/exams/amc10/2023a` running at 1280 (`exam-amc10-run-1280.png`, `exam-amc10-several-1280.png`) and AIME (`exam-aime-run-1280.png`).
- **Measured:**
  - At rest the rail draws 25 dashed 44 × 28 pills and 25 outlined 16 px flag glyphs at `#5f6572`, which is 50 marks in a 340 × 470 card.
  - The flagged state changes only the glyph fill (outline to solid). Row and pill are unchanged, so in `exam-amc10-several-1280.png` the one flagged row (#1) is hard to tell from the other 24.
  - Rail flag targets are 28 × 28 and rows are 30 px. That passes 2.2 AA (24 px) but is cramped next to 44 px everywhere else.
- **Benchmark:** Bluebook's navigator shows a flag *only* on flagged questions (a red bookmark on the tile), with unanswered tiles as dashed boxes. The mark appears only when it means something.
- **Fix** (`m2.css`, `.rail-flag` around lines 546–631):
  - Hide the idle flag on pointer devices: `@media (hover:hover){ .rail-row:not(:hover,:focus-within,.is-current) .rail-flag:not(.is-on){ opacity:0 } }`.
  - Give flagged rows a `--warn` glyph plus a 3 px `--warn` tick on the row's right edge.
  - Replace the dashed blank pill with a borderless `--surface-2` pill holding a `--ink-3` "–". Dashed is reserved for the graded "blank" strip cell, where it already means "left blank".

### CMP-RA-07 · Major · Miss and retry states are inconsistent on `/p`
- **Where:** `/p/amc12-2012b-22`. Screenshots: `p-mc-390-resolved.png`, `p-mc-1280-dark-retry.png`, `p-raster-1280-after1.png`.
- **Measured:**
  - **After the first miss:** the banner is the wrong-wash "✕ Not (A). One try left.", with "Try again" as the primary.
  - **After pressing Try again:** the banner turns neutral `--surface-2`, "One try left." with no glyph, and Submit drops to the disabled look (03).
  - **After the second miss:**
    - Choice A ("Tried") falls back to `#fff` with a `#cdc9bf` border and an `--ink-3` mark.
    - Choice B ("Your answer") keeps the `#fcefe6` wash and the `#a84e0a` border.
    - Both are wrong picks, but they have different weights.
- **Fix** (`components.css`, the `li.is-tried` / `li.is-yours` block at lines 676–716): find the later `.is-resolved` override that resets `li.is-tried .choice` and exclude `li.is-tried` from it, so both wrong picks keep the wash and ring (spec §3.2, "your wrong pick after reveal: as tried"). Keep the ✕ glyph and `--wrong` lead word in the retry banner: "✕ Not (A). One try left."

### CMP-RA-08 · Minor · The free-answer field has no commit state, plus noisy helper text
- **Where:** tournament round pages (`exam-hmmt-1280.png`, `exam-hmmt-typed-1280.png`), `/shuffle` (`shuffle-1280.png`) and AIME (`exam-aime-invalid-1280.png`).
- **Measured:**
  - The 384 × 44 field has no button. After Enter, the only feedback is a small "Saved on this device." line.
  - The helper starts with a stray footnote "*" that has nothing to refer to.
  - There is no format hint for answers like `13/2` or `3√2`.
  - The AIME field shows two hints for one rule: "A whole number from 0 to 999" and "* Answer is an integer from 0 to 999 (leading zeros optional)" (`apps/web/src/lib/formats.ts:16`, `AIME_NOTE`).
  - The AIME field strips letters silently, so its specified invalid state is never shown (fine), but nothing says why the letters were removed.
- **Fix:**
  - Delete the leading "* " in `formats.ts` and drop the duplicate AIME note; keep "A whole number from 0 to 999 (leading zeros optional)".
  - In the free-answer island, add a trailing ✓ "Saved" chip (`small`, `--ink-2`, 28 px tag-chip style) that appears on save, and a placeholder "e.g. 13/2 or 3√2".

### CMP-RA-09 · Minor · Disclosures have no consistent affordance
- **Where:** the `/exams` decade/year groups (237 `summary` elements, `exams-1280.png`), the `/shuffle` "Filters 15860 problems" bar (`shuffle-1280.png`) and the exam aside's "About these sources".
- **Measured:**
  - The `/exams` summaries are `display:flex` with no marker (44 px rows that read as headings).
  - The shuffle filter bar is a white 48 px, 16 px-radius card with no chevron.
  - The aside disclosures do show a ▶ marker.
  - That gives three looks for one control.
  - "1 exams" appears on 30+ rows (`apps/web/src/pages/exams/index.astro:103`).
- **Fix** (`components.css`): add one `.disclosure > summary` with a 16 px chevron SVG (inline in markup, not a data URI). The chevron rotates 90° on `[open]` over `--dur-1`, and the hover is `--surface-hover`. Use it for all three. Pluralise with `n === 1 ? 'exam' : 'exams'`.

### CMP-RA-10 · Minor · "Read problems:" looks like a control but isn't one
- **Where:** exam start pages (`exam-amc10-idle-1280.png`) and tournament rounds.
- **Measured:** "On this page", "Paper" and "Web page: AoPS Wiki ↗" sit 24 px apart with no separators. The first two are inert `span`s next to a real link, so they read as tabs (`.rs-options`, `components.css:3218`).
- **Fix:** render one sentence, "Read on this page, on paper, or on the AoPS Wiki ↗". Or make the inert items 28 px read-only tag chips (`--surface-2`, `--ink-2`) as visual-spec §3.12 defines.

### CMP-RA-11 · Minor · Cards and rows don't scale to 1,268 exams and 16,811 problems
- **Where:** `exams-1280.png`, `exams-390.png`, `problems-390-filtered.png`, `exam-ahsme1985-1280.png`.
- **Measured:**
  - **Exam cards:** each is 357 × 140 px for two 15 px lines plus a "Open ›" label styled as a button but not focusable on its own. "Problems on screen" appears as plain text on some cards and not others in the same row.
  - **Contest pills at 390:** the pills wrap "AMC 8", "AMC 10" and "AMC 12" onto two lines (60 px tall next to 44 px).
  - **Bank rows:** every one carries a "Shown here" chip, which carries no information when the whole library is shown here. The topics cell often holds only "· figure", with a stray leading dot.
  - **AHSME exam page:** 30 underlined default links ("1985 AHSME #1" …) in a card, with no first line and no difficulty.
- **Fix:**
  - `ExamCard.astro`: a 56 px row variant (title, then meta in `small`, with "On screen" as a tag chip) in a 3-column list. Drop "Open ›".
  - `.segmented a { white-space: nowrap }`.
  - `BankFilter.tsx`: hide "Shown here" when every result has text, and join topics with " · " only between items.
  - `[exam].astro`: list AHSME problems as bank rows (title, meter, first 80 characters of the statement).

### CMP-RA-12 · Polish
- The overflow menu items still use `.link-btn` (`exam-amc10-overflow-1280.png`); spec §3.1 renamed it `.btn-tertiary`.
- The phone list sheet (`exam-amc12-sheet-390.png`) has no grab bar, although the bank filter sheet has a 36 × 4 px one. Pick one sheet anatomy.
- The results strip uses fixed 80 px cells, so it ends at x = 1071 inside a card that ends at 1200, leaving 129 px of dead space. Use `grid-template-columns: repeat(5, minmax(44px, 1fr))`. The summary line "Answered 5, correct 1, blank 20" omits "4 wrong".
- On `/p`, the "Topics" label renders with an empty value (`p-raster-1280-after1.png`). Hide the row when there are no topics.
- Exam start card copy, "Keep your paper or PDF open beside this sheet", is stale now that every question is listed on the page (`exam-amc10-idle-1280.png`).

## 3. Proposed component system (deltas only)

| Component | State | Target |
|---|---|---|
| `.btn` secondary | rest / hover / press | `--surface-2` fill, `--ink` 500; hover `--surface-hover` + 1 px `--line-strong` ring; press `scale(.98)` |
| `.btn` any tier | disabled | transparent fill, `inset 0 0 0 1px var(--line)`, `--ink-3` label, `cursor: not-allowed` (never brighter than rest) |
| `.btn-primary[data-empty]` | empty Submit | as disabled, but label `--ink-2` |
| Exam nav | < 840 | bottom bar only (Prev · chip · Flag · Next); header shows "Question n of N" without buttons |
| Exam submit | all widths | exactly one Submit, in the sheet header (primary) |
| Rail row | rest | number `--ink-2`, blank pill borderless `--surface-2` "–" 44 × 28, flag hidden (hover devices) |
| Rail row | answered | pill `--action` fill, `--on-action` 600 |
| Rail row | flagged | `--warn` solid flag (always visible) plus a 3 px `--warn` right tick |
| Rail row | current | `--surface-hover` fill, 3 px `--action` left bar (kept) |
| Proof chips | none / idea / solved / written | transparent `--ink-3` / `--surface-2` + 1.5 px `--action` ring / `--action` fill / `--action` fill + ✓ |
| Difficulty meter | per bar | 3 × 10 px, `--radius-xs`; empty = `--surface-2` + 1 px `--line-strong`; filled = `--ramp-n` (edge kept for ramp-0–3) |
| Choice card, wrong picks | tried and "your answer" after resolve | both `--wrong-wash`, 1.5 px `--wrong` ring, hollow ✕ badge |
| Retry banner | after Try again | "✕ Not (A). One try left." in `--wrong-wash`, unchanged from the miss |
| Disclosure | closed / open | 44 px summary, 16 px chevron at `--ink-3`, rotate 90° over 120 ms, hover `--surface-hover` |
| Free answer | saved | 28 px pill "✓ Saved" (`--surface-2`, `--ink-2`, `small` 500) beside the field |
| Exam list row | rest / hover | 56 px, `--surface`, `--radius-md`, title `ui` 600, meta `small` `--ink-2`, tag chip for "On screen"; hover `--shadow-2` |
| Problem layout | resolved, ≥ 1024 | must not change the statement's width or position (single column stays single column) |

## 4. Keep

- **Choice cards:** the 32 px letter badge (hollow, then filled, then ✕, then ✓), the right-aligned mark word, 64 px rows and the inset selection ring with no layout shift. In dark, the near-white selected disc reads well (`exam-amc10-run-1280-dark.png`).
- **Rail popover picker:** the A–E plus "Blank" picker is fast and clear (`exam-amc10-rail-ans-click-1280.png`).
- **Sheets:** the phone 5 × 5 list sheet with 48 px tiles and a dashed-for-blank style (`exam-amc12-sheet-390.png`), and the bank filter sheet with its "Clear all" / "Show 1307 problems" foot (`problems-390-sheet-checked.png`).
- **Submit confirm dialog:** 420 px, 16 px radius, `--shadow-3`, a counts sentence and the primary on the right (`exam-amc10-submit-confirm-1280.png`).
- **Results card:** score numeral, proportion bar and the 5 × 5 strip with ✓ / ✕ / dashed blank cells (`exam-amc10-graded-1280.png`).
- **Active filter chip:** 32 px pill in `--accent-wash` with a × (`problems-390-filtered.png`).
- **Focus:** 2 px accent outline at 2 px offset on buttons, and the paper-plus-accent ring on choice cards (`p-choice-focus-zoom.png`).
- **Overflow menu:** 44 px items, with the danger item separated by a rule.
