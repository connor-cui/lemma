# Visual critic: colour (2026-11-27)

Lens: colour only (neutral ramp, accent use, contrast, correct / wrong / warn states, the difficulty ramp, dark-theme parity, focus rings, hover and pressed states).
Target: the live site https://lemma.math-prep.workers.dev (today's deploy). Source read-only: `apps/web/src/styles/*.css`, `tokens.css`, islands.
Screenshots: `reports/2026-11-27_visual-critic_shots/colour/` (519 files).

## Method

- Headless Edge through Playwright (`channel: 'msedge'`; the repo's Playwright browsers aren't installed). No local server: everything was run against the live site. Every browser was closed when its script finished.
- **Static pass:** 15 routes (`/`, `/exams`, `/exams/amc10/2025a`, `/exams/aime/2025i`, `/problems`, `/problems/amc10`, `/p/amc10-2025a-10`, `/shuffle`, `/mini`, `/diagnostic`, `/progress`, `/settings`, `/about/difficulty`, `/about/sources`, a 404), each at 375×812, 768×1024 and 1280×800, light and dark (`prefers-color-scheme` emulation), each at the top, middle and bottom scroll positions. Files: `static_<route>_<p375|t768|d1280>_<light|dark>_<top|mid|bot>.png`.
- **State pass:** at the same 3 widths × 2 themes: problem selected, keyboard focus, first miss, Tab focus after a miss, revealed after two misses, solved, solution open, "Show answer without trying", Ask Lemma open, home specimen miss and solution, a timed exam running / answered / mid-scroll / submit dialog / graded with the pacing chart, an untimed AIME, a practice mini running and graded, the diagnostic (4 answers plus "I don't know"), /progress after activity, and the Settings theme switch. Files: `flow_*.png`. Zooms at 3× DPR: `zoom_*.png`.
- **Measured audits:**
  1. A text-contrast walk of every visible text node on every route in both themes. It composites opacity and translucent backgrounds and reports anything within 0.3 of its WCAG threshold.
  2. A hover audit that hovers every button, chip, tab and cell on 9 pages and states in both themes and measures label contrast while hovered.
  3. A node script for WCAG ratios plus CIE76 ΔE under Machado deutan and protan simulation, for the token pairs cited below.
- Benchmarks: brilliant.org and linear.app home pages (`bench_*.png`), plus the repo's own measured Apple notes (`docs/design/references/apple.md`).
- Leaderboard: practice minis only, no name entered.

## Verdict: 7/10

The token layer is well built. Every colour in component CSS goes through a token (the only raw hexes are the C20 plate), the published ratios hold up when measured, and the contrast walk found no real text failures on any static page in either theme. Light and dark themes match closely. The blue ✓ / orange ✕ pair, which stays readable under colour blindness, is a better choice than the usual green/red.

Where it loses points is in how the tokens are applied:
- **Two class-name and selector bugs ship broken colour on live pages.** The mini's sticky bar is transparent, and the problem-map legend swatches are all identical.
- **One pressed+hover state is unreadable.** "I don't know" drops to 1.14:1.
- **The same answer state is drawn four different ways** across the problem map, the progress map, the results strip and the mini review.
- **Ink fill means four different things.** It marks the primary action, a selection, an active filter and an answered question, so on several screens the one black primary has three to five black rivals.

Fixing the top three is a few lines each. The state table and the ink overload need a short design decision.

---

## Findings, ranked

### COL-01 · High · The mini's sticky run bar is transparent, so the clock and Finish sit on top of scrolling problem text
- **Where:** `/mini` → Practice mini (and Today's mini), every width, both themes, any scroll position past the first card.
- **Screenshots:** `flow_mini_answered_d1280_light.png`, `flow_mini_answered_t768_dark.png`, `flow_mini_midscroll_p375_dark.png`.
- **Measured:**
  - The bar's computed values are `background-color: rgba(0,0,0,0)`, `display: flex`, `height: 44px` and `padding: 0`.
  - `mini.css` asks for `background: var(--paper)`, a grid layout and `padding: var(--sp-2) 0`.
  - On a 375 px phone the "14:58" clock, "5 of 5 answered" and "AMC 10 · Practice mini" render on top of the statement text and can't be read. That's the timed mode, where the clock matters most.
- **Cause:** a class-name collision. `components.css:2870` defines `.mini-bar` for the difficulty-curve bar buttons (`background: none; height: var(--target); padding: 0; display: flex`), and it wins over `mini.css:209` `.mini-bar` (the run bar, `Mini.tsx:429`).
- **Fix:** rename the run bar. In `Mini.tsx`, `class="mini-bar"` → `class="mini-runbar"`, and in `mini.css` rename `.mini-bar`, `.mini-bar > p` and the 640 px rule to `.mini-runbar`. As a guard, scope the curve rule in `components.css` to `.mini-curve > .mini-bar`. The intended values then apply: `background: var(--paper); box-shadow: 0 1px 0 var(--line);`. To match the exam header's sticky edge, use `box-shadow: var(--edge-top), 0 1px 0 var(--line-strong)`.
- **Benchmark:** Apple's sticky bars are opaque or blurred (`rgba(250,250,252,.8)` + `backdrop-filter`, `apple.md` §10) and never let content show through unblurred.

### COL-02 · High · The problem-map legend shows five identical white squares
- **Where:** `/problems/amc10` (and every `/problems/<contest>` map), every width, both themes, top of the page.
- **Screenshots:** `zoom_bank_legend_light.png`, `zoom_bank_legend_dark.png`, `static_bankA10_d1280_light_top.png`.
- **Measured:** all five `.cell-demo` swatches ("not tried", "solved", "missed", "tried", "not on this site") compute to the same `#4a4f59` text on `#ffffff` with a `#cdc9bf` border in light (and `#b9bcc4` / `#1d1f24` / `#3b3e46` in dark). The legend can't teach the encoding it labels.
- **Cause:** the state rules in `m2.css:1949-1970` are `.cell.is-solved`, `.cell.is-missed`, `.cell.is-tried` and `.cell.is-none`. The swatches are `.cell-demo.is-*`, so no state rule matches them.
- **Fix (`m2.css`):** widen each selector. For example `:is(.cell, .cell-demo).is-solved { … }`, and the same for `.is-missed`, `.is-tried` and `.is-none`. Keep the 22 px demo size.

### COL-03 · High · "I don't know", when pressed and hovered, falls to 1.14:1 (light) and 1.21:1 (dark)
- **Where:** `/diagnostic` → any question → "I don't know" while the pointer is still over it (that is, straight after the click), desktop, both themes.
- **Screenshots:** `flow_diag_q5_d1280_dark.png` (the button at the bottom left looks empty), `zoom_diag_idk_light.png`, `zoom_diag_idk_dark.png`.
- **Measured:**
  - Label `#ffffff` on `#f2f0eb` = **1.14:1** (light).
  - `#15161a` on `#24272d` = **1.21:1** (dark).
  - It was the only failure in the hover audit across 9 pages and states and both themes.
- **Cause:** `.diag-idk.is-on` (`diagnostic.css:123`) sets `background: var(--action); color: var(--on-action)`. The general `.btn:hover` (`base.css:338`) has the same specificity, comes later in the cascade, and swaps the background to `--surface-hover` while the `--on-action` colour stays.
- **Fix (`diagnostic.css`):**
  ```css
  .diag-idk.is-on,
  .diag-idk.is-on:hover { background: var(--action); color: var(--on-action); box-shadow: none; }
  @media (hover: hover) { .diag-idk.is-on:hover { background: var(--action-hover); } }
  .diag-idk.is-on:active { background: var(--action-press); }
  ```
  Then grep for every other `.is-on` / `[aria-pressed="true"]` toggle that's also a `.btn` and add the same hover override. None others failed today, but the trap is general.

### COL-04 · Medium · One answer state is drawn four different ways, and "tried" changes hue between pages
- **Where:**
  - `/problems/amc10` map: `static_bankA10_*`.
  - `/progress` map: `flow_progress_d1280_light_mid.png`.
  - Exam results strip: `zoom_results_strip_light.png`.
  - Mini review: `flow_mini_result_d1280_light.png`.
  - Choice cards: `flow_prob_revealed_d1280_light.png`.

| State | /problems map (`m2.css`) | /progress map (`practice.css`) | Results strip | Mini review | Choice card |
|---|---|---|---|---|---|
| Solved | solid `--correct` fill | solid `--correct` fill | `--correct-wash` + 1 px `--correct-line` (#9cc3e0) | filled blue disc ✓ | wash + 2 px ring + filled ✓ badge |
| Missed | `--wrong-wash` + 1 px `--wrong` ring + orange digit | **solid `--wrong` fill**, white digit | wash + 1.5 px `--wrong` ring + ✕ | **filled** orange disc ✗ | wash + ring + filled ✕ corner badge |
| Tried | **2 px dashed `--wrong`** | **`--warn-wash` + `--warn` ring (amber)** | n/a | n/a | 1 px dashed `--wrong` + hollow ✕ badge |

- **What's wrong:**
  - A student who learns "orange outline = missed" on /problems sees a solid orange fill for the same thing on /progress.
  - "Tried" is orange-dashed on one map and amber on the other. Also the ✕ glyph changes (✕ U+2715 against ✗ U+2717 in the mini review).
  - The spec's rule (§2.3.3: wrong = *hollow* badge) holds on the choice card only.
- **Fix:** adopt the one state table in "Proposed system" below. Concretely:
  - `practice.css:236-246`: `.pmap-cell.is-missed` → `background: var(--wrong-wash); box-shadow: inset 0 0 0 1.5px var(--wrong); color: var(--wrong);`.
  - `.pmap-cell.is-tried` → `background: transparent; box-shadow: none; outline: 1.5px dashed var(--wrong); outline-offset: -1.5px; color: var(--wrong);`.
  - `mini.css:203` `.mini-review .is-wrong .mini-mark` → `background: transparent; box-shadow: inset 0 0 0 1.5px var(--wrong); color: var(--wrong);`, and use ✕ (U+2715) in `Mini.tsx`.

### COL-05 · Medium · On the results strip a correct answer looks weaker than a wrong one
- **Where:** `/exams/amc10/2025a` graded, all widths, both themes, at the top of the results card.
- **Screenshots:** `zoom_results_strip_light.png`, `flow_exam_results_d1280_dark.png`.
- **Measured:**
  - Correct cell edge `--correct-line` `#9cc3e0` on `#ffffff` = **1.86:1** (light). In dark, `#2f6f99` on `#1d1f24` = 3.03.
  - Wrong cell edge 1.5 px `#a84e0a` = **5.59:1** (light) and 7.93 (dark).
  - The misses jump off the strip and the one success fades into the blanks. For a 14-year-old that reads as "the page cares about what I got wrong", and in dark the correct cell is close to invisible.
- **Fix (`components.css` `.strip-cell.is-correct`, around lines 2149 and 3622):** `box-shadow: inset 0 0 0 1.5px var(--correct);` with `background: var(--correct-wash); color: var(--correct)`. Delete `--correct-line` from `tokens.css` (both themes) once nothing else uses it. Both states then carry the same weight and differ by hue, glyph and word.

### COL-06 · Medium · Ink fill is overloaded, and "one action fill per region" (spec rule 1) is broken in three places
- **Where and measured:**
  - `/problems` rail, desktop, both themes, top (`static_problems_d1280_light_top.png`): AMC 8, AMC 10, AMC 12 and AIME active chips are all `--action` fill (`m2.css:2042`), plus the "Random problem" primary below them. That's five black (or, in dark, near-white) pills in one aside. The spec (§2.3.1) says the active filter chip is `--accent-wash` fill with `--accent` text. The implementation went back to ink.
  - `/p/*` and the home specimen at 375 and 768 (`static_prob_p375_light_top.png`, `flow_prob_selected_t768_light.png`): the Ask Lemma button in the answer bar is an `--action` fill (`chat.css:16`; the grey override at `chat.css:455-466` applies only without an answer bar or from 1024 px). In the bar it's the heaviest object, heavier than the empty Submit on its right, and on tablets it's a second black fill beside the black Submit.
  - Overall, ink fill means the primary action, the selected choice, the active filter, the answered exam pill, the active level tab and the selected theme. Selected-is-ink is a deliberate spec decision and works inside the choice and sheet components. Chips and the FAB don't need it.
- **Fix:**
  - `m2.css:2042`: `.fchip[aria-pressed="true"] { background: var(--accent-wash); border-color: var(--accent); color: var(--accent); }`, adding a leading ✓ (`::before { content: "✓ " }`) so the state isn't carried by hue alone. Ratios: `--accent` on `--accent-wash` 6.81 (light) / 5.76 (dark).
  - `chat.css`: inside `@media (max-width: 1023px), (max-height: 479px)`, add `body:has(.answer-bar) .ask-fab { background: var(--surface); color: var(--ink); box-shadow: inset 0 0 0 1px var(--line-strong), var(--shadow-1); }`.
- **Benchmark:** brilliant.org (`bench_brilliant_1280.png`) puts exactly one saturated fill ("I'm a learner") above the fold, and its secondary is a white pill. Apple: "one accent, used for one job" (`apple.md` §5).

### COL-07 · Medium · Before you choose, Submit looks like (or quieter than) the two reveal buttons next to it
- **Where:** home specimen (`static_home_d1280_light_top.png`, `_dark_top.png`) and `/p/*` before selection, all widths, top.
- **Measured:**
  - Empty Submit (`components.css:3571`): `--surface` fill, 1 px `--line-strong` ring (1.65:1 on white), `--ink-3` label (5.85:1).
  - "Show answer without trying" / "Show solution" (`m2.css:2297`): transparent, the same 1 px `--line-strong` ring, `--ink-2` label (8.22:1).
  - So the primary slot is the *dimmest* of three same-shape pills. On the specimen card (surface = card) they're pixel-identical apart from label grey. The first thing a visitor sees is three equal outlines and no obvious next step.
- **Fix:**
  - Empty Submit: `background: transparent; box-shadow: inset 0 0 0 1.5px var(--ink); color: var(--ink);` with `cursor: not-allowed` kept. This is Apple's "emphasised outline CTA" (2–3 px `#1D1D1F`, `apple.md` table row "Emphasised outline CTA"). It fills to `--action` as soon as a choice is made.
  - Reveal buttons: demote to `.btn-tertiary` in `--ink-2` (no ring), or keep the ring but at `--line`.

### COL-08 · Medium · `--warn` and `--wrong` are the same colour for colour-blind students, and both mark statuses on /progress
- **Measured:**
  - `--warn #8a5a00` against `--wrong #a84e0a`, light: luminance ratio **1.06**, ΔE 20 for normal vision, **3.7 under deuteranopia and 1.1 under protanopia**.
  - Dark `#e8b44a` against `#f0a35e`: ratio 1.09, deutan ΔE 10.8.
  - Roughly 1 in 12 boys, a large share of the AMC audience, sees the /progress legend's "Missed" (orange) and "Tried" (amber) as one hue. Only fill against outline separates them, at 28 px.
- **Fix:** keep `--warn` for notices only (Settings storage, "early rating"), always with its "!" glyph. Remove it from status encodings (see COL-04: tried = dashed `--wrong`). If a third status hue is ever needed, use a luminance step, not a hue step.

### COL-09 · Low–Medium · The difficulty ramp turns UI-grey in the middle, and in dark the hard end recedes
- **Where:** difficulty histogram on `/p/*` and `/about/difficulty` (`static_aboutDiff_d1280_light_top.png`, `_dark_mid.png`), difficulty dots on `/problems`, and the meter pips.
- **Measured:**
  - Light step 4 `#61656f` against `--ink-3 #5f6572`: ΔE **1.9** (identical to the eye), so a D≈5 bar reads as "disabled / muted", not "harder". Steps 2–3 (`#bcae6c`, `#9b9476`) are drab khaki.
  - Dark: step 0 `#fee838` is 14.48:1 against the paper while step 7 `#4560cc` is 3.27:1. The easiest bars are the loudest thing on a dark page and the hardest recede. The light theme is the other way round (navy 14.39:1).
- **Fix (`tokens.css`):**
  - Light `--ramp-4: #5a5f86` (5.64:1 on paper, white label 6.15:1, ΔE 16 from `--ink-3`).
  - Dark: `--ramp-6: #6b80d9` (4.92:1, label `--ramp-ink-6: #1b1d22`) and `--ramp-7: #8296ec` (6.48:1, `--ramp-ink-7: #1b1d22`), so chroma and contrast both rise with difficulty.
  - Caveat: dark `--ramp-7` then sits near `--accent #8fa2f5`. That's acceptable only because the ramp is never used for focus or links (BRAND-08). Re-run `contrast.test.ts`.

### COL-10 · Low · The grey secondary button barely shows as a shape in either theme
- **Where:** "Start a past exam", "Show solution" (after grading), "Review skipped problems", "Make a transfer code", the exam "Next question", all pages.
- **Measured:**
  - `--surface-2` against `--paper`: **1.07** (light) / 1.24 (dark).
  - Against `--surface`: 1.17 (light) / **1.13** (dark).
  - The label carries it (WCAG passes), but on the dark results card (`flow_exam_results_d1280_dark.png`) the pills look like loose text.
- **Fix:** add a button token rather than moving `--surface-2` (wells and table headers use it). `--btn-fill: #e6e3dc` light (1.18 on paper, 1.28 on surface, ink 13.16) and `#2b2e35` dark (1.33 / 1.21, ink 11.30). Then `.btn { background: var(--btn-fill) }`. Apple's grey icon buttons sit at a similar 1.2–1.3 step (`#E8E8ED` on white).

### COL-11 · Low · "Not on this site" cells are near-invisible text
- **Where:** `/problems/amc10` (`.cell.is-none`) and `/progress` (`.pmap-cell.is-none`), both themes.
- **Measured:** contrast walk: `.cell.is-none` digit = **2.44:1** in light (`--ink-3` at `opacity: 0.6`) and 3.08:1 in dark. `.pmap-cell.is-none` digit = **1.52:1** in light (`--line-strong` as text) and 1.69:1 in dark. These are inactive, so they're exempt from 1.4.3, but at 12–13 px the number is unreadable and it's the only way to tell *which* problem is missing.
- **Fix:** drop `opacity: 0.6` (`m2.css:1969`) and use `color: var(--ink-3)` (5.36:1). For `.pmap-cell.is-none`, `color: var(--ink-3)`. Keep the dashed `--line` edge plus a 1 px diagonal (`background: linear-gradient(to top right, transparent 48%, var(--line) 50%, transparent 52%)`) so "absent" is shape, not faintness.

### COL-12 · Low · A revealed answer looks exactly like a solved one
- **Where:** `/p/amc10-2025a-10` after two misses (`flow_prob_revealed_d1280_light.png`) against solved (`flow_prob_solved_d1280_light.png`).
- **Measured:** identical C card in both: `--correct-wash`, 1 px border + 1 px inset `--correct`, filled ✓ badge. Only the banner differs ("Not (B)…" orange against "Correct." blue).
- **Fix (`density.css` / `components.css`):** `.answer-form[data-graded="wrong"] li.is-answer .choice { background: var(--surface); }` and make the badge hollow: `li.is-answer .choice-letter { background: transparent; color: var(--correct); }`. The ✓ stays. So "the answer" and "you got it" read differently.

### COL-13 · Low · Flagged questions show only as a filled 12 px glyph
- **Where:** exam answer rail, running, desktop (`flow_exam_answered_d1280_light.png`, Q2), and the phone bottom bar.
- **Measured:** flagged = filled `--ink` flag, unflagged = outline `--ink-3` flag, with no row tint. At the end of a 75-minute exam, scanning 25 rows for 2 filled flags is slow.
- **Fix:** flagged row `background: var(--warn-wash)` and flag glyph `color: var(--warn)`. That's allowed while the exam runs (rule 3 bars only correct/wrong) and keeps `--warn` to its "needs attention" meaning (COL-08). The "1 flagged" count in the summary line also goes `--warn`.

### COL-14 · Low · The mini clock turns `--wrong` orange in its last minute (spec rule 3)
- **Where:** `mini.css:258` `.mini-clock.is-low { color: var(--wrong) }`.
- **Problem:** spec rule 3 says `--correct` and `--wrong` never appear while an exam is running. Orange on the clock also pre-signals "wrong" to a stressed student.
- **Fix:** `.mini-clock.is-low { color: var(--ink); font-weight: 600; }` plus a text cue ("1 min left"), or `--warn` with its "!" glyph.

### COL-15 · Polish · An amber alarm for a default state on Settings
- **Where:** `/settings`, Local data, top (`static_settings_d1280_light_top.png`).
- **Problem:** "! Not protected yet…" is a `--warn-wash` box on first visit, before anything is saved. It's the most saturated block on the page, for a non-event.
- **Fix:** a neutral `--surface-2` notice with `--ink-2` text until a persist request has actually been refused. Then switch to warn.

### COL-16 · Polish · Light cards sit at 1.09:1 against the page
- **Where:** home feature cards and exam cards (`static_home_d1280_light_mid.png`).
- **Measured:** `--surface` against `--paper` = 1.09, plus `--shadow-1` (6 % / 4 % alpha). That matches Apple's area-step practice (1.09, `apple.md` §6), so keep it. But `--card-edge: transparent` in light leaves the cards' corners undefined on low-gamma laptop panels.
- **Optional fix:** `--card-edge: #ebe8e1` in light (1.12 on paper).

---

## Proposed system (colour)

### 1. Roles: one meaning per colour
| Role | Token | Used for | Never for |
|---|---|---|---|
| Primary action | `--action` fill | one button per region | chips, FAB, tabs |
| Chosen / yours (before grading) | `--action` ring + filled letter badge, answered sheet pill | choices, the answer sheet | buttons other than Submit |
| Active filter or tab | `--accent-wash` fill, `--accent` ring and text, ✓ | `.fchip`, level tabs, theme segment | primary actions |
| Link, focus | `--accent` | links, the 2 px focus outline with 2 px offset | graded cards, data |
| Correct (graded) | `--correct` + ✓ + word | after grading only | the running exam |
| Wrong (graded) | `--wrong` + ✕ + word | after grading only | the running exam, timers |
| Needs attention | `--warn` + "!" + word | flags, storage notices, early-rating notes | answer status |
| Destructive | `--danger` | delete or clear actions, field errors | answer status |
| Difficulty | `--ramp-0..7` | chart bars, difficulty badges, pips | chrome, state |

### 2. One status table (problem maps, results strip, mini review, choice cards)
| Status | Fill | Edge | Glyph | Text |
|---|---|---|---|---|
| Not tried | `--surface` | 1 px `--line-strong` | none | `--ink-2` |
| Solved | `--correct-wash` | 1.5 px solid `--correct` | ✓ (filled `--correct` badge) | `--correct` |
| Missed | `--wrong-wash` | 1.5 px solid `--wrong` | ✕ (hollow badge, `--wrong` ring) | `--wrong` |
| Tried (not yet solved) | transparent | 1.5 px **dashed** `--wrong` | ✕ hollow | `--wrong` |
| Revealed answer | `--surface` | 1.5 px solid `--correct` | ✓ hollow | `--correct` |
| Not on site | transparent + 1 px diagonal | 1 px dashed `--line` | none | `--ink-3` |

The progress and bank maps may keep a solid `--correct` fill for solved at their 28–32 px size, as long as both maps use the same rule. Solid wrong fills go everywhere.

### 3. Token changes (both themes; re-run `apps/web/test/contrast.test.ts`)
| Token | Light | Dark | Why |
|---|---|---|---|
| `--btn-fill` (new) | `#e6e3dc` (1.18 paper / 1.28 surface; ink 13.16) | `#2b2e35` (1.33 / 1.21; ink 11.30) | COL-10 |
| `--ramp-4` | `#5a5f86` (5.64; white label 6.15) | unchanged | COL-09 |
| `--ramp-6` / `--ramp-ink-6` | unchanged | `#6b80d9` (4.92) / `#1b1d22` | COL-09 |
| `--ramp-7` / `--ramp-ink-7` | unchanged | `#8296ec` (6.48) / `#1b1d22` | COL-09 |
| `--correct-line` | delete | delete | COL-05 |
| `--card-edge` | `#ebe8e1` (optional) | `var(--line)` | COL-16 |

### 4. Interaction states (every control)
- **Hover:** a fill step (`--surface-hover`) or, for `--action`, `--action-hover`. A pressed or selected control's hover must keep its own fill family (`.is-on:hover` → `--action-hover`), never fall back to the neutral hover (COL-03).
- **Pressed:** `--action-press` or `--press-scale`, no colour change on neutrals.
- **Focus:** keep the current `2px solid var(--accent)` with a 2 px offset (7.17 / 7.45 against paper). Never inside graded cards (spec §2.3.3).
- **Disabled / empty:** the outline-only pill. The empty primary gets a 1.5 px `--ink` ring (COL-07) so it still reads as "the next step".

---

## Keep
- **The token discipline.** No raw hexes in components; one declaration per line, parsed by `contrast.test.ts`. The measured ratios match the spec table.
- **Blue ✓ / orange ✕ for correct and wrong**, always with a glyph and a word. ΔE stays ≥ 74 under deutan and protan simulation in light (`#0a66a3` against `#a84e0a`). It's a better choice than green and red for this audience.
- **Selection is ink, not a hue**, so "chosen" can never be mistaken for "correct" before grading.
- **The focus ring.** A 2 px accent outline outside the card, visible in both themes (`flow_prob_miss1_tabfocus_d1280_light.png`, `flow_prob_kbdfocus_d1280_dark.png`). Kept transparent in normal colours so forced-colours still draws it.
- **Dark-theme parity.** Every component tested renders with matching states in dark. Cards get a `--line` edge in dark only. The C20 `#fbfaf7` plate stays light, as required.
- **The warm paper neutral ramp** (`#f6f5f2` / `#15161a`, ink `#1b1d22` / `#eceae4`) and its calm, mostly monochrome feel. The accent covers well under 5 % of text on every page sampled.
- **The opaque exam header**, which stays readable mid-scroll (`flow_exam_midscroll_p375_light.png`). The mini bar should match it (COL-01).

## Note for the lead
These runs submitted real graded answers to the live API (about 18 attempts on `amc10-2025a-10`, a few on `amc10-2024a-5`, 6 timed AMC 10A 2025 sheets, about 8 practice minis and 6 diagnostics, all unranked, no names). If live attempts feed the difficulty calibration ("early rating · N tries"), consider excluding today's headless traffic.
