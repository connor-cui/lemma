# MathDash (mathdash.com): placement test, results/analytics, progress tracking, feature set

Research date: 2026-11-23. MathDash's site is a JavaScript single-page app: plain fetches return an empty shell, so the mathdash.com pages below were read in a real browser as a logged-out guest. Pages carry the footer "Qualification figures derived from rating + problem data, updated 2026-08-20" and a banner "mathdash.com has a new look", so the site was redesigned recently (2026). No AoPS pages were fetched. No account was created and no answers were submitted, so **the post-placement result screen and the logged-in dashboard were not observed directly**. What they show comes from MathDash's own marketing copy and samples.

Company context: co-founders Daniel Sun (CEO) and Akshaj Kadaveru (CTO), YC Winter 2024 — [Y Combinator](https://www.ycombinator.com/companies/mathdash). The YC listing is now titled "Breez Labs: Helping Companies Deploy Email Agents…" and still lists the MathDash founders. That may mean the founders have moved on to another company; the listing does not explain it (inferred, unconfirmed). Funding figures from directory sites conflict ($1.7M vs $500K) and are not reliable. Positioning has shifted: early sources (2024) describe a "chess.com for math" live arena — [MIT Solve, updated Jul 2024](https://solve.mit.edu/challenges/ai-education-assessments/solutions/91967). The 2026 site is aimed at parents ("Know exactly where your student stands") and sells a calibrated rating plus 1:1 coaching — [mathdash.com](https://mathdash.com/).

## 1. Does MathDash have a diagnostic/placement test? Format, length, problem selection

### Takeaway
Yes. The free "MathDash Rating" placement runs about 10 problems in about 15 minutes. It is adaptive: each problem is chosen from the previous answer, and it starts easy and climbs. Answers are typed in a short-answer box, not multiple choice. There are optional hints with partial credit and a skip option. No account is needed.

### Cited Findings
- Landing copy: "About 10 problems, about 15 minutes. It starts easy and gets harder — each problem is chosen from the last answer, so it climbs quickly for a strong student." It ends with "a provisional rating on the qualification curve: where they stand now, and what the next milestone is." It is "Free, no account needed", and the page advises "paper and pencil welcome" and having the student work alone — [MathDash placement](https://mathdash.com/placement)
- Observed test UI after clicking Start (guest):
  - Header "PLACEMENT · YOUR FIRST 10 PROBLEMS" with a 10-box progress strip numbered 1–10.
  - A "CALIBRATING 0 of 4" counter and the note "These start easy on purpose — get one right and the next is harder."
  - First problem (pre-algebra level): the value of 1+3+5+…+21.
  - A free-text "Your answer" field with a Submit button, plus "Show a hint" and "Skip this problem" links.
  - A "SOUND ON" toggle.
  - Scoring note: "Hints 0 of 13 · Solve it now for 1 credit. A hint caps it at 0.5." — [MathDash placement (observed in browser)](https://mathdash.com/placement)
- The placement result is a band rather than a point: "The placement rating is a band, not a point. It tightens over the first rated problems, and the result screen shows the band honestly…" — [How it works](https://mathdash.com/how-it-works)
- "About ten adaptive problems, about fifteen minutes, free. You get a provisional band placed against the targets above." — [Rating targets](https://mathdash.com/rating)
- The ladder starts below AMC 8: "most students begin with pre-algebra and school-math foundations, and the rating simply places them on it." — [How it works](https://mathdash.com/how-it-works)
- 2024 description (possibly outdated): "New users are evaluated to determine their math skills" and are assigned an ELO rating and a division; the placement method was not described — [MIT Solve](https://solve.mit.edu/challenges/ai-education-assessments/solutions/91967)

### Inferences
- "CALIBRATING 0 of 4" probably means the first 4 problems are a fast calibration stage (probably a staircase on correct answers) before the remaining 6 refine the band. This is inferred from the UI, not documented.
- Problems are probably drawn from MathDash's difficulty-rated archive. That archive mixes official AMC/MATHCOUNTS/AIME problems with community contest problems, each carrying a measured Elo-style difficulty (see Q5).
- "13 hints" probably refers to a pool of hint steps across the test or within the problem; the meaning is unclear.
- The placement does not appear to target topics. Subject ratings (algebra / geometry / combinatorics / number theory) are said to be tracked separately, but nothing says the placement balances topics.

### Gaps
- Not observed: the result screen, whether the test is timed per problem, whether any problems are multiple choice, the exact stop rule, and whether a per-subject breakdown appears after placement. Seeing these would require answering and submitting, which the brief did not allow.

## 2. What the student sees afterwards: score, rating, breakdown, recommendations, review, percentiles

### Takeaway
The student gets a provisional MathDash Rating band (an Elo-style number, roughly 400 to 2800+). It is placed on a "qualification curve" against published milestone targets, with the next milestone named. MathDash also maps ratings to named divisions (Stone to Challenger) and to per-subject ratings. Its biggest differentiator is the calibration of rating to real outcomes: for example, 1600 maps to roughly a 90% chance of AIME qualification via AMC 10.

### Cited Findings
- Rating-to-milestone table: "Six milestones, three targets each". Columns are Within reach (50%) / Target (90%) / Near-lock (99%) — [Rating targets](https://mathdash.com/rating)

  | Milestone | 50% | 90% | 99% |
  |---|---|---|---|
  | AMC 8 Honor Roll | 1175 | 1300 | 1400 |
  | AMC 8 Distinguished Honor Roll | 1325 | 1450 | 1575 |
  | AIME qualification (via AMC 10) | 1500 | 1600 | 1700 |
  | AIME qualification (via AMC 12) | 1650 | 1775 | 1850 |
  | USAJMO qualification | 1975 | 2100 | 2200 |
  | USAMO qualification | 2050 | 2175 | 2250 |

  The table is updated 2026-08-20 and labeled "Regenerated from the data… never hand-edited".
- Method, as MathDash states it — [Rating targets](https://mathdash.com/rating):
  - Ladder: the median measured difficulty of every problem slot, per competition, across all administrations.
  - Model: the same Elo expectation that updates student ratings.
  - Scoring: real contest scoring, including AMC blanks and the AIME format.
  - Cutoffs: typical recent qualification values.
  - Caveat they publish themselves: "Problems are treated as independent, so the 99% column is the softest."
- The home page and the how-it-works page say "1600 → 89% qualify for AIME", while the rating page's chart says "1600 → 90%". The two pages are slightly inconsistent — [Home](https://mathdash.com/); [Rating](https://mathdash.com/rating)
- Divisions by rating, each described by the problem content at that level — [Rating targets](https://mathdash.com/rating)
  - Stone 600–799, Iron 800–999, Bronze 1000–1199, Silver 1200–1399, Gold 1400–1599, Platinum 1600–1799, Emerald 1800–1999, Diamond 2000–2199, Expert 2200–2399, Master 2400–2599, Grandmaster 2600–2799, Challenger 2800+.
  - Gold, for example: "AMC 8 hard, AMC 10 medium/AMC 12 early… AIME 1-3".
  - Each division has a "Full detail →" page.
- Home "Fig. 2" maps rating to what it unlocks — [Home](https://mathdash.com/):
  - 700–1000: "Most beginners land here"
  - 1200: first AMC 10 problems
  - 1400: AMC 10/12 opens up
  - 1500: 50% qualify for AIME
  - 1600: 90%
  - 2100: USAJMO; 2175: USAMO
- Four subjects are tracked separately: Algebra, Geometry, Combinatorics and Number Theory. "Your weakest subject sets your ceiling — so that's the one MathDash trains next." "Difficulty unlocks are tracked per subject; qualification odds track the overall rating." — [Home](https://mathdash.com/); [How it works](https://mathdash.com/how-it-works)
- "Time to a target" estimator: the user enters a starting rating and a goal rating to get an estimate "from how long other MathDash students actually took to cover the same ground" — [Rating targets](https://mathdash.com/rating)
- A sample rated session shows each problem with its measured difficulty and the rating change. For example, "AMC 10 2021 #14 SOLVED 1530 +12" and "AIME 2017 #3 MISSED 1610 −4". The sample adds: "Every rated problem moves the number. Nothing else does." — [How it works](https://mathdash.com/how-it-works)
- Mistake review: the sample week includes "Explanations on what got missed", and "Hints when stuck" is a Premium feature. Hints and explanations are paid ("Hints and explanations when your student is stuck" is listed under Premium) — [How it works](https://mathdash.com/how-it-works); [Courses](https://mathdash.com/courses)
- Percentile-style context comes from the public "AMC results" pages rather than from the student's own result — [2024 AMC 10A results](https://mathdash.com/official/2024-amc-10a):
  - official cutoffs (HR 105, DHR 132, AIME 94.5)
  - the official score distribution histogram
  - a histogram of MathDash users' self-reported scores
  - a public scoreboard of users' scores with emoji badges
  - an "Add My Score" button
  - The index covers AMC 8/10/12, AIME, USAJMO and USAMO from 2009-10 to 2026-27 — [AMC results](https://mathdash.com/official)

### Inferences
- The "result" is mainly one calibrated number with a probability attached, plus a next target. That is a parent-friendly summary, not a detailed diagnostic report.
- The per-topic breakdown probably fills in over later rated problems, not from the 10-problem placement alone. Ten problems cannot give four reliable subject ratings.
- No source mentions national percentiles for the student's own rating. The qualification probabilities do that job.

### Gaps
- No direct view of the placement result screen or the dashboard. It is unknown whether a strengths/weaknesses list or a per-problem review appears right after placement.

## 3. How progress is tracked over time

### Takeaway
Progress is the rating over time, overall and per subject. Only rated problems and rated mocks move it; trainer practice does not. Paid plans add weekly parent reports and a "personalised curriculum" with a single "Up next" item. No streak mechanics were found in current copy.

### Cited Findings
- "Every rated mock your student takes is scored against its measured difficulty, so the rating moves on evidence rather than effort." "Trainer practice sharpens them for those mocks without moving the number." — [How it works](https://mathdash.com/how-it-works)
- Timed AMC, MATHCOUNTS and AIME mocks "are what move the MathDash Rating — up when they're ready, down when they're not." — [Premium](https://mathdash.com/premium)
- On a bad day, "Very little. It is an average over many rated problems, and it starts as a band rather than a point." — [How it works](https://mathdash.com/how-it-works)
- Sample weekly report ("Fig. 3") — [Home](https://mathdash.com/):
  - "RATING 1487 → 1543 +56 THIS MONTH"
  - "TARGET 1600 — 90% QUALIFY FOR AIME"
  - "ALGEBRA 1602 · GEOMETRY 1488 · COMBINATORICS 1401"
  - "→ NEXT: COUNTING FOUNDATIONS"
  - a coach note
  - It is delivered weekly in a "parent portal".
- Home "Fig. 1" is a "year of training" rating chart, with the 1300/1450/1600 targets drawn as dotted lines (labeled sample) — [Home](https://mathdash.com/)
- Platform tier includes "Parent progress reports" and "A personalised curriculum — courses ordered around what the rating says they need, one 'Up next' at a time" — [Premium](https://mathdash.com/premium)
- Seasons: the contests page shows "Fall Season 2026 · Week 3 of 8 · until Sat, Nov 28", and "Season Finalist" badges appear on scoreboards — [Contests](https://mathdash.com/contests); [2024 AMC 10A results](https://mathdash.com/official/2024-amc-10a)
- Users can log their real AMC scores ("Add my scores") — [AMC results](https://mathdash.com/official)

### Inferences
- Retesting is continuous rather than scheduled: every rated mock or duel re-estimates the rating, so there is no separate "retest".
- MathDash cleanly separates rated (measurement) from unrated (training). That separation is a notable design choice.

### Gaps
- Streaks, badges beyond season/emoji markers, and the exact charts in the logged-in dashboard were not visible.

## 4. Full feature list; free vs paid

### Takeaway
MathDash combines four things: a rated competitive arena (duels, leaderboards, live and community-hosted contests), a huge archive of user-made mock contests and minis, a structured paid curriculum, and paid 1:1 coaching. Free covers the rating, rated problems, duels and the leaderboard. Platform ($100/month) adds hints, the curriculum, mocks and parent reports. Coaching starts at $300/month.

### Cited Findings
- **Pricing** — [Premium](https://mathdash.com/premium); [Home](https://mathdash.com/)
  - Free ($0): placement rating that updates with every rated problem; rated problems and rated duels; the leaderboard.
  - Platform, $100/month with a 7-day trial: "A hint on every problem — step by step"; personalised curriculum; mock exams; parent progress reports.
  - Platform + Coach, from $300/month: 1:1 matched coach, weekly sessions, direct contact. (Human coaching is excluded from Lemma's scope; noted only.)
  - Financial aid is available by email.
- **Competitive / gamified** — [How it works](https://mathdash.com/how-it-works); [Home](https://mathdash.com/)
  - "Rated duels against another student, a leaderboard per subject, and a number that visibly went up this week."
  - "contests students write and host themselves. The rated ones count."
- 2024 arena description (possibly outdated): live synchronous competitions "similar to Kahoot", divisions, ELO, points, leaderboards, post-competition discussion rooms, user-created problems, and a solo practice option — [MIT Solve](https://solve.mit.edu/challenges/ai-education-assessments/solutions/91967). Matches lasted 2 minutes and daily contests ran tournaments of 200+ competitors — [Fondo blog](https://fondo.com/blog/mathdash-launches). Earlier modes reportedly included "Contest Math" and "Lightning Math", and live competitions with cash prizes — [search summary of Codeforces blog](https://codeforces.com/blog/entry/125438) and [Math in the Matrix](https://mathinthematrix.wixsite.com/mitm/competition-mathdash-mitm-1). These pages were not fetched directly, so treat them as weakly sourced.
- **Contests hub** — [Contests](https://mathdash.com/contests)
  - Weekly "Community contests" with "Host a contest →", a "Contest of the week" with solver ratings (e.g. "rated 4.6 by 5 solvers"), and "Top hosts, last 90 days" counts.
  - Category tabs: Hot, MATHCOUNTS, AMC 8/10/12, Blitz, AIME, Olympiad, Problem Set, Educational, Arithmetic, AMC Mini, ARML, Daily Decathlon, HMMT, AHSME.
  - "Educational Minis": leveled tracks Level I (AMC 8, Beginner) through Level V (Late AIME), each split into Algebra, Combinatorics, Number Theory and Geometry.
  - Example: "Algebra Mini I - 1…54+". Each mini is 15 minutes, carries a difficulty number (410, 450, … 750), and shows an "Autorated" tag, a play count, a star rating and a "Handout" tag.
  - "Algebra Level 1" spans difficulty 410–1200 with level descriptors, and finishing a level enters the student in a "Hall of Fame".
  - "The first mini in this level is free to try as a guest. Create a free account to unlock the rest."
- **Mock exams** — [Mocks](https://mathdash.com/mocks)
  - Filters: AMC 8/10/12, AIME, USAJMO, USAMO, Olympiad, MATHCOUNTS, ARML, HMMT. Sorts: Most reviewed, Most popular, Newest, Most registrants.
  - "Take it like the real thing: full length, timed, no breaks", linked to test-taking tips.
  - Full-length mocks are mostly community-written (e.g. "2023 ZeMC 8", 40 min, 4.9/5 from 24 reviews), plus some official ones such as "1985 AMC 8".
  - "Shorter practice sets": AMC 8 MINI 1–34 at 8 minutes each.
  - Tags: "Rated" or "Autorated", with review stars and attempt counts.
- **Problem archive** — [Problems](https://mathdash.com/problems)
  - "Search the archive by topic, source, or problem number."
  - Each problem shows a difficulty number (e.g. 1000, 1018, 1160), its source (e.g. "2021 ADMC #R1-6", "CMC ARML Relay 2019"), the proposer's handle, and KaTeX-rendered statements.
- **Curriculum** (Premium) — [Courses](https://mathdash.com/courses); [Premium](https://mathdash.com/premium)
  - Core volumes:
    - Volume 1: 22 chapters, rating 400+, 2–4 months
    - Volume 2: 44 chapters, 800+
    - Volume 3: 50 chapters, 1200+
    - Volume 4: 45 chapters, 1600+
    - Volume 5: 16 chapters, 2000+
  - Proofs 1, 2 and 3 (1200+, 1800+, 2400+).
  - Prealgebra, Algebra 1, Algebra 2 and Precalculus problem books (50 chapters each).
  - "Every chapter feeds the same rating."
- **Contest coverage**: Math Kangaroo, MOEMS, Noetic, NSF, MATHCOUNTS, AMC 8, BMMT, AMC 10/12, AIME, ARML, HMMT, SMT, BMT, CMIMC — [Premium](https://mathdash.com/premium)
- **Other features**
  - AMC results/cutoffs pages with community score histograms and scoreboards — [AMC results](https://mathdash.com/official)
  - A "Test-taking tips" page and a parent portal (footer links)
  - A Google Translate language selector covering 16 languages (observed on /problems)
  - Sign in with Google for accounts — [Lobby](https://mathdash.com/lobby)
- **AI use** (2024, possibly outdated): a customized ChatGPT helps brainstorm problems and "labels problems by concept and difficulty". AI or NLP checks answers. An ML recommender was "in development" — [MIT Solve](https://solve.mit.edu/challenges/ai-education-assessments/solutions/91967)
- No app-store listing for MathDash was found. AMC apps that turned up in search are unrelated products — [WebSearch results, e.g. App Store "AMC Math"](https://apps.apple.com/us/app/amc-math/id6758410205)
- Third-party review site AIChief describes MathDash as arithmetic drills, which does not match the current product. That review is unreliable and possibly about an older or different product — [AIChief](https://aichief.com/ai-education-tools/mathdash/)

### Inferences
- The free tier is generous on measurement and competition but withholds hints and explanations. Full solutions on problems may sit behind Premium; not confirmed.
- There is no AI tutor in the current marketing. Help comes from step-by-step hints (paid) and human coaches.
- No Reddit, YouTube or press reviews of substance were found. Independent evidence on quality is thin.

### Gaps
- Not verified: whether written or video solutions exist for archive problems, what a duel looks like in 2026, and whether the old 2-minute live arena still exists. The /lobby page now requires login.

## 5. How problems are tagged by topic and difficulty

### Takeaway
Every problem carries a numeric difficulty on the same Elo scale as student ratings. The number is measured from how MathDash students actually perform on the problem, so each problem is in effect a rated "opponent". Topics use four subjects (Algebra, Geometry, Combinatorics, Number Theory), with finer concept tags in courses and minis.

### Cited Findings
- "Each problem carries a difficulty measured from how MathDash students actually perform on it… Every rated mock is a set of rated opponents." — [How it works](https://mathdash.com/how-it-works)
- Example difficulties from the sample session: AMC 10 2019 #12 = 1450, MATHCOUNTS State Sprint #24 = 1380, AIME 2017 #3 = 1610. The archive shows numbers such as 1000–1160 for ADMC and CMC ARML problems — [How it works](https://mathdash.com/how-it-works); [Problems](https://mathdash.com/problems)
- Contest-slot ladder: the median measured difficulty per problem number per competition is used to map AMC/AIME slots to ratings. Division descriptions follow from it, for example Platinum = "AIME #2-#6" and Emerald = "AIME #5-#10" — [Rating targets](https://mathdash.com/rating)
- Four subject ratings are tracked separately: Algebra, Geometry, Combinatorics, Number Theory — [How it works](https://mathdash.com/how-it-works)
- Minis are organised by subject × level (I–V), and courses are "organized by subject and concept" — [Contests](https://mathdash.com/contests); [Courses](https://mathdash.com/courses)
- 2024: AI (a customized ChatGPT) was used to label problems by concept and difficulty, and a committee screens problems — [MIT Solve](https://solve.mit.edu/challenges/ai-education-assessments/solutions/91967)
- Community contests have an "Autorated" tag, which suggests they are rated automatically from solver data. "Rated" contests are a separate tag — [Mocks](https://mathdash.com/mocks)

### Inferences
- Difficulty is probably a hybrid: AI or editorial seeding first, then Elo updates from attempts. Treating each problem as a rated opponent is what lets student ratings and problem ratings share one scale.
- What this means for Lemma, which has no accounts and no server data: crowd-measured difficulty is not possible. A static difficulty proxy is, built from contest and problem number, for example a slot-to-rating ladder like MathDash's "median difficulty per slot". With that, Lemma could run a local Elo-style placement (about 10 adaptive problems, a band rather than a point, per-subject estimates) and show a qualification-curve-style "next milestone". MathDash's milestone numbers are its own model and should not be copied as fact.

### Gaps
- No documented details on the Elo K-factor, the initial problem difficulties, or how the four subject ratings combine into the overall rating.
