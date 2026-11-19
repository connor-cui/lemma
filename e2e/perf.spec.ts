// AT-M1-15 (local stand-in for Lighthouse CI): mobile-class emulation in Chromium (412 x 823, slow 4G:
// 150 ms RTT and 1.6 Mbps down, 4x CPU slowdown) on /p/* and the exam pages. Asserts LCP ≤ 2.5 s,
// CLS ≤ 0.1 and ≤ 35 KB of gzipped JS transferred up front; the PDF viewer is never requested.
// lighthouserc.cjs runs the real Lighthouse in CI; see docs/m1/deviations-web.md for why it can't
// complete on this machine.
import { expect, test } from './fixtures';

test.use({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });

const PAGES = ['/p/o-0001', '/p/o-0003', '/p/o-0004', '/exams/amc10/2023a', '/exams/aime/2024i'];

for (const path of PAGES) {
  test(`mobile budget ${path}`, async ({ page, context }, testInfo) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let jsBytes = 0;
    const scripts: string[] = [];
    const byId = new Map<string, string>();
    cdp.on('Network.responseReceived', (e) => {
      if (e.type === 'Script') byId.set(e.requestId, e.response.url);
    });
    cdp.on('Network.loadingFinished', (e) => {
      const url = byId.get(e.requestId);
      if (url) {
        jsBytes += e.encodedDataLength;
        scripts.push(`${url.replace(/^.*\/_astro\//, '')} ${e.encodedDataLength}`);
      }
    });
    await page.addInitScript(() => {
      const w = window as unknown as { __lcp: number; __cls: number };
      w.__lcp = 0;
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.__lcp = e.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!e.hadRecentInput) w.__cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const { lcp, cls } = await page.evaluate(() => {
      const w = window as unknown as { __lcp: number; __cls: number };
      return { lcp: w.__lcp, cls: w.__cls };
    });
    const inline = await page.evaluate(() =>
      [...document.querySelectorAll('script:not([src])')].reduce(
        (a, s) => a + (s.textContent?.length ?? 0),
        0,
      ),
    );
    testInfo.annotations.push({
      type: 'perf',
      description: `${path}: LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(3)}, JS ${(jsBytes / 1024).toFixed(1)} KB transferred (+${(inline / 1024).toFixed(1)} KB inline, uncompressed)`,
    });
    await testInfo.attach('scripts', { body: scripts.join('\n'), contentType: 'text/plain' });
    expect(scripts.some((s) => /pdf/i.test(s))).toBe(false);
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThanOrEqual(2500);
    expect(cls).toBeLessThanOrEqual(0.1);
    expect(jsBytes).toBeLessThanOrEqual(35 * 1024);
  });
}

// WA-02: pages whose island fills in after load (the bank's list, Settings' storage block) don't shift
// the page: CLS ≤ 0.1 throttled on a phone, and at desktop size.
for (const path of ['/problems', '/settings']) {
  test(`no layout shift while ${path} fills in (WA-02)`, async ({ page, context }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[])
          if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    if (path === '/problems') await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
    else await expect(page.getByTestId('storage-status')).not.toHaveAttribute('aria-busy', 'true');
    await page.waitForTimeout(500);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    test
      .info()
      .annotations.push({ type: 'perf', description: `${path} CLS ${cls.toFixed(3)} (412 px, throttled)` });
    expect(cls).toBeLessThanOrEqual(0.1);
  });

  test(`no layout shift while ${path} fills in at 1366 × 768 (WA-02)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[])
          if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    if (path === '/problems') await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
    await page.waitForTimeout(500);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    await ctx.close();
    expect(cls, `${path} CLS at 1366`).toBeLessThanOrEqual(0.1);
  });
}
