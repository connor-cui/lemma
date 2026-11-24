# Diagnostic test and progress

A free 25-question diagnostic at `/diagnostic` for a baseline, retests whenever the student wants, and a
local `/progress` page. Research behind it: `reports/Diagnostic tests and page density.md` and
`research_notes/Diagnostic tests and page density/diagnostic_design.md`.

No accounts, nothing on a server: the pool is a static file without answers, the form is assembled in
the browser, grading is one `/api/grade` call (`reveal:false`), and results live in IndexedDB.

## Files

| Part | File |
|---|---|
| Pool, blueprint, form assembly (pure) | `apps/web/src/lib/diagnostic.ts` |
| Scoring model, verdicts, change rule, milestones (pure) | `apps/web/src/lib/diag-score.ts` |
| What the device stores, record checks | `apps/web/src/lib/diag-store.ts` |
| Problem text from `/p/<id>` (shared with the shuffler) | `apps/web/src/lib/page-lift.ts` |
| Pool file | `apps/web/src/pages/idx/[v]/diagnostic.json.ts` → `/idx/v<hash>/diagnostic.json` |
| Pages | `apps/web/src/pages/diagnostic.astro`, `apps/web/src/pages/progress.astro` |
| Front door island (small) | `apps/web/src/islands/Diagnostic.tsx` |
| Lazy parts | `islands/diagnostic/start.ts` (assembly on Start), `Runner.tsx` (the test), `Results.tsx` |
| Progress island | `apps/web/src/islands/Progress.tsx` |
| Styles | `apps/web/src/styles/diagnostic.css` (the test reuses the split exam's classes in `m2.css`) |
| Unit tests | `apps/web/test/diagnostic.test.ts`, subject filter in `apps/web/test/shuffle.test.ts` |
| E2E (fixtures) | `e2e/diagnostic.spec.ts`; fixture tags in `fixtures/content/topics.json` |

Also changed: main nav (Diagnostic), landing hero (primary action "Find your level: 25-question
diagnostic"), the Shuffler's topic filter (whole-subject options `t=alg|geo|nt|comb`), Ask Lemma's site
guide, the tutor hides during a diagnostic, the Settings note, the JS budget list, `subject?` on
`ExamProblem` and `ProblemC` in `lib/data.ts`.

## Pool

Built at build time from `exams.json` + Tier C problems: AMC 8, AMC 10, AMC 12 and AIME only (no AHSME,
AJHSME, proofs or tournaments), with text, five choices (MC) or a 0–999 answer, a primary `subject`, a
key (`key_grade` not null), and not a `dup_of` copy (shared AMC 10/12 problems count once). Rows are
`[id, subject index, D × 100, flags, topic mask]`; flags = AIME bit, has-solution bit, rating-state rank.
No answers or text. 3,846 rows, 117 KB raw, 17 KB gzipped, fetched only when a test starts.

All difficulties are currently `rough` (position priors), so the "most trustworthy state" preference
(`prefer()` in `diagnostic.ts`) has nothing to choose between yet; every problem has a written solution.

Pool per subject × band (band ranges below):

| Subject | Easy | Medium | Hard | AIME ceiling |
|---|---|---|---|---|
| Algebra | 405 | 456 | 257 | 78 |
| Geometry | 143 | 464 | 340 | 151 |
| Number theory | 72 | 181 | 97 | 41 |
| Combinatorics | 78 | 198 | 159 | 83 |

Number theory and combinatorics are thinnest at Easy (as the tagger report said), but every cell has
far more than a form needs. If a cell runs short (fixtures, or after many retests) the band widens in
0.25 D steps, then to the whole format, then to any subject, instead of failing.

## Blueprint

Bands on Lemma's D scale (scale v1: AMC 10 #25 ≈ 3.75, AMC 12 #25 ≈ 4.5, AIME #15 ≈ 6.5):

| Band | D | Format | Points |
|---|---|---|---|
| Easy | 0.75–1.5 | AMC MC (AMC 8 middle to AMC 10 #6) | 1 |
| Medium | 1.5–2.75 | AMC MC (AMC 10 #6–18) | 2 |
| Hard | 2.75–4.5 | AMC MC (AMC 10 #19+, AMC 12 #14+) | 3 |
| AIME ceiling | 4.15–5.75 | AIME short answer (AIME #9–13) | 4 |

The brief suggested a ceiling of D ≥ about 6; on this scale that is AIME #14–15 only, which almost no
one solves (no information, and discouraging), so the ceiling is AIME #9–13, above all but the last AMC
12 problems.

Baseline (25 items, 58 points):

| Subject | Easy | Medium | Hard | AIME | Total |
|---|---|---|---|---|---|
| Algebra | 2 | 2 | 2 | 1 | 7 |
| Geometry | 2 | 2 | 2 | 1 | 7 |
| Number theory | 1 | 2 | 1 | 1 | 5 |
| Combinatorics | 1 | 2 + 1 flex | 1 | 1 | 6 |

The flex Medium goes to combinatorics on the baseline (counting and probability are a common gap and
its Medium pool is deep); retests rotate it.

**Parity.** Every subject aims at the same profile: mean D 2.62 and population SD 1.23 (the average of
the four subjects' nominal profiles with band centres E 1.15, M 2.1, H 3.4, A 4.8). After random picks,
a small search swaps items within their bands until each subject is within ±0.1 of both targets, so any
two subjects differ by at most 0.2 in mean and in spread. The unit test checks ≤ 0.25 over 300 seeds on
a synthetic pool; on the real pool the worst pairwise gap over 200 seeds was 0.198.

**Order.** Multiple choice in rising D (ties random), runs of one subject broken by swapping in the next
item of another subject within 0.35 D, then the four AIME items in rising D.

**Exclusions.** Every problem this device has an attempt for (anywhere on the site) and every item of
an earlier diagnostic.

**Retest (25 unseen items).**

- Targeted block, 9 items: past misses and skips, each problem once (cap 40), ordered by surprise:
  highest P(right) at that test's rating first (an easy miss says more about a gap than a missed AIME
  #12). Round-robin over the subjects, lowest estimate first; within a subject the next miss in
  surprise order. For each, an unseen problem of the same subject, sharing a tagged topic when one is
  tagged, near `targetD = clamp(d, rating − 0.5, rating + 1)` (so a missed D 5.25 AIME for a 2.0 student
  becomes a same-topic problem near 3.0), within 0.3 D (widened to 0.6, then 1.0). An AIME miss whose
  target is below the AIME band (4.15), or past the cap of 1 AIME item, is matched with a
  multiple-choice problem. If the mistakes run out, the rest come from the two lowest subjects at the
  last rating + 0.3; with no mistakes at all, every subject in turn at that level.
- Core, 16 items: every subject one Easy, Medium, Hard and AIME problem, so every subject has one AIME
  item on every form.
- Parity: the same swap search as the baseline, over the whole form. The targeted block counts in each
  subject's profile but is never swapped; the target is the average subject profile, and every subject
  must come within ±0.125 of it (any two within 0.25). Simulated on the real pool (100 retests after
  simulated baselines): worst pairwise gap 0.27, mean 0.19, 4 of 100 forms above 0.25; every form had a
  core AIME item in all four subjects.
- Topped up with Medium items if anything ran short. Same order rule.
- Points and band labels come from the problem's own D (`bandOf`), not the slot it filled, so a widened
  slot can't score a D 2.3 problem as Hard.
- A subject with nothing left to swap (or no improving swap in 60 tries) is passed over and the search
  goes on with the others; subject profiles are computed from each pick's own subject (a thin pool can
  fill a slot from another subject).

## Scoring

One model for every form, so ratings are on one scale (the D scale every problem shows):

    P(right | θ) = c + (1 − c) · σ(k · (θ − d))

- θ and d in D units; `k = 1.45` logits per D; `c = 0` for AIME. For five-choice items `c` is set per
  test from the student's own answers (`guessFloor`):

      answered = wrong / 0.8        (a guesser's unknowns come out 80% wrong, 20% lucky)
      c        = 0.2 · min(1, answered / (answered + skipped))      (MC items only)

  so someone who answers everything keeps 0.2 and someone who always chooses "I don't know" gets 0. With
  a fixed 0.2, a wrong answer and a skip had the same likelihood, but every right answer was discounted
  as a possible lucky guess, so honest "I don't know" users were rated 0.1–0.5 D too low (psychometrics
  review M1). The same `c` is used for the overall rating and every subject. Simulated on 200 real
  baseline forms, 300 tests per level, same knowledge answered three ways (mean rating):

  | True θ | Always "I don't know" | Half and half | Always guess |
  |---|---|---|---|
  | 0.5 | 0.54 | 0.57 | 0.64 |
  | 1 | 1.02 | 1.03 | 1.03 |
  | 2 | 1.99 | 1.98 | 1.97 |
  | 3 | 2.96 | 2.94 | 2.94 |
  | 4 | 3.87 | 3.86 | 3.81 |

  The start page says what that supports: "It counts as a miss, but the rating allows for guessing, so
  on average it scores about the same as a guess" (Diagnostic.tsx).
- Mapping to logits: item logit = k · (d − 2.35), where 2.35 is D at logit 0 on scale v1 (the centre
  cancels in θ − d). Scale v1's own slope is 1/0.55 = 1.82 logits per D; item difficulties are rough
  guesses (prior SD ≈ 1.3 logits), which flattens the effective curve by about 0.8, hence 1.45. **The
  brief's k ≈ 0.7 was not used**: it assumed a 1–10 scale on which the AMC spans 6+ points. On D the whole
  AMC 8–12 range spans about 4, and k = 0.7 would give a student at AMC 10 #12 level only a 66% chance on
  AMC 10 #1 (k = 1.45 gives 85% with the guessing floor).
- Rating: EAP on a grid from −3 to 9.5 in 0.02 steps (the floor was −1.5, which cut off about 2% of an
  all-wrong posterior), prior N(2.0, 1.25²) (centred near AMC 10 #13, broad). Shown clamped to 0–10 with
  one decimal (the raw value, which can be negative, stays internal); likely range = mean ± 1 posterior
  SD; the explanation also gives the 90% range (5th–95th posterior percentiles, worded "9 times in 10").
  Typical SD on a baseline: 0.43 D.
- "I don't know" and blanks are scored as wrong (and counted as skipped).
- Points: Easy 1, Medium 2, Hard 3, AIME 4, shown as "X of Y points" (58 on the baseline).

**Subjects.** The same EAP on the subject's items only, with the prior centred on the overall rating,
SD 0.7 D (a computable stand-in for Haberman's augmented subscores), at the test's `c`. Verdicts
(`subjectLabel`):

- *Likely weakness*: the subject's likely range (±1 SD) lies entirely below the overall rating and the
  gap is ≥ 0.25 D. *Strength*: the mirror image.
- Otherwise no verdict and no chip. ("On par" and "Not enough evidence yet" were dropped: on single
  forms "on par" fired 0% of the time and "not enough evidence" 94%.)
- *Lowest this time* (`lowestThisTime`): when nothing is a likely weakness, the lowest subject is
  named only if it is at least 0.15 D below the next lowest and the test is neither all right nor all
  wrong (an all-"I don't know" test named Algebra only because it has more items). Otherwise "No subject
  stands out yet".
- Raw counts ("4 of 7 right · 9 of 16 pts") always show, with one line: a gap under about 1 D often
  doesn't show on 25 problems; and below a rating of 1.0, that the subjects can't be told apart yet.

Simulated on real baseline forms (300 forms, θ = 2.2): with no real gap, a subject is called a likely
weakness 3% of the time; a subject truly 1 D weaker is called weak about 19% of the time. A tighter
prior (the report's 0.5–0.7 logits ≈ 0.35–0.48 D) caught a 1 D gap only 5% of the time. Six items can't
do better; that is the report's point. "Lowest this time" with a true 1 D geometry gap (θ 1–4): named
on 65% of tests and right 59% of those; with no gap it still names some subject 62% of the time, which
is why it is worded as "this time", not as a weakness.

**Person fit.** `personFit` computes the standardized log-likelihood lz at the rating, plus
`easyMisses` (misses with P(right) ≥ 0.5) and `hardRights` (rights with σ(k(θ − d)) ≤ 0.25, the
no-guess part). The flag is `lz < −2 && easyMisses ≥ 2 && hardRights ≥ 1`. The review proposed 0.75
for "easy", but below a rating of about 1.3 no baseline problem reaches 75%, so the flag could never
fire on the low-rated, inconsistent patterns it is for (the "7 hardest right" pattern rates 1.0 and had
0 easy misses at 0.75); 0.5 gives 3–5. Simulated: 1.6% of 2,100 model-conforming students flagged
(θ 1–4, guessing, half, "I don't know"); 38% of "careless on easy" students. The flag doesn't change
the rating; the page says, under the rating, that easier problems were missed while harder ones were
solved, to check for slips, and that the rating may be higher. On `/progress` a flagged test's dot is
hollow.

**Change.** Between two diagnostics, `delta = θ₂ − θ₁`, `margin = 1.65·√(SD₁² + SD₂²)` (about 1.0 D
for two baselines; one-sided 95%, since the question is "did I improve?"; it was 2·SE). Beyond the
margin: "A clear gain" / "A clear drop"; otherwise "Within the margin", with the numbers. Simulated
(300 pairs, θ 1.5–3.5): a false "clear gain" 4% of the time with no change, 14% for a true +0.5 D, 41%
for a true +1 D (2·SE found 24–27%). A retest less than 21 days after the previous one shows the
familiarity note. Points deltas are never shown (forms have different totals).

**Targeted block.** Rated with everything else (dropping it cost precision: core-only SD 0.54–0.62 vs
0.43), and reported separately against what the rating predicts: "On problems like your past mistakes:
6 of 9 right (about 4 expected at your rating)", expected = Σ P(right | rating, d, c) over the block.

**Milestones.** The rating mapped onto the equivalents tables (`equivalents.json`): AMC 8 below AMC 10
#1 (and "below AMC 8 #1" under D 0.5; it said "the first AMC 10 problems"), then AMC 10, AMC 12, AIME,
"beyond AIME #15". "You're solving at about AMC 10 #14 level" means about half the problems there (a bit
more on multiple choice). `milestoneRange` maps both ends of the likely range the same way ("likely
between below AMC 8 #1 and AMC 10 #5"). Next milestone is the first rung above the rating on the ladder
AMC 8 #10, #20; AMC 10 #5, #10, #15, #20, #25; AMC 12 #25; AIME #5, #10, #15, skipping rungs on a lower
contest than the level (at θ = 1.0, "AMC 10 #1", it offered "AMC 8 #10"). No probability claims
(MathDash's odds come from its own data).

## Running the test

The split-screen mock exam's look and behaviour (sticky header with timer and Submit, one question at a
time with ← → and Flag, answer tiles on the right from 840 px, bottom bar and tile sheet on phones),
rebuilt in `Runner.tsx` because the exam's `SplitView` is single-format and has no "I don't know"; it
reuses the exam's CSS, the problem page's own choice cards and AIME field (fetched from `/p/<id>`, three
at a time), `formatClockHms`, zoom, and the saver. Timed 75 minutes by default, untimed on request. Keys:
← → move, A–E answer, F flag. The source of a problem is hidden until the results.

- Layout: while the test runs (and while it is graded) the page head (H1 and lede) is visually hidden,
  as on the split exam, and the page's top padding goes, so the frame (question pane, tiles, "I don't
  know", Next, Clear) fits 1280×800 and 1024×768 with the question pane as the one scroll area
  (`diagnostic.css`, mirroring m2.css's `main:has([data-testid="split-exam"])` rules). The sheet header
  says "Diagnostic" or "Retest n". E2E checks the fit and that one click on Submit opens the dialog at
  800×600 with focus in an AIME field and the page scrolled halfway.
- Saving and resuming: every change is saved to `diag:run`; a reload resumes the same question,
  answers, flags and clock (wall-clock deadline). `runDecision` on load: a run whose id already has a
  result is dropped (never resumed); a timed run past its deadline with nothing answered at all is
  discarded unscored, so its problems stay unseen and it never shows as a drop on Progress ("Your timed
  test ran out with nothing answered…"); with any answer (or "I don't know") it is graded as it stands.
  The same rule applies if the clock runs out while the page is open.
- Two tabs: a submit posts `{submitted: id}` on `BroadcastChannel('diag')`; every tab also checks for a
  stored result when it comes back into view. A tab whose test was submitted elsewhere stops saving and
  shows "This test was submitted in another tab" with a link to the results. The result is written with
  a compare-and-set (`saveResultOnce`: only if no `diag:res:<id>` exists), so the last tab can no longer
  overwrite a graded result.
- AIME field: the text stays as typed. Only `^\d{1,3}$` (after NFKC) is stored; anything else (12.5,
  −5, 1000) keeps the text, shows the field's own error ("Enter a whole number from 0 to 999.") and counts
  as blank (`aimeInput`).
- Ask Lemma hides while the test runs, while it is graded and on the "isn't graded yet" screen (the
  grading card keeps a `data-testid="diag-exam"` wrapper that MathChat's `examRunning` already looks for,
  so the shared MathChat chunk didn't grow).
- Short forms: fewer than 5 new problems and no test is built ("You've seen almost every problem the
  diagnostic uses…", not "check your connection"); a form shorter than 25 runs with a note over
  question 1.

Grading: one `/api/grade` call with every answered item (`reveal:false`, up to 30 items is one request,
well under the 30/min `API_RL` limit). A 429 or 5xx waits 10, 20, 40, 60 s (or the `Retry-After` header
when there is one, capped at 120 s) with a visible countdown, then shows "Try grading again" with the
answers kept. The results are also logged as exam-sheet attempts (so those problems count as seen
everywhere).

## Results page

1. Headline: the level as the `<h2>` ("You're solving at about **AMC 10 #13** level", or "below AMC 8
   #1"), focused after grading; the rating with its likely range and a range bar (SVG, 90% range light,
   likely range dark, contest anchors AMC 10 #1 / AMC 10 #25 / AIME #15, a legend); the person-fit note
   when flagged; then the supporting lines: points with right/wrong/skipped, by difficulty ("Easy 5/6 ·
   Medium 4/9 · Hard 3/6 · AIME 0/4"), the likely range as positions, the next milestone, a link to how it
   was scored, and a plain gloss (about half the problems there; points differ from test to test, so
   compare ratings). On a retest: the change with the margin, the targeted block against expectation,
   and the familiarity note.
2. What to work on (the old "By subject" merged in): numbered first steps: retry the misses within reach
   (D ≤ the top of the likely range) one by one; then the lowest subject ("Geometry came out lowest this
   time (2 of 7 right)") or every likely weakness, or "No subject stands out yet", with "Practise …"
   buttons → `/shuffle?c=amc8,amc10,amc12,aime&t=<subject>&d=<lo>-<hi>` (D from rating − 0.5 to + 0.75,
   rounded to halves; the text prints the same range the links use); topics missed at least twice (at
   most three). Then the four subjects as a compact 2×2 (four across from 1100 px) with a chip only for
   a weakness, a strength or "Lowest this time", counts, points, the estimate, last time's on a retest,
   and the one-line detection limit.
3. Misses and skips: "Review mistakes one by one (n)" and "x of n reviewed · y fixed"; "Within reach"
   rows first, then "Stretch problems". One row open at a time. Each row: Q, subject, first topic, band,
   and its state ("✓ Fixed on retry · you answered (A)", "Answer shown · you answered (A)", or what was
   answered). Opening it fetches the problem and shows it with the usual answer panel (AnswerBox: a fresh
   try, retry before reveal, then Show answer / Show solution; its "Choose ↓" jump and, on touch or below
   1024 px, the key hints are hidden; the row's bottom padding clears Ask Lemma). Once resolved, "On the
   test you answered (A)" and "Next miss: Q6 →". When the solution opens, the row stacks to one reading
   column (the problem page's `.inline-q:has(.solution-body)` rule). Review state is stored in settings
   `diag:rev:<id>`.
4. How this was scored: three short paragraphs (points and why they can't be compared across tests;
   the rating, including guessing and why a right answer far above the level counts less; subjects,
   with the disclosure that difficulties come from position), a one-line strip of all problems easiest
   to hardest (✓ / ✕ / –), the full table inside `<details>`, and the formula (with this test's `c`)
   inside another `<details>`.
5. Retake later: a suggested date (submitted + 21 days), the margin rule, "Start a retest", progress.

## Progress page

Latest rating with its likely range and the change since the first test; "You're at about AMC 10 #13
level. Next milestone: AMC 10 #15 (difficulty 2.7)", drawn on the chart as a dashed line; with one test,
its range bar and "Your trend appears after your first retest" instead of a chart; one "Next" step
(practise the lowest subject near the rating, retest after about <date>). Subject table columns are
"Baseline" / "Retest n" with the date under them; dates that repeat on a day are numbered ("Nov 24 (2)").
▾ / ▴ carry hidden text. The list shows ratings only (points aren't comparable across forms).

## Storage and transfer

Settings store: `diag:run` (the test in progress, `null` after it is graded or discarded),
`diag:res:<id>` (one per diagnostic: items with subject, D, band, points, block; responses; graded
correctness; the rating at submission) and `diag:rev:<id>` (mistake review: item index → `fixed` or
`shown`). Settings are part of the backup file and the transfer code already, so diagnostics and their
review state move between devices; unique keys mean imports add them. The import preview names them
("It brings 50 answers, 2 diagnostics and your ratings"), and other `diag:` records no longer read as
"other saved items".

## Checks

- `npx vitest run`: blueprint counts, parity over 300 seeds, no repeats, exclusions, thin-pool widening,
  retest unseen-only, targeting (surprise order, `targetD`, one AIME, every subject's core AIME), retest
  parity, EAP order and range, guessing floor and "I don't know" vs guessing (300 forms, within 0.15 D),
  points and skips, verdicts (including a simulation), "lowest this time" (none on all-IDK / all-right /
  all-wrong), person fit, targeted expectation, change rule, milestones (below AMC 8 #1, never
  backwards, ranges), the run lifecycle (drop / discard / submit), the result compare-and-set, the AIME
  field, same-day labels, pool build without answers, the import summary naming diagnostics.
- `node apps/web/scripts/check-dist.ts`, `node apps/web/scripts/js-budget.ts` (now also budgets
  `/diagnostic` and `/progress`).
- `e2e/diagnostic.spec.ts` on the fixture site: the full baseline → review → progress → retest flow,
  the window fit and one-click Submit at 800×600, the AIME field, and two tabs.
- Simulations: `D:\claude\research_downloads\diagnostic-fixes\sim.ts` (run `npx tsx sim.ts
  [guess|fit|retest|change|subj]`) on the real pool.

## Left to do

- Item difficulties are all rough position priors. When the base fit produces early/solid ratings, the
  pool already carries the state and `prefer()` picks the best; `k` should then move toward 1.82.
- Subject DIF check: as soon as calibrated ratings exist, compare the mean residual by subject at matched
  θ. Difficulties come from contest position, so a subject harder than its position suggests looks weak
  on every form, and parity on D can't detect it.
- The pool is small for heavy retesting in thin cells (number theory AIME: 41 in band); widening handles
  it, but after ~20 retests the targeted block will drift in difficulty.
- No per-question timing analysis or self-tags (careless / concept / didn't know) yet.
- Subject verdicts need more items to be sharp; a 10-item subject block on retests would help.
- With three or more diagnostics, a weighted trend line on Progress would show modest real gains that
  the per-pair change rule misses.
- The landing's diagnostic call to action is static (it shows to returning visitors too).
