// Check orchestration and build/check-report.json (CONTRACTS: [{record, check, result, message}]).

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type CheckRecord, type CheckResult, runChecks } from '@trainer/render';
import type { LoadError } from './content';
import { BUILD_DIR, posixRel, REPO_ROOT } from './paths';

export interface ReportRow {
  record: string;
  check: string;
  result: 'pass' | 'warn' | 'fail';
  message: string;
}

export function loadErrorRows(errors: readonly LoadError[]): ReportRow[] {
  return errors.map((e) => ({
    record: posixRel(REPO_ROOT, e.file),
    check: 'S00',
    result: 'fail',
    message: e.message,
  }));
}

export function checkAll(records: readonly CheckRecord[]): Map<string, CheckResult[]> {
  const out = new Map<string, CheckResult[]>();
  for (const r of records) out.set(r.id, runChecks(r));
  return out;
}

export function toRows(results: Iterable<CheckResult[]>): ReportRow[] {
  const rows: ReportRow[] = [];
  for (const list of results)
    for (const r of list)
      rows.push({ record: r.record, check: r.check, result: r.result, message: r.message });
  return rows;
}

export function writeReport(rows: readonly ReportRow[], file = join(BUILD_DIR, 'check-report.json')): string {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(rows, null, 2)}\n`);
  return file;
}

export function summarize(rows: readonly ReportRow[]): { pass: number; warn: number; fail: number } {
  const s = { pass: 0, warn: 0, fail: 0 };
  for (const r of rows) s[r.result] += 1;
  return s;
}

export function printRows(rows: readonly ReportRow[], { onlyProblems = true } = {}): void {
  for (const r of rows) {
    if (onlyProblems && r.result === 'pass') continue;
    console.log(`  ${r.result.toUpperCase().padEnd(4)} ${r.check} ${r.record}: ${r.message}`);
  }
}

/**
 * C20 can't run without a screenshot, so the report has no C20 row for most diagram records. This
 * line says so explicitly, so nobody reads "0 fail" as "C20 passed" (DIA-A-04; CONTRACTS round-A
 * rule 5: the web e2e enforces C20 on every published diagram page).
 */
export function c20Notice(rows: readonly ReportRow[], diagramRecords: readonly string[]): string | null {
  const ran = new Set(rows.filter((r) => r.check === 'C20').map((r) => r.record));
  const notRun = diagramRecords.filter((id) => !ran.has(id));
  if (notRun.length === 0) return null;
  return `C20 not run here for ${notRun.length} diagram record(s) (${notRun.join(', ')}): no screenshots; enforced by the web e2e (e2e/plate.spec.ts), not by this gate.`;
}
