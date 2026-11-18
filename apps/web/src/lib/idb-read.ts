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
