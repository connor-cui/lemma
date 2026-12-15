# Puzzle backlog (hard quant puzzles, newest at the bottom)

Rules: social/formats/quant-puzzle-reel.md. Voice lines are hook, setup, twist, question (each under ~12 words); the end card line is added by the renderer. None of these repeat quant-puzzles.mjs or social/shelved/. Every answer below was verified with the code shown (script run 2026-12-13).

## 2026-12-13

### 1. frog-last-pad: "The last lily pad"
- Voice: hook "A frog hops around a pond of twelve pads." / setup "It starts on one, and jumps left or right, randomly." / twist "It stops once it has visited every single pad." / question "Which pad is the most likely to be the last?"
- Answer: all eleven other pads are equally likely, 1/11 each.
- Tempting wrong answer: the pad directly opposite the start (it is the farthest, so it must be last).
- Pinned solution: Pick any pad that is not the start. For it to be last, the frog must reach one of its two neighbours first, then walk all the way round the long way to the far side without touching the pad. That is a gambler's-ruin walk on a line, and its probability is 1/(n-1) whichever neighbour pair you pick, so the distance to the start never matters. Every pad is last with probability 1/11.
- Storyboard: ring of 12 lily pads (pictogram frog, white, lime when sitting). Frog hops pad to pad every ~0.35 s; visited pads turn lime and stay lime, unvisited stay dark outline. A run ends when the last pad turns lime; that pad gets a red ring, then the pond resets and a new run starts. Counter: "runs: k, last pad was the opposite one: j of k" is NOT shown (it would feed the wrong answer); instead it shows "last pad this run: #7" and a tally strip of 11 bars that fills with the runs so far (run is chosen by seedOk to leave the bars uneven and the opposite pad neither top nor bottom). Never shows the exact 1/11.
- Scene: NEW `pond`. Spec: 12 pads on a circle (r ~ 330 px) in the scene area, pictogram frog (use the animal-style variant of PERSON, or a simple frog glyph) hopping along the arc with a short parabola; pads turn lime when visited; run list kept as a row of tiny pad numbers under the pond; runs repeat from the question line on, ~6 s each, sped up after run 2. seedOk: first run's last pad is not the opposite pad and not pad 1 next to start; final tally not equal to uniform.
- Verification (exact, Fractions; DP over the visited arc with gambler's-ruin step probabilities, cross-checked by a brute-force Markov enumeration on 6 pads):
```
frog 12 pads: {Fraction(1, 11)} 1          # all 11 pads exactly 1/11, sums to 1
brute n=6: {1: 0.2, 2: 0.2, 3: 0.2, 4: 0.2, 5: 0.2}
```

### 2. prisoners-boxes: "A hundred prisoners, a hundred boxes"
- Voice: hook "A hundred prisoners each get one try at a room." / setup "Inside are a hundred boxes holding their names, shuffled." / twist "Each opens fifty boxes. All must find their own name." / question "With the best plan, what is their chance of freedom?"
- Answer: about 31% (0.3118, exactly 1 - (1/51 + ... + 1/100)).
- Tempting wrong answer: essentially zero (1 in 2^100, or "at most 1/2").
- Pinned solution: Each prisoner opens the box with their own number first, then the box whose number they just read, and so on. The boxes form a random permutation, and following the chain from your number walks around your own cycle, so you find your name within 50 boxes exactly when your cycle has length at most 50. Everyone succeeds iff no cycle is longer than 50. P(a cycle longer than 50) = 1/51 + ... + 1/100 = 0.688, so they free themselves 31.2% of the time. Random guessing would give 1/2^100.
- Storyboard: a row of 10x10 grid of numbered boxes, 100 tiny people queued at the left (only a handful drawn large). One prisoner steps up; the boxes he opens light up in a chain, an arrow drawn from box to box following the number found inside; chain closes (lime) when it returns to his own number within 50 boxes, or turns red at box 50. Counter: "prisoners who found their name: x of 100" for this run, then the next shuffle runs fast, cycle chains drawn in different colours. Final live counter shows a number of successes in `runs` that is not 31 per cent of the displayed runs or 0 (seedOk: runs-displayed count k with successes != round(0.3118k) and not 0).
- Scene: NEW `boxes`. Spec: 100 numbered boxes in a 10x10 grid with a queue of pictogram prisoners (PERSON) on the side; a shuffle animation (numbers swirl) at the start of each run; one prisoner at a time follows the cycle chain with an arrow and a lime/red outcome; runs repeat from the twist line on, sped up. Each run ends at the first failing prisoner (red stop) or all 100 lime (cell flash and "FREE"); counter shows "runs freed: j of k".
- Verification (exact via counting permutations with all cycles <= 50 by a recursive count, brute force on n=8 (all 40320 permutations), plus 200K-run simulation as sanity):
```
prisoners exact: 0.3118278206898048 random strategy 7.888609052210118e-31
n=8 brute 307/840 formula 307/840       # 1 - (1/5+1/6+1/7+1/8), same formula as n=100
sim 0.310355
```

### 3. ticket-queue: "No change at the cinema"
- Voice: hook "Twenty people queue for tickets at five dollars." / setup "Ten hold a five, ten hold a ten." / twist "The till starts empty, and the queue is random." / question "What is the chance nobody ever waits for change?"
- Answer: 1/11.
- Tempting wrong answer: 1/2 (or "about 1/3").
- Pinned solution: Write the queue as a path: five = up, ten = down. Nobody waits iff the path never dips below zero. All C(20,10) paths from 0 back to 0 are equally likely; by the reflection/cycle lemma, exactly 1 in 11 of them never go below zero (a Catalan number: C_10 / C(20,10) = 16796 / 184756 = 1/11). In general with n of each it is 1/(n+1).
- Storyboard: a queue of 20 pictogram people (ten holding a "$5" note, ten "$10"), shuffled at random; the box office on the right with a till drawing (a stack of fivers). Each person steps up in turn: a five adds a note to the till, a ten takes one back as change. If the till is empty when a ten steps up the person flashes red and the run stops ("stuck at person k"); if all 20 are served the whole queue turns lime. Counter: till level plotted as a growing line under the queue and "queues with no waiting: j of k". seedOk: displayed runs j of k with j != k/11 rounded and j != k/2 (e.g. j=0 at k<=6 is fine only when k >= 4).
- Scene: NEW `queue`. Spec: row of 20 PERSON glyphs in a snake across the scene, each with a small "$5"/"$10" tag; a till icon with a note counter; person-by-person advance every ~0.25 s; red stop or lime finish; the till level path drawn live as a line chart below; runs repeat.
- Verification (exact recursion over (fivers left, tens left, till), checked for m=1..11, plus enumeration for m=5 and 500K-run simulation):
```
queue 10+10: 1/11 general 1/(m+1) check [True x11]
enum m=5 42 252 1/6                      # 42 = Catalan(5), 252 = C(10,5)
sim 0.091668 0.09090909090909091
```

None of the three fits an existing scene exactly (dice, ants, stick, coins, plane), so none was added to quant-puzzles.mjs; each needs its new scene built first.

## 2026-12-14

Verified with code run 2026-12-14 (exact Fractions, Gaussian elimination on the absorbing chain / policy equations; simulations are sanity checks only). Not in quant-puzzles.mjs, shelved/ or earlier backlog entries. `prisoners-boxes` from 12-13 is still unbuilt.

### 4. penney-thh: "Heads, heads, heads vs tails, heads, heads"
- Voice: hook "Two penguins bet on one stream of coin flips." / setup "You pick heads, heads, heads. I pick tails, heads, heads." / twist "Whoever's pattern shows up first wins the fish." / question "How often do I beat you? Fair coin, nobody cheats."
- Answer: 7/8 (I win seven times in eight).
- Tempting wrong answer: 1/2 (every three-flip pattern is equally likely, so it is a fair race).
- Pinned solution: HHH can only win if the very first three flips are H H H (probability 1/8). Any T that appears before that lets THH happen: once a T shows up, the next two heads complete THH before HHH could ever finish, because HHH needs three heads in a row with no T in front of them, and the T is already there. So HHH wins only on a start of HHH: 1/8; THH wins 7/8. In general the second player can always pick a pattern that beats the first (Penney's game).
- Storyboard: two penguins on ice floes, left holds a "HHH" sign (white), right holds "THH". A conveyor of coins (H/T) streams across the middle; the last three coins are boxed; when the boxed three match a sign that penguin turns lime and gets a fish, the other gets a red X. Runs repeat, each ~3 s then faster. Counter: "left wins / right wins" would show the tally, so instead show only "flips this run: k" and a strip of small lime/red dots for the runs so far, one per run. seedOk: the visible dot strip must not read exactly 7:1 or 1:1 and must contain at least one HHH win and one THH win.
- Scene: NEW `race` (two pattern signs, a flip conveyor with a sliding 3-coin window, win flash). Can reuse the `coins` coin glyphs.
- Verification (exact absorbing chain on the last two flips, plus brute force and simulation):
```
P(THH before HHH)= 7/8
P(HHT before HTH)= 2/3      # second example, same method
brute n=16 THH wins 54150 HHH wins 8192 undecided 3194 ratio 0.8686   # truncated at 16 flips; undecided runs tend to 7/8 too
sim 0.875786
```

### 5. revolver-spin: "Spin it or pull it"
- Voice: hook "Six chambers, two bullets, side by side." / setup "You pull the trigger once. Click. You live." / twist "Now spin the cylinder first, or just pull again?" / question "Which gives you the better odds of living?"
- Answer: just pull again. Spinning kills you 1/3 of the time; pulling again only 1/4.
- Tempting wrong answer: "it makes no difference" (the chambers are the same either way, so 1/3 both ways).
- Pinned solution: Spinning gives 2 bullets out of 6 chambers: 1/3. Not spinning: the two bullets sit together, so the chamber you just fired was empty and one of the 4 empty chambers; the chamber after it is a bullet only for the one empty chamber that sits right before the bullet pair. That is 1 empty chamber out of 4, so 1/4. Knowing you survived tells you where the empties are.
- Storyboard: a large cylinder (white outline, 6 holes, two red bullets next to each other) shown twice, left and right. Left rotates fast (spin), right clicks one notch. A pictogram person next to each pulls: a bang flashes red or "click" turns the person lime. Runs repeat (cylinder re-randomised, first pull must be a click). Counter: per side only "survived this run" tick dots in a growing row, no ratio. seedOk: the final dot rows must not show equal death counts on both sides, and not death counts in the ratio 4:3 exactly; show k >= 5 runs with the pull side dying at least once.
- Scene: NEW `revolver`. Spec: two cylinders on a split screen, six chambers on a circle, bullet-pair drawn at a random rotation each run, left spins with easing then lands, right advances one chamber; person icon (PERSON) below each; dots row of outcomes.
- Verification (exact enumeration over the 6 rotations, plus simulation):
```
spin die 1/3 pull again die 1/4
sim 0.24989731828334158
```

### 6. three-way-duel: "The weakest shooter should miss on purpose"
- Voice: hook "Three duellists stand in a triangle." / setup "Hit chances: one third, two thirds, and always." / twist "The weakest shoots first, then it goes round." / question "Where should the weakest one aim his first shot?"
- Answer: at nobody, fire into the air (he survives 25/63 ≈ 39.7%, versus 59/189 ≈ 31.2% shooting the best shot).
- Tempting wrong answer: shoot the deadly one (Charlie, who never misses).
- Pinned solution: If A (1/3) kills C, B (2/3) is left and shoots next: A has 1/3 chance to ever win. If A shoots into the air, B must shoot C, the most dangerous, and C shoots B if he survives. Then A shoots first against whoever is left: 2/3 of the time B kills C and A then duels B first (A wins 3/7); 1/3 of the time C survives, kills B, and A gets the first shot at C (1/3). A survives 2/3 x 3/7 + 1/3 x 1/3 = 25/63. Missing on purpose beats a hit.
- Storyboard: three pictogram cowboys (A small and nervous, B, C tall) on a triangle; bullets as dashed lines; the shooter turns lime for the turn, the hit one gets a red X. The run plays round after round with A's first shot always going into the air (dashed line up, no target); survivor turns lime. Counter: only "last one standing: A/B/C" icons as a strip of the runs so far, no tally. seedOk: strip shows all three letters at least once and A does not appear as often as the most frequent winner.
- Scene: NEW `duel`. Spec: triangle of three PERSON glyphs with accuracy labels under them (1/3, 2/3, 1), shooter order highlighted, a shot line drawn to the target or upward for a deliberate miss, a red X on the dead, winner turns lime; runs repeat from the twist line on, ~5 s each then faster; A's strategy is "first shot into the air" the whole time (the caption says so), then everyone shoots the best living rival.
- Verification (exact, policy equations over all three shooters' target choices, B and C at the Nash best responses):
```
A None  B C C B -> A,B,C survive ['25/63', '8/21', '2/9'] [0.3968, 0.381, 0.2222]
A B     B C C B -> A,B,C survive ['50/189', '16/63', '13/27'] [0.2646, 0.254, 0.4815]
A C     B C C B -> A,B,C survive ['59/189', '34/63', '4/27'] [0.3122, 0.5397, 0.1481]
sim A first shot at air {'A': 0.39699666666666666, 'B': 0.38128666666666666, 'C': 0.22171666666666667}
```

None of the three fits an existing scene exactly (dice, ants, stick, coins, plane, queue, pond), so none was added to quant-puzzles.mjs; each needs a new scene.

## 2026-12-15

Verified with code run 2026-12-15 (exact Fractions: enumeration, Gaussian elimination, exact DP; simulations are sanity checks only). New: not in quant-puzzles.mjs, shelved/ or earlier backlog entries. None fits an existing scene exactly (dice, ants, stick, coins, plane, queue, pond, boxes, race), so none was added to quant-puzzles.mjs; each needs a new scene.

### 7. tuesday-boy: "Born on a Tuesday"
- Voice: hook "A mother says she has two children." / setup "At least one is a boy, born on a Tuesday." / twist "Surely the weekday can't change anything, right?" / question "What is the chance that both are boys?"
- Answer: 13/27 (about 48.1%).
- Tempting wrong answer: 1/3 (the classic "at least one boy" answer) or 1/2 (the day is irrelevant).
- Pinned solution: List every (sex, weekday) pair for two kids: 14 x 14 = 196 equally likely families. Families with at least one Tuesday boy: 14 + 14 - 1 = 27. Of those, both are boys in 7 + 7 - 1 = 13 (first is a Tuesday boy with any boy second: 7; second is a Tuesday boy with any boy first: 7; minus the one counted twice). So 13/27. Without the weekday the same count gives 1/3; each extra detail pushes the answer toward 1/2.
- Storyboard: two pictogram kids side by side (sex hidden, "?" above each) over a 14 x 14 grid of tiny cells (rows: first child, columns: second). Live: families are drawn at random, each pops as a pair of little pictograms with a weekday tag; families with a Tuesday boy fly to the right pile and the others fade. Counter shows only "families with a Tuesday boy: k" and a two-colour stack (lime = both boys, grey = not), no ratio. Never shows 13/27 or 1/3. seedOk: the pile after the shown runs is not within 2 families of 13:27 and not of 1:3 split.
- Scene: NEW `family`. Spec: two PERSON glyphs, a grid of 196 cells that light up as families are sampled (~0.15 s each), a pile on the right split lime/grey, a weekday strip Mon-Sun with Tuesday ringed red; starts live from the twist line on.
- Verification (exact enumeration of all 196 families, plus 1M-run simulation):
```
tuesday boy 13/27 0.48148148148148145 no day: 1/3
sim 0.48286113140402015
```

### 8. gambler-100: "The hundred-flip gambler"
- Voice: hook "A gambler starts with ten dollars." / setup "Fair coin, one dollar a flip, win or lose." / twist "He stops at twenty dollars, or at zero." / question "On average, how many flips does the game last?"
- Answer: 100 flips (and he wins exactly half the time: 10 x 10).
- Tempting wrong answer: 20 (he needs about ten steps either way, so "twenty flips").
- Pinned solution: Let E(k) be the expected remaining flips with k dollars, E(0) = E(20) = 0 and E(k) = 1 + (E(k-1) + E(k+1))/2. The solution is E(k) = k(20 - k), so E(10) = 10 x 10 = 100. A walk needs about distance squared steps, not distance: a random walk wanders. He ends at 20 with probability exactly 1/2, but the game is five times longer than "twenty flips".
- Storyboard: a vertical ladder of 21 rungs ($0 to $20) with a pictogram gambler on rung 10; each flip he steps up or down every ~0.1 s, a faint trail of his path draws behind him; at 0 a red X, at 20 lime. A run ends, the trail fades, a new run starts at 5x speed. Counter: "flips this run: n" and a strip of the finished run lengths (numbers). seedOk: no finished run has exactly 100 flips, and the running average of shown runs is not within 90-110 or 15-25; show 3-5 runs with a mix of short (under 40) and long (over 150).
- Scene: NEW `ladder`. Spec: 21 rungs, PERSON glyph moving rung to rung with a short hop, trail polyline, lime/red end flash, finished-run strip along the bottom; runs repeat from the twist line on.
- Verification (exact linear solve over the 21 states, plus 200K-run simulation):
```
gambler E10 100
win prob 1/2
sim mean 99.70714
```

### 9. polya-urn: "The urn that stays fair"
- Voice: hook "An urn holds one red ball and one blue." / setup "Draw one, then return it with another of its colour." / twist "Repeat ninety-eight times, until a hundred balls." / question "What is the chance exactly fifty are red?"
- Answer: 1/99 (about 1.01%). Every red count from 1 to 99 is equally likely.
- Tempting wrong answer: about 8% (the count should pile up near 50, like a bell curve: a fair-coin binomial gives 8.04%).
- Pinned solution: Take any one sequence of draws that ends with r reds and b blues. Its probability is (r-1)! x (b-1)! / 99! (the numerators count the red and blue draws, the denominator is 2 x 3 x ... x 99), which depends only on the counts, so every order is equally likely. Summing the C(98, r-1) orders for r reds gives exactly 1/99 for each r from 1 to 99. Early draws lock in the share: if the first few draws go red, red keeps getting more likely, and the final share is uniform, not centred on 1/2.
- Storyboard: a glass jar with one red and one blue ball; a pictogram kid reaches in, a ball pops out and goes back with a twin; the jar fills up to 100 balls in ~6 s (sped up). Run ends, a ball-share bar (red/blue) is stamped onto a histogram of 99 columns (reds 1-99) and a new run starts at once. Counter: "reds in this jar: r" and the histogram of finished runs, never the exact 1/99. seedOk: shown runs have reds not at exactly 50 more than once, spread wide (at least one under 25 and one over 75).
- Scene: NEW `urn`. Spec: jar with colour-coded balls (up to 100 drawn as dots, packed), PERSON glyph drawing, the twin ball splitting animation, histogram column strip below that grows with runs; runs repeat from the twist line on.
- Verification (exact DP over the red count after each draw, 98 draws; plus 100K-run simulation):
```
polya {Fraction(1, 99)} 99 1 P(50 red) 1/99     # all 99 outcomes exactly 1/99, sums to 1
binomial-style P(exactly 50 red) 0.08039316907795835
sim P50 0.01041 0.010101010101010102
```
