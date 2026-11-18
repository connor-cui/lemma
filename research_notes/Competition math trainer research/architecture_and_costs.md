# Zero-Cost Initial Architecture and Free-Tier Costs for a Competition-Math Practice Site

Research date: 2026-11-17. Limits were read from official pricing or docs pages on that date. Where a page shows a "last updated" stamp it is given in brackets. Pages with no stamp are marked "(undated)". Free tiers change often, so re-check any number the blueprint depends on before launch.

Working assumptions: 5,000–15,000 problems, LaTeX text plus diagram images, accounts, attempt history, bookmarks, stats, cached recommendations, and difficulty models trained offline. The site should cost nothing at first, may become commercial later, and some users may be under 13 (AMC 8 students).

---

## 1. Framework choice (Next.js vs Astro vs SvelteKit vs Vite+React SPA)

### Takeaway
The site is mostly static content plus a small authenticated app, which is the case Astro was built for: static pages with "islands" of interactivity. It is also now owned by Cloudflare, the strongest free host for this workload. Next.js works too, but fits zero cost best on Vercel Hobby, which bans commercial use. On Cloudflare Workers Free, Next.js runs through the OpenNext adapter, which has bundle-size limits.

### Cited Findings
- Cloudflare announced on 2026-01-16 that it had acquired The Astro Technology Company. Astro stays MIT-licensed open source and can still be deployed to any host. The Astro 6 beta launched alongside the announcement. — [Business Wire press release](https://www.businesswire.com/news/home/20260116386991/en/Cloudflare-Acquires-Astro-to-Accelerate-the-Future-of-High-Performance-Web-Development); [The New Stack](https://thenewstack.io/cloudflare-acquires-team-behind-open-source-framework-astro/)
- `@opennextjs/cloudflare` supports all minor and patch versions of Next.js 16 and the latest minor of Next.js 15. Next.js 14 is no longer supported because it reached end of life. Supported features: App Router, Route Handlers, SSG, SSR, PPR, ISR, middleware (Node middleware / `proxy.ts` is experimental since 1.20.3), image optimization via Cloudflare Images, `after`, `'use cache'` and Turbopack. — [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare) (undated; references a 2026-03-25 post)
- OpenNext says the Worker bundle limit is **3 MiB gzipped on Workers Free and 10 MiB on Paid**. — [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare). **Conflict:** the Cloudflare Workers limits page [2026-11-13] lists script size as "64 MiB uncompressed, no compressed size limit" — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). The OpenNext page may be stale, or the two pages may measure different things. Verify with a real `wrangler deploy` before choosing Next.js on Cloudflare Free.
- Vercel acquired Better Auth on 2026-07-07 (terms not disclosed). Better Auth had already taken over Auth.js/NextAuth maintenance in September 2025. This ties the Next.js and Better Auth ecosystems closer together but does not change Better Auth's open-source licence. — [Vercel blog](https://vercel.com/blog/vercel-acquires-better-auth); [Better Auth blog](https://better-auth.com/blog/better-auth-joins-vercel)

### Inferences
- **Astro (static output plus a few server endpoints)** fits best. Problem pages, topic and contest listings, and solutions can be prebuilt HTML with KaTeX rendered at build time, so math needs no client-side JavaScript. The practice UI, timer, answer submission, bookmarks and stats dashboard become React, Svelte or Preact islands, and a few API routes run as Worker functions. This keeps JavaScript small and LCP low, and static asset requests on Cloudflare are free and unlimited (section 2).
- **Next.js App Router** works well with Vercel plus Supabase, but on Vercel Hobby it is non-commercial only (section 2). With 15k problems, full SSG means long builds. ISR or on-demand rendering is the usual fix, and each of those requests counts as a function invocation.
- **SvelteKit** fits about as well as Astro (adapter-static plus adapter-cloudflare) and gives a smaller runtime. It has a smaller ecosystem for React-based UI kits.
- **Vite+React SPA** is the weakest fit. Content renders on the client, so SEO for problem pages is poor and LCP on mid-range mobile is worse unless prerendering is added. It is only reasonable if SEO doesn't matter.
- TypeScript and Tailwind CSS v4 work with all four frameworks. Tailwind v4 uses a Vite plugin and CSS-first config. This is from general knowledge; I did not check it against current docs this session.

### Gaps
- I did not check Astro 6 GA status or the exact current versions of Astro, SvelteKit and Tailwind v4 on official release pages.
- I didn't measure Next.js 16 build times for about 15k SSG pages. No source found.

---

## 2. Hosting free tiers

### Takeaway
Cloudflare Workers Free (static assets plus Workers) is the best zero-cost host. Static asset requests are free and unlimited, commercial use is allowed, and the paid tier costs $5/month. Watch out for the **20,000-file cap per deployment**: 15k problem pages plus diagrams can exceed it. Vercel Hobby is generous but **personal, non-commercial only**. GitHub Pages is static-only and also bans commercial SaaS. Netlify has moved to a credit system that is hard to predict.

### Cited Findings
**Cloudflare Workers / Pages**
- Workers Free: **100,000 requests/day** (resets at midnight UTC; over the limit returns Error 1027, and routes can be set to fail open or fail closed); **10 ms CPU per HTTP request**; 128 MB memory; 50 subrequests per invocation; **static assets: 20,000 files per Worker version, 25 MiB per file**. Workers Paid: no request limit, up to 5 min CPU per request (default 30 s), 100,000 asset files per version. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) [2026-11-13]
- Workers Paid costs **$5/month per account** and includes 10M requests and 30M CPU-ms per month. **Static asset requests are free and unlimited.** Workers KV Free: 100,000 reads/day, 1,000 writes/day, 1 GB stored. — [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) [2026-11-13]
- Cloudflare Pages Free: 500 builds/month (1 concurrent), 20,000 files per site, 25 MiB max per file, 100 custom domains per project. Pages Functions requests count toward the Workers quota. — [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) [2026-09-05]

**Vercel Hobby**
- Hobby monthly included usage: Fast Data Transfer 100 GB; Fast Origin Transfer 10 GB; CDN requests 1,000,000; Active CPU 4 CPU-hrs; Provisioned Memory 360 GB-hrs; Function invocations 1,000,000; Image Transformations 5,000; Image Cache Reads 300,000; Image Cache Writes 100,000; Web Analytics 50,000 events. Max function duration is 300 s, and Hobby allows 100 deployments per day and 200 projects. — [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) [2026-11-12]; [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) [2026-11-12]
- If you exceed a Hobby limit, "in most cases ... you will have to wait until 30 days have passed before you can use the feature again." In other words, the site can be paused for up to 30 days. — [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- Hobby is for **personal or non-commercial purposes only** under Vercel's Terms of Service. Pro costs $20 per developer seat per month. — [Vercel Terms of Service](https://vercel.com/terms) (via search summary); [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) (seat price). Third-party posts say ads, donations or paid tiers count as commercial. That is their interpretation, not Vercel's text.
- Hobby limits CLI source uploads to 100 MB. Hobby projects can't connect to repos owned by GitHub organizations. Runtime logs are kept for 1 hour. — [Vercel limits](https://vercel.com/docs/limits) [2026-09-16]

**Netlify**
- Free plan has a "300 credit limit". Credits pay for production deploys (15 each), compute (10 per GB-hour), bandwidth (20 per GB) and web requests (2 per 10k). The first paid plan is Personal at $9/month with 1,000 credits. The page does not say whether the credits reset monthly, what happens when they run out, or whether commercial use is allowed on Free. — [Netlify pricing](https://www.netlify.com/pricing/) (undated)

**GitHub Pages**
- Published sites up to 1 GB, soft bandwidth limit of 100 GB/month, soft limit of 10 builds/hour (not applied to custom Actions workflows), 10-minute deploy timeout. It is "not intended for or allowed to be used as a free web-hosting service" for an online business, e-commerce or commercial SaaS, and shouldn't handle sensitive transactions such as passwords. — [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) (undated)

### Inferences
- **The file cap matters.** One HTML page per problem (15k) plus one or more diagram files per problem goes past 20,000. Mitigations: (a) host diagrams in R2, not static assets (section 5); (b) render problem pages on demand from a Worker with edge caching, which counts toward the 100k requests/day; or (c) both. The simplest safe layout is about 15k prerendered HTML pages in static assets plus diagrams in R2. Adding any other large folder, such as per-problem JSON, would hit the cap again.
- On Cloudflare, Free over-quota behaviour is per day (Error 1027 until midnight UTC). Vercel Hobby can pause the site for up to 30 days. For a site students use around contest dates, Cloudflare's failure mode is far less painful.
- Netlify credits are hard to predict: 300 credits is about 15 GB of bandwidth if nothing else is used. That makes it a poor primary choice.

### Gaps
- I couldn't fetch the exact Hobby "commercial use" text from vercel.com/terms directly. The claim comes from a search summary of the Terms of Service and consistent third-party sources.
- I didn't verify whether Vercel's Git-based (not CLI) deploys have a file-count limit.

---

## 3. Databases / BaaS free tiers, and filtering and search for about 15k problems

### Takeaway
User data (attempts, bookmarks, stats, cached recs) is small and write-light. Free D1, Supabase, Neon or Turso can all hold it for thousands of users. The risk is in **how the problem bank is queried**. Scanning 15k rows per facet query eats D1's 5M rows-read/day quickly. Serve problem metadata and search as static prebuilt indexes, and use the database only for per-user data.

### Cited Findings
**Cloudflare D1**
- Free: **5M rows read/day, 100k rows written/day, 5 GB total storage, 10 databases**. Paid (inside Workers Paid $5): 25B rows read/month and 50M rows written/month included, then $0.001 per million reads and $1.00 per million writes; storage $0.75/GB-month above 5 GB. — [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) [2026-10-30]
- Free: **max 500 MB per database**, 50 queries per Worker invocation. Paid: 10 GB per database, 1,000 queries per invocation. Max row/string/BLOB size is 2 MB. — [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) [2026-10-30]
- D1 supports the **FTS5** full-text search module (including `fts5vocab`), the JSON extension and math functions. — [D1 SQL statements](https://developers.cloudflare.com/d1/sql-api/sql-statements/) [2026-04-21]

**Supabase**
- Free: **500 MB database**, shared CPU and 500 MB RAM; **50,000 MAU**; **5 GB egress** plus 5 GB cached egress; **1 GB file storage** (50 MB max upload); 500,000 Edge Function invocations; **2 active projects**; "**Free projects are paused after 1 week of inactivity.**" — [Supabase pricing](https://supabase.com/pricing) (undated)
- Pro: from **$25/month**. Includes 100,000 MAU (then $0.00325 per MAU), 8 GB disk (then $0.125/GB), 250 GB egress (then $0.09/GB), 100 GB storage, 2M Edge Function invocations and $10 of compute credit. Paid projects are never paused. — [Supabase pricing](https://supabase.com/pricing)

**Neon Postgres**
- Free: 1 GB per project (20 GB across all projects); **100 CU-hours per project per month**; autoscaling up to 2 CU; 100 projects; 10 branches per project; **scales to zero after 5 minutes idle** (always on for Free, cannot be disabled); **5 GB public network transfer per project per month**; 6-hour history window; Neon Auth up to 60,000 MAU per project. Hitting Free limits suspends compute until the next billing period and can block writes, but no data is deleted. Launch tier has no base fee: $0.106/CU-hour and $0.35/GB-month, with a page example of about $15/month. — [Neon pricing](https://neon.com/pricing) [2026-11-04]

**Turso (libSQL)**
- Free: 100 databases, 5 GB storage, **500M rows read/month, 10M rows written/month**, 3 GB syncs, 1-day point-in-time restore. Developer plan $4.99/month: 9 GB, 2.5B reads, 25M writes. — [Turso pricing](https://turso.tech/pricing) (undated)

**Firebase (Spark)**
- Firestore: 1 GiB stored, 10 GiB/month egress, **50K reads/day, 20K writes/day**, 20K deletes/day. Auth: 50K MAU. Hosting: 10 GB storage, **360 MB/day transfer**. Cloud Storage has no Spark quota (all "Not applicable"), so in practice it needs the Blaze pay-as-you-go plan. — [Firebase pricing](https://firebase.google.com/pricing) (undated)

### Inferences
- **Sizing (estimate):** one attempt row (user_id, problem_id, answer, correct, time_ms, created_at) plus about 2 indexes comes to roughly 150–300 bytes. A 500 MB D1 or Supabase database therefore holds about 1.5–3 million attempts. That is about 300 active users doing 20 problems a day for over a year. Bookmarks and stats are negligible.
- **D1 write budget (estimate):** one submission = an attempt insert plus a stats upsert, about 2–4 rows written once index writes are counted (unverified whether D1 counts index updates as rows written). 100k writes/day ≈ 25k–50k submissions/day before paying $5.
- **D1 read trap:** an unindexed facet query over 15k problems reads 15k rows. 5M reads/day ≈ 333 such scans. Keep the problem bank **out** of per-request DB queries. Build a compact static metadata index at build time (id, contest, year, number, topic tags, difficulty), split by contest or topic, and filter it on the client. For 15k rows this is a few hundred KB gzipped if split by shard (estimate).
- **Full-text search options:** (1) **Pagefind**: build-time static search index, loads only the index chunks it needs, no server, a natural fit for Astro. (2) **MiniSearch/FlexSearch**: client-side index over a prebuilt JSON of problem statements. Fine at 15k items only if loaded lazily on the search page. (3) **D1 FTS5 or Postgres `tsvector`**: server-side, but each search uses DB reads and Worker requests. Pagefind is the zero-cost default. These descriptions come from general knowledge of these libraries; I did not re-check them against their docs this session.
- **Supabase pausing:** a site with no traffic for 7 days (summer break) gets paused. People often keep it awake with a scheduled ping (for example a GitHub Actions cron). Whether that is acceptable use isn't stated on the pricing page; treat it as a gray area.
- **Neon** scale-to-zero adds cold-start latency on the first query after 5 minutes idle. 100 CU-hours/month at 0.25 CU is about 400 hours of active compute, enough for a low-traffic app.
- **Firebase Spark** is the weakest fit: 50K reads/day, 360 MB/day hosting transfer, and no Cloud Storage for diagrams without Blaze.
- **PocketBase** (self-hosted SQLite plus auth) has no free managed host and needs an always-on VM, so it isn't zero-cost in practice. (General knowledge; no pricing source checked.)

### Gaps
- Not verified: whether D1 counts secondary-index updates as "rows written" (the D1 pricing FAQ likely covers this).
- Not verified: Supabase's Postgres FTS vs `pg_trgm` performance at 15k rows. The table is small enough that any indexed approach should take under 10 ms, but I found no benchmark.
- Turso pricing page has no effective date.

---

## 4. Auth and email

### Takeaway
Use **Better Auth** (self-hosted library, actively maintained, Vercel-owned since July 2026) with D1 or Postgres through Drizzle, **or Supabase Auth** if Supabase is the database. Start with **Google and GitHub OAuth** and add magic links later. Avoid password login on Workers Free: password hashing can exceed the 10 ms CPU limit, and passwords add breach risk. Magic links need custom SMTP. Resend Free gives 100 emails/day.

### Cited Findings
- **Lucia:** the author announced in October 2024 that Lucia v3 would be deprecated by March 2025 and the project would become a learning resource for building auth by hand. The last npm release was 3.2.2 (October 2024). — [DEV Community](https://dev.to/gaundergod/lucia-auth-is-getting-deprected-4g7); [wisp.blog](https://wisp.blog/blog/lucia-auth-is-dead-whats-next-for-auth) (secondary sources; the original lucia-auth GitHub discussion was not fetched)
- **Auth.js/NextAuth:** maintenance moved to the Better Auth team in September 2025. The project gets security patches and urgent fixes only. — [Peerlist summary](https://peerlist.io/saxenashikhil/articles/authjs-is-now-part-of-better-auth); [Vercel blog](https://vercel.com/blog/vercel-acquires-better-auth) (mentions the earlier Auth.js acquisition)
- **Better Auth:** Vercel acquired it on 2026-07-07. It stays open source. At announcement it had 4.7M+ weekly npm downloads and 850+ contributors. — [Vercel blog](https://vercel.com/blog/vercel-acquires-better-auth); [Better Auth blog](https://better-auth.com/blog/better-auth-joins-vercel)
- **Clerk Hobby (free):** 50,000 **MRU** (monthly retained users) per app and up to 3 social connections. Going over gives a one-month grace period. Pro costs $25/month ($20 billed annually), with $0.02 per MRU from 50,001 to 100,000. — [Clerk pricing](https://clerk.com/pricing) (undated)
- **Supabase Auth:** 50,000 MAU on Free ([pricing](https://supabase.com/pricing)). The **default SMTP only sends to project team members** at **2 emails/hour**, best-effort with no SLA, and is meant for testing. After you set up custom SMTP, the limit starts at 30 emails/hour and can be raised. — [Supabase Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp); [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) (undated). Other default limits: sign-up and OTP endpoints 30 requests per 5 min per IP; 60 seconds per user between magic-link requests; token endpoint 150 per 5 min per IP. — [rate limits](https://supabase.com/docs/guides/auth/rate-limits)
- **Firebase Auth (Spark):** 50K MAU; phone auth unavailable on Spark. — [Firebase pricing](https://firebase.google.com/pricing)
- **Neon Auth:** up to 60,000 MAU per project on Free. — [Neon pricing](https://neon.com/pricing)
- **Resend Free:** **3,000 emails/month, 100/day**, 3 domains. Pro costs $20/month for 50,000 emails. — [Resend pricing](https://resend.com/pricing) (undated)
- Workers Free allows **10 ms CPU** per request. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

### Inferences
- A 10 ms CPU budget is too tight for memory-hard password hashing (scrypt or argon2 at secure settings), which is why OAuth and magic links fit Workers Free best. On Workers Paid the limit rises to 30 s by default, so passwords become possible.
- 100 emails/day on Resend is enough for magic-link sign-in for roughly 50–100 sign-ins a day. Long sessions (30 days with rolling refresh) cut repeat emails. Above that, you need Resend Pro at $20/month or OAuth-only sign-in.
- **Cloudflare Access** (Zero Trust) is built for protecting internal apps, not end-user sign-up, so it doesn't fit here. It could protect an admin route for problem editing. (General knowledge; I didn't check its free seat limits this session.)
- Hosted auth (Clerk, Supabase) gets you running faster but is another vendor holding minors' data (see the COPPA notes in section 6). Self-hosted Better Auth keeps user records in your own database.

### Gaps
- Not verified: Better Auth's current D1/Workers adapter status and recommended setup in its docs.
- I found no official Resend number for API requests per second.

---

## 5. Object storage for diagrams

### Takeaway
Put diagrams in **Cloudflare R2**: 10 GB free, no egress fees, served through a custom domain with CDN caching. That keeps them out of the 20,000-file static-asset cap. Use SVG or optimized WebP, and convert Asymptote output to SVG at build time.

### Cited Findings
- R2 Free (monthly): **10 GB-month storage, 1M Class A ops, 10M Class B ops, free egress** (directly from R2 via the Workers API, S3 API or r2.dev). The free tier covers Standard storage only. — [R2 pricing](https://developers.cloudflare.com/r2/pricing/) [2026-10-30]
- Supabase Storage Free: 1 GB, 50 MB max upload, and its downloads count toward the 5 GB egress. — [Supabase pricing](https://supabase.com/pricing)
- Firebase Cloud Storage has no Spark quota. — [Firebase pricing](https://firebase.google.com/pricing)
- Static-asset cap: 20,000 files, 25 MiB each (Workers/Pages Free). — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

### Inferences
- About 15k diagrams at roughly 20–50 KB each comes to about 0.3–0.75 GB, well inside R2's 10 GB. Every image view is a Class B read only on a cache miss once the bucket sits behind a custom domain with caching. 10M reads/month is plenty.
- If there are fewer than about 4–5k diagram files, keeping them as static assets (or in the repo) is simpler. GitHub Pages also handles this up to its 1 GB site cap.
- Avoid Vercel Image Optimization (5,000 transformations/month on Hobby). Optimize images at build time instead.

### Gaps
- I didn't fetch R2 overage rates (per GB-month, per million ops).
- The r2.dev domain is rate-limited and meant for development, so production should use a custom domain. I didn't re-check this against the current docs.

---

## 6. Security and privacy (RLS, sessions, CSRF, rate limiting, answer secrecy, CSP, deletion and export, COPPA)

### Takeaway
Check answers on the server: never ship answer keys in page HTML or JSON before a user submits. Scope every user-data query to the session user, either with Supabase RLS or by always filtering on `user_id` in Worker code. Use HttpOnly SameSite cookies, a strict CSP, and a simple IP rate limit on write endpoints. Because AMC 8 users are often under 13, design for COPPA from the start: collect as little as possible and keep an age gate. The amended COPPA Rule has been enforceable since 2026-04-22. (This is not legal advice.)

### Cited Findings
- **COPPA amendments:** published in the Federal Register on 2025-04-22, effective 2025-06-23, with a **compliance deadline of 2026-04-22**. They apply to operators of sites directed at children under 13, or with actual knowledge that they collect children's personal information. New duties include separate verifiable parental consent before disclosing children's data to third parties (for example for targeted advertising), a **written information security program**, more consent methods, and data-retention limits. — [Hunton (law firm)](https://hunton.com/privacy-and-information-security-law/ftc-publishes-final-coppa-rule-amendments); [Davis Polk](https://www.davispolk.com/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect); [BBB National Programs](https://bbbprograms.org/media/insights/blog/coppa-amended)
- On 2026-02-25 the FTC issued a policy statement limiting enforcement when children's data is collected only for age verification before parental consent. — [Davis Polk](https://www.davispolk.com/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect) (secondary summary; FTC original not fetched)
- GitHub Pages must not be used for sensitive transactions such as passwords. — [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- Supabase Auth applies built-in IP rate limits to sign-up, OTP and token endpoints (30 per 5 min, 150 per 5 min). — [Supabase rate limits](https://supabase.com/docs/guides/auth/rate-limits)
- Vercel Hobby includes up to 3 WAF custom rules and 10 IP blocks, with DDoS mitigation on by default. — [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- Workers Free routes can fail open or fail closed when the daily request quota runs out. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

### Inferences (design recommendations; general security practice, not tied to a single source)
- **Answer secrecy:** AMC answers are already public (AoPS wiki and similar), so secrecy only protects the integrity of the user's own stats. Still: (a) keep answer keys and solutions out of the static problem pages; (b) a `POST /api/attempt` Worker reads the key from D1 (or from a key file bundled inside the Worker, not public assets), grades the answer, stores the attempt, and returns the correct answer and a solution link. Hashed answers on the client don't work: with only 5 choices (A–E), or AIME's 000–999, a hash can be brute-forced instantly.
- **Authorization:** with Supabase, turn on RLS for every user table (`using (auth.uid() = user_id)`) and never expose the service-role key to the client. With D1 and Better Auth, the client never touches the database, and every query takes `user_id` from the verified session, never from the request body.
- **Sessions/CSRF:** HttpOnly, Secure, SameSite=Lax cookies. Check Origin on state-changing POSTs (Astro and SvelteKit have built-in origin checks; Better Auth has CSRF protection). Avoid storing tokens in localStorage.
- **Rate limiting on the free tier:** a per-IP and per-user token bucket stored in D1 (KV Free allows only 1,000 writes/day, too few for counters), or Cloudflare's WAF rate-limit rule if available on Free (not verified). Limit submissions to something like 60/min per user and auth endpoints to 5/min per IP.
- **CSP:** `default-src 'self'; img-src 'self' <r2-domain>; script-src 'self'` with nonces or hashes for inline scripts, and `frame-ancestors 'none'`. Rendering KaTeX at build time avoids needing `unsafe-eval`.
- **Account deletion and export:** a single "delete account" action that hard-deletes the user's rows (attempts, bookmarks, stats, recs, sessions) and a "download my data" JSON export. Both are cheap to build and support COPPA, GDPR and CCPA rights.
- **COPPA posture options:** (1) Age gate at sign-up. Under-13 users get **anonymous practice only**, with progress stored in localStorage and no account (no personal information collected). (2) Or allow under-13 accounts only through verifiable parental consent, which takes real work. (3) For everyone: no ads, no third-party trackers, minimal fields (OAuth email or ID only; no name, school or birthdate stored beyond an "is 13+" flag), a short retention policy for inactive accounts, and a written security program. A site aimed at AMC 8 students could be judged "directed to children" whatever the age gate says. A lawyer should review this before launch.

### Gaps
- I didn't fetch the FTC's COPPA FAQ or rule text directly; all COPPA findings come from law-firm summaries.
- I didn't check whether Cloudflare WAF rate-limiting rules are on the Free plan.

---

## 7. Performance targets and caching

### Takeaway
Aim for **LCP under 2.5 s, INP under 200 ms and CLS under 0.1** at the 75th percentile on mid-range mobile. Use prebuilt static HTML with server-rendered KaTeX, paginated lists (about 25–50 problems per page), and lazy-loaded images with set dimensions. Never send the whole problem bank to the client.

### Cited Findings
- Static asset requests on Workers are free, unlimited, and served from Cloudflare's CDN. — [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- Neon Free scales to zero after 5 minutes idle, which adds cold starts. — [Neon pricing](https://neon.com/pricing)

### Inferences
- Core Web Vitals "good" thresholds (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75) are Google's published thresholds from general knowledge. I didn't fetch web.dev this session.
- Render KaTeX at build time to HTML and inline the KaTeX CSS and font subset. Client-side MathJax is a common cause of slow LCP and CLS on math sites.
- Practice mode loads one problem per page view, plus a prefetch of the next problem's HTML. The problem-list page loads only the current shard of the metadata index. Virtualization is only needed on pages showing more than about 200 rows; pagination is simpler.
- Cache headers: static pages and diagrams use `Cache-Control: public, max-age=31536000, immutable` with hashed filenames. API responses are `private, no-store`. Recommendations are computed once a day or after N attempts and stored in a `user_recs` table, so the dashboard reads one row.

### Gaps
- I didn't benchmark LCP for KaTeX-heavy pages on a mid-range Android phone.

---

## 8. Offline ML (difficulty models)

### Takeaway
Train in Python locally (for example IRT/Elo or gradient-boosted difficulty estimates). Export `problem_id → difficulty, discrimination, topic vectors` to JSON or CSV. Load them into the static build and into a D1 or Postgres table with a migration or seed script. Nothing runs on a schedule, and nothing incurs recurring compute charges.

### Cited Findings
- D1 Free allows 100k rows written/day. — [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- GitHub Actions standard runners are free for public repos. — [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

### Inferences
- A full reload of 15k difficulty rows uses about 15k of the 100k daily D1 writes (more with indexes), so it fits in one day's budget. Upsert only the rows that changed.
- Online personalization (per-user ability estimates) can be a cheap closed-form update (Elo or a single IRT theta step) in the attempt-submission Worker. That is microseconds of CPU, well within 10 ms.
- Retraining could run on GitHub Actions (free in a public repo), but anonymized attempt exports must never be committed to a public repo. Running it locally is safer.

### Gaps
- None material.

---

## 9. Developer tooling

### Takeaway
pnpm, TypeScript, Biome (or ESLint plus Prettier), Vitest, Playwright, and Drizzle ORM with drizzle-kit migrations. Drizzle supports D1, libSQL and Postgres with one schema style, so a later move from D1 to Postgres is easier. CI runs free on GitHub Actions for a public repo, or within $12/month of included compute for a private one.

### Cited Findings
- GitHub Free, private repos: **$12/month of Actions compute** (a dollar credit, not a fixed number of minutes), 500 MB artifact/Packages storage, and 10 GB cache per repo. **Standard runners in public repos are free** and don't use the credit. — [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) (undated)
- Cloudflare Pages Free allows 500 builds/month. Vercel Hobby allows 100 deployments/day. — [Pages limits](https://developers.cloudflare.com/pages/platform/limits/); [Vercel Hobby](https://vercel.com/docs/plans/hobby)

### Inferences
- $12 at $0.006/min for a 2-core Linux runner is about 2,000 minutes/month (the fetch tool's estimate from the page rates). That covers dozens of 5–10 minute CI runs a day.
- **Drizzle vs Prisma:** Drizzle is lightweight, SQL-first, has first-class D1 support and no heavy engine binary, so it fits Worker bundle limits. Prisma supports D1 and edge runtimes through driver adapters, but its bundle and tooling are heavier. I didn't check this against current Prisma 6/7 docs; general knowledge.
- Playwright runs end-to-end tests against `wrangler dev` or a preview deploy. Vitest covers grading logic, recommendation scoring and authorization helpers. A Lighthouse CI step can enforce the LCP budget.

### Gaps
- I didn't check the current Biome major version or its ESLint-rule coverage.
- I didn't check the current Prisma D1 adapter status.

---

## 10. Recommended stack, fallback and upgrade thresholds

### Takeaway
**Primary:** Astro (static) + TypeScript + Tailwind v4 on **Cloudflare Workers Free** (static assets) + **D1** (user data) + **R2** (diagrams) + **Better Auth** (Google/GitHub OAuth; magic links through **Resend Free** later) + Drizzle + Pagefind. It costs $0, allows commercial use, has no inactivity pausing, and the first paid step is **$5/month**. **Fallback:** Next.js on Vercel Hobby + Supabase (Postgres, Auth, RLS, Storage), as long as the site stays non-commercial. It is quicker to build but has 7-day pausing and a non-commercial clause, and the first paid step is $20 (Vercel Pro) plus $25 (Supabase Pro).

### Cited Findings: upgrade triggers and prices
| Service | Free limit that triggers payment | Next tier price | Source |
|---|---|---|---|
| Cloudflare Workers | >100k dynamic requests/day; need >10 ms CPU; >20k static files | $5/month (10M req, 30M CPU-ms included) | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Cloudflare D1 | >5M rows read/day, >100k rows written/day, >500 MB per DB, >5 GB total | Included in $5 Workers Paid (25B reads, 50M writes/month, 10 GB per DB); $0.75/GB-month above 5 GB | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [limits](https://developers.cloudflare.com/d1/platform/limits/) |
| Cloudflare R2 | >10 GB, >1M Class A, >10M Class B ops/month | Usage-based (rates not fetched) | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| Resend | >100 emails/day or >3,000/month | $20/month (50k emails) | [Resend pricing](https://resend.com/pricing) |
| Vercel Hobby | Any commercial use; >100 GB transfer, >1M invocations, >4 CPU-hrs/month | Pro $20/seat/month | [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) |
| Supabase | >500 MB DB, >5 GB egress, >50k MAU, >1 GB storage, or need no pausing | Pro $25/month | [Supabase pricing](https://supabase.com/pricing) |
| Neon | >1 GB per project, >100 CU-hrs/month, >5 GB transfer | Launch, usage-based (about $15/month example) | [Neon pricing](https://neon.com/pricing) |
| Turso | >5 GB, >500M reads, >10M writes/month | $4.99/month | [Turso pricing](https://turso.tech/pricing) |
| Clerk | >50k MRU | $25/month | [Clerk pricing](https://clerk.com/pricing) |
| GitHub Actions (private repo) | >$12/month compute | Pay-as-you-go | [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |

### Inferences
- **Primary-stack headroom (estimates):** with static pages free, the only Worker requests are API calls such as submit, bookmark, stats and auth. At about 30 API calls per active user per day, 100k requests/day supports about 3,000 daily active users. D1 writes (about 3 per submission) allow about 30k submissions/day. The first realistic paid trigger is either about 3k DAU or the 500 MB D1 cap (about 1.5–3M attempts). Either one costs **$5/month**, which then covers about 300k+ API requests/day and 10 GB per DB.
- **Fallback-stack headroom (estimates):** Supabase's 500 MB DB, 5 GB egress and 7-day pause are the binding limits. Egress becomes the problem if diagrams or problem JSON are served from Supabase, so put assets on the CDN. Going commercial triggers Vercel Pro at $20/month.
- **Why not the alternatives:** Netlify's credits are unpredictable (300 credits ≈ 15 GB bandwidth). GitHub Pages bans commercial SaaS and is static-only. Firebase Spark limits are too tight (50K reads/day, 360 MB/day hosting) and diagrams need Blaze. PocketBase needs an always-on server.
- **Hybrid option:** Astro static on Cloudflare plus Supabase for Auth and DB is also $0 and allows commercial use on the hosting side. It brings RLS and hosted auth but keeps Supabase's pause and egress limits. It is a reasonable middle path if the team prefers Postgres.

### Gaps
- Conflict to resolve before committing to Next.js on Cloudflare: OpenNext says 3 MiB gzipped on Free, while the Workers limits page says 64 MiB and no compressed limit.
- No official commercial-use statement found for Netlify Free or Cloudflare Free. Cloudflare's terms weren't fetched. Its pricing pages show no non-commercial restriction.
- R2 overage rates not fetched.
