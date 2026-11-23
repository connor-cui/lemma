// POST /api/ask: the Ask Lemma tutor (docs/m2/chatbot.md). Pure handler logic, so the route and the unit
// tests run the same code. It calls Workers AI through the Worker's `AI` binding, which on the Workers
// Free plan has a daily free allocation and fails (never bills) past it. This module never imports
// keys.generated.ts: the tutor has no answer key to leak.
import './zod-csp';
import { duplicateJsonKey } from '@trainer/core';
import { z } from 'zod';
import {
  API_HEADERS,
  isJsonContentType,
  json,
  type RateLimiter,
  rateLimited,
  readBodyCapped,
  sameOrigin,
} from './grade';
import { type AssetFetcher, loadProblemText, PROBLEM_ID } from './problem-text';
import { systemPrompt } from './tutor-prompt';

/** Strongest math model in the Workers AI catalog that the Free plan can call (docs/m2/chatbot.md). */
export const DEFAULT_MODEL = '@cf/openai/gpt-oss-120b';
/** Models `TUTOR_MODEL` may pick instead; anything else falls back to the default. */
export const ALLOWED_MODELS: readonly string[] = [
  '@cf/openai/gpt-oss-120b',
  '@cf/openai/gpt-oss-20b',
  '@cf/qwen/qwq-32b',
  '@cf/qwen/qwen3-30b-a3b-fp8',
];

export const MAX_MESSAGES = 16;
export const MAX_MESSAGE_CHARS = 2000;
export const MAX_TOTAL_CHARS = 12_000;
/** Messages sent to the model: the latest ones only, which keeps input neurons bounded. */
export const CONTEXT_MESSAGES = 8;
/** Output cap, reasoning included (gpt-oss reasons before it answers; both are billed as output). */
export const MAX_OUTPUT_TOKENS = 1536;
export const MAX_ASK_BODY_BYTES = 32 * 1024;

export const AskRequestSchema = z
  .object({
    messages: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_MESSAGES),
    problemId: z.string().max(96).regex(PROBLEM_ID).optional(),
  })
  .strict();

export type AskRequest = z.infer<typeof AskRequestSchema>;

/** The subset of the Workers AI binding used here. */
export interface AiBinding {
  run: (model: string, input: Record<string, unknown>) => Promise<unknown>;
}

export interface AskDeps {
  ai?: AiBinding;
  limiter?: RateLimiter;
  assets?: AssetFetcher;
  model?: string;
}

/** Friendly words for each failure; the island shows `message` as is. */
export const MESSAGES = {
  resting:
    'The tutor is resting until tomorrow: today’s free allowance is used up. It comes back at 00:00 UTC. Your problems and answers still work.',
  off: 'The tutor is resting: it isn’t switched on for this copy of Lemma yet. Your problems and answers still work.',
  busy: 'You’re asking quickly. Wait a minute, then try again.',
  error: 'The tutor couldn’t answer just now. Try again in a minute.',
  empty: 'The tutor ran out of room while thinking. Try a shorter or more specific question.',
} as const;

/** Seconds until the next 00:00 UTC, when the free allocation resets. */
export function secondsToUtcMidnight(now: number = Date.now()): number {
  const d = new Date(now);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return Math.max(60, Math.ceil((next - now) / 1000));
}

/** True when a Workers AI error means the daily free allocation is spent (error 4006 and kin). */
export function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /\b4006\b|neurons?\b|free allocation|quota/i.test(msg);
}

/**
 * True when the binding exists but can't reach Workers AI: `wrangler dev --local` ("Binding AI needs to
 * be run remotely") or no Cloudflare login.
 */
export function isOffError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /run remotely|not logged in|CLOUDFLARE_API_TOKEN|authenticat|unauthori[sz]ed/i.test(msg);
}

function failure(status: number, code: keyof typeof MESSAGES, extra: Record<string, string> = {}): Response {
  return json(status, { error: code, message: MESSAGES[code] }, extra);
}

/**
 * The text a model output adds, in any of the shapes Workers AI returns: classic `{response}`, OpenAI
 * chat chunks (`choices[0].delta.content` / `message.content`) or Responses-API events. Reasoning
 * fields are never read, so the model's private reasoning is not shown.
 */
export function textOf(obj: unknown): string {
  if (!obj || typeof obj !== 'object') return '';
  const o = obj as Record<string, unknown>;
  if (typeof o.response === 'string') return o.response;
  const choice = Array.isArray(o.choices) ? (o.choices[0] as Record<string, unknown> | undefined) : undefined;
  if (choice) {
    const delta = choice.delta as Record<string, unknown> | undefined;
    if (typeof delta?.content === 'string') return delta.content;
    const message = choice.message as Record<string, unknown> | undefined;
    if (typeof message?.content === 'string') return message.content;
    if (typeof choice.text === 'string') return choice.text;
  }
  if (o.type === 'response.output_text.delta' && typeof o.delta === 'string') return o.delta;
  if (Array.isArray(o.output)) {
    let s = '';
    for (const item of o.output as Record<string, unknown>[]) {
      if (item?.type !== 'message' || !Array.isArray(item.content)) continue;
      for (const c of item.content as Record<string, unknown>[]) {
        if (c?.type === 'output_text' && typeof c.text === 'string') s += c.text;
      }
    }
    return s;
  }
  return '';
}

/**
 * Hides a leading `<think>…</think>` block (QwQ and Qwen3 write their reasoning inline). Feed it chunks;
 * it returns the visible part of each.
 */
export function thinkFilter(): (chunk: string) => string {
  let buf = '';
  let state: 'start' | 'think' | 'open' = 'start';
  return (chunk) => {
    if (state === 'open') return chunk;
    buf += chunk;
    if (state === 'start') {
      const lead = buf.trimStart();
      if (lead.length < 7 && '<think>'.startsWith(lead)) return '';
      if (!lead.startsWith('<think>')) {
        state = 'open';
        const out = buf;
        buf = '';
        return out;
      }
      state = 'think';
    }
    const end = buf.indexOf('</think>');
    if (end < 0) return '';
    state = 'open';
    const out = buf.slice(end + 8).replace(/^\s+/, '');
    buf = '';
    return out;
  };
}

const enc = new TextEncoder();
const sse = (event: string | null, data: unknown) =>
  enc.encode(`${event ? `event: ${event}\n` : ''}data: ${JSON.stringify(data)}\n\n`);

/**
 * Re-emits the model's SSE stream in Lemma's own small format: `data: {"t": "<text>"}` per piece, then
 * `event: done` or `event: error` with `{message}`. The island only ever parses this shape, whatever
 * the model's own chunk format is.
 */
export function relayStream(upstream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const reader = upstream.getReader();
  const dec = new TextDecoder();
  const visible = thinkFilter();
  let pending = '';
  let sent = 0;
  let finished = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const finish = (event: 'done' | 'error', data: unknown) => {
        if (finished) return;
        finished = true;
        controller.enqueue(sse(event, data));
        controller.close();
      };
      try {
        // Loop until this pull enqueues something: a pull that resolves with nothing queued may not be
        // called again while a read is waiting.
        for (let queued = false; !queued && !finished; ) {
          const { done, value } = await reader.read();
          if (done) {
            if (sent === 0) finish('error', { error: 'empty', message: MESSAGES.empty });
            else finish('done', {});
            return;
          }
          pending += dec.decode(value, { stream: true });
          const lines = pending.split(/\r?\n/);
          pending = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '' || data === '[DONE]') continue;
            let obj: unknown;
            try {
              obj = JSON.parse(data);
            } catch {
              continue;
            }
            const err = (obj as { error?: unknown } | null)?.error;
            if (err) {
              const quota = isQuotaError(typeof err === 'string' ? err : JSON.stringify(err));
              await reader.cancel().catch(() => undefined);
              finish('error', {
                error: quota ? 'resting' : 'error',
                message: MESSAGES[quota ? 'resting' : 'error'],
              });
              return;
            }
            const t = visible(textOf(obj));
            if (t) {
              sent += t.length;
              queued = true;
              controller.enqueue(sse(null, { t }));
            }
          }
        }
      } catch {
        finish('error', { error: 'error', message: MESSAGES.error });
      }
    },
    cancel(reason) {
      return reader.cancel(reason).catch(() => undefined);
    },
  });
}

/** Validated messages, trimmed to what the model sees: the latest CONTEXT_MESSAGES, starting with a user turn. */
export function contextMessages(messages: AskRequest['messages']): AskRequest['messages'] {
  let recent = messages.slice(-CONTEXT_MESSAGES);
  while (recent.length > 0 && recent[0]?.role !== 'user') recent = recent.slice(1);
  return recent;
}

/** The full request path: method, origin, rate limit, content type, size, JSON, zod, then the model. */
export async function handleAsk(request: Request, deps: AskDeps = {}): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, { Allow: 'POST' });
  if (!sameOrigin(request)) return json(403, { error: 'cross-origin request refused' });
  if (await rateLimited(request, deps.limiter, 'ask')) return failure(429, 'busy', { 'Retry-After': '60' });
  if (!isJsonContentType(request.headers.get('Content-Type'))) return json(415, { error: 'expected JSON' });
  const body = await readBodyCapped(request, MAX_ASK_BODY_BYTES);
  if (!body.ok) return json(body.status, { error: body.error });
  if (duplicateJsonKey(body.text) !== null) return json(400, { error: 'duplicate key' });
  let raw: unknown;
  try {
    raw = JSON.parse(body.text);
  } catch {
    return json(400, { error: 'invalid JSON' });
  }
  const parsed = AskRequestSchema.safeParse(raw);
  if (!parsed.success) return json(400, { error: 'invalid request' });
  const { messages, problemId } = parsed.data;
  if (messages[messages.length - 1]?.role !== 'user')
    return json(400, { error: 'last message must be the user’s' });
  if (messages.reduce((n, m) => n + m.content.length, 0) > MAX_TOTAL_CHARS) {
    return json(413, { error: 'conversation too long' });
  }
  if (!deps.ai || typeof deps.ai.run !== 'function') return failure(503, 'off');

  const origin = new URL(request.url).origin;
  const text = problemId ? await loadProblemText(deps.assets, origin, problemId) : null;
  const model = deps.model && ALLOWED_MODELS.includes(deps.model) ? deps.model : DEFAULT_MODEL;
  const input = {
    messages: [
      { role: 'system', content: systemPrompt(problemId && text ? { id: problemId, text } : null) },
      ...contextMessages(messages),
    ],
    max_tokens: MAX_OUTPUT_TOKENS,
    temperature: 0.5,
    stream: true,
  };

  let out: unknown;
  try {
    out = await deps.ai.run(model, input);
  } catch (err) {
    if (isQuotaError(err)) return failure(503, 'resting', { 'Retry-After': String(secondsToUtcMidnight()) });
    if (isOffError(err)) return failure(503, 'off');
    return failure(502, 'error');
  }
  if (out instanceof ReadableStream) {
    return new Response(relayStream(out as ReadableStream<Uint8Array>), {
      status: 200,
      headers: {
        ...API_HEADERS,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'X-Accel-Buffering': 'no',
      },
    });
  }
  // No stream from the binding: one JSON reply instead (the island reads both).
  const reply = thinkFilter()(textOf(out)).trim();
  if (!reply) return failure(502, 'empty');
  return json(200, { reply });
}

/** The binding-backed limiter for /api/ask (`ASK_RL`); `TRAINER_RL_OFF = "1"` turns it off, as for /api/grade. */
export function askLimiterFrom(env: Record<string, unknown>): RateLimiter | undefined {
  if (env.TRAINER_RL_OFF === '1') return undefined;
  return env.ASK_RL as RateLimiter | undefined;
}
