# Technical SEO for Lemma (large programmatic static educational site)

Scope: technical actions to get Lemma's ~8,000 problem/exam pages indexed and ranking for queries like "2019 AMC 10A problem 12", "2019 AMC 10A", "AMC 10 practice problems". Current as of 2026-11-25.

### Live-site audit (checked with curl on 2026-11-25, primary observation, not a web source)
- `/p/amc10-2019a-12` returns 200, `Cache-Control: public, max-age=300, stale-while-revalidate=86400`.
- `/p/amc10-2019a-12/` and `/p/amc10-2019a-12.html` return **307 Temporary Redirect** to the clean URL (same for `/exams/amc10/2019a/`). Should be 301/308 (permanent).
- Shared AMC 10/12 problems: `dist/client/_redirects` has 543 lines like `/p/amc10-2000-1 /p/amc12-2000-1 301`; live check confirms a **301** to the AMC 12 copy. Good.
- Problem page head: `<title>2019 AMC 10A #12 · Lemma`, `<h1>2019 AMC 10A #12`, `<meta name="description" content="2019 AMC 10A #12, on screen and graded.">`, canonical `https://lemma.math-prep.workers.dev/p/amc10-2019a-12`, og tags present (og:type `website`, shared og.png).
- **No JSON-LD** (0 `application/ld+json` blocks) on the problem page.
- Internal links from a problem page: prev/next (`/p/amc10-2019a-11`, `-13`), parent exam (`/exams/amc10/2019a`), same-number problems from other years (`/p/amc10-2001-12`, `-2002b-12`, `-2002p-12`), plus nav. No visible breadcrumb trail.
- Problem page HTML is ~41 KB; one module script plus a few inline scripts; KaTeX CSS and two woff2 fonts linked.
- sitemap.xml: 8,014 `<loc>` entries in a single `<urlset>`, **0 `<lastmod>`**. Includes utility URLs such as `/settings`.
- robots.txt: `User-agent: * / Allow: / / Sitemap: …/sitemap.xml`. Unknown paths return a real 404 (though `/redirects.txt` served the 404 page body, status not separately checked).

## How Google decides how much of a new programmatic site to crawl/index, and how to speed indexing

### Takeaway
At 8,000 pages Lemma is below the size where crawl budget is the constraint; "only the home page indexed" on a new programmatic site is, per Google's own reps in 2026, most often a site-level quality / "is this worth indexing" judgement that takes time, not a sitemap problem. Technical levers (sitemap lastmod, internal links, permanent redirects) help discovery, but the fastest real lever is making each problem page visibly distinct and valuable, plus getting external links/mentions.

### Cited Findings
- Crawl budget = crawl capacity (server health; "Every site starts with the same default, conservative crawl capacity limit", rising if the site responds fast and consistently) + crawl demand (how many URLs Google knows, popularity, staleness). Guide is aimed at 1M+ page sites or 10,000+ page sites changing daily, or sites with many "Discovered - currently not indexed" URLs. — [Google: Large site crawl budget](https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget)
- Same guide: "not every page that is crawled will necessarily be indexed"; recommends current sitemap with `<lastmod>`, consolidating duplicates, real 404/410, avoiding redirect chains, fast responses / 304 support; don't rely on noindex to save crawl budget. — [Google: Large site crawl budget](https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget)
- Sitemaps: limit 50 MB uncompressed or 50,000 URLs per file; sitemap index files are optional; you can submit multiple sitemaps/index files to track each one's performance in Search Console. — [Google: Build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- lastmod is used only if "consistently and verifiably" accurate and should reflect significant changes (main content, structured data, links), not e.g. a copyright date; `priority` and `changefreq` are ignored; submitting a sitemap is "merely a hint". No sitemap ping endpoint is listed (submission via Search Console, API, robots.txt Sitemap line, WebSub for feeds). — [Google: Build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- July 2026 Search Off the Record (Mueller and Splitt): "Discovered – currently not indexed" = "we know they exist, but we haven't actually visited them"; asked if it signals quality problems, Mueller: "Sometimes"; when systems are "seriously worried about the quality of the website" they crawl/index less; if "there's no technical reason, you almost need to take a step back and think about the quality overall"; Splitt: pages may be left out when many other sources already cover the same topic; quality includes the whole page experience ("it's not just the text"). — [Search Engine Journal, 2026-07-17](https://searchenginejournal.com/google-explains-seo-connection-of-site-quality-to-non-indexed-pages/582683)
- Nov 3, 2026: on a site where only the homepage was indexed, Mueller: "this sounds like a general quality issue". — [Search Engine Roundtable](https://seroundtable.com/google-quality-issues-home-page-indexed-42439.html)
- Nov 10, 2026: for a new site not fully indexed, Mueller: "it can take time for the systems to understand the unique value of it all", "make sure it's really top notch (quality over quantity)", and focus on normal crawling/indexing rather than the request-indexing button. — [Search Engine Roundtable](https://www.seroundtable.com/google-new-sites-time-value-42489.html)
- Secondary coverage reports Mueller as skeptical of large aggregator sites with "programmatic, autogenerated content" (the "not a fan of programmatic SEO" line is an outlet's paraphrase, not a direct quote). — [Search Engine Roundtable: large product aggregators](https://seroundtable.com/google-seo-large-product-aggregator-42232.html)
- IndexNow: Google said in 2021 it would test the protocol; Mueller cautioned not to expect it live soon. No 2024–2026 Google statement of adoption found. — [Search Engine Roundtable 2021](https://www.seroundtable.com/google-indexnow-32396.html); [PPC Land: Google's absence from IndexNow](https://ppc.land/googles-absence-from-indexnow-raises-questions-about-web-indexing-standards/)
- IndexNow setup: host a UTF-8 key file at the site root (or elsewhere on the host with `keyLocation`); POST JSON (`host`, `key`, `keyLocation`, `urlList`) to `api.indexnow.org/IndexNow`; responses 200/400/403/422/429. — [Bing IndexNow get started](https://www.bing.com/indexnow/getstarted)
- Cloudflare Crawler Hints: uses cache MISS as a change signal and reports to IndexNow; available on all plans; enabled as a zone-level dashboard setting. Doc mentions only IndexNow (not Google) and does not mention workers.dev. — [Cloudflare Crawler Hints docs](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/)
- Google Indexing API is officially only for job postings and livestream pages; Illyes warned use for other content may stop working without notice. — [Search Engine Roundtable](https://www.seroundtable.com/google-indexing-api-unsupported-content-37260.html)
- Request Indexing (URL Inspection) daily limit is unpublished and variable; anecdotes range from ~5/day (Apr 2026 report) to ~50/day (2020). URL Inspection API (inspect only, not request indexing) is reported at 2,000 queries/day/property. Google said it is unlikely to raise the request-indexing quota. — [PPC Land](https://ppc.land/google-search-console-quota-blocks-expert-behind-1-192-technical-audits/); [Search Engine Roundtable](https://www.seroundtable.com/google-unlikely-to-increase-request-indexing-quota-34742.html); [Google API usage limits](https://developers.google.com/webmaster-tools/limits)

### Inferences
- Priority 1: add accurate `<lastmod>` per URL (e.g. date problem content/answer rendering last changed, from git or a build-time content hash), not build time on every URL. Google ignores lastmod that is not verifiably accurate.
- Priority 2: split the sitemap into a sitemap index with logical child sitemaps (e.g. `sitemap-exams.xml`, `sitemap-p-amc10.xml`, `sitemap-p-amc12.xml`, `sitemap-p-aime.xml`, `sitemap-p-other.xml`, `sitemap-core.xml`). Not required by size, but gives per-section indexing counts in Search Console's Sitemaps/Page indexing reports, which is the main diagnostic for "which sections does Google accept".
- Drop low-value utility URLs (`/settings`, possibly `/progress`) from the sitemap; keep only pages you want indexed.
- Internal linking depth: every problem should be reachable within ~3 clicks of the home page (home -> /exams or /problems/amc10 -> exam page -> problem). It largely is already; strengthen with a visible breadcrumb and with hub pages (e.g. /problems/amc10 listing years, year/contest hubs).
- Spend the scarce Request Indexing quota on hub pages (/exams, /problems/amc10, top exam pages like the latest AMC 10A/B), not individual problems; hubs then expose thousands of links.
- IndexNow is worth adding (cheap, Bing/Yandex/others; Bing powers several AI/chat search surfaces) but will not help Google. A post-deploy script can POST changed URLs; Crawler Hints may not be configurable for a workers.dev host (needs a zone) — another reason to move to a custom domain.
- Given Google's 2026 statements, expect weeks to months for a new site; the bottleneck is perceived unique value. Pages that render only the problem plus "on screen and graded" look thin and near-identical to AoPS/LIVE copies of the same statement. Adding unique, crawlable content per page (difficulty rating, topic tags, related problems, hints, short original solution or solution outline, stats) is the main lever for indexing beyond the home page. That is a content decision outside this note's technical scope but it directly governs indexing.
- External links/mentions (Mueller: tell others about the site, build community) increase crawl demand and are the other main lever.

### Gaps
- Exact current IndexNow per-request URL limit (commonly cited as 10,000) and the list of participating engines was not verified from indexnow.org in this session.
- Whether Bing Webmaster Tools' "import from Google Search Console" works for URL-prefix properties on workers.dev was not verified.
- No first-party Google number on how many pages of a new site get crawled initially.

## Which schema.org structured data Google supports for this content (2026), rich results, eligibility, deprecations

### Takeaway
Practice problems markup is dead (deprecated Nov 2025, docs removed Jan 6 2026); FAQ rich results ended May 7 2026; sitelinks search box ended Nov 2024; learning video and course info ended 2025. Still live and relevant: Education Q&A (Quiz/flashcards, but needs a visible accepted answer, which Lemma deliberately hides), BreadcrumbList (desktop only), Organization, WebSite (site name). MathSolver requires a real solver endpoint, so Lemma does not qualify.

### Cited Findings
- Current gallery (Nov 2026) lists: Article, Breadcrumb, Carousel, Course list, Dataset, Discussion forum, Education Q&A, Employer aggregate rating, Event, Image metadata, Job posting, Local business, Math solver, Movie, Organization, Product, Profile page, Q&A, Recipe, Review snippet, Software app, Speakable, Subscription/paywalled content, Vacation rental, Video. Practice problems, Quiz (standalone), Learning video, Sitelinks search box, FAQ are absent. — [Google structured data gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery)
- Changelog: 2024-11-29 sitelinks search box docs dropped ("no longer in Search results"); 2025-01-22 breadcrumbs shown only on desktop; 2025-06-12 phase-out banners on learning video, course info, ClaimReview, etc.; 2025-09-09 learning video and course info docs removed; 2025-11-05 deprecation notice on practice problems (Search Console report, Rich Results Test support removed Jan 2026); 2026-01-06 practice problem docs removed; 2026-05-08 FAQ rich result deprecation (stopped showing 2026-05-07); 2026-06-15 FAQ docs removed. No math solver or education Q&A deprecation entries. — [Google Search Central documentation updates](https://developers.google.com/search/updates)
- Coverage of the practice-problems removal: Google said removed features "aren't being used very often and aren't adding significant value to users". — [Search Engine Journal](https://www.searchenginejournal.com/google-deprecates-practice-problem-structured-data-in-search/560076/); [Search Engine Roundtable](https://www.seroundtable.com/google-drops-practice-problems-structured-data-help-docs-40705.html)
- Education Q&A: makes flashcard pages eligible for an education Q&A carousel (Search, Assistant, Lens). Types: `Quiz` with `hasPart` -> `Question` (`eduQuestionType: "Flashcard"` required, `text` required, exactly one `acceptedAnswer` required). Recommended: `Quiz.about`, `educationalAlignment` (`educationalSubject`, `educationalLevel`). Languages: English, Portuguese, Vietnamese (Spanish in Mexico). Questions must be immediately visible; content must include at least one question-answer pair; "the answer must be related to and answer the user's question"; single-question pages with user-submitted answers should use QAPage instead; markup goes on leaf pages only. — [Google: Education Q&A](https://developers.google.com/search/docs/appearance/structured-data/education-qa)
- Math solver: `MathSolver` on the home page with `potentialAction` `SolveMathAction` whose `target` is a URL template containing `{math_expression_string}`, plus `mathExpression-input`, `url`, `usageInfo` (privacy policy), `learningResourceType: "Math Solver"`; the user must get a solution and step-by-step walkthrough; no fully login/paywall-gated solvers. — [Google: Math solver](https://developers.google.com/search/docs/appearance/structured-data/math-solvers)
- BreadcrumbList: still supported; desktop only; needs at least two `ListItem`s with `position`, `name`, `item` (item optional on last). — [Google: Breadcrumb](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)
- Site names (`WebSite` with `name`, `url` on the home page) work at domain and subdomain level, not subdirectory level. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- `WebSite` structured data is one of the sources Google uses for title links. — [Google: Title links](https://developers.google.com/search/docs/appearance/title-link)

### Inferences
- Do: `WebSite` (name "Lemma", url, optional `alternateName`) + `Organization` (name, url, logo) on the home page only. Breadcrumb JSON-LD on problem and exam pages: Home > AMC 10 > 2019 AMC 10A > Problem 12, mirrored by a visible breadcrumb (also adds internal links).
- Do not ship practice-problem (`Quiz` with `MultipleChoice`/`learningResourceType: "Practice problem"`), FAQPage, or SearchAction markup expecting rich results; they produce nothing in 2026. `SearchAction` is harmless but useless.
- Education Q&A requires an `acceptedAnswer` in markup and, by Q&A content guidelines, matching visible content; that conflicts with Lemma's design (answers graded by API, not in page). Exposing answers in JSON-LD but hiding them on the page risks a structured-data manual action for markup not matching visible content. Skip unless Lemma adds a visible "show answer/solution" section on problem pages.
- MathSolver: not eligible (no expression-input solver). Skip.
- Non-rich-result schema (e.g. `LearningResource`, `Quiz` with `educationalAlignment`, `isPartOf` exam) may still help entity understanding but has no documented Google feature; low priority.

### Gaps
- Did not read the Q&A content guidelines page directly to confirm whether answers must be visible on page for Education Q&A; the education-qa doc itself does not say explicitly.
- No data on whether Google uses `LearningResource` for any non-rich-result purpose.

## Title tag, meta description and H1 patterns, and how searchers phrase queries

### Takeaway
Use the searcher's phrasing "2019 AMC 10A Problem 12" (word "Problem", not "#") in title and H1, keep "· Lemma" or "| Lemma" at the end, and write a page-specific description that includes something unique (topic, difficulty, answer format) instead of the current boilerplate.

### Cited Findings
- Google builds title links from `<title>`, the main visual title / first prominent `<h1>`, og:title, anchor text and links pointing to the page, and WebSite structured data; give every page a distinct, descriptive title; avoid "repeated or boilerplate text"; put the site name at the start or end with a delimiter such as hyphen, colon or pipe; Google may drop a repeated site name. — [Google: Title links](https://developers.google.com/search/docs/appearance/title-link)
- A Google search for the exact phrase "2019 AMC 10A Problem 12" returns results titled "2019 AMC 10A Problem 12" (LIVE by Po-Shen Loh, URL `/past-contests/amc10/2019A/problem/12`) and "2019 AMC 10A Problems" (AoPS wiki); Think Academy uses "2019 AMC 10 A". The ranking competitors for exam-level queries are AoPS wiki, LIVE, Think Academy, and PDF mirrors. — [Web search results snapshot, LIVE page](https://live.poshenloh.com/past-contests/amc10/2019A/problem/12)

### Inferences
- Problem page: `<title>2019 AMC 10A Problem 12 · Lemma</title>`; `<h1>2019 AMC 10A Problem 12</h1>` (can keep a short "#12" badge visually). "#12" is unlikely to be what people type; "problem 12" matches the query and the competitors' titles.
- For shared AMC 10/12 problems that 301 to the AMC 12 page, mention both in title or a visible subtitle, e.g. "2019 AMC 12A Problem 8 (AMC 10A Problem 10) · Lemma", so the page can rank for the AMC 10 query too.
- Description pattern (unique per page, ~120–155 chars): "Try 2019 AMC 10A Problem 12 (mean, median and modes of dates): enter your answer and get it graded instantly. Difficulty 1.8, free, no account." Pull topic/difficulty from data Lemma already has.
- Exam page: title "2019 AMC 10A Problems: practice all 25 online · Lemma", H1 "2019 AMC 10A". Hub: "AMC 10 Practice Problems: every past AMC 10 problem by year · Lemma" targeting the head term.
- Change og:type to `article` on problem pages is optional; consider per-page og:image later.

### Gaps
- No query-volume data (Google Trends / Keyword Planner / Search Console queries) was gathered; phrasing variants ("2019 amc 10a #12", "amc 10a 2019 problem 12", "2019 amc 10a q12") are untested. Once pages are indexed, Search Console query reports are the authoritative source.

## Core Web Vitals and rendering (KaTeX, static pages, on-page JS)

### Takeaway
Server-rendered KaTeX on static HTML is the right setup: the content is in the initial HTML, so Google does not need to execute JS to see it. The only realistic CWV risk is layout shift from KaTeX/web fonts loading late; preload the two woff2 fonts used above the fold.

### Cited Findings
- KaTeX can pre-render on the server in Node and send plain HTML; the CSS and font files are still required on the client; default output is HTML+MathML. — [KaTeX README](https://unpkg.com/katex@0.18.1/README.md); [KaTeX](https://katex.org/)
- Mueller (July 2026): quality evaluation includes the full page experience a user sees, "it's not just the text". — [Search Engine Journal](https://searchenginejournal.com/google-explains-seo-connection-of-site-quality-to-non-indexed-pages/582683)
- Crawl capacity rises when a site responds fast and consistently; 5xx/429 reduce it. — [Google: Large site crawl budget](https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget)

### Inferences
- Add `<link rel="preload" as="font" type="font/woff2" crossorigin>` for KaTeX_Main-Regular and KaTeX_Math-Italic (and the body serif) to minimize CLS; keep `font-display` consistent.
- The MathML half of KaTeX output gives Google a text representation of the math; keep "htmlAndMathml" output (don't switch to HTML-only).
- The 5-minute `max-age` on HTML is fine; Cloudflare edge responses are fast. Ensure the answer widget JS does not shift layout when it hydrates (reserve its height).
- Check field data in Search Console's Core Web Vitals report once traffic exists; with near-zero traffic there will be no CrUX data, so use Lighthouse/PageSpeed lab tests in the meantime.

### Gaps
- No published measurement of KaTeX's effect on CLS/LCP found; must be tested on Lemma's own pages.

## Canonicalization pitfalls (trailing slashes, .html, AMC 10/12 shared problems, duplicate hosts)

### Takeaway
Lemma's canonical setup is mostly right (self-canonical clean URLs, 301 for AMC 10/12 duplicates), but the trailing-slash and .html redirects are 307 (temporary) and should be 308/301; preview and other hosts must be kept out of the index.

### Cited Findings
- Google clusters same/very-similar pages and picks one canonical, using signals including HTTPS, redirects, sitemap inclusion, and rel=canonical; a canonical preference "is a hint, not a rule"; "Some duplicate content on a site is normal" and isn't spam. — [Google: Canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization)
- Avoid long redirect chains; return real 404/410 for removed pages. — [Google: Large site crawl budget](https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget)

### Inferences
- Change the slash and .html redirects from 307 to 301/308. Temporary redirects are a weaker canonical signal (Google may keep the redirecting URL). In Workers static assets this is the `html_handling` behavior; if it cannot be made permanent there, handle in the Worker.
- Keep sitemap URLs, canonical tags, internal links and og:url all identical (no slash, no .html). The audit shows they already match.
- AMC 10/12 shared problems: current 301 to the AMC 12 copy is correct. Make the canonical page's title/H1/visible text mention both exam slots so it ranks for both queries; ensure the AMC 10 exam page links directly to the canonical URL, not via the redirect.
- Duplicate hosts: any Workers preview URLs (`*-<hash>.<name>.workers.dev` version previews) and any staging host should send `X-Robots-Tag: noindex` or be disabled; the canonical tag already points at the production host, which also helps.
- When moving to a custom domain: 301 every workers.dev URL path-for-path to the new domain, update canonicals/sitemap, and use Search Console's Change of Address tool only if both are verifiable as properties (Change of Address requires verified domain-level sites; unverified on workers.dev).
- `/redirects.txt` appeared to serve the 404 page body; make sure non-existent URLs consistently return status 404 (soft 404s waste crawl).

### Gaps
- Did not verify whether Cloudflare Workers static assets can be configured to emit 308 instead of 307 for `html_handling` redirects.
- Did not check Workers preview URL behavior for this project.

## Does a *.workers.dev subdomain carry SEO disadvantages vs a custom domain?

### Takeaway
Yes, likely. Google's Mueller said in January 2026 that free subdomain hosting "attracts a lot of spam & low-effort content" and makes SEO harder, and a workers.dev subdomain is that kind of shared free namespace. A custom domain also unlocks a Search Console Domain property, Cloudflare zone features (Crawler Hints) and long-term brand signals. Move early, before rankings accumulate.

### Cited Findings
- Jan 19, 2026: on a site on a free subdomain service (listed on the Public Suffix List) that was indexed but invisible in results, Mueller: "A free subdomain hosting service attracts a lot of spam & low-effort content", likening it to "opening up shop on a site that's filled with – potentially – problematic 'flatmates'", and noting the topic was "already been extremely well covered"; advised promoting the site and building community. He also cautioned against cheap TLDs for similar reasons. SEJ's "don't use free hosting as a test" is the author's analysis, not Mueller's quote. — [Search Engine Journal](https://www.searchenginejournal.com/googles-mueller-free-subdomain-hosting-makes-seo-harder/565249/); [Search Engine Roundtable](https://www.seroundtable.com/google-warns-free-subdomain-hosts-40783.html)
- Site names are supported for subdomain-level sites (so "Lemma" can show as site name on workers.dev), but not subdirectories. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- Cloudflare Crawler Hints is configured per zone in the dashboard; docs don't mention workers.dev. — [Cloudflare Crawler Hints](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/)
- Older position: a Google trends analyst disputed that shared web hosting (shared IPs) hurts SEO; this is about shared servers, not shared hostnames. — [TechRadar](https://techradar.com/news/google-senior-trends-analyst-disputes-claim-that-shared-web-hosting-hurts-seo-performance)

### Inferences
- Lemma's "only home page indexed" pattern matches the Jan 2026 case (indexed, not surfacing) plus the Nov 2026 "general quality" and "takes time" statements. The workers.dev host is a plausible contributing factor; it is cheap to remove.
- A Search Console Domain property needs a DNS TXT record on the domain; you can't add one for workers.dev, so URL-prefix is the only option there. A custom domain allows a Domain property covering all subdomains/protocols.
- Recommend: buy a short, clean .com/.org (avoid cheap TLDs per Mueller), attach it as a Workers custom domain, 301 all workers.dev paths to it, re-submit sitemaps under a new Domain property, and do this now while there are no rankings to lose. Every week spent building signals on workers.dev is partially wasted.

### Gaps
- No Google statement specifically about workers.dev, pages.dev or vercel.app found.
- Did not verify that workers.dev is on the Public Suffix List (believed to be, which would make Google treat each subdomain as a separate site, but neighborhood effects still apply per Mueller).

## Prioritized action list (synthesis of the above)
1. Move to a custom domain now (301 path-for-path, Domain property, re-submit sitemaps). [workers.dev section]
2. Make redirects permanent: trailing slash and .html 307 -> 301/308. [canonicalization]
3. Retitle problem pages "YYYY AMC 10A Problem N · Lemma" with matching H1; unique per-page descriptions with topic/difficulty; mention both AMC 10/12 slots on shared problems. [titles]
4. Add unique, visible per-page value (topic tags, difficulty, related problems, hints/solution outline) since Google's 2026 guidance attributes non-indexing to perceived value. [indexing]
5. Sitemap index split by section, accurate per-URL lastmod, remove utility URLs. [indexing]
6. JSON-LD: WebSite + Organization on home; BreadcrumbList + visible breadcrumbs on exam/problem pages. Skip practice problems, FAQ, SearchAction, MathSolver; Education Q&A only if answers become visible. [structured data]
7. Preload KaTeX/body fonts; reserve space for the answer widget; keep HTML+MathML output. [CWV]
8. IndexNow for Bing/others via post-deploy script (and Crawler Hints once on a zone). Doesn't help Google. [indexing]
9. Use Request Indexing on a handful of hubs only; earn external links/mentions (community posts) to raise crawl demand. [indexing]
10. Noindex/disable preview hosts; confirm all missing URLs return 404. [canonicalization]
