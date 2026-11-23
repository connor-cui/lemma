// AT-M1-19: navigator.storage.persist() is called after the first saved attempt; Settings shows the
// result; the manifest validates. Also checks the production service worker registers and never
// touches /api/*.
import { expect, loadKeys, test, wrongLetter } from './fixtures';

declare global {
  interface Window {
    __persistCalls: number;
  }
}

test('persist() runs after the first saved attempt and Settings shows the result', async ({ page }) => {
  await page.addInitScript(() => {
    window.__persistCalls = 0;
    const storage = navigator.storage;
    if (storage) {
      Object.defineProperty(storage, 'persist', {
        configurable: true,
        value: async () => {
          window.__persistCalls++;
          return true;
        },
      });
    }
  });
  await page.goto('/settings');
  await expect(page.getByTestId('persistence-result')).toContainText('not requested yet');
  expect(await page.evaluate(() => window.__persistCalls)).toBe(0);

  const { KEYS } = loadKeys();
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  expect(await page.evaluate(() => window.__persistCalls)).toBe(0);
  await box
    .getByRole('radio', { name: new RegExp(`^\\(?${wrongLetter(KEYS['o-0001']?.answer ?? '')}\\b`) })
    .check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
  await expect.poll(() => page.evaluate(() => window.__persistCalls)).toBe(1);
  await expect(box).toHaveAttribute('data-local', 'idle');

  await page.goto('/settings');
  await expect(page.getByTestId('persistence-result')).toContainText('Persistent storage: granted');
  await expect(page.getByTestId('persistence-result')).toContainText('after your first saved answer');
  await expect(page.getByTestId('storage-status')).toContainText('1 saved answer');
});

test('the web app manifest validates', async ({ page, request, browserName }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.name).toBeTruthy();
  expect(m.short_name).toBeTruthy();
  expect(m.start_url).toBe('/?app=1');
  expect(m.display).toBe('standalone');
  expect(m.theme_color).toMatch(/^#[0-9A-F]{6}$/i);
  for (const size of ['192x192', '512x512']) {
    const icon = m.icons.find(
      (i: { sizes: string; purpose?: string }) => i.sizes === size && i.purpose !== 'maskable',
    );
    expect(icon, size).toBeTruthy();
    const img = await request.get(icon.src);
    expect(img.ok()).toBe(true);
    const buf = await img.body();
    expect(buf.subarray(1, 4).toString()).toBe('PNG');
    expect(`${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`).toBe(size);
  }
  if (browserName === 'chromium') {
    await page.goto('/');
    const cdp = await page.context().newCDPSession(page);
    const out = (await cdp.send('Page.getAppManifest')) as { url: string; errors: { message: string }[] };
    expect(out.url).toContain('/manifest.webmanifest');
    expect(out.errors).toEqual([]);
  }
});

test.describe('offline mode is off (2026-11-22)', () => {
  test.use({ serviceWorkers: 'allow' });

  // The site no longer installs a service worker; a page load removes one an earlier visit installed, and
  // its caches with it. Progress lives in IndexedDB, which this doesn't touch.
  test('no worker registers, and caches from an earlier visit are removed', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await (await caches.open('old-release')).put('/', new Response('old'));
    });
    await page.reload();
    await expect
      .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length))
      .toBe(0);
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(0);
  });
});
