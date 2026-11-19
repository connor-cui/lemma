# Visual round A: fixes

Date 2026-11-19. Fixes for `docs/reviews/visual/roundA-{brand,typography,layout,colour,components}.md`. WP-A now owns
every `apps/web` and `e2e` file. "Test" names the check that proves the change: `vs` = `e2e/visual-system.spec.ts`,
`brand` = `e2e/brand.spec.ts`, `layout` = `e2e/layout.spec.ts`, `contrast` = `apps/web/test/contrast.test.ts`.

## Components (roundA-components.md)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| CMPR-01 Critical | Fixed | `AnswerBox.tsx`: `onFocusIn` scrolls a choice into view only for keyboard focus (`html[data-kbd]` or `:focus-visible`), never on a pointer press; `revealIfHidden` treats the action bar as an obstruction only when it is pinned to the bottom (`bottom ≠ auto`). | vs "CMPR-01: one mouse click selects each figure-choice tile at 1280 × 800, and the page does not move" (all five tiles, scrollY unchanged); layout WB-02 still passes (keyboard path) |
| CMPR-02 Major | Fixed | `components.css`: "Submit" short label below 420 px (was 360); header `nowrap`, primary and "⋯" `flex: none`, count truncates; timer at the h3 size. | vs "CMPR-02 … at 360 / 390 px with 11 answers" (no sideways scroll, "⋯" inside the card) |
| CMPR-03 Major | Fixed | `p/[slug].astro`: an error line inside the AIME fieldset, directly under the field. `AnswerBox.tsx`: range errors go there, with `aria-invalid` and `aria-describedby` on the field; typing clears it; the form carries `data-graded="wrong|correct"`. CSS: `--danger` border + 3 px `--danger-wash` halo when invalid; a graded miss is a 2 px `--wrong` ring on a white field with readable digits, not the disabled look. | vs "CMPR-03 …" (invalid, ≤ 16 px gap, danger border, cleared on typing, wrong ring + surface fill after a miss); saving.spec TEC alert check unchanged |
| CMPR-04 Minor | Fixed (look) / kept (semantics) | Empty Submit is a white pill with a 1 px `--line-strong` ring, `--ink-3` text, `not-allowed`: distinct from the `--surface-2` Hint. `aria-disabled` is **not** added: Playwright treats it as disabled, and ~20 suites use "Submit is enabled" as their hydration signal; the button stays operable and says "Choose an answer first". | vs 8.5-21 (updated expectation: `--surface` fill) |
| CMPR-05 Minor | Fixed | `AnswerBox.tsx`: the first missed answer is kept (`tried`, also saved in the card) and keeps "Tried" after a solve on the second try; resolved cursor is default. | vs "CMPR-05 …" |
| CMPR-06 Minor | Fixed | The blank control is drawn after the track (CSS `order`), invisible until a letter is chosen, then a "×" clear control (`--ink-2`, hover disc). It stays first in the DOM so arrow keys go Blank → A in WebKit too (WB-04), and it shows for keyboard focus. Preview rows match. | layout WB-04, responsive 44 px tiles (unchanged) |
| CMPR-07 Minor | Fixed | `::file-selector-button` as a secondary pill; `select { appearance: none }` with a CSS-drawn chevron (gradients, no image); the grab bar `flex: none` (it was squeezed to 0 px). | screenshots `settings-*`, `bank-*` |
| CMPR-08 Minor | Fixed | `DifficultyBadge.tsx`: a 32 × 6 px pill meter whose fill is D/10 (classes `.dm-1…10`, no inline style) in the ramp colour; rough ratings get a dashed outline, not dotted segments. | brand/vs typography and a11y suites |
| CMPR-09 Polish | Fixed | Correct strip cells get a 1 px `--correct-line` ring (new token); wrong keeps its 1.5 px ring. | vs 8.2-11 |
| CMPR-10 Polish | Fixed | Dialog actions `row-reverse` from 640 (primary right); dialog secondaries on `--surface-hover` with a ring; score-card buttons full width on phones; 12 px between the banner and Try again; text choices `min-height: 64px`. | vs 8.5-23; screenshots |

## Colour (roundA-colour.md)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| ROUNDA-COL-01 Major | Fixed | Ramp at full strength in both themes everywhere (curve, bank meter, rail histogram). "Rough" is a shape: a dashed 1.5 px edge in the page colour (or `--rule` on light low steps), never an alpha tint. Tokens `--ramp-edge-low`, `--ramp-dash-low/high`. Legend: "Bars with a dashed edge are early estimates." | contrast (dark steps ≥ 3:1); screenshots |
| ROUNDA-COL-02 Minor | Fixed | Result-row status words are pills (`.status-pill`, wash + state ink); solution and source links next to them are `--ink-2`, accent on hover. | screenshots `exam-graded-*` |
| ROUNDA-COL-03 Minor | Fixed | `--correct-line` (light `#9cc3e0`, dark `#2f6f99`) ring on correct strip cells. | contrast "--correct-line is a visible (decorative) ring" |
| ROUNDA-COL-04 Minor | Fixed (look), see CMPR-04 | | |
| ROUNDA-COL-05 Polish | Fixed | Disclosure summaries ("Description of figure", "Curve as a table", "About these sources", "Topics …") are `--ink-2`; the accent is left to navigation and actions. | screenshot `p-idle-*` |
| ROUNDA-COL-06 Polish | Kept | Every danger use already has a verb ("Clear the sheet…", "Delete it", "Start over") and warn has "!". | — |
| ROUNDA-COL-07 Polish | Fixed | `StorageStatus.tsx`: the unprotected / at-risk headline is a `.notice-warn` (warn wash + "!"). | screenshot `settings-*` |
| ROUNDA-COL-08 / COL-12 | Fixed (theme) / deferred (shade) | Settings → Appearance: Light / Dark / System (segmented radios). Stored per device (`localStorage.theme`), applied before first paint by a 120-byte inline script in `Base.astro` whose SHA-256 `astro.config.mjs` adds to `script-src` (`src/lib/theme-boot.mjs` holds the one copy). Tokens: `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` plus `:root[data-theme="dark"]`; every dark-only component rule became a token (`--card-edge`, ramp edges), so nothing else needed a theme selector. The diagram shade (COL-04) belongs to the content pipeline (C15 hashes): not touched. | vs "COL-12: the light / dark theme … before first paint"; contrast "data-theme dark has exactly the system dark tokens"; csp.spec (no violations) |

## Layout (roundA-layout.md)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| LAYOUT-R01 Major | Fixed | `/exams`: while no contest has more than 3 exams, one card grid with the contest as an overline on each card (drawn above the name with CSS order, so the link's name still starts with the exam); per-contest sections return from 4. Anchors `#amc10` etc. stay. | brand "one card per exam …" (updated: compact mode) |
| LAYOUT-R02 Major | Fixed | Hero columns centred on each other; H1 18ch + `text-wrap: balance` (3 lines); specimen shows A–C with the fade at every width and floats its figure beside the question from 1024 (card ends ≈ 664, link ≈ 690 at 1280 × 800); "How it works with your own copy ›" now closes the third feature card. | brand 8.4-19 (C on screen at 1280 × 800) |
| LAYOUT-R03 Major | Fixed | Phones/tablets: the exam reads start card or score → sheet / rows → pacing and topics → reading source → preview (CSS order in one region; DOM order unchanged). The start card's title is "Take this exam", so "Answer sheet" appears once. | screenshots `exam-*-390-*` |
| LAYOUT-R04 Minor | Fixed | Section gap (`--space-section`) after the score card; strip cells fill cols 7–12 up to 80 px; the rows get an h3 "By problem" level with "Pacing". | vs 8.4-17 (score and strip on screen) |
| LAYOUT-R05 Minor | Fixed | Desktop figure cap `max(12rem, min(100dvh − 32rem, 18rem))` (288 px at 800 tall). | vs 8.4-16, plate.spec width rule |
| LAYOUT-R06 Minor | Partly fixed | From 1280 the figure-choice page uses the text page's split (tiles cols 1–7, answer column from col 8: one aside edge). Overlaying the letter and Enlarge on the plate would put theme-coloured pixels over the figure that C20 compares between themes, so the 3 + 2 set still needs a short scroll at 1280 × 800. | layout VA-06 (≥ 160 px at 1024 and 1280) |
| LAYOUT-R07 Minor | Fixed | Attribution 24 px under the problem, "About this problem" a section below it; Prev/Next cards on the grid (Prev cols 1–7, Next cols 8–12, level with the answer panel). | screenshots |
| LAYOUT-R08 Minor | Fixed | Settings: Appearance, Local data, then "Send your progress" and "Bring progress here" as two cards with overline captions (MoveProgress split). | round-b UI-B-01, saving TEC-07 |
| LAYOUT-R09 Polish | Fixed | Bank rows and header no longer bleed 8 px past the well. | screenshot `bank-*` |
| LAYOUT-R10 Polish | Partly fixed | Sheet card padding 24 px from 640 and the card fills cols 1–8, except 1024–1279 where 16 px keeps the two-column sheet (584 px inside) for the 25-rows rule. | layout "AMC sheet … all 25 rows" |

## Typography (roundA-typography.md)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| RA-TYPO-01 Major | Fixed | `PacingChart.tsx`: 12 px ticks, x labels 8 px clear of the markers, the y "0" lifted off the x axis, no axis title (the caption says "across, the problem number; up, minutes"). | round-a VA-14, a11y |
| RA-TYPO-02 Minor | Fixed | See LAYOUT-R02. | brand |
| RA-TYPO-03 Minor | Fixed | Timer at the h3 size (17/24 → 19/24), tabular, 600. | vs 8.1-6 |
| RA-TYPO-04 Minor | Deferred | Text-style fractions in choices are `packages/render` (content owner) and change C15 hashes. | — |
| RA-TYPO-05 Minor | Fixed | Table heads in sentence case, `small` 500 `--ink-2`. | vs 8.1 |
| RA-TYPO-06 Polish | Fixed | The Enlarge / Description row aligns on the baseline. | screenshots |
| RA-TYPO-07 Polish | Fixed | `--lh-lede: 32px` from 1024. | — |
| RA-TYPO-08 Polish | Fixed | The "This problem" marker label sits above the plot with clearance (row 92 units, plot top 42). | screenshots |
| `text-wrap: pretty` | Done | On prose, ledes, card copy and doc paragraphs. | — |

## Brand (roundA-brand.md)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| RA-BRAND-01 Major | Fixed | See LAYOUT-R02. | brand 8.4-19 |
| RA-BRAND-02 Major | Fixed (titles) / deferred (names) | Every page H1 is Source Serif 4 600 (sizes unchanged). Problem names stay "Original problem n" as the coordinator decided; the label is the same in the breadcrumb, H1, bank row and specimen overline. | vs 8.1 (weights, tracking) |
| RA-BRAND-03 Major | Fixed | One fixture warning per view (the per-card "Practice key" line is off while the page shows the fixture line); "Timed, under a minute used." / "1 minute"; start card "Take this exam"; the landing curve's repeated caption removed and the legend in plain words. The secondary rows still read "#1 #15 #25" under "AMC 10"/"AIME", now explained by the legend. | brand (no per-card key line); vs 8.6 |
| RA-BRAND-04 Major | Fixed | See LAYOUT-R01, plus a "Start ›" cue ("Open ›" once the exam has a status) and 140 px cards. | brand |
| RA-BRAND-05 Minor | Fixed | `public/og.png` (1200 × 630: overline, mark, "Lemma" in Source Serif 600, the promise) made by `apps/web/scripts/gen-og.mjs` from the self-hosted fonts and `site.ts`, offline, with the Playwright Chromium already installed (a dev-time step like `gen-icons.mjs`, not part of `astro build`, so the build needs no browser). `og:image` (+ size, alt) and `twitter:card` in `Base.astro`. | static scan; screenshot of og.png |
| RA-BRAND-06 Minor | Fixed | The third card has a full sentence and the sources link. | screenshots |
| RA-BRAND-07 Polish | Partly fixed | The note sits under the chart; the chart keeps cividis (data colour). No surface card added. | — |
| RA-BRAND-08 Polish | Fixed | The phone contest links (only in the sectioned index now) are plain chips, not a segmented control without a current item. | brand switcher test |

## Tests changed because the spec changed

- brand.spec "one card per exam …" and the phone switcher test: compact grid when every contest has ≤ 3 exams; no per-card key line.
- visual-system 8.5-21: the empty Submit fill is `--surface` (CMPR-04).
- New: CMPR-01, CMPR-02 (360 and 390), CMPR-03, CMPR-05, COL-12 (light and dark) in visual-system.spec; two contrast tests.

## Not done, and why

- `aria-disabled` on the empty Submit (CMPR-04, COL-04): would make ~20 existing suites' hydration checks treat Submit as disabled; the visual state is fixed and the control stays operable by design.
- Overlaid badge / Enlarge on figure tiles (LAYOUT-R06): conflicts with C20.
- Problem titles (RA-BRAND-02 second half), stacked fractions (RA-TYPO-04), diagram shade (COL-04): content / render pipeline.
- "Original problem © the Trainer contributors" in the attribution line comes from the content files (the old name); flagged for the content owner.

## Results (honest counts, final build)

- `npx vitest run`: 686 / 686 (34 files). `npx tsx tools/scripts/typecheck.ts`: all ok. `npx biome check .`: clean (386 files).
- Content build OK; bad fixtures: 44 / 44 rejected as expected. Site build OK; static scan OK (159 files); JS up front: /p 21.0 KB, exam pages 26.4 KB, /settings 15.0 KB (≤ 35 KB; the theme boot adds ~0.1 KB inline).
- Playwright Chromium full: **243 passed, 0 failed, 1 skipped**.
- Playwright WebKit full: **115 passed, 1 failed, 1 skipped**. The failure was layout "no horizontal scroll from 320 to 1920 px" hitting the 60 s test timeout on a `page.goto` (100 loads) while I was taking screenshots on the same machine; re-run alone on the same build it passed (21.5 s). No assertion failed.
- Screenshots: `docs/reviews/visual/shots/fixes-A/` (state × 390/768/1280/1440 × light/dark, plus the landing and exams index at 390 and 1280).
