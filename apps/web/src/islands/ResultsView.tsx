// ResultsView (§9.4.3, §8.6): official score from the first submission, ✓ / ✕ / – rows with answers
// hidden, *Rework my misses* (only ✕ rows, one batched grade, score unchanged) and *Reveal all answers*.
// A resolved row shows its answer, difficulty with position equivalent and "See solutions" links; before
// resolution those links do not exist in the DOM (§8.6 step 3). Focus moves on purpose after every
// action that removes the button it came from (UI-A-03).
import { openReworkTargets, REWORK_REVEAL, reworkSummaryLine } from '@trainer/core/attempt/flow';
import { normalizeResponse } from '@trainer/core/grading';
import { resultsSummaryLine, scoreBreakdown } from '@trainer/core/scoring';
import type { Contest, RatingState } from '@trainer/core/types';
import { useEffect, useRef, useState } from 'preact/hooks';
import DifficultyBadge from '../components/DifficultyBadge';
import ExternalLink from '../components/ExternalLink';
import PositionEquiv from '../components/PositionEquiv';
import { ApiError, grade } from '../lib/api';
import AnswerInput from './AnswerInput';
import PacingChart from './PacingChart';

export interface SheetProblem {
  problem_id: string;
  n: number;
  d: number;
  state: RatingState;
  equiv: string;
}

export interface SheetResult {
  v: 1;
  submitted_at: number;
  mode: 'exam' | 'practice';
  /** Elapsed ms at submission, and the limit for timed exams. */
  total_ms: number;
  time_limit_ms: number | null;
  rows: { n: number; response: string | null; answered_at_ms: number | null }[];
  /** First submission, in problem order. The official score never changes after this. */
  results: (boolean | null)[];
  score: number;
  rework: Record<string, { response: string | null; correct: boolean | null }>;
  answers: Record<string, string>;
  reworkLine?: string;
  /**
   * Take as exam: rows answered or changed after time's up (row numbers). They are graded and shown but
   * left out of `score`, as in the real contest; `score_with_late` is the score with them (GRD-B-07).
   */
  late?: number[];
  score_with_late?: number;
}

interface Props {
  examId: string;
  contest: Contest;
  format: 'mc5' | 'int_0_999';
  releaseId: string;
  problems: SheetProblem[];
  result: SheetResult;
  solutionTemplates: { aops?: string; live?: string };
  onChange: (r: SheetResult) => void;
  onRestart: () => void;
}

function fmtAnswer(format: Props['format'], a: string): string {
  return format === 'mc5' ? `(${a})` : a;
}

export default function ResultsView(props: Props) {
  const { examId, contest, format, problems, result, solutionTemplates, onChange, releaseId } = props;
  const [reworking, setReworking] = useState(false);
  const [draft, setDraft] = useState<Record<string, string | null>>({});
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const focusNext = useRef<string | null>(null);
  const requestFocus = (key: string) => {
    focusNext.current = key;
  };

  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = null;
    const root = rootRef.current;
    const el =
      key === 'rework-first'
        ? root?.querySelector<HTMLElement>('.rework-field input')
        : root?.querySelector<HTMLElement>(`[data-focus="${key}"]`);
    el?.focus();
  });

  const bd = scoreBreakdown(contest, result.results);
  const resolvedAnswer = (i: number): string | null => {
    const n = String(i + 1);
    const revealed = result.answers[n];
    if (revealed !== undefined) return revealed;
    if (result.results[i] === true) return normalizeResponse(format, result.rows[i]?.response ?? null);
    const rw = result.rework[n];
    if (rw?.correct === true) return normalizeResponse(format, rw.response);
    return null;
  };
  // ✕ rows not yet fixed or revealed. One rework per row (GRD-B-06), like the card's one retry (§8.6
  // step 1): a rework that misses again shows the answer, so the sheet can't be used to find an answer
  // by elimination.
  const open = openReworkTargets(result.results, result.rework, result.answers);
  // Only rows with an answer are graded; *Grade reworked answers* waits for one (UI-B-14).
  const answeredDraft = open.filter((i) => normalizeResponse(format, draft[String(i + 1)] ?? null) !== null);

  async function gradeRework() {
    setBusy(true);
    setError('');
    try {
      const targets = answeredDraft;
      if (targets.length === 0) {
        setError('Enter at least one reworked answer first.');
        requestFocus('rework-first');
        return;
      }
      const items = targets.map((i) => ({
        problem_id: problems[i]?.problem_id ?? '',
        response: normalizeResponse(format, draft[String(i + 1)] ?? null),
      }));
      const reply = await grade(items, { reveal: REWORK_REVEAL, examId });
      const rework = { ...result.rework };
      const answers = { ...result.answers };
      const regrades: (boolean | null)[] = [];
      let shownNow = 0;
      reply.results.forEach((r, k) => {
        const i = targets[k] ?? 0;
        rework[String(i + 1)] = { response: items[k]?.response ?? null, correct: r.correct };
        regrades.push(r.correct);
        // A second miss shows the answer, as on the card.
        if (r.correct === false && r.answer !== undefined) {
          answers[String(i + 1)] = r.answer;
          shownNow++;
        }
      });
      const line = reworkSummaryLine(regrades);
      onChange({ ...result, rework, answers, reworkLine: line });
      const shownText =
        shownNow > 0 ? ` The answer${shownNow === 1 ? ' is' : 's are'} shown for the rest.` : '';
      setStatus(`${line}.${shownText} Your official score stays ${result.score}.`);
      setReworking(false);
      setDraft({});
      requestFocus('status');
      void logRework(items, regrades);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
      requestFocus('grade-rework');
    } finally {
      setBusy(false);
    }
  }

  async function logRework(
    items: { problem_id: string; response: string | null }[],
    regrades: (boolean | null)[],
  ) {
    try {
      const local = await import('../lib/local');
      // A rework row left blank is not an exam omission, so it is not logged at all (GRD-A-19).
      const answered = items.flatMap((it, k) => {
        const g = regrades[k];
        return g === null || g === undefined ? [] : [{ it, correct: g }];
      });
      if (answered.length === 0) return;
      await local.logAttempts(
        answered.map(({ it, correct }) => ({
          problemId: it.problem_id,
          response: it.response,
          slot: 'exam' as const,
          event: { kind: 'answer', correct, retry: true } as const,
          ctx: { format, source: 'exam_sheet' as const, timingMode: 'none' as const, timeMs: null },
        })),
        { releaseId },
      );
    } catch {
      // best effort
    }
  }

  async function revealAll() {
    setConfirmReveal(false);
    setBusy(true);
    setError('');
    try {
      const items = problems.map((p, i) => ({
        problem_id: p.problem_id,
        response: result.rows[i]?.response ?? null,
      }));
      const reply = await grade(items, { reveal: true, examId });
      const answers: Record<string, string> = {};
      reply.results.forEach((r, i) => {
        if (r.answer !== undefined) answers[String(i + 1)] = r.answer;
      });
      onChange({ ...result, answers });
      setStatus('All answers shown.');
      requestFocus('status');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
      requestFocus('reveal-open');
    } finally {
      setBusy(false);
    }
  }

  const allRevealed = Object.keys(result.answers).length === problems.length;

  return (
    <section class="results" aria-labelledby="results-h" data-testid="results" ref={rootRef}>
      <h2 id="results-h" ref={headingRef} tabIndex={-1}>
        Results
      </h2>
      <p class="score" data-testid="score">
        {result.score} <span class="label muted">out of {bd.max}</span>
      </p>
      <p data-testid="summary">{resultsSummaryLine(result.results)}</p>
      {result.late && result.late.length > 0 && (
        <p data-testid="late-note">
          {result.late.length === 1 ? '1 answer' : `${result.late.length} answers`} came after time was up, so{' '}
          {result.late.length === 1 ? "it doesn't" : "they don't"} count, as in the real contest. With{' '}
          {result.late.length === 1 ? 'it' : 'them'} you'd have scored {result.score_with_late}.
        </p>
      )}
      <p class="label muted">
        {contest === 'amc10' || contest === 'amc12'
          ? 'Official scoring: 6 per correct answer, 1.5 per blank, 0 per wrong answer.'
          : 'Official scoring: 1 per correct answer.'}{' '}
        {result.mode === 'exam'
          ? `Timed, ${Math.round(result.total_ms / 60_000)} minutes used.`
          : 'Untimed practice.'}
      </p>
      <p role="status" aria-live="polite" data-testid="results-status" tabIndex={-1} data-focus="status">
        {status || result.reworkLine || ''}
      </p>
      {error && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
      <div class="btn-row">
        {open.length > 0 && !reworking && (
          <button
            type="button"
            class="btn btn-primary"
            onClick={() => {
              setReworking(true);
              requestFocus('rework-first');
            }}
            disabled={busy}
            data-focus="rework-open"
          >
            Rework my misses ({open.length})
          </button>
        )}
        {reworking && (
          <>
            <button
              type="button"
              class="btn btn-primary"
              onClick={gradeRework}
              disabled={busy || answeredDraft.length === 0}
              data-focus="grade-rework"
            >
              Grade reworked answers
            </button>
            <button
              type="button"
              class="btn"
              onClick={() => {
                setReworking(false);
                requestFocus('rework-open');
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </>
        )}
        {!allRevealed && !confirmReveal && !reworking && (
          <button
            type="button"
            class="btn"
            onClick={() => {
              setConfirmReveal(true);
              requestFocus('reveal-confirm');
            }}
            disabled={busy}
            data-focus="reveal-open"
          >
            Reveal all answers
          </button>
        )}
      </div>
      {confirmReveal && (
        // biome-ignore lint/a11y/useSemanticElements: an inline confirmation, not a form fieldset
        <div class="notice" role="group" aria-label="Confirm revealing all answers">
          <p>Show every answer? Rows you haven't reworked can't be reworked after this.</p>
          <div class="btn-row">
            <button type="button" class="btn" onClick={revealAll} disabled={busy} data-focus="reveal-confirm">
              Reveal all answers
            </button>
            <button
              type="button"
              class="btn"
              onClick={() => {
                setConfirmReveal(false);
                requestFocus('reveal-open');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      <ol class="results-rows" aria-label="Results by problem">
        {problems.map((p, i) => {
          const first = result.results[i];
          const ans = resolvedAnswer(i);
          const rw = result.rework[String(p.n)];
          const yours = result.rows[i]?.response ?? null;
          const isOpen = reworking && open.includes(i);
          const mark = first === true ? '✓' : first === false ? '✕' : '–';
          const word = first === true ? 'Correct' : first === false ? 'Incorrect' : 'Blank';
          const cls = first === true ? 'status-correct' : first === false ? 'status-wrong' : 'muted';
          return (
            <li
              key={p.n}
              id={`result-p${p.n}`}
              class="results-row"
              data-n={p.n}
              data-resolved={ans !== null ? 'true' : 'false'}
            >
              <span class="row-num">{p.n}</span>
              <span>
                <span class={`results-mark ${cls}`}>
                  <span aria-hidden="true">{mark} </span>
                  {word}
                </span>
                {result.late?.includes(p.n) && (
                  <span class="muted" data-testid={`late-${p.n}`}>
                    {' '}
                    · after time, not counted
                  </span>
                )}
                {yours !== null && first === false && (
                  <span class="muted">
                    {' '}
                    · you answered {fmtAnswer(format, normalizeResponse(format, yours) ?? yours)}
                  </span>
                )}
                {rw && (
                  <span
                    class={
                      rw.correct === true ? 'status-correct' : rw.correct === false ? 'status-wrong' : 'muted'
                    }
                  >
                    {' '}
                    · reworked:{' '}
                    {rw.correct === true
                      ? '✓ fixed'
                      : rw.correct === false
                        ? '✕ still incorrect'
                        : 'left blank'}
                  </span>
                )}
              </span>
              {isOpen && (
                <div class="rework-field">
                  <AnswerInput
                    n={p.n}
                    format={format}
                    name={`rw${p.n}`}
                    value={draft[String(p.n)] ?? null}
                    label={`Rework problem ${p.n}`}
                    onChange={(v) => setDraft({ ...draft, [String(p.n)]: v })}
                  />
                </div>
              )}
              {ans !== null && (
                <span class="results-detail" data-testid={`resolved-${p.n}`}>
                  <span>
                    Answer <strong>{fmtAnswer(format, ans)}</strong>
                  </span>
                  <DifficultyBadge d={p.d} state={p.state} />
                  <PositionEquiv text={p.equiv} />
                  {(solutionTemplates.aops || solutionTemplates.live) && (
                    <span>
                      See solutions:{' '}
                      {solutionTemplates.aops && (
                        <ExternalLink href={solutionTemplates.aops.replace('{n}', String(p.n))}>
                          AoPS Wiki
                        </ExternalLink>
                      )}
                      {solutionTemplates.aops && solutionTemplates.live && ' · '}
                      {solutionTemplates.live && (
                        <ExternalLink href={solutionTemplates.live.replace('{n}', String(p.n))}>
                          LIVE
                        </ExternalLink>
                      )}
                    </span>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {result.mode === 'exam' && result.time_limit_ms !== null && (
        <PacingChart
          contest={contest}
          rows={result.rows}
          results={result.results}
          totalMs={result.time_limit_ms}
        />
      )}
      <div class="btn-row">
        <button type="button" class="btn" onClick={props.onRestart}>
          Take this exam again
        </button>
      </div>
    </section>
  );
}
