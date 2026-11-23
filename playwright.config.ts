// Playwright E2E for M1 (§15.3, §18.3). Runs against the production build served by `wrangler dev`
// (static assets + the /api Worker in workerd), so the CSP <meta>, public/_headers and the Worker's own
// headers are all real. Build first: `pnpm build` (or `npx tsx tools/import/src/build.ts` then
// `pnpm --filter @trainer/web build`).
import { defineConfig, devices } from '@playwright/test';

// Its own port (TEC-10): 4321/4322 are the user's servers. An existing server on the port is reused only
// when E2E_REUSE=1 asks for it, so a stray server can never stand in for the build under test.
const PORT = Number(process.env.E2E_PORT ?? 4410);
export const BASE_URL = `http://127.0.0.1:${PORT}`;

// Specs that run in every engine. Everything else runs in Chromium only (axe, Lighthouse-style
// measurements and screenshots need one reference engine).
// layout.spec runs in both: the layout spec's acceptance (§8) is checked in Chromium and WebKit.
// focus.spec too since round A: WebKit dropped focus requests that Chromium kept (TA-04).
// M2: the split exam, the shuffler and proof exams run in WebKit too (keys, focus, sticky layout).
const CROSS_ENGINE =
  /(determinism|grading|smoke|layout|focus|brand|visual-system|split-exam|shuffle|proof-exam)\.spec\.ts/;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    // The production service worker is exercised by its own test; elsewhere it would cache pages
    // between tests.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    locale: 'en-US',
    timezoneId: 'UTC',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: CROSS_ENGINE },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: CROSS_ENGINE },
  ],
  webServer: {
    // TRAINER_RL_OFF:1 turns the /api rate limit off for the suite's hundreds of requests (GRD-B-11:
    // an explicit dev-only variable, not a hostname exemption). It is never set in wrangler.jsonc.
    // --persist-to: its own local state (D1/rate-limit sqlite), so it can run beside another wrangler dev
    // without SQLITE_BUSY (TEC-11). .wrangler/ is git-ignored. --local: the Workers AI binding (/api/ask) is
    // remote-only and would make wrangler dev demand a Cloudflare login; locally the tutor reports "resting".
    command: `node node_modules/wrangler/bin/wrangler.js dev --local --port ${PORT} --ip 127.0.0.1 --log-level warn --persist-to ${process.env.E2E_STATE ?? '.wrangler/e2e-state'} --var TRAINER_RL_OFF:1`,
    // E2E_WEB_DIR: the fixture site from e2e/build-fixture-site.ts (.e2e-web/apps/web), so apps/web
    // keeps the real library the user's :4321 server serves.
    cwd: process.env.E2E_WEB_DIR ?? 'apps/web',
    url: `${BASE_URL}/manifest.webmanifest`,
    reuseExistingServer: process.env.E2E_REUSE === '1',
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
