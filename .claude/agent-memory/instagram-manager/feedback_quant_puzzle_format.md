---
name: feedback-quant-puzzle-format
description: Owner's approved quant-puzzle reel format (2026-12-11): firm-logo intro, rolling simulation, lime header, red-box captions, deep AI voice, Lemma end card; spec in social/formats/quant-puzzle-reel.md
metadata:
  type: feedback
---

Owner asked (2026-12-11) to memorize this post format. The full spec, the research behind it and the
critic's values are in `social/formats/quant-puzzle-reel.md`; read it before drafting one. The
first one is `social/drafts/dice-multiple-of-6/` (v3), made by `social/scripts/quant-reel.mjs`, with
the voice from `social/scripts/tts.py`.

**Why:** it copies QuantProf's quant-interview reels (the 12-coin reel the owner sent: 372K plays,
5K likes; their elevator reel: about 1M plays). The research (reports/2026-12-11_competitor-researcher_quant-reels.md)
says the hits show the puzzle running on screen, and the owner wants more transitions and an
interactive feel.

**How to apply, beat by beat (25-45 s, 1080x1920, pure black):**
1. 0-3 s logo intro (owner's call): Jane Street card pops in, slides up as HRT sweeps in from the right,
   then Susquehanna from the left; "The kind of puzzle quant firms ask" plus a small "Not affiliated
   with or endorsed by these firms." Voice: "Can you solve this quant interview puzzle?" Never call an
   original puzzle a firm's real question.
2. Fixed header: lime #b8f03a bold italic "Quant Interview Question", "#N. <name>" under it.
3. Objects pop in and move (dice tumble). Each row: grey arrow grows, LaTeX label writes on, and the row
   being read gets a lime outline and lime arrow, timed to its voice line.
4. During the question the puzzle runs as a live simulation (re-rolls with real odds, a counter).
5. Word-by-word captions synced to the voice, one red #e5484d box per run of key words; captions and
   the "@lemma_math_prep · leave your answer below" footer stay above IG's bottom 420 px.
6. End card: the real Lemma mark (cream right triangle on the #1b1d22 tile) with a white border, and
   "Leave your answers in the comments below", spoken and shown word by word.
- Voice: deep, edge-tts en-US-ChristopherNeural at -4Hz; problem lines 6% faster (+6%), hook and ending normal. Music: music.mjs calm, low under the voice.
- Answer only in the pinned comment. Original puzzles that can be simulated; pick from the
  research's list of 21 puzzles that animate well.
- Posting (owner, 2026-12-11): make both versions of every puzzle, A = logo opener and B = cold open
  (`--cold`), and post both. Lemma keeps posting every day. When unsure between two versions of
  anything, post both the same day, a few hours apart, with different captions. When Trial Reels are
  available, post both as Trial Reels. Log every post in social/formats/ab-log.md.
- Before posting: turn on Instagram's AI label (Dec 2 2026 rule: unlabeled realistic AI audio gets no recommendations). Reference accounts, ranking signals and the ranked elevation checklist are in the format doc (sections added 2026-12-11).
