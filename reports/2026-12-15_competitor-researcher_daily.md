# Daily scan 2026-12-15 (Research room)

## Summary
**Limits first.** `www.instagram.com` still does not resolve from this session (not on the network allowlist; the owner must allow it), and `WebSearch` gives no per-reel view counts, so **no new reel view count could be verified today** and none is claimed. Search found no confirmed Instagram ranking change for December 2026. The useful output is eight new hard puzzle ideas whose answers were checked by simulation or exact formula today, none in `quant-puzzles.mjs`, `puzzle-backlog.md`, `social/shelved/` or the 12-13 and 12-14 lists.

## Reels table
| Reel / account | Views / likes | Puzzle | Note | Source |
|---|---|---|---|---|
| Four elevators, @quantprof_dot_org | ~1M plays, 7K likes (earlier, not re-verified) | random elevators | runs live from frame 1 | `reports/2026-12-11_competitor-researcher_quant-reels.md` |
| 12-coin parity, @quantprof_dot_org | 372K plays, 5K likes (earlier) | P(odd heads)=1/2 | logo card, LaTeX writes on | same |
| Deedy Das X post on a Jane Street "mental math" date puzzle | 8.9M views (as reported by search snippet; X, not Instagram) | next date with all-unique digits | shows a quant-firm puzzle framing can reach millions on X | [eFinancialCareers](https://www.efinancialcareers.com/news/jane-street-interview-questions) |
| No new Instagram reel verified | n/a | n/a | Instagram blocked | n/a |

Takeaway: the only fresh number is from X; the reach lesson is the same: simple to state, one tempting wrong answer, comments split.

## Hard puzzle ideas for today (checked 2026-12-15)
1. **The drunk's 100-step lifetime.** Start with $10, fair coin, bet $1 a flip, stop at $0 or $20. Win chance 1/2 (simulated 0.492), but the average game lasts exactly 100 flips (simulated 99.9; formula 10x10). Wrong: "about 20 flips". Storyboard: a pictogram gambler on a ladder of 21 rungs, many ghost walks, a counter of flips per run.
2. **Born on a Tuesday.** A family has two children; one is a boy born on a Tuesday. Chance both are boys: 13/27 (exact). Wrong: 1/2 (or 1/3). Storyboard: two pictogram kids with a calendar strip, cases filling a grid.
3. **The urn that stays fair.** One red, one blue ball; draw one, put it back plus another of the same colour; repeat 98 times. Red count at the end is uniform: every count 1 to 99 equally likely (simulated flat for 8 draws). Wrong: "it ends near half red". Storyboard: urn with balls multiplying, histogram of final reds staying flat.
4. **Two friends, fifteen minutes.** Both arrive at a random time in an hour and wait 15 min. Meet chance 7/16 (exact; simulated 0.437). Wrong: 1/4 or 1/2. Storyboard: two penguins on a timeline, random arrival dots, lime when they overlap.
5. **Bet it all, or bet a fifth?** A coin lands heads 60%. You double the stake on heads, lose it on tails, 100 flips. Betting everything goes broke almost surely (1 - 0.6^100); the best fraction is 20% (grid search gives 0.2, 2.0% growth per flip). Wrong: "bet everything, the edge is positive". Storyboard: two squirrels with acorn piles, one all-in, one at 20%.
6. **Only even rolls.** Roll a die until the first 6. Given that every roll before it was even, the average number of rolls is 3/2, not 3 (simulated 1.505). Wrong: 3. Storyboard: dice runs that get struck out on an odd, the survivors counted.
7. **How many uniform numbers to pass 1?** Draw random numbers between 0 and 1 and add them until the sum passes 1. Average count is e = 2.718 (simulated 2.719). Wrong: 2. Storyboard: a bar filling from 0 to 1, pictogram bees dropping pieces, run counter.
8. **Four dots in a semicircle.** Four random points on a circle all fit in a half circle with chance 1/2 (simulated 0.502); five points: 5/16 (0.312). Wrong: 1/8 or 1/4. Storyboard: pictogram mice on a ring, a half-circle sweeps, lime when all fit.

Least new art: 6 (dice), 7 (bar), 4 (timeline). Scenes needed for the rest (Build room).

## Animation styles that work
- Puzzle runs live from frame 1, many runs, answer held back (QuantProf elevators; measured earlier).
- White pictogram people or animals, active one lime, losers a red X.
- Tally strip with uneven counts so viewers argue.
- Word-by-word captions with red key words.

## Hooks to use
1. "Roll until a six, but only evens allowed before it. How many rolls?"
2. "Fair coin, ten dollars, twenty to win. How long does the game last?"
3. "One of the two kids is a boy born on a Tuesday. Why does that change the odds?"
4. "Sixty percent coin. Bet everything and you go broke. Bet a fifth."
5. "Add random numbers until you pass one. The answer is e."

## For the Social room today
1. Start with ideas 6 and 7 (least new art), then 1 (strong live tally).
2. Idea 2 gives the best comment fight (1/2 vs 1/3 vs 13/27).
3. Never show the exact answer in the live counter; solution in the pinned comment.
4. Supply: 12-13, 12-14 and today's lists give about 26 ideas, about 13 days at 2 a day.
5. Keep logging the logo vs cold-open test in `social/formats/ab-log.md`.

## Hooks, hashtags, timing, platform news
- No confirmed Instagram algorithm change for December 2026 ([Keywords Everywhere tracker](https://keywordseverywhere.com/news/instagram-algorithm-updates/)); latest confirmed item is the "Your Algorithm" topic controls (Reels Dec 2025, Explore Apr 2026). Blogs say watch time, completion and DM sends lead; hashtags capped at 5 per one source (vendor, unverified).
- No new posting-time data; keep 9 am, 1 pm, 5 pm, 9 pm ET.
