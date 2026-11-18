# Competition Math Trainer: Implementation Blueprint, Version 1

Status: revised after Refinement Round 1. Date: 2026-11-17. Working name: **the Trainer** (repo `amc-problem-trainer`). Supersedes `initial_proposal.md` (V0); this document is self-contained. Dispositions of every review finding are in `refinement_1.md` under "Dispositions".

## What changed from V0

1. **The content strategy was rebuilt around where the problem actually lives.** V0 made "pointer" pages (a link to someone else's copy of the problem) the default R1 experience. The review showed that this quietly broke timing, spoiler safety, clean calibration data, diagrams and accessibility for about 99% of R1 content. V1 replaces it with **Tier B (Booklet)**: the student works from their own copy of the exam (paper, or a PDF they obtained lawfully), and the site acts as the answer sheet, coach and record-keeper. The two Tier B flows that work well are **exam answer-sheet mode** and the **adaptive worksheet**, a set chosen up front and solved on paper. Single-problem link-outs drop to a last resort (§4.2–4.4).
2. **The on-screen experience is promised only where we hold the rights.** Problem-on-the-page, preserved diagrams, alt text, the reveal gate and per-problem timing apply to Tier O (originals) now and Tier M (MAA-licensed) if permission arrives. Positioning and exit criteria now say this plainly (§1.4, §13.3).
3. **Release sequencing is tied to the MAA response.** A "no-regret" track gets built under every outcome. A decision gate (G-M) picks between "MAA-licensed content becomes the default" and "booklet edition plus originals" (§4.5). The original-problem set has a planning size and a focus: AMC 8 to early AMC 10, where on-screen practice matters most (§4.6).
4. **The difficulty scale is anchored where the data identify it.** The display map is affine, frozen on two AMC 10/12 anchor groups. AMC 8 and AIME values are estimates carrying their population-offset uncertainty, and they cannot be "calibrated" until that offset is pinned down (§6.3, §6.5, §6.7).
5. **The MAA-statistics likelihood is now correct.** It is a marginal (population-averaged) Beta-Binomial with Gauss–Hermite integration, bounded handling of omits, an explicit identifying assumption for year effects, DIF screening of shared items, and no double counting of E2H labels derived from the same MAA tables (§6.2, §6.4).
6. **Calibration is lighter and more honest.** One NUTS base fit, then monthly fixed-person item refits. No confidence badge may come from ADVI. "Calibrated" now needs posterior SD plus a 30-response floor, checked against empirical coverage. LightGBM/CORAL and text features are cut from R1 (§6.6–6.8).
7. **Learner-model and selector fixes.** Guessing-corrected gradient and information, a hard slot-band filter, a residual-based weak-topic test, numeric ability ranges hidden until a coverage check passes, and the missing `last_seen`/`last_practiced` data added to the state row (§7).
8. **Logging no longer drops the data that bias calibration.** Abandoned serves are recorded at no extra request cost, selection propensities are logged, and each attempt records `source` and `timing_mode`. An optional anonymous beacon lets local-mode and signed-out practice inform calibration, counsel-gated for under-13s (§7.3, §9.5–9.6).
9. **Platform corrections.** A CSP that works with KaTeX on static pages. A recounted D1 write budget (verified: index writes and deletes count), cut to about 30 rows per active user by keeping review and status in one state row and using `WITHOUT ROWID` tables. Throttled deletes, stable keyed pseudonyms in exports, hash-fragment routes instead of impossible dynamic static routes, and Workers Paid ($5) as the first fallback (§9–§12).
10. **The MVP is smaller and local-first.** R1 = exam answer sheets for modern exams, adaptive worksheets, on-screen originals, review, progress and Build, all working without an account, with OAuth sync as the last R1 milestone and an explicit cut line. Deferred: Tier M tooling, techniques on every problem, synopses, per-problem pointer pages, R2, experiment infrastructure and the new-item ML model (§13, §14).

---

## How to read this document

**Citation shorthand.** `[report §N]` points to `reports/Competition math trainer research.md`, sections in order: §1 LIVE; §2 competitors; §3 rights and datasets; §4 LaTeX and diagrams; §5 difficulty scale; §6 adaptive training and COPPA; §7 UI/UX; §8 architecture and costs. `[notes: file §Q]` points to `research_notes/Competition math trainer research/<file>.md`. `[R1-nn]` points to a finding in `docs/blueprint/refinement_1.md`, whose "Verification research" table (V1–V14) records the official-doc checks made on 2026-11-17.

**Labels.** **FACT** = verified, with a citation. **PROPOSAL** = a design decision made here. **START** = a numeric threshold, weight or size that is a *starting value to be tuned with data*, not a validated number. Every START value lives in `packages/core/src/config/defaults.ts` (core) or `ml/config/defaults.toml` (offline models); Appendix B indexes them. Nothing here is legal advice. Where a rule depends on law, it says "counsel to confirm".

**Resolved identifications (confirmed by the user).**
- The reference platform is **LIVE by Po-Shen Loh** (live.poshenloh.com/past-contests) [report §1].
- "AMC Trainer" is **amctrainer.com** (andrewboldi/AMC-Trainer) [report §2].
- The popular app with a broken site is **Trivial (amctrivial.com)** [report §2].
- "GetLayers" is the free, MIT-licensed **jamiemill/layers-skills** Claude Code skill set, used as a product-design aid (conceptual model, flows, surface audits) after checking which skills it contains [notes: ui_ux_references §D].

---

## 1. Product vision

### 1.1 The finished site, described from the end state

A student opens the site on a phone in study hall or on a laptop at home. The first screen shows the work, not promotion: **"Continue: 6 problems left in today's set"**, **"3 problems due for review"**, and, once the evidence supports it, **"Counting: 4 of your last 11 correct; at your level we'd expect about 7"** with a *Practice 10* button. Below sits one signature visual, the **difficulty curve**: a histogram of the bank on one 0–10 scale with the student's level drawn as a band. The same curve appears in the bank's difficulty filter, beside each problem after it is answered, and on the progress page. That idea comes from LIVE [report §1]. We add honest uncertainty: every rating carries a visible state (*Estimated*, *Provisional*, *Calibrated*) and the evidence behind it.

The site trains with three kinds of content, and it is honest about what each can do (§1.4):
- **On-screen problems** (originals now, MAA-licensed problems if permission arrives). LaTeX rendered ahead of time to accessible HTML+MathML, every diagram preserved or compiled from its own source and human-approved, real alt text, a reveal gate, hints and per-problem timing.
- **Booklet problems.** Every modern AMC 8/10/12 and AIME problem, which the student reads from their own copy of the exam. The site supplies the answer sheet with real timing and scoring, server grading, our topic tags, our calibrated difficulty, adaptive selection, review and progress.
- **Exams.** Any modern past contest, taken from the student's copy under real conditions (time limit, 6 / 1.5 / 0 scoring for AMC 10/12), entered on our answer sheet and graded in one step.

Practice comes in three forms that share one engine (`packages/core`):
1. **Train** (adaptive). The engine picks problems from the student's ability, topic levels, recent misses, due reviews and goal. Each pick has an evidence-gated **"why" chip** ("Review · You missed this 7 days ago"). On-screen sessions pick one problem at a time. Booklet sessions produce an **adaptive worksheet**: the whole set is chosen up front so the student can gather the booklets and work on paper.
2. **Build** (custom sets). Filters for contest, year, problem number, topic, difficulty and personal status, with a live count and a shareable link.
3. **Exam** (simulation). A full past contest with its real time limit and official scoring.

Misses enter a **review ladder** at +3, +7, +21 and +60 days (START). The progress page leads with actions, splits accuracy by difficulty band, and shows topic levels as band words with sample sizes. It has no streaks and no badges. The site works without an account: everyone starts in **local mode**, with progress on the device. Students 13 and older may sign in with Google or GitHub to sync. Running cost is $0 at launch, with a known $5/month first upgrade [report §8].

### 1.2 Working backward: what has to be true

| End-state property | Precondition | Where |
|---|---|---|
| One trustworthy difficulty scale | Logit core with posterior SD; affine display map frozen on identified AMC 10/12 anchors; population-offset uncertainty carried into AMC 8/AIME; confidence states validated by coverage | §6 |
| Useful with or without MAA permission | Tier B flows that keep attempts clean (answer sheet, worksheet); a focused original set; a gate that switches the default to Tier M if permitted | §4 |
| On-screen problems with exact math and figures | Rights per layer; KaTeX pipeline; diagram assets with checksums; publish gate | §4, §5 |
| Explainable adaptive picks | Small learner model, slot selector with hard bands, residual-based evidence gates, overrides | §7 |
| Unbiased data | Abandoned serves logged; propensities logged; `source` and `timing_mode` per attempt; contamination terms per source | §7.3, §9.5 |
| Spoiler safety | Keys and solutions never in static assets; server grading; reveal gate on on-screen problems; booklet flows that don't route through answer-bearing pages | §4.4, §9.5 |
| $0 operations | Static pages; client-filtered index; one state row per user; `WITHOUT ROWID` logs; batched grading | §9–§11 |
| Evidence the training helps | Logging from day one; random-at-difficulty option; time-sliced replay; a pre-registered study later | §7.11, §14 |

### 1.3 Explicit non-goals

- Out-archiving LIVE, which has 6,550 MAA-permitted problems with learned ratings [report §1]. We compete on what happens between problems.
- Social features (leaderboards, duels, public profiles) and gamification (streaks, badges, confetti, XP).
- Publishing MAA or AoPS text without permission, scraping AoPS, or bypassing bot protection.
- LLM-generated problems, solutions, diagrams or alt text published without full human verification.

### 1.4 What each content state delivers (honest claims)

| Capability | On-screen (Tier O; Tier M if permitted) | Booklet (Tier B) |
|---|---|---|
| Problem shown on our page | Yes | No: the student's own copy |
| Diagrams preserved, alt text, screen-reader math | Yes (our guarantee) | Depends on the student's copy |
| Reveal gate, hint ladder | Yes (hints where we wrote them) | Answer shown only after grading; no hints for MAA items in R1 |
| Per-problem timing | Yes (visible-tab active time) | Exam: total time only. Worksheet: optional per-item wall clock |
| Server grading, tags, calibrated difficulty, review, progress, adaptive selection, why-chips | Yes | Yes |
| Calibration data quality | Highest (clean, timed) | Good for exam sheets and paper worksheets; flagged when contamination is possible |

**R1 positioning (PROPOSAL):** "Calibrated difficulty with visible confidence, a review queue, explained adaptive picks, custom sets and real exam simulation for every modern AMC and AIME, working from your own booklets, plus a growing set of fully accessible on-screen original problems." We claim accessible diagrams and the reveal gate only for on-screen content [R1-10]. R1 reports the share of practice served on-screen as a tracked metric (§13.3).

---

## 2. User journeys

"R1" marks Release 1 support (§13). Pages are specified in §8.4.

### 2.1 Beginner: Maya, 12, preparing for her first AMC 8

1. **Landing (`/`).** She sees a one-line value statement, the difficulty curve and two buttons: *Start practicing* and *Browse problems*. There is no sign-up wall. (R1)
2. **Age screen (first practice).** A neutral birth month-and-year select, with no hint of the cutoff. She is under 13, so the site stays in **local mode** and remembers the result on the device, so going back doesn't change it. Copy: "Your progress stays on this device. You can download it as a file to move it." (R1)
3. **Level.** "Have you taken a math contest?" → *New to contests*. Prior near AMC 8 #6–8 with wide uncertainty (§7.8). (R1)
4. **Train, Easier preset, source "On-screen".** Because the original set concentrates on AMC 8 to early AMC 10 difficulty (§4.6), her first sessions are full on-screen problems with figures and alt text. She taps A–E; the server grades; the browser model updates. (R1)
5. **After a miss.** "Incorrect. The answer is (C)." Our hint ladder and solution are available for originals. A one-tap "What happened?" row can be dismissed. The problem joins her review ladder at +3 days. (R1)
6. **Her teacher hands out past AMC 8 booklets.** She switches the session source to *From my booklets*. The site builds a 10-problem worksheet ("2019 AMC 8 #7, 2021 AMC 8 #12, …"), grouped by booklet. She solves on paper and enters the answers when done. (R1)
7. **A week later.** Home shows "2 problems due for review" and "Getting started: Geometry (3 tried)", with no topic level yet because she has fewer than 5 attempts. (R1)
8. **Moving devices.** *Settings → Download my progress* gives a JSON file to import at home. (R1) Parent-consented accounts are a later decision (D9).

### 2.2 Intermediate: Daniel, 15, AMC 10 around 90, aiming for AIME

1. **Local first, sync later.** He practices without an account for a week, then signs in with Google (13+). The site stores the OAuth subject and email only, and uploads his local history after he confirms. (R1, final milestone)
2. **Goal and level.** Goal *AIME qualification via AMC 10*, date next November; self-report *AMC 10 ~90*, which puts 50% success near AMC 10 #14–15 [report §6]. He takes the 8-item warm-up (§7.8). (R1)
3. **Exam simulation.** He prints 2023 AMC 10B from his copy (or opens a PDF he has), opens `/exams/amc10/2023b`, presses *Start*, and works for 75 minutes. He fills the 25 bubbles (blank allowed) and submits once. The site shows his AMC score with official scoring, per-problem results, and difficulty for every problem now that he has answered. Misses go to review. (R1)
4. **Daily Train, Standard preset, source "From my booklets".** A 12-problem worksheet: about 6 core (predicted P 0.65–0.85), 3 stretch labelled *Stretch*, 3 review, no more than 2 in a row from one topic. Example chips: "Review · You missed this 7 days ago." / "Stretch · Harder than your usual level; students at your level get problems like this about half the time, counting lucky guesses" (shown only with ≥ 20 clean site attempts on the item). (R1)
5. **Override.** A stretch problem feels hopeless. He marks it *Too hard*. No ability penalty is applied, the outcome is logged as data (§7.3), and the next worksheet's stretch targets drop by 0.10. (R1)
6. **Custom set (`/sessions/new`).** Topic = Counting, Problem # 16–25, AMC 10 and 12, 2012–2024, Status = unseen → "47 problems". He takes 15 as a timed worksheet and copies the link (`/s#…`) to a friend. (R1)
7. **Progress.** Overall level as a band word on the curve, topic rows with attempt counts, accuracy by difficulty band, and a year × problem coverage heatmap per contest. (R1)

### 2.3 Advanced: Priya, 16, AIME 8, working toward USAJMO

1. **Challenge preset**, goal *AIME 10+*; contest window AIME #6–15 and AMC 12 #21–25. (R1)
2. **AIME exams** on the answer sheet: 3:00:00 timer, 15 three-digit fields accepting "7", "07" and "007", 1 point each. (R1)
3. **Technique review.** "Three of your last four misses involved complementary counting" appears only for items with human-confirmed technique tags and ≥ 3 misses in the window (§7.7). In R1 technique tags cover a priority subset only. (R1, partial)
4. **Olympiad phase (Phase 9, not R1).** Proof records, self-assessment against a rubric, expert pairwise difficulty, MOHS only with permission [report §2].

---

## 3. Competitor comparison summary

Full matrices are in [report §2]. Three findings drive the design:
1. **LIVE** has the right measurement idea and MAA permission, but thin training: no search, no custom mixed sets, no adaptive queue, no spaced review, answers and solutions visible before an attempt, no rating uncertainty, empty diagram alt text, and a client-side answer key [report §1].
2. **amctrainer.com and Trivial** have flexible drilling, but their difficulty is a fixed table keyed on problem number, and both depend on scraped AoPS content; Trivial broke when AoPS added Cloudflare protection [report §2].
3. **No competitor** combines learned, uncertainty-aware difficulty with explainable adaptive training. None treats the student's own booklet as a first-class practice mode with server grading and review.

### 3.1 Adopt / improve / reject

| Source | Adopt | Improve | Reject |
|---|---|---|---|
| LIVE | One scale reused everywhere; plain-English meaning; hint ladder; official AMC scoring; "Problem N in other years"; year×problem heatmap; public sample-student page | Confidence state and evidence count on every rating; y-axis and counts on the curve; reveal gate; server grading; real alt text | Spoilers by default; promo chrome over content; sessionStorage-only progress |
| amctrainer.com | Exam × subject × difficulty × year filters; review-missed; bookmarks; no sign-in to drill | Learned difficulty; full history | `ORDER BY RANDOM()` on D1 (~4.6k reads per serve); scraped AoPS text; confetti |
| Trivial | URL-encoded shareable sets | Sets carry the filter spec and a seed | Browser-time calls to a third-party wiki |
| SAT Question Bank | Live result count; count badges plus removable chips; answer behind an explicit toggle; redundant difficulty glyph | One page, live filters, URL state, phone card list | Pre-search wizard; Save-to-apply filters [report §7] |
| Alcumus | Logistic student-vs-problem model; topic-vs-review choice; seen problems down-weighted | Published selection rules; a reason per pick | Opaque selection; account gate |
| MathDash | Goal-linked framing | Outcome odds only once our own outcome data are calibrated | Unpublished qualification percentages |
| MOHS | Levels anchored to named reference problems; hide ratings until after an attempt | One noisy rater in a joint model (olympiad phase) | One rater presented as ground truth |
| amctrainer.org | — | — | Forced sign-in; invented outcome statistics |

---

## 4. Content strategy and rights model

### 4.1 Facts that constrain the design

- **FACT.** The MAA holds copyright in AMC/AIME problems. The 2023 booklet allows educational sharing with credit ("2017 AMC 8, Problem #21"); reproduction "for revenue-generating purposes requires written permission" (amcinfo@maa.org). The 2015 AMC 10B booklet said "Electronic copies of any type are strictly prohibited" [report §3; notes: datasets_and_licensing §Q3].
- **FACT.** AoPS's January 2025 DMCA notice got the MATH dataset disabled on Hugging Face and called Alcumus solutions "entirely proprietary". The AoPS wiki has no open licence, its ToS bars commercial reproduction, and it blocks automated access [report §3].
- **FACT.** Dataset licence tags are the uploader's claim; the same AIME set is CC0 under one uploader and MIT under another [report §3].
- **FACT.** *ETS v. Katzman* and *Chicago Bd. of Ed. v. Substance* found copying test questions was not fair use. AMC items are released after the contest, which weakens the analogy but does not remove the risk [report §3].
- **FACT.** LIVE, Dr. Xue's Math School and AoPS state they have MAA permission [notes: datasets_and_licensing §Q6]. LIVE exam pages link a "printable PDF" (for example `/images/past-contests/pdf/amc10-2025A-exam.pdf`, 17 pages, titled "2025 AMC 10A Problems: Printable Version"), with the answer key and solutions as separate links (checked 2026-11-17). Whether the PDF itself contains answers could not be machine-verified; a human checks before we mention it.
- **FACT.** Most problems have no free, spoiler-free official web page: the MAA sells past papers, its old statistics pages return 404, AoPS per-problem pages put solutions under the statement, and LIVE problem pages show the answer before an attempt [R1-09; report §1].
- **Inference (not legal advice).** Facts (exam, year, number, answer key, the topic a problem is about, our own difficulty estimate) are not protected, which is why a metadata layer is low-risk [notes: datasets_and_licensing §Q5].

### 4.2 Diagnosis: why "pointer as default" failed

V0's R1 default was a per-problem pointer page: our page showed the problem ID and an answer box, and linked to the problem elsewhere. The review traced five consequences, and together they hollow out the product:
1. **Timing breaks.** The student reads in another tab, so our visibility timer records only answer-entry time [R1-08].
2. **Spoilers and contaminated data.** The realistic link targets show the answer or solution next to the problem, which bypasses our reveal gate and contaminates "clean first attempts" [R1-09].
3. **The differentiators disappear.** Diagram fidelity, alt text and accessible math live on someone else's page [R1-10].
4. **"The problem is the focus" fails.** On a phone, every problem means a tab switch.
5. **Thin pages.** About 7k static pages holding an ID, tags and an optional synopsis cost files, tagging time and a little legal surface, and add almost nothing.

Patching each symptom would leave the core flow broken. V1 changes the flow instead. In the booklet tier, the problem is on paper or in the student's own PDF, in front of them, and **our page is the answer sheet**. A paper booklet holds no answers, our tab stays visible, and a whole exam or worksheet needs one setup step instead of one tab switch per problem. Link-outs to web pages survive only as a labelled last resort.

### 4.3 Content tiers (PROPOSAL)

Every problem record carries a `tier`. The build refuses to publish any field that the tier and its rights grant don't cover.

| Tier | Name | What we store | What users see | Rights basis | R1? |
|---|---|---|---|---|---|
| **B** | Booklet (formerly "P") | Exam, year, variant, number, verified answer key, our topic (and some technique) tags, our difficulty, diagram flag, shared-item mapping | Problem ID and MAA credit line on the exam page, answer sheet, worksheet rows, grading, tracking. **No statement text, no synopsis** | Facts and our own expression | **Yes**: modern exams (§4.7) |
| **O** | Original | Problems, hints, solutions and diagrams by us or volunteers | Full on-screen page | Our copyright; **CC BY-SA 4.0** proposed (D5) | **Yes**: focused set (§4.6) |
| **M** | MAA-licensed | Statement, choices and diagrams from MAA-supplied or official files, plus our own solutions | Full on-screen page | Written MAA permission recorded as a `rights_grant` with scope | Only after Gate G-M (§4.5) |
| **X** | Never | — | — | — | MATH and mirrors, AoPS-Scrape, AoPS wiki/forum text and solutions, NuminaMath `amc_aime` text, `synthetic_amc` [report §3] |

The synopsis field is dropped from R1. It cost 1–2 minutes per problem [R1-15], it was the one Tier B field carrying any expressive risk (R-L2), and bank rows work without it.

**Data-only inputs (never shown as content):**
- **Answer keys:** dataset answer columns as seeds only, always re-verified (§4.7). We credit those datasets in `/about/rights` as a courtesy.
- **Difficulty statistics:** MAA percent-correct tables (about 1999–2012, via the Wayback Machine), stored as numbers and used for calibration, never redistributed (D1b).
- **Easy2Hard-Bench E2H-AMC:** the Hugging Face card states CC BY-SA 4.0 [R1-45; V12]. We use only the numeric `item_difficulty`/`rating` columns, with attribution. Those values were fit to MAA percent-correct data, so they are **the same evidence in another form**. They fill gaps where we lack the raw MAA table, and they never enter the model alongside the raw table for the same item (§6.4).

### 4.4 Delivery modes and where each tier works

| Mode | Tier O / M (on-screen) | Tier B (booklet) | Data `source` |
|---|---|---|---|
| **Exam answer sheet** (`/exams/{contest}/{year}{variant}`) | Full exam rendered on screen (Tier M), or original sets | Student's copy + our timer, bubbles and one batched grade | `exam_sheet` |
| **Adaptive Train** | One problem at a time, on screen | **Adaptive worksheet**: set chosen up front, grouped by booklet, answers entered in any order | `on_screen` / `worksheet` |
| **Build** | On-screen session | Worksheet | same |
| **Review** | On-screen re-attempt | Worksheet rows | same |
| **Bank** (`/problems`) | Opens `/p/{slug}` | Opens the exam page focused on that problem | — |
| **Single-problem link-out** | — | Last resort only: an AoPS full-exam page (problems listed without inline solutions) on desktop, labelled "may show solutions nearby" | `web_pointer` (contamination term) |

**Where students get booklet copies.** We never host, proxy or deep-link MAA files. Copies come from schools and AMC competition managers (paper booklets), MAA purchases, or permitted publishers. Whether we may name LIVE's free printable versions as one option is decision D17. Every Tier B card has a *Couldn't find it* control (no update, logged as `unavailable`) and an *I saw the answer or a solution first* control (marks the attempt not clean). Settings let the student list the contests and years they have copies of, and Train draws only from that library. The default assumes all modern exams.

### 4.5 Release sequencing around the MAA response (Gate G-M)

The user sends the permission request in Phase 0 (D1); we never send it. The build then follows two tracks.

**No-regret track (built whatever the MAA says).** `packages/core` (learner model, selector, review, explanations), the answer sheet and worksheet, local mode, logging with `source`/`timing_mode`, verified answer keys, topic tagging, the MAA-statistics base fit, the Tier O pipeline and set, accounts and sync. Everything in R1 is on this track.

**Gate G-M** is evaluated at the earlier of an MAA reply or the end of Phase 3 (START: about week 12). Outcomes:

| Outcome | What happens |
|---|---|
| **Permission on acceptable terms** | R1 ships as planned (no launch delay). Phase 8 builds the Tier M tooling (PDF or source-file extraction, double-entry transcription, C16/C17, second reviewer) and imports a priority subset first (START: AMC 10/12 and AIME of the last 5 years, about 600 problems). Train's default source becomes "On-screen" wherever Tier M covers the student's window. Tier B stays for exams not yet imported. |
| **Permission with terms we can't accept, a refusal, or no answer** | R1 ships as the booklet edition plus originals. The user may re-send at +8 weeks (START). The local booklet viewer (§4.10) becomes the R1.1 candidate. Tier O growth stays continuous. Fair-use republication stays **not recommended** (D1 option d). |
| **Permission covers statistics but not text** | Same as the row above, with MAA statistics used openly (D1b). |

Why not wait for the MAA before building? Response time and terms are unknown [notes: datasets_and_licensing §Q7 gaps], and every R1 component is needed in both branches. Building the Tier M import pipeline before permission is the one item that would be wasted on a refusal, so it is deferred [R1-43].

### 4.6 Original-problem program (Tier O)

**Purpose in V1.** Originals are now the only R1 content that delivers the full on-screen experience, and the cleanest calibration data on the site. They are not a side project.

**Focus (PROPOSAL).** Concentrate the R1 set on D ≈ 0.5–2.5 (AMC 8 through AMC 10 #15 level) across all 18 topics. Three reasons: (1) beginners and under-13 students gain most from on-screen practice with hints and are least likely to have booklets; (2) easier problems are faster to write and verify; (3) common-person data between originals and booklet items in that range help link the AMC 8 population (§6.5). Harder originals come second, as technique drills.

**Size.** Planning value **100 problems for R1** (START), revised after the pilot. The pilot is the first 20 problems in Phase 1–2, with per-problem authoring time measured. Expect roughly 1.5–3 person-hours per verified problem with hints, solution and diagram (estimate, to be measured). The size stays decision D6.

**Format and verification.** One YAML file per problem (`content/original/o-0001.yaml`): statement LaTeX, choices or integer answer, intended band (for example "AMC 10 #11–15"), topic and technique tags, two hints, a solution, and diagram sources in Asymptote or TikZ. A second person solves it blind and must match the answer; any disagreement blocks it. LLM-drafted problems are marked `drafted_by: llm` and must be fully re-solved by a human, with human-authored diagram code. NuminaMath dropped LLM-made AMC variants for quality reasons [report §3].

### 4.7 Answer keys: sources and scope

R1 covers the **modern era**: AMC 8 1999+, AMC 10/12 2000+, AIME 1983+. AJHSME and AHSME move to R1.1 [R1-11]. Each key records a `key_source_grade`:
1. `official_booklet`: an MAA booklet PDF (from any host), stored with sha256 in the private content repo;
2. `official_key_page`: an MAA-published key page;
3. `secondary_agreed`: two independent secondary sources that agree (a dataset column plus an AoPS answer-key page read by a human). Flag UI shows "Answer key: community-verified".

A key enters the build only at grades 1–3, entered twice by hand (or seed plus one human read) with a diff. Disagreement blocks the exam (C11). There is no dataset for AMC 8 or most AMC 10 keys [report §3], so those are read by hand. Estimate: about 200 modern exams × about 10 minutes with double entry ≈ 35 hours (START estimate).

### 4.8 Rights fields and takedown

- Each published layer (`metadata`, `statement`, `choices`, `diagram`, `solution`, `hint`) has a `problem_rights` row pointing to a `rights_grant`. **Build invariant:** the static build fails if a published layer lacks a non-revoked grant whose scope covers it.
- **Kill switch:** set `rights_grant.revoked_at`, then run `pnpm content:release` to rebuild without the affected layers. Tier M falls back to Tier B; an original is withdrawn. Target **under 4 hours** from notice to removal (START). Runbook: `docs/runbooks/takedown.md`, dry-run before R1.
- Attribution comes from the grant: "2019 AMC 10A Problem #15 © Mathematical Association of America" on Tier B exam pages (MAA credit format), "… Used with permission" on Tier M, "Original problem © the Trainer contributors, CC BY-SA 4.0" on Tier O.

### 4.9 The MAA request (user sends; draft at `docs/rights/maa_request_draft.md`)

Pitch, following the LIVE and Xue precedent [report §3]: free, ad-free, non-commercial (D2); attribution in MAA format on every page; solutions written by us, never AoPS; removal on request within 4 hours. Questions to ask:
- (a) permission to display problems, choices and figures, with the scope (contests, years) and any conditions;
- (b) source or vector files for lossless diagrams;
- (c) use of archived item statistics for calibration (D1b);
- (d) whether naming a source of printable copies is acceptable;
- (e) whether an unpublished internal text copy for analysis is acceptable (D1e).

### 4.10 Candidate for R1.1: local booklet viewer (decision D14)

If Tier M never arrives, the best remaining way to put the problem in focus is to let the student open **their own PDF** in our page. pdf.js renders it locally, it is never uploaded, and our answer bar sits beside or below the page. A problem-location map (page and region per problem) is metadata, keyed by the PDF's sha256 for known editions, with page-level navigation for unknown files through local text search. This removes the tab switch on phones and keeps visible-tab timing. Costs: about 400 KB of lazily loaded JavaScript, weak accessibility (PDF text layers), and a legal question about building location maps from specific editions (counsel to confirm; we would distribute only page numbers and coordinates). A feasibility spike runs in Phase 3, and the feature itself is not in R1.

---

## 5. LaTeX and diagram pipeline

### 5.1 Scope by tier

R1 builds only the **Tier O path**: author YAML → normalize → KaTeX → Asymptote/TikZ → checks → a minimal review page → publish gate. The **Tier M path** (PDF or MAA-file extraction, OCR-assisted double-entry transcription, raster diagram extraction, the three-pane review UI with overlay and difference views, a second reviewer) is specified here but built in Phase 8, after Gate G-M [R1-43]. Tier B records pass only the metadata checks (C09, C11, C12).

### 5.2 Stages

```
SOURCE ─► EXTRACT ─► NORMALIZE ─► STORE ─► RENDER ─► VERIFY ─► REVIEW ─► PUBLISH
```

| Stage | Rule |
|---|---|
| **Source** | Tier O: author YAML. Tier M: MAA-supplied or official file. Recorded as an immutable `source_record` (sha256, origin, retrieval time, rights). Corrections create new content versions. |
| **Extract** | YAML parse. Tier M only: embedded images extracted at native resolution (`pdfimages`/`mutool`); math entered by two people independently, then diffed. Figures are never screenshotted, and they are placed only by explicit `{{diagram:n}}` anchors, never by position [report §4]. |
| **Normalize** | Writes only to `processed_src`, with a logged transform list (§5.3). |
| **Store** | Content repo YAML; diagram files addressed by sha256. Originals are immutable; derived files record toolchain versions. |
| **Render** | KaTeX **0.19.1** `renderToString` with `output:"htmlAndMathml"`, `trust:false`, a `strict` callback (`htmlExtension` and `symbolNotInFont` fail), `maxExpand:500`, `maxSize:10`, `globalGroup:false`, and a fresh frozen copy of `macros.v1.json` per call. Then DOMPurify on jsdom with a KaTeX-tuned allow-list. Pin **3.4.17**, or 3.4.18 after a soak (3.4.18 was published 2026-11-14) [R1-42]. Markup is never changed after sanitizing. Answer and `\boxed{}` content never render into a statement. |
| **Diagram build** | Asymptote 3.16 (`-safe`), pinned TeX Live year, dvisvgm ≥ 3.2.1, in a container with no network, a read-only filesystem except `/tmp`, 2 CPU, 512 MB and 20 s. If a Tier M compile fails, the original raster stays the display asset. Tracing is never a fallback. |
| **Verify** | Check suite §5.6 → `check_result` rows. Any fail blocks; a warn needs an acknowledgment with a note. |
| **Review** | R1: a local review page showing source, processed source and rendered output (desktop and 375 px, light and dark), plus the diagram, alt-text editor and `not_to_scale` toggle. Decisions are appended to `content/reviews/YYYY-MM.jsonl`. |
| **Publish** | Gate §5.7. The suite re-runs on any KaTeX, DOMPurify or toolchain upgrade (C15). |

### 5.3 Normalization rules (corrected)

Order matters: **entity unescape → math tokenization → other transforms** [R1-39].

Safe automatic transforms (all logged):
- delimiter unification **toward `\(…\)` and `\[…\]`** (`$…$` → `\(…\)`, `$$…$$` → `\[…\]`), because single-`$` delimiters are ambiguous next to money amounts like `\$2.50`;
- CRLF → LF;
- trimming whitespace inside delimiters **only when not preceded by a backslash**, so `\(5\ \)` keeps its control space;
- NFC for text outside math;
- macro mapping from a versioned table (`\overarc{AB}` → `\overset{\frown}{AB}`).

Never automatic: brace removal (`x^{10}` → `x^10` changes the meaning), term reordering, `\text{}` rewrites, `\pmod` ↔ `\bmod`, any AI cleanup [notes: latex_and_diagrams §Q6]. Each rule has one good and one bad fixture.

### 5.4 Diagram policy (hard rules)

1. A problem with a diagram cannot publish until every diagram role (`statement`, `choice_A`–`choice_E`, `solution_n`) has a display asset with `validation_status = human_approved`.
2. Allowed display assets, in order of preference: (a) the original, byte-for-byte (lossless vector, or raster at native resolution); (b) an SVG compiled from the same source code; (c) a human-authored Asymptote/TikZ equivalent (`method = human_redrawn`) that passes C07, visual review and side-by-side sign-off by two reviewers.
3. Never AI-generated or AI-redrawn figures, never raster-to-vector tracing for display, and never "correcting" a figure to scale, because contest figures can be deliberately not to scale [report §4].
4. Every diagram's `not_to_scale` flag is reviewed. When set, the caption reads "Figure not drawn to scale", and the alt text says so first.
5. **Alt text** follows NCAM guidance: brief and linear, naming labelled points, marked segments and angles and given measures, and describing only what is shown [notes: latex_and_diagrams §Q3]. A short `alt` goes on the `<img>` and a bulleted long description is linked with `aria-describedby`. A reviewer confirms `alt_gives_away_answer = false`. Alt text is human-written; an LLM draft may be a starting point, and the record keeps `alt_author` and `alt_reviewed_by`.
6. **Serving (R1):** static assets at `/d/{sha256}.svg`, embedded only through `<img>`, with a `_headers` rule for `/d/*` setting `Content-Type: image/svg+xml`, `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` [R1-38]. SVGs are sanitized at import (DOMPurify SVG profile: no `foreignObject`, scripts, event attributes or external hrefs). Move to R2 when diagram files pass about 2,000 or Tier M arrives (START). Content-addressed names make that move a configuration change.
7. AoPS-hosted `[asy]` source is used only if a permission explicitly covers it (D1c). The SHA-1 provenance check exists for that case [report §4].

### 5.5 Answer formats

| Format | Fields | Validation |
|---|---|---|
| `mc5` | `choices[5] = {label, src, html, diagram_role?}`, `answer: 'A'..'E'`, `accepted_alt[]` for rare double-keyed items | Exactly 5 choices A–E in order; answer among them. Tier B stores only the answer letter |
| `int_0_999` | `answer_int` | Integer 0–999; input accepts "7", "07", "007". Confirm MAA's format rule before launch |
| `proof` (Phase 9) | `final_answer_src?`, `rubric[]` | No auto-grading |

### 5.6 Automated check suite

"R1" = runs in R1 (Tier O and Tier B metadata); "M" = Tier M only, built in Phase 8.

| ID | Check | Result | Scope |
|---|---|---|---|
| C01 | Every math span parses under KaTeX with `throwOnError:true`; unknown macros listed | fail | R1 |
| C02 | `symbolNotInFont` and other strict warnings | fail (warn if on a reviewed allow-list) | R1 |
| C03 | Delimiter balance; `$` in prose that looks like currency | fail / warn | R1 |
| C04 | Every `{{diagram:n}}` anchor resolves, and every attached diagram is referenced | fail | R1 |
| C05 | Diagram implied but missing: `\b(shown|figure|diagram|pictured)\b`, or "below"/"above" followed within 3 words by "figure" or "diagram", with 0 diagrams [R1-41] | fail (override with a note) | R1 |
| C06 | Asset integrity: exists, sha256 matches, MIME sniff matches, dimensions match | fail | R1 |
| C07 | Label set of a derived or redrawn figure equals the original's. SVG-to-SVG comparison: fail on mismatch. OCR on a raster original: **warn** with a reviewer note [R1-41] | fail / warn | R1 (SVG), M (raster) |
| C08 | Visual diff of derived vs original (SSIM, perceptual hash). START: SSIM < 0.90 → warn, tuned on a pilot set | warn | M |
| C09 | Answer format valid | fail | R1 |
| C10 | Answer not leaked. Alt text: any answer. Statement: only answers of ≥ 3 digits or non-trivial expressions, so "(C) 2" appearing in the text is not a false fail [R1-41] | fail | R1 |
| C11 | Answer key at grade 1–3 (§4.7); double entry agrees | fail | R1 |
| C12 | Every published layer has a covering grant; attribution renders | fail | R1 |
| C13 | Unsafe markup: sanitizer output differs from input; scan for `javascript:`, `<script`, `on\w+=`, `foreignObject`, `\href`, `\includegraphics`, `\html` | fail | R1 |
| C14 | Accessibility: alt text present; long description when > 3 labels; `not_to_scale` reviewed | fail | R1 |
| C15 | Renderer snapshot regression: HTML hash vs last release; changed records listed on upgrade | warn | R1 |
| C16 | Normalization round trip: canonical MathML of the processed source equals that of the pre-normalization source. Canonicalization (attribute stripping, `mrow` flattening, whitespace) is specified in `packages/render` | fail | R1 |
| C17 | Transcription guard: the multisets of numbers and variable letters in the rendered statement match those in the OCR text of the PDF crop; mismatch blocks unless acknowledged [R1-40] | fail | M |

C16 guards normalization, not transcription; C17 plus double entry guards transcription [R1-40]. Every check has one failing fixture under `fixtures/bad/`.

### 5.7 Publish gate (build invariant)

A statement publishes only if: `tier ∈ {O, M}`; the latest content version is `approved`; all checks pass or their warnings are acknowledged; every diagram role is approved; and grants cover every layer. Otherwise a Tier M problem publishes as Tier B and an original does not publish. `pnpm build` prints blocked records with reasons and exits non-zero if a record marked `published: true` fails.

---

## 6. Difficulty system

### 6.1 Response model

- Item difficulty `b` and student ability `θ` share one logit scale (**scale v1**). Each `b` carries a posterior SD.
- `P(correct) = c + (1 − c)·σ(θ − b)`, with `c = 0.2` for 5-choice items and `c = 0` for AIME and proof items.
- Discrimination is fixed at 1. The justification is sparsity and parsimony: 2PL discrimination is poorly identified with few responses per item. Easy2Hard-Bench is cited only as precedent, because it fit aggregate percent-correct statistics, which cannot identify discrimination [R1-06]. We revisit 2PL once an item has several hundred clean responses.
- **User-facing meaning** uses the observed rate, guesses included: "Students at your level get problems like this about half the time, counting lucky guesses." The free-response convention used by AoPS ratings appears only in `/about/difficulty` [R1-21].

### 6.2 Reference population and identifying assumptions

- **Origin:** the mean ability of US contest-day AMC 10 takers. **Unit:** the logistic logit.
- **Identifying assumption (stated, not hidden):** μ₁₀(y) = 0 for every year y. MAA data share no items across years, so a year's population mean is confounded with that year's average item difficulty. We assume the AMC 10 population is stable and attribute year differences to items. Site common-person data may later relax this into a random walk (START: SD 0.1 logit/year) [R1-03].
- A year term in the item prior has a tight prior (START: SD 0.2 logit).
- Other populations have offsets μ₈, μ₁₂ and μ_AIME, each with an SD. μ₁₂ − μ₁₀ is identified per year by shared AMC 10/12 items. μ₈ and μ_AIME are not identified by MAA data at all (§6.5).
- Site users are not a reference population; their data enter through anchors. The definition is published at `/about/difficulty`.

### 6.3 Display scale D (0–10)

**Affine map frozen at v1:** D = α + β·b, where α and β are set so that two anchor groups inside the identified AMC 10/12 block land on AoPS-aligned values [R1-01; notes: competitors_and_ratings §E]:

| Anchor | Group (pooled posterior median of b) | D |
|---|---|---|
| A1 | AMC 10 #1–5 | 1.25 (START) |
| A2 | AMC 12 #21–25 | 4.0 (START) |

The result is clamped to [0, 10].

**Sanity bands** are checked before freezing; they are not constraints. Medians should fall in: AMC 10 #11–15 1.5–2.5; AMC 10 #21–25 2.5–4.0; AMC 12 #11–20 2.5–3.5; AIME #1–3 1.5–3.0 (AoPS puts the *usual* AIME 1–3 at 2.5); AIME #7–10 3.5–4.5; AIME #13–15 5.5–7.0; AMC 8 #1–5 0.5–1.25. A miss is investigated, not forced.

- **Why this fixes V0.** Updates to μ₈ or μ_AIME move only AMC 8 or AIME items. AMC 10/12 values, most of the bank, stay put.
- **Granularity:** 0.25 when calibrated, 0.5 when provisional, a rounded "≈" when prior-only.
- **Versioning:** α, β and the anchor definitions are frozen in `scale_version('v1')`. A v2 may add olympiad anchors above 6, but must not move any calibrated AMC 10/12 value by more than 0.25 D; a larger shift is a breaking version, and both values are shown during the transition.
- **0–10 rather than Elo-style numbers (D7).** AoPS-trained students and coaches already think in 0–10, and the olympiad references use it. The core is a logit, so a display change is a mapping change, not a refit [report §5].

### 6.4 Sources and likelihoods (offline model)

| Source | Likelihood | Notes |
|---|---|---|
| **MAA percent correct** per item × contest-year population | k ~ BetaBinomial(n, p̄·φ, (1−p̄)·φ), where p̄ = ∫[c + (1−c)σ(θ−b)]·N(θ; μ_pop, σ_pop²)dθ, computed with 20 Gauss–Hermite nodes. σ_pop gets a weakly informative prior per contest; φ (overdispersion, START prior LogNormal(log 200, 1)) stops n ≈ 10⁵ from overwhelming everything | Marginal, not conditional, logits; no logit transform, so p ≤ c is fine. Fixture test: 2010 AMC 8 #25 at 18.41% [R1-02] |
| — omit handling | Two fits: **A** omit = missing (k = correct, n = answered; primary) and **B** omit = wrong (n = all takers). Items with omit rate > 40% (START) or \|b_A − b_B\| > 0.5 logit get σ inflated ×3 and cannot be `calibrated` from MAA data alone | The attempt-then-correct tree model (with position on the form as a covariate) is a validation job, not R1 [R1-02, R1-03] |
| **E2H-AMC** numeric labels | Gaussian on its logit-scale value with source-specific offset and noise | **Only for items without a raw MAA table**; never both [§4.3] |
| **Shared AMC 10/12 items** | One canonical problem with two slots; both populations' statistics enter | **DIF screen** before an item counts as an anchor: residual on the AMC 12 form vs the AMC 10 form; items beyond 2 SD lose anchor status [R1-03] |
| **AoPS position ratings** | Ordinal (cumulative logit), only at contest-position-group level, wide σ | The page warns of errors up to 2 levels |
| **Hierarchical prior** | b_i ~ Normal(β_contest + f_contest(position) + γ_year + δ_topic, τ) | New and unrated items borrow strength |
| **Site attempts** | Bernoulli with floor c; an additive per-source logit shift δ_s with prior N(0, 0.5) for `worksheet`, `exam_sheet`, `web_pointer` and `beacon`, relative to `on_screen` | Pooling happens only after residuals by source are compared on items seen in several sources [R1-09]. Only clean attempts (§7.3) |
| **Author estimate** (Tier O) | Intended band mapped to its contest-position prior, SD + 0.5 logit (START) | Originals only |

### 6.5 Linking AMC 8 and AIME

Neither population shares items with the AMC 10/12 block [R1-01; notes: difficulty_calibration §Q2]. Before site data exist, μ₈ and μ_AIME come from priors: the AoPS ordinal anchor, plus a truncated-population prior for AIME qualifiers. Their SDs flow into every AMC 8 and AIME item's `d_sd`. Common-person links come from signed-in users and beacon batches with a θ covariate (§9.6) who attempt both late AMC 12 and AIME items, or AMC 8 items and originals/early AMC 10 items.

**Gate (START):** an AMC 8 or AIME item can be `calibrated` only once its population offset has posterior SD < 0.2 logit. Until then those items are `provisional` at best. That will be true at launch.

### 6.6 Fitting cadence (offline, maintainer's machine)

1. **Base fit, once per scale version.** Full NUTS (NumPyro) on MAA/E2H statistics, AoPS ordinals and the hierarchical prior. This freezes α and β for v1 and the anchor posteriors.
2. **Site refit, monthly at launch, weekly once volume justifies it.** *Fixed-person calibration*: θ is held at the learner model's estimates (with their SD propagated), and only item parameters are updated: a Laplace approximation per item plus a small NUTS over items whose posterior is far from Gaussian [R1-05]. There are no person random walks in R1. The anchor-drift alarm fires if the mean b of MAA-anchored items moves by more than 0.1 logit between runs (START).
3. **Quarterly validation.** The full joint model with persons, compared with the fixed-person output.
4. **No confidence state may come from ADVI.** If ADVI is ever used for speed, every item in that run is capped at `provisional`.
5. **No online item updates in R1.** Batch likelihood estimation is not biased by adaptive selection, *provided* selection depends only on data the model also sees [R1-07]. V1 makes that hold by logging abandoned and overridden serves (§7.3) and selection probabilities (§9.5).

### 6.7 Confidence states (`packages/core/src/difficulty/state.ts`)

| State | Rule (START) | Badge | Display |
|---|---|---|---|
| `prior_only` | No empirical observation for the item (no MAA/E2H statistic, n_clean = 0) | "Estimated" | "≈ 3.5", dotted outline |
| `provisional` | Has data but fails the calibrated rule | "Provisional · 23 attempts" | rounded to 0.5 |
| `calibrated` | `sd_D < 0.35` (including offset uncertainty) **and** (`n_clean ≥ 30` **or** an un-inflated official statistic) **and** (contest is AMC 10/12, **or** its population offset SD < 0.2 logit) **and** fit method ≠ ADVI | "Calibrated · 214 attempts + 2011 MAA data" | to 0.25 |

**Empirical check (required before the badge ships):** items labelled `calibrated` must reach 75–85% coverage of their 80% predictive intervals on held-out clean responses (START). If they miss, the thresholds tighten [R1-04].

**Coverage is a Phase 2–3 deliverable.** A table of exam-years × items with recovered MAA statistics, produced before any claim about how much of the bank R1 will calibrate. Expectation: AMC 8/10/12 for some years in roughly 1999–2012 if the archived pages are complete, little or no AIME data after 2010, and 2013–2026 items starting `prior_only` or `provisional` [R1-04].

### 6.8 New-problem difficulty

In R1, the prior for a new item **is** the hierarchical prior (contest × position × year × topic), and for originals the author band. LightGBM/CORAL and text features are **cut from R1**. For MAA items the text model would duplicate the hierarchical prior, and we store no MAA text to feed it [R1-14]. Revisit once Tier M text exists or Tier O has a few hundred calibrated items. Shared AMC 10/12 pairs and duplicates are curated by hand from official booklets during key entry. Any local text-similarity aid depends on D1e.

### 6.9 Evaluation protocol

- **Main R1 evaluation.** The hierarchical prior plus MAA/E2H fit, tested on held-out statistics. Splits: GroupKFold on **year-variant families**, where {AMC 10A, AMC 12A} of year y form one group, {10B, 12B} another, and each AIME its own [R1-25]; leave-one-family-out (AMC → AIME); temporal (≤ 2008 → later stats years).
- **Metrics:** Spearman and Kendall τ overall and within contest; pairwise ordering accuracy across contests; MAE in logits and D; within-0.5 D accuracy; 80%/95% interval coverage. **Headline:** gain over the position + contest baseline, which is measured first, never assumed.
- **Gate to freeze v1:** the model beats the baseline on held-out log loss and cross-contest pairwise accuracy, with CIs; 80% coverage is 0.75–0.85; sanity bands hold. Otherwise the site ships labelled "all difficulties provisional" (an allowed R1 state).
- **Live:** log loss and a calibration plot of predicted P on each next clean attempt, by source, reported in `ml/reports/` after each refit.

### 6.10 Rating UX: the difficulty curve

**`DifficultyCurve`** is SVG rendered at build time, hydrated only where it filters.
- **Axes:** x = D from 0 to 10 in 0.5 bins; y = "problems", with count labels on hover and focus.
- **Bars** use the difficulty ramp (§8.6) with a `--rule` outline for 3:1 non-text contrast. **Confidence** is shown with hatching on bars made mostly of provisional or estimated items, with a legend.
- **Contest view:** small multiples (AMC 8 / 10 / 12 / AIME) on a shared axis, never stacked colours.
- **Overlays:** the user's level as a shaded band (labelled with a band word until §7.2's coverage check passes), the current problem as a marker, and the filter range as a bracket.
- **Accessibility:** bars are `<button>`s (or `<a>`s on `/problems/difficulty`) with names like "519 problems rated 3.0 to 3.5, 41 calibrated", plus a linked visually hidden table.
- **Where it appears:** landing (static); bank range facet (a 120 × 40 px mini curve above a two-thumb slider with number inputs); after an attempt in Train and Exam; `/progress`.
- **Difficulty before an attempt:** hidden in Train and Exam, shown in Bank and Build (D10).

---

## 7. Adaptive training

### 7.1 Design stance

A small logistic learner model, a slot-based selector with soft randomness, template explanations and user overrides, all deterministic given a seed, in one TypeScript package (`packages/core`) that runs in the browser (everyone in local mode) and in the Worker (signed-in serving). No DKT, BKT or FSRS as the core engine: logistic models with count features dominate below about 1M interactions [report §6].

### 7.2 Learner model

```
z = θ_g + θ_t(i) − b_i
P = c_i + (1 − c_i)·σ(z)                 c_i = 0.2 (mc5), 0 (int)
θ_t(i) = Σ_k w_k θ_topic_k               w = 1.0 single topic; 0.7/0.3 primary/secondary (START)
```

**Update (guessing-corrected gradient) [R1-18].** After a scored outcome y ∈ [0, 1]:
- g = (y − P)·(1 − c)·σ(z)(1 − σ(z)) / (P(1 − P)). This reduces to y − P when c = 0.
- θ_topic_k += w_k · s · U_t(n_tk) · g
- θ_g += s · λ_g · U_g(n_g) · g, with λ_g = 0.4 (START; report range 0.3–0.5)
- U(n) = a/(1 + b·n), a = 1.0, b = 0.05 (START), with separate counters
- s = attempt weight: 0.5 for re-attempts and review items, otherwise 1.0

For items still `prior_only`, P is computed with b's uncertainty integrated out: z is replaced by z/√(1 + π·sd_b²/8).

**Uncertainty [R1-17].** Information I = (1 − c)²·σ'(z)²/(P(1 − P)), where σ' = σ(1 − σ). sd² ← 1/(1/sd² + s·I). It grows by 0.02 per idle week up to the prior SD (START).

**Shrinkage:** topic offsets are multiplied by n/(n + 5) before display (START).

**Numeric ranges are hidden until validated.** A replay check runs across users: the P10–P90 band must contain the θ re-estimated from the next 20 clean attempts about 80% of the time. Until it passes, the UI shows only band words: Getting started / Developing / Solid / Strong, with edges at P = 0.4 / 0.6 / 0.8 on an average topic problem (START). We never show "71.3%".

### 7.3 Outcomes, timing and clean attempts

**`source`** ∈ {`on_screen`, `exam_sheet`, `worksheet`, `web_pointer`, `beacon`}. **`timing_mode`** ∈ {`visible_active`, `wall_clock`, `exam_total`, `none`} [R1-08]:
- `on_screen` uses `visible_active` (Page Visibility API, hidden time excluded).
- `exam_sheet` records the exam's total wall-clock time, not per-item time.
- `worksheet` records `wall_clock` per item only if the student taps that item's optional *Start*, otherwise `none`. Wall-clock times are capped at 30 minutes.

**Time weighting is off in R1** for every source. Time is logged and used only for pacing feedback, until time-sliced replay (§7.11) shows a log-loss gain. This fixes V0's contradiction between a slow-correct multiplier and "time weighting only if replay helps".

**Clean** (eligible for item calibration): the user's first attempt at the item, no hint or solution viewed before answering, no *I saw the answer first* flag, source ≠ `web_pointer` (START: that source enters only after the residual comparison of §6.4), plus a time floor: `visible_active` or `wall_clock` ≥ 20 s, or an exam sheet that took ≥ 10 minutes (START). `exam_sheet` blanks are recorded as `omit` and handled like MAA omits (both bounds).

| Event | y | s | Logged outcome |
|---|---|---|---|
| Correct, no hint | 1.0 | 1.0 | `correct` |
| Correct after hint 1 / hint 2 | 0.7 / 0.4 (START) | 1.0 | `correct` + `hints_used` |
| Wrong | 0.0 | 1.0 | `wrong` |
| Exam blank (AMC) | — | 0 | `omit` (calibration only, two bounds) |
| Solution or answer viewed before answering; *I saw the answer first* | — | 0 | `revealed` (queued for review) |
| Skip < 30 s / *Couldn't find it* | — | 0 | `skip` / `unavailable` |
| Skip ≥ 30 s | 0.0 | 0.5 | `skip` |
| *Too hard* / *Too easy* before answering | — | 0 | `too_hard` / `too_easy` |
| Served, never answered | — | 0 | `abandoned` (piggybacked, §9.5) |
| Timed out in a timed session | — | 0 | `timeout` |

**Non-random missingness [R1-12].** `too_hard`, quick skips and `abandoned` are more likely on hard items. The primary calibration ignores them; a **sensitivity run** treats them as wrong, and items whose b shifts by more than 0.3 logit between the two runs (START) are flagged and kept `provisional`. The learner model ignores them, but the selector's override effects (§7.9) still apply.

The self-reported "What happened?" category (slip, misread, didn't know the method, ran out of time, guessed) is used only for explanations and review, never in θ.

### 7.4 Topic and technique taxonomy

**Topics (18)** and the **44-technique seed list** are unchanged from V0. They are stored in `content/taxonomy/{topics,techniques}.yaml` with a definition, a "use when" cue and two example problem IDs each.

| Domain | Topic ids |
|---|---|
| Algebra | `alg.arith`, `alg.linear`, `alg.poly`, `alg.seq`, `alg.ineq`, `alg.explog`, `alg.complex` |
| Counting & Probability | `cp.count`, `cp.prob`, `cp.adv` |
| Number Theory | `nt.div`, `nt.mod`, `nt.base` |
| Geometry | `geo.tri`, `geo.circ`, `geo.coord`, `geo.3d` |
| Logic | `logic.puzzle` |

Techniques cover counting (complementary counting, casework, stars and bars, PIE, bijection, recursion, symmetry, multiplication principle, linearity of expectation, geometric probability, overcount correction), algebra (Vieta, factoring identities, SFFT, substitution, telescoping, AM-GM, Cauchy-Schwarz, completing the square, roots of unity, log laws, sequence formulas, simple functional equations), number theory (factorization and divisor counting, gcd/lcm, modular inverses, CRT, Fermat/Euler, Legendre, base conversion), geometry (similar triangles, Pythagoras, angle chasing, area ratios, power of a point, mass points, coordinate bash, laws of sines/cosines, shoelace, Ptolemy, Pick) and strategy (answer-choice testing, small cases, bounding, parity and invariants).

**R1 tagging scope [R1-15] (PROPOSAL):**
- **Topics** (1 primary + ≤ 1 secondary) first on a **priority subset**: AMC 8 2010–2026, AMC 10/12 2010–2026 and AIME 2005–2026. That is roughly 2,400 distinct problems (estimate), about 40–60 hours at 1–1.5 minutes each. Then extended to all modern exams as throughput allows. Train draws only from topic-tagged items; exam sheets cover every modern exam with a verified key.
- **Techniques** (1 primary + ≤ 2 secondary) on a smaller subset first: AMC 10/12 #11–25 and AIME 2015–2026 (START). T4 chips appear only for confirmed tags.
- **Reliability:** topics use a random 10% double-tagged blind, with κ per topic and bootstrap CIs. Techniques use **targeted** double tagging, sampled until each technique has ≥ 20 positives in the double-tag set, with κ and bootstrap CI. Merge or redefine when the CI upper bound is < 0.6 (START).
- **Schedule:** re-estimated from a measured pilot of 3 contest-years before Phase 2's plan is fixed.
- **No LLM tag suggestions in R1.** They would need problem text that we don't store (D1e). The iuruoy-shao `problem_labels.csv` has no licence and is not used.
- **No prerequisite graph in R1** [notes: adaptive_training §4]. Optional expert `soft_prereq` edges are stored but unused.

### 7.5 Session composition

**Slot plan for N items:** 50% core, 25% stretch, 25% review, rounded. Unfilled review slots pass to core. At most 2 stretch slots in a row.

| Preset | Core P band | Stretch P band | Target mean P |
|---|---|---|---|
| Easier | 0.75–0.90 | 0.55–0.70 | ≈ 0.80 |
| Standard (default) | 0.65–0.85 | 0.40–0.60 | ≈ 0.70 |
| Challenge | 0.50–0.70 | 0.30–0.45 | ≈ 0.55 |

All values are START; no success rate is proven optimal for long problems [report §6].

**Candidate pool:** topic-tagged problems in the goal's contest window, in the student's booklet library (for worksheets) or on-screen tiers (for on-screen sessions), not attempted in the last 30 days (review excepted), inside include/exclude filters.

**Hard band filter first [R1-20].** Candidates must have P inside the slot's band. If fewer than 10 remain, the band widens by 0.05 per step up to 3 steps (START), then falls back to the nearest P. Scoring happens within the band:

```
score_j = − |P_j − mid(s)| / 0.1
          + 1.0 · goalRelevance_j          (0..1)
          + 1.0 · weakTopic_j              (0..1; only when the topic's T2 gate passes)
          + min(1.5, 0.05 · daysSinceTopic_j)
          − 2.0 · sameTopicAsLast2_j       (mixed mode)
review slot: due review items; score = days_overdue + 0.5·box
```

`daysSinceTopic` comes from `last_practiced_day` per topic in the user state, and "not attempted in 30 days" from the per-problem `last_seen_day` (§11.2) [R1-19]. Weights are START.

**Sampling:** softmax over the top 50, temperature 1.0 (START). The PRNG is seeded per session and per serve. **Determinism across engines [R1-23]:** scores are quantized to 1e-6 and `packages/core` uses its own deterministic `exp` (a fixed-order polynomial with range reduction), so V8, JavaScriptCore and SpiderMonkey pick identically. The chosen item's softmax probability is logged as `sel_p` (§9.5). The largest positive term is stored as `top_term` and selects the explanation template.

**Order:**
- **On-screen sessions** select one problem at a time with the latest θ.
- **Worksheets** select the whole set at session start from the starting θ, then group the list by booklet for the student, while the slot order is kept as a suggested solving order. A 12-item session changes θ little, and a fixed list is what makes paper practice work.

**Blocked drill mode** (one topic or technique, core band only) is offered for first exposure. Interleaving is the default for mixed sessions: in a 54-class trial, interleaved practice scored 61% vs 38% on a delayed test (d = 0.83) [report §6].

### 7.6 Review scheduling

- **Leitner ladder** for problems missed, skipped after effort, solved with a hint, or revealed. Boxes 1–4 are due at +3, +7, +21 and +60 days; a clean solve moves up one box, a miss returns to box 1, and a clean solve in box 4 sets box 5 = **retired** (START) [R1-44].
- Review is capped at 25% of a session, and re-attempts count at half weight.
- **Topic-level spacing** (`daysSinceTopic`) is the main spacing mechanism, because it brings back neglected topics with *new* problems; a repeat success partly reflects memory of the solution [report §6].
- `/review` shows due items and "recently missed, not yet due". Early re-attempts are allowed, count at half weight and don't advance the box.
- Storage: inside the single user-state row (§11.2), not a separate table.

### 7.7 Explanation templates with evidence gates

Each pick gets one chip or none. `top_term` selects the template; if its gate fails, the next-largest term is tried, then the fallback. Numbers come from stored counts. All thresholds are START [report §6; notes: adaptive_training §5].

| ID | Trigger | Gate | Wording |
|---|---|---|---|
| T1 `review_due` | review slot | factual | "Review · You missed this {days} days ago. Trying again now helps it stick." |
| T2 `weak_topic` | weakTopic | ≥ 8 topic attempts in 60 days **and** residual z = Σ(y − P̂)/√ΣP̂(1 − P̂) ≤ −2 after a Holm correction across topics with n ≥ 8 [R1-16] | "{Topic} · You got {k} of your last {n} {Topic} problems; at your level we'd expect about {round(ΣP̂)}." |
| T3 `stretch_pop` | stretch slot | item has ≥ 20 clean site attempts | "Stretch · Harder than your usual level. Students at your level get problems like this about half the time, counting lucky guesses." |
| T3b `stretch_meta` | stretch fallback | — | "Stretch · A harder problem from late in the {contest}." |
| T4 `technique_pattern` | technique misses | ≥ 3 misses in the last 10 attempts using the technique, tag human-confirmed | "{k} of your last {n} misses involved {technique}." |
| T5 `goal` | goalRelevance | a goal is set | "Goal · From the {contest} #{lo}–{hi} range your goal focuses on." Factual cutoff claims appear only once `goals.ts` cites historical AIME cutoffs (§7.8) [R1-22] |
| T6 `spacing` | daysSinceTopic | ≥ 21 days since last practice and ≥ 5 prior attempts | "Keeping {Topic} fresh · You last practiced it {days} days ago." |
| T7 `core` | core fallback | — | "At your level · Chosen to match your recent results." |
| T8 `explore` | softmax chose a non-top item | — | "Variety pick · Mixed in so your practice isn't predictable." |

The same T2 test gates the "weakest topic" line on Home and Progress and their *Practice 10* buttons. Confidence wording follows the evidence: under 5 attempts "Not enough practice yet to tell"; 5–14 "Early signs…"; 15+ with a passing test "Consistently…". We describe outcomes ("missed 4 of 5"), never causes. Tapping a chip opens a detail panel with the counts, the slot type, the predicted band word and a link to `/about/training`, which publishes these rules.

### 7.8 Cold start and goals

**Ability prior from self-report** (θ₀ as the contest position where P = 0.5; START):

| Self-report | θ₀ | Prior SD (logit) |
|---|---|---|
| New to contests | AMC 8 #6–8 | 1.5 |
| AMC 8 ~15 | AMC 8 #15 | 1.0 |
| AMC 10 ~75 | AMC 10 #11 | 1.0 |
| AMC 10 ~90 | AMC 10 #14–15 | 1.0 |
| AMC 10/12 ~105+ | AMC 12 #17 | 1.0 |
| AIME qualifier / 5+ / 10+ | AIME #3 / #6 / #10 | 1.0 |
| Not sure | site median | 2.0 |

**Warm-up:** **8 items** (START), each chosen near P = 0.5, covering ≥ 4 topics. It can be skipped and is labelled "warm-up, not graded or shown to anyone". It is the same everywhere [R1-44]. On-screen items are used when available at the right level, otherwise a short worksheet.

**Goals** have `goal_contest`, `goal_target` and `goal_date`, and drive (a) the contest window (for example AIME via AMC 10 → AMC 10 #8–25 + AMC 12 #5–20), (b) topic weights from each topic's frequency in the target contest over 10 years (from our tags), and (c) a nudge toward one timed exam per week within 6 weeks of the goal date (START). `goals.ts` stores each window with a citation to historical AIME cutoffs read by hand (AoPS "AMC historical results"). Until it is sourced, the window is presented as a default the student can edit, not as a fact. Qualification odds are not shown until our own outcome data exist.

### 7.9 Overrides

| Control | Scope | Effect |
|---|---|---|
| Too hard / Too easy | this pick | No θ update; logged; remaining (or next worksheet's) stretch centres −0.10 / core centres +0.05 |
| Not this topic | session or 7 days | Topic excluded |
| Skip / Couldn't find it | this pick | §7.3 rules |
| Preset | profile | Easier / Standard / Challenge |
| Explanations | profile | Full / Brief / Off |
| Adaptive off | profile | Train becomes **random at the chosen difficulty band** (the baseline) |
| Topic and contest filters, booklet library | profile | Hard include/exclude |
| Reset my level | profile | Re-runs the prior, keeps history |

A template drawing more than 25% *Too hard* responses gets reviewed (START).

### 7.10 Error patterns

R1 shows miss and skip rates by topic (and technique where tagged) and the self-reported categories. It also gives the AMC blank-vs-guess tip ("A blank earns 1.5; a random guess averages 1.2; guess only if you can rule out a choice"), shown after ≥ 5 wrong answers on items with P < 0.3 in timed AMC sessions [report §6]. Slip vs knowledge gap is phrased only as a hypothesis. Distractor notes need the chosen letter, which is logged, and on-screen text, so they wait for Phase 7.

### 7.11 Evaluation against baselines

**Offline replay** (`ml/eval/replay.py`) [R1-24]:
- Attempts are replayed in time order. **Item parameters are time-sliced:** each prediction uses the refit snapshot that existed at that time, or parameters estimated on a disjoint user set, never parameters fit with the response being predicted.
- Models: global mean, per-problem rate, position prior, global Elo, Elo + topics, Elo + topics + hints (+ time, once logged cleanly), Best-LR.
- Primary metric: **log loss on clean first attempts**. Brier, a 10-bin calibration plot, and AUC (global and per student) are reported **separately** for first attempts, re-attempts and review items. Adoption is decided on the first-attempt metric. Splits are by user and by time.

**Online study (Phase 7, pre-registered).** B0 (random at the chosen contest and difficulty band) vs T (full system), randomized by user and stratified by warm-up level. Primary outcome: change on a held-out, position-matched 10-problem post-test after about 4 weeks. n ≈ 15.7/d² per arm (63 / 175 / 392 for d = 0.5 / 0.3 / 0.2), about doubled for attrition; ANCOVA on the pre-test; a within-subject topic-randomized secondary design. In-session accuracy is not an outcome. ITT analysis with attrition by arm; realistic prior d ≈ 0.2–0.4 [report §6]. Ethics review before publishing results involving minors. R1 ships only the `arm` column, no assignment infrastructure [R1-43].

---

## 8. UI/UX blueprint

### 8.1 Principles (PROPOSAL)

1. **Work first.** The first screen of every page shows the next action or the content, never promotion [report §1].
2. **One visual language for difficulty.** The curve, badge and ramp mean the same thing everywhere.
3. **Structure carries information.** Rules, alignment and numbering instead of cards; no gradients, decorative badges or motion beyond 120 ms opacity fades [notes: ui_ux_references §E].
4. **Spend boldness in one place:** the difficulty curve.
5. **Spoiler safety by default.** Answers, solutions and (in sessions) difficulty stay hidden until the student acts. Booklet flows never send the student through an answer-bearing page.
6. **The answer sheet is a first-class surface.** For booklet work, our page is what sits next to the paper, so it must be calm, large-target and usable one-handed.
7. **Every state is designed:** loading, empty, error, local mode, offline, over-quota.

Implementation aids: Anthropic's frontend-design skill for the visual system; the `dataviz` skill to validate chart palettes; **jamiemill/layers-skills** for conceptual-model, flow and surface audits at the end of Phases 2 and 4, after verifying which skills it contains.

### 8.2 Information architecture

All routes are static files or static shells; nothing needs a per-request Worker to render [R1-33].

| Route | Page | Render |
|---|---|---|
| `/` | Landing (signed-out) / Today (local mode or signed in) | static + island |
| `/problems` | Bank (filters in the query string) | static shell + island |
| `/problems/difficulty` | Full curve with band links | static |
| `/p/{slug}` (e.g. `/p/o-0042`) | **On-screen problem** (Tier O; Tier M later) | static + island |
| `/exams` | Exam list by contest and year | static |
| `/exams/{contest}/{year}{variant}` (e.g. `/exams/amc10/2022a`) | Exam page: problem list + answer sheet; `#p14` focuses one problem | static + island |
| `/topics/{topic}` | Topic definition, techniques, curve, *Practice 10* | static + island |
| `/sessions/new` | Builder | static + island |
| `/sessions/run#id={ulid}` | Session runner (on-screen, worksheet, review, warm-up) | static shell + island |
| `/s#{spec}` | Shared set → opens builder prefilled (the fragment never reaches the server) | static shell + island |
| `/train` | Adaptive Train start view | static shell + island |
| `/progress`, `/review`, `/bookmarks`, `/settings` | Per-user pages | static shell + island |
| `/progress/sample` | Sample student (synthetic data) | static |
| `/about/difficulty`, `/about/training`, `/about/rights`, `/privacy` | Plain-language explanations | static |

There are no per-problem pages for Tier B. A Tier B problem's permalink is its exam-page anchor. When Tier M arrives, the second slot of a shared AMC 10/12 problem redirects to the canonical slug through `_redirects`; the number of redirect rules is counted against the platform limit, to be verified at that point.

**Global chrome.** Desktop: a 56 px top bar (wordmark, Train, Problems, Exams, Review, Progress, ⌘K search, account/local-mode menu). Phone: a 48 px top bar plus a 56 px bottom tab bar (Train, Problems, Review, Progress), replaced by the action bar on problem and answer-sheet pages. Breakpoints: phone < 640, tablet 640–1023, desktop ≥ 1024, wide ≥ 1440 px.

### 8.3 Core components

| Component | Purpose | Accessibility notes |
|---|---|---|
| `DifficultyBadge`, `ConfidenceTag` | D + 5-segment glyph + state word | Text carries the meaning; glyph `aria-hidden`; tooltip focusable |
| `DifficultyCurve`, `DifficultyCurveMini` | §6.10 | Bars are buttons with counts; table alternative |
| `FacetRail`, `RangeFacet`, `TagFacet`, `ChipBar`, `ResultCount` | Bank and builder filters | Fieldsets with legends; number inputs beside sliders (2.5.7); count in a polite live region |
| `ProblemRow` | Contest · year · #, topic tags, badge, status, tier icon ("on screen" / "booklet") | Whole row is a link; icons have text |
| `ProblemStatement` | Pre-rendered HTML, figures with caption, alt and long description | KaTeX MathML for screen readers |
| `BookletCard` | Tier B item: "2019 AMC 10B · Problem 17", MAA credit, optional *Start*, *Couldn't find it*, *I saw the answer first* | Controls are real buttons with explicit names |
| `AnswerSheet` | 25 A–E rows (AMC) or 15 integer fields (AIME), timer, one submit | Each row is a radio group labelled "Problem 14"; blank allowed and announced |
| `ChoiceList`, `AimeInput` | Single-problem answers | Native radios, arrow keys; `inputmode="numeric"` |
| `ActionBar` | Submit, Skip, Hint, Flag, Bookmark; sticky on phones | Bottom padding = bar height (2.4.11) |
| `ResultPanel` | Result, answer, "What happened?", `HintLadder`, `RevealGate` | Result announced in a live region |
| `WhyChip`, `ExplainPanel`, `OverrideMenu` | §7.7, §7.9 | Chip is a disclosure button |
| `SessionHeader`, `Timer` | "4 / 12", slot label, timer | Hideable and pausable except in exams; announced at 5 and 1 minutes |
| `CommandPalette`, `KeyHint` | Jump to "AMC 12A 2021 #17"; shortcut hints | Dialog with focus trap; shortcuts can be turned off (2.1.4) |
| `TopicTable`, `AccuracyByBand`, `CoverageHeatmap`, `ReviewQueue` | Dashboard | Heatmap is a grid with row and column headers and text in cells |
| `AttributionLine`, `RightsNotice` | §4.8 | — |

### 8.4 Page specifications

#### 8.4.1 Landing and Today (`/`)

**Signed-out desktop:** a 7/12 column with the H1 (placeholder: "Practice every AMC and AIME at your level, and see why each problem was picked"), *Start practicing* and *Browse problems*, and three plain sentences on difficulty, review and privacy. A 5/12 column holds the static curve with contest small multiples. Below: links to the sample dashboard and a one-paragraph "How it works with your booklets" note. **Phone:** H1, buttons and the curve fit above the fold at 375 × 812.

**Today (local mode or signed in):** an ordered list, not cards:
1. Continue session (n left)
2. Due for review (n)
3. Weakest topic with *Practice 10*, only when T2 passes; otherwise "Keep practicing to see your weak spots"
4. New Train session, with the preset and source shown
5. Take an exam
6. Recent activity

States: empty (new user) shows items 4–5 plus "Take the 8-problem warm-up"; over-quota shows "Saving is paused until 00:00 UTC; practice still works and will sync later".

#### 8.4.2 Problem bank (`/problems`)

**Desktop:** a sticky 280 px `FacetRail` with, in order: Contest (AMC 8, 10, 12, AIME); Year range; Problem # range; Topic (expands to techniques where tagged; Any/All); Difficulty range (`RangeFacet` with mini curve); Confidence (any / calibrated); Has diagram; **Where** (On screen / Booklet); My status (unseen, attempted, solved, solved with hint, missed, revealed, bookmarked). Main area: `ResultCount`, `ChipBar`, sort (contest order, difficulty ↑/↓) and *Build a set from these*. Rows are `ProblemRow` × 50 per page. Rows don't show statement text for Tier B; the row shows ID, topics, badge and status. At ≥ 1440 px, an on-screen row opens a preview pane with Back/Next; a booklet row opens the exam page at that problem.

**Phone:** "Filters (3)" opens a full-screen sheet with a sticky "Show 1,284 problems"; chips scroll horizontally; rows have two lines; nothing scrolls sideways.

**URL:** `/problems?c=amc10,amc12&y=2012-2024&n=16-25&t=cp.count&tm=any&d=3-5&conf=cal&dg=1&w=all&st=unseen&sort=d_asc&page=2`.

**Search:** an ID parser ("12a 2021 17" → jump) plus tag-name matching; MiniSearch indexes on-screen statements only (§9.4).

**States:** skeleton rows (no shimmer); zero results suggests the single filter whose removal recovers the most ("Remove *Difficulty 3–5* (412 would match)"); index load failure offers a retry plus the exam list.

#### 8.4.3 On-screen problem page (`/p/{slug}` and on-screen sessions)

A single 68ch column: breadcrumb, H1, `AttributionLine`, `ProblemStatement`, choices or AIME input, `ActionBar`, `ResultPanel`, then tags, difficulty and the curve sparkline (before the attempt in Bank, after it in sessions), then lateral navigation.

- **Desktop:** shortcuts A–E, Enter, H, S, N/P, F, B, ⌘K (all can be turned off); an optional local scratch pane toggled with `\`.
- **Phone:** full-width statement with 16 px gutters; a sticky bottom bar of five 44 × 44 px choice tiles, replaced by Submit once one is chosen; overflow menu for hint and skip. Wide display math scrolls inside its own block with a fade cue.
- **Reveal gate:** answer and solution are hidden until submit. *Show answer without trying* sits behind a confirm step ("This counts as viewed and goes to your review list"). The hint ladder (small hint → big hint → solution) is offered after a wrong answer or a skip.
- **States:** not attempted, correct, wrong, revealed, re-attempt ("Seen before"), grading error ("Saved, will grade when online"), under review.

#### 8.4.4 Exam page and answer sheet (`/exams/{contest}/{year}{variant}`)

The exam page is the home of every Tier B problem.
- **Header:** "2022 AMC 10A · 25 problems · 75 minutes · © MAA", plus a one-line note: "Work from your own copy of this exam. We never show the problems."
- **Problem list** (25 or 15 rows): number, topics, status; difficulty hidden until the student has answered that problem (D10).
- **Mode buttons:** *Take as exam* (timed, official scoring) and *Practice untimed*.
- **Answer sheet:** desktop shows one column of rows `14 (A)(B)(C)(D)(E) [blank]`, a timer in the header (hideable; announced at 5 and 1 minutes) and a single *Submit sheet* button with a confirm. Phone shows a vertical list of large-target rows, with a sticky header holding the timer and an "answered 18/25" count. The draft sheet autosaves to IndexedDB.
- **Grading:** one batched request [R1-37]. Results show the score (AMC 6 / 1.5 / 0; AMC 8 and AIME 1 / 0), each row's result and answer, difficulty per problem, and *Add misses to review* (on by default). AMC sheets also show the blank-vs-guess summary.
- **`#p14` focus:** opens a single-problem `BookletCard` for answering or review outside an exam.
- **Lateral navigation:** "Problem 14 in other years", previous/next exam.

#### 8.4.5 Worksheet runner (`/sessions/run#id=…`, booklet source)

- **Top:** "Today's set · 12 problems · from 5 booklets" with a list grouped by booklet ("2019 AMC 10B: #9, #17 · 2021 AMC 12A: #6 …") and a *Print list* button.
- **Body:** one `BookletCard` per item in the suggested order, each with its slot label and why-chip, an inline answer control, and an optional per-item *Start*. Answers can be entered in any order and submitted per item or all at once.
- **After grading:** the result, the answer, "What happened?", and difficulty revealed. There are no hints for MAA items in R1.
- **Phone:** the student keeps the paper in front of them; the phone shows the list with large answer targets. This is the designed phone flow for booklet practice.

#### 8.4.6 Builder (`/sessions/new`)

The same `FacetRail` as the bank, plus a settings column: size (5 / 10 / 15 / 25 / custom), order (contest order, random, increasing difficulty), timer (off / per problem / total), scoring (none / AMC / AIME), exclude problems solved in the last N days, include due reviews. Footer: "47 match · 15 will be drawn", *Start*, *Copy link* and *Save preset*. A set containing booklet items runs as a worksheet; a set of on-screen items runs one at a time. **Shared spec:** base64url of compact JSON `{v:1,f:{…},n:15,o:'rand',t:{mode:'total',s:2700},sc:'amc',seed}` in the fragment (`/s#…`). With the seed, a shared link reproduces the same draw. Phone: three short always-visible sections (What, How many, Timing) and a sticky Start. States: "Only 9 match; start with 9?".

#### 8.4.7 Train (`/train`)

- **Start view:** preset, length (8 / 12 / 20), **source** (On screen / From my booklets; the default is On screen when the window has at least 3× the session length in on-screen items, otherwise booklets; START), the goal line, focus (Mixed or one topic → blocked drill), and *Start*. First-time users get the warm-up offer.
- **Runner:** on-screen as in §8.4.3 with the chip under the header; booklet as §8.4.5.
- **End view:** correct count by slot; "Added to review: 3"; a level change as band words ("Counting: Developing → Developing, more evidence"); *Another set*, *Review misses now*.
- **States:** adaptive off ("Random practice at your chosen difficulty"); pool exhausted ("You've seen everything in this window recently; widen contests or allow repeats").

#### 8.4.8 Progress (`/progress`)

Actions first [report §7]:
1. **Do next:** due reviews, weakest topics that pass T2, goal line.
2. **Your level:** a band word on the curve, with a numeric range only once §7.2's check passes.
3. **Topics:** `TopicTable` with topic, band word, attempts (60 d), "k of n; expected ≈ m", last practiced, action. Fewer than 5 attempts reads "Not enough practice yet".
4. **Accuracy by difficulty band:** one bar per 1-D band, with n.
5. **Coverage:** year × problem heatmap per contest (✓ ✕ ◐ ○), with a *Show difficulty* toggle.
6. **Pace:** exam totals vs the limit, and on-screen median minutes per solved problem. Per-problem booklet times are not shown, because they aren't measured reliably.
7. **Totals:** small, last.

Phone: same order; the heatmap is one contest at a time in a labelled horizontal scroll region with sticky row labels and cells ≥ 24 px. Empty state: the sample-student link plus "Solve 10 problems to see your first level estimate."

#### 8.4.9 Review (`/review`)

Tabs: *Due now* (by days overdue), *Recently missed*, *All missed* (filter by topic, technique where tagged, and self-reported category). Rows show ID, when missed, what happened, box (1–4) and next due date. Actions: *Start review session* (booklet items become a worksheet, on-screen items run inline), *Retry this one*, *Remove from review* (confirmed and logged as an override). Phone: a list with a sticky *Start review (n)*.

#### 8.4.10 Bookmarks and Settings

**Bookmarks:** rows with a private note (≤ 500 characters), the bank's filters, and *Build a set from bookmarks*.

**Settings:**
1. **Account:** provider, masked email, sign out everywhere. Local mode shows *Create an account to sync* (13+ only).
2. **Training:** preset, explanations, adaptive on/off, show difficulty before solving, goal, self-reported level, reset level, **my booklets** (contests and years I have copies of).
3. **Interface:** theme, shortcuts, math size 100/110/125%, reduced motion.
4. **Privacy and data:** *Download my data*, *Delete my account and data* (typed confirmation; §12.4), the anonymous-statistics toggle (§9.6), policy links.
5. **Local data:** import/export file, convert to account.

### 8.5 Typography

| Role | Face | Size / line-height (desktop · phone) |
|---|---|---|
| UI | IBM Plex Sans (OFL), self-hosted woff2 | 15/22 · 15/22; labels 13/18; tabular numerals for counts, timers, ratings |
| Statement | Source Serif 4 (OFL) | 19/30 · 18/28; measure ≤ 68ch (confirmed by the M1 bake-off against Plex Sans) |
| Math | KaTeX fonts | `.katex { font-size: 1.1em }` (default 1.21em [report §7]); user setting 100/110/125% |
| Headings | Plex Sans 600 | H1 29/36, H2 23/30, H3 19/26 · H1 23/30 |
| Mono | Plex Mono | 14/20 |

Type scale: 13 · 15 · 17 · 19 · 23 · 29 · 37 px. Body and statement line-height ≥ 1.5.

### 8.6 Color tokens

Ratios use the WCAG formula against `--paper` and are re-verified in CI (AT-M1-09).

| Token | Light | Ratio | Dark | Ratio | Use |
|---|---|---|---|---|---|
| `--paper` | `#FBFAF7` | — | `#15161A` | — | Background |
| `--paper-2` | `#F1EFE9` | — | `#1D1F24` | — | Rails, selected row |
| `--ink` | `#1B1D22` | 16.2 | `#ECEAE4` | 15.0 | Body |
| `--ink-2` | `#4A4F59` | 7.9 | `#B9BCC4` | 9.5 | Secondary |
| `--ink-3` | `#626875` | 5.4 | `#9499A3` | 6.3 | Tertiary (minimum for text) |
| `--rule` | `#8A8F99` | 3.1 | `#6E737D` | 3.8 | Inputs, chart outlines |
| `--rule-soft` | `#DAD7CF` | decorative | `#2A2C32` | decorative | Dividers |
| `--accent` | `#2D46B9` | 7.5 | `#8FA2F5` | 7.5 | Links, focus, primary button |
| `--accent-wash` | `#E8ECFA` | background | `#232A4A` | background | Selected facet |
| `--correct` | `#0B6BA8` | 5.5 | `#56B4E9` | 7.8 | Always with ✓ and "Correct" |
| `--wrong` | `#B3530A` | 4.8 | `#F0A35E` | 8.7 | Always with ✕ and "Incorrect" |

No red/green pairing anywhere. **Difficulty ramp (cividis, 8 steps of 1.25 D):** `#FEE838`, `#DEC958`, `#BCAE6C`, `#9B9476` (ink labels); `#61656F`, `#434E6C`, `#1A386F`, `#00224E` (white labels). Light mode runs light → dark with difficulty, and dark mode reverses it. Fills d0–d3 fall below 3:1 on light paper, so every bar and cell has a 1 px `--rule` outline, and meaning never depends on fill alone.

### 8.7 Spacing, shape, motion

Spacing 4/8/12/16/24/32/48/64/96 px. Gutters 16 / 24 / 32 px. Radius 2 px on inputs, 6 px on choice tiles, 0 on lists and panels. No shadows; overlays use a 1 px `--rule` border and a 40% scrim. Focus: 2 px `--accent` outline with 2 px offset, never removed. Motion: 120 ms opacity only, none under `prefers-reduced-motion`. Icons: Lucide (ISC), 20 px, always with text in navigation.

### 8.8 Accessibility requirements (acceptance level)

Target **WCAG 2.2 AA** for everything we render. **Scope statement:** for Tier B problems the statement and figure are in the student's copy, so our accessibility guarantee covers the answer sheet, worksheet, navigation and results, not the problem itself [R1-10]. The local booklet viewer (§4.10) would not change this.

1. Math is KaTeX `htmlAndMathml`, never images. A manual screen-reader pass each release: NVDA + Firefox, VoiceOver + Safari iOS, TalkBack + Chrome.
2. Diagrams: alt text and long descriptions under §5.4; an empty alt blocks publication (C14).
3. Choices: native radio groups; answer-sheet rows are labelled groups with a blank option.
4. Results are announced through a polite live region.
5. Focus Not Obscured (2.4.11): scroll padding equals the sticky bars; the timer never overlays content.
6. Targets ≥ 24 × 24 px everywhere, 44 × 44 px for primary phone targets (2.5.8).
7. Every slider has number inputs (2.5.7).
8. Chart marks, outlines and focus ≥ 3:1 (1.4.11).
9. Character-key shortcuts can be turned off and are inactive in text inputs (2.1.4).
10. Timing (2.2.1): practice timers can be hidden, paused or extended; exam mode is opt-in, and an untimed option is always offered.
11. Reflow (1.4.10): no two-dimensional scrolling at 320 px except labelled regions (wide math, heatmap).
12. Reduced motion honored.
13. axe-core in Playwright on every template with zero violations allowed.

---

## 9. Technical architecture

### 9.1 Stack

| Layer | Choice | Why | Fallback |
|---|---|---|---|
| Site | **Astro** static output + on-demand endpoints via `@astrojs/cloudflare`, exact versions pinned (latest seen: astro 7.4.12, adapter 14.4.8 [V9]) | Mostly static content plus a small app; Cloudflare-owned, MIT [report §8] | SvelteKit |
| Islands | **Preact** + `@preact/signals` | Small runtime | Svelte |
| Styling | Plain CSS custom properties (`tokens.css`) + scoped styles | Explicit design system | — |
| Hosting | **Cloudflare Workers Free** (static assets + one Worker) | Static requests free and unlimited; Error 1027 per day instead of a 30-day pause [report §8] | **Workers Paid $5/month** first; a hybrid Supabase rewrite only if platform terms change [R1-28] |
| User DB | **D1** with **Drizzle**; drizzle-kit owns *all* migrations, including the auth tables | One migration system; D1 enforces foreign keys by default [V11] | — |
| Diagrams | Static assets `/d/{sha256}.svg` (R1) | Tens to hundreds of files [R1-38] | R2 once there are more than about 2k files or Tier M arrives |
| Auth | **Better Auth**, Google + GitHub OAuth only (no passwords) | Maintained, D1 via the built-in Kysely adapter [V5] | Workers Paid if the CPU spike fails |
| Search | ID parser + tag matching; **MiniSearch** (7.2.0) over on-screen statements | No synopses in R1; tiny index | — |
| ML | Python 3.12 with **uv**; NumPyro, scikit-learn, pandas; local only | Free; JSON artifacts | PyMC |
| Testing | Vitest, Playwright + axe-core, Lighthouse CI | — | — |
| Tooling | pnpm workspaces, TypeScript strict, Biome | — | ESLint + Prettier |

LightGBM and Pagefind are removed from the stack.

### 9.2 Repositories

- **`amc-problem-trainer` (code)**, public-capable, licence per D5. It holds no MAA text; it contains Tier O fixtures only.
- **`trainer-content` (private)**: original-problem YAML, answer-key entries with their booklet hashes, MAA statistics extracts, rights documents and review logs. Mounted at `content/` as a submodule; CI runs inside the private-repo Actions credit [notes: architecture_and_costs §9].
- **Attempt exports never enter a repository.** They live in `~/trainer-data/`, encrypted at rest.

### 9.3 Rendering and caching

| Content | Strategy |
|---|---|
| Landing, exam list, exam pages, topic pages, `/about/*`, `/problems/difficulty`, `/progress/sample` | Static HTML |
| `/p/{slug}` (on-screen) | Static HTML with the statement, choices, figures, tags and badge. **No answer, no solution.** One island for answering |
| Bank, builder, Train, runner, Progress, Review, Bookmarks, Settings | Static shell + island; data from the static index, IndexedDB, or the API when signed in |
| `/api/*` | Worker; headers set in code (`_headers` doesn't apply to Worker responses [V8]) |

Expected static file count is under 1,000: about 200 exam pages, about 100–150 on-screen problems, topic and about pages, index files, fonts and diagrams. That is far from the 20,000 cap, so the Pagefind question is moot. Caching: hashed assets `public, max-age=31536000, immutable`; HTML `public, max-age=300, stale-while-revalidate=86400`; `/d/*` immutable.

**Performance budget** (Lighthouse CI, mid-range mobile; START): LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms; JS ≤ 35 KB gzipped on `/p/*` and exam pages; bank index ≤ 60 KB gzipped per contest file.

### 9.4 Data flow and the bank index

```
BUILD (CI or maintainer)
content/ ─► tools/import (normalize, checks) ─► build/content.sqlite
ml/artifacts/item_params_vN.json ─┐
astro build ─► dist/ (HTML, idx/v{hash}/{amc8,amc10,amc12,aime,orig}.json, d/*.svg)
           └► worker bundle: answer keys + item table + Tier O hints/solutions + packages/core
RUNTIME
Browser ─static─► CDN (free, unlimited)
Browser ─POST /api/grade (batch)─► Worker (keys in bundle; 0 D1 reads/writes)
Browser ─POST /api/beacon─► Worker ─1 row─► D1          (anonymous, opt-out, §9.6)
Browser ─/api/train/next, /api/attempt─► Worker ─user_state (+ attempt rows)─► D1   (signed in)
Local mode: packages/core in the browser; state in IndexedDB
```

- **Bank index (R1):** one JSON file per contest family, holding an array of tuples `[problem_idx, year, variant, number, topicMask, techMask, d×20, state, flags]` loaded into typed arrays on arrival [R1-43]. A binary format is adopted only if the M1 benchmark misses the 60 KB / 16 ms budgets. There are no strings beyond IDs, so the per-shard strings problem goes away [R1-32].
- **`problem_idx` is stable and append-only across releases:** a build check fails if any existing problem's index changes, because per-user blobs are keyed by it [R1-32].
- **Client filtering:** one pass over typed arrays computes results and facet counts (target < 16 ms p95 for 7k rows on a mid-range Android device; benchmark in M1).
- **Personal status** comes from the user state's sparse problem records (§11.2), cached in IndexedDB with an ETag. It costs one row read.
- **Server selection:** the Worker bundles the same item table plus parameters, so `/api/train/next` never queries problems in D1.

### 9.5 Grading, attempts and serve tokens

- **Keys** live in the Worker bundle and are regenerated per release. A corrected key needs a redeploy, which fits inside R-D1's 48 h. Source maps and CI artifacts containing `keys.generated.ts` are never published [R1-30]. Keys aren't truly secret (grading returns them, and AoPS hosts keys); the goal is integrity of signed-in statistics.
- **`POST /api/grade`** (anonymous, stateless): `{items:[{problem_id, response}]}`, up to 30 items per call → `{results:[{correct, answer}], score?}`. One call grades a whole answer sheet or worksheet [R1-37].
- **`POST /api/attempt`** (signed in): `{items:[{serve_token?, problem_id, response, outcome, source, timing_mode, time_ms, hints_used, solution_viewed_before, saw_answer_first, self_error?, client_ts, attempt_key}], abandoned_tokens:[…]}`. In one D1 batch it inserts the attempt rows (including `abandoned` rows for tokens received but never answered) and rewrites `user_state` once [R1-12]. Returns results, review updates and band-word changes.
- **`POST /api/solution`** `{problem_id, level, reveal?}`: returns hint or solution HTML for Tier O. Revealing before an attempt is an explicit POST and is recorded (signed in) or recorded locally (local mode). There are no side effects on GET [R1-36]. The reveal gate is a UX safeguard, not a security boundary, because our own solutions are not secret.
- **Serve tokens:** `/api/train/next` returns `HMAC-SHA256(key[kid], kid|user_id|session_id|problem_id|slot|template|pred_p|sel_p|served_at|exp)` with `exp` = 24 h (START). Two keys are active during the 6-monthly rotation [R1-36]. `n_served` is written only at session end [R1-12].

### 9.6 Anonymous calibration beacon (decision D13)

**Why.** Local-mode and signed-out practice otherwise contributes nothing to calibration, and under-13 students are much of the AMC 8 audience [R1-13].

**What it sends.** Once per session (on end, or on `pagehide` via `navigator.sendBeacon`): `{release_id, batch_id (random, used only for dedupe), items:[{problem_id, outcome, is_first, is_clean, source, timing_mode, theta_band (rounded to 0.5 D), sel_p}]}`, with at most 40 items. There is no cookie, no identifier and no link between batches.

**Storage.** One D1 row per batch (`beacon_batch`) with the JSON payload. That is 1 write per anonymous session, not one per item. The IP address is never stored. Worker logs are disabled or head-sampled to 0 for `/api/grade` and `/api/beacon` (verify the wrangler `observability` option names on the installed version).

**Use.** Fixed-person calibration with `theta_band` as a known covariate (§6.6), under its own source offset and noise. Batches are untrusted: payloads are schema-validated, implausible batches are dropped (START: > 90% correct on items with P < 0.3), and beacon data alone can never make an item `calibrated`.

**Defaults (counsel to confirm).** On for signed-out users whose age screen said 13+, with a notice and an off switch in Settings. **Off for under-13 users** until counsel confirms it falls outside COPPA "personal information" or within the internal-operations exception. The FTC treats an IP address as a persistent identifier [V13].

### 9.7 Authentication and age screen

- Better Auth with Google and GitHub. `mapProfileToUser` drops name and image; we keep the provider subject and email. Disable the default session IP-address and user-agent capture (verify the option name on the installed version, 1.7.x) [R1-28].
- Cookies: `__Host-` prefix if Better Auth allows renaming; otherwise `__Secure-` with `Path=/` and no `Domain`. HttpOnly, Secure, SameSite=Lax, 30-day rolling. Origin check on every state-changing request.
- **Spike (go/no-go in Phase 4):** on a deployed Free Worker with production config, p99 CPU of the **real OAuth callback** and of `GET /api/session`, cold and warm, must stay under 10 ms. If it fails, use Workers Paid (decision D18) or move accounts to R1.1 (the cut line, §13.4).
- **Age screen [R1-35]:** one neutral birth month-and-year select, shown before practice starts and again before account creation, with no copy revealing the cutoff. Under 13: `age_screen = under13` is stored locally (never sent) and honored on return, and account creation is unavailable. 13 or older: account creation is allowed and the server stores only `age_attested_13plus = 1`.
- **Admin:** no production admin UI. Content is managed through the repo; moderation is a CLI against D1 via wrangler with a keychain-held token.

### 9.8 ML pipeline (offline)

```
pnpm data:export            # full scan of attempt + beacon_batch since (watermark − 7 days), dedupe by key;
                            # user_id → HMAC(pepper, user_id); apply tombstones → ~/trainer-data/*.parquet
uv run ml/stats_extract.py  # MAA/E2H numbers → difficulty_observation + coverage table (Phase 2)
uv run ml/base_fit.py       # NUTS base model (once per scale version) → α, β, anchors, priors
uv run ml/refit_items.py    # monthly fixed-person item refit → item_params_v{run}.json
uv run ml/eval/replay.py    # time-sliced replay → ml/reports/replay_{date}.md
pnpm ml:publish             # validate; diff vs live; block if > 5% of calibrated items move > 0.5 D
                            # or anchor drift > 0.1 logit (START); write params into index + bundle; release
```

The 7-day late-arrival window covers offline sync that delivers old `client_ts` values late [R1-27]. Item parameters never live in D1, so a refresh costs zero D1 writes.

### 9.9 Local mode (everyone's default)

`packages/core` runs in the browser. State lives in IndexedDB under a versioned schema mirroring §11.2 (θ, sparse problem records, review records, attempts capped at the last 5,000, bookmarks, settings). Grading goes through `/api/grade`. Export and import use a zod-validated JSON file. A 13+ user converting to an account uploads history through `/api/import` in chunks, throttled to 2,000 rows per user per day (START), with a progress note, because imports are D1 writes.

---

## 10. Zero-cost deployment analysis

### 10.1 Free-tier limits used (as of 2026-11-17; re-check before launch)

| Service | Limit |
|---|---|
| Workers Free | 100k dynamic requests/day; 10 ms CPU/request; 20,000 static files/version; 64 MiB script (uncompressed); 1 s startup [V2] |
| D1 Free | 5M rows read/day; 100k rows written/day, **including index rows and deletes** [V1]; 500 MB per DB; 2 MB max row |
| WAF (Free) | 1 rate-limiting rule, 10 s period, by IP [V4]; requires the site on a Cloudflare zone (custom domain, D8) |
| GitHub Actions | Free on public repos; $12/month credit on private |
| Email | None in R1 |

### 10.2 Capacity estimates (START; replaced by measurements in M2 and M4)

D1 returns `meta.rows_written` and `meta.rows_read` per query, so M4 measures real per-attempt costs instead of assuming them.

**Per signed-in DAU (12 problems, about 1.2 sessions):**
- **Requests ≈ 30:** a worst case of 12 next + 12 attempt for on-screen sessions; worksheets use about 1 plan + 1–3 submit calls.
- **Rows written ≈ 30:** 12 × (1 attempt row in a `WITHOUT ROWID` table with no secondary index + 1 `user_state` rewrite) = 24, plus about 2 abandoned rows, about 2.4 for session start and end, about 1 override, about 0.5 bookmark. Batched worksheet submits cut the `user_state` share further. The V0 schema would have cost 5.7–6.7 rows per attempt [R1-27].
- **Rows read ≈ 30:** 1 `user_state` read per call.

**Per anonymous visitor:** about 8 requests (mostly batched grades, plus 1 beacon) and about 1.2 rows written (beacon batches).

| Resource | Constraint | Example: 1,500 signed-in + 5,000 anonymous |
|---|---|---|
| Requests | 30·S + 8·A ≤ 100k | 45k + 40k = 85k (near the limit; requests bind first) |
| Writes | 30·S + 1.2·A ≤ 100k | 45k + 6k = 51k |
| Reads | ≈ 30·S + monthly export scans | small |
| Storage | ~150 B per attempt row; ~4 KB per typical `user_state` | 500 MB ≈ 3M attempts ≈ 6 months at 18k attempts/day |

The free ceiling is about **3,300 signed-in DAU with no anonymous traffic**, falling as anonymous traffic grows (about 1,800 alongside 5,000 anonymous visitors a day). **Deletes count:** an account with 5k attempts costs about 5k written rows to purge, which is throttled (§12.4). A monthly export scan of 1M attempt rows reads 1M rows (20% of one day) and runs off-peak.

### 10.3 Upgrade thresholds

| Trigger (any one) | Action | Cost |
|---|---|---|
| DB > 400 MB; writes or requests > 70k/day on 3 days in a week; static files > 18k; any endpoint p99 CPU > 8 ms; the auth spike fails | Workers Paid (includes D1 Paid) | **$5/month** |
| Past Paid inclusions (10M requests/month) | Usage-based | Re-estimate |

**Monitoring:** `pnpm ops:usage` (daily, read-only API token) logs requests, reads, writes, size and **anonymous grade volume separately** to `ops/usage.csv`, and opens a GitHub issue at 70% of any limit (START).

### 10.4 Over-quota behavior

`/api/*` fails closed while the static site keeps serving. On 1027 or a network error, the client goes offline: attempts and beacon batches queue in IndexedDB with idempotency keys, grading shows "Saved; will grade when online", and Home explains what happened. Queued sync after the 00:00 UTC reset waits a random 0–6 h (START), so the new day's budget is not spent in one spike [R1-37].

---

## 11. Database schema

Full DDL is in **Appendix A**. This section states the design rules.

### 11.1 Stores and separation

- **(A) Content and ML store:** `build/content.sqlite`, compiled at build time and never deployed. It keeps three kinds of data strictly apart: original sources (`source_record`, immutable), normalized content (`problem_content`, `solution`, versioned) and ML output (`difficulty_observation`, `model_run`, `difficulty_estimate`).
- **(B) Runtime store:** D1 holds per-user rows plus `beacon_batch`. It has no problem mirror and no solution table in R1, because the Worker bundle carries those.
- Timestamps: ISO-8601 UTC text in (A); integer epoch ms in (B). Day numbers in blobs are days since 2020-01-01 (u16).

### 11.2 The `user_state` row

One row per user carries everything the selector and the bank need, so serving costs one read and an attempt one rewrite [R1-19, R1-44]:
- `theta_json`: `{"g":[θ,sd,n], "t":{"cp.count":[θ,sd,n,last_practiced_day],…}, "tech":{"tech.pie":[att,miss,last_day]}}`.
- `probs_blob`: sparse records sorted by `problem_idx`, 5 bytes each: `problem_idx u16`, `flags u8`, `last_seen_day u16`. Flags: attempted, solved, solved_with_help, missed_last, revealed, bookmarked, saw_answer_first, in_review. A user with 600 touched problems needs 3 KB.
- `review_blob`: 6 bytes per review item: `problem_idx u16`, `box u8` (1–4, 5 = retired), `due_day u16`, `reason u8`.
- `recent_ts_json`: ring of the last 60 submit times (per-user rate limit).
- Size: typically 2–8 KB, heavy users about 20 KB, against D1's 2 MB row limit.

### 11.3 Write-frugal rules (verified billing: index rows and deletes count)

1. Append-only logs (`attempt`, `practice_session`, `override_event`, `beacon_batch`) are `WITHOUT ROWID` tables whose primary key serves every access path. They have no secondary indexes and no `AUTOINCREMENT`.
2. `attempt` primary key = `(user_id, attempt_key)`, where `attempt_key` is a client-generated 26-character ULID. A retry repeats the key, so `INSERT … ON CONFLICT DO NOTHING` makes it idempotent, and the time prefix gives per-user time order [R1-27]. (The review's other option, `(user_id, created_at, key)`, would break idempotency on retry, because server time differs between tries.)
3. Per-user range scans (data export, deletion) are rare and use the PK prefix. Calibration export is a monthly full scan.
4. Log tables carry `user_id` **without** a foreign-key cascade, so deleting a user can't trigger one giant write. Deletion goes through a purge queue (§12.4).
5. Review and status live in `user_state`, not in their own tables.

---

## 12. Security and privacy

### 12.1 Threats and controls

| Area | Control |
|---|---|
| Answer secrecy and stats integrity | Keys in the Worker bundle; never in static assets; server grading; hashed client keys rejected (5 letters or 1,000 integers are brute-forced instantly) [report §8] |
| AuthZ | Every query takes `user_id` from the verified session; a test enumerates routes and asserts it |
| Sessions/CSRF | Cookies per §9.7; Origin checks; Better Auth CSRF protection; no state change on GET |
| Rate limiting [R1-29] | Free WAF rule on `/api/*` (START 60 req / 10 s per IP; needs the custom domain). The Workers `ratelimit` binding (GA; per location, eventually consistent; 10 or 60 s periods) for `/api/grade` (30/min) and auth, if a Free deploy accepts it (unverified; tested on first deploy). Otherwise a D1 bucket for auth only. Per-user attempt limits through `user_state` (60/min, 2,000/day). No in-isolate buckets |
| LaTeX/HTML/SVG | Build-time KaTeX with `trust:false` and finite limits; DOMPurify, nothing changed after sanitizing; SVG only via `<img>` with `nosniff` and sandbox CSP; formula input caps (8 KB per formula, 64 KB per problem; START) [R1-42] |
| Asymptote/TeX | Sandboxed container, `-safe`, no network |
| Supply chain | Exact pins; `pnpm audit`; Renovate PRs re-run C15; DOMPurify pinned after a soak |
| Secrets | `wrangler secret` only (HMAC keys with `kid`, OAuth secrets, export pepper kept off the analysis machine's data folder); rotate every 6 months (START) |

### 12.2 Content Security Policy (corrected) [R1-26]

The V0 header policy would have broken KaTeX (style attributes) and couldn't work on static pages (nonces need a per-response Worker). V1:
- **Astro `security.csp`** emits a per-page `<meta>` CSP with hashes for inline scripts and style elements. Style **attributes** are allowed through Astro's attribute-kind `'unsafe-inline'` resource, because KaTeX output needs `style=""`. Scripts and style elements stay hash-restricted. Residual risk is low, since DOMPurify already strips scripts and handlers. Directives: `default-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'`. Verify the exact config shape against the pinned Astro version; the CSP is not active in `astro dev`, so tests run against `preview`.
- **`_headers`** for HTML adds what a meta CSP can't carry: `Content-Security-Policy: frame-ancestors 'none'`, plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a restrictive `Permissions-Policy`. It does **not** repeat `script-src`: both policies are enforced together, and a header `script-src 'self'` would block Astro's hashed inline scripts.
- **Worker responses** set their own headers: `Cache-Control: private, no-store`, `nosniff`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- `/d/*`: the sandbox CSP of §5.4.
- **Test:** Playwright fails on any `securitypolicyviolation` event on every template, including a KaTeX-heavy page (AT-M1-08). Trusted Types are not in R1.

### 12.3 Minors and COPPA basics (not legal advice; counsel review is a launch gate)

**FACT.** The amended COPPA Rule has been enforceable since 22 April 2026. It requires a written retention policy with a deletion timeframe that is not indefinite, a written information security program, and separate parental consent before disclosing children's data to third parties. A site built for AMC 8 students may be judged directed to children regardless of its age gate [report §6]. FTC staff guidance: age screens must be neutral; a checkbox like "I am over 12" is not; sites should prevent back-button age changes; an IP address is a persistent identifier; the internal-operations exception is narrow [V13].

**Posture (PROPOSAL):**
1. **Under 13: local mode only.** No account, no identifier, no analytics, no beacon (until counsel clears D13). The only server contact is stateless grading. Worker logs off for those routes.
2. **13+ accounts:** OAuth subject and email only; pseudonymous IDs in all exports.
3. **No third parties** receive user data: no ads, trackers, chat widgets or third-party embeds; fonts self-hosted.
4. Nothing public by default; no pressure mechanics; no email in R1.
5. **Export:** *Download my data* returns profile, attempts, review, bookmarks, sessions and overrides.
6. **Retention:** attempt and session rows of accounts inactive for 18 months are deleted; accounts inactive for 24 months are deleted after a sign-in notice (START; counsel to confirm). Beacon batches are kept 24 months (START).
7. **Research:** A/B testing is described in the privacy notice; publishing research needs opt-in (`research_consent`) and ethics review.
8. A written security program (`docs/security/program.md`) is required before public launch. Parent-consent accounts wait for D9. Non-US law (GDPR, UK AADC) was not researched, and that gap is on the risk register.

### 12.4 Exports and deletion [R1-27, R1-34]

- **Stable pseudonym:** exports replace `user_id` with HMAC(pepper, user_id). The pepper is a secret kept outside the analysis data and rotated only with a full re-export. This keeps longitudinal linkage (replay by user, common-person linking), which V0's per-export salts would have broken.
- **Deletion:** immediate revocation of sessions and deletion of `user`, `account`, `session`, `user_profile`, `user_state` and `bookmark`. Then a `deletion_queue` row drives chunked purges of `attempt`, `practice_session` and `override_event`, within a daily allowance (START: 20k rows/day across all users). The notice says "fully removed within 7 days" (counsel to confirm).
- **Local exports:** each deletion appends the user's pseudonym to a tombstone list, and `pnpm data:export` removes those users from `~/trainer-data/` before every analysis run. The privacy notice states that model parameters already published cannot be "un-fit", but no row-level data persists.
- An audit row in `data_request_log` keeps only the pseudonym hash.

---

## 13. MVP specification (Release 1)

### 13.1 R1 does

| Area | Included |
|---|---|
| Content | **Tier B** for every modern exam with a grade 1–3 key (AMC 8 1999+, AMC 10/12 2000+, AIME 1983+). **Tier O** set (planning size 100, focused on D ≈ 0.5–2.5; D6) |
| Metadata | Topics on the priority subset (extended as throughput allows); techniques on a smaller subset; hand-curated shared AMC 10/12 mapping; diagram flags |
| Difficulty | Scale v1 (affine, AMC 10/12-anchored) if the base fit passes its gate, otherwise "all provisional". States per §6.7 with the coverage check. Curve everywhere |
| Practice | Exam answer sheets; adaptive Train (on-screen one at a time, booklet worksheets); Build with shareable `/s#` links; Review (Leitner); Bookmarks; warm-up; random-at-difficulty option |
| Explanations | T1–T8 with the §7.7 gates; band words only until the range check passes; `/about/training` |
| Accounts | Local mode for everyone, with export/import. Google/GitHub OAuth sync for 13+ as the last milestone (cut line §13.4) |
| Data | All attempt fields (`source`, `timing_mode`, `sel_p`, abandoned serves); anonymous beacon per D13; monthly fixed-person refit; time-sliced replay report |
| Privacy | Age screen, export, throttled deletion, retention job, counsel-reviewed notice |
| Accessibility | WCAG 2.2 AA for everything we render; axe-clean; manual screen-reader pass |
| Ops | Cloudflare Free; usage monitor; takedown runbook dry-run; offline queue with jitter |

### 13.2 R1 does not

- Show MAA problem text, choices or figures; that needs Tier M after Gate G-M. AoPS solutions, AoPS `[asy]` code and scraped text are never published.
- Cover AJHSME or AHSME (R1.1), or per-problem Tier B pages and synopses.
- Offer hints or solutions for MAA problems, any LLM feature, passwords, magic links, email, under-13 accounts, teacher or class features.
- Include experiment assignment (only the `arm` column), distractor notes, prerequisite suggestions, technique-level θ, qualification odds, a new-item ML model, R2, a print handout builder, the local booklet viewer, a MathJax mode, localization or a native app.

### 13.3 Release 1 exit criteria

- Every §8.4 page passes its acceptance tests on Chrome, Firefox and Safari at 375 px and 1280 px.
- 0 axe violations; 0 CSP violations; Lighthouse budgets met on `/p/*`, `/exams/*` and `/problems`.
- 100% of published records pass the publish gate; 0 open key disagreements.
- No `calibrated` badge ships unless the §6.7 coverage check has passed. Scale v1 is frozen, or the site is labelled "all difficulties provisional".
- The time-sliced replay report exists, whatever its result.
- **Tracked and reported, without pass thresholds** [R1-10]: share of practice served on screen; share of booklet attempts flagged *saw the answer* or *couldn't find it*; abandonment by source; override rates by template.
- Counsel has reviewed the privacy notice, COPPA posture and beacon default. The written security program exists. The takedown runbook has been dry-run end to end in under 4 hours.

### 13.4 Cut line

If the schedule slips, cut in this order: (1) accounts and sync move to R1.1 (local mode and beacon remain, so the product still works and still learns); (2) technique tags beyond what is done; (3) the Tier O set below its planning size, with a floor of 40 problems (START), and the "On screen" source hidden for windows with fewer than 3× the session length. **Never cut:** verified keys, the exam answer sheet, the attempt logging fields, the privacy posture, or accessibility of what we render.

---

## 14. Implementation roadmap

| Phase | Goal | Milestone and acceptance criteria |
|---|---|---|
| **0. Decisions and rights** (week 1) | Settle or default §17; finalize `docs/rights/maa_request_draft.md`; **the user sends it**; create the private content repo; pick the M1 exams (D12) | Request sent (by the user); decisions recorded |
| **1. Walking skeleton** (weeks 1–3) | Repo, tokens, one Tier O on-screen problem with a diagram, one Tier B exam answer sheet, batched grading, CSP, deploy | **M1** (§16): AT-M1-01…15 pass |
| **2. Facts at scale** (weeks 4–8) | Answer keys for all modern exams (§4.7); a tagging pilot of 3 contest-years, then topic tagging of the priority subset; MAA/E2H statistics extraction and coverage table; exam list and pages; bank; Tier O pilot of 20 problems with authoring time measured | **M2:** C11 = 0 fails for every keyed exam; topic κ with bootstrap CIs from the pilot; coverage table published internally; `/problems` filters 7k records in < 16 ms p95 on a mid-range Android device; every exam page passes the answer-sheet E2E; Tier O throughput measured and D6 revisited |
| **3. Engine and local product** (weeks 6–12) | `packages/core` (learner model, selector, review, explanations, overrides); on-screen Train and worksheets; Build; Progress, Review, Bookmarks, Settings; local export/import; beacon endpoint behind the D13 flag; NUTS base fit and v1 draft; booklet-viewer spike | **M3:** seeded selector tests; quantized parity across Chromium, WebKit and Firefox; every gate unit-tested at threshold ±1; synthetic learners recover θ with r > 0.7 after 15 answers (START; Pelánek reports 0.8 at about 10 [report §5]); base-fit evaluation (§6.9) with the baseline measured; v1 frozen or deferred. **Gate G-M evaluated** |
| **4. Accounts and sync** (weeks 11–15) | Auth spike (§9.7), then Better Auth + D1 schema, `/api/attempt`, serve tokens, import, deletion queue, export with pseudonyms; monthly refit pipeline; replay harness | **M4:** spike passes, or D18/cut line invoked; authZ route-enumeration test; measured `rows_written` per single on-screen attempt ≤ 3 (START); purge stays within its allowance; pseudonyms stable across two exports; replay is time-sliced |
| **5. Public beta (R1)** (weeks 15–19) | Counsel review, security program, accessibility audit, takedown dry run, Tier O to planning size | **R1** exit criteria (§13.3) |
| **6. R1.1** (months 5–7) | AJHSME/AHSME keys; technique coverage; first site-data refit; numeric ranges if validated; local booklet viewer if D14 = yes; accounts if cut | Each item behind its own acceptance test |
| **7. Learning study + polish** | Pre-registered B0 vs T study; distractor notes; print handouts | Analysis published whatever the result |
| **8. Tier M** (only after permission) | Tier M tooling (§5.1, C08, C16, C17, second reviewer); priority-subset import; Train default switches to on screen where covered | Every Tier M record passes the gate; attribution verified |
| **9. Olympiad** | Proof records, rubric self-assessment, expert pairwise difficulty, MOHS only with permission | Proof rendering at 375 px; rubric tested with 5 students |

**Critical path:** Phase 0 → M1 → M2 (keys, statistics) → M3 (engine, base fit) → M4 → R1. Site-data calibration is **off** the R1 critical path: R1 can launch with MAA-anchored and provisional values. Tier O authoring runs continuously from Phase 1. Gate G-M never blocks R1.

---

## 15. Risk register

| ID | Risk | L | I | Mitigation | Trigger |
|---|---|---|---|---|---|
| R-L1 | MAA declines or doesn't answer | M | M | Booklet edition + originals designed as a complete product (§4.5); statistics used as numbers per D1b | Gate G-M |
| R-L2 | Complaint about Tier B metadata | L | M | Facts only; no synopses; kill switch < 4 h | Notice → runbook |
| R-L3 | Use of MAA statistics or E2H labels contested | L | M | Ask explicitly (D1b); keep private; the scale can be refit without them | MAA reply |
| R-L4 | Copied code from AGPL or unlicensed repos | L | M | Study only; licence check in the PR template | PR review |
| R-L5 | Students lack booklet copies, or copy sources disappear | M | H | Copies from schools and competition managers; D17; the "my booklets" library; originals; Tier M | *Couldn't find it* rate > 10% (START) |
| R-D1 | Wrong answer keys | M | H | Grade 1–3 sources, double entry, C11; "wrong key" flag | Flag → re-verify within 48 h |
| R-D2 | Shared AMC 10/12 mapping errors or DIF corrupt linking | M | M | Hand curation from booklets; DIF screen; anchor residual diagnostics | Residual > 2 SD |
| R-D3 | Unreliable tags | M | M | Bootstrap-CI κ; targeted double tagging; merge rule | κ upper CI < 0.6 |
| R-M1 | Rendered math differs from source | L | H | No automatic brace edits; C16; C15 | C15/C16 fail |
| R-M2 | Diagram fidelity loss | L | H | Originals compiled from their own source; redraws need two reviewers | Reviewer rejects |
| R-M3 | Original problem wrong or ambiguous | M | H | Blind second solve; user flags; withdraw on dispute | Any dispute |
| R-C1 | Little of the *served* bank is beyond prior-only | H | M | MAA anchors; beacon; honest badges | % of served items at least provisional < 50% at R1 (START) [R1-04] |
| R-C2 | AMC 8 and AIME offsets weakly identified | H | M | Provisional cap; offset SD gate; common-person and beacon links | Offset SD not < 0.2 by R1.1 |
| R-C3 | Contamination from booklet or web sources biases b | M | M | Per-source offsets; residual comparison before pooling; *saw the answer* flag | Source residual gap > 0.3 logit |
| R-C4 | Non-random missingness (too hard, abandoned) | M | M | Logged; sensitivity run; flagged items stay provisional | b shift > 0.3 logit |
| R-C5 | Badges overclaim | M | M | No ADVI states; coverage check gates the badge | Coverage < 0.75 |
| R-A1 | Selector feels worse than random | M | H | Random-at-difficulty option; override telemetry | Override rate > 25% |
| R-A2 | Misleading explanations | M | M | Residual tests with Holm; band words; threshold unit tests | User report |
| R-A3 | Study underpowered | H | M | Within-subject design, ANCOVA, honest reporting | Power check |
| R-P1 | Request or write budget binds early | M | M | Batched grading; one-row state; measured `rows_written`; $5 ready | 70% alerts |
| R-P2 | Auth CPU > 10 ms on Free | M | M | Real-callback spike; Workers Paid fallback | Spike |
| R-S1 | XSS via LaTeX or SVG | L | H | Build-time rendering, DOMPurify, sandboxed SVG, CSP, C13 | C13 hit |
| R-S2 | Account takeover via OAuth misconfiguration | L | H | Defaults, Origin checks, pre-launch review | Review |
| R-S3 | Site judged directed to children | M | H | Local mode for under-13s; beacon off for them; counsel gate | Counsel opinion |
| R-S4 | Non-US privacy gaps | M | M | Minimization; research before marketing abroad | EU/UK traffic > 10% |
| R-S5 | Beacon poisoning | M | L | Validation, plausibility filter, source offset, never sole evidence | Anomaly report |
| R-X1 | Booklet workflow friction drives users away | M | H | Worksheets grouped by booklet; exam sheets; on-screen originals; booklet viewer (D14); Tier M | Worksheet completion < 60% of on-screen (START) |
| R-X2 | LIVE adds search, review and adaptivity | M | M | Compete on calibration transparency, explanations, openness, booklet-first training | Quarterly check |
| R-X3 | Single-maintainer bus factor | H | M | Runbooks; simple stack; reproducible builds | — |
| R-X4 | Tier O throughput too low | H | M | Focus on easier levels; measured pilot; volunteers (D4); cut-line floor | Pilot time > 3 h/problem |
| R-X5 | Free-tier terms change | M | M | Drizzle keeps Postgres open; monthly pricing-page check | Diff |

---

## 16. First implementation milestone (M1: walking skeleton)

**Goal:** prove both surviving content flows end to end on tiny data:
- Tier O YAML → checks → KaTeX/DOMPurify → a static on-screen page with a diagram → grading;
- a Tier B exam page → answer sheet → one batched grade → official score;

plus the design tokens, `DifficultyCurve`, the CSP, the logging record shape (computed locally) and a CPU benchmark. No accounts and no adaptive logic yet.

**Fixture data:**
- (a) **two Tier B exams** (one AMC 10, one AIME; years per D12), keys entered twice by hand from official booklets, topics tagged by us;
- (b) **four Tier O problems**: one with an Asymptote diagram, one AIME-format, one with wide display math, one `not_to_scale`;
- (c) one deliberately bad record per R1 check (C01–C07, C09–C16) under `fixtures/bad/`.

### 16.1 Repo layout

```
amc-problem-trainer/
├─ package.json  pnpm-workspace.yaml  biome.json  tsconfig.base.json  .nvmrc
├─ apps/web/                        # Astro site + API endpoints (one Worker)
│  ├─ astro.config.mjs              # output 'static', @astrojs/cloudflare, preact(), security.csp
│  ├─ wrangler.jsonc                # D1 binding DB; observability off for grade/beacon; compatibility_date
│  ├─ public/_headers               # HTML security headers; /d/* sandbox CSP + nosniff
│  ├─ public/fonts/                 # self-hosted woff2
│  └─ src/
│     ├─ styles/{tokens.css,base.css}
│     ├─ layouts/Base.astro
│     ├─ components/                # DifficultyBadge, ConfidenceTag, DifficultyCurve, ProblemStatement,
│     │                             # BookletCard, AttributionLine
│     ├─ islands/                   # AnswerBox.tsx, AnswerSheet.tsx, BankFilter.tsx
│     ├─ pages/
│     │  ├─ index.astro  problems/index.astro  about/difficulty.astro
│     │  ├─ p/[slug].astro          # Tier O only; getStaticPaths from build/content.sqlite
│     │  ├─ exams/[contest]/[exam].astro
│     │  └─ api/grade.ts            # prerender = false; batched
│     └─ lib/keys.generated.ts      # git-ignored; generated at build
├─ packages/
│  ├─ core/        # pure TS: config/defaults.ts, difficulty/{scale,state}.ts, grading.ts, scoring.ts,
│  │               # attempt/{clean,outcome}.ts, math/exp.ts (deterministic), rng.ts
│  ├─ content-schema/               # zod: problem YAML, exam, key, diagram, rights
│  ├─ render/                       # katex+dompurify wrapper, macros.v1.json, mathml-canon.ts, checks/
│  └─ db/                           # drizzle schema (Appendix A.2 subset), migrations/
├─ tools/{import, asy-sandbox, index-builder}/
├─ fixtures/{content, bad}/
├─ ml/                              # pyproject.toml (uv); stats_extract.py stub; defaults.toml
├─ e2e/                             # Playwright specs + axe + CSP-violation listener
├─ docs/{blueprint/, rights/maa_request_draft.md, runbooks/{takedown.md,release.md}}
└─ .github/workflows/ci.yml         # install, lint, typecheck, unit, check:content, build, e2e, lighthouse
```

`content/` (the private submodule) is absent in M1. The build reads `CONTENT_DIR`, defaulting to `fixtures/content`.

### 16.2 Commands

```bash
pnpm install
pnpm content:build        # → build/content.sqlite, keys.generated.ts, idx/*.json, d/*.svg
pnpm check:content        # R1 checks on CONTENT_DIR; exit 1 on any fail
pnpm check:fixtures-bad   # each fixtures/bad/Cxx fails exactly Cxx
pnpm asy:render           # sandboxed Asymptote → SVG
pnpm db:migrate:local     # drizzle-kit → wrangler d1 migrations apply --local
pnpm dev | build | preview   # build asserts static files < 18,000 and problem_idx stability
pnpm test | e2e | lhci
pnpm bench:worker         # CPU: /api/grade with 30 items; 7k-candidate scoring in a full-path stub
pnpm deploy:preview       # manual; requires the user's Cloudflare account
```

### 16.3 Acceptance tests (all must pass to close M1)

| ID | Test | Pass condition |
|---|---|---|
| AT-M1-01 | Bad fixtures | Each fails its own check and no other fail-level check |
| AT-M1-02 | Good fixtures | 0 fails |
| AT-M1-03 | Static scan | No answer letter or integer and no solution text appear in `dist/**` (grep against the generated key list); `keys.generated.ts` and source maps are absent from `dist/` |
| AT-M1-04 | On-screen grading E2E | On a Tier O page: a correct choice shows "Correct" through the live region; a wrong one shows "Incorrect. The answer is X."; the AIME field treats "7" and "007" as equal |
| AT-M1-05 | Answer-sheet E2E | On the fixture AMC 10 exam: the timer starts on *Start*; 25 rows with blanks allowed; *Submit sheet* sends exactly **one** request; the score matches a hand-computed 6/1.5/0 total; the draft survives a reload |
| AT-M1-06 | Diagram E2E | `<img>` from `/d/{sha}.svg` with non-empty alt; response has `image/svg+xml`, `nosniff` and the sandbox CSP; setting the diagram `unreviewed` blocks the problem from the build |
| AT-M1-07 | Accessibility | axe 0 violations on `/`, `/problems`, a `/p/*`, an `/exams/*`, `/about/difficulty`, light and dark |
| AT-M1-08 | CSP | 0 `securitypolicyviolation` events on every template (including the display-math fixture) in `preview`; KaTeX struts render (screenshot diff vs a no-CSP baseline) |
| AT-M1-09 | Contrast tokens | Unit test computes WCAG ratios for every §8.6 pair and the ramp labels |
| AT-M1-10 | Responsive | At 375 × 812 and 320 × 640: no horizontal page scroll; the sticky bars never cover the focused element while tabbing through the answer sheet and a problem page |
| AT-M1-11 | Bank filter | `/problems?c=aime&n=1-5` shows the fixture's count; facet changes update URL and count without a reload; Back restores state |
| AT-M1-12 | Attempt record | Unit tests: `source`, `timing_mode`, `outcome` and `is_clean` are computed per §7.3 for every row of its table (including `abandoned`, `unavailable`, `omit`) |
| AT-M1-13 | Determinism | `packages/core` softmax pick is identical for 10k seeded cases in Chromium, WebKit and Firefox (quantized scores, deterministic `exp`) |
| AT-M1-14 | CPU | `pnpm bench:worker`: `/api/grade` with 30 items p99 < 2 ms; a full-path stub (decode a 20 KB `user_state` + score 7k candidates + sign a token) p99 < 5 ms (START) |
| AT-M1-15 | Performance | Lighthouse mobile on `/p/*` and `/exams/*`: LCP ≤ 2.5 s, CLS ≤ 0.1, JS ≤ 35 KB gzipped |

**Also delivered with M1:** `docs/rights/maa_request_draft.md` ready for the user; `docs/runbooks/takedown.md`; the typography bake-off screenshots (Source Serif 4 vs Plex Sans at KaTeX 1.0/1.1/1.21em) in `docs/design/bakeoff/` for the user to choose from.

---

## 17. Open decisions for the user

The four identifications are resolved and not repeated. The **default** applies if no answer arrives by the end of Phase 0. **New** marks decisions added in V1.

| ID | Decision | Default / recommendation | Affects |
|---|---|---|---|
| **D1** | Request MAA permission? (a) yes, now; (b) later; (c) never; (d) fair-use republication without permission | **(a)**. The user edits and sends the draft; the booklet edition plus originals is complete without it. (d) is not recommended | §4.5 |
| D1b | Ask MAA about using archived item statistics? | **Yes**, in the same email; until answered, use them internally, never redistributed | §6.4 |
| D1c | Ask about AoPS-hosted `[asy]` source? | **No** for R1 | §5.4 |
| D1d | *(Merged into D1e)* | — | — |
| **D1e** (new) | May the maintainer keep a **private, never-published** text copy of lawfully obtained booklets for internal analysis (duplicate and shared-pair suggestions, LLM tag suggestions)? | **No** until counsel weighs in; tagging and pairing stay manual | §6.8, §7.4 |
| **D2** | Commercial intent | **Free, ad-free, non-commercial at launch** (strengthens the MAA pitch) | §4.9 |
| D3 | Engage counsel before public beta? | **Yes**, a launch gate; the one likely paid item | §12 |
| D4 | Who tags, reviews and blind-solves? | The user plus at least 1 volunteer; Tier O needs a second solver | §4.6, §7.4 |
| **D5** | Licences: code / Tier O content | Code **Apache-2.0**; content **CC BY-SA 4.0** | §4.3 |
| D6 | Tier O size and focus | **Planning size 100, D ≈ 0.5–2.5 first**; revised after the 20-problem pilot; floor 40 | §4.6, §13.4 |
| D7 | Display scale 0–10 vs Elo-like | **0–10** (switchable later) | §6.3 |
| D8 | Product name and domain | Pick **before Phase 4** (OAuth registration and the WAF rule need the domain) | §9.7, §10.1 |
| D9 | Parent-consent under-13 accounts later? | Not in R1; decide after counsel | §12.3 |
| D10 | Hide difficulty before an attempt in sessions? | **Hide** in Train and Exam; show in Bank and Build | §6.10 |
| D11 | Code-public / content-private split? | **Yes** | §9.2 |
| D12 | Which two exams form the M1 fixture? | The user picks one AMC 10 and one AIME | §16 |
| **D13** (new) | Anonymous calibration beacon | **On** for signed-out 13+ (with notice and switch); **off** for under-13 until counsel clears it | §9.6, §12.3 |
| **D14** (new) | Build the local booklet viewer (user's own PDF, rendered locally) in R1.1? | Decide after the Phase 3 spike and counsel's view on location maps; recommended if Gate G-M is negative | §4.10 |
| **D15** (new) | When is Gate G-M evaluated, and may a late permission delay R1? | **End of Phase 3** or the MAA reply, whichever is first; **R1 is never delayed** for Tier M | §4.5 |
| **D16** (new) | Re-send or follow up the MAA request if unanswered? | Follow-up at +8 weeks (START), sent by the user | §4.5 |
| **D17** (new) | May the site name LIVE's free printable versions as one place to get copies? | **Ask the MAA in the request (4.9 d)**; until then, list only schools, competition managers and MAA purchase; never deep-link files | §4.4 |
| **D18** (new) | Approve Workers Paid ($5/month) if the auth spike fails or budgets bind? | **Yes** (cheaper and safer than a rewrite) | §9.1, §10.3 |

---

## Appendix A. DDL

### A.1 Content and ML store (`build/content.sqlite`, never deployed)

```sql
-- Identity -------------------------------------------------------------------
CREATE TABLE contest_exam (
  exam_id       TEXT PRIMARY KEY,                      -- 'amc10-2022a', 'aime-2023ii', 'orig-set-01'
  contest       TEXT NOT NULL CHECK (contest IN ('ajhsme','amc8','ahsme','amc10','amc12','aime','usajmo','usamo','original')),
  year INTEGER, variant TEXT NOT NULL DEFAULT '',
  n_problems    INTEGER NOT NULL,
  time_limit_s  INTEGER,                               -- per exam, not per contest (AHSME eras differ)
  scoring_rule  TEXT NOT NULL CHECK (scoring_rule IN ('amc8_1_0','amc_6_1.5_0','aime_1_0','proof_7','none'))
);
CREATE TABLE problem (
  problem_id    TEXT PRIMARY KEY,                      -- 'p_' + 10-char base32, stable forever
  problem_idx   INTEGER NOT NULL UNIQUE,               -- dense, append-only; keys per-user blobs (build check)
  origin        TEXT NOT NULL CHECK (origin IN ('maa','original')),
  tier          TEXT NOT NULL CHECK (tier IN ('B','M','O')),
  answer_format TEXT NOT NULL CHECK (answer_format IN ('mc5','int_0_999','proof')),
  slug          TEXT NOT NULL UNIQUE,                  -- 'amc10-2022a-14' or 'o-0042'
  has_diagram   INTEGER NOT NULL DEFAULT 0,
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
  second_source_id TEXT REFERENCES source_record(source_id),   -- required for secondary_agreed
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
CREATE TABLE original_meta (                           -- Tier O authoring facts
  problem_id TEXT PRIMARY KEY REFERENCES problem(problem_id),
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
  not_to_scale INTEGER, not_to_scale_evidence TEXT,
  alt_text TEXT, long_description TEXT, alt_author TEXT, alt_reviewed_by TEXT, alt_gives_away_answer INTEGER,
  display_asset_sha256 TEXT,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('unreviewed','auto_pass','auto_fail','human_approved','rejected')),
  rights_id TEXT REFERENCES rights_grant(rights_id)
);
CREATE TABLE diagram_asset (
  asset_sha256 TEXT PRIMARY KEY, diagram_id TEXT NOT NULL REFERENCES diagram(diagram_id),
  mime TEXT NOT NULL, width INTEGER, height INTEGER, viewbox TEXT,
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
  content_id TEXT NOT NULL,                            -- problem_content id, or 'key:'||problem_id for Tier B
  check_id TEXT NOT NULL,                              -- 'C01'..'C17'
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
          'site_on_screen','site_exam_sheet','site_worksheet','site_web_pointer','site_beacon','mohs','expert_pairwise')),
  value REAL NOT NULL, n INTEGER, n_answered INTEGER, omit_rate REAL, population TEXT, year INTEGER,
  provenance TEXT NOT NULL, licence_note TEXT
);
CREATE TABLE model_run (
  run_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('base_fit','item_refit','joint_validation','sensitivity','learner_replay')),
  fit_method TEXT NOT NULL CHECK (fit_method IN ('nuts','laplace','advi')),
  code_commit TEXT NOT NULL, data_snapshot TEXT NOT NULL, params_json TEXT NOT NULL, metrics_json TEXT,
  scale_id TEXT REFERENCES scale_version(scale_id), created_at TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE difficulty_estimate (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), run_id TEXT NOT NULL REFERENCES model_run(run_id),
  b_mean REAL NOT NULL, b_sd REAL NOT NULL, guess_c REAL NOT NULL,
  d_display REAL NOT NULL, d_sd REAL NOT NULL,         -- d_sd includes population-offset uncertainty
  state TEXT NOT NULL CHECK (state IN ('prior_only','provisional','calibrated')),
  n_clean INTEGER NOT NULL, has_official INTEGER NOT NULL, anchor_eligible INTEGER NOT NULL DEFAULT 0,
  flags_json TEXT,                                     -- e.g. {"omit_inflated":true,"dif":false,"missingness_shift":0.12}
  PRIMARY KEY (problem_id, run_id)
);
```

### A.2 Runtime store (D1; Drizzle schema in `packages/db/src/schema.ts`)

Better Auth's tables (`user`, `session`, `account`, `verification`) are generated into the same Drizzle schema and migrated by drizzle-kit, ordered so that foreign keys resolve [R1-28].

```sql
CREATE TABLE user_profile (
  user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  age_attested_13plus INTEGER NOT NULL CHECK (age_attested_13plus = 1),
  self_level TEXT, goal_contest TEXT, goal_target TEXT, goal_date TEXT,
  preset TEXT NOT NULL DEFAULT 'standard' CHECK (preset IN ('easier','standard','challenge')),
  explain_level TEXT NOT NULL DEFAULT 'full' CHECK (explain_level IN ('full','brief','off')),
  adaptive_enabled INTEGER NOT NULL DEFAULT 1, show_difficulty_pre INTEGER NOT NULL DEFAULT 0,
  shortcuts_enabled INTEGER NOT NULL DEFAULT 1, research_consent INTEGER NOT NULL DEFAULT 0,
  booklet_library_json TEXT,                           -- contests/years the student has copies of
  created_at INTEGER NOT NULL, last_active_at INTEGER NOT NULL
);

CREATE TABLE user_state (                              -- ONE row per user: 1 read per serve, 1 write per submit
  user_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,                         -- 'elo-topics-2'
  theta_json TEXT NOT NULL,                            -- §11.2
  probs_blob BLOB NOT NULL,                            -- sparse 5-byte records (idx u16, flags u8, last_seen_day u16)
  review_blob BLOB NOT NULL,                           -- 6-byte records (idx u16, box u8, due_day u16, reason u8)
  recent_ts_json TEXT NOT NULL,
  state_version INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE attempt (                                 -- append-only; no secondary index; no FK cascade
  user_id TEXT NOT NULL,
  attempt_key TEXT NOT NULL,                           -- client ULID; retry-safe idempotency + time order
  problem_id TEXT NOT NULL, session_id TEXT, seq INTEGER,
  slot TEXT CHECK (slot IN ('core','stretch','review','warmup','custom','exam')),
  template_id TEXT, pred_p REAL, sel_p REAL,           -- from the verified serve token
  source TEXT NOT NULL CHECK (source IN ('on_screen','exam_sheet','worksheet','web_pointer')),
  timing_mode TEXT NOT NULL CHECK (timing_mode IN ('visible_active','wall_clock','exam_total','none')),
  time_ms INTEGER, response TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('correct','wrong','omit','skip','timeout','revealed','too_hard',
          'too_easy','abandoned','unavailable')),
  hints_used INTEGER NOT NULL DEFAULT 0, solution_viewed_before INTEGER NOT NULL DEFAULT 0,
  saw_answer_first INTEGER NOT NULL DEFAULT 0,
  is_first INTEGER NOT NULL, is_clean INTEGER NOT NULL,
  self_error TEXT CHECK (self_error IN ('slip','misread','method','time','guess')),
  arm TEXT, scale_id TEXT NOT NULL, model_version TEXT NOT NULL, release_id TEXT NOT NULL,
  client_ts INTEGER, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, attempt_key)
) WITHOUT ROWID;
-- insert with ON CONFLICT (user_id, attempt_key) DO NOTHING

CREATE TABLE practice_session (
  user_id TEXT NOT NULL, session_id TEXT NOT NULL,     -- ULID
  kind TEXT NOT NULL CHECK (kind IN ('adaptive_on_screen','worksheet','custom','exam','review','warmup')),
  spec_json TEXT NOT NULL, timed INTEGER NOT NULL, time_limit_s INTEGER,
  started_at INTEGER NOT NULL, ended_at INTEGER,
  n_served INTEGER, n_correct INTEGER, score REAL,     -- written once at session end
  PRIMARY KEY (user_id, session_id)
) WITHOUT ROWID;

CREATE TABLE override_event (
  user_id TEXT NOT NULL, event_key TEXT NOT NULL,      -- ULID
  kind TEXT NOT NULL CHECK (kind IN ('too_hard','too_easy','not_topic','remove_review','adaptive_off',
       'adaptive_on','preset_change','level_reset','library_change')),
  problem_id TEXT, tag_id TEXT, template_id TEXT, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_key)
) WITHOUT ROWID;

CREATE TABLE bookmark (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL, note TEXT CHECK (length(note) <= 500), created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
) WITHOUT ROWID;

CREATE TABLE beacon_batch (                            -- anonymous; one row per session; no IP, no identifier
  day INTEGER NOT NULL, batch_id TEXT NOT NULL,
  release_id TEXT NOT NULL, payload_json TEXT NOT NULL,
  PRIMARY KEY (day, batch_id)
) WITHOUT ROWID;

CREATE TABLE content_flag (
  flag_key TEXT PRIMARY KEY,                           -- ULID
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  problem_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('wrong_key','render','diagram','typo','rights','other')),
  note TEXT CHECK (length(note) <= 1000), status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL
);

CREATE TABLE rate_bucket (                             -- auth endpoints only, if the ratelimit binding is unavailable
  bucket_key TEXT PRIMARY KEY, tokens REAL NOT NULL, refilled_at INTEGER NOT NULL
);

CREATE TABLE deletion_queue (                          -- drives chunked purges within the daily allowance
  user_id TEXT PRIMARY KEY, requested_at INTEGER NOT NULL, purged_through TEXT, done_at INTEGER
);

CREATE TABLE data_request_log (                        -- audit; pseudonym hash only
  request_id TEXT PRIMARY KEY, user_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('export','delete')), completed_at INTEGER NOT NULL
);
```

Item parameters, answer keys and Tier O hints and solutions are bundled into the Worker per release, not stored in D1. Relationships: `problem 1—n problem_slot`, `1—1 answer_key`, `1—n problem_content`, `1—n solution`, `n—m tag`, `n—m diagram`, `1—n difficulty_estimate`; `user 1—1 user_profile`, `1—1 user_state`, `1—n attempt`, `1—n practice_session`, `1—n bookmark`.

---

## Appendix B. START values index

All live in `packages/core/src/config/defaults.ts` or `ml/config/defaults.toml`. Each is a starting value to tune with data.

| Area | Values | Section |
|---|---|---|
| Display anchors | AMC 10 #1–5 → 1.25; AMC 12 #21–25 → 4.0; sanity bands | §6.3 |
| Year assumptions | μ₁₀(y) = 0; year term SD 0.2; later random walk 0.1/yr | §6.2 |
| MAA likelihood | 20 GH nodes; φ ~ LogNormal(log 200, 1); omit > 40% or \|b_A − b_B\| > 0.5 → σ ×3; per-source δ prior N(0, 0.5) | §6.4 |
| Offsets | Calibrated requires offset SD < 0.2 logit | §6.5 |
| States | sd_D < 0.35; n_clean ≥ 30; coverage 0.75–0.85 | §6.7 |
| Refit | Monthly; drift alarm 0.1 logit; publish block 5% items > 0.5 D | §6.6, §9.8 |
| Learner | λ_g 0.4; U(n) a = 1.0, b = 0.05; topic weights 0.7/0.3; shrink n/(n+5); hint y 0.7/0.4; re-attempt s 0.5; idle SD +0.02/week | §7.2, §7.3 |
| Clean | ≥ 20 s; exam ≥ 10 min; wall clock cap 30 min; missingness flag 0.3 logit | §7.3 |
| Sessions | Slot mix 50/25/25; preset bands; band widening 0.05 × 3, min 10; softmax top 50, T = 1.0; score weights | §7.5 |
| Review | +3/+7/+21/+60 days; review cap 25% | §7.6 |
| Explanations | T2 n ≥ 8, z ≤ −2 Holm; T3 ≥ 20; T4 ≥ 3 of 10; T6 ≥ 21 days and ≥ 5; wording 5/15; band edges 0.4/0.6/0.8 | §7.7 |
| Cold start | Self-report table; warm-up 8 items; goal nudge 6 weeks | §7.8 |
| Overrides | −0.10 stretch / +0.05 core; review at > 25% too-hard | §7.9 |
| Tagging | κ CI upper < 0.6 → merge; ≥ 20 positives per technique | §7.4 |
| Content | Tier O 100 (floor 40); on-screen default at ≥ 3× session length; *couldn't find it* alert 10% | §4.6, §8.4.7, §15 |
| Platform | Token exp 24 h; WAF 60/10 s; grade 30/min; import 2,000 rows/user/day; purge 20k rows/day; sync jitter 0–6 h; 70% alerts; rows_written ≤ 3 per attempt | §9, §10, §12 |
| Privacy | Inactive 18 months (attempts) / 24 months (accounts); beacon 24 months; takedown < 4 h | §12.3, §4.8 |
| Checks | SSIM < 0.90 warn; formula caps 8 KB / 64 KB | §5.6, §12.1 |
