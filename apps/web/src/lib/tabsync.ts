// Tells the other tabs of this site that a draft, a graded sheet or a card changed (TEC-03), so a tab
// showing the same exam can pick up the rows or say that it is out of date. Missing BroadcastChannel
// (old browsers) just means no message; the merged writes in lib/saver still keep every row.
export type TabMessage = { kind: 'draft' | 'sheet' | 'card' | 'bookmark'; id: string };

let ch: BroadcastChannel | null | undefined;
function channel(): BroadcastChannel | null {
  if (ch === undefined) {
    try {
      ch = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('trainer-tabs');
    } catch {
      ch = null;
    }
  }
  return ch;
}

export function tellTabs(msg: TabMessage): void {
  try {
    channel()?.postMessage(msg);
  } catch {
    // best effort
  }
}

export function onTabMessage(fn: (msg: TabMessage) => void): () => void {
  const c = channel();
  if (!c) return () => undefined;
  const h = (e: MessageEvent) => {
    const m = e.data as TabMessage;
    if (m && typeof m.id === 'string') fn(m);
  };
  c.addEventListener('message', h);
  return () => c.removeEventListener('message', h);
}
