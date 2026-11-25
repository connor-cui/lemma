// POST /api/mini/submit: today's mini (lib/mini-server.ts). On demand in the Worker; keys stay in its bundle.
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { json, limiterFrom } from '../../../lib/grade';
import { KEYS } from '../../../lib/keys.generated';
import { handleMiniSubmit, type MiniDb, poolFromAssets } from '../../../lib/mini-server';

export const prerender = false;

const deps = (request: Request) => {
  const e = env as Record<string, unknown>;
  return {
    db: e.DB as MiniDb | undefined,
    keys: KEYS,
    loadPool: poolFromAssets(
      e.ASSETS as { fetch: (r: string) => Promise<Response> } | undefined,
      request.url,
    ),
    salt: typeof e.MINI_SALT === 'string' && e.MINI_SALT ? e.MINI_SALT : 'lemma-mini',
    limiter: limiterFrom(e),
  };
};

export const POST: APIRoute = ({ request }) => handleMiniSubmit(request, deps(request));

export const ALL: APIRoute = () => json(405, { error: 'method not allowed' }, { Allow: 'POST' });
