/**
 * Planning an import of portable data (backup or transfer code) against what is already on the device
 * (GRD-A-03, GRD-B-01, GRD-B-02; CONTRACTS round-B item 2). The plan is computed from both sides
 * before anything is written, so the caller can show a summary first and the write can refuse when
 * it would lose data on this device.
 *
 * Rules for `merge` (transfer codes; backups on request). Without `force`, nothing on the device is
 * deleted or overwritten with less:
 * - **Graded sheets** (`sheet:<exam_id>`): the device's sheet is never replaced or nulled. A different
 *   incoming sheet (another submission) is kept next to it as `sheet:<exam_id>:<submitted_at>`. An
 *   incoming `null` ("Take this exam again" on the other device) deletes nothing. Kept sheets
 *   (`sheet:<exam_id>:<t>`) are only ever added. `force` does not change this.
 * - **Learner state** (θ and blobs): the higher `state_version` wins; on a tie, the later `updated_at`
 *   wins. If the device's state wins, the import is a conflict (the incoming state would be dropped,
 *   or with `force` it replaces the device's). A device state with `state_version` 0 never blocks.
 * - **Attempts**: union by `attempt_key`. If the union exceeds the cap, the import is a conflict;
 *   only `force` prunes (the oldest keys go), and the device attempts it deletes are counted.
 * - Notes, other settings and library entries keep the copy with the larger `updated_at`; bookmarks
 *   (no edit time) keep the device's copy.
 *
 * `replace` (backup restore): the incoming data becomes the device's portable data. Any device record
 * the incoming data lacks, holds an older copy of, or (for graded sheets) holds a different copy of
 * would be lost: that is a conflict.
 *
 * In both modes, incoming records dated more than 1 day in the future (an attempt key's ULID time,
 * or any timestamp) are left out and counted as `rejected`, and so are records that fail the
 * cross-field checks (`attemptProblem`, `settingValueProblem`). An incoming state dated in the future
 * is a conflict. Every overwrite or deletion that happens only because of `force` is counted in
 * `summary.forced`.
 */
import { DAY_MS } from './defaults';
import { ulidTime } from './encoding';
import {
  type AttemptRecord,
  attemptProblem,
  type BookmarkRecord,
  CURRENT_SHEET_KEY,
  type LibraryRecord,
  type NoteRecord,
  type SettingRecord,
  type StateRecord,
  settingValueProblem,
} from './schema';

export type ImportMode = 'replace' | 'merge';

export interface PortableData {
  state: StateRecord | null;
  attempts: AttemptRecord[];
  notes: NoteRecord[];
  bookmarks: BookmarkRecord[];
  settings: SettingRecord[];
  library: LibraryRecord[];
}

export interface StoreSummary {
  /** Incoming records the device didn't have. */
  added: number;
  /** Device records overwritten by a newer incoming copy (in `replace`: by any differing copy). */
  updated: number;
  /** Device records kept because they are newer than the incoming copy, or never replaced (sheets). */
  kept_local: number;
  /** Records present on both sides with the same timestamp (or the same content). */
  unchanged: number;
  /** Device records deleted: absent from the incoming data (`replace`) or pruned by the cap (`force`). */
  removed: number;
  /** Incoming graded sheets that differ from the device's, kept as `sheet:<exam_id>:<submitted_at>`. */
  kept_alongside: number;
  /** Incoming records left out: dated > 1 day in the future, or failing a cross-field check. */
  rejected: number;
}

export type StatePlan =
  /** Neither side has a state record. */
  | 'none'
  /** Only the device has one; it stays. */
  | 'keep_local'
  /** The device has none (or one without progress); the incoming one is written. */
  | 'add'
  /** The incoming state is ahead (higher `state_version`, or equal and later) and replaces the device's. */
  | 'replace_older_local'
  /** Same `state_version` and `updated_at` on both sides; the device's copy stays. */
  | 'same'
  /**
   * The device's state is ahead (higher `state_version`, or equal and later): a conflict. Kept unless
   * `force`. (The name predates GRD-B-01; "older" here means "behind", not only "earlier".)
   */
  | 'incoming_older'
  /** The incoming state is dated more than 1 day in the future: a conflict. */
  | 'incoming_future';

export interface ImportSummary {
  mode: ImportMode;
  state: StatePlan;
  local_state_updated_at: number | null;
  incoming_state_updated_at: number | null;
  local_state_version: number | null;
  incoming_state_version: number | null;
  attempts: StoreSummary;
  notes: StoreSummary;
  bookmarks: StoreSummary;
  settings: StoreSummary;
  /** The subset of `settings` that are graded exam sheets (`sheet:…`). */
  sheets: StoreSummary;
  library: StoreSummary;
  /**
   * Attempts the cap leaves out of the union (device and incoming together). In `merge`, > 0 is a
   * conflict: without `force` nothing is pruned.
   */
  attempts_over_cap: number;
  /**
   * Things applying without `force` is refused to protect: device records that would be deleted or
   * overwritten (`replace`), a device state that is ahead or an incoming state dated in the future
   * (1 each), and an attempts union over the cap (its device attempts that would be pruned, at least 1).
   */
  conflicts: number;
  /**
   * What `force` does that a plain apply would not: device records overwritten (state, records in
   * `replace`) and device records deleted (cap pruning, records missing from a `replace`). Both are 0
   * unless `force` was passed.
   */
  forced: { overwritten: number; removed: number };
  /** True once the data was written (false for a preview or a refused import). */
  applied: boolean;
}

/** One planned write set: what to put and which device keys to delete. */
export interface ImportPlan {
  summary: ImportSummary;
  clearAll: boolean;
  state: StateRecord | null;
  puts: {
    attempts: AttemptRecord[];
    notes: NoteRecord[];
    bookmarks: BookmarkRecord[];
    settings: SettingRecord[];
    library: LibraryRecord[];
  };
  deleteAttempts: string[];
}

const emptySummary = (): StoreSummary => ({
  added: 0,
  updated: 0,
  kept_local: 0,
  unchanged: 0,
  removed: 0,
  kept_alongside: 0,
  rejected: 0,
});

/** JSON text with object keys sorted, so two copies of the same value compare equal. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

type Decision<T> =
  /** The device has no record at this key. */
  | { kind: 'add' }
  | { kind: 'unchanged' }
  /** The incoming copy is newer and replaces the device's (no data lost). */
  | { kind: 'update' }
  /** `replace` only: the device's copy would be lost (a conflict). */
  | { kind: 'overwrite' }
  /** `merge` only: the device's copy stays. */
  | { kind: 'keep' }
  /** `merge` only: the device's copy stays and the incoming one is kept under another key. */
  | { kind: 'alongside'; record: T };

interface StorePlan<T> {
  puts: T[];
  summary: StoreSummary;
  /** Device records overwritten (conflicts). */
  overwrites: number;
  /** Device records deleted (conflicts). */
  removals: number;
}

/** Plans one keyed store. `reject` leaves an incoming record out (counted as `rejected`). */
function planStore<T>(
  local: readonly T[],
  incoming: readonly T[],
  o: {
    keyOf: (r: T) => string;
    decide: (r: T, cur: T | undefined) => Decision<T>;
    reject: (r: T) => boolean;
    mode: ImportMode;
    sub?: { match: (key: string) => boolean; summary: StoreSummary };
  },
): StorePlan<T> {
  const summary = emptySummary();
  const bump = (key: string, field: keyof StoreSummary) => {
    summary[field]++;
    if (o.sub?.match(key)) o.sub.summary[field]++;
  };
  const localByKey = new Map(local.map((r) => [o.keyOf(r), r]));
  const incomingKeys = new Set<string>();
  const puts = new Map<string, T>();
  let overwrites = 0;
  let removals = 0;
  for (const r of incoming) {
    const key = o.keyOf(r);
    if (o.reject(r)) {
      bump(key, 'rejected');
      continue;
    }
    incomingKeys.add(key);
    const cur = localByKey.get(key);
    const d = o.decide(r, cur);
    switch (d.kind) {
      case 'add':
        puts.set(key, r);
        bump(key, 'added');
        break;
      case 'unchanged':
        bump(key, 'unchanged');
        if (o.mode === 'replace') puts.set(key, r); // the store is cleared first
        break;
      case 'update':
        puts.set(key, r);
        bump(key, 'updated');
        break;
      case 'overwrite':
        puts.set(key, r);
        bump(key, 'updated');
        overwrites++;
        break;
      case 'keep':
        bump(key, 'kept_local');
        break;
      case 'alongside': {
        const along = o.keyOf(d.record);
        bump(key, 'kept_local');
        if (localByKey.has(along) || puts.has(along)) break; // that submission is already here
        puts.set(along, d.record);
        bump(along, 'kept_alongside');
        break;
      }
    }
  }
  if (o.mode === 'replace') {
    for (const key of localByKey.keys()) {
      if (incomingKeys.has(key)) continue;
      bump(key, 'removed');
      removals++;
    }
  }
  return { puts: [...puts.values()], summary, overwrites, removals };
}

/** Newer-timestamp-wins decisions; `stamp` = null means no edit time (equal content or the device wins). */
function byStamp<T>(stamp: ((r: T) => number) | null, mode: ImportMode) {
  return (r: T, cur: T | undefined): Decision<T> => {
    if (cur === undefined) return { kind: 'add' };
    const order = stamp ? Math.sign(stamp(r) - stamp(cur)) : canonical(r) === canonical(cur) ? 0 : -1;
    if (order === 0) return { kind: 'unchanged' };
    if (order > 0) return { kind: 'update' };
    return mode === 'replace' ? { kind: 'overwrite' } : { kind: 'keep' };
  };
}

const submittedAt = (v: unknown): number | null => {
  const t = (v as { submitted_at?: unknown } | null)?.submitted_at;
  return typeof t === 'number' && Number.isSafeInteger(t) && t >= 0 ? t : null;
};

/** Settings: graded sheets follow the sheet rules; every other key is newest-wins. */
function settingsDecide(mode: ImportMode) {
  const plain = byStamp<SettingRecord>((r) => r.updated_at, mode);
  return (r: SettingRecord, cur: SettingRecord | undefined): Decision<SettingRecord> => {
    if (!r.key.startsWith('sheet:')) return plain(r, cur);
    if (cur === undefined) return { kind: 'add' };
    if (canonical(r.value) === canonical(cur.value)) return { kind: 'unchanged' };
    // A different copy of a graded sheet: `replace` may only overwrite it as a conflict.
    if (mode === 'replace') return { kind: 'overwrite' };
    // A kept sheet (`sheet:<exam>:<t>`) is one submission; the device's copy stays.
    if (!CURRENT_SHEET_KEY.test(r.key)) return { kind: 'keep' };
    // An incoming null ("Take this exam again" elsewhere) never deletes the device's sheet.
    if (r.value === null) return { kind: 'keep' };
    const t = submittedAt(r.value);
    // Same submission (only rework or reveals differ): the device's copy stays.
    if (t === null || submittedAt(cur.value) === t) return { kind: 'keep' };
    return { kind: 'alongside', record: { ...r, key: `${r.key}:${t}` } };
  };
}

/** How long the device's clock may lag another device's before a record counts as "in the future". */
export const IMPORT_FUTURE_SLACK_MS = DAY_MS;

/**
 * Plans importing `incoming` into a device holding `local`. Pure: it writes nothing.
 * `cap` is the attempts cap (newest `cap` attempt keys are kept); `now` (default `Date.now()`) dates
 * the "more than 1 day in the future" check.
 */
export function planImport(
  local: PortableData,
  incoming: PortableData,
  opts: { mode: ImportMode; cap: number; force?: boolean; now?: number },
): ImportPlan {
  const { mode, cap } = opts;
  const force = opts.force === true;
  const limit = (opts.now ?? Date.now()) + IMPORT_FUTURE_SLACK_MS;
  const sheets = emptySummary();

  const notes = planStore(local.notes, incoming.notes, {
    keyOf: (r) => r.problem_id,
    decide: byStamp((r) => r.updated_at, mode),
    reject: (r) => r.updated_at > limit,
    mode,
  });
  const bookmarks = planStore(local.bookmarks, incoming.bookmarks, {
    keyOf: (r) => r.problem_id,
    decide: byStamp(null, mode),
    reject: (r) => r.created_at > limit,
    mode,
  });
  const settings = planStore(local.settings, incoming.settings, {
    keyOf: (r) => r.key,
    decide: settingsDecide(mode),
    reject: (r) => r.updated_at > limit || settingValueProblem(r.key, r.value) !== null,
    mode,
    sub: { match: (key) => key.startsWith('sheet:'), summary: sheets },
  });
  const library = planStore(local.library, incoming.library, {
    keyOf: (r) => r.exam_id,
    decide: byStamp((r) => r.updated_at, mode),
    reject: (r) => r.updated_at > limit,
    mode,
  });

  // Attempts: union (merge) or the incoming set (replace); the newest `cap` keys survive.
  const attempts = emptySummary();
  const localKeys = new Set(local.attempts.map((a) => a.attempt_key));
  const incomingByKey = new Map<string, AttemptRecord>();
  for (const a of incoming.attempts) {
    const t = ulidTime(a.attempt_key);
    if (!(t <= limit) || a.created_at > limit || (a.client_ts ?? 0) > limit || attemptProblem(a) !== null) {
      attempts.rejected++;
      continue;
    }
    incomingByKey.set(a.attempt_key, a);
  }
  const union =
    mode === 'replace' ? [...incomingByKey.keys()] : [...new Set([...localKeys, ...incomingByKey.keys()])];
  union.sort();
  const overCap = Math.max(0, union.length - cap);
  const kept = new Set(union.slice(overCap));
  const attemptPuts: AttemptRecord[] = [];
  for (const [key, rec] of incomingByKey) {
    if (localKeys.has(key)) {
      attempts.unchanged++;
      if (mode === 'replace' && kept.has(key)) attemptPuts.push(rec);
    } else if (kept.has(key)) {
      attempts.added++;
      attemptPuts.push(rec);
    }
  }
  const deleteAttempts: string[] = [];
  for (const key of localKeys) {
    if (kept.has(key)) continue;
    attempts.removed++;
    if (mode === 'merge') deleteAttempts.push(key);
  }
  // Every device attempt that would not survive is a conflict (GRD-B-02). In merge, a union over the
  // cap is a conflict even when only incoming attempts would be left out.
  const attemptConflicts =
    mode === 'merge' ? (overCap > 0 ? Math.max(1, attempts.removed) : 0) : attempts.removed;

  const st = planState(local.state, incoming.state, limit);
  const stateConflict = st.plan === 'incoming_older' || st.plan === 'incoming_future' ? 1 : 0;
  let stateWrite: StateRecord | null = null;
  if (
    incoming.state &&
    (st.write || (stateConflict && force) || (mode === 'replace' && st.plan === 'same'))
  ) {
    stateWrite = incoming.state;
  }
  // In replace mode the device's state is dropped when the incoming data has none.
  const stateLoss = mode === 'replace' && !incoming.state && local.state ? 1 : 0;

  const conflicts =
    notes.overwrites +
    notes.removals +
    bookmarks.overwrites +
    bookmarks.removals +
    settings.overwrites +
    settings.removals +
    library.overwrites +
    library.removals +
    attemptConflicts +
    stateConflict +
    stateLoss;

  const forced = { overwritten: 0, removed: 0 };
  if (force) {
    forced.overwritten =
      notes.overwrites +
      bookmarks.overwrites +
      settings.overwrites +
      library.overwrites +
      (stateConflict && local.state ? 1 : 0);
    forced.removed =
      notes.removals +
      bookmarks.removals +
      settings.removals +
      library.removals +
      attempts.removed +
      stateLoss;
  }

  return {
    summary: {
      mode,
      state: st.plan,
      local_state_updated_at: local.state?.updated_at ?? null,
      incoming_state_updated_at: incoming.state?.updated_at ?? null,
      local_state_version: local.state?.state_version ?? null,
      incoming_state_version: incoming.state?.state_version ?? null,
      attempts,
      notes: notes.summary,
      bookmarks: bookmarks.summary,
      settings: settings.summary,
      sheets,
      library: library.summary,
      attempts_over_cap: overCap,
      conflicts,
      forced,
      applied: false,
    },
    clearAll: mode === 'replace',
    state: stateWrite,
    puts: {
      attempts: attemptPuts,
      notes: notes.puts,
      bookmarks: bookmarks.puts,
      settings: settings.puts,
      library: library.puts,
    },
    deleteAttempts,
  };
}

/**
 * State rule (CONTRACTS round-B item 2): the higher `state_version` wins; on a tie the later
 * `updated_at` wins; the device winning is a conflict. A device state without progress
 * (`state_version` 0) never blocks; an incoming state dated past `limit` always conflicts.
 */
function planState(
  local: StateRecord | null,
  incoming: StateRecord | null,
  limit: number,
): { plan: StatePlan; write: boolean } {
  if (!incoming) return { plan: local ? 'keep_local' : 'none', write: false };
  if (incoming.updated_at > limit) return { plan: 'incoming_future', write: false };
  if (!local || local.state_version === 0) return { plan: 'add', write: true };
  const order =
    Math.sign(incoming.state_version - local.state_version) ||
    Math.sign(incoming.updated_at - local.updated_at);
  if (order > 0) return { plan: 'replace_older_local', write: true };
  if (order === 0) return { plan: 'same', write: false };
  return { plan: 'incoming_older', write: false };
}
