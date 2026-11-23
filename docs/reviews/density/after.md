# Density pass: before → after

What changed after the three density reviews (`problem-pages.md`, `exam-pages.md`, `index-pages.md`), and
what the same pages measure now. Screenshots of every page, state and width are in `shots/after/`, named
`<page>-<state>-<width>.png`, with `-full.jpg` for whole pages at 1440 and 390. The `before` screenshots are
the critics' (`shots/problem-pages/`, `shots/exam-pages/`, `shots/index-pages/`).

## How it was measured

One script measured the build before the changes and the build after, at 1440×900, 1280×800, 1024×768 and
390×844, in headless Chromium against `wrangler dev` (real library). It rasterises content boxes onto an 8 px
grid, as the critics did: text line boxes, images and SVG, controls, and anything with its own fill, border
(3+ sides) or shadow.

- **Fold empty %**: the share of the first screen that no content covers. It *includes* the outer margins
  (22% of the width at 1440, 12.5% at 1280, 6% at 1024, 8% at 390) and the top bar, so a page can't go much
  below about 30% at 1440 however dense it is.
- **Worst block**: the largest empty rectangle inside the content well, between the first and last content
  of the page, found on every screen of the page as it scrolls (so a sticky rail counts where it actually
  is). Given as a % of one screen. This is the number the brief's goal is about ("no blank block bigger than
  about a quarter of the screen beside content").
- States: problem pages unanswered, missed (a wrong answer submitted) and resolved (answer shown); proof
  pages unanswered and Solved; exams at start, running (Fill in untimed / Work untimed), results, Rework
  mistakes and Review skipped; index pages as loaded, plus /shuffle with Filters open.

Before numbers at 390 cover only the first 11 pages: the before run on phones was cut short (it was taking
over an hour with this PC's memory), so the critics' own phone numbers stand in for the rest. Phone layouts
changed least.

## The fixes

### The user's explicit requests

- **Landing specimen shows all five choices.** The rule hiding D and E and the fade are gone; the choices are
  one row of five tiles from 640 px (three plus two on a phone). The card got shorter, so all of it, and E,
  sits above the fold at 1280×800. Check: `specimen` = A B C D E visible at every width.
- **/shuffle filters.** The problem-number filter is removed (UI, filter count and the pool filter); `n=` in
  an old link is ignored (`parseShuffle` no longer reads it; unit test added). Topic, Year and Difficulty
  sit in one row; the contests are an `auto-fill, minmax(8.5rem, 1fr)` checkbox grid under them (7 × 3 at
  1440, 2 across on a phone); the two toggles are inline under that. Open panel: **1,198 → 374 px tall at
  1440 and 1280, 418 at 1024, 1,558 → 886 on a phone**; no blank bottom-right.

### Problem pages (problem-pages.md)

- **DEN-03 rail.** `minmax(18rem, 1fr)` with a 48 px gap: the rail is flush with the well (98 px dead strip →
  0) and 442 px wide at 1440. The 3-line curve note moved into "Curve as a table". Pager cards share one row.
  **"More like this"**: three problems from the same contest, most shared topics then nearest D, other exams
  first, chosen at build time (`src/lib/similar.ts`, no JS). On multiple-choice pages it ends the rail; on
  AIME, proof and free-answer pages, whose answer block is short, it sits under the answer in the reading
  column, three across, so neither column runs out early.
- **DEN-02 figures.** On a contest or original page with a statement figure, from 1024 px the figure floats
  into the right part of the well (442 px at 1440, 336 at 1024) beside the text, and the choices and Submit
  follow the statement text directly (they sit beside the figure). The layout is a block there so the
  answer can flow beside the float; "About this problem" becomes a three-part band under the problem. Phones
  and tablets keep the stacked order. At 1440: AMC 10 2000 #5 (raster) first choice y 974 → 512 and Submit 1,276 → 814 (now in the fold);
  AJHSME 1990 #10 first choice 782 → 320, Submit 1,084 → 622.
- **DEN-04 AIME.** Field, Submit and "Show answer without trying" on one row, with the field's name and note
  under the field (answer block ≈ 260 → 110 px). On multiple-choice pages without a Hint, Submit and Show
  answer share a row too (48 px apart; Hint never sits beside Submit). Proof chips fit one row on a phone;
  the AoPS link sits at the end of the chip row on desktop.
- **DEN-05 figure choices.** Five across the well from 1024 (image ≥ 160 px at 1024 with 4 px gaps, 190 at
  1440), one row instead of 3 + 2; AMC 8 2006 #10 Submit y 937 → 669, inside the fold.
- **DEN-06 originals** use the contest template (`is-stacked`, figure column, rail).
- **DEN-01 inline tournament rounds.** The aside is a row above the problems (reading line, a numbered
  navigator, topics); the round uses the whole well; each problem is statement (≤ 64ch) | answer column from
  1024; problems are separated by a 1 px rule and 24 px padding instead of 64 px gaps; the free-answer note
  is one line.
- **DEN-07 phones**: smaller section gap in "About this problem", 52 px choices.

### Exam pages (exam-pages.md)

- **DENS-01 / DENS-05.** The exam head moved into the layout grid; on an idle page the start card, reading
  source and aside form **one sticky rail** in cols 9–12 beside the head and the question list, so the rail
  starts at the top (y 100) and stays visible at every scroll position. The aside gained a **question
  navigator** (numbered links to each question) and the topics table, open beside the list. "Questions" no
  longer has a 64 px top margin. In every other state the rail is `display: contents`, so the running sheet,
  split exam, results subgrid and proof summary keep their layouts.
- **DENS-03** AHSME/AJHSME overlap: the old `is-list` rule that stacked the "Untimed" card on the question
  list is gone; the card sits in the rail.
- **DENS-02** tournament rounds: as DEN-01 above.
- **DENS-04** review and running: a review of more than 8 questions keeps the two-column answer list; the
  review note and the current question's topics and difficulty sit in the answer list's card on wide
  screens; the AIME running answer is field | name and note on one row.
- **DENS-06** results: the AMC strip is 10 across (score card 466 → 390 px tall), 32 px before "By problem".
- **DENS-07** phones: head, start card, reading line, questions, then the navigator and topics.

### Index pages (index-pages.md)

- **/problems (DENS-06)**: the finder uses the whole well; from 1280 the saved toggle, contests, filters,
  count and Random problem are a sticky 18rem rail beside search and the list. The duplicate "Saved for
  later" button in the page head is gone (the finder's Saved toggle stays).
- **Contest grids (DENS-07)**: the device status, Hide solved and the legend sit in the head's right half.
  Tournament rounds, olympiads (6 problems) and AIME (15) are wrapping cards, several to a line, so nothing
  scrolls sideways and short rows don't leave most of the width empty; their decades are all open. Folded
  decades flow side by side.
- **/exams (DENS-04)**: year rows flow four to a line (two on a phone); a year with four or more exams takes
  a whole line; folded decades flow side by side.
- **Doc pages (DENS-05)**: /about/difficulty is text | sticky curve; /about/sources is two sections a row;
  /settings is a 2 × 2 grid (Appearance | Local data, Send | Bring), with the duplicate "Move your progress"
  overline kept for screen readers only.
- **Landing (DENS-08)**: smaller top gap; the closing band has the newest AMC 8, 10, 12 and AIME exams as
  cards beside its call to action. **404**: a row of contest links.

All new rules are in `apps/web/src/styles/density.css`, loaded last. No inline styles or scripts were added;
the curve and statements are still build-time; plates are unchanged (light in dark mode).

## Headline numbers (1440 × 900 unless stated)

| Page | Worst empty block beside content (% of a screen) | Page height | Notes |
|---|---|---|---|
| /exams/amc10/2023a (idle) | 30.5 → **11.5** | 8,804 → 8,732 | rail sticky beside the list (was a 440 × 7,744 strip) |
| /exams/ahsme/1985 (idle) | 29.0 → **17.8** | | overlap gone; card, navigator, topics in the rail |
| /exams/hmmt/2015-february-algebra | 20.2 → **13.2** | 5,795 → 4,126 | answers beside statements |
| /exams/pumac/2025-geometry-a | 22.3 → **11.4** | 4,397 → 3,092 | |
| /exams/amc10/2023a Rework | 21.1 → **15.9** | | note and facts in the rail |
| /p/o-0001 (original) | 28.4 → **13.3** | 1,631 → 1,388 | contest template |
| /p/amc12-2020a-14 | 11.6 → **8.2** | | fold empty 60.2 → 50.8 |
| /shuffle | 23.6 → **12.9** | 1,812 → 1,165 | rail beside the problem |
| /shuffle, Filters open | panel 1,198 → **374 px** tall | | phone 1,558 → 886 |
| /about/difficulty | 35.3 → **8.2** | 2,106 → 1,367 | fold empty 77.6 → 60.5 |
| /settings | 22.5 → **11.0** | 1,825 → 1,401 | 2 × 2 grid |
| /exams | 34.7 → **23.9** | 9,904 → 8,328 | year rows four a line |
| / (landing) | 11.5 → **7.6** | | specimen shows A–E at every width |

Across all 300 page × state × width measurements after the change, 287 have no empty block over 25% of a
screen beside content. The 13 that do are listed under "Left over".


## Left over

- **Running proof exams** (IMO 41–42%, USAMO 25%) and **AIME running / Review skipped** (22–25%): the empty
  block is *below* a short question, at the end of the content (the rail is beside the question). There is
  nothing more to show there without changing the exam itself.
- **Olympiad grids on a phone** (/problems/usamo, usajmo, imo at 390: 34–41%): the six-cell cards are one
  per line, leaving the right ~150 px empty. A `minmax(9.5rem, 1fr)` card on phones would fix it; not done.
- **/problems/imo at 1024–1440** (22–31%) and **/problems/ajhsme** (24–26%): the end of the last decade's
  cards and the "Other contests" block.
- **/exams** at 1280 (25.5%): the right of the last contest's folded decades.
- Fold empty % (which includes the margins) dropped less than the block sizes: mean 62.6 → 60.1% at 1440,
  57.3 → 53.3% at 1280, 50.6 → 47.8% at 1024. Figure pages show a slightly *higher* fold empty % than before
  because the figure is now smaller (442 px wide, beside the text) and the page shorter; the answer now sits
  in the fold. The 11 phone pages measured both times went 24.9 → 27.5% (smaller choice cards).
- The corner "Enlarge" icon for figure-choice tiles (DEN-05) was not built; "Enlarge" stays under each tile.
- Before numbers at 390 exist for 11 pages only (see "How it was measured").

## Full tables

### Problem pages (`/p/<id>`)

Each cell: empty % of the first screen (fold) / worst empty block beside content, as % of one screen.

| Page | 1440 fold | 1280 fold | 1024 fold | 390 fold | 1440 block | 1280 block | 1024 block | 390 block |
|---|---|---|---|---|---|---|---|---|
| p-amc8-2023-5-unanswered | 60 → **51** | 51 → **40** | 42 → **36** | 21 → **24** | 12 → **9** | 10 → **10** | 10 → **12** | 9 → **9** |
| p-amc8-2023-5-missed | 58 → **50** | 49 → **39** | 40 → **34** | 21 → **23** | 11 → **10** | 8 → **13** | 9 → **16** | 9 → **9** |
| p-amc8-2023-5-resolved | 58 → **50** | 48 → **38** | 39 → **33** | 21 → **25** | 6 → **8** | 6 → **10** | 6 → **12** | 10 → **9** |
| p-amc10-2022a-10-unanswered | 53 → **59** | 48 → **52** | 40 → **46** | 24 → **24** | 9 → **12** | 8 → **14** | 8 → **16** | 9 → **8** |
| p-amc10-2022a-10-missed | 53 → **59** | 48 → **51** | 40 → **45** | 24 → **24** | 9 → **16** | 8 → **14** | 9 → **16** | 9 → **8** |
| p-amc10-2022a-10-resolved | 53 → **60** | 48 → **51** | 40 → **46** | 24 → **24** | 9 → **14** | 8 → **14** | 6 → **15** | 9 → **8** |
| p-amc12-2020a-14-unanswered | 60 → **51** | 51 → **41** | 42 → **36** | 27 → **30** | 12 → **8** | 11 → **10** | 8 → **12** | 9 → **8** |
| p-amc12-2020a-14-missed | 57 → **50** | 48 → **39** | 40 → **34** | 26 → **30** | 12 → **10** | 8 → **13** | 9 → **16** | 9 → **8** |
| p-amc12-2020a-14-resolved | 58 → **50** | 48 → **38** | 40 → **34** | 26 → **28** | 6 → **8** | 6 → **10** | 6 → **11** | 9 → **8** |
| p-ahsme-1975-10-unanswered | 63 → **55** | 56 → **46** | 48 → **42** | 29 → **34** | 7 → **10** | 8 → **12** | 8 → **16** | 10 → **9** |
| p-ahsme-1975-10-missed | 62 → **54** | 54 → **44** | 45 → **39** | 29 → **35** | 12 → **10** | 12 → **13** | 9 → **16** | 10 → **9** |
| p-ahsme-1975-10-resolved | 59 → **54** | 54 → **44** | 46 → **40** | – → **34** | 5 → **8** | 6 → **10** | 6 → **13** | – → **9** |
| p-ajhsme-1990-10-unanswered | 53 → **58** | 51 → **54** | 44 → **50** | – → **25** | 9 → **12** | 10 → **14** | 11 → **16** | – → **8** |
| p-ajhsme-1990-10-missed | 53 → **62** | 51 → **53** | 44 → **47** | – → **25** | 9 → **17** | 10 → **14** | 11 → **16** | – → **8** |
| p-ajhsme-1990-10-resolved | 53 → **61** | 51 → **52** | 44 → **47** | – → **25** | 9 → **15** | 10 → **14** | 11 → **16** | – → **8** |
| p-amc10-2000-5-unanswered | 56 → **60** | 55 → **53** | 49 → **48** | – → **30** | 10 → **14** | 13 → **18** | 14 → **16** | – → **8** |
| p-amc10-2000-5-missed | 56 → **60** | 55 → **53** | 49 → **48** | – → **30** | 10 → **17** | 13 → **22** | 14 → **24** | – → **8** |
| p-amc10-2000-5-resolved | 56 → **60** | 55 → **53** | 49 → **48** | – → **30** | 10 → **15** | 13 → **18** | 14 → **19** | – → **8** |
| p-amc8-2006-10-unanswered | 57 → **57** | 50 → **51** | 41 → **48** | – → **23** | 14 → **11** | 12 → **13** | 14 → **15** | – → **19** |
| p-amc8-2006-10-missed | 57 → **56** | 50 → **47** | 41 → **42** | – → **23** | 14 → **17** | 10 → **14** | 9 → **16** | – → **19** |
| p-amc8-2006-10-resolved | 57 → **55** | 50 → **46** | 41 → **42** | – → **23** | 14 → **11** | 10 → **14** | 8 → **15** | – → **19** |
| p-o-0001-unanswered | 59 → **59** | 57 → **56** | 51 → **50** | – → **26** | 28 → **13** | 33 → **20** | 35 → **21** | – → **9** |
| p-o-0001-missed | 57 → **57** | 55 → **54** | 50 → **47** | – → **26** | 28 → **17** | 36 → **21** | 36 → **21** | – → **9** |
| p-o-0001-resolved | 58 → **57** | 55 → **54** | 51 → **47** | – → **26** | 28 → **16** | 34 → **21** | 36 → **21** | – → **9** |
| p-aime-2024i-2-unanswered | 74 → **69** | 68 → **62** | 64 → **57** | – → **40** | 13 → **19** | 16 → **14** | 18 → **13** | – → **9** |
| p-aime-2024i-2-missed | 72 → **68** | 65 → **60** | 61 → **56** | – → **39** | 6 → **18** | 8 → **12** | 9 → **11** | – → **8** |
| p-aime-2024i-2-resolved | 72 → **68** | 66 → **60** | 60 → **57** | – → **42** | 6 → **12** | 8 → **10** | 9 → **12** | – → **8** |
| p-usajmo-2019-1-unanswered | 62 → **61** | 58 → **52** | 50 → **47** | – → **34** | 5 → **10** | 6 → **10** | 7 → **11** | – → **11** |
| p-usamo-2019-1-unanswered | 70 → **65** | 64 → **62** | 59 → **59** | – → **42** | 4 → **10** | 6 → **10** | 7 → **11** | – → **11** |
| p-imo-2023-1-unanswered | 72 → **67** | 65 → **58** | 60 → **55** | – → **37** | 8 → **16** | 10 → **10** | 12 → **11** | – → **11** |
| p-usamo-2019-1-solved | 70 → **65** | 64 → **62** | 59 → **59** | – → **42** | 4 → **10** | 6 → **10** | 7 → **11** | – → **11** |

### Exam pages

Each cell: empty % of the first screen (fold) / worst empty block beside content, as % of one screen.

| Page | 1440 fold | 1280 fold | 1024 fold | 390 fold | 1440 block | 1280 block | 1024 block | 390 block |
|---|---|---|---|---|---|---|---|---|
| exam-amc8-start | 62 → **54** | 57 → **48** | 52 → **40** | – → **42** | 32 → **16** | 37 → **21** | 37 → **20** | – → **12** |
| exam-amc10-start | 65 → **59** | 58 → **52** | 52 → **45** | – → **42** | 30 → **12** | 35 → **17** | 30 → **16** | – → **12** |
| exam-amc12-start | 64 → **57** | 59 → **52** | 52 → **45** | – → **42** | 28 → **14** | 32 → **15** | 31 → **12** | – → **12** |
| exam-aime-start | 63 → **57** | 58 → **53** | 51 → **45** | – → **44** | 28 → **9** | 30 → **10** | 28 → **11** | – → **10** |
| exam-usajmo-start | 62 → **60** | 56 → **54** | 49 → **47** | – → **44** | 24 → **10** | 28 → **11** | 25 → **12** | – → **10** |
| exam-usamo-start | 69 → **67** | 66 → **62** | 61 → **58** | – → **44** | 26 → **10** | 28 → **10** | 27 → **12** | – → **10** |
| exam-imo-start | 63 → **60** | 58 → **53** | 53 → **46** | – → **44** | 30 → **13** | 30 → **17** | 32 → **18** | – → **10** |
| exam-ahsme-start | 69 → **63** | 67 → **60** | 63 → **55** | – → **56** | 29 → **18** | 34 → **18** | 33 → **18** | – → **10** |
| exam-ajhsme-start | 61 → **57** | 59 → **53** | 54 → **47** | – → **44** | 38 → **21** | 38 → **24** | 37 → **24** | – → **12** |
| exam-hmmt-start | 70 → **60** | 66 → **57** | 60 → **51** | – → **52** | 27 → **18** | 24 → **13** | 22 → **15** | – → **7** |
| exam-hmmt15-start | 75 → **70** | 71 → **65** | 67 → **60** | – → **58** | 20 → **13** | 35 → **20** | 30 → **19** | – → **6** |
| exam-pumac-start | 70 → **63** | 66 → **57** | 60 → **51** | – → **45** | 22 → **11** | 26 → **14** | 20 → **9** | – → **6** |
| exam-amc8-running | 56 → **56** | 44 → **44** | 33 → **33** | – → **35** | 20 → **20** | 15 → **15** | 13 → **13** | – → **5** |
| exam-amc10-running | 51 → **51** | 39 → **39** | 27 → **27** | – → **22** | 15 → **15** | 12 → **12** | 11 → **11** | – → **5** |
| exam-amc12-running | 47 → **47** | 34 → **34** | 22 → **22** | – → **19** | 10 → **10** | 10 → **10** | 9 → **9** | – → **5** |
| exam-aime-running | 61 → **61** | 52 → **51** | 44 → **44** | – → **30** | 25 → **24** | 24 → **24** | 22 → **22** | – → **7** |
| exam-usamo-running | 72 → **72** | 65 → **66** | 60 → **60** | – → **47** | 26 → **26** | 25 → **25** | 25 → **25** | – → **5** |
| exam-imo-running | 73 → **73** | 66 → **66** | 62 → **62** | – → **45** | 42 → **42** | 42 → **42** | 41 → **41** | – → **5** |
| exam-amc10-results | 48 → **52** | 38 → **43** | 31 → **36** | – → **21** | 10 → **10** | 13 → **13** | 12 → **12** | – → **10** |
| exam-amc10-rework | 57 → **55** | 46 → **44** | 37 → **34** | – → **20** | 21 → **16** | 22 → **16** | 19 → **13** | – → **5** |
| exam-amc10-skipped | 45 → **50** | 32 → **38** | 20 → **26** | – → **21** | 9 → **14** | 8 → **10** | 4 → **10** | – → **5** |
| exam-aime-results | 55 → **55** | 45 → **45** | 40 → **38** | – → **22** | 17 → **17** | 20 → **20** | 22 → **22** | – → **14** |
| exam-aime-rework | 63 → **60** | 53 → **50** | 47 → **44** | – → **28** | 29 → **23** | 28 → **22** | 27 → **20** | – → **7** |
| exam-aime-skipped | 68 → **70** | 60 → **62** | 54 → **56** | – → **46** | 26 → **25** | 25 → **24** | 24 → **23** | – → **9** |

### Index pages

Each cell: empty % of the first screen (fold) / worst empty block beside content, as % of one screen.

| Page | 1440 fold | 1280 fold | 1024 fold | 390 fold | 1440 block | 1280 block | 1024 block | 390 block |
|---|---|---|---|---|---|---|---|---|
| idx-404 | 86 → **80** | 83 → **75** | – → **70** | – → **53** | 12 → **16** | 15 → **21** | – → **21** | – → **8** |
| idx-home | 49 → **47** | 46 → **42** | 35 → **39** | – → **32** | 12 → **8** | 14 → **10** | 13 → **11** | – → **8** |
| idx-problems | 70 → **62** | 67 → **56** | 61 → **59** | – → **48** | 9 → **9** | 11 → **12** | 12 → **12** | – → **8** |
| idx-grid-amc8 | 67 → **67** | 60 → **59** | 54 → **52** | – → **46** | 21 → **13** | 27 → **17** | 29 → **18** | – → **14** |
| idx-grid-amc10 | 58 → **54** | 56 → **51** | 53 → **47** | – → **48** | 16 → **15** | 21 → **19** | 23 → **19** | – → **16** |
| idx-grid-amc12 | 58 → **54** | 56 → **51** | 53 → **47** | – → **48** | 16 → **15** | 21 → **19** | 23 → **19** | – → **16** |
| idx-grid-aime | 69 → **68** | 67 → **64** | 62 → **66** | – → **53** | 25 → **12** | 32 → **16** | 35 → **20** | – → **8** |
| idx-grid-usamo | 80 → **74** | 77 → **70** | 73 → **71** | – → **63** | 30 → **12** | 34 → **16** | 38 → **18** | – → **41** |
| idx-grid-usajmo | 80 → **74** | 76 → **70** | 73 → **71** | – → **62** | 13 → **12** | 16 → **16** | 18 → **24** | – → **34** |
| idx-grid-imo | 81 → **75** | 77 → **71** | 73 → **72** | – → **61** | 34 → **22** | 44 → **28** | 50 → **31** | – → **34** |
| idx-grid-ahsme | 56 → **53** | 54 → **50** | 51 → **45** | – → **46** | 25 → **13** | 32 → **17** | 34 → **18** | – → **16** |
| idx-grid-ajhsme | 58 → **58** | 56 → **52** | 52 → **46** | – → **46** | 13 → **19** | 16 → **24** | 17 → **26** | – → **12** |
| idx-grid-hmmt | 69 → **72** | 68 → **70** | 64 → **64** | – → **44** | 21 → **13** | 27 → **17** | 29 → **18** | – → **14** |
| idx-grid-pumac | 75 → **74** | 73 → **70** | 69 → **66** | – → **57** | 26 → **14** | 28 → **18** | 24 → **19** | – → **18** |
| idx-shuffle | 62 → **57** | 62 → **51** | 62 → **42** | – → **34** | 24 → **13** | 24 → **12** | 28 → **8** | – → **16** |
| idx-exams | 80 → **79** | 78 → **75** | 74 → **70** | – → **53** | 35 → **24** | 39 → **26** | 40 → **16** | – → **16** |
| idx-difficulty | 78 → **60** | 73 → **55** | 69 → **47** | – → **48** | 35 → **8** | 32 → **10** | 29 → **11** | – → **12** |
| idx-sources | 76 → **68** | 71 → **63** | 66 → **56** | – → **48** | 22 → **9** | 26 → **11** | 26 → **13** | – → **10** |
| idx-settings | 66 → **56** | 65 → **52** | 57 → **54** | – → **35** | 22 → **11** | 26 → **14** | 27 → **18** | – → **8** |
| idx-shuffle-filters | 32 → **39** | 26 → **36** | 22 → **29** | – → **16** | 23 → **10** | 33 → **12** | 28 → **10** | – → **16** |

### Largest empty block beside content, after (worst page per width)

- 1440: exam-imo-running 42%, exam-usamo-running 26%, exam-aime-skipped 25%, exam-aime-running 24%, idx-exams 24%
- 1280: exam-imo-running 42%, idx-grid-imo 28%, idx-exams 26%, exam-usamo-running 25%, exam-aime-skipped 24%
- 1024: exam-imo-running 41%, idx-grid-imo 31%, idx-grid-ajhsme 26%, exam-usamo-running 25%, exam-ajhsme-start 24%
- 390: idx-grid-usamo 41%, idx-grid-usajmo 34%, idx-grid-imo 34%, p-amc8-2006-10-unanswered 19%, p-amc8-2006-10-resolved 19%

- mean fold empty at 1440: 62.6% → 60.1% over 75 pages
- mean fold empty at 1280: 57.3% → 53.3% over 75 pages
- mean fold empty at 1024: 50.6% → 47.8% over 74 pages
- mean fold empty at 390: 24.9% → 27.5% over 11 pages
