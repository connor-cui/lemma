import { createHash } from 'node:crypto';
import type { CheckId, CheckOutcome, CheckRecord, CheckResult } from './types';

export function result(
  rec: CheckRecord | string,
  check: CheckId,
  outcome: CheckOutcome,
  message: string,
  detail?: unknown,
): CheckResult {
  const record = typeof rec === 'string' ? rec : rec.id;
  return detail === undefined
    ? { record, check, result: outcome, message }
    : { record, check, result: outcome, message, detail };
}

export function sha256Hex(bytes: Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function summarize(problems: string[], max = 4): string {
  if (problems.length <= max) return problems.join('; ');
  return `${problems.slice(0, max).join('; ')}; and ${problems.length - max} more`;
}

/**
 * A result whose message lists items. The message is truncated after `max` items; the full,
 * untruncated list goes into `full`, which ackId hashes, so an acknowledgement covers exactly the
 * items that were reviewed even when only the fifth item changes (REN-B-12).
 */
export function listResult(
  rec: CheckRecord | string,
  check: CheckId,
  outcome: CheckOutcome,
  items: string[],
  prefix = '',
  max = 4,
): CheckResult {
  const r = result(rec, check, outcome, `${prefix}${summarize(items, max)}`);
  return items.length > max ? { ...r, full: `${prefix}${items.join('; ')}` } : r;
}
