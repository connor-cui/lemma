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
