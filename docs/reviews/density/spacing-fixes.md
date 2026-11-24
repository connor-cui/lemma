# Spacing and density fixes

Fixes for the findings in `spacing-audit-code.md`, measured before and after on the real build (`node
tools/scripts/serve.mjs`, headless Chromium, one browser per pass, shuffle order seeded so both passes load
the same problem). Screenshots: `shots/before-*.png` and `shots/after-*.png` (same names; 92 each, light and
dark, at 320, 360, 390, 768, 1024, 1280, 1440 and 1920). All values are px. P = 390×844, T = 768×1024,
D1 = 1024×768, D2 = 1280×800, D3 = 1440×900, W = 1920×1080.

## Findings

| § | Finding | Verdict | Before → after (measured) |
|---|---|---|---|
| 0 | Dead `:not(.is-stacked)` rules (every layout has `is-stacked`: `p/[slug].astro`, `Shuffler.tsx` only), landing D/E hide + fade undone by density.css, unused difficulty-band rules, duplicate `.skip-link`, `.exam-card` 120, `.settings-sub` | Confirmed dead | Deleted: components.css (~160 lines), landing.css (~60), density.css (8), base.css (16). No visual change. |
| 1 | /shuffle: Submit far below the fold, attribution between stem and choices | Confirmed | D2 statement top 386 → 298; stem → answer 68 → 36; attribution now under the answer (all widths). Submit bottom: letters-only problem 844 → 500 (D2), 814 → 598 (P); the seeded problem (1975 AHSME #8, 6-line stem, long "II only…" choices that can't tile) 1076 → 948, still below 800. |
| 2 | Short MC choices as five full-width rows | Confirmed | `choices-row`: 1 row of 5 from 640, 3 + 2 on phones. amc10-2000-17 choices block 274 → 50 (D2), 352 → 50 (T), 292 → 108 (P); Submit bottom 746 → 518 (D2), 726 → 498 (D1), 826 → 504 (T), 792 → 616 (P). amc10-2000-1 Submit 714 → 486 (D2). Shuffler bare A–E 274 → 50. |
| 3 | `--space-section` 64 on desktop | Confirmed | 64 → 48 everywhere (token line removed, two density one-offs deleted). |
| 4 | Footer padding, landing 128 band, last-child margins | Confirmed | Footer height 177 → 153 (D), 333 → 309 (P). Landing gap to footer 128 → 48. /problems, /problems/amc10, /problems/usamo: empty band above footer 114 → 50 (D), 98 → 50 (P). |
| 5 | Tablet choice height 64 | Confirmed | 64 → 58 on stacked tablet choices (one line at 19/32 + padding), 50 in rows; equal heights now from `grid-auto-rows: 1fr` (amc12-2020a-14: 62/68 mix → all 68). |
| 6 | Topics twice on /p | Confirmed | Head meta line hidden on /p (shuffler keeps its own): statement top 200 → 188 (D), 220 → 192 (T). |
| 7 | Question gap = stem-to-answer gap | Confirmed | Last statement paragraph 24 → 16; stem → answer 28 → 36 (D), 24 → 32 (P/T). Ratio 1.0 → 2. |
| 8 | Solved/solution as one 12–16 stack | Confirmed | Solution link → solution 12 → 32 (with a rule), solution → "Try again" 12 → 32, solution paragraphs 12 → 16 (= statement). Proof `.solution-toggle` body 20. |
| 9 | /exams contest gaps; boxed navigator tiles | Confirmed | Contest gap 64 → 32: page 8,328 → 7,668 (D2/D3), 14,368 → 14,056 (P). Navigator tiles: white fill + strong edge → transparent + hairline (25 tiles, 40 px targets kept). |
| 10 | Landing bands, busy newest-exam cards, CTA wrap | Confirmed | Bands 64 → 48 (P/T), 96 → 64 (D). Closing cards 170–190 → 122 (D), 154 → 106 and 4 → 2 cards on P (list 652 → 224). Hero CTAs wrapped to 2 rows at D2/D3/W (80 tall) → 1 row (44) with the short "Find your level" label from 1024. Page height 1,769 → 1,465 (D), 3,381 → 2,904 (P). |
| 11 | Settings: 80 under lede, ragged cards | Confirmed | Lede → groups 80 → 48 (D2/D3); card heights 102/286 → 286/286. |
| 12 | Ask Lemma message gap = paragraph gap | Confirmed | `.chat-log` gap 12 → 24 (paragraphs stay 12). |
| 13 | Rail inner gaps = between gaps | Confirmed | Facts → curve 24 → 16 (all widths); pager → similar 24 → 32 (D); "About" label 48 → 32 (T); link → pager 44 → 32 (T, visual check; the probe hit a different `p.label`). |
| 14 | /problems at 1024: first row ~570 down, 72 px rows | Confirmed | Side rail from 1024 (16rem) instead of 1280: first row y 569 → 292 (D1), rows in view 2 → 7; rows 73 → 65 (D). |
| 15a | 404 extra top padding | Confirmed | H1 top 148 → 100 (D2/D3). |
| 15b | Keyboard hint line under Submit | Not changed | Kept; it is one 20 px line and only on fine pointers. |
| 15c | 1920 well cap | Not changed | Optional; reading column stays 64ch either way. |
| 15d | Figure pages band, /about pages | Rejected (no problem) | Measured as expected; only the shared token/footer changes apply. |
| — | Wordmark overlapping the nav under 360 px (found in the 320 px pass, pre-existing) | Fixed | Name visually hidden below 360 (mark and 44 px target stay, name kept for screen readers). |
| — | Ask Lemma button over Submit on a phone when the answer bar is in flow (pre-existing) | Partly | amc10-2000-17 at P: fab overlapped Submit before; after, choices-row moves the bar up and nothing is under the fab. Other long-choice problems can still line the in-flow bar up with the fab (needs JS or a fixed bar; not done). |

No horizontal scroll at 320, 360, 390 on any checked page (`scrollWidth - innerWidth = 0` everywhere).

## Choice-row cap

`lib/choice-width.ts` estimates each choice's rendered width in em from its MathML (KaTeX's visual copy
ignored; a fraction counts its wider part; relations and binary operators carry KaTeX spacing; narrow
punctuation counts less). Calibrated against 2,088 rendered choices from 446 sampled MC pages at 1280: cap
2.4 em puts 257 of 446 pages (58 %) in rows, and the widest rendered choice among them is 2.85 em. Room per
tile is about 2.9 em at 360 px and 3.0 em at 640 px (padding 6 px, 4 px at 640–767). Under 360 px the disc
sits above the answer. Overflow check on all 257 row pages: 0 overflowing tiles at 320, 360, 640 and 1024.
The ✓ / ✕ disc and focus ring stay; the "Correct answer" / "Tried" word is clipped visually and still read
(as on the landing specimen).

## Diagnostic pages

Not edited. Shared changes reach them only through the footer (177 → 153) and `--space-section`;
`e2e/diagnostic.spec.ts` (running test ends at the window bottom with "I don't know" visible) passes.

## Files changed

- `apps/web/src/styles/tokens.css`: `--space-section` 48 at every width; `--space-landing` 48 / 64.
- `apps/web/src/styles/density.css`: new "spacing and density fixes" section (§1, 2, 6, 7, 8, 10, 11, 13, 14),
  finder rail from 1024, shuffle rail span, navigator tiles; dead overrides removed.
- `apps/web/src/styles/components.css`: dead `:not(.is-stacked)` blocks, 404 padding, duplicate
  `.settings-sub` removed; CMPR-10 equal heights via `grid-auto-rows`.
- `apps/web/src/styles/m2.css`: /exams contest gap, last-child margins.
- `apps/web/src/styles/landing.css`: dead rules, 128 px footer gap, short CTA label from 1024.
- `apps/web/src/styles/chrome.css`: footer padding, wordmark under 360.
- `apps/web/src/styles/chat.css`: message gap.
- `apps/web/src/styles/base.css`: duplicate `.skip-link` removed.
- `apps/web/src/pages/p/[slug].astro`: `choices-row` class at build time.
- `apps/web/src/islands/Shuffler.tsx`: attribution after the answer; bare rows get `choices-row`.
- `apps/web/src/lib/choice-width.ts` (new, build only) and `apps/web/test/choice-width.test.ts` (new).
- `e2e/a11y.spec.ts`: see below.

One e2e test changed: `e2e/a11y.spec.ts` "axe /exams rework mode" now scrolls to the top before axe runs.
Rework centres its answer field, and exam choices are now as tall as their content (52 instead of a fixed
64 at desktop, §5). So the result strip ended up half under the sticky top bar instead of fully hidden, and
axe's target-size rule measured that overlap rather than the strip. With the strip in full view the rule still
checks every strip link. All other rules still run with the rework field rendered.

## Checks

- `npx vitest run`: 46 files, 971 tests passed.
- Build: clean (final build after the last CSS change). `check-dist`: clean (11,328 files). `js-budget`: all within 35 KB (/shuffle 35.0 KB
  unchanged, no JS added to shared chunks).
- Fixture e2e (`--project=chromium`): 312 passed, 1 skipped, 0 failed (final run, after the fixes below). The first full run had 3 failures, both fixed: `visual-system` 8.4-15 (a `margin: -1px` off the spacing scale in my new chrome.css rule, removed) and the a11y rework test (light and dark, see "Files changed").
