// AT-M1-07: axe-core finds 0 violations on every M1 template, light and dark (WCAG 2.2 AA rule set).
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function axe(page: Page, label: string) {
  // A dialog that just opened is still fading in; axe would measure its text mid-blend.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  const res = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(summary, `${label}`).toEqual([]);
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });

    for (const path of [
      '/',
      '/exams',
      '/about/difficulty',
      '/about/sources',
      '/settings',
      '/p/o-0001',
      '/p/o-0002',
      '/p/o-0003',
      '/p/o-0004',
      '/p/o-0005',
    ]) {
      test(`axe ${path}`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await axe(page, `${scheme} ${path}`);
      });
    }

    test('axe /problems (loaded, with filters)', async ({ page }) => {
      await page.goto('/problems?c=aime&y=2000-&n=1-5');
      await expect(page.getByTestId('result-count')).toHaveText('5 problems');
      await axe(page, `${scheme} /problems`);
    });

    test('axe /p after a miss (result panel)', async ({ page }) => {
      await page.goto('/p/o-0001');
      const box = page.locator('form.answer-form');
      await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
      await box.getByRole('radio').first().check();
      await box.getByRole('button', { name: 'Submit' }).click();
      await expect(page.getByTestId('result')).not.toBeEmpty();
      await axe(page, `${scheme} /p result`);
    });

    test('axe /exams/* sheet and results', async ({ page }) => {
      await page.goto('/exams/amc10/2023a');
      await axe(page, `${scheme} exam start`);
      await page.getByRole('button', { name: /Start timed exam/ }).click();
      await page
        .getByRole('radiogroup', { name: 'Problem 1', exact: true })
        .getByRole('radio', { name: 'B', exact: true })
        .check();
      await page
        .getByRole('radiogroup', { name: 'Problem 2', exact: true })
        .getByRole('radio', { name: 'C', exact: true })
        .check();
      await axe(page, `${scheme} exam sheet`);
      await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
      await axe(page, `${scheme} exam confirm`);
      await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
      await expect(page.getByTestId('score')).toBeVisible();
      await page.getByText('Pacing as a table').click();
      await axe(page, `${scheme} exam results`);
      await page.getByRole('button', { name: 'Reveal all answers' }).click();
      await page
        .getByRole('group', { name: 'Confirm revealing all answers' })
        .getByRole('button', { name: 'Reveal all answers' })
        .click();
      await expect(page.locator('[data-resolved="true"]')).toHaveCount(25);
      await axe(page, `${scheme} exam revealed`);
      await page.getByRole('button', { name: 'Take this exam again' }).click();
      await axe(page, `${scheme} take-again confirm`);
      await page.getByRole('dialog').getByRole('button', { name: 'Keep my results' }).click();
    });

    test('axe /exams/aime/2024i sheet', async ({ page }) => {
      await page.goto('/exams/aime/2024i');
      await page.getByRole('button', { name: 'Fill in untimed' }).click();
      await axe(page, `${scheme} aime sheet`);
      await page.getByTestId('sheet-header').locator('summary').click();
      await page.getByRole('button', { name: 'Clear the sheet…' }).click();
      await axe(page, `${scheme} clear confirm`);
      await page.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
      await expect(page.getByTestId('undo-clear')).toBeVisible();
      await axe(page, `${scheme} cleared with undo`);
    });

    // UI-A-16(e): states the first matrix missed.
    test('axe /p resolved, with a hint and the solution open', async ({ page }) => {
      await page.goto('/p/o-0001');
      const box = page.locator('form.answer-form');
      await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
      const hint = box.getByRole('button', { name: 'Hint' });
      if (await hint.isVisible()) {
        await hint.click();
        await expect(box.locator('.hints li')).toHaveCount(1);
      }
      await box.getByRole('button', { name: 'Show answer without trying' }).click();
      await box.getByRole('button', { name: 'Show the answer' }).click();
      await box.getByRole('button', { name: 'Show our solution' }).click();
      await expect(page.getByTestId('solution')).toBeVisible();
      await axe(page, `${scheme} /p resolved`);
    });

    test('axe /exams rework mode', async ({ page }) => {
      await page.goto('/exams/amc10/2023a');
      await page.getByRole('button', { name: 'Fill in untimed' }).click();
      const { KEYS, EXAMS } = loadKeys();
      const key = KEYS[EXAMS['amc10-2023a']?.problem_ids[0] ?? '']?.answer ?? '';
      await page
        .getByRole('radiogroup', { name: 'Problem 1', exact: true })
        .getByRole('radio', { name: wrongLetter(key), exact: true })
        .check();
      await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
      await expect(page.getByTestId('score')).toBeVisible();
      await page.getByRole('button', { name: /Rework mistakes/ }).click();
      await expect(page.locator('.rework-field')).toHaveCount(1);
      // Rework centres its field, which can leave the result strip half under the sticky top bar; where it
      // lands depends on the height of every row above (2026-11-24 density fix: shorter exam choices moved it
      // from fully hidden to half hidden). Bring the strip fully into view so target-size measures the strip
      // itself, not its overlap with the bar. The rework field stays rendered for every other rule.
      await page.evaluate(() => window.scrollTo(0, 0));
      await axe(page, `${scheme} rework`);
    });

    test('axe the phone filter sheet and the landing storage notice', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/problems');
      await expect(page.getByTestId('result-count')).toHaveText(/\d+ problems/);
      await page.getByRole('button', { name: /^Filters/ }).click();
      await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
      await axe(page, `${scheme} filter sheet`);
      // One saved answer puts the storage notice on the landing page.
      await page.goto('/p/o-0001');
      const box = page.locator('form.answer-form');
      await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
      await box.getByRole('radio').first().check();
      await box.getByRole('button', { name: 'Submit' }).click();
      await expect(page.getByTestId('result')).not.toBeEmpty();
      // Wait for the IndexedDB write: navigating away can abort it.
      await expect(box).toHaveAttribute('data-local', 'idle');
      await page.goto('/');
      await expect(page.getByTestId('storage-notice')).toBeVisible();
      await expect(page.getByTestId('storage-notice').getByRole('link')).toHaveText(
        'Back up or move your answers in Settings',
      );
      await axe(page, `${scheme} landing with notice`);
    });
  });
}
