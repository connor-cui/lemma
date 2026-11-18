// Astro config for the trainer site (blueprint §10.1, §13.2, §18.1).
// Static output; the only on-demand route is /api/* (prerender = false), served by one Worker.
import { readdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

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

export default defineConfig({
  site: 'https://trainer.invalid',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  // M1 has no accounts and no sessions; this also stops the adapter from adding a KV binding.
  session: false,
  adapter: cloudflare({ imageService: 'passthrough', prerenderEnvironment: 'node' }),
  integrations: [preact(), staticBudget()],
  devToolbar: { enabled: false },
  // Shiki emits inline styles that CSP blocks; the site has no code blocks anyway.
  markdown: { syntaxHighlight: false },
  vite: {
    // No data: URIs: KaTeX fonts must be same-origin files under the CSP (font-src falls back to 'self').
    build: { sourcemap: false, assetsInlineLimit: 0 },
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
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
});
