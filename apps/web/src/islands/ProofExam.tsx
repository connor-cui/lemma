// ProofExam (M2 CONTRACTS "Proof exams"): USAMO, USAJMO and IMO as two days of three problems, 4.5 hours
// per day. The same split screen as the AMC/AIME mock exam: one problem at a time on the left (← →,
// arrow keys), and on the right a stationary list of the day's problems with self-assessment chips
// (Not tried / Idea / Solved / Written up) instead of answers. Nothing is graded: proof problems have no
// key. After Day 2 a summary lists every self-assessment with "Solution on AoPS ↗".
//
// State is kept on this device through the saver (settings `proof-exam:<exam_id>`), so a reload resumes
// the day where it was; every self-assessment is also written to `assess:<problem_id>`, the key the
// problem page and the shuffler read.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import ExternalLink from '../components/ExternalLink';
import SaveNotice from '../components/SaveNotice';
import { solutionLinkText } from '../lib/formats';
import { readRecord } from '../lib/idb-read';
import { loadPersistFlag } from '../lib/persist';
import { enqueue, resumeStashed, warmSaver } from '../lib/saver';
import { formatClockHms } from '../lib/sheet';
import { isTextField } from '../lib/textfield';
import SelfAssess, { ASSESS, type Assess, assessKey, isAssess } from './SelfAssess';

interface Props {
  examId: string;
  label: string;
  problems: { problem_id: string; n: number; source_url: string }[];
  minutesPerDay: number;
  perDay: number;
  children?: ComponentChildren;
}

type Phase = 'idle' | 'running' | 'between' | 'done';

interface ProofState {
  v: 1;
  mode: 'exam' | 'practice';
  phase: Phase;
  day: 1 | 2;
  started: (number | null)[];
  ended: (number | null)[];
  assess: Record<string, Assess>;
  cur: number;
}

const FRESH: ProofState = {
  v: 1,
  mode: 'exam',
  phase: 'idle',
  day: 1,
  started: [null, null],
  ended: [null, null],
  assess: {},
  cur: 0,
};

function valid(v: unknown): v is ProofState {
  if (!v || typeof v !== 'object') return false;
  const s = v as ProofState;
  return (
    s.v === 1 &&
    ['idle', 'running', 'between', 'done'].includes(s.phase) &&
    (s.day === 1 || s.day === 2) &&
    Array.isArray(s.started) &&
    typeof s.assess === 'object'
  );
}

export default function ProofExam({ examId, label, problems, minutesPerDay, perDay, children }: Props) {
  const key = `proof-exam:${examId}`;
  const [st, setSt] = useState<ProofState>(FRESH);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [announce, setAnnounce] = useState('');
  const endRef = useRef<HTMLDialogElement>(null);
  const againRef = useRef<HTMLDialogElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const qsRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  const announced = useRef(new Set<string>());
  const limitMs = minutesPerDay * 60_000;

  const dayProblems = problems.filter((p) => Math.ceil(p.n / perDay) === st.day);
  const curP = dayProblems[Math.min(st.cur, dayProblems.length - 1)];

  useEffect(() => {
    void loadPersistFlag();
    let alive = true;
    void resumeStashed()
      .then(() => readRecord<{ value: unknown }>('settings', key))
      .then((rec) => {
        if (!alive) return;
        if (valid(rec?.value)) setSt(rec.value);
        setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    if (st.phase !== 'running') return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [st.phase]);

  const started = st.started[st.day - 1] ?? null;
  const remaining = started === null ? limitMs : Math.max(0, limitMs - (now - started));
  const timed = st.phase === 'running' && st.mode === 'exam';

  useEffect(() => {
    if (!timed) return;
    for (const m of [30, 5]) {
      const k = `${st.day}:${m}`;
      if (remaining <= m * 60_000 && remaining > 0 && !announced.current.has(k)) {
        announced.current.add(k);
        setAnnounce(`${m} minutes left in Day ${st.day}.`);
      }
    }
    const k0 = `${st.day}:0`;
    if (remaining === 0 && !announced.current.has(k0)) {
      announced.current.add(k0);
      setAnnounce(`Time's up for Day ${st.day}. End the day when you're ready.`);
    }
  }, [timed, remaining, st.day]);

  useEffect(() => {
    const k = focusNext.current;
    if (!k) return;
    focusNext.current = null;
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>(`[data-focus="${k}"]`)?.focus({ preventScroll: true }),
    );
  });

  function save(next: ProofState) {
    setSt(next);
    void enqueue({ op: 'setting', key, value: next });
  }

  // One problem shown at a time.
  useLayoutEffect(() => {
    const root = qsRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLElement>('.q-panel'))
      el.hidden = Number(el.dataset.q) !== curP?.n;
  });

  function startDay(mode: ProofState['mode'] = st.mode) {
    warmSaver();
    const t = Date.now();
    const s2 = st.started.slice();
    s2[st.day - 1] = t;
    setNow(t);
    save({ ...st, mode, phase: 'running', started: s2, cur: 0 });
    focusNext.current = 'q-h';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'start' })),
    );
  }

  function endDay() {
    endRef.current?.close();
    const e2 = st.ended.slice();
    e2[st.day - 1] = Date.now();
    if (st.day === 1) {
      save({ ...st, phase: 'between', ended: e2, day: 2, cur: 0 });
      setAnnounce('Day 1 ended.');
      focusNext.current = 'start-day';
    } else {
      save({ ...st, phase: 'done', ended: e2 });
      setAnnounce('Exam ended.');
      focusNext.current = 'summary-h';
    }
  }

  function assess(n: number, problemId: string, v: Assess) {
    const next = { ...st, assess: { ...st.assess, [String(n)]: v } };
    save(next);
    void enqueue({ op: 'setting', key: assessKey(problemId), value: v });
  }

  function go(i: number) {
    if (i < 0 || i >= dayProblems.length || i === st.cur) return;
    const a = document.activeElement;
    const inPanel = a instanceof HTMLElement && qsRef.current?.contains(a);
    save({ ...st, cur: i });
    if (inPanel) focusNext.current = 'q-h';
    // On desktop the question pane scrolls by itself: each problem starts at its top.
    requestAnimationFrame(() => {
      const pane = qsRef.current?.closest<HTMLElement>('.split-q');
      if (pane && getComputedStyle(pane).overflowY === 'auto') pane.scrollTop = 0;
    });
  }

  const live = useRef({ go, st });
  live.current = { go, st };
  useEffect(() => {
    if (st.phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const t = e.target as HTMLElement | null;
      const scoped = !t || t === document.body || t.id === 'main' || rootRef.current?.contains(t);
      if (!scoped || isTextField(t) || document.querySelector('dialog[open]')) return;
      // Radios (the chips) keep ↑ ↓; ← → move between problems.
      e.preventDefault();
      live.current.go(live.current.st.cur + (e.key === 'ArrowLeft' ? -1 : 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [st.phase]);

  function again() {
    againRef.current?.close();
    announced.current.clear();
    save({ ...FRESH });
    focusNext.current = 'start-day';
  }

  const hours =
    minutesPerDay % 60 === 0 ? `${minutesPerDay / 60} hours` : `${(minutesPerDay / 60).toFixed(1)} hours`;
  const liveRegion = (
    <>
      <p class="visually-hidden" role="status" aria-live="polite" data-testid="sheet-announce">
        {announce}
      </p>
      <SaveNotice />
    </>
  );
  const assessOf = (n: number): Assess => {
    const v = st.assess[String(n)];
    return isAssess(v) ? v : 'none';
  };

  if (st.phase === 'done') {
    const counts = ASSESS.map((a) => ({ ...a, k: problems.filter((p) => assessOf(p.n) === a.v).length }));
    return (
      <div class="sheet proof-exam" data-testid="proof-summary" ref={rootRef}>
        {liveRegion}
        <section class="card proof-summary" aria-labelledby="summary-h">
          <h2 id="summary-h" tabIndex={-1} data-focus="summary-h" class="t-h3">
            Your self-assessment
          </h2>
          <p class="t-small" data-testid="assess-counts">
            {counts
              .filter((c) => c.k > 0)
              .map((c) => `${c.label} ${c.k}`)
              .join(' · ')}
          </p>
          <ol class="proof-summary-rows">
            {problems.map((p) => (
              <li key={p.n} class="proof-summary-row" data-testid={`summary-row-${p.n}`}>
                <span class="proof-summary-n">Problem {p.n}</span>
                <span class="proof-summary-v">{ASSESS.find((a) => a.v === assessOf(p.n))?.label}</span>
                <ExternalLink href={p.source_url} class="ext btn-tertiary">
                  {solutionLinkText(p.source_url)} <span aria-hidden="true">↗</span>
                </ExternalLink>
              </li>
            ))}
          </ol>
          <div class="btn-row">
            <a class="btn" href={`/p/${problems[0]?.problem_id ?? ''}`}>
              Open the problems
            </a>
            <button type="button" class="btn-tertiary" onClick={() => againRef.current?.showModal()}>
              Take this exam again
            </button>
          </div>
        </section>
        <dialog ref={againRef} class="sheet-dialog" aria-labelledby="again-h">
          <h2 id="again-h">Take this exam again?</h2>
          <p>Your self-assessment of this sitting will be cleared from this page.</p>
          <div class="btn-row">
            <button type="button" class="btn btn-danger" onClick={again}>
              Start over
            </button>
            <button type="button" class="btn" onClick={() => againRef.current?.close()}>
              Keep it
            </button>
          </div>
        </dialog>
      </div>
    );
  }

  if (st.phase === 'idle' || st.phase === 'between') {
    return (
      <div class="sheet sheet-start" data-testid="sheet-start" ref={rootRef}>
        {liveRegion}
        <section class="card start-card" aria-labelledby="start-h">
          <h2 id="start-h" class="t-h3 sheet-h">
            {st.phase === 'between' ? 'Day 2' : `Take ${label}`}
          </h2>
          <p class="start-meta">
            {st.phase === 'between'
              ? `${perDay} problems · ${hours}`
              : `Two days · ${perDay} problems and ${hours} each · self-assessed`}
          </p>
          <div class="btn-row">
            <button
              type="button"
              class="btn btn-primary"
              disabled={!ready}
              data-focus="start-day"
              onClick={() => startDay(st.phase === 'between' ? st.mode : 'exam')}
            >
              {st.phase === 'between' ? 'Start Day 2' : 'Start Day 1'}
            </button>
            {st.phase === 'idle' && (
              <button type="button" class="btn" disabled={!ready} onClick={() => startDay('practice')}>
                Work untimed
              </button>
            )}
          </div>
          <p class="label start-note">
            Proof problems have no answer key. Write your solutions on paper, mark how far you got on each
            problem, and compare with the solutions on the AoPS Wiki afterwards.
          </p>
        </section>
      </div>
    );
  }

  const done = dayProblems.filter((p) => assessOf(p.n) !== 'none').length;
  return (
    <div class="sheet split-exam proof-exam" data-testid="split-exam" ref={rootRef}>
      {liveRegion}
      <div class="sheet-header" data-testid="sheet-header">
        <span class="sheet-timer">
          <span class="proof-day">Day {st.day}</span>
          {' · '}
          {st.mode === 'exam' && <span class="visually-hidden">Time left </span>}
          <span data-testid="timer">{st.mode === 'exam' ? formatClockHms(remaining) : 'Untimed'}</span>
        </span>
        <span class="sheet-count" data-testid="answered-count">
          {done}/{dayProblems.length} marked
        </span>
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => endRef.current?.showModal()}
          data-testid="end-day"
        >
          End Day {st.day}
        </button>
      </div>
      <div class="split-body">
        <section class="split-q" aria-labelledby="q-h" data-testid="split-question">
          <p class="q-label t-small" data-testid="q-label">
            {label} #{curP?.n}
          </p>
          <div class="q-head">
            <button
              type="button"
              class="btn q-arrow"
              onClick={() => go(st.cur - 1)}
              disabled={st.cur === 0}
              data-testid="q-prev"
            >
              <span aria-hidden="true">←</span>
              <span class="visually-hidden">Previous problem</span>
            </button>
            <h3 id="q-h" class="q-title" tabIndex={-1} ref={headRef} data-focus="q-h" data-testid="q-title">
              Problem {curP?.n} <span class="q-of">· Day {st.day}</span>
            </h3>
            <button
              type="button"
              class="btn q-arrow"
              onClick={() => go(st.cur + 1)}
              disabled={st.cur >= dayProblems.length - 1}
              data-testid="q-next"
            >
              <span aria-hidden="true">→</span>
              <span class="visually-hidden">Next problem</span>
            </button>
          </div>
          <div class="split-qs" ref={qsRef}>
            {children}
          </div>
          {curP && (
            <div class="q-foot proof-assess">
              <SelfAssess
                problemId={curP.problem_id}
                name={`q-assess-${curP.n}`}
                value={assessOf(curP.n)}
                onChange={(v) => assess(curP.n, curP.problem_id, v)}
              />
            </div>
          )}
        </section>
        <aside class="split-rail" aria-label={`Day ${st.day} problems`} data-testid="answer-list">
          <p class="rail-summary t-small">
            Day {st.day}: {done} of {dayProblems.length} marked
          </p>
          <ol class="rail-rows rail-proof">
            {dayProblems.map((p, i) => (
              <li
                key={p.n}
                class={`rail-row proof-row${i === st.cur ? ' is-current' : ''}${assessOf(p.n) === 'none' ? ' is-blank' : ''}`}
                data-row-n={p.n}
                data-testid={`rail-row-${p.n}`}
              >
                <button
                  type="button"
                  class="rail-num"
                  onClick={() => go(i)}
                  aria-current={i === st.cur ? 'true' : undefined}
                  aria-label={`P${p.n}, go to problem ${p.n}`}
                >
                  P{p.n}
                </button>
                <SelfAssess
                  problemId={p.problem_id}
                  name={`rail-assess-${p.n}`}
                  label={`Problem ${p.n}: how far did you get?`}
                  value={assessOf(p.n)}
                  onChange={(v) => assess(p.n, p.problem_id, v)}
                  compact
                />
              </li>
            ))}
          </ol>
        </aside>
        <div class="split-bar" data-testid="split-bar">
          <button type="button" class="btn split-prev" onClick={() => go(st.cur - 1)} disabled={st.cur === 0}>
            <span aria-hidden="true">← </span>Prev
          </button>
          <span class="split-chip t-small" data-testid="split-chip">
            P{curP?.n} · {st.cur + 1} of {dayProblems.length}
          </span>
          <button
            type="button"
            class="btn split-next"
            onClick={() => go(st.cur + 1)}
            disabled={st.cur >= dayProblems.length - 1}
          >
            Next<span aria-hidden="true"> →</span>
          </button>
        </div>
      </div>
      <dialog ref={endRef} class="sheet-dialog" aria-labelledby="end-h">
        <h2 id="end-h">End Day {st.day}?</h2>
        <p>
          {done} of {dayProblems.length} problems marked.{' '}
          {st.day === 1
            ? 'Day 2 starts when you press Start Day 2.'
            : 'Then you see your summary and the solutions.'}
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" onClick={endDay} data-testid="confirm-end">
            End Day {st.day}
          </button>
          <button type="button" class="btn" onClick={() => endRef.current?.close()}>
            Keep working
          </button>
        </div>
      </dialog>
    </div>
  );
}
