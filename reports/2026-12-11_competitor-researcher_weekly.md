# Weekly competitor scan (2026-12-11)

Brief: (a) what's new on Instagram/TikTok/Shorts for math and test-prep accounts, (b) changes at LIVE, AoPS, Brilliant and new AMC-prep competitors, (c) Instagram algorithm or Graph API changes in the last two weeks.

**Limits of this run (read first).** Only WebSearch worked. `WebFetch` failed with "host not allowed" for instagram.com, developers.facebook.com, live.poshenloh.com, releasebot.io and techcrunch.com. So there are no follower-count diffs, no primary-source checks, and everything below is search-snippet level. Anything marked *(secondary)* needs checking against the primary source. To fix: allow those hosts in the environment's network settings.

## 1. Summary
1. Nothing in this run's searches shows a new viral math format this week. The only dated item is a generic "Math meme" template on SocialBee's trend list, which may be recycled. Lemma's quant-puzzle reel plan is not contradicted.
2. No Instagram ranking change was announced in the last two weeks that I could confirm. There is one real change: Meta's repost and AI-modified-video detection tool for original creators (Nov 17). Some API changes (AI disclosure flag at publish time, stricter parameter errors) come from a tracker, not Meta.
3. Competitors: no new AoPS or Brilliant announcements. LIVE already offers online timed exams of past AMC contests, which is Lemma's core feature. Several small free AMC apps exist, and "AI-generated variations" is their marketing angle.

## 2. (a) Social formats this week
- **Math meme template** (open with "are you good at math?", "Me:" line, emoji, payoff). Listed on [SocialBee's weekly trends, Dec 10 2026](https://socialbee.com/blog/latest-instagram-trends), but the page dates the trend to Feb 3 2026 *(secondary; may be recycled)*.
- **Hook guidance** is generic marketing-blog advice: show or promise the payoff in the first 3 seconds, add on-screen text so it works muted, and tailor the trend to your niche ([Revid](https://www.revid.ai/blog/hooks-for-reels), [Tweetangels](https://tweetangels.com/instagram/instagram-reels-viral-hooks-2026-7-formulas/)). A scan of 79 reels (small sample) found 31 opened on action/payoff, 18 on a bold claim, 14 with a number ([Revid](https://www.revid.ai/blog/hooks-for-reels)).
- **TikTok/Shorts:** TikTok pages are not readable. Search surfaced "Only a genius can solve this" puzzle clips ([TikTok discover](https://www.tiktok.com/discover/only-a-genius-can-solve-this-math?lang=en)), #BrainTeaser/#QuickMath/#PuzzleOfTheDay Shorts from Math Ninja ([TikTok #mathninja](https://www.tiktok.com/tag/mathninja)) and a "make 2026 from 1-9" puzzle from [@notmathclub](https://www.tiktok.com/@notmathclub/video/7590255704846503181). No view counts or dates, so no trend claim. Seasonal idea (my inference): a "make 2027" digits puzzle for New Year fits Lemma's puzzle format.

## 3. (b) Competitors
- **LIVE (Po-Shen Loh):**
  - Offers "Problems & Online Timed Exam" pages for 2026 AMC 10A, 10B and 12A, with answer keys and step-by-step solutions: [AMC 12A](https://live.poshenloh.com/past-contests/amc12/2026A), [solutions](https://live.poshenloh.com/past-contests/amc12/2026A/solutions), [10A keys](https://live.poshenloh.com/past-contests/amc10/2026A/answers).
  - Session 262 is listed for Dec 2026 ([LIVE](https://live.poshenloh.com/session/262)), and it is aligned with MATHCOUNTS/AMC 8.
  - There is an AMC 8 mock test with live review ([daily.poshenloh.com](https://daily.poshenloh.com/pages/amc8-practice)).
  - Not verified: pricing, login wall, whether timed exams are free. Past reports already treated LIVE as the closest competitor, and this confirms the timed-exam overlap.
- **AoPS:** no new product announcement found. Only a break notice: no AoPS Online classes Dec 21 2026 to Jan 3 2027 ([AoPS schedule](https://artofproblemsolving.com/school/schedule)). Slow period for AoPS classes.
- **Brilliant:** no December announcement found. A change tracker lists 33 changes since Aug 2025, most recently Oct 5 2026, including an AI coding instructor ("Koji") and a Sep 21 "Lesson interventions" feature for instant voice or chat help ([headsup.bot](https://headsup.bot/changes/brilliant-org)) *(secondary)*. Direction is AI tutoring, away from contest prep.
- **Small AMC-prep apps** (vendor pages, unverified claims; none has a confirmed launch date):
  - [AMC Prep (iPad)](https://apps.apple.com/us/app/amc-prep/id6758194799): AI-generated question variations.
  - [AMC Math Practice](https://apps.apple.com/rs/app/amc-math/id6758410205?platform=watch): real past problems, timed tests, per-question timing, "no ads, no sign-ups".
  - [Mathbound](https://mathbound.vercel.app/): AI-powered, free tier, AMC-curve mocks.
  - [Test Ninjas](https://test-ninjas.com/amc), [edu-quest quizzes](https://www.edu-quest.ai/free-amc-quizzes), [Math Prep Pro](https://www.mathpreppro.com/) (paid bundles), [gonit.app](https://gonit.app/amc-10-practice-test/), [amctrainer.org](https://amctrainer.org/) (1950-2026).
  - Takeaway: the free AMC-trainer niche is getting crowded. Lemma's differentiator is the social channel and brand, not the problem bank.

## 4. (c) Instagram algorithm and API
- **Repost/original-content tool (Nov 17 2026):** Instagram alerts a creator when another user uploads a match of their Reel, extended to AI-modified copies ([TechCrunch](https://techcrunch.com/2026/11/17/instagrams-new-tool-for-creators-targets-unauthorized-reposts-and-ai-modified-videos/), headline and snippet only; page not fetched). Relevant because Lemma will reuse puzzle clips across formats: keep one canonical upload per reel and don't cross-post watermarked copies.
- **No confirmed ranking change** in the last two weeks. Trackers say the most recent Mosseri comments (Sept 2026) defended the existing system ([Keywords Everywhere tracker](https://keywordseverywhere.com/news/instagram-algorithm-updates/)) *(secondary)*. The system cards and AI-label rule in `2026-12-11_competitor-researcher_reel-growth.md` still stand.
- **Graph API** *(secondary, via [Releasebot](https://releasebot.io/updates/meta/instagram-platform) snippet; not verified against Meta's changelog)*:
  - An AI-generated-content flag can be set when creating media containers, in both Login variants.
  - `graph.instagram.com` now returns 400 naming a parameter that only Facebook Login supports, where it was previously ignored.
  - Story link taps are available in Insights.
  - Hashtag `top_media` is capped at 200 results.
  - Version tracking conflicts (v26.0 released Jul 29 2026 vs a tracker naming v27.0), so check Meta's versions page.
  - If the publisher script passes caption-add-on or branded-content params on `graph.instagram.com`, it may start failing.
- **Other creator features (secondary):** Edits for iPad (Dec 2026), longer horizontal videos up to 90 minutes in test (Oct 26), Retention Rate and Skip Rate in Reels Insights, and "Series" hubs in testing ([Metricool](https://metricool.com/instagram-news/), [HeyOrca](https://www.heyorca.com/blog/instagram-social-news), [SocialBee Meta updates](https://socialbee.com/blog/meta-facebook-updates-news/)). Retention and Skip Rate would map directly onto the "under 3 seconds" signal if available to Lemma's account.

## 5. Copy / beat / ignore
- **Copy:** LIVE's per-contest "problems + timed exam + solutions" page structure, as SEO landing pages (compare with what Lemma has). Reason: it targets the "2026 AMC 10A" searches people make after contests.
- **Beat:** the small AI-variation apps on trust. Real contest problems, no sign-up, free. Reason: their pitch is unverified AI variants.
- **Ignore:** Brilliant's AI-tutor direction and generic "math meme" templates. Reason: neither fits the puzzle-reel brand.

## For the Social room next week
1. Hold the quant-puzzle reel format. Nothing this week argues for changing it. Keep the first 3 seconds showing the moving puzzle plus on-screen text for muted viewing.
2. Draft one New Year puzzle ("make 2027 from digits", in the style of @notmathclub's 2026 puzzle) for the week of Dec 28 to Jan 1. This is my inference, not a measured trend.
3. Check whether Reels Insights on @lemma_math_prep now shows Retention Rate/Skip Rate. If so, log them per reel next to likes, sends and comments.
4. Keep one canonical upload per reel and avoid re-posting the same clip as a separate post, given Instagram's new original-content matching.
5. Put the contest name and year in the first caption line ("AMC 10A 2026 Problem N") so reels pick up the search demand LIVE targets with its past-contest pages.
6. Before the next publish, check that the publisher script doesn't send caption-add-on or branded-content params to `graph.instagram.com`, and decide whether the AI-generated flag applies to the deep AI voice (Meta's rule: label if it could be mistaken for a real recording).

## For the Lead
- **Network allowlist:** weekly research cannot verify anything on instagram.com, developers.facebook.com, live.poshenloh.com or techcrunch.com from this environment. Allow those hosts or accept secondary-source-only reports.
- **Crowded niche:** at least seven free or freemium AMC practice sites and apps exist. Growth and brand matter more than problem coverage, so social stays the priority.
- **LIVE overlap:** the timed-exam feature is not a Lemma-only advantage. Differentiate on free access, no login, offline use and progress tracking (verify LIVE's gating).
- **API check:** before the next publish, verify the Graph API items in section 4 against Meta's official changelog.
