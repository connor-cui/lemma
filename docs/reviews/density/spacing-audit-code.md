# Spacing and density audit (code level)

Read-only pass over `apps/web/src/styles/*.css`, the pages, components and islands, against the rules in
`reports/Diagnostic tests and page density.md` ("Density: few groups, full viewports, generous margins on
text") and `research_notes/Diagnostic tests and page density/whitespace_density.md`. Nothing was built or run.
Every number below is worked out from the CSS. The screenshot pass at the end should confirm each one before
anything changes. The diagnostic pages (`/diagnostic`, `/progress`, `diagnostic.css`) are left out because
they are being reworked.

The rules checked:

- **R1** few distinct groups and boxes
- **R2** on a problem page the statement, all choices and Submit sit in the first viewport
- **R3** gaps between groups are at least 2× the gaps inside them (8–12 inside, 24–32 between)
- **R4** reading column about 65ch
- **R5** one column below 840 px
- **R6** no large empty bands or fixed airy margins
- **R7** no cramped stacks

## How the cascade resolves

Load order (`layouts/Base.astro:16-25`): `tokens` → `base` → `components` → `m2` → `chrome` → `landing` →
`chat` → `density`. On a specificity tie, a later file wins, and media queries add no specificity. Rules
were often overridden in later files rather than fixed at the source. The ones that matter for density:

| Property | Where it is set (later wins) | What applies |
|---|---|---|
| Non-figure choice `min-height` | components.css:496 (56) → components.css:3639 `.choices:not(.choices-figures) .choice` (64) → m2.css:1719 (48, ≥1024) → density.css:393 (52, <640) | **52 phone / 64 tablet / 48 desktop.** The tablet value was never brought down. |
| Choice gap | components.css:485 (8) → m2.css:1716 (6, ≥1024) | 8 / 8 / 6 |
| Problem head `margin-bottom` | components.css:1007 (32) → 1034 (24, ≥1024) → 1046 (16, <640) | 16 / 32 / 24 |
| `main` top padding on /p and /shuffle | base.css:315 `--space-page-top` (32 / 48) → components.css:1030 (32, ≥1024) → 1042 (16, <640) | 16 / 32 / 32 |
| Answer block top | components.css:476 (24) → 1179 `.answer-inputs` (24, <1024) → m2.css:989 aside (24, ≥1024) | 24 everywhere |
| "About this problem" label | components.css:3866 → 4335 (`--space-section`) → density.css:389 (32, <640) → m2.css:1697 (16 in the desktop rail, specificity 0,5,1) | 32 / 48 / 16 |
| `.problem-after` top | components.css:1063 (`--space-section`) → 3862 (24) → m2.css:1693 (24, rail) → density.css:84 (48 + 24 padding, figure pages) | 24, or 72 on figure pages |
| Pager cards | components.css:1466, 3870; m2.css:1705, 2318; density.css:67, 1137 | Six definitions. Top margin is 48 on phone/tablet and 24 in the rail. |
| `--space-section` | tokens.css:131 (48) / 214 (64 at ≥1024) | Overridden back down to 48 or 32 in density.css:520, 666, 1030 and 1157, and in m2.css:1697 |

Dead code that makes the cascade harder to reason about: every problem layout has `is-stacked`
(`pages/p/[slug].astro:114-117`, `islands/Shuffler.tsx:620`). So all `.problem-layout:not(.is-stacked)` rules
never match: components.css:1307-1443 and 4026-4075. landing.css:154-165 (hide D/E, fade) is undone by
density.css:13-19. landing.css:266-293 and 451-456 style a difficulty band the landing no longer renders.
`.skip-link` is defined twice (base.css:276, chrome.css:6), and so are `.exam-card` min-height
(landing.css:342 = 120, landing.css:465 = 140) and `.settings-sub` (components.css:3957, 4390). Removing
these first makes every later change safer.

Shared geometry: the well is 1120 px (tokens.css:164) inside `.container` (base.css:294). The gutter is 16 px
below 640 and 32 from 640, and the column gap is 16 / 24 / 32 (≥1280). At 1280 and 1440 the content is the
same 1120 px wide, which is 78% of the width at 1440 and 58% at 1920. On /p from 1024 the statement column
is `calc(64ch + 8px)`, with `ch` taken from the container's 16 px Plex Sans (density.css:62), so about
622 px. That comes to roughly 66–70 characters per line of 19–20 px Source Serif, inside the 50–75 band,
so **R4 passes**. The rail is `minmax(18rem, 1fr)` with a 48 px gap: about 450 px at 1280 and 1440, and
290 px at 1024.

---

## Findings, ranked by impact

### 1. /shuffle on desktop: Submit is about 250 px below the fold (R2, R1)

Vertical budget at 1280×800 for a multiple-choice problem with a 6-line statement:

| Block | Source | px |
|---|---|---|
| Top bar | tokens.css:212 | 52 |
| `main` padding (`main:has(.problem-head)`; `.shuffle-head` carries `problem-head`) | components.css:1029-1031 | 32 |
| "Shuffle" h1 40/44 + lede (8 px gap, 21/32, wraps to 2 lines at 34rem) | m2.css:107-118, base.css:159-168 | 116 |
| page-head margin | m2.css:113-115 | 24 |
| Filters summary row | m2.css:131-141 | ~48 |
| `.shuffle-top` margin | m2.css:121-125 | 32 |
| Problem title + meta + margin | m2.css:226-249 | 76 |
| **Statement starts** | | **≈ 380** |
| Statement (4 lines + question block) | | ≈ 216 |
| **Attribution between the stem and the choices** (24 px top margin + 1–2 caption lines) | m2.css:252-254, Shuffler.tsx:681-683 | ≈ 48 |
| Answer top + "Your answer" legend | m2.css:989, components.css:480 | 24 + 32 |
| Five stacked choices | m2.css:1715-1723 | 264 |
| Submit row | density.css:1312 | 16 + 44 |
| **Submit bottom** | | **≈ 1,040** (fold 800; still below the fold at 1440×900) |

Two page headers, a filter bar and a problem header stack above the stem. The attribution then puts a
caption group between the stem and its choices. It duplicates the rail's "Source" row (Shuffler.tsx:733-736)
and pushes the decision unit apart.

Fix:

```css
/* density.css, append */
@media (min-width: 1024px) and (min-height: 480px) {
  /* One-line page head: the lede sits beside the H1 in UI size. */
  .shuffle-page .page-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--sp-4);
    margin-bottom: var(--sp-4);
  }
  .shuffle-page .page-head > .shuffle-lede {
    margin: 0;
    max-width: none;
    font-size: var(--fs-ui);
    line-height: var(--lh-ui);
  }
  .shuffler > .shuffle-top { margin-bottom: var(--sp-5); }
}
```

Then, in `islands/Shuffler.tsx:681-683`, move the `.shuffle-attribution` block out of `.problem-main` so it
comes after the `.problem-aside` div (a sibling inside `<article>`, column 1). It then reads under the answer,
as on /p phones. Finding 2 (choice row) applies here too, because the shuffler lifts its inputs from the /p
HTML (`Shuffler.tsx:140-144`). With all three changes, Submit bottom is about 1,040 → about 600 px at
1280×800.

### 2. Short multiple-choice answers stack as five full-width rows (R2, R6, R7)

Most AMC choices are 1–8 characters, yet each one is a full-column card. At 622 px wide that leaves about
90% of every row empty.

| Width | Rule | Choices block |
|---|---|---|
| Phone | density.css:393-396 (52) + components.css:485 (gap 8) | 5×52 + 4×8 = **292** |
| Tablet | components.css:3639-3641 (64) + gap 8 | 5×64 + 4×8 = **352** |
| Desktop | m2.css:1715-1723 (48, gap 6) | 5×48 + 4×6 = **264** |

The landing card already solves this with one row of five from 640 px and 3 + 2 on phones
(density.css:7-50).

Problem-page budget at 1280×800 (MC, no figure). The stem starts at 52 + 32 + head ≈ 92 + 24 = **≈ 200 px**,
and Submit bottom = 200 + S + 24 + 32 + 264 + 16 + 44 = **584 + S**. So any statement taller than about
216 px (about 5½ lines at 32 px line height) pushes Submit below the fold. At 1024×768 the limit is
S ≤ 184 px.

Fix, in markup and CSS:

- `pages/p/[slug].astro`, near line 96: add
  `const choiceRow = kind === 'mc5' && choiceFigures.size === 0 && baseChoices.every((c) => speakableText(c.html).length <= 12 && !/<table|katex-display/.test(c.html));`
  then render `<ul class={choiceFigures.size > 0 ? 'choices choices-figures' : choiceRow ? 'choices choices-row' : 'choices'}>`
  at line 199. Problems without text get `html: ''`, so they qualify automatically.
- `islands/Shuffler.tsx:159`: `class="choices choices-bare choices-row"`. Bare A–E rows are now five
  full-width rows holding a single letter each.

```css
/* density.css, append (it beats m2.css:1100 and m2.css:1719 on ties because it loads last) */
.choices.choices-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-2);
}
@media (min-width: 640px) {
  .choices.choices-row { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}
.problem-layout .choices.choices-row .choice,
.problem-layout.is-stacked .choices.choices-row .choice {
  min-height: 48px;
  padding: var(--sp-2);
  gap: var(--sp-2);
}
/* Tiles are too narrow for the "Correct" / "Your answer" word; the letter disc already turns ✓ / ✕
   (same as the landing card, density.css:24-34). */
.choices.choices-row .choice-mark {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
  overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
}
```

This saves 216 px on desktop, 304 on tablet (one row of 48) and 188 on phone (3 + 2). Targets stay ≥ 48 px
tall and ≥ 64 px wide on a 320 px screen. Check the arrow-key order and the focus ring on the
`li.is-answer` tile (screenshot list).

### 3. `--space-section` is 64 px on desktop and is patched back down in six places (R3, R6)

tokens.css:214 sets the section gap to 64 from 1024. density.css then resets it to 48 for doc headings
(1157-1159) and settings groups (1030), to 0 for the question list (520-522) and to 32 under the score card
(666), and m2.css:1697 resets it to 16 in the rail. Where it still applies, it makes the airiest gaps on the
site:

- footer top, chrome.css:231 (64)
- /exams contest sections, m2.css:1461 (64 × about 19 contests)
- the exams index column gap, m2.css:1415
- the base `h2` default, base.css:71
- `.qp-day`, m2.css:1151
- `.results > .score-card`, components.css:4107

The research gives 24–32 px between groups. 48 already keeps a ≥3× ratio over the 8–16 px inside groups.

Fix: delete tokens.css:214 (`--space-section: var(--sp-8);`) so it stays at 48 at every width, then remove
the one-offs that only existed to undo it: density.css:1029-1031 and 1156-1160. The 64 → 48 change
reaches every consumer listed above. On /exams at 1440 this alone cuts about 300 px. Finding 9 takes it
further.

### 4. End-of-page bands: footer padding, landing 128 px, and last-child margins (R6)

- The footer is `padding: 32px 0 48px` (chrome.css:233). It adds up to about 236 px on desktop (64 margin +
  32 + 44 links row + 16 + 2 caption lines + 48) and about 376 px on a phone. Proposal:
  `padding: var(--sp-5) 0 var(--sp-6);` (24 / 32).
- The landing's footer gap is 128 px from 1280 (landing.css:299-304). The NN/g "false floor" finding warns
  against exactly this kind of empty band. Delete the rule.
- `main` is a flex item (base.css:26-29, 313-317), so a last child's bottom margin does **not** collapse
  into the footer margin:
  - `/problems` ends on `.finder-years { margin: 48px 0 }` (m2.css:2168-2171): **48 + 64 = 112 px** of
    empty space above the footer.
  - `/problems/<contest>` ends on `.browse-others { margin: 48px 0 }` (m2.css:1981-1983): also 112.
  - Settings ends on `.settings-note` with `.doc p` at 0.75em (components.css:3288).

  Fix: `.finder-years, .browse-others { margin-bottom: 0; }`, and as a general guard
  `main > .container > :last-child { margin-bottom: 0; }`.

### 5. Tablet choices are 64 px tall (R7, inconsistent scale)

components.css:3639-3641 (CMPR-10, "one height for every card") forces a 64 px minimum, but only on
640–1023: phones get 52 and desktop 48. A one-line answer at 18/28 with 12 px padding needs 52 px. Equal
heights don't need a fixed minimum:

```css
/* components.css:3639: replace min-height: 64px */
.choices:not(.choices-figures) { grid-auto-rows: 1fr; }   /* every card in a set as tall as the tallest */
.choices:not(.choices-figures) .choice { min-height: 52px; }
```

This saves 60 px on tablet. Long choices that don't qualify for the row in finding 2 keep equal heights.

### 6. Topics appear twice on /p (R1)

The head meta line (components.css:1021-1024, `[slug].astro:157`) lists the topics. The "About this problem"
facts list them again as tag chips (`[slug].astro:296-303`). On desktop both are in view at once: one under
the title and one in the rail. Phones already hide the meta line (components.css:1057-1059). Proposal:

```css
/* density.css: hide the head meta on /p at every width (the shuffler's own meta line is kept) */
.problem-head:not(.shuffle-head) .problem-meta { display: none; }
```

This saves 28 px above the stem on tablet and desktop and removes one text group.

### 7. The question gap equals the stem-to-answer gap (R3)

Statement paragraphs are 16 px apart (components.css:273). The question paragraph gets 24 px
(components.css:276-279). The whole answer block also starts 24 px below (m2.css:989 on desktop,
components.css:1179 below 1024). So the gap that separates two groups is no larger than a gap inside the
stem (ratio 1.0, against the 2× target).

```css
/* components.css:277 */
.statement > p:last-child { margin-top: var(--sp-4); }            /* 24 → 16, same as other paragraphs */
/* m2.css:989 and components.css:1180 */
.problem-layout.is-stacked > .problem-aside { margin-top: var(--sp-6); }   /* 24 → 32 */
.problem-aside .answer-inputs { margin-top: var(--sp-6); }                 /* 24 → 32, below 1024 */
```

The net height change is 0 px. The ratio between groups becomes 32 / 16 = 2.

### 8. The solved state is one uniform 0–16 px stack from the banner to the end of the solution (R3, R7)

Once a problem is resolved and its solution is open, these items run at nearly the same spacing:

| Item | Gap | Source |
|---|---|---|
| Choices → result banner | 16 | components.css:1261 |
| Banner padding | 12/16 | components.css:1266 |
| `.result-panel` | 16 | components.css:1164 |
| Techniques | 12 | components.css:1168 |
| AoPS link | 12 | components.css:1168 |
| "Show solution" `.btn` | **0** (a button, not a `p`) | — |
| `.solution-body` | 12 | components.css:982 |
| "SOLUTION" overline | 12 | components.css:990 |
| Paragraphs inside the solution | 12 | density.css:1242-1244 (statement paragraphs are 16) |
| Credit | 16 | — |
| "Try this problem again" | 12 | — |

The solution is a new reading group, but it is spaced like a list item, and its paragraphs are tighter than
the statement's.

```css
/* density.css, append */
.result-panel > .btn { margin-top: var(--sp-3); }
.result-panel > .solution-body {
  margin-top: var(--sp-6);
  padding-top: var(--sp-5);
  border-top: 1px solid var(--line);
}
.solution-body .solution-text :is(p, ul, ol, blockquote, div) { margin: var(--sp-4) 0 0; } /* 12 → 16 */
.result-panel > .solution-body + p { margin-top: var(--sp-6); }  /* "Try again" one group gap away */
```

`LazySolution` renders the panel directly (`islands/solution/lazy.tsx:10-17`), so `.solution-body` is a
direct child of `.result-panel`. The same fix covers proof pages, where `.solution-toggle` is used
(density.css:1285-1288). There, set `.solution-toggle .solution-body { margin-top: var(--sp-5); }`.

### 9. /exams: about 19 contest gaps of 64 px, and boxes inside the rail (R6, R1)

- `.exams-index-table .exams-contest { margin-top: var(--space-section) }` (m2.css:1460-1463) puts 64 px
  above each contest (48 after finding 3). The heading has 8 px under it (m2.css:1470-1472), and rows inside
  are 2–4 px apart. A 32 px gap still gives a 4× ratio. Proposal: `margin-top: var(--sp-6)`. This saves
  about 600 px of the 8,328 px page at 1440.
- On the idle exam page, the rail holds 25 boxed navigator tiles (density.css:479-490: `--surface` fill with
  a 1 px `--line-strong` inset), plus the start card, the reading line and the topics table. That is the most
  boxes in one column anywhere on the site. Proposal: `.exam-nav-grid a { background: transparent;
  box-shadow: inset 0 0 0 1px var(--line); }`, or no edge with a hover fill. Targets stay 40 px.

### 10. Landing: 64 px bands on phones, 96 on desktop, and busy exam cards in the closing band (R6, R1)

- `--space-landing` is 64 px on phones and tablets (tokens.css:132) and 96 from 1024 (tokens.css:215),
  between three bands whose inner gaps are 8–24. On a 390×844 phone, 64 px is 8% of the screen per band.
  Proposal: tokens.css:132 → `var(--sp-7)` (48) and tokens.css:215 → `var(--sp-8)` (64).
- Closing-band exam cards (`components/ExamCard.astro` with `showContest`) have five text lines each:
  overline, title, meta, blurb and "Problems on screen", all 4 px apart (landing.css:340), with a 140 px
  minimum (landing.css:463-466). The blurb and "on screen" line are the same on every newest card. On a
  phone the four cards stack to about 690 px.

  ```css
  /* density.css, append */
  .landing-close-exams :is(.exam-card-blurb, .exam-card-text) { display: none; }
  .landing-close-exams .exam-card { min-height: 0; }
  @media (max-width: 639px) {
    .landing-close-exams > li:nth-child(n + 3) { display: none; }   /* two newest on a phone */
  }
  ```

  Also delete landing.css:342 (the first `min-height: 120px`; line 465 overrides it).
- Hero on desktop: the three calls to action in six columns (about 544 px at 1280–1440) are about 664 px
  wide with the long diagnostic label, so they wrap to two rows (100 px instead of 44). The screenshot pass
  should check this. If they wrap, show `.btn-label-short` up to 1279 px too, or move "Shuffle problems ›"
  into the `.landing-proof` line.

### 11. Settings on desktop: an 80 px gap under the lede (R3, R6)

`.doc.settings` is a grid from 1024 (density.css:1018-1023), and grid items don't collapse margins. So the
lede's 32 px (components.css:3278-3280) adds to the group's 48 px (density.css:1029-1031): **80 px**, against
48 on phone and tablet. The Appearance card holds one row next to the much taller Local data card
(align-items: start), which leaves an empty block of roughly 150 × 544 px under Appearance.

```css
@media (min-width: 1024px) {
  .doc.settings > .lede { margin-bottom: 0; }                     /* 80 → 48 */
  .doc.settings { align-items: stretch; }
  .doc.settings > .settings-group:not(#move) { display: flex; flex-direction: column; }
  .doc.settings > .settings-group:not(#move) > .card { flex: 1 1 auto; }   /* cards share one height */
}
```

### 12. Ask Lemma: messages are as close as paragraphs inside a message (R3)

`.chat-log { gap: var(--sp-3) }` (chat.css:192) and `.chat-reply p, ul, ol { margin: 0 0 var(--sp-3) }`
(chat.css:257-261) are both 12 px. Tutor replies have no bubble (chat.css:245-247), so two replies in a row
read as one. Proposal: chat.css:192 → `gap: var(--sp-5);` (24, a 2× ratio). The panel chrome (head
8/16 px, form 12/16 px, note 8/16) is fine.

### 13. Problem rail: inner gaps equal the gaps between groups (R3, R1)

The desktop rail (m2.css:1686-1695, density.css:1137-1143) has three groups: "About this problem"
(attribution, facts, curve, link), Previous/Next, and "More like this". Inside "About", facts → curve is
24 px (components.css:1070-1072). Between groups it is also 24 (pager cards and similar, density.css:1137-1143).

On phone and tablet the same blocks run 24 / 32 / 24 / **48** / 32:

- `.problem-after` top, components.css:3862: 24
- "About" label, density.css:389: 32
- curve, components.css:1071: 24
- pager cards, components.css:1470: 48
- similar, density.css:229: 32

```css
/* density.css, append */
.problem-after .facts + .curve { margin-top: var(--sp-4); }        /* inside a group: 16 */
.problem-after .pager-cards,
.problem-after > .similar { margin-top: var(--sp-6); }             /* between groups: 32 */
@media (min-width: 1024px) and (min-height: 480px) {
  .container:has(> .problem-layout.is-stacked) > .problem-after .facts + .curve { margin-top: var(--sp-4); }
  .container:has(> .problem-layout.is-stacked) > .problem-after :is(.pager-cards, .similar) { margin-top: var(--sp-6); }
}
```

After finding 6 the rail keeps the Topics chips. If it still looks busy, show the topics there as one
`·`-separated line, as in the shuffler rail (Shuffler.tsx:729-731), instead of boxed tags.

### 14. /problems finder at 1024–1279: the first result sits about 480 px down, rows are 72 px (R2-like, list rule)

The side rail starts only at 1280 (density.css:839-883). From 1024 to 1279 the search, contest chips,
filters and count bar all stack above the list. At 1024×768, about four rows are visible. Rows are
12 + 2×24 + 12 = 72 px (m2.css:2095-2104, 2119-2135). The research target for desktop lists is 40–48 px rows
with a one-line snippet, or 64–80 px cards.

Proposal: change density.css:839 to `@media (min-width: 1024px)` with
`grid-template-columns: minmax(0, 1fr) 16rem; column-gap: var(--sp-5);`, and from 1024 set
`.frow { padding-block: var(--sp-2); }` (72 → 64).

### 15. Smaller items

- **Keyboard hint line under Submit** (components.css:1292-1295, AnswerBox.tsx:930): one more text group,
  16 px under the decision unit on every unanswered MC page with a fine pointer. Either set it in the answer
  row (`grid-column: 2; justify-self: end; margin-top: var(--sp-4)` in the density.css:1113 grid), or leave
  it out of the first viewport. That saves 36 px.
- **404 and offline** `.doc.is-short { padding-top: calc(96px - 48px) }` (components.css:3358-3362) puts the
  content 148 px below the top bar on a page with little content. Delete it, since the sticky footer already
  fills the screen.
- **Breakpoints vs R5.** Panes split at 1024 (problem rail, exam rail, doc split, contest grid), 1280
  (finder) and 840 (chat panel, split exam, review notes, `.hub-top`). The research suggests a supporting
  pane from 840. For problem pages, 1024 is correct: 64ch + 18rem + 48 px needs about 958 px. Leave it, but
  document it. 640–1023 is one column, so R5 holds.
- **1920 px wide:** the 1120 px well leaves 42% of the width empty, and the research caps the container
  around 1440–1600. Optional: `@media (min-width: 1600px) { :root { --well: 1280px; } }`. Because the rail is
  `1fr`, only the rails and card grids grow, and the reading column stays at 64ch.
- **Figure pages, desktop:** the "About this problem" band (density.css:78-91) sits 48 px + 24 px padding +
  a rule below the answer. That is the right size for a gap between major groups, so no change.
- **/about/difficulty** (density.css:981-1005, 1156-1160): 48 px between h2 sections, 0.75em between
  paragraphs, text | sticky curve. This page meets every rule. After finding 3, density.css:1156-1160 can go.
- **/about/sources:** the lede's 32 px collapses with `.doc-sections` 48 → 48 (block flow). Fine.

---

## Per-page rhythm summary (current values)

Values are inside / between groups in px. The "worst" column names the rule in the most trouble.

| Page | Phone 390 | Tablet 768 | Desktop 1280/1440 | Worst |
|---|---|---|---|---|
| Header / nav | bar 48; links 44 tall, 12 px padding (4 px under 400 px) | 48 | 52 | OK |
| Footer | 48 + 32 + … + 48 ≈ 376 tall | ≈ 300 | 64 + 32 + … + 48 ≈ 236 (+64 on the landing) | R6 (§3, §4) |
| Landing | bands 64; hero gap 32; cards 24 | bands 64 | hero starts 64 below the bar; bands 96; footer 128 | R6, R1 (§10) |
| /shuffle | stem ≈ 300 down; bar sticky | stem ≈ 330 | stem ≈ 380, Submit ≈ 1,040 | R2 (§1) |
| /p MC | stem 144; choices 292; bar sticky | stem 208; choices 352 | stem 200; Submit 584 + S | R2, R3 (§2, §5–7) |
| /p AIME | stem 144; field block ≈ 140 | stem 208 | field, Submit and Show answer on one row; "More like this" 48 below | OK after §6–7 |
| /p figure | figure under its sentence | same | figure floats beside the text; band 72 below | OK |
| /p solved + solution | 12–16 stack | same | same | R3, R7 (§8) |
| Rail ("About", pager, similar) | 24/32/24/48/32 | same | 16/24/24/24 | R3 (§13) |
| /exams | contests 48 apart | 48 | 64 apart; rows 4 a line | R6 (§3, §9) |
| Exam page (idle) | head 24 above the list; items 16 + rule + 16 | same | sticky rail: card, line, 25 tiles, table | R1 (§9) |
| /problems | rows 72 | rows 72 | no rail until 1280; then rail at 18rem | §14 |
| /problems/<contest> | ends 112 above the footer | same | same | R6 (§4) |
| /about/difficulty, /about/sources | h2 48 | 48 | 48 / 0.75em | OK |
| /settings | groups 48 | 48 | 80 under the lede; ragged cards | R3, R6 (§11) |
| 404 | — | — | +48 top padding | minor (§15) |
| Ask Lemma | log gap 12 = paragraph gap 12 | side panel from 840 | 440 px panel | R3 (§12) |

## Suggested order of changes

1. Delete the dead `:not(.is-stacked)` and landing rules (no visual change; makes the rest safe).
2. Token changes: §3 `--space-section` and §10 `--space-landing`.
3. §2 choice row (markup + CSS), §5 tablet choice height, §6 meta line, §7 stem gap.
4. §1 shuffle head and attribution move.
5. §4 footer and last-child margins, §8 solution stack, §13 rail, §11 settings, §12 chat.
6. §9, §14, §15.

---

## Screenshot checklist

Viewports:

- **P** = 390×844
- **T** = 768×1024
- **D1** = 1024×768
- **D2** = 1280×800
- **D3** = 1440×900
- **W** = 1920×1080

Light theme unless noted. Measure with
`el.getBoundingClientRect()` in the page. Useful one-liners:

- `document.querySelector('.btn-submit').getBoundingClientRect().bottom`
- `document.querySelector('.problem-main .statement').getBoundingClientRect().top`
- `[...document.querySelectorAll('.choices .choice')].map(e => e.offsetHeight)`
- `getComputedStyle(el).marginTop`

| # | URL | Viewports | State | Confirms |
|---|---|---|---|---|
| 1 | `/shuffle` | D2, D3, D1, P | first problem loaded; then Filters open | §1: statement top ≈ 380 and Submit bottom > 800 at D2; attribution between stem and choices |
| 2 | `/shuffle` with a problem that has no text (pick one via Filters: AJHSME 1985) | D2, P | unanswered | §2: bare A–E as five full-width rows |
| 3 | `/p/amc10-2000-17` (short MC, no figure) | P, T, D1, D2, D3 | unanswered | §2, §5–7: choice heights 52/64/48; Submit bottom; topics shown twice (head + rail) at T/D |
| 4 | `/p/amc10-2000-1` (long MC statement) | D1, D2, D3 | unanswered | §2: Submit below the fold at D1/D2 |
| 5 | `/p/amc12-2020a-14` | D2, D3 | unanswered | the earlier density reference page; compare Submit y |
| 6 | `/p/amc10-2000-17` | D2, P | answered wrong twice, then "Show solution" confirmed (or right answer, then "Show solution") | §8: gaps banner → panel → solution → "Try again"; solution paragraph gap 12 vs statement 16 |
| 7 | `/p/o-0001` (original, figure, Hint) | D2, D3, P | unanswered; then Hint ×2; then resolved with "Show our solution" | §8 with hints; Hint row 24 below Submit; figure float |
| 8 | `/p/amc10-2000-5` (statement figure, raster) | D1, D2, D3, T | unanswered | figure float and the 72 px band below (§15, no change expected) |
| 9 | `/p/amc8-2006-10` and `/p/o-0005` (figure choices) | D1, D2, P | unanswered | figure tiles 5 across at ≥1024, unchanged by §2 |
| 10 | `/p/aime-1983-1` (AIME, no figure) | P, T, D2 | unanswered; then a wrong answer | AIME row; "More like this" 48 below; §7 gaps |
| 11 | `/p/aime-1983-4` (AIME, figure) | D2, D3 | unanswered | float + AIME row in the fold |
| 12 | `/p/usamo-1972-1` (proof) | P, D2 | unanswered; then solution open | proof chips; `.solution-toggle` spacing (§8) |
| 13 | rail on `/p/amc10-2000-17` | D1, D2, D3 | scrolled to the top | §13: facts → curve 24, pager 24, similar 24; count boxes in the rail |
| 14 | phone "About" block on `/p/amc10-2000-17` | P, T | scrolled to the end | §13: 24/32/24/48/32 sequence; §4 footer height |
| 15 | `/` | P, T, D2, D3, W | as loaded, and after answering the card | §10: band gaps 64/96, hero CTA wrap at D2/D3, closing-band card height, 128 px before the footer at D2+; phone answer bar inside the card |
| 16 | `/exams` | P, D2, D3 | as loaded | §3/§9: 64 px contest gaps at D; total page height (8,328 at D3 before) |
| 17 | `/exams/amc10/2023a` | D2, D3, P | idle; then "Start" timed; then results | §9: rail box count (25 tiles); head → list 24 |
| 18 | `/exams/hmmt/1998-february-algebra` | D2, P | idle; one problem solved with its solution open | inline round 24 + rule + 24; stacked solution at reading width |
| 19 | `/exams/aime/1983` | D2 | idle | rail with a 15-tile navigator |
| 20 | `/problems` | D1, D2, D3, P | as loaded; then `?saved=1` | §14: first-row y at D1, row height 72; §4: 112 px above the footer |
| 21 | `/problems/amc10` and `/problems/usamo` | D2, P | as loaded | §4: browse-others 112 px above the footer; olympiad cards on a phone (known 34–41% empty) |
| 22 | `/about/difficulty`, `/about/sources` | P, D2 | as loaded | §15: no change expected |
| 23 | `/settings` | P, T, D2, D3 | as loaded | §11: 80 px lede → cards at D, ragged Appearance card |
| 24 | `/no-such-page` (404) | D2, D3, P | — | §15: content top 148 at D |
| 25 | Ask Lemma on `/p/amc10-2000-17` | P, D2 | panel open; two exchanges if `/api/ask` is configured, otherwise the empty state | §12: 12 px between messages = 12 px between paragraphs; launcher overlapping choice E / rail bottom at P and D2 |
| 26 | top bar on `/` and `/p/amc10-2000-17` | 360×780, P | — | nav at under 400 px (4 px link padding) still one row, no sideways scroll |
| 27 | dark theme: `/p/amc10-2000-17`, `/settings` | D2 | `data-theme="dark"` | `--card-edge` borders raise the box count in dark (R1); same spacing |

After the fixes, re-run the same list. Pass marks: row 1 Submit bottom ≤ 800 at D2; row 3 Submit bottom ≤ 800
at D1 for statements up to 8 lines; no gap ratio under 2 in rows 6, 13 and 14; rows 15, 16, 20 and 21 have no
empty band over 96 px above the footer.
