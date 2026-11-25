// "Every problem, by year" on /progress (competitor study 2026-11-25, after LIVE's progress grid): one
// row per exam, one cell per problem, coloured by this device's mark, so the library reads as a map to
// fill in. Contest tabs; the newest exams first, the rest behind "Show all". Each cell opens the problem.
// The data (/idx/<v>/map.json) is ids and labels only; the marks are read from this device.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { readMarks } from '../lib/marks';
import type { MapContest, Mark } from '../lib/practice-map';

interface Props {
  /** The bank index directory (/idx/v<hash>/), where map.json lives. */
  idxBase: string;
}

/** Exams shown before "Show all". */
const FIRST = 12;

const MARK_WORD: Record<Mark, string> = { solved: 'Solved', missed: 'Missed', tried: 'Tried' };

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

export default function ProblemMap({ idxBase }: Props) {
  const [data, setData] = useState<MapContest[] | null>(null);
  const [marks, setMarks] = useState<Map<string, Mark> | null>(null);
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`${idxBase}map.json`)
      .then((r) => (r.ok ? (r.json() as Promise<MapContest[]>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => live && setData(d))
      .catch(() => live && setErr(true));
    void readMarks()
      .then((m) => live && setMarks(m))
      .catch(() => live && setMarks(new Map()));
    return () => {
      live = false;
    };
  }, [idxBase]);

  /** The mark of exam cell n: its own id first, then the page it shares (AMC 10/12). */
  const markOf = (examId: string, n: number, cell: string): Mark | undefined => {
    if (!marks) return undefined;
    const own = marks.get(`${examId}-${n}`);
    if (own) return own;
    return cell && cell !== '=' ? marks.get(cell) : undefined;
  };

  const stats = useMemo(() => {
    const s = new Map<string, { total: number; tried: number; solved: number }>();
    if (!data) return s;
    for (const c of data) {
      const t = { total: 0, tried: 0, solved: 0 };
      for (const [id, , cells] of c.exams) {
        cells.forEach((cell, i) => {
          t.total++;
          const m = markOf(id, i + 1, cell);
          if (m) t.tried++;
          if (m === 'solved') t.solved++;
        });
      }
      s.set(c.id, t);
    }
    return s;
  }, [data, marks]);

  // Open on the contest with the most work in it; AMC 10 for a first visit.
  const current = useMemo(() => {
    if (!data || data.length === 0) return null;
    if (tab) return data.find((c) => c.id === tab) ?? data[0];
    let best = data.find((c) => c.id === 'amc10') ?? data[0];
    for (const c of data)
      if ((stats.get(c.id)?.tried ?? 0) > (stats.get(best?.id ?? '')?.tried ?? 0)) best = c;
    return best;
  }, [data, stats, tab]);

  if (err) {
    return (
      <p class="t-small muted" role="status">
        The problem map couldn't load. Check your connection and reload.
      </p>
    );
  }
  if (!data || !marks || !current) {
    return (
      <p class="t-small muted" role="status">
        Loading your problem map…
      </p>
    );
  }

  const st = stats.get(current.id) ?? { total: 0, tried: 0, solved: 0 };
  const rows = all ? current.exams : current.exams.slice(0, FIRST);
  const width = Math.max(...current.exams.map((e) => e[2].length));

  return (
    <div class="pmap" data-testid="problem-map">
      <div class="pmap-tabs" role="tablist" aria-label="Contest">
        {data.map((c) => (
          <button
            type="button"
            role="tab"
            key={c.id}
            class="fchip pmap-tab"
            aria-selected={c.id === current.id ? 'true' : 'false'}
            onClick={() => {
              setTab(c.id);
              setAll(false);
            }}
          >
            {c.label}
            {(stats.get(c.id)?.tried ?? 0) > 0 && (
              <span class="pmap-tab-n">
                {'· '}
                {fmt(stats.get(c.id)?.tried ?? 0)}
              </span>
            )}
          </button>
        ))}
      </div>

      <p class="pmap-summary" data-testid="problem-map-summary">
        {st.tried === 0 ? (
          <>
            You haven't tried any of the {fmt(st.total)} {current.label} problems yet. Every one you answer,
            here or in an exam, fills in a square.
          </>
        ) : (
          <>
            You've tried <strong>{fmt(st.tried)}</strong> of {fmt(st.total)} {current.label} problems and
            solved <strong>{fmt(st.solved)}</strong>.
          </>
        )}
      </p>

      <ul class="pmap-legend t-small" aria-label="Key">
        <li>
          <span class="pmap-swatch is-solved" aria-hidden="true" /> Solved
        </li>
        <li>
          <span class="pmap-swatch is-missed" aria-hidden="true" /> Missed
        </li>
        <li>
          <span class="pmap-swatch is-tried" aria-hidden="true" /> Tried
        </li>
        <li>
          <span class="pmap-swatch" aria-hidden="true" /> Not yet
        </li>
        <li>
          <span class="pmap-swatch is-none" aria-hidden="true" /> Not on the site
        </li>
      </ul>

      <div class="pmap-scroll">
        <table class="pmap-grid" data-cols={width}>
          <caption class="visually-hidden">{current.label} problems by exam</caption>
          <tbody>
            {rows.map(([id, label, cells]) => {
              const [contest, exam] = [id.slice(0, id.indexOf('-')), id.slice(id.indexOf('-') + 1)];
              return (
                <tr key={id}>
                  <th scope="row" class="pmap-exam">
                    <a href={`/exams/${contest}/${exam}`}>{label}</a>
                  </th>
                  {cells.map((cell, i) => {
                    const n = i + 1;
                    if (cell === '') {
                      return (
                        <td key={n}>
                          <span class="pmap-cell is-none" title={`${label} #${n}: not on the site`}>
                            {n}
                          </span>
                        </td>
                      );
                    }
                    const m = markOf(id, n, cell);
                    const href = `/p/${cell === '=' ? `${id}-${n}` : cell}`;
                    const what = `${current.label} ${label} #${n}${m ? `: ${MARK_WORD[m].toLowerCase()}` : ''}`;
                    return (
                      <td key={n}>
                        <a
                          class={`pmap-cell${m ? ` is-${m}` : ''}`}
                          href={href}
                          title={what}
                          aria-label={what}
                        >
                          {n}
                        </a>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {current.exams.length > FIRST && (
        <p class="pmap-more">
          <button
            type="button"
            class="btn-tertiary"
            onClick={() => setAll(!all)}
            aria-expanded={all ? 'true' : 'false'}
          >
            {all ? 'Show the newest only' : `Show all ${fmt(current.exams.length)} ${current.label} exams`}
          </button>
        </p>
      )}
    </div>
  );
}
