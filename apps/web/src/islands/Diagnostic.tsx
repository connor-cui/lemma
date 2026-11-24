// The diagnostic test at /diagnostic (docs/m2/diagnostic.md). This island is the small front door: it
// reads what this device holds (a test in progress, finished diagnostics), offers the baseline or a
// retest, and loads the rest only when it is needed: the form assembly and the running test
// (./diagnostic/Runner) on Start, the results (./diagnostic/Results) when there are some to show. So
// the page's up-front JavaScript stays inside the 35 KB budget.
//
// Everything stays on this device (settings `diag:run` and `diag:res:<id>`, written through the saver),
// so Settings' backup file and transfer code carry the diagnostics to another browser.
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { fmtRating, scoreDiagnostic } from '../lib/diag-score';
import {
  DEFAULT_MINUTES,
  type DiagResult,
  type DiagRun,
  EXPIRED_EMPTY_NOTE,
  fmtDate,
  isResult,
  isRun,
  RESULT_PREFIX,
  RUN_KEY,
  runDecision,
  scoredItems,
} from '../lib/diag-store';
import { readRecord, readSettingsByPrefix } from '../lib/idb-read';
import { enqueue, resumeStashed } from '../lib/saver';
import type { ResultsProps } from './diagnostic/Results';
import type { RunnerProps } from './diagnostic/Runner';

interface Props {
  /** The bank index directory (/idx/v<hash>/), where diagnostic.json lives. */
  idxBase: string;
  releaseId: string;
  /** Position equivalents tables (JSON), for "solving at about AMC 10 #12 level". */
  equiv: string;
  topics: { id: string; name: string; bit: number }[];
}

type View =
  | { k: 'loading' }
  | { k: 'home' }
  | { k: 'starting' }
  | { k: 'running'; run: DiagRun }
  | { k: 'results'; id: string };

const FAMILIARITY_DAYS = 21;
const DAY = 86_400_000;
const FORM_N = 25;

function resultParam(): string | null {
  try {
    return new URLSearchParams(location.search).get('r');
  } catch {
    return null;
  }
}

export default function Diagnostic({ idxBase, releaseId, equiv, topics }: Props) {
  const [view, setView] = useState<View>({ k: 'loading' });
  const [history, setHistory] = useState<DiagResult[]>([]);
  const [timed, setTimed] = useState(true);
  const [error, setError] = useState('');
  /** Why the last test ended without a score, or that the new one is short. */
  const [notice, setNotice] = useState('');
  const [runNote, setRunNote] = useState('');
  const [Runner, setRunner] = useState<FunctionComponent<RunnerProps> | null>(null);
  const [Results, setResults] = useState<FunctionComponent<ResultsProps> | null>(null);
  /** A part of the page failed to download (offline, or a deploy rolling out): say so, never spin forever. */
  const [partFailed, setPartFailed] = useState(false);

  // What this device holds.
  useEffect(() => {
    let alive = true;
    void resumeStashed()
      .then(() =>
        Promise.all([
          readRecord<{ value: unknown }>('settings', RUN_KEY),
          readSettingsByPrefix<unknown>(RESULT_PREFIX),
        ]),
      )
      .then(([run, res]) => {
        if (!alive) return;
        const list = res
          .map((r) => r.value)
          .filter(isResult)
          .sort((a, b) => a.submitted_at - b.submitted_at);
        setHistory(list);
        const want = resultParam();
        const r = run?.value;
        // A stored test that was already graded (another tab) is never resumed, and a timed test that
        // ran out with nothing answered is dropped unscored (DQ-01, DQ-03).
        const d = isRun(r)
          ? runDecision(
              r,
              list.some((x) => x.id === r.id),
              Date.now(),
            )
          : null;
        if (d === 'drop' || d === 'discard') void enqueue({ op: 'setting', key: RUN_KEY, value: null });
        if (d === 'discard') setNotice(EXPIRED_EMPTY_NOTE);
        if (isRun(r) && (d === 'resume' || d === 'submit')) setView({ k: 'running', run: r });
        else if (want && list.some((x) => x.id === want)) setView({ k: 'results', id: want });
        else setView({ k: 'home' });
      });
    const onPop = () => {
      const want = resultParam();
      setView((v) => (v.k === 'running' ? v : want ? { k: 'results', id: want } : { k: 'home' }));
    };
    window.addEventListener('popstate', onPop);
    return () => {
      alive = false;
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // The heavy parts, loaded once they are needed.
  useEffect(() => {
    if ((view.k === 'running' || view.k === 'starting') && !Runner) {
      import('./diagnostic/Runner')
        .then((m) => setRunner(() => m.default))
        .catch(() => setPartFailed(true));
    }
    if (view.k === 'results' && !Results) {
      import('./diagnostic/Results')
        .then((m) => setResults(() => m.default))
        .catch(() => setPartFailed(true));
    }
  }, [view.k]);

  async function start() {
    setError('');
    setNotice('');
    setView({ k: 'starting' });
    let m: typeof import('./diagnostic/start') | null = null;
    try {
      m = await import('./diagnostic/start');
      const run = await m.buildRun({ idxBase, history, timed, minutes: DEFAULT_MINUTES });
      void enqueue({ op: 'setting', key: RUN_KEY, value: run });
      setRunNote(
        run.items.length < FORM_N
          ? `This test is shorter than usual (${run.items.length} problems): you've already seen most of the problems the diagnostic uses.`
          : '',
      );
      setView({ k: 'running', run });
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    } catch (e) {
      // DQ-08: an exhausted pool is not a connection problem.
      setError(
        m && e instanceof m.PoolExhausted
          ? "You've seen almost every problem the diagnostic uses, so there aren't enough new ones for another test. Keep practising in the Shuffler; your results so far stay in Progress."
          : "The problems couldn't be loaded. Check your connection and try again.",
      );
      setView({ k: 'home' });
    }
  }

  function finished(res: DiagResult) {
    setHistory((h) => [...h.filter((x) => x.id !== res.id), res]);
    history_(res.id, true);
    setView({ k: 'results', id: res.id });
  }

  function history_(id: string | null, replace = false) {
    const url = id ? `${location.pathname}?r=${encodeURIComponent(id)}` : location.pathname;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }

  function abandon(note?: string) {
    void enqueue({ op: 'setting', key: RUN_KEY, value: null });
    setNotice(note ?? '');
    setView({ k: 'home' });
  }

  if (view.k === 'loading') {
    return (
      <p class="t-small muted" data-testid="diag-loading">
        Loading…
      </p>
    );
  }

  // Answers and results are already saved on this device, so a reload loses nothing.
  const failedNote = (
    <div class="diag-part-failed" role="alert" data-testid="diag-part-failed">
      <p>Part of this page couldn't be loaded. Your answers and results are saved on this device.</p>
      <button type="button" class="btn" onClick={() => location.reload()}>
        Try again
      </button>
    </div>
  );

  if (view.k === 'running') {
    if (!Runner && partFailed) return failedNote;
    return Runner ? (
      <Runner
        run={view.run}
        releaseId={releaseId}
        onDone={finished}
        onAbandon={abandon}
        note={runNote || undefined}
      />
    ) : (
      <p class="t-small muted" data-testid="diag-loading">
        Loading the test…
      </p>
    );
  }

  if (view.k === 'results') {
    const res = history.find((r) => r.id === view.id);
    if (!res) return null;
    if (!Results && partFailed) return failedNote;
    return Results ? (
      <Results
        result={res}
        history={history}
        equiv={equiv}
        topics={topics}
        releaseId={releaseId}
        onHome={() => {
          history_(null);
          setView({ k: 'home' });
          requestAnimationFrame(() => window.scrollTo({ top: 0 }));
        }}
      />
    ) : (
      <p class="t-small muted" data-testid="diag-loading">
        Loading your results…
      </p>
    );
  }

  const last = history[history.length - 1];
  const days = last ? Math.floor((Date.now() - last.submitted_at) / DAY) : 0;
  // Recomputed with the current model and clamped at 0 for display (DQ-07).
  const lastRating = last ? fmtRating(scoreDiagnostic(scoredItems(last)).rating.mean) : '';
  const busy = view.k === 'starting';

  const timing = (
    <fieldset class="diag-timing">
      <legend class="t-overline">Timing</legend>
      <label class="check">
        <input
          type="radio"
          name="diag-timing"
          checked={timed}
          onChange={() => setTimed(true)}
          data-testid="diag-timed"
        />
        <span>Timed, {DEFAULT_MINUTES} minutes (like the AMC 10 and 12)</span>
      </label>
      <label class="check">
        <input
          type="radio"
          name="diag-timing"
          checked={!timed}
          onChange={() => setTimed(false)}
          data-testid="diag-untimed"
        />
        <span>Untimed</span>
      </label>
    </fieldset>
  );

  return (
    <div class="diag-home" data-testid="diag-home">
      {last && (
        <section class="card diag-last" aria-labelledby="diag-last-h" data-testid="diag-last">
          <h2 id="diag-last-h" class="t-h3">
            Your last diagnostic
          </h2>
          <p class="diag-last-line">
            {fmtDate(last.submitted_at)} · {last.kind === 'baseline' ? 'Baseline' : `Retest ${last.index}`} ·
            rating <strong class="num">{lastRating}</strong>
          </p>
          <div class="btn-row">
            <button
              type="button"
              class="btn"
              onClick={() => {
                history_(last.id);
                setView({ k: 'results', id: last.id });
              }}
              data-testid="diag-see-last"
            >
              See the results
            </button>
            <a class="btn-tertiary" href="/progress">
              Your progress <span aria-hidden="true">›</span>
            </a>
          </div>
        </section>
      )}

      <section class="card diag-start" aria-labelledby="diag-start-h" data-testid="diag-start">
        <h2 id="diag-start-h" class="t-h2">
          {last ? 'Take a retest' : 'Take the diagnostic'}
        </h2>
        {last ? (
          <p class="t-prose">
            25 problems you haven't seen: 9 aimed at the topics you missed or skipped before, near your level,
            and 16 across all four subjects. It is scored on the same scale, so you can see what changed.
          </p>
        ) : (
          <p class="t-prose">
            25 past contest problems in AMC format: 21 multiple choice from the AMC 8, 10 and 12, then 4 AIME
            problems with a whole-number answer. Algebra, geometry, number theory and counting, each with the
            same mix of easy and hard problems.
          </p>
        )}
        <ul class="diag-rules t-small">
          <li>Answers and solutions appear only at the end. Flag problems and move back and forth freely.</li>
          <li>
            Not sure? Choose <strong>I don't know</strong>. It counts as a miss, but the rating allows for
            guessing, so on average it scores about the same as a guess. It also tells your retest what to aim
            at.
          </li>
          <li>Your answers save on this device as you go, so a reload doesn't lose the test.</li>
        </ul>
        {last && days < FAMILIARITY_DAYS && (
          <p class="notice diag-soon" data-testid="diag-soon">
            Your last diagnostic was {days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}.
            Retests work best after a few weeks of study; a retest soon after measures part familiarity.
          </p>
        )}
        {timing}
        {notice && (
          <p class="notice" role="status" data-testid="diag-notice">
            {notice}
          </p>
        )}
        {error && (
          <p class="field-error" role="alert">
            {error}
          </p>
        )}
        <div class="btn-row">
          <button
            type="button"
            class="btn btn-primary"
            onClick={start}
            disabled={busy}
            data-testid="diag-begin"
          >
            {busy ? 'Preparing your test…' : last ? 'Start the retest' : 'Start the diagnostic'}
          </button>
        </div>
      </section>
    </div>
  );
}
