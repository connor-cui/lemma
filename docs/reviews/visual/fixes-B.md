# Visual round B (final): fixes

Date 2026-11-19. Fixes for `docs/reviews/visual/roundB-{brand,typography,colour,layout,components}.md`. Test names:
`vs` = `e2e/visual-system.spec.ts`, `layout` = `e2e/layout.spec.ts`, `brand` = `e2e/brand.spec.ts`.

## Coordinator must-fix list

| ID | Disposition | What changed | Test |
|---|---|---|---|
| CMPB-01 / LB-03 / RB-TYPO-01 Major (red ✕ under empty AIME field) | Fixed | `base.css`: `[hidden] { display: none !important }`. `components.css`: `.field-error:empty` draws nothing (no box, no glyph). | vs "CMPB-01: no AIME problem shows an error mark before any input" (every `int_0_999` problem, 390 and 1280: zero-size error box, no danger-coloured text in the fieldset) |
| CMPB-02 Major (Submit jumps when its prompt appears) | Fixed | Desktop: the message takes its own row *under* the actions (`order` + full-row basis), so Submit never moves. Phones: the message replaces the status text in the one-row bar and truncates. | vs "CMPB-02: pressing an empty Submit at 1280 / 390 never moves it" (x and y within 0.5 px; a second press at the same point still hits Submit) |
| LB-01 Major (AIME sheet) | Fixed | Two columns (1–8 \| 9–15) from the same 584 px container as AMC, preview included; each field 36 px drawn in its 44 px row from 640. | layout "AIME sheet at 1024×768 / 1280×800: two columns, all 15 rows on screen, fields apart" (replaces "AIME sheet stays one column": the spec changed) |
| LB-02 Major (results on phones) | Fixed | Section gap after the score card at every width; below 1024 the card reads score, bar, strip, then the actions (CSS `order` with `.score-main` as `display: contents`; DOM unchanged). | vs 8.4-17; screenshots `exam-graded-390-*` |
| RB-BRAND-01 Major (fixture line) | Fixed | "Practice answer key: still being checked." in body weight; same `data-testid="fixture-banner"` and Details sentence. Updated in `Base.astro`, `lib/data.ts`, `docs/m1/CONTRACTS.md` (old wording noted), `docs/design/visual-spec.md` §3.14 and §8.6-26, `smoke.spec`, `brand.spec`. | smoke "fixture-key banner shows…", brand fixture test |
| RB-BRAND-02 Major ("© the Trainer contributors") | Fixed | `fixtures/content/rights/grants.yaml` holder and attribution → "the Lemma contributors". Content rebuilt; C15 listed o-0001…o-0005. Reviewed: a field-by-field diff of `problems.json` before and after shows exactly 5 differences, all `attribution_html` ("Trainer" → "Lemma"). Then `content:build --update-snapshot` and a clean `content:build`. `check-dist.ts` now fails on "Trainer contributors" in any public file. | static scan; content build OK |
| RB-BRAND-03 Major (landing difficulty band) | Fixed (option a) | The band is replaced by a closing call to action: "Ready for a full exam?", one sentence, "Start a past exam" and "How hard is each problem? ›" (to `/about/difficulty`). Chosen over a full-width chart because the ratings are all early estimates today, so any chart ends the page on a caveat; the curve stays on `/about/difficulty` and on every problem page. `targets.spec` and round-a WA-03 now use the pages that still carry the curve. | targets (curve bars), round-a WA-03 |
| RB-BRAND-04 Major (exams index sparse, floating footer) | Fixed | Compact grid `repeat(auto-fit, minmax(min(20rem,100%),1fr))`, so two cards share the row; a one-line contest blurb on each card. Sticky footer: `body` is a 100svh flex column and `main` grows. | brand "cards per row…" (updated: in the compact index the first row reaches the well's right edge; 1 per row on phones) |
| Specimen shows a wrong pick | Fixed | No choice is drawn as selected. | brand specimen test (updated: zero selected, every choice styled alike, the key never marked) |
| RB-COL-01 Major (theme control) | Fixed | Chosen segment is `--action` with `--on-action` 600 (14:1+ against the track in both themes). | vs "RB-COL-01: the chosen theme segment is filled with the selection ink" |
| RB-COL-02 / CMPB-06 (meter) | Fixed | The meter is five 3 × 10 px vertical bars, round(D/2) filled in the ramp colour (light steps 0–3 keep their 1 px `--rule` edge), empty bars recessed. It never reads as a switch and a low D is still a coloured bar. "Rough" is said by the "≈" in the number, not a dash: a dashed 3 px bar is not drawable. On charts, when every bar is an early estimate, bars are solid and the legend says so once. | screenshots `bank-*`; a11y |
| RB-COL-03 (browser chrome) | Fixed | The theme boot (hashed into `script-src`) repaints both `theme-color` metas for a chosen theme; Settings restores the media pair for System. The metas now precede the boot script. | vs "RB-COL-03: the browser chrome colour follows the chosen theme" |
| RB-COL-04 (accent ≤ 5 % on /p) | Fixed | "Enlarge figure" and "Show answer without trying" in `--ink-2` (ink on hover). | vs "RB-COL-04: accent-coloured text is under 5 % of the visible text on /p" |
| RB-COL-05 (old miss as loud as the answer) | Fixed | After a solve, the tried card is a white card with a `--line-strong` edge; the hollow ✕ stays orange, "Tried" is `--ink-2`. | vs CMPR-05 (mark kept) |
| RB-COL-06 (strip hover) | Fixed | Correct cells keep their ring and lift on hover. | — |
| CMPB-03 (clear "×" column) | Fixed | The clear control shows only on the last-touched row, on row hover and on keyboard focus: a quiet 28 px `--surface-2` disc with an `--ink-3` "×". | layout WB-04, responsive (44 px tiles) |
| CMPB-04 (two disabled looks) | Fixed | One look for `disabled`, `aria-disabled` and the empty Submit: `--surface` fill, 1 px `--line-strong` ring, `--ink-3`. | vs 8.5-21 |
| CMPB-05 (invalid fields) | Fixed | Transfer code: `aria-invalid` and the message right under the textarea (`paste-error`). Bank range fields: out-of-range values get `aria-invalid` and "Problem number runs from 1 to 25." under them; placeholders read "min 1" / "max 25". Shared CSS for every invalid `input`/`textarea`. | round-b UI-B-01 (paste error) |
| CMPB-07 | Fixed | Correct AIME digits at full ink. | vs CMPR-03 |
| CMPB-08 (translucent bars) | Fixed | Top bar, phone action bar and sheet header are opaque. | screenshots |
| RB-TYPO-02 | Fixed | `/p` "About this problem" is an overline label under the serif H1. | vs 8.1 |
| RB-TYPO-03 | Fixed | Pacing table heads "#", "At", "Gap", "Order" (`abbr` titles), `nowrap`; the long forms are in the caption. | — |
| RB-TYPO-04 | Fixed | The badge sits on the text baseline; the meter is centred. | — |
| RB-TYPO-05 | Fixed | "How sure we are" is a `dl`: the term (500, ink) first, one prose run under it. | — |

## Other items

| ID | Disposition | What changed / why not |
|---|---|---|
| RB-BRAND-05 (zero counts in pacing) | Fixed | "13 left blank." only when > 0; the last-10-minutes line only when > 0; "still blank at 70:00" only when the run reached 70:00 (`usedMs`). |
| RB-BRAND-06 (relative `og:image`) | Launch gate, not changed | The tag turns absolute once `site` is set; it needs a domain. |
| RB-BRAND-07 (share card) | Fixed | Two columns: mark + wordmark + "Past AMC & AIME exams, graded and timed." at 40 px, and the o-0001 figure alone on its plate (no statement, no choices). |
| RB-BRAND-08 / LB-10 (specimen pocket) | Fixed | The figure is first and floats right from 640, so the stem and question wrap beside it at tablet and desktop. |
| RB-BRAND-09 (favicon on dark chrome) | Fixed | `favicon.svg` is a filled ink tile with the cream mark; no media query. |
| RB-BRAND-10 (icon centring) | Deferred | Polish in `gen-icons.mjs`; not done this round. |
| LB-04 (figure tiles under the fold; aside at 1024) | Not changed | A footer row with the letter and Enlarge inside the tile collides with the graded mark pill, and moving any of them onto the plate breaks C20; at 1024 the 160 px tile floor (VA-06) needs cols 1–8. |
| LB-05 | Superseded | The band is gone (RB-BRAND-03). |
| LB-06 (`/p` after region) | Partly | Pager and attribution unchanged from round A; making the after region a grid row beside the aside would move it inside the sticky bar's containing block on phones. |
| LB-07 (phone figure cap) | Not changed | Phone figures are uncapped by design: C19 measures labels at the full 343 px column. |
| LB-08 (Settings rhythm) | Fixed | One section gap between groups and sub-cards; the intro is a footnote under the cards; the warning fills its card. |
| LB-09 | Fixed | Sticky footer (RB-BRAND-04). |
| LB-11 | Fixed | Desktop figure cap up to 24rem on tall screens (unchanged at 800 tall). |
| LB-12 | Partly | "About this problem" stacks label over value below 640; footer and preview-row tweaks not done. |
| CMPB-09 | Mostly fixed | Strip glyph inset 8 px; hints on an info card; figure-tile marks without a dark patch. The phone filter-sheet head fade was not added. |
| RB-TYPO-06 (mini-curve labels) | Deferred | Polish. |
| RB-TYPO-07 (fraction style) | Deferred | `packages/render`, C15 hashes (content owner). |
| RB-TYPO-08 (line at display math edge) | Fixed | The scroll cue is fully covered while nothing overflows. |

## Tests changed because the spec changed

- layout: "AIME sheet stays one column" → two columns with all 15 rows on screen (1024×768, 1280×800).
- brand: specimen (nothing selected); exams index cards-per-row (compact index fills the row); fixture text.
- smoke: fixture text.
- targets / round-a WA-03: the curve pages are `/about/difficulty` (and `/p` for WA-03), not `/`.
- New: CMPB-01, CMPB-02 ×2, RB-COL-01, RB-COL-03, RB-COL-04 in visual-system.spec.

## Results (honest counts, final build, run with nothing else on the CPU)

- `npx vitest run`: **686 / 686** (34 files). The C15 baseline test failed once in between: the first
  `--update-snapshot` ran while the five originals were blocked and wrote `{}`; re-running it after a passing build
  wrote the five new hashes (the ones C15 listed), and the test passes.
- `npx tsx tools/scripts/typecheck.ts`: all ok. `npx biome check .`: clean (386 files).
- Content build OK (5 originals, 2 exams). Bad fixtures: 44 / 44 rejected as expected.
- Site build OK. Static scan OK (159 files; now also forbids "Trainer contributors").
- JS up front: /p/o-0001 21.1 KB, exam pages 26.6 KB, /problems 18.0 KB, /settings 15.2 KB (limit 35 KB).
- Playwright Chromium **full**: **250 passed, 0 failed, 1 skipped** (6.7 min).
- Playwright WebKit **full**: **123 passed, 0 failed, 1 skipped** (7.0 min).
- One earlier test assertion changed with the copy (RB-BRAND-05): answer-sheet.spec's pacing note now expects
  "10 left blank." and no "still blank at 70:00" line, because that test's run is submitted at about 35 minutes.
