# "Potion Loops" / "Potion Notes" reference platform: identity and UX teardown

Research date: 2026-11-17. Method: web search, then hands-on use of the live site in the built-in browser (desktop roughly 800x600, plus a 375x812 phone viewport), with read-only DOM, `__NEXT_DATA__` and storage inspection. I did not sign in, create an account, or submit any form. The only interactions were in-app practice actions: starting a timed exam, picking one answer, checking answers, revealing hints, toggling chart filters, and toggling "Show difficulty".

Label convention: **OBSERVED** means I saw it working in the browser. **INFERRED** means a conclusion drawn from code or data structures that I did not confirm in behavior.

## Q1. Exact identity: name, URL, owner, repo, announcements

### Takeaway
No site called "Potion Loops", "Potion Notes", "potionloops", "potion-notes", "potion math" or "AMC potion" exists in search results. The names are almost certainly phonetic mishearings of **"Po-Shen Loh"**. The site is the free AMC/AIME archive **"LIVE by Po-Shen Loh"** at **https://live.poshenloh.com/past-contests**, operated by **Expii, Inc.** (founded by CMU professor and former US IMO coach Po-Shen Loh). It matches every distinctive feature in the brief: an AMC/AIME practice site with a difficulty-curve visualization. Confidence is high but not absolute, so the user should confirm.

### Cited Findings
- Searches for "Potion Loops" AMC AIME, "Potion Notes" AMC, and potionloops / potion-notes / "potion math" returned nothing relevant. The only hits were a video-game "Potion Loop" strategy (Undermine), Potionomics, and children's potion-themed arithmetic games — [Undermine wiki](https://undermine.fandom.com/wiki/Potion_Loop); [Potion Commotion](https://primary-maths-games.pages.dev/games/potion_commotion/)
- A search for a "potion AMC AIME practice website difficulty" returned "AMC & AIME Problems by Difficulty" on live.poshenloh.com as the top result — [LIVE difficulty page](https://live.poshenloh.com/past-contests/difficulty)
- Page title: "Past AMC 8, AMC 10, AMC 12 & AIME Problems and Solutions | LIVE by Po-Shen Loh". The intro says problems are hosted "with official legal permission of the Mathematical Association of America (MAA)" and are "Curated by LIVE by Po-Shen Loh" — [past-contests home](https://live.poshenloh.com/past-contests) (OBSERVED)
- Footer reads "© 2026 Expii, Inc." and links Terms of Use, Privacy Policy and a COPPA Privacy Policy. Footer sections: Programs, Contest Math, About Us ("Who Is Po-Shen Loh?"), Innovations (The Game, Future After AI Tour, NOVID, Expii Library) — [past-contests home](https://live.poshenloh.com/past-contests) (OBSERVED)
- Po-Shen Loh is a Carnegie Mellon math professor (since 2010), was US IMO national coach 2014–2023, and founded Expii — [Wikipedia](https://en.wikipedia.org/wiki/Po-Shen_Loh); Expii was started in January 2014 — [CMU Project Olympus](https://www.cmu.edu/project-olympus/news/2015/october/cmu-showcases-its-lengthy-list-of-fledgling-companies-at-venture-event.html)
- The site is localized: links to /es/ ("En español") and /zh/ ("In Chinese") on every archive page. The pageProps `translatedLocales` field lists ["zh","es"] — [problem page](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED). Search engines also index a /ko/ variant — [ko page](https://live.poshenloh.com/ko/past-contests)
- Third-party mention: a contest blog points students to this page for past AMC 8/10 exams — [ACSIMC blog](https://acsimc-website.pages.dev/blog/how-to-prepare-for-the-acsimc)

### Inferences
- "Potion Loh(s)" → "Potion Loops"/"Potion Notes" is the obvious speech-to-text path. No other candidate came close.
- This is a commercial funnel (LIVE classes, free trial, "The Game"), not a hobby project, so no public source repo is expected.

### Gaps
- No public GitHub repo found. I did not run a dedicated GitHub search, and the site is a closed commercial Next.js build.
- No Reddit, AoPS or Discord launch announcement for the archive or its difficulty ratings turned up, so the launch date of the rating feature is unknown.
- I did not ask the user to confirm the name mapping. Someone should confirm that "LIVE by Po-Shen Loh" is the site they meant.

## Q2. Site structure, problem presentation, filters, search, navigation, training workflow

### Takeaway
The site has four entry points: browse by exam, by concept, by difficulty band, and "See your progress". All pages are statically generated and SEO-oriented. The core practice unit is a full exam page with an optional timer and AMC scoring after you check answers, plus per-problem pages that show the answer, concept tags, difficulty rating, a two-step hint ladder, and the solution. There is no free-text search.

### Cited Findings
**Archive home** — [past-contests](https://live.poshenloh.com/past-contests) (OBSERVED)
- Stat strip: EXAMS 268 · PROBLEMS 6,550 · CONCEPTS 255 · YEARS 77.
- Three primary CTAs: "Browse problems by concept", "Browse problems by difficulty", "See your progress".
- Exams are grouped by contest as long link lists: AMC 8 (41 exams, 1985–2026, no 2021), AMC 10 (53, 2000–2026A, with "2026 B (coming soon)"), AMC 12 (103, 1950–2026A, older AHSME years filed under AMC 12), AIME (71, 1983–2026 II).
- The lower page is marketing: "Learn LIVE", a free trial class, and LIVE Solves.
- A promo card for "The Game" (a live multiplayer math game showing "N playing right now") sits at the top of every archive page. A Chatwoot chat bubble floats bottom-right.

**Exam page** — e.g. [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A) (OBSERVED)
- Header: "25 problems · 75 minutes". Links to the printable PDF (`/images/past-contests/pdf/amc10-2025A-exam.pdf`), the answer key (`/answers`), professional solutions (`/solutions`), and a 1–25 jump row to single-problem pages.
- Every problem is listed on one scrolling page in a card with lettered A–E choice buttons. A "Timed" toggle shows 1:15:00 next to a Start button.
- After Start, the button reads "Started" and a "Time left" countdown runs. A pinned "Check answers" pill appears in the top app bar.
- A banner for signed-out users reads "Sign in to track your progress on each problem, and to see your ratings and your weakest concepts. See a sample."
- Choosing an answer fills the letter tile in purple.
- Clicking "Check answers" gives a score at the bottom using real AMC scoring ("6 points for each correct answer, 1.5 points for each unanswered question, and 0 points for each incorrect answer"). My one wrong answer plus 24 blanks scored 36/150.
- After checking, each problem gets "Retry" and "Small hint" buttons. The ladder is Small hint → Big hint → Solution, each revealed inline in the card. In my test, Retry was disabled once a hint was shown.
- Text did not visibly mark the wrong pick, at least in the screenshot of problem 1 (B stayed highlighted, with no red or green). This is weak evidence.

**Single-problem page** — e.g. [2025 AMC 10A #10](https://live.poshenloh.com/past-contests/amc10/2025A/problem/10), [2024 AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)
- Breadcrumb, H1 "2025 AMC 10A Problem 10", and intro copy: "Attempt Problem 12 … then check your answer against the professionally curated solution".
- Below the problem card, all of these are visible immediately with no reveal gate: "Answer: C", "Concepts:" as clickable chips (e.g. circle area, Pythagorean Theorem), "Difficulty rating: 1440 (?)" with a mini-histogram, Small hint, Big hint, and Solution.
- Navigation: "← Problem 9 · Full exam · Problem 11 →" and a "Problem 10 in other years" grid linking the same slot in every other year.

**Concept browse** — [concepts index](https://live.poshenloh.com/past-contests/concepts), [stars and bars](https://live.poshenloh.com/past-contests/concepts/stars-and-bars) (OBSERVED)
- 255 concepts, each with a count, grouped under Arithmetic, Algebra, Number Theory, Geometry, Combinatorics, Probability And Statistics, Logic, and Problem-Solving Techniques. Examples: "Ratio and proportion 301", "Coordinate geometry 334", "Stars and bars 23", "Pick's Theorem 1".
- A concept page has an intro, a "Filter by difficulty" stacked histogram for that concept's problems, and problem-ID chips grouped by contest (e.g. "2018 AMC 10A #11").
- Clicking a band filtered the list in place, from 23 problems to 6 at the ~2200 band (2 AMC 12, 4 AIME). The copy says "tap a selected band again to include all difficulties." A "More combinatorics concepts" chip row follows.

**Difficulty band page** — [1800–2000](https://live.poshenloh.com/past-contests/difficulty/1800-2000) (OBSERVED)
- A plain list of problem-ID chips (e.g. "2012 AMC 8 #24") grouped by contest, 664 problems in this band. No inline problem text.

**Search**
- I found no text input anywhere on the archive, concept or progress pages. A DOM query for inputs on the concept page returned none (OBSERVED). Discovery runs only through browsing and filtering.

### Inferences
- The URL scheme is clean and predictable: `/past-contests/{amc8|amc10|amc12|aime}/{year}{A|B|I|II}`, `/problem/{n}`, `/answers`, `/solutions`, `/difficulty/{lo}-{hi}`, `/concepts/{slug}`, `/progress`. Every page has keyword-rich titles such as "… — Problems & Online Timed Exam". The site appears designed for SEO landing from "2025 AMC 10A problem 10" queries.
- There is no custom-set builder (mixed problems by concept plus difficulty) and no "random problem at my level" button. The workflow is either a full past exam or a self-directed browse.

### Gaps
- I did not test the untimed mode end-to-end, the AIME fill-in answer input, or Retry after a wrong answer without hints.
- I did not confirm whether a wrong pick is marked visibly in the exam view after checking.

## Q3. Difficulty curve and difficulty visualization

### Takeaway
The "difficulty curve" is a **stacked histogram of problem ratings on an Elo-like scale (about 200–3800, 200-point bands)**, color-stacked by contest, with toggle chips per contest. The site says ratings are updated from real users' attempts on the platform. The same chart appears in three places: the difficulty index, each concept page (as a filter), and each problem page (as a sparkline with a marker line). The progress page overlays the user's own rating with a shaded uncertainty band.

### Cited Findings
- Page copy: "We dynamically update our estimated difficulty ratings for every AMC 8, AMC 10, AMC 12, and AIME problem based upon real people's attempts to solve them on our platform. Our system is similar to the Elo rating system used in competitive chess." — [difficulty page](https://live.poshenloh.com/past-contests/difficulty) (OBSERVED)
- Chart (OBSERVED):
  - Vertical bars, one per 200-point band.
  - X-axis tick labels 400…3600. No y-axis or count labels are drawn.
  - Stacked segments in fixed contest colors: AMC 8 teal, AMC 10 light blue, AMC 12 purple, AIME orange.
  - Four chip toggles (AMC 8 / AMC 10 / AMC 12 / AIME) with `aria-pressed` state. Toggling AIME off set `aria-pressed=false` and dimmed its chip.
  - The chart is built from HTML elements: zero `<svg>` or `<canvas>` in the chart. Each bar is an `<a>` link with an aria-label like "519 problems rated 800–1000" that navigates to `/past-contests/difficulty/800-1000` — [difficulty page](https://live.poshenloh.com/past-contests/difficulty)
- Band counts for all 6,550 problems: 200–400: 28; 400–600: 96; 600–800: 201; 800–1000: 519; 1000–1200: 754; 1200–1400: 882; 1400–1600: 930 (peak); 1600–1800: 747; 1800–2000: 664; 2000–2200: 513; 2200–2400: 442; 2400–2600: 275; 2600–2800: 137; 2800–3000: 154; 3000–3200: 108; 3200–3400: 74; 3400–3600: 21; 3600–3800: 5. The visible stacking shows AIME dominating above ~2400 and AMC 8 concentrated below ~1400 — [difficulty page](https://live.poshenloh.com/past-contests/difficulty)
- Problem page (OBSERVED): "Difficulty rating: 1440", a "?" icon whose tooltip reads "What do these difficulty ratings mean?", and a compact sparkline version of the global histogram with a white vertical marker at the problem's rating. The problem's own contest chip (e.g. AMC 10) is preselected, highlighting that contest's distribution — [2025 AMC 10A #10](https://live.poshenloh.com/past-contests/amc10/2025A/problem/10)
- Sample ratings seen: 2025 AMC 10A #10 = 1440; 2024 AMC 12A #12 = 1770; 2025 AMC 8 #1 = 720 — [problem 10](https://live.poshenloh.com/past-contests/amc10/2025A/problem/10); [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12); [AMC 8 2025 solutions](https://live.poshenloh.com/past-contests/amc8/2025/solutions)
- The progress page explains the scale: "You get a problem at your rating right about half of the time. The shaded part is the range that your rating is likely in." — [progress](https://live.poshenloh.com/past-contests/progress) (OBSERVED)
- With "Show difficulty" on, the progress grid prints each problem's rating in hundreds inside its cell: "Each number is the rating of the problem in hundreds: 14 means about 1400." — [progress](https://live.poshenloh.com/past-contests/progress) (OBSERVED)

### Inferences
- The problem data in `__NEXT_DATA__` has a numeric `seedElo` field (1770 for 2024 AMC 12A #12), which equals the displayed rating. Pages are statically generated (`gsp: true`, build ID `Bz5w3N-Vfl5DmbKZZ4Cj-`). So the number a visitor sees is probably baked in at build time from a seed or periodically recomputed value, and "dynamically updated" likely means between rebuilds rather than live. The word "seed" suggests the ratings started from an editorial or heuristic estimate.
- The "50% at your rating" wording plus the shaded likely-range suggests a Glicko-style model (player rating ± uncertainty) on top of Elo, fitting both users and problems.
- Data fields `amc8ProblemNumber: 20`, `amc10ProblemNumber: 16`, `amc12ProblemNumber: 14`, `aimeProblemNumber: 0` on an AMC 12 #12 problem look like an equivalent-position mapping (what slot this difficulty would occupy on each contest). This is a cross-contest calibration aid, not shown in the UI. `solveTimeSeconds: 165` looks like an estimated or median solve time that is also not shown.

### Gaps
- The exact rating formula, K-factor, seeding source, and update cadence are not published.
- The "?" tooltip's destination content was not read.
- I could not verify that ratings actually change over time. That would need snapshots on different dates, and the Wayback Machine was not needed because the site is up.

## Q4. Math rendering and diagrams

### Takeaway
Math is **KaTeX**, rendered from LaTeX source using `\( … \)` delimiters stored in the problem JSON. Diagrams are **self-hosted static SVG files** per problem, not AoPS Asymptote PNGs, and they have **empty alt text**.

### Cited Findings
- On the 2025 AMC 10A exam page, `document.querySelectorAll('.katex')` returned 704 nodes, and MathJax `mjx-container` returned 0. `window.katex` and `window.MathJax` are both undefined globally, which points to a bundled/SSR KaTeX. The extracted page text shows KaTeX's paired MathML-plus-HTML output (e.g. "1:30, 1:30") — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A) (OBSERVED)
- Problem data stores LaTeX inline: the solution string begins "Since the terms are geometric, \\(720^2=a…" — [AMC 12A #12 `__NEXT_DATA__`](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)
- The exam page has 5 `<img>` diagrams, all `https://live.poshenloh.com/images/past-contests/amc10/2025A/{n}.svg` (problems 10, 13, 15, 19, 22), all with `alt=""`. Natural sizes are small (e.g. 354×176, 64×64), so they scale as vectors — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A) (OBSERVED)
- On a 375 px phone viewport, the problem page had `scrollWidth = 375` (no horizontal overflow) and no overflowing `.katex-display` blocks — [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)

### Inferences
- The SVG diagrams are probably redrawn or converted in-house (consistent per-problem file naming, vector format), rather than hotlinked from AoPS. Empty alt text makes them inaccessible to screen readers.

### Gaps
- I did not determine how the SVGs were produced (redrawn, converted from Asymptote, or traced from MAA PDFs).

## Q5. Accounts, progress saving, timed modes

### Takeaway
Accounts are optional, and signing in unlocks server-side progress, ratings, and weakest concepts. Signed-out exam state lives only in **sessionStorage**, one key per exam, so it is lost when the tab closes. The exam timer is a toggle (timed or untimed), and the progress dashboard is the strongest progression feature.

### Cited Findings
- Signed-out banner: "Sign in to track your progress on each problem, and to see your ratings and your weakest concepts. See a sample." — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A) (OBSERVED)
- The signed-out exam state is stored in sessionStorage under the key `examProgress:v1:/past-contests/amc10/2025A`, with fields `isStarted`, `isTimed`, `isSubmitted`, `epochStartedMs`, `timeLeftMs`, `answers[25]`, per-problem `attempts[{hintsShown, isRetrying, isRevealed}]`, `results`, `practiceLog{openedAt, activeMs, timed, answers[{num, choice, correct, answeredAt, activeMs}], startedAt}`, `signature`, and `scrollY`. localStorage held only theme (`mui-mode`), Wistia and Google Ads keys, no progress (OBSERVED, read-only inspection).
- Correctness is computed client-side the moment you pick an answer (`correct: false` was logged before "Check answers"), and the answer key ships in page props (`answer`, `answerFillIn`) — [problem page data](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)
- Progress page ("This is a sample student"; sign-in CTA "Sign in or create an account"). Contents (OBSERVED):
  - Overall rating (sample: 1120) plotted on the difficulty histogram with a shaded likely-range.
  - Rating tiles for each of eight subjects (Arithmetic 1170, Algebra 1230, Number theory 1190, Geometry 970, Combinatorics 1160, Probability and statistics 950, Logic 1120, Problem-solving techniques 1150).
  - Top-5 strongest and weakest concepts with ratings (e.g. Weakest: Mean 890, Dice (probability) 910).
  - "Every problem, by year": a heatmap grid with years as rows and problem numbers 1–25 as columns, per contest tab. Cell states are Right, Wrong, Answer seen, and Not answered. Per-exam row icons show Timed: started/finished and Untimed: some answered/all answered/all right.
  - A "Show difficulty" toggle prints each cell's rating in hundreds.
  - A summary line ("You tried 186 of 1,025 problems and got 146 right") and a "Show all 41 exams" expander.
  
  Source: [progress](https://live.poshenloh.com/past-contests/progress)
- Timed mode: a toggle next to Start, with the default duration matching the real contest (75:00 for AMC 10). The countdown is shown in the top bar, and the score uses official AMC scoring — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A) (OBSERVED)

### Inferences
- The `practiceLog` with per-answer `activeMs` (time-on-task while the tab is active) and the `hintsShown`/`isRevealed` flags is likely uploaded for signed-in users to feed both user and problem rating updates. "Answer seen" in the progress legend matches `isRevealed`.
- The `signature` field is probably a content or version hash used to invalidate stale saved state.

### Gaps
- I did not sign in (out of scope), so the server sync, the account provider, and whether anonymous sessionStorage progress migrates on sign-up are unverified.

## Q6. Mobile responsiveness

### Takeaway
The site is good on phones: single-column layout, no horizontal scroll, large lettered tap targets, readable KaTeX. The main costs are promo chrome above the fold and a floating chat button that covers content.

### Cited Findings
- At 375×812: header with LIVE logo, language menu, dark/light toggle, and Sign in. Problem text wraps cleanly, and choice buttons are tall square letter tiles. The concept chips and difficulty sparkline (with contest chips in a row) fit the width. `scrollWidth` equals the viewport — [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)
- "The Game" promo card plus the language links fill nearly the entire first phone screen, so the problem starts below the fold. The circular Chatwoot chat button sits over the lower-right content, including answer text and solution lines — [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)
- The homepage itself claims "a smartphone-optimized interface for viewing and working on these actual math contest problems" — [past-contests](https://live.poshenloh.com/past-contests)

### Inferences
- The UI is built on Material UI (MUI class names like `MuiBox-root`, localStorage `mui-mode`), with a dark theme by default in this browser profile and a manual theme toggle.

### Gaps
- I did not test the full timed exam or the progress grid at phone width. The 25-column grid is likely tight at 375 px.

## Q7. Problem-bank size, content sources, licensing

### Takeaway
6,550 problems across 268 exams (AMC 8, AMC 10, AMC 12/AHSME back to 1950, AIME back to 1983), tagged with 255 concepts. Content is licensed from the MAA, not scraped from the AoPS wiki. Solutions and hints are LIVE's own, and some solutions include video.

### Cited Findings
- "EXAMS 268 · PROBLEMS 6,550 · CONCEPTS 255 · YEARS 77" — [past-contests](https://live.poshenloh.com/past-contests) (OBSERVED). The difficulty-band totals also sum to 6,550 — [difficulty page](https://live.poshenloh.com/past-contests/difficulty)
- "All problems are used with official legal permission of the Mathematical Association of America (MAA)", repeated on every archive page with a link to maa.org/student-programs/amc — [past-contests](https://live.poshenloh.com/past-contests) (OBSERVED)
- Solutions are described as "professionally curated", "many with a video solution too". The 2025 AMC 8 solutions page ("Written & Video") had 25 video thumbnail images. The video host is Wistia (`fast.wistia.com/assets/external/E-v1.js` is loaded) — [2025 AMC 8 solutions](https://live.poshenloh.com/past-contests/amc8/2025/solutions) (OBSERVED)
- Data model per problem (from `__NEXT_DATA__`): `question`, `a`–`e`, `answer`, `answerFillIn`, `hints[2]`, `solutions`, `concepts` (semicolon string, e.g. "geometric sequence; optimization; divisibility; factor"), `seedElo`, `solveTimeSeconds`, `canonical` (e.g. "amc10/2024A/19" for a problem shared between AMC 10A and 12A), and per-contest problem-number fields — [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12) (OBSERVED)

### Inferences
- The `canonical` field means shared AMC 10/12 problems are deduplicated to one record. That probably explains why 6,550 is below the naive exam × problem count.
- Concept tags on problem pages (lowercase, e.g. "optimization", "factor") do not always match the 255-concept index names exactly, which suggests a free-text tag layer mapped onto the curated taxonomy.
- MAA licensing is a moat a new hobby site cannot easily copy. A new site would need its own licensing or must link out to the AoPS wiki or MAA.

### Gaps
- No public statement of license terms (scope, attribution, or whether third parties can get the same deal).

## Q8. Strengths and weaknesses for UX benchmarking

### Takeaway
What makes it compelling: one coherent difficulty scale reused everywhere (index, filter, problem page, user rating), real exam simulation with AMC scoring, a staged hint ladder, and a "GitHub-contributions-style" year × problem progress heatmap. Weaknesses: no search or custom practice sets, spoilers shown by default on problem pages, ratings shown without counts or uncertainty, heavy marketing chrome, and inaccessible diagrams.

### Cited Findings
**Strengths (OBSERVED)**
- The same stacked, contest-colored histogram is reused as the browse entry ([difficulty](https://live.poshenloh.com/past-contests/difficulty)), as an interactive filter on concept pages ([stars and bars](https://live.poshenloh.com/past-contests/concepts/stars-and-bars)), as a locator sparkline on problem pages ([problem 10](https://live.poshenloh.com/past-contests/amc10/2025A/problem/10)), and as the backdrop for the user's own rating ([progress](https://live.poshenloh.com/past-contests/progress)). Users learn one visual language.
- Plain-English rating semantics ("right about half of the time") and a hundreds shorthand in grid cells ("14 means about 1400") — [progress](https://live.poshenloh.com/past-contests/progress)
- Faithful exam simulation: real duration, Start/timer, a pinned "Check answers", and official 6/1.5/0 scoring — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A)
- Hint ladder after checking (Small hint → Big hint → Solution) and Retry, which encourages a second attempt before the full solution — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A)
- Lateral navigation: prev/next, back to the full exam, "Problem N in other years", concept chips linking to concept pages, and "More {subject} concepts" — [problem 10](https://live.poshenloh.com/past-contests/amc10/2025A/problem/10)
- Progress heatmap with right/wrong/seen/unanswered states and timed/untimed exam icons, plus per-subject ratings and strongest/weakest concepts. A public sample-student demo lets signed-out users preview the payoff of signing up — [progress](https://live.poshenloh.com/past-contests/progress)
- Fast, crawlable, statically generated pages with clean URLs. Printable PDFs and answer keys per exam — [2025 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2025A)

**Weaknesses (OBSERVED unless marked)**
- No search box anywhere, so there is no way to find a problem by keyword (OBSERVED on the concept index; no inputs found).
- Single-problem pages show "Answer:", both hints, and the full solution immediately with no reveal gate, even though the copy says "Attempt … then check your answer" — [AMC 12A #12](https://live.poshenloh.com/past-contests/amc12/2024A/problem/12). Solution text is also present in the exam page DOM before checking (a find for "Start" matched hidden solution text).
- Difficulty band pages are bare ID lists (e.g. "2012 AMC 8 #24") with no preview, rating, or solved status — [1800–2000](https://live.poshenloh.com/past-contests/difficulty/1800-2000)
- The histogram has no y-axis or count labels (counts live only in aria-labels), and individual problem ratings show no attempt count or confidence — [difficulty](https://live.poshenloh.com/past-contests/difficulty)
- No adaptive "next problem at my level", no custom mixed sets, and no spaced review of missed problems are visible signed-out. Practice is exam-shaped or browse-shaped only (OBSERVED absence; logged-in features unverified).
- Anonymous progress is per-tab sessionStorage and is lost when the tab closes (OBSERVED storage).
- Marketing chrome ("The Game" card, Learn LIVE, trial class, chat bubble) competes with the content, especially on mobile (OBSERVED).
- Diagram `<img>` tags have empty alt text (OBSERVED).
- The answer key ships to the client, which is fine for practice but makes client-side scoring trivially inspectable (OBSERVED in page props).

### Inferences
- For our trainer, the transferable ideas are the unified rating scale and visualization, the hint ladder, the year × problem heatmap, and real-exam scoring. The clear gaps to beat are search, spoiler-gated single-problem mode, custom sets by concept plus rating range, and adaptive next-problem selection.

### Gaps
- Logged-in features (rating updates after each attempt, any recommended-practice queue) could not be verified without an account.
