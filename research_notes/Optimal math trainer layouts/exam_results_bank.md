# Layouts for timed-exam answer sheets, question navigation, results/progress pages and faceted problem browsing (AMC 10/12 + AIME trainer)

Research date: 2026-11-18. Public pages only. Several official sources (MAA Edvistas guides as PDFs, ACT AIST PDF) could not be read (403 errors or unreadable PDF streams), so some platform details rest on third-party prep sites; this is flagged inline.

## How do major test platforms (Bluebook, TestNav, ACT online, ETS GRE/TOEFL, ExamSoft, AoPS/AMC mock sites, MAA online AMC) handle the question navigator, flags/review, timer display and hiding, and the end-of-section review screen?

### Takeaway
The big platforms all use the same core pattern: a countdown timer the student can hide (but which comes back or warns near the end), a per-question "Mark/Flag for review" toggle, and a navigator or review grid that shows each question's status (answered / unanswered / flagged, sometimes "not seen") and lets the student jump to any question *within the current section only*. Free AMC mock sites copy a cut-down version of this: a 75-minute timer that changes colour near the end, a number navigator, a flag button, and submit at any time.

### Cited Findings
**College Board Bluebook (digital SAT/PSAT/AP)**
- Students can hide the timer. Hidden, it stays out of view until 5 minutes remain, then the student gets an alert. The timer shows "how much time is remaining in each part of the test." — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)
- Prep-site summaries say that once 5 minutes remain the clock can no longer be hidden — [Applerouth: key features of Bluebook](https://www.applerouth.com/blog/key-features-of-college-boards-bluebook-app); [Bluebook accessibility features page](https://bluebook.collegeboard.org/students/accommodations-assistive-technology/accessing-bluebook-features-content) (search-result summary; not verified by direct fetch).
- Mark for Review uses a bookmark icon to flag a question to revisit — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)
- The Question Menu lets students "see which questions you skipped or marked for review and navigate to any question in the section." — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)
- Option Eliminator lets students cross out answer choices they think are wrong, and undo it — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)
- Keyboard shortcuts reported in search summaries of the Bluebook accessibility page: hide/show timer Ctrl+Alt+T (Win) / Cmd+Option+T (Mac); Mark for Review Ctrl+Alt+V; open/close question menu Ctrl+Alt+G — [Bluebook accessibility features](https://bluebook.collegeboard.org/students/accommodations-assistive-technology/accessing-bluebook-features-content) (from search snippet; the direct fetch of the tools page did not list them).
- Navigation is only possible within the current module — [EdisonOS: digital SAT test interface](https://www.edisonos.com/digital-sat/digital-sat-test-interface) (third-party).
- The only device-specific behaviour on the official tools page is pinch-to-zoom on tablets — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)

**ETS GRE**
- A "Mark" button flags a question; clicking it again unmarks. The Review screen reports each question's status (answered, not answered, not yet seen). The student selects a question on the Review screen and uses "Go to question"; "Return" goes back to where they were — [ETS: Navigating the test (transcript)](https://ets.org/sls/transcript/chapter-3-navigating-the-test.html)
- ETS says mark-and-review lets you revisit questions and change answers while section time remains, and warns this takes time away from answering — [ETS GRE strategies & tips](https://www.eu.ets.org/gre/test-takers/general-test/prepare/strategies-tips.html)
- Manhattan Prep advises that you are unlikely to have time to redo more than 2-3 questions, so heavy marking backfires — [Manhattan Prep: The Review Screen](https://www.manhattanprep.com/gre/blog/gre-pacing-and-strategy-the-review-screen/)

**ACT online / ACT international interface**
- Per ACT's official AIST student testing-system guide (search summary; the PDF could not be parsed directly): a review pane on the left shows which questions are seen, answered, or flagged; a "Hide Review" option hides that pane; a flag marks unsure questions and can be unflagged from the toolbar; the countdown timer sits in the upper-right toolbar — [ACT AIST Student Testing System (PDF)](https://www.act.org/content/dam/act/unsecured/documents/ACT-International-Subject-Test-AIST-Student-Testing-System.pdf)
- Third-party guides describe a row of question numbers along the bottom with flag icons, an Answer Masking tool and an Answer Eliminator, and say the timer is shown by default and can be toggled — [EdisonOS: digital ACT format](https://www.edisonos.com/act/digital-act-format); [EdisonOS: ACT tools update](https://edisonos.helpjuice.com/en_US/may2025-feature-updates/act-tools-now-available-mirror-the-online-test-experience)
- A tutoring blog reports the newer international interface lets students hide the countdown timer, which used to be permanently visible — [ACT launches a new testing interface](https://arjun-seth-6c3m.squarespace.com/blog/act-launches-a-new-testing-interface-for-international-students) (third-party; unverified).

**GED (analogue for "go to first blank")**
- GED's review screen has a "Review Unanswered" button that returns the test-taker to the first unanswered question in the section — [GED practice test: Question Review Screen](https://www.ged.com/practice-test/en/acs/rla/page_10.html)

**AMC mock-test sites**
- 8gwifi.org's free AMC 10/12 mock: 75-minute session; timer turns amber at 5:00 and red in the last minute; question navigator lets you jump to any question in any order; flag button; submit at any time or auto-submit at 0:00; scoring +6 correct / +1.5 blank / 0 wrong, max 150; draws a fresh random set of 25 real past problems — [8gwifi AMC mock test](https://8gwifi.org/math/amc/)
- amctrainer.com is a single-problem trainer, not a mock-test platform: exam selector (AMC 8/10/12/AIME/All), answer entry as one letter A-E (case-insensitive) or a 3-digit AIME answer with leading zeros (e.g. "009"), a streak counter (+1 correct, reset to 0 on wrong), an on-screen drawing tool, and colour/font customisation. No timer, results page or filters are described — [amctrainer.com](https://amctrainer.com)
- The AoPS wiki recommends using official past AMC 10 papers with a 75-minute timer to simulate test conditions; AoPS user-made mock AMCs vary in quality — [AoPS wiki: AMC 10](https://artofproblemsolving.com/wiki/index.php/AMC_10); [AoPS wiki: Mock AMC](https://artofproblemsolving.com/wiki/index.php/Mock_AMC)

**MAA official online delivery**
- MAA runs digital administration through the Edvistas portal (maa.edvistas.com), offers a digital practice competition and "highly encourage[s]" students to try it first; timing extensions require an accommodations form; the student-portal guide has a section titled "Important Note About the Timer" — [MAA: Guide to the AMC Student Portal (PDF)](https://maa.org/wp-content/uploads/2025/06/Guide-to-the-AMC-Student-Portal.pdf); [MAA 2024-25 AMC 10/12 Teachers' Manual](https://maa.org/wp-content/uploads/2024/08/2024-25-AMC-10-AMC-12-Teachers-Manual.pdf) (search-result snippets; both PDFs returned 403 on direct fetch).

### Inferences
- A convergent "standard kit" for the trainer: (a) countdown timer with a hide toggle that auto-reveals or warns at 5:00 (Bluebook) plus colour change at 5:00 / 1:00 (8gwifi); (b) per-question Flag toggle; (c) a navigator grid with three visual states (blank, answered, flagged) plus "current"; (d) a "jump to next blank" action (GED) and "jump to next flagged" action; (e) a review screen before submit listing blanks and flags.
- Because AMC 10/12 is one 75-minute section, the "within current section only" restriction is irrelevant except for AIME (also one section, 3 hours).
- Since AMC scoring gives +1.5 for blanks, a pre-submit review screen should show blank count and flagged count prominently; flagged-but-answered vs flagged-and-blank is a meaningful distinction for the AMC that the SAT/GRE do not have.
- Keyboard shortcuts in the Bluebook style (Ctrl+Alt+letter) avoid browser conflicts; a trainer could use simpler single-key shortcuts only when focus is not in a text input.

### Gaps
- Could not read Pearson TestNav, ExamSoft (Examplify), or TOEFL interface docs in the call budget; no findings on them.
- Bluebook's end-of-module review page ("Check Your Work") layout was not confirmed from an official source; search returned only a practice PDF line.
- No pixel dimensions or phone-specific behaviour of any navigator were found in public sources. Bluebook is tablet/laptop only; no official phone layout exists.
- MAA's online AMC student interface (answer entry, navigation, flags) could not be read: the official PDFs returned 403.
- AoPS's own timed mock-contest interface was not documented in public pages found.

## Bubble-sheet / answer-grid designs for recording answers from a paper booklet: grid vs list, tile sizes, keyboard entry for integers

### Takeaway
Little public UX research exists specifically on "digital answer sheet for a paper booklet". The closest sourced patterns are amctrainer's single-letter / 3-digit-with-leading-zeros entry and the mock-site navigator grid; layout decisions (grid vs list, tile size) must lean on general touch-target guidance and the platform patterns above.

### Cited Findings
- amctrainer.com accepts a single letter A-E for AMC 8/10/12 (upper or lower case) and a 3-digit number with leading zeros ("009") for AIME — [amctrainer.com](https://amctrainer.com)
- 8gwifi's mock uses A-E multiple choice with a question navigator, flag, and blank-aware scoring (+1.5) — [8gwifi AMC mock test](https://8gwifi.org/math/amc/)
- Bluebook's Option Eliminator (strike out choices, undo) is the official precedent for marking choices without committing — [Bluebook: Testing Tools](https://bluebook.collegeboard.org/students/tools)
- Baymard notes large hit areas for removable chips; same principle for tap targets in dense controls — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters)

### Inferences
- For 25 MC answers on a phone, a list of 25 rows each with five A-E bubbles plus a flag icon mirrors the paper bubble sheet the student will see on contest day; a 5x5 number grid works better as the *navigator/overview*, not the entry surface.
- For AIME, a numeric field per question (inputmode="numeric", 0-999) is simpler than a three-column digit grid; accept "9" and display "009" so students are not forced into the leading-zero format that amctrainer requires.
- Allow a tapped bubble to be untapped (back to blank), since a blank is worth 1.5 points on AMC 10/12 and is a deliberate choice, not an error.
- Desktop keyboard flow: digits/arrow keys to move between questions, A-E to pick, a key to clear, F to flag. This is an inference from the Bluebook shortcut model, not a sourced pattern.

### Gaps
- No sourced research found on answer-grid tile sizes, grid-vs-list comparisons, or OMR-sheet-to-digital entry studies. Platform touch-target guidelines (Apple HIG 44pt, Material 48dp) were not fetched in this session and should be confirmed by another researcher if needed.
- No public description found of how the MAA digital AMC or AoPS mocks lay out answer entry.

## Results dashboards in learning products (Khan Academy, Brilliant, Duolingo, Anki, chess.com/Lichess review): what drives re-engagement, and how to show pacing per question

### Takeaway
The strongest re-engagement pattern is "review your mistakes as an action, not a list": chess.com flags the few key moments and offers an immediate Retry that updates an adjusted score; Duolingo packages recent mistakes into a short, refreshed practice set; Khan Academy ties progress levels to getting skills right on tests. Per-question time appears in qbanks (UWorld shows average time spent) but no source found shows a per-question pacing chart in these consumer apps.

### Cited Findings
**chess.com Game Review (analogue for "rework your misses")**
- Highlights screen opens with a game graph (advantage over time), a one-line coach summary, an accuracy score 0-100, and move classifications (Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder) — [chess.com support: Game Review redesign](https://support.chess.com/en/articles/9363826-game-review-redesign)
- "Next" jumps between key moves; on a key move that could have been better, "Retry" replays the position; graduated hints ("Show Idea", "Show Fork", "Best"); if the retry succeeds the user sees what the score would have been — [chess.com support: Game Review redesign](https://support.chess.com/en/articles/9363826-game-review-redesign)
- Retries are added up into an "adjusted accuracy" score at the bottom of the move list — [chess.com: Game Review terms](https://www.chess.com/terms/game-review) (search snippet)
- chess.com cautions that accuracy is not the same as rating and is not an overall measure of strength — [chess.com: Game Review terms](https://www.chess.com/terms/game-review)
- Free members see accuracy and classifications; unlimited Game Review needs Premium — [chess.com support: Game Review](https://support.chess.com/en/articles/8584089) (search snippet)

**Duolingo**
- The Practice Hub's top module refreshes daily with a new targeted session; all practice content comes from the learner's recent lessons — [Duolingo blog: Guide to Practice Hub](https://blog.duolingo.com/guide-to-duolingo-practice-hub/)
- Mistakes review sits under "Your collections" for on-demand practice; sessions are small (e.g. "You'll review 10 mistakes in this practice set") — [Duolingo blog: Guide to Practice Hub](https://blog.duolingo.com/guide-to-duolingo-practice-hub/); [Duolingo blog: Ways to practice](https://blog.duolingo.com/ways-to-practice-in-duolingo)
- Sources conflict on whether mistakes practice is Super-only or free for all — [Duolingo blog: Ways to practice](https://blog.duolingo.com/ways-to-practice-in-duolingo) vs [Duolingo blog: Practice Hub guide](https://blog.duolingo.com/guide-to-duolingo-practice-hub/)

**Khan Academy mastery**
- Skill levels: Attempted, Familiar, Proficient, Mastered. Familiar = 70-85% on an exercise or all questions on the skill right on a quiz/test; Proficient = from Familiar, all right on an exercise/quiz/test; Mastered = from Proficient, all right on a Unit Test or Course Challenge — [Khan Academy help: How do Mastery levels work?](https://support.khanacademy.org/hc/bg/articles/5548760867853)
- Course Challenge no longer carries a separate share of mastery points; it samples skills across the course — [Khan Academy help: skill progress in Khan Academy Reimagined](https://support.khanacademy.org/hc/articles/47078681852045-Where-can-I-view-my-skill-progress-in-Khan-Academy-Reimagined) (search snippet; current rules not fully confirmed)

**Qbank results (UWorld, for per-question time)**
- The results screen reportedly shows "Your Average Time Spent (Sec)" and can be filtered by correct / incorrect / omitted; students build new blocks from "incorrect" mode to redo misses; timed mode allows 90 s per question — [Elite Medical Prep blog](https://elitemedicalprep.com/how-i-counsel-students-based-on-their-uworld-step-1-and-step-2-qbank-performance-analysis/); [Student Doctor Network forum](https://forums.studentdoctor.net/threads/stupid-question-about-uw.1134680) (third-party, not official UWorld docs)
- A common review order from users: incorrects first, then marked-but-correct, then unmarked correct — [Student Doctor Network forum](https://forums.studentdoctor.net/threads/stupid-question-about-uw.1134680)

**AMC mock results**
- 8gwifi results: AMC-format score out of 150, correct/wrong/blank breakdown, expandable per-question review with your answer, correct answer and a KaTeX step-by-step solution; no per-question timing — [8gwifi AMC mock test](https://8gwifi.org/math/amc/)

### Inferences
- Results page order suggested by these sources: (1) score /150 (or /15 AIME) with correct/wrong/blank counts; (2) a 25-cell strip coloured by outcome, doubling as a pacing chart if each cell's height or a bar shows minutes spent; (3) "Key misses" first (chess.com key moments), i.e. wrong answers and flagged-but-correct, each with a "Retry" that hides the solution until attempted; (4) an adjusted score after retries ("would have scored X"); (5) a short next-practice set of about 10 problems built from missed topics (Duolingo size).
- Per-question time is only measurable if the student taps the question they are working on while solving from paper; the answer sheet should treat "last selected row" as the active question for timing. This is an inference; no sourced product does this for paper booklets.
- Avoid presenting a single "accuracy"/skill number as ability (chess.com's own caveat); for AMC, the official cutoff context (e.g. AIME qualification) is more meaningful.

### Gaps
- Brilliant and Anki stats pages were not researched within the call budget; Lichess analysis not fetched.
- No source found with evidence (A/B data) on which results-page elements drive return visits; findings are product descriptions, not outcome studies.
- No consumer product found that charts per-question pacing against a target line; UWorld-type average time is the closest.

## Faceted search/filter UX on mobile vs desktop (NN/g, Baymard): filter sheets vs sidebars, applied-filter chips, result counts, zero-result states

### Takeaway
On mobile, put facets in a tray/overlay that keeps results partly visible and keep the result count visible at all times (NN/g); always show applied filters as removable chips with a Clear All, never just a count (Baymard). On desktop, a sidebar with the applied-filter row above results or above the sidebar both test fine.

### Cited Findings
**NN/g: Mobile faceted search**
- Avoid a separate facet screen that hides results (iStockphoto example); prefer a "push-out" tray over the results (Amazon iPhone app, eBay mobile) for "continuous visibility of results" — [NN/g: Mobile Faceted Search](https://www.nngroup.com/articles/mobile-faceted-search/)
- The tray comes from the right edge, leaving the left edge of results visible; a translucent shade dims results; use text labels "Filter"/"Refine" rather than cryptic icons — [NN/g: Mobile Faceted Search](https://www.nngroup.com/articles/mobile-faceted-search/)
- Keep the total result count visible at all times (Amazon fixes it in a header while the facet list scrolls); slow or scrolled-away counts are a problem — [NN/g: Mobile Faceted Search](https://www.nngroup.com/articles/mobile-faceted-search/)
- Recommends results update as soon as a filter is chosen, so users catch over-narrow filters immediately instead of "pogo-sticking" — [NN/g: Mobile Faceted Search](https://www.nngroup.com/articles/mobile-faceted-search/)
- Contrasting view: Algolia says on mobile it is better to let users batch facet selections before applying — [Algolia: Search filter UX best practices](https://www.algolia.com/blog/ux/search-filter-ux-best-practices/)

**Baymard: applied filters**
- 28% of benchmarked sites show no applied-filter overview; 72% of desktop sites provide one — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters)
- Desktop: overview above the product list, above the filter sidebar, or below a horizontal filter toolbar all work; no clear winner in testing; truncate second and later rows — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters)
- Mobile: either a horizontally scrolling chip row (truncate the rightmost chip so at least half shows, fade the edge, optional "4 Filters Applied" label) or stacked rows limited to 1-2 rows plus "See All Applied Filters" — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters); [Baymard guideline #2572: applied filters on mobile](https://baymard.com/guidelines/2572-applied-filters-on-mobile)
- Each chip needs a clear "x", large hit area, and a "Clear All" option; a count alone ("Filter (3)") is not enough — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters)
- For spec-like values that are ambiguous out of context, show the filter type as a small secondary label above the value — [Baymard: How to design applied filters](https://baymard.com/blog/how-to-design-applied-filters)
- Without an overview on mobile, users lack confirmation that filters applied and must reopen the filter interface to check — [Baymard: applied filters on mobile](https://baymard.com/guidelines/2572-applied-filters-on-mobile) (search summary)
- Many mobile filter result pages don't show which filters are applied; make active filters visible and easy to remove — [Contentsquare: Mobile filter UX](https://contentsquare.com/blog/mobile-filter-ux/)

### Inferences
- For the problem bank: values like "12", "2019", "#21-25" are ambiguous alone, so chips should carry the type ("Year 2019", "Problems 21-25", "AMC 12A") per Baymard's spec-site rule.
- Phone: a "Filters" button opening a bottom/side sheet with a live "Show 143 problems" count on the apply button reconciles NN/g (live count) and Algolia (batch apply). Desktop: left sidebar with immediate apply.
- Problem-number range and year range suit two-thumb range sliders or min/max steppers; status (unseen / attempted / wrong / correct / flagged) suits checkbox chips.
- Zero results: show which chip to remove to recover (e.g. "No AIME problems at difficulty 1. Remove 'Difficulty 1'?"). Inferred from NN/g's point about over-narrow filters; no direct source on zero-result layout was found.

### Gaps
- NN/g's article does not cover applied-filter display, number of facets, sort vs filter or zero results; Baymard's full guideline text is paywalled.
- No source found specifically on facet design for problem banks or question banks (e.g. AoPS, LeetCode); patterns are borrowed from e-commerce research.
