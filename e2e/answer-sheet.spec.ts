// AT-M1-05 (answer sheet), AT-M1-17 (splits and pacing) and AT-M1-06 (rework and reveal) on the AMC 10
// fixture exam. Time is driven by Playwright's clock, so answered_at_ms values are exact.
import { formatClock } from '../packages/core/src/pacing';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

const EXAM = 'amc10-2023a';
const START = new Date('2026-11-18T09:00:00Z');

/** The scripted fixture: rows 1–10 correct, 11–15 wrong, 16–25 blank, each entered at a set minute. */
function script(answers: string[]) {
  return answers.map((a, i) => {
    const n = i + 1;
    if (n <= 10) return { n, response: a, atMin: 2 * n };
    if (n <= 15) return { n, response: wrongLetter(a), atMin: 20 + 3 * (n - 10) };
    return { n, response: null as string | null, atMin: null as number | null };
  });
}

test('sheet: timer on Start, draft survives reload, one batched grade, pacing, rework, reveal', async ({
  page,
}) => {
  const { KEYS, EXAMS } = loadKeys();
  const ids = EXAMS[EXAM]?.problem_ids ?? [];
  const answers = ids.map((id) => KEYS[id]?.answer ?? '');
  const rows = script(answers);

  await page.clock.install({ time: START });
  await page.clock.pauseAt(START);
  await page.goto('/exams/amc10/2023a');
  // `now` = fake ms since the exam started. While paused, page timers only run when the test advances
  // the clock, so `settle` steps it in 50 ms ticks until a condition holds and counts the time used.
  let now = 0;
  const settle = async (cond: () => Promise<boolean>) => {
    for (let i = 0; i < 100 && !(await cond()); i++) {
      await page.clock.runFor(50);
      now += 50;
    }
  };

  // Before Start: no timer, no rows.
  const start = page.getByRole('button', { name: /Start timed exam/ });
  await settle(() => start.isEnabled());
  await expect(start).toBeEnabled();
  await expect(page.getByTestId('timer')).toHaveCount(0);
  await start.click();
  now = 0;
  await expect(page.getByTestId('timer')).toHaveText('1:15:00');
  await expect(page.locator('.sheet-row')).toHaveCount(25);
  await page.clock.runFor(61_000);
  now = 61_000;
  await expect(page.getByTestId('timer')).toHaveText('1:13:59');

  // Fill rows at scripted times (minutes from start). Rows 16–25 stay blank.
  const filled = rows.filter((r) => r.atMin !== null);
  for (const r of filled.slice(0, 8)) {
    await page.clock.runFor((r.atMin ?? 0) * 60_000 - now);
    now = (r.atMin ?? 0) * 60_000;
    await page
      .getByRole('radiogroup', { name: `Problem ${r.n}`, exact: true })
      .getByRole('radio', { name: r.response ?? '', exact: true })
      .check();
  }
  // The draft autosaves to IndexedDB; wait for it, then reload mid-exam.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const req = indexedDB.open('trainer');
            req.onsuccess = () => {
              const g = req.result.transaction('drafts').objectStore('drafts').get('amc10-2023a');
              g.onsuccess = () =>
                resolve((g.result?.rows ?? []).filter((x: { response: string | null }) => x.response).length);
              g.onerror = () => resolve(-1);
            };
            req.onerror = () => resolve(-1);
          }),
      ),
    )
    .toBe(8);
  await page.reload();
  await settle(async () => (await page.getByTestId('answered-count').count()) > 0);
  await expect(page.getByTestId('answered-count')).toContainText('8/25');
  await expect(
    page
      .getByRole('radiogroup', { name: 'Problem 3', exact: true })
      .getByRole('radio', { name: rows[2]?.response ?? '', exact: true }),
  ).toBeChecked();
  for (const r of filled.slice(8)) {
    await page.clock.runFor((r.atMin ?? 0) * 60_000 - now);
    now = (r.atMin ?? 0) * 60_000;
    await page
      .getByRole('radiogroup', { name: `Problem ${r.n}`, exact: true })
      .getByRole('radio', { name: r.response ?? '', exact: true })
      .check();
  }
  await expect(page.getByTestId('answered-count')).toContainText('15/25');

  // Submit: confirm names the blank count; exactly one request, reveal:false, all 25 items.
  const grades: { reveal: boolean; items: unknown[]; exam_id?: string }[] = [];
  page.on('request', (req) => {
    if (req.url().endsWith('/api/grade')) grades.push(req.postDataJSON());
  });
  await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
  await expect(page.getByTestId('confirm-text')).toContainText('15 answered, 10 blanks');
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  await settle(async () => (await page.getByTestId('score').count()) > 0);
  await expect(page.getByTestId('score')).toBeVisible();
  expect(grades).toHaveLength(1);
  expect(grades[0]?.reveal).toBe(false);
  expect(grades[0]?.exam_id).toBe(EXAM);
  expect(grades[0]?.items).toHaveLength(25);
  // Hand-computed: 10 correct × 6 + 10 blank × 1.5 + 5 wrong × 0 = 75.
  await expect(page.getByTestId('score')).toContainText('75');
  await expect(page.getByTestId('summary')).toHaveText('Answered 15, correct 10, blank 10');

  // AT-M1-17: the pacing table matches the script (entered-at = scripted minute; split = gap).
  const table = page.getByTestId('pacing-table');
  await page.getByText('Pacing as a table').click();
  let prev = 0;
  for (const r of rows) {
    const cells = table
      .locator('tbody tr')
      .nth(r.n - 1)
      .locator('td');
    if (r.atMin === null) {
      await expect(cells.nth(0)).toHaveText('blank');
      continue;
    }
    await expect(cells.nth(0)).toHaveText(formatClock(r.atMin * 60_000));
    await expect(cells.nth(1)).toHaveText(formatClock((r.atMin - prev) * 60_000));
    prev = r.atMin;
  }
  const dots = await page
    .locator('.pacing-dot')
    .evaluateAll((els) =>
      els.map((e) => [Number(e.getAttribute('data-n')), Number(e.getAttribute('data-min'))]),
    );
  expect(dots).toEqual(filled.map((r) => [r.n, r.atMin]));
  // RB-BRAND-05: facts as sentences, no zero counts, and "still blank at 70:00" only for a run that reached
  // 70:00 (this one was submitted earlier). Was: 'Rows still blank at 70:00: #16–25'.
  await expect(page.getByTestId('pacing-notes')).toContainText('10 left blank.');
  await expect(page.getByTestId('pacing-notes')).not.toContainText('still blank at 70:00');

  // AT-M1-06: before rework, solution links exist only for resolved rows (the 10 correct ones).
  const links = page.getByTestId('results').locator('a[data-external="true"]', { hasText: 'AoPS Wiki' });
  await expect(links).toHaveCount(10);
  for (const rel of await links.evaluateAll((els) => els.map((e) => e.getAttribute('rel')))) {
    expect(rel).toBe('noopener noreferrer');
  }
  await expect(page.locator('[data-resolved="true"]')).toHaveCount(10);
  await expect(page.locator('[data-resolved="false"] a[data-external]')).toHaveCount(0);
  await expect(page.locator('[data-resolved="true"] a[data-external]', { hasText: 'AoPS Wiki' })).toHaveCount(
    10,
  );
  // LIVE links follow the same rule wherever the exam has a LIVE template (none in the fixture yet).
  const live = page.getByTestId('results').locator('a[data-external="true"]', { hasText: 'LIVE' });
  await expect(page.locator('[data-resolved="false"] a', { hasText: 'LIVE' })).toHaveCount(0);
  expect(await live.count()).toBeLessThanOrEqual(10);

  // Rework: only the 5 ✕ rows reopen; fix 3 of them; one request; the official score stays 75.
  grades.length = 0;
  await page.getByRole('button', { name: /Rework my misses/ }).click();
  await expect(page.locator('.rework-field')).toHaveCount(5);
  for (const n of [11, 12, 13, 14, 15]) {
    const a = answers[n - 1] ?? '';
    const pick = n <= 13 ? a : wrongLetter(a, [rows[n - 1]?.response ?? '']);
    await page
      .getByRole('radiogroup', { name: `Rework problem ${n}` })
      .getByRole('radio', { name: pick, exact: true })
      .check();
  }
  await page.getByRole('button', { name: 'Grade reworked answers' }).click();
  await expect(page.getByTestId('results-status')).toContainText('Reworked: 3 of 5 fixed');
  // One rework per row (GRD-B-06): nothing is left to rework.
  await expect(page.getByRole('button', { name: /Rework my misses/ })).toHaveCount(0);
  expect(grades).toHaveLength(1);
  // A rework is the row's one retry: it is graded with reveal (REWORK_REVEAL, GRD-B-06), so the 2 rows
  // still wrong show their answers, as the card does after a second miss.
  expect(grades[0]?.reveal).toBe(true);
  expect(grades[0]?.items).toHaveLength(5);
  await expect(page.getByTestId('score')).toContainText('75');
  await expect(links).toHaveCount(15);

  // Reveal all (confirm): every row resolves and shows its answer and links.
  await page.getByRole('button', { name: 'Reveal all answers' }).click();
  await page
    .getByRole('group', { name: 'Confirm revealing all answers' })
    .getByRole('button', { name: 'Reveal all answers' })
    .click();
  await expect(page.locator('[data-resolved="true"]')).toHaveCount(25);
  await expect(links).toHaveCount(25);
  for (const n of [16, 25]) {
    await expect(page.getByTestId(`resolved-${n}`)).toContainText(`(${answers[n - 1]})`);
  }
  await expect(page.getByTestId('score')).toContainText('75');
});

test('AIME sheet: 15 numeric rows with no auto-advance', async ({ page }) => {
  await page.goto('/exams/aime/2024i');
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  const fields = page.locator('input.aime-field');
  await expect(fields).toHaveCount(15);
  await expect(fields.first()).toHaveAttribute('inputmode', 'numeric');
  await expect(fields.first()).toHaveAttribute('pattern', '[0-9]*');
  await expect(fields.first()).toHaveAttribute('enterkeyhint', 'next');
  await fields.first().fill('007');
  await expect(fields.first()).toBeFocused();
  await fields.first().press('Enter');
  await expect(fields.nth(1)).toBeFocused();
  await expect(page.getByTestId('timer')).toHaveText('Untimed');
  await page.getByTestId('sheet-header').locator('summary').click();
  await page.getByRole('button', { name: 'Clear the sheet…' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear the sheet' }).click();
  await expect(page.getByRole('button', { name: 'Fill in untimed' })).toBeVisible();
});
