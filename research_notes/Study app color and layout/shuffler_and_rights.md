# Random problem shuffler: UX patterns and rights to show real contest problems

Research date: 2026-11-19. Public pages only. Not legal advice; this reports what sources say. Several primary pages (maa.org/math-competitions/amc-policies, AoPS Wiki pages including AoPS_Wiki:Copyrights) returned HTTP 403 to the fetch tool, so some MAA/AoPS wording comes from search snippets rather than full-page reads. This is flagged where it matters.

Caution for the report writer: searches for "IMO copyright" return the International Maritime Organization (imo.org), whose 500-word excerpt rule has nothing to do with the math olympiad. Do not cite imo.org.

## Q1. How do existing tools pick the next problem and lay out the shuffler screen? What do users praise or complain about?

### Takeaway
There are three selection models. The first is a plain random draw from a contest pool (amctrainer.com, 8gwifi). The second is browse by tagged concept or difficulty with no randomness (LIVE by Po-Shen Loh). The third is adaptive weighted-random selection (AoPS Alcumus: per-topic rating, a split between new and review problems, lower odds for already-seen problems, and difficulty matched to rating). The common screen pieces are a contest filter, a single answer box that knows the format (A-E or 000-999), a streak counter, hints, then a solution reveal. The main complaints about Alcumus are too much review repetition and uneven difficulty.

### Cited Findings
**amctrainer.com**
- Its stated method is "Generates problems from past AMC 8/10/12/AIME exams and caters to your specific level." The only filter it documents is an Options tab to choose AMC 8, AMC 10, AMC 12, AIME or "All". It documents no year, topic or difficulty filter. — [amctrainer.com](https://amctrainer.com/)
- Answer entry is one letter A-E (any case) for AMC and a 3-digit number with leading zeros for AIME. — [amctrainer.com](https://amctrainer.com/)
- A fire icon shows the streak: +1 for a correct answer, reset to 0 for a wrong one. A pencil icon opens an on-screen drawing/scratch tool with colours, clear and eraser. Settings have Options / Colors / Customization tabs. — [amctrainer.com](https://amctrainer.com/)
- The page notes that the MAA sometimes reuses a problem on both AMC 10 and AMC 12, so duplicates can appear under different numbers. It links to an AoPS community thread for feedback. — [amctrainer.com](https://amctrainer.com/)
- The AoPS Wiki resources list describes "AMC Trainer" as an AMC 8/10/12 prep platform where students practise real problems and track progress. This comes from a search snippet; the page itself could not be fetched. — [AoPS Wiki: Resources for mathematics competitions](https://artofproblemsolving.com/wiki/index.php/Resources_for_mathematics_competitions)

**8gwifi.org AMC mock test** (shuffled whole-test variant)
- It "pulls a fresh random set of 25 problems from a deep pool of real past AMC 10 and AMC 12 questions". Problems are not grouped by year, so the difficulty mix varies from session to session. — [8gwifi AMC mock](https://8gwifi.org/math/amc/)
- Features: a 75-minute timer that turns amber at 5:00 and red in the last minute, flag buttons, a question navigator, a score out of 150 with correct/wrong/blank counts, KaTeX solutions, scores kept in localStorage, and a 5-minute cooldown before retaking the same exam. — [8gwifi AMC mock](https://8gwifi.org/math/amc/)

**LIVE by Po-Shen Loh** (browse by concept, not random)
- "every real AMC 8, AMC 10, AMC 12, and AIME problem in our archive" is tagged by the concepts its solution uses. Concepts are grouped into arithmetic, algebra, geometry, combinatorics and so on, with a problem count per concept. Curated solutions, many with video. Available in English, Spanish and Chinese. — [LIVE concepts index](https://live.poshenloh.com/past-contests/concepts)
- Per-problem layout on a contest page: statement, choices a-e, answer letter, "Concepts" tags linking to topic pages, a difficulty rating linking to a difficulty page, a "Small hint", a "Big hint", then the full solution. The page also links a printable PDF and an answer key, and has a timed "Start" exam mode. No random or shuffle feature was visible. — [LIVE 1993 AMC 12](https://live.poshenloh.com/past-contests/amc12/1993)

**AoPS Alcumus** (adaptive weighted random)
- Alcumus first decides whether to serve a problem from the current topic or a review problem from a topic already passed. — [AoPS blog: Alcumus under the hood](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Each topic has a 0-100 rating, defined as the predicted probability of answering an average problem in that topic correctly. Correct answers raise it and wrong answers lower it. Hidden student and problem scores are compared on a logistic curve, with Bayesian updating. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Within a topic each problem gets a selection probability. Problems already seen are less likely to be picked. A low rating favours easier problems and a high rating favours harder ones. The user's difficulty setting shifts these odds. Selection is limited by what the pool holds: a topic with only hard problems gives hard problems even on Easy. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- The article gives no exact formulas, no review/new split and no mastery cutoff. — [AoPS blog](https://blog.artofproblemsolving.com/articles/alcumus-a-peek-under-the-hood-of-our-adaptive-learning-tool)
- Alcumus lets a student try again after a mistake. This comes from a search summary of AoPS pages and was not confirmed in the fetched article. — [AoPS Wiki: Alcumus](https://artofproblemsolving.com/wiki/index.php/Alcumus)
- User complaints: "too much repetition after a topic's mastered"; difficulty within a topic "vary widely"; a "High Review Rate" option was reportedly removed. Parents suggest "Report Error" and forcing a new assessment as workarounds. These are parent forum posts, not AoPS policy. — [Well-Trained Mind: Alcumus issues](https://forums.welltrainedmind.com/topic/689937-alcumus-aops-issues/); [Well-Trained Mind: High review rate removed](https://forums.welltrainedmind.com/topic/549418-aops-alcumus-high-review-rate-option-removed/)
- A lower difficulty setting makes topic progress and rating move more slowly. This is reported via forum/search summary. — [Well-Trained Mind thread](https://forums.welltrainedmind.com/topic/563869-aops-pre-a-alcumus-expecting-too-much)

### Inferences
- A free shuffler can work in layers. Start with a uniform random draw over a filtered pool (contest, year range, problem-number range as a difficulty proxy), with no repeats until the pool is exhausted, using a shuffled queue rather than independent draws. Then add optional weighting: higher odds for problems the user got wrong or skipped, and lower odds for problems they solved. That is a simple version of Alcumus's "seen problems less likely" plus rating-matched difficulty.
- Problem number within an AMC/AIME paper is a free, objective difficulty proxy. LIVE and Alcumus both show difficulty explicitly, and 8gwifi notes that mixing years makes difficulty uneven, which supports offering a number-range filter.
- Screen pieces worth borrowing: a filter strip; the statement; a format-aware answer box (A-E / 000-999 with leading zeros, as amctrainer does); Submit; Skip/Next; an optional hint ladder (LIVE's small/big hint) before Reveal; a streak counter (amctrainer's fire icon); a scratchpad (amctrainer's pencil); and a "source: 20XX AMC 10A #N" line with a link out.
- To avoid Alcumus's top complaint, review frequency should be visible and adjustable by the user rather than hidden.
- AMC 10/12 shared problems should be de-duplicated, as amctrainer warns, or the "no repeats" promise breaks.

### Gaps
- I could not research Brilliant's or Anki's selection and UX within the tool budget, so no sourced claims are given for them. Anki/FSRS spaced repetition is well documented elsewhere but was not checked here.
- I found no first-hand user reviews of amctrainer.com. The AoPS feedback thread it links was not read.
- amctrainer's exact selection algorithm (uniform vs weighted, repeat handling) is not stated publicly.
- Exact Alcumus parameters (review rate, retry rules, mastery threshold) are not published.

## Q2. Who owns AMC/AIME/USAMO/USAJMO/IMO problems, and on what terms do others display them?

### Takeaway
The MAA holds copyright in AMC 8/10/12, AIME and USA(J)MO problems. No public Creative Commons or open licence on any of these contests was found. Older AMC booklets carried a notice allowing free non-commercial educational copying, including web posting, of individual problems with the copyright notice attached. Whether that grant still applies to current booklets could not be confirmed. Third parties rely on three different bases: explicit MAA permission (LIVE says so), fair use (a university page), or no stated basis (amctrainer, 8gwifi). For the IMO, imo-official.org shows only "© International Mathematical Olympiad" and no reuse terms or licence.

### Cited Findings
**MAA / AMC 8, 10, 12, AIME**
- A 2014 AMC 8 booklet notice, as quoted in search results from a third-party-hosted copy, grants permission to copy individual problems "in paper or electronic form including posting on web pages for educational use" without fee, provided copies are not made or distributed for profit or commercial advantage and bear the copyright notice. — [Search result: hosted copy of AMC 8 booklet](https://mathwo.github.io/assets/files/AMC-8-Problems-2014-2019.pdf) (secondary copy; MAA original not read; file not downloaded)
- AMC booklets also say that publishing, reproducing or communicating the problems or solutions while students are still eligible "seriously jeopardizes the integrity of the results", and that dissemination via internet during that period breaks competition rules. The 2025 AMC 12A booklet carries a © 2025 MAA notice and refers to the MAA Policies on Competition Integrity. — [Search result: 2017 AMC 10 solutions pamphlet copy](https://www.isinj.com/mt-amc10/2017-AMC-10-A-Solutions.pdf); [UCLA Math Circle handout of 2025 AMC 12A](https://circles.math.ucla.edu/circles/lib/data/Handout-4908-5186.pdf)
- MAA Policies and Procedures require committee members to assign copyright in their committee work to the MAA, so that the MAA can address inappropriate use of the intellectual property. This is how the MAA comes to own the problems its committees write. — [MAA Policies and Procedures](https://maa.org/policies-and-procedures/) (via search summary)
- The MAA's AMC policies page exists, but it returned 403 and its reuse wording could not be read. — [MAA AMC policies](https://maa.org/math-competitions/amc-policies)
- The MAA FAQ says past papers and solutions can be ordered from the AMC office. This comes from a search summary. — [maa.org](https://maa.org/node/200)

**How others display them**
- LIVE by Po-Shen Loh: "All problems are used with official legal permission of the Mathematical Association of America (MAA)." — [LIVE concepts](https://live.poshenloh.com/past-contests/concepts); [LIVE 1993 AMC 12](https://live.poshenloh.com/past-contests/amc12/1993)
- University of Southern Mississippi: its example problems are "copyrighted by the MAA and are reproduced here under the principle of fair use." This is a legal claim, not a grant. — [USM AMC practice problems](https://www.usm.edu/mathematics-natural-sciences/amc-practice-problems.php)
- amctrainer.com: no copyright, permission or attribution statement was found on the home page. — [amctrainer.com](https://amctrainer.com/)
- 8gwifi: "Problems and solutions come from open archives". It names no licence, claims no MAA affiliation, and points to AoPS as "the canonical archive". — [8gwifi AMC mock](https://8gwifi.org/math/amc/)
- AoPS Wiki: it hosts AMC 8/10/12, AIME, USAMO and USAJMO problems and solutions. AoPS describes itself as a sponsor of the AMC. Page footers show "© Art of Problem Solving". — [AoPS Wiki: AMC 10](https://artofproblemsolving.com/wiki/index.php/AMC_10) (via search summary; pages returned 403)
- AoPS Wiki contest-problem pages are widely understood to carry a line stating the problems are copyrighted by the MAA's American Mathematics Competitions, with an AMC logo link. I could not verify this because the pages returned 403, so treat it as unverified.
- A GitHub scraper project states only that MAA problems are "publicly released" on AoPS. That describes where they appear, not a licence. — [aneeshpanoli/amc-problems (mirror)](https://github.qingwei-s.workers.dev/aneeshpanoli/amc-problems)

**USAMO / USAJMO**
- Evan Chen: "My understanding is that the internal problems and solutions, from the actual USA(J)MO committee, are copyrighted by MAA." He adds: "To my knowledge they are not published anywhere." He calls his own files "my own personal notes" and states no licence. — [Evan Chen: Olympiad problems](https://web.evanchen.cc/problems.html)
- Official problems and solutions have been published in MAA journals, for example the 2024 USAMO article by Chen and Treviño in the College Mathematics Journal. Chen's page also notes that a magazine has resumed publishing a version. — [Lake Forest copy of USAMO 2024 article](https://campus.lakeforest.edu/trevino/USAMO2024.pdf); [Evan Chen](https://web.evanchen.cc/problems.html)

**IMO**
- imo-official.org problems page: the footer reads "© International Mathematical Olympiad". The page gives no terms of use or licence. It offers problem PDFs for 1959-2026 in many languages, and the shortlist is "Available after IMO 2027". — [imo-official.org problems](https://www.imo-official.org/problems.aspx)
- Kalva (a mirror at Charles University) notes that imo-official problem texts from 2006 on are as given to contestants, while earlier years are mostly retyped. — [Kalva mirror (cuni.cz)](https://mks.mff.cuni.cz/kalva/short.html) (via search summary)

### Inferences
- No source found grants an open licence. At best, the old booklet notice covers non-commercial educational web posting of individual problems with the MAA notice. A free, ad-free, non-profit site might fit that wording, but the current booklets' terms were not confirmed, and the competition-integrity rule forbids posting during the eligibility window.
- LIVE's statement shows that the MAA grants explicit permission to third parties. Asking is therefore a realistic path, not a theoretical one.
- IMO problems have a copyright notice but no published reuse terms. Wide reproduction (AoPS, Kalva, Evan Chen's notes) shows how people behave in practice, not that permission exists.

### Gaps
- The current MAA reuse/permissions wording on maa.org (403) and the AoPS Wiki copyright page (403) could not be read.
- Whether AoPS hosts problems under a written MAA agreement was not confirmed by any primary source.
- No IMO Foundation or IMO Board statement on reuse of problems was found.
- No legal commentary specifically on copyright in exam questions was gathered within the budget.

## Q3. Practical paths for a free site

### Takeaway
In rough order of rights risk, the options are: (a) link out (metadata only: contest, year, number, tags, your own difficulty data, linking to AoPS Wiki / imo-official for the statement); (b) a local or private mode where users supply their own copies; (c) show text under the booklet's non-commercial educational notice with full MAA copyright attribution, never during an eligibility window; (d) ask the MAA AMC office for written permission, as LIVE evidently did; (e) for the IMO, link to imo-official.org PDFs with attribution, or ask the IMO.

### Cited Findings
- Explicit MAA permission is attainable: LIVE states it has "official legal permission" from the MAA. — [LIVE](https://live.poshenloh.com/past-contests/concepts)
- The booklet notice's conditions are non-commercial, educational, individual problems, with the copyright notice. — [Hosted AMC 8 booklet copy, via search](https://mathwo.github.io/assets/files/AMC-8-Problems-2014-2019.pdf)
- No posting while students are eligible. — [UCLA copy of 2025 AMC 12A](https://circles.math.ucla.edu/circles/lib/data/Handout-4908-5186.pdf)
- Link-out precedent: 8gwifi points users to AoPS as the canonical archive. — [8gwifi](https://8gwifi.org/math/amc/)
- imo-official.org publishes the official IMO PDFs itself, so linking to them sends users to the rights-holder's copy. — [imo-official.org](https://www.imo-official.org/problems.aspx)

### Inferences
- A shuffler can work entirely on metadata: pick (contest, year, number), show "2019 AMC 10B #17", and deep-link to the AoPS Wiki problem page. Answer checking needs only the answer key. Whether answer keys alone are protectable was not researched.
- A "bring your own copy" or personal mode keeps problem text off the public server. The site then distributes only code and metadata.
- If the site displays text, every problem should carry the MAA copyright line, the site should stay non-commercial, and new contests should be held back until their eligibility window closes. Written MAA permission is still the clean route.

### Gaps
- No sourced view on whether answer keys, problem numbering or topic tags are themselves protected.
- No MAA contact or permission form URL was confirmed (the policy page returned 403).
