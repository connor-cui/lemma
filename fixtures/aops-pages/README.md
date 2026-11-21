# SYNTHETIC AoPS-format pages (test fixtures)

Every problem in this folder is MADE UP for tests. None is a real contest problem, and the
answer keys belong to these made-up problems only. The exams use the synthetic variant `z`
(`amc10-1999z`, `aime-1999z`, `imo-1999z`), which can never collide with a real exam id.

The pages copy the structure of an AoPS Wiki page saved with "Webpage, complete", so the
importer (`tools/import/src/aops/`) can be tested without fetching anything from AoPS.

Regenerate: `npx tsx tools/import/src/aops/make-fixture-pages.ts`, then import into the fixture
content: `npx tsx tools/import/src/import-cli.ts --inbox fixtures/aops-pages --out fixtures/content --date 2026-11-19`.
