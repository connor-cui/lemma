# Visual critique: typography

Lens: typefaces, scale and ratios, weights, line length and leading, math against text, numerals, small text, hierarchy built from type.
Build served from `apps/web/dist` with wrangler on 127.0.0.1:4810. Measured with Playwright (computed styles, `document.fonts`, a size and weight count of every text node in `main`) at 390×844, 768×1024, 1280×800 and 1440×900, light and dark. States covered: problem idle, after a miss, solved, AIME integer entry, exam idle, running, confirm and graded, the bank, home, About/difficulty.
Screenshots: `docs/reviews/visual/shots/typography/<page>-<device>-<scheme>.png`. Benchmarks were measured live on 2026-11-18 (apple.com/iphone, /education, /macbook-air, stripe.com, linear.app, brilliant.org, khanacademy.org). The benchmark screenshots stay in the scratchpad and are not committed.

## 1. Verdict: 5/10

The fundamentals are sound, and they're better than most hobby sites. The faces are chosen well (IBM Plex Sans for UI, Source Serif 4 for statements, KaTeX for math). The statement column has a real measure (about 66 characters) and generous leading (18/28 on phones, 19/30 on desktops). KaTeX is sized so its x-height matches the serif. Everything above the statement, though, reads as a well-made documentation page and not as a product. The scale is timid: the largest text on any page, including the home hero, is 29 px, which makes it 1.9× the body size. Apple's ratio is 4.7× (80 over 17), Linear's 4× and Brilliant's 3×. The top step of the scale (`--fs-37`) is never used. Nearly everything is either 15/400 or 15/600, so weight does all the work, and 600 is spread so widely (208 bold nodes on a running exam sheet) that it stops meaning anything. Small text (13 px, plus 11 and 12 px in charts) is the most common size on the bank, and headings use default tracking at every size. This is why the user's "still bad" sounds right without anything looking broken: nothing is wrong, but nothing is emphasised either.

## 2. Problems, worst first

### TYPO-01 · Critical · The scale has no top. Headings and the hero are document-sized
- **Where:** every page, all devices. `home-laptop-light.png`, `home-phone-light.png`, `exam-graded-laptop-light.png`, `bank-laptop-light.png`.
- **Measured:** h1 is 23/30 on phones and 29/36 from 1024 px (base.css:36–57). The home hero "Your AMC practice, organized" uses that same 29 px h1 as "Problems" or "2023 AMC 10A", so the landing page has no display size at all. h2 is 19 or 23 and h3 is 17 or 19, so neighbouring levels differ by only 1.2×. The h1:body ratio is 1.93 on desktops and 1.53 on phones. `--fs-37` exists in tokens.css and is referenced nowhere.
- **Benchmarks (measured):** Apple iPhone h1 80/84, section h2 56/60, sub-heads 28/32, body 17/25. Apple Education h2 64/68 on desktops and 40/44 on phones. Linear h1 64/64 and h2 48/48 on desktops, 38 and 24 on phones. Brilliant h1 54/59 (36 on phones), h2 44 (32 on phones), body 18/27. Khan h1 42/46. Every one of them has a display step at least 2× its page h1 for the landing hero, and a page-title step of 32–48 px on desktops.
- **Fix:** add display and title steps and use them by role (full scale in §3). In base.css set `h1` to `--fs-title` (28/34 phone, 40/46 from 1024). Give the home hero its own `.display` class (36/40 phone, 56/60 from 1024). Bring h2 up to 21/28 and 24/32 so the levels step about 1.25× apart, then 1.6× at the top.

### TYPO-02 · Critical · The result score, the emotional peak, is set like a heading
- **Where:** exam graded, all devices. `exam-graded-laptop-light.png`.
- **Measured:** `.score` "36" is 29/36/600 (components.css:681), the same size as the h1 directly above it. "out of 150" is 13 px. The summary line "Answered 5, correct 1, blank 20" is 15/400. The number a student came for doesn't win the page.
- **Benchmarks:** Apple's spec and stats blocks ("Up to 22 hours") set the number at 48–80 px semibold with tight tracking and a 17–21 px label. Duolingo and Brilliant result screens make the score the largest object on screen.
- **Fix:** `.score { font-size: 72px; line-height: 72px; letter-spacing: -0.03em; font-weight: 600; font-variant-numeric: tabular-nums; }` from 1024, and 56/56 on phones. Set the "out of 150" span to 21/28, 400, `--ink-2`, baseline-aligned. Set the summary to 17/26.

### TYPO-03 · Major · Weight is used as the only hierarchy tool, and 600 is everywhere
- **Where:** exam sheet (`exam-running-laptop-light.png`), graded list, bank, problem aside.
- **Measured:** only Plex Sans 400 and 600 are loaded. On a running exam, 208 text nodes are 15/600: every row number, every A–E tile letter, the "–" blank glyph, the timer and the button. On the graded list, "– Blank" is bold 20 times in a row. In the problem aside, "Your answer" (legend), the A–E letter chips, the Submit and Hint buttons and the result line are all 600. On the AIME page, "Your answer" and "A whole number from 0 to 999" are stacked bold labels (`p2-aime-phone-dark.png`).
- **Benchmarks:** Linear works in 400, 510 and 590 (a variable font with in-between weights) and keeps 590 for small headings. Apple uses 400 for text and 600 for headings and the price or CTA, and nothing in between is bold. Stripe sets even its headlines at 300 and builds hierarchy from size.
- **Fix:** load `@fontsource/ibm-plex-sans/latin-500.css` in `layouts/Base.astro` (about 18 KB woff2; fonts are not counted in the JS budget). Then assign weights by role: 400 for running text and status words ("Blank", "Incorrect" stays 500 only for colour-coded status), 500 for labels, legends, tile letters, row numbers, table heads and nav, and 600 for h1–h3, the primary button, the score and the timer. Demote the second AIME label to `.field-hint` style (15/400 `--ink-2`).

### TYPO-04 · Major · Small text dominates. 13 px is the most common size, and charts go to 11 px
- **Where:** bank (366 of about 480 text nodes are 13 px), problem page (breadcrumb, attribution, figure links and keyboard hint are all 13), home chart, difficulty page, pacing chart.
- **Measured:** `.curve-tick2` is 11 px and the narrow-layout labels are 12 px (components.css:148–169). Kbd keys are 11.96 px mono. The pacing chart's axis title "Problem number" sits about 2 px under the 10/15 tick labels at 1280 (`exam-graded-laptop-light.png`, x≈1000–1100, y≈665–677). In the bank, Topics, Difficulty, "about AMC 10 #1" and "From your copy" are all 13/400, so each row is one grey band with a blue title.
- **Benchmarks:** Apple keeps 12 px for the global nav and legal footer only, and content never goes below 14 (measured paragraphs are 14/20 minimum). Linear's dense app-style lists use 13–14 with 500 weight for the primary cell. Khan's smallest content text is 14.
- **Fix:** set a floor of 14 px for content and 12 px for chart ticks, with 13 px kept only for legal and attribution. Move bank cells to 14/20, and set the problem title cell to 15/500 (not 600). Raise `.curve-tick2` and the narrow labels to 12 px. Leave at least 6 px between tick labels and the axis title in `PacingChart.tsx` (move the title down 8 px or drop it into the caption).

### TYPO-05 · Major · The body size is 15 px, below every benchmark
- **Where:** global (`body { font-size: var(--fs-15); line-height: 22px }`, base.css:23).
- **Measured:** UI text, explanatory paragraphs, home feature rows, difficulty page prose and table cells are all 15/22. At 390 px this reads small next to the 18 px statement. On desktops the home feature list ("Every exam gets its official score…") reads like fine print under a 17 px lede.
- **Benchmarks:** Apple 17/25, Brilliant 16/24 (18/27 for lede), Linear 15–16/24, Stripe 16. Linear's 15 is offset by Inter's large x-height and tighter tracking. Plex Sans's x-height (about 0.516) is close to Inter's (about 0.546), so 15 Plex reads smaller.
- **Fix:** `--fs-body: 16px; --lh-body: 24px` on phones and 17/26 from 1024 for prose blocks (`.prose`, the home list, About pages). Keep dense UI (sheet, bank rows) at 15 or 14 explicitly.

### TYPO-06 · Major · No tracking anywhere, and Plex Sans looks loose and dated at display sizes
- **Where:** all headings. `letter-spacing: normal` on every measured element.
- **Measured:** h1 at 29 px and h2 at 23 px both have 0 tracking.
- **Benchmarks:** Apple 80 px −1.2 px (−0.015 em), 56 px −0.28 px, body 17 px −0.374 px (−0.022 em, SF Pro Text's own optical tracking). Linear 64 px −1.41 px (−0.022 em), 48 px −0.022 em, 20 px −0.012 em. Brilliant 54 px −1 px (−0.019 em). Stripe 48 px −0.02 em. All of them tighten above about 20 px.
- **Fix:** in base.css, `h1, .display, .score { letter-spacing: -0.02em }` and `h2 { letter-spacing: -0.012em }`, and set h3 and below to 0. Plex Sans has no optical sizes, so this does the job an optical size would.

### TYPO-07 · Minor · Faux bold from `<strong>` inside 400 and 600 text
- **Where:** exam page source list ("Paper.", "My PDF.", "A web page."), the fixture banner and "Filters" in the bank are 700. On the solved problem, "Answer **(B)**" inside a 600 line computes to **900** (ResultsView.tsx:433, BankFilter.tsx:281, StorageStatus.tsx:117).
- **Measured:** `document.fonts` shows only Plex Sans 400 and 600 loaded, so Chrome synthesises 700 and 900 by smearing outlines. The result is blurrier, wider glyphs that don't match the real 600.
- **Fix:** add `strong, b { font-weight: 600 }` to base.css. Inside already-600 contexts use `strong { font-weight: inherit }`, or drop the `<strong>`.

### TYPO-08 · Minor · Links are underlined everywhere, which makes the type look busy and dated
- **Where:** breadcrumb (13 px, two underlined links), attribution, figure "Enlarge figure 1", "Choose an answer ↓", "Show answer without trying", "Try this problem again from the start", footer.
- **Measured:** on the problem page's first screen at 1280 there are 7 underlined accent runs in 4 different sizes (13, 13, 15, 15…). Underline offset is 2 px and thickness 1 px, so the underline cuts descenders in "Original problems" and "Enlarge figure".
- **Benchmarks:** Apple underlines only inline links in body copy, and only on hover. Nav, breadcrumbs ("Apple > iPhone") and footer are plain `--ink-2` text. Linear and Stripe do the same.
- **Fix:** for `.breadcrumb a, .footer a, .topnav a`, use `text-decoration: none; color: var(--ink-2)` and underline on hover/focus (WCAG is still met: they are in nav landmarks and not inline in prose). For in-prose links, use `text-underline-offset: 0.2em; text-decoration-skip-ink: auto; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent)` (a CSS file, not inline, so the CSP holds). Action links such as "Show answer without trying" should become quiet buttons, which is in the components lens.

### TYPO-09 · Minor · The wordmark is just nav text in bold
- **Where:** top bar, all pages. "Trainer" is 15/22/600, the same size as the nav items beside it.
- **Benchmarks:** Apple's nav is 12 px with a 17 px mark. Linear and Stripe set custom wordmarks. Even a type-only wordmark is usually 2–4 px larger than the nav, with tighter tracking.
- **Fix:** `.wordmark { font-size: 17px; letter-spacing: -0.01em; font-weight: 600 }` (19 px from 1024). The first-impression critic owns the name and mark.

### TYPO-10 · Minor · Global `tabular-nums` in running text
- **Where:** `body { font-variant-numeric: tabular-nums }` (base.css:24), so it applies to headings ("Original problem 1", "2023 AMC 10A") and prose ("from 0 to 999", "6 per correct answer, 1.5 per blank").
- **Measured:** tabular "1" gets a full figure width, so "2023 AMC 10A" and "1:14:58" have visible holes around the 1s.
- **Fix:** remove it from `body` and set it on `.num, td, th, .sheet, .sheet-timer, .score, .breadcrumb + time, [data-testid=answered-count]`. Headings get proportional figures.

### TYPO-11 · Minor · Mismatched heading line-heights
- **Where:** exam sheet h2 "Answer sheet" computes to 17px/30px (desktop): the font size is overridden to 17 but the h2 line-height of 30 px is kept (ratio 1.76). Breadcrumb and attribution are 13/22 (1.69), while `.label` is 13/18 (1.38).
- **Fix:** pair every size token with its line-height token (§3) and never set one without the other, e.g. `font: var(--t-h3)` shorthand tokens in tokens.css.

### TYPO-12 · Polish · Three faces in one answer choice
- **Where:** each choice row (`p1-idle-laptop-light.png`): letter chip in Plex Sans 15/600, value in KaTeX (Computer Modern), and the row's font family is Source Serif. The "27/2" display fraction stands 2 lines tall next to single-line values, so its numerator sits above the chip's letter.
- **Fix:** chip letter at 15/500 Plex (TYPO-03). Render choice fractions with `\tfrac` or in text style at build time (render package), so values share one baseline. KaTeX caps run about 12% taller than Source Serif caps at 1.1 em ("ABCD" against "Square"). This is acceptable; don't shrink KaTeX, because x-height matching matters more (see Keep).

### TYPO-13 · Polish · The keyboard hint and meta rows are fussy
- **Where:** "Keys here: [A]–[E] choose · [Enter] submit · [H] hint", 13 px with 11.96 px mono kbd. This puts four type treatments in one line.
- **Fix:** kbd in Plex Sans 12/500 (not mono), `--ink-2`, with a 1 px `--rule-soft` border. Show it only for `(pointer: fine)`.

## 3. Proposed type system

Faces stay self-hosted: IBM Plex Sans 400/**500**/600 (add 500), Source Serif 4 400 + 400 italic + 600 (statements, hints, solutions), IBM Plex Mono 400 (transfer code only), and build-time KaTeX at 1.1 em.

| Token (font / line-height / weight / tracking) | Phone (<640) | Tablet (640–1023) | Desktop (≥1024) | Used for |
|---|---|---|---|---|
| `--t-display` | 36/40 · 600 · −0.022em | 44/48 | 56/60 | Home hero only |
| `--t-score` | 56/56 · 600 · −0.03em, tabular | 64/64 | 72/72 | Exam score, big stats |
| `--t-title` (h1) | 28/34 · 600 · −0.02em | 32/38 | 40/46 | Page titles |
| `--t-h2` | 21/28 · 600 · −0.012em | 22/30 | 24/32 | Section heads |
| `--t-h3` | 17/24 · 600 · 0 | 17/24 | 19/26 | Sub-heads, dialog titles |
| `--t-lede` | 19/28 · 400 | 19/28 | 21/32 | Home and page intro lines |
| `--t-statement` (serif) | 18/28 · 400 | 18/28 | 20/32 | Problem, hint, solution text (measure 64ch stays) |
| `--t-body` | 16/24 · 400 | 16/24 | 17/26 (prose), 16/24 (UI) | Paragraphs, lists, form text |
| `--t-ui` | 15/22 · 400 or 500 | 15/22 | 15/22 | Buttons (600 for primary), sheet tiles (500), nav (500 when current) |
| `--t-small` | 14/20 · 400 | 14/20 | 14/20 | Bank cells, field hints, meta |
| `--t-caption` | 13/18 · 400 · `--ink-2` | 13/18 | 13/18 | Attribution, legal, footer |
| `--t-tick` | 12/16 · 400 · tabular | 12/16 | 12/16 | Chart ticks only (floor) |
| `--t-overline` | 12/16 · 500 · +0.06em · uppercase | same | same | Optional: "YOUR ANSWER", "PACING" labels in place of bold 15 px legends |

Rules:
- **Ratios:** about 1.25 between body levels (14 → 16/17 → 21 → 24), widening to about 1.6 at the top (24 → 40 → 56). Desktop display:body is 3.3×, inside the Brilliant–Linear range.
- **Weights:** 400 text, 500 labels and controls, 600 headings and the primary action. Never 700 (no file is loaded); `strong { font-weight: 600 }`.
- **Tracking:** −0.02 em at 28 px and up, −0.012 em for 21–24, 0 below. Overlines get +0.06 em.
- **Numerals:** proportional by default. Tabular on tables, the timer, the score, sheet rows and counts.
- **Line length:** statement and prose at `--measure` (64ch). Home lede max 34rem (about 60ch at 21 px).
- **Leading:** text 1.5–1.6, headings 1.1–1.2, display and score 1.0–1.07. Always set as a pair with the size.
- **Dark mode:** the same sizes. Bump body to `font-weight: 400` with `-webkit-font-smoothing: antialiased` on macOS only if halation shows. The Source Serif 400 measured fine on #15161A (`p2-aime-phone-dark.png`).
- **Implementation:** replace `--fs-13 … --fs-37` in `apps/web/src/styles/tokens.css` with the role tokens above (size and line-height pairs, overridden in the existing 640 and 1024 media blocks). Map h1–h3, `.score`, `.display`, `.lede` in `base.css`. Sweep the literals 11, 12 and 13 px in `components.css` (lines 148–169, 763) onto `--t-tick` and `--t-caption`. Add the Plex 500 import in `layouts/Base.astro`.

## 4. Keep

- **The face pairing:** humanist sans for UI, a text serif for mathematics prose, KaTeX for math. It's the right call for a competition-math product and already looks like a printed contest booklet.
- **KaTeX at 1.1 em against Source Serif 4:** x-heights match (about 0.474 em against 0.475 em). Inline math sits in the line without jumping the leading (`p1-idle-phone-light.png`).
- **The statement column:** 18/28 on phones and 19/30 on desktops, capped at 64ch (about 66 characters per line measured). Display math is centred with room around it. Keep it, and scale it to 20/32 on desktops as above.
- **`font-display: optional` with preload for the statement serif:** no late swap and no layout shift.
- **Tabular figures on the sheet, timer and tables:** keep them there and only remove the global default.
- **Self-hosted, latin-subset fonts with system fallbacks in the stacks.**
- **The restraint principle (no shadows or gradients, type and rules carry structure):** it suits this audience. It just needs a real scale and weights to carry that structure, which it doesn't have yet.
