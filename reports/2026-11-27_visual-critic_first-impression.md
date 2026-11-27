# Visual critic: first impression and brand

Date: 2026-11-27. Lens: first impression and brand only. The question for this lens: would a student getting ready for the AMC trust Lemma and want to use it within 5 seconds? Does it feel like its own product? Is the next step clear on every page? Is the copy tone right? Does landing → practice → results feel rewarding? Is navigation clear?

Site judged: the live deploy at https://lemma.math-prep.workers.dev (deployed today). Source was read only. Nothing in the repo was edited apart from this report and its screenshots.

Method: headless Chrome through Playwright (a separate temporary profile; the user's Chrome was not touched). I walked the site as three personas and screenshotted the first screen plus every viewport-height scroll point of each page:

| Persona | Viewport | Theme | Prefix in `shots/first-impression/` |
|---|---|---|---|
| First-time AMC 8 student on a phone | 375 × 812, touch, DPR 2 | light | `p8_` |
| AMC 10 student on a laptop with 20 minutes | 1280 × 800 | light | `p10_` |
| AIME qualifier on a laptop | 1280 × 800 | dark | `paime_` |

Pages covered: `/` (hero specimen: wrong answer, right answer, solution; daily problem; footer), `/exams`, `/exams/amc8/2025` (timed, submitted, results with pacing), `/exams/amc10/2025a` (untimed, submitted, results), `/exams/aime/2025i` (timed, dark, typed AIME answers, results with pacing), `/problems`, `/problems/amc10` (problem map before and after practice), `/p/amc10-2025a-10` (miss, then solve), the Ask Lemma chat (opened, one hint request sent), `/p/amc12-2005a-17` (reached through "Solve it" on the daily card), `/shuffle` (load, submit, next), `/mini` (practice mini through to results; no name entered, so unranked), `/diagnostic` (started, five questions, I don't know), `/progress` (empty and after practice), `/settings`, `/about/difficulty`, `/about/sources`, and a 404.

182 screenshots are in `reports/2026-11-27_visual-critic_shots/first-impression/`. File names follow `<persona>_<page>_s<scroll index>.png`, where s0 is the first screen and s1, s2 and so on are each further viewport of scroll. Interaction states are named `flow_*`, `exam8_*`, `exam10_*`, `aime_*`, `mini_*`, `diag_*`, `chat_*` and `shuffle_*`. The benchmark screenshots (amctrainer.com, brilliant.org, khanacademy.org and duolingo.com, first screen at 1280 and 375) stayed in the session scratchpad, as the brief asks.

---

## 1. Verdict: 7 / 10

Lemma already looks like its own product and not a template. The warm off-white paper, the serif display face, the ink-black pill CTAs, the set-square mark and the plain, honest copy ("No account; your answers stay on this device") read as calm and trustworthy. On a 1280 laptop the hero gets the important thing right: a real, answerable problem sits beside the headline, so a visitor can act within 5 seconds. That beats amctrainer.com (a "PLAY" button over emoji copy) and is on a par with Brilliant, which needs a sign-up first.

The score is held back by four things:

1. **Small signs of being unfinished, in the places people look first.** A stray "." starts a line in the hero problem. "chud" is the only name on the public leaderboard. The 2021 Fall exams appear as "AMC 10 / AMC 10". Problem counts disagree between pages.
2. **Practice dead-ends.** Getting a problem right leads to "Try this problem again from the start", not to a next problem.
3. **Results that inform but don't reward.** A perfect 5 / 5 on the AIME gets the same flat card as 0 / 6.
4. **Navigation that hides Progress and the Diagnostic.** On a 375 phone there's also no visible "Lemma" name at all.

Every one of these can be fixed with copy or CSS. None of them needs a feature removed.

---

## 2. Problems, worst first

Severity scale for this brief: **High** (costs trust or the next click), **Med** (friction or a weaker impression), **Low** (polish). IDs use `FI-nn`. All screenshot paths are relative to `reports/2026-11-27_visual-critic_shots/first-impression/`.

### FI-01 · High · A crude handle is the only name on the public leaderboard
- **Where:** `/mini`, all personas, first screen at 1280 (right column) and the second scroll point on the phone. Shots: `p10_mini_s0.png`, `p8_mini_s1.png`.
- **What's wrong:** "Today's leaderboard · AMC 10" has one row, `1 · chud · 4/5 · 4:52`. "Chud" is internet-insult slang. It's the first social proof a 13–18-year-old (or their parent or teacher) sees, and it says "unmoderated". A board with one entry also makes the site look empty.
- **Benchmark:** Duolingo leagues show only names that passed a filter, and they let you report a profile. Khan Academy shows no public free-text names to minors at all.
- **Change:**
  1. Run names through a blocklist and an allow-pattern before they are stored. In `/api/mini/start`, accept only `^[A-Za-z0-9_]{3,16}$`, reject anything that matches a profanity or slur list, and return the copy "Pick another name; that one isn't allowed."
  2. Add a small "Report" text button on each row (`aria-label="Report name chud"`). Reported names show as "Player" until someone reviews them.
  3. When the board has fewer than 3 entries, add the line "Early on the board today: finish under 15 minutes to rank." in `Mini.tsx`. That turns "1 on today's board" into an invitation.

  This adds moderation and keeps the feature.

### FI-02 · High · Solving a problem leads nowhere: there's no "Next problem"
- **Where:**
  - `/p/amc10-2025a-10` at 1280 after a correct answer (`p10_p10_problem_right.png`);
  - the home specimen on the phone after a correct answer (`p8_flow_home_specimen_right.png`, `p8_flow_home_specimen_solution.png`).
- **What's wrong:** After "✓ Correct. The answer is (C)." the visible actions are "Solution on AoPS ↗", "Show solution" and "Try this problem again from the start". The way forward ("Next › 2025 AMC 10A Problem 11") sits about 300 px lower in the meta block. On the home page, the specimen's only follow-ups are "Show our solution" and "Try this problem again". The moment the student feels best (they got it right) is exactly when the page stops pulling them forward. The AMC 10 student with 20 minutes loses a click and a scroll on every problem.
- **Benchmark:** Brilliant and Duolingo put a full-width primary "Continue" button directly under the correct-answer feedback. Khan Academy shows "Next question" in the same spot as "Check".
- **Change:** In the solved state, render a primary (ink-filled) button straight after the result line:
  - `/p/*`: **"Next problem →"**, linking to the next problem in the same exam (the same target as the existing Next card).
  - `/shuffle`: **"Next problem →"**, which does what Skip does.
  - Home specimen: **"Try a real AMC problem →"** to `/shuffle`, plus a text link "or find your level (25 problems)".

  Make "Show solution" secondary. Make "Try this problem again from the start" a tertiary text link labelled **"Reset"**. Files: `islands/AnswerBox.tsx` (solved-state actions) and `components/Specimen.astro`.

### FI-03 · High · Stray punctuation starts lines in the hero problem and in statements
- **Where:**
  - Home hero specimen at 1280, light and dark: "Square ABCD has side length 6 / **. Point E** …" (`p10_home_s0.png`, `p10_home_after4s.png`, `paime_home_s0.png`).
  - `/p/amc10-2025a-10` first view: "parallel to AB / **. A smaller** …" (`p10_p_amc10-2025a-10_s0.png`, `paime_p_amc10-2025a-10_s0.png`).
  - `/exams/amc10/2025a` Q3: "… length 2025 / **?**" (`p10_exams_amc10_2025a_s1.png`).
- **What's wrong:** The line breaks between a KaTeX span and the punctuation that follows it. It's the first sentence a desktop visitor reads, and it looks like a rendering bug, which is the opposite of the "carefully typeset" impression the serif sets up. It goes away once the box reflows after answering (`p10_p10_problem_right.png`), so most visitors only ever see the broken first view.
- **Benchmark:** apple.com and the HIG never let punctuation start a line. In print, the AMC booklets themselves keep math and punctuation together.
- **Change:** At build time, where statements are rendered (the KaTeX step in `tools/import`, or `components/ProblemStatement.astro`), wrap each `.katex` element together with any punctuation that directly follows it (`[.,;:?!)]+`) in `<span class="mjoin">…</span>`, and add `.mjoin{white-space:nowrap}` to `styles/base.css`. This happens at build time, so the CSP stays hash-based and no runtime JS is added.

### FI-04 · High (phone) · At 375 the first screen has no brand name and no product
- **Where:** `/` on the phone, first screen (`p8_home_s0.png`). The same header appears on every page (`p8_*_s0.png`).
- **What's wrong:**
  - Below 380 px the "Lemma" wordmark is hidden (`styles/chrome.css:165`), so the only brand sign is a 20 px triangle glyph. A first-time visitor on an iPhone SE or mini never sees the product's name above the footer.
  - The hero runs to y ≈ 650 CSS px (eyebrow, three-line H1, a 46-word lede, three CTAs, a stats row), so the specimen, which is the product, only shows its diagram's top edge at the fold.
  - The phone nav also drops Diagnostic, even though the landing's primary CTA is "Find your level".
- **Benchmark:** brilliant.org at 375 (scratchpad `bench/brilliant_375.png`) shows the wordmark, a product collage, a 36 px headline, a 1-line lede and a single CTA, all above the fold. duolingo.com at 375 shows one "Get started" button and one secondary button.
- **Change:**
  1. Keep the wordmark at all widths. Under 380 px set `.topnav a{font-size:15px;padding-inline:6px}` and the nav gap to 8 px (four links come to about 250 px; the wordmark plus mark is about 90 px). If that still doesn't fit at 320, hide "Shuffle" under 340 px instead of the name.
  2. On phones (`max-width:479px`), shorten the lede to its first clause. Hide the second sentence with a `.lede-more{display:none}` span. Move the stats row below the specimen.
  3. The target is that the specimen's first answer choice is visible at y ≤ 812 on a 375 × 812 screen.

### FI-05 · Med-High · Progress has no nav entry, and the tab that lights up is wrong
- **Where:** `/progress` at 1280 (`p10_progress_after_s0.png`) and the footer on every page (`p10_home_s1.png`, `p8_home_s4.png`).
- **What's wrong:**
  - The page that shows a student's own progress is linked only from "Your problem map ›" on the landing's daily card.
  - On `/progress` the header highlights **Diagnostic**.
  - "About" in the header opens "How difficulty works", which is not an about page.
  - The footer has three links (How difficulty works, Where the problems come from, Settings) and none of the practice modes.
  - A returning student can't find "my stuff", and a parent can't find "who makes this".
- **Benchmark:** Khan Academy and Brilliant both give "you" a fixed spot (top-right avatar or "My stuff"). apple.com's footer is a full site map in columns.
- **Change:** In `layouts/Base.astro`:
  - Add `{ href: '/progress', label: 'Progress', id: 'progress', wide: true }` after Problems, and give `/progress` its own `section="progress"`.
  - Rename the "About" nav label to **"How it works"** (or point it at a new `/about` page; see FI-21).
  - Turn the footer into three columns: **Practice** (Shuffle, Minis, Exams, Problems, Diagnostic), **You** (Progress, Saved problems, Settings), **About** (How difficulty works, Where the problems come from, About Lemma).

### FI-06 · Med · Results inform but don't reward
- **Where:**
  - AIME results in dark mode, 5 of 5 answered correctly (`paime_aime_results_s0.png`);
  - AMC 10 untimed results (`p10_exam10_results_s0.png`);
  - AMC 8 phone results (`p8_exam8_results_s0.png`, `_s1.png`);
  - mini results at 0/5 (`p10_mini_results_s0.png`).
- **What's wrong:**
  - Every result card has the same flat tone. "5 out of 15 · Answered 5, correct 5" gets no acknowledgement that every answer was right, and its primary button is "Review skipped problems (10)".
  - Scores have no reference point. A 2025 AMC 10A score means little without the AIME cutoff, and an AIME score means little without the USAJMO/USAMO index.
  - The mini results card ends with five orange ✗ rows and then the start form for today's mini again. There's no "play again" button inside the result.
- **Benchmark:** Brilliant and Duolingo end every session with a one-line acknowledgement ("Perfect lesson!", "5 in a row") and one clear "Continue". The College Board's Bluebook practice reports put the score next to a scale with benchmarks.
- **Change:** UI and copy in `islands/ResultsView.tsx` and `islands/Mini.tsx`:
  1. Add a one-line headline above the score, chosen by rule: all answered correct → "Every answer right."; score ≥ last year's cutoff → "Above the 2025 AIME cutoff."; otherwise → "Here's what to rework." No emoji and no exclamation marks, to keep the calm tone.
  2. Add a reference line under the score. For AMC 10/12: "2025 AMC 10A AIME cutoff: 99" (needs the cutoff value in the exam data). For AIME: "Index = 10 × AMC + AIME". Hide the line when no cutoff is known.
  3. Order the CTAs by outcome. With 0 mistakes, the primary is "Take another exam →" (to the contest's exam list) and "Review skipped" becomes secondary.
  4. Mini result card: add a primary "Another practice mini" and a secondary "Rework these 5" inside the card. Collapse the start form underneath into "Today's ranked mini ›".

### FI-07 · Med · The wrong-answer message is cut off on the phone
- **Where:** Home specimen on the phone after a miss (`p8_flow_home_specimen_wrong.png`).
- **What's wrong:** The action bar reads "✕ Not (A). O…". "One try left" is cut off by an ellipsis, so the most important instruction (you get one more try) is the part that's lost.
- **Benchmark:** Duolingo's phone feedback sheet wraps the message across the full width above the button.
- **Change:** Let the result line wrap. In the action bar CSS (`styles/practice.css` or `m2.css`), set `.answer-bar .result{white-space:normal;overflow:visible;text-overflow:clip;flex:1 1 100%}` so the message takes its own row above Submit on phones. Shorten the copy to **"Not (A). 1 try left."** (`AnswerBox.tsx:539`).

### FI-08 · Med · The problem-of-the-day card is a title, jargon and a zero
- **Where:** Home, phone scroll 1–2 (`p8_home_daily_card.png`) and 1280 bottom of s0. Clicking through gives `p8_flow_daily_s0.png`.
- **What's wrong:**
  - The card shows only "2005 AMC 12A #17" and "Difficulty D 3.2 · Same problem for everyone today".
  - A new visitor sees a big serif **0** next to "days in a row", which counts what they haven't done.
  - "D 3.2" means nothing before reading the difficulty page.
  - For the AMC 8 persona the daily problem is an AMC 12 #17.
  - "Solve it" opens a plain problem page with no "problem of the day" label, so it isn't clear the streak counted.
- **Benchmark:** Duolingo's streak shows only once it's above zero ("Start a streak" before that). Brilliant's daily challenge card shows the problem's first line.
- **Change** in `islands/DailyProblem.tsx`:
  - Show the statement's first ~90 characters as a teaser line.
  - At streak 0, replace the counter with **"Start a streak today"**.
  - Replace "Difficulty D 3.2" with **"About AMC 12 #17 difficulty"**, reusing the position-equivalent copy that already exists.
  - Link "Solve it" to `/p/<id>?from=daily`. On that page show a small "Problem of the day" chip under the breadcrumb, and after solving show "Streak: 1 day". This is a query flag only, so no answer reaches the static output.

### FI-09 · Med · The hero copy lists a catalogue instead of making a promise
- **Where:** Home s0 at all three personas (`p10_home_s0.png`, `p8_home_s0.png`).
- **What's wrong:**
  - The eyebrow lists seven contests, and the 46-word lede lists them again ("AMC 8, 10 and 12, AIME and AHSME, the USAMO and IMO, and college tournaments…").
  - The H1 "Past contest problems, graded and timed" describes the inventory. It doesn't say what the student gets.
  - Three CTAs compete ("Find your level", "Start a past exam", "Shuffle problems ›").
  - The calm tone is right. The message isn't sharp enough.
- **Benchmark:** brilliant.org has a 7-word H1 ("Your personal tutor for math and coding"), a 1-sentence lede and one primary CTA. duolingo.com has one "Get started". apple.com/education uses headlines of 3–6 words over a one-line lede.
- **Change** (copy in `pages/index.astro:69` and nearby):
  - Eyebrow: **"AMC 8 · AMC 10 · AMC 12 · AIME"**. Mention the olympiads and tournaments in the stats row ("19 contests").
  - H1: **"Practise for the AMC the way it's scored."** An alternative is "Every past AMC, timed and graded." Keep it without a final period, matching current style.
  - Lede (≤ 25 words): **"Real problems from 1950 to 2026, scored like the real test, with a list of what to rework. Free, no account."**
  - CTAs: primary **"Find your level"** with a sub-label "25 problems · about 40 min", secondary **"Take a past exam"**. Move "Shuffle problems" into the specimen's solved state (FI-02).

### FI-10 · Med · The hero problem is labelled like a placeholder
- **Where:** Home specimen overline "Original problem 1" (`p10_home_s0.png`, `p8_home_s0.png`); `components/Specimen.astro:39`.
- **What's wrong:** "Original problem 1" reads like template or fixture text. It also signals that the first problem is not from a real contest, on a site whose value is real contest problems.
- **Change:** Set the overline to **"Try one · a warm-up written for Lemma"**. Under the card, replace "Open the full problem page ›" with **"Real AMC problems: shuffle one ›"**.

### FI-11 · Med · Submit has the same weight as the peek buttons
- **Where:** Home specimen (`p10_home_s0.png`, `p8_home_s1.png`), `/p/*` (`p10_p_amc10-2025a-10_s0.png`), `/shuffle` on the phone (`p8_shuffle_s0.png`).
- **What's wrong:** "Submit", "Show answer without trying" and "Show solution" are all 44 px outline pills with grey text. Submit's grey text looks disabled even when a choice is selected. On the phone the two peek buttons stack into two extra rows, so the "give up" options take more space than the "answer" option. Visually that rewards peeking, which goes against the brand promise "Rework before you peek".
- **Benchmark:** Khan Academy has one filled "Check" button, and hints sit in a quiet text link. Brilliant has a filled "Check" with "Why?" in text.
- **Change** in `islands/AnswerBox.tsx` and the button CSS:
  - Submit uses `btn-primary` (ink fill) once a choice or value exists, and stays outline with `aria-disabled="true"` before that.
  - Merge the two peeks into one tertiary row: **"Stuck? Show the answer · Show a solution"** as text buttons in 15 px muted ink.

### FI-12 · Med · The Ask Lemma button sits on top of content on phones
- **Where:** Phone home s1–s4 (covers the specimen diagram corner in `p8_flow_home_specimen_wrong.png` and the footer legal text in `p8_home_s4.png`), `/problems` and `/diagnostic` s0 (sits on the first list item and next to the Start button).
- **What's wrong:** A 44 px black disc floats over text and diagrams on every phone page. It's the heaviest object on the screen after the H1, so it reads as an ad-like bubble more than as part of the product.
- **Benchmark:** Brilliant and Khan put their tutor entry point in the lesson toolbar, not as a page-level floating button.
- **Change:**
  - Where a bottom action bar exists, keep the launcher docked in it, as `/p/*` and `/shuffle` already do.
  - Everywhere else on phones, add `padding-bottom: calc(72px + env(safe-area-inset-bottom))` to `.footer`.
  - On the landing, show the button only after the hero scrolls out of view (an IntersectionObserver in `MathChat.tsx`, about 0.2 KB).

### FI-13 · Med · The exam list shows "AMC 10 / AMC 10" for the 2021 Fall exams
- **Where:** `/exams` at 1280, s0 (AMC 10 row "2021 A B AMC 10 AMC 10") and the AMC 12 row (`p10_exams_s0.png`).
- **What's wrong:** Two buttons with the same label look like a data bug. The problem map already says "2021 Fall A / Fall B" (`p10_problems_amc10_s0.png`).
- **Change:** Use the label **"Fall A"** / **"Fall B"** in the exam-list year row (`pages/exams/index.astro`, label derivation).

### FI-14 · Low-Med · Self-undermining difficulty copy and counts that don't match
- **Where:** `/about/difficulty` s0 (`p10_about_difficulty_s0.png`), `/problems/amc10` (`p10_problems_amc10_s0.png`), `/progress` (`p10_progress_after_s0.png`), `/problems` (`p8_problems_s0.png`).
- **What's wrong:**
  - "Right now 4395 of 4395 problems are rough guesses, 0 have early ratings and 0 have solid ratings." It's honest, but it makes every "D ≈ 2.0" badge on the site feel made up.
  - The counts disagree: AMC 10 is "1,314 problems" on `/problems/amc10` and "1,325" on `/progress` and `/about/difficulty`.
  - `/problems` says "16,926 past contest problems" in the lede and "3,846 problems" in the count right below it.
- **Change:**
  - Difficulty copy: **"For now every difficulty is estimated from where the problem sits in its exam (shown with ≈). As students practise here, ratings move to real solve rates."**
  - Counts: show one figure everywhere, e.g. "1,314 of 1,325 AMC 10 problems are on the site".
  - `/problems` count line: **"3,846 AMC and AIME problems · 16,926 in all"**.

### FI-15 · Low · The Shuffle loading state looks broken
- **Where:** `/shuffle` at 1280, s0 (`p10_shuffle_s0.png`): "Filters · **0 problems**", then "Loading the problems…" in an otherwise empty page.
- **What's wrong:** In isolation the problem shows up in 0.9–1.2 s cold and 0.2 s warm (measured). In the walk, though, it stayed empty for about 10 s once, right after several other pages (probably while the service worker was precaching). "0 problems" reads as "nothing here".
- **Change:** Show a skeleton problem card (a grey title bar and three text lines) instead of the sentence. Show "Filters · …" rather than "0 problems" until the pool loads (`islands/Shuffler.tsx`).

### FI-16 · Low · The first shuffle for a newcomer can be an AIME problem
- **Where:** `/shuffle` on the phone, first visit (`p8_shuffle_s0.png`): 1994 AIME #5 for the AMC 8 persona. The pool is "5953 problems · 6 filters".
- **What's wrong:** For a first-time AMC 8 student, a first problem from the AIME is discouraging.
- **Change:** On the first visit (no saved filter), show a one-line chip row above the card: **"Practising for: AMC 8 · AMC 10 · AMC 12 · AIME"**. Store the choice as the default filter. Reuse the chips from `/mini`.

### FI-17 · Low · Exam-landing jargon and repeated instructions
- **Where:** `/exams/amc10/2025a` s0 (`p10_exams_amc10_2025a_s0.png`), `/exams/aime/2025i` (`paime_exams_aime_2025i_s0.png`).
- **What's wrong:** "Fill in untimed" is internal jargon. The "Press Start timed exam or Fill in untimed to answer…" paragraph on the left repeats the side card's text.
- **Change:**
  - Rename the button to **"Practise untimed"** (`AnswerSheet.tsx:818`).
  - Replace the left paragraph with **"Preview the questions below. Start when you're ready; your answer list stays beside each question."** (`pages/exams/[contest]/[exam].astro:370`).

### FI-18 · Low · A copy glitch in the AIME keyboard hint
- **Where:** AIME exam, dark (`paime_aime_running_typed.png`): "Keys: ← → move · Enter in a field: next **· ·** F flag".
- **Change:** In `islands/SplitView.tsx:333`, the non-mc5 branch adds its own trailing " · " and the flag fragment adds another. Change the branch string to `' · Enter in a field: next '`.

### FI-19 · Low · On the phone, filters bury the problem list
- **Where:** `/problems` on the phone, s0 (`p8_problems_s0.png`).
- **What's wrong:** Search, Saved, 11 contest chips and 4 selects fill the first screen. The first problem starts at about y = 760.
- **Change:** Under 480 px, collapse the chips and selects into a disclosure **"Filters · AMC 8, 10, 12, AIME"** (closed by default) next to the search field, so the list starts above the fold.

### FI-20 · Low · Settings opens with an alarm
- **Where:** `/settings` s0 (`p10_settings_s0.png`): a yellow "**! Not protected yet:** the browser may clear this data…" banner for a visitor who has saved nothing.
- **Change:** With 0 saved answers, use neutral copy without the warning style: **"Your progress is saved in this browser. After your first answer we'll ask the browser to keep it."** Keep the warning style for when data exists and the browser has refused to keep it (`islands/StorageStatus.tsx`).

### FI-21 · Low · There's no "who makes this" page
- **Where:** Site-wide. "About" points to the difficulty explainer.
- **What's wrong:** A free, no-account site with an AI tutor and a public leaderboard will be checked by parents and coaches. A short page answering who runs it, why it's free and what's stored builds trust. Brilliant, Khan and Duolingo all link an About page from the footer.
- **Change:** Add `/about` with 4 short sections (Who makes Lemma · Why it's free · What we store, which is nothing server-side except mini names · Contact) and link it in the footer's About column. Copy only, and it can stay anonymous ("a student-built project") if the owner prefers.

### FI-22 · Low · The diagnostic assumes an AMC 10/12 student
- **Where:** `/diagnostic` on the phone, s0 (`p8_diagnostic_s0.png`). Timing defaults to "Timed, 75 minutes (like the AMC 10 and 12)" and the test ends with 4 AIME problems.
- **Change:** Add a line above Timing: **"Preparing for the AMC 8 or new to contests? Choose Untimed; the hard problems at the end are meant to be skipped."**

---

## 3. Proposed system for this lens

### 3.1 First-screen contract (every page template)
| Device | Must be visible without scrolling |
|---|---|
| Phone 375 × 812 | The "Lemma" wordmark, the page H1, one primary action, and the first piece of real content (a choice, an exam card or a list row) at y ≤ 812 |
| Laptop 1280 × 800 | The above, plus the primary action's result area (for problems: the choices and Submit) |

### 3.2 CTA hierarchy (one rule everywhere)
- **One** ink-filled primary per view: the thing that moves the student forward (Submit → Next problem → Take another exam).
- At most **one** secondary (tonal pill).
- Everything that reveals answers (peek, solution, reveal all) is **tertiary text**, never a pill. This makes "rework before you peek" visible in the UI.
- After every success state the primary becomes "Next …". A success state never ends on "again" or "reset".

### 3.3 Copy voice
- Calm, specific and second person. Sentence case, no exclamation marks, no emoji. (Keep: this is already the house style.)
- Lead with what the student gets, then the facts ("Scored like the real test" before "6 per correct, 1.5 per blank").
- Never show a zero as an achievement ("0 days in a row" becomes "Start a streak today").
- No internal terms in buttons ("Fill in untimed" becomes "Practise untimed", "D 3.2" becomes "About AMC 12 #17").
- Honest about limits, but framed as a direction rather than a confession (FI-14).
- Keep each label to at most 4 words and each lede to at most 25 words on landing pages.

### 3.4 Reward moments (UI only)
| Moment | Today | Target |
|---|---|---|
| Correct on a problem | "✓ Correct. The answer is (C)." and a reset link | Same line, plus primary "Next problem →" and a quiet "Streak 3" if the student is in Shuffle |
| Exam graded | Score, counts, rework buttons | A one-line headline by outcome, a cutoff/index reference line, and CTAs ordered by outcome |
| Mini finished | Score, ✗ list, start form again | A "Another practice mini" primary inside the result card, rank shown if ranked ("#4 of 12 today") |
| Daily solved | Nothing distinct | "Problem of the day ✓ · Streak 1 day" chip on the problem page and the landing card |

### 3.5 Navigation map
- Header (≥ 480 px): Shuffle · Minis · Exams · Problems · Diagnostic · Progress, plus the Ask Lemma pill.
- Header (< 480 px): wordmark + Shuffle · Minis · Exams · Problems. Progress and Diagnostic are reached from the footer and the landing.
- Footer: Practice / You / About columns (FI-05).
- Active state: every top-level page lights exactly its own item, and Progress gets its own.

---

## 4. Keep (must survive a redesign)
- **A live, answerable problem in the hero.** It's Lemma's clearest advantage over amctrainer.com and Brilliant's sign-up gate. A student can act in under 5 seconds on a laptop.
- **The brand materials:** the warm paper background (#f6f5f2 / #15161a), the serif display face for headings and statements, the ink pills, and the set-square mark with the "Lemma" wordmark. Together they feel like a typeset contest booklet, not a template.
- **The no-account promise**, said plainly and repeated in the footer. It's the strongest trust line on the site.
- **Contest-true scoring copy** ("Official scoring: 6 per correct answer, 1.5 per blank") and the results grid with ✓ / ✗ / – tiles.
- **The exam's split view** with the answer list always visible, and the plain "Submit your sheet? 4 answered, 21 blanks. Your first submission is your official score." dialog (`p8_exam8_submit_confirm.png`).
- **Dark mode:** it's calm and complete, and diagrams stay on light plates (`paime_exams_aime_2025i_s0.png`).
- **The Ask Lemma panel's tone and disclaimer** ("can be wrong; check the math. Lemma keeps no copy of this chat") and its three starter prompts.
- **The 404 page,** which offers useful next steps (start page, problem bank, every contest) instead of a dead end.
- **The leaderboard name hint** ("Don't use your real name. Leave it empty to play unranked.").

---

## 5. Top 8, ranked
1. **FI-01 (High):** a crude handle ("chud") is the only name on the public mini leaderboard. Add name filtering, a Report button and "early on the board" copy.
2. **FI-02 (High):** a correct answer dead-ends. Add a primary "Next problem →" (and "Try a real AMC problem →" on the home specimen), and make "Try again from the start" a tertiary "Reset".
3. **FI-03 (High):** a stray "." starts a line in the hero problem and in statements (". Point E", ". A smaller", "2025 / ?"). Bind KaTeX and its following punctuation with a nowrap span at build time.
4. **FI-04 (High, phone):** at 375 the wordmark is hidden and the specimen sits below the fold. Keep the name visible, cut the phone lede to one clause and move the stats row below the specimen.
5. **FI-05 (Med-High):** Progress has no nav or footer link, `/progress` lights "Diagnostic", and "About" is really the difficulty page. Add Progress and a 3-column footer.
6. **FI-06 (Med):** results don't reward. Add an outcome headline ("Every answer right."), a cutoff/index reference, outcome-ordered CTAs and "Another practice mini" inside the mini result.
7. **FI-07 (Med):** the phone miss message is cut to "Not (A). O…". Let it wrap and shorten it to "Not (A). 1 try left."
8. **FI-11 (Med):** Submit has the same weight as the two peek buttons (and looks disabled). Make Submit ink-filled once a choice exists and merge the peeks into one tertiary "Stuck?" row.
