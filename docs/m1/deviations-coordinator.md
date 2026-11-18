# Coordinator deviations (M1)

- `packages/db`: Drizzle cannot emit `WITHOUT ROWID`. `scripts/without-rowid.ts` (logic in `src/without-rowid.ts` since round A, which also handles drizzle-kit's `__new_<table>` rebuilds and exits 1 if a listed table would stay a rowid table) post-processes generated migrations for the six tables Appendix A.2 marks (`attempt`, `practice_session`, `override_event`, `miss_note`, `bookmark`, `beacon_batch`). Verified by applying the migration in `node:sqlite`.
- `packages/db`: `user` is a one-column stand-in until Better Auth generates its tables in Phase 4. M1 has no accounts.
- `tsconfig.base.json`: `allowImportingTsExtensions` is on (with `noEmit`), so workspace packages can import `./x.ts` directly and run under tsx/Vite without a build step.
- Asymptote and dvisvgm aren't installed, so M1 diagrams are hand-authored SVG originals and `pnpm asy:render` is a detect-and-skip.
- D12 (fixture exams) has no answer from the user yet. M1 uses `amc10-2023a` and `aime-2024i` metadata with synthetic placeholder keys (`grade: placeholder`), and those keys are rejected outside `fixtures/`.
- C19: removed the blueprint's double pt→px conversion in `labelPxAt343` (it overstated label size by 4/3).

## Integration (after the package and web workers)

- `pnpm-workspace.yaml`: `packageExtensions` adds `tslib ^2.6.0` to `@paulirish/trace_engine`, which uses tslib without declaring it and otherwise resolved `tslib@1.14.1` (Lighthouse LCP then failed with "tslib_1.__spreadArray is not a function"). Verified: the package now resolves tslib 2.9.1 with `__spreadArray`. Lighthouse itself still can't spawn Chrome in this sandbox; CI on Linux runs `pnpm lhci`.
- `packages/core` `softmaxPickTopK`: one pass with a sorted buffer of size K instead of sorting every candidate (the web worker measured ~2 ms for 7k candidates). Same order rule (quantized score, ties to the lower index); a new test compares it with the full sort on 300 random tie-heavy cases. `tools/bench` now calls core's function instead of its own copy; full-path p99 ≈ 2.0–2.4 ms (target 5 ms).
- START persistence constants (`ATTEMPTS_CAP`, transfer, install-prompt, backup-nudge, `DAY_MS`, `DAY_EPOCH_MS`) moved into `packages/core/src/config/defaults.ts`; `packages/local/src/defaults.ts` re-exports them via the `@trainer/core/config/defaults` subpath (so the local bundle doesn't pull all of core). `DB_NAME`/`DB_VERSION` stay local.
- `typecheck` script: there is no root solution tsconfig, so `tools/scripts/typecheck.ts` runs `tsc -p` on every project with a tsconfig (13 projects).
- `biome.json`: folder-style ignores (Biome 2.6 `useBiomeIgnoreFolder`), and Markdown plus the drizzle-generated `packages/db/migrations` are excluded from formatting. The nested `apps/web/biome.json` from the web worker stays.
- Fonts: `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono` and `@fontsource/source-serif-4` (5.x, OFL) are installed in `apps/web` and imported in `layouts/Base.astro` (latin subset; Plex Sans 400/600, Plex Mono 400, Source Serif 4 400/400-italic/600). The files are bundled same-origin by Vite, so nothing is fetched from a font CDN. This replaces the web worker's system-font fallback.
- Delivered with M1 (§18.3 "Also delivered"): `docs/rights/maa_request_draft.md` and `docs/runbooks/takedown.md`.

## Round A integration

- `apps/web/src/islands/AnswerBox.tsx`: the form carries `data-local="saving" | "idle"` while the attempt and card writes to IndexedDB are in flight. The integrated e2e run showed two intermittent failures (storage notice on `/`, reload resume after a miss): the test navigated before the write finished, and a navigation can abort an unfinished IndexedDB transaction. The e2e now waits for `idle` before navigating (`a11y`, `focus`, `persistence` specs); 15/15 repeated runs pass under parallel load. Product note: a student who leaves the page within the few milliseconds of the write can lose that one attempt. A visible "Saved on this device" cue or a `pagehide` flush is a Phase 2 item.
- A stray `wrangler dev` left running by a round-A reviewer used about 70% of a core and pushed the AT-M1-14 full-path p99 to 4–6 ms. With it stopped, three runs give 1.8–2.0 ms (grade p99 ≈ 0.5 ms). Reviewer briefs now say to stop servers with `taskkill /T` (the whole tree).
- Round B (REN-B-11d): `packages/render` pinned `@types/jsdom` from `latest` to `30.0.0` (the version already installed) and refreshed the lockfile; `pnpm install --frozen-lockfile` passes.
- Round B product decision: in *Take as exam*, answers entered or changed after time's up don't count toward the official score (as in the real contest). They're graded, shown as "after time", with the score they would have given. Technique tags stay hidden until a problem is resolved (round-B contract item 4, §8.6 over §9.3).
