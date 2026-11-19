// Cross-engine smoke (Chromium, WebKit, Firefox) and AT-M1-23 outbound isolation: walking every page and
// main flow makes no request to any host but our origin (the shared fixture asserts the network log);
// every external link is a plain new-tab link with rel="noopener noreferrer" and says it opens
// another site.
import { expect, test } from './fixtures';

const PAGES = [
  '/',
  '/exams',
  '/problems',
  '/p/o-0001',
  '/p/o-0002',
  '/p/o-0003',
  '/p/o-0004',
  '/p/o-0005',
  '/exams/amc10/2023a',
  '/exams/aime/2024i',
  '/about/difficulty',
  '/about/sources',
  '/settings',
];

test('every page renders, and external links are isolated', async ({ page, netlog, baseURL }) => {
  for (const p of PAGES) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toHaveCount(1);
    const ext = await page.locator('a[href^="http"]').evaluateAll(
      (els, origin) =>
        els
          .filter((a) => new URL((a as HTMLAnchorElement).href).origin !== origin)
          .map((a) => ({
            href: (a as HTMLAnchorElement).href,
            rel: a.getAttribute('rel') ?? '',
            // The attribution line is sanitized HTML inserted verbatim (REN-B-10), so its note is the
            // sentence right after the link, not inside it (deviations-web.md, round B).
            name: a.closest('p.attribution')
              ? (a.closest('p.attribution')?.textContent ?? '')
              : (a.textContent ?? ''),
          })),
      baseURL,
    );
    for (const a of ext) {
      expect(a.rel, a.href).toContain('noopener');
      expect(a.rel, a.href).toContain('noreferrer');
      expect(a.name, a.href).toContain('opens another site');
    }
  }
  expect(netlog.urls.length).toBeGreaterThan(20);
});

test('fixture-key banner shows on placeholder-keyed exams', async ({ page }) => {
  await page.goto('/exams/amc10/2023a');
  await expect(page.getByTestId('fixture-banner')).toHaveText(/Practice answer key: still being checked\./);
  await page.goto('/exams');
  await expect(page.getByTestId('fixture-banner')).toBeVisible();
  await page.goto('/p/o-0001');
  await expect(page.getByTestId('fixture-banner')).toHaveCount(0);
});
