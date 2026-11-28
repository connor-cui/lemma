// Minis at /mini (lib/mini.ts): five problems against the clock, one from each fifth of a real exam.
// "Today's mini" is the same five for everyone at a level, started, timed and graded by the Worker
// (/api/mini/*), and ranked on a leaderboard under an optional nickname; a practice mini is a random
// five, graded by /api/grade and never ranked. The problems come from their own pages (/p/<id>), as in
// the shuffler and the diagnostic. Every answer is also logged as an attempt on this device, so minis
// fill in the problem map. The run in progress is kept in localStorage, so a reload resumes it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import Glyph from '../components/Glyph';
import { aimeInput } from '../lib/diag-store';
import { readMarks } from '../lib/marks';
import {
  type BoardRow,
  fmtDuration,
  LEVEL_INFO,
  MINI_LEVELS,
  MINI_N,
  type MiniLevel,
  type MiniPool,
  miniDay,
  nicknameProblem,
  practicePick,
} from '../lib/mini';
import { fetchProblemPage, type Loaded } from '../lib/page-lift';
import { CONTEST_LABEL, variantLabel } from '../lib/routes';
import { enqueue } from '../lib/saver';
import { onZoomClick } from '../lib/zoom';

interface Props {
  releaseId: string;
}

type Mode = 'daily' | 'practice';

interface Run {
  mode: Mode;
  level: MiniLevel;
  ids: string[];
  /** Today's mini only: the server's run id and day. */
  runId?: string;
  day: string;
  /** Local clock at start (the server's start, shifted to this device's clock). */
  startedAt: number;
  limitS: number;
  answers: (string | null)[];
}

interface Result {
  mode: Mode;
  level: MiniLevel;
  day: string;
  ids: string[];
  correct: boolean[];
  score: number;
  ms: number;
  ranked: boolean;
  reason: string | null;
  rank: number | null;
  nickname: string | null;
}

const RUN_KEY = 'lemma:mini-run';
const NICK_KEY = 'lemma:mini-nick';
const LEVEL_KEY = 'lemma:mini-level';
const todayKey = (day: string, level: MiniLevel) => `lemma:mini-today:${day}:${level}`;

function load<T>(k: string): T | null {
  try {
    const s = localStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

function store(k: string, v: unknown): void {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // Storage full or blocked: the run still works, it just won't survive a reload.
  }
}

/** "2023 AMC 10A #5" from a problem id. */
function labelOf(id: string): string {
  const m = /^([a-z0-9]+)-(\d{4})([a-z]*)-(\d+)$/.exec(id);
  if (!m) return id;
  const [, c = '', y = '', v = '', n = ''] = m;
  const base = CONTEST_LABEL[c as keyof typeof CONTEST_LABEL] ?? c.toUpperCase();
  const vl = variantLabel(c, v);
  const exam =
    vl === ''
      ? `${y} ${base}`
      : c === 'aime' || vl.startsWith('Fall')
        ? `${y} ${base} ${vl}`
        : `${y} ${base}${vl}`;
  return `${exam} #${n}`;
}

const REASON: Record<string, string> = {
  'no nickname': 'Not on the leaderboard: add a nickname above to be ranked next time.',
  nickname: 'Not on the leaderboard: that nickname can’t be used. Pick another one next time.',
  'over time': 'Not on the leaderboard: it was submitted after the time ran out.',
  'already on the board': 'Not ranked again: that nickname is already on today’s board for this level.',
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!res.ok) {
    let msg = '';
    try {
      msg = ((await res.json()) as { error?: string }).error ?? '';
    } catch {
      // not JSON
    }
    throw new Error(
      res.status === 429 ? 'Too many requests. Wait a minute and try again.' : msg || `Error ${res.status}`,
    );
  }
  return (await res.json()) as T;
}

function Board({ level, mine, refresh }: { level: MiniLevel; mine: string; refresh: number }) {
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [count, setCount] = useState(0);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    setRows(null);
    setErr(false);
    fetch(`/api/mini/board?level=${level}`, { cache: 'no-store' })
      .then((r) =>
        r.ok ? (r.json() as Promise<{ top: BoardRow[]; count: number }>) : Promise.reject(new Error()),
      )
      .then((d) => {
        if (!live) return;
        setRows(d.top);
        setCount(d.count);
      })
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [level, refresh]);
  const me = mine.trim().toLowerCase();
  return (
    <section class="mini-board" aria-labelledby="mini-board-h" data-testid="mini-board">
      <h2 id="mini-board-h" class="t-h3">
        Today’s leaderboard · {LEVEL_INFO[level].label}
      </h2>
      {err && <p class="t-small muted">The leaderboard couldn’t load. Try again in a moment.</p>}
      {!err && rows === null && <p class="t-small muted">Loading…</p>}
      {!err && rows !== null && rows.length === 0 && (
        <p class="t-small muted">Nobody is on today’s board yet. Be the first.</p>
      )}
      {!err && rows !== null && rows.length > 0 && (
        <>
          <table class="mini-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Name</th>
                <th scope="col">Score</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={`${r.nickname}-${i}`}
                  class={me && r.nickname.toLowerCase() === me ? 'is-me' : undefined}
                >
                  <td>{i + 1}</td>
                  <td>{r.nickname}</td>
                  <td>
                    {r.score}/{MINI_N}
                  </td>
                  <td>{fmtDuration(r.ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p class="t-small muted">
            {count.toLocaleString('en-US')} on today’s board. Most correct first, then fastest. Resets at
            midnight Eastern.
          </p>
        </>
      )}
    </section>
  );
}

export default function Mini({ releaseId }: Props) {
  const [level, setLevel] = useState<MiniLevel>('amc10');
  const [nick, setNick] = useState('');
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [pages, setPages] = useState<Record<string, Loaded>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now());
  const [confirming, setConfirming] = useState(false);
  const [raw, setRaw] = useState<Record<number, string>>({});
  const [boardTick, setBoardTick] = useState(0);
  const [ready, setReady] = useState(false);
  const submitting = useRef(false);
  const day = miniDay(new Date(now));

  // Restore: the level and nickname last used, and a run in progress.
  useEffect(() => {
    const l = load<string>(LEVEL_KEY);
    if (l && (MINI_LEVELS as readonly string[]).includes(l)) setLevel(l as MiniLevel);
    setNick(load<string>(NICK_KEY) ?? '');
    const r = load<Run>(RUN_KEY);
    if (r && Array.isArray(r.ids) && r.ids.length === MINI_N) setRun(r);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) store(LEVEL_KEY, level);
  }, [level, ready]);

  // The problems of the run, fetched together.
  useEffect(() => {
    if (!run) return;
    let live = true;
    for (const id of run.ids) {
      if (pages[id]) continue;
      void fetchProblemPage(id).then((p) => live && setPages((m) => ({ ...m, [id]: p })));
    }
    return () => {
      live = false;
    };
  }, [run?.ids.join(',')]);

  // The clock: ticks while a run is open, and submits what's there when the time is up.
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [run !== null]);
  const left = run ? run.startedAt + run.limitS * 1000 - now : 0;
  useEffect(() => {
    if (run && left <= 0 && !submitting.current) void finish(run);
  }, [run !== null && left <= 0]);

  const todays = useMemo(() => load<Result>(todayKey(day, level)), [day, level, result]);
  const nickErr = nicknameProblem(nick);

  function saveRun(r: Run | null) {
    setRun(r);
    store(RUN_KEY, r);
  }

  async function start(mode: Mode) {
    if (busy) return;
    setErr('');
    setResult(null);
    setRaw({});
    setBusy(mode);
    try {
      if (mode === 'daily') {
        const r = await postJson<{
          run_id: string;
          day: string;
          ids: string[];
          limit_s: number;
          started_at: number;
        }>('/api/mini/start', { level });
        const t0 = Date.now();
        saveRun({
          mode,
          level,
          ids: r.ids,
          runId: r.run_id,
          day: r.day,
          startedAt: t0,
          limitS: r.limit_s,
          answers: Array(MINI_N).fill(null),
        });
      } else {
        const [pool, marks] = await Promise.all([
          fetch('/mini-pool.json').then((r) =>
            r.ok ? (r.json() as Promise<MiniPool>) : Promise.reject(new Error()),
          ),
          readMarks().catch(() => new Map()),
        ]);
        const ids = practicePick(pool, level, new Set(marks.keys()));
        if (ids.some((x) => !x)) throw new Error('No problems for this level.');
        saveRun({
          mode,
          level,
          ids,
          day,
          startedAt: Date.now(),
          limitS: LEVEL_INFO[level].minutes * 60,
          answers: Array(MINI_N).fill(null),
        });
      }
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErr(
        e instanceof Error && e.message
          ? `Couldn’t start the mini: ${e.message}`
          : 'Couldn’t start the mini. Check your connection and try again.',
      );
    } finally {
      setBusy(null);
    }
  }

  /** From the latest run, not the one this render saw: two quick picks must both stick. */
  function setAnswer(i: number, v: string | null) {
    setRun((r) => {
      if (!r) return r;
      const answers = r.answers.slice();
      answers[i] = v;
      const next = { ...r, answers };
      store(RUN_KEY, next);
      return next;
    });
  }

  async function finish(r: Run) {
    if (submitting.current) return;
    submitting.current = true;
    setConfirming(false);
    setErr('');
    setBusy('finish');
    const ms = Math.max(0, Math.min(Date.now() - r.startedAt, r.limitS * 1000 + 30_000));
    try {
      let res: Result;
      if (r.mode === 'daily' && r.runId) {
        const name = nicknameProblem(nick) ? null : nick.trim() || null;
        const out = await postJson<{
          score: number;
          ms: number;
          correct: boolean[];
          ranked: boolean;
          reason: string | null;
          rank: number | null;
        }>('/api/mini/submit', { run_id: r.runId, answers: r.answers, nickname: name });
        res = {
          mode: r.mode,
          level: r.level,
          day: r.day,
          ids: r.ids,
          correct: out.correct,
          score: out.score,
          ms: out.ms,
          ranked: out.ranked,
          reason: out.reason,
          rank: out.rank,
          nickname: name,
        };
        store(todayKey(r.day, r.level), res);
      } else {
        const out = await postJson<{ results: { problem_id: string; correct: boolean | null }[] }>(
          '/api/grade',
          {
            reveal: false,
            items: r.ids.map((problem_id, i) => ({ problem_id, response: r.answers[i] ?? null })),
          },
        );
        const correct = out.results.map((x) => x.correct === true);
        res = {
          mode: r.mode,
          level: r.level,
          day: r.day,
          ids: r.ids,
          correct,
          score: correct.filter(Boolean).length,
          ms,
          ranked: false,
          reason: null,
          rank: null,
          nickname: null,
        };
      }
      // Logged on this device like any answer, so the problem map fills in.
      void enqueue({
        op: 'log',
        releaseId,
        sessionId: null,
        items: r.ids.map((id, i) => ({
          problemId: id,
          response: r.answers[i] ?? null,
          slot: 'exam' as const,
          event:
            r.answers[i] == null
              ? { kind: 'exam_blank' as const }
              : { kind: 'answer' as const, correct: res.correct[i] === true },
          ctx: {
            format: pages[id]?.kind === 'int' ? ('int_0_999' as const) : ('mc5' as const),
            source: 'exam_sheet' as const,
            timingMode: 'exam_total' as const,
            timeMs: res.ms,
            answeredAtMs: null,
          },
        })),
      });
      saveRun(null);
      setResult(res);
      setBoardTick((t) => t + 1);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErr(
        `Your answers aren’t graded yet${e instanceof Error && e.message ? ` (${e.message})` : ''}. They’re saved here; press Finish again.`,
      );
    } finally {
      submitting.current = false;
      setBusy(null);
    }
  }

  if (!ready) return <p class="t-small muted">Loading…</p>;

  // ---------------------------------------------------------------------------------- running ---
  if (run) {
    const answered = run.answers.filter((a) => a !== null).length;
    const blank = MINI_N - answered;
    return (
      <div class="mini-run" data-testid="mini-run">
        <div class="mini-runbar">
          <p class="mini-bar-title">
            <strong>{LEVEL_INFO[run.level].label}</strong> ·{' '}
            {run.mode === 'daily' ? 'Today’s mini' : 'Practice mini'}
          </p>
          <p
            class={`mini-clock${left < 60_000 ? ' is-low' : ''}`}
            role="timer"
            aria-live="off"
            data-testid="mini-clock"
          >
            {fmtDuration(Math.max(0, left))}
          </p>
          <p class="mini-bar-count t-small">
            {answered} of {MINI_N} answered
          </p>
          <button
            type="button"
            class="btn btn-primary"
            disabled={busy === 'finish'}
            onClick={() => (blank > 0 && !confirming ? setConfirming(true) : void finish(run))}
            data-testid="mini-finish"
          >
            {busy === 'finish' ? 'Grading…' : 'Finish'}
          </button>
        </div>
        {confirming && (
          <div class="notice mini-confirm" role="alert">
            <p>{blank} left blank. Finish now, or keep working while the clock runs?</p>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" onClick={() => void finish(run)}>
                Finish now
              </button>
              <button type="button" class="btn" onClick={() => setConfirming(false)}>
                Keep working
              </button>
            </div>
          </div>
        )}
        {err && (
          <p class="field-error" role="alert">
            {err}
          </p>
        )}
        <ol class="mini-problems">
          {run.ids.map((id, i) => (
            <MiniProblem
              key={id}
              i={i}
              page={pages[id]}
              value={run.answers[i] ?? null}
              typed={raw[i]}
              onPick={(v) => setAnswer(i, v)}
              onType={(t) => {
                const { value, error } = aimeInput(t);
                setRaw((m) => {
                  const next = { ...m };
                  if (error) next[i] = t;
                  else delete next[i];
                  return next;
                });
                setAnswer(i, value);
              }}
              onRetry={() => void fetchProblemPage(id).then((p) => setPages((m) => ({ ...m, [id]: p })))}
              band={LEVEL_INFO[run.level].bands[i] ?? ''}
            />
          ))}
        </ol>
        <p class="mini-foot">
          <button
            type="button"
            class="btn btn-primary"
            disabled={busy === 'finish'}
            onClick={() => (blank > 0 && !confirming ? setConfirming(true) : void finish(run))}
          >
            {busy === 'finish' ? 'Grading…' : `Finish${blank > 0 ? ` · ${blank} blank` : ''}`}
          </button>
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------------------------- home / done ---
  const shown = result ?? null;
  return (
    <div class="mini-home" data-testid="mini-home">
      <div class="pmap-tabs mini-levels" role="tablist" aria-label="Level">
        {MINI_LEVELS.map((l) => (
          <button
            type="button"
            role="tab"
            key={l}
            class="fchip pmap-tab"
            aria-selected={l === level ? 'true' : 'false'}
            onClick={() => {
              setLevel(l);
              setResult(null);
            }}
          >
            {LEVEL_INFO[l].label}
          </button>
        ))}
      </div>

      {shown && (
        <section class="card mini-result" aria-labelledby="mini-result-h" data-testid="mini-result">
          <h2 id="mini-result-h" class="mini-score">
            {shown.score}
            <span>/{MINI_N}</span>
          </h2>
          {shown.score === MINI_N && (
            <p class="score-headline" data-testid="mini-headline">
              All five right
            </p>
          )}
          <p class="mini-result-meta">
            {LEVEL_INFO[shown.level].label} · {shown.mode === 'daily' ? 'Today’s mini' : 'Practice mini'} ·{' '}
            {fmtDuration(shown.ms)}
          </p>
          {shown.mode === 'daily' && shown.ranked && shown.rank !== null && (
            <p class="mini-rank" data-testid="mini-rank">
              You’re <strong>#{shown.rank}</strong> on today’s {LEVEL_INFO[shown.level].label} board.
            </p>
          )}
          {shown.mode === 'daily' && !shown.ranked && shown.reason && (
            <p class="t-small">{REASON[shown.reason] ?? ''}</p>
          )}
          <ol class="mini-review">
            {shown.ids.map((id, i) => (
              <li key={id} class={shown.correct[i] ? 'is-right' : 'is-wrong'}>
                <span class="mini-mark" aria-hidden="true">
                  <Glyph name={shown.correct[i] ? 'check' : 'cross'} />
                </span>
                <span class="visually-hidden">{shown.correct[i] ? 'Right: ' : 'Not right: '}</span>
                <a href={`/p/${id}`}>{labelOf(id)}</a>
                {!shown.correct[i] && (
                  <span class="t-small muted"> · try it again, then read the solution</span>
                )}
              </li>
            ))}
          </ol>
          {/* Visual critics FI-06: the result card ends with a way to keep going, not the start form. */}
          <div class="btn-row mini-again">
            <button
              type="button"
              class="btn btn-primary"
              disabled={busy !== null}
              onClick={() => void start('practice')}
              data-testid="mini-again"
            >
              {busy === 'practice' ? 'Starting…' : 'Another practice mini'}
            </button>
          </div>
        </section>
      )}

      <div class="mini-grid">
        <section class="card mini-today" aria-labelledby="mini-today-h">
          <p class="t-overline mini-over">Today’s mini · ranked</p>
          <h2 id="mini-today-h" class="mini-title">
            {LEVEL_INFO[level].label}: {MINI_N} problems in {LEVEL_INFO[level].minutes} minutes
          </h2>
          <p class="t-small mini-sub">
            The same five for everyone today, one from each fifth of a real exam (
            {LEVEL_INFO[level].bands.join(', ')}). The clock starts when you press Start and the server times
            it.
          </p>
          {todays && !shown ? (
            <p class="mini-done" data-testid="mini-done">
              Done today:{' '}
              <strong>
                {todays.score}/{MINI_N}
              </strong>{' '}
              in {fmtDuration(todays.ms)}
              {todays.rank ? ` · #${todays.rank} on the board` : ''}. A new one comes at midnight Eastern.
            </p>
          ) : null}
          <label class="mini-nick">
            <span class="mini-nick-label">Name on the leaderboard (optional)</span>
            <input
              type="text"
              class="input"
              maxLength={20}
              autoComplete="off"
              spellcheck={false}
              value={nick}
              placeholder="e.g. PrimeTime42"
              aria-invalid={nickErr ? 'true' : undefined}
              aria-describedby="mini-nick-hint"
              onInput={(e) => {
                const v = (e.target as HTMLInputElement).value;
                setNick(v);
                store(NICK_KEY, v);
              }}
            />
            <span id="mini-nick-hint" class={`t-small ${nickErr ? 'field-error' : 'muted'}`}>
              {nickErr ?? 'Shown publicly. Don’t use your real name. Leave it empty to play unranked.'}
            </span>
          </label>
          <div class="btn-row">
            <button
              type="button"
              class="btn btn-primary"
              disabled={busy !== null || Boolean(todays)}
              onClick={() => void start('daily')}
              data-testid="mini-start"
            >
              {busy === 'daily' ? 'Starting…' : todays ? 'Played today' : 'Start today’s mini'}
            </button>
            <button
              type="button"
              class="btn"
              disabled={busy !== null}
              onClick={() => void start('practice')}
              data-testid="mini-practice"
            >
              {busy === 'practice' ? 'Starting…' : 'Practice mini'}
            </button>
          </div>
          <p class="t-small muted">
            A practice mini is a fresh random five, graded but not ranked. Play as many as you like.
          </p>
          {err && (
            <p class="field-error" role="alert">
              {err}
            </p>
          )}
        </section>
        <Board level={level} mine={nick} refresh={boardTick} />
      </div>
    </div>
  );
}

function MiniProblem({
  i,
  page,
  value,
  typed,
  band,
  onPick,
  onType,
  onRetry,
}: {
  i: number;
  page: Loaded | undefined;
  value: string | null;
  typed: string | undefined;
  band: string;
  onPick: (v: string) => void;
  onType: (t: string) => void;
  onRetry: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const fieldError = typed !== undefined ? aimeInput(typed).error : null;
  // Keep the page's controls in step with the stored answer.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLInputElement>('input')) {
      if (el.type === 'radio') el.checked = el.value === value;
      else {
        const want = typed ?? value ?? '';
        if (document.activeElement !== el && el.value !== want) el.value = want;
        const err = root.querySelector<HTMLElement>('[data-field-error]');
        if (err) {
          err.textContent = fieldError ?? '';
          err.hidden = !fieldError;
        }
        if (fieldError) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
      }
    }
  });
  return (
    <li class="card mini-problem" data-testid="mini-problem">
      <p class="t-overline mini-problem-n">
        Problem {i + 1} <span class="muted">· from {band}</span>
      </p>
      {!page && <p class="t-small muted">Loading the problem…</p>}
      {page?.missing && (
        <div class="notice">
          <p>This problem couldn’t be loaded. Check your connection.</p>
          <button type="button" class="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}
      {page && !page.missing && (
        <>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: zoom buttons inside the fetched statement */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: the zoom buttons take the keyboard themselves */}
          <div
            class="shuffle-statement mini-statement"
            onClick={onZoomClick}
            dangerouslySetInnerHTML={{ __html: page.statement ?? '' }}
          />
          {/* Its own form, so the five problems' radio groups (all named "answer") stay separate. */}
          <form
            ref={ref}
            class="q-answer mini-answer"
            onSubmit={(e) => e.preventDefault()}
            onChange={(e) => {
              const t = e.target as HTMLInputElement;
              if (t.type === 'radio') onPick(t.value);
            }}
            onInput={(e) => {
              const t = e.target as HTMLInputElement;
              if (t.type === 'text') onType(t.value);
            }}
            dangerouslySetInnerHTML={{ __html: page.inputs ?? '' }}
          />
        </>
      )}
    </li>
  );
}
