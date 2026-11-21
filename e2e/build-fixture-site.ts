// Builds the e2e site from fixtures/content in its own directory (.e2e-web/, git-ignored), never in
// apps/web: apps/web/dist and apps/web/src/data/generated always hold the real library, which the user's
// server on :4321 serves (M2). The copy shares apps/web's node_modules through junctions.
//
//   npx tsx e2e/build-fixture-site.ts
//   E2E_WEB_DIR=.e2e-web/apps/web E2E_PORT=4930 npx playwright test --project=chromium
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { build } from '../tools/import/src/build';
import { FIXTURE_CONTENT_DIR, REPO_ROOT, scratchBuildPaths } from '../tools/import/src/paths';

const root = join(REPO_ROOT, '.e2e-web');
const web = join(root, 'apps', 'web');
const src = join(REPO_ROOT, 'apps', 'web');

for (const sub of ['src', 'scripts', 'public']) rmSync(join(web, sub), { recursive: true, force: true });
rmSync(join(web, 'dist'), { recursive: true, force: true });
mkdirSync(web, { recursive: true });
for (const f of ['src', 'scripts', 'public']) {
  cpSync(join(src, f), join(web, f), {
    recursive: true,
    // The real library's generated files are replaced by the fixture build below.
    filter: (p) =>
      !/[\\/](data[\\/]generated|public[\\/](idx|d))([\\/]|$)/.test(p) && !p.endsWith('keys.generated.ts'),
  });
}
for (const f of ['astro.config.mjs', 'package.json', 'tsconfig.json', 'wrangler.jsonc'])
  cpSync(join(src, f), join(web, f));
const link = (target: string, path: string) => {
  if (!existsSync(path)) symlinkSync(target, path, 'junction');
};
link(join(src, 'node_modules'), join(web, 'node_modules'));
link(join(REPO_ROOT, 'node_modules'), join(root, 'node_modules'));
link(join(REPO_ROOT, 'packages'), join(root, 'packages'));
link(join(REPO_ROOT, 'fixtures'), join(root, 'fixtures'));
cpSync(join(REPO_ROOT, 'tsconfig.base.json'), join(root, 'tsconfig.base.json'));

const r = await build({ quiet: true, paths: scratchBuildPaths(root), contentDir: FIXTURE_CONTENT_DIR });
if (!r.ok) throw new Error('fixture content build failed');
execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { cwd: web, stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/check-dist.ts'], { cwd: web, stdio: 'inherit' });
console.log(`fixture site built in ${web}`);
