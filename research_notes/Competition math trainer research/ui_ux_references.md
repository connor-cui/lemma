# UI/UX References and Design Principles for a Competition-Math (AMC/AIME) Practice Site

Research date: 2026-11-17. Scope covers interface patterns only. No proprietary question content was copied. Observations marked "live inspection" come from my own browser session on the named URL on 2026-11-17, without signing in or entering personal data (only "Reject Optional" was clicked on the cookie banner).

## A. College Board SAT Suite Question Bank: how the working interface behaves

### Takeaway
The SAT bank's clarity comes from three things: a short, numbered step-by-step scope selection; a live result count; and removable filter chips with count badges ("Difficulty (1)"). Its weak points are that it splits filtering into two models (a pre-search wizard plus post-search filters), keeps no filter state in the URL, shows rows as opaque IDs with no problem preview, puts a marketing carousel above the results, and uses a cramped table on phones. A practice site should keep the first three ideas and fix the rest.

### Cited Findings

**Domain / entry**
- `satsuitequestionbank.collegeboard.org` now redirects to `satsuiteeducatorquestionbank.collegeboard.org` and is branded "Educator Question Bank". The landing hero says "Create custom, targeted question sets to improve instruction", has one primary CTA ("Find Questions"), and lists three value bullets: thousands of real test questions, filtering, and PDF export. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/)
- A OneTrust cookie dialog covers the page until you dismiss it. It offers "Accept All", "Reject Optional" and "Manage Cookies". — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/)

**Search builder (progressive disclosure, /digital/search)**
- The page is titled "Create a Question Set" and uses numbered steps that appear one at a time. "Step 1: Choose Your Assessment" is a select (SAT; PSAT/NMSQT & PSAT 10; PSAT 8/9). "Step 2: Choose Your Section" (Reading and Writing / Math) appears only after Step 1 is chosen. "Step 3: Find Questions by Domain" then shows four Math domain checkboxes (Algebra; Advanced Math; Problem-Solving and Data Analysis; Geometry and Trigonometry). Cancel and Search buttons sit at the bottom. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/search)
- Every control has a real `<label>`. The accessibility tree exposes "combobox 'Select Assessment'" and "checkbox 'Algebra'", so the form is screen-reader legible. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/search)

**Results page (/digital/results)**
- At the top is an instructions block that explains each later filter: Difficulty ("Choose one or more difficulty levels… (easy, medium, or hard)"), Skill, Exclude Active Questions ("exclude questions already available on full-length practice tests"), and Include State Standards. Next come the steps to build a set: select an ID to preview, check boxes to add, and Export to PDF with or without answers and explanations. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- A "Discover What's New" promo carousel sits between the instructions and the results. It announces "Select all items on any Search page" and has back/next arrows. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- "Your Search Criteria" shows the wizard choices as read-only chips (Assessment: SAT · Section: Math · Domain: Algebra) beside a "New Search" link. These chips cannot be edited in place; you have to restart the search. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- "Add Filters:" is a row of pill buttons (Difficulty, Skill, State Standards) plus an "Exclude Active Questions" checkbox with a (?) tooltip. An "Export" button on the right is disabled until something is selected. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- Live result count: "616 questions in results set." for SAT › Math › Algebra. After saving Difficulty = Hard, the count became 147, the pill changed to "Difficulty (1)", and a removable chip "Hard ×" (with a tag icon) appeared under the filter row. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- The Difficulty filter opens a panel titled "Select Difficulty" with the helper text "You can refer to your practice test results to see what levels you can improve on." It has three checkboxes (Easy / Medium / Hard) and explicit "Clear" and "Save" buttons, so filtering does not update live. The three checkboxes sit in a scroll container that draws vertical and horizontal scrollbars it doesn't need. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- Table: a select-all checkbox in the header (its tooltip says it selects all items on the current page), then ID # (an underlined link that opens the preview), Difficulty, Domain and Skill. Difficulty, Domain and Skill are sortable ("Click to sort in ascending order"), and every column header has a (?) tooltip that defines the term (e.g., "Skills are the subcategories of each domain."). — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- Difficulty is drawn as a 3-segment bar: 1, 2 or 3 blue segments filled out of 3, with the empty segments in light gray. The underlying text and image alt still say "Easy" / "Medium" / "Hard", so the meaning doesn't depend on color alone. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- A "Show Questions: Selected | All" segmented toggle and a "Manage Selection" dropdown let the user review the basket. Pagination offers "View: 10 | 30 | 50" and numbered pages (1 2 3 … 62). — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- The URL stays `/digital/results` with no query parameters after the search or the filter change, so a filtered view can't be bookmarked or shared through the URL. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)

**Question detail (modal preview)**
- Clicking an ID opens a large modal titled "Question ID: <id>". A one-row metadata table at the top shows Assessment / Section / Domain / Skill / Difficulty bar. The body is two panes: the stem on the left (with a "Difficulty: Hard" text label), and on the right a pane that stays empty until you check "Show correct answer and explanation", which reveals "Rationale" with "Correct Answer: …" and the worked explanation. The footer has Back, the answer toggle, a primary "Add to PDF" button, and Next, so you can step through the result list inside the modal. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)
- Math is rendered as images whose alt text uses MathSpeak-style verbal markup (e.g., "StartFraction … Over … EndFraction"). Stem and rationale are set in a Times-like serif, while the UI chrome uses a sans-serif. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)

**Export**
- An "Export PDF" menu, labelled "Export PDF Menu", is backed by a loading dialog: "Please wait, exports can take up to 30 seconds to process." It includes a "Cancel Export" button. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)

**Phone viewport (375×812 emulation)**
- At 375 px, the header becomes a hamburger. The blue hero and the "What's New" promo fill more than the first full screen before any results appear. Filters, Export, chip, count, the Selected/All toggle and Manage Selection all stack vertically. The table keeps its desktop columns and scrolls sideways inside its container: Domain and Skill are cut off at the right edge, and each row grows very tall, mostly with empty space. The page itself has no horizontal overflow (scrollWidth = clientWidth = 375 px). Total page height with 10 rows was about 5,600 px. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)

### Inferences
- **What makes it clear:** (1) Scope is narrowed in a fixed order (assessment → section → domain), which matches how teachers think. (2) The live result count gives instant feedback on how restrictive the filters are. (3) Applied filters show up twice, as a count badge on the filter button and as a removable chip. (4) Plain-language tooltips explain the taxonomy terms (domain vs. skill). (5) Difficulty uses redundant encoding (filled segments plus a text label), which is colorblind-safe.
- **What's clunky:** (1) The 3-step wizard has to be completed before any results appear. (2) Scope chips can't be edited, so "New Search" wipes everything. (3) Filters wait for an explicit Save instead of applying live. (4) No URL state, so nothing can be shared or bookmarked, and Back may lose state (not tested). (5) Rows show only a hash ID, with no stem snippet, so every problem has to be opened in a modal to judge it. (6) Promotional and instructional content pushes results below the fold, which is worst on mobile. (7) No free-text search was visible. (8) On mobile, a desktop data table scrolls inside itself instead of turning into a card list.
- **Patterns to adapt for AMC/AIME:** Use one page instead of a wizard: a left facet rail on desktop (Contest: AMC 8/10/12/AIME; Year range; Problem # range; Topic → subtopic; Difficulty range; Status: unseen/attempted/solved/flagged) with the result list on the right, live counts, chips, and all state encoded in the URL. Keep the "preview with Back/Next stepping" idea, but make it a split pane or a dedicated route rather than a modal. Keep the answer and solution hidden until the user explicitly reveals them; for a practice tool this matters even more than for teachers. Keep basket/selection semantics ("Selected | All") for the custom-session builder.

### Gaps
- I did not test the Skill or State Standards filter contents in depth, keyboard-only navigation through the modal, page refresh or Back-button state retention, or the actual PDF output (export would trigger a file download, which I avoided).

---

## B. Other reference interfaces: specific, reusable patterns

### Takeaway
The best patterns for this site come from coding-practice banks (Codeforces' numeric difficulty range and tag AND/OR logic, LeetCode's status/difficulty/tag filters on any list), adaptive math practice (AoPS Alcumus' per-topic 0–100 rating that works as a probability), mastery ladders (Khan Academy), spaced-review queues (Anki/FSRS), and keyboard-first restraint (Linear's Cmd+K and visible shortcut hints).

### Cited Findings

**Codeforces problemset (difficulty range + tags, URL-encoded)**
- The problemset has a "Filter Problems" panel with two "difficulty:" boxes for the lower and upper rating bounds, a tag list, and a "combine tags by OR" option. — [Codeforces blog 109544 (CPDojo)](https://codeforces.net/blog/entry/109544) / [search summary](https://codeforces.com/blog/entry/63612)
- Filters are encoded in the URL, e.g. `/problemset?tags=2800-` and `/problemset/page/6?tags=1400-` (rating bounds as tag tokens) and `/problemset/page/8?tags=dp`. — [codeforces.com/problemset?tags=2800-](https://codeforces.com/problemset?tags=2800-); [codeforces.com/problemset/page/8?tags=dp](https://codeforces.com/problemset/page/8?tags=dp)
- Problems can be sorted by solved count, but there was no native custom solved-count range. The third-party CPDojo added "solved by at least X / at most Y" plus a "must include selected tags" (AND) checkbox. — [Codeforces blog 109544](https://codeforces.net/blog/entry/109544)
- Direct fetch of codeforces.com/problemset returned HTTP 403, so I could not inspect the live panel. — (fetch attempt, 2026-11-17)

**LeetCode lists**
- On any problem list, you can filter by difficulty, status, or tags and search within the current list. — [LeetCode Support: How to use My List](https://support.leetcode.com/hc/en-us/articles/360013577094-How-to-use-My-List)

**AoPS Alcumus (closest domain competitor)**
- Each topic has a 0–100 rating, and the rating reads as a probability: 75 means the system expects about 3 of 4 average problems in that topic to be answered correctly. Low ratings bias selection toward easier problems and high ratings toward harder ones. Previously seen problems are less likely to reappear. — [AoPS blog: Alcumus, a peek under the hood](https://artofproblemsolving.com/blog/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Difficulty settings (Easy, Normal, Hard, Insane) change pace rather than content: a lower setting makes topic progress and subject rating move more slowly. — [AoPS blog](https://artofproblemsolving.com/blog/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- The progress bar turns green when a subject is passed and blue when it is mastered. Alcumus also has a topic map showing how topics connect. It is free but needs an AoPS account. — [AoPS Wiki: Alcumus](https://artofproblemsolving.com/wiki/index.php/Alcumus)

**Khan Academy mastery ladder**
- Five skill levels: Not started → Attempted → Familiar → Proficient → Mastered, worth 0/–/50/80/100 points. Course mastery % counts only Proficient and Mastered skills. A mastered skill can drop to Familiar after an exercise score below 70%. Older 2018 rules said a drop to Proficient happened at 70–99%, so sources conflict. — [Khan Academy Help: How do mastery levels work?](https://support.khanacademy.org/hc/bg/articles/5548760867853); [2018 update post](https://support.khanacademy.org/hc/de/community/posts/360023249611/comments/360003019811)

**Anki / FSRS review queues**
- FSRS "desired retention" is the share of cards you expect to recall when due. Higher retention means more reviews per day, and there is a minimum-workload point. The recommended range is 0.70–0.97. — [FSRS wiki: The optimal retention](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention)
- Changing desired retention doesn't reschedule existing cards by default. Backlogs of overdue cards distort scheduling. — [Anki forums](https://forums.ankiweb.net/t/fsrs-not-achieving-desired-retention-after-2-months/60504); [FSRS4Anki helper](https://github.com/open-spaced-repetition/fsrs4anki-helper)

**Linear-style restraint and keyboard-first UX**
- Linear markets its design as keyboard-first for pro users. — [Linear: Meet your new superpower](https://linear.app/features/level-up)
- Third-party analyses describe Cmd+K as a universal entry point with fuzzy search, mnemonic single-key shortcuts (S for Status, P for Priority), and shortcut hints shown next to menu items so users learn them over time. They also describe optimistic UI that updates instantly and syncs in the background. — [Blake Crosley: Linear design guide](https://blakecrosley.com/guides/design/linear); [Gunpowder Labs: Linear's delightful patterns](https://gunpowderlabs.com/2024/12/22/linear-delightful-patterns)
- Limitation: keyboard shortcuts disappear on touch devices, where the command palette becomes a search bar. — [Blake Crosley](https://blakecrosley.com/guides/design/linear)

### Inferences
- **Problem bank list:** Borrow Codeforces' numeric difficulty range, but express it in the site's own scale (see section C). Offer an explicit Any/All toggle for topic tags. Put every filter in the URL (`?contest=amc12&years=2015-2025&topics=nt,combo&diff=4-7&status=unsolved`) so views can be bookmarked and Back works.
- **Rows:** Show contest/year/number, topic tags, a difficulty marker with a text label, personal status (unseen / attempted / solved / solved-with-hint / flagged), and the first line of the stem as a snippet. Avoid opaque IDs like the SAT bank's.
- **Progress model:** A per-topic rating that reads as a probability (Alcumus) is more meaningful than raw counts. Pair it with a short mastery ladder (Khan) and spaced re-exposure of missed problems (FSRS-like "due for review" queue).
- **Restraint:** Use a Cmd/Ctrl+K palette for jumping to "AMC 12A 2021 #17" or a topic. Give the problem page single-key shortcuts (A–E to choose, Enter to submit, H for hint, S for solution, N/P for next/previous, F to flag), each shown in a tooltip. On mobile, replace them with a bottom action bar.

### Gaps
- I could not verify LeetCode's current problem-page split pane or shortcut set from a primary source (search returned only third-party pages). Brilliant and Desmos interface specifics weren't researched in this pass. Duolingo review-queue specifics also weren't researched. Codeforces' live filter panel returned 403.

---

## C. Design principles: typography, dashboards, color, accessibility

### Takeaway
Set math in KaTeX's Computer Modern-style fonts (KaTeX renders math at 1.21× the surrounding text by default), keep reading lines at or under about 80 characters, and pair them with a sans-serif UI face. Build the dashboard around actionable metrics and single-screen glanceability rather than vanity totals. Encode difficulty with a perceptually uniform, colorblind-safe sequential palette plus text. Meet WCAG 2.2 AA: 24×24 px targets, focus not obscured, 3:1 non-text contrast, no drag-only controls, and honor reduced motion. KaTeX's default MathML output is the accessible path for screen readers.

### Cited Findings

**Math typography**
- KaTeX renders math "1.21× larger" than the surrounding text by default, to keep sub- and superscripts readable; this can be adjusted with CSS (e.g., `.katex { font-size: 1.1em; }`). It ships fonts as ttf/woff/woff2, with woff2 recommended for modern browsers because the files are smaller. — [KaTeX docs: Font](https://katex.org/docs/font)
- WCAG's Visual Presentation guidance (1.4.8, AAA) says lines should be at most 80 characters (40 for CJK), not fully justified, with line spacing of at least 1.5. — [W3C Understanding SC 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation)
- Anthropic's frontend-design skill also recommends lines under about 80 characters and slightly more line-height for serif body text. — [anthropics/skills frontend-design SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)
- The SAT bank sets problem text and math in a serif and its UI in a sans, which is a familiar exam-like split. — [Live inspection](https://satsuiteeducatorquestionbank.collegeboard.org/digital/results)

**Dashboards and metrics**
- Stephen Few defines a dashboard as a single-screen display of the most important information needed for a job, monitored at a glance. His 13 common mistakes include burying the most important data, the wrong chart type, inaccurate quantitative encoding, useless clutter, misused color (red/green), and fragmenting the big picture. A dashboard should be meaningful even when all is well, not only when flagging exceptions. — [UXmatters review of Information Dashboard Design](https://uxmatters.com/mt/archives/2007/04/book-review-information-dashboard-design.php); [Data School: 13 dashboard mistakes](https://www.thedataschool.co.uk/anh-vu/are-you-making-these-13-dashboard-design-mistakes/); [ArcGIS: author effective dashboards](https://enterprise.arcgis.com/en/portal/10.6/use/author-effective-dashboards.htm) (secondary summaries, not the book itself)
- Eric Ries: vanity metrics "make you feel good, but they don't offer clear guidance for what to do"; an actionable metric shows clear cause and effect. His "three A's" are actionable, accessible, auditable. — [Next Big Idea Club: Why vanity metrics are dangerous](https://nextbigideaclub.com/magazine/ericries-vanity-metrics-dangerous/4781/); [Tim Ferriss blog guest post (2009)](https://tim.blog/2009/05/19/vanity-metrics-vs-actionable-metrics/)

**Color for difficulty scales**
- Viridis (Matplotlib's default) and its siblings magma, plasma and cividis are perceptually uniform, colorblind-friendly, and have monotonically increasing luminance, so they also read in grayscale. Cividis is suggested for audiences with many colorblind viewers. — [viridisLite manual](https://sjmgarnier.r-universe.dev/viridisLite/doc/manual.html); [stanstrup: colors](https://stanstrup.github.io/figure_presentation/topics/01_colors.html)
- Some ColorBrewer sequential palettes are colorblind-safe, but at least one critic disputes how perceptually uniform they are. — [rud.is (2015)](https://rud.is/b/2015/07/20/using-the-new-viridis-colormap-in-r-thanks-to-simon-garnier)

**WCAG 2.2 AA (new criteria relevant here)**
- 2.4.11 Focus Not Obscured (Minimum, AA): a focused element must not be entirely hidden by author content, which bites with sticky headers, sticky timers and bottom action bars. 2.5.7 Dragging Movements (AA): any drag action needs a single-pointer alternative, which applies to range sliders. 2.5.8 Target Size (Minimum, AA): 24×24 CSS px or adequate spacing. 3.2.6 Consistent Help (A). 3.3.7 Redundant Entry (A). 3.3.8 Accessible Authentication (Minimum, AA): no cognitive tests at login. 2.4.13 Focus Appearance is AAA (2 px perimeter, 3:1 change). 4.1.1 Parsing was removed. — [W3C: What's new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- 1.4.11 Non-text Contrast (AA) requires 3:1 for UI components and graphical objects, including chart marks and focus indicators. 2.3.3 Animation from Interactions (AAA) says interaction-triggered motion should be possible to disable, usually via `prefers-reduced-motion`. — [W3C WCAG 2.2 Understanding docs, via search summary](https://w3c.github.io/wcag/understanding/visual-presentation.html); [Passiro: animation & motion](https://passiro.com/web-accessibility/designers/animation-motion)

**Screen-reader math**
- KaTeX's `output` option defaults to `htmlAndMathml`: "Outputs HTML for visual rendering and includes MathML for accessibility." — [KaTeX docs: Options](https://katex.org/docs/options)
- Chrome 109 shipped MathML Core by default. — [Chrome blog: New in Chrome 109](https://developer.chrome.com/blog/new-in-chrome-109/); [Igalia](https://igalia.com/2023/01/10/Igalia-Brings-MathML-Back-to-Chromium.html)
- NVDA users have needed the MathCAT or Access8Math add-on to have math read aloud. A Dec 2025 article reports that MathCAT was merged into NVDA core in Nov 2025; I have not confirmed this independently. — [WebAssign screen reader guide](https://help.cengage.com/webassign/student_guide/c_a_screen_reader_config.htm); [HTMHell 2025: A11y in math on the web](https://htmhell.dev/adventcalendar/2025/12/)
- KaTeX's `render-a11y-string` contrib can produce a spoken-text string to use as an aria-label. This comes from a third-party docs mirror. — [tessl KaTeX accessibility docs](https://tessl.io/registry/tessl/npm-katex/files/docs/accessibility.md)

### Inferences
- **Typography:** Use one sans-serif UI face with good tabular figures for counts, timers and ratings. Problem stems can be a serif that harmonizes with KaTeX's Computer-Modern-like glyphs, or the same sans. Either way, keep stems in a column of about 60–75 characters, line-height ≥1.5, and consider reducing `.katex` from 1.21em to about 1.1em if inline math looks oversized next to the chosen body face. Self-host KaTeX's woff2 fonts.
- **Difficulty encoding:** Combine a monotonic luminance ramp (viridis- or cividis-derived, tuned to 3:1 against the background) with a number or text label ("AMC 12 #21–25 · Hard", or "Rating 6/10"), plus a segmented or filled glyph like the SAT 3-segment bar. Never encode difficulty with hue alone, and avoid red/green.
- **Difficulty-range selector:** A two-thumb slider must also expose two number inputs or stepper buttons (2.5.7, 2.5.8). Show a mini histogram of problem counts above the track so the user sees the "difficulty curve" they are selecting, which is a faceted-count idea applied to a range.
- **Dashboard:** Lead with actionable items: weakest topics with a "Practice 10" button, problems due for review, and a calibrated per-topic estimate (Alcumus-style probability) with uncertainty or sample size shown. De-emphasize vanity totals (total problems solved, streaks). Show accuracy split by difficulty band so it isn't confounded by problem mix. Use a single screen with no decorative gauges.
- **Problem page:** On desktop, make it a focused single column (stem, then choices, then actions), with an optional split pane for scratch notes or the solution after reveal. The timer should be optional and must never obscure focus (2.4.11). On mobile, use a sticky bottom bar with A–E and Submit, and give every target at least 24 px, ideally 44 px.

### Gaps
- I did not fetch a primary source on specific font pairings with KaTeX (KaTeX's font page gives no pairing advice), or on Brilliant's or Desmos' typography. Few's 13 mistakes are cited from secondary summaries. The NVDA–MathCAT core merge is unverified.

---

## D. What "GetLayers" is

### Takeaway
"GetLayers" is most likely **GetLayers AI (getlayers.ai)**, a paid library of copy-paste prompts, templates and 3D scenes for building "cinematic" websites with AI coding tools such as Claude Code and Cursor. It also has an MCP server on its top plan. It is a commercial design-resource product, not an Anthropic skill. A different, free set of Claude Code skills, **jamiemill/layers-skills** ("Layers of Product Design"), could also be what the user meant if they were thinking of a skill.

### Cited Findings
- getlayers.com did not come up in search; the product lives at getlayers.ai. — [navtools.ai listing](https://navtools.ai/tool/getlayers-ai)
- GetLayers AI calls itself "Cinematic AI sites, made easy". It is a library of templates, 3D scenes, sections, backgrounds and gradients. Each item comes with a prompt you copy into an AI tool, which by default builds a self-contained HTML file. It also offers browser-based AI design tools (text animations, custom cursors, shader backgrounds), a Figma plugin, a "Full Stack" Next.js starter with agent rules, skills and commands, and "GetLayers Studio" for 3D scenes and photo/video generation. The FAQ names Claude, ChatGPT, Cursor, Copilot, Lovable, Bolt and v0, and the homepage says "paste one prompt into Claude Code or Cursor". It also claims median PageSpeed scores of 98 (mobile) and 100 (desktop). — [getlayers.ai](https://www.getlayers.ai/)
- The free tier is "a curated set of free layers, full prompt included, no card", meant for trying the product, not for shipping as-is. — [getlayers.ai](https://www.getlayers.ai/)
- **Pricing (lifetime, one-time payments, as fetched 2026-11-17):** Unlimited costs **$139** (premium templates, scenes and sections; commercial licence; 10 prompt copies per type per day; no MCP, Figma or source). Unlimited Plus costs **$199** (adds premium backgrounds and gradients, live tuning and Figma designs; 20 copies per day; no MCP or source). Full Stack costs **$249** (struck-through $499; adds source code "with AI Orchestration", the **GetLayers MCP**, private Discord support, and 2,000 Studio credits that expire in 3 months). Studio credit top-ups start at $9 for 2K credits. — [getlayers.ai/pricing](https://www.getlayers.ai/pricing)
- The MCP lets a compatible assistant "search and retrieve library assets during development". — [navtools.ai](https://navtools.ai/tool/getlayers-ai)
- **Alternative match:** jamiemill/layers-skills is an MIT-licensed set of nine Claude Code skills implementing a seven-layer product-design framework. The skills cover the conceptual model, domain, user needs, observed behaviour, product strategy, interaction flow (breadboards), and surface (audits of visual and interaction decisions). `layers-intro` is the required entry point and `layers-orient` finds the lowest unresolved layer. It installs with `npx skills add jamiemill/layers-skills`. Directories report about 274–282 GitHub stars. — [skills.sh](https://skills.sh/jamiemill/layers-skills); [claudemarketplaces: layers-surface](https://claudemarketplaces.com/skills/jamiemill/layers-skills/layers-surface)

### Inferences
- GetLayers AI targets visually dramatic marketing and landing sites (shaders, 3D, cinematic motion). That clashes with a restrained, focus-first study tool and with reduced-motion and accessibility needs. At most it might supply a landing-page hero. Its default "self-contained HTML" output would need rework to fit a component-based app. Its terms of use and licence for derivatives weren't reviewed.
- If the user meant a Claude skill, jamiemill/layers-skills is the better fit: it is free and focused on product-design reasoning (conceptual model, flows, surface audit), which suits designing the bank, practice-session and dashboard flows.

### Gaps
- I did not confirm which of these the user meant. GetLayers' yearly or monthly options, refund policy and MCP setup details weren't visible. I did not open the layers-skills GitHub repo directly; details come from skill directories.

---

## E. Frontend/UI skills and plugins for Claude Code

### Takeaway
Anthropic publishes a **frontend-design** skill in `anthropics/skills`, also distributed as a Claude Code plugin, that pushes for distinctive, intentional visual design and away from generic AI aesthetics. It is model-invoked once installed. This session also lists a `dataviz` skill, useful for the progress dashboard, and `artifact-design`.

### Cited Findings
- The frontend-design SKILL.md asks for a short design plan, a check of the plan against the brief, the build, and a self-critique. Guidance: one type family or two clearly distinct ones, a clear type scale, lines under about 80 characters, a 4–6 color named base palette, avoiding cliché AI palettes and decorative gradient washes, sparing motion with reduced motion always respected, structural devices (borders, numbering) that encode real information, and no identical rounded cards with uniform shadows. Key lines: "Spend your boldness in one place." / "Visual structure is information." — [anthropics/skills frontend-design SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)
- Install commands reported by third parties differ: `/plugin marketplace add anthropics/claude-code` then `/plugin install frontend-design@claude-code-plugins`, or `/plugin install frontend-design@claude-plugins-official` then `/reload-plugins`. The plugin is model-invoked, not a slash command, and affects design rather than code correctness. — [DEV Community guide](https://dev.to/nishilbhave/how-to-use-claude-codes-frontend-design-plugin-511i); [claudemarket.ai (official marketplace)](https://claudemarket.ai/plugins/anthropics-claude-plugins-official/frontend-design); [ClaudeLog FAQ](https://claudelog.com/faqs/what-is-frontend-design-skill-in-claude-code/)

### Inferences
- For implementation, use frontend-design for the visual system, the session's `dataviz` skill for dashboard charts and difficulty palettes (it ships a palette validator per its description), and optionally jamiemill/layers-skills for flow and surface audits. Run `/plugin` to confirm which marketplace name is current before installing.

### Gaps
- I could not confirm from a first-party Anthropic page which marketplace name (`claude-code-plugins` vs `claude-plugins-official`) is current as of Nov 2026.
