// POST /api/grade: batched, stateless grading (§10.5). On demand in the Worker; keys stay in its bundle.
// The `API_RL` rate-limit binding (wrangler.jsonc, §13.1) caps each client at 30 requests a minute.

import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { handleGrade, json, limiterFrom } from '../../lib/grade';
import { EXAMS, KEYS } from '../../lib/keys.generated';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handleGrade(request, KEYS, EXAMS, { limiter: limiterFrom(env) });

export const ALL: APIRoute = () => json(405, { error: 'method not allowed' }, { Allow: 'POST' });
