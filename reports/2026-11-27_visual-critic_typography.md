# Visual critique: typography (live site, 2026-11-27)

Lens: typography only (faces, sizes, weights, line length, hierarchy, numerals, math next to text, label
casing, wrapping and orphans). Site judged: https://lemma.math-prep.workers.dev, the deploy from today with
sentence-case labels. Driven headless (Playwright on Edge) at 375×812, 768×1024 and 1280×800, light and dark
(`prefers-color-scheme` emulation), with screenshots at the top, middle and bottom of every route. States
covered: home specimen (wrong, second wrong, solution), problem page (wrong, retry, revealed, solution, Ask
Lemma open and answering), timed AMC 10 exam (running, flagged, submit dialog, graded with pacing), untimed
AIME (free answer fields), bank (/problems search, /problems/amc10 map), shuffle, minis (practice mini run to
results, leaderboard; no name entered), diagnostic (start, several questions, "I don't know", an AIME-format
item), progress, settings, both about pages, 404.

Screenshots: `reports/2026-11-27_visual-critic_shots/typography/` (named
`<page>_<viewport>_<theme>_<top|mid|bot>.png` for static pages, `<state>_<viewport>_<theme>.png` for driven
states). Computed styles and real font use were read with `getComputedStyle` and the Chrome DevTools
`CSS.getPlatformFontsForNode` call.

---

## 1. Verdict: 7 / 10

The foundation is good and deliberate. There are two well-paired faces: IBM Plex Sans for the interface and
Source Serif 4 for statements and titles. Statements run at 18 to 20 px on 28 to 32 px leading, with a 62 to 65
character measure on exam and problem pages. KaTeX is tuned to 1.1 em, so its x-height matches the serif
almost exactly. Numerals are tabular wherever data lines up, and nothing is set in 700 or italic UI. That puts
it ahead of most contest-prep sites.

What holds it back is execution at the edges:
- Critical feedback is truncated on phones, and the mini timer wraps inside a number.
- Inline math lets the following punctuation fall to the next line.
- Several key glyphs (✕ ✓ ✗ → ← ≈) are not in the self-hosted font subset, so they fall back to Segoe UI or
  the platform equivalent.
- Ledes, section headings, problem titles, scores and timers use a different size or face from page to page.

None of these is hard to fix. Together they make the site feel assembled rather than designed.

---

## 2. Findings, worst first

Severity: **High**, **Med** or **Low**. "Fix" names the selector and the value.

### TYPO-01 (High): phone feedback line is truncated with an ellipsis
- **Where:** /p/amc10-2025a-10 and every MC problem page, shuffle and the home specimen; 375 (and anything
  under 1024 px); light and dark; mid-scroll, in the sticky answer bar after a wrong answer.
  Screenshot: `prob_wrong1_p375_dark.png`.
- **What:** the result line reads `✕ Not (A). One tr…`. The rule
  `.answer-bar .result-line { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }`
  (components.css ~1198) clips the most important sentence on the page. The box is 131 px wide at 15 px, which
  fits about 18 characters. "One try left." is the information a student needs, and it is the part that gets
  cut.
- **Fix (pick one):**
  - Let it wrap to 2 lines:
    `.answer-bar .result-line { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: var(--lh-small); font-size: var(--fs-small); }`
  - Or keep one row and shorten the bar copy to fit 18 characters: `✕ Not (A) · 1 try left` (21; drop the ✕
    and let colour plus the tile mark carry it). Keep the long sentence in the region below the bar, which
    already says "One more answer, then the answer is shown."

### TYPO-02 (High): the mini clock wraps inside the number
- **Where:** /mini → Practice mini, 375, light and dark, top of the run, in the sticky mini bar.
  Screenshot: `minirun_top_p375_light.png`.
- **What:** the clock renders as `14:5` over `8`, and the title as `AMC 10 ·` over `Practice mini`.
  `.mini-clock` (mini.css:249) is IBM Plex Mono 17 px with `min-width: 4.5ch` but no `white-space: nowrap`. The
  grid squeezes it to 46 px, so a timer meant to be read at a glance breaks across two lines.
  `.mini-bar-count` also wraps to `0 of 5` over `answered`.
- **Fix:**
  - `.mini-clock { white-space: nowrap; flex: none; min-width: 5ch; }`
  - `.mini-bar-count { white-space: nowrap; }`
  - On phones, drop the word "answered" (`0/5`) or move the count to the second row the comment promises.
  - Also see TYPO-06: set the clock in the same face as the exam timer.

### TYPO-03 (High): punctuation after inline math starts a new line
- **Where:** statements on every exam and problem page at every width. Measured with a script that checks
  whether the first punctuation character after a `.katex` sits on a new line:
  - 2025 AMC 10A: 4 cases at 375, 1 at 768, 2 at 1280;
  - 2024 AMC 12A: 2 cases at each width;
  - 2025 AIME I: 3 cases at 375 and 1 at 768 and 1280;
  - /p/amc10-2025a-10: 1 case at 1280.

  Screenshots: `prob_d1280_light_top.png` (a line that starts with ". A smaller semicircle…") and
  `exam10_d1280_light_mid.png`.
- **What:** KaTeX's inline box ends, and the text node that starts with `.`, `,`, `?` or `)` is allowed to break
  before it. A line that begins with a full stop is the clearest sign of untuned typesetting, and it lands in
  the problem text itself.
- **Fix:** at build time, where the statement HTML is assembled, wrap each inline `.katex` together with any
  directly following punctuation run (`[.,;:?!)]+`) in `<span class="mx">…</span>`, then add
  `.statement .mx, .qp-choice .mx, .choice-text .mx { white-space: nowrap; }`. This is static markup and
  static CSS, so it needs no runtime script and doesn't affect the CSP. The same applies to the solution body.

### TYPO-04 (Med): UI symbols fall back to Segoe UI or Segoe UI Symbol
- **Where:** every page with feedback, navigation arrows or difficulty. DevTools platform-font check on
  Windows:
  - `.result-line` "✕ Not (A)…" uses **Segoe UI Symbol** for ✕;
  - `.dbadge-text` "D ≈ 2.0" uses **Segoe UI** for ≈;
  - `.q-next-big` "Next question →" and `.q-arrow` "←" use **Segoe UI Semibold**;
  - ✓ in result strips, ✗ in `.mini-mark`, and π and ∈ in bank snippets also fall back.

  Screenshots: `examresult_top_d1280_light.png`, `miniresult_top_d1280_light.png`.
- **What:** the @fontsource *latin* subset covers U+2000–206F and only U+2191 and U+2193 among the arrows. It
  has no ←, →, ≈, ✓, ✕ or ✗. On Mac these render in SF or Apple Symbols, on Android in Roboto or Noto. Their
  weight and size vary by platform, and they don't match Plex's stroke. The ✕/✗ pair even uses two different
  crosses: `✕` in feedback and `✗` in mini results.
- **Fix (pick one):**
  - Ship a tiny extra `@font-face` for "IBM Plex Sans" (the same family name, so the browser picks it up
    automatically), subset from the full OFL Plex Sans with pyftsubset to
    `U+2190-2193,U+2248,U+2713,U+2715,U+00D7,U+03C0`. That is about 2 KB per weight; ship 400 and 600 and keep
    `font-display: swap`.
  - Or replace the glyphs with the inline SVG icons the site already uses for the flag and bookmark.

  Either way, pick one cross: `✕` everywhere, so change `.mini-mark` to match.

### TYPO-05 (Med): five different lede treatments under the page H1
- **Where:** every page head, at 1280 light, top. Measured:

  | Page | Under-H1 text | Size / line-height | Colour |
  |---|---|---|---|
  | /exams, /problems, /problems/amc10, /mini, /diagnostic, /progress | `.t-lede` / `.lede` | 21/32 | ink-2 |
  | /settings, /about/difficulty, /about/sources | `.lede` | **17/26** | ink-2 |
  | /shuffle | `.shuffle-lede` | **15/20**, on the H1's baseline | ink-2 |
  | /exams/… exam pages | `.exam-meta` | 14/20 | ink-2 |
  | 404 | `.t-prose` | 17/26 | **ink** |

- **What:** on the doc pages the lede class is defeated by specificity. `.doc :is(p, li, dd) { font-size: var(--fs-prose) }`
  (components.css ~3142, specificity 0-1-1) beats `.lede` (0-1-0). The about pages and Settings look like a
  different site. Shuffle's lede beside the H1 (density.css:1453) is a one-off pattern.
- **Fix:**
  - `.doc > .lede { font-size: var(--fs-lede); line-height: var(--lh-lede); max-width: 34rem; }`
  - 404: change the `<p class="t-prose">` under the H1 to `class="lede"`.
  - Shuffle: drop the inline variant in density.css:1453 and let the lede sit under the H1 like every other
    page. If vertical room is the concern, use `.exam-meta` styling (14/20, ink-2) under the H1 instead.
  - Give every `.t-lede` the same measure, `max-width: 34rem` (about 52 characters at 21 px). /diagnostic and
    /progress currently run 72 characters at 21 px and leave a one- or two-word last line ("you're ready.",
    "a leaderboard.").

### TYPO-06 (Med): the same object is set differently from page to page
- **Where:** cross-page, 1280 and 375, both themes.
  - **Problem title:** /p uses an h1 `.problem-title` in Source Serif 4, 24/600. /shuffle uses an h2
    `.problem-title` in **IBM Plex Sans** 24/600 (`shuffle_d1280_light_top.png`). The `h1` rule supplies the
    serif and the h2 doesn't get it.
  - **Score:** exam results use `.t-score` in IBM Plex Sans 72/600 ("37.5"). Mini results use `.mini-score` in
    **Source Serif 4** 56/600 ("0/5"), with the "/5" at 21 px grey (mini.css:137).
  - **Timer:** the exam `.sheet-timer` is Plex Sans 19/600. `.mini-clock` is **Plex Mono** 17/400, and Mono's
    wide colon gives "14 : 58".
  - **Section headings:** top-level h2s on content pages are 24 px (about pages, /progress "Every problem, by
    year", /diagnostic), 19 px (/exams "Questions", /progress "No diagnostics yet", /problems "Browse by
    year"), or 13 px overlines (Settings "Appearance", "Local data"). Card titles are serif on /mini ("AMC 10: 5
    problems in 15 minutes") and sans everywhere else, including the leaderboard card next to it.
- **Fix:**
  - `.problem-title { font-family: var(--font-statement); }` (components.css:1013).
  - `.mini-score { font-family: var(--font-ui); font-variant-numeric: tabular-nums; }`. Keep 56 px as the
    "small score".
  - `.mini-clock { font-family: var(--font-ui); font-weight: 600; font-size: var(--fs-h3); font-variant-numeric: tabular-nums; }`.
    That matches `.sheet-timer`, and Plex Sans with `tnum` already gives stable digits.
  - Adopt the heading rule in §3: section h2 = `--fs-h2` (24 px desktop), card title = `--fs-h3` (19 px) sans,
    group label = overline. Change the /mini card title `.mini-card h2` (the "AMC 10: 5 problems…" heading) to
    sans `--fs-h3`. Serif stays reserved for H1, display and the problem title.

### TYPO-07 (Med): math in bank snippets is shown as raw ASCII
- **Where:** /problems (search and default list), 1280 and 375, both themes, top.
  Screenshots: `problems_d1280_light_top.png`, `bank_search_d1280_light.png`.
- **What:** `.frow-preview` (Source Serif 15/400 ink-2) shows `20√(x^(log_2026 x)) = 26x`, `17017^17`,
  `a + b + ab`, `A={1,2,3,4,5,6}` and `1/3`. Next to the carefully typeset statements this reads like a
  database dump, and it is the first view of the bank.
- **Fix:** at build time, run snippets through a small LaTeX-to-Unicode pass (no KaTeX needed):
  - `^n` becomes `<sup>`, `_n` becomes `<sub>`, `\frac{a}{b}` becomes `a⁄b`, `\le` becomes ≤;
  - single-letter variables go in `<i>` with
    `.frow-preview i { font-style: italic; font-family: var(--font-statement); }` (the 400 italic is already
    loaded);
  - where a snippet holds a construct the pass can't express (nested roots, logs), cut it before that
    construct and add an ellipsis.

### TYPO-08 (Med): straight and curly quotes are mixed
- **Where:** /diagnostic ("you're", "don't"), /progress ("you've", "haven't"), /shuffle ("you've"),
  /settings, /about/sources ("school's", "organisers'", "can't", `"opens another site"`, `"Shown here"`),
  /about/difficulty (`"about"`), 404 ("doesn't"), Ask Lemma intro ("you're"). Meanwhile /mini and the home
  page use ’ (curly). Measured with a regex over `innerText` at 1280.
- **What:** typewriter quotes next to a book serif are a "default" tell, and the inconsistency shows the copy
  came from different passes.
- **Fix:** replace them in source: `'` becomes `’` in contractions and possessives, and `"x"` becomes `“x”`.
  Add a unit test or lint that fails on `/[A-Za-z]'[A-Za-z]/` and `/"[^"<>{}]+"/` inside text nodes of
  `src/pages/**/*.astro` and island strings. A build-time smartypants step would also work.

### TYPO-09 (Med): Ask Lemma replies number every list item "1."
- **Where:** /p/… → Ask Lemma → "Give me a hint", 1280 light. Screenshot: `prob_ask_reply_d1280_light.png`.
- **What:** the markdown renderer starts a new `<ol>` for each item that is separated by a paragraph or
  display math, so the steps read 1., 1., 1. The reply then refers to "steps 3 and 4", which the student can't
  find. A single newline also becomes a hard break with no paragraph gap ("…just touches the chord. /
  Therefore the height…").
- **Fix:** in the chat markdown renderer, keep an ordered-list counter across interrupting blocks and emit
  `<ol start="n">`. Give the chat body `p + p { margin-top: var(--sp-3) }`. Also raise math in sans contexts:
  `.chat .katex { font-size: 1.2em; }`. Plex Sans x-height (0.516 em) is about 9% taller than KaTeX at 1.1 em
  (0.474 em), so inline math looks a size small in the chat.

### TYPO-10 (Med): diagnostic rules are smaller than their intro and run 100 characters
- **Where:** /diagnostic start card, 1280 light, top. Screenshot: `diag_d1280_light_top.png`.
- **What:** the intro paragraph is 17/26. The three rules below it (answers appear only at the end, what
  "I don't know" does, saving) are `.t-small` at 14/20 across a 702 px line, which is about 100 characters.
  The rules are what a student must not miss, yet they are the smallest and longest lines on the card.
- **Fix:** `.diag-start li { font-size: var(--fs-prose); line-height: var(--lh-prose); max-width: 62ch; }`, or
  keep 14 px and cap at `max-width: 70ch`. Drop the bold on "I don't know" (the only bold in the card) or give
  it `<kbd>`-like button styling, since it is a button label.

### TYPO-11 (Low): bank legend splits swatch from label
- **Where:** /problems/amc10, 1280 (`bank10_d1280_light_top.png`: a `7` swatch ends line 1 and "not on this
  site" starts line 2) and 375 (`bank10_p375_light_top.png`).
- **What:** `.browse-legend` is one `<p>` of bare spans and text (problems/[contest].astro:101), so lines
  break between a swatch and its word. The progress page legend (`.pmap-legend li`) groups them correctly.
- **Fix:** wrap each pair in `<span class="legend-item">…</span>` and add
  `.browse-legend .legend-item { display: inline-flex; gap: var(--sp-1); align-items: center; white-space: nowrap; margin-right: var(--sp-3); }`.
  Better still, reuse the `.pmap-legend` list markup.

### TYPO-12 (Low): "· ·" double separator in the AIME key hints
- **Where:** /exams/aime/2025i, untimed, 768 light, the key hint line: "Keys: ← → move · Enter in a field:
  next · · F flag". Screenshot: `aimerun_q2_t768_light.png`.
- **Fix:** SplitView.tsx:333. Change the AIME branch to `' · Enter in a field: next'` (no trailing ` · `). The
  flag fragment already supplies `· `.

### TYPO-13 (Low): thousands separators are inconsistent
- **Where:**
  - with separators: home ("16,926 problems", "1,268 exams") and /problems/amc10 ("1,314");
  - without: /shuffle ("5953 problems · 6 filters", "1 of 5953 this round"), /about/difficulty ("All
    problems · 4395", "Right now 4395 of 4395"), the problem-page curve ("All problems · 4395");
  - /settings ("using 10 KB of 1000.8 MB").
- **Fix:** format every count through `Intl.NumberFormat('en-US')`, and storage through a helper that gives
  "1.0 GB" above 1000 MB.

### TYPO-14 (Low): the landing H1 leaves "problems," alone on line 2
- **Where:** /, 768 and 1280, light and dark, top. Screenshots: `home_d1280_light_top.png`,
  `home_t768_light_top.png`.
- **What:** "Past contest / problems, / graded and timed". Line widths at 1280 are 309, 264 and 457 px.
  `text-wrap: balance` can't help, because "Past contest problems," (about 585 px at 56 px) doesn't fit the
  544 px hero column. A lone word ending in a comma reads as a mistake. At 768 the column is much wider, but
  `max-width: 18ch` (landing.css:32) still forces three lines.
- **Fix:**
  - At ≥640 px (tablet), `.landing-h1 { max-width: 22ch; }` gives two lines: "Past contest problems, / graded
    and timed".
  - At ≥1024 px, either widen `.landing-hero-text` to 7 of 12 columns, or drop the display to 52/56. That
    fits about 543 px and gives the same two lines.

### TYPO-15 (Low): number and unit break apart in short meta lines
- **Where:** exam page "Take this exam" card at 1280 and 375: "75 minutes · 25 problems · 6 per correct, 1.5 /
  per blank" (`exam10_d1280_light_top.png`). Results scoring line at 375: "1.5 per / blank". Problem page
  difficulty at 1280: a line that starts with "· about AMC 10 #10" (`prob_d1280_light_mid.png`).
- **Fix:** put `&nbsp;` between a number and its unit (`1.5&nbsp;per&nbsp;blank`, `6&nbsp;per&nbsp;correct`,
  `75&nbsp;minutes`). Put the "·" separators in a `<span class="sep">` with `white-space: nowrap` attached to
  the next item. Add `text-wrap: pretty` to `.exam-meta, .sheet-meta, .dd`.

### TYPO-16 (Low): long inline sequences and inline fractions
- **Where:** 2025 AMC 10A Q5 at 375 in the exam run (`examrun_q5_p375_light.png`): the sequence
  "1, 2, 1, 2, 3, …" is one unbreakable KaTeX box clipped at the right edge, with no visible cue that it
  scrolls. AIME I Q9 at 375 (`aime_p375_dark_mid.png`): the inline `\frac{a-\sqrt b}{c}` sets its numerator at
  about 14 px.
- **Fix:**
  - Allow breaks after commas in long inline lists. At build time, split `\{…\}` or `1, 2, 1, …` runs at
    top-level commas into separate KaTeX spans joined by `,&#8203;` (a comma plus a zero-width space).
  - For inline `\frac` whose numerator holds a root or an operator, render as `\tfrac` at 1.15 em, or as a
    slashed fraction `(a-\sqrt b)/c`. Do this in the import pipeline, not by hand.

### TYPO-17 (Low): ambiguous exam tile labels
- **Where:** /exams, 1280, top: 2021 shows "A B AMC 10 AMC 10" (`exams_d1280_light_top.png`). The two Fall
  2021 exams have the contest name as their tile label, where every other tile has a single letter.
- **Fix:** label them "Fall A" and "Fall B" (and the spring pair "A" and "B"). Then the row reads as the same
  kind of thing.

### TYPO-18 (Low): exam overline crossed by the sticky bar rule at tablet size
- **Where:** /exams/aime/2025i, untimed, 768 light, the top of question 2 (`aimerun_q2_t768_light.png`). The
  "2025 AIME I #2" overline sits 2 px under the bar's bottom rule, and the rule runs through the cap height.
- **Fix:** `.sheet-header + * { margin-top: var(--sp-2); }` or `scroll-margin-top`. For the overline,
  `.q-source.t-overline { margin-top: var(--sp-2); }`.

### TYPO-19 (Low): crowded phone nav
- **Where:** every page, 375, top. "Shuffle Minis Exams Problems" at 15/500 with gaps of about 8 px between
  the words reads as one phrase (`home_p375_light_top.png`).
- **Fix:** below 400 px use `header nav a { padding-inline: 6px; font-size: var(--fs-small); }` (about 14 px
  between words), or drop one item into the footer and keep three.

### TYPO-20 (Low): small copy details
- The chat placeholder "Ask about this problem..." uses three periods. Use "…".
- The solution footer "~Pinotation" and "Go check em’ out" are imported AoPS text, so leave them. The Lemma UI
  around them is fine.
- The /exams lede ends with a link that wraps across two lines with an underline ("Where the / problems come
  from"). Move it to a separate `.btn-tertiary` line, as the home page does.

---

## 3. Proposed type system (target values)

**Faces** (unchanged):
- IBM Plex Sans 400, 500 and 600 for UI, labels and data;
- Source Serif 4 400 (plus the 400 italic, already loaded) for statements, solutions and choice values;
- Source Serif 4 600 for H1, display and problem titles;
- IBM Plex Mono only inside `<code>` and the AIME answer input. It is not used for timers.
- **Add** a 2 KB symbol supplement of IBM Plex Sans (U+2190–2193, U+2248, U+2713, U+2715, U+00D7, U+03C0) at
  400 and 600 (TYPO-04).

**Scale** (px, line-height; phone → ≥640 → ≥1024). These are the current tokens, which are sound; the change
is to enforce one role per object.

| Role | Face / weight | Size / LH | Used for, exclusively |
|---|---|---|---|
| display | Serif 600, −0.02em | 36/40 → 44/48 → 56/60 | landing H1 only |
| title (H1) | Serif 600, −0.02em | 28/32 → 32/36 → 40/44 | every page H1 |
| problem title | Serif 600, −0.012em | 21/28 → 22/28 → 24/32 | /p H1, shuffle title, mini problem head |
| score | Sans 600, tnum, −0.03em | 56 → 64 → 72 | exam **and** mini results |
| h2 (section) | Sans 600 | 21/28 → 22/28 → 24/32 | every top-level section |
| h3 (card title) | Sans 600 | 17/24 → 17/24 → 19/24 | every card title, dialog title, sheet title |
| lede | Sans 400, ink-2 | 19/28 → 19/28 → 21/32, max 34rem | the one line under every H1 (incl. .doc pages and 404) |
| statement | Serif 400 | 18/28 → 18/28 → 19/28 → 20/32 (≥1280), measure 60–66ch | statements, solutions |
| prose / body | Sans 400 | 16/24 → 16/24 → 17/26, measure ≤ 70ch | paragraphs, card copy, list rules |
| ui | Sans 500 | 15/20 | buttons, nav, tabs |
| small | Sans 400 | 14/20, measure ≤ 70ch | meta lines, notes |
| overline | Sans 500, sentence case | 13/16 | group labels ("Your answer", "Question 5") |
| tick | Sans 400, tnum | 12/16 | chart axes, kbd |
| timer | Sans 600, tnum, nowrap | 19/24 (`--fs-h3`) | exam, diagnostic and mini clocks |

**Math:**
- `.katex` stays at 1.1 em inside serif. Use 1.2 em inside sans contexts (chat, any sans table cell).
- Inline math plus trailing punctuation is always `nowrap` (TYPO-03).
- Display math scrolls, with the existing edge cue.

**Wrapping:**
- `text-wrap: balance` on h1, h2 and card titles.
- `text-wrap: pretty` on ledes, prose, meta lines and statements (Chromium and Safari honour it; elsewhere it
  is harmless).
- `&nbsp;` between number and unit.
- Nothing that conveys state uses `text-overflow: ellipsis`.

**Numerals:**
- `tabular-nums` on every timer, score, count and table column (already mostly done).
- Thousands separators everywhere via `Intl.NumberFormat`.
- An en dash for ranges, which is already consistent ("2000–2025", "#1–5"). Keep it.

**Punctuation:**
- Curly quotes and apostrophes only.
- "…" not "...".
- One cross (✕) and one check (✓), both from the supplement or as SVG.

---

## 4. Keep

- The Plex Sans and Source Serif 4 pairing, and the rule that serif means "the problem" (statements, choice
  values, titles) while sans means "the tool". It is the site's identity.
- KaTeX at 1.1 em in serif. The measured x-heights match (about 0.474 em against Source Serif's 0.475 em), so
  inline variables sit level with the text, better than AoPS-derived pages usually manage.
- Statement sizing and measure: 20/32 at ≥1280 and a 62 to 65 character line on exam and problem pages.
  Comfortable for long AIME statements.
- `font-display: optional` with a preload for the statement face, so statements never reflow late.
- No 700, no italic UI, sentence-case labels and overlines without tracking or capitals (today's pass reads
  calm and modern).
- Tabular numerals in the exam timer, the results strip, the answer rail and chart ticks.
- The exam run header hierarchy: "**Question 5** of 25", with the count in ink-3, and "4 answered ·
  **21 blank** · 1 flagged", where the bold sits on exactly the number that matters.
- The figure caption "Labels are small: enlarge the figure to read them." Honest, short and well placed.
- The AIME answer field in Plex Mono, with wide digits that are easy to check against the problem number.
