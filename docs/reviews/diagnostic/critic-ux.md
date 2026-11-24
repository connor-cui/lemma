# Diagnostic: UX and learning-design critique

Reviewer lens: UX and learning design. Read-only review. I read the code and the screenshots in
`docs/reviews/diagnostic/shots/` and did not run a browser. Sources: `docs/m2/diagnostic.md`,
`islands/Diagnostic.tsx`, `islands/diagnostic/{start.ts,Runner.tsx,Results.tsx}`, `islands/Progress.tsx`,
`pages/{diagnostic,progress}.astro`, `styles/diagnostic.css` (plus the shared rules it leans on in
`density.css`, `components.css`, `chat.css`, `AnswerBox.tsx`), the four research notes and
`reports/Diagnostic tests and page density.md`.

The user's goals, used as the yardstick:

1. a score, with how it was reached
2. review and work through mistakes
3. what to improve and the weakest subjects
4. comprehensive, but not too many questions
5. retests on demand that lean on past mistakes
6. only the good MathDash and Pengu ideas

## Verdict

The test itself is in good shape. The blueprint is sound, the running exam is clean on desktop and phone,
the copy is mostly plain, and no "posterior", "EAP" or "logit" appears in the main text. The weak part is the
results page. It reads like a technical report, not a coaching page:

- It opens on a raw points total.
- It shows four subject cards that say "Not enough evidence yet" on almost every baseline (this follows
  from the design, not bad luck).
- Its mistake review is a list of 12–18 closed rows that never record your progress through them.
- It ends with a 25-row table.

Pengu's best idea is the "Needs review (n) → Retry Mistakes" flow, and the results page doesn't have it in
usable form yet. MathDash's best idea is to tie the number to a milestone, and that is present but buried
under the points.

---

## Must-fix

### M1. The solution squeezes into the answer column once it opens

*What:* In "Your misses and skips", `.diag-miss-grid` is `7fr / 5fr` from 1024 px
(`styles/diagnostic.css` ~L467). When the solution opens, it renders inside AnswerBox in the right column.
`results-retry-1440.png` shows it at 1440 px: the solution sits in a ~450 px column while the left column is
blank under a five-line statement. The problem page already solved this with
`.inline-q:has(.solution-body)` in `density.css` L445–457.

*Fix* (`styles/diagnostic.css`, after the 1024 px rule):

```css
@media (min-width: 1024px) {
  .diag-miss-grid:has(.solution-body) {
    grid-template-columns: minmax(0, calc(var(--measure) + 2 * var(--sp-1)));
  }
}
```

The answer and the solution then stack under the statement at reading width, the same behaviour as
`/p/<id>`. Below 1024 px the grid is already one column. If you saw two columns at "800×600", the CSS
viewport was probably wider than 800 px (window size versus zoom). The fix covers both cases.

### M2. Mistake review doesn't track progress and has no "next miss" flow

*What:* Each `MissItem` (`Results.tsx` L109–192) is an independent `<details>`.

- After a correct retry, the row header still says "You answered (A)" and "Hide". Nothing records that you
  fixed it.
- `AnswerBox` already has an `onResolved` prop, but `MissItem` doesn't pass it.
- Several rows can be open at once.
- There is no way to go to the next miss.
- With 12–18 misses this is a wall of identical rows. Pengu's version (Needs review (n) → Retry Mistakes,
  one at a time, ✓/✗ in place) is the main idea worth borrowing, and the review section doesn't deliver it
  yet.

*Fix* (`islands/diagnostic/Results.tsx`, plus one setting key in `lib/diag-store.ts`):

1. **Row state.** Pass `onResolved={({correct, revealed}) => …}` to AnswerBox. Store each item's outcome as
   `fixed` (right on retry), `shown` (answer or solution revealed, or missed twice) or `null`.
   - Persist it in a setting `diag:rev:<resultId>` (a map of item index to state) through `enqueue`, so it
     survives reloads and travels with backup and transfer.
   - Replace `yours` in the summary with a status: "✓ Fixed on retry · you first answered (A)",
     "Answer shown · you answered (A)", or the current text when not yet reviewed.
   - Change the "Try again" / "Hide" cue to "Review again" for finished rows.
2. **One at a time.** Lift `openIdx` into `Results` and render `<details open={openIdx === i}>`, so opening
   one row closes the others.
   - When a row resolves, show a primary **Next miss: Q6 →** button at the end of its body. It opens the
     next unreviewed row and scrolls its summary to the top. `scroll-margin-top` is already in place.
3. **Entry point and count.** Under the section heading:
   - Add a primary **Review mistakes one by one (12)** button that opens the first unreviewed row.
   - Show a live count, for example "4 of 12 reviewed · 3 fixed".
4. **In-reach first.** Split the list into two groups with sub-headings:
   - **Within reach (n)**: misses with D ≤ the rating's upper likely bound.
   - **Stretch problems (n)**: the rest.

   Misses below your level are the cheapest points and the most likely slips or concept gaps. AIME misses
   at D 4.8 for a 2.0 student are expected, and they shouldn't sit in the same queue at equal weight. The
   data is already in `it.d` and `sc.rating.hi`.

### M3. "Guessing won't raise your rating" isn't true

*What:* `Diagnostic.tsx` L256. The model has a 0.2 floor for five-choice items. A wrong answer and
"I don't know" score the same, so a guess can only help: a lucky guess raises θ a little, and a wrong guess
costs nothing extra. Guessing therefore beats "I don't know" for the rating. The page's selling point is
honesty (ranges, "not enough evidence"), so a false rule on the start page undercuts it. It also undercuts
the reason for the button.

*Fix:* Rewrite the bullet so it states the real trade-off:

> Not sure? Choose **I don't know**. It scores the same as a wrong answer, and it tells your results which
> topics are new to you rather than slips. A lucky guess counts for less than a real solve.

Make the matching edit in `docs/m2/diagnostic.md` if it repeats the claim. Don't change the scoring of
"I don't know" to make the old sentence true. That would be partial credit inside a Rasch-style model, which
is a measurement change, not a copy fix.

### M4. The subject panel says almost nothing, and "What to work on" is weak as a result

*What:*

- On a baseline, "On par" needs subject SD ≤ 0.45. The doc says a 5–7 item subject stays near 0.56, and
  "Likely weakness" needs the whole likely range below the overall rating. So nearly every baseline shows
  four dashed "Not enough evidence yet" chips (see both results screenshots).
- Four bordered cards repeating the same phrase are the most visually prominent "groups" on the page (the
  Reinecke complexity driver) while they carry the least information.
- "What to work on" then says "No subject stands out… start with combinatorics/geometry" with one button.
  That is honest, but it isn't a plan.

*Fix* (`Results.tsx` "By subject" and "What to work on" sections, `diagnostic.css` `.diag-subj*`):

1. **Merge the two sections** into one **What to work on** section directly under the headline.
2. **Lead with a concrete first step built from the data**, in this order:
   - (a) "Retry your 5 misses within reach" (links to M2's one-by-one review).
   - (b) "Practise geometry near your level", the primary button as now. When the evidence is soft, add the
     raw fact behind it: "2 of 7 right, the lowest of the four".
   - (c) Topic chips (see S3).
3. **Show the four subjects as one compact row or table**: subject · right/n · points · a small range mark
   against a dashed line at the overall rating. Show a chip **only** when the label is `weakness` or
   `strength`. For `unclear`, show no chip. Instead, add one line under the group: "With 5–7 problems each, a
   subject only stands out when it's far from your overall rating. None did this time, so start with the
   lowest." That says it once instead of four times.
4. **Add a by-difficulty line**, which carries more information than subjects on 25 items and is the item
   mapping the report recommends: "Easy 5/6 · Medium 4/10 · Hard 3/5 · AIME 0/4". The pattern ("solid on
   easy, falls off at medium") is the most actionable thing the test can say. Compute it from `r.items[i].band`.
   It belongs in the headline card too (see S1).

---

## Should-fix

### S1. Results order and density: lead with level, explain with points, collapse the ledger

*What:*

- The `<h2>` is "28 of 58 points" at score size, and the rating is secondary on the right. For a weaker
  student ("16 of 58") the first thing they see reads as 28 % and failure. Yet the rating and the milestone
  are what the report calls the primary result, and what MathDash gets right.
- The page is about 3,500 px at 1440 and about 4,400 px at 390: headline → four cards → work → 12–18 rows →
  three paragraphs → a 25-row table → model line → retake card.

*Fix* (`Results.tsx` order and markup):

1. **Headline card.**
   - The `<h2>` becomes the level: "You're solving at about **AMC 10 #13** level". Then rating **2.0**,
     likely 1.6–2.5, with the range bar.
   - Then one supporting line: "28 of 58 points · 13 right, 9 wrong, 3 skipped". Then the by-difficulty line
     from M4.
   - Then "Next milestone: AMC 10 #15", and a small "How this was scored ↓" link to `#diag-how-h`.
   - Gloss the milestone in plain words once: "problems around AMC 10 #13 are about 50/50 for you".
2. **What to work on** (merged, M4).
3. **Mistakes review** (M2).
4. **How this was scored.**
   - Keep the three short paragraphs. They are good and they are the user's "explain how it was reached".
   - Replace the always-open 25-row table with a one-line **item strip**: 25 marks along the D axis, filled
     for right, ✕ for wrong, hollow for skipped. It shows "everything up to D 2, then patchy" at a glance.
   - Put the full table inside `<details><summary>All 25 problems, easiest first</summary>`.
   - Move the model line ("posterior mean under a broad prior…") into a second `<details>` titled
     "The formula". It's the only jargon on the page.
5. **Retake card.**
   - Add a concrete date: "A retest is most useful after about **Dec 14**". Use submitted_at plus
     `FAMILIARITY_DAYS`, following Khan's spaced cadence.
   - Rename "Retest options" to "Start a retest" (the button's real job).

Expected effect: the first screen holds level, range, points, by-difficulty and the first action, which is
the "rating, range and the top two actions in the first screen" rule in the density report. The page should
lose about 900–1,200 px.

### S2. Give the range bar anchors and a legend

*What:* `RangeBar` draws 0–7 with bare numbers, while the text says "0–10 scale". The two shades (90 % and
likely) aren't explained anywhere near the bar, and "likely 1.6–2.5" is never defined in the headline.

*Fix* (`Results.tsx` `RangeBar`):

- Label two or three contest anchors under the ticks from the equivalents tables, for example "AMC 10 #1",
  "AMC 10 #15" and "AMC 12 #25" or "AIME", placed at their D values. This ties the number to milestones the
  way MathDash's ladder does.
- Add a one-line caption: "Dark: likely range (about 2 in 3). Light: almost certainly."
- Keep the 0–7 axis, since it fits the AMC range, but say "on Lemma's difficulty scale" rather than "0–10".

### S3. Topic chips: drop single misses

*What:* Chips like "Solid geometry · 1 missed" and "Triangles · 1 missed". The report's own rule is that a
single miss is mostly noise, and five chips add a busy group.

*Fix* (`Results.tsx` `missTopics`): keep topics with `n ≥ 2`, at most three. If none qualify, omit the row.

### S4. In the retry, show what you answered on the test

*What:* The fresh retry hides the original answer entirely. After resolution, only the summary line (once M2
is in) says what you picked. The research's most-praised review element is "your answer / correct answer"
side by side.

*Fix:* After `onResolved`, add a line under the result: "On the test you chose (A)". Optionally add a class on
that choice card (`li.is-yours` already exists in `components.css` L749). Before resolution, keep it hidden
so the retry stays a real retry.

### S5. "Choose ↓" in the retry card is confusing

*What:* This is AnswerBox's `answer-bar-status` button (`AnswerBox.tsx` L746–756). It's meant for phones,
where the choices scroll off above a sticky bar. In a miss row the choices sit directly above it, so it reads
as an unlabelled control.

*Fix:* Hide it inside the review: `.diag-miss [data-testid="choose-answer"] { display: none; }` in
`diagnostic.css`. Better still, add a prop to AnswerBox (`chooseLink={false}`) so it isn't rendered at all.

### S6. Ask Lemma covers the "Keys here:" line in an open miss

*What:* Below 1024 px, `chat.css` L64–66 lifts the FAB above any sticky `answer-bar`, which puts it on the
AnswerBox `kbd-hints` line ("Keys here: A–E choose…", `AnswerBox.tsx` L930) just above the bar. Keyboard
hints are no use on touch anyway.

*Fix* (`diagnostic.css`):

```css
@media (max-width: 1023px), (hover: none) {
  .diag-miss .kbd-hints { display: none; }
}
.diag-miss-body { padding-bottom: calc(var(--target) + var(--sp-5)); }
```

The second rule keeps the last line of an open row clear of the FAB at every width.

### S7. Submit test sometimes needs two clicks (reproduce, then fix)

*What:* You saw this at 800×600: the first click on the header's Submit only scrolled, and the second
opened the dialog. `Runner.tsx` L383–391 calls `showModal()` straight from `onClick`, and I found no
pointerdown, outside-click or focus handler in the diagnostic that would swallow it. I can't confirm the
cause from code. The usual mechanism is that the first mousedown causes a scroll or layout shift, so
mouseup lands outside the button and no click fires.

Candidates to check:

- A blur from the AIME text field or a focused `q-title` heading combined with `html { scroll-padding-top }`
  (`base.css` L15).
- The sheet header not being stuck yet, because the diagnostic's H1 stays in flow (see S8).

*Fix:*

1. Add an e2e case in `e2e/diagnostic.spec.ts`: viewport 800×600, type an AIME answer (focus stays in the
   field), scroll halfway, then click `diag-submit` **once** and expect `#diag-submit-h` to be visible.
2. Fix what it shows. If it's the H1 layout shift, S8 fixes it.

This is the end of a 75-minute test, so one click has to work.

### S8. The running test keeps the page H1; the header doesn't say retest

*What:* m2.css hides the exam head while a split exam runs, keyed on `[data-testid="split-exam"]`. The
diagnostic uses `data-testid="diag-exam"`, and `diagnostic.css` L647 hides only the lede. So "Diagnostic"
appears twice: a ~70 px H1, then "Diagnostic" again in the sheet header (`run-1440.png`,
`retest-run-1440.png`). On a 600 px-tall screen that pushes the choices below the fold. During a retest the
header still says "Diagnostic".

*Fix:*

- In `diagnostic.css`, give `.diag-page:has([data-testid="diag-exam"]) .diag-head` the same visually-hidden
  rules as m2.css L1183 (keep it for assistive tech).
- In `Runner.tsx` L375, use `run.kind === 'baseline' ? 'Diagnostic' : \`Retest ${run.index}\``.

### S9. Move focus to the results after grading (accessibility)

*What:* After Submit, the Runner unmounts and `Results` mounts. The headline `<h2>` has `tabIndex={-1}`, but
nothing focuses it (grep: no caller). Focus falls to `<body>`, and a screen-reader user hears nothing at the
most important moment. The Runner's live region unmounts with it.

*Fix:* In `Results.tsx`, add `useEffect(() => document.getElementById('diag-res-h')?.focus(), [r.id])`. Also
keep the outline suppression scoped to programmatic focus. `.diag-points { outline: none }` already does
this; when the h2 becomes the level sentence (S1), keep the class.

### S10. Progress page: add a next step and a target

*What:* With one test, `progress-1440.png` is a near-empty chart (one dot), a table squeezed into two columns
("2.4 5/7"), and a list. MathDash's weekly report gets the useful parts right: the current number, a named
target and one "NEXT" action. Progress has only the first.

*Fix* (`islands/Progress.tsx`):

1. Under "Latest 2.0", add "Next milestone: AMC 10 #15 (D x.x)" and draw it as a dashed horizontal line in
   `Chart` (`milestone()` already returns `nextD`; pass `equiv` in from `progress.astro`, as `diagnostic.astro`
   does).
2. Add a one-line **Next** with a button, using the same `weakest()` and shuffle link as the results page,
   plus "Retest after about Dec 14".
3. With one diagnostic, replace the chart with a short line ("Your trend appears after your first retest")
   and keep the band bar.
4. Table column headers: use "Baseline" / "Retest 1" (two tests on the same day currently get identical
   "Nov 23" headers).
5. Give ▾/▴ visually-hidden text ("likely weakness"). The `title` on the `td` isn't announced reliably.

### S11. Miss rows: make them scannable, not ID-like

*What:* The rows read "Q3 Geometry · Easy · D 1.4 … You answered (A) … Try again". The density spec says
"never ID-only rows", and every row has the same cue.

*Fix:* Add the first tagged topic name after the subject (for example "Geometry · Solid geometry · Easy"),
since `topicNames` is already computed. Replace "D 1.4" in the row with the band only; D stays in the body's
source line.

### S12. Start page details

*What:* The timing radios have no gap between the circle and the label, and "Untimed" sits off baseline
(`start-1440.png`, `start-390.png`). At 1440 the start card spans 1120 px with the right half empty.

*Fix:*

- Give `.diag-timing .check` `gap: var(--sp-2); align-items: center`.
- Cap `.diag-start` at about 44rem when there is no "last diagnostic" card. Alternatively, add a three-item
  "You'll get" list in the right column (level and range, subjects, every miss with its solution). The
  research says Pengu's home card sells its diagnostic with exactly that promise.

---

## Nice-to-have

- **N1. Review the right-but-flagged problems too.** Tutors advise reviewing guesses, not only misses
  (report, Barbri). The Runner keeps `flags`, but `DiagResult` doesn't store them. Copy `flags` into the
  result in `Runner.submit` and list "Right, but you flagged it (n)" under the misses, collapsed.
- **N2. One-tap self-tag after a solution** ("Slip / Didn't know the idea / Ran out of time"), stored with M2's
  review state. Later it can sharpen "What to work on" ("3 of your in-reach misses were slips"). It's cheap,
  and the report suggests it, but it's only worth doing once M2 exists.
- **N3. Ask Lemma about the open miss.** The tutor gets `problemId` only on `/p` pages. A small custom event
  from `MissItem` when a row opens would let "Ask Lemma" read that problem, which would help with working
  through mistakes. This is the existing on-site tutor, not MathDash-style live tutoring.
- **N4. Retest results: compare the targeted block with last time** ("You missed 10 problems like these last
  time; you got 6 of 10 this time"). The line exists; it just needs the anchor.

## Rejected ideas (and why)

- **A separate "mistakes-only" retest mode.** The retest already has the 10-item targeted block, the review
  list handles exact misses, and the topic chips handle practice. A third mode would add a second number to
  explain.
- **Percentiles or "chance to qualify for AIME".** There's no population data. MathDash's odds come from its
  own users, and the doc rightly refuses to copy them.
- **Gamification on the results page** (badges, streaks, celebratory animation). Pengu keeps these off its
  results screen, and a low score with confetti reads badly.
- **Subject ratings as headline numbers, or per-subject trend lines on Progress.** Six items can't support
  them (Sinharay). Keep subjects as raw counts plus the occasional verdict.
- **A full-screen, one-miss-per-page review modal.** The in-place list with M2's one-open-at-a-time and
  "Next miss" gets the same focus without losing the overview or the back button.
- **Removing "How this was scored".** It's the user's explicit goal. Collapse the ledger instead (S1).
- **Partial credit for "I don't know"** to make the start-page sentence true. It changes measurement; fix
  the copy instead (M3).
- **A 10-question adaptive placement as the main test.** It can't support subject advice (report). It might
  work later as a "quick check" front door, but not now.

## Wording check

- Main text is free of "posterior", "EAP" and "logit". The only jargon is the muted model line (→ `<details>`,
  S1). "Within the margin… counts as real beyond ±1.2" is clear enough.
- "D 1.5–2.8" in "What to work on" assumes the reader knows D. Write "difficulty 1.5–2.8".
- "Not enough evidence yet" ×4 is honest but repetitive (M4).
- "Retest options" → "Start a retest". The overline "Timed, 1 min" is fine.
- "You're solving at about AMC 10 #13 level" needs its plain meaning once: "about 50/50 on problems around
  there" (S1).

## Phone and dark mode

- Phone: the test (bottom bar, tile sheet) is good. On results, the four full-width subject cards break the
  density rule "subject verdicts as a 2×2 grid, never four full-width panels". After M4 compacts them, use
  `repeat(2, 1fr)` from 0 px, not 600 px. The page is about 4,400 px long; S1 and M2 are the cure.
- Dark (`results-1440-dark.png`): tokens hold, the chips and both range shades are legible, and the CTA
  inverts correctly. No action needed.

---

## Summary of must-fix items

1. **M1:** Stack the review layout when the solution opens (`.diag-miss-grid:has(.solution-body)` in
   `diagnostic.css`), so the solution reads at full width.
2. **M2:** Make mistake review a flow. Pass `onResolved` to AnswerBox, show a "Fixed on retry" or
   "Answer shown" state in the row (persisted in `diag:rev:<id>`), keep one row open at a time, add a
   "Next miss" button, a "Review one by one (n)" entry and a reviewed count, and put within-reach misses
   first.
3. **M3:** Replace the false "guessing won't raise your rating" with an honest reason to use "I don't know"
   (`Diagnostic.tsx` L256).
4. **M4:** Merge "By subject" into "What to work on". Show verdict chips only when there is a verdict, say
   "no subject stands out" once, add the by-difficulty breakdown, and lead with a concrete first step
   (retry in-reach misses, then practise the lowest subject).

Top should-fix items: lead the results page with level and rating, not points, and collapse the 25-row table
(S1); reproduce the two-click Submit with an e2e case at 800×600 (S7); move focus to the results heading
after grading (S9).
