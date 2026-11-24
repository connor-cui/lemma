// Loads the contest problems' community solutions into D1 (table `solution`, migration 0001), where
// POST /api/solution serves them on click. Solutions never go into static files.
//
//   npx tsx tools/scripts/load-solutions.ts            local D1 (apps/web/.wrangler/state-local, the
//                                                      state tools/scripts/serve.mjs uses)
//   npx tsx tools/scripts/load-solutions.ts --remote   the deployed `trainer` database
//   options: --data <dir> (default content-inbox/trivial/public/data), --content <dir> (default
//            content), --prune (empty the table first), --dry-run (write the SQL files only)
//
// Steps: apply the D1 migrations; take the top solution of every published contest problem from the
// local data set (tools/import/src/trivial/solutions.ts; nothing is fetched); copy the figures they use
// to <content>/solutions/img/ and write the id list <content>/solutions/index.json, which the content
// build (tools/import/src/build.ts) publishes as /d/<sha>.<ext> and as each problem's has-solution flag;
// then write batched INSERT OR REPLACE files to build/solutions-sql/ and run each with
// `wrangler d1 execute trainer --file`. Run the content build and the site build after this, so the
// figures and flags reach the site.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  extractSolutions,
  publishedContestIds,
  type SolutionRecord,
  writeSolutionAssets,
} from '../import/src/trivial/solutions';

const root = resolve(import.meta.dirname, '..', '..');
const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const arg = (n: string, def: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? (args[i + 1] as string) : def;
};
const remote = flag('remote');
const dryRun = flag('dry-run');
const data = resolve(root, arg('data', 'content-inbox/trivial/public/data'));
const content = resolve(root, arg('content', 'content'));
const web = join(root, 'apps', 'web');
const sqlDir = join(root, 'build', 'solutions-sql');
/** Bytes of SQL per file: small enough for wrangler's local runner and the remote import. */
const BATCH_BYTES = 1_500_000;

const q = (s: string | null) => (s === null ? 'NULL' : `'${s.replace(/'/g, "''")}'`);

function insertSql(r: Pick<SolutionRecord, 'problem_id' | 'html' | 'source' | 'heading' | 'more_url'>) {
  return `INSERT OR REPLACE INTO solution (problem_id, html, source, heading, more_url) VALUES (${q(r.problem_id)}, ${q(r.html)}, ${q(r.source)}, ${q(r.heading)}, ${q(r.more_url)});\n`;
}

function wrangler(...a: string[]) {
  const where = remote ? ['--remote'] : ['--local', '--persist-to', '.wrangler/state-local'];
  const res = spawnSync(
    process.execPath,
    [join(web, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), ...a, ...where],
    {
      cwd: web,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      env: { ...process.env, CI: '1' },
    },
  );
  if (res.status !== 0) {
    console.error(res.stdout, res.stderr);
    throw new Error(`wrangler ${a.slice(0, 3).join(' ')} failed (exit ${res.status})`);
  }
  return res.stdout;
}

const t0 = Date.now();
const published = publishedContestIds(content);
if (published.size === 0) throw new Error(`no contest problems in ${content}/contest; run the import first`);
const rep = extractSolutions({ data, published });
const reasons = new Map<string, number>();
for (const m of rep.missing) reasons.set(m.reason, (reasons.get(m.reason) ?? 0) + 1);
console.log(
  `solutions: ${rep.records.length} of ${published.size} published contest problems, ${rep.images} figures` +
    (rep.droppedImages ? `, ${rep.droppedImages} image(s) not in the data (left out)` : ''),
);
for (const [r, n] of reasons) console.log(`  no solution: ${n} (${r})`);

writeSolutionAssets(content, rep.records);

rmSync(sqlDir, { recursive: true, force: true });
mkdirSync(sqlDir, { recursive: true });
const files: string[] = [];
let buf = flag('prune') ? 'DELETE FROM solution;\n' : '';
let total = 0;
const flush = () => {
  if (!buf) return;
  const f = join(sqlDir, `${String(files.length).padStart(3, '0')}.sql`);
  writeFileSync(f, buf);
  files.push(f);
  buf = '';
};
for (const r of rep.records) {
  const s = insertSql(r);
  total += Buffer.byteLength(s);
  if (buf && Buffer.byteLength(buf) + Buffer.byteLength(s) > BATCH_BYTES) flush();
  buf += s;
}
flush();
console.log(`  SQL: ${files.length} file(s), ${(total / 1e6).toFixed(1)} MB in ${sqlDir}`);

if (!dryRun) {
  console.log(`  applying migrations (${remote ? 'remote' : 'local'})…`);
  wrangler('d1', 'migrations', 'apply', 'DB');
  for (const [i, f] of files.entries()) {
    wrangler('d1', 'execute', 'trainer', '--file', f, '--yes');
    console.log(`  loaded ${i + 1}/${files.length}`);
  }
  const out = wrangler(
    'd1',
    'execute',
    'trainer',
    '--json',
    '--command',
    'SELECT count(*) AS n, sum(length(html)) AS bytes FROM solution',
  );
  console.log(`  D1 now: ${out.replace(/\s+/g, ' ').trim().slice(0, 300)}`);
}
console.log(`done in ${Math.round((Date.now() - t0) / 1000)} s. Next: the content build and the site build.`);
