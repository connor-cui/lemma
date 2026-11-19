# Platform problem-screen layouts (math practice + digital testing), per device class

Research date: 2026-11-18. Public pages only, no sign-in. Many findings below are first-hand measurements I took in a browser with viewport emulation (375x812 "phone" with an Android user agent, 768x1024 "tablet", 1024x768 and 1440x900 "desktop"). Those are cited to the page URL with "(measured 2026-11-18)". Measurements are CSS px. Caveat: the phone preset also sends a mobile user agent, so a layout switch seen at 375px may be UA-triggered and not a pure CSS breakpoint.

## How do the platforms lay out statement, figure, answer area, feedback, hints, navigation and timer on phone / tablet / desktop?

### Takeaway
Nearly every math-practice site uses a single centered column (statement, then figure, then choices) on every device. They differ in where the primary action and feedback live. Khan Academy docks a bottom action bar (Check / Hints / Skip / draw tool) on all widths. LIVE by Po-Shen Loh keeps a sticky timer row and a "Check answers" button in the fixed header. amctrainer.com puts the answer box below the fold on phones and overlays fixed arrows on the content. Split panes (statement | work) show up only where there's a second workspace: LeetCode's code editor, Bluebook's Desmos panel and reading passages. LeetCode collapses to a tabbed single column on phones but keeps the split at 768px.

### Cited Findings

**LIVE by Po-Shen Loh (live.poshenloh.com, the user's primary UX reference)**
- The archive bills itself as a "smartphone-optimized interface for viewing and working on these actual math contest problems." It has 268 exams and 6,550 problems, browsable by concept and difficulty, with printable PDFs — [LIVE past contests](https://live.poshenloh.com/past-contests)
- The exam page is one long scrollable list of all 25 problems, not one problem per screen. It has a "Timed" 1:15:00 clock with a Start button ("Scroll down and press Start to try the exam!") and a numbered 1–25 jump row — [LIVE 2024 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2024A)
- Measured at 375px: after Start, a fixed 48px top bar shows a "Check" button, plus a sticky row reading "Started … Time left: 1:14:55" (the timer chip is about 55x48). A "You are not signed in" banner sits above problem 1. Each problem is a card with A–E choice buttons that are 40x40 squares, spaced 50px apart vertically, with the value text to the right. The total page height with all problems is about 17,400px — [LIVE 2024 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2024A) (measured 2026-11-18)
- Measured at 1440px: the same single column, with problem cards 768px wide and centered (left edge at 336px). The fixed top bar holds "Check answers" in the center and the timer at the right. Tapping a choice gives it a CSS class `unsubmittedSelected`, so the selection is held and nothing is graded until "Check answers" is pressed (deferred grading, exam style) — [LIVE 2024 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2024A) (measured 2026-11-18)
- Per-problem SEO page, top to bottom: breadcrumb, H1 "2024 AMC 10A Problem 12", intro links, stem, an SVG figure, A–E choices, "Answer: E", concept tags, a difficulty rating (1290) with an AMC 8/10/12/AIME histogram toggle, "Small hint", "Big hint", "Solution", then Prev/Next ("Problem 11" | "Full exam" | "Problem 13"). Hints and solution are rendered open as static text, not behind reveal toggles — [LIVE AMC 10A 2024 P12](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12) (measured 2026-11-18)
- Measured at 375px on that page: the 16px body font is Plus Jakarta Sans. The figure SVG renders at 261x224px. The problem stem doesn't start until about 1,150px down, because a "The Game" promo card plus the H1 and intro push it below the first screen. A floating 64x64 chat bubble is fixed at the bottom-right and overlaps content — [LIVE AMC 10A 2024 P12](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12) (measured 2026-11-18)

**amctrainer.com (andrewboldi/AMC-Trainer)**
- Answer entry is a single text box for both formats: type a letter (case-insensitive) for AMC, or a three-digit number with leading zeros (e.g. 067) for AIME. A fire-icon streak counter adds 1 per correct answer and resets to 0 on a wrong one. A pencil icon opens an on-screen drawing tool with color picker, eraser and clear (trash). Settings tabs cover Options (exam choice), Colors (text color, image inversion, gradients) and Customization (image "wiggle" on hover, font family) — [AMC Trainer](https://amctrainer.com)
- Measured at 375px on /play: a top icon row (Information, Report error, Sign in, streak, Stats, Settings, each 48x48) sits over a logo image 512px wide that overflows the 375px viewport. The drawing-tool pencil (48x48) is at the top right. The source title ("2019 AMC 10B #8") is centered, followed by the centered stem text and a 225x225 raster Asymptote figure. Prev/Next arrow buttons (45x57) are fixed at mid-screen (y≈674) and overlap the figure and the answer choices. The choices are inline KaTeX that wraps badly ("(B) 12 − / 4√3" split across lines), and choice (D) is clipped under the arrow. The text input (180x40) and SUBMIT (109x40) are at y≈930, below the 812px fold, and the input starts at x≈−2. Tapping SUBMIT with the keyboard open showed no visible feedback in my test — [AMC Trainer /play](https://www.amctrainer.com/play) (measured 2026-11-18)

**Khan Academy (logged-out practice exercise)**
- Measured at 375px: the content is a single column (stem, then a 208x250 figure, then "Choose 1 answer:" with 32x32 lettered choice circles about 103px apart). A bottom-docked action bar 66px tall stays pinned to the viewport bottom. Left to right it holds "Draw on exercise" (40x40), "Start over" (40x40), progress text "Do 7 problems", "Skip" (44x40) and a primary "Check" button (130x40). After a wrong answer, "Check" becomes "Try again" and "Skip" becomes "Hints" — [Khan Academy exercise](https://www.khanacademy.org/math/cc-eighth-grade-math/cc-8th-geometry/cc-8th-pythagorean-theorem/e/pythagorean_theorem_1) (measured 2026-11-18)
- Measured at 1440px: a collapsible unit sidebar (about 400px) on the left, with the exercise in a single centered column in the main area. The bottom bar spans only the main area (x≈433–1409), with the draw tool at the far left and Hints / Try again at the far right — same URL (measured 2026-11-18)
- Hints: on the iPad app, one user reported hints appearing only after a wrong answer, while web offered them up front — [KA community: Hint Option is Gone](https://support.khanacademy.org/hc/en-us/community/posts/360072222631-Hint-Option-is-Gone). Support answers say that on some question types you must scroll down to find the hints link, or dismiss the "Try Again" balloon before hints become clickable — same thread. (These are older forum posts.)
- Khan's blog splits support into "hints" (while answering) and "rationales" (after submitting) — [KA blog: How should people practice](https://blog.khanacademy.org/?p=963)

**College Board Bluebook (digital SAT / PSAT / AP)**
- Tools: a timer that can be hidden until the 5-minute alert, a Desmos calculator draggable anywhere on screen, a reference sheet on every math test, Highlights & Notes, Mark for Review (bookmark icon), Line Reader, Option Eliminator (restorable), a Question Menu (skipped and marked questions, jump to any question), and zoom (keyboard shortcuts on laptops, pinch on tablets) — [Bluebook testing tools](https://bluebook.collegeboard.org/students/tools)
- Two-pane layout: the left pane holds the passage or math stimulus (graphs, tables, diagrams), and the right pane holds the question, choices and response area. The timer, Desmos, reference sheet and Mark for Review are in the top toolbar, and the answer eliminator is the "ABC" strikethrough icon there. Next/Previous are at the bottom, and tapping the question number at the bottom opens the navigator — [EdisonOS digital SAT interface](https://www.edisonos.com/digital-sat/digital-sat-test-interface). Note: in practice, many math items with no long stimulus show in one column, and this source doesn't separate the two cases.
- In math modules, the annotate tool is replaced by Calculator and Reference buttons. The question navigator is "a black bar at the bottom of the screen" showing answered, skipped and marked questions (April 2024) — [Applerouth: Key features of Bluebook](https://www.applerouth.com/blog/key-features-of-college-boards-bluebook-app)
- Fall 2026 update: Desmos, reference sheets and images are "easier to use and see." Students can resize the calculator, view reference sheets "in a compressed layout," and zoom and pan charts, graphs and images — [Bluebook new & updated features](https://bluebook.collegeboard.org/test-admin/new-updated-features)
- Calculator position has changed between versions. An older Princeton Review guide (about 2024) says a compact calculator opened on the left with an "Expand" button. Newer 2026 guides say it opens as a panel on the right with the question kept visible on the left, and is resizable — [search summary of Princeton Review guide via studylib](https://studylib.net/doc/26295531/digital-sat-calculator-guide-from-princeton-review-); [Catalyst Test Prep (Sep–Nov 2026)](https://catalysttestprep.com/blog/desmos-calculator-digital-sat), which describes a "narrow panel beside the question." These sources conflict on side; the newest favor a side panel next to the question.
- AP digital exams: the timer is at top center and turns red at 5 minutes. Highlights & Notes are at the top right, Line Reader is under "More", and "Review Questions" is at the bottom. Desmos can be expanded and moved — [MathMedic: digital AP exam](https://mathmedic.com/?p=7625)
- Student-produced responses are entered in "a response field positioned near the question" — [SAT Suite: student-produced responses](https://satsuite.collegeboard.org/digital/whats-on-the-test/math/student-produced). For AP Stats, Bluebook offers toolbar math symbols or a plain QWERTY keyboard, with no autocorrect — [AP Stats digital response guidelines](https://apcentral.collegeboard.org/media/pdf/ap-statistics-digital-response-guidelines.pdf)

**ACT online**
- Tools: magnifier, line reader, answer eliminator (a large X over a choice), answer masking (hides choices), highlighter, mark for review, and a time-remaining indicator. A Desmos graphing calculator is built into Math — [PrepScholar: Can you take the ACT online](https://blog.prepscholar.com/can-you-take-the-act-online); [Acely: digital ACT](https://acely.com/act-prep/digital-act); [EdisonOS ACT tools](https://edisonos.helpjuice.com/en_US/may2025-feature-updates/act-tools-now-available-mirror-the-online-test-experience). I found no source giving pane placement or dimensions.

**Desmos Test Mode**
- Desmos runs calculators for high-stakes tests in 35+ states. Test Mode apps for Chromebook, Android and iOS lock the student into the configuration chosen before "Start Test." State versions differ (for example, degrees by default, an alphabetical keypad, no function definitions) — [Desmos Test Mode](https://desmos.com/test-mode); [Practice with testing calculators](https://help.desmos.com/hc/en-us/articles/18228147914381)

**LeetCode (statement | work split)**
- Measured at 1440px: a 48px top bar with Run/Submit centered. The left tabset is 706px wide (about 50%) with tabs Description / Editorial / Solutions / Submissions. On the right, Code is stacked over a Testcase / Test Result panel, and panes are resizable (flexlayout) — [LeetCode Two Sum](https://leetcode.com/problems/two-sum/description/) (measured 2026-11-18)
- Measured at 768x1024 and 1024x768: the split is kept, with each pane about 375px at 768 and tab labels truncated ("Sub…") — same URL (measured)
- Measured at 375px (mobile UA): a completely different single-column page. A 50px header sits above a 65px sticky tab strip (Description / Solutions / Submissions). The statement is full width, with the editor further down the page. A fixed "Get it from Google Play" app banner appears, which contradicts a competitor's claim that there's no official app — same URL (measured); [Yeetcode blog (competitor marketing)](https://yeetcode-static.pages.dev/blog/leetcode-mobile-problems)
- Desktop complaint: in the new UI, the Run Code result panel "takes up my entire Editor space," so users can't edit and see results at the same time — [LeetCode discuss](https://leetcode.com/discuss/feedback/176998/how-to-edit-code-and-see-run-code-results-at-the-same-time)
- A general tabbed-layout pattern: tabs (one panel at a time) are the fallback below 720px, with side-by-side splits only above that — [ServiceTitan Anvil tabbed layout](https://anvil.servicetitan.com/docs/kits/ai-kit/components/tabbed-layout/design.md)

**Codeforces**
- Measured at 375px: not responsive. The viewport meta is `initial-scale=0.4167`, the page lays out at about 901px wide with horizontal overflow, and the statement sits in the main column with a right sidebar (submit form and contest info) that runs off-screen — [Codeforces 1A](https://codeforces.com/problemset/problem/1/A) (measured 2026-11-18)

**AoPS Alcumus / MATHCOUNTS Trainer / For the Win**
- Alcumus requires sign-in ("Please sign in to use Alcumus"), so I couldn't observe the problem screen. The logged-out page shows the legacy AoPS shell, with a left sidebar menu (PLAY, PROFILE, REPORT, HALL OF FAME, HELP, SETTINGS) and a fixed-width desktop layout. It has over 13,000 problems with solutions and is adaptive — [AoPS Alcumus](https://artofproblemsolving.com/alcumus) (observed 2026-11-18)
- Alcumus accepts LaTeX in answer inputs — [AoPS community thread](https://artofproblemsolving.com/community/c5h3556886_alcumus_specs) (seen in a search snippet; the page returned 403 to my fetch)

**Brilliant**
- The ustwo case study covers in-lesson celebrations on correct answers, "moments of encouragement" when learners struggle, a "Level Gameboard" and progress trackers, prototyped on web and mobile. It gives no dimensions or layout specifics — [ustwo: Brilliant](https://ustwo.com/work/brilliant)
- A third-party listing mentions a clear "Check" button for checking solutions — [screensdesign showcase](https://screensdesign.com/showcase/brilliant-learn-by-doing)

### Inferences
- The common denominator for math (not code) is a single reading column about 640–770px wide on desktop (LIVE uses 768px). No math-practice site I could observe splits statement from answer on desktop. Splitting pays off only when there's a second live workspace (calculator, editor, scratchpad, long solution).
- The phone pattern that works best is KA's: content scrolls, and a bottom bar of about 66px holds the primary action plus tools (draw, hints). LIVE's sticky header timer and Check also keep the action reachable. amctrainer's below-the-fold input and floating arrows over the content are the anti-pattern.
- For tablets, LeetCode at 768 shows that a two-pane split with about 375px panes is cramped: tabs truncate and the statement wraps tightly. A math trainer is likely better off keeping one column at 768 portrait and splitting (problem | scratch/solution) only at ≥1024 landscape.

### Gaps
- Alcumus, Brilliant lessons, MATHCOUNTS Trainer and Bluebook itself all need an account or app install, so I couldn't measure their problem screens. From memory, not verified: Alcumus shows the problem with an answer box and Submit, then shows correct/incorrect with the full solution and a difficulty rating underneath. Treat this as unsourced.
- I found no official breakpoints for Bluebook, KA or LIVE. The numbers above are observed at the preset widths only.
- I found no source with exact ACT online pane placement.

## Where does feedback appear after submission, and does it stay in view on phones?

### Takeaway
Khan Academy anchors feedback to the persistent bottom bar, so it's always in view on phones. LIVE defers all grading to a single "Check answers" press for the whole exam. Testing platforms (Bluebook, ACT) give no per-item feedback during the test. amctrainer gives only streak-counter feedback, and its submit sits below the fold.

### Cited Findings
- KA, measured at 375px: after a wrong answer, a popover ("Not quite yet… Give it another try!" plus a "Show a step" button and a close X) appears just above the bottom bar on the right and overlaps the choice list. The bar's button changes to "Try again" and "Skip" changes to "Hints", so the feedback stays in view whatever the scroll position. On desktop, the same popover appears at the bottom right of the main area — [KA exercise](https://www.khanacademy.org/math/cc-eighth-grade-math/cc-8th-geometry/cc-8th-pythagorean-theorem/e/pythagorean_theorem_1) (measured 2026-11-18)
- KA's older "Try Again" balloon blocked the hints link until dismissed — [KA community](https://support.khanacademy.org/hc/en-us/community/posts/360072222631-Hint-Option-is-Gone)
- LIVE: choices are marked "unsubmittedSelected" until the header "Check answers" grades the exam — [LIVE 2024 AMC 10A](https://live.poshenloh.com/past-contests/amc10/2024A) (measured). The per-problem pages show the answer, hints and solution inline without any interaction — [LIVE P12](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12)
- amctrainer: the feedback is the streak counter in the top bar (+1 or reset to 0) — [AMC Trainer](https://amctrainer.com). On phones the submit control sits below the fold (measured).
- General guidance: a bottom sheet that covers all the answers forces the user to remember what they picked, and a small error banner is easy to miss if the main button invites moving on — [screensdesign: wrong-answer feedback UX](https://screensdesign.com/articles/mobile-quiz-wrong-answer-feedback-ux/). Modal bottom sheets make the page behind them inert, while non-modal ones don't — [LogRocket via plushcap](https://www.plushcap.com/content/logrocket/blog/logrocket-how-to-design-bottom-sheets-for-optimized-user-experience)
- Brilliant celebrates correct answers inside the lesson and adds encouragement on struggles — [ustwo: Brilliant](https://ustwo.com/work/brilliant)

### Inferences
- For a trainer: put verdict feedback in or right above a sticky bottom action bar, non-modal, and leave the chosen option visibly marked (correct or wrong styling) so nothing has to be remembered. Put the solution below the problem and scroll to it only on request.

### Gaps
- I couldn't observe Alcumus or Brilliant feedback placement without logging in.

## How are figures sized and placed, and how is scratch work supported?

### Takeaway
Figures go inline below the stem, at a fixed modest size (about 210–260px wide on phones), usually as SVG or raster images, with no zoom besides Bluebook's new zoom/pan and ordinary pinch. Scratch work ranges from nothing (LIVE, LeetCode) to an on-screen draw overlay (KA's "Draw on exercise", amctrainer's pencil tool) to physical scratch paper (Bluebook).

### Cited Findings
- LIVE: an inline SVG figure at 261x224 on a 375px phone, placed between the stem and the choices — [LIVE P12](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12) (measured)
- amctrainer: a raster Asymptote image at 225x225, centered, with fixed nav arrows overlapping it on phones; there's a settings toggle for image inversion (dark mode) and "wiggle on hover" — [AMC Trainer /play](https://www.amctrainer.com/play) (measured); [AMC Trainer](https://amctrainer.com)
- KA: a 208x250 inline figure, plus "Draw on exercise" in the bottom bar on both phone and desktop — [KA exercise](https://www.khanacademy.org/math/cc-eighth-grade-math/cc-8th-geometry/cc-8th-pythagorean-theorem/e/pythagorean_theorem_1) (measured)
- amctrainer's drawing tool has a color picker, eraser and clear — [AMC Trainer](https://amctrainer.com)
- Bluebook (fall 2026): students can zoom and pan charts, graphs and images. Zoom uses keyboard shortcuts on laptops and pinch on tablets — [Bluebook updates](https://bluebook.collegeboard.org/test-admin/new-updated-features); [Bluebook tools](https://bluebook.collegeboard.org/students/tools)
- Bluebook doesn't allow marking up math diagrams, so scratch paper is provided — [PrepExpert](https://prepexpert.com/goodbye-paper-sat-heres-what-actually-changed-and-how-you-should-be-prepping/). One student complained, "I have to write out every single figure by myself" (Sep 2025) — [Hi-Lite](https://hilite.org/97802/feature/high-schoolers-struggle-with-the-new-digital-sat/)
- A tutor worries about errors when copying problems from screen to paper — [Crimson Coaching](https://crimson-coaching.squarespace.com/blog-1/sat-tutor-finds-bad-changes)

### Inferences
- A trainer should render figures as SVG, scaled to the column width with a sensible max (for example min(100%, about 420px)), offer tap-to-zoom or pinch, and offer drawing over the figure. Drawing over the figure is exactly what students say they miss on the digital SAT. On tablet and desktop, a side scratch pane or a stylus overlay could hold a copy of the figure.

### Gaps
- I found no source with stylus-specific behavior (Apple Pencil, palm rejection) on any of these platforms.

## What do users and reviewers praise or complain about?

### Takeaway
The complaints cluster around small touch targets, accidental taps between hint and check, panels that cover the work, layouts that aren't responsive, and losing the ability to draw on diagrams. Praise is scarce and generic: the movable or resizable calculator, the 5-minute timer alert, LIVE's "clean" free archive.

### Cited Findings
- KA iPad: students hit "hint" when they meant "check answer," which breaks their streak. Users asked for an "Are you sure?" confirmation — [KA community: hint confirmation](https://support.khanacademy.org/hc/en-us/community/posts/205301458/comments/206460778)
- KA iPad: the Check button stopped responding; on multi-part questions you had to scroll to find more answer areas — [KA search results, community posts](https://support.khanacademy.org/hc/ka/community/posts/360000277071/comments/360000108292)
- LeetCode on phones: targets are built for a mouse, it needs horizontal scrolling, and fonts are too small, so users keep zooming (competitor marketing, one-sided) — [Yeetcode blog](https://yeetcode-static.pages.dev/blog/leetcode-mobile-problems)
- LeetCode desktop: the result panel covers the editor — [LeetCode discuss](https://leetcode.com/discuss/feedback/176998/how-to-edit-code-and-see-run-code-results-at-the-same-time)
- Bluebook: the calculator can be dragged so it doesn't block the question. Guides warn that Bluebook's Desmos differs slightly from desmos.com — [LearnQ](https://blogs.learnq.ai/?p=4053); [Bluebook tools](https://bluebook.collegeboard.org/students/tools)
- Digital SAT: students must redraw figures by hand — [Hi-Lite](https://hilite.org/97802/feature/high-schoolers-struggle-with-the-new-digital-sat/)
- My own observed problems (not user reviews): amctrainer has logo overflow, KaTeX choices that wrap badly, arrows overlapping content, and submit below the fold — [AMC Trainer /play](https://www.amctrainer.com/play). LIVE's problem pages bury the stem about 1,150px down under promos, and a floating chat bubble covers content — [LIVE P12](https://live.poshenloh.com/past-contests/amc10/2024A/problem/12). Codeforces isn't responsive — [Codeforces 1A](https://codeforces.com/problemset/problem/1/A)

### Inferences
- Design rules that follow: keep Hint and Submit far apart, or confirm the hint (especially when hints cost streak or score). Use touch targets of at least 44px (LIVE's 40px and KA's 32px choice markers sit inside larger tappable rows). Never overlay fixed controls on the content column. Keep the problem stem in the first screen on phones.

### Gaps
- I found no app-store reviews or Reddit threads specifically about Brilliant's or Alcumus's problem-screen layout. Searches returned only unrelated products.
