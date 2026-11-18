/**
 * "Move my progress" transfer code (§10.7 item 3): θ, problem and review blobs, library, settings,
 * notes, bookmarks and the last 200 attempts, as JSON → deflate (CompressionStream) → base64url.
 * The code is copied and pasted by the student; it never touches our server.
 *
 * Applying a code merges it into the device (GRD-A-03, GRD-B-01/02; rules in `merge.ts`): graded
 * sheets on the device are never replaced (a different one from the code is kept next to them),
 * attempts are a union, other keyed records keep the newer copy, and nothing on the device is deleted
 * or overwritten unless the caller passes `force` after the student confirms: a code whose progress
 * is behind the device's (lower `state_version`, or equal and earlier), or whose attempts would push
 * the device past the cap, is refused.
 */
import { z } from 'zod';
import { recentAttempts } from './attempts';
import {
  describeIssue,
  ImportConflictError,
  type ImportRefusal,
  jsonTooDeep,
  planPortableImport,
  portableFields,
  refusalMessage,
  safeParseQuiet,
  toPortableState,
  writePortable,
} from './backup';
import type { TrainerDb } from './db';
import {
  TRANSFER_ATTEMPTS,
  TRANSFER_CODE_MAX_CHARS,
  TRANSFER_INFLATE_MAX_BYTES,
  TRANSFER_MAX_CHARS,
} from './defaults';
import { deflate, fromBase64Url, InflateLimitError, inflate, toBase64Url } from './encoding';
import type { ImportSummary } from './merge';

/** Prefix that identifies the format and version, so a wrong paste fails with a clear message. */
export const TRANSFER_PREFIX = 'TRN2.';

export const TransferPayloadSchema = z.object({
  format: z.literal('trainer-transfer'),
  v: z.literal(2),
  created_at: z.number().int().nonnegative(),
  ...portableFields(TRANSFER_ATTEMPTS),
});
export type TransferPayload = z.infer<typeof TransferPayloadSchema>;

export class TransferCodeError extends Error {
  override name = 'TransferCodeError';
  /** Set when applying was refused to protect newer device data; `summary` says what differs. */
  readonly reason?: ImportRefusal;
  readonly summary?: ImportSummary;
  constructor(message: string, opts: { reason?: ImportRefusal; summary?: ImportSummary } = {}) {
    super(message);
    this.reason = opts.reason;
    this.summary = opts.summary;
  }
}

export async function buildTransferPayload(
  db: TrainerDb,
  opts: { now?: number; attempts?: number } = {},
): Promise<TransferPayload> {
  const [state, attempts, notes, bookmarks, settings, library] = await Promise.all([
    db.get('state', 'me'),
    recentAttempts(db, opts.attempts ?? TRANSFER_ATTEMPTS),
    db.getAll('notes'),
    db.getAll('bookmarks'),
    db.getAll('settings'),
    db.getAll('library'),
  ]);
  return TransferPayloadSchema.parse({
    format: 'trainer-transfer',
    v: 2,
    created_at: opts.now ?? Date.now(),
    state: state ? toPortableState(state) : null,
    attempts,
    notes,
    bookmarks,
    settings,
    library,
  });
}

const TOO_LARGE = 'There is too much data for a transfer code. Download a backup file instead.';

export async function encodeTransferPayload(p: TransferPayload): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(TransferPayloadSchema.parse(p)));
  // Never produce a code that `decodeTransferCode` would refuse.
  if (json.byteLength > TRANSFER_INFLATE_MAX_BYTES) throw new TransferCodeError(TOO_LARGE);
  const code = TRANSFER_PREFIX + toBase64Url(await deflate(json));
  if (code.length > TRANSFER_CODE_MAX_CHARS) throw new TransferCodeError(TOO_LARGE);
  return code;
}

export interface TransferCode {
  code: string;
  chars: number;
  /** False when the code is above the 32 KB target; the UI should then offer a backup file instead. */
  withinTarget: boolean;
}

export async function makeTransferCode(db: TrainerDb, opts: { now?: number } = {}): Promise<TransferCode> {
  const code = await encodeTransferPayload(await buildTransferPayload(db, opts));
  return { code, chars: code.length, withinTarget: code.length <= TRANSFER_MAX_CHARS };
}

/**
 * Decodes a pasted code. Every failure is a `TransferCodeError` with a message safe to show: wrong
 * paste, newer format, too long, damaged (bad base64, bad deflate, not JSON, fails validation), or a
 * decompression bomb (inflated size capped at `TRANSFER_INFLATE_MAX_BYTES`) (GRD-A-11).
 */
export async function decodeTransferCode(code: string): Promise<TransferPayload> {
  if (code.length > 2 * TRANSFER_CODE_MAX_CHARS) {
    throw new TransferCodeError('This is too long to be a transfer code. Use a backup file instead.');
  }
  const trimmed = code.replace(/\s+/g, '');
  if (!trimmed.startsWith(TRANSFER_PREFIX)) {
    if (/^TRN\d+\./.test(trimmed)) {
      throw new TransferCodeError('This code was made by a newer version of the site. Reload and try again.');
    }
    throw new TransferCodeError('This is not a transfer code. Copy the whole code and try again.');
  }
  if (trimmed.length > TRANSFER_CODE_MAX_CHARS) {
    throw new TransferCodeError('This is too long to be a transfer code. Use a backup file instead.');
  }
  const damaged = 'The transfer code is incomplete or damaged. Copy it again.';
  let raw: unknown;
  try {
    const bytes = await inflate(fromBase64Url(trimmed.slice(TRANSFER_PREFIX.length)), {
      maxBytes: TRANSFER_INFLATE_MAX_BYTES,
    });
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (e) {
    if (e instanceof InflateLimitError) {
      throw new TransferCodeError('This transfer code holds too much data to be genuine.');
    }
    throw new TransferCodeError(damaged);
  }
  const head = (raw !== null && typeof raw === 'object' ? raw : {}) as { format?: unknown; v?: unknown };
  if (head.format !== 'trainer-transfer') throw new TransferCodeError(damaged);
  if (head.v !== 2) throw new TransferCodeError('The transfer code is from an unsupported version.');
  // Deep nesting would overflow zod's recursive check with a raw RangeError (GRD-B-08).
  if (jsonTooDeep(raw)) throw new TransferCodeError(damaged);
  const res = safeParseQuiet(TransferPayloadSchema, raw);
  if (!res.success) {
    throw new TransferCodeError(`The transfer code is damaged (${describeIssue(res.issue)}). Copy it again.`);
  }
  return res.data;
}

export interface ApplyTransferOptions {
  /**
   * Apply even though the code's progress (θ and blobs) is behind this device's, or dated in the
   * future (the code's state then replaces the device's), or the attempts union is over the cap (the
   * oldest attempts are then pruned). Other records are still merged; graded sheets are never
   * replaced. `summary.forced` counts what was overwritten or deleted.
   */
  force?: boolean;
  /** Clock for the "more than 1 day in the future" checks (default `Date.now()`). */
  now?: number;
}

export interface TransferResult {
  payload: TransferPayload;
  summary: ImportSummary;
}

/** What applying the code would change, without writing (for a confirmation step). */
export async function previewTransferCode(
  db: TrainerDb,
  code: string,
  opts: { now?: number } = {},
): Promise<TransferResult> {
  const payload = await decodeTransferCode(code);
  return { payload, summary: await planPortableImport(db, payload, { mode: 'merge', now: opts.now }) };
}

/**
 * Applies a transfer code on the receiving side by merging it (see `merge.ts`): attempts are unioned
 * on `attempt_key`; the device's graded sheets stay and a different one from the code is kept as
 * `sheet:<exam_id>:<submitted_at>`; notes, other settings and library entries keep the newer copy;
 * bookmarks and other device-only records stay. The code's state replaces the device's only when it
 * is ahead (higher `state_version`, or equal and later) or the device has none. Otherwise, or when the
 * attempts union would exceed the cap, nothing is written and a `TransferCodeError` with `reason`
 * (`older` | `future` | `over_cap`) and a summary is thrown, unless `force` is set.
 */
export async function applyTransferCode(
  db: TrainerDb,
  code: string,
  opts: ApplyTransferOptions = {},
): Promise<TransferResult> {
  const payload = await decodeTransferCode(code);
  try {
    const summary = await writePortable(db, payload, { mode: 'merge', force: opts.force, now: opts.now });
    return { payload, summary };
  } catch (e) {
    if (e instanceof ImportConflictError) {
      throw new TransferCodeError(refusalMessage('This code', e.reason, e.summary), {
        reason: e.reason,
        summary: e.summary,
      });
    }
    throw e;
  }
}
