# Running an Instagram account for Lemma with an AI agent (state as of late Nov 2026)

Scope: what a small personal system (Claude Code on Windows plus a few scripts) needs to plan, create, publish and measure posts on an Instagram account for Lemma (free AMC practice site), within Meta's rules. Research done 2026-11-25. Meta changes this API often; every number below should be re-checked against the linked page before building.

## 1. Official API path: account type, login flavour, Facebook Page, app setup, permissions, access level, tokens

### Takeaway
Use the **Instagram API with Instagram Login** (host `graph.instagram.com`): it needs an Instagram **professional account (Business or Creator)** but **no Facebook Page**, and **Standard Access (no App Review, no Business Verification) is enough when the app only serves an account you own and have added to the app**. Tokens are long-lived for 60 days and must be refreshed by a scheduled job before they lapse. The old Instagram Basic Display API is dead (shut down 4 Dec 2024).

### Cited Findings
- Meta now documents three setups: **Instagram API with Instagram Login**, **Instagram API with Facebook Login**, and a newer **Unified Login** that the overview page recommends for new integrations. — [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- Comparison from the overview page: Instagram Login uses Instagram credentials, **does not require a Facebook Page**, host `graph.instagram.com`, Instagram User access token, `instagram_business_*` permissions. Facebook Login uses Facebook credentials, **requires a Facebook Page linked to the IG account**, host `graph.facebook.com`, Facebook User/Page token, `instagram_*` plus Page permissions. Hashtag search, product tagging and partnership ads are only on the Facebook Login path. — [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- App users need an Instagram **professional account (business or creator)**. — [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- Instagram Login permissions: `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments`, `instagram_business_manage_messages`; insights use `instagram_business_basic` + `instagram_business_manage_insights`. — [Overview](https://developers.facebook.com/docs/instagram-platform/overview/); [Insights](https://developers.facebook.com/docs/instagram-platform/insights)
- Facebook Login permissions for publishing: `instagram_basic`, `instagram_content_publish`, `pages_read_engagement` (plus `ads_management`/`ads_read` if the user has a Business Manager role on the Page). — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- **Access levels:** Standard Access is the default, intended for people with roles on the app / development / testing, and "is enough if the app only serves accounts you own or manage." Advanced Access (needed to serve accounts you don't own) requires **App Review and Business Verification**. — [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- Business-login guide: "Standard Access is sufficient if you own or manage those accounts and have added them to your app in the Dashboard." — [Business Login for Instagram](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)
- Setup: add the **Instagram product** to a Meta app in the App Dashboard, configure Business login settings, register an OAuth redirect URI (Dashboard may add a trailing slash), launch the login via the Embed URL / `https://www.instagram.com/oauth/authorize` with `client_id`, `redirect_uri`, `response_type=code`, `scope`. — [Business Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)
- **Deprecated scope names:** `business_basic`, `business_content_publish`, `business_manage_comments`, `business_manage_messages` were replaced by `instagram_business_*` and deprecated **27 Jan 2025**. Any tutorial/MCP server still using the old names is stale. — [Business Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)
- **Tokens:** auth code valid 1 hour, single use → short-lived token via `POST https://api.instagram.com/oauth/access_token` → long-lived token via `GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token` (valid **60 days**, `expires_in` ≈ 5,183,944 s; must be done server-side so the app secret isn't exposed) → refresh via `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token`. Refresh requires: token at least **24 hours old**, still valid, and `instagram_business_basic` granted. "A token not refreshed within 60 days expires and cannot be refreshed." — [Business Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)
- Overview page also states short-lived token = 1 hour, long-lived = 60 days, refreshable. — [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- **Basic Display API (DEPRECATED, do not use):** Meta announced 4 Sep 2024 that it would no longer be available from **4 Dec 2024**; all requests return errors; "there will no longer be a set of Instagram APIs for consumer developer apps" — i.e. personal (non-professional) accounts have no API at all. — [Meta dev blog, Sep 2024](https://developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api); [Zapier deprecation note](https://help.zapier.com/hc/en-us/articles/32429170578317-Instagram-app-deprecation-on-Dec-4-2024); [TechCrunch](https://techcrunch.com/2024/12/06/instagram-locks-out-developers-of-third-party-consumer-apps)
- Meta developer registration: sign in with a Facebook account, agree to the Platform Terms and Developer Policies, complete account verification, then get the App Dashboard. — [Register as a Meta Developer](https://developers.facebook.com/docs/development/register/)

### Inferences
- For Lemma, the cheapest legitimate path is: owner converts the IG account to Creator or Business → owner registers as a Meta developer (this needs a Facebook account, even though the Instagram Login path doesn't need a Page) → creates one app with the Instagram product → adds the Lemma IG account as a tester/role on the app → runs the OAuth flow once → stores the long-lived token locally (e.g. Windows Credential Manager or a gitignored `.env`) → a scheduled task refreshes it every ~30–50 days. No App Review should be needed since only one owned account is served.
- The token refresh is the main ongoing failure mode: if the PC is off for 60+ days and nothing refreshes it, the owner has to re-run OAuth. Running the refresh on Cloudflare (Workers cron, which the owner already uses for the site) would be more reliable than a home PC, but then the token/app secret live in Cloudflare secrets.
- Hashtag search and product tags aren't needed for a math-problem account, so losing them on the Instagram Login path costs nothing.

### Gaps
- I could not find an explicit statement in the fetched pages on whether the app must be switched from Development to Live mode for Standard-Access own-account publishing, or the exact "add Instagram tester" steps in the 2026 dashboard; the overview page notes Standard Access "may also limit features, so test apps may not work fully." Verify in the dashboard.
- Unified Login (recommended for new integrations) uses Business Integration System User tokens; I did not research whether it suits a single personal account — it appears aimed at businesses with a business portfolio.

## 2. What can be published, media requirements, rate limits, insights and comments

### Takeaway
Single images (JPEG only), carousels (up to 20 items), Reels, videos and Stories can all be published via the API; **images must sit at a publicly reachable URL** at publish time (Meta fetches them), and videos can alternatively use resumable upload (Facebook Login path only). The publish cap is documented as **100 API-published posts per rolling 24 h** (one page section and Metricool say 50 — either is far above Lemma's needs). Insights (views, reach, likes, comments, saves, shares) and comment management are available with extra permissions; `impressions` and `plays` are deprecated in favour of `views`.

### Cited Findings
- Publishing is a two-step flow: `POST /<IG_ID>/media` (with `image_url` or `video_url`, `media_type`, optional `is_carousel_item`) returns a container ID; for carousels create a parent container with `media_type=CAROUSEL` and `children` (up to 20 IDs); then `POST /<IG_ID>/media_publish` with `creation_id`. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- Supported: single image (**JPEG only**; MPO/JPS not supported), video, Reels (`media_type=REELS`), trial reels (`trial_params`), Stories (`media_type=STORIES`), carousels of up to 20 images/videos. Carousel items are cropped to the first image's aspect ratio (default 1:1). — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- Media "must be hosted on a publicly accessible server at the time of the attempt"; URLs should be US-ASCII. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/); [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- Resumable video upload (`upload_type=resumable`, `rupload.facebook.com`) is only for apps using Facebook Login for Business. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- **Feed image spec:** JPEG, max 8 MB, aspect ratio **4:5 to 1.91:1**, width 320–1440 px (scaled), sRGB. — [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- **Reels spec:** MOV/MP4 (moov atom at front, no edit lists), H.264 or HEVC, AAC audio ≤48 kHz, 23–60 fps, max 1920 px wide, 9:16 recommended, ≤25 Mbps, **3 s – 15 min**, ≤300 MB; cover JPEG ≤8 MB. — [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- **Stories:** image JPEG ≤8 MB, 9:16 recommended; video 3–60 s, ≤100 MB; **link, poll and location stickers can't be published via API** (user mentions are supported). — [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- Carousel: up to 20 items, **Reels can't be in carousels**, no per-child captions/alt text. — [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- `alt_text` is supported for image posts only (not Reels/Stories). Shopping tags and filters not supported. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- **AI disclosure field:** set `is_ai_generated=true` on the container (on carousels, only the parent container; setting it on children errors). — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- Containers expire if not published within **24 hours**; status via `GET /<container>?fields=status_code` (EXPIRED, ERROR, FINISHED, IN_PROGRESS, PUBLISHED); poll once per minute for no more than 5 minutes. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- **Rate limits:** "100 API-published posts within a 24-hour moving period" (carousel counts as one), check via `GET /<IG_ID>/content_publishing_limit` — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/); the same page's carousel section says 50, and Metricool's help center also says 50/24 h — [Metricool help](https://help.metricool.com/en/article/main-differences-between-free-and-premium-plans-1udj06m/). **Conflict noted.** Also 400 containers per rolling 24 h — [IG User Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)
- General call budget: Instagram Business Use Case rate limiting, calls per 24 h = 4800 × number of impressions. — [Overview](https://developers.facebook.com/docs/instagram-platform/overview/)
- **Insights:** `GET /<MEDIA_ID>/insights` and `GET /<IG_ACCOUNT_ID>/insights`; professional accounts only; some account metrics unavailable under **100 followers**; account metrics stored up to **90 days**; unavailable data returns empty, not 0. — [Insights](https://developers.facebook.com/docs/instagram-platform/insights)
- **Deprecated metrics:** `impressions` deprecated for v22.0+ and for all versions on **21 Apr 2025** for media created after 2 Jul 2024; `views` introduced for FEED/STORY/REELS; `plays` and `clips_replays_count` deprecated. — [Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/); [Instagram Platform changelog](https://developers.facebook.com/docs/instagram-platform/changelog); [Metricool on impressions→views](https://help.metricool.com/en/article/instagram-replaces-impressions-with-views-what-you-need-to-know-ustr2f)
- Comments management is the `instagram_business_manage_comments` permission (Instagram Login); DMs are `instagram_business_manage_messages` with separate messaging rate limits (e.g. Private Replies 750/hour for post/reel comments). — [Overview](https://developers.facebook.com/docs/instagram-platform/overview/)

### Inferences
- Lemma's daily problem image fits the API well: render a 1080×1350 (4:5) or 1080×1080 JPEG in sRGB, upload it to a public URL, create a container, publish. A 3–10 slide solution carousel is also straightforward. Avoid PNG output from the renderer; convert to JPEG.
- The owner already runs a Cloudflare Workers site (lemma.math-prep.workers.dev); a public path such as `/social/2026-11-25.jpg` or an R2 bucket would satisfy the "public URL" requirement with no new hosting. Unlisted-but-public is fine; the file can be removed after publishing succeeds.
- Reels need real video encoding (ffmpeg on Windows works) and on the Instagram Login path must be fetched from a public URL (resumable local upload is Facebook-Login-only).
- Stories with link stickers can't be automated; announcements pointing to the site should go in captions/bio link or be posted manually.
- With under 100 followers early on, some account-level insights will be empty; per-post metrics (views, likes, comments, saves, shares) are the useful signal.

### Gaps
- I did not fetch the full media-insights metric list for 2026 (saves, shares, total_interactions, follows, profile_visits names); check the [Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/).
- Whether the API can publish music on Reels or set a scheduled publish time was not found; the API publishes immediately, so scheduling has to be done by the owner's own job runner (or a third-party scheduler).

## 3. Age requirements and a minor running a brand account

### Takeaway
Instagram's minimum age is 13 (higher in some regions); Meta's Platform Terms set no explicit developer minimum age, but under-18 users are placed in Teen Accounts (private by default, parental permission needed under 16 to loosen settings), and the developer side requires a Facebook account and accepting binding terms. For a high-school owner, the safest setup is a parent/guardian involved in (or owning) the Meta developer and business side.

### Cited Findings
- Instagram Terms: "You must be at least 13 years old"; also you can't create an account for someone else without their express permission. — [Instagram Terms of Use (help.instagram.com)](https://help.instagram.com/581066165581870) (page is JS-rendered; wording confirmed via reproductions such as [this court exhibit copy](https://www.lb7.uscourts.gov/documents/19-1861URL1Termsofuse.pdf), so may be an older version); [Instagram age requirement help page](https://help.Instagram.com/517920941588885)
- Regional minimums higher than 13 (e.g. 16 in Australia as of late 2026) are reported by a third-party blog only — not verified against Meta. — [lilachbullock.com](https://www.lilachbullock.com/?p=169291) (secondary, unverified)
- **Teen Accounts:** everyone under 18, creators included, is placed in Teen Accounts; private by default; under-16s need a parent's permission to make settings less restrictive; creators can remain public if a parent is involved and supervising; Meta uses AI age prediction to find teens with adult birthdays. — [NBC News](https://www.nbcnews.com/tech/instagram-meta-teens-private-accounts-increased-restrictions-rcna171294); [Instagram Teen Accounts](https://about.instagram.com/community/teen-accounts); [Meta Family Center](https://familycenter.meta.com/our-products/instagram)
- Business accounts can't be private; creator accounts are aimed at content producers. — summarized from [Instagram help](https://help.instagram.com/iphone-app/138925576505882) via search results
- Meta Platform Terms contain **no explicit minimum developer age**; Section 1.d says acting for an entity means "you represent and warrant that you have the authority to bind such entity"; Section 11.b requires compliance with laws including COPPA. — [Meta Platform Terms](https://developers.facebook.com/terms/)
- Developer registration requires a Facebook account and agreement to Platform Terms and Developer Policies. — [Register as a Meta Developer](https://developers.facebook.com/docs/development/register/)
- Meta account age groups: 13+ manage their own Meta Account; 10–12 need a parent-managed account (context: Meta accounts/Quest). — [Meta blog: the right Meta account for your age](https://www.meta.com/blog/meta-accounts-age/)

### Inferences
- A 14–17-year-old can legally have the Instagram account, but it will be a Teen Account; whether a Teen Account can switch to Business/Creator (and stay public) without parent supervision is unclear, so expect to need parental supervision set up in Family Center.
- Terms are contracts; a minor's ability to be bound varies by jurisdiction. Having a parent own the Meta developer account and accept Platform Terms (with the student as an app role/tester) removes that ambiguity and also covers the "authority to bind" language if Lemma is ever treated as an entity.
- Because Lemma's audience is students (many under 18), Meta's teen protections and COPPA mentions argue for: no DM automation, no collecting follower data, and moderation of comments.

### Gaps
- No official Meta page found stating whether users under 18 can hold Business vs Creator professional accounts, or a developer-account minimum age in Meta's Developer Policies (only Platform Terms were checked).
- No official confirmation of the 2026 regional age minimums.

## 4. Alternatives: Meta Business Suite, schedulers, Zapier/Make, MCP servers

### Takeaway
For a human-in-the-loop AI workflow, the options rank roughly: (a) **own script/MCP calling the official API** (free, fully agent-driven, most setup), (b) **Meta Business Suite** (free, official, native scheduling but no API for the agent — the agent drafts, the owner pastes), (c) **Buffer free** (3 channels, 10 queued posts per channel, has an API historically) or **Metricool free** (20 published posts/month; API access possibly paid-only), (d) **Later** has **no free plan** (Starter $18.75/mo billed yearly). Several open-source Instagram MCP servers exist but are unaudited community code.

### Cited Findings
- Meta Business Suite schedules Instagram posts and Reels at no cost for business/creator accounts; one source says about 75 days ahead. (Third-party blogs, mixed reliability.) — [lilachbullock.com: Meta Business Suite planner](https://www.lilachbullock.com/meta-business-suite-planner/); [Shopify blog](https://www.shopify.com/blog/schedule-instagram-posts)
- **Buffer Free:** $0, up to 3 channels, 10 scheduled posts per channel at a time (slot frees when one publishes); comment replies include Instagram; paid Essentials ~$5–6/channel/month (Buffer's own pages disagree); 14-day trial. — [Buffer pricing](https://buffer.com/pricing.md); [Buffer FAQ](https://buffer.com/faq/plans-pricing/)
- **Metricool Free:** 1 brand, one profile per network, up to **20 published posts/month** in the planner; help center says API access only on Advanced/Custom, but a pricing page lists "Metricool API (Zapier, Make, and MCP)" under Free — **conflict**. Metricool also notes Instagram auto-posting of Stories requires a Business (not Creator) account. — [Metricool help: Free vs paid](https://help.metricool.com/en/article/main-differences-between-free-and-premium-plans-1udj06m/); [Metricool pricing](https://metricool.com/en/pricing/)
- **Later:** no free plan; Starter $18.75/mo (yearly), 30 posts/profile/month, auto-publish, Reels and Stories scheduling, 5 AI credits; Growth $37.50; Scale $82.50; 14-day trials; no API mentioned. — [Later pricing](https://later.com/pricing/)
- Hootsuite reportedly removed its free plan (30-day trial only). — [lilachbullock.com](https://www.lilachbullock.com/best-free-instagram-scheduling-tools-small-accounts/) (secondary)
- Zapier's old Instagram integration based on Basic Display was deprecated 4 Dec 2024; Zapier notes no API support for non-Business/Creator accounts. — [Zapier help](https://help.zapier.com/hc/en-us/articles/32429170578317-Instagram-app-deprecation-on-Dec-4-2024)
- **Instagram MCP servers (community, unaudited):**
  - `adelaidasofia/instagram-mcp` (PyPI): multi-account read, publish (image, video, reel, carousel, story), comments, analytics, review-gated DMs, quota check; polls video containers before publish. — [PyPI](https://pypi.org/project/adelaidasofia-instagram-mcp)
  - `instagram-mcp-server` (npm, luminarylane): 11 tools incl. photo/carousel/reel publish, comment reply/delete; uses a Facebook App + Page token with `instagram_content_publish` (Facebook Login path). — [socket.dev listing](https://socket.dev/npm/package/instagram-mcp-server)
  - `AleemHaider/instagram-mcp`: 24 tools (posting, comments, DMs, insights); notes media must be at a public URL and a 100/24 h publish quota. — [mcpservers.org](https://mcpservers.org/servers/aleemhaider/instagram-mcp)
  - `jlbadano/ig-mcp`: profile, media, insights, publishing; conversations need Advanced Access. — [mcpservers.org](https://mcpservers.org/servers/jlbadano/ig-mcp)

### Inferences
- Pros/cons for an AI-agent workflow:
  - **Own small script (Python/Node) against `graph.instagram.com`**: free, full control, can enforce an approval gate in code, matches the repo's existing tooling; cons: OAuth setup, token refresh, public image hosting, error handling. Probably ~150–300 lines.
  - **Community MCP server**: fastest for Claude Code to "operate" the account conversationally; cons: third-party code gets the account token (supply-chain risk), some use the Facebook Login path or deprecated scopes, maintenance unknown. If used, pin a version and read the source first; prefer one with an explicit review/approval gate.
  - **Meta Business Suite**: zero risk and official native scheduling; con: no agent access — the system can only draft (caption + image files) and the owner schedules by hand. Good fallback during setup.
  - **Buffer free**: 10 queued posts covers ~10 days of daily problems; human approval happens naturally in Buffer's queue; con: agent access depends on Buffer's API availability (not verified here), and another company holds the IG connection.
  - **Metricool free**: 20 posts/month is less than daily; API on free tier uncertain.
- Zapier/Make add cost and another token holder without adding much over a direct script; not researched in depth.

### Gaps
- Buffer's public API status in 2026 (new-developer access was restricted years ago) not verified.
- Make/Zapier current Instagram-for-Business module pricing and limits not researched.
- Maintenance status, licenses and scope names used by each MCP server not verified on GitHub.

## 5. Meta policies: automated posting, AI labels, what triggers bans

### Takeaway
Publishing through the official Content Publishing API is sanctioned automation; what Instagram's terms forbid is unauthorized automation — bots, scraping, account creation, and (by community practice) automated likes/follows/comments/DMs via unofficial tools or password-sharing apps. AI labelling is required by Meta for photorealistic video/realistic audio, not for still images, and the API exposes an `is_ai_generated` flag.

### Cited Findings
- Instagram Terms prohibit "creating accounts or collecting information in an automated way without our express permission," and selling/licensing/buying accounts or data. — [Instagram Terms](https://help.instagram.com/581066165581870) (wording via [reproduction](https://www.lb7.uscourts.gov/documents/19-1861URL1Termsofuse.pdf); current text should be confirmed on the live page)
- The Content Publishing API is Meta's official mechanism for publishing with a 100 (or 50) posts/24 h cap — i.e. API publishing is expressly permitted within limits. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- Meta "may require an AI label when content has photorealistic video or realistic-sounding audio that was digitally created, modified or altered," and "this requirement does not apply to images"; images may still be auto-labelled if detected as AI-generated; failing to label required content can bring penalties. — [Meta Help: How to identify AI content](https://www.meta.com/en-gb/help/artificial-intelligence/1783222608822690/)
- Meta's Feb 2024 announcement: labels for images from Google, OpenAI, Microsoft, Adobe, Midjourney, Shutterstock via metadata/invisible markers; required disclosure for photorealistic video/audio. — [Meta newsroom, Feb 2024](https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/)
- API field `is_ai_generated=true` marks AI-generated content at publish time. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)

### Inferences
- Lemma's images (typeset AMC problem text and diagrams rendered by code) aren't photorealistic and aren't AI-generated imagery in Meta's sense, so labelling isn't required; if an AI image model is ever used for visuals, setting `is_ai_generated=true` is cheap insurance. AI-drafted captions are not covered by the label rules.
- Ban risk comes mainly from: logging in with the password via unofficial libraries (e.g. instagrapi-style private API clients), automating likes/follows/comments/DMs, sudden high volume, spammy hashtags, or repetitive identical content. Staying on the official API at one or two posts a day avoids all of these.
- AMC problems are MAA copyrighted material; the AoPS wiki text was already dropped from statements on the site (per recent commit). Posting AMC problems to Instagram carries an IP consideration separate from Meta automation rules; credit the MAA/AMC and confirm the site's existing licensing stance applies to social reposting.

### Gaps
- Couldn't load the live Instagram Terms / Community Guidelines (JS-rendered page); exact current wording on automation and on "inauthentic behaviour" not verified.
- No official Meta list of specific automation behaviours that trigger action blocks was found; ban-trigger points above are inference.

## 6. Recommended human-approval workflow

### Takeaway
Run a draft queue in the repo: the agent generates post folders (image + caption + metadata) into `social/queue/`, the owner approves by moving/flagging them, and a scheduled job publishes only approved items via the official API, logs the media ID, and later pulls insights. Never give the agent an unattended "publish anything" path.

### Cited Findings
- Publishing is immediate via `media_publish`; containers expire after 24 h — so the scheduler should create the container shortly before publishing, not at approval time. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- `GET /<IG_ID>/content_publishing_limit` lets the job check remaining quota before publishing. — [Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
- Buffer's free queue (10 per channel) and Later/Metricool planners provide a built-in human approval UI as an alternative. — [Buffer pricing](https://buffer.com/pricing.md); [Later pricing](https://later.com/pricing/)
- Community MCP `adelaidasofia/instagram-mcp` advertises "review-gated" DMs, an example of an approval gate built into tooling. — [PyPI](https://pypi.org/project/adelaidasofia-instagram-mcp)

### Inferences
- Suggested pipeline (no sources; design proposal):
  1. **Plan:** a weekly `social/plan.md` (agent proposes 7 posts: daily problem, Friday solution carousel, monthly announcement) — owner edits.
  2. **Draft:** agent renders JPEGs (1080×1350, sRGB) from the problem bank and writes `caption.txt` + `post.json` (type, scheduled time, alt text, `is_ai_generated`, status `draft`) into `social/queue/<date>-<slug>/`.
  3. **Approve:** owner reviews (could be a local HTML preview page or just the folder) and sets `status: approved`; nothing else publishes. Optionally require a hash of image+caption in the approval so later edits invalidate approval.
  4. **Publish:** Windows Task Scheduler (or a Cloudflare cron Worker) runs at the slot time: copy image to the public URL → create container → poll status → `media_publish` → write `media_id` and permalink back to `post.json` → move folder to `social/published/`. Check quota first; retry once; on failure, notify the owner rather than looping.
  5. **Measure:** a daily job pulls per-media insights (views, reach, likes, comments, saves, shares) into a CSV/JSON; the agent summarizes weekly to inform the next plan.
  6. **Comments:** agent may draft replies to comments into a review file; owner approves before any reply is sent. Keep DMs manual.
  7. **Token care:** monthly refresh job; alert at 45 days if refresh failed.
- Keep secrets (app secret, token) out of git and out of the agent's chat context; the publish script reads them from the OS credential store.
- Start with Meta Business Suite manual scheduling for the first 1–2 weeks (agent drafts only) while the developer app is being set up; switch to API publishing once the token flow works.

### Gaps
- No authoritative source on best-practice approval workflows for single-person accounts was researched; section is a design proposal based on the API constraints above.
