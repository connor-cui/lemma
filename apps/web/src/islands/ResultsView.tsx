// ResultsView (§9.4.3, §8.6): official score from the first submission, ✓ / ✕ / – rows with answers
// hidden, *Rework mistakes* (only ✕ rows, one batched grade, score unchanged), *Review skipped problems*
// (the same for blank rows) and *Reveal all answers*. On an exam with text (SplitExam passes `review`),
// both reviews open the split-exam question view with only those questions, ← → moving between just
// them (UX round 2); the answer-sheet-only exams keep the fields in the rows.
// A resolved row shows its answer, difficulty with position equivalent and "See solutions" links; before
// resolution those links do not exist in the DOM (§8.6 step 3). Focus moves on purpose after every
// action that removes the button it came from (UI-A-03).
import { openReworkTargets, REWORK_REVEAL, reworkSummaryLine } from '@trainer/core/attempt/flow';
import { normalizeResponse } from '@trainer/core/grading';
import { resultsSummaryLine, scoreBreakdown } from '@trainer/core/scoring';
import type { Contest, RatingState } from '@trainer/core/types';
import { type ComponentChildren, render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import DifficultyBadge from '../components/DifficultyBadge';
import ExternalLink from '../components/ExternalLink';
import Glyph, { ResultMark } from '../components/Glyph';
import PositionEquiv from '../components/PositionEquiv';
import { ApiError, grade } from '../lib/api';
import { enqueue } from '../lib/saver';
import AnswerInput from './AnswerInput';
import PacingChart from './PacingChart';

export interface SheetProblem {
  problem_id: string;
  n: number;
  d: number;
  state: RatingState;
  equiv: string;
  /** Topic names, shown on line 2 of the row once graded (VIS-07). */
  topics?: string;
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

/** What the question view of a review needs (SplitExam renders it with SplitView). */
export interface ReviewApi {
  problems: SheetProblem[];
  responses: (string | null)[];
  cur: number;
  onGo: (k: number) => void;
  onChange: (k: number, v: string | null) => void;
  /** The review's explanatory note, shown in the answer list's card. */
  note?: ComponentChildren;
  /** The current question's topics and difficulty, under the note. */
  facts?: ComponentChildren;
}

type ReviewKind = 'wrong' | 'blank';

interface Props {
  /** The question view for *Rework mistakes* and *Review skipped problems* (exams with text). */
  review?: (api: ReviewApi) => ComponentChildren;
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
  const [reviewing, setReviewing] = useState<ReviewKind | null>(null);
  const reworking = reviewing !== null;
  const [reviewCur, setReviewCur] = useState(0);
  const [draft, setDraft] = useState<Record<string, string | null>>({});
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  /** Blank rows are collapsed into one line until this is set (visual spec §3.9). */
  const [showAll, setShowAll] = useState(false);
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
    if (key === 'rework-first' && el) {
      // Centred, so the row is clear of the sticky top bar and the page head scrolls fully away.
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'center' });
    } else el?.focus();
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
  // Blank rows not yet answered in a review or revealed: the same one graded try each (UX round 2).
  const skipped = result.results.flatMap((r, i) => {
    const key = String(i + 1);
    const rw = result.rework[key];
    return r === null && result.answers[key] === undefined && (rw === undefined || rw.correct === null)
      ? [i]
      : [];
  });
  const targets = reviewing === 'blank' ? skipped : open;
  // Only rows with an answer are graded; *Grade reworked answers* waits for one (UI-B-14).
  const answeredDraft = targets.filter(
    (i) => normalizeResponse(format, draft[String(i + 1)] ?? null) !== null,
  );
  const inView = reviewing !== null && props.review !== undefined;

  function startReview(kind: ReviewKind) {
    setReviewing(kind);
    setReviewCur(0);
    setError('');
    setStatus('');
    if (props.review) {
      requestFocus('review-h');
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'start' }));
    } else {
      if (kind === 'blank') setShowAll(true);
      requestFocus('rework-first');
    }
  }

  function endReview() {
    const kind = reviewing;
    setReviewing(null);
    setDraft({});
    requestFocus(kind === 'blank' ? 'skipped-open' : 'rework-open');
    if (props.review) requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'start' }));
  }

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
      const fixed = regrades.filter((r) => r === true).length;
      const line =
        reviewing === 'blank'
          ? `Skipped problems: ${fixed} of ${regrades.length} right`
          : reworkSummaryLine(regrades);
      onChange({ ...result, rework, answers, reworkLine: line });
      const shownText =
        shownNow > 0 ? ` The answer${shownNow === 1 ? ' is' : 's are'} shown for the rest.` : '';
      setStatus(`${line}.${shownText} Your official score stays ${result.score}.`);
      setReviewing(null);
      setDraft({});
      requestFocus('status');
      if (props.review) requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'start' }));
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
    // A rework row left blank is not an exam omission, so it is not logged at all (GRD-A-19).
    const answered = items.flatMap((it, k) => {
      const g = regrades[k];
      return g === null || g === undefined ? [] : [{ it, correct: g }];
    });
    if (answered.length === 0) return;
    // Queued like every local write: it waits and retries instead of being dropped (TEC-02).
    await enqueue({
      op: 'log',
      releaseId,
      items: answered.map(({ it, correct }) => ({
        problemId: it.problem_id,
        response: it.response,
        slot: 'exam' as const,
        event: { kind: 'answer', correct, retry: true } as const,
        ctx: { format, source: 'exam_sheet' as const, timingMode: 'none' as const, timeMs: null },
      })),
    });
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
  const timed = result.mode === 'exam' && result.time_limit_ms !== null;

  // Pacing lives in the page's aside (layout spec §3: beside the rows on desktop, below them on phone);
  // without that slot it renders inline after the rows.
  const [slot] = useState(() =>
    typeof document === 'undefined' ? null : document.getElementById('exam-pacing-slot'),
  );
  // A layout effect: it runs with the render, not after the next frame (which a paused clock delays).
  useLayoutEffect(() => {
    if (!slot || !timed || result.time_limit_ms === null) return;
    render(
      <PacingChart
        contest={contest}
        rows={result.rows}
        results={result.results}
        totalMs={result.time_limit_ms}
        usedMs={result.total_ms}
      />,
      slot,
    );
    return () => render(null, slot);
  }, [slot, timed, contest, result.rows, result.results, result.time_limit_ms]);

  const nCorrect = result.results.filter((r) => r === true).length;
  const nWrong = result.results.filter((r) => r === false).length;
  const nBlank = result.results.length - nCorrect - nWrong;
  // One calm line by outcome above the score (visual critics FI-06): results used to look the same for a
  // perfect sheet and an empty one. No emoji, no exclamation marks.
  const headline =
    nCorrect > 0 && nWrong === 0 && nBlank === 0
      ? 'Every answer right'
      : nCorrect > 0 && nWrong === 0
        ? 'No wrong answers'
        : nWrong > 0 && nCorrect >= nWrong
          ? 'More right than wrong. Rework the rest'
          : nWrong > 0
            ? 'Here’s what to rework'
            : '';
  // Blank rows that are still unresolved collapse into one line (visual spec §3.9); they stay in the DOM
  // with `hidden`, and a strip link to one expands the list first.
  const collapsed = problems
    .map((p, i) => ({ n: p.n, i }))
    .filter(({ i }) => result.results[i] === null && resolvedAnswer(i) === null);
  const hideBlanks = !showAll && collapsed.length > 1;
  const hiddenRows = new Set(hideBlanks ? collapsed.map((c) => c.n) : []);

  /** "#4, #6–7, #9–25" */
  function ranges(ns: number[]): string {
    const out: string[] = [];
    for (let k = 0; k < ns.length; k++) {
      const a = ns[k] as number;
      let b = a;
      while (ns[k + 1] === b + 1) b = ns[++k] as number;
      out.push(a === b ? `#${a}` : `#${a}–${b}`);
    }
    return out.join(', ');
  }

  function onStripClick(e: MouseEvent, n: number) {
    if (!hiddenRows.has(n)) return;
    e.preventDefault();
    setShowAll(true);
    requestAnimationFrame(() => {
      const row = document.getElementById(`result-p${n}`);
      row?.scrollIntoView({ block: 'start' });
      row?.focus({ preventScroll: true });
      history.replaceState(null, '', `#result-p${n}`);
    });
  }

  if (inView && props.review) {
    const rows = targets.map((i) => problems[i] as SheetProblem);
    const responses = targets.map((i) => draft[String(i + 1)] ?? null);
    const k = targets.length;
    const curRow = rows[Math.min(reviewCur, Math.max(0, k - 1))];
    const done = answeredDraft.length;
    return (
      <section
        class="split-exam split-review"
        aria-labelledby="review-h"
        data-testid="split-exam"
        data-review={reviewing}
        ref={rootRef}
      >
        <div class="sheet-header review-head" data-testid="review-head">
          <h2 id="review-h" class="review-title" tabIndex={-1} data-focus="review-h">
            {reviewing === 'blank' ? 'Skipped problems' : 'Rework mistakes'}
          </h2>
          <span class="sheet-count" data-testid="review-count">
            {done}/{k}
            <span aria-hidden="true"> answered</span>
            <span class="visually-hidden"> answered</span>
          </span>
          <button
            type="button"
            class="btn btn-primary"
            onClick={gradeRework}
            disabled={busy || done === 0}
            data-focus="grade-rework"
          >
            Grade answers
          </button>
          <button type="button" class="btn" onClick={endReview} disabled={busy} data-testid="review-back">
            Back to results
          </button>
        </div>
        {error && (
          <p class="field-error" role="alert">
            {error}
          </p>
        )}
        <p class="review-note review-note-top t-small" data-testid="review-note">
          {reviewing === 'blank'
            ? `Only the ${k === 1 ? 'question' : `${k} questions`} you left blank.`
            : `Only the ${k === 1 ? 'question' : `${k} questions`} you got wrong.`}{' '}
          {k > 1 ? '← and → move between them. ' : ''}Each gets one graded try; a miss shows the answer. Your
          official score stays {result.score}.
        </p>
        {props.review({
          // On a wide screen the note sits in the answer list's card instead (density DENS-04).
          note: (
            <p class="review-note review-note-rail t-small" data-testid="review-note-rail">
              {reviewing === 'blank'
                ? `Only the ${k === 1 ? 'question' : `${k} questions`} you left blank.`
                : `Only the ${k === 1 ? 'question' : `${k} questions`} you got wrong.`}{' '}
              {k > 1 ? '← and → move between them. ' : ''}Each gets one graded try; a miss shows the answer.
              Your official score stays {result.score}.
            </p>
          ),
          // The current question's topics and difficulty (public once graded), so the rail carries what
          // the question view doesn't.
          facts: curRow ? (
            <p class="review-facts t-small" data-testid="review-facts">
              <span class="review-facts-n">Question {curRow.n}</span>
              <DifficultyBadge d={curRow.d} state={curRow.state} />
              {curRow.topics ? <span>{curRow.topics}</span> : null}
            </p>
          ) : null,
          problems: rows,
          responses,
          cur: Math.min(reviewCur, Math.max(0, k - 1)),
          onGo: setReviewCur,
          onChange: (j, v) => {
            const i = targets[j];
            if (i === undefined) return;
            setDraft((d) => ({ ...d, [String(i + 1)]: v }));
          },
        })}
      </section>
    );
  }

  return (
    <section class="results" aria-labelledby="results-h" data-testid="results" ref={rootRef}>
      {/* The score card (§3.9): the score, the summary, a proportion bar, the actions; the strip beside it. */}
      <div class="score-card">
        <div class="score-main">
          <h2 id="results-h" ref={headingRef} tabIndex={-1}>
            Results
          </h2>
          {headline && (
            <p class="score-headline" data-testid="score-headline">
              {headline}
            </p>
          )}
          <p class="score" data-testid="score">
            <span class="score-num">{result.score}</span> <span class="score-of">out of {bd.max}</span>
          </p>
          <p class="score-summary" data-testid="summary">
            {resultsSummaryLine(result.results)}
          </p>
          <div class="proportion" aria-hidden="true">
            {nCorrect > 0 && <span class={`p-correct fg-${nCorrect}`} />}
            {nWrong > 0 && <span class={`p-wrong fg-${nWrong}`} />}
            {nBlank > 0 && <span class={`p-blank fg-${nBlank}`} />}
          </div>
          {result.late && result.late.length > 0 && (
            <p data-testid="late-note">
              {result.late.length === 1 ? '1 answer' : `${result.late.length} answers`} came after time was
              up, so {result.late.length === 1 ? 'it doesn’t' : 'they don’t'} count, as in the real contest.
              With {result.late.length === 1 ? 'it' : 'them'} you’d have scored {result.score_with_late}.
            </p>
          )}
          <p class="label score-note">
            {contest === 'amc10' || contest === 'amc12'
              ? 'Official scoring: 6 per correct answer, 1.5 per blank, 0 per wrong answer.'
              : 'Official scoring: 1 per correct answer.'}{' '}
            {result.mode === 'exam'
              ? result.total_ms < 60_000
                ? 'Timed, under a minute used.'
                : `Timed, ${Math.round(result.total_ms / 60_000)} ${Math.round(result.total_ms / 60_000) === 1 ? 'minute' : 'minutes'} used.`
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
                onClick={() => startReview('wrong')}
                disabled={busy}
                data-focus="rework-open"
                data-testid="rework-open"
              >
                Rework mistakes ({open.length})
              </button>
            )}
            {skipped.length > 0 && !reworking && (
              <button
                type="button"
                class={open.length > 0 ? 'btn' : 'btn btn-primary'}
                onClick={() => startReview('blank')}
                disabled={busy}
                data-focus="skipped-open"
                data-testid="skipped-open"
              >
                Review skipped problems ({skipped.length})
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
                <button type="button" class="btn" onClick={endReview} disabled={busy}>
                  Cancel
                </button>
              </>
            )}
            {!reworking && open.length === 0 && skipped.length === 0 && (
              <a class="btn btn-primary" href={`/exams#${contest}`} data-testid="another-exam">
                Take another exam <Glyph name="right" />
              </a>
            )}
            {!reworking && (
              <button type="button" class="btn" onClick={props.onRestart}>
                Take this exam again
              </button>
            )}
            {!allRevealed && !confirmReveal && !reworking && (
              <button
                type="button"
                class="btn-tertiary"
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
            <div class="reveal-confirm" role="group" aria-label="Confirm revealing all answers">
              <p>Show every answer? Rows you haven’t reworked can’t be reworked after this.</p>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-primary"
                  onClick={revealAll}
                  disabled={busy}
                  data-focus="reveal-confirm"
                >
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
        </div>
        {/* Summary strip (VIS-07): one cell per problem, linking to its row. */}
        <ol
          class={`result-strip${problems.length > 15 ? '' : ' result-strip-aime'}`}
          aria-label="Results at a glance"
          data-testid="result-strip"
        >
          {problems.map((p, i) => {
            const first = result.results[i];
            const mark = <ResultMark ok={first} />;
            const word = first === true ? 'correct' : first === false ? 'incorrect' : 'blank';
            const cls = first === true ? 'is-correct' : first === false ? 'is-wrong' : 'is-blank';
            return (
              <li key={p.n}>
                <a
                  href={`#result-p${p.n}`}
                  class={`strip-cell ${cls}`}
                  aria-label={`Problem ${p.n}: ${word}`}
                  onClick={(e) => onStripClick(e, p.n)}
                >
                  <span class="strip-n">{p.n}</span>
                  <span class="strip-mark" aria-hidden="true">
                    {mark}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <div class="results-body">
        <h3 class="results-by-h">By problem</h3>
        {hideBlanks && (
          <p class="blank-summary" data-testid="blank-summary">
            <span>
              Blank ({collapsed.length}): {ranges(collapsed.map((c) => c.n))}
            </span>
            <button
              type="button"
              class="btn-tertiary"
              aria-expanded="false"
              aria-controls="results-rows"
              onClick={() => setShowAll(true)}
            >
              Show all {problems.length} rows
            </button>
          </p>
        )}
        <ol class="results-rows" id="results-rows" aria-label="Results by problem">
          {problems.map((p, i) => {
            const first = result.results[i];
            const ans = resolvedAnswer(i);
            const rw = result.rework[String(p.n)];
            const yours = result.rows[i]?.response ?? null;
            const isOpen = reworking && targets.includes(i);
            const mark = <ResultMark ok={first} />;
            const word = first === true ? 'Correct' : first === false ? 'Incorrect' : 'Blank';
            const cls = first === true ? 'status-correct' : first === false ? 'status-wrong' : 'muted';
            return (
              <li
                key={p.n}
                id={`result-p${p.n}`}
                tabIndex={-1}
                class="results-row"
                data-n={p.n}
                data-resolved={ans !== null ? 'true' : 'false'}
                hidden={hiddenRows.has(p.n)}
              >
                <span class="row-num">{p.n}</span>
                <span class="results-line1">
                  <span class={`results-mark status-pill ${cls}`}>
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
                        rw.correct === true
                          ? 'status-correct'
                          : rw.correct === false
                            ? 'status-wrong'
                            : 'muted'
                      }
                    >
                      {' '}
                      · reworked:{' '}
                      {rw.correct === true ? (
                        <>
                          <Glyph name="check" /> fixed
                        </>
                      ) : rw.correct === false ? (
                        <>
                          <Glyph name="cross" /> still incorrect
                        </>
                      ) : (
                        'left blank'
                      )}
                    </span>
                  )}
                </span>
                {p.topics && (
                  <span class="results-topics" data-testid={`topics-${p.n}`}>
                    {p.topics}
                  </span>
                )}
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
        {timed && !slot && result.time_limit_ms !== null && (
          <PacingChart
            contest={contest}
            rows={result.rows}
            results={result.results}
            totalMs={result.time_limit_ms}
            usedMs={result.total_ms}
          />
        )}
      </div>
    </section>
  );
}
