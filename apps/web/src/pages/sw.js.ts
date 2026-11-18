// /sw.js, generated per release (GRD-B-04): the release id is in the cache name, so each deploy
// installs a new worker that purges every older cache on activate. Prerendered to dist/client/sw.js;
// public/_headers serves it with Cache-Control: no-cache.
import type { APIRoute } from 'astro';
import { META } from '../lib/data';
import { serviceWorkerSource } from '../lib/sw-source';

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(serviceWorkerSource(META.release_id), {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
