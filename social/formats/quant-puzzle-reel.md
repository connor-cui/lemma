# Format: quant puzzle reel (studied 2026-12-11)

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
- Colour and spacing follow reports/2026-12-11_visual-critic_quant-reel.md: grey arrows (lime only on
  the row being read), one red keyword box per run of key words, footer and captions above IG's bottom
  420 px, \dfrac labels at 46 px. End card: the real Lemma mark (cream right triangle on the ink tile)
  with a white border, and "Leave your answers in the comments below", spoken and shown.
- Renderer: social/scripts/quant-reel.mjs (puzzles are defined at the top; drafts go to social/drafts/<id>/).
