// Target sizes (§9.9 item 6; UI-A-05, UI-A-06, UI-A-16(d)): every control in <main> is at least
// 24 x 24 CSS px (WCAG 2.5.8; links inside a sentence are exempt), exam and variant links and primary
// buttons are at least 44 x 44 at phone width, and every linked curve bar has a hit area of at least
// 24 x 24 whichever bar layout is showing. The curve's table alternative carries the same links.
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
  '/about/difficulty',
  '/about/sources',
  '/settings',
];

/** Controls smaller than `min`, ignoring inline links that sit inside running text. */
async function smallTargets(page: Page, min: number) {
  return page.evaluate((m) => {
    const out: string[] = [];
    const sel =
      'main a, main button, main summary, main select, main input:not([type=radio]):not([type=checkbox]), main label.tile, main label.choice, main label.facet-option';
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue; // not rendered (hidden layout, closed details)
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      // WCAG 2.5.8 inline exception: a link in a sentence of running text.
      if (el.tagName === 'A' && cs.display === 'inline') {
        const block = el.parentElement;
        const own = (el.textContent ?? '').trim().length;
        const around = (block?.textContent ?? '').trim().length;
        if (around > own + 1) continue;
      }
      if (r.width < m - 0.5 || r.height < m - 0.5) {
        const name = el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30) ?? el.tagName;
        out.push(`${el.tagName.toLowerCase()} "${name}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return out;
  }, min);
}

for (const [w, h] of [
  [1280, 800],
  [375, 812],
] as const) {
  test.describe(`${w} x ${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every control in main is at least 24 x 24', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(p);
        await page.waitForLoadState('networkidle');
        expect(await smallTargets(page, 24), p).toEqual([]);
      }
    });

    test('linked curve bars are at least 24 x 24 and the table has the same links', async ({ page }) => {
      // The landing page no longer carries the curve (round B, RB-BRAND-03).
      for (const p of ['/about/difficulty']) {
        await page.goto(p);
        const hits = await page.locator('a.curve-link').evaluateAll((els) =>
          els
            .map((a) => a.getBoundingClientRect())
            .filter((r) => r.width > 0)
            .map((r) => [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]),
        );
        expect(hits.length, p).toBeGreaterThan(0);
        for (const [bw, bh] of hits) {
          expect(bw, `${p} bar width`).toBeGreaterThanOrEqual(24);
          expect(bh, `${p} bar height`).toBeGreaterThanOrEqual(24);
        }
        const table = page.locator('details.curve-table').first();
        await table.locator('summary').click();
        const links = table.getByTestId('curve-table-link');
        expect(await links.count()).toBeGreaterThan(0);
        for (const href of await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')))) {
          expect(href).toMatch(/^\/problems\?d=\d+(\.\d+)?-\d+(\.\d+)?$/);
        }
      }
    });

    if (w === 375) {
      test('exam and variant links and primary buttons are at least 44 x 44 on phone', async ({ page }) => {
        await page.goto('/exams');
        const links = await page.locator('main a.variant-link').evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect();
            return [r.width, r.height];
          }),
        );
        expect(links.length).toBeGreaterThan(0);
        for (const [lw, lh] of links) {
          expect(lw).toBeGreaterThanOrEqual(44);
          expect(lh).toBeGreaterThanOrEqual(44);
        }
        for (const p of ['/', '/p/o-0001', '/exams/amc10/2023a']) {
          await page.goto(p);
          await page.waitForLoadState('networkidle');
          const small = await page.locator('main .btn-primary').evaluateAll((els) =>
            els
              .map((e) => e.getBoundingClientRect())
              .filter((r) => r.width > 0 && (r.width < 44 || r.height < 44))
              .map((r) => `${r.width}x${r.height}`),
          );
          expect(small, p).toEqual([]);
        }
      });
    }
  });
}
