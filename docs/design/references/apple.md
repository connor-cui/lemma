# Apple web design: measured reference for the trainer redesign

Measured 2026-11-18 with Playwright (Chromium, headless) at 390 × 900 and 1440 × 900, light and dark `prefers-color-scheme`. Pages: apple.com home, MacBook Air product page, apple.com/education, the support article "Mac keyboard shortcuts" (support.apple.com/en-us/102650), and the HIG pages Typography, Color, Layout, Buttons, Materials, Accessibility and Dark Mode. All values are computed styles read from the live DOM (`getComputedStyle`, `getBoundingClientRect`). Contrast is WCAG 2.x relative luminance, computed against the nearest opaque ancestor background. No Apple text, images or fonts are copied into this repo; the screenshots stayed in the session scratchpad.

Apple ships its own SF Pro web fonts, so every measured size and tracking value below is tuned for SF Pro. Section 4.1 covers how to get the same effect with open-licence faces.

---

## 1. Why it feels polished, with the numbers behind it

**1. A short type ladder in two weights.** Every text role on all three marketing pages and the support page comes from one ladder: 12, 14, 17, 19, 21, 24, 28, 32, 40, 48, 56, 64 px. Content uses only weight 400 and 600. The HIG doc pages add 700 for H1/H2. No page uses light weights, and the HIG says to avoid Ultralight, Thin and Light. Body copy is 17 px everywhere, on marketing and documentation alike.

**2. Leading tightens as size grows.** Body 17/25 (1.47). Lede 21/29 (1.38). Headlines run close to solid: 28/32 (1.14), 40/44 (1.10), 48/52 (1.08), 56/60 (1.07), 64/68 (1.06). Small text 12/16 (1.33), 14/20 (1.43). Headlines read as solid blocks and body text stays open.

**3. Tracking is tuned per size, not left at default.** On the web: 12 px −0.12 px (−0.010 em), 14 px −0.224 (−0.016 em), 17 px −0.374 (−0.022 em), 19 px +0.228 (+0.012 em, the Display cut), 21 px +0.231 (+0.011 em), 28 px +0.196 (+0.007 em), 40 px 0, 48 px −0.144 (−0.003 em), 56 px −0.28 (−0.005 em), 64 px −0.576 (−0.009 em). The HIG publishes the same idea for apps: tracking runs from +41/1000 em at 6 pt to −26/1000 em at 17 pt. Text sizes are slightly tightened, mid sizes slightly opened (where the optical cut changes from Text to Display), and large display sizes tightened again.

**4. Few greys, near-black ink.** Text is #1D1D1F, not #000, at 16.83:1 on white. There are four text greys in total: #1D1D1F, #515154 (7.26:1 on #F5F5F7), #6E6E73 (5.07:1 on white) and #86868B (3.62:1, used only for 19–21 px semibold marketing copy, which counts as large text). On the MacBook Air page, 721 elements use #1D1D1F, 188 use #86868B and 86 use #6E6E73. Nothing else competes.

**5. One accent, used for one job.** Blue means "you can act here": link text #0066CC (5.57:1 on white), filled button #0071E3 with white text (4.70:1), and #2997FF for links and outline buttons on dark (6.96:1 on black). The focus ring is the same blue (`--sk-focus-color: #0071e3`, offset 1 px, 3 px for containers). Other colour on the marketing pages comes from product photography, not from the UI.

**6. Fill-based grouping, very few borders.** Sections and cards are told apart by #F5F5F7 against #FFFFFF (1.09:1, nearly invisible as a line but clear as an area), not by rules. Borders appear only on outline buttons (1 px, or 2–3 px for one emphasised CTA), the HIG search field and HIG tables (1 px #D2D2D7, 1.51:1). The support article has no card or divider styling at all, only type and space.

**7. Space does the hierarchy work.** On the support page each H2 has 52 px above it and 14 px below it at desktop (40 px / 14 px on phone): roughly 3.7:1, so every heading clearly belongs to the text after it. The HIG pages use 51 px / 14 px, and paragraphs are separated by 14 px (0.8 em at 17 px). Apple's support stylesheet encodes this as ratios: `--sk-headline-plus-first-element-margin: .8em`, `--sk-paragraph-plus-headline-margin: 1.6em`, `--sk-paragraph-plus-element-margin: .8em`, `--sk-default-stacked-margin: .4em`. Marketing sections use 100–144 px of vertical padding at 1440 and 72–78 px at 390.

**8. One centred column with consistent edges.** The global grid is 980 px (the 1440 support column starts at x = 230). Wide product and education layouts use 1260 px or `min(1260px, 87.5%)`. Text columns are narrower: 817 px on support and 740 px on HIG. On phones the support, product and HIG pages use 24 px gutters (341 px column at 390), and the home page uses 16 px. Everything on a page aligns to the same left edge.

**9. Every control is a variant of one control.** Buttons are pills (`border-radius: 980px`) in three sizes: 44 px tall (17 px text, padding 11/21), 36 px (14 px, 8/15) and 24 px (12 px, 3/10, in the sticky product bar). There are three styles: filled #0071E3, 1 px outline in link blue, and a 2–3 px dark outline for a single emphasised CTA. Circular icon buttons are 36 px (#E8E8ED or #D2D2D7 fill). Cards use 28 px radius on product and education pages, 18 px on HIG, 15 px for HIG callouts, and 6–12 px for small chips and images.

**10. A translucent sticky bar, with a fallback.** Global and local navs are 44 px (48 px on phone) with `backdrop-filter: saturate(1.8) blur(20px)` over `rgba(250,250,252,0.8)` (light) or `rgba(29,29,31,0.8)` (dark nav). The education page swaps this out under `(inverted-colors: inverted) or (prefers-contrast: more) or (prefers-reduced-transparency)`. Product pages also ship `prefers-reduced-motion` rules.

**11. Documentation follows the OS theme; marketing doesn't.** The support and HIG pages have `prefers-color-scheme: dark` rules. In dark mode the body is #000, text #F5F5F7 (19.29:1), secondary #86868B (5.80:1), the HIG footer #A1A1A6 on #1D1D1F (6.54:1), links #2997FF (6.96:1), elevated surfaces #1D1D1F, hairlines #424245, and the HIG global nav #161617. The home and product pages render the same in both schemes and get their dark moments from full-bleed black sections. The HIG Dark Mode page asks for at least 4.5:1 and for softening white-background images inside dark UI.

**12. Density depends on the job.** Marketing at 1440: the MacBook Air page is 32,350 px tall, with 56–64 px headlines, centred, and sections of 873–3,584 px. Documentation at 1440: the support page is 11,191 px of mostly 17/25 paragraphs in one 797–817 px column, left-aligned, with a 48 px H1 and 40 px H2s. The HIG uses a 200 px left sidebar (filter field at x 230–430), a 740 px article starting at x 470, and a right-hand table of contents at 12–14 px. The measure is long: 90–100 characters per line at 1440 and 44–49 at 390.

---

## 2. Measured values

### 2.1 Type (SF Pro Text below 20 px, SF Pro Display from 19–20 px)

| Role (where seen) | Size / line-height | Weight | Tracking | Colour |
|---|---|---|---|---|
| Legal / footnote (all footers) | 12 / 16 | 400 | −0.12 px | #000 @ 0.56–0.88 alpha on #F5F5F7 |
| Small, table cell (HIG tables) | 14 / 20 | 400 | −0.224 px | #6E6E73 |
| Small button / caption | 14 / 18 | 400–600 | −0.224 px | — |
| Body (all pages) | 17 / 25 | 400 | −0.374 px | #1D1D1F |
| Body tight (cards, product) | 17 / 21 | 400 / 600 | −0.374 px | #1D1D1F / #6E6E73 |
| Lede, phone (support, product) | 19 / 23–27 | 400 / 600 | +0.228 px | #1D1D1F / #86868B |
| Lede, desktop (support, product) | 21 / 29 | 400 / 600 | +0.231 px | #1D1D1F / #86868B |
| H3 / card title, desktop (product) | 21 / 29 | 600 | +0.231 px | #1D1D1F |
| H2, doc page, phone (support) | 28 / 32 | 600 | +0.196 px | #1D1D1F |
| H1, doc page, phone (support) | 32 / 36 | 600 | +0.128 px | #1D1D1F |
| H2, HIG desktop | 32 / 36 | 700 | +0.128 px | #1D1D1F |
| H2, support desktop | 40 / 44 | 600 | 0 | #1D1D1F |
| H1, support / HIG desktop | 48 / 52 | 600 / 700 | −0.144 px | #1D1D1F |
| Section headline, marketing desktop | 56 / 60 | 600 | −0.28 px | #1D1D1F / #F5F5F7 |
| Hero headline, education desktop | 64 / 68 | 600 | −0.576 px | #F5F5F7 |
| Code (HIG) | 14 / 20 or 17 / 25 | 400 | 0 | SF Mono |

HIG text styles (iOS "Large", the default Dynamic Type size): Large Title 34/41, Title 1 28/34, Title 2 22/28, Title 3 20/25, Headline 17/22 semibold, Body 17/22, Callout 16/21, Subhead 15/20, Footnote 13/18, Caption 1 12/16, Caption 2 11/13. Default text size is 17 pt and the minimum is 11 pt (macOS: 13 pt and 10 pt).

### 2.2 Spacing and layout

| Item | 390 px | 1440 px |
|---|---|---|
| Side gutter | 16 (home), 24 (support, product, HIG) | content centred in 980 |
| Global nav height | 48 | 44 |
| Local nav / sub-bar | 52 | 52 (`--r-localnav-height`) |
| Text column | 341 | 817 (support), 740 (HIG), 653–817 (product copy) |
| Characters per line, body | 44–49 | 90–100 |
| Wide layout cap | — | 1260 or `min(1260px, 87.5%)`, 980 global |
| H1 margin-top (doc) | 48 | 64 |
| Space before H2 / after H2 (doc) | 40 / 14 | 52 / 14 (HIG 51 / 14) |
| Paragraph gap | 14 | 14 |
| Section padding, product | 72–78 | 110–120 |
| Section padding, education | — | 100–144 |
| Tile gutter, home | 12 | 12 (two 702 px columns) |
| Card grid gap, product / HIG | 16 | 20 |
| Card grid gap, education | — | 20 column / 24 row (3 × 407 px or 2 × 620 px in 1260) |
| HIG sidebar → article gap | — | 40 (filter 230–430, article from 470) |
| HIG callout padding | 16 | 16 |
| HIG table cell padding | 10 | 10 |

### 2.3 Controls and radii

| Control | Height | Padding | Text | Radius | Fill / border | Contrast |
|---|---|---|---|---|---|---|
| Primary button, large | 44 | 11 / 21 | 17 / 400 | 980 (pill) | #0071E3, white text | 4.70 |
| Primary button, medium | 36 | 8 / 15 | 14 / 400 | pill | #0071E3 | 4.70 |
| Secondary button | 44 or 36 | as above | 17 or 14 | pill | 1 px #0066CC, blue text | 5.11–5.57 |
| Emphasised outline CTA | 54 (desktop), 44 (phone) | 14 / 22, 10 / 20 | 17 | pill | 3 px / 2 px #1D1D1F | 16.83 |
| Compact pill (sticky bar, feedback) | 22–24 | 3 / 10 | 12 | pill / 18 | #0071E3 or 1 px blue | 4.70–5.57 |
| Icon button | 36 × 36 | 0 | — | 50% | #E8E8ED / #D2D2D7 | glyph 13.8 |
| Card (product, education) | — | — | — | 28 | image or #F5F5F7 | — |
| Card (HIG) | — | — | — | 18 | — | — |
| Callout (HIG) | — | 16 | — | 15 | #F5F5F7 | — |
| Small chips, images | — | — | — | 6–12 | — | — |

HIG: default control size 44 × 44 pt on iOS (minimum 28 × 28), 28 × 28 on macOS (minimum 20 × 20). Leave about 12 pt of padding around controls with a visible bezel and about 24 pt around bezel-less ones. Use style, not size, to mark the preferred choice. Don't make a destructive action the primary button.

### 2.4 Colour

| Role | Light | Contrast | Dark | Contrast |
|---|---|---|---|---|
| Page background | #FFFFFF | — | #000000 | — |
| Secondary surface | #F5F5F7 | 1.09 vs page | #1D1D1F | 1.25 vs page |
| Nav (doc) | #FAFAFC, or rgba(250,250,252,.8) + blur | — | #161617 | — |
| Primary text | #1D1D1F | 16.83 (15.46 on #F5F5F7) | #F5F5F7 | 19.29 (15.46 on #1D1D1F) |
| Secondary text | #6E6E73 | 5.07 (4.66 on #F5F5F7) | #86868B | 5.80 |
| Footer / tertiary text | #515154 on #F5F5F7 | 7.26 | #A1A1A6 on #1D1D1F | 6.54 |
| Large-only grey | #86868B | 3.62 (large text only) | — | — |
| Link | #0066CC | 5.57 (5.11 on #F5F5F7) | #2997FF | 6.96 (5.58 on #1D1D1F) |
| Filled button | #0071E3 + #FFFFFF | 4.70 | same | 4.70 |
| Focus ring | #0071E3, offset 1 / 3 px | 4.70 vs white | — | — |
| Hairline / table rule | #D2D2D7 | 1.51 | #424245 | 2.10 |
| Icon-button fill | #E8E8ED, #D2D2D7 | — | #424245 | — |

---

## 3. What transfers to a study tool and what doesn't

A student spends 5–30 minutes on one problem, re-reading one statement, a diagram and five answer choices. The design has to keep attention on that statement for the whole time, and nothing else on the screen should change or call for attention while they work.

### Transfers

| Apple pattern | Why it fits the trainer |
|---|---|
| Short ladder, weights 400/600 only | Less visual noise while re-reading. Semibold gives hierarchy without the heaviness of 700 next to KaTeX's regular-weight math. |
| Body 17/25 (1.47) for UI text | Matches the current `--fs-17`. The 1.47 ratio is a good target for UI paragraphs, hints and solutions in the sans face. |
| Headings near solid (1.07–1.14) | Makes short headings (exam names, page titles) look finished instead of loose. |
| Per-size tracking | It's the cheapest way to make an open face look as tight as SF. See 4.1. |
| Near-black ink, few greys | Long sessions: pure black on a bright ground is harsher than it needs to be. The trainer already does this (#1B1D22). |
| One accent that only means "act here" | Keeps blue free for one meaning. The trainer's correct/wrong colours (#0B6BA8 / #B3530A) must not look like the accent. Today `--correct` is a blue next to an indigo accent, so check they stay apart. |
| Grouping by fill instead of borders | The answer panel, hints and the solution can sit on a secondary surface. Fewer lines near the geometry diagram means fewer lines that could be mistaken for part of it. |
| 3.7:1 space ratio around headings (52 / 14) | Solutions and the About pages are documents. Proximity tells the reader which heading owns which text without extra rules. |
| 44 px control height, pill buttons for actions | Matches `--target: 44px`. Pills are obviously buttons and clearly different from answer tiles. |
| Translucent sticky bar with a reduced-transparency fallback | Fits the topbar and the phone action bar. Content stays visible underneath, and the fallback query covers users who need solid chrome. |
| Docs follow the OS theme | The trainer is a tool, not an ad. It should keep following `prefers-color-scheme`, as it does now. |
| HIG doc template: sidebar, centred article, table of contents | Fits the problem bank (filters in a rail, results in the column). |
| Focus ring in the accent with an offset | Simple and consistent. It meets WCAG 2.4.11/2.4.13 as long as the ring is 2 px and at least 3:1. |

### Doesn't transfer

| Apple pattern | Why not |
|---|---|
| 56–64 px headlines, centred | They pull the eye away from the statement. Only the landing hero gets a large headline. |
| 100–144 px section padding, 30,000 px pages | That rhythm is built for scrolling past things. The problem page should fit the stem, the figure and the choices on one desktop screen (layout-spec VA-03). |
| Alternating black and white full-bleed sections | Big swings in brightness are tiring over 30 minutes and break dark mode. |
| #86868B for paragraphs (3.62:1) | Fails AA for normal text. Apple only gets away with it on 19–21 px semibold copy. Every trainer grey must stay at 4.5:1 or above. |
| 90–100 characters per line | Too long for maths. Long lines make it easy to lose your place in a dense statement. Keep the bake-off verdict of 64ch (about 61–68 characters). |
| 12/16 legal text at 0.56 alpha | Too small and too faint for anything a student must read. The trainer's floor is 13 px. |
| Ignoring dark mode on the landing page | The landing page is the first screen a returning student sees. One theme system for every page. |
| 24 px compact pills | Below the 44 px target. Fine for a mouse-only marketing bar, wrong for a touch study tool. |
| 28 px card radius everywhere | It suits photography cards but looks soft and toy-like on dense tables and answer sheets. Keep large radii for landing cards only. |
| Scroll-driven animation and auto-playing galleries | Motion competes with reading. The trainer uses fades only (`--fade: 120ms`), which is also what the HIG asks for under Reduce Motion. |
| Pure #000 dark background | The diagram plate stays #FBFAF7 in both themes (§6.5 rule 1). A white plate on pure black glares, so a slightly lifted #15161A is better. This matches the HIG advice to soften white images in dark UI. |
| SF Pro | Licensed for Apple platforms only. It can't be self-hosted here. |

---

## 4. Recommendations for the trainer

These are deltas against `apps/web/src/styles/tokens.css` and `docs/design/layout-spec.md`. Where the current value already matches what Apple does, the advice is to keep it.

### 4.1 Typeface

- **Statement face: keep Source Serif 4** (OFL) at 18/28 on phone and 19/30 from 1024 px, with KaTeX at 1.1em, as the bake-off decided. Apple never sets long reading text in a serif, but the serif/math contrast is the reason it was chosen, and that matters more here than looking like Apple.
- **UI face: switch from IBM Plex Sans to Inter 4 (variable, OFL 1.1)**, self-hosted from `@fontsource-variable/inter` with the latin subset, `opsz` and `wght` axes, and `font-display: swap`. Inter is the closest open face to SF Pro: similar x-height, neutral grotesque shapes, and an optical-size axis (14–32) that does what SF's Text/Display split does. Plex Sans is wider and more mechanical, and it has no `opsz`, so it can't get the same tight text-size look. If adding a font is not wanted this round, keep Plex and apply only the tracking and leading rules below.
- **Tuning Inter to sit like SF:**
  - `font-optical-sizing: auto` (Inter switches to its Display shapes on its own above about 20 px).
  - `font-feature-settings: "cv11", "ss03"` (single-storey a off and round dots, closer to SF), plus `"tnum"` wherever numbers line up (timers, scores, answer-sheet numbers, the bank table).
  - Tracking per step. Inter's own dynamic-metrics formula is `−0.0223 + 0.185·e^(−0.1745·size)` em, and it lands close to Apple's measured values: 13 px ≈ +0.002 em, 15 px ≈ −0.009 em, 17 px ≈ −0.013 em, 21 px ≈ −0.018 em, 24–48 px ≈ −0.020 to −0.022 em. Use the token values in 4.2.
  - Inter's metrics are about 3% larger than SF's at the same size. Keep the px sizes, and check the 17 px body on a 1440 screenshot against Apple's 17/25: the line length in characters should come out within about 2 ch.
- **Weights:** 400 for body text, 600 for headings, button labels and the selected choice. Don't use 700 except for result numbers in the score panel, and never go below 400.
- **Fallback stack** (keeps metrics close while the font loads): `"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. On Apple devices this falls back to SF itself.

### 4.2 Type tokens

Replace the `--fs-*` block. These sizes follow Apple's ladder from 13 px up, and the 23/29/37 steps move to 21/28/40, which Apple uses and which sit better around the 19 px statement.

```css
/* size / line-height / tracking (Inter) */
--t-caption:   13px; --lh-caption: 18px;  --tr-caption: 0;        /* meta, timer label, footnote */
--t-small:     15px; --lh-small:   20px;  --tr-small:  -0.009em;  /* secondary UI, table cells, filter labels */
--t-body:      17px; --lh-body:    25px;  --tr-body:   -0.013em;  /* UI body, hints, solutions in sans */
/* statement: --fs-statement 18→19 / --lh-statement 28→30 (Source Serif 4, tracking 0) — unchanged */
--t-lede:      21px; --lh-lede:    29px;  --tr-lede:   -0.017em;  /* landing sub-head, results summary */
--t-h3:        21px; --lh-h3:      26px;  --tr-h3:     -0.017em;  /* weight 600 */
--t-h2:        24px; --lh-h2:      30px;  --tr-h2:     -0.019em;  /* phone page titles; desktop section heads */
--t-h1:        28px; --lh-h1:      32px;  --tr-h1:     -0.020em;  /* page title, phone; problem title, desktop */
--t-h1-lg:     40px; --lh-h1-lg:   44px;  --tr-h1-lg:  -0.022em;  /* page title on doc pages ≥1024 */
--t-display:   48px; --lh-display: 52px;  --tr-display:-0.022em;  /* landing hero ≥1024 only (32/36 on phone) */
--t-score:     48px; --lh-score:   52px;                           /* results number, weight 700, tnum */
```

Rules:
- The problem page never goes above `--t-h1` (28 px). The statement is the most important thing on that page, so the problem title shouldn't be bigger than it needs to be.
- On doc-style pages (About, Settings, the solution part of `/p`), headings get space before them of 1.6em of the following text size (about 40 px for H2 at desktop, 32 px on phone) and 0.8em after (about 14 px). Paragraph gap is 0.8em. These are Apple's support ratios.
- Secondary text uses `--ink-2` or `--ink-3`, never a lighter grey, so nothing drops below 4.5:1.

### 4.3 Spacing and layout tokens

The current `--sp-1..9` scale (4, 8, 12, 16, 24, 32, 48, 64, 96) already covers Apple's measured values. Keep it and add named roles:

```css
--gutter: 16px;            /* phone (keep); 24px ≥640; 32px ≥1024 — keep. Apple: 16 home, 24 docs */
--page-max: 1260px;        /* wide cap for 2-pane pages and the landing grid (Apple wide layouts) */
--doc-max: 980px;          /* centred cap for single-column doc pages (Apple global grid) */
--measure: 64ch;           /* keep — deliberately shorter than Apple's 90–100 cpl */
--space-section: 64px;     /* landing sections, phone (Apple: 72–78) */
--space-section-lg: 96px;  /* landing sections ≥1024 (Apple: 100–144; trimmed) */
--space-before-h2: 40px;   /* 32px on phone */
--space-after-h: 14px;
--space-para: 14px;        /* 0.8em at 17px */
--grid-gap: 20px;          /* card grids; 16px on phone */
--tile-gap: 12px;          /* answer tiles, bank chips */
--bar-h: 48px;             /* topbar phone (Apple 48); 44px ≥1024 (Apple 44; trainer now 56) */
```

Bring `--topbar-h` down from 56 to 44–48 px. Apple's 44 px bar with 12–14 px labels looks quieter and gives the statement back 8–12 px at 1024 × 768, which is the screen where the figure is most constrained.

### 4.4 Colour tokens

Keep the warm paper palette. It has already been checked by `contrast.test.ts`, and the plate depends on it. Borrow Apple's structure: one ink, two greys, one surface step, one accent, a hairline used only for decoration, and a 3:1 rule for anything you can interact with.

| Token | Light (now → proposed) | Contrast on paper | Dark (now → proposed) | Contrast on paper |
|---|---|---|---|---|
| `--paper` | #FBFAF7 (keep) | — | #15161A (keep, not #000) | — |
| `--paper-2` (surface) | #F1EFE9 (keep; Apple's step is 1.09, this one is about 1.12) | — | #1D1F24 (keep) | — |
| `--ink` | #1B1D22 (keep) | 16.15 | #ECEAE4 (keep) | 15.03 |
| `--ink-2` | #4A4F59 (keep) | 7.88 | #B9BCC4 (keep) | — |
| `--ink-3` | #626875 (keep; Apple #6E6E73 is 5.07) | 5.36 | #9499A3 (keep) | 6.32 |
| `--rule-soft` (decorative hairline) | #DAD7CF (keep; Apple #D2D2D7 is 1.51) | 1.38 | #2A2C32 → **#34363D** | ≈1.5 (Apple #424245 is 2.10 on #000) |
| `--rule` (control boundary) | #8A8F99 (keep) | 3.11 | #6E737D (keep) | 3.80 |
| `--accent` | #2D46B9 (keep) | 7.48 | #8FA2F5 (keep) | 7.45 |
| `--focus` (new) | = `--accent`, 2 px, offset 2 px | 7.48 | = `--accent` | 7.45 |
| `--bar-material` (new) | rgb(251 250 247 / 0.8) + `saturate(1.8) blur(20px)` | — | rgb(21 22 26 / 0.8) + same | — |

- Use `--accent` only for actions, links, focus and the selected state. Correct and wrong feedback always comes with a word and an icon (the HIG says not to rely on colour alone). Before shipping, check that `--correct` #0B6BA8 and `--accent` #2D46B9 can't be confused at a glance. If they can, push `--correct` toward teal.
- Add `@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)` to make `--bar-material` solid `--paper`. Under `prefers-contrast: more`, also raise `--rule-soft` to `--rule`.

### 4.5 Radius tokens

```css
--radius-input: 8px;   /* now 2px; text inputs, selects, filter field (Apple HIG filter field ≈10px) */
--radius-tile: 10px;   /* now 6px; answer choices, bank rows-as-cards, chips */
--radius-card: 18px;   /* new; answer panel, settings groups, results cards (Apple HIG cards: 18) */
--radius-hero: 28px;   /* new; landing feature cards only (Apple product/education: 28) */
--radius-pill: 980px;  /* new; buttons (Apple: 980px) */
```

Use different shapes for different jobs: actions are pills, options (answer choices) are 10 px rounded rectangles, and containers are 18 px. Answer choices should never look like buttons. Clicking a choice selects it, and only the Submit pill grades it, so the two shouldn't share a shape.

### 4.6 Components

- **Primary button (Submit, Start exam):** 44 px tall, padding 0 22 px, `--t-body` at weight 600, pill, `--accent` fill, `--on-accent` text (light-mode ratio 7.48 on paper; white on #2D46B9 is about 8.6:1). Hover darkens the fill 8%. Press scales to 0.98 with no other motion, and no scaling at all under reduced motion.
- **Secondary button (Hint, Skip, Show answer):** same size, 1 px `--rule` border (3:1 boundary), `--ink` text, transparent fill, hover fills with `--paper-2`. Keep Hint and Submit apart, as the layout spec already requires.
- **Quiet / tertiary (Enlarge, Copy link):** text button in `--accent`, 15 px, at least 44 px hit area through padding.
- **Answer choices:** rows 52 px on phone and 44 px from 640 px (keep `--row-h`), `--radius-tile` 10 px, 1 px `--rule` border, the letter in a 28 px circle at 15/600 tnum, the choice math at statement size. Hover gets a `--paper-2` fill. Selected gets a 2 px `--accent` border, `--accent-wash` fill and a weight-600 letter, so the 1 → 2 px border change marks it without colour alone. Gaps between choices are 12 px (`--tile-gap`), matching the HIG's 12 pt around bezelled controls.
- **Answer panel (desktop aside):** `--paper-2` fill, `--radius-card` 18 px, padding 24 px, no border. The fill groups it, the way Apple's #F5F5F7 cards do.
- **Hints and solution:** no card. They read as document text: `--t-body` sans or the statement face for maths-heavy solutions, with headings spaced as in 4.2. Use a 3 px `--accent` left rule only on the hint that is currently open.
- **Topbar and phone action bar:** 48 px phone / 44 px desktop topbar with `--bar-material`, 1 px `--rule-soft` bottom hairline that appears only once the page scrolls. Labels at 13–15 px weight 400, current page at 600. The action bar keeps `--actionbar-h` 56 px plus the safe-area inset, with the same material.
- **Inputs (AIME answer box, bank search):** 44 px tall, `--radius-input` 8 px, 1 px `--rule`, 17 px text with tnum, focus is the 2 px accent ring at 2 px offset (no glow).
- **Tables (answer sheet, bank, results):** 15/20 cells, 10–12 px cell padding, `--rule-soft` hairlines between rows only (no vertical rules), tnum numbers right-aligned, header row 13/18 weight 600 `--ink-2`. This follows HIG tables (14/20, 10 px padding, one 1 px rule).

### 4.7 Page templates

- **Landing (`/`)** follows Apple's education page, toned down. The hero is left-aligned in `--page-max`: a 48/52 headline (32/36 on phone), a 21/29 lede in `--ink-2`, one primary and one secondary pill, and `--space-section-lg` 96 px above and below (64 on phone). Below it, a three-column card grid (`repeat(auto-fit, minmax(18rem, 1fr))`, 20 px gap) of `--radius-hero` cards on `--paper-2` for Practice, Exams and Bank, each with a 21/600 title and one 17 px sentence. Then one plain row showing the difficulty curve. No full-bleed photography, no alternating dark bands, no motion.
- **Problem page (`/p/<id>`)** follows the support article, with the existing two-pane split. The title strip is 28/32 at weight 600 (contest · year · number), with a 13 px meta line in `--ink-3` 8 px below. The statement is capped at `--measure` with no card around it. Space between statement blocks is 1em of statement leading, and the figure has 24 px above and below. The answer panel is described in 4.6. Before reveal, nothing on screen moves except the timer, which uses tnum so its width stays fixed.
- **Exam answer sheet** is a dense tool screen, so it gets dense styling. Use `--col-sheet` 720 px and one 44 px row per question: number (15/600 tnum, 32 px column), five choice tiles 40 × 40 with `--radius-tile`, and a flag button at the end of the row. The sticky header carries the timer and Submit as a pill. Use hairlines between every 5 rows only (Apple groups by space; 5-row bands help counting).
- **Problem bank (`/problems`)** follows the HIG doc layout. A `--rail` 280 px filter column (the HIG uses 200 px plus a 40 px gap; 280 fits the difficulty slider), filters grouped under 13/600 `--ink-2` labels with 24 px between groups, and the search field at the top, 44 px tall with an 8 px radius. Results go in a table (4.6). On phones the filters go into a sheet opened from a 44 px pill.
- **Results** puts the score first: `--t-score` 48/52 at weight 700 tnum in `--ink`, a 21/29 summary line, and then the per-question table. Use the `--paper-2` card only for the summary. Keep the pacing chart in `--col-chart` with `--rule-soft` gridlines and the accent for the student's own line.
- **Settings** follows the iOS grouped-list pattern: groups on `--paper-2` with `--radius-card` 18 px, 52 / 44 px rows with `--rule-soft` separators inset 16 px from the left, a 13/18 `--ink-3` group caption above each group with 8 px below it and 32 px between groups. Destructive actions (Clear data) get their own group at the end, as a secondary-style button in `--wrong` text, never the primary pill.
- **About / docs pages:** `--doc-max` 980 px centred with the text at `--measure`, H1 40/44 at ≥1024 (28/32 on phone) with 64 / 48 px above, and the H2 spacing from 4.2.

### 4.8 Checks to add once implemented

- Extend `contrast.test.ts` with `--focus`, the new `--rule-soft` dark value, and white text on `--accent`.
- Add a Playwright check that every `button, a.btn, [role=radio]` on `/p`, the exam page and `/problems` is at least 44 px tall at 390 width.
- Re-run the typography bake-off with Inter in the UI face. Check that the statement still measures about 61 ch at 1280 and that KaTeX at 1.1em still sits on the serif x-height (the UI face change shouldn't affect it).
