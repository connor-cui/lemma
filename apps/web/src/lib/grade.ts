// POST /api/grade (blueprint §10.5, CONTRACTS "API"). Pure handler logic, so the endpoint, the unit
// tests and tools/bench (AT-M1-14) run the same code. Keys are passed in; this module never imports
// keys.generated.ts itself.
import './zod-csp';
import {
  type AnswerKey,
  type Contest,
  duplicateJsonKey,
  foldFullWidth,
  gradeOne,
  normalizeResponse,
  officialScore,
  validateResponse,
} from '@trainer/core';
import { z } from 'zod';

export const MAX_ITEMS = 30;
/** Largest accepted body. 30 items of id + short response fit in well under 4 KB. */
export const MAX_BODY_BYTES = 8 * 1024;

export type KeyTable = Record<string, AnswerKey>;
export type ExamTable = Record<string, { contest: string; problem_ids: string[] }>;

export const GradeRequestSchema = z
  .object({
    exam_id: z.string().min(1).max(64).optional(),
    reveal: z.boolean(),
    items: z
      .array(
        z
          .object({
            problem_id: z.string().min(1).max(64),
            response: z.string().max(16).nullable(),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_ITEMS),
  })
  .strict();

export type GradeRequest = z.infer<typeof GradeRequestSchema>;

export interface GradeResultItem {
  problem_id: string;
  correct: boolean | null;
  answer?: string;
}

export interface GradeResponse {
  results: GradeResultItem[];
  score?: number;
}

export type GradeOutcome = { ok: true; body: GradeResponse } | { ok: false; status: number; error: string };

const CONTESTS: ReadonlySet<string> = new Set(['amc8', 'amc10', 'amc12', 'aime']);

/**
 * A response as the grader reads it: NFKC first, so full-width digits and letters typed with a CJK
 * IME ("１２", "Ｃ") are the ASCII answer they look like (GRD-A-05).
 */
export function canonicalInput(response: string | null): string | null {
  // Only the IME full-width forms (U+FF01–FF5E, U+3000) fold to ASCII. Full NFKC also turned ⑦, ⁷, 𝟕,
  // ㉗ and Ⅽ into answers; those are now refused as invalid responses (GRD-B-14).
  return foldFullWidth(response);
}

/**
 * Grade a validated request. Every problem_id must exist in KEYS; with exam_id, every item must belong
 * to that exam and `score` is returned when the items cover the whole exam. `answer` appears only
 * with `reveal: true` (a null response with reveal is *Show answer*). A response that is neither blank
 * nor a valid answer for its format ("F", "1000", "-7") is refused with 400, never graded as a blank
 * that would earn blank credit (GRD-A-04).
 */
export function gradeRequest(req: GradeRequest, keys: KeyTable, exams: ExamTable): GradeOutcome {
  const seen = new Set<string>();
  for (const it of req.items) {
    if (!Object.hasOwn(keys, it.problem_id)) return { ok: false, status: 400, error: 'unknown problem_id' };
    if (seen.has(it.problem_id)) return { ok: false, status: 400, error: 'duplicate problem_id' };
    seen.add(it.problem_id);
    const key = keys[it.problem_id] as AnswerKey;
    if (!validateResponse(key.format, canonicalInput(it.response)).ok) {
      return { ok: false, status: 400, error: 'invalid response' };
    }
  }
  let exam: { contest: string; problem_ids: string[] } | undefined;
  if (req.exam_id !== undefined) {
    exam = Object.hasOwn(exams, req.exam_id) ? exams[req.exam_id] : undefined;
    if (!exam) return { ok: false, status: 400, error: 'unknown exam_id' };
    const members = new Set(exam.problem_ids);
    for (const it of req.items) {
      if (!members.has(it.problem_id)) return { ok: false, status: 400, error: 'item not in exam' };
    }
  }
  const results: GradeResultItem[] = req.items.map((it) => {
    const key = keys[it.problem_id] as AnswerKey;
    const out: GradeResultItem = {
      problem_id: it.problem_id,
      correct: gradeOne(key, canonicalInput(it.response)),
    };
    if (req.reveal) out.answer = normalizeResponse(key.format, key.answer) ?? key.answer;
    return out;
  });
  const body: GradeResponse = { results };
  if (exam && CONTESTS.has(exam.contest) && exam.problem_ids.every((id) => seen.has(id))) {
    const byId = new Map(results.map((r) => [r.problem_id, r.correct]));
    body.score = officialScore(
      exam.contest as Contest,
      exam.problem_ids.map((id) => byId.get(id) ?? null),
    );
  }
  return { ok: true, body };
}

/** Headers on every Worker response (§13.2); `_headers` does not apply to Worker responses [V-8]. */
export const API_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...API_HEADERS, ...extra } });
}

/** Same-origin only (CONTRACTS): the Origin header must equal the request's own origin. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (origin === null) return false;
  try {
    return origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

/** True only for `application/json`, with or without parameters (not `application/jsonfoo`, GRD-A-17). */
export function isJsonContentType(ct: string | null): boolean {
  if (ct === null) return false;
  return (ct.split(';')[0] ?? '').trim().toLowerCase() === 'application/json';
}

export type BodyRead = { ok: true; text: string } | { ok: false; status: number; error: string };

/**
 * Reads the body as UTF-8 text, refusing it as soon as it passes `limit` bytes (GRD-A-06). A declared
 * Content-Length over the limit (or not a number) is refused before reading; a chunked body is read
 * with a reader and cancelled at the limit, so a large upload costs at most `limit` bytes of buffering.
 */
export async function readBodyCapped(request: Request, limit: number = MAX_BODY_BYTES): Promise<BodyRead> {
  const declared = request.headers.get('Content-Length');
  if (declared !== null) {
    if (!/^[0-9]+$/.test(declared.trim())) return { ok: false, status: 400, error: 'invalid Content-Length' };
    if (Number(declared) > limit) return { ok: false, status: 413, error: 'body too large' };
  }
  const body = request.body;
  if (body === null) return { ok: true, text: '' };
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, status: 413, error: 'body too large' };
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(all) };
  } catch {
    return { ok: false, status: 400, error: 'invalid UTF-8' };
  }
}

/** The subset of the Workers rate-limit binding used here (§13.1, GRD-A-07). */
export interface RateLimiter {
  limit: (opts: { key: string }) => Promise<{ success: boolean }>;
}

/**
 * The limiter to use, from the Worker's bindings. `TRAINER_RL_OFF = "1"` turns limiting off; it is only
 * ever passed on the `wrangler dev` command line by the E2E suite and Lighthouse (`--var
 * TRAINER_RL_OFF:1`), never set in wrangler.jsonc. This replaces the round-A loopback-hostname
 * exemption, which was keyed on the client's Host header (GRD-B-11).
 */
export function limiterFrom(env: Record<string, unknown>): RateLimiter | undefined {
  if (env.TRAINER_RL_OFF === '1') return undefined;
  return env.API_RL as RateLimiter | undefined;
}

/**
 * Applies the per-client limit, keyed by the client address Cloudflare sets (§13.1, 30 a minute).
 * - A request without `CF-Connecting-IP` (never the case behind Cloudflare; possible behind another
 *   proxy) goes to its own `noip` bucket, so it can't spend a real client's budget.
 * - Fail open: if the limiter itself throws, the request is served. The grader is stateless and
 *   returns only what §10.5 allows, so availability wins over strictness (GRD-B-11, decided).
 */
export async function rateLimited(
  request: Request,
  limiter: RateLimiter | undefined,
  scope: string,
): Promise<boolean> {
  if (!limiter) return false;
  const ip = request.headers.get('CF-Connecting-IP')?.trim() || 'noip';
  try {
    return !(await limiter.limit({ key: `${scope}:${ip}` })).success;
  } catch {
    return false;
  }
}

/** The full request path: method, origin, rate limit, content type, size, JSON, zod, grading. */
export async function handleGrade(
  request: Request,
  keys: KeyTable,
  exams: ExamTable,
  opts: { limiter?: RateLimiter } = {},
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method not allowed' }, { Allow: 'POST' });
  if (!sameOrigin(request)) return json(403, { error: 'cross-origin request refused' });
  if (await rateLimited(request, opts.limiter, 'grade')) {
    return json(429, { error: 'too many requests' }, { 'Retry-After': '60' });
  }
  if (!isJsonContentType(request.headers.get('Content-Type'))) return json(415, { error: 'expected JSON' });
  const body = await readBodyCapped(request);
  if (!body.ok) return json(body.status, { error: body.error });
  // A repeated key is read last-wins by JSON.parse, while a log or WAF may read the first (GRD-B-12).
  if (duplicateJsonKey(body.text) !== null) return json(400, { error: 'duplicate key' });
  let raw: unknown;
  try {
    raw = JSON.parse(body.text);
  } catch {
    return json(400, { error: 'invalid JSON' });
  }
  const parsed = GradeRequestSchema.safeParse(raw);
  if (!parsed.success) return json(400, { error: 'invalid request' });
  const out = gradeRequest(parsed.data, keys, exams);
  return out.ok ? json(200, out.body) : json(out.status, { error: out.error });
}
