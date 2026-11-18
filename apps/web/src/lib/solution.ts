// Tier O hints and solutions (§8.6 step 2–3, §10.5 /api/solution). Pure logic; keys passed in.
import './zod-csp';
import { duplicateJsonKey } from '@trainer/core/json';
import { z } from 'zod';
import { isJsonContentType, json, type RateLimiter, rateLimited, readBodyCapped, sameOrigin } from './grade';

export { json };

export type SolutionTable = Record<
  string,
  { hints: { level: number; html: string }[]; solution_html: string }
>;

const SolutionRequestSchema = z
  .object({
    problem_id: z.string().min(1).max(64),
    /** 0 = the written solution; 1 and 2 = the hint ladder. */
    level: z.number().int().min(0).max(2),
    /** §10.5: set when the solution is opened before an attempt. Accepted and echoed (GRD-A-08). */
    reveal: z.boolean().optional(),
  })
  .strict();

export async function handleSolution(
  request: Request,
  table: SolutionTable,
  opts: { limiter?: RateLimiter } = {},
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, { Allow: 'POST' });
  if (!sameOrigin(request)) return json(403, { error: 'cross-origin request refused' });
  if (await rateLimited(request, opts.limiter, 'solution')) {
    return json(429, { error: 'too many requests' }, { 'Retry-After': '60' });
  }
  if (!isJsonContentType(request.headers.get('Content-Type'))) return json(415, { error: 'expected JSON' });
  const body = await readBodyCapped(request);
  if (!body.ok) return json(body.status, { error: body.error });
  if (duplicateJsonKey(body.text) !== null) return json(400, { error: 'duplicate key' });
  let raw: unknown;
  try {
    raw = JSON.parse(body.text);
  } catch {
    return json(400, { error: 'invalid JSON' });
  }
  const parsed = SolutionRequestSchema.safeParse(raw);
  if (!parsed.success) return json(400, { error: 'invalid request' });
  const { problem_id, level, reveal } = parsed.data;
  const entry = Object.hasOwn(table, problem_id) ? table[problem_id] : undefined;
  if (!entry) return json(404, { error: 'no solution for this problem' });
  const echo = reveal === undefined ? {} : { reveal };
  if (level === 0) return json(200, { problem_id, level, html: entry.solution_html, ...echo });
  const hint = entry.hints.find((h) => h.level === level);
  if (!hint) return json(404, { error: 'no such hint' });
  return json(200, { problem_id, level, html: hint.html, levels: entry.hints.length, ...echo });
}
