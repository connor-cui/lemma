// Brand, landing and exams index (visual spec §8, the checks marked "brand", WP-B): the name comes from
// SITE_NAME, the top bar carries the mark and the serif wordmark, the icons are the ink mark, the
// landing specimen is answerable in place and never shows the key answer, the display step is real, every page
// shares one left edge, the first viewport holds the hero, and no placeholder signals show.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { SITE_DESCRIPTOR, SITE_NAME } from '../apps/web/src/lib/site';
import { decodePng } from '../packages/render/src/png';
import { expect, loadKeys, test, WEB } from './fixtures';

const VIEWPORTS = [
  { w: 390, h: 844, edge: 16 },
  { w: 768, h: 1024, edge: 32 },
  { w: 1024, h: 768, edge: 32 },
  { w: 1280, h: 800, edge: 80 },
  { w: 1440, h: 900, edge: 160 },
] as const;

const INK = [0x1b, 0x1d, 0x22];
const PAPER = [0xf6, 0xf5, 0xf2];
const near = (px: ArrayLike<number>, at: number, rgb: number[], tol = 6) =>
  rgb.every((c, k) => Math.abs((px[at + k] ?? -999) - c) <= tol);

/** Left x of the three edge anchors (spec §8.4-13). */
async function edges(page: Page) {
  return page.evaluate(() => {
    const x = (sel: string) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().left * 10) / 10 : null;
    };
    return {
      topbar: x('.topbar .container > :first-child'),
      h1: x('.edition-opener') ?? x('main h1'),
      footer: x('.footer .container > :first-child'),
    };
  });
}

test.describe('name (§8.7-27)', () => {
  test('titles and the manifest read SITE_NAME', async ({ page, request }) => {
    await page.goto('/');
    expect(await page.title()).toBe(`${SITE_NAME}: ${SITE_DESCRIPTOR}`);
    await page.goto('/p/o-0001');
    expect(await page.title()).toMatch(new RegExp(` · ${SITE_NAME}$`));
    await page.goto('/exams');
    expect(await page.title()).toBe(`Exams · ${SITE_NAME}`);
    const res = await request.get('/manifest.webmanifest');
    expect(res.ok()).toBe(true);
    const m = await res.json();
    expect(m.short_name).toBe(SITE_NAME);
    expect(m.name).toBe(`${SITE_NAME}: ${SITE_DESCRIPTOR}`);
    expect(m.theme_color.toLowerCase()).toBe('#0b100d');
    expect(m.background_color.toLowerCase()).toBe('#0b100d');
    expect(m.icons.map((i: { src: string }) => i.src)).toContain('/favicon.svg');
  });

  test('the old name is gone from the page chrome', async ({ page }) => {
    for (const path of ['/', '/exams', '/p/o-0001', '/settings']) {
      await page.goto(path);
      const chrome = await page.evaluate(
        () =>
          `${document.title} ${document.querySelector('.topbar')?.textContent ?? ''} ${
            document.querySelector('.footer')?.textContent ?? ''
          }`,
      );
      expect(chrome, path).not.toMatch(/\bTrainer\b/);
      expect(chrome, path).toContain(SITE_NAME);
    }
  });
});

test.describe('mark and wordmark (§8.7-28)', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`top bar: inline 20 x 20 mark before the serif wordmark (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.addInitScript(() => localStorage.setItem('theme', 'system'));
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.goto('/');
        const info = await page.locator('.topbar .wordmark').evaluate((a) => {
          const svg = a.querySelector('svg.mark');
          const text = a.querySelector('.wordmark-text');
          const r = a.getBoundingClientRect();
          const s = svg?.getBoundingClientRect();
          const cs = getComputedStyle(a);
          return {
            hasSvg: !!svg,
            svgFirst:
              !!svg && !!text && !!(svg.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING),
            svgW: s?.width ?? 0,
            svgH: s?.height ?? 0,
            styleAttr: svg?.hasAttribute('style') ?? true,
            stroke: svg ? getComputedStyle(svg).color : '',
            ink: cs.color,
            family: cs.fontFamily,
            weight: cs.fontWeight,
            h: r.height,
            w: r.width,
            text: text?.textContent ?? '',
          };
        });
        const label = `${vp.w} ${scheme}`;
        expect(info.hasSvg, label).toBe(true);
        expect(info.svgFirst, label).toBe(true);
        expect(info.svgW, label).toBeCloseTo(20, 0);
        expect(info.svgH, label).toBeCloseTo(20, 0);
        expect(info.styleAttr, label).toBe(false);
        expect(info.stroke, label).toBe(info.ink);
        expect(info.family.replace(/["']/g, ''), label).toMatch(/^Source Serif 4/);
        expect(info.weight, label).toBe('600');
        expect(info.h, label).toBeGreaterThanOrEqual(44);
        expect(info.w, label).toBeGreaterThanOrEqual(44);
        expect(info.text, label).toBe(SITE_NAME);
      }
    });
  }

  test('the current nav link is marked in accent; the others are not', async ({ page }) => {
    await page.goto('/exams');
    const deco = (name: string) =>
      page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name, exact: true })
        .evaluate((e) => {
          const cs = getComputedStyle(e);
          return { line: cs.textDecorationLine, color: cs.textDecorationColor, ink: cs.color };
        });
    const cur = await deco('Exams');
    const other = await deco('Problems');
    expect(cur.line).toContain('underline');
    expect(cur.color).not.toBe(cur.ink);
    expect(other.line).not.toContain('underline');
  });
});

test.describe('icons (§8.7-29)', () => {
  test('favicon and app icons are served with the right types', async ({ request }) => {
    const want: [string, RegExp][] = [
      ['/favicon.svg', /^image\/svg\+xml/],
      ['/mark.svg', /^image\/svg\+xml/],
      ['/favicon.ico', /^image\/(x-icon|vnd\.microsoft\.icon)/],
      ['/icons/icon-192.png', /^image\/png/],
      ['/icons/icon-512.png', /^image\/png/],
      ['/icons/icon-maskable-512.png', /^image\/png/],
      ['/icons/icon-180.png', /^image\/png/],
    ];
    for (const [url, type] of want) {
      const res = await request.get(url);
      expect(res.status(), url).toBe(200);
      expect(res.headers()['content-type'], url).toMatch(type);
    }
  });

  test('every PNG icon is the paper mark on ink: ink centre, paper strokes', async ({ request }) => {
    for (const [url, size] of [
      ['/icons/icon-192.png', 192],
      ['/icons/icon-512.png', 512],
      ['/icons/icon-maskable-512.png', 512],
      ['/icons/icon-180.png', 180],
    ] as const) {
      const img = decodePng(new Uint8Array(await (await request.get(url)).body()));
      expect([img.width, img.height], url).toEqual([size, size]);
      const c = (Math.floor(size / 2) * size + Math.floor(size / 2)) * 4;
      expect(near(img.data, c, INK), `${url} centre pixel`).toBe(true);
      let paper = 0;
      for (let i = 0; i < img.data.length; i += 4)
        if ((img.data[i + 3] ?? 0) === 255 && near(img.data, i, PAPER)) paper++;
      expect(paper, `${url} paper pixels`).toBeGreaterThan(size);
    }
    // The 180 apple-touch icon and the maskable icon are opaque to the corner.
    for (const url of ['/icons/icon-180.png', '/icons/icon-maskable-512.png']) {
      const img = decodePng(new Uint8Array(await (await request.get(url)).body()));
      expect(img.data[3], `${url} corner alpha`).toBe(255);
      expect(near(img.data, 0, INK), `${url} corner`).toBe(true);
    }
  });

  test('the head links the SVG favicon first and the 180 touch icon', async ({ page }) => {
    await page.goto('/');
    const icons = await page
      .locator('link[rel="icon"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(icons[0]).toBe('/favicon.svg');
    expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')).toBe(
      '/icons/icon-180.png',
    );
    const theme = await page
      .locator('meta[name="theme-color"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('content')?.toLowerCase()));
    expect(theme).toEqual(['#0b100d', '#0b100d']);
  });
});

test.describe('specimen (§8.7-30)', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`answerable on the landing, never the key answer (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.addInitScript(() => localStorage.setItem('theme', 'system'));
      const { KEYS } = loadKeys();
      const key = KEYS['o-0001'];
      expect(key?.format).toBe('mc5');
      await page.goto('/');
      const s = page.getByTestId('specimen');
      await expect(s).toBeVisible();
      // The user's request (2026-11-23): the landing problem is answered in place, five live radios.
      await expect(s.locator('fieldset.answer-inputs input[type="radio"][name="answer"]')).toHaveCount(5);
      // Before any answer, no choice is shown as picked and the key never leaks: no choice carries the
      // selected look, and the key letter is styled like the rest.
      expect(await s.locator('.choice.is-selected').count()).toBe(0);
      const looks = await s.locator('.choices > li').evaluateAll((els) =>
        els.map((li) => {
          const c = li.querySelector('.choice') as HTMLElement;
          const b = li.querySelector('.choice-letter') as HTMLElement;
          return `${getComputedStyle(c).borderColor}|${getComputedStyle(b).backgroundColor}`;
        }),
      );
      expect(new Set(looks).size).toBe(1);
      expect(key?.answer).toMatch(/^[A-E]$/);
      // No graded state before an answer.
      expect(
        await s
          .locator('.choices [class*="correct"], .choices [class*="wrong"], .choices [class*="tried"]')
          .count(),
      ).toBe(0);
      await expect(s.locator('.statement')).toContainText('Square');
      await expect(s.locator('.edition-figures')).toHaveCSS('background-color', 'rgb(156, 222, 176)');
      await expect(s.locator('.edition-figures [data-fig-inline] img')).toBeVisible();
      // The way in is a real link after it.
      const link = page.locator('.specimen-wrap > a.specimen-link');
      await expect(link).toHaveAttribute('href', '/p/o-0001');
      await expect(link).toBeVisible();
    });
  }

  test('the homepage diagram can be enlarged and dismissed at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');
    const enlarge = page.getByRole('button', { name: 'Enlarge diagram' });
    await enlarge.click();
    const dialog = page.getByRole('dialog', { name: 'Diagram, enlarged' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(enlarge).toBeFocused();
  });

  test('on a phone it shows all five choices (no fade), plate at most 200 px', async ({ page }) => {
    // Density review DENS-03: a cut-off choice list looked like a broken problem, so all five show.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const s = page.getByTestId('specimen');
    const shown = await s
      .locator('.choices > li')
      .evaluateAll((els) =>
        els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => e.getAttribute('data-choice')),
      );
    expect(shown).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(await s.locator('[data-fig-inline]').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThanOrEqual(
      200.5,
    );
    expect(await s.evaluate((e) => getComputedStyle(e, '::after').content)).toBe('none');
  });
});

test.describe('type (§8.1-1, -5)', () => {
  test('the contest selector swaps real practice and paper links by keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');
    const options = page.getByRole('group', { name: 'Choose a contest' }).getByRole('radio');
    const first = options.first();
    await expect(first).toBeChecked();
    const link = page.locator('.edition-track:visible a').first();
    await expect(link).toHaveAttribute('href', /\/shuffle\?c=/);
    const initial = await link.getAttribute('href');
    await first.focus();
    await first.press('ArrowRight');
    await expect(options.nth(1)).toBeChecked();
    await expect(link).not.toHaveAttribute('href', initial ?? '');
    await expect(page.locator('.edition-track:visible a').nth(1)).toHaveAttribute('href', /\/exams\//);
  });

  test('the landing H1 is a display step: ≥ 3 × body from 1024, ≥ 2.25 × on a phone', async ({ page }) => {
    await page.goto('/');
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      const r = await page.evaluate(() => {
        const h1 = document.querySelector('main h1') as HTMLElement;
        const cs = getComputedStyle(h1);
        return {
          ratio: Number.parseFloat(cs.fontSize) / Number.parseFloat(getComputedStyle(document.body).fontSize),
          size: Number.parseFloat(cs.fontSize),
          tracking: Number.parseFloat(cs.letterSpacing) || 0,
          family: cs.fontFamily,
          weight: cs.fontWeight,
        };
      });
      expect(r.ratio, `${vp.w}`).toBeGreaterThanOrEqual(vp.w >= 1024 ? 3 : 2.25);
      expect(r.tracking, `${vp.w} tracking`).toBeLessThan(0);
      expect(r.family.replace(/["']/g, ''), `${vp.w}`).toMatch(/^IBM Plex Sans/);
      expect(r.weight).toBe('600');
    }
  });
});

test.describe('layout (§8.4-13, -14, -19)', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`one left edge on / and /exams, and the chrome on /p (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.addInitScript(() => localStorage.setItem('theme', 'system'));
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        for (const path of ['/', '/exams', '/p/o-0001']) {
          await page.goto(path);
          const e = await edges(page);
          const label = `${path} @${vp.w}`;
          // On /p the H1 belongs to the problem template (visual-system.spec); the chrome is checked here.
          if (path.startsWith('/p/')) e.h1 = vp.edge;
          for (const [k, v] of Object.entries(e)) {
            expect(v, `${label} ${k}`).not.toBeNull();
            expect(Math.abs((v ?? 0) - vp.edge), `${label} ${k} = ${v}`).toBeLessThanOrEqual(1);
          }
          const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          expect(scroll, `${label} horizontal scroll`).toBeLessThanOrEqual(0);
        }
      }
    });
  }

  test('landing: the featured problem, contest index and daily problem have distinct sections', async ({
    page,
  }) => {
    for (const vp of [VIEWPORTS[0], VIEWPORTS[3]]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto('/');
      const gaps = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.edition-content > section')].map((e) =>
          e.getBoundingClientRect(),
        );
        return boxes.slice(1).map((box, i) => box.top - (boxes[i]?.bottom ?? 0));
      });
      expect(gaps.length).toBeGreaterThanOrEqual(2);
      for (const gap of gaps) expect(gap, `${vp.w}`).toBeGreaterThanOrEqual(24);
    }
  });

  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
    { width: 320, height: 740 },
  ]) {
    test(`${viewport.width} px: the homepage opens with live math and visible answers`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const stem = await page.locator('.specimen-statement').boundingBox();
      const last = await page.locator('[data-testid="specimen"] li[data-choice="E"]').boundingBox();
      expect(stem?.y ?? Infinity).toBeLessThanOrEqual(280);
      expect(last ? last.y + last.height : Infinity).toBeLessThanOrEqual(viewport.height);
    });
  }
});

test.describe('geometry in motion', () => {
  test('the default is the new dark palette, with a light theme still available', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(11, 16, 13)');
    await page.goto('/settings');
    await page.getByTestId('theme-choice').getByText('Light', { exact: true }).click();
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(241, 245, 243)');
  });

  test('the tiles follow the chapters and settle after scrolling in either direction', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 740 });
    await page.goto('/');
    const stage = page.locator('.edition-stage');
    const pieces = stage.locator('[data-flow-shape]');
    await expect(pieces).toHaveAttribute('data-flow-shape', 'problem');
    await stage.getByRole('link', { name: 'Contests' }).click();
    await expect(pieces).toHaveAttribute('data-flow-shape', 'contest');
    await expect(stage).not.toHaveAttribute('data-flow-drift', /.+/);
    await stage.getByRole('link', { name: 'Review' }).click();
    await expect(pieces).toHaveAttribute('data-flow-shape', 'review');
    await stage.getByRole('link', { name: 'Solve' }).click();
    await expect(pieces).toHaveAttribute('data-flow-shape', 'problem');
    await expect(pieces.locator('.flow-tile-a')).toHaveCSS('translate', /0(?:%|px) 100%/);
    await expect(stage).not.toHaveAttribute('data-flow-drift', /.+/);
  });

  test('the desktop art column leaves room for answer labels and the daily title', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const labels = page.getByTestId('specimen').locator('.choice');
    expect(await labels.evaluateAll((choices) => choices.every((choice) => {
      const body = choice.querySelector('.choice-body');
      return !!body && body.getBoundingClientRect().right <= choice.getBoundingClientRect().right;
    }))).toBe(true);

    const daily = page.locator('.edition-work .card.daily');
    await expect(daily).not.toHaveClass(/is-loading/);
    const parts = await daily.evaluate((card) => {
      const text = card.querySelector('.daily-text')?.getBoundingClientRect();
      const actions = card.querySelector('.daily-side')?.getBoundingClientRect();
      return { width: text?.width ?? 0, bottom: text?.bottom ?? Infinity, actions: actions?.top ?? 0 };
    });
    expect(parts.width).toBeGreaterThan(200);
    expect(parts.actions).toBeGreaterThanOrEqual(parts.bottom);
  });

  test('reduced motion uses static compositions and leaves normal navigation intact', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const stage = page.locator('.edition-stage');
    await stage.getByRole('link', { name: 'Contests' }).click();
    const tile = stage.locator('.flow-tile').first();
    await expect(tile).toHaveCSS('transition-property', 'none');
    await expect(tile).toHaveCSS('view-transition-name', 'none');
    await expect(stage).not.toHaveAttribute('data-flow-drift', /.+/);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Exams' }).click();
    await expect(page).toHaveURL(/\/exams$/);
    await expect(page.locator('.topbar .wordmark .mark')).toBeVisible();
  });
});

test.describe('exams index (§4.4)', () => {
  test('one card per exam, grouped by contest, empty contests left out', async ({ page }) => {
    // Every published exam (proof exams have no key, so the key list alone undercounts from M2).
    const EXAMS = Object.fromEntries(
      (
        JSON.parse(readFileSync(`${WEB}src/data/generated/exams.json`, 'utf8')) as {
          exam_id: string;
          contest: string;
        }[]
      ).map((e) => [e.exam_id, e]),
    );
    await page.goto('/exams');
    const contests = [...new Set(Object.values(EXAMS).map((e) => e.contest))];
    const perContest = contests.map((c) => Object.values(EXAMS).filter((e) => e.contest === c).length);
    // LAYOUT-R01: while no contest has more than 3 exams, one grid with the contest on each card;
    // per-contest sections from 4.
    if (Math.max(...perContest) <= 3) {
      expect(await page.locator('main section.exams-contest').count()).toBe(0);
      expect(await page.locator('main .exam-card-contest').count()).toBe(Object.keys(EXAMS).length);
      for (const c of contests) await expect(page.locator(`main #${c}`)).toHaveCount(1);
    } else {
      expect(await page.locator('main section.exams-contest').count()).toBe(contests.length);
    }
    // One warning per view (RA-BRAND-03): the page's fixture line, not one per card.
    await expect(page.locator('main .exam-card-key')).toHaveCount(0);
    const cards = page.locator('main a.exam-card');
    expect(await cards.count()).toBe(Object.keys(EXAMS).length);
    const first = await cards.first().evaluate((a) => ({
      name: (a.textContent ?? '').trim(),
      h: a.getBoundingClientRect().height,
      title: a.querySelector('h3')?.textContent ?? '',
      meta: a.querySelector('.exam-card-meta')?.textContent ?? '',
    }));
    expect(first.name.startsWith(first.title)).toBe(true);
    expect(first.h).toBeGreaterThanOrEqual(120);
    expect(first.meta).toMatch(/^\d+ problems · (\d+ minutes|\d+ hours)$/);
    // LAYOUT-12: a space before the sources link.
    // biome-ignore lint/performance/useDomNodeTextContent: the visible, rendered text is what is checked
    expect(await page.locator('.exams-lede').innerText()).toMatch(/pacing\. Where the problems come from/);
  });

  test('cards per row: 1 on a phone; from a tablet the row is filled (compact) or 2 / 3 per row', async ({
    page,
  }) => {
    await page.goto('/exams');
    const compact = (await page.locator('main .exam-grid-all').count()) > 0;
    if (compact) {
      // RB-BRAND-04: in the compact index the cards share the whole row (auto-fit, at least 20rem each).
      for (const [w, h] of [
        [390, 844],
        [768, 1024],
        [1280, 800],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto('/exams');
        const m = await page.locator('main .exam-grid-all').evaluate((g) => {
          const gr = g.getBoundingClientRect();
          const cards = [...g.children].map((c) => c.getBoundingClientRect());
          const firstRow = cards.filter((c) => Math.abs(c.top - (cards[0]?.top ?? 0)) < 1);
          return { right: gr.right, rowRight: Math.max(...firstRow.map((c) => c.right)), n: firstRow.length };
        });
        expect(
          Math.abs(m.right - m.rowRight),
          `${w}: the first row reaches the well's right edge`,
        ).toBeLessThanOrEqual(1);
        if (w === 390) expect(m.n).toBe(1);
      }
      return;
    }
    for (const [w, h, per] of [
      [390, 844, 1],
      [768, 1024, 2],
      [1280, 800, 3],
    ] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/exams');
      const width = await page
        .locator('main .exam-grid > li')
        .first()
        .evaluate((e) => e.getBoundingClientRect().width);
      const well = await page
        .locator('main .exam-grid')
        .first()
        .evaluate((e) => e.getBoundingClientRect().width);
      // A card is a whole share of the well, less the gaps.
      expect(Math.round(well / width - 0.25), `${w}`).toBe(per);
    }
  });

  test('the phone contest links show only with two or more contest sections, and only on phones', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/exams');
    // In the compact index there are no sections, so no switcher either (the contest is on each card).
    const n = await page.locator('main section.exams-contest').count();
    await expect(page.locator('.segmented-phone')).toHaveCount(n >= 2 ? 1 : 0);
    if (n >= 2) await expect(page.locator('.segmented-phone')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    if (n >= 2) await expect(page.locator('.segmented-phone')).toBeHidden();
  });
});

test.describe('placeholder signals (§8.6-25, -26)', () => {
  test('no zero counts, empty contests or "(soon)" on / and /exams', async ({ page }) => {
    for (const path of ['/', '/exams']) {
      await page.goto(path);
      // biome-ignore lint/performance/useDomNodeTextContent: the visible, rendered text is what is checked
      const text = await page.locator('body').innerText();
      expect(text, path).not.toMatch(/no problems yet|No exams here yet|\(soon\)|\(0\)/i);
    }
  });

  test('the fixture line: visible, one line, under the top bar and above the H1', async ({ page }) => {
    for (const vp of [VIEWPORTS[0], VIEWPORTS[3]]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const path of ['/exams', '/exams/amc10/2023a']) {
        await page.goto(path);
        const banner = page.getByTestId('fixture-banner');
        await expect(banner).toBeVisible();
        await expect(banner).toHaveText(/Practice answer key: still being checked\./);
        const b = await banner.evaluate((e) => e.getBoundingClientRect());
        const bar = await page.locator('.topbar').evaluate((e) => e.getBoundingClientRect());
        const h1 = await page.locator('main h1').evaluate((e) => e.getBoundingClientRect());
        const label = `${path} @${vp.w}`;
        expect(b.height, label).toBeLessThanOrEqual(40);
        expect(b.top, label).toBeGreaterThanOrEqual(bar.bottom - 1);
        expect(b.bottom, label).toBeLessThanOrEqual(h1.top);
        // It shares the page's left edge.
        const text = await banner.locator('summary').evaluate((e) => e.getBoundingClientRect().left);
        expect(Math.abs(text - vp.edge), label).toBeLessThanOrEqual(1);
      }
    }
    await page.goto('/');
    await expect(page.getByTestId('fixture-banner')).toHaveCount(0);
  });
});

test.describe('footer (§3.14)', () => {
  test('mark + name, the promise, three links and the disclaimer', async ({ page }) => {
    await page.goto('/');
    const f = page.locator('footer.footer');
    await expect(f.locator('svg.mark')).toHaveCount(1);
    await expect(f).toContainText(SITE_NAME);
    await expect(f).toContainText(
      'Free contest math practice. No account; your answers stay on this device.',
    );
    await expect(f.getByRole('link')).toHaveText([
      'How difficulty works',
      'Where the problems come from',
      'Settings',
    ]);
    await expect(f).toContainText(/Mathematical Association of America|MAA/);
  });

  test('from 1024 the brand row and the links sit side by side', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const brand = await page.locator('.footer-brand').evaluate((e) => e.getBoundingClientRect());
    const links = await page.locator('.footer-links').evaluate((e) => e.getBoundingClientRect());
    expect(Math.abs(brand.top - links.top)).toBeLessThanOrEqual(12);
    expect(links.left).toBeGreaterThan(brand.left + 400);
  });
});

test.describe('CSP hygiene (§8.7-31)', () => {
  test('the landing and exams index add no style attributes outside KaTeX and the plate', async ({
    page,
  }) => {
    for (const path of ['/', '/exams']) {
      await page.goto(path);
      const extra = await page.evaluate(() =>
        [...document.querySelectorAll('[style]')]
          .filter((e) => !e.closest('.katex, .plate, astro-island'))
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      expect(extra, path).toEqual([]);
    }
  });
});
