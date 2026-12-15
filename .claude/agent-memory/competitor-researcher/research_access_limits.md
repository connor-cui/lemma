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
- hypeauditor.com/instagram-category-math/ lists IG math accounts with followers + ER.

- For Instagram platform/API facts, fetch developers.facebook.com/documentation/instagram-platform/changelog.md (clean, dated) and creators.instagram.com/blog posts; most "2026 algorithm" pages are vendor blogs restating Buffer/Mosseri.

**How to apply:** for social research, fetch IG profiles directly and use CreatorDB for YouTube; flag engagement data as unavailable. Related: [[competitors-covered]].
- 2026-12-13: scheduled run had no WebFetch; WebSearch gives no per-reel view counts for the named quant accounts. Plan for it: lean on verified puzzle ideas and mark views unverified.
- 2026-12-14: WebFetch to www.instagram.com fails (host not in session network allowlist; owner must allow it). WebSearch only.
- 2026-12-15: same limits (instagram.com not resolvable). Search snippets only; simulate answers in python to verify ideas.
