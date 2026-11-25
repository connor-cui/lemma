// The practice map and the daily problem (competitor study, 2026-11-25): build-time data for /progress
// ("every problem, by year", after LIVE's progress grid) and the landing's problem of the day. Ids,
// labels and difficulty only: no answers and no statement text (the static scan checks the output).

/** Contests on the map, in tab order. */
export const MAP_CONTESTS = ['amc8', 'amc10', 'amc12', 'aime', 'ajhsme', 'ahsme'] as const;

/**
 * One cell per problem number: '' when the problem has no text on the site, '=' when it has its own
 * page at /p/<exam_id>-<n>, otherwise the canonical problem id it shares a page with (AMC 10/12 dedupe).
 */
export type MapCell = string;
/** [exam_id, short label ("2023 A", "2024 I", "2019"), cells]. */
export type MapExam = [string, string, MapCell[]];
export interface MapContest {
  id: string;
  label: string;
  exams: MapExam[];
}

/** [problem id (its own page), label ("2019 AMC 10B #12"), D × 100]. */
export type DailyDay = [string, string, number];
export interface DailySchedule {
  /** The local calendar date of days[0], YYYY-MM-DD. */
  start: string;
  days: DailyDay[];
}

export const DAILY_START = '2026-11-01';
export const DAILY_DAYS = 800;

/** FNV-1a, 32 bit: a fixed, platform-independent hash for picking the daily problems. */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * The daily schedule from a candidate list: day k takes the unused candidate with the smallest
 * hash(id + k). Independent of the list's order, so a rebuild with the same candidates keeps every day.
 */
export function buildSchedule(cands: readonly DailyDay[], days = DAILY_DAYS): DailyDay[] {
  const pool = [...cands].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const used = new Set<string>();
  const out: DailyDay[] = [];
  for (let k = 0; k < days && used.size < pool.length; k++) {
    let best: DailyDay | null = null;
    let bestH = Infinity;
    for (const c of pool) {
      if (used.has(c[0])) continue;
      const h = fnv1a(`${c[0]}#${k}`);
      if (h < bestH) {
        bestH = h;
        best = c;
      }
    }
    if (!best) break;
    used.add(best[0]);
    out.push(best);
  }
  return out;
}

/** Days from `start` to `date` (both YYYY-MM-DD calendar dates). */
export function dayIndex(start: string, date: string): number {
  const a = Date.UTC(+start.slice(0, 4), +start.slice(5, 7) - 1, +start.slice(8, 10));
  const b = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/** This device's calendar date, YYYY-MM-DD (local time: the day changes at the student's midnight). */
export function localDate(now = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

/** The schedule entry for a day index; past the end it wraps, so the widget never goes blank. */
export function dailyAt(s: DailySchedule, k: number): DailyDay | null {
  if (s.days.length === 0) return null;
  const i = ((k % s.days.length) + s.days.length) % s.days.length;
  return s.days[i] ?? null;
}

/**
 * Days in a row whose daily problem is solved, counting back from today. An unsolved today doesn't
 * break the streak yet (the day isn't over); an unsolved earlier day ends it.
 */
export function dailyStreak(s: DailySchedule, today: number, solved: (id: string) => boolean): number {
  let n = 0;
  for (let k = today; k >= 0 && today - k < s.days.length; k--) {
    const day = dailyAt(s, k);
    if (day && solved(day[0])) n++;
    else if (k !== today) break;
  }
  return n;
}

export type Mark = 'solved' | 'missed' | 'tried';

/** Rank for merging marks from several records: solved beats missed beats tried. */
const RANK: Record<Mark, number> = { tried: 1, missed: 2, solved: 3 };

export function better(a: Mark | undefined, b: Mark): Mark {
  return a && RANK[a] >= RANK[b] ? a : b;
}

/** A practice card's mark (settings `card:<id>`), or null when it was only opened. */
export function cardMark(card: { phase?: string; resolvedBy?: string | null } | undefined): Mark | null {
  if (!card) return null;
  if (card.phase === 'resolved') return card.resolvedBy === 'correct' ? 'solved' : 'missed';
  if (card.phase === 'retry_offered') return 'tried';
  return null;
}

/** An attempt row's mark (exams and practice log here): only graded outcomes count. */
export function attemptMark(outcome: string | undefined): Mark | null {
  if (outcome === 'correct') return 'solved';
  if (outcome === 'wrong') return 'missed';
  return null;
}
