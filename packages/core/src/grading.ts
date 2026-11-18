// Response normalization and grading (§6.9, §10.5). AIME accepts "7", "07" and "007" as the same answer.

import type { AnswerFormat, AnswerKey } from './types';

export type ResponseCheck =
  | { ok: true; value: string | null }
  | { ok: false; reason: 'mc5_letter' | 'int_range' };

/**
 * Validate and normalize a raw response.
 * - Empty or whitespace-only input is a blank: `{ok: true, value: null}`.
 * - mc5: one letter A–E, case-insensitive, optional surrounding parentheses ("(b)" → "B").
 * - int_0_999: 1–3 ASCII digits, leading zeros allowed; canonical form has none ("007" → "7").
 */
export function validateResponse(format: AnswerFormat, raw: string | null | undefined): ResponseCheck {
  if (raw == null) return { ok: true, value: null };
  const t = raw.trim();
  if (t === '') return { ok: true, value: null };
  if (format === 'mc5') {
    const m = /^\(?\s*([A-Ea-e])\s*\)?$/.exec(t);
    return m?.[1] ? { ok: true, value: m[1].toUpperCase() } : { ok: false, reason: 'mc5_letter' };
  }
  if (!/^\d{1,3}$/.test(t)) return { ok: false, reason: 'int_range' };
  return { ok: true, value: String(Number.parseInt(t, 10)) };
}

/** Normalize a response; returns null for blank **or invalid** input (use validateResponse to tell them apart). */
export function normalizeResponse(format: AnswerFormat, raw: string | null | undefined): string | null {
  const r = validateResponse(format, raw);
  return r.ok ? r.value : null;
}

/** Grade one response: true/false, or null for a blank (CONTRACTS). Invalid input grades as blank. */
export function gradeOne(key: AnswerKey, response: string | null | undefined): boolean | null {
  const got = normalizeResponse(key.format, response);
  if (got === null) return null;
  const accepted = [key.answer, ...(key.accepted ?? [])];
  return accepted.some((a) => normalizeResponse(key.format, a) === got);
}

/** Grade a whole sheet in order (one batched call grades a sheet, §10.5). */
export function gradeAll(keys: readonly AnswerKey[], responses: readonly (string | null | undefined)[]) {
  return keys.map((k, i) => gradeOne(k, responses[i]));
}

/**
 * Full-width forms typed with a CJK IME ("１２", "Ｃ", U+FF01–FF5E) and the ideographic space
 * (U+3000) as their ASCII twins; every other character is left alone (GRD-B-14). Use this instead of
 * NFKC before `validateResponse`: NFKC also turns ⑦, ⁷, 𝟕, ㉗, Ⅽ, Ⓒ and ⒞ into answers, which no
 * answer field produces. Returns null for null.
 */
export function foldFullWidth(raw: string | null): string | null {
  if (raw === null) return null;
  return raw.replace(/[\uFF01-\uFF5E\u3000]/g, (c) =>
    c === '\u3000' ? ' ' : String.fromCharCode(c.charCodeAt(0) - 0xfee0),
  );
}
