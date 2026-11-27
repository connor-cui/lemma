// Today's mini and its leaderboard, Worker side (lib/mini.ts; D1 table `mini_run`, migration 0002).
//   POST /api/mini/start  {level}                         → today's five, a run id, the server's start time
//   POST /api/mini/submit {run_id, answers[5], nickname?} → graded and timed here; ranked if eligible
//   GET  /api/mini/board?level=&day=                     → the top 20 and how many are on the board
// The clock and the grading are the server's, so a score can't be edited in the page. Keys never leave
// the Worker: the reply says right or wrong per problem, not the answer. Same-origin and rate-limited
// like /api/grade. Pure handlers: the routes pass in the bindings, the tests pass in fakes.
import {
  gradeRequest,
  isJsonContentType,
  json,
  type KeyTable,
  type RateLimiter,
  rateLimited,
  readBodyCapped,
  sameOrigin,
} from './grade';
import {
  type BoardRow,
  cleanNickname,
  dailyPick,
  GRACE_S,
  isLevel,
  LEVEL_INFO,
  MINI_N,
  type MiniLevel,
  type MiniPool,
  miniDay,
} from './mini';

/** The D1 binding, as far as these routes use it. */
export interface MiniDb {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      run(): Promise<{ meta?: { changes?: number } }>;
    };
  };
}

export interface MiniDeps {
  db?: MiniDb;
  keys: KeyTable;
  loadPool: () => Promise<MiniPool | null>;
  /** Server-side secret mixed into the daily pick (Worker secret MINI_SALT). */
  salt: string;
  limiter?: RateLimiter;
  now?: () => number;
}

interface RunRow {
  id: string;
  day: string;
  level: string;
  ids: string;
  started_at: number;
  submitted_at: number | null;
}

/** The client's handle on a run: <day>.<level>.<hex id>, the table's whole primary key. */
const RUN_ID = /^(\d{4}-\d{2}-\d{2})\.(amc8|amc10|amc12|aime)\.([0-9a-f]{32})$/;

function newRunId(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Method, origin, limit, type, size and JSON for the two POST routes; the parsed body or a refusal. */
async function readJson(
  request: Request,
  limiter: RateLimiter | undefined,
): Promise<{ ok: true; body: unknown } | { ok: false; res: Response }> {
  if (request.method !== 'POST')
    return { ok: false, res: json(405, { error: 'method not allowed' }, { Allow: 'POST' }) };
  if (!sameOrigin(request)) return { ok: false, res: json(403, { error: 'cross-origin request refused' }) };
  if (await rateLimited(request, limiter, 'mini')) {
    return { ok: false, res: json(429, { error: 'too many requests' }, { 'Retry-After': '60' }) };
  }
  if (!isJsonContentType(request.headers.get('Content-Type')))
    return { ok: false, res: json(415, { error: 'expected JSON' }) };
  const text = await readBodyCapped(request, 2048);
  if (!text.ok) return { ok: false, res: json(text.status, { error: text.error }) };
  try {
    return { ok: true, body: JSON.parse(text.text) };
  } catch {
    return { ok: false, res: json(400, { error: 'invalid JSON' }) };
  }
}

export async function handleMiniStart(request: Request, d: MiniDeps): Promise<Response> {
  const r = await readJson(request, d.limiter);
  if (!r.ok) return r.res;
  const level = (r.body as { level?: unknown } | null)?.level;
  if (!isLevel(level)) return json(400, { error: 'invalid level' });
  if (!d.db) return json(503, { error: 'the leaderboard is resting' });
  const pool = await d.loadPool();
  if (!pool) return json(503, { error: 'the problem list is unavailable' });
  const now = (d.now ?? Date.now)();
  const day = miniDay(new Date(now));
  const ids = dailyPick(pool, level, day, d.salt);
  if (ids.length !== MINI_N || ids.some((id) => !Object.hasOwn(d.keys, id))) {
    return json(503, { error: 'no mini today' });
  }
  const id = newRunId();
  try {
    await d.db
      .prepare('INSERT INTO mini_run (day, level, id, ids, started_at) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(day, level, id, ids.join(','), now)
      .run();
  } catch {
    return json(503, { error: 'the leaderboard is resting' });
  }
  return json(200, {
    run_id: `${day}.${level}.${id}`,
    day,
    level,
    ids,
    limit_s: LEVEL_INFO[level].minutes * 60,
    started_at: now,
  });
}

export async function handleMiniSubmit(request: Request, d: MiniDeps): Promise<Response> {
  const r = await readJson(request, d.limiter);
  if (!r.ok) return r.res;
  const b = r.body as { run_id?: unknown; answers?: unknown; nickname?: unknown } | null;
  const m = typeof b?.run_id === 'string' ? RUN_ID.exec(b.run_id) : null;
  if (!b || !m) return json(400, { error: 'invalid run' });
  const [, runDay = '', runLevel = '', runId = ''] = m;
  const answers = b.answers;
  if (
    !Array.isArray(answers) ||
    answers.length !== MINI_N ||
    answers.some((a) => a !== null && (typeof a !== 'string' || a.length > 16))
  ) {
    return json(400, { error: 'invalid answers' });
  }
  if (!d.db) return json(503, { error: 'the leaderboard is resting' });
  const now = (d.now ?? Date.now)();
  let row: RunRow | null;
  try {
    row = await d.db
      .prepare(
        'SELECT id, day, level, ids, started_at, submitted_at FROM mini_run WHERE day = ?1 AND level = ?2 AND id = ?3',
      )
      .bind(runDay, runLevel, runId)
      .first<RunRow>();
  } catch {
    return json(503, { error: 'the leaderboard is resting' });
  }
  if (!row || !isLevel(row.level)) return json(404, { error: 'unknown run' });
  if (row.submitted_at !== null) return json(409, { error: 'already submitted' });
  const ids = row.ids.split(',');
  const graded = gradeRequest(
    {
      reveal: false,
      items: ids.map((problem_id, i) => ({ problem_id, response: (answers[i] as string | null) ?? null })),
    },
    d.keys,
    {},
  );
  if (!graded.ok) return json(graded.status, { error: graded.error });
  const correct = graded.body.results.map((x) => x.correct === true);
  const score = correct.filter(Boolean).length;
  const ms = Math.max(0, now - row.started_at);
  const level = row.level as MiniLevel;
  const nickname = cleanNickname(b.nickname);
  let reason: string | null = null;
  if (b.nickname !== undefined && b.nickname !== null && b.nickname !== '' && !nickname) reason = 'nickname';
  else if (!nickname) reason = 'no nickname';
  else if (ms > (LEVEL_INFO[level].minutes * 60 + GRACE_S) * 1000) reason = 'over time';
  try {
    if (!reason && nickname) {
      const prior = await d.db
        .prepare(
          'SELECT 1 AS x FROM mini_run WHERE day = ?1 AND level = ?2 AND ranked = 1 AND lower(nickname) = lower(?3)',
        )
        .bind(row.day, level, nickname)
        .first();
      if (prior) reason = 'already on the board';
    }
    const ranked = reason === null ? 1 : 0;
    const upd = await d.db
      .prepare(
        'UPDATE mini_run SET submitted_at = ?1, score = ?2, ms = ?3, nickname = ?4, ranked = ?5 WHERE day = ?6 AND level = ?7 AND id = ?8 AND submitted_at IS NULL',
      )
      .bind(now, score, ms, nickname, ranked, row.day, level, row.id)
      .run();
    if (upd.meta?.changes === 0) return json(409, { error: 'already submitted' });
    let rank: number | null = null;
    if (ranked) {
      const above = await d.db
        .prepare(
          'SELECT COUNT(*) AS n FROM mini_run WHERE day = ?1 AND level = ?2 AND ranked = 1 AND id != ?5 AND (score > ?3 OR (score = ?3 AND ms < ?4))',
        )
        .bind(row.day, level, score, ms, row.id)
        .first<{ n: number }>();
      rank = (above?.n ?? 0) + 1;
    }
    return json(200, { score, ms, correct, ranked: ranked === 1, reason, rank, day: row.day, level });
  } catch {
    return json(503, { error: 'the leaderboard is resting' });
  }
}

export async function handleMiniBoard(request: Request, d: MiniDeps): Promise<Response> {
  if (request.method !== 'GET') return json(405, { error: 'method not allowed' }, { Allow: 'GET' });
  if (await rateLimited(request, d.limiter, 'mini')) {
    return json(429, { error: 'too many requests' }, { 'Retry-After': '60' });
  }
  const url = new URL(request.url);
  const level = url.searchParams.get('level');
  if (!isLevel(level)) return json(400, { error: 'invalid level' });
  const day = url.searchParams.get('day') ?? miniDay(new Date((d.now ?? Date.now)()));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json(400, { error: 'invalid day' });
  if (!d.db) return json(503, { error: 'the leaderboard is resting' });
  try {
    const top = await d.db
      .prepare(
        'SELECT nickname, score, ms FROM mini_run WHERE day = ?1 AND level = ?2 AND ranked = 1 ORDER BY score DESC, ms ASC LIMIT 20',
      )
      .bind(day, level)
      .all<BoardRow>();
    const count = await d.db
      .prepare('SELECT COUNT(*) AS n FROM mini_run WHERE day = ?1 AND level = ?2 AND ranked = 1')
      .bind(day, level)
      .first<{ n: number }>();
    // Names that the current filter blocks stay off the board, including ones saved before it grew.
    const shown = top.results.filter((r) => cleanNickname(r.nickname) !== null);
    const hidden = top.results.length - shown.length;
    return json(200, { day, level, top: shown, count: Math.max(0, (count?.n ?? 0) - hidden) });
  } catch {
    return json(503, { error: 'the leaderboard is resting' });
  }
}

let poolCache: Promise<MiniPool | null> | null = null;

/** /mini-pool.json through the ASSETS binding, kept for the isolate's life (it changes only on deploy). */
export function poolFromAssets(
  assets: { fetch: (r: string) => Promise<Response> } | undefined,
  base: string,
) {
  return (): Promise<MiniPool | null> => {
    if (!assets) return Promise.resolve(null);
    poolCache ??= assets
      .fetch(new URL('/mini-pool.json', base).href)
      .then((r) => (r.ok ? (r.json() as Promise<MiniPool>) : null))
      .catch(() => null)
      .then((p) => {
        if (!p) poolCache = null;
        return p;
      });
    return poolCache;
  };
}
