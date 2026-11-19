# Evidence on reading and solving math problems on screens, as it bears on page layout

Scope: layout decisions for a competition math trainer (one problem at a time with text, LaTeX and geometry diagrams; timed 25-question AMC and 15-question AIME mocks; feedback after each answer). Research done 2026-11-18. Evidence quality is flagged throughout. "Secondary" means the number came from a summary or search snippet, not the original paper.

## 1. Line length, type size, and math-to-text size ratio

### Takeaway
For on-screen prose, comprehension peaks around 55 characters per line, and longer lines (about 100 cpl) are read faster with no loss of comprehension. Readers prefer medium lengths of roughly 45 to 72 cpl. I found no empirical study that sets the type size for math, or the ratio of math to text size, for on-screen reading, so those choices rest on typographic convention and a small eye-tracking literature.

### Cited Findings
- Dyson & Kipping (1998): long lines (about 100 cpl) were read faster than very short lines (about 25 cpl), and comprehension stayed the same. Participants rated the longest lines hardest to read and about 55 cpl easiest, and their ratings did not match their performance. Samples were small lab groups (secondary summary). — [Dyson, Visible Language](https://journals.uc.edu/index.php/vl/article/view/5671); [Human Factors International summary](https://humanfactors.com/newsletters/optimal_line_length.html)
- Dyson & Haselgrove (2001, *Int. J. Human-Computer Studies*): comprehension was highest at 55 cpl on screen. The authors called 55 cpl the optimum and said scrolling patterns needed more study. — [Dyson PDF (westga.edu mirror)](https://stu.westga.edu/~ssynan1/literacy/Dyson.pdf)
- Dyson's 2004 review (*Behaviour & Information Technology*) found that characters per line, not physical width, is the variable that matters for line length. — [Dyson PDF](https://stu.westga.edu/~ssynan1/literacy/Dyson.pdf)
- Practitioner synthesis (Weinschenk, *100 Things Every Designer Needs to Know*): about 100 cpl is fastest, but people prefer 45 to 72 cpl. — [O'Reilly excerpt](https://oreilly.com/library/view/100-things-every/9780132658638/ch18.html)
- Eye-tracking work on formulas exists but does not give size rules. Kohlhase & Kohlhase (CICM 2020) used eye tracking to test how font size, line breaking and indentation affect how efficiently people read formulas, using laddered equation systems. — [Kohlhase CICM 2020 PDF](https://kwarc.info/kohlhase/submit/cicm20-eyetracking.pdf); [MathUI 2023 follow-up](https://ceur-ws.org/Vol-3377/mathui2.pdf)
- Schneider et al. (2012, *Cognition*): gaze on arithmetic equations is biased toward the left side, so equations are not scanned strictly left to right like a sentence. — [cited in CONICET PDF](https://ri.conicet.gov.ar/bitstream/11336/56114/2/CONICET_Digital_Nro.1c894d1f-9666-4fee-8f0e-7c4ce7505d2e_A.pdf)
- Andrà et al. (Lund, 2014, *Int. J. of Science and Math Education*): students' eye movements differ in meaningful ways between formulas and graphs of the same mathematical object. — [Lund University record](https://www.lunduniversity.lu.se/lup/publication/55428e4a-00f6-4c0a-a2c1-9488e33dc663)

### Inferences
- A problem-text column of about 55 to 75 cpl (roughly 60 to 70ch in CSS) matches the comprehension evidence. Competition problems are short, so the extra speed of 100-cpl lines saves little time, while comprehension and readers' preference both favor a medium measure.
- Display math, such as long fractions or systems of equations, can run wider than the prose column, because formula reading does not follow prose rhythm (Schneider 2012). Breaking long expressions at sensible points matters more than column width (Kohlhase 2020).
- Inline math should match the x-height of the body text so it does not look shrunk. This is a typographic convention, not a tested finding.

### Gaps
- I found no controlled study giving an optimal pixel or point size for on-screen math, or an optimal ratio of math to text size. The Kohlhase studies manipulate font size, but I did not get their numeric results.
- I found no study of line length for mixed text and math specifically.
- Dyson's studies were small lab samples on desktop monitors from 1998 to 2004. How well they carry over to modern high-DPI screens and phones is untested in the sources I found.

## 2. Figure placement, split attention, and diagram size

### Takeaway
Placing a figure next to the text that refers to it, or putting labels inside the diagram, reliably improves learning by a medium-to-large amount. The benefit is largest for complex, high-interactivity material, which is the kind geometry problems are. One study suggests a moderate distance between text and figure can beat both maximal and minimal proximity.

### Cited Findings
- Schroeder & Cenkci (2018, *Educational Psychology Review*) meta-analysis of spatial contiguity: random-effects model, 58 independent comparisons, n = 2,426, overall g = 0.63 in favor of integrated designs. — [Record](https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........04cb527aa23bcab8284e6ebdd56359d5)
- A follow-up systematic review by Schroeder & Cenkci (*J. Educational Psychology*) found that cognitive-load measures mostly do not support the "extraneous load" explanation of the effect, and proposed a germane-processing account instead. — [Ovid](https://www.ovid.com/journals/jedup/pdf/10.1037/edu0000372~do-measures-of-cognitive-load-explain-the-spatial)
- Ginns (2006) meta-analysis of split attention, about 50 studies: weighted mean d = 0.85 (95% CI 0.68 to 1.02). High element interactivity (complex material) gave d = 0.78, and low interactivity gave d = 0.28, which was not significant. — [Beege et al. 2019, Frontiers in Education](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2019.00086/full)
- Beege et al. (2019), two experiments (N = 98 and N = 85): **medium** proximity between text and picture gave the best transfer. In Exp. 1 the adjusted transfer means were medium 0.48, high 0.42, separated 0.32 and low 0.24 (quadratic contrast p = .03). In Exp. 2, medium was best for both retention (0.81 vs 0.77 and 0.76, p = .04, r = .22) and transfer (0.64 vs 0.57 and 0.59, p = .01, r = .27). Retention in Exp. 1 showed no effect. — [Frontiers in Education](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2019.00086/full)
- TIMSS and NAEP mode studies (see section 3) found that digital items were harder overall, with a larger gap in math than in science. That is consistent with diagrams and spatial work being harder to use on screen, but those reports do not isolate diagram layout. — [NCES letter](https://www.the74million.org/wp-content/uploads/2018/04/NCES-Letter-to-Louisiana-Request-for-Information-1.pdf)

### Inferences
- Geometry problems are high-interactivity material: the solver has to hold labels, given lengths and the figure together. That is the condition where Ginns found d of about 0.8, so the diagram should be visible at the same time as the sentences that mention it, either beside the text on wide screens or directly under the paragraph, never behind a scroll or a tab.
- "Medium proximity" (Beege) suggests a clear gutter between the text column and the figure rather than wrapping text tightly around it. This comes from two lab studies, so it is not strong enough to set exact spacing.
- On phones, putting the diagram right after the paragraph that introduces it and keeping it in view (for example sticky or collapsible) while the solver reads the answer choices is the nearest available match to contiguity.

### Gaps
- I found no empirical study of the best diagram **size** or of pinch-to-zoom for geometry figures on screen.
- I did not retrieve Mayer's own effect sizes for spatial contiguity (Mayer's *Multimedia Learning* reports a median d of about 1.1 across a few experiments, but I did not verify that this session).
- No study I found tested contiguity for problem *solving* under time pressure, as opposed to learning from instructional material.

## 3. Paper vs digital testing for math (mode effects) and scratch work

### Takeaway
Large-scale assessments (NAEP 2017, TIMSS 2019, PISA 2015) consistently found math items harder on screen than on paper. The effects are usually small but big enough that trend lines had to be statistically bridged. Meta-analytic reading evidence shows that the paper advantage roughly triples under time limits, and that scrolling is associated with a larger gap. Losing easy scratch work is the most commonly proposed math-specific cause, and one 2023 study links it to worse performance on hard items.

### Cited Findings
- **Delgado et al. (2018, *Educational Research Review*)** meta-analysis on reading comprehension, paper vs screen (preprint text checked): between-participant designs gave Hedges' g = −0.21 (95% CI −0.28 to −0.14; k = 56), favoring paper. Excluding unpublished studies gave g = −0.19 (k = 38). **Time-constrained** reading showed a larger print advantage (g = −0.26) than **self-paced** reading (g = −0.09); the difference was significant (QB = 4.12, p = .04) and explained 5% of variance. Narrative texts showed no media effect (g = .01), while informational texts favored paper. Computers showed a significant paper advantage (g = −0.23) and hand-held devices did not (g = −0.12, p = .11). Reading that **required scrolling** showed a paper advantage of g ≈ −0.25, though this moderator was not significant overall. — [Delgado et al. preprint PDF](https://www.uv.es/lasalgon/papers/Delgado%202018%20dont%20throw%20away%20your%20printed%20books.pdf)
- Secondary sources describe Delgado as 54 studies with more than 170,000 participants covering 2000 to 2017. — [TUM EdTech summary](https://www.edtech.tum.de/?p=2157)
- Kong, Seo & Zhai (2018, *Computers & Education*), 17 studies: the paper-screen gap was shrinking over time, but the trend was not significant. — [Leiden Psychology Blog summary](https://leidenpsychologyblog.nl/articles/screen-vs-paper-battle-of-the-e-books)
- **NAEP 2017** bridge study: randomly equivalent samples took math on paper or on tablets. NCES said the paper version "appeared to be easier for most students on most items." The mode effect was smaller at grade 8 than at grade 4, and at grade 4 it was larger for reading than for math. Results since 2017 are reported on the tablet scale. — [NCES letter to Louisiana](https://www.the74million.org/wp-content/uploads/2018/04/NCES-Letter-to-Louisiana-Request-for-Information-1.pdf); [NAEP 2024 About](https://www.nationsreportcard.gov/reports/mathematics/2024/g4_8/about/assessment-administration/?grade=4); [Grade 12 transition doc](https://www.nationsreportcard.gov/mathematics/supportive_files/2019_rm_g12_dba_transition.pdf)
- **TIMSS 2019 Item Equivalence Study** (Fishbein, Martin, Mullis & Foy 2018; run in 2017 in about 25 countries, within-subjects counterbalanced): items were more difficult in digital format, and the effect was **larger in math than in science**. The constructs were mostly unaffected, but the calibration model had to change and a paper bridge sample was added. — [Large-scale Assessments in Education](https://link.springer.com/doi/10.1186/s40536-018-0064-z); [TIMSS 2019 Methods Ch. 12](https://isc.bc.edu/timss2019/methods/pdf/T19_MP_Ch12-scaling-implementation.pdf)
- **PISA 2015**: in the 2014 field trial, students randomly assigned to computer scored "much lower" than those on paper. OECD's adjustment reduced the gap but did not remove it; significant differences remained for Germany and Ireland but not Sweden (Jerrim et al. 2018, *Oxford Review of Education*). — [UCL IOE blog](https://blogs.ucl.ac.uk/ioe/?p=8800); [FFT Education Datalab](https://ffteducationdatalab.org.uk/?p=15020). A German reanalysis found the mode change could severely affect trend estimates. — [Robitzsch et al. 2020, Frontiers in Psychology](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2020.00884/epub). An analysis of the 81 PISA 2015 math items found uniform drift across modes but flagged no single item. — [WSU thesis](https://rex.libraries.wsu.edu/esploro/outputs/graduate/Investigating-item-parameter-drift-across-computer-/99900591863001842)
- **Device effects**: on Ohio PARCC, tablet takers scored on average 10 and 14 points lower than laptop takers on the two exams, and 37% of grade-4 math tasks were harder on tablets. Officials could not say why, and one large tablet-using district may have skewed the results, so this is an observational, confounded finding. — [Education Week 2016](https://www.edweek.org/ew/articles/2016/07/20/digital-device-choices-could-impact-common-core-test.html)
- **Scratch work**: Pengelley, Whipp & Rovis-Hermann (2023, *Educational Psychology Review*; grade 9 **physics** quiz): paper testing gave better scores on difficult questions, students used more scratch paper on paper, and they reported higher cognitive load on paper. — [Springer](https://link.springer.com/article/10.1007/s10648-023-09781-x). A 2017 undergraduate chemistry study found no difference in cognitive load between modes, but more scratch paper use on paper. — [DataLearner listing](https://datalearner.com:8443/academic/journal-papers/0747-5632/volumes-and-issues/189/paper-detail/37103). Johnson & Green (JTLA) on online math assessment cite earlier evidence that lacking scratch space hurt computer-based performance. — [JTLA PDF](https://ejournals.bc.edu/index.php/jtla/article/download/1652/1494/1781). An ETS memorandum (Braswell & Bridgeman 1992) studied scratch space and SAT-M; I saw only the metadata. — [ETS](https://www.ets.org/research/policy_research_reports/publications/report/1992/ibes.html)
- Pommerich (2004): the harder it is to present a paper test on a computer, the more likely a mode effect, and mode differences come more from presentation than from content. — [Poggio et al., JTLA](https://ejournals.bc.edu/index.php/jtla/article/download/1659/1497/0)

### Inferences
- An AMC/AIME mock is a *time-constrained* task, which is exactly where Delgado found the screen penalty largest (g ≈ −0.26). Layout should cut the costs that come with screens: no scrolling to see the whole problem, the figure visible alongside the text, and no hunting for answer choices.
- The math-specific mode gap, larger in math than science per TIMSS, plus the scratch-paper findings suggest the app should tell users to keep paper and pencil at hand during mocks (as the real AMC allows). An on-screen scratchpad is an optional extra, not a replacement. Real AMC and AIME are taken on paper, so scores from an on-screen mock may run slightly low.
- The tablet disadvantage (PARCC) and the computer vs hand-held moderator in Delgado point in opposite directions, so the device question is unresolved (see section 7).

### Gaps
- I did not retrieve item-level percent-correct differences from the TIMSS equivalence study or the NAEP 2017 mode evaluation report, nor which item features (geometry, drawing, multi-step) drove the effects.
- I found no College Board or ETS research on the digital SAT (Bluebook) math section's comparability or interface features (built-in Desmos, annotation, hideable timer). Not verified this session.
- No randomized study I found compares an on-screen scratchpad with paper scratch for math problem solving.

## 4. Timer visibility, test anxiety, and pacing displays

### Takeaway
Direct evidence is thin and comes mostly from young children. Two small studies found that a **visible** timer under time limits lowered anticipatory anxiety and off-task behavior compared with a hidden timer, with mixed effects on math scores. Math and test anxiety reliably predict lower math performance (meta-analysis of more than 900k participants), and there is little research on time pressure itself.

### Cited Findings
- Hallez & Rebecchi (2024, *Journal of Experimental Education*), children aged 7 to 9, three conditions (no time limit, time limit with hidden timer, time limit with visible timer): performance was worse under a time limit when the timer was **hidden**. Anxiety was lowest with the visible timer, and the visible timer improved cognitive efficiency without hurting performance compared with no time limit. — [ORBi record](https://orbi.uliege.be/handle/2268/335096)
- Hallez & Vallier (2025, *EJIHPE*), N = 44 children: a "Time Timer" gave significantly lower anticipatory anxiety and fewer inattentive and motor-restless behaviors, but **no** significant difference in math performance. Usage varied widely: some children never looked at it, and about 25% checked it often. A reviewer noted that anxiety was measured right after the instructions, not during the task. — [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12731990/); [MDPI](https://www.mdpi.com/2254-9625/15/12/243); [Review report](https://www.mdpi.com/2254-9625/15/12/243/review_report)
- Caviola et al. (2022, *Educational Psychology Review*) meta-analysis: 177 studies, 906,311 participants. Both math anxiety and test anxiety had significant negative relationships with math performance. Working memory mediated the link, but only weakly. — [Springer PDF](https://link.springer.com/content/pdf/10.1007/s10648-021-09618-5.pdf)
- Caviola, Carey, Mammarella & Szűcs (2017, *Frontiers in Psychology*) reviewed 19 articles on stress, time pressure and math anxiety in arithmetic strategy use. They concluded the literature is sparse, with "not much evidence of clear associations," and that few studies measure working memory. — [Frontiers PDF](https://www.frontiersin.org/articles/10.3389/fpsyg.2017.01488/pdf)
- An essay that is not peer reviewed argues that visible digital timers add strain on working memory under stress. I found no empirical support for this claim. — [Plaksha PDF](https://media.plaksha.edu.in/1._The_Impact_of_Mathematical_Anxiety.pdf) (weak)

### Inferences
- A visible but low-salience remaining-time display (static, no ticking seconds or flashing until near the end), with an option to hide it, is consistent with the child studies and leaves room for people who find it stressful. The real AMC gives a single overall time limit, so a total-time display mirrors the real exam.
- I found no evidence for or against per-question pacing indicators. Because AMC difficulty rises steeply across the test, a uniform "on pace" marker per question (75 min / 25 = 3 min) could mislead. A cumulative pace check against expected progress would match the exam better, but that is a design inference only.

### Gaps
- I found no study of timer visibility with adolescents or adults on high-stakes math tests, and none of per-question pacing displays.
- I found no studies on the effect of seeing remaining time (as opposed to elapsed time) or of countdown styles.

## 5. Feedback timing and placement, retry before reveal, and hint ladders

### Takeaway
Practice testing (retrieval practice) is one of the most robust learning effects (g of about 0.5 to 0.6). Adding feedback roughly doubled it in one meta-analysis, though another found feedback mattered little. Immediate feedback is better for in-the-moment learning in computer settings (Van der Kleij 2015), but delayed feedback can produce better retention and transfer, even though students prefer immediate feedback. On hints vs full solutions, the evidence from ASSISTments shows an interaction with proficiency: weaker students gain from step-by-step scaffolds, stronger students from seeing the whole solution.

### Cited Findings
- Rowland (2014, *Psychological Bulletin*): 159 effect sizes from 61 studies, testing effect g = 0.50 vs restudy. Reported g = 0.73 with feedback vs 0.39 without (secondary; not checked against the original). — [Active recall summary](https://studycardsai.com/blog/active-recall-statistics); [Learning Scientists](https://www.learningscientists.org/blog/2017/2/9-1)
- Adesope, Trevisan & Sundararajan (2017, *Review of Educational Research* 87(3), 659 to 701): 272 effect sizes, 118 articles, 15,427 participants, g = 0.61 (one source gives random effects 0.70 vs fixed effects 0.61). Summaries disagree on whether feedback added much; one says it added only slightly. — [WSU PDF](https://education.wsu.edu/documents/2018/01/rethinking-use-tests.pdf/); [Learning Scientists](https://www.learningscientists.org/blog/2017/2/9-1)
- Van der Kleij, Feskens & Eggen (2015) meta-analysis of feedback in computer-based learning: 40 studies and 70 effect sizes, ranging from −0.78 to 2.29. Delayed timing lowered effect sizes, with no significant interaction between timing and learning level. A blog critique argues that two included studies with strongly negative delayed effects had delayed feedback in every condition (opinion source). — [ACER record](https://people.acer.org/en/publications/effects-of-feedback-in-a-computer-based-learning-environment-on-s/); [Learning Scientists 2023 blog](https://www.learningscientists.org/blog/2023/3/2)
- Kulik & Kulik (1988): delayed feedback helped retention in 7 of 8 studies with intervals of about a week (secondary). — [Learning Scientists 2023](https://www.learningscientists.org/blog/2023/3/2)
- Mullet, Butler, Verdin, von Borries & Marsh (2014, *J. Applied Research in Memory and Cognition*), two experiments with engineering undergraduates: delayed feedback gave better **transfer**, yet students said immediate feedback helped them most. — [WashU profile](https://profiles.wustl.edu/en/publications/delaying-feedback-promotes-transfer-of-knowledge-despite-student-/)
- ASSISTments randomized studies (Razzaq & Heffernan): lower-proficiency students learned more from interactive step-by-step tutoring, and higher-proficiency students learned more from seeing the whole solution. Possible confound: step-by-step work took longer. — [AIED 2009 PDF](https://web.cs.wpi.edu/~leenar/publications/aied2009.pdf); [WPI dissertation](https://digital.wpi.edu/downloads/0g354f31b?locale=en)
- ASSISTments trial designs include a hint ladder that ends in a full worked solution on the second hint request. — [ASSISTments studies list](https://sites.google.com/site/assistmentsstudies/studies-in-progress/hint-feedback-vs-no-hint-feedback). A small student IQP found worked examples beat hints (weak). — [WPI IQP](https://digitalcommons.wpi.edu/iqp-all/2248)

### Inferences
- **Practice mode:** show right or wrong immediately after each answer, placed next to the answer area so the problem and figure stay in view (contiguity again). On a wrong answer, allowing one retry before showing the solution keeps the retrieval effort. The hint ladder should go from a nudge to a step to the full solution, and stronger users should be able to skip straight to the solution (proficiency interaction).
- **Mock exam mode:** hold all correctness feedback until the end. This keeps the exam realistic and matches the evidence that delayed feedback helps transfer. Then offer a review screen problem by problem.
- Students will say they prefer immediate feedback (Mullet 2014), so preference surveys should not decide this.

### Gaps
- I found no study of the on-screen **placement** of feedback (inline, modal or side panel) for math.
- I found no study of how many retries to allow before revealing the answer for multiple-choice math. Pashler et al. and Kornell on errorful generation are relevant leads but were not checked this session.
- Broad feedback meta-analyses (Kluger & DeNisi 1996; Hattie & Timperley 2007; Wisniewski et al. 2020) were not verified this session.

## 6. Scrolling vs paging, one item per screen, and exam navigation

### Takeaway
In computerized testing, forcing examinees to scroll through content that does not fit on screen tends to produce larger mode effects. Paging beat scrolling in Pommerich's ACT-style studies, and scrolling especially hurt students with weaker computer skills. Effects are generally small. I found no direct experiment on navigation design (review flags, jumping between items) for math exams.

### Cited Findings
- Pommerich (2004, JTLA): passages that needed scrolling showed more significant mode effects than fully displayed passages, and effects were generally small. The paging group beat the scrolling group on the reading and science-reasoning tests. — [JTLA article](https://ejournals.bc.edu/index.php/jtla/article/view/1666); [secondary review, JTLA](https://ejournals.bc.edu/index.php/jtla/article/download/1634/1478/1765)
- Higgins, Russell & Hoffmann (2005, JTLA): no significant overall score difference between scrolling and paging for reading passages, but students using the scrolling mode were at a disadvantage, especially those with lower computer skills. — [JTLA](https://ejournals.bc.edu/index.php/jtla/article/view/1657)
- Delgado (2018): reading that required scrolling showed a paper advantage of g ≈ −0.25, though this was not a significant moderator. — [Delgado preprint](https://www.uv.es/lasalgon/papers/Delgado%202018%20dont%20throw%20away%20your%20printed%20books.pdf)
- A 2003 study cited by Education Week found that smaller screens, which held less information and needed more scrolling, led to lower scores. — [Education Week](https://www.edweek.org/ew/articles/2016/07/20/digital-device-choices-could-impact-common-core-test.html)
- Cambridge Assessment's framework treats navigation, scrolling and screen layout as features of digital tests that can change what is being measured. — [Cambridge Assessment PDF](https://www.cambridgeassessment.org.uk/Images/675064-a-structure-for-analysing-features-of-digital-assessments-that-may-affect-the-constructs-assessed.pdf)

### Inferences
- One problem per screen, with the whole problem (text, figure and choices) visible without scrolling on a laptop, is the layout that best fits this evidence. AMC problems are short enough that this is usually possible.
- The paper AMC lets students skip and come back freely. A question navigator with "flag for review" keeps that ability. This is an inference for realism, not a tested effect.

### Gaps
- I found no experiment on exam navigation (free vs linear navigation, review flags, grid navigator) and math scores.
- The scrolling studies are about reading passages from the 2000s. I found no scrolling study for math items specifically.

## 7. Mobile: small-screen reading and problem solving on phones vs tablets

### Takeaway
The evidence conflicts and is mostly indirect. A 2010 Alberta study found much lower cloze comprehension on a phone-sized screen, while a 2016 NN/g study found no practical difference in comprehension (phone reading was slightly slower). Delgado found no significant paper advantage on hand-held devices. On tests, tablets showed disadvantages (PARCC), and screen size mattered most for text-heavy tasks. I found no controlled study of competition-style math solving on phones.

### Cited Findings
- University of Alberta (2010; Singh et al., secondary): cloze comprehension was about 39% on a desktop-size screen vs about 19% on a mobile-size screen. — [UX Magazine](https://uxmag.com/articles/why-reading-on-mobile-is-uniquely-challenging); [Wylie Communications](https://www.wyliecomm.com/2023/05/reading-on-mobile)
- Nielsen Norman Group (Moran, 2016; secondary): no practical difference in comprehension between mobile and desktop; phone readers were slightly slower. NN/g still recommends brevity on mobile. — [KU Center for Teaching Excellence](https://cte.ku.edu/reason-reconsider-students-mobile-reading); [Wylie Communications](https://wyliecomm.com/2022/04/reading-on-mobile). The two studies conflict, and the original NN/g article was not retrieved.
- Delgado (2018): hand-held devices showed g = −0.12 (p = .11, not significant) vs computers g = −0.23. — [Delgado preprint](https://www.uv.es/lasalgon/papers/Delgado%202018%20dont%20throw%20away%20your%20printed%20books.pdf)
- PARCC Ohio: tablet scores were 10 to 14 points lower than laptop scores, and 37% of grade-4 math tasks were harder on tablets. Touch input made precise answers hard, and students wrote less with on-screen keyboards (observational, possibly confounded). — [Education Week](https://www.edweek.org/ew/articles/2016/07/20/digital-device-choices-could-impact-common-core-test.html)
- Small adult study (N = 70, solar-cell learning, not math): no difference in multiple-choice recall between smartphone and computer. — [core.ac.uk](https://core.ac.uk/download/217294139.pdf)
- Small engineering-student study: no significant difference in efficiency or workload between desktop and tablet setups. — [PeerJ CS](https://peerj.com/articles/cs-162)
- Vendor position (Smartick, a math practice app): it does not recommend phones because the screen is too small. This is not a study. — [Smartick support](https://support.smartickmethod.com/en/articles/2576425-can-i-use-smartick-on-my-phone)

### Inferences
- Phones are probably fine for single-problem practice. The risk is concentrated where the screen forces scrolling or splits a figure from its text. For phone layouts, stack the problem text, then the figure (tap to enlarge), then the choices, and keep the figure reachable while answering.
- Timed mocks are the riskiest use of phones: time pressure plus scrolling plus no figure contiguity add up. The app could recommend a laptop or tablet for mocks, or at least warn users. This is a design inference, not a tested result.
- AIME answers are integers from 000 to 999. A numeric keypad input avoids the "precise touch input" problem noted on tablets.

### Gaps
- I found no peer-reviewed study comparing math problem solving (as opposed to reading) on phones, tablets and computers, and none on geometry figures or diagram zoom on small screens.
- The Alberta and NN/g figures are secondary, and I did not see the sample sizes.
