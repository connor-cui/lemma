# Refinement Round 1: Technical and Scientific Review of Blueprint V0

Reviewer: independent technical/scientific reviewer (did not write V0). Date: 2026-11-17.
Document reviewed: `docs/blueprint/initial_proposal.md` (Version 0), checked against `reports/Competition math trainer research.md` and `research_notes/Competition math trainer research/*.md`.

## Summary verdict

V0 is careful in most of the places where projects like this usually fail. Its rights tiers, build-time KaTeX with sanitizing, the "never AI-redraw a diagram" rule, server grading, the logit core with visible confidence, and the decision not to run online item updates are all sound, and I retain them. The blueprint has four real problems, though.

1. **The difficulty scale is anchored where it is least identified.** All three frozen display knots sit on AMC 8 and AIME. Neither population is linked to the AMC 10 reference by MAA data. The MAA-statistics likelihood also mixes population-marginal logits with person-level logits, and it handles omits and the guessing correction in ways that bias exactly the late items that matter most.
2. **The default content tier (pointer) quietly breaks the data pipeline and the product claims.** The Page Visibility timer reads near zero when the student is reading the problem in another tab. The only practical link targets show the solution next to the problem. Abandoned, skipped and "too hard" serves are not logged. Under-13 and signed-out users contribute no calibration data at all. And the accessibility and spoiler-safety advantages don't apply to the roughly 99% of R1 problems that are pointers.
3. **Several concrete implementation errors would block a coding agent or ship bugs.** The CSP as written breaks KaTeX's inline styles, and its nonces cannot work on static HTML. The D1 write budget is undercounted; I verified that index writes and deletes both count. Per-export salted hashes break the longitudinal linkage the model needs. The difficulty predictor, dedup and LLM tag suggestions all need problem text that V0 says it won't store. `seenRecently` and `daysSinceTopic` have no data source in `user_state`. And dynamic routes like `/s/{spec}` cannot be served from static assets.
4. **The MVP is too large for one maintainer plus one volunteer.** The biggest items are tagging about 6.5k problems with 44 techniques, a full Tier M PDF pipeline built before any permission exists, weekly NUTS refits and LightGBM.

None of this is fatal. Most fixes make the system simpler.

---

## Findings

Severity: **Critical** = would produce wrong results, broken pages or a design that cannot work as specified. **Major** = significant error in correctness, cost, legal posture or feasibility. **Minor** = local fix or clarification. **RETAIN** marks a challenged V0 design that I judge sound.

### A. Difficulty scale and calibration

#### R1-01 — Critical — §6.1, §6.2, §6.3: the frozen display knots sit on the two least-identified populations
**Issue.** The display map is pinned by K1 = AMC 8 #1–5, K2 = AIME #1–3 and K3 = AIME #14–15. The logit origin, though, is the AMC 10 population (§6.2). In the MAA data, the only link between populations is the AMC 10/12 shared items, which identify μ₁₂ − μ₁₀. Nothing in MAA data links AMC 8 to AMC 10, because they share no items, and V0 itself says AIME is "provisional at best" until site users link it (§6.3). So the slope and intercept of the whole 0–10 display come from two population offsets (μ_AMC8 and μ_AIME) that have essentially no data before users arrive. Freezing v1 on those knots freezes their error. Once linking data arrive and correct the offsets, every AMC 10/12 display value moves. Under V0's own §6.1 rule (a v2 may not move a calibrated value by more than 0.25) that is a breaking change for the whole bank.
**Evidence.** V0 §6.3 "AIME shares no items with AMC 12 … provisional at best"; [notes: difficulty_calibration §Q2] (only AMC 10/12 same-year items are common items; AIME linking uses a truncated-population assumption plus AoPS anchors); no AMC 8 linking mechanism is described anywhere in V0 or the notes.
**Correction.** Put the frozen knots inside the identified block, which is AMC 10 and AMC 12 linked by shared items. For example: K1 = AMC 10 #1–5 median → 1.25, K2 = AMC 10 #11–15 → 2.0, K3 = AMC 12 #21–25 → 4.0 (exact display values to be set against the AoPS table). Or define D as an affine map D = α + β·b with α and β frozen at v1. AMC 8 and AIME values then become *estimates* on that scale, with their own offset uncertainty carried into `d_sd`. The current K1–K3 groups become sanity checks instead of constraints. Add a rule: an AMC 8 or AIME item cannot be `calibrated` until its population offset has a posterior SD below a set threshold (START: 0.2 logit) from common-person site data. Also note a small misreading: the AoPS page puts the *easiest* AIME 1–3 at 2 and the *usual* AIME 1–3 at 2.5 [notes: competitors_and_ratings §E], so K2 = 2.0 sits at the low end.

#### R1-02 — Critical — §6.3 (MAA likelihood): population percent-correct is not μ − b, and the guessing and omit handling is biased
**Issue.** There are three statistical errors in `logit((p−c)/(1−c)) ~ Normal(μ_pop − b, σ_maa)`.
1. **Marginal vs conditional logits.** A population's percent correct is the *average* of P over that population's ability distribution, not P at the mean ability. For a logistic curve averaged over N(μ, σ²), logit(p̄) ≈ (μ − b)/√(1 + πσ²/8). Population logits are therefore compressed by a factor that depends on each population's ability spread, and that spread differs between AMC 8, 10, 12 and AIME. Mixing these compressed logits with per-person site logits puts the two sources in different units. The shared-item link μ₁₂ − μ₁₀ is also distorted.
2. **The guessing correction fails when p ≤ c.** Many late AMC items have about 20% correct or less. For example, 2010 AMC 8 #25 had 18.41% correct [notes: difficulty_calibration §Q2]. Then (p − c)/(1 − c) ≤ 0 and the logit is undefined. A coding agent will hit NaNs.
3. **Omits are not missing at random.** V0 treats omits as missing, so p becomes correct/answered. Under AMC scoring (1.5 points for a blank), the students who answer are the confident ones. Answerer-only p therefore makes high-omit items look *easier* than they are: 2011 AMC 10A #25 had about 83% omitted. Counting omits as wrong makes them look harder. The research note said "treat omits as missing … **or model them separately**"; V0 dropped the second option.
4. V0 never says whether p is a share of all takers or of answerers. MAA tables report the share choosing each option plus omits, so both can be computed.
**Evidence.** [notes: difficulty_calibration §Q2] (2010 AMC 8 #25 = 18.41% correct, 11.71% omitted; 2011 AMC 10A #25 ≈ 83% omitted; "or model them separately"); standard logistic-normal approximation.
**Correction.** Model each MAA item-population cell as a Binomial (or Beta-Binomial, because the n of about 10⁵ is otherwise overwhelming) with success probability ∫ [c + (1−c)σ(θ − b)] N(θ; μ_pop, σ_pop²) dθ. Compute it with 15–20 Gauss–Hermite nodes, which is cheap in NumPyro, and give σ_pop a weakly informative prior per contest population. Model omits explicitly with a two-step "attempt → correct" tree: P(attempt) depends on θ − b and on position/time, and correctness is conditional on attempting. If that is too much for R1, fit both bounds (omit = missing, omit = wrong) and give items with omit rate above 40% (START) a wide σ, so they cannot act as tight anchors. Add a fixture test with p < c.

#### R1-03 — Major — §6.2, §6.3: year effects are unidentified from MAA data
**Issue.** Each contest-year has its own μ_pop(c, y), and the hierarchical prior also has γ_year. MAA data contain no items shared *across years*. So μ₁₀(y) is perfectly confounded with that year's mean item difficulty and with γ_year. The "AMC 10 takers pooled over years" origin is not defined until one of those is constrained. A second problem: the linking result that "about 5 anchors suffice" holds only **without DIF**. Shared AMC 10/12 items sit 0–3 positions later on the AMC 12 [notes: competitors_and_ratings §E], so they carry speededness/position DIF, which matters most for late items.
**Evidence.** [notes: difficulty_calibration §Q1] ("five items should be adequate" *without DIF in the anchor set*); V0 §6.3 table.
**Correction.** State the identifying assumption explicitly: μ₁₀(y) = 0 for every year, or a random walk across years with a small SD (START: 0.1 logit/year) that only site common-person data can move. Drop γ_year from the item prior or give it a tight prior. Include position on each form as a covariate in the attempt/omit part of R1-02. Screen shared items for DIF (residual on the AMC 12 form vs the AMC 10 form) before using them as anchors. R-D2's "residual > 2 SD" trigger covers part of this.

#### R1-04 — Major — §6.3–§6.5, §15 R-C1: what can be calibrated before and soon after launch is much less than V0 implies
**Issue.** Before users exist, only items with MAA statistics can be `calibrated`. Per the notes, those are AMC 8/10/12 for roughly 1999–2012 through Wayback, and the archived numbers have **not** actually been retrieved [notes: competitors_and_ratings §E gaps]. AIME has nothing after 2010. Problems from 2013–2026, the ones students practice most, start as `prior_only`. After launch, `calibrated` without official statistics needs n_clean ≥ 100 per item. At 500 signed-in DAU × 12 attempts × about 50% clean first attempts, the site collects about 3k clean responses a day. 7k items × 100 = 700k responses, about 8 months even if serving were uniform, and adaptive serving concentrates on items near the user's level. The SD gate is not the binding constraint. With c = 0.2 the information per response is about 0.15 at best, so sd_D < 0.35 (about 0.45–0.55 logit at the likely D-per-logit slope) needs about 30–45 responses. n ≥ 100 is three times stricter than the SD rule needs.
**Evidence.** V0 §6.5 table; [report §5] badge thresholds; [notes: difficulty_calibration §Q2] ("No public per-problem AIME percent-correct data after 2010"). Easy2Hard-Bench may widen coverage. Its Hugging Face card lists `item_difficulty`/`rating` columns, sample AMC rows from 2003–2021, and licence CC BY-SA 4.0 (see Verification research).
**Correction.** (a) Make extracting the MAA/E2H numbers a Phase 0–1 task with a coverage table (exam-years × items with statistics), and set R1 expectations from that table. (b) Base `calibrated` on posterior SD (sd_D < 0.35) plus a floor of n_clean ≥ 30 (the report's 30-response rule), not 100. Then validate the badge empirically: items labeled `calibrated` should hit nominal 80% interval coverage on held-out responses. (c) Change the R-C1 trigger from "% calibrated < 10%" to "% of *served* items that are at least provisional".

#### R1-05 — Major — §6.3, §9.7: the weekly NUTS joint model is heavier than the data justify, and its ADVI fallback corrupts the badges
**Issue.** Persons as weekly random walks means users × weeks latent parameters (for example 1k users × 52 weeks = 52k), plus 7k items, population and hierarchy parameters. Weekly NUTS on a laptop is feasible but slow and fragile. Divergences under random walks are common. The stated fallback, ADVI (mean-field), systematically underestimates posterior SDs, and those SDs drive the `calibrated` badge directly. A fast refit would therefore make the site *overclaim* calibration.
**Correction.** For R1: (1) fit the MAA/E2H + hierarchical prior model once with NUTS and save it as the v1 base. (2) For site data, use *fixed-person* calibration: hold θ at the learner model's estimates, inflated by their SD, and update items by a cheap conjugate/Laplace step or a small NUTS fit over items only. Run it monthly, or weekly once volume justifies it. (3) Forbid deriving confidence states from ADVI. If ADVI is used, every item in that run is capped at `provisional`. (4) Keep the full joint model as a quarterly validation job.

#### R1-06 — RETAIN with note — §6.1: 1PL with a guessing floor, discrimination fixed at 1
**Assessment.** Sound for sparse data, for the reason the notes give: 2PL discrimination is poorly identified with few responses. The cited evidence is weaker than V0 says, though. Easy2Hard-Bench fit IRT "to the human item difficulty statistics", meaning aggregate percent-correct (see Verification research). Aggregate percent-correct cannot identify discrimination, so "1PL beat 2PL through 4PL on MAA data" is not evidence about response-level fit. Reword §6.1 to justify 1PL by sparsity and parsimony, and cite E2H only as precedent.

#### R1-07 — RETAIN — §6.4: no online item updates; weekly batch refits
**Assessment.** Correct. Likelihood-based batch estimation is not biased by adaptive item selection, provided selection depends only on data the model also sees. Online Elo on both sides is where the variance inflation comes from [report §5]. One condition is not met yet: the selector uses θ updated from *all* attempts (re-attempts, hinted attempts), but calibration sees only clean first attempts, and abandoned or skipped serves are dropped (R1-12). Fix those, and log selection propensities (R1-12), so the ignorability argument actually holds.

### B. Pointer tier, rights and content supply

#### R1-08 — Critical — §7.2 (time handling), §6.3 ("clean" definition), §8.4.3 (Tier P flow): the visibility timer breaks for pointer problems
**Issue.** Active time comes from the Page Visibility API, which excludes time the tab is hidden. In Tier P, the student reads and solves the problem in *another tab or window*. On phones that always hides our tab, and on desktop it does too unless the windows are side by side. So `active_ms` for most pointer attempts is just the time spent entering the answer. Three things follow. The "clean" rule (active time ≥ 20 s) will exclude most pointer attempts from calibration, or let everything in if relaxed. The slow-correct weighting and the time caps become meaningless. And the "median minutes per solved problem" on /progress is wrong. Tier P is the R1 default, so this hits most of the data.
**Correction.** Add `timing_mode ∈ {visible_active, wall_clock_pointer, booklet}` to `attempt`. For Tier P, measure wall-clock time from the *Open problem* click (or *Start timer*) to submit, capped at 30 minutes, and do not use the visibility timer. Drop the active-time condition from "clean" for pointer attempts. Keep only "no reveal before answering" plus a minimum of 20 s wall clock. Keep time features off for pointer attempts until replay shows they help.

#### R1-09 — Major — §4.2, §8.4.3: there is no spoiler-free "official source" to link to
**Issue.** V0's PointerCard says "Open … on [official source]", but most problems have no free official MAA page: the MAA sells past papers, and its old statistics pages return 404 [notes: datasets_and_licensing §Q5; competitors_and_ratings §E]. The realistic targets are (a) AoPS wiki per-problem pages, which put the answer and solutions directly under the statement; (b) LIVE problem pages, which show "Answer: C" and the solution before any attempt [report §1]; and (c) printed booklets. So, in practice, the pointer flow (1) bypasses V0's own reveal gate, (2) contaminates "clean first attempts" with solutions the student saw, and (3) makes the product depend on AoPS page structure. It is a click from the user's browser, though, not a fetch from us, so the Trivial failure mode does not apply.
**Evidence.** [report §1] LIVE spoiler behavior; [notes: datasets_and_licensing §Q6] (LIVE "offers free printable PDFs of each past test" with MAA permission).
**Correction.**
- Add `pointer_kind ∈ {aops_exam_page, live_problem, live_pdf, booklet}` and prefer the AoPS *full-exam* page (`…/YYYY_AMC_10A_Problems#Problem_N`), which lists problems without solutions. The anchor format has to be checked by hand in a browser, because AoPS blocks automated clients.
- Use LIVE's printable PDFs as the recommended source for exam answer-sheet mode. They are MAA-permitted; check whether they include answers.
- Add a one-tap "I saw the answer or solution first" control. A tap marks the attempt not clean.
- In calibration, treat pointer attempts as a separate source with its own contamination term (a per-source upward shift in P). At minimum, compare pointer-attempt residuals with Tier O/M residuals before pooling them.
- **RETAIN** the pointer concept itself. Linking out and storing facts (IDs, answer keys, our own tags) is low-risk [notes: datasets_and_licensing §Q5], and it is the only fallback that keeps the whole archive trainable.

#### R1-10 — Major — §1.1, §1.3, §3, §8.8: the accessibility and spoiler-safety differentiators don't reach R1's actual content
**Issue.** §1.3 says the site competes on "a reveal gate and accessible diagrams." In R1 almost every problem is Tier P, so the figure, its alt text and the statement live on AoPS or LIVE. AoPS images carry LaTeX/Asymptote source as alt text, and LIVE's alt text is empty [report §1, §4]. The reveal gate is bypassed per R1-09. These claims only hold for the Tier O starter set, whose size is not fixed (§17-D6). This is not a contradiction with "never publish without diagrams": Tier P publishes no statement, so that rule stays consistent and I retain it. But the competitive positioning and the R1 exit criteria need to say this plainly.
**Correction.** Restate the R1 value proposition as calibrated difficulty with confidence, a review queue, explained picks, custom sets and answer-sheet exams. Treat full-page accessibility as a Tier O/Tier M property. Add an R1 metric for the share of practice served as full text (Tier O). This also makes the MAA permission request (§4.4) the real critical path for the differentiators, not just a nice-to-have.

#### R1-11 — Major — §4.2, §5.6 C11, §13.1: the source of "official answer keys" is unspecified, and C11 will block large parts of the archive
**Issue.** R1 covers "all AMC 8/AJHSME, AMC 10, AMC 12/AHSME and AIME exams for which we hold verified official answer keys", and C11 requires seed key = official key. V0 never says where 268 official keys come from. The MAA does not host them. Booklet PDFs sit on third-party hosts such as isinj.com. Pre-2000 AHSME and AJHSME keys are scarce.
**Correction.** Define a source hierarchy in `content-schema`, stored as `key_source_grade`:
1. MAA booklet PDF, any host, stored with sha256 in the private repo;
2. an MAA-published key page;
3. two independent secondary sources that agree (a dataset column plus a human-read AoPS answer-key page), stored with `key_confidence = secondary` and shown as "Answer key: community-verified" in the flag UI.

Limit R1 to the modern era (AMC 8 1999+, AMC 10/12 2000+, AIME 1983+) and treat AHSME/AJHSME as R1.1.
**RETAIN** the use of dataset *answer columns*. Answers are facts. Using them as seeds that are always re-verified is legally and ethically clean. Credit the datasets in `/about/rights` as a courtesy.

#### R1-12 — Major — §9.5 (serve tokens), §7.2 (skip and override rules), §15 R-P4: unlogged serves and dropped outcomes bias both items and learners
**Issue.** Serves the student abandons are never logged. "Too hard" before answering gives no update. A skip under 30 s gives no update. All three are more likely on harder items, so the missingness depends on difficulty (it is not at random). Hard items look easier and users' θ is inflated. R-P4 rates this impact L, but for calibration it is a systematic bias. There is also an internal inconsistency: `practice_session.n_served` implies a write at serve time, which §9.5 says does not happen.
**Correction.**
- Piggyback at zero extra requests: each `/api/attempt` and `/api/train/next` call carries the list of serve tokens the client received but never answered. The server records them as `outcome = 'abandoned'` in the same D1 batch.
- Add the softmax selection probability (`sel_p`) to the serve token and to `attempt`. Propensities then exist for inverse-propensity analyses, and the ignorability argument in R1-07 can be checked.
- For calibration, treat `too_hard`, quick skips and abandonment as an extra response category (or as wrong in a sensitivity run). Report how much item b changes between the two treatments.
- Update `n_served` only at session end.

#### R1-13 — Major — §6.3, §9.8, §12.2: under-13 and signed-out users contribute nothing to calibration
**Issue.** Local mode sends only stateless grade requests, so no responses are kept. Under-13 students are a large part of the AMC 8 audience, and 13+ users rarely practice AMC 8. With no MAA link between AMC 8 and AMC 10 either (R1-01), AMC 8 calibration is starved. All signed-out users are lost too.
**Correction (counsel to confirm).** Add an optional anonymous response beacon, batched once per session. It sends `{problem_id, correct, is_first, is_clean, θ_band (rounded to 0.5 D), release_id}` with no identifier, no cookie and no session linkage. Items can be calibrated from these with θ treated as a known covariate (fixed-person calibration), so no person linkage is needed. Because nothing persists and nothing links to a person, the beacon should fall outside COPPA "personal information", but the IP address on the request is a persistent identifier under the FTC's definition. Process it only under the internal-operations exception (no storage, no profiling). See Verification research for the FTC FAQ. Make the beacon a §17 decision (D13), on by default for 13+ signed-out users and counsel-gated for under-13.

#### R1-14 — Major — §6.6, §6.7, §7.3: text features, dedup and LLM tag suggestions need problem text V0 says it won't store
**Issue.** For Tier P, the content store has no statement text, only our ≤90-character synopsis (§4.2), and D1d defaults to no local text similarity. Yet §6.6 uses statement and solution length, LaTeX structure counts and sentence embeddings. §6.7 de-duplicates with "normalized-text hashes plus MinHash", and §7.3 shows LLM tag suggestions that need the text. For MAA items none of these can run, and the training targets for the text model would be exactly those MAA items.
**Correction.** In R1, delete LightGBM and CORAL. For MAA items, the new-item prior *is* the hierarchical prior in §6.3 (contest × position × year × topic), so LightGBM duplicates it. Revisit when Tier M text exists or Tier O has a few hundred calibrated items. De-duplicate MAA items from metadata (the official shared-item lists in the booklets, curated by hand, as §6.3 already says). Add an explicit decision D1e: may the maintainer keep a *private, never-published* local text corpus for internal analysis? If not, remove LLM tag suggestions from R1.

#### R1-15 — Major — §7.3, §14 Phase 2: tagging cost and the κ protocol are not feasible as written
**Issue.** About 6.5k problems × (1–2 topics + 1–3 techniques chosen "from the main idea of the official solution") at 3–5 minutes each, plus a ≤90-character synopsis with "no numbers from the statement" at 1–2 minutes, comes to about 450–750 person-hours. Phase 2 lasts 5 weeks with "the user plus at least 1 volunteer" (§17-D4). Per-technique κ with a 10% *random* double-tag sample cannot be estimated for rare techniques. Pick's theorem or Ptolemy may get 0–2 positives in a 650-item sample, which makes κ undefined or its CI uninformative. So the "merge if κ < 0.6" rule cannot run.
**Correction.**
- R1 tags **topics only** (18) across the R1 exam range.
- Techniques are tagged first for a priority subset (for example AMC 10/12 and AIME 2010–2026), the rest later.
- Choose double-tagging per technique, so each technique gets at least 20 positives, and report κ with bootstrap CIs. Merge or redefine when the CI upper bound is below 0.6.
- If D1e allows it, let LLM pre-suggestions populate the review UI for a human to confirm. That is not auto-application, and it roughly halves tagging time.
- Make the synopsis optional in R1. The ID plus tags is enough for the bank row.
- Re-estimate the Phase 2 schedule from a measured pilot of 3 contest-years, as M2 already plans.

### C. Learner model, selector and explanations

#### R1-16 — Major — §7.6 T2, §8.4.6: the weak-topic evidence uses the wrong statistic under adaptive serving
**Issue.** The selector targets about 70% predicted success in *every* topic, using θ_t. If it works, raw success rates converge across topics, so "k of n vs k2 of n2 elsewhere" loses the signal and also mixes in difficulty differences. The real evidence is in observed vs expected outcomes. T2 also tests 18 topics against a 2-SE gate on every pick, so false "weak topic" chips will appear regularly.
**Correction.** Gate T2 on the topic residual: z = Σ(y − P̂)/√ΣP̂(1 − P̂) over the topic's attempts in 60 days. Require z ≤ −2 after a Holm correction across topics with n ≥ 8, or a posterior P(θ_t < 0) > 0.9 under the existing n/(n + 5) shrinkage. Reword it as: "You solved 4 of your last 11 Counting problems; at your level we'd expect about 7." The same fix applies to the "Weakest right now" line on Home and to the *Practice 10* buttons.

#### R1-17 — Major — §7.2 (uncertainty), §2.2, §8.4.6: the "likely range" bands are false precision until they are validated
**Issue.** θ moves by an Elo step with U(n), while its SD follows a Glicko-style information update. The two are not one posterior. The SD shrinks on every attempt, including half-weight re-attempts that partly reflect memory. "Level 3.2 (likely 2.9–3.5)" will therefore be too narrow. The information term P(1 − P) also ignores the guessing floor. The correct Fisher information is (1−c)²σ'(z)²/(P(1−P)), which is smaller.
**Correction.** Use the guessing-corrected information. Make re-attempts and review items count with the weight s in the information update too. Add a replay check: across users, the P10–P90 band should contain the θ re-estimated from the next 20 clean attempts about 80% of the time. Until it passes, show only band words (Getting started / Developing / Solid / Strong), with no numeric ranges.

#### R1-18 — Minor — §7.2: the update rule's error term with a guessing floor
**Issue.** With P = c + (1 − c)σ(z), the log-likelihood gradient with respect to z is (y − P)·(1 − c)σ(z)(1 − σ(z))/(P(1 − P)), not (y − P). The plain Elo error overweights misses on items far above the student's level, where P ≈ c and the response carries little information. Low-ability students then fall too fast after hard stretch items.
**Correction.** Use the scaled gradient (or Pelánek's shifted-logistic Elo exactly), and make it a replay comparison in §7.10.

#### R1-19 — Major — §7.4, §11.2: `seenRecently` and `daysSinceTopic` have no data source
**Issue.** The candidate filter ("not attempted in the last 30 days") and the `seenRecently_j` term need per-problem last-attempt dates. `user_state.status_blob` has 2 bits per problem and no timestamps. Reading `attempt` rows per `/api/train/next` call would cost up to thousands of row reads each and break the read model. `daysSinceTopic` needs per-topic last-practice dates, and `theta_json` stores only [θ, sd, n] per topic.
**Correction.** Add `last_seen_blob`: a u16 day number per `problem_idx`, about 14 KB for 7k problems, well under D1's row limit. Add `last_practiced_day` per topic to `theta_json`. Both are updated in the existing `user_state` write. Mirror them in IndexedDB for local mode.

#### R1-20 — Minor — §7.4: soft scoring lets out-of-band items into a slot
**Issue.** The band term is −|P − mid|/0.1, while goal + weak topic + spacing can add up to 3.5 points, which is worth 0.35 in P. Softmax at T = 1 over the top 50 will regularly put a P ≈ 0.95 item into a stretch slot.
**Correction.** Apply the slot's P band as a hard filter first, widening by 0.05 steps if fewer than 10 candidates remain. Then score within the band. For prior-only items, compute P by integrating over b's SD, not at the mean.

#### R1-21 — Minor — §6.1, §7.6 T3, §8.4.6: two conventions for "half the time"
**Issue.** The scale means "solve about half the time if free-response," but the stretch chip says "students at your level solve problems like this about half the time" for observed P 0.40–0.60, which includes guessing (σ ≈ 0.25–0.5). Users experience the observed rate.
**Correction.** Use observed-rate wording in all user copy ("about half the time, counting lucky guesses") and keep the free-response convention only in `/about/difficulty`.

#### R1-22 — Minor — §7.7 T5: an unsourced factual claim shown to users
**Issue.** "AMC 10 #16–20 is the range that typically separates qualifiers" is a factual claim with no source.
**Correction.** Derive the goal table from historical AIME cutoffs (AoPS "AMC historical results", read by hand) with a citation in `goals.ts`, or drop the factual phrasing.

#### R1-23 — Minor — §14 M4 (local-mode parity test): cross-engine determinism
**Issue.** ECMAScript does not require `Math.exp` to be correctly rounded, so V8 (Worker, Chrome), JavaScriptCore (Safari) and SpiderMonkey (Firefox) can differ in the last bit. Seeded softmax sampling can then pick different items near a boundary, and the parity test will flake on the cross-browser matrix.
**Correction.** Quantize scores (for example to 1e-6) before the softmax, use a small deterministic `exp` in `packages/core`, or define parity as V8-to-V8 plus an approximate check elsewhere.

### D. Evaluation and leakage

#### R1-24 — Major — §7.10 (offline replay): item parameters leak future data
**Issue.** Replay "uses prior data only" for the learner, but the item b values come from refits that include *later* attempts, sometimes including the very response being predicted. Re-attempts (memory), review items (selected because they were missed) and adaptive selection also inflate or distort AUC and log loss.
**Correction.** Use time-sliced item parameters: the refit snapshot that existed at each replay week, or item parameters estimated on a disjoint set of users. Report metrics separately for clean first attempts, re-attempts and review items. Use the first-attempt metric as the adoption criterion.

#### R1-25 — Major — §6.7: grouping for the difficulty-model splits
**Issue.** GroupKFold "on contest-year" puts the AMC 10A and AMC 12A of one year in different groups, yet they share canonical problems. A shared item's b would then sit in train (through one slot) and test (through the other).
**Correction.** Group on **year-variant family**: {AMC 10A, AMC 12A} of year y is one group, as are {10B, 12B} and each AIME. The temporal split already avoids this. Since R1-14 drops text models, the remaining §6.7 evaluation is mainly the hierarchical prior against held-out MAA/E2H statistics, which is cheap and worth keeping.

### E. Platform, cost and security

#### R1-26 — Critical — §12.1 (site CSP): the policy breaks KaTeX, and its nonces cannot work on static pages
**Issue.**
1. `style-src 'self'` with no allowance for inline styles blocks `style=""` attributes. KaTeX's HTML output relies on them for struts and vertical-list heights, so math renders broken or misaligned. Nonces and hashes do not cover style *attributes*, except through `'unsafe-hashes'` per value, which is impractical.
2. `script-src 'nonce-…'` needs a fresh nonce per response. `/p/*` and the other pages are static assets with no Worker on the request, so a nonce cannot be minted. Running the Worker first for HTML would spend the 100k/day request budget on every page view, and `_headers` rules do not apply to responses the Worker generates.
3. Astro inlines small stylesheets by default (`build.inlineStylesheets: 'auto'`, under 4 KB) and emits inline island scripts. Both are blocked by the policy as written.
**Evidence.** Astro configuration reference (security.csp emits a per-page `<meta>` with script and style hashes; allows `{ resource: "'unsafe-inline'", kind: "attribute" }` for style attributes; `build.inlineStylesheets` defaults to `auto`); Cloudflare Workers `_headers` docs (custom headers apply to static asset responses, not to Worker-generated responses; 100 rules). See Verification research.
**Correction.**
- Enable Astro `security.csp` (hash-based, meta tag) with the style-attribute allowance. Script and inline-style *elements* stay hash-restricted, and only style attributes are relaxed, which is low risk because DOMPurify already strips scripts and event handlers.
- Deliver the directives a `<meta>` CSP cannot carry (`frame-ancestors`, plus `X-Content-Type-Options` and the rest) through `_headers`. Do **not** repeat `script-src` in the header: both policies are enforced together, so a header `script-src 'self'` would block Astro's hashed inline scripts.
- Add a Playwright check that fails on any `securitypolicyviolation` event on every template (extend AT-M1-06).
- Drop "Trusted Types where supported" from R1 unless it is tested.

#### R1-27 — Major — §10.2, §11.2: the D1 write budget is undercounted (index writes and deletes verified)
**Issue.** Cloudflare's D1 pricing page confirms that "Indexes will add an additional written row when writes include the indexed column" and that writes include `INSERT`, `UPDATE` and `DELETE` (checked 2026-11-17). Recounting V0's schema:
- `attempt` insert = table row + `attempt_user_time` + the implicit index behind `UNIQUE(user_id, idempotency_key)` = **3** rows, plus a probable fourth for `sqlite_sequence` because of `AUTOINCREMENT` (whether D1 bills it is unverified);
- `user_state` = 1;
- `review_item` upsert ≈ 0.35 × (row + `review_due` index) ≈ 0.7;
- `practice_session` counters, if updated per attempt, = 1.

That is about 5.7–6.7 rows per attempt, not about 4, or about 75–86 rows per DAU with sessions and overrides. The free ceiling is about **1,150–1,350 DAU**, not 1,900.

Deletes count too. Deleting an account with 5k attempts writes about 15k rows (15% of a day's budget), and the 18-month retention job costs the same per user.
**Correction.**
- Drop `AUTOINCREMENT`.
- Make `attempt` a `WITHOUT ROWID` table with `PRIMARY KEY (user_id, created_at, idempotency_key)`. One structure then serves idempotency and the per-user time scan (enforce idempotency with `INSERT … ON CONFLICT DO NOTHING` on the key prefix, or keep a 26-character ULID key whose time prefix makes collisions harmless).
- Export by a `(created_at, user_id)` high-water mark with a 7-day late-arrival window, because offline sync delivers old `client_ts` values late.
- Throttle account deletion: immediately revoke sessions and delete `user`, `user_profile`, `user_state` and `bookmark`, then purge `attempt` in chunks within a daily write allowance. The privacy notice says "fully removed within 7 days" (counsel to confirm).
- Update the §10.2 table and the 80k/day upgrade trigger.

#### R1-28 — Major — §9.1 spike, §9.6: Better Auth on Workers Free (conditionally RETAIN)
**Assessment.** The Better Auth docs say D1 is supported through the built-in Kysely adapter (pass `env.DB`) and that migrations must run programmatically, because the CLI cannot reach D1. Community threads (2025) report "Worker exceeded CPU time limit" on Free during **email/password** sign-up and sign-in. The one accepted answer recommends upgrading; another user traced the error to a CORS misconfiguration. OAuth-only avoids password hashing, so it is plausible within 10 ms. The OAuth callback, which makes several adapter calls plus token handling, is the route at risk, not session reads. V0's spike measures a "hello-world session read", which is the wrong test.
**Correction.**
1. The spike must measure p99 CPU on the real OAuth callback and on `GET /api/session` with production config, cold and warm.
2. Use one migration system: generate Better Auth's tables into the Drizzle schema and manage everything with drizzle-kit, instead of `getMigrations` plus drizzle-kit with foreign keys across the two. D1 enforces foreign keys by default, so migration order matters.
3. Check whether Better Auth lets you rename cookies to the `__Host-` prefix. If it does not, accept `__Secure-` with `Path=/` and no `Domain` attribute.
4. Disable Better Auth's default IP-address and user-agent capture on sessions (verify the option name in the installed version), to match "OAuth subject and email only."
5. **Change the fallback order.** If any spike fails, the first fallback is **Workers Paid ($5/month)**, which removes the 10 ms CPU limit, not the Supabase Hybrid rewrite. Keep the Hybrid fallback only for a platform-terms change.

#### R1-29 — Minor — §9.5, §12.1: rate limiting (verified)
**Assessment.** The Workers `ratelimit` binding is GA (changelog 2025-09-19). Its limits are per Cloudflare location and eventually consistent, and the period must be 10 or 60 s. The binding docs do not say whether it is on the Free plan, so test it on the first deploy. WAF rate limiting on Free gives **1 rule, a 10 s period, counting by IP, a 10 s mitigation timeout**. An in-isolate token bucket is close to useless, because requests spread across many isolates and locations.
**Correction.** Use the free WAF rule as a coarse per-IP shield on `/api/*` (START: 60 requests per 10 s). Use the `ratelimit` binding for `/api/grade` (30/min) and the auth endpoints if a deploy accepts it. Otherwise keep the D1 bucket only for auth (low volume) and drop the in-isolate bucket. Keep the per-user limit in `user_state` as V0 has it.

#### R1-30 — RETAIN — §9.5: answer keys in the Worker bundle
**Assessment.** Sensible. 7k keys are a few tens of KB against the Worker size limit, which the Cloudflare limits page now gives as 64 MiB uncompressed with no compressed limit (that resolves the report's OpenNext 3 MiB question). It costs 0 D1 reads per grade. The keys are not really secret, because `/api/grade` returns the answer and AoPS hosts keys, so the purpose is grading integrity for signed-in statistics, which the bundle achieves. Two caveats: a corrected key needs a redeploy, which is acceptable within R-D1's 48 h; and never upload source maps or CI artifacts containing `keys.generated.ts` anywhere public.

#### R1-31 — RETAIN with test — §9.4, §16 AT-M1-11: the CPU budget for recommendation scoring
**Assessment.** Scoring 2k–7k candidates is a single pass of simple arithmetic plus a top-50 partial sort, far under 1 ms in a warm isolate. Parsing the item table counts toward the 1 s startup limit, which is documented separately; the docs do not say whether startup CPU counts per request. The real risk is the auth and session work on the same request (R1-28). Keep the benchmark, but run it inside the full request path (session check + D1 read of `user_state` + scoring), not as a standalone stub.

#### R1-32 — RETAIN with corrections — §9.1 (search), §9.4 (index)
**Assessment.** MiniSearch is the right call. Pagefind writes one `.pf_fragment` per indexed page plus index chunks, so about 7.5k pages would add about 7k+ files, for about 14.5–15k total. That is under 20,000 but uses most of the headroom, and Paid allows 100,000. Since Tier P pages contain little more than the synopsis, Pagefind would index almost nothing extra.
**Corrections.**
1. Synopses are already in each shard's parallel `strings` JSON, so build the MiniSearch index from those and drop the separate `search.json`.
2. Size check: about 7k × 120–150 B of strings comes to roughly 250–350 KB gzipped in total. A single AMC 12/AHSME shard (about 2.5k records) will exceed the 60 KB budget if strings count toward it. Either budget binary and strings separately or load strings lazily.
3. The listed fields add up to 21 bytes, not 24. Specify padding to 24 for alignment.
4. **`problem_idx` must be stable and append-only across releases**, because `status_blob` and `last_seen_blob` are indexed by it. Re-numbering would corrupt every user's status. Add a build check.

#### R1-33 — Major — §8.2, §8.4.4: dynamic routes cannot be served from static assets
**Issue.** `/s/{spec}` is listed as "static + island", but static output cannot prerender arbitrary spec paths. The same applies to `/sessions/{id}`, which has a dynamic ID. Without a Worker route (which costs requests) or a single-page-app fallback (which turns real 404s into app shells), these URLs return 404.
**Correction.** Use `/s#<spec>` (a hash fragment that never reaches the server) and `/sessions/run?id=…`, or `/sessions/run#id`. For the second slot of a shared AMC 10/12 problem, use `_redirects` to the canonical slug, and count the redirects against the static-redirect limit (verify).

#### R1-34 — Major — §12.1 (data exports): salted hashes per export break the model, and deletion does not reach local exports
**Issue.** "Pseudonymous user IDs replaced by per-export salted hashes" means the same user gets a different ID in each weekly incremental export. That breaks the person random walk, common-person linking (the AIME link in §6.3) and replay by user. Separately, account deletion purges D1, but the user's rows stay in `~/trainer-data/*.parquet`.
**Correction.** Use one stable keyed pseudonym, HMAC(secret_pepper, user_id), with the pepper kept outside the analysis data and rotated only with a full re-export. The deletion flow should write the pseudonym of each deleted user to a tombstone list that `pnpm data:export` applies to local files before every analysis run. State this in the privacy notice.

#### R1-35 — Major — §2.2, §9.6, §12.2: the age screen is inconsistent and not fully neutral
**Issue.** §2.2 has Daniel "confirm he is 13 or older", which reads as a checkbox. FTC staff guidance says a checkbox like "I am over 12" is not neutral. §9.6 specifies a birth-year select, which is better. Nothing stops a child from going back and entering a different year, and the FTC recommends a cookie to prevent this. Separately, IP addresses are persistent identifiers under COPPA. V0 notes this for counsel, but the Workers logs and observability settings that would keep IPs are not specified.
**Evidence.** FTC "Complying with COPPA: FAQs" (D.7, H.3: neutral screens, back-button prevention; C.5: an IP address is a persistent identifier; F.2: limits on the internal-operations exception), fetched 2026-11-17.
**Correction.**
- Use one neutral birth month-and-year select everywhere, and make sure no copy reveals the cutoff before the screen.
- Store `age_screen = under13` locally (localStorage/IndexedDB, never sent to the server) and honor it on return.
- Turn Workers observability/log persistence off, or set head sampling to 0, for `/api/grade` and any route local mode uses. Document that per-IP rate limiting is the only use of IP (internal operations).
- Keep counsel review as the launch gate.

#### R1-36 — Minor — §9.5: a GET with side effects, and serve-token hygiene
**Issue.** `GET /api/solution/{id}?reveal=1` records `revealed` and queues a review. SameSite=Lax cookies are sent on cross-site top-level GET navigations, so a third-party link can change state. Serve tokens have no expiry check, are not bound to the session, and break on the 6-month secret rotation.
**Correction.** Make reveal a `POST`. Add `exp` (START: 24 h) and `session_id` to the token MAC, plus a `kid` so the old and new secrets are both accepted during rotation.

#### R1-37 — Minor — §10.2, §10.4: request budget and offline sync
**Issue.** Anonymous local-mode grading draws on the same 100k request pool. 5k anonymous visitors a day × 12–15 grades is 60–75k requests, which would bind before D1 does. Queued attempts all syncing "after 00:00 UTC" creates a midnight spike that spends the new day's write budget at once.
**Correction.** Grade a whole exam answer sheet in one request. Add a separate usage alert for anonymous grade volume. Add random jitter (0–6 h) to offline sync after reset.

#### R1-38 — Minor — §9.1 (R2 for diagrams), §16
**Issue.** R1 has only the Tier O starter set's diagrams (tens to hundreds of files). The R2 bucket pair, the custom `assets.` domain and the sandbox CSP add setup and a local-emulation dependency (AT-M1-05) before they are needed.
**Correction.** Serve R1 diagrams from static assets under `/d/{sha256}.svg`, with the sandbox CSP and `nosniff` set through a `_headers` rule for `/d/*`. Keep `<img>`-only embedding, which is what makes an SVG script-inert. Move to R2 when diagram files pass about 2k or Tier M arrives. Keep the content-addressed naming so the move needs no record changes.

### F. LaTeX and diagram pipeline

#### R1-39 — Minor — §5.1 (Normalize): two "safe" transforms are not always safe
**Issue.**
1. Converting `\(…\)` → `$…$` goes in the wrong direction. AMC text has many money amounts (`\$2.50`), and single-`$` delimiters make the currency/math split ambiguous, which is the C03 warning case.
2. Trimming whitespace inside delimiters breaks a trailing control space: `$5\ $` becomes `$5\$`, which changes the token.
3. Entity unescaping must come before math tokenization, or `&amp;` inside `align` will not become an alignment `&`.
**Correction.** Unify toward `\(…\)` and `\[…\]`. Trim only whitespace not preceded by a backslash. Fix the order: entity unescape → tokenize math → other transforms. Add one bad fixture for each case.

#### R1-40 — Major (for Tier M only) — §5.6 C16: the round-trip guard doesn't cover the step most likely to change meaning
**Issue.** For PDF sources, the "original" is a PDF. The first LaTeX is the hand-entered or OCR'd transcription, and transcription errors are the main way meaning changes. C16 only compares that transcription with its normalized version. For macro mappings, comparing "with compatibility macros" is circular, because the same mapping produces both sides.
**Correction.** Add a check C17 that compares the numbers and variable letters in the rendered statement against the OCR text of the PDF crop, as multisets. A mismatch blocks publication unless a reviewer acknowledges it. Require double-entry transcription (two people, then a diff) for Tier M. Specify the MathML canonicalization (attribute stripping, `mrow` flattening) in `packages/render`.

#### R1-41 — Minor — §5.6: checks that will produce many false failures
**Issue.**
- **C10.** "The correct choice's content does not appear in the statement" fails whenever the answer is a small number that appears anywhere in the text (for example "(C) 2").
- **C05.** The regex with `below` and `above` matches "below 100", "the integers above", and so on.
- **C07.** OCR on small rasters often misreads labels, and V0 makes any mismatch a fail.
**Correction.** C10: check only the synopsis and alt text for small answers, and the statement only for answers of 3 or more digits or non-trivial expressions. C05: narrow the pattern to `\b(shown|figure|diagram|pictured)\b` plus "below"/"above" only when followed by "figure" or "diagram" within 3 words. C07: make OCR-on-raster mismatches a **warn** that needs a reviewer note, and a fail only for SVG-to-SVG comparison.

#### R1-42 — RETAIN — §5.2, §5.4, §12.1 rendering security
**Assessment.** The build-time KaTeX settings (`trust:false`, finite `maxExpand`/`maxSize`, a frozen macro table, `globalGroup:false`), DOMPurify with nothing changed after sanitizing, SVGs only through `<img>` with `nosniff` and a sandbox CSP, and the Asymptote sandbox are all correct and match the evidence. Versions checked: KaTeX 0.19.1 is the current npm `latest`. DOMPurify 3.4.18 exists but was published on 2026-11-14, so pin it only after a short soak, or pin 3.4.17. The rule that no diagram is ever AI-redrawn or traced is right, and it is consistent with the content strategy (see R1-10).

### G. Scope and internal consistency

#### R1-43 — Major — §13, §14: the MVP is too large for the stated team; cut or defer these items
| Item | V0 | Recommendation |
|---|---|---|
| Tier M PDF extraction, three-pane review UI with SSIM/OCR diagram strip, second reviewer | Phase 3, before any permission | Build only the Tier O YAML + Asymptote path and a minimal review page in R1. Build the Tier M tooling when permission arrives (Phase 8). |
| Weekly NUTS joint model with person random walks | Critical path to R1 | One NUTS fit of MAA/E2H + prior. Monthly fixed-person site refit (R1-05). |
| LightGBM/CORAL new-item model | R1 | Cut (R1-14). |
| 44 techniques on all problems | R1 | Topics on all, techniques on a priority subset (R1-15). |
| Experiment assignment infrastructure | Ships in R1 | Defer to the experiment phase. Keep only the `arm` column. |
| R2 + `assets.` subdomain | R1 | Static assets plus a `_headers` rule (R1-38). |
| Hybrid (Supabase) fallback documentation | M1 spike result | $5 Workers Paid is the fallback (R1-28). |
| Custom binary shards | R1 | Acceptable, but a per-contest JSON array of tuples loaded into typed arrays is simpler and probably meets the same budget. Benchmark before committing to the binary format. |

**RETAIN** for R1: the shared `packages/core` (browser + Worker), serve tokens, the Leitner ladder, evidence-gated explanation templates, and local mode with export/import. Each is small and central.

#### R1-44 — Minor — internal inconsistencies a coding agent will trip on
1. **Phase numbers.** §2.3 calls the olympiad phase "Phase 7", but §14 has it as Phase 9. §7.9 puts distractor notes in "Phase 6", §7.10 puts the online test in "Phase 6" and §13.2 puts the print builder in "Phase 6", but §14 puts all three in Phase 7.
2. **Placement length.** "6–8 items" (§7.7), "8-problem placement" (§2.2) and "6-problem warm-up" (§8.4.1).
3. **Status bits.** `status_blob` has 2 bits (none / attempted / solved / missed), but the bank's "My status" filter also needs *solved with hint*, *revealed* and *bookmarked*. Use 4 bits per problem or separate bitsets.
4. **Session writes.** `practice_session.n_served` implies a write at serve time, which contradicts §9.5 (see R1-12).
5. **Time limits.** `contest_exam.time_limit_s` gives 2400 for AMC 8 (40 min). Correct, but the AJHSME limit is unstated (also 40 min), and the AHSME limit changed across eras (90 min in older years). Store a limit per exam, not per contest.
6. **Review boxes.** `review_item.box` allows 1–5, with 5 = retired, but §7.5 defines four boxes plus retirement. That is consistent but undocumented in §7.5, so state it.

#### R1-45 — Minor — evidence fidelity (V0 against the report and notes)
- E2H's "1PL beat 2PL" was fit on aggregate statistics (R1-06): overclaimed.
- "About 5 clean anchors suffice": the "without DIF" condition was dropped (R1-03).
- "Treat omits as missing": the "or model them separately" option was dropped (R1-02).
- K2 = 2.0 for AIME #1–3: AoPS puts *usual* AIME 1–3 at 2.5 (R1-01).
- E2H licence "not audited": now verifiable. The Hugging Face card says CC BY-SA 4.0, with sample AMC rows from 2003–2021. Use only the numeric columns and attribute them. Share-alike most likely does not attach to bare numeric facts (not legal advice).
- The report's §8 says "a `POST /api/attempt` Worker reads the key from D1"; V0 changed this to keys in the bundle, citing the notes, which list both options. That is a faithful choice.
- Elsewhere V0 represents the evidence accurately, including its caveats on the 70% target, no published effect sizes and the AoPS ±2-level warning.

---

## Verification research

All checks were made on 2026-11-17.

| # | Question | Source | Result |
|---|---|---|---|
| V1 | Do D1 index updates count as rows written? Do deletes? | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) | **Yes to both.** "Indexes will add an additional written row when writes include the indexed column"; writes include `INSERT`, `UPDATE`, `DELETE`. Free: 5M rows read/day, 100k rows written/day, 5 GB total. → R1-27 |
| V2 | Workers Free CPU, static file cap, script size, startup | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) | 10 ms CPU per HTTP request on Free (network waits excluded); static assets 20,000 files per version on Free, 100,000 on Paid, 25 MiB per file; script size 64 MiB uncompressed with "no compressed size limit"; 1 s startup limit for the global scope; 100k requests/day with Error 1027 and a fail-open/closed choice. Whether startup CPU counts per request is not stated. → R1-30, R1-31, R1-32 |
| V3 | Workers rate-limiting binding | [Rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/); [changelog 2025-09-19](https://developers.cloudflare.com/changelog/2025-09-19-ratelimit-workers-ga/) | GA; "approximate and apply separately in each Cloudflare location"; "eventually consistent"; period 10 or 60 s. **Free-plan availability is not stated** in the official pages (a third-party page claims Free and Paid). Unverified; test on deploy. → R1-29 |
| V4 | WAF rate limiting on Free | [WAF rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/) | Free: 1 rule, 10 s period, counting by IP, 10 s mitigation timeout. → R1-29 |
| V5 | Better Auth with D1 / Workers | [Better Auth database docs](https://www.better-auth.com/docs/concepts/database); [community thread (2025)](https://www.answeroverflow.com/m/1357795265108512808) | D1 supported through the built-in Kysely adapter (`database: env.DB`); CLI cannot reach D1, so migrations run programmatically. Community reports of "exceeded CPU time limit" on Free during email/password sign-up and sign-in; no confirmed fix, mixed causes (one CORS misconfiguration). No official CPU figure. npm `better-auth` latest is 1.7.25. → R1-28 |
| V6 | Pagefind output file counts | [pagefind.app docs](https://pagefind.app/docs/); observed output trees (e.g. apache.org `_pagefind/fragment/*.pf_fragment`, `_pagefind/index/*.pf_index`) | The docs do not state counts. Observed builds show one `.pf_fragment` per indexed page plus index chunks (17–27 in the examples). For about 7.5k pages, Pagefind would add about 7k+ files. npm `pagefind` latest is 1.6.0. → R1-32 |
| V7 | MiniSearch | [MiniSearch GitHub](https://github.com/lucaong/minisearch) | Current 7.2.0; "memory-efficient index, designed to support memory-constrained use cases like mobile browsers"; no published benchmark figures in the README. 7k short documents are well within typical use. Benchmark in M1 as V0 plans. → R1-32 |
| V8 | Workers static `_headers` | [Static assets headers](https://developers.cloudflare.com/workers/static-assets/headers/) | `_headers` applies to static asset responses only, "not … to responses generated by your Worker code"; 100 rules, 2,000 characters per line. → R1-26, R1-38 |
| V9 | Astro CSP | [Astro configuration reference](https://docs.astro.build/en/reference/configuration-reference/) | `security.csp` emits a `<meta>` per page with script and style hashes; supports `{ resource: "'unsafe-inline'", kind: "attribute" }` for style attributes; not active in `dev`; `build.inlineStylesheets` defaults to `auto` (under 4 KB inlined); `security.checkOrigin` applies only to on-demand pages. npm `astro` latest is 7.4.12, `@astrojs/cloudflare` 14.4.8. → R1-26 |
| V10 | KaTeX and inline styles under CSP | General CSP behavior ([content-security-policy.com](https://content-security-policy.com/unsafe-inline); [Netlify forum on KaTeX hashes](https://answers.netlify.com/t/katex-hashes-in-netlify-toml/49692)) | Style attributes are blocked unless inline styles are allowed (`'unsafe-inline'` or `style-src-attr`); nonces and hashes do not cover attributes without `'unsafe-hashes'`. I did not find a KaTeX-specific official statement; the conclusion comes from KaTeX's use of `style=""` in its HTML output. → R1-26 |
| V11 | D1 foreign keys | [D1 foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) | Enforced by default (equivalent to `PRAGMA foreign_keys = on`); `ON DELETE CASCADE` supported; `PRAGMA defer_foreign_keys` for migrations. → R1-27, R1-28 |
| V12 | Easy2Hard-Bench method and licence | [arXiv 2409.18433v2](https://arxiv.org/html/2409.18433v2); [HF dataset card](https://huggingface.co/datasets/furonghuang-lab/Easy2Hard-Bench) | IRT fit "to the human item difficulty statistics" (aggregate percent correct); "1PL and 1PL-with-guessing … works the best"; dataset licence CC BY-SA 4.0; E2H-AMC has `contest, year, index, item_difficulty, rating, rating_std…`, sample AMC rows 2003–2021. → R1-04, R1-06, R1-45 |
| V13 | FTC COPPA FAQ | [FTC: Complying with COPPA FAQs](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) | Neutral age screens; "I am over 12" checkbox not neutral; staff recommend a cookie to prevent back-button age changes; IP address listed as a persistent identifier; internal-operations exception limited (no profiling or contact); only mixed-audience sites may age-screen and may not block children altogether. Staff guidance, not binding. → R1-13, R1-35 |
| V14 | Package versions pinned in V0 | npm registry (`registry.npmjs.org`) | `katex` latest 0.19.1 (0.19.0 and 0.19.1 exist); `dompurify` 3.4.18 published 2026-11-14 (3.4.17 on 2026-10-12). → R1-42 |

Not verified (still open): Free-plan availability of the `ratelimit` binding (V3); whether D1 bills `sqlite_sequence` updates from `AUTOINCREMENT`; Better Auth cookie renaming to `__Host-` and its option for disabling IP tracking; the AoPS full-exam page anchor format (AoPS blocks automated clients); whether LIVE's printable PDFs include answers; how complete the archived MAA statistics really are (never retrieved in the research).

---

## Dispositions (filled in by the reviser)

Reviser's dispositions for Version 1 (`docs/blueprint/version_1.md`). Section references point to V1. "Modified" means the problem is accepted but the fix differs from the one proposed, or goes further.

| Finding ID | Disposition | What changed in V1 (section ref) | Rationale (one line) |
|---|---|---|---|
| R1-01 | Modified | Affine map D = α + β·b frozen on two AMC 10/12 anchors (AMC 10 #1–5 → 1.25, AMC 12 #21–25 → 4.0); AMC 8/AIME groups demoted to sanity bands; offset SD < 0.2 logit gate for calibrated (§6.3, §6.5, §6.7) | Correct diagnosis; two anchors in the identified block are simpler than three piecewise knots and keep AMC 10/12 values stable when offsets move |
| R1-02 | Modified | Marginal Beta-Binomial with 20-node Gauss–Hermite; omit handled by two bounded fits with σ inflation for high-omit or divergent items; tree model kept as a validation job; p < c fixture (§6.4) | All four errors are real; the bounds approach is enough for R1 and the full attempt/omit tree adds complexity better spent later |
| R1-03 | Accepted | Explicit μ₁₀(y) = 0 assumption, tight year prior, DIF screen before an item counts as an anchor (§6.2, §6.4) | Year effects are unidentified without a stated constraint; shared items sit at different positions |
| R1-04 | Accepted | Coverage table as a Phase 2 deliverable; calibrated = sd_D < 0.35 plus n_clean ≥ 30 or official statistic, validated by interval coverage; R-C1 trigger now on served items (§6.7, §14, §15) | The n ≥ 100 floor was far stricter than the SD rule needs, and the expectations were unsupported |
| R1-05 | Accepted | One NUTS base fit; monthly fixed-person item refit; no confidence state from ADVI; quarterly joint validation (§6.6, §9.8) | Weekly person random walks are too heavy and ADVI would make the badges overclaim |
| R1-06 | Accepted | 1PL justified by sparsity and parsimony; E2H cited only as precedent (§6.1) | E2H fit aggregate statistics, which cannot identify discrimination |
| R1-07 | Accepted | Retained batch-only item updates; ignorability conditions met by logging abandoned/overridden serves and `sel_p` (§6.6, §7.3, §9.5) | The design was sound once its missing-data condition is satisfied |
| R1-08 | Modified | `timing_mode` per attempt; the redesign keeps the student's copy on paper or in their own file so the problem tab switch disappears; exam totals and optional per-item wall clock; time weighting off in R1 (§4.2, §7.3) | Fixed at the root by changing the flow, not only the timer |
| R1-09 | Modified | Pointer tier replaced by Tier B (booklet) with exam answer sheets and worksheets; web link-outs demoted to a labelled last resort (`web_pointer`); *I saw the answer first* control; per-source contamination offsets (§4.2–4.4, §6.4) | There is no spoiler-free web target, so the default flow must not route through one |
| R1-10 | Modified | Content strategy rebuilt: honest capability table, positioning restated, on-screen share tracked, MAA response sequencing via Gate G-M, focused original set (§1.4, §4.2, §4.5, §4.6, §13.3) | The finding showed the pointer default undermined the core experience; a redesign, not a wording fix, was warranted |
| R1-11 | Accepted | `key_source_grade` hierarchy with double entry; R1 limited to modern exams; AJHSME/AHSME in R1.1 (§4.7, §13, Appendix A.1) | Key provenance was unspecified and C11 would have blocked large parts of the archive |
| R1-12 | Modified | Abandoned serves piggybacked on the next call; `sel_p` logged; sensitivity run treats too-hard/quick-skip/abandoned as wrong and flags items that shift; `n_served` only at session end (§7.3, §9.5) | Accepted, but as a flagged sensitivity analysis rather than an extra response category in the primary model |
| R1-13 | Modified | Anonymous beacon stored as one row per session; on for signed-out 13+ with notice and switch, off for under-13 until counsel; never sole evidence for calibration; new decision D13 (§9.6, §12.3, §17) | Valuable for AMC 8 data; the finding left storage open, so V1 fixes it at one row per batch to protect the write budget, and the under-13 default stays conservative |
| R1-14 | Accepted | LightGBM/CORAL and text features cut; dedup and pairing from booklets by hand; new decision D1e (private text corpus) absorbing D1d (§6.8, §7.4, §17) | We store no MAA text, and the hierarchical prior already is the metadata model |
| R1-15 | Modified | Topics first on a priority subset (about 2,400 problems), extended later; techniques on a smaller subset; targeted double tagging with bootstrap κ CIs; synopses removed entirely (§4.3, §7.4, §14) | Went further than proposed: even topic-tagging all ~6.5k problems was not feasible for R1 |
| R1-16 | Accepted | T2 gated on the topic residual z with Holm correction; "we'd expect about m" wording; same test drives Home and Progress (§7.7, §8.4.8) | Raw rates converge under adaptive serving, and 18 tests per pick need multiplicity control |
| R1-17 | Accepted | Guessing-corrected information weighted by s; replay coverage check; band words only until it passes (§7.2, §6.10, §8.4.8) | The Elo/Glicko mix gives overly narrow ranges |
| R1-18 | Accepted | Scaled log-likelihood gradient in the update rule (§7.2) | The plain error overweights near-floor misses |
| R1-19 | Modified | `last_seen_day` stored in sparse 5-byte per-problem records (not a dense 14 KB array); `last_practiced_day` per topic; review moved into the same row (§7.5, §11.2) | A sparse layout keeps rows small (typical 2–8 KB) and removes the review table's writes |
| R1-20 | Accepted | Hard band filter with stepwise widening, then scoring within the band; prior-only P integrated over b's SD (§7.5, §7.2) | Soft scoring let out-of-band items into slots |
| R1-21 | Accepted | Observed-rate wording ("counting lucky guesses") in all user copy; free-response convention only in /about/difficulty (§6.1, §7.7) | Users experience the observed rate |
| R1-22 | Accepted | T5 states only the user's chosen range until `goals.ts` cites historical AIME cutoffs (§7.7, §7.8) | An unsourced factual claim should not be shown to students |
| R1-23 | Accepted | Quantized scores and a deterministic `exp` in `packages/core`; cross-engine parity test (§7.5, §16 AT-M1-13) | Cross-engine floating-point differences would flake the parity test |
| R1-24 | Accepted | Time-sliced item parameters; metrics split by first attempt, re-attempt and review; adoption on first-attempt log loss (§7.11) | Replay leaked future data |
| R1-25 | Accepted | GroupKFold on year-variant families; evaluation focused on the hierarchical prior vs held-out statistics (§6.9) | Shared items crossed folds |
| R1-26 | Accepted | Astro hash-based meta CSP with a style-attribute allowance; `_headers` carries frame-ancestors and other headers without repeating script-src; Worker sets API headers; CSP-violation test; Trusted Types dropped (§12.2, §16 AT-M1-08) | The V0 policy would break KaTeX and could not work on static pages |
| R1-27 | Modified | `WITHOUT ROWID` logs keyed `(user_id, attempt_key ULID)`, no AUTOINCREMENT or secondary indexes, review and status in `user_state`, no FK cascade on logs, purge queue, recounted budget (~30 rows/DAU), `rows_written` measured in M4 (§10.2, §11.3, §12.4, Appendix A.2) | Accepted; of the two key options offered, `(user_id, created_at, key)` breaks idempotency on retries (server time differs), so V1 uses the client-ULID option as the key |
| R1-28 | Accepted | Spike on the real OAuth callback and session read; drizzle-kit owns all migrations; cookie prefix fallback; IP/UA capture disabled; Workers Paid as first fallback (D18); accounts placed last with a cut line (§9.7, §13.4, §14) | The V0 spike measured the wrong path, and $5 beats a rewrite |
| R1-29 | Accepted | Free WAF rule on /api/* (notes it needs a Cloudflare zone, so D8 moves earlier); ratelimit binding tested on first deploy; in-isolate buckets dropped (§12.1, §10.1) | Verified limits; in-isolate counters are ineffective |
| R1-30 | Accepted | Keys stay in the Worker bundle; redeploy on correction; no source maps or key artifacts published (§9.5, AT-M1-03) | Sound design with two sensible caveats |
| R1-31 | Accepted | Benchmark runs a full-path stub (state decode + scoring + token signing) (§16 AT-M1-14) | The risk is in the combined request path |
| R1-32 | Modified | Synopses gone and Tier B pages removed, so the strings and Pagefind file-count issues are moot; JSON tuple shards; append-only `problem_idx` with a build check (§9.3, §9.4) | The core point (stable indices) is kept; the redesign removes the rest |
| R1-33 | Accepted | `/s#spec` and `/sessions/run#id=…`; Tier B permalinks are exam-page anchors; `_redirects` for Tier M second slots later (§8.2) | Arbitrary dynamic paths cannot be served as static assets |
| R1-34 | Accepted | Stable HMAC pseudonym with an external pepper; tombstone list applied to local exports before each analysis run (§12.4, §9.8) | Per-export salts broke longitudinal linkage, and deletion must reach local copies |
| R1-35 | Accepted | One neutral month-and-year select, shown before practice and before account creation; under-13 result stored locally and honored; logs off for local-mode routes (§9.7, §12.3) | Matches FTC staff guidance and removes the inconsistency |
| R1-36 | Accepted | Reveal is a POST; tokens carry exp, session_id and kid for rotation (§9.5) | No state change on GET; token hygiene |
| R1-37 | Accepted | Batched /api/grade (≤ 30 items) for sheets and worksheets; separate anonymous-volume alert; 0–6 h sync jitter (§9.5, §10.3, §10.4) | Anonymous grading would otherwise bind the request budget, and the midnight spike is avoidable |
| R1-38 | Accepted | Diagrams served from `/d/{sha256}.svg` with a `_headers` sandbox rule; R2 deferred (§5.4, §9.1) | R2 setup is premature for R1's file count |
| R1-39 | Accepted | Delimiters unified toward `\(…\)`; backslash-aware trimming; entity-unescape-first ordering; fixtures per rule (§5.3) | Both transforms could change meaning as written |
| R1-40 | Accepted | C17 transcription guard and double-entry transcription for Tier M; MathML canonicalization specified; built in Phase 8 (§5.1, §5.6) | C16 does not cover transcription, the main way meaning changes |
| R1-41 | Accepted | C10 scoped by answer size, C05 narrowed, C07 raster OCR mismatch downgraded to warn (§5.6) | These would have produced many false failures |
| R1-42 | Accepted | Rendering security retained; DOMPurify pinned at 3.4.17 or 3.4.18 after a soak (§5.2, §12.1) | Verified sound; recent release needs a soak |
| R1-43 | Modified | Accepted every cut and went further: per-problem pointer pages, synopses, LLM tag suggestions and new-item ML removed; accounts last with an explicit cut line; JSON tuple shards (§13, §14) | The MVP needed to be local-first and smaller than proposed |
| R1-44 | Accepted | One phase numbering throughout (Tier M = 8, olympiad = 9, study = 7); 8-item warm-up everywhere; 8 status flags per problem; `n_served` at session end; time limit per exam; box 5 = retired documented (§7.6, §7.8, §11.2, §14, Appendix A) | Internal inconsistencies would trip a coding agent |
| R1-45 | Accepted | Evidence wording corrected (E2H aggregate fit, "without DIF", omit options, AoPS AIME 1–3 at 2.5); E2H licence recorded and double-counting with raw MAA tables forbidden (§4.3, §6.1–6.4) | Fidelity to sources; the E2H/MAA overlap was a further issue the reviser found |

No finding was rejected outright: each one checked out against V0, the evidence base or the official docs. The modifications differ from the proposed fixes where a proposed fix had its own problem (R1-27's first key option), where a simpler fix sufficed (R1-01, R1-02, R1-12), or where the finding justified going further (R1-08/09/10: content-flow redesign; R1-15, R1-43: smaller MVP).
