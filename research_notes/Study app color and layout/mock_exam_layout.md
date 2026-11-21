# Mock-exam screen layout: one question on the left, a fixed answer sheet for all questions on the right (AMC 10/12, AIME, USAMO/IMO)

Research date: 2026-11-19. Public pages only, no sign-ins. This builds on `research_notes/Optimal math trainer layouts/` (platform_problem_screens.md, exam_results_bank.md, responsive_patterns.md, evidence_on_screen_math.md) and doesn't repeat it. Where a point is already sourced there, I cite the original URL from those notes and say "(prior notes)". About 18 tool calls. Several official sources were unreadable or gated: ETS's navigation transcript now redirects to sls.ets.org, AoPS wiki pages return 403, and TestNav's layout page gives no control positions. Those gaps are flagged below.

## How do Bluebook, ACT, GRE, TestNav, AoPS, LIVE, amctrainer, MAA's online AMC and LeetCode/Codeforces lay out question, navigator and answer entry (arrows, shortcuts, flag, timer)?

### Takeaway
None of the high-stakes platforms keeps a permanent full answer list on the right. They show one question per screen and put Back/Next in a bar (top for GRE, bottom for Bluebook). The navigator is a pop-up grid opened from a "Question N" control (Bluebook) or a separate Review screen (GRE). ACT is the exception: it docks a review pane on the left that can be hidden. The timer is always top or top-right and can be hidden. Flag is a toolbar toggle. A fixed right-hand answer sheet is therefore closer to a paper bubble sheet than to any digital testing platform. Its only close precedent is ACT's hideable review pane, mirrored to the other side.

### Cited Findings
**Bluebook (College Board)**
- Official keyboard shortcuts (Windows / Mac): Next Ctrl+Alt+X / Cmd+Ctrl+X; Back Ctrl+Alt+B / Cmd+Ctrl+B; Question Menu Ctrl+Alt+G / Cmd+Ctrl+G; Mark for Review Ctrl+Alt+V (the page also lists Alt+P, so it contradicts itself) / Cmd+Shift+V; Hide/Show Timer Ctrl+Alt+T / Cmd+Option+T; select option A–E Ctrl+Shift+1–5 / Cmd+Ctrl+1–5; Option Eliminator mode Ctrl+Alt+O; eliminate option A–E Ctrl+Alt+1–5; zoom Ctrl +/−/0; F1 opens the shortcut list; F6 / Shift+F6 move between "exam regions" — [Bluebook: Accessing Bluebook features](https://bluebook.collegeboard.org/students/accommodations-assistive-technology/accessing-bluebook-features-content)
- The Question Menu / review page opens from "the black button at the center of the bottom of the screen that tells you which question you are currently on" — [Applerouth: key features of Bluebook](https://www.applerouth.com/blog/key-features-of-college-boards-bluebook-app) (third-party; also in prior notes)
- The top toolbar holds the countdown timer, Desmos, reference sheet and Mark for Review. The timer can be hidden and reappears at 5 minutes. The answer eliminator is an "ABC strikethrough icon in the toolbar" that adds small X icons beside each choice. The navigator shows Answered / Unanswered / Marked for review and jumps to any question in the module — [EdisonOS: digital SAT interface](https://www.edisonos.com/digital-sat/digital-sat-test-interface) (third-party)
- The math stimulus sits in the left pane and the question plus choices in the right pane (prior notes) — [EdisonOS](https://www.edisonos.com/digital-sat/digital-sat-test-interface)
- I could not confirm Back/Next placement (bottom-right is widely assumed) or the "Check Your Work" page layout from an official public source.

**ETS GRE (and ETS computer-delivered tests generally)**
- The navigation buttons sit at the top of the screen. Remaining time appears in the upper right just below them, with Hide Time / Show Time toggles. Next and Back move one question at a time. Mark flags a question and a second click unmarks it. Review opens a separate screen listing each question's status (answered / not answered / not seen), with "Go to question" and "Return" — [ETS: Navigating the test transcript](https://www.ca.ets.org/sls/transcript/chapter-3-navigating-the-test.html) (seen via search summary; the .org URL now redirects to sls.ets.org). The wording comes from ETS's generic CBT demo and may not match the current GRE pixel for pixel.

**ACT online**
- A review pane on the **left** shows seen / answered / flagged questions and has a "Hide Review" option. The flag sits in the toolbar, the timer in the upper-right toolbar (prior notes) — [ACT AIST student guide, via search summary](https://www.act.org/) (see exam_results_bank.md for the PDF link). Third-party guides describe a numbered question row along the bottom with flag icons (prior notes) — [EdisonOS: digital ACT format](https://www.edisonos.com/act/digital-act-format)

**Pearson TestNav**
- Students "navigate the test using primarily the header bar." Section and end-of-test pages appear between sections. Depending on configuration, students may submit sections out of order. The page names no other controls — [Pearson: Understand the System Layout](https://support.assessment.pearson.com/display/TN/Understand%20the%20System%20Layout)
- On submit, a Test Submit Warning appears with a Review option that revisits questions only in that section — [Pearson TestNav support (search summary)](https://support.assessment.pearson.com/x/dQJnAw)
- Comparable vendor CBTs put the flag in the upper-right toolbar and list flagged items on a Navigator screen. NES's navigator has a third column, "Flagged for Review." Pearson VUE's flag icon fills in when set — [NES CBT tutorial p.11](https://www.testing.nesinc.com/cbttutorial/tutorial/Tutorial_Page_11.html); [ABMGG / Pearson VUE tutorial PDF](https://www.abmgg.org/wp-content/uploads/2024/05/Tutorial.pdf) (search summaries)

**MAA online AMC (Edvistas)**
- The public guides cover the portal (login, My Info, My Profile/Scores) and say students can open previous AMCs from the "Official Digital Competition" page to simulate the digital competition. No public source describes the in-test answer entry, navigation or flagging — [MAA: Guide to the AMC Student Portal (PDF)](https://maa.org/wp-content/uploads/2025/06/Guide-to-the-AMC-Student-Portal.pdf); [MAA: 2025 Hosting MAA Competitions Guide](https://maa.org/wp-content/uploads/2025/06/2025-Hosting-MAA-Competitions-Guide.pdf) (search summaries)

**AoPS**
- I found no public documentation of a built-in AoPS timed mock-contest interface. Community mocks link a Google Doc for the test and a Google Form for answers — [AoPS community mock thread](https://artofproblemsolving.com/community/c594864h2342321); [AoPS wiki: Mock AMC](https://artofproblemsolving.com/wiki/index.php/Mock_AMC) (search summaries; AoPS pages return 403 to fetches)

**LIVE by Po-Shen Loh / amctrainer / 8gwifi (prior notes)**
- LIVE's past-contest page is one scrolling list of all 25 problems with a 1:15:00 timer, a 1–25 jump row and a single "Check answers" — [LIVE 2024 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2024A)
- amctrainer is one problem at a time with a single text box (letter, or 3 digits with leading zeros). It has no exam navigator — [amctrainer.com](https://amctrainer.com)
- The 8gwifi AMC mock has a 75-minute timer that turns amber at 5:00 and red in the last minute, a navigator that jumps to any question, a flag, and auto-submit at 0:00 — [8gwifi AMC mock](https://8gwifi.org/math/amc/)

**LeetCode / Codeforces**
- LeetCode's problem-page timer supports stopwatch mode (2025.6). Timer settings with an alarm-style cue and per-problem auto-reset arrived in 2026.5. The sidebar remembers its open/closed state (2026.4) — [LeetCode Feature Release Notes](https://leetcode.com/discuss/post/5736503/Feature-Release-Notes/)
- A user feature request asks LeetCode's contest UI to copy its assessment page, with "problem navigation in the top bar" and remaining time visible on every problem page. That implies the contest view lacked both at the time. This is a request, not a shipped feature — [LeetCode: Feature Request, change the contest UI](https://leetcode.com/discuss/general-discussion/1795076/feature-request-change-the-contest-ui)
- At 375px, Codeforces is unresponsive (viewport scale 0.4167) and has a right sidebar (prior notes) — [Codeforces](https://codeforces.com)

### Inferences
- Prev/next placement is not standardized: GRE puts it at the top, Bluebook at the bottom (with the navigator trigger at bottom centre). For a split layout, a bottom bar under the question pane (Prev left, "Q 7 / 25" centre, Next right) matches Bluebook, the platform AMC students are most likely to know.
- Bluebook's shortcuts use Ctrl+Alt chords because the page also contains text inputs. On AMC screens there are no text inputs, so the trainer can use bare keys: A–E to choose, ←/→ for prev/next, F to flag, plus Ctrl+Alt equivalents for parity. On AIME, digits go into the active field, so bare-key shortcuts must be off while it has focus.
- Making the sheet permanently visible is a deliberate departure from Bluebook and GRE, which hide it behind a click. The justification is AMC-specific: with +1.5 for blanks, knowing the blank count at a glance matters for strategy. GRE and SAT have no such scoring reason.

### Gaps
- Exact Back/Next pixel positions and sizes for Bluebook, ACT and TestNav aren't published. TestNav's header-bar contents weren't readable.
- No public description of MAA's Edvistas in-test UI.
- No public AoPS mock-contest interface. I didn't measure LIVE's contest mode or Codeforces/LeetCode contest navigation this round.

## What should each row of the stationary list contain, how should it behave at 25 vs 15 rows, and how should it collapse on tablet and phone?

### Takeaway
Every platform navigator shows the same four states: current, answered, unanswered/blank, flagged. Bluebook and ACT add "unseen" and "eliminated" only implicitly. No platform shows per-question time spent during the test. A row should be: number, chosen answer (letter or 3-digit integer, editable in place), flag toggle, with blank shown by an empty slot rather than a separate icon. 25 rows at about 32–36px fit a 900px laptop column. 15 AIME rows fit with room to spare, which leaves space for wider inline integer fields. On tablet portrait and phone the sheet becomes a bottom bar holding a compact strip or summary, which expands into a sheet grid.

### Cited Findings
- Navigator states on Bluebook: answered / unanswered / marked for review, with jump-to — [EdisonOS](https://www.edisonos.com/digital-sat/digital-sat-test-interface); on GRE: answered / not answered / not seen, plus marked — [ETS transcript](https://www.ca.ets.org/sls/transcript/chapter-3-navigating-the-test.html); on NES: a separate "Flagged for Review" column — [NES tutorial](https://www.testing.nesinc.com/cbttutorial/tutorial/Tutorial_Page_11.html)
- GED's review screen has "Review Unanswered," which jumps to the first unanswered question (prior notes) — [GED practice test review screen](https://www.ged.com/practice-test/en/acs/rla/page_10.html)
- Material width classes: compact <600, medium 600–839, expanded 840–1199, large 1200–1599, extra-large ≥1600. One pane below 840, two from 840 up. In the supporting-pane layout the supporting content goes below the main content or in a bottom sheet on compact, splits 50/50 on medium and 70/30 on expanded (prior notes) — [Android Developers: window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes); [Android Developers: canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- Phones in landscape are often medium width but compact height (<480), "in which case two pane layout" may not fit (prior notes) — [Android Developers](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- NN/g: nonmodal bottom sheets let the user keep working in the background, and expandable sheets start nonmodal and turn modal when expanded. Support Back to dismiss (prior notes) — [NN/g: Bottom sheets](https://www.nngroup.com/articles/bottom-sheet/)
- For AIME entry, use `<input type="text" inputmode="numeric" pattern="[0-9]*">`, not `type="number"`. A fixed bottom bar on iOS is overlaid by the keyboard, so use visualViewport-based positioning or non-fixed placement while an input has focus (prior notes) — [responsive_patterns.md sources: MDN / WebKit bug 259770](https://bugs.webkit.org/show_bug.cgi?id=259770)
- LeetCode's sidebar persists its open/closed state across visits — [LeetCode release notes](https://leetcode.com/discuss/post/5736503/Feature-Release-Notes/)

### Inferences (concrete spec, derived from the above, not taken from any one source)
**Row content (all exams):** `[#] [answer cell] [flag]`, with the current row highlighted by an accent bar or background. Blank means an empty, dashed answer cell. Leave out time spent per question during the test, since no testing platform shows it live and it adds pressure. Record it silently and show it on the results screen.
- AMC row: number (2 digits, tabular numerals), then five mini A–E chips (about 28px each) or a single letter slot. Five chips let the student answer from the sheet without visiting the question, like a paper bubble sheet. A single slot is calmer. Recommendation: on laptop and wide, show five chips. On narrow widths, show one letter slot that opens a picker.
- AIME row: number plus a 3-character monospace field showing what was typed (no zero-padding needed in the UI; normalise on grading). Rows can be taller (about 44px), since there are only 15.
- Proof (USAMO/IMO): a 6-row list (or 3+3 by day) showing a self-assessment state per problem, e.g. not started / partial idea / full solution / written up. See the last section.

**Height budget at 25 rows:** 25 × 32px = 800px, which overflows a 768–800px laptop viewport once the header and timer are added. Options: (a) 28–30px rows on short viewports (`max-height: 800px`), (b) two columns of 13+12 when the pane is ≥320px wide, or (c) a 5×5 grid of number tiles with the chosen letter inside each. A 5×5 grid also mirrors the paper AMC answer form's numbered blocks. At 15 AIME rows × 44px = 660px, a single column always fits.

**Summary line at top of sheet:** "Answered 18 · Blank 7 · Flagged 3", with buttons for "Next blank" and "Next flagged" (GED pattern), then Submit at the bottom of the sheet.

**Per device class:**
- Wide (≥1200): question column capped near 70ch (about 720px), centred in the left area. Fixed right sheet 320–360px, with its own scroll if needed. Timer in the top bar. Prev / "Q n of 25" / Next under the question.
- Laptop (840–1199): roughly a 65/35 split. Sheet 280–320px, rows as above, grid fallback on short heights.
- Tablet portrait / medium (600–839): one pane. A persistent bottom bar (about 56–64px) holds Prev, a "Q 7/25 · 7 blank" chip that opens the sheet, Flag, and Next. The sheet opens as a nonmodal bottom sheet at half height showing the 5×5 grid. Alternatively, a right-edge drawer that slides over without pushing content. Tablet landscape counts as laptop.
- Phone (<600): the same bottom bar, with Prev and Next as large ≥48px edge buttons. The sheet is a bottom sheet with the 5×5 (AMC) or 5×3 (AIME) grid of 48px tiles: 5 × 48 + gaps ≈ 270px, which fits a 343px content width. Swipe left/right on the question for prev/next is optional and must not conflict with horizontal scrolling of wide math. Phone landscape (compact height): hide the bar labels and keep the sheet as a modal overlay.
- On phones the AIME answer field belongs in the question view, above the bottom bar, not only in the sheet. That keeps the keyboard from covering the sheet.

### Gaps
- I found no published pixel sizes for any testing platform's navigator, and no usability study comparing a persistent answer sheet with a pop-up navigator.
- I found no evidence for or against showing per-question elapsed time during a timed test. The recommendation to hide it is inference.

## Evidence on navigating between questions, one-question-per-screen vs scrolling, and review behaviour

### Takeaway
Experimental survey research consistently finds that one item per screen roughly halves skipped/missing items, with no loss of completion, reliability or validity. Time effects are small and inconsistent. Scrolling is faster and better rated on phones. For tests, answer-changing research shows changes go wrong-to-right more often than right-to-wrong, so review and easy navigation are worth supporting. Prep guidance also warns that heavy flagging burns time.

### Cited Findings
- Nosek, Sriram & Umansky (2012, PLoS ONE 7(5):e36771), randomized, Project Implicit. One-at-a-time vs all-at-once: attrition was no different (86.1% vs 85.6%). Missing data fell by about 50% (Exp 1 mean missing 2.23 vs 1.09 items; Exp 2 13.8% → 7.2% and 14.2% → 7.0% of data). Reliability was equal or slightly higher (MFQ α .679 → .705). Time was mixed: Exp 1 all-at-once was faster (149 s vs 154 s), Exp 2 one-at-a-time was faster (866 s vs 912 s) — [PMC3355147](https://pmc.ncbi.nlm.nih.gov/articles/PMC3355147)
- Peytchev et al. (2006): paging vs scrolling response rates were 43.6% vs 43.4%, and skipped items rose with scrolling (2.3% vs 1%). Toepoel, Das & van Soest (2009): more items per screen meant more skips and faster completion. Mavletova & Couper (2014), on mobile: scrolling was faster, had fewer technical problems and was rated higher. Couper & Mavletova (2015) meta-analysis of 14 studies: scrolling had no effect on breakoff — [Koji summary table](https://www.koji.so/visuals/paging-vs-scrolling-survey-design-study-findings) (secondary summary; originals not checked)
- SurveyMonkey reports longer completion with paging and equal completion rates — [SurveyMonkey: pros and cons of scrolling vs multiple pages](https://surveymonkey.com/curiosity/pros-cons-of-scrolling-and-multiple-pages-in-surveys) (vendor)
- Answer changing: a scoping review (nursing education, 10 synthesized articles) found changes produced more wrong-to-right than right-to-wrong, refuting the "first instinct" belief — [Changing test answers: a scoping review](https://www.aminer.org/pub/656c17d3939a5f4082dcf023/changing-test-answers-a-scoping-review). Computer-administered USMLE Step 2 CK data showed the same direction, though the authors had retracted an earlier analysis — [BMC Med Educ 2019](https://bmcmededuc.biomedcentral.com/counter/pdf/10.1186/s12909-019-1816-3.pdf). Kim's causal reanalysis says answer *changing* and answer *reviewing* are distinct treatments, and the classic comparison only identifies effects for those who changed — [arXiv 1808.10577](https://arxiv.org/pdf/1808.10577)
- About 75% of college students believe changing answers lowers scores — [Spring.org.uk summary](https://www.spring.org.uk/?p=16767) (popular source)
- ETS says marking and reviewing takes time away from answering. Manhattan Prep says test takers rarely have time to redo more than 2–3 questions (prior notes) — [ETS GRE tips](https://www.eu.ets.org/gre/test-takers/general-test/prepare/strategies-tips.html); [Manhattan Prep](https://www.manhattanprep.com/gre/blog/gre-pacing-and-strategy-the-review-screen/)

### Inferences
- One question per screen fits the evidence for a mock exam. It reduces accidental skips, and the always-visible sheet makes the remaining blanks obvious, which matters since AMC blanks are scored deliberately. Survey "skips" are not the same as AMC strategic blanks, so that transfer is an analogy, not proof.
- Changing an answer should be cheap: tap a different letter in the sheet. Show a quiet "changed" history only in post-exam review.
- A "flag" count over about 5 could get a gentle reminder at the 10-minute mark. That would be a product choice, not evidence-based.
- An optional "scroll all" mode would serve students who practise like LIVE's single page, but it shouldn't be the default for timed mocks.

### Gaps
- I found no study comparing paged and scrolling layouts in timed multiple-choice *tests* with free navigation, only surveys. No study covers a fixed answer-sheet panel.

## How proof olympiads (IMO/USAMO) are presented in tools, and what the layout should be for one long problem with no answer box

### Takeaway
Proof problems are distributed as plain documents: HTML text plus PDF on imo-official, PDF+TeX notes from Evan Chen, and a LaTeX template of statements in OTIS-WEB. There's no interactive answer entry anywhere. The natural screen is a reading layout: a single centred measure-limited column, day grouping (3+3), a 4.5-hour timer per day, and a self-assessment control in place of an answer box.

### Cited Findings
- imo-official shows each year's problems as HTML under "Day 1" / "Day 2", titled Problem 1–6, with a "Proposed by [country]" credit. A Download PDF link per year and language (e.g. `/assets/documents/problems/2026/2026_eng.pdf`) sits beside a language selector with a remembered default. A year list runs 2026→1959, and the 2026 shortlist is marked "Available after IMO 2027" — [IMO official: problems](https://www.imo-official.org/problems.aspx)
- Evan Chen's index gives each IMO/USAMO/JMO year a PDF and TeX of his "own personal notes" (he calls them terser than other sources). Official committee solutions are copyrighted and not published. He rates each problem with his MOHS difficulty scale, 0–50 in steps of 5 — [Evan Chen: problems](https://web.evanchen.cc/problems.html)
- OTIS-WEB gives students a LaTeX template with all problem statements via a clipboard icon. Students don't have to reproduce the statement, and problems carry their source, e.g. "IMO Shortlist 2016 G2" — [OTIS syllabus (Scribd copy)](https://www.scribd.com/document/638197450/otis-syllabus)
- AoPS wiki USAMO problem pages couldn't be fetched (403), so their layout isn't verified here.

### Inferences
- Proof-mode layout: on laptop and wide, a single reading column (about 65–72ch) with the problem at the top and an optional collapsible "scratch notes" textarea or a "work on paper" note under it. The right rail lists the 3 problems of the current day with self-assessment chips: Not tried / Idea / Solved / Written up, plus an optional 0–7 self-score to match IMO marking. The 4.5 h per day timer stays in the top bar.
- Phone: the same column full-width with a bottom bar of Prev / "P2 of 3" / Next and a self-assessment chip. The rail becomes the sheet.
- After time expires, reveal the solution links (AoPS thread or Evan Chen PDF). Don't copy the text. Official solutions are copyrighted per Chen, so the trainer should link rather than host.
- Show the MOHS rating only after the attempt, so it doesn't bias effort. That's a product choice.

### Gaps
- No public tool found with an interactive proof self-assessment UI to cite. OTIS-WEB's problem view needs a login, and AoPS was blocked.
- I didn't verify reading-measure research for long math statements in this round. See evidence_on_screen_math.md in the prior notes.
