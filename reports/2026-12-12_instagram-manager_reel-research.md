# Reel research for the week of Dec 14-20 (2026-12-12)

**Limits of this run (read first).** Instagram, AoPS and LIVE pages are blocked from the scheduled
environment (`WebFetch` fails with "host not allowed"), and `WebSearch` returns no view counts for
individual reels. So I could not watch or measure any competitor reel this week. What follows is
(a) what searches did show, (b) the measured findings already in this repo's playbooks, and
(c) the formats this week's posts mimic. Hooks and structure below are labelled **measured**
(from an earlier report that read the data) or **inferred** (from guides and captions). Nothing is
copied: no competitor problem, footage, text, audio or branding is used.

## 1. What this week's searches showed
- Searches for top-performing AoPS, Po-Shen Loh and math-puzzle reels returned only profile pages
  and marketing blogs, no per-reel numbers. Po-Shen Loh's Instagram shows about 11K followers
  ([profile](https://www.instagram.com/poshenloh/)); his reach is mainly YouTube, and LIVE is
  built around timed contests and "LIVE Solve" sessions ([LIVE](https://live.poshenloh.com/),
  [MAA bio](https://maa.org/po-shen-loh/)). **Inferred:** Instagram is not where his hits come from,
  so he is a weak model for reel format.
- Hook guidance in 2026 blogs: show or promise the payoff in the first 2-3 seconds, put text on
  screen for muted viewing, use a number, a contradiction or an open loop
  ([Tweetangels](https://tweetangels.com/instagram/instagram-reels-viral-hooks-2026-7-formulas/),
  [Post Pilots on carousel hooks](https://www.post-pilots.com/blog/instagram-carousel-hooks)).
  Carousels resurface with a different slide as the cover, so every early slide should work as its
  own hook. Vendor blogs; the percentages they quote are unverified.
- No search result named a math-specific Instagram format that is newer than the ones below. The
  Dec 11 weekly scan also found no new viral math format.

## 2. Formats and hooks, with what we know

| Format | Hook in first 2 s | Length | On-screen text | Structure | CTA | Why it works | Evidence |
|---|---|---|---|---|---|---|---|
| "Solve it in 10 seconds" challenge reel (Tibees' exam framing, 3Blue1Brown's puzzle Shorts) | Problem already on screen with a contest tag and a hook line | 14-18 s | Contest pill, problem, choices A-E, countdown | Problem, countdown, "Comment A-E", loop back to frame 1 | Comment an answer, send to a friend | The viewer commits to an answer; the loop adds replays | **Measured** in `2026-11-25_competitor-researcher_reels-craft.md` and `2026-12-11_competitor-researcher_quant-reels.md`: 3Blue1Brown puzzle Shorts 250K-840K views each |
| Tempting-wrong-answer puzzle | A concrete object plus one question with a one-number answer | 15-40 s | The question | One wrong answer that splits the comments | "What's your answer?" | Disagreement drives comments | **Measured** in the quant-reels report ("what the hits share") |
| Slide-2-as-second-hook solution carousel, 7-10 slides | Slide 1 is the problem, slide 2 restates it as "Step 1" | 6-9 slides | One step per slide, numbered | Problem, steps, trap, "your turn" | Save, send, try the follow-up | Carousels resurface from slide 2; most engagement per person reached | **Measured/inferred** in the reels-craft report, section 2.4 |
| Contest name and year in the first caption line | n/a | n/a | n/a | Caption starts with "2024 AMC 10B Problem 3" | Link in bio | Matches the searches people make after a contest | **Inferred** from the Dec 11 weekly scan (LIVE targets these searches) |

## 3. Pacing and craft we keep
- Hook line and problem both on screen at 0 s; the contest tag in the first second.
- 10-second countdown, the last 3 seconds in orange; "Comment A-E / Answer in the pinned comment"
  from second 11; no reveal, no highlighted choice.
- Loop: fade back to the opening frame so the end flows into the start.
- A specific send prompt in every caption ("Send this to the friend who'd say X") where X is the
  tempting wrong answer from the answer choices.

## What we copy this week
1. **Solve-it-in-10-seconds challenge reel** (5 posts: Mon, Wed, Thu, Sat, Sun). Mimics the
   contest tag, on-screen countdown and "Comment A-E" ending. Hooks are open loops or contradictions
   ("Count the integers. One of them is easy to miss."), and none states the answer.
2. **Tempting-wrong-answer design.** Each problem was picked because a quick instinct lands on a
   wrong choice that is in the answer list: 20 (forget zero), 10 (digit sum of 28), 162.5 (slipped
   decimal), 15 (stop at 10^15), 9 (round 8.8 up). The caption names it in the send prompt to split
   the comments.
3. **Two solution carousels** (Tue, Fri) in the slide-2-as-second-hook structure: problem, one step
   per slide, an explicit trap slide, a "your turn" follow-up question in the last slide.
4. **Contest-first caption line** (every post): "2024 AMC 10B Problem 3: ..." so the first 125
   characters carry the keyword.

Not used this week: the quant-puzzle reel (bespoke, rendered by hand with a voice track) and the
"make 2027" New Year puzzle suggested in the Dec 11 scan. The latter fits the week of Dec 28.

## 4. Gaps
- No Instagram insights exist for the account, so no format here is tested on Lemma's own audience.
- To fix the data gap, allow `instagram.com` and `live.poshenloh.com` in the environment's network
  settings, or have a local session measure reels with the embed endpoint as the quant-reels report did.
