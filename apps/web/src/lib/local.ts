// Browser-side wrapper over @trainer/local (IndexedDB schema v2, §10.7). Islands import this module
// with a dynamic import() so IndexedDB code and its zod schemas load only when they are needed.
import './zod-csp';
import { type AttemptContext, type AttemptEvent, recordAttempt } from '@trainer/core';
import { recentAttempts, saveAttempts } from '@trainer/local/attempts';
import {
  asideDrafts,
  clearSheetSlot,
  type DraftMerge,
  deleteDraftIf as deleteRunIf,
  saveDraftMerged as mergeAndSave,
  putCardMerged,
  putSheetMerged,
  submitSheetMerged,
} from '@trainer/local/concurrent';
import { TrainerDb } from '@trainer/local/db';
import { ulid } from '@trainer/local/encoding';
import { recordExamSaved } from '@trainer/local/install';
import { onAttemptSaved } from '@trainer/local/persistence';
import type { AttemptRecord, DraftRecord } from '@trainer/local/schema';

let dbPromise: Promise<TrainerDb> | null = null;

/**
 * The open database. The connection is dropped when the browser closes it ("Clear site data") or another
 * tab upgrades the schema (TB-06), so the next write reopens instead of failing against a closed handle.
 */
export function db(): Promise<TrainerDb> {
  if (!dbPromise) {
    const p: Promise<TrainerDb> = TrainerDb.open()
      .then((d) => {
        const drop = () => {
          if (dbPromise === p) dbPromise = null;
        };
        d.raw.addEventListener('close', drop);
        d.raw.addEventListener('versionchange', drop);
        return d;
      })
      .catch((e) => {
        dbPromise = null;
        throw e;
      });
    dbPromise = p;
  }
  return dbPromise;
}

/** Forgets the cached connection (after an InvalidStateError), so the next call reopens (TB-06). */
export function resetDb(): void {
  const p = dbPromise;
  dbPromise = null;
  void p
    ?.then((d) => {
      try {
        d.close();
      } catch {
        // already closed
      }
    })
    .catch(() => undefined);
}

/* ------------------------------------------------------------- drafts --- */

export async function loadDraft(draftId: string): Promise<DraftRecord | undefined> {
  return (await db()).get('drafts', draftId);
}

export async function saveDraft(draft: DraftRecord): Promise<void> {
  await (await db()).put('drafts', draft);
}

/** Writes only this tab's changed rows over the stored draft (two tabs on one exam, TEC-03). */
export async function saveDraftMerged(draft: DraftRecord, dirty: ReadonlySet<number>): Promise<DraftMerge> {
  return mergeAndSave(await db(), draft, dirty);
}

/** A graded sheet: never replaces a different graded sheet under the same key (TEC-03). */
export async function putSheet(key: string, value: { submitted_at: number }): Promise<string> {
  return putSheetMerged(await db(), key, value);
}

/** *Take this exam again*: clears the slot, keeping any graded sheet in it as a copy (TA-01). */
export async function clearSheet(key: string): Promise<string | null> {
  return clearSheetSlot(await db(), key);
}

/** A practice card: the further-along card wins (TEC-13). Returns what the slot holds afterwards. */
export async function putCard(key: string, value: unknown): Promise<unknown> {
  return putCardMerged(await db(), key, value as never);
}

/** Deletes this tab's run only (TB-01). */
export async function deleteDraftIf(id: string, startedAt: number | null): Promise<boolean> {
  return deleteRunIf(await db(), id, startedAt);
}

/** Graded sheet + this run's draft delete, in one transaction (TB-02). */
export async function submitSheet(
  key: string,
  value: { submitted_at: number },
  draftId: string,
  startedAt: number | null,
): Promise<string> {
  return submitSheetMerged(await db(), key, value, draftId, startedAt);
}

/** Runs of this exam kept aside on this device (TB-08). */
export async function otherRuns(examId: string): Promise<DraftRecord[]> {
  return asideDrafts(await db(), examId);
}

export async function deleteDraft(draftId: string): Promise<void> {
  await (await db()).delete('drafts', draftId);
}

/* ----------------------------------------------------------- settings --- */

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const rec = await (await db()).get('settings', key);
  return rec ? (rec.value as T) : undefined;
}

export async function putSetting(key: string, value: unknown): Promise<void> {
  await (await db()).put('settings', { key, value: value as never, updated_at: Date.now() });
}

/* ---------------------------------------------------------- bookmarks --- */

/** Save for later: one record per problem in the `bookmarks` store (kept on this device only). */
export async function putBookmark(problemId: string, at: number): Promise<void> {
  const d = await db();
  // Saving again keeps the first date and any note.
  if (await d.get('bookmarks', problemId)) return;
  await d.put('bookmarks', { problem_id: problemId, note: null, created_at: at });
}

export async function deleteBookmark(problemId: string): Promise<void> {
  await (await db()).delete('bookmarks', problemId);
}

/* ----------------------------------------------------------- attempts --- */

export interface LogItem {
  problemId: string;
  event: AttemptEvent;
  ctx: Omit<AttemptContext, 'firstEver'>;
  response: string | null;
  slot?: AttemptRecord['slot'];
}

export interface LogMeta {
  releaseId: string;
  sessionId?: string | null;
  /**
   * The `navigator.storage.persist()` call made synchronously in the click handler (GRD-A-13). When
   * present, @trainer/local records its result instead of calling `persist()` again after the save.
   */
  persist?: Promise<boolean> | null;
}

/** Problem ids this device has any attempt for (is_first needs "no earlier attempt", §8.3). */
async function attemptedIds(d: TrainerDb): Promise<Set<string>> {
  const all = await recentAttempts(d, 5000);
  return new Set(all.map((a) => a.problem_id));
}

/**
 * Computes each record locally with @trainer/core (§8.3, the "logging record shape") and saves it.
 * Then requests persistent storage once, after the first saved attempt (§10.7 item 4, AT-M1-19).
 */
export async function logAttempts(items: readonly LogItem[], meta: LogMeta): Promise<AttemptRecord[]> {
  const d = await db();
  const seen = await attemptedIds(d);
  const now = Date.now();
  const out: AttemptRecord[] = [];
  items.forEach((it, seq) => {
    const rec = recordAttempt(it.event, { ...it.ctx, firstEver: !seen.has(it.problemId) });
    if (!rec) return;
    out.push({
      attempt_key: ulid(now + seq),
      problem_id: it.problemId,
      session_id: meta.sessionId ?? null,
      seq: items.length > 1 ? seq : null,
      slot: it.slot ?? null,
      template_id: null,
      pred_p: null,
      sel_p: null,
      source: rec.source,
      timing_mode: rec.timing_mode,
      time_ms: rec.time_ms === null ? null : Math.round(rec.time_ms),
      answered_at_ms: rec.answered_at_ms === null ? null : Math.round(rec.answered_at_ms),
      response: it.response,
      outcome: rec.outcome,
      hints_used: rec.hints_used,
      technique_hint: rec.technique_hint ? 1 : 0,
      solution_viewed_before: rec.solution_viewed_before ? 1 : 0,
      saw_answer_first: rec.saw_answer_first ? 1 : 0,
      is_first: rec.is_first ? 1 : 0,
      is_clean: rec.is_clean ? 1 : 0,
      self_error: null,
      tech_vote: null,
      arm: null,
      scale_id: 'v1',
      model_version: 'm1-prior',
      release_id: meta.releaseId,
      client_ts: now,
      created_at: now,
    });
  });
  if (out.length > 0) {
    await saveAttempts(d, out);
    const gesture = meta.persist;
    // Waited for at most a second: Firefox answers persist() only once the person responds to its
    // permission prompt, and the attempt is already saved. Waiting longer would keep the form "saving"
    // (and block what follows a save) until then; a late result is still recorded in meta when it arrives.
    const recorded = onAttemptSaved(d, gesture ? { storage: { persist: () => gesture } } : {}).catch(
      () => null,
    );
    await Promise.race([recorded, new Promise((r) => setTimeout(r, 1000))]);
  }
  return out;
}

export async function examSaved(): Promise<void> {
  await recordExamSaved(await db());
}
