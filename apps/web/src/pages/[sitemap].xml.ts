/// <reference types="astro/client" />
// /sitemap.xml, generated at build time (WEB-10). Emitted only when `site` is a real address: while it
// is the placeholder there is no file at all (getStaticPaths returns nothing).
import type { APIRoute, GetStaticPaths } from 'astro';
import { EXAMS, hasOwnPage, PROBLEMS, TEXT_PROBLEMS } from '../lib/data';
import { examPath, problemPath } from '../lib/routes';
import { publicSite, sitemapPaths } from '../lib/site';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  publicSite(new URL(import.meta.env.SITE)) ? [{ params: { sitemap: 'sitemap' } }] : [];

export const GET: APIRoute = ({ site }) => {
  const pub = publicSite(site);
  if (!pub) return new Response('Not found', { status: 404 });
  const paths = sitemapPaths(
    EXAMS.map((e) => examPath(e.exam_id)),
    // The same set /p/[slug] builds: the originals plus every contest problem with a page of its own.
    [...PROBLEMS, ...[...TEXT_PROBLEMS.values()].filter(hasOwnPage)].map((p) => problemPath(p.slug)),
  );
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((p) => `  <url><loc>${new URL(p, pub).href}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
