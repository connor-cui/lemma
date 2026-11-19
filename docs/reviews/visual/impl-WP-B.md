# Visual round 1: WP-B implementation (brand, landing, exams index, chrome, icons)

Date 2026-11-18. Spec: `docs/design/visual-spec.md` §3.14, §4.1, §4.4, §5, §7.2 and the brand checks in §8.
Screenshots are in `docs/reviews/visual/shots/impl-WP-B/`: `landing`, `exams`, `problem` and `problem-footer`, at 390, 768, 1280 and 1440, in light and dark. They were taken from the built `dist`, with WP-A's work as it stood at 22:54.

## What changed

| File | Change |
|---|---|
| `apps/web/src/lib/site.ts` | Adds `SITE_NAME = 'Lemma'`, `SITE_DESCRIPTOR`, `SITE_PROMISE`, `SITE_DESCRIPTION` and `pageTitle()`. The name appears nowhere else in `src/` or `public/` (the grep rule holds) |
| `apps/web/src/layouts/Base.astro` | Adds Plex Sans 500. CSS loads in this order: tokens, base, components, chrome, landing. Title and `og:title` come from `pageTitle()`, and `og:site_name` is added. Favicons are SVG first, then ICO, then the 180 touch icon. Theme colours are `#f6f5f2` and `#15161a`. The top bar holds the mark and wordmark (one 44 px link) and the nav. The fixture line now sits between the top bar and `main`, with the same testid and sentence. The footer has three rows. `title` is optional |
| `apps/web/src/styles/chrome.css` (new) | Skip link, mark, and a translucent sticky top bar whose `--edge-top` is linked to scroll where supported. Wordmark. Nav, where the current link gets a 2 px accent underline 6 px below the baseline. Fixture line. Footer grid, side by side from 1024. Forced-colours and print rules |
| `apps/web/src/styles/landing.css` (new) | Hero grid (6 + 6 from 1024) and specimen card with its phone fade. Dot grid (D/W only; hidden under `prefers-contrast: more` and in print). Feature grid: stacked on phone, 4 + 4 then 8 on tablet, 4 + 4 + 4 on desktop. Difficulty band (8 + 4). Install card. Exams-index sections, exam cards (span 4) and the segmented pill control (phone only) |
| `Mark.astro`, `public/mark.svg`, `public/favicon.svg` (new) | The right-triangle mark, inlined with no style attribute. The favicon carries its own dark-scheme stroke |
| `apps/web/src/components/Specimen.astro` (new) | Problem o-0001: overline, statement split on its anchors, and the plate (`DiagramPlate part="image"`, capped at 240 px, 200 on phones). Five static `.choices.is-static` cards with (A) as `.is-selected`. The card is `inert` and `aria-hidden`, followed by a "Try this problem ›" link |
| `apps/web/src/components/ExamCard.astro` (new) | Link card with the label, "25 problems · 75 minutes" or "15 problems · 3 hours", `ExamStatus`, and "! Practice key, not yet checked" |
| `apps/web/src/pages/index.astro` | Rebuilt to §4.1 with the exact copy |
| `apps/web/src/pages/exams/index.astro` | Rebuilt to §4.4. Empty contests are not rendered. The segmented control appears only when two or more contests render. The missing space before the lede link is fixed (LAYOUT-12) |
| `apps/web/src/pages/manifest.webmanifest.ts` (new); `public/manifest.webmanifest` deleted | Prerendered at the same URL. `name` is `pageTitle()` and `short_name` is `SITE_NAME`. Background and theme colours are `#f6f5f2`. The SVG icon is added |
| `apps/web/src/islands/ExamStatus.tsx` | Optional `total` prop, so the status reads "In progress · 12/25" |
| `apps/web/src/islands/InstallPrompt.tsx` | `.link-btn` changed to `.btn-tertiary` |
| `apps/web/src/lib/sw-source.ts` | The precache list adds `/icons/icon-180.png`, `/favicon.svg` and `/mark.svg` |
| `apps/web/scripts/gen-icons.mjs` | Now draws the mark as a stroked polyline with 4× supersampling, in RGBA, and the three-bar glyph is gone. It writes the 192 and 512 icons, the maskable 512 (full bleed, mark at 50 %), an opaque 180, and a 16 + 32 ICO (stroke 2.5 / 2.25) |
| `apps/web/public/icons/*`, `public/favicon.ico` | Regenerated |
| `e2e/brand.spec.ts` (new) | 25 tests. They cover §8.1-1/-5 on the landing page; §8.4-13 on `/` and `/exams`, plus the chrome on `/p`; §8.4-14 and -19; §8.6-25/-26; §8.7-27 to -31; and the §4.4 rules for the grid, cards and segmented control |

## Deviations and why

1. **Specimen statement.** It is split with `splitStatement()` and inserted verbatim, instead of going through `ProblemStatement`. `ProblemStatement` always renders `part="all"` figures, which bring an Enlarge button, a description and a zoom dialog with ids. None of that belongs in an inert picture. The figure stays at its anchor.
2. **Specimen plate width.** The plate is set to `width: auto !important`, with a biome-ignore comment. `DiagramPlate` sets the plate width in a style attribute; the specimen caps by height instead. It would be cleaner if WP-A added an optional height-cap prop.
3. **Literal font sizes.** The specimen statement is `18px/28px` and the footer wordmark is `17px`. No token gives a phone-size statement at every width or a fixed 17 px. **Request to WP-A:** add `--fs-statement-phone`/`--lh-statement-phone` and a footer wordmark size, or confirm the literals are acceptable.
4. **Nav underline.** It is a `text-decoration`, so it sits 6 px below the baseline rather than at the foot of the 44 px box. `border-bottom-color` mirrors it at zero width. Under forced colours it becomes a real 2 px Canvas/Highlight border. The round-a "current page is marked" checks pass in normal and forced colours.
5. **Main bottom padding.** `chrome.css` sets `body > main { padding-bottom: 0 }`. That leaves the footer's margin as the only gap above the footer: `--space-section`, or `--sp-10` on the landing page from 1280. This overrides WP-A's `main` default by specificity. WP-A can drop the padding, or ask me to remove the override.
6. **Hero top.** The hero's margin is `calc(--sp-8 or --sp-9 − --space-page-top)`, so the top bar to hero distance is the spec's 64 or 96 px, not 48 + 96. With 48 + 96, choice (C) misses the 1280 × 800 fold.
7. **Exam card name.** There is no `aria-label`. With one, axe's `label-content-name-mismatch` failed, because the label was shorter than the card's visible text. The accessible name now starts with the exam label. The card keeps the `variant-link` class, so `targets.spec` still finds it for the 44 px check.
8. **Segmented control.** No "current" pill: without JS nothing knows which section is in view. Hover and focus get the surface pill.
9. **Icon centring.** The mark is optically centred on mark point (10.5, 13.5). Centring the bounding box puts the hypotenuse through the centre pixel, which would then be paper, and §8.7-29 needs ink there.
10. **Engines.** `brand.spec` runs in Chromium only, because `playwright.config.ts` (WP-A) limits WebKit to the `CROSS_ENGINE` specs. Adding brand to that list is WP-A's call.

## Test results (final build, 22:54)

- **Site build and static scan:** the site builds, and `check-dist` finds no answers, key lists, solutions or source maps in 157 files. The specimen shows (A); o-0001's key is B, and brand.spec checks this from `keys.generated.ts`. The content build was not re-run because no content changed.
- **`e2e/brand.spec.ts`** (Chromium, port 4920): **25 / 25 pass**.
- **Existing specs re-run on the final build:**
  - axe on `/` and `/exams`, light and dark, passes.
  - round-a WA-09 (wordmark is a 44 px target) and "current page marked" (normal and forced colours) pass.
- **Earlier full run** of smoke, round-a, targets, layout, persistence, a11y, csp, static-scan, responsive and round-b: 102 passed. Before the fixes above, it also failed axe `/exams` and the forced-colours nav check. The other failures are WP-A surfaces:
  - axe on `/p/*`;
  - `layout.spec`: no breadcrumb links on `/p`;
  - `responsive.spec`: sheet bubbles are 36 px, not 44;
  - round-a VA-13 and VA-14.

  The fixture-banner smoke check and the `variant-link` target checks pass.
- **`npx vitest run`:** 602 / 610. All 8 failures are in `apps/web/test/contrast.test.ts` (WP-A): the old §9.7 table checked against the new tokens.
- **`npx tsx tools/scripts/typecheck.ts`:** all ok.
- **`npx biome check .`:** WP-B files are clean. 3 errors remain, in `ResultsView.tsx` and `components.css` (WP-A).
- **`js-budget`:** within budget. WP-B adds no client JS.
- **Servers and browsers:** everything I started is closed (wrangler on 4920 via Playwright, wrangler on 4921 for screenshots, headless Chromium). Ports 4321 and 4322 were not touched.
