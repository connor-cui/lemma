# Launch video craft: a human-feeling 20-35 s vertical Reel for Lemma

Date: 2026-11-26. Author: competitor-researcher. Builds on `reports/2026-11-25_competitor-researcher_reels-craft.md` (ranking signals, audio licensing, safe zones, originality rules), which is not repeated here.

## 1. Summary

The best guidance found says the same thing several ways: build the film around one promise, not a tour of features. Let the real product carry the proof, using held, readable shots. Spend motion and sound only on moments that carry information. What makes a video look cheap or "AI-made" is motion and sound with no purpose, such as decorative kinetic type, stock fade-ins, a whoosh on every cut, gradients everywhere, and numbers the product never produced. The fix is restraint, real data, a consistent house style, and audio events tied to things the viewer can see. For Lemma that means one solved AMC problem shown end to end, with about 2 supporting beats, a single earned celebration, a 2-3 s CTA end card, and an original mix at about -14 LUFS integrated with a -1 dBTP peak (community consensus, not a Meta spec).

**Source gaps (read this first):** I found no making-of or editor breakdown for Linear, Raycast, Notion, Figma, Strava, or Apple Fitness launch films. Linear appears only through a third party's analysis of its Asks launch. The Browser Company appears only through a 2023 write-up of its channel strategy. Apple's HIG Motion page did not render, and the BBC subtitle guide blocked fetching. Where this report talks about those brands, it is a **guess** from general knowledge, and it is labelled as one. The strongest sourced material came from open-design.ai (two long craft essays), Screen Studio's docs, Duolingo's design blog, Netflix's subtitle spec, Creative Boom's 2026 survey of creatives, and Meta engineering.

## 2. Findings

### 2.1 Story structure for 20-35 s

- **One promise, not a feature tour.** The common failure is to "give every feature five seconds": viewers "have seen six things move" but have no reason to care. The fix is to pick one promise and build an evidence chain for it. Open-design's worked example is a four-step chain (request arrives, becomes a tracked item, gets an owner, requester sees a response). It uses Linear's Asks launch ("Requests become issues") as the model ([open-design.ai, launch storytelling](https://open-design.ai/blog/product-launch-video-storytelling/)).
- **Cut on completed ideas, not on a duration target.** The essay rejects "an arbitrary fifteen-second slice" and says "choose the cut points by completed ideas before choosing them by channel duration." A label shown for "a fraction of a second" is not evidence ([same](https://open-design.ai/blog/product-launch-video-storytelling/)).
- **The opening is one clear problem with context.** The essay prefers "a single unanswered request, shown with enough context" over "twelve overlapping chat windows" with a warning sound ([same](https://open-design.ai/blog/product-launch-video-storytelling/)).
- **The ending lets the result settle, then makes one ask.** "Let the decisive result settle before introducing the next action." It warns against "four competing buttons" ([same](https://open-design.ai/blog/product-launch-video-storytelling/)).
- **About 30 s is the maker norm for launches.** A Product Hunt thread opens with "It tells the story in 30 seconds. Or at least it should." A maker there built a featured launch video alone in Jitter in about 3 hours. Another advises making a rough cut first, showing it to about 5 people who don't know the product, and only then polishing ([Product Hunt discussion](https://www.producthunt.com/p/general/how-do-you-make-your-product-hunt-launch-video)).
- **Design for mute.** Descript's January 2025 launch-video guide suggests skipping voiceover so the video works on mute ([Descript via search summary](https://descript.com/blog/article/product-launch-videos)). The prior report notes Reels on-screen text is indexed for search, so the text track does double duty.
- **Pacing.** Short-form advice is a visual change every few seconds, an open loop that pays off, and a setup-tension-payoff shape ([Metricool](https://metricool.com/blog/instagram-reels-guide/), cited in the prior report). Reconciling that with "hold long enough to read" (**guess**, my synthesis): the *frame* changes often (a small zoom, the cursor arriving, an answer locking in), but the *idea* changes rarely. That gives a fast-slow-fast curve. The hook is quick (0-2 s). The core demo is one continuous, slower beat where the viewer reads. Two quick proof beats follow, then the CTA holds still.
- **Feature count (guess, consistent with the one-promise source):** one hero flow plus at most 2 supporting glimpses. For Lemma: solve a real problem, then optionally a "progress" glimpse and a "topic or contest choice" glimpse.

**Proposed 28 s structure for Lemma (guess, built from the sources above):**

| Time | Beat | What's on screen | Text (max) | Sound |
|---|---|---|---|---|
| 0.0-2.0 | Hook | A real AMC problem already on screen, timer visible | "Can you solve this AMC 10 problem?" (7 words) | Near-silence, one soft tick |
| 2.0-11.0 | Problem to attempt | Cursor or tap picks an answer; eased zoom onto the choice | "Real past problems. Free." | Quiet pulse starts; one click sound on the tap |
| 11.0-15.0 | Payoff | Answer confirmed, solution step revealed | (none; let the UI speak) | One meaningful hit on the confirm; brief drop-out after |
| 15.0-22.0 | Proof (2 glimpses max) | Real topic/contest selector; real progress view, if it exists | 3-5 words each | Pulse continues, no whooshes |
| 22.0-25.0 | Celebration | Only if Lemma shows one for a real event (e.g. streak or set complete) | (none) | Single rising motif |
| 25.0-28.0 | CTA, held still | Logo + URL, nothing moving | "Free AMC & AIME practice · lemma.math-prep.workers.dev" | Motif resolves, then 0.5 s of silence (it loops cleanly) |

### 2.2 What makes product videos look cheap or AI-generated, and what to do instead

- **Motion for motion's sake.** Creative Boom's 2026 survey of creatives lists "motion for motion's sake" and "kinetic typography on social posts and motion-heavy SaaS demo reels that move a great deal while communicating very little." The article calls this a kind of dishonesty, because animation can make work look like more than it is ([Creative Boom, 10 trends creatives are over in 2026](https://www.creativeboom.com/insight/10-trends-creatives-are-so-over-in-2026/)).
- **AI defaults.** Creatives in the same survey name "gradients for everything," the four-pointed AI star, "glass everything" (glassmorphism / Liquid Glass), bento grids, and "safe, inoffensive, templated designs" ([Creative Boom](https://www.creativeboom.com/insight/10-trends-creatives-are-so-over-in-2026/)).
- **Stock fade-ins.** One UI designer calls the AI default "a stock fade-in with a staggered delay." Good brands' motion "matches the thing": Stripe's motion is precise and Duolingo's is bouncy, while generic fade-ins match nothing ([Kosta Canatselis, "Spot the slop"](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), via search summary).
- **Identical motion language and fake specificity.** AI-factory channels' motion "looks identical." AI scripts "hedge," and claims and stats go unsourced ([AutoAE, human-made in the AI-slop era](https://autoae.online/blog/how-to-make-youtube-videos-look-human-made-ai-era)). Gibberish or nearly correct in-scene text is a classic AI tell ([Opus, 12 tells](https://www.opus.pro/blog/ai-slop-aesthetic-12-tells), via search summary).
- **Whooshes carry little information.** "A decorative whoosh can add energy, but it contributes less factual information." Keep "a limited family of transition sounds" ([open-design.ai, sound design](https://open-design.ai/blog/sound-design-product-videos/)). I found no source naming whoosh-on-every-cut as an AI tell, so treat that part as practitioner consensus, not data.
- **Remedy that helps most: a consistent house style.** A recurring branded layer (title card, lower thirds, end card in the same shape every time) "signals a deliberate creator rather than a content farm" ([AutoAE](https://autoae.online/blog/how-to-make-youtube-videos-look-human-made-ai-era)). For Lemma (**guess**): reuse the site's own fonts, colours and difficulty tags in every overlay, so the video looks like the product rather than a template.
- **3D tilted phone mockups and constant push-ins:** no 2024-26 source found that names them. **Guess:** they read as template-made because Rotato/Canva-style presets are everywhere, and Lemma is a web app, so a tilted iPhone is also inaccurate. Show the real browser viewport, cropped flat, or a plain rounded frame.
- **Fake numbers.** Don't show invented user counts, scores or leaderboards. Beyond the ethics, the prior report's originality and AI-label rules reward authenticity. If Lemma has no users to show yet, show the problem count or the contest years covered, and only if they are true.

### 2.3 Screen-recording craft

- **Cursor.** Screen Studio offers cursor animation styles "Smooth, Medium, Rapid and None." Smooth or slow suits steady presentation-style videos; rapid suits showing responsiveness ([Screen Studio, Animations](https://screen.studio/guide/animations); [Screen Studio guide index](https://www.screen.studio/help)). Use a subtle click effect with consistent colour and size, enlarge the cursor, and hide it when idle ([Screen Studio help](https://www.screen.studio/help); [TechPP, Oct 2026](https://techpp.com/2026/10/02/how-to-turn-screen-recordings-into-polished-demos/)).
- **Zoom for reading, not drama.** Screen Studio's "Focused" screen animation "stabilizes quickly, making it easier to follow and read the content." "Smooth" is "great for more creative content that is not focused on reading" ([Screen Studio, Animations](https://screen.studio/guide/animations)). Lemma's video is about reading a math problem, so use Focused. "Use zoom to clarify, not to decorate" ([TechPP](https://techpp.com/2026/10/02/how-to-turn-screen-recordings-into-polished-demos/)).
- **Slow down when recording.** Auto-zoom tracking can lag fast click sequences and produce "dizzying rapid zooms" ([DEV review](https://dev.to/pickuma/screen-studio-review-the-macos-screen-recorder-that-makes-every-recording-look-produced-3a02), via search summary). Record deliberately and keep pauses between clicks.
- **Motion blur is optional and adjustable** ([Screen Studio, Animations](https://screen.studio/guide/animations)). **Guess:** keep it low, because math text smears under blur.
- **Looping.** The cursor can return to its start position at the end, so a social clip loops ([Screen Studio help](https://www.screen.studio/help)). This matters for Reels, where replays count.
- **Truthful timing.** Don't play a completion cue at the click if the UI is still processing, because it misrepresents speed ([open-design.ai, sound design](https://open-design.ai/blog/sound-design-product-videos/)). The same applies to speed-ramps: show the real response.
- **Practical for Lemma (guess):** Screen Studio is macOS-only and the owner is on Windows 11. Record the site at a 1080x1920-friendly window size (or in a mobile viewport via browser devtools), then do eased zooms in the editor. Use a real account state and a real past AMC problem. Crop the browser chrome or use one plain frame for the whole video.

### 2.4 On-screen typography and copy

- **Reading speed.** Netflix's English subtitle spec allows up to **20 characters per second** for adult programmes and **17 cps** for children's, with at most **42 characters per line** and **two lines** ([Netflix Timed Text Style Guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide)). Lemma's audience is teens reading while scrolling, so use the 17 cps figure. A 35-character line needs about 2 s on screen, and the hook line needs at least that.
- **Not too many labels.** A label flashed for a fraction of a second is not evidence ([open-design.ai](https://open-design.ai/blog/product-launch-video-storytelling/)). Creatives are tired of both "lazy minimalist typography" and maximalist type that is "hard to read" ([Creative Boom](https://www.creativeboom.com/insight/10-trends-creatives-are-so-over-in-2026/)).
- **Voice.** Take a side instead of hedging, and be specific ([AutoAE](https://autoae.online/blog/how-to-make-youtube-videos-look-human-made-ai-era)). **Guess for Lemma:** short, plain student language ("Real AMC problems. Free. No account needed," if that last part is true), never ad-speak like "Unlock your potential."
- **Placement.** Keep text in the central safe area (avoid the top ~250 px and the bottom ~35%), as already set in the prior report.
- **Rule of thumb (guess, from the sources above):** one idea per shot, at most ~7 words per card and ~5 text cards in the whole video, and no text over the math while the viewer is meant to read it.

### 2.5 Sound design without licensed music

- **Every sound must justify itself.** "If you cannot explain what a sound helps the audience notice or feel at that moment, try removing it." "A subtle sound repeated every half-second can become more intrusive than a stronger sound used once" ([open-design.ai, sound design](https://open-design.ai/blog/sound-design-product-videos/)).
- **Hits on meaningful events.** "A final confirmation can deserve more emphasis than opening a dropdown." Use an action cue at the press and a separate completion cue at the visible ready state. Don't reuse one success sound for navigation and completion. "Choose the event first, then place the sound" ([same](https://open-design.ai/blog/sound-design-product-videos/)). Material Design also says secondary UI sounds should play less often ([Material, Applying sound to UI](https://m2.material.io/design/sound/applying-sound-to-ui.html)).
- **Silence as contrast.** "Silence is not an absence of production effort." Opening up the soundtrack around a final result can feel more confident than one more impact. But silence can't hide a missing visual ([open-design.ai](https://open-design.ai/blog/sound-design-product-videos/)). Silence also loses power if overused ([SFX Engine tips](https://sfxengine.com/blog/sound-design-tips-for-video-editors), via search summary).
- **Timbre.** Practitioner claims: low sounds read expensive and bright ones read cheap; descending pitch suggests closure or failure ([Motion.so, psychology of sound design](https://motion.so/blog/hidden-psychology-of-sound-design), via search summary; treat as opinion). For Lemma's "correct" hit, use a rising interval. Keep descending figures for the end card's resolve.
- **Non-generic beat (guess):** build the bed from sounds tied to the subject rather than a stock trap loop. Examples: a pencil tap or a ticking timer as the hi-hat, a soft synth pluck pitched to a simple interval, and the confirm hit as the downbeat of the drop. Keep it in one key and tempo, and make the edit cut on the beat only where an idea completes. This also stays inside Instagram's "original sound" path covered in the prior report.
- **Loudness.** Meta normalizes at playback using loudness metadata (xHE-AAC). It brings "the average loudness of all sessions to the same target level" but publishes no target number ([Meta Engineering, 2023-04-11](https://engineering.fb.com/2023/04/11/video-engineering/high-quality-audio-xhe-aac-codec-meta/)). Community targets are -14 LUFS integrated with a -1 dBTP true peak and 5-8 LU loudness range ([DEV, LUFS -14 for Reels](https://dev.to/arthurvalle1_a2586dd2b4bc/mastering-for-reels-tiktok-and-youtube-shorts-the-lufs-14-standard-2ck5)). One vendor says about -16 ([vendor page](https://d1lex0gkhzvix9.cloudfront.net/tiktok-instagram-reels-loudness)). Use -14 / -1 dBTP. Because normalization happens at playback, over-limiting louder than that only costs dynamics.
- **Mix order.** Add layers one at a time, and move or remove a clashing effect rather than just turning it down ([open-design.ai](https://open-design.ai/blog/sound-design-product-videos/)). Keep the original captured audio in the project ([same](https://open-design.ai/blog/sound-design-product-videos/)).

### 2.6 Celebration moments

- **Duolingo: timing first, one transformation, earned moments.** "Timing is everything in animation." The team ran "multiple passes of rough animation" to tune "rhythm and energy." They dropped busier multi-element concepts because they "weren't scaleable." The final streak milestone is one idea (Duo becomes a phoenix), and the celebration is a change to the character itself, not an overlay. The earlier balloon version was "cute, but not quite celebratory enough." Celebrations are reserved for real milestones (one week, one month, 100 days, one year) ([Duolingo blog, streak milestone animation](https://blog.duolingo.com/streak-milestone-design-animation)).
- **Apple Fitness (indirect evidence).** Apple Support threads are full of users asking how to get the ring-closing "fireworks" back after they stopped appearing, and one notes the haptic and sound vanished with it ([Apple Community, Activity rings fireworks](https://discussions.apple.com/thread/252009834); [thread 256065889](https://discussions.apple.com/thread/256065889)). **Inference:** a celebration tied to a real achievement is valued enough that people miss it. It works because it is rare and earned, not because of how big it is. No Apple design-intent source was found.
- **Strava, Linear:** no sourced material found. **Guess:** Strava's restrained trophy and PR badges, and Linear's minimal completion motion, follow the same pattern of small, on-brand, earned moments.
- **Rules for Lemma (synthesis):** (a) Celebrate only an event the real product celebrates. Don't add confetti in the edit that the site doesn't have, because that is the same truthfulness problem as a fake success chime ([open-design.ai](https://open-design.ai/blog/sound-design-product-videos/)). (b) Celebrate once per video, at the payoff. (c) Make it the product's own visual language (difficulty colour, the solved state) rather than generic confetti or trophy stock. (d) Give it the video's one big sound moment, then a beat of quiet. (e) Never show a leaderboard with fake names or numbers.

## 3. Recommendations: copy, beat, ignore

| Item | Call | Reason |
|---|---|---|
| One-promise evidence chain (Linear Asks pattern) | **Copy** | It is the clearest sourced structure, and Lemma's promise ("real AMC problems, free, instant feedback") fits one flow. |
| Duolingo-style earned, single celebration | **Copy** | It is sourced and on-brand. A celebration that is part of the product also passes the truthfulness test. |
| Screen Studio "Focused" zoom and smooth cursor look | **Copy** (with a Windows tool) | Reading math is the point, and Focused is designed for reading. |
| Netflix 17 cps reading rule | **Copy** | It is a hard, published number that teen viewers' scroll speed makes even more important. |
| Generic SaaS reels (kinetic type, gradients, tilted mockups, whooshes) | **Beat** | Creatives are publicly tired of these looks, so a restrained, real-UI video stands out against them. |
| Browser Company personality vlogs | **Ignore for now** | They depend on on-camera founders, and Lemma's launch is faceless. Revisit if the owner ever appears on camera. |
| Chasing a single loudness number beyond -14 / -1 dBTP | **Ignore** | Meta normalizes at playback, so extra loudness gains nothing. |

## 4. Editor's checklist (15 rules)

1. **One promise.** Write it in under 8 words before editing. Every shot must prove it, and anything that doesn't gets cut.
2. **Hook in 0-2 s with a real problem already on screen.** No logo intro, no title card first.
3. **One hero flow plus no more than 2 supporting glimpses.** No feature tour.
4. **Cut on completed ideas.** Every shot ends after its idea lands (answer locked, step shown), not at a fixed beat count.
5. **Reading time:** text on screen for at least (characters / 17) seconds plus 0.5 s. At most ~7 words per card and ~5 cards in total.
6. **No text over math the viewer is reading.** Text sits in the central safe area (avoid the top ~250 px and the bottom ~35%).
7. **Real UI, real data, real past problems.** No invented counts, users, scores or leaderboards. Credit the contest (e.g. "2019 AMC 10A #13").
8. **No tilted 3D phone mockups.** Use the flat browser or mobile viewport, cropped the same way throughout, or one plain frame for the whole video.
9. **Zoom only onto the point of interest,** with eased in/out (fast-stabilizing, "Focused"-style), at most 1 zoom per idea, and hold still while the viewer reads. No constant push-ins.
10. **Cursor:** enlarged, smoothed, subtle and consistent click ring, hidden when idle. Record slowly, with pauses between clicks.
11. **Motion matches the brand.** Use Lemma's own fonts, colours and difficulty tags. No stock staggered fade-ins, gradients, glass or bento panels.
12. **Every sound has a visible cause.** The tap gets a click, the confirm gets the one big hit, and nothing plays on menu moves. Use one transition-sound family at most, and no whoosh on every cut.
13. **Use silence once, on purpose.** Drop the bed for about 0.5-1 s right after the payoff or celebration.
14. **One earned celebration,** using the site's own success state. Only celebrate what the product really celebrates, and do it once.
15. **Ending:** a still end card with one CTA (the URL) held for at least 2.5 s. The cursor or framing returns to the opening state so the Reel loops. Master to about -14 LUFS integrated, -1 dBTP peak. Show a rough cut to 3-5 people who don't know Lemma before polishing.

## 5. Open questions

- Making-of material for Linear, Raycast, Notion, Figma, and Apple launch films (try the credited studios on Vimeo or Behance, or interviews with their video producers; Raycast lists a Video Producer role at [raycast.com/careers](https://raycast.com/careers)).
- Which Windows tool best replicates Screen Studio's auto-zoom and cursor smoothing (candidates to test: FocuSee, CapCut desktop, DaVinci Resolve with manual keyframes). Not researched here.
- Whether Lemma currently has any built-in celebration state to film. If not, skip the celebration beat rather than faking one.
