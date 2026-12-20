# Weekly research scan, 2026-12-20

Evidence limits: two web searches (standard mode) for puzzle reels/Shorts and one for Instagram ranking returned no per-reel
view counts. instagram.com and TikTok/YouTube counts are not reachable from this run. Nothing below is a view count I could see.
Our own counts are unchanged from `social/repeats.md` (read 2026-12-15; not re-read this week).

## (a) Reels/Shorts that took off
None verified this week. No link with a visible view count was found for hard probability, EV or logic puzzle reels.
Sources that came back and why they don't qualify:
- [3Blue1Brown puzzles page](https://www.3blue1brown.com/?topic=puzzles): long-form videos, no Short counts shown.
- [Jane Street puzzles](https://www.janestreet.com/puzzles/): monthly text puzzles, no reel metrics.
- Older still-valid figures (from the 2026-12-11 report, not re-verified): QuantProf elevators ~1M plays, 12-coin parity 372K.
Next step if a human has a logged-in browser: read the QuantProf and 3B1B Shorts tabs and add counts to `social/insights.md`.

## (b) Six new puzzle ideas
Checked against quant-puzzles.mjs ids, puzzle-backlog.md (#1-9), insights.md idea lists and social/shelved/. Numbers computed this run in Python.

1. **ballot-60-40**: candidate A gets 60 votes, B gets 40, counted in random order. Chance A is ahead the whole count? Answer 1/5 ((a-b)/(a+b)). Wrong: "about 90%, A has a big lead". Storyboard: penguins in line drop votes in two buckets, a tally bar flips sides whenever B catches up.
2. **birthday-line**: people join a line one by one until someone shares a birthday with anyone ahead. Which position is most likely to be the one that ends it? Answer 20 (P=3.2%, computed), not 23. Wrong: 23 (the famous 50% number). Storyboard: little people with cake icons file into a room, a cake flashes on a match.
3. **longest-streak-100**: flip 100 coins; expected longest run of one side? Answer about 6.0 (5.99 exact). Wrong: 3 or 4. Storyboard: a row of 100 coin pips flips left to right, the longest run lights up lime and the counter updates per trial.
4. **st-petersburg**: a rabbit flips until tails, paid 2^n. Fair price? Infinite expected value, yet a casino capped at 2^30 is worth only $16 (30*0.5+1, computed). Wrong: "any price, it is infinite". Storyboard: rabbit stacks carrots doubling each heads, pile tower collapses on tails.
5. **walk-home-3d**: a bird random-walks on a 3D grid; chance it ever returns to its start? About 34% (Polya constant 0.3405, recalled, not recomputed). In 1D/2D it is 100%. Wrong: "certain, it always comes back". Storyboard: bird hops on a grid, trail glows, returning tallies per run. Needs a 3D-ish scene (cube projection).
6. **random-chord**: pick a random chord of a circle; chance it is longer than the side of the inscribed triangle? Answer depends on how you pick: 1/3, 1/2 or 1/4 (Bertrand). Hook: "three fair methods, three answers". Wrong: the method does not matter. Risk: ambiguous for a one-number tally; best as a "which method" poll. Storyboard: three chord-drawing animations side by side.

## (c) Five repeat hooks (new wording, same puzzle and answer)
- coin-hhhh: "Four heads in a row is rarer than you think. Guess the wait."
- plane-seats: "One lost ticket, one confused passenger, one seat left."
- broken-stick: "Snap it twice. Does a triangle survive?"
- ants-square: "Four ants, four corners, zero collisions?"
- nine-or-ten: "Three dice, two sums, one is the better bet."

## (d) Instagram ranking
No confirmed change for December 2026 ([SocialPilot guide](https://www.socialpilot.co/blog/instagram-reels-algorithm), [Keywords Everywhere](https://keywordseverywhere.com/news/instagram-algorithm-updates/)). Last notable items: "Your Algorithm" topic controls (Reels Dec 2025, Explore Apr 2026, Feed Jun 2026) and the April 2026 originality crackdown. Third-party blogs, not Meta posts. Reported order: watch time/completion, then sends per reach, then likes.
