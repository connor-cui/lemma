// Type-check every project that has a tsconfig.json (there is no root solution tsconfig; see
// docs/m1/deviations-web.md). Runs `tsc -p` per project and fails if any project fails.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const projects = ['apps', 'packages', 'tools']
  .flatMap((d) => readdirSync(join(root, d)).map((n) => join(d, n)))
  .concat('e2e')
  .filter((p) => existsSync(join(root, p, 'tsconfig.json')));
let failed = 0;
for (const p of projects) {
  const r = spawnSync('npx', ['tsc', '-p', p], { cwd: root, stdio: 'inherit', shell: true });
  console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${p}`);
  if (r.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
