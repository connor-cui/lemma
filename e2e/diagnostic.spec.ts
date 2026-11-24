// The diagnostic (docs/m2/diagnostic.md) on the synthetic fixtures: a baseline built from the fixture
// pool (AMC 10 Z and AIME Z, tagged in fixtures/content/topics.json), answered right, wrong and "I don't
// know" by keys and fields, kept across a reload, graded in one call, then the results page sections, a
// retry in place (kept as "Fixed on retry" across a reload), the progress page, and a retest that leaves
// out every problem already seen. Also: the running test fits the window with the page head hidden and
// Submit opens on one click (DQ-02, DQ-04), an AIME field keeps what was typed (DQ-05), and a second
// tab on a submitted test stops (DQ-01).
import type { Page } from '@playwright/test';
import { expect, loadKeys, test, wrongLetter } from './fixtures';

async function q(page: Page) {
  const s = page.getByTestId('diag-question');
  await expect(s).toHaveAttribute('data-ready', 'true');
  return (await s.getAttribute('data-id')) ?? '';
}

test('baseline: take it, reload mid-way, submit, review, retry, progress, then a retest', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const { KEYS } = loadKeys();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/diagnostic');
  await expect(page.getByTestId('diag-start')).toContainText('Take the diagnostic');
  await page.getByTestId('diag-untimed').check();
  await page.getByTestId('diag-begin').click();
  await expect(page.getByTestId('diag-exam')).toBeVisible();
  await expect(page.getByTestId('timer')).toHaveText('Untimed');
  const n = await page.getByTestId('diag-rail').locator('.sheet-tile').count();
  expect(n).toBeGreaterThanOrEqual(20);

  const seen: string[] = [];
  const plan: ('right' | 'wrong' | 'idk')[] = [];
  for (let i = 0; i < n; i++) {
    const id = await q(page);
    seen.push(id);
    const key = KEYS[id];
    expect(key, id).toBeTruthy();
    const kind = i % 5 === 4 ? 'idk' : i % 4 === 1 ? 'wrong' : 'right';
    plan.push(kind);
    if (kind === 'idk') await page.getByTestId('diag-idk').click();
    else if (key?.format === 'mc5') {
      const letter = kind === 'right' ? key.answer : wrongLetter(key.answer);
      await page.getByTestId('q-title').focus();
      await page.keyboard.press(letter);
      await expect(page.getByTestId('q-state')).toContainText(`(${letter})`);
    } else {
      const v = kind === 'right' ? String(Number(key?.answer)) : String((Number(key?.answer) + 1) % 1000);
      await page.getByTestId('diag-question').locator('input[type="text"]').fill(v);
      await expect(page.getByTestId('q-state')).toContainText(v);
    }
    if (i === 3) {
      await page.getByTestId('q-flag').click();
      await expect(page.getByTestId('q-flag')).toHaveAttribute('aria-pressed', 'true');
      // A reload comes back to the same question with its answer and flag.
      await page.waitForTimeout(400);
      await page.reload();
      await expect(page.getByTestId('diag-exam')).toBeVisible();
      expect(await q(page)).toBe(id);
      await expect(page.getByTestId('q-flag')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByTestId('q-state')).not.toContainText('Blank');
    }
    if (i < n - 1) await page.getByTestId('q-next').click();
  }
  // Nothing is graded or revealed during the test.
  await expect(page.locator('.choice-mark.is-correct, [data-testid="answer-result"]')).toHaveCount(0);

  await page.getByTestId('diag-submit').click();
  await expect(page.getByTestId('diag-confirm-text')).toContainText('1 flagged');
  await page.getByTestId('diag-confirm').click();
  await expect(page.getByTestId('diag-results')).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/diagnostic\?r=/);

  const right = plan.filter((p) => p === 'right').length;
  const skipped = plan.filter((p) => p === 'idk').length;
  await expect(page.getByTestId('diag-counts')).toContainText(`${right} of ${n} right`);
  await expect(page.getByTestId('diag-counts')).toContainText(`${skipped} skipped`);
  await expect(page.getByTestId('diag-counts')).toContainText('points');
  await expect(page.getByTestId('diag-level')).toContainText("You're solving");
  await expect(page.getByTestId('diag-level')).toBeFocused();
  await expect(page.getByTestId('diag-rating')).toContainText(/Rating \d+\.\d likely \d+\.\d–\d+\.\d/);
  await expect(page.getByTestId('diag-bands')).toContainText('Easy');
  await expect(page.getByTestId('diag-milestone')).toContainText('How this was scored');
  await expect(page.getByTestId('diag-subjects').locator('li')).toHaveCount(4);
  // No "Not enough evidence yet" chips any more (review M3).
  await expect(page.getByTestId('diag-subjects')).not.toContainText('Not enough evidence');
  await expect(page.getByTestId('diag-work').getByRole('link').first()).toHaveAttribute(
    'href',
    /\/shuffle\?c=.*&d=/,
  );
  await expect(page.getByTestId('diag-ladder').locator('tbody tr')).toHaveCount(n);
  const misses = page.getByTestId('diag-miss');
  await expect(misses).toHaveCount(n - right);

  // Try a miss again in place, and get it right.
  const first = misses.first();
  await first.locator('summary').click();
  const missId = (await first.locator('.diag-miss-src a').getAttribute('href'))?.replace('/p/', '') ?? '';
  const key = KEYS[missId];
  expect(key, missId).toBeTruthy();
  await expect(first.locator('form, .answer-panel').first()).toBeVisible();
  if (key?.format === 'mc5') {
    await first.locator(`input[type="radio"][value="${key.answer}"]`).check({ force: true });
  } else {
    await first.locator('input[type="text"]').fill(String(Number(key?.answer)));
  }
  await first.getByRole('button', { name: /^Submit/ }).click();
  await expect(first).toContainText(/Correct/);
  // The review records it, still shows what was answered on the test, and offers the next miss.
  await expect(first.getByTestId('diag-miss-status')).toContainText('Fixed on retry');
  await expect(first.getByTestId('diag-miss-was')).toContainText('On the test you');
  await expect(page.getByTestId('diag-review-count')).toContainText(`1 of ${n - right} reviewed · 1 fixed`);
  if (n - right > 1) {
    await first.getByTestId('diag-next-miss').click();
    // One row open at a time.
    await expect(page.locator('.diag-miss details[open]')).toHaveCount(1);
    await expect(first.locator('details')).not.toHaveAttribute('open', '');
  }

  // The reload shows the same results, with the review progress kept.
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByTestId('diag-results')).toBeVisible();
  await expect(page.getByTestId('diag-review-count')).toContainText('1 fixed');

  // Progress lists it: one test, so its range bar and the next step instead of a chart.
  await page.goto('/progress');
  await expect(page.getByTestId('prog-one')).toBeVisible();
  await expect(page.getByTestId('prog-next')).toContainText('retest after about');
  await expect(page.getByTestId('prog-list').locator('li')).toHaveCount(1);

  // A retest: new problems only (the fixture pool is small, so it is shorter than 25 here).
  await page.goto('/diagnostic');
  await expect(page.getByTestId('diag-start')).toContainText('Take a retest');
  await expect(page.getByTestId('diag-soon')).toBeVisible();
  await page.getByTestId('diag-untimed').check();
  await page.getByTestId('diag-begin').click();
  await expect(page.getByTestId('diag-exam')).toBeVisible();
  await expect(page.getByTestId('sheet-header')).toContainText('Retest 1');
  expect(seen).not.toContain(await q(page));
});

test('the running test fits the window, keeps AIME input as typed, and Submit opens on one click', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/diagnostic');
  await page.getByTestId('diag-untimed').check();
  await page.getByTestId('diag-begin').click();
  await expect(page.getByTestId('diag-exam')).toBeVisible();
  await q(page);
  // The page H1 leaves the screen while the test runs (kept for assistive tech).
  const head = await page.locator('.diag-head').boundingBox();
  expect(head?.height ?? 0).toBeLessThanOrEqual(1);
  for (const [w, h] of [
    [1280, 800],
    [1024, 768],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.scrollTo(0, 0));
    const foot = await page.locator('.split-q .q-foot').boundingBox();
    expect(foot, `${w}x${h}`).not.toBeNull();
    // "I don't know", Next and the state line are on screen without scrolling the window.
    const idk = await page.getByTestId('diag-idk').boundingBox();
    expect((idk?.y ?? 9999) + (idk?.height ?? 0), `${w}x${h}`).toBeLessThanOrEqual(h);
    const rail = await page.getByTestId('diag-rail').boundingBox();
    expect((rail?.y ?? 9999) + (rail?.height ?? 0), `${w}x${h}`).toBeLessThanOrEqual(h + 1);
  }

  // The last question is an AIME item: its field keeps "12.5" and says it isn't a whole number.
  const tiles = page.getByTestId('diag-rail').locator('.sheet-tile');
  const n = await tiles.count();
  await page.getByTestId('diag-rail').getByTestId(`diag-tile-${n}`).click();
  await q(page);
  const field = page.getByTestId('diag-question').locator('input[type="text"]');
  await expect(field).toHaveCount(1);
  await field.fill('12.5');
  await expect(field).toHaveValue('12.5');
  await expect(page.getByTestId('q-state')).toContainText('Not a whole number');
  await expect(page.getByTestId('diag-question').locator('[data-field-error]')).toBeVisible();
  // Away and back: the text stays as typed.
  await page.getByTestId('diag-rail').getByTestId('diag-tile-1').click();
  await page.getByTestId('diag-rail').getByTestId(`diag-tile-${n}`).click();
  await expect(field).toHaveValue('12.5');
  await field.fill('125');
  await expect(page.getByTestId('q-state')).toContainText('Your answer: 125');
  await field.focus();

  // 800 × 600, focus still in the field, scrolled halfway: one click on Submit opens the dialog (DQ-04).
  await page.setViewportSize({ width: 800, height: 600 });
  await page.evaluate(() => window.scrollTo(0, (document.scrollingElement?.scrollHeight ?? 0) / 2));
  const btn = await page.getByTestId('diag-submit').boundingBox();
  expect(btn).not.toBeNull();
  await page.mouse.click((btn?.x ?? 0) + (btn?.width ?? 0) / 2, (btn?.y ?? 0) + (btn?.height ?? 0) / 2);
  await expect(page.locator('#diag-submit-h')).toBeVisible();
});

test('a second tab on a submitted test stops instead of overwriting the result', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/diagnostic');
  await page.getByTestId('diag-untimed').check();
  await page.getByTestId('diag-begin').click();
  await expect(page.getByTestId('diag-exam')).toBeVisible();
  await q(page);
  await page.waitForTimeout(400);

  const other = await page.context().newPage();
  await other.setViewportSize({ width: 1280, height: 900 });
  await other.goto('/diagnostic');
  await expect(other.getByTestId('diag-exam')).toBeVisible();

  await page.getByTestId('diag-idk').click();
  await page.getByTestId('diag-submit').click();
  await page.getByTestId('diag-confirm').click();
  await expect(page.getByTestId('diag-results')).toBeVisible({ timeout: 30_000 });

  // The other tab is told at once, and offers the results instead of the test.
  await expect(other.getByTestId('diag-stale')).toBeVisible({ timeout: 10_000 });
  await expect(other.getByTestId('diag-stale')).toContainText('submitted in another tab');
  await other.getByRole('link', { name: 'See the results' }).click();
  await expect(other.getByTestId('diag-results')).toBeVisible();
  await expect(other.getByTestId('diag-counts')).toContainText(' 0 wrong');
  await other.close();
});

test('a results part that fails to download says so and retries, never spins', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/diagnostic');
  await page.getByTestId('diag-untimed').check();
  await page.getByTestId('diag-begin').click();
  await expect(page.getByTestId('diag-exam')).toBeVisible();
  await q(page);
  await page.getByTestId('diag-idk').click();
  await page.getByTestId('diag-submit').click();
  await page.getByTestId('diag-confirm').click();
  await expect(page.getByTestId('diag-results')).toBeVisible({ timeout: 30_000 });

  // As during a deploy's rollout: the results chunk 404s on the next load.
  const chunk = /\/_astro\/Results\.[\w-]+\.js/;
  await page.route(chunk, (r) => r.fulfill({ status: 404, body: 'Not found' }));
  await page.reload();
  await expect(page.getByTestId('diag-part-failed')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('diag-part-failed')).toContainText('saved on this device');

  await page.unroute(chunk);
  await page.getByTestId('diag-part-failed').getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('diag-results')).toBeVisible({ timeout: 15_000 });
});

test('the pool and the page carry no answers', async ({ page, request }) => {
  await page.goto('/diagnostic');
  const html = await page.content();
  expect(html).not.toMatch(/"answer"\s*:/);
  const href = await page.evaluate(() => {
    const el = document.querySelector('astro-island[component-url*="Diagnostic"]');
    return el?.getAttribute('props') ?? '';
  });
  const base = /idxBase":\[0,"([^"]+)"/.exec(href)?.[1] ?? '';
  expect(base).toMatch(/^\/idx\/v/);
  const pool = await (await request.get(`${base}diagnostic.json`)).text();
  expect(pool.length).toBeGreaterThan(10);
  expect(pool).not.toMatch(/answer|solution/i);
});
