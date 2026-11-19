// AT-M1-10: at 375 x 812 and 320 x 640 there is no horizontal page scroll; answer-sheet rows measure
// ≤ 343 px wide with 44 x 44 tiles; sticky bars never cover the focused element while tabbing.

import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const PAGES = [
  '/',
  '/exams',
  '/problems?c=aime&n=1-5',
  '/p/o-0001',
  '/p/o-0003',
  '/p/o-0004',
  '/p/o-0005',
  '/exams/amc10/2023a',
  '/exams/aime/2024i',
  '/about/difficulty',
  '/about/sources',
  '/settings',
];

async function noSideScroll(page: Page, label: string) {
  const { sw, cw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  expect(sw, `${label}: scrollWidth ${sw} > clientWidth ${cw}`).toBeLessThanOrEqual(cw);
}

for (const [w, h] of [
  [375, 812],
  [320, 640],
] as const) {
  test.describe(`${w} x ${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('no horizontal page scroll on any template', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(p);
        await page.waitForLoadState('networkidle');
        await noSideScroll(page, p);
      }
    });

    test('answer sheet rows fit and tiles are 44 x 44; focus is never under a sticky bar', async ({
      page,
    }) => {
      await page.goto('/exams/amc10/2023a');
      await page.getByRole('button', { name: /Start timed exam/ }).click();
      await noSideScroll(page, 'sheet');
      const rows = await page.locator('.sheet-row').evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          const tiles = [...e.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect());
          const inner = [...e.children].reduce(
            (acc, c) => acc + (c as HTMLElement).getBoundingClientRect().width,
            0,
          );
          return { width: r.width, inner, tiles: tiles.map((t) => [t.width, t.height]) };
        }),
      );
      expect(rows).toHaveLength(25);
      for (const r of rows) {
        expect(r.width).toBeLessThanOrEqual(343);
        // UI-A-16(a): the children actually fit inside the row.
        expect(r.inner).toBeLessThanOrEqual(343);
        expect(r.tiles).toHaveLength(6);
        for (const [tw, th] of r.tiles) {
          expect(tw).toBe(44);
          expect(th).toBe(44);
        }
      }
      await page.getByTestId('sheet').locator('.sheet-row').first().locator('input').first().focus();
      // Forward through the sheet, then back up with Shift+Tab (UI-A-16(a)).
      for (let i = 0; i < 140; i++) {
        await page.keyboard.press(i < 70 ? 'Tab' : 'Shift+Tab');
        const bad = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const target = el.closest('.tile') ?? el;
          const r = target.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return null;
          if (r.bottom > window.innerHeight + 1 || r.top < -1)
            return `${el.outerHTML.slice(0, 80)} outside the viewport`;
          // Obscured = what is painted at the target's centre belongs to a sticky bar the target is not in.
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const bar = hit?.closest('.topbar, .sheet-header');
          if (bar && !bar.contains(el)) return `${el.outerHTML.slice(0, 80)} under ${bar.className}`;
          return null;
        });
        expect(bad, `tab stop ${i}`).toBeNull();
      }
    });
  });
}
