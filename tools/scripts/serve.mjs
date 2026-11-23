// Serve the built site locally with the real Worker (grading API included).
// Usage: node tools/scripts/serve.mjs   (PORT env var, default 4321)
// Run the build first (content:build, then the astro build in apps/web).
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const web = join(import.meta.dirname, '..', '..', 'apps', 'web');
const port = process.env.PORT || '4321';
const child = spawn(
  process.execPath,
  [
    join(web, 'node_modules', 'wrangler', 'bin', 'wrangler.js'),
    'dev',
    // Local bindings only: the Workers AI binding (Ask Lemma) needs a Cloudflare login otherwise.
    '--local',
    '--port',
    port,
    '--ip',
    '127.0.0.1',
    '--persist-to',
    '.wrangler/state-local',
  ],
  { cwd: web, stdio: 'inherit' },
);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code) => process.exit(code ?? 0));
