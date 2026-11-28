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
import type { DraftMerge } from '@trainer/local/concurrent';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import SaveNotice from '../components/SaveNotice';
import { ApiError, grade } from '../lib/api';
import { readRecord, readSettingsByPrefix, storageWorks } from '../lib/idb-read';
import { loadPersistFlag, persistInGesture } from '../lib/persist';
import { enqueue, enqueueDraft, resumeStashed, saveStatus, warmSaver } from '../lib/saver';
import { formatClockHms, isSheetResult } from '../lib/sheet';
import { onTabMessage, tellTabs } from '../lib/tabsync';
import AnswerInput from './AnswerInput';
import ResultsView, { type ReviewApi, type SheetProblem, type SheetResult } from './ResultsView';

interface Props {
  examId: string;
  contest: Contest;
  label: string;
  format: 'mc5' | 'int_0_999';
  minutes: number;
  releaseId: string;
  problems: SheetProblem[];
  solutionTemplates: { aops?: string; live?: string };
  /**
   * M2: the exam has text, so the running sheet is the split-screen mock exam. Given by the SplitExam
   * island (a function prop, never serialized), so the M1 sheet pages don't download the split view.
   */
  split?: SplitHooks;
}

/** What the running split view needs from the sheet (SplitExam renders it). */
export interface SplitApi {
  responses: (string | null)[];
  change: (i: number, v: string | null) => void;
  /** The list's own *Submit sheet* (the header has the other). */
  footer: ComponentChildren;
}

export interface SplitHooks {
  render: (api: SplitApi) => ComponentChildren;
  /** A run is on screen: `fresh` for a new start, else a resumed run (restore its place and flags). */
  onRun: (startedAt: number, fresh: boolean) => void;
  /** *Jump to first blank* in the ⋯ menu. */
  jumpTo: (i: number) => void;
  /** Added to the submit confirmation ("2 flagged for review."). */
  confirmNote: string;
  /** The exam's name in the sticky header while the page head is hidden (EXAM-RA-01). */
  title?: string;
  /** The graded sheet's *Rework mistakes* / *Review skipped problems*: the question view of those rows. */
  renderReview?: (api: ReviewApi) => ComponentChildren;
}

type Mode = 'exam' | 'practice';
type Phase = 'idle' | 'running' | 'submitted';

const resultKey = (examId: string) => `sheet:${examId}`;
const SAVED = 'Your answers are saved on this device.';
/** Shown when another tab of this exam got ahead of this one (TEC-03). */
// Each text is true for the tab that shows it (TA-02, TA-09).
const OTHER_TAB = {
  graded:
    'This exam was graded in another tab. Your answers here are still saved: submit to keep this sheet as a separate copy, or reload to see those results.',
  copy: 'Another tab graded this exam first, so these results are kept as a separate copy on this device.',
  restarted:
    'This exam was restarted in another tab. Your answers here are kept as a separate copy on this device; reload this page to continue the other sheet.',
} as const;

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
  /** Runs of this exam kept aside on this device (TB-08), listed on the start screen. */
  const [others, setOthers] = useState<
    { started_at: number | null; time_limit_s: number | null; rows: DraftRow[] }[]
  >([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const clearRef = useRef<HTMLDialogElement>(null);
  const againRef = useRef<HTMLDialogElement>(null);
  const overflowRef = useRef<HTMLDetailsElement>(null);
  const submitFrom = useRef<'header' | 'footer'>('header');
  // Rows changed in this tab since its draft was last written (merged with other tabs' rows, TEC-03).
  const dirty = useRef(new Set<number>());
  const [otherTab, setOtherTab] = useState<keyof typeof OTHER_TAB | null>(null);
  const [storageOk, setStorageOk] = useState(true);
  const cur = useRef<{ phase: Phase; startedAt: number | null }>({ phase: 'idle', startedAt: null });
  const split = props.split;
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

  cur.current = { phase, startedAt };
  /** Start in split mode: the exam takes the screen (the page head scrolls away under the top bar). */
  const scrollRun = useRef(false);
  useEffect(() => {
    if (!scrollRun.current || phase !== 'running') return;
    scrollRun.current = false;
    rootRef.current?.scrollIntoView({ block: 'start' });
  });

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
    void storageWorks().then((ok) => {
      if (alive) setStorageOk(ok);
    });
    (async () => {
      // Writes this tab could not save before a reload go first, so the restore below sees them.
      await resumeStashed();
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
          split?.onRun(d.started_at, false);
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
      setAnnounce('Time’s up. Submit your sheet when you’re ready.');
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

  /** Whole ms, as the draft schema requires (a fractional value fails validation and the draft write). */
  const activeMsInt = (): number | undefined => {
    const v = activeNow();
    return v === null ? undefined : Math.round(v);
  };

  /** Adopts rows another tab wrote (never this tab's unsaved changes). */
  function adopt(rows: DraftRow[]) {
    const byN = new Map(rows.map((r) => [r.n, r]));
    const keep = (i: number) => dirty.current.has(problems[i]?.n ?? -1);
    const from = (i: number) => byN.get(problems[i]?.n ?? -1);
    setResponses((prev) => prev.map((v, i) => (keep(i) || !from(i) ? v : (from(i)?.response ?? null))));
    setAnsweredAt((prev) =>
      prev.map((v, i) => (keep(i) || !from(i) ? v : (from(i)?.answered_at_ms ?? null))),
    );
  }

  function saveDraft(rs: (string | null)[], at: (number | null)[], start: number, m: Mode) {
    const written = new Map(problems.map((p, i) => [p.n, rs[i] ?? null]));
    void enqueueDraft(
      {
        draft_id: examId,
        kind: 'exam',
        exam_id: examId,
        started_at: start,
        time_limit_s: m === 'exam' ? minutes * 60 : null,
        rows: problems.map((p, i) => ({ n: p.n, response: rs[i] ?? null, answered_at_ms: at[i] ?? null })),
        active_ms: activeMsInt(),
        updated_at: Date.now(),
      },
      dirty.current,
      (merge: DraftMerge) => {
        // Rows written as they are now are no longer dirty; a row changed again since stays dirty.
        for (const n of [...dirty.current]) {
          const i = problems.findIndex((p) => p.n === n);
          if (i >= 0 && written.get(n) === (respRef.current[i] ?? null)) dirty.current.delete(n);
        }
        if (merge.adopted.length > 0) adopt(merge.draft.rows);
        // This tab's run was the older one and went aside; a newer run elsewhere owns the sheet (TA-02).
        if (merge.conflict && merge.mineAside) {
          asideRef.current = true;
          setOtherTab('restarted');
        }
        tellTabs({ kind: 'draft', id: examId });
      },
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

  const respRef = useRef(responses);
  respRef.current = responses;
  const asideRef = useRef(false);
  const atRef = useRef(answeredAt);
  atRef.current = answeredAt;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Another tab of this exam wrote its draft or graded it (TEC-03).
  useEffect(
    () =>
      onTabMessage((msg) => {
        if (msg.id !== examId) return;
        const { phase: ph, startedAt: st } = cur.current;
        if (msg.kind === 'sheet' && ph === 'running' && st !== null) {
          setOtherTab('graded');
          // The other tab's submit removed the shared draft: write this tab's rows back, so they are
          // still saved here (TA-09).
          dirty.current = new Set(problems.map((p) => p.n));
          saveDraft(respRef.current, atRef.current, st, modeRef.current);
          return;
        }
        if (msg.kind !== 'draft' || ph !== 'running') return;
        void readRecord<{ started_at: number | null; rows: DraftRow[] }>('drafts', examId).then((d) => {
          if (!d || cur.current.phase !== 'running') return;
          // The slot holds another run: a newer one started elsewhere (an older one is never put there).
          // Write this run aside now, so the "kept as a separate copy" notice only appears once the copy
          // really exists (TB-01b): it is set by saveDraft's result (mineAside).
          if (d.started_at !== st && (d.started_at ?? 0) > (st ?? 0)) {
            if (asideRef.current || st === null) return;
            asideRef.current = true;
            dirty.current = new Set(problems.map((p) => p.n));
            saveDraft(respRef.current, atRef.current, st, modeRef.current);
          } else adopt(d.rows);
        });
      }),
    [examId],
  );

  // The start screen lists the runs kept aside (two tabs, a restart elsewhere), so "kept as a separate
  // copy" means the student can get it back (TB-08). Read only when storage works and idle.
  useEffect(() => {
    if (phase !== 'idle' || !ready || !storageOk) return;
    let alive = true;
    // A dependency-free read, so the storage chunk isn't loaded at page load (§10.4 JS budget).
    void readSettingsByPrefix<(typeof others)[number] | null>(`run:${examId}:`).then((recs) => {
      if (!alive) return;
      const runs = recs
        .map((r) => r.value)
        .filter((v): v is (typeof others)[number] => v !== null && typeof v === 'object')
        .sort((a, b) => (b.started_at ?? 0) - (a.started_at ?? 0));
      setOthers(runs);
    });
    return () => {
      alive = false;
    };
  }, [phase, ready, storageOk, examId]);

  const runKey = (st: number | null) => `run:${examId}:${st ?? 0}`;

  /** Continues a run kept aside: it becomes this page's sheet (and, if newer, the exam's draft). */
  function resumeRun(r: (typeof others)[number]) {
    if (r.started_at === null) return;
    const rs = problems.map((p) => r.rows.find((x) => x.n === p.n)?.response ?? null);
    const at = problems.map((p) => r.rows.find((x) => x.n === p.n)?.answered_at_ms ?? null);
    const m: Mode = r.time_limit_s === null ? 'practice' : 'exam';
    active.current = { base: null, since: null };
    asideRef.current = false;
    setMode(m);
    setStartedAt(r.started_at);
    setNow(Date.now());
    setResponses(rs);
    setAnsweredAt(at);
    dirty.current = new Set(problems.map((p) => p.n));
    setOtherTab(null);
    split?.onRun(r.started_at, false);
    setPhase('running');
    requestFocus('sheet-h');
    void enqueue({ op: 'setting', key: runKey(r.started_at), value: null });
    setOthers((o) => o.filter((x) => x !== r));
    saveDraft(rs, at, r.started_at, m);
  }

  function discardRun(r: (typeof others)[number]) {
    void enqueue({ op: 'setting', key: runKey(r.started_at), value: null });
    setOthers((o) => o.filter((x) => x !== r));
    requestFocus('start-exam');
  }

  function start(m: Mode) {
    warmSaver();
    asideRef.current = false;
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
    dirty.current = new Set(problems.map((p) => p.n));
    setOtherTab(null);
    if (split) {
      scrollRun.current = true;
      split.onRun(t, true);
    }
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
    const pn = problems[i]?.n;
    if (pn !== undefined) dirty.current.add(pn);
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
      // Queued in order; nothing is dropped if storage can't be reached yet (TEC-01, TEC-02).
      // The graded sheet and this run's draft delete are one unit in one transaction (TB-02): if the
      // sheet can't be stored, the draft stays. Only this run's draft is deleted (TB-01). Other tabs are
      // told afterwards, so a tab that writes its rows back keeps them (TA-09).
      void enqueue(
        { op: 'submitSheet', key: resultKey(examId), value: res, draftId: examId, startedAt },
        {
          done: (target) => {
            if (target !== resultKey(examId)) setOtherTab('copy');
            tellTabs({ kind: 'sheet', id: examId });
          },
        },
      );
      void enqueue(
        {
          op: 'log',
          releaseId,
          sessionId: null,
          items: problems.map((p, i) => ({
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
        },
        { persist },
      );
      void enqueue({ op: 'examSaved' });
      requestAnimationFrame(() => {
        // Scrolled to the top explicitly: a heading that is "in view" but under the sticky top bar
        // would otherwise leave the results' first lines behind the bar.
        const h = document.getElementById('results-h');
        h?.focus({ preventScroll: true });
        h?.scrollIntoView({ block: 'start' });
      });
    } catch (err) {
      const why =
        err instanceof ApiError
          ? err.message
          : err instanceof ScoreMismatch
            ? 'We couldn’t score this sheet.'
            : 'Something went wrong.';
      // The error appears next to the *Submit sheet* that was used, and focus returns to it (UI-A-12).
      // "Saved" only when it is true (TB-07); otherwise the save notice says what is wrong.
      const st = saveStatus();
      setError(st.problem === null && st.pending === 0 ? `${why} ${SAVED}` : why);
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
    if (split) {
      split.jumpTo(i);
      requestFocus('sheet-h');
      return;
    }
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
    // Only this run (TB-01).
    void enqueue({ op: 'deleteDraft', id: examId, startedAt });
  }

  /**
   * Undo restores only what the clear removed (TB-05): when another tab of the same run has written rows
   * since, those rows are kept, and only rows still empty there come back from the cleared copy.
   */
  async function undoClear() {
    const c = cleared;
    if (!c) return;
    setCleared(null);
    const stored = await readRecord<{ started_at: number | null; rows: DraftRow[] }>('drafts', examId);
    const rs = c.responses.slice();
    const at = c.answeredAt.slice();
    const d = new Set<number>();
    const sameRun = stored && stored.started_at === c.startedAt;
    problems.forEach((p, i) => {
      const s = sameRun ? stored.rows.find((r) => r.n === p.n) : undefined;
      if (s && s.response !== null) {
        rs[i] = s.response;
        at[i] = s.answered_at_ms;
      } else if (rs[i] !== null) d.add(p.n);
    });
    if (!sameRun) for (const p of problems) d.add(p.n);
    setMode(c.mode);
    setStartedAt(c.startedAt);
    setNow(Date.now());
    setResponses(rs);
    setAnsweredAt(at);
    dirty.current = d;
    setPhase('running');
    setAnnounce('Sheet restored.');
    requestFocus('sheet-h');
    saveDraft(rs, at, c.startedAt, c.mode);
  }

  /** Results → *Take this exam again*: asks first. */
  function askAgain() {
    againRef.current?.showModal();
    againRef.current?.querySelector<HTMLElement>('[data-focus="keep-results"]')?.focus();
  }

  async function takeAgain() {
    againRef.current?.close();
    const old = result;
    // Keep the graded sheet on this device; only the page's current sheet is cleared.
    if (old) void enqueue({ op: 'setting', key: `${resultKey(examId)}:${old.submitted_at}`, value: old });
    // No draft delete here: this run's draft went with the submit, and any draft now in the slot is
    // another run's (TB-01c).
    // Never a plain null: a graded sheet another tab put in the slot is kept as a copy first (TA-01).
    // Waited for (as before the queue), so the copy is stored before the page shows the fresh sheet; a
    // failed write still lets the page move on (the queue keeps it and SaveNotice says so).
    await enqueue({ op: 'clearSheet', key: resultKey(examId) });
    setOtherTab(null);
    toIdle();
    requestFocus('start-exam');
  }

  function onResultChange(r: SheetResult) {
    setResult(r);
    void enqueue({ op: 'sheet', key: resultKey(examId), value: r });
  }

  // One wrapper, so the graded layout can place the notices as one block (visual spec §4.3).
  const live = (
    <div class="sheet-live">
      <p class="visually-hidden" role="status" aria-live="polite" data-testid="sheet-announce">
        {announce}
      </p>
      <SaveNotice />
      {otherTab && (
        <p class="notice notice-save" data-testid="other-tab">
          {OTHER_TAB[otherTab]}
        </p>
      )}
    </div>
  );
  const hours = minutes >= 120 && minutes % 60 === 0;
  const duration = hours ? `${minutes / 60} hours` : `${minutes} minutes`;
  // CP-05: AMC 8 has no blank credit (packages/core scoring), AIME is 1 per correct.
  const scoring =
    contest === 'aime'
      ? '1 per correct'
      : contest === 'amc8'
        ? '1 per correct, no penalty for guessing'
        : '6 per correct, 1.5 per blank';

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
          review={split?.renderReview}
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
              class="btn"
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
        {/* The start card (visual spec §4.3): what the exam is, then the two ways to start. */}
        <section class="card start-card" aria-labelledby="start-h">
          <h2 id="start-h" class="t-h3 sheet-h">
            Take this exam
          </h2>
          <p class="start-meta">
            {duration} · {n} problems · {scoring}
          </p>
          <div class="btn-row">
            <button
              type="button"
              class="btn btn-primary"
              disabled={!ready}
              data-focus="start-exam"
              onClick={() => start('exam')}
            >
              Start timed exam
            </button>
            <button type="button" class="btn" disabled={!ready} onClick={() => start('practice')}>
              Fill in untimed
            </button>
          </div>
          <p class="label start-note" data-testid="save-promise">
            {`${split ? 'The questions show one at a time once you start. ' : 'Keep your paper or PDF open beside this sheet. '}${
              storageOk
                ? 'The timer starts when you press Start timed exam, and your answers save on this device as you go.'
                : 'The timer starts when you press Start timed exam. This browser isn’t letting the site store data, so your answers are kept only while this page stays open.'
            }`}
          </p>
        </section>
        {others.length > 0 && (
          <section class="other-runs" aria-labelledby="other-runs-h" data-testid="other-runs">
            <h3 id="other-runs-h">Other runs on this device</h3>
            <ul class="rule-list">
              {others.map((r) => {
                const k = r.rows.filter((x) => x.response !== null).length;
                return (
                  <li key={r.started_at ?? 0} class="other-run">
                    <span>
                      Started {r.started_at === null ? 'earlier' : new Date(r.started_at).toLocaleString()} ·{' '}
                      {k} {k === 1 ? 'answer' : 'answers'}
                      {r.time_limit_s === null ? ' · untimed' : ' · timed'}
                    </span>
                    <span class="btn-row">
                      <button type="button" class="btn" onClick={() => resumeRun(r)}>
                        Continue this run
                      </button>
                      <button type="button" class="btn btn-danger" onClick={() => discardRun(r)}>
                        Delete it
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const header = (
    <div class="sheet-header" data-testid="sheet-header">
      <span class="sheet-timer">
        {mode === 'exam' && <span class="visually-hidden">Time left </span>}
        <span data-testid="timer">{mode === 'exam' ? formatClockHms(remaining) : 'Untimed'}</span>
      </span>
      {split?.title && (
        <span class="sheet-title" aria-hidden="true">
          {split.title}
        </span>
      )}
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
  );
  const headerError = error && errorAt === 'header' && (
    <p class="field-error" role="alert">
      {error}
    </p>
  );
  // The split exam's list has one Submit, in the header (CMP-RA-04): its foot offers the first blank instead.
  const firstBlank = responses.indexOf(null);
  const footer = split ? (
    <>
      {error && errorAt === 'footer' && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
      {firstBlank >= 0 && (
        <div class="btn-row">
          <button type="button" class="btn-tertiary rail-first-blank" onClick={jumpToFirstBlank}>
            Go to first blank (question {problems[firstBlank]?.n})
          </button>
        </div>
      )}
    </>
  ) : (
    <>
      {error && errorAt === 'footer' && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
      <div class="btn-row">
        <button
          type="button"
          class={split ? 'btn' : 'btn btn-primary'}
          onClick={() => askSubmit('footer')}
          disabled={busy}
          data-focus="submit-footer"
        >
          Submit sheet
        </button>
      </div>
    </>
  );
  const dialogs = (
    <>
      <dialog ref={dialogRef} class="sheet-dialog" aria-labelledby="submit-h">
        <h2 id="submit-h">Submit your sheet?</h2>
        <p data-testid="confirm-text">
          {answered} answered, {blanks} {blanks === 1 ? 'blank' : 'blanks'}. {split?.confirmNote ?? ''}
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
            class="btn"
            data-focus="keep-answers"
            onClick={() => clearRef.current?.close()}
          >
            Keep my answers
          </button>
        </div>
      </dialog>
    </>
  );

  if (split) {
    return (
      <div class="sheet split-exam" data-testid="split-exam" key="running-split" ref={rootRef}>
        {live}
        <h2 id="sheet-h" class="visually-hidden">
          Mock exam
        </h2>
        {header}
        {headerError}
        {split.render({ responses, change, footer })}
        {dialogs}
      </div>
    );
  }

  return (
    <div class="sheet sheet-card" data-testid="sheet" key="running" ref={rootRef}>
      {live}
      <h2 id="sheet-h" class="sheet-h" tabIndex={-1} data-focus="sheet-h">
        Answer sheet
      </h2>
      {header}
      {headerError}
      <ol class={`sheet-rows sheet-rows-${format === 'mc5' ? 'mc5' : 'int'}`} aria-label="Answer sheet rows">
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
      {footer}
      {dialogs}
    </div>
  );
}
