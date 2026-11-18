/**
 * Storage persistence (§10.7 item 4, AT-M1-19). `navigator.storage.persist()` is requested after
 * the first saved attempt (call `onAttemptSaved` from the gesture handler that saved it) and again
 * on the first launch in standalone mode. The result is recorded in `meta` for Settings → Local data.
 */
import type { TrainerDb } from './db';
import { currentPlatformEnv, isIOSSafari, type PlatformEnv } from './install';
import { getMeta, updateMeta } from './meta';
import type { PersistenceRecord } from './schema';

/** The subset of `StorageManager` used here, so tests can pass a stub. */
export interface StorageLike {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
  estimate?: () => Promise<StorageEstimate>;
}

function defaultStorage(): StorageLike | undefined {
  return globalThis.navigator?.storage;
}

export interface PersistOptions {
  reason?: PersistenceRecord['reason'];
  storage?: StorageLike | undefined;
  env?: PlatformEnv;
  now?: number;
}

/** Calls `navigator.storage.persist()` and records the result. */
export async function requestPersistence(
  db: TrainerDb,
  opts: PersistOptions = {},
): Promise<PersistenceRecord> {
  const storage = 'storage' in opts ? opts.storage : defaultStorage();
  const env = opts.env ?? currentPlatformEnv();
  const now = opts.now ?? Date.now();
  let result: PersistenceRecord['result'];
  if (!storage?.persist) result = 'unsupported';
  else {
    try {
      result = (await storage.persist()) ? 'granted' : 'denied';
    } catch {
      result = 'error';
    }
  }
  const rec: PersistenceRecord = {
    requested_at: now,
    result,
    reason: opts.reason ?? 'manual',
    standalone: env.standalone,
  };
  await updateMeta(
    db,
    (m) => ({
      ...m,
      persistence: rec,
      persistence_standalone_requested: m.persistence_standalone_requested || env.standalone,
    }),
    now,
  );
  return rec;
}

/** Requests persistence once, after the first saved attempt. Returns null if already requested. */
export async function onAttemptSaved(
  db: TrainerDb,
  opts: PersistOptions = {},
): Promise<PersistenceRecord | null> {
  const m = await getMeta(db, opts.now);
  if (m.persistence !== null) return null;
  return requestPersistence(db, { ...opts, reason: 'first_attempt' });
}

/** Requests persistence on the first launch in standalone mode. Returns null when not applicable. */
export async function onLaunch(db: TrainerDb, opts: PersistOptions = {}): Promise<PersistenceRecord | null> {
  const env = opts.env ?? currentPlatformEnv();
  if (!env.standalone) return null;
  const m = await getMeta(db, opts.now);
  if (m.persistence_standalone_requested) return null;
  return requestPersistence(db, { ...opts, env, reason: 'standalone_launch' });
}

export interface PersistenceStatus {
  supported: boolean;
  /** Live `navigator.storage.persisted()`; null when unsupported. */
  persisted: boolean | null;
  last: PersistenceRecord | null;
  /**
   * Data may be erased: storage is not persisted, or this is an iOS Safari tab, where the 7-day
   * rule applies regardless of persistence (§10.7, verified behaviour).
   */
  at_risk: boolean;
  ios_safari_tab: boolean;
  usage: number | null;
  quota: number | null;
}

export async function persistenceStatus(
  db: TrainerDb,
  opts: { storage?: StorageLike | undefined; env?: PlatformEnv } = {},
): Promise<PersistenceStatus> {
  const storage = 'storage' in opts ? opts.storage : defaultStorage();
  const env = opts.env ?? currentPlatformEnv();
  const m = await getMeta(db);
  let persisted: boolean | null = null;
  if (storage?.persisted) {
    try {
      persisted = await storage.persisted();
    } catch {
      persisted = null;
    }
  }
  let usage: number | null = null;
  let quota: number | null = null;
  if (storage?.estimate) {
    try {
      const e = await storage.estimate();
      usage = e.usage ?? null;
      quota = e.quota ?? null;
    } catch {
      // estimate() can reject in private modes; leave sizes unknown.
    }
  }
  const iosTab = isIOSSafari(env) && !env.standalone;
  return {
    supported: Boolean(storage?.persist),
    persisted,
    last: m.persistence,
    at_risk: iosTab || persisted !== true,
    ios_safari_tab: iosTab,
    usage,
    quota,
  };
}
