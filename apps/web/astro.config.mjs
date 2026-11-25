// Astro config for the trainer site (blueprint §10.1, §13.2, §18.1).
// Static output; the only on-demand route is /api/* (prerender = false), served by one Worker.
import { createHash } from 'node:crypto';
import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';
import { THEME_BOOT } from './src/lib/theme-boot.mjs';

/** §18.2: the build asserts fewer than 18,000 static files (Workers static-asset limit is 20,000). */
const STATIC_FILE_LIMIT = 18_000;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

/** Fails the build at >= 18,000 static files and strips any source map (§10.5: maps are never published). */
function staticBudget() {
  return {
    name: 'trainer:static-budget',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const distRoot = join(root, '..');
        const files = await walk(root);
        // Source maps are never published, client or server (R1-30).
        for (const f of await walk(distRoot)) {
          if (f.endsWith('.map')) await rm(f);
        }
        const count = files.filter((f) => !f.endsWith('.map')).length;
        if (count >= STATIC_FILE_LIMIT) {
          throw new Error(`static file count ${count} is not below ${STATIC_FILE_LIMIT} (§18.2)`);
        }
        const st = await stat(root);
        logger.info(`static files: ${count} (< ${STATIC_FILE_LIMIT}) in ${st.isDirectory() ? root : '?'}`);
      },
    },
  };
}

/** Must match PRECACHE_MARKER in src/lib/sw-source.ts. */
const PRECACHE_MARKER = '[/*__TRAINER_PRECACHE__*/]';

/**
 * Writes the release's asset list into dist/client/sw.js (TEC-01, TEC-04): every /_astro/ JS chunk and
 * stylesheet, plus the current bank index (/idx/v<hash>/). Taken from the build output, so it can't
 * drift from what the pages load.
 */
function precacheList() {
  return {
    name: 'trainer:sw-precache',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        // /redirects.txt (src/pages/redirects.txt.ts) becomes /_redirects: Astro skips `_` routes.
        const red = join(root, 'redirects.txt');
        try {
          await writeFile(join(root, '_redirects'), await readFile(red, 'utf8'));
          await rm(red);
        } catch {
          // No duplicates in this build: no redirects file.
        }
        const swPath = join(root, 'sw.js');
        const files = (await walk(root))
          .map((f) => `/${relative(root, f).split(sep).join('/')}`)
          .filter(
            (u) =>
              (u.startsWith('/_astro/') && /\.(js|css)$/.test(u)) || /^\/idx\/v[^/]+\/[^/]+\.json$/.test(u),
          )
          .sort();
        const src = await readFile(swPath, 'utf8');
        if (!src.includes(PRECACHE_MARKER)) throw new Error('sw.js has no precache marker');
        // The cache name also carries a hash of the asset list (WB-06): a code-only deploy (same date, same
        // content) still gets a new cache, so the one from two releases back is deleted.
        const buildHash = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 8);
        const out = src
          .replace(PRECACHE_MARKER, JSON.stringify(files))
          .replace(/const CACHE = "([^"]+)";/, (_m, name) => `const CACHE = "${name}-${buildHash}";`);
        await writeFile(swPath, out);
        // The app shell and chunks only: pages (about 20k at M2 scale) are cached as they are visited.
        if (files.length > 400) throw new Error(`sw.js would precache ${files.length} files (limit 400)`);
        logger.info(`sw.js precaches ${files.length} assets`);
      },
    },
  };
}

/**
 * KaTeX's stylesheet with `font-display: optional` on its @font-face rules (VB-06): the math fonts are
 * preloaded on /p, so they are normally ready for the first layout; when they are not, the page keeps its
 * first layout instead of re-wrapping the statement (a 28 px jump of the figure) when they arrive.
 */
function katexFontDisplay() {
  return {
    name: 'trainer:katex-font-display',
    transform(code, id) {
      if (!/katex(\.min)?\.css($|\?)/.test(id)) return null;
      return { code: code.replace(/font-display:\s*block/g, 'font-display:optional'), map: null };
    },
  };
}

export default defineConfig({
  // The public address (2026-11-24): the free workers.dev host. Canonical links, the sitemap and
  // robots.txt's Sitemap line all come from it. Change it here if the site moves to its own domain.
  site: 'https://lemma.math-prep.workers.dev',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  // M1 has no accounts and no sessions; this also stops the adapter from adding a KV binding.
  session: false,
  // remoteBindings: false: the Workers AI binding (/api/ask, docs/m2/chatbot.md) is remote-only, and
  // with remote bindings on, `astro dev` would demand a Cloudflare login. Off, the tutor says "resting".
  adapter: cloudflare({ imageService: 'passthrough', prerenderEnvironment: 'node', remoteBindings: false }),
  // Order matters (M2): the precache list is written first, so a file-budget failure can never leave
  // sw.js with its marker unfilled; the budget then counts the finished output (_redirects included).
  integrations: [preact(), precacheList(), staticBudget()],
  devToolbar: { enabled: false },
  // Shiki emits inline styles that CSP blocks; the site has no code blocks anyway.
  markdown: { syntaxHighlight: false },
  vite: {
    // No data: URIs: KaTeX fonts must be same-origin files under the CSP (font-src falls back to 'self').
    build: {
      sourcemap: false,
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          // M2 added islands (shuffler, proof exam, self-assessment) that share the device-storage helpers,
          // and Rollup then cut them into five small chunks: each one compresses worse and costs a request,
          // which pushed the exam page past the 35 KB transfer budget. One chunk for the set, as in M1.
          manualChunks(id) {
            const path = id.split(String.fromCharCode(92)).join('/');
            if (
              /\/apps\/web\/src\/(lib\/(saver|persist|tabsync|idb-read|sheet|api)\.ts|components\/SaveNotice\.tsx)$/.test(
                path,
              )
            )
              return 'store';
            return undefined;
          },
        },
      },
    },
    plugins: [katexFontDisplay()],
  },
  security: {
    checkOrigin: true,
    csp: {
      algorithm: 'SHA-256',
      // §13.2. frame-ancestors cannot be set from a <meta> CSP; public/_headers sends it.
      directives: [
        "default-src 'self'",
        "img-src 'self' blob:",
        "connect-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
      ],
      // KaTeX output carries style="" attributes (struts, kerning), so style attributes are allowed
      // through style-src-attr only; <style>/<link> stay on 'self' plus Astro's hashes.
      // The one inline script of our own: the theme boot (COL-12), hashed like every other script.
      scriptDirective: {
        hashes: [`sha256-${createHash('sha256').update(THEME_BOOT).digest('base64')}`],
      },
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
});
