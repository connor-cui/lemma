// Settings → Move your progress (§10.7 items 3 and 5, UI-B-01): make and paste a transfer code, and
// import a backup file. Always `merge` (nothing on the device is deleted, CONTRACTS round-B rule 2);
// `force` only after the student confirms the specific conflict. Loaded with import() from the island.
import './zod-csp';
import {
  BackupError,
  type ImportRefusal,
  importBackup,
  parseBackup,
  previewBackup,
  refusalMessage,
  refusalReason,
} from '@trainer/local/backup';
import type { ImportSummary } from '@trainer/local/merge';
import {
  applyTransferCode,
  makeTransferCode,
  previewTransferCode,
  TransferCodeError,
} from '@trainer/local/transfer';
import { readSettingsByPrefix } from './idb-read';
import { db } from './local';
import type { SummaryLike } from './transfer-text';

export type Refusal = ImportRefusal;

/** A failure the UI can show as is. `reason` is set when the import was refused to protect data. */
export interface Failure {
  message: string;
  reason?: Refusal;
  summary?: SummaryLike;
}

const DAMAGED = 'This could not be read. Copy the whole code (or choose the file) again.';
/** IndexedDB itself didn't open (private mode, blocked site data): nothing to do with the code (TEC-07). */
export const STORAGE_BLOCKED =
  "This browser isn't letting the site store data (private mode or blocked site data), so there is nothing saved here to move. Allow site data for this site, then try again.";

class StorageBlocked extends Error {}

/** The database, or a StorageBlocked error a student can act on. */
async function openDb() {
  try {
    return await db();
  } catch {
    throw new StorageBlocked();
  }
}

/** Maps any error to words a student can act on; never a stack trace or a status code. */
export function failure(e: unknown): Failure {
  if (e instanceof StorageBlocked) return { message: STORAGE_BLOCKED };
  if (e instanceof TransferCodeError || e instanceof BackupError) {
    return { message: e.message, reason: e.reason, summary: e.summary as SummaryLike | undefined };
  }
  // Deep nesting can surface as a RangeError from the validator (GRD-B-08): treat it as damage.
  return { message: DAMAGED };
}

export async function makeCode(): Promise<{ code: string; withinTarget: boolean }> {
  const r = await makeTransferCode(await openDb());
  return { code: r.code, withinTarget: r.withinTarget };
}

/** A preview: what applying would do, and (when it would be refused) why, in local's own words. */
export interface Preview {
  summary: SummaryLike;
  conflict: string | null;
}

/**
 * Names the diagnostics in an import plan (DQ-12): new `diag:res:` results are counted as diagnostics;
 * other new `diag:` records (a test in progress, review progress) are left out of "other saved items".
 * Results have unique keys, so a result this device lacks is always added.
 */
async function withDiagnostics(
  s: ImportSummary,
  incoming: readonly { key: string; value: unknown }[],
): Promise<SummaryLike> {
  const here = new Set((await readSettingsByPrefix<unknown>('diag:')).map((x) => x.key));
  let diagnostics = 0;
  let other = 0;
  for (const r of incoming) {
    if (!r.key.startsWith('diag:') || here.has(r.key)) continue;
    if (r.key.startsWith('diag:res:')) diagnostics++;
    else other++;
  }
  return { ...(s as SummaryLike), diagnostics, diag_other: other };
}

function preview(what: string, s: ImportSummary, summary: SummaryLike = s as SummaryLike): Preview {
  return {
    summary,
    conflict:
      s.conflicts > 0
        ? refusalMessage(what, refusalReason(s), s).replace(/ Nothing was changed\.$/, '')
        : null,
  };
}

export async function previewCode(code: string): Promise<Preview> {
  const r = await previewTransferCode(await openDb(), code);
  return preview('This code', r.summary, await withDiagnostics(r.summary, r.payload.settings));
}

export async function applyCode(code: string, force: boolean): Promise<SummaryLike> {
  return (await applyTransferCode(await openDb(), code, { force })).summary as SummaryLike;
}

export type ParsedBackup = ReturnType<typeof parseBackup>;

export async function readBackup(file: File): Promise<ParsedBackup> {
  return parseBackup(await file.text());
}

export async function previewBackupFile(b: ParsedBackup): Promise<Preview> {
  const s = await previewBackup(await openDb(), b, { mode: 'merge' });
  return preview('This backup', s, await withDiagnostics(s, b.settings));
}

export async function importBackupFile(b: ParsedBackup, force: boolean): Promise<SummaryLike> {
  return (await importBackup(await openDb(), b, { mode: 'merge', force })) as SummaryLike;
}
