# UX round: layout implementation and functional fixes

Implementer's record for `docs/design/layout-spec.md` §1–6 and §8, the visual (VIS-nn) and website (WEB-nn)
audits, and batch 2, the functional QA (TEC-nn). Files are under `apps/web/` unless a path says otherwise.
Screenshots (Chromium, 390×844, 768×1024, 1024×768, 1280×800, 1440×900, light and dark) are in
`docs/reviews/ux/shots/impl/`. They were taken from a throwaway script, which is not committed.

## Functional (TEC)

| ID | Disposition | What changed | Test |
|---|---|---|---|
| TEC-01 (Critical) | fixed | (a) **Precache every client asset.** `src/lib/sw-source.ts` has an `ASSETS` list that install adds one by one, so one failure doesn't stop the rest. An `astro:build:done` hook (`astro.config.mjs`, `precacheList`) fills it from the build output: every `/_astro/*.js` and `*.css` file and the current `/idx/v*/` index (34 files). `scripts/check-dist.ts` (`checkPrecache`) fails the build if the marker is left in, or if any `_astro` chunk is missing from the list. (b) **Writes are never dropped.** New `src/lib/saver.ts` is a write queue. A failed `import('./local')` isn't cached, and retries back off from 1 s to 30 s, and also run on `online` and when the tab becomes visible. Writes wait in memory, in order. Once a write has failed, the queue is mirrored to `sessionStorage` and replayed after a reload. `components/SaveNotice.tsx` shows a non-modal "Not saved yet …" line inside an always-present live region. AnswerSheet, AnswerBox and ResultsView now write only through the queue. **Root cause found on the way:** every draft write in a real (unfaked) clock failed zod validation, because `active_ms` was a fractional `performance.now()` sum (the schema wants an int). The old code swallowed that error, so in real use drafts were never saved. It is now rounded (`activeMsInt`, AnswerSheet). | `e2e/saving.spec.ts` "an exam started offline is saved and resumes after a reload" (SW active, offline, 3 rows, IndexedDB checked, reload); `apps/web/test/round-b.test.ts` "install precaches the asset list …"; build-time `checkPrecache` |
| TEC-02 (Critical) | fixed | As TEC-01. When the storage chunk 404s while online, the notice says a new version is out, to reload, and that the answers are kept in this tab and saved after the reload. The `sessionStorage` stash is replayed by `resumeStashed()` before the sheet or card reads IndexedDB, so the graded sheet comes back after the reload. | `saving.spec.ts` "an old tab after a deploy …" (route `local.*.js` → 404, answer, submit; notice visible with `data-problem="update"`; lift the route, reload, same score, `sheet:amc10-2023a` stored, notice gone) |
| TEC-03 (Major) | fixed | New `packages/local/src/concurrent.ts` (the coordinator allowed `packages/local` for this). **Drafts:** `mergeDraft` / `saveDraftMerged` write only the rows this tab changed since its last sync (`dirty`), and take every other row from the stored draft, in one readwrite transaction. A draft from a different run (another `started_at`) is reported as a conflict and isn't merged. **Graded sheets:** `putSheetMerged` never replaces a different graded sheet. The incoming one is kept beside it as `sheet:<exam>:<submitted_at>`, the CONTRACTS round-B rule. The same sheet (a rework) updates in place. **Tabs:** `src/lib/tabsync.ts` (BroadcastChannel). The other tab adopts the new rows, never its own unsaved ones. If the exam is graded elsewhere it says "This exam was graded in another tab. Reload …", and after its own submit it says "… kept as a separate copy". | `packages/local/test/concurrent.test.ts` (8 tests, including interleaved writes from two tabs); `saving.spec.ts` "two tabs on one exam": A answers 1–5, B 6–10, A picks up B's rows and answers 11, a fresh tab C shows 11/25; A submits, B is told, B submits, both sheets are stored |
| TEC-04 (Major) | fixed | Precache (TEC-01) covers the bank island chunk and the index files. While the index loads, the filter sheet's button says "Show problems", not "Show 0 problems". A failed load keeps the existing "Problems unavailable" notice. | `saving.spec.ts` "/problems works offline after install" |
| TEC-05 (Minor) | could not reproduce; test added | Cancel → focus on *Show answer without trying* worked in Chromium and WebKit, by mouse and by keyboard. No code change. | `saving.spec.ts` "Cancel on … returns focus to it" |
| TEC-06 (Minor) | fixed | `maxlength={3}` removed from the `/p` integer field (`pages/p/[slug].astro`), so "1000" reaches `validateResponse`. That gives "Enter a whole number from 0 to 999.", focuses the field, and uses no try. The answer-sheet AIME fields (`AnswerInput.tsx`) still keep only 3 digits as the student types. That's the sheet's existing behaviour, not what TEC-06 reported, and I left it unchanged. | `saving.spec.ts` "a 4-digit integer answer is refused …" (no `/api/grade` request) |
| TEC-07 (Minor) | fixed | `lib/idb-read.ts` `storageWorks()`. When it fails, the exam start text says the browser isn't letting the site store data and answers are kept only while the page stays open. A failed write shows the `blocked` notice. `lib/transfer.ts` maps a database that won't open to "This browser isn't letting the site store data …", not "could not be read". | `saving.spec.ts` "storage blocked (TEC-07)" (2 tests, `indexedDB` getter throws) |
| TEC-10 (Minor) | fixed | `playwright.config.ts`: the default port is **4410**, and `reuseExistingServer` is on only with `E2E_REUSE=1`. | every e2e run in this round (server on 4410) |
| TEC-11 (Minor) | fixed | The web server command adds `--persist-to .wrangler/e2e-state` (`.wrangler/` is git-ignored). | ran beside my own wrangler server on 4411 (own `--persist-to`) with no SQLITE_BUSY |
| TEC-08, TEC-09, TEC-13 | not done (not in batch 2) | The self-import still offers *Bring it over*. The summary doesn't count late rows. Two tabs on one **card** still keep separate cards: the queue keeps every write, but the card isn't re-read when the other tab changes it. | — |

Not covered: before hydration, the SSR'd `/p` form with no `action` still submits as a GET (TEC "not confirmed" list). If the `/problems` island chunk itself can't load (offline before the SW installs), the static shell still says "Loading problems…". There's no SSR fallback for that case.

## Spec §1: breakpoints and tokens (VIS-16, VIS-17)

- `src/styles/tokens.css` adds `--fs-statement`/`--lh-statement` (18/28, then 19/30 from 1024 px), `--measure: 64ch`, `--col-main`, `--col-aside`, `--col-sheet`, `--rail`, `--col-chart`, `--col-chart-phone`, `--tile`, `--target`, `--row-h` (52, then 44 from 640 px), `--actionbar-h` and `--fig-max-h`. There is also `--fig-cap`, the cap a figure actually gets: "none" on phones, `--fig-max-h` from 640 px.
- The literals in `components.css` (statement, choice, solution, sheet, tile, row, curve, pacing, rail) now use the tokens.
- Two panes need **width ≥ 1024 and height ≥ 480**. A phone in landscape keeps one pane (`layout.spec` "phone landscape").
- The answer sheet's columns use a container query (`.sheet { container-type: inline-size }`).

## Spec §2: problem page (VIS-01–04, VIS-14, VIS-17, WEB-09)

- **One answer panel** (`islands/AnswerBox.tsx`, `pages/p/[slug].astro`). The page is `.problem-layout` = `.problem-main` (breadcrumb, H1, attribution, statement, figure) followed by `.problem-aside` (AnswerBox), then `.problem-after` (About, the curve, Prev/Next). The DOM order is the same at every width.
- **Action bar** (`.answer-bar`): the selection ("Choose an answer ↓", which scrolls to the choices and focuses the first one, or "(B) selected"), the result line (unchanged `data-testid="result"`, live region) and the primary buttons (Submit / Try again / Show answer).
  - Below 1024 px (or below 480 px tall) the bar is `position: sticky; bottom: 0` at 56 px plus the safe area.
  - The aside, its `astro-island` and the form are `display: contents` there, so the bar's sticky containing block is the whole problem. That puts it on screen from the first line. It's sticky, not fixed, as the spec asks.
  - `html:has(.answer-bar)` gets `scroll-padding-bottom`.
- **Hint and Submit apart.** Hint and *Show answer without trying* moved to `.answer-secondary`, below the bar. The reveal keeps its confirm.
- **Desktop.** The grid is `minmax(0, var(--col-main)) minmax(20rem, var(--col-aside))` with a 48 px gap, centred. The aside is sticky under the top bar and scrolls inside itself (`max-height`, `overflow: auto`).
  - Figure choices go 3 + 2 in the aside.
  - Keyboard hints in the aside: A–E, Enter, H.
  - The A–E and H keys work only while focus is inside the panel. Single-letter shortcuts that fire anywhere on the page would fail WCAG 2.1.4, so I scoped them. That's a choice I made; the spec doesn't say.
- **Figure cap.** Statement plates get `width: min(100%, 2W + 18px, calc(var(--fig-cap) × W/H + 18px))` (`components/DiagramPlate.astro`). From 640 px the image is at most `min(60vh, 26rem)` tall. On phones the cap is off, so the C19 / 343 px column math is unchanged.
- **Figure choices grid.** `.choices-figures` is 2 across below 640 px, otherwise `auto-fill, minmax(9.5rem, 1fr)`. Each tile is a column: letter, figure, controls.
- **Choice size.** `.choice` uses `--fs-statement`/`--lh-statement` (VIS-04).
- **Viewport.** `interactive-widget=resizes-content` (`layouts/Base.astro`).
- **AIME field.** `enterkeyhint="go"` on `/p` (WEB-09). The sheet keeps `next`.
- **Deviation: choice math in display style is not done.** Choice HTML comes ready-made from `packages/render` (`problem.ts` → `renderRich(…, { inline: true })` → `katex.ts`). The web app would have to string-edit sanitized KaTeX output to change it, against the CONTRACTS round-A rule-2 spirit. **Needed in `packages/render`:** render choice math with `\displaystyle` (or `displayMode`-style fractions) in `renderRich` for `kind === 'choice'`. Then re-baseline the C15 render snapshot. Until then the choices are at statement size, but fractions still use text style.
- **Deviation (cross-package note): C19 and figure choices.** C19 measures choice figures against the 325 px phone column. In the 2-up grid a choice figure is about 140 px wide. o-0005's choice figures have no labels, so nothing fails today. C19 should use the choice cell width (≈ (343 − 8) / 2 − 12) for `choice_*` roles. Recorded for the render package owner.

**Tests.**
- `e2e/layout.spec.ts`: `/p` at 1024×768 and 1440×900 (o-0001, o-0004): figure, first choice and Submit on screen, two panes, the bar not sticky.
- `layout.spec` at 390×844 (o-0001, o-0004, o-0005): Submit in the bar on screen with no scroll; the bar on the bottom edge, ≥ 56 px; *Choose an answer* focuses the first choice; "(A) selected".
- `layout.spec`: after a miss the result and *Try again* are on screen; Hint is not in the Submit row.
- `layout.spec`: o-0005 fits in two screen heights at all four sizes.
- `e2e/plate.spec.ts`: the width rule gains the cap term, `min(column − 18, 2W, cap × W/H)`, where the cap is read from `--fig-cap` with a probe element. At 375 px the test asserts the cap is off, so the contract formula is checked exactly there. Figure-choice tiles (column layout) use the label's whole content box as the column. Nothing in it was loosened: the ±1 px tolerance and every other assertion are unchanged.

## Spec §3: exam page (VIS-05, VIS-06, VIS-07, VIS-13)

- **Layout** (`pages/exams/[contest]/[exam].astro`). The DOM order is the reading source, then the sheet, then the aside (`#exam-pacing-slot` and `<details class="exam-topics">` "Topics by problem (n)").
  - Desktop: `minmax(0, var(--col-sheet)) minmax(16rem, 1fr)`. The source line is in column 2, row 1, the sheet in column 1 across both rows, and the aside in column 2, row 2.
  - Phone and tablet: the same order, top to bottom.
- **Reading source.** One line: "Read problems: Paper · My PDF (soon) · Web page: AoPS Wiki ↗". The links are 44 px tall, and the separators are CSS with empty alt text. The sources text and the warning are in `<details>` "About these sources".
- **Fixture banner.** One line, with the explanation inside `<details>` (`Base.astro`).
- **Topics.**
  - The topics table is in the disclosure and is hidden once results show (`.exam-layout:has([data-testid="results"])`).
  - A bank link to `#p<n>` opens the disclosure: a small page script, bundled and hashed under the CSP.
  - Once graded, the topics are line 2 of each result row (`ResultsView.tsx`, `topics` added to `SheetProblem`).
- **Sheet.** `.sheet { max-width: var(--col-sheet); container-type: inline-size }`. `@container (min-width: 700px)` gives `.sheet-rows-mc5 { columns: 2 }`, so rows 1–13 are on the left and 14–25 on the right. AIME stays one column.
- **Results.**
  - Order: score, then a 5 × 5 summary strip (AIME 5 × 3). The cells are at least 44 px; each is a link to its row and shows ✓/✕/– with the number. Then the rows.
  - The rows now have `tabIndex=-1` so the strip links move focus.
  - Pacing is rendered into the aside slot (`preact` `render` in a layout effect), so on desktop it sits beside the rows and on a phone below them. Without the slot it renders inline.
  - After grading, the results heading is focused with `preventScroll` and scrolled to the top, so the strip never starts under the sticky top bar. axe flagged that as `target-size` on cell 1.
- The 48 px sticky header, the confirm dialogs, Undo and the "last changed" rule are unchanged.
- **Tests.**
  - `layout.spec`: the AMC sheet at 768×1024 and 1280×800 has all 25 rows below the sticky header and above the bottom edge, with 1–13 left of 14–25. The AIME sheet is one column.
  - Existing: `answer-sheet.spec` (pacing table, now in the aside) and `a11y.spec` sheet and results (light and dark).
- **Note.** At 1024×768 the sheet column is 672 px, below the 700 px threshold, so the sheet is one column there. That's what the spec's 700 px rule gives, and the spec only requires 768 and 1280.

## Spec §4: problem bank (VIS-08–11, WEB-08)

- **Rows** (`islands/BankFilter.tsx`).
  - The markup is ID, topics, difficulty, where.
  - Phone: a fixed 72 px grid with two lines (ID and where / badge · D · equivalent and then the topics, cut with an ellipsis, nothing wraps). Below 400 px "Rough guess" is visually hidden, but screen readers still read it.
  - 640 px and up: aligned columns, 56 px rows. 1024 px and up: `11rem 1fr 15rem 7rem` at 52 px, with a header row (`aria-hidden`, since the list isn't a table).
- **Filter sheet.**
  - Header: "Filters" and a 44 px Close button. A sticky bottom bar holds *Clear all* and *Show n problems*, which says "Show problems" while loading.
  - On tablet it is a 360 px side sheet from the right.
  - Chips name their filter type: "Contest AIME", "Year 2019" / "Years 2019–2023", "Problem #1–5", "Topic …", "Difficulty 9–10", "Rating solid only", "Figure: has one", "Where: shown here".
- **Rail.** Width `--rail`. Facet order: Contest, Difficulty, Problem #, Rating quality, Year, Topic (the first 6 plus "More topics (n)"), Figure, Where.
- **Histogram.** Each bar's button is the full 44 px height (WEB-08: "the full bar height as the target"). Bars stay about 26 px wide in the 280 px rail.
- On phones the facet checkboxes and radios are 44 px rows on a coarse pointer.
- **Tests.** `layout.spec` "bank at 390 px: every row is the same height" (all 72). The existing `bank.spec` and `focus.spec` bank sheet pass (Escape and *Show n* return focus).

## Spec §5: other pages (VIS-12, VIS-14, VIS-15, WEB-04, WEB-06, WEB-07)

- `/exams`: "Where to get copies of past exams" moved into the lede (VIS-12).
- `/`: a contest with no problems is one text line, "AMC 8 · no problems yet" (`components/DifficultyCurve.astro`, VIS-15).
- Doc pages (`.measure` directly in `main`): centred from 1440 px (VIS-14).
- **Touch targets** (WEB-06, WEB-07), below 1024 px or on a coarse pointer, as a hit area of at least `--target`:
  - breadcrumb links, `.link-btn` (Enlarge, *Show answer without trying*, *Choose an answer*), footer links, stand-alone links in a `p` or `.label`, and links that are alone in a `.rule-list` row (the offline page);
  - `details > summary`, through `min-height` and padding.

  Breadcrumb items are aligned flex items.
- Settings over HTTP (WEB-04, `islands/StorageStatus.tsx`): when `isSecureContext` is false the headline and the persist result say "Open the site over https:// to let the browser keep your data."
- **Tests.**
  - `layout.spec` "touch targets at 390 px": breadcrumbs, Enlarge (statement and choice), *Show answer without trying*, summaries, footer links, reading-source links and offline links are all ≥ 44 px.
  - `layout.spec` "no horizontal scroll from 320 to 1920 px": 10 widths × 10 pages.
  - WEB-04 has no automated test: the suite runs on loopback, which is a secure context.

## Spec §6: website metadata (WEB-10)

- `src/pages/robots.txt.ts`: `User-agent: *`, `Allow: /`. The `Sitemap:` line is added only with a real `site`.
- `src/pages/[sitemap].xml.ts`: generated at build time from the page list (`src/lib/site.ts`). `getStaticPaths` returns nothing while `site` is `trainer.invalid`, so there is no file now.
- `Base.astro`: `og:title`, `og:description` and `og:type` on every page. `<link rel=canonical>` and `og:url` appear only with a real `site`. Page descriptions were added for `/exams`, `/problems`, `/settings` and `/about/*`.
- `/favicon.ico`: a 32 px PNG-in-ICO written by `scripts/gen-icons.mjs`; the other icons it writes are byte-identical. It is linked from `Base.astro`.
- Checked by the build (`dist/client/robots.txt` and `favicon.ico` present, no `sitemap.xml`) and by the static scan, which passes. There is no e2e test for it.

## Constraints

- **CSP:** no new inline scripts or styles. The only inline styles are the existing plate and curve style attributes (allowed by `style-src-attr`). `csp.spec` passes.
- **JS budget:** `/p/*` 17.5 KB and `/exams/*` 24.1 KB gzipped up front (≤ 35 KB).
- **Static scan:** AT-M1-03 passes, 151 files.
- **Plates:** C20 in dark mode, including the zoom plate, passes (`plate.spec`).
- **Determinism digest:** unchanged.
- **Focus:** `focus.spec` passes; the new controls move focus on purpose.

## Final results (2026-11-18, last run after the last code change)

| Check | Result |
|---|---|
| `npx vitest run` | 33 files, **593 / 593 pass** (was 584; +8 `concurrent.test.ts`, +1 SW precache test) |
| `npx tsx tools/scripts/typecheck.ts` | all 13 projects ok |
| `npx biome check .` | 370 files, no errors |
| Content build + `astro build` + `check-dist.ts` | `content:build OK`; build complete, sw.js precaches 34 assets; AT-M1-03 static scan: 151 files, no answers, key lists, solutions or source maps; precache check passes |
| JS budget | `/p/*` 17.5 KB, `/exams/*` 24.2 KB gzipped (≤ 35 KB) |
| `npx playwright test --project=chromium` (port 4410) | **134 / 134 pass** (4.7 min); new: `layout.spec.ts` 19, `saving.spec.ts` 8 |
| `npx playwright test --project=webkit` | **27 / 27 pass** (determinism, grading, smoke and now `layout.spec.ts`) |

No test was skipped or weakened. The changes to existing tests:
- `plate.spec.ts`: adds the spec's height-cap term and the figure-tile column. At 375 px it now asserts that the cap is off, so the contract formula is checked exactly there.
- `round-b.spec.ts`: the install-card test now waits for the result line before it checks that writes are idle. It checked too early once writes started going through the queue.
- `playwright.config.ts`: the port, reuse and `--persist-to` changes (TEC-10/11), and `layout` added to the cross-engine specs.

Servers: only Playwright's own on 4410 and mine on 4411 (its own `--persist-to`), both stopped. 4321 and 4322 were not touched. `apps/web/dist` was rebuilt, as expected, so the public link (4322) serves the new build once it's restarted.

## Coordinator changes (packages/render, fixtures)

| Item | What changed | Test |
|---|---|---|
| VIS-04 choice math in display style | `renderRich` gains `displayStyle` (inline math gets a `\displaystyle` prefix; error messages keep the original TeX). `renderProblem` turns it on for choice fields (`packages/render/src/statement.ts`, `problem.ts`). The C15 release baseline changed for o-0001, o-0003 and o-0004 (the three with math in their choices); reviewed and refreshed with `content:build --update-snapshot` (`fixtures/content/release/render-snapshot.json`). | `packages/render/test/statement.test.ts` "choice display style"; C15 baseline tests in `tools/import/test/build.test.ts` |
| C19 for choice figures | New `PHONE_CHOICE_COLUMN_PX = 158` (`limits.ts`), measured on the built site: a choice figure renders 140 px wide at the 343 px column (2-up grid), i.e. 158 − 18 plate chrome. C19 uses it for `choice_*` roles, `PHONE_COLUMN_PX` for statement figures (`checks/diagrams.ts` `phoneColumnFor`). o-0005's choice figures have no labels, so no record changes. | `packages/render/test/round-a.test.ts` "C19 measures choice figures in the 2-up phone grid" |

After these: content build 82 pass / 6 warn / 0 fail; 44 bad fixtures OK; vitest 596/596; typecheck all; biome clean; site build + static scan OK (151 files).
