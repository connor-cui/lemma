/**
 * Backup codec (§10.7 item 5, §13.4): `trainer-backup-YYYY-MM-DD.json`, zod-validated
 * `{format:'trainer-backup', v:2, exported_at, state, attempts, notes, bookmarks, settings, library}`.
 * PDFs, drafts, the age-screen result and other `meta` fields are never included.
 */
import { z } from 'zod';
import { type TrainerDb, txDone } from './db';
import { ATTEMPTS_CAP, BACKUP_NUDGE_FIRST_ATTEMPTS, BACKUP_NUDGE_INTERVAL_DAYS, DAY_MS } from './defaults';
import { fromBase64Url, toBase64Url } from './encoding';
import { type ImportMode, type ImportSummary, type PortableData, planImport } from './merge';
import { getMeta, updateMeta } from './meta';
import {
  AttemptRecordSchema,
  BookmarkRecordSchema,
  checkStateBlobs,
  checkStateText,
  LibraryRecordSchema,
  NoteRecordSchema,
  SettingRecordSchema,
  type StateRecord,
  StateRecordShape,
} from './schema';

/** Largest backup file text accepted (5,000 attempts are about 3 MB). */
export const BACKUP_MAX_CHARS = 32 * 1024 * 1024;
/** Per-store record caps for incoming data (far above real use; they bound hostile files). */
export const PORTABLE_MAX_ATTEMPTS = 2 * ATTEMPTS_CAP;
export const PORTABLE_MAX_RECORDS = 50_000;
/** base64url of the largest legal blob (65,536 records × 6 bytes), rounded up. */
const BLOB_B64_MAX_CHARS = 530_000;

const b64url = z
  .string()
  .max(BLOB_B64_MAX_CHARS)
  .regex(/^[A-Za-z0-9_-]*$/, 'not base64url');

/**
 * The state record with its two blobs as base64url text. Validation decodes both blobs and checks
 * their §12.2 layouts, and parses `theta_json` and `recent_ts_json` (GRD-A-10), so a damaged file is
 * rejected at parse time instead of importing and then failing on every decode.
 */
export const PortableStateSchema = StateRecordShape.extend({
  probs_blob: b64url,
  review_blob: b64url,
}).superRefine((s, ctx) => {
  checkStateText(s, ctx);
  const blobs: { probs_blob: Uint8Array; review_blob: Uint8Array } = {
    probs_blob: new Uint8Array(),
    review_blob: new Uint8Array(),
  };
  for (const field of ['probs_blob', 'review_blob'] as const) {
    try {
      blobs[field] = fromBase64Url(s[field]);
    } catch {
      ctx.addIssue({ code: 'custom', message: `${field} is not valid base64url`, path: [field] });
      return;
    }
  }
  checkStateBlobs(blobs, ctx);
});
export type PortableState = z.infer<typeof PortableStateSchema>;

/** The portable stores of a backup or transfer payload, with record caps. */
export const portableFields = (maxAttempts: number) => ({
  state: PortableStateSchema.nullable(),
  attempts: z.array(AttemptRecordSchema).max(maxAttempts),
  notes: z.array(NoteRecordSchema).max(PORTABLE_MAX_RECORDS),
  bookmarks: z.array(BookmarkRecordSchema).max(PORTABLE_MAX_RECORDS),
  settings: z.array(SettingRecordSchema).max(PORTABLE_MAX_RECORDS),
  library: z.array(LibraryRecordSchema).max(PORTABLE_MAX_RECORDS),
});

export const BackupSchema = z.object({
  format: z.literal('trainer-backup'),
  v: z.literal(2),
  exported_at: z.number().int().nonnegative(),
  ...portableFields(PORTABLE_MAX_ATTEMPTS),
});
export type Backup = z.infer<typeof BackupSchema>;

/**
 * Why an import was refused (GRD-A-03, GRD-B-01/02): `older` = the device's progress is ahead of the
 * incoming state; `future` = the incoming state is dated more than 1 day in the future; `over_cap` =
 * the attempts union is over the cap, so applying would prune; `would_lose` = a `replace` would delete
 * or overwrite device records.
 */
export type ImportRefusal = 'older' | 'future' | 'over_cap' | 'would_lose';

/** The refusal to report for a summary with conflicts (the first that applies, in this order). */
export function refusalReason(s: ImportSummary): ImportRefusal {
  if (s.state === 'incoming_future') return 'future';
  if (s.state === 'incoming_older' && s.mode === 'merge') return 'older';
  if (s.mode === 'merge' && s.attempts_over_cap > 0) return 'over_cap';
  return 'would_lose';
}

/** Deepest nesting accepted in imported JSON (a real backup is 4 levels deep; GRD-B-08). */
export const IMPORT_MAX_DEPTH = 32;

/**
 * True when `v` nests arrays/objects deeper than `max`. Iterative, so hostile input can't overflow
 * the stack here; it runs before zod, whose recursive `z.json()` check would (GRD-B-08).
 */
export function jsonTooDeep(v: unknown, max: number = IMPORT_MAX_DEPTH): boolean {
  const stack: [unknown, number][] = [[v, 0]];
  while (stack.length > 0) {
    const [x, depth] = stack.pop() as [unknown, number];
    if (x === null || typeof x !== 'object') continue;
    if (depth >= max) return true;
    for (const child of Array.isArray(x) ? x : Object.values(x)) {
      if (child !== null && typeof child === 'object') stack.push([child, depth + 1]);
    }
  }
  return false;
}

type QuietResult<T> =
  | { success: true; data: T }
  | { success: false; issue: { path: PropertyKey[]; message: string } | undefined };

/** `schema.safeParse(raw)` that never throws: any exception (a stack overflow included) is a failure. */
export function safeParseQuiet<T>(schema: z.ZodType<T>, raw: unknown): QuietResult<T> {
  try {
    const r = schema.safeParse(raw);
    return r.success ? { success: true, data: r.data } : { success: false, issue: r.error.issues[0] };
  } catch {
    return { success: false, issue: undefined };
  }
}

export class BackupError extends Error {
  override name = 'BackupError';
  /** Set when the import was refused to protect newer device data; `summary` says what differs. */
  readonly reason?: ImportRefusal;
  readonly summary?: ImportSummary;
  constructor(message: string, opts: { reason?: ImportRefusal; summary?: ImportSummary } = {}) {
    super(message);
    this.reason = opts.reason;
    this.summary = opts.summary;
  }
}

/** Thrown by `writePortable` when applying would lose device data and `force` is not set. */
export class ImportConflictError extends Error {
  override name = 'ImportConflictError';
  readonly reason: ImportRefusal;
  readonly summary: ImportSummary;
  constructor(reason: ImportRefusal, summary: ImportSummary) {
    super(refusalMessage('This import', reason, summary));
    this.reason = reason;
    this.summary = summary;
  }
}

/** A short zod issue description, e.g. "state.theta_json: theta_json is not valid JSON". */
export function describeIssue(issue: { path: PropertyKey[]; message: string } | undefined): string {
  if (!issue) return 'invalid';
  const path = issue.path.map(String).join('.');
  return path ? `${path}: ${issue.message}` : issue.message;
}

export function toPortableState(s: StateRecord): PortableState {
  return { ...s, probs_blob: toBase64Url(s.probs_blob), review_blob: toBase64Url(s.review_blob) };
}

export function fromPortableState(s: PortableState): StateRecord {
  return { ...s, probs_blob: fromBase64Url(s.probs_blob), review_blob: fromBase64Url(s.review_blob) };
}

/** Stores covered by a backup, in the order they are written. */
export const PORTABLE_STORES = ['state', 'attempts', 'notes', 'bookmarks', 'settings', 'library'] as const;

export async function exportBackup(db: TrainerDb, opts: { now?: number } = {}): Promise<Backup> {
  const [state, attempts, notes, bookmarks, settings, library] = await Promise.all([
    db.get('state', 'me'),
    db.getAll('attempts'),
    db.getAll('notes'),
    db.getAll('bookmarks'),
    db.getAll('settings'),
    db.getAll('library'),
  ]);
  // Parsing fixes the key order of every object, which makes the JSON deterministic.
  return BackupSchema.parse({
    format: 'trainer-backup',
    v: 2,
    exported_at: opts.now ?? Date.now(),
    state: state ? toPortableState(state) : null,
    attempts,
    notes,
    bookmarks,
    settings,
    library,
  });
}

export function serializeBackup(b: Backup): string {
  return JSON.stringify(BackupSchema.parse(b));
}

export function parseBackup(text: string): Backup {
  if (text.length > BACKUP_MAX_CHARS) throw new BackupError('This file is too large to be a trainer backup.');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('This file is not a backup (not JSON).');
  }
  const fmt = (raw !== null && typeof raw === 'object' ? raw : {}) as { format?: unknown; v?: unknown };
  if (fmt.format !== 'trainer-backup') throw new BackupError('This file is not a trainer backup.');
  if (fmt.v !== 2) throw new BackupError(`Unsupported backup version: ${String(fmt.v)}`);
  if (jsonTooDeep(raw)) throw new BackupError('The backup is damaged (nested too deeply).');
  const res = safeParseQuiet(BackupSchema, raw);
  if (!res.success) throw new BackupError(`The backup is damaged (${describeIssue(res.issue)}).`);
  return res.data;
}

export function backupFilename(now: number = Date.now()): string {
  return `trainer-backup-${new Date(now).toISOString().slice(0, 10)}.json`;
}

export interface ImportOptions {
  /**
   * `replace` (default for backups): the backup becomes the device's portable data (stores are
   * cleared first). `merge`: attempts are unioned, graded sheets on the device are never replaced
   * (a different incoming one is kept next to them), other keyed records keep the newer copy, and
   * state is taken only when it is ahead; anything that would delete or overwrite device data is a
   * conflict (see `merge.ts`).
   */
  mode?: ImportMode;
  cap?: number;
  /**
   * Apply even when that discards device data: in `replace`, records the incoming data lacks or holds
   * an older or (graded sheets) different copy of; in both modes, a device state ahead of the incoming
   * one, an incoming state dated in the future, and attempts pruned by the cap. Without it such an
   * import throws `ImportConflictError` and changes nothing (GRD-A-03, GRD-B-01/02). Graded sheets are
   * never replaced in `merge`, even with `force`. `summary.forced` counts what force overwrote or deleted.
   */
  force?: boolean;
  /** Clock for the "more than 1 day in the future" checks (default `Date.now()`). */
  now?: number;
}

type PortableInput = Omit<Backup, 'format' | 'v' | 'exported_at'>;

const RECORD_STORES = ['attempts', 'notes', 'bookmarks', 'settings', 'library'] as const;

/**
 * Plans and (unless `dryRun`) writes portable data in one transaction, so the plan is computed from
 * exactly the data it overwrites and a failure or refusal leaves the device unchanged.
 */
async function runImport(
  db: TrainerDb,
  data: PortableInput,
  opts: ImportOptions,
  dryRun: boolean,
): Promise<ImportSummary> {
  const mode = opts.mode ?? 'replace';
  const cap = opts.cap ?? ATTEMPTS_CAP;
  const incoming: PortableData = {
    state: data.state ? db.validate('state', fromPortableState(data.state)) : null,
    attempts: data.attempts.map((r) => db.validate('attempts', r)),
    notes: data.notes.map((r) => db.validate('notes', r)),
    bookmarks: data.bookmarks.map((r) => db.validate('bookmarks', r)),
    settings: data.settings.map((r) => db.validate('settings', r)),
    library: data.library.map((r) => db.validate('library', r)),
  };
  const tx = db.raw.transaction([...PORTABLE_STORES], dryRun ? 'readonly' : 'readwrite');
  const done = txDone(tx);
  const local: Record<string, unknown> = {};
  let summary: ImportSummary | undefined;
  let stop: unknown;
  let pending = PORTABLE_STORES.length;

  const onAllRead = () => {
    const plan = planImport(local as unknown as PortableData, incoming, {
      mode,
      cap,
      force: opts.force,
      now: opts.now,
    });
    summary = plan.summary;
    if (plan.summary.conflicts > 0 && opts.force !== true) {
      const reason = refusalReason(plan.summary);
      if (!dryRun) {
        stop = new ImportConflictError(reason, plan.summary);
        tx.abort();
      }
      return;
    }
    if (dryRun) return;
    if (plan.clearAll) for (const s of PORTABLE_STORES) tx.objectStore(s).clear();
    if (plan.state) tx.objectStore('state').put(plan.state);
    for (const name of RECORD_STORES) {
      const os = tx.objectStore(name);
      for (const r of plan.puts[name]) os.put(r);
    }
    const att = tx.objectStore('attempts');
    for (const key of plan.deleteAttempts) att.delete(key);
    summary = { ...plan.summary, applied: true };
  };

  const onRead = (name: string, rows: unknown[]) => {
    local[name] = name === 'state' ? (rows[0] ?? null) : rows;
    if (--pending > 0) return;
    try {
      onAllRead();
    } catch (e) {
      stop = e;
      tx.abort();
    }
  };
  for (const name of PORTABLE_STORES) {
    const r = tx.objectStore(name).getAll();
    r.onsuccess = () => onRead(name, r.result);
  }

  try {
    await done;
  } catch (e) {
    throw stop ?? e;
  }
  if (stop) throw stop;
  if (!summary) throw new Error('import plan was not computed');
  return summary;
}

/**
 * Writes portable data in one transaction, so a failure leaves the device unchanged, and returns what
 * was done. Throws `ImportConflictError` (nothing written) when the write would discard newer device
 * data and `opts.force` is not set.
 */
export function writePortable(
  db: TrainerDb,
  data: PortableInput,
  opts: ImportOptions = {},
): Promise<ImportSummary> {
  return runImport(db, data, opts, false);
}

/** What `writePortable` would do, without writing (for a confirmation step in the UI). */
export function planPortableImport(
  db: TrainerDb,
  data: PortableInput,
  opts: ImportOptions = {},
): Promise<ImportSummary> {
  return runImport(db, data, opts, true);
}

/**
 * Restores a backup. Default `replace`: refused with a `BackupError` (with `reason` and `summary`)
 * when the device holds attempts, notes, bookmarks, settings or library entries the backup lacks or
 * has older copies of, a different graded sheet, or a state that is ahead. Pass `force: true` after
 * the user confirms, or use `mode: 'merge'`, which deletes or overwrites device data only with
 * `force` (state that is ahead; attempts over the cap) and never replaces a graded sheet.
 */
export async function importBackup(
  db: TrainerDb,
  backup: Backup,
  opts: ImportOptions = {},
): Promise<ImportSummary> {
  try {
    return await writePortable(db, BackupSchema.parse(backup), opts);
  } catch (e) {
    if (e instanceof ImportConflictError) {
      throw new BackupError(refusalMessage('This backup', e.reason, e.summary), {
        reason: e.reason,
        summary: e.summary,
      });
    }
    throw e;
  }
}

const utc = (t: number | null) =>
  t === null ? 'unknown' : `${new Date(t).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

/** "612 updates, saved 2026-11-18 08:33 UTC" for one side's state. */
export function describeProgress(version: number | null, updatedAt: number | null): string {
  return `${version ?? 0} update${version === 1 ? '' : 's'}, saved ${utc(updatedAt)}`;
}

/** Text for a refused import of `what` ("This backup", "This code"); safe to show. */
export function refusalMessage(what: string, reason: ImportRefusal, s: ImportSummary): string {
  const nothing = 'Nothing was changed.';
  switch (reason) {
    case 'older':
      return `${what}'s progress is behind the progress on this device (${describeProgress(s.incoming_state_version, s.incoming_state_updated_at)}, against ${describeProgress(s.local_state_version, s.local_state_updated_at)} here). ${nothing}`;
    case 'future':
      return `${what} is dated in the future (${utc(s.incoming_state_updated_at)}). Check the date and time on both devices. ${nothing}`;
    case 'over_cap': {
      const lost = s.attempts.removed;
      const tail =
        lost > 0
          ? `the oldest ${lost} attempt(s) on this device would be deleted`
          : `${s.attempts_over_cap} of its older attempts would be left out`;
      return `Together, this device and ${what.toLowerCase()} hold more attempts than a device keeps, so ${tail}. ${nothing}`;
    }
    case 'would_lose':
      return `${what === 'This backup' ? 'Restoring this backup' : `Applying ${what.toLowerCase()}`} would delete or overwrite ${s.conflicts} item(s) on this device. ${nothing}`;
  }
}

/** What `importBackup` would do with these options, without writing. */
export function previewBackup(
  db: TrainerDb,
  backup: Backup,
  opts: ImportOptions = {},
): Promise<ImportSummary> {
  return planPortableImport(db, BackupSchema.parse(backup), opts);
}

export async function recordBackupDownloaded(db: TrainerDb, now: number = Date.now()): Promise<void> {
  await updateMeta(db, (m) => ({ ...m, last_backup_at: now }), now);
}

/** "Download a backup" nudge: after 50 attempts, then monthly (§10.7 item 5). */
export function shouldNudgeBackup(args: {
  attemptCount: number;
  lastBackupAt: number | null;
  now: number;
}): boolean {
  if (args.attemptCount < BACKUP_NUDGE_FIRST_ATTEMPTS) return false;
  if (args.lastBackupAt === null) return true;
  return args.now - args.lastBackupAt >= BACKUP_NUDGE_INTERVAL_DAYS * DAY_MS;
}

export async function backupNudgeDue(db: TrainerDb, now: number = Date.now()): Promise<boolean> {
  const [meta, attemptCount] = await Promise.all([getMeta(db, now), db.count('attempts')]);
  return shouldNudgeBackup({ attemptCount, lastBackupAt: meta.last_backup_at, now });
}
