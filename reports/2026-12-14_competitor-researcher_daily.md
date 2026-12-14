# Daily scan 2026-12-14 (Research room)

## Summary
**Limits first.** `www.instagram.com` does not resolve from this session (outside the allowed network), and `WebSearch` returns no per-reel view counts, so **no new reel view count could be verified today**; nothing below claims one. Search found no confirmed Instagram ranking change for December 2026. The value today is eight new hard puzzle ideas (answers checked with code today where marked), none in `quant-puzzles.mjs`, `puzzle-backlog.md`, `social/shelved/` or the 2026-12-13 list.

## Reels table
| Reel / account | Views / likes | Puzzle | Note | Source |
|---|---|---|---|---|
| Four elevators, @quantprof_dot_org | ~1M plays, 7K likes (earlier, not re-verified) | random elevators | runs live from frame 1 | `reports/2026-12-11_competitor-researcher_quant-reels.md` |
| 12-coin parity, @quantprof_dot_org | 372K plays, 5K likes (earlier) | P(odd heads)=1/2 | logo card, LaTeX writes on | same |
| TikTok "QuantBrainteasers" Jane Street clips | top clip shows ~4,475 likes, 55 comments (aggregator page, undated) | various | many near-identical clips; modest numbers | [TikTok discover](https://www.tiktok.com/discover/jane-street-interview-quant) |
| Medium post crediting a @quant_prof Optiver grid reel | no counts | Mario-style grid probability | confirms the account's reels circulate | [Medium](https://medium.com/puzzle-sphere/can-you-solve-this-optiver-quant-interview-question-430cec891676) |
| Goldman TikTok "3.5M", Balyasny X post | **unverified** | unknown | carried over from 12-13 | eFinancialCareers snippet |

Takeaway: TikTok quant clips are mostly low-hundreds to low-thousands of likes; the Instagram hits are animated, running puzzles. Plain talking-head explainers are not where the reach is.

## Hard puzzle ideas for today
1. **The obtuse triangle.** Three random points on a circle; chance the triangle is obtuse. Answer 3/4 (simulated 0.749 today; also listed by [Quantt](https://www.quantt.co.uk/resources/quant-brain-teasers)). Wrong: 1/2. Storyboard: pictogram mice sit on a ring, a triangle redraws each run, obtuse ones turn lime, tally strip.
2. **Race to a pattern.** Two players pick a coin pattern; first to appear wins. After you pick HHT, the other should pick HTH and wins 2/3 (simulated 0.667 today as HHT-first 0.667 for HHT; Penney's game). Even stronger: THH beats HHH 7/8 (simulated 0.875). Wrong: "all patterns are equal, 1/2". Storyboard: two penguins with patterns, coins stream, a finish flag. Check overlap with existing "Heads, tails, heads" scene before building.
3. **Spin or don't spin.** Revolver, six chambers, two bullets side by side; you survive the first pull. Spin again or just pull? Spin: die 1/3; don't spin: die 1/4 (exact). Wrong: "same either way". Storyboard: cylinder with two red bullets, rotating, two panels.
4. **The three-way duel.** Three duellists, hit chances 1/3, 2/3, 1, shooting in turn from weakest. Best first shot for the weakest: fire into the air, survival rises to about 0.41 vs 0.30 for shooting. Wrong: "shoot the best shooter". Verify by exact recursion before building. Storyboard: three pictogram cowboys, bullets fly.
5. **The hundred lockers... bulbs.** 100 bulbs, 100 people toggling multiples; bulbs left on are perfect squares: 10. Wrong: "about half". Storyboard: bulb grid flipping per person, lime on.
6. **Coupons in the wild: how many distinct?** 100 random picks from 100 boxes: expect about 63.4 distinct (computed today, 100(1-0.99^100)). Wrong: 100, or 50. Storyboard: pigeons landing on 100 perches.
7. **Cards until the first ace.** Shuffled 52 cards, average cards flipped before the first ace: 9.6 = 48/5 (exact). Wrong: 13 or 26. Storyboard: deck flips live, counter shows each run's wait.
8. **Cycles in a shuffle.** Hats returned randomly to 100 guests: average number of cycles is H100 = 5.19 (computed); wrong "about 50". Storyboard: arrows hat to owner, loops light up.

Scenes needed: all except 2 and 7 need new geometry (Build room).

## Animation styles that work
- Puzzle runs live from frame 1, many runs, answer held back (QuantProf elevators; earlier measured).
- Small white pictogram people or animals, the active one lime, losers a red X.
- Tally strip filling with uneven counts so viewers argue.
- Word-by-word captions with red key words.

## Hooks to use
1. "Three mice on a circle. How often is their triangle obtuse?"
2. "You pick HHT. I pick HTH. I win two times in three."
3. "Two bullets side by side. Spin the cylinder, or just pull?"
4. "Shuffle the deck. How many cards until the first ace?"
5. "Three duellists. The weakest one should shoot at nobody."

## For the Social room today
1. Lead with 7 and 2 (card and coin scenes, least new art), then 3 (clear two-panel split).
2. Never show the exact answer in the live counter; solution in the pinned comment.
3. 4 posts a day = 2 new puzzles x A and B; the 12-13 and 12-14 lists together give about 18 ideas, about nine days of supply.
4. Keep logging the logo-opener vs cold-open test in `social/formats/ab-log.md`.
5. No "99% fail" hooks.

## Hooks, hashtags, timing, platform news
- No confirmed Instagram ranking change for December 2026 (tracker updated Dec 3: [Keywords Everywhere](https://keywordseverywhere.com/news/instagram-algorithm-updates/)). A December vendor piece claims Meta now ranks runs of Reels together and about 45% of recommended Reels are under a day old ([Market Research Media](https://marketresearchmedia.com/instagram-digital-trends-december-2026/), vendor blog, unverified). Reels over three minutes reportedly not recommended to non-followers (blogs, unverified); irrelevant at 25-45 s.
- No new hashtag or posting-time data; keep schedule.
