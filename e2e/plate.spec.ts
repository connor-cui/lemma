// AT-M1-18 and the round-A diagram contract (CONTRACTS rules 3–5):
// - C20 runs here, not in the content gate (DIA-A-04): every published problem page with diagrams
//   (read from problems.json), every plate on it, and every opened zoom plate, in dark theme, must
//   show the light --plate (#FBFAF7) at the plate corners, and the figure's own pixels must match the
//   light-theme rendering (runC20Figure).
// - Image width rule (DIA-A-01): the image is min(column − PLATE_CHROME_PX, 2 × natural width) at
//   1280 px and at 375 px. From 640 px a statement figure is also capped in height (layout spec §2,
//   --fig-cap = min(60vh, 26rem)), which adds the term cap × W/H; at 375 px the cap is off and the rule
//   is exactly the contract's (C19's 343 px column).
// - The zoom view enlarges every figure at both widths (DIA-A-09, DIA-B-02): the zoomed image is
//   max(2W, 1.5 × inline, the width where the smallest label reaches 11 px), so it is always wider than
//   the inline image and its smallest label (measured from the SVG with inspectSvg) is at least 11 px.
// - Choice figures are checked against the width the choice really offers (DIA-B-09), not the
//   shrink-to-fit .choice-body.
// - Zoom opens and returns focus; C19 warns on the small-label fixture and that page says so.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { isRaster } from '../apps/web/src/lib/figure';
import { runC20, runC20Figure } from '../packages/render/src/checks/diagrams';
import { PLATE_CHROME_PX } from '../packages/render/src/limits';
import { inspectSvg } from '../packages/render/src/svg';
import { expect, ROOT, test, WEB } from './fixtures';

interface Diagram {
  n: number;
  role: string;
  width: number;
  url: string;
}
const PROBLEMS = JSON.parse(readFileSync(join(WEB, 'src/data/generated/problems.json'), 'utf8')) as {
  slug: string;
  diagrams: Diagram[];
}[];
const WITH_DIAGRAMS = PROBLEMS.filter((p) => p.diagrams.length > 0);

/**
 * Smallest visible label at natural size (CSS px), measured from the published SVG; null if none. M2
 * raster figures (PNG, GIF, JPEG) have pixel labels that can't be measured (label_px_natural null).
 */
function labelPx(url: string): number | null {
  if (!url.endsWith('.svg')) return null;
  const svg = readFileSync(join(WEB, 'public', url), 'utf8');
  return inspectSvg(svg).labelPxMin;
}

async function imagesLoaded(page: Page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0),
  );
}

async function rectOf(el: Locator) {
  return el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
}

test.describe('dark theme (C20 on every diagram page)', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1280, height: 800 } });

  test('the fixture has diagram pages to check', () => {
    expect(WITH_DIAGRAMS.length).toBeGreaterThan(0);
  });

  for (const p of WITH_DIAGRAMS) {
    test(`${p.slug}: every plate and every zoom plate pass C20`, async ({ page }, testInfo) => {
      await page.goto(`/p/${p.slug}`);
      await imagesLoaded(page);
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg).toBe('rgb(21, 22, 26)');
      const dpr = await page.evaluate(() => window.devicePixelRatio);
      const plates = page.locator('[data-testid="diagram-plate"]');
      // Every published diagram (statement and choice roles) is on the page.
      await expect(plates).toHaveCount(p.diagrams.length);
      for (let i = 0; i < p.diagrams.length; i++) {
        const plate = plates.nth(i);
        await plate.scrollIntoViewIfNeeded();
        const rect = await rectOf(plate);
        const imgRect = await rectOf(plate.locator('img'));
        const dark = await page.screenshot();
        await testInfo.attach(`${p.slug}-plate-${i}-dark.png`, { body: dark, contentType: 'image/png' });
        const res = runC20(new Uint8Array(dark), rect, { devicePixelRatio: dpr, record: p.slug });
        expect(res.result, `${p.slug} plate ${i}: ${res.message}`).toBe('pass');
        // The figure itself is identical in both themes (no inversion, filter or dark background).
        await page.emulateMedia({ colorScheme: 'light' });
        const light = await page.screenshot();
        await page.emulateMedia({ colorScheme: 'dark' });
        const fig = runC20Figure(new Uint8Array(light), new Uint8Array(dark), imgRect, {
          devicePixelRatio: dpr,
          record: p.slug,
        });
        expect(fig.result, `${p.slug} plate ${i}: ${fig.message}`).toBe('pass');
      }

      const openers = page.locator('button[data-zoom-open]');
      await expect(openers).toHaveCount(p.diagrams.length);
      for (let i = 0; i < p.diagrams.length; i++) {
        await openers.nth(i).click();
        const dialog = page.locator('dialog[open]');
        await expect(dialog).toBeVisible();
        const zoom = dialog.getByTestId('zoom-plate');
        await expect(zoom.locator('img')).toBeVisible();
        const rect = await rectOf(zoom);
        const png = await page.screenshot();
        await testInfo.attach(`${p.slug}-zoom-${i}-dark.png`, { body: png, contentType: 'image/png' });
        const res = runC20(new Uint8Array(png), rect, { devicePixelRatio: dpr, record: `${p.slug} zoom` });
        expect(res.result, `${p.slug} zoom ${i}: ${res.message}`).toBe('pass');
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);
      }
    });
  }
});

for (const [w, h] of [
  [1280, 800],
  [375, 812],
] as const) {
  test.describe(`image width rule at ${w} px`, () => {
    test.use({ viewport: { width: w, height: h } });

    for (const p of WITH_DIAGRAMS) {
      test(`${p.slug}: image = min(column − ${PLATE_CHROME_PX}, 2 × natural)`, async ({ page }) => {
        await page.goto(`/p/${p.slug}`);
        await imagesLoaded(page);
        const plates = await page.locator('[data-testid="diagram-plate"]').evaluateAll((els) =>
          els.map((el) => {
            const img = el.querySelector('img') as HTMLImageElement;
            const label = el.closest('label.choice') as HTMLElement | null;
            let column: number;
            // The statement height cap, resolved to px (Infinity when off). Phones have one too since
            // design batch 3 (--fig-cap: min(40svh, 18rem)).
            let capWidth = Number.POSITIVE_INFINITY;
            if (label && getComputedStyle(label).flexDirection === 'column') {
              // A figure-choice tile (layout spec §2): the letter sits above the figure, so the figure
              // may use the label's whole content box.
              const cs = getComputedStyle(label);
              column =
                label.getBoundingClientRect().width -
                Number.parseFloat(cs.paddingLeft) -
                Number.parseFloat(cs.paddingRight) -
                Number.parseFloat(cs.borderLeftWidth) -
                Number.parseFloat(cs.borderRightWidth);
            } else if (label) {
              // A choice figure may use the label's content box minus the letter tile, the gap after
              // it and the (empty before answering) mark: what the choice really offers (DIA-B-09).
              const cs = getComputedStyle(label);
              const letter = label.querySelector('.choice-letter') as HTMLElement;
              const gap = Number.parseFloat(cs.columnGap) || 0;
              column =
                label.getBoundingClientRect().width -
                Number.parseFloat(cs.paddingLeft) -
                Number.parseFloat(cs.paddingRight) -
                Number.parseFloat(cs.borderLeftWidth) -
                Number.parseFloat(cs.borderRightWidth) -
                letter.getBoundingClientRect().width -
                gap;
            } else {
              // A statement figure floated beside the text on desktop (density review DEN-02) takes the
              // float's width as its column.
              const fig = el.closest('.plate-figure') as HTMLElement | null;
              const floated = fig !== null && getComputedStyle(fig).float !== 'none';
              const parent = (floated ? fig : el.closest('.measure, .statement')) as HTMLElement;
              const cs = getComputedStyle(parent);
              column =
                parent.getBoundingClientRect().width -
                Number.parseFloat(cs.paddingLeft) -
                Number.parseFloat(cs.paddingRight);
              const probe = document.createElement('div');
              probe.style.height = 'var(--fig-cap)';
              parent.appendChild(probe);
              const cap = probe.getBoundingClientRect().height;
              probe.remove();
              const aspect = Number((el as HTMLElement).dataset.aspect);
              if (cap < 50_000) capWidth = cap * aspect;
            }
            return {
              natural: Number((el as HTMLElement).dataset.naturalWidth),
              column,
              img: img.getBoundingClientRect().width,
              plate: el.getBoundingClientRect().width,
              capWidth,
            };
          }),
        );
        expect(plates.length).toBe(p.diagrams.length);
        for (const x of plates) {
          const want = Math.min(x.column - PLATE_CHROME_PX, 2 * x.natural, x.capWidth);
          expect(Math.abs(x.img - want), JSON.stringify(x)).toBeLessThanOrEqual(1);
          expect(Math.abs(x.plate - x.img - PLATE_CHROME_PX)).toBeLessThanOrEqual(1);
          if (w === 375) expect(x.column).toBeLessThanOrEqual(343);
        }
      });
    }

    for (const p of WITH_DIAGRAMS) {
      test(`${p.slug}: every zoom view enlarges, and its smallest label reaches 11 px (DIA-B-02)`, async ({
        page,
      }) => {
        await page.goto(`/p/${p.slug}`);
        await imagesLoaded(page);
        const plates = page.getByTestId('diagram-plate');
        const openers = page.locator('button[data-zoom-open]');
        await expect(openers).toHaveCount(p.diagrams.length);
        for (let i = 0; i < p.diagrams.length; i++) {
          const d = p.diagrams[i] as Diagram;
          const inline = (await rectOf(plates.nth(i).locator('img'))).width;
          await openers.nth(i).click();
          const dialog = page.locator('dialog[open]');
          const zoom = dialog.getByTestId('zoom-plate');
          // MD-R01: a raster opens at fit; its toggle (shown when the figure can grow) gives the old size.
          const grow = dialog.locator('[data-zoom-toggle]');
          const grew = (await grow.count()) > 0 && (await grow.isVisible());
          if (grew) await grow.click();
          const zoomed = await zoom.locator('img').evaluate((el) => el.getBoundingClientRect().width);
          expect(zoomed, `${p.slug} figure ${i}: zoom ${zoomed} vs inline ${inline}`).toBeGreaterThanOrEqual(
            Math.max(2 * d.width, 1.5 * inline) - 1,
          );
          expect(zoomed).toBeGreaterThan(inline);
          const label = labelPx(d.url);
          if (label !== null)
            expect((label * zoomed) / d.width, `${p.slug} figure ${i} label`).toBeGreaterThanOrEqual(11);
          // The bar states the real factor and mentions scrolling only when the pan region scrolls. A raster
          // that could not grow stays at fit, where the bar says "Whole figure." (MD-R01, zoom.ts).
          const bar = (await dialog.locator('[data-zoom-text]').textContent()) ?? '';
          expect(bar).toMatch(
            isRaster(d.url) && !grew ? /^Whole figure\./ : /^Shown at \d+(\.\d)?× the size on the page\./,
          );
          const scrolls = await zoom.evaluate(
            (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
          );
          expect(bar.includes('Scroll or drag')).toBe(scrolls);
          await expect(zoom).toHaveAttribute('tabindex', '0');
          await page.keyboard.press('Escape');
          await expect(dialog).toHaveCount(0);
        }
      });
    }
  });
}

test.describe('zoom and C19', () => {
  test.use({ colorScheme: 'dark' });

  test('zoom opens and Escape returns focus to the figure control', async ({ page }) => {
    await page.goto('/p/o-0001');
    const open = page.getByRole('button', { name: 'Enlarge figure 1' });
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Figure 1, enlarged' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Square ABCD, labelled counterclockwise')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    // Clicking the image opens it too; Close returns focus the same way.
    await page.getByTestId('diagram-plate').first().locator('img').click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(open).toBeFocused();
  });

  test('C19 warns on the small-label fixture, whose phone page says the labels are small (DIA-B-06)', async ({
    page,
  }) => {
    const report = JSON.parse(readFileSync(join(ROOT, 'build/check-report.json'), 'utf8')) as {
      record: string;
      check: string;
      result: string;
    }[];
    expect(report.some((r) => r.record.includes('o-0004') && r.check === 'C19' && r.result === 'warn')).toBe(
      true,
    );
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/p/o-0004');
    await expect(page.locator('.plate-hint')).toHaveText(
      'Labels are small: enlarge the figure to read them.',
    );
    await expect(page.locator('.plate-hint')).toBeVisible();
    await expect(page.locator('.plate-nts')).toHaveText('Figure not drawn to scale.');
    // On a wide screen the labels are legible inline, so the hint is not shown (and never says "Tap").
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('.plate-hint')).toBeHidden();
    await expect(page.getByText('Tap to enlarge')).toHaveCount(0);
    await page.goto('/p/o-0001');
    await expect(page.locator('.plate-hint')).toHaveCount(0);
  });
});

test('choice diagrams render inside their choice, on a plate (DIA-A-05)', async ({ page }) => {
  const withChoice = PROBLEMS.filter((p) => p.diagrams.some((d) => d.role.startsWith('choice_')));
  test.skip(withChoice.length === 0, 'no published problem has choice diagrams yet');
  for (const p of withChoice) {
    await page.goto(`/p/${p.slug}`);
    for (const d of p.diagrams.filter((x) => x.role.startsWith('choice_'))) {
      const letter = d.role.slice('choice_'.length);
      const li = page.locator(`li[data-choice="${letter}"]`);
      await expect(li.locator('label.choice [data-testid="diagram-plate"] img')).toBeVisible();
      await expect(li.getByRole('button', { name: `Enlarge the figure for choice ${letter}` })).toBeVisible();
      // The radio's name carries the figure's alt text.
      await expect(li.getByRole('radio')).toHaveAccessibleName(new RegExp(`^\\(${letter}\\).*Figure:`));
    }
  }
});
