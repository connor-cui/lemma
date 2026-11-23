// Round-B fixes (docs/reviews/fixes-B-web.md), Chromium unless noted:
// - DIA-B-01: the long description is exposed in Chromium's real accessibility tree while the
//   <details> disclosure is closed (CDP Accessibility.getFullAXTree, not Playwright's JS computation).
// - DIA-B-05: figure names, the zoom image and choice images don't repeat the alt text.
// - GRD-B-04 / CONTRACTS round-B rule 3 / UI-B-08: the service worker drops a page the server now
//   answers 404 for, shows the offline page for uncached URLs, and keeps one cache named after the
//   release.
// - GRD-B-05: a hint survives a reload, and the next answer is logged with hints_used ≥ 1, not clean.
// - CONTRACTS round-B rule 4 (UI-B-02): technique tags appear only after resolution.
// - UI-B-01: the iOS install card and the storage notice promise only what exists, and a transfer code
//   made on one device brings progress into another.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, loadKeys, ROOT, test, WEB, wrongLetter } from './fixtures';

// The release the served build was made for, read from the built worker (the generated data can be
// rebuilt after the site build).
const SW_SOURCE = readFileSync(join(WEB, 'dist/client/sw.js'), 'utf8');
const CACHE = /const CACHE = "([^"]+)"/.exec(SW_SOURCE)?.[1] ?? 'missing';
const ALTS = (
  JSON.parse(readFileSync(join(WEB, 'src/data/generated/problems.json'), 'utf8')) as {
    slug: string;
    diagrams: { role: string; alt: string }[];
  }[]
).flatMap((p) => p.diagrams.filter((d) => d.role.startsWith('choice_')).map((d) => d.alt));

interface AXNode {
  role?: { value?: string };
  name?: { value?: string };
  description?: { value?: string };
  ignored?: boolean;
}

// Whitespace-free comparison: the list items' textContent has no spaces between them.
const norm = (s: string) => s.replace(/\s+/g, '');

async function axTree(page: Page): Promise<AXNode[]> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as { nodes: AXNode[] };
  await cdp.detach();
  return nodes;
}

test.describe('figures in the accessibility tree (DIA-B-01, DIA-B-05)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'CDP accessibility tree is Chromium only');

  for (const slug of ['o-0001', 'o-0004']) {
    test(`${slug}: the image's description is the long description while the disclosure is closed`, async ({
      page,
    }) => {
      await page.goto(`/p/${slug}`);
      const details = page.locator('details.plate-desc').first();
      await expect(details).toBeVisible();
      expect(await details.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
      const want = norm((await page.getByTestId('long-desc-source').first().textContent()) ?? '');
      expect(want.length).toBeGreaterThan(20);
      const alt = (await page.getByTestId('diagram-plate').first().locator('img').getAttribute('alt')) ?? '';
      const nodes = await axTree(page);
      const img = nodes.find((n) => n.role?.value === 'image' && n.name?.value === alt);
      expect(img, 'figure image in the AX tree').toBeDefined();
      expect(norm(img?.description?.value ?? '')).toBe(want);
      // DIA-B-05: the <figure> is named "Figure 1", not by its caption row.
      const figures = nodes.filter((n) => n.role?.value === 'figure');
      expect(figures.some((n) => n.name?.value === 'Figure 1')).toBe(true);
      expect(figures.some((n) => (n.name?.value ?? '').includes('Enlarge'))).toBe(false);
      // The zoom image has alt="" (the alt text is printed below it).
      await expect(page.locator('dialog img[data-zoom-img]').first()).toHaveAttribute('alt', '');
    });
  }

  test('o-0005: choice images have alt="" and the radio carries the figure', async ({ page }) => {
    await page.goto('/p/o-0005');
    const imgs = page.locator('label.choice [data-testid="diagram-plate"] img');
    await expect(imgs).toHaveCount(5);
    for (const alt of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('alt'))))
      expect(alt).toBe('');
    const nodes = await axTree(page);
    const radios = nodes.filter((n) => n.role?.value === 'radio');
    expect(radios).toHaveLength(5);
    for (const r of radios) expect(r.name?.value ?? '').toMatch(/Figure: /);
    // No image node repeats the alt text inside the labels.
    expect(
      nodes.filter((n) => n.role?.value === 'image' && !n.ignored && ALTS.includes(n.name?.value ?? '')),
    ).toHaveLength(0);
  });
});

test.describe('service worker and takedown (GRD-B-04, UI-B-08)', () => {
  test.use({ serviceWorkers: 'allow' });

  test('drops a page the server now 404s, shows the offline page for uncached URLs', async ({
    page,
    context,
    baseURL,
  }) => {
    const origin = baseURL ?? 'http://127.0.0.1:4321';
    await page.goto('/');
    await expect
      .poll(() =>
        page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? null),
      )
      .toBe('activated');
    await page.reload();
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    const cacheKeys = () =>
      page.evaluate(async () => {
        const out: Record<string, string[]> = {};
        for (const n of await caches.keys())
          out[n] = (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname);
        return out;
      });
    // One cache, named after the release; the offline page and the icon are precached.
    // One release cache, named after the release, plus the small meta cache that names it, so the next
    // release can keep it one more time (WA-08).
    await expect
      .poll(async () => Object.keys(await cacheKeys()).sort())
      .toEqual([CACHE, 'trainer-sw-meta'].sort());
    const shell = (await cacheKeys())[CACHE] ?? [];
    expect(shell).toContain('/offline');
    expect(shell).toContain('/icons/icon-192.png');

    // Visit a problem online: it is cached.
    await page.goto('/p/o-0002');
    await expect(page.locator('h1')).toHaveText('Original problem 2');
    await expect.poll(async () => (await cacheKeys())[CACHE]).toContain('/p/o-0002');

    // Takedown: the server answers 404 for that page (the route also covers the worker's fetches).
    await context.route(`${origin}/p/o-0002`, (r) =>
      r.fulfill({
        status: 404,
        contentType: 'text/html',
        body: '<!doctype html><title>Not found</title><h1>Gone</h1>',
      }),
    );
    const gone = await page.goto('/p/o-0002');
    expect(gone?.status()).toBe(404);
    await expect.poll(async () => (await cacheKeys())[CACHE]).not.toContain('/p/o-0002');
    await context.unroute(`${origin}/p/o-0002`);
    // The route fulfilled the 404 without touching Chromium's HTTP cache, which still holds the earlier
    // 200 (HTML is max-age=300). A real 404 from the server replaces that entry, so clear it here; this
    // test is about the service worker's own cache.
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.clearBrowserCache');
    await cdp.detach();

    // Offline: the withdrawn page is not served; an uncached page shows the offline page; a cached
    // page still opens.
    await context.setOffline(true);
    await page.goto('/p/o-0002');
    await expect(page.getByTestId('offline-page')).toBeVisible();
    await expect(page.locator('.statement')).toHaveCount(0);
    await page.goto('/about/sources');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're offline");
    await page.goto('/exams');
    await expect(page.getByTestId('offline-page')).toHaveCount(0);
    await context.setOffline(false);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.unregister());
  });
});

async function attempts(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ problem_id: string; hints_used: number; is_clean: unknown; outcome: string }[]>(
        (resolve) => {
          const req = indexedDB.open('trainer');
          req.onsuccess = () => {
            const all = req.result.transaction('attempts').objectStore('attempts').getAll();
            all.onsuccess = () => resolve(all.result);
          };
        },
      ),
  );
}

test('a hint survives a reload, and the next answer is logged with it, not clean (GRD-B-05)', async ({
  page,
}) => {
  const { KEYS } = loadKeys();
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await box.getByRole('button', { name: 'Hint' }).click();
  await expect(box.locator('.hints li')).toHaveCount(1);
  await expect(box).toHaveAttribute('data-local', 'idle');
  await page.reload();
  // The hint is back on screen, and the card still knows about it.
  await expect(box.locator('.hints li')).toHaveCount(1);
  await expect(box.getByRole('button', { name: 'Another hint' })).toBeVisible();
  const key = KEYS['o-0001']?.answer ?? '';
  await box.getByRole('radio', { name: new RegExp(`^\\(${key}\\)`) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Correct/);
  await expect(box).toHaveAttribute('data-local', 'idle');
  const rows = (await attempts(page)).filter((a) => a.problem_id === 'o-0001');
  expect(rows).toHaveLength(1);
  expect(rows[0]?.hints_used).toBeGreaterThanOrEqual(1);
  expect(Boolean(rows[0]?.is_clean)).toBe(false);
});

test('technique tags show only after the problem is resolved (CONTRACTS round-B rule 4)', async ({
  page,
}) => {
  const { KEYS } = loadKeys();
  await page.goto('/p/o-0002');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await expect(page.getByText("Simon's favourite factoring trick")).toHaveCount(0);
  await expect(page.getByTestId('techniques')).toHaveCount(0);
  const key = KEYS['o-0002']?.answer ?? '';
  const input = box.locator('fieldset.answer-inputs input');
  if ((await input.first().getAttribute('type')) === 'radio') {
    await box.getByRole('radio', { name: new RegExp(`^\\(${wrongLetter(key)}\\)`) }).check();
  } else {
    await input.first().fill(String((Number(key) + 1) % 1000));
  }
  await box.getByRole('button', { name: 'Submit' }).click();
  // One miss is not resolution: still hidden.
  await expect(page.getByTestId('result')).toHaveText(/Not \d+\./);
  await expect(page.getByTestId('techniques')).toHaveCount(0);
  // After a miss, Show answer goes through the confirm (VB-01).
  await box.getByRole('button', { name: 'Show answer', exact: true }).click();
  await box.getByRole('button', { name: 'Show the answer' }).click();
  await expect(page.getByTestId('techniques')).toContainText("Simon's favourite factoring trick");
});

test('one name per original problem (UI-B-09), and the rough detail fits originals (UI-B-04)', async ({
  page,
}) => {
  await page.goto('/p/o-0002');
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Original problem 2');
  await expect(page.getByRole('link', { name: 'Next: Original problem 3' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Previous: Original problem 1' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('o-0002');
  await expect(page.getByTestId('difficulty')).not.toContainText('where it sits in the exam');
  // UX round 2: the D number only, no "Rough guess" or estimate wording.
  await expect(page.locator('.problem-after')).not.toContainText(/Rough guess|estimate/i);
});

test.describe('iOS Safari install card (UI-B-01, UI-B-10)', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });

  test('the card says the Home Screen app starts empty and points to a transfer code that exists', async ({
    page,
    context,
  }) => {
    const { KEYS } = loadKeys();
    // One saved answer, so the landing storage notice applies.
    await page.goto('/p/o-0001');
    const box = page.locator('form.answer-form');
    await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
    await box
      .getByRole('radio', { name: new RegExp(`^\\(${wrongLetter(KEYS['o-0001']?.answer ?? '')}\\)`) })
      .check();
    await box.getByRole('button', { name: 'Submit' }).click();
    // Graded first, so the writes have started before "idle" is checked (they are queued, TEC-02).
    await expect(page.getByTestId('result')).not.toBeEmpty();
    await expect(box).toHaveAttribute('data-local', 'idle');
    await page.goto('/');
    // A second tab is a second session (§10.7 item 2: the card shows from the 2nd session).
    const second = await context.newPage();
    await second.goto('/');
    const card = second.getByTestId('install-prompt');
    await expect(card).toBeVisible();
    await expect(card).toContainText('The Home Screen app starts empty');
    await expect(card).toContainText('make a transfer code in Settings');
    await expect(card).not.toContainText('Use a transfer code to bring your progress over');
    // The storage notice doesn't repeat the Home Screen advice (UI-B-10).
    const notice = second.getByTestId('storage-notice');
    await expect(notice).toBeVisible();
    await expect(notice).not.toContainText('Home Screen');
    await expect(notice.getByRole('link')).toHaveText('Back up or move your answers in Settings');
    // The place the card points to really exists.
    await card.getByRole('link', { name: 'Settings' }).click();
    await expect(second.getByRole('button', { name: 'Make a transfer code' })).toBeVisible();
    await expect(second.getByLabel('Paste a transfer code')).toBeVisible();
    await expect(second.getByLabel('Or import a backup file')).toBeVisible();
    await second.close();
  });
});

test('a transfer code brings progress into another browser (UI-B-01)', async ({ page, browser, baseURL }) => {
  const { KEYS } = loadKeys();
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await box.getByRole('radio', { name: new RegExp(`^\\(${KEYS['o-0001']?.answer ?? ''}\\)`) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Correct/);
  await expect(box).toHaveAttribute('data-local', 'idle');
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Make a transfer code' }).click();
  const code = await page.getByTestId('transfer-code').inputValue();
  expect(code).toMatch(/^TRN\d+\./);

  // Another browser (a fresh context has its own storage), like the Home Screen app.
  const other = await browser.newContext({ baseURL });
  const p2 = await other.newPage();
  await p2.goto('/settings');
  await expect(p2.getByTestId('storage-status')).toContainText('0 saved answers');
  await p2.getByLabel('Paste a transfer code').fill(code);
  await p2.getByRole('button', { name: 'Check the code' }).click();
  await expect(p2.getByTestId('paste-plan')).toContainText('1 answer');
  await expect(p2.getByTestId('paste-plan')).toContainText('Nothing on this device is deleted');
  await p2.getByRole('button', { name: 'Bring it over', exact: true }).click();
  await expect(p2.getByTestId('move-status')).toContainText('brought over');
  await p2.reload();
  await expect(p2.getByTestId('storage-status')).toContainText('1 saved answer');
  // The card comes back resolved on the other device too.
  await p2.goto('/p/o-0001');
  await expect(p2.getByTestId('result')).toHaveText(/Correct/);
  // A damaged paste gets plain words, not an exception.
  await p2.goto('/settings');
  await p2.getByLabel('Paste a transfer code').fill('hello');
  await p2.getByRole('button', { name: 'Check the code' }).click();
  await expect(p2.getByTestId('paste-error')).toContainText('not a transfer code');
  await other.close();
});

test('Take as exam: answers changed after time is up are graded but not counted (GRD-B-07)', async ({
  page,
}) => {
  const { KEYS, EXAMS } = loadKeys();
  const ids = EXAMS['amc10-2023a']?.problem_ids ?? [];
  const key = (n: number) => KEYS[ids[n - 1] ?? '']?.answer ?? '';
  // A real clock (not paused) so the islands hydrate normally; fastForward jumps past the limit.
  await page.clock.install();
  await page.goto('/exams/amc10/2023a');
  await page.getByRole('button', { name: /Start timed exam/ }).click();
  const row = (n: number) => page.getByRole('radiogroup', { name: `Problem ${n}`, exact: true });
  await row(1)
    .getByRole('radio', { name: key(1), exact: true })
    .check();
  await page.clock.fastForward(76 * 60_000);
  await expect(page.getByTestId('timer')).toHaveText('0:00');
  await row(2)
    .getByRole('radio', { name: key(2), exact: true })
    .check();
  await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  // 1 correct in time + 24 blanks = 6 + 36; row 2 (correct, but late) counts as a blank.
  await expect(page.getByTestId('score')).toContainText('42');
  await expect(page.getByTestId('late-note')).toContainText(
    "1 answer came after time was up, so it doesn't count",
  );
  await expect(page.getByTestId('late-note')).toContainText("you'd have scored 46.5");
  await expect(page.getByTestId('late-2')).toContainText('after time');
  await expect(page.getByTestId('summary')).toBeVisible();
  // The exam is logged at most at its limit, and the late row as a timeout (never clean).
  const rows = await attempts(page);
  const late = rows.find((a) => a.problem_id === ids[1]);
  expect(late?.outcome).toBe('timeout');
  expect(Boolean(late?.is_clean)).toBe(false);
});
