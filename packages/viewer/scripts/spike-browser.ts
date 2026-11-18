/**
 * Headless browser run of the viewer spike: builds the harness, serves it with the strict CSP
 * (vite preview), and drives Chromium through every synthetic fixture.
 *
 *   tsx packages/viewer/scripts/spike-browser.ts
 *
 * Profiles: "laptop" (this machine, no throttling) and "phone-emulated" (390×844 at DPR 3 with
 * 4× CPU throttling through CDP; an emulation, not a real phone). Writes
 * spike/pdf-viewer/browser-results.json.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { build, preview } from 'vite';
import { formatJson } from './fmt';
import { FIXTURE_NAMES } from './truth-check';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = resolve(here, '..');
const OUT = resolve(pkg, '../../spike/pdf-viewer/browser-results.json');

interface Profile {
  name: 'laptop' | 'phone-emulated';
  viewport: { width: number; height: number };
  dpr: number;
  cpuThrottle: number;
}
const PROFILES: Profile[] = [
  { name: 'laptop', viewport: { width: 1280, height: 900 }, dpr: 1, cpuThrottle: 1 },
  { name: 'phone-emulated', viewport: { width: 390, height: 844 }, dpr: 3, cpuThrottle: 4 },
];

async function main(): Promise<void> {
  const configFile = join(pkg, 'vite.spike.config.ts');
  await build({ configFile, logLevel: 'warn' });
  const server = await preview({ configFile, logLevel: 'warn' });
  const base = server.resolvedUrls?.local[0] ?? 'http://localhost:4179/';
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
  const runs: unknown[] = [];
  const version = browser.version();

  interface Variant {
    profile: Profile;
    wasm: boolean;
    textLayer: boolean;
    /** false strips the CSP header (route interception), to see what the CSP blocks. */
    csp: boolean;
    reps: number;
    fixtures?: readonly string[];
  }
  const [laptop, phone] = PROFILES as [Profile, Profile];
  const variants: Variant[] = [
    { profile: laptop, wasm: false, textLayer: false, csp: true, reps: 3 },
    { profile: phone, wasm: false, textLayer: false, csp: true, reps: 3 },
    { profile: laptop, wasm: true, textLayer: false, csp: true, reps: 1 },
    {
      profile: laptop,
      wasm: true,
      textLayer: false,
      csp: false,
      reps: 1,
      fixtures: ['synthetic-two-column'],
    },
    { profile: laptop, wasm: false, textLayer: true, csp: true, reps: 1 },
  ];

  // Optional filter for debugging: --only=<fixture>
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
  for (const v of variants) {
    const names = (v.fixtures ?? FIXTURE_NAMES).filter((f) => !only || f === only);
    for (const name of names)
      for (let rep = 0; rep < v.reps; rep++) {
        const ctx = await browser.newContext({
          viewport: v.profile.viewport,
          deviceScaleFactor: v.profile.dpr,
        });
        if (!v.csp) {
          await ctx.route('**/*', async (route) => {
            const resp = await route.fetch();
            const headers = { ...resp.headers() };
            delete headers['content-security-policy'];
            await route.fulfill({ response: resp, headers });
          });
        }
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        if (v.profile.cpuThrottle > 1)
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: v.profile.cpuThrottle });
        // CSP violations inside the pdf.js worker fire on the worker's global scope, not the document.
        const workers: import('@playwright/test').Worker[] = [];
        page.on('worker', (w) => {
          workers.push(w);
          w.evaluate(() => {
            const g = globalThis as unknown as { __v: string[]; addEventListener: typeof addEventListener };
            g.__v = [];
            g.addEventListener('securitypolicyviolation', (e) => {
              const ev = e as SecurityPolicyViolationEvent;
              g.__v.push(`${ev.effectiveDirective} ${ev.blockedURI}`);
            });
          }).catch(() => undefined);
        });
        const requests: string[] = [];
        const console_: string[] = [];
        const offOrigin: string[] = [];
        page.on('request', (r) => {
          requests.push(r.url());
          if (!r.url().startsWith(base) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) {
            offOrigin.push(r.url());
          }
        });
        page.on('console', (m) => {
          if (m.type() === 'error' || m.type() === 'warning') console_.push(`${m.type()}: ${m.text()}`);
        });
        page.on('pageerror', (e) => console_.push(`pageerror: ${e.message}`));
        const q = `?auto=${name}&wasm=${v.wasm ? 1 : 0}&tl=${v.textLayer ? 1 : 0}`;
        await page.goto(`${base}${q}`, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => typeof window.__spikeGo === 'function');
        const pdfjsBeforeGo = requests.filter((u) => /\/assets\/pdf[.-]/.test(u));
        await page.evaluate(() => window.__spikeGo?.());
        await page.waitForFunction(() => window.__spikeDone === true, undefined, { timeout: 120_000 });

        if (name === 'synthetic-scanned') {
          // The manual fallback: drag a box on page 1 with the real mouse, then one through the hook.
          const canvas = page.locator('#manual-page canvas');
          await canvas.scrollIntoViewIfNeeded();
          const bb = await canvas.boundingBox();
          if (bb) {
            await page.mouse.move(bb.x + 20, bb.y + 50);
            await page.mouse.down();
            await page.mouse.move(bb.x + 300, bb.y + 190, { steps: 8 });
            await page.mouse.up();
          }
          await page.evaluate(() => window.__spikeManualBox?.(2, 40, 200, 520, 130));
          await page.waitForFunction(() => (window.__spikeResults[0]?.manual_boxes.length ?? 0) >= 2);
        }
        const metrics = (await cdp
          .send('Performance.enable')
          .then(() => cdp.send('Performance.getMetrics'))) as {
          metrics: { name: string; value: number }[];
        };
        const m = Object.fromEntries(metrics.metrics.map((x) => [x.name, x.value]));
        const result = await page.evaluate(() => window.__spikeResults[0]);
        const workerViolations: string[] = [];
        for (const w of workers) {
          const got = await w
            .evaluate(() => (globalThis as unknown as { __v?: string[] }).__v ?? [])
            .catch(() => [] as string[]);
          workerViolations.push(...got);
        }
        runs.push({
          profile: v.profile.name,
          use_wasm: v.wasm,
          text_layer: v.textLayer,
          csp: v.csp,
          rep,
          fixture: name,
          worker_csp_violations: workerViolations,
          pdfjs_requested_before_use: pdfjsBeforeGo,
          off_origin_requests: offOrigin,
          console: console_.slice(0, 20),
          cdp_js_heap_used_mb: Math.round(((m.JSHeapUsedSize ?? 0) / 1048576) * 10) / 10,
          result,
        });
        const r = result as {
          status: string;
          timings_ms: { first_crop_from_start: number };
          csp_violations: unknown[];
        };
        console.log(
          `${v.profile.name}${v.wasm ? ' +wasm' : ''}${v.textLayer ? ' +textlayer' : ''}${v.csp ? '' : ' (no CSP)'} ${name}#${rep}: ${r.status}, first crop ${r.timings_ms.first_crop_from_start} ms, CSP violations ${r.csp_violations.length}+${workerViolations.length} (worker), console ${console_.length}`,
        );
        await ctx.close();
      }
  }
  await browser.close();
  await new Promise<void>((res) => server.httpServer.close(() => res()));
  writeFileSync(
    OUT,
    `${JSON.stringify({ generated_at: new Date().toISOString(), chromium: version, base, runs }, null, 1)}\n`,
  );
  formatJson([OUT]);
  console.log(`wrote ${OUT}`);
}

await main();
