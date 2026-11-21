# Visual critique, real library, lens: colour (realA-colour)

Build: `apps/web/dist` (current), served by wrangler on 127.0.0.1:5220. Headless Chromium only, run one at a
time, at 1280×800 and 390×844 (some captures at DPR 2), in light and dark. Screenshots are in
`docs/reviews/m2/shots/realA-colour/`. Measurements came from a script that, for every visible text node on
26 page × theme × width combinations, composited the foreground over the stacked backgrounds and computed
the WCAG ratio. The script also checked control edges and counted accent share. Raster opacity was sampled
from 22 of the 1,268 AoPS PNGs (every 60th).

## 1. Verdict: 7/10

The token system from visual-spec §2.3 shipped faithfully. Every colour in the CSS is a token, and there are
zero real text-contrast failures across 26 combinations of landing, bank, shuffle, the exams index, exam
start pages for AMC/AIME/IMO/USAMO/AHSME/HMMT, problem pages and the graded exam, in both themes. The
ink/blue/orange state grammar reads clearly in both themes, with the CVD-safe pair, a glyph and a word on
every state. Diagram plates stay light in dark mode.

Four things keep the score below 8, and they come from the real library rather than the fixtures:
- A CSS cascade bug removes the difficulty ramp from every meter on the site. This was the only data colour
  on a 16,816-row bank.
- About 40% of AoPS rasters are opaque white, so they show as a white box inside the cream plate.
- On problem-list pages (AHSME, HMMT rounds) accent text is 8 to 31% of the page, against the spec's 5% cap.
- The graded strip is visually lopsided toward misses.

Fixing the first two alone would take this lens to about 8.

## 2. Problems, worst first

### COL-R01 · Critical: the difficulty meter never shows its colour, anywhere
- **Where:** `/problems` at every sort, `/p/*` "About this problem", and anywhere else `.dmeter` appears. Both
  themes, all widths. Shots: `bank-hardest-light-1280.png`, `bank-meter-zoom-light.png` (DPR 2),
  `bank-meter-zoom-dark.png`, `state-p-final-light-1280.png` (D ≈ 2.5 row).
- **Measured:** on `1959 IMO #3` (D ≈ 10.0) the markup is `<span class="dmeter-bar ramp-7">` ×5. The computed
  background of each bar is `rgb(239,237,232)` = `--surface-2` (light) / `rgb(38,41,47)` (dark) and should be
  `--ramp-7` `#00224e` / `#4560cc`. A filled bar sits at 1.07:1 against the paper in light (1.24:1 in dark).
  Filled bars also lose the 1 px `--line-strong` inset that empty bars keep, so a "full" meter looks
  **fainter** than an empty one. Easy (D 0.5) and hardest (D 10) rows look the same, and the bank's one
  colour channel at 16,816 rows is gone. The histogram on the problem page does colour correctly, which makes
  the dead meter beside it more obvious.
- **Cause:** `components.css:4165` `.dmeter-bar { background: var(--surface-2) }` has the same specificity
  (0,1,0) as `.ramp-7 { background: var(--ramp-7) }` at `components.css:27` and comes later, so it wins. Built
  CSS confirms it (`dist/client/_astro/Base.*.css`).
- **Benchmark:** Linear's priority icons and GitHub's contribution graph both keep the filled/empty
  distinction as the strongest contrast in the glyph (filled ≥ 3:1 against the page; empty is just a track).
- **Fix** (`apps/web/src/styles/components.css`, right after the `.dmeter-bar[class*="ramp-"]` rule near line
  4174):
  ```css
  .dmeter-bar.ramp-0 { background: var(--ramp-0); }
  .dmeter-bar.ramp-1 { background: var(--ramp-1); }
  /* … through ramp-7 */
  ```
  You could instead keep `.dmeter-bar` at `:where(.dmeter-bar)` specificity. Add a Playwright assertion to
  `e2e/visual-system.spec.ts` that `.dmeter-bar.ramp-7` computes to `--ramp-7`. The existing contrast unit
  test only checks token pairs, so it could not catch this.

### COL-R02 · Major: opaque-white AoPS rasters draw a white box inside the cream plate
- **Where:** for example `/p/amc8-2025-22`. Shots: `raster-opaque-amc8-2025-22-light.png` and `-dark.png`.
- **Measured:** 9 of the 22 PNGs sampled (41%) are 90–96% opaque `#ffffff`, with 0% transparency. The other
  13 are transparent and look right (`p_ahsme-1952-24-dark-1280.png`). An opaque one draws a `#ffffff`
  rectangle inset 8 px inside the `#fbfaf7` plate, which is 1.04:1 but clearly visible as a frame inside a
  frame. In dark the plate border plus the white inner box read as two nested cards. There's no
  `mix-blend-mode` on `.plate img` (computed `normal`).
- **Benchmark:** Notion and Apple product pages multiply-blend white-background product shots onto tinted
  surfaces so a pasted image never shows its own rectangle.
- **Fix** (`apps/web/src/styles/components.css`, the §2.3.4 plate block near line 322):
  ```css
  .plate { isolation: isolate; }
  .plate img { mix-blend-mode: multiply; }
  ```
  Because the plate is `#fbfaf7` in both themes, the result is identical in light and dark, so the C20 pixel
  check (`packages/render/src/checks/diagrams.ts`) still passes. No inline style and no CSP change are needed.
  The longer-term option is for the import pipeline (`tools/import/src/content.ts`) to flatten near-white to
  alpha when it ingests rasters.

### COL-R03 · Major: accent overload on problem-list and round pages
- **Where:** `/exams/ahsme/1985` (`exams_ahsme_1985-light-1280.png`), `/exams/hmmt/2023-february-geometry`
  (`exams_hmmt_2023-february-geometry-dark-1280.png`), `/shuffle`.
- **Measured:** accent text is **30.96%** of visible characters on the AHSME list page and **7.66%** on the
  HMMT round, against visual-spec §2.3 rule 4 (under 5%). The landing page is 6.39%, the bank 0.42% and the
  exams index 0.02%. On AHSME there are 30 stacked underlined `#2d46b9` links ("1985 AHSME #1" … "#30").
  On HMMT, every problem repeats a "Solution at the source ↗" link in accent bold, ten times per round. The
  accent stops meaning "the next step" and becomes the page's texture.
- **Benchmark:** Linear and the Stripe docs index pages render list rows in ink with a trailing chevron, and
  keep the accent for the single primary path.
- **Fix:**
  - `apps/web/src/pages/exams/[contest]/[exam].astro` lines 164–175 (`.exam-problem-list`): render each row
    as a full-width ink row link, `color: var(--ink)`, no underline, a `›` in `--ink-3`, hover `--surface-hover`.
    Add this to `components.css`:
    ```css
    .exam-problem-list a { color: var(--ink); text-decoration: none; display: flex; justify-content: space-between; }
    ```
  - The per-problem solution link (`lib/formats.ts` label, rendered in the round/shuffle answer block) should
    use the quiet utility style already used for `.plate-zoom` / `[data-focus="reveal-trigger"]`
    (`--ink-2`, RB-COL-04, `components.css` near line 4192).

### COL-R04 · Major (perceived): the graded strip and choice states favour misses over hits
- **Where:** graded 2023 AMC 10A, `state-exam-graded-light-1280.png` / `-dark-1280.png`.
- **Measured:**
  - Wrong cell: 1.5 px `--wrong` ring, **5.59:1** light / **7.93:1** dark against the surface.
  - Correct cell: 1 px `--correct-line` `#9cc3e0`, **1.86:1** light (`#2f6f99` 3.03:1 dark).
  - Both washes are only 1.13:1 against the surface in light and 1.03–1.04:1 in dark, so in dark the cells
    are told apart almost entirely by their rings.
  - With 3 right and 3 wrong, the eye counts the three orange boxes and the blue ones fade. In dark, the
    orange cells "glow" (bright `#f0a35e` ring) and the correct cells sink into the dashed blanks.
  - Problem pages show the same pattern: a miss gets a full orange card and a banner, while the solved card
    is fine but quieter.

  Emphasising misses for rework is defensible, but the score display should first report the score
  honestly.
- **Benchmark:** Khan Academy and Brilliant results grids give correct and incorrect equal visual weight
  (equal ring/fill strength) and put the rework emphasis in the call to action, which Lemma already has
  ("Rework my misses (3)").
- **Fix:**
  - In `apps/web/src/styles/components.css` near line 3754, give `.strip-cell.is-correct` the same weight as
    the wrong cell: `box-shadow: inset 0 0 0 1.5px var(--correct);` (6.10:1 light / 7.15:1 dark).
  - In `tokens.css`, raise the dark washes so the fill carries part of the state:
    `--correct-wash: #17293a` and `--wrong-wash: #33241a` (dark, 1.11:1 against `--surface`, up from 1.03–1.04). Text on
    them stays ≥ 5.2:1 (`--correct` 6.43, `--wrong` 7.18, `--ink` 12.34, `--ink-3` 5.22).

### COL-R05 · Minor: secondary buttons have no visible edge (1.07 to 1.24:1)
- **Where:** landing "Shuffle problems", exam sheet "Submit sheet" (secondary copy), "Work untimed" on proof
  exams, "Fill in untimed" on dark (`home-dark-1280.png`, `exams_imo_2023-light-1280.png`,
  `exams_aime_2024i-dark-1280.png`).
- **Measured:** `--surface-2` fill against `--paper` is 1.07:1 light / 1.24:1 dark, and against `--surface`
  it is 1.17:1 light. The label passes, but the shape doesn't register, so the secondary button reads as
  floating text next to a strong ink pill. In dark, "Fill in untimed" sits at about 1.06:1 against its card.
- **Fix** (`components.css`, `.btn` rest state): add `box-shadow: inset 0 0 0 1px var(--line-strong);`
  (1.65:1 light / 1.54:1 dark: a visible shape, still clearly secondary). Hover moves to `--rule`.

### COL-R06 · Minor: availability state on the exams index is colourless grey text
- **Where:** `/exams` (`exams-dark-1280.png`); the index is 26,813 px tall and holds 1,268 cards.
- **Measured:** "Problems on screen" is `--ink-3` caption text (5.36:1) with no fill or glyph. It's the only
  per-card difference between exams you can do on Lemma and those that need your own copy, and at 1,268
  cards it can't be scanned.
- **Fix** (`apps/web/src/styles/landing.css`, the exam card meta): render it as a chip with
  `background: var(--surface-2); color: var(--ink-2);` and a leading ▣ glyph. Keep the accent out of it, so
  colour still means action, but give the state a shape.

### COL-R07 · Polish: "Read problems:" options invert the hierarchy
- **Where:** exam start pages (`source-switch-zoom-light.png`).
- **Measured:** "On this page" and "Paper" are plain, non-interactive `--ink` spans, while the only
  actionable item, "Web page: AoPS Wiki ↗", is `--ink-2`. The static labels look more important than the
  link, and the three unseparated words look like an unselected segmented control.
- **Fix:** in the `.reading-source` styles in `components.css`, set the spans to `--ink-2` with ` · `
  separators, and set the link to `--ink` with an underline.

### COL-R08 · Polish: `.pager-colon` is hidden with `color: transparent`
- **Where:** prev/next pager on `/p/*` (flagged by the contrast audit as 1:1).
- **Fix** (`components.css:1492`): use the `.visually-hidden` utility instead of transparent ink, so forced
  colours and high-contrast modes don't paint a stray colon.

### Notes outside this lens (seen while capturing; for the layout and exam-flow critics)
- After a problem is resolved at 1280, the statement column collapses to about 130 px. The statement text
  wraps one word per line and the figure shrinks to a thumbnail, while the choices move to a second column
  (`state-p-final-dark-1280.png`).
- `/exams/imo/2023` says "On this page" but its left column is empty (`exams_imo_2023-light-1280.png`).

## 3. Proposed colour system (deltas only; everything else in visual-spec §2.3 stays)

| Token / rule | Light | Dark | Contrast (vs surface) | Why |
|---|---|---|---|---|
| `.dmeter-bar.ramp-N` | `--ramp-N` | `--ramp-N` | ramp-7 14.4 / 3.27 vs paper | COL-R01 |
| `.plate img` | `mix-blend-mode: multiply` | same | — | COL-R02 |
| `.strip-cell.is-correct` ring | 1.5 px `--correct` | 1.5 px `--correct` | 6.10 / 7.15 | COL-R04 |
| `--correct-wash` | `#e8f2fa` (keep) | `#17293a` | text ≥ 6.4 | COL-R04 |
| `--wrong-wash` | `#fcefe6` (keep) | `#33241a` | text ≥ 5.2 (ink-3) | COL-R04 |
| `.btn` (secondary) edge | inset 1 px `--line-strong` | same | 1.65 / 1.54 | COL-R05 |
| List-row links | `--ink` + `›` `--ink-3` | same | 16.9 / 13.7 | COL-R03 |
| Repeated per-item utility links | `--ink-2` | same | 8.2 / 8.7 | COL-R03 |

Add an e2e budget: accent share ≤ 5% of visible characters on `/`, `/problems`, `/exams`, one AHSME list
page and one tournament round. The measuring snippet is the `audit()` function described above. Run it in
`e2e/visual-system.spec.ts`.

## 4. Keep
- The fully tokenised palette. No literal colours in component CSS except two scrims.
- Zero text-contrast failures across 26 page/theme/width combinations in the real library.
- Ink for action and selection, blue for correct, orange for wrong, each with ✓/✕ and a word ("Tried",
  "Correct answer"). Selection never uses a grade colour, and the exam sheet stays neutral until grading.
- Light plates in dark mode (C20), and transparent rasters that sit cleanly on them.
- Warm paper `#f6f5f2` with a white `--surface` and a dark `#15161a`/`#1d1f24` pair: calm, and it never
  looks like default grey.
- The landing hero card. It's the best colour moment on the site: a single ink CTA, a quiet secondary, and
  a real problem on a plate.
