/**
 * Viewer spike harness (blueprint §10.6.5, AT-M1-24).
 *
 *   pnpm spike:viewer                 interactive dev server (no CSP)
 *   pnpm --filter @trainer/viewer spike:browser   build + preview with the strict CSP, driven headlessly
 *
 * The synthetic fixtures in spike/pdf-viewer/fixtures are served as static files.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The CSP the viewer page is tested under: §13.2's baseline plus `worker-src 'self'` (§10.6.1).
 * No `'wasm-unsafe-eval'`, no `'unsafe-eval'`, no inline scripts or styles.
 */
export const SPIKE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

export default defineConfig({
  root: resolve(here, 'spike-harness'),
  publicDir: resolve(here, '../../spike/pdf-viewer/fixtures'),
  base: './',
  build: {
    outDir: resolve(here, '../../build/spike-harness'),
    emptyOutDir: true,
    // Keep the worker as a hashed same-origin file, never inlined as a data: URL.
    assetsInlineLimit: 0,
    modulePreload: false,
    target: 'es2022',
  },
  preview: {
    port: 4179,
    strictPort: true,
    headers: { 'Content-Security-Policy': SPIKE_CSP, 'X-Content-Type-Options': 'nosniff' },
  },
  server: { port: 4178 },
});
