import { promisify, type TrainerDb, txDone } from './db';
import { ATTEMPTS_CAP } from './defaults';
import type { AttemptRecord } from './schema';

/**
 * Saves attempts (idempotent on `attempt_key`) and trims the store to the newest `cap` records.
 * ULID keys sort by time, so the oldest records are first in key order.
 */
export async function saveAttempts(
  db: TrainerDb,
  attempts: readonly AttemptRecord[],
  cap: number = ATTEMPTS_CAP,
): Promise<{ saved: number; trimmed: number }> {
  const recs = attempts.map((a) => db.validate('attempts', a));
  const tx = db.raw.transaction('attempts', 'readwrite');
  const os = tx.objectStore('attempts');
  for (const r of recs) os.put(r);
  let trimmed = 0;
  const countReq = os.count();
  countReq.onsuccess = () => {
    let excess = countReq.result - cap;
    if (excess <= 0) return;
    const cur = os.openCursor();
    cur.onsuccess = () => {
      const c = cur.result;
      if (!c || excess <= 0) return;
      c.delete();
      trimmed++;
      excess--;
      c.continue();
    };
  };
  await txDone(tx);
  return { saved: recs.length, trimmed };
}

export function saveAttempt(db: TrainerDb, attempt: AttemptRecord, cap?: number) {
  return saveAttempts(db, [attempt], cap);
}

/** The newest `n` attempts, oldest first. */
export async function recentAttempts(db: TrainerDb, n: number): Promise<AttemptRecord[]> {
  const tx = db.raw.transaction('attempts', 'readonly');
  const os = tx.objectStore('attempts');
  const out: AttemptRecord[] = [];
  await new Promise<void>((resolve, reject) => {
    const cur = os.openCursor(null, 'prev');
    cur.onerror = () => reject(cur.error);
    cur.onsuccess = () => {
      const c = cur.result;
      if (!c || out.length >= n) return resolve();
      out.push(c.value as AttemptRecord);
      c.continue();
    };
  });
  return out.reverse();
}

export async function attemptCount(db: TrainerDb): Promise<number> {
  const tx = db.raw.transaction('attempts', 'readonly');
  return promisify(tx.objectStore('attempts').count());
}
