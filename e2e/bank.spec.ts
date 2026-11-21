// AT-M1-11: /problems?c=aime&n=1-5 shows the fixture's count; facet changes update the URL and the
// count without a reload; Back restores the previous state.
import { expect, test } from './fixtures';

test('bank facets live in the URL, update without reload, and Back restores them', async ({ page }) => {
  // The M1 exams only (y=2000-): M2 adds the synthetic 1999 Tier C fixtures.
  await page.goto('/problems?c=aime&y=2000-&n=1-5');
  const count = page.getByTestId('result-count');
  // The fixture has one AIME exam (2024 AIME I), so #1–5 is five problems.
  await expect(count).toHaveText('5 problems');
  await expect(page.getByTestId('problem-rows').locator('li')).toHaveCount(5);
  await expect(page.getByRole('checkbox', { name: /^AIME/ })).toBeChecked();
  await expect(page.locator('#f-n-lo')).toHaveValue('1');
  await expect(page.locator('#f-n-hi')).toHaveValue('5');

  // A marker on window survives only if there is no reload.
  await page.evaluate(() => {
    (window as unknown as { __noReload: boolean }).__noReload = true;
  });
  await page.getByRole('checkbox', { name: /^AMC 10/ }).check();
  await expect(page).toHaveURL(/\/problems\?c=aime,amc10&y=2000-&n=1-5$/);
  await expect(count).toHaveText('10 problems');
  await page.locator('#f-n-hi').fill('3');
  await page.locator('#f-n-hi').press('Enter');
  await expect(page).toHaveURL(/n=1-3/);
  await expect(count).toHaveText('6 problems');
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/problems\?c=aime,amc10&y=2000-&n=1-5$/);
  await expect(count).toHaveText('10 problems');
  await expect(page.locator('#f-n-hi')).toHaveValue('5');
  await page.goBack();
  await expect(page).toHaveURL(/\/problems\?c=aime&y=2000-&n=1-5$/);
  await expect(count).toHaveText('5 problems');
  await expect(page.getByRole('checkbox', { name: /^AMC 10/ })).not.toBeChecked();
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
});

test('zero results suggest the filter whose removal recovers the most', async ({ page }) => {
  await page.goto('/problems?c=aime&y=2000-&d=9-10');
  await expect(page.getByTestId('result-count')).toHaveText('0 problems');
  const fix = page.getByTestId('zero-results').getByRole('button');
  await expect(fix).toContainText('Remove Difficulty');
  await fix.click();
  await expect(page.getByTestId('result-count')).toHaveText('15 problems');
});

test('a Tier B row opens its exam page at the problem; a Tier O row opens /p', async ({ page }) => {
  await page.goto('/problems?c=aime&n=3');
  await page.getByTestId('problem-rows').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/exams\/aime\/2024i#p3$/);
  await page.goto('/problems?c=orig');
  await page.getByTestId('problem-rows').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/p\/o-0001$/);
});
