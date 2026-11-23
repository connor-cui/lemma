// M2 shuffler (docs/m2/CONTRACTS.md "Shuffler at /shuffle") on the synthetic Tier C fixtures: filters
// in the URL, a seeded queue with no repeats until the pool is exhausted (30 draws on the 25-problem
// AMC 10 pool), retry before reveal, the streak, the source line and "Solution on AoPS ↗", keys, and
// persistence across reload.
import type { Page } from '@playwright/test';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

async function current(page: Page): Promise<string> {
  const p = page.getByTestId('shuffle-problem');
  await expect(p).toBeVisible();
  return (await p.getAttribute('data-id')) ?? '';
}

async function ready(page: Page) {
  await expect(page.getByTestId('shuffler')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
}

test('filters live in the URL and choose the pool', async ({ page }) => {
  await page.goto('/shuffle?c=amc10');
  await ready(page);
  await expect(page.getByTestId('pool-count')).toContainText('25 problems');
  await expect(page.getByTestId('source-line')).toHaveText(/AMC 10.* #\d+/);

  await page.goto('/shuffle?c=amc10&n=1-5');
  await ready(page);
  await expect(page.getByTestId('pool-count')).toContainText('5 problems');
  const n = Number((await current(page)).split('-').pop());
  expect(n).toBeLessThanOrEqual(5);

  // Changing a filter in the form rewrites the URL.
  await page.getByTestId('shuffle-filters').locator('summary').click();
  await page.getByTestId('n-to').fill('3');
  await page.getByTestId('n-to').blur();
  await expect(page).toHaveURL(/n=1-3/);
  await expect(page.getByTestId('pool-count')).toContainText('3 problems');
  // "Only problems with text" off adds the M1 exam (no text): its rows link out instead.
  await page.getByTestId('only-text').uncheck();
  await expect(page).toHaveURL(/text=0/);
  await expect(page.getByTestId('pool-count')).toContainText('6 problems');
  // Contest checkboxes.
  await page.goto('/shuffle?c=aime');
  await ready(page);
  await expect(page.getByTestId('pool-count')).toContainText('15 problems');
  await expect(page.getByTestId('source-line')).toHaveText(/AIME/);
});

test('no repeats across 30 draws on a 25-problem pool; the order survives a reload', async ({ page }) => {
  await page.goto('/shuffle?c=amc10');
  await ready(page);
  const seen: string[] = [await current(page)];
  for (let i = 1; i < 30; i++) {
    const before = seen[seen.length - 1];
    await page.getByTestId('shuffle-skip').click();
    await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', before ?? '');
    await ready(page);
    seen.push(await current(page));
    if (i === 12) {
      // Mid-round reload: the same problem, and the round goes on (no repeats after it).
      await page.waitForTimeout(300);
      await page.reload();
      await ready(page);
      expect(await current(page)).toBe(seen[seen.length - 1]);
    }
  }
  const first = seen.slice(0, 25);
  expect(new Set(first).size, first.join(' ')).toBe(25);
  for (const id of first) expect(id).toMatch(/^amc10-1999z-\d+$/);
  // Round two starts fresh, never with the problem just shown, and doesn't repeat within itself.
  const second = seen.slice(25);
  expect(second[0]).not.toBe(seen[24]);
  expect(new Set(second).size).toBe(second.length);
});

test('retry before reveal, the streak, the source line and the AoPS solution link', async ({ page }) => {
  const { KEYS } = loadKeys();
  await page.goto('/shuffle?c=amc10');
  await ready(page);
  await expect(page.getByTestId('streak')).toContainText('0');

  // Two correct answers in a row: streak 2 (keys: letter, then Enter, from the page).
  for (const k of [1, 2]) {
    const id = await current(page);
    const ans = KEYS[id]?.answer ?? 'A';
    await page.getByTestId('source-line').focus();
    await page.keyboard.press(ans);
    await page.getByTestId('shuffle-problem').getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByTestId('result')).toContainText('Correct');
    await expect(page.getByTestId('streak')).toContainText(String(k));
    const sol = page.getByRole('link', { name: /Solution (on AoPS|at the source)/ });
    await expect(sol).toHaveAttribute('href', /^https?:\/\/.+Problem_\d+$/);
    await expect(page.getByRole('button', { name: 'Hint' })).toHaveCount(0);
    await page.keyboard.press('n');
    await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', id);
    await ready(page);
  }

  // A miss offers one more try before the answer; the second miss shows it and ends the streak.
  const id = await current(page);
  const ans = KEYS[id]?.answer ?? 'A';
  const w1 = wrongLetter(ans);
  const w2 = wrongLetter(ans, [w1]);
  const box = page.getByTestId('shuffle-problem');
  await box.locator(`input[value="${w1}"]`).locator('xpath=ancestor::label').click();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toContainText('One try left');
  await expect(page.getByTestId('answer')).toHaveCount(0);
  await expect(page.getByTestId('streak')).toContainText('2');
  // Persistence: the retry state and the streak survive a reload.
  await page.waitForTimeout(300);
  await page.reload();
  await ready(page);
  expect(await current(page)).toBe(id);
  await expect(page.getByTestId('streak')).toContainText('2');
  // The retry is live at once (UX round 2): no Try again step.
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await expect(page.getByTestId('result')).toContainText('One try left');
  await page.waitForTimeout(500);
  await box.locator(`input[value="${w2}"]`).locator('xpath=ancestor::label').click();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('answer')).toHaveText(`(${ans})`);
  await expect(page.getByTestId('streak')).toContainText('0');
  await expect(page.getByTestId('shuffle-stats')).toContainText('Best 2');
  // Resolved: Next moves on; after a reload the resolved problem stays resolved.
  await page.waitForTimeout(300);
  await page.reload();
  await ready(page);
  await expect(page.getByTestId('shuffle-next')).toBeVisible();
  await page.getByTestId('shuffle-next').click();
  await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', id);
});

test('S skips; a proof problem gets self-assessment and Next', async ({ page }) => {
  await page.goto('/shuffle?c=imo');
  await ready(page);
  await expect(page.getByTestId('pool-count')).toContainText('6 problems');
  await expect(page.getByTestId('self-assess')).toBeVisible();
  await expect(page.getByTestId('shuffle-next')).toBeVisible();
  const id = await current(page);
  await page.getByTestId('shuffle-next').click();
  await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', id);
  await page.goto('/shuffle?c=aime');
  await ready(page);
  const a = await current(page);
  await page.getByTestId('source-line').focus();
  await page.keyboard.press('s');
  await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', a);
});

test('more of what I missed brings skipped problems back', async ({ page }) => {
  await page.goto('/shuffle?c=amc10&n=1-16&miss=1');
  await ready(page);
  const ids: string[] = [];
  for (let i = 0; i < 16; i++) {
    ids.push(await current(page));
    const before = ids[ids.length - 1] ?? '';
    await page.getByTestId('shuffle-skip').click();
    await expect(page.getByTestId('shuffle-problem')).not.toHaveAttribute('data-id', before);
    await ready(page);
  }
  // All from the pool; with misses weighted (35 % a draw once there are any), some come back before the
  // 16-problem round is over (no repeat in 15 weighted draws: 0.65^15 ≈ 0.2 %).
  for (const id of ids) expect(Number(id.split('-').pop())).toBeLessThanOrEqual(16);
  expect(new Set(ids).size).toBeLessThan(16);
});
