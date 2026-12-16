// M2 split-screen mock exam (docs/m2/CONTRACTS.md "Split-screen mock exam") on the synthetic Tier C
// fixture exams amc10-1999z and aime-1999z: one question at a time with ← →, a stationary answer list,
// answering from both places, flags, the blank count, keys, the timer across navigation, reload,
// submit and the official score; every list row on screen at the listed sizes; the phone bottom bar
// and sheet.
import type { Page } from '@playwright/test';
import { officialScore } from '../packages/core/src/scoring';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

const AMC = 'amc10-1999z';
const AIME = 'aime-1999z';
const START = new Date('2026-11-19T09:00:00Z');

async function startExam(page: Page, path: string) {
  await page.goto(path);
  const start = page.getByRole('button', { name: 'Start timed exam' });
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByTestId('split-exam')).toBeVisible();
}

const panel = (page: Page) => page.locator('.q-panel:not([hidden])');

/** Seconds left on the running timer ("1:14:50" → 4490). */
async function left(page: Page): Promise<number> {
  const t = (await page.getByTestId('timer').textContent()) ?? '';
  return t.split(':').reduce((a, x) => a * 60 + Number(x), 0);
}

test('AMC split exam: arrows, list jump, answering from both places, flags, keys, timer, reload, submit', async ({
  page,
}) => {
  const { KEYS } = loadKeys();
  const key = (n: number) => KEYS[`${AMC}-${n}`]?.answer ?? 'A';
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: START });
  await startExam(page, '/exams/amc10/1999z');

  await expect(page.getByTestId('q-title')).toHaveText(/Question 1\s*of 25/);
  await expect(page.locator('.q-panel:not([hidden])')).toHaveCount(1);
  await expect(page.getByTestId('blank-count')).toHaveText('25 blank');
  await expect(page.getByTestId('rail-row-1')).toHaveClass(/is-current/);

  // Answer in the question view: the list row shows it at once.
  await panel(page)
    .locator(`input[value="${key(1)}"]`)
    .locator('xpath=ancestor::label')
    .click();
  await expect(page.getByTestId('rail-ans-1')).toHaveText(key(1));
  await expect(page.getByTestId('blank-count')).toHaveText('24 blank');

  // → and the keyboard: A–E answers the current question, F flags it.
  await page.getByTestId('q-title').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 2/);
  await expect(page.getByTestId('rail-row-2')).toHaveClass(/is-current/);
  await expect(page.getByTestId('rail-row-1')).not.toHaveClass(/is-current/);
  const wrong2 = wrongLetter(key(2));
  await page.keyboard.press(wrong2);
  await expect(page.getByTestId('rail-ans-2')).toHaveText(wrong2);
  await expect(panel(page).locator(`input[value="${wrong2}"]`)).toBeChecked();
  await page.keyboard.press('f');
  await expect(page.getByTestId('rail-flag-2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('q-flag')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('rail-summary')).toContainText('1 flagged');

  // The timer keeps running while questions change (fake clock: +10 s).
  const t0 = await left(page);
  expect(t0).toBeLessThanOrEqual(75 * 60);
  await page.clock.runFor(10_000);
  await expect.poll(() => left(page)).toBeLessThanOrEqual(t0 - 10);

  // Answer straight in the list (no navigation), then jump there from the list.
  await page.getByTestId('rail-ans-10').click();
  await page
    .getByTestId('rail-picker')
    .getByRole('button', { name: key(10), exact: true })
    .click();
  await expect(page.getByTestId('rail-ans-10')).toHaveText(key(10));
  await expect(page.getByTestId('rail-picker')).toHaveCount(0);
  await expect(page.getByTestId('q-title')).toHaveText(/Question 2/);
  await page.getByRole('button', { name: 'Go to question 10' }).click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 10/);
  await expect(panel(page).locator(`input[value="${key(10)}"]`)).toBeChecked();
  const t1 = await left(page);
  await page.clock.runFor(10_000);
  await expect.poll(() => left(page)).toBeLessThanOrEqual(t1 - 10);

  // ← and the header arrows.
  await page.getByTestId('q-title').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 9/);
  await page.getByTestId('q-prev').click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 8/);
  await page.getByTestId('q-next').click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 9/);

  // A letter typed on a list row answers that row; Backspace clears it.
  await page.getByTestId('rail-ans-20').focus();
  await page.keyboard.press('B');
  await expect(page.getByTestId('rail-ans-20')).toHaveText('B');
  await page.keyboard.press('Backspace');
  await expect(page.getByTestId('rail-ans-20')).toHaveText('–');

  // Nothing is lost on reload: answers, the flag and the current question come back.
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByTestId('split-exam')).toBeVisible();
  await expect(page.getByTestId('rail-ans-1')).toHaveText(key(1));
  await expect(page.getByTestId('rail-ans-2')).toHaveText(wrong2);
  await expect(page.getByTestId('rail-ans-10')).toHaveText(key(10));
  await expect(page.getByTestId('rail-flag-2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 9/);
  await expect(page.getByTestId('blank-count')).toHaveText('22 blank');

  // Submit and the official score (6 per correct, 1.5 per blank).
  await page.getByRole('button', { name: 'Submit sheet' }).first().click();
  await expect(page.getByTestId('confirm-text')).toContainText('3 answered, 22 blanks');
  await expect(page.getByTestId('confirm-text')).toContainText('1 flagged');
  await page.locator('dialog[open]').getByRole('button', { name: 'Submit sheet' }).click();
  await expect(page.getByTestId('results')).toBeVisible();
  const results = Array.from({ length: 25 }, (_, i) => (i === 0 || i === 9 ? true : i === 1 ? false : null));
  const expected = officialScore('amc10', results);
  await expect(page.getByTestId('score').locator('.score-num')).toHaveText(String(expected));
});

for (const vp of [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
]) {
  for (const [exam, path, rows] of [
    [AMC, '/exams/amc10/1999z', 25],
    [AIME, '/exams/aime/1999z', 15],
  ] as const) {
    test(`every list row is on screen at ${vp.width}×${vp.height} (${exam})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await startExam(page, path);
      const list = page.getByTestId('answer-list');
      await expect(list).toBeVisible();
      await expect(list.locator('.rail-row')).toHaveCount(rows);
      const boxes = await list.locator('.rail-row').evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, h: window.innerHeight };
        }),
      );
      for (const [i, b] of boxes.entries()) {
        expect(b.top, `row ${i + 1} top`).toBeGreaterThanOrEqual(0);
        expect(b.bottom, `row ${i + 1} bottom`).toBeLessThanOrEqual(b.h);
      }
      // Stationary: moving through questions doesn't move the list.
      const before = await list.boundingBox();
      await page.getByTestId('q-next').click();
      await page.getByTestId('q-next').click();
      await expect(page.getByTestId('q-title')).toHaveText(/Question 3/);
      expect(await list.boundingBox()).toEqual(before);
      // The question pane and the list sit side by side.
      const q = await page.getByTestId('split-question').boundingBox();
      expect((q?.x ?? 0) + (q?.width ?? 0)).toBeLessThanOrEqual((before?.x ?? 0) + 1);
    });
  }
}

test('AIME: arrow keys are off while a field has focus; the list field and the question field agree', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startExam(page, '/exams/aime/1999z');
  const qField = panel(page).locator('input[type="text"]');
  await qField.fill('12');
  await expect(page.getByRole('textbox', { name: 'Question 1 answer' })).toHaveValue('12');
  await qField.press('ArrowRight');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 1\s/);
  await qField.press('ArrowLeft');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 1\s/);
  // Off the field, → moves on.
  await page.getByTestId('q-title').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 2/);
  // Typed in the list row, shown in the question view.
  await page.getByRole('textbox', { name: 'Question 3 answer' }).fill('7');
  await page.getByRole('button', { name: 'Go to question 3' }).click();
  await expect(panel(page).locator('input[type="text"]')).toHaveValue('7');
  await expect(page.getByTestId('blank-count')).toHaveText('13 blank');
});

test('phone: bottom bar, Q chip and the 5 × 5 bottom sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startExam(page, '/exams/amc10/1999z');
  await expect(page.getByTestId('answer-list')).toBeHidden();
  const bar = page.getByTestId('split-bar');
  await expect(bar).toBeVisible();
  const box = await bar.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(844 + 1);
  await expect(page.getByTestId('split-chip')).toHaveText('Q 1/25 · 25 blank');
  await panel(page).locator('label.choice').nth(2).click();
  await expect(page.getByTestId('split-chip')).toHaveText('Q 1/25 · 24 blank');
  await bar.getByRole('button', { name: /Next/ }).click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 2/);
  await bar.getByRole('button', { name: 'Flag for review' }).click();
  await page.getByTestId('split-chip').click();
  const sheet = page.getByTestId('split-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.sheet-tile')).toHaveCount(25);
  await expect(page.getByTestId('sheet-tile-1')).toContainText('C');
  await expect(page.getByTestId('sheet-tile-2')).toHaveClass(/is-flagged/);
  // Five tiles a row, all inside the screen.
  const tops = await sheet.locator('.sheet-tile').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top), right: r.right };
    }),
  );
  expect(new Set(tops.map((t) => t.top)).size).toBe(5);
  for (const t of tops) expect(t.right).toBeLessThanOrEqual(390);
  await page.getByTestId('sheet-tile-7').click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 7/);
  await page.getByTestId('split-chip').click();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('an exam without text keeps the M1 answer sheet', async ({ page }) => {
  await page.goto('/exams/amc10/2023a');
  await page.getByRole('button', { name: 'Start timed exam' }).click();
  await expect(page.getByTestId('sheet')).toBeVisible();
  await expect(page.getByTestId('split-exam')).toHaveCount(0);
});

test('graded split exam: Rework mistakes and Review skipped problems open just those questions (UX round 2)', async ({
  page,
}) => {
  const { KEYS } = loadKeys();
  const key = (n: number) => KEYS[`${AMC}-${n}`]?.answer ?? 'A';
  await page.setViewportSize({ width: 1280, height: 800 });
  await startExam(page, '/exams/amc10/1999z');
  // Q1 right, Q3 and Q5 wrong, the rest blank.
  const pick = async (n: number, letter: string) => {
    await page.getByTestId(`rail-ans-${n}`).click();
    await page.getByTestId('rail-picker').getByRole('button', { name: letter, exact: true }).click();
  };
  await pick(1, key(1));
  await pick(3, wrongLetter(key(3)));
  await pick(5, wrongLetter(key(5)));
  await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  await expect(page.getByTestId('score')).toBeVisible();

  // Rework mistakes: the question view with only #3 and #5; → and ← move between just those.
  await page.getByRole('button', { name: 'Rework mistakes (2)' }).click();
  const review = page.locator('[data-review="wrong"]');
  await expect(review).toBeVisible();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 3\s*· 1 of 2/);
  await expect(page.locator('.q-panel:not([hidden])')).toHaveCount(1);
  await expect(page.locator('.q-panel:not([hidden])')).toHaveAttribute('data-q', '3');
  await expect(page.getByTestId('answer-list').locator('.rail-row')).toHaveCount(2);
  await expect(page.getByTestId('q-flag')).toHaveCount(0);
  await page.getByTestId('q-next').click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 5\s*· 2 of 2/);
  await expect(page.getByTestId('q-next')).toBeDisabled();
  await page.getByTestId('q-title').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('q-title')).toHaveText(/Question 3/);
  // Answer #3 right in the question view, then grade.
  await page
    .locator('.q-panel:not([hidden])')
    .locator(`input[value="${key(3)}"]`)
    .locator('xpath=ancestor::label')
    .click();
  await review.getByRole('button', { name: 'Grade answers' }).click();
  await expect(page.getByTestId('results')).toBeVisible();
  await expect(page.getByTestId('results-status')).toContainText('Reworked: 1 of 1 fixed');
  await expect(page.getByTestId('score')).toContainText(
    String(officialScore('amc10', [true, null, false, null, false, ...Array(20).fill(null)])),
  );

  // Review skipped problems: the 22 blanks, the same way.
  await page.getByRole('button', { name: 'Review skipped problems (22)' }).click();
  await expect(page.locator('[data-review="blank"]')).toBeVisible();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 2\s*· 1 of 22/);
  await page.getByTestId('q-next').click();
  await expect(page.getByTestId('q-title')).toHaveText(/Question 4\s*· 2 of 22/);
  await page.getByTestId('review-back').click();
  await expect(page.getByTestId('results')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review skipped problems (22)' })).toBeFocused();
});
