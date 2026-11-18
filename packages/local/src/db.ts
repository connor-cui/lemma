/**
 * A small typed wrapper over IndexedDB for the device store (Appendix A.3). No dependencies beyond zod.
 */
import { DB_NAME, DB_VERSION } from './defaults';
import { INDEXES, STORE_NAMES, STORES, type StoreMap, type StoreName } from './schema';

export interface OpenOptions {
  /** Defaults to `globalThis.indexedDB`. Tests pass a `fake-indexeddb` factory. */
  factory?: IDBFactory;
  name?: string;
}

export function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Creates every store and index that is missing. Schema v1 was never shipped, so the v0→v2 and
 * v1→v2 paths are the same: create what is absent and keep what exists.
 */
function upgrade(db: IDBDatabase, tx: IDBTransaction): void {
  for (const name of STORE_NAMES) {
    if (!db.objectStoreNames.contains(name)) {
      db.createObjectStore(name, { keyPath: STORES[name].keyPath });
    }
  }
  for (const ix of INDEXES) {
    const store = tx.objectStore(ix.store);
    if (!store.indexNames.contains(ix.name)) store.createIndex(ix.name, ix.keyPath, { unique: ix.unique });
  }
}

export class TrainerDb {
  readonly raw: IDBDatabase;
  readonly factory: IDBFactory;

  private constructor(raw: IDBDatabase, factory: IDBFactory) {
    this.raw = raw;
    this.factory = factory;
  }

  static open(opts: OpenOptions = {}): Promise<TrainerDb> {
    const factory = opts.factory ?? globalThis.indexedDB;
    if (!factory) return Promise.reject(new Error('IndexedDB is not available'));
    return new Promise((resolve, reject) => {
      const req = factory.open(opts.name ?? DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const tx = req.transaction;
        if (tx) upgrade(req.result, tx);
      };
      req.onsuccess = () => {
        const db = req.result;
        // Another tab opening a newer version must not be blocked by us.
        db.onversionchange = () => db.close();
        resolve(new TrainerDb(db, factory));
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB upgrade blocked by another open tab'));
    });
  }

  /** Deletes the whole database (used by "wipe local data"). The handle must not be used afterwards. */
  static async destroy(opts: OpenOptions = {}): Promise<void> {
    const factory = opts.factory ?? globalThis.indexedDB;
    await promisify(factory.deleteDatabase(opts.name ?? DB_NAME) as IDBRequest<unknown>);
  }

  close(): void {
    this.raw.close();
  }

  validate<S extends StoreName>(store: S, value: unknown): StoreMap[S] {
    return STORES[store].schema.parse(value) as StoreMap[S];
  }

  async get<S extends StoreName>(store: S, key: IDBValidKey): Promise<StoreMap[S] | undefined> {
    const tx = this.raw.transaction(store, 'readonly');
    return (await promisify(tx.objectStore(store).get(key))) as StoreMap[S] | undefined;
  }

  /** All records in key order. */
  async getAll<S extends StoreName>(store: S): Promise<StoreMap[S][]> {
    const tx = this.raw.transaction(store, 'readonly');
    return (await promisify(tx.objectStore(store).getAll())) as StoreMap[S][];
  }

  async count(store: StoreName): Promise<number> {
    const tx = this.raw.transaction(store, 'readonly');
    return promisify(tx.objectStore(store).count());
  }

  async put<S extends StoreName>(store: S, value: StoreMap[S]): Promise<void> {
    const rec = this.validate(store, value);
    const tx = this.raw.transaction(store, 'readwrite');
    tx.objectStore(store).put(rec);
    await txDone(tx);
  }

  async putMany<S extends StoreName>(store: S, values: readonly StoreMap[S][]): Promise<void> {
    const recs = values.map((v) => this.validate(store, v));
    const tx = this.raw.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    for (const r of recs) os.put(r);
    await txDone(tx);
  }

  async delete(store: StoreName, key: IDBValidKey): Promise<void> {
    const tx = this.raw.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    await txDone(tx);
  }

  async clear(store: StoreName): Promise<void> {
    const tx = this.raw.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    await txDone(tx);
  }

  /**
   * Runs `fn` inside one transaction over `stores`. `fn` must only issue requests synchronously or
   * from request callbacks (IndexedDB auto-commits when the task queue empties); do not await
   * unrelated promises inside it.
   */
  async tx<T>(stores: StoreName[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => T): Promise<T> {
    const tx = this.raw.transaction(stores, mode);
    const done = txDone(tx);
    let out: T;
    try {
      out = fn(tx);
    } catch (e) {
      tx.abort();
      await done.catch(() => undefined);
      throw e;
    }
    await done;
    return out;
  }
}
