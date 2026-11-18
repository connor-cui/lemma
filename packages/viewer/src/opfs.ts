/**
 * PDF bytes on the device (§10.6.4): OPFS `pdf/{sha256}.pdf`, falling back to an IndexedDB Blob
 * (the `pdf_blobs` store of `@trainer/local`'s database). The bytes never leave the device.
 */

/** sha256 of the file, lowercase hex (SubtleCrypto). The hash keys everything about the file. */
export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = data instanceof Uint8Array ? data : new Uint8Array(data);
  const digest = await crypto.subtle.digest('SHA-256', buf as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Where the bytes live when OPFS is unavailable. */
export interface BlobFallback {
  put(sha256: string, blob: Blob): Promise<void>;
  get(sha256: string): Promise<Blob | undefined>;
  delete(sha256: string): Promise<void>;
}

/** The subset of `StorageManager` used here, so tests can pass an in-memory OPFS. */
export interface OpfsStorage {
  getDirectory?: () => Promise<FileSystemDirectoryHandle>;
}

export interface StoreOptions {
  fallback: BlobFallback;
  storage?: OpfsStorage | undefined;
}

export type StoredIn = 'opfs' | 'idb';

const DIR = 'pdf';

function storageOf(opts: StoreOptions): OpfsStorage | undefined {
  return 'storage' in opts ? opts.storage : globalThis.navigator?.storage;
}

async function pdfDir(
  storage: OpfsStorage | undefined,
  create: boolean,
): Promise<FileSystemDirectoryHandle | null> {
  if (!storage?.getDirectory) return null;
  try {
    const root = await storage.getDirectory();
    return await root.getDirectoryHandle(DIR, { create });
  } catch {
    return null;
  }
}

/** True when OPFS can be written from this context (Safari's main thread lacks `createWritable`). */
export async function opfsWritable(
  storage: OpfsStorage | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  const dir = await pdfDir(storage, true);
  if (!dir) return false;
  try {
    const fh = await dir.getFileHandle('.probe', { create: true });
    const ok = typeof fh.createWritable === 'function';
    await dir.removeEntry('.probe');
    return ok;
  } catch {
    return false;
  }
}

/** Stores the bytes under their sha256 and reports where they went. */
export async function storePdf(
  bytes: Uint8Array,
  opts: StoreOptions,
): Promise<{ sha256: string; stored_in: StoredIn; size: number }> {
  const sha256 = await sha256Hex(bytes);
  const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
  const dir = await pdfDir(storageOf(opts), true);
  if (dir) {
    try {
      const fh = await dir.getFileHandle(`${sha256}.pdf`, { create: true });
      if (typeof fh.createWritable === 'function') {
        const w = await fh.createWritable();
        await w.write(blob);
        await w.close();
        return { sha256, stored_in: 'opfs', size: bytes.length };
      }
      await dir.removeEntry(`${sha256}.pdf`).catch(() => undefined);
    } catch {
      // Quota, permissions or a partial OPFS: fall through to IndexedDB.
    }
  }
  await opts.fallback.put(sha256, blob);
  return { sha256, stored_in: 'idb', size: bytes.length };
}

export async function readPdf(sha256: string, opts: StoreOptions): Promise<Uint8Array | null> {
  const dir = await pdfDir(storageOf(opts), false);
  if (dir) {
    try {
      const fh = await dir.getFileHandle(`${sha256}.pdf`);
      return new Uint8Array(await (await fh.getFile()).arrayBuffer());
    } catch {
      // Not in OPFS; try the fallback.
    }
  }
  const blob = await opts.fallback.get(sha256);
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}

/** Settings → "Stored only on this device" → Remove. Removes from both places. */
export async function removePdf(sha256: string, opts: StoreOptions): Promise<void> {
  const dir = await pdfDir(storageOf(opts), false);
  if (dir) await dir.removeEntry(`${sha256}.pdf`).catch(() => undefined);
  await opts.fallback.delete(sha256);
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

/** A `BlobFallback` over an open IndexedDB database (normally `TrainerDb.raw`, store `pdf_blobs`). */
export function idbBlobFallback(db: IDBDatabase, storeName = 'pdf_blobs'): BlobFallback {
  const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const tx = db.transaction(storeName, mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    const out = await req(fn(tx.objectStore(storeName)));
    await done;
    return out;
  };
  return {
    put: async (sha256, blob) => {
      await run('readwrite', (s) => s.put({ sha256, blob }));
    },
    get: async (sha256) =>
      ((await run('readonly', (s) => s.get(sha256))) as { blob: Blob } | undefined)?.blob,
    delete: async (sha256) => {
      await run('readwrite', (s) => s.delete(sha256));
    },
  };
}
