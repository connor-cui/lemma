import { describe, expect, it } from 'vitest';
import type { KeyTable } from '../src/lib/grade';
import {
  bandOf,
  boardOrder,
  cleanNickname,
  dailyPick,
  fmtDuration,
  type MiniPool,
  miniDay,
  nicknameProblem,
  practicePick,
} from '../src/lib/mini';
import { handleMiniBoard, handleMiniStart, handleMiniSubmit, type MiniDb } from '../src/lib/mini-server';

const band = (b: number) => Array.from({ length: 8 }, (_, i) => `amc10-20${10 + i}a-${b * 5 + 1}`);
const pool: MiniPool = {
  amc8: [band(0), band(1), band(2), band(3), band(4)],
  amc10: [band(0), band(1), band(2), band(3), band(4)],
  amc12: [band(0), band(1), band(2), band(3), band(4)],
  aime: [band(0), band(1), band(2), band(3), band(4)],
};
const keys: KeyTable = Object.fromEntries(
  Object.values(pool.amc10)
    .flat()
    .map((id) => [id, { format: 'mc5' as const, answer: 'B' }]),
);

describe('mini picks', () => {
  it('bands follow the exam: #1–5 → 0 … #21–25 → 4; AIME in threes', () => {
    expect([1, 5, 6, 20, 21, 25].map((n) => bandOf(n, 25))).toEqual([0, 0, 1, 3, 4, 4]);
    expect([1, 3, 4, 13, 15].map((n) => bandOf(n, 15))).toEqual([0, 0, 1, 4, 4]);
  });

  it("today's five: one per band, the same for the same day, level and salt", () => {
    const a = dailyPick(pool, 'amc10', '2026-11-25', 's');
    expect(a).toHaveLength(5);
    for (const [b, id] of a.entries()) expect(pool.amc10[b]).toContain(id);
    expect(dailyPick(pool, 'amc10', '2026-11-25', 's')).toEqual(a);
    const days = ['2026-11-26', '2026-11-27', '2026-11-28'].map((d) =>
      dailyPick(pool, 'amc10', d, 's').join(),
    );
    expect(new Set([a.join(), ...days]).size).toBeGreaterThan(1);
  });

  it('a practice draw avoids problems already seen while it can', () => {
    const seen = new Set(pool.amc10[0]?.slice(0, 7));
    const ids = practicePick(pool, 'amc10', seen, () => 0.99);
    expect(ids[0]).toBe(pool.amc10[0]?.[7]);
  });

  it('the day is US Eastern', () => {
    expect(miniDay(new Date('2026-11-26T03:00:00Z'))).toBe('2026-11-25');
    expect(miniDay(new Date('2026-11-26T06:00:00Z'))).toBe('2026-11-26');
  });

  it('nicknames: 3–20 safe characters, nothing blocked', () => {
    expect(cleanNickname('  Prime   Time_42 ')).toBe('Prime Time_42');
    expect(cleanNickname('ab')).toBeNull();
    expect(cleanNickname('<script>')).toBeNull();
    expect(cleanNickname('xXshitXx')).toBeNull();
    expect(nicknameProblem('')).toBeNull();
    expect(nicknameProblem('a!b')).toMatch(/only/);
  });

  it('board order: more correct, then faster; durations read as clocks', () => {
    const rows = [
      { nickname: 'a', score: 3, ms: 100 },
      { nickname: 'b', score: 4, ms: 900 },
      { nickname: 'c', score: 4, ms: 500 },
    ];
    expect(rows.sort(boardOrder).map((r) => r.nickname)).toEqual(['c', 'b', 'a']);
    expect(fmtDuration(247_000)).toBe('4:07');
    expect(fmtDuration(3_723_000)).toBe('1:02:03');
  });
});

/** Just enough of D1 for the four statements the routes use. */
function fakeDb() {
  type Row = Record<string, unknown>;
  const rows: Row[] = [];
  const db: MiniDb = {
    prepare(sql: string) {
      return {
        bind(...v: unknown[]) {
          return {
            async run() {
              if (sql.startsWith('INSERT')) {
                rows.push({
                  day: v[0],
                  level: v[1],
                  id: v[2],
                  ids: v[3],
                  started_at: v[4],
                  submitted_at: null,
                  score: null,
                  ms: null,
                  nickname: null,
                  ranked: 0,
                });
                return { meta: { changes: 1 } };
              }
              const r = rows.find(
                (x) => x.day === v[5] && x.level === v[6] && x.id === v[7] && x.submitted_at === null,
              );
              if (!r) return { meta: { changes: 0 } };
              Object.assign(r, { submitted_at: v[0], score: v[1], ms: v[2], nickname: v[3], ranked: v[4] });
              return { meta: { changes: 1 } };
            },
            async first<T>() {
              if (sql.startsWith('SELECT id,')) {
                return (rows.find((x) => x.day === v[0] && x.level === v[1] && x.id === v[2]) ??
                  null) as T | null;
              }
              if (sql.startsWith('SELECT 1')) {
                const hit = rows.find(
                  (x) =>
                    x.day === v[0] &&
                    x.level === v[1] &&
                    x.ranked === 1 &&
                    String(x.nickname).toLowerCase() === String(v[2]).toLowerCase(),
                );
                return (hit ? { x: 1 } : null) as T | null;
              }
              const board = rows.filter((x) => x.day === v[0] && x.level === v[1] && x.ranked === 1);
              if (sql.includes('score >')) {
                const n = board.filter(
                  (x) =>
                    x.id !== v[4] &&
                    ((x.score as number) > (v[2] as number) ||
                      (x.score === v[2] && (x.ms as number) < (v[3] as number))),
                ).length;
                return { n } as T;
              }
              return { n: board.length } as T;
            },
            async all<T>() {
              const board = rows
                .filter((x) => x.day === v[0] && x.level === v[1] && x.ranked === 1)
                .map(
                  (x) =>
                    ({ nickname: x.nickname, score: x.score, ms: x.ms }) as {
                      nickname: string;
                      score: number;
                      ms: number;
                    },
                )
                .sort(boardOrder);
              return { results: board as T[] };
            },
          };
        },
      };
    },
  };
  return { db, rows };
}

const ORIGIN = 'https://lemma.test';
const post = (path: string, body: unknown) =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
    body: JSON.stringify(body),
  });

describe('mini routes', () => {
  const T0 = Date.parse('2026-11-25T15:00:00Z');

  async function play(
    d: ReturnType<typeof fakeDb>,
    nickname: string | null,
    answers: (string | null)[],
    after: number,
  ) {
    let t = T0;
    const deps = { db: d.db, keys, loadPool: async () => pool, salt: 's', now: () => t };
    const s = (await (await handleMiniStart(post('/api/mini/start', { level: 'amc10' }), deps)).json()) as {
      run_id: string;
      ids: string[];
    };
    t = T0 + after;
    const res = await handleMiniSubmit(
      post('/api/mini/submit', { run_id: s.run_id, answers, nickname }),
      deps,
    );
    return { res, body: (await res.json()) as Record<string, unknown>, s, deps };
  }

  it("start gives today's five; submit grades and times them on the server and ranks", async () => {
    const d = fakeDb();
    const { body, s } = await play(d, 'Ada', ['B', 'B', 'A', null, 'B'], 240_000);
    expect(s.ids).toEqual(dailyPick(pool, 'amc10', '2026-11-25', 's'));
    expect(body).toMatchObject({
      score: 3,
      ms: 240_000,
      correct: [true, true, false, false, true],
      ranked: true,
      rank: 1,
    });
  });

  it('a second submit of the same run is refused', async () => {
    const d = fakeDb();
    const { s, deps } = await play(d, 'Ada', ['B', 'B', 'B', 'B', 'B'], 1000);
    const again = await handleMiniSubmit(
      post('/api/mini/submit', { run_id: s.run_id, answers: ['B', 'B', 'B', 'B', 'B'], nickname: 'Ada' }),
      deps,
    );
    expect(again.status).toBe(409);
  });

  it('over time, no nickname, or a nickname already on the board: graded but not ranked', async () => {
    const d = fakeDb();
    expect((await play(d, 'Ada', ['B', 'B', 'B', 'B', 'B'], 16 * 60_000)).body).toMatchObject({
      ranked: false,
      reason: 'over time',
      score: 5,
    });
    expect((await play(d, null, ['B', 'B', 'B', 'B', 'B'], 1000)).body).toMatchObject({
      ranked: false,
      reason: 'no nickname',
    });
    expect((await play(d, 'Bob', ['B', 'A', 'A', 'A', 'A'], 1000)).body).toMatchObject({
      ranked: true,
      rank: 1,
    });
    expect((await play(d, 'BOB', ['B', 'B', 'B', 'B', 'B'], 500)).body).toMatchObject({
      ranked: false,
      reason: 'already on the board',
    });
    const second = await play(d, 'Cyd', ['B', 'B', 'A', 'A', 'A'], 9000);
    expect(second.body).toMatchObject({ ranked: true, rank: 1 });
    const board = (await (
      await handleMiniBoard(new Request(`${ORIGIN}/api/mini/board?level=amc10&day=2026-11-25`), second.deps)
    ).json()) as { top: { nickname: string }[]; count: number };
    expect(board.top.map((r) => r.nickname)).toEqual(['Cyd', 'Bob']);
    expect(board.count).toBe(2);
  });

  it('refuses a bad level, a bad run id, wrong answer counts and cross-origin calls', async () => {
    const d = fakeDb();
    const deps = { db: d.db, keys, loadPool: async () => pool, salt: 's' };
    expect((await handleMiniStart(post('/api/mini/start', { level: 'imo' }), deps)).status).toBe(400);
    expect(
      (await handleMiniSubmit(post('/api/mini/submit', { run_id: 'x', answers: [] }), deps)).status,
    ).toBe(400);
    expect(
      (await handleMiniSubmit(post('/api/mini/submit', { run_id: 'a'.repeat(32), answers: ['B'] }), deps))
        .status,
    ).toBe(400);
    const cross = new Request(`${ORIGIN}/api/mini/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' },
      body: '{"level":"amc10"}',
    });
    expect((await handleMiniStart(cross, deps)).status).toBe(403);
  });
});

describe('nickname filter, 2026-11-27 additions', () => {
  it('blocks the insult seen on the live board and digit swaps', () => {
    expect(cleanNickname('chud')).toBeNull();
    expect(cleanNickname('Big Chud 9')).toBeNull();
    expect(cleanNickname('sh1t_lord')).toBeNull();
    expect(cleanNickname('n4zi')).toBeNull();
  });

  it('still accepts ordinary names', () => {
    expect(cleanNickname('PrimeTime42')).toBe('PrimeTime42');
    expect(cleanNickname('Euler 1707')).toBe('Euler 1707');
    expect(cleanNickname('mathcat')).toBe('mathcat');
  });
});
