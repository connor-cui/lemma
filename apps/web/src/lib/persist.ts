// Storage persistence on a user gesture (§10.7 item 4, GRD-A-13). `navigator.storage.persist()` must be
// called while the click's transient activation is still live, so the islands call `persistInGesture`
// synchronously in their submit handlers, before any await. The promise is handed to @trainer/local,
// which records the result in `meta` after the first attempt is saved (`onAttemptSaved`).
// Dependency-free, so it costs nothing on the page-load JS budget.
import { readRecord } from './idb-read';

let requested: boolean | null = null;
let pending: Promise<boolean> | null = null;

/** Reads whether persistence was already requested on this device (call on mount). */
export async function loadPersistFlag(): Promise<void> {
  const meta = await readRecord<{ persistence: unknown }>('meta', 'v');
  requested = meta ? meta.persistence !== null && meta.persistence !== undefined : false;
}

/**
 * Call synchronously inside a click/submit handler. Asks once per device (never again after `meta`
 * records a request) and returns the pending result for `logAttempts` to record.
 */
export function persistInGesture(): Promise<boolean> | null {
  if (pending) return pending;
  if (requested !== false) return null;
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
  if (!storage?.persist) return null;
  try {
    pending = storage.persist().catch(() => false);
  } catch {
    pending = null;
  }
  return pending;
}

/** The request made during the gesture, if any. */
export function pendingPersist(): Promise<boolean> | null {
  return pending;
}
