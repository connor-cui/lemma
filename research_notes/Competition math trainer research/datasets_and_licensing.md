# Competition-math problem sources (AMC 8/10/12, AIME, USAJMO/USAMO and similar): audited inventory and licensing

Research date: 2026-11-17. Method notes:
- Record counts, field lists and label distributions marked **[counted]** come from my own queries to the Hugging Face datasets-server (`/size`, `/first-rows`, `/statistics`) or from parsing small parquet files I downloaded to `C:\Users\cslha\AppData\Local\Temp\claude\research_samples\ds_lic_20261117_194306\`. Licence tags and last-modified dates come from `https://huggingface.co/api/datasets/<id>`.
- The datasets-server `/filter` endpoint returned "Authentication check ... failed" all session, so I could not run substring counts on the very large sets (NuminaMath). Those counts are listed under Gaps.
- `gh` is not installed on this machine, so GitHub searches went through the unauthenticated REST API (`api.github.com/search/repositories`).
- artofproblemsolving.com and maa.org returned HTTP 403 to automated fetches (Cloudflare). I did not try to get around this. AoPS-Wiki and MAA-site statements below are therefore taken from search-engine excerpts or from third-party-hosted copies of MAA booklets. Each one is labelled.
- None of this is legal advice.

## Q1. What open datasets exist, how big are they, and what metadata, formats and diagrams do they have?

### Takeaway
There is plenty of data. The big sets are NuminaMath-1.5 (896k rows, 5,872 tagged `amc_aime`), the MATH benchmark (12,500), Omni-MATH (4,428, with 1–9.5 difficulty ratings) and several AoPS scrapes (43k–1.2M rows). Very little of it is a clean, complete AMC 8/10/12 bank with year, exam, problem number, answer choices, solution and diagram all together. The closest are edev2000/amc12-full (AMC 12 only, 1,199 rows, no licence, diagrams missing, difficulty taken from problem number) and the AIME 1983–2024 sets (933 rows, no solutions). Diagrams are handled unevenly: some sets keep raw `[asy]` Asymptote source, OlympiadBench embeds images, and most drop diagrams or leave dangling references. The permissive licence tags (MIT, Apache, CC0) are attached by uploaders and do not reflect who owns the problems (see Q3–Q5).

### Cited Findings

**A. MATH / Hendrycks "competition_math" (AMC 10/12, AIME and AoPS-sourced problems)**
- The original `hendrycks/competition_math` is **disabled** on HF ("Access to this dataset has been disabled", DMCA takedown). API shows `disabled: True`, licence tag `mit`, last modified 2023-06-08. — [HF page](https://huggingface.co/datasets/hendrycks/competition_math); [HF API](https://huggingface.co/api/datasets/hendrycks/competition_math)
- The mirror `EleutherAI/hendrycks_math` is still live (`disabled: False`, MIT tag, last modified 2025-01-12, about 169k downloads). — [HF API](https://huggingface.co/api/datasets/EleutherAI/hendrycks_math)
- **[counted]** 7 subject configs. Train has 7,500 rows (algebra 1,744; counting_and_probability 771; geometry 870; intermediate_algebra 1,295; number_theory 869; prealgebra 1,205; precalculus 746). Test has 5,000 rows (1,187; 474; 479; 903; 540; 871; 546). Total 12,500. — [datasets-server /size](https://datasets-server.huggingface.co/size?dataset=EleutherAI/hendrycks_math)
- **[counted]** Fields: `problem`, `level` ("Level 1"–"Level 5"), `type` (subject), `solution` (full worked solution with `\boxed{}` answer). There are no year, contest or problem-number fields. — [first-rows](https://datasets-server.huggingface.co/first-rows?dataset=EleutherAI/hendrycks_math&config=algebra&split=train)
- **[counted]** Diagrams are kept inline as raw Asymptote source. 188 of 479 geometry-test problems (39%) and 47 of 474 counting-and-probability test problems (10%) contain `[asy]...[/asy]`. Example format: `[asy] draw((0,0)--(10,0)--(3.6,4.8)--cycle,...`. Level distribution in geometry test: L1 38, L2 82, L3 102, L4 125, L5 132. — parquet: [geometry/test](https://huggingface.co/datasets/EleutherAI/hendrycks_math/resolve/refs%2Fconvert%2Fparquet/geometry/test/0000.parquet)
- Other drop-in mirrors exist, e.g. `DigitalLearningGmbH/MATH-lighteval` (MIT tag, live, modified 2025-01-15). — [HF API](https://huggingface.co/api/datasets/DigitalLearningGmbH/MATH-lighteval); [lm-eval-harness issue discussion](https://worker-github.zxx930427.workers.dev/EleutherAI/lm-evaluation-harness/issues/2618)

**B. NuminaMath (project-numina, formerly AI-MO; `AI-MO/*` URLs now redirect)**
- `project-numina/NuminaMath-1.5`: Apache-2.0 tag, last modified 2026-01-29, not gated. — [HF API](https://huggingface.co/api/datasets/project-numina/NuminaMath-1.5)
- **[counted]** 896,215 train rows. Fields: `problem`, `solution`, `answer`, `problem_type`, `question_type`, `problem_is_valid`, `solution_is_valid`, `source`, `synthetic`. — [datasets-server](https://datasets-server.huggingface.co/size?dataset=project-numina/NuminaMath-1.5)
- **[counted]** Source counts: cn_k12 268,819; olympiads 197,084; orca_math 151,934; synthetic_math 148,712; aops_forum 67,841; cn_contest 29,944; metamath 11,014; inequalities 7,314; **amc_aime 5,872**; number_theory 4,043; olympiads_ref 3,638. Rows flagged synthetic: 311,660. Topic labels (`problem_type`): Algebra 422,915; Geometry 183,796; Number Theory 91,383; Combinatorics 73,643; Inequalities 41,741; Logic and Puzzles 37,911; Calculus 26,965; Other 12,645. `question_type`: math-word-problem 631,522; MCQ 146,449; proof 110,998. Quality flags: `problem_is_valid`="Yes" 859,356; `solution_is_valid`="Yes" 844,988 ("Incomplete" 32,522; "Problem not solved" 13,446). — [datasets-server /statistics](https://datasets-server.huggingface.co/statistics?dataset=project-numina/NuminaMath-1.5&config=default&split=train)
- The dataset card breaks `amc_aime` (5,872) down into 208 proof, 4,374 MCQ and 963 word problems. It also says `synthetic_amc` was removed in 1.5 because it "hurt a bit the performance". — [NuminaMath-1.5 README](https://huggingface.co/datasets/project-numina/NuminaMath-1.5/raw/main/README.md)
- There is **no difficulty label** and no year, exam or problem-number field. An `amc_aime` row cannot be traced to its specific contest from metadata alone. — same field list as above.
- `project-numina/NuminaMath-CoT` (older): Apache-2.0, modified 2024-11-25. **[counted]** 859,494 train + 100 test rows, including amc_aime 4,070, **synthetic_amc 62,108** (generated AMC-style problems), aops_forum 30,192 and math 7,477. — [HF API](https://huggingface.co/api/datasets/project-numina/NuminaMath-CoT); [/statistics](https://datasets-server.huggingface.co/statistics?dataset=project-numina/NuminaMath-CoT&config=default&split=train)
- Download size: NuminaMath-1.5 converted parquet shards are about 195 MB, 176 MB and 160 MB (at least 3 shards). — [/parquet](https://datasets-server.huggingface.co/parquet?dataset=project-numina/NuminaMath-1.5)

**C. AIMO validation sets (AoPS-wiki-sourced, small)**
- `project-numina/aimo-validation-aime`: Apache-2.0 tag, modified 2025-05-07. **[counted]** 90 rows = AIME 2022, 2023 and 2024, I and II, 15 each. Fields `id, problem, solution, answer, url`, where `url` points to the AoPS wiki page (e.g. `.../2022_AIME_I_Problems/Problem_1`). 4 of 90 contain `[asy]`. — [HF API](https://huggingface.co/api/datasets/project-numina/aimo-validation-aime); parquet sample
- `project-numina/aimo-validation-amc`: Apache-2.0, **[counted]** 83 rows from AMC 12A/12B 2022–2023 (22/21/22/18). Fields `id, problem, answer (float), url`. **0 of 83 contain answer choices "(A)"**: the multiple-choice problems were rewritten into integer-answer form (e.g. a reworded "...what is the value of m+n?"). 2 contain `[asy]`. Not usable as authentic AMC multiple-choice items. — [first-rows](https://datasets-server.huggingface.co/first-rows?dataset=project-numina/aimo-validation-amc&config=default&split=train)
- `math-ai/amc23`: **[counted]** 40 rows (`id, question, answer, url`→AoPS wiki), no licence tag, modified 2025-02-16. — [HF API](https://huggingface.co/api/datasets/math-ai/amc23)

**D. Omni-MATH (olympiad-level, has difficulty ratings)**
- `KbsdJames/Omni-MATH`: Apache-2.0 tag, last modified 2024-10-12. **[counted]** 4,428 rows (test split only). Fields `domain` (list of hierarchical strings like "Mathematics -> Algebra -> Other"), `difficulty` (float), `problem`, `solution`, `answer`, `source`. — [HF API](https://huggingface.co/api/datasets/KbsdJames/Omni-MATH); [/statistics](https://datasets-server.huggingface.co/statistics?dataset=KbsdJames/Omni-MATH&config=default&split=test)
- **[counted]** Difficulty runs 1.0–9.5 (mean 4.96, median 5.0). Histogram bins (1.0–9.5 in 10 bins): 335, 343, 221, 550, 1,300, 649, 114, 464, 279, 173.
- **[counted]** US-relevant sources: HMMT_2 (February) 1,385; HMMT_11 (November) 896; usamo 133 (difficulty 4.0–8.0, mean 7.07); usajmo 39 (4.5–8.0, mean 6.03); usa_team_selection_test 35 (+10 "for_imo"). **No AMC or AIME sources at all.** Top-level domains: Algebra 2,139; Geometry 1,018; Number Theory 916; Discrete Mathematics 888; Applied Mathematics 805.
- **[counted]** Only 9 problems contain `[asy]` and 2 contain image references, so the set is essentially text-only.
- Difficulty method, from the paper: problems from contests listed on the **AoPS Wiki competition-ratings page** get that page's score ("quantified on a scale from 0 to 10, including increments such as 0.5 and 0.25"). For contests not listed, the authors "prompt GPT-4o to assign specific difficulty ratings" with AoPS-rated examples as context. Sources were official contest sites (PDF→LaTeX with MathPix), the AoPS Wiki (298 kept) and the AoPS Forum (888 kept of 17,502 raw). Proof-based and multi-part questions were discarded. — [Omni-MATH paper (arXiv 2410.07985)](https://arxiv.org/html/2410.07985)

**E. OlympiadBench (images embedded)**
- `Hothan/OlympiadBench`: Apache-2.0 tag, modified 2025-06-08. **[counted]** 8,476 rows across 18 configs. English maths competition subsets: OE_TO 674 + OE_MM 150 + TP_TO 503 + TP_MM 62 = 1,389. The rest are Chinese gaokao (CEE) and physics. Fields include `question`, `solution` (list), `final_answer`, `image_1`…`image_9` (real HF Image columns), `modality` (Text-only/Multimodal), `difficulty` (string, e.g. "Competition"), `subfield`, `answer_type`, `language`. — [/size](https://datasets-server.huggingface.co/size?dataset=Hothan/OlympiadBench); [first-rows](https://datasets-server.huggingface.co/first-rows?dataset=Hothan/OlympiadBench&config=OE_MM_maths_en_COMP&split=train)

**F. AIME full-history sets**
- `gneubig/aime-1983-2024`: **CC0-1.0 tag**, modified 2024-12-21. The card says the source is a Kaggle dataset ("AIME Problem Set 1983-2024"). **[counted]** 933 rows, fields `ID, Year, Problem Number, Question, Answer, Part` (I 348 / II 361 / None 224). **No solutions.** 43 rows contain `[asy]`. 15 rows contain dangling image filenames embedded in the text (e.g. "AIME 1992 Problem 12.png") with no image. — [HF API](https://huggingface.co/api/datasets/gneubig/aime-1983-2024); [README](https://huggingface.co/datasets/gneubig/aime-1983-2024/raw/main/README.md)
- `di-zhang-fdu/AIME_1983_2024`: same schema and the same 933 rows, but tagged **MIT**, modified 2025-03-03. The same data carries two different licences, which shows the licence tags are uploader assertions. — [HF API](https://huggingface.co/api/datasets/di-zhang-fdu/AIME_1983_2024)
- Single-year AIME sets (no solutions or minimal fields): `Maxwell-Jia/AIME_2024` (MIT), `opencompass/AIME2025` (MIT), `math-ai/aime24`/`aime25`/`aime26` (Apache-2.0), `HuggingFaceH4/aime_2024` (no tag), `MathArena/aime_2025`/`aime_2026` (CC BY-NC-SA 4.0). — [HF search "aime"](https://huggingface.co/api/datasets?search=aime&sort=downloads&limit=15)

**G. MathArena (USAMO with grading schemes)**
- `MathArena/usamo_2025`: CC BY-NC-SA 4.0, modified 2026-05-15. **[counted]** 6 rows with `problem, points, grading_scheme, sample_solution, sample_grading`. Also `usamo_2024`, `usamo_2026`, `hmmt_feb_2025`, `aime_2025` (30 rows: `problem_idx, problem, answer, problem_type`). The card says questions were "extracted, converted to LaTeX and verified". — [HF API](https://huggingface.co/api/datasets/MathArena/usamo_2025); [aime_2025 README](https://huggingface.co/datasets/MathArena/aime_2025/raw/main/README.md)

**H. AMC 12 full set**
- `edev2000/amc12-full`: **no licence tag**, modified 2026-08-26. The card claims "all AMC 12 problems from 2000–2025". — [README](https://huggingface.co/datasets/edev2000/amc12-full/raw/main/README.md)
- **[counted]** 1,199 rows, fields `question` (includes `\textbf{(A)}...` choices; 1,190 of 1,199 contain "(A)"), `answer` (letter A–E; one "D or E (both were accepted)"), `difficulty`, `problem_id` (e.g. `2000A-P1`). **No solutions.** Coverage: 2000A, 2001A, then A and B for 2002–2020 and 2022–2025. **All of 2021 is missing** (exam labels absent). 2025A has 24 rows, so one problem is missing. 0 duplicates.
- **[counted]** `difficulty` depends only on problem number: P1–10 = 2, P11–20 = 3, P21–25 = 4. It carries no information beyond the problem index.
- **[counted]** 0 `[asy]` blocks. 70 problems mention "diagram/figure/shown" with no diagram asset, so diagrams were dropped.

**I. AoPS-derived scrapes (forum, wiki, courses)**
- `project-numina/aops`: **no licence tag**, modified 2026-03-31. The card says it has 80,661 problems "obtained from the Art of Problem Solving (AoPS) community wiki and forums" and that "All problems and solutions originate from the Art of Problem Solving community." **[counted]** 80,661 rows. Fields `problem, solution, candidates (other forum replies), tags (e.g. contest/year), metadata (answer_score, n_reply, path in AoPS "Contest Collections")`. — [README](https://huggingface.co/datasets/project-numina/aops/raw/main/README.md); [/size](https://datasets-server.huggingface.co/size?dataset=project-numina/aops)
- `sandropa/aops-problems`: MIT tag, modified 2026-04-10. **[counted]** 43,218 rows of olympiad and national contests (e.g. national_olympiads 14,578; international_contests 11,172; team_selection_test 6,433). Fields include `problem_html`, which is raw AoPS HTML where every formula is an `<img>` pointing to `//latex.artofproblemsolving.com/...` with LaTeX in the `alt` text, plus up to 5 forum solutions with like counts. — [/statistics](https://datasets-server.huggingface.co/statistics?dataset=sandropa/aops-problems&config=default&split=train)
- `hudsongouge/AoPS-Scrape`: licence "other". The card says "Problems and solutions scraped from Art of Problem Solving (AoPS) Online class homework endpoints" through "a legitimate authenticated AoPS Online class session". **[counted]** 29,964 deduplicated rows (fields include `class_id`, `lesson_id`, `problem_type` e.g. amc/aime, `solution_text`, hints). This is paid AoPS course content. — [README](https://huggingface.co/datasets/hudsongouge/AoPS-Scrape/raw/main/README.md)
- `DeepStudentLlama/AoPS-Instruct`: MIT tag, modified 2025-02-17. **[counted]** 647,255 rows (default) + 550,860 (2024_not_decontaminated). Single `messages` field (chat format) from AoPS forum Q&A. The card links reproduction code at github.com/DSL-Lab/aops. — [HF API](https://huggingface.co/api/datasets/DeepStudentLlama/AoPS-Instruct); [README](https://huggingface.co/datasets/DeepStudentLlama/AoPS-Instruct/raw/main/README.md)
- `project-numina/olympiads`: no licence tag, modified 2025-11-06. **[counted]** 13,088 rows from official-solution booklets. Exams include USAMO 324, USAJMO 133, HMMT 4,996, IMO 1,101 and IMO-SL 1,288. `tier` is T0–T4, `year` covers 1959–2025. Images are placeholders like `![md5:...](....jpeg)` that resolve to a separate `images.parquet`. — [/statistics](https://datasets-server.huggingface.co/statistics?dataset=project-numina/olympiads&config=default&split=train); [README](https://huggingface.co/datasets/project-numina/olympiads/raw/main/README.md)
- Not usable: `clyxconsultingdev/amc-rues` shows up in an "amc" search but is a Colombian company-registry dataset. — [first-rows sample, researcher-inspected](https://datasets-server.huggingface.co/first-rows?dataset=clyxconsultingdev/amc-rues&config=companies&split=train)
- Requested IDs that do not exist under those names (API returned auth error = not found/private): `DeepMind/aime`, `MaxwellJryao/MathOdyssey`, `jmhb/aops`, `cxllin/aops`, `lighteval/MATH`. — HF API responses during research.

### Inferences
- For an AMC 8/10/12 trainer, no single open dataset gives complete coverage with metadata. Keys like year/exam/problem number exist only in edev2000 (AMC 12 only), the AIME sets and the URL fields of the small AIMO sets. NuminaMath `amc_aime` lacks provenance fields, and the AIMO-AMC rewrites strip the multiple-choice options.
- "Difficulty" labels differ in meaning from set to set. MATH "Level 1–5" is AoPS/Alcumus-style. Omni-MATH's 1–9.5 is AoPS-wiki ratings plus GPT-4o and is olympiad-scale. edev2000's label is just the problem number. None of them is calibrated on AMC student performance.
- Diagram handling: `[asy]` source (MATH, AIME sets, AIMO) can be re-rendered with Asymptote, but only where the problem was originally drawn in Asymptote. Problems whose diagrams were image files on AoPS end up dangling. AoPS-HTML scrapes depend on `latex.artofproblemsolving.com` hot-links.
- The AMC 8 has no dedicated public dataset that I found.

### Gaps
- I could not count `[asy]` or image occurrences inside NuminaMath-1.5 `amc_aime` (5,872 rows): `/filter` failed and the shards are about 530 MB or more. Unverified.
- I did not verify whether NuminaMath `amc_aime` covers AMC 8 or only AMC 10/12/AIME, nor its year range. No such field exists.
- I did not audit answer-key accuracy against official keys for any dataset. The "wrong answer keys" risk is unverified either way, apart from the AIMO-AMC numeric rewrites noted above.
- I did not open the MathOdyssey dataset because its HF ID was not found. Its real ID is unknown.

## Q2. What GitHub repositories, scrapers and trainer sites exist, and how do they source problems?

### Takeaway
Trainer sites mostly scrape the AoPS Wiki at build time and republish problem text and AoPS solutions with an attribution line. A few repos commit scraped problem JSON straight into GitHub, usually with no licence or with a code licence that does not cover the problems.

### Cited Findings
- `andrewboldi/AMC-Trainer` (amctrainer.com): LGPL-2.1, 15 stars, pushed 2026-11-03. "Generate AMC 8/10/12/AIME Problems by topic." — [GitHub API search](https://api.github.com/search/repositories?q=amc+trainer&sort=stars); [README](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/README.md)
  - `worker/scraper.py` fetches from `https://artofproblemsolving.com/wiki/index.php` and rewrites `//latex.artofproblemsolving.com` image URLs through its own Cloudflare Worker proxy. It POSTs problems into a Cloudflare D1 database. — [scraper.py](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/worker/scraper.py)
  - D1 schema: `problems(year, exam_name, exam_base, variant, problem_num, subject, difficulty, problem_html, solution_html, answer, ...)`, unique on (year, exam_name, problem_num), so full HTML is stored. — [schema.sql](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/worker/schema.sql)
  - Credits modal: "The problems on this page are copyrighted by the Mathematical Association of America's American Mathematics Competitions and the solutions on this page are directly taken from the Art of Problem Solving AoPS Wiki." — [InfoModal.svelte](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/src/lib/components/InfoModal.svelte)
- `megagames-me/amc-trainer`: AGPL-3.0, 8 stars, pushed 2026-01-18. SvelteKit, contains `tools/result.json` (35.2 MB; contents not inspected). — [repo tree API](https://api.github.com/repos/megagames-me/amc-trainer/git/trees/HEAD?recursive=1)
- `iuruoy-shao/training-problems` ("AMC Problem Trainer ... adaptively"): **no licence**, pushed 2024-10-14. It commits `amc_10_problems_with_sol.json` (6.2 MB), `amc_12_problems_with_sol.json` (4.5 MB), `amc_8_problems_with_sol.json` (2.0 MB), a SQLite `amc10_problems.db` (6.4 MB) and `problem_labels.csv` (topic labels; there is a DistilBERT topic classifier on HF). — [repo tree API](https://api.github.com/repos/iuruoy-shao/training-problems/git/trees/HEAD?recursive=1); [README](https://raw.githubusercontent.com/iuruoy-shao/training-problems/HEAD/README.md)
- `victorliu5296/AoPS-downloader`: Apache-2.0, downloads and compiles AMC 12/AIME from AoPS into PDFs. It is "largely built upon" `byronxu99/amc-pdf`. — [README](https://raw.githubusercontent.com/victorliu5296/AoPS-downloader/HEAD/README.md)
- Other small scrapers: `Yash-Singh1/aops-offline` (MIT, "Web scraper for AOPS Wiki", 2023), `anshgandhi4/AMC-Problem-Randomizer` (GPL-3.0, 2020), `lekangji/AOPS-Answer-Scraper` (MIT, 2025), `alzimna/AMC-Problems-Scraper` (no licence, pushed 2026-11-17). — [GitHub API search](https://api.github.com/search/repositories?q=aops+amc+aime&sort=stars)
- In my own fetches, artofproblemsolving.com returned HTTP 403 (Cloudflare challenge) to automated requests, and the AoPS ToS bars commercial reproduction of "any portion of the Services". — [AoPS ToS](https://artofproblemsolving.com/company/tos)

### Inferences
- Live-scraping the AoPS Wiki is technically fragile (bot protection) and legally fraught (Q4). A code licence (MIT/GPL/LGPL/AGPL) on these repos covers only the code, never the MAA problem text or AoPS solutions stored in their JSON or DBs.

### Gaps
- I did not confirm what `megagames-me/amc-trainer/tools/result.json` contains or how amctrainer.com tags difficulty and subject.

## Q3. Who owns AMC/AIME/USAMO problems, and what does the MAA allow?

### Takeaway
The MAA holds the copyright. Its own booklet language allows free educational sharing with attribution but requires **written MAA permission for any "revenue-generating" publication**. Older AMC 10/12 booklets went further and banned electronic copies outright. The MAA publishes no open licence, and the safe reading is that republishing full problem text online needs MAA permission unless the site relies on fair use.

### Cited Findings
- 2023 AMC 8 official solutions (MAA booklet, third-party-hosted copy, text extracted by me): "Teachers are encouraged to share copies of the problem booklet and of[ficial solutions] with their students for educational purposes. All problems should be credited to the MAA AMC (for example, '2017 AMC 8, Problem #21'). The publication, reproduction, or communication of the competition's problems or solutions for revenue-generating purposes requires written permission from the Mathematical Association of America (MAA)." Contact: amcinfo@maa.org, PO Box 471, Annapolis Junction, MD 20701. "© 2023 Mathematical Association of America." — [2023 AMC 8 Solutions PDF (isinj.com copy)](https://www.isinj.com/mt-amc8/2023-AMC8-Solutions.pdf)
- A search-engine summary of the 2024 AMC 10A/12A official solutions shows the same "educators are encouraged to share ... for educational" plus "requires written permission" language. I could not open those PDFs directly to verify. — [search result: 2024 AMC 12B solutions (Scribd)](https://www.scribd.com/document/935427547/2024-AMC12B-Solutions); [Think Academy copy of 2024 AMC 10A](https://www.thethinkacademy.com/blog/wp-content/uploads/2025/07/Think-Academy-2024-AMC-10A-Problem-and-Solution-woij2n.pdf)
- 2015 AMC 10B solutions pamphlet (text extracted by me): "After the contest period, permission to make copies of problems in paper for classroom use only is granted without fee provided that copies are not made or distributed for profit or commercial advantage and that copies bear the copyright notice. **Electronic copies of any type are strictly prohibited.**" — [2015 AMC 10B Solutions (isinj.com copy)](https://www.isinj.com/mt-amc10/2015-AMC-10-B-Solutions.pdf)
- 2014 AMC 8 booklet: permission was granted for "individual problems in paper or electronic form including posting on web pages for educational use ... not ... for profit". The 2015 AMC 8 narrowed this to "paper form only for educational use". — [AMC 8 2014–2019 compilation PDF](https://mathwo.github.io/assets/files/AMC-8-Problems-2014-2019.pdf)
- Every booklet bars dissemination "during the period when students are eligible to participate", via "copier, telephone, email, internet or media of any type". — same PDFs above
- According to a search-engine excerpt (maa.org returned 403 to my fetch), the 2025 MAA AMC 10/12 Teachers' Manual says problems and solutions are not discussed in any online or public forum until the post-competition window closes, and treats reproduction or dissemination "via phone, email, or digital media of any type" as a rule violation. — [2025 AMC 10/AMC 12 Teachers Manual](https://maa.org/wp-content/uploads/2025/08/2025-AMC-10AMC-12-Teachers-Manual.pdf) (not directly verified)
- The MAA sells past problem papers and solutions through the AMC office (MAA FAQ, per search excerpt). This matters for market-harm analysis. — [maa.org FAQ (search result)](https://maa.org/node/200) (not directly verified)
- Putnam archive precedent (Kedlaya): problem statements are MAA-copyrighted and used with permission. Further redistribution is subject to restrictions the archive author cannot waive, and readers are told to contact the MAA. — [Putnam Archive](https://kskedlaya.org/putnam-archive/)
- The 2023 AMC 8 booklet says the problems were "prepared by the MAA AMC 8 Editorial Board". MAA policy requires committee members to assign copyright of committee work to the MAA (search excerpt). — [2023 AMC 8 Solutions](https://www.isinj.com/mt-amc8/2023-AMC8-Solutions.pdf); [MAA copyright agreement page](https://maa.org/about-maa/policies-and-procedures/copyright-agreement) (403 on fetch; search excerpt only)

### Inferences
- A free, non-profit, ad-free site is not "revenue-generating" on its face, so the post-2023 language arguably tolerates educational sharing with attribution. But "share with their students" is aimed at teachers, not at republishing the whole archive. A site with ads, donations-for-access, premium tiers or a commercial parent would plainly need written permission.
- USAMO/USAJMO are also MAA competitions, so presumably they carry the same ownership. I found no USAMO-specific reuse wording.

### Gaps
- I could not open any current (2024–2026) MAA page or booklet directly because of 403s. The exact current wording of the AMC 10/12 and AIME booklets is unverified beyond search excerpts.
- I found no MAA page describing a formal licensing programme or fee schedule for digital problem databases.

## Q4. What licence covers AoPS Wiki and AoPS content, and has AoPS enforced it?

### Takeaway
The AoPS Wiki has **no open content licence**. Its copyright page reportedly still says a licence is "being decided", and contributors keep copyright while granting AoPS a broad licence. AoPS **actively enforces** its rights: in January 2025 it got the MATH dataset taken down on Hugging Face, asserted ownership of the solutions and of many problems, and asked for derivative datasets to be removed.

### Cited Findings
- AoPS DMCA notice to Hugging Face (2025-01-02, primary text): MATH "looks to be entirely pirated" from AoPS's Alcumus. "Over 10,000 of the 12,500 problems have a similarity score of 95 or above." Alcumus problems "come from math competitions (e.g. MATHCOUNTS, AMC) **with permission** to use in our system while others are written directly by our curriculum development team. All problems, regardless of source, have solutions that are entirely proprietary." The notice also asks for removal of datasets "branched off of it that may be named differently". — [HF legal takedown notice 2025-01-02-AoPS](https://huggingface.co/datasets/huggingface-legal/takedown-notices/raw/main/2025/2025-01-02-AoPS.md)
- Result: `hendrycks/competition_math` shows "Access to this dataset has been disabled ... DMCA Takedown notice". Mirrors (EleutherAI/hendrycks_math, DigitalLearningGmbH/MATH-lighteval) were still live on 2026-11-17. — [HF page](https://huggingface.co/datasets/hendrycks/competition_math); [EleutherAI API](https://huggingface.co/api/datasets/EleutherAI/hendrycks_math)
- AoPS Terms of Service: "AoPS does not claim ownership of the Content you submit". Users grant AoPS "a non-exclusive, perpetual, irrevocable, fully sub-licensable, world-wide, fully-paid-up license" to use, distribute, reproduce and so on. Users agree "not to reproduce, duplicate, copy, sell, resell or exploit for any commercial purposes, any portion of the Services". AoPS materials "may be used for information purposes only." — [AoPS ToS](https://artofproblemsolving.com/company/tos)
- AoPS Wiki copyright page (search-engine excerpt; AoPS blocked my direct fetch): the wiki is "currently deciding on a documentation license", and contributors are asked not to take non-public-domain text from elsewhere. The talk page remarks that admins have been deciding for about 15 years. — [AoPS Wiki:Copyright](https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Copyright); [AoPS Wiki talk:Copyright](https://artofproblemsolving.com/wiki/index.php/AoPS_Wiki_talk:Copyright) (not directly verified)
- AoPS Wiki policy page (search excerpt): contributors should avoid copying copyrighted material and, when importing, "ensure permission or fair use compliance". — [AoPS Wiki:Policy](https://wiki.artofproblemsolving.com/wiki/index.php/AoPS_Wiki:Policy)

### Inferences
- Two layers of rights sit on any AoPS-Wiki-derived record. The problem text belongs to the MAA, and the community solutions belong to their individual authors, with a licence to AoPS but none to third parties. Neither layer grants third parties redistribution rights. AoPS forum datasets (project-numina/aops, AoPS-Instruct, NuminaMath `aops_forum`, sandropa) inherit the same issue. `hudsongouge/AoPS-Scrape` (paid course content) is the highest-risk source.
- The MATH takedown shows the risk is real, not hypothetical, for datasets built from AoPS-originated material. A site built on MATH or its mirrors could draw the same kind of notice.

### Gaps
- I could not read the live AoPS Wiki copyright page or per-page footers directly (403), so the "deciding on a licence" status rests on a search snippet.
- It is unknown whether AoPS or the MAA has sent takedowns to other sites or repos, such as GitHub trainer repos. No public record was found.

## Q5. Do dataset licences (MIT, Apache, CC0, CC BY-NC-SA) grant rights to the problem text, and how does fair use apply?

### Takeaway
No. The uploader's licence tag can only license what the uploader owns: at most their curation, formatting or code. It cannot license MAA problem text or AoPS solutions. Fair use is a fact-specific defence, not a licence, and test-question case law has not favoured wholesale copying of secure tests. A free non-profit practice site has a better fair-use position than a commercial one, but reproducing whole exams remains risky.

### Cited Findings
- The same AIME 1983–2024 data appears as CC0 (`gneubig`) and as MIT (`di-zhang-fdu`). Neither uploader is the MAA. — [gneubig API](https://huggingface.co/api/datasets/gneubig/aime-1983-2024); [di-zhang-fdu API](https://huggingface.co/api/datasets/di-zhang-fdu/AIME_1983_2024)
- MATH was tagged MIT, yet AoPS still had the original taken down for containing AoPS IP. — [takedown notice](https://huggingface.co/datasets/huggingface-legal/takedown-notices/raw/main/2025/2025-01-02-AoPS.md)
- *Educational Testing Service v. Katzman*, 793 F.2d 533 (3d Cir. 1986): a test-prep company's copying and distribution of SAT questions was **not fair use**. The court rejected the argument that individual test questions lack protectable expression or merge with unprotected ideas. — [Justia](https://law.justia.com/cases/federal/appellate-courts/F2/793/533/119118/); [Copyright Office Fair Use Index summary](https://www.copyright.gov/fair-use/summaries/eductesting-katzman-3dcir1986.pdf)
- *Chicago Board of Education v. Substance, Inc.*, 354 F.3d 624 (7th Cir. 2003): a teacher publishing six entire secure tests in a newspaper was **not fair use**, even though the purpose was criticism. — [Copyright Office summary](https://www.copyright.gov/fair-use/summaries/chibd-substance-7thcir2003.pdf)
- In 1998 Kaplan paid ETS $150,000 and agreed to stop memorising and reproducing ETS test questions. — [Education Week, 1998](https://www.edweek.org/teaching-learning/ets-settles-lawsuit-against-kaplan-over-alleged-misuse-of-test-questions/1998/01)
- A university (Univ. of Southern Mississippi) posts example AMC problems stating they "are copyrighted by the MAA and are reproduced here under the principle of fair use". — [USM AMC practice problems](https://www.usm.edu/math/amc-practice-problems)
- The Copyright Office Fair Use Index explains the four-factor framework (purpose/character, nature, amount, market effect). — [Copyright Office: More Information on Fair Use](https://www.copyright.gov/fair-use/more-info.html)

### Inferences (not legal advice)
- Factor 1 (purpose) favours a free, non-profit educational trainer, and adding new things like adaptive selection or original solutions helps.
- Factor 2 (nature) is mixed. The problems are creative, but they are published (released after the contest window), which helps the user.
- Factor 3 (amount) is the weak point. A database aims to reproduce whole problems and ultimately whole exams, the "entire work" pattern courts rejected in Substance.
- Factor 4 (market) hurts too. The MAA sells past papers and licenses partners (AoPS Alcumus "with permission"; LIVE "with official legal permission"), so a free full archive substitutes for a licensing market.
- On balance, bulk republication of MAA text and AoPS solutions should be treated as needing permission. Unlike Katzman and Substance, the AMC items are post-release, not secure, which weakens the analogy, but it does not remove the risk.
- Facts and ideas (an answer key, the mathematical content, the fact that "2019 AMC 10A #15 is about X") are not protected by copyright. That is why storing metadata and pointers is low-risk.

### Gaps
- I found no court case or published legal analysis specifically about MAA/AMC problem reuse or online problem databases.
- I found no legal analysis of whether short competition problem statements are "thin" copyright.

## Q6. What do precedent sites do: link out or republish?

### Takeaway
The prominent free archives that republish full AMC text say they have MAA permission (LIVE by Po-Shen Loh, Dr. Xue's Math School). AoPS itself says it uses AMC problems "with permission". Hobby trainers (amctrainer.com) republish scraped AoPS content with a credit line and no stated permission. Link-out designs exist but were not prominent in what I found.

### Cited Findings
- LIVE by Po-Shen Loh hosts the archive "with official legal permission of the Mathematical Association of America (MAA)". It offers free printable PDFs of each past test and an on-site viewer by exam (AMC 8/10/12, AIME), concept and difficulty. — [LIVE past contests](https://live.poshenloh.com/past-contests)
- Dr. Xue's Math School states that "Permission has been granted by MAA to post these tests on this site" (search excerpt). — [xuemath AMC 10 resources](https://www.xuemath.org/amc10-resources)
- AoPS says AMC and MATHCOUNTS problems are in Alcumus "with permission". — [AoPS takedown notice](https://huggingface.co/datasets/huggingface-legal/takedown-notices/raw/main/2025/2025-01-02-AoPS.md)
- amctrainer.com stores the problem and solution HTML scraped from the AoPS Wiki and shows an attribution only. — [AMC-Trainer InfoModal](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/src/lib/components/InfoModal.svelte); [schema.sql](https://raw.githubusercontent.com/andrewboldi/AMC-Trainer/HEAD/worker/schema.sql)
- Research datasets (aimo-validation-*, math-ai/amc23) store an AoPS-wiki `url` per problem. This metadata-plus-pointer pattern is already in common use. — [aimo-validation-aime first-rows](https://datasets-server.huggingface.co/first-rows?dataset=project-numina/aimo-validation-aime&config=default&split=train)

### Inferences
- The serious players got permission from the MAA, which suggests the MAA grants it to educational projects.

### Gaps
- The terms of the MAA permissions granted to LIVE and Xue (fees, scope, attribution, no-solutions clauses) are not public.

## Q7. Practical options: which route is safest for a large, legitimate, maintainable database?

### Takeaway
From safest to riskiest:
1. **Original problems**, plus metadata-only pointers to official or AoPS pages.
2. **Written MAA permission**, which is what LIVE and AoPS appear to have, combined with your own solutions.
3. Fair-use republication of MAA problem text on a strictly non-commercial site, **without AoPS solutions**.
4. Bulk import from HF or GitHub datasets or AoPS scrapes. This is the least safe: the licence tags do not cover the content, and AoPS has already enforced against one such dataset.

### Cited Findings
- The MAA's own terms require "written permission" for revenue-generating reproduction and give a contact (amcinfo@maa.org). This is the route to permission. — [2023 AMC 8 Solutions](https://www.isinj.com/mt-amc8/2023-AMC8-Solutions.pdf)
- Partners demonstrably obtain permission (LIVE, AoPS Alcumus, Putnam Archive). — [LIVE](https://live.poshenloh.com/past-contests); [AoPS notice](https://huggingface.co/datasets/huggingface-legal/takedown-notices/raw/main/2025/2025-01-02-AoPS.md); [Putnam Archive](https://kskedlaya.org/putnam-archive/)
- Required attribution format when using problems: "2017 AMC 8, Problem #21" style credit to the MAA AMC. — [2023 AMC 8 Solutions](https://www.isinj.com/mt-amc8/2023-AMC8-Solutions.pdf)
- AoPS solutions are claimed as proprietary (Alcumus) or are user-owned (wiki and forum, licensed only to AoPS). — [AoPS notice](https://huggingface.co/datasets/huggingface-legal/takedown-notices/raw/main/2025/2025-01-02-AoPS.md); [AoPS ToS](https://artofproblemsolving.com/company/tos)
- Synthetic AMC-style problems exist (NuminaMath-CoT `synthetic_amc`, 62,108 rows, Apache-2.0), but they are LLM rewrites seeded from real AMC problems, and Numina dropped them in 1.5 for quality reasons. — [/statistics](https://datasets-server.huggingface.co/statistics?dataset=project-numina/NuminaMath-CoT&config=default&split=train); [NuminaMath-1.5 README](https://huggingface.co/datasets/project-numina/NuminaMath-1.5/raw/main/README.md)

### Inferences (recommended architecture, not legal advice)
- **Metadata-plus-pointer layer (low risk, build now):** store `(exam, year, variant, problem_number, answer_letter, topic tags, your own difficulty estimate, diagram flag, official/AoPS URL)`. Answer keys and tags are facts. Seed the keys from edev2000 (AMC 12), the AIME 1983–2024 IDs and AoPS-wiki URLs, then verify against official keys. Show the problem by linking out or embedding the AoPS page, not by copying text.
- **Original-content layer (safest, owned outright):** write AMC-style problems and solutions in-house or with volunteers under CC BY-SA, CC BY or similar. LLM-generated variants need human verification, given Numina's quality finding.
- **Permission layer (best user experience):** email amcinfo@maa.org describing a free, non-profit, attribution-preserving trainer, following the LIVE and Xue precedent. Write your own solutions rather than copying AoPS ones.
- **Avoid:** importing MATH or its mirrors (subject to AoPS's takedown claim), `hudsongouge/AoPS-Scrape` (paid course content), and AoPS forum or wiki scrapes for user-facing text. Do not live-scrape AoPS: it is bot-protected and the ToS forbids commercial reproduction.
- **Maintainability:** whichever route you choose, keep provenance and licence fields per record so content can be pulled quickly if a takedown arrives.

### Gaps
- MAA's response time, fees and typical terms for permission requests are unknown.
- I found no openly licensed (CC-BY or similar) bank of original AMC-level problems large enough to serve as a drop-in replacement. Possible candidates were not audited.
