// UX review round B (docs/reviews/ux/round-B-*.md), Chromium (several need CDP):
// - TB-01: a submit in a tab whose run was restarted elsewhere deletes only its own run; the aside copy
//   exists when the notice says so.
// - TB-02: out of space at submit: the draft stays, and after closing the tab the work comes back.
// - TB-04: a reload during the first, slow load of the saving code keeps the answers.
// - TB-05: Undo after Clear never overwrites rows another tab wrote since.
// - TB-06: "Clear site data" with the tab open: the next writes reopen the database and save.
// - TB-08: a run kept aside is listed on the start screen and can be continued.
// - VB-06: /p/o-0001 doesn't shift while fonts load (360 px, throttled).
// - VB-07: o-0003's wide equation scrolls in its own labelled region at 360 px.
// - WB-01: focused controls in the filter sheet are never under its sticky foot.
import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const EXAM = '/exams/amc10/2023a';

async function answer(page: Page, n: number, letter: string) {
  await page
    .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
    .getByRole('radio', { name: letter, exact: true })
    .check();
}

async function submitSheet(page: Page) {
  await page.getByRole('button', { name: 'Submit sheet' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  await expect(page.getByTestId('score')).toBeVisible();
}

function dump(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ drafts: Record<string, (string | null)[]>; runs: string[]; sheets: string[] }>(
        (resolve) => {
          const req = indexedDB.open('trainer');
          req.onupgradeneeded = () => req.transaction?.abort();
          req.onerror = () => resolve({ drafts: {}, runs: [], sheets: [] });
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(['drafts', 'settings'], 'readonly');
            const d = tx.objectStore('drafts').getAll();
            const s = tx.objectStore('settings').getAll();
            tx.oncomplete = () => {
              const drafts: Record<string, (string | null)[]> = {};
              for (const r of d.result as { draft_id: string; rows: { response: string | null }[] }[])
                drafts[r.draft_id] = r.rows.map((x) => x.response);
              const keys = (s.result as { key: string; value: unknown }[]).filter((r) => r.value !== null);
              db.close();
              resolve({
                drafts,
                runs: keys.filter((r) => r.key.startsWith('run:')).map((r) => r.key),
                sheets: keys.filter((r) => r.key.startsWith('sheet:')).map((r) => r.key),
              });
            };
          };
        },
      ),
  );
}

async function open(context: BrowserContext, path = EXAM) {
  const p = await context.newPage();
  await p.goto(path);
  return p;
}

test('TB-01: a submit in the restarted-elsewhere tab deletes only its own run', async ({ page, context }) => {
  const a = page;
  await a.goto(EXAM);
  await a.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2, 3, 4]) await answer(a, n, 'A');
  await expect.poll(async () => (await dump(a)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(4);
  const b = await open(context);
  await b.locator('.overflow > summary').click();
  await b.getByRole('button', { name: 'Clear the sheet…' }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
  await b.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [10, 11, 12]) await answer(b, n, 'C');
  await expect(a.getByTestId('other-tab')).toContainText('separate copy');
  // The notice appears only once the copy exists (TB-01b).
  expect((await dump(a)).runs).toHaveLength(1);
  await b.close();
  await submitSheet(a);
  await expect.poll(async () => (await dump(a)).sheets.length).toBe(1);
  const s = await dump(a);
  // B's newer run is still there; A's run is still kept aside.
  expect(s.drafts['amc10-2023a']?.filter(Boolean)).toEqual(['C', 'C', 'C']);
  expect(s.runs).toHaveLength(1);
});

test('TB-02: out of space at submit keeps the draft, and a closed tab gets its work back', async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto(EXAM);
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2, 3]) await answer(page, n, 'B');
  await expect.poll(async () => (await dump(page)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(3);
  const cdp = await context.newCDPSession(page);
  const origin = new URL(baseURL ?? 'http://127.0.0.1:4410').origin;
  const { usage } = await cdp.send('Storage.getUsageAndQuota', { origin });
  await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: Math.max(1, Math.floor(usage)) });
  await submitSheet(page);
  const notice = page.getByTestId('save-notice');
  const quota = await notice.getAttribute('data-problem', { timeout: 8000 }).catch(() => null);
  test.skip(quota !== 'quota', `this Chromium build stored the sheet within the quota (${quota})`);
  await expect(notice).toContainText("they’re still here");
  // The draft was not deleted with the failed sheet (one unit, one transaction).
  expect((await dump(page)).drafts['amc10-2023a']?.filter(Boolean)).toHaveLength(3);
  await cdp.send('Storage.overrideQuotaForOrigin', { origin });
  await page.close();
  const again = await open(context);
  await expect(again.getByTestId('score')).toBeVisible();
});

test('TB-04: a reload during the first, slow load of the saving code keeps the answers', async ({
  page,
  context,
}) => {
  await context.route(/\/_astro\/local\.[^/]*\.js$/, async (r) => {
    await new Promise((res) => setTimeout(res, 2000));
    await r.continue();
  });
  await page.goto(EXAM);
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(page, 1, 'A');
  await answer(page, 2, 'B');
  await page.waitForTimeout(300);
  await page.reload();
  await context.unroute(/\/_astro\/local\.[^/]*\.js$/);
  await expect(page.getByTestId('answered-count')).toContainText('2/25');
});

test('TB-05: Undo after Clear keeps rows another tab wrote since', async ({ page, context }) => {
  const a = page;
  await a.goto(EXAM);
  await a.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2, 3]) await answer(a, n, 'A');
  await expect.poll(async () => (await dump(a)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(3);
  const b = await open(context);
  await expect(b.getByTestId('answered-count')).toContainText('3/25');
  await b.locator('.overflow > summary').click();
  await b.getByRole('button', { name: 'Clear the sheet…' }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
  await answer(a, 1, 'C');
  await answer(a, 4, 'E');
  await expect.poll(async () => (await dump(a)).drafts['amc10-2023a']?.[3]).toBe('E');
  await b.getByRole('button', { name: 'Undo' }).click();
  await expect
    .poll(async () => (await dump(a)).drafts['amc10-2023a']?.slice(0, 4))
    .toEqual(['C', 'A', 'A', 'E']);
  await expect(b.getByTestId('answered-count')).toContainText('4/25');
});

test('TB-06: after "Clear site data" with the tab open, the next writes reopen and save', async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto(EXAM);
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(page, 1, 'A');
  await expect.poll(async () => (await dump(page)).drafts['amc10-2023a']?.[0]).toBe('A');
  const cdp = await context.newCDPSession(page);
  const origin = new URL(baseURL ?? 'http://127.0.0.1:4410').origin;
  await cdp.send('Storage.clearDataForOrigin', { origin, storageTypes: 'indexeddb' });
  await answer(page, 2, 'B');
  await answer(page, 3, 'C');
  await expect
    .poll(async () => (await dump(page)).drafts['amc10-2023a']?.slice(0, 3), { timeout: 15_000 })
    .toEqual(['A', 'B', 'C']);
  await expect(page.getByTestId('save-notice')).toHaveCount(0);
});

test('TB-08: a run kept aside is listed on the start screen and can be continued', async ({
  page,
  context,
}) => {
  const a = page;
  await a.goto(EXAM);
  await a.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2]) await answer(a, n, 'A');
  await expect.poll(async () => (await dump(a)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(2);
  const b = await open(context);
  await b.locator('.overflow > summary').click();
  await b.getByRole('button', { name: 'Clear the sheet…' }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
  await b.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(b, 9, 'D');
  await expect(a.getByTestId('other-tab')).toContainText('separate copy');
  await submitSheet(b);
  await a.close();
  await b.reload();
  await b.getByRole('button', { name: 'Take this exam again' }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
  const runs = b.getByTestId('other-runs');
  await expect(runs).toContainText('2 answers');
  await runs.getByRole('button', { name: 'Continue this run' }).click();
  await expect(b.getByTestId('answered-count')).toContainText('2/25');
});

test('VB-06: /p/o-0001 does not shift while its fonts load (360 px, throttled)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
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
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/p/o-0001', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  await ctx.close();
  test.info().annotations.push({ type: 'perf', description: `/p/o-0001 CLS ${cls.toFixed(3)} at 360` });
  expect(cls).toBeLessThanOrEqual(0.1);
});

test('VB-07: the wide equation in o-0003 scrolls in its own labelled region at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/p/o-0003');
  const region = page.locator('.statement .math-display').first();
  await expect(region).toHaveAttribute('role', 'group');
  await expect(region).toHaveAttribute('tabindex', '0');
  expect(await region.getAttribute('aria-label')).toMatch(/scrolls sideways/);
  const m = await region.evaluate((e) => {
    const before = { sw: e.scrollWidth, cw: e.clientWidth, ox: getComputedStyle(e).overflowX };
    e.scrollLeft = e.scrollWidth;
    return { ...before, end: e.scrollLeft + e.clientWidth };
  });
  expect(m.ox).toBe('auto');
  expect(m.sw).toBeGreaterThan(m.cw);
  // The whole equation can be reached, and the page itself doesn't scroll sideways.
  expect(m.end).toBeGreaterThanOrEqual(m.sw - 1);
  const { sw, cw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  expect(sw).toBeLessThanOrEqual(cw);
});

test('WB-01: focused controls in the filter sheet are never under its sticky foot', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/problems');
  await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
  await page.getByRole('button', { name: /^Filters/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await expect(sheet).toBeVisible();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const bad = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el?.closest('.facet-rail')) return null;
      if (el.closest('.facet-sheet-foot, .facet-sheet-head')) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0) return null;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const label = el.closest('label');
      if (hit && (el.contains(hit) || hit === el || (label?.contains(hit) ?? false))) return null;
      return `${el.outerHTML.slice(0, 60)} covered by ${hit?.className ?? 'nothing'}`;
    });
    expect(bad, `tab stop ${i}`).toBeNull();
  }
});
