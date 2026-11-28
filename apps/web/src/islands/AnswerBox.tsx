// AnswerBox (§9.4.5, §8.6): on-screen grading with retry before reveal. The choices (or the AIME
// field) arrive as static slot HTML; this island owns submit, the result panel and the reveal gate.
// A miss shows "Not (C). One try left." with the choices (or the field) still live and the missed one
// marked "Tried": the next pick plus Submit grades the retry, with no extra *Try again* step (UX round 2).
// The answer appears after a second miss or on request. Grades come from /api/grade (reveal:false on the first try, so no answer in the JSON).
//
// Focus (§9.9 keyboard paths, UI-A-03): every action that removes or disables the control it was
// started from moves focus on purpose, to the next thing to act on or to the line that reports what
// happened. The card is kept on this device (settings `card:<problem_id>`), so a reload resumes it
// instead of offering fresh tries (GRD-A-12). Taking a hint saves the card too, so a reload between a
// hint and the answer still logs the answer with its hints (GRD-B-05, §8.3): a saved card that is
// unanswered but has hints is restored, and the hints shown are fetched again.
//
// Technique tags are hint level 2 (§8.6), so they appear only after resolution (CONTRACTS round-B
// rule 4). The result line sits above the action row, so on a phone it is in view next to Submit
// (UI-B-03).
import { type CardState, cardReducer, gradeRevealFlag, initialCard } from '@trainer/core/attempt/flow';
import type { AttemptEvent } from '@trainer/core/attempt/outcome';
import { validateResponse } from '@trainer/core/grading';
import { compareCards } from '@trainer/local/concurrent';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import ExternalLink from '../components/ExternalLink';
import Glyph from '../components/Glyph';
import SaveNotice from '../components/SaveNotice';
import { ApiError, grade, solution } from '../lib/api';
import { solutionLinkText } from '../lib/formats';
import { readRecord } from '../lib/idb-read';
import { loadPersistFlag, persistInGesture } from '../lib/persist';
import { enqueue, resumeStashed, warmSaver } from '../lib/saver';
import { onTabMessage, tellTabs } from '../lib/tabsync';
import { LazySolution } from './solution/lazy';

interface Props {
  problemId: string;
  format: 'mc5' | 'int_0_999';
  releaseId: string;
  /** Technique names, shown once the problem is resolved (never before: they are hint level 2). */
  techniques?: string[];
  children?: ComponentChildren;
  /**
   * Ladder hints the problem has (default 2, Tier O). Tier C contest problems have none (M2 CONTRACTS
   * "Problem pages": no hint ladder), so the *Hint* button never shows.
   */
  hintLevels?: number;
  /** Tier C: the source page's problem section, linked as "Solution on AoPS ↗" for more solutions. */
  solutionUrl?: string;
  /**
   * The problem has a written solution behind /api/solution (default: Tier O originals, i.e. no
   * solutionUrl). Tier C pages pass the build's has_solution flag. Opening it before an attempt is a
   * reveal, confirmed and logged exactly as *Show answer without trying*.
   */
  hasSolution?: boolean;
  /** Told once per resolution (the shuffler's streak): solved, missed twice, or shown. */
  onResolved?: (r: { correct: boolean; revealed: boolean }) => void;
  /**
   * Offer fresh tries even when this device holds a resolved card (the shuffler serving a missed problem
   * again): the card starts over with a later epoch, exactly as *Try this problem again from the start*.
   */
  fresh?: boolean;
  /** Keys work while focus is anywhere outside a text field, not only inside the panel (the shuffler). */
  keysFrom?: 'panel' | 'page';
  /**
   * The next problem in the same exam (problem pages). Once the card is resolved it is the one filled
   * button, so a solve leads somewhere (visual critics FI-02).
   */
  nextHref?: string;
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
  /** Bumped by *Try this problem again from the start*, so a fresh start wins over an older card (TEC-13). */
  epoch?: number;
  /** The first, missed answer: it keeps its "Tried" mark after the card is resolved (CMPR-05). */
  tried?: string | null;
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

export default function AnswerBox({
  problemId,
  format,
  releaseId,
  techniques = [],
  children,
  hintLevels: levels = 2,
  solutionUrl,
  hasSolution: hasSol = !solutionUrl,
  onResolved,
  fresh = false,
  keysFrom = 'panel',
  nextHref,
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [card, setCard] = useState<CardState>(initialCard);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [response, setResponse] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** A grade in flight: Submit shows "Checking…" and keeps its width (visual spec §3.1). The ref also
   *  stops a second submit that lands before the re-render (a double tap). */
  const [grading, setGrading] = useState(false);
  const gradingRef = useRef(false);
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
  /** The reveal being confirmed: the answer alone, or the answer with its solution. */
  const [confirmReveal, setConfirmReveal] = useState<false | 'answer' | 'solution'>(false);
  /**
   * False in the server-rendered HTML and until this island runs (TB-03): every action button is
   * disabled, and the form has method="dialog", so a click before hydration can never submit the page
   * natively (a GET that reloaded it and lost the answer).
   */
  const [hydrated, setHydrated] = useState(false);
  /** When the last grade landed: a second tap within 500 ms (a double tap on Submit) is ignored (VB-01). */
  // -Infinity, not 0: performance.now() starts at page load, so a restored card's Try again pressed in the
  // first half second after a reload must not count as the second tap of a double tap.
  const gradedAt = useRef(Number.NEGATIVE_INFINITY);
  const [hints, setHints] = useState<string[]>([]);
  const [hintLevels, setHintLevels] = useState(levels);
  const [solutionOpen, setSolutionOpen] = useState(false);
  /** Cleared when the server says there is no solution, so the control goes. */
  const [hasSolution, setHasSolution] = useState(hasSol);
  const epochRef = useRef(0);
  /** The choice (or integer) currently entered, for the action bar's "(B) selected". */
  const [selected, setSelected] = useState<string | null>(null);
  /** The first missed answer, kept marked "Tried" after resolution (CMPR-05). */
  const [tried, setTried] = useState<string | null>(null);
  /** A range error for the AIME field, shown under the field itself (CMPR-03). */
  const [fieldError, setFieldError] = useState('');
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
    // Writes this tab could not save before a reload go first (TEC-02).
    void resumeStashed()
      .then(() => readRecord<{ value: SavedCard | null }>('settings', cardKey(problemId)))
      .then((rec) => {
        const saved = rec?.value;
        if (!alive || !restorable(saved)) return;
        if (fresh && saved.card.phase === 'resolved') {
          // Served again on purpose: a later epoch wins over the stored card everywhere (TEC-13).
          epochRef.current = (saved.epoch ?? 0) + 1;
          void save({ v: 1, card: initialCard, answer: null, response: null, message: '', hints: 0 });
          return;
        }
        applySaved(saved, () => alive);
      });
    return () => {
      alive = false;
    };
  }, [problemId]);

  /** Shows a saved card: on restore, and when another tab got further on this problem (TEC-13). */
  function applySaved(saved: SavedCard, alive: () => boolean = () => true) {
    epochRef.current = saved.epoch ?? 0;
    setCard(saved.card);
    setAnswer(saved.answer);
    setResponse(saved.response);
    setMessage(saved.message);
    setTried(saved.tried ?? (saved.card.phase === 'retry_offered' ? saved.response : null));
    // A card waiting for its retry comes back with nothing picked: the missed choice is marked "Tried".
    const shownResponse = saved.card.phase === 'retry_offered' ? null : saved.response;
    const form = formRef.current;
    if (form) {
      for (const el of form.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input')) {
        if (el.type === 'radio') el.checked = shownResponse !== null && el.value === shownResponse;
        else el.value = saved.response ?? '';
      }
    }
    setSelected(shownResponse);
    if ((saved.hints ?? saved.card.hintsUsed) === 0) setHints([]);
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
        if (alive() && got.length > 0) setHints(got);
      })();
    }
  }

  /** The card this tab shows, in the shape compareCards orders. */
  const mineRef = useRef<{ epoch: number; card: CardState; hints: number }>({
    epoch: 0,
    card: initialCard,
    hints: 0,
  });

  /**
   * Re-reads the card (TEC-13): when it is visible again, gets focus, a message from another tab, or
   * before grading. Adopts the stored card when it is further along. Returns true if it adopted one.
   */
  async function refreshCard(): Promise<boolean> {
    const rec = await readRecord<{ value: SavedCard | null }>('settings', cardKey(problemId));
    const stored = rec?.value;
    if (stored?.v !== 1 || compareCards(stored, mineRef.current) <= 0) return false;
    applySaved(stored);
    return true;
  }

  useEffect(() => {
    setHydrated(true);
    // A choice made before hydration is picked up (TB-03).
    syncSelected();
    // Keyboard users get the choice ring even where WebKit doesn't match :focus-visible after arrow
    // keys (WB-02): a flag on <html> while the keyboard is in use.
    const root = document.documentElement;
    const onKey = () => {
      root.dataset.kbd = '1';
    };
    const onPointer = () => {
      delete root.dataset.kbd;
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshCard();
    };
    const onFocus = () => void refreshCard();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    const off = onTabMessage((m) => {
      if (m.kind === 'card' && m.id === problemId) void refreshCard();
    });
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      off();
    };
  }, [problemId]);

  const activeMs = () => {
    const a = active.current;
    return a.ms + (a.since ? performance.now() - a.since : 0);
  };

  const resolved = card.phase === 'resolved';
  mineRef.current = { epoch: epochRef.current, card, hints: hints.length };
  // After a miss the inputs stay live for the one retry (§8.6 step 1, UX round 2); only resolution locks.
  const locked = resolved;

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
      // The choice already tried stays marked through the retry (VB-08) and after (CMPR-05).
      if (!cls && letter === (card.phase === 'retry_offered' ? response : tried)) {
        text = 'Tried';
        cls = 'is-tried';
      }
      el.textContent = text;
      li?.classList.toggle('is-answer', cls === 'is-answer');
      li?.classList.toggle('is-yours', cls === 'is-yours');
      li?.classList.toggle('is-tried', cls === 'is-tried');
    }
  }, [resolved, answer, response, format, card.phase, tried]);

  // The AIME field's own error (CMPR-03): message under the field, aria-invalid on it.
  useEffect(() => {
    const form = formRef.current;
    if (!form || format === 'mc5') return;
    const input = form.querySelector<HTMLInputElement>('fieldset.answer-inputs input');
    const msg = form.querySelector<HTMLElement>('[data-field-error]');
    if (!input || !msg) return;
    msg.textContent = fieldError;
    msg.hidden = fieldError === '';
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== msg.id);
    if (fieldError) {
      input.setAttribute('aria-invalid', 'true');
      ids.push(msg.id);
    } else input.removeAttribute('aria-invalid');
    input.setAttribute('aria-describedby', ids.join(' '));
  }, [fieldError, format]);

  // Declared after the effects that enable inputs, so a just-unlocked input can take focus. The request
  // is retried on the next frames until the target exists, is enabled and really holds focus (TA-04,
  // TA-05): WebKit can't focus a control in the commit that inserts it under display:contents, and a
  // button can still be disabled={busy} for one render. A newer request cancels an older one.
  const focusToken = useRef(0);
  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = null;
    const token = ++focusToken.current;
    let tries = 0;
    const attempt = () => {
      if (token !== focusToken.current) return;
      const form = formRef.current;
      const el =
        key === 'first-input'
          ? form?.querySelector<HTMLElement>('fieldset.answer-inputs input:not(:disabled)')
          : form?.querySelector<HTMLElement>(`[data-focus="${key}"]`);
      if (el && !(el as HTMLButtonElement).disabled) {
        // No browser scroll on focus (VB-02: Chromium docked the sticky bar by scrolling the page); a
        // minimal scroll only when the target is really hidden.
        el.focus({ preventScroll: true });
        if (document.activeElement === el) revealIfHidden(el);
      }
      if (el && document.activeElement === el) return;
      if (++tries < 30) requestAnimationFrame(attempt);
    };
    attempt();
  });

  /** Scrolls `el` (or its choice tile) into view only if it is off screen or under the top bar or the
   *  sticky action bar; never for controls in the sticky bar itself (VB-02, WB-02). */
  function revealIfHidden(el: HTMLElement) {
    const bar = el.closest<HTMLElement>('.answer-bar');
    if (bar && getComputedStyle(bar).position === 'sticky') return;
    const target = el.closest<HTMLElement>('.choice') ?? el;
    const r = target.getBoundingClientRect();
    const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
    const formBar = formRef.current?.querySelector<HTMLElement>('.answer-bar');
    // An obstruction only when it is pinned to the bottom of the screen (CMPR-01).
    const cs = formBar ? getComputedStyle(formBar) : null;
    const sticky = formBar && cs?.position === 'sticky' && cs.bottom !== 'auto';
    const bottom = sticky ? formBar.getBoundingClientRect().top : window.innerHeight;
    if (r.top >= Math.max(0, top) - 1 && r.bottom <= bottom + 1) return;
    if (r.bottom > bottom) window.scrollBy(0, r.bottom - bottom + 8);
    else window.scrollBy(0, r.top - Math.max(0, top) - 8);
  }

  function onFocusIn(e: FocusEvent) {
    warmSaver();
    const t = e.target as HTMLElement;
    // Keyboard focus only (CMPR-01): a mouse press must never scroll the tile out from under the pointer.
    const keyboard = document.documentElement.dataset.kbd === '1' || t.matches(':focus-visible');
    if (keyboard && t instanceof HTMLInputElement && t.closest('fieldset.answer-inputs')) revealIfHidden(t);
  }

  function readResponse(): string {
    const form = formRef.current;
    if (!form) return '';
    const v = new FormData(form).get('answer');
    return typeof v === 'string' ? v : '';
  }

  async function save(next: SavedCard) {
    return tracked(() => saveNow(next));
  }

  // Queued: a failed write waits and retries, and SaveNotice says so (TEC-02).
  function saveNow(next: SavedCard) {
    const value: SavedCard = { ...next, epoch: epochRef.current };
    return enqueue(
      { op: 'card', key: cardKey(problemId), value },
      {
        done: (kept) => {
          // Another tab got further: show its card instead of this one (TEC-13).
          if (kept && compareCards(kept as SavedCard, value) > 0) applySaved(kept as SavedCard);
          else tellTabs({ kind: 'card', id: problemId });
        },
      },
    );
  }

  async function log(event: AttemptEvent | null, resp: string | null, persist: Promise<boolean> | null) {
    if (!event) return;
    return tracked(() => logNow(event, resp, persist));
  }

  function logNow(event: AttemptEvent, resp: string | null, persist: Promise<boolean> | null) {
    return enqueue(
      {
        op: 'log',
        releaseId,
        items: [
          {
            problemId,
            event,
            response: resp,
            ctx: { format, source: 'on_screen', timingMode: 'visible_active', timeMs: activeMs() },
          },
        ],
      },
      { persist },
    );
  }

  function failMessage(err: unknown): string {
    return err instanceof ApiError ? err.message : `Something went wrong.${SAVED_ERROR}`;
  }

  async function onSubmit(e: Event) {
    e.preventDefault();
    if (busy || locked || gradingRef.current) return;
    // The second tap of a double tap on Submit must not grade the retry (VB-01).
    if (card.phase === 'retry_offered' && performance.now() - gradedAt.current < 500) return;
    // NFKC first, so full-width digits and letters from an IME are read as ASCII (GRD-A-05).
    const raw = readResponse().normalize('NFKC');
    const check = validateResponse(format, raw);
    // Field errors go under the AIME field (CMPR-03); choice errors stay in the action bar.
    const fail = (msg: string) => {
      if (format === 'mc5') setError(msg);
      else {
        setError('');
        setFieldError(msg);
      }
      requestFocus('first-input');
    };
    if (!check.ok) {
      fail(format === 'mc5' ? 'Choose one of the answers A to E.' : 'Enter a whole number from 0 to 999.');
      return;
    }
    if (check.value === null) {
      fail(
        card.phase === 'retry_offered'
          ? format === 'mc5'
            ? 'Choose another answer first.'
            : 'Enter another answer first.'
          : format === 'mc5'
            ? 'Choose an answer first.'
            : 'Enter your answer first.',
      );
      return;
    }
    // The retry is never spent on the answer that just missed.
    if (card.phase === 'retry_offered' && tried !== null && check.value === tried) {
      fail(
        `You already tried ${shown(format, tried)}. ${format === 'mc5' ? 'Choose' : 'Enter'} a different answer.`,
      );
      return;
    }
    const persist = persistInGesture();
    setError('');
    setFieldError('');
    setBusy(true);
    setGrading(true);
    gradingRef.current = true;
    // Another tab may have answered this problem meanwhile: show that instead of grading again (TEC-13).
    if (await refreshCard()) {
      setBusy(false);
      setGrading(false);
      gradingRef.current = false;
      setError('This problem was answered in another tab, so this page now shows where it stands.');
      requestFocus('result');
      return;
    }
    const submitKey = 'submit';
    try {
      const reveal = gradeRevealFlag(card, OPTS);
      const reply = await grade([{ problem_id: problemId, response: check.value }], { reveal });
      const r = reply.results[0];
      const correct = r?.correct === true;
      const { state, event } = cardReducer(card, { type: 'graded', correct }, OPTS);
      let a: string | null = null;
      let msg: string;
      // Result copy (visual spec §3.5): "Correct.", "Not (C). One try left.", "Not (C)." and the answer.
      if (correct) {
        a = check.value;
        msg = 'Correct.';
        requestFocus('result');
      } else if (state.phase === 'resolved') {
        a = r?.answer ?? null;
        msg = `Not ${shown(format, check.value)}.`;
        requestFocus('result');
      } else {
        msg = `Not ${shown(format, check.value)}. One try left.`;
        // Focus stays where it is (Submit, or the field after Enter): the next pick grades the retry.
      }
      gradedAt.current = performance.now();
      if (state.phase === 'resolved') onResolved?.({ correct, revealed: false });
      setCard(state);
      setAnswer(a);
      setResponse(check.value);
      setMessage(msg);
      if (!correct && state.phase === 'retry_offered') {
        // The miss stays marked ("Tried"); the choices are cleared for the retry. The field keeps the
        // number, selected, so typing replaces it.
        const form = formRef.current;
        for (const el of form?.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input') ?? []) {
          if (el.type === 'radio') el.checked = false;
          else if (document.activeElement === el) el.select();
        }
        setSelected(format === 'mc5' ? null : check.value);
      }
      void log(event, check.value, persist);
      const firstMiss = !correct && state.phase === 'retry_offered' ? check.value : tried;
      setTried(firstMiss);
      void save({
        v: 1,
        card: state,
        answer: a,
        response: check.value,
        message: msg,
        hints: hints.length,
        tried: firstMiss,
      });
    } catch (err) {
      setError(failMessage(err));
      requestFocus(submitKey);
    } finally {
      setBusy(false);
      setGrading(false);
      gradingRef.current = false;
    }
  }

  async function showAnswer(from: string, withSolution = false) {
    setConfirmReveal(false);
    setBusy(true);
    try {
      const reply = await grade([{ problem_id: problemId, response: null }], { reveal: true });
      const a = reply.results[0]?.answer ?? null;
      const { state, event } = cardReducer(card, { type: 'show_answer' }, OPTS);
      const msg = a ? '' : 'The answer could not be loaded.';
      onResolved?.({ correct: false, revealed: true });
      setCard(state);
      setAnswer(a);
      setMessage(msg);
      if (withSolution) setSolutionOpen(true);
      else requestFocus('result');
      void log(event, null, null);
      void save({ v: 1, card: state, answer: a, response, message: msg, hints: hints.length, tried });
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
      void save({ v: 1, card: next, answer, response, message, hints: level, tried });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Only when the server says there is no such level does the *Hint* button go (UI-B-13).
        setHintLevels(hints.length);
        setError('There are no more hints for this problem.');
        requestFocus('submit');
      } else {
        // The button stays, so "try again" has something to try again with.
        setError(err instanceof ApiError ? err.message : `The hint could not be loaded.${SAVED_ERROR}`);
        requestFocus('hint');
      }
    } finally {
      setBusy(false);
    }
  }

  function syncSelected() {
    setFieldError('');
    const v = readResponse().trim();
    setSelected(v === '' ? null : v);
  }

  /** "Choose an answer ↓": brings the choices into view and puts focus on the first one. */
  function goToChoices() {
    const form = formRef.current;
    const first = form?.querySelector<HTMLElement>('fieldset.answer-inputs input:not(:disabled)');
    form?.querySelector('fieldset.answer-inputs')?.scrollIntoView({ block: 'start' });
    first?.focus({ preventScroll: true });
  }

  /**
   * Keys inside the answer panel (layout spec §2: A–E, Enter, H). Active only while focus is in the
   * panel, so single-letter keys never fire from elsewhere on the page (WCAG 2.1.4); never in a text
   * field (the AIME box takes digits).
   */
  function onKeys(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement && t.type === 'text') return;
    if (t instanceof HTMLTextAreaElement) return;
    const k = e.key.toUpperCase();
    if (format === 'mc5' && !locked && /^[A-E]$/.test(k)) {
      const r = formRef.current?.querySelector<HTMLInputElement>(
        `fieldset.answer-inputs input[type="radio"][value="${k}"]`,
      );
      if (!r || r.disabled) return;
      e.preventDefault();
      r.checked = true;
      r.focus();
      syncSelected();
    } else if (k === 'H' && !resolved && hints.length < hintLevels && !busy) {
      e.preventDefault();
      void nextHint();
    }
  }

  // The shuffler's keys (A–E, H) also work from the page (the body, or a heading the page focused), so a
  // fresh problem needs no click first. Never from a control, a link or a dialog.
  useEffect(() => {
    if (keysFrom !== 'page') return;
    const onDoc = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (formRef.current?.contains(t)) return;
      if (t?.closest('a, button, input, select, textarea, summary, dialog, [contenteditable]')) return;
      onKeys(e);
    };
    document.addEventListener('keydown', onDoc);
    return () => document.removeEventListener('keydown', onDoc);
  });

  function startOver() {
    const form = formRef.current;
    // Land on the choices in both engines (VB-11); focus then needs no scroll.
    form?.querySelector('fieldset.answer-inputs')?.scrollIntoView({ block: 'start' });
    for (const el of form?.querySelectorAll<HTMLInputElement>('fieldset.answer-inputs input') ?? []) {
      if (el.type === 'radio') el.checked = false;
      else el.value = '';
    }
    setCard(initialCard);
    setAnswer(null);
    setResponse(null);
    setMessage('');
    setHints([]);
    setSolutionOpen(false);
    setTried(null);
    setSelected(null);
    epochRef.current += 1;
    requestFocus('first-input');
    void save({ v: 1, card: initialCard, answer: null, response: null, message: '', hints: 0 });
  }

  const errId = `${problemId}-err`;
  const tone = message.startsWith('Correct')
    ? 'status-correct'
    : message.startsWith('Not ')
      ? 'status-wrong'
      : '';
  // The lead sentence ("Correct.", "Not (C).") is set in 600, the rest in 400 (§3.5).
  const lead = /^(Correct\.|Not [^.]*\.)(.*)$/.exec(message);
  const revealedOnly = resolved && answer !== null && message === '';
  const hasSelection = selected !== null && selected !== '';
  return (
    <form
      ref={formRef}
      class={`answer-form${resolved ? ' is-resolved' : ''}`}
      data-local={pendingWrites > 0 || busy ? 'saving' : 'idle'}
      data-graded={tone === 'status-wrong' ? 'wrong' : tone === 'status-correct' ? 'correct' : undefined}
      method="dialog"
      onSubmit={onSubmit}
      onFocusIn={onFocusIn}
      onChange={syncSelected}
      onInput={syncSelected}
      onKeyDown={onKeys}
      noValidate
      aria-describedby={error ? errId : undefined}
    >
      {children}
      <SaveNotice />
      {/* The action bar (layout spec §2): sticky at the bottom of the screen below 1024 px, part of the
          sticky aside above. Selection (or the error, never hidden under the bar: VA-02), result line and
          the primary action; never the Hint button. One row in every normal state (VA-01). */}
      <div class="answer-bar" data-testid="answer-bar">
        {error && (
          <p id={errId} class="field-error" role="alert">
            {error}
          </p>
        )}
        {!error &&
          !resolved &&
          (card.phase === 'unanswered' || (selected !== null && selected !== response)) && (
            <p class="answer-bar-status" data-testid="bar-status">
              {selected ? (
                <span data-testid="selected">{shown(format, selected)} selected</span>
              ) : (
                <button type="button" class="btn-tertiary" onClick={goToChoices} data-testid="choose-answer">
                  {format === 'mc5' ? 'Choose' : 'Enter'}
                  <span class="visually-hidden">{format === 'mc5' ? ' an answer' : ' your answer'}</span>
                  <span aria-hidden="true"> ↓</span>
                </button>
              )}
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
          {tone === 'status-correct' && (
            <span class="result-glyph" aria-hidden="true">
              <Glyph name="check" />{' '}
            </span>
          )}
          {tone === 'status-wrong' && (
            <span class="result-glyph" aria-hidden="true">
              <Glyph name="cross" />{' '}
            </span>
          )}
          {lead ? (
            <>
              <span class="result-lead">{lead[1]}</span>
              {lead[2]}
            </>
          ) : (
            message
          )}
          {/* Shown without trying: the plain line, on the quiet banner (one answer line, UI-A-18). */}
          {resolved && answer !== null && (
            <>
              {revealedOnly ? '' : ' '}
              The answer is <strong data-testid="answer">{shown(format, answer)}</strong>.
            </>
          )}
        </p>
        <div class="btn-row bar-actions" data-testid="answer-actions">
          {!resolved && (
            <button
              type="submit"
              class="btn btn-primary btn-submit"
              disabled={!hydrated}
              data-empty={hydrated && !hasSelection ? 'true' : undefined}
              aria-busy={grading ? 'true' : undefined}
              data-focus="submit"
              key="submit"
            >
              {grading ? 'Checking…' : 'Submit'}
            </button>
          )}
        </div>
      </div>
      {/* Hint and the reveal live apart from Submit, so a miss-tap can’t take a hint (layout spec §2). */}
      <div class="btn-row answer-secondary">
        {card.phase === 'retry_offered' && !resolved && (
          <p class="retry-note label muted" data-testid="retry-note">
            One more answer, then the answer is shown.
          </p>
        )}
        {!resolved && hints.length < hintLevels && (
          <button type="button" class="btn" onClick={nextHint} disabled={busy || !hydrated} data-focus="hint">
            {hints.length === 0 ? 'Hint' : 'Another hint'}
          </button>
        )}
        {/* After a miss, Show answer is here, away from where Submit was, and always confirmed (VB-01). */}
        {!resolved && !confirmReveal && (
          <button
            type="button"
            class="btn btn-reveal"
            disabled={!hydrated}
            onClick={() => {
              setConfirmReveal('answer');
              requestFocus('confirm-show');
            }}
            data-focus="reveal-trigger"
          >
            {card.phase === 'unanswered' ? 'Show answer without trying' : 'Show answer'}
          </button>
        )}
        {!resolved && !confirmReveal && hasSolution && (
          <button
            type="button"
            class="btn btn-reveal btn-solution"
            disabled={!hydrated}
            onClick={() => {
              setConfirmReveal('solution');
              requestFocus('confirm-show');
            }}
            data-focus="solution-trigger"
          >
            Show solution
          </button>
        )}
      </div>
      {confirmReveal && !resolved && (
        // biome-ignore lint/a11y/useSemanticElements: an inline confirmation, not a form fieldset
        <div class="reveal-confirm" role="group" aria-label="Confirm showing the answer">
          <p>
            {card.phase === 'unanswered' ? 'This counts as viewed: y' : 'Y'}
            {`ou’ll see the ${confirmReveal === 'solution' ? 'solution and the ' : ''}answer, and this `}
            {card.phase === 'unanswered'
              ? 'try won’t count as solved.'
              : 'problem won’t count as solved. You still have one try.'}
          </p>
          <div class="btn-row">
            <button
              type="button"
              class="btn btn-primary"
              onClick={() => showAnswer('confirm-show', confirmReveal === 'solution')}
              disabled={busy}
              data-focus="confirm-show"
            >
              {confirmReveal === 'solution' ? 'Show the solution' : 'Show the answer'}
            </button>
            <button
              type="button"
              class="btn"
              onClick={() => {
                requestFocus(confirmReveal === 'solution' ? 'solution-trigger' : 'reveal-trigger');
                setConfirmReveal(false);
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
          {nextHref && (
            <p class="next-problem">
              <a class="btn btn-primary" href={nextHref} rel="next" data-testid="next-problem">
                Next problem <Glyph name="right" />
              </a>
            </p>
          )}
          {techniques.length > 0 && (
            <p class="techniques" data-testid="techniques">
              <span class="label muted">Techniques: </span>
              {techniques.join(', ')}
            </p>
          )}
          {solutionUrl && (
            <p class="solution-link">
              <ExternalLink href={solutionUrl} class="ext btn-tertiary">
                {solutionLinkText(solutionUrl)} <span aria-hidden="true">↗</span>
              </ExternalLink>
            </p>
          )}
          {hasSolution && !solutionOpen && (
            <button
              type="button"
              class="btn"
              onClick={() => setSolutionOpen(true)}
              data-focus="show-solution"
            >
              {solutionUrl ? 'Show solution' : 'Show our solution'}
            </button>
          )}
          {solutionOpen && (
            <LazySolution
              problemId={problemId}
              autoFocus
              showMore={!solutionUrl}
              onNone={() => setHasSolution(false)}
            />
          )}
          <p>
            <button type="button" class="btn-tertiary" onClick={startOver} data-testid="start-over">
              Try this problem again from the start
            </button>
          </p>
        </div>
      )}
      {format === 'mc5' && (
        <p class="kbd-hints label muted">
          Keys here: <kbd>A</kbd>–<kbd>E</kbd> choose · <kbd>Enter</kbd> submit
          {hintLevels > 0 && (
            <>
              {' '}
              · <kbd>H</kbd> hint
            </>
          )}
        </p>
      )}
    </form>
  );
}
