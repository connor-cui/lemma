// Lighthouse CI (AT-M1-15, §10.4 performance budget): mobile emulation on an on-screen problem page and
// both exam pages, served by `wrangler dev` from the production build (gzip on, like Cloudflare).
// Set CHROME_PATH to a Chrome/Chromium binary (CI uses Playwright's Chromium).
const PORT = process.env.LHCI_PORT || '4322';
const base = `http://127.0.0.1:${PORT}`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: `node apps/web/node_modules/wrangler/bin/wrangler.js dev --local --cwd apps/web --port ${PORT} --ip 127.0.0.1`,
      startServerReadyPattern: 'Ready on',
      startServerReadyTimeout: 120000,
      url: [`${base}/p/o-0001`, `${base}/p/o-0003`, `${base}/exams/amc10/2023a`, `${base}/exams/aime/2024i`],
      numberOfRuns: 1,
      chromePath: process.env.CHROME_PATH,
      settings: {
        // Lighthouse's default mobile preset (Moto G Power, slow 4G, 4x CPU slowdown).
        chromeFlags: '--headless=new --no-sandbox --no-first-run',
        onlyCategories: ['performance', 'accessibility', 'best-practices'],
      },
    },
    assert: {
      assertions: {
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        // JS ≤ 35 KB gzipped (transfer size; the PDF viewer is not loaded on these pages).
        'resource-summary:script:size': ['error', { maxNumericValue: 35 * 1024 }],
        'categories:accessibility': ['error', { minScore: 1 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
};
