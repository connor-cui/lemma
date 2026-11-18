# Competition Math Trainer: Final Recommended Blueprint (Version 2)

Status: final, after Refinement Round 1 (technical) and Refinement Round 2 (product and UX). Date: 2026-11-17. Working name: **the Trainer** (repo `amc-problem-trainer`). This document supersedes `initial_proposal.md` (V0) and `version_1.md` (V1) and is self-contained: a coding agent should be able to implement from it without reopening the architecture. The disposition of every review finding is recorded in `refinement_1.md` and `refinement_2.md` under "Dispositions".

## How to read this document

**Citations.** `[report §N]` points to `reports/Competition math trainer research.md`, whose sections in order are: §1 LIVE; §2 competitors; §3 rights and datasets; §4 LaTeX and diagrams; §5 difficulty scale; §6 adaptive training and COPPA; §7 UI/UX; §8 architecture and costs. `[notes: file]` points to `research_notes/Competition math trainer research/<file>.md`. `[R1-nn]` and `[R2-nn]` are findings in `docs/blueprint/refinement_1.md` and `refinement_2.md`. `[V-n]` is a Round 1 verification check (refinement_1, "Verification research"). `[W-n]` is a Round 2 verification check made for this version (Appendix C).

**Labels.** **FACT** = verified, with a citation. **PROPOSAL** = a design decision made here. **START** = a numeric threshold, weight or size that is a starting value to be tuned with data, not a validated number. Every START value lives in `packages/core/src/config/defaults.ts` (core) or `ml/config/defaults.toml` (offline models), and Appendix B indexes them. **Nothing in this document is legal advice.** Where a rule depends on law, it says "counsel to confirm", and the decision stays with the user and their counsel.

**Resolved identifications (confirmed by the user).** The reference platform is **LIVE by Po-Shen Loh** (live.poshenloh.com/past-contests). "AMC Trainer" is **amctrainer.com** (andrewboldi/AMC-Trainer). The popular app with a broken site is **Trivial** (amctrivial.com). "GetLayers" is the free, MIT-licensed **jamiemill/layers-skills** skill set, used as a product-design audit aid.

---

## 0. Executive summary

**What we are building.** A free, ad-free training site for AMC 8, AMC 10, AMC 12 and AIME students, built to extend to USAJMO/USAMO later. It runs at $0 on Cloudflare's free tier, with a known $5/month first upgrade. It works without an account, collects nothing from children under 13, and treats honesty about what it knows (difficulty confidence, evidence behind every recommendation) as a product feature.

**The core constraint.** The MAA owns the text of AMC and AIME problems. AoPS has enforced its own rights with a DMCA takedown. We do not host, scrape, proxy or reconstruct MAA or AoPS text without written permission [report §3]. Until the MAA grants permission, the only problems we can put on our own pages are originals we write.

**The product wedge (changed in this version).** V1 was a careful engine whose best experience (problem on screen, hints, timing) reached only about 100 original problems, mostly at AMC 8 level. Serious AMC 10/12 and AIME students would have used it as a bare answer sheet [R2-01]. V2 repositions R1 as **the training coach for every problem a serious student does, wherever they read it**: on paper, in their own PDF, on LIVE, or on the AoPS wiki. In one paragraph a 15-year-old would get: *"Take any past AMC or AIME on paper, from your PDF, or on another site. Fill in the answer sheet here as you go. You get your official score, your pacing, which problem numbers you're solid on, and a review list. After a miss you get a second try, a hint about which idea to use, and a link to solutions. Each day it builds you a short set from one or two exams you have, at your level, and tells you why each problem is there. No account needed, and nothing is shared unless you choose."*

**Why students will use it (alongside LIVE, honestly).** LIVE has 6,550 licensed problems on screen and will stay the better place to *read* MAA problems until we hold permission. We win on what LIVE doesn't do: (1) grade, time and pace any exam from any source, with per-problem splits; (2) score history and a "frontier" view by problem number, the two things students and coaches actually track; (3) retry before reveal, a technique hint, post-attempt solution links and a one-line error log after every miss; (4) a review queue and daily adaptive sets drawn from at most two booklets the student owns; (5) uncertainty-aware difficulty with plain labels; (6) a local PDF viewer that puts the student's own copy on screen, with problem boundaries found on the device. The stated R1 goal is to be **where serious students plan and record all their practice**, measured by weekly exam/worksheet logging and 4-week return (§8.12, §14.4).

**Key decisions.**
1. Content tiers: **B** (booklet: facts only, the student's own copy), **O** (our originals, CC BY-SA 4.0), **M** (MAA-licensed, only after written permission), **X** (never). A build invariant refuses to publish any layer without a covering rights grant (§5).
2. Every learning surface goes through one `ProblemSurface` abstraction (`rendered`, `pdf_crop`, `paper`, `external_page`), so Tier M later flips surfaces instead of adding runners (§10.3).
3. Difficulty: Bayesian 1PL with a guessing floor on one logit scale, anchored to archived MAA percent-correct data and the AMC 10/12 shared items, displayed 0–10 with visible confidence ("Rough guess" / "Early rating" / "Solid rating") and contest-position equivalents ("about AMC 10 #14") (§7).
4. Adaptive training: a small logistic learner model, slot-based selection with hard bands, **booklet-coherent worksheets** (at most 2 booklets, START), a Leitner review ladder, evidence-gated "why" chips, and an always-available "random at my level" baseline (§8).
5. Platform: Astro static site + Preact islands + one Cloudflare Worker + D1, keys in the Worker bundle, server grading, build-time KaTeX with DOMPurify, a hash-based CSP (§10–§12).
6. **Early tested alpha.** A five-to-eight-student booklet-workflow test in Phases 1–2 and a closed **Exam Tracker alpha at about week 8**, before the psychometrics and adaptive engine are built (§14.1, §15).

**Deliberately deferred.** Tier M tooling (until permission); AJHSME/AHSME keys; share-progress and send-results-back links, local full-text search of PDFs and bank preview crops (R1.1); the learning-outcome study; LLM features of any kind; under-13 accounts; teacher/class features; the olympiad phase.

**Decisions the user must make (full list in §19).** Send the MAA request with its tiered ask (D1). Approve linking to exam-level pages and post-attempt solution pages on AoPS and LIVE (D17, D19). Recruit 5–8 students for the booklet-workflow test (D20). Decide whether the alpha stays closed or opens unlisted (D21). Approve the age-screen timing and the PDF viewer, subject to counsel (D22, D14). Pick a name and domain before the public alpha or Phase 4 (D8). Engage counsel before any public release (D3).

---

## 1. Product vision

### 1.1 The ideal end result

Picture the finished site in a year in which the MAA has said yes.

A student opens the site on a laptop after school. Home shows the work, not promotion: **"Continue: 4 problems left in today's set"**, **"3 problems due for review"**, **"Your last three AMC 10 scores: 96, 102, 108"**, and, once the evidence supports it, **"Counting: 4 of your last 11; at your level we'd expect about 7"** with a *Practice 10* button. Every AMC and AIME problem is available on screen, typeset from verified LaTeX, with every diagram preserved from the official source, human-written alt text, a reveal gate, a retry, our hints and our written solutions. One signature visual, the **difficulty curve**, appears everywhere: on the landing page, as the bank's difficulty filter, beside each problem after it is answered, and behind the student's own level on Progress [report §1]. Every rating carries a visible confidence label and the evidence behind it.

Practice takes three shapes that share one engine. **Train** picks problems from the student's ability, topic levels, misses and goal, and tags each pick with a short reason. **Build** makes custom sets with live counts and shareable links. **Exam** simulates a full contest with the real time limit, official scoring and a pacing chart. A coach sends a set by link and gets a results link back. A parent opens a read-only progress summary the student chose to share. An under-13 student uses all of it with nothing leaving the device except anonymous grading requests.

### 1.2 The honest R1 position

R1 ships without MAA permission, because it can't wait on an unknown reply. So in R1:

| Capability | On-screen (Tier O now; Tier M after permission) | Student's own PDF in our viewer (Tier B) | Paper or another site (Tier B) |
|---|---|---|---|
| Problem visible next to our controls | Yes, rendered by us | Yes, their file rendered on their device | No: beside the screen or in another tab |
| Diagrams faithful, accessible math, alt text | Yes (our guarantee) | Faithful (it is the original); accessibility of the file only | Depends on their copy |
| Retry before reveal | Yes | Yes | Yes |
| Hints | Our two-level ladder | Technique hint where tagged | Technique hint where tagged |
| Solutions after the attempt | Our written solution | Links to AoPS Wiki and LIVE solution pages | Same links |
| Per-problem timing | Visible-tab active time | Visible-tab active time | Exam: answer-entry splits; worksheet: optional wall clock |
| Grading, tags, difficulty, review, progress, adaptive sets, why-chips, pacing | Yes | Yes | Yes |
| Phone experience | Good | Fair (zoom/landscape); tablet and laptop good | Good as an answer sheet next to paper |

**R1 positioning (PROPOSAL).** "Your AMC practice, organized. Take any past exam from paper, a PDF or another site. We grade it, time it, find your weak spots and tell you what to do next" [R2-01]. We claim accessible diagrams and the reveal gate only for on-screen content [R1-10]. We say plainly on `/about` that until the MAA grants permission, problems from past contests are read from the student's own copy.

### 1.3 What has to be true (working backward)

| End-state property | Precondition | Where |
|---|---|---|
| Daily use by serious AMC 10/12/AIME students in R1 | Exam tracking with pacing and score history; retry, technique hint and solution links after every miss; booklet-coherent sets; own-PDF viewer; persistent local data | §8, §9, §10.6 |
| One trustworthy difficulty scale | Logit core with posterior SD; affine display map frozen on identified AMC 10/12 anchors; offset uncertainty carried into AMC 8/AIME; confidence states validated by coverage | §7 |
| Useful with or without MAA permission | Every surface behind `ProblemSurface`; Gate G-M picks the default; no-regret build track | §5.5, §10.3 |
| On-screen problems with exact math and figures | Rights per layer; KaTeX pipeline; diagram assets with checksums; publish gate | §5, §6 |
| Explainable adaptive picks | Learner model, slot selector with hard bands, residual-based evidence gates, overrides | §8 |
| Unbiased calibration data | Abandoned serves logged; propensities logged; `source` and `timing_mode` per attempt; per-source offsets; retries never "clean" | §8.3, §10.5 |
| Spoiler safety | Keys never in static assets; server grading; reveal gate; solution links only after an item is resolved | §8.6, §10.5 |
| $0 operations | Static pages; client-filtered index; one state row per user; `WITHOUT ROWID` logs; batched grading | §10–§12 |
| Evidence that it helps | Logging from day one; random-at-level baseline; time-sliced replay; product return metrics; a pre-registered study later | §8.12 |

### 1.4 Non-goals

- Out-archiving LIVE, which holds 6,550 MAA-permitted problems with learned ratings [report §1].
- Social and pressure mechanics: leaderboards, duels, public profiles, streaks, badges, confetti, XP.
- Publishing MAA or AoPS text without permission, scraping AoPS or LIVE, fetching their pages from our code, framing or embedding them, or bypassing bot protection.
- LLM-generated problems, solutions, diagrams or alt text published without full human verification.

---

## 2. User journeys

"R1" marks Release 1 support, "A" the Exam Tracker alpha (§14.1), "R1.1" the follow-up release. Page specifications are in §9.

### 2.1 Beginner: Maya, 12, preparing for her first AMC 8

1. **Landing (`/`).** One value line, the difficulty curve, and two buttons that each lead somewhere in one tap: *Start with a past exam* and *Try a problem now* [R2-15]. No sign-up wall. (A)
2. **She taps *Try a problem now*.** An on-ramp original (Tier O, about AMC 8 #6–10 level) opens on screen with its figure, alt text and five answer tiles. No age question yet: nothing personal leaves the device, grading is stateless and anonymous, and the beacon is off while age is unknown (§13.3; counsel to confirm). (R1)
3. **After her first graded problem**, an inline card offers: "Want problems picked for your level? Two quick questions." It asks "Have you taken a math contest?" (*New to contests*) and a goal (*AMC 8*). (R1)
4. **A miss.** The card says "Not quite." with *Try again* and *Show answer*. She gets the second try wrong too, so the answer appears with our small hint, big hint and solution. A dismissible "What happened?" row and an optional one-line note ("What will you do differently?") follow. The problem joins her review ladder at +3 days. (R1)
5. **Her teacher hands out past AMC 8 booklets.** She chooses *Read problems: from my copy*. The library question appears once: "Which exams can you get?" She picks *I'll pick* and ticks the 2019–2024 AMC 8. Today's set: "**2022 AMC 8** #7, #9, #11, #12, #15, #16 · **2019 AMC 8** #8, #10 · Review: 2 problems". She solves on paper and taps answers on the phone. (R1)
6. **Second session, on an iPhone.** A one-time card: "Add to your Home Screen so Safari doesn't erase your progress after a week away," with the two-step instructions and a *Move my progress* step, because a Home Screen app keeps its data separately from Safari [W-1]. Before any feature that would send data (the anonymous statistics beacon or an account), the site shows its one neutral birth month-and-year screen. She is under 13, so she stays in local mode with the beacon off. (R1)
7. **A week later.** Home: "2 problems due for review"; "Geometry: 3 of 5 in the last 60 days" as a plain count; no "weakest topic" claim yet. (R1)
8. **Backup.** After 50 attempts: "Download a backup (1 tap)" → `trainer-backup-2026-12-03.json`. (R1)

### 2.2 Intermediate: Daniel, 15, AMC 10 around 90, aiming for AIME

1. **Cold start from a real exam.** He took 2023 AMC 10B on LIVE last week. He taps *Start with a past exam* → 2023 AMC 10B → *Log a past attempt* → **Quick log**: per problem ✓ / ✕ / blank (no letters needed). Twenty-five data points seed his level far better than an 8-item warm-up [R2-15]. (A)
2. **Exam simulation from his own PDF.** He opens `/exams/amc10/2024a`, chooses *Read problems: my PDF*, and picks the file he bought. The viewer finds the 25 problem boundaries on his laptop (§10.6). At 1280 px the page splits: PDF on the left, answer sheet on the right. *Start* begins the 75:00 timer and requests a screen wake lock where supported. He fills rows as he goes ("Fill in answers as you go to see your pacing"). (R1; viewer subject to D14)
3. **Results.** Score 96 (6 / 1.5 / 0). Rows show ✓ / ✕ / blank with answers hidden. *Rework my misses* reopens only the missed rows, still unrevealed; he fixes 2 of 5. *Reveal all answers* then shows the key, and each resolved problem gets "See solutions: AoPS Wiki · LIVE (opens another site)". A pacing chart shows he reached #16 at 52:10 and left #22–25 blank at 70:00. Misses go to review. (A)
4. **Daily Train, Standard preset.** A 12-problem set from **two booklets** in his library, plus review: "Today: **2019 AMC 10B** #9, #12, #14, #17, #18, #20 · **2021 AMC 12A** #6, #11 · Review: 2". Only chips that say something show: "Stretch · Harder than your usual level…" on #20 and "Review · You missed this 7 days ago" on review items. The session line reads "8 at your level · 2 stretch · 2 review. Why these?" (R1)
5. **After a miss on #17**, tagged with *complementary counting*: "Hint: try **complementary counting**" (links to a technique page with 4 on-screen primer problems). His retry is correct. (R1)
6. **Override.** #20 feels hopeless; he marks *Too hard*. No ability penalty; the next set's stretch targets drop by 0.10. (R1)
7. **Progress.** Exam scores line chart; frontier strip "AMC 10 #16–20: 38% → 52% (21 problems)"; level "About AMC 10 #13–15 level · rough"; topic counts; an "Early sign · Counting: 3 of your last 8; we'd expect about 5. Too soon to be sure" with *Practice 5 more to check*; pace "median 2.6 min on #1–10". (A for scores, frontier, pace; R1 for the rest)
8. **Sync.** He signs in with Google (13+). The site stores the OAuth subject and email only, uploads local history after he confirms, and his phone and laptop now share one review queue. (R1)

### 2.3 Advanced: Priya, 16, AIME 8, working toward USAJMO

1. **Challenge preset**, goal *AIME 10+*, window AIME #6–15 and AMC 12 #21–25. (R1)
2. **AIME exams** on the answer sheet: 3:00:00 timer, 15 three-digit fields accepting "7", "07" and "007", 1 point each, splits and pacing chart. (A)
3. **Frontier**: "AIME #11–15: 2 of 14 → 4 of 15" with counts; her level reads "About AIME #8–10 level". (A)
4. **Technique review.** "3 of your last 10 misses involved casework" appears only for human-confirmed technique tags (target-window tagging done first, §8.4). After correct answers she sometimes answers "Which idea did you use?", which feeds technique tag candidates. (R1)
5. **Olympiad phase (Phase 9).** Proof records with a photo of her written proof kept on the device (the same local-file plumbing as the PDF viewer), rubric self-assessment, expert pairwise difficulty, MOHS only with permission [report §2]. (Later)

### 2.4 Coach and parent

1. **Coach (R1).** Ms. Ortiz builds "Counting, AMC 10 #11–20, 2015–2024, 10 problems, 25 minutes" in Build and sends the `/s#…` link to her club. Students run it as a worksheet from their copies. (R1) In R1.1, students who finish a shared set get *Send results back*: a fragment-encoded link (✓/✕ per item, time, and error notes if the student allows) that the student sends to the coach. We never see it [R2-20]. (R1.1)
2. **Coach printing.** The worksheet has *Print list* in booklet order, so a coach can hand out "2019 AMC 10B #11–20" sheets. (R1)
3. **Parent (R1.1).** Maya taps *Share my progress*. The URL fragment carries score history, frontier strips, the top early-sign topics, review count and 14 days of activity counts, with no name and no identifier. `/r#…` renders it read-only. For under-13 users this ships only if counsel agrees (D23). (R1.1)
4. **Class view** (teacher dashboards with accounts) stays out of scope until there is demand and a consent design. (Later)

---

## 3. Competitor research summary

### 3.1 What the research found

Full matrices are in [report §2]. Observations are signed-out unless noted; LIVE's logged-in features remain unverified.

1. **LIVE** has the right measurement idea (one Elo-like scale learned from attempts, one histogram reused everywhere) and MAA permission for 6,550 problems. Its exam pages are strong: real time limits, official 6 / 1.5 / 0 scoring, retry, small hint, big hint, written and video solutions [report §1; notes: potion_platform]. Its training layer is thin: no search, no custom mixed sets, no adaptive queue visible signed out, no spaced review, answers and solutions shown on single-problem pages before an attempt, no rating uncertainty, empty diagram alt text, a client-side answer key, sessionStorage-only signed-out progress, and promotion plus a chat bubble covering content on phones.
2. **amctrainer.com** and **Trivial** offer flexible drilling, but their difficulty is a fixed table keyed on problem position that never learns, and both depend on scraped AoPS content. Trivial broke when AoPS put its wiki behind Cloudflare [report §2].
3. **Alcumus** has a sound logistic student-vs-problem model, but it is account-gated and its selection is opaque. **MathDash** ties ratings to qualification odds without published calibration and paywalls hints. **MOHS** is a single expert's olympiad scale that covers no AMC/AIME problems. The **SAT Question Bank** has the best filtering clarity (live counts, count badges, removable chips, an answer behind an explicit toggle), spoiled by a pre-search wizard, Save-to-apply filters and opaque ID rows.
4. **No competitor** combines learned, uncertainty-aware difficulty with explainable adaptive training. None treats the student's own copy (paper or PDF) as a first-class practice mode with grading, pacing, review and progress.

### 3.2 Matrix: adopt, improve, reject

| Source | Adopt | Improve | Reject |
|---|---|---|---|
| **LIVE** | One scale reused everywhere; plain-English meaning ("about half the time"); retry and hint ladder after a check; official AMC scoring; "Problem N in other years"; year × problem heatmap; public sample-student page; hidden cross-contest position mapping (`amc10ProblemNumber`) | Confidence label and evidence count on every rating; y-axis and counts on the curve; reveal gate; server grading; real alt text; position equivalents made visible; works with any problem source | Spoilers by default; promo chrome over content; sessionStorage-only progress; client-side keys |
| **amctrainer.com** | Exam × subject × difficulty × year filters; review-missed mode; bookmarks; no sign-in to drill | Learned difficulty; full history; sync without losing local mode | `ORDER BY RANDOM()` on D1 (~4.6k reads per serve); scraped AoPS text; confetti |
| **Trivial** | URL-encoded shareable sets; print view | Sets carry the filter spec and a seed | Browser-time calls to a third-party wiki |
| **Alcumus** | Logistic student-vs-problem model; topic-vs-review choice; seen problems down-weighted | Published selection rules; a reason per pick; random-at-level baseline | Opaque selection; account gate |
| **MathDash** | Goal-linked framing | Outcome odds only once our own outcome data are calibrated | Unpublished qualification percentages; paywalled learning help |
| **MOHS** | Levels anchored to named reference problems; ratings hidden until after an attempt | One noisy rater inside a joint model (olympiad phase only, with permission) | One rater presented as ground truth |
| **SAT Question Bank** | Live result count; count badges plus removable chips; answer behind an explicit toggle; redundant difficulty glyph plus text | One page, live filters, URL state, phone card list | Pre-search wizard; Save-to-apply; carousel above results; opaque rows |
| **amctrainer.org** | — | — | Forced sign-in; invented outcome statistics |

### 3.3 Head-to-head on daily-use dimensions (target: Trainer R1)

| Dimension | LIVE | amctrainer.com | Trivial | **Trainer R1** |
|---|---|---|---|---|
| Real problem on screen | ●●● licensed | ●● scraped | ●● scraped | ●● originals on screen; MAA items from the student's own PDF |
| Help after a miss | ●●● retry, hints, solutions | ●● scraped solutions | ●● solutions + AoPS link | ●● retry, technique hint, solution links, error note |
| Spoiler safety before the attempt | ● on problem pages | ● | ●● | ●●● |
| Finding problems | ● browse only | ●● | ●● | ●●● facets, counts, URL state, ID jump |
| Custom sets and sharing | ○ | ●● | ●● | ●●● seeded `/s#` links |
| Next problem at my level, with reasons | ○ signed out | ● random | ● random | ●●● |
| Review of misses | ● | ●● | ● | ●●● Leitner ladder |
| Progress ("am I improving?") | ●● ratings | ●● | ● | ●●● score trend, frontier, pacing, honest early signs |
| Timed exams | ●●● | ● | ○ | ●●● any source, per-problem splits |
| Under-13 friendliness | not verified | ● Google for sync | ●● | ●●● local only, nothing collected |
| Long-term reliability and rights | ●●● | ● | ○ | ●●● |

LIVE stays ahead on reading MAA problems on screen. That gap closes only with Tier M or the local viewer, and we say so [R2-01].

---

## 4. GitHub, dataset and problem-source inventory

### 4.1 Repositories studied (study only; no code copied)

| Repo | Licence | What we learned | Use |
|---|---|---|---|
| andrewboldi/AMC-Trainer (amctrainer.com) | LGPL-2.1 | Positional 1–10 table; D1 `ORDER BY RANDOM()` quota incident; AoPS PNG proxying | Anti-patterns; no code reuse |
| vqbc/trivial (amctrivial.com) | MPL-2.0 | URL-encoded sets, print view; fragility of live AoPS fetches | Ideas only |
| amctrainer.org clone | AGPL-3.0 | Forced sign-in, invented stats | Nothing |
| MAA-Contest-Tester/search | GPL-3.0 | Keyword search plus handout builder over ~17k AoPS forum problems | Idea only |
| iuruoy-shao/training-problems | **No licence** | DistilBERT topic classifier; `problem_labels.csv` | Not used |

A licence check in the PR template keeps AGPL and unlicensed code out (R-L4).

### 4.2 Datasets (verified rows and limits)

| Source | Verified | Licence tag | Our use | Limitation |
|---|---|---|---|---|
| edev2000/amc12-full | 1,199 AMC 12 rows, letter answers, IDs like `2000A-P1` | None | **Answer-key seed** for AMC 12, re-verified | 2021 missing; 70 rows reference missing figures; "difficulty" = position |
| gneubig/aime-1983-2024 (also di-zhang-fdu, tagged MIT) | 933 AIME rows | CC0 (uploader's claim) | **Answer-key seed** for AIME, re-verified | The same data under two licences shows tags are uploaders' claims |
| Easy2Hard-Bench E2H-AMC | ~3,975 rows with `item_difficulty`, `rating` | CC BY-SA 4.0 (HF card [V-12]) | Numeric labels only, with attribution, for items lacking a raw MAA table | Derived from the same MAA tables; never used alongside them for one item |
| MAA percent-correct tables (Wayback, ~1999–2012) | 2010 AMC 8 #1 94.41%, #25 18.41% (fixture) | MAA copyright | Numbers for calibration, never redistributed (D1b) | Completeness unknown until the Phase 2 coverage table; little AIME data after 2010 |
| AoPS competition ratings page (Wayback) | Position-group levels | AoPS | Ordinal prior at position-group level, wide σ | Self-reported error up to 2 levels |
| NuminaMath-1.5 `amc_aime` | 5,872 rows | Apache-2.0 | **None** | Untraceable to contest/number; text belongs to MAA/AoPS |
| hendrycks MATH and mirrors | 12,500 | MIT (tag) | **Never** (Tier X) | Removed after the AoPS DMCA notice |
| hudsongouge/AoPS-Scrape | 29,964 | "other" | **Never** | Paid AoPS class content |
| aimo-validation-amc | 83 | Apache-2.0 | None | Rewritten, not authentic |
| Omni-MATH; project-numina/olympiads | 4,428; 13,088 | Apache-2.0; none | Olympiad-phase metadata only, after a rights check | No AMC/AIME; rights unclear |

No dedicated AMC 8 dataset exists, and no source combines year, exam, number, choices, solution and diagram across the AMC range [report §3].

### 4.3 Problem-source inventory for R1

| Content | Source | Rights basis | Status |
|---|---|---|---|
| Exam identity (contest, year, variant, number, time limit, scoring) | Public facts | Facts | R1, all modern exams |
| Answer keys | Official booklets or key pages, or two agreeing secondary sources read by a human (§5.6) | Facts | R1 modern era; AJHSME/AHSME in R1.1 |
| Shared AMC 10/12 slot mapping | Hand-curated from official booklets during key entry | Facts | R1 |
| Topic and technique tags, difficulty | Our own work | Our expression | R1 (priority scopes, §8.4) |
| AoPS Wiki and LIVE link targets | URL templates, verified per exam by a human clicking (never fetched by code) | Hyperlinks reproduce nothing [W-7, W-8] | R1 (D17, D19) |
| Original problems, hints, solutions, diagrams | Us and volunteers | Our copyright, CC BY-SA 4.0 (D5) | R1: 40 on-ramp + primers (§5.4) |
| Student's own PDF | The student's lawfully obtained file, on their device | The user's own copy; we host and receive nothing (counsel to confirm, D14) | R1 if the spike passes |
| MAA statements, choices, figures | MAA-supplied files after permission | Written permission as a `rights_grant` | Only after Gate G-M (Phase 8) |

**Era details a coding agent will trip on (verified [W-8]).** AoPS wiki slugs differ by era: `2019_AMC_10A_Problems/Problem_13`, `2019_AMC_8_Problems/Problem_5`, `2023_AIME_I_Problems/Problem_5`, `2001_AMC_12_Problems/Problem_5` (no A/B in 2000–2001), `2000_AMC_10_Problems/Problem_5`, and `2021_Fall_AMC_10A_Problems/Problem_5`. **2021 had separate Spring and Fall AMC 10/12 exams**, so exam IDs need fall variants (`amc10-2021fa`, `amc10-2021fb`). Pre-2000 AIME is a single exam. Each exam's link slugs are stored per exam in the content repo with `link_verified_by` and `link_verified_at`, never generated blindly. LIVE paths follow `/past-contests/{contest}/{year}{variant}` and `/problem/{n}` (for example `/past-contests/amc10/2025A/problem/10`) and get the same per-exam human check.

---

## 5. Content-rights model and release gating

### 5.1 Facts that constrain the design

- **FACT.** The MAA holds copyright in AMC/AIME problems. The 2023 booklet allows educational sharing with credit ("2017 AMC 8, Problem #21") and says reproduction "for revenue-generating purposes requires written permission" (amcinfo@maa.org). The 2015 AMC 10B booklet said "Electronic copies of any type are strictly prohibited" [report §3].
- **FACT.** AoPS's January 2025 DMCA notice got the MATH dataset disabled on Hugging Face and called Alcumus solutions "entirely proprietary". The AoPS Wiki has no open licence. AoPS's terms bar reproducing or commercially exploiting "any portion of the Services" and let AoPS limit access frequency; they say nothing about linking [report §3; W-7].
- **FACT.** Dataset licence tags are the uploader's claim [report §3].
- **FACT.** *ETS v. Katzman* and *Chicago Bd. of Ed. v. Substance* found copying test questions was not fair use. AMC items are released after the contest, which weakens but does not remove the analogy [report §3].
- **FACT.** LIVE, Dr. Xue's Math School and AoPS state they have MAA permission. LIVE exam pages link a "printable PDF", with answers and solutions as separate links [notes: datasets_and_licensing].
- **FACT.** Most problems have no spoiler-free official web page: AoPS per-problem pages put solutions under the statement, and LIVE problem pages show the answer before an attempt. AoPS's exam-level "Problems" pages list the exam without inline solutions [R1-09; report §1].
- **Inference (not legal advice).** Facts (exam, year, number, answer key, topic, our difficulty) are not protected expression, so a metadata layer carries low risk. A plain hyperlink to a public page reproduces nothing; we never frame, embed or fetch those pages [W-7].

### 5.2 Content tiers

Every problem record carries a `tier`. The build refuses to publish any field that the tier and its rights grant don't cover.

| Tier | Name | What we store | What users see | Rights basis | R1? |
|---|---|---|---|---|---|
| **B** | Booklet | Exam, year, variant, number, verified key, our tags, our difficulty, diagram flag, shared-item mapping, verified link slugs | ID, MAA credit line, answer controls, grading, tracking, links after resolution; the student's own PDF crop on their device. **No statement text, no synopsis** | Facts and our own expression | **Yes** |
| **O** | Original | Problems, hints, solutions, diagrams by us or volunteers | Full on-screen page | Our copyright; CC BY-SA 4.0 (D5) | **Yes** |
| **M** | MAA-licensed | Statement, choices, diagrams from MAA-supplied or official files, plus our own solutions | Full on-screen page | Written permission recorded as a `rights_grant` with scope | After Gate G-M |
| **X** | Never | — | — | — | MATH and mirrors, AoPS-Scrape, AoPS wiki/forum text and solutions, NuminaMath `amc_aime` text, `synthetic_amc` |

**Data-only inputs (never displayed as content).** Answer-key dataset columns as seeds only, always re-verified (§5.6). MAA percent-correct tables as numbers, never redistributed (D1b). E2H numeric labels, attributed, only where the raw MAA table is missing [R1-45].

### 5.3 Where the problem lives: reading sources and links

Each Tier B exam has a per-student **reading source**: *Paper* · *My PDF* · *A web page* [R2-05]. It is asked once per exam, remembered, and changeable on the exam page.

| Reading source | What our page does | Attempt `source` | Timing |
|---|---|---|---|
| Paper | Answer sheet / worksheet rows beside the paper | `exam_sheet` / `worksheet` | Exam total plus answer-entry splits; worksheet optional per-item *Start* |
| My PDF | Renders the student's file locally and crops per problem (§10.6) | `pdf_viewer` | `visible_active` per problem |
| A web page | Labelled outbound links to **exam-level pages**: the AoPS Wiki "{year} {contest} Problems" page and LIVE's exam page (D17). Label: "Opens another site. Its single-problem pages may show answers; use its full-exam page." | `web_pointer` (contamination term) | Exam total only |

**Linking rules (PROPOSAL).**
1. Before an item is resolved, only exam-level pages are linked, never per-problem pages (they show solutions).
2. After an item is **resolved** (answered correctly, or its answer revealed), the result panel shows "See solutions: AoPS Wiki · LIVE (opens another site)", linking to that problem's per-problem pages [R2-02]. LIVE links can be switched off (D19).
3. Links are plain `<a href>` with `rel="noopener noreferrer"` and `target="_blank"`. Our code never fetches, frames, embeds, proxies or prefetches AoPS or LIVE pages, so their bot protection never touches us; a human click is ordinary browsing [W-7].
4. We never host, proxy or deep-link MAA files (PDFs), including LIVE's printable PDFs. Students get copies from schools and AMC competition managers, MAA purchases, permitted publishers, or the publishers' own pages (D17).
5. Every Tier B card has *Couldn't find it* (no update, logged `unavailable`; two taps on the same booklet offer to remove it from the library) and *I saw the answer or a solution first* (attempt not clean).

### 5.4 Original-problem program (Tier O), retargeted

Originals are the only R1 content with the full on-screen experience and the cleanest calibration data. V2 aims them at the target segment [R2-06].

| Set | Size (START) | Level | Purpose |
|---|---|---|---|
| **On-ramp** | 40 | D ≈ 0.5–2.0 (AMC 8 to AMC 10 #1–10) | *Try a problem now*, beginners and under-13s, the warm-up for students who have never taken an exam, common-person links to AMC 8 |
| **Technique primers** | 60 = 15 techniques × 4 | AMC 10 #11–20 and AIME #1–6 | Each primer is 2 core + 1 stretch + 1 transfer problem with our hints and worked solutions. Linked from the technique hint, the T4 chip and Progress technique rows: "Practice this technique (4 problems, on screen)" |

The 15 techniques are the most frequent in the target window, counted from our own tags (Phase 3). **Pilot:** the first 20 problems (10 on-ramp, 10 primer) in Phases 1–2, with authoring minutes recorded, because primers will take longer. **By public beta:** 40 on-ramp plus at least 5 techniques' primers (20 problems); the rest continues after R1. D6 is revisited after the pilot.

**Format and verification.** One YAML file per problem (`content/original/o-0001.yaml`): statement LaTeX, choices or integer answer, intended band, topic and technique tags, two hints, a solution, diagram sources in Asymptote or TikZ. A second person solves it blind and must match; disagreement blocks it. LLM-drafted problems are marked `drafted_by: llm`, fully re-solved by a human, and get human-authored diagram code [report §3].

### 5.5 Release sequencing around the MAA response (Gate G-M)

The user sends the permission request in Phase 0 (D1); we never send it. The **no-regret track** (built under every outcome) holds the engine, answer sheets, worksheets, the PDF viewer, local mode, logging, verified keys, tagging, the base fit, the Tier O pipeline and set, accounts and sync. Everything in R1 is on it. The one piece of work a refusal would waste, the Tier M import pipeline, waits [R1-43].

**Gate G-M** is evaluated at the earlier of an MAA reply or the end of Phase 3 (START: about week 13).

| Outcome | What happens |
|---|---|
| Permission on acceptable terms (any tier of the ask) | R1 ships as planned. Phase 8 builds Tier M tooling and imports the permitted window first (START: AMC 10/12 and AIME of the last 5 years, about 600 problems). Surfaces flip from `paper`/`pdf_crop` to `rendered` where covered, and Train's default becomes on screen there. |
| Terms we can't accept, refusal, or no answer | R1 ships as the booklet edition with the PDF viewer and originals. The user may follow up at +8 weeks (D16). Fair-use republication stays not recommended. |
| Statistics permitted, text not | As above, with MAA statistics used openly (D1b). |

### 5.6 Answer keys

R1 covers the **modern era**: AMC 8 1999+ (no 2021 contest), AMC 10/12 2000+ (including 2021 Fall), AIME 1983+. AJHSME and AHSME move to R1.1 [R1-11]. Each key records a `key_source_grade`: `official_booklet` (an MAA booklet PDF from any host, stored with sha256 in the private content repo), `official_key_page`, or `secondary_agreed` (two independent secondary sources that agree, such as a dataset column plus an AoPS answer-key page read by a human; the UI shows "Answer key: community-verified"). Keys enter the build only at those grades, entered twice (or seed plus one human read) with a diff; any disagreement blocks the exam (C11). **Alpha priority window** (keyed first, Phase 2): AMC 8, AMC 10 and AMC 12 2010–latest, AIME 2005–latest (START). Estimate: about 200 modern exams × 10 minutes ≈ 35 hours.

### 5.7 Rights fields, attribution and takedown

- Each published layer (`metadata`, `statement`, `choices`, `diagram`, `solution`, `hint`) has a `problem_rights` row pointing to a `rights_grant`. **Build invariant:** the static build fails if a published layer lacks a non-revoked grant whose scope covers it.
- **Content kill switch:** set `rights_grant.revoked_at`, then run `pnpm content:release`. Tier M falls back to Tier B; an original is withdrawn. **Link kill switch:** `content/links.yaml` holds `aops_enabled` and `live_enabled`; flipping one and releasing removes those links everywhere (R-L7). Target: under 4 hours from notice to removal (START). Runbook `docs/runbooks/takedown.md`, dry-run before R1.
- Attribution comes from the grant: "2019 AMC 10A Problem #15 © Mathematical Association of America" on Tier B pages, "… Used with permission" on Tier M, "Original problem © the Trainer contributors, CC BY-SA 4.0" on Tier O.

### 5.8 The MAA request (user sends; draft at `docs/rights/maa_request_draft.md`)

Pitch, following the LIVE and Xue precedent: free, ad-free, non-commercial (D2); MAA-format attribution on every page; solutions written by us, never AoPS; removal within 4 hours on request. **Tiered ask** [R2-07]: (1) display of problems, choices and figures for all contests; failing that, (2) display of exams older than N years (for example pre-2015); failing that, (3) AMC 8 only, or a fixed list of a few hundred problems for technique primers. Each tier flips Gate G-M for its window. **Also ask about:** source or vector files for lossless diagrams; use of archived item statistics (D1b); whether naming sources of printable copies is acceptable (D17); whether a private analysis copy is acceptable (D1e). **Offer back:** human-written NCAM-style alt text and long descriptions, plus MathML, for every diagram we process, at no cost (LIVE's figures have empty alt text [report §1]). **Include** a link to the working prototype. Partnership emails (LIVE/Expii, competition managers) wait until R1 has users.

### 5.9 The local PDF viewer: legal framing (not legal advice)

The viewer opens a file the student already has, renders it with pdf.js on their device, and never uploads it. Problem boundaries are found on the device, so **no location map for any edition is distributed** [R2-04]. In plain terms the feature is a PDF reader with bookmarks. Points for counsel: (a) we host, transmit and receive nothing from the file; (b) we never tell students where to obtain unauthorized copies and never link files; (c) old booklets' "no electronic copies" notices restrict the copy itself, which is the student's matter, but a tool built specifically for AMC booklets is still worth asking about; (d) the R1.1 text index also stays on the device. Counsel's view feeds decision D14. If counsel objects, the viewer ships later or never, and nothing else depends on it.

---

## 6. LaTeX and diagram strategy

### 6.1 Scope by tier

R1 builds the **Tier O path**: author YAML → normalize → KaTeX → Asymptote/TikZ → checks → review page → publish gate. The **Tier M path** (MAA-file or PDF extraction, double-entry transcription, raster diagram extraction, a three-pane review UI with overlay and difference views, a second reviewer) is specified here and built in Phase 8, after Gate G-M [R1-43]. Tier B records pass only the metadata checks (C09, C11, C12, C18). The student's own PDF is never processed by this pipeline: it is the original, rendered on their device.

### 6.2 Stages

```
SOURCE ─► EXTRACT ─► NORMALIZE ─► STORE ─► RENDER ─► VERIFY ─► REVIEW ─► PUBLISH
```

| Stage | Rule |
|---|---|
| **Source** | Tier O: author YAML. Tier M: MAA-supplied or official file. Recorded as an immutable `source_record` (sha256, origin, retrieval time, rights). Corrections create new content versions. |
| **Extract** | YAML parse. Tier M only: embedded images extracted at native resolution (`pdfimages`/`mutool`); math entered by two people independently, then diffed. Figures are never screenshotted, and they are placed only by explicit `{{diagram:n}}` anchors, never by position [report §4]. |
| **Normalize** | Writes only to `processed_src`, with a logged transform list (§6.3). |
| **Store** | Content-repo YAML; diagram files addressed by sha256. Originals are immutable; derived files record toolchain versions. |
| **Render** | KaTeX **0.19.1** `renderToString` with `output:"htmlAndMathml"`, `trust:false`, a `strict` callback (`htmlExtension` and `symbolNotInFont` fail), `maxExpand:500`, `maxSize:10`, `globalGroup:false`, and a fresh frozen copy of `macros.v1.json` per call. Then DOMPurify on jsdom with a KaTeX-tuned allow-list, pinned at **3.4.17**, or 3.4.18 after a soak [R1-42]. Markup is never changed after sanitizing. Answer and `\boxed{}` content never render into a statement. |
| **Diagram build** | Asymptote 3.16 (`-safe`), pinned TeX Live year, dvisvgm ≥ 3.2.1, in a container with no network, read-only filesystem except `/tmp`, 2 CPU, 512 MB and 20 s. If a Tier M compile fails, the original raster stays the display asset. Tracing is never a fallback. The build records each label's font size in pt and the figure's natural width, for C19. |
| **Verify** | Check suite §6.6 → `check_result` rows. Any fail blocks; a warn needs an acknowledgment with a note. |
| **Review** | §6.7. Decisions are appended to `content/reviews/YYYY-MM.jsonl`. |
| **Publish** | Gate §6.8. The suite re-runs on any KaTeX, DOMPurify or toolchain upgrade (C15). |

### 6.3 Normalization rules

Order matters: **entity unescape → math tokenization → other transforms** [R1-39]. Safe automatic transforms (all logged): delimiter unification toward `\(…\)` and `\[…\]` (single `$` is ambiguous beside money like `\$2.50`); CRLF → LF; trimming whitespace inside delimiters only when not preceded by a backslash (so `\(5\ \)` keeps its control space); NFC for text outside math; macro mapping from a versioned table (`\overarc{AB}` → `\overset{\frown}{AB}`). **Never automatic:** brace removal (`x^{10}` → `x^10` changes meaning), term reordering, `\text{}` rewrites, `\pmod` ↔ `\bmod`, any AI cleanup [notes: latex_and_diagrams]. Each rule has one good and one bad fixture.

### 6.4 Diagram policy (hard rules)

1. A problem with a diagram cannot publish until every diagram role (`statement`, `choice_A`–`choice_E`, `solution_n`) has a display asset with `validation_status = human_approved`.
2. Allowed display assets, in order: (a) the original, byte-for-byte (lossless vector, or raster at native resolution); (b) an SVG compiled from the same source code; (c) a human-authored Asymptote/TikZ equivalent (`method = human_redrawn`) that passes C07, visual review and side-by-side sign-off by two reviewers.
3. Never AI-generated or AI-redrawn figures, never raster-to-vector tracing for display, and never "correcting" a figure to scale, because contest figures can be deliberately not to scale [report §4].
4. Every diagram's `not_to_scale` flag is reviewed; when set, the caption reads "Figure not drawn to scale", and the alt text says so first.
5. **Alt text** follows NCAM guidance: brief and linear, naming labelled points, marked segments and angles and given measures, describing only what is shown [notes: latex_and_diagrams]. A short `alt` goes on the `<img>`, and a bulleted long description is linked with `aria-describedby`. A reviewer confirms `alt_gives_away_answer = false`. Alt text is human-written; an LLM draft may be a starting point, and the record keeps `alt_author` and `alt_reviewed_by`.
6. **Serving (R1):** static assets at `/d/{sha256}.svg`, embedded only through `<img>`, with a `_headers` rule for `/d/*` setting `Content-Type: image/svg+xml`, `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` [R1-38]. SVGs are sanitized at import (DOMPurify SVG profile: no `foreignObject`, scripts, event attributes or external hrefs). Move to R2 when diagram files pass about 2,000 or Tier M arrives (START).
7. AoPS-hosted `[asy]` source is used only if a permission explicitly covers it (D1c).

### 6.5 Diagram display rules [R2-19]

1. **Light plate in both themes.** SVGs in `<img>` don't inherit page colours, and black strokes would vanish on the dark `--paper`. Every statement and choice diagram sits on a plate: background `#FBFAF7`, 8 px padding, 1 px `--rule` border, in both themes. Colours are never inverted automatically, because inversion can change the meaning of shaded regions.
2. **Placement and zoom.** The diagram appears directly after the sentence containing its anchor (or after the statement if unanchored), at full column width up to 2× its natural size. Tap or click opens a full-screen view with pinch-zoom and the alt text and long description below; Escape closes it and focus returns to the figure.
3. **Minimum label size at 375 px (C19, warn).** dvisvgm usually emits glyphs as paths, not `<text>`, so the check uses build metadata: rendered label px = `label_pt × (343 / natural_width_pt) × (96/72)` at a 343 px column. If the smallest label is under 11 CSS px, the reviewer either approves a phone-specific layout (a taller viewBox variant, `diagram_asset.variant = 'narrow'`) or the page shows a "Tap to enlarge" hint under the figure.

### 6.6 Automated check suite

"R1" = runs in R1 (Tier O and Tier B metadata); "M" = Tier M only.

| ID | Check | Result | Scope |
|---|---|---|---|
| C01 | Every math span parses under KaTeX with `throwOnError:true`; unknown macros listed | fail | R1 |
| C02 | `symbolNotInFont` and other strict warnings | fail (warn if on a reviewed allow-list) | R1 |
| C03 | Delimiter balance; `$` in prose that looks like currency | fail / warn | R1 |
| C04 | Every `{{diagram:n}}` anchor resolves, and every attached diagram is referenced | fail | R1 |
| C05 | Diagram implied but missing: `\b(shown|figure|diagram|pictured)\b`, or "below"/"above" within 3 words of "figure"/"diagram", with 0 diagrams [R1-41] | fail (override with a note) | R1 |
| C06 | Asset integrity: exists, sha256 matches, MIME sniff matches, dimensions match | fail | R1 |
| C07 | Label set of a derived or redrawn figure equals the original's. SVG-to-SVG: fail on mismatch. OCR on a raster original: warn with a reviewer note | fail / warn | R1 (SVG), M (raster) |
| C08 | Visual diff of derived vs original (SSIM, perceptual hash). START: SSIM < 0.90 → warn | warn | M |
| C09 | Answer format valid | fail | R1 |
| C10 | Answer not leaked: alt text (any answer); statement (answers of ≥ 3 digits or non-trivial expressions) [R1-41] | fail | R1 |
| C11 | Answer key at an allowed grade; double entry agrees | fail | R1 |
| C12 | Every published layer has a covering grant; attribution renders | fail | R1 |
| C13 | Unsafe markup: sanitizer output differs from input; scan for `javascript:`, `<script`, `on\w+=`, `foreignObject`, `\href`, `\includegraphics`, `\html` | fail | R1 |
| C14 | Accessibility: alt text present; long description when > 3 labels; `not_to_scale` reviewed | fail | R1 |
| C15 | Renderer snapshot regression: HTML hash vs last release; changed records listed on upgrade | warn | R1 |
| C16 | Normalization round trip: canonical MathML of the processed source equals that of the pre-normalization source (canonicalization specified in `packages/render`) | fail | R1 |
| C17 | Transcription guard: number and variable-letter multisets in the rendered statement match those in the OCR text of the PDF crop | fail | M |
| C18 | Link slugs present and human-verified for every Tier B exam with links enabled; template matches the exam's era | fail (exam ships without links if unverified) | R1 |
| C19 | Smallest diagram label ≥ 11 CSS px at a 343 px column (§6.5) | warn | R1 |
| C20 | Dark-theme screenshot of every diagram page shows the light plate (pixel check of plate corners) | fail | R1 |

C16 guards normalization, not transcription; C17 plus double entry guards transcription [R1-40]. Every check has a failing fixture under `fixtures/bad/`.

### 6.7 Review UI

R1 ships a **local review page** (`pnpm review`, served on localhost by `tools/review`, never deployed). For each record: three panes (author source, processed source with a transform-log diff, rendered output); toggles for desktop and 375 px, light and dark; the diagram at natural size and at 343 px with the C19 result; the alt-text and long-description editor with an `alt_gives_away_answer` checkbox; the `not_to_scale` toggle with evidence note; the check results with acknowledgment fields; and *Approve / Send back / Reject*. Each decision writes a `review_decision` with the hash of the check results it saw, so a later check change invalidates the approval. The Tier M version (Phase 8) adds the PDF crop pane, overlay and difference views, and a mandatory second reviewer.

### 6.8 Publish gate (build invariant)

A statement publishes only if: `tier ∈ {O, M}`; the latest content version is `approved`; all checks pass or their warnings are acknowledged; every diagram role is approved; grants cover every layer. Otherwise a Tier M problem publishes as Tier B and an original does not publish. `pnpm build` prints blocked records with reasons and exits non-zero if a record marked `published: true` fails.

### 6.9 Answer formats

| Format | Fields | Validation |
|---|---|---|
| `mc5` | `choices[5] = {label, src, html, diagram_role?}`, `answer: 'A'..'E'`, `accepted_alt[]` | Exactly 5 choices A–E; answer among them. Tier B stores only the letter |
| `int_0_999` | `answer_int` | Integer 0–999; input accepts "7", "07", "007" |
| `proof` (Phase 9) | `final_answer_src?`, `rubric[]` | No auto-grading |

---

## 7. Difficulty system

The Round 1 corrections stand in full. Round 2 changed only the display: labels, position equivalents and phone layout [R2-13, R2-14].

### 7.1 Response model

- Item difficulty `b` and student ability `θ` share one logit scale (**scale v1**). Each `b` carries a posterior SD.
- `P(correct) = c + (1 − c)·σ(θ − b)`, with `c = 0.2` for 5-choice items and `c = 0` for AIME and proof items.
- Discrimination is fixed at 1, justified by sparsity and parsimony; Easy2Hard-Bench is cited only as precedent, because it fit aggregate percent-correct data that cannot identify discrimination [R1-06]. Revisit 2PL once an item has several hundred clean responses.
- **User-facing meaning** uses the observed rate, guesses included: "Students at your level get problems like this about half the time, counting lucky guesses" [R1-21].

### 7.2 Reference population and identifying assumptions

- **Origin:** mean ability of US contest-day AMC 10 takers. **Unit:** the logistic logit.
- **Identifying assumption:** μ₁₀(y) = 0 for every year y. MAA data share no items across years, so a year's population mean is confounded with its average item difficulty. Site common-person data may later relax this into a random walk (START: SD 0.1 logit/year) [R1-03]. The year term in the item prior has a tight prior (START: SD 0.2 logit).
- Other populations have offsets μ₈, μ₁₂, μ_AIME with SDs. μ₁₂ − μ₁₀ is identified per year by shared AMC 10/12 items; μ₈ and μ_AIME are not identified by MAA data at all (§7.5).
- Site users are not a reference population; their data enter through anchors. The definition is published at `/about/difficulty`.

### 7.3 Display scale D (0–10)

**Affine map frozen at v1:** D = α + β·b, with α and β set so two anchor groups inside the identified AMC 10/12 block land on AoPS-aligned values [R1-01]:

| Anchor | Group (pooled posterior median of b) | D |
|---|---|---|
| A1 | AMC 10 #1–5 | 1.25 (START) |
| A2 | AMC 12 #21–25 | 4.0 (START) |

Clamped to [0, 10]. **Sanity bands** (checked, not enforced): AMC 10 #11–15 1.5–2.5; AMC 10 #21–25 2.5–4.0; AMC 12 #11–20 2.5–3.5; AIME #1–3 1.5–3.0; AIME #7–10 3.5–4.5; AIME #13–15 5.5–7.0; AMC 8 #1–5 0.5–1.25. A miss is investigated, not forced. Updates to μ₈ or μ_AIME move only AMC 8 or AIME items; AMC 10/12 values stay put. **Granularity:** 0.25 when solid, 0.5 when early, "≈" rounded to 0.5 when a rough guess. **Versioning:** α, β and anchors are frozen in `scale_version('v1')`; a v2 may add olympiad anchors above 6 but must not move any solid AMC 10/12 value by more than 0.25 D. **Why 0–10 (D7):** AoPS-trained students and coaches already think in it, and the core is a logit, so a display change is a mapping change [report §5].

### 7.4 Sources and likelihoods (offline model)

| Source | Likelihood | Notes |
|---|---|---|
| **MAA percent correct** per item × contest-year population | k ~ BetaBinomial(n, p̄·φ, (1−p̄)·φ), p̄ = ∫[c + (1−c)σ(θ−b)]·N(θ; μ_pop, σ_pop²)dθ via 20 Gauss–Hermite nodes; φ prior LogNormal(log 200, 1) (START) | Marginal, not conditional; p ≤ c is fine. Fixture: 2010 AMC 8 #25 at 18.41% [R1-02] |
| — omits | Fit **A** omit = missing (primary) and **B** omit = wrong. Omit rate > 40% (START) or \|b_A − b_B\| > 0.5 logit → σ inflated ×3, not solid from MAA data alone | Attempt-then-correct tree model is a later validation job |
| **E2H-AMC** numeric labels | Gaussian on its logit-scale value with source offset and noise | Only for items without a raw MAA table; never both |
| **Shared AMC 10/12 items** | One canonical problem, two slots; both populations' statistics enter | DIF screen: items beyond 2 SD residual lose anchor status [R1-03] |
| **AoPS position ratings** | Ordinal (cumulative logit), position-group level, wide σ | The page warns of errors up to 2 levels |
| **Hierarchical prior** | b_i ~ Normal(β_contest + f_contest(position) + γ_year + δ_topic, τ) | New and unrated items borrow strength |
| **Site attempts** | Bernoulli with floor c; additive per-source logit shift δ_s, prior N(0, 0.5), for `worksheet`, `exam_sheet`, `pdf_viewer`, `web_pointer`, `beacon`, relative to `on_screen` | Pool only after residuals by source are compared on items seen in several sources [R1-09]. Only clean attempts. **`self_report` never enters item calibration** |
| **Author estimate** (Tier O) | Intended band mapped to its position prior, SD + 0.5 logit (START) | Originals only |

### 7.5 Linking AMC 8 and AIME

Neither population shares items with the AMC 10/12 block [R1-01]. Before site data exist, μ₈ and μ_AIME come from priors (the AoPS ordinal anchor, plus a truncated-population prior for AIME qualifiers), and their SDs flow into every AMC 8 and AIME item's `d_sd`. Common-person links come from signed-in users and beacon batches (with a θ covariate) who attempt both late AMC 12 and AIME items, or AMC 8 items and originals/early AMC 10 items. The on-ramp originals and the technique primers are placed to supply exactly these links. **Gate (START):** an AMC 8 or AIME item can be solid only once its offset has posterior SD < 0.2 logit, which will not be true at launch.

### 7.6 Fitting cadence (offline, maintainer's machine)

1. **Base fit, once per scale version:** full NUTS (NumPyro) on MAA/E2H statistics, AoPS ordinals and the hierarchical prior. Freezes α, β and anchor posteriors.
2. **Site refit, monthly at launch:** fixed-person calibration (θ held at learner estimates with SD propagated; Laplace per item plus a small NUTS for non-Gaussian posteriors) [R1-05]. Anchor-drift alarm if the mean b of MAA-anchored items moves > 0.1 logit between runs (START).
3. **Quarterly validation:** full joint model with persons, compared with the fixed-person output.
4. **No confidence state may come from ADVI.** Any ADVI run caps every item at "early".
5. **No online item updates in R1.** Batch estimation stays unbiased under adaptive selection provided selection depends only on logged data [R1-07]; V2 logs abandoned and overridden serves and the full two-stage selection propensity (§8.5.4).

**Before the base fit (alpha, Phase 2).** Difficulty is the position prior only: the AoPS position-group table mapped to D, labelled **"Rough guess"** everywhere. This is honest and needs no model.

### 7.7 Confidence states and their labels

| Internal state | Rule (START) | Visible label [R2-14] | Detail text | Display |
|---|---|---|---|---|
| `prior_only` | No empirical observation (no MAA/E2H statistic, n_clean = 0) | **Rough guess** | "Based only on where it sits in the exam." | "≈ 3.5", dotted outline |
| `provisional` | Has data but fails the solid rule | **Early rating · 23 tries** | "Based on some real attempts; may move." | rounded to 0.5 |
| `calibrated` | `sd_D < 0.35` (incl. offset uncertainty) **and** (`n_clean ≥ 30` **or** an un-inflated official statistic) **and** (AMC 10/12, **or** offset SD < 0.2 logit) **and** method ≠ ADVI | **Solid rating · 214 tries** (+ "official MAA data" when used) | "Based on lots of attempts and official MAA data." | to 0.25 |

**Empirical check before "Solid" ships:** items labelled solid must reach 75–85% coverage of their 80% predictive intervals on held-out clean responses (START); if not, thresholds tighten [R1-04]. **Coverage table** (exam-years × items with recovered MAA statistics) is a Phase 2 deliverable. Expect 2013–2026 items, the years serious students practice most, to start as rough guesses or early ratings. The landing curve says so in one sentence: "Ratings for recent exams are early estimates. They firm up as students practice here." The share of **served** items at early-or-better is a tracked launch metric (R-C1).

### 7.8 Position equivalents [R2-13]

Every D value and every curve tooltip carries a contest-position translation: **"D 2.5 · about AMC 10 #14 / AMC 12 #9 / AIME #2"**. `packages/core/src/difficulty/equivalents.ts` builds, per release, a monotone table for each contest of position → median D over the item table (isotonic smoothing; AMC 10/12 per position, AIME per position), and inverts it by linear interpolation. Positions outside a contest's range read "below AMC 10 #1" or "above AIME #15". The bank's difficulty facet accepts either a D range or "AMC 10 #11–15 level", converted to D through the same table. The label always says "about", because it's a median over years.

### 7.9 New-problem difficulty

The prior for a new item **is** the hierarchical prior (contest × position × year × topic), and for originals the author band. LightGBM/CORAL and text features are cut from R1, because we store no MAA text and the hierarchical prior already is the metadata model [R1-14]. Revisit when Tier M text exists or Tier O has a few hundred solid items.

### 7.10 Evaluation protocol

- **Main R1 evaluation:** the hierarchical prior plus MAA/E2H fit, tested on held-out statistics. Splits: GroupKFold on year-variant families ({AMC 10A, AMC 12A} of year y one group, {10B, 12B} another, each AIME its own) [R1-25]; leave-one-family-out (AMC → AIME); temporal (≤ 2008 → later stats years).
- **Metrics:** Spearman and Kendall τ overall and within contest; pairwise ordering accuracy across contests; MAE in logits and D; within-0.5 D accuracy; 80%/95% interval coverage. **Headline:** gain over the position + contest baseline, measured first, never assumed.
- **Gate to freeze v1:** beats the baseline on held-out log loss and cross-contest pairwise accuracy, with CIs; 80% coverage in 0.75–0.85; sanity bands hold. Otherwise the site ships labelled "all ratings are early estimates" (an allowed R1 state).
- **Live:** log loss and a calibration plot of predicted P on each next clean attempt, by source, in `ml/reports/` after each refit.

### 7.11 Rating UX: the difficulty curve

**`DifficultyCurve`** is SVG rendered at build time, hydrated only where it filters.
- **Axes:** x = D from 0 to 10 in 0.5 bins, with a secondary tick row of position equivalents for the selected contest; y = "problems", with count labels on hover and focus.
- **Bars** use the difficulty ramp (§9.7) with a `--rule` outline. **Confidence** shows as hatching on bars made mostly of rough guesses or early ratings, with a legend.
- **Contest view:** small multiples (AMC 8 / 10 / 12 / AIME) on a shared axis, never stacked colours. **At < 640 px** they stack vertically at about 343 × 72 px each, with a "total" row on top and a shared x-axis only on the last [R2-13].
- **Overlays:** the student's level as a shaded band (labelled in contest terms, §8.9), the current problem as a marker, the filter range as a bracket.
- **Accessibility:** bars are `<button>`s (or `<a>`s on `/problems/difficulty`) named like "519 problems rated 3.0 to 3.5 (about AMC 12 #12–16), 41 solid", plus a linked visually hidden table.
- **Where:** landing (static); bank range facet (a full-width mini curve inside the phone filter sheet, 120 × 40 px only in the desktop rail); after an attempt in Train and Exam; `/progress`.
- **Before an attempt:** hidden in Train and Exam, shown in Bank and Build (D10).

The 0.25 D step is fine for problems but too coarse to show a student's progress, which is why Progress leads with scores and frontier strips, not D (§8.9) [R2-13].

---

## 8. Adaptive training and learning features

### 8.1 Design stance

A small logistic learner model, a slot-based selector with soft randomness, template explanations and user overrides, all deterministic given a seed, in one TypeScript package (`packages/core`) that runs in the browser (local mode) and in the Worker (signed-in serving). No DKT, BKT or FSRS as the core engine: logistic models with count features dominate below about 1M interactions [report §6]. Round 2 added the learning loop after a miss, booklet-coherent selection and progress views that answer students' real questions; the model and the gates are unchanged except where noted.

### 8.2 Learner model

```
z = θ_g + θ_t(i) − b_i
P = c_i + (1 − c_i)·σ(z)                 c_i = 0.2 (mc5), 0 (int)
θ_t(i) = Σ_k w_k θ_topic_k               w = 1.0 single topic; 0.7/0.3 primary/secondary (START)
```

**Update (guessing-corrected gradient) [R1-18].** After a scored outcome y ∈ [0, 1]:
- g = (y − P)·(1 − c)·σ(z)(1 − σ(z)) / (P(1 − P)); reduces to y − P when c = 0.
- θ_topic_k += w_k · s · U_t(n_tk) · g;  θ_g += s · λ_g · U_g(n_g) · g, with λ_g = 0.4 (START).
- U(n) = a/(1 + b·n), a = 1.0, b = 0.05 (START), separate counters.
- s = attempt weight: 1.0 for first attempts; 0.5 for re-attempts, review items, retries and self-reported outcomes.

**Retries (new in V2).** A retry after a miss on a 5-choice item has one choice eliminated, so its guessing floor is c′ = 0.25 (AIME stays 0). The retry is scored with P′ = c′ + (1 − c′)σ(z) and s = 0.5, after the first attempt's y = 0 update. A retry after the technique hint scores y = 0.7 if correct (START). Retries are never clean.

**Self-reported outcomes (quick log).** ✓ → y = 1, ✕ → y = 0, at s = 0.5; blanks are ignored by the learner model. Never clean.

For `prior_only` items, P integrates over b's uncertainty: z → z/√(1 + π·sd_b²/8).

**Uncertainty [R1-17].** Information I = (1 − c)²·σ′(z)²/(P(1 − P)), σ′ = σ(1 − σ); sd² ← 1/(1/sd² + s·I); grows by 0.02 per idle week up to the prior SD (START). **Shrinkage:** topic offsets × n/(n + 5) before display (START).

**Numeric ranges stay hidden until validated.** A replay check across users: the P10–P90 band must contain the θ re-estimated from the next 20 clean attempts about 80% of the time. Until it passes, the student's level is shown only as a single 5-problem contest bucket marked "rough" (§8.9.3) and topic levels as band words (Getting started / Developing / Solid / Strong; edges at P = 0.4 / 0.6 / 0.8 on an average topic problem, START). We never show "71.3%".

### 8.3 Outcomes, timing and clean attempts

**`source`** ∈ {`on_screen`, `pdf_viewer`, `exam_sheet`, `worksheet`, `web_pointer`, `self_report`, `beacon`} [R2-23]. **`timing_mode`** ∈ {`visible_active`, `wall_clock`, `exam_total`, `none`} [R1-08]:
- `on_screen` and `pdf_viewer` use `visible_active` (Page Visibility API, hidden time excluded).
- `exam_sheet` records the exam's total time (`exam_total`) plus, per row, `answered_at_ms`: milliseconds from exam start to the row's last change. **Splits are for pacing feedback only, never calibration** [R2-09].
- `worksheet` records `wall_clock` per item only if the student taps that item's optional *Start*; otherwise `none`. Wall-clock times are capped at 30 minutes.
- `self_report` uses `none`.

**Time weighting is off in R1** for every source; time is used for pacing feedback until time-sliced replay shows a log-loss gain.

**Clean** (eligible for item calibration): the user's first attempt at the item; no hint or solution viewed before answering; no *I saw the answer first* flag; source ∉ {`web_pointer`, `self_report`} (`web_pointer` may enter only after the §7.4 residual comparison); and a time floor: `visible_active` or `wall_clock` ≥ 20 s, or an exam sheet that took ≥ 10 minutes (START). For `pdf_viewer`, an additional flag: if the loaded PDF's text layer contains solution markers (§10.6.3), its attempts are not clean.

| Event | y | s | Logged outcome |
|---|---|---|---|
| Correct, no hint | 1.0 | 1.0 | `correct` |
| Correct after Tier O hint 1 / hint 2 | 0.7 / 0.4 (START) | 1.0 | `correct` + `hints_used` |
| Wrong (first attempt) | 0.0 | 1.0 | `wrong` |
| Retry correct / wrong (c′ = 0.25 for mc5) | 1.0 (0.7 after technique hint) / 0.0 | 0.5 | `correct` / `wrong`, `is_first = 0` |
| Exam blank (AMC) | — | 0 | `omit` (calibration only, two bounds) |
| Answer viewed before answering; *I saw the answer first* | — | 0 | `revealed` (queued for review) |
| *Show answer* after a miss | — | 0 | no new row; the item is resolved |
| Skip < 30 s / *Couldn't find it* | — | 0 | `skip` / `unavailable` |
| Skip ≥ 30 s | 0.0 | 0.5 | `skip` |
| *Too hard* / *Too easy* before answering | — | 0 | `too_hard` / `too_easy` |
| Served, never answered | — | 0 | `abandoned` (piggybacked, §10.5) |
| Timed out in a timed session | — | 0 | `timeout` |
| Quick-log ✓ / ✕ / blank | 1 / 0 / — | 0.5 | `correct` / `wrong` / `omit`, `source = self_report` |

**Non-random missingness [R1-12].** `too_hard`, quick skips and `abandoned` are likelier on hard items. The primary calibration ignores them; a sensitivity run treats them as wrong, and items whose b shifts by > 0.3 logit (START) stay early ratings. The self-reported "What happened?" category (slip, misread, didn't know the method, ran out of time, guessed) is used only for explanations and review, never in θ.

### 8.4 Topic and technique taxonomy and tagging

**Topics (18):** Algebra `alg.arith`, `alg.linear`, `alg.poly`, `alg.seq`, `alg.ineq`, `alg.explog`, `alg.complex`; Counting & Probability `cp.count`, `cp.prob`, `cp.adv`; Number Theory `nt.div`, `nt.mod`, `nt.base`; Geometry `geo.tri`, `geo.circ`, `geo.coord`, `geo.3d`; Logic `logic.puzzle`. **Techniques (44 seed)** cover counting (complementary counting, casework, stars and bars, PIE, bijection, recursion, symmetry, multiplication principle, linearity of expectation, geometric probability, overcount correction), algebra (Vieta, factoring identities, SFFT, substitution, telescoping, AM-GM, Cauchy-Schwarz, completing the square, roots of unity, log laws, sequence formulas, simple functional equations), number theory (divisor counting, gcd/lcm, modular inverses, CRT, Fermat/Euler, Legendre, base conversion), geometry (similar triangles, Pythagoras, angle chasing, area ratios, power of a point, mass points, coordinate bash, laws of sines/cosines, shoelace, Ptolemy, Pick) and strategy (answer-choice testing, small cases, bounding, parity and invariants). Stored in `content/taxonomy/{topics,techniques}.yaml` with a definition, a "use when" cue and two example problem IDs each; each technique also gets a public page at `/techniques/{id}` (definition, cue, primer link).

**Tagging scope, reprioritized [R2-10] (PROPOSAL):**
1. **Target window first, with techniques:** AMC 10/12 #11–25 and AIME #1–10, 2012–latest (about 1,000 distinct problems): topic (1 primary + ≤ 1 secondary) and technique (1 primary + ≤ 2 secondary). This is where serious students practice and where technique hints and T4 matter.
2. **Then topic breadth:** AMC 8 2010–latest, AMC 10/12 #1–10 2010–latest, AIME #11–15 2005–latest.
3. **Then everything else** as throughput allows. Train draws only from topic-tagged items; exam sheets cover every keyed exam.
- **Reliability:** topics: a random 10% double-tagged blind, κ per topic with bootstrap CIs. Techniques: targeted double tagging until each technique has ≥ 20 positives in the double-tag set. Merge or redefine when the CI upper bound is < 0.6 (START). A pilot of 3 contest-years sets the schedule before Phase 3's plan is fixed.
- **No LLM tag suggestions in R1** (they need text we don't store; D1e). No prerequisite graph in R1; optional `soft_prereq` edges are stored, unused.

**Student-reported technique candidates.** After a *correct* first attempt, an optional one-tap prompt: "Which idea did you use?" with 3–4 likely techniques for the item's topic plus "Something else" and *Skip*. It doubles as a metacognition prompt. In R1 the vote is stored locally and, for signed-in users and in beacon batches, sent as `tech_vote`. In R1.1, `tools/tag-candidates` aggregates votes into `tag_candidate`; a human confirms a candidate once it has ≥ 5 agreeing votes (START), and the κ protocol audits confirmed candidates. Votes never become tags automatically.

### 8.5 Session composition and selection

#### 8.5.1 Slot plan and presets

For N items: 50% core, 25% stretch, 25% review, rounded; unfilled review slots pass to core; at most 2 stretch slots in a row (on-screen order).

| Preset | Core P band | Stretch P band | Target mean P | One-line description [R2-14] |
|---|---|---|---|---|
| Easier | 0.75–0.90 | 0.55–0.70 | ≈ 0.80 | "Mostly problems you'll get right" |
| Standard (default) | 0.65–0.85 | 0.40–0.60 | ≈ 0.70 | "About 7 in 10" |
| Challenge | 0.50–0.70 | 0.30–0.45 | ≈ 0.55 | "About half" |

All START; no success rate is proven optimal for long problems [report §6].

**Candidate pool:** topic-tagged problems in the goal's contest window; for booklet sessions, in the student's library and not in a booklet marked *Reserve for full exams*; for on-screen sessions, Tier O/M; not attempted in the last 30 days (review excepted); inside include/exclude filters.

**Hard band filter first [R1-20].** Candidates must have P inside the slot's band. If fewer than 10 remain, widen by 0.05 per step up to 3 steps (START), then fall back to the nearest P. Item score within the band:

```
score_j = − |P_j − mid(s)| / 0.1
          + 1.0 · goalRelevance_j          (0..1)
          + 1.0 · weakTopic_j              (0..1; only when the topic's T2 gate passes)
          + min(1.5, 0.05 · daysSinceTopic_j)
          − 2.0 · sameTopicAsLast2_j       (on-screen mixed mode only)
review slot: due review items; score = days_overdue + 0.5·box
```

#### 8.5.2 On-screen sessions

One problem at a time with the latest θ; softmax over the top 50 scores at temperature 1.0 (START); the PRNG is seeded per session and per serve.

#### 8.5.3 Booklet-coherent worksheets [R2-03]

A worksheet that spans five booklets is the highest-friction flow in the product, and a 12-item session changes θ little, so cross-exam optimality is worth giving up. **Hard constraint: at most `maxBooklets` booklets per worksheet (START: 2), with a "One booklet" option.** Review slots are exempt and listed separately.

Algorithm (`packages/core/src/select/worksheet.ts`):
1. **Plan slots** (core and stretch counts from §8.5.1; review count r).
2. **Score booklets.** For each eligible booklet k (in library, not reserved, ≥ 1 in-band candidate), compute a greedy fill: assign its candidates to the core/stretch slots by descending item score, one item per slot. S_k = Σ filled slot scores − 3.0 × (unfilled slots) − 0.5 × (items in k the student has ever attempted) (START).
3. **Pick booklet 1** by softmax over the top 20 S_k (temperature 1.0). If booklet 1 fills every slot with no unfilled penalty and `maxBooklets = 1` or the "One booklet" option is on, stop.
4. **Pick booklet 2** by softmax over the top 20 booklets re-scored on the slots booklet 1 left unfilled or filled worst (a slot moves to booklet 2 when its score there is higher by ≥ 0.5, START).
5. **Assign items** per slot by softmax within the chosen booklets' in-band candidates. Mixed mode limits each topic to ⌈N/4⌉ items per worksheet (START), replacing the "not 3 in a row" rule, since paper order is booklet order.
6. **Review slots:** due items, preferring those in today's booklets; others listed as "+ 2 review problems from older booklets".
7. **Display order:** booklet, then ascending problem number (the physical order). The slot order is not shown.

**Selection propensity.** `sel_p = p(booklet 1) × p(booklet 2 | booklet 1) × p(item | booklets, slot)`, each factor from its own softmax, stored per item. This keeps batch calibration ignorable, because selection depends only on logged data [R1-07].

**Contiguous-range option.** "Do one stretch of an exam": the selector scores every window [a, a + N − 1] in each eligible booklet by the sum of its items' fit to the preset's mean P (no slot structure), picks by softmax over the top 20, and shows "2019 AMC 10B #11–20". Slot labels are assigned afterwards for display (items in the stretch band get *Stretch*). `sel_p` = the window's softmax probability.

**Shared AMC 10/12 items** render as the slot the student owns: "2019 AMC 10B #15 (also 12B #9)" [R2-03]. **Reserve for full exams:** in the library, each booklet can be marked reserved so worksheets never spoil a future mock; the default reserves the most recent year of each contest the student lists (START).

#### 8.5.4 Determinism and logging

Scores are quantized to 1e-6 and `packages/core` uses its own deterministic `exp` (fixed-order polynomial with range reduction), so V8, JavaScriptCore and SpiderMonkey pick identically [R1-23]. Each served item logs `sel_p`, `pred_p`, `slot` and `top_term` (the largest positive score term, which selects the explanation template).

**Blocked drill mode** (one topic or technique, core band only) is offered for first exposure. Interleaving is the default for mixed sessions (61% vs 38% on a delayed test, d = 0.83, in a 54-class trial [report §6]).

### 8.6 After a miss: the learning loop [R2-02]

This loop applies to every surface. It is the main thing V2 adds for MAA items.

1. **Retry before reveal (default on; Settings can turn it off).** Grading returns correct/incorrect only (`/api/grade` with `reveal:false`, §10.5). On a miss the card shows *Try again* (one retry) and *Show answer*. The answer appears after a second miss or on request. On an exam sheet, results list ✓ / ✕ / blank per row with *Rework my misses* (answers stay hidden; reworked rows grade in one batch) and *Reveal all answers*. The official score is always the first submission's.
2. **Technique hint (zero authoring cost).** If the item has a human-confirmed primary technique, the first miss offers "Hint: try **complementary counting**", linking to `/techniques/{id}` and, where one exists, its primer. Using it before the retry logs `hints_used = 1` on the retry. Tier O items use their own two-level hint ladder instead.
3. **Solutions after resolution, by link.** Once an item is resolved (correct, or its answer shown), the result panel shows "See solutions: AoPS Wiki · LIVE (opens another site)" with that problem's per-problem pages (§5.3). Tier O items show our written solution. Before resolution the links do not exist in the DOM.
4. **What happened? + one-line note.** The existing chips (slip, misread, didn't know the method, ran out of time, guessed) plus an optional field: "What will you do differently next time?" (≤ 140 characters). When the item comes due in Review, the note appears **after** the re-attempt as "Your note from last time". Notes are stored locally, and for signed-in users in `miss_note` (one upserted row per problem).
5. The item enters the review ladder (§8.7) unless the student solved it on the first try.

### 8.7 Review scheduling

- **Leitner ladder** for problems missed, skipped after effort, solved with a hint or on retry, or revealed. Boxes 1–4 are due at +3, +7, +21 and +60 days; a clean solve moves up one box, a miss returns to box 1, and a clean solve in box 4 sets box 5 = retired (START) [R1-44].
- Review is capped at 25% of a session; re-attempts count at half weight.
- **Topic-level spacing** (`daysSinceTopic`) is the main spacing mechanism, because it brings back neglected topics with *new* problems; a repeat success partly reflects memory of the solution [report §6].
- `/review` groups booklet items by booklet [R2-12], shows due items and "recently missed, not yet due", and offers early re-attempts (half weight, no box advance).
- Storage: inside the single user-state row (§12.2).

### 8.8 Explanations with evidence thresholds

Each pick gets one template or none. `top_term` selects the template; if its gate fails, the next-largest term is tried, then the fallback. Numbers come from stored counts. All thresholds are START [report §6; notes: adaptive_training].

| ID | Trigger | Gate | Wording | Shown as |
|---|---|---|---|---|
| T1 `review_due` | review slot | factual | "Review · You missed this {days} days ago. Trying again now helps it stick." | per-item chip |
| T2 `weak_topic` | weakTopic | ≥ 8 topic attempts in 60 days **and** residual z = Σ(y − P̂)/√ΣP̂(1 − P̂) ≤ −2 after Holm across topics with n ≥ 8 [R1-16] | "{Topic} · You got {k} of your last {n}; at your level we'd expect about {round(ΣP̂)}." | per-item chip |
| T3 `stretch_pop` | stretch slot | item has ≥ 20 clean site attempts | "Stretch · Harder than your usual level. Students at your level get problems like this about half the time, counting lucky guesses." | per-item chip |
| T3b `stretch_meta` | stretch fallback | — | "Stretch · A harder problem from late in the {contest}." | per-item chip |
| T4 `technique_pattern` | technique misses | ≥ 3 misses in the last 10 attempts using the technique; tag human-confirmed | "{k} of your last {n} misses involved {technique}." + *Practice this technique* | per-item chip |
| T5 `goal` | goalRelevance | a goal is set | "Goal · From the {contest} #{lo}–{hi} range your goal focuses on." | session line |
| T6 `spacing` | daysSinceTopic | ≥ 21 days and ≥ 5 prior attempts | "Keeping {Topic} fresh · You last practiced it {days} days ago." | per-item chip |
| T7 `core` | core fallback | — | "At your level · Chosen to match your recent results." | session line |
| T8 `explore` | softmax chose a non-top item | — | "Variety pick · Mixed in so your practice isn't predictable." | session line |

**Quieter display [R2-11].** Under the default "Full" setting, per-item chips appear only for T1, T2, T3/T3b, T4 and T6. T5, T7 and T8 fold into one session line: "8 at your level · 2 stretch · 2 review. Why these?", which opens the detail panel (counts, slot types, predicted band word, link to `/about/training`). *Too hard* / *Too easy* stay on every item. Core items show no label.

**Evidence wording ladder.** Under 5 attempts: "Not enough practice yet to tell". 5–14: "Early signs…". 15+ with a passing test: "Consistently…". We describe outcomes ("missed 4 of 5"), never causes.

**Two-level evidence on Home and Progress [R2-10], modified.**
- **"Weakest topic"** with *Practice 10* requires the T2 test (Holm-corrected). Unchanged.
- **"Early sign"** is a lower, clearly labelled tier: uncorrected z ≤ −1.5 **and** n ≥ 6 **and** k ≤ round(ΣP̂) − 2. Because 18 uncorrected one-sided tests at z ≤ −1.5 would flag at least one topic for most students by chance (about 1 − 0.933¹⁸ ≈ 0.71 if all 18 had n ≥ 6), **at most one early sign is shown** (the lowest z), it reads "Early sign · Counting: 3 of your last 8; we'd expect about 5. Too soon to be sure.", and its action is *Practice 5 more to check*, which gathers evidence instead of prescribing a fix.
- **Descriptive counts always show**, with no claim: "Counting: 3 of 8 in the last 60 days" per topic, and per technique where tagged.

The same T2 test gates the "weakest topic" line everywhere. `/about/training` publishes all of these rules.

### 8.9 Progress analytics that answer students' questions [R2-08, R2-09]

All of these are facts or simple counts, so no validation gate applies, except §8.9.3.

#### 8.9.1 Exam scores

Per contest, a line chart of every scored exam sheet (timed or untimed, marked): date on x, score on y (AMC 10/12: 6 per correct + 1.5 per blank; AMC 8 and AIME: 1 per correct). Under it: "Last 3 AMC 10 exams: 96, 102, 108." Historical cutoff lines appear only once `goals.ts` cites them with sources (§8.10). Tooltip: "Scores from different years aren't perfectly comparable; harder years score lower." Quick-logged exams appear as hollow points with their computed score.

#### 8.9.2 Frontier by problem number

For each contest, a 5-bucket strip (AMC: #1–5, 6–10, 11–15, 16–20, 21–25; AIME: 1–5, 6–10, 11–15) of first-attempt accuracy for the last 30 days and the previous 30 days: "#16–20: 38% → 52% (21 problems)". Counts always show; buckets with n < 5 say "not enough yet". A toggle restricts it to timed exams. Omits count as not correct and are shown separately ("4 left blank").

#### 8.9.3 Level in contest terms

The student's global level is shown as "About AMC 10 #12–15 level", computed by mapping θ_g through the position-equivalence table (§7.8) for the student's goal contest. Until the §8.2 replay check passes, only the 5-problem bucket containing the median is shown, with "rough"; afterwards the P10–P90 range maps to a position range. Band words remain for topics.

#### 8.9.4 Pacing

- **After every timed exam:** a pacing chart of cumulative minutes (y) against problem number (x) from `answered_at_ms`, with an even-pace reference line and, after 3 exams, the student's own median line. Below it: "You entered your first answer at #16 or later at 52:10", "Rows still blank at 70:00: #22–25", and the blank-vs-guess summary. Copy is explicit that splits show **when answers were entered**.
- **Progress "Pace":** median minutes per problem for #1–10 and #11–20 (from splits of exams where ≥ 80% of rows were entered in order, START), the trend across exams, and "accuracy on answers entered in the last 10 minutes" vs earlier.
- **Screen Wake Lock** is requested while a timed exam runs, where the browser supports it, so the phone answer sheet doesn't sleep beside the paper.

### 8.10 Cold start and goals

**Order of operations [R2-15].** No questions before the first problem. After the first graded item or exam, an inline card asks level and goal; the library question comes the first time the student picks *Read problems: from my copy*, with one-tap presets: *AMC 10, 2010–latest*; *AMC 12, 2010–latest*; *AIME, 2005–latest*; *All modern exams*; *I'll pick*.

**Ability prior from self-report** (θ₀ as the position where P = 0.5; START):

| Self-report | θ₀ | Prior SD (logit) |
|---|---|---|
| New to contests | AMC 8 #6–8 | 1.5 |
| AMC 8 ~15 | AMC 8 #15 | 1.0 |
| AMC 10 ~75 | AMC 10 #11 | 1.0 |
| AMC 10 ~90 | AMC 10 #14–15 | 1.0 |
| AMC 10/12 ~105+ | AMC 12 #17 | 1.0 |
| AIME qualifier / 5+ / 10+ | AIME #3 / #6 / #10 | 1.0 |
| Not sure | site median | 2.0 |

**Cold start from a real exam (preferred).** "Took a past AMC recently? Pick it and enter your answers, or just mark which ones you got right." Full answers go through the normal answer sheet (`exam_sheet`); the quick log records ✓ / ✕ / blank (`self_report`, s = 0.5).

**Warm-up (kept for students who have never taken an exam):** 8 items near P = 0.5 covering ≥ 4 topics, skippable, labelled "warm-up, not graded or shown to anyone"; on-screen on-ramp items where they fit, otherwise a one-booklet worksheet.

**Goals** have `goal_contest`, `goal_target`, `goal_date` and drive (a) the contest window (for example AIME via AMC 10 → AMC 10 #8–25 + AMC 12 #5–20), (b) topic weights from each topic's frequency in the target contest over 10 years (our tags), (c) a nudge toward one timed exam per week within 6 weeks of the goal date (START). `goals.ts` stores each window with a citation to historical cutoffs read by hand; until sourced, windows are presented as editable defaults, not facts. Qualification odds are not shown until our own outcome data exist [R1-22].

### 8.11 Overrides

| Control | Scope | Effect |
|---|---|---|
| Too hard / Too easy | this pick | No θ update; logged; remaining (or next worksheet's) stretch centres −0.10 / core centres +0.05 |
| Not this topic | session or 7 days | Topic excluded |
| Skip / Couldn't find it | this pick | §8.3 rules; two *Couldn't find it* on one booklet offer to remove it from the library |
| Preset | profile | Easier / Standard / Challenge |
| Explanations | profile | Full / Brief / Off |
| Adaptive off | profile, and on the Train start view as "Just give me random problems at my level" [R2-12] | Train becomes random at the chosen difficulty band (the baseline) |
| Retry before reveal | profile | On (default) / Off |
| Library, reserved booklets, reading source per exam | profile | Hard include/exclude |
| Reset my level | profile | Re-runs the prior, keeps history |

A template drawing more than 25% *Too hard* responses gets reviewed (START).

### 8.12 Error patterns, evaluation and product metrics

**Error patterns.** R1 shows miss and skip rates by topic (technique where tagged) and the self-reported categories. The AMC blank-vs-guess tip ("A blank earns 1.5; a random guess averages 1.2; guess only if you can rule out a choice") appears after ≥ 5 wrong answers on items with P < 0.3 in timed AMC sessions [report §6]. Slip vs knowledge gap is phrased only as a hypothesis. Distractor notes wait for Tier M.

**Offline replay** (`ml/eval/replay.py`) [R1-24]: attempts replayed in time order with time-sliced item parameters (each prediction uses the refit snapshot that existed then, or parameters from a disjoint user set). Models: global mean, per-problem rate, position prior, global Elo, Elo + topics, Elo + topics + hints, Best-LR. **Primary metric: log loss on clean first attempts.** Brier, a 10-bin calibration plot and AUC are reported separately for first attempts, re-attempts/retries and review items. Splits by user and by time.

**Online study (Phase 7, pre-registered).** B0 (random at the chosen contest and band) vs T (full system), randomized by user, stratified by starting level. Primary outcome: change on a held-out, position-matched 10-problem post-test after about 4 weeks. n ≈ 15.7/d² per arm (63 / 175 / 392 for d = 0.5 / 0.3 / 0.2), about doubled for attrition; ANCOVA on the pre-test; a within-subject topic-randomized secondary design; ITT with attrition by arm; realistic prior d ≈ 0.2–0.4 [report §6]. Ethics review before publishing results involving minors. R1 ships only the `arm` column.

**Product metrics (privacy-preserving, aggregate) [R2-21].**
- Signed-in 13+: weekly active users; 4-week return; exams and worksheets logged per active user per week; worksheet completion; computed offline from attempt rows.
- Anonymous 13+ with the beacon on: each batch carries `weeks_since_first_use` (integer weeks, capped at 52) and `sessions_this_week` (0–7, 7 = "7+"), with no identifier, enough for cohort return curves.
- Under-13 or unknown age: nothing.
- **Review threshold (R1.1, not a launch gate):** if 4-week return for signed-in users is below 20% (START), rerun the booklet-friction interviews (§15, Phase 2) before adding features.
- **North-star metric:** the share of weekly active 13+ users who log at least one exam or worksheet in the week.

---

## 9. UI/UX blueprint

### 9.1 Principles

1. **Work first.** The first screen of every page shows the next action or the content, never promotion [report §1].
2. **One tap to a real problem or a real exam** from the landing page [R2-15].
3. **One visual language for difficulty:** curve, badge, ramp and position equivalents mean the same thing everywhere.
4. **Structure carries information.** Rules, alignment and numbering instead of cards; no gradients, decorative badges or motion beyond 120 ms opacity fades [notes: ui_ux_references].
5. **Spend boldness in one place:** the difficulty curve.
6. **Spoiler safety by default.** Answers, solutions, solution links and (in sessions) difficulty stay hidden until the student acts.
7. **The answer sheet is a first-class surface.** It sits next to paper or a PDF, so it must be calm, large-target and one-handed.
8. **Say less, say it when it's true.** Chips only when they say something; counts always; claims only past their gates.
9. **Every state is designed:** loading, empty, error, local mode, offline, over-quota, storage at risk.

**Design aids.** **jamiemill/layers-skills** (user-confirmed "GetLayers"; free, MIT): run its conceptual-model, flow and surface-audit skills at the end of Phase 2 (alpha), Phase 3 and Phase 5, after confirming which of its skills exist in the installed version; record findings in `docs/design/audits/`. **Anthropic's frontend-design skill** is optional for the visual system ("spend your boldness in one place"). The `dataviz` skill validates chart palettes. None of these is a runtime dependency.

### 9.2 Information architecture

All routes are static files or static shells; nothing needs a per-request Worker to render [R1-33].

| Route | Page | Render |
|---|---|---|
| `/` | Landing (new visitor) / Today (returning) | static + island |
| `/exams` | Exam list by contest and year | static |
| `/exams/{contest}/{exam}` (e.g. `/exams/amc10/2022a`, `/exams/amc10/2021fa`) | Exam page: answer sheet, results, quick log, PDF split view; `#p14` focuses one problem | static + island |
| `/train` | Train start view | static shell + island |
| `/sessions/run#id={ulid}` | Session runner (on-screen, worksheet, review, warm-up) | static shell + island |
| `/sessions/new` | Build | static + island |
| `/s#{spec}` | Shared set → Build prefilled (fragment never reaches the server) | static shell + island |
| `/problems` | Bank (filters in the query string) | static shell + island |
| `/problems/difficulty` | Full curve with band links | static |
| `/p/{slug}` (e.g. `/p/o-0042`) | On-screen problem (Tier O; Tier M later) | static + island |
| `/topics/{topic}`, `/techniques/{technique}` | Definition, cue, curve, *Practice 10* / primer | static + island |
| `/progress`, `/review`, `/bookmarks`, `/settings` | Per-user pages | static shell + island |
| `/progress/sample` | Sample student (synthetic data) | static |
| `/r#{summary}` (R1.1) | Read-only shared progress summary | static shell + island |
| `/about/difficulty`, `/about/training`, `/about/rights`, `/about/sources`, `/privacy` | Plain-language explanations | static |

There are no per-problem pages for Tier B; a Tier B problem's permalink is its exam-page anchor. **Global chrome:** desktop 56 px top bar (wordmark, Train, Exams, Problems, Review, Progress, ⌘K, account/local-mode menu). Phone: 48 px top bar plus a 56 px bottom tab bar (Train, Exams, Review, Progress), replaced by the action bar on problem and answer-sheet pages. Breakpoints: phone < 640, tablet 640–1023, desktop ≥ 1024, wide ≥ 1440 px.

### 9.3 Core components

| Component | Purpose | Accessibility notes |
|---|---|---|
| `DifficultyBadge`, `ConfidenceTag`, `PositionEquiv` | D + 5-segment glyph + label ("Early rating · 23 tries") + "about AMC 10 #14" | Text carries meaning; glyph `aria-hidden` |
| `DifficultyCurve`, `DifficultyCurveMini` | §7.11 | Bars are buttons with counts; table alternative |
| `FacetRail`, `RangeFacet`, `TagFacet`, `ChipBar`, `ResultCount` | Bank and Build filters | Fieldsets with legends; number inputs beside sliders; count in a polite live region |
| `ProblemRow` | ID · topic words · technique words · "has figure" · badge + position equivalent · status · surface ("Shown here" / "From your copy") | Whole row is a link; no icon-only meaning |
| `ProblemSurface` host | Renders `rendered` (statement), `pdf_crop` (canvas), `paper` (ID line) or `external_page` (exam link) | See §10.3 |
| `ProblemStatement`, `DiagramPlate`, `DiagramZoom` | Pre-rendered HTML; diagrams on a light plate; full-screen zoom | KaTeX MathML; alt + long description; focus returns on close |
| `AnswerSheet` | 25 A–E rows (AMC) or 15 integer fields (AIME), timer, splits, one submit | Each row a radio group "Problem 14"; blank allowed and announced |
| `BookletRow` | Compact worksheet row "2019 10B · #17 [A][B][C][D][E] ⋯" | ⋯ menu holds *Start*, *Couldn't find it*, *I saw the answer first*, *Too hard* |
| `ResultPanel` | Result, *Try again* / *Show answer*, technique hint, solution links, "What happened?", note | Result announced in a live region |
| `PacingChart`, `ScoreChart`, `FrontierStrip` | §8.9 | Each has a data table alternative |
| `WhyChip`, `SessionWhyLine`, `ExplainPanel`, `OverrideMenu` | §8.8, §8.11 | Chip and line are disclosure buttons |
| `SessionHeader`, `Timer` | "4 / 12", timer | Hideable/pausable except in exams; announced at 5 and 1 minutes |
| `StorageStatus`, `InstallPrompt`, `BackupNudge` | §10.7 | Plain text, dismissible |
| `CommandPalette` | Jump to "AMC 12A 2021 #17" | Focus-trapped dialog; shortcuts can be turned off |
| `TopicTable`, `CoverageSummary`, `CoverageHeatmap`, `ReviewQueue` | Progress and Review | Heatmap is a grid with headers and text in cells |
| `AttributionLine`, `ExternalLink` | §5.7, §5.3 | External links say "opens another site" in their accessible name |

### 9.4 Page specifications (desktop and 375 px)

All 375 px specs assume a 343 px content width (16 px gutters).

#### 9.4.1 Landing and Today (`/`)

**New visitor, desktop.** 7/12 column: H1 (placeholder "Your AMC practice, organized"), one sentence ("Take any past AMC or AIME from paper, a PDF or another site. We grade it, time it, and tell you what to do next."), two primary buttons *Start with a past exam* (→ `/exams`) and *Try a problem now* (→ an on-ramp original, or a primer if a level is known), and three plain sentences on scores and pacing, review, and privacy. 5/12 column: the static curve with contest small multiples and the line "Ratings for recent exams are early estimates…". Below: sample-student link and "How it works with your own copy". **375 px:** H1, the sentence and both buttons above the fold at 375 × 812; the curve follows as stacked small multiples.

**Today (returning), an ordered list, not cards:** (1) Continue session (n left); (2) Due for review (n); (3) Latest exam score with a one-line frontier change ("#16–20: 38% → 52%"); (4) Weakest topic with *Practice 10* only when T2 passes, else the one early sign with *Practice 5 more to check*, else "Take one past exam to unlock your score chart and frontier"; (5) New Train set (preset and reading source shown); (6) Take an exam; (7) Storage notice when relevant ("Add to Home Screen…", "Download a backup"). **Phone:** the same list, one row per item, 56 px rows. **States:** over-quota ("Saving is paused until 00:00 UTC; practice still works and will sync later"); offline ("Answers are saved and will be graded when you're back online").

#### 9.4.2 Exams list (`/exams`)

**Desktop:** four columns (AMC 8, AMC 10, AMC 12, AIME), each a list of years with variants as compact links ("2024 · A · B"), a status dot per exam (not started / in progress / scored with the score), and *Log a past attempt* per exam. Filter: "Only exams in my library". **375 px:** a segmented control for the contest, then a list of year rows (52 px) with variant buttons and status text.

#### 9.4.3 Exam page and answer sheet (`/exams/{contest}/{exam}`)

**Header:** "2022 AMC 10A · 25 problems · 75 minutes · © MAA", plus the reading-source control: *Read problems: Paper · My PDF · A web page*. With *A web page*, two labelled links (AoPS Wiki exam page; LIVE exam page, per D17/D19) with the "opens another site" note. **Problem list:** number, topics, status; difficulty hidden until answered (D10). **Modes:** *Take as exam* (timed, official scoring), *Practice untimed*, *Log a past attempt* (full answers or quick ✓/✕/blank).

**Answer sheet, desktop.** One column of rows `14 (A)(B)(C)(D)(E) [–]` at 40 px row height; timer and "answered 18/25" in a sticky header; *Submit sheet* with a confirm that names the blank count. **With *My PDF* at ≥ 1024 px:** split view, PDF pages on the left (continuous scroll, the current problem's crop outlined), answer sheet on the right (360 px); clicking a row scrolls the PDF to that problem. At 640–1023 px the PDF sits above a docked answer bar.

**Answer sheet, 375 px [R2-17].** Each row: a 32 px number label + 5 choice tiles at 44 × 44 + a 44 px "–" blank tile, 4 px gaps (≈ 320 px of 343). Rows are 52 px high, so 25 rows ≈ 1,300 px, about 2.5 screens. A 48 px sticky header holds the timer, the count and *Submit*; *Jump to first blank* sits in the header overflow. The row last changed has a 2 px `--accent` left rule so a student glancing up from paper sees where they are. **AIME rows:** a 3-digit field with `inputmode="numeric"`, `pattern="[0-9]*"`, `enterkeyhint="next"`; Enter/Next moves to the next row. **We do not auto-advance focus after three digits** (modified from [R2-17]): answers like "7" don't fill three digits, and unexpected focus moves confuse screen-reader and keyboard users. The draft autosaves to IndexedDB on every change; Screen Wake Lock is requested while the timer runs.

**Results view (both widths).** Score (AMC 6 / 1.5 / 0; AMC 8 and AIME 1 / 0) and "Answered 22, correct 16, blank 3". Rows show ✓ / ✕ / – with **answers hidden**. Buttons: *Rework my misses* (reopens only ✕ rows; one batched grade; "Reworked: 3 of 5 fixed"), *Reveal all answers* (confirm). Once a row is resolved it shows its answer, difficulty with position equivalent, and "See solutions: AoPS Wiki · LIVE". Below: the pacing chart (timed exams), the blank-vs-guess summary, *Add misses to review* (on by default). **375 px:** results are the same 52 px rows with ✓/✕ text, and the pacing chart is 343 × 200 px with its table behind a disclosure.

**`#p14` focus:** opens a single-problem card for answering or review outside an exam. **Lateral navigation:** "Problem 14 in other years", previous/next exam.

#### 9.4.4 Worksheet runner (`/sessions/run#id=…`, booklet source)

**Top:** "Today's set · 12 problems · from 2 booklets" and the session why-line. **Body:** rows grouped under booklet headers ("**2019 AMC 10B** · Open in my PDF"), each row a `BookletRow`: "#17 [A][B][C][D][E] ⋯", plus a chip only if it says something. Review items are grouped last ("Review · 2 problems from older booklets"). *Print list* prints the booklet-ordered list. Answers can be entered in any order and graded per row or all at once (one batched request). **After grading** a row expands into the `ResultPanel` loop (§8.6). **With a PDF loaded:** the booklet header's *Open in my PDF* shows that problem's crop above its answer tiles (desktop: inline at column width; 375 px: native-width crop inside a horizontal-pan region with pinch-zoom and a "Rotate for a larger view" hint). **375 px default:** paper in front, phone as the answer list; rows 52 px.

#### 9.4.5 On-screen problem page (`/p/{slug}` and on-screen sessions)

A single 68ch column: breadcrumb, H1, `AttributionLine`, `ProblemStatement` with diagrams on plates, choices or AIME input, `ActionBar`, `ResultPanel`, then tags, difficulty and the curve sparkline (before the attempt in Bank, after it in sessions), then lateral navigation. **Desktop:** shortcuts A–E, Enter, H, S, N/P, F, B, ⌘K (all can be turned off); an optional local scratch pane toggled with `\`. **375 px:** full-width statement; a sticky bottom bar of five 44 × 44 px tiles, replaced by *Submit* once one is chosen; overflow menu for hint and skip; wide display math scrolls inside its own block with a fade cue. **Reveal gate:** answer and solution hidden until resolved; *Show answer without trying* sits behind a confirm ("This counts as viewed and goes to your review list"). **States:** not attempted, correct, wrong (retry available), resolved, re-attempt ("Seen before"), grading pending offline, under review.

#### 9.4.6 Train (`/train`)

**Start view:** preset (with its one-line description), length (8 / 12 / 20), *Read problems: here / from my copy* (default "from my copy" unless on-screen items cover ≥ 3× the session length, START), worksheet shape (*Mixed from up to 2 exams* / *One exam* / *One stretch of an exam*), focus (Mixed or one topic/technique → blocked drill), the goal line, *Start*, and a secondary link "Just give me random problems at my level". **End view:** correct count, "Added to review: 3", frontier change if any, *Another set*, *Review misses now*. **375 px:** each control is a full-width segmented row; *Start* is sticky. **States:** adaptive off ("Random practice at your chosen difficulty"); pool exhausted ("You've seen everything in this window recently; widen contests or allow repeats"); empty library ("Which exams can you get?").

#### 9.4.7 Bank (`/problems`)

**Desktop:** sticky 280 px `FacetRail`: Contest; Year range; Problem # range; Topic (expands to techniques where tagged; Any/All); Difficulty (`RangeFacet` with mini curve, accepting D or "AMC 10 #11–15 level"); **Rating quality** (any / solid only); Has figure; **Shown here / From your copy**; My status (unseen, attempted, solved, solved with help, missed, revealed, bookmarked). Main area: `ResultCount`, `ChipBar`, sort (contest order, difficulty ↑/↓), *Build a set from these*. Rows: `ProblemRow` × 50 per page. A Tier B row opens the exam page at that problem; at ≥ 1440 px an on-screen row opens a preview pane with Back/Next. **375 px:** "Filters (3)" opens a full-screen sheet with a sticky "Show 1,284 problems"; chips scroll horizontally; two-line rows (line 1: ID and status; line 2: topic words, "figure", label + position equivalent); nothing scrolls sideways. **URL:** `/problems?c=amc10,amc12&y=2012-2024&n=16-25&t=cp.count&tm=any&d=3-5&q=solid&dg=1&w=all&st=unseen&sort=d_asc&page=2`. **Search:** ID parser ("12a 2021 17" → jump) plus tag-name matching; MiniSearch over on-screen statements only. **States:** skeleton rows; zero results suggests the single filter whose removal recovers the most ("Remove *Difficulty 3–5* (412 would match)"); index load failure offers a retry plus the exam list.

#### 9.4.8 Build (`/sessions/new`)

The bank's `FacetRail` plus a settings column: size (5 / 10 / 15 / 25 / custom), order (contest order, random, increasing difficulty), timer (off / per problem / total), scoring (none / AMC / AIME), exclude problems solved in the last N days, include due reviews, "Keep to at most 2 exams" (default on for booklet sets). Footer: "47 match · 15 will be drawn", *Start*, *Copy link*, *Save preset*. **Shared spec:** base64url of compact JSON `{v:1,f:{…},n:15,o:'rand',t:{mode:'total',s:2700},sc:'amc',mb:2,seed}` in the fragment (`/s#…`); with the seed, a shared link reproduces the same draw. **375 px:** three always-visible sections (What, How many, Timing) and a sticky *Start*. **State:** "Only 9 match; start with 9?".

#### 9.4.9 Progress (`/progress`)

Order (actions first [report §7], then the views students track [R2-08]): (1) **Do next:** due reviews, weakest topic or early sign, goal line; (2) **Exam scores** chart per contest; (3) **Frontier** strips; (4) **Your level in contest terms** on the curve; (5) **Topics:** topic, band word, "k of n in 60 days", expected where gated, last practiced, action; techniques beneath where tagged; (6) **Pace** (§8.9.4); (7) **Coverage:** a one-line-per-exam summary ("2021 AMC 10A · 19/25 tried · 14 ✓") opening that exam's heatmap row, then the year × problem heatmap (✓ ✕ ◐ ○) with a *Show difficulty* toggle; (8) **Accuracy by difficulty band** inside a disclosure; (9) totals, small, last. **375 px:** the same order; charts at 343 px with table disclosures; the heatmap one contest at a time in a labelled horizontal scroll region with sticky row labels and ≥ 24 px cells. **Empty state:** sample-student link plus "Take one past exam to unlock your score chart and frontier."

#### 9.4.10 Review (`/review`)

Tabs: *Due now* (grouped by booklet, then days overdue), *Recently missed*, *All missed* (filter by topic, technique, self-reported category). Rows: ID, when missed, what happened, box (1–4), next due. *Start review session* (booklet items become a worksheet grouped by booklet, on-screen items run inline), *Retry this one*, *Remove from review* (confirmed, logged). The student's note appears after the re-attempt. **375 px:** a list with a sticky *Start review (n)*.

#### 9.4.11 Bookmarks and Settings

**Bookmarks:** rows with a private note (≤ 500 characters), the bank's filters, *Build a set from bookmarks*. **Settings:** (1) **Account:** provider, masked email, sign out everywhere; local mode shows *Create an account to sync* (13+ only). (2) **Training:** preset, explanations, adaptive on/off, retry before reveal, show difficulty before solving, goal, self-reported level, reset level. (3) **My exams:** library presets and ticks, reserved booklets, default reading source, loaded PDFs ("Stored only on this device", size, remove). (4) **Interface:** theme, shortcuts, math size 100/110/125%, reduced motion. (5) **Local data:** storage status ("Protected: installed app" / "At risk: Safari may erase it after 7 days of browsing without a visit"), *Download a backup*, *Import*, *Move to Home Screen app*, *Convert to account*. (6) **Privacy and data:** *Download my data*, *Delete my account and data* (typed confirmation), anonymous-statistics toggle, policy links. **375 px:** one section per screen with a back arrow.

#### 9.4.12 About and sample pages

`/about/difficulty` (scale definition, labels, position equivalents, coverage), `/about/training` (every rule in §8, including gates), `/about/rights` (tiers, attribution, credits to datasets used as seeds), `/about/sources` (where students get copies; reading-source options; the link policy), `/privacy`. `/progress/sample` renders synthetic data through the real components.

### 9.5 Copy glossary (visible labels)

| Internal | Visible |
|---|---|
| `prior_only` / `provisional` / `calibrated` | Rough guess / Early rating · n tries / Solid rating · n tries |
| Confidence facet | Rating quality: any / solid only |
| Tier O/M vs Tier B | Shown here / From your copy |
| Session source | Read problems: here / from my copy |
| Core / stretch / review | (nothing) / Stretch / Review |
| `exam_sheet` quick log | Log a past attempt |
| `revealed` | "You looked first" in history |

"Counting lucky guesses" stays: it's honest, and students understand it [R2-14].

### 9.6 Typography

| Role | Face | Size / line-height (desktop · phone) |
|---|---|---|
| UI | IBM Plex Sans (OFL), self-hosted woff2 | 15/22 · 15/22; labels 13/18; tabular numerals for counts, timers, ratings |
| Statement | Source Serif 4 (OFL) | 19/30 · 18/28; measure ≤ 68ch (confirmed by the M1 bake-off) |
| Math | KaTeX fonts | `.katex { font-size: 1.1em }` (default 1.21em [report §7]); user setting 100/110/125% |
| Headings | Plex Sans 600 | H1 29/36, H2 23/30, H3 19/26 · H1 23/30 |
| Mono | Plex Mono | 14/20 |

Type scale: 13 · 15 · 17 · 19 · 23 · 29 · 37 px. Body and statement line-height ≥ 1.5.

### 9.7 Colour tokens

Ratios use the WCAG formula against `--paper`, re-verified in CI (AT-M1-09).

| Token | Light | Ratio | Dark | Ratio | Use |
|---|---|---|---|---|---|
| `--paper` | `#FBFAF7` | — | `#15161A` | — | Background |
| `--paper-2` | `#F1EFE9` | — | `#1D1F24` | — | Rails, selected row |
| `--plate` | `#FBFAF7` | — | `#FBFAF7` | — | Diagram plate (both themes) |
| `--ink` | `#1B1D22` | 16.2 | `#ECEAE4` | 15.0 | Body |
| `--ink-2` | `#4A4F59` | 7.9 | `#B9BCC4` | 9.5 | Secondary |
| `--ink-3` | `#626875` | 5.4 | `#9499A3` | 6.3 | Tertiary (minimum for text) |
| `--rule` | `#8A8F99` | 3.1 | `#6E737D` | 3.8 | Inputs, chart outlines, plate border |
| `--rule-soft` | `#DAD7CF` | decorative | `#2A2C32` | decorative | Dividers |
| `--accent` | `#2D46B9` | 7.5 | `#8FA2F5` | 7.5 | Links, focus, primary button, current-row rule |
| `--accent-wash` | `#E8ECFA` | background | `#232A4A` | background | Selected facet |
| `--correct` | `#0B6BA8` | 5.5 | `#56B4E9` | 7.8 | Always with ✓ and "Correct" |
| `--wrong` | `#B3530A` | 4.8 | `#F0A35E` | 8.7 | Always with ✕ and "Incorrect" / "Not quite" |

No red/green pairing anywhere. **Difficulty ramp (cividis, 8 steps of 1.25 D):** `#FEE838`, `#DEC958`, `#BCAE6C`, `#9B9476` (ink labels); `#61656F`, `#434E6C`, `#1A386F`, `#00224E` (white labels). Light mode runs light → dark with difficulty; dark mode reverses. Fills d0–d3 fall below 3:1 on light paper, so every bar and cell has a 1 px `--rule` outline. Chart series (score lines, frontier periods) use `--ink-2` for the earlier period and `--accent` for the current one, plus direct labels.

### 9.8 Spacing, shape, motion

Spacing 4/8/12/16/24/32/48/64/96 px. Gutters 16 / 24 / 32 px. Radius 2 px on inputs, 6 px on choice tiles, 0 on lists and panels. No shadows; overlays use a 1 px `--rule` border and a 40% scrim. Focus: 2 px `--accent` outline with 2 px offset, never removed. Motion: 120 ms opacity only, none under `prefers-reduced-motion`. Icons: Lucide (ISC), 20 px, always with text in navigation.

### 9.9 Accessibility requirements (acceptance level)

Target **WCAG 2.2 AA** for everything we render. **Scope:** for Tier B the statement and figure are in the student's copy, so our guarantee covers the answer sheet, worksheet, results, charts and navigation, not the problem itself; the PDF viewer offers the file's own text layer and zoom but cannot promise accessible math [R1-10].

1. Math is KaTeX `htmlAndMathml`, never images. A manual screen-reader pass each release: NVDA + Firefox, VoiceOver + Safari iOS, TalkBack + Chrome.
2. Diagrams: alt text and long descriptions under §6.4; an empty alt blocks publication (C14).
3. Choices: native radio groups; answer-sheet rows are labelled groups with a blank option.
4. Results and grading outcomes are announced through a polite live region.
5. Focus Not Obscured (2.4.11): scroll padding equals the sticky bars; the timer never overlays content.
6. Targets ≥ 24 × 24 px everywhere, 44 × 44 px for primary phone targets (2.5.8).
7. Every slider has number inputs (2.5.7).
8. Chart marks, outlines and focus ≥ 3:1 (1.4.11); every chart has a table alternative.
9. Character-key shortcuts can be turned off and are inactive in text inputs (2.1.4).
10. Timing (2.2.1): practice timers can be hidden, paused or extended; exam mode is opt-in; an untimed option is always offered.
11. Reflow (1.4.10): no two-dimensional scrolling at 320 px except labelled regions (wide math, heatmap, PDF crop pan).
12. No automatic focus moves on input (AIME fields included).
13. Reduced motion honoured.
14. External links state "opens another site" in their accessible name.
15. axe-core in Playwright on every template, zero violations allowed.

---

## 10. Technical architecture

### 10.1 Stack

| Layer | Choice | Why | Fallback |
|---|---|---|---|
| Site | **Astro** static output + on-demand endpoints via `@astrojs/cloudflare`, exact versions pinned (latest seen: astro 7.4.12, adapter 14.4.8 [V-9]) | Mostly static content plus a small app; MIT [report §8] | SvelteKit |
| Islands | **Preact** + `@preact/signals` | Small runtime | Svelte |
| Styling | Plain CSS custom properties (`tokens.css`) + scoped styles | Explicit design system | — |
| Hosting | **Cloudflare Workers Free** (static assets + one Worker) | Static requests free and unlimited; Error 1027 per day rather than a 30-day pause [report §8] | **Workers Paid $5/month** first (D18) |
| User DB | **D1** with **Drizzle**; drizzle-kit owns all migrations, including auth tables | One migration system; FKs enforced by default [V-11] | — |
| Diagrams | Static assets `/d/{sha256}.svg` | Tens to hundreds of files [R1-38] | R2 beyond ~2k files or with Tier M |
| Auth | **Better Auth**, Google + GitHub OAuth only | Maintained; D1 via the built-in Kysely adapter [V-5] | Workers Paid if the CPU spike fails |
| PDF viewer | **pdfjs-dist 6.5.x** (Apache-2.0), lazily loaded on viewer use only; ≈ 136 KB + 379 KB gzipped (main + worker) [W-5] | Mature, local rendering, text layer with positions [W-6] | Page-image only mode |
| Search | ID parser + tag matching; **MiniSearch 7.2.0** over on-screen statements (and, in R1.1, the student's own PDF text, locally) | Tiny index | — |
| Local storage | IndexedDB (state, logs) + Origin Private File System (PDF bytes) | Survives sessions; installable app exempt from Safari's 7-day cap [W-1] | IndexedDB Blob store |
| ML | Python 3.12 with **uv**; NumPyro, scikit-learn, pandas; local only | Free; JSON artifacts | PyMC |
| Testing | Vitest, Playwright + axe-core, Lighthouse CI | — | — |
| Tooling | pnpm workspaces, TypeScript strict, Biome | — | ESLint + Prettier |

### 10.2 Repositories

- **`amc-problem-trainer` (code)**, public-capable, Apache-2.0 (D5). Holds no MAA text; Tier O fixtures only.
- **`trainer-content` (private):** original-problem YAML, answer-key entries with booklet hashes, MAA statistics extracts, link slugs with verification records, rights documents, review logs. Mounted at `content/` as a submodule [notes: architecture_and_costs].
- **Attempt exports never enter a repository.** They live in `~/trainer-data/`, encrypted at rest.

### 10.3 The `ProblemSurface` abstraction [R2-23]

Every runner (on-screen session, worksheet, exam sheet, review, warm-up) is "a list of items × a surface per item × an answer control". Adding Tier M flips items from `paper`/`pdf_crop` to `rendered` with no new runner.

```ts
// packages/core/src/surface.ts
export type SurfaceKind = 'rendered' | 'pdf_crop' | 'paper' | 'external_page';
export type TimingMode = 'visible_active' | 'wall_clock' | 'exam_total' | 'none';
export type AttemptSource = 'on_screen' | 'pdf_viewer' | 'exam_sheet' | 'worksheet'
                          | 'web_pointer' | 'self_report';            // 'beacon' is a batch-level source

export interface ProblemSurface {
  kind: SurfaceKind;
  canTime: TimingMode;          // rendered/pdf_crop → visible_active; paper → wall_clock|exam_total|none
  canHint: 'ladder' | 'technique' | 'none';
  canRevealSolution: 'inline' | 'links' | 'none';   // Tier O inline; Tier B links after resolution
  source: AttemptSource;        // what an attempt on this surface logs
  ref: { slug?: string; pdfSha256?: string; crop?: CropSegment[]; examUrl?: string };
}
export interface CropSegment { page: number; x0: number; y0: number; x1: number; y1: number } // PDF points

export function surfaceFor(item: ItemMeta, ctx: { readingSource: 'paper'|'pdf'|'web';
  pdf?: LoadedPdf; inSheet: boolean }): ProblemSurface;
```

`surfaceFor` is pure and unit-tested over every tier × reading source × context combination (AT-M1-16).

### 10.4 Rendering, caching, data flow and the bank index

| Content | Strategy |
|---|---|
| Landing, exam list, exam pages, topic/technique pages, `/about/*`, `/problems/difficulty`, `/progress/sample` | Static HTML |
| `/p/{slug}` | Static HTML with statement, choices, figures, tags, badge. **No answer, no solution.** One island for answering |
| Bank, Build, Train, runner, Progress, Review, Bookmarks, Settings | Static shell + island; data from the static index, IndexedDB, or the API when signed in |
| `/api/*` | Worker; headers set in code (`_headers` doesn't apply to Worker responses [V-8]) |

Expected static file count is under 1,200 (about 210 exam pages, about 100 on-screen problems, topic, technique and about pages, index files, fonts, diagrams, two pdf.js files), far below 20,000. Caching: hashed assets `public, max-age=31536000, immutable`; HTML `public, max-age=300, stale-while-revalidate=86400`; `/d/*` immutable.

```
BUILD (CI or maintainer)
content/ ─► tools/import (normalize, checks) ─► build/content.sqlite
ml/artifacts/item_params_vN.json ─┐
astro build ─► dist/ (HTML, idx/v{hash}/{amc8,amc10,amc12,aime,orig}.json, d/*.svg, equivalents.json)
           └► worker bundle: answer keys + item table + Tier O hints/solutions + packages/core
RUNTIME
Browser ─static─► CDN (free, unlimited)
Browser ─POST /api/grade (batch, reveal flag)─► Worker (keys in bundle; 0 D1 reads/writes)
Browser ─POST /api/beacon─► Worker ─1 row─► D1          (anonymous, 13+ only, §10.8)
Browser ─/api/train/*, /api/attempt, /api/note─► Worker ─user_state (+ log rows)─► D1   (signed in)
Local mode: packages/core in the browser; state in IndexedDB; PDFs in OPFS
```

- **Bank index:** one JSON file per contest family of tuples `[problem_idx, year, variant, number, topicMask, techMask, d×20, state, flags]`, loaded into typed arrays; a binary format only if the M1 benchmark misses 60 KB / 16 ms [R1-43].
- **`problem_idx` is stable and append-only:** a build check fails if an existing index changes, because per-user blobs are keyed by it [R1-32].
- **Client filtering:** one pass over typed arrays computes results and facet counts (target < 16 ms p95 for 7k rows on a mid-range Android device).
- **Server selection:** the Worker bundles the same item table plus parameters, so `/api/train/*` never queries problems in D1.

**Performance budget** (Lighthouse CI, mid-range mobile; START): LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms; JS ≤ 35 KB gzipped on `/p/*` and exam pages **excluding** the lazily loaded viewer; bank index ≤ 60 KB gzipped per contest file; viewer first crop visible ≤ 3 s after file selection on a mid-range laptop (START).

### 10.5 Grading, attempts and serve tokens

- **Keys** live in the Worker bundle, regenerated per release; a corrected key needs a redeploy (within R-D1's 48 h). Source maps and CI artifacts containing `keys.generated.ts` are never published [R1-30]. Keys aren't truly secret (AoPS hosts keys), so the goal is integrity of signed-in statistics and of the retry experience, not secrecy.
- **`POST /api/grade`** (anonymous, stateless): `{exam_id?, reveal: boolean, items:[{problem_id, response | null}]}`, up to 30 items → `{results:[{problem_id, correct: boolean|null, answer?}], score?}`. With `reveal:false`, `answer` is omitted. With `reveal:true`, `answer` is included (a `null` response with `reveal:true` is *Show answer*). `score` is returned when `exam_id` is set and the items cover the whole exam. One call grades a whole sheet or worksheet [R1-37].
- **`POST /api/attempt`** (signed in): `{items:[{serve_token?, problem_id, response, outcome, source, timing_mode, time_ms, answered_at_ms?, is_first, hints_used, technique_hint, solution_viewed_before, saw_answer_first, self_error?, tech_vote?, client_ts, attempt_key}], abandoned_tokens:[…], reveal: boolean}`. In one D1 batch: inserts attempt rows (including `abandoned` rows for unused tokens) and rewrites `user_state` once [R1-12]. Returns results (answers only if `reveal`), review updates and band-word changes.
- **`POST /api/note`** (signed in): `{problem_id, note}` upserts one `miss_note` row (≤ 140 chars; empty deletes).
- **`POST /api/solution`** `{problem_id, level, reveal?}`: Tier O hint or solution HTML; revealing before an attempt is an explicit POST and recorded. No side effects on GET [R1-36]. The reveal gate is a UX safeguard, not a security boundary.
- **`POST /api/train/next`** (on-screen) and **`POST /api/worksheet/plan`** (booklet; returns the whole plan with one token per item). Tokens: `HMAC-SHA256(key[kid], kid|user_id|session_id|problem_id|slot|template|pred_p|sel_p|served_at|exp)`, `exp` = 24 h (START), two keys active during the 6-monthly rotation. `n_served` is written only at session end.
- **Outbound links** are built client-side from the per-exam slugs in the static exam data; the Worker never touches AoPS or LIVE.

### 10.6 Local PDF viewer [R2-04]

#### 10.6.1 Loading and security

pdf.js is imported dynamically (`import('pdfjs-dist')`) only when the student chooses *My PDF*. `GlobalWorkerOptions.workerSrc` points to our own hashed copy of the worker (same origin). Options: `isEvalSupported: false` (a 2024 pdf.js advisory allowed script execution through font handling when eval was enabled; current versions are patched, and this setting is the documented mitigation), `enableXfa: false`, no annotation scripting, no external resource loading. The CSP for pages hosting the viewer adds `worker-src 'self'`; if the spike shows pdf.js needs WebAssembly decoders (image formats such as JPX), those pages alone add `'wasm-unsafe-eval'` to `script-src` (verify in the spike; unverified [Appendix C]).

#### 10.6.2 Identifying the file

The student picks a file and confirms which exam it is. We suggest the exam from the first page's text layer (regexes for "{year} AMC 8|10|12 [A|B]" and "AIME [I|II]", plus "Fall" for 2021) and verify by detecting the expected count (25 or 15). The file's sha256 (SubtleCrypto) keys everything; a second file for the same exam replaces the first after a confirm.

#### 10.6.3 On-device problem-boundary detection (`packages/viewer/src/detect.ts`)

1. For each page, `getTextContent()` gives items with `str`, `transform` (x = `transform[4]`, y = `transform[5]`, font size ≈ `transform[0]`), `width`, `height`, `hasEOL` [W-6]. Coordinates are PDF points with the origin at the bottom left.
2. Group items into lines by y (tolerance 2 pt), sorted top to bottom. Drop header/footer lines: those in the top or bottom 6% of the page whose text repeats on ≥ 50% of pages (page numbers, titles).
3. Find column structure: cluster line-start x values (1-D, gap > 40 pt). One cluster = single column; two clusters = two columns read left then right.
4. Candidates: line-start tokens matching `^\s*(\d{1,2})\s*[.)]?(\s|$)` whose x lies within 12 pt of the column's left edge (START).
5. Choose the longest chain 1, 2, …, N in reading order (page, column, y descending). **Accept** if all N numbers appear exactly once in order; otherwise **partial** (keep the found ones; fall back for the rest).
6. Problem n's crop = from 6 pt above number n's line to 6 pt above number n+1's line; if n+1 starts on a later page, the crop is a list of segments (rest of this page's column, then the next page down to n+1). Horizontally: the column's text extent ± 8 pt. Diagrams sit inside these bands, so they are included at original fidelity.
7. **Sanity checks (AMC):** each crop should contain "(A)" through "(E)" tokens (fuzzy, in order); a miss yields a warn badge "Check this crop" with one-tap adjust.
8. **Solution markers:** if any crop contains lines starting with "Solution", "Answer:" or a boxed-answer pattern, the viewer warns "This file seems to include solutions. Attempts from it won't count toward problem ratings." and marks the file `has_solution_markers`, so its attempts are not clean (§8.3).
9. **Fallback for scanned or failed files:** page navigation plus a one-time "Drag a box around problem 14" step per missing problem, stored locally. No OCR in R1.

Detection results are versioned (`detector_version`) and stored locally; nothing about any edition leaves the device.

#### 10.6.4 Rendering, storage and phone behaviour

- Crops render to `<canvas>` at `devicePixelRatio` scale through a viewport transform with offset; the visible text layer is rendered too, so selection and browser zoom work.
- File bytes go to OPFS (`navigator.storage.getDirectory()`), falling back to an IndexedDB Blob; metadata in IndexedDB `pdf_files` `{sha256, exam_id, n_pages, detector_version, status, crops[], has_solution_markers, added_at}`. Settings shows "Stored only on this device" with size and *Remove*.
- **Phone limits, stated honestly:** a letter page's 6.5 in text block scaled to 343 px puts 11 pt type near 8 px. On phones the crop renders at native column width inside a horizontal-pan region with pinch-zoom and a "Rotate for a larger view" hint; the designed phone flow stays paper + phone answer sheet. The viewer's main win is laptop and tablet.
- Timing on a `pdf_crop` surface is `visible_active` from the moment the crop is shown.

#### 10.6.5 Spike (Phase 1, one week) and pass criteria

Five booklet PDFs across eras (for example AMC 10/12 from about 2003, 2010, 2016 and 2022, plus one AIME) and one scanned file. **Pass:** ≥ 4 of the 5 text PDFs fully detected with correct boundaries on visual check; the scanned file works through manual boxes; first crop ≤ 3 s on a mid-range laptop and ≤ 8 s on a mid-range phone; peak memory < 300 MB on the phone; 0 CSP violations beyond a documented `'wasm-unsafe-eval'`; the lazy chunk never loads on pages where the viewer isn't used. **Fail:** the viewer moves to R1.1 with nothing else lost.

### 10.7 Local mode, persistence and the iOS storage problem [R2-16]

**Local mode is everyone's default.** `packages/core` runs in the browser; IndexedDB (schema versioned, mirroring §12.2) holds θ, sparse problem records, review records, attempts (last 5,000), drafts (answer sheets), notes, bookmarks, settings, library and PDF metadata, plus an outbox of queued grades, attempts and beacons. Grading goes through `/api/grade`.

**Verified behaviour [W-1, W-2, W-3].** With cross-site tracking prevention on (Safari's default), WebKit deletes all script-writable storage (IndexedDB, localStorage, service-worker registrations and caches, JS cookies) for a site after **7 days of Safari use without user interaction** (a click, tap or key press; scrolling doesn't count). The first-party domain of a **Home Screen web app is exempt**, and its data is kept **separately from Safari's**. `navigator.storage.persist()` is granted on heuristics such as running as a Home Screen app; MDN documents that persistence protects against storage-pressure eviction but does not say it exempts a Safari tab from the 7-day rule, so we treat it as no protection there.

**Design:**
1. **Web app manifest** (`name`, `short_name`, `start_url: "/?app=1"`, `display: "standalone"`, icons, theme colours) and a minimal service worker (§10.11).
2. **Install prompt.** On iOS/iPadOS Safari not in standalone mode, after the second session or the first saved exam (START), a dismissible card: "Add to your Home Screen so Safari doesn't erase your progress after a week away", with the Share → Add to Home Screen steps. On Chromium, a deferred `beforeinstallprompt` drives an *Install* button. Dismissed cards return after 30 days at most once (START).
3. **Move my progress.** Because the installed app doesn't see Safari's data, the card has a two-step move: in Safari, *Copy transfer code* (θ, problem and review blobs, library, settings, notes and the last 200 attempts, compressed with `CompressionStream('deflate')`, base64url, typically < 32 KB) or *Download a backup*; in the app, *Paste transfer code* or *Import backup*. The code never touches our server.
4. **`navigator.storage.persist()`** is called after the first saved attempt (on a user gesture) and again on first launch in standalone mode; Settings → Local data shows the result and the at-risk state.
5. **Backups.** After 50 attempts and monthly after that: "Download a backup (1 tap)" → `trainer-backup-YYYY-MM-DD.json` (zod-validated `{format:'trainer-backup', v:2, exported_at, state, attempts, notes, bookmarks, settings, library}`; PDFs excluded).
6. **Sync for 13+** is the durable answer and is no longer first on the cut line (§14.3).
7. **Device testing:** real iPhone and iPad runs of install, transfer and persistence before the alpha (WebKit has had bugs in this area; for example a 2025 localStorage bug during the tracking-prevention window was fixed in October 2025 [W-4]).

**Account conversion (13+).** Uploads local history through `/api/import` in chunks, throttled to 2,000 rows per user per day (START), with a progress note.

### 10.8 Anonymous calibration beacon (D13)

**What it sends**, once per session (on end, or on `pagehide` via `navigator.sendBeacon`): `{release_id, batch_id (random, dedupe only), weeks_since_first_use, sessions_this_week, items:[{problem_id, outcome, is_first, is_clean, source, timing_mode, theta_band (rounded to 0.5 D), sel_p, tech_vote?}]}`, at most 40 items. No cookie, no identifier, no link between batches.

**Storage:** one D1 row per batch (`beacon_batch`). The IP address is never stored; Worker logs are disabled or head-sampled to 0 for `/api/grade` and `/api/beacon` (verify the wrangler `observability` option names on the installed version).

**Use:** fixed-person calibration with `theta_band` as a covariate, under its own source offset; cohort return curves from the two retention fields. Batches are untrusted: schema-validated; implausible batches dropped (START: > 90% correct on items with P < 0.3); beacon data alone never makes an item solid.

**Defaults (counsel to confirm):** on for users whose age screen said 13+, with a notice and a switch; **off** for under-13 and for users who haven't answered the age screen yet.

### 10.9 Authentication and the age screen

- Better Auth with Google and GitHub. `mapProfileToUser` drops name and image; we keep the provider subject and email. Disable session IP and user-agent capture (verify the option name on the installed 1.7.x) [R1-28].
- Cookies: `__Host-` prefix if Better Auth allows renaming, otherwise `__Secure-` with `Path=/` and no `Domain`; HttpOnly, Secure, SameSite=Lax, 30-day rolling; Origin check on every state-changing request.
- **Spike (go/no-go at the start of Phase 4):** on a deployed Free Worker with production config, p99 CPU of the real OAuth callback and of `GET /api/session`, cold and warm, must stay under 10 ms. If it fails: Workers Paid (D18).
- **Age screen [R1-35, R2-15], modified timing (D22, counsel to confirm).** One neutral birth month-and-year select, with no copy revealing the cutoff. It is shown **before the first feature that needs it**: turning on (or defaulting on) the anonymous beacon, or creating an account. Until it is answered, the site runs in the under-13 posture (local only, beacon off). The site offers it once, as an inline card after the first completed set ("Help improve difficulty ratings?"), never as a gate before practice. The result is stored locally and honoured on return; going back doesn't change it. Under 13: `age_screen = under13` locally, never sent; account creation unavailable. 13+: account creation allowed; the server stores only `age_attested_13plus = 1`. If counsel requires the screen before any practice, it moves to the first practice screen, combined with the level question on one screen.
- **Admin:** no production admin UI; content through the repo; moderation by CLI against D1 with a keychain-held token.

### 10.10 ML pipeline (offline)

```
pnpm data:export            # attempt + beacon_batch since (watermark − 7 days), dedupe by key;
                            # user_id → HMAC(pepper, user_id); apply tombstones → ~/trainer-data/*.parquet
uv run ml/stats_extract.py  # MAA/E2H numbers → difficulty_observation + coverage table (Phase 2)
uv run ml/base_fit.py       # NUTS base model (once per scale version) → α, β, anchors, priors
uv run ml/refit_items.py    # monthly fixed-person item refit → item_params_v{run}.json
uv run ml/eval/replay.py    # time-sliced replay → ml/reports/replay_{date}.md
uv run ml/metrics.py        # product metrics: WAU, 4-week return, logging rate (aggregate only)
pnpm ml:publish             # validate; diff vs live; block if > 5% of solid items move > 0.5 D
                            # or anchor drift > 0.1 logit (START); write params + equivalents; release
```

The 7-day late-arrival window covers offline sync that delivers old `client_ts` values late [R1-27]. Item parameters never live in D1.

### 10.11 Offline behaviour and the service worker

A small hand-written service worker (`/sw.js`, production only) precaches the app shell, fonts, the bank index and visited exam pages; HTML is network-first with cache fallback; `/api/*` is never cached. Offline, the answer sheet still works: drafts autosave, and submissions queue in the outbox with idempotency keys ("Saved; will grade when online"). Queued sync after a 00:00 UTC quota reset waits a random 0–6 h (START) [R1-37].

---

## 11. Zero-cost deployment analysis

### 11.1 Free-tier limits used (as of 2026-11-17; re-check before launch)

| Service | Limit |
|---|---|
| Workers Free | 100k dynamic requests/day; 10 ms CPU/request; 20,000 static files/version; 25 MiB per static file; 64 MiB script (uncompressed); 1 s startup [V-2] |
| D1 Free | 5M rows read/day; 100k rows written/day, **including index rows and deletes** [V-1]; 500 MB per DB; 2 MB max row |
| WAF (Free) | 1 rate-limiting rule, 10 s period, by IP [V-4]; needs the site on a Cloudflare zone (custom domain, D8) |
| GitHub Actions | Free on public repos; $12/month credit on private |
| Email | None in R1 |

### 11.2 Capacity estimates (START; replaced by measurements in M2 and M4)

**Per signed-in DAU** (12 problems, ~1.2 sessions): requests ≈ 30 (worst case for on-screen sessions; worksheets use 1 plan + 1–3 submits, plus a rework call); rows written ≈ 30 (12 attempt rows in a `WITHOUT ROWID` table with no secondary index, plus `user_state` rewrites, abandoned rows, session start/end, ~1 note, ~1 override); rows read ≈ 30.

**Per anonymous visitor:** about **10 requests** (batched grades, plus rework and reveal calls added by retry-before-reveal, plus 1 beacon) and about 1.2 rows written.

| Resource | Constraint | Example: 1,500 signed-in + 5,000 anonymous |
|---|---|---|
| Requests | 30·S + 10·A ≤ 100k | 45k + 50k = 95k (requests bind first) |
| Writes | 30·S + 1.2·A ≤ 100k | 45k + 6k = 51k |
| Reads | ≈ 30·S + monthly export scans | small |
| Storage | ~160 B per attempt row; ~4 KB per `user_state` | 500 MB ≈ 3M attempts ≈ 5–6 months at 18k attempts/day |

The free ceiling is about **3,300 signed-in DAU with no anonymous traffic**, and about **1,650 alongside 5,000 anonymous visitors a day**. The alpha (tens of users) and early beta sit far below. The PDF viewer adds zero requests after its two static files load once. **Deletes count:** purging 5k attempts costs ~5k written rows, so purges are throttled (§13.4).

### 11.3 Upgrade thresholds

| Trigger (any one) | Action | Cost |
|---|---|---|
| DB > 400 MB; writes or requests > 70k/day on 3 days in a week; static files > 18k; any endpoint p99 CPU > 8 ms; the auth spike fails | Workers Paid (includes D1 Paid) | **$5/month** |
| Past Paid inclusions (10M requests/month) | Usage-based | Re-estimate |

**Monitoring:** `pnpm ops:usage` (daily, read-only API token) logs requests, reads, writes, size and **anonymous grade volume separately** to `ops/usage.csv`, and opens a GitHub issue at 70% of any limit (START).

### 11.4 Over-quota behaviour

`/api/*` fails closed while the static site keeps serving. On 1027 or a network error, the client goes offline: attempts and beacon batches queue in IndexedDB with idempotency keys, grading shows "Saved; will grade when online", and Today explains what happened.

---

## 12. Database schema

Full DDL is in **Appendix A**. This section states the entities, relationships and design rules.

### 12.1 Stores and separation

- **(A) Content and ML store:** `build/content.sqlite`, compiled at build time, never deployed. It keeps original sources (`source_record`, immutable), normalized content (`problem_content`, `solution`, versioned), link targets (`exam_link`) and ML output (`difficulty_observation`, `model_run`, `difficulty_estimate`, `tag_candidate`) strictly apart.
- **(B) Runtime store (D1):** per-user rows plus `beacon_batch`. No problem mirror, no solution table: the Worker bundle carries those.
- **(C) Device store (IndexedDB + OPFS):** the local mirror of (B) for local mode, plus PDF files and their detection results, which never leave the device.
- Timestamps: ISO-8601 UTC text in (A); integer epoch ms in (B) and (C). Day numbers in blobs are days since 2020-01-01 (u16).

**Core entities and relationships.** `contest_exam 1—n problem_slot n—1 problem` (shared AMC 10/12 items: one problem, two slots); `contest_exam 1—1 exam_link`; `problem 1—1 answer_key`, `1—n problem_content`, `1—n solution`, `n—m tag` (via `problem_tag`), `n—m diagram` (via `problem_diagram`), `1—n difficulty_estimate`, `1—n tag_candidate`; `rights_grant 1—n problem_rights`. Runtime: `user 1—1 user_profile`, `1—1 user_state`, `1—n attempt`, `1—n practice_session`, `1—n override_event`, `1—n bookmark`, `1—n miss_note`.

### 12.2 The `user_state` row

One row per user carries everything the selector and the bank need, so a serve costs one read and an attempt one rewrite [R1-19, R1-44]:
- `theta_json`: `{"g":[θ,sd,n], "t":{"cp.count":[θ,sd,n,last_practiced_day],…}, "tech":{"tech.pie":[att,miss,last_day]}}`.
- `probs_blob`: sparse 5-byte records sorted by `problem_idx`: `problem_idx u16`, `flags u8`, `last_seen_day u16`. Flags: attempted, solved, solved_with_help, missed_last, revealed, bookmarked, saw_answer_first, in_review.
- `review_blob`: 6 bytes per review item: `problem_idx u16`, `box u8` (1–4, 5 = retired), `due_day u16`, `reason u8`.
- `recent_ts_json`: ring of the last 60 submit times (per-user rate limit).
- Typical size 2–8 KB, heavy users ~20 KB, against D1's 2 MB row limit.

### 12.3 Write-frugal rules (verified billing: index rows and deletes count)

1. Append-only logs (`attempt`, `practice_session`, `override_event`, `beacon_batch`) and the upserted `miss_note` are `WITHOUT ROWID` tables whose primary key serves every access path, with no secondary indexes and no `AUTOINCREMENT`.
2. `attempt` primary key = `(user_id, attempt_key)` with a client ULID, so `INSERT … ON CONFLICT DO NOTHING` makes retried requests idempotent and the ULID prefix gives time order [R1-27]. A *retry of a problem* is a new attempt with a new key and `is_first = 0`.
3. Per-user range scans (export, deletion) use the PK prefix; calibration export is a monthly full scan.
4. Log tables carry `user_id` without an FK cascade, so deleting a user can't trigger one giant write; deletion goes through a purge queue.
5. Review and status live in `user_state`, not separate tables.

---

## 13. Security and privacy

### 13.1 Threats and controls

| Area | Control |
|---|---|
| Answer integrity and stats | Keys in the Worker bundle; never in static assets; server grading; `reveal:false` by default; hashed client keys rejected (5 letters or 1,000 integers brute-force instantly) [report §8] |
| AuthZ | Every query takes `user_id` from the verified session; a test enumerates routes and asserts it |
| Sessions/CSRF | Cookies per §10.9; Origin checks; Better Auth CSRF protection; no state change on GET |
| Rate limiting [R1-29] | Free WAF rule on `/api/*` (START 60 req / 10 s per IP; needs the custom domain). The Workers `ratelimit` binding for `/api/grade` (30/min) and auth if a Free deploy accepts it (unverified; tested on first deploy), else a D1 bucket for auth only. Per-user attempt limits via `user_state` (60/min, 2,000/day) |
| LaTeX/HTML/SVG | Build-time KaTeX with `trust:false` and finite limits; DOMPurify, nothing changed after sanitizing; SVG only via `<img>` with `nosniff` and sandbox CSP; formula caps 8 KB per formula, 64 KB per problem (START) [R1-42] |
| Asymptote/TeX | Sandboxed container, `-safe`, no network |
| Malicious PDFs | pdf.js in a same-origin worker, `isEvalSupported:false`, no XFA or scripting, pinned current version; crops are canvas pixels; `connect-src 'self'` means a PDF can't exfiltrate anything |
| Outbound links | `rel="noopener noreferrer"`; no referrer leaks to AoPS or LIVE; links only to verified slugs; kill switch |
| Share links (R1.1) | Fragment-only (`/r#`, `/s#`), never sent to our server; no identifiers inside |
| Supply chain | Exact pins; `pnpm audit`; Renovate PRs re-run C15 and the viewer fixtures; DOMPurify pinned after a soak |
| Secrets | `wrangler secret` only (HMAC keys with `kid`, OAuth secrets, export pepper kept off the analysis machine's data folder); rotate every 6 months (START) |

### 13.2 Content Security Policy [R1-26]

- **Astro `security.csp`** emits a per-page `<meta>` CSP with hashes for inline scripts and style elements. Style **attributes** are allowed through Astro's attribute-kind `'unsafe-inline'` resource, because KaTeX output needs `style=""`. Directives: `default-src 'self'; img-src 'self' blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'`; viewer-hosting pages add `'wasm-unsafe-eval'` only if the spike requires it. Verify the exact config shape against the pinned Astro version; the CSP isn't active in `astro dev`, so tests run against `preview`.
- **`_headers`** for HTML adds `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a restrictive `Permissions-Policy` (allowing `screen-wake-lock=(self)`). It does not repeat `script-src` (a header `script-src 'self'` would block Astro's hashed inline scripts).
- **Worker responses:** `Cache-Control: private, no-store`, `nosniff`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`. `/d/*`: the sandbox CSP of §6.4.
- **Test:** Playwright fails on any `securitypolicyviolation` event on every template, including a KaTeX-heavy page and the viewer (AT-M1-08).

### 13.3 Minors and COPPA basics (not legal advice; counsel review gates any public release)

**FACT.** The amended COPPA Rule has been enforceable since 22 April 2026: a written retention policy with a non-indefinite deletion timeframe, a written information security program, and separate parental consent before disclosing children's data to third parties. A site built for AMC 8 students may be judged directed to children regardless of its age gate. FTC staff guidance: neutral age screens; prevent back-button changes; an IP address is a persistent identifier; the internal-operations exception is narrow [report §6; V-13].

**Posture (PROPOSAL):**
1. **Under 13, or age not yet given: local mode only.** No account, no identifier, no analytics, no beacon. The only server contact is stateless grading, with Worker logs off for those routes. PDFs, notes, transfer codes and backups never leave the device.
2. **13+ accounts:** OAuth subject and email only; pseudonymous IDs in all exports.
3. **No third parties** receive user data: no ads, trackers, chat widgets or embeds; fonts self-hosted; outbound links send no referrer.
4. Nothing public by default; no pressure mechanics; no email in R1.
5. **Export:** *Download my data* returns profile, attempts, notes, review, bookmarks, sessions and overrides.
6. **Retention:** attempt and session rows of accounts inactive for 18 months are deleted; accounts inactive for 24 months are deleted after a sign-in notice (START; counsel to confirm). Beacon batches kept 24 months (START).
7. **Research:** A/B testing is described in the privacy notice; publishing research needs opt-in (`research_consent`) and ethics review. The Phase 2 booklet-workflow test uses local mode only, voluntary backup-file sharing and interviews, with parental awareness and a consent form the user arranges (D20).
8. A written security program (`docs/security/program.md`) is required before any public release. Parent-consent accounts wait for D9. Non-US law (GDPR, UK AADC) was not researched; that gap is on the risk register.

### 13.4 Exports and deletion [R1-27, R1-34]

- **Stable pseudonym:** exports replace `user_id` with HMAC(pepper, user_id); the pepper is kept outside the analysis data and rotated only with a full re-export.
- **Deletion:** immediate revocation of sessions and deletion of `user`, `account`, `session`, `user_profile`, `user_state`, `bookmark` and `miss_note`; then a `deletion_queue` row drives chunked purges of `attempt`, `practice_session` and `override_event` within a daily allowance (START 20k rows/day across all users). The notice says "fully removed within 7 days" (counsel to confirm).
- **Local exports:** each deletion appends the pseudonym to a tombstone list; `pnpm data:export` removes those users from `~/trainer-data/` before every analysis run. Published model parameters can't be "un-fit", and the notice says so.
- An audit row in `data_request_log` keeps only the pseudonym hash.

---

## 14. MVP specification

### 14.1 Release A: the Exam Tracker alpha (about week 8) [R2-22]

**Purpose.** Test the riskiest product assumption (that serious students will log practice here from paper, PDF or another site) before building the psychometrics and the adaptive engine, and start collecting clean `exam_sheet` data months earlier.

**Audience.** Closed: the 5–8 students from the booklet-workflow test plus up to about 30 more 13+ students recruited the same way (START). Whether it then opens at an unlisted public URL is decision D21 (default: only after counsel has reviewed the privacy notice).

**Includes:**
- Every exam in the alpha key window (§5.6) with verified keys; exam list and exam pages; answer sheet (desktop and 375 px spec, §9.4.3) with official scoring, blanks, autosave, timer, splits and wake lock.
- Retry before reveal on sheets (*Rework my misses*, *Reveal all answers*) and on single-problem cards; post-resolution solution links (AoPS Wiki; LIVE per D19); "What happened?" and the one-line note.
- *Log a past attempt*, including quick log.
- Review queue (Leitner ladder; needs no θ) for exam misses, run as booklet-grouped worksheets.
- Progress: exam scores, frontier strips, pacing, coverage summary, counts.
- Difficulty as position prior only, labelled "Rough guess", with position equivalents.
- Local mode only: IndexedDB, persistence request, Home Screen install and transfer, backups, export/import.
- Reading-source preference with exam-level links; `/about/sources`, `/about/rights`, `/privacy` (draft).
- No accounts, no beacon, no adaptive selection, no originals beyond the pilot problems (optional *Try a problem now* with the pilot on-ramp items if 10 are approved).

**Exit (alpha review, about week 10):** ≥ 70% of test students log at least one exam or worksheet per week for 3 weeks (START); *Couldn't find it* < 10% of worksheet rows; interview notes on what students did after a miss; a list of the top 5 friction points with dispositions. A miss on the first criterion triggers a design review of §8.5.3 and §10.6 before Phase 3 work continues.

### 14.2 Release 1 (public beta)

| Area | Included |
|---|---|
| Content | Tier B for every modern exam with an allowed key grade (AMC 8 1999+, AMC 10/12 2000+ incl. 2021 Fall, AIME 1983+). Tier O: 40 on-ramp + at least 20 primer problems (5 techniques); the rest continuous |
| Metadata | Topics and techniques on the target window; topics on the second scope as throughput allows; hand-curated shared AMC 10/12 mapping; diagram flags; verified link slugs |
| Surfaces | `rendered` (Tier O), `pdf_crop` (if D14 = yes and the spike passed), `paper`, `external_page` (exam-level only) |
| Difficulty | Scale v1 if the base fit passes its gate, otherwise "all ratings are early estimates". Labels per §7.7 with the coverage check; position equivalents; the curve everywhere |
| Practice | Exam sheets and quick log; adaptive Train (on-screen one at a time; booklet-coherent worksheets with one-exam and one-stretch options); Build with shareable `/s#` links; Review; Bookmarks; warm-up for exam-less students; random-at-level option |
| Learning loop | Retry before reveal; technique hint where tagged; post-resolution solution links; Tier O hints and solutions; error note; "Which idea did you use?" prompt |
| Explanations | T1–T8 with §8.8 gates and quieter display; weakest topic / early sign / counts; `/about/training` |
| Progress | Scores, frontier, level in contest terms, topics with counts, pace, coverage, accuracy by band (disclosure) |
| Accounts | Local mode for everyone, with persistence, install, transfer, backup, export/import. Google/GitHub sync for 13+ |
| Data | All attempt fields (`source`, `timing_mode`, `sel_p` incl. two-stage worksheets, abandoned serves, `answered_at_ms`, `tech_vote`); beacon per D13 with retention fields; monthly fixed-person refit; time-sliced replay report; product metrics script |
| Privacy | Age screen per D22, export, throttled deletion, retention job, counsel-reviewed notice |
| Accessibility | WCAG 2.2 AA for everything we render; axe-clean; manual screen-reader pass |
| Ops | Cloudflare Free; usage monitor; takedown and link kill-switch runbook dry-run; offline queue with jitter; service worker |

**R1 does not include:** MAA problem text, choices or figures (Tier M after Gate G-M); AoPS solutions, `[asy]` code or scraped text, ever; AJHSME/AHSME; per-problem Tier B pages; synopses; any LLM feature; passwords, magic links or email; under-13 accounts; teacher or class views; share-progress and send-results-back links (R1.1); local full-text search of PDFs and bank preview crops (R1.1); OCR of scanned PDFs; experiment assignment (only the `arm` column); distractor notes; prerequisite suggestions; technique-level θ; qualification odds; a new-item ML model; R2 storage; a MathJax mode; localization; a native app.

### 14.3 Cut line and never-cut list

If the schedule slips, cut in this order [R2-16]: (1) technique tags beyond what is done in the target window; (2) Tier O primers beyond the first 5 techniques, with a floor of 40 originals total, at least 20 of them on-ramp (START), and the on-screen reading source hidden for windows with fewer than 3× the session length; (3) the PDF viewer to R1.1; (4) the contiguous-range worksheet option; (5) accounts and sync to R1.1, last, because sync is daily value for 13+ students on two devices.

**Never cut:** verified keys; the exam answer sheet at its 375 px spec; retry before reveal; post-resolution solution links; the attempt logging fields; local persistence, install and backup; the privacy posture; accessibility of what we render.

### 14.4 Release 1 exit criteria

- Every §9.4 page passes its acceptance tests on Chrome, Firefox and Safari at 375 px and 1280 px, plus a real iPhone run of install and transfer.
- 0 axe violations; 0 CSP violations; Lighthouse budgets met on `/p/*`, `/exams/*` and `/problems`.
- 100% of published records pass the publish gate; 0 open key disagreements; every enabled link slug verified (C18).
- No "Solid rating" ships unless the §7.7 coverage check has passed; scale v1 frozen, or the site labelled "all ratings are early estimates".
- The time-sliced replay report exists, whatever its result.
- Each implementation area has closed its two independent review rounds (§15.2).
- **Tracked and reported, without pass thresholds:** share of practice by surface; *saw the answer* and *couldn't find it* rates; abandonment by source; override rates by template; retry use and retry success; north-star logging rate and 4-week return (§8.12).
- Counsel has reviewed the privacy notice, COPPA posture, beacon default, age-screen timing, the PDF viewer and the link policy. The written security program exists. The takedown runbook (content and links) has been dry-run end to end in under 4 hours.

---

## 15. Implementation roadmap

### 15.1 Phases

| Phase | Weeks (START) | Goal | Milestone and acceptance criteria |
|---|---|---|---|
| **0. Decisions and rights** | 1 | Settle or default §19; finalize the MAA request with its tiered ask; **the user sends it**; create the private content repo; pick the M1 exams (D12); start recruiting the test cohort (D20) | Request sent (by the user); decisions recorded |
| **1. Walking skeleton + viewer spike** | 1–3 | M1 (§18): one Tier O problem with a diagram, one Tier B answer sheet with retry and splits, batched grading with `reveal`, `ProblemSurface`, manifest and persistence, CSP, deploy. **PDF viewer spike** (one week, §10.6.5) | **M1:** AT-M1-01…24 pass; spike report with pass/fail |
| **2. Exam Tracker alpha** | 3–8 | Keys for the alpha window, then all modern exams; exam list and pages; results view, rework, solution links with verified slugs; quick log; review queue; scores, frontier, pacing; install/transfer/backup; position-prior "Rough guess"; MAA/E2H statistics extraction and coverage table; tagging pilot (3 contest-years) then target-window tagging; Tier O pilot (10 + 10). **Booklet-workflow test** with 5–8 students (weeks 5–7) | **M2 = Alpha A** (§14.1) at ~week 8: C11 = 0 fails for the alpha window; exam-page E2E passes for every alpha exam; real-iPhone install/transfer test; κ with bootstrap CIs from the pilot; coverage table published internally; layers-skills flow audit done |
| **3. Engine and booklet training** | 8–13 | `packages/core` learner model, booklet-coherent selector, review, explanations, overrides; Train (on-screen and worksheets); Build; Bank; Progress (topics, early signs, level); technique pages and technique hint; PDF viewer build (if the spike passed); "Which idea did you use?"; beacon endpoint behind D13; NUTS base fit and v1 draft | **M3:** seeded selector tests including the two-stage `sel_p` product; quantized parity across Chromium, WebKit, Firefox; every gate unit-tested at threshold ±1; synthetic learners recover θ with r > 0.7 after 15 answers (START); worksheets never exceed `maxBooklets`; viewer detection fixtures pass; base-fit evaluation with the baseline measured; v1 frozen or deferred. **Gate G-M evaluated** |
| **4. Accounts and sync** | 12–16 | Auth spike, then Better Auth + D1, `/api/attempt`, `/api/note`, serve tokens, import, deletion queue, pseudonymous export; refit pipeline; replay harness; metrics script | **M4:** spike passes or D18 invoked; authZ route-enumeration test; measured `rows_written` per on-screen attempt ≤ 3 (START); purge within allowance; pseudonyms stable across two exports; replay time-sliced |
| **5. Public beta (R1)** | 16–20 | Counsel review, security program, accessibility audit, takedown and link kill-switch dry run, Tier O to the R1 floor and target | **R1** exit criteria (§14.4) |
| **6. R1.1** | months 5–7 | Share-progress (`/r#`) and send-results-back; local full-text PDF search and bank preview crops; tag-candidate aggregation; AJHSME/AHSME keys; more primers; first site-data refit; numeric ranges if validated; viewer if deferred; accounts if cut | Each item behind its own acceptance test |
| **7. Learning study + polish** | later | Pre-registered B0 vs T study; distractor notes (with Tier M); print handouts | Analysis published whatever the result |
| **8. Tier M** | after permission | Tier M tooling (§6.1, C08, C16, C17, second reviewer); permitted-window import; surfaces flip to `rendered` | Every Tier M record passes the gate; attribution verified |
| **9. Olympiad** | later | Proof records (photo stored locally), rubric self-assessment, expert pairwise difficulty, MOHS only with permission | Proof rendering at 375 px; rubric tested with 5 students |

**Critical path:** Phase 0 → M1 → keys for the alpha window → Alpha A → M3 (engine, base fit) → M4 → R1. Site-data calibration, Gate G-M and the PDF viewer are off the critical path. Tier O authoring runs continuously from Phase 1.

### 15.2 Double refinement during implementation (the user's rule)

Six areas carry the most risk of a confident-looking but wrong result. Each goes through: **initial implementation → independent review and fixes (round A) → second independent review and fixes (round B) → final tested result.** "Independent" means a reviewer who did not write the code (a person or a fresh agent given the code and this blueprint section, not the implementer's conclusions). Each round writes `docs/reviews/{area}-{A|B}.md` with findings, severity and dispositions; a round closes when every Critical/Major finding is fixed or explicitly rejected with a reason, and the area's acceptance tests pass again. Round B must not be the same reviewer as round A.

| Area | Initial implementation (phase) | Round A focus | Round B focus | Final tested result |
|---|---|---|---|---|
| **Rendering** (KaTeX, DOMPurify, CSP, normalization) | Phase 1 | Fixture coverage per check; sanitizer allow-list; CSP violations; C16 canonicalization | Adversarial inputs (macro bombs, `\href`, entity tricks); browser differences; upgrade path (C15) | AT-M1-01/02/03/07/08 green; 0 CSP violations on all templates; snapshot baseline frozen |
| **Diagram fidelity** | Phases 1–2 | Asymptote sandbox; asset integrity; alt text vs NCAM; light plate; C19 math | Side-by-side review of every approved diagram at desktop and 343 px, both themes; `not_to_scale` evidence | All diagram roles `human_approved`; C04–C07, C14, C19, C20 green; screen-reader pass on 5 figures |
| **Difficulty** (base fit, states, equivalents) | Phases 2–3 | Likelihood correctness (fixture 2010 AMC 8 #25); identifiability assumptions; omit bounds; DIF screen | Held-out evaluation vs baseline; coverage of 80% intervals; sanity bands; label rules in UI | v1 frozen or "all early estimates"; evaluation report in `ml/reports/` |
| **Recommendations** (learner model, selector, gates, explanations) | Phase 3 | Gradient/information formulas; band filter; two-stage `sel_p`; booklet cap; determinism | Gate false-positive rates on simulated learners (including the early-sign cap); chip wording vs evidence; random-baseline parity | M3 tests green; simulated-learner report; `/about/training` matches code |
| **Auth** (Better Auth, cookies, authZ, deletion) | Phase 4 | Cookie flags, Origin checks, IP/UA capture off, route enumeration | OAuth misconfiguration review (redirect URIs, state, PKCE), CPU spike re-run, deletion and export paths | M4 tests green; pre-launch security review signed off |
| **UI** (every §9.4 page) | Phases 2–5 | Desktop and 375 px against spec; axe; keyboard and screen-reader paths; states | layers-skills surface audit; real-device pass (iPhone, Android); copy glossary; spoiler-safety walk-through | Page acceptance tests green on three browsers at 375 and 1280 px |

### 15.3 Testing strategy

- **Unit (Vitest):** `packages/core` (model, selector, gates at ±1 of each threshold, scoring, outcomes, `surfaceFor`), `packages/render` (checks), `packages/viewer` (detection on text-layer fixtures exported as JSON, so tests don't need real booklets in the public repo).
- **E2E (Playwright + axe):** every template at 375 × 812, 320 × 640 and 1280 × 800, light and dark; CSP listener; answer-sheet flows (submit once, rework, reveal, links appear only after resolution); offline queue.
- **Fixtures for the viewer** that involve real booklets live only in the private content repo and run in its CI.
- **Device tests:** iPhone (Safari tab and Home Screen app), Android Chrome, before Alpha A and R1.
- **Lighthouse CI** on `/p/*`, `/exams/*`, `/problems`.

---

## 16. Double-refinement report (V0 → V1 → V2)

### 16.1 Round 1 (technical): the most consequential changes, V0 → V1

1. **The content flow was rebuilt.** V0's default "pointer" page (our answer box, the problem on someone else's page) broke timing, spoiler safety, clean data, diagrams and accessibility for ~99% of content [R1-08, R1-09, R1-10]. V1 made the student's own copy the reading surface and our page the answer sheet (Tier B).
2. **The difficulty scale was re-anchored** on two AMC 10/12 groups, where MAA data identify it, instead of on AMC 8 and AIME, which they don't [R1-01].
3. **The MAA-statistics likelihood was corrected** to a marginal Beta-Binomial with Gauss–Hermite integration, bounded omit handling and DIF screening [R1-02, R1-03].
4. **Calibration got lighter and more honest:** one NUTS base fit plus monthly fixed-person refits; no badge from ADVI; "calibrated" requires interval coverage [R1-04, R1-05].
5. **Logging stopped dropping biased data:** abandoned serves, selection propensities, `source` and `timing_mode` [R1-12].
6. **Platform errors were fixed:** a CSP that works with KaTeX on static pages; a D1 write budget recounted with index rows and deletes; stable pseudonyms; hash-fragment routes [R1-26, R1-27, R1-33, R1-34].
7. **The MVP shrank** and went local-first [R1-43].

### 16.2 Round 2 (product and UX): the most consequential changes, V1 → V2

1. **Repositioned the wedge** from "a trainer that will someday show problems" to "the coach layer for every problem a serious student does, wherever they read it" [R2-01]. The honest R1 goal is to be where students plan and record practice, with a north-star metric for it.
2. **Added the learning loop after a miss** for MAA items: retry before reveal, a technique hint, post-resolution solution links, an error note [R2-02].
3. **Booklet-coherent worksheets** (at most 2 booklets), a contiguous-range option, library onboarding and reserved booklets [R2-03].
4. **Promoted the local PDF viewer into R1** with on-device boundary detection and no distributed maps; spike moved to Phase 1 [R2-04].
5. **Progress answers real questions:** score history, frontier by problem number, level in contest terms, pacing from answer-entry splits [R2-08, R2-09].
6. **Fixed iOS fragility:** Home Screen install with a data move (verified that installed apps keep separate data), persistence requests, backups, sync no longer first cut [R2-16; W-1].
7. **Re-ordered delivery:** a booklet-workflow test with real students in Phases 1–2 and an Exam Tracker alpha at about week 8, before the engine [R2-22].
8. **Retargeted originals** to 40 on-ramp + 60 technique primers [R2-06], and made the onboarding one tap [R2-15].
9. Smaller corrections: quieter chips, plain rating labels, position equivalents, dark-mode diagram plates, 375 px row specs, `ProblemSurface` [R2-11, R2-13, R2-14, R2-17, R2-19, R2-23].

### 16.3 Where V2 departed from the reviewer's proposal

- **Early sign** [R2-10]: the proposed uncorrected z ≤ −1.5 across 18 topics flags at least one topic for most students by chance, so V2 shows at most one, adds a minimum deficit of 2, and makes its action "practice 5 more to check".
- **AIME field auto-advance** [R2-17]: dropped; unexpected focus moves hurt keyboard and screen-reader users, and one- or two-digit answers would never trigger it.
- **Diagram label check** [R2-19]: dvisvgm emits glyphs as paths, so the check uses build metadata (font pt × scale), not `<text>` elements.
- **Local full-text PDF search and bank preview crops** [R2-04]: moved to R1.1 to protect the alpha and R1 schedule.
- **Age screen** [R2-15]: moved to "before the first feature that needs it", with unknown age treated as under-13, and counsel to confirm.
- **Viewer size** [R2-04]: measured at about 515 KB gzipped, not 400 KB [W-5]; it loads only on use.
- **Install prompt** [R2-16]: adds the data-transfer step R2 didn't mention, because installed iOS apps don't see Safari's storage [W-1].

### 16.4 Designs challenged but retained

| Design | Challenged by | Why retained |
|---|---|---|
| 1PL with a guessing floor, discrimination fixed | R1-06 | Discrimination isn't identified by aggregate data or sparse site data |
| Batch-only item updates | R1-07 | Unbiased under adaptive selection once abandoned serves and `sel_p` are logged |
| Keys in the Worker bundle | R1-30 | Simple, zero D1 cost, redeploy within 48 h on correction |
| Build-time KaTeX + DOMPurify + sandboxed SVG | R1-42 | Verified sound |
| Holm-corrected test for "Weakest topic" | R2-10 | Prescriptive claims need multiplicity control; the new early-sign tier sits below it, not in place of it |
| The 50/25/25 slot mix, presets, Leitner ladder, overrides, random-at-level | R2-12 | Well grounded in the evidence [report §6] |
| The difficulty curve, hidden difficulty before an attempt | R2-13 | More informative than LIVE's histogram; matches MOHS practice |
| Diagram policy (originals or same-source only; never AI or tracing) | R2-19 | Strongest fidelity regime in the market |
| The exam answer sheet as a first-class surface | R2-17 | Already better than LIVE's exam page for paper work |
| No streaks, badges or leaderboards | R2 retained list | Evidence on vanity metrics and the COPPA posture |
| Never host, proxy or deep-link MAA files; never scrape | R2-04, R2-05 | The rights posture is the product's long-term moat; linking pages and local rendering of the user's own file give most of the value without it |
| 8-item warm-up | R2-15 | Kept for students who have never taken an exam; cold start from a real exam is preferred otherwise |

---

## 17. Risk register

L = likelihood, I = impact (L/M/H).

| ID | Risk | L | I | Mitigation | Trigger |
|---|---|---|---|---|---|
| R-L1 | MAA declines or doesn't answer | M | M | Booklet edition + viewer + originals is a complete product; tiered ask | Gate G-M |
| R-L2 | Complaint about Tier B metadata | L | M | Facts only; no synopses; kill switch < 4 h | Notice → runbook |
| R-L3 | Use of MAA statistics or E2H labels contested | L | M | Ask (D1b); keep private; scale can be refit without them | MAA reply |
| R-L4 | Copied code from AGPL or unlicensed repos | L | M | Study only; licence check in PR template | PR review |
| R-L5 | Students lack copies, or sources disappear | M | H | Schools, competition managers, purchases, publishers' pages; library onboarding; originals; Tier M | *Couldn't find it* > 10% (START) |
| R-L6 | Counsel or a rights holder objects to the PDF viewer | L | M | No distributed maps; nothing uploaded; feature isolated behind D14 and removable | Counsel opinion; notice |
| R-L7 | AoPS or LIVE objects to being linked | L | L | Plain links only; link kill switch per site | Notice → runbook |
| R-D1 | Wrong answer keys | M | H | Allowed grades, double entry, C11, "wrong key" flag | Flag → re-verify within 48 h |
| R-D2 | Shared AMC 10/12 mapping errors or DIF corrupt linking | M | M | Hand curation; DIF screen; residual diagnostics | Residual > 2 SD |
| R-D3 | Unreliable tags | M | M | Bootstrap-CI κ; targeted double tagging; merge rule | κ upper CI < 0.6 |
| R-D4 | Broken or wrong solution links (era slug differences) | M | L | Per-exam human verification (C18); "Link broken?" flag | Flag rate > 1% |
| R-M1 | Rendered math differs from source | L | H | No automatic brace edits; C16; C15 | C15/C16 fail |
| R-M2 | Diagram fidelity loss | L | H | Originals or same-source compiles; two reviewers for redraws | Reviewer rejects |
| R-M3 | Original problem wrong or ambiguous | M | H | Blind second solve; flags; withdraw on dispute | Any dispute |
| R-C1 | Little of the served bank is beyond "Rough guess" | H | M | MAA anchors; beacon; honest labels; alpha data collection from week 8 | Served share at early-or-better < 50% at R1 (START) |
| R-C2 | AMC 8 and AIME offsets weakly identified | H | M | Early-rating cap; offset gate; on-ramp/primer placement for common-person links | Offset SD not < 0.2 by R1.1 |
| R-C3 | Contamination from booklet, PDF or web sources | M | M | Per-source offsets; residual comparison; *saw the answer* flag; solution-marker detection | Source residual gap > 0.3 logit |
| R-C4 | Non-random missingness | M | M | Logged; sensitivity run; flagged items stay early | b shift > 0.3 logit |
| R-C5 | Labels overclaim | M | M | No ADVI states; coverage check gates "Solid" | Coverage < 0.75 |
| R-A1 | Selector feels worse than random | M | H | Random-at-level on the start view; override telemetry | Override rate > 25% |
| R-A2 | Misleading explanations | M | M | Residual tests with Holm; early-sign cap; threshold unit tests | User report |
| R-A3 | Study underpowered | H | M | Within-subject design, ANCOVA, honest reporting | Power check |
| R-A4 | Booklet cap makes sets worse fits | M | L | Two-booklet greedy fill with unfilled penalty; contiguous option; measure mean |P − target| | Mean gap > 0.08 vs uncapped (START) |
| R-P1 | Request or write budget binds early | M | M | Batched grading; one-row state; measured `rows_written`; $5 ready | 70% alerts |
| R-P2 | Auth CPU > 10 ms on Free | M | M | Real-callback spike; Workers Paid | Spike |
| R-P3 | iOS eviction or install confusion loses local progress | M | H | Install + transfer; persistence; backups; sync for 13+; device tests | Support reports; backup-nudge dismissal rate |
| R-S1 | XSS via LaTeX or SVG | L | H | Build-time rendering, DOMPurify, sandboxed SVG, CSP, C13 | C13 hit |
| R-S2 | Account takeover via OAuth misconfiguration | L | H | Defaults, Origin checks, two review rounds | Review |
| R-S3 | Site judged directed to children | M | H | Local mode for under-13 and unknown age; beacon off; counsel gate | Counsel opinion |
| R-S4 | Non-US privacy gaps | M | M | Minimization; research before marketing abroad | EU/UK traffic > 10% |
| R-S5 | Beacon poisoning | M | L | Validation, plausibility filter, source offset, never sole evidence | Anomaly report |
| R-S6 | Malicious PDF exploits the viewer | L | M | Pinned pdf.js, eval off, no scripting, same-origin worker, `connect-src 'self'` | Advisory published |
| R-X1 | Booklet workflow friction drives users away | M | H | Booklet-coherent sets; viewer; alpha test before the engine; return metric | Alpha exit miss; 4-week return < 20% |
| R-X2 | LIVE adds a "next problem" button and a review list | M | M | Compete on what a licensed single-archive product is unlikely to do: any problem source (paper, own PDF, AoPS, LIVE itself); pacing and frontier analytics for coaches; zero-data under-13 practice with shareable summaries; published methodology with confidence labels; no promotion chrome [R2-24] | Quarterly signed-in check (account the user creates and operates) |
| R-X3 | Single-maintainer bus factor | H | M | Runbooks; simple stack; reproducible builds | — |
| R-X4 | Tier O throughput too low (primers especially) | H | M | Measured pilot of both kinds; volunteers (D4); cut-line floor | Pilot > 3 h/problem |
| R-X5 | Free-tier terms change | M | M | Drizzle keeps Postgres open; monthly pricing-page check | Diff |
| R-X6 | PDF boundary detection fails across eras | M | M | Spike on 5 eras; manual-box fallback; per-crop adjust | Spike fail; adjust rate > 20% |
| R-X7 | Test cohort can't be recruited | M | M | Coach or math-circle channel (D20); fall back to 2–3 students plus the user's own use | < 5 students by week 4 |

---

## 18. First implementation milestone (M1: walking skeleton)

**Goal:** prove the surviving flows end to end on tiny data:
- Tier O YAML → checks → KaTeX/DOMPurify → a static on-screen page with a diagram on a plate → grading with retry;
- a Tier B exam page → answer sheet (375 px spec) → one batched grade with `reveal:false` → official score → rework → reveal → solution links;

plus `ProblemSurface`, the design tokens, `DifficultyCurve` with position equivalents, the CSP, the manifest and persistence call, the logging record shape (computed locally), a CPU benchmark, and the separate **PDF viewer spike**. No accounts and no adaptive logic yet.

**Fixture data:** (a) two Tier B exams (one AMC 10, one AIME; years per D12) with keys entered twice by hand from official booklets, topics tagged by us, and verified AoPS/LIVE slugs; (b) four Tier O problems: one with an Asymptote diagram, one AIME-format, one with wide display math, one `not_to_scale`; (c) one deliberately bad record per R1 check (C01–C07, C09–C16, C18–C20) under `fixtures/bad/`; (d) for the spike, PDFs in the private content repo only, plus their text-layer JSON exports for public unit tests.

### 18.1 Repo layout

```
amc-problem-trainer/
├─ package.json  pnpm-workspace.yaml  biome.json  tsconfig.base.json  .nvmrc
├─ apps/web/                        # Astro site + API endpoints (one Worker)
│  ├─ astro.config.mjs              # output 'static', @astrojs/cloudflare, preact(), security.csp
│  ├─ wrangler.jsonc                # D1 binding DB; observability off for grade/beacon; compatibility_date
│  ├─ public/_headers               # HTML security headers; /d/* sandbox CSP + nosniff
│  ├─ public/manifest.webmanifest   # standalone app manifest
│  ├─ public/sw.js                  # minimal service worker (production only)
│  ├─ public/fonts/                 # self-hosted woff2
│  └─ src/
│     ├─ styles/{tokens.css,base.css}
│     ├─ layouts/Base.astro
│     ├─ components/                # DifficultyBadge, ConfidenceTag, PositionEquiv, DifficultyCurve,
│     │                             # ProblemStatement, DiagramPlate, AttributionLine, ExternalLink
│     ├─ islands/                   # AnswerBox.tsx, AnswerSheet.tsx, ResultsView.tsx, PacingChart.tsx,
│     │                             # BankFilter.tsx, StorageStatus.tsx, InstallPrompt.tsx
│     ├─ pages/
│     │  ├─ index.astro  problems/index.astro  exams/index.astro  about/{difficulty,sources}.astro
│     │  ├─ p/[slug].astro          # Tier O only; getStaticPaths from build/content.sqlite
│     │  ├─ exams/[contest]/[exam].astro
│     │  └─ api/grade.ts            # prerender = false; batched; reveal flag
│     └─ lib/keys.generated.ts      # git-ignored; generated at build
├─ packages/
│  ├─ core/        # pure TS: config/defaults.ts, surface.ts, difficulty/{scale,state,equivalents}.ts,
│  │               # grading.ts, scoring.ts, attempt/{clean,outcome}.ts, pacing.ts, math/exp.ts, rng.ts
│  ├─ content-schema/               # zod: problem YAML, exam (incl. fall variants), key, link slugs, diagram, rights
│  ├─ render/                       # katex+dompurify wrapper, macros.v1.json, mathml-canon.ts, checks/
│  ├─ local/                        # IndexedDB schema v2, backup/transfer codec, persistence helpers
│  ├─ viewer/                       # spike: detect.ts, crop.ts, opfs.ts (pdfjs-dist dynamic import)
│  └─ db/                           # drizzle schema (Appendix A.2 subset), migrations/
├─ tools/{import, asy-sandbox, index-builder, review}/
├─ fixtures/{content, bad, viewer-textlayers}/
├─ spike/pdf-viewer/                # spike harness page + report.md template
├─ ml/                              # pyproject.toml (uv); stats_extract.py stub; defaults.toml
├─ e2e/                             # Playwright specs + axe + CSP-violation listener
├─ docs/{blueprint/, rights/maa_request_draft.md, runbooks/{takedown.md,release.md}, reviews/, design/}
└─ .github/workflows/ci.yml         # install, lint, typecheck, unit, check:content, build, e2e, lighthouse
```

`content/` (the private submodule) is absent in M1; the build reads `CONTENT_DIR`, defaulting to `fixtures/content`.

### 18.2 Commands

```bash
pnpm install
pnpm content:build        # → build/content.sqlite, keys.generated.ts, idx/*.json, equivalents.json, d/*.svg
pnpm check:content        # R1 checks on CONTENT_DIR; exit 1 on any fail
pnpm check:fixtures-bad   # each fixtures/bad/Cxx fails exactly Cxx
pnpm asy:render           # sandboxed Asymptote → SVG (+ label metadata for C19)
pnpm review               # local review page on localhost (never deployed)
pnpm db:migrate:local     # drizzle-kit → wrangler d1 migrations apply --local
pnpm dev | build | preview   # build asserts static files < 18,000 and problem_idx stability
pnpm test | e2e | lhci
pnpm bench:worker         # CPU: /api/grade with 30 items; full-path stub
pnpm spike:viewer         # serves spike/pdf-viewer; writes spike/pdf-viewer/report.md
pnpm deploy:preview       # manual; requires the user's Cloudflare account
```

### 18.3 Acceptance tests (all must pass to close M1)

| ID | Test | Pass condition |
|---|---|---|
| AT-M1-01 | Bad fixtures | Each fails its own check and no other fail-level check |
| AT-M1-02 | Good fixtures | 0 fails |
| AT-M1-03 | Static scan | No answer letter or integer and no solution text in `dist/**` (grep against the key list); `keys.generated.ts` and source maps absent from `dist/` |
| AT-M1-04 | On-screen grading with retry | A wrong choice shows "Not quite." with *Try again* and *Show answer*, and the response JSON has no `answer`; a second miss reveals the answer; the AIME field treats "7" and "007" as equal |
| AT-M1-05 | Answer-sheet E2E | Timer starts on *Start*; 25 rows, blanks allowed; *Submit sheet* sends exactly one request with `reveal:false`; score matches a hand-computed 6/1.5/0 total; draft survives a reload |
| AT-M1-06 | Rework and reveal | *Rework my misses* reopens only ✕ rows and grades them in one request; the official score doesn't change; *Reveal all* shows answers; solution links exist in the DOM only for resolved rows and carry `rel="noopener noreferrer"` |
| AT-M1-07 | Accessibility | axe 0 violations on `/`, `/exams`, `/problems`, a `/p/*`, an `/exams/*` (sheet and results), `/about/difficulty`, light and dark |
| AT-M1-08 | CSP | 0 `securitypolicyviolation` events on every template in `preview`; KaTeX struts render (screenshot diff vs a no-CSP baseline) |
| AT-M1-09 | Contrast tokens | Unit test computes WCAG ratios for every §9.7 pair and the ramp labels |
| AT-M1-10 | Responsive | At 375 × 812 and 320 × 640: no horizontal page scroll; answer-sheet rows measure ≤ 343 px wide with 44 × 44 tiles; sticky bars never cover the focused element while tabbing |
| AT-M1-11 | Bank filter | `/problems?c=aime&n=1-5` shows the fixture's count; facet changes update URL and count without reload; Back restores state |
| AT-M1-12 | Attempt record | `source`, `timing_mode`, `outcome`, `is_first`, `is_clean` computed per §8.3 for every row of its table (including retry, `self_report`, `abandoned`, `unavailable`, `omit`) |
| AT-M1-13 | Determinism | Softmax pick identical for 10k seeded cases in Chromium, WebKit and Firefox |
| AT-M1-14 | CPU | `/api/grade` with 30 items p99 < 2 ms; full-path stub (decode a 20 KB `user_state` + score 7k candidates + sign a token) p99 < 5 ms (START) |
| AT-M1-15 | Performance | Lighthouse mobile on `/p/*` and `/exams/*`: LCP ≤ 2.5 s, CLS ≤ 0.1, JS ≤ 35 KB gzipped (viewer excluded and not loaded) |
| AT-M1-16 | `surfaceFor` | Unit table over tier × reading source × context returns the specified surface, timing, hint and solution modes |
| AT-M1-17 | Splits and pacing | Filling rows during a running exam records `answered_at_ms`; the pacing chart and its table match a scripted fixture |
| AT-M1-18 | Diagram plate | In dark theme the diagram sits on `--plate`; zoom opens and returns focus; C19 warns on the small-label fixture |
| AT-M1-19 | Persistence | `navigator.storage.persist()` is called after the first saved attempt; Settings shows the result; the manifest validates |
| AT-M1-20 | Backup and transfer | Export → wipe → import restores state byte-identically; transfer code round-trips and stays < 32 KB for a 600-problem fixture |
| AT-M1-21 | Links | Slugs render per era for the fixture exams (including a fall-variant unit case); C18 fails on an unverified slug |
| AT-M1-22 | Quick log | ✓/✕/blank entry yields `self_report` rows with s = 0.5, never clean, and a hollow score point |
| AT-M1-23 | Outbound isolation | No request to any host other than our origin during any E2E (network log assertion) |
| AT-M1-24 | Viewer spike | `spike/pdf-viewer/report.md` records detection results per file, timings, memory and CSP result against §10.6.5 (pass or fail is acceptable; the report is required) |

**Also delivered with M1:** `docs/rights/maa_request_draft.md` (tiered ask, offer-back, prototype link placeholder) ready for the user; `docs/runbooks/takedown.md` (content and links); the typography bake-off screenshots in `docs/design/bakeoff/`; the round-A review files for rendering (§15.2).

---

## 19. Open decisions for the user

Each has a default that applies if no answer arrives by the end of Phase 0. IDs continue from V1; **new** marks V2 additions.

| ID | Decision | Default / recommendation | Affects |
|---|---|---|---|
| **D1** | Request MAA permission? | **Yes, now, with the tiered ask** (full → older exams → AMC 8 or a fixed primer list) and the alt-text offer; the user edits and sends it. Fair-use republication not recommended | §5.5, §5.8 |
| D1b | Ask about archived item statistics? | **Yes**, same email; until answered, use internally, never redistributed | §7.4 |
| D1c | Ask about AoPS-hosted `[asy]` source? | **No** for R1 | §6.4 |
| D1e | Keep a private, never-published text copy of booklets for analysis? | **No** until counsel weighs in | §7.9, §8.4 |
| D2 | Commercial intent | **Free, ad-free, non-commercial** at launch | §5.8 |
| D3 | Engage counsel? | **Yes**, before any public release (unlisted alpha included); the one likely paid item | §13.3 |
| D4 | Who tags, reviews and blind-solves? | The user plus ≥ 1 volunteer; Tier O needs a second solver; primers need a strong solver | §5.4, §8.4 |
| D5 | Licences | Code **Apache-2.0**; content **CC BY-SA 4.0** | §5.2 |
| **D6** (revised) | Tier O size and focus | **40 on-ramp + 60 technique primers**; pilot 10 + 10; R1 floor 40 total with ≥ 20 on-ramp | §5.4, §14.3 |
| D7 | Display scale | **0–10** with position equivalents | §7.3 |
| D8 | Name and domain | Pick **before a public alpha or Phase 4**, whichever is first | §10.9, §11.1 |
| D9 | Parent-consent under-13 accounts later? | Not in R1; decide after counsel | §13.3 |
| D10 | Hide difficulty before an attempt in sessions? | **Hide** in Train and Exam; show in Bank and Build | §7.11 |
| D11 | Code public, content private? | **Yes** | §10.2 |
| D12 | M1 fixture exams | The user picks one AMC 10 and one AIME | §18 |
| D13 | Anonymous beacon | **On** for 13+ (notice and switch) with retention fields; **off** for under-13 and unknown age | §10.8 |
| **D14** (revised) | Build the local PDF viewer in R1? | **Yes if the Phase 1 spike passes and counsel raises no objection**; otherwise R1.1 or never | §5.9, §10.6 |
| D15 | Gate G-M timing; may permission delay R1? | **End of Phase 3** or the MAA reply, whichever first; **R1 is never delayed** | §5.5 |
| D16 | Follow up an unanswered MAA request? | **+8 weeks**, sent by the user | §5.5 |
| **D17** (revised) | Link to exam-level pages on AoPS and LIVE as reading options? | **Yes**, page links only (AoPS Wiki "Problems" page; LIVE exam page); never files; ask the MAA about naming copy sources | §5.3 |
| D18 | Approve Workers Paid ($5/month) if needed? | **Yes** | §10.1, §11.3 |
| **D19** (new) | Post-resolution solution links: which sites? | **AoPS Wiki and LIVE**; drop LIVE if you prefer to send no traffic to a competitor | §5.3, §8.6 |
| **D20** (new) | Run the booklet-workflow test with 5–8 students (13+) in Phases 1–2? | **Yes**; the user recruits through a coach or math circle, with parental awareness and a consent form; local mode and voluntary backup sharing only | §14.1, §15 |
| **D21** (new) | Alpha audience | **Closed first**; open at an unlisted URL only after counsel reviews the privacy notice | §14.1 |
| **D22** (new) | Age-screen timing | **Before the first feature that needs it** (beacon or account), unknown age treated as under-13; if counsel says otherwise, on the first practice screen | §10.9 |
| **D23** (new) | Share-progress links for under-13 users (R1.1) | **13+ only** unless counsel agrees an identifier-free, student-sent summary is fine for under-13 | §2.4 |
| **D24** (new) | Retry before reveal as the default | **On** (students can turn it off) | §8.6 |

---

## Appendix A. DDL

### A.1 Content and ML store (`build/content.sqlite`, never deployed)

```sql
-- Identity -------------------------------------------------------------------
CREATE TABLE contest_exam (
  exam_id       TEXT PRIMARY KEY,                      -- 'amc10-2022a', 'amc10-2021fa', 'aime-2023ii', 'aime-1995', 'orig-set-01'
  contest       TEXT NOT NULL CHECK (contest IN ('ajhsme','amc8','ahsme','amc10','amc12','aime','usajmo','usamo','original')),
  year INTEGER,
  variant       TEXT NOT NULL DEFAULT '' CHECK (variant IN ('','a','b','fa','fb','i','ii')),  -- fa/fb = 2021 Fall
  n_problems    INTEGER NOT NULL,
  time_limit_s  INTEGER,                               -- per exam, not per contest
  scoring_rule  TEXT NOT NULL CHECK (scoring_rule IN ('amc8_1_0','amc_6_1.5_0','aime_1_0','proof_7','none'))
);
CREATE TABLE exam_link (                               -- outbound link targets, human-verified per exam
  exam_id TEXT PRIMARY KEY REFERENCES contest_exam(exam_id),
  aops_exam_slug TEXT,                                 -- '2021_Fall_AMC_10A_Problems'
  aops_problem_tpl TEXT,                               -- '{exam_slug}/Problem_{n}'
  live_exam_path TEXT,                                 -- '/past-contests/amc10/2025A'
  live_problem_tpl TEXT,                               -- '{exam_path}/problem/{n}'
  link_verified_by TEXT, link_verified_at TEXT         -- C18 requires both when links are enabled
);
CREATE TABLE problem (
  problem_id    TEXT PRIMARY KEY,                      -- 'p_' + 10-char base32, stable forever
  problem_idx   INTEGER NOT NULL UNIQUE,               -- dense, append-only; keys per-user blobs (build check)
  origin        TEXT NOT NULL CHECK (origin IN ('maa','original')),
  tier          TEXT NOT NULL CHECK (tier IN ('B','M','O')),
  answer_format TEXT NOT NULL CHECK (answer_format IN ('mc5','int_0_999','proof')),
  slug          TEXT NOT NULL UNIQUE,                  -- 'amc10-2022a-14' or 'o-0042'
  has_diagram   INTEGER NOT NULL DEFAULT 0,
  primer_of     TEXT,                                  -- technique tag_id for Tier O primers
  published     INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);
CREATE TABLE problem_slot (                            -- AMC 10/12 shared → one problem, two slots
  exam_id TEXT NOT NULL REFERENCES contest_exam(exam_id),
  number  INTEGER NOT NULL,
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  PRIMARY KEY (exam_id, number)
);
CREATE INDEX problem_slot_problem ON problem_slot(problem_id);

-- Rights ---------------------------------------------------------------------
CREATE TABLE rights_grant (
  rights_id TEXT PRIMARY KEY, holder TEXT NOT NULL,
  basis TEXT NOT NULL CHECK (basis IN ('fact','maa_written_permission','own_cc_by_sa','contributor_cla','other_written')),
  scope_json TEXT NOT NULL,                            -- {"contests":[...],"years":[a,b],"layers":[...],"commercial":false}
  document_ref TEXT, attribution_tpl TEXT NOT NULL,
  granted_at TEXT, expires_at TEXT, revoked_at TEXT
);
CREATE TABLE problem_rights (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  layer TEXT NOT NULL CHECK (layer IN ('metadata','statement','choices','diagram','solution','hint')),
  rights_id TEXT NOT NULL REFERENCES rights_grant(rights_id),
  PRIMARY KEY (problem_id, layer)
);

-- Sources (immutable) ----------------------------------------------------------
CREATE TABLE source_record (
  source_id TEXT PRIMARY KEY,                          -- sha256 of payload
  problem_id TEXT REFERENCES problem(problem_id),
  source_kind TEXT NOT NULL CHECK (source_kind IN ('maa_official_pdf','maa_supplied_file','official_key_page',
               'author_yaml','dataset_answer_column','aops_key_page_read','maa_item_stats','e2h_numeric')),
  retrieved_from TEXT NOT NULL, retrieved_at TEXT NOT NULL,
  payload_path TEXT NOT NULL, sha256 TEXT NOT NULL,
  rights_id TEXT REFERENCES rights_grant(rights_id), notes TEXT
);
CREATE TRIGGER source_record_immutable BEFORE UPDATE ON source_record BEGIN SELECT RAISE(ABORT,'immutable'); END;

-- Content (versioned; Tier O now, Tier M later) ------------------------------------
CREATE TABLE problem_content (
  content_id TEXT PRIMARY KEY,
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  version INTEGER NOT NULL,
  derived_from TEXT NOT NULL REFERENCES source_record(source_id),
  transcription_json TEXT,                             -- Tier M: two independent entries + diff result
  processed_src TEXT NOT NULL, choices_json TEXT, transforms_json TEXT NOT NULL,
  macros_version TEXT NOT NULL, renderer TEXT NOT NULL,   -- 'katex@0.19.1+dompurify@3.4.17'
  statement_html TEXT, choices_html_json TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','checked','approved','withdrawn')),
  created_at TEXT NOT NULL, UNIQUE (problem_id, version)
);
CREATE TABLE answer_key (
  problem_id TEXT PRIMARY KEY REFERENCES problem(problem_id),
  answer_letter TEXT CHECK (answer_letter IN ('A','B','C','D','E')),
  answer_int INTEGER CHECK (answer_int BETWEEN 0 AND 999),
  accepted_alt_json TEXT,
  key_source_grade TEXT NOT NULL CHECK (key_source_grade IN ('official_booklet','official_key_page','secondary_agreed')),
  primary_source_id TEXT NOT NULL REFERENCES source_record(source_id),
  second_source_id TEXT REFERENCES source_record(source_id),
  entered_by TEXT NOT NULL, verified_by TEXT NOT NULL, verified_at TEXT NOT NULL,
  CHECK ((answer_letter IS NULL) <> (answer_int IS NULL)),
  CHECK (key_source_grade <> 'secondary_agreed' OR second_source_id IS NOT NULL)
);
CREATE TABLE solution (                                -- our own hints/solutions only
  solution_id TEXT PRIMARY KEY, problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  level INTEGER NOT NULL CHECK (level IN (1,2,3)), author TEXT NOT NULL, licence TEXT NOT NULL,
  src TEXT NOT NULL, html TEXT, version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','approved','withdrawn'))
);
CREATE TABLE original_meta (
  problem_id TEXT PRIMARY KEY REFERENCES problem(problem_id),
  program TEXT NOT NULL CHECK (program IN ('on_ramp','primer')),
  primer_role TEXT CHECK (primer_role IN ('core','stretch','transfer')),
  intended_band TEXT NOT NULL, author TEXT NOT NULL, blind_solver TEXT, blind_match INTEGER,
  drafted_by TEXT NOT NULL DEFAULT 'human' CHECK (drafted_by IN ('human','llm')),
  authoring_minutes INTEGER                            -- feeds the D6 throughput estimate
);

-- Diagrams ---------------------------------------------------------------------
CREATE TABLE diagram (
  diagram_id TEXT PRIMARY KEY,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('pdf_vector','pdf_raster','maa_file','asy','tikz')),
  source_code TEXT, source_sha256 TEXT,
  original_asset_sha256 TEXT NOT NULL, original_mime TEXT NOT NULL,
  original_w INTEGER, original_h INTEGER, original_dpi INTEGER, retrieved_from TEXT NOT NULL,
  natural_width_pt REAL, min_label_pt REAL,            -- for C19
  not_to_scale INTEGER, not_to_scale_evidence TEXT,
  alt_text TEXT, long_description TEXT, alt_author TEXT, alt_reviewed_by TEXT, alt_gives_away_answer INTEGER,
  display_asset_sha256 TEXT,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('unreviewed','auto_pass','auto_fail','human_approved','rejected')),
  rights_id TEXT REFERENCES rights_grant(rights_id)
);
CREATE TABLE diagram_asset (
  asset_sha256 TEXT PRIMARY KEY, diagram_id TEXT NOT NULL REFERENCES diagram(diagram_id),
  mime TEXT NOT NULL, width INTEGER, height INTEGER, viewbox TEXT,
  variant TEXT NOT NULL DEFAULT 'default' CHECK (variant IN ('default','narrow')),
  method TEXT NOT NULL CHECK (method IN ('original','compiled','extracted','human_redrawn')),  -- no 'traced', no 'ai'
  toolchain_json TEXT, derived_from TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE problem_diagram (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  diagram_id TEXT NOT NULL REFERENCES diagram(diagram_id),
  role TEXT NOT NULL CHECK (role IN ('statement','choice_A','choice_B','choice_C','choice_D','choice_E','solution_1','solution_2','solution_3')),
  ord INTEGER NOT NULL, anchor_token TEXT NOT NULL,
  PRIMARY KEY (problem_id, role, ord)
);

-- Verification and review ------------------------------------------------------
CREATE TABLE check_result (
  content_id TEXT NOT NULL,                            -- problem_content id, 'key:'||problem_id, or 'exam:'||exam_id
  check_id TEXT NOT NULL,                              -- 'C01'..'C20'
  result TEXT NOT NULL CHECK (result IN ('pass','warn','fail')),
  detail_json TEXT, ack_by TEXT, ack_note TEXT, run_at TEXT NOT NULL,
  PRIMARY KEY (content_id, check_id, run_at)
);
CREATE TABLE review_decision (
  decision_id TEXT PRIMARY KEY, content_id TEXT, diagram_id TEXT, reviewer TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approve','reject','send_back','use_original_raster')),
  checks_hash TEXT NOT NULL, note TEXT, decided_at TEXT NOT NULL
);

-- Taxonomy -----------------------------------------------------------------------
CREATE TABLE tag (
  tag_id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('domain','topic','technique')),
  parent_id TEXT REFERENCES tag(tag_id), name TEXT NOT NULL, definition TEXT NOT NULL, use_when TEXT,
  status TEXT NOT NULL CHECK (status IN ('active','merged','retired')), merged_into TEXT REFERENCES tag(tag_id)
);
CREATE TABLE problem_tag (                             -- human tags only
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), tag_id TEXT NOT NULL REFERENCES tag(tag_id),
  role TEXT NOT NULL CHECK (role IN ('primary','secondary')),
  tagger TEXT NOT NULL, tagged_at TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
  double_tag_sample TEXT CHECK (double_tag_sample IN ('random','targeted')),
  PRIMARY KEY (problem_id, tag_id, tagger)
);
CREATE TABLE tag_candidate (                           -- from student "Which idea did you use?" votes (R1.1 aggregation)
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), tag_id TEXT NOT NULL REFERENCES tag(tag_id),
  votes INTEGER NOT NULL, other_votes INTEGER NOT NULL DEFAULT 0,
  first_seen TEXT NOT NULL, last_seen TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','confirmed','rejected')),
  decided_by TEXT, decided_at TEXT,
  PRIMARY KEY (problem_id, tag_id)
);
CREATE TABLE tag_soft_prereq (from_tag TEXT, to_tag TEXT, author TEXT, PRIMARY KEY (from_tag, to_tag));  -- unused in R1

-- ML output (kept separate) -------------------------------------------------------
CREATE TABLE scale_version (
  scale_id TEXT PRIMARY KEY,                           -- 'v1'
  ref_population TEXT NOT NULL,                        -- 'US AMC 10 contest-day takers; mu10(y)=0'
  alpha REAL, beta REAL,                               -- D = alpha + beta*b
  anchors_json TEXT NOT NULL,                          -- [{"group":"amc10_1_5","D":1.25},{"group":"amc12_21_25","D":4.0}]
  frozen_at TEXT
);
CREATE TABLE population_offset (
  scale_id TEXT NOT NULL REFERENCES scale_version(scale_id), run_id TEXT NOT NULL,
  population TEXT NOT NULL CHECK (population IN ('amc8','amc10','amc12','aime')),
  mu REAL NOT NULL, mu_sd REAL NOT NULL, sigma_pop REAL,
  PRIMARY KEY (scale_id, run_id, population)
);
CREATE TABLE difficulty_observation (
  obs_id TEXT PRIMARY KEY, problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  source TEXT NOT NULL CHECK (source IN ('maa_pct_correct','e2h_amc','aops_position_group','author_estimate',
          'site_on_screen','site_pdf_viewer','site_exam_sheet','site_worksheet','site_web_pointer','site_beacon',
          'mohs','expert_pairwise')),                  -- no 'site_self_report': never used for items
  value REAL NOT NULL, n INTEGER, n_answered INTEGER, omit_rate REAL, population TEXT, year INTEGER,
  provenance TEXT NOT NULL, licence_note TEXT
);
CREATE TABLE model_run (
  run_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('base_fit','item_refit','joint_validation','sensitivity','learner_replay')),
  fit_method TEXT NOT NULL CHECK (fit_method IN ('nuts','laplace','advi','position_prior')),
  code_commit TEXT NOT NULL, data_snapshot TEXT NOT NULL, params_json TEXT NOT NULL, metrics_json TEXT,
  scale_id TEXT REFERENCES scale_version(scale_id), created_at TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE difficulty_estimate (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), run_id TEXT NOT NULL REFERENCES model_run(run_id),
  b_mean REAL NOT NULL, b_sd REAL NOT NULL, guess_c REAL NOT NULL,
  d_display REAL NOT NULL, d_sd REAL NOT NULL,         -- d_sd includes population-offset uncertainty
  state TEXT NOT NULL CHECK (state IN ('prior_only','provisional','calibrated')),
  n_clean INTEGER NOT NULL, has_official INTEGER NOT NULL, anchor_eligible INTEGER NOT NULL DEFAULT 0,
  flags_json TEXT,
  PRIMARY KEY (problem_id, run_id)
);
```

### A.2 Runtime store (D1; Drizzle schema in `packages/db/src/schema.ts`)

Better Auth's tables (`user`, `session`, `account`, `verification`) are generated into the same Drizzle schema and migrated by drizzle-kit, ordered so foreign keys resolve [R1-28].

```sql
CREATE TABLE user_profile (
  user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  age_attested_13plus INTEGER NOT NULL CHECK (age_attested_13plus = 1),
  self_level TEXT, goal_contest TEXT, goal_target TEXT, goal_date TEXT,
  preset TEXT NOT NULL DEFAULT 'standard' CHECK (preset IN ('easier','standard','challenge')),
  explain_level TEXT NOT NULL DEFAULT 'full' CHECK (explain_level IN ('full','brief','off')),
  adaptive_enabled INTEGER NOT NULL DEFAULT 1, show_difficulty_pre INTEGER NOT NULL DEFAULT 0,
  retry_before_reveal INTEGER NOT NULL DEFAULT 1,
  max_booklets INTEGER NOT NULL DEFAULT 2 CHECK (max_booklets IN (1,2,3)),
  shortcuts_enabled INTEGER NOT NULL DEFAULT 1, research_consent INTEGER NOT NULL DEFAULT 0,
  booklet_library_json TEXT,                           -- {"have":[exam_id…],"reserved":[exam_id…]}
  reading_source_json TEXT,                            -- {"default":"paper","per_exam":{"amc10-2024a":"pdf"}}
  created_at INTEGER NOT NULL, last_active_at INTEGER NOT NULL
);

CREATE TABLE user_state (                              -- ONE row per user: 1 read per serve, 1 write per submit
  user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,                         -- 'elo-topics-3'
  theta_json TEXT NOT NULL,                            -- §12.2
  probs_blob BLOB NOT NULL,                            -- sparse 5-byte records (idx u16, flags u8, last_seen_day u16)
  review_blob BLOB NOT NULL,                           -- 6-byte records (idx u16, box u8, due_day u16, reason u8)
  recent_ts_json TEXT NOT NULL,
  state_version INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE attempt (                                 -- append-only; no secondary index; no FK cascade
  user_id TEXT NOT NULL,
  attempt_key TEXT NOT NULL,                           -- client ULID; retry-safe idempotency + time order
  problem_id TEXT NOT NULL, session_id TEXT, seq INTEGER,
  slot TEXT CHECK (slot IN ('core','stretch','review','warmup','custom','exam','quick_log')),
  template_id TEXT, pred_p REAL, sel_p REAL,           -- from the verified serve token (two-stage product for worksheets)
  source TEXT NOT NULL CHECK (source IN ('on_screen','pdf_viewer','exam_sheet','worksheet','web_pointer','self_report')),
  timing_mode TEXT NOT NULL CHECK (timing_mode IN ('visible_active','wall_clock','exam_total','none')),
  time_ms INTEGER, answered_at_ms INTEGER,             -- answered_at_ms: exam splits, pacing only
  response TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('correct','wrong','omit','skip','timeout','revealed','too_hard',
          'too_easy','abandoned','unavailable')),
  hints_used INTEGER NOT NULL DEFAULT 0, technique_hint INTEGER NOT NULL DEFAULT 0,
  solution_viewed_before INTEGER NOT NULL DEFAULT 0, saw_answer_first INTEGER NOT NULL DEFAULT 0,
  is_first INTEGER NOT NULL, is_clean INTEGER NOT NULL,
  self_error TEXT CHECK (self_error IN ('slip','misread','method','time','guess')),
  tech_vote TEXT,                                      -- technique tag_id or 'other'
  arm TEXT, scale_id TEXT NOT NULL, model_version TEXT NOT NULL, release_id TEXT NOT NULL,
  client_ts INTEGER, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, attempt_key)
) WITHOUT ROWID;
-- insert with ON CONFLICT (user_id, attempt_key) DO NOTHING

CREATE TABLE practice_session (
  user_id TEXT NOT NULL, session_id TEXT NOT NULL,     -- ULID
  kind TEXT NOT NULL CHECK (kind IN ('adaptive_on_screen','worksheet','custom','exam','review','warmup','quick_log')),
  spec_json TEXT NOT NULL,                             -- includes booklets chosen and worksheet shape
  timed INTEGER NOT NULL, time_limit_s INTEGER,
  started_at INTEGER NOT NULL, ended_at INTEGER,
  n_served INTEGER, n_correct INTEGER, score REAL,     -- written once at session end; score = first submission
  PRIMARY KEY (user_id, session_id)
) WITHOUT ROWID;

CREATE TABLE override_event (
  user_id TEXT NOT NULL, event_key TEXT NOT NULL,      -- ULID
  kind TEXT NOT NULL CHECK (kind IN ('too_hard','too_easy','not_topic','remove_review','adaptive_off',
       'adaptive_on','preset_change','level_reset','library_change','retry_toggle','reading_source_change')),
  problem_id TEXT, tag_id TEXT, template_id TEXT, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_key)
) WITHOUT ROWID;

CREATE TABLE miss_note (                               -- one upserted row per problem; ≤ 140 chars
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  note TEXT NOT NULL CHECK (length(note) <= 140),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
) WITHOUT ROWID;

CREATE TABLE bookmark (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL, note TEXT CHECK (length(note) <= 500), created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
) WITHOUT ROWID;

CREATE TABLE beacon_batch (                            -- anonymous; one row per session; no IP, no identifier
  day INTEGER NOT NULL, batch_id TEXT NOT NULL,
  release_id TEXT NOT NULL, payload_json TEXT NOT NULL, -- incl. weeks_since_first_use, sessions_this_week
  PRIMARY KEY (day, batch_id)
) WITHOUT ROWID;

CREATE TABLE content_flag (
  flag_key TEXT PRIMARY KEY,                           -- ULID
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  problem_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('wrong_key','render','diagram','typo','rights','broken_link','other')),
  note TEXT CHECK (length(note) <= 1000), status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL
);

CREATE TABLE rate_bucket (                             -- auth endpoints only, if the ratelimit binding is unavailable
  bucket_key TEXT PRIMARY KEY, tokens REAL NOT NULL, refilled_at INTEGER NOT NULL
);

CREATE TABLE deletion_queue (
  user_id TEXT PRIMARY KEY, requested_at INTEGER NOT NULL, purged_through TEXT, done_at INTEGER
);

CREATE TABLE data_request_log (                        -- audit; pseudonym hash only
  request_id TEXT PRIMARY KEY, user_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('export','delete')), completed_at INTEGER NOT NULL
);
```

### A.3 Device store (IndexedDB database `trainer`, schema v2; never sent except as listed)

| Object store | Key | Contents | Leaves the device? |
|---|---|---|---|
| `meta` | `'v'` | schema version, `first_use_day`, age-screen result, persistence result, install state | Never (age result never; `weeks_since_first_use` only inside a 13+ beacon) |
| `state` | `'me'` | θ JSON, probs blob, review blob (same layouts as §12.2) | Only on account conversion or in a transfer code/backup the student makes |
| `attempts` | `attempt_key` | last 5,000 attempt records (A.2 shape) | Account sync (13+); beacon summary (13+) |
| `drafts` | `exam_id` / `session_id` | in-progress answer sheets with `answered_at_ms` | Never |
| `notes`, `bookmarks`, `settings`, `library` | natural keys | as named | Account sync (13+) |
| `pdf_files` | `sha256` | exam_id, n_pages, detector_version, status, crops[], has_solution_markers, added_at (bytes in OPFS `pdf/{sha256}.pdf`) | **Never** |
| `outbox` | ULID | queued grade/attempt/beacon requests with idempotency keys | Sent when online |

---

## Appendix B. Starting-value index

Every value is **START**: a starting value to be tuned with data, living in `packages/core/src/config/defaults.ts` or `ml/config/defaults.toml`.

| Area | Values | Section |
|---|---|---|
| Display anchors | AMC 10 #1–5 → 1.25; AMC 12 #21–25 → 4.0; sanity bands | §7.3 |
| Year assumptions | μ₁₀(y) = 0; year term SD 0.2; later random walk 0.1/yr | §7.2 |
| MAA likelihood | 20 GH nodes; φ ~ LogNormal(log 200, 1); omit > 40% or \|b_A − b_B\| > 0.5 → σ ×3; per-source δ prior N(0, 0.5) | §7.4 |
| Offsets | Solid requires offset SD < 0.2 logit | §7.5 |
| States | sd_D < 0.35; n_clean ≥ 30; coverage 0.75–0.85 | §7.7 |
| Refit | Monthly; drift alarm 0.1 logit; publish block 5% of solid items > 0.5 D | §7.6, §10.10 |
| Learner | λ_g 0.4; U(n) a = 1.0, b = 0.05; topic weights 0.7/0.3; shrink n/(n+5); hint y 0.7/0.4; re-attempt/retry/self-report s 0.5; retry floor c′ 0.25 (mc5); technique-hint retry y 0.7; idle SD +0.02/week | §8.2, §8.3 |
| Clean | ≥ 20 s; exam ≥ 10 min; wall clock cap 30 min; missingness flag 0.3 logit | §8.3 |
| Sessions | Slot mix 50/25/25; preset bands; band widening 0.05 × 3, min 10; softmax top 50, T = 1.0; score weights | §8.5.1 |
| Worksheets | maxBooklets 2; unfilled-slot penalty 3.0; seen penalty 0.5/item; booklet softmax top 20, T = 1.0; slot moves to booklet 2 at +0.5; topic cap ⌈N/4⌉; reserve latest year per contest | §8.5.3 |
| Review | +3/+7/+21/+60 days; review cap 25% | §8.7 |
| Explanations | T2 n ≥ 8, z ≤ −2 Holm; T3 ≥ 20; T4 ≥ 3 of 10; T6 ≥ 21 days and ≥ 5; wording 5/15; band edges 0.4/0.6/0.8; early sign z ≤ −1.5, n ≥ 6, deficit ≥ 2, max 1 shown | §8.8 |
| Progress | Frontier windows 30/30 days, n ≥ 5 per bucket; pace uses exams with ≥ 80% in-order entry; own-median line after 3 exams | §8.9 |
| Cold start | Self-report table; warm-up 8 items; goal nudge 6 weeks | §8.10 |
| Overrides | −0.10 stretch / +0.05 core; review at > 25% too-hard | §8.11 |
| Tagging | κ CI upper < 0.6 → merge; ≥ 20 positives per technique; tag candidate confirm at ≥ 5 votes | §8.4 |
| Content | On-ramp 40; primers 60 (15 × 4); pilot 10 + 10; R1 floor 40 total, ≥ 20 on-ramp; on-screen default at ≥ 3× session length; *couldn't find it* alert 10% | §5.4, §9.4.6, §14.3, §17 |
| Viewer | Number x tolerance 12 pt; line y tolerance 2 pt; header/footer band 6%, repeat ≥ 50% pages; column gap 40 pt; crop margins 6/8 pt; first crop ≤ 3 s laptop / ≤ 8 s phone; memory < 300 MB | §10.6 |
| Persistence | Install prompt after 2nd session or 1st exam; re-show after 30 days once; backup nudge at 50 attempts then monthly; transfer code < 32 KB, last 200 attempts | §10.7 |
| Alpha | Cohort 5–8 then ≤ ~30; exit ≥ 70% weekly logging for 3 weeks; *couldn't find it* < 10% | §14.1 |
| Product metrics | 4-week return review threshold 20%; retention fields capped at 52 weeks / 7 sessions | §8.12 |
| Platform | Token exp 24 h; WAF 60/10 s; grade 30/min; import 2,000 rows/user/day; purge 20k rows/day; sync jitter 0–6 h; 70% alerts; rows_written ≤ 3 per attempt; ~10 requests per anonymous visitor | §10, §11, §13 |
| Privacy | Inactive 18 months (attempts) / 24 months (accounts); beacon 24 months; takedown < 4 h | §13.3, §5.7 |
| Checks | SSIM < 0.90 warn; formula caps 8 KB / 64 KB; diagram label ≥ 11 CSS px at 343 px | §6.6, §13.1 |
| Gate G-M | End of Phase 3 (~week 13); follow-up +8 weeks | §5.5 |

---

## Appendix C. Round 2 verification log (checked 2026-11-17)

| # | Question | Source | Result | Used in |
|---|---|---|---|---|
| W-1 | Current WebKit policy for script-writable storage on non-installed sites; Home Screen apps | [WebKit Tracking Prevention](https://webkit.org/tracking-prevention/) | 7-day cap on all script-writable storage (JS cookies, IndexedDB, LocalStorage, SessionStorage, service-worker registrations and cache) after 7 days of browser use without user interaction (click, tap or keyboard entry; not scrolling). "The first-party domain of home screen web applications is exempt"; their website data is kept separate from Safari | §10.7, §2.1, R-P3 |
| W-2 | `navigator.storage.persist()` and quotas in Safari | [WebKit: Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/) (Aug 2023, Safari 17) | WebKit grants persistence "based on heuristics like whether the website is opened as a Home Screen Web App"; browser-app origin quota up to 60% of disk, overall 80%; Home Screen apps get the same quotas; eviction is LRU per origin, persistent origins protected from storage-pressure eviction | §10.7 |
| W-3 | Does persistence exempt a Safari tab from proactive eviction? | [MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) | Safari proactively deletes script-created data after seven days of browser use without interaction when cross-site tracking prevention is on; persistence is documented to skip storage-pressure eviction only. No source says `persist()` exempts a tab from the 7-day rule → treated as no protection | §10.7 |
| W-4 | Recent WebKit bugs in this area | [WebKit bug 299531](https://bugs.webkit.org/show_bug.cgi?id=299531) | localStorage read/write failure during the tracking-prevention window, called unintended; fix committed 2025-10-10 → test on real devices | §10.7 |
| W-5 | pdf.js version, licence, size | npm registry and unpkg, measured | `pdfjs-dist` 6.5.438, Apache-2.0; `build/pdf.min.mjs` 474 KB raw / 136 KB gzip; `build/pdf.worker.min.mjs` 1.27 MB raw / 379 KB gzip → ≈ 515 KB gzip, lazily loaded (V1's "400 KB" corrected) | §10.1, §10.6 |
| W-6 | pdf.js text-layer positions for boundary detection | pdfjs-dist type definitions and developer guides (e.g. [Nutrient: PDF.js coordinate systems](https://www.nutrient.io/blog/pdfjs-coordinate-systems-pdf-to-screen/)) | `getTextContent()` items carry `str`, `transform` (x = [4], y = [5], scale ≈ font size), `width`, `height`, `hasEOL`; PDF space has a bottom-left origin in points; `viewport.convertToViewportPoint` maps to screen → numeral-anchored detection is feasible on text PDFs; scanned PDFs have no text layer | §10.6.3 |
| W-7 | Is linking to AoPS Wiki pages acceptable practice? | [AoPS Terms of Service](https://artofproblemsolving.com/company/tos) | The terms say nothing about linking. They bar reproducing or commercially exploiting "any portion of the Services" and let AoPS limit access frequency. A plain hyperlink reproduces nothing; bot protection concerns automated access, not a student's click. Inference, not legal advice; we never fetch, frame, embed or prefetch | §5.1, §5.3 |
| W-8 | AoPS per-problem slug patterns by era | Wayback Machine CDX index (archive.org, not AoPS) | Archived 200 responses exist for `2023_AIME_I_Problems/Problem_5`, `2019_AMC_8_Problems/Problem_5`, `2001_AMC_12_Problems/Problem_5`, `2000_AMC_10_Problems/Problem_5`, `2021_Fall_AMC_10A_Problems/Problem_5`, and exam-level `2019_AMC_10B_Problems` → slugs vary by era; 2021 Fall exams need their own IDs | §4.3, A.1 `exam_link` |

**Still unverified (carried forward):** whether pdf.js 6.x needs `'wasm-unsafe-eval'` under our CSP for any image decoder (spike); whether LIVE's printable PDFs contain answers (affects the solution-marker warning only); Screen Wake Lock behaviour in iOS Home Screen apps; Free-plan availability of the Workers `ratelimit` binding; Better Auth cookie renaming and IP-capture option names; completeness of the archived MAA statistics; LIVE's signed-in features.
