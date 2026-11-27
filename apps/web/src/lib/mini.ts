// Minis (competitor study 2026-11-25, after MathDash's guest minis): five problems against the clock,
// one from each fifth of a real exam so they climb the way the contest does. "Today's mini" is the same
// five for everyone at a level and is ranked on a leaderboard; a practice mini is a fresh random draw,
// graded but never ranked. Pure code shared by the /mini island, the Worker routes and the tests.
import { fnv1a } from './practice-map';

export const MINI_LEVELS = ['amc8', 'amc10', 'amc12', 'aime'] as const;
export type MiniLevel = (typeof MINI_LEVELS)[number];

export const MINI_N = 5;

export const LEVEL_INFO: Record<MiniLevel, { label: string; minutes: number; bands: string[] }> = {
  // The contests' own pace: AMC 8 is 40 min for 25, AMC 10/12 75 for 25, AIME 180 for 15.
  amc8: { label: 'AMC 8', minutes: 10, bands: ['#1–5', '#6–10', '#11–15', '#16–20', '#21–25'] },
  amc10: { label: 'AMC 10', minutes: 15, bands: ['#1–5', '#6–10', '#11–15', '#16–20', '#21–25'] },
  amc12: { label: 'AMC 12', minutes: 15, bands: ['#1–5', '#6–10', '#11–15', '#16–20', '#21–25'] },
  aime: { label: 'AIME', minutes: 45, bands: ['#1–3', '#4–6', '#7–9', '#10–12', '#13–15'] },
};

/** Past the time limit a submission is still graded, but ranked only within this grace (network lag). */
export const GRACE_S = 30;

/** Per level, five bands of problem ids (each a canonical page id with an answer key). */
export type MiniPool = Record<MiniLevel, string[][]>;

export function isLevel(x: unknown): x is MiniLevel {
  return typeof x === 'string' && (MINI_LEVELS as readonly string[]).includes(x);
}

/** The band (0–4) of problem number n in a contest with `count` problems. */
export function bandOf(n: number, count: number): number {
  return Math.min(MINI_N - 1, Math.floor(((n - 1) * MINI_N) / count));
}

/**
 * Today's five at a level: one per band, by a hash of the day, the level, the band and a server-side
 * salt (so future days can't be worked out ahead). Same inputs, same five, on every Worker.
 */
export function dailyPick(pool: MiniPool, level: MiniLevel, day: string, salt: string): string[] {
  return (pool[level] ?? []).map(
    (band, b) => band[fnv1a(`${salt}|${day}|${level}|${b}`) % band.length] ?? '',
  );
}

/** A random five for practice: one per band, avoiding `seen` while the band has anything else. */
export function practicePick(
  pool: MiniPool,
  level: MiniLevel,
  seen: ReadonlySet<string>,
  rand: () => number = Math.random,
): string[] {
  return (pool[level] ?? []).map((band) => {
    const fresh = band.filter((id) => !seen.has(id));
    const from = fresh.length > 0 ? fresh : band;
    return from[Math.floor(rand() * from.length)] ?? '';
  });
}

/** The leaderboard day: the calendar date in US Eastern time (the AMC's own), YYYY-MM-DD. */
export function miniDay(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Words a public nickname may not contain (a short list; the board is for students). */
const BLOCKED = [
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'nigg',
  'fag',
  'slut',
  'whore',
  'rape',
  'nazi',
  'hitler',
  'porn',
  'sex',
  'penis',
  'vagina',
  'retard',
  'kys',
  // Added 2026-11-27 after an insult reached the live board.
  'chud',
  'incel',
  'tranny',
  'kike',
  'chink',
  'wetback',
  'dyke',
  'twat',
  'wank',
  'pedophile',
  'molest',
  'heil',
  'kkk',
  'bastard',
  'loser',
  'idiot',
  'stupid',
  'dumbass',
];

// Digits standing in for letters (sh1t, b1tch, n4zi) are read as letters before the check.
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
const flatten = (s: string) =>
  s
    .toLowerCase()
    .replace(/[0-9]/g, (d) => LEET[d] ?? '')
    .replace(/[^a-z]/g, '');

/** A nickname for the board: 3–20 letters, digits, spaces, _ or -, nothing blocked. Null if not usable. */
export function cleanNickname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (s.length < 3 || s.length > 20 || !/^[A-Za-z0-9 _-]+$/.test(s)) return null;
  const flat = flatten(s);
  if (BLOCKED.some((w) => flat.includes(w))) return null;
  return s;
}

export function nicknameProblem(raw: string): string | null {
  const s = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (s === '') return null;
  if (s.length < 3) return 'At least 3 characters.';
  if (s.length > 20) return 'At most 20 characters.';
  if (!/^[A-Za-z0-9 _-]+$/.test(s)) return 'Letters, digits, spaces, _ and - only.';
  return cleanNickname(s) ? null : 'Please pick a different name.';
}

export interface BoardRow {
  nickname: string;
  score: number;
  ms: number;
}

/** Board order: more correct first, then faster. */
export function boardOrder(a: BoardRow, b: BoardRow): number {
  return b.score - a.score || a.ms - b.ms;
}

/** "4:07" or "1:02:03". */
export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
