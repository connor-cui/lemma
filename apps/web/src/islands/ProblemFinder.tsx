// Problem finder (browse redesign, after the problem lists of LeetCode, Codeforces and Project Euler): one
// search box, a row of contest chips, three small filters (difficulty, status, years) and a sort, over a
// list whose rows show your status, the source label, a one-line preview of the statement and the
// difficulty. "Random" opens a random problem from the current results. State lives in the URL; the
// per-contest indexes (/idx/<v>/find/<contest>.json) load only for the contests shown.
//
// Saved for later (UX round 2): the "Saved (n)" chip (and the page's "Saved for later" link, ?saved=1)
// lists only the problems saved on this device (the bookmarks store), from every contest, newest saved
// first; the other filters still apply. The indexes of the contests those problems come from load then.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import Glyph from '../components/Glyph';
import { onBookmark, readBookmarks } from '../lib/bookmarks';
import { readSettingsByPrefix } from '../lib/idb-read';
import { type PreviewPart, previewParts, previewPlain } from '../lib/preview';

type Row = [string, string, string, string, number | null, number, number, number];
type Status = 'solved' | 'missed' | 'tried';

interface Contest {
  id: string;
  label: string;
  n: number;
  group: string;
}

interface Props {
  base: string;
  contests: Contest[];
}

const DEFAULT = ['amc8', 'amc10', 'amc12', 'aime'];
const PAGE = 40;
const BANDS: { id: string; label: string; d: [number, number] | null }[] = [
  { id: '', label: 'Any difficulty', d: null },
  { id: '0-3', label: 'Easy (D under 3)', d: [0, 3] },
  { id: '3-6', label: 'Medium (D 3–6)', d: [3, 6] },
  { id: '6-10', label: 'Hard (D 6 and up)', d: [6, 10] },
];
const YEARS: { id: string; label: string }[] = [
  { id: '', label: 'Any year' },
  { id: '2020-', label: '2020 and later' },
  { id: '2010-2019', label: '2010–2019' },
  { id: '2000-2009', label: '2000–2009' },
  { id: '1990-1999', label: '1990s' },
  { id: '-1989', label: 'Before 1990' },
];

function range(s: string | null): [number, number] | null {
  if (!s) return null;
  const i = s.indexOf('-');
  const a = i < 0 ? Number(s) : s.slice(0, i) === '' ? -Infinity : Number(s.slice(0, i));
  const b = i < 0 ? Number(s) : s.slice(i + 1) === '' ? Infinity : Number(s.slice(i + 1));
  return Number.isNaN(a) || Number.isNaN(b) ? null : [a, b];
}

/** The row's exam name ("2026 AIME I"), so rows sort by exam, then by problem number. */
function exam(r: Row): string {
  const i = r[2].lastIndexOf(' #');
  return i < 0 ? r[2] : r[2].slice(0, i);
}

/** The id this device saves the problem's attempt under. */
function sid(r: Row): string {
  if (r[1].startsWith('@')) return r[1].slice(1);
  const i = r[0].lastIndexOf('/');
  return r[0].slice(i + 1).split('#')[0] ?? '';
}

/** The contest index a saved problem id lives in: its prefix ("amc10-..."), "orig" for "o-0001". */
function contestOf(id: string): string {
  const c = id.slice(0, id.indexOf('-'));
  return c === 'o' ? 'orig' : c;
}

function BookmarkIcon() {
  return (
    <svg class="save-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M4 1.75h8a.75.75 0 0 1 .75.75v11.6L8 11.1l-4.75 3V2.5A.75.75 0 0 1 4 1.75Z" />
    </svg>
  );
}

function step(d: number): number {
  return Math.max(0, Math.min(7, Math.floor(d / 1.25)));
}

export default function ProblemFinder({ base, contests }: Props) {
  const known = new Set(contests.map((c) => c.id));
  const init = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const requested = (init.get('c') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => known.has(s));
  const c0 = [...new Set(requested)];
  const [sel, setSel] = useState<string[]>(
    init.get('c') === 'all'
      ? contests.map((c) => c.id)
      : c0.length
        ? c0
        : DEFAULT.filter((c) => known.has(c)),
  );
  const [k, setK] = useState(init.get('k') ?? '');
  const [d, setD] = useState(init.get('d') ?? '');
  const [y, setY] = useState(init.get('y') ?? '');
  const [n, setN] = useState(init.get('n') ?? '');
  const [st, setSt] = useState(init.get('st') ?? '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersToggle = useRef<HTMLButtonElement>(null);
  const [saved, setSavedView] = useState(init.get('saved') === '1');
  const [sort, setSort] = useState(init.get('sort') ?? (init.get('saved') === '1' ? 'saved' : 'new'));
  /** Saved problem id -> when it was saved (null until read). */
  const [marks, setMarks] = useState<Map<string, number> | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [data, setData] = useState<Record<string, Row[]>>({});
  const [status, setStatus] = useState<Map<string, Status> | null>(null);
  const [err, setErr] = useState('');
  const cache = useRef<Record<string, Row[]>>({});

  // This device's saved problems; read again when one is saved or removed here or in another tab.
  useEffect(() => {
    let alive = true;
    const read = () =>
      void readBookmarks().then((bs) => {
        if (alive) setMarks(new Map(bs.map((b) => [b.problem_id, b.created_at])));
      });
    read();
    const off = onBookmark(read);
    return () => {
      alive = false;
      off();
    };
  }, []);

  const savedContests = useMemo(
    () => [...new Set([...(marks?.keys() ?? [])].map(contestOf))].filter((c) => known.has(c)),
    [marks],
  );
  const allSelected = sel.length === contests.length;
  const reviewAll = !saved && st === 'missed' && allSelected;
  // With all contests selected, the review only needs indexes containing recorded misses.
  const missedContests = useMemo(
    () => [
      ...new Set([...(status ?? [])].filter(([, value]) => value === 'missed').map(([id]) => contestOf(id))),
    ],
    [status],
  );
  const shownContests = saved ? savedContests : reviewAll ? missedContests.filter((c) => known.has(c)) : sel;

  // The page's "Saved for later" link: its count, and a click switches the view without a reload.
  useEffect(() => {
    const n = marks?.size ?? null;
    for (const el of document.querySelectorAll<HTMLElement>('[data-saved-count]')) {
      el.textContent = n === null ? '' : `(${n.toLocaleString('en-US')})`;
    }
  }, [marks]);
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-saved-entry]')];
    const go = (e: MouseEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      showSaved(true);
      document.getElementById('finder-saved')?.focus();
    };
    for (const a of links) a.addEventListener('click', go);
    return () => {
      for (const a of links) a.removeEventListener('click', go);
    };
  }, []);

  function showSaved(on: boolean) {
    setSavedView(on);
    setSort((s) => (on ? 'saved' : s === 'saved' ? 'new' : s));
  }

  // Load the indexes of the contests shown.
  useEffect(() => {
    const need = shownContests.filter((c) => !cache.current[c]);
    if (need.length === 0) {
      setData({ ...cache.current });
      return;
    }
    let live = true;
    Promise.all(
      need.map((c) =>
        fetch(`${base}find/${c}.json`)
          .then((r) => (r.ok ? (r.json() as Promise<Row[]>) : Promise.reject(new Error(String(r.status)))))
          .then((rows) => {
            cache.current[c] = rows;
          }),
      ),
    )
      .then(() => {
        if (!live) return;
        setErr('');
        setData({ ...cache.current });
      })
      .catch(() => live && setErr('Couldn’t load the problem list. Check your connection and reload.'));
    return () => {
      live = false;
    };
  }, [shownContests.join(',')]);

  // This device's attempts, once.
  useEffect(() => {
    void readSettingsByPrefix<{ card?: { phase?: string; resolvedBy?: string | null } } | null>('card:').then(
      (rows) => {
        const m = new Map<string, Status>();
        for (const r of rows) {
          const c = r.value?.card;
          if (!c) continue;
          const s: Status | null =
            c.phase === 'resolved'
              ? c.resolvedBy === 'correct'
                ? 'solved'
                : 'missed'
              : c.phase === 'retry_offered'
                ? 'tried'
                : null;
          if (s) m.set(r.key.slice(5), s);
        }
        setStatus(m);
      },
    );
  }, []);

  // Keep the URL in step (replaceState: filtering isn't navigation).
  useEffect(() => {
    const p = new URLSearchParams();
    const isDefault = sel.length === DEFAULT.length && DEFAULT.every((c) => sel.includes(c));
    if (!isDefault) p.set('c', allSelected ? 'all' : sel.join(','));
    if (k.trim()) p.set('k', k.trim());
    if (d) p.set('d', d);
    if (y) p.set('y', y);
    if (n) p.set('n', n);
    if (st) p.set('st', st);
    if (saved) p.set('saved', '1');
    if (sort !== (saved ? 'saved' : 'new')) p.set('sort', sort);
    const qs = p.toString().replace(/%2C/g, ',');
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    setLimit(PAGE);
  }, [sel.join(','), k, d, y, n, st, sort, saved]);

  const results = useMemo(() => {
    const words = k
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.replace(/^#/, ''));
    const dr = range(d);
    const yr = range(y);
    const nr = range(n);
    const out: Row[] = [];
    // A problem shared by two contests (AMC 10/12, USAJMO/USAMO) is listed once.
    const seen = new Set<string>();
    for (const c of shownContests) {
      for (const r of data[c] ?? []) {
        const id = sid(r);
        if (seen.has(id)) continue;
        if (saved && !marks?.has(id)) continue;
        seen.add(id);
        if (dr && (r[4] === null || r[4] < dr[0] || r[4] > dr[1])) continue;
        if (yr && (r[5] < yr[0] || r[5] > yr[1])) continue;
        if (nr && (r[6] < nr[0] || r[6] > nr[1])) continue;
        if (st) {
          const s = status?.get(sid(r));
          if (st === 'untried' ? s !== undefined : s !== st) continue;
        }
        if (words.length) {
          const hay = `${r[2]} ${previewPlain(r[3] ?? '')}`.toLowerCase();
          if (!words.every((w) => hay.includes(w))) continue;
        }
        out.push(r);
      }
    }
    const by: Record<string, (a: Row, b: Row) => number> = {
      new: (a, b) => b[5] - a[5] || exam(a).localeCompare(exam(b)) || a[6] - b[6],
      old: (a, b) => a[5] - b[5] || exam(a).localeCompare(exam(b)) || a[6] - b[6],
      d_asc: (a, b) => (a[4] ?? 99) - (b[4] ?? 99),
      d_desc: (a, b) => (b[4] ?? -1) - (a[4] ?? -1),
      saved: (a, b) => (marks?.get(sid(b)) ?? 0) - (marks?.get(sid(a)) ?? 0),
    };
    return out.sort(by[sort] ?? by.new);
  }, [data, shownContests.join(','), k, d, y, n, st, sort, status, saved, marks]);

  const loading =
    (shownContests.some((c) => !data[c]) || (saved && marks === null) || (Boolean(st) && status === null)) &&
    !err;

  function toggle(id: string) {
    setSel((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : [...s, id]));
  }
  function only(id: string) {
    setSel([id]);
  }
  function random() {
    if (results.length === 0) return;
    const r = results[Math.floor(Math.random() * results.length)];
    if (r) location.href = r[0];
  }
  function reset() {
    setSel(DEFAULT.filter((c) => known.has(c)));
    setK('');
    setD('');
    setY('');
    setN('');
    setSt('');
    setSavedView(false);
    setSort('new');
  }

  const groups = [...new Set(contests.map((c) => c.group))];
  const contestLabels = contests.filter((c) => sel.includes(c.id)).map((c) => c.label);
  const contestScope = allSelected
    ? 'All problems'
    : contestLabels.length > 4
      ? `${contestLabels.length} contests selected`
      : contestLabels.join(' · ');
  const noMisses = reviewAll && status !== null && missedContests.length === 0;
  const changed = Boolean(k || d || y || n || st || saved || sort !== 'new' || sel.join() !== DEFAULT.join());
  const chip = (c: Contest) => (
    <li key={c.id}>
      <button
        type="button"
        class="fchip"
        aria-pressed={sel.includes(c.id)}
        onClick={() => toggle(c.id)}
        onDblClick={() => only(c.id)}
      >
        {c.label}
      </button>
    </li>
  );

  return (
    <div class={reviewAll ? 'finder is-review' : 'finder'}>
      <div class="finder-inputs">
        <div class="finder-search">
          <label for="finder-k" class="visually-hidden">
            Search problems
          </label>
          <input
            id="finder-k"
            type="search"
            class="input"
            placeholder="Try “triangle” or “2019 AMC 10B #17”"
            value={k}
            autocomplete="off"
            onInput={(e) => setK((e.target as HTMLInputElement).value)}
          />
        </div>

        <div class="finder-quick">
          <button
            type="button"
            id="finder-saved"
            class="btn"
            aria-pressed={saved}
            onClick={() => showSaved(!saved)}
            data-testid="finder-saved"
          >
            <BookmarkIcon />
            Saved{marks ? ` (${marks.size.toLocaleString('en-US')})` : ''}
          </button>
          <button
            type="button"
            class="btn finder-filter-toggle"
            ref={filtersToggle}
            aria-controls="finder-controls"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            Filters <span aria-hidden="true">{filtersOpen ? '−' : '+'}</span>
          </button>
        </div>
      </div>
      {saved && (
        <p class="finder-saved-note t-small">
          Only problems you saved on this device, from every contest.{' '}
          <button type="button" class="link-button" onClick={() => showSaved(false)}>
            Show all problems
          </button>
        </p>
      )}

      <section
        class={filtersOpen ? 'finder-controls is-open' : 'finder-controls'}
        aria-label="Filters"
        id="finder-controls"
      >
        <h2 class="finder-controls-title t-h3">Filters</h2>
        <fieldset class="finder-contests" hidden={saved}>
          <legend class="visually-hidden">Contests</legend>
          {groups.map((g) => {
            const items = contests.filter((c) => c.group === g);
            const on = items.filter((c) => sel.includes(c.id)).length;
            return g === 'Tournaments' ? (
              <details class="finder-more" key={g}>
                <summary class="fchip">Tournaments{on ? ` · ${on}` : ''}</summary>
                <ul class="fchips">{items.map(chip)}</ul>
              </details>
            ) : (
              <ul class="fchips" key={g}>
                {items.map(chip)}
              </ul>
            );
          })}
        </fieldset>

        <div class="finder-filters">
          <label>
            <span class="visually-hidden">Difficulty</span>
            <select class="select" value={d} onChange={(e) => setD((e.target as HTMLSelectElement).value)}>
              {BANDS.map((b) => (
                <option value={b.id}>{b.label}</option>
              ))}
              {d && !BANDS.some((b) => b.id === d) && <option value={d}>D {d}</option>}
            </select>
          </label>
          <label>
            <span class="visually-hidden">Status</span>
            <select class="select" value={st} onChange={(e) => setSt((e.target as HTMLSelectElement).value)}>
              <option value="">Any status</option>
              <option value="untried">Not tried yet</option>
              <option value="solved">Solved</option>
              <option value="missed">Missed</option>
              <option value="tried">Tried, not finished</option>
            </select>
          </label>
          <label>
            <span class="visually-hidden">Years</span>
            <select class="select" value={y} onChange={(e) => setY((e.target as HTMLSelectElement).value)}>
              {YEARS.map((o) => (
                <option value={o.id}>{o.label}</option>
              ))}
              {y && !YEARS.some((o) => o.id === y) && <option value={y}>Years {y}</option>}
            </select>
          </label>
          <label>
            <span class="visually-hidden">Sort</span>
            <select
              class="select"
              value={sort}
              onChange={(e) => setSort((e.target as HTMLSelectElement).value)}
            >
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="d_asc">Easiest first</option>
              <option value="d_desc">Hardest first</option>
              {saved && <option value="saved">Recently saved</option>}
            </select>
          </label>
        </div>
        <button
          type="button"
          class="btn btn-primary finder-filter-done"
          onClick={() => {
            setFiltersOpen(false);
            filtersToggle.current?.focus();
          }}
        >
          Done
        </button>
      </section>

      <div class="finder-results">
        <div class="finder-bar">
          <div class="finder-summary">
            <p class="finder-count" role="status" aria-live="polite">
              {loading
                ? 'Loading problems…'
                : err ||
                  `${results.length.toLocaleString('en-US')} ${results.length === 1 ? 'problem' : 'problems'}`}
            </p>
            <p class="finder-scope t-small">
              {saved ? 'Saved on this device' : st === 'missed' ? `Missed · ${contestScope}` : contestScope}
            </p>
          </div>
          <div class="btn-row">
            {changed && (
              <button type="button" class="btn" onClick={reset}>
                Reset
              </button>
            )}
            <button type="button" class="btn" disabled={results.length === 0} onClick={random}>
              Random problem
            </button>
          </div>
        </div>

        <ul class="finder-list" aria-label="Problems">
          {results.slice(0, limit).map((r) => {
            const s = status?.get(sid(r));
            return (
              <li key={r[0]}>
                <a class={`frow${s ? ` is-${s}` : ''}`} href={r[0]}>
                  <span class="frow-mark" aria-hidden="true">
                    {s === 'solved' ? (
                      <Glyph name="check" />
                    ) : s === 'missed' ? (
                      <Glyph name="cross" />
                    ) : s === 'tried' ? (
                      '•'
                    ) : (
                      ''
                    )}
                  </span>
                  <span class="frow-main">
                    <span class="frow-label">
                      {r[2]}
                      {s && <span class="visually-hidden">, {s}</span>}
                    </span>
                    <span class="frow-preview">
                      {r[3] ? renderPreview(previewParts(r[3])) : 'Open to read the problem.'}
                    </span>
                  </span>
                  <span class="frow-meta">
                    {r[7] & 1 ? (
                      <span class="frow-fig" title="Has a figure">
                        figure
                      </span>
                    ) : null}
                    {r[4] !== null && (
                      <span class="dchip" title="Difficulty, 0 (easiest) to 10">
                        <span class={`dchip-dot ramp-${step(r[4])}`} aria-hidden="true" />D {r[4].toFixed(1)}
                      </span>
                    )}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        {!loading && results.length === 0 && !err && saved && (marks?.size ?? 0) === 0 && (
          <p class="finder-empty" data-testid="saved-empty">
            Nothing saved yet. Press <strong>Save</strong> on any problem to keep it here, on this device.
          </p>
        )}
        {!loading && noMisses && !err && (
          <p class="finder-empty" data-testid="missed-empty">
            No missed problems yet. Misses from individual practice appear here after you finish an attempt.{' '}
            <a href="/shuffle">Start practicing</a>
          </p>
        )}
        {!loading && results.length === 0 && !err && !noMisses && !(saved && (marks?.size ?? 0) === 0) && (
          <p class="finder-empty">
            No problems match.{' '}
            <button type="button" class="link-button" onClick={reset}>
              Reset the filters
            </button>
          </p>
        )}
        {results.length > limit && (
          <p class="finder-more-row">
            <button type="button" class="btn" onClick={() => setLimit((l) => l + PAGE * 2)}>
              Show more ({(results.length - limit).toLocaleString('en-US')} left)
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/** A bank snippet with its exponents and subscripts set as <sup>/<sub> (TYPO-07). */
function renderPreview(parts: PreviewPart[]): ComponentChildren {
  return parts.map((p, i) =>
    typeof p === 'string' ? (
      p
    ) : p.tag === 'sup' ? (
      <sup key={i}>{renderPreview(p.parts)}</sup>
    ) : (
      <sub key={i}>{renderPreview(p.parts)}</sub>
    ),
  );
}
