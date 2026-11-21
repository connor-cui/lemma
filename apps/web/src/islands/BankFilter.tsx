// BankFilter (§9.4.7, AT-M1-11): loads the static bank index, filters in one pass, keeps every facet in
// the query string (pushState per change, popstate restores, so Back works) and announces the count in
// a polite live region. Phone: "Filters (n)" opens a full-screen sheet with a sticky "Show n problems".
import { type EquivalentsTable, positionEquivalent } from '@trainer/core/difficulty/equivalents';
import type { Contest } from '@trainer/core/types';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import ConfidenceTag from '../components/ConfidenceTag';
import DifficultyBadge, { rampStep } from '../components/DifficultyBadge';
import {
  activeFacetCount,
  applyFilters,
  type BankRow,
  bestRemoval,
  clearFacet,
  DEFAULT_FILTERS,
  decodeFamily,
  FAMILIES,
  FAMILY_LABEL,
  type FacetKey,
  type Filters,
  isInverted,
  loadRounds,
  parseFilters,
  type Range,
  serializeFilters,
  sortRows,
  type Tuple,
} from '../lib/bank';
import { bandRange, barName, bins, equivRange, fmtD, mergePairs } from '../lib/curve';

interface Props {
  idxBase: string;
  topics: { id: string; name: string; bit: number }[];
  equivalents: EquivalentsTable[];
  origEquiv: Record<string, string>;
  /** Name of the tuple's D field (taxonomy.json `tuple[6]`): `dMilli` from round B. */
  dField?: string;
  /** Rows in the whole bank, from the build: the loading skeleton reserves the first page's height (WA-02). */
  expected?: number;
  /** Families the build published an index for (taxonomy `families`); default: all known. */
  families?: string[];
  /** Decoding options (M2: the `hasText` flag bit and variant codes). */
  decode?: { textFlag?: number; variants?: string[]; labels?: Record<string, string> };
}

const PAGE = 50;
const TOPICS_SHOWN = 6;
function rangeText(r: Range): string {
  return `${r[0] ?? '…'}–${r[1] ?? '…'}`;
}

function RangeFacet(props: {
  legend: string;
  id: string;
  value: Range;
  min: number;
  max: number;
  step: number;
  onChange: (r: Range) => void;
}) {
  const { legend, id, value, min, max, step, onChange } = props;
  const inverted = isInverted(value);
  // Out of range: marked on the field, with the range said right under it (CMPB-05).
  const out = (v: number | null) => v !== null && (v < min || v > max);
  const badLo = out(value[0]);
  const badHi = out(value[1]);
  const errId = `${id}-range-err`;
  const set = (k: 0 | 1, raw: string) => {
    const v = raw.trim() === '' ? null : Number(raw);
    const next: Range = [value[0], value[1]];
    next[k] = v === null || !Number.isFinite(v) ? null : v;
    onChange(next);
  };
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div class="range-inputs">
        <label class="visually-hidden" for={`${id}-lo`}>
          {legend}, from
        </label>
        <input
          id={`${id}-lo`}
          type="number"
          // Whole-number keypad for years and problem numbers; decimals only for D (WB-09).
          inputMode={Number.isInteger(step) ? 'numeric' : 'decimal'}
          enterKeyHint="done"
          min={min}
          max={max}
          step={step}
          value={value[0] ?? ''}
          placeholder={`min ${min}`}
          aria-invalid={badLo ? 'true' : undefined}
          aria-describedby={badLo ? errId : undefined}
          onChange={(e) => set(0, e.currentTarget.value)}
        />
        <span aria-hidden="true">to</span>
        <label class="visually-hidden" for={`${id}-hi`}>
          {legend}, to
        </label>
        <input
          id={`${id}-hi`}
          type="number"
          // Whole-number keypad for years and problem numbers; decimals only for D (WB-09).
          inputMode={Number.isInteger(step) ? 'numeric' : 'decimal'}
          enterKeyHint="done"
          min={min}
          max={max}
          step={step}
          value={value[1] ?? ''}
          placeholder={`max ${max}`}
          aria-invalid={badHi ? 'true' : undefined}
          aria-describedby={badHi ? errId : undefined}
          onChange={(e) => set(1, e.currentTarget.value)}
        />
      </div>
      {(badLo || badHi) && (
        <p class="field-error" id={errId} data-testid={`${id}-range-error`}>
          {legend} runs from {min} to {max}.
        </p>
      )}
      {inverted && (
        <p class="field-hint" data-testid={`${id}-inverted`}>
          From is larger than To, so this shows {value[1]} to {value[0]}.
        </p>
      )}
    </fieldset>
  );
}

export default function BankFilter({
  idxBase,
  topics,
  equivalents,
  origEquiv,
  dField = 'dMilli',
  expected = 6,
  families,
  decode = {},
}: Props) {
  const fams = families ? FAMILIES.filter((x) => families.includes(x)) : FAMILIES;
  const [rows, setRows] = useState<BankRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [f, setF] = useState<Filters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [moreTopics, setMoreTopics] = useState(false);
  // Set when the sheet closes; the effect below moves focus once the content behind is no longer inert.
  const returnFocus = useRef(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const topicBits = useMemo(() => new Map(topics.map((t) => [t.id, t.bit])), [topics]);
  const tables = useMemo(() => new Map(equivalents.map((t) => [t.contest, t])), [equivalents]);

  async function load() {
    setLoadError(false);
    try {
      const examOf = await loadRounds(idxBase);
      const parts = await Promise.all(
        fams.map(async (fam) => {
          const res = await fetch(`${idxBase}${fam}.json`);
          if (!res.ok) throw new Error(String(res.status));
          return decodeFamily(fam, (await res.json()) as Tuple[], dField, { ...decode, examOf });
        }),
      );
      setRows(parts.flat());
    } catch {
      setLoadError(true);
    }
  }

  useEffect(() => {
    setF(parseFilters(location.search));
    const onPop = () => setF(parseFilters(location.search));
    window.addEventListener('popstate', onPop);
    void load();
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function update(next: Filters, resetPage = true) {
    const v = resetPage ? { ...next, page: 1 } : next;
    setF(v);
    const qs = serializeFilters(v);
    if (qs !== location.search) history.pushState(null, '', `${location.pathname}${qs}`);
  }

  const results = useMemo(
    () => (rows ? sortRows(applyFilters(rows, f, topicBits), f.sort) : []),
    [rows, f, topicBits],
  );
  const count = results.length;
  const pages = Math.max(1, Math.ceil(count / PAGE));
  const page = Math.min(f.page, pages);
  const shown = results.slice((page - 1) * PAGE, page * PAGE);

  const facetCount = (key: FacetKey, pred: (r: BankRow) => boolean) =>
    rows ? applyFilters(rows, f, topicBits, key).filter(pred).length : 0;
  /** Options with nothing behind them are left out once the index is in (decision 6, §3.15), unless
   *  checked, so a chosen option can always be unchecked. */
  const shows = (k: number, checked: boolean) => rows === null || k > 0 || checked;
  /** "about AMC 10 #6" reads "≈ #6" in the bank (§3.15); the full text stays for screen readers. */
  const shortEquiv = (t: string) => t.replace(/^about\s.*?#/, '≈ #');
  const solidCount = facetCount('q', (r) => r.state === 'solid');
  const figCount = facetCount('dg', (r) => r.hasDiagram);
  // The facet's mini curve uses 1-D bands (10 bars), so every bar keeps a 24 px target (§9.9 item 6).
  // Rows are binned by their displayed D, the same value the D filter tests (round-A rule 1).
  const curveBins = useMemo(
    () => mergePairs(bins(rows ? applyFilters(rows, f, topicBits, 'd') : [])),
    [rows, f, topicBits],
  );
  const curveMax = Math.max(1, ...curveBins.map((b) => b.count));
  const active = activeFacetCount(f);
  const removal = rows && count === 0 ? bestRemoval(rows, f, topicBits) : null;

  const equivFor = (r: BankRow): string => {
    if (r.family === 'orig') return origEquiv[String(r.idx)] ?? '';
    const t = tables.get(r.family as Contest);
    // The row's own position, so the text never says "above"/"below" its own number (UI-B-07).
    return t ? positionEquivalent(r.shown, t, { contest: r.family as Contest, n: r.n, state: r.state }) : '';
  };

  function toggleList<T>(list: T[], v: T): T[] {
    return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  }

  function openSheet() {
    setSheetOpen(true);
    requestAnimationFrame(() => railRef.current?.querySelector<HTMLElement>('input, button')?.focus());
  }

  function closeSheet() {
    returnFocus.current = true;
    setSheetOpen(false);
  }

  // Runs after the inert cleanup below (effects run in order), so the toggle can take focus (UI-A-03).
  useEffect(() => {
    if (sheetOpen || !returnFocus.current) return;
    returnFocus.current = false;
    toggleRef.current?.focus();
  }, [sheetOpen]);

  // The phone filter sheet is modal: Escape closes it and everything behind it is inert.
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet();
    };
    document.addEventListener('keydown', onKey);
    const behind = [
      document.querySelector<HTMLElement>('.topbar'),
      document.querySelector<HTMLElement>('.footer'),
      document.querySelector<HTMLElement>('.skip-link'),
      railRef.current?.nextElementSibling as HTMLElement | null,
    ].filter((el): el is HTMLElement => el !== null && el !== undefined);
    for (const el of behind) el.inert = true;
    return () => {
      document.removeEventListener('keydown', onKey);
      for (const el of behind) el.inert = false;
    };
  }, [sheetOpen]);

  // Topic facet: the first 6 with problems (plus any chosen), then "More topics (n)" (VIS-10).
  const allTopics = topics
    .map((t) => ({ t, k: facetCount('t', (r) => (r.topicMask & (1 << t.bit)) !== 0) }))
    .filter(({ t, k }) => k > 0 || f.t.includes(t.id));
  const shownTopics = moreTopics
    ? allTopics
    : allTopics.filter(({ t }, i) => i < TOPICS_SHOWN || f.t.includes(t.id));
  const hiddenTopics = allTopics.length - shownTopics.length;

  // Chips name their filter type ("Year 2019"), so a row of them reads on its own (VIS-09).
  const chips: { key: FacetKey; text: string }[] = [];
  if (f.c.length) chips.push({ key: 'c', text: `Contest ${f.c.map((c) => FAMILY_LABEL[c]).join(', ')}` });
  if (f.y[0] !== null || f.y[1] !== null)
    chips.push({
      key: 'y',
      text: f.y[0] !== null && f.y[0] === f.y[1] ? `Year ${f.y[0]}` : `Years ${rangeText(f.y)}`,
    });
  if (f.n[0] !== null || f.n[1] !== null)
    chips.push({
      key: 'n',
      text: f.n[0] !== null && f.n[0] === f.n[1] ? `Problem #${f.n[0]}` : `Problem #${rangeText(f.n)}`,
    });
  if (f.t.length)
    chips.push({
      key: 't',
      text: `Topic ${f.t.map((t) => topics.find((x) => x.id === t)?.name ?? t).join(f.tm === 'all' ? ' and ' : ' or ')}`,
    });
  if (f.d[0] !== null || f.d[1] !== null) chips.push({ key: 'd', text: `Difficulty ${rangeText(f.d)}` });
  if (f.q === 'solid') chips.push({ key: 'q', text: 'Rating solid only' });
  if (f.dg) chips.push({ key: 'dg', text: 'Figure: has one' });
  if (f.w !== 'all')
    chips.push({ key: 'w', text: `Where: ${f.w === 'here' ? 'shown here' : 'from your copy'}` });

  const countText = loadError
    ? 'Problems unavailable'
    : rows === null
      ? 'Loading problems…'
      : `${count} ${count === 1 ? 'problem' : 'problems'}`;

  return (
    <div class="bank">
      <div
        ref={railRef}
        class={`facet-rail${sheetOpen ? ' is-open' : ''}`}
        {...(sheetOpen
          ? { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Filters' }
          : { role: 'region', 'aria-label': 'Filters' })}
        id="bank-filters"
      >
        <span class="facet-sheet-grab" aria-hidden="true" />
        <div class="facet-sheet-head">
          <strong>Filters</strong>
          <button type="button" class="btn" onClick={closeSheet} data-testid="filters-close">
            Close
          </button>
        </div>
        <fieldset>
          <legend>Contest</legend>
          {fams.map((fam) => {
            const k = facetCount('c', (r) => r.family === fam);
            if (!shows(k, f.c.includes(fam))) return null;
            return (
              <label class="facet-option" key={fam}>
                <input
                  type="checkbox"
                  name="c"
                  value={fam}
                  checked={f.c.includes(fam)}
                  onChange={() => update({ ...f, c: toggleList(f.c, fam) })}
                />
                {FAMILY_LABEL[fam]} {rows && <span class="muted">({k})</span>}
              </label>
            );
          })}
        </fieldset>
        <fieldset>
          <legend>Difficulty</legend>
          {/* biome-ignore lint/a11y/useSemanticElements: a button group inside the Difficulty fieldset */}
          <div class="mini-curve" role="group" aria-label="Difficulty curve: choose a band">
            {curveBins.map((b) => {
              const band = bandRange(b.lo, b.hi);
              const pressed = f.d[0] === band[0] && f.d[1] === band[1];
              return (
                <button
                  type="button"
                  key={b.lo}
                  class="mini-bar"
                  aria-pressed={pressed ? 'true' : 'false'}
                  aria-label={barName(b, equivRange(b.lo, b.hi, tables.get('amc10')))}
                  onClick={() => update({ ...f, d: pressed ? [null, null] : band })}
                >
                  <span
                    class={`ramp-${rampStep((b.lo + b.hi) / 2)}`}
                    style={`height:${b.count === 0 ? 0 : Math.max(3, (36 * b.count) / curveMax)}px`}
                  />
                </button>
              );
            })}
          </div>
          <RangeFacet
            legend="D from 0 to 10"
            id="f-d"
            value={f.d}
            min={0}
            max={10}
            step={0.25}
            onChange={(d) => update({ ...f, d })}
          />
        </fieldset>
        <RangeFacet
          legend="Problem number"
          id="f-n"
          value={f.n}
          min={1}
          max={25}
          step={1}
          onChange={(n) => update({ ...f, n })}
        />
        <fieldset>
          <legend>Rating quality</legend>
          <label class="facet-option">
            <input
              type="radio"
              name="q"
              checked={f.q === 'any'}
              onChange={() => update({ ...f, q: 'any' })}
            />{' '}
            Any
          </label>
          {shows(solidCount, f.q === 'solid') && (
            <label class="facet-option">
              <input
                type="radio"
                name="q"
                checked={f.q === 'solid'}
                onChange={() => update({ ...f, q: 'solid' })}
              />{' '}
              Solid only {rows && <span class="muted">({solidCount})</span>}
            </label>
          )}
        </fieldset>
        <RangeFacet
          legend="Year"
          id="f-y"
          value={f.y}
          min={1983}
          max={2026}
          step={1}
          onChange={(y) => update({ ...f, y })}
        />
        <fieldset>
          <legend>Topic</legend>
          <div class="facet-option" role="radiogroup" aria-label="Match topics">
            <label class="facet-option">
              <input
                type="radio"
                name="tm"
                checked={f.tm === 'any'}
                onChange={() => update({ ...f, tm: 'any' })}
              />{' '}
              Any
            </label>
            <label class="facet-option">
              <input
                type="radio"
                name="tm"
                checked={f.tm === 'all'}
                onChange={() => update({ ...f, tm: 'all' })}
              />{' '}
              All
            </label>
          </div>
          {shownTopics.map(({ t, k }) => {
            return (
              <label class="facet-option" key={t.id}>
                <input
                  type="checkbox"
                  name="t"
                  value={t.id}
                  checked={f.t.includes(t.id)}
                  onChange={() => update({ ...f, t: toggleList(f.t, t.id) })}
                />
                {t.name} {rows && <span class="muted">({k})</span>}
              </label>
            );
          })}
          {hiddenTopics > 0 && (
            <button type="button" class="link-btn facet-more" onClick={() => setMoreTopics(true)}>
              More topics ({hiddenTopics})
            </button>
          )}
        </fieldset>
        {shows(figCount, f.dg) && (
          <fieldset>
            <legend>Figure</legend>
            <label class="facet-option">
              <input type="checkbox" name="dg" checked={f.dg} onChange={() => update({ ...f, dg: !f.dg })} />{' '}
              Has figure {rows && <span class="muted">({figCount})</span>}
            </label>
          </fieldset>
        )}
        <fieldset>
          <legend>Where the problem is</legend>
          {(
            [
              ['all', 'Both'],
              ['here', 'Shown here'],
              ['copy', 'From your copy'],
            ] as const
          ).map(([v, label]) => {
            const k = v === 'all' ? 1 : facetCount('w', (r) => (v === 'here' ? r.onScreen : !r.onScreen));
            if (!shows(k, f.w === v)) return null;
            return (
              <label class="facet-option" key={v}>
                <input type="radio" name="w" checked={f.w === v} onChange={() => update({ ...f, w: v })} />{' '}
                {label}
                {v !== 'all' && rows && <span class="muted"> ({k})</span>}
              </label>
            );
          })}
        </fieldset>
        <div class="facet-sheet-foot">
          <button type="button" class="btn" onClick={() => update(DEFAULT_FILTERS)} disabled={active === 0}>
            Clear all
          </button>
          <button type="button" class="btn btn-primary" onClick={closeSheet}>
            {rows === null ? 'Show problems' : `Show ${count} ${count === 1 ? 'problem' : 'problems'}`}
          </button>
        </div>
      </div>

      <div class="bank-list">
        {/* The toolbar row (§3.15): Filters (phone, tablet), the count, then Sort on the right. */}
        <div class="bank-toolbar">
          <button
            ref={toggleRef}
            type="button"
            class="btn filters-toggle"
            aria-expanded={sheetOpen ? 'true' : 'false'}
            aria-controls="bank-filters"
            onClick={openSheet}
          >
            {active > 0 ? `Filters (${active})` : 'Filters'}
          </button>
          <p class="result-count" role="status" aria-live="polite" data-testid="result-count">
            {countText}
          </p>
          <label class="sort">
            <span>Sort</span>
            <select
              value={f.sort}
              onChange={(e) => update({ ...f, sort: e.currentTarget.value as Filters['sort'] }, false)}
            >
              <option value="contest">Contest order</option>
              <option value="d_asc">Difficulty, easiest first</option>
              <option value="d_desc">Difficulty, hardest first</option>
            </select>
          </label>
        </div>
        {chips.length > 0 && (
          <ul class="chips" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" class="chip" onClick={() => update(clearFacet(f, c.key))}>
                  {c.text}
                  <span class="chip-x" aria-hidden="true">
                    ×
                  </span>
                  <span class="visually-hidden">, remove this filter</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {loadError && (
          <div class="notice" role="alert">
            <p>The problem index didn't load.</p>
            <div class="btn-row">
              <button type="button" class="btn" onClick={load}>
                Try again
              </button>
              <a class="btn" href="/exams">
                Browse exams instead
              </a>
            </div>
          </div>
        )}
        {rows !== null && count === 0 && (
          <div class="zero-results" data-testid="zero-results">
            <p>No problems match these filters.</p>
            {/* §9.4.7: name the filter as its chip does ("Remove Difficulty 9–10"); when no single removal
                helps, offer to clear them all (UI-B-16). */}
            <div class="btn-row">
              {removal && (
                <button type="button" class="btn" onClick={() => update(clearFacet(f, removal.key))}>
                  Remove {chips.find((c) => c.key === removal.key)?.text ?? 'this filter'} ({removal.count}{' '}
                  would match)
                </button>
              )}
              {!removal && (
                <button type="button" class="btn" onClick={() => update(DEFAULT_FILTERS)}>
                  Clear all filters
                </button>
              )}
            </div>
          </div>
        )}
        {/* While the index loads: the header row and as many rows (same heights) as the first page
            will have, so the list and everything below it don't move when it arrives (WA-02). */}
        {/* One header and one list from the first paint: while the index loads, the list holds as many
            placeholder rows (same heights) as the first page will have, so neither the list nor anything
            below it moves when the rows arrive (WA-02). */}
        {(shown.length > 0 || (rows === null && !loadError)) && (
          <div class="pr-head t-overline" aria-hidden="true">
            <span>Problem</span>
            <span>Topics</span>
            <span>Difficulty</span>
          </div>
        )}
        <ul
          class={`problem-rows${rows === null && !loadError ? ' skeleton' : ''}`}
          aria-label="Problems"
          aria-busy={rows === null ? 'true' : undefined}
          data-testid="problem-rows"
        >
          {rows === null &&
            !loadError &&
            Array.from({ length: Math.min(Math.max(expected, 1), PAGE) }, (_, i) => (
              <li class="problem-row" key={`s${i}`} aria-hidden="true" data-testid="skeleton-row">
                <span class="skeleton-line" />
                <span class="skeleton-line skeleton-short" />
              </li>
            ))}
          {shown.map((r) => (
            <li class="problem-row" key={r.idx}>
              {/* Phone: two fixed lines (ID and where / difficulty and topics). From 640 px: aligned
                  columns ID, topics, difficulty, where (VIS-08, VIS-11). */}
              <a href={r.href}>
                <span class="pr-id">
                  {r.label}
                  {r.onScreen && <span class="tag">Shown here</span>}
                </span>
                <span class="pr-topics">
                  {topics
                    .filter((t) => (r.topicMask & (1 << t.bit)) !== 0)
                    .map((t) => t.name)
                    .join(', ')}
                  {r.hasDiagram && <span class="pr-fig"> · figure</span>}
                </span>
                <span class="pr-diff">
                  <DifficultyBadge d={r.d} state={r.state} />
                  <ConfidenceTag state={r.state} />
                  {equivFor(r) && (
                    <span class="pequiv">
                      <span aria-hidden="true">{shortEquiv(equivFor(r))}</span>
                      <span class="visually-hidden">{equivFor(r)}</span>
                    </span>
                  )}
                </span>
                {/* Phone: where the problem is, on line 1 (the column is gone from 640 px). */}
                <span class="pr-surface">
                  {r.onScreen ? (
                    <span class="tag">Shown here</span>
                  ) : (
                    <span class="muted">From your copy</span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <nav class="pager" aria-label="Pages">
            <button
              type="button"
              class="btn"
              disabled={page <= 1}
              onClick={() => update({ ...f, page: page - 1 }, false)}
            >
              Previous
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button
              type="button"
              class="btn"
              disabled={page >= pages}
              onClick={() => update({ ...f, page: page + 1 }, false)}
            >
              Next
            </button>
          </nav>
        )}
        <p class="label bank-note">
          Difficulty: D from 0 to 10, <a href="/about/difficulty">how it works</a>. A band such as {fmtD(2)}–
          {fmtD(2.5)} is {equivRange(2, 2.5, tables.get('amc10'))}.
        </p>
      </div>
    </div>
  );
}
