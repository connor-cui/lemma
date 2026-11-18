// AT-M1-08: 0 securitypolicyviolation events on every template (the listener is installed by the
// shared fixture for every test), and KaTeX struts render under the CSP: a screenshot of the
// statement matches a no-CSP baseline pixel for pixel. Also checks the CSP that is actually delivered.
import { decodePng } from '../packages/render/src/png';
import { expect, test } from './fixtures';

const TEMPLATES = [
  '/',
  '/exams',
  '/problems?c=aime',
  '/p/o-0001',
  '/p/o-0002',
  '/p/o-0003',
  '/p/o-0004',
  '/exams/amc10/2023a',
  '/exams/aime/2024i',
  '/about/difficulty',
  '/about/sources',
  '/settings',
  '/no-such-page',
];

test('every template loads with zero CSP violations', async ({ page }) => {
  for (const path of TEMPLATES) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
    expect(csp, path).toContain("default-src 'self'");
    expect(csp, path).toContain("object-src 'none'");
    expect(csp, path).toContain("style-src-attr 'unsafe-inline'");
    expect(csp, path).not.toContain('unsafe-eval');
    expect(csp, path).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  }
  // Pages that run code paths on interaction: open a figure, grade an answer, load the curve table.
  await page.goto('/p/o-0004');
  await page.getByRole('button', { name: 'Enlarge figure 1' }).click();
  await page.keyboard.press('Escape');
  await page.getByText('Curve as a table').click();
});

test('HTML responses carry the _headers policy', async ({ request }) => {
  const res = await request.get('/p/o-0001');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['permissions-policy']).toContain('screen-wake-lock=(self)');
  const svg = await request.get('/d/9cf3f36e80e48dc8ea8d6088c398ca9ce9265adb8e4c5a1d0787442b74d82a37.svg');
  const sh = svg.headers();
  expect(sh['content-type']).toBe('image/svg+xml');
  expect(sh['x-content-type-options']).toBe('nosniff');
  expect(sh['content-security-policy']).toBe(
    "default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'",
  );
});

test('KaTeX struts render under the CSP exactly as without it', async ({ page }) => {
  const shoot = async () => {
    await page.goto('/p/o-0003');
    await page.evaluate(() => document.fonts.ready);
    const struts = await page
      .locator('.katex-strut')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).getBoundingClientRect().height));
    expect(struts.length).toBeGreaterThan(0);
    expect(Math.min(...struts)).toBeGreaterThan(0);
    return decodePng(new Uint8Array(await page.locator('.statement').screenshot()));
  };
  const withCsp = await shoot();
  // Baseline: the same page with the CSP <meta> removed in transit.
  await page.route('**/p/o-0003', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/<meta http-equiv="content-security-policy"[^>]*>/, '');
    await route.fulfill({ response: res, body });
  });
  const baseline = await shoot();
  expect([withCsp.width, withCsp.height]).toEqual([baseline.width, baseline.height]);
  let diff = 0;
  for (let i = 0; i < withCsp.data.length; i++) if (withCsp.data[i] !== baseline.data[i]) diff++;
  expect(diff).toBe(0);
});
