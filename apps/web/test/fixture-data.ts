// Fixture data for the web unit tests, independent of src/data/generated (M2: the site is now built from
// the real library, whose counts the tests must not depend on). The content build runs once per test
// file on fixtures/content into a scratch directory laid out like the repository, as the import tool's own
// tests do; tests read the generated JSON and the bank index from there.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../../../tools/import/src/build';
import { FIXTURE_CONTENT_DIR, scratchBuildPaths } from '../../../tools/import/src/paths';

export interface FixtureData {
  generated: string;
  publicDir: string;
  json<T>(name: string): T;
  cleanup(): void;
}

export async function fixtureBuild(): Promise<FixtureData> {
  const root = mkdtempSync(join(tmpdir(), 'lemma-web-fixtures-'));
  const paths = scratchBuildPaths(root);
  const r = await build({ quiet: true, paths, contentDir: FIXTURE_CONTENT_DIR });
  if (!r.ok) throw new Error('fixture content build failed');
  return {
    generated: paths.generatedDir,
    publicDir: paths.publicDir,
    json: <T>(name: string) => JSON.parse(readFileSync(join(paths.generatedDir, name), 'utf8')) as T,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}
