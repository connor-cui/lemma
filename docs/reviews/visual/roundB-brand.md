# Round B (final) review: first impression and brand

Lens: **first impression and brand**. Earlier rounds: `critic-brand.md` (4/10) and `roundA-brand.md` (7/10). Fixes
since then: `fixes-A.md`. Spec: `docs/design/visual-spec.md` §1, §4.1 and §5.

**Method.**
- I served the current `apps/web/dist`, without rebuilding, with wrangler on 127.0.0.1:5150.
- I drove it with headless Playwright at 390×844, 768×1024, 1280×800 and 1440×900, in light and dark.
- States covered:
  - the landing page (viewport, plus full page at 390 and 1440);
  - the exams index, fresh and after a graded exam;
  - the o-0001 problem idle, after a miss on (A), and solved on (B);
  - 2023 AMC 10A idle, running with 12 answers in, and graded;
  - the bank.
- Brand assets checked:
  - `og.png`, both raw and in a 400 px chat-style unfurl;
  - the favicon (SVG and ICO) in simulated light and dark browser tabs, at 4×;
  - `icon-180`, `icon-192`, `icon-512` and the maskable icon, at 29–120 px with square, squircle and circle masks;
  - the mark's pixel bounding box in each PNG.
- Screenshots are in `docs/reviews/visual/shots/roundB-brand/`, named `<state>_<width>_<scheme>.png`. The brand assets
  are in `og-render.png`, `og-unfurl-400.png`, `icons-small.png` and `icons-tabs-4x.png`.

**Benchmarks.** I re-measured these today at 1280×800. The captures are in my scratchpad only.

| Site | H1 | Hero | `og:image` |
|---|---|---|---|
| Brilliant | 54/59 px, 500, −1 px tracking, serif | a fan of 7 product cards from y ≈ 500 | absolute |
| Linear | 64/64 px, 510, −1.4 px tracking | product shot below the fold line | absolute |
| Apple Education | 34/50 px, 600, −0.37 px tracking | — | absolute |

The wrangler process tree (PID 4092 and its children) was killed, and port 5150 is closed. Each Playwright browser
closed in a `finally` block. I did not touch ports 4321/4322 or any other critic's server.

---

## 1. Verdict: **8 / 10** (was 4, then 7)

Lemma now holds its identity past the landing page, and the first ten seconds feel right:
- **Landing:** a balanced two-column hero with a 56 px serif headline beside a real AMC-style problem card.
- **Problem page:** a booklet page with an answer panel.
- **Exam page:** a real bubble sheet under a serif "2023 AMC 10A".
- **Graded exam:** a 72 px "31.5 out of 150" with a clear 5×5 strip.

All four round-A Majors are fixed or substantially fixed in the running site. The hero now ends with "Try this
problem ›" at y = 744 on an 800 px screen, instead of running to y = 930.

It reaches 8 but not 9, for three reasons:
- **Internal language on screen.**
  - "Fixture data: answer key not verified." sits on every exam screen.
  - "Original problem © the Trainer contributors" still prints the product's old name on every original problem.
- **Two half-built-looking regions.**
  - The landing difficulty band is a half-width chart, every bar dashed, with the right half of the page empty.
  - On the desktop exams index, the two cards fill 8 of 12 columns, and the footer floats mid-screen above about 260
    px of bare paper.
- **A text-only share card.** Brilliant, Linear and Apple all show their product in theirs.

None of these needs new design. They are copy, one CSS rule and one asset.

---

## 2. Round-A Majors: status in the running site

| ID | Status | Evidence (round B, measured) |
|---|---|---|
| RA-BRAND-01 Lopsided hero | **Fixed** | See below |
| RA-BRAND-02 Identity stops at the landing | **Fixed (type) / open (names, by decision)** | See below |
| RA-BRAND-03 Engineering voice | **Mostly fixed** | See below |
| RA-BRAND-04 Exams index is a stub | **Partly fixed** | See below |
| RA-BRAND-05 No share image (Minor) | **Fixed, with a launch gate** | See below |
| RA-BRAND-06 Thin third card | Fixed | It now has a full sentence and the "How it works with your own copy ›" link |
| RA-BRAND-08 Phone segmented control | Fixed (by removal) | Only one contest grid shows at this content size |

**RA-BRAND-01, lopsided hero** (`landing_1280_light.png`, `landing_1440_dark.png`):
- At 1280×800 the text column (overline y = 264 → CTAs end y = 644) is centred on the specimen (y = 148 → 732).
- "Try this problem ›" is at y = 744, above the fold.
- The figure sits beside the question inside the card.
- At 390 the CTAs are at y = 380 and the specimen starts at y = 472 (target: CTAs above 600 and the specimen visible).

**RA-BRAND-02, identity stops at the landing** (`problem-idle_1280_light.png`, `exam-idle_1280_light.png`,
`bank_1280_light.png`):
- Every page H1 is Source Serif 4 600: "Original problem 1", "2023 AMC 10A", "Problems" and "Exams". Inner pages now
  read as the same product.
- Problem names are still "Original problem n", deferred by the coordinator. The label is at least consistent across
  the breadcrumb, H1, overline, bank and Next card.

**RA-BRAND-03, engineering voice** (`exam-graded-full_1280_light.png`, `landing-full_1440_light.png`):
- Fixed:
  - "Timed, under a minute used."
  - The start card says "Take this exam", so "Answer sheet" appears once.
  - There is one fixture line per view, with no per-card line.
  - The curve legend is in plain words.
- Still open:
  - The fixture line's own wording (RB-BRAND-01).
  - The old name in the attribution (RB-BRAND-02).
  - Zero-count pacing copy (RB-BRAND-05).
  - Two "early estimates" sentences in a row on the landing (RB-BRAND-03).

**RA-BRAND-04, exams index is a stub** (`exams_1440_light.png`, `exams-after_390_dark.png`):
- Fixed:
  - There is one grid with contest overlines.
  - The cards are 140 px tall with "Start ›", which becomes "Open ›" and "Scored 31.5" after a run. They look like
    things to press.
- Still open at 1280/1440:
  - The two 357 px cards end at x = 898 of a 1280 px well, leaving 30 % of the row empty.
  - The page ends at y ≈ 640, and the footer floats with about 260 px of blank paper below it (RB-BRAND-04).

**RA-BRAND-05, no share image** (`og-render.png`, `og-unfurl-400.png`):
- `og.png` is 1200×630, with `og:image` width, height and alt, and `twitter:card=summary_large_image`.
- `og:image` is root-relative (`/og.png`) while `site` is the `trainer.invalid` placeholder. That is by design in
  `Base.astro` line 77, but most unfurlers ignore relative OG URLs, so this must flip at launch (RB-BRAND-06).
- The card is text-only (RB-BRAND-07).

---

## 3. Fresh first impression (a 15-year-old who did AMC 10 last year)

**Landing, first 10 seconds** (`landing_1280_light.png`, `landing_390_light.png`, `landing_1440_dark.png`).
- "Oh, this is real AMC stuff." The square with the shaded triangle and the five answer tiles look exactly like the
  booklet.
- The headline "Past AMC and AIME exams, graded and timed." tells me what it does in seven words. "No account" is in
  the lede, so I don't bounce.
- The serif and the warm paper feel like an AoPS book rather than a school portal, which is more grown-up than
  Brilliant's green "I'm a learner" button.
- Dark mode is the one I'd use at 11 pm. The cream figure plate on charcoal looks deliberate.
- **Off notes:**
  - Inside the specimen at 1280 there is a hole of about 180 px under "What is the area of △AEF?", left of the figure.
    The question floats at the top of an empty column.
  - Scrolling down, the difficulty chart looks like a wireframe. Every bar has a dashed outline, the axis has three
    rows of "#1 #15 #25 / #1 #8 #15" labels, and the right half of the page is empty.

**Problem page** (`problem-idle_1280_light.png`, `problem-miss_390_light.png`, `problem-solved_1280_dark.png`).
- Still the best screen. The miss is a calm orange "✕ Not (A). One try left." with a "Tried" tag. The solve is a
  blue "✓ Correct. The answer is (B)." with "Show our solution". No confetti, so it feels like a coach and not a game.
- **Off notes:**
  - The title "Original problem 1" sounds like a database row.
  - At the bottom: "Original problem © the Trainer contributors". Trainer? I thought this was called Lemma. That one
    line makes it feel like a template someone renamed.

**Exam start** (`exam-idle_1280_light.png`, `exam-idle_390_light.png`).
- The bubble sheet is instantly familiar, and "Take this exam / Start timed exam / Fill in untimed" is clear.
- **Off notes:**
  - Right under the top bar: "! Fixture data: answer key not verified." I don't know what a fixture is. "Not verified"
    makes me wonder if my score will be wrong, and that is the trust question on the most important page.
  - "Read problems: Paper   Web page: AoPS Wiki↗" is easy to miss below the card. The first thing I need is where to
    get the problems, and it is the smallest thing on the screen.

**Graded exam** (`exam-graded_1280_light.png`, `exam-graded_390_dark.png`, `exam-graded-full_1280_light.png`).
- "31.5 out of 150" at 72 px is the moment, and it is set like one. "Rework my misses (10)" is exactly what I'd do
  next.
- **Off notes:**
  - The pacing column says "Left blank: 13. Entered in the last 10 minutes: 0, of which 0 correct." That reads like a
    log line, and two zeros on a bad day feel harsh.
  - About 100 px of empty card sits right of the 5×5 strip.

**Against the benchmarks.**
- **Brilliant:** Lemma's hero is calmer and closer to the real task. Brilliant shows breadth (seven cards) where Lemma
  shows depth (one real problem). For this audience depth is the right call.
- **Linear:** Linear's whole product is polished to the edge of every page. Lemma's lower landing band and exams index
  are where it still feels "early".
- **Apple:** Apple never shows an internal status string to a buyer. Lemma's "Fixture data" line is the one place it
  does.

---

## 4. Problems, worst first

### RB-BRAND-01 · Major · "Fixture data: answer key not verified." on every exam screen

- **Where:** the strip under the top bar on `/exams` and the exam page in every state, at all widths and both themes
  (`exam-idle_1280_light.png`, `exam-graded_1280_light.png`, `exams_1440_light.png`).
- **What is wrong:**
  - "Fixture data" is test-harness vocabulary.
  - "answer key not verified" reads as "your score may be wrong" on the page where trust matters most.
  - It is bold `--ink-2` 14 px with a warn "!" icon. It is the first text under the top bar, above the breadcrumb and
    H1, so it is the first sentence a student reads on an exam.
- **Benchmarks:**
  - Apple and Linear never surface internal build states to users.
  - Where Apple must caveat (for example, "Available later this year"), it does so in plain consumer words, in body
    weight, next to the thing it qualifies.
- **Fix:**
  - Keep the CONTRACTS notice, since it is required. Change the copy in `apps/web/src/layouts/Base.astro:122` (and the
    sentence quoted in `src/lib/data.ts:119` / CONTRACTS) to plain words: **"Practice answer key: still being
    checked."** with the "Details" link kept.
  - Set it in 400 weight, not `<strong>`, so it is quieter than the H1 and breadcrumb.
  - If CONTRACTS pins the exact string, amend it there. The test asserts the text, so update that string with it.

### RB-BRAND-02 · Major · The old product name "Trainer" is visible on every original problem

- **Where:** the attribution line under the problem on `/p/o-0001` through `o-0005`: "Original problem © the Trainer
  contributors, CC BY-SA 4.0" (`problem-idle-full_1280_light.png`, y = 801).
- **What is wrong:** the spec's grep rule (§5.1, "The word 'Trainer' no longer appears in UI copy") is broken by
  content. A student who reads the footer of a problem sees two product names. `fixes-A.md` flagged it for the content
  owner, but it is still in the build.
- **Benchmark:** Apple and Brilliant keep one name on every surface.
- **Fix:**
  - Change the holder in `fixtures/content/rights/grants.yaml` to **"the Lemma contributors"**, or better, a
    name-neutral "the contributors". Then regenerate `src/data/generated/problems.json`.
  - Update the three `packages/render/test/*` expectations.
  - Add `"Trainer contributors"` to the static scan's forbidden strings so it cannot return.
  - This is a content-pipeline change, so the C15 render hashes may move. Note that in the release.

### RB-BRAND-03 · Major · The landing difficulty band looks unfinished

- **Where:** `/` below the features, at 1280/1440 (`landing-full_1440_light.png`, y 1150–1580), and at 390
  (`landing-full_390_light.png`).
- **What is wrong, measured:**
  - The chart is about 550 px wide in a 1120 px well, and cols 7–12 are empty for 430 px of height.
  - **Every** bar has the dashed "early estimate" edge, because all ratings are rough. Dashed outlines on every bar read
    as a wireframe or loading skeleton, not a finished chart.
  - Three label rows ("0 2 4 6 8 10", "#1 #15 #25", "#1 #8 #15") with "AMC 10 / AIME" right-aligned at the end are
    still hard to decode.
  - Two consecutive sentences say the same thing: "Bars with a dashed edge are early estimates." and then "Ratings for
    recent exams are early estimates. They firm up as students practise here."
  - It is the last thing on the landing before the footer, so it is the "closing impression".
- **Benchmarks:**
  - Brilliant and Linear close their landings with a confident product image or a single CTA, never with a caveated
    data plot.
  - Apple puts data on a contained tile with one headline number.
- **Fix** (`src/components/DifficultyCurve.astro`, `src/pages/index.astro`, `components.css`). Choose one of:
  - **(a), preferred:** drop the band from the landing and link "How hard is each problem? ›" to `/about/difficulty`
    from the features grid. Close the landing with a one-line CTA band instead: H2 serif 32 px "Ready for a full
    exam?" plus the primary "Start a past exam" pill.
  - **(b):** keep it, but:
    - render it on a `--surface` card spanning cols 1–12, with the chart in cols 1–8 and a 2–3 line explanation in
      cols 9–12, vertically centred;
    - when **every** bar is rough, draw solid bars and say so once in text ("All ratings are early estimates for
      now"), so the dash only marks exceptions;
    - delete one of the two "early estimates" sentences.

### RB-BRAND-04 · Major · The desktop exams index is still sparse, and the footer floats mid-screen

- **Where:** `/exams` at 1280×800 and 1440×900, light and dark (`exams_1440_light.png`). The same footer float occurs
  on any page shorter than the viewport.
- **What is wrong, measured:**
  - The cards are 357×140 at x = 160 and 541, ending at x = 898 of a well that ends at 1280, so 30 % of the row is
    empty.
  - The footer top is at y = 521, and from y ≈ 640 to 900 there is 260 px of bare paper below the footer.
  - A floating footer is the classic tell of an unfinished site template.
- **Benchmarks:**
  - Apple's chooser pages fill the row or centre a short set.
  - Every Linear, Stripe and Apple page pins the footer to the bottom of short pages.
- **Fix:**
  - **Sticky footer** (`src/styles/base.css`):

    ```css
    body { min-height: 100svh; display: flex; flex-direction: column; }
    #main { flex: 1 0 auto; }
    ```

    Check that the top bar's sticky positioning is unaffected. It is a direct child, so it is.
  - **Cards** (`src/pages/exams/index.astro`): in compact mode with ≤ 3 exams, make the grid
    `grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr))` across cols 1–12. Two cards are then about 548 px
    each.
  - Add a one-line contest blurb in `--ink-3` under the meta line ("25 multiple-choice · 6 per correct", "15 integer
    answers 0–999"), so the wider cards carry content rather than air.

### RB-BRAND-05 · Minor · Zero-count, log-style copy on the graded exam

- **Where:** the Pacing column on the graded exam (`exam-graded-full_1280_light.png`).
  - "Left blank: 13. Entered in the last 10 minutes: 0, of which 0 correct."
  - "Rows still blank at 70:00: #13–25" (shown for a run that took under a minute).
- **What is wrong:**
  - Principle 7 says "zero counts … are left out".
  - "of which 0 correct" is a SQL-like construction, and two zeros in a row on a bad score feel punitive.
- **Benchmark:** Khan Academy and Duolingo summaries omit empty facts and state only what happened.
- **Fix** (`src/islands/ResultsView.tsx` / `PacingChart.tsx`):
  - Omit the "last 10 minutes" clause when its count is 0.
  - Phrase the rest as a sentence: "13 left blank."
  - Show the "still blank at 70:00" line only when the elapsed time is at least 70:00.

### RB-BRAND-06 · Minor (launch gate) · The share image URL is relative until a domain is set

- **Where:** the `<head>` of every page: `og:image content="/og.png"`, with no `og:url`, because `site` is
  `https://trainer.invalid` (`Base.astro:75–77`).
- **What is wrong:**
  - The OG protocol requires an absolute URL. Facebook, LinkedIn, Slack and most Discord paths drop relative images,
    so today a shared link unfurls with no card.
  - The code already switches to absolute once `site` is real, so this is a release-checklist item, not a redesign.
- **Benchmark:** Brilliant, Linear and Apple Education all emit absolute `og:image` (measured today).
- **Fix:** add to the deploy checklist "set `site` in `astro.config.mjs`". Make `scripts/check-dist.ts` fail a
  production build (an env flag) when `og:image` does not start with `https://`.

### RB-BRAND-07 · Minor · The share card is text-only and small at chat size

- **Where:** `og.png` (`og-render.png`). At the typical 400 px unfurl width (`og-unfurl-400.png`) the promise line
  renders at about 10 px and the overline at about 6 px.
- **What is wrong:**
  - It shows the wordmark and a slogan, with no product.
  - Next to a Brilliant link, which shows its problem cards, it reads as a generic SaaS card.
  - The overline "AMC & AIME PRACTICE" duplicates the promise below it.
- **Fix** (`apps/web/scripts/gen-og.mjs`):
  - Two columns:
    - left: mark plus "Lemma" in serif at 120 px, then "Past AMC & AIME exams, graded and timed." at 40 px (≥ 13 px at
      400 wide);
    - right: the o-0001 plate image (statement-free, with no choices, so no answer leaks) on its light plate with the
      `--shadow-2` card treatment.
  - Drop the overline.
  - It is a static PNG, so it has no CSP or JS cost.

### RB-BRAND-08 · Minor · The specimen's question floats above an empty column at desktop

- **Where:** `/` at 1280/1440 (`landing_1280_light.png`).
- **What is wrong, measured:**
  - The statement runs full width for 2 lines, then "What is the area of △AEF?" sits alone at y = 270 beside a 200 px
    tall figure.
  - That leaves a column about 290×180 px of empty card under one line of text. The card looks mis-laid-out rather
    than intentional.
- **Fix** (`src/components/Specimen.astro` / the `.specimen` CSS): from 1024, put the whole statement **and** the
  question in the left cell of a `grid-template-columns: 1fr 200px; gap: var(--sp-5); align-items: center` row, with
  the figure on the right. The text then wraps to 5–6 lines beside the figure, and the block reads as one unit.
  Alternatively, keep the figure below the statement, as at 768, and cap it at 180 px.

### RB-BRAND-09 · Polish · The SVG favicon disappears on a dark browser chrome in a light OS

- **Where:** `favicon.svg` (`icons-tabs-4x.png`, bottom-left tab).
- **What is wrong:**
  - The SVG switches stroke on the OS `prefers-color-scheme`, not on the tab colour.
  - In Chrome incognito, or with a dark browser theme on a light OS, it draws `#1b1d22` on `#202124`, which is
    invisible.
  - The ICO (ink square, cream mark) reads everywhere.
- **Fix** (`public/favicon.svg`, `scripts/gen-icons.mjs`):
  - Give the SVG favicon the same rounded `#1b1d22` square as the ICO, with a cream mark:
    `<rect width="24" height="24" rx="5" fill="#1b1d22"/>` with `stroke:#f6f5f2`.
  - Drop the media query. It is the approach Linear and Stripe use, with a filled tile that reads on any tab colour.

### RB-BRAND-10 · Polish · The app-icon mark sits off-centre, and the maskable apex touches the safe zone

- **Where:** the icon PNGs, measured by the light-pixel bounding box:
  - `icon-180`: margins left 40 / right 19 / top 19 / bottom 40 px. The mark's box is shifted 10.5 px up and right.
  - `icon-512`: 112 / 55 / 55 / 112.
  - `icon-maskable-512`: the top apex at (136, 88) is 206 px from centre, against the 204.8 px (80 %) safe-zone radius.
- **What is wrong:**
  - At 40 px (`icons-tabs-4x.png`) the apex is 4 px from the tile's top edge but the base is 9 px from the bottom, so
    it looks crowded upward.
  - On a circular Android mask the round cap of the apex can touch or clip.
- **Fix** (`scripts/gen-icons.mjs`):
  - Optical-centre by the triangle's centroid, offsetting by half the current shift rather than the full shift.
    Target margins about 14 % top and right, 20 % left and bottom.
  - Shrink the maskable mark to 50 % of the canvas (256 px), as §5.4 specifies. The measured span is 288 px, which is
    56 %.

---

## 5. Proposed system for this lens (round-B deltas only)

- **Voice rule.** No internal nouns reach the UI. Banned in rendered copy (add to the static scan):
  - "Fixture", "Trainer", "rows still blank at" (unless elapsed ≥ that time);
  - any "N, of which 0" phrasing.
  - The fixture notice copy becomes: "Practice answer key: still being checked. Details".
- **Page bottoms.** `body` is a flex column with `min-height: 100svh`, and `#main` grows, so the footer always sits on
  the viewport bottom.
- **Landing structure (D/W).** Five bands:
  1. the hero, as now;
  2. the features, as now;
  3. **Closing CTA band**: an H2 "Ready for a full exam?" in Source Serif 600 at 32/36 (28/32 at P), the primary pill
     "Start a past exam", and a tertiary "How difficulty works ›". Centred, with `--space-landing` above.
  4. Then the footer.
  - The difficulty curve lives on `/about/difficulty` and the problem pages, not on the landing.
- **Exams index (compact mode).** `repeat(auto-fit, minmax(20rem, 1fr))` across cols 1–12, cards with `min-height`
  140 and a contest blurb line in `--ink-3`.
- **Share card, 1200×630.** Paper `#f6f5f2` with the dot grid:
  - left 60 %: the mark at 72 px, "Lemma" in Source Serif 600 at 120 px with −0.02 em tracking, and the headline in
    Plex Sans 400 at 40/52 in `--ink-2`;
  - right 40 %: the o-0001 plate at about 360 px on a white card (radius 16, `--shadow-2`);
  - no overline and no choices.
- **Icons.**
  - The favicon SVG is a filled `#1b1d22` rx-5 tile with a `#f6f5f2` 2-unit mark, the same as the ICO.
  - In PNGs the mark spans 60 % (maskable 50 %), placed so its centroid is within 3 % of the canvas centre and its box
    margins are ≥ 12 % on every side.
- **Specimen at ≥ 1024.** `grid-template-columns: 1fr 200px`, with the statement and question together in the left
  cell, vertically centred against the figure.

---

## 6. Keep

- The name and its single constant, the serif wordmark with the right-triangle mark, and the ink-tile app icon. They
  read from 16 px up (ICO) and as a home-screen icon.
- The two-column hero with a 56/60 serif H1, a 21 px lede, ink pill CTAs and the real o-0001 specimen with a non-key
  (A) selected. It is balanced now and beats Brilliant's hero for this audience because it shows the actual task.
- Source Serif on every page H1. This is what made the inner pages feel like the same product in round B.
- The exam cards with "Start ›", "Open ›" and "Scored 31.5". They are clear affordances, and status is shown without
  zero counts.
- The calm feedback language ("Not (A). One try left.", "✓ Correct. The answer is (B).") and the absence of confetti.
- The 72 px score with "out of 150", the 5×5 strip with ✓/✕ glyphs, and blue for correct with orange for wrong.
- Light diagram plates in dark mode (C20). They remain the best-looking element in dark.
- One fixture notice per view. Keep the single placement and change only its words.
