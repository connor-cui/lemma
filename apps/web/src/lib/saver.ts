// Local writes that are never silently dropped (TEC-01, TEC-02, TEC-07, TA-03). Every island write
// (drafts, graded sheets, cards, attempt logs) goes through this queue instead of calling lib/local.
//
// - lib/local (IndexedDB + zod) is a lazy chunk. A failed import() is not remembered: the next write,
//   a timer with backoff (1 s doubling to 30 s), `online` and the tab becoming visible all try again.
// - Writes wait in memory, in order, until they succeed. While one has failed, the queue is mirrored to
//   sessionStorage, so a reload of the same tab (an old tab after a deploy, whose chunk now 404s)
//   replays them on the new page, ahead of anything that page queues (TA-10), before it reads anything.
// - A write that can't ever succeed never blocks the ones behind it (TA-03). Errors are classified:
//   * the data is refused (a zod validation error, an IndexedDB DataError: e.g. a stash from an older
//     release) → the write goes to a quarantine list, the queue moves on, and the notice says so;
//   * the device is out of space (QuotaExceededError) → quarantined too, with its own text;
//   * IndexedDB won't open at all → `blocked`;
//   * anything else is retried with backoff, at most MAX_TRIES times, then quarantined.
//   Quarantined writes stay in this tab's memory (and in the stash) for a later retry by reload.
// - The state is published to <SaveNotice>. "offline" is said only when the browser reports no network;
//   an import that fails while online is "this page couldn't load the part that saves" (TA-07).
// Dependency-free (no zod, no @trainer/local) so it costs almost nothing on the page-load JS budget.
import type { DraftMerge } from '@trainer/local/concurrent';
import type { DraftRecord } from '@trainer/local/schema';
import type { LogItem } from './local';

type Local = typeof import('./local');

export type WriteOp =
  | { op: 'draft'; draft: DraftRecord; dirty: number[] }
  /** With `startedAt`, deletes only that run (TB-01); without it, whatever is there (legacy stash). */
  | { op: 'deleteDraft'; id: string; startedAt?: number | null }
  /** Graded sheet + this run's draft delete as one unit, one transaction (TB-02). */
  | {
      op: 'submitSheet';
      key: string;
      value: { submitted_at: number };
      draftId: string;
      startedAt: number | null;
    }
  | { op: 'setting'; key: string; value: unknown }
  | { op: 'sheet'; key: string; value: { submitted_at: number } }
  | { op: 'clearSheet'; key: string }
  | { op: 'card'; key: string; value: unknown }
  /** Save for later (the `bookmarks` store): on adds the problem, off removes it. */
  | { op: 'bookmark'; id: string; on: boolean; at?: number }
  | { op: 'log'; items: LogItem[]; releaseId: string; sessionId?: string | null }
  | { op: 'examSaved' };

/**
 * Why writes are waiting or were set aside: no network; the saving code couldn't load (online, e.g. an
 * old page after a deploy); storage blocked by the browser; out of space; or data the store refused.
 */
export type SaveProblem = 'offline' | 'load' | 'blocked' | 'quota' | 'refused' | 'reset';

export interface SaveStatus {
  pending: number;
  /** Writes set aside because they can't succeed (refused or no space). */
  failed: number;
  problem: SaveProblem | null;
}

interface Job {
  w: WriteOp;
  tries?: number;
  /** Not stashed: the gesture's persistence request (logs only) and the caller's result hook. */
  persist?: Promise<boolean> | null;
  done?: (result: unknown) => void;
}

const STASH = 'trainer:pending-writes';
const MAX_TRIES = 5;
const queue: Job[] = [];
const quarantine: Job[] = [];
let quarantineWhy: SaveProblem | null = null;
let localP: Promise<Local> | null = null;
let running: Promise<void> | null = null;
let failures = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let status: SaveStatus = { pending: 0, failed: 0, problem: null };
const listeners = new Set<(s: SaveStatus) => void>();

function publish(problem: SaveProblem | null) {
  const waiting = queue.length === 0 ? null : problem;
  status = { pending: queue.length, failed: quarantine.length, problem: waiting ?? quarantineWhy };
  for (const l of listeners) l(status);
}

export function saveStatus(): SaveStatus {
  return status;
}

export function onSaveStatus(fn: (s: SaveStatus) => void): () => void {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

/** Writes set aside for lack of space also go to localStorage, which survives closing the tab (TB-02). */
const KEEP = 'trainer:unsaved-writes';

function stash() {
  try {
    const all = [...queue, ...quarantine];
    if (all.length === 0) sessionStorage.removeItem(STASH);
    else sessionStorage.setItem(STASH, JSON.stringify(all.map((j) => j.w)));
  } catch {
    // sessionStorage blocked too: the queue still lives in memory.
  }
  try {
    const keep = quarantineWhy === 'quota' ? [...quarantine, ...queue] : [];
    if (keep.length === 0) localStorage.removeItem(KEEP);
    else localStorage.setItem(KEEP, JSON.stringify(keep.map((j) => j.w)));
  } catch {
    // localStorage full or blocked: sessionStorage still has it for this tab.
  }
}

/** Starts loading the saving code early (on Start, or the first focus of an answer), so the first
 *  write doesn't wait for the download (TB-04). */
export function warmSaver(): void {
  void loadLocal().catch(() => undefined);
}

class ImportFailed extends Error {}

function loadLocal(): Promise<Local> {
  if (!localP) {
    localP = import('./local').catch((e) => {
      // Never cache a failed import (TEC-01): the next attempt imports again.
      localP = null;
      throw new ImportFailed(String(e));
    });
  }
  return localP;
}

async function run(local: Local, job: Job): Promise<unknown> {
  const w = job.w;
  switch (w.op) {
    case 'draft':
      return local.saveDraftMerged(w.draft, new Set(w.dirty));
    case 'deleteDraft':
      return w.startedAt === undefined ? local.deleteDraft(w.id) : local.deleteDraftIf(w.id, w.startedAt);
    case 'submitSheet':
      return local.submitSheet(w.key, w.value, w.draftId, w.startedAt);
    case 'setting':
      return local.putSetting(w.key, w.value);
    case 'sheet':
      return local.putSheet(w.key, w.value);
    case 'clearSheet':
      return local.clearSheet(w.key);
    case 'card':
      return local.putCard(w.key, w.value);
    case 'bookmark':
      return w.on ? local.putBookmark(w.id, w.at ?? Date.now()) : local.deleteBookmark(w.id);
    case 'log':
      return local.logAttempts(w.items, {
        releaseId: w.releaseId,
        sessionId: w.sessionId ?? null,
        persist: job.persist ?? null,
      });
    case 'examSaved':
      return local.examSaved();
  }
}

/** What kind of failure a write error is (TA-03). */
export function classify(e: unknown): 'refused' | 'quota' | 'retry' {
  const name = e && typeof e === 'object' ? String((e as { name?: unknown }).name ?? '') : '';
  if (name === 'QuotaExceededError') return 'quota';
  if (name === 'ZodError' || name === 'DataError' || name === 'DataCloneError' || name === 'ConstraintError')
    return 'refused';
  return 'retry';
}

function schedule() {
  if (timer !== null || queue.length === 0) return;
  const ms = Math.min(30_000, 1000 * 2 ** Math.min(Math.max(failures - 1, 0), 5));
  timer = setTimeout(() => {
    timer = null;
    void drain();
  }, ms);
}

function setAside(job: Job, why: SaveProblem) {
  queue.shift();
  quarantine.push(job);
  quarantineWhy = why;
}

/** Runs the queue until it is empty or a write has to wait. Resolves either way. */
export function drain(): Promise<void> {
  if (running) return running;
  running = (async () => {
    while (queue.length > 0) {
      const job = queue[0] as Job;
      let local: Local;
      try {
        local = await loadLocal();
      } catch {
        failures++;
        publish(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'load');
        stash();
        schedule();
        return;
      }
      let result: unknown;
      try {
        try {
          result = await run(local, job);
        } catch (e0) {
          // A closed connection ("Clear site data", or another tab upgraded the schema): reopen once and
          // retry before judging the write (TB-06).
          if (!(e0 && typeof e0 === 'object' && (e0 as { name?: string }).name === 'InvalidStateError'))
            throw e0;
          local.resetDb();
          try {
            await local.db();
          } catch (open) {
            failures++;
            const v = open && typeof open === 'object' && (open as { name?: string }).name === 'VersionError';
            publish(v ? 'reset' : 'blocked');
            stash();
            schedule();
            return;
          }
          result = await run(local, job);
        }
      } catch (e) {
        let blocked = true;
        try {
          await local.db();
          blocked = false;
        } catch {
          // IndexedDB itself won't open: private mode or blocked site data.
        }
        if (blocked) {
          failures++;
          publish('blocked');
          stash();
          schedule();
          return;
        }
        const kind = classify(e);
        job.tries = (job.tries ?? 0) + 1;
        if (kind === 'retry' && job.tries < MAX_TRIES) {
          failures++;
          publish(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'load');
          stash();
          schedule();
          return;
        }
        // Can't succeed: set it aside so the writes behind it go through (TA-03).
        setAside(job, kind === 'quota' ? 'quota' : 'refused');
        publish(null);
        stash();
        continue;
      }
      queue.shift();
      failures = 0;
      try {
        job.done?.(result);
      } catch {
        // A caller's hook must not stop the queue.
      }
      publish(null);
      stash();
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/**
 * Queues a write. A newer draft of the same exam replaces an older one still waiting (its dirty rows
 * carry over, since they were never written).
 */
export function enqueue(
  w: WriteOp,
  opts: { persist?: Promise<boolean> | null; done?: (result: unknown) => void } = {},
): Promise<void> {
  if (w.op === 'draft') {
    for (let i = queue.length - 1; i > 0; i--) {
      const q = queue[i] as Job;
      if (q.w.op === 'draft' && q.w.draft.draft_id === w.draft.draft_id) {
        const dirty = new Set([...q.w.dirty, ...w.dirty]);
        queue.splice(i, 1);
        w = { ...w, dirty: [...dirty] };
        break;
      }
    }
  }
  queue.push({ w, persist: opts.persist, done: opts.done });
  publish(status.problem);
  if (status.problem !== null) stash();
  return drain();
}

/** Typed result hook for draft writes. */
export function enqueueDraft(
  draft: DraftRecord,
  dirty: Iterable<number>,
  done?: (m: DraftMerge) => void,
): Promise<void> {
  return enqueue(
    { op: 'draft', draft, dirty: [...dirty] },
    { done: done as ((r: unknown) => void) | undefined },
  );
}

/** Resolves once writes stashed by an earlier load of this tab have been tried (call before reading). */
let resumed: Promise<void> | null = null;
export function resumeStashed(): Promise<void> {
  if (resumed) return resumed;
  let jobs: WriteOp[] = [];
  try {
    const raw = typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(STASH);
    jobs = raw ? (JSON.parse(raw) as WriteOp[]) : [];
  } catch {
    jobs = [];
  }
  // Writes kept for lack of space survive a closed tab in localStorage (TB-02); bring them back too.
  try {
    const kept = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEEP);
    if (kept && jobs.length === 0) jobs = JSON.parse(kept) as WriteOp[];
  } catch {
    // ignore
  }
  // Older writes first, ahead of anything this page already queued (TA-10).
  // (If a write is already running it stays first: drain() removes queue[0] when it finishes.)
  queue.splice(running ? 1 : 0, 0, ...jobs.map((w) => ({ w })));
  resumed = queue.length > 0 ? drain() : Promise.resolve();
  return resumed;
}

if (typeof window !== 'undefined') {
  const retry = () => {
    if (queue.length > 0 && document.visibilityState === 'visible') void drain();
  };
  window.addEventListener('online', retry);
  document.addEventListener('visibilitychange', retry);
  // Whatever is still waiting when the page goes away is stashed, not only after a failure (TB-04): a
  // reload or a close during the first, slow download of the saving code keeps the answers.
  const keep = () => {
    if (queue.length > 0 || quarantine.length > 0) stash();
  };
  window.addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') keep();
  });
}
