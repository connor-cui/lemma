// AT-M1-04: on-screen grading with retry. A wrong choice shows "Not (X). One try left." with the choices
// still live (UX round 2: no *Try again* step) and *Show answer*, and the response JSON has no `answer`; a second miss reveals the answer; the AIME field
// treats "7" and "007" as equal. Runs in every engine.
import { expect, loadKeys, test, wrongLetter } from './fixtures';

const choice = (letter: string) => new RegExp(`^\\(?${letter}\\b`);

test('a miss offers retry; the second miss reveals the answer', async ({ page }) => {
  const { KEYS } = loadKeys();
  const answer = KEYS['o-0001']?.answer ?? '';
  const first = wrongLetter(answer);
  const second = wrongLetter(answer, [first]);
  await page.goto('/p/o-0001');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();

  await box.getByRole('radio', { name: choice(first) }).check();
  const r1 = page.waitForResponse((r) => r.url().endsWith('/api/grade'));
  await box.getByRole('button', { name: 'Submit' }).click();
  const res1 = await r1;
  const body1 = await res1.json();
  expect(body1.results[0].correct).toBe(false);
  expect(JSON.stringify(body1)).not.toContain('answer');
  expect(res1.request().postDataJSON().reveal).toBe(false);
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\. One try left\./);
  await expect(box.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await expect(box.getByRole('button', { name: 'Show answer', exact: true })).toBeVisible();
  await expect(page.getByTestId('answer')).toHaveCount(0);
  // The choices stay live, nothing is picked, and the miss is marked.
  await expect(box.getByRole('radio', { name: choice(second) })).toBeEnabled();
  await expect(box.getByRole('radio', { name: choice(first) })).not.toBeChecked();
  await expect(page.locator(`li[data-choice="${first}"] .choice-mark`)).toHaveText('Tried');
  await expect(page.getByTestId('retry-note')).toBeVisible();

  // Submitting the missed answer again doesn't spend the retry.
  await page.waitForTimeout(500);
  await box.getByRole('radio', { name: choice(first) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(box.getByRole('alert')).toContainText('You already tried');
  await box.getByRole('radio', { name: choice(second) }).check();
  const r2 = page.waitForResponse((r) => r.url().endsWith('/api/grade'));
  await box.getByRole('button', { name: 'Submit' }).click();
  const body2 = await (await r2).json();
  expect(body2.results[0].correct).toBe(false);
  expect(body2.results[0].answer).toBe(answer);
  await expect(page.getByTestId('result')).toHaveText(`✕ Not (${second}). The answer is (${answer}).`);
  await expect(page.getByTestId('answer')).toContainText(`(${answer})`);
});

test('Show answer after a miss reveals it without a second try', async ({ page }) => {
  const { KEYS } = loadKeys();
  const answer = KEYS['o-0004']?.answer ?? '';
  await page.goto('/p/o-0004');
  const box = page.locator('form.answer-form');
  await expect(box.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await box.getByRole('radio', { name: choice(wrongLetter(answer)) }).check();
  await box.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
  // After a miss, Show answer goes through the confirm (VB-01).
  await box.getByRole('button', { name: 'Show answer', exact: true }).click();
  await box.getByRole('button', { name: 'Show the answer' }).click();
  await expect(page.getByTestId('answer')).toContainText(`(${answer})`);
});

test('the AIME field treats 7, 07 and 007 alike', async ({ page, request, baseURL }) => {
  const { KEYS } = loadKeys();
  // The grader itself: aime-2024i-12's fixture key is 7.
  expect(KEYS['aime-2024i-12']?.answer).toBe('7');
  for (const response of ['7', '07', '007']) {
    const res = await request.post('/api/grade', {
      headers: { Origin: baseURL ?? '', 'Content-Type': 'application/json' },
      data: { reveal: false, items: [{ problem_id: 'aime-2024i-12', response }] },
    });
    expect((await res.json()).results[0].correct, response).toBe(true);
  }
  // The on-screen field: o-0002 is AIME format; enter its answer zero-padded to three digits.
  const answer = KEYS['o-0002']?.answer ?? '';
  await page.goto('/p/o-0002');
  const field = page.getByRole('textbox', { name: 'A whole number from 0 to 999' });
  await expect(page.getByRole('button', { name: 'Submit' })).toBeEnabled();
  await field.fill(answer.padStart(3, '0'));
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('result')).toHaveText(/^✓ Correct\./);
  await expect(page.getByTestId('answer')).toContainText(answer);
});

test('the grader refuses cross-origin and malformed requests', async ({ request, baseURL }) => {
  const ok = { reveal: false, items: [{ problem_id: 'o-0001', response: 'A' }] };
  const cross = await request.post('/api/grade', {
    headers: { Origin: 'https://evil.invalid', 'Content-Type': 'application/json' },
    data: ok,
  });
  expect(cross.status()).toBe(403);
  const unknown = await request.post('/api/grade', {
    headers: { Origin: baseURL ?? '', 'Content-Type': 'application/json' },
    data: { reveal: false, items: [{ problem_id: 'nope', response: 'A' }] },
  });
  expect(unknown.status()).toBe(400);
  const tooMany = await request.post('/api/grade', {
    headers: { Origin: baseURL ?? '', 'Content-Type': 'application/json' },
    data: {
      reveal: false,
      items: Array.from({ length: 31 }, () => ({ problem_id: 'o-0001', response: 'A' })),
    },
  });
  expect(tooMany.status()).toBe(400);
  const good = await request.post('/api/grade', {
    headers: { Origin: baseURL ?? '', 'Content-Type': 'application/json' },
    data: ok,
  });
  expect(good.status()).toBe(200);
  expect(good.headers()['cache-control']).toContain('no-store');
  expect(good.headers()['x-content-type-options']).toBe('nosniff');
  expect(good.headers()['content-security-policy']).toContain("default-src 'none'");
});

test('Save for later: the toggle on /p is kept on this device across a reload (UX round 2)', async ({
  page,
}) => {
  await page.goto('/p/o-0003');
  const save = page.getByTestId('save-toggle');
  await expect(save).toBeEnabled();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await expect(save).toHaveText('Save');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await expect(save).toHaveText('Saved');
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((res) => {
            const r = indexedDB.open('trainer');
            r.onsuccess = () => {
              const g = r.result.transaction('bookmarks').objectStore('bookmarks').count();
              g.onsuccess = () => res(g.result);
            };
          }),
      ),
    )
    .toBe(1);
  await page.reload();
  await expect(page.getByTestId('save-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('save-toggle').click();
  await expect(page.getByTestId('save-toggle')).toHaveAttribute('aria-pressed', 'false');
});
