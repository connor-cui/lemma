# Visual critique: colour

Lens: palette, contrast, accent use, state colours, light and dark themes, diagram plates.
Build: `apps/web/dist` served by `wrangler dev` on 127.0.0.1:4820, driven by headless Playwright at 390×844,
768×1024, 1280×800 and 1440×900, in light and dark. Screenshots are in `docs/reviews/visual/shots/colour/`.
Benchmarks were measured live from public pages with computed styles: apple.com, apple.com/education,
stripe.com, linear.app, brilliant.org, khanacademy.org and duolingo.com. Benchmark screenshots stayed in the
scratchpad, as the brief requires.

## 1. Verdict

**4 / 10.** The colour work is *correct* but it isn't *designed*. Almost every text pair passes WCAG AA, and
state never depends on colour alone (✓/✕ glyphs, "Tried", "Correct answer"). That discipline is real and worth
keeping. Beyond that, the palette does very little. There is one surface colour (paper, plate and cards are all
`#fbfaf7`), so the UI is a field of grey 1 px outlines. "Correct" is a blue that sits next to the accent blue, so
a solved problem looks like a selected one. The only rich colour on the landing page is a khaki-to-navy cividis
ramp that reads as muddy, and it flips its meaning in dark mode. Apple, Stripe and Brilliant all get their calm
from a neutral system with two or three surface levels and a single saturated accent. Their state colours are
unmistakable and used sparingly. This site has the restraint but not the structure, so it looks like a
wireframe more than a calm design.

## 2. Problems, worst first

### COL-01 · Critical · "Correct" is blue, the same family as the accent and the selection

- **Where:** every problem page after a right answer, plus the results strip and results list on exams.
  `problem-solved-laptop-light.png`, `problem-solved-phone-dark.png`, `exam-graded-full-laptop-light.png`.
- **What's wrong:** `--correct #0b6ba8` (hue ≈ 203°) against `--accent #2d46b9` (hue ≈ 229°) has a contrast of
  **1.37:1** between the two. In dark mode it's `#56b4e9` against `#8fa2f5`, at **1.05:1**, which is
  effectively the same colour. The solved tile keeps the *selected* treatment (`--accent-wash` fill plus a
  filled accent letter, `components.css` around l. 436–443) and only adds a 2 px `--correct` border
  (`li.is-answer .choice`, around l. 1529). The result is one blue tile inside a blue border with a blue
  "✓ Correct answer". The success moment, the most important emotional beat in a trainer, has no colour of its
  own. "Correct. The answer is (B)." reads as just another link-blue line.
- **What benchmarks do:** Brilliant's primary/success colour is a saturated green, `rgb(41,204,87)`, kept apart
  from its neutral chrome. Duolingo, Khan Academy and every major learning product use green for right and
  red-orange for wrong, with a tinted background panel. Apple keeps blue `#0071e3` *only* for actions and links
  and never uses it for status.
- **Fix:** give correct a green with its own wash, and drop the accent treatment from a graded tile.
  - In `tokens.css`, set light `--correct: #067452` (5.79:1 on white, 5.11:1 on its wash) and add
    `--correct-wash: #e6f4ee`. In dark, set `--correct: #3fbf8a` (8.06:1) and add `--correct-wash: #12291f`.
  - In `components.css`, change `li.is-answer .choice` to `background: var(--correct-wash); border: 2px solid
    var(--correct);` and `li.is-answer .choice-letter` to `background: var(--correct); color: var(--on-accent);`.
    The accent-wash selection styling must not apply once the item is graded.
  - Green against orange-red is still distinguishable by luminance and is backed by glyphs, so CVD safety holds
    through shape and text, as it does today.

### COL-02 · Major · One flat surface: no elevation, everything is a grey outline

- **Where:** all pages. `home-laptop-light.png`, `problem-idle-laptop-light.png`, `bank-laptop-light.png`,
  `exam-running-laptop-light.png`.
- **What's wrong:** `--paper`, `--plate` and every card or tile background are `#fbfaf7`. `--paper-2 #f1efe9`
  is **1.10:1** against paper, and it's used only for hover and the blank bubble. Grouping is done entirely
  with 1 px `--rule #8a8f99` borders (3.11:1). The choice tiles, inputs, buttons, sheet bubbles and figure frame
  all share that same mid-grey line, which is why the site reads as a default or wireframe. The exam sheet
  shows **150 identical outlined squares** (`exam-running-laptop-light.png`).
- **What benchmarks do:**
  - Apple: the page is `#ffffff`, tiles and secondary sections are `#f5f5f7`, text is `#1d1d1f`, and borders
    are almost absent.
  - Brilliant: the page is warm `#f5f3f1` with white `#ffffff` cards and pill buttons.
  - Linear dark: a `#08090a` base with `rgba(255,255,255,.02)` raised surfaces.
  - All three separate regions with a fill step of about 1.05–1.10:1, not with lines.
- **Fix:** add surface levels and save hard borders for the controls that need them.
  - In `tokens.css`, light: `--paper: #f6f5f2` (page), `--surface: #ffffff` (cards, choices, answer column,
    sheet), `--surface-2: #efede8` (wells, blank bubbles, table header).
  - Dark: `--paper: #111214`, `--surface: #1a1c20`, `--surface-2: #23262b`.
  - Choice tiles become `background: var(--surface)`, with their border on `--rule-soft` at rest and `--rule`
    only on hover/focus. The letter box gives the 3:1 identifiability, so WCAG 1.4.11 still holds. Keep
    `--rule` (3.18:1 at `#858a94` on the new paper) for text inputs and selects.

### COL-03 · Major · The difficulty ramp is muddy, flips meaning in dark mode, and hides easy problems in dark

- **Where:** landing histogram, bank sidebar histogram, difficulty badges in every row, results list.
  `home-laptop-light.png` vs `home-laptop-dark.png`, `bank-laptop-light.png`, `zoom-bank-rows-dark.png`,
  `zoom-bank-hist-light.png`.
- **What's wrong:**
  1. Cividis's middle steps are `#bcae6c`, `#9b9476` and `#61656f`: khaki, olive-grey and slate. With the
     hatching for "rough" ratings on top, the bars look dirty. This chart is the only rich colour on the
     landing page, so it sets the brand tone, and that tone is drab.
  2. Dark mode *reverses* the ramp (`tokens.css` l. 126–135). Easy is yellow in light and navy in dark, so
     a user who switches theme sees the same chart mean the opposite. Benchmarks never remap semantic colour
     between themes. Apple's system colours shift lightness per theme but keep the same hue for the same
     meaning.
  3. In dark, the easiest segment is `#00224e` on `#15161a` at **1.19:1**. The D ≈ 1.0 badges in the bank
     look empty (`zoom-bank-rows-dark.png`). The VA-12 outline patch only lightens the border, so the fill
     still disappears.
  4. In light, `--ramp-0 #fee838` on paper is 1.20:1, which leaves the bar relying entirely on its outline.
- **Fix:** keep the hue mapping constant across themes (yellow = easy, deep blue = hard) and lift only the dark
  end in dark mode, so every step is ≥ 3:1 against the dark paper:
  - In dark, set `--ramp-0..3` to the light values (`#fee838 #dec958 #bcae6c #9b9476`, all ≥ 6:1 on
    `#111214`). Set `--ramp-4..7` to `#7f8290 #6a7aa6 #5a72b8 #4d68c6` (4.91, 4.42, 4.05 and 3.67:1).
  - Drop the dark-only border patches in `components.css` l. 2053–2060 and l. 2170–2175.
  - Draw "rough" bars as a 35 % tint fill plus a solid 1.5 px stroke in the step colour, instead of
    hatching over a full-strength fill. That reads as "tentative" without muddying the hue.
  - Optional but recommended: push the middle steps toward cleaner hues, for example
    `#f2d64b #c9b458 #8f9a86 #66789a` in place of the khaki/olive, and re-run `contrast.test.ts`.

### COL-04 · Major · Diagram plate: glare in dark, invisible in light

- **Where:** `problem-idle-laptop-dark.png`, `problem-solved-phone-dark.png` (full-bleed slab on phone),
  `problem-idle-laptop-light.png`.
- **What's wrong:** C20 rightly keeps diagrams on light plates. But `#fbfaf7` on `#15161a` is **17.3:1**, the
  brightest thing on any dark page, by a wide margin over the text (`--ink #eceae4`, 15.0:1). On a 390 px phone
  it's a 358×358 white block. In light mode the plate *equals* the paper, so it's only a grey rectangle frame,
  and its shaded regions are a neutral `#c8c8c8` that clashes with the warm paper.
- **What benchmarks do:** Brilliant puts its diagrams on white `#ffffff` cards with soft radius on the warm
  `#f5f3f1` page, so the plate is a surface, not a frame. Apple's dark pages dim imagery and never put
  full-white rectangles on black without a radius and a margin.
- **Fix:** stay within C20 (plate stays light), but make it a surface.
  - Light: `--plate: #ffffff` on the new `#f6f5f2` paper, `border-radius: 8px`, no border (the 1.09:1 step
    plus radius is enough), `padding: 12px`.
  - Dark: `--plate: #f1efea` (still a light plate, 16.6:1, about 5 % dimmer than now) with `border-radius: 8px`.
    Keep a 16 px gutter on phones so it never runs full bleed.
  - This needs an amendment to §6.5 rule 1 / C20 from "#FBFAF7 in both themes" to "a light plate ≥ #EFEDE8 in
    both themes". `e2e/plate.spec.ts` asserts the plate colour, so update it at the same time.
  - In the diagram pipeline, change the neutral shade `#c8c8c8` to a warm grey `#d8d4cb`, or to a pale accent
    tint `#dfe5fb` if shaded regions should feel "highlighted".

### COL-05 · Major · Dark-mode primary is a pastel chip, and the answer sheet glares

- **Where:** `home-laptop-dark.png` ("Start with a past exam"), `zoom-answer-selected-hover-dark.png`
  (Submit), `exam-running-phone-dark.png`, `exam-graded-phone-dark.png`.
- **What's wrong:** dark `--accent #8fa2f5` is used as the *fill* for primary buttons and selected bubbles, with
  `--on-accent #15161a` dark text. A light-lavender block with black text reads as a secondary or disabled chip,
  not the main action. On the exam sheet, 15 lavender squares are the brightest objects on screen.
- **What benchmarks do:** Apple's dark pages keep the saturated `#0071e3` fill with white text (4.70:1) for
  primary buttons and use the lighter `#2997ff` only for text links. Linear dark uses a mid-saturation
  `#5e6ad2` fill with white text. Neither uses a pastel fill for primary.
- **Fix:** split the accent into a fill token and a text token.
  - Light: `--accent: #2448d8` (text/link, 6.43:1 on paper) and `--accent-fill: #2448d8` (white text 7.02:1),
    with `--accent-fill-hover: #1c3bb8` and `--accent-fill-press: #17319a`.
  - Dark: `--accent: #93a8ff` (links, 8.29:1) and `--accent-fill: #3d5ef0` (white text 5.18:1, 3.62:1 against
    the paper as a non-text object), with `--on-accent: #ffffff` in *both* themes.
  - In `base.css` l. 245–253 and `components.css` l. 441, 639, `.btn-primary`, the checked letter and the
    checked bubble use `--accent-fill`. Links and focus rings keep `--accent`.

### COL-06 · Major · Orange is overloaded: wrong, error, destructive and warning share one token

- **Where:** `exam-running-laptop-light.png` (fixture banner's orange left rule), the overflow menu's *Clear the
  sheet…* (`components.css` l. 1448–1457, `.menu-danger` and `.btn-danger`), `.field-error` (l. 476), wrong
  answers everywhere.
- **What's wrong:** `--wrong #b3530a` currently means "you missed this", "this input is invalid", "this deletes
  data" and "this is unverified fixture data". A student who sees the orange banner rule on the exam page has
  already learned that orange means a wrong answer.
- **What benchmarks do:** Stripe's and Apple's systems separate caution (amber/yellow), error/destructive (red)
  and status colours. Each meaning gets one hue.
- **Fix:** add `--warn: #8a5a00` with `--warn-wash: #fff4d6` (5.41:1) for the fixture banner and "early rating"
  notes. Add `--danger: #b42318` for destructive actions only. Keep `--wrong` for graded misses only, as
  `#c2410c` light (5.18:1 on white) and `#ff8a50` dark (8.04:1), plus `--wrong-wash: #fdeee6` / `#33190d`.
  Field errors use `--danger`.

### COL-07 · Major · Results have no colour payoff

- **Where:** `exam-graded-laptop-light.png`, `exam-graded-full-laptop-light.png`, `exam-graded-phone-dark.png`.
- **What's wrong:** the score "87 out of 150" is plain ink. Correct strip cells had their `--correct` border
  deliberately overridden to `--rule-soft` (`components.css` l. 2160ish), so correct and blank cells differ only
  by a 13 px glyph. Wrong cells are an orange outline on an empty box. Scanning 25 cells for "how did I do"
  needs reading, not seeing.
- **What benchmarks do:** Khan Academy and Duolingo results use filled green and red-orange tiles with the glyph
  inside, so the pattern of the exam is visible at a glance. Apple's Fitness and Activity summaries colour the
  headline number itself.
- **Fix:** in `.strip-cell`:
  - `.is-correct` → `background: var(--correct-wash); color: var(--correct); border-color: transparent`.
  - `.is-wrong` → `background: var(--wrong-wash); color: var(--wrong); border: 1.5px solid var(--wrong)`.
  - `.is-blank` → `background: var(--surface-2); color: var(--ink-3); border: 1px dashed var(--rule-soft)`.
  - The score figure can take `--ink` with a thin `--correct` progress bar under it (score / 150), not a
    coloured number.

### COL-08 · Minor · The miss state mixes "selected" and "wrong"

- **Where:** `problem-miss-laptop-light.png`, `problem-miss-laptop-dark.png`.
- **What's wrong:** the tried tile keeps the full selection treatment (accent-wash fill plus a solid accent
  letter) and *adds* an orange dashed border and an orange "✕ Tried". Blue says "your pick, ready to submit",
  orange says "wrong", and the user gets both at once. The *Try again* button is blue as well, so there are
  three blue focal points after a miss.
- **Fix:** once a choice is tried, drop the accent styling. Use `background: var(--surface-2)`, keep the dashed
  border in `--wrong`, set the letter to `color: var(--wrong); background: transparent; border-color:
  var(--wrong)` and dim the choice text to `--ink-2`. The accent then belongs only to the *next* action.

### COL-09 · Minor · Interaction states have no colour steps; disabled uses opacity

- **Where:** `zoom-answer-miss-light.png` (pending submit: the primary turns lavender `≈#8592d3`, and *Hint*
  greys out), `zoom-answer-selected-hover-dark.png`.
- **What's wrong:** `.btn-primary:hover` only adds an underline (`base.css` l. 251). There is no hover or
  pressed colour. Disabled and pending use `opacity: 0.6` (`base.css` l. 256), which blends the accent into
  the paper and makes a washed-out colour that isn't in the palette. Apple and Stripe each define explicit
  hover/active fills (Stripe's `#533afd` has darker hover and active steps) and a specific disabled pair.
- **Fix:** use `--accent-fill-hover` and `--accent-fill-press` from COL-05. For disabled, add
  `--disabled-fill: #e7e5df` / `--disabled-ink: #6b707a` (light) and `#2a2d33` / `#8a8f98` (dark). For pending,
  keep the fill and show a spinner rather than fading.

### COL-10 · Minor · The exam sheet is a wall of equal-weight borders

- **Where:** `exam-running-laptop-light.png`, `exam-running-phone-dark.png`.
- **What's wrong:** each of the 150 bubbles has a 1 px `--rule` border at 3.11:1. The default "–" bubble in
  unanswered rows 16–25 is filled `--paper-2`, so the *unanswered* rows look more "marked" than the answered
  rows' empty bubbles. Filled selections are solid accent, so the sheet alternates between noise and glare.
- **Fix:** render rows as `--surface` strips on `--paper`. Bubbles get `border: 1px solid var(--rule-soft)` and
  `color: var(--ink-2)`, and a selected bubble gets `background: var(--accent-fill); color: #fff`. The letter
  label and the selected fill carry identification and state (3:1+), so 1.4.11 holds. Leave the default
  "–" bubble unfilled, matching VB-17's intent.

### COL-11 · Polish · Too many blue underlines

- **Where:** breadcrumbs, the licence line, *Enlarge figure*, *Show answer without trying*, footer
  (`problem-idle-laptop-light.png`).
- **What's wrong:** about eight underlined blue links above the fold on a problem page compete with the one
  primary button. Apple's breadcrumbs and footers use `#86868b`/ink text without underline and show blue only
  on true in-content links.
- **Fix:** breadcrumbs and the footer use `--ink-2`, no underline, with underline and `--accent` on hover. Keep
  underlined `--accent` for in-prose links only.

### COL-12 · Polish · No user theme choice

- **Where:** `settings-laptop-light.png`. Dark mode exists only through `prefers-color-scheme`
  (`tokens.css` l. 112), and there is no `[data-theme]` hook.
- **Fix:** add a Light / Dark / System radio in Settings that sets `data-theme` on `<html>` from an external
  script (CSP-safe). Duplicate the dark block under `:root[data-theme="dark"]` and guard the media query with
  `:root:not([data-theme="light"])`.

## 3. Proposed colour system

All ratios were computed with the WCAG 2.x formula. Text must be ≥ 4.5:1; non-text and UI boundaries must be
≥ 3:1.

### Neutrals and surfaces

| Token | Light | Ratio | Dark | Ratio | Use |
|---|---|---|---|---|---|
| `--paper` | `#f6f5f2` | n/a | `#111214` | n/a | page |
| `--surface` | `#ffffff` | 1.09 vs paper | `#1a1c20` | 1.10 vs paper | cards, choices, sheet rows, answer column |
| `--surface-2` | `#efede8` | n/a | `#23262b` | n/a | wells, blank cells, table header |
| `--plate` | `#ffffff` | n/a | `#f1efea` | 16.6 vs paper | diagram plates (C20: light in both) |
| `--ink` | `#16181d` | 16.3 on paper | `#ecebe7` | 15.7 | body text |
| `--ink-2` | `#4a4f59` | 7.54 | `#b6bac2` | 8.77 on surface | secondary text |
| `--ink-3` | `#5f6572` | 5.36 | `#8e939c` | 5.53 on surface | captions, metadata |
| `--rule` | `#858a94` | 3.18 on paper | `#6b717b` | 3.47 on surface | input and select borders |
| `--rule-soft` | `#e5e3dd` | n/a | `#2c2f35` | n/a | dividers, resting tile borders |

### Accent (one hue, two roles)

| Token | Light | Dark | Notes |
|---|---|---|---|
| `--accent` (text, links, focus ring) | `#2448d8` (6.43) | `#93a8ff` (8.29) | |
| `--accent-fill` | `#2448d8` | `#3d5ef0` | white text: 7.02 / 5.18 |
| `--accent-fill-hover` | `#1c3bb8` | `#4f6ef5` | |
| `--accent-fill-press` | `#17319a` | `#3350d6` | |
| `--accent-wash` (selected, pre-submit) | `#eaf0ff` | `#1f2747` | accent text on wash: 6.15 / 6.45 |
| `--on-accent` | `#ffffff` | `#ffffff` | |

### State colours (each hue has exactly one meaning)

| Meaning | Text/stroke light | Wash light | Text/stroke dark | Wash dark |
|---|---|---|---|---|
| Correct | `#067452` (5.79 / 5.11 on wash) | `#e6f4ee` | `#3fbf8a` (8.06 / 6.63) | `#12291f` |
| Wrong (graded miss) | `#c2410c` (5.18 / 4.57) | `#fdeee6` | `#ff8a50` (8.04 / 7.00) | `#33190d` |
| Warning (fixture data, early rating) | `#8a5a00` (5.41 on wash) | `#fff4d6` | `#e8b44a` | `#2e2410` |
| Danger (destructive action, field error) | `#b42318` | `#fdecea` | `#ff7b6e` | `#3a1512` |
| Revealed (answer shown without solving) | `--ink-2` text, `--surface-2` fill, `--correct` 1.5 px dashed border | | same | |

Rules:
1. The accent means "you can act" or "your current pick", and nothing else.
2. Graded state replaces selection styling.
3. Glyphs (✓ ✕ –) always accompany state colour.
4. At most one accent-filled control per viewport region.

### Difficulty ramp (same hue for the same meaning in both themes)

| Step | Light | Dark |
|---|---|---|
| 0 | `#fee838` | `#fee838` |
| 1 | `#dec958` | `#dec958` |
| 2 | `#bcae6c` | `#bcae6c` |
| 3 | `#9b9476` | `#9b9476` |
| 4 | `#61656f` | `#7f8290` (4.91) |
| 5 | `#434e6c` | `#6a7aa6` (4.42) |
| 6 | `#1a386f` | `#5a72b8` (4.05) |
| 7 | `#00224e` | `#4d68c6` (3.67) |

Every dark step is ≥ 3:1 against `#111214`. In light, steps 0–1 keep a `--rule` outline. "Rough" ratings use a
35 % tint fill with a solid step-colour stroke, not hatching.

### Implementation notes

- `tokens.css` keeps one declaration per line (`--name: #RRGGBB;`) so `contrast.test.ts` can parse it. Add the
  new pairs to that test: correct, wrong and warn on their washes, accent-fill with on-accent, and each dark
  ramp step against paper.
- `e2e/plate.spec.ts` needs the C20 amendment from COL-04.
- No runtime styles are needed. Everything is static CSS custom properties, so the hash-based CSP is untouched.

## 4. Keep

- **AA discipline.** Every current text pair passes (ink 16.15:1, ink-3 5.36:1, accent 7.48:1, dark ink-3
  6.32:1), and a test enforces it. Keep the test, and extend it.
- **Redundant encoding.** ✓/✕/– glyphs, "Tried" and "Correct answer" labels, and the dashed border for tried
  choices mean nothing relies on hue. This is better than most benchmarks.
- **Restraint.** There is one accent and no gradients, which suits a calm study tool. The fix is structure, not
  more colour.
- **Warm paper.** The warm off-white is a good instinct and close to Brilliant's `#f5f3f1`. Keep it as the
  *page*, with a white surface on top.
- **Light diagram plates in dark mode (C20).** Keep the rule. Only soften its glare.
- **The forced-colours support** (`components.css` l. 2064, 2177) and the per-scheme `theme-color` meta in
  `Base.astro`.
- **A CVD-aware difficulty ramp.** Keep cividis's yellow-to-blue axis, but not its dark-mode reversal.
