# Whitespace vs information density for study/practice web pages

Scope: evidence-backed rules for a math practice site (problem page with statement, answer choices and side panel; exam lists; filter panels; results pages; landing page) on phone, tablet and desktop. Evidence quality is flagged throughout. "Opinion" marks design-system guidance or expert advice that is not backed by a cited study. Research budget was about 20 tool calls, so several product-specific questions remain gaps (see each Gaps section).

## Research findings: whitespace, comprehension, complexity, clutter and density preferences

### Takeaway
The best-supported claims are narrow. Margins around body text help comprehension and satisfaction (SURL 2004). Line spacing affects preference more than measured performance. High visual complexity sharply lowers first-impression appeal, but low complexity is liked about as much as medium (Reinecke 2013; Tuch 2012). Excessive dispersion (big whitespace, oversized type, long scroll) on desktop raises interaction cost and memory load and creates "false floors" (NN/g 2023). Whitespace helps when it groups and frames. It hurts when it pushes related decision information into separate viewports.

### Cited Findings

**Whitespace and reading (Wichita State SURL)**
- Chaparro, Baker, Shaikh, Hull and Brady (2004) compared four white-space layouts by varying margins and leading. Margins affected both reading speed and comprehension relative to a No Margin condition, and participants were generally more satisfied with margined text. Leading did not affect reading performance but did influence preference. — [ERAU portfolio record, Usability News 6(2), 2004](https://portfolio.erau.edu/en/publications/reading-online-text-a-comparison-of-four-white-space-layouts/)
- Conflict or nuance: a secondary blog summary says reading speed was slower with margins, while comprehension and satisfaction were higher. The abstract does not state the direction of the speed effect. Treat it as "margins: better comprehension and satisfaction, speed effect unclear (possibly slower)". — [I'd Rather Be Writing summary](https://idratherbewriting.com/2007/07/09/white-space-in-web-design/) vs [ERAU abstract](https://portfolio.erau.edu/en/publications/reading-online-text-a-comparison-of-four-white-space-layouts/)
- The widely repeated claim that whitespace between paragraphs and in margins "increases comprehension by almost 20%", attributed to "Lin (2004)", appears in secondary listicles. I could not verify that the Lin paper says this or that it is about web layout, so do not cite the 20% figure as fact. — [meiert.com listicle](https://meiert.com/en/blog/web-design-15-important-research-findings-you-should-know) (secondary, unverified)
- Bernard, Chaparro and Thomasson (2000), "Finding Information on the Web: Does the Amount of Whitespace Really Matter?", set print-design claims (whitespace directs attention to important regions, per Mullet and Sano 1995) against Spool et al. (1998). Spool et al. reported that sites with more whitespace did worse for users' success at finding information. The public abstract gives no numbers for the authors' own study. — [ERAU portfolio record, Usability News 2, 2000](https://portfolio.erau.edu/en/publications/finding-information-on-the-web-does-the-amount-of-whitespace-real/)

**Line length (screen-reading studies)**
- Dyson and Kipping (1998): long lines (100 cpl) were read faster than very short lines (25 cpl), with comprehension constant. Moderate (about 55 cpl) lines were judged easiest to read. — [Visible Language / search summary](https://journals.uc.edu/index.php/vl/article/view/5671)
- Shaikh and Chaparro (SURL) found 95 cpl gave faster reading of online news. A common secondary summary says people read faster with long lines but prefer short or medium lines (about 45–72 cpl). — [ERAU record: Effects of Line Length on Online News](https://portfolio.erau.edu/en/publications/the-effects-of-line-length-on-reading-performance-of-online-news-/); [O'Reilly, 100 Things Every Designer Needs to Know, ch. 18](https://oreilly.com/library/view/100-things-every/9780132658638/ch18.html)
- Baymard: optimal body-text line length is 50–75 characters. Ruder recommended 50–60 including spaces, and up to 75 is acceptable. — [Baymard Institute](https://baymard.com/blog/line-length-readability)
- Butterick: 45–90 characters per line on average, line spacing 120–145% of point size, and 15–25 px body text on the web (opinion and typographic convention). — [Practical Typography: line length](https://practicaltypography.com/line-length.html); [line spacing](https://practicaltypography.com/line-spacing.html); [summary of key rules](https://practicaltypography.com/summary-of-key-rules.html)
- Bringhurst's 45–75 characters for single-column text is the classic typographic guideline (opinion, convention). — cited via [Baymard/secondary](https://baymard.com/blog/line-length-readability)
- Caveat: studies disagree, with recommendations ranging from about 40 to over 100 cpl. 50–75 is a rule of thumb, not a sharp optimum. — [Hacker News discussion of Baymard](https://news.ycombinator.com/item?id=5193835) (forum, low weight)

**Visual complexity and aesthetics**
- Reinecke et al. (CHI 2013) collected ratings from 548 volunteers on 450 websites. Models of perceived colorfulness and visual complexity, with demographics, explained about half the variance in appeal ratings after 500 ms exposure. Complexity mattered much more than colorfulness. — [Reinecke et al. 2013 PDF](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)
- From the paper's full text: the perceived-complexity model (R² = .65) is driven mostly by text area (β = .41), non-text area (β = .52), number of text groups (β = .34) and number of image areas (β = .19). The number of leaves in a space-based decomposition correlated r = .50 with perceived complexity, versus r = .28 for colour-entropy quadtree leaves. In practice, complexity rises with the number of separate text groups and image regions, not simply with "less whitespace". — [Reinecke et al. 2013, Table 3](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)
- Shape of the curve: appeal drops strongly for high-complexity sites and only slightly for low-complexity sites. Low-complexity sites are liked about as much as medium-complexity ones, which only weakly supports Berlyne's inverted-U. Participants over 45 preferred low complexity more than other age groups. — [Reinecke et al. 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)
- Reinecke and Gajos (CHI 2014) found that the complexity and colorfulness levels at which appeal peaks vary strongly across demographic groups and countries. — [Reinecke & Gajos 2014 PDF](https://iis.seas.harvard.edu/papers/reinecke14visual.pdf)
- Tuch et al. (2012, IJHCS 70(11)): 119 real-site screenshots varying in visual complexity and prototypicality. Both affected aesthetic judgments within 17 ms of exposure, and complexity had the stronger effect. Low-complexity, high-prototypicality sites were rated most appealing. — [Google Research record](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/); [Google Research blog](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)
- Tuch et al. (2009, IJHCS 67(9)): 36 screenshots, 48 participants. Higher visual complexity was associated with higher arousal, more negative valence, lower heart rate and more facial muscle tension. — [bibliographic record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_34840411)

**Clutter and cognitive load**
- Rosenholtz, Li and Nakano (2007, Journal of Vision 7(2):17) proposed three image-based clutter measures: Feature Congestion (local variability in colour, orientation and luminance contrast), Subband Entropy, and Edge Density. They proposed clutter as a proxy for "set size" in visual search. MATLAB code is public. — [MIT DSpace](https://dspace.mit.edu/handle/1721.1/37593)
- A later evaluation found Feature Congestion no better than simple edge density at predicting clutter's effect on search. — [PMC article](https://pmc.ncbi.nlm.nih.gov/articles/PMC4528410)

**Too much whitespace (dispersion)**
- NN/g (2023), 13 qualitative usability tests comparing condensed and dispersed versions of a homepage and a product page. Mobile-first pages on desktop with long scroll, wide whitespace and oversized images and type increased interaction cost (more scrolling and accordion clicks) and cognitive load. Users had to remember details across viewports, found information less easily, formed weaker mental models, and saw "illusions of completeness" (false floors). Some users felt information was being hidden. Dispersion helped for complex or unfamiliar content and high-value imagery, where users focus on one item at a time. Recommendation: keep decision-supporting information in the same viewport (for example a 2×2 comparison grid rather than one item per screen) and limit accordions on desktop. — [NN/g, The Negative Impact of Mobile-First Web Design on Desktop](https://www.nngroup.com/articles/content-dispersion/)
- NN/g eyetracking (2018, 120 participants, over 130,000 fixations on 1920×1080): 57% of viewing time was above the fold (down from 80% in 2010), 74% in the first two screenfuls, and 81% in the first three. — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- NN/g (Nielsen 2011): an earlier study of 50 homepages at 800×600 found only about 40% of screen space held content or navigation users cared about. Nielsen argues "screen space shouldn't be hoarded, it should be spent", while warning that crammed UIs overwhelm. — [NN/g, Utilize Available Screen Space](https://www.nngroup.com/articles/utilize-available-screen-space/)

**Expert vs novice density preferences**
- NN/g (2016): Chinese and Western users had the same difficulties with complex sites, but Chinese users complained less and preferred fairly high information density. Density preference is partly cultural. — [NN/g, Are Chinese Websites Too Complex?](https://www.nngroup.com/articles/china-website-complexity/)
- NN/g, "Simple Design Is Relative": simplicity depends on the screen's capacity as an information channel, so what is simple on one device is intricate on another. — [NN/g topic page](https://www.nngroup.com/topic/information-density/)
- Design-system guidance (opinion): high density for information-heavy tasks and expert users, lower density for onboarding new users or tasks needing focus. — [BASIS design system: density](https://design.basis.com/foundations/density)

**Density modes in design systems (all opinion or guidance, not studies)**
- Material: density scale with 0 as default and negative steps that reduce component height. Padding and alignment stay consistent while dimensions shrink. Default is low density, and high density is for cases where it improves UX, such as data tables and long forms. When components get denser, layout and grid should get denser too. Touch targets stay at least 48 dp. — [Material: Applying density](https://material.io/design/layout/applying-density.html); [Material blog, density on the web](https://m2.material.io/blog/material-density-web); [MUI density docs](https://mui.com/customization/density/)
- Cloudscape (AWS): comfortable is the default and "optimizes content consumption and readability". Compact is optional and suited to data-heavy views such as tables. Compact is not a replacement, users must always be able to switch, and the mode applies app-wide rather than per page. — [Cloudscape content density](https://cloudscape.design/foundation/visual-foundation/content-density/); [density settings pattern](https://cloudscape.design/patterns/general/density-settings/)
- SAP Fiori: "cozy" for touch and "compact" for mouse and keyboard. — [SAP Fiori cozy/compact](https://www.sap.com/design-system/fiori-design-web/v1-136/foundations/visual/cozy-compact)
- Fluent 2: 4 px base spacing ramp, with 2, 6 and 10 for icon padding. Windows docs describe Standard sizing as balancing density and comfort, with a separate Compact sizing. — [Fluent 2 layout](https://fluent2.microsoft.design/layout); [Microsoft Learn spacing](https://learn.microsoft.com/en-us/windows/apps/design/style/spacing)

### Inferences
- For a problem statement (dense math prose), keep generous margins and 1.4–1.6 line height. The evidence for margins is stronger than for leading, but leading drives preference, and math with inline fractions or superscripts needs vertical room.
- "Complexity" in Reinecke's model is driven by the number of separate text groups and image regions. Reducing the number of distinct boxes, badges and panels lowers perceived complexity more than adding padding does.
- Since low complexity is not penalised much, but high complexity and dispersion are, the safe target is low-to-moderate complexity at moderate density: few groups, but each viewport holds everything needed for the current decision.
- Users of a practice tool are repeat users who become experts. That argues for a comfortable default with an optional compact mode for lists and tables (exam lists, results tables), following Cloudscape's rule of always keeping comfortable available.

### Gaps
- Could not access the full SURL 2004 paper for effect sizes (core.ac.uk returned 403). The direction of the margin effect on reading speed is unresolved.
- Bernard, Chaparro and Thomasson (2000): own results not visible in the abstract.
- "Lin 2004, 20% comprehension" could not be verified. It may misattribute a study of older adults and hypertext.
- No peer-reviewed study found that directly compares expert vs novice density preference in learning or practice software.
- Atlassian's spacing and density documentation was not retrieved.
- Apple HIG layout and margins guidance was not fetched directly.

## Practical metrics: line length, spacing, grouping, widths, fold and target spacing

### Takeaway
Use about 50–75 characters per line for prose (max-width around 60–70ch), 1.4–1.6 line height, and a 4/8 px spacing scale where gaps within a group are clearly smaller than gaps between groups. Put the whole decision unit (statement, choices, submit) in the first screen. Fill wide screens with side rails instead of stretching text. Touch targets should be at least 24 CSS px with 24 px spacing (WCAG AA), ideally 44–48 px on touch devices.

### Cited Findings
- Line length 50–75 characters. — [Baymard](https://baymard.com/blog/line-length-readability). 45–90 characters. — [Butterick](https://practicaltypography.com/line-length.html). Faster reading at long lengths (95–100 cpl) but preference for medium. — [Dyson & Kipping 1998](https://journals.uc.edu/index.php/vl/article/view/5671); [Shaikh/Chaparro](https://portfolio.erau.edu/en/publications/the-effects-of-line-length-on-reading-performance-of-online-news-/)
- Line spacing 120–145% of font size, body text 15–25 px on screen (opinion and convention). — [Butterick](https://practicaltypography.com/line-spacing.html)
- Spacing scales: Fluent uses a 4 px base. — [Fluent 2](https://fluent2.microsoft.design/layout). Cloudscape builds comfortable and compact modes on a 4 px base unit. — [Cloudscape](https://cloudscape.design/foundation/visual-foundation/content-density/). Example token sets: compact 4/8/12/16/20/24 vs default 6/10/16/20/24/32. — [Tessera UI](https://jkguidaven.github.io/tessera-ui/design-language/spacing/) (minor source)
- Chunking makes content easier to comprehend and remember, and clarifies relationships and hierarchy. — [NN/g, Why Chunking Content Is Important](https://www.nngroup.com/videos/chunking/)
- Material: when components get denser, the layout grid should get denser too, keeping proportions consistent. — [Material density](https://material.io/design/layout/applying-density.html)
- Fold: 57% of viewing time in the first screenful and 74% in the first two (1920×1080). Put high-priority goals and primary calls to action at the top, and avoid false floors by showing cut-off content as a cue to scroll. — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- Keep decision-related content in one viewport. Use multi-item grids (for example 2×2) on desktop rather than one item per screen. — [NN/g, content dispersion](https://www.nngroup.com/articles/content-dispersion/)
- Target size: WCAG 2.2 SC 2.5.8 (AA) requires targets of at least 24×24 CSS px, or spacing such that a 24 px circle centred on each undersized target does not intersect another target. SC 2.5.5 (AAA) asks for 44×44. Apple recommends 44×44 pt and Material 48×48 dp. — [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); [Deque axe target-size rule](https://dequeuniversity.com/rules/axe/4.8/target-size)
- NN/g noted that a touch app's object separation was only 60% of its touchscreen spacing guideline, causing mis-tap risk. Cramming small targets is a usability failure. — [NN/g, Utilize Available Screen Space](https://www.nngroup.com/articles/utilize-available-screen-space/)

### Inferences
- Problem statement column: `max-width: 65ch` or so (roughly 600–720 px at 17–18 px font). On phones, a 16 px side gutter yields about 35–45 cpl, which is acceptable.
- Answer choices: five AMC choices (A–E) should be in the same viewport as the statement and the submit or check button. On desktop, a row or 2–3 column grid of choices when they are short, and stacked when they contain long expressions. Each choice target should be at least 44 px tall on touch.
- Proximity rule (Gestalt, inferred from chunking guidance): spacing inside a group (label to control, choice to choice) of about 8–12 px, and between groups (statement to choices, choices to actions) of about 24–32 px. Between-group gaps should be at least 2× within-group gaps so grouping reads without borders. This fewer-boxes approach also lowers Reinecke-style complexity.
- Fitts's law (general HCI knowledge, no source fetched here): primary actions (Submit, Next) should be large and close to where the pointer or thumb ends after choosing an answer, placed directly under the choices, not in a distant side rail. Destructive or rarely used actions (Reveal solution, Skip) should sit apart from Submit by at least one group gap.
- Wide desktop (1280/1440/1920): keep the reading column fixed at about 65ch and use the extra width for a sticky side rail (timer, progress, problem navigator, tools or tutor) at about 280–360 px. Cap the overall container at about 1200–1440 px and centre it, so 1920 screens get symmetric margins rather than stretched text. These container numbers are common practice, not study-derived. A 2-column layout of statement plus side panel matches the NN/g recommendation to keep decision content in one viewport.
- Exam lists, filter panels and results tables are scanning tasks, where density helps (Material and Cloudscape compact for tables). Use compact rows (about 40–48 px) with clear row separation. A filter panel can be a left rail on desktop and a bottom sheet or drawer on phone.

### Gaps
- No primary source found for specific max container widths (1200/1280/1440). These are convention.
- No primary data found on the ideal percentage of above-the-fold area that should be content vs empty. Nielsen's "40% useful" figure from 800×600 homepages is old and only indicative.
- Gestalt proximity ratios (2×) are design convention. I found no study fixing a numeric ratio.
- Did not fetch a primary Fitts's-law source in this pass.

## Patterns in well-regarded study/practice products

### Takeaway
I found little public, citable documentation of content widths or density choices for Khan Academy, Brilliant, Duolingo, LeetCode, Quizlet or Alcumus. The only sourced item is Khan Academy users complaining that exercises in pop-up windows waste screen space and force extra scrolling. Treat other product descriptions as unverified observation.

### Cited Findings
- Khan Academy community thread: users ask to stop showing exercises and quizzes in pop-up windows, because a stray click closes the window and the pop-up does not use the available screen space, forcing extra scrolling. — [Khan Academy support community](https://support.khanacademy.org/hc/da/community/posts/360072617632/comments/360012551171)
- Khan Academy redesigned the main site in May 2016 and later aligned the CS section to it. — [Khan Academy support community](https://support.khanacademy.org/hc/da/community/posts/218674747/comments/219229008)
- Split-page layout as a design-system pattern (a sidebar plus content pane, used for list or detail and for editor-style screens). — [GitHub Primer SplitPageLayout](https://primer.style/components/split-page-layout)

### Inferences
- Unverified observation, from general familiarity and not checked in this research: LeetCode uses a resizable two-pane split (problem description left, code editor right) filling the full viewport on desktop. Duolingo and Brilliant use a single narrow centred column with one problem per screen and large tap targets, plus a bottom action bar. Quizlet uses a centred card with generous whitespace. Verify against current screenshots before relying on any of this.
- The broad pattern: single-focus practice screens use a narrow centred column with large targets (low complexity), while work-heavy screens (coding, mock exams) use multi-pane full-width layouts. For an AMC trainer, the problem page fits the focused pattern on phones and a statement-plus-rail split on desktop.

### Gaps
- No public sources were found or fetched giving content widths, side-panel widths or density settings for these products. AoPS was excluded by instruction.
- No published A/B or usability results from these companies on density were found.

## Signs of too much whitespace vs too much clutter, and how to audit

### Takeaway
Too much whitespace shows up as extra scrolling, related items split across viewports, users scrolling back and forth to compare, and false floors. Clutter shows up as many separate groups and boxes, high edge density, and slow visual search. Both can be audited with screenshots (Rosenholtz clutter measures, Reinecke-style region counts) and with behavioural data (scroll depth, back-scrolling, time to find).

### Cited Findings
- Dispersion symptoms: more scrolling and clicking, cross-viewport memory load, difficulty finding information, false sense of completeness from colour blocks and empty space, distrust. — [NN/g content dispersion](https://www.nngroup.com/articles/content-dispersion/)
- False floors are a known failure. Use cut-off content as a scroll signifier and test page length with users. — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- Clutter can be computed from screenshots with Feature Congestion, Subband Entropy or Edge Density (public MATLAB code). Edge density can be as predictive as Feature Congestion for search difficulty. — [MIT DSpace, Rosenholtz et al.](https://dspace.mit.edu/handle/1721.1/37593); [PMC evaluation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4528410)
- Perceived complexity can be predicted from a screenshot via text area, non-text area, number of text groups and number of image areas (R² = .65). — [Reinecke et al. 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)
- Nielsen measured the share of screen space devoted to content users cared about (about 40% on 50 homepages at 800×600), a simple "useful area" audit. — [NN/g, Utilize Available Screen Space](https://www.nngroup.com/articles/utilize-available-screen-space/)
- Usability-test-based comparison of condensed vs dispersed variants of the same content is the NN/g method. — [NN/g content dispersion](https://www.nngroup.com/articles/content-dispersion/)

### Inferences (audit checklist for this site)
1. **First-screen test** at 375×812, 768×1024, 1440×900 and 1920×1080: is the full statement, all five choices and the primary action visible without scrolling? If not on desktop, the layout is too dispersed. On phone, a short scroll is acceptable for long problems.
2. **Useful-area ratio:** in a screenshot, measure the share of viewport pixels covered by content or controls vs empty background. Compare against Nielsen's 40% baseline. Very low values on desktop (wide empty side bands with a narrow column) suggest unused space that a side rail could fill.
3. **Group count:** count distinct boxed or bordered regions and badges in the viewport. Fewer, larger groups give lower perceived complexity. If the count keeps rising, merge panels.
4. **Edge-density or clutter score:** run Rosenholtz's code or a simple edge-density metric on screenshots before and after a change, and track whether it rises.
5. **Behavioural signals:** back-scrolling (scrolling up to reread the statement while choosing), scroll depth below the fold on results pages, and time to find a filter. Repeated back-scrolling means related items are too far apart.
6. **Line-length check:** count characters per line in the statement at each breakpoint and keep it in about 45–75 (phone 35–45 is acceptable).
7. **Target check:** run axe's `target-size` rule (WCAG 2.5.8) to catch cramped controls.

### Gaps
- No validated numeric threshold for "too empty" (for example a minimum content-area percentage) was found.
- No scanning-heatmap study specific to practice or quiz pages was found.
