// Shuffler (M2 CONTRACTS "Shuffler at /shuffle"): one contest problem at a time from a filtered pool, in
// a seeded random order with no repeats until the pool is exhausted (lib/shuffle.ts). Each problem shows
// its source line ("2019 AMC 10B #17") and the same answer panel as /p (AnswerBox: A–E or 0–999,
// retry before reveal, the card kept on this device), with "Solution on AoPS ↗" once resolved. Proof
// problems get self-assessment. Skip, Next and a streak counter; "more of what I missed" optionally
// brings misses and skips back.
//
// Text comes from the problem's own page (/p/<id>), fetched as HTML and read with DOMParser, so the
// shuffler shows exactly the build's statement, plates and choices; the service worker keeps every page
// fetched, so problems already seen (and the one queued next, fetched ahead) work offline. Filters live
// in the URL; the queue, streak and misses live on the device (settings `shuffle:state`, through the
// saver).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import ExternalLink from '../components/ExternalLink';
import { decodeFamily, type Family, loadRounds, type Tuple } from '../lib/bank';
import {
  AIME_NOTE,
  type AnswerKind,
  answerKind,
  NO_TEXT_LEAD,
  noTextLink,
  solutionLinkText,
} from '../lib/formats';
import { readRecord } from '../lib/idb-read';
import { examPath, isInline, textProblemPath } from '../lib/routes';
import { enqueue, resumeStashed } from '../lib/saver';
import {
  applyShuffle,
  DEFAULT_SHUFFLE,
  dedupe,
  draw,
  type Entry,
  entriesFrom,
  forPool,
  freshState,
  isShuffleState,
  type Outcome,
  type PoolMeta,
  parseShuffle,
  peek,
  poolKey,
  record,
  type ShuffleFilters,
  type ShuffleState,
  serializeShuffle,
} from '../lib/shuffle';
import { isTextField } from '../lib/textfield';
import AnswerBox from './AnswerBox';
import {
  LazyFreeAnswer as FreeAnswer,
  LazySelfAssess as SelfAssess,
  LazySolutionToggle as SolutionToggle,
} from './LazyAnswer';
import SaveToggle from './SaveToggle';

interface Props {
  /** The bank index directory (/idx/v<hash>/): the pool is its per-family files (M2 scale). */
  idxBase: string;
  /** PoolMeta as a JSON string (one string prop, so Astro doesn't type-tag every value). */
  meta: string;
  dField: string;
  decode: { textFlag?: number; variants?: string[] };
  contests: { id: string; label: string }[];
  topics: { id: string; name: string; bit: number }[];
  /** Subject groups of the topic list ([prefix, name]): `t=geo` is every geometry topic. */
  groups: readonly (readonly [string, string])[];
  years: [number, number];
  releaseId: string;
}

const STATE_KEY = 'shuffle:state';
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface Loaded {
  id: string;
  statement: string | null;
  inputs: string | null;
  attribution: string | null;
  /** The page couldn't be fetched (offline and never cached). */
  missing: boolean;
  /** The source page's problem section, from the attribution link (Tier C `source_url`). */
  source?: string | null;
  /** The answer input the problem's own page uses (its record's format wins over the exam's). */
  kind?: AnswerKind;
  /** The page marks a written solution behind /api/solution (data-solution). */
  hasSolution?: boolean;
}

/** Reads the statement, the answer controls and the attribution out of a /p page. */
function lift(html: string, id: string): Loaded {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const st = doc.querySelector('.problem-main .statement');
  const inputs = doc.querySelector('fieldset.answer-inputs');
  const attr = doc.querySelector('.problem-after .attribution');
  const source = attr?.querySelector<HTMLAnchorElement>('a[href^="http"]')?.getAttribute('href') ?? null;
  const kind: AnswerKind | undefined = doc.querySelector('[data-testid="proof-panel"]')
    ? 'proof'
    : doc.querySelector('[data-testid="free-answer"]')
      ? 'free'
      : inputs?.querySelector('input[type="radio"]')
        ? 'mc5'
        : inputs
          ? 'int'
          : undefined;
  return {
    source,
    kind,
    hasSolution: doc.querySelector('.problem-layout[data-solution]') !== null,
    id,
    statement: st?.outerHTML ?? null,
    inputs: inputs?.outerHTML ?? null,
    attribution: attr?.outerHTML ?? null,
    missing: st === null,
  };
}

/** A tournament problem out of its round's page: its panel's statement and attribution; a free answer. */
function liftInline(html: string, id: string, n: number): Loaded {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const panel = doc.getElementById(`question-${n}`);
  const st = panel?.querySelector('.statement') ?? null;
  const attr = panel?.querySelector('.attribution') ?? null;
  return {
    id,
    statement: st?.outerHTML ?? null,
    inputs: null,
    attribution: attr?.outerHTML ?? null,
    missing: panel === null,
    source: attr?.querySelector<HTMLAnchorElement>('a[href^="http"]')?.getAttribute('href') ?? null,
    kind: 'free',
    hasSolution: panel?.closest('[data-solution]') != null,
  };
}

/** The problem's own page (a duplicate follows its redirect), or its round's page for a tournament. */
async function fetchPage(e: Pick<Entry, 'id' | 'examId' | 'n' | 'contest'>): Promise<Loaded> {
  const inline = isInline(e.contest);
  try {
    const url = inline ? examPath(e.examId) : `/p/${encodeURIComponent(e.id)}`;
    const res = await fetch(url, { headers: { accept: 'text/html' } });
    if (!res.ok) throw new Error(String(res.status));
    const html = await res.text();
    return inline ? liftInline(html, e.id, e.n) : lift(html, e.id);
  } catch {
    return { id: e.id, statement: null, inputs: null, attribution: null, missing: true };
  }
}

/** Answer controls for a problem without text on this site: letters only, or the 0–999 field. */
function bareInputs(e: Entry): string | null {
  const kind = answerKind(e.format);
  if (kind !== 'mc5' && kind !== 'int') return null;
  if (kind === 'mc5') {
    const items = LETTERS.map(
      (l) =>
        `<li data-choice="${l}"><label class="choice"><input type="radio" name="answer" value="${l}" aria-label="(${l})"><span class="choice-letter" aria-hidden="true">${l}</span><span class="choice-body"></span><span class="choice-mark" data-choice-mark="${l}"></span></label></li>`,
    ).join('');
    return `<fieldset class="answer-inputs"><legend>Your answer</legend><ul class="choices choices-bare choices-row">${items}</ul></fieldset>`;
  }
  const fid = `answer-${e.id}`;
  return `<fieldset class="answer-inputs int-answer"><legend>Your answer</legend><input id="${fid}" name="answer" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="go" aria-describedby="${fid}-hint"><label for="${fid}">A whole number from 0 to 999</label><p class="field-error" id="${fid}-err" role="alert" hidden data-field-error></p><span id="${fid}-hint" class="field-hint">${AIME_NOTE}</span></fieldset>`;
}

function randomSeed(): number {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] ?? 1;
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
}

/** CP-04: contests graded on the spot. A visit with no contest in the URL starts with these. */
const GRADED = ['amc8', 'amc10', 'amc12', 'aime', 'ahsme', 'ajhsme'];

/** The URL's filters; with no `c`, the graded contests (when the library has any). */
function urlFilters(ids: string[]): ShuffleFilters {
  const f = parseShuffle(location.search, ids);
  if (new URLSearchParams(location.search).has('c')) return f;
  const c = ids.filter((id) => GRADED.includes(id));
  return c.length > 0 ? { ...f, c } : f;
}

export default function Shuffler({
  idxBase,
  meta,
  dField,
  decode,
  contests,
  topics,
  groups,
  years,
  releaseId,
}: Props) {
  const pm = useMemo(() => JSON.parse(meta) as PoolMeta, [meta]);
  const [all, setAll] = useState<Entry[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  // The pool: every family's bank index file, fetched once (cached by the service worker).
  useEffect(() => {
    let alive = true;
    loadRounds(idxBase)
      .then((examOf) =>
        Promise.all(
          pm.families.map(async (fam) => {
            const res = await fetch(`${idxBase}${fam}.json`);
            if (!res.ok) throw new Error(String(res.status));
            return decodeFamily(fam as Family, (await res.json()) as Tuple[], dField, { ...decode, examOf });
          }),
        ),
      )
      .then((parts) => {
        if (alive) setAll(dedupe(entriesFrom(parts.flat(), pm)));
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, [pm]);
  const pool = all ?? [];
  const byId = useMemo(() => new Map(pool.map((e) => [e.id, e])), [pool]);
  const topicBits = useMemo(() => new Map(topics.map((t) => [t.id, t.bit])), [topics]);
  const [f, setF] = useState<ShuffleFilters>(DEFAULT_SHUFFLE);
  const [st, setSt] = useState<ShuffleState | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [resolved, setResolved] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const cache = useRef(new Map<string, Loaded>());
  const headRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The zoom handler loads right after mount rather than up front (keeps /shuffle under the 35 KB
  // initial-JS budget, AT-M1-15); statements arrive by fetch later, so it is ready before any diagram.
  const zoomRef = useRef<((e: Event) => void) | null>(null);
  useEffect(() => {
    void import('../lib/zoom').then((m) => {
      zoomRef.current = m.onZoomClick;
    });
  }, []);
  const focusHead = useRef(false);

  const filtered = useMemo(() => applyShuffle(pool, f, topicBits), [pool, f, topicBits]);
  const ids = useMemo(() => filtered.map((e) => e.id), [filtered]);
  const key = poolKey(f);
  const current = st?.current ? byId.get(st.current) : undefined;

  /** The state on screen isn't stored yet (the first draw, until the first action). */
  const unsaved = useRef(false);
  function commit(next: ShuffleState) {
    unsaved.current = false;
    setSt(next);
    void enqueue({ op: 'setting', key: STATE_KEY, value: next });
  }

  // Start (once the pool is in): filters from the URL, the queue from the device.
  useEffect(() => {
    if (all === null) return;
    const f0 = urlFilters(contests.map((c) => c.id));
    setF(f0);
    let alive = true;
    void resumeStashed()
      .then(() => readRecord<{ value: unknown }>('settings', STATE_KEY))
      .then((rec) => {
        if (!alive) return;
        const saved = isShuffleState(rec?.value) ? rec.value : freshState(randomSeed());
        const ids0 = applyShuffle(all, f0, topicBits).map((e) => e.id);
        const k0 = poolKey(f0);
        if (saved.key === k0 && saved.current && ids0.includes(saved.current)) setSt(saved);
        // Not written yet: the first draw is kept with the first action (an answer, Skip, a filter), so
        // opening the page loads no storage code up front (35 KB budget).
        else {
          unsaved.current = true;
          setSt(draw(forPool(saved, k0), ids0, f0.miss).state);
        }
      });
    const onPop = () => setF(urlFilters(contests.map((c) => c.id)));
    window.addEventListener('popstate', onPop);
    return () => {
      alive = false;
      window.removeEventListener('popstate', onPop);
    };
  }, [all]);

  // The current problem's text, then the next one's, fetched ahead so it is there offline.
  useEffect(() => {
    const e = current;
    setResolved(null);
    if (!e) {
      setLoaded(null);
      return;
    }
    if (!e.hasText) {
      setLoaded({ id: e.id, statement: null, inputs: bareInputs(e), attribution: null, missing: false });
      return;
    }
    const hit = cache.current.get(e.id);
    if (hit && !hit.missing) {
      setLoaded(hit);
    } else {
      setLoaded(null);
      let alive = true;
      void fetchPage(e).then((l) => {
        cache.current.set(e.id, l);
        if (alive) setLoaded(l);
      });
      return () => {
        alive = false;
      };
    }
  }, [current?.id]);

  useEffect(() => {
    if (!st || !loaded || loaded.id !== st.current) return;
    const nextId = peek(st, ids);
    const ne = nextId ? byId.get(nextId) : undefined;
    if (ne?.hasText && !cache.current.has(ne.id)) {
      void fetchPage(ne).then((l) => {
        if (!l.missing) cache.current.set(ne.id, l);
      });
    }
    if (focusHead.current) {
      focusHead.current = false;
      requestAnimationFrame(() => {
        headRef.current?.focus({ preventScroll: true });
        const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
        const r = headRef.current?.getBoundingClientRect();
        if (r && (r.top < top || r.top > window.innerHeight)) window.scrollBy(0, r.top - top - 16);
      });
    }
  }, [loaded, st?.current]);

  function setFilters(next: ShuffleFilters) {
    setF(next);
    const qs = serializeShuffle(next);
    if (qs !== location.search) history.replaceState(null, '', `${location.pathname}${qs}`);
    if (!st) return;
    const nk = poolKey(next);
    const nids = applyShuffle(pool, next, topicBits).map((e) => e.id);
    const moved = forPool(st, nk);
    // The problem on screen stays while it still matches; otherwise the new pool's first one.
    if (st.current && nids.includes(st.current)) commit(moved);
    else commit(draw(moved, nids, next.miss).state);
  }

  function onResolved(r: { correct: boolean; revealed: boolean }) {
    if (!st?.current) return;
    const o: Outcome = r.correct ? 'correct' : 'wrong';
    const next = record(st, st.current, o);
    setResolved(st.current);
    setAnnounce(r.correct ? `Streak ${next.streak}.` : 'Streak reset.');
    commit({ ...next, done: st.current });
  }

  function advance(o: Outcome | null) {
    if (!st) return;
    const s1 = o && st.current ? record(st, st.current, o) : st;
    const { state } = draw(forPool(s1, key), ids, f.miss);
    focusHead.current = true;
    if (o === 'skip') setAnnounce('Skipped.');
    commit(state);
  }

  /** The first action on the page stores the first draw, so a reload comes back to the same problem. */
  function keepFirst() {
    if (unsaved.current && st) commit(st);
  }

  const isDone =
    current !== undefined &&
    (resolved === current.id || st?.done === current.id || current.format === 'proof');

  // Page keys: N next (once resolved), S skip, Enter submits or moves on. Never in a text field.
  const liveKeys = useRef({ advance, isDone, keepFirst });
  liveKeys.current = { advance, isDone, keepFirst };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      const t = e.target as HTMLElement | null;
      if (isTextField(t)) return;
      const k = e.key.toUpperCase();
      const L = liveKeys.current;
      if (/^[A-E]$|^ENTER$/.test(k)) L.keepFirst();
      if (k === 'N' && L.isDone) {
        e.preventDefault();
        L.advance(null);
      } else if (k === 'S' && !L.isDone) {
        e.preventDefault();
        L.advance('skip');
      } else if (e.key === 'Enter') {
        // Buttons and links act on Enter themselves; radios submit their own form.
        if (t && t !== document.body && t.id !== 'main' && !t.matches('[tabindex="-1"]')) return;
        e.preventDefault();
        if (L.isDone) L.advance(null);
        else rootRef.current?.querySelector<HTMLButtonElement>('.bar-actions .btn-primary')?.click();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const idSet = useMemo(() => new Set(ids), [ids]);
  const seenCount = st ? new Set(st.seen.filter((s) => idSet.has(s))).size : 0;
  const contestOn = (id: string) => f.c.includes(id);
  const presentTopics = useMemo(
    () => topics.filter((t) => pool.some((e) => (e.topicMask & (1 << t.bit)) !== 0)),
    [topics, pool],
  );
  const num = (v: string): number | null =>
    v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v);
  const activeCount =
    f.c.length +
    (f.y[0] !== null || f.y[1] !== null ? 1 : 0) +
    (f.t ? 1 : 0) +
    (f.d[0] !== null || f.d[1] !== null ? 1 : 0);

  const filters = (
    <details class="shuffle-filters card" data-testid="shuffle-filters">
      <summary>
        <span class="t-h3">Filters</span>
        <span class="shuffle-pool t-small" data-testid="pool-count">
          {filtered.length} {filtered.length === 1 ? 'problem' : 'problems'}
          {activeCount > 0 ? ` · ${activeCount} ${activeCount === 1 ? 'filter' : 'filters'}` : ''}
        </span>
      </summary>
      {/* Density review DENS-01: Topic, Year and Difficulty in one row, the contests under them as a
          compact grid, then the two toggles inline. (The problem-number filter is gone: numbers mean
          different things across contests. An old link’s n= is ignored.) */}
      <div class="shuffle-facets">
        <label class="shuffle-facet shuffle-topic">
          <span class="t-overline">Topic</span>
          <select
            value={f.t}
            onChange={(e) => setFilters({ ...f, t: (e.currentTarget as HTMLSelectElement).value })}
            data-testid="topic"
          >
            <option value="">All topics</option>
            {groups.map((g) => (
              // Whole subjects (t=geo), then their topics: the diagnostic links to both.
              <optgroup key={g[0]} label={g[1]}>
                <option value={g[0]}>All of {g[1]}</option>
                {presentTopics
                  .filter((t) => t.id.startsWith(`${g[0]}.`))
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <fieldset class="shuffle-facet">
          <legend class="t-overline">Year</legend>
          <span class="range-pair">
            <label>
              <span class="visually-hidden">Year from</span>
              <input
                type="number"
                inputMode="numeric"
                min={years[0]}
                max={years[1]}
                placeholder={String(years[0])}
                value={f.y[0] ?? ''}
                onChange={(e) =>
                  setFilters({ ...f, y: [num((e.currentTarget as HTMLInputElement).value), f.y[1]] })
                }
                data-testid="year-from"
              />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span class="visually-hidden">Year to</span>
              <input
                type="number"
                inputMode="numeric"
                min={years[0]}
                max={years[1]}
                placeholder={String(years[1])}
                value={f.y[1] ?? ''}
                onChange={(e) =>
                  setFilters({ ...f, y: [f.y[0], num((e.currentTarget as HTMLInputElement).value)] })
                }
                data-testid="year-to"
              />
            </label>
          </span>
        </fieldset>
        <fieldset class="shuffle-facet">
          <legend class="t-overline">Difficulty</legend>
          <span class="range-pair">
            <label>
              <span class="visually-hidden">Difficulty from</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={10}
                placeholder="0"
                value={f.d[0] ?? ''}
                onChange={(e) =>
                  setFilters({ ...f, d: [num((e.currentTarget as HTMLInputElement).value), f.d[1]] })
                }
              />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span class="visually-hidden">Difficulty to</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={10}
                placeholder="10"
                value={f.d[1] ?? ''}
                onChange={(e) =>
                  setFilters({ ...f, d: [f.d[0], num((e.currentTarget as HTMLInputElement).value)] })
                }
              />
            </label>
          </span>
        </fieldset>
        <fieldset class="shuffle-facet shuffle-contests">
          <legend class="t-overline">Contest</legend>
          {contests.map((c) => (
            <label class="check" key={c.id}>
              <input
                type="checkbox"
                checked={contestOn(c.id)}
                onChange={(e) =>
                  setFilters({
                    ...f,
                    c: (e.currentTarget as HTMLInputElement).checked
                      ? [...f.c, c.id]
                      : f.c.filter((x) => x !== c.id),
                  })
                }
              />
              <span>{c.label}</span>
            </label>
          ))}
        </fieldset>
        <div class="shuffle-facet shuffle-toggles">
          <label class="check">
            <input
              type="checkbox"
              checked={f.text}
              onChange={(e) => setFilters({ ...f, text: (e.currentTarget as HTMLInputElement).checked })}
              data-testid="only-text"
            />
            <span>Only problems with text</span>
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={f.miss}
              onChange={(e) => setFilters({ ...f, miss: (e.currentTarget as HTMLInputElement).checked })}
              data-testid="more-missed"
            />
            <span>More of what I missed</span>
          </label>
        </div>
      </div>
    </details>
  );

  const stats = st && (
    <p class="shuffle-stats t-small" data-testid="shuffle-stats">
      <span class="shuffle-streak" data-testid="streak">
        Streak <strong class="num">{st.streak}</strong>
      </span>
      <span> · Best {st.best}</span>
      <span data-testid="seen">
        {' '}
        · {seenCount} of {filtered.length} this round
      </span>
    </p>
  );

  let body = null;
  /** The stats sit in the problem's rail when a problem shows, above the list otherwise. */
  let statsInRail = false;
  if (loadError) {
    body = (
      <p class="notice" data-testid="shuffle-error">
        The problem list couldn’t be loaded. Check your connection and reload the page.
      </p>
    );
  } else if (all === null || !st) {
    body = (
      <p class="t-small muted" data-testid="shuffle-loading">
        Loading the problems…
      </p>
    );
  } else if (st && filtered.length === 0) {
    body = (
      <div class="shuffle-empty" data-testid="shuffle-empty">
        <p>No problems match these filters.</p>
        <button
          type="button"
          class="btn"
          onClick={() =>
            setFilters({
              ...DEFAULT_SHUFFLE,
              c: contests.map((c) => c.id).filter((id) => GRADED.includes(id)),
              miss: f.miss,
            })
          }
        >
          Clear filters
        </button>
      </div>
    );
  } else if (current) {
    const textMissing = current.hasText && loaded?.id === current.id && loaded.missing;
    const ready = loaded?.id === current.id;
    const kind = (ready ? loaded?.kind : undefined) ?? answerKind(current.format);
    // Tier C: the problem's own source link; otherwise the exam's per-problem link template.
    const solutionUrl = (ready ? loaded?.source : null) ?? current.solutionUrl;
    statsInRail = true;
    const topicNames = topics.filter((t) => (current.topicMask & (1 << t.bit)) !== 0).map((t) => t.name);
    body = (
      <article
        class="problem-layout is-stacked shuffle-problem"
        key={current.id}
        data-testid="shuffle-problem"
        data-id={current.id}
      >
        <div class="problem-main">
          <header class="problem-head shuffle-head">
            <div class="problem-title-row">
              <h2 class="problem-title t-h2" tabIndex={-1} ref={headRef} data-testid="source-line">
                {current.label} #{current.n}
              </h2>
              <SaveToggle problemId={current.id} />
            </div>
            <p class="problem-meta t-small">
              {kind === 'mc5'
                ? 'Multiple choice'
                : kind === 'int'
                  ? 'Whole-number answer, 0 to 999'
                  : kind === 'proof'
                    ? 'Proof problem, self-assessed'
                    : 'Free answer'}
              {current.hasText && (
                <>
                  {' · '}
                  <a href={textProblemPath(current.examId, current.n)}>
                    {isInline(current.contest) ? 'Round page' : 'Problem page'}
                  </a>
                </>
              )}
            </p>
          </header>
          {!ready && (
            <p class="t-small muted" data-testid="shuffle-loading">
              Loading the problem…
            </p>
          )}
          {ready && loaded?.statement && (
            // biome-ignore lint/a11y/noStaticElementInteractions: zoom buttons of the fetched statement
            // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard reaches the buttons inside; zoom buttons of the fetched statement
            <div
              class="shuffle-statement"
              onClick={(e) => zoomRef.current?.(e)}
              dangerouslySetInnerHTML={{ __html: loaded.statement }}
            />
          )}
          {ready && (!current.hasText || (loaded && !loaded.statement && !loaded.missing)) && (
            <p class="notice no-text" data-testid="no-text">
              {NO_TEXT_LEAD}{' '}
              <ExternalLink href={solutionUrl ?? '/about/sources'}>
                {noTextLink(solutionUrl ?? '/about/sources')} <span aria-hidden="true">↗</span>
              </ExternalLink>
            </p>
          )}
          {textMissing && (
            <div class="notice" data-testid="offline-missing">
              <p>This problem isn’t saved on this device yet, and the page can’t be reached.</p>
              <button type="button" class="btn" onClick={() => advance(null)}>
                Show another problem
              </button>
            </div>
          )}
        </div>
        <div class="problem-aside">
          {ready && !textMissing && kind === 'free' && (
            <FreeAnswer
              problemId={current.id}
              solutionUrl={solutionUrl}
              hasSolution={loaded?.hasSolution === true}
            />
          )}
          {ready && !textMissing && kind === 'proof' && (
            <div class="proof-panel">
              <SelfAssess problemId={current.id} />
              {solutionUrl && (
                <p class="solution-link">
                  <ExternalLink href={solutionUrl} class="ext btn-tertiary">
                    {solutionLinkText(solutionUrl)} <span aria-hidden="true">↗</span>
                  </ExternalLink>
                </p>
              )}
              {loaded?.hasSolution && <SolutionToggle key={current.id} problemId={current.id} />}
            </div>
          )}
          {ready && !textMissing && (kind === 'mc5' || kind === 'int') && loaded?.inputs && (
            <AnswerBox
              key={`${current.id}:${st?.draws ?? 0}`}
              problemId={current.id}
              format={kind === 'mc5' ? 'mc5' : 'int_0_999'}
              releaseId={releaseId}
              hintLevels={0}
              solutionUrl={solutionUrl ?? undefined}
              hasSolution={loaded.hasSolution === true}
              onResolved={onResolved}
              fresh={st?.done !== current.id}
              keysFrom="page"
            >
              <div class="shuffle-inputs" dangerouslySetInnerHTML={{ __html: loaded.inputs }} />
            </AnswerBox>
          )}
        </div>
        {/* Density fix: the attribution reads under the answer, so nothing sits between the stem and its
            choices (as on /p phones). */}
        {ready && loaded?.attribution && (
          <div class="shuffle-attribution" dangerouslySetInnerHTML={{ __html: loaded.attribution }} />
        )}
        {/* Density review DENS-02: on desktop a rail beside the problem (the answer stays under the
            statement): this round’s streak, the problem’s topics and difficulty, and Skip / Next. */}
        <aside class="shuffle-rail" aria-label="This problem" data-testid="shuffle-rail">
          {stats}
          <dl class="facts shuffle-facts">
            {topicNames.length > 0 && (
              <>
                <dt>Topics</dt>
                <dd>{topicNames.join(' · ')}</dd>
              </>
            )}
            <dt>Difficulty</dt>
            <dd class="num">D {current.d.toFixed(1)}</dd>
            <dt>Source</dt>
            <dd>
              <a href={examPath(current.examId)}>{current.label}</a>
            </dd>
          </dl>
          <div class="btn-row shuffle-actions">
            {isDone ? (
              <button
                type="button"
                class="btn btn-primary"
                onClick={() => advance(null)}
                data-testid="shuffle-next"
              >
                Next problem
              </button>
            ) : (
              <button type="button" class="btn" onClick={() => advance('skip')} data-testid="shuffle-skip">
                Skip
              </button>
            )}
          </div>
          <p class="kbd-hints label muted">
            Keys:{' '}
            {current.format === 'mc5' && (
              <>
                <kbd>A</kbd>–<kbd>E</kbd> choose ·{' '}
              </>
            )}
            <kbd>Enter</kbd> submit · <kbd>N</kbd> next · <kbd>S</kbd> skip
          </p>
        </aside>
      </article>
    );
  }

  return (
    <div
      class="shuffler"
      ref={rootRef}
      data-testid="shuffler"
      data-ready={st ? 'true' : 'false'}
      onPointerDownCapture={keepFirst}
      onKeyDownCapture={keepFirst}
    >
      <p class="visually-hidden" role="status" aria-live="polite">
        {announce}
      </p>
      <div class="shuffle-top">
        {filters}
        {!statsInRail && stats}
      </div>
      {body}
    </div>
  );
}
