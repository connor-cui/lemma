// Post-process drizzle-kit SQL migrations: add WITHOUT ROWID to the tables listed in the schema,
// including drizzle-kit's `__new_<table>` rebuilds (GRD-A-15). Exits 1 if any listed table would
// still be created as a rowid table afterwards. The logic lives in `src/without-rowid.ts` (tested).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WITHOUT_ROWID_TABLES } from '../src/schema.ts';
import { addWithoutRowid, rowidTableProblems } from '../src/without-rowid.ts';

const dir = join(import.meta.dirname, '..', 'migrations');
let failed = false;
for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql'))) {
  const path = join(dir, f);
  const before = readFileSync(path, 'utf8');
  const after = addWithoutRowid(before, WITHOUT_ROWID_TABLES);
  if (after !== before) writeFileSync(path, after);
  const problems = rowidTableProblems(after, WITHOUT_ROWID_TABLES);
  if (problems.length > 0) {
    console.error(
      `without-rowid: ${f} still creates rowid tables or uses an unsupported form: ${problems.join(', ')}`,
    );
    failed = true;
  }
}
if (failed) process.exit(1);
console.log('without-rowid: processed migrations in', dir);
