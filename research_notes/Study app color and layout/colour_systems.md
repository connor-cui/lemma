# Colour systems in best-in-class products: palettes, tonal scales, semantic tokens, dark mode

Scope: guidance for a competition-math practice web app with light and dark themes, self-hosted static CSS, with only a tiny theme-switch script. Researched November 2026.

Note on derived numbers: the OKLCH values and WCAG contrast ratios marked "(computed)" were calculated by the researcher from the published hex values in the cited source, using the standard sRGB to OKLab conversion (Björn Ottosson's matrices) and the WCAG 2.x relative-luminance formula. The hex values are sourced. The conversions are arithmetic, not claims made by the source.

## How do Apple, Material 3, Radix, Tailwind v4, Primer and Carbon structure their colours?

### Takeaway
All six use the same two-layer pattern. The bottom layer is a raw tonal scale per hue: Radix uses 12 steps, Tailwind 11 (50 to 950), Material 3 tones 0 to 100, and Primer and Carbon numbered steps. On top sits a layer of semantic or functional tokens named by job, such as background, muted background, default text, muted text, border, accent, danger and success. Components use only the semantic tokens, and dark mode remaps them to different steps. The steps are not mirrored: dark text is not simply the inverse of light text.

### Cited Findings

**Radix Colors (12-step scale with a job for each step)**
- What each step is for: 1 app background; 2 subtle background (cards, code blocks, sidebars); 3 UI component background; 4 hovered component background; 5 pressed or selected component background; 6 subtle borders on non-interactive elements (cards, separators); 7 subtle borders on interactive components; 8 stronger borders and focus rings; 9 solid backgrounds, the step with the highest chroma; 10 hovered solid background; 11 low-contrast text; 12 high-contrast text. — [Radix: Understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- Contrast guarantee: steps 11 and 12 are "guaranteed to Lc 60 and Lc 90 APCA contrast ratio on top of a step 2 background from the same scale." — [Radix: Understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- "Most step 9 colors are designed for white foreground text". The exceptions (Sky, Mint, Lime, Yellow, Amber) are designed for dark text. — [Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- For the app background, Radix suggests white in light mode and step 1 or 2 of a gray or coloured scale in dark mode, through a mutable `AppBg` alias. — [Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- Radix ships separate light and dark files for each scale. Each file has sRGB hex values plus a `@supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { ... } }` override block in `color(display-p3 ...)`. — [radix slate.css](https://unpkg.com/@radix-ui/colors@3.0.0/slate.css), [slate-dark.css](https://unpkg.com/@radix-ui/colors@3.0.0/slate-dark.css)

**Material 3 (HCT tonal palettes, roles mapped to tones)**
- Each key colour produces a tonal palette (tones 0 to 100 in the HCT colour space). Roles are fixed tones in that palette. In the classic `Scheme` mapping:
  - primary: tone 40 in light, 80 in dark
  - onPrimary: 100 in light, 20 in dark
  - primaryContainer: 90 in light, 30 in dark
  - onPrimaryContainer: 10 in light, 90 in dark
  - background and surface: neutral tone 99 in light, 10 in dark
  - onSurface: 10 in light, 90 in dark
  - surfaceVariant: neutral-variant 90 in light, 30 in dark
  - onSurfaceVariant: 30 in light, 80 in dark
  - outline: 50 in light, 60 in dark
  - outlineVariant: 80 in light, 30 in dark
  - error: 40 in light, 80 in dark
  - inverseSurface: 20 in light, 90 in dark

  — [material-color-utilities scheme.ts](https://github.com/material-foundation/material-color-utilities/blob/main/typescript/scheme/scheme.ts)
- `Scheme` is marked deprecated in favour of `DynamicScheme`. The current `MaterialDynamicColors` delegates to a 2026 colour spec (`ColorSpecDelegateImpl2026`), which adds roles such as `primaryDim`. — [scheme.ts](https://github.com/material-foundation/material-color-utilities/blob/main/typescript/scheme/scheme.ts); [material_dynamic_colors.ts](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/typescript/dynamiccolor/material_dynamic_colors.ts)

**Tailwind v4 (OKLCH palette)**
- Tailwind v4's default palette is defined in OKLCH, with 11 steps (50, 100 to 900, 950) for each hue. — [tailwindcss theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css)
- The lightness ladder is almost identical across hues. Grays use about L 98.5, 96.7, 92 to 93, 87, 70.5, 55, 44.5, 37, 27.5, 21, 13 to 14.7%. Blue runs 97, 93.2, 88.2, 80.9, 70.7, 62.3, 54.6, 48.8, 42.4, 37.9, 28.2%. — [theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css)
- Chroma peaks in the middle and tapers at both ends. For blue it is 0.014 at 50, 0.214 at 500, 0.245 at 600 and 0.091 at 950. — [theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css)
- Grays differ only in hue and a small amount of chroma:
  - slate: hue about 248 to 265, chroma up to 0.046 (cool blue)
  - gray: hue about 258 to 264, chroma up to 0.034
  - zinc: hue about 286, chroma up to 0.017 (near neutral, faintly violet)
  - stone: hue about 49 to 106, chroma up to 0.013 (warm)

  For example, `--color-stone-500: oklch(55.3% 0.013 58.071)` and `--color-slate-500: oklch(55.4% 0.046 257.417)`. — [theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css)

**GitHub Primer (three token tiers)**
- Three tiers:
  - Base tokens (for example `color-scale-pink-5`) are raw values used "only to be used as a reference" and don't respect colour modes.
  - Functional tokens (text, borders, shadows, backgrounds) reference base tokens and do respect colour modes.
  - Component or pattern tokens are "limited and functional tokens are preferred."

  — [Primer colour overview](https://primer.style/foundations/color/overview)
- Naming follows `{property}-{role}-{variant}`, for example `bgColor-default`, `bgColor-muted`, `fgColor-default`, `fgColor-onEmphasis`, `bgColor-danger-emphasis`. The semantic roles are accent, success, attention, danger, open, closed, done and sponsors. Primer supports "both color modes across nine themes". High-contrast themes aim for "a minimum of 7:1 for most text and interactive elements." — [Primer](https://primer.style/foundations/color/overview)

**IBM Carbon (layer model)**
- `$background` is the base. `$layer-01`, `$layer-02` and `$layer-03` stack, each on the one before. `$field-01/02/03` and `$border-subtle-00/01/02/03` pair with their layer. Each layer has hover, active and selected variants. — [Carbon colour tokens](https://carbondesignsystem.com/elements/color/tokens/)
- White theme values: `$background` #ffffff, `$layer-01` #f4f4f4, `$layer-02` #ffffff, `$layer-03` #f4f4f4, `$border-subtle-01` #c6c6c6, `$text-primary` #161616, `$text-secondary` #525252, `$interactive` #0f62fe, `$support-error` #da1e28. In light mode, layers alternate between white and gray 10 rather than getting steadily darker. — [Carbon tokens](https://carbondesignsystem.com/elements/color/tokens/)
- There are four themes: White, Gray 10, Gray 90 and Gray 100. In Gray 100, `$background` is Gray 100, `$field-01` is Gray 90, `$text-primary` is Gray 10, `$text-secondary` is Gray 30 and `$border-strong` is Gray 60. In White, `$text-secondary` is Gray 70 and `$border-strong` is Gray 50. — [Carbon themes](https://carbondesignsystem.com/elements/themes/overview/)

**Apple HIG**
- The background hierarchy is "Primary for the overall view", "Secondary for grouping content", "Tertiary for grouping content or elements within secondary elements" (systemBackground, secondarySystemBackground, tertiarySystemBackground, plus grouped variants). The foreground set is label, secondaryLabel, tertiaryLabel, quaternaryLabel, placeholderText, separator, opaqueSeparator and link. — [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)
- "Avoid redefining the semantic meanings of dynamic system colors… don't use the separator color as a text color." Apple also warns against hard-coding the system values because they "may fluctuate from release to release." — [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Every iOS system colour has four values: light, dark, light increased contrast and dark increased contrast.
  - Blue: 0,136,255 / 0,145,255 / 30,110,244 / 92,184,255
  - Red: 255,56,60 / 255,66,69 / 233,21,45 / 255,97,101
  - Green: 52,199,89 / 48,209,88 / 0,137,50 / 74,217,104
  - Orange: 255,141,40 / 255,146,48 / 197,83,0 / 255,160,86
  - Yellow: 255,204,0 / 255,214,0 / 161,106,0 / 254,223,67
  - Indigo: 97,85,245 / 109,124,255 / 86,74,222 / 167,170,255

  — [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)

### Inferences
- A practical shared skeleton: one neutral scale and one accent scale with about 12 steps each, plus small success, danger and warning scales. On top go 15 to 25 semantic tokens named by job: `--bg`, `--bg-subtle`, `--surface`, `--surface-raised`, `--border`, `--border-strong`, `--text`, `--text-muted`, `--accent`, `--accent-hover`, `--accent-text`, `--on-accent`, `--focus`, `--success`, `--danger`, `--warning`, with `-bg` and `-text` variants. Radix's step-to-job table is the most directly usable rule for choosing which tone does which job.
- Material's light/dark tone pairs (40 and 80, 90 and 30, 10 and 90) give a simple rule: an accent used as text or fill gets lighter in dark mode, and a container gets darker. The pairs are not symmetric, for example outline is 50 in light and 60 in dark. Radix and Primer follow the same pattern.
- Apple publishes "increased contrast" variants. Such variants could map to `@media (prefers-contrast: more)` in CSS, an inference not tested here.

### Gaps
- The M3 docs site (m3.material.io) renders with JavaScript and could not be fetched. Tone values for surfaceContainerLowest through surfaceContainerHighest and the 2025/2026 contrast curves were not retrieved. Those live in the spec delegate files, which were not read.
- The Apple background and label RGB values are only shown in images on the HIG page and were not extracted.
- Carbon Gray 100 hex values were not retrieved; the `@carbon/themes` source path tried returned 404. Only the palette-step names are confirmed.

## OKLCH/OKLab for even scales; warm vs cool neutrals; P3 vs sRGB on the web in 2026

### Takeaway
Define the palette in `oklch()`. L tracks perceived lightness, so a shared lightness ladder across hues gives scales that match in feel and in contrast. HSL does not do this. Make neutrals by holding chroma very low (about 0.003 to 0.02) and choosing the hue: about 250 to 265 reads cool, about 285 is near-neutral, and about 50 to 100 reads warm. Ship sRGB-safe values first and add P3 overrides under `@media (color-gamut: p3)`, as Radix and Evil Martians do.

### Cited Findings
- In OKLCH, `L` is "*perceived* lightness" and is consistent across hues. `oklch(0.8 0.12 225)` (blue) and `oklch(0.8 0.12 100)` (yellow) look equally light. HSL "hides this complexity by deforming the color space": the same +10% lightness behaves differently for blue and purple, and Evil Martians advise against HSL for palettes. — [Evil Martians: OKLCH in CSS](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- sRGB covers about 35% of visible colours and P3 about 30% more. Hex, RGB and HSL cannot express P3; OKLCH can. Out-of-gamut values are clipped to the closest colour. Chrome and Safari use clipping, which "could change a color's hue", whereas CSS Color 4 specifies OKLCH-based gamut mapping. — [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- Recommended P3 pattern: an sRGB-safe base, `oklch(0.6973 0.155 112.79)`, then `@media (color-gamut: p3) { oklch(0.6973 0.176 112.79) }`, which raises only chroma. `stylelint-gamut` can flag unguarded P3 values, and Huetone is suggested for palette building. The article also states "all browsers support `oklch()`" and relative colours. — [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- Theming architecture: colours live only in custom properties, components use `var(--error)`, and dark or high-contrast themes swap only the property values. Components need no `@media` rules of their own. — [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- Radix guards P3 with `@supports (color: color(display-p3 1 1 1))` wrapped around `@media (color-gamut: p3)`. — [Radix slate.css](https://unpkg.com/@radix-ui/colors@3.0.0/slate.css)
- Tailwind v4 writes OKLCH directly in its theme file. For example, `--color-blue-600: oklch(54.6% 0.245 262.881)` has chroma above what sRGB can show at that hue, so Tailwind relies on the browser's gamut mapping on sRGB screens. — [theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css). The claim that 0.245 exceeds sRGB is the researcher's inference from the computed sRGB maximum: Primer's #0969da at a similar hue converts to only C 0.191 (computed).
- Warm and cool neutrals in the measured data:
  - Tailwind stone: hue 49 to 106, C ≤ 0.013 (warm)
  - Tailwind slate: hue about 257, C up to 0.046 (cool)
  - Radix slate light step 1 #fcfcfd → oklch(99.1% 0.001 286); step 12 #1c2024 → oklch(24.1% 0.010 248) (computed)
  - Primer neutrals sit at hue about 244 to 258 with C 0.003 to 0.022 (computed from [Primer light](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/light.css) and [dark](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/dark.css))

  — [Tailwind theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css)
- Linear moved its theme generation from HSL to LCH and reduced each theme to three inputs, "base color, accent color, and contrast", replacing 98 hand-set variables. The contrast input "can automatically include super high-contrast themes". In the redesign the team limited how much the brand blue feeds into the neutrals, "aimed for a more neutral look", and made text darker in light mode and lighter in dark mode. — [Linear: How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui)

### Inferences
- Recipe for a static-CSS build:
  1. Pick a lightness ladder for both themes. Tailwind's L values or Radix's (light slate runs about 99 → 24%) work as templates.
  2. Neutral: hold the hue (for example 260 for cool, or 70 to 90 for warm, paper-like), with C about 0.003 at the extremes rising to about 0.015 to 0.02 mid-scale.
  3. Accent: the same ladder, with chroma rising to a peak at the "solid" step (Radix 9, Tailwind 500 to 600) and tapering toward both ends.
  4. Compute with a tool such as oklch.com or Huetone, check contrast, then ship hex or sRGB-safe `oklch()` with an optional P3 chroma boost.
- A slightly tinted neutral that shares the accent's hue looks more coherent than pure gray. Linear's experience suggests keeping that tint small (C below about 0.02) so the UI doesn't look "blue".
- For a study app with lots of reading, warm neutrals (stone-like, hue about 60 to 90) give a paper feel, and cool neutrals (slate) give a technical feel. This is a matter of taste; neither source claims a usability difference.
- Relative colour syntax (`oklch(from var(--accent) calc(l + .1) c h)`) can derive hover states in CSS alone, which avoids theming JavaScript. Evil Martians say it is supported in all browsers; individual browser versions were not checked.

### Gaps
- No primary source was fetched for 2026 browser-support percentages (caniuse) for `oklch()`, relative colour syntax, `light-dark()` or `color-gamut`. The only support claim is Evil Martians' statement above.
- The current Chrome and Safari gamut-mapping behaviour (clipping versus CSS Color 4 mapping) in late 2026 was not verified.

## Dark mode: lightness for elevation, avoiding pure black, desaturating accents, keeping state colours recognisable

### Takeaway
Every system studied uses a dark gray or a slightly blue-black as the base, not #000. Raised surfaces get lighter. Accent and state colours shift to lighter, slightly less saturated tones so text and fills still reach WCAG AA. GitHub, Radix and Apple measure the dark base at about OKLCH L 17 to 18%, with raised surfaces about 3 to 4 L points lighter.

### Cited Findings
- Apple: "In Dark Mode, the system uses two sets of background colors — called *base* and *elevated*… The base colors are dimmer… the elevated colors are brighter, making foreground interfaces appear to advance." Dark colours "aren't necessarily inversions of their light counterparts." Contrast should be "no lower than 4.5:1", and for custom colours "strive for a contrast ratio of 7:1, especially in small text." — [Apple HIG Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Material (M2 dark theme): the recommended base surface is #121212. Elevated surfaces get a semi-transparent white overlay that grows stronger with elevation. Primary colours are desaturated (the 200 tone instead of 500) so they keep 4.5:1, and saturated colours "produce optical vibrations" on dark backgrounds. A branded surface can blend 8% primary over #121212 (example: #1F1B24). — [Material Design dark theme](https://m2.material.io/design/color/dark-theme) (direct fetch failed; points taken from search-result extracts of that page and the [Android dark theme docs](https://material.io/develop/android/theming/dark))
- Material 3 does the same with tones: dark surface at neutral tone 10, primary at tone 80 instead of 40, error at 80, containers at 30. — [scheme.ts](https://github.com/material-foundation/material-color-utilities/blob/main/typescript/scheme/scheme.ts)
- GitHub Primer measured values:
  - Dark: `bgColor-default` #0d1117 → oklch(17.6% 0.014 258); `bgColor-muted` #151b23 → oklch(22.0%); `bgColor-inset` #010409 → oklch(10.4%), darker than default, for recessed wells; `fgColor-default` #f0f6fc → oklch(97.0%); `fgColor-muted` #9198a1 → oklch(67.7%); `borderColor-default` #3d444d → oklch(38.4%)
  - Accent text: #0969da in light, oklch(54.0% 0.191 257), becomes #4493f8 in dark, oklch(66.3% 0.169 256). That is about 12 L points lighter with chroma down 0.02 and hue held.
  - Dark solids are separate from dark text colours: `bgColor-accent-emphasis` #1f6feb, `success-emphasis` #238636, `danger-emphasis` #da3633, versus `fgColor-success` #3fb950 and `fgColor-danger` #f85149.

  — [Primer dark.css](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/dark.css), [Primer light.css](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/light.css). OKLCH values are computed.
- Primer contrast (computed):
  - Light: fg on bg 15.80:1; muted fg on bg 6.11:1; accent #0969da on white 5.19:1
  - Dark: fg on bg 17.39:1; muted 6.50:1; accent text #4493f8 6.11:1; white on #1f6feb 4.63:1
  — [Primer](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/dark.css)
- Radix dark slate: step 1 #111113 (L 17.9%), step 2 #18191b (L 21.3%), step 6 border #363a3f (L 34.7%), step 11 #b0b4ba (L 76.9%), step 12 #edeef0 (L 94.9%). Radix indigo dark: step 9 #3e63dd (white on it: 5.21:1), step 11 text #9eb1ff (8.53:1 on dark step 2). — [Radix slate-dark.css](https://unpkg.com/@radix-ui/colors@3.0.0/slate-dark.css), [indigo-dark.css](https://unpkg.com/@radix-ui/colors@3.0.0/indigo-dark.css). OKLCH and contrast values are computed.
- Apple raises the lightness of system colours in dark mode (Blue 0,136,255 → 0,145,255; Indigo 97,85,245 → 109,124,255) and keeps each hue, so state colours stay recognisable. Its increased-contrast variants darken in light mode (Green 0,137,50) and lighten further in dark mode. — [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)
- White on Apple's default light systemBlue (#0088ff) is only 3.52:1 (computed). Bright "brand" fills can fail AA for small white text, which is why Apple's increased-contrast blue (30,110,244) and Primer's #0969da (5.19:1) are darker. — computed from [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Linear generates surface elevations ("background, foreground, panels, dialogs, and modals") from LCH, and in dark mode makes text and neutral icons lighter. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)

### Inferences
- Dark-theme mapping for the app, in OKLCH, synthesised from the Primer, Radix and Apple measurements:
  - page bg L about 17 to 19%
  - card or raised surface L about 21 to 23%
  - popover or modal L about 25 to 27%
  - border L about 35 to 38%
  - muted text L about 68 to 77%
  - body text L about 93 to 97% (not pure white)
  - accent text about L 66 to 78% with chroma 0.02 to 0.08 lower than the light-mode accent
  - accent solid fill about L 54 to 57% with white text
- Keep two tokens per state colour, one for text and one for solid fill, as Primer does. A single "success green" can't be readable as text on dark and also hold white text as a fill.
- For correct and incorrect feedback in a practice app, keep the hue fixed across themes (green about 145, red about 27) and move only L and C. Pair colour with an icon or label, since colour alone fails for colour-blind users.

### Gaps
- Notion's dark-mode palette was not fetched, so there are no Notion values. Notion's public CSS is not documented.
- Linear's actual published hex or LCH values are not public in the article. Only the three-input method is documented.
- The exact M2 elevation-overlay percentage table (for example 1dp = 5%) could not be verified against the official page. Only a community Stack Overflow table was found.

## Data-viz colour for a difficulty scale, and how it coexists with UI colours

### Takeaway
An ordered difficulty scale (for example AMC problems 1 to 25, or difficulty bands) should use a sequential palette with steadily changing lightness. Cividis (blue to yellow, designed for red-green colour-vision deficiency) and viridis are the evidence-based choices. Okabe-Ito is the standard colour-blind-safe set for categories (for example topic tags), not for ordered data. Keep these data colours in their own token group, separate from accent and state colours, so "hard" never looks like "wrong".

### Cited Findings
- Cividis (Nuñez, Anderton and Renslow, 2018, PLOS ONE) is viridis optimised with their `cmaputil` module for red-green CVD (deuteranomaly at full severity, simulated in CIECAM02-UCS). Its lightness is linear, it has even perceptual spacing, and it runs "straight from blue to yellow rather than cycling through other colors, as viridis does". It "enables nearly-identical visual-data interpretation to both groups". Viridis is the "gold standard" for normal vision and shows more distinct colours. — [Nuñez et al., PLOS ONE 2018](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0199239)
- Okabe-Ito categorical palette (popularised by Bang Wong, Nature Methods 2011): #E69F00 orange, #56B4E9 sky blue, #009E73 bluish green, #F0E442 yellow, #0072B2 blue, #D55E00 vermilion, #CC79A7 reddish purple, #000000 black. — [ConceptViz Okabe-Ito reference](https://conceptviz.app/blog/okabe-ito-palette-hex-codes-complete-reference); [ggokabeito manual](https://malcolmbarrett.r-universe.dev/ggokabeito/doc/manual.html)
- Primer reserves semantic roles with fixed meanings (success, attention, danger, open, closed, done). Each is "tied to a role with a specific meaning", which argues against reusing those hues for unrelated data. — [Primer](https://primer.style/foundations/color/overview)

### Inferences
- For a 5-band difficulty scale, sample 5 stops from cividis, or build a custom OKLCH ramp with monotonic L (for example 85% → 45%) and a fixed or slowly drifting hue. Lightness alone then carries the order, which works in grayscale and for colour-blind users.
- In dark mode, a sequential ramp should still run from low contrast for easy to high contrast for hard against the dark surface. This usually means reversing the lightness direction relative to light mode, or choosing L values that are all mid-range so every chip stays visible on both backgrounds. Test chips at 3:1 against their surface (the WCAG non-text contrast level).
- Avoid a green-yellow-red "traffic light" difficulty scale. It collides with correct and incorrect feedback colours and is the classic red-green CVD failure. Cividis-style blue to yellow avoids both problems.
- Namespace these colours as `--diff-1` to `--diff-5` (data) and keep them separate from `--success` and `--danger` (state).

### Gaps
- Exact cividis or viridis hex stops were not retrieved. Matplotlib's `_cm_listed.py` or the viridis R package would give them.
- ColorBrewer (colorbrewer2.org) sequential schemes were not fetched in this pass.
- No source was found that shows a difficulty scale beside UI state colours in a real product. The guidance above is inference.

## Measured examples (consolidated)

### Takeaway
Measured anchors from three systems agree closely. Light text is about L 24 to 25% on near-white. Light muted text is about L 44 to 50% (about 5.6 to 6.1:1). Dark base is about L 17 to 18%, dark body text about L 95 to 97%, and dark muted text about L 68 to 77%. Accent solid fills sit at about L 54 to 57% with white text (4.6 to 5.2:1).

### Cited Findings
| Token / step | Hex (source) | OKLCH (computed) |
|---|---|---|
| Primer light bgColor-default / muted | #ffffff / #f6f8fa | 100% / 97.8% 0.003 248 |
| Primer light fgColor-default / muted | #1f2328 / #59636e | 25.4% 0.011 254 / 49.5% 0.022 251 |
| Primer light borderColor-default | #d1d9e0 | 88.1% 0.013 244 |
| Primer light fgColor-accent | #0969da | 54.0% 0.191 257 |
| Primer dark bg default / muted / inset | #0d1117 / #151b23 / #010409 | 17.6% / 22.0% / 10.4% |
| Primer dark fg default / muted | #f0f6fc / #9198a1 | 97.0% 0.010 248 / 67.7% 0.016 255 |
| Primer dark border / accent fg / accent emphasis | #3d444d / #4493f8 / #1f6feb | 38.4% / 66.3% 0.169 256 / 56.9% 0.202 260 |
| Primer dark success fg / danger fg | #3fb950 / #f85149 | 69.5% 0.181 146 / 66.5% 0.205 27 |
| Radix slate light 1 / 6 / 11 / 12 | #fcfcfd / #d9d9e0 / #60646c / #1c2024 | 99.1% / 88.7% / 50.2% / 24.1% |
| Radix slate dark 1 / 2 / 6 / 11 / 12 | #111113 / #18191b / #363a3f / #b0b4ba / #edeef0 | 17.9% / 21.3% / 34.7% / 76.9% / 94.9% |
| Radix indigo dark 9 / 11 | #3e63dd / #9eb1ff | 54.4% 0.191 267 / 77.6% 0.114 273 |
| Carbon White text-secondary / interactive | #525252 / #0f62fe | 43.9% 0 / 55.7% 0.243 262 |
| Material dark surface | #121212 | 18.2% 0 |
| Apple systemBlue light / dark | rgb(0,136,255) / rgb(0,145,255) | 63.2% 0.202 254 / 65.1% 0.192 251 |

Sources: [Primer light](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/light.css), [Primer dark](https://unpkg.com/@primer/primitives@10/dist/css/functional/themes/dark.css), [Radix slate](https://unpkg.com/@radix-ui/colors@3.0.0/slate.css), [Radix slate-dark](https://unpkg.com/@radix-ui/colors@3.0.0/slate-dark.css), [Radix indigo-dark](https://unpkg.com/@radix-ui/colors@3.0.0/indigo-dark.css), [Carbon tokens](https://carbondesignsystem.com/elements/color/tokens/), [Material dark theme](https://m2.material.io/design/color/dark-theme), [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color). The full Tailwind v4 OKLCH gray, blue and indigo scales are quoted in the first section from [theme.css](https://raw.githubusercontent.com/tailwindlabs/tailwindcss/main/packages/tailwindcss/theme.css).

Computed WCAG contrast:
| Pair | Ratio |
|---|---|
| Primer light fg on bg | 15.80:1 |
| Primer light muted on bg | 6.11:1 |
| Primer light accent on white | 5.19:1 |
| Primer dark fg on bg | 17.39:1 |
| Primer dark muted on bg | 6.50:1 |
| Primer dark accent fg on bg | 6.11:1 |
| White on Primer dark accent emphasis | 4.63:1 |
| Radix slate 12 on 2 (light) | 15.58:1 |
| Radix slate 11 on 2 (light) | 5.65:1 |
| Radix slate dark 12 on 2 | 15.15:1 |
| Radix slate dark 11 on 2 | 8.45:1 |
| White on Radix indigo dark 9 | 5.21:1 |
| White on Carbon #0f62fe | 5.00:1 |
| White on Apple systemBlue light | 3.52:1 (fails AA for small text) |

### Inferences
- Muted text in these systems is not "gray at 50% opacity". It is a solid colour tuned to about 5.5 to 6.5:1, comfortably above AA. That is a sensible target for secondary text, such as problem metadata and timers.
- None of these systems uses pure #000 or #fff for dark-mode text or background. The one exception is Primer's #010409 for inset wells only.

### Gaps
- There are no Linear or Notion measured values, because their CSS was not inspected.
