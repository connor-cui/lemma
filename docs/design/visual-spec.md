# Visual spec (visual round 1)

Date 2026-11-18. Status: binding for the two implementers in §7. Where this spec and an earlier file disagree on *looks*, this spec wins. On *function* the earlier files still win: `docs/design/layout-spec.md` (whole problem and Submit on screen, phone sticky bar, two-column AMC sheet, one DOM order at every width, 44 px targets, height-aware figure cap) and `docs/m1/CONTRACTS.md` (C19 choice column 158 px, C20 light plates, PLATE_CHROME_PX 18).

**Inputs**
- Critiques, all scored 4–5/10: `docs/reviews/visual/critic-typography.md` (TYPO-nn), `critic-colour.md` (COL-nn), `critic-layout.md` (LAYOUT-nn), `critic-components.md` (CMP-nn), `critic-brand.md` (BRAND-nn).
- Research: `docs/design/references/apple.md` (APL §n) and `docs/design/references/exemplars.md` (EXM §n: Stripe, Linear, Vercel, Notion, Brilliant, Khan, Duolingo).
- Coordinator decisions 1–6 from the brief, with decision 3 amended mid-round: **correct stays blue, wrong stays orange, and selection and the primary button move to ink.** This follows EXM §4.2: under Machado 2009 deuteranopia/protanopia, blue/orange is the safest correct/wrong pair. Green/orange and teal/vermillion collapse to grey/olive. The colour critic's green (COL-01) is therefore **not** adopted, but its wash, surface and contrast work is.

**Hard constraints carried into every section:** WCAG 2.2 AA; hash-based CSP (static CSS only, no new inline `style=` attributes, `img-src 'self' blob:`, so no `data:` URIs anywhere, including CSS masks); 35 KB JS budget (this spec adds **no** client JS beyond what is listed in §7); self-hosted fonts; build-time KaTeX.

---

## 1. Principles

1. **One left edge, one well.** The top bar, every page's content and the footer start on the same vertical line at every width. *Traces to:* LAYOUT-01 (three left edges at 1280), APL §1.8 (a 980 px well that everything aligns to), EXM §2 (page container).
2. **Size makes hierarchy. Weight doesn't.** The scale gets a real top (display 56, score 72, title 40) and tracking tightens as size grows. Weight is limited to 400 for text, 500 for labels and 600 for headings and the one primary action. *Traces to:* TYPO-01/03/06, BRAND-03, APL §1.1–1.3, EXM §2 (heading tracking −0.01 to −0.02 em, 2–3 weights).
3. **Ink means act and choose. Blue means correct. Orange means wrong.** The primary button and a selected answer are ink (near-black in light, near-white in dark). The `--correct` blue and the `--wrong` orange appear only after grading. The accent indigo is limited to links, the focus ring and active filters. Every state also has a non-colour cue: ✓ or ✕, filled or hollow, a word. *Traces to:* COL-01/08, CMP-02/03, EXM §3.2 and §4.2 (Brilliant, Linear and Vercel use ink primaries; CVD simulation), APL §1.5 (one accent, one job).
4. **Group by surface and space, not by lines.** There are two levels: a warm page tint and white cards. Hairlines are decorative. The 3:1 borders are kept for controls that need them. The gap between sections is at least 3× the gap between paragraphs. *Traces to:* COL-02, LAYOUT-03, APL §1.6–1.7 (fill-based grouping, 52/14 heading space), EXM §2 (surfaces).
5. **Every control answers the hand.** Each control has hover, press, focus, disabled and busy states. Motion runs 120–240 ms, and none of it plays under `prefers-reduced-motion`. Nothing celebrates: no confetti, no sounds, no praise copy. *Traces to:* CMP-01/04, EXM §3.3 (do not copy), APL §3 ("fades only").
6. **The product is the picture.** The landing hero shows a real problem (o-0001) rendered with the real statement and plate components. The page uses no stock art, AI illustration or mascots, and the difficulty chart is never the hero. *Traces to:* BRAND-02/08, LAYOUT-05, EXM §4.6 (Linear and Brilliant show the product).
7. **Nothing looks unfinished.** Zero counts, empty contests and "(soon)" items are left out. The fixture-key notice stays visible but shrinks to one quiet line. The name is real. *Traces to:* BRAND-01/05, decision 6.

---

## 2. Tokens

Every token lives in `apps/web/src/styles/tokens.css`. Write colour tokens one per line as `--name: #rrggbb;` so `apps/web/test/contrast.test.ts` can parse them. Light values go in `:root` and dark values in `@media (prefers-color-scheme: dark) { :root { … } }`, as today. No user theme switch this round (COL-12 deferred). Components use tokens only; literal px values in component CSS are limited to 0, 1 px hairlines, 2 px focus and selection strokes, and the layout-contract constants (18, 158, 343).

### 2.1 Breakpoints and device classes

| Class | Width | Reference viewport | Columns | Column gap | Side gutter | Well |
|---|---|---|---|---|---|---|
| Phone | < 640 | 390 × 844 | 4 | 16 | 16 | 100 % (358 at 390) |
| Tablet | 640–1023 | 768 × 1024 | 8 | 24 | 32 | 100 % (704 at 768) |
| Desktop | 1024–1279 | 1024 × 768, 1280 × 800* | 12 | 24 | 32 | 100 % (960 at 1024) |
| Wide | ≥ 1280 | 1280 × 800, 1440 × 900 | 12 | 32 | auto | **1120 px** centred |

\*At exactly 1280 the wide rule applies, so the well is 1120 px and its left edge is x = 80. At 1440 the left edge is x = 160, and at 1024 it is x = 32. A wide column is 64 px: (1120 − 11 × 32) / 12.

```css
/* tokens.css */
--well: 1120px;
--gutter: 16px;          /* 32px from 640 */
--col-gap: 16px;         /* 24px from 640; 32px from 1280 */
--cols: 4;               /* 8 from 640; 12 from 1024 */
/* base.css */
.container { max-width: calc(var(--well) + 2 * var(--gutter)); margin-inline: auto; padding-inline: var(--gutter); }
.grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); column-gap: var(--col-gap); }
```

Phones in landscape (height < 480) keep the single-pane rule from the layout spec.

Other layout tokens. Keep existing names. Changes are in bold.

| Token | Value |
|---|---|
| `--measure` | 64ch (unchanged) |
| `--col-sheet` | 720px (unchanged) |
| `--rail` | **3 columns** (256 px at wide). The token stays only for the phone and tablet side sheet: 360px |
| `--col-chart` / `--col-chart-phone` | 560px / 343px (unchanged) |
| `--target` | 44px (unchanged) |
| `--row-h` | 52px phone, 44px from 640 (unchanged; this keeps all 25 AMC rows on screen at 1024 × 768) |
| `--actionbar-h` | 56px (unchanged) |
| `--topbar-h` | 48px phone; **52px** from 1024 (was 56; APL §4.3) |
| `--sheet-header-h` | **56px** (was 48; CMP-11), so its 44 px button has 6 px of air |
| `--fig-max-h` | `min(60vh, 26rem)` below 1024; **`max(12rem, min(calc(100dvh - 30rem), 20rem))`** from 1024 (LAYOUT-02 option A; 320 px at 800 tall, 288 px at 768) |
| `--fig-max-h-tablet` | **`min(45vh, 20rem)`** for 640–1023 (LAYOUT-06). `--fig-cap` takes it from 640 |
| `--fig-cap` | as now: 100000px on phones, otherwise the cap for the band |

`--col-main` and `--col-aside` are removed. Templates use column spans (§4).

### 2.2 Type

Faces: **IBM Plex Sans** 400/500/600 (add `@fontsource/ibm-plex-sans/latin-500.css`), **Source Serif 4** 400, 400 italic and 600, **IBM Plex Mono** 400 (transfer code only). Never 700: `strong, b { font-weight: 600 }`, and `strong { font-weight: inherit }` inside 600 contexts (TYPO-07). Proportional figures by default. `tabular-nums` only on `.num`, `td`, `th`, sheet rows, the timer, the score, counts and the strip (TYPO-10).

Each role is a size/line-height pair plus a tracking value: `--fs-<role>`, `--lh-<role>`, `--tr-<role>`. Never set one of these without the others. `base.css` also exposes `.t-<role>` classes that set all three plus weight and face. The old `--fs-13 … --fs-37` tokens are deleted. Line heights are multiples of 4, except `prose` desktop (26, decision 2).

| Role | Face · weight | Phone < 640 | Tablet 640–1023 | Desktop 1024–1279 | Wide ≥ 1280 | Tracking | Used for |
|---|---|---|---|---|---|---|---|
| `display` | Serif 4 · 600 | 36/40 | 44/48 | 56/60 | 56/60 | −0.02em | Landing H1 only |
| `score` | Plex Sans · 600, tabular | 56/56 | 64/64 | 72/72 | 72/72 | −0.03em | Exam score |
| `title` (h1) | Plex Sans · 600 | 28/32 | 32/36 | 40/44 | 40/44 | −0.02em | Page titles. **Exception:** `/p` H1 uses `h2` size (APL §4.2: the statement outranks its title) |
| `h2` | Plex Sans · 600 | 21/28 | 22/28 | 24/32 | 24/32 | −0.012em | Section heads, `/p` title |
| `h3` | Plex Sans · 600 | 17/24 | 17/24 | 19/24 | 19/24 | 0 | Sub-heads, card titles, dialog titles |
| `lede` | Plex Sans · 400 | 19/28 | 19/28 | 21/28 | 21/28 | 0 | Landing and page intro line, max 34rem |
| `statement` | Serif 4 · 400 | 18/28 | 18/28 | 19/28 | 20/32 | 0 | Problem, choices, hints, solution. KaTeX 1.1em |
| `prose` | Plex Sans · 400 | 16/24 | 16/24 | 17/26 | 17/26 | 0 | About pages, landing feature text, help paragraphs |
| `body` | Plex Sans · 400 | 16/24 | 16/24 | 16/24 | 16/24 | 0 | UI paragraphs, form text (`body` default) |
| `ui` | Plex Sans · 400 or 500 | 15/20 | 15/20 | 15/20 | 15/20 | 0 | Buttons (500; primary 600), nav (500 when current), sheet letters (500), bank title cell (500) |
| `small` | Plex Sans · 400 | 14/20 | 14/20 | 14/20 | 14/20 | 0 | Bank cells, field hints, meta lines. **Content floor** |
| `caption` | Plex Sans · 400, `--ink-3` | 13/16 | 13/16 | 13/16 | 13/16 | 0 | Attribution, footer legal and the fixture line only |
| `tick` | Plex Sans · 400, tabular | 12/16 | 12/16 | 12/16 | 12/16 | 0 | Chart ticks only |
| `overline` | Plex Sans · 500, uppercase | 12/16 | 12/16 | 12/16 | 12/16 | +0.06em | Group labels: "YOUR ANSWER", "PACING", facet heads |
| `wordmark` | Serif 4 · 600 | 17/24 | 19/24 | 19/24 | 19/24 | −0.01em | Top bar wordmark (§5) |
| `kbd` | Plex Sans · 500 | 12/16 | 12/16 | 12/16 | 12/16 | 0 | Key hints, only under `(pointer: fine)` (TYPO-13) |

Checked ratios:
- display ÷ body is **3.5** on desktop and wide (56/16) and 2.25 on phone.
- title ÷ body is **2.5** on desktop and wide.
- score ÷ body is 4.5.
- Neighbouring heading levels step by at least 1.25×: 19 → 24 → 40 → 56.

Other type rules:
- Links in prose: `text-underline-offset: 0.2em; text-decoration-thickness: 1px; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent)`.
- Nav, breadcrumb and footer links: `--ink-2` with no underline. On hover or focus they turn `--ink` and underline (TYPO-08, COL-11).

### 2.3 Colour

Every ratio below was computed with the WCAG 2.x formula from the hex values in this table (node script, 2026-11-18). Text needs ≥ 4.5; non-text UI needs ≥ 3.

#### 2.3.1 Tokens

| Token | Light | Dark | Role |
|---|---|---|---|
| `--paper` | `#f6f5f2` | `#15161a` | Page tint (level 0). The dark value is unchanged, so `plate.spec.ts`'s body check `rgb(21, 22, 26)` holds |
| `--surface` | `#ffffff` | `#1d1f24` | Cards, choice cards, sheet rows, dialogs, menus (level 1) |
| `--surface-2` | `#efede8` | `#26292f` | Wells, segmented track, secondary button fill, disabled fill, table header |
| `--surface-hover` | `#f2f0eb` | `#24272d` | Hover fill on any control that sits on `--surface` |
| `--plate` | `#fbfaf7` | `#fbfaf7` | Diagram plates. **One value in both themes** (see 2.3.4) |
| `--ink` | `#1b1d22` | `#eceae4` | Headings, statement, body |
| `--ink-2` | `#4a4f59` | `#b9bcc4` | Secondary text, nav |
| `--ink-3` | `#5f6572` | `#9499a3` | Captions, meta, placeholders, disabled text |
| `--rule` | `#858a94` | `#737882` | Control boundaries (inputs, selects, checkboxes, letter-badge ring): the 3:1 line |
| `--line` | `#e3e0d9` | `#2e3138` | Decorative hairlines, card borders, plate border, row bands |
| `--line-strong` | `#cdc9bf` | `#3b3e46` | Table header rule, sticky-bar edge, chip border at rest |
| `--accent` | `#2d46b9` | `#8fa2f5` | Links, the focus ring, active filter chip text, current-nav underline. **Nothing else** |
| `--accent-wash` | `#eceffb` | `#232a4a` | Active filter chip fill |
| `--action` | `#1b1d22` | `#eceae4` | Primary button fill, selected choice badge and ring, chosen sheet bubble |
| `--action-hover` | `#33363d` | `#ffffff` | Primary hover |
| `--action-press` | `#0f1013` | `#d6d4cd` | Primary pressed |
| `--on-action` | `#ffffff` | `#15161a` | Text on `--action` |
| `--correct` | `#0a66a3` | `#56b4e9` | ✓, "Correct" text, correct ring and badge. Only after grading |
| `--correct-wash` | `#e8f2fa` | `#142431` | Correct card, strip cell, banner |
| `--on-correct` | `#ffffff` | `#15161a` | ✓ on a filled correct badge |
| `--wrong` | `#a84e0a` | `#f0a35e` | ✕, "Tried" and "Incorrect" text, wrong ring. Graded misses only |
| `--wrong-wash` | `#fcefe6` | `#2c1f14` | Tried card, strip cell, banner |
| `--warn` | `#8a5a00` | `#e8b44a` | Fixture-key line, "early rating" note. Always with a "!" glyph and words |
| `--warn-wash` | `#fff4d6` | `#2e2410` | Warn notice fill (used only in Settings storage warnings) |
| `--danger` | `#b42318` | `#ff7b6e` | Destructive action text, field errors |
| `--danger-wash` | `#fdecea` | `#3a1512` | Destructive menu item hover, invalid-field halo |
| `--shadow-ink` | `#101218` | `#000000` | Base colour for the shadow tokens (2.6) |

Removed: `--paper-2` (replaced by `--surface-2`), `--rule-soft` (replaced by `--line`), `--accent-wash` for selection (selection is ink now), and the dark-only "outline patches" for low ramp steps (`components.css` around lines 2051–2060 and 2169–2195).

Colour rules:
1. At most one `--action`-filled button per view region (page body, aside, action bar, dialog).
2. Once a control is graded, its state styling **replaces** the selection styling. It is never added on top.
3. `--correct` and `--wrong` never appear before a grade, and never on the exam sheet while the exam is running.
4. `--accent` covers under 5 % of visible text on any page.
5. Every state colour comes with a glyph and a word.

#### 2.3.2 Verified contrast

| Pair | Light | Dark | Need |
|---|---|---|---|
| `--ink` on `--paper` | 15.47 | 15.03 | 4.5 |
| `--ink` on `--surface` | 16.86 | 13.70 | 4.5 |
| `--ink-2` on `--paper` | 7.54 | 9.52 | 4.5 |
| `--ink-2` on `--surface` | 8.22 | 8.68 | 4.5 |
| `--ink-2` on `--surface-2` | 7.03 | 7.67 | 4.5 |
| `--ink-3` on `--paper` | 5.36 | 6.32 | 4.5 |
| `--ink-3` on `--surface` | 5.85 | 5.77 | 4.5 |
| `--ink-3` on `--surface-2` (disabled text) | 5.00 | 5.10 | 4.5 |
| `--ink-3` on `--correct-wash` | 5.16 | 5.54 | 4.5 |
| `--ink-3` on `--wrong-wash` | 5.19 | 5.59 | 4.5 |
| `--ink` on `--correct-wash` / `--wrong-wash` | 14.86 / 14.96 | 13.16 / 13.29 | 4.5 |
| `--ink` on `--accent-wash` / `--warn-wash` | 14.70 / 15.39 | 11.63 / 12.69 | 4.5 |
| `--rule` on `--paper` | 3.18 | 4.08 | 3 |
| `--rule` on `--surface` | 3.47 | 3.72 | 3 |
| `--rule` on `--plate` | 3.32 | 4.25 | 3 |
| `--accent` on `--paper` | 7.17 | 7.45 | 4.5 |
| `--accent` on `--surface` | 7.81 | 6.79 | 4.5 |
| `--accent` on `--accent-wash` | 6.81 | 5.76 | 4.5 |
| `--on-action` on `--action` | 16.86 | 15.03 | 4.5 |
| `--on-action` on `--action-hover` | 12.10 | 18.08 | 4.5 |
| `--on-action` on `--action-press` | 19.02 | 12.19 | 4.5 |
| `--action` (selected ring) on `--surface` | 16.86 | 13.70 | 3 |
| `--correct` on `--paper` | 5.60 | 7.83 | 4.5 |
| `--correct` on `--surface` | 6.10 | 7.15 | 4.5 |
| `--correct` on `--correct-wash` | 5.38 | 6.86 | 4.5 |
| `--on-correct` on `--correct` | 6.10 | 7.83 | 4.5 |
| `--wrong` on `--paper` | 5.12 | 8.70 | 4.5 |
| `--wrong` on `--surface` | 5.59 | 7.93 | 4.5 |
| `--wrong` on `--wrong-wash` | 4.96 | 7.70 | 4.5 |
| `--warn` on `--paper` | 5.44 | 9.52 | 4.5 |
| `--warn` on `--warn-wash` | 5.41 | 8.04 | 4.5 |
| `--danger` on `--paper` | 6.03 | 7.15 | 4.5 |
| `--danger` on `--surface` | 6.57 | 6.52 | 4.5 |
| `--danger` on `--danger-wash` | 5.75 | 6.41 | 4.5 |
| `--surface` vs `--paper` (area step) | 1.09 | 1.10 | none (decorative) |
| `--surface-2` vs `--paper` | 1.07 | 1.24 | none |
| `--line` vs `--paper` | 1.21 | 1.39 | none (decorative) |
| `--plate` vs `--paper` | 1.04 | 17.32 | none (C20 requires light) |

The only pair under 3:1 that an implementer could misuse: `--rule` on `--surface-2` is **2.96** in light. Never put an input or checkbox on `--surface-2`.

#### 2.3.3 Correct vs selected vs wrong under colour-vision deficiency

Simulated with the Machado 2009 full-severity matrices in linear RGB. ΔE is CIE76 in Lab. "Lum" is the WCAG luminance ratio between the two simulated colours. Marks: **selected** = filled ink badge with the letter and a 2 px ink ring. **Correct** = filled blue badge with ✓, a 2 px blue ring, the blue wash and the words "Correct answer". **Tried/wrong** = a *hollow* badge with ✕ in orange, a 1.5 px solid orange ring, the orange wash, dimmed text and the word "Tried".

| Theme | Stroke/badge pair | ΔE normal | ΔE deutan | ΔE protan | Lum (deutan) | Deutan sims |
|---|---|---|---|---|---|---|
| Light | selected `#1b1d22` vs correct `#0a66a3` | 47 | 49 | 47 | 2.56 | `#1b1d22` / `#325ca2` |
| Light | selected `#1b1d22` vs wrong `#a84e0a` | 72 | 67 | 57 | 3.38 | `#1b1d22` / `#7e7005` |
| Light | correct `#0a66a3` vs wrong `#a84e0a` | 97 | 96 | 83 | 1.32 | `#325ca2` / `#7e7005` |
| Dark | selected `#eceae4` vs correct `#56b4e9` | 46 | 48 | 40 | 2.05 | `#eceae4` / `#87a4e8` |
| Dark | selected `#eceae4` vs wrong `#f0a35e` | 53 | 49 | 47 | 1.61 | `#eceae4` / `#cdbb5f` |
| Dark | correct `#56b4e9` vs wrong `#f0a35e` | 88 | 87 | 75 | 1.28 | `#87a4e8` / `#cdbb5f` |

Correct and wrong stay blue against yellow-brown under both deficiencies (ΔE ≥ 75). Selected is a neutral that never takes a hue. The washes differ only slightly (ΔE 7–22), which is intended: the wash is a secondary cue. The ring, the filled-or-hollow badge, the glyph and the word carry the state.

Known close pair: in dark, `--accent` `#8fa2f5` against `--correct` `#56b4e9` drops to ΔE 7 under deuteranopia. That's acceptable because the accent no longer marks any answer state. It only draws the focus ring, which is a 2 px outline offset 2 px outside the card, never a fill. Don't use `--accent` inside a graded card.

#### 2.3.4 Diagram plate (C20)

- **`--plate: #fbfaf7` in both themes, unchanged.** The plate can't be softer in dark only: `runC20Figure` (`packages/render/src/checks/diagrams.ts`) requires the figure's pixels to match between light and dark within 6 per channel, and published SVGs are transparent, so any dark-only tone fails it. A softer tone in *both* themes would vanish against the new light paper (`#f6f5f2`). So `PLATE_RGB`, `plate.spec.ts`'s colour expectations and the contrast test's plate assertion stay as they are. COL-04's glare complaint is handled by shape instead:
  - **Radius 6 px**, the maximum C20 allows. `runC20` samples 3 px inside each corner. With a 1 px border, the padding-box corner radius is r − 1, and the sample point sits (r − 3)·√2 from the corner centre. That is inside the padding box only while r ≤ 6.6, so r = 6.
  - Border: 1 px `--line` (decorative). Chrome stays **8 px padding + 1 px border = 18 px** (`PLATE_CHROME_PX`).
  - Phone: the plate always keeps the 16 px gutter and never runs full-bleed.
- Light mode: the `#fbfaf7` plate on `#f6f5f2` paper reads as a slightly raised sheet, so it is no longer "only a frame" (COL-04).
- The diagram pipeline's shade `#c8c8c8` → `#d8d4cb` (COL-04) is **out of scope** here: it belongs to the content worker's files and changes C15 hashes.

#### 2.3.5 Difficulty ramp (same meaning in both themes)

Yellow means easy and deep blue means hard in both themes. The dark reversal is removed (COL-03). Label colours are per step: add `--ramp-ink-0 … --ramp-ink-7` and delete `--ramp-ink-dark` and `--ramp-ink-light`.

| Step | Light fill | vs paper | Label (ratio) | Dark fill | vs paper | Label (ratio) |
|---|---|---|---|---|---|---|
| 0 | `#fee838` | 1.15 | ink 13.50 | `#fee838` | 14.48 | ink `#1b1d22` 13.50 |
| 1 | `#dec958` | 1.53 | ink 10.12 | `#dec958` | 10.85 | ink 10.12 |
| 2 | `#bcae6c` | 2.05 | ink 7.55 | `#bcae6c` | 8.10 | ink 7.55 |
| 3 | `#9b9476` | 2.80 | ink 5.53 | `#9b9476` | 5.93 | ink 5.53 |
| 4 | `#61656f` | 5.35 | white 5.83 | `#878a96` | 5.26 | ink 4.90 |
| 5 | `#434e6c` | 7.57 | white 8.25 | `#7c8cbb` | 5.45 | ink 5.08 |
| 6 | `#1a386f` | 10.47 | white 11.42 | `#5a6ec4` | 3.84 | white 4.71 |
| 7 | `#00224e` | 14.39 | white 15.69 | `#4560cc` | 3.27 | white 5.53 |

- Light steps 0–3 are under 3:1 against paper, so they keep a 1 px `--rule` outline (as today). In dark, every step is ≥ 3:1, so dark bars get no outline.
- "Rough" and "early" ratings are drawn as a 35 % tint of the step colour with a 1.5 px solid stroke in the step colour. Delete the hatching. A rough badge also keeps its dotted glyph and words, so state isn't carried by colour alone.
- The ramp is used for data only (chart bars, difficulty badges), never for brand or chrome (BRAND-08).

### 2.4 Spacing

The existing names are kept (values are unchanged), and `--sp-10` is added. Role tokens go on top. Margin, padding and gap in component CSS use only these, `0` or `auto` (LAYOUT-03).

| Token | px | Role |
|---|---|---|
| `--sp-1` | 4 | Icon to label |
| `--sp-2` | 8 | Inline items, choice gap, tile gap |
| `--sp-3` | 12 | Label to control, paragraph gap in UI, heading to its content |
| `--sp-4` | 16 | Items in a group, card padding (phone) |
| `--sp-5` | 24 | Group gap, card padding (≥ 640) |
| `--sp-6` | 32 | Page-top block to content |
| `--sp-7` | 48 | Section gap below 1024 |
| `--sp-8` | 64 | Section gap from 1024 |
| `--sp-9` | 96 | Landing section gap from 1024; landing hero top |
| `--sp-10` | 128 | Space above the footer on the landing page from 1280 |
| `--space-section` | 48 → 64 from 1024 | `section + section`, `h2` margin-top |
| `--space-landing` | 64 → 96 from 1024 | Landing bands |
| `--space-page-top` | 32 → 48 from 1024 | `main` padding-top |

Rules:
- A heading's margin-top is `--space-section` and its margin-bottom is `--sp-3`. That is 48:12 or 64:12, a ratio of 4–5.3, so a heading sits closer to what follows it than to what precedes it.
- Paragraph gap is `--sp-3` (12) in UI and 0.75 em in prose (13 px at 17).
- Remove the off-scale literals that LAYOUT-03 lists (19, 10, 7.5, 6, 3.75, 3.25 px).
- Block heights (rows, tiles, bars) are multiples of 4.

### 2.5 Radii

| Token | px | Used for |
|---|---|---|
| `--radius-xs` | 4 | kbd, checkbox (2 px inner), progress-bar ends |
| `--radius-sm` | 8 | Inputs, selects, strip cells, menu items, figure tiles' inner plate wrapper |
| `--radius-plate` | 6 | Diagram plates only (C20 limit, 2.3.4) |
| `--radius-md` | 12 | Choice cards, result banner, notices, bank row hover, segmented-control track |
| `--radius-lg` | 16 | Cards (exam cards, feature cards, specimen, settings groups, score block), dialogs, the phone filter sheet's top corners |
| `--radius-pill` | 999px | Every `.btn`, filter chips, tag chips, the sheet bubble track, the proportion bar |

Nested radii follow outer = inner + padding. The 32 px letter badge is a circle, so nothing nests inside a choice card. Delete `--radius-input` and `--radius-tile` (CMP-07, BRAND-07).

### 2.6 Shadows (3 levels + 2 edges)

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--shadow-1` | `0 1px 2px rgb(16 18 24 / .06), 0 1px 1px rgb(16 18 24 / .04)` | `0 1px 2px rgb(0 0 0 / .40)` | Resting choice cards, exam cards, the specimen |
| `--shadow-2` | `0 4px 12px rgb(16 18 24 / .08), 0 1px 2px rgb(16 18 24 / .06)` | `0 4px 12px rgb(0 0 0 / .50)` | Hovered cards, menus, popovers |
| `--shadow-3` | `0 20px 50px rgb(16 18 24 / .18), 0 2px 6px rgb(16 18 24 / .08)` | `0 20px 50px rgb(0 0 0 / .60)` | Dialogs, the filter sheet, the zoom view |
| `--edge-top` | `0 1px 0 var(--line)` | same | Top bar bottom edge (shown only once the page has scrolled, via `animation-timeline: scroll()` where supported; otherwise always) |
| `--edge-bottom-bar` | `0 -1px 0 var(--line-strong), 0 -8px 24px rgb(16 18 24 / .04)` | `0 -1px 0 var(--line-strong), 0 -8px 24px rgb(0 0 0 / .30)` | Phone action bar, sheet header |

In dark mode, cards also keep a 1 px `--line` border, because a shadow alone doesn't separate them from the page.

### 2.7 Motion

| Token | Value | Used for |
|---|---|---|
| `--dur-1` | 120ms | Colour, border and shadow changes (hover, select) and press |
| `--dur-2` | 200ms | Enter/exit: result banner, dialog, menus |
| `--dur-3` | 240ms | Phone filter sheet slide-up |
| `--ease` | `cubic-bezier(.2, .8, .2, 1)` | Everything |
| `--press-scale` | 0.98 | `:active` on `.btn`, `.choice`, bubbles |

Do this with stylesheet transitions and keyframes only, using `@starting-style` for dialog entry. Nothing is injected at runtime.

Under `@media (prefers-reduced-motion: reduce)`: all `--dur-*` become `0ms` and `--press-scale` becomes `1`, and the spinner becomes a static "…" label. Translucent bars become solid `--paper` under `(prefers-reduced-transparency: reduce), (prefers-contrast: more)`, and `--line` takes `--rule` under `prefers-contrast: more` (APL §1.10). Extend the forced-colours blocks: selected = `Highlight` fill, correct/wrong rings = `CanvasText` 3 px solid/dashed, glyphs unchanged.

### 2.8 Focus

Every focusable element gets `outline: 2px solid var(--accent); outline-offset: 2px`. Choice cards and sheet bubbles use a ring instead, so nothing shifts: `box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent)`, and they keep `outline: 2px solid transparent` for forced colours. The ring sits outside the card, at ≥ 3:1 against the paper (7.17 / 7.45). Keep the `html[data-kbd]` fallback as it is.

---

## 3. Components

Each entry lists anatomy, sizes, states and light/dark notes. "Hover" means `@media (hover: hover)` only. Every state change animates over `--dur-1` unless it says otherwise.

### 3.1 Buttons (`.btn`)

**Anatomy:** a label, with an optional 16 px leading icon (gap `--sp-2`) and an optional trailing spinner. Pill radius. Height 44 px everywhere, padding `0 20px`, `ui` type. Stacked phone buttons are `width: 100%` (CMP-13).

| Tier | Class | Rest | Hover | Press | Disabled / `aria-disabled` | Busy (`aria-busy="true"`) |
|---|---|---|---|---|---|---|
| Primary | `.btn-primary` | `--action` fill, `--on-action` 600 | `--action-hover` | `--action-press` + `scale(--press-scale)` | `--surface-2` fill, `--ink-3` text, no opacity change, `cursor: not-allowed` | Fill kept, width locked (`min-width` set from the idle label in CSS via `ch`), label "Checking…" plus a 14 px border spinner (`animation: spin 700ms linear infinite`) |
| Secondary | `.btn` (default) | `--surface-2` fill, `--ink` 500, no border | `--surface-hover` + 1 px `--line-strong` inset ring | press scale | `--ink-3` on `--surface-2` | as primary |
| Tertiary | `.btn-tertiary` (replaces `.link-btn`) | transparent, `--accent` 500, no underline | underline | press scale | `--ink-3` | n/a |
| Danger | `.btn-danger` | `--surface-2` fill, `--danger` 500 | `--danger-wash` fill | press scale | as secondary | n/a |

- Submit with nothing selected is `aria-disabled="true"` in the disabled look. It stays focusable and keeps the prompt behaviour (CMP-04). It switches to primary the moment a choice is made.
- Danger is never the primary (APL §2.3).
- `.btn-row` gap is `--sp-3`.
- Dark: the primary is a near-white pill with dark text. That is the Linear/Vercel/Brilliant pattern and replaces the pastel indigo (COL-05, CMP-12).

### 3.2 Choice card (`/p`, text choices)

**Anatomy:** `label.choice` holding the radio (visually hidden; the whole card is the target), `.choice-letter` (a 32 px circle), `.choice-body` (statement face) and `.choice-mark` (the state word, right-aligned, `small` 500).

**Sizes:** min-height 56 px, padding `12px 16px`, gap `--sp-3`, radius `--radius-md`. List gap `--sp-2`. Choice text uses the `statement` role. Fractions render text-style, which is the content worker's call (TYPO-12), so it is out of scope here.

| State | Card | Letter badge | Mark | Text |
|---|---|---|---|---|
| Rest | `--surface`, 1 px `--line` border, `--shadow-1` | Hollow: 1.5 px `--rule` ring, `--ink-2` letter, 500 | none | `--ink` |
| Hover | border `--line-strong`, `--shadow-2` | ring `--ink-3` | none | `--ink` |
| Focus-visible | rest + accent ring (2.8) | n/a | none | n/a |
| Press | `scale(--press-scale)` | n/a | none | n/a |
| **Selected** (before grading) | 2 px `--action` ring drawn as an inset `box-shadow` (no layout shift), fill stays `--surface` | **Filled `--action`**, `--on-action` letter, 600 | none | `--ink` |
| Pending (grading) | selected look, `cursor: progress` | selected | none | n/a |
| **Tried / wrong** (miss, retry open) | `--wrong-wash` fill, 1.5 px solid `--wrong` ring, no shadow, `cursor: not-allowed` while locked | Hollow, 1.5 px `--wrong` ring, **✕** in `--wrong` replacing the letter (the letter stays in the accessible name) | "Tried" in `--wrong` | `--ink-2` (spent) |
| **Correct** (solved or revealed) | `--correct-wash` fill, 2 px `--correct` ring | **Filled `--correct`**, ✓ in `--on-correct` | "Correct answer" in `--correct` | `--ink` |
| Your wrong pick after reveal | as tried | as tried | "Your answer" in `--wrong` | `--ink-2` |
| Other choices once resolved | rest look, no hover, `cursor: default` | rest | none | `--ink` (never faded below 4.5) |

- The selection styling never survives a grade (rule 2.3.1-2). Delete the dashed border (CMP-03).
- Without colour, the states are told apart by the badge (hollow letter, filled letter, hollow ✕, filled ✓) and by the mark word.
- Dark: the same tokens apply. The selected badge is a near-white disc with a dark letter.

### 3.3 Figure-choice tile (`.choices-figures`)

The same states as 3.2, drawn on a tile. The plate sits inside (`DiagramPlate part="image"`), and the letter badge is overlaid at the top-left at 28 px. The mark overlays the bottom-right as a 24 px glyph disc, so no tile grows (VB-10 kept). Grid: 2 across on phones, 3 + 2 from 1024 (unchanged).

**C19 guard:** at phone widths, keep the tile's horizontal padding plus border exactly as it is today. Only fill, radius, shadow and ring change, so the plate is still 158 px (image 140 px) at the 343 px column. Rings are inset `box-shadow`s, never borders that change width. `e2e/plate.spec.ts` must pass unchanged.

### 3.4 AIME answer field (`.int-answer input`)

- 48 px tall, `width: calc(5ch + 32px)`.
- Plex Mono 24/32 at 400 (`--font-mono`; the 500 weight is not loaded), `tabular-nums`, `letter-spacing: .08em`, centred.
- `--radius-sm`, 1 px `--rule` border, `--surface` fill.
- Hint "A whole number from 0 to 999" sits below in `small` `--ink-3` (TYPO-03: no longer a second bold label).

| State | Look |
|---|---|
| Focus | border `--accent` plus `box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent)`, outline none (forced colours keeps a 2 px outline) |
| Invalid (`aria-invalid="true"`) | border `--danger`, 3 px `--danger-wash` halo, message directly under the field: "✕ Enter a whole number from 0 to 999" in `--danger` `small` |
| Graded correct / wrong | border 2 px `--correct` / `--wrong`, with the result banner (3.5) |
| Disabled | `--surface-2` fill, `--ink-3` digits |

### 3.5 Result banner (`.result-line`, restyled)

**Anatomy:** a 20 px glyph, a lead word in `ui` 600, and the rest of the sentence in `ui` 400, all in the state ink. Radius `--radius-md`, padding `12px 16px`.

| State | Fill | Ink | Copy |
|---|---|---|---|
| Correct | `--correct-wash` | `--correct` (glyph, lead word), `--ink` (rest) | "✓ Correct. The answer is (B)." |
| Miss, one try left | `--wrong-wash` | `--wrong` / `--ink` | "✕ Not (C). One try left." |
| Second miss | `--wrong-wash` | `--wrong` / `--ink` | "✕ Not (C). The answer is (B)." |
| Shown without trying | `--surface-2` | `--ink` | "Answer: **(B)**" (EXM §3.2, Brilliant's plain reveal) |

- Placement on desktop: the first block below the choices in the aside.
- Placement on phone: the action bar's status slot (the one-row rule holds; the long sentence goes below the bar as today).
- Enter: opacity 0 → 1 and `translateY(4px)` → 0 over `--dur-2`.
- The live region is unchanged.

### 3.6 Phone action bar (`.answer-bar`)

- 56 px plus the safe-area inset, sticky (unchanged).
- Background `color-mix(in srgb, var(--paper) 85%, transparent)` with `backdrop-filter: saturate(1.8) blur(16px)`; solid `--paper` under the reduced-transparency media query. Edge: `--edge-bottom-bar`.
- Status text on the left (`ui`, `--ink-2`; "Pick A–E" as plain text, not a link). The one primary button sits on the right.
- "Choose an answer ↓" becomes a tertiary button ("Choose ↓") in the status slot.

States are as in the layout spec, restyled to 3.1/3.5.

### 3.7 Exam sheet row and bubble track (`AnswerSheet`)

**Anatomy:** the number (32 px column, right-aligned, `ui` 500, tabular, `--ink-2`), then the **track**: one `--surface-2` pill holding five 36 px circles, borderless, letter `ui` 500 `--ink-2`, 4 px between them, 2 px padding. Then the blank control: a 36 px tertiary "–" outside the track.

**Sizes:**
- Row height `--row-h`: 52 px on phones, 44 px from 640. The functional rule from the layout spec is kept, so all 25 rows fit at 1024 × 768.
- Hit areas are 44 × 44, padded from the 36 px circles.
- Rows have no dividers. A 1 px `--line` rule follows every fifth row (EXM §4.6, paper banding).
- The sheet is a `--surface` card (`--radius-lg`, padding `--sp-4`) on `--paper`.

| State | Bubble |
|---|---|
| Rest | transparent on the track, `--ink-2` letter |
| Hover | `--surface-hover` fill |
| Focus-visible | accent ring (2.8) |
| Chosen | `--action` fill, `--on-action` letter 600, enter `scale(.9 → 1)` over `--dur-1` |
| Blank chosen (default) | **nothing filled**. The "–" control is `--ink-3`; when a letter is chosen it is `--ink-2` and acts as "clear" (CMP-06, VB-17 intent) |
| Last touched row | 3 px `--action` bar on the row's left edge (kept) |
| Disabled (idle preview, graded) | `--ink-3` letters, no hover |

- Graded: rows don't show correct or wrong colour on the sheet. Results live in the results block (3.9).
- Two columns from a 700 px container, unchanged. The row width is 32 + 8 + 196 + 8 + 44 = 288 px, so two columns plus a 32 px gap fit in 700.
- `scroll-margin-top: calc(var(--topbar-h) + var(--sheet-header-h) + 8px)` on `.sheet-row`.
- Dark: chosen bubbles are near-white discs with dark letters on the `#26292f` track. That fixes the pastel glare (COL-10).

### 3.8 Sheet header (running exam)

- 56 px, sticky, with the same material as 3.6 but `--edge-top` below it.
- Timer in `ui` 600, tabular, `--ink`. The last 5 minutes stay `--ink`, with one announcement in the live region (no red, no pulsing; EXM §4.5).
- "5/25 done" in `small` `--ink-2`.
- Submit sheet is the primary button. The overflow "…" is a 44 px circular secondary icon button.
- The overflow menu is a `--surface` card with `--radius-sm`, `--shadow-2`, 1 px `--line`, 44 px items with a `--surface-hover` hover, and the danger item separated by a `--line` rule (CMP-14).

### 3.9 Results block (exam graded; `ResultsView`)

**Score block:** a `--surface` card with `--radius-lg`, padding `--sp-5`, spanning the full grid.
- Score numeral in `score` type, with "out of 150" (AIME: "out of 15") in `lede` `--ink-2` on the same baseline.
- Below it, the summary in `body`: "Answered 5 · 1 correct · 4 wrong · 20 blank".
- Then a proportion bar: 8 px, pill, three segments `--correct` | `--wrong` | `--surface-2`, each at least 2 px when non-zero, with `aria-hidden` (the text above says it). This replaces the coloured number (COL-07).
- Primary action "Rework my misses" and secondary "Take this exam again".

**Strip:** a 5 × 5 grid (AIME 5 × 3) of square cells, `aspect-ratio: 1`, at least 44 px, `--radius-sm`. The number is centred in `ui` 600, tabular, with a 12 px glyph badge at the top-right.

| Cell state | Look |
|---|---|
| Correct | `--correct-wash` fill, `--correct` number and ✓ |
| Wrong | `--wrong-wash` fill, `--wrong` number and ✕, 1.5 px `--wrong` ring |
| Blank | transparent, 1 px dashed `--line-strong`, `--ink-3` number, "–" |
| Hover/focus | `--shadow-2` / accent ring |

On desktop the score sits in cols 1–6 and the strip in cols 7–12 of the same card. On phone the strip goes below the score (LAYOUT-04).

**Rows:** misses and corrects are full rows (52 / 44 px, 1 px `--line` dividers, topics on line 2). Blank rows collapse into one line: "Blank (20): #4, #6–7, #9–25", followed by a tertiary "Show all 25 rows" button (`aria-expanded`). The collapsed rows stay in the DOM with `hidden`. When a strip link targets a hidden row, the list expands first, and the island handles that click. The added JS must stay within the budget.

### 3.10 Dialog (`dialog`, reveal confirm, exam confirm, zoom)

- Box: `--surface`, `border: 0` (dark: 1 px `--line`), `--radius-lg`, padding `--sp-5`, `--shadow-3`, `max-width: min(420px, calc(100vw - 32px))`.
- Title in `h3` with `margin-top: 0`. Body in `body` `--ink-2`.
- Buttons are right-aligned on ≥ 640 and stacked full-width on phones. The confirming action is the primary, unless it is destructive, in which case it uses `.btn-danger` and Cancel is the secondary.
- Backdrop: `rgb(15 17 22 / .45)` with `backdrop-filter: blur(4px)`.
- Enter: opacity plus `translateY(8px)` over `--dur-2` via `@starting-style`.
- The in-panel reveal confirmation (`.notice` today) becomes the same card treatment inline: `--surface-2` card, `--radius-md`, with "Show the answer" as the primary (CMP-08).
- The zoom view keeps its pan region. Only its chrome takes these tokens.

### 3.11 Inputs, selects, checkboxes, radios

- Text inputs and selects: 44 px, `--radius-sm`, 1 px `--rule`, `--surface` fill. Focus and invalid as 3.4. Placeholder `--ink-3`.
- Checkbox and radio (bank, settings): `appearance: none`, 20 px, 1.5 px `--rule` border.
  - Checkbox radius `--radius-xs`. When checked: `--action` fill with a tick drawn by a rotated two-sided border on `::after` in `--on-action`. **No image or data URI** (CSP `img-src`).
  - Radio: circle. When checked: a 2 px `--action` ring around an 8 px `--action` dot.
  - The 44 px hit area comes from the label.
  - Disabled: `--surface-2` with an `--ink-3` border.
- Fieldset legends use `overline` with `margin-bottom: --sp-2`. Remove the doubled rules (CMP-09).

### 3.12 Chips (`.chip`, active filters; `.tags`)

- Active filter chip: 32 px, pill, `--accent-wash` fill, `--accent` text in `small` 500. Padding `0 6px 0 12px`. A 20 px circular × that darkens to `color-mix(--accent 15%)` on hover. The 44 px hit area comes from `::before` (inset −6 px 0).
- The label keeps its type ("Year 2019").
- Tag chip (topics, read-only): 28 px, pill, `--surface-2` fill, `--ink-2` `small`, not interactive.

### 3.13 Cards (`.card`)

- `--surface`, `--radius-lg`, padding `--sp-4` on phone and `--sp-5` from 640. 1 px `--line` border in dark only. `--shadow-1` when the whole card is a link, otherwise none.
- Link cards: on hover, `--shadow-2` and the title underlines; on press, `scale(--press-scale)`; on focus, the accent outline. Title `h3`, body `body` `--ink-2`.

### 3.14 Top bar, nav, footer, fixture line (WP-B; see §5 for the mark)

- **Top bar:** `--topbar-h`, sticky, with the same translucent material as 3.6 and `--edge-top`. It contains `.container` holding the mark (20 px) + wordmark (gap `--sp-2`), then the nav at the right.
  - Nav links: `ui` 500 in `--ink-2`, 44 px tall, padding `0 var(--sp-3)`.
  - The current link is `--ink` with a 2 px `--accent` underline 6 px below the baseline.
  - Phone: the same three links. The wordmark hit area stays ≥ 44 px (round-a.spec WA-09).
- **Fixture line** (decision 6): one line directly under the top bar, inside `.container`, so it shares the left edge. It replaces the bordered notice above the H1.
  - `caption` type with an `--ink-2` text colour, preceded by a 16 px "!" disc in `--warn` (`--warn` ring, `--warn` glyph).
  - Text: "Practice answer key: still being checked." (400; round B, RB-BRAND-01) followed by a tertiary "Details" disclosure that opens one sentence below.
  - Height 32 px, padding-block `--sp-1`, 1 px `--line` bottom rule. No fill.
  - Keep `data-testid="fixture-banner"` and the exact sentence. It must stay visible on every page with a placeholder-keyed exam: the exams index and the exam page.
- **Footer:** `.container` on the same grid. It starts after `--space-section`, or `--sp-10` on the landing page from 1280.
  - Row 1: mark + wordmark (17 px), then the promise in `small` `--ink-2`: "Free AMC and AIME practice. No account; your answers stay on this device."
  - Row 2: links (`small`, `--ink-2`, no underline at rest): How difficulty works · Where to get the problems · Settings.
  - Row 3: the disclaimer in `caption` `--ink-3`.
  - Padding `--sp-6` 0 `--sp-7`. 1 px `--line` top rule. From 1024, rows 1 and 2 sit side by side (cols 1–6 and 7–12).

### 3.15 Bank row, rail and toolbar (`BankFilter`)

- **Toolbar row** at the top of the list column: "45 problems" (`ui` 500), then Sort (select, right). Its baseline is shared with the rail's first `overline` heading (LAYOUT-07).
- **Rail:** facets are separated by `--sp-5` with **no** rules. Facet heads in `overline` `--ink-3`. Options with a zero count are **not rendered** (decision 6), except an option that is currently checked, which stays so it can be unchecked.
- **Rows:**
  - Phone: 72 px, two lines, unchanged layout.
  - From 640: 56 / 52 px, 1 px `--line` dividers, no zebra. Hover `--surface-hover`, with the whole row as the link.
  - Title cell in `ui` 500 `--ink`. Other cells in `small` `--ink-2`. The difficulty badge uses ramp fills with `--ramp-ink-n` labels and `--radius-xs`.
  - The "Where" column is dropped. Rows that are "Shown here" originals get a `small` tag chip.
  - "about AMC 10 #1" becomes "≈ #1" in the bank.
- Header row: `overline` `--ink-3`, with a 1 px `--line-strong` rule below.
- **Phone filter sheet:** a `--surface` full-screen sheet with `--radius-lg` top corners, a 36 × 4 px `--line-strong` grab bar, and a slide-up over `--dur-3`. Head and foot are as in the layout spec (Clear all secondary, "Show n problems" primary).

### 3.16 Statement block, plate, figure links, breadcrumb, attribution

- The statement sits on `--paper` with no card. The question (the statement's last paragraph) gets its own block with `.statement > p:last-child { margin-top: var(--sp-5) }`. This is CSS only: CONTRACTS round-A rule 2 forbids string-editing `statement_html`, and the render pipeline isn't touched.
- Plate: 2.3.4. Under it, *Enlarge* and *Description* are tertiary buttons in `small` on one row (unchanged structure).
- Breadcrumb:
  - From 640: `small` `--ink-2` with "/" separators in `--ink-3`.
  - Below 640: only the parent item shows, as "‹ Original problems". The other items get `display: none`, but the list stays in the DOM, so the DOM order is unchanged (LAYOUT-09).
- Attribution line: moves **after** the statement and figure, before "About this problem", at every width. It uses `caption` type. It has the same DOM position at every width.
- "About this problem": a two-column `dl` (label 8rem `small` 500 `--ink-2`, value `body`). The difficulty value goes on one line: "D ≈ 1.5 · Rough guess · ≈ AMC 10 #6" (LAYOUT-10).
- Prev/Next: two link cards (3.13) side by side, each ≥ 72 px. "Previous" on the left with "‹" and "Next" on the right with "›", each with the problem title in `ui` 500.

### 3.17 Notices, save notice, storage status, kbd

- **Info notice:** `--surface-2`, `--radius-md`, padding `--sp-3 --sp-4`, `small` `--ink`. No left rule.
- **Warn notice** (settings storage only): `--warn-wash` with a `--warn` "!" glyph.
- **SaveNotice / other-tab notice:** the info notice style, entering over `--dur-2`.
- **kbd:** `kbd` type on `--surface-2`, 1 px `--line-strong`, `--radius-xs`, `box-shadow: 0 1px 0 var(--line-strong)`. Shown under `(pointer: fine)` only.

### 3.18 Charts (difficulty curve, pacing chart)

- **Curve:**
  - Bars use ramp fills (2.3.5): a 1 px `--rule` outline in light for steps 0–3 and none in dark; rough bars as tint plus stroke.
  - Axis and grid lines in `--line`. Ticks in `tick` `--ink-3`.
  - **Contest rows with zero items are not rendered.** This replaces the "no problems yet" line; the layout spec §5 amendment is listed in §7.4.
  - The "This problem" marker is a 2 px `--action` line with a label.
- **Pacing chart:**
  - The student's line is 2 px `--action`. Target pace is 1 px dashed `--ink-3`.
  - Misses are drawn as hollow `--wrong` markers and corrects as filled `--correct` markers.
  - Leave at least 8 px between the ticks and the axis title (TYPO-04).

---

## 4. Page templates

Grid spans refer to 2.1. "P/T/D/W" are the device classes: 390, 768, 1024–1279 and ≥ 1280 (the 1280 and 1440 references).

**Every page has the same top block:** the top bar, then the fixture line if there is one, then `main` padding-top `--space-page-top`, then the breadcrumb or back link (`--sp-2`), the H1 (`--sp-2`), the meta line, then `--sp-6`, then the content. Any aside starts at "content", never at the breadcrumb (LAYOUT §3.5).

### 4.1 Landing `/` (WP-B)

Bands, top to bottom, separated by `--space-landing`:

1. **Hero.**
   - D/W: text in cols 1–6 and the specimen in cols 7–12, top-aligned. The hero gets padding-top `--sp-9`.
   - P/T: stacked as text then specimen, with padding-top `--sp-6` (P) or `--sp-8` (T).
   - **Text:**
     - Overline "AMC & AIME PRACTICE" in `--ink-3` (from `SITE_DESCRIPTOR`, uppercase via CSS).
     - H1 in `display`, max-width 14ch: "Past AMC and AIME exams, graded and timed."
     - Lede (`lede`, `--ink-2`, max 34rem): "Work from your own copy, on paper or a PDF. {SITE_NAME} scores it, times it and shows what to rework. No account; your answers stay on this device."
     - Then `.btn-row` (gap `--sp-3`, margin-top `--sp-5`): primary "Start a past exam" → `/exams`, secondary "Try a problem" → `/p/o-0001`.
   - **Specimen** (`Specimen.astro`):
     - A `--surface` card with `--radius-lg`, `--shadow-2`, padding `--sp-5` (`--sp-4` on P), with a 1 px `--line` border in dark.
     - Inside: overline "ORIGINAL PROBLEM 1" in `--ink-3`, the o-0001 statement via `ProblemStatement` (statement role at the *phone* size 18/28 at every width, so the card reads as a booklet page), its figure via `DiagramPlate part="image"` capped at 240 px tall, then the five choices as **static** `.choice` markup with `.is-static`.
     - One choice carries `.is-selected`: choice **(A)**. WP-B must confirm against `fixtures/content/keys` / `SOLUTIONS` that (A) is **not** the key answer. If it is, use (E). Never show any graded state.
     - The card wrapper is `inert` and `aria-hidden="true"`. Directly after it comes a visible tertiary link "Try this problem ›" → `/p/o-0001`.
     - P: the specimen shows the statement, the plate (max 200 px tall) and choices A–C, then a fade to `--surface` over the last 48 px (a static CSS gradient on `::after`), then the link.
     - Optional background: a 1 px `--line` dot grid on a 24 px pitch behind the specimen, D/W only, as a CSS `radial-gradient`. It is hidden under `prefers-contrast: more` and print.
2. **Three features.** `.grid` with cols 1–4, 5–8 and 9–12 (D/W). T: 8 columns as 1–4, 5–8, then the third card spans 1–8. P: stacked with gap `--sp-5`. Each is a `.card` (no link) with an `h3` title and one `prose` sentence. Exact copy:
   - "Official scoring" / "Every exam gets its real score and a list of what to rework. Timed exams add a pacing chart."
   - "Rework before you peek" / "Misses come back. Try them again before you see the answer, then read the solution."
   - "Nothing to sign up for" / "Your answers stay on this device." Then `<StorageStatus variant="compact">` inside this card.

   `InstallPrompt` sits below the grid, left-aligned, as a secondary button when the island shows it.
3. **Difficulty band.** H2 "How hard is each problem?" (cols 1–12). Then `DifficultyCurve` in cols 1–8 (D/W) or full width (P/T), plus one `small` `--ink-3` note in cols 9–12 (D/W) or below (P/T): "Ratings for recent exams are early estimates. They firm up as students practise here." Empty contest rows are hidden (3.18).
4. Then a tertiary link "How it works with your own copy ›" → `/about/sources`.
5. Footer (3.14).

**Above-the-fold targets:**
- 1280 × 800: overline, H1, lede, both CTAs, and the specimen through choice (C).
- 390 × 844: H1, lede and both CTAs above y = 600, with the specimen's top edge visible.

### 4.2 Problem page `/p/<slug>` (WP-A)

**DOM order, the same at every width:** `.problem-main` > `header.problem-head` (breadcrumb, H1, meta line), `.problem-body` (statement, figure) · `.problem-aside` (answer panel) · `.problem-after` (attribution, About this problem, curve, Prev/Next). The header wrapper is new markup inside the existing main column, so the order of the existing nodes is unchanged.

| Class | Layout |
|---|---|
| P (390) | One column. The back link ("‹ Original problems") and H1 (`h2` role) share the head block. The stem starts by **y ≤ 150**. Full-width plate. Choices in flow (3.2), with the sticky action bar (3.6) |
| T (768) | One column, left-aligned on the 8-col grid in cols 1–7 (not centred), so it shares the top bar's edge (LAYOUT-06). The figure uses `--fig-max-h-tablet`. Text choices stack, so choice A must start above the bar. Action bar stays |
| D (1024–1279) and W (≥ 1280) | `.problem-layout` is `.grid` with `.problem-main { display: contents }`. `.problem-head` spans cols 1–12, row 1. `.problem-body` is cols 1–7, row 2. `.problem-aside` is cols 8–12, row 2, **starting level with the stem's first line**, sticky at `top: calc(var(--topbar-h) + var(--sp-5))`. The figure uses the new `--fig-max-h`. The question paragraph gets `--sp-5` above it (3.16). `.problem-after` spans cols 1–12, row 3, `margin-top: --space-section` |

On D/W the aside holds, top to bottom:
- an overline "YOUR ANSWER";
- the choices (3.2);
- `--sp-4`;
- the result banner (3.5), when there is one;
- the actions row (Submit primary, with Hint as a secondary **in a separate row below**, separated by `--sp-5`, so Hint and Submit are never adjacent);
- "Show answer without trying" as a tertiary button;
- the kbd hints.

There is no panel card: choices are white cards on the page tint.

Figure choices (o-0005 type) keep layout-spec placement: the tiles go in the main column (3 + 2) and the aside holds only the result and actions, level with the first tile row.

**States (every class):**
- **Idle:** Submit `aria-disabled`.
- **Selected:** Submit primary.
- **Grading:** busy.
- **Miss:** tried card (3.2), banner, and Try again as the primary in the Submit slot. Show answer is secondary below (layout-spec VB-01).
- **Retrying:** the tried card stays spent and the others are selectable.
- **Solved / second miss / revealed:** correct card, banner, and the next step (techniques line, "Show our solution" secondary, "Try this problem again from the start" tertiary). The aside becomes non-sticky. Hints and the solution render in the main column at `--measure`, under an `overline` "SOLUTION" with `--space-section` above.

**Measured targets (1280 × 800, o-0001):**
- choice A's top is within 24 px of the stem's first line;
- the question sentence is fully on screen with ≥ 96 px clear below it;
- Submit is on screen;
- the figure is ≤ 320 px tall.

At 1024 × 768 all the layout-spec §8 rules hold.

### 4.3 Exam page `/exams/<contest>/<exam>` (WP-A)

| State | P | T | D/W |
|---|---|---|---|
| **Idle** | Head block, then a start card (`.card`: "75 minutes · 25 problems · 6 per correct, 1.5 per blank" in `small`, then primary "Start timed exam" and secondary "Fill in untimed", both full width), then the reading-source line, then "Other runs on this device" if any, then the **sheet preview** | as P, with the buttons inline | Sheet preview in cols 1–8. The start card is in cols 9–12, **top-aligned with the sheet preview** (not with the H1), followed by the reading-source line and Topics below it in the same aside |
| **Running** | The sticky sheet header (3.8) replaces nothing else. The sheet card is full width | sheet card full width (two-col from the 700 px container) | sheet cols 1–8; aside cols 9–12 (reading source, compact topics) |
| **Graded** | Score block, strip, rows, then pacing | as P | The score block spans 1–12 (score 1–6 \| strip 7–12), then rows in cols 1–8 and pacing in cols 9–12. The **aside span is the same in every state** (cols 9–12), so nothing moves sideways at grading. The reading source moves to the end of the aside |

- **Sheet preview:** the real sheet markup rendered by Astro with every bubble `disabled`, inside a wrapper with `aria-hidden="true"` and `inert`. Letters are `--ink-3` at full opacity (no 40 % fade). It shows the student what Start opens and fills the screen (LAYOUT-08).
- The source line drops "My PDF (soon)" (decision 6).
- The fixture line is in the top block (3.14), not above the breadcrumb.
- 25 rows on screen at 768 × 1024, 1024 × 768 and 1280 × 800 while running (layout spec, kept).
- Graded at 1280 × 800: the score block and the whole strip are on screen.

### 4.4 Exams index `/exams` (WP-B)

- Head block: H1 "Exams", then a lede in `lede` `--ink-2`: "Take any past exam from your own copy: paper, a PDF, or another site. We grade it, time it and show your pacing." It is followed by a space and the link "Where to get copies". LAYOUT-12: the missing space is fixed.
- Sections per contest that **has at least one exam**. Empty contests are not rendered, and neither is their segmented-control item. Each section is an H2 (contest label) with `--space-section` above. Cards follow in `.grid`:
  - D/W: each card spans 4 columns (3 per row).
  - T: 4 of 8 (2 per row).
  - P: full width.
  - Gap `--sp-5`.
- **Exam card** (`ExamCard.astro`, a link card 3.13, min-height 120 px):
  - Line 1: `h3` "2023 AMC 10A".
  - Line 2: `small` `--ink-2` "25 problems · 75 minutes" (AIME: "15 problems · 3 hours").
  - Line 3: the `ExamStatus` island output ("In progress · 12/25", "Scored 39"), or nothing.
  - Placeholder-keyed exams add a `small` `--warn` "! Practice key, not yet checked" line.
  - The whole card is the link, with `aria-label` = exam label.
- The phone segmented control ("AMC 10 · AIME") stays only when two or more contests are rendered. It becomes a `--surface-2` pill track with the current item as a `--surface` pill with `--shadow-1`.
- The fixture line sits in the top block.

### 4.5 Problem bank `/problems` (WP-A)

| Class | Layout |
|---|---|
| P | Head block, then a toolbar ("Filters (n)" secondary button opening the full-screen sheet, count, sort), then active chips, then 72 px rows |
| T | Toolbar with "Filters" opening the 360 px side sheet from the right (layout spec WB-05), then 56 px aligned rows |
| D/W | Head block spans 1–12. Rail in cols 1–3, sticky. List in cols 4–12, with the toolbar row first and its baseline shared with the rail's first facet head. 52 px rows |

Zero-count options are hidden (3.15). With 0 results, show one centred `body` line, "No problems match these filters", and a secondary "Clear all". The empty mini-curve is not shown.

### 4.6 Settings, About, Sources (read template; WP-A)

- At every width, content sits in cols 1–8 (D/W), 1–8 (T) or 1–4 (P). It is **always left on the grid** and never centred (LAYOUT-11; supersedes layout-spec §5 "centred").
- Prose uses the `prose` role at `--measure`.
- H2 spacing follows 2.4. From 1280, About pages may add an on-page list in cols 10–12 (`small`, sticky). This is optional and not part of acceptance.
- **Settings** uses grouped lists: each group is a `.card` with an `overline` caption above (`--sp-2` below it). Rows are 52 / 44 px with 1 px `--line` separators inset 16 px. The label and help text sit left and the control right. Groups are `--sp-6` apart. Destructive actions go in the last group as `.btn-danger` (APL §4.7). `StorageStatus`, `MoveProgress` and `InstallPrompt` render inside their groups.
- **About/difficulty:** the curve uses 3.18 in cols 1–8.

### 4.7 404 and offline (WP-A)

Read template: an H1 (`title`), one `prose` sentence, then a `.btn-row` with primary "Go to the start page" and secondary "Problem bank". Offline adds a `small` line: "Pages you opened before still work offline." The content is vertically placed at `--sp-9` from the top on D/W. The `round-b.spec` heading text "You're offline" is kept.

---

## 5. Brand

### 5.1 Name constant

`apps/web/src/lib/site.ts` (WP-B) adds:

```ts
/** The product name. Rename the product here and nowhere else. */
export const SITE_NAME = 'Lemma';
export const SITE_DESCRIPTOR = 'AMC & AIME practice';
export const SITE_PROMISE = 'Free AMC and AIME practice. No account; your answers stay on this device.';
export const SITE_DESCRIPTION =
  'Practice past AMC and AIME exams from your own copy. Graded, timed, and stored on your device.';
export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: ${SITE_DESCRIPTOR}`;
}
```

Users:
- `Base.astro`: `<title>`, `og:title`, the wordmark text, the footer.
- `index.astro`: calls `Base` with no title.
- The landing lede.
- **`src/pages/manifest.webmanifest.ts`**: a new prerendered endpoint that replaces `public/manifest.webmanifest`. Same URL and same fields, with `name` = `pageTitle()` and `short_name` = `SITE_NAME`, `background_color` / `theme_color` = `#f6f5f2`, and the same icons list plus the SVG.

The service worker keeps precaching `/manifest.webmanifest` (same path), so there is no change in `sw-source.ts` beyond adding `/favicon.svg` and `/mark.svg` to its precache list.

**Grep rule:** after WP-B, `grep -rn "Lemma" apps/web/src apps/web/public` matches only `site.ts` (and generated dist). The word "Trainer" no longer appears in UI copy.

### 5.2 Wordmark

- `{SITE_NAME}` set in Source Serif 4 600 with the `wordmark` role (17/24 on phone, 19/24 from 640, −0.01em), in `--ink`.
- It is preceded by the mark at 20 × 20 (gap `--sp-2`), and the pair is vertically centred in the top bar.
- The wordmark link's hit area is ≥ 44 px tall.
- In the footer it is at 17 px.

### 5.3 Mark

**Chosen: the right triangle with its right-angle marker.** This is brand-critic option (b). It is legible at 16 px, it echoes the diagram plates, and it suits "Lemma". Option (a), the bubble row, falls apart below 24 px: five circles need about 3 px each.

`apps/web/public/mark.svg`, also inlined in `Mark.astro` so it is never a network request:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 4 L4 20 L20 20 Z"/>
  <path d="M4 15 H9 V20"/>
</svg>
```

- 24-unit grid. The triangle's legs are 16 units and the right angle is at the bottom-left. The right-angle marker is 5 units. Stroke is 2 units, which renders at 1.33 px at 16 px.
- No fill. The colour is `currentColor`: `--ink` in the top bar and footer.
- The inline SVG carries no `style` attribute (CSP). It is sized by the `.mark` class (`width: 20px; height: 20px`).

### 5.4 Icons

| File | Size | Drawing |
|---|---|---|
| `public/favicon.svg` (new) | vector | The mark in `#1b1d22`, on a transparent background. It contains its own `<style>@media (prefers-color-scheme: dark){path{stroke:#eceae4}}</style>`. That is allowed because the CSP doesn't govern an image document. `<link rel="icon" type="image/svg+xml">` comes first |
| `public/favicon.ico` | 16 and 32 | The mark in `#f6f5f2` on a `#1b1d22` rounded square (radius 22 % of the size). The stroke is 2.5 units at 16 px, so it stays visible |
| `public/icons/icon-192.png`, `icon-512.png` | 192, 512 | The mark in `#f6f5f2` on a `#1b1d22` rounded square (radius 22 %). The mark spans the central 60 % |
| `public/icons/icon-maskable-512.png` | 512 | A full-bleed `#1b1d22` square. The mark spans the central 50 %, inside the 80 % safe zone |
| `apple-touch-icon` | 180 (new `icon-180.png`) | As 192, with no transparency |

- `scripts/gen-icons.mjs` rasterises these with its existing dependency-free PNG writer. Extend its shape function with an anti-aliased stroked polyline (4× supersampling). Delete the three-bar glyph (BRAND-04).
- `theme-color` metas: `#f6f5f2` (light) and `#15161a` (dark).
- The icon is monochrome ink. The accent is not a brand colour any more (principle 3). Identity comes from the serif wordmark, the mark and the specimen.

---

## 6. What to keep (from every critique's §4)

- The face pairing: Plex Sans UI, Source Serif 4 statements, build-time KaTeX at 1.1em (x-heights match), and `font-display: optional` plus preload for the statement serif on `/p`.
- The statement measure of 64ch and its generous leading.
- AA discipline and its test. Redundant encoding (✓ / ✕ / –, "Tried", "Correct answer"). Forced-colours support (extend it to every new fill).
- The blue/orange correct/wrong pair (now confirmed by EXM §4.2). The cividis yellow-to-blue axis for data.
- The warm paper instinct (now the page tint under white cards).
- C20 light plates with the 18 px chrome, the zoom view, and the enlarge/description row.
- One DOM order at every width. The phone sticky action bar (one row, 56 px plus safe area, states in place, Try again in the Submit slot). Submit apart from Hint. `preventScroll` focus. The pre-hydration disabled buttons with `method="dialog"`.
- The AMC two-column sheet from a 700 px container. The sticky running header. The last-touched row marker. Undo. Confirm dialogs. Strip cells linking to rows.
- 44 px targets, `scroll-padding`, the visible focus ring, and the `html[data-kbd]` fallback.
- The height-aware figure cap (tightened, not removed).
- Phone bank rows at a fixed 72 px. Figure-choice tiles at 3 + 2 with overlay marks.
- The voice: plain, second person, short sentences. No account and no ads. Restraint: no gradients except the specimen fade, no decorative illustration, no celebration.

---

## 7. Implementation: two work packages

The two packages run in parallel. **Each file has exactly one owner.** A file not listed is touched by neither package; if one turns out to need a change, stop and report it to the coordinator. Neither package edits `packages/**`, `fixtures/**`, `docs/**` or the root config. Both run `corepack pnpm` checks (`vitest`, `astro check`, the e2e suites they own, `js-budget`, `check-dist`) before handing back.

### 7.1 WP-A: system, components, and the problem, exam, bank and doc pages

**Owns (edit, create or delete):**
- `apps/web/src/styles/tokens.css`: all of §2.
- `apps/web/src/styles/base.css`: element defaults, `.container`, `.grid`, `.t-*` classes, buttons, inputs, checkboxes, dialog, links, tables, notices, kbd. **Delete** the top bar, wordmark, topnav, footer, skip-link-free chrome rules (`base.css` around lines 151–222). WP-B re-creates them in `chrome.css`.
- `apps/web/src/styles/components.css`: everything in §3 except 3.14. **Delete** the landing section (around line 1361), the exams-index rules (`.contest-cols`, `.year-row`, `.variant-link`, `.segmented-phone` and so on, around lines 1146–1229), the empty-contest rule (around line 1937) and the fixture-banner rule (around line 1944). WP-B re-creates what it needs in `landing.css` / `chrome.css`. The exam-page rules in the same region (`.exam-layout`, reading source, strip) stay with WP-A.
- `apps/web/src/components/`: `DiagramPlate.astro`, `DifficultyCurve.astro`, `DifficultyBadge.tsx`, `ConfidenceTag.tsx`, `PositionEquiv.tsx`, `ProblemStatement.astro`, `AttributionLine.astro`, `SaveNotice.tsx`, `ExternalLink.tsx`.
- `apps/web/src/islands/`: `AnswerBox.tsx`, `AnswerInput.tsx`, `AnswerSheet.tsx`, `BankFilter.tsx`, `PacingChart.tsx`, `ResultsView.tsx`, `StorageStatus.tsx`, `MoveProgress.tsx`.
- `apps/web/src/pages/`: `p/[slug].astro`, `exams/[contest]/[exam].astro`, `problems/index.astro`, `settings.astro`, `about/difficulty.astro`, `about/sources.astro`, `404.astro`, `offline.astro`.
- `apps/web/src/lib/`: everything **except** `site.ts` and `sw-source.ts`. The likely edits are `figure.ts`, `curve.ts` (zero-row filter) and `catalog.ts`. `statement.ts` must not start string-editing statement HTML.
- `apps/web/test/**`, including `contrast.test.ts` (§8.3).
- **Every existing `e2e/*.spec.ts`**, `e2e/fixtures.ts`, `e2e/support/**` and `playwright.config.ts`, plus the new `e2e/visual-system.spec.ts`. The WP-B checks that touch existing specs were designed to need no edits there (fixture-banner text kept, wordmark target kept).

**Provides to WP-B (interface; WP-B codes against these names on day one, and WP-A must ship them exactly):**
- Tokens: every name in §2 (colour, `--fs-*`/`--lh-*`/`--tr-*` roles including `display`, `lede`, `overline`, `wordmark`, `caption`, `small`; `--sp-*`, `--space-section`, `--space-landing`, `--space-page-top`; `--radius-*`; `--shadow-1..3`, `--edge-top`; `--dur-*`, `--ease`, `--press-scale`; `--well`, `--gutter`, `--col-gap`, `--cols`, `--topbar-h`).
- Classes: `.container`, `.grid`, `.t-<role>`, `.btn`, `.btn-primary`, `.btn-tertiary`, `.btn-danger`, `.btn-row`, `.card`, `a.card` (link-card states), `.visually-hidden`, `.muted`.
- Static choice markup, which must render correctly **without** an input:
  ```html
  <ul class="choices is-static">
    <li><span class="choice is-selected">
      <span class="choice-letter" aria-hidden="true">A</span>
      <span class="choice-body"><span class="choice-text">…html…</span></span>
    </span></li>
  </ul>
  ```
  `.choice.is-selected` must look identical to `.choice:has(input:checked)`. `.choices.is-static .choice` has no hover or press.
- `ProblemStatement.astro` and `DiagramPlate.astro` (`part="image"`) render inside the specimen with their current props. WP-A must not rename those props. If it adds any, they must be optional.
- `DifficultyCurve.astro` omits contest rows with zero items by itself. The landing passes `allCurveItems()` unchanged.
- `StorageStatus` keeps `variant="compact"`.

### 7.2 WP-B: brand, landing, exams index, footer and nav, icons

**Owns:**
- `apps/web/src/lib/site.ts`: §5.1.
- `apps/web/src/layouts/Base.astro`:
  - font imports (**add** `@fontsource/ibm-plex-sans/latin-500.css`);
  - CSS import order: `tokens.css`, `base.css`, `components.css`, **`chrome.css`**, **`landing.css`**;
  - `<title>` and meta via `pageTitle()`, favicon links (SVG first), theme-color values;
  - the top bar with `Mark` and the wordmark, the nav;
  - the fixture line (3.14), keeping `fixtureKeys` and `data-testid="fixture-banner"`;
  - the footer.
- New: `apps/web/src/styles/chrome.css` (3.14: top bar, mark, wordmark, nav, fixture line, footer, skip link) and `apps/web/src/styles/landing.css` (4.1, 4.4: hero, specimen, feature grid, difficulty band, exam cards, the phone segmented control).
- New: `apps/web/src/components/Mark.astro`, `Specimen.astro` and `ExamCard.astro`.
- `apps/web/src/pages/index.astro`, `apps/web/src/pages/exams/index.astro`, and the new `apps/web/src/pages/manifest.webmanifest.ts`.
- `apps/web/src/islands/ExamStatus.tsx` and `apps/web/src/islands/InstallPrompt.tsx`.
- `apps/web/src/lib/sw-source.ts` (precache list only: `/favicon.svg`, `/mark.svg`, `/icons/icon-180.png`).
- `apps/web/public/manifest.webmanifest` (**delete**), `apps/web/public/favicon.ico`, `apps/web/public/favicon.svg` (new), `apps/web/public/mark.svg` (new), and `apps/web/public/icons/**`.
- `apps/web/scripts/gen-icons.mjs`.
- New `e2e/brand.spec.ts`.

**Relies on from WP-A:** the 7.1 interface only. Until WP-A lands, WP-B's pages render with today's tokens where names already exist; new names fall back harmlessly. Write `var(--x, fallback)` **only** for `--fs-display`, `--lh-display` and `--tr-display` during development, and remove the fallbacks before handing back.

**Must not:** edit `base.css`, `components.css` or `tokens.css`, or add tokens. If a token is missing, WP-B asks WP-A through the coordinator. It must not restyle `.btn` or `.card` locally: landing-specific layout only.

### 7.3 Merge order and conflicts

1. Both packages branch from the same commit.
2. WP-A merges first, because the token renames are the riskier change.
3. WP-B rebases. The only expected overlap is none, since the files are disjoint.
4. After both have merged, run the full e2e and §8 once more.

`Base.astro` is the one place where both packages' CSS meets. WP-B owns the import order, and `chrome.css` and `landing.css` load last, so they win specificity ties on their own selectors.

### 7.4 Doc amendments for the coordinator (neither package edits docs)

- `layout-spec.md`:
  - §1 tokens: `--fig-max-h` desktop formula, `--fig-max-h-tablet`, `--topbar-h` 52, `--sheet-header-h` 56; delete `--col-main` and `--col-aside` and use grid spans.
  - §2 desktop: the aside starts at the stem.
  - §5: empty contests are hidden, not a text line; doc pages are left on the grid, not centred.
- `CONTRACTS.md` C20: the wording stays "#FBFAF7 in both themes". Add "plate radius ≤ 6 px (C20 corner sample)".
- Blueprint §9.7 colour table: superseded by §2.3 here.

---

## 8. Acceptance checks

The critics' re-review and the e2e use the same numbers. "E2E" marks a check that goes into `e2e/visual-system.spec.ts` (WP-A) or `e2e/brand.spec.ts` (WP-B), as indicated. Measure in Chromium and WebKit at 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800 and 1440 × 900, light and dark, unless noted.

### 8.1 Typography (visual-system, WP-A; landing parts in brand, WP-B)

1. **Display ÷ body ≥ 3.0** at ≥ 1024. The computed font-size of the landing H1 ÷ `body` font-size gives 56/16 = 3.5. Phone ≥ 2.25. *(brand)*
2. `/p` H1 font-size ≤ 24 px at every width. Other page H1s are 40 px at ≥ 1024. Score font-size ≥ 64 px at ≥ 1024 and ≥ 56 px at 390.
3. Every text node in `main` has a computed font-size ≥ 14 px, except elements matching `.t-caption, .attribution, footer *, .fixture-line, kbd, svg text, .t-overline`, which are ≥ 12 px. Chart ticks are ≥ 12 px.
4. Computed `font-weight` ∈ {400, 500, 600} for every text node. No synthetic 700 or 900. `document.fonts` contains Plex Sans 500 loaded.
5. `letter-spacing` < 0 on every element whose font-size is ≥ 28 px.
6. `font-variant-numeric` is `normal` on `h1`, and `tabular-nums` on the timer, the score and sheet numbers.

### 8.2 Colour and states (visual-system, WP-A)

7. **Correct vs selected:** on `/p/o-0001`, the selected card's badge background is `--action`. After a correct grade, the badge background is `--correct` and the mark text is "Correct answer". The two computed colours differ by ΔE ≥ 40, and also under deuteranopia and protanopia simulation: run the Machado matrices in the test on the computed RGB.
8. **Tried looks spent:** after a miss, the tried card has no `--action` colour anywhere (badge, ring or fill). Its badge is hollow (background transparent), it shows ✕ and its text colour is `--ink-2`.
9. The primary button background is `--action` in both themes. In dark mode, no filled control uses `--accent`. Over all elements on `/p`, `/exams/amc10/2023a` (running) and `/problems`, the count of elements whose computed background equals `--accent` is 0.
10. No `--correct` or `--wrong` colour is present on the exam page while it is running.
11. The strip's correct cells have `--correct-wash` background, wrong cells `--wrong-wash` and blank cells a transparent background.
12. Plate: C20 still passes on every diagram page (`plate.spec.ts` unchanged in colour). The plate's computed `border-radius` is ≤ 6 px.

### 8.3 Contrast test additions (`apps/web/test/contrast.test.ts`, WP-A)

Replace the §9.7 `TABLE` with the pairs in §2.3.2. Every row becomes an assertion with the published value ± 0.15 and its minimum. Then add:
- `--on-action` on `--action`, `--action-hover` and `--action-press` ≥ 4.5 (both themes);
- `--on-correct` on `--correct` ≥ 4.5;
- `--correct` and `--wrong` on their washes ≥ 4.5;
- `--warn` on `--warn-wash` and `--paper` ≥ 4.5;
- `--danger` on `--surface`, `--danger-wash` and `--paper` ≥ 4.5;
- `--ink-3` on `--surface-2`, `--correct-wash` and `--wrong-wash` ≥ 4.5;
- `--rule` on `--paper`, `--surface` and `--plate` ≥ 3;
- `--accent` on `--accent-wash` ≥ 4.5.

Further changes to the test:
- **Ramp:** replace "dark reverses it" with "dark steps 0–3 equal light steps 0–3"; every dark step is ≥ 3 against dark `--paper`; every `--ramp-ink-n` on `--ramp-n` is ≥ 4.5 in both themes.
- **Plate:** keep "#fbfaf7 in both themes".
- **CVD:** add a test that the deutan- and protan-simulated ΔE between `--action`, `--correct` and `--wrong` is ≥ 40 in each theme (§2.3.3 values).
- Delete the `--paper-2` and `--rule-soft` references.

### 8.4 Layout (visual-system, WP-A; landing and index, brand, WP-B)

13. **One left edge per breakpoint:** the left x of `.topbar .container > :first-child`, `main h1` and `.footer .container > :first-child` agree within 1 px on `/`, `/p/o-0001`, `/p/o-0005`, `/exams`, `/exams/amc10/2023a`, `/problems`, `/settings` and `/about/sources`. Expected x: 16 (390), 32 (768), 32 (1024), 80 (1280), 160 (1440). Doc pages at 1440 are also at 160 (never centred).
14. **Section ≥ 3 × paragraph:** on `/`, `/p/o-0001` and `/settings`, the vertical gap before each `h2` is ≥ 3 × the gap between consecutive `p` in the same section.
15. **Off-scale spacing:** a static test parses `components.css`, `chrome.css` and `landing.css`. Every `margin*`, `padding*` and `gap` value is `0`, `auto`, a `var(--sp-*|--space-*|--gutter|--col-gap)`, `calc()` over those, or one of 1px, 2px, 18px.
16. `/p/o-0001` at 1280 × 800: |top(choice A) − top(first statement line)| ≤ 24 px; bottom(question) ≤ 800 − 96; figure height ≤ 320; Submit fully visible. The aside's left x is the cols 8 start (80 + 7 × 96 = 752 ± 1).
17. Graded exam at 1280 × 800: the score block and every strip cell are within the viewport. The aside's left x is the same idle, running and graded (±1 px).
18. Layout-spec §8 checks still pass, unchanged. These are in `layout.spec.ts`: whole problem and Submit on screen, 25 sheet rows, the 44 px targets, no horizontal scroll from 320 to 1920.
19. *(brand)* Landing at 1280 × 800: H1, lede, both CTAs and the specimen's choice (C) are in the first viewport. At 390 × 844, both CTAs have bottom ≤ 600.

### 8.5 Components (visual-system, WP-A)

20. Hover changes the computed `border-color` or `box-shadow` of `.choice`, sheet bubbles, `.btn` and `a.card` (`page.hover`, Chromium). `transition-duration` is between 120 and 240 ms on those, and **0s** under `reducedMotion: 'reduce'`.
21. Submit with no selection has `aria-disabled="true"` and the disabled colours (`--surface-2` / `--ink-3`). During grading it has `aria-busy="true"` and its width is unchanged (±1 px).
22. Radii: every `.btn` is ≥ 22 px (pill at 44 px). `.choice` is 12 px. Dialogs and `.card` are 16 px. Inputs are 8 px. No element in `main` has a computed radius outside {0, 4, 6, 8, 12, 16, 50 %, pill}.
23. An open `dialog` has a non-`none` `box-shadow` and a 16 px radius, and its first child's `margin-top` is 0.
24. Sheet rows: bubbles are 36 px visible inside a 44 px hit area at ≥ 640 (52 px on phone). With nothing chosen, no bubble in a row is filled.

### 8.6 Placeholder signals (brand for `/` and `/exams`, visual-system for the rest)

25. No visible text matching `/no problems yet|No exams here yet|\(soon\)|\(0\)/` on `/`, `/exams`, `/problems` or any exam page.
26. `fixture-banner` is visible on `/exams` and `/exams/amc10/2023a`, has a height ≤ 40 px, sits above `main h1` and below the top bar, and has text matching `/Practice answer key: still being checked/`. This is the existing smoke assertion and must still pass.

### 8.7 Brand (brand.spec, WP-B)

27. `document.title` on `/` is `"Lemma: AMC & AIME practice"`, and on `/p/o-0001` it ends with `" · Lemma"`. `/manifest.webmanifest` returns `short_name: "Lemma"`. The test reads `SITE_NAME` from `site.ts` instead of hard-coding the name, so a rename passes.
28. The top bar contains an inline `svg.mark` 20 × 20 before `.wordmark`. The wordmark's computed font-family starts with "Source Serif 4", its weight is 600, and its hit height is ≥ 44 px at 390 (also covered by round-a WA-09).
29. `/favicon.svg`, `/favicon.ico`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png` and `/icons/icon-180.png` all return 200 with the right types. `check-dist` passes. The PNGs' centre pixel is ink (`#1b1d22` ± 6) and they contain `#f6f5f2` pixels (the mark).
30. The specimen is `inert` and `aria-hidden`, contains no focusable element, and its selected choice is not the key answer. The test reads the key from `apps/web/src/lib/keys.generated.ts` (test-only import).
31. The CSP and static-scan suites still pass, with no inline `style=` attribute added. The JS budget is ≤ 35 KB, and `js-budget.ts` must show WP-A's `ResultsView` disclosure as the only JS growth.

### 8.8 Re-review targets

Each critic re-runs its lens on the same states and viewports. The target is **≥ 7/10 from every critic**, and none of the Critical items listed in their §2 may reproduce. The colour critic's COL-01 is closed by principle 3, not by green; the critic checks 8.2-7 instead.
