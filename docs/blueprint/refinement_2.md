# Refinement Round 2: Product and User-Experience Review of Blueprint V1

Reviewer: independent product/UX reviewer (did not write V0 or V1). Date: 2026-11-17. Document under review: `docs/blueprint/version_1.md` (V1), read in full. Context read: `initial_proposal.md` (V0), `refinement_1.md` with its dispositions, the research report and the `potion_platform`, `competitors_and_ratings` and `ui_ux_references` notes. Spot checks on 2026-11-17: the LIVE archive home (live.poshenloh.com/past-contests) and the amctrainer.com landing page, both by WebFetch. Neither showed features beyond what the notes record. I used no sign-ins and no forms. LIVE's logged-in features are still unverified; that gap carries over from the research notes.

Perspective: serious AMC 8/10/12 and AIME competitors (many under 13), plus their coaches and parents. The question throughout is whether one of them would use this daily in place of LIVE, or alongside it.

---

## Summary verdict

V1 is a careful, honest engineering blueprint. Its measurement model, privacy posture, rendering pipeline and spoiler discipline are better than anything in this market. Many of its UX decisions are right and should be kept (listed under "Retained" below). But as a product for the stated audience, it would not win daily use from LIVE. The reason isn't polish. It's the core loop.

1. **The target user never gets the best experience.** On-screen problems with preserved diagrams, a reveal gate, hints and per-problem timing go only to Tier O originals. That's 100 planned problems, concentrated at AMC 8 to early AMC 10 difficulty. Daniel (AMC 10, aiming for AIME) and Priya (AIME 8) spend essentially all their time in booklet mode. They read problems from paper or a PDF, enter letters on our page, and after a miss they see only "Incorrect. The answer is (C)." LIVE gives the same students the real problem on screen in two taps, a timed exam, a retry, two hints and written and video solutions. The §1.1 vision scenario ("opens the site on a phone in study hall… 6 problems left in today's set") doesn't happen for these users unless they carry five booklets to study hall.
2. **The learning loop after a miss is missing for 98%+ of content.** V1 has no hints and no solutions for MAA items, and it reveals the answer immediately. So there's no chance to retry, and nothing tells the student how to solve the problem. The product grades and schedules, but it doesn't teach. The fix costs almost nothing: retry before reveal, plus links to solutions *after* the attempt (R2-02).
3. **The analytics can't yet answer the questions students actually ask.** "Am I improving?", "What score would I get?", "Where does my accuracy fall off by problem number?" and "Am I too slow on #1–10?" get no direct answer. Band words, strict evidence gates and the lack of per-problem booklet timing leave Progress mostly saying "not enough evidence yet". It also has no exam-score history (R2-08, R2-09, R2-10).
4. **Friction is concentrated at onboarding and in worksheets.** Before the first problem, a student goes through an age screen, a level question, a warm-up offer and a source choice. Then a worksheet spans five booklets. Each step is defensible on its own. Together, they're the reason a student goes back to LIVE (R2-03, R2-15).

**What V1 gets right strategically.** It refuses to hand-wave the rights problem, it describes each tier honestly (§1.4), and it builds everything on a no-regret track while Gate G-M is pending. None of that should change. What should change is the **product wedge**. Until Tier M exists, V1 can't be "a better LIVE". It can be **the training coach serious students use for every problem they do, wherever they read it**: LIVE, paper booklets, their own PDF or the AoPS wiki. That wedge is reachable within the rights constraints, LIVE is structurally unlikely to build it, and most of V1's engine already serves it. The "Recommended product strategy" section gives the concrete changes. The most important are booklet-coherent sets, a bring-your-own-PDF viewer promoted into R1, post-attempt solution links, retry before reveal, per-problem exam splits, score and "frontier" progress views, and an early "exam tracker" release.

**Honest expectation.** With these changes, a serious AMC 10/12 → AIME student would plausibly use this site *alongside* LIVE every day: they'd log every mock here, take the review queue and next set from here, and maybe still read problems on LIVE or paper. Being preferred *over* LIVE for the act of reading and solving MAA problems isn't achievable without Tier M or the local viewer. The blueprint should state that goal openly and measure against it.

### Head-to-head on daily-use dimensions

Ratings: ●●● strong, ●● adequate, ● weak, ○ absent. "V1" is V1 as written. "V1 + R2" is V1 with this review's recommendations. Competitor entries come from the research notes (observed, signed-out) unless marked.

| Daily-use dimension | V1 as written | LIVE | amctrainer.com | Trivial | V1 + R2 |
|---|---|---|---|---|---|
| Time from opening the site to a real AMC/AIME problem in front of you | ● (find your booklet; instant only for 100 originals) | ●●● (2 taps, on screen) | ●●● (1 tap, random problem on screen) | ●● (when bundled data loads; site partly broken) | ●● (one booklet per set; own PDF opens in-page) |
| Real problem text and diagrams on screen | ○ for MAA items (Tier M only) | ●●● 6,550 licensed, SVG figures, empty alt | ●● scraped AoPS text, proxied PNGs | ●● scraped, bundled PNGs | ●● from the student's own PDF, rendered locally (desktop/tablet good, phone fair) |
| Help after a miss (retry, hints, solutions) | ● originals only; MAA items get just the answer letter | ●●● retry, small/big hint, written + video solutions | ●● scraped solutions | ●● solutions + AoPS link | ●● retry before reveal, technique hint, solution links, error log |
| Spoiler safety before the attempt | ●●● | ● problem pages show answer and solution; exam pages fine until check | ● (not verified) | ●● answer behind Check | ●●● |
| Finding specific problems (filters, ID jump) | ●●● facets, live counts, URL state; no text search for MAA items | ● browse only, no search | ●● exam × subject × difficulty × year | ●● tags, year and difficulty sliders | ●●● plus local full-text search of the student's own PDFs |
| Custom sets and sharing | ●●● Build + `/s#` links | ○ | ●● filters, no saved sets | ●● URL sets, print view | ●●● |
| "Next problem at my level" | ●●● explained adaptive picks | ○ (not visible signed-out) | ● random within filters | ● random | ●●● |
| Review of misses | ●●● Leitner ladder | ● heatmap shows wrong cells only | ●● review-missed mode | ● 50-entry history | ●●● |
| Difficulty information | ●● honest confidence states, but mostly provisional at launch, worst for recent years | ●● learned Elo, no uncertainty, no counts | ● positional table | ● positional table | ●● plus "≈ AMC 10 #14" equivalents |
| Progress: "am I improving, what next?" | ● band words, strict gates, no score history | ●● overall + 8 subject ratings, 5 weakest concepts, heatmap (signed in) | ●● accuracy by subject and band | ● counters | ●●● score trend, frontier by problem number, pacing, early signs |
| Timed exam simulation | ●● official scoring, but problems on paper | ●●● on screen, official scoring | ● per-problem timer | ○ | ●●● with per-problem splits and a pacing chart |
| 375 px phone | ●● good answer sheet; problems not on the phone | ●● good layout; promo card and chat bubble cover content | not verified | not verified | ●● |
| Progress survives across devices and breaks | ● local IndexedDB (iOS deletes it after 7 days without a visit); sync is the last milestone and first cut | ● sessionStorage signed out; accounts sync | ●● localStorage + Google sync | ● localStorage | ●● install prompt, persistent storage, sync kept in R1 |
| Under-13 friendliness | ●●● local only, nothing collected | not verified (has a COPPA policy) | ● Google sign-in for sync | ●● no accounts | ●●● plus a shareable summary link for parents and coaches |
| Long-term reliability and rights | ●●● rights-clean | ●●● licensed | ● scraped AoPS content | ○ broken by Cloudflare | ●●● |

**Reading the table.** V1 wins on the training layer: finding problems, custom sets, adaptive picks, review, spoiler safety, honesty about ratings and privacy. LIVE wins on everything that touches the problem itself: being on screen, being solvable right away, and the learning content after a miss. For daily use, the problem side matters more. Students open a trainer to do problems, and they open it again because of what happens after a miss. V1's recommended changes target exactly those cells.

---

## Findings

Severity: **Critical** = students in the target segment would not adopt the product as specified. **Major** = a significant gap in daily value or a large friction point. **Minor** = a local fix. **RETAIN** = a design that should survive, with the reason.

### A. Core loop and content strategy

#### R2-01 — Critical — §1.1, §1.4, §2.2–2.3, §4.4, §4.6: the best experience goes to the least-targeted users; for serious competitors V1 is an answer sheet, not a trainer

**Issue.** The user's goal is a site *serious competitors* would choose daily over LIVE. In V1, the on-screen experience (problem on the page, preserved diagrams, reveal gate, hints, per-problem timing) applies only to Tier O, planned at 100 problems, "concentrated on D ≈ 0.5–2.5 (AMC 8 through AMC 10 #15 level)" (§4.6). For AMC 10/12 #16–25 and AIME, nearly 100% of practice is Tier B. V1 itself predicts this through its "source" default (§8.4.7: on-screen only when the window has 3× the session length in on-screen items).

**Evidence.**
- 100 originals ≈ 10 days of a 10-problem habit for someone who stays in that band. Even at the D6 floor of 40, they're an on-ramp, not a daily diet.
- Serious students value *authentic* contest problems. That's why every competitor, including the scrapers, ships real MAA items. Originals don't substitute for them, however well made.
- The §1.1 vision scenario (phone, study hall, "6 problems left in today's set") assumes the problem is reachable on the phone. For booklet sets it isn't, unless the paper is in hand.
- LIVE, by comparison: real problem on screen, timed exam, check, retry, two hints, solution with video [potion_platform §Q2, §Q7].

**Correction.** Keep the rights posture unchanged, and change what the product *is* for this segment:
1. Reposition R1 from "trainer that shows problems" to **"training coach for every problem you do, wherever you read it."** Lead copy suggestion: "Your AMC practice, organized. Take any past exam from paper, a PDF or another site. We grade it, time it, find your weak spots and tell you what to do next."
2. Make the student's own copy as close to on-screen as rights allow: the local PDF viewer moves into R1 (R2-04).
3. Make booklet sets cheap to assemble (R2-03), make misses teach (R2-02), and make progress answer real questions (R2-08 to R2-10).
4. State the goal honestly in §1.3 and §13.3: "Until Tier M, we aim to be the place serious students *plan and record* all practice, not the place they read MAA problems." Track a metric for it: the share of weekly active 13+ users who log at least one exam or worksheet a week, plus 4-week return rate (R2-21).

#### R2-02 — Critical — §1.4, §7.3, §8.4.4, §8.4.5, §13.2: no learning loop after a miss for MAA items

**Issue.** For booklet items, grading immediately shows "Incorrect. The answer is (C)." (§2.1 step 5, §8.4.5). R1 offers no hints or solutions for MAA items (§13.2). So a miss gives the student (a) no second try, since the answer is already revealed, and (b) no path to understanding. The user asked whether the platform *helps students learn*, not just solve more. For 98%+ of the bank, V1 doesn't.

**Evidence.** LIVE's exam flow is check → Retry → Small hint → Big hint → Solution [potion_platform §Q2]. The research report calls a second attempt before the full solution a strength worth adopting [report §1]. V1's §3.1 lists LIVE's hint ladder under "Adopt" but delivers it only for Tier O. V1 also rejects link-outs because of spoilers (§4.2). But spoilers stop mattering once the attempt is graded.

**Correction (all within the rights constraints):**
1. **Retry before reveal (default on).** Grading returns correct/incorrect only. On a miss the card shows *Try again* (one retry) and *Show answer*. The answer appears only on a second miss or on request. Exam sheets get the same: the results view lists ✓/✕/blank per row with *Rework my misses* (answers hidden) and *Reveal all answers*. Log the retry as `is_first = 0`, with s = 0.5, which V1's outcome table already supports. `/api/grade` needs a `reveal: false` flag that returns `correct` without `answer`. The reveal gate is a UX safeguard here, as V1 already says (§9.5).
2. **Hint 1 = our own technique tag, at zero authoring cost.** For items with a technique tag, the first hint reads "Hint: try **complementary counting**" and links to our `/topics/…` or technique page. This is our own expression and reveals no MAA text. Log it as `hints_used = 1` (y = 0.7 on a later correct).
3. **Solutions after the attempt, by link.** Once a problem has been graded or revealed, the result panel shows "See solutions: AoPS Wiki · LIVE" with deep links to the *per-problem* solution pages. Both are public web pages, so linking doesn't reproduce them. Before grading, the links don't exist. Linking to a public page carries far less risk than hosting. If counsel or the MAA reply objects to naming LIVE, keep the AoPS Wiki link alone, since it's the community-standard target for the archive anyway. Label it "opens another site". Add the link-pattern rule to the content repo: the slug template `https://artofproblemsolving.com/wiki/index.php/{year}_AMC_{10A}_Problems/Problem_{n}` (verify the pattern per contest and era).
4. **One-line error log.** After a miss, alongside the existing "What happened?" chips, a single optional text field: "What will you do differently next time?" (≤ 140 characters, stored locally or in `user_state`). When the item comes due in Review, the note appears *after* the re-attempt as "Your note from last time". This is a cheap self-explanation and reflection loop, and it gives coaches something real to look at (R2-20).
5. Change §1.4's row "Reveal gate, hint ladder" for Tier B to: "Retry before reveal; technique hint where tagged; links to solutions after the attempt."

#### R2-03 — Major — §4.4, §7.5, §8.4.5: adaptive worksheets that span many booklets are the highest-friction flow in the product

**Issue.** A 12-problem worksheet "from 5 booklets" (§8.4.5) means locating five PDFs or papers and paging to scattered problems. On paper, five separate booklets. That's the friction R-X1 worries about, and it hits every single day. The default library "assumes all modern exams" (§4.4), so the first worksheets will often name booklets the student doesn't have.

**Evidence.** V1 accepts that "a 12-item session changes θ little" (§7.5), so selection optimality across exams isn't worth much. The `unavailable` outcome and the R-L5 trigger (*couldn't find it* > 10%) show the problem is anticipated but not designed out.

**Correction.**
1. **Booklet-coherent selection.** Add a hard constraint to the worksheet selector: at most **2 booklets per session** (START), with a "One booklet" option. The selector first scores *booklets* (the sum over each booklet's in-band candidates of the slot scores, minus a penalty for items already seen), picks the best one or two, and then fills slots from them. Review slots are exempt and listed separately ("+ 2 review problems from older booklets"). Show it as "Today: **2019 AMC 10B** #9, #12, #14, #17, #18, #20 · **2021 AMC 12A** #6, #11 · Review: 2 problems".
2. **Contiguous-range option.** "Do 2019 AMC 10B #11–20 as a set": the selector suggests the best contiguous range in one booklet, which is exactly what students and coaches already do.
3. **Library onboarding, not a buried setting.** The first time a student chooses "From my booklets", ask "Which exams can you get?" with one-tap presets: *AMC 10, 2010–2025*; *AMC 12, 2010–2025*; *AIME, 2005–2025*; *All modern exams*; *I'll pick*. Remember the answer. Two *Couldn't find it* taps on the same booklet should offer to remove it from the library.
4. **Shared AMC 10/12 items show the slot the student owns.** "2019 AMC 10B #15 (also 12B #9)". The mapping exists in `problem_slot`; the worksheet should render the slot from the library.
5. **Print list and phone list match the physical order:** booklet, then ascending problem number. The "suggested solving order" is unnecessary for booklet sets.

#### R2-04 — Major — §4.10, D14, §13.2: promote the local "bring your own PDF" viewer into R1; it is the only way to put MAA problems on screen without permission

**Issue.** V1 defers the local viewer to R1.1 as a "candidate", pending a Phase 3 spike and counsel's view on distributing location maps. Without permission, it's the single feature that fixes the most cells in the head-to-head table: problem on screen, original diagrams and typesetting (the "preserved diagrams" and "accurate LaTeX" goals are met trivially, because it *is* the original), per-problem `visible_active` timing, no tab switch on desktop or tablet, and spoiler safety (a booklet PDF holds no answers).

**Evidence.** V1 §4.10 already lists the benefits. Its costs are 400 KB of lazy JS on one route, weak accessibility (which equals the Tier B status quo), and the location-map question.

**Correction.**
1. **Drop distributed location maps, and with them most of the legal question.** Detect problem boundaries *on the device*: pdf.js text layer → find left-margin numerals `^\s*(\d{1,2})\.` in increasing order (AMC booklets number problems that way; verify across eras), and treat the region from one number to the next (diagrams included) as the problem crop. For scanned PDFs or failed detection, fall back to page navigation plus a one-time "drag a box around problem 14" step, stored locally. Nothing about any edition leaves the device, so there's no map to distribute. Counsel should still confirm, but the question shrinks to "a PDF reader with a bookmark feature".
2. **Use it everywhere a Tier B problem appears.** Worksheet card: tap "Open in my PDF" to show the crop above the answer tiles. Exam page: a split view, with the PDF on the left and the answer sheet on the right at ≥ 1024 px. Bank: an on-device preview of the crop for rows whose booklet is loaded, which removes the "rows are opaque IDs" weakness the report criticized in SAT QB and LIVE band pages. Search: a local full-text index (MiniSearch, already in the stack) over the student's own PDFs' text layer, so "problems about clocks" works for content the student owns.
3. **Storage.** PDFs stay in the Origin Private File System or IndexedDB, never upload, and are linked to the library by sha256. Show "Stored only on this device" next to the file.
4. **Honest phone limits.** A letter-size page with about 6.5 in of text scaled to a 343 px column puts 11 pt type at roughly 8 px. That's readable only with zoom or in landscape. On phones, render the crop at native column width inside a horizontal-pan region with pinch-zoom, default to landscape-friendly layout, and keep "paper + phone answer sheet" as the designed phone flow. The viewer's main win is laptop and tablet, where serious students do long sessions.
5. **Schedule.** Move the feasibility spike to Phase 1 (one week; test on five booklet PDFs across eras and one scanned file) and the build to Phase 3. If the spike fails, it goes back to R1.1 with nothing lost.

#### R2-05 — Major — §4.4, D17: the product never tells the student where to read the problem

**Issue.** Under D17's default, the site lists only "schools, competition managers and MAA purchase" as copy sources, never names LIVE, and never deep-links files. Many serious students (homeschooled, at schools without an AMC program, or practicing over the summer) get stuck at the first worksheet: the site asks them to solve "2019 AMC 10B #17" and gives no way to read it. The only rights-safe web option V1 allows, the AoPS full-exam page, is a "last resort on desktop".

**Evidence.** LIVE says it offers "free, clean, and printable PDF versions of each past test" (spot check 2026-11-17). AoPS wiki "{year} AMC 10A Problems" pages list a whole exam with solutions on separate pages [V1 §4.4]. Both are public *web pages*. Linking to a web page is a different act from hosting or deep-linking a file.

**Correction.**
1. Add a per-exam **"Where I read this exam"** preference: *Paper* · *My PDF* (viewer, R2-04) · *A web page*. For *A web page*, the exam page offers labelled outbound links to the exam-level pages (AoPS Wiki "Problems" page; LIVE's exam page if D17 permits), never to individual files. The label reads "Opens another site. Its problem pages may show answers; use its full-exam page."
2. Change D17's default: link to exam-level *pages* on AoPS now, and add LIVE once counsel or the MAA reply confirms. Keep "never host, proxy or deep-link MAA files" unchanged.
3. Treat `web_pointer` contamination as V1 already does: a per-source offset plus the *I saw the answer first* control. Exam-level pages show no answers inline, so most such attempts will be clean.

#### R2-06 — Major — §4.6, D6: Tier O is aimed at the wrong job for the target segment

**Issue.** V1 aims the original set at AMC 8 through early AMC 10, to give beginners an on-screen experience. That's reasonable for Maya, but it spends the scarcest resource (150–300 authoring hours, §4.6) where the target segment (serious AMC 10/12/AIME students) gets the least from it. It also doesn't connect originals to the stated differentiator, which is explainable training on techniques.

**Correction.** Split the R1 budget (START):
- **40 on-ramp problems** at D ≈ 0.5–2.0 (the current purpose; also the cut-line floor).
- **60 technique-primer problems** at roughly AMC 10 #11–20 and AIME #1–6 level: **4 problems × the 15 most frequent techniques** in the target window (frequency from our own tags). Each primer is a short graded progression (2 core + 1 stretch + 1 transfer), with our hints and a worked solution.
- Wire primers into training: the T4 chip and the Progress technique rows get *"Practice this technique (4 problems, on screen)"*, and the technique hint in R2-02 links to the primer.

That way the originals do something the MAA archive can't, on screen, at the level where the target students struggle, and they feed directly into "what technique am I struggling with → what do I do about it".

#### R2-07 — Minor — §4.9: strengthen the MAA request with a fallback scope and a contribution

**Issue.** The request asks for full display rights. If the answer is "no" or silence, nothing narrower is on the table.

**Correction.** Add to `maa_request_draft.md`:
- A **tiered ask**: (1) full display; failing that, (2) display of exams more than N years old (say, pre-2015); failing that, (3) display of AMC 8 only, or a fixed set of a few hundred problems for technique primers. Each tier would still flip Gate G-M for that window.
- An **offer to give back**: human-written, NCAM-style alt text and long descriptions for every diagram we process, plus accessible MathML, made available to the MAA at no cost. LIVE's figures have empty alt text [report §1], so this is a real public-interest contribution.
- A link to a working prototype with originals, so the MAA sees the product rather than a description.
- Partnerships (an Expii/LIVE data or embed arrangement, school/competition-manager distribution) are low-probability. They're worth one email each after R1 has users, not now.

### B. Learning, analytics and adaptivity

#### R2-08 — Major — §8.4.8: Progress has no exam-score history and no "frontier" view, the two things AMC students track most

**Issue.** Serious students and coaches think in two units: **scores** ("I got 108 on the last two mocks; the AIME cutoff was about 100–105") and **problem numbers** ("I'm reliable through #15 and break down at #18"). Progress (§8.4.8) offers band words on a 0–10 curve, topic rows, accuracy by difficulty band, a coverage heatmap and pace totals. It doesn't show score history, and it doesn't show accuracy by problem number over time. "Am I improving?" goes mostly unanswered, because band words are coarse ("Developing → Developing, more evidence"), and the whole AMC 10 sits inside about 1.25–4.0 D, so a real gain from 90 to 105 moves the student's D by well under one display unit.

**Evidence.** LIVE shows an overall rating with a likely range, eight subject ratings and five weakest concepts [potion_platform §Q5]. Its scale also has resolution (Elo-like, about 200–3,800), so movement is visible. The report recommends leading with actions and per-topic probabilities [report §7]. It says nothing against descriptive counts.

**Correction.** Add three sections to Progress, ordered after "Do next":
1. **Exam scores.** A line chart per contest of every scored exam sheet: date on x, score on y, with sourced historical cutoff lines once `goals.ts` cites them (V1's own rule, §7.8). Under it: "Last 3 AMC 10 exams: 96, 102, 108." This is pure fact, so no validation gate applies. Tooltip: "Scores from different years aren't perfectly comparable; harder years score lower."
2. **Frontier by problem number.** For each contest, a 5-bucket strip (#1–5, 6–10, 11–15, 16–20, 21–25; AIME 1–5, 6–10, 11–15), showing accuracy on first attempts for the last 30 and previous 30 days: "#16–20: 38% → 52% (21 problems)". Counts are always shown, and buckets with n < 5 say "not enough yet". Every student and coach reads this immediately, and it's honest without any model.
3. **Your level in contest terms.** Label the curve band "About AMC 10 #12–15 level", using the item table's position equivalents, instead of a bare band word. The prior SD makes this range wide early on, and it says "rough" until the §7.2 check passes. That keeps V1's honesty rule (no "71.3%") while giving a 13-year-old something they understand.

Move "Accuracy by difficulty band" into a disclosure under the frontier. It answers the same question less clearly for this audience.

#### R2-09 — Major — §7.3, §8.4.4, §8.4.8: "speed vs accuracy" can't be answered for booklet practice

**Issue.** V1 records only the total time for exam sheets, and per-item wall clock only if the student taps an optional *Start* per worksheet item (§7.3). Progress "Pace" shows exam totals and on-screen medians only. Pacing is one of the most coachable AMC skills ("you spent 40 minutes on #1–15"; "you never reached #22"), and V1 can't see it.

**Correction.**
1. **Bubble-as-you-go splits in exam mode.** When the student fills a row during a running timed exam, record `answered_at_ms` relative to start (and any later change). No extra taps. The student is told: "Fill in answers as you go to see your pacing." Use it **only for pacing feedback**, never for calibration. V1's `exam_total` timing mode stays the calibration-relevant field. Add `split_ms` to the sheet draft and to the attempt payload as optional.
2. **Pacing chart after every timed exam.** Cumulative minutes (y) against problem number (x), with a reference line (START: an even-pace line, then the student's own median from past exams). Also the time spent before reaching #16, and "Rows still blank at 70:00". Combine it with the blank-vs-guess summary that already exists.
3. **Progress "Pace"** becomes: median minutes for #1–10 and #11–20 (from splits), the trend across exams, and "accuracy on problems you answered in the last 10 minutes". That last one shows whether rushing costs points.
4. Request a Screen Wake Lock during timed exams on phones, so the answer sheet doesn't sleep beside the paper.

#### R2-10 — Major — §7.4, §7.7: "what technique am I struggling with?" is mostly unanswerable in R1

**Issue.** The T4 chip and technique rows need human-confirmed technique tags (R1 covers only a subset: AMC 10/12 #11–25 and AIME 2015–2026, "START") plus ≥ 3 misses in the last 10 attempts using that technique. With 44 techniques and about 12 problems a day, few students hit that gate in their first month. T2 (weak topic) needs ≥ 8 topic attempts in 60 days *and* a Holm-corrected z ≤ −2 across up to 18 topics. Under Holm, the first test needs roughly |z| ≥ 2.9, so a student at n = 8 must go about 2 of 8 against an expected 5–6. The honest outcome is that Home shows "Keep practicing to see your weak spots" for weeks. Meanwhile LIVE's signed-in progress page lists "5 weakest concepts" across 255 tagged concepts on day one [potion_platform §Q5], even if it overclaims.

**Correction.**
1. **Reprioritize tagging.** Do techniques first on the *target window*: AMC 10/12 #11–25 and AIME #1–10, 2012–2025 (about 1,000 problems). Do topic breadth on old years later. Train already draws only from tagged items, so this concentrates effort where serious students practice.
2. **Student-reported techniques as tag candidates.** After a *correct* answer, offer one optional tap: "Which idea did you use?" with 3–4 likely techniques for the topic plus "Something else". Votes go into `tag_candidate` (new, off the R1 critical path). A human confirms a candidate once it has ≥ 5 agreeing votes, which the existing κ protocol can audit. This doubles as a metacognition prompt.
3. **Two-level evidence wording.** Keep the Holm-corrected test for the claim "Weakest topic" and its *Practice 10* button. Add a lower, clearly labelled tier, "Early sign", for an uncorrected z ≤ −1.5 with n ≥ 6: "Early sign · Counting: 3 of your last 8; we'd expect about 5. Too soon to be sure." V1's wording ladder already says "Early signs…" for 5–14 attempts, so this makes the gate match the words.
4. Always show **descriptive counts** per topic and technique ("Counting: 3 of 8 in the last 60 days"), with no claim attached. Counts are never misleading, and they're what a coach looks at.

#### R2-11 — Minor — §7.7, §8.4.5: most why-chips will be generic; show them only when they say something

**Issue.** Before the evidence gates pass, most picks fall through to T7 ("At your level · Chosen to match your recent results") or T8 ("Variety pick"). On a 12-card worksheet that's about 8 identical chips. Repetition trains students to ignore the chips, which undercuts the differentiator.

**Correction.** Under the default "Full" setting, show per-item chips only for T1 (review), T2/T4 (evidence-backed), T3 (stretch) and T6 (spacing). Fold T5, T7 and T8 into one session line: "8 at your level · 2 stretch · 2 review. Why these?" That line opens the detail panel. Keep the *Too hard* / *Too easy* overrides on every card. **RETAIN** the evidence-gated template system itself, the published rules at `/about/training`, and the "describe outcomes, never causes" rule. They're right, and they're what make the explanations trustworthy.

#### R2-12 — RETAIN with notes — §7.5, §7.6, §7.9: session composition, review ladder and overrides

The 50/25/25 core/stretch/review mix, the Easier/Standard/Challenge presets, interleaving by default with a blocked drill option, the Leitner ladder with re-attempts at half weight, *Too hard* without penalty, and "Adaptive off = random at your difficulty" are all well grounded [report §6]. Keep them. Two notes:
- Review items for booklet problems should prefer booklets in today's set (R2-03), and the Review page should group items by booklet.
- The "Adaptive off" baseline doubles as a trust valve for skeptical students. Surface it on the Train start view as "Just give me random problems at my level", not only in Settings.

### C. Difficulty display

#### R2-13 — RETAIN with additions — §6.3, §6.7, §6.10: the difficulty curve is more informative than LIVE's histogram

**Why retain.** V1's curve adds three things LIVE's lacks: a y-axis with counts, a visible confidence state per bar, and accessible bar buttons with a table alternative. It also keeps LIVE's best idea, one visual reused everywhere [report §1]. Small multiples beat LIVE's stacked colours for comparing contest shapes. Hiding difficulty before an attempt in Train and Exam (D10) matches MOHS practice and is right.

**Additions.**
1. **Position equivalents.** Every D value and every bar tooltip carries a contest-position translation: "D 2.5 · about AMC 10 #14 / AMC 12 #9 / AIME #2". That's LIVE's hidden `amc10ProblemNumber` idea, made visible [potion_platform §Q3]. It also lets the bank's difficulty filter accept "AMC 10 #11–15 level" as an input.
2. **Expect a mostly hatched curve at launch, and say why.** §6.7 predicts 2013–2026 items will start `prior_only` or `provisional`. Those are exactly the years serious students practice most. Put one plain sentence under the landing curve: "Ratings for recent exams are early estimates. They firm up as students practice here." Track the share of *served* items at provisional or better (V1's R-C1 trigger) as a launch metric.
3. **Phone layout.** At < 640 px, stack the four small multiples vertically at about 343 × 72 px each, with a shared x-axis on the last one and a "total" row on top. Otherwise the 120 × 40 px mini curve in the filter sheet is too small to show a student's band.
4. **Granularity.** With D anchored at AMC 10 #1–5 = 1.25 and AMC 12 #21–25 = 4.0, 0.25 steps are fine for problems but too coarse to show a *student's* progress. That's why R2-08 uses scores and frontier strips, not D, as the progress signal.

#### R2-14 — Minor — §6.7, §8.3, §8.4.2: rating-state labels are jargon for a 13-year-old

**Issue.** "Estimated / Provisional · 23 attempts / Calibrated · 214 attempts + 2011 MAA data" is accurate, but "provisional" and "calibrated" aren't words most 7th–9th graders use. The bank's "Confidence: any / calibrated" facet and the "Where: On screen / Booklet" facet add vocabulary too.

**Correction (copy table):**

| V1 term | Proposed visible label | Detail (tooltip / about page) |
|---|---|---|
| Estimated (`prior_only`) | **Rough guess** | "Based only on where it sits in the exam." |
| Provisional | **Early rating · 23 tries** | "Based on some real attempts; may move." |
| Calibrated | **Solid rating · 214 tries** | "Based on lots of attempts and official MAA data." |
| Confidence facet | **Rating quality:** any / solid only | — |
| Where: On screen / Booklet | **Problem shown here** / **From your copy** | — |
| Preset Easier / Standard / Challenge | keep | Add one line each: "Mostly problems you'll get right" / "About 7 in 10" / "About half" |
| Source: On screen / From my booklets | **Read problems:** here / from my copy | — |
| Core / Stretch / Review | keep "Stretch" and "Review"; show nothing for core | — |

Keep "counting lucky guesses". It's honest, and kids understand it.

### D. Onboarding, persistence and empty states

#### R2-15 — Major — §2.1–2.2, §7.8, §9.7: too many steps before the first problem; the warm-up is the wrong instrument for booklet users

**Issue.** First practice requires a neutral birth month/year screen, then "Have you taken a math contest?", then an 8-item warm-up offer, then a source choice and (for booklets) a library. For a booklet user the warm-up is a worksheet, so the very first session already needs booklets. LIVE needs zero steps.

**Correction.**
1. **Two front-door buttons that each lead somewhere in one tap.** *Start with a past exam* (→ `/exams`, pick one, answer sheet) and *Try a problem now* (→ the first on-ramp or primer original, on screen). Ask level, goal and library *after* the first graded item, inline in the results ("Want problems picked for your level? Two quick questions.").
2. **Cold start from a real exam instead of the warm-up.** "Took a past AMC recently? Pick it and enter your answers. Or just mark which ones you got right." 25 data points across positions and topics beat an 8-item warm-up, and the student has usually just done one anyway, often on LIVE. Add a **quick log** mode: per problem ✓ / ✕ / blank without letters, recorded with `source = self_report` (new enum value; never `is_clean` for item calibration, used for the learner model at s = 0.5). Keep the 8-item warm-up for students who've never taken an exam.
3. **Age screen timing (counsel to confirm).** In local mode, with stateless grading and no beacon, nothing personal leaves the device. So the screen could move from "before first practice" to "before the first thing that needs it" (beacon enable, account creation), still neutral and still sticky. If counsel says the screen must come first, keep it, but put it on the same screen as the first question so it's one step, not two.
4. **Empty states.** RETAIN V1's empty-state copy ("Solve 10 problems to see your first level estimate", the sample-student link). Add a concrete next action to each: "Take one past exam to unlock your score chart and frontier."

#### R2-16 — Major — §9.9, §13.4: local-first progress is fragile on iPhones, and sync is the first thing cut

**Issue.** Everyone starts in local mode, and accounts are the last R1 milestone and first on the cut line. On iOS and iPadOS Safari, WebKit deletes a site's script-writable storage (IndexedDB, localStorage) after seven days of Safari use without the user interacting with the site. Web apps added to the Home Screen keep their own counter ([WebKit storage policy](https://webkit.org/?p=14403); [iTnews on the 7-day cap](https://www.itnews.com.au/news/apple-cops-flak-for-deleting-local-browser-storage-after-7-days-539833); verify against current WebKit docs). A student who takes a week or two off loses the review queue and history V1 treats as the product's core. Under-13 users have *only* local storage. V1 criticizes LIVE for sessionStorage-only progress (§3.1). Safari's eviction makes V1's local mode a milder version of the same failure.

**Correction.**
1. Ship a **web app manifest and an "Add to Home Screen" prompt** after the second session on iOS, with copy aimed at a parent or student: "Add to your Home Screen so Safari doesn't erase your progress after a week away."
2. Call `navigator.storage.persist()` on the first saved attempt (browser heuristics decide whether it's granted). Show the storage status in Settings → Local data.
3. **Backup nudges.** After 50 attempts, and monthly after that, show "Download a backup (1 tap)". Name the file `trainer-backup-YYYY-MM-DD.json`.
4. **Don't put sync first on the cut line.** For 13+ serious students working across phone (worksheets) and laptop (exams), sync is daily value. Workers Paid at $5/month (D18) is V1's own accepted fallback if the auth spike fails. Make technique-tag breadth and Tier O size the first cuts instead.

### E. Small screens (375 px)

#### R2-17 — RETAIN with specifics — §8.4.4: the exam answer sheet is the right first-class surface

**Why retain.** One tap per answer, blank allowed, a sticky "answered 18/25" header, IndexedDB autosave, one batched grade, official 6/1.5/0 scoring, the AIME field that accepts "7/07/007", and the blank-vs-guess tip are all correct. This is where V1 is already better than LIVE's exam page for a student working from paper.

**375 px specification to add (§8.4.4).** Each row: 32 px number label + 5 choice tiles at 44 × 44 + a 44 px "–" blank tile, with 4 px gaps, which comes to about 320 px inside a 343 px content width. Rows are 52 px high, so 25 rows ≈ 1,300 px, about 2.5 screens. The sticky header (48 px) holds timer, count and *Submit*, and *Submit* asks for confirmation with the number of blanks. Add *Jump to first blank*. With bubble-as-you-go (R2-09), the current row gets a 2 px `--accent` left rule so a student glancing from paper sees where they are. AIME rows: a 3-digit `inputmode="numeric"` field with `enterkeyhint="next"`, auto-advancing on three digits.

#### R2-18 — Minor — §8.4.5, §8.4.2, §8.4.8: worksheet cards, bank rows and the heatmap on phones

- **Worksheet cards are too dense for a list of 12.** Each `BookletCard` carries an ID, slot label, why-chip, answer control, *Start*, *Couldn't find it* and *I saw the answer first*, so 12 cards make a long, noisy scroll. Use a compact row instead: "2019 10B · #17  [A][B][C][D][E]  ⋯". The chip shows only when it says something (R2-11), and the secondary controls go in the ⋯ menu. Group the rows under booklet headers, which also act as *Open in my PDF* buttons (R2-04).
- **Bank rows for Tier B.** Without statement text, a two-line row should carry, in order: ID; topic and technique words (not icons); "has figure"; the rating label (R2-14) and position equivalent; status. With a PDF loaded, add an on-device preview crop.
- **Heatmap.** RETAIN the labelled horizontal scroll with sticky row labels. Add a phone-first summary above it, one line per exam ("2021 AMC 10A · 19/25 tried · 14 ✓"), that opens that exam's row. A 25-column grid at 24 px is about 600 px, which is usable as a secondary view but shouldn't be the first thing on a phone.

#### R2-19 — Minor — §5.4, §8.6: diagram display rules that are missing

**RETAIN** the diagram policy (§5.4): originals or same-source compiles only, never AI redraws or tracing, human approval, `not_to_scale` captions and NCAM-style alt text. It's the strongest fidelity regime in the market, and it directly answers LIVE's empty alt text. Three display rules are missing:
1. **Dark mode.** SVGs served through `<img>` don't inherit page colours. Black-stroke diagrams on `--paper` dark (`#15161A`) will be nearly invisible. Rule: every statement or choice diagram sits on a light plate (`#FBFAF7`, 8 px padding, 1 px `--rule` border) in both themes. Never invert colours automatically, because that can change shaded regions' meaning. Add a dark-theme screenshot check to the review page's acceptance list.
2. **Prominence and zoom.** The diagram appears directly after the sentence that references it, or after the statement if there's no anchor, at full column width up to its natural size × 2. Tap or click opens a full-screen view with pinch-zoom and the alt text below.
3. **Minimum label size at 375 px.** Add a build check (warn level): rendered at 343 px width, the smallest text element in the SVG must be ≥ 11 CSS px. Otherwise the review page requires a phone-specific layout (taller viewBox) or a "tap to enlarge" hint.

### F. Coaches, parents and growth

#### R2-20 — Minor — §1.3, §13.2: coaches and parents have no way in

**Issue.** Teacher and class features are out of R1, which is reasonable. But coaches and parents are part of the user's audience. Today they can send a set via `/s#`, and nothing comes back.

**Correction (R1.1, no accounts or server state needed).**
1. **"Share my progress" link.** The student taps it, and the site encodes a summary into a URL fragment: score history, frontier strips, top-3 early-sign topics, review count, last 14 days of activity counts. It has no name and no identifier, so it works for under-13s. The student chooses whom to send it to. The page at `/r#…` renders it read-only. Counsel to confirm that a student-initiated, identifier-free summary is acceptable for under-13 local users.
2. **"Send results back" on shared sets.** When a student finishes a set opened from `/s#…`, offer a results link (fragment-encoded: answers ✓/✕ per item, time, error notes if the student allows) for the coach.
3. A coach "class view" stays out of scope until there's demand and a consent design.

#### R2-21 — Minor — §13.3: R1 measures content quality but not whether anyone comes back

**Issue.** The exit criteria track the on-screen share, *saw the answer* / *couldn't find it* rates, abandonment and override rates. None measures adoption or return, so R-X1 ("booklet friction drives users away") has a trigger that can't detect users leaving.

**Correction.** Add privacy-preserving aggregate product metrics. For signed-in 13+ users: weekly active, 4-week return, exams logged per active user per week, worksheet completion. For anonymous 13+ users who opt in: the beacon batch can carry `days_since_first_use` rounded to a week bucket and `sessions_this_week` (0–7+), with no identifier, which is enough for cohort return curves. Under-13: nothing (V1's posture). Set an R1.1 review threshold, not a launch gate: if 4-week return for signed-in users is below 20% (START), run the booklet-friction interviews in R2-22 again before adding features.

#### R2-22 — Major — §13, §14: the MVP is both too big and in the wrong order for proving the wedge

**Issue.** R1 bundles keys for every modern exam, topic tagging for about 2,400 problems, 100 originals at 1.5–3 h each (150–300 h, the single largest line item), a NUTS base fit, the full engine, bank, builder, Review, Progress, accounts, beacon and counsel, and ships around week 15–19. Meanwhile, the riskiest product assumption, that serious students will work from booklets and log answers here, isn't tested with a single real student until public beta. R-X1's trigger only fires after launch.

**Correction.**
1. **Validate the booklet workflow before Phase 3.** In Phase 1–2, run a two-week test with 5–8 target students (13+, recruited by the user through a coach or math circle, with parental awareness), using the M1 answer sheet plus paper or PDF worksheets. Measure set completion, *couldn't find it* rate, and what they did after a miss. Two of those interviews will settle R2-03 and R2-04 better than any spec.
2. **Ship an "Exam Tracker" alpha at the end of Phase 2 (about week 8).** Contents: every modern exam's answer sheet with verified keys, official scoring, bubble-as-you-go splits and pacing chart, retry before reveal, post-attempt solution links, the review queue (Leitner, which needs no θ), score history, frontier strips, local mode with persistence and backup, and position-based difficulty labelled "Rough guess". This is **the smallest release that would make a serious student switch** their mock-exam tracking from LIVE or a spreadsheet. It needs none of the psychometrics, and it starts collecting clean `exam_sheet` data for the base fit and refits months earlier.
3. **Then add**, in order: technique tags on the target window + the technique hint (Phase 3), the adaptive booklet-coherent worksheets + Build + bank (Phase 3), the local PDF viewer (Phase 3, if the Phase 1 spike passes), sync for 13+ (Phase 4), the originals on-ramp and primers (continuous, with the 40 on-ramp problems before public beta and primers after), and the calibrated badges when the §6.7 coverage check passes.
4. **Keep V1's never-cut list** (verified keys, the answer sheet, logging fields, privacy posture, accessibility), and add "retry before reveal" and "post-attempt solution links" to it.

#### R2-23 — Minor — §4.3, §4.4, §8.4, Appendix A: growth needs one abstraction V1 doesn't name

**Assessment.** V1 grows well in most directions. Tiers and per-layer rights grants make Tier M a content change rather than a rewrite. The answer formats already include `proof`. `problem_idx` u16 allows 65k problems. Contests are an enum plus `contest_exam` rows, so adding USAJMO/USAMO, MATHCOUNTS-style originals or HMMT-like sets is mostly data. The olympiad plan (self-assessment against a rubric, expert pairwise difficulty) is sensible.

**Gap.** Runners are specified per delivery mode (on-screen runner, worksheet runner, exam sheet), and the viewer (R2-04), web links (R2-05), Tier M and proof uploads would each add another variant. Specify one **`ProblemSurface`** interface in `packages/core` / the islands now: `{kind: 'rendered' | 'pdf_crop' | 'paper' | 'external_page', canTime: 'visible_active' | 'wall_clock' | 'none', canHint, canRevealSolution, source}`. Every runner then becomes "a list of items × a surface × an answer control". Adding Tier M flips items from `paper`/`pdf_crop` to `rendered`, with no new runner. The `source` enum should gain `pdf_viewer` and `self_report` now (Appendix A `attempt.source` CHECK), so the data model doesn't need a migration when they arrive.

**Olympiad note.** Proof practice will need "photo of my written proof", stored locally, plus a rubric self-check. The local-file plumbing for the PDF viewer (OPFS, sha256 keys) is the same mechanism, which is one more reason to build the viewer early.

#### R2-24 — Minor — §15 R-X2: name the defensible wedge in case LIVE adds a "next problem" button

**Issue.** LIVE already rates users and problems on one scale. A "practice at my level" button and a review list would be a small step for them, and V1's mitigation ("compete on calibration transparency, explanations, openness, booklet-first training") is abstract.

**Correction.** Restate R-X2's mitigation as the things a licensed, commercial, single-archive product is structurally unlikely to do: (1) work with *any* problem source, including paper booklets from school, the student's own PDF, AoPS and LIVE itself; (2) exam pacing analytics and frontier views built for coaches; (3) privacy-first practice for under-13s with zero data collection, plus shareable summaries; (4) a published methodology with confidence states; (5) no promotion chrome. Re-check LIVE quarterly, *signed in*, which needs a user-created account the user operates.

### G. Retained designs (summary)

The following V1 designs are right for this audience. They should survive revision unchanged except where a finding above adds to them.

| Design | Section | Why it should stay |
|---|---|---|
| Honest capability table and positioning | §1.4 | Prevents overclaiming; students and coaches can trust the product's statements |
| No streaks, badges, leaderboards | §1.3, §8.1 | Matches the evidence on vanity metrics and the COPPA posture; serious students don't need them |
| Reveal gate and "Show answer without trying" behind a confirm | §8.4.3 | Fixes LIVE's worst UX flaw for on-screen content |
| *I saw the answer first* and *Couldn't find it* controls | §4.4 | Cheap, honest, and they protect calibration data |
| Bank facet rail, live counts, chips, URL state, ID jump, phone filter sheet | §8.4.2 | Delivers the SAT-QB clarity the user asked for without its wizard and Save-to-apply flaws |
| Builder with shareable seeded `/s#` links | §8.4.6 | Beats every competitor; Trivial's best idea, improved |
| Progress ordered "actions first" | §8.4.8 | Right per Few/Ries; R2-08 adds sections without changing the order |
| Official scoring and blank-vs-guess tip | §7.10, §8.4.4 | Directly coachable, and unique to an answer-sheet product |
| Evidence-gated explanations with published rules | §7.7 | The trust basis of the differentiator (R2-10/R2-11 tune the gates and display, not the principle) |
| Diagram and LaTeX pipeline for content we render | §5 | Strongest fidelity and accessibility regime in the market |
| Local mode for under-13 and minimal data | §12.3 | Correct legally and a selling point to parents |
| Typography, colour tokens, no red/green, 44 px phone targets | §8.5–8.8 | Careful, accessible and calm; nothing to change |

---

## Recommended product strategy

**Recommendation: change the R1 wedge from "a trainer that will someday show problems" to "the coach layer for serious students' practice, wherever they read the problem", and make the student's own copy nearly as good as on-screen.** Keep every rights constraint in V1. Don't build anything that hosts, proxies or reconstructs MAA text.

Options considered within the rights constraints:

| Option | Daily value to target users | Rights risk | Cost | Verdict |
|---|---|---|---|---|
| Wait for MAA permission (Tier M) | Highest | None once granted | Unknown wait; Phase 8 tooling | Keep pursuing (R2-07); can't be the plan |
| Scale originals to replace the archive | Low for serious users (not authentic) | None | Very high (1.5–3 h/problem) | Reject as the core; reposition as primers (R2-06) |
| Link-outs as the reading surface | Medium on desktop, poor on phones; spoiler risk before the attempt | Low (linking) | Low | Use for exam-level reading and post-attempt solutions only (R2-02, R2-05) |
| Partnership with LIVE/Expii or another licensee | High if it happened | None | Low to ask, low odds | One email after R1 has users |
| **User-supplied content: their own paper or PDF, rendered locally** | **Medium-high** (laptop/tablet high, phone fair) | **Low** (nothing leaves the device; counsel to confirm) | **Medium** (pdf.js + detection) | **Adopt in R1** (R2-04) |
| **Coach/analytics layer across any source** | **High for the habit of planning and recording practice** | **None** (facts, our own analysis) | **Low; mostly already in V1** | **Adopt as the positioning** (R2-01) |

**The resulting R1 product, in one paragraph a 15-year-old would get:** "Take any past AMC or AIME on paper, from your PDF, or on another site. Fill in the answer sheet here as you go. You'll get your official score, your pacing, which problem numbers you're solid on, and a review list. After each miss you get a second try, a hint about which idea to use, and a link to solutions. Every day it builds you a short set from one or two exams you have, at your level, and tells you why each problem is there. It works without an account, and nothing is shared unless you choose to."

**Concrete changes to V1, by section:**
1. §1.1, §1.3, §13.3: new positioning and honest goal (R2-01); product return metrics (R2-21).
2. §4.4, D17: "Where I read this exam", with exam-level page links (R2-05).
3. §4.6, D6: Tier O split into 40 on-ramp + 60 technique primers (R2-06).
4. §4.9: tiered MAA ask plus an accessibility contribution (R2-07).
5. §4.10, D14: the local PDF viewer with on-device problem detection, in R1 if the Phase 1 spike passes (R2-04).
6. §7.3, §8.4.4, §8.4.5, §9.5: retry before reveal, technique hint, post-attempt solution links, error-log note; `/api/grade` `reveal:false`; `split_ms`; `self_report` and `pdf_viewer` sources (R2-02, R2-09, R2-15, R2-23).
7. §7.4, §7.7: technique tagging on the target window first; student-reported technique candidates; "Early sign" tier; quieter chips (R2-10, R2-11).
8. §7.5: booklet-coherent selection, at most 2 booklets, contiguous-range option, library onboarding (R2-03).
9. §8.4.8: score history, frontier strips, contest-position level labels, pacing (R2-08, R2-09).
10. §8.4.1, §7.8, §9.7: one-tap front door, cold start from a real exam, quick log, age-screen timing (R2-15).
11. §9.9, §13.4: Home Screen install, persistent storage, backups, sync no longer first on the cut line (R2-16).
12. §5.4, §8.4: dark-mode diagram plate, zoom, label-size check; phone row specs (R2-17 to R2-19).
13. §14: booklet-workflow test in Phase 1–2, the Exam Tracker alpha at about week 8, then the engine (R2-22).

**What doesn't change:** the rights model and tiers, Gate G-M, the difficulty model and confidence states, the learner model and selector math, privacy and COPPA posture, the platform and budget, and the rendering and diagram pipeline.

---

## Dispositions (filled in by the reviser)

Reviser's dispositions for the final blueprint (`docs/blueprint/final_blueprint.md`, Version 2). Section references point to the final blueprint. "Modified" means the finding is accepted but the fix differs from the one proposed, or goes further. Verification checks W-1 to W-8 are in the final blueprint's Appendix C.

| Finding | Disposition | What changed in final (section) | Rationale |
|---|---|---|---|
| R2-01 | Accepted | Repositioned R1 as the coach layer for every problem "wherever you read it"; honest goal ("plan and record all practice") and north-star metric; capability table by reading surface (§0, §1.2, §8.12, §14.4) | V1's best experience reached almost none of the target segment; the wedge is reachable inside the rights constraints |
| R2-02 | Accepted | Retry before reveal (`/api/grade reveal:false`), technique hint, post-resolution solution links (AoPS Wiki; LIVE per D19), one-line note shown after the re-attempt; retries scored with c′ = 0.25, s = 0.5, never clean; added to never-cut list (§5.3, §8.2, §8.3, §8.6, §10.5, §14.3) | Grading without a second try or a route to a solution doesn't teach; linking after resolution has no spoiler cost and reproduces nothing [W-7] |
| R2-03 | Accepted | Booklet-coherent selector (≤ 2 booklets, one-booklet and contiguous-range options), two-stage `sel_p` product, library onboarding presets, shared-slot display, physical order, plus a "Reserve for full exams" flag (§8.5.3, §8.10, §9.4.4) | Removes the daily highest-friction step at little cost in fit; the reserve flag stops worksheets spoiling future mocks; logging the full propensity keeps calibration ignorable |
| R2-04 | Modified | Viewer promoted to R1 behind D14 with on-device boundary detection, no distributed maps, OPFS storage, solution-marker warning, honest phone limits; spike moved to Phase 1 with pass criteria; local full-text search and bank preview crops moved to R1.1; size corrected to ≈ 515 KB gzip (§5.9, §10.6, §14.2, §15) | Core of the finding is right; the search and bank-preview parts add schedule risk to the alpha and R1 without changing the main win; measured bundle size differs from V1's [W-5, W-6] |
| R2-05 | Accepted | Per-exam reading source (Paper / My PDF / A web page) with exam-level links to AoPS and LIVE pages; never files; D17 default changed; `web_pointer` contamination handling kept (§5.3, §9.4.3, §19 D17) | Students stuck without a copy need a lawful way to read; linking a public page differs from hosting or deep-linking a file |
| R2-06 | Modified | Tier O split into 40 on-ramp + 60 primers (15 techniques × 4); pilot of 10 + 10 to measure primer cost; by beta 40 on-ramp + ≥ 20 primer problems; `original_meta.program` (§5.4, §14.2, Appendix A.1, D6) | Accepted the retargeting; primers at AMC 10 #11–20/AIME level take longer to write, so the pilot measures both kinds and the beta commitment is smaller |
| R2-07 | Accepted | Tiered ask, alt-text/MathML offer back, prototype link; partnership emails deferred until R1 has users (§5.8, D1) | A refusal of full display shouldn't end the conversation |
| R2-08 | Modified | Exam-score chart, frontier strips with counts, level in contest terms; accuracy by band moved to a disclosure; contest-position level shows a single "rough" 5-problem bucket until the replay check passes (§8.9, §9.4.9) | Accepted; the range form would reintroduce unvalidated numeric precision, so V1's honesty rule governs it until validated |
| R2-09 | Accepted | `answered_at_ms` per row (pacing only, never calibration), pacing chart, Progress pace metrics, wake lock; copy says splits are answer-entry times (§8.3, §8.9.4, §9.4.3, Appendix A.2) | Pacing is highly coachable and costs no extra taps |
| R2-10 | Modified | Technique tagging on the target window first; student "Which idea did you use?" votes into `tag_candidate` (R1 capture, R1.1 aggregation, human confirmation); descriptive counts always; early-sign tier shown **at most once**, with a deficit ≥ 2 and the action "Practice 5 more to check" (§8.4, §8.8, Appendix A.1) | 18 uncorrected z ≤ −1.5 tests would flag at least one topic for most students by chance (≈ 71% with all topics at n ≥ 6), so the tier needs a cap and an evidence-gathering action |
| R2-11 | Accepted | Per-item chips only for T1/T2/T3/T4/T6; T5/T7/T8 folded into one session line; gates and published rules retained (§8.8) | Repeated generic chips train students to ignore the useful ones |
| R2-12 | Accepted | Retained mix, presets, ladder, overrides; Review groups booklet items by booklet; "Just give me random problems at my level" on the Train start view (§8.5, §8.7, §8.11, §9.4.6) | Well grounded; the baseline doubles as a trust valve |
| R2-13 | Accepted | Position equivalents everywhere (isotonic table, `equivalents.ts`), bank filter accepts position input, launch sentence about early ratings, stacked phone small multiples, served-share metric (§7.7, §7.8, §7.11) | Translates D into the units students use; honest about recent years |
| R2-14 | Accepted | Visible labels Rough guess / Early rating · n tries / Solid rating · n tries; facet and source renames; preset one-liners; copy glossary (§7.7, §8.5.1, §9.5) | Accurate words a 13-year-old understands; internal state names unchanged |
| R2-15 | Modified | Two one-tap front-door buttons; level/goal asked after the first graded item; cold start from a real exam with quick log (`self_report`, s = 0.5, never clean); warm-up kept for exam-less students; age screen moved to "before the first feature that needs it" with unknown age treated as under-13, counsel to confirm (D22) (§2, §8.10, §10.9, §9.4.1) | Accepted the friction cut; the age-screen move is only safe if the unknown-age state uses the under-13 posture (beacon off), which R2 left implicit |
| R2-16 | Modified | Manifest, install prompt, **data-transfer step** (installed iOS apps keep data separately from Safari), `persist()` calls, storage status, backup nudges, device tests; sync no longer first on the cut line (§10.7, §14.3, R-P3) | Verified: Home Screen apps are exempt from the 7-day cap, but their storage is separate, so install without a transfer would strand existing progress; `persist()` isn't documented to protect a Safari tab [W-1–W-3] |
| R2-17 | Modified | Answer sheet retained; 375 px row spec, sticky header, *Jump to first blank*, current-row rule added; **no auto-advance** on AIME fields (Enter/Next instead) (§9.4.3, §9.9 item 12) | Auto-advance never triggers for one- or two-digit answers and unexpected focus moves hurt keyboard and screen-reader users |
| R2-18 | Accepted | Compact `BookletRow` with ⋯ menu, booklet headers as *Open in my PDF*, two-line bank rows with words not icons, phone coverage summary above the heatmap (§9.3, §9.4.4, §9.4.7, §9.4.9) | Long noisy card lists hurt the daily flow on phones |
| R2-19 | Modified | Light diagram plate in both themes (C20 dark-theme check), placement and zoom rules, minimum label size check C19 computed from build metadata (font pt × scale) with a narrow variant or "Tap to enlarge" (§6.5, §6.6, Appendix A.1) | dvisvgm output usually renders glyphs as paths, so a check on `<text>` elements would find nothing |
| R2-20 | Accepted | Share-progress `/r#` and send-results-back links, fragment-only and identifier-free, in R1.1; under-13 use subject to counsel (D23); class view out of scope (§2.4, §9.2, §15 Phase 6) | Gives coaches and parents a way in without accounts or server state |
| R2-21 | Accepted | Signed-in WAU, 4-week return, logging rate, completion; beacon gains `weeks_since_first_use` and `sessions_this_week` (13+ only); 20% return review threshold (§8.12, §10.8) | Without return metrics the booklet-friction risk had no working trigger |
| R2-22 | Modified | Booklet-workflow test with 5–8 students in Phases 1–2 (D20); Exam Tracker alpha at ~week 8, closed first (D21), with explicit contents and exit criteria; engine, viewer, sync and originals follow in order; never-cut list extended (§14.1, §14.3, §15.1) | Accepted the sequencing; made the alpha closed by default because any public release should wait for counsel's review of the privacy notice, and gave it measurable exit criteria |
| R2-23 | Accepted | `ProblemSurface` interface and pure `surfaceFor` with a unit table; `pdf_viewer` and `self_report` sources added to the schema now; proof-photo plumbing noted for Phase 9 (§10.3, §2.3, Appendix A.2, AT-M1-16) | One abstraction makes Tier M a surface flip instead of new runners |
| R2-24 | Accepted | R-X2 mitigation restated as the five structural advantages; quarterly signed-in check with a user-operated account (§17) | A concrete wedge is defensible; an abstract one isn't |

No finding was rejected outright. Each held up against V1, the evidence base or the verification checks. The modifications fall into three groups: a proposed mechanism had a technical flaw (R2-10 early-sign false positives, R2-17 auto-advance, R2-19 label check); verification added a step the finding missed (R2-16 storage isolation, R2-04 bundle size); or scope was trimmed to protect the alpha and R1 schedule or to stay inside the privacy posture (R2-04 search and previews, R2-06 beta commitment, R2-08 range display, R2-15 age screen, R2-22 closed alpha).
