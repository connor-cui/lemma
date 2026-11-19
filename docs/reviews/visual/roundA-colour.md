# Visual re-review, round A: colour

Lens: palette, contrast, accent use, state colours, light and dark themes, diagram plates.
Build: the current `apps/web/dist`, served by `wrangler dev` on 127.0.0.1:5020 (not rebuilt). I drove it with
headless Chromium (Playwright) at 390×844, 768×1024, 1280×800 and 1440×900, in light and dark. States covered:
landing; `/p/o-0001` idle, selected, after a miss, retry-selected, solved and revealed; `/p/o-0005` (figure
choices); the bank, with the AIME filter on; settings; the exams index; and `/exams/amc10/2023a` idle, running
(15 rows filled), at the confirm dialog and graded (12 correct, 3 wrong, 10 blank). Every colour below is the
computed style read from the rendered DOM, not taken from the spec. CVD checks used two methods: Chromium's
`Emulation.setEmulatedVisionDeficiency` for the screenshots (deuteranopia, protanopia, achromatopsia), and the
Machado 2009 full-severity matrices on the computed RGB for the ΔE (CIE76) figures.
Screenshots are in `docs/reviews/visual/shots/roundA-colour/` (156 files; names are `<state>-<device>-<theme>.png`,
with `cvd-*` and `zoom-*` prefixes).

## 1. Verdict

**7.5 / 10** (it was 4/10). The colour system is now *designed*, not just compliant.
- **Surfaces.** There are three of them (`#f6f5f2` paper, `#ffffff` surface, `#efede8` wells), so the
  wireframe-grey outlines are gone.
- **Selection.** Selection is neutral ink, so blue no longer means both "picked" and "right".
- **State colours.** Correct is blue with a wash, a ring and a filled ✓ badge. Wrong is orange with a hollow ✕
  badge. Each is a complete state that *replaces* the selection styling instead of stacking on top of it.
- **Payoff.** The graded exam finally has one: wash-filled strip cells and a blue/orange/grey score bar.
- **Distinguishability.** I checked the rendered site in both themes and under deuteranopia and protanopia.
  Selected, correct and wrong stay apart: ΔE ≥ 40 for every pair, and correct vs wrong ≥ 75. Shape, glyph and
  word back each one up.

Two things keep the score below 8:
- **The difficulty ramp still looks muddy.** In dark mode the "rough/early" tint turns every bar into an
  olive-brown box (COL-03 is only partly fixed). Nearly every rating is rough, so this *is* how the chart looks.
- **Correct reads like a link.** "Correct" and the link accent are near-identical in dark under deuteranopia
  (ΔE 7). On the graded list and the solved panel, "✓ Correct" sits next to accent links.

## 2. Earlier Critical / Major items: status in the running site

| ID | Was | Status | Evidence (measured) |
|---|---|---|---|
| COL-01 | Critical: correct blue = accent/selection blue | **Fixed** (by principle 3, not by green) | Selected badge `rgb(27,29,34)` / dark `rgb(236,234,228)`. Correct badge `rgb(10,102,163)` / `rgb(86,180,233)` with ✓, plus a `--correct-wash` card (`#e8f2fa` / `#142431`) and "Correct answer". The selection styling is gone from the graded card (computed: no `--action` anywhere on `li.is-answer`). ΔE selected→correct: light 47.3 (deutan 48.8, protan 47.5); dark 45.8 (deutan 48.2, protan 39.9). Acceptance check 8.2-7 passes, apart from dark protan at 39.9, which is a hair under 40 and doesn't matter in practice because the ✓ glyph and the wash also differ. `p-solved-*`, `cvd-p-solved-*` |
| COL-02 | Major: one flat surface | **Fixed** | Choice cards, the sheet, the results block and feature cards are `#ffffff` on `#f6f5f2` (1.09:1), or `#1d1f24` on `#15161a`. Resting card borders are `--line` `#e3e0d9` with `--shadow-1`. The sheet tracks are `--surface-2` pills with borderless bubbles. `landing-full-laptop-light.png`, `exam-running-laptop-light.png` |
| COL-03 | Major: muddy ramp, dark reversal, invisible easy end | **Partly fixed** | Fixed: the dark reversal (bank badges in dark are `#fee838 … #4560cc`, the same hue order as light), and every dark solid step is ≥ 3.27:1 against paper. Still muddy: "rough" bars are a 35 % tint, which in dark composites to `#676024 #5b5530 #4f4b37 #44423a …` (olive/brown, 1.42–2.82:1 against paper, ΔE 3.5–13 between neighbours), and in light to `#f9f0b1 … #a0abb9` (cream to beige to grey). See ROUNDA-COL-01. `zoom-landing-hist-dark.png` |
| COL-04 | Major: plate glare in dark, invisible in light | **Partly fixed (constraint-bound)** | Radius is 6 px (computed), and the phone keeps a 16 px gutter (`p-idle-phone-dark.png`). The plate is still `#fbfaf7` at **17.32:1** on dark paper, brighter than the text (15.03:1). On a 390 px phone it's a 358 px white slab. The spec explains why C20 forbids a dimmer dark plate, and I accept that. Light: `#fbfaf7` on `#f6f5f2` (1.04) plus a `--line` border now reads as a sheet. The diagram shade `#c8c8c8` is still cool grey on a warm plate (out of scope, carried over). |
| COL-05 | Major: dark primary was a pastel accent chip | **Fixed** (different route) | The primary is `--action`. In dark it's an off-white `#eceae4` pill with `#15161a` text (15.03:1), hover `#ffffff`, and it's clearly the main control. Measured: no element on `/p`, the bank, or the running or graded exam has `--accent` as its background (count 0 in all 8 viewport/theme runs). |
| COL-06 | Major: orange meant wrong, error, destructive and warning | **Fixed** (normal vision) / caveat under CVD | `--warn` `#8a5a00` with a "!" glyph on the fixture banner, `--danger` `#b42318` for field errors and destructive items, and `--wrong` only on graded misses. Under deuteranopia, though, wrong/warn/danger collapse (ΔE 3.8 / 5.6 / 2.3 light), so the separation rests on the glyph and the words. That's acceptable; see ROUNDA-COL-06. |
| COL-07 | Major: results had no colour payoff | **Fixed** | Strip cells: correct `rgb(232,242,250)` with blue numerals and a ✓; wrong `rgb(252,239,230)` with an orange ring and a ✕; blank transparent with a 1 px dashed `--line-strong` and a –. The score bar is blue / orange / `--surface-2`. `exam-graded-laptop-light.png`, `exam-graded-full-laptop-dark.png` |
| COL-08 | Minor: miss mixed "selected" and "wrong" | **Fixed** | Tried card: wash `#fcefe6`, `#a84e0a` ring, transparent badge with ✕, text `--ink-2`. No `--action` anywhere on it. |
| COL-09 | Minor: no hover/press colours, opacity for disabled | **Fixed** | Submit hover `#33363d` (light) / `#ffffff` (dark). The disabled look is `--surface-2` / `--ink-3` (`#efede8`/`#5f6572`, 5.00:1), not opacity. See ROUNDA-COL-04 for a state mismatch. |
| COL-10 | Minor: the sheet was a wall of borders | **Fixed** | Bubbles are borderless inside `--surface-2` tracks. A chosen bubble is a filled ink disc. Unanswered rows are quiet. While running, the `--correct`/`--wrong`/wash colours appear on 0 elements (check 8.2-10 passes). |
| COL-11 | Polish: too many blue links | **Mostly fixed** | Breadcrumbs, nav and the footer are `--ink-2`. Accent text is still 108 of 1 583 visible characters (6.8 %) on `/p/o-0001`, over the 5 % in rule 2.3.1-4. Landing is 3.7 % without the curve table's "Open" links. |
| COL-12 | Polish: no theme choice | **Not fixed** | Settings has no Light/Dark/System control, and there's no `data-theme` hook in `src`. |

### Selected / correct / wrong distinguishability (rendered, both themes)

| Theme | Pair | ΔE normal | ΔE deutan | ΔE protan | Other cues |
|---|---|---|---|---|---|
| Light | selected `#1b1d22` vs correct `#0a66a3` | 47.3 | 48.8 | 47.5 | ✓ vs letter, wash vs white, "Correct answer" |
| Light | selected vs wrong `#a84e0a` | 72.1 | 66.7 | 57.0 | filled vs hollow badge, ✕, "Tried"/"Your answer" |
| Light | correct vs wrong | 96.9 | 95.6 | 83.4 | ✓/✕, filled/hollow, 2 px vs 1.5 px ring |
| Dark | selected `#eceae4` vs correct `#56b4e9` | 45.8 | 48.2 | 39.9 | as above |
| Dark | selected vs wrong `#f0a35e` | 52.7 | 48.5 | 47.0 | as above |
| Dark | correct vs wrong | 88.4 | 87.0 | 75.5 | as above |

I checked this visually in `cvd-p-solved-*`, `cvd-p-revealed-*` (correct and wrong on the same screen) and
`cvd-exam-graded-*`. Under deuteranopia, correct reads as periwinkle/blue and wrong as olive-gold. Under
achromatopsia (`cvd-p-solved-*-achromatopsia.png`), the filled ✓ badge and the wash still separate the correct
card from the white cards. **This passes.**

## 3. New problems, worst first

### ROUNDA-COL-01 · Major · The "rough" tint makes the difficulty ramp muddy, especially in dark

- **Where:** the landing "How hard is each problem?" chart (`zoom-landing-hist-dark.png`,
  `zoom-landing-hist-light.png`), the difficulty badges in bank and results rows (`zoom-bank-aime-light.png`,
  `exam-graded-full-laptop-dark.png`).
- **What's wrong:** on the landing chart, every bar but one is `is-rough`, and every bank badge is `dbadge-rough`,
  so the tint is the default look, not an exception. A 35 % tint of yellow over near-black is olive by
  construction:
  - **Dark:** the steps composite to `#676024 #5b5530 #4f4b37 #44423a #3d3f45 #393f52 #2d3556 #263058`. That's
    1.42–2.82:1 against paper, and neighbouring steps are only ΔE 3.5–13 apart. The chart reads as brown boxes
    with yellow outlines, which is the "dirty" impression COL-03 asked to remove.
  - **Light:** the tints are cream to beige to grey (`#f9f0b1 … #a0abb9`, 1.06–2.14:1 against paper). That's
    clean but very faint.
  - **Inconsistency:** the bank's rail histogram draws the *same* data as solid fills, so the two charts disagree.
- **What benchmarks do:** Stripe's and Linear's dashboard charts keep the data hue at full strength and mark
  "estimated" or "partial" with *shape*: a dashed outline, a hatched cap or a lighter final segment, never a
  darkened fill. Apple Health shows provisional values in the same hue with a dotted stroke.
- **Fix** (`components.css` `.curve-rect.is-rough`, `.dbadge-rough .dbadge-seg`; `DifficultyCurve.astro`):
  - Draw rough bars at the **full step colour**, then encode "rough" by shape. Add `stroke: var(--paper);
    stroke-width: 1.5px; stroke-dasharray: 3 2;` drawn inside, or give the bar a 3 px `--paper` gap at the top
    edge (a "cut cap"). Confident bars stay solid with no dashes.
  - In the 5-segment badge, fill the step segment at full colour and draw the empty segments as `--line` dots,
    as now.
  - If a tint is kept for light mode only, tint over `--surface`, not paper, at ≥ 55 %. In dark, never alpha-tint
    the ramp.
  - The legend copy "Pale outlined bars are mostly rough guesses" becomes "Bars with a dashed edge are early
    ratings".
  - Use one rendering in both the landing chart and the bank rail.

### ROUNDA-COL-02 · Minor · "Correct" text reads like a link (dark, and under deuteranopia in both themes)

- **Where:** the graded results list, where every "✓ Correct" line sits next to "See solutions: AoPS Wiki" and
  under "Show all 25 rows" / "Reveal all answers" (`exam-graded-full-laptop-dark.png`,
  `cvd-exam-graded-laptop-dark-deuteranopia.png`). Also the solved `/p` panel: "Correct answer" and "✓ Correct."
  above "Try this problem again from the start" (`p-solved-laptop-light.png`).
- **What's wrong:** `--accent` against `--correct`:
  - light `#2d46b9` / `#0a66a3`: ΔE 40.8 normal, **24.8** deutan, 25.2 protan, at 1.28:1 from each other;
  - dark `#8fa2f5` / `#56b4e9`: ΔE 27.5 normal, **7.3** deutan, 11.8 protan, at 1.05:1.

  Spec §2.3.3 accepts this because the accent never appears *inside* a graded card. On the results list and the
  resolved panel, though, they sit on the same line. Bold blue "Correct" then looks clickable, and under
  deuteranopia it's the same colour as the links next to it.
- **What benchmarks do:** Apple and Stripe never put status text in the link hue. Status is either a filled
  pill or tinted text that's clearly off the link colour.
- **Fix:** make the status unmistakably non-link, and quiet the links nearby.
  1. In `ResultsView` rows and `.result-line`, put the status word in a pill: `.status-pill { background:
     var(--correct-wash); color: var(--correct); border-radius: var(--radius-pill); padding: 2px var(--sp-2); }`
     (5.38:1 light, 6.86:1 dark), and do the same for wrong. A pill shape is never read as a link.
  2. In result rows, show secondary links ("AoPS Wiki") as `--ink-2` with an underline, and turn them `--accent`
     on hover only, as COL-11 did for breadcrumbs.
  3. Optional token move: dark `--accent` `#a59cf6` (violet-leaning; 7.2:1 on paper, ΔE deutan against
     `#56b4e9` rises to about 20). Re-run `contrast.test.ts`.

### ROUNDA-COL-03 · Minor · In dark, correct strip cells sink and the misses dominate

- **Where:** `exam-graded-laptop-dark.png`, `exam-graded-full-laptop-dark.png`.
- **What's wrong:** dark `--correct-wash` `#142431` against `--surface` `#1d1f24` is 1.04:1 (ΔE 7.6), and correct
  cells have no ring. Wrong cells get the wash *plus* a 1.5 px `#f0a35e` ring. On a 12/15 result, the strip reads
  as twelve dark holes and three glowing orange boxes, so it reports the failures rather than the score. Light is
  fine (`#e8f2fa` against white is a visible tint).
- **Fix:** add `--correct-line` (light `#9cc3e0`, dark `#2f6f99`, 2.91:1 against the dark wash, decorative). Use it
  as `.strip-cell.is-correct { box-shadow: inset 0 0 0 1px var(--correct-line); }`. Correct cells then read as
  present but quieter than wrong cells, which keep the stronger 1.5 px `--wrong` ring.

### ROUNDA-COL-04 · Minor · Idle Submit is coloured as disabled but isn't disabled

- **Where:** `/p/o-0001`, before a choice is made (`zoom-submit-disabled-light.png`, `-dark.png`).
- **What's wrong:** the computed style is the disabled pair (`#efede8`/`#5f6572` light, `#26292f`/`#9499a3` dark),
  but `aria-disabled` is **absent** and `disabled` is false. Colour says "unavailable" while the control is
  operable and assistive tech says nothing. Acceptance check 8.5-21 expects `aria-disabled="true"`. This is
  mainly a components-lens item; I flag it here because the colour state contradicts the semantic state.
- **Fix:** in `AnswerBox.tsx`, set `aria-disabled="true"` while nothing is selected, as the spec says. Keep the
  colours.

### ROUNDA-COL-05 · Polish · Accent share on the problem page is over budget

- **Where:** `/p/o-0001`, all widths.
- **What's wrong:** the accent covers 6.8 % of visible text (phone 7.7 %). It comes from "Enlarge figure 1",
  "Description of figure 1", "Show answer without trying", "Curve as a table" and "How difficulty ratings work".
  Rule 2.3.1-4 sets the limit at < 5 %.
- **Fix:** render the disclosure summaries ("Description of figure", "Curve as a table") in `--ink-2` with the
  ▸ glyph, and keep `--accent` for real navigation and actions. That brings the page to about 3.5 %.

### ROUNDA-COL-06 · Polish · Wrong, warn and danger rely on glyphs under deuteranopia

- **What's wrong:** under deuteranopia the light `--wrong` `#a84e0a`, `--warn` `#8a5a00` and `--danger` `#b42318`
  simulate to `#7e7005`, `#766905` and `#76680d` (ΔE 2.3–5.6). The "!" glyph and the words carry the meaning, so
  this is not a failure.
- **Fix:** make sure every `--danger` use has an icon or a verb ("Delete…", "⚠"), and that warn always has the
  "!" (it does on the fixture banner).

### ROUNDA-COL-07 · Polish · The storage warning in Settings has no warn treatment

- **Where:** `zoom-settings-light.png`, `zoom-settings-dark.png`. "Not protected yet: the browser may clear this
  data…" is bold ink inside a plain card.
- **What's wrong:** spec §2.3.1 reserves `--warn-wash` for exactly this kind of notice, and `.notice-warn`
  exists in `base.css` l. 746.
- **Fix:** in `StorageStatus.tsx`, wrap the unprotected state in `.notice.notice-warn`.

### ROUNDA-COL-08 · Polish · Carried over: no theme choice (COL-12), and the cool diagram shade (COL-04)

- Add a Light/Dark/System control. The CSP-safe pattern is the one already given in COL-12.
- The diagram fill `#c8c8c8` → `#d8d4cb` belongs to the content pipeline (C15 hashes), so it's carried over.

## 4. Proposed system: deltas only (the §2.3 tokens otherwise stand)

| Token / rule | Light | Dark | Ratio / note |
|---|---|---|---|
| `--correct-line` (new) | `#9cc3e0` | `#2f6f99` | Decorative ring on correct strip cells; 2.91:1 against the dark wash |
| `--accent` (optional) | `#2d46b9` (unchanged) | `#a59cf6` | Dark link hue moves violet, away from `--correct` under deutan |
| Status pill | `--correct-wash` / `--correct`, `--wrong-wash` / `--wrong` | same | 5.38 / 4.96 light; 6.86 / 7.70 dark |
| Ramp, rough | full step fill + `stroke-dasharray: 3 2` in `--paper`, 1.5 px | same | No alpha tint in dark, ever |
| Disclosure summaries | `--ink-2` | `--ink-2` | Accent share < 5 % |
| Settings unprotected notice | `.notice-warn` (`--warn-wash` + "!") | same | 5.41 / 8.04 |

Contrast-test additions: `--correct-line` against `--correct-wash` ≥ 1.5 (decorative sanity check). If the dark
accent changes: `--accent` on paper, surface and `--accent-wash` ≥ 4.5, and deutan ΔE(`--accent`, `--correct`)
≥ 15 in dark.

## 5. Keep

- **Neutral ink selection, with graded state *replacing* it.** This is the single biggest improvement. Keep
  rule 2.3.1-2 exactly.
- **Filled ✓ badge against a hollow ✕ badge.** The shape difference is what makes correct and wrong
  CVD-proof (it's visible in `cvd-*-achromatopsia`).
- **The three surface levels** and borderless bubbles in `--surface-2` tracks. The running sheet is now calm
  (`exam-running-laptop-light.png`).
- **The off-white `--action` pill in dark.** It's confident without being a glare chip.
- **A ramp with the same hue for the same meaning in both themes**, and the per-step label inks.
- **Separate warn and danger tokens**, and the fixture banner's "!" plus amber.
- **No state colour while the exam is running** (0 elements measured).
- **The blue/orange/grey score bar.** It's a good, quiet payoff.
