# M2 pipeline: AoPS importer and Tier C

Implements "Inbox and importer" and "Tier C" in `docs/m2/CONTRACTS.md`. Interface changes for the web side are listed under "Changes" in that file. The user guide is `docs/m2/how-to-import.md`.

Nothing in this work fetches from artofproblemsolving.com. The importer only reads files the user saved. The repo holds no real contest text: every fixture problem is made up.

## What was built

**Importer** (`tools/import/src/aops/`, run with `pnpm content:import`):

| File | Job |
|---|---|
| `html.ts` | A small, forgiving HTML parser with no dependencies. It handles implicit `</p>`/`</li>`, stray end tags, unquoted attributes, comments, raw-text `<script>`/`<style>` and entities. |
| `page.ts` | Recognises the page from h1#firstHeading, then `<title>`, then the file name: Problems, single Problem, or Answer Key page; AMC 8/10/12 (incl. Fall 2021 and pre-2002), AIME (I/II and pre-2000), USAMO, USAJMO, IMO. Builds the source URL (`…_Problems#Problem_7`). |
| `tex.ts` | LaTeX alt → math (`$…$`, `$$…$$`, `\[…\]`, `\(…\)`, bare `\begin{align*}`, undelimited with a note), prose escaping, and splitting the choice line on its (A)–(E) markers. |
| `parse.ts` | Walks the article (`.mw-parser-output`, else `#mw-content-text`, `#bodyContent`, `#content`, `<body>`) in document order into a flat stream of headings and blocks, so wrapper divs, `div.mw-heading` (MediaWiki 1.4x) and `<p>` splits don't matter. Cuts each "Problem n" section (h2, or h3 under "Day 1/Day 2") at the "Solution" link or the next heading. Parses Answer Key lists. |
| `import.ts` | The orchestrator: writes the content files, appends `problem_idx.json`, previews the publish gate, writes `build/import-report.{md,json}`. |
| `make-fixture-pages.ts` | Generates the synthetic AoPS-format pages in `fixtures/aops-pages/`. |

What the importer does, in order:

- **Statements:** prose with `\( \)`/`\[ \]` math and `{{diagram:n}}` anchors. Zero-width characters are stripped (with a note); NBSP is kept.
- **Choices:** the last complete A–E run of markers. Wrapped forms are tried first (`\textbf{(A) }`, `\mathrm{(A)}\ `, `\text{(A)}`, `{\bf (A)}`, `(\mathrm{A})`), then bare `(A)` in math or text. Choices may span several LaTeX images. Figures between markers become `choice_X` diagrams.
- **Figures:** copied byte for byte from `_files/` to `contest/<exam>/img/<sha256>.<ext>` (PNG, GIF, JPEG, SVG; at most 5 MB). They are never redrawn or re-encoded. Alt text is the page's alt when it is a description; Asymptote code, file names and missing alts become "Figure k for problem n". "Not drawn to scale" in the statement sets `not_to_scale` and puts the phrase first in the alt.
- **Keys:** `keys/<exam>.yaml`, grade `aops_import`, one entry. "C or D" on the key page becomes `accepted_alt`. An existing official-grade key is never overwritten; differences are reported.
- **Exam metadata:** `exams/<exam>.yaml`. Topic tags, links and dates someone added by hand are kept on re-import.
- **Re-importing:** idempotent. Unchanged files aren't rewritten, and the first import date is kept. `withdrawn`, `acks`, `strict_allow` and `c05_override` survive a re-import.
- **First run:** a new `content/` is seeded from `fixtures/content` (grants, links, taxonomy, problem_idx, the Tier O originals with their diagrams and release snapshot). Synthetic exams are not copied. The `user_decision` grants `aops-wiki-maa` and `aops-wiki-imo` are added if missing.
- **Refusals:** synthetic pages (variant Z) import only into `fixtures/`. Anything that can't be parsed without guessing fails that one problem with a reason: a LaTeX image without alt, more than one formula in an alt, a `<table>`/`<pre>`/MathML in the problem, choices that don't split into A–E, unbalanced braces after a split, a `\begin…\end` spanning choices, an empty choice, a figure that wasn't saved or that leaves the inbox. The rest of the page still imports.

**Schema** (`packages/content-schema`):

- `Contest` gains `usamo`, `usajmo`, `imo`, and `Variant` gains `z` (synthetic).
- `ExamAnswerFormat` adds `proof`. Tier O keeps mc5/int only.
- Grants gain kind/basis `user_decision`, tier `C` and `link_text`.
- New `KeyGrade` `aops_import` and diagram source `aops_image`.
- `ContestProblemSchema` and `ContestDiagramSchema`, with defaults for imported figures.
- Era helpers: `answerFormatFor`, `problemCountFor`, `isProofContest`, `isSyntheticVariant`.

**Checks and render** (`packages/render`):

- `TierCRecord` runs every Tier O statement check (C01–C07, C09–C16, C19, C20 when screenshots exist).
- `raster.ts` reads PNG/GIF/JPEG sizes from the header and samples the corners of a PNG for an opaque dark background.
- C06 checks raster sizes (palette PNGs included) and warns on a dark opaque PNG background.
- C07 does not demand declared labels for AoPS originals.
- C19 warns "raster figure: labels are pixels", so `tap_to_enlarge` is true.
- C14 for Tier C keeps "alt present" and "not to scale stated first" but needs no reviewer.
- C10 skips the generated fallback alt. For Tier C, "statement contains the answer" only warns, because it is the contest's own text.
- C09 and C11 understand `proof` and `aops_import`; an `aops_import` key needs an active `user_decision` grant.
- C12 adds tier C and requires a `user_decision` grant for Tier C text. It fails synthetic content outside `fixtures/`.
- Attribution links `link_text` to `source_url`.

**Build** (`tools/import/src/build.ts`, `gate.ts`, `scan.ts`, `store.ts`, `ddl.ts`, `tools/index-builder`):

- The Tier C gate (`gateTierC`): not withdrawn, exam published, statement grant `kind: user_decision`, no failing check, no math render failure. Warnings are listed, not blocking.
- `problems.json` Tier C records; `exams.json` `has_text`; bank families `usamo/usajmo/imo` and flag `hasText = 16`; variant code `z = 7`.
- Raster figures published byte for byte at `/d/<sha>.<ext>`.
- The olympiad difficulty prior lives in `core-adapter.ts` (`PROOF_PRIOR_D`).
- Proof exams get no KEYS or EXAMS entries in `keys.generated.ts`.
- The C15 release snapshot covers Tier C.
- A blocked imported exam (no key yet) or problem is reported but doesn't fail the build. M1 records still fail it.
- **Static scan:** `trackedLeaks`/`gitTrackedLeaks` fail the build if `git ls-files` lists `content/`, `content-inbox/`, `contest/*/img/` or `contest/*/<n>.yaml` outside `fixtures/`, or a saved page's `_files/` images.

**Fixtures:**

- `fixtures/aops-pages/` holds three synthetic Problems pages (AMC 10 "1999 AMC 10Z", AIME "1999 AIME Z", IMO-style "1999 IMO Z" with Day 1/Day 2 h3 problems) and two Answer Key pages, in saved-page format. They include `_files/` with a PNG, a GIF and an SVG, a nav table, a TOC, edit-section links, a script with `</b>` in a string, literal-space and `%20` image paths, mathrm, textbf and split choice lines, display math, entities and `<i>`.
- `fixtures/content` holds the importer's output for them:
  - `amc10-1999z`: 25 problems, figures in #4 (PNG), #11 (GIF, not to scale) and #17 (SVG), fraction choices in #1, #6, #12, #19 and #23.
  - `aime-1999z`: 15 problems, a figure in #4.
  - `imo-1999z`: 6 proof problems, a figure in #4.
  - All labelled synthetic, with fixture topic tags.
- A test proves `fixtures/content` equals a fresh import, and that the generator reproduces the pages byte for byte.

## Using it

```
corepack pnpm content:import                       # saved AoPS pages in content-inbox/ → content/
corepack pnpm content:import --source trivial      # the whole Trivial data set → content/
corepack pnpm content:build                        # builds content/ (the real library) when it exists
corepack pnpm content:build:fixtures               # builds fixtures/content (tests, e2e)
```

Regenerate the synthetic fixtures:

```
npx tsx tools/import/src/aops/make-fixture-pages.ts
npx tsx tools/import/src/import-cli.ts --inbox fixtures/aops-pages --out fixtures/content --date 2026-11-19
npx tsx tools/import/src/build.ts --fixtures --update-snapshot
```

## Limits and open points

- **Not tested on real pages.** The parser was built from knowledge of the MediaWiki saved-page format and synthetic pages, not from a real saved AoPS page. Run the first real import with `--dry-run` and read the report.
- **Hard pages fail rather than import.** Problems whose choices are a single Asymptote picture, tables, and multi-formula alts are skipped with a reason, not imported. Real pages may contain macros KaTeX lacks or strict-mode warnings (C01/C02); those problems import but are blocked at build, and the report names them.
- **Warnings don't block Tier C.** Asking for a per-record acknowledgement does not scale to thousands of imports. C15 still lists every Tier C record whose rendered HTML changes after a renderer upgrade.
- **Raster label size isn't measured.** Every raster figure gets "Tap to enlarge". C20 for raster figures is enforced by the web e2e (CONTRACTS round-A rule 5), as for SVG; the pipeline only warns on an opaque dark PNG background.
- **Olympiad difficulty is a fixed prior.** It is a START value; there is no calibration data.
- **Partial sqlite store.** `build/content.sqlite` records Tier C as the tier of the exam slot's `problem` row plus check results. Statement text is not stored there; the YAML in `content/` is the source.
- **Duplicates come from the page title.** AMC 10/12 duplicate detection is the published `statement_hash`, and the web does the dedupe.
- **Shared ownership.** `tools/index-builder` and `tools/review` were edited (families, flag, a Tier C view in the review server). Both are pipeline tools from M1.

## Test results (2026-11-19, after the Trivial import)

- `npx vitest run`: 38 files, 844 tests, all pass after `content:build:fixtures`. The web unit tests (`apps/web/test/bank.test.ts`, `speech.test.ts`) read `apps/web/src/data/generated/`, so they expect fixture data there; with the real library generated, 4 of them fail on counts.
- `npx tsx tools/import/src/check-bad.ts`: 44 bad fixtures, 0 problems.
- `npx tsx tools/scripts/typecheck.ts`: every project ok.
- `npx biome check .`: clean except a stray `r.json` at the repo root (a Hugging Face API listing, created 13:54 and not by this work; delete it or ignore it).
- **Real library** (`content:build`):
  - OK. 16,811 contest problems (Tier C) and 5 originals published; 1,268 exams, of which 1,060 are complete (`has_text`).
  - Checks: 274,979 pass, 1,375 warn, 158 fail. Every fail is a blocked record listed in the report.
  - Build time: 410 s cold with the check workers, 117 s from the check cache. Memory stays under 2 GB.
  - Outputs: `problems.json` 135 MB, `exams.json` 6.7 MB, `keys.generated.ts` 1.8 MB, public static files 1,225 (limit 18,000).
- **Site build** (`pnpm --filter @trainer/web build`):
  - Astro renders every page in 3 min 18 s; `dist/` has 19,447 files and 573 MB.
  - Then the web's own static-file budget hook (`apps/web/astro.config.mjs`, limit 18,000) fails the build: 19,433 is not below 18,000.
  - The pages are complete and the local server serves them. The real 2023 AMC 10A #1 is at `/p/amc10-2023a-1`.
  - Raising that budget, or paginating, is the web owner's decision. Cloudflare's per-deployment limit is 20,000 files, so there is very little headroom.

## The Trivial import (whole library)

`corepack pnpm content:import --source trivial` (`tools/import/src/trivial/import.ts`, CLI in `tools/import/src/import-cli.ts`) reads the local copy of the Trivial data set at `content-inbox/trivial/public/data/`. Nothing is fetched.

**What it reads**

- `aops/<YYYY>_<Test>.json`: AoPS Wiki tests, pre-rendered HTML with `\( \)` math. 407 files: AHSME, AJHSME, AMC 8/10/12 (incl. Fall 2021 and 2002 10P/12P), AIME, USAMO, USAJMO, IMO.
- `tournaments/<YYYY>_<Org>_<Round>.json`: tournament problem sets. 861 files: HMMT, PUMaC, SMT, BMT, CMIMC, CMM, CMWMC, DMM, MMATHS, GiM.
- `tournaments/index.json`: the data set's difficulty ratings for tournament problems, kept as `source_rating`.
- `allproblems.json`, `allpages.json` and `categories.json` are indexes only; every test they list is in the per-test files.

**What it writes:** the same files as the AoPS page importer (exams, keys with grade `aops_import`, one Tier C record per problem, figures copied byte for byte) into `content/`.

**Formats**

- `mc5` for AMC-style contests and `int_0_999` for AIME.
- `proof` (no key) for USAMO, USAJMO and IMO.
- Tournaments: `int` for an integer answer, `expr` for an exact expression, `open` when the data has no answer.

**Duplicates**

- A data entry with only a `page` points at another test's problem: it becomes `dup_of` that problem.
- The statement hash (text plus figure sha256s) runs across all contests. Every repeat becomes `dup_of` the earliest copy (by year, then AHSME, AJHSME, AMC 8, AMC 12, AMC 10, AIME, olympiads, tournaments).
- A dup record stores no text: the loader fills it in from the canonical record.

**Refusals:** a problem is skipped, with its reason in the report, when:

- its text can't be split without guessing (choices that don't split into A–E, a `<pre>`/table);
- KaTeX can't render a span (the failing TeX is listed);
- a figure is missing;
- its answer is invalid (voided: 2025 AMC 12A #25 has no correct choice);
- or one of the accuracy audits fails (another session added audits (a)–(e): title, year and count agreement, answer format, the letter boxed in the AoPS solutions vs the key, and no repeated hash outside `dup_of`).

Community solutions are never stored. The importer reads them only to extract the boxed letter for audit (c).

**Resumable:** each test's parse is cached in `build/trivial-cache/<sha>.json`, keyed by the test file's sha256 and the importer version. An interrupted import resumes, and an unchanged re-run takes about 30 s and writes nothing.

**Real library vs fixtures**

- `content:build` builds `content/` when it exists. `content:build:fixtures` (or `build.ts --fixtures`) builds `fixtures/content`.
- `content/` holds the import plus the five originals.
- The synthetic `*-1999z` exams and the M1 placeholder-key exams (`amc10-2023a`/`aime-2024i` with placeholder keys) exist only in the fixtures. The real `amc10-2023a` and `aime-2024i` come from the import, with keys graded `aops_import`.

**Scale work** (about 17k problems on a 6 GB machine)

- **Rendering memos.** KaTeX span rendering is memoized (short spans, 20k entries), and so are the sanitizer and canonical-HTML passes (fragments up to 6 KB, 20k entries).
- **C01 reuses renders.** C01 now uses the publication render of a field that rendered cleanly.
- **The memory leak.** DOMPurify on jsdom walks every fragment with a NodeIterator that jsdom tracks through a WeakRef. WeakRef targets live until the current synchronous job ends, so a single long synchronous check loop kept every parsed fragment alive, about 1 MB per problem, and ran out of memory. The build and the importer now yield to the event loop every 100 records (`checkAllAsync`). KaTeX fragments are also sanitized in place in a detached `<div>`, which produces the same output.
- **Diagnostics.** `content:build` logs progress and its build time. A run that ends without its OK/FAILED line exits non-zero.
- **Report.** `content:build` folds its publish results into `build/import-report.md`, filling the "Blocked" and "Will publish" columns, so no second check pass is needed.
