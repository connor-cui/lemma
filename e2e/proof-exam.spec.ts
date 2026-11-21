// M2 proof exams (docs/m2/CONTRACTS.md "Proof exams") on the synthetic imo-1999z fixture: Day 1 / Day 2
// (3 + 3) with a 4.5 h timer per day, the split screen with self-assessment chips in the list instead of
// answers, persistence across reload, and the summary with "Solution on AoPS ↗".
import { expect, test } from './fixtures';

test('proof exam: two days, self-assessment from both places, reload, summary', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/exams/imo/1999z');
  const start = page.getByRole('button', { name: 'Start Day 1' });
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByTestId('split-exam')).toBeVisible();
  await expect(page.getByTestId('timer')).toHaveText(/^4:(30|29):\d\d$/);
  const list = page.getByTestId('answer-list');
  await expect(list.locator('.rail-row')).toHaveCount(3);
  await expect(page.getByTestId('q-title')).toHaveText(/Problem 1/);

  // Marked in the question view: the list's chips follow.
  const q = page.getByTestId('split-question');
  await q.getByRole('radio', { name: 'Solved' }).check();
  await expect(page.getByTestId('rail-row-1').getByRole('radio', { name: 'Solved' })).toBeChecked();
  // ← → move between the day's problems.
  await page.getByTestId('q-title').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('q-title')).toHaveText(/Problem 2/);
  // Marked in the list.
  await page.getByTestId('rail-row-3').getByRole('radio', { name: 'Idea' }).check();
  await page.getByRole('button', { name: 'Go to problem 3' }).click();
  await expect(q.getByRole('radio', { name: 'Idea' })).toBeChecked();
  await expect(page.getByTestId('answered-count')).toHaveText('2/3 marked');

  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByTestId('split-exam')).toBeVisible();
  await expect(page.getByTestId('rail-row-1').getByRole('radio', { name: 'Solved' })).toBeChecked();
  await expect(page.getByTestId('q-title')).toHaveText(/Problem 3/);

  await page.getByTestId('end-day').click();
  await page.getByTestId('confirm-end').click();
  await page.getByRole('button', { name: 'Start Day 2' }).click();
  await expect(page.getByTestId('q-title')).toHaveText(/Problem 4/);
  await expect(list.locator('.rail-row')).toHaveCount(3);
  await expect(page.getByTestId('rail-row-4')).toBeVisible();
  await page.getByTestId('rail-row-6').getByRole('radio', { name: 'Written' }).check();
  await page.getByTestId('end-day').click();
  await page.getByTestId('confirm-end').click();

  const summary = page.getByTestId('proof-summary');
  await expect(summary).toBeVisible();
  await expect(page.getByTestId('summary-row-1')).toContainText('Solved');
  await expect(page.getByTestId('summary-row-3')).toContainText('Idea');
  await expect(page.getByTestId('summary-row-6')).toContainText('Written up');
  await expect(page.getByTestId('summary-row-2')).toContainText('Not tried');
  const link = page
    .getByTestId('summary-row-1')
    .getByRole('link', { name: /Solution (on AoPS|at the source)/ });
  await expect(link).toHaveAttribute('href', /^https?:\/\/.+Problem_\d+$/);
  await expect(link).toHaveAttribute('target', '_blank');

  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByTestId('proof-summary')).toBeVisible();

  // The problem page reads the same self-assessment.
  await page.goto('/p/imo-1999z-1');
  await expect(page.getByTestId('self-assess')).toHaveAttribute('data-value', 'solved');
  await expect(page.getByRole('button', { name: 'Submit' })).toHaveCount(0);
});

test("proof exam on a phone: the bottom bar moves between the day's problems", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/exams/imo/1999z');
  await page.getByRole('button', { name: 'Start Day 1' }).click();
  await expect(page.getByTestId('answer-list')).toBeHidden();
  const bar = page.getByTestId('split-bar');
  await expect(bar).toBeVisible();
  await expect(page.getByTestId('split-chip')).toHaveText('P1 · 1 of 3');
  await expect(bar.getByRole('button', { name: /Next/ })).toBeEnabled();
  await bar.getByRole('button', { name: /Next/ }).click();
  await expect(page.getByTestId('split-chip')).toHaveText('P2 · 2 of 3');
  await page.getByTestId('split-question').getByRole('radio', { name: 'Idea' }).check();
  await expect(page.getByTestId('answered-count')).toHaveText('1/3 marked');
});
