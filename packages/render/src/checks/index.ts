// The R1 check suite (§6.6): C01–C07, C09–C16, C18–C20. C08 and C17 are Tier M only.

import { recordRenderHash } from '../problem';
import { c09, c10, c11 } from './answers';
import { c06, c07, c14, c19, c20 } from './diagrams';
import { c18 } from './links';
import { c12 } from './rights';
import { c01, c02, c03, c04, c05, c13, c16 } from './source';
import type { CheckId, CheckRecord, CheckResult, TextRecord } from './types';
import { result, sha256Hex } from './util';

export * from './answers';
export * from './diagrams';
export * from './links';
export * from './rights';
export * from './source';
export * from './types';
export { sha256Hex } from './util';

export interface CheckInfo {
  id: CheckId;
  name: string;
  /** Strongest outcome the check can produce. */
  level: 'fail' | 'warn';
  scope: ('B' | 'O' | 'C')[];
}

export const CHECKS: readonly CheckInfo[] = [
  { id: 'C01', name: 'KaTeX parse', level: 'fail', scope: ['O', 'C'] },
  { id: 'C02', name: 'Strict warnings', level: 'fail', scope: ['O', 'C'] },
  { id: 'C03', name: 'Delimiter balance / currency', level: 'fail', scope: ['O', 'C'] },
  { id: 'C04', name: 'Diagram anchors', level: 'fail', scope: ['O', 'C'] },
  { id: 'C05', name: 'Diagram implied but missing', level: 'fail', scope: ['O', 'C'] },
  { id: 'C06', name: 'Asset integrity', level: 'fail', scope: ['O', 'C'] },
  { id: 'C07', name: 'Label sets', level: 'fail', scope: ['O', 'C'] },
  { id: 'C09', name: 'Answer format', level: 'fail', scope: ['B', 'O', 'C'] },
  { id: 'C10', name: 'Answer not leaked', level: 'fail', scope: ['O', 'C'] },
  { id: 'C11', name: 'Answer key grade and double entry', level: 'fail', scope: ['B', 'O', 'C'] },
  { id: 'C12', name: 'Rights coverage and attribution', level: 'fail', scope: ['B', 'O', 'C'] },
  { id: 'C13', name: 'Unsafe markup', level: 'fail', scope: ['O', 'C'] },
  { id: 'C14', name: 'Accessibility', level: 'fail', scope: ['O', 'C'] },
  { id: 'C15', name: 'Renderer snapshot regression', level: 'warn', scope: ['O', 'C'] },
  { id: 'C16', name: 'Normalization round trip', level: 'fail', scope: ['O', 'C'] },
  { id: 'C18', name: 'Link slugs', level: 'fail', scope: ['B'] },
  { id: 'C19', name: 'Label size at 343 px', level: 'warn', scope: ['O', 'C'] },
  { id: 'C20', name: 'Light plate in dark theme', level: 'fail', scope: ['O', 'C'] },
];

/**
 * C15 (warn): rendered HTML hash vs the last release's snapshot. The hash covers every sanitizer
 * output of the record (text fields, attribution, long descriptions; REN-B-11c).
 */
export function c15(rec: TextRecord): CheckResult {
  const hash = recordRenderHash(rec);
  const prev = rec.snapshot?.[rec.id];
  if (!rec.snapshot) return result(rec, 'C15', 'pass', 'no release snapshot (first release)', { hash });
  if (prev === undefined)
    return result(rec, 'C15', 'pass', 'new record (not in the release snapshot)', { hash });
  if (prev === hash)
    return result(rec, 'C15', 'pass', 'rendered HTML unchanged since the last release', { hash });
  // The hashes are in the message so an acknowledgement binds to this exact change (REN-A-12).
  return result(
    rec,
    'C15',
    'warn',
    `rendered HTML changed since the last release (${prev.slice(0, 12)} → ${hash.slice(0, 12)}); review and acknowledge`,
    { hash, previous: prev },
  );
}

/**
 * Identity of one check result, for binding an acknowledgement to what was acknowledged
 * (REN-A-12, DIA-A-10): a warning whose message changes (a new C15 hash, a new C19 measurement)
 * gets a new id, so an old acknowledgement no longer covers it.
 */
export function ackId(r: Pick<CheckResult, 'record' | 'check' | 'message' | 'full'>): string {
  // A truncated message ("…; and N more") is identified by its full item list (REN-B-12).
  return sha256Hex(`${r.record}\n${r.check}\n${r.full ?? r.message}`).slice(0, 12);
}

export interface RunOptions {
  /** ISO date used for grant revocation/expiry (default: today). */
  today?: string;
}

/**
 * Runs every applicable R1 check. C20 appears only when a screenshot was supplied: the content
 * pipeline cannot screenshot, so C20 is enforced by the web e2e (CONTRACTS round-A rule 5) and no
 * C20 row is ever reported for a record that supplied none.
 */
export function runChecks(rec: CheckRecord, opts: RunOptions = {}): CheckResult[] {
  const guard = (id: CheckId, fn: () => CheckResult | null): CheckResult | null => {
    try {
      return fn();
    } catch (e) {
      return result(rec, id, 'fail', `check crashed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const out: (CheckResult | null)[] = [];
  if (rec.kind === 'tier_b') {
    out.push(guard('C09', () => c09(rec)));
    out.push(guard('C11', () => c11(rec)));
    out.push(guard('C12', () => c12(rec, opts.today)));
    out.push(guard('C18', () => c18(rec)));
  } else {
    out.push(guard('C01', () => c01(rec)));
    out.push(guard('C02', () => c02(rec)));
    out.push(guard('C03', () => c03(rec)));
    out.push(guard('C04', () => c04(rec)));
    out.push(guard('C05', () => c05(rec)));
    out.push(guard('C06', () => c06(rec)));
    out.push(guard('C07', () => c07(rec)));
    out.push(guard('C09', () => c09(rec)));
    out.push(guard('C10', () => c10(rec)));
    out.push(guard('C11', () => c11(rec)));
    out.push(guard('C12', () => c12(rec, opts.today)));
    out.push(guard('C13', () => c13(rec)));
    out.push(guard('C14', () => c14(rec)));
    out.push(guard('C15', () => c15(rec)));
    out.push(guard('C16', () => c16(rec)));
    out.push(guard('C19', () => c19(rec)));
    out.push(guard('C20', () => c20(rec)));
  }
  return out.filter((r): r is CheckResult => r !== null);
}

/** Hash of the check results a reviewer saw (§6.7 review_decision.checks_hash). */
export function checksHash(results: readonly CheckResult[]): string {
  const rows = results
    .map((r) => [r.record, r.check, r.result, r.message])
    .sort((a, b) => (a.join('|') < b.join('|') ? -1 : 1));
  return sha256Hex(JSON.stringify(rows));
}

export function hasFail(results: readonly CheckResult[]): boolean {
  return results.some((r) => r.result === 'fail');
}
