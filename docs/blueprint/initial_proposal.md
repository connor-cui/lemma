# Competition Math Trainer: Implementation Blueprint, Version 0 (Initial Proposal)

Status: draft for critique round 1. Date: 2026-11-17. Working name: **the Trainer** (repo `amc-problem-trainer`). Final product name is not decided (see §17).

## How to read this document

**Citation shorthand.** `[report §N]` points to a section of `reports/Competition math trainer research.md`, numbered in order of appearance:

| Ref | Report section |
|---|---|
| §1 | "Potion Loops" is LIVE by Po-Shen Loh (incl. difficulty curve, exam/progress observations) |
| §2 | Ten platforms, one gap (competitor matrices) |
| §3 | Problem text belongs to the MAA (datasets, licensing) |
| §4 | Store LaTeX source, pre-render KaTeX, diagrams as evidence |
| §5 | One logit scale anchored to MAA statistics (incl. new-problem prediction) |
| §6 | A 70%-success Elo selector with review and "why" chips (incl. COPPA) |
| §7 | Design for a focused study tool (UI/UX, GetLayers) |
| §8 | Astro on Cloudflare runs free (architecture, costs, security) |

`[notes: file]` points to `research_notes/Competition math trainer research/<file>.md`, optionally with a question number (e.g. `[notes: adaptive_training §5]`).

**Labels.** **FACT** = verified in the research (with a citation). **PROPOSAL** = a design decision made here. **START** = a numeric threshold or weight that is a *starting value to be tuned with data*, not a validated number. Every START value is collected in `packages/core/src/config/defaults.ts` (see §16) so it can be tuned in one place. Nothing in this document is legal advice.

**Resolved identifications (confirmed by the user before this draft).**
- The reference platform the user called "Potion Loops/Potion Notes" is **LIVE by Po-Shen Loh** (live.poshenloh.com/past-contests) [report §1].
- "AMC Trainer" is **amctrainer.com** (andrewboldi/AMC-Trainer) [report §2].
- The popular app with a broken site and a GitHub repo is **Trivial (amctrivial.com)** [report §2].
- "GetLayers" is the free, MIT-licensed **jamiemill/layers-skills** Claude Code skill set, not getlayers.ai. We will use it as a product-design aid (conceptual model, flows, surface audits) during implementation, after checking which skills it actually contains [notes: ui_ux_references §D].

---

## 1. Product vision

### 1.1 The finished site, described from the end state

A student opens the site on a phone in study hall or on a laptop at home. The first screen has no hero video, no mascot and no promo strip. It shows the work: **"Continue: 6 problems left in today's set"**, then **"3 problems due for review"**, then **"Weakest right now: Counting, 4 of 11 at your level in the last 30 days"** with a *Practice 10* button. Below that sits one signature visual, the **difficulty curve**. It is a histogram of every problem in the bank on one calibrated 0–10 scale, with the student's own level drawn as a shaded band across it. The same curve appears in the bank's difficulty filter, as a small locator on each problem page, and on the progress page. A student learns that one picture once and reads it everywhere. That idea comes from LIVE [report §1]. We add honest uncertainty to it.

Every problem the site shows in full has:
- LaTeX source stored verbatim and rendered ahead of time to accessible HTML+MathML, so it looks the same on every browser and a screen reader can speak it;
- every diagram it originally had, either the original asset preserved byte-for-byte or a human-verified equivalent compiled from the same source. No problem with a figure is published until its figure passes, and no diagram is ever AI-redrawn;
- alt text that describes what the figure shows and nothing it implies;
- a difficulty number with a visible confidence state (*estimated*, *provisional* or *calibrated*) and the evidence behind it, for example "from 214 first attempts and 2011 MAA statistics".

Every problem the site cannot show in full, because it has no rights to the text, still works as a training item. The site shows a precise pointer to the official source, an answer field, server-side grading, our own topic tags and difficulty, and full tracking.

Practice comes in three forms that share one engine:
1. **Train** (adaptive). The site picks the next problem from the student's ability, topic mastery, recent misses, time spent, what is due for review and their goal. Each pick carries a short **"why" chip** ("Review: you missed this 7 days ago") that is built from stored counts and only appears when the evidence clears a minimum threshold. Students can push back ("Too hard", "Not this topic") or turn adaptation off.
2. **Build** (custom sessions). The student filters by contest, year, problem number, topic, technique, difficulty range and personal status, sees a live count, and gets a shareable URL. Optional timer, optional real AMC scoring.
3. **Exam** (simulation). A full past contest with the real time limit and official scoring (6 / 1.5 / 0 for AMC 10/12) [report §1].

After any attempt the student gets a hint ladder (small hint, big hint, solution) where our own hints exist, plus a one-tap "What happened?" prompt (slip, misread, didn't know the method, ran out of time, guessed). Misses enter a **review ladder** at +3, +7, +21 and +60 days. The progress page leads with actions, splits accuracy by difficulty band so the mix of problems does not distort it, and shows per-topic levels as ranges with sample sizes. It has no streaks and no badges.

The site works without an account. Under-13 students use it in **local mode**, with nothing personal leaving the device. Students 13 and older can sign in with Google or GitHub to sync. It costs $0 to run at launch and has a known $5/month first upgrade [report §8].

### 1.2 Working backward: what has to be true

| End-state property | Precondition | Where specified |
|---|---|---|
| One trustworthy difficulty scale | Logit core with posterior SD, anchored to MAA statistics, frozen display mapping, confidence states | §6 |
| Problems shown in full with exact math and figures | Rights cleared per record; LaTeX pipeline; diagram assets with checksums; publish gate | §4, §5 |
| A useful product even without MAA permission | Metadata+pointer tier, server grading, original-problem tier | §4, §13 |
| Explainable adaptive picks | Small learner model, slot-based selector, template explanations with evidence gates, overrides | §7 |
| Spoiler safety | Answers and solutions never in static assets; reveal gate; grading on server | §9, §12 |
| $0 operations | Static pages, client-filtered sharded index, D1 only for per-user rows, write-frugal schema | §9, §10, §11 |
| Evidence the training helps | Logging from day one, random-at-difficulty baseline, pre-registered pre/post test | §7.10, §14 |

### 1.3 Explicit non-goals

- Out-archiving LIVE. LIVE has 6,550 MAA-permitted problems, learned ratings and an SEO page for every problem [report §1]. We compete on what happens *between* problems: calibrated difficulty with visible confidence, a review queue, explained recommendations, a reveal gate and accessible diagrams [report, Conclusion].
- Social features: leaderboards, duels, public profiles.
- Gamification: streaks, badges, confetti, XP.
- LLM-generated problems, solutions or diagrams published without human verification.

---

## 2. User journeys

Each journey names the pages (§8) and system behaviors involved. "R1" marks what Release 1 supports (§13). Later phases are labeled.

### 2.1 Beginner: Maya, 12, preparing for her first AMC 8

1. **Landing (`/`)**. She sees a one-line value statement, the difficulty curve and two buttons: *Start practicing* and *Browse problems*. There is no sign-up wall. (R1)
2. **Age screen (first practice).** A neutral question asks for her birth year. She is under 13, so the site sets **local mode**: no account, no cookies with identifiers, and progress stored in IndexedDB on the device [report §6; notes: architecture_and_costs §6]. The copy reads: "Your progress stays on this device. You can download it as a file to move it." (R1)
3. **Level question.** "Have you taken a math contest?" She picks *New to contests*. The site sets a prior ability near AMC 8 #6–8 with wide uncertainty (§7.7). She skips the optional 6-problem warm-up. (R1)
4. **Train (`/train`), Easier preset.** A 10-problem set opens. Her first problems are AMC 8 #3–10 problems in pointer mode (§4): each card names the problem ("2019 AMC 8, Problem #7, credited to the MAA AMC") and gives a link to the official source. Where original problems exist (Tier O, §4), they show in full on the page. She types or taps A–E. The server grades the answer. The browser model updates. (R1)
5. **After a miss.** She sees "Not quite. The answer is (C)." For an original problem she gets the hint ladder; for a pointer problem, a link to the official solution source. A one-tap "What happened?" row is offered and can be dismissed. The problem joins her review ladder at +3 days. (R1)
6. **A week later.** Her home screen shows "2 problems due for review" and "Getting started: Geometry (3 tried)". It shows no topic level yet, because she has fewer than 5 attempts (§7.6). (R1)
7. **Moving devices.** She uses *Settings → Download my progress* to get a JSON file and imports it at home. (R1) Parent-consented accounts are a later decision (§17).

Design point: an under-13 user must get real value (adaptive picks, review, tags, difficulty) **without** an account. That is why the learner model and selector run in the browser as well as on the server (§9.8).

### 2.2 Intermediate: Daniel, 15, AMC 10 around 90, aiming for AIME

1. **Sign in.** He confirms he is 13 or older and signs in with Google. The site stores the OAuth subject and email only, and discards name and avatar (§12). (R1)
2. **Goal and level.** He chooses Goal: *AIME qualification on AMC 10*, date: next November. Self-report: *AMC 10 ~90*. The prior puts 50% success around AMC 10 #14–15 [report §6]. He takes the 8-problem placement across at least 4 topics; it picks each item near P = 0.5 for the most information (§7.7). (R1)
3. **Daily Train session (Standard preset, 12 problems).** The mix is about 6 core problems (P 0.65–0.85), 3 stretch (P 0.40–0.60, each labeled *Stretch*) and 3 review, interleaved so no more than 2 in a row share a topic (§7.4). Example why-chips:
   - "Review · You missed this 7 days ago."
   - "Stretch · Harder than your usual level. Students at your level solve problems like this about half the time." This one is shown only when the problem has 20 or more site attempts; otherwise it reads "a harder problem from late in the AMC 10."
   - "Goal · AMC 10 #16–20 is the range that typically separates qualifiers." (R1)
4. **Override.** A geometry stretch problem feels hopeless after 10 minutes. He taps *Too hard*. The site records an override, applies no ability penalty, and lowers the remaining stretch targets in this session by 0.10 (§7.8). (R1)
5. **Custom drill (`/sessions/new`).** He sets Topic = Counting, Problem # = 16–25, Contest = AMC 10 and AMC 12, Years = 2012–2024, Status = unseen, and sees "47 problems" update live. He saves a 15-problem timed set and copies the URL to a friend. (R1)
6. **Exam simulation.** He opens 2023 AMC 10B on the official source in one window and our **answer-sheet mode** in another: 75:00 timer, A–E bubbles, official scoring at the end. If MAA permission is granted, the problems render inline instead (Tier M). (R1, Tier M later)
7. **Weekly progress (`/progress`).** He sees "Level 3.2 (likely 2.9–3.5)", topic rows with levels shown as ranges and attempt counts, accuracy by difficulty band, and a year-by-problem coverage heatmap. A *Practice 10* button sits on each weak topic. (R1)

### 2.3 Advanced: Priya, 16, AIME 8, working toward USAJMO

1. **Signed in, Challenge preset (target 0.55)**, goal *AIME 10+ / USAJMO qualification*. The contest window is AIME #6–15 and AMC 12 #21–25. (R1)
2. **AIME input.** A three-digit field accepts 000–999 with or without leading zeros. The server stores an integer and uses no guessing floor in the model (§7.2). (R1)
3. **Timed AIME (3:00:00)** in answer-sheet mode with AIME scoring (1 point per problem). (R1)
4. **Technique review.** Her progress page shows "Three of your last four misses involved complementary counting." That line appears only because the tag has been human-confirmed and she has at least 3 misses in the window (§7.6). (R1)
5. **Olympiad phase (Phase 7, not R1).** USAJMO and USAMO problems arrive as proof records: statement, optional final answer, and our own or permitted solutions. There is no auto-grading. She writes a solution in a scratch area, then rates herself against a rubric ("complete / minor gap / major gap / no progress"). Difficulty for proof problems uses expert pairwise comparisons and, only with permission, MOHS as a noisy attributed reference label [report §2; notes: difficulty_calibration §3].

---

## 3. Competitor comparison summary

The full matrices are in [report §2]. Three findings drive this design:
1. **LIVE** has the right measurement idea, but its training workflow is thin. It uses learned Elo-like ratings shown through one reused histogram. It has no search, no custom mixed sets, no adaptive queue and no spaced review. It shows the answer and solution before an attempt, its ratings carry no uncertainty, its diagram alt text is empty, and its answer key ships to the client [report §1; notes: potion_platform §8].
2. **amctrainer.com and Trivial** have flexible drilling, but their difficulty comes from a fixed table keyed on problem number and never learns. Both depend on scraped AoPS content, and Trivial broke when AoPS added Cloudflare protection [report §2; notes: competitors_and_ratings §A–B].
3. **No competitor** combines learned, uncertainty-aware difficulty with explainable adaptive training [report §2].

### 3.1 Adopt / improve / reject

| Source | Adopt | Improve | Reject |
|---|---|---|---|
| LIVE | One scale reused across browse, filter, problem and user views; plain-English meaning ("about half the time"); hint ladder; real AMC scoring; "Problem N in other years"; year×problem heatmap; public sample-student page | Add confidence state and evidence count to every rating; add a y-axis and count labels to the curve; put a reveal gate on solutions; grade on the server; write real alt text | Spoilers by default; promo chrome and chat bubble over content; sessionStorage-only progress that disappears on tab close |
| amctrainer.com | Exam × subject × difficulty × year filters; review-missed mode; bookmarks; optional cloud sync; no sign-in needed to drill | Learned difficulty instead of a positional table; full attempt history (theirs is capped at 500) | `ORDER BY RANDOM()` on D1 (about 4.6k row reads per problem) [report §2]; scraped AoPS text and solutions; confetti and emoji-heavy copy |
| Trivial | URL-encoded shareable sets; print view | Shareable sets carry the filter spec, not only IDs | Browser-time calls to a third-party wiki |
| SAT Question Bank | Live result count; filter count badges plus removable chips; plain-language tooltips; answer behind an explicit toggle; redundant difficulty glyph; Back/Next preview stepping | One page instead of a wizard; filters apply live; state lives in the URL; rows show our synopsis, not an opaque ID; a card list on phones | Pre-search wizard; Save-to-apply filters; promo carousel above results [report §7] |
| Alcumus | Logistic student-vs-problem model; topic rating that reads as a probability; topic-vs-review choice; seen problems down-weighted | Publish the selection rules and give each pick a reason | Opaque selection; account gate for all practice |
| MathDash | Goal-linked framing of ability | Show contest-outcome odds only once our own outcome data are calibrated | Unpublished qualification percentages |
| MOHS | Anchor levels to named reference problems; hide difficulty until after an attempt (optional setting) | Treat MOHS as one noisy rater in a joint model | Presenting one rater's opinion as ground truth [notes: competitors_and_ratings §D] |
| amctrainer.org | — | — | Forced sign-in; invented outcome statistics ("92% Score Improvement") |

---

## 4. Problem-source strategy and rights model

### 4.1 Facts that constrain the design

- **FACT.** The MAA holds copyright in AMC/AIME problems. Its 2023 booklet allows educational sharing with credit ("2017 AMC 8, Problem #21"), but reproduction "for revenue-generating purposes requires written permission" (contact amcinfo@maa.org). The 2015 AMC 10B booklet said "Electronic copies of any type are strictly prohibited" [report §3; notes: datasets_and_licensing §Q3].
- **FACT.** AoPS's January 2025 DMCA notice got the MATH dataset disabled on Hugging Face. It called Alcumus solutions "entirely proprietary" and asked for derivative datasets to be removed. The AoPS wiki has no open licence, its ToS bars commercial reproduction, and it now blocks automated access with Cloudflare [report §3; notes: datasets_and_licensing §Q4].
- **FACT.** Dataset licence tags are the uploader's claim. The same 933-row AIME set is CC0 under one uploader and MIT under another [report §3].
- **FACT.** Courts found copying test questions was not fair use in *ETS v. Katzman* and *Chicago Bd. of Ed. v. Substance*. AMC items are released after the contest, which weakens that analogy but does not remove the risk [report §3].
- **FACT.** LIVE, Dr. Xue's Math School and AoPS all state they have MAA permission [notes: datasets_and_licensing §Q6].

### 4.2 Content tiers (PROPOSAL)

Every problem record carries a `tier`. The build refuses to publish any field whose tier and rights grant do not allow it.

| Tier | Name | What we store | What users see | Rights basis | R1? |
|---|---|---|---|---|---|
| **P** | Pointer | Exam, year, variant, number, answer key, our topic/technique tags, our ≤90-character synopsis in our own words, our difficulty estimate, diagram flag, official-source URL, an AoPS wiki URL as a secondary pointer | Problem ID, MAA credit line, synopsis, tags, difficulty, *Open problem* link, answer entry, grading, tracking | Facts and our own expression [notes: datasets_and_licensing §Q5 inferences] | **Yes**: all AMC 8/10/12 and AIME |
| **M** | MAA-licensed | Full statement, choices and diagrams from MAA-supplied or official files, plus **our own** solutions and hints | Full problem page | Written MAA permission, recorded as a `rights_grant` row with scope | Only if permission arrives (§4.4) |
| **O** | Original | Problems, solutions, hints and diagrams written by us or volunteers | Full problem page | Our copyright, released as **CC BY-SA 4.0** (PROPOSAL; licence choice is §17-D5) | **Yes**: a starter set |
| **X** | Never | — | — | — | MATH and its mirrors, `hudsongouge/AoPS-Scrape`, AoPS wiki or forum text and solutions, NuminaMath `amc_aime` text, `synthetic_amc` rows [report §3] |

Data-only inputs (never shown as content):
- **Answer keys.** Seeded from `edev2000/amc12-full` (AMC 12) and `gneubig/aime-1983-2024` (AIME), *answer column only*. Each key is verified against an official MAA answer key before use. Disagreements block the problem (check C11, §5.6). Answers are facts [report §3].
- **Difficulty statistics.** MAA percent-correct tables (about 1999–2012, via the Wayback Machine) [report §5]. We store the numbers locally and use them as calibration data. We do not redistribute the PDFs.
- **Easy2Hard-Bench E2H-AMC** percent-correct labels. Usable **only after a licence check** (it was "Not audited" in [report §3]). We would use only problem IDs and percent-correct values, never its text.

**What we will not do.** We will not bulk-import any scraped dataset's problem text, and we will not run scrapers against AoPS or bypass bot protection [notes: latex_and_diagrams §Q1 method note].

### 4.3 Rights fields and takedown procedure

- Each `problem` has one `tier`. Each published *layer* (`statement`, `choices`, `diagram`, `solution`, `hint`, `metadata`) has a `problem_rights` row that points to a `rights_grant` (DDL in §11.1).
- **Build invariant:** the static build fails if any published layer lacks a non-revoked grant whose `scope` covers that layer.
- **Kill switch:** setting `rights_grant.revoked_at` and running `pnpm content:release` rebuilds and redeploys with the affected layers removed, which drops those problems back to Tier P. Target time: **under 4 hours** from notice to removal (START). Runbook: `docs/runbooks/takedown.md`.
- Every page carries an attribution line generated from the grant. Format: "Problem: 2019 AMC 10A #15 © Mathematical Association of America. Used with permission." (Tier M) or "Original problem © the Trainer contributors, CC BY-SA 4.0" (Tier O).

### 4.4 The MAA permission decision (user decision; see §17-D1)

**Recommendation:** send a permission request to amcinfo@maa.org in Phase 0, before writing import code for Tier M. The pitch follows the LIVE and Xue precedent [report §3]:
- free, ad-free and non-commercial (if that is the user's intent, §17-D2);
- attribution in MAA's own format on every page;
- solutions written by us, not taken from AoPS;
- removal of any content on request within 4 hours;
- an ask for source files (PDF or vector figures) so diagrams can be preserved losslessly;
- an ask whether we may use archived item statistics for calibration.

The draft request will be stored at `docs/rights/maa_request_draft.md` for the user to edit and send. **We never send it on the user's behalf.**

**Fallback if MAA declines, does not answer, or attaches terms we cannot accept.** The product still works:
- every AMC/AIME problem stays trainable in Tier P (pointer, answer entry, server grading, tags, difficulty, adaptive selection, review, progress, exam answer-sheet mode);
- Tier O grows over time to give full-page experiences where the pointer flow is weakest (early AMC 8 work, technique drills);
- calibration still uses MAA statistics as numbers, subject to the answer in §17-D1b.

The cost is honest: each pointer problem needs a second window, so on a phone the student switches tabs. §8.4.3 designs for that.

**Option we do not recommend: fair-use republication without permission.** This means publishing MAA text without AoPS solutions on a strictly non-commercial site [notes: datasets_and_licensing §Q7, option 3]. It remains the user's call (§17-D1). Substance-style "entire work" copying is the weak factor in that defence [report §3].

### 4.5 Original-problem program (Tier O)

- **Authoring format:** one YAML file per problem (`content/original/o-0001.yaml`) with statement LaTeX, choices or integer answer, an intended contest-style band (e.g. "AMC 10 #11–15"), topic and technique tags, two hints, a solution, and diagram sources in Asymptote or TikZ.
- **Verification:** a second person solves the problem blind and must reach the same answer. Any disagreement blocks publication. Any LLM-drafted problem is marked `drafted_by: llm`, must be fully re-solved by a human, and its diagrams must be human-authored source code. NuminaMath dropped LLM-made AMC variants because they hurt quality [report §3].
- **R1 target:** a starter set across the 18 topics (§7.3), concentrated on techniques where pointer problems are weakest. The count is a target to set once authoring throughput is known (§17-D6), not a promise.

---

## 5. LaTeX and diagram pipeline

This pipeline applies to every record whose statement is published (Tier M and Tier O). Tier P records pass only the metadata checks (C09–C12).

### 5.1 Stages

```
SOURCE ──► EXTRACT ──► NORMALIZE ──► STORE ──► RENDER ──► VERIFY ──► REVIEW ──► PUBLISH
(immutable) (segments,   (processed   (content   (KaTeX     (checks    (3-pane    (build gate)
            anchors)     field only)  repo +     HTML+      C01–C16)   human UI)
                                      assets)    MathML)
```

| Stage | Input → output | Tools (pinned versions) | Rule |
|---|---|---|---|
| **Source** | MAA-supplied file or official PDF (Tier M); author YAML (Tier O) → `source_record` with `sha256`, `retrieved_from`, `retrieved_at`, `rights_id` | — | Source records are never edited. Corrections become new content versions. |
| **Extract** | PDF: text, math entered by hand or OCR'd with review, embedded images **extracted at native resolution** with page and bounding box. YAML: parse. → text segments, math spans, explicit `{{diagram:n}}` anchors, choices split on `\textbf{(X)}` markers | `pdfimages` / `mutool extract` for embedded objects; hand entry for math | Never screenshot figures. Never place a figure by its position in the text, only by its anchor [report §4]. |
| **Normalize** | Writes only to `processed_src`, with a logged transform list | `tools/import/normalize.ts` | Safe transforms, applied automatically and logged: delimiter unification (`\(…\)`→`$…$`, `$$…$$`→`\[…\]`), CRLF→LF, trimming whitespace inside delimiters, verified entity unescaping, NFC for text outside math, macro mapping from a versioned table (`\overarc{AB}`→`\overset{\frown}{AB}`). **Never automatic:** brace removal (`x^{10}`→`x^10` changes the meaning), term reordering, `\text{}` rewrites, `\pmod`↔`\bmod`, any AI cleanup [notes: latex_and_diagrams §Q6]. |
| **Store** | Content repo YAML plus assets addressed by `sha256`: originals in private R2 bucket `trainer-assets-src`, approved derived files in public bucket `trainer-assets` | — | Originals are immutable. Derived assets record their toolchain versions. |
| **Render** | `processed_src` → `statement_html` (and choice and solution HTML) | **KaTeX 0.19.1** `renderToString` with `output:"htmlAndMathml"`, `trust:false`, a `strict` callback (error on `htmlExtension`; `symbolNotInFont` escalates to fail), `maxExpand:500`, `maxSize:10`, `globalGroup:false`, and a fresh frozen copy of `macros.v1.json` for each call; then **DOMPurify 3.4.x** on the latest jsdom with a KaTeX-tuned allow-list | Markup is never changed after sanitizing. Answer and `\boxed{}` content never render into the statement [notes: latex_and_diagrams §Q5, §Q8]. |
| **Diagram build** | `[asy]` or TikZ source → SVG | **Asymptote 3.16** (`-safe`, no `-globalwrite`), a pinned TeX Live year, **dvisvgm ≥3.2.1**, inside a container with no network, a read-only filesystem except `/tmp`, 2 CPU, 512 MB and a 20 s timeout | If compilation fails, the original raster stays as the display asset. Tracing is never the fallback. |
| **Verify** | Check suite §5.6 → `check_result` rows | `pnpm check:content` | Any **fail** blocks publication. A **warn** needs a reviewer to acknowledge it. |
| **Review** | Three-pane UI §5.5 → `review_decision` | `tools/review-ui` (local only) | Only `human_approved` records publish. |
| **Publish** | Build gate §5.7 | `pnpm content:release` | The full suite re-runs on any KaTeX, DOMPurify or toolchain upgrade (snapshot regression C15). |

### 5.2 Diagram policy (hard rules)

1. **A problem with a diagram cannot be published until every diagram role** (`statement`, `choice_A`–`choice_E`, `solution_n`) has a display asset with `validation_status = human_approved`.
2. **Allowed display assets, in order of preference:**
   - (a) the original asset, preserved byte-for-byte: SVG or PDF vector extracted losslessly, or a raster at native resolution;
   - (b) a derived SVG **compiled from the same source code** that produced the original;
   - (c) a **human-authored equivalent** in Asymptote or TikZ, drawn by a person from the original. It must pass C07 (label set), C08 (visual overlay review) and side-by-side human sign-off, and it is marked `method = human_redrawn`.
3. **Never:**
   - AI-generated or AI-redrawn figures;
   - raster-to-vector tracing for display;
   - "correcting" a figure to scale. Contest figures can be deliberately not to scale, so a redraw that fixes them changes the problem [report §4].
4. Every diagram's `not_to_scale` flag must be reviewed. When it is set, the caption reads "Figure not drawn to scale" and the alt text says so first.
5. **Alt text** follows NCAM guidance: brief and linear, naming labeled points, marked segments and angles, and given measures, and describing only what the figure shows [notes: latex_and_diagrams §Q3]. A short `alt` goes on the `<img>`, and a bulleted `long_description` is linked with `aria-describedby`. A reviewer checks the flag `alt_gives_away_answer = false`. Alt text is human-written. An LLM draft may serve as a starting point, but the record keeps `alt_author` and `alt_reviewed_by`.
6. **Serving:** through `<img>` only, from the `assets.` subdomain, with `Content-Type: image/svg+xml`, `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`. SVGs are also sanitized with DOMPurify `USE_PROFILES:{svg:true}` at import, which removes `foreignObject`, scripts, event attributes and external hrefs [report §4].

**AoPS-hosted Asymptote.** The SHA-1 provenance trick works: an AoPS image filename is the SHA-1 of its exact source, verified on inline math [report §4]. But AoPS-hosted `[asy]` code is contributor content licensed only to AoPS. We will use that route **only** if an AoPS or MAA permission explicitly covers it (§17-D1c). Check C05 exists for that case.

### 5.3 Answer formats (structured, never scraped from rendered text)

| Format | Fields | Validation |
|---|---|---|
| `mc5` | `choices[5] = {label:'A'..'E', src, html, diagram_role?}`, `answer: 'A'..'E'`, `accepted_alt[]` for rare double-keyed items ("D or E") [notes: datasets_and_licensing §Q1-H] | Exactly 5 choices, labeled A–E in order, each parseable, with the answer letter among them |
| `int_0_999` | `answer_int` | An integer with 0 ≤ n ≤ 999. Input accepts "7", "007" and "07". Confirm MAA's official format rule before launch [notes: latex_and_diagrams §Q8 gaps] |
| `proof` (Phase 7) | `final_answer_src?`, `rubric[]` | No auto-grading |

### 5.4 Storage of rendered output

`problem_content.statement_html` holds the sanitized HTML. The static build inlines it into `/p/{id}` pages, along with the choice HTML. The answer key and solution HTML **never** enter static assets (§9.5).

### 5.5 Import-review UI (`tools/review-ui`, local only, never deployed)

At 1440 px and wider the UI uses three columns. Narrower screens switch to tabs.
1. **Original.** The verbatim `source_record` payload and the original assets at native size, with the PDF page crop.
2. **Processed.** `processed_src`, with an inline diff against the original. Each logged transform is highlighted and can be reverted.
3. **Rendered.** The exact HTML users will see, at desktop width and at a simulated 375 px, in light and dark themes.

A **diagram strip** sits below the three columns. For each diagram it shows: original | derived | 50% overlay | difference heatmap | the OCR label set beside the SVG `<text>` labels | an alt-text editor | the `not_to_scale` toggle.

A **check panel** lists C01–C16 as pass, warn or fail. Each warning needs an acknowledgment and a note.

**Actions:** *Approve*, *Reject (reason)*, *Edit processed*, *Use original raster*, *Send back to author*. Keyboard: J/K to move between records, A to approve, R to reject.

Every decision appends a JSONL line `{record, version, reviewer, decision, checks_hash, ts}` to `content/reviews/YYYY-MM.jsonl`. A **second reviewer** is required for any Tier M record and any diagram with `method = human_redrawn` (START).

### 5.6 Automated check suite

| ID | Check | Result |
|---|---|---|
| C01 | Every math span parses under KaTeX with `throwOnError:true`; unknown macros are listed | fail |
| C02 | `symbolNotInFont` and other strict warnings | fail (warn if on a reviewed allow-list) |
| C03 | Delimiter balance: count of unescaped `$`, paired `\[`/`\]` and `\begin`/`\end`; `$` in prose that looks like currency | fail / warn |
| C04 | Every `{{diagram:n}}` anchor resolves to a `problem_diagram` row, and every attached diagram is referenced (no orphans) | fail |
| C05 | **Diagram implied but missing:** text matches `/\b(shown|figure|diagram|pictured|below|above)\b/i` and the problem has 0 diagrams. This targets the most common failure; edev2000 has 70 such rows [report §3] | fail (a reviewer can override only with a note) |
| C06 | Asset integrity: file exists, `sha256` matches, MIME sniff matches the extension, dimensions match the record | fail |
| C07 | Derived or redrawn label set: the OCR'd label multiset of the original equals the SVG `<text>` multiset | fail on any missing or extra label |
| C08 | Visual diff of derived vs original (SSIM and perceptual hash) at the original's pixel size | warn above threshold. START: SSIM < 0.90 → warn, tuned on a pilot set because no validated threshold exists [notes: latex_and_diagrams §Q4 gaps] |
| C09 | Answer format is valid (§5.3) | fail |
| C10 | Answer not leaked: the answer or the correct choice's content does not appear in the statement HTML, MathML, alt text or synopsis | fail |
| C11 | Answer-key agreement: the seed key equals the official key | fail |
| C12 | Rights: every published layer has a covering grant, and the attribution string renders | fail |
| C13 | Unsafe markup: DOMPurify output differs from input; regex scan for `javascript:`, `<script`, `on\w+=`, `foreignObject`, `\href`, `\includegraphics`, `\html` | fail |
| C14 | Accessibility: alt text present; `long_description` present when the figure has more than 3 labels; `not_to_scale` reviewed | fail |
| C15 | Renderer snapshot regression: HTML hash per record vs the last release; on upgrade, every changed record is listed for review | warn |
| C16 | Round-trip guard: canonicalized MathML of the original (with compatibility macros) matches the processed version apart from whitespace and `mstyle` | fail |

### 5.7 Publish gate (build invariant)

A problem's statement is published only if all of these hold:
- `tier ∈ {M, O}`;
- the latest `problem_content.status = 'approved'`;
- all checks pass, or their warnings are acknowledged;
- every diagram role is approved;
- the rights grants cover each layer.

Otherwise an MAA problem publishes as Tier P, and an original does not publish at all. `pnpm build` prints a table of blocked records with reasons, and exits non-zero if a record marked `published: true` fails the gate.

---

## 6. Difficulty system

### 6.1 Scale definition

- **Internal parameter:** item difficulty `b` in logits, with a posterior SD, on **scale v1**. Student ability `θ` lives on the same scale. Difficulty and ability are separate parameter sets, estimated separately (§6.4) [notes: difficulty_calibration §Q8].
- **Response model (site data):** `P(correct) = c + (1 − c)·σ(θ − b)`, with `c = 0.2` for 5-choice items and `c = 0` for AIME and proof items. Easy2Hard-Bench found that 1PL and 1PL with guessing beat 2PL through 4PL on MAA data [report §5]. Discrimination stays at 1, to be revisited only once an item has several hundred responses.
- **Meaning shown to users:** "A problem at your level is one you'd solve about half the time **if it were free-response**." This matches the AoPS convention of rating multiple-choice problems "as though they are free-response" [notes: competitors_and_ratings §E]. Guessing raises the observed rate at equal level to about 60%, and the tooltip says so.
- **Display scale D (0–10):** a monotone piecewise-linear map `D = g_v1(b)` through **three frozen knots**, aligned with the AoPS 0–10 convention [report §5; notes: difficulty_calibration §Q7]:

| Knot | Anchor group (posterior median of the group's `b`) | Display value |
|---|---|---|
| K1 | AMC 8 #1–5 | 0.75 |
| K2 | AIME #1–3 | 2.0 |
| K3 | AIME #14–15 | 6.0 |

  Outside the knots, the map extends linearly with the slope of the adjacent segment and is clamped to [0, 10].
- **Sanity bands before freezing v1.** These are checks, not constraints. The medians should fall in AMC 10 #21–25: 2.5–4.0; AMC 12 #21–25: 3.0–5.0; AIME #7–10: 3.5–4.5 (from the AoPS table [notes: competitors_and_ratings §E]). Any miss is investigated before v1 is frozen.
- **Granularity:** 0.25 when calibrated, 0.5 when provisional, a rounded "≈" value when prior-only.
- **Versioning:**
  - knots and the reference population are frozen in `scale_version('v1')`;
  - scale v2 may *add* olympiad knots above 6 (for example MOHS buckets mapped to 7–9 [notes: difficulty_calibration §Q3]);
  - v2 must not move any calibrated value ≤ 6 by more than 0.25. A larger shift makes it a breaking version, and both values are shown during the transition.

**Why 0–10 rather than LIVE-style Elo (200–3,800).** The report treats LIVE's units as the steelman alternative: they are familiar to chess and Codeforces users and have more resolution. It also notes that "the badge matters more than the units" [report §5]. We choose 0–10 for three reasons. AoPS-trained students and coaches already think in it. The olympiad references (Omni-MATH, Epoch, HARP) use it. And two decimals (D = 4.25) give enough resolution. Because the core is a logit, switching the display later is a mapping change, not a re-fit (§17-D7).

### 6.2 Reference population

**Definition (PROPOSAL):**
- The logit origin is the mean ability of **US contest-day takers of the AMC 10**, pooled over the years with MAA item statistics.
- The unit is the logistic logit.
- Other populations get estimated offsets: μ_AMC8, μ_AMC12 and μ_AIME (AIME qualifiers).
- Site users are *not* the reference population. They are self-selected and they are learning, so their item difficulties are mapped back through anchors [notes: difficulty_calibration §Q8].

The definition is published at `/about/difficulty`.

### 6.3 Calibrating heterogeneous sources (offline joint model)

One Bayesian model, fit in Python with NumPyro (NUTS, with ADVI as a faster fallback). Each source is treated as a rater with its own link [report §5; notes: difficulty_calibration §Q3]:

| Source | Likelihood | Notes |
|---|---|---|
| Clean site first attempts | Bernoulli 1PL with floor c; persons modeled as weekly random walks | "Clean" means first attempt, no hint or solution viewed before answering, active time ≥ 20 s (START). Placement items count. |
| MAA percent correct, per contest-year | `logit((p−c)/(1−c)) ~ Normal(μ_pop(c,y) − b, σ_maa)`; **omits treated as missing** | Shared AMC 10/12 items identify μ_12 − μ_10 directly. About 5 clean anchors suffice [report §5] |
| AoPS position ratings | Ordinal (cumulative logit) with source cutpoints, only at **contest-position-group** level | Contest-level prior with wide σ. The page itself warns its ratings can be off by up to 2 levels |
| Hierarchical prior | `b_i ~ Normal(β_contest + f_contest(position) + γ_year + δ_topic, τ)` | New and unseen items borrow strength from it |
| Author estimate (Tier O) | Ordinal, with author-specific cutpoints | Originals only |
| MOHS, Omni-MATH (Phase 7) | Ordinal with wide σ; Omni-MATH's GPT-4o-assigned labels down-weighted | Olympiad only. MOHS only with permission |

**Linking AIME.** AIME shares no items with AMC 12 [report §5]. Three signals link it:
1. common-person linking from site users who attempt both late AMC 12 problems and AIME;
2. a truncated-population prior, since AIME qualifiers are the top slice of AMC takers;
3. the weak AoPS ordinal anchor.

Until signal (1) has data, AIME values are **provisional at best**, even where MAA AIME statistics exist.

**Shared AMC 10/12 problems** become one canonical `problem` with two `problem_slot` rows, as LIVE's `canonical` field does [report §5]. The mapping is curated by hand from official booklets in the review UI. Whether local-only text similarity may *suggest* pairs is open decision §17-D1d.

### 6.4 Online updates (between refits)

- **Users:** an Elo-style update on every attempt (§7.2).
- **Items: no online item updates in R1.** Item parameters change only at the weekly refit. This avoids the variance inflation that "Keeping Elo alive" documents when both sides update under adaptive selection [report §5], and it saves a D1 write per attempt.
- **Fallback:** if weekly proves too slow once traffic grows, add a nightly batch Elo pass over the day's clean first attempts with `K_item(n) = 0.3/(1 + 0.05n)` (START).
- **Weekly refit** (run locally by the maintainer, §9.7):
  - anchor items get tight priors at their official-statistics values;
  - an alert fires if the anchor mean drifts by more than 0.1 logit [report §5];
  - only changed rows are exported;
  - the static pages are rebuilt so displayed difficulties update.

### 6.5 Confidence states (deterministic function in `packages/core/src/difficulty/state.ts`)

| State | Rule (START thresholds) | Badge text | Display |
|---|---|---|---|
| `prior_only` | `n_clean = 0` and no official statistic; the value comes from the hierarchical prior or the new-problem model | "Estimated" | "≈ 3.5", dotted outline |
| `provisional` | Has empirical data but is not calibrated, or has `sd_D > 0.75` | "Provisional · 23 attempts" | Value rounded to 0.5 |
| `calibrated` | `sd_D < 0.35` **and** (`n_clean ≥ 100` **or** an official statistic in the fit) | "Calibrated · 214 attempts + 2011 MAA data" | Value to 0.25 |

`sd_D` is the posterior SD in display units. The thresholds come from [report §5].

### 6.6 New-problem difficulty prediction

- **Model:** LightGBM regression on logit targets, with an ordinal CORAL variant as a comparison.
- **Features** [report §5; notes: difficulty_calibration §Q4–Q5]:
  - contest, position, year, answer format;
  - primary topic and technique;
  - statement and solution length;
  - LaTeX structure counts: `$` segments, `\frac`/`\sqrt` nesting depth, distinct variables, presence of `\binom`/`\sum`/`\pmod`;
  - diagram flag and type;
  - a local sentence-embedding vector (any sentence-transformers model);
  - for originals, the author's intended band.
- **Output** is always `prior_only`. Live attempts take over once they arrive.
- **Expectation:** text-only prediction transfers poorly between datasets (29–37% exact match cross-dataset) [report §5], so metadata should dominate. LLM-simulated students are not used in R1: they are validated only on NAEP items far easier than AIME.

### 6.7 Evaluation protocol

1. **De-duplicate** with normalized-text hashes plus MinHash or embedding cosine above 0.95, with manual review. Shared AMC 10/12 items and reprints form one cluster.
2. **Splits:** GroupKFold on contest-year; leave-one-family-out (train on AMC, test on AIME); temporal (train ≤ 2021, test ≥ 2022).
3. **Targets:** held-out empirical logits only.
4. **Metrics:**
   - Spearman and Kendall τ, overall and within contest;
   - **pairwise ordering accuracy across contests**, the real test of a global scale;
   - MAE in logits and in D units;
   - within-one-step accuracy (0.5 D);
   - coverage of 80% and 95% intervals.
5. **Headline:** the gain over the **position + contest baseline**. That baseline's within-contest Spearman is guessed at 0.8–0.9 but has not been measured, so measure it first [report §5].
6. **Live system:** log loss and a calibration plot for the predicted P(correct) on each next clean attempt, reported weekly in `ml/reports/`.

**Gate to freeze scale v1:**
- the joint model beats the baseline on held-out log loss and on cross-contest pairwise accuracy, reported with CIs (no fixed margin until the baseline is measured);
- 80% interval coverage is between 0.75 and 0.85;
- the sanity bands in §6.1 hold.

### 6.8 Rating UX: the difficulty curve as signature element

**Component `DifficultyCurve`.** An SVG rendered at build time for static contexts and hydrated only where it filters.

- **Axes.** The x-axis is D from 0 to 10 in 0.5 bins (20 bars). The y-axis is labeled "problems", and bars show count labels on hover and focus. LIVE's curve has neither [report §1].
- **Bar fill.** Bars use the sequential difficulty ramp (§8.6) with an outline in `--rule` (3.11:1). The outline satisfies the 3:1 non-text contrast rule even where the fill is light.
- **Contest view: small multiples.** Each contest (AMC 8 / 10 / 12 / AIME) gets one thin row on a shared x-axis. We do not use LIVE's stacked colors, because stacked segments are hard to compare and depend on categorical color. Toggle chips use `aria-pressed`.
- **Overlays:**
  - the user's level, as a shaded P10–P90 band labeled "You (likely 2.9–3.5)";
  - the current problem, as a 2 px vertical marker with its value;
  - the selected filter range, as a bracket.
- **Accessibility.** Each bar is a `<button>` where the chart is interactive, or an `<a>` on `/problems/difficulty`. Each has a name such as "519 problems rated 3.0 to 3.5, 41 calibrated". A visually hidden `<table>` alternative is linked beneath the chart.
- **Where it appears:**
  - the landing page (static);
  - the `/problems` range facet, as an interactive mini version (120 × 40 px) above the two-thumb slider and its two number inputs;
  - the problem page, as a sparkline with a marker. In Train sessions it appears *after the attempt* by default;
  - `/progress`, with the user's band.
- **Problem-page tooltip copy:** "Difficulty 4.25 · Calibrated from 214 first attempts and 2011 MAA statistics. Students at level 4.25 solve it about half the time (free-response terms)."
- **Hide-before-attempt setting.** By default, Train and exam sessions hide difficulty until the problem is answered. Bank and Build show it, because there it drives filtering. This follows MOHS's advice to look at a rating only after attempting [notes: competitors_and_ratings §D].

---

## 7. Adaptive training

### 7.1 Design stance

What we build:
- a small logistic learner model;
- a slot-based selector with soft randomness;
- template explanations;
- user overrides.

All of it is deterministic given a seed and lives in one TypeScript package, `packages/core`. That package runs in the Worker for signed-in users and in the browser for local mode.

What we do not build: DKT, BKT or FSRS as the core engine. Logistic models with count features dominate below about 1M interactions [report §6].

### 7.2 Learner model

```
z = θ_g + θ_t(i) − b_i
P = c_i + (1 − c_i)·σ(z)            c_i = 0.2 (mc5), 0 (int, proof)
θ_t(i) = Σ_k w_k θ_{topic_k}        w = 1.0 if single topic; 0.7/0.3 primary/secondary (START)
```

**Update rule.** After a scored outcome y ∈ [0,1], with `e = y − P`:
- `θ_topic_k += w_k · s · U_t(n_tk) · e`
- `θ_g += s · λ_g · U_g(n_g) · e`, with `λ_g = 0.4` (START; the report gives a range of 0.3–0.5 [report §6])
- `U(n) = a/(1 + b·n)`, with `a = 1.0` and `b = 0.05`, kept as separate counters (START [report §5])
- `s` is the attempt weight: **0.5 for a re-attempt** of a previously seen problem [report §6], otherwise 1.0.

**Topic shrinkage.** Before display, a topic offset is multiplied by `n/(n + 5)` (START). A new topic therefore starts at the global ability.

**Uncertainty.** Each θ carries an approximate Glicko-style SD, updated as `sd² ← 1/(1/sd² + P(1−P))`. It grows by 0.02 per idle week, up to the prior SD (START). It drives the "likely range" bands.

**Outcome mapping** [notes: adaptive_training §6]:

| Event | y | Weight s | Notes |
|---|---|---|---|
| Correct, no hint | 1.0 | 1.0 | Multiply by 0.75 if active time is more than 2× the item's median correct log-time for the user's level (slow-correct) (START) |
| Correct after hint 1 | 0.7 | 1.0 | START (literature: 0.6–0.7) |
| Correct after hint 2 | 0.4 | 1.0 | START |
| Solution viewed before answering | — | 0 | No ability update; queued for review |
| Wrong | 0.0 | 1.0 | |
| Skipped in under 30 s | — | 0 | Not attempted |
| Skipped after 30 s or more | 0.0 | 0.5 | Logged as `skip` for strategy feedback |
| Timed out in a timed session | — | 0 | Pacing feedback only |
| "Too hard" override before answering | — | 0 | Logged; affects targets (§7.8) |

**Time handling:**
- Active time comes from the Page Visibility API, which excludes time when the tab is hidden.
- Times above 3× the item median, or above 30 minutes, are capped and excluded from time features (START).
- Time weighting turns on only if offline replay shows it lowers log loss (§7.10).

**Self-reported error category.** "What happened?" is optional and takes one tap. It is stored on the attempt and used **only** for explanations and review, never in θ.

### 7.3 Topic and technique taxonomy

The taxonomy has two levels. Each problem gets **1 primary topic (plus at most 1 secondary)** and **1 primary technique (plus at most 2 secondary)**. θ is modeled per **topic** only. Techniques are tracked as counts for explanations, and a technique gets its own θ only after 300 cross-user attempts (START) [notes: adaptive_training §4].

**Topics (18):**

| Domain | Topic ids |
|---|---|
| Algebra | `alg.arith` Arithmetic, ratio, percent, rates · `alg.linear` Linear equations and word problems · `alg.poly` Polynomials and Vieta · `alg.seq` Sequences, series, functions · `alg.ineq` Inequalities and optimization · `alg.explog` Exponents and logarithms · `alg.complex` Complex numbers and trigonometry |
| Counting & Probability | `cp.count` Counting and casework · `cp.prob` Probability and expected value · `cp.adv` Advanced combinatorics (bijection, recursion, PIE) |
| Number Theory | `nt.div` Divisibility, primes, factors · `nt.mod` Modular arithmetic · `nt.base` Digits and bases |
| Geometry | `geo.tri` Triangles and polygons · `geo.circ` Circles · `geo.coord` Coordinate and analytic geometry · `geo.3d` Solid geometry |
| Logic | `logic.puzzle` Logic and puzzles |

**Techniques (44, seed list):**
- **Counting:** complementary counting; casework; stars and bars; PIE; bijection; recursion/states; symmetry/WLOG; multiplication principle; linearity of expectation; geometric probability; overcount correction.
- **Algebra:** Vieta; factoring identities; SFFT; substitution; telescoping; AM-GM; Cauchy-Schwarz; completing the square; roots of unity; logarithm laws; arithmetic/geometric sequence formulas; simple functional equations.
- **Number theory:** prime factorization and divisor counting; gcd/lcm; modular inverses; CRT; Fermat/Euler; Legendre's formula; base conversion.
- **Geometry:** similar triangles; Pythagorean theorem; angle chasing; area ratios; power of a point; mass points; coordinate bash; law of sines/cosines; shoelace; Ptolemy; Pick's theorem.
- **Strategy:** answer-choice testing and elimination; small cases and pattern finding; bounding and estimation; parity and invariants.

Each technique gets a one-line definition, a "use when" cue and two example problem IDs in `content/taxonomy/techniques.yaml`.

**Tagging protocol:**
- One tagger works from the main idea of the official solution.
- A random **10% are double-tagged blind**, and Cohen's κ is computed per technique. Any technique with **κ < 0.6** is merged or redefined (START [report §6]).
- LLM suggestions appear only as `ml_tag_suggestion` rows in the review UI. They are never auto-applied, and their run-to-run stability is logged.
- The iuruoy-shao `problem_labels.csv` has no licence and is not used [notes: competitors_and_ratings §B].

**Skill map / prerequisite graph: not in R1.** Expert KC models add ≤ 0.01 AUC on 7 of 9 datasets, and there is no evidence that prerequisite graphs help in competition math [notes: adaptive_training §4]. Optional expert `soft_prereq` edges are stored in the taxonomy file but unused.

A prerequisite suggestion ("Try a few Modular Arithmetic problems first") ships in Phase 6 or later only if **all** of these hold:
1. an expert edge exists;
2. the user's θ on the prerequisite is at least 0.5 logit below the target, with at least 8 prerequisite attempts;
3. site data show that users with a weak prerequisite have lower success on the target topic, holding global θ fixed (logistic coefficient, p < 0.01, n ≥ 200 users).

Even then it is a suggestion, never a lock.

### 7.4 Session composition

**Slot plan for N items:** 50% core, 25% stretch, 25% review, rounded. Review slots that cannot be filled pass to core [report §6].

| Preset | Core P band | Stretch P band | Target mean P |
|---|---|---|---|
| Easier | 0.75–0.90 | 0.55–0.70 | ≈ 0.80 |
| Standard (default) | 0.65–0.85 | 0.40–0.60 | ≈ 0.70 |
| Challenge | 0.50–0.70 | 0.30–0.45 | ≈ 0.55 |

All bands are START values. No single success rate has been shown to be optimal for long problems [report §6].

**Candidate pool:** problems in the goal's contest window (§7.7), not attempted in the last 30 days (review items excepted), and inside the user's include/exclude filters.

**Score for candidate j in slot s** [notes: adaptive_training §9]:
```
score_j = − |P_j − mid(s)| / 0.1                    (closeness to slot band centre)
          + 1.0 · goalRelevance_j                   (0..1: in goal window, topic frequency in target contest)
          + 1.0 · weakTopic_j                       (0..1: normalized topic gap, only if topic n ≥ 8)
          + min(1.5, 0.05 · daysSinceTopic_j)       (topic spacing)
          − 3.0 · seenRecently_j                    (attempted in 30 days, non-review)
          − 2.0 · sameTopicAsLast2_j                (interleaving: block a 3rd in a row in mixed mode)
review slot: candidates are due review_items; score = days_overdue + 0.5·box
```
- Weights are START values.
- **Sampling:** a softmax over the top 50, temperature 1.0 (START), seeded per session and per serve. This avoids repeats and produces exploration data for calibration.
- **Explanation hook:** the largest positive term is stored as `top_term` and selects the explanation template.

**Selection order.** One problem is selected at a time, so each pick uses the latest θ. The slot sequence is fixed at session start and shuffled, with at most 2 stretch slots in a row.

**Blocked drill mode** covers one topic or technique, with no interleaving constraint, in the core band only. It is offered for first exposure to a technique.

**Interleaving** is the default for mixed sessions. In a 54-class randomized trial, interleaved practice scored 61% vs 38% on a delayed test (d = 0.83) [report §6].

### 7.5 Review scheduling

- **Leitner ladder** for problems that were missed, skipped after effort, solved with a hint, or had the solution viewed:
  - box 1 is due at +3 days, box 2 at +7, box 3 at +21, box 4 at +60;
  - a clean solve moves the item up one box, and a miss sends it back to box 1;
  - a clean solve in box 4 retires the item (START [report §6]).
- Review is capped at 25% of a session, and re-attempts count at half weight (§7.2).
- **Topic-level spacing** (the `daysSinceTopic` term) is the main spacing mechanism. It brings neglected topics back with **new** problems, because repeat success on the same contest problem partly reflects memory of its solution [report §6].
- **`/review` page:** shows due items, plus a "recently missed, not yet due" list. Early re-attempts are allowed, count at half weight, and do not advance the box.

### 7.6 Explanation templates with evidence thresholds

Each pick gets exactly one why-chip, or none, from this fixed set. `top_term` selects the template. If that template's gate fails, the next-largest term is tried, and if every gate fails, the fallback is used. All numbers come from stored raw counts, and all thresholds are START values [report §6; notes: adaptive_training §5].

| ID | Trigger term | Gate (minimum evidence) | Wording |
|---|---|---|---|
| T1 `review_due` | review slot | always (factual) | "Review · You missed this {days} days ago. Trying again now helps it stick." |
| T2 `weak_topic` | weakTopic | ≥ 8 topic attempts in the last 60 days **and** a gap of ≥ 2 SE between the topic's success and other topics' (or a Beta-binomial 90% interval excludes the comparison) | "{Topic} · You've solved {k} of your last {n} {Topic} problems at this level, below your {k2} of {n2} elsewhere." |
| T3 `stretch_pop` | stretch slot | item has ≥ 20 clean site attempts | "Stretch · Harder than your usual level. Students at your level solve problems like this about half the time." |
| T3b `stretch_meta` | stretch slot | fallback for T3 | "Stretch · A harder problem from late in the {contest}." |
| T4 `technique_pattern` | technique misses | ≥ 3 misses in the last 10 attempts that used the technique, **and** the tag is human-confirmed | "{k} of your last {n} misses involved {technique}." |
| T5 `goal` | goalRelevance | a goal is set | "Goal · {contest} #{lo}–{hi} is the range that typically separates {goal_label}." (range from the goal table, §7.7) |
| T6 `spacing` | daysSinceTopic | ≥ 21 days since the topic was last practiced and ≥ 5 prior attempts in it | "Keeping {Topic} fresh · You last practiced it {days} days ago." |
| T7 `core` | core slot | fallback | "At your level · Chosen to match your recent results." |
| T8 `explore` | softmax chose a non-top item | always | "Variety pick · Mixed in so your practice isn't predictable." |

**Confidence wording** for any statement about level:
- under 5 attempts: "Not enough practice yet to tell";
- 5–14 attempts: "Early signs…";
- 15 or more attempts with a clear gap: "Consistently…".

**Level display:**
- Levels appear as ranges, with named bands: Getting started, Developing, Solid, Strong. The band edges are START values of P = 0.4 / 0.6 / 0.8 on an average topic problem.
- We never show a precise probability like "71.3%" [report §6].
- We never assert a cause ("you don't understand X"). We describe outcomes ("missed 4 of 5").

**Chip-detail panel** (opens on tap):
- the evidence counts;
- the slot type;
- the predicted range as a band word;
- a link to `/about/training`, which publishes these rules in plain language.

### 7.7 Cold start and goals

**Ability prior from self-report** [report §6; notes: adaptive_training §7]. θ0 is expressed as the D-level at which P = 0.5 in free-response terms. All values are START:

| Self-report | θ0 (as contest position) | Prior SD (logit) |
|---|---|---|
| New to contests | AMC 8 #6–8 | 1.5 |
| AMC 8 ~15 | AMC 8 #15 | 1.0 |
| AMC 10 ~75 | AMC 10 #11 | 1.0 |
| AMC 10 ~90 | AMC 10 #14–15 | 1.0 |
| AMC 10/12 ~105+ | AMC 12 #17 | 1.0 |
| AIME qualifier | AIME #3 | 1.0 |
| AIME 5+ | AIME #6 | 1.0 |
| AIME 10+ | AIME #10 | 1.0 |
| Not sure | site median | 2.0 |

**Placement:** 6–8 adaptive items, each chosen near P = 0.5, covering at least 4 topics. It can be skipped and is labeled "warm-up, not graded or shown to anyone".

**Item prior:** from the hierarchical model (§6.3).

**Goals** use three fields: `goal_contest`, `goal_target`, `goal_date`. A goal drives three things:
- (a) the contest window. Example: AIME qualification via AMC 10 → AMC 10 #8–25 plus AMC 12 #5–20.
- (b) topic weights, proportional to each topic's frequency in the target contest over the last 10 years, computed from our tags.
- (c) a nudge toward one timed set per week once the goal date is less than 6 weeks away (START).

The goal table lives in `packages/core/src/config/goals.ts`. MathDash-style qualification odds are **not** shown until our own outcome data exist [report §2].

### 7.8 Overrides

| Control | Scope | Effect |
|---|---|---|
| Too hard | this pick | No θ update; the remaining stretch band centres in the session drop by 0.10; logged |
| Too easy | this pick | No θ update; the remaining core band centres rise by 0.05; logged |
| Not this topic | the session, or 7 days (user chooses) | Topic excluded from candidates |
| Skip | this pick | Handled by the skip rules (§7.2) |
| Preset | account | Easier / Standard / Challenge |
| Explanations | account | Full / Brief (chip only) / Off |
| Adaptive off | account | Train becomes **random at chosen difficulty** (the B0 baseline, §7.10), or the user switches to Build |
| Topic and contest filters | account | Hard include/exclude on the candidate pool |
| Reset my level | account | Re-runs the prior and keeps history |

Override rates per template and per slot are an evaluation signal. A template that draws more than 25% "Too hard" responses gets reviewed (START).

### 7.9 Error patterns

**In R1:**
- Miss and skip rates by topic and technique.
- Self-reported error categories.
- An AMC skip-strategy tip: "Leaving a blank earns 1.5; a random guess averages 1.2. Guessing pays only if you can rule out at least one choice." It appears after 5 or more wrong answers on items with P < 0.3 in timed AMC sessions [report §6].

**In Phase 6:** distractor notes. Once a problem has at least 30 wrong answers, any option chosen by at least 40% of wrong answerers is flagged so a human can annotate a "common mistake" note [report §6].

**Careless slip vs knowledge gap.** This is only ever phrased as a hypothesis, for example "Fast miss on an easier problem, possibly a slip."

### 7.10 Evaluation against baselines

**Offline replay** (`ml/eval/replay.py`):
- Attempts are replayed in time order, and every prediction uses prior data only.
- Models compared: global mean; per-problem solve rate; position prior; global Elo; Elo with topics; Elo with topics plus time and hint features; Best-LR.
- **Primary metric: log loss.** Also Brier score, a 10-bin calibration plot, and AUC computed globally and averaged per student [report §6].
- Splits are by user (new users) and by time.
- A feature is adopted only if it lowers held-out log loss.

**Online test** (Phase 6, pre-registered on OSF):
- **Arms:** **B0** serves random problems at the user's chosen contest and difficulty band; **T** is the full system. Both are reasonable practice.
- **Randomization:** by user, stratified by placement level.
- **Primary outcome:** change on a held-out, position-matched 10-problem post-test (forms A and B counterbalanced) after about 4 weeks.
- **Sample size:** n ≈ 15.7/d² per arm, so 63 / 175 / 392 users per arm for d = 0.5 / 0.3 / 0.2. Roughly double these for attrition. ANCOVA on the pre-test reduces the requirement.
- **Secondary design:** within-subject, with topics randomized per user to adaptive or random.
- **Secondary outcomes:** a 1-month retention test, solve rate per hour on held-out items, return rate, and override and opt-out rates.
- **Not an outcome:** in-session accuracy, which the system controls by design.
- **Analysis:** intention-to-treat, with attrition reported per arm [report §6].
- **Realistic prior:** d ≈ 0.2–0.4. No adaptive AMC trainer has published an effect size [report §6].
- **Ethics:** review is required before publishing any results involving minors (§12).

---

## 8. UI/UX blueprint

### 8.1 Principles (PROPOSAL)

1. **Work first.** The first screen of every page shows the student's next action or the content itself, never promotion. LIVE's promo card and chat bubble are the counter-example [report §1].
2. **One visual language for difficulty.** The curve, the badge and the ramp mean the same thing on every page.
3. **Structure carries information.** Layout uses rules, alignment and numbering instead of cards, because "visual structure is information" [notes: ui_ux_references §E]. There is no card soup, no gradients, no decorative badges and no motion beyond 120 ms opacity fades.
4. **Spend boldness in one place:** the difficulty curve. Everything else stays quiet.
5. **Spoiler safety by default.** Answers, solutions, and in sessions even difficulty, stay hidden until the student acts.
6. **Every state is designed:** loading, empty, error, signed-out, local mode, offline, and over-quota (§10).

Implementation aids: Anthropic's frontend-design skill guides the visual system. The `dataviz` skill validates the palette for charts. **jamiemill/layers-skills** (confirmed by the user) is used for conceptual-model, flow and surface audits at the end of Phases 2 and 4. We verify which skills that package actually contains before relying on them [notes: ui_ux_references §D–E].

### 8.2 Information architecture

| Route | Page | Render (§9.3) | Auth |
|---|---|---|---|
| `/` | Landing / Home (signed-in shows the Today panel) | static + island | any |
| `/problems` | Problem bank (all filters in the URL) | static shell + island | any |
| `/problems/difficulty` | Full difficulty curve with links to bands | static | any |
| `/p/{slug}` e.g. `/p/amc10-2022a-14`, `/p/o-0042` | Problem page | static + island | any |
| `/exams/{contest}/{year}{variant}` e.g. `/exams/amc10/2022a` | Exam overview / answer-sheet launcher | static + island | any |
| `/topics/{topic}` | Topic page (definition, techniques, curve, *Practice 10*) | static + island | any |
| `/sessions/new` | Custom session builder | static + island | any |
| `/sessions/{id}` | Session runner (custom, exam, review) | island | any (local id when anonymous) |
| `/s/{spec}` | Shared set (URL-encoded spec) → opens builder prefilled | static + island | any |
| `/train` | Adaptive training | island | any |
| `/progress` | Progress dashboard | island | any |
| `/progress/sample` | Sample student (public, synthetic data) | static | any |
| `/review` | Incorrect-problem review / due queue | island | any |
| `/bookmarks` | Bookmarks | island | any |
| `/settings` | Account, training, privacy, data | island | any |
| `/about/difficulty`, `/about/training`, `/about/rights`, `/privacy` | Plain-language explanations | static | any |

Global chrome:
- **Desktop:** a 56 px top bar holding the wordmark, Train, Problems, Build, Review, Progress, a search field with ⌘K, and an account menu.
- **Phone:** a 48 px top bar holding the wordmark, a search icon and the account icon. Below it sits a 56 px bottom tab bar with Train, Problems, Review and Progress. The tab bar hides on problem pages and is replaced there by the action bar.
- **Breakpoints:** phone < 640 px, tablet 640–1023 px, desktop ≥ 1024 px, wide ≥ 1440 px.

### 8.3 Core components

| Component | Purpose | Key a11y notes |
|---|---|---|
| `DifficultyBadge` | Numeric D plus a 5-segment glyph (each segment = 2 D units, filled by value) plus the confidence word | Text carries the meaning; the glyph is `aria-hidden` |
| `ConfidenceTag` | Estimated / Provisional · n / Calibrated · n | Tooltip is focusable |
| `DifficultyCurve`, `DifficultyCurveMini` | §6.8 | Bars are buttons with counts; a table alternative is provided |
| `FacetRail`, `FacetGroup`, `RangeFacet`, `TagFacet` (Any/All) | Bank filters | Fieldsets with legends; the range facet has two number inputs (WCAG 2.5.7) |
| `ChipBar`, `ResultCount` | Applied filters, live count | Count is in an `aria-live="polite"` region |
| `ProblemRow` | Contest·year·#, synopsis, tags, `DifficultyBadge`, status icon | Whole row is a link; status icon has text |
| `PreviewPane` | Split-pane preview with Back/Next | Focus moves to the pane heading |
| `ProblemStatement` | Pre-rendered HTML, figure with caption and alt text | KaTeX MathML for screen readers |
| `PointerCard` | Tier P: credit line, official link, "open side by side" tip | Link names include the problem ID |
| `ChoiceList` | A–E as a radio group with letter tiles | Arrow keys move, Space selects |
| `AimeInput` | 3-digit numeric input | `inputmode="numeric"`, validation message |
| `ActionBar` | Submit, Skip, Hint, Flag, Bookmark; sticky bottom bar on phones | Page bottom padding = bar height so focus is never hidden (WCAG 2.4.11) |
| `ResultPanel` | Correct/incorrect with icon, answer, "What happened?" row, `HintLadder`, `RevealGate` | Result announced via `aria-live` |
| `WhyChip`, `ExplainPanel`, `OverrideMenu` | §7.6, §7.8 | Chip is a button that opens a disclosure |
| `SessionHeader`, `Timer` | Progress "4 / 12", optional timer | Timer can be hidden and paused (except in exam mode); announced at 5 and 1 minute |
| `CommandPalette` | Jump to "AMC 12A 2021 #17", topics, pages | Dialog pattern with focus trap |
| `KeyHint` | Shows shortcuts in tooltips | Shortcuts can be turned off in Settings (WCAG 2.1.4) |
| `TopicTable`, `AccuracyByBand`, `CoverageHeatmap`, `ReviewQueue` | Dashboard | Heatmap cells have text labels; a grid with row and column headers |
| `AttributionLine`, `RightsNotice` | §4.3 | — |

### 8.4 Page specifications

#### 8.4.1 Landing (`/`)

**Signed-out desktop:**
- Left column (7/12): an H1 such as "Practice AMC and AIME problems at exactly your level, and see why each one was picked" (placeholder copy), two buttons (*Start practicing*, *Browse problems*), then three plain sentences on difficulty, review and privacy.
- Right column (5/12): a static `DifficultyCurve` of the whole bank with contest small multiples and a caption ("Every problem on one scale. 0 = early AMC 8, 6 = AIME #14–15").
- Below: a link to the sample student dashboard (`/progress/sample`, a LIVE idea [report §7]) and the rights note.

**Signed-out phone:** H1, the two buttons, then the curve at full width, all above the fold at 375 × 812.

**Signed-in / local mode ("Today"):** an ordered list with no cards:
1. Continue session (n left)
2. Due for review (n)
3. Weakest topic with *Practice 10* (shown only when the T2 gate passes; otherwise "Keep practicing to see your weak spots")
4. Start a new Train session (preset shown)
5. Recent activity (last 5 attempts)

**States:**
- empty (new user): only item 4 plus "Take the 6-problem warm-up";
- over-quota: banner "Saving is paused until 00:00 UTC; practice still works and will sync later" (§10.4).

#### 8.4.2 Problem bank (`/problems`)

**Desktop:**
- Left: `FacetRail`, 280 px, sticky, scrolling independently. Groups, in order:
  1. Contest (AMC 8, AMC 10, AMC 12, AIME; the AJHSME/AHSME toggle sits under "Include pre-2000 forms")
  2. Year range
  3. Problem # range
  4. Topic, which expands to techniques, with Any/All
  5. Difficulty range (`RangeFacet` with `DifficultyCurveMini`)
  6. Confidence (any / calibrated only)
  7. Has diagram
  8. Tier (Full text / Pointer)
  9. My status (unseen, attempted, solved, solved with hint, missed, bookmarked)
- Main area, top: `ResultCount` ("1,284 problems"), `ChipBar`, sort (Contest order, Difficulty ↑/↓, Recently added) and a *Build session from these* button.
- Main list: `ProblemRow` × 50 per page, numbered pagination plus "Load more".
- Wide screens (≥ 1440 px): selecting a row opens `PreviewPane` on the right (40%) with Back/Next. Below 1440 px, selection navigates to `/p/{slug}`.

**Phone:**
- A "Filters (3)" button opens a full-screen sheet with the same groups. A sticky footer in the sheet reads "Show 1,284 problems".
- Chips scroll horizontally under the count.
- Rows become two-line list items: ID and badge on line 1, synopsis on line 2, tags hidden. Nothing scrolls sideways.

**URL state:**
```
/problems?c=amc10,amc12&y=2012-2024&n=16-25&t=cp.count&tm=any&d=3-5&conf=cal&dg=1&tier=all&st=unseen&sort=d_asc&page=2&q=lattice
```

**Search:** the `q` field searches synopses, tags and IDs (§9.4). A query parsed as an ID ("12a 2021 17") offers a direct jump.

**States:**
- loading: skeleton rows with fixed height, no shimmer;
- zero results: "No problems match. Remove *Difficulty 3–5* (412 would match)", which suggests the single filter whose removal recovers the most results;
- index failed to load: a retry button plus a link to the exam list.

#### 8.4.3 Problem-solving page (`/p/{slug}` and inside sessions)

**Layout:** a single column with a max measure of 68ch, centered. Order:
1. Breadcrumb (Contest › Year › #)
2. H1 "2022 AMC 10A · Problem 14"
3. `AttributionLine`
4. Statement with figures, or a `PointerCard` for Tier P
5. Choices or AIME input
6. `ActionBar`
7. `ResultPanel` (after submitting)
8. Tags, difficulty and the curve sparkline (in Bank context these show before the attempt; in sessions, after)
9. Lateral navigation: ← #13 · Full exam · #15 → · "Problem 14 in other years"

**Desktop:**
- The `ActionBar` sits inline under the choices.
- Shortcuts: A–E, Enter, H (hint), S (solution), N/P, F (flag), B (bookmark), ⌘K. They are listed in `KeyHint` tooltips and can be turned off.
- An optional right-side **scratch pane** (plain text or a canvas, local only) toggles with `\`.

**Phone:**
- The statement runs full width with a 16 px gutter.
- The `ActionBar` is a sticky bottom bar: five 44 × 44 px choice tiles in one row, with Submit replacing the tiles once a choice is made. Hint, Skip and More sit in an overflow.
- Display math that is wider than the viewport scrolls horizontally *inside its own block*, with a visible fade cue. The page never scrolls sideways.

**Tier P pointer flow** (designed for the case where MAA permission is never granted):
- `PointerCard` shows "Open 2022 AMC 10A Problem 14 on [official source]" with an external-link icon, plus a secondary AoPS wiki link.
- On desktop it adds a tip: "Tip: put the problem window beside this one."
- The answer UI is identical to full-text problems.
- The timer starts when the user clicks *Open*, or when they press *Start timer* if they are reading from a printed booklet.

**Reveal gate:**
- The answer and solution are hidden until the student submits.
- *Show answer without trying* sits behind a confirm step ("This counts as viewed; it will be added to your review list").
- The hint ladder is small hint, then big hint, then solution, and is available after a wrong answer or a skip. It exists only for problems where we have our own hints.

**States:**
- not attempted;
- answered correct or wrong;
- revealed;
- re-attempt (a "Seen before" tag);
- grading error (the answer is kept locally, retried, and shown as "Saved, will grade when online");
- under review (problem flagged by a reviewer).

#### 8.4.4 Custom session builder (`/sessions/new`)

**Desktop:**
- Left: the same `FacetRail` as the bank, so both share one mental model.
- Right: a settings column:
  - Size (5 / 10 / 15 / 25 / custom)
  - Order (contest order, random, increasing difficulty)
  - Timer (off / per problem / total)
  - Scoring (none / AMC / AIME)
  - Exclude problems solved in the last N days
  - Include due reviews (on/off)
- Footer: `ResultCount` ("47 match · 15 will be drawn"), *Start*, *Copy link* (`/s/{spec}`) and *Save as preset*.
- **Exam preset tab:** pick a contest and year to get the real time limit and scoring, which opens answer-sheet mode for Tier P or full exam mode for Tier M/O.

**Phone:** a stepper with three short sections (What, How many, Timing) and a sticky Start button. It is not a wizard: every section is visible and editable at all times.

**Shared spec:** base64url of compact JSON `{v:1,f:{…filters},n:15,o:'rand',t:{mode:'total',s:2700},sc:'amc',seed:…}`. With a seed, a shared link reproduces the same set.

**States:**
- fewer matches than the requested size: "Only 9 match; start with 9?";
- anonymous: the session is saved locally.

#### 8.4.5 Adaptive training (`/train`)

- **Start view:**
  - preset selector (Easier / Standard / Challenge);
  - session length (8 / 12 / 20);
  - the goal line ("Goal: AIME via AMC 10 · Nov 2027"), editable;
  - focus option (Mixed, the default; or one topic, which switches to blocked drill mode);
  - *Start*.
  - First-time users see the placement offer.
- **Runner:**
  - `SessionHeader` shows "5 / 12", a slot label (Core / Stretch / Review), the `WhyChip` and the overflow `OverrideMenu`.
  - The problem area matches §8.4.3, with difficulty hidden until answered.
  - After the result, a *Next* button. Prefetch of the next problem starts at submit.
- **End view:**
  - correct count by slot;
  - "Added to review: 3";
  - a level change shown as a range ("Counting: Developing → Developing, range narrowed"), or "no change yet" under the evidence gate;
  - buttons for *Another set* and *Review misses now*.
- **Phone:** the same runner, with the why-chip under the header; tapping it opens a bottom sheet.
- **States:**
  - adaptive disabled: the page reads "Random practice at your chosen difficulty" with a link to re-enable;
  - candidate pool exhausted: "You've seen everything in this window recently; widen contests or allow repeats".

#### 8.4.6 Progress dashboard (`/progress`)

Order (actions first) [report §7]:
1. **Do next:** due reviews (n, *Start review*), weakest topics where the T2 gate passes (each with *Practice 10*), and the goal status line.
2. **Your level:** overall level as a range, overlaid on the `DifficultyCurve`. One sentence: "You'd solve problems near 3.2 about half the time."
3. **Topics:** `TopicTable` with columns Topic, Level band plus range bar, Attempts (60 d), Correct at your level (k/n), Last practiced, and an action. Rows with fewer than 5 attempts read "Not enough practice yet".
4. **Accuracy by difficulty band:** a small bar chart, one bar per 1-D band, with n labels. This keeps the mix of problems from distorting the picture.
5. **Coverage:** `CoverageHeatmap`, with years as rows and problem numbers as columns, one tab per contest. Cell states are Correct ✓, Wrong ✕, Seen ◐ and Not tried ○. A *Show difficulty* toggle prints D values in the cells (a LIVE idea) [report §1].
6. **Time:** median minutes per solved problem by contest band, and timed vs untimed accuracy.
7. **Totals:** problems attempted and active days. These are deliberately last and small [report §7].

**Phone:**
- Sections stack in the same order.
- The heatmap shows one contest at a time and scrolls horizontally inside its own container, with sticky row labels. Its cells are at least 24 px, and the 25 columns sit inside a scroll region labeled "Coverage grid, scrolls sideways".

**Empty state:** the sample-student link plus "Solve 10 problems to see your first level estimate."

#### 8.4.7 Incorrect-problem review (`/review`)

- **Tabs:**
  - *Due now* (Leitner items, ordered by overdue days);
  - *Recently missed*;
  - *All missed*, filterable by topic, technique and self-reported error category.
- **Rows:** problem ID, synopsis, when missed, what happened (if reported), box (1–4) and next due date.
- **Actions:** *Start review session* (all due items in a mixed order), *Retry this one* and *Remove from review* (confirmed; logged as an override).
- **Phone:** a list with a sticky *Start review (n)* button.

#### 8.4.8 Bookmarks (`/bookmarks`)

- List of rows with an optional private note (up to 500 characters), sorted by date added.
- The same row component and filters as the bank, plus *Build session from bookmarks*.
- Empty state: "Press B or tap ☆ on any problem."

#### 8.4.9 Account settings (`/settings`)

Sections:
1. **Account:** sign-in provider, email (shown masked), sign out everywhere.
2. **Training:** preset, explanations level, adaptive on/off, show difficulty before solving, goal, self-reported level, reset my level.
3. **Interface:** theme (system/light/dark), keyboard shortcuts on/off, math size (100 / 110 / 125%), reduced motion (follows the system by default).
4. **Privacy & data:**
   - *Download my data* (JSON);
   - *Delete my account and data* (typed confirmation, immediate hard delete, §12);
   - research participation toggle (shown when an experiment is active);
   - links to the privacy policy and retention policy.
5. **Local mode:** import or export a progress file, and convert to an account (13+ only; the local history uploads after confirmation).

### 8.5 Typography

| Role | Face | Size / line-height (desktop · phone) | Notes |
|---|---|---|---|
| UI | IBM Plex Sans (OFL), self-hosted woff2 | 15/22 · 15/22; labels 13/18 | `font-variant-numeric: tabular-nums` for counts, timers and ratings |
| Problem statement | Source Serif 4 (OFL) | 19/30 · 18/28; measure ≤ 68ch | Serif harmonizes with KaTeX's Computer Modern style; to be confirmed by a bake-off in M1 (AT-M1-09) against Plex Sans |
| Math | KaTeX fonts (woff2) | `.katex { font-size: 1.1em }` (default 1.21em [report §7]); configurable 100/110/125% | |
| Headings | IBM Plex Sans 600 | H1 29/36, H2 23/30, H3 19/26 · H1 23/30 | |
| Mono (IDs, code) | IBM Plex Mono | 14/20 | |

Type scale (px): 13 · 15 · 17 · 19 · 23 · 29 · 37. Line-height is at least 1.5 for body text and statements [report §7].

### 8.6 Color tokens

Contrast ratios were computed in this draft with the WCAG relative-luminance formula, against `--paper` unless noted. They must be re-verified in CI (AT-M1-07).

| Token | Light | Ratio | Dark | Ratio | Use |
|---|---|---|---|---|---|
| `--paper` | `#FBFAF7` | — | `#15161A` | — | Page background |
| `--paper-2` | `#F1EFE9` | — | `#1D1F24` | — | Rails, selected row |
| `--ink` | `#1B1D22` | 16.2 | `#ECEAE4` | 15.0 | Body text |
| `--ink-2` | `#4A4F59` | 7.9 | `#B9BCC4` | 9.5 | Secondary text |
| `--ink-3` | `#626875` | 5.4 (4.9 on paper-2) | `#9499A3` | 6.3 | Tertiary text, minimum for text |
| `--rule` | `#8A8F99` | 3.1 | `#6E737D` | 3.8 | Meaningful boundaries: inputs, chart outlines, focus-adjacent |
| `--rule-soft` | `#DAD7CF` | decorative | `#2A2C32` | decorative | Dividers that carry no meaning |
| `--accent` | `#2D46B9` | 7.5 | `#8FA2F5` | 7.5 | Links, focus ring, selection, primary button |
| `--accent-wash` | `#E8ECFA` | background only | `#232A4A` | background only | Selected facet, highlighted range |
| `--correct` | `#0B6BA8` (Okabe-Ito blue family) | 5.5 | `#56B4E9` | 7.8 | Always paired with ✓ and the word "Correct" |
| `--wrong` | `#B3530A` (Okabe-Ito orange family) | 4.8 | `#F0A35E` | 8.7 | Always paired with ✕ and the word "Incorrect" |

No red/green pairing is used anywhere [report §7].

**Difficulty ramp** (cividis, monotonic luminance, 8 steps of 1.25 D each). Light mode runs easy → hard as light → dark. Dark mode reverses the order, so harder problems always have more contrast against the page.

| Step | D range | Hex | Label text on fill |
|---|---|---|---|
| `--d0` | 0–1.25 | `#FEE838` | ink (13.5:1) |
| `--d1` | 1.25–2.5 | `#DEC958` | ink (10.1) |
| `--d2` | 2.5–3.75 | `#BCAE6C` | ink (7.6) |
| `--d3` | 3.75–5 | `#9B9476` | ink (5.5) |
| `--d4` | 5–6.25 | `#61656F` | white (5.8) |
| `--d5` | 6.25–7.5 | `#434E6C` | white (8.3) |
| `--d6` | 7.5–8.75 | `#1A386F` | white (11.4) |
| `--d7` | 8.75–10 | `#00224E` | white (15.7) |

Fills d0–d3 fall below 3:1 against light paper, so every bar and cell gets a 1 px `--rule` outline (3.1:1), and meaning never depends on the fill [report §7]. The cividis midpoint `#7D7C78` was dropped because neither ink nor white text reaches 4.5:1 on it (4.0 and 4.2).

### 8.7 Spacing, shape, motion

- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96.
- **Gutters:** 16 px on phone, 24 px on tablet, 32 px on desktop.
- **Corner radius:** 2 px on inputs, 6 px on choice tiles, 0 on lists and panels.
- **Shadows:** none. Overlays (sheets, palette) use a 1 px `--rule` border plus a 40% scrim.
- **Focus:** a 2 px `--accent` outline with a 2 px offset (≥ 3:1). Never removed.
- **Motion:** 120 ms opacity on reveal and sheet open. Nothing moves when `prefers-reduced-motion` is set. No confetti, no count-up numbers, no parallax.
- **Iconography:** one outline set (Lucide, ISC licence), 20 px, always paired with text in navigation.

### 8.8 Accessibility requirements (acceptance-level)

The target is **WCAG 2.2 AA**. Specific requirements:

1. **Math:** KaTeX `htmlAndMathml` output. No math rendered as images. Manual screen-reader checks each release: NVDA + Firefox, VoiceOver + Safari iOS, TalkBack + Chrome [notes: ui_ux_references §C].
2. **Diagrams:** alt text and long descriptions under §5.2. A diagram with empty alt text cannot publish (C14).
3. **Choices:** a native radio group. Each choice label holds its full content, which may be math.
4. **Grading results:** announced through a polite live region, for example "Incorrect. The answer is C."
5. **Focus Not Obscured (2.4.11):**
   - `scroll-padding-bottom` equals the action-bar height;
   - `scroll-padding-top` equals the header height;
   - the timer never overlays content.
6. **Target size (2.5.8):** at least 24 × 24 px everywhere, 44 × 44 px for primary touch targets on phones.
7. **Dragging (2.5.7):** every range slider has number inputs.
8. **Non-text contrast (1.4.11):** chart marks, outlines and focus at 3:1 or better (§8.6).
9. **Character-key shortcuts (2.1.4):** can be turned off, and are active only while focus is not in a text input.
10. **Timing (2.2.1):** practice timers can be hidden, paused or extended. Exam mode is opt-in and an untimed option is always offered.
11. **Reflow (1.4.10):** no two-dimensional scrolling at 320 px CSS width, except inside labeled scroll regions for wide display math and the heatmap.
12. **Reduced motion:** honored everywhere.
13. **Automated checks:** axe-core in Playwright on every page template, run in CI with zero violations allowed (AT-M1-06).

---

## 9. Technical architecture

### 9.1 Stack (PROPOSAL, with justification)

| Layer | Choice | Why | Fallback |
|---|---|---|---|
| Site framework | **Astro** (static output plus on-demand server endpoints through `@astrojs/cloudflare`), exact version pinned | Mostly static content plus a small app; islands keep JavaScript small; Cloudflare-owned and MIT-licensed [report §8] | SvelteKit (adapter-cloudflare) |
| Islands | **Preact** + `@preact/signals` | Small runtime, React-compatible ecosystem | Svelte |
| Styling | Plain CSS with custom properties (`tokens.css`) and Astro scoped styles | The design system stays explicit; no utility-class sprawl | — |
| Hosting | **Cloudflare Workers Free** (static assets plus Worker) | Static requests are free and unlimited; commercial use allowed; over-quota failure is per day (Error 1027), not a 30-day pause [report §8] | Hybrid: same Astro site plus Supabase (Postgres, Auth). Next.js on Vercel Hobby only if the site stays non-commercial |
| User database | **Cloudflare D1** with **Drizzle** + drizzle-kit migrations | 5M reads and 100k writes per day free; Drizzle also targets Postgres if we migrate [report §8] | Supabase Postgres with RLS |
| Object storage | **Cloudflare R2** (public `trainer-assets` behind the `assets.` custom domain; private `trainer-assets-src`) | 10 GB free, no egress fees | Static assets, if under about 4k files |
| Auth | **Better Auth** with Google + GitHub OAuth; no passwords on the free tier | Maintained (Lucia is deprecated; Auth.js gets security fixes only); records stay in our database; memory-hard hashing would not fit 10 ms of CPU [report §8] | Supabase Auth |
| Search | **MiniSearch** over a prebuilt synopsis/tag/ID JSON, lazy-loaded | One file instead of per-page fragments. Pagefind is the report's default [report §8] but emits per-page fragment files that could push us toward the 20,000-file cap (unverified; check with a build) | Pagefind if a build shows the file count is acceptable |
| ML | Python 3.12 managed with **uv**; NumPyro, LightGBM, scikit-learn, pandas; local only | Free; artifacts exported as JSON | PyMC |
| Testing | Vitest, Playwright + axe-core, Lighthouse CI | — | — |
| Tooling | pnpm workspaces, TypeScript strict, Biome | — | ESLint + Prettier |

**Spike in M1 (go/no-go for the primary stack):**
- Better Auth running on Workers + D1, with session reads in under 2 ms CPU;
- `/api/train/next` scoring 7,000 candidates at p99 CPU under 5 ms in `wrangler dev`;
- a deploy containing 7,500 static files.

If any of these fails, switch to the Hybrid fallback.

### 9.2 Repositories

- **`amc-problem-trainer` (code).** It can be public; the licence is the user's decision (§17-D5). It contains no problem text beyond the Tier O sample fixtures.
- **`trainer-content` (private).** Content YAML, review logs, source records, the MAA statistics extracts, and the rights-grant documents. It is mounted at `content/` as a git submodule. CI for the content repo runs in a private repository, inside the $12/month free Actions credit [notes: architecture_and_costs §9].
- **Attempt exports never enter any repository.** They live in `~/trainer-data/` on the maintainer's machine, encrypted at rest (BitLocker or FileVault).

### 9.3 Rendering strategy

| Content | Strategy | Why |
|---|---|---|
| Landing (signed-out), topic, exam overview, `/about/*`, `/problems/difficulty`, `/progress/sample` | Static HTML | Free to serve, crawlable |
| `/p/{slug}` | Static HTML: statement (Tier M/O) or `PointerCard`, choices, tags, badge, curve sparkline. **No answer and no solution.** One island handles answering. | About 7k pages, well under the 20k file cap |
| `/problems`, `/sessions/new` | Static shell plus an island that loads the sharded index | No database reads for browsing |
| `/train`, `/progress`, `/review`, `/bookmarks`, `/settings`, `/sessions/{id}` | Static shell plus an island that calls the API (signed in) or IndexedDB (local mode) | Per-user data only |
| `/api/*` | Worker endpoints, `Cache-Control: private, no-store` | Grading, state, selection |

Caching: hashed static assets get `public, max-age=31536000, immutable`. HTML gets `public, max-age=300, stale-while-revalidate=86400`. Diagrams are content-addressed (`/{sha256}.svg`) and immutable [notes: architecture_and_costs §7].

**Performance budget** (Lighthouse CI, mid-range mobile profile):
- LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms;
- JavaScript on `/p/*` ≤ 35 KB gzipped;
- the bank index for a single contest shard ≤ 60 KB gzipped (START).

### 9.4 Data flow

```
                 BUILD TIME (CI or maintainer laptop)
 content/ (private) ──► tools/import (normalize, checks C01–C16) ──► build/content.sqlite
        │                                                              │
        │   ml/artifacts/item_params_vN.json ◄── ml/ (Python, local) ◄─┤ (attempt export, local only)
        ▼                                                              ▼
 astro build ──► dist/ static HTML (+ idx/*.bin shards, search.json) ─► Workers static assets
            └──► worker bundle: answer keys + item params (binary) + core pkg ─► Worker
            └──► d1 seed/upsert (problem_public, solution_html, item_param)  ─► D1
            └──► approved derived diagrams ───────────────────────────────► R2 (assets.)

                 RUNTIME
 Browser ──GET static──► CDN (free)            Browser ──GET <img>──► assets. (R2, sandbox CSP)
 Browser ──/api/grade (anon)──► Worker (keys in bundle; 0 D1 reads, 0 writes)
 Browser ──/api/train/next──► Worker ─read user_state, review_item─► D1 ─► signed serve token
 Browser ──/api/attempt──► Worker ─verify token, grade, insert attempt, update user_state─► D1
 Local mode: same packages/core in browser; state in IndexedDB; grading via /api/grade
```

**Search and filtering without database row-read blowups** (the trap amctrainer.com fell into [report §8]):
- **Bank index.** Built once per content release as **binary shards**, one per contest family (`idx/v{hash}/amc8.bin`, `amc10.bin`, `amc12.bin`, `aime.bin`, `orig.bin`). Each record is fixed-width:
  - `u16 problem_idx`, `u16 year`, `u8 variant`, `u8 number`;
  - `u32 topic_bitmask` (18 topics), `u64 technique_bitmask` (44 techniques, room for 64);
  - `u8 D×20` (0–200), `u8 state`, `u8 flags` (diagram, tier, shared).
  
  That is about 24 bytes per record. Synopses and slugs live in a parallel `strings` JSON loaded with the shard. About 7k records come to roughly 170 KB of binary before compression (estimate).
- **Client filtering.** One linear pass over typed arrays, which takes under 5 ms for 7k rows on a mid-range phone (estimate; benchmark in M1). Facet counts are computed in the same pass, so counts and chips update live.
- **Personal status.** Merged from `user_state.status_blob`, a packed 2-bit-per-problem bitmap (about 2 KB for 7k problems), fetched once per session with an ETag and cached in IndexedDB. This costs **1 row read**, no matter how many problems the user has touched.
- **Text search.** `search.json` (synopsis, tag names, IDs) is loaded lazily on first focus of the search field and indexed with MiniSearch.
- **Server-side selection.** The Worker bundles the same binary item table plus the item parameters, so `/api/train/next` never queries problems in D1.

### 9.5 Grading on the server

- **Answer keys** live **inside the Worker bundle**, never in public static assets. They are regenerated per content release. Keeping them in the Worker module, rather than in public assets, follows the report's suggestion [notes: architecture_and_costs §6].
- **`POST /api/grade`** (anonymous, stateless):
  - body `{problem_id, response}` → `{correct, answer, has_solution}`;
  - rate limit of 30/min per IP, enforced with Cloudflare's Workers rate-limiting binding if available on Free (unverified), otherwise an in-isolate token bucket. The bucket is best-effort, and abuse only reveals answers that are public anyway [notes: architecture_and_costs §6].
- **`POST /api/attempt`** (signed in):
  - body `{serve_token?, problem_id, response, active_ms, hints_used, solution_viewed_before, self_error?, client_ts, idempotency_key}`;
  - in one D1 batch it inserts the attempt, updates `user_state` (θ, counters, status bit, recent-timestamp ring used for the per-user rate limit), and upserts `review_item` when needed;
  - returns `{correct, answer, solution_levels:[…], review:{box,due_at}, level_delta_band}`.
- **`GET /api/solution/{id}?level=1|2|3`:** returns hint and solution HTML only if an attempt exists, or with `reveal=1`, which records `revealed` in `user_state` and queues the problem for review.
- **Serve tokens.** `/api/train/next` returns `HMAC-SHA256(secret, user_id|problem_id|slot|template|pred_p|served_at)`. The attempt stores the verified slot, template and predicted P without a write at serve time. The cost is that served-but-abandoned items are not logged (§15 R-P4).

### 9.6 Authentication and sessions

- Better Auth with Google and GitHub providers.
- `mapProfileToUser` drops name and image, so we store the provider subject and email only.
- Session cookie: `__Host-` prefixed, HttpOnly, Secure, SameSite=Lax, 30-day rolling.
- Origin check on every state-changing request.
- **Age screen before account creation:** a birth-year select. Under 13 → local mode, and the year is not stored. 13 or older → an `age_attested_13plus = 1` flag only [report §6].
- **Admin.** There is no admin web UI in production. Content is managed through the repo. Moderation tasks (content flags) run as a CLI against D1 via wrangler with an API token kept in the maintainer's keychain.

### 9.7 ML pipeline (offline Python → exported artifacts)

```
pnpm data:export          # wrangler d1 export → incremental attempts since last cursor → ~/trainer-data/attempts_YYYYMMDD.parquet
uv run ml/calibrate.py    # joint 1PL model (§6.3) → ml/artifacts/item_params_v{run}.json + model_run row + report
uv run ml/predict_new.py  # LightGBM prior for prior-only items
uv run ml/eval/replay.py  # learner-model replay (§7.10) → ml/reports/replay_{date}.md
pnpm ml:publish           # validate artifact schema; diff vs live; upsert changed item_param rows; trigger content release
```

- **Artifacts** are JSON with `{problem_id, b, b_sd, c, d_display, d_sd, state, n_clean, has_official, median_log_t}` plus `scale_id` and `run_id`.
- **Publishing** fails if:
  - more than 5% of calibrated items move by more than 0.5 D in one run (START), unless forced with a written reason in the run log; or
  - the anchor drift exceeds 0.1 logit.
- **D1 write cost:** a full refresh of 7k rows uses 7% of one day's free write budget [report §8].

### 9.8 Local mode (under-13 and signed-out users)

- `packages/core` runs in the browser.
- State (θ, review items, attempts capped at the last 5,000, bookmarks, settings) lives in IndexedDB under a versioned schema.
- Grading goes through `/api/grade`, so answers stay off the client.
- Export and import use a JSON file, validated by a zod schema.
- Nothing is sent to the server except grade requests, which carry no identifier.
- A user who is 13 or older can convert local mode into an account; the history uploads in batches through `/api/import` (Phase 4).

---

## 10. Zero-cost deployment analysis

### 10.1 Free-tier limits used ([report §8], as of 2026-11-17; re-check before launch)

| Service | Limit we depend on |
|---|---|
| Workers Free | 100k dynamic requests/day; 10 ms CPU/request; 20,000 static files per version; static requests free and unlimited |
| D1 Free | 5M rows read/day; 100k rows written/day; 500 MB per database |
| R2 Free | 10 GB storage; 1M Class A and 10M Class B operations per month; free egress |
| GitHub Actions | Free on public repos; $12/month credit on private repos |
| Email | None in R1 (OAuth only) |

### 10.2 Capacity estimates (assumptions are START values, to be replaced with measured telemetry)

**Assumptions per signed-in daily active user (DAU):**
- 12 problems a day, in about 1.2 sessions.
- API calls: 12 `next` + 12 `attempt` + 2 session + 2 state + 4 solution/hint + 3 other ≈ **35 requests**.
- D1 reads: `next` ≈ 6 rows (user_state + due reviews) → 72; `attempt` ≈ 2 → 24; others ≈ 10. That is about **105 rows**.
- D1 writes: `attempt` ≈ 4 rows (attempt + index, user_state, sometimes review_item + index) → 48; plus about 4 for sessions and overrides. That is about **52 rows**. Whether D1 counts index writes as rows is unverified [notes: architecture_and_costs §3 gaps], so this is the conservative case.
- Storage: about 200 bytes per attempt row including its index.

| Resource | Per DAU | Free capacity | DAU supported |
|---|---|---|---|
| Worker requests | 35 | 100k/day | **≈ 2,850** |
| D1 reads | 105 | 5M/day | ≈ 47,000 |
| D1 writes | 52 | 100k/day | **≈ 1,900** (binding) |
| D1 storage | 12 × 200 B = 2.4 KB/day | 500 MB | 2.5M attempts: about **3.5 months at 2,000 DAU**, or about 2 years at 300 DAU |
| Static files | — | 20,000 | about 7.5k used (7k problem pages + about 300 exam pages + about 100 topic/about pages + assets and shards) |
| R2 | — | 10 GB | diagrams (about 30 KB each) are far below the limit |

Anonymous local-mode users cost about 12–15 grade requests per day, with no D1 use. Both kinds of user draw from the same request pool.

### 10.3 Upgrade thresholds

| Trigger (any one) | Action | Cost |
|---|---|---|
| D1 database > 400 MB; or writes > 80k/day on 3 days in a week; or requests > 80k/day on 3 days in a week; or static files > 18k; or an endpoint needs > 10 ms CPU | Workers Paid (includes D1 Paid: 10 GB per database, 25B reads and 50M writes per month) | **$5/month** [report §8] |
| Magic-link email added and > 100 emails/day | Resend Pro | $20/month (OAuth-only stays $0) |
| Past Workers Paid inclusions (10M requests/month) | Usage-based | Re-estimate at that point |

**Monitoring.**
- A daily scheduled script (`pnpm ops:usage`, run locally or from GitHub Actions with a read-only Cloudflare API token) records request, read, write and size numbers in `ops/usage.csv`.
- It alerts by GitHub issue at 70% of any limit (START).

### 10.4 Over-quota behavior (designed, not accidental)

- When Workers requests are exhausted, the route is set to fail closed for `/api/*` and the static site keeps serving.
- On a network error or a 1027, the client switches to **offline mode**:
  - attempts queue in IndexedDB with idempotency keys and sync after 00:00 UTC;
  - grading falls back to "Saved; will grade when online";
  - the Home banner explains what happened (§8.4.1).
- Retention: attempt logs of accounts inactive for 18 months are deleted (§12), which also bounds storage.

---

## 11. Database schema

There are two physical stores:
- **(A) Content and ML store:** `build/content.sqlite`, compiled from the private content repo at build time. The review UI and the check suite also use it. It is never deployed.
- **(B) Runtime store:** D1, which holds per-user rows plus a thin published mirror.

Three kinds of data are kept apart and never mixed in one table:
- **Original source:** `source_record`, immutable;
- **Normalized content:** `problem_content` and `solution`, versioned;
- **ML-generated metadata:** `difficulty_estimate`, `model_run`, `ml_tag_suggestion`.

All timestamps are ISO-8601 UTC text in (A) and integer epoch milliseconds in (B).

### 11.1 Content and ML store (SQLite DDL)

```sql
-- Identity -----------------------------------------------------------------
CREATE TABLE contest_exam (
  exam_id        TEXT PRIMARY KEY,                 -- 'amc10-2022a', 'aime-2023ii', 'orig-set-01'
  contest        TEXT NOT NULL CHECK (contest IN ('ajhsme','amc8','ahsme','amc10','amc12','aime','usajmo','usamo','original')),
  year           INTEGER,
  variant        TEXT NOT NULL DEFAULT '',         -- 'A','B','I','II',''
  n_problems     INTEGER NOT NULL,
  time_limit_s   INTEGER,                          -- 2400 (AMC 8), 4500 (AMC 10/12), 10800 (AIME)
  scoring_rule   TEXT NOT NULL CHECK (scoring_rule IN ('amc8_1_0','amc_6_1.5_0','aime_1_0','proof_7','none')),
  official_url   TEXT
);

CREATE TABLE problem (                              -- one row per distinct problem (AMC 10/12 shared → one row)
  problem_id     TEXT PRIMARY KEY,                 -- 'p_' + 10-char base32, stable forever
  origin         TEXT NOT NULL CHECK (origin IN ('maa','original')),
  tier           TEXT NOT NULL CHECK (tier IN ('P','M','O')),
  answer_format  TEXT NOT NULL CHECK (answer_format IN ('mc5','int_0_999','proof')),
  slug           TEXT NOT NULL UNIQUE,             -- 'amc10-2022a-14' (first slot) or 'o-0042'
  published      INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL
);

CREATE TABLE problem_slot (                         -- appearances on exams
  exam_id        TEXT NOT NULL REFERENCES contest_exam(exam_id),
  number         INTEGER NOT NULL,
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  PRIMARY KEY (exam_id, number)
);
CREATE INDEX problem_slot_problem ON problem_slot(problem_id);

-- Rights -------------------------------------------------------------------
CREATE TABLE rights_grant (
  rights_id      TEXT PRIMARY KEY,
  holder         TEXT NOT NULL,                    -- 'MAA', 'Trainer contributors', ...
  basis          TEXT NOT NULL CHECK (basis IN ('fact','maa_written_permission','own_cc_by_sa','contributor_cla','other_written')),
  scope_json     TEXT NOT NULL,                    -- {"contests":["amc10"],"years":[2000,2026],"layers":["statement","choices","diagram"],"commercial":false}
  document_ref   TEXT,                             -- path in content repo to the signed letter / email
  attribution_tpl TEXT NOT NULL,                   -- '{year} {contest} Problem #{n} © MAA. Used with permission.'
  granted_at     TEXT, expires_at TEXT, revoked_at TEXT
);
CREATE TABLE problem_rights (
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  layer          TEXT NOT NULL CHECK (layer IN ('metadata','statement','choices','diagram','solution','hint')),
  rights_id      TEXT NOT NULL REFERENCES rights_grant(rights_id),
  PRIMARY KEY (problem_id, layer)
);

-- Original source (immutable) ---------------------------------------------
CREATE TABLE source_record (
  source_id      TEXT PRIMARY KEY,                 -- sha256 of payload
  problem_id     TEXT REFERENCES problem(problem_id),
  source_kind    TEXT NOT NULL CHECK (source_kind IN ('maa_official_pdf','maa_supplied_file','official_answer_key','author_yaml','dataset_answer_column','maa_item_stats')),
  retrieved_from TEXT NOT NULL,                    -- URL, file path, or 'PDF p.3 bbox(x,y,w,h)'
  retrieved_at   TEXT NOT NULL,
  payload_path   TEXT NOT NULL,                    -- content-addressed file in content repo / private bucket
  sha256         TEXT NOT NULL,
  rights_id      TEXT REFERENCES rights_grant(rights_id),
  notes          TEXT
);  -- no UPDATE allowed (enforced by trigger)
CREATE TRIGGER source_record_immutable BEFORE UPDATE ON source_record BEGIN SELECT RAISE(ABORT,'immutable'); END;

-- Normalized content (versioned) ------------------------------------------
CREATE TABLE problem_content (
  content_id     TEXT PRIMARY KEY,
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  version        INTEGER NOT NULL,
  derived_from   TEXT NOT NULL REFERENCES source_record(source_id),
  processed_src  TEXT NOT NULL,                    -- LaTeX/Markdown with {{diagram:n}} anchors
  choices_json   TEXT,                             -- [{label,src}] ×5 for mc5
  transforms_json TEXT NOT NULL,                   -- ordered list of applied normalizations
  macros_version TEXT NOT NULL,
  renderer       TEXT NOT NULL,                    -- 'katex@0.19.1+dompurify@3.4.18'
  statement_html TEXT, choices_html_json TEXT,
  status         TEXT NOT NULL CHECK (status IN ('draft','checked','approved','withdrawn')),
  created_at     TEXT NOT NULL,
  UNIQUE (problem_id, version)
);
CREATE TABLE answer_key (
  problem_id     TEXT PRIMARY KEY REFERENCES problem(problem_id),
  answer_letter  TEXT CHECK (answer_letter IN ('A','B','C','D','E')),
  answer_int     INTEGER CHECK (answer_int BETWEEN 0 AND 999),
  accepted_alt_json TEXT,                          -- e.g. ["D","E"]
  official_source_id TEXT NOT NULL REFERENCES source_record(source_id),
  seed_source_id TEXT REFERENCES source_record(source_id),
  verified_by    TEXT NOT NULL, verified_at TEXT NOT NULL,
  CHECK ((answer_letter IS NULL) <> (answer_int IS NULL))
);
CREATE TABLE solution (
  solution_id    TEXT PRIMARY KEY,
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  level          INTEGER NOT NULL CHECK (level IN (1,2,3)),  -- 1 small hint, 2 big hint, 3 full solution
  author         TEXT NOT NULL, licence TEXT NOT NULL,
  src TEXT NOT NULL, html TEXT, version INTEGER NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('draft','approved','withdrawn'))
);
CREATE TABLE problem_meta (
  problem_id     TEXT PRIMARY KEY REFERENCES problem(problem_id),
  synopsis       TEXT NOT NULL CHECK (length(synopsis) <= 90),   -- our words; no numbers from the statement
  has_diagram    INTEGER NOT NULL, diagram_implied INTEGER NOT NULL,
  official_pointer_url TEXT, secondary_pointer_url TEXT
);

-- Diagrams -----------------------------------------------------------------
CREATE TABLE diagram (
  diagram_id     TEXT PRIMARY KEY,
  source_kind    TEXT NOT NULL CHECK (source_kind IN ('pdf_vector','pdf_raster','maa_file','asy','tikz','scan')),
  source_code    TEXT, source_sha256 TEXT,
  original_asset_sha256 TEXT NOT NULL,             -- immutable original (R2 private)
  original_mime  TEXT NOT NULL, original_w INTEGER, original_h INTEGER, original_dpi INTEGER,
  retrieved_from TEXT NOT NULL,
  not_to_scale   INTEGER, not_to_scale_evidence TEXT,
  alt_text       TEXT, long_description TEXT, alt_author TEXT, alt_reviewed_by TEXT,
  alt_gives_away_answer INTEGER,
  display_asset_sha256 TEXT,                        -- chosen approved asset (original or derived)
  validation_status TEXT NOT NULL CHECK (validation_status IN ('unreviewed','auto_pass','auto_fail','human_approved','rejected')),
  rights_id      TEXT REFERENCES rights_grant(rights_id)
);
CREATE TABLE diagram_asset (                        -- derived outputs
  asset_sha256   TEXT PRIMARY KEY,
  diagram_id     TEXT NOT NULL REFERENCES diagram(diagram_id),
  mime           TEXT NOT NULL, width INTEGER, height INTEGER, viewbox TEXT,
  method         TEXT NOT NULL CHECK (method IN ('original','compiled','extracted','human_redrawn')),  -- no 'traced', no 'ai'
  toolchain_json TEXT,                              -- {"asymptote":"3.16","texlive":"2026","dvisvgm":"3.x"}
  derived_from   TEXT NOT NULL,                     -- 'source_code' | original sha256
  created_at     TEXT NOT NULL
);
CREATE TABLE problem_diagram (
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  diagram_id     TEXT NOT NULL REFERENCES diagram(diagram_id),
  role           TEXT NOT NULL CHECK (role IN ('statement','choice_A','choice_B','choice_C','choice_D','choice_E','solution_1','solution_2','solution_3')),
  ord            INTEGER NOT NULL,
  anchor_token   TEXT NOT NULL,                     -- '{{diagram:1}}'
  PRIMARY KEY (problem_id, role, ord)
);

-- Verification & review ----------------------------------------------------
CREATE TABLE check_result (
  content_id     TEXT NOT NULL REFERENCES problem_content(content_id),
  check_id       TEXT NOT NULL,                     -- 'C01'..'C16'
  result         TEXT NOT NULL CHECK (result IN ('pass','warn','fail')),
  detail_json    TEXT, ack_by TEXT, ack_note TEXT, run_at TEXT NOT NULL,
  PRIMARY KEY (content_id, check_id, run_at)
);
CREATE TABLE review_decision (
  decision_id    TEXT PRIMARY KEY,
  content_id     TEXT REFERENCES problem_content(content_id),
  diagram_id     TEXT REFERENCES diagram(diagram_id),
  reviewer       TEXT NOT NULL,
  decision       TEXT NOT NULL CHECK (decision IN ('approve','reject','send_back','use_original_raster')),
  checks_hash    TEXT NOT NULL, note TEXT, decided_at TEXT NOT NULL
);

-- Taxonomy -----------------------------------------------------------------
CREATE TABLE tag (
  tag_id         TEXT PRIMARY KEY,                  -- 'cp.count', 'tech.stars_bars'
  kind           TEXT NOT NULL CHECK (kind IN ('domain','topic','technique')),
  parent_id      TEXT REFERENCES tag(tag_id),
  name           TEXT NOT NULL, definition TEXT NOT NULL, use_when TEXT,
  status         TEXT NOT NULL CHECK (status IN ('active','merged','retired')),
  merged_into    TEXT REFERENCES tag(tag_id)
);
CREATE TABLE problem_tag (                          -- human tags only
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  tag_id         TEXT NOT NULL REFERENCES tag(tag_id),
  role           TEXT NOT NULL CHECK (role IN ('primary','secondary')),
  tagger         TEXT NOT NULL, tagged_at TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (problem_id, tag_id, tagger)
);
CREATE TABLE tag_soft_prereq (from_tag TEXT, to_tag TEXT, author TEXT, PRIMARY KEY (from_tag, to_tag));

-- ML-generated metadata (separate) -----------------------------------------
CREATE TABLE scale_version (
  scale_id       TEXT PRIMARY KEY,                  -- 'v1'
  ref_population TEXT NOT NULL,                     -- 'US AMC 10 contest-day takers, pooled stats years'
  knots_json     TEXT NOT NULL,                     -- [{"group":"amc8_1_5","D":0.75,"b":...},...]
  frozen_at      TEXT
);
CREATE TABLE difficulty_observation (               -- raw external/empirical signals
  obs_id         TEXT PRIMARY KEY,
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  source         TEXT NOT NULL CHECK (source IN ('maa_pct_correct','aops_position_group','site_clean_first','author_estimate','mohs','omni_math','expert_pairwise')),
  value          REAL NOT NULL, n INTEGER, population TEXT, year INTEGER,
  omit_rate      REAL, provenance TEXT NOT NULL, licence_note TEXT
);
CREATE TABLE model_run (
  run_id         TEXT PRIMARY KEY,
  kind           TEXT NOT NULL CHECK (kind IN ('calibration','new_item_prior','learner_replay','tag_suggest')),
  code_commit    TEXT NOT NULL, data_snapshot TEXT NOT NULL,
  params_json    TEXT NOT NULL, metrics_json TEXT, scale_id TEXT REFERENCES scale_version(scale_id),
  created_at     TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE difficulty_estimate (
  problem_id     TEXT NOT NULL REFERENCES problem(problem_id),
  run_id         TEXT NOT NULL REFERENCES model_run(run_id),
  b_mean REAL NOT NULL, b_sd REAL NOT NULL, guess_c REAL NOT NULL,
  d_display REAL NOT NULL, d_sd REAL NOT NULL,
  state          TEXT NOT NULL CHECK (state IN ('prior_only','provisional','calibrated')),
  n_clean INTEGER NOT NULL, has_official INTEGER NOT NULL, median_log_t REAL,
  PRIMARY KEY (problem_id, run_id)
);
CREATE TABLE ml_tag_suggestion (                    -- never auto-applied
  problem_id TEXT, tag_id TEXT, run_id TEXT, score REAL, PRIMARY KEY (problem_id, tag_id, run_id)
);
```

### 11.2 Runtime store (D1 DDL; Drizzle schema in `packages/db/src/schema.ts`)

Better Auth owns its tables (`user`, `session`, `account`, `verification`) under its D1 adapter. Our tables reference `user.id`.

```sql
CREATE TABLE user_profile (
  user_id            TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  age_attested_13plus INTEGER NOT NULL CHECK (age_attested_13plus = 1),
  self_level         TEXT,                    -- enum from §7.7
  goal_contest TEXT, goal_target TEXT, goal_date TEXT,
  preset             TEXT NOT NULL DEFAULT 'standard' CHECK (preset IN ('easier','standard','challenge')),
  explain_level      TEXT NOT NULL DEFAULT 'full' CHECK (explain_level IN ('full','brief','off')),
  adaptive_enabled   INTEGER NOT NULL DEFAULT 1,
  show_difficulty_pre INTEGER NOT NULL DEFAULT 0,
  shortcuts_enabled  INTEGER NOT NULL DEFAULT 1,
  research_consent   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, last_active_at INTEGER NOT NULL
);

CREATE TABLE problem_public (                 -- thin mirror for validation/joins; refreshed per release
  problem_id TEXT PRIMARY KEY, slug TEXT NOT NULL, contest TEXT NOT NULL, year INTEGER, variant TEXT,
  number INTEGER, answer_format TEXT NOT NULL, tier TEXT NOT NULL, release_id TEXT NOT NULL
);
CREATE TABLE solution_html (                  -- hints/solutions served only after attempt or reveal
  problem_id TEXT NOT NULL, level INTEGER NOT NULL, html TEXT NOT NULL, release_id TEXT NOT NULL,
  PRIMARY KEY (problem_id, level)
);

CREATE TABLE user_state (                     -- ONE row per user: read 1 / write 1 per attempt
  user_id        TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
  model_version  TEXT NOT NULL,               -- 'elo-topics-1'
  theta_json     TEXT NOT NULL,               -- {"g":[θ,sd,n],"t":{"cp.count":[θ,sd,n],...},"tech":{"tech.pie":[att,miss,last]},...}
  status_blob    BLOB NOT NULL,               -- 2 bits × problem_idx: 0 none,1 attempted,2 solved,3 missed (+revealed set in json)
  status_version INTEGER NOT NULL,
  recent_ts_json TEXT NOT NULL,               -- ring of last 60 submit timestamps (per-user rate limit)
  updated_at     INTEGER NOT NULL
);

CREATE TABLE practice_session (
  session_id   TEXT PRIMARY KEY,              -- ULID
  user_id      TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('adaptive','custom','exam','review','placement')),
  spec_json    TEXT NOT NULL,                 -- filters / preset / slot plan / seed
  timed INTEGER NOT NULL, time_limit_s INTEGER,
  started_at INTEGER NOT NULL, ended_at INTEGER,
  n_served INTEGER NOT NULL DEFAULT 0, n_correct INTEGER NOT NULL DEFAULT 0, score REAL
);
CREATE INDEX practice_session_user ON practice_session(user_id, started_at);

CREATE TABLE attempt (
  attempt_id     INTEGER PRIMARY KEY AUTOINCREMENT,   -- monotonic cursor for incremental export
  user_id        TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id     TEXT NOT NULL,
  session_id     TEXT,
  seq            INTEGER,                      -- position in session
  slot           TEXT CHECK (slot IN ('core','stretch','review','placement','custom','exam')),
  template_id    TEXT,                         -- 'T1'..'T8' shown (null if none/off)
  predicted_p    REAL,                         -- from signed serve token
  response       TEXT,                         -- 'C' or '042' or null
  outcome        TEXT NOT NULL CHECK (outcome IN ('correct','wrong','skip','timeout','revealed','too_hard','too_easy')),
  hints_used     INTEGER NOT NULL DEFAULT 0,
  solution_viewed_before INTEGER NOT NULL DEFAULT 0,
  active_ms      INTEGER,
  is_first       INTEGER NOT NULL,             -- first ever attempt by this user on this problem
  is_clean       INTEGER NOT NULL,             -- eligible for item calibration (§6.3)
  self_error     TEXT CHECK (self_error IN ('slip','misread','method','time','guess')),
  arm            TEXT,                         -- experiment arm at time of attempt
  scale_id TEXT NOT NULL, model_version TEXT NOT NULL, release_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  client_ts INTEGER, created_at INTEGER NOT NULL,
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX attempt_user_time ON attempt(user_id, created_at);
-- deliberately no index on problem_id: calibration reads via incremental export by attempt_id

CREATE TABLE review_item (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  box INTEGER NOT NULL CHECK (box BETWEEN 1 AND 5),   -- 5 = retired
  due_at INTEGER NOT NULL, reason TEXT NOT NULL CHECK (reason IN ('wrong','skip','hint','revealed')),
  last_outcome TEXT, updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
);
CREATE INDEX review_due ON review_item(user_id, due_at);

CREATE TABLE bookmark (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL, note TEXT CHECK (length(note) <= 500), created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, problem_id)
);

CREATE TABLE override_event (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('too_hard','too_easy','not_topic','remove_review','adaptive_off','adaptive_on','preset_change','level_reset')),
  problem_id TEXT, tag_id TEXT, template_id TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX override_user ON override_event(user_id, created_at);

CREATE TABLE experiment_assignment (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  experiment_id TEXT NOT NULL, arm TEXT NOT NULL, stratum TEXT, assigned_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, experiment_id)
);

CREATE TABLE content_flag (                   -- "report a problem" (wrong key, render, diagram, rights)
  flag_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  problem_id TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('wrong_key','render','diagram','typo','rights','other')),
  note TEXT CHECK (length(note) <= 1000), status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL
);

CREATE TABLE rate_bucket (                    -- auth & flag endpoints only (attempt limit lives in user_state)
  bucket_key TEXT PRIMARY KEY, tokens REAL NOT NULL, refilled_at INTEGER NOT NULL
);

CREATE TABLE data_request_log (               -- audit of export/delete (no PII after deletion)
  request_id TEXT PRIMARY KEY, user_hash TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('export','delete')),
  completed_at INTEGER NOT NULL
);
```

**Item parameters** do not live in D1. They are bundled into the Worker per release: a binary `item_params.bin` with b, b_sd, c, median_log_t, indexed by `problem_idx`. That avoids per-request reads, and the weekly refresh redeploys anyway.

**Relationships:**
- `problem 1—n problem_slot`, `1—n problem_content`, `1—1 answer_key`, `1—n solution`, `n—m tag` (via `problem_tag`), `n—m diagram` (via `problem_diagram`), `1—n difficulty_estimate`.
- `user 1—1 user_profile`, `1—1 user_state`, `1—n attempt`, `1—n review_item`, `1—n bookmark`, `1—n practice_session`.

---

## 12. Security and privacy

### 12.1 Threats and controls

| Area | Control |
|---|---|
| Answer secrecy and stats integrity | Keys live in the Worker bundle; solutions in D1. Neither ships in static assets. Grading happens on the server. Hashed keys on the client are explicitly rejected (5 letters or 1,000 integers can be brute-forced instantly) [report §8] |
| AuthZ | Every query takes `user_id` from the verified session, never from the request body. A unit test enumerates every route and asserts this (AT-M2) |
| Sessions/CSRF | `__Host-` HttpOnly, Secure, SameSite=Lax cookies; Origin check on all POST/PUT/DELETE; Better Auth CSRF protection |
| Rate limiting | Attempts: 60/min and 2,000/day per user, enforced through `user_state.recent_ts_json` at no extra write. Grade: 30/min per IP, best effort. Auth: 5/min per IP, using the `rate_bucket` table in D1. KV Free allows only 1,000 writes/day, so it is not used for counters [report §8] |
| LaTeX | Rendered only at build time. `trust:false`, finite `maxExpand`/`maxSize`, a frozen macro table, `globalGroup:false`, error messages escaped in the review UI, input capped at 8 KB per formula and 64 KB per problem (START) [report §4] |
| HTML | DOMPurify 3.4.x on the latest jsdom with a KaTeX allow-list tested against real KaTeX output; nothing changes after sanitizing; Markdown with raw HTML disabled; math tokenized before Markdown parsing [notes: latex_and_diagrams §Q5] |
| SVG | Sanitized at import, served only via `<img>` from `assets.` with `image/svg+xml`, `nosniff` and `default-src 'none'; sandbox` CSP. Never inlined |
| Asymptote/TeX | Sandboxed container: no network, read-only FS, CPU, memory and time limits, `-safe` |
| Site CSP | `default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self'; img-src 'self' https://assets.<domain>; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`. No `unsafe-eval`, which build-time KaTeX makes possible [report §8]. Trusted Types where supported |
| Supply chain | Exact pinned versions; `pnpm audit` in CI; Renovate PRs that re-run snapshot test C15 |
| Secrets | `wrangler secret` only (HMAC key, OAuth secrets); never in the repo; rotated every 6 months (START) |
| Data exports | Attempt exports are kept off-repo and encrypted at rest, with pseudonymous user IDs replaced by per-export salted hashes before analysis |

### 12.2 Minors and COPPA basics (not legal advice; counsel review is a launch gate)

**FACT.** The amended COPPA Rule has been enforceable since 22 April 2026. It requires:
- a written retention policy with a deletion timeframe that is not indefinite;
- a written information security program;
- separate parental consent before sharing children's data with third parties.

A site built for AMC 8 students may be treated as "directed to children" whatever its age gate says [report §6; notes: architecture_and_costs §6].

**Posture (PROPOSAL):**
1. **Under 13 → local mode only.** No account, no persistent identifier, no analytics. The only server contact is a stateless grade request. We aim to collect no personal information from children. Counsel must confirm that IP addresses in transient request logs do not change this. Workers request logs are not persisted by us.
2. **13+ accounts:** OAuth subject ID and email only. No name, school, birthdate or avatar. Pseudonymous IDs in all analytics and exports.
3. **No third parties** that receive user data: no ads, no third-party trackers or analytics, no chat widgets, no embedded video players that set cookies. Fonts are self-hosted.
4. **Nothing public by default.** No public profiles and no leaderboards.
5. **No pressure mechanics.** No streaks, no loss-framed notifications, and no email at all in R1.
6. **Export:** `/settings` → *Download my data* returns JSON covering profile, attempts, reviews, bookmarks, sessions, overrides and experiment assignment.
7. **Delete:** *Delete my account* hard-deletes every user row in one D1 batch (cascades from `user`) and writes a hashed audit row to `data_request_log`. The UI states that anonymized attempts already included in a published calibration run cannot be extracted from model parameters. Counsel to confirm.
8. **Retention policy** (published in the privacy notice):
   - attempt and session rows of accounts inactive for **18 months** are deleted;
   - accounts inactive for **24 months** are deleted after a notice is shown at sign-in (START values; counsel to confirm).
9. **Experiments:** A/B testing is described in the privacy notice. Participation in *published research* requires opt-in (`research_consent`), and ethics/IRB review comes before publication [report §6].
10. **Written security program** at `docs/security/program.md`, required before public launch.
11. **Verifiable parental consent accounts** for under-13 users are out of scope until §17-D9 is decided.

Non-US users (GDPR, UK Age Appropriate Design Code) were not researched [notes: adaptive_training §8 gaps]. That gap is in the risk register.

---

## 13. MVP specification (Release 1)

### 13.1 R1 does

| Area | Included |
|---|---|
| Content | All AMC 8 / AJHSME, AMC 10, AMC 12 / AHSME and AIME exams for which we hold verified official answer keys, in **Tier P**. Plus the **Tier O starter set** (size per §17-D6). Tier M only if MAA permission has arrived *and* Phase 5 is done |
| Metadata | Human topic and technique tags (10% double-tagged), synopses, pointer URLs, shared AMC 10/12 mapping |
| Difficulty | Scale v1. AMC items carry `prior_only` → `provisional` → `calibrated` states. MAA-statistics anchoring is in place if the statistics extraction and §17-D1b clear. The curve appears everywhere (§6.8) |
| Pages | All nine core pages (§8.4) plus the about pages, the sample dashboard and the exam overview |
| Practice | Train (adaptive v1 with overrides and the random-at-difficulty option), Build (custom sets, shareable URLs, timer, AMC/AIME scoring), Exam answer-sheet mode, Review (Leitner), Bookmarks |
| Explanations | Templates T1–T8 with evidence gates; `/about/training` |
| Accounts | Google and GitHub OAuth for 13+; local mode for under-13 and signed-out users, with file export/import |
| Data | Logging of all attempt fields; incremental export; weekly calibration; offline replay report |
| Privacy | Export, delete, retention job, privacy notice reviewed by counsel |
| Accessibility | WCAG 2.2 AA checklist (§8.8), axe-clean, manual screen-reader pass |
| Ops | Cloudflare Free deployment, usage monitor, takedown runbook, offline queue |

### 13.2 R1 does not

- Publish MAA problem text without written permission. AoPS solutions, AoPS-hosted `[asy]` code and any scraped text are never published.
- Offer USAJMO, USAMO or other olympiads, proof records, or MOHS labels.
- Show our own hints or solutions for MAA problems. The hint ladder applies to Tier O only; Tier M solutions come with permission.
- Use passwords, magic links or email of any kind.
- Offer parent-consented under-13 accounts, teacher or class features, or sharing of progress.
- Run the randomized experiment. Assignment infrastructure ships, but the experiment starts in Phase 6 after pre-registration.
- Show distractor "common mistake" notes, prerequisite suggestions, technique-level θ or qualification-odds displays.
- Offer a MathJax accessible-math mode, a PDF/print handout builder (Phase 6), Spanish or Chinese localization, or a native app.
- Use any LLM features in the product.

### 13.3 Release 1 exit criteria

- Every §8.4 page passes its acceptance tests (§14) on Chrome, Firefox and Safari, at 375 px and at 1280 px.
- 0 axe violations. Lighthouse mobile LCP ≤ 2.5 s on `/p/*` and `/problems`.
- 100% of published records pass the publish gate. 0 answer-key disagreements are open.
- The replay report exists and shows Elo + topics vs baselines (whatever the result). Scale v1 is frozen, or the site is explicitly labeled "all difficulties provisional".
- Counsel has reviewed the privacy notice and COPPA posture. The written security program exists.
- The takedown runbook has been dry-run end to end in under 4 hours.

---

## 14. Implementation roadmap

| Phase | Goal | Depends on | Milestone and acceptance criteria | Testing |
|---|---|---|---|---|
| **0. Decisions and rights** (week 1) | Settle §17; draft the MAA request; the user sends it | — | §17 decisions D1–D6 answered or defaulted; request sent (by the user); private content repo created | — |
| **1. Walking skeleton** (weeks 1–3) | Repo, tokens, one pipeline pass end to end, grading, deploy | 0 | **M1** (§16): AT-M1-01…12 pass | Vitest, Playwright, axe, Lighthouse CI |
| **2. Metadata bank + accounts** (weeks 4–8) | Tier P for all contests, tags, prior difficulty, bank, problem pages, Build, exam answer-sheet mode, OAuth, attempts logging, random-at-difficulty baseline | 1 | **M2:** answer keys for every exam verified (C11 = 0 fails); pilot of 3 contest-years double-tagged with κ reported; `/problems` filters 7k records with p95 filter time < 16 ms on a mid-range Android device; authZ route test passes; attempt export works | Property tests on filters; authZ enumeration test; load test of 50 req/s on `wrangler dev` |
| **3. Full-text pipeline** (weeks 6–10, parallel with 2) | Tier O authoring, KaTeX render, Asymptote sandbox, review UI, publish gate | 1 | **M3:** starter Tier O set published; C01–C16 implemented, each with a failing fixture; review UI round-trip; takedown dry run | Fixture corpus of known-bad records (one per check); snapshot tests |
| **4. Learner model + adaptive v1** (weeks 9–14) | `packages/core` model, selector, review ladder, explanations, overrides, Progress/Review/Bookmarks/Settings, local mode | 2 (attempt data), 3 | **M4:** deterministic selector tests (seeded); every template gate unit-tested at threshold ±1; local-mode parity test (browser and Worker produce identical picks for the same state and seed); replay harness running on synthetic data | Simulation with synthetic learners (true θ known) checks that θ recovery correlates > 0.7 after 15 answers (START; Pelánek reports 0.8 at about 10 [report §5]) |
| **5. Calibration v1** (weeks 12–18) | MAA statistics extraction (numbers), joint model, scale v1, confidence states, new-item prior | 2, plus at least 4 weeks of attempts | **M5:** evaluation report (§6.7) with baseline comparison; v1 frozen or explicitly deferred; anchor-drift alarm tested | Held-out splits; coverage checks |
| **6. Public beta (R1)** (weeks 18–22) | Counsel review, security program, a11y audit, launch; pre-register the experiment | 4, 5 | **R1** exit criteria (§13.3) | Manual screen-reader pass; cross-browser matrix |
| **7. Learning study + polish** (months 6–9) | B0 vs T experiment, distractor notes, print handouts, prerequisite-suggestion test | 6, enough users (§7.10 power) | Pre-registered analysis published, whatever the result | Pre-registration |
| **8. Tier M import** (when permitted) | MAA content through the full pipeline | Permission and Phase 3 | All Tier M records published pass the gate; attribution verified | Second-reviewer rule |
| **9. Olympiad phase** | USAJMO/USAMO proof records, self-assessment rubric, expert pairwise difficulty, MOHS only with permission | 3, 5, rights | Proof records render (long `aligned` blocks at 375 px); rubric UX tested with 5 students | Usability sessions |

**Critical path:** Phase 0 rights decision → M1 → M2 (attempt logging) → 4 weeks of data → Phase 5 calibration → R1.

**Parallel:** Phase 3 alongside Phase 2; original-problem authoring is continuous from Phase 1.

---

## 15. Risk register

Likelihood and impact use H/M/L.

| ID | Category | Risk | L | I | Mitigation | Trigger / owner |
|---|---|---|---|---|---|---|
| R-L1 | Licensing | MAA declines or doesn't answer, so there is no Tier M | M | M | Tier P plus Tier O product designed as the default (§4.4); calibration uses statistics as numbers | No answer by end of Phase 2 → proceed without; user |
| R-L2 | Licensing | Takedown or complaint about pointer metadata, synopses or AoPS links | L | M | Synopses written in our own words with no copied numbers; kill switch under 4 h; rights fields on every layer | Notice → runbook; maintainer |
| R-L3 | Licensing | Use of MAA item statistics or E2H labels is contested | L | M | Ask MAA explicitly (§17-D1b); keep statistics private; the scale can be refit without them | MAA reply |
| R-L4 | Licensing | AGPL or unlicensed code copied by accident from competitor repos | L | M | Study only; no copying; licence check in PR template | PR review |
| R-D1 | Data quality | Seed answer keys wrong (unaudited datasets [notes: datasets_and_licensing §Q1 gaps]) | M | H | Official-key verification (C11) blocks publication; user "wrong key" flag | Any flag → re-verify within 48 h |
| R-D2 | Data quality | Shared AMC 10/12 mapping errors corrupt the linking | M | M | Two-person curation; model diagnostics on anchor residuals | Residual > 2 SD |
| R-D3 | Data quality | Topic tags unreliable (κ < 0.6) | M | M | Double tagging, merging, technique counts only until stable | κ report each phase |
| R-M1 | Math accuracy | KaTeX renders a different expression than the source (normalization bug) | L | H | C16 round-trip guard; no automatic brace edits; snapshot regression | C15/C16 fail |
| R-M2 | Math accuracy | Diagram fidelity loss on a human redraw | M | H | Allowed only as `human_redrawn` with C07, C08 and two reviewers; the original stays the default | Reviewer reject rate |
| R-M3 | Math accuracy | Original problems with wrong answers or ambiguity | M | H | Blind second solve; user flags; withdraw on dispute | Any dispute |
| R-C1 | Calibration | Too few site attempts to move AMC items off prior-only | H | M | MAA anchors; honest badges; hierarchical prior; recruit beta testers | % calibrated < 10% at R1 |
| R-C2 | Calibration | AIME weakly linked (no shared items) | H | M | Provisional-at-best rule; common-person linking; truncated prior | Coverage miss on AIME fold |
| R-C3 | Calibration | Elo variance inflation or drift | M | M | No online item updates; weekly refit; anchor-drift alarm (0.1 logit) | Alarm |
| R-C4 | Calibration | Scale anchors land outside the sanity bands | M | M | Investigate before freezing; ship "all provisional" if needed | v1 gate |
| R-A1 | Adaptive | Selector feels worse than random to users | M | H | Random-at-difficulty opt-out; override telemetry; target-rate tuning | Override rate > 25% |
| R-A2 | Adaptive | Explanations misleading at low counts | M | M | Evidence gates; coarse wording; unit tests at thresholds | Any user report |
| R-A3 | Adaptive | Experiment underpowered | H | M | Within-subject design, ANCOVA, honest reporting | Power check before launch |
| R-P1 | Performance | D1 write or storage cap hit sooner than estimated (index-write accounting) | M | M | Measure in M2; one-row user_state; $5 upgrade ready; offline queue | 70% alerts |
| R-P2 | Performance | Worker CPU > 10 ms on cold start (index parse) | M | M | Binary index; benchmark in the M1 spike; Paid fallback | Spike result |
| R-P3 | Performance | Static file cap (20k) exceeded | L | M | MiniSearch instead of Pagefind; diagrams in R2; count asserted in CI | > 18k files |
| R-P4 | Product/data | Served-but-abandoned items not logged (serve tokens) | M | L | Accept for R1; add an optional batched `served` beacon if exposure analysis needs it | Phase 7 analysis needs |
| R-S1 | Security | XSS through imported LaTeX or SVG | L | H | Build-time render, DOMPurify, sandboxed SVG, CSP, C13 | Any C13 hit |
| R-S2 | Security | Account takeover through OAuth misconfiguration | L | H | Better Auth defaults, `__Host-` cookies, Origin checks, a security review before launch | Pre-launch review |
| R-S3 | Privacy | Site judged directed to children; COPPA exposure | M | H | Local mode for under-13, data minimization, counsel review as a launch gate | Counsel opinion |
| R-S4 | Privacy | Non-US privacy law gaps (GDPR, UK AADC) | M | M | Data minimization helps; research before marketing outside the US | Traffic from EU/UK > 10% |
| R-X1 | Product | Pointer-mode friction drives users away | H | M | Side-by-side tips; answer-sheet mode; Tier O growth; MAA permission | Pointer-problem abandonment > 2× Tier O |
| R-X2 | Product | LIVE adds search, review and adaptivity, removing our gap | M | M | Compete on calibration transparency, explanations, accessibility, openness | Monitor quarterly |
| R-X3 | Product | Single-maintainer bus factor | H | M | Docs, runbooks, simple stack, everything reproducible from the repos | — |
| R-X4 | Platform | Free-tier terms or limits change (Cloudflare, Better Auth ownership changes [report §8]) | M | M | Drizzle keeps Postgres open; hybrid fallback documented | Pricing-page diff check monthly |

---

## 16. First implementation milestone (M1: walking skeleton)

**Goal:** prove the full chain end to end on a tiny dataset:
- content YAML → checks → KaTeX/DOMPurify → static page with a diagram → pointer page → server grading → D1 migration;
- the design tokens and `DifficultyCurve`;
- the stack spike (§9.1).

No accounts and no adaptive logic yet.

**M1 fixture data:**
- (a) **Two Tier P exams** (one AMC 10 and one AIME, years chosen by the user) whose answer keys the maintainer enters by hand from the official MAA answer key. Synopses and tags are written by us.
- (b) **Three Tier O original problems** written for the fixture, one with an Asymptote diagram and one AIME-format.
- (c) **One deliberately bad record per check** C01–C16 under `fixtures/bad/`.

### 16.1 Repo layout

```
amc-problem-trainer/
├─ package.json                  # pnpm workspaces; scripts below
├─ pnpm-workspace.yaml
├─ biome.json  tsconfig.base.json  .nvmrc  .editorconfig
├─ apps/
│  └─ web/                       # Astro site + API endpoints (one Worker)
│     ├─ astro.config.mjs        # output: 'static', adapter: @astrojs/cloudflare, preact()
│     ├─ wrangler.jsonc          # D1 binding DB, R2 binding ASSETS, vars, compatibility_date
│     ├─ src/
│     │  ├─ styles/tokens.css    # §8.6–8.7 tokens (light/dark), fonts
│     │  ├─ styles/base.css      # reset, typography, focus
│     │  ├─ layouts/Base.astro   # top bar / bottom tabs, skip link, theme
│     │  ├─ components/          # DifficultyBadge.astro, ConfidenceTag.astro, DifficultyCurve.astro,
│     │  │                       # ProblemStatement.astro, PointerCard.astro, AttributionLine.astro
│     │  ├─ islands/             # AnswerBox.tsx (ChoiceList + AimeInput + ResultPanel), BankFilter.tsx
│     │  ├─ pages/
│     │  │  ├─ index.astro
│     │  │  ├─ problems/index.astro
│     │  │  ├─ p/[slug].astro    # getStaticPaths from build/content.sqlite
│     │  │  ├─ about/difficulty.astro
│     │  │  └─ api/grade.ts      # export const prerender = false
│     │  └─ lib/keys.generated.ts   # answer keys (git-ignored; generated at build)
│     └─ public/fonts/           # self-hosted woff2 (Plex Sans/Mono, Source Serif 4, KaTeX)
├─ packages/
│  ├─ core/                      # pure TS, no DOM, no Node APIs
│  │  └─ src/{config/defaults.ts, difficulty/scale.ts, difficulty/state.ts, grading.ts, index.ts}
│  ├─ content-schema/            # zod schemas for problem YAML, diagram, rights
│  ├─ render/                    # katex+dompurify wrapper, macros.v1.json, checks/C01..C16.ts
│  └─ db/                        # drizzle schema (§11.2 subset), migrations/0001_init.sql
├─ tools/
│  ├─ import/                    # cli.ts: build-content, check, keys; normalize.ts
│  ├─ asy-sandbox/               # Dockerfile (Asymptote 3.16, TeX Live, dvisvgm), run.sh
│  └─ index-builder/             # binary shard + search.json writer
├─ fixtures/
│  ├─ content/                   # 2 Tier P exams, 3 Tier O problems, rights grants
│  └─ bad/                       # C01..C16 failing records
├─ ml/                           # pyproject.toml (uv), placeholder calibrate.py (prior-only from position table)
├─ e2e/                          # Playwright specs + axe
├─ docs/
│  ├─ blueprint/initial_proposal.md
│  ├─ rights/maa_request_draft.md
│  └─ runbooks/{takedown.md, release.md}
└─ .github/workflows/ci.yml      # install, lint, typecheck, unit, check:content, build, e2e, lighthouse
```

`content/` (the private submodule) is absent in M1. The build reads `CONTENT_DIR`, which defaults to `fixtures/content`.

### 16.2 Commands

```bash
pnpm install
pnpm content:build        # tools/import → build/content.sqlite (+ keys.generated.ts, idx shards, search.json)
pnpm check:content        # runs C01–C16 on CONTENT_DIR; exits 1 on any fail
pnpm check:fixtures-bad   # asserts each fixtures/bad/Cxx record fails exactly check Cxx
pnpm asy:render           # docker run tools/asy-sandbox on diagrams with source_code
pnpm db:migrate:local     # wrangler d1 migrations apply DB --local
pnpm dev                  # astro dev (with wrangler platform proxy)
pnpm build                # content:build + astro build; asserts static file count < 18,000
pnpm preview              # wrangler dev on dist
pnpm test                 # vitest (packages/*)
pnpm e2e                  # playwright against preview, incl. axe
pnpm lhci                 # lighthouse CI, mobile profile
pnpm bench:worker         # CPU benchmark for /api/grade and a 7k-candidate scoring stub
pnpm deploy:preview       # wrangler deploy --env preview (manual; requires user's Cloudflare account)
```

### 16.3 Acceptance tests (all must pass to close M1)

| ID | Test | Pass condition |
|---|---|---|
| AT-M1-01 | `pnpm check:fixtures-bad` | Each of the 16 bad fixtures fails its own check and no other fail-level check |
| AT-M1-02 | `pnpm check:content` on good fixtures | 0 fails |
| AT-M1-03 | Static output scan | No answer letter or integer, and no solution text, for any problem appears in `dist/**` (grep test using the generated key list); `keys.generated.ts` is absent from `dist/` |
| AT-M1-04 | Grading E2E | On `/p/amc10-<fixture>-1`: choosing the correct letter shows "Correct" via the live region; a wrong letter shows "Incorrect. The answer is X." AIME input accepts "7" and "007" as the same answer |
| AT-M1-05 | Diagram E2E | The Tier O problem with a diagram renders `<img>` with non-empty alt text from `assets.` (local R2 emulation); the response has `Content-Type: image/svg+xml`, `nosniff` and a sandbox CSP; the problem is blocked from the build if its diagram is set to `unreviewed` |
| AT-M1-06 | Accessibility | axe-core reports 0 violations on `/`, `/problems`, `/p/*` (one of each tier) and `/about/difficulty`, in light and dark themes |
| AT-M1-07 | Contrast tokens | A unit test computes WCAG ratios for every text token pair in §8.6 and for the ramp label colors; all meet the stated minimums |
| AT-M1-08 | Responsive | At 375 × 812 and 320 × 640: `document.scrollingElement.scrollWidth === innerWidth` on all pages; the sticky ActionBar never covers the focused element (Tab through `/p/*`) |
| AT-M1-09 | Typography bake-off | Screenshots of the 3 Tier O problems in Source Serif 4 vs Plex Sans at 1.0/1.1/1.21em KaTeX scale go into `docs/design/bakeoff/`; the user picks one (records a decision) |
| AT-M1-10 | Bank filter | `/problems?c=aime&n=1-5` shows the correct count from the fixture; changing a facet updates the URL and count without reload; Back restores the prior state |
| AT-M1-11 | Stack spike | `pnpm bench:worker`: `/api/grade` p99 CPU < 2 ms; the scoring stub over 7,000 synthetic candidates p99 < 5 ms; Better Auth hello-world session read on D1 < 2 ms CPU (spike branch acceptable) |
| AT-M1-12 | Performance | Lighthouse mobile on `/p/*`: LCP ≤ 2.5 s, CLS ≤ 0.1, JavaScript ≤ 35 KB gzipped |

The M1 deliverables also include `docs/rights/maa_request_draft.md`, ready for the user, and `docs/runbooks/takedown.md`.

---

## 17. Open decisions for the user

The four identifications (LIVE, amctrainer.com, Trivial, jamiemill/layers-skills) are **resolved** and are not repeated here. For each decision below, the **default** applies if no answer arrives by the end of Phase 0.

| ID | Decision | Options | Default / recommendation | Affects |
|---|---|---|---|---|
| **D1** | Request MAA permission? | (a) yes, now; (b) later; (c) never, Tier P + O only; (d) fair-use republication without permission (not recommended) | **(a)**. The user edits and sends `docs/rights/maa_request_draft.md`; Tier P + O is the fallback regardless | §4, §13, Phase 8 |
| D1b | Ask MAA about using archived item statistics for calibration? | yes / no | **Yes**, in the same email; until answered, use them internally, never redistributed | §6.3 |
| D1c | Ask AoPS (or MAA) about using AoPS-hosted `[asy]` source for diagrams? | yes / no | **No** for R1; revisit only if Tier M arrives without source files | §5.2 |
| D1d | May the maintainer run local-only text similarity on lawfully obtained official booklets to *suggest* AMC 10/12 shared pairs and duplicates (never published)? | yes / no | **No** until counsel weighs in; curate manually | §6.3 |
| **D2** | Commercial intent: free forever, donations, ads, paid tier, or a company? | — | **Free, ad-free, non-commercial at launch.** This strengthens the MAA pitch and fair-use posture, and keeps the Vercel fallback possible; Cloudflare allows commercial use either way [report §8] | §4.4, §9.1 |
| D3 | Engage counsel (COPPA, privacy notice, rights) before public beta? | yes / no | **Yes**, as a launch gate; budget unknown, so this is the one possibly-paid item, and it is a human service, not a platform | §12 |
| D4 | Who are the human taggers and reviewers (the user, volunteers, coaches)? | — | The user plus at least 1 volunteer, needed for κ and second-reviewer rules | §5.5, §7.3 |
| **D5** | Licences: code (MIT / Apache-2.0 / AGPL-3.0) and Tier O content (CC BY-SA 4.0 / CC BY 4.0 / all rights reserved) | — | Code **Apache-2.0**; content **CC BY-SA 4.0** | §4.2, §9.2 |
| D6 | Size and schedule of the Tier O starter set | — | Set after measuring authoring throughput in M3; no number is promised here | §4.5, §13 |
| D7 | Display scale: 0–10 (AoPS-aligned) or LIVE-style Elo numbers | 0–10 / Elo-like | **0–10**; switchable later because the core is a logit | §6.1 |
| D8 | Final product name and domain | — | Pick before Phase 6 (affects OAuth app registration and the `assets.` subdomain) | §9 |
| D9 | Offer verifiable-parental-consent accounts for under-13s later? | yes (post-R1) / no | **Not in R1**; decide after counsel review | §12 |
| D10 | Hide difficulty before an attempt in sessions by default? | hide / show | **Hide** in Train and Exam; show in Bank and Build | §6.8 |
| D11 | Is a code-public / content-private repo split acceptable? | yes / no | **Yes** | §9.2 |
| D12 | Which two contest-years form the M1 fixture (answer keys entered by hand)? | — | The user picks one AMC 10 and one AIME exam | §16 |
