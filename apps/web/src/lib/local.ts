// Browser-side wrapper over @trainer/local (IndexedDB schema v2, §10.7). Islands import this module
// with a dynamic import() so IndexedDB code and its zod schemas load only when they are needed.
import './zod-csp';
import { type AttemptContext, type AttemptEvent, recordAttempt } from '@trainer/core';
import { recentAttempts, saveAttempts } from '@trainer/local/attempts';
import { TrainerDb } from '@trainer/local/db';
import { ulid } from '@trainer/local/encoding';
import { recordExamSaved } from '@trainer/local/install';
import { onAttemptSaved } from '@trainer/local/persistence';
import type { AttemptRecord, DraftRecord } from '@trainer/local/schema';

let dbPromise: Promise<TrainerDb> | null = null;

export function db(): Promise<TrainerDb> {
  if (!dbPromise) {
    dbPromise = TrainerDb.open().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

/* ------------------------------------------------------------- drafts --- */

export async function loadDraft(draftId: string): Promise<DraftRecord | undefined> {
  return (await db()).get('drafts', draftId);
}

export async function saveDraft(draft: DraftRecord): Promise<void> {
  await (await db()).put('drafts', draft);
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
    await onAttemptSaved(d, gesture ? { storage: { persist: () => gesture } } : {});
  }
  return out;
}

export async function examSaved(): Promise<void> {
  await recordExamSaved(await db());
}
