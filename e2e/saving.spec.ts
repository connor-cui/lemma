// Functional QA fixes (docs/reviews/ux/technical.md):
// - TEC-01: an exam started offline (service worker active) is saved and survives a reload.
// - TEC-02: an old tab after a deploy (the storage chunk 404s) says "Not saved yet", keeps the answers
//   in the tab, and saves the graded sheet after a reload.
// - TEC-04: /problems works offline once the service worker has installed.
// - TEC-03: two tabs on one exam lose no rows, and a second graded sheet is kept beside the first.
// - TEC-05: Cancel on "Show answer without trying" returns focus to the trigger.
// - TEC-06: a 4-digit integer answer is refused before grading (no try used).
// - TEC-07: with storage blocked, the exam page doesn't promise saving and the transfer code says why.
import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const EXAM = '/exams/amc10/2023a';

async function answer(page: Page, n: number, letter: string) {
  await page
    .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
    .getByRole('radio', { name: letter, exact: true })
    .check();
}

/** IndexedDB contents the tests check, read in the page. */
function idb(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ draftRows: number; settings: string[] }>((resolve) => {
        const req = indexedDB.open('trainer');
        req.onupgradeneeded = () => req.transaction?.abort();
        req.onerror = () => resolve({ draftRows: -1, settings: [] });
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['drafts', 'settings'], 'readonly');
          const d = tx.objectStore('drafts').get('amc10-2023a');
          const s = tx.objectStore('settings').getAllKeys();
          tx.oncomplete = () => {
            const rows = (d.result?.rows ?? []) as { response: string | null }[];
            resolve({
              draftRows: d.result ? rows.filter((r) => r.response !== null).length : -1,
              settings: (s.result as string[]).filter((k) => k.startsWith('sheet:')).sort(),
            });
            db.close();
          };
        };
      }),
  );
}

async function swReady(page: Page) {
  await page.goto('/');
  await expect
    .poll(() =>
      page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? null),
    )
    .toBe('activated');
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  // Install precached every client chunk, the lazy ones included (TEC-01).
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const out: string[] = [];
        for (const n of await caches.keys())
          for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname);
        return out.filter((p) => p.startsWith('/_astro/') && p.endsWith('.js')).length;
      }),
    )
    .toBeGreaterThan(5);
}

test.describe('with the service worker (TEC-01, TEC-04)', () => {
  test.use({ serviceWorkers: 'allow' });

  test('an exam started offline is saved and resumes after a reload', async ({ page, context }) => {
    await swReady(page);
    await page.goto(EXAM);
    await expect(page.getByRole('button', { name: 'Fill in untimed' })).toBeEnabled();
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    await answer(page, 1, 'A');
    await answer(page, 2, 'B');
    await answer(page, 3, 'C');
    await expect(page.getByTestId('answered-count')).toContainText('3/25');
    await expect.poll(async () => (await idb(page)).draftRows).toBe(3);
    await expect(page.getByTestId('save-notice')).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('answered-count')).toContainText('3/25');
    await context.setOffline(false);
  });

  test('/problems works offline after install', async ({ page, context }) => {
    await swReady(page);
    await context.setOffline(true);
    await page.goto('/problems');
    await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems?$/);
    await expect(page.getByTestId('problem-rows').locator('li').first()).toBeVisible();
    await context.setOffline(false);
  });
});

test('an old tab after a deploy says "Not saved yet" and keeps the graded sheet across a reload (TEC-02)', async ({
  page,
  context,
}) => {
  // What an old tab sees once a deploy removed its release's chunks: the storage chunk 404s.
  await context.route(/\/_astro\/local\.[^/]*\.js$/, (r) => r.fulfill({ status: 404, body: 'gone' }));
  await page.goto(EXAM);
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(page, 1, 'A');
  await answer(page, 2, 'B');
  const notice = page.getByTestId('save-notice');
  await expect(notice).toBeVisible();
  // Online, so the text names the cause it knows (the saving code didn't load), not "offline" (TA-07).
  await expect(notice).toHaveAttribute('data-problem', 'load');
  await expect(notice).toContainText('Not saved yet');
  await expect(notice).toContainText('reload the page');
  await page.getByRole('button', { name: 'Submit sheet' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  const score = await page.getByTestId('score').textContent();
  await expect(notice).toBeVisible();
  // The new release is live; the student reloads, and the waiting writes are made on the new page.
  await context.unroute(/\/_astro\/local\.[^/]*\.js$/);
  await page.reload();
  await expect(page.getByTestId('score')).toHaveText(score ?? '');
  await expect.poll(async () => (await idb(page)).settings).toEqual(['sheet:amc10-2023a']);
  await expect(page.getByTestId('save-notice')).toHaveCount(0);
});

test.describe('two tabs on one exam (TEC-03)', () => {
  async function open(context: BrowserContext) {
    const p = await context.newPage();
    await p.goto(EXAM);
    return p;
  }

  test('no row is lost and a second graded sheet is kept beside the first', async ({ page, context }) => {
    await page.goto(EXAM);
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    for (const n of [1, 2, 3, 4, 5]) await answer(page, n, 'A');
    await expect.poll(async () => (await idb(page)).draftRows).toBe(5);

    const b = await open(context);
    await expect(b.getByTestId('answered-count')).toContainText('5/25');
    for (const n of [6, 7, 8, 9, 10]) await answer(b, n, 'B');
    await expect.poll(async () => (await idb(b)).draftRows).toBe(10);

    // Tab A picks up B's rows, and its next answer doesn't drop them.
    await expect(page.getByTestId('answered-count')).toContainText('10/25');
    await answer(page, 11, 'C');
    await expect.poll(async () => (await idb(page)).draftRows).toBe(11);
    const c = await open(context);
    await expect(c.getByTestId('answered-count')).toContainText('11/25');
    await c.close();

    // A grades first; B is told, and its own submit is kept as a separate copy.
    await page.getByRole('button', { name: 'Submit sheet' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
    await expect(page.getByTestId('score')).toBeVisible();
    await expect(b.getByTestId('other-tab')).toContainText('graded in another tab');
    await b.getByRole('button', { name: 'Submit sheet' }).first().click();
    await b.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
    await expect(b.getByTestId('other-tab')).toContainText('separate copy');
    await expect.poll(async () => (await idb(page)).settings).toHaveLength(2);
    const keys = (await idb(page)).settings;
    expect(keys[0]).toBe('sheet:amc10-2023a');
    expect(keys[1]).toMatch(/^sheet:amc10-2023a:\d+$/);
  });
});

test('Cancel on "Show answer without trying" returns focus to it (TEC-05)', async ({ page }) => {
  await page.goto('/p/o-0004');
  const trigger = page.getByRole('button', { name: 'Show answer without trying' });
  await trigger.click();
  await page
    .getByRole('group', { name: 'Confirm showing the answer' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  await expect(trigger).toBeFocused();
  // By keyboard too.
  await trigger.press('Enter');
  await expect(page.getByRole('button', { name: 'Show the answer' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
});

test('a 4-digit integer answer is refused before grading, and no try is used (TEC-06)', async ({ page }) => {
  await page.goto('/p/o-0002');
  const grades: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/grade')) grades.push(r.url());
  });
  const field = page.getByLabel('A whole number from 0 to 999');
  await field.fill('1000');
  await expect(field).toHaveValue('1000');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a whole number from 0 to 999.');
  await expect(field).toBeFocused();
  expect(grades).toEqual([]);
  await expect(page.getByTestId('result')).toHaveText('');
});

test.describe('storage blocked (TEC-07)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
  });

  test('the exam page does not promise saving; a practice answer says it is not saved', async ({ page }) => {
    await page.goto(EXAM);
    await expect(page.getByTestId('save-promise')).toContainText("isn't letting the site store data");
    await expect(page.getByTestId('save-promise')).not.toContainText('save on this device');
    await page.goto('/p/o-0001');
    await page.getByRole('radio', { name: /^\(A\)/ }).check();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByTestId('result')).not.toHaveText('');
    await expect(page.getByTestId('save-notice')).toHaveAttribute('data-problem', 'blocked');
  });

  test('Make a transfer code says storage is blocked, not that a code is damaged', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Make a transfer code' }).click();
    await expect(
      page.getByTestId('move-progress').getByText("This browser isn't letting the site store data"),
    ).toBeVisible();
    await expect(page.getByText('This could not be read')).toHaveCount(0);
  });
});
