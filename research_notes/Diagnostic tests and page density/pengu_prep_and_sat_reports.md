# Pengu Prep (PenguPrep) diagnostic and results page, compared with Bluebook/Khan, PrepScholar, UWorld and Magoosh

Research date: 2026-11-23. Public pages only, no sign-up or login. Method note for PenguPrep: the site is a JavaScript single-page app with almost no marketing text, so most PenguPrep findings below come from reading the public, unauthenticated front-end JavaScript bundle at penguprep.com/assets/ (UI strings and client logic). That shows what the client is built to display. It does not show server-side scoring rules or how often features are actually used, and some of the code paths may be unreleased. I did not call the site's APIs.

## 1. Which site is "Pengu Prep", and how does its diagnostic work?

### Takeaway
"Pengu Prep" is **PenguPrep (penguprep.com)**, "PenguPrep — Beat the SAT and AP". It is a free, gamified SAT and AP site built around 1v1 Elo question battles. Its robots.txt and sitemap still point to an older domain, sat1v1.com. It has a per-subject "diagnostic", which is simply one of its full-length tests flagged as a diagnostic and run in "realistic" mode. Finishing it fills the Home To-Do with a day-by-day study plan. Length, timing and adaptivity are not stated publicly. The client code shows multi-module tests, with the next module's questions served by the server, and a scaled score out of 800 per section.

Not to be confused with Penguin Test Prep (penguintestprep.com, a paid SAT tutoring/course company run by Robert Brundage) or the "Penguin SAT Prep" YouTube channel.

### Cited Findings
- Page title "PenguPrep — Beat the SAT and AP". Meta description: "Free, focused prep for the SAT and AP — adaptive practice, vocabulary, and full-length tests built to help you beat the exam." — [penguprep.com/home](https://penguprep.com/home) (raw HTML meta tags)
- robots.txt points to `https://sat1v1.com/sitemap.xml`. The sitemap lists `/sat-rw/play`, `/sat-math/play`, `/sat-rw/vocab`, `/sat-rw/learn` and `/sat-math/learn`, which matches a 1v1 "play" product origin — [penguprep.com/robots.txt](https://penguprep.com/robots.txt)
- Client routes per SAT subject (sat-math, sat-rw): home, daily, leaderboard, learn, play, practice (bank, drills, retry), profile, qbank, shop. AP subjects (Bio, Calc AB, Chem, Lang, Micro, Spanish and more) follow the same pattern — [penguprep.com JS bundle](https://penguprep.com/assets/index-8zm_otqP.js)
- Gamification in the bundle: Elo per subject (START_ELO = 300, a "specialist" badge at 500+ Elo, rank tiers up to "Black"), streaks, badges such as "Perfectionist: Get a perfect score on a full-length practice test" and "SATmaxxing: Score 800 on an SAT R&W test and 800 on an SAT Math test", plus a leaderboard and a shop — [bundle](https://penguprep.com/assets/index-8zm_otqP.js)
- Home diagnostic card: heading "Start with a diagnostic", body "One test tells us which topics to teach you first. You'll get a day-by-day plan built around what you actually need.", button "Take diagnostic". The card is hidden once `hasTakenDiagnostic` is true. The diagnostic is the first test in `d.diagnostics` for that subject and starts with `mode:"realistic"` — [home chunk](https://penguprep.com/assets/home-DlB5hN6P.js)
- Empty To-Do state: "Complete your diagnostic to get your day-by-day plan." Plan items are grouped by date (`todo-day-${date}`) with "today" and "overdue" labels. Settings include "Pick a test date…" and "New words per day" — [home-todo chunk](https://penguprep.com/assets/home-todo-CS120Nig.js)
- On submit, if the server returns `nextModuleQuestions`, the app shows an inter-module transition. If the attempt `isDiagnostic`, it goes to results and shows the toast "Diagnostic complete! Your To-Do on Home has been populated with a day-by-day study plan." — [test-session chunk](https://penguprep.com/assets/test-session-uaac9R27.js)
- Test UI strings: "Official timing — but the clock only runs while you're in the test.", "The clock is frozen. Resume when you're ready to continue.", "5 minutes remaining", "Review & End Module", plus Desmos calculator and answer-eliminate components. Grid-in instructions: "Numeric answer. Fractions like 7/2 or decimals like 3.5 both work. No mixed numbers." — [test-session chunk](https://penguprep.com/assets/test-session-uaac9R27.js); [tests chunk](https://penguprep.com/assets/tests-EPSxAhfP.js)
- Test list cards show "N modules · N questions" before an attempt, time "LEFT" during one, and "SCORE" (the `scaledScore`) after one — [tests chunk](https://penguprep.com/assets/tests-EPSxAhfP.js)
- The site's own copy says practice is "adaptive" (meta description). No public text says whether tests route module 2 by module 1 performance — [penguprep.com/home](https://penguprep.com/home)

### Inferences
- The diagnostic is probably a full-length, Bluebook-style, two-module-per-section SAT test, not a short placement quiz. The evidence: it reuses the regular test engine, it has modules and "official timing", and it is labelled "One test". This is inferred and its length was not confirmed.
- Because the next module's questions come from the server after each module is submitted, the platform *could* route adaptively the way the real digital SAT does. The client code cannot confirm whether it actually does.
- Scaling happens on the server (`scaledScore` arrives precomputed, with a fallback of 200 = floor). Whether harder items carry more weight is unknown.
- The pitch for the diagnostic is *topic triage → plan* ("which topics to teach you first"), not "predict your score".

### Gaps
- Question count, minutes, module structure, the SAT Math/R&W split, the difficulty mix, adaptive routing, and the raw-to-scaled conversion are all unknown. The server is not public, and I was blocked from probing the APIs (which was also out of scope).
- No reviews, Reddit threads or YouTube walkthroughs of PenguPrep turned up in searches. The product appears small and new (its OG image is "og-card-2027.png").

## 2. What does PenguPrep's results page show?

### Takeaway
The results page is compact and built around action. It shows a scaled section score "/800" (with a count-up animation), a "Correctness" count, a "Skill breakdown" listed as "Correctness by category" with right/total per category, a "Needs review (n)" tab against an "All categories" tab, a "Mastered" list, and a prominent "Retry Mistakes (n)" button that opens an in-place retry of the missed questions. Full answer review is a separate screen ("Review answers", showing "Your answer", "Accepted answer" and the passage). The page has no percentile, no predicted total, no explanation of how the score was computed, and no progress chart. The study plan sits on Home, not on the results page.

### Cited Findings
- Results strings: "Test complete", "View Score Report", "Skill breakdown", "Correctness by category", "Needs review", "Mastered", "All categories", "Nothing to review — every topic was perfect.", "No skill breakdown available for this attempt.", "Retry Mistakes (", "Mistakes cleared!", "No mistakes — nicely done.", "Review answers", "Take another test", "Back to results" — [test-results chunk](https://penguprep.com/assets/test-results-Bixr8CWp.js)
- The score is rendered as the `scaledScore` next to the text "/800". A "Correctness" block sits beside it. Each category row shows `correct/total`. The "Needs review" tab shows "N missed" and lists the leaf skills that were missed, and "Mastered" groups perfect leaf skills under category labels — [test-results chunk](https://penguprep.com/assets/test-results-Bixr8CWp.js)
- "Retry Mistakes (n)" opens a modal over the missed questions, listed as "Q<number> …". Feedback is "✓ Correct" or "✗ Incorrect — try again." — [test-results chunk](https://penguprep.com/assets/test-results-Bixr8CWp.js)
- The review centre shows "Your answer" / "Your pick", "Accepted answer", "Not answered", "Passage" and "Select a question to review it." — [TestReviewCenter chunk](https://penguprep.com/assets/TestReviewCenter-C5fon-Nw.js)
- AP tests show an "Estimated AP score" and, for AP Spanish, a printed weighting ("out of 5 · weighted like the exam: Presentation 20% · Q&A 15% · Essay 15% · Listening 25% · Reading 25%"). So the product does explain weighting in some places, just not for SAT — [tests/test chunks](https://penguprep.com/assets/tests-EPSxAhfP.js)
- A post-test feedback modal exists ("TestFeedbackModal"). Profile/mentor features include an optional "Official Score" and "Score Screenshot" upload — [bundle](https://penguprep.com/assets/index-8zm_otqP.js); [home/mentor chunks](https://penguprep.com/assets/mentor-BtHkiZ7o.js)

### Inferences
- Design choices worth noting for a 25-question AMC diagnostic: (a) split categories into "Needs review" and "Mastered" rather than show a wall of bars; (b) make retrying mistakes immediately the main call to action on the results screen; (c) move the plan to Home so the results page stays light.
- Retest cadence is not specified. The diagnostic card disappears after one attempt, which suggests a single baseline followed by ordinary full-length tests.

### Gaps
- Whether written explanations show in the review centre for SAT items (the strings show answers and passage, but I found no "Explanation" label in the chunks I fetched).
- How the day-by-day plan is generated (category deficits versus test date) and whether it re-plans after later tests.
- Whether score history or a trend over time appears on the profile (not checked).

## 3. How do the comparison platforms run diagnostics and score reports?

### Takeaway
- **Bluebook/College Board:** full-length adaptive practice tests scored like the real SAT. The report gives a total, section scores, and per-domain performance on 7 bands, with every question, answer and explanation reviewable. It links to Khan Academy review courses for each test and to Skills Insight, which describes what a band typically means.
- **PrepScholar:** a dedicated 60-question diagnostic across 45 skills, which generates a weekly plan that keeps re-adapting, with weekly progress emails.
- **UWorld:** one full-length 4-module mock with a score predictor based on question type and difficulty, plus QBank analytics (accuracy, time per question, % of UWorld users who got each item right).
- **Magoosh:** no separate diagnostic. It offers up to three full-length tests and a predicted score range available "anytime", computed from program performance against students' actual scores.

### Cited Findings
**College Board Bluebook / Khan Academy**
- Practice score reports give "a high-level summary of your performance on the practice test, including the number of questions you answered correctly and your performance across the content domains" — [My Practice 101](https://satsuite.collegeboard.org/practice/my-practice-101)
- There are 7 performance score bands per content domain in both R&W and Math. The middle bands mean basic understanding, though the student "may struggle with more" advanced skills — [College Board help: performance domains](https://satsuite.collegeboard.org/help-center/what-are-performance-domains-knowledge-and-skills-report); [Rhode Island DOE guide](https://ride.ri.gov/media/41226/download)
- Skills Insight: "select your domain and performance band score… to see the skills and knowledge you typically can demonstrate based on that score band." College Board frames it as a tool for setting a target score — [Skills Insight PDF](https://satsuite.collegeboard.org/media/pdf/skills-insight-sat-suite.pdf); [Using Skills Insight](https://satsuite.collegeboard.org/k12-educators/using-skills-insight)
- Review: Score Details shows each question, your answer, the correct answer and an explanation. College Board advises tracking missed questions and noticing patterns in content and skills — [Bluebook practice page](https://satsuite.collegeboard.org/practice/bluebook) (via search summary)
- Each official practice test has a matching Khan Academy review course that walks through every question and links to lessons on the skills tested. Khan claims students who use Bluebook with Khan's official tools gain an average of 39 points (self-reported). Recommended cadence: Test 1 as a baseline in month 1, Test 2 at the midpoint in month 3, Test 3 as a final simulation 2–3 weeks before the SAT. The post also says reports include domain scores, time per question and growth — [Khan Academy blog, July 2025, updated Aug 2025](https://blog.khanacademy.org/?p=19847)
- An r/Sat post (via search snippet) announced that Bluebook practice tests now report the eight content domains on the same 1–7 scale as the real test. Earlier practice reports were sparser (date not verified) — [r/Sat mirror](https://r.darklab.sh/r/sat)
- PrepScholar markets importing Bluebook results "since College Board does not provide insights on those results" (vendor claim, possibly dated now that domain bands exist) — [PrepScholar LP](https://www.prepscholar.com/lp/complete-sat-online-prep)
- Khan Academy's newer Interim Assessments use 3 performance levels, a separate system from the SAT's 7 bands — [Khan support: how are assessments scored](https://support.khanacademy.org/hc/en-us/articles/48033991127309)

**PrepScholar**
- "a 60-question diagnostic" that "pinpoints your strengths and gaps across all 45 SAT skills" and places students "at exactly the right difficulty level". The product is called "Smart Diagnostic and Adaptive Prep" and "keeps adapting as you improve". No time limit is given on this page — [PrepScholar How it Works](https://www.prepscholar.com/sat/s/how-it-works)
- A search summary of PrepScholar pages states the diagnostic takes about 1.5 hours (not seen on the fetched page) — [PrepScholar complete SAT LP](https://www.prepscholar.com/lp/complete-sat-online-prep)
- After the diagnostic: a "fully guided" weekly plan focused on the skills with the most room to improve, which retires mastered skills. Progress is shown as hours studied and score breakdowns for quizzes and tests, with automated Monday emails to student and parent. Guarantee: +160 points for students starting under 1370, or 1530+ for those starting at 1370 or above — [PrepScholar How it Works](https://www.prepscholar.com/sat/s/how-it-works)
- PrepScholar's own blog argues that a full-length official test taken under real conditions is the most accurate diagnostic — [PrepScholar blog: SAT diagnostic test](https://blog.prepscholar.com/sat-diagnostic-test-free); [best SAT score predictor](https://blog.prepscholar.com/best-sat-score-predictor)

**UWorld**
- Each SAT course package includes one self-administered, full-length practice test with four modules, plus a score predictor "based on performance across question types and difficulty levels". The review found the post-exam review valuable but wished for more than one mock. Explanations are the main strength (illustrations, step-by-step, why wrong choices are wrong), with no video. The review lists "Smart performance analytics that quickly identify your weak areas", shows time spent per question and the % of UWorld students who answered correctly, and covers My Notebook and spaced-repetition flashcards — [TestPrepInsight UWorld review, updated Nov 12 2026](https://testprepinsight.com/reviews/uworld-sat-prep-review/)
- UWorld marketing: performance reports "help you identify weaker skills". Each explanation has a hint, an explanation, "Things to remember" and sometimes an alternate method. 2,000+ questions — [UWorld self-assessment page](https://collegeprep.uworld.com/sat/self-assessment-practice-test)

**Magoosh**
- "Up to three timed, full-length practice tests… then get an actual score and assessment". No separate diagnostic is described. "Check your predicted SAT score anytime, based on your current progress". The FAQ says the predictor compares program performance with data on Magoosh students' actual scores and gives a range. Analytics show "which SAT sections matter most, how you're doing in each, and how you're improving". Study schedules are "tailored to your timeline and experience". Offer: 100-point guarantee — [sat.magoosh.com](https://sat.magoosh.com/)
- A third-party aggregator says the predictor tends to *underestimate* (students reportedly scored 150–200 points higher) and is roughly within 30–50 points as a diagnostic. These are internally inconsistent secondary claims and weak evidence — [CourseVerdict Magoosh](https://courseverdict.vercel.app/test-prep/magoosh-sat-prep)

### Inferences
- There are two diagnostic styles. One is a full-length simulation that yields a score (Bluebook, UWorld, Magoosh, and probably PenguPrep). The other is a skill-coverage diagnostic that yields a plan (PrepScholar's 60 questions across 45 skills, about 1.3 questions per skill). A 25-question AMC diagnostic is closer to the second, and at that length per-topic estimates will be noisy (2–5 items per topic).
- All the platforms anchor their score report to the real exam's scale (1600/800, or AP 1–5). The AMC analogue would be the 150-point AMC scale, with 6/1.5/0 scoring.

### Gaps
- No public sample UWorld SAT report screenshot. Whether UWorld shows percentiles or peer comparisons for SAT is unconfirmed.
- Exact PrepScholar diagnostic timing and adaptivity are not confirmed on primary pages.
- How the Magoosh predictor weights difficulty is not public.

## 4. What do students praise or complain about, and which results-page elements motivate versus add noise?

### Takeaway
Evidence is thin and mostly reviewer or vendor commentary rather than large student samples. Elements cited as useful: explanations that cover why wrong answers are wrong, a clear list of weak areas linked to targeted practice, per-question time and peer % correct, and a realistic score on the real scale. Common complaints: too few full mocks (UWorld), predictors seen as inaccurate or unvalidated (Magoosh), and official reports that are too coarse to act on (Bluebook, per third-party prep firms with a commercial interest).

### Cited Findings
- UWorld praise: explanations are the "greatest strength", and the analytics identify weak areas. Complaints: only one mock, no video explanations — [TestPrepInsight](https://testprepinsight.com/reviews/uworld-sat-prep-review/)
- Bluebook: third-party vendor Edison OS argues "Bluebook insights aren't alone enough" and sells deeper analysis. PrepScholar likewise markets that College Board gives no insights on practice results. Both have a commercial interest — [Edison OS](https://www.edisonos.com/digital-sat/educator-question-bank-analysis); [PrepScholar LP](https://www.prepscholar.com/lp/complete-sat-online-prep)
- Magoosh predictor: no published accuracy data. Secondary sources report it underestimates. CollegeVine forum answers say predictors "should be taken with a grain of salt" — [CourseVerdict](https://courseverdict.vercel.app/test-prep/magoosh-sat-prep); [CollegeVine FAQ](https://collegevine.com/faq/56352/how-accurate-are-sat-score-predictions)
- Review-behaviour advice from tutors: review guessed or unsure answers as well as missed ones. Students tend to review only misses and "just want the explanations of the questions they missed". A prep provider notes that the SAT weights by difficulty, so raw counts can mislead — [search summary of thetestadvantage.com](https://thetestadvantage.com/blog/how-to-review-bluebook-mistakes); [Barbri](https://www.barbri.com/en/resources/what-is-the-best-way-to-review-lsat-practice-tests)
- Khan/College Board push "targeted practice rather than volume" after a baseline, which makes the weak-domain → linked lesson step the core action — [Khan Academy blog](https://blog.khanacademy.org/?p=19847)
- PrepScholar's plan is pitched as retiring mastered skills, so students do not re-drill strengths. Weekly progress emails go to parents — [PrepScholar How it Works](https://www.prepscholar.com/sat/s/how-it-works)

### Inferences
- **Most useful (cited repeatedly):** (1) a score on the real scale, (2) a short weak-areas list with one-click practice or retry, (3) explanations that address the distractors, (4) per-question review showing your answer against the correct one. PenguPrep's "Needs review / Mastered" split and "Retry Mistakes" button are a lean version of (2) and (4).
- **Likely noise (inferred, weakly sourced):** precise predicted scores without uncertainty ranges, many fine-grained skill bars on a short test, and badge or Elo chrome on the report itself. PenguPrep keeps the gamification off the results screen.
- **For a 25-question AMC diagnostic:** show the AMC-scale score and the raw correct/blank/wrong counts, present per-topic results as small counts ("3/5") rather than percentages or bands, and use "Needs review" vs "Solid" groupings. Make "retry missed" the main action, add a short "how this was scored" line (PenguPrep omits this for SAT, though it does print weighting for AP Spanish), and recommend a retest cadence (Khan suggests baseline, midpoint, final).

### Gaps
- I could not retrieve substantive r/Sat or r/SATprep threads or YouTube walkthroughs giving student opinions on specific report elements. Search returned mostly official or vendor pages. Treat all sentiment claims above as low-to-moderate confidence.
- I found no studies on which score-report elements improve motivation or study behaviour for these platforms.
