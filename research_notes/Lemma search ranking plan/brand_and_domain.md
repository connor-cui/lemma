# Brand-name ranking and domain choice for Lemma (lemma.math-prep.workers.dev)

Research date: 2026-11-25. Nothing was bought, registered or signed up for. Domain checks used public RDAP lookups and plain HTTP requests only.

## Headline finding: another "Lemma" competition-math site already exists

This finding is outside the four key questions, but it changes the answers to them, so it comes first.

- **lemmamath.net** serves a page titled "Lemma | Competition Math, Open to Everyone". It is a free, no-signup competition math trainer covering AMC 8/10/12, AIME, MATHCOUNTS and MOEMS, with adaptive problems, worked solutions and AI hints. Its footer calls it "A student project", and its founder is named on the page as a student who says he qualified for the AIME six years running. RDAP shows lemmamath.net was registered 2026-09-23. Sources: [lemmamath.net](https://lemmamath.net), [RDAP lemmamath.net](https://rdap.org/domain/lemmamath.net)
- **lemmamath.com** was registered 2026-08-07 (expires 2027-08-07). Right now it redirects to a Namecheap "Registrant WHOIS contact information verification" page, which usually means the domain is suspended until its owner verifies contact details. The owner is unknown; it could be the same person as lemmamath.net. Source: [RDAP lemmamath.com](https://rdap.org/domain/lemmamath.com), checked with an HTTP fetch on 2026-11-25.
- **lemmamath.app** serves "Free ALEKS & TEAS Math Practice, Every Step Checked". That is another free math-practice site using the Lemma name, though in a different niche. Source: [lemmamath.app](https://lemmamath.app)
- **getlemma.com** is "Lemma - Business banking for healthcare companies", which is unrelated. Source: [getlemma.com](https://getlemma.com)

Inference: "Lemma Math" and "Lemma competition math" are not open modifiers. A direct competitor with almost the same positioning (free, student-built, AMC/AIME) already owns lemmamath.net, and it may also hold lemmamath.com. The owner should know this before spending effort on "lemma math" queries or buying a lemmamath.* domain. It is also a name-collision and confusion risk; see Q4.

## Q1. How does Google handle navigational/brand queries for ambiguous common words, and what builds a brand entity?

### Takeaway
For an ambiguous word like "lemma", Google shows whichever entity it treats as dominant for the bare query: right now that is the math concept (Wikipedia, dictionaries) plus the App Store app. A two-day-old site cannot win the bare query soon. What it can control is the set of entity signals that make the brand plus category queries ("lemma amc", "lemma contest math") resolve to it: consistent naming, WebSite/Organization markup with sameAs links, and an "entity home" page. A Knowledge Panel and a Wikidata item are long-term goals, not short-term levers.

### Cited Findings
- Kalicube (Jason Barnard) defines the "dominant entity" as the one Google prioritises when someone searches a named entity with an ambiguous name. Kalicube also says unique names are "very easy" to dominate because you are the only brand competing, which is the reverse of Lemma's case. — [Kalicube FAQ](https://kalicube.com/learning-spaces/faq-list/page/23); [Kalicube: unique brand name](https://kalicube.com/?p=19574)
- Kalicube's "Entity Home" idea: Google picks one page it treats as the authoritative source about an entity. Google often chooses this itself, so the brand should make sure the entity home is a page it controls (for example its own About page). — [Holistic SEO review of Kalicube Pro](https://www.holisticseo.digital/?p=6626)
- Kalicube says a Wikipedia article or Wikidata item "is certainly helpful" for triggering Knowledge Panels "but it is not essential". Its service page claims about 2 to 3 months to a basic Knowledge Panel (a KGMID) for managed clients. That is a vendor claim. — [Kalicube Brand SERP tipping point case study](https://kalicube.com/case-studies/brand-serp/how-kalicube-hit-the-brand-serp-tipping-point-and-why-it-matters); [Kalicube homepage](https://kalicube.com/kalicube-cro-homepage)
- Google's Organization structured data documentation:
  - Place the markup on the home page or on one page that describes the organization.
  - Recommended properties are `name`, `alternateName`, `url`, `logo` (at least 112x112 px and crawlable), `sameAs` (social or review profiles; several URLs allowed) and `description`.
  - Use the same `name` and `alternateName` as your site name.
  - Google says some properties "are used behind the scenes to disambiguate your organization from other organizations".
  - `url` "helps Google uniquely identify your organization".
  - `logo` influences the logo shown in results and in the knowledge panel.

  — [Google: Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization)
- Wikidata notability requires at least one of three things: (1) a sitelink to a Wikimedia page such as Wikipedia, (2) a "clearly identifiable conceptual or material entity" that "serious and publicly available references" can describe, or (3) a structural need from other items. A new site with no independent coverage very likely meets none of them. — [Wikidata:Notability](https://www.wikidata.org/wiki/Wikidata:Notability)

### Inferences
- Do not create a Wikidata item now. It would probably be deleted, and a deletion is a bad signal. Revisit once independent coverage exists (a school newspaper, a math-circle listing, a mention on the AoPS wiki's competition-resources page, a blog review).
- An AoPS wiki listing fits well. The AoPS "Resources for mathematics competitions" page already lists small AMC trainers such as "AMC Trainer" and "AMC 8/10/12 Practice by MathLLMlab" ([AoPS wiki](https://artofproblemsolving.com/wiki/index.php/Resources_for_mathematics_competitions)). A line there would be an independent, on-topic mention that connects "Lemma" to "AMC" in Google's eyes. The owner should add it personally and follow the wiki's rules.
- Concrete entity setup, in order:
  1. One canonical brand string used everywhere: the title, `og:site_name`, the h1 or logo text, WebSite.name and Organization.name.
  2. WebSite plus Organization JSON-LD on the home page, with matching name/alternateName and sameAs pointing to every profile the owner controls (Instagram, GitHub repo or org, YouTube, X or Bluesky if any).
  3. Each of those profiles links back to the site and uses the same name and description.
  4. An About page that works as the entity home: what Lemma is, who made it, what it covers (AMC 8/10/12, AIME).
- "lemma" by itself is a navigational query only for people who already know the site. Realistically, Lemma can rank for it only when Google personalises results or once the site has strong brand demand. Treat "lemma amc", "lemma contest math" and "lemma aime" as the real targets.

### Gaps
- I found no primary Google source explaining how it ranks a small brand against a dictionary sense of the same word. The "dominant entity" model comes from Kalicube, a vendor.
- I did not find the Kalicube page "How Does Google Decide Which Knowledge Panel to Show When Multiple People Share the Same Name?" in full; the search returned only its title.
- I did not check live Google results for "lemma amc" or "lemma math", so I don't know whether lemmamath.net already ranks for them. The owner should check this by hand.

## Q2. Google "site names": how to set the displayed name, the requirements, and *.workers.dev

### Takeaway
Site names are set with WebSite structured data on the home page (`name`, plus `alternateName` fallbacks). Site names work for both domains and subdomains, and workers.dev is on the Public Suffix List, so lemma.math-prep.workers.dev can get its own site name today. "Lemma" alone is a generic word, which Google says is "unlikely to be chosen", so give a more distinctive fallback in `alternateName`.

### Cited Findings
- Add `WebSite` structured data to the home page. Required: `name` and `url`, where `url` is the canonical home page. `alternateName` lists alternatives in order of preference. Google says the WebSite markup "is most important" when you want to state a preference, and it also looks at `og:site_name`, `<title>`, headings and other home page text. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- Requirements and tips from the same page:
  - The name should be unique, concise and well recognised; generic names are unlikely to be chosen.
  - Keep the name consistent across the home page and other sources.
  - The home page must be crawlable.
  - Put the same markup on any duplicate home pages.
  - Google suggests the lowercase domain as the last `alternateName`, and calls using the domain as the preferred name "a last resort workaround option".

  — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- Scope: site names are supported at the domain and subdomain level, not the subdirectory level. A subdomain without its own markup may fall back to the domain-level name. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- Timing: recrawling "can take anywhere from several days to several weeks", and internal pages may update later than the home page. The Rich Results Test does not support site names; use a schema validator and URL Inspection instead. If the home page redirects, the site name comes from the redirect target. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- `workers.dev` and `pages.dev` are on the Public Suffix List (private section, under Cloudflare's entries). So `math-prep.workers.dev` counts as its own registrable domain, and `lemma.math-prep.workers.dev` is a subdomain of it. — [Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat) (checked by direct download on 2026-11-25)

### Inferences
- Suggested markup: `name: "Lemma"`, `alternateName: ["Lemma Contest Math", "Lemma: AMC & AIME practice", "<domain>"]`. If Google rejects "Lemma" as too generic, "Lemma Contest Math" is the distinctive fallback. Avoid "Lemma Math", which collides with lemmamath.net and lemmamath.app.
- Because of the Public Suffix List entry, Google should treat the workers.dev host as a separate site from other workers.dev tenants. A site name should therefore be possible before any domain move. If a move is coming, though, put the markup on the final domain too; Google uses the redirect target's name.

### Gaps
- No Google document says anything specific about workers.dev or other shared-platform subdomains (blogspot, github.io, and so on) getting site names. The Public Suffix List reasoning above is my inference, not a stated rule.

## Q3. Custom domain vs *.workers.dev, costs, and how to migrate without losing indexing

### Takeaway
Get a custom domain soon, while the site has almost no indexing to lose. A Search Console Domain property needs DNS TXT verification, which is impossible on workers.dev because the owner doesn't control that DNS. Cloudflare itself recommends a custom domain or route for production and describes workers.dev as meant for hobby or non-critical projects. Cloudflare Registrar sells at cost, about $10–11 per year for .com. To migrate, add the custom domain to the same Worker, 301 every workers.dev URL to the same path on the new domain from inside the Worker, and use Change of Address from a URL-prefix property for the workers.dev host.

### Cited Findings
**Search Console**
- A Domain property covers all subdomains and protocols and supports "DNS record verification only". A URL-prefix property covers one exact prefix and supports many verification methods (HTML file, meta tag, and others). — [Search Console: Add a property](https://support.google.com/webmasters/answer/34592)

**Cloudflare Workers**
- Workers Custom Domains need an active Cloudflare zone that you own. You "cannot create a Custom Domain on a hostname with an existing CNAME DNS record or on a zone you do not own". — [Cloudflare Workers: Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- Cloudflare recommends running "production Workers on a Workers route or custom domain" and describes workers.dev as suited to personal or hobby projects. — [Cloudflare: workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- You can disable the workers.dev route in the dashboard or with `workers_dev = false` in the Wrangler config. Disabling it only in the dashboard is undone by the next Wrangler deploy unless the config also sets it. Preview and version URLs stay active either way. — [Cloudflare: workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)

**Cloudflare Registrar pricing**
- Cloudflare says registration, transfer and renewal are charged at or below registry and ICANN cost, with no markup. — [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/)
- I found no official per-TLD price list. Third-party figures for .com range from $10.11 to $10.46 per year, with renewal at the same price. One unverified listing shows .org at $8.50 to register and $11.20 to renew, which contradicts the at-cost claim. One aggregator shows .dev at about $12. — [whtop: Cloudflare .com](https://www.whtop.com/plans/cloudflare.com/135912); [frontdeskreview](https://frontdeskreview.com/software/domain-registrars/cloudflare-registrar/); [PriceWorld](https://priceworld.com/domains/cloudflare/)

**Site moves (Google)**
- Steps: map old URLs to new ones; use server-side 301s straight to the final URL, with no chains; give every new page a self-referencing canonical; submit a new sitemap; use Change of Address for a domain or subdomain change; keep redirects "generally at least 1 year". Expect "a few weeks or more" before new URLs show for medium-sized sites. — [Google: Site moves with URL changes](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
- Change of Address works "only on properties at the domain level (such as example.com, https://example.com, m.example.com)", not on path-level properties such as example.com/petstore/. You must own both properties with the same Google account, and the old home page must 301 to the new home page. Pre-move checks block the request on critical failures. Effects last 180 days. Change of Address does not move subdomains below the domain you name. — [Search Console: Change of Address](https://support.google.com/webmasters/answer/9370220)

**Domain availability (public RDAP, checked 2026-11-25; not verified at a registrar)**
- **Registered:**

  | Domain | What it is |
  |---|---|
  | lemmamath.com | Registered 2026-08-07; Namecheap verification hold |
  | lemmamath.net | Registered 2026-09-23; Lemma competition math, a competitor |
  | lemmamath.org | Registered; nothing served |
  | lemmamath.app | ALEKS/TEAS math practice |
  | lemma.study | Registered 2026-06-26 |
  | trylemma.com | Registered 2025-07-17 |
  | uselemma.com | Registered 2025-08-29 |
  | getlemma.com | Healthcare banking |
  | lemmaprep.com | Registered 2019; "Coming Soon" |
  | lemma.academy | Registered |

  — [rdap.org](https://rdap.org/), [Verisign RDAP](https://rdap.verisign.com/com/v1/domain/lemmamath.com)
- **No RDAP record (likely unregistered):** lemma-math.com, lemma-math.org, lemmaamc.com, lemmacontest.com, lemmacontestmath.com, lemmamath.dev, lemma-math.dev, lemmamath.xyz, lemmamath.study, lemmamath.academy. — [rdap.org](https://rdap.org/)
- **.io and .us results are unreliable.** rdap.org also returned 404 for google.io and google.us, so a 404 for lemmamath.io or lemmamath.us says nothing. — [rdap.org](https://rdap.org/) (control test)

### Inferences
**What workers.dev can and cannot do**
- The site can get a URL-prefix Search Console property today (for example via the HTML-tag method) and probably a site name. It can never get a Domain property.
- Change of Address lists m.example.com as eligible, so a URL-prefix property at the root of the workers.dev host (`https://lemma.math-prep.workers.dev/`) should count as "domain level". That is inferred, not confirmed.

**Migration recipe for this stack**
1. Register the domain with Cloudflare Registrar, which makes it a Cloudflare zone automatically, and attach it to the same Worker as a Custom Domain.
2. In the Worker, if the `Host` ends in `.workers.dev`, return a 301 to `https://<newdomain>` with the same path and query. This keeps the workers.dev route alive so it can redirect. Disabling it would turn old URLs into errors instead of redirects. Remember the Wrangler `workers_dev` setting: leave it true.
3. Update canonicals, the sitemap, `og:url`, WebSite.url and Organization.url to the new domain.
4. Verify the new domain as a Domain property via DNS TXT. In Cloudflare DNS, this takes one click.
5. Submit the new sitemap, then run Change of Address from the workers.dev URL-prefix property.
6. Keep the redirect code for at least a year, ideally permanently, since it costs nothing.

**Timing and cost**
- At two days old, the site has almost no ranking signals to carry over, so the cost of moving is lowest now and grows every week.
- At-cost .com is about $10.5 per year, and renewal stays at cost.

**Which TLD**
- .com is the most recognisable choice for parents, students and teachers.
- .org signals a free, non-commercial project.
- .dev and .app are HSTS-preloaded TLDs that are fine technically, but they read as software products.
- .study and .academy are niche, and renewal prices can be higher.

**Candidates worth checking at a registrar, in priority order** (none bought):
1. lemmacontest.com
2. lemmaamc.com
3. lemma-math.org or lemma-math.com: hyphenated, close to the competitor's domain, so higher confusion risk
4. lemmamath.dev and lemmamath.study: carry the same collision as above

lemmacontest.com fits the "contest math" positioning and avoids the lemmamath.* family. lemmaamc.com ties directly to "lemma amc" but names the MAA's AMC brand; see Q4.

### Gaps
- No official Cloudflare per-TLD price list was found, so the exact 2026 prices for .org, .app and .dev are unconfirmed. Check the Registrar search page before buying.
- RDAP 404s are strong signals, not guarantees: premium or reserved names can still be unavailable or priced higher. Results for .io and .us are unknown.
- Google does not explicitly confirm that a URL-prefix property for a shared-platform subdomain passes Change of Address pre-checks. Even if it fails, the 301s alone still move signals; Change of Address only speeds things up.

## Q4. Brand-modifier phrasing and name-collision or trademark risk (informational only)

### Takeaway
The modifier has to set Lemma apart from three things: the math term, the App Store quant app, and now a same-niche "Lemma" competition-math site at lemmamath.net. "Lemma Math" is the worst choice because the competitor effectively owns it. Something like "Lemma Contest Math" or "Lemma: AMC & AIME Practice" works better, used the same way in the title, site name, alternateName, social handles and the domain.

### Cited Findings
- Google says site names should be "unique" and "well recognized", that generic names are unlikely to be chosen, and that the name should be consistent across the home page and other sources. — [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- Kalicube argues a unique name is far easier to dominate on brand searches because no other brand competes for it. — [Kalicube: unique brand name](https://kalicube.com/?p=19574)
- lemmamath.net ("Lemma | Competition Math, Open to Everyone") targets AMC 8/10/12, AIME, MATHCOUNTS and MOEMS. It is free with no signup, and its footer calls it "A student project". — [lemmamath.net](https://lemmamath.net)
- The AoPS wiki lists comparable small AMC trainers, so a listing there is a common route to visibility in this niche. — [AoPS wiki: Resources for mathematics competitions](https://artofproblemsolving.com/wiki/index.php/Resources_for_mathematics_competitions)

### Inferences
**Modifier choice**
- Pick one modifier and lock it in everywhere: for example the title "Lemma Contest Math: free AMC & AIME practice", with WebSite.name "Lemma" and alternateName "Lemma Contest Math".
- The App Store app is quant-interview focused, so pairing the name with "AMC", "AIME" and "contest" separates Lemma from it well.
- That pairing does not separate Lemma from lemmamath.net, which uses the same words. Only consistent branding (a logo, a domain that isn't lemmamath.*) and better content and links can do that.

**Collision risk**
- Two free, student-built AMC/AIME sites called "Lemma" means users, Google and AI assistants may merge or confuse them. Google might even treat lemmamath.net as the dominant "Lemma (competition math)" entity, since it is older (registered September 2026).
- The owner has decided to keep the name. Still, this collision is a new fact the decision may not have accounted for, so it should be raised with the owner explicitly.

**Trademark (informational, not legal advice)**
- "Lemma" is a dictionary word, and neither student site appears to hold a registration.
- The more practical risk is using third-party marks in the domain or name. "AMC" and "AIME" are MAA competition names, so a domain like lemmaamc.com is riskier than lemmacontest.com. Using them descriptively in page text ("practice for the AMC 10") is the normal pattern.

### Gaps
- I did not search USPTO for "LEMMA" registrations, so trademark status for the App Store app, lemmamath.net, getlemma.com and others is unknown. A free check is possible at tmsearch.uspto.gov.
- I did not confirm the App Store app's details (name, developer, ranking) beyond what the assignment stated.
- I could not determine who owns lemmamath.com, or whether its Namecheap verification hold is tied to lemmamath.net.
