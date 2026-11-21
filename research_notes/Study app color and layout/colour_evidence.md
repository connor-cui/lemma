# Colour for focused study and reading-heavy interfaces (competition-math practice app)

Scope: students read math statements with diagrams for 5–30 min per problem and sit 75–180 min timed mock exams. Notes compiled 2026-11-19. The evidence strength is marked on each finding: [STRONG] = replicated or peer-reviewed with consistent results; [MODERATE] = one good study or authoritative guidance; [WEAK] = small sample, single lab, posters or secondary coverage; [FAILED-REPLICATION] = original effect did not survive replication.

## Light vs dark mode (polarity) for comprehension, accuracy, fatigue and long sessions; default and switching

### Takeaway
Dark text on a light background (positive polarity) gives a small but repeatable accuracy advantage for detail-heavy reading such as proofreading and acuity tasks. The advantage grows as text gets smaller, and it seems to come from display luminance (smaller pupils, a sharper retinal image). No study found a fatigue difference. Ship light mode as the default, offer a full dark mode, and follow the OS setting.

### Cited Findings
- [STRONG] Piepenbrock, Mayr, Mund & Buchner (2013, *Ergonomics*): young adults (18–33) and older adults (60–85) with no eye disease did better in light mode on a Landolt-C acuity task and on proofreading, in both age groups. Older adults gained less from light mode on the acuity task. Fatigue measures showed **no significant difference** between polarities. — [NN/g summary of the literature](https://www.nngroup.com/articles/dark-mode/)
- [STRONG] Piepenbrock, Mayr & Buchner (2013, *Human Factors*): the light-mode proofreading advantage **grows as font size shrinks**. Participants did *not* notice a readability difference, even though they performed better in light mode, so preference is a poor guide to performance. — [NN/g](https://www.nngroup.com/articles/dark-mode/)
- [MODERATE] Buchner & Baumgartner (2007, *Ergonomics* 50(7):1036–1063), "Text–background polarity affects performance irrespective of ambient illumination and colour contrast." Buchner, Mayr & Brandt (2009) attribute the advantage to high display luminance. In a later Piepenbrock et al. study, pupils were smaller and proofreading better with positive polarity, consistent with the luminance/pupil hypothesis. Abstract-level detail only; effect sizes not retrieved. — [Search record / Ergonomics refs](https://informahealthcare.com/doi/abs/10.1080/00140139.2014.948496); [PeerJ pupil-size paper discussing the mechanism](https://peerj.com/articles/8220)
- [MODERATE] Proposed mechanism: bright light constricts the pupil, which reduces spherical aberration and increases depth of field, so focusing is easier. Older users are more prone to glare. — [NN/g](https://www.nngroup.com/articles/dark-mode/). Caveat: the behavioural link between pupil size and acuity is described as mixed. — [PeerJ 2019](https://peerj.com/articles/8220)
- [MODERATE] Dobres, Chahine & Reimer (2017, *Applied Ergonomics*), glance-like lexical decision task: **no polarity effect under daylight-like ambient light; in near-dark ambient light, light mode was faster**, and small text was notably harder to read in dark mode. — [PubMed 28166901](https://pubmed.ncbi.nlm.nih.gov/28166901/); [NN/g](https://www.nngroup.com/articles/dark-mode/). Note: glanceable reading (≈ in-car displays) differs from sustained reading.
- [WEAK / CONTRADICTORY] A 2024 study with young adults reported that negative polarity (dark mode) *increased* reading speed with no change in errors. This runs against the earlier literature. I saw it only in search snippets, so its details are unverified. — [arXiv 2409.10841](https://arxiv.org/html/2409.10841v1)
- [WEAK] Aleman, Wang & Schaeffel (2018, *Sci. Reports*), n = 7, 1 h of reading: the choroid thinned after light-mode reading (a marker linked to myopia) and thickened after dark mode. The sample is very small and the long-term significance is unknown. — [NN/g](https://www.nngroup.com/articles/dark-mode/)
- [MODERATE, guidance] NN/g, from a literature review rather than its own study: do not default to dark mode for the general population. Let users switch. Long-form reading apps should offer dark mode, applied consistently. Use the OS dark-mode API. — [NN/g](https://www.nngroup.com/articles/dark-mode/)
- [WEAK–MODERATE] Usage: an NN/g survey of 115 mobile users (Aug 2023) found about 1/3 use dark mode, 1/3 light and 1/3 both. Users usually set it once at the OS level and expect apps to follow. Main stated reasons are eye strain (not supported by studies), OLED battery (Purdue: about 67% power saving at 100% brightness but only 14% at 30%), looks, and accessibility (e.g. cataracts). — [NN/g "Dark Mode: How Users Think About It"](https://nngroup.com/articles/dark-mode-users-issues)
- [WEAK] Higher figures such as "~82% of Android users" (attributed to Litmus) and 91.8–95% preference (Android Authority and Polar reader polls) come from self-selected or secondhand samples. I could not verify them. — [Android Authority](https://www.androidauthority.com/dark-mode-survey-results-1090716/); [Linearity blog](https://www.linearity.io/blog/dark-mode/)
- [MODERATE, guidance] Dark-mode pitfalls (NN/g): diagrams and graphics with opaque or dark foregrounds vanish, dividers and cards vanish, saturated colours fall near WCAG minimums, and thin fonts lose contrast. — [NN/g](https://nngroup.com/articles/dark-mode-users-issues)

### Inferences
- For this app, ship light mode as the default and honour `prefers-color-scheme` when the user has set it. Students on a dark OS will get dark mode automatically, which matches how NN/g says people actually switch.
- The light-mode advantage is largest for small text and fine detail, which describes subscripts, exponents and labels in geometry diagrams. That argues for light as the default for problem text during timed exams.
- Fatigue over 75–180 min: no study found a polarity effect on fatigue, so a "dark mode reduces eye strain" claim is unsupported. Treat dark mode as preference and comfort in dim rooms, not as a performance feature.
- Diagrams must be authored or adapted for dark mode (transparent backgrounds, line colours as theme tokens, or an inverted-luminance treatment). Otherwise dark mode breaks the core content.

### Gaps
- No study found tests polarity on *mathematical problem solving* or on reading of 1 h or longer with comprehension outcomes. Most evidence comes from proofreading, acuity and lexical decision.
- Effect sizes for the Piepenbrock and Buchner studies were not retrieved (only direction). NN/g gives no magnitudes.
- I found no reliable data on *when* users switch themes in a study context (time of day or ambient light).

## Background tint, text contrast, glare; ranges beyond WCAG (APCA Lc)

### Takeaway
APCA "Bronze" sets body text at Lc 75 minimum and **Lc 90 preferred**, other content text at Lc 60 minimum, and large text (>36 px) at Lc 45 minimum. Apple asks for 7:1 (WCAG 2) on custom pairs with small text. Evidence that an off-white or warm tint helps readers in general is limited to one large online study (Rello & Bigham 2017) with modest effects. Avoid pure black (#000) in dark mode; Material recommends about #121212.

### Cited Findings
- [MODERATE, draft standard] APCA Bronze Simple Mode: **body text** (a block of >2 lines): minimum **Lc 75**, preferred **Lc 90**. **Other content text**: minimum **Lc 60**. **Large fluent content (>36 px)**: minimum **Lc 45**, maximum **Lc 90**. Spot text (disabled, placeholder, decorative) is not covered. Headings and non-text UI are not separate Bronze categories. — [ARC Bronze Simple Mode](https://a11yreadtech.github.io/ARC/tests/bronze-simple-mode)
- [MODERATE] Myndex APCA docs: **Lc 90** is preferred for body text at ≥14 px/400. **Lc 75** is the minimum for body columns at ≥18 px/400. **Lc 60** is the minimum for non-body content text. — [Myndex "Why APCA"](https://www.github.com/Myndex/SAPC-APCA/blob/master/documentation/WhyAPCA.md)
- [WEAK] Size and weight lookup tables differ across secondary sites (for example, one lists 16 px/400 at Lc 75). Check the official ARC Silver tables before hard-coding. — [ARC discussion](https://backiee.wasmer.app/http_github_com/A11yReadTech/ARC/discussions/5)
- [MODERATE, guidance] Apple HIG: contrast at least 4.5:1, and **strive for 7:1** for custom foreground/background pairs, especially small text. Check both light and dark appearances. — [Apple HIG Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode.md); [App Store Connect contrast criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/sufficient-contrast-evaluation-criteria)
- [MODERATE, guidance] Material dark theme: surface **#121212** rather than pure black. Avoid saturated colours on dark surfaces because they fail 4.5:1 for body text. Use desaturated, lighter tones. Elevation is shown by lighter surfaces; M3 replaced overlays with tonal surface roles. — [Material dark theme (M2 spec)](https://m2.material.io/design/color/dark-theme)
- [MODERATE] Rello & Bigham (2017, ASSETS), n = 341 with and without dyslexia: **warm backgrounds (peach, orange, yellow) improved reading performance over cool backgrounds (blue, blue-grey, green)** in both groups. People with dyslexia may benefit most. Warm did not win on every measure. — [Paper PDF](https://www.changedyslexia.org/publications/pdfs/2017-ASSETS-Good%20Background%20Colors.pdf). Hex values reported by a secondary summary (unverified): Peach #EDD1B0, Orange #EDDD6E, Yellow #F8FD89. — [a11y-paradise review](https://a11y-paradise.onrender.com/reviews/69c699716bf81f6dadea1e07)
- [WEAK] Other studies are not consistent. A 2021 preprint found turquoise and yellow best for dyslexic children, and a 2026 poster found a cream preference among adults with reading difficulties. — [Preprints.org 202103.0442](https://www.preprints.org/manuscript/202103.0442); [Open University of Israel 2026](https://www.openu.ac.il/chais_2026/244/)

### Inferences
- A practical target is body text at **Lc ≥ 90** in both themes, secondary text and labels at Lc ≥ 75 (Lc 60 only for short non-body text), and large headings at Lc ≥ 45. The Lc 90 maximum for large text is a sign that "more contrast" is not always better for large or bold elements in dark mode.
- A *slight* warm off-white (for example around #FAF8F3 to #FBF7EE) keeps Lc near 90+ with near-black text. It may soften glare and is weakly supported by Rello & Bigham. Strongly tinted peach or yellow backgrounds are not justified for a general audience and would hurt diagram fidelity. Offering tints as a user option (for dyslexic users) is defensible.
- In dark mode, use a dark grey surface (around #121212 to #1C1C1E) with off-white text rather than #FFF on #000.

### Gaps
- No controlled study found compared pure white vs off-white vs light grey on reading accuracy or fatigue for typical readers. The "off-white reduces glare" claim is a design convention, not demonstrated evidence.
- The APCA Silver and Gold font lookup tables and dark-mode-specific maximums were not retrieved. WCAG 3 is still a draft and APCA is not yet normative.
- No sourced evidence found on halation (text "glowing") in dark mode for users with astigmatism. This is widely asserted, but I found no primary source.

## Colour, cognition and emotion in learning; is red for "wrong" harmful?

### Takeaway
The headline "red impairs achievement" (Elliot) and "red = detail, blue = creativity" (Mehta & Zhu 2009) effects have a poor replication record. After correcting for publication bias, the red effect on intellectual performance shows no evidential value, except a possible residual effect on reasoning tests. Red *feedback* is perceived as harsher and more anxiety-inducing, which matters for affect but has little performance evidence. Using red for "wrong" after an answer is unlikely to hurt scores. Avoid gratuitous red during the exam itself (timers, headers).

### Cited Findings
- [FAILED-REPLICATION] Elliot et al. (2007): red participant numbers lowered anagram and IQ performance vs green or black. The original effects were d ≈ −0.51 to −1.14. — [APA Monitor](https://www.apa.org/monitor/may07/seeingred); [Gnambs meta-analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC7704521/)
- [STRONG, null] Gnambs (2020, *Psychonomic Bulletin & Review*), meta-analysis of 67 effect sizes from 38 samples: **after correcting for publication bias, no evidential value for a red effect on intellectual performance**. There was no effect for anagram or knowledge tests. Reasoning tests had a pooled d = −0.34 but were bias-sensitive. Early studies showed much larger effects than later ones (decline effect). — [PMC7704521](https://pmc.ncbi.nlm.nih.gov/articles/PMC7704521/); [Springer](https://link.springer.com/article/10.3758/s13423-020-01772-1)
- [STRONG, null] Gnambs, Kovacs & Stiglbauer (2020, *Collabra*): four replications of the semantic "word red" effect failed (verbal reasoning d = 0.04 and −0.23; no general-knowledge effect). — [FH OÖ record](https://pure.fh-ooe.at/en/publications/processing-the-word-red-and-intellectual-performance-four-replica/); [FORRT replication atlas](https://forrt.org/flora-replication-atlas/doi/10.1016/j.jesp.2009.06.003/)
- [WEAK] A Surrey thesis (Pedley et al., 2016) concluded the red effect is "fragile", appearing only in specific settings and not reliably on direct replication. — [via search summary of Gnambs/Pedley literature](https://pmc.ncbi.nlm.nih.gov/articles/PMC7704521/)
- [FAILED-REPLICATION] Mehta & Zhu (2009, *Science*): red induces avoidance and helps detail tasks, while blue induces approach and helps creative tasks (d ≈ 0.81–1.11, Study 1 n = 69). Steele's lab used the same stimuli with n = 263 (and 172 and 232 in posters) and **did not replicate**. It also noted word length was not equated in the original. These replications are posters or lab write-ups, not peer-reviewed papers. — [PubMed 19197022](https://pubmed.ncbi.nlm.nih.gov/19197022/); [APS: Failure to replicate](https://www.psychologicalscience.org/video/failure-to-replicate-the-mehta-and-zhu-2009-color-effect.html); [Steele 2010 poster](https://www.appstate.edu/~steelekm/documents/Psychonomic2010Poster_Steele.pdf); [Steele 2011 poster](https://www.appstate.edu/~steelekm/documents/Psychonomic2011Poster_Steele.pdf)
- [WEAK] A computer-based replication (Steele 2015/2016 posters) found brief red exposure did not reduce anagram solutions on screen. — [Steele 2015](https://www.appstate.edu/~steelekm/documents/Psychonomics2015Poster_Steele.pdf); [Steele 2016](https://www.appstate.edu/~steelekm/documents/Psychonomic2016Poster_Steele.pdf)
- [WEAK] "Color red in web-based knowledge testing" (JKU), Study 1 n = 131: a red progress bar (vs green) lowered knowledge-test scores **in male participants only**. This is a subgroup effect and was not checked for replication. — [JKU record](https://research.jku.at/en/publications/color-red-in-web-based-knowledge-testing/)
- [WEAK–MODERATE] Feedback colour and affect: Richards & Fink (2017) found red essay feedback produced more negative perceptions and emotion than green or black. Another study found red-ink feedback raised anxiety vs green. Red-pen graders gave lower grades (about 4 points on a 100-point scale; *Eur. J. Soc. Psych.*). A 2012 *Social Science Journal* study found pen colour affected ratings of the instructor as "nice" and "enthusiastic". — [IJOC article](https://ijoc.org/index.php/ijoc/article/download/6140/1999); [Pacific Standard](https://psmag.com/?p=43051); [Vanderbilt CFT](https://cft.vanderbilt.edu/?p=3762); [Phys.org](https://phys.org/news/2013-01-red-pen-instructors-negative-response.pdf)
- [WEAK] Counter-evidence: a small British Council pilot found blue marking was *more* often called "too severe". — [British Council blog](https://www.britishcouncil.fr/blog/green-new-red-how-does-colour-we-use-correct-students’-work-influence-their-perceptions-0)

### Inferences
- Red for "incorrect" after an answer is a near-universal convention that students instantly understand. The evidence of harm to *performance* is weak or null. The affective evidence (red feels harsher) suggests a **muted or desaturated red, paired with neutral wording**, rather than alarm-red banners.
- During timed mocks, avoid red for timers and progress bars until a real warning threshold (for example the last 5 min). This is an inference from the weak JKU progress-bar result plus general salience reasoning, not strong evidence.
- Don't design around "blue boosts creativity" or "red boosts focus". Those claims did not replicate.

### Gaps
- I found no study of feedback *colour* in digital math practice that measured learning outcomes (retention or later accuracy).
- The von Castell et al. (2018, Mainz) paper on ambient colour, cognition and emotion was found but not readable (PDF decode failed), so its findings are not included.

## Colour-blind-safe state colours (correct / wrong / selected); redundancy

### Takeaway
Red/green, the default for correct/wrong, is the classic confusion pair for protanopia and deuteranopia, which are the common forms. Blue/orange (Okabe-Ito) survives both and is the standard safe pair. Tritanopia is rare but confuses blue/green and yellow/violet, so test all three with Machado-2009 simulation. Whatever hues you choose, pair them with icons (check/cross) and text ("Correct", "Incorrect").

### Cited Findings
- [STRONG] Deuteranopia, protanopia and tritanopia are losses of the M (green), L (red) and S (blue) cones. Protan and deutan (red-green) are the most common, and tritan is rare. — [Datawrapper colourblindness guide](https://www.datawrapper.de/blog/colorblindness-part2); [cols4all paper](https://mtennekes.github.io/cols4all/articles/01_paper.html)
- [STRONG] Okabe & Ito, both strong protanopes, designed a palette that keeps blue and orange separable for colour-vision deficiencies. It is also known as the Wong (2011, *Nature Methods*) palette. They advise avoiding red-green contrasts and shifting red toward magenta, which deutans and protans can tell apart from green. — [Okabe & Ito, J*Fly](https://jfly.uni-koeln.de/color); [EU data-vis guide](https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes)
- [MODERATE] Palettes safe for deutan and protan users may still fail for tritan users, so simulate all three. — [cols4all](https://mtennekes.github.io/cols4all/articles/01_paper.html)
- [STRONG] Machado, Oliveira & Fernandes (2009, *IEEE TVCG* 15(6):1291–1298): a physiologically based simulation model covering normal vision, anomalous trichromacy (with a severity parameter) and dichromacy, validated with CVD and normal-vision groups. CVD affects about 200 million people. It is the basis of most modern simulators, including Chrome DevTools' "emulate vision deficiencies". — [Paper page](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html)
- [STRONG, guidance] Don't rely on colour alone; add labels, shapes or position (also WCAG 1.4.1 Use of Color). — [Datawrapper](https://www.datawrapper.de/blog/colorblindness-part2); [WashU inclusion guide](https://sites.wustl.edu/inclusion/?p=862)

### Inferences
- Recommended state set: **correct = blue or teal-blue with a ✓ icon and "Correct" text; wrong = orange or vermilion (or a magenta-leaning red) with a ✗ icon and "Incorrect" text; selected = neutral (dark outline or a filled accent ring), not a third hue**. If you keep the green/red convention for familiarity, separate the two by *lightness* as well (dark green vs light red, or the reverse). Then redundancy via icon and text carries the meaning, and the pair survives greyscale.
- Run every state colour through a Machado simulation at full severity for protan, deutan and tritan, in both themes. Also check the pair in greyscale (a luminance difference of at least about 20 L* is a reasonable heuristic, not a sourced figure).

### Gaps
- I found no empirical study comparing specific correct/wrong hue pairs for CVD users in quiz interfaces. The recommendation rests on general CVD palette research.
- Exact Okabe-Ito hex values were not verified against the primary page (commonly cited: orange #E69F00, sky blue #56B4E9, bluish green #009E73, blue #0072B2, vermilion #D55E00, reddish purple #CC79A7). Confirm them at jfly.

## Accent restraint: how much accent colour; salience vs distraction

### Takeaway
I found little direct research quantifying "how much accent" is optimal. The authoritative guidance (Material, Apple, NN/g) consistently says to keep saturated colour for meaning and interaction, desaturate it in dark mode, and never let colour be the only signal. For a focus app, the reading surface should be nearly achromatic, with the accent kept for the primary action, selection and focus rings.

### Cited Findings
- [MODERATE, guidance] Material: saturated colours on dark surfaces fail contrast and "vibrate", so use desaturated tones for accents in dark themes. — [Material dark theme](https://m2.material.io/design/color/dark-theme)
- [MODERATE, guidance] Apple: check accent and tint contrast in both appearances. A colour reused unchanged across light and dark (their systemRed example) is flagged as an accessibility risk. — [App Store Connect contrast criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/sufficient-contrast-evaluation-criteria)
- [MODERATE, guidance] Tint and accent colours should respond to the iOS Increase Contrast setting. — [Deque](https://www.deque.com/?p=30707)
- [MODERATE, guidance] NN/g notes saturated colours on dark backgrounds sit near WCAG minimums and cause legibility problems. — [NN/g](https://nngroup.com/articles/dark-mode-users-issues)

### Inferences
- A common design heuristic is the "60-30-10" split (neutral / secondary / accent). It is a convention, not research. For an exam surface the accent share should probably be well under 10% of pixels, limited to the primary button, the selected answer, focus rings and the flagged state.
- Salience is a limited resource. If the timer, the navigation and the feedback all use saturated colour, none of them stands out. Keep one accent hue plus the semantic state colours, and keep problem text and diagrams neutral.

### Gaps
- I found no peer-reviewed study measuring distraction or attention cost as a function of accent-colour quantity in reading or exam interfaces. The visual-search and salience literature (for example pop-out effects) was not retrieved in this pass.
- I did not retrieve a source for M3's specific tonal-role guidance (tone values for primary/onPrimary, etc.). Check m3.material.io directly.
