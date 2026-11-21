# How to import contest problems

There are two ways in. Both write into `content/` (never committed), and `corepack pnpm content:build` then builds the site from `content/`.

- **The whole library at once (recommended):** the Trivial data set, a local copy of AoPS Wiki contest pages and tournament problem sets. See "Import everything from the Trivial data set" below.
- **One exam at a time:** pages you save from the AoPS Wiki in your browser (sections 1–6).

## Import everything from the Trivial data set

1. The data must already be on disk at `content-inbox/trivial/public/data/`, with the folders `aops/` and `tournaments/`. Nothing is downloaded by the importer.
2. Run:

   ```
   $env:NODE_OPTIONS='--max-old-space-size=3584'; corepack pnpm content:import --source trivial
   ```

   The first run takes about 7 minutes; a re-run reuses its cache (`build/trivial-cache/`) and takes about 30 seconds. If it is interrupted, run it again and it carries on. The check pass belongs to `content:build`, which fills in the report's "Blocked" and "Will publish" columns.
3. Read `build/import-report.md`. It has a coverage table per contest (tests, problems, problems with text, duplicates, skipped, KaTeX failures, blocked, will publish), a line for every test, and the full lists of skipped problems, KaTeX failures and duplicates with their canonical problem.
4. Build the site: `corepack pnpm build` (about 30 minutes for the whole library on this machine).

What the importer does with the data:

- Only the problem statement and answer choices are imported. The community solutions in the data are never read into the content; each problem links to its AoPS page (or, for tournaments, to the official problem set).
- Figures are copied byte for byte.
- When the same problem appears on two tests (AMC 10/12, USAJMO/USAMO, or any repeat the statement hash finds), the second copy records `dup_of` and reuses the first copy's text.
- A problem whose text can't be read, or whose formula KaTeX can't draw, is skipped and listed with the reason. Nothing is guessed.
- Answers become keys with grade `aops_import`. A problem the data marks as having no correct answer is voided.

The tournament problem sets (HMMT, PUMaC, SMT, BMT, CMIMC, CMM, CMWMC, DMM, MMATHS, GiM) belong to their organisers. The importer records one `user_decision` grant per organiser in `content/rights/grants.yaml`. Remove a grant, or add `revoked_at`, to take that organiser's problems off the site.

# Import single exams from saved AoPS Wiki pages

Lemma never downloads anything from the AoPS Wiki. You save the pages in your own browser, put them in a folder, and run one command. The problems stay on your computer and in the built site; they are never committed to git.

## 1. Which pages to save

For each exam you want, save:

| Contest | Save this page | And this one |
|---|---|---|
| AMC 8, AMC 10, AMC 12 | `2023 AMC 10A Problems` | `2023 AMC 10A Answer Key` |
| AIME | `2024 AIME I Problems` | `2024 AIME I Answer Key` |
| USAMO, USAJMO, IMO | `2023 USAMO Problems` | (no key: these are proof problems) |

The page title must look like these, which is how the wiki names them. Fall 2021 exams are `2021 Fall AMC 10A Problems`. Old exams without A/B are `2001 AMC 12 Problems` and `1995 AIME Problems`.

Without the Answer Key page the problems are imported but can't be graded, so the build holds the whole exam back until you save the key too.

If one problem won't import from the Problems page, you can also save that problem's own page (for example `2023 AMC 10A Problems/Problem 7`). The importer uses it to fill the gap.

## 2. How to save a page

1. Open the page in Chrome, Edge or Firefox.
2. Press Ctrl+S (Cmd+S on a Mac), or use File → Save Page As.
3. Choose **"Webpage, Complete"** (Firefox: "Web Page, complete"). Don't choose "HTML only" or "Single file": the figures would be missing.
4. Keep the suggested name. The browser writes two things: `2023 AMC 10A Problems - AoPS Wiki.html` and a folder `2023 AMC 10A Problems - AoPS Wiki_files`. Keep them together.

Safari's "Web Archive" format does not work. Use another browser.

## 3. Where to put them

Put both the `.html` file and its `_files` folder in `content-inbox/` at the top of the project folder. Create the folder if it isn't there yet. Subfolders are fine, for example `content-inbox/2023/`.

`content-inbox/` is git-ignored, and so is `content/`, where the imported problems go.

## 4. Run the import

From the project folder:

```
corepack pnpm content:import
```

To see what would happen without writing anything, add `--dry-run`. Other options: `--inbox <folder>`, `--out <folder>` (default `content/`).

The first run creates `content/` and copies in what the site needs (rights records, topic list, and Lemma's own original problems). It also adds the two "user decision" rights records that let imported contest text publish. You can run the import again whenever you save more pages. Problems that didn't change are left alone, and topic tags or `withdrawn: true` that you added by hand are kept.

## 5. Check the report

The import prints a report and also saves it as `build/import-report.md`. It starts with a table:

| Exam | Problems imported | Key | Will publish |
|---|---|---|---|
| 2023 AMC 10A (`amc10-2023a`) | 24 / 25 | yes | 23 / 25 |

Under it, every exam lists what went wrong:

- **skipped**: the problem could not be read from the page, so nothing was imported for it. The reason says why, for example "answer choices (A)–(E) not found" or "image … was not saved". The importer never guesses. Check the problem on the wiki; often re-saving the page as "Webpage, Complete" fixes it, or you can save the problem's own page.
- **imported, but blocked at build**: the problem was imported, but a check failed, for example a formula that Lemma's math renderer can't draw. It stays off the site until the cause is fixed.
- **warning**: published anyway. The usual one is that a figure is a picture whose labels can't be measured, so the page offers "Tap to enlarge".
- **Pages not imported**: files that aren't a Problems or Answer Key page, such as the wiki's main page.

## 6. Build the site with the imported problems

```
corepack pnpm build
```

`content:build` (the first half of `build`) uses `content/` whenever it exists, so no setting is needed. It prints how many contest problems it published and which ones it held back, and it fills in the "Blocked" and "Will publish" columns of `build/import-report.md`. The test suites use the fixture library instead: `corepack pnpm content:build:fixtures`.

## Taking a problem down

Open `content/contest/<exam_id>/<n>.yaml`, add the line `withdrawn: true`, and build again. The problem disappears from the site, and a later re-import keeps it withdrawn.

## Never commit imported content

`content/` and `content-inbox/` are in `.gitignore`. The build also checks `git ls-files` and fails if any imported file was committed anyway.
