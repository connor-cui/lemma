// Site identity and address.
//
// Brand (visual spec §5.1): the product name lives here and nowhere else. The title, the wordmark,
// the footer, the landing lede and the generated /manifest.webmanifest all read SITE_NAME, so a rename
// is a one-line change.

/** The product name. Rename the product here and nowhere else. */
export const SITE_NAME = 'Lemma';
export const SITE_DESCRIPTOR = 'AMC & AIME practice';
export const SITE_PROMISE = 'Free AMC and AIME practice. No account; your answers stay on this device.';
export const SITE_DESCRIPTION =
  'Practice past AMC and AIME exams from your own copy. Graded, timed, and stored on your device.';
export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: ${SITE_DESCRIPTOR}`;
}

// The site's public address (WEB-10, layout spec §6). Until a real domain exists, `site` in
// astro.config.mjs is the placeholder https://trainer.invalid, and nothing that needs the address
// (canonical links, the sitemap, robots.txt's Sitemap line) is emitted.
const PLACEHOLDER_HOST = 'trainer.invalid';

/** The configured site URL, or null while it is the placeholder. */
export function publicSite(site: URL | undefined): URL | null {
  if (!site || site.hostname === PLACEHOLDER_HOST) return null;
  return site;
}

/** Pages worth listing in a sitemap (not /offline or the 404 page). */
export function sitemapPaths(exams: string[], problems: string[]): string[] {
  return [
    '/',
    '/exams',
    '/problems',
    '/settings',
    '/about/difficulty',
    '/about/sources',
    ...exams,
    ...problems,
  ];
}
