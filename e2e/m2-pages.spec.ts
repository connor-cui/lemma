// M2 pages: the Tier C problem page (rendered like Tier O, no hint ladder, "Solution on AoPS ↗"), the
// nav, axe in light and dark on every new page and state, and no horizontal scroll from 320 to 1920 px.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, loadKeys, test } from './fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function axe(page: Page, label: string, skip: string[] = [], only?: string) {
  // Let the 120–240 ms state transitions finish, so contrast is measured on settled colours.
  await page.waitForTimeout(300);
  let b = new AxeBuilder({ page }).withTags(TAGS).disableRules(skip);
  if (only) b = b.include(only);
  const res = await b.analyze();
  const summary = res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(summary, label).toEqual([]);
}

test('Tier C problem page: statement, choices, no hints, AoPS solution after resolving', async ({ page }) => {
  const { KEYS } = loadKeys();
  await page.goto('/p/amc10-1999z-3');
  await expect(page.locator('h1')).toHaveText(/AMC 10.* #3/);
  await expect(page.locator('.problem-main .statement')).not.toBeEmpty();
  await expect(page.locator('.attribution')).toContainText('AoPS Wiki');
  await expect(page.getByRole('button', { name: 'Hint' })).toHaveCount(0);
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  const ans = KEYS['amc10-1999z-3']?.answer ?? 'A';
  await box.locator(`input[value="${ans}"]`).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toContainText('Correct');
  const sol = page.getByRole('link', { name: /Solution (on AoPS|at the source)/ });
  await expect(sol).toHaveAttribute('href', /^https?:\/\/.+Problem_\d+$/);
  await expect(page.getByRole('button', { name: 'Show our solution' })).toHaveCount(0);
  // Prev/Next stay inside the exam.
  await expect(page.getByRole('link', { name: /Next:.*#4/ })).toBeVisible();
});

test('nav: Shuffle, Exams, Problems; the landing offers contest practice', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Shuffle', exact: true })).toHaveAttribute('href', '/shuffle');
  await page
    .getByRole('link', { name: /^Practice (AMC|AIME)/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/shuffle\?c=(amc8|amc10|amc12|aime)/);
  await expect(nav.getByRole('link', { name: 'Shuffle', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });

    test('axe: shuffle, Tier C pages', async ({ page }) => {
      for (const path of [
        '/shuffle?c=amc10',
        '/shuffle?c=aime',
        '/shuffle?c=imo',
        '/p/amc10-1999z-1',
        '/p/aime-1999z-1',
        '/p/imo-1999z-1',
      ]) {
        await page.goto(path);
        if (path.startsWith('/shuffle')) await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
        await page.waitForLoadState('networkidle');
        await axe(page, `${scheme} ${path}`);
      }
    });

    test('axe: split exam running, picker open, phone sheet, AIME, proof', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/exams/amc10/1999z');
      await axe(page, `${scheme} split start`);
      await page.getByRole('button', { name: 'Start timed exam' }).click();
      await page.keyboard.press('C');
      await page.getByTestId('rail-flag-3').click();
      await axe(page, `${scheme} split running`);
      await page.getByTestId('rail-ans-5').click();
      await expect(page.getByTestId('rail-picker')).toBeVisible();
      // The open A–E picker covers the rows next to it, as any popover does; axe's target-size counts the
      // covered rows. Every other rule applies.
      await axe(page, `${scheme} split picker`, ['target-size']);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByTestId('split-chip').click();
      // A modal sheet: the page behind it is inert under the backdrop, so the sheet is what is checked.
      await axe(page, `${scheme} split phone sheet`, [], '[data-testid="split-sheet"]');
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/exams/aime/1999z');
      await page.getByRole('button', { name: 'Start timed exam' }).click();
      await expect(page.getByTestId('split-exam')).toBeVisible();
      await axe(page, `${scheme} aime split`);
      await page.goto('/exams/imo/1999z');
      await page.getByRole('button', { name: 'Start Day 1' }).click();
      await expect(page.getByTestId('split-exam')).toBeVisible();
      await axe(page, `${scheme} proof running`);
    });
  });
}

test('no horizontal scroll from 320 to 1920 px on the M2 pages', async ({ page }) => {
  const widths = [320, 360, 390, 640, 768, 839, 840, 1024, 1199, 1200, 1280, 1440, 1920];
  const check = async (label: string) => {
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 800 });
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw, `${label} at ${w}: scrollWidth ${sw} > ${cw}`).toBeLessThanOrEqual(cw);
    }
  };
  await page.goto('/shuffle?c=amc10');
  await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
  await page.getByTestId('shuffle-filters').locator('summary').click();
  await check('shuffle');
  await page.goto('/p/amc10-1999z-1');
  await check('/p tier C');
  await page.goto('/exams/amc10/1999z');
  await page.getByRole('button', { name: 'Start timed exam' }).click();
  await check('split amc');
  await page.goto('/exams/aime/1999z');
  await page.getByRole('button', { name: 'Start timed exam' }).click();
  await check('split aime');
  await page.goto('/exams/imo/1999z');
  await page.getByRole('button', { name: 'Start Day 1' }).click();
  await check('proof');
});

test.describe('dark theme plates', () => {
  test.use({ colorScheme: 'dark' });
  test('raster figures sit on the light plate in the split exam and the shuffler, and enlarge', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/exams/aime/1999z');
    await page.getByRole('button', { name: 'Start timed exam' }).click();
    await page.getByRole('button', { name: 'Go to question 4' }).click();
    const plate = page.locator('.q-panel:not([hidden]) [data-testid="diagram-plate"]').first();
    await expect(plate).toBeVisible();
    // The raster image itself decodes (served with its own type, not as SVG).
    await expect
      .poll(() => plate.locator('img').evaluate((i) => (i as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(await plate.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(247, 250, 248)');
    await page.locator('.q-panel:not([hidden]) button.plate-zoom').first().click();
    const dlg = page.locator('dialog.zoom-dialog[open]');
    await expect(dlg).toBeVisible();
    await dlg.getByRole('button', { name: 'Close' }).click();
    await expect(dlg).toHaveCount(0);
    await expect(page.getByTestId('q-title')).toHaveText(/Question 4/);
    // The same figure through the shuffler (fetched from its page).
    // The problem-number filter is gone (density review), so skip until #4 comes up.
    await page.goto('/shuffle?c=aime');
    for (let k = 0; k < 20; k++) {
      await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
      if (/#4$/.test(((await page.getByTestId('source-line').textContent()) ?? '').trim())) break;
      await page.getByTestId('shuffle-skip').click();
    }
    const p2 = page.getByTestId('shuffle-problem').locator('[data-testid="diagram-plate"]').first();
    await expect(p2).toBeVisible();
    expect(await p2.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(247, 250, 248)');
    await page.getByTestId('shuffle-problem').locator('button.plate-zoom').first().click();
    await expect(page.locator('dialog.zoom-dialog[open]')).toBeVisible();
  });
});

test.describe('question layout and inputs follow the problem (M2 user request)', () => {
  for (const vp of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    test(`statement first, answer directly under it at ${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const path of ['/p/amc10-1999z-3', '/p/aime-1999z-4']) {
        await page.goto(path);
        const st = await page.locator('.problem-main .statement').boundingBox();
        const ans = await page.locator('fieldset.answer-inputs').boundingBox();
        expect(ans?.y ?? 0, path).toBeGreaterThan((st?.y ?? 0) + (st?.height ?? 0) - 1);
        expect(Math.abs((ans?.x ?? 0) - (st?.x ?? 0)), path).toBeLessThan(24);
      }
      await page.goto('/shuffle?c=amc10');
      await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
      const st = await page.getByTestId('shuffle-problem').locator('.statement').boundingBox();
      const ans = await page.getByTestId('shuffle-problem').locator('fieldset.answer-inputs').boundingBox();
      expect(ans?.y ?? 0).toBeGreaterThan((st?.y ?? 0) + (st?.height ?? 0) - 1);
    });
  }

  test('AIME fields carry the integer note; AMC shows A–E; labels name the contest and number', async ({
    page,
  }) => {
    const note = 'Leading zeros are optional.';
    await page.goto('/p/aime-1999z-2');
    await expect(page.locator('.int-answer .field-hint')).toHaveText(note);
    await expect(page.getByRole('textbox', { name: 'A whole number from 0 to 999' })).toBeVisible();
    await page.goto('/p/amc10-1999z-2');
    await expect(page.locator('fieldset.answer-inputs input[type="radio"]')).toHaveCount(5);
    await page.goto('/exams/aime/1999z');
    await page.getByRole('button', { name: 'Start timed exam' }).click();
    await expect(page.getByTestId('q-label')).toHaveText(/AIME.* #1$/);
    await expect(page.locator('.q-panel:not([hidden]) .field-hint')).toHaveText(note);
    await page.goto('/shuffle?c=aime');
    await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
    await expect(page.getByTestId('shuffle-problem').locator('.field-hint')).toHaveText(note);
    await expect(page.getByTestId('source-line')).toHaveText(/AIME.* #\d+$/);
  });

  test('a problem without text says so and links out, never a bare row', async ({ page }) => {
    await page.goto('/shuffle?c=amc10&text=0&y=2023');
    await expect(page.getByTestId('shuffle-loading')).toHaveCount(0);
    const msg = page.getByTestId('no-text');
    await expect(msg).toContainText('Statement not available — read it on AoPS');
    await expect(msg.getByRole('link')).toHaveAttribute('href', /^https:\/\/artofproblemsolving\.com\//);
    await expect(page.getByTestId('source-line')).toHaveText(/^2023 AMC 10A #\d+$/);
    await expect(page.locator('.choice-text')).toHaveCount(0);
  });

  test('bank rows and exam cards carry contest, year, variant and number', async ({ page }) => {
    await page.goto('/problems?c=aime');
    await expect(page.getByTestId('problem-rows').getByRole('link').first()).toHaveText(/AIME.* #\d+/);
    await page.goto('/exams');
    await expect(page.locator('main a.exam-card').first()).toContainText(/\d{4} (AMC|AIME|IMO|USA)/);
  });
});
