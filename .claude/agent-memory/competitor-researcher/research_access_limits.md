---
name: research-access-limits
description: Which social platforms WebFetch can and cannot read, to save tool calls on social-media research
metadata:
  type: reference
---

As of 2026-11-25:
- instagram.com/<handle>/ via WebFetch returns follower count, bio, post dates and type (reel/carousel/image) but NO captions or likes.
- tiktok.com and youtube.com channel/video pages return nothing useful (title only).
- creatordb.app/creatorstats/<handle>/ gives YouTube subs, posting rate, engagement, top videos.
- WebSearch rarely surfaces follower counts; go straight to the profile URL.
- BIG UNLOCK: instagram.com/reel/<shortcode>/embed/captioned/ returns full caption, hashtags, LIKES and comment count (no views). Get shortcodes by asking WebFetch for post URLs on the profile page.
- vidiq.com/youtube-stats/channel/<UC id>/ gives subs, total views, uploads/28d, top-5 videos with views. CreatorDB slugs often 404 (mindyourdecisions, blackpenredpen, numberphile).
- Some IG profiles return nothing (andymath.com, tibees, numberphile, blackpenredpen handles) — handle may be wrong or blocked.
- (2026-12-11) instagram.com/popular/<topic-slug>/ lists 12 top reels WITH VIEW COUNTS (e.g. quant-interview-question, monty-hall-problem, birthday-paradox, math-puzzle). Some slugs return empty.
- (2026-12-11) plain instagram.com/reel/<code>/ (not embed) gives alt text + comment samples, which reveal what the puzzle is.
- (2026-12-11) vidiq.com/youtube-stats/channel/@<handle>/videos/index.md lists last 48 uploads with views + durations (best YouTube source).
- No video-frame tooling in this agent (no Bash): hooks/transitions/voice can't be verified; ask the Lead to pull frames.
- hypeauditor.com/instagram-category-math/ lists IG math accounts with followers + ER.

- For Instagram platform/API facts, fetch developers.facebook.com/documentation/instagram-platform/changelog.md (clean, dated) and creators.instagram.com/blog posts; most "2026 algorithm" pages are vendor blogs restating Buffer/Mosseri.

- (2026-12-11) Meta system cards are the best primary ranking source: transparency.meta.com/features/explaining-ranking/ig-reels-chaining/ (ig-explore, ig-search, ig-comments too); /ig-reels/ 404s. help.instagram.com pages return nothing; use facebook.com/help/instagram/<id> instead. Mosseri's own IG posts read fine via /p/<code>/embed/captioned/.
- (2026-12-11) Working /popular/ slugs: probability, logic-puzzle, geometry-puzzle, math-animation, riddle, math-riddle, probability-puzzle (weak). brain-teaser returns empty.
- keywordseverywhere.com/news/instagram-algorithm-updates/ is a dated tracker of confirmed IG changes with primary links, plus a debunk list.

**How to apply:** for social research, fetch IG profiles directly and use CreatorDB for YouTube; flag engagement data as unavailable. Related: [[competitors-covered]].
