// Serve the built site locally with the real Worker (grading API included).
// Usage: node tools/scripts/serve.mjs   (PORT env var, default 4321; LEMMA_LOCAL=1 forces local-only bindings)
// Run the build first (content:build, then the astro build in apps/web).
//
// Ask Lemma's Workers AI binding only works when wrangler is logged in to Cloudflare. So this first starts
// wrangler normally (the AI binding goes to the user's free Workers AI allowance) and, if that exits within
// 30 s (not logged in, token expired, offline), starts it again with --local: everything but the tutor works.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const web = join(root, 'apps', 'web');
const port = process.env.PORT || '4321';
// The Cloudflare account to use for the AI binding, kept out of git in /.cloudflare-account.
const accountFile = join(root, '.cloudflare-account');
if (!process.env.CLOUDFLARE_ACCOUNT_ID && existsSync(accountFile)) {
  process.env.CLOUDFLARE_ACCOUNT_ID = readFileSync(accountFile, 'utf8').trim();
}
let child = null;

function start(local) {
  const args = [
    join(web, 'node_modules', 'wrangler', 'bin', 'wrangler.js'),
    'dev',
    ...(local ? ['--local'] : []),
    '--port',
    port,
    '--ip',
    '127.0.0.1',
    '--persist-to',
    '.wrangler/state-local',
  ];
  const startedAt = Date.now();
  child = spawn(process.execPath, args, { cwd: web, stdio: 'inherit' });
  child.on('exit', (code) => {
    if (!local && code !== 0 && Date.now() - startedAt < 30_000) {
      console.log('[serve] wrangler could not reach Cloudflare; serving with local bindings (no Ask Lemma).');
      start(true);
      return;
    }
    process.exit(code ?? 0);
  });
}

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child?.kill(sig));
start(process.env.LEMMA_LOCAL === '1');
