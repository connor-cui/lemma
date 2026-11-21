// A read-only IndexedDB lookup with no dependencies, used at page load so the exam page can restore a
// draft or a graded sheet without loading @trainer/local and its zod schemas (the JS budget on exam
// pages is 35 KB gzipped, §10.4). All writes still go through @trainer/local, loaded on first change.
// It never creates the database: a first visit aborts the implicit upgrade and reads nothing.
import { DB_NAME } from '@trainer/local/defaults';

export function readRecord<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME);
    } catch {
      resolve(undefined);
      return;
    }
    req.onupgradeneeded = () => {
      // The database does not exist yet; don't create an empty one.
      req.transaction?.abort();
    };
    req.onerror = () => resolve(undefined);
    req.onblocked = () => resolve(undefined);
    req.onsuccess = () => {
      const db = req.result;
      try {
        if (!db.objectStoreNames.contains(store)) {
          db.close();
          resolve(undefined);
          return;
        }
        const get = db.transaction(store, 'readonly').objectStore(store).get(key);
        get.onsuccess = () => {
          db.close();
          resolve(get.result as T | undefined);
        };
        get.onerror = () => {
          db.close();
          resolve(undefined);
        };
      } catch {
        db.close();
        resolve(undefined);
      }
    };
  });
}

/**
 * Whether this browser lets the site use IndexedDB at all (TEC-07). An open that we abort ourselves on
 * a first visit still counts as working; an exception or any other error (private mode, blocked site
 * data) does not.
 */
export function storageWorks(): Promise<boolean> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME);
    } catch {
      resolve(false);
      return;
    }
    let aborted = false;
    req.onupgradeneeded = () => {
      aborted = true;
      req.transaction?.abort();
    };
    req.onerror = () => resolve(aborted);
    req.onblocked = () => resolve(true);
    req.onsuccess = () => {
      req.result.close();
      resolve(true);
    };
  });
}

/**
 * Settings whose key starts with `prefix` (read-only, no @trainer/local): the exam page lists the runs
 * kept aside (`run:<exam>:…`, TB-08) without loading the storage chunk at page load (§10.4 budget).
 */
export function readSettingsByPrefix<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME);
    } catch {
      resolve([]);
      return;
    }
    req.onupgradeneeded = () => req.transaction?.abort();
    req.onerror = () => resolve([]);
    req.onblocked = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      try {
        if (!db.objectStoreNames.contains('settings')) {
          db.close();
          resolve([]);
          return;
        }
        const get = db
          .transaction('settings', 'readonly')
          .objectStore('settings')
          .getAll(IDBKeyRange.bound(prefix, `${prefix}￿`));
        get.onsuccess = () => {
          db.close();
          resolve(get.result as { key: string; value: T }[]);
        };
        get.onerror = () => {
          db.close();
          resolve([]);
        };
      } catch {
        db.close();
        resolve([]);
      }
    };
  });
}

/** Every record of a store (read-only, no @trainer/local): one read for a whole page of statuses. */
export function readAllRecords<T>(store: string): Promise<T[]> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME);
    } catch {
      resolve([]);
      return;
    }
    req.onupgradeneeded = () => req.transaction?.abort();
    req.onerror = () => resolve([]);
    req.onblocked = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      try {
        if (!db.objectStoreNames.contains(store)) {
          db.close();
          resolve([]);
          return;
        }
        const get = db.transaction(store, 'readonly').objectStore(store).getAll();
        get.onsuccess = () => {
          db.close();
          resolve(get.result as T[]);
        };
        get.onerror = () => {
          db.close();
          resolve([]);
        };
      } catch {
        db.close();
        resolve([]);
      }
    };
  });
}
