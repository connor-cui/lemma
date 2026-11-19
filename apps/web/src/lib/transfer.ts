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

function preview(what: string, s: ImportSummary): Preview {
  return {
    summary: s as SummaryLike,
    conflict:
      s.conflicts > 0
        ? refusalMessage(what, refusalReason(s), s).replace(/ Nothing was changed\.$/, '')
        : null,
  };
}

export async function previewCode(code: string): Promise<Preview> {
  return preview('This code', (await previewTransferCode(await openDb(), code)).summary);
}

export async function applyCode(code: string, force: boolean): Promise<SummaryLike> {
  return (await applyTransferCode(await openDb(), code, { force })).summary as SummaryLike;
}

export type ParsedBackup = ReturnType<typeof parseBackup>;

export async function readBackup(file: File): Promise<ParsedBackup> {
  return parseBackup(await file.text());
}

export async function previewBackupFile(b: ParsedBackup): Promise<Preview> {
  return preview('This backup', await previewBackup(await openDb(), b, { mode: 'merge' }));
}

export async function importBackupFile(b: ParsedBackup, force: boolean): Promise<SummaryLike> {
  return (await importBackup(await openDb(), b, { mode: 'merge', force })) as SummaryLike;
}
