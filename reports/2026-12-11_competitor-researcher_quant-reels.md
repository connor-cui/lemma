# Quant / probability puzzle reels: what the top performers do (2026-12-11)

Brief: study only the really successful short-form quant, probability and brainteaser videos
(about 100K+ views or 5K+ likes) and turn them into guidance for Lemma's "quant interview puzzle"
reel series (`social/formats/quant-puzzle-reel.md`).

**How the data was collected, and its limits.**
- **Instagram:** likes and comments come from `instagram.com/reel/<code>/embed/captioned/`. View
  counts come from Instagram's public `/popular/<topic>/` pages. Puzzle content comes from each
  reel page's alt text and comments.
- **YouTube:** views and durations come from vidIQ.
- **TikTok:** no counts could be read. TikTok pages return nothing to the fetch tool.
- **What I could not do:** watch the videos. This run had no video tooling. Frame-level details
  (exact hook wording, transitions, voice, music) are verified **only for QuantProf**, from the
  Lead's frame study in the format note. For every other example, those fields are inferred from
  captions, comments and third-party summaries, and are marked as such. Section 4 lists the
  frame study still to do.

---

## 1. Summary

1. **Hit-driven, and QuantProf isn't the model.** The biggest wins in this niche are rare
   outliers on accounts whose typical post is small. QuantProf has a 1M-view reel and a 372K-view
   reel, but its last 10 Instagram reels got 50 to 116 likes each, and its 48 recent YouTube
   Shorts have a median of 1,813 views. That makes it a weak model to copy. 3Blue1Brown's puzzle
   Shorts (250K to 840K views every time) and sixforeight (221,883 likes on one puzzle) are the
   real benchmarks.
2. **What the hits share:**
   - a concrete character or object (a ladybug, ant, drunk man, eggs, elevators, a bomb's wires);
   - a short statement that ends in one question with a one-number answer;
   - a tempting wrong answer that splits the comments;
   - sample runs or a "put it to the test" demonstration, rather than a static diagram.
3. **On naming firms:** QuantProf's Shorts that name a firm in the title did not beat its
   unnamed ones (SIG 61, Five Rings 756 and Jump 1,106 views, against a 1,813 median). Firm logos
   add trademark and false-affiliation risk for no lift we can measure. Lemma should test the logo
   opener against a no-logo version rather than assume it helps.

---

## 2. Findings

### 2.1 Correction to the format note (important)

`social/formats/quant-puzzle-reel.md` lists QuantProf's `Df2012OMQ22` as "~20K likes" and
`DgvNPLgs6SW` as "~11K". The embeds today show **108 likes / 5 comments**
([Df2012OMQ22](https://www.instagram.com/reel/Df2012OMQ22/embed/captioned/)) and **67 likes**
([DgvNPLgs6SW](https://www.instagram.com/reel/DgvNPLgs6SW/embed/captioned/)). The YouTube copies
show 1,688 and 61 views
([vidIQ](https://vidiq.com/youtube-stats/channel/@quant_prof/videos/)).

My guess is that the 20K and 11K figures were play counts read in the app, not likes. Either way,
**the newer "UNEXPECTED Quant Interview Question" style that Lemma is copying is not a proven
performer yet.** The verified hits are QuantProf's older reels:

| Reel | Views | Likes | Comments |
|---|---|---|---|
| DL9wf3NMoFx | 372K | 4,995 | 115 |
| DY7JBsusPqo | 1M | 6,984 | 183 |

I could not see DY7JBsusPqo's visual style, so I can't say which style that hit used.

### 2.2 The top performers (at or above the brief's threshold)

Views come from Instagram `/popular/` pages and vidIQ. Likes and comments come from embeds. "n/s"
means not shown or not verifiable.

| # | Account (followers) | Reel / video | Puzzle | Views | Likes | Comments | Answer shown? |
|---|---|---|---|---|---|---|---|
| 1 | @zackdfilms (12M) | [C9vKaa-JJz3](https://www.instagram.com/reel/C9vKaa-JJz3/) | Monty Hall, retold as cutting a bomb's wires (per comments) | 6.4M ([popular](https://www.instagram.com/popular/monty-hall-problem/)) | 258,412 | 3,563 | Yes ("explained") |
| 2 | @michael.dicostanzo | [DSaNDqKDRM2](https://www.instagram.com/reel/DSaNDqKDRM2/) | Birthday paradox, "put to the test" with a real list of birthdays | 1.3M ([popular](https://www.instagram.com/popular/birthday-paradox/)) | 89.5K | 823 | Yes (live test) |
| 3 | @quantprof_dot_org (65K) | [DY7JBsusPqo](https://www.instagram.com/reel/DY7JBsusPqo/) (May 29 2026) | Four elevators, waiting-time probability | 1M ([popular](https://www.instagram.com/popular/quant-interview-question/)) | 6,984 | 183 | No |
| 4 | 3Blue1Brown (8.82M YT) | "The lattice bacteria puzzle", 1:02 | Chip-firing on a grid | 840,756 YT ([vidIQ](https://vidiq.com/youtube-stats/channel/@3blue1brown/videos/)) | n/s | n/s | No |
| 5 | 3Blue1Brown | "Covering 10 points…", 0:39 | Covering points with disks | 840,596 YT | n/s | n/s | No |
| 6 | 3Blue1Brown | "The Phone Number puzzle", 0:44 | n/s | 793,737 YT | IG [Ddtk_sOR3zU](https://www.instagram.com/reel/Ddtk_sOR3zU/embed/captioned/): 155,643 | 388 | No (guess, in line with the series) |
| 7 | 3Blue1Brown | "The ladybug clock puzzle", 1:01 | Random walk on a clock: which number is visited last | 759,839 YT | n/s | n/s | No ([summary](https://summify.io/discover/the-ladybug-clock-puzzle-t3jZ2x/)) |
| 8 | @shetalkswork (78.4K) | [DbQcpExB3JF](https://www.instagram.com/reel/DbQcpExB3JF/) | Random points in a unit circle, expected area (per comments) | 655K ([popular](https://www.instagram.com/popular/quant-interview-question/)) | 13,300 | 89 | Yes (she solves it) |
| 9 | @sixforeightofficial (71K, 19 posts) | [DfYr2AsNwFT](https://www.instagram.com/reel/DfYr2AsNwFT/) "probability part 2" | Ant on a graph, expected steps (Markov chain; answer 10) | 605K | 18,150 | 128 | Yes |
| 10 | @sixforeightofficial | [Df20z7Az79v](https://www.instagram.com/reel/Df20z7Az79v/) "puzzle 3" | Two-egg drop | n/s | **221,883** | **2,612** | Unclear |
| 11 | @andy_math_dot_com (1M) | [CoQJC35pK2c](https://www.instagram.com/reel/CoQJC35pK2c/embed/captioned/) | Birthday paradox explained | 436K | 19,169 | 137 | Yes |
| 12 | @quantprof_dot_org | [DL9wf3NMoFx](https://www.instagram.com/p/DL9wf3NMoFx/embed/captioned/), 22 s | Parity of heads with 12 biased coins | 372K | 4,995 | 115 | No |
| 13 | 3Blue1Brown | "The Sphere Intersection Puzzle", 0:46 | Geometric probability | 366,729 YT | IG [De67cbqsTlu](https://www.instagram.com/reel/De67cbqsTlu/embed/captioned/): 26,504 | 375 | No (guess) |
| 14 | 3Blue1Brown | "The three fruits puzzle", 1:00 | n/s | 275,354 YT | IG [DgYXzgxS9pQ](https://www.instagram.com/reel/DgYXzgxS9pQ/embed/captioned/): 9,636 | 137 | No (guess) |
| 15 | @mrgeemath | [DADyylgufxY](https://www.instagram.com/reel/DADyylgufxY/) | Monty Hall explained | 249K ([popular](https://www.instagram.com/popular/monty-hall-problem/)) | ~9.9K | 94 | Yes |
| 16 | @sixforeightofficial | [DgjlMt7ucRm](https://www.instagram.com/reel/DgjlMt7ucRm/) "puzzle 5" | Drunk man one step from a cliff: chance he falls | n/s | 17,902 | **570** | Unclear |
| 17 | @sixforeightofficial | [De5z-rdN0d1](https://www.instagram.com/reel/De5z-rdN0d1/) "probability part 1" | Bet on HH or HT appearing first | n/s | 11,530 | 65 | Yes ("before watching the rest of the video" in comments) |

Just under the threshold, but useful for contrast:

- **@quant_101**, [DfzfeozRxR2](https://www.instagram.com/reel/DfzfeozRxR2/): three random points on a
  circle, chance the triangle contains the centre. 96.1K views and 2,514 likes **on a 5K-follower
  account**, the best reach-to-followers ratio in the niche.
- **QuantProf's "millennium" question**, [DLXJMWnMcOA](https://www.instagram.com/reel/DLXJMWnMcOA/embed/captioned/):
  99.2K views, 1,407 likes.
- **@drjuliankam**, [DTvC0MqiaPN](https://www.instagram.com/reel/DTvC0MqiaPN/embed/captioned/): 94.6K
  views, 1,830 likes, a "Day 13 of Breaking Into Quant Trading" series.
- **MathVisualProofs**, "Cut a Circle in 99": 142,534 YouTube views at 0:27
  ([vidIQ](https://vidiq.com/youtube-stats/channel/@MathVisualProofs/videos/)). That channel is
  pure Manim and its typical Short gets 4K to 15K views.

**Mass-market "math puzzle" reels are a different audience.** On the
[popular/math-puzzle](https://www.instagram.com/popular/math-puzzle/) page:

- "99% Failed 🤯 Try this": 36.8M views
- a matchstick puzzle from @fractiontricks: 23.5M
- "No Pen 🖊 Use Brain 🧠": 9M

These are arithmetic and IQ bait, not quant puzzles. The patterns are noted in §2.6, but the
audience is not Lemma's.

**YouTube quant Shorts are small.** No quant-interview Short reached the threshold in what I could
see:

- QuantProf: best 3,854 views
  ([vidIQ](https://vidiq.com/youtube-stats/channel/@quant_prof/videos/)).
- Vivek Gupta's "Jane Street" Shorts: about 19K and 21K
  ([search result](https://www.youtube.com/shorts/lp2NiaPaBP0)).
- Quant Guild: its one 100K+ Short is commentary ("Why Top Quant Researchers Return to Linear
  Regression", 126,916), not a puzzle
  ([vidIQ](https://vidiq.com/youtube-stats/channel/@QuantGuild/videos/)).

**On YouTube, the puzzle Shorts that work are 3Blue1Brown's.**

### 2.3 Per-account capture

Verified fields are cited. Anything marked (inferred) comes from captions, alt text or comments,
not from watching the video.

**QuantProf (@quantprof_dot_org, IG 65K / 181 posts; YT @quant_prof 28.8K subscribers)**
- **Hook:** a firm logo card plus the voice line "Can you solve this … interview question?", in
  0 to 2.5 s (format note, from frames).
- **Length:**
  - 372K reel: 22 s.
  - YouTube Shorts: 13 to 38 s, median about 25 s.
- **Animation:**
  - Objects pop in.
  - A blue arrow grows next to the row being read, then a LaTeX label writes on, timed to the
    voice.
  - The question writes on last.
  - Hard cut to a follow card.
  - Few transitions and no camera moves (format note).
- **Caption:** "Can you solve this [Jane Street / HRT / Citadel] quant interview question?" plus 2
  to 4 hashtags (#quant #quantfinance #maths #brainteasers, or #quant #math #coding).
- **Voice and music:** AI voiceover; no music heard (format note).
- **CTA and answer:** an end card, "Follow QuantProf on YouTube…". The answer is never shown.
- **Comments:** answers and arguments. The 1M elevator reel's thread ranges from 0.075 to 100%,
  and one commenter worked out ½ + ½·(11/49)⁴ ≈ 50.13%
  ([reel page](https://www.instagram.com/reel/DY7JBsusPqo/)).
- **Cadence:**
  - YouTube: 48 Shorts from Sep 29 to Dec 9 2026, about 5 a week.
  - Instagram: bursts, with 6 reels from Nov 12 to 17, then nothing until Dec 9
    ([profile](https://www.instagram.com/quantprof_dot_org/)).
- **Hit rate:** on Instagram, 2 of the 12 visible reels topped 2.5K likes (HRT 2,839, Citadel 417).
  The 10 newest got 50 to 116 likes.

**3Blue1Brown puzzle Shorts (YT 8.82M; IG 951K)**
- **What they are:** a monthly series with Peter Winkler and MoMath. Grant Sanderson: puzzles are
  "perhaps the only type of math content where I feel short-form videos are better than
  long-form," and "you don't want the answer spoiled too soon"
  ([3b1b Substack](https://3blue1brown.substack.com/p/on-monthly-puzzles)).
- **Answer:** not shown in the puzzle Short. Solutions came as separate Shorts for January and
  February, then as Patreon posts and longer videos. The ladybug solution video has about 1.0M
  views ([search summary](https://rosetta.to/u/3blue1brown/solution-to-the-ladybug-clock-puzzle)).
- **Length:** 39 s to 1:22 across the 15 Shorts. The puzzle Shorts run 0:39 to 1:02.
- **Animation (ladybug):**
  - Several simulation runs, with "4 clocks with ladybugs moving around" at once
    ([Austin Henley](https://austinhenley.com/blog/ladybugclock.html)).
  - Each visited number turns red, and different numbers finish last in different runs
    ([Summify](https://summify.io/discover/the-ladybug-clock-puzzle-t3jZ2x/)).
- **Structure (inferred from Summify timestamps):**
  - Ladybug: rules about 0:59, question about 1:27, CTA about 1:40.
  - Lattice bacteria: puzzle at 0:26, "behind the puzzles / solution later" at 0:48
    ([Summify](https://summify.io/discover/the-lattice-bacteria-puzzle-d0ai33)).
- **CTA:** join a Zoom discussion with Winkler, solution later. No "comment your answer" ask.
- **Caption:** the puzzle name only, for example "The three fruit puzzle" or "The phone number
  puzzle". No hashtags.
- **Voice and music:** Grant's own calm male voice and Manim visuals. That much is general
  knowledge of the channel and was not checked frame by frame. Music unverified.
- **Cadence:** one puzzle a month. Instagram adds 2 to 3 other reels a week.
- **Hit rate:** every one of the 15 Shorts has 189K+ views.

**sixforeight (@sixforeightofficial, 71K followers on 19 posts)**
- **Mix:** LeetCode walkthroughs plus numbered "puzzle N" and "probability part N" reels
  ([profile](https://www.instagram.com/sixforeightofficial/)).
- **Captions:** bare ("puzzle 3", "probability part 2") with 4 to 5 hashtags (#math #quant
  #puzzle #coding #sixforeight).
- **Visuals (inferred):** alt text describes an egg, an ant, a lightbulb or a crossword grid, plus
  text. That suggests a simple object on screen with text, and possibly animation.
- **Answer:** the probability reels walk through the solution; a comment says "solved this before
  watching the rest of the video". The puzzle reels are unclear.
- **Hit rate:** very uneven, from 369 likes (house robber) to 221,883 (egg drop).

  | Puzzle | Likes | Comments | Comments per like |
  |---|---|---|---|
  | Drunk man at a cliff | 17,902 | 570 | 3.2% |
  | Egg drop | 221,883 | 2,612 | 1.2% |
  | 100 bulbs (everyone answered "10") | 4,001 | 46 | 1.1% |

  The bulb puzzle got the fewest likes because it is too well known.
- **Cadence:** about 1.5 a week (12 posts from Oct 9 to Dec 4).

**shetalkswork (78.4K)**
- **Format:** a face-cam explainer who solves the problem. Comments ask "Why did they partition
  into 6 parts??" and "Plz solve in 10 sec" ([reel page](https://www.instagram.com/reel/DbQcpExB3JF/)).
- **Hook caption:** "Think you have strong problem-solving skills? Try this first."
- **CTA:** "Let me know what other problems you'd like me to solve."
- **Firm name:** only in the hashtag #janestreet.
- **Relevance:** not a format Lemma can copy, since Lemma is faceless.

**Zack D. Films Monty Hall (6.4M)**
- **Framing:** a familiar puzzle retold as a high-stakes scene (cutting a bomb's wires, per the
  comments), not as doors and goats ([reel page](https://www.instagram.com/reel/C9vKaa-JJz3/)).
- **Comments:** 3,563, mostly people arguing ("Its still a 50/50 cuz one is boom and one is not
  boom").
- **Style:** the account is known for 3D-animated narrated shorts. That is general knowledge and
  was not checked frame by frame.

### 2.4 Patterns that separate the top performers

1. **A tempting wrong answer.** The biggest threads come from puzzles whose instant answer is
   wrong or disputed:
   - elevators: answers from 0.075 to 100%;
   - drunk man: "50% because he either falls off or he doesn't";
   - HH vs HT: commenters split;
   - Monty Hall: "still a 50/50".

   A puzzle everyone gets right gets "10." and little else (100 bulbs).
2. **A character or object in a small story,** not bare symbols: ladybug, ant, drunk man, eggs,
   elevators, bomb wires, people's birthdays. 3Blue1Brown names every puzzle after its object
   ("The ladybug clock puzzle").
3. **Show the process running.** 3Blue1Brown shows several random runs side by side. DiCostanzo
   "puts it to the test". sixforeight's Markov reel walks through states. A static grid with
   labels (QuantProf's style) has had one big hit, but is not what the most consistent
   performers do.
4. **One question, one-word answer.** Every hit ends on a single question (a probability, a count,
   or "which would you bet on").
5. **Short, plain captions.** "The X puzzle" or "Can you solve this … question?" Few or no
   hashtags. The topic words (quant, probability, interview) still appear in caption or hashtags
   for search.
6. **Withhold the answer or show it: both work, and they do different jobs.**
   - Withholding (3Blue1Brown, QuantProf) earns comments and a follow-up hook.
   - Solving (sixforeight, shetalkswork, Zack D) earns likes and saves.
   - The proven bridge is a **part 1 / part 2** pair: sixforeight's numbered parts, and
     3Blue1Brown's solution video at about 1.0M.
7. **Volume plus selection.** Every quant account here is hit-driven. Judge the series after 10 or
   more reels, not 2.

### 2.5 Puzzle types that animate best (classics; Lemma writes original variants)

| # | Classic | Why it hooks | Animation idea |
|---|---|---|---|
| 1 | Random walk on a cycle, last vertex visited (ladybug clock) | The answer is surprisingly uniform | Four clocks run at once and visited hours turn red; a tally shows which hour finished last |
| 2 | HH vs HT race | Intuition says they are equal | Two coin strips flip side by side; a "flips until done" counter and a running average for each |
| 3 | Two-egg drop | The binary-search instinct is wrong | A building with a floor counter; an egg falls, cracks or bounces, and the "drops used" counter rises |
| 4 | Gambler at a cliff edge (step toward or away) | "50/50" trap | A walker on a number line with the cliff at 0; ghost paths fan out, and some fall |
| 5 | Ant on a cube (or square), expected steps | Feels like 3 | A rotating wireframe cube; the ant leaves a fading trail and a step counter ticks |
| 6 | Three random points on a circle contain the centre | Bonus: 4 points | Triangles flash in, green if they hold the centre and red if not; a live ratio counter |
| 7 | Broken stick forms a triangle | People guess 1/2 | A stick snaps at two random points and the pieces try to swing together; ✓ or ✗ tally |
| 8 | Sum of uniforms until it passes 1 (answer e) | e appears out of nowhere | A bar fills with random segments until it overflows; the running average of draws converges |
| 9 | Birthday paradox (or shared-locker variant) | "23 is too small" | People pop onto a 365-dot calendar; a collision flashes and the n counter freezes |
| 10 | Monty Hall with 10 doors | Switching feels pointless | Doors open in a LaggedStart sweep, one stays shut, and the "switch" win rate climbs |
| 11 | Coupon collector (stickers in packs) | Expected 14.7 for 6 types feels high | Packs tear open and stickers fly into an album grid; a pack counter runs |
| 12 | Gambler's ruin between 0 and N | A fair game, but ruin odds are skewed by bankroll | A token on a ladder with coin flips driving it; two absorbing ends light up |
| 13 | 100 prisoners and boxes (loop strategy) | 31% seems impossible | Boxes open and arrows chain into a coloured cycle; the longest-cycle counter |
| 14 | Hat-check derangement (approaches 1/e) | Doesn't depend on n | Hats shuffle back to people; fixed points glow; the "nobody gets theirs" ratio converges |
| 15 | Two friends meet within 15 min | Area model surprise | A unit square; random (x, y) dots fall, and the band shades green as hits accumulate |
| 16 | Airplane seat (first passenger lost) | The answer is exactly 1/2 | Seats fill one by one with displaced passengers; the last seat lights up |
| 17 | 100 lockers / bulbs toggled | Perfect squares (well known, so use a twist) | Pass-by-pass toggling with a sweeping highlight; the survivors glow |
| 18 | Roll until a 6, given every roll was even: expected rolls | The famous trap (answer 1.5, not 3) | Dice roll in rows; rejected runs fade to grey, and a conditional average counter |
| 19 | Pólya urn | Rich get richer, yet the long-run fraction is uniform | Balls drop into an urn; a colour bar per run; many runs collapse into a flat histogram |
| 20 | Random chord longer than the triangle side (Bertrand) | Three "correct" answers | A split screen of three chord methods with different densities and three different counters |
| 21 | Expected flips to the first HH (6) vs HT (4) | Pairs with #2 for a part 2 | A flip strip with a "reset" flash when a T breaks the HH run |

### 2.6 Transition and animation vocabulary to copy

**Manim primitives.** These are documented in the
[Manim reference](https://docs.manim.community/en/stable/reference_index/animations.html):

| Primitive | Use |
|---|---|
| `Write` / `AddTextWordByWord` | The question and labels write on |
| `GrowArrow` / `GrowFromCenter` | Pointers and objects appearing |
| `LaggedStart` | Staggered pop-ins for a grid of coins, doors or people (the "many things arrive" beat) |
| `Indicate` / `Circumscribe` / `Flash` / `Wiggle` | Highlight the object the voice is naming |
| `MoveAlongPath` | Walkers, ants, ladybugs |
| `ReplacementTransform` / `TransformMatchingTex` / `FadeTransform` | Morph an object into the next scene's object (a match cut), or a setup into its equation |
| `ChangingDecimal` / `ChangeDecimalToValue` | Live counters and running averages, the single most "interactive-feeling" device |
| `ChangeSpeed` | Fast-forward through many runs, then slow down for the last one |
| `Succession` / `AnimationGroup` | Run several simulations at once |

**Editing moves between scenes.** These come from the examples above. Prior research also found
that a visual change every few seconds helps retention
(`reports/2026-11-25_competitor-researcher_reels-craft.md`, Metricool).
- **Zoom-through:** push the camera into an object (a coin, a door) to start the next scene.
- **Split into N panels:** "here's one run… here are four more" (3Blue1Brown ladybug).
- **Fast-forward:** many runs at 4x with a counter, then normal speed for the decisive one.
- **Freeze plus question:** stop the simulation at the key moment ("which number is last?") and
  write the question.
- **Slide-off and sweep-in:** the old scene exits up while the new one enters from the side (the
  owner's chosen opener already uses this).
- **Hard cut on the final word:** to the end card (QuantProf).

### 2.7 Hook and CTA templates

**Hooks.** These are the first 1 to 2 seconds. On-screen text and voice say the same thing.
- **Name the object:** "The ladybug clock puzzle." Start straight in the scene, as 3Blue1Brown's
  titles do. For example: *"A frog sits on a pentagon…"*
- **Challenge:** "Can you solve this quant interview question?" (QuantProf). "Think you have
  strong problem-solving skills? Try this first." (shetalkswork).
- **Bet:** "Heads-heads or heads-tails: which would you bet on?" Modelled on sixforeight's HH/HT
  reel; the wording is mine.
- **Trap:** "Most people say 50%. Watch." This is a guess-template, based on the cliff and Monty
  Hall comment threads.
- **Test:** "Putting [X] to the test…" (DiCostanzo, 1.3M).
- **Avoid:** "99% fail" and IQ-test bait. It works for the mass-market accounts in §2.2, but it
  is a different audience and close to Meta's engagement-bait line (§2.9).

**CTAs.**
- "Type your answer. Solution in the pinned comment." This asks for an answer, not for a reaction.
- "Part 2 (the solution) tomorrow. Follow so you don't miss it." This uses the part 1 / part 2
  pattern.
- 3Blue1Brown style: no ask at all, just the puzzle name and "solution later". This works when the
  puzzle itself provokes comments.
- QuantProf style: "Follow … for more [quant] questions!" end card.

### 2.8 Ideal length
- **Answer withheld:** about 22 to 45 s.
  - QuantProf's 372K hit is 22 s, and its Shorts have a median of about 25 s.
  - 3Blue1Brown's pose-only Shorts run 39 to 62 s.
  - MathVisualProofs' best Short is 27 s.
- **With simulations:** budget about 35 to 50 s, so 2 to 4 runs fit before the question.
- **Shorter isn't penalised:** prior research (Buffer, 2.7M Reels) found that under 90 s was about
  neutral for reach, so nothing pushes us longer (`reports/2026-11-25_competitor-researcher_reels-craft.md`).

### 2.9 Risks
- **Naming firms or showing logos.**
  - QuantProf captions puzzles as "[Firm] quant interview question". Lemma's puzzles are
    originals, so that claim would be false. The format note already forbids it.
  - Logos on screen suggest affiliation more strongly than a text mention. This is my judgement,
    not legal advice.
  - The data gives no reason to accept the risk. QuantProf's firm-titled YouTube Shorts did not
    beat its median of 1,813 views (SIG 61, Five Rings 756, Jump 1,106, Radix 1,289, IMC 1,427,
    DRW 1,501, Akuna 1,442) ([vidIQ](https://vidiq.com/youtube-stats/channel/@quant_prof/videos/)).
  - On Instagram the Jane Street reel did best, but the sample is tiny.
- **Engagement bait.** Meta reduces distribution of "posts that explicitly request engagement"
  for no real purpose
  ([Meta transparency](https://transparency.meta.com/features/approach-to-ranking/content-distribution-guidelines/engagement-bait/)).
  - The page is written for Facebook. Meta's
    [problematic-content page](https://transparency.meta.com/enforcement/taking-action/lowering-distribution-of-problematic-content/)
    covers Facebook and Instagram.
  - Asking for a puzzle answer is a genuine call to action. "Comment YES if…" or "99% fail" is
    riskier.
- **Ambiguous wording.** The elevator thread's arguments drove comments, but a badly posed puzzle
  invites "the question is wrong" replies. Have QA check every variant for one correct answer, and
  pin it.
- **Originality and AI labels.** The earlier reels-craft report covers Instagram's originality rule
  (2026-04-30) and the AI-profile label (2026-08-31). Original puzzles plus our own renders are
  fine. Don't lift QuantProf's exact problems or visuals.
- **Hit-driven variance.** Most posts will be small. Don't change direction after 2 or 3 reels.

---

## 3. Recommendations

| Item | Copy / beat / ignore | Reason |
|---|---|---|
| Show sample runs and live counters (several panels, fast-forward, `ChangingDecimal`) | **Copy** | It is what the most consistent performer (3Blue1Brown, 250K+ every time) does, and it answers the owner's "more transitions" note |
| Name the puzzle after its object ("The ___ puzzle") and put a character in it | **Copy** | Every 3Blue1Brown title and every sixforeight hit uses a concrete object |
| Pick puzzles with a tempting wrong answer (§2.5 #2, 3, 4, 7, 18) | **Copy** | The comment-heavy reels are the disputed ones; the well-known bulb puzzle stalled |
| Withhold the answer, pin it, and post a part 2 solution reel for any reel that takes off | **Copy** | Grant's stated reason plus sixforeight's part 1 / part 2 pattern; 3Blue1Brown's ladybug solution reached about 1.0M |
| QuantProf's static row-by-row look | **Beat** | Its newer reels using this look get 50 to 116 likes; add motion and simulations instead |
| Firm-logo opener | **Ignore, or A/B it first** | No measured lift for firm names, and real trademark risk. If the owner keeps it, run it as a Trial Reel against a text-only opener ("The kind of puzzle quant firms ask") |
| "99% fail" and IQ bait | **Ignore** | Different audience, and near Meta's engagement-bait line |
| Face-cam solving (shetalkswork) | **Ignore** | Lemma is faceless |
| Length 25 to 45 s | **Copy** | Matches every verified hit in the niche |

## 4. Gaps and next steps
- **Frame study.** I could not watch any video. The Lead, who has shell access, could pull
  frames from these with yt-dlp and ffmpeg:
  - Instagram: DY7JBsusPqo, Df20z7Az79v, DfYr2AsNwFT, DgjlMt7ucRm, C9vKaa-JJz3
  - 3Blue1Brown YouTube: the ladybug clock and phone-number Shorts

  That would confirm the hook lines, transition counts per second, voice and music for the top
  examples.
- **TikTok:** view counts for quant TikTok accounts (@quantbrainteasers, @quantquestions.io) are
  unverified.
- **Unknowns:** what the 3Blue1Brown "phone number puzzle" is, and whether sixforeight's puzzle
  reels show the answer.
