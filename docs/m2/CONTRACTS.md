# M2 contract: contest library, shuffler, split-screen mock exam

Date 2026-11-19. Builds on `docs/m1/CONTRACTS.md`; where they differ on these features, this file wins.

## User decisions (recorded)

- **Real contest problems are in scope:** every year, every test and every problem of AMC 8, AMC 10, AMC 12, AIME, USAJMO, USAMO and IMO. The source is AoPS Wiki pages.
- **No permission request.** The user decided not to seek permission (2026-11-19). That decision is recorded in the content repo's `rights/grants.yaml` as a grant with `kind: user_decision`.
- **No automated fetching from AoPS.** Its `robots.txt` disallows AI crawlers, and wiki pages return 403 to automated requests. The user saves pages in their own browser (File → Save page as, "Webpage, complete"). Lemma imports those files. Nothing in this repo fetches AoPS.
- **Never committed.** Imported problem text and images live only in the private content directory (`content/`, git-ignored) and the build output. Fixtures in this repo use synthetic, made-up problems in AoPS page format.

## Inbox and importer (owner: pipeline)

- **Inbox:** `content-inbox/` at the repo root, git-ignored. Each saved page is `<name>.html` plus its `<name>_files/` folder of images.
- **Command:** `pnpm content:import` (`tools/import/src/aops/import.ts`). It reads every page in the inbox and recognises two kinds of pages from the page title:
  - **Problems pages:** "YYYY AMC 10A Problems", "YYYY AIME I Problems", "YYYY USAMO Problems", "YYYY IMO Problems" and so on.
  - **Answer Key pages:** "YYYY AMC 10A Answer Key" and so on.
- **What it writes into `CONTENT_DIR`:**
  - `exams/<exam_id>.yaml`, metadata as now.
  - `keys/<exam_id>.yaml`, the answers parsed from the Answer Key page, with `grade: aops_import`.
  - `contest/<exam_id>/<n>.yaml`, one per problem: statement TeX, choices, diagrams and the source URL.
  - `contest/<exam_id>/img/<sha256>.<ext>`, the diagrams copied from `_files/`.
- **Statement text:** AoPS shows LaTeX as `<img class="latex" alt="$…$">`. The importer replaces each image with the TeX from its `alt`, so statements stay build-time KaTeX. Asymptote and other figures are images, not LaTeX. They are kept byte-for-byte as raster images (PNG, SVG or GIF), never redrawn and never AI-generated. The C06 hash and C14 alt-text rules apply, and alt text is the AoPS `alt` when present, otherwise "Figure n for problem n". Choices come from the `\textbf{(A) }…\qquad…` line, split on the `(A)`–`(E)` markers.
- **Failures:** anything that won't parse is reported with the page and problem number, and the importer keeps going. A problem that fails to parse is skipped, never guessed.
- **IDs:**
  - `exam_id` follows M1: `amc8-2019`, `amc10-2023a`, `amc12-2023b`, `aime-2024i`, `usamo-2023`, `usajmo-2023`, `imo-2023`.
  - `problem_id` = `${exam_id}-${n}`, the same id Tier B already uses, so saved attempts line up.
  - Every new problem is appended to `problem_idx.json`; existing entries never change.
- **Contests:** AMC 8, 10, 12 (mc5, 25 problems), AIME (int_0_999, 15), USAMO/USAJMO (proof, 6), IMO (proof, 6). Proof problems have no key.

## Tier C (owner: pipeline; schema in `packages/content-schema`)

- `tier: 'C'`: a contest problem with its full text, `attribution_html` = "© MAA · from the AoPS Wiki (link)" (IMO: "© IMO · from the AoPS Wiki (link)"), and `source_url`.
- **Publish gate:** Tier C is published when its grant (`kind: user_decision`) covers it. Answer-giveaway checks (C08/C09) apply to statements and choices.
- **New answer format:** `proof`, with no grading. The UI offers self-assessment instead (not tried / idea / solved / written up).
- **Output:** `problems.json` gains Tier C records with the same shape as Tier O plus `tier:'C'`, `exam_id`, `n`, `source_url`. As for Tier O, no answers, hints or solutions. Grading goes through `/api/grade` with keys in the Worker bundle, as now.
- **Exams:** `exams.json` gains `has_text: true` when every problem of the exam has a Tier C record. The bank index gains families `usamo`, `usajmo`, `imo`, and `aime`/`amc*` rows get a `hasText` flag bit.
- **Static scan:** no key list or answer appears in `dist/`, unchanged. Add a check that `content/`, `content-inbox/` and imported images never appear in `git ls-files`.

## Web (owner: web)

- **Problem pages:** `/p/<exam_id>-<n>` renders Tier C exactly like Tier O (statement, plates, choices, the answer panel). The difference: no hint ladder, and "Solution on AoPS ↗" links to the source page's problem section.
- **Shuffler at `/shuffle`:**
  - **Filters:** contest (multi), year range, problem-number range, topic, difficulty, and "only problems with text".
  - **Queue:** a seeded shuffle of the filtered pool with no repeats until the pool is exhausted. It removes AMC 10/12 duplicates (same problem in both, matched by statement hash). An optional "more of what I missed" toggle weights toward misses and skips.
  - **One problem at a time:** the format-aware answer (A–E, a 0–999 integer, or proof self-assessment), retry-before-reveal as on `/p`, plus Skip, Next and a streak counter.
  - **Each problem shows** its source line ("2019 AMC 10B #17"). Keyboard: A–E, Enter, N for next, S for skip.
  - **State:** stored on the device (IndexedDB, through the saver). Filters live in the URL.
- **Split-screen mock exam** on `/exams/<contest>/<exam>`, when `has_text` (otherwise the M1 answer-sheet page stays):
  - **Left: the question.** One problem at a time, with ← and → arrows on both sides of the question header and the arrow keys (off while an AIME field has focus).
  - **Right: a stationary answer list** for all questions. Each row has the number, the chosen letter or integer, a flag and a blank marker. Clicking a row jumps to that question. The list stays fixed while questions change.
  - **Answering:** in the question view, or straight in the list row.
  - **Per device:**
    - **≥ 1200 px:** a 340 px rail.
    - **840–1199 px:** a 65/35 split. The 25 AMC rows fit on screen (two columns of 13 + 12, or compact 30 px rows on short screens).
    - **< 840 px:** a bottom bar with Prev, a "Q 7/25 · 7 blank" chip that opens the list as a bottom sheet (5×5 tiles), Flag and Next.
  - **Unchanged:** timer, pacing, submit, scoring (6 / 1.5 / 0), results and rework, two-tab safety and the saver.
  - **Proof exams** (USAMO/IMO): Day 1 / Day 2 (3 + 3), a 4.5 h timer per day, and self-assessment chips in the list instead of answers.
- **Fixtures:** the e2e tests use the synthetic Tier C fixture exam (`fixtures/content` and an AoPS-format fixture page in `fixtures/aops-pages/`). No real problem text in the repo.

## Changes (pipeline, 2026-11-19)

All additive and backward compatible: M1 fields, ids and file shapes are unchanged.

- **Synthetic exams.** New exam variant `z` for made-up fixture exams (`amc10-1999z`, `aime-1999z`, `imo-1999z`). It never collides with a real exam id. Labels read "1999 AMC 10 (synthetic)". C12 fails any `z` exam or synthetic Tier C record outside `fixtures/`. `taxonomy.json` `variant_codes` gains `z: 7`.
- **Bank index.** `FAMILIES` is append-only and becomes `amc8, amc10, amc12, aime, orig, usamo, usajmo, imo`, so one file per family (the olympiad files are `[]` until something is imported). `flag_bits.hasText = 16` is set on every row whose problem has a published Tier C record (proof rows included).
- **`problems.json` Tier C records** carry, besides the contract fields (`tier:'C'`, `exam_id`, `n`, `source_url`), a `statement_hash` (16 hex) for the AMC 10/12 duplicate removal. `dup_of` is not published.
- **Diagram URLs** are `/d/<sha256>.<ext>`, where `ext` is `svg`, `png`, `gif` or `jpg`. Raster figures are the saved bytes, unchanged. Every raster figure has `tap_to_enlarge: true` and `label_px_natural: null`, because its labels are pixels that C19 can't measure.
- **`exams.json`** gains `has_text` on every exam (`false` when any problem lacks a published Tier C record). Proof exams have `answer_format: 'proof'` and `key_grade: null`. Imported keys have `key_grade: 'aops_import'`.
- **Difficulty for olympiads.** Core's `priorLogit` covers AMC/AIME only, so the build uses a pipeline prior for USAMO, USAJMO and IMO (`tools/import/src/core-adapter.ts`, `PROOF_PRIOR_D`). `equiv` reads "about IMO #4" (rough rating).
- **Attribution.** A grant may name `link_text`. For Tier C that text links to `source_url`: `© MAA · from the <a href="…#Problem_7" rel="noopener noreferrer">AoPS Wiki</a>`. IMO records use `© IMO · …`.
- **Tier C gate and warnings.** Warnings (C15, C19 raster labels, long alt text, C10 "statement contains a value equal to the answer") don't block a Tier C record; the build lists them. Fails still block. A blocked Tier C record does not fail `content:build`.
- **C11 for `aops_import` keys:** one entry is enough (entries must agree if there are several), and an active `user_decision` grant must exist.

## Changes (pipeline, Trivial import, 2026-11-19)

Additive. Every earlier field keeps its meaning.

- **Default content.** `pnpm content:build` builds `content/` (the imported library plus the five originals) when it exists; otherwise, or with `pnpm content:build:fixtures` (`--fixtures`), it builds `fixtures/content`. Synthetic `*-1999z` exams and the M1 placeholder-key exams exist only in the fixtures. Tests and e2e that rely on fixture data should run `content:build:fixtures` first.
- **New contests:** `ahsme` (1950–1999, 30–50 problems by era, mc5), `ajhsme` (1985–1998, mc5), and the tournaments `hmmt`, `pumac`, `smt`, `bmt`, `cmimc`, `cmm`, `cmwmc`, `dmm`, `mmaths`, `gim`. New variant `p` (2002 AMC 10P/12P, variant code 8). Bank families are appended in that order.
- **Tournament exam ids** carry a round slug: `hmmt-2005-february-algebra`, and `problem_id` is still `${exam_id}-${n}` (`hmmt-2005-february-algebra-3`). `exams.json` gains `round` and `round_label`. The label is "2005 HMMT February Algebra".
- **Formats.** Problem `format` is one of `mc5`, `int_0_999`, `proof`, `int` (any integer), `expr` (an exact expression such as `\frac{3}{2}`, compared as written) and `open` (the data has no answer: self-assessed like `proof`). Tournament exams have `answer_format: 'mixed'`, and every `exams.json` problem row carries its own `format`.
- **Keys.** `KEYS` keeps only `mc5` and `int_0_999`. `keys.generated.ts` gains `EXTRA_KEYS` for `int` and `expr`. A key may list `void` problems (no correct answer, such as 2025 AMC 12A #25). Those are left out of `KEYS`/`EXAMS` and have no Tier C record.
- **Labels.** Tier C records in `problems.json` carry `contest`, `year`, `variant`, `round` (tournaments), `source_label` ("2019 AMC 10B #17") and `dup_of`.
- **Duplicates.** `dup_of` is the canonical problem id. The dup record still carries the full rendered text (so its own page and its exam render), and its `statement_hash` equals the canonical one. Dups come from the data's page references (AMC 10/12, USAJMO/USAMO) and from the statement hash across all contests (text plus figure sha256s).
- **No text-less rows.** For imported exams, `exams.json` problem rows gain `has_text`, and the bank index lists only problems with published text.
