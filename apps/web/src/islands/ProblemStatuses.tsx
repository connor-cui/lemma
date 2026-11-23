// Colours the browse pages by this device's attempts (browse redesign). One IndexedDB read of every saved
// problem card (`card:<problem_id>` in settings), then:
//   grid: each `a.cell[data-pid]` gets is-solved / is-missed / is-tried, plus a summary and a
//         "Hide solved" toggle;
//   hub:  each `[data-progress]` contest card gets "n solved" and its bar width.
import { useEffect, useState } from 'preact/hooks';
import { readSettingsByPrefix } from '../lib/idb-read';

interface Card {
  card?: { phase?: string; resolvedBy?: string | null };
}

type Status = 'solved' | 'missed' | 'tried';

function statusOf(v: Card | null | undefined): Status | null {
  const c = v?.card;
  if (!c) return null;
  if (c.phase === 'resolved') return c.resolvedBy === 'correct' ? 'solved' : 'missed';
  if (c.phase === 'retry_offered') return 'tried';
  return null;
}

async function readStatuses(): Promise<Map<string, Status>> {
  const rows = await readSettingsByPrefix<Card | null>('card:');
  const out = new Map<string, Status>();
  for (const r of rows) {
    const s = statusOf(r.value);
    if (s) out.set(r.key.slice('card:'.length), s);
  }
  return out;
}

export default function ProblemStatuses({ mode }: { mode: 'grid' | 'hub' }) {
  const [counts, setCounts] = useState<{ solved: number; missed: number; tried: number } | null>(null);
  const [hide, setHide] = useState(false);

  useEffect(() => {
    void (async () => {
      const st = await readStatuses();
      if (mode === 'hub') {
        const solvedBy = new Map<string, number>();
        for (const [pid, s] of st) {
          if (s !== 'solved') continue;
          const c = pid.slice(0, pid.indexOf('-'));
          solvedBy.set(c, (solvedBy.get(c) ?? 0) + 1);
        }
        for (const el of document.querySelectorAll<HTMLElement>('[data-progress]')) {
          const k = solvedBy.get(el.dataset.progress ?? '') ?? 0;
          const total = Number(el.dataset.total) || 0;
          if (k === 0 || total === 0) continue;
          const out = el.querySelector<HTMLElement>('.cc-solved');
          if (out) {
            out.textContent = `${k.toLocaleString('en-US')} solved`;
            out.hidden = false;
          }
          const bar = el.querySelector<HTMLElement>('.cc-bar > span');
          // A width class in 5% steps keeps the CSP free of inline styles.
          if (bar) bar.className = `w-${Math.max(1, Math.round((k / total) * 20)) * 5}`;
        }
        return;
      }
      let solved = 0;
      let missed = 0;
      let tried = 0;
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a.cell[data-pid]')) {
        const s = st.get(a.dataset.pid ?? '');
        if (!s) continue;
        a.classList.add(`is-${s}`);
        a.setAttribute('aria-label', `${a.getAttribute('aria-label') ?? ''}, ${s}`);
        if (s === 'solved') solved++;
        else if (s === 'missed') missed++;
        else tried++;
      }
      setCounts({ solved, missed, tried });
    })();
  }, [mode]);

  useEffect(() => {
    if (mode === 'grid') document.querySelector('.browse')?.classList.toggle('hide-solved', hide);
  }, [hide, mode]);

  if (mode === 'hub') return null;
  return (
    <div class="browse-status">
      <p class="t-small" role="status">
        {counts === null
          ? ' '
          : counts.solved + counts.missed + counts.tried === 0
            ? 'Nothing tried here yet on this device.'
            : `On this device: ${counts.solved} solved · ${counts.missed} missed · ${counts.tried} tried.`}
      </p>
      <label class="check">
        <input
          type="checkbox"
          checked={hide}
          onChange={(e) => setHide((e.target as HTMLInputElement).checked)}
        />{' '}
        Hide solved
      </label>
    </div>
  );
}
