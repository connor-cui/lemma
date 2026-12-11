# Lemma study workspace redesign

December 10, 2026

## Product and tasks

Lemma is a free, account-free competition math trainer for students practicing AMC 8, AMC 10, AMC 12, AIME and related contests. Its blueprint prioritizes the practice record and what the student does after an attempt. The current product adds an on-screen archive, scoring, an untimed shuffler, short minis, timed exams, a diagnostic rating and a local progress map. The blueprint is useful for product intent. The current route and data contracts govern what this branch actually delivers. [Blueprint](../blueprint/final_blueprint.md) · [Diagnostic design](../m2/diagnostic.md)

| Student job | Today’s entry point | Design consequence |
| --- | --- | --- |
| I have ten minutes and want to solve something | Shuffle, daily problem, or Mini | Put a working problem and an untimed route ahead of setup. Expose practice by subject with existing filters and keep Skip available. |
| I need that particular question or exam | Problems and Exams | Give exact lookup and year/contest browsing stable, separate entry points. Put visible counts next to the filters they describe. |
| I want to replicate exam pacing | Exam runner | Describe timing, grading and pacing on entry. Preserve the runner’s timer, question navigation and answer behavior. |
| I want to improve after a miss | Problem retry or solution, bank missed status, and progress | Offer next attempts beside the result and build a direct route to previously missed problems. Preserve device-local state and show what moves a rating. |

Preserve canonical routes, server grading, content attribution, KaTeX and diagram zoom. Use existing links and real values from the repo. The account-free design cannot imply synchronized history or an adaptive plan the current product does not supply.

## What the research changes

| Evidence | Decision in Lemma | Boundary |
| --- | --- | --- |
| Tuch et al. found lower visual complexity and familiar structures improved screenshot first-impression ratings. Lindgaard et al. found fast aesthetic judgments correlated with longer judgments. | Give each page one clear entry hierarchy. Use headers, section rules and lists for an archive. Make the landing introduction one solid field and the working math a separate, legible sheet. | These are perception studies. They do not establish a learning or conversion lift. [Tuch et al.](https://doi.org/10.1016/j.ijhcs.2012.06.003) · [Lindgaard et al.](https://doi.org/10.1080/01449290500330448) |
| Lavie and Tractinsky identified classical order and expressive originality as distinct aesthetic dimensions. Reinecke and Gajos found that preferences for colorfulness and complexity varied across nearly 40,000 respondents. | Keep conventional controls and a recognizable archive structure. Put visual character into the evergreen masthead, ruled working pages, a real diagram, and mixed type roles. Compare palettes against the same page rather than treating hue as a universal preference. | Aesthetic preferences vary. This palette is a design choice for this product. [Lavie and Tractinsky](https://doi.org/10.1016/j.ijhcs.2003.09.002) · [Reinecke and Gajos](https://eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.shtml) |
| Hall and Hanna found that contrast generally aided readability. Their experiment found no significant retention effect from color combination. WCAG defines text contrast, non-text contrast and reflow. | Use measured foreground/background pairs. Keep pine for navigation and major calls to action. Reserve blue and rust with explicit text and icons for grading. Preserve the existing color-vision-tested ordering of difficulty and answer states. | Contrast is checked on rendered surfaces. Hue alone does not indicate correctness or difficulty. [Hall and Hanna](https://doi.org/10.1080/01449290410001669932) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Machado et al.](https://pubmed.ncbi.nlm.nih.gov/19834201/) |
| Schroeder and Cenkci found benefits from spatially integrating related text and diagrams across 58 comparisons. Their pooled effect was g = 0.63. | Keep diagrams in the solving region and near the text they explain. On compact screens wrap the stem around small figures where practical and preserve the full-sized diagram affordance on problem pages. | A layout for a single diagram cannot be extrapolated to every proof or long figure. [Spatial contiguity meta-analysis](https://doi.org/10.1007/s10648-018-9435-9) |
| Barbieri et al. estimated a worked-example effect of g = 0.48 across 55 mathematics studies. Shute’s review emphasizes specific, timely feedback. IES recommends alternating worked examples with independent practice. | Use the existing answer, retry, solution and next-problem flow. Give the student a visible route back to misses and preserve explicit grading feedback. | These studies support the workflow. They do not validate a particular button label or guarantee transfer to AMC scores. [Barbieri et al.](https://doi.org/10.1007/s10648-023-09745-1) · [Shute](https://doi.org/10.3102/0034654307313795) · [IES practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) |
| Wadinambiarachchi et al. found more fixation with image-generator assistance in a 60-person visual ideation experiment. | Begin with an exam booklet, the site’s own problem data and three alternative material palettes. Use real tasks as visual content. Audit repeated cards, generalized slogans, ornamental gradients and labels without a function. | This is evidence on ideation, not a reliable way to detect an AI-authored website. The concrete UI audit is a craft decision. [CHI 2024 study](https://arxiv.org/abs/2403.11164) |

## References tested against the product

- LIVE by Po-Shen Loh makes contest, year, topic, and difficulty browsing recognizable. Lemma should make the practice-to-review path equally recognizable alongside its own archive. [LIVE past contests](https://live.poshenloh.com/past-contests)
- AMC Trainer gets directly into working a question. Use that entry speed and keep contest selection available without loading a setup screen first. [AMC Trainer](https://www.amctrainer.com/)
- ProblemLab shows hints before an attempt and offers worked solutions after a miss. Use that action sequence where Lemma has the supporting content. [ProblemLab](https://www.problemlab.net/)
- Bluebook separates timer, navigation, and flagging from the question. Lemma already has those mechanics in its exam runner. Leave their positions stable while restyling the route into an exam. [Bluebook testing tools](https://bluebook.collegeboard.org/students/tools)

## First iteration palette and type

Considered a graphite-and-cobalt palette, plum with parchment, and evergreen with ivory. Graphite and cobalt would be too close to the last branch revision. Plum is a viable expressive option, but pairing it with the existing blue and rust grading colors gives this study workspace more competing hues. Evergreen gives the home a recognizable silhouette and carries to links and primary navigation at low visual density. These are design judgments. Confirm usability with render and interaction checks.

| Role | Value | Measured pair |
| --- | --- | --- |
| Paper and brand field | Ivory `#F5F2E9`, pine `#123D35` | Pine on paper 10.75:1 |
| Masthead headline and secondary copy | `#FFF8E9` and `#D7E4CD` | 11.38:1 and 9.10:1 on pine |
| Light brand link and main button | `#005E4B` | 6.94:1 on ivory, ivory button text 7.35:1 |
| Dark base and mint | `#151E1B`, `#BCE3CE` | Mint on dark base 12.18:1 |
| Dark button ink | `#15342B` | 9.64:1 on mint |
| Data and feedback | Existing cividis, blue correct, rust miss | Preserve current visual meanings and test non-color cues |

Use self-hosted IBM Plex Sans for controls and section navigation, Source Serif 4 for problem statements and the opening headline, and IBM Plex Mono only for aligned archive numbers and time. Serif is an editorial choice that complements the mathematical text in this project. Keep 18 px statements on phones, diagram labels usable, and controls approximately 44 px. Reflow at 320 px.

## Implementation and critique plan

1. Home becomes a study workspace with a solid masthead, an authentic working problem, routes for short practice, timed exams and review, and direct archive entry points. Keep short practice visible without diluting the first answer action.
2. Practice gives the diagram, statement and answer controls a shared reading surface. Style discovery and progress as indexes rather than stacks of interchangeable cards. Give the bank a visible review entry point using existing missed status.
3. Verify the same tasks at 320, 390, 768, and 1440 px in light and dark, including a right and wrong answer, exact lookup, opening a mock exam, and keyboard focus. Have an independent critic compare the old and new screens blind to the written rationale first. Address any task blockage before finishing.

## What changed after independent visual review

The first rendered version established a clear evergreen identity and passed the direct AMC 10 practice, grading, timed mock, and missed-problem journeys. Review used the same routes and viewports on the prior branch revision and this design. The review included an original problem and a shared AMC 10/12 problem to verify that revisiting a miss follows the canonical archive entry.

| Observation | Change |
| --- | --- |
| At 320 px the masthead stacked its actions. At 390 px it pushed the sample’s last answer row below the first screen. | Shortened the headline and actions, kept the two actions on one row, disclosed the contest links at the narrowest width, and tightened the sample spacing. |
| At 390 px a geometry figure had returned to 306 px tall and the sticky bar covered its last answers. | Restored the height-aware phone preview and preserved enlargement and full-width reading when needed. At 320 px the Submit action remains in flow. |
| The archive’s total competed with the heading and pushed Search down. The Exams strip hid AIME on phones. | Put the archive total below the heading and search description. Show AMC 8, AMC 10, AMC 12, and AIME as two visible rows and disclose other contests independently. |
| The mobile contest disclosure used an inherited dark hover color. A WebKit regression check also found the desktop sample’s last option 7 px below the 1280 × 800 viewport. | Kept the ivory disclosure text in both themes and added a hover regression check. Reduced the space before the sample and answer rows. |

The redesign includes no new claim about learning gains. A future student study could measure time to the first attempt, whether students find the review route unaided, and whether they revisit a missed problem.

## Follow-up humanizer review

The evergreen draft put its pitch, duplicate practice links, and a contest menu ahead of the actual problem. The independent reviewer measured the stem at y=478 on a 390 × 844 phone and y=521 on a 1440 × 900 desktop. The desktop figure was 200 px wide. In a fresh desktop missed-problem view, the filter rail pushed the empty message down to y=714.

| Reference | Observed interaction | Application to Lemma |
| --- | --- | --- |
| [Apple’s iPhone site](https://www.apple.com/iphone/) | A single product leads the screen. Model choice and technical detail appear separately. | Open on a working problem and its actual diagram. Leave contest choice to the section that changes the practice and paper links. |
| [Samsung’s smartphone index](https://www.samsung.com/us/smartphones/) | Browsing begins with named product families and dedicated paths. | Use the four contest names as a real selector. Each selection changes the format, duration, practice pool, and named paper in the same place. |
| [NVIDIA Drivers](https://www.nvidia.com/en-us/drivers/) and [GeForce comparison](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/) | Exact lookup and guided choice coexist. A comparison gives concrete specifications their own rows. | Put search beside the contest selector. Show actual problem counts, answer format, and time, and serve the archive lookup form before hydration. |
| [Po-Shen Loh’s personal site](https://poshenloh.com/) and [LIVE’s 2026 AMC 8](https://live.poshenloh.com/past-contests/amc8/2026) | The personal site uses real photos and specific biographical details. The paper page uses the contest name, year, question count, time, and problem numbers to build context. | Use Lemma’s own diagram and sourced problem text. Name the paper before asking the student to open it. Keep the direct route to all papers for that contest. |

The new opening uses navy for actions and sunflower behind the geometry artwork. The original math renderer, item attribution, and grading are the visual and functional source. The archive gives the local review queue its own results layout and collapses its optional filters. Shuffle presents a shorter utility header and quieter answer reveals. The references informed distinct interaction decisions and supplied no assets.

### Current palette and verified layout

| Role | Values | Contrast |
| --- | --- | --- |
| Light links and selected controls | Navy `#253B68` on ivory `#F5F2E9` or white `#FFFFFF` | 9.85:1 on ivory, 11.03:1 on white |
| Dark links and selected controls | Pale blue `#C1D0F8` on `#151E1B` or `#1D1F24` | 11.06:1 on the page, 10.71:1 on the working surface |
| Geometry illustration | Near-black `#242016` and sunflower `#F2D850` | 11.38:1 |

The problem keeps Source Serif 4 for the heading and mathematical prose, and IBM Plex Sans for navigation and controls. The yellow surface belongs to the diagram in both themes. Correctness remains a separate state with a written result.

On the 390 × 844 comparison, the statement moved from y=478 to y=158 and Submit moved from y=842 to y=594 in the final build. At 1440 × 900 the first interactive draft increased the diagram from 200 px to 313 px wide and the missed-problem empty state moved from y=714 to y=396. The 320 × 740 phone fits all five answers and Submit. In Chromium, the exact archive search opened the named problem's result, the home problem accepted a graded answer, and a newly missed home problem appeared in the review queue.

The second visual pass found that the point labels were small on a 320 px screen and two separate reveal rows delayed the contest section. The landing figure now uses the same enlargement dialog as the problem page. The two reveal actions share one row at 390 px and wrap at 320 px. The search field uses a shorter hint.

## Black and green redesign

The near-black canvas `#0B100D` and raised surfaces `#121A15` and `#1B2820` establish depth without a cream cast. Bright green `#43E982` is for primary actions, mint `#6EF298` is for links and selection, and the original geometry sits on pale green `#9CDEB0` with ink `#0D2517`. Light mode uses a cool off-white `#F1F5F3`. Existing blue and orange grading signals still include explicit feedback. Headings use IBM Plex Sans, with Source Serif 4 retained for math reading. [Spotify accessibility guidance](https://developer.spotify.com/partner/documentation/accessibility) · [Enterprise](https://www.enterprise.com/en/home.html)

River Ice uses a steady navigation frame and chapter planes that rise and settle as the page progresses. Lemma uses six triangles and squares that form a triangle, a staircase, and a check mark for solving, choosing a contest, and reviewing. The pieces respond to scroll direction and settle when scrolling stops. Native same-origin view transitions carry the pieces between the homepage stage and the mark on destination pages. Browsers with reduced motion use static compositions and regular links. [River Ice](https://river-ice-site.vercel.app/) · [MDN View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using) · [W3C animation guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)

The rendered critique caught desktop answer labels spilling out of their boxes and a daily-problem title squeezed by adjacent actions. The answers now span the full exercise width, and the daily-problem title sits above its actions. Chromium exercised the actual route transition rather than only checking the CSS.
