// Site identity and address.
//
// Brand (visual spec §5.1): the product name lives here and nowhere else. The title, the wordmark,
// the footer, the landing lede and the generated /manifest.webmanifest all read SITE_NAME, so a rename
// is a one-line change.

/** The product name. Rename the product here and nowhere else. */
export const SITE_NAME = 'Lemma';
export const SITE_DESCRIPTOR = 'Contest math practice';
export const SITE_PROMISE = 'Free contest math practice. No account; your answers stay on this device.';
export const SITE_DESCRIPTION =
  'Past contest problems from AMC 8 to the IMO, with timed, graded mock exams. No account; your answers stay on this device.';

/** Counts on the page use thousands separators (TYPO-R05): 16,811, not 16811. */
const COUNT = new Intl.NumberFormat('en-US');
export function fmtCount(n: number): string {
  return COUNT.format(n);
}

/** "1 exam", "12 exams" (BRAND-RA-06). */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${fmtCount(n)} ${n === 1 ? one : many}`;
}
export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: ${SITE_DESCRIPTOR}`;
}

// The site's public address (WEB-10, layout spec §6) is `site` in astro.config.mjs. If it is ever set back
// to the placeholder https://trainer.invalid, nothing that needs the address (canonical links, the
// sitemap, robots.txt's Sitemap line) is emitted.
const PLACEHOLDER_HOST = 'trainer.invalid';

/** The configured site URL, or null while it is the placeholder. */
export function publicSite(site: URL | undefined): URL | null {
  if (!site || site.hostname === PLACEHOLDER_HOST) return null;
  return site;
}

/** Pages worth listing in a sitemap (not /offline, the 404 page or /settings, which has nothing to find). */
export function sitemapPaths(exams: string[], problems: string[]): string[] {
  return [
    '/',
    '/exams',
    '/problems',
    '/shuffle',
    '/diagnostic',
    '/mini',
    '/about/difficulty',
    '/about/sources',
    ...exams,
    ...problems,
  ];
}
