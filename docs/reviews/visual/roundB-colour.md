# Visual review, round B (final): colour

Lens: palette, contrast, accent use, state colours, light and dark themes, diagram plates, and the new theme
choice.

**Method.**
- **Build.** The current `apps/web/dist`, not rebuilt, served by `wrangler dev` on 127.0.0.1:5120 and driven by
  headless Chromium (Playwright).
- **Viewports and themes.** 390×844, 768×1024, 1280×800 and 1440×900, each in light and dark.
- **States.** Landing; `/p/o-0001` idle, selected, after a miss, retry-selected and solved; `/p/o-0003` revealed;
  `/p/o-0005` (figure choices); the bank; settings; the exams index; `/exams/amc10/2023a` idle, running (15 rows
  filled), at the confirm dialog and graded (12 correct, 3 wrong, 10 blank).
- **Colours.** Every colour below is the computed style from the rendered DOM.
- **Colour vision deficiency (CVD).** Two methods: Chromium `Emulation.setEmulatedVisionDeficiency` for the
  screenshots (deuteranopia, protanopia, achromatopsia), and the Machado 2009 full-severity matrices with CIE76
  ΔE for the numbers.
- **Theme checks.**
  - Parity: every element's computed colour properties (13 per element and pseudo-element), plus a full-page
    pixel comparison, on 8 pages.
  - Flash: a `Page.startScreencast` capture of every frame during load, with the CPU throttled 20× and a slow
    network.
- **Screenshots.** In `docs/reviews/visual/shots/roundB-colour/` (194 files). The names are
  `<state>-<phone|tablet|laptop|wide>-<light|dark>.png`, with `cvd-*`, `zoom-*` and `theme-forced-*` prefixes.

## 1. Verdict

**8.5 / 10** (4 → 7.5 → 8.5). Every Critical and Major item from earlier rounds is fixed in the running site,
and I measured each one.
- **Difficulty ramp.** It is now full strength in both themes, and "rough" is a dashed edge, not a muddy tint.
- **Correct vs. link.** A "Correct" status is a pill, so it no longer looks like a link, and the links next to it
  are `--ink-2`.
- **Dark strip.** Correct cells have a ring, so the strip reports the score instead of the misses.
- **Theme choice.** It does what it says. A forced theme is **pixel-identical** to the system theme on all 7
  content pages in both directions. No frame of the wrong theme appeared in either direction, even with the CPU
  throttled 20×.
- **CVD.** Selected, correct and wrong stay apart: ΔE ≥ 39.9 for every pair under deuteranopia and protanopia,
  with glyph, fill and word backing each one.

What keeps it from a 9:
- **The theme control's own selected state is the weakest state colour on the site.** In dark the selected
  segment is *darker* than its track (1.13:1), and the ink difference is 1.58:1.
- **The bank's difficulty meter lost its colour in light mode.** For easy problems the yellow fill is a 3 px
  sliver at 1.07:1 against the track.
- **The accent is still over budget on the problem page** (6.5–7 %).

## 2. Earlier Critical / Major items: status in the running site

| ID | Was | Status | Evidence (measured, round B) |
|---|---|---|---|
| COL-01 | Critical: correct = accent/selection blue | **Fixed** (holds) | Selected badge `#1b1d22` / dark `#eceae4`. Correct badge `#0a66a3` / `#56b4e9`, plus ✓, plus wash (`#e8f2fa` / `#142431`), plus "Correct answer". ΔE selected→correct: light 47.3 / deutan 48.8 / protan 47.5; dark 45.8 / 48.2 / 39.9. `cvd-p-solved-*`, `cvd-p-retry-selected-*` |
| COL-02 | Major: one flat surface | **Fixed** (holds) | Paper `#f6f5f2`, surface `#fff`, well `#efede8` (dark `#15161a` / `#1d1f24` / `#26292f`). |
| COL-03 / ROUNDA-COL-01 | Major: muddy ramp, olive in dark | **Fixed** | Every `.curve-rect` fill is the full step colour in both themes (light `#dec958 #bcae6c #9b9476 #61656f #434e6c`; dark `#dec958 … #878a96 #7c8cbb`). Rough = `stroke-dasharray: 3px 2px`, 1.5 px, in `--rule` on light low steps and `--paper` elsewhere. Dark steps against paper: 14.48 / 10.85 / 8.10 / 5.93 / 5.26 / 5.45 / 3.84 / 3.27. Neighbouring steps are ΔE 14.7–26.1 apart (deutan 13.6–24.9). The landing chart and the bank rail now agree. `zoom-landing-curve-dark.png`, `cvd-landing-curve-*` |
| COL-04 | Major: plate glare in dark | **Partly fixed (constraint-bound, accepted)** | Radius is 6 px, and there's a 16 px gutter on phones. The plate is still `#fbfaf7` at 17.3:1 on dark paper, because C20 forbids a dimmer plate. The cool `#c8c8c8` diagram shade is still there (content pipeline). |
| COL-05 | Major: pastel primary in dark | **Fixed** (holds) | The primary is an `#eceae4` pill with `#15161a` text (15.03:1). Nothing on `/p`, the bank or the exam is filled with `--accent`. |
| COL-06 | Major: orange overloaded | **Fixed** (normal vision); glyph-dependent under deutan | The tokens are separate. Under deuteranopia, light wrong/warn are ΔE 3.8 and wrong/danger 5.6, so "!", ✕ and the verbs carry the difference (accepted). |
| COL-07 | Major: no results payoff | **Fixed** (holds) | Wash cells and a blue/orange/grey score bar. |
| ROUNDA-COL-02 | Minor: "Correct" reads like a link | **Fixed** | `.status-pill.status-correct`: `#e8f2fa` / `#0a66a3` (5.38:1), dark `#142431` / `#56b4e9` (6.86:1). The "AoPS Wiki" links in the rows are `--ink-2`, underlined. On solved `/p`, "✓ Correct." sits inside a `--correct-wash` banner, about 150 px above the accent "Try this problem again…" link, with a button between them. `zoom-result-rows-dark.png`, `p-solved-laptop-dark.png`. The token pair itself is unchanged: dark deutan ΔE(accent, correct) is still 7.3, but the two no longer share a line or a shape. |
| ROUNDA-COL-03 | Minor: dark correct cells sink | **Fixed** | `.strip-cell.is-correct` gets `inset 0 0 0 1px #2f6f99` in dark (2.91:1 against the wash, 3.03:1 against the surface) and `#9cc3e0` in light. A 12/3/10 result now reads as 12 outlined blue cells, 3 stronger orange cells and 10 dashed blanks. `exam-graded-laptop-dark.png`, `exam-graded-phone-dark.png` |
| ROUNDA-COL-04 | Minor: idle Submit coloured disabled | **Fixed (look)** | Idle Submit is a white pill with a `--line-strong` ring and `--ink-3` text, distinct from the Hint's `--surface-2`. The decision not to add `aria-disabled` is a components-lens call. |
| ROUNDA-COL-05 | Polish: accent share on `/p` | **Not fixed** | The disclosures are now `--ink-2`, but the share measures **6.5 %** idle and **7.0 %** solved (limit < 5 %). It comes from "Enlarge figure 1", "Show answer without trying" / "Try this problem again from the start" and "How difficulty ratings work". See RB-COL-04. |
| ROUNDA-COL-07 | Polish: storage warning plain | **Fixed** | `.notice-warn`: `#fff4d6` / dark `#2e2410`, with a "!" glyph. `settings-laptop-*.png` |
| COL-12 / ROUNDA-COL-08 | Polish: no theme choice | **Fixed**, with one gap | See §2.1 below. The gap is `theme-color` (RB-COL-03). |

### 2.1 Theme choice: forced dark = system dark, and no flash

| Check | Result |
|---|---|
| Forced dark (`localStorage.theme = "dark"`) on a *light* OS vs. system dark: computed `color`, `background-color`, border colours, `box-shadow`, `fill`, `stroke`, `outline-color`, `color-scheme`, `caret-color`, `accent-color` and `text-decoration-color` on every element and `::before`/`::after` | **0 differences** on `/`, `/p/o-0001`, `/p/o-0005`, `/problems`, `/exams`, `/exams/amc10/2023a` and `/about/difficulty` (70–1 041 elements per page). Full-page screenshots are **byte-identical**. |
| Forced light on a *dark* OS vs. system light | Same: 0 differences, byte-identical. |
| `/settings` | The only differences are the 4–6 elements of the segmented control (which option is checked). That's expected. |
| Flash (screencast, 20× CPU throttle, 300 ms latency, 50 KB/s) | Forced dark on a light OS: 22 frames, **every frame** `rgb(21,22,26)` (`--paper` dark). Forced light on a dark OS: 18 frames, every frame `rgb(246,245,242)`. **No wrong-theme frame.** The boot script is the first `<script>` in `<head>`, before every stylesheet. |
| Built CSS | One `@media (prefers-color-scheme: dark) { :root:not([data-theme=light]) }` block plus `:root[data-theme=dark]`. No component rule queries the scheme on its own, so forced themes can't drift. |
| Browser chrome | **Gap:** `<meta name="theme-color">` still follows the OS. Forced dark on a light phone resolves to `#f6f5f2`, and forced light on a dark phone to `#15161a`. RB-COL-03. |

### 2.2 Selected / correct / wrong under CVD (rendered)

| Theme | Pair | ΔE normal | deutan | protan | Other cues |
|---|---|---|---|---|---|
| Light | selected `#1b1d22` vs correct `#0a66a3` | 47.3 | 48.8 | 47.5 | ✓ vs letter, wash, "Correct answer" |
| Light | selected vs wrong `#a84e0a` | 72.1 | 66.7 | 57.0 | filled vs hollow badge, ✕, "Tried" |
| Light | correct vs wrong | 96.9 | 95.6 | 83.4 | ✓/✕, filled/hollow |
| Dark | selected `#eceae4` vs correct `#56b4e9` | 45.8 | 48.2 | 39.9 | as above |
| Dark | selected vs wrong `#f0a35e` | 52.7 | 48.5 | 47.0 | as above |
| Dark | correct vs wrong | 88.4 | 87.0 | 75.5 | as above |

What the emulated screenshots show:
- **`cvd-p-retry-selected-dark-protanopia.png`.** A tried (✕, olive-gold) card and a selected (filled off-white
  badge, white ring) card sit together and are unmistakable.
- **`cvd-p-solved-dark-deuteranopia.png`.** Correct reads periwinkle with a filled ✓, tried reads olive with a
  hollow ✕.
- **`cvd-exam-graded-light-protanopia.png`.** Correct cells are lavender with a ✓, wrong cells khaki with a ring
  and ✕, blanks are dashed.
- **Achromatopsia (`cvd-*-achromatopsia.png`).** The filled ✓ badge and the ring weights still separate every
  state.

**This passes.**

## 3. Problems, worst first

### RB-COL-01 · Major · The theme control's selected segment fails as a state colour, and is inverted in dark

- **Where:** Settings → Appearance, all widths (`zoom-theme-choice-dark.png`, `zoom-theme-choice-light.png`,
  `settings-laptop-dark.png`).
- **What's wrong** (computed): the track is `--surface-2`, and the checked label is `--surface` with
  `--shadow-1`.
  - **Dark:** the checked segment `#1d1f24` sits on track `#26292f`, so it is **darker than the track**
    (1.13:1). It reads as a hole, not a raised pill, and `rgb(0 0 0 / .4)` 1×2 px shadows are invisible on a
    near-black track. Checked ink `#eceae4` against unchecked `#b9bcc4` is **1.58:1**. Weight is 500 for both.
  - **Light:** white on `#efede8` is 1.17:1, with ink 2.05:1 between states.
  - **Result:** in neither theme does anything distinguishing the selected option reach 3:1 against the
    unselected look (WCAG 1.4.11 applied to state, which is how the rest of this system already treats
    selection). At a glance in dark it is unclear whether "System" is on or "Light"/"Dark" is.

  This is the one control that *sets* the colour theme, and it is the weakest state on the site.
- **What benchmarks do:**
  - Apple's iOS/macOS segmented control in dark draws the selected segment *lighter* than the track (about
    `#636366` on `#1c1c1e`, ≈ 3:1) and never darker.
  - Linear's theme picker and Stripe's dashboard toggles put a filled or ringed selection on the chosen option.
  - In light, iOS gets away with white on grey because of a pronounced shadow. This one is 6 % alpha.
- **Fix** (`components.css` `.theme-choice label:has(input:checked)`): reuse the selection language the answer
  choices already use (neutral ink), so "selected" means one thing site-wide.
  ```css
  .theme-choice label:has(input:checked) {
    background: var(--action);   /* #1b1d22 light (14.41:1 on --surface-2), #eceae4 dark (12.12:1) */
    color: var(--on-action);
    font-weight: 600;
    box-shadow: none;
  }
  ```
  If a quieter look is wanted, keep `--surface` but add `box-shadow: inset 0 0 0 1.5px var(--ink)` and
  `font-weight: 600`; the ink ring is what clears 3:1. In dark, also make the selected fill `#33363d`, so it is lighter
  than the track (only 1.20:1, so it cannot be the sole cue). Add a contrast test: the selection cue against the track ≥ 3:1 in both themes.

### RB-COL-02 · Minor · The bank's difficulty meter has lost its colour in light mode

- **Where:** `/problems` rows and the graded results rows (`zoom-bank-light.png`, `zoom-meter-light-0.png`,
  `zoom-meter-light-30.png`, `zoom-result-rows-dark.png`).
- **What's wrong:**
  - The meter is 32 × 6 px, with a fill of D/10. The easy problems (most of the bank) are D 1.0–1.5, so the fill
    is 3–6 px wide. In light that fill is `#fee838` / `#dec958` on a `#efede8` track: **1.07–1.5:1**, a
    yellowish dot.
  - All 45 / 45 badges are `dbadge-rough`, so every meter also gets a 1 px dashed `--ink-3` outline
    (5.36:1). That outline is the strongest thing in the badge.
  - Net effect: in light the difficulty column reads as a row of **empty grey dashed capsules**. The ramp,
    which the landing chart and rail now show beautifully, is almost absent where students scan most. Dark is
    fine, because the yellow pops on `#26292f` at 11.7:1.
  - The "rough" mark has also become the default look (100 % of rows), so it no longer marks an exception. The
    landing chart shows the same thing, with 45 / 45 bars dashed.
- **What benchmarks do:**
  - Apple's Fitness and Health meters and Linear's priority glyphs keep a minimum visible fill, so the lowest
    value is still a readable mark (Apple's rings start with a full round cap).
  - Stripe's dashboard flags "estimated" once per chart or table, not on every row.
- **Fix** (`components.css` `.dmeter*`, `DifficultyBadge.tsx`):
  1. Give the fill a floor of `min-width: 8px` (a 6 × 8 px rounded cap), and give light ramp steps 0–1 a 1 px
     `--ramp-edge-low` ring *on the fill* (already present, but invisible at 3 px).
  2. Put the meter track on `--surface` with an inset `--line-strong` ring, not `--surface-2`. The track should
     recede and the fill should carry the meaning.
  3. Show "rough" as a dashed outline only when a row's rating is rougher than the page norm. While every
     rating is rough, drop the per-row dash and say it once: in the column header tooltip, or "All ratings are
     early estimates" under the table. Apply the same rule to the chart: when every bar is rough, draw solid
     bars and keep the sentence.

### RB-COL-03 · Minor · The browser chrome ignores the chosen theme

- **Where:** every page, phones (Safari's tab bar and Android Chrome's toolbar use `theme-color`).
- **What's wrong:** `Base.astro` l. 88–89 has two `theme-color` metas keyed to `prefers-color-scheme`. With
  "Dark" chosen on a light phone, the browser paints its bar `#f6f5f2` above a `#15161a` page (measured: the
  matching meta resolves to `#f6f5f2`). That light band over a dark page is exactly the effect the forced theme
  is meant to avoid.
- **What benchmarks do:** Apple and GitHub update `theme-color` together with their in-page theme switch.
- **Fix:**
  - In `src/lib/theme-boot.mjs`, extend the boot string:
    `…if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;for(var m of document.querySelectorAll('meta[name=theme-color]'))m.content=t==='dark'?'#15161a':'#f6f5f2'}…`.
    For that to work, the metas must come *before* the script in `<head>`.
  - Alternatively, keep the script tiny and add a third meta without `media` that the script fills in.
  - Do the same in `settings.astro`'s change handler, and restore both metas on "System".
  - The hash in `astro.config.mjs` regenerates from the one copy, so the CSP stays hash-only.

### RB-COL-04 · Polish · The accent is still over budget on the problem page

- **Where:** `/p/o-0001` at every width. It measures 6.5 % of visible text before answering and 7.0 % after,
  against the < 5 % limit in rule 2.3.1-4. On the graded exam it is 1.9 %, which is fine.
- **What's wrong:** the remaining accent text is utilities, not navigation:
  - "Enlarge figure 1";
  - "Show answer without trying" (before answering) or "Try this problem again from the start" (after);
  - "How difficulty ratings work".
- **Fix:**
  - "Enlarge figure 1": `--ink-2` with a ⤢ glyph. It's a tool, like "Description of figure".
  - "Show answer without trying": a quiet text button in `--ink-2`, underlined on hover. It's deliberately
    de-emphasised by design (VB-01), so the accent contradicts the intent.
  - Keep `--accent` for "How difficulty ratings work" and "Try this problem again…".
  - That brings the page to about 3.5 %.

### RB-COL-05 · Polish · On a solved problem, the old miss is as loud as the answer

- **Where:** `p-solved-laptop-dark.png`, `p-solved-laptop-light.png`.
- **What's wrong:** after a solve on the second try, the tried card keeps the full miss treatment: wrong wash, a
  1 px `--wrong` border plus 0.5 px inset, an orange "Tried" and an orange ✕ ring.
  - In dark, the `#2c1f14` brown slab with an `#f0a35e` border sits *above* the correct card and has equal
    visual weight (7.93:1 ring against the surface, vs. 7.15:1 for correct).
  - The screen's message is "you got it", but the first thing the eye lands on is orange.
- **What benchmarks do:** Duolingo and Brilliant, once a retry succeeds, demote the earlier miss to a neutral
  "tried" mark and let the success colour own the screen.
- **Fix** (`components.css`, the tried state inside a resolved form, e.g.
  `form[data-graded="correct"] li.is-tried .choice`):
  - Drop the wash (`background: var(--surface)`) and set the border to `var(--line-strong)`.
  - Keep the hollow ✕ badge in `--wrong` and the "Tried" word in `--ink-2`.
  - The miss stays legible (glyph and word) but is no longer a second focal point.
  - Leave the unresolved miss state as it is.

### RB-COL-06 · Polish · Correct strip cells lose their hover

- **Where:** the graded strip, any pointer device.
- **What's wrong:** `.strip-cell.is-correct { box-shadow: inset 0 0 0 1px var(--correct-line) }` (components.css
  l. 3805) comes after `.strip-cell:hover { box-shadow: var(--shadow-2) }` (l. 2349) with equal specificity.
  Correct cells therefore never lift on hover, while wrong cells do (they have their own hover rule).
- **Fix:**
  ```css
  @media (hover: hover) {
    .strip-cell.is-correct:hover {
      box-shadow: inset 0 0 0 1px var(--correct-line), var(--shadow-2);
    }
  }
  ```

### Carried over, accepted (not scored against)

- **Dark plate glare.** The plate is `#fbfaf7` at 17.3:1 on dark paper. C20 forbids a dimmer plate, and the
  6 px radius plus the gutter are the right mitigation.
- **Diagram shade.** `#c8c8c8` is cool on a warm plate. Target `#d8d4cb` when the content pipeline next
  re-hashes (C15).
- **Wrong / warn / danger under deuteranopia.** They collapse to ΔE 1.2–5.6 in light. Every use has "!", ✕ or a
  verb ("Delete it", "Clear the sheet…"), so the meaning survives.
- **Correction to round A.** Its optional dark accent `#a59cf6` would *not* separate accent from correct under
  deuteranopia: ΔE 6.7, vs. 7.3 today. The shape fix (pills, washes) was the right route. Don't move the token.

## 4. Proposed system: round-B deltas (visual-spec §2.3 otherwise stands)

| Token / rule | Light | Dark | Measured / target |
|---|---|---|---|
| Segmented control, checked | `--action` `#1b1d22` fill, `--on-action` ink, 600 | `--action` `#eceae4` fill, `#15161a` ink, 600 | Fill against track 14.41:1 / 12.12:1 (≥ 3:1 required) |
| Segmented control, unchecked | transparent on `--surface-2`, `--ink-2` 500 | same | ink 7.03:1 / 7.67:1 against track |
| `.dmeter` track | `--surface` + inset 1 px `--line-strong` | `--surface-2` (as now) | The track recedes |
| `.dmeter-fill` | `min-width: 8px`; steps 0–3 keep the inset `--ramp-edge-low` | same, no edge | The lowest D is still a visible cap |
| Rough marking | dashed edge only when not every item is rough; otherwise one sentence | same | Exception, not default |
| `theme-color` | follows `data-theme` when set (`#f6f5f2` / `#15161a`) | same | Browser bar matches the page |
| Accent budget on `/p` | utilities ("Enlarge", "Show answer without trying") in `--ink-2` | same | < 5 % of visible text |
| Tried card after a solve | `--surface` fill, `--line-strong` border, ✕ badge in `--wrong`, "Tried" in `--ink-2` | same | Success owns the screen |
| Correct strip hover | `inset 0 0 0 1px var(--correct-line), var(--shadow-2)` | same | Parity with wrong cells |

Contrast-test additions (`apps/web/test/contrast.test.ts`):
- the checked segment against the track ≥ 3:1 in both themes;
- `--ramp-7` against `--surface-2` in dark is 2.64:1. It's fine for a fill that sits next to a "D ≈" label, but
  if the meter is ever shown without its text, raise dark `--ramp-7` to `#5570d8`.

## 5. Keep

- **The theme mechanism exactly as built.** It's one token block per theme, there are no component-level scheme
  queries, and the boot script is the first thing in `<head>`. Forced and system themes are byte-identical with
  zero flash frames. That's as good as it gets.
- **Neutral-ink selection replaced by graded states.** Filled ✓ against hollow ✕, wash plus ring, and the words.
  It's CVD-proof in all three simulations.
- **The ramp at full strength with shape for uncertainty.** The dark chart is now clean yellow-to-periwinkle
  with no olive, and the landing chart and the bank rail agree.
- **Status pills, with secondary links in `--ink-2`.** This retired the correct-looks-like-a-link problem.
- **The strip with a `--correct-line` ring.** The graded card now reports the score.
- **No state colour while the exam is running.** The running sheet is calm ink on `--surface-2` tracks
  (`exam-running-laptop-dark.png`).
- **The off-white `--action` pill in dark, the three surface levels, separate warn and danger tokens, and the
  "!" warn notice in Settings.**
