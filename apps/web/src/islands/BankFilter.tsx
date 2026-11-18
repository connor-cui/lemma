// BankFilter (§9.4.7, AT-M1-11): loads the static bank index, filters in one pass, keeps every facet in
// the query string (pushState per change, popstate restores, so Back works) and announces the count in
// a polite live region. Phone: "Filters (n)" opens a full-screen sheet with a sticky "Show n problems".
import { type EquivalentsTable, positionEquivalent } from '@trainer/core/difficulty/equivalents';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import ConfidenceTag from '../components/ConfidenceTag';
import DifficultyBadge, { rampStep } from '../components/DifficultyBadge';
import PositionEquiv from '../components/PositionEquiv';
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
}

const PAGE = 50;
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
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value[0] ?? ''}
          placeholder={String(min)}
          onChange={(e) => set(0, e.currentTarget.value)}
        />
        <span aria-hidden="true">to</span>
        <label class="visually-hidden" for={`${id}-hi`}>
          {legend}, to
        </label>
        <input
          id={`${id}-hi`}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value[1] ?? ''}
          placeholder={String(max)}
          onChange={(e) => set(1, e.currentTarget.value)}
        />
      </div>
      {inverted && (
        <p class="field-hint" data-testid={`${id}-inverted`}>
          From is larger than To, so this shows {value[1]} to {value[0]}.
        </p>
      )}
    </fieldset>
  );
}

export default function BankFilter({ idxBase, topics, equivalents, origEquiv, dField = 'dMilli' }: Props) {
  const [rows, setRows] = useState<BankRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [f, setF] = useState<Filters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Set when the sheet closes; the effect below moves focus once the content behind is no longer inert.
  const returnFocus = useRef(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const topicBits = useMemo(() => new Map(topics.map((t) => [t.id, t.bit])), [topics]);
  const tables = useMemo(() => new Map(equivalents.map((t) => [t.contest, t])), [equivalents]);

  async function load() {
    setLoadError(false);
    try {
      const parts = await Promise.all(
        FAMILIES.map(async (fam) => {
          const res = await fetch(`${idxBase}${fam}.json`);
          if (!res.ok) throw new Error(String(res.status));
          return decodeFamily(fam, (await res.json()) as Tuple[], dField);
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
    const t = tables.get(r.family);
    // The row's own position, so the text never says "above"/"below" its own number (UI-B-07).
    return t ? positionEquivalent(r.shown, t, { contest: r.family, n: r.n, state: r.state }) : '';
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

  const chips: { key: FacetKey; text: string }[] = [];
  if (f.c.length) chips.push({ key: 'c', text: f.c.map((c) => FAMILY_LABEL[c]).join(', ') });
  if (f.y[0] !== null || f.y[1] !== null) chips.push({ key: 'y', text: `Years ${rangeText(f.y)}` });
  if (f.n[0] !== null || f.n[1] !== null) chips.push({ key: 'n', text: `#${rangeText(f.n)}` });
  if (f.t.length)
    chips.push({
      key: 't',
      text: f.t.map((t) => topics.find((x) => x.id === t)?.name ?? t).join(f.tm === 'all' ? ' and ' : ' or '),
    });
  if (f.d[0] !== null || f.d[1] !== null) chips.push({ key: 'd', text: `Difficulty ${rangeText(f.d)}` });
  if (f.q === 'solid') chips.push({ key: 'q', text: 'Solid only' });
  if (f.dg) chips.push({ key: 'dg', text: 'Has figure' });
  if (f.w !== 'all') chips.push({ key: 'w', text: f.w === 'here' ? 'Shown here' : 'From your copy' });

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
        <div class="facet-sheet-bar">
          <strong>Filters</strong>
          <button type="button" class="btn btn-primary" onClick={closeSheet}>
            Show {count} {count === 1 ? 'problem' : 'problems'}
          </button>
        </div>
        <fieldset>
          <legend>Contest</legend>
          {FAMILIES.map((fam) => (
            <label class="facet-option" key={fam}>
              <input
                type="checkbox"
                name="c"
                value={fam}
                checked={f.c.includes(fam)}
                onChange={() => update({ ...f, c: toggleList(f.c, fam) })}
              />
              {FAMILY_LABEL[fam]}{' '}
              {rows && <span class="muted">({facetCount('c', (r) => r.family === fam)})</span>}
            </label>
          ))}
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
          {topics.map((t) => {
            const k = facetCount('t', (r) => (r.topicMask & (1 << t.bit)) !== 0);
            if (k === 0 && !f.t.includes(t.id)) return null;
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
          <label class="facet-option">
            <input
              type="radio"
              name="q"
              checked={f.q === 'solid'}
              onChange={() => update({ ...f, q: 'solid' })}
            />{' '}
            Solid only {rows && <span class="muted">({facetCount('q', (r) => r.state === 'solid')})</span>}
          </label>
        </fieldset>
        <fieldset>
          <legend>Figure</legend>
          <label class="facet-option">
            <input type="checkbox" name="dg" checked={f.dg} onChange={() => update({ ...f, dg: !f.dg })} />{' '}
            Has figure {rows && <span class="muted">({facetCount('dg', (r) => r.hasDiagram)})</span>}
          </label>
        </fieldset>
        <fieldset>
          <legend>Where the problem is</legend>
          {(
            [
              ['all', 'Both'],
              ['here', 'Shown here'],
              ['copy', 'From your copy'],
            ] as const
          ).map(([v, label]) => (
            <label class="facet-option" key={v}>
              <input type="radio" name="w" checked={f.w === v} onChange={() => update({ ...f, w: v })} />{' '}
              {label}
              {v !== 'all' && rows && (
                <span class="muted">
                  ({facetCount('w', (r) => (v === 'here' ? r.onScreen : !r.onScreen))})
                </span>
              )}
            </label>
          ))}
        </fieldset>
      </div>

      <div>
        <div class="btn-row">
          <button
            ref={toggleRef}
            type="button"
            class="btn filters-toggle"
            aria-expanded={sheetOpen ? 'true' : 'false'}
            aria-controls="bank-filters"
            onClick={openSheet}
          >
            Filters ({active})
          </button>
          <label class="facet-option">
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
        <p class="result-count" role="status" aria-live="polite" data-testid="result-count">
          {countText}
        </p>
        {chips.length > 0 && (
          <ul class="chips" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" class="chip" onClick={() => update(clearFacet(f, c.key))}>
                  {c.text} <span aria-hidden="true">×</span>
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
          <div class="notice" data-testid="zero-results">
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
        {rows === null && !loadError && (
          <ul class="problem-rows skeleton" aria-hidden="true" data-testid="skeleton-rows">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <li class="problem-row" key={i}>
                <span class="skeleton-line" />
                <span class="skeleton-line skeleton-short" />
              </li>
            ))}
          </ul>
        )}
        <ul class="problem-rows" aria-label="Problems" data-testid="problem-rows">
          {shown.map((r) => (
            <li class="problem-row" key={r.idx}>
              <a href={r.href}>
                <span class="pr-id">{r.label}</span>
                <span class="pr-surface">{r.onScreen ? 'Shown here' : 'From your copy'}</span>
                <span class="pr-meta">
                  <span>
                    {topics
                      .filter((t) => (r.topicMask & (1 << t.bit)) !== 0)
                      .map((t) => t.name)
                      .join(', ')}
                  </span>
                  {r.hasDiagram && <span>figure</span>}
                  <DifficultyBadge d={r.d} state={r.state} />
                  <ConfidenceTag state={r.state} />
                  <PositionEquiv text={equivFor(r)} />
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
        <p class="label muted">
          Difficulty: D from 0 to 10, <a href="/about/difficulty">how it works</a>. A band such as {fmtD(2)}–
          {fmtD(2.5)} is {equivRange(2, 2.5, tables.get('amc10'))}.
        </p>
      </div>
    </div>
  );
}
