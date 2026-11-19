// UX review round A (docs/reviews/ux/round-A-*.md), Chromium:
// - TA-01: *Take this exam again* in the tab whose sheet became the copy never deletes the other sheet.
// - TA-02: a restarted run in another tab is never overwritten; the older run is kept aside, and the
//   notice is true for the tab that shows it.
// - TA-03: a write that can never succeed is set aside; later writes still save; the notice isn't
//   "offline".
// - TA-06: an AIME sheet row refuses "1000" and "-7" with a message instead of cutting them.
// - TEC-13: a stale tab can't turn a resolved practice card back.
// - WA-01: in forced colours the chosen answer and the current page are visible.
// - WA-03: the curve table scrolls inside its own region at 320 px.
import type { BrowserContext, Page } from '@playwright/test';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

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

/** Store contents the tests check, read in the page. */
function dump(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ sheets: Record<string, number | null>; drafts: Record<string, (string | null)[]> }>(
        (resolve) => {
          const req = indexedDB.open('trainer');
          req.onupgradeneeded = () => req.transaction?.abort();
          req.onerror = () => resolve({ sheets: {}, drafts: {} });
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(['drafts', 'settings'], 'readonly');
            const d = tx.objectStore('drafts').getAll();
            const s = tx.objectStore('settings').getAll();
            tx.oncomplete = () => {
              const sheets: Record<string, number | null> = {};
              const drafts: Record<string, (string | null)[]> = {};
              for (const r of s.result as {
                key: string;
                value: { score?: number; rows?: { response: string | null }[] } | null;
              }[]) {
                if (r.key.startsWith('sheet:')) sheets[r.key] = r.value?.score ?? null;
                // Runs kept aside live in settings as run:<exam>:<started_at> (TB-08).
                if (r.key.startsWith('run:') && r.value?.rows)
                  drafts[r.key] = r.value.rows.map((x) => x.response);
              }
              for (const r of d.result as { draft_id: string; rows: { response: string | null }[] }[])
                drafts[r.draft_id] = r.rows.map((x) => x.response);
              db.close();
              resolve({ sheets, drafts });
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

test('TA-01: Take this exam again in the copy tab keeps both graded sheets', async ({ page, context }) => {
  const b = page;
  await b.goto(EXAM);
  await b.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2, 3, 4, 5]) await answer(b, n, 'A');
  await expect.poll(async () => (await dump(b)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(5);
  const a = await open(context);
  await expect(a.getByTestId('answered-count')).toContainText('5/25');
  await answer(a, 6, 'B');
  await submitSheet(b);
  await submitSheet(a);
  await expect(a.getByTestId('other-tab')).toContainText('separate copy');
  await expect.poll(async () => Object.keys((await dump(a)).sheets).length).toBe(2);
  // In A (the copy): Take this exam again → Start over.
  await a.getByRole('button', { name: 'Take this exam again' }).click();
  await a.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
  await expect(a.getByRole('button', { name: 'Fill in untimed' })).toBeVisible();
  await expect
    .poll(async () => Object.values((await dump(a)).sheets).filter((v) => v !== null).length)
    .toBe(2);
  const { sheets } = await dump(a);
  expect(sheets['sheet:amc10-2023a']).toBeNull();
  expect(Object.keys(sheets).filter((k) => /^sheet:amc10-2023a:\d+$/.test(k))).toHaveLength(2);
});

test('TA-02: a restart in another tab is kept; the older run goes aside, and each notice is true', async ({
  page,
  context,
}) => {
  const a = page;
  await a.goto(EXAM);
  await a.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [1, 2, 3, 4]) await answer(a, n, 'A');
  await expect.poll(async () => (await dump(a)).drafts['amc10-2023a']?.filter(Boolean).length).toBe(4);
  const b = await open(context);
  await expect(b.getByTestId('answered-count')).toContainText('4/25');
  await b.locator('.overflow > summary').click();
  await b.getByRole('button', { name: 'Clear the sheet…' }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
  await b.getByRole('button', { name: 'Fill in untimed' }).click();
  for (const n of [10, 11, 12]) await answer(b, n, 'C');
  // A learns that a newer run exists; it hasn't written anything over it.
  await expect(a.getByTestId('other-tab')).toContainText('restarted in another tab');
  await answer(a, 5, 'A');
  await expect
    .poll(async () => Object.keys((await dump(a)).drafts).length, { message: 'A run kept aside' })
    .toBe(2);
  const { drafts } = await dump(a);
  expect(drafts['amc10-2023a']?.filter(Boolean)).toEqual(['C', 'C', 'C']);
  const aside = Object.entries(drafts).find(([k]) => k !== 'amc10-2023a')?.[1] ?? [];
  expect(aside.filter(Boolean)).toEqual(['A', 'A', 'A', 'A', 'A']);
  // B was never told something false.
  await expect(b.getByTestId('other-tab')).toHaveCount(0);
  const c = await open(context);
  await expect(c.getByTestId('answered-count')).toContainText('3/25');
});

test('TA-03: a write that can never succeed is set aside; later answers still save', async ({ page }) => {
  // A stashed draft today's schema refuses (fractional active_ms, the TEC-01 failure), as a stash from
  // an older release could be. Seeded once, before the page's scripts run.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const bad = {
      op: 'draft',
      dirty: [1],
      draft: {
        draft_id: 'amc10-2023a',
        kind: 'exam',
        exam_id: 'amc10-2023a',
        started_at: 1,
        time_limit_s: null,
        active_ms: 1.5,
        rows: [{ n: 1, response: 'A', answered_at_ms: null }],
        updated_at: 2,
      },
    };
    sessionStorage.setItem('trainer:pending-writes', JSON.stringify([bad]));
  });
  await page.goto(EXAM);
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(page, 1, 'B');
  await answer(page, 2, 'C');
  await expect
    .poll(async () => (await dump(page)).drafts['amc10-2023a'])
    .toEqual(expect.arrayContaining(['B', 'C']));
  const notice = page.getByTestId('save-notice');
  await expect(notice).toHaveAttribute('data-problem', 'refused');
  await expect(notice).not.toContainText('offline');
  await page.reload();
  await expect(page.getByTestId('answered-count')).toContainText('2/25');
});

test('TA-06: an AIME sheet row refuses 1000 and -7 instead of cutting them', async ({ page }) => {
  await page.goto('/exams/aime/2024i');
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  const r1 = page.getByLabel('Problem 1', { exact: true });
  await r1.fill('1000');
  await expect(r1).toHaveValue('1000');
  await expect(page.getByTestId('row-error-1')).toHaveText('Enter a whole number from 0 to 999.');
  await expect(r1).toHaveAttribute('aria-invalid', 'true');
  const r2 = page.getByLabel('Problem 2', { exact: true });
  await r2.fill('-7');
  await expect(page.getByTestId('row-error-2')).toBeVisible();
  await expect(page.getByTestId('answered-count')).toContainText('0/15');
  await r1.fill('100');
  await expect(page.getByTestId('row-error-1')).toHaveCount(0);
  await expect(page.getByTestId('answered-count')).toContainText('1/15');
});

test('TEC-13: a stale tab cannot turn a resolved practice card back', async ({ page, context }) => {
  const { KEYS } = loadKeys();
  const right = KEYS['o-0001']?.answer ?? 'A';
  const a = page;
  await a.goto('/p/o-0001');
  const b = await open(context, '/p/o-0001');
  await expect(b.getByRole('button', { name: 'Submit', exact: true })).toBeEnabled();
  await a.bringToFront();
  await a.getByRole('radio', { name: new RegExp(`^\\(${right}\\)`) }).check();
  await a.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(a.getByTestId('result')).toHaveText(/Correct/);
  await expect(a.locator('form.answer-form')).toHaveAttribute('data-local', 'idle');
  // B was opened before A answered; it picks up A's card (message, focus or before grading).
  await b.bringToFront();
  await expect(b.getByTestId('result')).toHaveText(/Correct/);
  await a.reload();
  await expect(a.getByTestId('result')).toHaveText(/Correct/);
});

test('TEC-13: grading in a stale tab first re-reads the card', async ({ page }) => {
  const { KEYS } = loadKeys();
  const right = KEYS['o-0003']?.answer ?? 'A';
  // Create the database (any saved answer), then open the problem.
  await page.goto('/p/o-0004');
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.locator('form.answer-form')).toHaveAttribute('data-local', 'idle');
  await page.goto('/p/o-0003');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeEnabled();
  // Another tab resolves the card without telling this one (no message, no focus change).
  await page.evaluate(
    (ans) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('trainer');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('settings', 'readwrite');
          tx.objectStore('settings').put({
            key: 'card:o-0003',
            value: {
              v: 1,
              epoch: 0,
              card: {
                phase: 'resolved',
                graded: 1,
                resolvedBy: 'correct',
                answerVisible: true,
                solutionsVisible: true,
                techniqueHint: false,
                hintsUsed: 0,
              },
              answer: ans,
              response: ans,
              message: 'Correct.',
              hints: 0,
            },
            updated_at: Date.now(),
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
    right,
  );
  const grades: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/grade')) grades.push(r.url());
  });
  await page.getByRole('radio', { name: new RegExp(`^\\(${wrongLetter(right)}\\)`) }).check();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByTestId('result')).toHaveText(/Correct/);
  await expect(page.getByRole('alert')).toContainText('answered in another tab');
  expect(grades).toEqual([]);
  await page.reload();
  await expect(page.getByTestId('result')).toHaveText(/Correct/);
});

test.describe('forced colours (WA-01)', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
  });

  test('a chosen sheet bubble and a chosen choice look different from the others', async ({ page }) => {
    await page.goto(EXAM);
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    await answer(page, 1, 'B');
    const look = (sel: string) =>
      page.locator(sel).evaluate((e) => {
        const cs = getComputedStyle(e);
        return `${cs.backgroundColor}|${cs.color}|${cs.borderTopColor}`;
      });
    const row = '[data-n="1"] .tile';
    expect(await look(`${row}:has(input[value="B"]) > span`)).not.toBe(
      await look(`${row}:has(input[value="A"]) > span`),
    );
    await page.goto('/p/o-0001');
    await page.getByRole('radio').nth(1).check();
    const letter = (i: number) =>
      page
        .locator('.choices li')
        .nth(i)
        .locator('.choice-letter')
        .evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(await letter(1)).not.toBe(await letter(0));
  });

  test('the current page in the top bar is marked; the others are not', async ({ page }) => {
    await page.goto('/exams');
    const border = (name: string) =>
      page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name, exact: true })
        .evaluate((e) => getComputedStyle(e).borderBottomColor);
    expect(await border('Exams')).not.toBe(await border('Problems'));
    expect(await border('Problems')).toBe(await border('About'));
  });
});

test('WA-03: the curve table scrolls inside its own region at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // The landing page no longer carries the curve (round B, RB-BRAND-03): the two pages that do.
  for (const path of ['/about/difficulty', '/p/o-0001']) {
    await page.goto(path);
    await page.getByText('Curve as a table').first().click();
    const { sw, cw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    expect(sw, path).toBeLessThanOrEqual(cw);
    await expect(page.getByRole('region', { name: 'Curve as a table, scrollable' }).first()).toBeVisible();
  }
});

test('TA-09: after another tab grades, this tab rewrites its rows, so later answers are still saved', async ({
  page,
  context,
}) => {
  const a = page;
  await a.goto(EXAM);
  await a.getByRole('button', { name: 'Fill in untimed' }).click();
  await answer(a, 1, 'A');
  const b = await open(context);
  await expect(b.getByTestId('answered-count')).toContainText('1/25');
  await answer(b, 2, 'B');
  await expect(a.getByTestId('answered-count')).toContainText('2/25');
  await submitSheet(a);
  await expect(b.getByTestId('other-tab')).toContainText('submit to keep this sheet');
  await answer(b, 3, 'C');
  await expect
    .poll(async () => (await dump(b)).drafts['amc10-2023a']?.filter(Boolean))
    .toEqual(['A', 'B', 'C']);
});

for (const w of [320, 412]) {
  test(`WA-04: at ${w} px a bank row keeps the whole equivalent; topics take the cut`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto('/problems');
    await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
    const cut = await page
      .locator('.problem-row .pr-diff')
      .evaluateAll(
        (els) =>
          els.filter(
            (e) => e.scrollWidth > e.clientWidth + 0.5 || e.getBoundingClientRect().right > innerWidth,
          ).length,
      );
    expect(cut).toBe(0);
  });
}

test('VA-13: the tablet filter sheet leaves the ID and difficulty columns visible', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/problems');
  await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
  await page.getByRole('button', { name: /^Filters/ }).click();
  const sheet = await page.locator('.facet-rail.is-open').evaluate((e) => e.getBoundingClientRect().left);
  const diff = await page
    .locator('.problem-row .pr-diff')
    .first()
    .evaluate((e) => e.getBoundingClientRect());
  expect(diff.width).toBeGreaterThan(0);
  expect(diff.right).toBeLessThanOrEqual(sheet);
});

test('VA-14: graded at 1024 px, the pacing chart gets its full 343 px', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(EXAM);
  await page.getByRole('button', { name: /Start timed exam/ }).click();
  await answer(page, 1, 'A');
  await submitSheet(page);
  const w = await page.locator('.pacing svg').evaluate((e) => e.getBoundingClientRect().width);
  expect(w).toBeGreaterThanOrEqual(342);
});

test('WA-05: on a phone in landscape only the action bar stays sticky', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/p/o-0001');
  expect(await page.locator('.topbar').evaluate((e) => getComputedStyle(e).position)).toBe('static');
  expect(await page.locator('.answer-bar').evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
});

test('WA-09: the wordmark is a 44 px target on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const r = await page.locator('.wordmark').evaluate((e) => e.getBoundingClientRect());
  expect(r.height).toBeGreaterThanOrEqual(44);
  expect(r.width).toBeGreaterThanOrEqual(44);
});
