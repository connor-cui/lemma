# Building one calibrated difficulty scale for competition math (AMC 8/10/12, AIME, olympiad) and predicting difficulty of new problems

Scope note: these notes cover research done in November 2026. Two primary pages could not be fetched: the AoPS Wiki "Competition ratings" page and the MAA 2011 item-difficulty PDF both returned HTTP 403. AoPS-scale numbers below therefore come from secondary sources that quote that page (Epoch AI, Omni-MATH, Helzerman et al.). Whenever these notes say "Inference", the point is the researcher's own synthesis or recommendation and has no direct source behind it.

## Q1. Which models fit sparse data and a cold start: IRT (Rasch/2PL), Elo/Glicko, Bayesian hierarchical, ordinal, Bradley-Terry, and linking/equating?

### Takeaway
A Rasch (1PL) logit scale is the best core, with an optional guessing floor for 5-choice AMC items. Fit it with a Bayesian hierarchical model offline, and track it online with Elo that uses an uncertainty-decaying K, or with Glicko. Elo is a cheap online approximation of the Rasch model. Its estimates come close to JMLE, and it handles new items well. When items are picked adaptively, though, rating variance can drift, so periodic batch refits or the "two-chain" fix are needed.

### Cited Findings
- Pelánek's educational Elo treats each answer as a match between student and item: P(correct) = 1/(1+e^-(θs − di)). The updates are θs += K·(correct − P) and di += K·(P − correct), with both parameters starting at 0. — [Pelánek 2016, Computers & Education, accepted manuscript](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Elo "is closely related to the Rasch model"; the two share the same functional form and differ only in how parameters are estimated. IRT assumes skill stays constant, while Elo is built to track skill that changes. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Multiple-choice guessing is handled with a "shifted logistic function" that has a guessing floor, for example 1/k for k options. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- A constant K is too slow when small and unstable when large; earlier work used K = 0.4. Most extensions replace K with an uncertainty function U(n) = a/(1+bn), where n is the number of prior answers. The recommended starting point is a = 1, b = 0.05, then grid-search once data exists. A simulation used a = 4, b = 0.5. The paper also suggests different uncertainty functions for items and students. Glicko is the principled Bayesian version, with a normal prior and a rating deviation. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- In simulation with adaptive item selection, Elo "gives nearly the same estimates as joint maximum likelihood", while raw proportion-correct "gives poor estimates" that do not improve as students are added. With good item difficulties, about 10 answers per student give skill estimates that correlate 0.8 with ground truth. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- New items can be added by (re)setting difficulty to a default and letting Elo learn from answers. The basic variant plus U(n) is "a good starting point"; more complex variants give small gains. For mathematics, the paper points to response times as a worthwhile extension. Math Garden (Klinkenberg et al., 2011) uses a time-based scoring rule. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- PFAE, an Elo extension with separate K values for correct and incorrect answers, beat standard PFA and BKT in predictive accuracy (Papoušek et al. 2014, as reported in the survey). — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Caveat: when items are chosen adaptively from current ratings and item difficulties update alongside student abilities, "the variance of the ratings across items and students artificially increases over time" and the ratings do not converge. The proposed fix is two parallel chains of ratings. — [Hamzah, Sosnovsky et al., "Keeping Elo alive", BJMSP, via Tilburg repository](https://research.tilburguniversity.edu/en/publications/keeping-elo-alive-evaluating-and-improving-measurement-properties/)
- Easy2Hard-Bench fit IRT to MAA percent-correct statistics for AMC/AIME/HMMT problems. After comparing 1PL through 4PL, it found "1PL and 1PL-with-guessing" worked best: P = c + (1−c)/(1+e^-(θ−b)). Fitting used MCMC and variational Bayes with priors, which gives uncertainty on each difficulty. For Codeforces and Lichess it used Glicko-2, treating each attempt as a game against the problem, with rating deviation as the uncertainty. — [Ding et al., Easy2Hard-Bench, NeurIPS 2024 D&B](https://arxiv.org/html/2409.18433v2)
- Linking: a Monte Carlo study comparing TCC (Stocking-Lord), ICC (Haebara), mean/mean and mean/sigma linking found that, without DIF in the anchor set, "five items should be adequate" to estimate the transformation. — [PMC article](https://pmc.ncbi.nlm.nih.gov/articles/PMC5978619). Another study found Haebara and Stocking-Lord coefficients "substantially equal", while mean/sigma and mean/mean differed. — [DergiPark study](https://dergipark.org.tr/en/download/article-file/801362). Practitioner pages say anchors must span the ability range, and recommend at least 4 broad-coverage anchors. Those pages are vendor documentation and the figure is a rule of thumb. — [MetricGate docs](https://metricgate.com/docs/irt-stocking-lord-linking/)

### Inferences
- Recommended stack:
  - (a) An offline Bayesian hierarchical 1PL with a guessing floor of c ≈ 0.2 for 5-choice AMC items and c = 0 for AIME integer answers and proofs. Item difficulty gets a prior built from a regression on metadata (contest × position × year), so cold-start items borrow strength from the hierarchy. Fit it in PyMC/NumPyro (MCMC or ADVI) or py-irt, all free.
  - (b) An online Elo with U(n) = a/(1+bn), seeded from the posterior mean, for live per-user updates.
  - (c) A nightly or weekly batch refit that re-anchors Elo, which also counters the variance-inflation drift.
- 2PL discrimination parameters are poorly identified with sparse data. Keep 1PL until an item has several hundred responses, or shrink discrimination strongly toward 1.
- Bradley-Terry pairwise comparisons ("which problem is harder?") fit well for collecting expert or community judgments on olympiad proof problems, which have no percent-correct data. BT is mathematically the same logistic model, so BT strengths can be linked onto the IRT logit scale with anchor items.
- Ordinal regression, for example cumulative-link or CORAL, is the right output model when the target is an integer bucket such as AoPS 1–10 or MOHS steps of 5.

### Gaps
- No full-text check of the "Keeping Elo alive" two-chain method's details or effect sizes.
- No head-to-head study was found comparing Glicko-2 and Elo-with-U(n) on educational math data.

## Q2. What official data exists (MAA percent correct, AIME distributions), and how strong a prior do contest level and position give?

### Takeaway
MAA has published per-problem answer-distribution tables, with percent choosing A–E, omit rate, and the correct answer starred, for AMC 8/10/12 and AIME. They show a steep drop in percent correct across positions, which makes contest plus position a strong prior. Recent years may be less detailed: MAA moved to a new reporting platform and "amended" what it publishes for privacy.

### Cited Findings
- MAA item tables give the percent of test-takers choosing each answer, plus omits and an error column, with the correct answer starred. Tables exist by year, contest, and state. — [MAA 2010 AMC 8 ProbDifficulty PDF](https://www.maa.org/sites/default/files/pdf/AMC/amc8/2010/stats/2010-AMC8-ProbDifficulty.pdf) (via search snippet); [MAA 2012 AMC 10A statistics page](https://maa.org/math-competitions/2012-amc-10-a-statistics)
- 2010 AMC 8 national figures: Problem 1 had 94.41% correct, Problem 3 had 64.41%, and Problem 25 had 18.41% correct with about 11.71% omitted. — [MAA 2010 AMC 8 ProbDifficulty](https://www.maa.org/sites/default/files/pdf/AMC/amc8/2010/stats/2010-AMC8-ProbDifficulty.pdf) (search snippet, not fully verified)
- In 2011 AMC 10A, late items show very high omit rates, about 83% for Problem 25. That signals omission and running out of time, not only difficulty. Row alignment in the snippet was not verified. — [MAA 2011 AMC 10/12 itemdiff](https://www.maa.org/sites/default/files/pdf/AMC/amc1012/2011/stats/11AMC1012-itemdiff.pdf)
- MAA also published AIME correct-answer statistics, for example for 2010. — [MAA 2010 AIME CorrectAnswer](https://www.maa.org/sites/default/files/pdf/AMC/aime/2010/stats/10-AIME-CorrectAnswer.pdf)
- MAA states it moved reports to a new platform and "has amended the information it publicly provides in these statistics for student privacy". No 2024 item-level table was found. — [MAA statistics overview](https://maa.org/node/77) (via search summary)
- Easy2Hard-Bench's E2H-AMC uses MAA "percentage of students who answered each question correctly" for AMC8/10/12, AIME, and HMMT-Nov/Feb: 1,000 train and 2,975 eval problems, with mean difficulty .437 ± .244. It excludes problems whose answers are not a single LaTeX expression and choice-dependent MC items. The dataset is public at huggingface.co/datasets/furonghuang-lab/Easy2Hard-Bench. — [Easy2Hard-Bench](https://arxiv.org/html/2409.18433v2)
- The AMC historical results and cutoff data are aggregated on the AoPS wiki. — [AoPS AMC historical results](https://artofproblemsolving.com/wiki/index.php/AMC_historical_results)

### Inferences
- Percent correct p from a single contest population is not on a common scale across contests, because AMC 8, AMC 10, AMC 12, and AIME populations differ in ability. Convert p to a logit within each contest-year, as b ≈ θ̄_pop − logit((p − c)/(1 − c)), then link populations. The best anchors are the problems printed on both AMC 10 and AMC 12 of the same year. Each such problem has two percent-correct values from two populations, which identifies the AMC 10 vs AMC 12 population offset directly. That is a common-item nonequivalent-groups design, and the cited simulation says about 5 clean anchors suffice for linking.
- Linking AMC 12 to AIME has no shared items. Use the AIME qualifier subpopulation as the link: AIME takers are the top slice of AMC 10/12 by score, so their ability distribution can be estimated as a truncated slice of the AMC ability distribution. Fall back to expert anchors such as the AoPS ratings for AIME positions (Q3).
- Treat omits as missing, not wrong, when estimating difficulty for late AMC problems, or model them separately. Otherwise items near #25 look harder than they are.
- Even without per-item statistics, the hierarchical prior b ~ f(contest, position) + year effect + topic effect captures most of the variance. This is an inference from the steep position gradient, not a measured R².
- Weak or uncertain-data candidates for anchors include past AMC 8 statistics and AMC 10/12 data from before 2020, when MAA PDFs were public. Archive those PDFs locally, since older pages can 403 or move.

### Gaps
- No exact list or count of AMC 10/12 shared problems per year was sourced. It is commonly known to be roughly 10–15 per A/B pair, but that is not cited here, so it needs to be computed from the problem texts.
- Whether 2021–2026 item-level statistics still exist publicly is unconfirmed.
- No public per-problem AIME percent-correct data after 2010 was confirmed in this search.

## Q3. How to calibrate heterogeneous ratings (AoPS competition ratings, MOHS, Omni-MATH labels, site ratings) onto one scale

### Takeaway
Every external rating is a noisy ordinal signal at a different granularity. AoPS is contest-level, MOHS is per-problem but olympiad-only and contested, and Omni-MATH is AoPS-based with GPT-4o filling gaps. Treat each source as an ordinal "rater" with its own thresholds in a joint latent model, linked through anchor problems that have both a rating and empirical data.

### Cited Findings
- The AoPS scale puts competitions on a "unified 10-point scale" but "only applies at the contest level". Level 1 is "traditional middle/high school word problems", 2 is "easiest AIME 1-3", 2.5 is "usual AIME 1-3", and 10 is "historically hard problems". Epoch's working mapping: AIME 1–3 → 2, AIME 4–6 → 3, AIME 7–10 → 4, AIME 11–13 → 5, AIME 14–15 → 6, harder half of HMMT → 5.5–6. USAMO/IMO problems map by MOHS: 5–15 → 7, 20–35 → 8, 40–50 → 9. Only three problems were rated 9. — [Epoch AI, math competitions data insight](https://epoch.ai/data-insights/math-competitions)
- The AoPS scale runs 1–10, easy to hard. — [AoPS Wiki: Competition ratings](https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Competition_ratings) (403 on fetch; via search summary)
- MOHS: 0M to 50M in 5M steps (a later PDF says up to 60M, but few problems go above 50M), covering every USAMO/IMO problem in Chen's archive. — [Evan Chen, MOHS hardness PDF](https://web.evanchen.cc/upload/MOHS-hardness.pdf); [MOHS blog post 2019](https://blog.evanchen.cc/2019/11/26/mohs-hardness-scale)
- Chen later wrote "MOHS was a mistake" (Jan 2024): students argued "heatedly about whether a given problem is 10 MOHS or 30 MOHS", and he advises intermediate-advanced students not to use it. — [Evan Chen blog](https://blog.evanchen.cc/mohs/) (via search summary)
- Omni-MATH: 4,428 problems, difficulty 0–10 with 0.5 and 0.25 steps, scored directly from AoPS contest ratings. For unlisted contests, GPT-4o was prompted with the problem, the solution, the source, and AoPS ratings as in-context examples. The authors call the classification "somewhat preliminary" and not "definitive judgments on the difficulty level of each problem"; there was no human per-item annotation. Validation is only that model accuracy falls as difficulty rises. — [Omni-MATH, Gao et al.](https://arxiv.org/html/2410.07985v3)
- HARP and Omni-MATH both use the AoPS 10-point scale. Human Putnam scores correlate 0.80 with these difficulty levels, while LLM accuracy shows almost no correlation on those very hard problems. — [Helzerman et al., ACL 2026 SRW](https://aclanthology.org/2026.acl-srw.85/)
- AoPS human ratings correlate with LLM accuracy at Spearman about −0.52, and an IRT difficulty fit on 35 models' responses correlates about 0.34 with human-rated difficulty. — [RIDE, arXiv 2511.04120](https://arxiv.org/pdf/2511.04120) (via search summary)

### Inferences
- Joint calibration model: latent difficulty b_i on the master logit scale. Each source s gives an observation y_is: ordinal sources (AoPS level, MOHS bucket, Omni-MATH label, site stars) get a cumulative-link likelihood with source-specific cutpoints τ_s and noise σ_s; continuous sources such as logit percent-correct get a Gaussian likelihood with a source-specific affine link (A_s·b + B_s). Fit everything together in one Bayesian model. Problems carrying two or more signals act as anchors and identify each source's cutpoints. That is equivalent to concurrent calibration, and avoids chaining pairwise transformations.
- Weight sources by estimated σ_s, not by prestige. Contest-level AoPS ratings carry almost no within-contest information. Use them only as a contest-level prior mean, with the problem position supplying the within-contest slope.
- Down-weight Omni-MATH labels for unrated contests (GPT-4o-assigned) relative to AoPS-mapped ones; store the provenance flag.
- MOHS gives the only per-problem olympiad signal. Its author's disclaimer means it should be treated as a single noisy rater, with wide σ, not ground truth.

### Gaps
- The full AoPS wiki table for AMC 8/10/12 position ranges could not be retrieved (403). Pull it manually from the wiki page or its edit source before implementing.
- No source quantifies inter-rater reliability for AoPS or MOHS ratings.

## Q4. Predicting difficulty of new problems from text, metadata, and diagrams: methods and realistic accuracy

### Takeaway
Text-only difficulty prediction for math is modest. Fine-tuned encoders reach about 42–57% exact and 85–95% within-1 accuracy on 6–9 level scales within one dataset, and they fall apart across datasets. Direct "LLM, rate the difficulty" prompting is near-useless against real human statistics. Simulating students with LLMs, then fitting IRT to the simulated answers, does best (r ≈ 0.6–0.8 on NAEP). For this project, metadata (contest, position) will probably dominate, with text features as a residual correction.

### Cited Findings
- Survey: QDET is "the application of Natural Language Processing techniques to the estimation of a value, either numerical or categorical", motivated by text being available at creation time, which reduces pretesting. — [Benedetto et al. 2023, ACM Computing Surveys, arXiv 2305.10236 / thesis](https://arxiv.org/abs/2305.10236v1); [Benedetto quantitative study](https://ar5iv.labs.arxiv.org/html/2305.10236); [Benedetto PhD thesis](https://www.politesi.polimi.it/retrieve/e9db671e-4fad-4bbd-af13-9618d846d549/thesis_luca_benedetto.pdf)
- Helzerman et al. (ACL 2026 SRW) fine-tuned ModernBERT with CORAL ordinal regression on problem text plus human solution:
  - Within-dataset accuracy was 42–57%, with within-1 accuracy of about 85–95%.
  - Omni-MATH→Omni-MATH: MAE 0.597, macro-F1 0.564 (best configuration). HARP→HARP: MAE 0.586, F1 0.405.
  - Cross-dataset accuracy dropped to 29–37%. HARP→Omni-MATH: MAE 0.857 to 1.612 depending on configuration. Omni-MATH→HARP: MAE 1.067 to 1.716.
  - Mixed training: MAE 0.696, F1 0.443.
  - The authors conclude ModernBERT "is unable to learn a generalizable representation of difficulty from semantics". — [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)
- In the same paper, LLM solution metrics (output tokens, minimum log-prob, accuracy, Asymptote presence) correlate only moderately with human difficulty, about 0.35–0.40. A regression on all metrics reached R² of about 0.30 (HARP) and 0.18 (Omni-MATH). Asymptote (diagram code) presence alone gave R² of about 0.016 and 0.003. — [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)
- "Take Out Your Calculators" (ACL Findings 2026) used 631 NAEP math MC items for grades 4/8/12 with real percent correct:
  - Direct LLM prompting for percent correct: near-zero correlation (−0.14 to 0.14).
  - Text baselines (Word2Vec+RF, BERT, DistilBERT): Spearman −0.04 to 0.36.
  - Simulated classrooms with open-weight models role-playing four proficiency levels, then a Rasch fit: correlation up to 0.75/0.76/0.82 (grades 4/8/12) with a top-3 ensemble, about 0.6–0.8 for single Gemma models.
  - 300 simulated students per item, with diminishing gains past 100. Diverse student names helped.
  - Bigger, more math-capable models did not simulate struggling students better. Algebra was the weakest content area.
  - Cost was about 4–5 A6000 GPU-hours for 8–12B models over all items. — [arXiv 2601.09953](https://arxiv.org/html/2601.09953v1)
- Li et al. (ACL 2026), across 20+ models: models show systematic misalignment with human difficulty, scaling does not reliably help, "high performance can hinder difficulty estimation", and models converge on a "machine consensus". — [arXiv 2512.18880](https://arxiv.org/abs/2512.18880)
- Model IRT difficulty (from 35 LLMs) vs AoPS human rating: Spearman about 0.34. — [RIDE arXiv 2511.04120](https://arxiv.org/pdf/2511.04120) (search summary)
- BEA 2024 shared task (667 retired USMLE items): systems were ranked by RMSE, and difficulty was harder to predict than response time. A random forest placed 4th of 43 on difficulty, and BiomedBERT was the best model for one team. That is evidence that simple models compete with transformers when data is small. — [BEA 2024 papers, ACL Anthology](https://aclanthology.org/2024.bea-1.44.pdf); [UAlberta USMLE paper](https://ualberta.scholaris.ca/items/af8c764f-6c67-4011-9601-a161bb38a830)
- A 2026 AIME-con paper trained multimodal LLMs to regress IRT b-parameters on visual math items and reports they can predict difficulty. Exact figures were not retrieved. — [AIME-con 2026](https://aclanthology.org/2026.aimecon-main.42.pdf)

### Inferences
- Realistic target for AMC/AIME new imports:
  - The position+contest prior alone probably gives Spearman ≈ 0.8–0.9 within a contest, since position is designed to be monotone in difficulty. That is unmeasured, so verify it.
  - Text models should be judged on whether they reduce residual error after the prior, not on raw correlation. Expect within-1-bucket accuracy around 85–90% on a 10-level scale, and MAE ≈ 0.6–0.9 buckets for problems with no metadata.
  - Cross-source generalization will be poor, so always report a held-out-source score.
- Zero-cost pipeline: features = [contest one-hot, position, year, answer format (MC/integer/proof), topic tags, text length, LaTeX token counts, diagram flag, open embedding vector] feeding a gradient-boosted or ridge model (LightGBM/sklearn), or ordinal regression (mord / CORAL), trained on logit-scale targets from Q2/Q3. Fine-tuning ModernBERT on a consumer GPU is optional.
- LLM-simulated students (Gemma/Qwen 7–12B via llama.cpp/Ollama, run locally) are the strongest unsupervised signal in the literature. They are expensive per item and validated only on easy NAEP items. AMC/AIME items may be beyond small models' solve ability, so check this before relying on it. A cheaper related signal is the pass rate of a few small open models at k samples, combined into IRT across models (Easy2Hard/RIDE style). It correlates only ~0.34 with human difficulty at the hard end.
- Diagrams: the only direct evidence (Asymptote presence) adds almost nothing as a binary feature. Keep a diagram flag and diagram type (geometry figure, grid, graph), but don't expect large gains without a multimodal model.

### Gaps
- No study was found that reports text-based difficulty prediction specifically against MAA percent-correct IRT values; Easy2Hard provides the labels but did not train text predictors.
- MathOdyssey's difficulty labeling was not researched for lack of tool budget.
- No numbers were retrieved for the multimodal AIME-con 2026 paper.

## Q5. Math-text representations (LaTeX, normalized expressions, ASTs/MathML, offline embeddings, multimodal)

### Takeaway
No source found in this search compares math representations for difficulty prediction. The evidence supports raw LaTeX plus a general text encoder (ModernBERT was used successfully in-domain) and treats structured math representations as unproven extras.

### Cited Findings
- ModernBERT, a general encoder, fine-tuned on problem text plus solution, is the strongest reported text model on HARP and Omni-MATH difficulty, though it does not generalize across datasets. — [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)
- Asymptote diagram code is present in many AoPS-derived problems and can be detected as a feature. — [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)
- Word2Vec+RF and BERT-family text baselines are weak on NAEP math (Spearman ≤ 0.36). — [arXiv 2601.09953](https://arxiv.org/html/2601.09953v1)

### Inferences
- Practical choice: keep raw LaTeX, plus a normalized copy (strip `\displaystyle`, canonicalize whitespace and numbers, and replace numerals with placeholders for de-duplication). Embed with an open sentence-embedding model run locally (any sentence-transformers model, or ModernBERT mean-pooled), and add cheap structural counts: number of `$...$` segments, nesting depth of `\frac`/`\sqrt`, number of distinct variables, presence of `\sum`/`\binom`/modular notation. ASTs via SymPy's `parse_latex` or MathML via latexml are possible but brittle on contest LaTeX. Use them only for normalization and de-duplication, not as primary features.
- The official solution text, when available, likely carries more difficulty signal than the statement. Its length and the number of distinct techniques are plausible proxies for effort. Helzerman et al. included solutions as input.

### Gaps
- No empirical comparison of LaTeX vs MathML vs AST representations for difficulty estimation was found.
- No benchmark of specific offline embedding models on this task was found.

## Q6. Evaluation protocol (leakage, near-duplicates, metrics)

### Takeaway
Use grouped splits (by contest-year at minimum, and by source family for generalization), deduplicate AMC 10/12 shared problems into one cluster before splitting, and report rank metrics (Spearman, Kendall, pairwise accuracy), MAE on the master scale, within-1-bucket accuracy, and calibration of the predictive intervals, broken down by contest and topic.

### Cited Findings
- Cross-dataset error was 1.5–3x higher than within-dataset error in ModernBERT difficulty prediction (for example, MAE 0.597 vs 1.067–1.716), so in-distribution splits overstate real performance. — [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)
- The reported metrics in comparable work are accuracy, within-1 accuracy, MAE, and macro-F1 for ordinal labels ([Helzerman et al.](https://aclanthology.org/2026.acl-srw.85.pdf)); Pearson, Spearman, and AUC for easy-vs-hard separation ([arXiv 2601.09953](https://arxiv.org/html/2601.09953v1)); and RMSE (BEA 2024 ranking; [ACL Anthology](https://aclanthology.org/2024.bea-1.44.pdf)).
- Epoch restricted to 2025 problems "to reduce contamination concerns" for LLM-based evaluation, so contamination matters when LLM features are used. — [Epoch AI](https://epoch.ai/data-insights/math-competitions)

### Inferences
- Protocol:
  1. Build duplicate clusters with exact normalized-text hashing, then MinHash/LSH or embedding cosine above about 0.95 with manual review. That catches AMC 10/12 shared items, reprints, and AoPS reposts.
  2. Split by GroupKFold on contest-year, so all of 2019 AMC 10A/10B/12A/12B goes in the same fold. Also run leave-one-contest-family-out (train on AMC, test on AIME) and a temporal split (train ≤ 2021, test ≥ 2022).
  3. Targets are IRT logits from held-out empirical data, never labels derived from the features themselves.
  4. Metrics: Spearman and Kendall τ overall and within contest; pairwise ordering accuracy on cross-contest pairs, which is the key test of the global scale; MAE in logits and in display units; within-one-display-step accuracy; coverage of 80% and 95% predictive intervals; per-topic and per-position error.
  5. Report the gain over the position+contest baseline as the headline number.
  6. For LLM-derived features, test on post-training-cutoff contests only.
- Online evaluation of the live Elo/IRT system: log-loss and AUC of predicted P(correct) on the next attempt, plus a calibration plot of predicted vs observed correctness. This is the standard check in the Elo-in-education literature, an inference from Pelánek's predictive-accuracy comparisons.

### Gaps
- No published dedup statistics for AMC/AIME corpora were found.

## Q7. Concrete scale design (range, granularity, anchors, provisional status)

### Takeaway
Store difficulty internally as a Rasch logit with a posterior SD. Display a 0–10 scale aligned to the AoPS 1–10 convention through fixed anchor points, so users see familiar numbers (AIME 1–3 ≈ 2, AIME 14–15 ≈ 6, USAMO/IMO hardest ≈ 9). Show a confidence badge driven by posterior SD and the number of responses.

### Cited Findings
- The AoPS anchors (AIME 1–3 = 2/2.5, AIME 4–6 = 3, AIME 7–10 = 4, AIME 11–13 = 5, AIME 14–15 = 6, olympiad 7–9 via MOHS, 10 = historically hard) are already used by Epoch, Omni-MATH, and HARP. — [Epoch AI](https://epoch.ai/data-insights/math-competitions); [Omni-MATH](https://arxiv.org/html/2410.07985v3); [Helzerman et al.](https://aclanthology.org/2026.acl-srw.85/)
- Omni-MATH uses quarter- and half-point steps on 0–10. — [Omni-MATH](https://arxiv.org/html/2410.07985v3)
- IRT and Glicko both yield uncertainty for each difficulty. — [Easy2Hard-Bench](https://arxiv.org/html/2409.18433v2)

### Inferences
- Proposed design:
  - Internal: b in logits, with a posterior SD per item.
  - Display: D = piecewise-linear or monotone-spline map from logits to 0–10, fixed by anchor groups. Suggested anchors, to be set empirically:
    - AMC 8 #1–5 ≈ 0.5–1
    - AMC 8 #21–25 / AMC 10 #1–10 ≈ 1.5–2
    - AMC 10 #21–25 and AMC 12 #16–20 ≈ 2.5–3.5
    - AMC 12 #21–25 ≈ 3.5–4.5
    - AIME positions per AoPS (2 → 6)
    - USAJMO/USAMO/IMO per MOHS bucket (7 → 9)
  - The AMC anchor values are illustrative and need checking against the AoPS wiki table (unfetched).
  - Displayed granularity is 0.25 (matching Omni-MATH), rounded to 0.5 when the SD is large.
  - Status: "provisional" when the SD in display units is above 0.75 or n_responses < 30, "calibrated" when the SD is below 0.35 and there are 100+ responses or official statistics. "Prior-only" is for items whose difficulty comes from metadata or text prediction alone.
- Do not let the display map float. Freeze the anchor-to-display transform per version, so an item labeled 4.0 means the same thing next year.
- Keep the scale one-dimensional for ranking. Track topic-specific residuals separately, since a geometry #20 may be harder for a given user than a number theory #20. That calls for a multidimensional user skill, not item difficulty.

### Gaps
- Empirical logit values for AMC position groups on a common scale have not been computed; the AMC anchor numbers above are placeholders to be estimated from MAA data.

## Q8. Keeping global difficulty stable while student abilities change

### Takeaway
Estimate item difficulty and person ability as separate parameter sets. Fix the scale's origin and spread with frozen anchor items, or by constraining official-statistics items to their calibrated values. Update person ability online and fast, update item difficulty slowly with a decaying K plus periodic batch refits, and version the scale.

### Cited Findings
- Elo is designed for changing skill, while IRT assumes constant skill. Separate uncertainty functions for items and students are recommended, and an item-K that decays toward zero suits items whose difficulty should be nearly constant. — [Pelánek 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf)
- Under adaptive selection, joint online updating inflates rating variance and blocks convergence. Two parallel rating chains were proposed as a fix. — [Keeping Elo alive](https://research.tilburguniversity.edu/en/publications/keeping-elo-alive-evaluating-and-improving-measurement-properties/)
- Easy2Hard used time-invariant IRT for AMC on the grounds that ability within one competition is fixed, and Glicko-2 with time adjustment where it is not. — [Easy2Hard-Bench](https://arxiv.org/html/2409.18433v2)
- With clean anchors, about 5 common items suffice for a linking transformation; Stocking-Lord and Haebara agree with each other more than the moment methods do. — [PMC5978619](https://pmc.ncbi.nlm.nih.gov/articles/PMC5978619); [DergiPark](https://dergipark.org.tr/en/download/article-file/801362)

### Inferences
- Cadence:
  - User θ updates on every attempt (Elo, larger K, or Glicko with RD inflation over idle time, since skill grows).
  - Item b updates online with small, decaying K, and only from attempts that meet data-quality filters: first attempt, no hint used, time above a minimum.
  - A weekly batch Bayesian refit of all items, with anchor items held fixed or given tight priors at their official-statistics values, then a Stocking-Lord or mean/sigma check that the anchor set has not drifted. Alert if the anchors' mean shifts by more than about 0.1 logit.
- The population of users on a trainer is self-selected and learning. Item difficulty measured on them is relative to the trainer population, not the MAA population. The anchor constraint maps it back to the reference population, defined as "MAA contest-day takers of contest X". Document that definition.
- Ability growth confounds item difficulty if strong users see hard items late. Model θ_u(t) as a random walk (Glicko) or include practice-count covariates, so item parameters don't absorb learning effects.
- Retries and seen solutions: count only first attempts for item calibration. Later attempts feed the user model only.

### Gaps
- No engineering write-ups from Duolingo, Khan Academy, or AoPS Alcumus on their item-difficulty pipelines were retrieved in this pass, for lack of tool budget. Alcumus's internal rating method is not publicly documented as far as was found.
