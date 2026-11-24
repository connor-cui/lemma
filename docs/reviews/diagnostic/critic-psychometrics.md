# Diagnostic: psychometrics review

Scope: `apps/web/src/lib/diagnostic.ts`, `apps/web/src/lib/diag-score.ts`, `islands/diagnostic/Results.tsx`,
the start page copy in `islands/Diagnostic.tsx`, against `docs/m2/diagnostic.md` and the research report.
Read-only on source. All numbers below come from simulations on the real built pool
(`apps/web/dist/client/idx/vcb0c7e3317/diagnostic.json`, 3,846 rows) and 200 real baseline forms
(seeds 1000–1199), with the code's own `eap`, `scoreDiagnostic`, `assembleBaseline` and `assembleRetest`.
Simulated students follow the model the code assumes (P(knows) = σ(1.45(θ − d)); a student who doesn't
know either guesses at 1 in 5 or chooses I don't know). Scripts: `D:\claude\research_downloads\diagnostic-psychometrics\sim.ts`,
`sim2.ts`, `sim3.ts`, `sim4.ts` (run with `node_modules/.bin/tsx <file> [edge|user|guess|subj|parity|retest|points|fit]`).

The overall design is sound: one 3PL-with-fixed-c model on the shared D scale, EAP on a grid, augmented
subject estimates, matched subject profiles on the baseline, and a change rule with a stated margin. The
problems are in what the page says and in a few places where the numbers can't carry the message. Four
things need fixing before this is shown to students.

## Must-fix

### M1. "Guessing won't raise your rating" is false, and honest "I don't know" users are rated low

The start page says (Diagnostic.tsx line 256): *Not sure? Choose I don't know. It counts as a miss, and
guessing won't raise your rating.*

With c = 0.2 for every MC item, a wrong answer and an "I don't know" have the same likelihood up to a
constant (1 − c − (1 − c)σ = 0.8·(1 − σ)), so the skip carries no penalty relative to a wrong guess. But
every *right* answer is discounted as a possible lucky guess, whether or not the student ever guesses.
So a guess is never worse than IDK and is often better. Same knowledge, two answering styles, 300
forms each:

| True θ | Rating, IDK on unknowns | Rating, guess on unknowns | Guess higher | RMSE IDK / guess |
|---|---|---|---|---|
| 1 | 0.52 | 1.01 | 95% | 0.62 / 0.44 |
| 2 | 1.66 | 2.00 | 91% | 0.52 / 0.40 |
| 3 | 2.67 | 2.89 | 73% | 0.50 / 0.41 |
| 4 | 3.61 | 3.73 | 43% | 0.57 / 0.50 |

The student who follows the page's advice is rated 0.1–0.5 D too low (about 3–7 AMC 10 positions at the
low end). The guesser is rated correctly. The claim is backwards, and the advice costs the students who follow it.

Scoring the skip with c = 0 doesn't help: as above, the failure likelihood is proportional to 1 − σ either
way, so the posterior is identical (checked: identical means to two decimals).

**Fix (diag-score.ts):** set the guessing floor per student from their own behaviour: c = 0.2 × the share of
the MC problems they didn't know that they answered anyway.

```ts
/** MC guessing floor for this response pattern: 0.2 × the estimated share of unknown MC items answered. */
export function guessFloor(items: readonly ScoredItem[]): number {
  const mc = items.filter((x) => x.f === 'mc5');
  const wrong = mc.filter((x) => x.outcome === 'wrong').length;
  const skip = mc.filter((x) => x.outcome === 'skip').length;
  if (wrong + skip === 0) return MODEL.guessMc;
  const answered = wrong / (1 - MODEL.guessMc); // a guesser's unknowns: 80% wrong, 20% lucky
  return MODEL.guessMc * Math.min(1, answered / (answered + skip));
}
```

Give `pCorrect` and `eap` a `c` argument (default `MODEL.guessMc`). In `scoreDiagnostic`, compute
`c = guessFloor(items)` once and pass it to the overall EAP and to every subject EAP. Store it on
`DiagScore` and print it in the model line in Results.tsx ("c = 0.06 for your multiple-choice answers,
from how often you chose I don't know").

Simulated with the fix (sim3.ts):

| θ | IDK (now → fixed) | Half guess (now → fixed) | Always guess (unchanged) |
|---|---|---|---|
| 1 | 0.51 → 1.05 | 0.72 → 0.99 | 1.01 |
| 2 | 1.63 → 2.02 | 1.82 → 2.02 | 1.97 |
| 3 | 2.74 → 2.99 | 2.78 → 2.91 | 2.93 |
| 4 | 3.69 → 3.86 | 3.69 → 3.78 | 3.79 |

All three styles now land within about 0.1 D of each other. The start-page line then becomes true on
average and can say so honestly:

> Not sure? Choose **I don't know**. It counts as a miss. The rating allows for guessing, so on average a
> guess neither helps nor hurts it, and an honest "I don't know" tells you more about what to study.

Without the fix, at minimum delete "and guessing won't raise your rating." Add a unit test: same
knowledge, IDK vs guess, mean ratings within 0.15 D over 300 forms.

### M2. Below D 0.5 the milestone says "the first AMC 10 problems"

`milestone()` (diag-score.ts line 321): for θ below `amc10.d[0]` (1.0) it asks `posAt(amc8, θ)`, which is
`null` below AMC 8 #1 (D 0.5), and falls back to `'the first AMC 10 problems'`. An all-wrong or all-IDK
baseline gives θ = −0.35, so the page says "You're solving at about **the first AMC 10 problems** level",
which is a promotion. Checked at θ = −1, 0, 0.3 and 0.49: all say this.

**Fix:** in that branch, `level = p !== null ? \`AMC 8 #${p}\` : 'below AMC 8 #1'`, and add a milestone
test at θ = 0.2. (See S5 for the range wording that should replace a single position anyway.)

### M3. Subject chips say "Not enough evidence yet" 94% of the time, and "On par" never appears

On single baseline forms, with no real subject gap and θ uniform on 1–4, the labels come out as
*unclear* 94.1%, strength/weakness 5.9%, **on par 0.0%**. A subject's posterior SD after its 5–7 items is
0.55–0.58, so `ON_PAR_SD = 0.45` can't be reached on one form. The chip carries no information, and on a
0-of-6 subject "Not enough evidence yet" looks broken. That is the user's observation.

The weakness rule itself behaves as documented and is worth keeping. With no gap, a given subject is
called weak 3% of the time. With a true 1 D gap it is called weak 17% (θ 2.2) and 4% (θ 1.2); with a
1.5 D gap, 27%. The ranking is more useful than the chip. With a true 1 D gap, the lowest estimate
is the weak subject 57% of the time (chance is 25%), and 74% of the time with a 1.5 D gap.

Why the user's 0-of-6 combinatorics stayed "unclear": the overall rating was 0.9, so the whole
posterior sits near the floor of the form. Six misses on items at D 1–5 are what a 0.9 student is expected
to do in every subject, and the subject can't drop much below an overall that is already at the floor.
That is correct inference, but the page doesn't explain it.

**Fix (diag-score.ts `subjectLabel`, `LABEL_TEXT`; Results.tsx subject cards):**

- Keep `weakness` and `strength` exactly as they are (measured false-alarm rate 3%).
- Remove `on_par` from single-form verdicts (it can't fire). Bring it back only if subject results are
  ever pooled across tests.
- Replace the `unclear` chip with **no chip**. Instead, mark the single lowest subject "Lowest this time",
  but only when its estimate is at least 0.15 D below the next lowest and the test is neither all right nor
  all wrong (see B1 for the tie case). Under the four cards, show one muted line:
  "With 5–7 problems a subject, a gap smaller than about 1 D usually doesn't show. The counts are the evidence."
- When the overall rating is below the Easy band (θ < 1.0), add: "Your rating is below most of this test's
  problems, so the subjects can't be told apart yet. An easier start would separate them."

I rejected printing "P(this is your weakest subject)". I computed it by Monte Carlo from the subject
posteriors, and it is badly overconfident: predicted 0.72 corresponds to 0.50 actual, and 0.56 to
0.40 (sim2.ts), because the subject prior SD (0.7) is wider than real subject spreads. Percentages would
overclaim. Words with a rank don't.

### M4. Flag inconsistent patterns (person-fit)

The user's run was 7/25 right, including Q20 (D 3.7), Q21 (D 4.0) and an AIME at D 4.2, with most easy
items missed, rated 0.9, "AMC 8 #4". Under the model that AIME answer had probability σ(1.45·(0.9 − 4.2))
≈ 0.8% (no guessing floor on AIME). The rating is right to discount it, but the page presents 0.9 as if the
pattern were ordinary. A student will see "I solved an AIME problem and you say AMC 8 #4" and stop
trusting the number.

Standard person-fit statistic lz, computed at the EAP (sim.ts `fit`):

| Pattern | lz (median) | Flagged at lz < −2 |
|---|---|---|
| Model-conforming students (1,000) | 0.40 (1% at −2.53, 5% at −1.33) | about 2% |
| Careless on easy items (40% right below D 1.6, θ 3 above) | −1.47 | 37% |
| Random clicker, AIME blank | 0.68 | 0% (fits a low θ, and the low rating is right) |
| Reconstructed user pattern | −3.45 | yes |
| 7 hardest right, 7 easiest wrong | −12.1 | yes |

**Fix:** add `personFit(resps, theta, c)` to diag-score.ts returning `{ lz, easyMisses, hardRights, flag }`.
`easyMisses` counts misses with P(right) ≥ 0.75. `hardRights` counts rights with σ(k(θ − d)) ≤ 0.25
(the no-guess part, so a lucky MC pick far above the student counts). Set
`flag = lz < −2 && easyMisses >= 2 && hardRights >= 1`. Put it on `DiagScore`. In the Results headline,
directly under the rating, when `flag` is set:

> Your answers don't follow the usual pattern: you missed {easyMisses} problems that are usually easy at
> this level but solved {hardRights} much harder ones. That happens with careless slips or lucky guesses,
> so treat this rating as less certain than the range shows. Retry the easy misses below first.

Don't change the rating or widen the range: the flag is information, not a correction. Store `lz` in
`diag:res` so `/progress` can grey out a flagged test's point. Don't use the flag to call anyone a
guesser.

## Should-fix

### S1. The change rule almost never reports progress

The margin 2·√(SD₁² + SD₂²) ≈ 1.2 D is right for a 95% two-sided test, but on this scale that is
AMC 10 #10 → #22. Simulated baseline → retest (sim.ts `retest`, sim2.ts):

| True change | "Clear gain" now (z > 2) | z > 1.65 | z > 1.28 | z > 1 |
|---|---|---|---|---|
| 0 | 0–2% | 3% | 7% | 19% |
| +0.5 D | 9% | 15% | 29% | 41% |
| +1.0 D | 24–27% | 40% | 54% | 68% |

A student who really gains 1 D, a large gain, is told "Within the margin" three times in four. The
user asked that retests "still measure progress", so the rule is honest but too strict to be useful. The
claim is one-sided ("did I improve?"), so 1.65 SE is the matching 95% rule. Its false-gain rate is 3%, and
it detects a 1 D gain 40% of the time.

**Fix:** `change()` in diag-score.ts: `margin = 1.65 * Math.sqrt(sd1² + sd2²)` (about 1.0 D), and
update the doc, the test and the "Retake later" copy ("bigger than the two tests' combined margin"
stays true). Rejected: a "probably up" tier at 1 SE, whose 19% false rate is too high to print. The real
fix for power is more tests. On `/progress`, once there are three or more diagnostics, fit a least-squares
slope through the ratings, weighted by 1/SD², and report it with its own 2-SE band (nice-to-have N4).

### S2. Targeted items in the rating: keep them, but report the targeted block against expectation

The 10 targeted items are scored in the rating. In simulation (no topic-specific learning), the
composition bias is negligible. Mean baseline → retest delta with no true change: −0.06 (all 25) vs −0.02
(core 15 only) at θ 2.2, and +0.01 vs +0.09 with a 1 D weak subject. Dropping them costs precision: the
core-only SD is 0.54–0.62 vs about 0.43 for 25 items, and power on a 1 D gain falls from 24% to 15%. The
report's worry is real only if the student studies exactly the missed topics. Then 10/25 of the form
inflates by about 0.4 × (the topic-specific gain), which is bounded and is also partly real progress. Keep
them in the rating.

But "On problems like your past mistakes: 6 of 10 right" has no reference point: targeted items run
harder than the core (in sim, 42% right vs 53% for the core). **Fix (Results.tsx and
`scoreDiagnostic`):** compute `expected = Σ pCorrect(rating, d, f, c)` over the targeted items and print
"6 of 10 right (about 4 expected at your rating)". That turns the block into the "did you fix these?"
measure the report wanted, at no cost.

### S3. Targeting follows difficulty more than weakness

`pastMistakes()` keeps form order, which is rising D. `targetedBlock()` then takes a new item within
0.3 D of each of the first 10 misses. So it uses the easiest 10 misses, drops AIME misses (always last),
and puts each targeted item at the missed item's D even when that is far above the student. With a true
1 D weak subject, the weak subject gets 6.9 of 25 retest items vs 6.2 with no gap: barely more emphasis.
Misses are mostly about difficulty, not subject.

**Fix (diagnostic.ts `pastMistakes` / `targetedBlock`):**

1. Sort the mistakes by surprise, highest P(right at the last rating) first: an easy miss says more
   about a gap than a missed AIME #12. This needs `rating` passed in, which `PastDiagnostic` already has.
2. Target difficulty `clamp(m.d, rating − 0.5, rating + 1.0)` rather than `m.d`, so a missed D 5.25 AIME for
   a 2.0 student becomes a same-topic item near 3.0, not another unreachable one.
3. Within the round-robin, visit subjects lowest estimate first (`last.subjects` is already stored).

Don't add the report's "only repeated misses" rule: with one baseline there are no repeats.

### S4. Retests drop the "same difficulty profile per subject" guarantee

`assembleRetest` calls `fillSlots(..., parity = false)`, and the targeted block's D are set by the
mistakes. One sampled retest had subject means 2.42 / 2.74 / 2.80 / 3.07 (gap 0.65; baseline worst is
0.18), with 5–7 items per subject. The model compensates in expectation, but the user's requirement is
explicit, and the subject cards on a retest are no longer like-for-like.

**Fix:** give `fillSlots` an optional `fixed: FormItem[]` (the targeted block) that counts in
`subjectStats` but is never swapped, and run the parity search on the retest core with tolerance 0.25.
Report the achieved gap in a test. Rotating AIME to two subjects per retest also breaks parity by
construction (two subjects get a D ≈ 4.8 item, two don't). Either give every subject one AIME item in the
core (16 core items + 9 targeted, with the targeted AIME cap at 1) or accept a 0.25 tolerance. I'd do
the former: it is simpler to explain ("every subject gets one easy, medium, hard and AIME problem").

### S5. Milestone as a single position is false precision, especially at the bottom

The AMC 8 table packs #5–#25 into D 1.0–2.0, so ±0.5 D spans most of the AMC 8. The user's "0.9,
likely 0.4–1.4, about AMC 8 #4" really means "somewhere between below AMC 8 #1 and AMC 8 #13 / AMC 10 #5".
The baseline has one or two items below D 1.0, so ratings there are mostly prior plus extrapolation.

**Fix (diag-score.ts):** add `milestoneRange(lo, hi, tables)` that maps both ends of the likely range
with the same rules. Results.tsx then says "You're solving at about **AMC 8 #4** level (likely between
below AMC 8 #1 and AMC 10 #5)". Also fix the ladder going backwards: at θ = 1.0 the level is "AMC 10 #1"
and the next milestone is "AMC 8 #10" (D 1.25). In `milestone()`, skip AMC 8 rungs once the level is
reported on the AMC 10 table.

Plausibility otherwise: the mapping is mechanical and consistent with the equivalents table. "About half
the problems there" is right for AIME (c = 0); for MC it is about 60% at θ = d because of the floor. Say
"about half (a bit more on multiple choice)" or drop the gloss.

### S6. Points and the rating can rank students oppositely, and points aren't comparable across tests

On one form, two students:

| Pattern | Points | Rating |
|---|---|---|
| 7 easiest right | 8 / 58 | 1.28 ± 0.44 |
| 7 hardest right | 25 / 58 | 1.00 ± 0.40 |

Over 300 simulated students on one form, 6.9% of pairs with different points are ordered the other way
by the rating (1.6% for number right). Students compare scores with friends, so they will notice. Also,
"harder counts more" holds for the points but not for the rating on MC items above the student. At θ ≈ 1,
one extra right MC answer at D 3.2–4.25 moves the rating by only +0.02 to +0.06, while one extra AIME right
moves it +0.28 (sim.ts `guess`). And retest forms total 52–57 points against 58 on the baseline, so
"16 of 58" can't be compared with a retest's "18 of 54".

**Fix (Results.tsx):**

- Make the rating the `<h2>` headline and put points on the line under it with right/wrong/skipped.
  Points stay because the user asked for them, but they are the explanation, not the score.
- In "How this was scored", Points paragraph, add: "Points reward harder problems. The rating also asks
  whether your answers hang together: right answers on hard multiple-choice problems with misses on easy
  ones look partly like lucky guesses, so they count for less there. Compare tests by rating, not points."
- Rating paragraph: "A right answer far above your level counts for less than one near it, and an AIME
  answer, which can't be guessed, counts most."
- Retests: never show a points delta.

### S7. Range wording

±1 posterior SD as "likely" (68%) is acceptable. But "almost certainly within {lo90}–{hi90}"
(Results.tsx line 405) overclaims for a 90% interval, which misses 1 test in 10. Change it to
"and 9 times in 10 within …". The interval itself is computed correctly from grid quantiles.

### S8. Fairness of subjects depends on unvalidated, subject-blind difficulties

The parity search works on the real pool. Over 200 seeds the worst pairwise mean gap is 0.18 and the
worst SD gap 0.19, 0 forms outside ±0.1 of the targets, average mean gap 0.10. At a fixed θ, the expected
percent right still differs by up to 5–7.7 points between subjects (band mixes differ). That residual is
modest, and the model accounts for it. 6 combinatorics vs 5 number theory items is a precision difference,
not a bias (subject SD 0.56 vs 0.58).

The real fairness risk is upstream. Every D is a position prior, so a geometry #14 and an algebra #14 get
the same D. If geometry is truly harder at the same position, geometry will look weak on every form, and
parity on D cannot detect or prevent it. **Fix:** say so in "How this was scored", Subjects paragraph:
"Problem difficulties are still estimated from their position on the contest, so a subject that is harder
than its position suggests can look weaker than it is." In `docs/m2/diagnostic.md` "Left to do", add a
subject-DIF check (mean residual by subject at matched θ) as soon as calibrated ratings exist.

## Nice-to-have

- **N1. Grid floor.** All-wrong posterior: mean −0.35, SD 0.55, 5th percentile −1.28, against a grid
  minimum of −1.5 (about 2% of the mass truncated). Set `MODEL.grid.min` to −3. The cost is trivial.
- **N2. Points follow the slot, not the problem.** With widening (thin cells, heavy retesting), an A slot
  can hold a D 2.65 AIME item and still score 4, and an H slot a D 2.3 item scoring 3. Use
  `BANDS[bandOf(pick)].points` in `toFormItem` for core items.
- **N3. Thin pool fallback.** In `fillSlots`, the any-subject fallback leaves `slot.s` as the intended
  subject while `pick.s` is another, so parity statistics use the wrong subject. On the 13-item fixture
  pool the form was 8/3/0/2 by subject. Fixtures only; compute `subjectStats` by `pick.s`.
  Also: if the worst subject has no swappable slot, the search `break`s for everyone. Use `continue`
  over the remaining subjects instead.
- **N4. Progress trend.** With three or more diagnostics, a weighted slope with a band on `/progress`
  is the only way this test will show modest real gains (S1).
- **N5. 0–10 framing.** The scale is called 0–10, but AIME #15 is D 6.5 and the range bar stops at 7. Say
  "Lemma's difficulty scale (AMC 8 #1 ≈ 0.5, AMC 10 #25 ≈ 3.75, AIME #15 ≈ 6.5)" once, near the rating.
- **Thin cells hold up.** Number theory AIME (41 in band): 25 successive baselines with every earlier item
  excluded still drew in-band items (D 4.15–5.25). The AIME D values are quantized at 4.15/4.45/4.75/5.25,
  which is the position prior, not a bug.

## Model choices (question 1), verdict

- **k = 1.45** is justified. Rough difficulties with noise SD ≈ 1.3 logits attenuate a logistic slope by
  1/√(1 + 1.3²/1.7²) ≈ 0.79, and 1.82 × 0.79 ≈ 1.44. Keep it, and move it toward 1.82 when ratings are
  calibrated (already in "Left to do").
- **c = 0.2 MC, 0 AIME** is right for a guessing population and wrong for IDK users (M1). Make it per-student.
- **Prior N(2.0, 1.25²)** is fine. Shrinkage at the ends is mild: a θ = 4 student averages 3.73–3.79 and a
  θ = 1 student 1.01 when guessing.
- **EAP on a grid** is correct and finite at the ends: all right gives 5.46 (90% range 4.52–6.52, "AIME
  #12"), all wrong gives −0.35 (shown 0.0, "likely 0.0–0.2"). Only the milestone text is wrong (M2).
- **Subject prior SD 0.7 around overall:** keep. The subject's own items are also in the overall, which
  double-counts a little and is conservative. I tried a leave-one-subject-out comparator with a z-rule,
  and it detected a 1 D gap only 2–4% of the time, worse. I rejected it.

## Tests to add (apps/web/test/diagnostic.test.ts)

1. IDK vs guess with the same knowledge: mean ratings within 0.15 D (M1).
2. `milestone(0.2)` says "below AMC 8 #1"; `milestone(1.0)` doesn't offer an AMC 8 rung next (M2, S5).
3. `personFit` flags 7-hardest-right and passes 7-easiest-right (M4).
4. All-IDK names no "Lowest this time" subject (M3, B1 below).
5. Retest subject means within 0.25 D after the parity change (S4).

**B1 (bug, folded into M3):** on an all-IDK baseline, `weakest()` names Algebra as lowest (−0.479 vs
−0.413 to −0.443) only because it has more items, and Results says "Algebra came out lowest, so start
there." Require a 0.15 D lead before naming a lowest subject; otherwise say "No subject stands out yet."

## Summary of must-fix items

1. **M1:** the start page's "guessing won't raise your rating" is false. Guessing raises the rating by
   0.1–0.5 D and IDK users are under-rated. Make the MC guessing floor per student (`guessFloor()` in
   diag-score.ts) and reword the line.
2. **M2:** ratings below D 0.5 (every all-wrong or all-IDK test) say "the first AMC 10 problems". Return
   "below AMC 8 #1" in `milestone()`.
3. **M3:** subject chips are "Not enough evidence yet" 94% of the time and "On par" never fires. Drop
   `on_par` and the unclear chip, mark "Lowest this time" with a 0.15 D lead, explain the 1 D detection
   limit and the floor case, and keep the existing weakness/strength rule.
4. **M4:** add a person-fit flag (lz < −2 with at least 2 easy misses and 1 hard right, about 2% false
   flags) and a plain note under the rating, so results like the user's (an AIME solved, rated "AMC 8 #4")
   explain themselves.
