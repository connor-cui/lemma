// Save for later (UX round 2): problems the student keeps in the `bookmarks` store of the device's
// IndexedDB ("trainer"), keyed by problem id. Reads are dependency-free (lib/idb-read), writes go through
// the saver queue, so a failed write waits and retries like every other local write. Nothing leaves the
// device. Toggles for the same problem on one page stay in step through a window event, and other tabs
// hear about it through the tab channel.
import { readAllRecords, readRecord } from './idb-read';
import { enqueue, resumeStashed } from './saver';
import { onTabMessage, tellTabs } from './tabsync';

export interface Bookmark {
  problem_id: string;
  created_at: number;
}

const EVT = 'trainer:bookmark';

export async function isSaved(id: string): Promise<boolean> {
  await resumeStashed();
  return (await readRecord<Bookmark>('bookmarks', id)) !== undefined;
}

/** Every saved problem, newest first. */
export async function readBookmarks(): Promise<Bookmark[]> {
  await resumeStashed();
  const all = await readAllRecords<Bookmark>('bookmarks');
  return all
    .filter((b) => b && typeof b.problem_id === 'string')
    .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0));
}

export function setSaved(id: string, on: boolean): Promise<void> {
  window.dispatchEvent(new CustomEvent(EVT, { detail: { id, on } }));
  return enqueue({ op: 'bookmark', id, on, at: Date.now() }).then(() =>
    tellTabs({ kind: 'bookmark', id }),
  );
}

/** Calls `fn` when a problem's saved state changes here (with the new state) or in another tab (null:
 *  read it again). */
export function onBookmark(fn: (id: string, on: boolean | null) => void): () => void {
  const h = (e: Event) => {
    const d = (e as CustomEvent<{ id: string; on: boolean }>).detail;
    if (d) fn(d.id, d.on);
  };
  window.addEventListener(EVT, h);
  const off = onTabMessage((m) => {
    if (m.kind === 'bookmark') fn(m.id, null);
  });
  return () => {
    window.removeEventListener(EVT, h);
    off();
  };
}
