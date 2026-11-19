// Concurrent tabs on one device (TEC-03, CONTRACTS round-B item 2 applied to tabs): two tabs of the same
// exam share one IndexedDB, so a write must never replace what the other tab wrote without a trace.
//
// - Drafts: a tab writes only the rows it changed since it last synced (`dirty`); every other row comes
//   from the stored draft. The read and the write happen in one readwrite transaction, so a second tab
//   can't slip a write in between. A draft from a different run (another `started_at`) is never
//   written over (TA-02): the newer run (later `started_at`) owns `drafts[<exam>]`, and the older one is
//   kept beside it as the setting `run:<exam>:<started_at>` (settings, not drafts, so backups and
//   transfer codes carry it, TB-08; the exam page lists it under "Other runs on this device"). The caller is told which happened (`conflict`,
//   `aside`), so the notice it shows is true for that tab.
// - Graded sheets: `sheet:<exam>` is never replaced by a different graded sheet (another
//   `submitted_at`). The incoming one is kept alongside as `sheet:<exam>:<submitted_at>`, as an import
//   would be. The same sheet (same `submitted_at`, e.g. after a rework) is updated in place, and a cleared
//   slot (`null`, after *Take this exam again*) takes the new sheet. Clearing the slot (*Take this exam
//   again*) first keeps whatever graded sheet is in it as `sheet:<exam>:<submitted_at>` (TA-01), so a
//   clear from one tab can never delete a sheet another tab graded.
// - Practice cards (TEC-13): `card:<problem>` keeps the further-along card. A card from a later
//   `epoch` (*Try this problem again from the start*) wins; in the same epoch, resolved beats retry
//   beats unanswered, then more graded tries, then more hints. A stale tab can't turn "Correct" back.
import type { TrainerDb } from './db';
import type { DraftRecord, SettingRecord } from './schema';

export type DraftRow = DraftRecord['rows'][number];

export interface DraftMerge {
  /** What `drafts[<exam>]` holds after the write. */
  draft: DraftRecord;
  /** Rows taken from the stored draft that differ from this tab's copy (another tab changed them). */
  adopted: number[];
  /** The stored draft belongs to a different run. */
  conflict: boolean;
  /**
   * On a conflict, the older run's draft, written as `drafts[<exam>:<started_at>]`. `mineAside` says
   * whether that is this tab's run (another tab started a newer one) or the one this tab replaced.
   */
  aside?: DraftRecord;
  mineAside?: boolean;
}

/** The key an older run of an exam is kept under when a newer run takes the slot (TA-02, TB-08). */
export function asideDraftId(draftId: string, startedAt: number | null): string {
  return `run:${draftId}:${startedAt ?? 0}`;
}

/** Pure merge of this tab's draft into the stored one (see the file header). */
export function mergeDraft(
  stored: DraftRecord | undefined,
  mine: DraftRecord,
  dirty: ReadonlySet<number>,
): DraftMerge {
  if (!stored) return { draft: mine, adopted: [], conflict: false };
  if (stored.started_at !== mine.started_at || stored.time_limit_s !== mine.time_limit_s) {
    // Two runs: the newer one owns the slot; the older one is kept, never overwritten (TA-02).
    const mineNewer = (mine.started_at ?? 0) > (stored.started_at ?? 0);
    const older = mineNewer ? stored : mine;
    return {
      draft: mineNewer ? mine : stored,
      adopted: [],
      conflict: true,
      aside: { ...older, draft_id: asideDraftId(older.draft_id, older.started_at) },
      mineAside: !mineNewer,
    };
  }
  const theirs = new Map(stored.rows.map((r) => [r.n, r]));
  const adopted: number[] = [];
  const rows = mine.rows.map((r) => {
    if (dirty.has(r.n)) return r;
    const s = theirs.get(r.n);
    if (!s) return r;
    if (s.response !== r.response || s.answered_at_ms !== r.answered_at_ms) adopted.push(r.n);
    return s;
  });
  // Visible time: neither tab's count is lost; the larger one already includes the shared visits.
  const am = [stored.active_ms, mine.active_ms].filter((x): x is number => typeof x === 'number');
  const draft: DraftRecord = {
    ...mine,
    rows,
    ...(am.length > 0 ? { active_ms: Math.max(...am) } : {}),
    updated_at: Math.max(mine.updated_at, stored.updated_at),
  };
  return { draft, adopted, conflict: false };
}

/** Reads the stored draft and writes the merge in one transaction. */
export async function saveDraftMerged(
  db: TrainerDb,
  mine: DraftRecord,
  dirty: ReadonlySet<number>,
): Promise<DraftMerge> {
  const valid = db.validate('drafts', mine);
  let out: DraftMerge = { draft: valid, adopted: [], conflict: false };
  await db.tx(['drafts', 'settings'], 'readwrite', (tx) => {
    const os = tx.objectStore('drafts');
    const get = os.get(valid.draft_id);
    get.onsuccess = () => {
      out = mergeDraft(get.result as DraftRecord | undefined, valid, dirty);
      os.put(db.validate('drafts', out.draft));
      const aside = out.aside;
      if (aside) {
        const value = db.validate('drafts', { ...aside, draft_id: valid.draft_id });
        tx.objectStore('settings').put(
          db.validate('settings', { key: aside.draft_id, value: value as never, updated_at: Date.now() }),
        );
      }
    };
  });
  return out;
}

interface Submitted {
  submitted_at: number;
}

function submittedAt(v: unknown): number | null {
  if (v && typeof v === 'object' && typeof (v as Submitted).submitted_at === 'number')
    return (v as Submitted).submitted_at;
  return null;
}

/** Where a graded sheet goes: its own key, or a copy beside a different graded sheet already there. */
export function sheetTarget(key: string, existing: unknown, incoming: Submitted): string {
  const at = submittedAt(existing);
  return at === null || at === incoming.submitted_at ? key : `${key}:${incoming.submitted_at}`;
}

/**
 * Writes a graded sheet under `key` unless a different graded sheet is there; then it is kept alongside
 * (see the file header). Returns the key it was written under.
 */
export async function putSheetMerged(db: TrainerDb, key: string, value: Submitted): Promise<string> {
  let target = key;
  await db.tx(['settings'], 'readwrite', (tx) => {
    const os = tx.objectStore('settings');
    const get = os.get(key);
    get.onsuccess = () => {
      const rec = get.result as SettingRecord | undefined;
      target = sheetTarget(key, rec?.value, value);
      os.put(db.validate('settings', { key: target, value: value as never, updated_at: Date.now() }));
    };
  });
  return target;
}

/**
 * Clears `key` (*Take this exam again*) without losing what is there (TA-01): a graded sheet in the slot is
 * first kept as `<key>:<submitted_at>` (unless that copy exists), then the slot is set to `null`. Returns
 * the key of the copy made, or null.
 */
export async function clearSheetSlot(db: TrainerDb, key: string): Promise<string | null> {
  let kept: string | null = null;
  await db.tx(['settings'], 'readwrite', (tx) => {
    const os = tx.objectStore('settings');
    const get = os.get(key);
    get.onsuccess = () => {
      const rec = get.result as SettingRecord | undefined;
      const at = submittedAt(rec?.value);
      const now = Date.now();
      if (at !== null) {
        const copy = `${key}:${at}`;
        const has = os.get(copy);
        has.onsuccess = () => {
          if (!has.result)
            os.put(db.validate('settings', { key: copy, value: rec?.value as never, updated_at: now }));
          os.put(db.validate('settings', { key, value: null as never, updated_at: now }));
        };
        kept = copy;
      } else {
        os.put(db.validate('settings', { key, value: null as never, updated_at: now }));
      }
    };
  });
  return kept;
}

/* ----------------------------------------------------------- practice cards (TEC-13) --- */

interface CardLike {
  epoch?: number;
  card?: { phase?: string; graded?: number; hintsUsed?: number };
  hints?: number;
}

const PHASE_RANK: Record<string, number> = { unanswered: 0, retry_offered: 1, resolved: 2 };

/** Orders two saved cards: positive when `a` is further along than `b` (see the file header). */
export function compareCards(a: CardLike | null | undefined, b: CardLike | null | undefined): number {
  if (!a) return b ? -1 : 0;
  if (!b) return 1;
  const key = (c: CardLike) => [
    c.epoch ?? 0,
    PHASE_RANK[c.card?.phase ?? 'unanswered'] ?? 0,
    c.card?.graded ?? 0,
    Math.max(c.card?.hintsUsed ?? 0, c.hints ?? 0),
  ];
  const ka = key(a);
  const kb = key(b);
  for (let i = 0; i < ka.length; i++) {
    const d = (ka[i] as number) - (kb[i] as number);
    if (d !== 0) return d;
  }
  return 0;
}

/**
 * Writes a practice card unless the stored one is further along (TEC-13). Returns the card the slot
 * holds afterwards, so a stale tab can adopt it.
 */
export async function putCardMerged(db: TrainerDb, key: string, value: CardLike): Promise<CardLike> {
  let kept: CardLike = value;
  await db.tx(['settings'], 'readwrite', (tx) => {
    const os = tx.objectStore('settings');
    const get = os.get(key);
    get.onsuccess = () => {
      const stored = (get.result as SettingRecord | undefined)?.value as CardLike | undefined;
      if (stored && compareCards(stored, value) > 0) {
        kept = stored;
        return;
      }
      os.put(db.validate('settings', { key, value: value as never, updated_at: Date.now() }));
    };
  });
  return kept;
}

/* ------------------------------------------------- run-aware deletes and submit (round B) --- */

/**
 * Deletes `drafts[draftId]` only if it is still the run this tab owns (TB-01): another tab's newer run
 * in the same slot is never deleted. Returns whether it deleted.
 */
export async function deleteDraftIf(
  db: TrainerDb,
  draftId: string,
  startedAt: number | null,
): Promise<boolean> {
  let deleted = false;
  await db.tx(['drafts'], 'readwrite', (tx) => {
    const os = tx.objectStore('drafts');
    const get = os.get(draftId);
    get.onsuccess = () => {
      const stored = get.result as DraftRecord | undefined;
      if (stored && stored.started_at === startedAt) {
        os.delete(draftId);
        deleted = true;
      }
    };
  });
  return deleted;
}

/**
 * Submit as one unit (TB-02): the graded sheet is written (merged as in `putSheetMerged`) and this run's
 * draft deleted (run-aware, as in `deleteDraftIf`) in **one** transaction. If the sheet can't be stored
 * (out of space, refused), nothing happens, so the draft is still there. Returns the sheet's key.
 */
export async function submitSheetMerged(
  db: TrainerDb,
  key: string,
  value: Submitted,
  draftId: string,
  startedAt: number | null,
): Promise<string> {
  let target = key;
  await db.tx(['settings', 'drafts'], 'readwrite', (tx) => {
    const os = tx.objectStore('settings');
    const get = os.get(key);
    get.onsuccess = () => {
      const rec = get.result as SettingRecord | undefined;
      target = sheetTarget(key, rec?.value, value);
      os.put(db.validate('settings', { key: target, value: value as never, updated_at: Date.now() }));
      const ds = tx.objectStore('drafts');
      const d = ds.get(draftId);
      d.onsuccess = () => {
        const stored = d.result as DraftRecord | undefined;
        if (stored && stored.started_at === startedAt) ds.delete(draftId);
      };
    };
  });
  return target;
}

/** Runs of an exam kept aside (TB-08): settings `run:<exam>:<started_at>`, newest first. */
export async function asideDrafts(db: TrainerDb, examId: string): Promise<DraftRecord[]> {
  const all = await db.getAll('settings');
  return all
    .filter((r) => r.key.startsWith(`run:${examId}:`) && r.value && typeof r.value === 'object')
    .map((r) => r.value as unknown as DraftRecord)
    .sort((a, b) => (b.started_at ?? 0) - (a.started_at ?? 0));
}
