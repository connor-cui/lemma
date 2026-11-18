// Playwright E2E for M1 (§15.3, §18.3). Runs against the production build served by `wrangler dev`
// (static assets + the /api Worker in workerd), so the CSP <meta>, public/_headers and the Worker's own
// headers are all real. Build first: `pnpm build` (or `npx tsx tools/import/src/build.ts` then
// `pnpm --filter @trainer/web build`).
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4321);
export const BASE_URL = `http://127.0.0.1:${PORT}`;

// Specs that run in every engine. Everything else runs in Chromium only (axe, Lighthouse-style
// measurements and screenshots need one reference engine).
const CROSS_ENGINE = /(determinism|grading|smoke)\.spec\.ts/;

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
    command: `node node_modules/wrangler/bin/wrangler.js dev --port ${PORT} --ip 127.0.0.1 --log-level warn --var TRAINER_RL_OFF:1`,
    cwd: 'apps/web',
    url: `${BASE_URL}/manifest.webmanifest`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
