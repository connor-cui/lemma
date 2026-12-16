// Layout spec §8 acceptance (docs/design/layout-spec.md), in Chromium and WebKit:
// - /p at 1024×768 and 1440×900: the figure's bottom, the first choice's top and Submit are on screen.
// - /p at 390×844: Submit (in the action bar) is on screen without scrolling; after a miss the result is.
// - /p/o-0005: all five choice figures fit inside two screen heights.
// - AMC sheet at 768×1024 and 1280×800: all 25 rows are on screen at once.
// - Bank at 390 px: every row is the same height.
// - Touch targets: at least 44 px for the listed controls at 390 px.
// - No horizontal scroll from 320 to 1920 px.
import type { Page } from '@playwright/test';
import { expect, LETTERS, loadKeys, test } from './fixtures';

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  height: number;
}

async function box(page: Page, selector: string): Promise<Box> {
  const b = await page
    .locator(selector)
    .first()
    .evaluate((e) => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
    });
  return b;
}

async function onScreen(page: Page, b: Box, label: string) {
  const vh = await page.evaluate(() => window.innerHeight);
  expect(b.top, `${label} top ${b.top}`).toBeGreaterThanOrEqual(0);
  expect(b.bottom, `${label} bottom ${b.bottom} > ${vh}`).toBeLessThanOrEqual(vh + 0.5);
}

async function imagesLoaded(page: Page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0),
  );
}

for (const [w, h] of [
  [1024, 768],
  [1280, 800],
  [1440, 900],
] as const) {
  test.describe(`/p at ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    for (const slug of ['o-0001', 'o-0004']) {
      test(`${slug}: figure, first choice and Submit are all on screen`, async ({ page }) => {
        await page.goto(`/p/${slug}`);
        await imagesLoaded(page);
        await onScreen(page, await box(page, '.statement [data-testid="diagram-plate"]'), 'figure');
        await onScreen(page, await box(page, '.choices li'), 'first choice');
        // The whole statement, including the question after the figure (VA-03).
        await onScreen(page, await box(page, '.statement > :last-child'), 'last line of the statement');
        const submit = page.getByRole('button', { name: 'Submit', exact: true });
        await expect(submit).toBeInViewport({ ratio: 1 });
        // Density review DEN-02/DEN-06: one template for every problem. The choices follow the statement
        // text directly; the figure sits beside the text, not between the text and the answer.
        const lastLine = await box(page, '.statement > p:last-of-type');
        const choice = await box(page, '.choices li');
        expect(choice.top).toBeGreaterThanOrEqual(lastLine.bottom - 1);
        expect(choice.top - lastLine.bottom).toBeLessThan(120);
        const fig = await box(page, '.statement [data-testid="diagram-plate"]');
        expect(fig.left).toBeGreaterThanOrEqual(lastLine.right);
        // No bottom bar on desktop: the bar is not sticky.
        const pos = await page.locator('.answer-bar').evaluate((e) => getComputedStyle(e).position);
        expect(pos).not.toBe('sticky');
      });
    }
  });
}

test.describe('/p at 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const slug of ['o-0001', 'o-0004', 'o-0005']) {
    test(`${slug}: Submit is in the bottom bar and on screen without scrolling`, async ({ page }) => {
      await page.goto(`/p/${slug}`);
      const submit = page.getByRole('button', { name: 'Submit', exact: true });
      await expect(submit).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const bar = await box(page, '.answer-bar');
      const vh = await page.evaluate(() => window.innerHeight);
      // Sticky at bottom: 0, so the bar is on the bottom edge whenever the content above it is taller than
      // the screen. When it all fits (o-0004 since figures are capped on phones), the bar stays where the
      // page puts it, wholly on screen, and has nothing to stick to.
      const inFlowBottom = await page.locator('.answer-bar').evaluate((e) => {
        const el = e as HTMLElement;
        el.style.position = 'static';
        const b = el.getBoundingClientRect().bottom;
        el.style.position = '';
        return b;
      });
      if (inFlowBottom >= vh) {
        expect(Math.abs(bar.bottom - vh), 'the bar sits on the bottom edge').toBeLessThanOrEqual(1);
      } else {
        expect(Math.abs(bar.bottom - inFlowBottom), 'the bar sits where the page ends').toBeLessThanOrEqual(
          1,
        );
      }
      expect(bar.height).toBeGreaterThanOrEqual(56);
      // "Choose an answer" brings the choices into view and focuses the first one.
      await page.getByTestId('choose-answer').click();
      await expect(page.locator('fieldset.answer-inputs input').first()).toBeFocused();
      await page.locator('fieldset.answer-inputs input').first().check();
      await expect(page.getByTestId('selected')).toHaveText('(A) selected');
    });
  }

  test('after a miss the result line is on screen, with Submit beside it for the retry', async ({ page }) => {
    const { KEYS } = loadKeys();
    const answer = KEYS['o-0001']?.answer ?? 'A';
    const wrong = LETTERS.find((l) => l !== answer) ?? 'A';
    await page.goto('/p/o-0001');
    await page.getByRole('radio', { name: new RegExp(`^\\(${wrong}\\)`) }).check();
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    const result = page.getByTestId('result');
    await expect(result).toHaveText(/Not \([A-E]\)\./);
    await expect(result).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeInViewport({ ratio: 1 });
    // The bar never covers the focused control.
    const covered = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit
        ? !el.contains(hit) && !hit.contains(el) && hit.closest('.answer-bar') !== el.closest('.answer-bar')
        : false;
    });
    expect(covered).toBe(false);
  });

  test('Hint is never next to Submit', async ({ page }) => {
    await page.goto('/p/o-0001');
    const row = page.getByTestId('answer-actions');
    await expect(row.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Hint' })).toHaveCount(0);
  });
});

for (const [w, h] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
] as const) {
  test(`/p/o-0005 at ${w}×${h}: all five choice figures fit inside two screen heights`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/p/o-0005');
    await imagesLoaded(page);
    const span = await page.locator('.choices li').evaluateAll((els) => {
      const rs = els.map((e) => e.getBoundingClientRect());
      return {
        n: rs.length,
        height: Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top)),
      };
    });
    expect(span.n).toBe(5);
    expect(span.height).toBeLessThanOrEqual(2 * h);
  });
}

for (const [w, h] of [
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const) {
  test(`AMC sheet at ${w}×${h}: all 25 rows are on screen at once, in two columns`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/exams/amc10/2023a');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    await page.locator('.sheet-rows').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    const rows = await page.locator('.sheet-row').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { n: Number((e as HTMLElement).dataset.n), top: r.top, bottom: r.bottom, left: r.left };
      }),
    );
    expect(rows).toHaveLength(25);
    const vh = await page.evaluate(() => window.innerHeight);
    // Below the sticky top bar and sheet header, and above the bottom edge.
    const header = await box(page, '[data-testid="sheet-header"]');
    for (const r of rows) {
      expect(r.top, `row ${r.n}`).toBeGreaterThanOrEqual(header.bottom - 1);
      expect(r.bottom, `row ${r.n}`).toBeLessThanOrEqual(vh + 0.5);
    }
    // As on paper: 1–13 down the left, 14–25 down the right.
    const left = rows.filter((r) => r.n <= 13).map((r) => r.left);
    const right = rows.filter((r) => r.n >= 14).map((r) => r.left);
    expect(Math.max(...left)).toBeLessThan(Math.min(...right));
  });
}

// Round B (LB-01): the AIME sheet is two columns (1–8 | 9–15) from the same 584 px container as AMC, and
// all 15 rows are on screen at once while running. (Was "AIME sheet stays one column".)
for (const [w, h] of [
  [1024, 768],
  [1280, 800],
] as const) {
  test(`AIME sheet at ${w}×${h}: two columns, all 15 rows on screen, fields apart`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/exams/aime/2024i');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    await page.locator('.sheet-rows').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    const rows = await page.locator('.sheet-row').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        const f = (e.querySelector('input') as HTMLElement).getBoundingClientRect();
        return {
          n: Number((e as HTMLElement).dataset.n),
          top: r.top,
          bottom: r.bottom,
          left: r.left,
          fTop: f.top,
          fBottom: f.bottom,
        };
      }),
    );
    expect(rows).toHaveLength(15);
    const vh = await page.evaluate(() => window.innerHeight);
    const header = await box(page, '[data-testid="sheet-header"]');
    for (const r of rows) {
      expect(r.top, `row ${r.n}`).toBeGreaterThanOrEqual(header.bottom - 1);
      expect(r.bottom, `row ${r.n}`).toBeLessThanOrEqual(vh + 0.5);
    }
    const left = rows.filter((r) => r.n <= 8).map((r) => r.left);
    const right = rows.filter((r) => r.n >= 9).map((r) => r.left);
    expect(Math.max(...left)).toBeLessThan(Math.min(...right));
    // Stacked fields never touch.
    for (let i = 1; i < 8; i++)
      expect((rows[i]?.fTop ?? 0) - (rows[i - 1]?.fBottom ?? 0)).toBeGreaterThanOrEqual(4);
  });
}

test('bank at 390 px: every row is the same height', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/problems');
  await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
  const heights = await page
    .locator('[data-testid="problem-rows"] .problem-row')
    .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
  expect(heights.length).toBeGreaterThan(10);
  expect(new Set(heights)).toEqual(new Set([72]));
});

test('touch targets at 390 px: the listed controls are at least 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const small: string[] = [];
  const check = async (sel: string, label: string) => {
    const sizes = await page.locator(sel).evaluateAll((els) =>
      els
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { w: r.width, h: r.height, t: (e.textContent ?? '').trim().slice(0, 30) };
        })
        .filter((s) => s.w > 0 && s.h > 0),
    );
    expect(sizes.length, `${label}: found`).toBeGreaterThan(0);
    for (const s of sizes)
      if (s.h < 43.5) small.push(`${label} "${s.t}" ${Math.round(s.w)}×${Math.round(s.h)}`);
  };
  await page.goto('/p/o-0001');
  await check('.breadcrumb a', 'breadcrumb');
  await check('button.plate-zoom', 'Enlarge');
  await check('[data-focus="reveal-trigger"]', 'Show answer without trying');
  await check('main summary', 'toggle');
  await check('.footer a', 'footer link');
  await page.goto('/p/o-0005');
  await check('button.plate-zoom', 'Enlarge (choice)');
  await page.goto('/exams/amc10/2023a');
  await check('.breadcrumb a', 'breadcrumb');
  await check('main summary', 'toggle');
  await check('.rs-line a', 'reading source');
  await page.goto('/offline');
  await check('main a', 'offline link');
  expect(small).toEqual([]);
});

test('no horizontal scroll from 320 to 1920 px', async ({ page }) => {
  const pages = [
    '/',
    '/exams',
    '/problems',
    '/p/o-0001',
    '/p/o-0003',
    '/p/o-0005',
    '/exams/amc10/2023a',
    '/exams/aime/2024i',
    '/settings',
    '/about/difficulty',
  ];
  for (const w of [320, 360, 390, 430, 640, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const p of pages) {
      await page.goto(p);
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw, `${p} at ${w}`).toBeLessThanOrEqual(cw);
    }
  }
});

test('phone landscape (height < 480) keeps one pane', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 460 });
  await page.goto('/p/o-0001');
  const main = await box(page, '.problem-main');
  const choice = await box(page, '.choices li');
  expect(choice.top).toBeGreaterThanOrEqual(main.bottom - 1);
});

for (const [w, h] of [
  [320, 640],
  [360, 780],
  [390, 844],
] as const) {
  test.describe(`round A at ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('the action bar is one 56 px row in every state (VA-01), and the retry is live at once', async ({
      page,
    }) => {
      const { KEYS } = loadKeys();
      const answer = KEYS['o-0001']?.answer ?? 'A';
      const wrong = LETTERS.filter((l) => l !== answer);
      await page.goto('/p/o-0001');
      const bar = page.locator('.answer-bar');
      const height = async (state: string) => {
        const h = await bar.evaluate((e) => e.getBoundingClientRect().height);
        expect(h, state).toBeLessThanOrEqual(56.5);
      };
      await height('unanswered');
      await page.getByRole('radio', { name: new RegExp(`^\\(${wrong[0]}\\)`) }).check();
      await height('selected');
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
      await height('miss');
      await expect(page.locator('.field-error')).toHaveCount(0);
      await expect(page.getByTestId('retry-note')).toBeVisible();
      // A tap within 500 ms of the grade is taken as the second tap of a double tap (VB-01).
      await page.waitForTimeout(500);
      await height('retry');
      await page.getByRole('radio', { name: new RegExp(`^\\(${wrong[1]}\\)`) }).check();
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.getByTestId('answer')).toBeVisible();
      await height('resolved');
    });

    test('focus after Submit, H and Show our solution lands on the next thing (TA-04)', async ({ page }) => {
      const { KEYS } = loadKeys();
      const answer = KEYS['o-0001']?.answer ?? 'A';
      const wrong = LETTERS.find((l) => l !== answer) ?? 'A';
      await page.goto('/p/o-0001');
      const radio = page.getByRole('radio', { name: new RegExp(`^\\(${wrong}\\)`) });
      await radio.check();
      await radio.focus();
      await page.keyboard.press('h');
      await expect(page.locator('[data-focus="hint-1"]')).toBeFocused();
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
      await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeFocused();
      await page.getByRole('button', { name: 'Show answer', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Show the answer' })).toBeFocused();
      await page.getByRole('button', { name: 'Show the answer' }).click();
      await expect(page.getByTestId('result')).toBeFocused();
      await page.getByRole('button', { name: 'Show our solution' }).click();
      await expect(page.getByTestId('solution')).toBeFocused();
    });
  });
}

for (const [w, h] of [
  [1024, 768],
  [1280, 800],
  [1440, 900],
] as const) {
  test(`resolved at ${w}×${h}: the result is on screen; the solution reads in the main column (VA-05, VB-04, VB-05)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/p/o-0003');
    await page.getByRole('button', { name: 'Show answer without trying' }).click();
    await page.getByRole('button', { name: 'Show the answer' }).click();
    const show = page.getByRole('button', { name: 'Show our solution' });
    // One template for every problem (density DEN-06): the result and the next step follow the choices,
    // in the reading column; the result line is on screen.
    await expect(page.getByTestId('result')).toBeInViewport();
    const main = await box(page, '.problem-main');
    await show.scrollIntoViewIfNeeded();
    const showBox = await show.evaluate((e) => e.getBoundingClientRect().left);
    expect(showBox).toBeGreaterThanOrEqual(main.left - 1);
    expect(showBox).toBeLessThan(main.right);
    await show.click();
    const sol = page.getByTestId('solution');
    await expect(sol).toBeVisible();
    const r = await sol.evaluate((e) => {
      const b = e.getBoundingClientRect();
      return { left: b.left, right: b.right };
    });
    expect(r.left).toBeGreaterThanOrEqual(main.left - 1);
    expect(r.right, 'the solution stays in the main column').toBeLessThanOrEqual(main.right + 1);
    const scrolls = await sol.evaluate((e) => {
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight) return true;
      }
      return false;
    });
    expect(scrolls).toBe(false);
  });
}

for (const [w, h] of [
  [1024, 768],
  [1280, 800],
] as const) {
  test(`/p/o-0005 at ${w}×${h}: figure choices sit under the statement at 160 px or more (VA-06)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/p/o-0005');
    await imagesLoaded(page);
    const widths = await page
      .locator('.choices-figures [data-testid="diagram-plate"] img')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    expect(widths).toHaveLength(5);
    for (const x of widths) expect(x).toBeGreaterThanOrEqual(160);
    const main = await box(page, '.problem-main');
    const choices = await box(page, '.choices-figures');
    expect(choices.left).toBe(main.left);
    expect(choices.top).toBeGreaterThanOrEqual(main.bottom - 1);
    await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeInViewport({ ratio: 1 });
  });
}

test('TB-03: before hydration Submit is disabled and a click never submits the page natively', async ({
  page,
  context,
}) => {
  await context.route(/\/_astro\/.*\.js$/, async (r) => {
    await new Promise((res) => setTimeout(res, 500));
    await r.continue();
  });
  await page.goto('/p/o-0004', { waitUntil: 'commit' });
  const submit = page.getByRole('button', { name: 'Submit', exact: true });
  await submit.waitFor();
  await expect(submit).toBeDisabled();
  await page.getByRole('radio').nth(1).check();
  await submit.click({ force: true });
  // Still the same page (no ?answer= GET), and the choice is kept.
  expect(page.url()).not.toContain('?');
  await expect(submit).toBeEnabled();
  expect(page.url()).not.toContain('?');
  await expect(page.getByRole('radio').nth(1)).toBeChecked();
  await expect(page.getByTestId('selected')).toHaveText('(B) selected');
  await submit.click();
  await expect(page.getByTestId('result')).not.toBeEmpty();
});

test('VB-01: a double tap on Submit after a wrong choice leaves the card in its retry', async ({ page }) => {
  const { KEYS } = loadKeys();
  const answer = KEYS['o-0001']?.answer ?? 'A';
  const wrong = LETTERS.find((l) => l !== answer) ?? 'A';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/p/o-0001');
  await page.getByRole('radio', { name: new RegExp(`^\\(${wrong}\\)`) }).check();
  await page.getByRole('button', { name: 'Submit', exact: true }).dblclick();
  await expect(page.getByTestId('result')).toHaveText(/Not \([A-E]\)\./);
  await page.waitForTimeout(600);
  await expect(page.getByTestId('answer')).toHaveCount(0);
  await expect(page.getByTestId('result')).toHaveText(/One try left\./);
  await expect(page.getByTestId('retry-note')).toBeVisible();
  // Show answer is not in the bar, and it asks first.
  await expect(page.getByTestId('answer-actions').getByRole('button', { name: 'Show answer' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Show answer', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Confirm showing the answer' })).toBeVisible();
});

for (const [w, h] of [
  [360, 780],
  [768, 1024],
  [844, 390],
] as const) {
  test(`VB-02: the action bar doesn't jump after a miss or a new pick at ${w}×${h}`, async ({ page }) => {
    const { KEYS } = loadKeys();
    const answer = KEYS['o-0001']?.answer ?? 'A';
    const wrong = LETTERS.find((l) => l !== answer) ?? 'A';
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/p/o-0001');
    await page.getByRole('radio', { name: new RegExp(`^\\(${wrong}\\)`) }).check();
    const barTop = () =>
      page.locator('.answer-bar').evaluate((e) => Math.round(e.getBoundingClientRect().top));
    // Tapped where the button is drawn, as a finger would: Playwright's click() first scrolls the target
    // into view itself, which would move the page for its own reasons.
    const tap = async (name: string) => {
      const b = await page.getByRole('button', { name, exact: true }).boundingBox();
      if (!b) throw new Error(`${name} not drawn`);
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    };
    const before = await barTop();
    await tap('Submit');
    await expect(page.getByTestId('retry-note')).toBeVisible();
    expect(await barTop()).toBe(before);
    await page.waitForTimeout(300);
    expect(Math.abs((await barTop()) - before)).toBeLessThanOrEqual(1);
  });
}

test('WB-02: arrow keys keep the chosen choice visible above the bar, with a focus ring', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/p/o-0001');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeEnabled();
  const radios = page.locator('fieldset.answer-inputs input');
  await radios.first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(radios.nth(2)).toBeChecked();
  const m = await radios.nth(2).evaluate((e) => {
    const tile = e.closest('.choice') as HTMLElement;
    const r = tile.getBoundingClientRect();
    const bar = document.querySelector('.answer-bar') as HTMLElement;
    return {
      bottom: r.bottom,
      barTop: bar.getBoundingClientRect().top,
      outline: getComputedStyle(tile).outlineStyle,
    };
  });
  expect(m.bottom).toBeLessThanOrEqual(m.barTop + 1);
  expect(m.outline).not.toBe('none');
});

test('WB-04: on the AMC sheet the arrow key from an unanswered row selects A', async ({ page }) => {
  await page.goto('/exams/amc10/2023a');
  await page.getByRole('button', { name: 'Fill in untimed' }).click();
  const row = page.getByRole('radiogroup', { name: 'Problem 2', exact: true });
  await row.getByRole('radio', { name: 'Blank' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(row.getByRole('radio', { name: 'A', exact: true })).toBeChecked();
  await expect(page.getByTestId('answered-count')).toContainText('1/25');
});
