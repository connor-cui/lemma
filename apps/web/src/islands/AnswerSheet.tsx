// AnswerSheet (§9.4.3, AT-M1-05, AT-M1-17): 25 A–E rows (AMC) or 15 integer fields (AIME), a timer that
// starts on *Start*, blanks allowed, a draft autosaved to IndexedDB on every change, and one batched
// /api/grade call with reveal:false on *Submit sheet*. Each row records answered_at_ms (ms from exam
// start to its last change) while a timed exam runs. Screen Wake Lock is requested while timing.
//
// Data safety (UI-A-01, UI-A-02): clearing an in-progress sheet asks first (naming what is lost) and
// then offers one Undo; *Take this exam again* asks first and keeps the graded sheet on this device
// under `sheet:<exam_id>:<submitted_at>` before starting fresh. Focus moves on purpose after every
// action that removes the control it came from (UI-A-03, UI-A-08).
import { changedAfterTimeUp, examRowEvent, examTotalMs } from '@trainer/core/attempt/exam';
import { officialScore } from '@trainer/core/scoring';
import type { Contest } from '@trainer/core/types';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ApiError, grade } from '../lib/api';
import { readRecord } from '../lib/idb-read';
import { loadPersistFlag, persistInGesture } from '../lib/persist';
import { formatClockHms, isSheetResult } from '../lib/sheet';
import AnswerInput from './AnswerInput';
import ResultsView, { type SheetProblem, type SheetResult } from './ResultsView';

interface Props {
  examId: string;
  contest: Contest;
  label: string;
  format: 'mc5' | 'int_0_999';
  minutes: number;
  releaseId: string;
  problems: SheetProblem[];
  solutionTemplates: { aops?: string; live?: string };
}

type Mode = 'exam' | 'practice';
type Phase = 'idle' | 'running' | 'submitted';
type Local = typeof import('../lib/local');

const resultKey = (examId: string) => `sheet:${examId}`;
const SAVED = 'Your answers are saved on this device.';

interface DraftRow {
  n: number;
  response: string | null;
  answered_at_ms: number | null;
}

/** What *Clear the sheet* removed, kept in memory for one Undo. */
interface Cleared {
  mode: Mode;
  startedAt: number;
  responses: (string | null)[];
  answeredAt: (number | null)[];
}

interface WakeLockLike {
  release: () => Promise<void>;
}

class ScoreMismatch extends Error {}

export default function AnswerSheet(props: Props) {
  const { examId, contest, format, minutes, problems, releaseId } = props;
  const n = problems.length;
  const limitMs = minutes * 60_000;
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [mode, setMode] = useState<Mode>('exam');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [responses, setResponses] = useState<(string | null)[]>(() => Array(n).fill(null));
  const [answeredAt, setAnsweredAt] = useState<(number | null)[]>(() => Array(n).fill(null));
  const [lastRow, setLastRow] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<SheetResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errorAt, setErrorAt] = useState<'header' | 'footer'>('header');
  const [announce, setAnnounce] = useState('');
  const [cleared, setCleared] = useState<Cleared | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const clearRef = useRef<HTMLDialogElement>(null);
  const againRef = useRef<HTMLDialogElement>(null);
  const overflowRef = useRef<HTMLDetailsElement>(null);
  const submitFrom = useRef<'header' | 'footer'>('header');
  const localP = useRef<Promise<Local | null> | null>(null);
  const wake = useRef<WakeLockLike | null>(null);
  const announced = useRef(new Set<number>());
  // Visible time on this sheet, summed over every visit and kept in the draft as active_ms (GRD-B-07).
  // `base` is null for a draft saved before round B: its earlier visible time is unknown, so the wall
  // time is logged instead.
  const active = useRef<{ base: number | null; since: number | null }>({ base: 0, since: null });
  const activeNow = (): number | null => {
    const a = active.current;
    if (a.base === null) return null;
    return a.base + (a.since === null ? 0 : performance.now() - a.since);
  };
  // A data-focus key to focus after the next render (UI-A-03).
  const focusNext = useRef<string | null>(null);
  const focusTries = useRef(0);
  const requestFocus = (key: string) => {
    focusNext.current = key;
    focusTries.current = 0;
  };

  // @trainer/local (and zod) loads on the first write, not at page load (§10.4 JS budget).
  const local = (): Promise<Local | null> => {
    if (!localP.current) localP.current = import('../lib/local').catch(() => null);
    return localP.current;
  };

  // Retried on the next few renders (the timer re-renders 4 times a second) until the target exists,
  // is enabled and actually holds focus, so a re-enable that lands a render late still gets focus.
  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-focus="${key}"]`);
    if (el && !(el as HTMLButtonElement).disabled) el.focus();
    if ((el && document.activeElement === el) || ++focusTries.current > 8) {
      focusNext.current = null;
      focusTries.current = 0;
    }
  });

  // The ⋯ menu closes on Escape (focus back on its summary) and on a press outside it (UI-A-07).
  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const d = overflowRef.current;
      if (e.key !== 'Escape' || !d?.open) return;
      d.open = false;
      d.querySelector<HTMLElement>('summary')?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const d = overflowRef.current;
      if (d?.open && !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [phase]);

  // Restore with a dependency-free read: a submitted sheet shows its results; else a draft resumes.
  useEffect(() => {
    void loadPersistFlag();
    let alive = true;
    (async () => {
      const saved = await readRecord<{ value: SheetResult | null }>('settings', resultKey(examId));
      if (!alive) return;
      // A damaged or crafted sheet is ignored instead of breaking the page (GRD-B-09a).
      if (saved?.value && isSheetResult(saved.value, problems.length)) {
        setResult(saved.value);
        setPhase('submitted');
      } else {
        const d = await readRecord<{
          started_at: number | null;
          time_limit_s: number | null;
          rows: DraftRow[];
        }>('drafts', examId);
        if (alive && d && d.started_at !== null) {
          const am = (d as { active_ms?: number | null }).active_ms;
          active.current = { base: typeof am === 'number' ? am : null, since: null };
          setMode(d.time_limit_s === null ? 'practice' : 'exam');
          setStartedAt(d.started_at);
          setResponses(problems.map((p) => d.rows.find((r) => r.n === p.n)?.response ?? null));
          setAnsweredAt(problems.map((p) => d.rows.find((r) => r.n === p.n)?.answered_at_ms ?? null));
          setPhase('running');
        }
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [examId]);

  const timed = phase === 'running' && mode === 'exam' && startedAt !== null;

  // Timer tick and the 5- and 1-minute announcements (§9.3 Timer).
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);

  const elapsed = startedAt === null ? 0 : Math.max(0, now - startedAt);
  const remaining = Math.max(0, limitMs - elapsed);

  useEffect(() => {
    if (!timed) return;
    for (const m of [5, 1]) {
      if (remaining <= m * 60_000 && remaining > 0 && !announced.current.has(m)) {
        announced.current.add(m);
        setAnnounce(`${m} ${m === 1 ? 'minute' : 'minutes'} left.`);
      }
    }
    if (remaining === 0 && !announced.current.has(0)) {
      announced.current.add(0);
      setAnnounce("Time's up. Submit your sheet when you're ready.");
    }
  }, [timed, remaining]);

  // Screen Wake Lock while a timed exam runs (§8.9.4), re-acquired when the tab becomes visible.
  useEffect(() => {
    if (!timed) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockLike> } };
    const acquire = () => {
      if (document.visibilityState !== 'visible' || !nav.wakeLock) return;
      nav.wakeLock
        .request('screen')
        .then((w) => {
          wake.current = w;
        })
        .catch(() => undefined);
    };
    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      document.removeEventListener('visibilitychange', acquire);
      void wake.current?.release().catch(() => undefined);
      wake.current = null;
    };
  }, [timed]);

  function saveDraft(rs: (string | null)[], at: (number | null)[], start: number, m: Mode) {
    void local().then((lib) =>
      lib
        ?.saveDraft({
          draft_id: examId,
          kind: 'exam',
          exam_id: examId,
          started_at: start,
          time_limit_s: m === 'exam' ? minutes * 60 : null,
          rows: problems.map((p, i) => ({ n: p.n, response: rs[i] ?? null, answered_at_ms: at[i] ?? null })),
          active_ms: activeNow() ?? undefined,
          updated_at: Date.now(),
        })
        .catch(() => undefined),
    );
  }

  // Count visible time while the sheet runs; on hide, bank it and save the draft so it survives.
  useEffect(() => {
    if (phase !== 'running') return;
    const a = active.current;
    if (document.visibilityState === 'visible' && a.since === null) a.since = performance.now();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        if (a.since === null) a.since = performance.now();
        return;
      }
      if (a.since !== null) {
        if (a.base !== null) a.base += performance.now() - a.since;
        a.since = null;
      }
      if (startedAt !== null) saveDraft(responses, answeredAt, startedAt, mode);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (a.since !== null) {
        if (a.base !== null) a.base += performance.now() - a.since;
        a.since = null;
      }
    };
  }, [phase, responses, answeredAt, startedAt, mode]);

  function start(m: Mode) {
    const t = Date.now();
    active.current = { base: 0, since: document.visibilityState === 'visible' ? performance.now() : null };
    const rs: (string | null)[] = Array(n).fill(null);
    const at: (number | null)[] = Array(n).fill(null);
    announced.current.clear();
    setCleared(null);
    setMode(m);
    setStartedAt(t);
    setNow(t);
    setResponses(rs);
    setAnsweredAt(at);
    setPhase('running');
    setError('');
    // Focus the sheet's heading, not whatever control now sits where *Start* was (UI-A-08).
    requestFocus('sheet-h');
    saveDraft(rs, at, t, m);
  }

  function change(i: number, value: string | null) {
    if (startedAt === null) return;
    const rs = responses.slice();
    const at = answeredAt.slice();
    rs[i] = value;
    at[i] = mode === 'exam' ? Math.max(0, Date.now() - startedAt) : null;
    setResponses(rs);
    setAnsweredAt(at);
    setLastRow(i);
    saveDraft(rs, at, startedAt, mode);
  }

  const answered = responses.filter((r) => r !== null).length;
  const blanks = n - answered;

  function askSubmit(from: 'header' | 'footer') {
    submitFrom.current = from;
    setError('');
    dialogRef.current?.showModal();
    // The safe choice takes focus, so a stray double Enter can't submit (UI-A-08).
    dialogRef.current?.querySelector<HTMLElement>('[data-focus="keep-working"]')?.focus();
  }

  async function submit() {
    // The click on the dialog's *Submit sheet* is the user gesture for the persistence request.
    const persist = persistInGesture();
    dialogRef.current?.close();
    if (startedAt === null) return;
    const from = submitFrom.current;
    setBusy(true);
    const submittedAt = Date.now();
    try {
      const items = problems.map((p, i) => ({ problem_id: p.problem_id, response: responses[i] ?? null }));
      const reply = await grade(items, { reveal: false, examId });
      const byId = new Map(reply.results.map((r) => [r.problem_id, r.correct]));
      const results = problems.map((p) => byId.get(p.problem_id) ?? null);
      // The official score is computed here too; a missing or different server score is an error,
      // never a silent 0 (GRD-A-09).
      const scoreAll = officialScore(contest, results);
      if (reply.results.length !== n || reply.score === undefined || reply.score !== scoreAll) {
        throw new ScoreMismatch();
      }
      // Take as exam: an answer entered or changed after time's up is graded and shown, but it doesn't
      // count toward the official score, as in the real contest (coordinator's decision, GRD-B-07).
      const lim = mode === 'exam' ? limitMs : null;
      const late = problems.map((_, i) => changedAfterTimeUp(answeredAt[i] ?? null, lim));
      const lateRows = problems.filter((_, i) => late[i]).map((p) => p.n);
      const score =
        lateRows.length > 0
          ? officialScore(
              contest,
              results.map((r, i) => (late[i] ? null : r)),
            )
          : scoreAll;
      const total = examTotalMs({ startedAt, submittedAt, limitMs: lim, activeMs: activeNow() });
      const res: SheetResult = {
        v: 1,
        submitted_at: submittedAt,
        mode,
        total_ms: total,
        time_limit_ms: mode === 'exam' ? limitMs : null,
        rows: problems.map((p, i) => ({
          n: p.n,
          response: responses[i] ?? null,
          answered_at_ms: answeredAt[i] ?? null,
        })),
        results,
        score,
        rework: {},
        answers: {},
        ...(lateRows.length > 0 ? { late: lateRows, score_with_late: scoreAll } : {}),
      };
      setResult(res);
      setPhase('submitted');
      setAnnounce(`Sheet graded. Score ${res.score}.`);
      const lib = await local();
      if (lib) {
        await lib.putSetting(resultKey(examId), res).catch(() => undefined);
        await lib.deleteDraft(examId).catch(() => undefined);
        await lib
          .logAttempts(
            problems.map((p, i) => ({
              problemId: p.problem_id,
              response: responses[i] ?? null,
              slot: 'exam' as const,
              // §8.3: a row changed after time's up logs `timeout` (never clean).
              event: examRowEvent(results[i] ?? null, { answeredAtMs: answeredAt[i] ?? null, limitMs: lim }),
              ctx: {
                format,
                source: 'exam_sheet' as const,
                // §8.3: every exam sheet logs exam_total with the wall time from start to submit,
                // untimed practice included (core round-A note).
                timingMode: 'exam_total' as const,
                timeMs: total,
                answeredAtMs: answeredAt[i] ?? null,
              },
            })),
            { releaseId, sessionId: null, persist },
          )
          .catch(() => undefined);
        await lib.examSaved().catch(() => undefined);
      }
      requestAnimationFrame(() => document.getElementById('results-h')?.focus());
    } catch (err) {
      const why =
        err instanceof ApiError
          ? err.message
          : err instanceof ScoreMismatch
            ? "We couldn't score this sheet."
            : 'Something went wrong.';
      // The error appears next to the *Submit sheet* that was used, and focus returns to it (UI-A-12).
      setError(`${why} ${SAVED}`);
      setErrorAt(from);
      requestFocus(`submit-${from}`);
    } finally {
      setBusy(false);
    }
  }

  function jumpToFirstBlank(e: Event) {
    (e.currentTarget as HTMLElement).closest('details')?.removeAttribute('open');
    const i = responses.indexOf(null);
    if (i < 0) return;
    const row = document.getElementById(`row-${problems[i]?.n}`);
    row?.querySelector<HTMLInputElement>('input')?.focus();
  }

  function toIdle() {
    setResult(null);
    setResponses(Array(n).fill(null));
    setAnsweredAt(Array(n).fill(null));
    setLastRow(null);
    setStartedAt(null);
    setError('');
    setPhase('idle');
  }

  /** ⋯ → *Clear the sheet…*: closes the menu and asks first. */
  function askClear() {
    if (overflowRef.current) overflowRef.current.open = false;
    clearRef.current?.showModal();
    clearRef.current?.querySelector<HTMLElement>('[data-focus="keep-answers"]')?.focus();
  }

  async function clearSheet() {
    clearRef.current?.close();
    if (startedAt === null) return;
    setCleared({ mode, startedAt, responses: responses.slice(), answeredAt: answeredAt.slice() });
    toIdle();
    setAnnounce('Sheet cleared.');
    requestFocus('undo-clear');
    const lib = await local();
    await lib?.deleteDraft(examId).catch(() => undefined);
  }

  function undoClear() {
    const c = cleared;
    if (!c) return;
    setCleared(null);
    setMode(c.mode);
    setStartedAt(c.startedAt);
    setNow(Date.now());
    setResponses(c.responses);
    setAnsweredAt(c.answeredAt);
    setPhase('running');
    setAnnounce('Sheet restored.');
    requestFocus('sheet-h');
    saveDraft(c.responses, c.answeredAt, c.startedAt, c.mode);
  }

  /** Results → *Take this exam again*: asks first. */
  function askAgain() {
    againRef.current?.showModal();
    againRef.current?.querySelector<HTMLElement>('[data-focus="keep-results"]')?.focus();
  }

  async function takeAgain() {
    againRef.current?.close();
    const old = result;
    const lib = await local();
    if (lib) {
      // Keep the graded sheet on this device; only the page's current sheet is cleared.
      if (old) await lib.putSetting(`${resultKey(examId)}:${old.submitted_at}`, old).catch(() => undefined);
      await lib.deleteDraft(examId).catch(() => undefined);
      await lib.putSetting(resultKey(examId), null).catch(() => undefined);
    }
    toIdle();
    requestFocus('start-exam');
  }

  function onResultChange(r: SheetResult) {
    setResult(r);
    void local().then((lib) => lib?.putSetting(resultKey(examId), r).catch(() => undefined));
  }

  const live = (
    <p class="visually-hidden" role="status" aria-live="polite" data-testid="sheet-announce">
      {announce}
    </p>
  );

  if (phase === 'submitted' && result) {
    const reworked = Object.keys(result.rework).length > 0;
    return (
      <div class="sheet" key="submitted" ref={rootRef}>
        {live}
        <ResultsView
          examId={examId}
          contest={contest}
          format={format}
          releaseId={releaseId}
          problems={problems}
          result={result}
          solutionTemplates={props.solutionTemplates}
          onChange={onResultChange}
          onRestart={askAgain}
        />
        <dialog ref={againRef} class="sheet-dialog" aria-labelledby="again-h">
          <h2 id="again-h">Take this exam again?</h2>
          <p data-testid="again-text">
            Your score of {result.score}
            {reworked ? ', your reworked answers' : ''}
            {result.mode === 'exam' && result.time_limit_ms !== null ? ' and the pacing chart' : ''} will be
            cleared from this page. The graded sheet stays saved on this device.
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-danger" onClick={takeAgain}>
              Start over
            </button>
            <button
              type="button"
              class="btn btn-primary"
              data-focus="keep-results"
              onClick={() => againRef.current?.close()}
            >
              Keep my results
            </button>
          </div>
        </dialog>
      </div>
    );
  }

  if (phase === 'idle') {
    return (
      <div class="sheet sheet-start" data-testid="sheet-start" key="idle" ref={rootRef}>
        {live}
        {cleared && (
          <div class="notice undo-notice" data-testid="undo-clear">
            <p>
              Sheet cleared
              {cleared.responses.some((r) => r !== null)
                ? ` (${cleared.responses.filter((r) => r !== null).length} answers removed)`
                : ''}
              .
            </p>
            <button type="button" class="btn" data-focus="undo-clear" onClick={undoClear}>
              Undo
            </button>
          </div>
        )}
        <h2>Answer sheet</h2>
        <p>
          {n} rows. Keep your paper or PDF open beside this sheet and enter each answer here. Blanks are
          allowed.
        </p>
        <div class="btn-row">
          <button
            type="button"
            class="btn btn-primary"
            disabled={!ready}
            data-focus="start-exam"
            onClick={() => start('exam')}
          >
            Take as exam ({minutes} minutes)
          </button>
          <button type="button" class="btn" disabled={!ready} onClick={() => start('practice')}>
            Practice untimed
          </button>
        </div>
        <p class="label muted">
          The timer starts when you press Take as exam. Your answers save on this device as you go.
        </p>
      </div>
    );
  }

  return (
    <div class="sheet" data-testid="sheet" key="running" ref={rootRef}>
      {live}
      <h2 id="sheet-h" class="sheet-h" tabIndex={-1} data-focus="sheet-h">
        Answer sheet
      </h2>
      <div class="sheet-header" data-testid="sheet-header">
        <span class="sheet-timer">
          {mode === 'exam' && <span class="visually-hidden">Time left </span>}
          <span data-testid="timer">{mode === 'exam' ? formatClockHms(remaining) : 'Untimed'}</span>
        </span>
        <span class="sheet-count" data-testid="answered-count">
          <span class="visually-hidden">Answered </span>
          {answered}/{n}
          <span class="visually-hidden"> problems</span>
          <span aria-hidden="true"> done</span>
        </span>
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => askSubmit('header')}
          disabled={busy}
          aria-label="Submit sheet"
          data-focus="submit-header"
        >
          <span class="btn-label-long">Submit sheet</span>
          <span class="btn-label-short">Submit</span>
        </button>
        <details class="overflow" ref={overflowRef}>
          <summary aria-label="More sheet actions">⋯</summary>
          <div class="overflow-menu">
            <button type="button" class="link-btn" onClick={jumpToFirstBlank}>
              Jump to first blank
            </button>
            <button type="button" class="link-btn menu-danger" onClick={askClear}>
              Clear the sheet…
            </button>
          </div>
        </details>
      </div>
      {error && errorAt === 'header' && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
      <ol class="sheet-rows" aria-label="Answer sheet rows">
        {problems.map((p, i) => (
          <li key={p.n} id={`row-${p.n}`} class={`sheet-row${lastRow === i ? ' is-last' : ''}`} data-n={p.n}>
            <span class="row-num" aria-hidden="true">
              {p.n}
            </span>
            <AnswerInput
              n={p.n}
              format={format}
              name={`p${p.n}`}
              value={responses[i] ?? null}
              label={`Problem ${p.n}`}
              onChange={(v) => change(i, v)}
            />
          </li>
        ))}
      </ol>
      {error && errorAt === 'footer' && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
      <div class="btn-row">
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => askSubmit('footer')}
          disabled={busy}
          data-focus="submit-footer"
        >
          Submit sheet
        </button>
      </div>
      <dialog ref={dialogRef} class="sheet-dialog" aria-labelledby="submit-h">
        <h2 id="submit-h">Submit your sheet?</h2>
        <p data-testid="confirm-text">
          {answered} answered, {blanks} {blanks === 1 ? 'blank' : 'blanks'}.{' '}
          {blanks > 0 && (contest === 'amc10' || contest === 'amc12') ? 'Each blank scores 1.5. ' : ''}
          Your first submission is your official score.
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" onClick={submit}>
            Submit sheet
          </button>
          <button
            type="button"
            class="btn"
            data-focus="keep-working"
            onClick={() => dialogRef.current?.close()}
          >
            Keep working
          </button>
        </div>
      </dialog>
      <dialog ref={clearRef} class="sheet-dialog" aria-labelledby="clear-h">
        <h2 id="clear-h">
          {answered > 0 ? `Clear ${answered} ${answered === 1 ? 'answer' : 'answers'}?` : 'Clear the sheet?'}
        </h2>
        <p data-testid="clear-text">
          {answered > 0 ? 'Every answer and its entry time will be removed' : 'Nothing is answered yet'}
          {mode === 'exam' ? ', and the timer resets.' : '.'} You can undo it once, right after.
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-danger" onClick={clearSheet}>
            Clear the sheet
          </button>
          <button
            type="button"
            class="btn btn-primary"
            data-focus="keep-answers"
            onClick={() => clearRef.current?.close()}
          >
            Keep my answers
          </button>
        </div>
      </dialog>
    </div>
  );
}
