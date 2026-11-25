# How contest-math sites rank for AMC/AIME queries, and Lemma's duplicate/thin-content risk

Research date: 2026-11-25. Method note: "search results" below come from the WebSearch tool (a US web search index), which approximates but is not guaranteed to match live Google rankings or ordering. artofproblemsolving.com was not fetched (project rule); facts about it come only from search-result titles/snippets.

## Who ranks for AMC/AIME query types, and what the winners have in common

### Takeaway
Exact-problem and exact-exam queries ("2019 AMC 10A problem 12", "2019 AMC 10A") are owned by the AoPS Wiki, with LIVE by Po-Shen Loh as the clear #2 (problem page, exam page, exam PDF, and localized /es/ and /zh/ copies all indexed), followed by Think Academy's question-wiki and smaller wikis. Generic queries ("AMC 10 practice", "AMC 8 practice problems", "AIME practice") are won by official MAA PDFs, AoPS Wiki hub pages, Brilliant wiki prep pages, university math-circle PDFs, and content-marketing blogs (Cuemath, Achievable, Think Academy) — not by interactive trainers. No interactive drill site (amctrainer.com, MathDash) appeared for any query tested.

### Cited Findings
**"2019 AMC 10A problem 12"**
- Results, in order returned: AoPS Wiki "2019 AMC 10A Problems"; LIVE "2019 AMC 10A Problem 12" (live.poshenloh.com/past-contests/amc10/2019A/problem/12); AoPS wiki mirror (wiki.artofproblemsolving.com); Think Academy question-wiki paper pages (thethinkacademy.com/question-wiki/paper/734 and /567); LIVE exam PDF (/images/past-contests/pdf/amc10-2019A-exam.pdf) plus its /es/ copy; LIVE exam page (/past-contests/amc10/2019A); AoPS printable post-collection PDFs; mathwo.github.io solutions PDF; Think Academy blog "2019 AMC 10A Real Questions and Analysis"; LIVE /zh/ exam page; Brainscape flashcards; AoPS answer key; a Hugging Face dataset viewer — [WebSearch results](https://live.poshenloh.com/past-contests/amc10/2019A/problem/12)
- The search summary drew problem text and the answer from LIVE and worked numbers from Think Academy, i.e. pages with solutions get used as the answer source — [LIVE problem page](https://live.poshenloh.com/past-contests/amc10/2019A/problem/12?practice=1)

**"2019 AMC 10A" problems/solutions**
- Results: AoPS Wiki problems page; Think Academy question-wiki (two paper IDs); official MAA solutions pamphlet PDF hosted at isinj.com; LIVE exam PDFs and exam page; AoPS wiki mirror; Random Math wiki ("2019 AMC 10A - Problems & Solutions | Random Math Wiki", wiki.randommath.com/amc10/2019/part-a and /MAA/AMC10/2019_A); Think Academy blog; Brainscape; ZIML (Areteem) PDF; pengi.ai blog "2019 AMC 10A questions analysis"; mathwo PDF — [Random Math wiki](https://wiki.randommath.com/amc10/2019/part-a); [isinj.com MAA pamphlet](https://www.isinj.com/mt-amc10/2019-AMC-10-A-Solutions.pdf)

**"AMC 10 practice problems"**
- Results: MAA "AMC 10 Student Practice Questions" PDF (maa.org); CliffsNotes mock; Berkeley Math Circle PDFs; MAA 2017 practice-questions PDF; UT Austin SMMG PDF; Scribd; AoPS Wiki "AMC 10 Problems and Solutions" (snippet title "GETTING READY FOR THE AMC 10?"); Brilliant wiki "AMC 10/12 Math Contest Preparation" (brilliant.org/wiki/amc-1012-math-contest-preparation); Think Academy "AMC 10 Daily Practice Round 2"; Cheenta "AMC 10 Algebra Previous Year Questions - Year wise"; Overleaf mock — [MAA PDF](https://www.maa.org/sites/default/files/pdf/AMC/d-publication/d1-pubarchive/2008-9pub/TMQ-AMC_1012,2009.pdf); [Brilliant wiki](https://brilliant.org/wiki/amc-1012-math-contest-preparation)

**"AMC 8 practice problems"**
- Results: MAA 2016 AMC 8 practice-problems PDF; Scribd copies; Cuemath "Free AMC 8 Practice Test Sheets + a 12-Week Prep Plan for 2027" (blog with original problems, dated to the 2027 cycle); Berkeley Math Circle; Achievable "AMC 8 practice questions and solutions" (three near-duplicate URLs under /exams/amc-8/, /amc-8-10-12/, /amc-12/); Wayground (Quizizz) quiz; Google Slides deck; AoPS Wiki "AMC 8"; Hugging Face dataset — [Cuemath](https://www.cuemath.com/blog/amc-8-practice-test/); [Achievable](https://achievable.me/exams/amc-8/resources/amc-8-practice-questions-and-solutions/)

**"AIME practice"**
- Results: a personal handout PDF (yu-dylan.github.io); Brilliant wiki "AIME Math Contest Preparation"; Achievable "Understanding AIME question formats"; an AoPS community thread "practice aime exam"; Berkeley Math Circle; MAA teacher manual; Tanya Khovanova blog; AoPS Wiki AIME; Wikipedia; randommath.com/tournaments/aime; practicetestgeeks.com "AIME Practice Test 2026"; Areteem course pages; Think Academy blog and lecture pages — [Brilliant AIME wiki](https://brilliant.org/wiki/aime-math-contest-preparation); [Random Math](https://randommath.com/tournaments/aime)

**Title formats observed**
- LIVE problem page title: "2019 AMC 10A Problem 12 — Solution | LIVE by Po-Shen Loh" (exact-match year+contest+problem number, then "Solution") — [LIVE](https://live.poshenloh.com/past-contests/amc10/2019A/problem/12)
- LIVE exam page title: "2019 AMC 10A Problems"; concept page "Median (data) — AMC & AIME Problems | LIVE by Po-Shen Loh"; concept index "AMC & AIME Problems by Concept | LIVE by Po-Shen Loh" — [LIVE concepts](https://live.poshenloh.com/past-contests/concepts)
- AoPS titles mirror the canonical naming "2019 AMC 10A Problems" / "2019 AMC 10A Answer Key" — [search result](https://www.artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems)

### Inferences
- Winning pages for exact queries share: exact canonical naming in title/H1 ("YYYY AMC 10A Problem N"), a full solution on the page, dense internal linking (prev/next, exam index, answer key), and long history. AoPS has ~two decades of age and backlinks; LIVE ranks #2 despite being much newer, which suggests strong on-page solution content + a big brand (Po-Shen Loh) + full archive linking can compete.
- Generic "practice" queries reward explainer/guide pages and downloadable PDFs, not app shells. Lemma would need a real landing page per contest ("AMC 10 practice: every past problem, timed, graded") with substantial text, not just a tool UI.
- Interactive trainers without crawlable per-problem text (amctrainer.com) are invisible in search.

### Gaps
- Backlink counts and domain age per competitor were not measured (no Ahrefs/Semrush access).
- Exact Google positions and SERP features (AI Overviews, People Also Ask, video carousels) could not be observed; WebSearch ordering is a proxy.
- Snippet/meta-description texts were mostly not returned by the tool.

## How LIVE, amctrainer, MathDash, Brilliant and others structure pages for SEO

### Takeaway
LIVE is the model to study: a static, crawlable page per problem at /past-contests/{contest}/{year}{A|B}/problem/{n} with problem, choices, answer, small hint, big hint, written solution, Elo-style difficulty number with band links, concept-tag links, prev/next links, and "Problem N in other years" links — plus ~255 concept hub pages and localized /es/ /zh/ versions. amctrainer.com and MathDash are app-style trainers with no visible indexable problem pages. Brilliant ranks with long-form wiki prep pages, not problem pages.

### Cited Findings
- LIVE problem page contains: problem statement, answer choices, "Answer: E", "Small hint", "Big hint", "Solution", breadcrumb (Past contests > AMC 10 > 2019 AMC 10A), difficulty rating (1350) with band links like /past-contests/difficulty/1200-1400 (bands 200-400 up to 3600-3800), concept links (/past-contests/concepts/mean, /median-data, /mode), prev/next problem links, "Problem 12 in other years" list (~2000–2026), and the tagline "Solved it? Now explain it to someone who is stuck." No video on this page — [LIVE problem page](https://live.poshenloh.com/past-contests/amc10/2019A/problem/12)
- LIVE concept index: ~255 concepts in 8 categories (arithmetic 20, algebra 47, number theory 29, geometry 86, combinatorics 34, prob/stats 21, logic 5, techniques 13), each with a problem count; intro says every real AMC 8/10/12/AIME problem "is tagged by the math concepts its solution uses"; describes curated solutions and "many with video solutions" — [LIVE concepts](https://live.poshenloh.com/past-contests/concepts)
- LIVE concept page "Median (data)": ~90 words of concept text, does not define the median, links out to an Expii lesson; lists 60 problems (18 AMC 8, 17 AMC 10, 23 AMC 12, 2 AIME) as links like "2017 AIME I #11", grouped by contest, oldest-first; difficulty filter 800–2800; links to 21 sibling stats concepts — [LIVE Median concept](https://live.poshenloh.com/past-contests/concepts/median-data)
- LIVE also publishes exam PDFs (/images/past-contests/pdf/amc10-2019A-exam.pdf) and translated pages (/es/, /zh/) that are indexed — [WebSearch results](https://live.poshenloh.com/zh/past-contests/amc10/2019A)
- amctrainer.com: single-page interactive tool ("AMC Trainer!") serving random past AMC 8/10/12/AIME problems by level, answer entry (letter or 3-digit AIME), streak counter, drawing tool, color/font settings, links to an AoPS thread for feedback; no worked solutions or per-problem URLs visible — [amctrainer.com](https://amctrainer.com/)
- MathDash title: "MathDash — Structured Math Training for AMC, MATHCOUNTS & AIME"; body content not returned to the fetcher (likely client-rendered), and MathDash did not appear in any search tested — [mathdash.com](https://mathdash.com/)
- Brilliant ranks with wiki guides "AMC 10/12 Math Contest Preparation" and "AIME Math Contest Preparation" — [Brilliant](https://brilliant.org/wiki/amc-1012-math-contest-preparation)
- Think Academy ranks with a "question-wiki" of exam papers and per-exam "Real Questions and Analysis" blog posts — [Think Academy](https://www.thethinkacademy.com/blog/?p=10432)
- Achievable publishes the same article under three URL paths (amc-8, amc-8-10-12, amc-12), all indexed — [Achievable](https://achievable.me/exams/amc-8-10-12/resources/amc-8-practice-questions-and-solutions/)

### Inferences
- Lemma's URL/title scheme should mirror canonical naming: e.g. /amc10/2019a/12 titled "2019 AMC 10A Problem 12 — Hints & Solution | Lemma". Pages lacking a solution are weaker than LIVE's on the same query.
- LIVE's on-page features (hints, solution, difficulty, concept tags, cross-year links) are essentially what Lemma has or plans; to beat it Lemma needs something LIVE lacks — e.g. per-problem aggregate stats (solve rate, median time, common wrong answer), Lemma-authored solutions for every problem, and genuinely explanatory concept pages (LIVE's are thin: ~90 words).
- The difficulty-band and "problem N in other years" pages are cheap long-tail hubs LIVE uses; Lemma can copy the pattern.
- Client-rendered content (MathDash, amctrainer) gets no search visibility; Lemma's problem text, solution and stats must be in server-rendered HTML.

### Gaps
- Could not view raw HTML (meta descriptions, schema.org markup, canonical tags) for LIVE; fetcher returned rendered text only.
- MathDash's per-problem pages (if any) could not be inspected.
- Brilliant's per-problem pages were not examined.

## Google 2024–2026 policies: scaled content, helpful content, duplicate/syndicated text

### Takeaway
There is no "duplicate content penalty"; Google simply picks one version to show and filters the rest, and its original-content systems favor the original source (here AoPS/MAA-era copies). The real risk for 8,000 pages of reused MAA text is (a) being filtered/not indexed as duplicates, and (b) if the pages look mass-produced with little added value, falling under scaled content abuse or the core (former helpful-content) quality systems, which can depress the whole site. Added value must be in the main content: original solutions, hints, explanations, and unique data.

### Cited Findings
- Scaled content abuse definition: "many pages are generated for the primary purpose of manipulating Search rankings and not helping users"; "typically focused on creating large amounts of unoriginal content that provides little to no value to users" — [Google Search Central blog, Mar 2024](https://developers.google.com/search/blog/2024/03/core-update-spam-policies)
- Examples in the spam policy include "Scraping feeds, search results, or other content to generate many pages", "Stitching or combining content from different web pages without adding value", "Using generative AI tools ... to generate many pages without adding value for users" — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- Scraping policy: "Republishing content from other sites without adding any original content or value, or even citing the original source"; "Reproducing content feeds from other sites without providing some type of unique benefit to the user"; compiling sites "without substantial added value to the user" — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- Thin-affiliation analog: good pages add value via "additional information about price, original product reviews, rigorous testing and ratings, navigation of products or categories, and product comparisons" — i.e. Google names ratings, navigation and comparisons as legitimate added value on otherwise-shared base content — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- Scaled content abuse applies "no matter whether content is produced through automation, human efforts, or some combination" — [SEJ summarizing Google](https://www.searchenginejournal.com/in-depth-look-at-google-spam-policies-updates/511005/); Google's blog: policy targets "producing content at scale to boost search ranking" — [Google blog](https://blog.google/products/search/google-search-update-march-2024/)
- March 2024 core update expected to "reduce low-quality, unoriginal content in search results by 40%"; later update: "45% less low-quality, unoriginal content" — [Google blog](https://blog.google/products/search/google-search-update-march-2024/)
- Helpful content system: "In March 2024, it evolved and became part of our core ranking systems" (now listed as retired) — [Google ranking systems guide](https://developers.google.com/search/docs/appearance/ranking-systems-guide)
- Deduplication: "our systems show only the most relevant results to avoid unhelpful duplication"; Original content systems: "help ensure we are showing original content prominently" — [Google ranking systems guide](https://developers.google.com/search/docs/appearance/ranking-systems-guide)
- "Having some good site-wide signals does not mean that all content from a site will always rank highly" — [Google ranking systems guide](https://developers.google.com/search/docs/appearance/ranking-systems-guide)
- Helpful-content self-assessment questions: "Does the content provide original information, reporting, research, or analysis?"; "Does the content provide substantial value when compared to other pages in search results?"; "If the content draws on other sources, does it avoid simply copying or rewriting those sources, and instead provide substantial additional value and originality?"; warning signs: "Are you mainly summarizing what others have to say without adding much value?", "Are you using extensive automation to produce content on many topics?"; "using generative AI to produce large amounts of text without manual oversight or curation represents little to no effort" — [Google: Creating helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)
- Duplicate content is not a negative ranking factor; Google makes "a pragmatic editorial decision to not show a page with the same content" — [SEJ](https://www.searchenginejournal.com/google-duplicate-content-is-not-a-negative-ranking-factor/); syndication: Google usually shows only one version; not a penalty but dilutes traffic — [Practical Ecommerce](https://www.practicalecommerce.com/how-google-detects-duplicate-content)
- Google updated canonicalization docs in 2023 to stop recommending rel=canonical for syndicated content, suggesting noindex for syndicated copies instead — [Search Engine Land](https://searchengineland.com/google-no-longer-recommends-canonical-tags-for-syndicated-content-406491)
- Quality rater guidelines: scraped/copied pages "should be rated Lowest, even if the page assigns credit for the content to another source" — [SEJ](https://www.searchenginejournal.com/in-depth-look-at-google-spam-policies-updates/511005/)
- Danny Sullivan (Search Liaison) example of acceptable AI use: summarizing a site's own reviews is "providing an added value as opposed to being the entire main content" — [SEJ](https://www.searchenginejournal.com/in-depth-look-at-google-spam-policies-updates/511005/)
- Jan 2025 rater guidelines grew from 170 to 181 pages, realigning low-quality sections with spam policies including a scaled-abuse section (secondary source) — [ppc.land](https://ppc.land/scaled-content-abuse/)
- Sites hit by scaled content abuse manual actions get a Search Console notice and can file reconsideration; secondary sources say Google began issuing scaled-content manual actions around June 2025 (unverified) — [ppc.land](https://ppc.land/scaled-content-abuse/)

### Inferences
- A Lemma page whose only text is the MAA statement + answer box is, in Google's terms, a near-duplicate of AoPS/LIVE/Think Academy pages; expected outcome is "Crawled/Discovered – currently not indexed" for most of the 8,000 pages, not a penalty. Mass-publishing all 8,000 at once with thin templated wrappers is exactly the pattern scaled-content and core systems look for, and could hold the whole domain down.
- Interactive features (answer box, timer) are real user value but contribute little crawlable text; Google evaluates main content. The signals most likely to count: (1) Lemma-written solutions and hints on every indexed page (visible in HTML, not hidden behind JS-only fetch — a click-to-reveal is fine if the text is in the DOM); (2) unique aggregated data per problem — solve rate, average time, most-chosen wrong answer, rating history — which no competitor shows; (3) explanatory concept pages; (4) cross-linking by concept/difficulty.
- Safer rollout: index only problems that have an original solution/hints (noindex the rest until they do), and grow the indexed set gradually. Always attribute the MAA as source of the statement.
- Avoid LLM-bulk-written solutions without human review; Google's guidance explicitly flags un-curated AI text at scale as "little to no effort."

### Gaps
- No Google statement found specifically about public-domain-like or licensed contest problem text reused across many sites; MAA copyright/licensing for republishing was not researched here.
- Could not verify claimed "August 2026" or "September 2026" spam updates from primary sources (Search Status Dashboard not checked).

## Concept/topic hub pages: do they rank, and for what?

### Takeaway
Weak evidence that concept hubs rank for broad queries: LIVE's concept index surfaced for an "AMC practice problems" style query, but no concept page surfaced for the generic queries tested, and LIVE's concept pages are thin (~90 words, link lists). Hubs are likely more valuable as internal-link structure (crawl paths, topical clustering) and for long-tail "AMC [topic] problems" queries than as head-term rankers.

### Cited Findings
- LIVE's "AMC & AIME Problems by Concept" page appeared in results for "MathDash AMC practice problems site" — [WebSearch result](https://live.poshenloh.com/past-contests/concepts)
- Topic-by-contest pages do rank: Cheenta "AMC 10 Algebra Previous Year Questions - Year wise" appeared for "AMC 10 practice problems" — [Cheenta](https://cheenta.com/?p=49989)
- Topic-focused blog content (Achievable geometry/logic, Cuemath topic-group sheets) ranks for "AMC 8 practice problems" — [Cuemath](https://www.cuemath.com/blog/amc-8-practice-test/)
- LIVE concept pages carry ~90 words of concept text and do not define the concept; they mainly list problem links — [LIVE Median concept](https://live.poshenloh.com/past-contests/concepts/median-data)

### Inferences
- Lemma could beat LIVE's hubs by writing real mini-lessons (definition, worked example, common traps, a ranked problem ladder by difficulty with solve-rate data) on high-volume topics like "AMC counting and probability problems", "AMC 10 geometry problems", "AIME number theory problems".
- Hubs plus difficulty-band pages give every problem page multiple internal links, which helps Google discover and value the problem pages.

### Gaps
- No keyword-volume data or rank tracking for concept queries ("AMC geometry problems", etc.); recommend a follow-up search pass on those exact queries.

## Programmatic edu / problem-bank sites hit or succeeding after core updates (2023–2026)

### Takeaway
Clear 2023–2026 evidence on edu problem banks is dominated by AI-driven losses (Chegg, Course Hero, Brainly, Quizlet, Studocu), attributed mainly to ChatGPT and AI Overviews rather than to specific core updates. On the success side, LIVE's past-contest archive (a programmatic problem bank with original hints/solutions/difficulty/concepts) now ranks #2 behind AoPS for exact problem queries. Documented scaled-content deindexing cases exist for generic programmatic sites, but I found none specifically about math-contest sites.

### Cited Findings
- Chegg's non-subscriber traffic fell 49% YoY in January 2025; Chegg's filings say AI Overviews keep users on Google; Chegg sued Google in Feb 2025 — [Bloomberg](https://www.bloomberg.com/news/articles/2025-02-24/chegg-sues-alphabet-saying-google-ai-prompted-business-review); [EdTech Innovation Hub](https://www.edtechinnovationhub.com/news/chegg-reports-24-revenue-drop-sues-google-over-ai-impact-on-online-learning)
- Kevin Indig analysis: Chegg organic traffic rose after AI Overviews launched (May 2024) and only began falling in Oct 2024; Course Hero, Brainly, Studocu, Quizlet saw significant losses since ChatGPT — [Growth Memo](https://www.growth-memo.com/p/cheggmate)
- Chegg revenue reportedly fell 78% from peak (secondary) — [FourWeekMBA](https://fourweekmba.com/ai-chegg-sales-fell-78-from-peak-filing-cites-chatgpt-google/)
- Glenn Gabe reported multiple sites fully deindexed after the March 2024 spam rollout, with considerable AI content per an Originality.ai study (secondhand) — [ppc.land / search summary](https://ppc.land/scaled-content-abuse/)
- A programmatic SEO site's recovery from "30,000 to 5" indexed pages is documented in a developer post (anecdotal) — [DEV Community](https://dev.to/kavelaltd/how-we-recovered-from-a-30000-to-5-google-deindex-on-a-programmatic-seo-site-40io)
- SEJ: scaled AI content often fails due to Google's crawl economics (many pages never get indexed) — [SEJ](https://www.searchenginejournal.com/scaled-ai-content-often-fails-googles-crawl-economics-explain-why/)

### Inferences
- For Lemma, the AI-answer trend matters as much as spam policy: problem queries now get AI summaries that quote whichever page has the solution text (the search tool's own summary used LIVE's page). Pages with clear, citable solutions and unique stats are more likely to be cited.
- LIVE is the nearest proof that a newer problem-bank can rank behind AoPS when each page carries original solution content and dense structure.

### Gaps
- No primary-source case study found of a math-contest or homework problem bank specifically hit by a named core update (2023–2026).
- Gabe's gsqi.com analyses were not retrieved directly; claims via secondary sources are unverified.
- No traffic data for LIVE, Think Academy or Random Math to quantify their success.
