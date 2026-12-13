// Round-A keyboard and screen-reader paths (§9.9; UI-A-01, -02, -03, -04, -07, -08, -12, -18; GRD-A-12).
// After every action that removes or disables the control it came from, focus lands on a named
// element on purpose, never on <body>. Choice radios have speakable names.
import type { Page } from '@playwright/test';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

async function focused(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return 'BODY';
    return `${el.tagName} ${el.getAttribute('data-focus') ?? el.getAttribute('data-testid') ?? el.textContent?.trim().slice(0, 40)}`;
  });
}

const choice = (letter: string) => new RegExp(`^\\(${letter}\\)`);

test('choice radios are named from speakable math, not flattened MathML (UI-A-04)', async ({ page }) => {
  for (const slug of ['o-0001', 'o-0003', 'o-0004']) {
    await page.goto(`/p/${slug}`);
    const radios = page.locator('form.answer-form').getByRole('radio');
    const n = await radios.count();
    expect(n).toBe(5);
    for (let i = 0; i < n; i++) {
      const name = await radios.nth(i).evaluate((el) => {
        const ids = (el.getAttribute('aria-labelledby') ?? '').split(' ');
        return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
      });
      expect(name, `${slug} choice ${i}`).toMatch(/^\([A-E]\) /);
      expect(name, `${slug} choice ${i}: "${name}"`).not.toMatch(/\d\s+\d/);
    }
  }
  await page.goto('/p/o-0003');
  await expect(page.getByRole('radio', { name: '(A) 179 over 760' })).toHaveCount(1);
});

test('/p: focus after submit, retry, show answer, hint, solution and the reveal confirm (UI-A-03)', async ({
  page,
}) => {
  const { KEYS } = loadKeys();
  const answer = KEYS['o-0001']?.answer ?? '';
  const first = wrongLetter(answer);
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();

  // Show answer without trying → the confirm's first button; Cancel → back to the trigger.
  await box.getByRole('button', { name: 'Show answer without trying' }).focus();
  await page.keyboard.press('Enter');
  await expect(box.getByRole('button', { name: 'Show the answer' })).toBeFocused();
  await box.getByRole('button', { name: 'Cancel' }).click();
  await expect(box.getByRole('button', { name: 'Show answer without trying' })).toBeFocused();

  // Hint → the new hint.
  const hint = box.getByRole('button', { name: 'Hint' });
  if (await hint.isVisible()) {
    await hint.click();
    await expect(box.locator('.hints li').first()).toBeFocused();
  }

  // A miss: focus stays on Submit and the choices stay live for the retry (UX round 2).
  await box.getByRole('radio', { name: choice(first) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
  await expect(box.getByRole('button', { name: 'Submit' })).toBeFocused();
  await expect(box.getByRole('radio').first()).toBeEnabled();
  // Show answer → the result line, which now carries the answer.
  // After a miss, Show answer goes through the confirm (VB-01): its first button, then the result line.
  await box.getByRole('button', { name: 'Show answer', exact: true }).click();
  await expect(box.getByRole('button', { name: 'Show the answer' })).toBeFocused();
  await box.getByRole('button', { name: 'Show the answer' }).click();
  await expect(page.getByTestId('result')).toBeFocused();
  await expect(page.getByTestId('answer')).toHaveText(`(${answer})`);
  // UI-A-18: one answer line, and the list marks the correct choice and the student's choice.
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);
  await expect(page.locator(`li[data-choice="${answer}"] .choice-mark`)).toHaveText('Correct answer');
  // Show our solution → the solution.
  await box.getByRole('button', { name: 'Show our solution' }).click();
  await expect(page.getByTestId('solution')).toBeFocused();

  // GRD-A-12: a reload resumes the resolved card instead of offering fresh tries.
  await expect(box).toHaveAttribute('data-local', 'idle');
  await page.reload();
  await expect(page.getByTestId('answer')).toHaveText(`(${answer})`);
  await expect(box.getByRole('button', { name: 'Submit' })).toHaveCount(0);
  await expect(box.getByRole('radio').first()).toBeDisabled();
});

test('/p: a reload after one miss resumes "Not (X)." with no fresh try (GRD-A-12)', async ({ page }) => {
  const { KEYS } = loadKeys();
  const answer = KEYS['o-0004']?.answer ?? '';
  await page.goto('/p/o-0004');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await box.getByRole('radio', { name: choice(wrongLetter(answer)) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
  await expect(box).toHaveAttribute('data-local', 'idle');
  await page.reload();
  // One try left, not two: the miss stays marked and the next Submit is the retry.
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\. One try left\./);
  await expect(page.getByTestId('retry-note')).toBeVisible();
  await expect(page.locator('li.is-tried')).toHaveCount(1);
  await expect(box.getByRole('radio', { checked: true })).toHaveCount(0);
});

test('/p: a server error is in plain words and focus stays on Submit (UI-A-03, UI-A-12)', async ({
  page,
}) => {
  await page.route('**/api/grade', (r) => r.fulfill({ status: 500, body: '{}' }));
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await box.getByRole('radio').first().check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(box.getByRole('alert')).toHaveText('Grading isn’t working right now. Try again in a minute.');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeFocused();
});

test.describe('exam sheet', () => {
  test('Start focuses the sheet heading; the submit confirm starts on Keep working (UI-A-08)', async ({
    page,
  }) => {
    await page.goto('/exams/amc10/2023a');
    const start = page.getByRole('button', { name: /Start timed exam/ });
    await expect(start).toBeEnabled();
    await start.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Answer sheet' })).toBeFocused();
    // A second Enter does nothing harmful: no dialog opens.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Keep working' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('Clear asks first, names the count, and can be undone (UI-A-01, UI-A-07)', async ({ page }) => {
    await page.goto('/exams/amc10/2023a');
    await page.getByRole('button', { name: /Start timed exam/ }).click();
    for (const [n, l] of [
      [1, 'B'],
      [2, 'C'],
      [3, 'A'],
    ] as const) {
      await page
        .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
        .getByRole('radio', { name: l, exact: true })
        .check();
    }
    const menu = page.getByTestId('sheet-header').locator('details.overflow');
    // UI-A-07: Escape closes the menu and returns focus to its summary.
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(menu.locator('summary')).toBeFocused();
    // An outside press closes it too.
    await menu.locator('summary').click();
    await page.mouse.click(5, 400);
    await expect(menu).not.toHaveAttribute('open', '');

    // The clear item is not next to Jump: it sits below a separator, at least 12 px away.
    await menu.locator('summary').click();
    const gap = await page.evaluate(() => {
      const items = [...document.querySelectorAll('.overflow-menu button')].map((b) =>
        b.getBoundingClientRect(),
      );
      return (items[1]?.top ?? 0) - (items[0]?.bottom ?? 0);
    });
    expect(gap).toBeGreaterThanOrEqual(12);
    await page.getByRole('button', { name: 'Clear the sheet…' }).click();
    const dlg = page.getByRole('dialog', { name: 'Clear 3 answers?' });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('button', { name: 'Keep my answers' })).toBeFocused();
    // Keeping is the default: Enter keeps everything.
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('answered-count')).toContainText('3/25');
    await menu.locator('summary').click();
    await page.getByRole('button', { name: 'Clear the sheet…' }).click();
    await dlg.getByRole('button', { name: 'Clear the sheet' }).click();
    await expect(page.getByTestId('undo-clear')).toContainText('3 answers removed');
    await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('answered-count')).toContainText('3/25');
    await expect(page.getByRole('heading', { name: 'Answer sheet' })).toBeFocused();
    await expect(
      page
        .getByRole('radiogroup', { name: 'Problem 2', exact: true })
        .getByRole('radio', { name: 'C', exact: true }),
    ).toBeChecked();
  });

  test('a failed submit shows the error by the button used, keeps answers and focus (UI-A-12)', async ({
    page,
  }) => {
    await page.goto('/exams/amc10/2023a');
    await page.getByRole('button', { name: /Start timed exam/ }).click();
    await page.route('**/api/grade', (r) => r.abort('internetdisconnected'));
    const bottom = page
      .getByTestId('sheet')
      .locator('.btn-row')
      .getByRole('button', { name: 'Submit sheet' });
    await bottom.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
    const err = page.getByRole('alert');
    await expect(err).toContainText('Couldn’t reach the grader');
    await expect(err).toContainText('Your answers are saved on this device.');
    await expect(bottom).toBeFocused();
    // The error sits next to the bottom button, not 1,300 px above it.
    const [eb, bb] = await Promise.all([err.boundingBox(), bottom.boundingBox()]);
    expect(Math.abs((eb?.y ?? 0) - (bb?.y ?? 0))).toBeLessThan(120);
  });

  test('results: rework, grade, reveal and Take again move focus; Take again asks first (UI-A-02, -03)', async ({
    page,
  }) => {
    const { KEYS, EXAMS } = loadKeys();
    const ids = EXAMS['amc10-2023a']?.problem_ids ?? [];
    await page.goto('/exams/amc10/2023a');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    // Two misses so there is something to rework.
    for (const n of [1, 2]) {
      await page
        .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
        .getByRole('radio', { name: wrongLetter(KEYS[ids[n - 1] ?? '']?.answer ?? ''), exact: true })
        .check();
    }
    await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
    await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
    await expect(page.getByTestId('score')).toContainText('34.5');

    await page.getByRole('button', { name: /Rework mistakes/ }).click();
    await expect.poll(() => focused(page)).toMatch(/^INPUT/);
    // *Grade reworked answers* waits for at least one reworked answer (UI-B-14).
    await expect(page.getByRole('button', { name: 'Grade reworked answers' })).toBeDisabled();
    await page
      .getByRole('radiogroup', { name: 'Rework problem 1' })
      .getByRole('radio', { name: KEYS[ids[0] ?? '']?.answer ?? '', exact: true })
      .check();
    await page.getByRole('button', { name: 'Grade reworked answers' }).click();
    await expect(page.getByTestId('results-status')).toBeFocused();
    await page.getByRole('button', { name: 'Reveal all answers' }).click();
    const confirm = page.getByRole('group', { name: 'Confirm revealing all answers' });
    await expect(confirm.getByRole('button', { name: 'Reveal all answers' })).toBeFocused();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('button', { name: 'Reveal all answers' })).toBeFocused();
    await page.getByRole('button', { name: 'Reveal all answers' }).click();
    await confirm.getByRole('button', { name: 'Reveal all answers' }).click();
    await expect(page.getByTestId('results-status')).toBeFocused();

    await page.getByRole('button', { name: 'Take this exam again' }).click();
    const dlg = page.getByRole('dialog', { name: 'Take this exam again?' });
    await expect(dlg.getByTestId('again-text')).toContainText('Your score of 34.5');
    // Untimed practice has no pacing chart, so the dialog doesn't mention one (UI-B-18).
    await expect(dlg.getByTestId('again-text')).not.toContainText('pacing chart');
    await expect(dlg.getByRole('button', { name: 'Keep my results' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('score')).toBeVisible();
    await page.getByRole('button', { name: 'Take this exam again' }).click();
    await dlg.getByRole('button', { name: 'Start over' }).click();
    await expect(page.getByRole('button', { name: /Start timed exam/ })).toBeFocused();
    // The graded sheet is kept on the device under sheet:<exam>:<submitted_at>.
    const kept = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const req = indexedDB.open('trainer');
          req.onsuccess = () => {
            const all = req.result.transaction('settings').objectStore('settings').getAllKeys();
            all.onsuccess = () =>
              resolve(all.result.filter((k) => String(k).startsWith('sheet:amc10-2023a:')).length);
          };
        }),
    );
    expect(kept).toBe(1);
  });
});

test.describe('bank phone sheet', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('Escape and "Show n problems" return focus to the Filters toggle (UI-A-03)', async ({ page }) => {
    await page.goto('/problems');
    await expect(page.getByTestId('result-count')).toHaveText(/\d+ problems/);
    const toggle = page.getByRole('button', { name: /^Filters/ });
    await toggle.click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page
      .getByRole('dialog', { name: 'Filters' })
      .getByRole('button', { name: /^Show \d+/ })
      .click();
    await expect(toggle).toBeFocused();
  });
});
