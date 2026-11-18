// POST /api/solution {problem_id, level, reveal?}: a Tier O hint (level 1, 2) or the written solution
// (level 0), §10.5. Explicit POST only, never GET [R1-36]. The reveal gate is a UX safeguard, not a
// security boundary. Rate-limited per client by the `API_RL` binding (§13.1).

import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { limiterFrom } from '../../lib/grade';
import { SOLUTIONS } from '../../lib/keys.generated';
import { handleSolution, json } from '../../lib/solution';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handleSolution(request, SOLUTIONS, { limiter: limiterFrom(env) });

export const ALL: APIRoute = () => json(405, { error: 'method not allowed' }, { Allow: 'POST' });
