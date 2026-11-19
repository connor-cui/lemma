# Visual critique: first impression and brand

Subcritic lens: **first impression and brand**. Build served from `apps/web/dist` with wrangler on 127.0.0.1:4850 and
driven with headless Playwright at 390×844, 768×1024, 1280×800 and 1440×900, in light and dark. Screenshots are in
`docs/reviews/visual/shots/brand/`, named `<state>_<device>_<scheme>.png`. The states covered are landing, problem
(before an answer, after a miss, revealed), exam (idle, running, graded), the exams index and the bank. No
`problem-solved` shot exists: the A to E loop on o-0003 reached the reveal before it hit the key. The benchmark
pages (apple.com/education, apple.com/macbook-air, brilliant.org, linear.app, stripe.com, khanacademy.org) were
screenshotted to the scratchpad only, not the repo.

## 1. Verdict: 4 / 10

The site works and it is calm and honest. As a brand it does not exist yet. A 15-year-old who lands on it sees a
15 px bold word "Trainer", a 29 px heading and a muddy olive histogram. Nothing tells them this site is about
*competition math*, and nothing says anyone cared how it looks. This is not ugliness. It is the look of a
well-built prototype: default proportions, one generic name, no mark, no hero, and nothing visual except a data
chart that needs a caption to read. The problem page is the strongest screen, because the diagram plate and the
serif statement carry it. The landing page and the exams index are the weakest, and they are what people see
first. Four changes (a real name and wordmark, a hero built from the site's own diagrams, a larger display type
step, and a mark that is not a hamburger icon) would lift perceived quality more than any other work.

## 2. Problems, worst first

### BRAND-01 · Critical · The product has no name

- **Where:** every page. Top bar (`.wordmark`, 49×24 px, 15 px/600, `landing_desktop_light.png`), the `<title>`
  ("Original problem 1 · Trainer"), the manifest (`short_name: "Trainer"`), and the footer copy ("the Trainer
  contributors").
- **What is wrong:** "Trainer" is a common noun, not a name. It is the same weight and size as body text (15 px
  against a 15 px body), so the top-left corner, where every benchmark puts its identity, reads as a nav label. On
  a phone home screen the PWA shows "Trainer" under a blue square, next to fitness apps with the same word. It
  can't be searched, it can't be remembered, and nobody would tell a friend to try it.
- **Benchmarks:** Brilliant puts a one-word, ownable name in its own drawn wordmark, about 22 px tall, in a
  floating pill nav (`brilliant_desktop.png`). Linear uses mark plus name at about 20 px with the logo glyph
  (`linear_desktop.png`). Apple's sub-brand pages set the section name ("Education") at 21 px/600, larger than
  the 12 px global nav, so the page owns its corner.
- **Fix:** pick a short proper name that hints at competition math without using the MAA's marks. Candidates in
  the right register: *Tenths* (AMC scoring is fractional, and it also suggests practice), *Lemma*, *Mock*,
  *Ten Twelve*, *Fifteen* (AIME has 15 problems), *Boxed*. Then set it as a wordmark (BRAND-04). Use it in
  `Base.astro` (`fullTitle`, `.wordmark`), `manifest.webmanifest` (`name`, `short_name`) and the OG tags. Keep
  "AMC & AIME practice" as a descriptor next to the name, not in place of it.

### BRAND-02 · Critical · The landing page has no hero; its only visual is an unlabelled data chart

- **Where:** `/` at every width (`landing_desktop_light.png`, `landing_phone_light.png`,
  `landing_desktop_dark.png`).
- **What is wrong:** the landing is a left text column (H1 at y=80, 29 px) and, on the right, four stacked
  histograms at 460×454 px. Two of them say "no problems yet". A first-time visitor's eye goes to the only
  coloured object on the page, and that object is olive and grey hatched bars with axis labels such as "#1 #15
  #25" and "D from 0 to 10". It reads as an analytics widget, not as an invitation. The empty rows ("AMC 8 · no
  problems yet", "AMC 12 · no problems yet") tell a visitor in the first ten seconds that the site is unfinished.
  Below 1024 px the chart drops under the fold, and the page becomes text plus two buttons on a beige ground
  (`landing_phone_light.png`). On a 1440×900 screen the content ends at y≈570 and the rest is empty paper.
- **Benchmarks:** Brilliant's hero shows the *product*. A fan of real problem cards (a tiled square, a graph, an
  angle-chase figure) sits under a centred 54 px serif headline (`brilliant_desktop.png`), with no stock photos
  and no mascots. Linear puts a large, real UI screenshot under a 64 px headline. Apple Education uses full-bleed
  imagery behind 80 px-plus type. All three spend 60–100% of the first viewport on one strong visual, and all three
  show the real thing.
- **Fix:** replace the landing's right column with a **specimen hero** drawn from the site's own assets. Show one
  original problem (o-0001's square with the shaded triangle) on its light plate, with its serif statement and
  the five answer tiles set beside it, cropped like a page from a contest booklet. Static HTML only: render it
  from `PROBLEMS[0]` with the same `DiagramPlate` and statement components, marked `aria-hidden` or wrapped as a
  link to the problem, with no JS and no new images. Move `DifficultyCurve` to a second band lower on the page,
  titled "How hard is each problem?", and hide rows with zero problems there (`allCurveItems()` filtered by
  count > 0). This keeps rule C20 and adds no illustration that would replace a diagram.

### BRAND-03 · Major · Display type is one step above body, so nothing looks designed

- **Where:** landing H1 29 px/600, line height 36 (desktop) and 23 px/30 (phone). Page H1s ("Exams",
  "Problems", "2023 AMC 10A") are also 29 px. The score on the graded exam, "39 out of 150", is about 29 px
  (`exam-graded_phone_dark.png`). Letter spacing is `normal` everywhere.
- **What is wrong:** the ratio from H1 to body is 29/15 = 1.93 on desktop and 23/15 = 1.53 on phone. The
  benchmark heroes run 3.2× to 4.3× body: Brilliant 54/17, Linear 64/16, Stripe 48/18, Khan 42/16. Plex Sans
  600 at 29 px with no tracking looks like a document heading. The biggest emotional moment in the product, your
  score, is set at heading size beside a 13 px "out of 150".
- **Benchmarks:** Apple sets display type at 48–80 px with negative tracking (about −0.015em) and a line height
  near 1.05–1.1. Linear uses 64/64 with −1.4 px tracking. Brilliant sets 54/59, weight 500, −1 px.
- **Fix:** add one display step only, for the landing hero and the score. In `tokens.css` add
  `--fs-display: clamp(2.25rem, 1.2rem + 3.6vw, 3.5rem);` (36 px on phone, 56 px at 1440) with
  `--lh-display: 1.08` and `--ls-display: -0.02em`. Use it for `.landing h1` and for `[data-testid=score]`.
  Use Source Serif 4 600 for the landing H1. The serif is already loaded, it is the face the problems are set in,
  and a serif display face is what makes Brilliant read as "math" rather than "SaaS". Leave the other page H1s at
  29 px.

### BRAND-04 · Major · No mark, and the app icon reads as a menu or text-align glyph

- **Where:** `public/icons/icon-192.png`, `icon-512.png` and the maskable icon (generated by
  `scripts/gen-icons.mjs`): an accent-blue square with three white bars, the bottom one short. `favicon.ico`
  uses the same shape.
- **What is wrong:** three horizontal bars is the universal "hamburger" or "left-align" icon. On a home screen or
  in a browser tab it looks like a placeholder, and it says nothing about math or exams. The site has no mark in
  the top bar either, so the icon is the only identity, and it is the wrong one.
- **Benchmarks:** Linear's mark is one geometric glyph that also works at 16 px. Apple uses one silhouette.
  Brilliant uses a drawn wordmark. Each works in one colour at favicon size.
- **Fix:** design a geometric mark from competition-math material, one shape, legible at 16 px. Two good options:
  (a) a **bubbled answer**, a rounded square holding one filled circle among five small circle outlines, the
  answer-sheet row that every AMC student knows; (b) a **right triangle with a tick mark**, which nods to the
  diagram style already on the plates. Draw it as SVG (`public/mark.svg`, `currentColor`), use it inline at 20 px
  before the wordmark in `Base.astro`, and regenerate the PNGs from it. `gen-icons.mjs` already writes PNGs
  without dependencies, so extend its shape function or rasterise the SVG at build time.

### BRAND-05 · Major · Placeholder and internal language on first-seen pages

- **Where:** the exams index and the exam page (`exams_desktop_light.png`, `exam-idle_desktop_light.png`) open
  with a bordered "**Fixture data: answer key not verified.** Details" banner above the H1. The exams index lists
  "AMC 8: No exams here yet." and "AMC 12: No exams here yet.", which is half the grid. Problem titles read
  "Original problem 1". The read-sources line shows "My PDF (soon)". The bank shows "AMC 8 (0)", "AMC 12 (0)" and
  "Solid only (0)".
- **What is wrong:** each item alone is honest. Together, on the first two clicks, they tell a visitor "beta,
  half empty, made by engineers". Showing zero counts and "soon" makes the product look smaller than it is.
- **Benchmarks:** Apple and Linear never show an empty category on a marketing or index surface. Unshipped items
  are left out, not labelled "soon". Khan Academy hides courses that aren't ready.
- **Fix:** in production builds, hide contest columns and filter options whose count is 0 (exams index, bank
  checkboxes, curve rows) and drop "My PDF (soon)". Keep the fixture banner, since it is a correctness notice, but
  put it in the footer area or a one-line strip under the top bar rather than above the H1. Give original
  problems short descriptive titles instead of numbers ("Midpoints in a square" rather than "Original problem
  1"), the way AoPS and Brilliant name problems.

### BRAND-06 · Major · The exams index, the second page every user sees, is a sparse four-column grid of tiny buttons

- **Where:** `/exams` at 1440 (`exams_desktop_light.png`): four 29 px headings with "A" and "I" in 44 px
  outline squares, then about 460 px of empty paper above the footer.
- **What is wrong:** an exam is the core object of the product, and here it is a single letter in a small box.
  There is no year emphasis, no time or problem count, no sense of a shelf of exams.
- **Benchmarks:** Apple's compare and product grids give each object a card with a name, one key fact and a clear
  call to action. Khan's course list gives each course a row with its title and progress.
- **Fix:** one row or card per exam: "2023 AMC 10A" in 19 px/600, "25 problems · 75 min" in `--ink-2`, your best
  score if there is one ("Scored 39"), and the whole card as the link. Group by contest with a short heading, and
  leave out empty contests (BRAND-05). This needs no new tokens: `--radius-tile`, `--rule-soft` and `--paper-2`
  cover it.

### BRAND-07 · Minor · Square-cornered, flat buttons and inputs read as unstyled

- **Where:** `.btn` and `.btn-primary` have `border-radius: 2px` (measured), the answer choices have 6 px, and the
  inputs have 2 px (`--radius-input`).
- **What is wrong:** 2 px corners on a 44 px button look like the browser default to a teenager whose daily apps
  are iOS, Duolingo and Discord. It is the single strongest "default" signal after the name. Mixing 2 px buttons
  with 6 px choice tiles on the same screen also reads as unintentional (`problem_desktop_light.png`).
- **Benchmarks:** Apple uses 980 px (pill) CTAs with 8–12 px card radii. Brilliant uses full-pill buttons with a
  2–3 px bottom "lip" (`brilliant_desktop.png`). Linear uses pills for primary CTAs and 8 px for controls.
- **Fix:** in `tokens.css` set `--radius-input: 8px` and `--radius-tile: 10px`, and add `--radius-btn: 999px`
  for `.btn` in `components.css`. Keep answer-sheet bubbles as rounded squares at 8 px so they still scan as a grid.
  (Components critic owns the details; flagged here because it decides the first impression.)

### BRAND-08 · Minor · The difficulty ramp is the brand's only colour, and it reads as olive

- **Where:** the landing curve, the bank histogram and the difficulty meters (`landing_desktop_light.png`,
  `bank_laptop_light.png`). Cividis steps 1–3 (#dec958, #bcae6c, #9b9476) are hatched, so they look khaki and
  grey.
- **What is wrong:** cividis is a sound choice for accessibility, and it should stay for the data. But because it
  is the only colour on the landing page, it *becomes* the brand palette, and khaki reads as dated. The real brand
  colour, `--accent` #2d46b9, appears only on one button and the links.
- **Fix:** keep cividis inside charts. Let the accent carry the identity: the mark (BRAND-04), the hero tile
  selection state and the primary button. In the hero, show the specimen with one tile selected in the accent
  colour. That one blue moment does more for the brand than the chart.

### BRAND-09 · Polish · The top bar has no presence or rhythm

- **Where:** `.topbar` is 56 px on desktop, a paper background, and a 1 px `--rule-soft` border. The wordmark is
  at x=152 and the nav at the far right, with nothing in between.
- **Fix:** with the mark and wordmark from BRAND-01 and BRAND-04 the bar will carry itself. Additionally, set the
  wordmark at 17 px/600 with −0.01em tracking, and make the bar translucent with a backdrop blur
  (`background: color-mix(in srgb, var(--paper) 85%, transparent); backdrop-filter: saturate(180%) blur(12px)`),
  the way Apple's global nav does. That is plain CSS in `base.css`, so the CSP is untouched.

### BRAND-10 · Polish · Footer copy leads with a legal disclaimer

- **Where:** the footer on every page. The only sentence is "AMC and AIME are competitions of the Mathematical
  Association of America. This site hosts no MAA problem text."
- **Fix:** keep the disclaimer, but put the product name and a one-line promise before it ("Tenths: free AMC and
  AIME practice. No account, nothing leaves your device."). Set the disclaimer in `--ink-3` at 13 px.

## 3. Proposed system for this lens

**Name and voice.** One proper name (BRAND-01), with "AMC & AIME practice" as the descriptor. The voice is
already good (plain, second person, short sentences). Keep it.

**Wordmark.** Source Serif 4, 600, 19 px in the top bar (17 px below 640 px), tracking −0.01em, colour `--ink`.
Put the 20 px SVG mark 8 px to its left. In the hero and the OG image, use the wordmark at 2× scale.

**Mark.** One geometric glyph (bubbled answer or ticked right triangle), single colour, `currentColor` SVG,
2 px strokes at a 24 px grid, legible at 16 px. On the app icon, draw it in `--paper` on `--accent` #2d46b9 with
the 80% safe zone. Remove the three-bar icon.

**Display type.**

| Token | Value | Use |
|---|---|---|
| `--fs-display` | `clamp(2.25rem, 1.2rem + 3.6vw, 3.5rem)` (36 to 56 px) | landing H1, exam score |
| `--lh-display` | 1.08 | |
| `--ls-display` | −0.02em | |
| face | Source Serif 4 600 (already self-hosted) | landing H1 only; UI stays Plex Sans |

The ratio from display to body becomes 2.4× on phone and 3.7× on desktop, inside the 3–4× benchmark band.

**Imagery rule.** The site's own math is its imagery: diagram plates, KaTeX statements and answer tiles, shown as
crisp specimens. No stock photos, no AI illustrations, no mascots, and nothing that stands in for a problem's
diagram. Decoration is limited to geometric line work in `--rule-soft` (for example a faint dot grid of 1 px dots
on a 24 px pitch behind the hero specimen, done as a CSS `radial-gradient` background). It is static, takes no
JS, and is hidden under `prefers-reduced-transparency`/print.

**Landing structure (top to bottom).**
1. Top bar: mark, wordmark, nav.
2. Hero, about 70% of the first viewport on desktop. Left: display H1 (for example "Practice past AMC and AIME
   exams. Graded and timed, on this device."), one lede sentence, a pill primary CTA and a secondary CTA. Right:
   the problem specimen (plate, statement and tiles, one tile in the accent colour). Below 1024 px the specimen
   moves under the CTAs at full width, cropped to the plate and three tiles.
3. Three feature rows, each with a small diagram-style line icon (score sheet, rework arrow, device), replacing
   the ruled list.
4. "How hard is each problem?" band with the difficulty curve, non-empty rows only.
5. Footer with name, promise and disclaimer.

**Shape.** Pill CTAs, 8 px controls, 10 px cards (BRAND-07).

**Colour roles.** `--accent` is the brand colour and appears in the mark, the primary CTA and the selected
state. Cividis is used only for data.

All of this respects C20 (plates stay light), build-time KaTeX, the hash-based CSP (no runtime styles; the hero is
static markup), WCAG 2.2 AA (the accent #2d46b9 on paper is about 7.5:1, and paper on the accent passes for the
icon), the 35 KB JS budget (no JS added) and self-hosted fonts (no new faces).

## 4. Keep

- **The diagram plates and the serif statement.** The problem page (`problem_desktop_light.png`,
  `problem_phone_dark.png`) already looks like a real contest booklet, and the light plate in dark mode is
  handsome. This is the brand's best asset. Put it on the landing page.
- **The answer tiles with letter chips.** They are clear and recognisable, and they look like an answer sheet.
  Use them in the hero.
- **The calm, ad-free, account-free tone** and the plain copy ("Your answers stay on this device. There is no
  account and nothing to sign up for."). That trust message is a selling point, so give it a feature row.
- **The answer-sheet grid in exam mode** (`exam-running_phone_light.png`). It is dense, fast and exactly what a
  competitor expects.
- **The results grid with ✓ / ✕ / – cells** and the "Rework my misses" CTA. Keep the structure and give the
  score display type.
- **The colour-blind-safe correct and wrong pair (blue and orange) and cividis for data.** Keep them; they
  just shouldn't be the identity.
- **The restraint.** Nothing here needs more colour or motion. It needs a name, a face and one confident visual.
