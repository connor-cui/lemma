# Explainable Adaptive Training for AMC/AIME Practice

Scope: how to personalize problem selection for a free, zero-cost competition-math trainer (users include minors), how to explain the choices honestly, and how to show it beats simple baselines. Research done November 2026. Where a claim comes from my own reasoning rather than a source, it is under "Inferences".

## 1. Ability estimation: which learner model (Elo, IRT, BKT, PFA, DKT), and how to use response time?

### Takeaway
A logistic, Elo-style model (student ability minus problem difficulty, with a decaying step size) plus per-topic offsets is the right core for a small site. The literature says simple logistic models match or beat deep knowledge tracing below roughly a million interactions, and that BKT trails. Response time helps, but only through a scoring rule that fits the interface. For AMC/AIME, use time as a secondary signal (slow-correct vs fast-correct), not as the main update.

### Cited Findings
- Pelánek's Elo formulation for education: P(correct) = 1/(1+e^-(θs − di)); updates θs += K·(correct − P), di += K·(P − correct); both start at 0. It has the same functional form as the Rasch (1PL IRT) model but is estimated online and can track changing skill, whereas basic IRT assumes fixed skill. — [Pelánek 2016, Computers & Education (accepted manuscript)](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Multiple-choice guessing is handled by a shifted logistic: P = 1/k + (1 − 1/k)/(1 + e^-(θ−d)) for k options. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- A constant K is either too slow (small K) or unstable (large K); prior work used K = 0.4. The recommended fix is an "uncertainty function" U(n) = a/(1 + b·n), where n is the number of previous answers; suggested starting values a = 1, b = 0.05, then grid-search once data exist. Its estimates are "very similar" to a principled Bayesian approach. It can be useful to use different uncertainty functions for items and students. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Multivariate (topic-level) Elo: keep θ per knowledge component; after an answer in component i, update every component j by c_ij·K·(correct − P), where c_ij is the empirical correlation between components. It is often combined with a global skill. In the geography system, a hierarchy of skills or multivariate Elo gave statistically significant but small accuracy gains; skills across continents correlated around 0.6. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Learning-aware variant (PFAE, "Performance Factor Analysis Extended / Elo") uses different step sizes for correct and incorrect answers. It beat standard PFA and BKT in predictive accuracy, and adding timing information improved it further. — [Pelánek 2016, citing Papoušek et al. 2014](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Pelánek's own caveats: Elo suits adaptive practice and low-stakes settings in domains with simple structure; "more complex domains, involving for example prerequisite relations among skills, require more involved student modeling approaches." More complex variants often give small gains "not worth the increase in implementation complexity." New items can simply start at difficulty 0 and be learned from data. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Later simulation work reports that Elo ratings are generally not unbiased and their variances are context-dependent, which matters if ratings are shown as precise numbers. — [PMC article on Elo estimator properties (2025)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12784335)
- Response time, Math Garden "high speed, high stakes" rule: score S = (2·correct − 1)(a·d − a·t), with d the time limit and a a discrimination parameter. Fast answers carry high stakes, and the score approaches 0 as time runs out. Pelánek says this fits interfaces that show deadlines to users; where time is measured silently, a different rule is needed. Solving times are log-normally distributed, so use log time. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- The speed-accuracy scoring rule traces to Maris & van der Maas (2012, Psychometrika). A 2025 Computers & Education: AI paper (Prowise Learn) proposes a new rule balancing time and accuracy that captures the trade-off more accurately. — [Vermeiren et al. 2025 (UvA)](https://pure.uva.nl/ws/files/271920922/1-s2.0-S2666920X25000165-main.pdf); [search context on Math Garden psychometrics](https://dare.uva.nl/id/ae30cc1e-4000-4581-8d02-83ff00959b10)
- Large comparison (Gervet, Koedinger, Schneider, Mitchell 2020; 9 datasets): a logistic regression with the right features ("Best-LR": student ability αs, item difficulty δq, log(1+count) of prior correct and wrong answers overall and per KC) led on 4 of 9 datasets; DKT led on 5; BKT "lag[s] behind". Best-LR dominates "in the low and medium data regimes (fewer than one million interactions)". Example AUCs for Best-LR: 0.70 to 0.86 across datasets; on algebra05, Best-LR 0.831 vs DKT 0.821 vs PFA 0.769. — [Gervet et al. 2020, JEDM](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- In the same study, total-count features "substantially boost performance on all datasets", time-window features added nothing to logistic regression, and the expert KC model added +0.01 AUC or less on 7 of 9 datasets. Effective dataset size depends on learners per item and per KC, not raw interactions. Best models were sometimes poorly calibrated, which hurts use in adaptive policies and open learner models. — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Pavlik & Eglington (2023) report that stepwise/LASSO-selected logistic knowledge-tracing models were simpler and more accurate than DKT, SAKT and Interpretable KT in all datasets they tested. — [JEDM, "Automated Search Improves Logistic Knowledge Tracing"](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/722)
- Alcumus (AoPS) works the same basic way: every student and problem has a hidden score, P(correct) is a logistic function of the gap (equal scores give 50%), and scores are updated by Bayesian updating. — [AoPS blog, "Alcumus: a peek under the hood"](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Duolingo's Birdbrain also estimates learner proficiency and exercise difficulty and updates both after every exercise; A/B tests showed lessons built at the right difficulty "consistently helped our learners learn more". — [Duolingo blog](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain); [IEEE Spectrum](https://spectrum.ieee.org/duolingo)

### Inferences
- Recommended model (fits in about 200 lines of TypeScript, no training infrastructure):
  - Logit: z = θ_global + θ_topic[t] − d_problem + β·log(1+wrongs_on_topic_recent), P = g + (1−g)·σ(z), with g = 0.2 for 5-choice AMC items and g ≈ 0 for AIME (integer 000–999 answers).
  - Updates with U(n) = a/(1+b·n), separate n for student-global, student-topic and problem. Update θ_topic with the full step and θ_global with a smaller share (e.g., 0.3–0.5×), a cheap form of the multivariate extension without estimating a correlation matrix early on.
  - Problem difficulty: initialize from contest position (see Section 7), then let Elo refine it. Because a small site has few attempts per problem, keep the problem step small and pool information across all users.
  - Later, once a few thousand attempts exist, fit a Best-LR-style logistic regression offline (Python, scikit-learn) and compare it to online Elo on held-out data. Do not build DKT; at this scale Gervet et al. say it will not pay off.
- Response time for AMC/AIME: problems take minutes, timing is noisy (breaks, tab switching), and the UI is not a speed game. Do not use the high-speed-high-stakes rule. Instead, (a) log time for every attempt; (b) compute each problem's median log-time among correct solvers; (c) treat "correct but much slower than typical for your level" as a weaker positive (e.g., multiply the correct update by 0.5–0.75) and flag it for review; (d) cap or discard times beyond a "likely away" threshold (e.g., > 3× median or > 30 min). Validate any time weighting offline by checking whether it improves log loss before turning it on.
- Shift from a single number to "global + topic offset" mainly for explanation and selection. Prediction gains from topic structure are likely small (both Pelánek and Gervet found this), so the topic layer should be judged on whether it improves recommendations and explanations, not only AUC.

### Gaps
- I could not find any published learner-model study on competition math (AMC/AIME-style multi-minute problems); every evidence base above is K-12 tutoring, geography, language or arithmetic.
- I did not retrieve the exact scoring rule from Řihák (2015) for silently measured times, or the Vermeiren et al. formula.
- AoPS does not publish Alcumus's update formula, prior, or selection probabilities.

## 2. Target difficulty: what success rate, and how to mix reinforcement, stretch and review?

### Takeaway
There is no single proven "optimal" rate for human problem solving. Wilson et al.'s 85% is a theoretical result for simple binary learning tasks, and human field experiments point to roughly 65–90% depending on the outcome measured, with harder targets helping long-term learning and easier ones helping short-term engagement. For multi-minute contest problems, target about 70% on average, adjust per user, and interleave topics, since interleaving has strong randomized evidence in math.

### Cited Findings
- Wilson, Shenhav, Straccia & Cohen (2019, Nature Communications) derive an optimal training error rate of about 15.87% (≈85% accuracy) for gradient-descent learners on binary classification with Gaussian noise. They show it in artificial neural networks and a model of animal learning and claim "exponential improvements" in learning rate. — [IDEAS/RePEc record](https://ideas.repec.org/a/nat/natcom/v10y2019i1d10.1038_s41467-019-12552-4.html)
- The authors caution that they studied only simple tasks with a clear right/wrong answer; extending to complex human learning is untested. — [University of Arizona news release](https://news.arizona.edu/news/learning-optimized-when-we-fail-15-time)
- Randomized trial in an adaptive geography system (Papoušek, Stanislav, Pelánek, ITS 2016): four conditions differing only in target error rate (5%, 20%, 35%, 50%, i.e., 95/80/65/50% success). Easy questions were better for short-term engagement; difficult questions were better for long-term engagement and learning. Attrition bias was flagged. — [Masaryk technical report FIMU-RS-2016-02](https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf)
- Earlier AIED 2015 work in the same system found ~65% success suited most students, with school users preferring easier questions, and proposed adjusting the target from recent performance. — [Papoušek & Pelánek, AIED 2015](https://www.fi.muni.cz/~xpelanek/publications/aied15.pdf)
- Math Garden compared targets of 60%, 75% and 90%; the easiest condition led to the best learning (as cited in the 2016 report). — [FIMU-RS-2016-02](https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf)
- Outline Maps used a target success rate (e.g., 75%) and adaptively selected questions to keep achieved performance near it. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Gervet et al. note that the "goldilocks" heuristic (not too hard, not too easy) lacks theoretical or empirical justification for its exact setting, that models with similar accuracy can make "vastly different recommendations", and that heuristic policies ignore the feedback loop between selection and model data. — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Interleaving, randomized evidence: a pre-registered cluster-randomized trial in 54 seventh-grade math classes (≈787 students, 5 schools, one district) over 4 months; on an unannounced test a month later, interleaved scored 61% vs blocked 38% (d = 0.83). Teachers needed no training, but every teacher reported interleaved assignments took more time. An IES-funded systematic replication (WestEd, Rohrer co-PI) began in 2022. — [Rohrer et al. 2020, J. Educational Psychology (PDF)](https://Www.Gwern.net/doc/psychology/spaced-repetition/2019-rohrer.pdf); [IES award](https://ies.ed.gov/use-work/awards/systematic-replication-study-interleaved-mathematics-practice)
- Alcumus chooses between the current topic and a review problem from an already-passed topic before picking the problem; already-seen problems are less likely; higher-rated students get harder problems; a user difficulty setting shifts the probabilities but is limited by the problem pool. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)

### Inferences
- Do not hard-code 85%. A contest problem at P = 0.85 is a "routine" item; at P = 0.5 a student may spend 15+ minutes and fail, which costs far more time than a missed flashcard. Recommended default: average predicted success ≈ 0.70, as a mix:
  - ~50% "core" items at P 0.65–0.85 in the focus topic(s);
  - ~25% "stretch" items at P 0.40–0.60 (labelled as stretch so failure is expected);
  - ~25% "review" items (due re-attempts and interleaved older topics, any P).
- Let the user move the target (Easier / Standard / Challenge, e.g., 0.80 / 0.70 / 0.55), as Alcumus does, and adapt it if the user's session-abandon rate rises after consecutive misses (Papoušek's engagement finding).
- Sample from a softmax over a closeness score rather than taking the single best item, so the system does not keep showing the same few problems and keeps some exploration (this also addresses Gervet's feedback-loop concern and gives the data needed to calibrate item difficulties).
- Interleave by default: never serve more than 2–3 consecutive problems from one topic in mixed mode. Offer a "blocked" topic drill mode for first exposure to a new technique, since the interleaving evidence is about practice after initial learning.
- Because the optimal target is uncertain, the target rate itself is a good first A/B parameter (e.g., 0.60 vs 0.75), measured on held-out post-test gains, not on in-session accuracy.

### Gaps
- No experiment I found tests target success rates for long, multi-step problems like AMC/AIME; all human data are short items.
- I did not retrieve effect sizes from the Papoušek 2016 full text or the Math Garden 60/75/90 study (Jansen et al.).
- I did not find direct research on "flow" thresholds applied to adaptive problem selection.

## 3. Spaced repetition for problem review: is FSRS/SM-2/Leitner appropriate, and how to schedule re-attempts?

### Takeaway
Spacing helps math problem-solving retention (Rohrer & Taylor), so scheduled re-attempts are justified. But FSRS models memory of a specific item, and re-attempting the same contest problem mostly tests recall of its solution. Use a simple Leitner-style ladder for re-attempting missed problems, and apply spacing mainly at the technique/topic level by serving new, similar problems. Treat FSRS as optional later, not a core component.

### Cited Findings
- Rohrer & Taylor (2006, Applied Cognitive Psychology): two experiments, 216 college students learning one kind of math problem. Long-term retention "was boosted by distributed practise and unaffected by overlearning"; extra same-session problems had no effect at 1 or 4 weeks. — [USF Digital Commons](https://digitalcommons.usf.edu/psy_facpub/1770/)
- A secondary summary reports that at 4 weeks, splitting 10 problems over two sessions beat massing them, with no reliable difference at 1 week. — [TeacherToolkit summary](https://www.teachertoolkit.co.uk/2020/06/20/spaced-practice/) (secondary; check original)
- FSRS tracks per-item Difficulty, Stability and Retrievability (the DSR model from Wozniak/SuperMemo), was developed by Jarrett Ye, is open source, and fits parameters to the user's review history with machine learning. Anki has offered SM-2 and FSRS since 23.10. — [Anki FAQ](https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm)
- The latest documented version (FSRS-7) has 34 parameters, blends short- and long-term power-law forgetting curves, takes grades 1–4 (Again/Hard/Good/Easy), and finds intervals for a desired retention with an iterative solver. — [awesome-fsrs wiki, "The Algorithm"](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm)
- An open benchmark compares spaced-repetition algorithms on Anki review data. — [Expertium benchmark](https://expertium.github.io/Benchmark.html)
- Pelánek's geography system modeled short-term memory with a boost f(t) = w/t (w = 80 s fitted) and notes forgetting matters most for declarative knowledge, in contrast to procedural skills. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- ALEKS periodically reassesses topics a student has learned to check retention. — [ALEKS brochure (vendor)](https://www.mheducation.com/unitas/school/program/aleks/aleks-brochure.pdf)

### Inferences
- Why FSRS fits poorly as the main engine: (1) it was fit on flashcard reviews, where the "item" is the memory; for a contest problem, a second success on the same problem may reflect remembering that solution rather than the skill; (2) 34 parameters need far more reviews per user than a small site will get; (3) Again/Hard/Good/Easy grades have no clean mapping to solved/failed/skipped/hinted problem attempts.
- Recommended re-attempt scheduler (Leitner-style, explainable):
  - When a problem is missed, skipped after reading, or solved only with a hint/solution, put it in box 1 and schedule a re-attempt at +3 days; then +7, +21, +60 days after each clean solve; a miss sends it back to box 1.
  - On each re-attempt, also count it as weak evidence (half-weight Elo update) because of solution memory.
  - Cap due re-attempts at the "review" share of a session (~25%) so review never crowds out new problems.
- Topic-level spacing: for each topic, track "days since last practice" and add a small priority bonus that grows with time, so mastered topics come back as new problems every few weeks (like Alcumus's review problems and ALEKS's retention checks). This is where most of the spacing benefit should come from, because new problems test the transferable technique.
- If FSRS is used at all, use the open-source library's default parameters for a "technique flashcard" feature (e.g., "Key idea: complementary counting when 'at least one' appears") rather than for whole problems.

### Gaps
- I found no study of spaced repetition for whole multi-step competition problems, or on how much repeat-problem success reflects solution memory versus skill.
- The FSRS wiki page I read does not state a default desired retention; I did not verify it elsewhere.

## 4. Skill/technique maps and prerequisite graphs: justified for competition math? How to tag reliably?

### Takeaway
A topic/technique taxonomy is useful for selection, diagnosis and explanation, but evidence says expert tags add little to prediction and expert Q-matrices have reliability problems. Keep it small (about 12–20 topics, 30–60 techniques), allow at most 1–3 tags per problem, measure inter-rater agreement, and refine with data. Recommend prerequisites only as soft suggestions backed by observed data, not as hard gates.

### Cited Findings
- Expert-designed KC models added +0.01 AUC or less on 7 of 9 datasets; only two datasets (KDD Cup algebra/bridge) gained about +0.03. "When a KC model is suitable, each item is tagged with one KC per difficulty factor it presents." — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Gervet et al. argue the weakest links in tutoring systems are often "the adaptive instructional policy and the KC model, not the performance prediction model." — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Expert-built Q-matrices carry subjective bias (experts may idealize knowledge and miss novice difficulties), and manual labeling can have low inter-rater reliability. — [arXiv 2604.16398, Human-AI Q-matrix refinement (2026)](https://arxiv.org/pdf/2604.16398)
- Learning curves are a refinement signal: a spike usually means two skills are being treated as one; flat curves suggest a skill with no apparent learning. Split, merge and add operators have been tested on learning curves, though methods can struggle to separate two-skill curves. — [Goldin & Galyardt, JEDM](https://jedm.educationaldatamining.org/index.php/JEDM/article/download/316/95); [Q-matrix course module](https://ecloude.quarto.pub/)
- Models that start from an expert Q-matrix and refine it outperformed variants that learned the Q-matrix from scratch. — [JEDM dAFM paper](https://jedm.educationaldatamining.org/index.php/JEDM/article/download/314/97)
- The Additive Factors Model assumes equal item difficulty within a KC; if that is violated, the model may use KCs in the Q-matrix only to compensate for missing difficulty parameters. — [Effenberger, Pelánek, Čechák](https://www.fi.muni.cz/~xpelanek/publications/afm-analysis.pdf)
- A 2025 AIME-Con paper tested whether GPT-4 can produce expert-style Q-matrices and how stable its output is across repeated runs. — [ACL Anthology 2025.aimecon-wip.28](https://aclanthology.org/2025.aimecon-wip.28.pdf)
- ALEKS uses Knowledge Space Theory (Falmagne) to map knowledge states and identify "ready to learn" topics, shown in the ALEKS Pie; claims of >90% mastery are vendor claims. — [ALEKS brochure](https://www.mheducation.com/unitas/school/program/aleks/aleks-brochure.pdf)
- Pelánek notes domains with prerequisite relations need more involved models than plain Elo. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)

### Inferences
- Two-level taxonomy: Topic (Algebra, Counting, Probability, Number Theory, Geometry, plus maybe 8–15 subtopics such as "Modular arithmetic", "Triangle geometry") and Technique (e.g., complementary counting, stars and bars, PIE, casework, Vieta, AM-GM, power of a point, mass points, modular inverses, telescoping, recursion, symmetry/WLOG, coordinate bash). Each technique gets a one-line definition, a "use when" cue and 2 example problems in a tagging guide.
- Tagging process (zero cost): tag the primary technique of the official solution plus up to two secondary tags. Double-tag a random 10% sample and compute Cohen's kappa per technique; techniques with kappa below about 0.6 get merged or redefined. An LLM can draft tags offline, but a human must confirm them, and drafts should be checked for stability across runs (per the AIME-Con work).
- Model topics, not techniques, in θ at first (more data per parameter). Track techniques as count statistics (attempts, solves, recent misses) for explanations and review, and promote a technique to its own θ only after it has enough attempts across users (e.g., ≥ 300).
- Prerequisite recommendations should be soft and evidence-gated: suggest "Try a few Modular Arithmetic problems first" only if (a) an expert-drawn edge exists, (b) the user's θ on the prerequisite is below a threshold with at least about 8 attempts, and (c) site data show that users with a weak prerequisite do measurably worse on the target topic. Never lock content.
- Use per-problem difficulty in the model so tags are not distorted into a difficulty proxy (the AFM caveat).

### Gaps
- I found no published technique taxonomy or Q-matrix for AMC/AIME, and no inter-rater reliability data for contest-math tagging.
- I found no evidence that prerequisite graphs improve learning specifically in competition math.

## 5. Explainability: how do existing systems explain recommendations, and how to design honest templates?

### Takeaway
Major systems explain mostly through coarse states (Khan levels, Alcumus 0–100 topic rating, ALEKS pie and "ready to learn" lists), not causal explanations. A trainer can do better with templates tied to specific counts, but each claim needs a minimum-evidence threshold, coarse confidence wording instead of decimals, and a user override.

### Cited Findings
- Khan Academy levels: Not started, Attempted, Familiar, Proficient, Mastered. Proficient requires starting at Familiar and answering every question correctly in an exercise/quiz/test; Mastered requires answering all correctly on a Unit Test or Course Challenge. Levels can go up or down. Only Proficient and Mastered count toward mastery percentage. Older (2018) rules used mastery points (50/80/100) and differ. — [Khan Academy Help Center](https://support.khanacademy.org/hc/bg/articles/5548760867853)
- Alcumus shows a 0–100 topic rating described as the probability of answering an average problem in the topic correctly (75 ≈ three of four); it points stuck students to book sections, videos and community discussion. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- ALEKS shows a pie: colored portion of each slice shows what the student knows, gray what remains; students pick among ready-to-learn topics. — [ALEKS brochure](https://www.mheducation.com/unitas/school/program/aleks/aleks-brochure.pdf)
- Duolingo's public explanation of Birdbrain is at the level of "lessons at the right difficulty". — [Duolingo blog](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain)
- Open learner model research (Bull, Kay, Demmans Epp) treats showing model uncertainty as a design question; Demmans Epp & Bull surveyed uncertainty visualisation in learner-facing displays, and Bull & Kay's SMILI framework asks how a model represents uncertainty. — [Demmans Epp & Bull, IEEE TLT](https://research.birmingham.ac.uk/files/18663192/IEEE_TLT_EdVisUnc_Final.pdf)
- Visualising alignment between students' self-assessed confidence and the system's model significantly increased students' confidence vs control. — [Al-Shanfari et al. 2020, UMUAI](https://research.birmingham.ac.uk/files/95602732/Al_Shanfari_et_al_2020_Visualising_alignment_to_support_students_User_Modeling_and_User_Adapted_Interaction.pdf)
- Elo ratings are generally not unbiased with context-dependent variance; best knowledge-tracing models are often miscalibrated. Both are reasons not to display fine-grained probabilities. — [PMC 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12784335); [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)

### Inferences
- Every recommendation carries a "why" chip built from one of a fixed set of templates, each filled from stored counts. Example templates and gates:
  - Weak topic: "You've solved 3 of your last 10 Counting problems at this level, below your 7 of 10 in other topics." Show only if ≥ 8 attempts in the topic in the last 60 days and the gap is ≥ 2 standard errors (or a Beta-binomial 90% interval excludes the comparison).
  - Review due: "You missed this 7 days ago; trying again now helps it stick." (Always factual, no threshold needed.)
  - Stretch: "This one is above your usual level. Most students at your level solve problems like it about half the time." Show only if the problem has ≥ 20 attempts site-wide; otherwise say "This is a harder problem from late in the AMC 12."
  - Technique pattern: "Three of your last four misses involved complementary counting." Requires ≥ 3 misses in the window and the technique tag confirmed by a human.
  - Goal: "You're aiming for AIME; this is the AMC 10 #16–20 range that typically separates qualifiers." (Ties to goal settings; see Section 7.)
- Confidence language, by evidence level: < 5 attempts: "Not enough practice yet to tell"; 5–14: "early signs"/"looks like"; ≥ 15 with a clear gap: "consistently". Show levels in bands (e.g., Getting started / Developing / Solid / Strong), not "71.3%". If a number is shown, round to the nearest 5 or 10 and label it an estimate.
- Never state a cause the data cannot support ("you don't understand modular arithmetic"); describe observed outcomes ("missed 4 of 5").
- User control: "Not this topic" / "Too hard" / "Too easy" buttons that adjust the next picks immediately; a manual topic/contest/year picker that bypasses adaptation; an "explain less" toggle; a full opt-out to random-at-chosen-difficulty mode. Log override use, since high override rates are an evaluation signal.
- Offer an occasional self-rating ("How confident were you?") to build Al-Shanfari-style alignment views later.

### Gaps
- I found no published evaluation of natural-language recommendation explanations in math practice systems, and no study of minimum-evidence thresholds; the thresholds above are my proposals.
- I did not find official documentation of how Alcumus or Khan explain why a specific next problem was chosen.

## 6. Error categorization: what can wrong answers, time-outs, skips and hints reveal?

### Takeaway
Correct/incorrect is the main signal; option choice adds diagnostic value when distractors were built from known errors, but AMC distractors are not systematically documented, so learn option patterns from data. Skips matter because AMC scoring rewards blanks (1.5 vs 0 for wrong), so "skip" is partly a strategic decision and should be modeled separately from "wrong".

### Cited Findings
- AMC 10/12 scoring: 6 points correct, 1.5 blank, 0 wrong (max 150). A random 5-choice guess has expected value 1.2 < 1.5. Blank values were 2.5 and 2.0 in earlier years (sources disagree on exact years); 1.5 dates to 2007. — [AoPS Wiki, AMC 10](https://artofproblemsolving.com/wiki/index.php/AMC_10) and secondary guides in search results
- Option tracing (Ghosh, Raspat & Lan, AIED 2021) predicts the exact option chosen and clusters incorrect options that reflect the same underlying error across questions. — [arXiv 2104.09043](https://arxiv.org/pdf/2104.09043)
- Deep option tracing (J. Learning Analytics, 2025) treats correct options as skills and distractors as misconceptions, on ~1 million math records. — [JLA article](https://www.learning-analytics.info/index.php/JLA/article/download/8557/7853/43775)
- LLM-assigned distractor probabilities correlate only moderately with real student selection patterns (3,202 MCQs). — [arXiv 2502.15140](https://export.arxiv.org/pdf/2502.15140)
- Elo can use partial credit when hints are used (Wang & Heffernan 2013, cited by Pelánek). — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)

### Inferences
- Record per attempt: chosen option, correct flag, time, whether the problem was skipped (and after how long), hints opened (how many), whether the solution was viewed before answering, and a self-reported confidence.
- Outcome mapping for the model: correct with no hint = 1; correct after one hint = 0.6–0.7 (partial credit); after viewing the solution = 0 for estimation and queue for re-attempt; wrong = 0; skipped after < 30 s = no update (treated as "not attempted"); skipped after real effort = treat as 0 with a smaller step, and record as a "skip" for strategy feedback.
- Distractor analysis: once a problem has ≥ 30 wrong answers, flag any option chosen by ≥ 40% of wrong answerers as an "attractive distractor" and let a human annotate the likely error (e.g., overcounting, sign error, forgot a case). Only then show the user, "Many students pick (C) here: it usually comes from counting arrangements twice."
- Carelessness vs concept gap: a wrong answer that is fast, on a problem well below the user's level, where the chosen option is a common arithmetic-slip distractor, suggests a careless error; repeated misses on a technique across problems at the user's level suggest a gap. Phrase both as hypotheses.
- Strategy feedback for AMC: track whether the user guesses wrong more often than they would gain by leaving blanks at a given predicted P. Since guessing among 5 has EV 1.2 vs 1.5 for a blank, a guess only pays if the user can eliminate at least one option (EV with 4 options = 1.5, with 3 = 2.0). This is an explainable, goal-relevant tip.
- Timeouts in timed modes: count as "not finished", not wrong; use them for pacing feedback, not ability.

### Gaps
- I found no dataset or study of distractor design or error categories for AMC problems specifically.
- I did not retrieve option-level accuracy results from the option-tracing papers.

## 7. Cold start: placement, self-reported level, and priors from contest/problem number

### Takeaway
Use the problem's contest and position as an informative difficulty prior and the user's self-reported level as an ability prior, then a short adaptive placement. With an uncertainty-based Elo step, a handful of answers corrects a bad prior quickly.

### Cited Findings
- Elo with U(n) = a/(1+b·n) "provides both fast coarse estimates after few answers and stability in the long run." — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Pelánek's geography system splits learner modeling into prior-knowledge estimation and current-knowledge estimation (modular approach), with prior knowledge from the student's answers on other items. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- New items can start at difficulty 0 and be learned from data. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- AoPS maintains a community "competition ratings" difficulty scale for contests and positions. — [AoPS Wiki: Competition ratings](https://artofproblemsolving.com/wiki/index.php/A:CR)
- AMC scoring (6/1.5/0, max 150) means a self-reported score maps to an approximate number of correct answers. — [AoPS Wiki, AMC 10](https://artofproblemsolving.com/wiki/index.php/AMC_10)

### Inferences
- Problem difficulty prior: d0 = f(contest, problem number), e.g., a monotone curve per contest (AMC 8 < AMC 10 < AMC 12 < AIME) with problem number as the main driver, and AMC 10 #k roughly aligned to AMC 12 #(k−5) for shared/similar ranges. Fit f later from data; start with a hand-made table. If historical per-problem solve rates are available from public sources, use them to set d0 (check licensing first).
- Ability prior from self-report: "AMC 10 score ~90" ≈ 13–15 correct, meaning the student solves most of #1–12 and some of #13–20. Set θ0 so P(correct) ≈ 0.5 around problem 14–15 of AMC 10. Offer choices like "New to contests", "AMC 8 ~15", "AMC 10 ~75", "~90", "~105+", "AIME qualifier", "AIME 5+" plus "Not sure". Use a larger initial uncertainty for "Not sure".
- Placement: 6–8 problems, adaptive (pick next problem near P = 0.5 for maximum information), spanning at least 4 topics, with a "skip placement" option. Tell users it's a warm-up that won't be graded or shown to others.
- Topic offsets start at 0 and are pulled toward the global ability (shrinkage); a topic needs several attempts before its offset is shown.
- Goal awareness: store a goal (e.g., "AMC 10 AIME qualification" or "AIME 6+") and target date. Use it to (a) set the contest/position window that recommendations focus on; (b) weight topics by their frequency in the target contest; (c) increase timed full-set practice as the date nears. Explanations should reference the goal.

### Gaps
- I did not obtain per-problem historical solve rates for AMC problems; MAA publishes statistics in some years, but I did not verify access or licensing.
- I found no study of how accurately students self-report contest scores.

## 8. Evaluation: offline metrics, online comparisons vs baselines, learning gains, sample sizes, ethics for minors

### Takeaway
Do evaluation in three tiers: (1) offline prediction (log loss, calibration, AUC with stated averaging), which is cheap and decides the model; (2) online within-subject comparisons that a small site can power, measuring learning on held-out post-test items, not in-session accuracy; (3) retention and time-efficiency checks. Under the amended COPPA Rule (compliance date April 22, 2026), minimize data from under-13 users and publish a retention policy.

### Cited Findings
- Pelánek: MAE should not be used, AUC should be used more critically, and log-likelihood (information-theoretic, linked to AIC/BIC) is underused; RMSE corresponds to log-likelihood under Gaussian noise. — [Pelánek 2015, JEDM "Metrics for Evaluation of Student Models"](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/JEDM087)
- How AUC and RMSE are computed (globally, averaged across skills, or across students) changes results, and papers often under-describe this; AUC uses only ranking, RMSE uses absolute values. — [Pelánek 2017, "metrics averaging"](https://www.fi.muni.cz/~xpelanek/publications/metrics-averaging.pdf)
- Best models are sometimes poorly calibrated, which hurts downstream use in adaptive policies and open learner models. Models with similar predictive accuracy can recommend very different items, and data collected by a policy bias later estimates. — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Field evidence that difficulty policies change engagement and learning, with attrition bias as a key threat: — [Papoušek et al. 2016](https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf)
- Interleaving RCT measured learning with an unannounced delayed test (one month), a model for learning-gain measurement. — [Rohrer et al. 2020](https://Www.Gwern.net/doc/psychology/spaced-repetition/2019-rohrer.pdf)
- Duolingo validated Birdbrain-based difficulty with A/B tests. — [Duolingo blog](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain)
- Amended COPPA Rule: effective June 23, 2025; general compliance by April 22, 2026. Children's personal information may be kept only as long as reasonably necessary for the purpose collected; operators need a written retention policy with purposes and a non-indefinite deletion timeframe, published in the privacy notice. No fixed retention period is set. An FTC February 25, 2026 policy statement limits enforcement for data collected for age verification without prior parental consent. — [Federal Register, April 22, 2025](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm); [Davis Polk summary](https://www.davispolk.com/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect)

### Inferences
- Offline protocol (Python, free): replay logged attempts in time order; for each attempt, predict with only prior data; report log loss (primary), Brier score, calibration plot (10 bins), and AUC computed globally and averaged per student. Compare: (a) global mean, (b) per-problem solve rate, (c) contest-position prior only, (d) global Elo, (e) Elo + topic offsets, (f) + time/hint features, (g) Best-LR-style logistic regression. Split by user (train on some users, test on new users) and by time (to check cold start and drift). Adopt a feature only if it lowers log loss on held-out users.
- Note that offline accuracy does not show that selection is better. The main claim, "better than random at a chosen difficulty", needs an online test with learning outcomes.
- Baselines for online comparison: (B0) random problem from chosen contest/difficulty band (the stated baseline); (B1) static difficulty ladder by problem number; (B2) topic-only (weakest topic, random difficulty); (B3) ability-only (Elo target P, no topics or review); (T) full system.
- Design realistic for a small site:
  - Randomize at the user level (not session) to avoid contamination, stratified by placement level. Two arms only at first (B0 vs T); add arms later.
  - Primary outcome: change in score on a held-out post-test of unseen items (e.g., 10 problems, contest-position-matched, alternate forms A/B counterbalanced), given at signup and after ~4 weeks or N practice problems. Secondary: 1-month retention test, problems solved per hour of practice on held-out items, 4-week retention (return rate), override/opt-out rates.
  - Power (my arithmetic, two-sided α = 0.05, 80% power, two independent groups): n ≈ 15.7/d² per arm, so d = 0.5 needs ~63 per arm, d = 0.3 ~175, d = 0.2 ~392. Attrition between pre and post may be 50% or more on a free site, so recruitment must be roughly double. A pre-test covariate (ANCOVA) with pre–post correlation r reduces the needed n by a factor of about (1 − r²).
  - Within-subject alternative with more power: each user gets half their topics under adaptive selection and half under random (randomized per user per topic), and post-tests by topic. This controls for motivation but risks spillover between topics; report it as a secondary design.
  - Analyse by intention-to-treat, report attrition per arm (Papoušek's attrition-bias warning), pre-register outcomes and analysis (e.g., OSF, free), and stop only at pre-planned points.
- Proxy outcomes to avoid as primary: in-session accuracy (an adaptive system controls it by design), raw problems attempted, and time on site.
- Ethics for minors: collect no names or school by default; use pseudonymous IDs; allow use without an account (local storage) for under-13s, or get verifiable parental consent before collecting personal information; no third-party analytics or ad trackers; publish the retention policy (e.g., delete inactive accounts' attempt logs after 12–24 months); give users and parents export and delete; explain A/B testing in the privacy notice and use only low-risk comparisons (all arms are reasonable practice); never show leaderboards or ability numbers publicly by default; avoid streak mechanics that pressure children; word explanations so a miss is framed as useful information, not a verdict. If results will be published as research, check whether IRB/ethics review and parental consent are required, since research with minors usually needs them.

### Gaps
- I found no published evaluation of an adaptive AMC/AIME trainer, so there is no prior effect size; I could not find realistic attrition figures for free contest-prep sites.
- I did not verify COPPA details beyond the cited summaries and Federal Register text (e.g., exact parental-consent methods); this is not legal advice.
- I did not check state student-privacy laws or GDPR/UK Age Appropriate Design Code, which matter if users are outside the US.

## 9. Synthesis: concrete design to implement

### Takeaway
Build: (1) Elo with uncertainty-decaying steps, a global ability plus topic offsets, guessing floor for AMC, and contest-position priors; (2) a selector that mixes core (P 0.65–0.85), stretch (P 0.40–0.60) and review (Leitner re-attempts plus topic spacing) with interleaving and soft randomness; (3) templated explanations gated by minimum evidence and coarse confidence language, with user overrides; (4) offline log-loss replay plus a user-randomized pre/post test against random-at-chosen-difficulty. Every piece is simple enough for TypeScript in the browser or a small Python job, at zero cost.

### Cited Findings
- Simple Elo with U(n) = a/(1+b·n) is the recommended starting point; extensions should be chosen for the domain (e.g., response times in math). — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Logistic models with ability, difficulty and count features are competitive with deep models below about a million interactions. — [Gervet et al. 2020](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/451)
- Harder targets help long-term learning, easier ones short-term engagement. — [Papoušek et al. 2016](https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf)
- Interleaving (d = 0.83 on a delayed test) and spacing (retention boosted, overlearning no effect) both have math evidence. — [Rohrer et al. 2020](https://Www.Gwern.net/doc/psychology/spaced-repetition/2019-rohrer.pdf); [Rohrer & Taylor 2006](https://digitalcommons.usf.edu/psy_facpub/1770/)
- A commercial contest-math system (Alcumus) already uses logistic student/problem ratings, topic vs review selection, and a user difficulty setting. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)

### Inferences
- Per-attempt data record: user_id (pseudonymous), problem_id, contest, year, number, topic, techniques[], shown_reason_template, predicted_P, chosen_option, correct, time_ms, hints_used, solution_viewed, skipped, self_confidence, session_id, arm.
- Selection score for candidate problem j: score = −|P_j − target_slot|/0.1 + w_due·due_j + w_goal·goalRelevance_j + w_topicGap·weakTopic_j + w_space·daysSinceTopic_j − w_seen·seenRecently_j; sample with softmax (temperature ~1) within the slot (core/stretch/review). Store the top contributing term; it selects the explanation template.
- What makes it "meaningfully better than random" in principle: (a) difficulty matched per user and per topic rather than a global band; (b) scheduled re-attempts of misses; (c) interleaved, goal-weighted topic coverage; (d) avoids repeats. Whether it actually is better must come from the pre/post test, and the honest prior is that gains over a well-chosen random baseline may be modest (d around 0.2–0.4), which is why the within-subject design and ANCOVA matter.
- Build order: logging + random baseline first (it produces calibration data for item difficulties), then Elo + offline replay, then the selector and explanations, then the experiment.

### Gaps
- All thresholds, weights and mixes above are reasoned starting points, not values validated in competition math; they should be tuned with the offline replay and the online test.
