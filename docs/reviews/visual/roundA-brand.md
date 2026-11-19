# Round A re-review: first impression and brand

Lens: **first impression and brand**. This reviews the visual redesign (`docs/design/visual-spec.md`, name "Lemma")
against the earlier critique `docs/reviews/visual/critic-brand.md` (scored 4/10).

**Method.** I served the current `apps/web/dist` with wrangler on 127.0.0.1:5050 and drove it with headless Playwright at
390×844, 768×1024, 1280×800 and 1440×900, in light and dark. Screenshots are in
`docs/reviews/visual/shots/roundA-brand/`, named `<state>_<width>_<scheme>.png`. They cover:

- the landing page, both viewport and full page;
- the exams index;
- a problem (o-0001) idle, after a miss (A) and solved (B);
- the exam (2023 AMC 10A) idle, running with 10 answers in, and graded;
- the bank.

There is also a 3× zoom of the top-bar mark (`zoom_topbar-mark_1280_light.png`) and the generated `icon-192.png`.

**Benchmarks.** Brilliant, Linear and Apple Education were re-measured at 1280×800 today. The screenshots are in the
scratchpad only.

| Site | H1 | Hero |
|---|---|---|
| Brilliant | 54/59 px, weight 500, −1 px tracking, centred serif | a fan of 7 tilted problem cards |
| Linear | 64/64 px, weight 510, −1.4 px tracking | a full product screenshot starting at y = 550 |
| Apple Education | 34/50 px, weight 600, −0.37 px tracking | imagery |

The server and all of my browsers were closed when the work finished.

---

## 1. Verdict: 7 / 10 (was 4)

This is now a product with a name, a face and a point of view. The serif "Lemma" with its set-square mark, the 56 px
Source Serif headline and a real contest problem as the hero all say "competition math, made with care" in the first
second. The problem page and the graded exam (a 72 px "34.5 out of 150") are good enough to screenshot and send to a
friend. All four Critical/Major items from round 1 that decide the first impression (name, hero, display type, mark) are
fixed. What holds the score at 7 rather than 8:

- The identity stops at the landing page. Inner page titles are plain Plex Sans, and the first problem is still called
  "Original problem 1".
- The exams index is two small cards in a mostly empty 1440 px page.
- Several engineering-voice leftovers remain: duplicated fixture warnings, "Timed, 0 minutes used", a duplicated
  "Answer sheet" heading, and a cryptic difficulty axis.

None of these is hard to fix.

---

## 2. Round-1 items: status in the running site

| ID | Sev. (r1) | Status | Evidence |
|---|---|---|---|
| BRAND-01 No name | Critical | **Fixed** | `<title>` "Lemma: AMC & AIME practice" and "2023 AMC 10A · Lemma". Manifest `short_name: "Lemma"`, `name` from `pageTitle()`. Wordmark in Source Serif 4 600, 19 px, −0.19 px tracking (17 px on phone), with a 20×20 mark and a 44 px hit area. The footer leads with "Lemma / Free AMC and AIME practice…" (`landing-full_1440_light.png`) |
| BRAND-02 No hero, chart as hero | Critical | **Fixed** (a balance issue remains, RA-BRAND-01) | A specimen card of o-0001 (statement, plate, choices, (A) selected, which is not the key) sits beside the H1 at D/W and below the CTAs on P/T. The curve is a third band with the heading "How hard is each problem?". The empty AMC 8 and AMC 12 rows are gone. At 390 the specimen's top edge is at y = 512, inside the fold (`landing_390_light.png`) |
| BRAND-03 Display type one step above body | Major | **Fixed** | Landing H1 is 56/60 serif 600 at −0.02 em on D/W (44 px at T, 36 px at P), 3.5× the 16 px body. The score is about 72 px (`exam-graded_1280_light.png`). This matches Brilliant's 54 and is a little under Linear's 64 |
| BRAND-04 No mark; hamburger icon | Major | **Fixed** | A right-triangle mark with a right-angle marker, inline in the top bar and footer. `favicon.svg` comes first. The PNG icons are a cream mark on a `#1b1d22` rounded square (`icon-192.png`), with no three-bar glyph. Legible at 20 px (`zoom_topbar-mark_1280_light.png`) |
| BRAND-05 Placeholder / internal language | Major | **Partly fixed** | Fixed: the fixture notice is now a one-line strip under the top bar; empty contests are gone from the index, the curve and the bank; there are no zero counts; and there is no "My PDF (soon)". Not fixed: "Original problem 1" is still the H1, the specimen overline, the breadcrumb and the `<title>`. Every exam card adds a second amber "! Practice key, not yet checked" under the strip. New leftovers are listed in RA-BRAND-03 |
| BRAND-06 Exams index is tiny buttons | Major | **Partly fixed** | Each exam is now a whole-card link with "2023 AMC 10A" and "25 problems · 75 minutes" (`exams_1440_light.png`). But at 1440 the two 357 px cards fill cols 1–4 only, and about 760 px to the right is empty on every row. The page still reads as a stub (RA-BRAND-04) |
| BRAND-07 Square buttons | Minor | Fixed | Pill buttons, 10–12 px cards and rounded choice tiles |
| BRAND-08 Olive as the brand colour | Minor | Partly fixed | The brand is now ink and serif, and the olive chart is demoted below the fold. The chart is still the only colour block on the landing (RA-BRAND-07) |
| BRAND-09 Top bar presence | Polish | Fixed | 85 % paper with `saturate(1.8) blur(16px)`, and the mark plus wordmark |
| BRAND-10 Footer leads with legal text | Polish | Fixed | Name, then the promise, then the MAA line in small `--ink-3` |

---

## 3. Fresh first impression (a 15-year-old who does AMC 10)

**Landing, first 10 s** (`landing_1280_light.png`, `landing_390_light.png`, `landing_1280_dark.png`).

- "Oh, it's an actual problem." The square with the shaded triangle is instantly recognisable as AMC material. The big
  serif headline feels bookish and serious, closer to an AoPS book or Brilliant than to a school LMS.
- "No account" is in the lede, which matters a lot at this age.
- Dark mode looks deliberate. The cream plate on charcoal reads as paper on a desk (rule C20 is honoured).
- What feels off:
  - At 1280 and 1440 the left column ends at y ≈ 584 and the rest of the left half is empty, while the card runs past
    the fold to y ≈ 930.
  - The card is mostly white space to the right of a 240 px figure.
  - Compared with Brilliant's fan of seven colourful cards, it feels a little austere. It is calm, which is the brief,
    but it shows only one thing.

**Problem page** (`problem-idle_1280_light.png`, `problem-miss_1280_light.png`, `problem-solved_1280_dark.png`,
`problem-idle_390_light.png`).

- This is the best screen. It looks like a booklet page with an answer panel beside it. The miss state is a polite
  orange "✕ Not (A). One try left." with a "Tried" tag, and the solved state is a blue "✓ Correct". There is no
  confetti, which this audience will respect.
- What feels off: the title "Original problem 1" in 24 px Plex Sans. It is the first words on the page and they sound
  like a database row.

**Exam page** (`exam-idle_1280_light.png`, `exam-running_1280_light.png`, `exam-graded_1280_light.png`,
`exam-graded_390_dark.png`).

- The bubble rows look like a real answer sheet. The running header (timer, "10/25 done", Submit sheet) is clear. The
  graded score is the emotional peak, and it is now set like one.
- What feels off:
  - "Answer sheet" appears twice in the idle state, once as the panel heading and once as the sheet heading.
  - "Timed, 0 minutes used" reads like a bug.
  - The 5×5 results grid leaves about 190 px of dead white on the right of the results card at 1280.

**Overall feel:** trustworthy, modern and calm. It no longer looks "default". It looks finished on the landing and
problem pages, and still a little "early" on the exams index and in the copy details.

---

## 4. Problems, worst first

### RA-BRAND-01 · Major · The hero is lopsided at desktop, and the specimen is mostly empty card

- **Where:** `/` at 1280×800 and 1440×900, light and dark (`landing_1280_light.png`, `landing-full_1440_light.png`).
- **What is wrong, measured:**
  - The text column runs from y = 148 to 584. The specimen runs from y = 148 to 930 (782 px tall), so choices D and E
    and the "Try this problem ›" link are below an 800 px fold.
  - About 350 px of the left half below the CTAs is empty paper.
  - Inside the 544 px card, the plate is 240×240 and left-aligned, so about 256 px to its right is blank.
  - The spec's above-the-fold target ("specimen through choice (C)") is met, but only just: C ends at y = 773.
- **Benchmarks:**
  - Linear's hero ends at y ≈ 480, and the product shot starts at 550 and runs off the fold on purpose, at full width,
    so nothing feels unfinished.
  - Brilliant centres the text and lets the visual band span the full width.
  - Apple Education keeps a single visual mass per viewport.
- **Fix** (in `apps/web/src/components/Specimen.astro` and the landing hero CSS in `index.astro` / `components.css`):
  - (a) Use the phone treatment at D/W too: statement, plate, choices A–C, then the 48 px fade to `--surface`. The card
    ends at about y 700, and the "Try this problem ›" link lands above the fold.
  - (b) Inside the card at ≥ 1024, put the plate and the question side by side
    (`display:grid; grid-template-columns: 240px 1fr; gap: var(--sp-5)`) so the figure stops floating.
  - (c) Vertically centre the text column against the card (`align-items:center` on the hero grid) instead of
    top-aligning it. Alternatively, set the hero's `min-height: min(720px, 100svh - var(--topbar-h))` and centre both
    columns.

  Either (a)+(c) or (b)+(c) balances the screen.

### RA-BRAND-02 · Major · The identity stops at the landing; inner titles are generic

- **Where:** problem H1 "Original problem 1" in Plex Sans 600, 24 px (`problem-idle_1280_light.png`). The exam H1
  "2023 AMC 10A", exams "Exams" and bank "Problems" are Plex Sans 40 px. The serif appears only in the 19 px wordmark
  and the problem statements.
- **What is wrong:** the serif display face is what makes the landing feel like Lemma. One click later, the page title
  is in the same sans as every SaaS dashboard, and the problem's name is a sequence number. The brand voice from the
  landing ("bookish, careful") isn't carried through.
- **Benchmarks:** Brilliant uses its serif display face for course and lesson titles inside the product, not just on
  the homepage. Apple carries SF Pro Display through every product page title. AoPS and Brilliant name problems
  ("Midpoints in a square"), not number them.
- **Fix:**
  - Set the page-title role (`.page-head h1`, the problem `h1`, the exam `h1`) in `var(--font-serif)` 600 with
    `letter-spacing:-0.015em`. Sizes stay as they are: 40 px D/W, 32 px T, 28 px P, and the problem title can go to
    28 px. Labels, controls and data stay in Plex Sans. This is a token or role change in `tokens.css` / `base.css`.
  - Give each original a short `title` in its content file and use it for the H1, the `<title>` and the specimen
    overline, with "Original problem 1" moved into the meta line. For example, o-0001 becomes "Midpoints in a square",
    with the meta line "Original · Area · Polygons".

### RA-BRAND-03 · Major · Engineering-voice leftovers on first-seen screens

- **Where and what:**
  1. Exams index (`exams_1440_light.png`, `exams_390_light.png`): the fixture strip under the top bar and also an amber
     "! Practice key, not yet checked" on every card. That is three warnings above the fold for two exams.
  2. Exam graded (`exam-graded_1280_light.png`): "Timed, 0 minutes used." (the run was under a minute) reads as broken.
  3. Exam idle (`exam-idle_1280_light.png`, `exam-idle_390_light.png`): "Answer sheet" is both the start panel's H2 and
     the sheet card's H2. On phone the two are 380 px apart, so it reads like a duplicated block.
  4. Landing difficulty band (`landing-full_1440_light.png`): H2 "How hard is each problem?" is followed directly by
     "How hard the problems are, on a 0–10 scale.", which repeats it. The axis labels "#1 #15 #25 / #1 #8 #15" and the
     caption "D from 0 to 10" are internal shorthand.
- **Benchmarks:** Apple and Linear never show the same notice twice on one view, and never show a unit-less "0" as a
  result. Khan's progress copy rounds up ("less than a minute").
- **Fix:**
  1. When the global fixture strip is showing, drop the per-card warning (`ExamCard.astro`). Or drop the strip on
     `/exams` and keep the per-card line, but not both.
  2. In `ResultsView.tsx`, format elapsed time below 60 s as "under a minute", and otherwise "12 minutes".
  3. Rename the start panel heading to "Start" or "Take this exam", and keep "Answer sheet" for the sheet
     (`exams/[contest]/[exam].astro`).
  4. Delete the repeated sub-heading in `DifficultyCurve.astro` when it is rendered under a heading. Label the axes
     "Difficulty (0–10)" and "Typical problem number". Replace "D from 0 to 10" with plain words.

### RA-BRAND-04 · Major · The exams index still looks like a stub at desktop

- **Where:** `/exams` at 1280 and 1440 (`exams_1440_light.png`).
- **What is wrong, measured:** two cards of 357×128 px, one per contest section, each in cols 1–4. About 68 % of the
  content width is empty on every row. The page content ends at y ≈ 745 on a 900 px screen. Cards have no affordance
  beyond hover (no "Start ›" and no chevron).
- **Benchmarks:** Apple's product chooser lays a small set of items side by side across the full width, so it looks
  curated rather than sparse. Linear's changelog index and Brilliant's course grid fill the row even with few items.
- **Fix** (`exams/index.astro`, `ExamCard.astro`):
  - When no contest has more than 3 exams, render the contests as columns (AMC 10 in cols 1–6, AIME in cols 7–12),
    each with its H2 above its cards. Otherwise keep the per-contest rows.
  - Add a trailing "Start ›" (or the island's "Continue ›" / "Scored 39") in the card's bottom-right in `--ink-2`, and
    raise the card's `min-height` to 140.
  - Optionally add a 1-line contest blurb in `--ink-3`, for example "25 questions, 75 minutes, 6 points each".

### RA-BRAND-05 · Minor · No share preview image

- **Where:** every page has `og:title`, `og:description` and `og:site_name` but no `og:image` or `twitter:card`.
- **What is wrong:** students share links in Discord and group chats, and a bare text unfurl looks like spam beside a
  Brilliant or Desmos link with a card.
- **Fix:** add a static `public/og.png` (1200×630) with the mark, "Lemma" in serif at about 96 px, the descriptor, and
  the o-0001 plate with no choices (so no answer leaks). Generate it at build time in the same way as
  `scripts/gen-icons.mjs`, or hand-export it once. Add `<meta property="og:image">` and
  `<meta name="twitter:card" content="summary_large_image">` in `Base.astro`. This is a static file and doesn't affect
  the CSP.

### RA-BRAND-06 · Minor · The third feature card is visibly thinner

- **Where:** `/` features band (`landing-full_1440_light.png`, `landing-full_390_light.png`).
- **What is wrong:** "Nothing to sign up for / Your answers stay on this device." is one line. The `StorageStatus`
  compact line that the spec places there doesn't render in a fresh browser, so the card is half empty beside two
  three-line siblings.
- **Fix:** give it a full sentence like the others, for example "No account, no email. Your answers and scores stay
  in this browser, and you can export them any time." Render the storage line only as an addition.

### RA-BRAND-07 · Polish · The khaki chart is still the only colour on the landing page

- **Where:** the landing difficulty band. The curve is about 550 px wide in cols 1–8, and the note in cols 9–12 floats
  at the top beside empty space.
- **Fix:** keep cividis for the data. Align the note to the chart's baseline, or put it under the chart at D/W too.
  Consider rendering this band on a `--surface` card so it reads as a contained figure rather than loose bars on paper.

### RA-BRAND-08 · Polish · The phone segmented control has no current item

- **Where:** `/exams` at 390 (`exams_390_light.png`). "AMC 10" and "AIME" sit on a grey track, and neither is raised.
- **Fix:** if these are jump links, style them as plain chips, because a track with no selection reads as disabled.
  If they are tabs, raise the first item, as the spec's `--surface` pill with `--shadow-1` describes.

---

## 5. Proposed system for this lens (deltas from the visual spec)

- **Display serif beyond the landing.** Source Serif 4 600 for every page-title role (40/44 D/W, 32/36 T, 28/32 P,
  −0.015 em). The landing display stays at 56/60 at −0.02 em. Plex Sans keeps all controls, labels and data.
- **Problem names.** Each original gets a `title` (2–4 words, no answer hints). Past problems keep "2023 AMC 10A #7".
- **Hero geometry (D/W).** Two columns, vertically centred, with a hero min-height of
  `min(720px, 100svh − topbar)`. The specimen shows choices A–C with a fade and is ≤ 600 px tall. Plate and question sit
  side by side inside the card at ≥ 1024.
- **One warning per view.** A fixture notice appears in exactly one place per page.
- **Share card.** `og.png` at 1200×630, built once from the mark, the wordmark and the o-0001 plate.

## 6. Keep

- The name constant (`SITE_NAME` in `apps/web/src/lib/site.ts` only), the serif wordmark and the right-triangle mark.
  The mark reads at 20 px and as an app icon.
- The specimen hero built from real components, with no stock art or mascots, and a non-key choice selected.
- The 56 px serif H1, the 21/28 lede and the ink pill CTAs. The landing reads like a book cover, not a SaaS page.
- The translucent blurred top bar, and the footer that leads with name and promise.
- Light diagram plates in dark mode. On the landing and problem pages they are the best-looking element.
- The 72 px score, the 5×5 results grid with ✓/✕ glyphs, and blue for correct with orange for wrong.
- Calm feedback copy ("Not (A). One try left."), with no confetti or praise.
