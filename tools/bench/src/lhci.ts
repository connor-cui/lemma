// Runs Lighthouse CI against a Chromium that Playwright launches with a remote-debugging port.
// Some sandboxes (this Windows dev box included) refuse chrome-launcher's own spawn ("spawn UNKNOWN");
// Lighthouse connects to an already-listening Chrome on --port instead of spawning one.
// Usage: npx tsx tools/bench/src/lhci.ts   (after the site build)
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.LHCI_CHROME_PORT ?? 9222);
const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
try {
  const cli = new URL('../../../node_modules/@lhci/cli/src/cli.js', import.meta.url);
  const res = spawnSync(
    process.execPath,
    [cli.pathname.replace(/^\/([A-Za-z]:)/, '$1'), 'autorun', `--collect.settings.port=${PORT}`],
    {
      stdio: 'inherit',
      env: process.env,
    },
  );
  process.exitCode = res.status ?? 1;
} finally {
  await browser.close();
}
