# Layout spec (UX round 1)

Date 2026-11-18. Sources:
- **Research:** `reports/Optimal math trainer layouts.md`, plus its notes in `research_notes/Optimal math trainer layouts/`.
- **Audits:** `docs/reviews/ux/visual.md` (VIS-nn), `website.md` (WEB-nn) and `technical.md` (TEC-nn, added when it lands).
- **Blueprint:** §9.

This spec decides; the IDs say where each rule comes from.

**The rule every page follows:** at every width, the student can see the whole problem (stem, figure and choices) and the main action without scrolling back and forth.
- Paper still beats screens for timed math. The gap grows when reading means scrolling (Delgado 2018).
- Placing a figure next to its text helps most on complex material (Schroeder & Cenkci g 0.63; Ginns).

## 1. Breakpoints and tokens

| Class | Width | Pane count |
|---|---|---|
| Phone | < 640 px | 1 |
| Tablet | 640–1023 px | 1, roomier |
| Desktop | ≥ 1024 px | 2 on `/p`, the exam page and `/problems` |
| Wide | ≥ 1440 px | 2, capped width (no stretching) |

**Phones in landscape** (height < 480 px) always use one pane, whatever the width.

**Deviation from the report:** the research suggests splitting at 840 px, following Material. Our measured content says 1024:
- The statement needs 38rem and the answer panel 24rem. With the gap, the split only fits from about 1,040 px.
- At 840 px the panel would be about 250 px wide, too narrow for fraction choices.

**Container queries:** components that also appear inside a split view use container queries, not media queries. The answer sheet is the main one.

New tokens in `apps/web/src/styles/tokens.css` (VIS-16). Components use these, not literals.

| Token | Value |
|---|---|
| `--fs-statement` / `--lh-statement` | 18px/28px; 19px/30px from 1024 px |
| `--measure` | 64ch (≈ 68 characters per line) (VIS-17) |
| `--col-main` | 38rem |
| `--col-aside` | 24rem |
| `--col-sheet` | 720px |
| `--rail` | 280px |
| `--col-chart` | 560px; `--col-chart-phone` 343px |
| `--tile` | 44px |
| `--target` | 44px (minimum touch target) |
| `--row-h` | 52px on phone; 44px from 640 px |
| `--actionbar-h` | 56px |
| `--fig-max-h` | `min(60vh, 26rem)`; from 1024 px height-aware, `max(12rem, min(100dvh − 26rem, 26rem))` (round A, VA-03) |

## 2. Problem page `/p/<id>`

**One answer-panel component** (VIS 3.6): choices, actions, result line, hints, and the solution after reveal.
- The DOM order stays the same at every width. Only CSS moves the panel, so focus order and the live regions never change.
- **Hint** and **Submit** are never next to each other (platform research: accidental Hint taps). Show answer without trying stays behind its confirm dialog.

**Phone** (VIS-03, VIS-04, VIS-02):
- One column with 16 px gutters. The stem appears on the first screen.
- The figure is full width, under its sentence, with *Enlarge*.
- Choices sit in the flow at statement size, and choice math renders in display style.
- Figure choices form a grid: 2 across on phones, `auto-fill, minmax(9.5rem, 1fr)`.
- A **sticky bottom action bar** stays at the bottom of the screen:
  - Height `--actionbar-h` plus `env(safe-area-inset-bottom)`.
  - Its states: "Choose an answer" (scrolls to the choices), then "(B) selected · Submit", then the result line with Try again / Show answer.
  - Feedback appears in the bar, never in a modal, and never covers the choices.
  - `html { scroll-padding-bottom }` keeps focused controls clear of the bar.
- **AIME field:** `enterkeyhint="go"`, because Enter submits (WEB-09).
- **Viewport:** no `interactive-widget` key (round A, TA-08: WebKit logs an error for it on every page, and the sticky bar re-pins above the keyboard without it). The action bar is sticky, not fixed, so it stays in the flow.
- **The bar is one row** (`--actionbar-h`) in every normal state, at 320, 360 and 390 px: unanswered, selected, after a miss, retrying ("One try left.", with the full sentence below the bar) and resolved (round A, VA-01; round B, VB-03). An input error replaces the selection text in the bar, so it is never under it.
- **After a miss** (round B, VB-01), the bar's primary slot (where Submit was) shows *Try again*. *Show answer* is a secondary control below the bar, next to *Hint*, and always asks first. A pointer click within 500 ms of a grade is ignored as the second tap of a double tap.
- **Focus after an action** uses `preventScroll`; the page scrolls (minimally) only if the target is hidden. The sticky bar never jumps (VB-02). Keyboard focus on a choice shows a ring in every engine and keeps the choice above the bar (WB-02).
- **Before hydration** every action button is disabled, and the answer form has `method="dialog"`, so a click can never submit the page natively (TB-03).
- **Fonts:** the statement serif and KaTeX_Main/Math are preloaded on `/p`. The statement serif uses `font-display: optional`, so it never swaps in late (VB-06).

**Tablet:** the same as phone, centred at `--measure`. Figures are capped at `--fig-max-h`. The action bar stays.

**Desktop:**
- A grid with columns `minmax(0, var(--col-main)) minmax(20rem, var(--col-aside))`, 48 px gap, centred.
  - **Main column:** breadcrumb, H1, attribution, statement and figure.
  - **Aside:** the answer panel, sticky under the top bar, scrolling internally if it is taller than the window.
- No bottom bar.
- **Figure choices** (round A, VA-06) go in the main column under the statement, 3 + 2, with figures of at least 160 px. The right column (16–20rem) keeps only the result and the actions; it is level with the first row of tiles and sticky (round B, VB-09). A mark ("✓ Correct answer", "✕ Tried") overlays its tile, so no tile grows (VB-10).
- **Once resolved** (correct, second miss or shown; round A, VA-05, changed in round B, VB-04/VB-05), the aside stops being sticky. The right column keeps four things: the choices with their marks, the result, the actions, and the next step (techniques, *Show our solution*, *Try this problem again from the start*). The next step is on the first screen at 1024×768, 1280×800 and 1440×900. Hints and the solution render in the **main column at `--measure`**, under the statement.
- Statement figures: *Enlarge* and *Description* share one row under the plate, and the cap is height-aware, so the question after the figure is on screen at 1024×768 and 1280×800 (round A, VA-03).
- "About this problem", the curve and Prev/Next go below the grid and span both columns.
- Keyboard hints in the aside: A–E, Enter, H.

**Wide:** the same grid, centred; nothing stretches.

## 3. Exam page `/exams/<contest>/<exam>`

Real exams are Tier B: we never show their problem text. The page is an **answer sheet** that the student fills in from paper, their own PDF or a web page.

**All widths:**
- A compact **reading-source line** above the sheet: "Read problems: Paper · My PDF · Web page ↗" (VIS-05). The warning text goes in a `<details>`.
- The fixture banner is one line, with the details inside `<details>` (VIS-13).
- Topics go in a `<details>` titled "Topics by problem (n)" below the sheet, or in the result rows once graded.

**The sheet:**
- `container-type: inline-size`, max width `--col-sheet`.
- When the container is ≥ 700 px, AMC sheets use **two columns**: rows 1–13 on the left, 14–25 on the right, top to bottom as on paper. That makes it about 572 px tall, so it fits on one screen (VIS-06).
- AIME (15 rows) stays one column.

**Desktop:** a grid of `minmax(0, var(--col-sheet))` and `minmax(14rem, 1fr)` with a 24 px gap (round A, VA-04), so the AMC sheet is two columns from 1024×768 and all 25 rows fit. Once graded, the aside is `--col-chart-phone` (343 px) wide, so the pacing chart is readable (VA-14). The aside holds the reading source, compact topics (until graded) and, in results, the pacing chart.

**Results** (VIS-07):
1. The score.
2. A **summary strip**: a 5 × 5 grid (AIME 5 × 3) of cells at least 24 px, with ✓/✕/– and the problem number, each linking to its row.
3. The result rows, with topics on line 2 once graded.
4. Pacing in the aside on desktop, and below the rows on phone.

**Keep:** the 48 px sticky running header, confirm dialogs, Undo, and the "last changed" rule.

## 4. Problem bank `/problems`

**Phone:**
- Fixed two-line rows at 72 px (VIS-08).
  - Line 1: the ID, with the surface on the right.
  - Line 2: badge · D · equivalent, on one line that doesn't wrap, with topics truncated.
- Below 400 px, drop the "Rough guess" word.
- **Filter sheet** (VIS-09):
  - Top: a header with the title and a 44 px Close button.
  - Bottom: a sticky bar with **Clear all** and **Show n problems**.
  - Removable chips, labelled with their filter type ("Year 2019").

**Tablet:** the same rows at 56 px with aligned columns. Filters open in a 360 px side sheet from the right, so the results stay visible.

**Desktop:**
- A sticky rail of `--rail` width.
- Facet order (VIS-10): Contest, Difficulty, Problem #, Rating quality, Year, Topic (6 shown plus "More topics"), Figure, Where.
- Rows in aligned columns of 11rem, 1fr, 15rem and 7rem, at 52 px, with a header row (VIS-11).
- Histogram bars at least 44 px wide, or the full bar height as the target (WEB-08).

## 5. Other pages

- **`/exams`:** "Where to get copies" moves out of the contest grid (VIS-12).
- **`/`:** a contest with no problems is a single text line, not an empty chart (VIS-15).
- **Doc pages on wide screens** (`/settings`, `/about/*`): the content column is centred in the container (VIS-14).
- **Touch targets** (WEB-06, WEB-07): breadcrumbs, Enlarge, Show answer, toggles and footer links all get a hit area of at least `--target`. Padding is fine; the visual size can stay smaller.
- **Settings over HTTP** (WEB-04): when `isSecureContext` is false, the persistence text says "Open the site over https:// to let the browser keep your data", not "not supported".

## 6. Website (WEB-10)

The release gets:
- `robots.txt` (allow all, pointing to the sitemap).
- `sitemap.xml`, generated at build time.
- A `<link rel=canonical>` and `og:title` / `og:description` / `og:type` on every page.
- `/favicon.ico`.

These need the site's real address, which doesn't exist yet. Until then the canonical and sitemap use `site` from the Astro config and are omitted when `site` is `trainer.invalid`.

## 6a. Offline, saving and tabs (round A decisions)

- **Service worker** (WA-08): activate keeps the current release's cache and the one before it, and deletes older ones, so an old tab still finds its lazy chunks after a deploy. At most two releases' caches are on disk (about 0.4 MB each today).
- **Practice cards in two tabs** (TEC-13): the card is re-read when the tab becomes visible or gets focus, when another tab says it changed, and before every grade. Writes keep the further-along card (a later *start over* epoch first, then resolved > retry > unanswered, then tries, then hints).
- **Exam sheets in two tabs:** *Take this exam again* never sets a graded sheet to nothing; it keeps the sheet that is in the slot as `sheet:<exam>:<submitted_at>` first (TA-01). Two runs never overwrite each other: the newer run owns the draft, the older is kept as `<exam>:<started_at>` (TA-02).

- **Two runs, two tabs (round B):** a draft delete removes only its own run, and submit is one transaction with its draft delete. A run kept aside is listed on the exam's start screen ("Other runs on this device") with *Continue this run* / *Delete it*, and is carried by backups. *Undo* after *Clear* restores only the rows that are still empty.
- **SW (round B, WB-03 and WB-06):** visited pages, fonts, diagrams and icons are carried forward from the previous release's cache. The cache name includes a hash of the asset list.
- **Bank (WB-05):** the filter side sheet starts at 768 px; below it, the sheet is full screen.

## 7. Out of scope this round (recorded)

- **Wide screens:** the optional scratch pane, side-by-side solution review, and the bank's preview pane.
- **Exam page:** the PDF split view (needs the viewer milestone).
- **Results:** the "next ~10 problems" set (needs M2 recommendation surfaces).
- **Access:** a stable domain (WEB-01), the per-IP limit when shared on a LAN (WEB-02/03), Host-rewriting proxies (WEB-05). All need a real deploy, which the user will do later.

## 8. Acceptance

**Automated:** a new `e2e/layout.spec.ts` checks, in Chromium and WebKit:
- **`/p` at 1024×768 and 1440×900:** the figure's bottom and the first choice's top are both on screen, and so is Submit.
- **`/p` at 390×844:** Submit (in the bar) is on screen without scrolling; after a miss, the result is on screen.
- **`/p/o-0005`:** all five choice figures fit inside two screen heights.
- **AMC sheet at 768×1024, 1024×768 and 1280×800:** all 25 rows are on screen at once.
- **`/p` at 1024×768 and 1280×800:** the statement's last line is on screen too (round A).
- **Bank at 390 px:** every row is the same height.
- **Touch targets:** at least 44 px for the listed controls, at 390 px.
- **No horizontal scroll** from 320 to 1920 px.
- **The existing suites stay green:** a11y, focus, plate (C20 and the zoom plate), CSP and the static scan.

## Amendments from the visual redesign (2026-11-18, WP-A)

- The AMC sheet goes to two columns from a **584 px** sheet container (was 700), so all 25 rows fit at 1024×768.
- From 1024 to 1279 px the graded aside spans columns 8–12, so the pacing chart keeps its 343 px.
- Submit with nothing chosen shows the disabled look through `data-empty`, not `aria-disabled` (tests and assistive tech still see an enabled button; pressing it explains "Choose an answer first").
- Diagram plates: radius ≤ 6 px (C20 corner sample), background `#FBFAF7` in both themes (CONTRACTS UX item 6).
