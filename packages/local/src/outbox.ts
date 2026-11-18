/**
 * Outbox of queued grade / attempt / beacon requests (§10.7, §10.11). Each item carries an
 * idempotency key; enqueueing the same key twice keeps the first item.
 */
import { type TrainerDb, txDone } from './db';
import { ulid } from './encoding';
import type { OutboxRecord } from './schema';

export type OutboxKind = OutboxRecord['kind'];

export async function enqueueOutbox(
  db: TrainerDb,
  kind: OutboxKind,
  payload: OutboxRecord['payload'],
  opts: { idempotencyKey?: string; now?: number } = {},
): Promise<{ record: OutboxRecord; duplicate: boolean }> {
  const now = opts.now ?? Date.now();
  const key = ulid(now);
  const rec = db.validate('outbox', {
    key,
    kind,
    idempotency_key: opts.idempotencyKey ?? key,
    payload,
    created_at: now,
    tries: 0,
    next_at: now,
    last_error: null,
  });
  const tx = db.raw.transaction('outbox', 'readwrite');
  const os = tx.objectStore('outbox');
  let existing: OutboxRecord | undefined;
  const lookup = os.index('by_idempotency_key').get(rec.idempotency_key);
  lookup.onsuccess = () => {
    existing = lookup.result as OutboxRecord | undefined;
    if (!existing) os.add(rec);
  };
  await txDone(tx);
  return existing ? { record: existing, duplicate: true } : { record: rec, duplicate: false };
}

/** Items in creation order; with `due`, only those whose `next_at` has passed. */
export async function listOutbox(db: TrainerDb, opts: { due?: number } = {}): Promise<OutboxRecord[]> {
  const all = await db.getAll('outbox');
  return opts.due === undefined ? all : all.filter((r) => r.next_at <= (opts.due as number));
}

export function removeOutbox(db: TrainerDb, key: string): Promise<void> {
  return db.delete('outbox', key);
}

/** Records a failed send; the next try waits `retryInMs`. */
export async function markOutboxFailure(
  db: TrainerDb,
  key: string,
  error: string,
  retryInMs: number,
  now: number = Date.now(),
): Promise<OutboxRecord | undefined> {
  const tx = db.raw.transaction('outbox', 'readwrite');
  const os = tx.objectStore('outbox');
  let next: OutboxRecord | undefined;
  const req = os.get(key);
  req.onsuccess = () => {
    const cur = req.result as OutboxRecord | undefined;
    if (!cur) return;
    next = db.validate('outbox', {
      ...cur,
      tries: cur.tries + 1,
      last_error: error,
      next_at: now + retryInMs,
    });
    os.put(next);
  };
  await txDone(tx);
  return next;
}
