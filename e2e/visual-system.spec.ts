// Visual spec §8 acceptance for WP-A (docs/design/visual-spec.md): typography (§8.1), colour and states
// (§8.2), layout (§8.4), components (§8.5) and placeholder signals (§8.6) on the problem, exam, bank and
// doc pages. The landing and exams-index checks live in brand.spec.ts (WP-B). Runs in Chromium and WebKit.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, LETTERS, loadKeys, ROOT, test, WEB, wrongLetter } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('theme')) localStorage.setItem('theme', 'system');
  });
});

const { KEYS, EXAMS } = loadKeys();
const ANSWER1 = KEYS['o-0001']?.answer ?? 'A';
const WRONG1 = wrongLetter(ANSWER1);

/** The token values from tokens.css (light :root, dark override), as rgb() strings. */
const tokensCss = readFileSync(`${ROOT}apps/web/src/styles/tokens.css`, 'utf8');
function hexes(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*#([0-9a-f]{6})\s*;/gi)) {
    const h = m[2] as string;
    out[m[1] as string] =
      `rgb(${Number.parseInt(h.slice(0, 2), 16)}, ${Number.parseInt(h.slice(2, 4), 16)}, ${Number.parseInt(h.slice(4, 6), 16)})`;
  }
  return out;
}
const LIGHT = hexes(tokensCss.slice(tokensCss.indexOf(':root {'), tokensCss.indexOf('@media')));
const darkAt = tokensCss.indexOf('@media (prefers-color-scheme: dark)');
const DARK = { ...LIGHT, ...hexes(tokensCss.slice(darkAt, tokensCss.indexOf('@media', darkAt + 10))) };
const T = (scheme: 'light' | 'dark') => (scheme === 'dark' ? DARK : LIGHT);

async function ready(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

async function hydrated(page: Page) {
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeEnabled();
}

const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number];

// Machado 2009 full severity, linear RGB; CIE76 ΔE (the contrast unit test uses the same maths).
const MACHADO = {
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
};
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
function lab(l: number[]): number[] {
  const [r = 0, g = 0, b = 0] = l;
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
function dE(a: number[], b: number[], m?: number[][]): number {
  const sim = (c: number[]) =>
    m
      ? m.map((row) =>
          Math.min(
            1,
            Math.max(
              0,
              row.reduce((s, k, i) => s + k * (c[i] ?? 0), 0),
            ),
          ),
        )
      : c;
  const p = lab(sim(a.map(lin)));
  const q = lab(sim(b.map(lin)));
  return Math.hypot((p[0] ?? 0) - (q[0] ?? 0), (p[1] ?? 0) - (q[1] ?? 0), (p[2] ?? 0) - (q[2] ?? 0));
}

/** Text nodes under `main` with their element's computed style. */
async function textStyles(page: Page) {
  return page.evaluate(() => {
    const out: {
      tag: string;
      cls: string;
      size: number;
      weight: string;
      spacing: string;
      text: string;
      exempt: boolean;
    }[] = [];
    const walker = document.createTreeWalker(document.querySelector('main') as Node, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? '').trim();
      const el = n.parentElement;
      if (!text || !el) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue;
      if (el.closest('.visually-hidden, [hidden], dialog:not([open]), .katex')) continue;
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: el.className.toString(),
        size: Number.parseFloat(cs.fontSize),
        weight: cs.fontWeight,
        spacing: cs.letterSpacing,
        text: text.slice(0, 30),
        exempt: !!el.closest(
          '.t-caption, .attribution, footer, .fixture-line, kbd, svg, .t-overline, legend, thead',
        ),
      });
    }
    return out;
  });
}

test.describe('§8.1 typography', () => {
  for (const [w, h] of [
    [390, 844],
    [1280, 800],
  ] as const) {
    test(`text sizes, weights and tracking at ${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      for (const path of ['/p/o-0001', '/problems', '/settings', '/exams/amc10/2023a', '/about/sources']) {
        await ready(page, path);
        const nodes = await textStyles(page);
        expect(nodes.length, path).toBeGreaterThan(5);
        for (const n of nodes) {
          const min = n.exempt ? 12 : 14;
          expect(n.size, `${path} "${n.text}" (${n.tag}.${n.cls})`).toBeGreaterThanOrEqual(min);
          expect(['400', '500', '600'], `${path} "${n.text}" weight`).toContain(n.weight);
          if (n.size >= 28)
            expect(Number.parseFloat(n.spacing), `${path} "${n.text}" tracking`).toBeLessThan(0);
        }
        // §8.1-6: headings use proportional figures.
        expect(await page.locator('main h1').evaluate((e) => getComputedStyle(e).fontVariantNumeric)).toBe(
          'normal',
        );
      }
    });
  }

  test('the /p title is at most 24 px; other page titles are 40 px from 1024', async ({ page }) => {
    for (const w of [390, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 800 });
      await ready(page, '/p/o-0001');
      const p = await page
        .locator('main h1')
        .evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
      expect(p, `/p at ${w}`).toBeLessThanOrEqual(24);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const path of ['/problems', '/settings', '/exams/amc10/2023a']) {
      await ready(page, path);
      const s = await page
        .locator('main h1')
        .evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));
      expect(s, path).toBe(40);
    }
    expect(await page.evaluate(() => document.fonts.check('500 16px "IBM Plex Sans"'))).toBe(true);
  });
});

/** Takes the AMC 10 2023A sheet to graded: 1–8 answered (3 and 6 wrong), the rest blank. */
async function gradeExam(page: Page, start = true) {
  const ids = EXAMS['amc10-2023a']?.problem_ids ?? [];
  if (start) await page.getByRole('button', { name: 'Start timed exam' }).click();
  for (let n = 1; n <= 8; n++) {
    const a = KEYS[ids[n - 1] ?? '']?.answer ?? 'A';
    const l = n % 3 === 0 ? wrongLetter(a) : a;
    await page
      .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
      .getByRole('radio', { name: l, exact: true })
      .check();
  }
  await expect(page.locator('.sheet-timer')).toHaveCSS('font-variant-numeric', 'tabular-nums');
  await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit sheet' }).click();
  await expect(page.getByTestId('score')).toBeVisible();
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`§8.2 colour and states (${scheme})`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 1280, height: 800 } });
    const t = T(scheme);

    test('selected is ink, correct is blue with "Correct answer", far apart under CVD (8.2-7)', async ({
      page,
    }) => {
      await ready(page, '/p/o-0001');
      await hydrated(page);
      const badge = (l: string) => page.locator(`li[data-choice="${l}"] .choice-letter`);
      await page.getByRole('radio', { name: new RegExp(`^\\(${ANSWER1}\\)`) }).check();
      // toHaveCSS retries until the 120 ms transition has settled.
      await expect(badge(ANSWER1)).toHaveCSS('background-color', t.action as string);
      const selected = await badge(ANSWER1).evaluate((e) => getComputedStyle(e).backgroundColor);
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.locator(`li[data-choice="${ANSWER1}"] .choice-mark`)).toHaveText('Correct answer');
      await expect(badge(ANSWER1)).toHaveCSS('background-color', t.correct as string);
      const a = rgb(selected);
      const b = rgb(t.correct as string);
      expect(dE(a, b)).toBeGreaterThanOrEqual(39.5);
      expect(dE(a, b, MACHADO.deutan)).toBeGreaterThanOrEqual(39.5);
      expect(dE(a, b, MACHADO.protan)).toBeGreaterThanOrEqual(39.5);
    });

    test('a tried choice looks spent: hollow ✕ badge, no ink, --ink-2 text (8.2-8)', async ({ page }) => {
      await ready(page, '/p/o-0001');
      await hydrated(page);
      await page.getByRole('radio', { name: new RegExp(`^\\(${WRONG1}\\)`) }).check();
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.getByTestId('retry-note')).toBeVisible();
      await expect(page.locator(`li[data-choice="${WRONG1}"] .choice-letter`)).toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)',
      );
      await expect(page.locator(`li[data-choice="${WRONG1}"] .choice`)).toHaveCSS(
        'color',
        t['ink-2'] as string,
      );
      const s = await page.locator(`li[data-choice="${WRONG1}"]`).evaluate((li) => {
        const card = li.querySelector('.choice') as HTMLElement;
        const badge = li.querySelector('.choice-letter') as HTMLElement;
        const cs = getComputedStyle(card);
        return {
          badgeBg: getComputedStyle(badge).backgroundColor,
          glyph: getComputedStyle(badge, '::before').maskImage,
          color: cs.color,
          colours: [cs.backgroundColor, cs.borderColor, cs.boxShadow, getComputedStyle(badge).boxShadow].join(
            ' ',
          ),
        };
      });
      expect(s.badgeBg).toBe('rgba(0, 0, 0, 0)');
      expect(s.glyph).toContain('/glyph/cross.svg');
      expect(s.color).toBe(t['ink-2']);
      expect(s.colours).not.toContain(t.action as string);
    });

    test('primaries are ink; nothing is filled with --accent (8.2-9)', async ({ page }) => {
      const accentFills = () =>
        page.evaluate(
          (accent) =>
            [...document.querySelectorAll('body *')].filter(
              (e) => getComputedStyle(e).backgroundColor === accent,
            ).length,
          t.accent as string,
        );
      await ready(page, '/p/o-0001');
      await hydrated(page);
      await page.getByRole('radio').first().check();
      await expect(page.getByRole('button', { name: 'Submit', exact: true })).toHaveCSS(
        'background-color',
        t.action as string,
      );
      expect(await accentFills(), '/p').toBe(0);
      await ready(page, '/problems');
      expect(await accentFills(), '/problems').toBe(0);
      await ready(page, '/exams/amc10/2023a');
      await page.getByRole('button', { name: 'Start timed exam' }).click();
      await page
        .getByRole('radiogroup', { name: 'Problem 1', exact: true })
        .getByRole('radio', { name: 'B', exact: true })
        .check();
      await page.waitForTimeout(300);
      expect(await accentFills(), 'exam running').toBe(0);
      // §8.2-10: no correct or wrong colour on the running sheet.
      const stateColours = await page.evaluate(
        ([c, w, cw, ww]) =>
          [...document.querySelectorAll('main *')].filter((e) => {
            const cs = getComputedStyle(e);
            const all = `${cs.color} ${cs.backgroundColor} ${cs.borderTopColor} ${cs.boxShadow}`;
            return [c, w, cw, ww].some((x) => all.includes(x as string));
          }).length,
        [t.correct, t.wrong, t['correct-wash'], t['wrong-wash']],
      );
      expect(stateColours).toBe(0);
    });

    test('graded: strip cells take the washes, blanks are transparent; score and strip fit (8.2-11, 8.4-17)', async ({
      page,
    }) => {
      await ready(page, '/exams/amc10/2023a');
      const asideLeft = () => page.locator('.exam-aside').evaluate((e) => e.getBoundingClientRect().left);
      const idle = await asideLeft();
      await page.getByRole('button', { name: 'Fill in untimed' }).click();
      const running = await asideLeft();
      await gradeExam(page, false);
      await page.evaluate(() => window.scrollTo(0, 0));
      const graded = await asideLeft();
      expect(Math.abs(running - idle)).toBeLessThanOrEqual(1);
      expect(Math.abs(graded - idle)).toBeLessThanOrEqual(1);
      const bg = (cls: string) =>
        page
          .locator(`.strip-cell.${cls}`)
          .first()
          .evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(await bg('is-correct')).toBe(t['correct-wash']);
      expect(await bg('is-wrong')).toBe(t['wrong-wash']);
      expect(await bg('is-blank')).toBe('rgba(0, 0, 0, 0)');
      const fits = await page.evaluate(() => {
        const vh = window.innerHeight;
        const els = [
          document.querySelector('.score-card .score'),
          ...document.querySelectorAll('.strip-cell'),
        ];
        return els.every((e) => {
          const r = (e as HTMLElement).getBoundingClientRect();
          return r.top >= 0 && r.bottom <= vh;
        });
      });
      expect(fits).toBe(true);
      expect(
        Number.parseFloat(await page.locator('.score-num').evaluate((e) => getComputedStyle(e).fontSize)),
      ).toBeGreaterThanOrEqual(64);
      await expect(page.locator('.score-num')).toHaveCSS('font-variant-numeric', 'tabular-nums');
    });

    test('plates keep #f7faf8 and a radius of at most 6 px (8.2-12)', async ({ page }) => {
      for (const path of ['/p/o-0001', '/p/o-0005']) {
        await ready(page, path);
        const plates = await page.locator('[data-testid="diagram-plate"]').evaluateAll((els) =>
          els.map((e) => ({
            bg: getComputedStyle(e).backgroundColor,
            r: Number.parseFloat(getComputedStyle(e).borderTopLeftRadius),
          })),
        );
        expect(plates.length).toBeGreaterThan(0);
        for (const p of plates) {
          expect(p.bg).toBe('rgb(247, 250, 248)');
          expect(p.r).toBeLessThanOrEqual(6);
        }
      }
    });
  });
}

test.describe('§8.4 layout', () => {
  const EDGES: [number, number][] = [
    [390, 16],
    [768, 32],
    [1024, 32],
    [1280, 80],
    [1440, 160],
  ];
  for (const [w, x] of EDGES) {
    test(`one left edge at ${w}: top bar, H1 and footer start at x = ${x} (8.4-13)`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const path of [
        '/',
        '/p/o-0001',
        '/p/o-0005',
        '/exams',
        '/exams/amc10/2023a',
        '/problems',
        '/settings',
        '/about/sources',
      ]) {
        await page.goto(path);
        const lefts = await page.evaluate(() =>
          ['.topbar .container > :first-child', 'main h1', '.footer .container > :first-child'].map(
            (s) => document.querySelector(s)?.getBoundingClientRect().left ?? -1,
          ),
        );
        for (const l of lefts)
          expect(Math.abs(l - x), `${path} at ${w}: ${lefts.join(', ')}`).toBeLessThanOrEqual(1);
      }
    });
  }

  test('a section gap is at least 3 × the paragraph gap (8.4-14)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const path of ['/p/o-0001', '/settings', '/about/sources']) {
      await page.goto(path);
      const r = await page.evaluate(() => {
        const gapBefore = (el: Element) => {
          const prev = el.previousElementSibling ?? el.parentElement?.previousElementSibling;
          if (!prev) return null;
          // Sections side by side in a two-column page (density review DENS-05) have no gap between them.
          if (prev.getBoundingClientRect().bottom > el.getBoundingClientRect().top + 1) return null;
          return el.getBoundingClientRect().top - prev.getBoundingClientRect().bottom;
        };
        const h2 = [...document.querySelectorAll('main h2')]
          .map((h) => {
            const host = h.closest('section') ?? h;
            return gapBefore(host === h ? h : host) ?? gapBefore(h);
          })
          .filter((g): g is number => g !== null);
        const ps = [...document.querySelectorAll('main p + p')]
          .map((p) => gapBefore(p))
          .filter((g): g is number => g !== null && g >= 0);
        return { h2, p: ps.length ? Math.max(...ps) : 12 };
      });
      for (const g of r.h2)
        expect(g, `${path}: h2 gap vs p gap ${r.p}`).toBeGreaterThanOrEqual(3 * Math.min(r.p, 13) - 1);
    }
  });

  test('spacing in components, chrome and landing CSS stays on the scale (8.4-15)', () => {
    const bad: string[] = [];
    const OK =
      /^(0|auto|1px|2px|18px|-?var\(--(sp-\d+|space-[a-z-]+|gutter|col-gap|rail)\)|calc\(.*\)|-?\d*\.?\d+em)$/;
    /** Splits a CSS value on top-level spaces (not inside calc(), var() or env()). */
    const splitTop = (v: string): string[] => {
      const out: string[] = [];
      let depth = 0;
      let cur = '';
      for (const ch of v) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (/\s/.test(ch) && depth === 0) {
          if (cur) out.push(cur);
          cur = '';
        } else cur += ch;
      }
      if (cur) out.push(cur);
      return out;
    };
    for (const f of ['components.css', 'chrome.css', 'landing.css']) {
      const css = readFileSync(`${ROOT}apps/web/src/styles/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of css.matchAll(
        /(?:^|[;{\s])((?:margin|padding)(?:-[a-z-]+)?|(?:row-|column-)?gap)\s*:\s*([^;}]+)/g,
      )) {
        for (const v of splitTop((m[2] as string).trim())) {
          if (!OK.test(v)) bad.push(`${f}: ${m[1]}: ${m[2]}`);
          // calc() may only combine tokens, env() insets, plain numbers and the 1 / 2 / 18 px constants.
          const rest = v.replace(/var\([^)]*\)|env\([^)]*\)/g, '').replace(/\b(1|2|18)px\b/g, '');
          if (v.startsWith('calc(') && /\d+px/.test(rest)) bad.push(`${f}: ${m[1]}: ${m[2]}`);
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  test('/p/o-0001 at 1280 × 800: the choices follow the stem, the figure sits beside it (8.4-16, DEN-02)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/p/o-0001');
    await page.waitForFunction(() => [...document.querySelectorAll('img')].every((i) => i.complete));
    const m = await page.evaluate(() => {
      const box = (s: string) => (document.querySelector(s) as HTMLElement).getBoundingClientRect();
      return {
        choiceA: box('.choices li').top,
        question: box('.statement > p:last-of-type').bottom,
        textRight: box('.statement > p:last-of-type').right,
        figure: box('.statement [data-testid="diagram-plate"] img').height,
        figureLeft: box('.statement [data-testid="diagram-plate"]').left,
      };
    });
    // One template for every problem: the answer directly under the statement text.
    expect(m.choiceA - m.question).toBeGreaterThanOrEqual(0);
    expect(m.choiceA - m.question).toBeLessThanOrEqual(72);
    expect(m.question).toBeLessThanOrEqual(800 - 96);
    expect(m.figure).toBeLessThanOrEqual(320);
    expect(m.figureLeft).toBeGreaterThanOrEqual(m.textRight);
    await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeInViewport({ ratio: 1 });
  });
});

test.describe('§8.5 components', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('hover changes the border or shadow; motion is 120–240 ms (8.5-20)', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'hover is measured in Chromium');
    const look = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((e) => {
          const cs = getComputedStyle(e);
          return `${cs.borderColor}|${cs.boxShadow}|${cs.backgroundColor}`;
        });
    const dur = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((e) =>
          Math.max(
            ...getComputedStyle(e)
              .transitionDuration.split(',')
              .map((s) => Number.parseFloat(s) * 1000),
          ),
        );
    await ready(page, '/p/o-0001');
    await hydrated(page);
    for (const sel of ['.choice', '.problem-aside .btn:not(.btn-primary)', 'a.pager-card']) {
      const before = await look(sel);
      await page.locator(sel).first().hover();
      await page.waitForTimeout(300);
      expect(await look(sel), sel).not.toBe(before);
      const d = await dur(sel);
      expect(d, sel).toBeGreaterThanOrEqual(120);
      expect(d, sel).toBeLessThanOrEqual(240);
      await page.mouse.move(0, 0);
    }
    await ready(page, '/exams/amc10/2023a');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    const bubble = '[data-n="2"] .track .tile';
    const span = `${bubble} > span`;
    const before = await look(span);
    await page.locator(bubble).first().hover();
    await page.waitForTimeout(300);
    expect(await look(span)).not.toBe(before);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page, '/p/o-0001');
    expect(await dur('.choice')).toBe(0);
    expect(await dur('.btn')).toBe(0);
  });

  test('Submit: the disabled look with nothing chosen; busy keeps its width (8.5-21)', async ({ page }) => {
    await ready(page, '/p/o-0001');
    await hydrated(page);
    const submit = page.getByRole('button', { name: 'Submit', exact: true });
    await expect(submit).toHaveAttribute('data-empty', 'true');
    // CMPR-04: the empty primary is an outlined white pill, distinct from the --surface-2 secondary.
    await expect(submit).toHaveCSS('background-color', LIGHT.surface as string);
    await expect(submit).toHaveCSS('color', LIGHT['ink-3'] as string);
    await page.getByRole('radio', { name: new RegExp(`^\\(${WRONG1}\\)`) }).check();
    await expect(submit).not.toHaveAttribute('data-empty', 'true');
    const w = await submit.evaluate((e) => e.getBoundingClientRect().width);
    await page.route('**/api/grade', async (r) => {
      await new Promise((res) => setTimeout(res, 800));
      await r.continue();
    });
    await submit.click();
    const busy = page.locator('[data-focus="submit"][aria-busy="true"]');
    await expect(busy).toHaveText(/Checking/);
    expect(Math.abs((await busy.evaluate((e) => e.getBoundingClientRect().width)) - w)).toBeLessThanOrEqual(
      1,
    );
    await expect(page.getByTestId('retry-note')).toBeVisible();
  });

  test('radii stay on the scale; dialogs have a shadow and 16 px corners (8.5-22, 8.5-23)', async ({
    page,
  }) => {
    const allowed = new Set([0, 4, 6, 8, 12, 16, 999]);
    for (const path of ['/p/o-0001', '/problems', '/settings', '/exams/amc10/2023a']) {
      await ready(page, path);
      const odd = await page.evaluate(() =>
        [...document.querySelectorAll('main *')]
          .map((e) => ({ e, r: getComputedStyle(e).borderTopLeftRadius, w: e.getBoundingClientRect().width }))
          .filter(({ r }) => !r.endsWith('%'))
          .map(({ e, r, w }) => ({ tag: `${e.tagName}.${e.className}`, r: Number.parseFloat(r), w })),
      );
      for (const o of odd) {
        // A pill is any radius of at least half the box; 50 % circles report px in some engines.
        if (o.r >= 999 || o.r * 2 >= Math.min(o.w, 44)) continue;
        expect(allowed.has(o.r), `${path}: ${o.tag} radius ${o.r}`).toBe(true);
      }
    }
    const btns = await page
      .locator('main .btn')
      .evaluateAll((els) =>
        els
          .filter((e) => e.getBoundingClientRect().width > 0)
          .map((e) => Number.parseFloat(getComputedStyle(e).borderTopLeftRadius)),
      );
    for (const r of btns) expect(r).toBeGreaterThanOrEqual(22);
    await expect(page.locator('.card').first()).toHaveCSS('border-top-left-radius', '16px');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    await page.getByTestId('sheet-header').getByRole('button', { name: 'Submit sheet' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    const d = await dlg.evaluate((e) => ({
      shadow: getComputedStyle(e).boxShadow,
      radius: getComputedStyle(e).borderTopLeftRadius,
      first: getComputedStyle(e.firstElementChild as Element).marginTop,
    }));
    expect(d.shadow).not.toBe('none');
    expect(d.radius).toBe('16px');
    expect(d.first).toBe('0px');
  });

  for (const [w, size] of [
    [390, 44],
    [1280, 36],
  ] as const) {
    test(`sheet bubbles at ${w}: ${size} px drawn tile, 44 px hit area, nothing filled when blank (8.5-24)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: w, height: 844 });
      await ready(page, '/exams/amc10/2023a');
      await page.getByRole('button', { name: 'Fill in untimed' }).click();
      const row = page.locator('[data-n="3"]');
      const m = await row.evaluate((r) => {
        const tile = r.querySelector('.track .tile') as HTMLElement;
        const input = tile.querySelector('input') as HTMLElement;
        const circle = tile.querySelector('span') as HTMLElement;
        return {
          tile: tile.getBoundingClientRect().width,
          hit: input.getBoundingClientRect().width,
          circle: circle.getBoundingClientRect().width,
          filled: [...r.querySelectorAll('.tile > span')].filter(
            (s) => getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)',
          ).length,
        };
      });
      expect(m.tile).toBe(size);
      expect(m.hit).toBe(44);
      expect(m.circle).toBe(36);
      expect(m.filled).toBe(0);
    });
  }
});

test('§8.6 no placeholder signals on the bank and exam pages (8.6-25)', async ({ page }) => {
  for (const path of ['/problems', '/exams/amc10/2023a', '/exams/aime/2024i']) {
    await ready(page, path);
    if (path === '/problems') await expect(page.getByTestId('result-count')).toHaveText(/^\d+ problems$/);
    // Visible text only (innerText), as a reader sees it.
    // biome-ignore lint/performance/useDomNodeTextContent: hidden text must not count
    const text = await page.locator('main').innerText();
    expect(text, path).not.toMatch(/no problems yet|No exams here yet|\(soon\)|\(0\)/i);
  }
});

test('§3.9 blank rows collapse into one line and a strip link opens them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/exams/amc10/2023a');
  await gradeExam(page);
  await expect(page.getByTestId('blank-summary')).toHaveText(/Blank \(17\): #9–25/);
  await expect(page.locator('#result-p20')).toBeHidden();
  await page.getByRole('link', { name: 'Problem 20: blank' }).click();
  await expect(page.locator('#result-p20')).toBeVisible();
  await expect(page.locator('#result-p20')).toBeFocused();
  expect(LETTERS.length).toBe(5);
});

// ------------------------------------------------------------------ round A fixes (fixes-A.md) ----

test('CMPR-01: one mouse click selects each figure-choice tile at 1280 × 800, and the page does not move', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/p/o-0005');
  await hydrated(page);
  for (const l of LETTERS) {
    const before = await page.evaluate(() => window.scrollY);
    const tile = page.locator(`li[data-choice="${l}"] .choice`);
    const b = await tile.boundingBox();
    if (!b) throw new Error(`tile ${l} not drawn`);
    // A real press where the tile is drawn (no auto-scroll by Playwright first).
    if (b.y + b.height / 2 > 800) await tile.scrollIntoViewIfNeeded();
    const box = (await tile.boundingBox()) ?? b;
    const y0 = await page.evaluate(() => window.scrollY);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(`li[data-choice="${l}"] input`)).toBeChecked();
    expect(await page.evaluate(() => window.scrollY), `tile ${l}`).toBe(y0);
    expect(before).toBeLessThanOrEqual(y0);
  }
});

for (const w of [360, 390]) {
  test(`CMPR-02: the running-exam header stays inside its card at ${w} px with 11 answers`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: 800 });
    await ready(page, '/exams/amc10/2023a');
    await page.getByRole('button', { name: 'Fill in untimed' }).click();
    for (let n = 1; n <= 11; n++)
      await page
        .getByRole('radiogroup', { name: `Problem ${n}`, exact: true })
        .getByRole('radio', { name: 'C', exact: true })
        .check();
    await expect(page.getByTestId('answered-count')).toContainText('11/25');
    const m = await page.evaluate(() => {
      const card = (document.querySelector('[data-testid="sheet"]') as HTMLElement).getBoundingClientRect();
      const menu = (document.querySelector('.sheet-header .overflow') as HTMLElement).getBoundingClientRect();
      return {
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        right: menu.right,
        cardRight: card.right,
      };
    });
    expect(m.sw).toBeLessThanOrEqual(m.cw);
    expect(m.right).toBeLessThanOrEqual(m.cardRight + 0.5);
  });
}

test('CMPR-03: an out-of-range AIME answer marks the field invalid, with the message right under it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/p/o-0002');
  await hydrated(page);
  const field = page.getByRole('textbox', { name: 'A whole number from 0 to 999' });
  await field.fill('1234');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  const err = page.locator('[data-field-error]');
  await expect(err).toHaveText('Enter a whole number from 0 to 999.');
  const gap = await page.evaluate(() => {
    const f = (document.querySelector('.int-answer input') as HTMLElement).getBoundingClientRect();
    const e = (document.querySelector('[data-field-error]') as HTMLElement).getBoundingClientRect();
    return e.top - f.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(16);
  await expect(field).toHaveCSS('border-top-color', LIGHT.danger as string);
  // Typing again clears it.
  await field.fill('12');
  await expect(field).not.toHaveAttribute('aria-invalid', 'true');
  // A wrong grade shows the --wrong ring on a readable field, not the disabled look.
  const { KEYS } = loadKeys();
  const key = KEYS['o-0002']?.answer ?? '0';
  await field.fill(key === '12' ? '13' : '12');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByTestId('retry-note')).toBeVisible();
  await expect(field).toHaveCSS('border-top-color', LIGHT.wrong as string);
  await expect(field).toHaveCSS('background-color', LIGHT.surface as string);
});

test('CMPR-05: a miss keeps its "Tried" mark after the card is solved on the second try', async ({
  page,
}) => {
  await ready(page, '/p/o-0001');
  await hydrated(page);
  await page.getByRole('radio', { name: new RegExp(`^\\(${WRONG1}\\)`) }).check();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.waitForTimeout(550);
  await page.getByRole('radio', { name: new RegExp(`^\\(${ANSWER1}\\)`) }).check();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.locator(`li[data-choice="${ANSWER1}"] .choice-mark`)).toHaveText('Correct answer');
  await expect(page.locator(`li[data-choice="${WRONG1}"] .choice-mark`)).toHaveText('Tried');
});

for (const choice of ['light', 'dark'] as const) {
  test(`COL-12: the ${choice} theme from Settings applies on every page, before first paint`, async ({
    page,
  }) => {
    const other = choice === 'light' ? 'dark' : 'light';
    // The device asks for the other scheme; the stored choice wins.
    await page.emulateMedia({ colorScheme: other });
    await ready(page, '/settings');
    await page
      .getByTestId('theme-choice')
      .getByText(choice === 'light' ? 'Light' : 'Dark')
      .click();
    const want = T(choice).paper as string;
    await expect(page.locator('body')).toHaveCSS('background-color', want);
    await page.goto('/p/o-0001');
    // Already set on <html> by the inline script, before the stylesheet paints.
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(choice);
    await expect(page.locator('body')).toHaveCSS('background-color', want);
    await page.goto('/settings');
    await page.getByTestId('theme-choice').getByText('System').click();
    await expect(page.locator('body')).toHaveCSS('background-color', T(other).paper as string);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();
  });
}

// ------------------------------------------------------------------ round B fixes (fixes-B.md) ----

const ALL_PROBLEMS = JSON.parse(readFileSync(`${WEB}src/data/generated/problems.json`, 'utf8')) as {
  slug: string;
  format: string;
}[];

test('CMPB-01: no AIME problem shows an error mark before any input', async ({ page }) => {
  const aime = ALL_PROBLEMS.filter((p) => p.format === 'int_0_999');
  expect(aime.length).toBeGreaterThan(0);
  for (const w of [390, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const p of aime) {
      await ready(page, `/p/${p.slug}`);
      await hydrated(page);
      const box = await page.locator('[data-field-error]').evaluate((e) => {
        const r = e.getBoundingClientRect();
        return { w: r.width, h: r.height, display: getComputedStyle(e).display };
      });
      expect(box.w * box.h, `${p.slug} at ${w}: ${JSON.stringify(box)}`).toBe(0);
      // Nothing in the field's fieldset is in the danger colour.
      const danger = await page.locator('fieldset.answer-inputs').evaluate((f, red) => {
        return [...f.querySelectorAll('*')].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && getComputedStyle(e).color === red;
        }).length;
      }, LIGHT.danger as string);
      expect(danger, p.slug).toBe(0);
    }
  }
});

for (const [w, h] of [
  [1280, 800],
  [390, 844],
] as const) {
  test(`CMPB-02: pressing an empty Submit at ${w} never moves it`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ready(page, '/p/o-0001');
    await hydrated(page);
    const submit = page.getByRole('button', { name: 'Submit', exact: true });
    const before = await submit.boundingBox();
    if (!before) throw new Error('Submit not drawn');
    await page.mouse.click(before.x + before.width / 2, before.y + before.height / 2);
    await expect(page.locator('.answer-bar .field-error')).toHaveText(/Choose an answer first/);
    const after = await submit.boundingBox();
    expect(Math.abs((after?.x ?? 0) - before.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((after?.y ?? 0) - before.y)).toBeLessThanOrEqual(0.5);
    // A second press on the same spot still lands on Submit.
    const hit = await page.evaluate(
      ([x, y]) =>
        (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('button')?.textContent ?? '',
      [before.x + before.width / 2, before.y + before.height / 2] as const,
    );
    expect(hit).toContain('Submit');
  });
}

test('RB-COL-04: accent-coloured text is under 5 % of the visible text on /p', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/p/o-0001');
  await hydrated(page);
  const share = await page.evaluate((accent) => {
    let all = 0;
    let acc = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const t = (n.textContent ?? '').replace(/\s+/g, '');
      if (!el || !t) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue;
      if (el.closest('.visually-hidden, [hidden], dialog:not([open]), [aria-hidden="true"]')) continue;
      all += t.length;
      if (cs.color === accent) acc += t.length;
    }
    return acc / all;
  }, LIGHT.accent as string);
  expect(share).toBeLessThan(0.05);
});

test('RB-COL-03: the browser chrome colour follows the chosen theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await ready(page, '/settings');
  await page.getByTestId('theme-choice').getByText('Dark').click();
  const metas = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => m.content),
    );
  expect(new Set(await metas())).toEqual(new Set(['#0b100d']));
  await page.goto('/p/o-0001');
  expect(new Set(await metas())).toEqual(new Set(['#0b100d']));
  await page.goto('/settings');
  await page.getByTestId('theme-choice').getByText('System').click();
  expect(await metas()).toEqual(['#f1f5f3', '#0b100d']);
});

test('RB-COL-01: the chosen theme segment is filled with the selection ink', async ({ page }) => {
  await ready(page, '/settings');
  const checked = page.getByTestId('theme-choice').locator('label:has(input:checked)');
  await expect(checked).toHaveCSS('background-color', LIGHT.action as string);
  await expect(checked).toHaveCSS('color', LIGHT['on-action'] as string);
});

// Real-library fix round (docs/reviews/m2/realA-*.md), checked on the fixture's Tier C problems.
test.describe('realA fixes', () => {
  test('CMP-RA-01: showing the answer keeps the stacked statement at reading width (1280)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/p/amc10-1999z-1');
    const width = () =>
      page
        .locator('.statement')
        .first()
        .evaluate((e) => e.getBoundingClientRect().width);
    const before = await width();
    expect(before).toBeGreaterThanOrEqual(560);
    await page
      .getByRole('button', { name: /Show answer/ })
      .first()
      .click();
    await page.getByRole('button', { name: 'Show the answer' }).click();
    await expect(page.getByTestId('answer')).toBeVisible();
    expect(await width()).toBeGreaterThanOrEqual(before - 1);
  });

  test('COL-R01: a filled difficulty bar shows its ramp colour, not the empty track', async ({ page }) => {
    await page.goto('/p/amc10-1999z-1');
    const bar = page.locator('.dmeter-bar[class*="ramp-"]').first();
    await expect(bar).toHaveCount(1);
    const { bg, ramp } = await bar.evaluate((e) => {
      const n = /ramp-(\d)/.exec(e.className)?.[1] ?? '0';
      const probe = document.createElement('span');
      probe.style.background = `var(--ramp-${n})`;
      document.body.append(probe);
      const r = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { bg: getComputedStyle(e).backgroundColor, ramp: r };
    });
    expect(bg).toBe(ramp);
  });

  test('TYPO-R01: KaTeX is 1.1em of its text on exam pages too', async ({ page }) => {
    for (const path of ['/exams/amc10/1999z', '/p/amc10-1999z-1']) {
      await page.goto(path);
      const ratio = await page
        .locator('.statement .katex')
        .first()
        .evaluate(
          (k) =>
            Number.parseFloat(getComputedStyle(k).fontSize) /
            Number.parseFloat(getComputedStyle(k.parentElement as Element).fontSize),
        );
      expect(Math.abs(ratio - 1.1), path).toBeLessThanOrEqual(0.01);
    }
  });

  test('EXAM-RA-01/02: the running exam header is opaque and its page head is off screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/exams/amc10/1999z');
    await page.getByRole('button', { name: 'Start timed exam' }).click();
    await expect(page.getByTestId('split-exam')).toBeVisible();
    const bg = await page
      .locator('.split-exam > .sheet-header')
      .evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(bg).not.toMatch(/\/ 0\.|rgba\(.*, 0\.\d+\)/);
    expect(
      await page.locator('main .exam-head h1').evaluate((e) => e.getBoundingClientRect().width),
    ).toBeLessThanOrEqual(1);
    await expect(page.getByTestId('q-next-big')).toBeVisible();
  });
});
