// AnswerBox (§9.4.5, §8.6): on-screen grading with retry before reveal. The choices (or the AIME
// field) arrive as static slot HTML; this island owns submit, the result panel and the reveal gate.
// A miss shows "Not quite." with *Try again* and *Show answer*; the answer appears after a second miss
// or on request. Grades come from /api/grade (reveal:false on the first try, so no answer in the JSON).
//
// Focus (§9.9 keyboard paths, UI-A-03): every action that removes or disables the control it was
// started from moves focus on purpose, to the next thing to act on or to the line that reports what
// happened. The card is kept on this device (settings `card:<problem_id>`), so a reload resumes it
// instead of offering fresh tries (GRD-A-12). Taking a hint saves the card too, so a reload between a
// hint and the answer still logs the answer with its hints (GRD-B-05, §8.3): a saved card that is
// unanswered but has hints is restored, and the hints shown are fetched again.
//
// Technique tags are hint level 2 (§8.6), so they appear only after resolution (CONTRACTS round-B
// rule 4). The result line sits above the action row, so on a phone it is in view next to *Try again*
// (UI-B-03).
import { type CardState, cardReducer, gradeRevealFlag, initialCard } from '@trainer/core/attempt/flow';
import type { AttemptEvent } from '@trainer/core/attempt/outcome';
import { validateResponse } from '@trainer/core/grading';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ApiError, grade, solution } from '../lib/api';
import { readRecord } from '../lib/idb-read';
import { loadPersistFlag, persistInGesture } from '../lib/persist';

interface Props {
  problemId: string;
  format: 'mc5' | 'int_0_999';
  releaseId: string;
  /** Technique names, shown once the problem is resolved (never before: they are hint level 2). */
  techniques?: string[];
  children?: ComponentChildren;
}

const OPTS = { retryBeforeReveal: true };

/** What the device keeps for a card, so a reload restores it. */
interface SavedCard {
  v: 1;
  card: CardState;
  answer: string | null;
  response: string | null;
  message: string;
  /** Ladder hints shown (fetched again on restore). Absent in cards saved before round B. */
  hints?: number;
}

function shown(format: Props['format'], answer: string): string {
  return format === 'mc5' ? `(${answer})` : answer;
}

const cardKey = (id: string) => `card:${id}`;
const SAVED_ERROR = ' Nothing was lost; try again.';

/** A saved card worth restoring: anything past `unanswered`, or an unanswered card with hints taken. */
function restorable(saved: SavedCard | null | undefined): saved is SavedCard {
  if (saved?.v !== 1) return false;
  return saved.card.phase !== 'unanswered' || saved.card.hintsUsed > 0 || (saved.hints ?? 0) > 0;
}

export default function AnswerBox({ problemId, format, releaseId, techniques = [], children }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [card, setCard] = useState<CardState>(initialCard);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [response, setResponse] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Local writes in flight. Exposed as data-local on the form so tests (and a future "Saved" cue) can
   *  wait for IndexedDB to finish before navigating away; a navigation can abort an unfinished write. */
  const [pendingWrites, setPendingWrites] = useState(0);
  async function tracked(p: () => Promise<void>) {
    setPendingWrites((n) => n + 1);
    try {
      await p();
    } finally {
      setPendingWrites((n) => n - 1);
    }
  }
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [hints, setHints] = useState<string[]>([]);
  const [hintLevels, setHintLevels] = useState(2);
  const [solutionHtml, setSolutionHtml] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const active = useRef({ ms: 0, since: 0 });
  // A data-focus key to focus after the next render (the control may not exist until then).
  const focusNext = useRef<string | null>(null);

  const requestFocus = (key: string) => {
    focusNext.current = key;
  };

  // visible_active timing (§8.3): count only while the page is visible.
  useEffect(() => {
    const a = active.current;
    a.since = document.visibilityState === 'visible' ? performance.now() : 0;
    const onVis = () => {
      if (document.visibilityState === 'visible') a.since = performance.now();
      else if (a.since) {
        a.ms += performance.now() - a.since;
        a.since = 0;
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Restore a card kept on this device (GRD-A-12) and learn whether persistence was asked for.
  useEffect(() => {
    void loadPersistFlag();
    let alive = true;
    void readRecord<{ value: SavedCard | null }>('settings', cardKey(problemId)).then((rec) => {
      const saved = rec?.value;
      if (!alive || !restorable(saved)) return;
      setCard(saved.card);
      setAnswer(saved.answer);
      setResponse(saved.response);
      setMessage(saved.message);
      const form = formRef.current;
      if (form && saved.response !== null) {
        for (const el of form.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input')) {
          if (el.type === 'radio') el.checked = el.value === saved.response;
          else el.value = saved.response;
        }
      }
      // Fetch the hints the student had already seen, so they are still on screen.
      const shownHints = Math.min(2, saved.hints ?? saved.card.hintsUsed);
      if (shownHints > 0) {
        void (async () => {
          const got: string[] = [];
          try {
            for (let level = 1; level <= shownHints; level++) {
              const reply = await solution(problemId, level);
              got.push(reply.html);
              if (reply.levels) setHintLevels(reply.levels);
            }
          } catch {
            // Offline: the hint count is kept in the card either way; the text can be fetched later.
          }
          if (alive && got.length > 0) setHints(got);
        })();
      }
    });
    return () => {
      alive = false;
    };
  }, [problemId]);

  const activeMs = () => {
    const a = active.current;
    return a.ms + (a.since ? performance.now() - a.since : 0);
  };

  const resolved = card.phase === 'resolved';
  // After a miss the inputs stay locked until *Try again* (§8.6 step 1).
  const locked = resolved || (card.phase === 'retry_offered' && !retrying);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    for (const el of form.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input'))
      el.disabled = locked;
  }, [locked]);

  // Once resolved, mark the correct choice and the student's own wrong choice in the list (UI-A-18).
  useEffect(() => {
    const form = formRef.current;
    if (!form || format !== 'mc5') return;
    for (const el of form.querySelectorAll<HTMLElement>('[data-choice-mark]')) {
      const letter = el.dataset.choiceMark ?? '';
      const li = el.closest('li');
      let text = '';
      let cls = '';
      if (resolved && answer !== null) {
        if (letter === answer) {
          text = 'Correct answer';
          cls = 'is-answer';
        } else if (letter === response) {
          text = 'Your answer';
          cls = 'is-yours';
        }
      }
      el.textContent = text;
      li?.classList.toggle('is-answer', cls === 'is-answer');
      li?.classList.toggle('is-yours', cls === 'is-yours');
    }
  }, [resolved, answer, response, format]);

  // Declared after the effects that enable inputs, so a just-unlocked input can take focus.
  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    const form = formRef.current;
    const el =
      key === 'first-input'
        ? form?.querySelector<HTMLElement>('fieldset.answer-inputs input:not(:disabled)')
        : form?.querySelector<HTMLElement>(`[data-focus="${key}"]`);
    // Cleared either way, so a stale request can never move focus later.
    focusNext.current = null;
    if (el && !(el as HTMLButtonElement).disabled) el.focus();
  });

  function readResponse(): string {
    const form = formRef.current;
    if (!form) return '';
    const v = new FormData(form).get('answer');
    return typeof v === 'string' ? v : '';
  }

  async function save(next: SavedCard) {
    return tracked(() => saveNow(next));
  }

  async function saveNow(next: SavedCard) {
    try {
      const local = await import('../lib/local');
      await local.putSetting(cardKey(problemId), next);
    } catch {
      // Best effort, like every local write.
    }
  }

  async function log(event: AttemptEvent | null, resp: string | null, persist: Promise<boolean> | null) {
    if (!event) return;
    return tracked(() => logNow(event, resp, persist));
  }

  async function logNow(event: AttemptEvent, resp: string | null, persist: Promise<boolean> | null) {
    try {
      const local = await import('../lib/local');
      await local.logAttempts(
        [
          {
            problemId,
            event,
            response: resp,
            ctx: { format, source: 'on_screen', timingMode: 'visible_active', timeMs: activeMs() },
          },
        ],
        { releaseId, persist },
      );
    } catch {
      // Local storage is best effort (private mode, blocked IndexedDB); grading still works.
    }
  }

  function failMessage(err: unknown): string {
    return err instanceof ApiError ? err.message : `Something went wrong.${SAVED_ERROR}`;
  }

  async function onSubmit(e: Event) {
    e.preventDefault();
    if (busy || locked) return;
    // NFKC first, so full-width digits and letters from an IME are read as ASCII (GRD-A-05).
    const raw = readResponse().normalize('NFKC');
    const check = validateResponse(format, raw);
    if (!check.ok) {
      setError(
        format === 'mc5' ? 'Choose one of the answers A to E.' : 'Enter a whole number from 0 to 999.',
      );
      requestFocus('first-input');
      return;
    }
    if (check.value === null) {
      setError(format === 'mc5' ? 'Choose an answer first.' : 'Enter your answer first.');
      requestFocus('first-input');
      return;
    }
    const persist = persistInGesture();
    setError('');
    setBusy(true);
    const submitKey = card.phase === 'retry_offered' ? 'submit-retry' : 'submit';
    try {
      const reveal = gradeRevealFlag(card, OPTS);
      const reply = await grade([{ problem_id: problemId, response: check.value }], { reveal });
      const r = reply.results[0];
      const correct = r?.correct === true;
      const { state, event } = cardReducer(card, { type: 'graded', correct }, OPTS);
      let a: string | null = null;
      let msg: string;
      if (correct) {
        a = check.value;
        msg = 'Correct.';
        requestFocus('result');
      } else if (state.phase === 'resolved') {
        a = r?.answer ?? null;
        msg = 'Not quite.';
        requestFocus('result');
      } else {
        msg = 'Not quite.';
        requestFocus('try-again');
      }
      setCard(state);
      setRetrying(false);
      setAnswer(a);
      setResponse(check.value);
      setMessage(msg);
      void log(event, check.value, persist);
      void save({ v: 1, card: state, answer: a, response: check.value, message: msg, hints: hints.length });
    } catch (err) {
      setError(failMessage(err));
      requestFocus(submitKey);
    } finally {
      setBusy(false);
    }
  }

  function onTryAgain() {
    const form = formRef.current;
    if (!form) return;
    setRetrying(true);
    for (const el of form.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input')) {
      if (el.type === 'radio') el.checked = false;
      else el.value = '';
    }
    setMessage('Try again: one more answer, then the answer is shown.');
    requestFocus('first-input');
  }

  async function showAnswer(from: string) {
    setConfirmReveal(false);
    setBusy(true);
    try {
      const reply = await grade([{ problem_id: problemId, response: null }], { reveal: true });
      const a = reply.results[0]?.answer ?? null;
      const { state, event } = cardReducer(card, { type: 'show_answer' }, OPTS);
      const msg = a ? '' : 'The answer could not be loaded.';
      setCard(state);
      setAnswer(a);
      setMessage(msg);
      requestFocus('result');
      void log(event, null, null);
      void save({ v: 1, card: state, answer: a, response, message: msg, hints: hints.length });
    } catch (err) {
      setError(failMessage(err));
      requestFocus(from);
    } finally {
      setBusy(false);
    }
  }

  async function nextHint() {
    const level = hints.length + 1;
    setBusy(true);
    try {
      const reply = await solution(problemId, level);
      setHints([...hints, reply.html]);
      if (reply.levels) setHintLevels(reply.levels);
      const next = cardReducer(card, { type: 'ladder_hint' }, OPTS).state;
      setCard(next);
      setError('');
      requestFocus(`hint-${level}`);
      // Kept on the device at once: a reload before answering must not forget the hint (GRD-B-05).
      void save({ v: 1, card: next, answer, response, message, hints: level });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Only when the server says there is no such level does the *Hint* button go (UI-B-13).
        setHintLevels(hints.length);
        setError('There are no more hints for this problem.');
        requestFocus(card.phase === 'retry_offered' ? (retrying ? 'submit-retry' : 'try-again') : 'submit');
      } else {
        // The button stays, so "try again" has something to try again with.
        setError(err instanceof ApiError ? err.message : `The hint could not be loaded.${SAVED_ERROR}`);
        requestFocus('hint');
      }
    } finally {
      setBusy(false);
    }
  }

  async function loadSolution() {
    setBusy(true);
    try {
      setSolutionHtml((await solution(problemId, 0)).html);
      requestFocus('solution');
    } catch {
      setError('The solution could not be loaded. Try again.');
      requestFocus('show-solution');
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    const form = formRef.current;
    for (const el of form?.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input') ?? []) {
      if (el.type === 'radio') el.checked = false;
      else el.value = '';
    }
    setCard(initialCard);
    setAnswer(null);
    setResponse(null);
    setMessage('');
    setHints([]);
    setSolutionHtml(null);
    setRetrying(false);
    requestFocus('first-input');
    void save({ v: 1, card: initialCard, answer: null, response: null, message: '', hints: 0 });
  }

  const errId = `${problemId}-err`;
  const tone = message.startsWith('Correct')
    ? 'status-correct'
    : message.startsWith('Not quite')
      ? 'status-wrong'
      : '';
  return (
    <form
      ref={formRef}
      class="answer-form"
      data-local={pendingWrites > 0 ? 'saving' : 'idle'}
      onSubmit={onSubmit}
      noValidate
      aria-describedby={error ? errId : undefined}
    >
      {children}
      {error && (
        <p id={errId} class="field-error" role="alert">
          {error}
        </p>
      )}
      <p
        role="status"
        aria-live="polite"
        class={`result-line ${tone}`}
        data-testid="result"
        tabIndex={-1}
        data-focus="result"
      >
        {tone === 'status-correct' && <span aria-hidden="true">✓ </span>}
        {tone === 'status-wrong' && <span aria-hidden="true">✕ </span>}
        {message}
        {resolved && answer !== null && (
          <>
            {message ? ' ' : ''}The answer is <strong data-testid="answer">{shown(format, answer)}</strong>.
          </>
        )}
      </p>
      <div class="btn-row" data-testid="answer-actions">
        {!resolved && card.phase === 'unanswered' && (
          <button type="submit" class="btn btn-primary" disabled={busy} data-focus="submit">
            Submit
          </button>
        )}
        {!resolved && card.phase === 'retry_offered' && (
          <>
            {retrying ? (
              <button type="submit" class="btn btn-primary" disabled={busy} data-focus="submit-retry">
                Submit
              </button>
            ) : (
              <button
                type="button"
                class="btn btn-primary"
                onClick={onTryAgain}
                disabled={busy}
                data-focus="try-again"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              class="btn"
              onClick={() => showAnswer('show-answer')}
              disabled={busy}
              data-focus="show-answer"
            >
              Show answer
            </button>
          </>
        )}
        {!resolved && hints.length < hintLevels && (
          <button type="button" class="btn" onClick={nextHint} disabled={busy} data-focus="hint">
            {hints.length === 0 ? 'Hint' : 'Another hint'}
          </button>
        )}
        {!resolved && card.phase === 'unanswered' && !confirmReveal && (
          <button
            type="button"
            class="link-btn"
            onClick={() => {
              setConfirmReveal(true);
              requestFocus('confirm-show');
            }}
            data-focus="reveal-trigger"
          >
            Show answer without trying
          </button>
        )}
      </div>
      {confirmReveal && !resolved && (
        // biome-ignore lint/a11y/useSemanticElements: an inline confirmation, not a form fieldset
        <div class="notice" role="group" aria-label="Confirm showing the answer">
          <p>This counts as viewed: you'll see the answer, and this try won't count as solved.</p>
          <div class="btn-row">
            <button
              type="button"
              class="btn"
              onClick={() => showAnswer('confirm-show')}
              disabled={busy}
              data-focus="confirm-show"
            >
              Show the answer
            </button>
            <button
              type="button"
              class="btn"
              onClick={() => {
                setConfirmReveal(false);
                requestFocus('reveal-trigger');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {hints.length > 0 && (
        <ol class="hints" aria-label="Hints">
          {hints.map((h, i) => (
            <li key={i} tabIndex={-1} data-focus={`hint-${i + 1}`} dangerouslySetInnerHTML={{ __html: h }} />
          ))}
        </ol>
      )}
      {resolved && (
        <div class="result-panel">
          {techniques.length > 0 && (
            <p class="techniques" data-testid="techniques">
              <span class="label muted">Techniques: </span>
              {techniques.join(', ')}
            </p>
          )}
          {solutionHtml === null && (
            <button
              type="button"
              class="btn"
              onClick={loadSolution}
              disabled={busy}
              data-focus="show-solution"
            >
              Show our solution
            </button>
          )}
          {solutionHtml !== null && (
            <section
              class="solution-body"
              data-testid="solution"
              tabIndex={-1}
              data-focus="solution"
              aria-label="Our solution"
              dangerouslySetInnerHTML={{ __html: solutionHtml }}
            />
          )}
          <p>
            <button type="button" class="link-btn" onClick={startOver} data-testid="start-over">
              Try this problem again from the start
            </button>
          </p>
        </div>
      )}
    </form>
  );
}
