// The running diagnostic (docs/m2/diagnostic.md): the split-screen mock exam's layout and look (the
// .split-exam classes, its sticky header with the timer, the question view with ← → and a flag, the
// answer list as tiles on desktop and a bottom bar with a sheet of tiles on phones), for a mixed form:
// multiple-choice items use the problem page's own choice cards, AIME items its 0–999 field. Each item
// also has "I don't know" (scored as a miss, recorded as a skip). Nothing is graded or shown until
// Submit; then one batched /api/grade call (reveal:false) grades all 25, retrying gently on a 429.
//
// Text comes from each problem's own page (/p/<id>, as in the shuffler), fetched three at a time from
// the current question on. Every change is written to settings `diag:run` through the saver, so a
// reload comes back to the same question with the same answers, flags and clock.
//
// Two tabs on one test (DQ-01): a submit tells the other tabs (BroadcastChannel 'diag'), and every tab
// checks for a stored result when it comes back into view. A tab whose test was submitted elsewhere
// stops saving and says so; the result itself is written only if none exists yet (saveResultOnce).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ApiError, errorText, type GradeItem, type GradeReply } from '../../lib/api';
import { scoreDiagnostic } from '../../lib/diag-score';
import {
  aimeInput,
  type DiagResult,
  type DiagRun,
  EXPIRED_EMPTY_NOTE,
  IDK,
  isResult,
  RUN_KEY,
  resultKey,
  saveResultOnce,
  scoredItems,
} from '../../lib/diag-store';
import { readRecord } from '../../lib/idb-read';
import { fetchProblemPage, type Loaded } from '../../lib/page-lift';
import { enqueue } from '../../lib/saver';
import { formatClockHms } from '../../lib/sheet';
import { isTextField } from '../../lib/textfield';
import { onZoomClick } from '../../lib/zoom';

export interface RunnerProps {
  run: DiagRun;
  releaseId: string;
  onDone: (r: DiagResult) => void;
  /** Leave the test unscored; `note` explains why when it wasn't the student's choice. */
  onAbandon: (note?: string) => void;
  /** Shown over the first question (a short form when the pool is nearly used up). */
  note?: string;
}

/** Waits after a 429 or 5xx before grading again (the API allows 30 requests a minute per client). */
const BACKOFF_S = [10, 20, 40, 60];
/** A Retry-After header is honoured up to this many seconds. */
const RETRY_AFTER_MAX_S = 120;

class GradeError extends ApiError {
  constructor(
    status: number,
    readonly retryAfter: number,
  ) {
    super(errorText(status), status);
  }
}

/** One /api/grade call (reveal:false), keeping the Retry-After header of a refusal. */
async function postGrade(items: GradeItem[]): Promise<GradeReply> {
  let res: Response;
  try {
    res = await fetch('/api/grade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reveal: false, items }),
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw new GradeError(0, 0);
  }
  if (!res.ok) throw new GradeError(res.status, Number(res.headers.get('Retry-After')) || 0);
  try {
    return (await res.json()) as GradeReply;
  } catch {
    throw new GradeError(500, 0);
  }
}

function channel(): BroadcastChannel | null {
  try {
    return new BroadcastChannel('diag');
  } catch {
    return null;
  }
}

function FlagIcon() {
  return (
    <svg class="flag-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3.5 1.5v13M3.5 2.5h8l-1.8 3 1.8 3h-8" />
    </svg>
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Runner({ run, releaseId, onDone, onAbandon, note }: RunnerProps) {
  const n = run.items.length;
  const [responses, setResponses] = useState<(string | null)[]>(run.responses);
  const [answeredAt, setAnsweredAt] = useState<(number | null)[]>(run.answered_at ?? Array(n).fill(null));
  const [flags, setFlags] = useState<Set<number>>(() => new Set(run.flags ?? []));
  const [cur, setCur] = useState(Math.min(n - 1, Math.max(0, run.cur ?? 0)));
  const [pages, setPages] = useState<Record<string, Loaded>>({});
  const [now, setNow] = useState(Date.now());
  const [phase, setPhase] = useState<'running' | 'grading' | 'error' | 'stale'>('running');
  /** AIME text that isn't a whole number 0–999, kept as typed (the stored answer stays blank). */
  const [raw, setRaw] = useState<Record<number, string>>({});
  const [gradeNote, setGradeNote] = useState('');
  const [announce, setAnnounce] = useState('');
  const submitRef = useRef<HTMLDialogElement>(null);
  const discardRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const ansRef = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  /** Set once another tab has submitted this test: nothing more is saved from here. */
  const stale = useRef(false);

  const item = run.items[cur];
  const value = responses[cur] ?? null;
  const deadline = run.limit_ms === null ? null : run.started_at + run.limit_ms;
  const remaining = deadline === null ? null : deadline - now;
  const answered = responses.filter((r) => r !== null && r !== IDK).length;
  const idk = responses.filter((r) => r === IDK).length;
  const blanks = n - answered - idk;

  function save(next: Partial<Pick<DiagRun, 'responses' | 'answered_at' | 'flags' | 'cur'>>) {
    if (stale.current) return;
    const value: DiagRun = {
      ...run,
      responses,
      answered_at: answeredAt,
      flags: [...flags],
      cur,
      ...next,
    };
    void enqueue({ op: 'setting', key: RUN_KEY, value });
  }

  function setResp(i: number, v: string | null) {
    if (phase !== 'running') return;
    const r = responses.slice();
    r[i] = v;
    const at = answeredAt.slice();
    at[i] = Date.now() - run.started_at;
    setResponses(r);
    setAnsweredAt(at);
    save({ responses: r, answered_at: at });
  }

  function go(i: number, focus = true) {
    if (i < 0 || i >= n) return;
    setCur(i);
    save({ cur: i });
    requestAnimationFrame(() => {
      if (focus) headRef.current?.focus({ preventScroll: true });
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
      const header =
        document.querySelector('.diag-run > .sheet-header')?.getBoundingClientRect().bottom ?? top;
      const r = headRef.current?.getBoundingClientRect();
      if (r && (r.top < header || r.top > window.innerHeight * 0.6))
        window.scrollBy(0, r.top - Math.max(top, header) - 8);
    });
  }

  function toggleFlag(i: number) {
    const f = new Set(flags);
    if (f.has(i)) f.delete(i);
    else f.add(i);
    setFlags(f);
    save({ flags: [...f] });
  }

  function goStale() {
    if (stale.current || submitting.current) return;
    stale.current = true;
    submitRef.current?.close();
    discardRef.current?.close();
    sheetRef.current?.close();
    setPhase('stale');
  }

  // Another tab submitted this test: stop at once (BroadcastChannel), or on coming back into view.
  useEffect(() => {
    const bc = channel();
    if (bc) {
      bc.onmessage = (e: MessageEvent) => {
        if ((e.data as { submitted?: string } | null)?.submitted === run.id) goStale();
      };
    }
    const check = () => {
      if (document.visibilityState === 'hidden' || submitting.current) return;
      void readRecord<{ value: unknown }>('settings', resultKey(run.id)).then((x) => {
        if (isResult(x?.value)) goStale();
      });
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      bc?.close();
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);

  // The clock. Past the deadline the test is graded as it stands, unless nothing at all was answered:
  // then it is dropped, unscored, and its problems stay unseen (DQ-03).
  useEffect(() => {
    if (deadline === null || phase !== 'running') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline, phase]);
  useEffect(() => {
    if (remaining === null || remaining > 0 || phase !== 'running' || stale.current) return;
    if (responses.every((x) => x === null)) {
      stale.current = true;
      onAbandon(EXPIRED_EMPTY_NOTE);
    } else void submit(true);
  }, [remaining !== null && remaining <= 0]);

  // Problem text: the current question first, then the rest, three at a time.
  useEffect(() => {
    let alive = true;
    const order = [...run.items.slice(cur), ...run.items.slice(0, cur)]
      .map((x) => x.id)
      .filter((id) => !pages[id] || pages[id]?.missing);
    let next = 0;
    const worker = async () => {
      while (alive && next < order.length) {
        const id = order[next++] as string;
        const l = await fetchProblemPage(id);
        if (alive) setPages((p) => (p[id] && !p[id].missing ? p : { ...p, [id]: l }));
      }
    };
    void Promise.all([worker(), worker(), worker()]);
    return () => {
      alive = false;
    };
  }, []);

  function retryPage(id: string) {
    void fetchProblemPage(id).then((l) => setPages((p) => ({ ...p, [id]: l })));
  }

  // Keep the page's controls in step with the stored answer (or the AIME text as typed), and show the
  // field's own error under it when that text isn't a whole number from 0 to 999 (DQ-05).
  const page = item ? pages[item.id] : undefined;
  const typed = raw[cur];
  const fieldError = typed !== undefined ? aimeInput(typed).error : null;
  useLayoutEffect(() => {
    const root = ansRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLInputElement>('input')) {
      if (el.type === 'radio') el.checked = el.value === value;
      else {
        const want = typed ?? (value === IDK ? '' : (value ?? ''));
        if (document.activeElement !== el && el.value !== want) el.value = want;
        const err = root.querySelector<HTMLElement>('[data-field-error]');
        if (err) {
          err.textContent = fieldError ?? '';
          err.hidden = !fieldError;
          const ids = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== err.id);
          if (fieldError && err.id) ids.push(err.id);
          el.setAttribute('aria-describedby', ids.join(' '));
        }
        if (fieldError) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
      }
    }
  });

  function onAnsChange(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.type === 'radio') setResp(cur, t.value);
  }

  function onAnsInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.type !== 'text') return;
    // Nothing is rewritten: "12.5" stays "12.5" with an error, never "125" (DQ-05).
    const { value: v, error } = aimeInput(t.value);
    setRaw((m) => {
      const next = { ...m };
      if (error) next[cur] = t.value;
      else delete next[cur];
      return next;
    });
    setResp(cur, v);
  }

  function onAnsKey(e: KeyboardEvent) {
    const t = e.target as HTMLInputElement;
    if (e.key === 'Enter' && t.type === 'text') {
      e.preventDefault();
      if (cur < n - 1) go(cur + 1);
    }
  }

  // Page keys: ← → move, A–E answer, F flag; never in a text field or with a dialog open.
  const live = useRef({ cur, go, setResp, toggleFlag, item });
  live.current = { cur, go, setResp, toggleFlag, item };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      const t = e.target as HTMLElement | null;
      if (isTextField(t)) return;
      const L = live.current;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        L.go(L.cur + (e.key === 'ArrowLeft' ? -1 : 1));
        return;
      }
      const k = e.key.toUpperCase();
      if (L.item?.f === 'mc5' && /^[A-E]$/.test(k)) {
        e.preventDefault();
        L.setResp(L.cur, k);
      } else if (k === 'F') {
        e.preventDefault();
        L.toggleFlag(L.cur);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function gradeAll(rs: (string | null)[]): Promise<(boolean | null)[]> {
    const items = run.items
      .map((it, i) => ({ problem_id: it.id, response: rs[i] === IDK ? null : (rs[i] ?? null) }))
      .filter((x) => x.response !== null);
    if (items.length === 0) return rs.map(() => null);
    for (let attempt = 0; ; attempt++) {
      try {
        const reply = await postGrade(items);
        const by = new Map(reply.results.map((r) => [r.problem_id, r.correct]));
        return run.items.map((it, i) => (rs[i] === null || rs[i] === IDK ? null : (by.get(it.id) ?? false)));
      } catch (e) {
        const base = BACKOFF_S[attempt];
        if (!(e instanceof ApiError) || (e.status !== 429 && e.status < 500) || base === undefined) throw e;
        const after = e instanceof GradeError ? e.retryAfter : 0;
        const wait = after > 0 ? Math.min(RETRY_AFTER_MAX_S, Math.ceil(after)) : base;
        for (let s = wait; s > 0; s--) {
          setGradeNote(`The grader is busy. Trying again in ${s} s…`);
          await sleep(1000);
        }
        setGradeNote('');
      }
    }
  }

  async function submit(timeUp = false) {
    if (submitting.current || stale.current) return;
    // Already submitted in another tab: show that instead of grading again.
    if (isResult((await readRecord<{ value: unknown }>('settings', resultKey(run.id)))?.value)) {
      goStale();
      return;
    }
    submitting.current = true;
    submitRef.current?.close();
    setPhase('grading');
    setGradeNote(timeUp ? "Time's up." : '');
    setAnnounce(timeUp ? "Time's up. Grading your answers." : 'Grading your answers.');
    const rs = responses.slice();
    const submittedAt = Date.now();
    const total = Math.min(submittedAt - run.started_at, run.limit_ms ?? Number.POSITIVE_INFINITY);
    try {
      const correct = await gradeAll(rs);
      const base: DiagResult = {
        v: 1,
        id: run.id,
        kind: run.kind,
        index: run.index,
        started_at: run.started_at,
        submitted_at: submittedAt,
        limit_ms: run.limit_ms,
        total_ms: total,
        items: run.items,
        responses: rs,
        correct,
        rating: { mean: 0, sd: 0 },
      };
      const sc = scoreDiagnostic(scoredItems(base));
      const res: DiagResult = { ...base, rating: { mean: sc.rating.mean, sd: sc.rating.sd } };
      // Compare-and-set: a second tab that submitted meanwhile keeps its result.
      const saved = await saveResultOnce(res, {
        read: async (k) => (await readRecord<{ value: unknown }>('settings', k))?.value,
        write: (k, v) => {
          void enqueue({ op: 'setting', key: k, value: v });
        },
      });
      if (!saved) {
        submitting.current = false;
        goStale();
        return;
      }
      stale.current = true;
      channel()?.postMessage({ submitted: res.id });
      void enqueue({ op: 'setting', key: RUN_KEY, value: null });
      void enqueue({
        op: 'log',
        releaseId,
        sessionId: null,
        items: run.items.map((it, i) => ({
          problemId: it.id,
          response: rs[i] === IDK ? null : (rs[i] ?? null),
          slot: 'exam' as const,
          event:
            correct[i] === null
              ? { kind: 'exam_blank' as const }
              : { kind: 'answer' as const, correct: correct[i] === true },
          ctx: {
            format: it.f,
            source: 'exam_sheet' as const,
            timingMode: 'exam_total' as const,
            timeMs: total,
            answeredAtMs: answeredAt[i] ?? null,
          },
        })),
      });
      onDone(res);
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    } catch (e) {
      submitting.current = false;
      setPhase('error');
      setGradeNote(
        e instanceof ApiError ? e.message : "Grading isn't working right now. Try again in a minute.",
      );
    }
  }

  if (phase === 'stale') {
    return (
      <section class="card diag-grading" data-testid="diag-stale">
        <h2 class="t-h3">This test was submitted in another tab</h2>
        <p class="t-small">Its answers were graded there, so nothing more is saved from this tab.</p>
        <div class="btn-row">
          <a class="btn btn-primary" href={`/diagnostic?r=${encodeURIComponent(run.id)}`}>
            See the results
          </a>
        </div>
      </section>
    );
  }

  if (phase !== 'running') {
    // The data-testid="diag-exam" wrapper keeps Ask Lemma hidden while grading and on the
    // not-graded screen (MathChat's examRunning), as during the test (DQ-06).
    return (
      <div data-testid="diag-exam" data-phase={phase}>
        <section class="card diag-grading" aria-live="polite" data-testid="diag-grading">
          <h2 class="t-h3">{phase === 'error' ? "Your test isn't graded yet" : 'Grading your answers…'}</h2>
          {gradeNote && <p class={phase === 'error' ? 'field-error' : 't-small'}>{gradeNote}</p>}
          {phase === 'error' && (
            <>
              <p class="t-small">Your answers are saved on this device. Nothing was lost.</p>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-primary"
                  onClick={() => void submit(false)}
                  data-testid="diag-regrade"
                >
                  Try grading again
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  const shown = (v: string | null) => (v === null ? '–' : v === IDK ? '?' : v);
  const tiles = (onPick: (i: number) => void) => (
    <ol class="sheet-tiles diag-tiles">
      {run.items.map((it, i) => {
        const v = responses[i] ?? null;
        const f = flags.has(i);
        return (
          <li key={it.id}>
            <button
              type="button"
              class={`sheet-tile${v === null ? ' is-blank' : ''}${v === IDK ? ' is-idk' : ''}${f ? ' is-flagged' : ''}`}
              aria-current={i === cur ? 'true' : undefined}
              onClick={() => onPick(i)}
              data-testid={`diag-tile-${i + 1}`}
            >
              <span class="visually-hidden">Question </span>
              <span class="sheet-tile-n">{i + 1}</span>
              <span class="visually-hidden">: </span>
              <span class="sheet-tile-v">
                {v === null ? <span aria-hidden="true">–</span> : shown(v)}
                {v === null && <span class="visually-hidden">blank</span>}
                {v === IDK && <span class="visually-hidden"> (I don't know)</span>}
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
  );
  const summary = (
    <p class="rail-summary t-small" data-testid="diag-summary">
      <span>{answered} answered</span> · <strong>{blanks} blank</strong>
      {idk > 0 && <span> · {idk} don't know</span>}
      {flags.size > 0 && <span> · {flags.size} flagged</span>}
    </p>
  );
  const firstBlank = responses.indexOf(null);
  const isFlagged = flags.has(cur);

  return (
    <div class="sheet split-exam diag-run" data-testid="diag-exam">
      <p class="visually-hidden" role="status" aria-live="polite">
        {announce}
      </p>
      <h2 class="visually-hidden">{run.kind === 'baseline' ? 'Diagnostic test' : `Retest ${run.index}`}</h2>
      <div class="sheet-header" data-testid="sheet-header">
        <span class="sheet-timer">
          {remaining !== null && <span class="visually-hidden">Time left </span>}
          <span data-testid="timer">{remaining === null ? 'Untimed' : formatClockHms(remaining)}</span>
        </span>
        <span class="sheet-title" aria-hidden="true">
          {run.kind === 'baseline' ? 'Diagnostic' : `Retest ${run.index}`}
        </span>
        <span class="sheet-count" data-testid="answered-count">
          <span class="visually-hidden">Answered </span>
          {answered + idk}/{n}
          <span aria-hidden="true"> done</span>
        </span>
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => submitRef.current?.showModal()}
          data-testid="diag-submit"
        >
          <span class="btn-label-long">Submit test</span>
          <span class="btn-label-short">Submit</span>
        </button>
        <details class="overflow">
          <summary aria-label="More test actions">⋯</summary>
          <div class="overflow-menu">
            {firstBlank >= 0 && (
              <button type="button" class="link-btn" onClick={() => go(firstBlank)}>
                Jump to first blank
              </button>
            )}
            <button
              type="button"
              class="link-btn menu-danger"
              onClick={() => discardRef.current?.showModal()}
            >
              Discard this test…
            </button>
          </div>
        </details>
      </div>

      <div class="split-body">
        <section
          class="split-q"
          aria-labelledby="diag-q-h"
          data-testid="diag-question"
          data-id={item?.id}
          data-ready={page && !page.missing ? 'true' : 'false'}
        >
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
            <h3 id="diag-q-h" class="q-title" tabIndex={-1} ref={headRef} data-testid="q-title">
              Question {cur + 1} <span class="q-of">of {n}</span>
            </h3>
            <button
              type="button"
              class={`btn q-flag${isFlagged ? ' is-on' : ''}`}
              aria-pressed={isFlagged ? 'true' : 'false'}
              onClick={() => toggleFlag(cur)}
              data-testid="q-flag"
            >
              <FlagIcon />
              <span class="q-flag-label">{isFlagged ? 'Flagged' : 'Flag'}</span>
              <span class="visually-hidden"> for review</span>
            </button>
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
          <p class="q-label t-small" data-testid="q-kind">
            {item?.f === 'mc5' ? 'Multiple choice' : 'Short answer: a whole number from 0 to 999'}
          </p>
          {note && cur === 0 && (
            <p class="notice diag-short" data-testid="diag-short">
              {note}
            </p>
          )}
          {!page && (
            <p class="t-small muted" data-testid="q-loading">
              Loading the problem…
            </p>
          )}
          {page?.missing && item && (
            <div class="notice" data-testid="q-missing">
              <p>This problem couldn't be loaded. Check your connection.</p>
              <button type="button" class="btn" onClick={() => retryPage(item.id)}>
                Try again
              </button>
            </div>
          )}
          {page && !page.missing && (
            <div key={item?.id} class="diag-q-body">
              {/* biome-ignore lint/a11y/noStaticElementInteractions: zoom buttons inside the fetched statement */}
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: the zoom buttons take the keyboard themselves */}
              <div
                class="shuffle-statement diag-statement"
                onClick={onZoomClick}
                dangerouslySetInnerHTML={{ __html: page.statement ?? '' }}
              />
              {/* biome-ignore lint/a11y/noStaticElementInteractions: delegated from the page's own fields */}
              <div
                class="q-answer diag-answer"
                ref={ansRef}
                onChange={onAnsChange}
                onInput={onAnsInput}
                onKeyDown={onAnsKey}
                dangerouslySetInnerHTML={{ __html: page.inputs ?? '' }}
              />
            </div>
          )}
          <div class="q-foot">
            <button
              type="button"
              class={`btn diag-idk${value === IDK ? ' is-on' : ''}`}
              aria-pressed={value === IDK ? 'true' : 'false'}
              onClick={() => {
                setRaw((m) => {
                  const next = { ...m };
                  delete next[cur];
                  return next;
                });
                setResp(cur, value === IDK ? null : IDK);
              }}
              data-testid="diag-idk"
            >
              I don't know
            </button>
            {cur < n - 1 && (
              <button
                type="button"
                class="btn q-next-big"
                onClick={() => go(cur + 1)}
                data-testid="q-next-big"
              >
                Next question<span aria-hidden="true"> →</span>
              </button>
            )}
            <p class="q-state t-small" data-testid="q-state">
              {fieldError
                ? 'Not a whole number from 0 to 999 yet, so it counts as blank.'
                : value === null
                  ? 'Blank so far.'
                  : value === IDK
                    ? "Marked: I don't know."
                    : `Your answer: ${item?.f === 'mc5' ? `(${value})` : value}.`}
            </p>
            {(value !== null || typed !== undefined) && (
              <button
                type="button"
                class="btn-tertiary"
                onClick={() => {
                  setRaw((m) => {
                    const next = { ...m };
                    delete next[cur];
                    return next;
                  });
                  setResp(cur, null);
                }}
                data-testid="q-clear"
              >
                Clear
              </button>
            )}
            <p class="kbd-hints label muted">
              Keys: <kbd>←</kbd> <kbd>→</kbd> move{item?.f === 'mc5' ? ' · ' : ''}
              {item?.f === 'mc5' && (
                <>
                  <kbd>A</kbd>–<kbd>E</kbd> answer
                </>
              )}{' '}
              · <kbd>F</kbd> flag
            </p>
          </div>
        </section>

        <aside class="split-rail diag-rail" aria-label="All questions" data-testid="diag-rail">
          {summary}
          {tiles((i) => go(i, false))}
          <div class="btn-row">
            {firstBlank >= 0 && (
              <button type="button" class="btn-tertiary" onClick={() => go(firstBlank)}>
                Go to first blank (question {firstBlank + 1})
              </button>
            )}
          </div>
        </aside>

        <div class="split-bar" data-testid="split-bar">
          <button type="button" class="btn split-prev" onClick={() => go(cur - 1)} disabled={cur === 0}>
            <span aria-hidden="true">← </span>Prev
          </button>
          <button
            type="button"
            class="btn split-chip"
            aria-haspopup="dialog"
            onClick={() => sheetRef.current?.showModal()}
            data-testid="split-chip"
          >
            <span class="chip-q">
              Q {cur + 1}/{n}
            </span>
            <span class="chip-sep"> · </span>
            <span class="chip-blank">{blanks} blank</span>
          </button>
          <button
            type="button"
            class={`btn split-flag${isFlagged ? ' is-on' : ''}`}
            aria-pressed={isFlagged ? 'true' : 'false'}
            onClick={() => toggleFlag(cur)}
          >
            <FlagIcon />
            <span class="visually-hidden">Flag for review</span>
          </button>
          <button type="button" class="btn split-next" onClick={() => go(cur + 1)} disabled={cur === n - 1}>
            Next<span aria-hidden="true"> →</span>
          </button>
        </div>
      </div>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape closes the dialog natively */}
      <dialog
        ref={sheetRef}
        class="split-sheet"
        aria-labelledby="diag-sheet-h"
        onClick={(e) => {
          if (e.target === sheetRef.current) sheetRef.current?.close();
        }}
      >
        <div class="split-sheet-head">
          <h3 id="diag-sheet-h">All questions</h3>
          <button type="button" class="btn" onClick={() => sheetRef.current?.close()}>
            Close
          </button>
        </div>
        {summary}
        {tiles((i) => {
          sheetRef.current?.close();
          go(i);
        })}
      </dialog>

      <dialog ref={submitRef} class="sheet-dialog" aria-labelledby="diag-submit-h">
        <h2 id="diag-submit-h">Submit your test?</h2>
        <p data-testid="diag-confirm-text">
          {answered} answered{idk > 0 ? `, ${idk} "I don't know"` : ''}, {blanks}{' '}
          {blanks === 1 ? 'blank' : 'blanks'}. {flags.size > 0 ? `${flags.size} flagged for review. ` : ''}
          Blanks count as misses. You'll see your score, what to work on and every solution next.
        </p>
        <div class="btn-row">
          <button
            type="button"
            class="btn btn-primary"
            onClick={() => void submit(false)}
            data-testid="diag-confirm"
          >
            Submit test
          </button>
          <button type="button" class="btn" onClick={() => submitRef.current?.close()}>
            Keep working
          </button>
        </div>
      </dialog>

      <dialog ref={discardRef} class="sheet-dialog" aria-labelledby="diag-discard-h">
        <h2 id="diag-discard-h">Discard this test?</h2>
        <p>Your answers on this test are deleted and nothing is scored. You can start a new test any time.</p>
        <div class="btn-row">
          <button
            type="button"
            class="btn btn-danger"
            onClick={() => {
              discardRef.current?.close();
              onAbandon();
            }}
          >
            Discard the test
          </button>
          <button type="button" class="btn" onClick={() => discardRef.current?.close()}>
            Keep going
          </button>
        </div>
      </dialog>
    </div>
  );
}
