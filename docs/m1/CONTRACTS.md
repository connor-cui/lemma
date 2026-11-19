# M1 interface contracts

These are the shared conventions that let separate workers build M1 packages in parallel. The spec is `docs/blueprint/final_blueprint.md`; when it and this file disagree on a cross-package detail, this file wins for M1, so the code stays consistent. Record any deviation in your own file, `docs/m1/deviations-<worker>.md` (`core`, `content`, `local`, `web`), one bullet per deviation with the reason.

## Toolchain
- Node 24, pnpm 10.20.0. Run it as `corepack pnpm …` (set `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`). TypeScript 6, strict. Tests use Vitest 5 (root `vitest.config.ts` picks up `packages/*/test/**/*.test.ts`, `tools/*/test/**/*.test.ts` and `apps/web/test/**/*.test.ts`).
- Workspace package names: `@trainer/core`, `@trainer/content-schema`, `@trainer/render`, `@trainer/local`, `@trainer/viewer`, `@trainer/db`, `@trainer/web`, `@trainer/tools-import`, and so on. Each package has a `package.json` with `"type":"module"`, `"exports": {".": "./src/index.ts", "./*": "./src/*.ts"}` (TS source consumed directly, no build step), and a `tsconfig.json` extending `../../tsconfig.base.json`.
- Scripts under `tools/` run with `tsx`.
- Asymptote and dvisvgm are **not installed** on this machine. `pnpm asy:render` must detect that, print a clear message and exit 0 without rendering. M1 fixture diagrams are hand-authored SVG (`method: original`, `source: svg`).
- Do not add dependencies with native builds. Use `node:sqlite` (built into Node 24) for `build/content.sqlite`.

## IDs
- `exam_id`: `amc8-2024`, `amc10-2023a`, `amc12-2023b`, `aime-2024i`, `aime-2024ii`, `amc10-2021fa` (Fall A), `amc10-2021fb`, `amc12-2001` (no variant).
- Tier B `problem_id` = `${exam_id}-${n}`, for example `amc10-2023a-14`.
- Tier O `problem_id` = slug = `o-0001` …; on-screen URL `/p/o-0001`.
- `problem_idx`: a stable, append-only integer assigned in `content/problem_idx.json` (`{problem_id: idx}`). The build fails if an existing mapping changes.

## Content source (`CONTENT_DIR`, default `fixtures/content`)
```
fixtures/content/
  rights/grants.yaml        # grant records: id, kind (own|maa|none), covers [layers], attribution text
  exams/<exam_id>.yaml      # Tier B exam metadata: contest, year, variant, label, n_problems,
                            # answer_format (mc5|int_0_999), links {aops:{slug,verified_by,verified_at}, live:{...}},
                            # problems: [{n, topics:[...], techniques:[...]}]
  keys/<exam_id>.yaml       # answer-key double entry: grade (official_double|placeholder), entries:[{entered_by, booklet_sha256, answers}] ×2
  problems/<id>.yaml        # Tier O problem: see the content-schema zod definitions
  diagrams/<file>.svg       # hand-authored originals; sha256 recorded in the problem YAML
  problem_idx.json
```
**M1 fixture exams (D12 default, pending the user's choice):** `amc10-2023a` and `aime-2024i`. We do not have verified keys, so their key files use `grade: placeholder` with synthetic answers. C11 passes `placeholder` only when `CONTENT_DIR` resolves to `fixtures/`; with any other content directory it fails. Every UI showing a placeholder-keyed exam shows a "Practice answer key: still being checked." banner (wording changed in visual round B, RB-BRAND-01; was "Fixture data: answer key not verified").

## Build outputs (`pnpm content:build`)
All of these are git-ignored and regenerated on every build.
- `build/content.sqlite`: normalized store (problems, exams, diagrams, checks).
- `build/check-report.json`: `[{record, check, result: pass|warn|fail, message}]`.
- `apps/web/src/data/generated/problems.json`: Tier O records that passed the publish gate. **No answers, hints or solutions.** Shape: `{id, slug, idx, tier:'O', format, statement_html, choices:[{label, html}] | null, diagrams:[{n, role, url:'/d/<sha256>.svg', width, height, alt, long_desc_html, not_to_scale, tap_to_enlarge}], topics, techniques, difficulty:{b, sd, d, state, equiv}, attribution_html}`.
- `apps/web/src/data/generated/exams.json`: Tier B exams. Shape: `{exam_id, contest, year, variant, label, n_problems, answer_format, key_grade, links:{aops_exam_url?, live_exam_url?, aops_solution_url_template?} | null, problems:[{problem_id, idx, n, topics, techniques, difficulty:{b, sd, d, state, equiv}}]}`. Links appear only when C18 passes.
- `apps/web/src/data/generated/equivalents.json` and `apps/web/src/data/generated/meta.json` (`{release_id, content_hash, built_at, idx_version}`).
- `apps/web/public/idx/v<hash>/<family>.json`: the bank index (families `amc8`, `amc10`, `amc12`, `aime`, `orig`). Tuples `[problem_idx, year, variantCode, number, topicMask, techMask, d20, stateCode, flags]`.
- `apps/web/public/d/<sha256>.svg`: sanitized diagrams.
- `apps/web/src/lib/keys.generated.ts`: `export const KEYS: Record<string, {format:'mc5'|'int_0_999', answer: string, accepted?: string[]}>`, `export const EXAMS: Record<string, {contest:string, problem_ids:string[]}>` and `export const SOLUTIONS: Record<string, {hints:{level:number, html:string}[], solution_html:string}>` (Tier O only). It is imported **only** by Worker endpoints.

## `@trainer/core` (pure TS, no DOM; used by the browser, the Worker and the tools)
Signatures the other packages rely on:
- `config/defaults.ts`: every START value, as named exports.
- `difficulty/scale.ts`: `priorLogit(contest: Contest, n: number, year?: number): {b:number, sd:number}`, `toDisplay(b:number): number` (0–10, 0.25 steps), `fromDisplay(d:number): number`.
- `difficulty/state.ts`: `ratingState(sd:number, nClean:number): 'rough'|'early'|'solid'` and `stateLabel(state)`, giving "Rough guess", "Early rating" or "Solid rating".
- `difficulty/equivalents.ts`: `positionEquivalent(d:number, table: EquivalentsTable): string` (for example "about AMC 10 #14") and `buildEquivalents(...)`.
- `grading.ts`: `normalizeResponse(format, raw): string|null` and `gradeOne(key, response): boolean|null` (null = blank). AIME treats "7", "07" and "007" as equal.
- `scoring.ts`: `officialScore(contest, results: (boolean|null)[]): number` (AMC 6/1.5/0; AIME = number correct).
- `surface.ts`: `surfaceFor(item, ctx): ProblemSurface` exactly as in blueprint §10.3.
- `attempt/outcome.ts` and `attempt/clean.ts`: outcome classification and `isClean` per §8.3.
- `pacing.ts`: per-problem splits from `answered_at_ms` per §8.9.4.
- `rng.ts`: a seeded PRNG (mulberry32 or splitmix32) plus `softmaxPick(weights, seed)`, deterministic across engines (integer math or carefully ordered float ops, no `Math.random`). `math/exp.ts`: a deterministic `exp`.
- `types.ts`: `Contest = 'amc8'|'amc10'|'amc12'|'aime'`, `ItemMeta`, `AnswerFormat` and so on.

## API (Worker endpoint inside the Astro app)
`POST /api/grade` exactly per blueprint §10.5. Validate with zod: at most 30 items, and every `problem_id` must exist in `KEYS`. Response headers are set in code (`Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, CSP `default-src 'none'`). Only same-origin requests are accepted (check `Origin`).

## Ownership (one writer per path)
- core worker: `packages/core/**`
- content worker: `packages/content-schema/**`, `packages/render/**`, `tools/import/**`, `tools/index-builder/**`, `tools/asy-sandbox/**`, `tools/review/**`, `fixtures/content/**`, `fixtures/bad/**`
- local/viewer worker: `packages/local/**`, `packages/viewer/**`, `spike/**`, `fixtures/viewer-textlayers/**`
- web worker (later): `apps/web/**`, `e2e/**`, `playwright.config.ts`, `lighthouserc.*`, `tools/bench/**`, `.github/**`
- coordinator: root files, `docs/**`, `packages/db/**`
**Dependencies are already installed** (see each `package.json`). Do not run `pnpm add` or `pnpm install`: parallel installs corrupt the shared lockfile. If you truly need a new dependency, write it in your deviations file and the coordinator will install it. Never edit another worker's paths. If you need something from another package that isn't there yet, code against the signature above and note it in your deviations file.

## Round-A fix contract (coordinator, after docs/reviews/*-A.md)

These rules bind the round-A fixers. Each fixer owns only the files listed for it in its brief.

1. **Difficulty D is rounded once, at display time** (GRD-A-01/02/14).
   - `difficulty.d` in `problems.json`, `exams.json` and the bank index is the **unrounded** clamped D (`clamp(toDisplayRaw(b))`), stored to 3 decimals. No `toDisplay()` (0.25-rounded) value is ever stored.
   - Every surface that shows or bins a D (badge, curve bin, bank D facet and its filter, "This problem" marker) uses `displayForState(d, state)` from `@trainer/core`. The bank index's quantized `d20` field is derived from the unrounded D.
   - `difficulty.equiv` is computed by the build as `positionEquivalent(displayForState(d, state), table)`, so the text matches the number shown. Equivalents tables are built from unrounded D.
2. **Statement HTML is final when it leaves the render pipeline** (REN-A-03). The render package emits each display-math wrapper as
   `<div class="math-display" tabindex="0" role="group" aria-label="Equation (scrolls sideways if wide)">` *before* sanitizing, and the KaTeX profile allows exactly these attributes on that element. The web app never string-edits `statement_html` (splitting at `<div class="diagram-anchor" data-diagram="n"></div>` boundaries is allowed; the pieces are inserted verbatim).
3. **Diagram layout constant** (DIA-A-01/02/09). Plate chrome is 8 px padding + 1 px border on each side = **18 px**. The rendered image width is `min(column_width − 18, 2 × natural_width_px)`; at the 343 px phone column that is `min(325, 2W)`. C19 computes `label_px_rendered = label_px_natural × min(325 / W, 2)` (W = natural width in CSS px). The constant `PLATE_CHROME_PX = 18` lives in `packages/render` and is mirrored by a comment in the plate CSS; the web e2e asserts the rendered image width at 1280 and 375 px.
4. **Choice diagrams** (DIA-A-05). `problems.json` `diagrams[]` carries every published statement **and** choice diagram, with `role` = `statement` | `choice_A` … `choice_E`. The web app renders `choice_X` diagrams inside choice X's label (on a plate, same zoom behaviour) and statement diagrams as now.
5. **C20 is enforced by the e2e, not the content gate** (DIA-A-04). The content gate can't screenshot. The e2e iterates every published problem page with diagrams (from `problems.json`), every plate including the opened zoom plate, in dark theme, and fails on any C20 failure. The pipeline documents this in its deviations file.
6. **Dispositions.** Fixers do not edit the review files. Each writes `docs/reviews/fixes-A-<owner>.md` with one row per finding they handled: `ID | Disposition (fixed / partly fixed / deferred / rejected) | What changed (file:line) | Test that proves it`. The coordinator merges these into the review tables.

## Round-B fix contract (coordinator, after docs/reviews/*-B.md)

Binding for the round-B fixers, in addition to the round-A contract above.

1. **Bank index D** (GRD-B-03). The tuple field `d20` becomes `dMilli` = `Math.round(d × 1000)`, where `d` is exactly the stored `difficulty.d` (3 decimals) used in `problems.json`/`exams.json`. The tuple order is otherwise unchanged: `[problem_idx, year, variantCode, number, topicMask, techMask, dMilli, stateCode, flags]`. The bank decodes `d = dMilli / 1000` and then applies `displayForState`, so the bank and the problem page show the same value for every D and state.
2. **Merge never loses device data** (GRD-B-01/02). Applies to transfer codes and backup `merge`:
   - **Graded sheets:** the device's `sheet:<exam>` is never replaced or nulled by an import. A different incoming sheet is kept alongside, as `sheet:<exam>:<submitted_at>`. An incoming `null` never deletes anything.
   - **Learner state:** the higher `state_version` wins. On a tie, the later timestamp wins. Anything else counts as a conflict and needs `force`.
   - **Attempts:** take the union by key, and reject keys whose time is more than 1 day in the future. If the union would exceed `ATTEMPTS_CAP`, the import is a conflict that needs `force`; device attempts are never pruned silently.
   - Every overwrite or prune that does happen under `force` is counted in the returned summary.
3. **Service worker and takedown** (GRD-B-04):
   - The cache name includes the release id.
   - `activate` deletes every cache that isn't the current one.
   - A network 404 or 410 for a navigation deletes that URL from the cache before the 404 page is returned.
   - Offline navigation to an uncached URL shows a small offline page, not the landing page (UI-B-08).
4. **Technique tags are hidden until the problem is resolved** (UI-B-02). This follows the §8.6 hint ladder, where tags are hint level 2. The coordinator resolves the §8.6/§9.3 conflict in favour of §8.6. Tags show after resolution and in the bank's filters, but never as a label on an unresolved `/p` card.
5. **C15 baseline** (REN-B-05). The pipeline writes and keeps `fixtures/content/release/render-snapshot.json` (and the same path under a real `CONTENT_DIR`). From then on, a renderer change lists every record whose render hash changed.
6. **Dispositions:** as in round A. Each fixer writes `docs/reviews/fixes-B-<owner>.md`.

## UX round 1 contract (coordinator, after docs/reviews/ux/*)

1. **Layout spec** `docs/design/layout-spec.md` decides layout; components use its tokens (`tokens.css`).
2. **Choice figures and C19.** Figure choices render in a 2-up grid on phones. C19 checks `choice_*` diagrams against `PHONE_CHOICE_COLUMN_PX = 158` (image 140 px at the 343 px column) and statement diagrams against `PHONE_COLUMN_PX = 343`. If the figure-choice grid CSS changes, re-measure and update the constant; `e2e/plate.spec.ts` asserts the real width.
3. **Choice math** renders in display style (`renderRich(..., { inline: true, displayStyle: true })`). Any renderer change that alters published HTML shows up in C15; refresh the baseline only after reviewing the listed records.
4. **Saving.** All island writes go through `apps/web/src/lib/saver.ts`; the service worker precaches every client chunk of the release (the build fails if one is missing). Concurrent tabs follow `packages/local/src/concurrent.ts`: per-row writes, a second graded sheet kept as `sheet:<exam>:<submitted_at>`, BroadcastChannel notices.
5. **Round B saving rules** (`docs/reviews/ux/fixes-B.md`).
   - Every draft delete names its run (`started_at`) and deletes only that run (`deleteDraftIf`).
   - Submit is one unit: the graded sheet is written and this run's draft is deleted in **one** transaction (`submitSheetMerged`). If the sheet can't be stored, the draft stays.
   - Writes set aside for lack of space are also kept in `localStorage` (they survive a closed tab) and replayed on the next load. Pending writes are stashed to `sessionStorage` on `pagehide` and `visibilitychange: hidden`.
   - A closed IndexedDB connection (`close`, `versionchange`, `InvalidStateError`) is dropped and reopened once before a write is judged.
   - Runs kept aside are the setting `run:<exam>:<started_at>`, so backups and transfer codes carry them; the exam page lists them under "Other runs on this device".
6. **Service-worker cache names** carry the release id **and** a hash of the asset list. Activate copies visited pages, fonts, diagrams and icons from the previous release's cache into the new one (not release chunks or old index versions), keeps the previous cache one more release, and deletes older ones. A 404/410 still removes a page everywhere.
5. **Visual redesign** (`docs/design/visual-spec.md`) decides appearance; `layout-spec.md` keeps the functional rules. Where they differ on appearance (empty contests hidden, doc pages left on the grid), visual-spec wins.
6. **Diagram plates**: background stays `#FBFAF7` in both themes (C20 compares figure pixels across themes, diagrams are transparent); plate corner radius ≤ 6 px so the C20 corner sample stays inside the plate.
7. **Product name** lives only in `SITE_NAME` (`apps/web/src/lib/site.ts`); title, wordmark, footer and the generated manifest read it.
