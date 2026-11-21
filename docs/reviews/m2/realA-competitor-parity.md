# Visual critique, real library (round realA): competitor parity

Date 2026-11-19. Lens: **competitor parity**, measured side by side with amctrainer.com (`/` and `/play`), LIVE by Po-Shen Loh (`/past-contests/concepts`, `/concepts/exponent`, `/past-contests/amc8/1985/problem/3`), and the documented behaviour of AoPS Wiki, Alcumus, Brilliant and Bluebook (`docs/design/references/exemplars.md`, `reports/Study app color and layout.md`). I did not fetch AoPS: its robots.txt disallows AI crawlers (CONTRACTS). No sign-ins, no answers submitted on other sites.

Build: `apps/web/dist` as shipped (16,811 problems, 1,268 exams), served by wrangler on 127.0.0.1:5300 with headless Chromium at 1440×900, 1280×800 and 390×844. Lemma screenshots are in `docs/reviews/m2/shots/realA-competitor-parity/`. Per the critic brief, competitor screenshots stay outside the repo; this file records their measurements only.

## 1. Verdict: 6/10

The timed AMC/AIME mock exam is the best of any free site I compared. It has a stationary 2×13 answer sheet with a live blank count, ← → keys, flags and an untimed mode, and it reads calmer than LIVE's dark marketing chrome and far better than amctrainer's gradient-and-emoji page. Problem typography (serif plus build-time KaTeX) is also ahead of both. The library around that exam loses on the things competitors get right. 17 of 27 AMC 8 exams and 15 of 53 AMC 10 exams show **no problems at all** on their exam page. The IMO and USAMO start pages show an empty left column while claiming "Read problems: On this page". About 65% of the default shuffle pool can't be graded. On desktop, `/p` problem pages put Submit 450 px below the fold while 45% of the screen sits empty. AMC 8 pages state the AMC 10 scoring rule. LIVE gives every AMC 8/10/12/AIME problem on screen with a gradable answer, prev/next and a solution. amctrainer gives a graded random problem in one click. Lemma looks better, but on the real library it currently does less per click. Fixing the five items below would put it at 8 or above.

## 2. Problems, worst first

### CP-01 · Critical: most AMC 8 exams and a third of AMC 10 exams show no problems
- **Where:** `/exams/amc8/2026`, `/exams/amc10/2015b` at 1440 (`lemma-exam-amc8-2026_1440.png`, `lemma-exam-amc10-2015b_1440.png`). On `/exams` only 133 of 1,268 cards say "Problems on screen".
- **Measured:** counting exam pages with a "On this page" source, AMC 8 has 10 of 27, AMC 10 38 of 53, AMC 12 42 of 53 and AHSME 12 of 50. 2026 AMC 8 has problem pages for 22 of 25 problems (`/p/amc8-2026-1…25` lacks #2, #11 and #13), yet its exam page shows only the paper-style bubble sheet and "Keep your paper or PDF open". 2015 AMC 10B is blank because its shared problems were folded into AMC 12B (CP-06).
- **Benchmark:** LIVE: *"Every real AMC 8, AMC 10, AMC 12, and AIME problem in our archive"* has an attempt page, with "try the full timed exam" one link away. The AoPS Wiki shows every year's full problem set. amctrainer draws from all past AMC 8/10/12/AIME.
- **Fix:** when an exam has some problem pages, render those statements in the exam view (`apps/web/src/pages/exams/[contest]/[exam].astro` and the split view in `apps/web/src/islands/AnswerSheet.tsx`). Show a plain placeholder card for a missing number ("#11 isn't in the library yet. Read it on your copy"), so the run never falls back to paper-only. For shared AMC 10/12 problems, resolve the canonical id when building the list (see CP-06). Drop the "Problems on screen" badge once it holds for ≥ 95% of exams, or invert it to mark the few without.

### CP-02 · Critical: proof exam start pages are empty
- **Where:** `/exams/imo/2023`, `/exams/usamo/2019` at 1440 (`exam-imo-2023_1440-full.png`). DOM 140 nodes, page 951 px tall. The left 60% of the page is blank, and the right rail says "Read problems: **On this page**".
- **Measured:** all six statements exist (`/p/imo-2023-1…6`). After pressing *Start Day 1* they render correctly (`exam-imo-2023_1440-started.png`). The idle page just doesn't list them, unlike the AMC/AIME start pages, which now list all 25 or 15.
- **Benchmark:** imo-official and the AoPS Wiki present proof contests as a plain list of statements grouped by Day 1 and Day 2. That is the format the research report recommends (`reports/Study app color and layout.md`, "plain text grouped by day").
- **Fix:** in `apps/web/src/pages/exams/[contest]/[exam].astro`, render the proof branch with the same "Questions" list as the mc5/AIME branch, with `h3` headings for "Day 1 · Problems 1–3" and "Day 2 · Problems 4–6". Until that ships, remove "On this page" from the source line for proof exams.

### CP-03 · Major: on desktop, the problem page hides Submit below the fold and leaves the right column empty
- **Where:** `/p/amc10-2015b-24` at 1440×900 (`p-amc10-2015b-24_1440.png`, `-fullpage.png`). It is the same on `/p/amc12-2008b-4` and `/p/aime-2015ii-9`, and on `/p/amc12-2023a-1` after a miss.
- **Measured:** a single 620 px column. Choices start at y = 975 and Submit sits at y = 1354, both below a 900 px viewport. The right 560 px (x 800–1280) is empty. `docs/design/layout-spec.md` §2 asks for a two-column grid from 1024 px, with the answer panel sticky in the aside.
- **Benchmark:** amctrainer `/play` shows title, statement, five choices, the answer field and SUBMIT within y ≤ 395 at 1440×900. LIVE puts the statement and A–E on a 50 px pitch inside one card (5 choices = 250 px). Khan and Brilliant keep the figure beside or above a narrow stem, with the action always in view.
- **Fix:** restore the §2 desktop grid in the `/p` stylesheet (`apps/web/src/pages/p/[slug].astro` and its CSS): `grid-template-columns: minmax(0, var(--col-main)) minmax(20rem, var(--col-aside))` with a 48 px gap from 1024 px, and the answer panel `position: sticky; top: calc(var(--topbar-h) + 16px)` in the aside. If the single column is intentional, at least cut the choice pitch from 72 px to 52 px (`min-height: 48px; padding-block: 8px`, gap 4 px) in `components.css` and move the figure to the right of the stem when it is taller than 280 px.

### CP-04 · Major: two-thirds of Shuffle can't be graded, and that is the default
- **Where:** `/shuffle` at 390 and 1440 (`shuffle_390.png`, `shuffle_1440.png`). In three loads the first draw was 2004 AMC 12B #13, then 2020 BMT Discrete #10, then 2005 HMMT Feb Guts #8.
- **Measured:** the pool is "15,860 problems" with every contest on. Tournaments (HMMT 3,413, PUMaC 1,608, SMT 1,438, BMT 1,145, DMM 654, CMM 508, CMIMC 498, CMWMC 164, MMATHS 136, GiM 47 = 9,611) plus proofs (804) make about 10.4k, roughly 65% of draws. Those show "Type your answer; it stays on this device. Check it against the solution on AoPS", which on HMMT points at the HMMT PDF, not AoPS. The Topic select has a single option ("All topics").
- **Benchmark:** amctrainer grades every draw, with a streak. Alcumus grades every problem. The research report's shuffle spec scopes the pool to AMC 8/10/12/AIME by default.
- **Fix:** in the shuffle island and its filter defaults, start with AMC 8/10/12/AIME (or the last-used set from localStorage), and group the contest checkboxes into "Graded instantly" (AMC/AHSME/AJHSME/AIME) and "Self-checked" (tournaments, proofs). Fix the hint text so it names the real source ("Check it against the official solutions ↗"). Hide the Topic select until it has more than one option.

### CP-05 · Major: AMC 8 pages state the AMC 10/12 scoring rule
- **Where:** `/exams/amc8/2026` "Take this exam" card ("6 per correct, 1.5 per blank"), the same on `/exams/amc8/2024` and `/2010`, plus the exam cards on `/exams`.
- **Measured:** `packages/core/src/scoring.ts` scores AMC 8 correctly (1 per correct, no blank credit), so the copy contradicts the score the student then receives. A student who leaves AMC 8 questions blank on the strength of this line loses real points.
- **Fix:** in `apps/web/src/islands/AnswerSheet.tsx:726` and `apps/web/src/components/ExamCard.astro:41`, derive the string from `usesBlankCredit()` in `@core/scoring`: AMC 10/12 "6 per correct, 1.5 per blank", AMC 8 "1 per correct · no penalty for guessing", AIME "1 per correct". The ResultsView copy is already right.

### CP-06 · Major: shared AMC 10/12 problems break AMC 10 navigation
- **Where:** `/p/amc10-2023a-1` redirects to `/p/amc12-2023a-1`, whose title, breadcrumb and difficulty read "2023 AMC **12A** #1 … about AMC 12 #1". `/p/amc10-2015b-24` has "‹ Previous #23" and **no Next**, because `/p/amc10-2015b-25` doesn't exist.
- **Measured:** 2023 AMC 10A has 14 own problem pages against 25 for AMC 12A. A student working an AMC 10 paper in order hits a dead end or lands on another contest's label.
- **Benchmark:** the AoPS Wiki keeps both numbers on one page ("2023 AMC 10A Problem 1 / 2023 AMC 12A Problem 1"). amctrainer warns about duplicates but keeps the contest you chose.
- **Fix:** keep the canonical page, but render the aliases. The H1 stays the canonical id, a meta line reads "Also 2023 AMC 10A #1", and when the referrer or `?from=amc10-2023a` names the AMC 10 paper, the breadcrumb and prev/next follow that paper (`apps/web/src/pages/p/[slug].astro`, `apps/web/src/lib/routes.ts`). Generate `/p/amc10-2015b-25` as a redirect stub so Next always exists.

### CP-07 · Major: `/exams` at scale is a 1 MB, 26,800 px page with no way to jump
- **Where:** `/exams` (`exams_1440.png`, `exams_390.png`).
- **Measured:** 852 KB HTML, 10,025 DOM nodes, 1,268 card links and 237 `<details>`. The document is 26,813 px tall at 1440 and 44,333 px at 390. The contest jump chips appear at 390 but **not at 1440**, so on desktop a student who wants AIME scrolls past AMC 8, 10 and 12. Each exam card is 140 px tall to carry about 4 words. The decade groups mix open and collapsed states ("2010–2019 10 exams" collapsed, "2020–2026" open), and the grouping prints "1999 · 1 exams".
- **Benchmark:** the AoPS Wiki "AMC 10 Problems and Solutions" index is a compact year table, about 20 px per exam. LIVE's past-contest archive uses 38 px chips. Linear and Stripe docs use a sticky left index at this scale.
- **Fix:** split `apps/web/src/pages/exams/index.astro` into a contest hub (19 tiles with count and year range) plus `/exams/<contest>` pages. Or keep one page with a sticky contest index on desktop (show the 390 chip row at all widths, `position: sticky; top: var(--topbar-h)`) and render each decade as a dense year grid of 44 px chips (`2023 · A · B`) instead of cards. Pluralise "exam/exams".

### CP-08 · Major: `/problems` lists ids only; no statement preview, no search, empty Topics column
- **Where:** `/problems` at 1440 (`problems_1440.png`).
- **Measured:** each row shows "2026 AMC 8 #1" plus "D ≈ 0.5 ≈ #1", and nothing else. The Topics column is blank on 50 of 50 rows except a "· figure" flag, and the per-row difficulty is just the problem number restated ("Rough guess"). There is no text search (`input[type=search]` absent). You page 1 of 337 at 50 per page.
- **Benchmark:** LIVE organises the same contests by 100+ named concepts with counts ("Exponent 229"). Alcumus filters by topic. The AoPS Wiki is searchable.
- **Fix:** in `apps/web/src/islands/BankFilter.tsx` and `apps/web/src/lib/bank.ts`, add the first ~110 characters of each statement as plain text (strip TeX to its annotation) under the id at `--fs-small`. That fits the existing per-row height of 52 px with one line. Add a search box over id + preview, built into the index at build time. Hide the Topics column (and the Topic filter) until tags exist, and give the difficulty column the width back.

### CP-09 · Minor: landing and index copy still describe the paper-only product
- **Where:** `/` H1 "Past AMC and AIME exams, graded and timed." with the lead "Work from your own copy, on paper or a PDF". `/problems`: "problems to read from your own copy, plus originals shown here". `/exams`: "Take any past exam from your own copy". The hero sample is "Original problem 1", not a real contest problem (`home_1440.png`).
- **Benchmark:** LIVE leads with the archive size and what you can do with it. amctrainer puts PLAY first.
- **Fix:** in `apps/web/src/pages/index.astro`, change the lead to something like "16,800 past contest problems, from AMC 8 to IMO, on screen. Take a timed mock or shuffle problems; Lemma grades and times it." Add a count row (AMC 8/10/12 · AIME · Olympiad · Tournaments). Swap the hero to a real AMC problem with a figure, for example 2015 AMC 10B #24, which is already on light plates. Update the two index ledes to match.

### CP-10 · Minor: no solutions or hints on site; the only "after" is an external link
- **Where:** `/p/*` after a miss (`p-amc10-2023a-1_1440-miss.png`), shuffle and tournament rounds.
- **Measured:** after a miss the page offers Try again and Show answer, plus "© MAA · from the AoPS Wiki". There is no hint ladder and no worked solution. Tournament pages say "Solution at the source ↗".
- **Benchmark:** LIVE offers a curated solution (many with video) and "Problem 2 · Full exam · Problem 4" navigation under every problem. Brilliant reveals the answer in plain text with an explanation. The research report specifies "a hint ladder before Reveal".
- **Fix:** this is a content gap, not a CSS one. Make the outbound path first-class: in the resolved state on `/p`, add a labelled "Solutions on AoPS Wiki ↗" button deep-linked to `…_Problem_N#Solution`, plus Previous/Next (in-paper) buttons in the same row. A hint field in the content schema can come later.

### CP-11 · Polish
- AIME field hints say the same thing twice ("A whole number from 0 to 999" / "* Answer is an integer from 0 to 999 (leading zeros optional)") in `exam-aime-2024i_1440-started.png`. Keep one line, in AnswerSheet/AnswerBox.
- The split exam shows two "Submit sheet" buttons 500 px apart (header and sheet foot) at 1440. That's fine, but the foot one could read "Submit · 25 blank" to carry the count, as the GED review screen does.
- On /exams the "AJHSME/AHSME" split from AMC 8/12 is historically right, but LIVE files 1985 AJHSME as "1985 AMC 8". Add "(now AMC 8)" and "(now AMC 12)" to the contest headings so search-by-name students find them.
- The arrow-key focus ring lands on the "Question 3 of 25" heading as a full-width 2 px box (`exam-amc10-2023a_1440-q3.png`). Use `outline-offset: 4px` and limit it to `:focus-visible`, or focus the region with `tabindex=-1` and no ring.

## 3. Proposed parity targets

| Metric | Now | Target | Benchmark |
|---|---|---|---|
| Exams with problems on screen (AMC 8/10/12/AIME) | 154 / 204 | ≥ 95% | LIVE 100% |
| Proof start pages listing statements | 0 of 2 sampled (IMO 2023, USAMO 2019; same template for all USAMO/USAJMO/IMO) | 100% | imo-official, AoPS |
| `/p` desktop: Submit visible at 1440×900 with a 380 px figure | no (y = 1354) | yes (aside, sticky) | amctrainer y = 372 |
| Choice row pitch (desktop) | 72 px | 52–56 px | LIVE 50 px, Khan ≥ 64 px rows |
| Shuffle default draws that are auto-graded | ~35% | 100% (AMC/AIME default) | amctrainer 100% |
| `/exams` weight / height at 1440 | 852 KB / 26.8k px | < 150 KB per page / sticky index | AoPS index ~20 px per exam |
| Clicks from `/` to answering a graded problem | 2 (Shuffle → choose) when the draw is graded | 2, always | amctrainer 2 |
| Clicks from `/` to a timed AMC 10 mock | 3 | 3 | LIVE 3 |
| Prev/Next on every `/p` within its paper | broken on shared AMC 10 numbers | 100% | LIVE 100% |
| Scoring copy correct per contest | AMC 8 wrong | 100% | — |

## 4. Keep

- **The split mock exam.** Question left, stationary 2×13 answer sheet right (≈ 340 px), "0 answered · 25 blank", dashed blank cells, per-row flags, ← → and A–E keys, one-key flag. No competitor has this. Bluebook hides its navigator behind a button, and LIVE and amctrainer have none. Keep it exactly as is (`exam-amc10-2023a_1440-started.png`).
- **The phone exam bar** ("← Prev · Q 1/25 · 25 blank · ⚑ · Next →"). It is the research report's spec, and better than Bluebook's centred navigator button.
- **Problem typography:** serif statement at 18–19 px with build-time KaTeX and display-style choice fractions. It is cleaner than amctrainer's 16 px Poppins at line-height normal, and the equal of LIVE.
- **Light diagram plates** at natural size with *Enlarge*. AoPS raster figures read well even in dark mode.
- **The exam start page listing every question** (2023 AMC 10A, 2024 AIME I) with "(A) 20 (B) 24 …" inline choices. It is a better preview than the AoPS Wiki's because the math is real KaTeX.
- **No account and no streak pressure on the exam.** LIVE nags "You are not signed in" on every problem, and amctrainer puts "Sign in" in the corner.
