# Off-site growth and link-building for Lemma (free AMC/AIME practice site)

Research date: 2026-11-25. Scope: backlinks, mentions and users from free, ethical channels. Social-media content strategy is already covered in `reports/2026-11-25_competitor-researcher_social-media.md` and is not repeated here. AoPS pages were not fetched (project rule); only search snippets about AoPS were used. Several Reddit mirrors failed to load (DNS error, 403), so current subreddit rules could not be read verbatim. That is the biggest gap in these notes.

## Prioritized channel list (summary for the report writer)

Ranked by how likely each one is to produce a real link or real users at zero cost. The ranking is my judgment based on the findings below.

1. **"Best AMC resources" roundup posts that already list indie tools.** Think Academy's 11 Nov 2026 post links out to amctrainer.com and mathprepare.com. Offer Lemma for inclusion in lists like it.
2. **Wiki-style resource hubs.** The AoPS Wiki "Resources for mathematics competitions" page lists third-party practice sites (8gwifi, MathLLMlab, AMC Trainer, Toomates). It is user-editable, but the owner must do any edit by hand, with disclosure, and AoPS norms apply. Agents must not fetch or edit it.
3. **Student-specific programs with built-in showcases.** Hack Club YSWS programs and Summer of Making-style project pages, and the Congressional App Challenge (2027 cycle; the 2026 deadline of 26 Oct 2026 has passed).
4. **Math club teachers and university outreach pages.** For example, Montana State's AMC page links only to AoPS wiki problem lists, so an interactive free alternative fills a real gap. The approach is a short email from the owner to the club sponsor or page contact.
5. **Reddit (r/CompetitionMathUSA, r/MathOlympiad; r/learnmath and r/mathematics only via megathreads or designated days).** These bring users rather than ranking value, since Reddit links are nofollow/ugc (general knowledge, not verified here).
6. **Discord communities (vEnhance's server, OMMC, TopsOJ).** Users, not links. Follow each server's self-promo channel rules.
7. **Show HN / Product Hunt.** Low fit. I found no Show HN for an AMC practice tool. A math-education Show HN can do well, but the HN audience is mostly adults.
8. **Math Stack Exchange.** Only when an answer genuinely needs the tool, always with disclosure. Very low volume.

---

## 1. Which communities do AMC/AIME students and coaches use, and what are their self-promotion rules?

### Takeaway
Student traffic concentrates in a few small, rule-bound places: AMC-specific subreddits (r/CompetitionMathUSA, r/MathOlympiad), contest Discord servers (vEnhance's server, about 5.1K members), and AoPS. General math subreddits restrict self-promotion to megathreads or designated days. Stack Exchange requires disclosure in every post that mentions your own site.

### Cited Findings
- **r/CompetitionMathUSA** exists for US contest math (AIME cutoff predictions, AMC 8 prep, scoring). A search snippet of its rules shows tutoring ads limited to once a month. I could not read the full sidebar because the mirror failed to load. — [redlib mirror (snippet)](https://redlib.hackliberty.org/r/CompetitionMathUSA)
- **r/MathOlympiad** covers AMC 10/12, AIME and olympiad prep. A moderator post says many questions about AMC 10/12 and AIME prep come in every week, and calls it "a smaller but helpful subreddit". — [mirror (snippet)](https://reddit.birdcat.cafe/r/MathOlympiad); [mirror](https://libreddit.winscloud.net/r/MathOlympiad)
- **r/learnmath** (January 2021 mirrored post): channel and website posts go in a resources megathread and are removed otherwise. This may be out of date. — [mirror](https://libreddit.app.runonflux.io/r/learnmath)
- **r/mathematics** (2021 announcement): proposed allowing only content-based self-promotion, on Saturdays only, at mod discretion. — [mirror](https://nyc1.lr.ggtyler.dev/r/mathematics/comments/njna1w/state_of_the_sub_announcements_and_feedback/icxmtja/?context=3); rules wiki mirror at [lr.us.psf.lt](https://lr.us.psf.lt/r/mathematics/wiki/rules)
- A 2026 third-party guide says most math subreddits have strict rules against self-promotion and advises against advertising on r/learnmath. — [painonsocial](https://painonsocial.com/subreddits/math-tutors)
- **Discord servers:** vEnhance's server (Evan Chen), about 5,100 members, a high-school math contest community — [Discord listing](https://discord.com/servers/venhance-s-server-780468665019269191). OMMC Community (Online Monmouth Math Competition, a nonprofit) — [Discord listing](https://discord.com/servers/ommc-community-796756256022200350). TopsOJ Official, with original contests, mock generators and math games — [Discord listing](https://discord.com/servers/topsoj-official-math-rankings-contests-1132013378437656646). Gauss Group, an Illinois student-run group — [partner page](https://sites.google.com/view/phimc/partners). Member counts come from third-party listings and were not verified.
- Evan Chen's FAQ links his Discord, Instagram, YouTube and Twitch — [evanchen.cc FAQ](https://web.evanchen.cc/faq-personal.html)
- **Stack Exchange:** "if you mention your product, website, etc. in your question or answer, you must disclose your affiliation in your post." Heavy promotion "will nearly always result in your posts being flagged as spam", and links must be directly relevant to the answer. — [Stack Exchange help (Teams mirror)](https://stackoverflowteams.com/help/promotion); [MathOverflow help mirror](https://scriptagc.wasmer.app/http_mathoverflow_net/help/behavior)
- **MathDash** launched its first live competition (February 2024, MATHCOUNTS-level) with a post on the Codeforces blog. Its founders are former USAMO participants. It later joined YC. — [Codeforces mirror](https://mirror.codeforces.com/topic/126063/en3) (did not load; info from snippet); [YC](https://www.ycombinator.com/companies/mathdash)

### Inferences
- The best Reddit fit is r/CompetitionMathUSA and r/MathOlympiad. A post framed as "I'm a student, I built a free, no-account trainer, feedback welcome", posted once and with disclosure, fits a "once a month" style limit. Timing just after AMC 10/12 (November) or before AIME (February) matches peak question volume.
- Discord servers usually have a #self-promo or #resources channel. Post there, not in general chat (typical norm, unverified per server).
- Competitive formats (MathDash's live contests, Lemma's daily mini leaderboard) give a community something to *do*, which is easier to share than "a practice site".

### Gaps
- Current, verbatim sidebar rules for r/CompetitionMathUSA, r/MathOlympiad, r/learnmath, r/mathematics and r/AMCMath: every mirror failed, and I did not confirm that r/AMCMath exists. The owner should read them in the Reddit app before posting.
- AoPS forum self-promotion norms: no usable snippet found.
- MATHCOUNTS/AMC coach Facebook groups: no search results. Nothing is known about their rules.

## 2. Resource/link pages that list free AMC practice tools, and how sites get added

### Takeaway
The most realistic link targets are (a) commercial "best AMC resources" roundups, which already link to small free tools like amctrainer.com and mathprepare.com, (b) the AoPS Wiki resource hub, which is user-edited, and (c) university and school math-circle pages, which today link only to the AoPS wiki. GitHub "awesome" lists for math contests are small and stale, so they are low value.

### Cited Findings
- **Think Academy, "Best Resources for AMC 8 Preparation" (11 Nov 2026)** links out to the MAA, AoPS Alcumus, the AoPS Wiki, MathPrepare Pro (mathprepare.com, "an independent online platform"), Math Prep Pro, AMCTrainer (amctrainer.com, a "free interactive platform" with streaks and drawing tools), Omega Learn and LIVE. — [Think Academy](https://www.thethinkacademy.com/blog/best-resources-for-amc-8-preparation/)
- Think Academy also runs a "2026 AMC 10 Practice Hub" — [Think Academy](https://www.thethinkacademy.com/blog/?p=22334). Achievable has a "free vs paid AMC prep" page — [Achievable](https://achievable.me/exams/amc-8-10-12/resources/free-vs-paid-amc-prep/) and a best-courses page — [Achievable](https://achievable.me/exams/amc-8-10-12/best-courses/). Similarweb shows a competitor cluster around amctrivial.com — [Similarweb](https://www.similarweb.com/website/amctrivial.com/competitors)
- **AoPS Wiki "Resources for mathematics competitions"** (snippets only) lists third-party sites including Toomates.net, MathLLMlab, AMC Trainer and 8gwifi's free mock test. — [AoPS Wiki (not fetched)](https://artofproblemsolving.com/wiki/index.php/Mathematics_competitions_resources); [8gwifi](https://8gwifi.org/math/amc/)
- **Montana State Science Math Resource Center** AMC page: the only practice links are AoPS videos and the AoPS wiki AMC 8/10/12 problem lists. The contact is smrc@montana.edu. — [Montana State](https://www.montana.edu/smrc/stem-outreach/math-circle/american-mathematics-competitions.html)
- Other outreach and university AMC pages that came up and could be targets: UT Austin math circle — [UT](https://web.ma.utexas.edu/users/smmg/amc.html); University of Toronto — [UofT](https://www.mathematics.utoronto.ca/node/2335); an NYU page — [NYU](https://cims.nyu.edu/~tjl8195/mathcomp.html); an MIT handout resource list — [MIT](https://www.mit.edu/~hsmui/files/handouts/bhutan/resources.pdf); a school math club page on GitHub — [rmsmath.github.io/amc](https://rmsmath.github.io/amc); and a student contest-math hub — [Google Sites](https://sites.google.com/view/contest-math-hub/home).
- **Evan Chen:** his FAQ points to a "recommendations" page and his own handouts. His platitudes post recommends practice sources by level. I could not read his AMC FAQ text. — [FAQ](https://web.evanchen.cc/faq-personal.html); [contest FAQ](https://web.evanchen.cc/faq-contest.html); [platitudes](https://blog.evanchen.cc/2019/01/31/math-contest-platitudes-v3)
- **GitHub lists:** awesome-olympiads (0101011) is small, with about 6 resources shown — [ecosyste.ms](https://awesome.ecosyste.ms/projects/github.com%2F0101011%2Fawesome-olympiads). d-krylov/mathematics_competitions lists Russian sources — [ecosyste.ms](https://awesome.ecosyste.ms/projects/github.com%2Fd-krylov%2Fmathematics_competitions). There is also a math olympiad resource list at [jpsaha.github.io](https://jpsaha.github.io/mo/Resources). I found no well-starred "awesome-math-competitions" repo.

### Inferences
- How sites get added: roundups and university pages add tools when someone emails the author or page contact with a one-line pitch (free, no ads, no account, past AMC problems graded on screen, MAA credit). No submission forms were found. The owner, not an agent, should send these emails.
- Commercial tutoring blogs (Think Academy) are competitors, yet they still link to free tools. Lemma's "free, ad-free, no account" angle makes it an easy, low-risk inclusion for them.
- Opening a PR to add Lemma to a small GitHub list is allowed and harmless, but probably gives little ranking value. The repos are low-traffic.
- Any AoPS Wiki edit must be manual, disclosed and in line with AoPS norms. Self-added links on wikis are usually nofollow (unverified here) and can be reverted.

### Gaps
- Whether the AoPS Wiki resource page accepts self-added entries, and whether its outbound links are nofollow: not checked (no fetch allowed).
- Whether Evan Chen's recommendations page lists third-party web tools.
- No MAA-run list of third-party practice tools was found.

## 3. How similar free tools grew

### Takeaway
None of the comparable tools grew through Show HN or Product Hunt. MathDash grew through contest-community posts (Codeforces), live competitions and later YC. Student-built AMC tools (AMCraft) use Hack Club's project showcases. LIVE's free archive and AoPS's wiki grow through search (prior report). Product Hunt and Show HN have no track record in this niche.

### Cited Findings
- **HN Algolia search** "AMC math" with the show_hn tag returned no AMC practice tool. The closest math-education hit was "Show HN: Exploring Mathematics with Python" (268 points, 29 comments, Dec 2025). The same project's first post a day earlier got only 5 points, so reposts can work. — [HN Algolia API](https://hn.algolia.com/api/v1/search?query=AMC%20math&tags=show_hn); [HN item 46327191](https://news.ycombinator.com/item?id=46327191)
- **MathDash:** first live competition announced on Codeforces (February 2024); added a 1-on-1 "Matches" mode in August 2024 — [Codeforces mirror](https://mirror.codeforces.com/topic/133608/en1?locale=ru). One directory claims 150,000+ problems solved weekly (third-party, unverified) — [HuntScreens](https://huntscreens.com/products/mathdash). It is YC-backed — [YC](https://www.ycombinator.com/companies/mathdash)
- **AMCraft** (a student AMC 10/12 web app) on Hack Club Summer of Making: 5 devlogs, about 24h of tracked time, one completed "ship" (paid 197 shells), no followers. To ship, a project needs a repo link, a demo link, a banner and community votes. — [Summer of Making](https://summer.hackclub.com/projects/4912); [Hack Club archive](https://archive.hackclub.com/archive/DmXSb/mhtml/html)
- A Product Hunt search surfaced only an unrelated "Maths Dash" product — [Product Hunt](https://www.producthunt.com/products/maths-dash)
- amctrainer.com reached Think Academy's resource list (see section 2). I found no launch post for it. — [Think Academy](https://www.thethinkacademy.com/blog/best-resources-for-amc-8-preparation/)

### Inferences
- The contest-community launch post (the MathDash pattern) matches Lemma better than HN. The equivalents for Lemma are an r/CompetitionMathUSA post, a vEnhance Discord #resources post and an AoPS forum thread (written by the owner).
- A Show HN framed as an engineering story ("I'm in high school; I built a no-account, offline-capable AMC trainer on Cloudflare Workers") could draw developer interest and one strong link. The users it brings would mostly not be students. HN rules ask that Show HN posts be things people can try, which Lemma satisfies (HN rules from general knowledge, not fetched).

### Gaps
- No launch history found for amctrainer.com, mathprepare.com or LIVE's archive.
- No data on traffic from Product Hunt for edtech in this niche.

## 4. Student-specific channels

### Takeaway
The strongest student-only channels are Hack Club, whose YSWS programs give projects showcase pages and community votes, and the Congressional App Challenge, run by district House offices. The 2026 CAC deadline (26 Oct 2026) has passed, so the next one is fall 2027. Math club sponsors and university outreach contacts are the realistic way to reach teachers.

### Cited Findings
- **Congressional App Challenge:** the national baseline deadline was 26 Oct 2026, with judging in November and winners in December. Some districts differ (for example 23 or 30 Oct). Entrants must be middle or high school students who live in or attend school in the district. One app per student per year. AI tool use is allowed if fully disclosed. Entries cannot be changed after submission. — [CAC rules](https://www.congressionalappchallenge.us/students/rules/); [Kamlager-Dove](https://kamlager-dove.house.gov/2026-congressional-app-challenge); [Bennie Thompson](https://benniethompson.house.gov/about/events/2026-congressional-app-challenge)
- Hack Club has a Congressional App Challenge page (it redirects to a form; contents not read). — [Hack Club](https://hackclub.com/congressional-app-challenge)
- **Hack Club YSWS ("You Ship, We Ship")** is a family of teen-run programs that reward shipped projects. The program list is at ysws.hackclub.com. Omega (2026, mobile apps) ran 27 Jul to 15 Sep 2026. — [YSWS readme](https://readme.hackclub.com/ysws); [YSWS list](https://ysws.hackclub.com/); [Summer of Making](https://github.blog/news-insights/introducing-hack-clubs-summer-of-making/)
- **MAA teacher page** (AMC competition managers are school teachers) — [MAA teachers](https://maa.org/math-competitions/teachers)

### Inferences
- CAC 2027: an entry is free, and winners are typically announced by their House member's office. That office page is a possible .gov mention (not verified that offices link to apps).
- Hack Club: post Lemma as a project with a devlog. This gives a project page with a demo link and community visibility among teen developers.
- Local competitions (ARML, HMMT, school or regional contests) and school newsletters: no sources found on how they handle tool mentions. The realistic approach is the owner asking their own math club sponsor to share Lemma with the club and with the school's AMC competition manager. Treat that as a guess.

### Gaps
- No sources found on ARML, HMMT or local-competition sponsor and resource pages, school newsletters, or science-fair use of edtech projects.
- Whether CAC winner pages link to apps.

## 5. Social media that drives traffic for this niche

### Takeaway
This is covered in the existing report (`reports/2026-11-25_competitor-researcher_social-media.md`): short-form social is mostly unclaimed in AMC prep, and the big brands grow through other channels. My searches added nothing new. Expect social to build a habit audience slowly, not backlinks.

### Cited Findings
- See the prior report. Brilliant grows through paid creator sponsorships, AoPS through its wiki, LIVE through Po-Shen Loh's personal reach, and Math Gold Medalist through SEO-titled Shorts. All are cited there.

### Inferences
- Social links (Instagram bio, YouTube descriptions) are nofollow and pass little ranking value (general SEO knowledge). Their value is users and brand searches.

### Gaps
- No engagement or traffic data for AMC problem accounts (unchanged from the prior report).

## 6. Link-building practices to avoid (Google spam policies)

### Takeaway
Google defines link spam as "creating links to or from a site primarily for the purpose of manipulating search rankings." For Lemma, the risky moves are link swaps with other student tools, keyword-stuffed forum signatures, low-quality directories, an embeddable widget with a hidden or keyword-rich link back, and mass-generated pages.

### Cited Findings
- Google's listed examples of link spam: buying or selling links (including goods or services in exchange for links); excessive link exchanges and cross-link-only partner pages; automated link creation; requiring links in Terms of Service; text ads that pass ranking credit; paid guest posts and press releases with optimized anchors; low-quality directory or bookmark links; keyword-rich, hidden or low-quality links in widgets; widely distributed footer or template links; forum comments with optimized links in the body or signature; and low-value content made to manipulate links. Paid links are fine if marked rel="nofollow" or rel="sponsored". — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- **Scaled content abuse:** many pages generated mainly to manipulate rankings, however they are made (AI, scraping, stitching), is a violation. — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- Google's 2021 link spam update targeted link spam across languages. — [Google Search Central blog](https://developers.google.com/search/blog/2021/07/link-tagging-and-link-spam-update)
- Manual actions usually hit the specific pages involved, though large schemes can bring site-wide action (third-party summary). — [Rank Math](https://rankmath.com/seo-glossary/link-scheme/)

### Inferences
- **Scaled content abuse** matters for Lemma's thousands of problem pages. Each page should carry real value (an interactive grader, Lemma's own solution and topic links), not thin templated text. This also argues against copying AoPS solutions.
- A "problem of the day" embed for math club sites is fine if the link back is plain and branded ("Problem from Lemma"), visible and not keyword-stuffed. Alternatively, mark it nofollow.
- Disclosed Reddit, Discord and forum posts are allowed by Google's rules as long as signatures and anchors are not keyword-optimized. Community rules are the stricter limit.

### Gaps
- None material.
