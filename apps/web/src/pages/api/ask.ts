// POST /api/ask {messages, problemId?}: the Ask Lemma math tutor (docs/m2/chatbot.md). Workers AI via the
// `AI` binding (free daily allocation; on the Free plan going over it fails, never bills), streamed back
// as SSE. Rate-limited per client by the `ASK_RL` binding. Never imports the answer keys.

import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { type AiBinding, askLimiterFrom, handleAsk } from '../../lib/ask';
import { json } from '../../lib/grade';
import type { AssetFetcher } from '../../lib/problem-text';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handleAsk(request, {
    ai: env.AI as AiBinding | undefined,
    assets: env.ASSETS as AssetFetcher | undefined,
    limiter: askLimiterFrom(env),
    model: typeof env.TUTOR_MODEL === 'string' ? env.TUTOR_MODEL : undefined,
  });

export const ALL: APIRoute = () => json(405, { error: 'method not allowed' }, { Allow: 'POST' });
