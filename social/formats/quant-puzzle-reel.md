# Format: quant puzzle reel (studied 2026-12-11)

> **Standard look (owner, 2026-12-12 night; overrides the intro/end details below):**
> - Intro and cover: black; "Quant Interview Question" in Computer Modern serif (KaTeX_Main, bold) on two lines; ONE big white firm logo (Jane Street or HRT only, one per reel, alternating by puzzle number unless the puzzle sets `firm`); a serif topic line under it, e.g. "Probability #24" (`topic`, else by scene). Small "Not affiliated with or endorsed by <firm>." line.
> - Puzzle: hard, genuinely interesting quant problems, drawn with white pictogram people or animals (the `PERSON` shape in quant-scenes.mjs), arrows and LaTeX-style math; lime header, word-by-word captions with red key words, live run and counter, AI voice: unchanged.
> - End card: Lemma logo; the voice says "Leave your answers below, and visit Lemma Math to practice"; then "Lemma Math" and lemma.math-prep.workers.dev.
> - Cover: the intro page (no captions), used for both A and B. 2 posts a day (9 am ET popular repeat, 9 pm ET experiment), hard puzzles only.
> - Never repost another account's reel; copy the look and tell our own puzzle.

> **Quant-only (owner, 2026-12-12):** Instagram posts ONLY this animated quant puzzle reel format (A and B). AMC challenge reels and carousels are ditched; the ones that were queued moved to social/shelved/amc/. Post volume comes from making more new quant puzzles every day.


Reference: instagram.com/p/DL9wf3NMoFx/ by @quantprof_dot_org, July 11 2025. 22 s, 1080x1920,
about 5K likes and 115 comments (most comments are people posting an answer: the format's goal).
Caption: "Can you solve this Jane Street quant interview question?" plus a follow-us line and
#quantfinance #quant. Audio is "Original audio": an AI voiceover reading the problem.

## The beats (seconds)
| t | On screen |
|---|---|
| 0-2.5 | Firm logo card (theirs: Jane Street) on pure black, top third. Voice: "Can you solve this ... interview question?" |
| 2.5-3.5 | Logo cuts away; 12 coin photos pop in as a 4x3 grid on the left. |
| 4-17 | One row at a time: a small blue arrow draws in to the right of the row, then a LaTeX label writes on left to right ("P(H) = 1/2", "1/3", "1/5", "1/9"). Each row gets about 3 s, timed to the voice reading it. Earlier labels stay. |
| 17.5-20 | The question writes on under the grid, in white serif LaTeX text: "What is the probability that the total number of heads is odd?" |
| 20.5-22.4 | Hard cut to the follow card: "Follow QuantProf on YouTube for more quant interview questions!" with a YouTube logo. |

## Look
- Pure black background, Manim / 3Blue1Brown look: white Computer Modern style serif math,
  one accent (sky blue arrows), green for the channel name on the end card.
- Objects are real looking (photo coins), small, left-aligned in the top half; lots of empty black.
- Animation vocabulary: pop in, arrow grows, text "writes on" left to right. No camera moves, no music
  heard in the frames; the voice carries it.
- The answer is never shown. The trick (one fair coin makes the parity exactly 1/2) is left for
  the comments, which is why the comments section fills up with answers.

## What actually performs (research 2026-12-11)
Full report: reports/2026-12-11_competitor-researcher_quant-reels.md. Correction: the 20.5K / 11K
numbers first noted below are PLAYS from the reels grid, not likes (those reels got 108 and 67 likes).
QuantProf's proven hits are older: four elevators (reel/DY7JBsusPqo, ~1M plays, 7K likes) and the
12-coin parity reel above (372K plays, 5K likes). Steadier models: 3Blue1Brown's puzzle Shorts
(250K-840K views each, 39-62 s, several random runs side by side, answer held back) and
@sixforeightofficial (egg drop: 222K likes, 2.6K comments).
- The hits show the puzzle RUNNING, from the first frame: the elevator reel's four elevators move
  randomly the whole time (frame study 2026-12-11); 3B1B shows simulations. A static diagram is weaker.
- A concrete object or character, one question, a one-number answer, and a tempting wrong answer
  that splits the comments.
- Captions in short 2-4 word chunks (the elevator reel: white box, one purple key word).
- 25-45 s. Ends on "Leave your answers in comments."
- Firm names showed no lift on QuantProf's Shorts; test the logo opener against a text-only version.
- Avoid engagement-bait hooks ("99% fail"); Meta demotes them.

## QuantProf's newer reels (studied 2026-12-11: reel/Df2012OMQ22 28 s, reel/DgvNPLgs6SW 38 s; ~20K and ~11K plays, about 100 likes each)
- Fixed header the whole time: "UNEXPECTED Quant Interview Question" in bold italic lime/yellow-green
  with skull emojis, and a small white subtitle "#1015. <puzzle name>" (they number their puzzles).
- Word-by-word captions under the scene, timed to the voice, bold white sans; one or two key words
  per line sit in a red box ("players", "clockwise", "survives").
- Simple white icons (stick figures) or objects; the one being talked about turns lime green; eliminated
  ones get a red X. Arrows and LaTeX equations write on as the voice explains (Manim look).
- Small footer: "Full video solutions [YouTube] @quant_prof". End card: their green square logo
  with "Visit quantprof.org for more!".
- Lengths 22-38 s; the question is the last line; no answer.

## How Lemma uses it
- Same beats, original problems with the same flavour: one elegant trick, a short setup that
  reads well aloud, an answer people can type in one word (a fraction).
- Opening (owner, 2026-12-11): Jane Street logo card pops in, slides up as the HRT card sweeps in from
  the right, then the Susquehanna card from the left; "The kind of puzzle quant firms ask" writes on,
  with a small "Not affiliated with or endorsed by these firms." Then a zoom-out cut to the puzzle.
  Logos are the Wikimedia Commons files in social/brand/firms/. Never caption an original puzzle as
  a specific firm's actual interview question.
- Then the newer QuantProf style: lime italic "Quant Interview Question" header with "#N. <name>",
  objects pop in, the row being read gets a lime outline, blue arrow + LaTeX label write on,
  word-by-word captions with red keyword boxes, footer "@lemma_math_prep · answer in the pinned
  comment", end card with a lime Lemma mark and "Follow @lemma_math_prep for more!".
- Voice (owner wants it deep): edge-tts en-US-ChristopherNeural at pitch -4Hz; the lines that lay out
  the problem (between the hook and the closing line) are read 6% faster, ever so slightly (owner,
  2026-12-11), while the hook and the ending stay at normal speed; made by
  social/scripts/tts.py, which also saves word timings; the whole cut is timed from them.
  Answer goes in the pinned comment, as with the AMC reels.
- The puzzle runs on screen: the dice tumble when they land, and during the question they keep
  re-rolling with their real odds while a counter shows the total and "x of n rolls" hit a multiple
  of 6. Pick puzzles that can be simulated like this.
- Scenes beyond dice (owner, 2026-12-12: "make more than just the dice problem ... prioritize growing
  the account and maintaining the quant problem challenge structure"): `ants` (ants walk the edges of a
  triangle or square; a crash flashes red, a clean run turns lime; "safe in x of k runs"), `stick` (two
  random cuts, pieces stacked against a half-length line, the triangle drawn when it works), `coins`
  (flips until HH, each try listed). Every scene keeps the same frame: logo intro or cold open, lime
  header, red-key captions, live counter, Lemma end card, answer only in the pinned comment. The live
  run is chosen (`seedOk`) to look typical and never to show the answer outright (for example the
  coin run never shows a try of exactly 6 flips).
- Volume (owner, 2026-12-15, latest): 2 posts a day, 12 hours apart so each can collect impressions: 9 am ET
  a refined repeat of a popular reel (see `social/repeats.md`), 9 pm ET an experiment. No AMC posts.
- Puzzle choice and hooks (2026-12-26, after six coin and penguin variants in a row stalled near 150
  views): experiments need characters on screen acting out a story with stakes (people boarding or
  queueing, ants, a frog), at most one coin, dice or penguin-pattern puzzle a week, and a first line a
  stranger understands without having seen an earlier reel. Full rules in `social/repeats.md`.
- Opening (2026-12-31, owner's hook and format guidelines): new reels open cold with a hook written
  for the puzzle, a mid-reel line naming the tempting wrong answer, 20-35 s. The logo intro is now
  opt-in (`"opening": "logo"` in post.json). Details in `social/repeats.md`.
- Every puzzle names its tempting wrong answer; the caption adds "Send this to the friend who'd say
  <wrong answer>." (sends are Meta's strongest signal for reaching non-followers).
- Covers: ChatGPT makes the photoreal object art (social/formats/chatgpt-assist.md), Claude puts the
  lime header, "#N. <name>" and a short question with a red key on top (social/scripts/quant-cover.mjs).
  A and B share the cover so the A/B test only compares the opener. Captions then say "AI voiceover
  and visuals".
- Colour and spacing follow reports/2026-12-11_visual-critic_quant-reel.md: grey arrows (lime only on
  the row being read), one red keyword box per run of key words, footer and captions above IG's bottom
  420 px, \dfrac labels at 46 px. End card: the real Lemma mark (cream right triangle on the ink tile)
  with a white border, and "Leave your answers in the comments below", spoken and shown.
- Renderer: social/scripts/quant-reel.mjs (puzzles in quant-puzzles.mjs, scenes in quant-scenes.mjs;
  drafts go to social/drafts/<id>/; `--preview` renders only the check frames).

## Before posting: the AI label (required)
Instagram, Dec 2 2026 (creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content,
checked by the Lead): unlabeled realistic AI content, including realistic-sounding AI audio, is not
recommended until it is labeled, and repeat offenders can lose recommendations for the whole profile.
The label itself is not penalized; clearly stylized animation needs no label. Our animation is fine;
the edge-tts voice needs the label. Turn on the AI label every time (in the app; for the API publisher,
confirm the field before relying on it), or have the owner record the voice.
Checked 2026-12-26: plane-seats r3 (a hit), broken-stick r3 and penney-hht show no "AI info" on their
public pages.
Account Status in the app ("Content that can't be recommended") shows whether any reel was held back.

## What Instagram promotes (from Meta's own ranking pages; reports/2026-12-11_competitor-researcher_reel-growth.md)
Scored: skips within the first 2 s, watch-through compared with same-length reels, sends/shares, comments,
follows from the reel, sound-on viewing, saves (Explore and Search). Not recommended: reposted or
unoriginal content, engagement bait ("99% fail"), coordinated comment pods. Myths: "sends are worth 3-5x
a like", "the first hour decides everything". Trial Reels need roughly 200-1,000 followers.

## Elevating each post (ranked; test by alternating versions over at least 4 posts each)
1. AI label on (see above).
2. Puzzle on screen and moving from frame 0; research suggests cutting the logo opener to under 1 s
   or dropping it (owner's call: logos stay until the owner decides; A/B it).
3. A concrete object and a tempting wrong answer that splits the comments.
4. A specific send prompt in the last 3 s, spoken and shown ("Send this to the friend who'd say 1/2").
5. 20-35 s, ending on the open question and looping back to frame 0.
6. Pin the answer; post a part 2 solution 24-48 h later (carousel or reel).
7. Reply to every comment in the first hour, with a hint, not the answer.
8. Custom cover: puzzle name plus the object, inside the central 3:4.
9. Voice plus a quiet original music bed; 3-5 niche hashtags (#probability #quant #mathpuzzle
   #brainteaser #AMC); 3-5 reels a week at fixed times; collabs with school math and quant clubs.

## Reference accounts (look at these when choosing and making problems)
| Account | Why look | Best post |
|---|---|---|
| 3Blue1Brown (@3blue1brown, 951K IG) | Problem choice; simulations running; "The ___ puzzle" titles; answer held back | Phone-number puzzle: 155K likes IG, 794K YT views |
| @sixforeightofficial (71K) | Quant puzzles that explode in comments | Egg drop: 222K likes, 2.6K comments |
| @quantprof_dot_org (65K) | Direct format model (beats), plus a warning: newest reels get ~100 likes | Four elevators: 1M views |
| @animathions_ (52.6K) | Visual proofs | 911K-view proof |
| @mathsy.io (175K) | Probability as geometry; caption keywords for search | "Why do we multiply probabilities?": 823K views |
| @gravityassistus (514K) | "Not your regular ___"; problems where the shortcut fails | 3-4-5 triangle: 6M views, 3,801 comments |
| @the.puzzleparlor (7.5K) | Proof a small account can hit 1M: "one is lying", answer pinned | Ruby necklace case: 1M views |
| @explained.by.vara (254K) | Famous riddles retold; part-2 solution model | Three Gods riddle: 2.5M views |
| @michael.dicostanzo (528K) | "Putting it to the test": live counters | Birthday paradox test: 1.3M views |
| MindYourDecisions (YT 3.28M) | "Wall Street interview puzzle" framing without naming a firm | 437K views |
| TED-Ed riddles (YT 23M) | Proven riddle structures (hats, bridges, liars); write original variants | Prisoner hat riddle: ~36M plays |
| @mathswithmuza (410K) | Famous results animated cleanly | Euler's identity: 5.7M views |
| @shetalkswork (78.4K) | Quant interview hook copy | Random points in a circle: 655K |
Contrasts (don't copy): @dedicated_distraction (13M views, 0.1% likes per view: reach without our
audience), @geometryriddles (bare "Geometry puzzle" captions: views without a following).
Puzzle types that drew the most engagement: "one of them is lying" logic cases, pick-one choices,
classic paradoxes retold as a story, geometry where the obvious shortcut fails.

## A/B test: logo opener vs cold open (owner chose to test both, 2026-12-11)
- A = logo opener (`node social/scripts/quant-reel.mjs <id>` → reel.mp4).
  B = cold open (`--cold` → reel-cold.mp4): no logos; the objects are on screen and moving from frame 0
  while the hook is spoken.
- Retired 2026-12-15 (now one version per puzzle). Owner's rule (2026-12-11, replaces "alternate by puzzle"): post BOTH versions of every puzzle, and
  keep Lemma posting every day (at least one post a day). Whenever we're unsure between two versions
  (opener, hook, cover, length), post both on the same day, a few hours apart (first one at the day's
  slot or earlier, second at the next good slot), with different captions (the publisher skips an
  exact-duplicate caption). If Trial Reels are available, post both versions as Trial Reels instead.
  AI voiceover noted in the caption; AI label on in the app where it can be set.
  First pair: 2026-12-11, A at 12 pm ET, B at 4 pm ET.
  Risk to watch: Instagram can treat a second cut of the same puzzle as a repost; if B's reach is far
  below A's on the same puzzle, tell the owner.
- Compare per version from Insights: 3-second view rate / skip rate, average watch time as % of length,
  sends per reach, comments per reach, follows. Decide after 8 posts; the winner becomes the default.
- Trial Reels (once the account has about 200-1,000 followers) can run A and B on the same puzzle to
  non-followers; switch to that when eligible.
- Results log: social/formats/ab-log.md (one row per post: date, puzzle, version, reach, 3-s rate,
  avg watch %, sends, comments, follows).
