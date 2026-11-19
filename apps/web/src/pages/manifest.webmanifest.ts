// /manifest.webmanifest (visual spec §5.1): generated at build time so the installed app's name reads
// SITE_NAME. Same URL and fields as the old static file; the service worker precaches it as before.
import type { APIRoute } from 'astro';
import { pageTitle, SITE_DESCRIPTION, SITE_NAME } from '../lib/site';

export const prerender = true;

/** Page tint (`--paper`, light). Also the background while the installed app starts. */
const PAPER = '#f6f5f2';

export const GET: APIRoute = () => {
  const manifest = {
    id: '/',
    name: pageTitle(),
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: '/?app=1',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    lang: 'en',
    dir: 'ltr',
    background_color: PAPER,
    theme_color: PAPER,
    categories: ['education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
  return new Response(`${JSON.stringify(manifest, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
