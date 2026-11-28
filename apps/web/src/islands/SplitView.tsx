// The split-screen mock exam's running view (M2 CONTRACTS "Split-screen mock exam"), rendered by
// AnswerSheet when the exam has text. AnswerSheet keeps every rule it had (timer, autosaved draft, two
// tabs, submit and scoring); this component only lays the answers out differently:
//
// - Left: one question at a time (the static QuestionPanel slot), with ← and → on both sides of its
//   header, a flag toggle, and the answer control in the question view.
// - Right (≥ 840 px wide and ≥ 480 px tall): a stationary answer list for every question. Each row has
//   the number (jumps there), the chosen letter or integer (answer in the row: a small A–E picker, or the
//   AIME field itself), a flag and a blank marker. Two columns (13 + 12, or 8 + 7), so every row is on
//   screen at 1024 × 768 and 1280 × 800. The list never moves when the question changes.
// - Phones and tablets (< 840 px): a bottom bar with Prev, a "Q 7/25 · 7 blank" chip that opens the
//   list as a bottom sheet of 5 × 5 tiles, Flag and Next.
//
// Keys (only while focus is on the page body or inside the exam, never in a text field, WCAG 2.1.4):
// ← → move, A–E answer, F flag. ← and → are off while an AIME field has focus (digits and the caret).
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isTextField } from '../lib/textfield';
import AnswerInput from './AnswerInput';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export interface SplitProblem {
  problem_id: string;
  n: number;
}

interface Props {
  /** The exam's label ("2019 AMC 10B"), for the source line over each question. */
  label: string;
  problems: SplitProblem[];
  format: 'mc5' | 'int_0_999';
  responses: (string | null)[];
  flags: boolean[];
  cur: number;
  onGo: (i: number) => void;
  onChange: (i: number, v: string | null) => void;
  onFlag: (i: number) => void;
  /** The static question panels (QuestionPanel.astro), one per problem. */
  children?: ComponentChildren;
  /** The submit control at the end of the list (the header has the other). */
  footer?: ComponentChildren;
  /**
   * A review of a graded sheet (Rework mistakes / Review skipped problems): `problems` holds only the
   * questions under review, so ← → and the list move between just those. No flags.
   */
  review?: boolean;
}

function FlagIcon() {
  return (
    <svg class="flag-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3.5 1.5v13M3.5 2.5h8l-1.8 3 1.8 3h-8" />
    </svg>
  );
}

export default function SplitView(props: Props) {
  const { problems, format, responses, flags, cur, onGo, onChange, onFlag, review = false } = props;
  const n = problems.length;
  const qsRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [pick, setPick] = useState<number | null>(null);
  const pickFocus = useRef<{ row: number; what: 'picker' | 'slot' } | null>(null);
  const answered = responses.filter((r) => r !== null).length;
  const blanks = n - answered;
  const flagged = flags.filter(Boolean).length;
  const curP = problems[cur];
  const curV = responses[cur] ?? null;

  // One panel shown; every question-view control mirrors the answer (the list may have changed it).
  useLayoutEffect(() => {
    const root = qsRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLElement>('.q-panel')) {
      el.hidden = Number(el.dataset.q) !== curP?.n;
    }
    for (const el of root.querySelectorAll<HTMLInputElement>('input[data-q-input]')) {
      const i = problems.findIndex((p) => p.n === Number(el.dataset.qInput));
      const v = responses[i] ?? null;
      if (el.type === 'radio') el.checked = v === el.value;
      // A field showing its "0 to 999" error keeps the typed text until the student fixes it.
      else if (
        document.activeElement !== el &&
        el.getAttribute('aria-invalid') !== 'true' &&
        el.value !== (v ?? '')
      )
        el.value = v ?? '';
    }
  });

  // Focus after the picker opens or closes.
  useEffect(() => {
    const want = pickFocus.current;
    if (!want) return;
    pickFocus.current = null;
    const row = railRef.current?.querySelector<HTMLElement>(`[data-row-n="${problems[want.row]?.n}"]`);
    const el =
      want.what === 'picker'
        ? (row?.querySelector<HTMLElement>('.rail-picker [aria-pressed="true"]') ??
          row?.querySelector<HTMLElement>('.rail-picker button'))
        : row?.querySelector<HTMLElement>('.rail-ans');
    el?.focus({ preventScroll: true });
  });

  function openPick(i: number) {
    setPick(i);
    pickFocus.current = { row: i, what: 'picker' };
  }

  function closePick(i: number, refocus = true) {
    setPick(null);
    if (refocus) pickFocus.current = { row: i, what: 'slot' };
  }

  /** Moves to question i. Focus that was in the old panel goes to the new heading (or, with `field`, to
   *  the new question's AIME field). Every question lands at one place (MOB-RA-06): on desktop the
   *  question pane is its own scroll box and goes back to its top; on phones the page scrolls the
   *  question's header to just under the sticky bars. */
  function go(i: number, field = false) {
    if (i < 0 || i >= n || i === cur) return;
    const a = document.activeElement;
    const inPanel = a instanceof HTMLElement && (paneRef.current?.contains(a) ?? false);
    onGo(i);
    requestAnimationFrame(() => {
      const h = headRef.current;
      if (!h) return;
      const pane = paneRef.current;
      const framed = pane !== null && getComputedStyle(pane).overflowY === 'auto';
      if (field) {
        const box = qsRef.current?.querySelector<HTMLInputElement>(
          `.q-panel[data-q="${problems[i]?.n}"] input[data-q-input]`,
        );
        if (box) box.focus({ preventScroll: true });
        else h.focus({ preventScroll: true });
      } else if (inPanel) h.focus({ preventScroll: true });
      if (framed && pane) {
        pane.scrollTop = 0;
        return;
      }
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
      const header =
        document.querySelector('.split-exam > .sheet-header')?.getBoundingClientRect().bottom ?? top;
      const edge = Math.max(top, header, 0);
      const r = h.getBoundingClientRect();
      window.scrollBy(0, r.top - edge - 8);
    });
  }

  // Enter in an AIME field (the keyboard's "Next" key, enterkeyhint=next) goes to the next question and
  // into its field (EXAM-RA-06, MOB-RA-08).
  function onQKey(e: KeyboardEvent) {
    const t = e.target as HTMLInputElement;
    if (e.key !== 'Enter' || t.type !== 'text' || !t.dataset.qInput) return;
    e.preventDefault();
    const i = problems.findIndex((p) => p.n === Number(t.dataset.qInput));
    if (i >= 0 && i < n - 1) go(i + 1, true);
  }

  // The page keys. Scoped to the page body and the exam itself, and never while a dialog is open.
  const live = useRef({ cur, go, responses, format, onChange, onFlag, pick });
  live.current = { cur, go, responses, format, onChange, onFlag, pick };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const L = live.current;
      const t = e.target as HTMLElement | null;
      const root = railRef.current?.closest('.split-exam');
      const scoped = !t || t === document.body || t.id === 'main' || (root?.contains(t) ?? false);
      if (!scoped || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && L.pick !== null) {
        e.preventDefault();
        const i = L.pick;
        setPick(null);
        pickFocus.current = { row: i, what: 'slot' };
        return;
      }
      if (isTextField(t)) return;
      const rowEl = t?.closest<HTMLElement>('[data-row-n]');
      const rowN = rowEl ? Number(rowEl.dataset.rowN) : null;
      const target = rowN !== null ? problems.findIndex((p) => p.n === rowN) : L.cur;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // On a choice radio the arrows would also change the answer: they move between questions only
        // (↑ ↓ still move between choices).
        e.preventDefault();
        L.go(L.cur + (e.key === 'ArrowLeft' ? -1 : 1));
        return;
      }
      const k = e.key.toUpperCase();
      if (L.format === 'mc5' && /^[A-E]$/.test(k) && target >= 0) {
        e.preventDefault();
        L.onChange(target, k);
        if (L.pick !== null) {
          const i = L.pick;
          setPick(null);
          pickFocus.current = { row: i, what: 'slot' };
        }
        return;
      }
      if (k === 'F' && target >= 0 && !review) {
        e.preventDefault();
        L.onFlag(target);
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && rowEl && target >= 0) {
        e.preventDefault();
        L.onChange(target, null);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (live.current.pick === null) return;
      const t = e.target as HTMLElement | null;
      if (!t?.closest('.rail-picker') && !t?.closest('.rail-ans')) setPick(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [problems, review]);

  function onQChange(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.type !== 'radio' || !t.dataset.qInput) return;
    const i = problems.findIndex((p) => p.n === Number(t.dataset.qInput));
    if (i >= 0) onChange(i, t.value);
  }

  function onQInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.type !== 'text' || !t.dataset.qInput) return;
    const raw = t.value.normalize('NFKC');
    const digits = raw.replace(/[^0-9]/g, '');
    const i = problems.findIndex((p) => p.n === Number(t.dataset.qInput));
    const err = t.parentElement?.querySelector<HTMLElement>('[data-q-error]');
    const hint = t.id ? `${t.id}-hint` : '';
    // More than 3 digits or a minus sign is never cut or flipped silently (visual critics COMP-17, like
    // TA-06 in AnswerInput): the field keeps what was typed, says so, and counts as blank until fixed.
    if (digits.length > 3 || raw.includes('-')) {
      t.setAttribute('aria-invalid', 'true');
      t.setAttribute('aria-describedby', `${hint} ${t.id}-err`.trim());
      if (err) err.textContent = 'Enter a whole number from 0 to 999.';
      if (i >= 0) onChange(i, null);
      return;
    }
    t.removeAttribute('aria-invalid');
    t.setAttribute('aria-describedby', hint);
    if (err) err.textContent = '';
    if (digits !== t.value) t.value = digits;
    if (i >= 0) onChange(i, digits === '' ? null : digits);
  }

  function openSheet() {
    sheetRef.current?.showModal();
    sheetRef.current?.querySelector<HTMLElement>('.sheet-tile[aria-current="true"]')?.focus();
  }

  function fromSheet(i: number) {
    sheetRef.current?.close();
    onGo(i);
    requestAnimationFrame(() => {
      headRef.current?.focus({ preventScroll: true });
      headRef.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  const shown = (v: string | null) => (v === null ? 'blank' : format === 'mc5' ? v : v);
  // A review of more than 8 questions keeps the two-column list of the running exam (density DENS-04).
  const reviewOneCol = review && n <= 8;
  const rowsPerCol = reviewOneCol ? n : Math.ceil(n / 2);
  const flagLabel = flags[cur] ? 'Flagged' : 'Flag';

  return (
    <div class="split-body">
      <section class="split-q" aria-labelledby="q-h" data-testid="split-question" ref={paneRef}>
        <p class="q-label t-small" data-testid="q-label">
          {props.label} #{curP?.n}
        </p>
        <div class="q-head">
          <button
            type="button"
            class="btn q-arrow"
            onClick={() => go(cur - 1)}
            disabled={cur === 0}
            data-testid="q-prev"
          >
            <span aria-hidden="true">←</span>
            <span class="visually-hidden">Previous question</span>
          </button>
          <h3 id="q-h" class="q-title" tabIndex={-1} ref={headRef} data-focus="sheet-h" data-testid="q-title">
            Question {curP?.n} <span class="q-of">{review ? `· ${cur + 1} of ${n}` : `of ${n}`}</span>
          </h3>
          {!review && (
            <button
              type="button"
              class={`btn q-flag${flags[cur] ? ' is-on' : ''}`}
              aria-pressed={flags[cur] ? 'true' : 'false'}
              onClick={() => onFlag(cur)}
              data-testid="q-flag"
            >
              <FlagIcon />
              <span class="q-flag-label">{flagLabel}</span>
              <span class="visually-hidden"> for review</span>
            </button>
          )}
          <button
            type="button"
            class="btn q-arrow"
            onClick={() => go(cur + 1)}
            disabled={cur === n - 1}
            data-testid="q-next"
          >
            <span aria-hidden="true">→</span>
            <span class="visually-hidden">Next question</span>
          </button>
        </div>
        <p class="visually-hidden" aria-live="polite" data-testid="q-announce">
          Question {curP?.n}
          {review ? `, ${cur + 1} of ${n} to review` : ` of ${n}`},{' '}
          {curV === null ? 'blank' : `answer ${shown(curV)}`}
          {flags[cur] ? ', flagged' : ''}.
        </p>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: delegated from the panels' own fields */}
        <div class="split-qs" ref={qsRef} onChange={onQChange} onInput={onQInput} onKeyDown={onQKey}>
          {props.children}
        </div>
        <div class="q-foot">
          {cur < n - 1 && (
            <button type="button" class="btn q-next-big" onClick={() => go(cur + 1)} data-testid="q-next-big">
              Next question<span aria-hidden="true"> →</span>
            </button>
          )}
          <p class="q-state t-small" data-testid="q-state">
            {curV === null ? 'Blank so far.' : `Your answer: ${format === 'mc5' ? `(${curV})` : curV}.`}
          </p>
          {curV !== null && (
            <button
              type="button"
              class="btn-tertiary"
              onClick={() => onChange(cur, null)}
              data-testid="q-clear"
            >
              Clear my answer
            </button>
          )}
          <p class="kbd-hints label muted">
            Keys: <kbd>←</kbd> <kbd>→</kbd> move{format === 'mc5' ? ' · ' : ' · Enter in a field: next · '}
            {format === 'mc5' && (
              <>
                <kbd>A</kbd>–<kbd>E</kbd> answer
              </>
            )}{' '}
            {!review && (
              <>
                · <kbd>F</kbd> flag
              </>
            )}
          </p>
        </div>
      </section>

      <aside class="split-rail" aria-label="Answer list" ref={railRef} data-testid="answer-list">
        <p class="rail-summary t-small" data-testid="rail-summary">
          <span>{answered} answered</span> · <strong data-testid="blank-count">{blanks} blank</strong>
          {flagged > 0 && <span> · {flagged} flagged</span>}
        </p>
        <ol
          class={`rail-rows rail-${format === 'mc5' ? 'mc5' : 'int'} ${reviewOneCol ? 'rail-review' : `rail-r${rowsPerCol}`}`}
        >
          {problems.map((p, i) => {
            const v = responses[i] ?? null;
            const f = flags[i] === true;
            const cls = `rail-row${i === cur ? ' is-current' : ''}${f ? ' is-flagged' : ''}${v === null ? ' is-blank' : ''}${
              i === rowsPerCol - 1 || i === n - 1 ? ' is-col-end' : ''
            }${(i % rowsPerCol) >= rowsPerCol - 5 ? ' is-low' : ''}`;
            return (
              <li key={p.n} class={cls} data-row-n={p.n} data-testid={`rail-row-${p.n}`}>
                <button
                  type="button"
                  class="rail-num"
                  onClick={() => go(i)}
                  aria-current={i === cur ? 'true' : undefined}
                  aria-label={`Go to question ${p.n}`}
                >
                  {p.n}
                </button>
                {format === 'mc5' ? (
                  <button
                    type="button"
                    class={`rail-ans${v === null ? ' is-blank' : ''}`}
                    aria-haspopup="true"
                    aria-expanded={pick === i ? 'true' : 'false'}
                    aria-label={`Question ${p.n} answer: ${shown(v)}. Change it`}
                    onClick={() => (pick === i ? closePick(i) : openPick(i))}
                    data-testid={`rail-ans-${p.n}`}
                  >
                    {v ?? <span aria-hidden="true">–</span>}
                  </button>
                ) : (
                  <AnswerInput
                    n={p.n}
                    format="int_0_999"
                    name={`p${p.n}`}
                    value={v}
                    label={`Question ${p.n} answer`}
                    onChange={(x) => onChange(i, x)}
                  />
                )}
                {!review && (
                  <button
                    type="button"
                    class={`rail-flag${f ? ' is-on' : ''}`}
                    aria-pressed={f ? 'true' : 'false'}
                    aria-label={`Flag question ${p.n} for review`}
                    onClick={() => onFlag(i)}
                    data-testid={`rail-flag-${p.n}`}
                  >
                    <FlagIcon />
                  </button>
                )}
                {pick === i && (
                  // biome-ignore lint/a11y/useSemanticElements: a small button group, not a form fieldset
                  <div
                    class="rail-picker"
                    role="group"
                    aria-label={`Answer question ${p.n}`}
                    data-testid="rail-picker"
                  >
                    {LETTERS.map((l) => (
                      <button
                        type="button"
                        key={l}
                        aria-pressed={v === l ? 'true' : 'false'}
                        onClick={() => {
                          onChange(i, l);
                          closePick(i);
                        }}
                      >
                        {l}
                      </button>
                    ))}
                    <button
                      type="button"
                      class="rail-picker-blank"
                      onClick={() => {
                        onChange(i, null);
                        closePick(i);
                      }}
                    >
                      Blank
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {props.footer}
      </aside>

      <div class="split-bar" data-testid="split-bar">
        <button type="button" class="btn split-prev" onClick={() => go(cur - 1)} disabled={cur === 0}>
          <span aria-hidden="true">← </span>Prev
        </button>
        <button
          type="button"
          class="btn split-chip"
          aria-haspopup="dialog"
          onClick={openSheet}
          data-testid="split-chip"
        >
          <span class="chip-q">{review ? `Q ${curP?.n} · ${cur + 1}/${n}` : `Q ${curP?.n}/${n}`}</span>
          <span class="chip-sep"> · </span>
          <span class="chip-blank">{blanks} blank</span>
        </button>
        {!review && (
          <button
            type="button"
            class={`btn split-flag${flags[cur] ? ' is-on' : ''}`}
            aria-pressed={flags[cur] ? 'true' : 'false'}
            onClick={() => onFlag(cur)}
          >
            <FlagIcon />
            <span class="visually-hidden">Flag for review</span>
          </button>
        )}
        <button type="button" class="btn split-next" onClick={() => go(cur + 1)} disabled={cur === n - 1}>
          Next<span aria-hidden="true"> →</span>
        </button>
      </div>

      {/* A tap on the dimmed backdrop lands on the dialog itself and closes it (MOB-RA-07). */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape closes the dialog natively */}
      <dialog
        ref={sheetRef}
        class="split-sheet"
        aria-labelledby="split-sheet-h"
        data-testid="split-sheet"
        onClick={(e) => {
          const d = sheetRef.current;
          if (!d || e.target !== d) return;
          const r = d.getBoundingClientRect();
          const out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (out) d.close();
        }}
      >
        <div class="split-sheet-head">
          <h3 id="split-sheet-h">All questions</h3>
          <button type="button" class="btn" onClick={() => sheetRef.current?.close()}>
            Close
          </button>
        </div>
        <p class="t-small rail-summary">
          {answered} answered · <strong>{blanks} blank</strong>
          {flagged > 0 && <> · {flagged} flagged</>}
        </p>
        <ol class={`sheet-tiles sheet-tiles-${format === 'mc5' ? 'mc5' : 'int'}`}>
          {problems.map((p, i) => {
            const v = responses[i] ?? null;
            const f = flags[i] === true;
            return (
              <li key={p.n}>
                <button
                  type="button"
                  class={`sheet-tile${v === null ? ' is-blank' : ''}${f ? ' is-flagged' : ''}`}
                  aria-current={i === cur ? 'true' : undefined}
                  onClick={() => fromSheet(i)}
                  data-testid={`sheet-tile-${p.n}`}
                >
                  <span class="visually-hidden">Question </span>
                  <span class="sheet-tile-n">{p.n}</span>
                  <span class="visually-hidden">: </span>
                  <span class="sheet-tile-v">
                    {v === null ? <span aria-hidden="true">–</span> : v}
                    {v === null && <span class="visually-hidden">blank</span>}
                  </span>
                  {f && (
                    <>
                      <FlagIcon />
                      <span class="visually-hidden">, flagged</span>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </dialog>
    </div>
  );
}
