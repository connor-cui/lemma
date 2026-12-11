# Reel growth for @lemma_math_prep: what Instagram promotes, what to change, who to study (2026-12-11)

Brief (Lead, for the Social room): (1) what Instagram actually promotes in 2026, from primary sources first;
(2) concrete, testable changes ranked by impact for a small educational account; (3) 12-20 successful
reference accounts for choosing and making quant/puzzle reels.

Builds on, and does not repeat:
- `reports/2026-11-25_competitor-researcher_reels-craft.md`: audio licensing, the Graph API Audio API, the
  5-hashtag cap, caption length, Buffer's length and timing studies, carousel data, originality, the AI-profile label.
- `reports/2026-11-26_competitor-researcher_viral-launch-post.md`: the 24-48 h recommendation window, Story shares.
- `reports/2026-12-11_competitor-researcher_quant-reels.md`: QuantProf, sixforeight, 3Blue1Brown puzzle Shorts,
  puzzle types to animate, Manim vocabulary.

Evidence key:
- **[Meta]**: Instagram or Meta's own page, quoted or closely paraphrased.
- **[Mosseri]**: his own post, or his words quoted by press.
- **[2nd]**: a secondary source (Social Media Today, Buffer, trackers).
- **(guess)**: my inference.

Counts are as read on 2026-12-11 unless dated otherwise. Instagram "views" come from public `/popular/<topic>/`
pages; likes and comments come from `/embed/captioned/`. I could not watch any video, so hook and visual
details for new accounts are inferred from captions.

---

## 1. Summary

1. Meta's own system cards confirm what Reels and Explore rank on:
   - quick skips (under 2-3 s);
   - watching more than 95% of viewers of same-length reels;
   - reshares, off-Instagram shares, comments, follows, saves (Explore), likes and audio reuse.

   Two things matter most for a 33-follower account:
   - **A December 2, 2026 rule.** Unlabeled realistic-sounding AI audio is ineligible for recommendations.
     Lemma's edge-tts voice probably counts.
   - **The opener.** The current one spends the riskiest 2-3 seconds on firm logos instead of the puzzle.
2. The top five changes:
   - label (or replace) the AI voice;
   - put a moving puzzle on screen from frame 0;
   - pick puzzles with a tempting wrong answer;
   - ask for a specific, spoken send;
   - pin the answer and follow up with a part-2 solution.

   Trial Reels, the obvious A/B tool, are probably not available below 200-1,000 followers. Test by alternating
   versions across posts instead.
3. The most useful accounts to study:
   - for quant problem choice: 3Blue1Brown, sixforeight and QuantProf;
   - for faceless Manim production: @animathions_ and @mathsy.io;
   - for comment mechanics on very small accounts with million-view reels: @gravityassistus, @the.puzzleparlor
     and @dedicated_distraction.

   Across all of them, the most engaging puzzle types are:
   - "one of them is lying" logic cases;
   - pick-one visual choices;
   - classic probability paradoxes;
   - disputed geometry.

---

## 2. What Instagram actually promotes (Question 1)

### 2.1 Primary sources found this run

**Reels Chaining system card** ([Meta, updated Nov 11 2025](https://transparency.meta.com/features/explaining-ranking/ig-reels-chaining/))
covers the feed of reels you scroll after opening one. It lists nine predictions:
- **Watching under three seconds.** Inputs include "How many times the post has been skipped within two seconds
  of being opened," "How many times the reel was dismissed," and "How many times this reel has been viewed with
  the sound on."
- **Watching more than 95% of same-length reels:** "How likely you are to watch more of a reel than 95% of users
  who watched reels of the same length." Inputs: the reel's length and total viewing time. Watch-through is judged
  **relative to reels of the same length**, so a short reel isn't automatically favoured. It has to beat its length
  cohort.
- **Resharing,** and **sharing off Instagram**, as two separate predictions.
- **Commenting.** Inputs include "Which authors have you commented on in the past."
- **Following the author.** Inputs include "The amount of followers the author received through the reel."
- **Clicking "Interested".** Inputs include likes on the reel and "The videos you've saved."
- **Using the reel's audio.**
- **Opening tall Explore reels** in full screen.

**Explore system card** ([Meta, updated Jun 22 2026](https://transparency.meta.com/features/explaining-ranking/ig-explore/))
has 36 predictions across four recommenders. These were paraphrased by the fetch tool; the page has the exact
wording. On top of the Reels list it adds:
- saving;
- predicted watch time;
- watching to the end;
- watching a reel past 11 seconds;
- liking;
- opening a tall reel and swiping to the next.

In Explore the tile (cover or first frame) has to earn the tap (guess, from the "open a tall reel in full
screen" prediction).

**Search system card** ([Meta, updated Dec 1 2026](https://transparency.meta.com/features/explaining-ranking/ig-search/)):
- Accounts rank on "the similarity between the words used in your search and those in the account's username or
  profile name," plus click-and-follow rates.
- Posts in results rank on interaction counts (saves, likes, profile visits) and word similarity between the
  search and the result.
- Hashtags have their own recommender, scored on click-versus-view rates.
- The card does not name captions or on-screen text explicitly. "Word similarity to the result" probably covers
  captions (guess).

**Comments system card** ([Meta, updated Apr 3 2026](https://transparency.meta.com/features/explaining-ranking/ig-comments/)):
**pinned comments appear first** in each thread, along with the viewer's own and their friends' comments. The
answer-in-pinned-comment pattern is therefore guaranteed visible to anyone who opens comments.

**Instagram Creators, "Improving how reels are ranked and recommended"** ([Meta, Feb 26 2025](https://creators.instagram.com/blog/helping-creators-of-all-sizes-break-through)):
- Reels are first shown to a small group of non-followers, and the best performers widen out.
- Tips from Instagram itself:
  - "a compelling hook in the first 3 seconds";
  - track View Rate, "what percentage of people continue to watch after the first 3 seconds";
  - "Create content that can stand on its own";
  - "post consistently";
  - "Incorporating audio to reels."

**AI labelling** ([Meta, Dec 2 2026](https://creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content)):
- The rule is "making unlabeled realistic AI content ineligible for recommendations until the creator adds an AI
  label."
- The test: "if someone could reasonably mistake AI-generated content for a real photo, video, or audio
  recording, it needs a label."
- Scope: covers "realistic-sounding audio." "Clearly stylized" content such as animation is exempt.
- Repeat offenders can have "their profile along with all their content" made ineligible.
- Detection uses C2PA and IPTC metadata, but the rule applies whether or not it is detected.
- The [recommendation guidelines](https://www.facebook.com/help/instagram/313829416281232) list "undisclosed
  AI-generated … realistic-sounding audio" as non-recommendable.
- **For Lemma:** the Manim visuals are stylized and exempt. A natural-sounding neural text-to-speech voice
  (edge-tts ChristopherNeural) plausibly is "realistic-sounding audio." The post doesn't name text-to-speech, so
  this is my reading, not a ruling.

**Recommendation guidelines** ([Meta help page](https://www.facebook.com/help/instagram/313829416281232)) list
these as "low-quality" and not recommended:
- "Unoriginal content that is largely repurposed from another source";
- long captions unrelated to the content;
- "coordinated comment networks intended to artificially drive engagement" (engagement pods).

They also exclude accounts that "use misleading tactics to grow followings, such as buying likes."

**Originality** ([Meta, Apr 30 2026](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)):
- Covered in the earlier report. New detail: educational content you made yourself ("how-to guide") counts as
  original.
- Adding "a border, watermark, subtitles, or a credit in the captions" to someone else's video does not make it
  original.

**Watermarks.** Meta (2021) makes reels with other apps' watermarks "less discoverable"
([Tubefilter](https://tubefilter.com/2021/02/10/instagram-reels-with-tiktok-watermark-less-discoverable/)).
Mosseri later clarified that your own logo is fine
([Social Media Today](https://www.socialmediatoday.com/news/instagram-clarifies-that-including-your-own-logo-on-a-reel-is-ok/730852/)).
- The rule targets **other apps'** logos (TikTok, CapCut). Firm logos are not app logos, so this rule probably
  doesn't hit Lemma's opener (guess).
- Never cross-post a TikTok export with its watermark.

**Trial Reels** ([Meta, Dec 10 2024](https://creators.instagram.com/blog/instagram-trial-reels)):
- How they work:
  - shown to non-followers first;
  - metrics arrive after about 24 h, compared with your previous trials;
  - optional auto-share to followers if the trial performs well on views "within the first 72 hours."
- Eligibility:
  - Mosseri (Threads, July 2025): public accounts with 1,000+ followers
    ([The Keyword](https://www.thekeyword.co/news/instagram-expands-trial-reels-to-all-public-creators-with-1k-or-more-followers)).
  - Guides citing the help centre: 200+ followers for professional accounts
    ([search summary](https://superprofile.bio/guides/instagram-trial-reels)).
  - Instagram (Feb 26 2026) says tools unlock at undefined "milestones"
    ([Meta](https://creators.instagram.com/create/insight-bundle)).
  - Ineligibility for recommendations also removes access.
- **@lemma_math_prep has 33 followers** ([profile](https://www.instagram.com/lemma_math_prep/)), so Trial Reels
  are almost certainly unavailable. Check the "Trial" toggle in the composer at 200 and 1,000.

**Mosseri's September 2026 ranking series** (his own Instagram posts):
- [Part 1](https://www.instagram.com/p/Dc1CcoYgZD_/): 64,649 likes.
- [Part 2](https://www.instagram.com/p/DdENi2fP59I/): 47,548 likes. The caption names **originality, recency,
  "breaking content"** (testing small accounts on non-followers) and larger AI models.
- [Part 4](https://www.instagram.com/p/DdrY25_gNvi/): "what you can actually do as a creator to maximize your
  reach," 71,062 likes.
- Social Media Today's write-up
  ([Sept 24 2026](https://www.socialmediatoday.com/news/instagram-chief-shares-algorithm-insights-and-posting-tips/831326/))
  paraphrases him: focus on engagement **rate**, not totals; experiment; use Trial Reels.
- I could not read the video transcripts. **Watch Part 4 before the next format change.**

**Mosseri on likes and sends:**
- "Likes are slightly more important for connected content, and sends are slightly more important for
  unconnected content" ([Social Media Today, 2025](https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/)).
- On sends per reach, to Colin and Samir: "If you're a new creator, that's probably one of the most important
  metrics you could follow"
  ([Uppbeat, Nov 3 2026](https://uppbeat.io/blog/creator-news/whats-working-on-instagram-right-now-carousels-and-sends-says-adam-mosseri);
  [video](https://www.youtube.com/watch?v=sxizdQ2hRfk)).

**Engagement bait.** Meta's engagement-bait page now defines it only for Facebook: "Posts that explicitly
request engagement … for purposes other than a specific call to action"
([Meta](https://transparency.meta.com/features/approach-to-ranking/content-distribution-guidelines/engagement-bait/)).
- I found **no Instagram-specific engagement-bait demotion** in primary sources.
- Instagram's guidelines name only coordinated comment networks.
- The quant-reels report said "Meta demotes" engagement bait. That holds for Facebook. For Instagram it is
  unconfirmed.

**Teen accounts.** The guidelines add a teen-specific rule: accounts whose content or bio is inappropriate for
teens aren't recommended to them. Lemma is fine on that rule. Two other changes:
- Under an August 2026 settlement with state attorneys general, teens in the settling states get hidden like
  counts and a non-personalized feed option
  ([Meta](https://about.fb.com/news/2026/08/agreement-with-state-attorneys-general-supporting-teens/)).
- **(guess)** Part of Lemma's audience may never see like counts. That is another reason to optimise for sends
  and watch-through, not likes.
- The owner-age questions (Teen Account defaults, Creator account eligibility) are still open from the reels-craft
  report.

### 2.2 Confirmed signals vs folklore

| Claim | Status | Source |
|---|---|---|
| Watch-through relative to same-length reels | **Confirmed** (Reels and Explore cards) | [Reels card](https://transparency.meta.com/features/explaining-ranking/ig-reels-chaining/) |
| Quick skips (within 2 s) and under-3 s views hurt | **Confirmed** as inputs | Reels card |
| Sends (reshares) and off-Instagram shares | **Confirmed**; Mosseri: most important for new creators | Reels card; Uppbeat |
| Likes per reach | **Confirmed** (likes are an input; Mosseri's "connected content") | Reels card; SMT |
| Saves | **Confirmed in Explore and Search**, not in the Reels Chaining list | [Explore card](https://transparency.meta.com/features/explaining-ranking/ig-explore/); [Search card](https://transparency.meta.com/features/explaining-ranking/ig-search/) |
| Comments, follows from the reel | **Confirmed** | Reels card |
| Sound-on viewing | **Confirmed** input (to the under-3 s prediction) | Reels card |
| Originality / repost demotion | **Confirmed** (Apr 30 2026) | [Meta](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram) |
| Unlabeled realistic AI (incl. audio) gets no recommendations | **Confirmed** (Dec 2 2026) | [Meta](https://creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content) |
| Other apps' watermarks reduce reach | **Confirmed** (2021, not restated since) | Tubefilter; SMT |
| Recency; small accounts tested on non-followers | **Confirmed** (Mosseri, Sept 2026) | [Mosseri post](https://www.instagram.com/p/DdENi2fP59I/) |
| Rewatches or loops as their own signal | **Not named anywhere**; total time spent viewing is. Loops help only through time and completion **(guess)** | Reels card |
| "Sends are worth 3-5x likes" | **Folklore**: Mosseri said "slightly more important" | [tracker](https://keywordseverywhere.com/news/instagram-algorithm-updates/) |
| "Skip rate became a signal in July 2026" | **Folklore as dated**. Quick skips were already an input in Nov 2025, and the API exposes `reels_skip_rate` | Reels card; tracker |
| "The first hour decides everything" | **Folklore** (no Mosseri source) | prior report |
| "Original content gets 40-60% more reach" | **Folklore** (no number published) | tracker |
| "Hashtags boost reach" | **Contradicted** (Mosseri; 5-hashtag cap) | prior report |
| Hashtags are useless | **Overstated**: Search has a hashtag recommender, so tags still help search clicks | Search card |
| Trending audio gets a boost | **Unconfirmed**: an "audio reuse" prediction exists, but no boost for using trending audio is stated | Reels card; prior report |
| The 5-hashtag cap is enforced everywhere | **Unclear**: @the.puzzleparlor's late-2026 reel carries 10 hashtags ([embed](https://www.instagram.com/reel/DfHmkmkqTyw/embed/captioned/)) | Lilach Bullock reports a varying rollout |

---

## 3. How to elevate our posts (Question 2), ranked by expected impact

Context:
- **Lemma's numbers:** 33 followers, so almost all reach will come from non-follower auditions. Watch-through and
  sends decide everything.
- **No Trial Reels.** Test by alternating version A and version B across consecutive posts, with at least 4 posts
  per arm before judging.
- **What to read in Insights:** 3-second view rate (or skip rate), average watch time vs reel length, sends per
  reach, follows per reach, and saves.

These tests are small and noisy; read them as signals, not proof.

| # | Change | Why (evidence) | How we'd test it |
|---|---|---|---|
| 1 | **Fix the AI-voice eligibility risk.** Either switch on Instagram's AI label (in-app toggle, or `is_ai_generated` in the API) on every reel with the edge-tts voice, or have the owner record the voice. | Since 2026-12-02, unlabeled realistic-sounding AI audio is ineligible for recommendations, and repeat cases can sink the whole profile ([Meta](https://creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content)). This is a gate: without it the other changes don't matter. Whether a label lowers engagement is unknown (guess: slightly). | Check Settings > Account Status > "recommendation eligibility" weekly. Compare the share of reach from non-followers before and after. If labelled reels underperform, A/B the owner's voice against the labelled AI voice. |
| 2 | **Puzzle on screen and moving from frame 0.** Cut the three-logo opener to one beat under 1 s, or drop it. Open with the object already in motion and the hook line spoken over it. | The Reels card scores skips "within two seconds" and views under 3 s. Instagram's own tip is a hook "in the first 3 seconds." No lift from firm names was found (quant-reels report §2.9). | A/B: logo opener vs cold open on the puzzle. Compare the 3-s view rate and average watch time. |
| 3 | **Pick puzzles with a tempting wrong answer and a concrete object.** Avoid well-known ones (100 lockers, the plain Monty Hall). | The comment-heaviest reels are disputed or "which one" puzzles: 3-4-5 triangle 3,801 comments on 91K likes; bridge quiz 1,240 on 15K; "one is lying" 843 on 26K (§4). Litt's coin puzzle: "Maybe 10% of respondents got it correct" ([Quanta](https://www.quantamagazine.org/perplexing-the-web-one-probability-puzzle-at-a-time-20240829/)). | Tag each puzzle "trap" or "no trap" before posting. After 8 posts, compare comments per reach and sends per reach. |
| 4 | **A specific send prompt, spoken and on screen in the last 3 s,** for example "Send this to the friend who'd say 50%" or "Send it to whoever you're doing AIME with." | Sends per reach is the signal Mosseri names for new creators. Meta's engagement-bait definition is Facebook-only and excludes "a specific call to action" (guess: a send tied to the puzzle is low risk). Avoid generic "share this". | A/B: send prompt vs comment-only prompt. Compare sends per reach. |
| 5 | **Length 20-35 s, ending on the open question with a loop back to frame 0.** | Watch-through is scored against same-length reels, and Explore predicts "watch past 11 s." The quant hits are 22-45 s (quant-reels report §2.8). | Two lengths of the same template (about 22 s vs about 38 s, using more simulation runs). Compare average watch time as a % of length. |
| 6 | **Answer in the pinned comment, plus a part-2 solution 24-48 h later** (reel, or a carousel with music), and say "Part 2 tomorrow" in part 1. | Pinned comments show first ([Comments card](https://transparency.meta.com/features/explaining-ranking/ig-comments/)). "Followers the author received through the reel" is a ranking input. The sixforeight part pattern and the 3B1B ladybug solution (about 1.0M) are the precedent. | A/B: part 1 with "part 2 tomorrow" vs part 1 without. Compare follows per reach and the share of returning viewers on part 2. |
| 7 | **Instagram SEO in the fields Search actually reads:** profile name (e.g. "Lemma · Math & Quant Puzzles"), the caption's first line ("The ladybug clock puzzle: a probability puzzle"), the spoken words and the on-screen title. | Search ranks accounts on similarity to "username or profile name" and posts on word similarity plus saves, likes and profile visits ([Search card](https://transparency.meta.com/features/explaining-ranking/ig-search/)). | Change the profile name once. Weekly, search "probability puzzle", "quant puzzle" and "AMC 10" in a logged-out browser and the app, and log Lemma's rank. Track profile visits. |
| 8 | **Reply to every comment in the first hour.** Reply with a hint, not the answer. Never use engagement pods. | Comment ranking predicts replies, and "authors you've commented on" feeds future comment predictions (Reels card). Buffer found replying correlated with +21% engagement (correlation only; prior report). Pods ("coordinated comment networks") are non-recommendable. | Alternate weeks of fast and slow replies. Compare comments per reach and repeat commenters. |
| 9 | **Custom cover:** puzzle name plus the object, inside the central 3:4, readable as a small tile. | Explore predicts tapping a tall reel open from a tile (Explore card). The profile grid converts profile visits into follows. | Compare profile-visit → follow rate before and after a cover template change (4 weeks each). |
| 10 | **Audio:** keep the voice (sound-on viewing is an input) and add a quiet original music bed. Don't chase trending songs in automated posts. | The Reels card counts sound-on views. Instagram's tip is to add audio. No confirmed boost for trending audio. | A/B: voice only vs voice plus a music bed at about 20% volume. Compare 3-s view rate. |
| 11 | **Hashtags: 3-5, niche, matching the caption** (#probability #quant #mathpuzzle #brainteaser #AMC). | They don't help reach (Mosseri), but Search has a hashtag recommender. Low impact. | Not worth an A/B. Keep them constant so other tests stay clean. |
| 12 | **Consistency: 3-5 reels a week at fixed slots** (about 4 p.m. and 8 p.m. ET), then Insights' "Most active times" at about 100 followers. | Instagram: "post consistently." Recency is a ranking principle (Mosseri). | Keep a fixed schedule for 4 weeks, then compare against the Insights active-times chart. |
| 13 | **Carousels for solutions, reels for puzzles.** | Reels get more reach; carousels get more engagement per person reached and can enter the Reels viewer with music (prior report). | Post part 2 as a carousel in one week and as a reel in the next. Compare saves and sends per reach. |
| 14 | **Collabs** with school or college math and quant clubs (a co-authored post shows to both audiences). | Collabs are Instagram's sanctioned way to share credit ([Meta originality post](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)). Up to 3 collaborators per Meta 2023; a higher limit is unverified. | One collab a month. Compare non-follower reach and follows against the account median. |
| 15 | **Hook wording: a true claim beats IQ bait.** "Most people answer 1/2. It isn't." works only if verified (e.g. after a poll). Skip "only a genius" and "99% fail". | Those hooks do appear on hits: @the.puzzleparlor's 1M reel opens "Only a genius can solve this one". No Instagram demotion of them is confirmed. The cost is audience fit and credibility with AMC/quant students (guess). | A/B: plain object hook ("A ladybug walks around a clock…") vs a "most people say X" hook. Compare 3-s view rate and comments. |
| 16 | **Trial Reels** once eligible. | Built for exactly this A/B testing, shown to non-followers only, with comparisons against your previous trials. | Check the composer toggle at 200 and at 1,000 followers. |

**Puzzle-specific prompts that drive comments and sends (from §4; wording is mine):**
- **Pick one:** "A or B? Which would you bet on?" (sixforeight HH/HT, the bridge quiz)
- **Which object is it:** "Which number does the ladybug reach last?" (3B1B)
- **Find the liar:** "One of them is lying." (Puzzle Parlor, oneofthemislying)
- **Name the trap:** "Everyone says 1/2." Use only when it is true.
- **Send the debate:** "Send this to the friend who'll argue with you about it."

---

## 4. Reference accounts (Question 3), ranked by usefulness to Lemma

Thresholds: 50K+ followers, or a post with 100K+ views. Follower counts were read 2026-12-11 unless noted.

| # | Account | Followers | Best at | Best-performing posts (counts) | What Lemma should take |
|---|---|---|---|---|---|
| 1 | **3Blue1Brown**: [IG @3blue1brown](https://www.instagram.com/3blue1brown/), YT | IG 951K; YT 8.82M (quant-reels report) | Problem choice and animation: monthly Winkler puzzles, simulations running, answer withheld | Phone-number puzzle, IG 155,643 likes / YT 793,737 views; ladybug clock 759,839 YT; lattice bacteria 840,756 YT (quant-reels report) | Name it "The ___ puzzle", show several random runs, withhold the answer, post the solution separately |
| 2 | **sixforeight**: [IG @sixforeightofficial](https://www.instagram.com/sixforeightofficial/) | 71K (unchanged since report) | Quant problem choice; numbered series ("puzzle N", "probability part N") | [Egg drop](https://www.instagram.com/reel/Df20z7Az79v/) 221,883 likes / 2,612 comments; [ant Markov](https://www.instagram.com/reel/DfYr2AsNwFT/) 605K views / 18,150 likes; [drunk man at cliff](https://www.instagram.com/reel/DgjlMt7ucRm/) 17,902 / 570 | Numbered series titles; classic quant puzzles with a trap; bare captions |
| 3 | **QuantProf**: [IG @quantprof_dot_org](https://www.instagram.com/quantprof_dot_org/) | 64.7K (65K before) | Direct format model; volume | [Four elevators](https://www.instagram.com/reel/DY7JBsusPqo/) 1M views / 6,984 likes; [12-coin parity](https://www.instagram.com/p/DL9wf3NMoFx/) 372K / 4,995 | Copy the beats, not the static look. Its newest reels get 50-116 likes, so it is a warning as much as a model |
| 4 | **Animathions**: [IG @animathions_](https://www.instagram.com/animathions_/) | 52.6K, 28 posts | Faceless Manim-style visual proofs; tiny catalogue, huge hit rate | [Quadratic formula visual proof](https://www.instagram.com/reel/DVcgLk6E5R5/embed/captioned/) 911K views / 68,776 likes / 232 comments; point-to-line distance proof 265K views ([popular/math-animation](https://www.instagram.com/popular/math-animation/)) | The closest production model to Lemma: one idea, pure animation, title "Where does X come from? \| A Visual Proof." Shows a faceless 28-post account can reach 50K |
| 5 | **Mathsy**: [IG @mathsy.io](https://www.instagram.com/mathsy.io/) | 175K | Probability explainers as geometry; caption SEO | ["Why do we multiply probabilities?"](https://www.instagram.com/reel/DOqyBeBjbpu/embed/captioned/) 823K views / 45,973 likes / 125 comments | Question-title captions plus exam keywords (#IBMath #jee #Precalculus); a "save and share for exam prep" line. Pre-cap, it used 14 hashtags |
| 6 | **Gravity Assist**: [IG @gravityassistus](https://www.instagram.com/gravityassistus/) | 514K | Disputed geometry that floods comments | ["Not your regular 3,4,5 triangle"](https://www.instagram.com/reel/DEJBdU_p4Cu/embed/captioned/) 6M views / 91,007 likes / **3,801 comments** (4.2% comments per like) | "Not your regular ___" framing of a familiar object; a problem where a common shortcut fails |
| 7 | **The Puzzle Parlor**: [IG @the.puzzleparlor](https://www.instagram.com/the.puzzleparlor/) | 7.5K, 26 posts | Comment mechanics: "one is lying", answer pinned, a daily case | [Ruby necklace case](https://www.instagram.com/reel/DfHmkmkqTyw/embed/captioned/) 1M views / 26,076 likes / 843 comments | Proof that a sub-10K account can hit 1M with one clear question plus "answer pinned." Its bio literally says "Drop your answer before the reveal" |
| 8 | **Explained by Vara**: [IG @explained.by.vara](https://www.instagram.com/explained.by.vara/) | 254K | Classic logic riddles explained; posts twice a day | ["The Three Gods Riddle"](https://www.instagram.com/reel/Db5qyYHy0tO/embed/captioned/) 2.5M views / 121,215 likes / 1,854 comments | Famous hard riddles still pull millions when explained. Good "part 2 solution" model; the caption is just the puzzle name |
| 9 | **Zack D. Films**: [IG @zackdfilms](https://www.instagram.com/zackdfilms/) | IG 11.5M; TikTok about 7.5M ([TokPortal, Aug 2026](https://www.tokportal.com/tool/tiktok-profile-analytics-checker/zackdfilms92)); YT about 29.3M ([vidIQ](https://vidiq.com/youtube-stats/channel/@zackdfilms/)) | Retelling a classic as a high-stakes scene | [Monty Hall as bomb wires](https://www.instagram.com/reel/C9vKaa-JJz3/) 6.4M views / 258,412 likes / 3,563 comments | Give old puzzles a story (a bomb, a heist, an elevator) |
| 10 | **Michael DiCostanzo**: [IG @michael.dicostanzo](https://www.instagram.com/michael.dicostanzo/) | 528K | "Putting it to the test" with real data | [Birthday paradox test](https://www.instagram.com/reel/DSaNDqKDRM2/) 1.3M views / 89.5K likes | Simulate the claim live: a counter climbing to the answer |
| 11 | **MindYourDecisions** (Presh Talwalkar), [YouTube](https://vidiq.com/youtube-stats/channel/@MindYourDecisions/videos/) | YT 3.28M | Titles that frame the puzzle as a test | "Can You Solve This Wall Street Interview Puzzle?" 437,651; "The Multiple Choice Question That Breaks Your Brain" 1,554,655 (long-form) | The "Wall Street interview" framing works for a general audience without naming a firm. Shorts are small (25-45K) |
| 12 | **TED-Ed riddles**, [YouTube](https://vidiq.com/youtube-stats/channel/@TEDEd/videos/index.md) | YT 23M | Story-wrapped logic riddles | Prisoner hat riddle about 36M plays ([TED](https://www.ted.com/talks/alex_gendler_can_you_solve_the_prisoner_hat_riddle/transcript)); bridge riddle about 22M (YT listing per search); Billy Bonka riddle 1,190,671 (Nov 2026) | A source of proven puzzle structures (hats, bridges, liars). Write original variants |
| 13 | **Andy Math**: [IG @andy_math_dot_com](https://www.instagram.com/andy_math_dot_com/), [YT](https://vidiq.com/youtube-stats/channel/@AndyMath/videos/index.md) | IG 1.1M; YT 545K | Calm one-problem walkthroughs, area puzzles | IG [birthday paradox](https://www.instagram.com/reel/CoQJC35pK2c/embed/captioned/) 436K / 19,169; YT "This Puts the FUN in Function!" 903,276; YT "Coin Tosses, HTT vs TTH" 33,751 | His HTT/TTH coin race is exactly Lemma's genre, but small on YT. Proof it needs better visuals, not a different topic |
| 14 | **Maths with Muza**: [IG @mathswithmuza](https://www.instagram.com/mathswithmuza/) | 410K | Animated "beautiful result" explainers, posted daily | Euler's identity reel 5.7M views ([popular/math-animation](https://www.instagram.com/popular/math-animation/); likes not readable) | Famous results animated cleanly travel far. Use them for occasional non-puzzle posts |
| 15 | **Dedicated Distraction**: [IG @dedicated_distraction](https://www.instagram.com/dedicated_distraction/) | 9.8K | Visual "which one?" quizzes | [Which bridge should the truck use?](https://www.instagram.com/reel/DdteIoLzjTd/embed/captioned/) 13.2M views / 14,946 likes / 1,240 comments; which-house-is-stable 11.8M | Contrast: a pick-one visual choice spreads hugely, but likes per view are very low (0.1%). Mass reach, not Lemma's audience |
| 16 | **Mr Gee Math**: [IG @mrgeemath](https://www.instagram.com/mrgeemath/) | 139K | Face-cam classic paradoxes | [Monty Hall](https://www.instagram.com/reel/DADyylgufxY/) 249K / about 9.9K likes | Topic validation only (Lemma is faceless) |
| 17 | **She Talks Work**: [IG @shetalkswork](https://www.instagram.com/shetalkswork/) | 78.4K (Dec 11 report) | Quant interview problems solved on camera | [Random points in a circle](https://www.instagram.com/reel/DbQcpExB3JF/) 655K / 13,300 | Hook copy: "Think you have strong problem-solving skills? Try this first." |
| 18 | **Geometry Riddles**: [IG @geometryriddles](https://www.instagram.com/geometryriddles/) | 282K | Daily faceless geometry puzzles | [Geometry puzzle](https://www.instagram.com/reel/DBVUvwBRsuR/embed/captioned/) 471K views but only 2,625 likes | Contrast: high views, weak likes. Bare "Geometry puzzle" captions and no story don't build a following |

**Not ranked, but a problem source:** Daniel Litt (X, University of Toronto). His HH-vs-HT scoring puzzle had
"maybe 10%" correct, and his urn puzzle about 22%
([Quanta](https://www.quantamagazine.org/perplexing-the-web-one-probability-puzzle-at-a-time-20240829/)). These are
ideal "tempting wrong answer" puzzles; adapt them with credit. His follower count is unverified.

**Checked but not studied:** @eddiedoes.math (1.2M) and @your.bummy.math.tutor (1.3M). Both are high-volume
school-math tutors. I read no top-post data.

### 4.1 Which puzzle types got the most engagement

Ranked by views, then by comments per like (counts above and in the quant-reels report):

1. **"One of them is lying" logic cases** (whodunits, knights and knaves): @logicaldetective.official 8.6M,
   @the.puzzleparlor 1M, @oneofthemislying 1.9M, @project_aorb 1.5M
   ([popular/riddle](https://www.instagram.com/popular/riddle/), [popular/logic-puzzle](https://www.instagram.com/popular/logic-puzzle/)).
   The answer is one name, so commenting is easy. **(guess)** A probability twist on liar puzzles suits Lemma.
2. **Pick-one choices** (A vs B, which door, which bridge, HH vs HT): 7.3M for the two-doors riddle
   (@beingriddler), 11.8-13.2M for @dedicated_distraction, and sixforeight's HH/HT.
3. **Classic probability paradoxes retold:** Monty Hall 6.4M, birthday paradox 1.3M and 436K, three points on a
   circle (96K on a 5K account).
4. **Disputed geometry:** the 3-4-5 triangle (6M, 4.2% comments per like).
5. **Expected value, Markov and optimisation puzzles:** ant 605K, egg drop 221,883 likes. These are the
   strongest quant-specific performers.
6. **Visual-proof explainers** (Euler 5.7M, unit-circle trig 16.4M on @mathematisa, quadratic 911K) get huge
   views and likes but few comments (0.34% comments per like on Animathions). They build saves and follows rather
   than debate.

Pattern: puzzles with a choice or a single-token answer earn comments, while explainers earn likes (and probably
saves and sends; guess).

---

## 5. Recommendations: copy / beat / ignore

| Item | Verdict | Reason |
|---|---|---|
| Label the AI voice, or record the owner's voice | **Copy (now)** | A Dec 2 2026 Meta rule can make unlabeled realistic AI audio, and eventually the whole profile, ineligible for recommendations |
| Cold open on the moving puzzle; logo opener under 1 s or gone | **Copy** | Meta's card scores skips within 2 s; no measured lift from firm names |
| "One is lying" and pick-one structures applied to probability | **Copy** | The highest-engagement puzzle types across accounts, with one-token answers |
| Specific send prompt plus pinned answer plus part-2 solution | **Copy** | Sends are Mosseri's top metric for new creators; pinned comments show first; follows-from-reel is an input |
| Animathions and Mathsy production and caption style | **Copy** | Faceless Manim accounts that reached 50-175K with titles like "Why do we …?" |
| QuantProf's static, logo-led look | **Beat** | Its newest reels get about 100 likes; add motion and stories |
| IQ bait ("only a genius", "99% fail") | **Ignore** | It works for mass riddle pages, but the audience is wrong and it costs credibility with AMC and quant students. No confirmed Instagram demotion, so this is a brand call |
| Trial Reels A/B testing | **Ignore for now** | Not available at 33 followers; alternate versions across posts until 200-1,000 |
| Hashtag stacking | **Ignore** | No reach effect; keep 3-5 for search |

## 6. Gaps

- Mosseri's Part 4 video ("what you can do to maximize your reach") and the Colin and Samir interview were not
  transcribed. Someone should watch both.
- Whether edge-tts counts as "realistic-sounding audio" is my reading. Instagram doesn't name text-to-speech.
- TikTok counts are still unreadable, apart from one third-party Zack D. figure.
- Like counts for @mathswithmuza and the views for several embeds weren't available.
