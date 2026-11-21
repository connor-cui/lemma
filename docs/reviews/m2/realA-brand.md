# Visual critique, real library, round A: first impression and brand

Date 2026-11-19. Lens: first impression and brand (what a 14–18-year-old competition student feels in the first 10 seconds; trust, calm, modernity; what reads as "unfinished" or "default").
Build: `apps/web/dist` as delivered, served by wrangler on 127.0.0.1:5250, driven by one headless Chromium (Playwright) at 390×844, 768×1024, 1280×800 and 1440×900, light and dark. Numbers come from `getBoundingClientRect` / `getComputedStyle` in the live page or from greps of `dist/client`.
Screenshots: `docs/reviews/m2/shots/realA-brand/` (`<page>-<width>-<scheme>[-full|-running|-untimed].png`).
Benchmarks: the measured screenshots of apple.com/education, brilliant.org, linear.app, stripe.com and khanacademy.org from the earlier brand panel (`docs/reviews/visual/critic-brand.md`). I took no new benchmark captures because the machine has 6 GB of RAM. Offline and the service worker are out of scope.

## 1. Verdict: 6/10

The visual identity is good and has survived the jump to 16,8xx real problems. The serif wordmark, the right-triangle mark, the warm paper ground, the ink pill CTAs and the light diagram plates look calm and grown-up in both themes. Real AMC, AIME, AHSME and IMO statements look like a clean booklet page. An AMC exam start page that lists all 25 questions next to a "Take this exam" card is the best page on the site.

The brand's *story* has not caught up with the product, though, and that is what a student notices first.
- **Stale promise:** the landing, the OG card, the meta descriptions, the footer and `/about/sources` all still describe the M1 product: "Past AMC and AIME exams", "Work from your own copy", "This site doesn't host past AMC or AIME problems", and a fixture "ORIGINAL PROBLEM 1" as the hero specimen. The site now hosts 16,816 real problems from AMC 8 to IMO plus ten tournaments, and none of that appears anywhere on the landing.
- **Untrustworthy details:** some pages contradict each other or look broken. IMO, USAMO and USAJMO start pages leave the left 60 % blank (139 exams). The exams index has 221 collapsed decade groups with no disclosure marker. The footer credits only MAA and IMO on pages showing HMMT or PUMaC problems. Problem counts differ by surface (16816, 15860, 4395).

None of this needs new visual design. It needs the words and four templates to tell the truth about the library. That is why the score is 6 rather than 8.

## 2. Problems, worst first

### BRAND-RA-01 · Critical · The site says it doesn't host the problems it hosts
- **Where:** `/about/sources` (`about-sources-1280-light.png`), reached from the footer ("Where to get the problems") and from the landing's "How it works with your own copy ›". Also `/` lede, `/exams` lede, `/problems` lede, and the exam card note "Keep your paper or PDF open beside this sheet".
- **Measured:**
  - `/about/sources` lede: "This site doesn't host past AMC or AIME problems. You read them from your own copy and enter answers here."
  - Landing lede (`/`, y = 452 at 1280): "Work from your own copy, on paper or a PDF."
  - `/problems` lede: "Past AMC and AIME problems to read from your own copy, plus originals shown here."
  - `/exams` lede: "Take any past exam from your own copy: paper, a PDF, or another site."
  - Meanwhile 1,060 of 1,268 exam cards say "Problems on screen", every `/p/<id>` shows the full statement, and `/exams/amc10/2023a` prints all 25 questions directly under the card that tells you to "Keep your paper or PDF open beside this sheet".
- **Why it matters for brand:** a student who reads the About page and then sees the problem on screen concludes either that the site is out of date or that it doesn't know what it is. Both kill trust in the first minute. This is the one thing on the site that reads as "unfinished".
- **Benchmark:** Khan Academy and Brilliant state what you get in one sentence, and the page under it proves the sentence (Brilliant's hero shows real problem cards under its headline; `critic-brand.md` §BRAND-02).
- **Fix:**
  - `apps/web/src/lib/site.ts`: `SITE_DESCRIPTOR = 'Contest math practice'`; `SITE_PROMISE = 'Free contest math practice. No account; your answers stay on this device.'`; `SITE_DESCRIPTION = '16,000+ past problems from AMC 8 to the IMO, with timed, graded mock exams. No account.'`
  - `apps/web/src/pages/index.astro` lede: "Every AMC 8, 10 and 12, AIME and AHSME since 1950, plus USAMO, IMO and ten college tournaments. Read them here, take a timed mock exam, and see what to rework. No account; your answers stay on this device."
  - `apps/web/src/pages/about/sources.astro`: rewrite the lede to "Most problems are shown here, with credit to their source. For the few exams we can't show, here is where to get a copy." Keep the paper and PDF section as the fallback.
  - `apps/web/src/pages/problems/index.astro` and `exams/index.astro` ledes: drop "from your own copy". Make the exam-card note conditional: show "Keep your paper or PDF open beside this sheet" only when the exam has no on-screen text.

### BRAND-RA-02 · Major · The landing undersells a 16,816-problem library as "AMC and AIME" with a fixture problem
- **Where:** `/` at every width (`landing-1280-light-full.png`, `landing-390-dark-full.png`, `landing-1440-light.png`); `og.png`.
- **Measured:**
  - Overline "AMC & AIME PRACTICE".
  - H1 (56/60 Source Serif 600 at 1280): "Past AMC and AIME exams, graded and timed."
  - The specimen is labelled "ORIGINAL PROBLEM 1", a fixture problem (o-0001), and is the only problem on the page.
  - Closing band: "Pick a past AMC or AIME".
  - There are zero numbers on the landing: no problem count, no exam count, no year span.
  - The OG card (`dist/client/og.png`) says "Past AMC & AIME exams, graded and timed." with the same fixture figure.
  - The library has 19 contests: AMC 8 (647), AMC 10 (1307), AMC 12 (1313), AIME (1057), USAJMO, USAMO, IMO, AJHSME, AHSME (1751), HMMT (3413), PUMaC (1608), SMT, BMT, CMIMC, CMM, CMWMC, DMM, MMATHS and GiM.
- **What a student feels:** "an AMC answer sheet tool with one sample problem". Nothing says "this is where every past contest lives", which is the real draw and the thing amctrainer.com and AoPS Alcumus can't match on breadth.
- **Benchmark:** Apple and Stripe lead with one hard number in the hero area ("2 million+ businesses"). Brilliant's hero is a fan of real problem cards. Linear shows the real product UI under a 64 px headline.
- **Fix** (`apps/web/src/pages/index.astro`, `apps/web/src/components/Specimen.astro`, `scripts/gen-og` or wherever `og.png` is drawn):
  - H1: "Every past contest problem, graded and timed." (or "16,000 contest problems. One calm place to practise."). Overline: "AMC · AIME · USAMO · IMO · HMMT and more".
  - Add a proof row under the CTAs, using the existing `t-small` / `--ink-2` tokens with tabular figures: **16,816** problems · **1,268** exams · **1950–2026** · 19 contests. Compute the numbers from `meta.json` at build time, not by hand.
  - Specimen: a real, famous, figure-bearing contest problem. Its overline names it ("2013 AMC 8 #22", "2005 AMC 12B #5" or another rights-cleared one), its attribution sits under the card, and "Try this problem ›" links to it. Keep (A) selected only if it's not the key.
  - Below the feature cards, add a band with a contest strip: 19 contest names as quiet links to `/exams#<contest>`, each with its count. The exams index already has the data.
  - Regenerate `og.png` with the new H1 and a real problem figure.

### BRAND-RA-03 · Major · Proof-exam start pages are 60 % empty (139 exams)
- **Where:** `/exams/imo/2023`, `/exams/usamo/2019` at 1280 (`imo-2023-1280-light.png`); every IMO (67), USAMO (55) and USAJMO (17) exam.
- **Measured:**
  - `docH` = 951 at 1280×800. The left column (x 80–816) is empty from y = 236 to the footer.
  - The six statements are in the HTML but inside `<template data-astro-template>`, so they only appear after "Start Day 1" or "Work untimed" (`imo-2023-1280-untimed.png`).
  - The sources line still says "Read problems: **On this page**", which is untrue on this page.
  - The AMC and AIME start pages, by contrast, list every question before you start (`amc10-2023a-1280-light.png`).
- **Why it matters for brand:** the IMO is the most aspirational page on the site, the one a strong student opens first to see if the site is serious, and it looks like a page that failed to load.
- **Benchmark:** Apple never ships an index or product page with a blank half. Unshipped content is left out, not shown as empty space (`critic-brand.md` §BRAND-05).
- **Fix:** `apps/web/src/pages/exams/[contest]/[exam].astro`: render the same "Questions" list for proof exams that AMC exams get (Day 1: P1–P3, Day 2: P4–P6 as two `h3` groups, statements via `ProblemStatement`, no answer field), and keep the template only for the running view. If the list must stay hidden before Start, put the problem list (titles plus the first line of each statement) in the left column and change "On this page" to "After you start".

### BRAND-RA-04 · Major · Four exam templates; two of them look like placeholders
- **Where:**
  - `/exams/ahsme/1985` (`ahsme-1985-1280-light.png`): 64 AHSME and AJHSME exams.
  - `/exams/hmmt/2023-february-geometry` (`hmmt-2023-geo-1280-light.png`): 859 tournament rounds.
  - `/exams/amc10/2025b` (`amc10-2025b-1280-light.png`): 51 AMC, AIME and AMC 8 exams without text.
- **Measured:**
  - **AHSME:**
    - The page opens with the sentence "Timed, scored runs of this exam aren't available yet." This is the only place on the site that says "not available yet".
    - Under it are 30 bare underlined links "1985 AHSME #1" … "#30" in Plex 16 px with no statement preview, even though every one of those problems has a full `/p` page with text (`p-ahsme-1985-1-390-light.png`).
    - The sources line says "Read problems: Paper" only.
  - **Tournament rounds:**
    - No "Take this exam" card, and no timer even though the meta says "60 minutes".
    - Each problem has its own answer box with the hint "* Type your answer; it stays on this device. Check it against the solution on AoPS." on an HMMT problem whose solution link goes to HMMT, not AoPS (string in `apps/web/src/lib/formats.ts:20`; the same text shows on DMM in `/shuffle`, `shuffle-390-dark.png`).
    - The meta line drops the "©" credit that AMC pages carry.
  - **No-text AMC exams:** a bare 25-row bubble sheet. This one is fine, and it is the honest version.
- **Why it matters for brand:** one product should have one exam page. "Not available yet" and "Check on AoPS" for a non-AoPS source read as leftovers.
- **Fix:**
  - `apps/web/src/pages/exams/[contest]/[exam].astro`: for AHSME and AJHSME, show the question list with statements exactly like AMC 10 (the text exists). Drop "aren't available yet". Say "Untimed: each problem is graded on its own page" in the aside card, in the place where "Take this exam" sits elsewhere.
  - Tournament rounds: give them the same aside card with "Start 60-minute round" and "Work untimed", even if both only start a timer over the inline answer boxes.
  - `apps/web/src/lib/formats.ts:20`: make the hint source-aware ("Check it against the official solutions" for tournament sources, "on AoPS" only when `source === 'aops'`).
  - Add "© HMMT" / "© PUMaC" and so on to the meta line, the way "© MAA" appears on AMC pages.

### BRAND-RA-05 · Major · Footer credit is wrong on 10,000 tournament problems
- **Where:** footer on every page (`landing-1280-light-full.png`, `404-1280-light.png`, `hmmt-2023-geo-*`).
- **Measured:**
  - Footer legal line: "AMC, AIME, USAMO and USAJMO are competitions of the Mathematical Association of America. Contest problems shown here are © MAA (IMO problems © IMO), from the AoPS Wiki." (`apps/web/src/layouts/Base.astro:161`).
  - HMMT, PUMaC, SMT, BMT, CMIMC, CMM, CMWMC, DMM, MMATHS and GiM account for about 9,600 of 16,816 problems (16,816 minus the 7,200 MAA and IMO problems in the bank counts), and those come "from the official problem set", not the AoPS Wiki.
  - The footer promise also says "Free AMC and AIME practice".
- **Why it matters for brand:** credit is part of trust for a site that shows other people's problems. Tournament organisers will look at exactly this line.
- **Fix:** `Base.astro:161`: "Problems are © their contests: MAA (AMC, AIME, AHSME, USAMO, USAJMO), IMO, and the tournaments named on each page. Each problem links to its source." `SITE_PROMISE` as in RA-01.

### BRAND-RA-06 · Major · The exams index looks unfinished: 221 decade groups with no disclosure marker
- **Where:** `/exams` at every width (`exams-1280-light-full.png`, `exams-390-light.png`).
- **Measured:**
  - There are 237 `details.exam-decade`, 221 of them closed.
  - `summary` has `display:flex` (`apps/web/src/styles/m2.css:1027`). That suppresses the `::marker` in Chromium, and no `::before` or `::after` replaces it.
  - The result is "2010–2019 10 exams" in grey 18 px with no chevron, no card and no underline. It reads as a heading over nothing, so 80 % of the archive looks missing.
  - "1999 1 exams" appears 102 times (singular is wrong).
  - At 390 the contest pill row overflows the page (`docW` = 1622 at 390, also LAYOUT-RA-01), and "AMC 8", "AMC 10" and "AMC 12" wrap inside their pills.
  - Page height is 26,813 px at 1280.
- **Benchmark:** Apple's support and product archives use a chevron row with a hairline and a count (for example "Mac models ›"). Linear's collapsed groups show a rotating caret at 12 px plus a count pill.
- **Fix:**
  - `apps/web/src/styles/m2.css`: `.exam-decade > summary::before { content: ""; width: 8px; height: 8px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(-45deg); margin-right: var(--sp-2); transition: transform var(--dur-1) } .exam-decade[open] > summary::before { transform: rotate(45deg) } .exam-decade > summary { border-top: 1px solid var(--line); padding-block: var(--sp-3) }`. Static CSS keeps it CSP-safe, and reduced motion is honoured through the existing duration token.
  - `apps/web/src/pages/exams/index.astro`: pluralise the count ("1 exam"). Replace the 19-pill row with grouped jumps, as in LAYOUT-RA-01.

### BRAND-RA-07 · Minor · Numbers disagree across surfaces
- **Where:** `/problems` "16816 problems"; `/shuffle` "Filters 15860 problems" and "1 of 15860 this round"; every `/p` difficulty chart "All problems · 4395" (`p-amc8-2013-22-390-light.png`, `p-imo-2023-1-1280-light.png`); 6,664 static `/p` pages.
- **What's wrong:** a student sees three different "all problems" totals in three clicks, and none of them uses a thousands separator. That reads as sloppy rather than precise.
- **Fix:**
  - Format every count with `Intl.NumberFormat('en-US')`, which is build-time in Astro (`apps/web/src/lib/bank.ts`, `apps/web/src/pages/shuffle.astro`, `apps/web/src/components/DifficultyCurve.astro`).
  - Rename the curve's row from "All problems" to "Rated problems" (`DifficultyCurve.astro:58`).
  - In Shuffle, say why the pool is smaller: "15,860 with an answer you can check".

### BRAND-RA-08 · Minor · Problem pages: empty "Topics" and a faint difficulty meter on the most aspirational problems
- **Where:** `/p/imo-2023-1` (`p-imo-2023-1-1280-light.png`); `/p/amc8-2013-22`; `/problems` rows (`problems-1280-light.png`).
- **Measured:**
  - "ABOUT THIS PROBLEM › Topics" renders the label with an empty value.
  - The bank's first 10 rows show an empty TOPICS column (444 px wide) apart from "· figure", which has a stray leading dot.
  - On IMO #1 the five-step meter for "D ≈ 8.5" is drawn with no filled steps visible at 1280 (the bars sit at about 1.1:1 against the ground).
  - The right 44 % of the desktop problem page is empty (also LAYOUT-RA).
- **Fix:**
  - `apps/web/src/pages/p/[slug].astro`: omit the Topics `dt`/`dd` when it is empty.
  - `apps/web/src/islands/BankFilter.tsx`: hide the Topics column when no visible row has topics, and drop the leading "· ".
  - Check that the meter fill for D ≥ 8 uses the top ramp step (`visual-spec` §2.3.5).

### BRAND-RA-09 · Polish · Shared problems arrive under another name without saying so
- **Where:** `/p/amc10-2005b-8` → 301 → "2005 AMC 12B #5" (`p-amc10-2005b-8-1280-light.png`).
- **What's wrong:** a student who clicked "2005 AMC 10B #8" lands on a page titled AMC 12B #5 with no "Also 2005 AMC 10B #8" line, so it looks like a wrong link.
- **Fix:** add "Also 2005 AMC 10B #8" in the `problem-meta` line under the H1 in `apps/web/src/pages/p/[slug].astro`, using the equivalents in `equivalents.json`.

### BRAND-RA-10 · Polish · "Labels are small" on a figure with no labels
- **Where:** `/p/amc8-2013-22` at 390 (`p-amc8-2013-22-390-light.png`).
- **What's wrong:** the toothpick grid carries the note "Labels are small: enlarge the figure to read them." The figure has no labels. The hint fires on width alone.
- **Fix:** `apps/web/src/components/DiagramPlate.astro`: show the hint only when the importer marks the diagram `has_labels` (or when the native width is more than 1.6× the rendered width and the figure has text). Otherwise use the plain "Enlarge figure 1".

## 3. Proposed system for this lens

**Positioning line, used everywhere from one constant (`site.ts`):**
- Name: Lemma. Descriptor: "Contest math practice".
- Promise: "Every past contest problem, graded and timed. Free, no account."
- Proof row (landing, OG, `/exams` header): `16,816 problems · 1,268 exams · 19 contests · 1950–2026`, generated from `meta.json`.

**Landing, top to bottom (keeps the current grid and tokens):**
1. Hero: overline (contest list), H1 56/60 Source Serif 600 at −0.015em, lede (34rem), CTAs "Start a past exam" (ink pill) and "Shuffle problems" (secondary), proof row in Plex 15/20 tabular `--ink-2`. Specimen card on the right: a real figure-bearing contest problem, overline = its name, attribution under the card.
2. Three feature cards (unchanged copy except the third: "No account and no email.").
3. A **contest shelf**: 19 contests as a 4-column grid of quiet rows (name in Plex 500 17 px, count and year span in `--ink-3` 14 px, chevron), grouped as MAA / Olympiad / Tournaments. It links into `/exams#<contest>`. This makes breadth visible without hype.
4. "Ready for a full exam?" band (copy: "Pick any past exam, keep a pencil handy, and start the clock.").

**One exam-page template, three states of the aside card:**

| Exam kind | Left column | Aside card |
|---|---|---|
| Graded (AMC, AIME) | Questions list | Start timed · Fill in untimed |
| Proof (USAMO, IMO) | Questions list by day | Start Day 1 · Work untimed |
| Round (tournaments) / Untimed (AHSME) | Questions list with inline answers | Start round timer · Work untimed, or "Graded per problem" |

No-text exams keep the bubble sheet. No page ever says "not available yet".

**Credit line:** the source and © on every exam meta line and every problem; a footer that names all sources generically.

**Voice rules:** say what the site does now; no "your own copy" unless the page has no text; counts with thousands separators; singular and plural correct; no hints that name the wrong source.

## 4. Keep

- The wordmark and mark (Source Serif 600 "Lemma" plus the right-triangle glyph). It is crisp at 20 px in the top bar and on the OG card, and reads as "math" without a mascot.
- The warm paper ground (`#f6f5f2`), ink pill primary, and the dark theme's inverted light pill. Calm and adult in both themes (`landing-1280-dark.png`, `aime-2024i-1280-dark.png`).
- Diagram plates: raster AoPS figures sit on the light plate in dark mode and look intentional (`p-amc10-2005b-8-1280-dark.png`, `p-ahsme-1952-24-1280-light.png`).
- The AMC/AIME exam start page (question booklet left, "Take this exam" card right) and the running split exam with the stationary answer list. This is the brand at its best; make the other three templates match it.
- The `/p` reading column: 20/32 serif statements, choice cards and quiet attribution.
- `/shuffle`: one problem, streak line, quiet filters. Honest and focused.
- The plain 404 with three ways back.
