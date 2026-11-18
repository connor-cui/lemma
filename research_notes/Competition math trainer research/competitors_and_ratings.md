# Competitor Platforms (excluding Potion Loops/Potion Notes) and Difficulty Rating Systems, incl. Evan Chen's MOHS

Research date: 17 Nov 2026. "Cited Findings" are things observed directly: source code, live pages, public APIs, archived pages. "Inferences" are my own reasoning and are labeled as such. No accounts were created and nothing was signed in to. Problem statements were not copied.

---

## A. "AMC Trainer": which sites use the name, and what each one does

### Takeaway
Two separate live sites use the name. **amctrainer.com** (repo andrewboldi/AMC-Trainer, LGPL-2.1) is the actively developed one. It is a one-problem-at-a-time random trainer with filters for exam, subject, difficulty (1–10) and year, plus an optional timer, bookmarks, a review mode for missed problems, simple stats, and optional Google sign-in for cloud sync. Its difficulty numbers are a fixed lookup from exam and problem number, not data from attempts. **amctrainer.org** (repo megagames-me/amc-trainer, AGPL-3.0) requires Google sign-in. It serves random problems filtered only by contest, its marketing copy has been heavily SEO-optimized, and it has no difficulty system.

### Cited Findings

**Candidate 1: amctrainer.com ("AMC Trainer!")**
- URL https://www.amctrainer.com/. Repo https://github.com/andrewboldi/AMC-Trainer: 15 stars, 2 forks, LGPL-2.1, TypeScript/Svelte, created Jan 2021, last push 3 Nov 2026. The README links to "AMCapp" issues under the user cbracketdash. — [GitHub API/README](https://github.com/andrewboldi/AMC-Trainer)
- Architecture: a static SvelteKit site on GitHub Pages and a Cloudflare Worker REST API on D1 (SQLite). A Python scraper pulls problems, solutions and answers from the AoPS wiki and POSTs them to an API-key-protected ingest endpoint. The frontend renders the HTML, typesets with KaTeX, and proxies AoPS images. — [CLAUDE.md](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/CLAUDE.md)
- API: `GET /api/problem/random?level=&subject=&difficulty_min=&difficulty_max=` (the client also sends `year_min`/`year_max`), `GET /api/problem/:id`, `GET /api/stats`, `POST /api/problems/ingest`, and an image proxy restricted to AoPS domains. — [CLAUDE.md](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/CLAUDE.md), [aopsClient.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/services/aopsClient.ts)
- **Problem bank (verified from the live public stats endpoint on 17 Nov 2026):** 4,560 problems in total. By exam: AIME 1,035, AJHSME 350, AMC_10 1,250, AMC_12 1,250, AMC_8 675. By subject: algebra 1,438, geometry 1,438, combinatorics 872, number theory 812. — [/api/stats](https://wandering-sky-a896.cbracketdash.workers.dev/api/stats)
- **Difficulty system:** a "universal 1–10 scale with cross-exam overlaps," assigned purely by exam and problem-number band:
  - AMC 8: #1–8 = 1, #9–16 = 2, #17–21 = 3, #22–25 = 4
  - AMC 10: #1–5 = 2, rising one level per five problems to #21–25 = 6
  - AMC 12: #1–5 = 3 up to #21–25 = 7
  - AIME: #1–3 = 6, #4–6 = 7, #7–9 = 8, #10–12 = 9, #13–15 = 10

  — [worker/README.md](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/worker/README.md)
- **Topic tags:** four subjects (algebra, geometry, combinatorics, number_theory). The scraper assigns them from a local "amcSubjects" directory of hand-sorted files (filename → subject). That directory is not in the repo. — [scraper.py](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/worker/scraper.py)
- **Customization settings:**
  - Exam levels can be multi-selected (AMC 8/10/12/AIME).
  - One subject filter (or all subjects).
  - Difficulty min/max on the 1–10 scale.
  - Year range (1983 to 2025).
  - Timer on/off with a configurable number of seconds (default 180).
  - Review mode: Off, Review (missed problems), or Bookmarks.
  - Cosmetic options: colors, font, zen mode, image wiggle.

  — [types/index.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/types/index.ts), [settings.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/stores/settings.ts), [SettingsModal.svelte](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/components/SettingsModal.svelte)
- **Attempt history and stats:** saved to localStorage as `answerHistory`, one record per attempt (problemId, subject, difficulty, correct, timestamp), capped at the last 500 records. A separate missed-problem list drops a problem once it is answered correctly. The stats modal shows overall correct/total and accuracy, a per-subject bar, and per-difficulty-band accuracy. There is also a streak counter. — [stats.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/stores/stats.ts), [StatsModal.svelte](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/components/StatsModal.svelte)
- **Bookmarks:** a localStorage list of problem IDs with a toggle. — [bookmarks.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/stores/bookmarks.ts)
- **Accounts:** sign-in is optional, Google only, through Firebase Auth (popup). When signed in, settings, stats, missed IDs and bookmarks are synced as JSON blobs to a `user_data` D1 table, with a 5-second debounced PUT. Without sign-in, everything stays in localStorage. — [auth.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/services/auth.ts), [sync.ts](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/src/lib/services/sync.ts), [0001_add_user_data.sql](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/worker/migrations/0001_add_user_data.sql)
- **Other UI features:**
  - A scratch drawing canvas (DrawingCanvas.svelte).
  - Previous/next problem buttons.
  - Confetti on a correct answer.
  - A "report" icon.
  - Answer format: one letter for AMC; three digits with leading zeros for AIME.

  — [repo tree](https://github.com/andrewboldi/AMC-Trainer), [amctrainer.com landing page](https://www.amctrainer.com/)
- Recent development:
  - Apr 2026: Google sign-in, cloud sync, bookmarks, 3-way practice mode, multi-level select, year filter, review mode and history.
  - Sep 2026: fixed "D1 quota exhaustion and auth bypass."
  - Oct–Nov 2026: KaTeX display math, keeping AoPS PNGs for Asymptote diagrams, image centering.

  — [commit log](https://github.com/andrewboldi/AMC-Trainer/commits)
- Random selection used to rely on `ORDER BY RANDOM()`, which cost about 4.6k D1 row reads per problem. The worker now filters an in-memory index cached in a single-row table. — [0002_add_problem_index.sql](https://github.com/andrewboldi/AMC-Trainer/blob/HEAD/worker/migrations/0002_add_problem_index.sql)
- The landing-page copy is informal and emoji-heavy ("Emojis courtesy of my mom"). The /play page offers Sign in, a streak count of 0, Submit, a timer and a bookmark icon. — [amctrainer.com](https://www.amctrainer.com/), [/play](https://www.amctrainer.com/play)

**Candidate 2: amctrainer.org ("AMC Trainer", megagames-me)**
- URL https://amctrainer.org/. Repo https://github.com/megagames-me/amc-trainer: 8 stars, AGPL-3.0, Svelte with Prisma/PostgreSQL, created Jan 2023, last push 18 Jan 2026. The last commits are mostly "add seo" / "revise main page". Open issues include "Is this still being worked on?". — [GitHub API](https://github.com/megagames-me/amc-trainer)
- Sign-in is required for the trainer: `/trainer` redirects with `?error=auth` when there is no session. Auth is Auth.js with Google only. — [hooks.server.ts](https://github.com/megagames-me/amc-trainer/blob/HEAD/src/hooks.server.ts), [trainer/+page.server.ts](https://github.com/megagames-me/amc-trainer/blob/HEAD/src/routes/trainer/+page.server.ts)
- Data model: the Profile stores only aggregate counters (problemsRight, problemsWrong, problemsSkip), a single current problem, and a contest preference (AMC8/AMC10/AMC12/AHSME/ANY). There is no per-attempt history table, no topic tags and no difficulty field. Problems are chosen by `ORDER BY random()` filtered by contest type. — [schema.prisma](https://github.com/megagames-me/amc-trainer/blob/HEAD/prisma/schema.prisma), [api/trainer/+server.ts](https://github.com/megagames-me/amc-trainer/blob/HEAD/src/routes/api/trainer/+server.ts)
- The landing page claims "5,000+ AMC problems… 1950–2026", "2,000+ Students Practicing", "92% Score Improvement", "Timed Practice Tests", and has a named student testimonial. It also has a contest archive (AMC 8/10/12/AHSME) and a GNU AGPLv3 footer. The repo's scraped data file is tools/result.json (about 35 MB). — [amctrainer.org](https://amctrainer.org/), [repo tree](https://github.com/megagames-me/amc-trainer)

### Inferences
- When people say "AMC Trainer" they most likely mean **amctrainer.com**. It has the exact name, the larger repo, and recent activity. amctrainer.org is a smaller clone with the same name.
- amctrainer.com does well at low-friction, single-problem drilling: no sign-in needed, filters (exam × subject × difficulty × year), review of missed problems, bookmarks, a timer, and cloud sync for anyone who wants it.
- Its main weakness is difficulty. The 1–10 rating is a deterministic function of problem position, so two problems at the same slot always get the same rating, and it never learns from user attempts. The stats are shallow: accuracy only, no time-per-problem, no trends over time, and history is capped at 500 records.
- amctrainer.org's metrics ("92% Score Improvement", "2,000+ students") come with no methodology. Together with the SEO-focused commits, this suggests they are marketing placeholders rather than measured figures. **Do not copy that pattern.**
- Licensing: LGPL-2.1 and AGPL-3.0 code can be studied. Copying AGPL code would oblige a hosted derivative to release its source. Both sites rely on content scraped from the AoPS wiki. MAA holds the copyright on the problems.

### Gaps
- I did not check whether amctrainer.com's difficulty band or subject tags are shown on the problem page itself during use. I did not interact with the trainer.
- amctrainer.org's "5,000+" figure was not verified. I did not count tools/result.json.
- No usage numbers exist for either site.

---

## B. The "other popular AMC training app" with a possibly broken site and an available GitHub repo

### Takeaway
The best candidate is **Trivial (amctrivial.com)**, repo vqbc/trivial: about 60 stars, 23 forks, MPL-2.0, and the most-starred AMC-practice repo found. Its live problem fetching broke when AoPS put its wiki behind a Cloudflare check. Its GitHub issues document "Failing to Load Resource from AOPS API" (Jan 2026) and "Handle the blocked AoPS wiki API without hanging" (Oct 2026). It now serves a bundled JSON snapshot for problems, while articles and search still fail. Weaker candidates are MAA Contest Tester (maatester.com, GPL-3.0), iuruoy-shao/training-problems (an adaptive Flask app with an ML topic classifier, no license), and virtual-olympiad (a dead Heroku app).

### Cited Findings

**Trivial: amctrivial.com / github.com/vqbc/trivial**
- Repo facts:
  - Description: "Art of Problem Solving Wiki reader, focused on showing and filtering problems by subject, test, difficulty."
  - Stars and license: 60 stars, 23 forks, MPL-2.0.
  - History: created July 2020, last push 13 Nov 2026 (automated "Update page lists" commits every other day).

  — [GitHub API](https://github.com/vqbc/trivial)
- About page:
  - Started in 2020 and built by Andi Chang with volunteers on GitHub and Discord.
  - Stack: React, Vite, KaTeX, rc-slider and Vega.
  - Says features were "loosely inspired by resources like Alcumus and IXL," including answer checking and streaks.
  - Claims "tens of thousands of learners from over a hundred countries."
  - Text comes from the AoPS Wiki; AMC problems are copyrighted by the MAA.

  — [amctrivial.com/about](https://amctrivial.com/about/)
- Observed live on 17 Nov 2026: the home page has AMC 10/12 Training, AMC 10/12 Mocks, Practice Mode, Problem Sets, Search, History and Stats. Practice Mode offers:
  - Random/Select tabs.
  - Subject and test tag inputs.
  - A year slider (default 2010–2026).
  - A difficulty slider (0–10).

  A random problem loaded from bundled `/data/aops/<contest>.json` and `/data/allproblems.json`, with figures served locally as PNGs and KaTeX rendering. It offers "Check Answer," "Solutions," "View on the AoPS Wiki," and "Print this page." The site is hosted on GitHub Pages: deep paths like /practice return the GitHub Pages 404. — [amctrivial.com](https://amctrivial.com/) (browser observation)
- **Breakage evidence:**
  - Issue #24 (opened Jan 2026, still open) reports that problems don't appear in Practice Mode because AoPS API fetches fail.
  - Issue #32 (Oct 2026) says AoPS "now puts the wiki behind a Cloudflare check," so browser `api.php` calls fail. Article, theorem and test pages hang on "Loading…", and Search fails silently. Bundled problems are unaffected.
  - Wayback captures of amctrivial.com show failed/empty snapshots for most months from Apr 2025 to Apr 2026.

  — [issue #24](https://github.com/vqbc/trivial/issues/24), [issue #32](https://github.com/vqbc/trivial/issues/32), [Wayback CDX](https://web.archive.org/cdx/search/cdx?url=amctrivial.com)
- **Difficulty system:** `computeDifficulty(test, num, year)` is a hand-coded lookup table based on the AoPS Wiki Competition Ratings, in fractional steps:
  - AMC 8: 0.25 (#1–3) up to 2 (#24–25).
  - AMC 10: 1 (#1–3) up to 4.5 (#25).
  - AMC 12 and AIME: further cases in the same function.
  - Non-AMC tournaments (HMMT, PUMaC, BMT…): a per-problem rating from an archive.

  The UI says the levels "are just determined by test and problem number, and may be inaccurate for old exams." — [problems.js](https://github.com/vqbc/trivial/blob/HEAD/src/lib/problems.js), [DifficultyInfo.jsx](https://github.com/vqbc/trivial/blob/HEAD/src/components/DifficultyInfo.jsx)
- **Topic system:** 19 AoPS wiki category pages, for example "Introductory Algebra Problems", "Intermediate Number Theory Problems", "Olympiad Geometry Problems", "3D Geometry". They are queried as the AoPS categories. — [constants.js](https://github.com/vqbc/trivial/blob/HEAD/src/lib/constants.js)
- **Stats:** localStorage counters only (numProblems, numAnswered, numCorrect, numRetry, longest numStreak, numToday, numSets, numArticles). They are shown as a Vega chart with first-try correct, correct on retry, and incorrect. **History** is localStorage `pageHistory`, capped at 50 deduplicated entries, with re-openable URLs for single problems or batches. **There are no accounts.** — [stats.js](https://github.com/vqbc/trivial/blob/HEAD/src/lib/stats.js), [history.js](https://github.com/vqbc/trivial/blob/HEAD/src/lib/history.js), [Stats.jsx](https://github.com/vqbc/trivial/blob/HEAD/src/components/Stats.jsx)
- Sharing: problem sets are encoded in the URL (`?problems=A|B|C&testyear=&testname=`), so a set can be shared or printed. — [history.js](https://github.com/vqbc/trivial/blob/HEAD/src/lib/history.js)
- Derivatives exist, for example nonidino/lemma ("an amctrivial-style AMC 12 trainer… build sets by theorem or technique") and RapidFAMAT ("amctrivial but famat"). — [GitHub search](https://github.com/nonidino/lemma)

**MAA Contest Tester (maatester.com)**
- Live page features:
  - Desktop client download (Electron).
  - "Log in with…" (provider not visible).
  - Full contests: AMC 8 from 1999, AMC 10/12 from 2000, AIME from 1983, AJHSME 1985–98 and AHSME 1973–99.
  - Automated grading, autosaved progress, and "Levels and Achievements."
  - © 2021–2026 Juni C. Kim and Tei D. Kim.

  — [maatester.com](https://maatester.com/)
- Repos (all GPL-3.0): MAA-Contest-Tester/website (1 star, last push Apr 2025), /desktop (last push 2021), and /search (11 stars). The search repo's dataset `main.json` has about 17,000 problems from AoPS forum threads, each with source, links, statement and **tags** (combinatorics, functional equations…). GitHub Actions refreshes it weekly as a release. — [search README](https://github.com/MAA-Contest-Tester/search), [org repos](https://github.com/MAA-Contest-Tester)
- search.maatester.com is live: instant keyword search and a printable handout builder. — [search.maatester.com](https://search.maatester.com/)

**iuruoy-shao/training-problems ("The AMC Problem Trainer")**
- Description: "sources past AMC problems adaptively." The app uses Flask with login, registration and email verification, a profile page, and problem status icons. The repo includes scraped JSON of AMC 8/10/12 problems with solutions, problem_labels.csv, hierarchical topic-classifier notebooks, and a DistilBERT model on Hugging Face trained on AMC 10 2019–2022. 3 stars, **no license**, last push Oct 2024. — [repo](https://github.com/iuruoy-shao/training-problems)

**Other GitHub items found (low traction)**
- rancharles/virtual-olympiad: hosted AMC/AIME mock contests with friends. The Heroku URL returns 404, so the app is dead. — [repo](https://github.com/rancharles/virtual-olympiad)
- MIT/GPL scrapers and randomizers: anshgandhi4/AMC-Problem-Randomizer (GPL-3.0), victorliu5296/AoPS-downloader (Apache-2.0), ryanrudes/amc. — [GitHub search API results](https://api.github.com/search/repositories?q=amc+problems&sort=stars)
- Regional clones: Drona-Thoka/ICTM-Trainer (MIT, includes a Discord bot) and aperson31415/mo-train (Australian MOs). — [GitHub search](https://github.com/Drona-Thoka/ICTM-Trainer)

### Inferences
- Trivial fits the user's description best: it is popular, it has a GitHub repo, and its site is partly broken (Cloudflare blocked its live AoPS fetches through 2025–26).
- Its strengths are filtering, batch/set building with shareable URLs, a print layout, broad contest coverage (AMC plus HMMT, PUMaC, BMT), and fast load from static JSON.
- Its weaknesses are no accounts, no per-attempt history, counter-only stats, and positional difficulty.
- **Main lesson for a new trainer:** do not depend on live AoPS wiki API calls from the browser. Pre-ingest content, and decide what licensing permits.
- MPL-2.0 is file-level copyleft. Unmodified Trivial files can be reused if MPL files stay MPL. Its scraped AoPS/MAA content is not covered by that license.
- iuruoy-shao's labeled topic data (problem_labels.csv) could seed topic classification. It has no license, though, so it cannot legally be reused without permission.

### Gaps
- I could not confirm which app the user actually means. "Broken site + GitHub repo" also loosely fits MAA Contest Tester (its website repo has been idle since Apr 2025) and amctrainer.org.
- I did not count the problems in Trivial's bundled `allproblems.json`.
- I did not review Reddit or AoPS threads about Trivial's outage (reddit.com was not fetched).

---

## C. Other serious platforms worth comparing (adaptive selection, ratings, stats)

### Takeaway
The two most relevant models for "better difficulty" are **LIVE by Po-Shen Loh**, which gives every AMC 8/10/12/AIME problem an Elo-like rating learned from user attempts (6,550 problems), and **AoPS Alcumus**, a Bayesian logistic model with hidden student and problem scores and per-topic 0–100 ratings. **MathDash** sells a calibrated rating mapped to qualification odds ("1600 → 89–90% qualify for AIME"). Khan Academy's mastery levels are the standard mastery-ladder pattern.

### Cited Findings

**LIVE by Po-Shen Loh: past-contests archive**
- The difficulty page says it covers "6,550 problems" across AMC 8, AMC 10, AMC 12 and AIME. Ratings are "dynamically update[d]… based upon real people's attempts… similar to the Elo rating system." It shows a histogram per contest and browsing by 200-point bands:
  - Ratings run roughly 200 to 3,800.
  - Band counts sum to 6,550, peaking at 1,400–1,600 with 930 problems.

  — [live.poshenloh.com/past-contests/difficulty](https://live.poshenloh.com/past-contests/difficulty)
- Each problem page shows "Difficulty rating: N" (2010 AMC 8 #9 = 960) and links to a full timed exam, all solutions and the answer key. It also has browse-by-concept, Spanish/Chinese versions, and a "Play The Game" multiplayer mode (same problem, shared clock, hints, chat). The site states "All problems are used with official legal permission of the MAA." — [problem page](https://live.poshenloh.com/past-contests/amc8/2010/problem/9)
- A search snippet shows 2024 AMC 10A #12 rated 1290. — [snippet via search](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12)

**AoPS Alcumus**
- Model: every student and every problem has a hidden score, and the probability of a correct answer is logistic in their difference, "the same curve underlying chess ratings." Ratings start from a prior and update by Bayesian updating. Topic rating (0–100) is the probability of answering the topic's average problem correctly. Selection is partly random: it chooses between the current topic and review of passed topics, down-weights problems already seen, weights by the student's rating, and shifts with a difficulty setting. — [AoPS blog: Alcumus under the hood](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Secondary sources (search summary, not fetched directly): a green bar means "passed," blue means "mastered," and the Hall of Fame cutoff is an overall rating of 97.6. — [AoPS wiki: Alcumus](https://artofproblemsolving.com/wiki/index.php/Alcumus)

**MathDash (mathdash.com)**
- Landing page, 17 Nov 2026:
  - A "calibrated MathDash Rating that predicts real contest results," moved by **rated timed mocks**.
  - Tracked separately in algebra, geometry, combinatorics and number theory ("your weakest subject sets your ceiling").
  - A 15-minute placement test.
  - Published targets: AMC 8 Honor Roll 1300, DHR 1450, 1500 = 50% AIME qualification, 1600 = 90% (elsewhere "89%"), 2100 = USAJMO, 2175 = USAMO.
  - Duels, leaderboards, and student-hosted contests.
  - The rating is free. The platform costs $100/month (hints, curriculum, mocks); coaching starts at $300/month.

  — [mathdash.com](https://mathdash.com/) (browser observation)
- A 2024 Codeforces post announced a MathDash olympiad rating/leaderboard, with IMO-level problems at roughly 2100–3000. — [Codeforces mirror](https://mirror.codeforces.com/topic/131737/en2?locale=en)

**Khan Academy mastery**
- Levels run Not started → Attempted → Familiar → Proficient → Mastered, with mastery points per skill (older help posts give 50/80/100). Course mastery % counts skills at Proficient or above. The thresholds changed across versions. — [Khan help: mastery levels](https://support.khanacademy.org/hc/en-us/articles/5548760867853), [Khan help: self-paced mastery](https://support.khanacademy.org/hc/en-us/articles/360007253831-What-is-self-paced-Mastery)

**Achievable AMC course**
- Search results said the AMC 10/12 course "has been archived and is not available for purchase." This was not verified on the page. — [Achievable AMC 12 exams](https://app.achievable.me/study/amc-12/exams)

### Inferences
- Po-Shen Loh's archive already does what this project might want: learned difficulty per problem, using the original MAA problems with permission. It looks like the strongest free competitor on difficulty and has big structural advantages (traffic, MAA permission). A new trainer should match it on learned ratings and beat it on training workflow: review queues, topic-weakness targeting, and personal stats.
- Alcumus's model (logistic student-vs-problem with Bayesian updates, plus a topic-level probability) is a well-documented pattern that is easy to explain. Its "topic rating = P(correct on average problem)" framing is user-friendly and worth adapting.
- MathDash's "rating → qualification probability" mapping is the most motivating display. It needs real outcome data to calibrate, though, and unverified percentages should not be copied.
- Features not to copy:
  - Paywalled hints.
  - Unverifiable outcome claims.
  - Mastery systems that demote students in ways they can't see (Khan's rules changed several times and confused users, per the help-thread history).

### Gaps
- Not researched due to scope and time: Brilliant, AoPS For The Win (FTW), MATHCOUNTS-specific trainers, ZetaMac.
- I did not verify the size of Alcumus's problem bank, or how Po-Shen Loh's ratings are seeded and their K-factor.
- I did not inspect MathDash's trainer behind login.

---

## D. Evan Chen's rating system (MOHS)

### Takeaway
MOHS (Math Olympiad Hardness Scale) runs from 0M to 60M in steps of 5M, with 50M the practical maximum. It is Evan Chen's **personal, subjective** rating of **olympiad proof problems** only: IMO and USAMO from 2000, USA TST and TSTST from 2014, and USEMO. It covers **no AMC or AIME problems**. By design it excludes the ISL and junior olympiads (so no USAJMO). Its 0M floor is "Sub-IMO," so the whole AMC/AIME range would sit at or below 0M. It cannot be calibrated against a general AMC/AIME population. In 2024 Chen publicly called it "a mistake" for intermediate-advanced students.

### Cited Findings
- The current PDF is dated **22 July 2026**: "personal ratings of difficulties of problems from selected recent contests." The scale goes from 0M to 60M in 5M increments; few problems exceed 50M, so in practice it is a 0–50M scale. — [MOHS PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf)
- Level definitions (paraphrased), each anchored to an IMO slot:
  - 0M = "Sub-IMO," solvable by a strong honors student without olympiad training.
  - 5M = very easy.
  - 10M = easy IMO 1/4.
  - 15M = somewhat easy, the easiest that could be IMO 2/5.
  - 20M = medium-easy.
  - 25M = medium (a typical IMO 2/5).
  - 30M = medium-hard.
  - 35M = tough (the hardest IMO 2/5 and the most accessible 3/6).
  - 40M = hard.
  - 45M = super hard.
  - 50M = brutal.
  - 55M = not suitable for an exam.
  - 60M = completely unsuitable.

  Multiples of 5 were chosen so ratings aren't confused with problem numbers. — [MOHS PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf)
- How ratings are assigned, per Chen's own rubric ("fine print"):
  - A table of standard techniques tied to tiers (e.g. AM-GM 0M, Jensen/Holder 10M, projective/inversion 15M), "skewed to be knowledge-favoring" because MOHS targets well-trained students.
  - Details and pitfalls count toward difficulty.
  - Solution length matters somewhat.
  - Multiple approaches lower a rating.
  - Contest statistics (e.g. imo-official.org) are used for calibration but do not override his own solving experience. He cites confounders: problems come in sets of three, rubric generosity, and cohort strength.

  — [MOHS PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf)
- Coverage: IMO 2000–present, USAMO 2000–present, USA TST 2014–present, USA TSTST 2014–present, USEMO (all years). Each cell lists subject and rating, and links to the AoPS thread. He will not rate the IMO Shortlist and avoids junior olympiads "since younger students are more likely to be discouraged." — [MOHS PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf)
- Usage warnings: "these ratings are ultimately my personal opinion." He suggests not looking at a rating until after attempting the problem, and says "These ratings are a whole lot of nonsense. Don't take them seriously." — [MOHS PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf)
- "MOHS was a mistake" (Jan 2024): the ratings triggered endless arguments, and he says intermediate-advanced students who no longer need help choosing problems should not use MOHS. — [blog.evanchen.cc](https://blog.evanchen.cc/2024/01/05/mohs-was-a-mistake)
- The original announcement (Nov 2019) gave it as a reference for picking practice problems. — [blog.evanchen.cc 2019](https://blog.evanchen.cc/2019/11/26/mohs-hardness-scale)

### Inferences
- **There is no overlap with AMC/AIME.** No AMC or AIME problem is rated. The scale's floor (0M) sits above typical AIME difficulty: the AoPS scale puts AIME 13–15 at about 5.5–7, while easy IMO 1/4 problems sit around 6–7 on that same scale.
- MOHS is a single expert's subjective rating, not a population model, so "calibrating it against a general AMC/AIME population" is not possible directly. The most one could do is a rough concordance at the very top end: AoPS 6–7 ≈ MOHS 0–10M for USAMO/IMO 1/4.
- **Design lessons:**
  - Anchor each level to concrete reference problems.
  - Make the rating rubric explicit (knowledge assumed, detail and pitfall weighting).
  - Hide ratings until after an attempt.
  - Expect users to argue over ratings. Learned, data-driven ratings with visible confidence intervals sidestep the "my opinion vs. yours" problem.
- If the product shows olympiad problems later, MOHS could be shown as a reference label with attribution, but only with permission. Chen publishes it as a PDF and I found no license statement.

### Gaps
- I found no AMC/AIME difficulty list published by Evan Chen. I did not check OTIS unit difficulty labels: OTIS materials need enrollment.
- I found no license statement for the MOHS data.

---

## E. Community ratings (AoPS wiki) and official MAA statistics

### Takeaway
The **AoPS Wiki "Competition ratings" page** has a community-edited 0.5–10 scale with fractional levels, mapping problem-number ranges of the AMC 8, AMC 10, AMC 12, AIME and olympiads (it is not per-problem). Both Trivial and, roughly, amctrainer.com derive their difficulty from this kind of positional mapping. The **MAA** used to publish per-problem answer-choice distributions ("item difficulty," with the correct choice starred and omits shown) for AMC/AIME. These pages now return 404 on the redesigned maa.org, and the MAA report site is down (404/521). Historical copies exist only in the Wayback Machine.

### Cited Findings
- AoPS page intro, read via the Wayback capture of 14 Nov 2026 because live AoPS is behind a Cloudflare challenge:
  - The scale runs 1–10, "1 is the easiest level, e.g. early AMC problems" up to "10… e.g. China IMO Team Selection Test."
  - Ratings are "estimated and refer to averages, and can misrepresent the most/least challenging problems by up to 2 levels."
  - Multiple-choice AMC problems are "rated as though they are free-response."
  - Anyone can edit ("we hope that you can help us make the difficulty rankings more accurate").

  — [AoPS Wiki: Competition ratings](https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings) ([Wayback 20261114172442](https://web.archive.org/web/20261114172442/https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings))
- Scale definitions, paraphrased:
  - 0.5 = easiest AMC 8 1–5.
  - 1 = AMC 8 1–10, easier AMC 10/12 1–5.
  - 1.5 = AMC 8 11–20, AMC 10 1–10.
  - 2 = AMC 8 21–25, AMC 10 11–15, AMC 12 5–10, easiest AIME 1–3.
  - 2.5 = harder AMC 10 11–15, easier 16–20, AMC 12 11–15, usual AIME 1–3.
  - 3 = easiest AMC 10 21–25, AIME 4–6 (easier).
  - 3.5 = typical AIME 4–6, usual AMC 10 21–25, easy AMC 12 21–25.
  - 4 = harder AMC 10 21–25, usual AMC 12 21–25, easy-medium AIME 7–10.
  - 4.5 = harder AMC 12 21–25, medium-hard AIME 7–10, easier AIME 11–13, easiest USAJMO 1/4.
  - 5 = hardest AMC 12, AIME 11–13.
  - 6 = AIME 14/15, harder USAJMO 1/4, easier USAMO/IMO 1/4.
  - 7 = hardest AIME 14–15.
  - 8–9.5 = USAMO/IMO 2/5 through 3/6.
  - 10 = historically notorious problems.

  — [AoPS Wiki: Competition ratings](https://web.archive.org/web/20261114172442/https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings)
- Per-contest sections on the same page:

  | Contest | Problems | Rating |
  |---|---|---|
  | AMC 8 | 1–12 | 1–1.5 |
  | AMC 8 | 13–25 | 1.25–2.5 |
  | AMC 10 | 1–10 | 1–2 |
  | AMC 10 | 11–20 | 1.5–2.5 |
  | AMC 10 | 21–25 | 2.5–4 |
  | AMC 12 | 1–10 | 1–2 |
  | AMC 12 | 11–20 | 2.5–3.5 |
  | AMC 12 | 21–25 (easier) | 3–4 |
  | AMC 12 | 21–25 (harder) | 4.5–5 |
  | AIME | 1–5 | 1.5–3 |
  | AIME | 6–9 | 3–4.5 |
  | AIME | 10–12 | 4.5–5.5 |
  | AIME | 13–15 | 5.5–6.5 |

  The page also notes that since about 2020 the AMC 10 shares about half its questions with the AMC 12, placed 0–3 spots later. **Internal inconsistency:** the general scale says AIME 14–15 is about 6–7, while the AIME section says 13–15 is 5.5–6.5. — [AoPS Wiki: Competition ratings](https://web.archive.org/web/20261114172442/https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings)
- The live AoPS wiki returns a Cloudflare "Just a moment…" challenge to non-browser clients. Wayback captures of the page from early 2026 also contain the challenge. — [observed via curl / Wayback CDX](https://web.archive.org/cdx/search/cdx?url=artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings)
- **MAA statistics:**
  - Historically, MAA statistics pages offered an "Item Difficulty" table: for each problem, the percentage choosing each answer, with the correct answer starred, filterable Overall / by state / province / country (e.g. "2012 AMC 10 A statistics"). PDFs also exist, e.g. "11AMC1012-itemdiff.pdf" and "10-AIME-CorrectAnswer.pdf".
  - On 17 Nov 2026 the 2012 statistics URL and old maa.org/node pages returned **404** in a browser; curl gets 403.
  - Wayback indexes stats pages for roughly 1999–2012 (e.g. 2012-amc-10-a-statistics, 2012-aime-i-statistics, 2011-amc-1012-state-statistics).
  - The old MAA AMC report viewer (amc-reg.maa.org/reports/generalreports.aspx) returned 404/521 in Oct–Nov 2026 captures.

  — [search result describing the 2012 page](https://maa.org/math-competitions/2012-amc-10-a-statistics), [Wayback CDX for maa.org stats](https://web.archive.org/cdx/search/cdx?url=maa.org/math-competitions/*), [Wayback CDX amc-reg](https://web.archive.org/cdx/search/cdx?url=amc-reg.maa.org/reports/generalreports.aspx)
- AoPS also keeps an "AMC historical results" page (cutoffs and score distributions). I did not fetch it because of Cloudflare. — [AoPS: AMC historical results](https://artofproblemsolving.com/wiki/index.php/AMC_historical_results)
- A third-party aggregator (Worldmetrics) quotes per-problem percent-correct figures for 2023. The search tool flagged internal inconsistencies, so it is not reliable. — [worldmetrics.org](https://worldmetrics.org/amc-10-statistics/)

### Inferences
- The AoPS positional scale is a reasonable **prior**: for example, map exam × problem number to an initial rating. Both existing open-source trainers stop there. A better trainer should treat it as the starting point for a learned rating (Elo/IRT updated from user attempts, as Po-Shen Loh's LIVE and Alcumus do). It should also show the 0–3-slot shift for problems shared between AMC 10 and 12.
- The MAA "percent correct per problem" tables are the only population-level ground truth: logit(p-correct) gives an IRT-style difficulty. They could anchor the rating scale to the real AMC population, at least for archived years (about 1999–2012). They are no longer easy to get, though, and coverage for newer years (2013+) is unconfirmed. Answer-choice distributions also expose popular wrong answers (distractors), which is useful for "common mistake" feedback.
- For problems shared between AMC 10 and AMC 12, the two populations' percent-correct differ. A learned model should keep one problem identity with a single difficulty, rather than separate per-exam positions.

### Gaps
- I could not confirm whether the MAA publishes per-problem statistics for 2013–2026, or where (possibly behind the teacher/AMC portal). I did not retrieve archived item-difficulty numbers.
- I did not check the edit history of the AoPS ratings page (who changes it and how often).
