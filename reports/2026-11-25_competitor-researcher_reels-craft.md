# Instagram Reels and carousel craft for @lemma_math_prep (late 2026)

Date: 2026-11-25. Focus: how to make faceless, educational Reels and carousels that perform. This builds on `reports/2026-11-25_competitor-researcher_social-media.md`, which covered competitors and the content mix. This report covers how to make each post.

Evidence key: **[Meta]** means Instagram's or Meta's own pages. **[Mosseri]** means his statements, usually reported by others. **[Study]** means data from a third-party tool. **[Blog]** means vendor advice with no data behind it. **(guess)** means my inference.

## 1. Summary

Instagram's ranking in late 2026 rewards three things above everything else: watch time, sends per reach (DM shares, which count most for reaching non-followers) and likes per reach. It also refuses to recommend unoriginal or reposted content, which is good news for a faceless account whose content is self-typeset problems and solutions. On audio, the key constraint is technical. Since June 2026 the Graph API can attach audio through `audio_configuration.audio_id`, but only tracks Meta has cleared for third-party use (original sounds plus Sound Collection), and only through Facebook Login with a linked Facebook Page. Popular songs baked into an uploaded file risk muting, blocking and lost reach, so Lemma should bake in royalty-free audio or a voiceover, and add trending audio in the app only when a person is posting. The one risk outside content craft is the owner's age. If the account holder is under 18, Teen Account rules (private by default, a parent needed to go public under 16) and the reported 18+ rule for Google indexing may apply, so check these before investing in SEO captions.

## 2. Findings

### 2.1 What the algorithm rewards (verified to the extent possible)

- **Top three signals: watch time, likes per reach, sends per reach.** Likes count slightly more for followers and sends count slightly more for non-followers [Mosseri, via [Buffer, Oct 2026](https://buffer.com/resources/instagram-algorithms/) and [Metricool](https://metricool.com/blog/instagram-reels-guide/), first stated January 2025].
- **Sends matter most for a new account.** Mosseri told Colin and Samir: "If you're a new creator, that's probably one of the most important metrics you could follow." He also said sends-per-reach is coming to Insights [Mosseri, via [Uppbeat, 2026-11-03](https://uppbeat.io/blog/creator-news/whats-working-on-instagram-right-now-carousels-and-sends-says-adam-mosseri)].
- **Saves are not one of the three named signals.** The brief's claim that "saves and sends are key ranking signals" is half right. Sends are confirmed. Saves appear only in third-party lists of engagement signals, such as [Later](https://later.com/blog/instagram-reels-algorithm/). Treat saves as a useful quality signal, not a confirmed top-three ranking factor.
- **The "sends are worth 3–5x a like" figure is not Mosseri's.** It traces back to CreatorFlow's own data, so don't cite it ([search summary](https://keywordseverywhere.com/news/instagram-algorithm-updates/)).
- **New accounts get auditioned.** Posts from small public accounts are shown to some non-followers, and posts that perform keep spreading. Mosseri: "We want to be a place where a new creator with a great idea can actually reach a massive audience" [Mosseri, via [Buffer](https://buffer.com/resources/instagram-algorithms/)]. Buffer also says recency matters more than before, with a growing share of impressions going to posts under 24 hours old (no source given).
- **Watch rates beat raw counts.** Mosseri: "Too often creators look at how many views a post got … but not at the [engagement] rate" [via [Buffer](https://buffer.com/resources/instagram-algorithms/)].
- **"Your Algorithm" topic controls** launched on Reels in December 2025 and now cover Feed and Explore. Users can add topics such as "math competitions" (Settings > Content Preferences) ([Later](https://later.com/blog/instagram-reels-algorithm/)). **(guess)** Clear topic signals (spoken keywords, on-screen text, caption) help Lemma get matched to students who pick math topics.

### 2.2 Music and audio

**Licensing: what an account can use**
- **Meta Sound Collection** is Meta's royalty-free library of roughly 14,000 or more tracks and sound effects. It is available to every account type and cleared for commercial use, including ads [Blog, citing the Instagram help center: [Soundstripe](https://www.soundstripe.com/blogs/instagram-music-library), [Lilach Bullock](https://www.lilachbullock.com/?p=194938)].
- **The full licensed catalog (popular songs)** is for personal and creator use. Business accounts see a reduced catalog, and switching to a **Creator** account restores the broader library [Blog: [Kontentino](https://www.kontentino.com/q-and-a/brands-vs-creators-instagram-rules/), [Sirency](https://www.sirency.com/blog/instagram-music-business-account)]. Boosted (paid) Reels cannot use licensed music ([Metricool](https://metricool.com/blog/instagram-reels-guide/)). **Action: make @lemma_math_prep a Creator account, not Business.**
- **Licensed tracks can be muted later** if Meta's deals with rights holders change. The post stays up but goes silent ([Instagram Help](https://help.instagram.com/iphone-app/329208821595430)). A muted track can reportedly be replaced only once ([Lilach Bullock](https://www.lilachbullock.com/instagram-audio-unavailable/)).

**What the Graph API can do (the important part for automated posting)**
- **The Audio API launched 2026-06-01.** It lets apps "search for and attach original sounds and Sound Collection music to Reels at creation time." `GET /ig_audio?audio_type=music|original_sound` returns trending audio when `search_query` is omitted ([Meta changelog](https://developers.facebook.com/documentation/instagram-platform/changelog.md), [Meta Audio API docs](https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/)).
- **Attaching audio:** pass `audio_configuration: { audio_id, audio_volume 1–100, video_volume 1–100 }` on `POST /{ig-user-id}/media`. "Reels with attached audio can't be previewed … the Reel will be published as configured" ([Meta Audio API docs](https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/)).
- **Limits:**
  - The API returns only audio "authorized for third party use," and the selection "may differ from the native app." Per the changelog, that means Sound Collection plus original sounds. **(guess)** Most chart hits are not available through the API.
  - The API requires a Business or Creator account with a linked Facebook Page, Facebook Login (or Unified Login), and the `instagram_basic` and `instagram_content_publish` permissions. It is **not supported with "Instagram API with Instagram Login."** If Lemma's poster uses Instagram Login, it cannot attach audio at all ([Meta Audio API docs](https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/); also [Agorapulse](https://support.agorapulse.com/en/articles/16020547-how-to-add-audio-to-instagram-reels)).
  - The docs only cover attaching audio to Reels. I found no documented way to add music to a carousel through the API, so **(guess)** carousel music has to be added by hand in the app.
- **Related API features:**
  - `trial_params` publishes Trial Reels (2025-12-03).
  - `is_ai_generated` sets the AI info label (2026-06-22).
  - Reels insights include `reels_skip_rate` (2025-12-03).
  - Since 2026-07-30, videos with copyrighted audio no longer return a `media_url` ([Meta changelog](https://developers.facebook.com/documentation/instagram-platform/changelog.md)).

**Baking a popular song into the video file**
- Meta matches the audio and video in uploads against files from rights holders (Rights Manager, plus Audible Magic per one firm). On a match, Instagram "might mute the audio, remove the Reel, lower its visibility, or block it in some countries." This is mostly automatic, and crediting the artist is no defence ([The IP Press, 2026-08-04](https://www.theippress.com/2026/08/04/why-your-viral-reel-got-muted-the-hidden-copyright-system-of-instagram-everyday-ip/); [Fox Music](https://www.foximusic.com/blog/instagram-reels-music-copyright-legal-guide/)).
- Instagram's originality page also says creators are "responsible for obtaining any necessary permissions" and that IP policy is separate from originality ranking ([Instagram Creators, 2026-04-30](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)).
- **Verdict:** never bake commercial songs into the file. Bake in only audio you own: a voiceover, synthesized sound effects, or a track from a royalty-free licence that explicitly allows social use.

**Trending audio vs original audio vs voiceover**
- **Trending audio** gives a Reel momentum ([Later](https://later.com/blog/instagram-reels-algorithm/)). In the app, a Reel's audio shows a small upward arrow when it is trending. You can also browse trending tracks in the Reels audio browser, or call `GET /ig_audio` with no query to get the trending list. **(guess, standard UI; not re-verified this run)**
- **Original audio** becomes a reusable "sound" that can spread when others remix it ([Later](https://later.com/blog/instagram-reels-algorithm/); [search summary](https://www.unfollr.com/blog/instagram-reels-tips)).
- **Voiceover:** Instagram transcribes speech, and "spoken keywords become searchable" ([Metricool](https://metricool.com/blog/instagram-reels-guide/)). Narration also counts as material creative input under the originality rules ([Original Content Guidelines](https://creators.instagram.com/original-content-guidelines/)).
- **Fit for math content (guess):**
  - Lo-fi or soft piano for "study with me" or worked-solution pacing.
  - A ticking clock or rising suspense for countdown and "can you solve it in 20 seconds" formats.
  - A sharp "ding" or bass drop on the answer reveal.
  - A faceless voiceover from the owner, or a clearly disclosed text-to-speech voice, works for explainers.
  - Most viewers watch muted, so the text on screen must carry the post on its own. The often-quoted "85% watch muted" figure is unverified ([Later summary](https://later.com/blog/instagram-reels-algorithm/)).

### 2.3 Reels structure

- **Length:**
  - The maximum is 3 minutes ([Later](https://later.com/blog/instagram-reels-algorithm/)).
  - Buffer's 2.7M-Reel study (Jan–Aug 2026, each account compared with its own average): 90–179 s Reels got about 7.4% more reach than baseline. Under 90 s was roughly neutral. 180 s or more lost reach, about 49% less per one write-up ([Buffer, 2026-11-12](https://buffer.com/resources/instagram-reels-length); [Tutkit](https://www.tutkit.com/en/news/1063-reels-length-reach-buffer)).
  - Later: a 30 s Reel with high completion beats a 3-minute Reel that loses viewers ([Later](https://later.com/blog/instagram-reels-algorithm/)).
  - Metricool puts average watch time at about 8.5 s per Reel ([Metricool](https://metricool.com/blog/instagram-reels-guide/)).
  - **Takeaway:** 15–30 s for "solve it" teasers, and 60–120 s only for full solutions that hold attention.
- **Hook:** guides cite the first 1–2 s ([Hootsuite](https://blog.hootsuite.com/instagram-tv/)), about 1.5 s ([Opus](https://www.opus.pro/blog/ideal-instagram-reels-length)), or 3 s ([Later](https://later.com/blog/instagram-reels-algorithm/)). Hooks that work: a question, a bold claim, an unexpected visual, or a specific promised outcome ([Later](https://later.com/blog/instagram-reels-algorithm/)). For Lemma **(guess)**: frame 1 already shows the problem plus a hook line such as "90% of AMC 10 takers miss this" (only use real numbers) or "Solve before the timer hits 0."
- **Pacing:** add a visual change (cut, zoom, new text) every few seconds, open a loop that pays off later, and follow setup, tension, payoff ([Metricool](https://metricool.com/blog/instagram-reels-guide/)).
- **On-screen text** is indexed for search. Keep it short and central, and always add captions ([Metricool](https://metricool.com/blog/instagram-reels-guide/)). Overlaid text that adds context also counts toward originality ([Original Content Guidelines](https://creators.instagram.com/original-content-guidelines/)).
- **Loopability and pause-and-solve (guess, based on the watch-time signal):**
  - End on a frame that leads straight back into the problem, so the replay feels seamless.
  - Use "Pause now" with a 3-2-1 before the reveal. Viewers who pause, rewatch or scrub add watch time.
  - Ask for the answer in comments (A–E) before the reveal.
- **Specs:**
  - 1080×1920 (9:16) ([Hopper](https://www.hopperhq.com/blog/instagram-reel-size/)).
  - Keep key content out of the top and bottom ~250 px ([Metricool](https://metricool.com/blog/instagram-reels-guide/)). A stricter, ads-derived zone clears the top 14%, the bottom 35% and 6% at each side ([search summary](https://posteverywhere.ai/blog/instagram-reels-aspect-ratio)).
  - The profile grid now shows a 3:4 crop from the centre of 9:16, cutting about 240 px from the top and bottom. Design covers so the title sits in the central 1080×1440 ([search summary](https://posteverywhere.ai/blog/instagram-aspect-ratios)). Sources disagree on this, so check it on the live grid.
  - Upload a custom cover rather than an auto-selected frame ([Metricool](https://metricool.com/blog/instagram-reels-guide/)).
  - Upload clean vertical exports. Low-quality uploads may be downgraded or cropped ([Metricool](https://metricool.com/blog/instagram-reels-guide/)).
- **Trial Reels** are shown only to non-followers, which makes them a way to A/B test hooks. Watch for watch time above your average, sends from non-followers and profile visits ([Metricool](https://metricool.com/blog/instagram-reels-guide/)). Eligibility is reported at 200+ followers for professional accounts or 1,000 for personal ones, unverified ([search summary](https://metricool.com/instagram-trial-reels/)). They can be published through the API with `trial_params` ([Meta changelog](https://developers.facebook.com/documentation/instagram-platform/changelog.md)).

### 2.4 Carousels

- **Mosseri (reported 2026-11-03):**
  - A carousel with music added can now appear in the Reels viewer.
  - A carousel someone scrolled past can resurface showing its second slide.
  - Carousels are "a deeper, richer format" that "drives more engagement even beyond time spent" ([Uppbeat](https://uppbeat.io/blog/creator-news/whats-working-on-instagram-right-now-carousels-and-sends-says-adam-mosseri)). Buffer reports the same point about Reels-feed eligibility ([Buffer](https://buffer.com/resources/instagram-algorithms/)).
  - **So yes: add music to carousels.** Note that music can only be added to photo-only carousels, not mixed photo-and-video ones ([Meta, 2023](https://about.fb.com/news/2023/08/music-and-collabs-on-instagram/)).
- **Reach vs engagement:** Reels get 36% more reach than carousels. Carousels get 12% more engagement, and about 109% more engagement per person reached (Buffer, 4M+ posts) ([Buffer](https://buffer.com/resources/instagram-algorithms/)).
- **Slide count:**
  - The maximum is 20 slides.
  - PostEverywhere's 2026 data (Dec 2025–Oct 2026): 7–10 slides performed 17% above each account's usual post ([PostEverywhere](https://posteverywhere.ai/blog/instagram-carousel-best-practices)).
  - Socialinsider's older 22M-post study: engagement dips after 3 slides and picks up again at 8 or more ([Socialinsider](https://www.socialinsider.io/data-geeks/Instagram-Carousel-Study.pdf)).
  - **Takeaway: 7–10 slides.**
- **Per-slide captions:** up to 20 captions, one per slide, which may increase dwell time ([Later](https://later.com/blog/instagram-reels-algorithm/)).
- **Slide 2 is a second hook (guess, from the resurfacing behaviour above):** write slide 2 so it works as the first slide a stranger sees, for example the problem restated with "Step 1 is the trap."
- **Swipe triggers (guess):**
  - A "→" arrow or "swipe for the trick" on slide 1.
  - Answer choices on slide 1 with the answer hidden on slide 3 or later.
  - Number the steps ("1/7") so the end feels close.
  - A final slide that asks viewers to send the post to a study partner.
- **Format:** 1080×1350 (4:5) or 1080×1440 (3:4). 3:4 now matches the grid shape ([search summary](https://posteverywhere.ai/blog/instagram-aspect-ratios)).

### 2.5 Captions, keywords, hashtags, CTAs

- **Hashtags:**
  - Instagram cut the maximum from 30 to 5 per post or Reel, reportedly announced by @creators on 2025-12-19 ([Business Today](https://www.businesstoday.in/technology/news/story/no-more-hashtag-stuffing-instagram-limits-hashtag-usage-to-just-5-per-reel-and-post-507444-2025-12-19)). Some users have seen in-app caps of 3 ([Storrito](https://storrito.com/resources/instagram-hashtag-limit-30-to-3-what-users-are-seeing/)).
  - Some sources say the help centre still says 30 ([Circleboom](https://circleboom.com/blog/how-many-hashtags-should-you-use-on-instagram-in-2026/)).
  - Mosseri: "hashtags don't help reach" [via [Buffer](https://buffer.com/resources/instagram-algorithms/)].
  - **Use 3, all niche:** #AMC10 #AMC12 #AIME (rotate in #mathcompetition).
- **Keywords > hashtags:** caption keywords, on-screen text, spoken words and alt text all feed discovery ([Metricool](https://metricool.com/blog/instagram-reels-guide/); [Business Today](https://www.businesstoday.in/technology/news/story/no-more-hashtag-stuffing-instagram-limits-hashtag-usage-to-just-5-per-reel-and-post-507444-2025-12-19)). Use the exact phrases students type, such as "2019 AMC 10A Problem 13" and "AIME practice" (this matches the prior report).
- **Google indexing:** since 2025-07-10, public posts from professional accounts can appear in Google results. Multiple secondary sources say this applies **only to accounts whose holder is 18 or over** ([Metricool](https://metricool.com/instagram-indexing-on-google/); [WordStream](https://www.wordstream.com/blog/instagram-posts-indexed-on-google)). Verify this against Meta's help pages before counting on it.
- **Caption length:**
  - Feed posts and carousels: 126–500 characters beat shorter captions (PostPlanify, 4,408 posts, Apr–Jul 2026, 152 accounts, so directional only).
  - Reels: length barely mattered, but captions over 500 characters reached fewer people ([PostPlanify](https://postplanify.com/blog/instagram-caption-length)).
  - Put the value in the first ~125 characters, the visible line before "more" ([Influencer Marketing Hub](https://influencermarketinghub.com/short-captions-vs-long-form/)).
- **CTAs (guess, tied to the confirmed signals):**
  - **Sends:** "Send this to the friend you're taking the AMC with." This is the CTA to prioritise, because sends are the confirmed signal for reaching non-followers.
  - **Comments:** "Comment A–E before you swipe."
  - **Saves:** "Save for your AIME review week."
  - Replying to comments correlated with 21% more engagement (Buffer 2026, correlation only) ([Buffer](https://buffer.com/resources/instagram-algorithms/)).

### 2.6 Posting time, frequency, collabs

- **Timing:**
  - Buffer (9.6M posts): best slots are Thu 9 a.m. and Wed 12 p.m. or 6 p.m. Wednesday is the best day and Fri/Sat the weakest. Sunday 8–10 p.m. is the best weekend slot ([Buffer](https://buffer.com/resources/when-is-the-best-time-to-post-on-instagram)).
  - Later (6M+ posts): 5 a.m. ([Later](https://later.com/blog/best-time-to-post-on-Instagram/)).
  - Metricool (24M posts): Mon/Tue 8 p.m. ([Metricool](https://metricool.com/best-time-to-post-instagram/)).
  - None of these studies is specific to teens. **(guess)** US high-schoolers are in class from about 8 a.m. to 3 p.m., and many schools now restrict phones. Post at 3:30–4:30 p.m. ET on weekdays, plus 7–9 p.m. ET Sunday–Thursday (homework and study time), and check Insights > "Most active times" after 30 days.
- **Teens on Instagram:** Pew's 2025 survey (1,458 US teens, Sept–Oct 2025) found "almost constant" Instagram use little changed since 2022. Girls are slightly more likely than boys to be near-constant users ([Pew, 2025-12-09](https://www.pewresearch.org/internet/2025/12/09/teens-social-media-and-ai-chatbots-2025/)).
- **Frequency:**
  - 3–5 Reels a week on a regular schedule beats sporadic daily bursts ([Later](https://later.com/blog/instagram-reels-algorithm/)).
  - Consistent posters get nearly 5x more engagement per post (Buffer, 100K+ users) ([Buffer](https://buffer.com/resources/instagram-algorithms/)).
  - Spread posts out rather than publishing back-to-back ([Buffer](https://buffer.com/resources/instagram-algorithms/)).
- **Collabs:**
  - Collab posts and the repost button are Instagram's sanctioned ways to share others' work with credit ([Buffer](https://buffer.com/resources/instagram-algorithms/); [Instagram Creators](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)).
  - Up to 3 collaborators per post ([Meta, 2023](https://about.fb.com/news/2023/08/music-and-collabs-on-instagram/)).
  - **(guess)** Good partners are school math clubs, math-circle accounts and student tutors posting jointly.
- **Teen Accounts (risk for the owner):**
  - Under-18 users are placed in Teen Accounts, which are private by default. Under-16s need a parent's approval to go public, and the default content setting is PG-13 ([Meta, 2025/2026](https://about.fb.com/news/2026/04/instagram-expands-teen-accounts-inspired-by-13-content-ratings/); [TechCrunch](https://techcrunch.com/2024/09/17/instagram-tightens-restrictions-on-teen-accounts-putting-parents-in-control)).
  - A stricter "Limited Content" option removes comments for teens who opt into it ([Meta](https://about.fb.com/news/2025/10/instagram-teen-accounts-13-movie-ratings/)). Some of the audience may never see or leave comments, which is another reason to favour sends and saves over comment-bait.
  - I found no source on whether under-18s can hold Creator accounts. **Check before setup.**

### 2.7 Originality and AI labels

- **Originality:**
  - Since 2026-04-30, the 2024 Reels originality rules also cover photos and carousels. Accounts that mainly re-upload others' work lose recommendations to non-followers but still reach followers. Eligibility is recalculated on a rolling 30-day basis and can be appealed in Account Status ([Instagram Creators](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)).
  - Borders, watermarks, speed changes, subtitles, caption credits and screenshots of others' work do **not** count as original. Overlaid text that adds context, narration and new graphics do ([Original Content Guidelines](https://creators.instagram.com/original-content-guidelines/)).
  - 75% of US recommendations now come from original posts ([Instagram Creators](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)).
  - **Implications for Lemma:** never post screenshots of AoPS or MAA pages, and never cross-post TikToks with watermarks. A typeset problem with Lemma's own solution is original. **(guess, but the rule's examples support it)** A bare MAA problem statement with nothing added is borderline, so always add a hook line, a difficulty tag and the solution.
- **AI:**
  - Since 2026-08-31, profiles that feature an **AI-generated person** without the "AI-generated profile" label lose recommendations. Creators who "simply use AI tools as part of their creative process don't need to add the label" ([Instagram Creators](https://creators.instagram.com/blog/ai-generated-profile-label); [TechCrunch](https://techcrunch.com/2026/08/31/instagram-puts-new-limits-on-undisclosed-ai-profiles/)).
  - Post-level "AI info" can be set through the API with `is_ai_generated` ([Meta changelog](https://developers.facebook.com/documentation/instagram-platform/changelog.md)).
  - **For Lemma:** don't use an AI avatar or face. If the voiceover is text-to-speech or the visuals are AI-generated and look photorealistic, set the AI info label **(guess: no rule found for AI voices or graphics)**.

## 3. Recommendations: copy / beat / ignore

| Practice | Verdict | Reason |
|---|---|---|
| Optimise every post for **sends** ("send to your AMC partner") | **Copy** | Mosseri calls sends the most important metric for new creators trying to reach non-followers. |
| Creator account (not Business) | **Copy** | It keeps the broader licensed music library while giving the same analytics. |
| Carousels with music, 7–10 slides, slide 2 written as a second hook | **Copy** | Carousels with music now enter the Reels viewer and resurface on slide 2. They also get the most engagement per person reached. |
| Trial Reels to A/B test hooks | **Copy** | Testing on non-followers costs nothing with existing followers, and it can be automated with `trial_params`. |
| Typeset originals with a voiceover or overlaid text | **Beat** (aggregator meme pages) | Since April 2026, aggregators can't be recommended, while original explainers can. |
| Graph API audio via `audio_configuration` (Sound Collection) for automated Reels | **Copy, with caveats** | It is the only legal way to attach library audio without the app. It needs Facebook Login and a linked Page, and the audio can't be previewed. |
| Baking chart songs into uploaded MP4s | **Ignore** | Automated matching mutes, blocks or limits these Reels, and crediting the artist is no defence. |
| Hashtag stuffing (more than 5) | **Ignore** | Use is capped at 5 and Mosseri says hashtags don't help reach. Keywords in text do. |
| Long 3-minute Reels | **Ignore** | Buffer found 180 s or more loses about half the reach. Stay at 90 s or less unless the solution truly needs it. |
| Posting at the studies' 5 a.m. or noon slots | **Ignore** | These are not teen-specific, and students are asleep or in class. Use after-school and evening slots, then follow Insights. |

---

## Lemma posting playbook (one page)

**Account setup:** Creator account (not Business). The account holder should be 18 or over, or a parent should co-manage it, to avoid Teen Account defaults and the reported 18+ rule for Google indexing. Verify both. Link a Facebook Page so the API's audio and trial features work.

**Formats (weekly):**
1. **"Solve it in 20 s" Reel, 15–30 s (3/week).**
   - Frame 1: problem plus hook line plus "AMC 10A 2019 #13" tag in the safe zone.
   - A ticking timer bar counts down, then "Pause now, 3-2-1."
   - The one-insight reveal lands on a "ding."
   - The last frame loops back to the problem.
   - Post 1 a week as a Trial Reel with an alternate hook.
2. **Solution carousel, 7–10 slides, 3:4 or 4:5, with music (3/week).**
   - Slide 1: problem, answer choices, "swipe for the trap →."
   - Slide 2: restate the problem with "Step 1."
   - Slides 3–8: one step each, numbered "n/9."
   - Then the boxed answer plus the common mistake.
   - Last slide: "Send this to your AMC partner. Next problem: link in bio."
3. **Worked-solution Reel, 60–90 s (1/week)** with the owner's voiceover (no face) and spoken keywords ("AIME 2023 Problem 5").
4. **Problem of the day image** on the other days, plus a Story poll (A–E).

**Audio rules:**
- Automated (API) Reels: bake in only the owner's voiceover and self-made sound effects, or attach Sound Collection tracks with `audio_configuration`, music at about 20–30 volume under the voice.
- Trending audio: add it in the app only when a person posts. Look for the trending arrow and pick lo-fi or suspense tracks.
- Never bake in commercial songs.
- Text on screen must carry the post with the sound off.

**Visual rules:** 1080×1920. Text stays in the central area (avoid the top ~250 px and the bottom ~35%). Custom covers with the title in the central 3:4. Same fonts and difficulty colours as the site. No watermarks or screenshots of other sites. If you use text-to-speech or AI imagery, set the AI info label.

**Caption template (under ~300 characters before the hashtags):**
```
Can you solve this AMC 10 problem in 20 seconds? ⏱   ← hook + keyword, first 125 chars
2019 AMC 10A, Problem 13 · © MAA · Medium · Geometry
Comment A–E before you swipe. Send it to your AMC partner.
Full solution + more practice: link in bio (lemma.math-prep.workers.dev)
#AMC10 #AMC12 #AIME
```
Write alt text on images with the problem ID and topic.

**Schedule (ET):**

| Day | Slot | Post |
|---|---|---|
| Sun | 8 p.m. | Carousel |
| Mon | 4 p.m. | Reel |
| Tue | 7:30 p.m. | Carousel |
| Wed | 4 p.m. | Reel |
| Thu | 7:30 p.m. | Carousel |
| Fri | 4 p.m. | Reel (Trial) |
| Sat | Morning | Problem-of-the-day image + Story poll |

- Reply to every comment within 1 hour of posting.
- Space posts at least 3 hours apart.
- Batch a week at a time.
- After 30 days, move the slots to Insights' "Most active times."

**Weekly review:**
- Sends per reach, average watch time vs account average, skip rate (`reels_skip_rate`), saves.
- Turn hooks that win as Trial Reels into main-grid posts.
- Drop any format that sits below average for 3 weeks.

**Never:** post problems from a contest held days ago before the MAA embargo lifts; post AoPS wiki text or images; post more than 5 hashtags; post an AI face.
