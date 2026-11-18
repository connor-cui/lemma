// StorageStatus (§9.3, §10.7): plain text about where answers live and whether the browser will keep
// them. 'full' is Settings → Local data (shows the persist() result, AT-M1-19); 'compact' appears on the
// landing page only when there is saved data at risk.
import { useEffect, useState } from 'preact/hooks';

type Status = Awaited<ReturnType<typeof import('../lib/storage').status>>;

interface Props {
  variant: 'full' | 'compact';
}

function bytes(n: number | null): string {
  if (n === null) return 'unknown';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

const REASON: Record<string, string> = {
  first_attempt: 'after your first saved answer',
  standalone_launch: 'when the installed app first opened',
  manual: 'when you asked',
};

const RESULT: Record<string, string> = {
  granted: 'granted',
  denied: 'not granted',
  unsupported: 'not supported by this browser',
  error: 'failed',
};

export default function StorageStatus({ variant }: Props) {
  const [st, setSt] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState('');

  async function refresh() {
    try {
      const lib = await import('../lib/storage');
      setSt(await lib.status());
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  if (variant === 'compact') {
    if (!st || st.attempts === 0 || !st.at_risk) return null;
    return (
      <p class="storage-status" data-testid="storage-notice">
        {/* The Home Screen advice lives in the install card only, so iOS doesn't get it twice (UI-B-10). */}
        {st.ios_safari_tab
          ? 'Your answers are saved only in Safari on this device.'
          : 'Your answers are saved only in this browser.'}{' '}
        <a href="/settings">Back up or move your answers in Settings</a>
      </p>
    );
  }

  if (failed) {
    return (
      <p class="storage-status" data-testid="storage-status">
        This browser isn't letting the site store data (private browsing can do this). Answers are graded but
        not saved.
      </p>
    );
  }
  if (!st) {
    return (
      <p class="storage-status muted" data-testid="storage-status">
        Checking storage…
      </p>
    );
  }

  const headline = st.standalone
    ? 'Protected: installed app.'
    : st.ios_safari_tab
      ? 'At risk: Safari may erase it after 7 days of browsing without a visit.'
      : st.persisted
        ? 'Protected: this browser has agreed to keep this data.'
        : 'Not protected yet: the browser may clear this data if the device runs low on space.';

  return (
    <div class="storage-status" data-testid="storage-status">
      <p>
        <strong>{headline}</strong>
      </p>
      <p data-testid="persistence-result">
        {st.last
          ? `Persistent storage: ${RESULT[st.last.result] ?? st.last.result} (asked ${REASON[st.last.reason] ?? st.last.reason}, ${new Date(st.last.requested_at).toLocaleDateString()}).`
          : 'Persistent storage: not requested yet. We ask the browser after your first saved answer.'}
      </p>
      <p class="muted">
        {st.attempts} saved {st.attempts === 1 ? 'answer' : 'answers'} · using {bytes(st.usage)} of{' '}
        {bytes(st.quota)}
      </p>
      <div class="btn-row">
        <button
          type="button"
          class="btn"
          onClick={async () => {
            const lib = await import('../lib/storage');
            const r = await lib.askPersistence();
            setMsg(`The browser answered: ${RESULT[r.result] ?? r.result}.`);
            await refresh();
          }}
        >
          Ask the browser to keep my data
        </button>
        <button
          type="button"
          class="btn"
          onClick={async () => {
            const lib = await import('../lib/storage');
            const name = await lib.downloadBackup();
            setMsg(`Saved ${name}.`);
          }}
        >
          Download a backup
        </button>
      </div>
      <p role="status" aria-live="polite">
        {msg}
      </p>
    </div>
  );
}
