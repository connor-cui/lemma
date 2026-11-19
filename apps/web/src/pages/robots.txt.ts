// /robots.txt (WEB-10): allow everything; point to the sitemap once the site has a real address.
import type { APIRoute } from 'astro';
import { publicSite } from '../lib/site';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const pub = publicSite(site);
  const lines = ['User-agent: *', 'Allow: /'];
  if (pub) lines.push(`Sitemap: ${new URL('/sitemap.xml', pub).href}`);
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
