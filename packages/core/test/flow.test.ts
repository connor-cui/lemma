// §8.6 retry before reveal (AT-M1-04 flow, AT-M1-06 rework) and the §8.9.2 frontier strip.
import { describe, expect, it } from 'vitest';
import {
  type CardAction,
  type CardOptions,
  type CardState,
  cardReducer,
  type FrontierAttempt,
  frontier,
  frontierLine,
  gradeRevealFlag,
  initialCard,
  recordAttempt,
  reworkSummaryLine,
  reworkTargets,
} from '../src/index';

const on: CardOptions = { retryBeforeReveal: true };
const off: CardOptions = { retryBeforeReveal: false };

function run(actions: CardAction[], opts: CardOptions) {
  let state: CardState = initialCard;
  const events = [];
  for (const a of actions) {
    const r = cardReducer(state, a, opts);
    state = r.state;
    if (r.event) events.push(r.event);
  }
  return { state, events };
}

describe('retry before reveal (§8.6)', () => {
  it('first miss offers a retry with the answer hidden; second miss reveals it', () => {
    const after1 = run([{ type: 'graded', correct: false }], on);
    expect(after1.state.phase).toBe('retry_offered');
    expect(after1.state.answerVisible).toBe(false);
    expect(after1.state.solutionsVisible).toBe(false);
    expect(gradeRevealFlag(initialCard, on)).toBe(false);
    expect(gradeRevealFlag(after1.state, on)).toBe(true);

    const after2 = run(
      [
        { type: 'graded', correct: false },
        { type: 'graded', correct: false },
      ],
      on,
    );
    expect(after2.state).toMatchObject({ phase: 'resolved', resolvedBy: 'second_miss', answerVisible: true });
    expect(after2.events).toEqual([
      { kind: 'answer', correct: false, retry: false, hintsUsed: 0, techniqueHint: false },
      { kind: 'answer', correct: false, retry: true, hintsUsed: 0, techniqueHint: false },
    ]);
  });

  it('retry after the technique hint logs hints_used = 1 and scores y = 0.7', () => {
    const { events, state } = run(
      [{ type: 'graded', correct: false }, { type: 'technique_hint' }, { type: 'graded', correct: true }],
      on,
    );
    expect(state.resolvedBy).toBe('correct');
    const last = events[events.length - 1];
    expect(last).toEqual({ kind: 'answer', correct: true, retry: true, hintsUsed: 1, techniqueHint: true });
    const rec =
      last && recordAttempt(last, { format: 'mc5', source: 'on_screen', timeMs: 60_000, firstEver: true });
    expect(rec).toMatchObject({
      y: 0.7,
      s: 0.5,
      hints_used: 1,
      technique_hint: true,
      is_first: false,
      is_clean: false,
    });
  });

  it('Show answer after a miss resolves with no row; before answering it is revealed', () => {
    const after = run([{ type: 'graded', correct: false }, { type: 'show_answer' }], on);
    expect(after.state.resolvedBy).toBe('show_answer');
    expect(after.events[1]).toEqual({ kind: 'show_answer_after_miss' });
    const before = run([{ type: 'show_answer' }], on);
    expect(before.events).toEqual([{ kind: 'revealed' }]);
    expect(before.state.answerVisible).toBe(true);
  });

  it('with retry off, the first miss resolves and reveals', () => {
    const r = run([{ type: 'graded', correct: false }], off);
    expect(r.state).toMatchObject({ phase: 'resolved', answerVisible: true });
    expect(gradeRevealFlag(initialCard, off)).toBe(true);
  });

  it('resolved cards ignore further actions', () => {
    const r = run(
      [
        { type: 'graded', correct: true },
        { type: 'graded', correct: false },
      ],
      on,
    );
    expect(r.events).toHaveLength(1);
    expect(r.state.graded).toBe(1);
  });

  it('rework reopens only ✕ rows', () => {
    expect(reworkTargets([true, false, null, false, true])).toEqual([1, 3]);
    expect(reworkSummaryLine([true, false, true])).toBe('Reworked: 2 of 3 fixed');
  });
});

describe('frontier (§8.9.2)', () => {
  const DAY = 86_400_000;
  const now = 100 * DAY;
  const mk = (n: number, daysAgo: number, correct: boolean | null, isFirst = true): FrontierAttempt => ({
    n,
    ts: now - daysAgo * DAY,
    isFirst,
    correct,
  });

  it('buckets first attempts into last 30 vs previous 30 days', () => {
    const attempts: FrontierAttempt[] = [
      // #16–20 previous window: 2 of 5
      mk(16, 40, true),
      mk(17, 40, false),
      mk(18, 45, true),
      mk(19, 50, false),
      mk(20, 55, null),
      // #16–20 current window: 3 of 5, one blank
      mk(16, 2, true),
      mk(17, 3, true),
      mk(18, 4, true),
      mk(19, 5, false),
      mk(20, 6, null),
      // ignored: re-attempt, too old
      mk(16, 1, true, false),
      mk(16, 70, true),
      // #1–5 current: 2 attempts only
      mk(1, 1, true),
      mk(2, 1, true),
    ];
    const strip = frontier('amc10', attempts, now);
    expect(strip.map((b) => [b.lo, b.hi])).toEqual([
      [1, 5],
      [6, 10],
      [11, 15],
      [16, 20],
      [21, 25],
    ]);
    const b16 = strip[3];
    expect(b16?.current).toEqual({ n: 5, correct: 3, omits: 1, accuracy: 0.6 });
    expect(b16?.previous).toEqual({ n: 5, correct: 2, omits: 1, accuracy: 0.4 });
    expect(b16 && frontierLine(b16)).toBe('#16–20: 40% → 60% (5 problems; 1 left blank)');
    const b1 = strip[0];
    expect(b1?.current.accuracy).toBeNull();
    expect(b1 && frontierLine(b1)).toBe('#1–5: not enough yet (2 problems)');
    expect(frontier('aime', [], now)).toHaveLength(3);
  });
});
