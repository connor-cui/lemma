# Daily scan 2026-12-13 (Research room)

## Summary
**Limits first.** `WebFetch` was unavailable this run and `WebSearch` returned no per-reel view counts for
@quantprof_dot_org, @sixforeightofficial, @the.puzzleparlor, @michael.dicostanzo, @gravityassistus or
@explained.by.vara. So **no new reel view count could be verified today**; the reels table below holds only
numbers already measured in earlier reports (marked) and nothing new is claimed. Search did surface two
unverified leads (below). The useful output today is the idea list: ten hard puzzles, each answer checked
with code on 2026-12-13, none in `quant-puzzles.mjs`, `puzzle-backlog.md` or `social/shelved/`.
Already used by the Social room and so excluded: lost boarding pass, lily-pad frog, 100 prisoners and boxes,
cinema ticket queue.

## Reels table
| Reel / account | Views / likes | Puzzle and answer | Hook, style | Source |
|---|---|---|---|---|
| Four elevators, @quantprof_dot_org | ~1M plays, 7K likes (measured earlier) | elevators moving at random | puzzle runs live from frame 1 | `reports/2026-12-11_competitor-researcher_quant-reels.md` |
| 12 coins parity, @quantprof_dot_org | 372K plays, 5K likes (measured earlier) | P(odd heads) = 1/2 | logo card, arrows, LaTeX writes on | same report |
| 3Blue1Brown puzzle Shorts | 250K-840K views each (measured earlier) | simulations, answer held back | several runs side by side | same report |
| Egg drop, @sixforeightofficial | 222K likes, 2.6K comments (measured earlier) | egg drop | concrete object, comment fight | same report |
| Goldman Sachs brainteaser on TikTok | "3.5 million" **unverified** | not identified | TikTok | eFinancialCareers snippet seen in search; the follow-up search could not find the article |
| Balyasny head of quants' brainteaser (X) | none seen | not identified | X post, "social experiment" framing | [eFinancialCareers](https://www.efinancialcareers.com/news/can-you-answer-this-cursed-brainteaser-from-balyasny-s-head-of-quants) (search snippet only) |
| Daniel Litt's probability puzzles (X) | "maybe 10% got it right" | simple-looking probability puzzle | X, wrong-answer split | [Quanta](https://quantamagazine.org/perplexing-the-web-one-probability-puzzle-at-a-time-20240829) |

Takeaway that holds across the evidence: the viral puzzles are simple to state, have a tempting wrong answer
and split the comments. That is the filter for the ideas below.

## Hard puzzle ideas for today (answers checked by script 2026-12-13)
1. **Lions and the sheep.** Lions and one sheep on an island; a lion may eat the sheep but then becomes the
   sheep, and no lion wants to be eaten. Answer: sheep is safe if the number of lions is even, eaten if odd
   (checked by backward induction for 1, 2, 3, 4, 100, 101). Wrong: "they all rush it". Storyboard: lion
   pictograms ring a sheep; lime lion steps up or sits back; run for 1, 2, 3, 4 lions, then ask about 100.
2. **The drunk and the cliff.** He is one step from the edge and stumbles away from it with chance 2/3 each
   step, toward it with 1/3. Chance he ever falls: 1/2 (= q/p). Wrong: "almost never, he drifts away".
   Storyboard: pictogram man on a number line, many ghost walks at once, a tally of falls vs escapes.
3. **Every face of the die.** Expected rolls to see all six faces: 14.7 (checked exactly). Wrong: 6 or 12.
   Storyboard: six face slots light up as faces appear; counter of rolls per run.
4. **Hundred candidates, one hire.** See them one by one, reject or hire for ever. Best rule: skip the first
   37, then take the first who beats everyone so far; wins 37.1% (exact best cut is 38, 0.3710). Wrong: "1%".
   Storyboard: a queue of pictogram people with heights; the pointer passes the first 37, then jumps on the
   first taller one.
5. **Red card, black card.** 26 red and 26 black, flip cards one at a time, say "stop" before one you bet is
   red. Best strategy wins exactly 1/2 (exact DP). Wrong: "wait until red is overdue". Storyboard: deck
   flips live, a "stop" marker; counter shows runs won, never the exact half.
6. **Three prisoners, three hats.** Red or blue hats at random, each sees the others, all guess at once or
   pass; they win if at least one guesses and none is wrong. Best plan wins 3/4 (enumerated: 6 of 8 hat
   sets). Wrong: 1/2. Storyboard: three pictogram people with hats; green or red ring per guess.
7. **The hat toss.** Ten guests throw hats in a pile and take one back. Chance nobody gets their own:
   0.3679, about 1/e, whether 10 or 1000 guests (checked, derangements). Wrong: "tiny" or 1/2.
   Storyboard: hats fly, match flashes lime, tally of runs with zero matches.
8. **The bus that comes every ten minutes.** Buses arrive at random, ten minutes apart on average. You show
   up at a random moment: average wait is 10 minutes, not 5 (simulated, 10.13). Storyboard: timeline of bus
   arrivals, a person drops in at random, a gap highlights.
9. **Five pirates, one hundred coins.** Senior pirate proposes a split; it passes on a tie or better; else he
   is thrown overboard. Answer: 98, 0, 1, 0, 1. Wrong: an even split, or "he keeps nothing". Storyboard:
   five pictogram pirates, a vote after each proposal, rounds drop pirates.
10. **The ant on the stretching rope.** An ant walks 1 cm/s along a 1 km rope that stretches 1 km every
    second. Does it ever get there? Yes, because the fraction covered grows like a harmonic sum. Wrong:
    "no, the rope outruns it". Storyboard: rope drawn live, ant pictogram, tick marks stretching.

Needs a new scene in `quant-scenes.mjs` for each (Build room): the ones with no new geometry are 3, 5, 7.

## Animation styles that work
- Puzzle runs live from frame 1, many random runs shown, answer held back (elevators, 3B1B). Measured earlier.
- Small white pictogram people or animals, the active one lime, the eliminated one red X (QuantProf newer reels).
- Tally strip that fills as runs finish, uneven on purpose so the viewer argues.
- Word-by-word captions, one or two red key words, 2-4 word chunks.

## Hooks to use
1. "Twenty guests throw their hats in a pile. What are the odds nobody gets their own?"
2. "He is one step from the cliff and the wind pushes him away. Does he still fall?"
3. "Skip the first 37 candidates. Then hire the first good one. It wins 37% of the time."
4. "Say stop before a red card. There is no strategy better than a coin flip."
5. "Three prisoners, three hats, one clever plan that wins three times in four."

## For the Social room today
1. Pick two from ideas 7, 3, 5 first: they reuse dice, coin or card-style scenes and need the least new art.
2. Idea 7 and idea 1 make the best "wrong answer splits the comments" reels; lead the day with one.
3. Show a run counter that is NOT the exact answer (as in the frog and queue specs); keep the pinned solution
   in the caption comment.
4. Keep the existing format look; the logo-opener vs cold-open test (`social/formats/ab-log.md`) is still
   empty, so log reach and 3-s view rate after the first A/B pair.
5. Avoid "99% fail" hooks; Meta demotes engagement bait (earlier report).

## Hooks, hashtags, timing, platform news
- No Instagram ranking change confirmed for December 2026. Newest coverage (September 2026, vendor blogs)
  reports none for August or September. Watch time, shares and originality are the cited signals; the
  originality policy (April 2026) judges an account over a month, which favours our own puzzles over reposts:
  [PetaPixel](https://petapixel.com/2026/04/30/new-instagram-policies-target-reposted-content/),
  [SocialPilot](https://www.socialpilot.co/blog/instagram-reels-algorithm).
- Best-time studies disagree (Later: Monday 12 am; Sprout: weekday afternoons; Adobe: Saturdays), so keep the
  fixed 9 am / 1 pm / 5 pm / 9 pm ET schedule and read our own Insights. Source:
  [Sprout](https://sproutsocial.com/best-times-to-post/instagram-media),
  [Adobe](https://www.adobe.com/express/learn/blog/best-times-to-post-instagram-reels).
- No fresh hashtag or length data found this run; the 5-hashtag cap and 25-45 s length from earlier reports stand.
