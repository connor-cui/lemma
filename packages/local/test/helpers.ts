import { IDBFactory } from 'fake-indexeddb';
import { encodeProbs, encodeReview, PROB_FLAGS } from '../src/blobs';
import { TrainerDb } from '../src/db';
import { ulid } from '../src/encoding';
import type {
  AttemptRecord,
  BookmarkRecord,
  LibraryRecord,
  NoteRecord,
  SettingRecord,
  StateRecord,
} from '../src/schema';

export function freshFactory(): IDBFactory {
  return new IDBFactory();
}

export async function openFresh(): Promise<{ db: TrainerDb; factory: IDBFactory }> {
  const factory = freshFactory();
  return { db: await TrainerDb.open({ factory }), factory };
}

/** Deterministic PRNG for fixtures (mulberry32). */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const T0 = Date.UTC(2026, 0, 5);
const TOPICS = [
  'alg.lin',
  'alg.quad',
  'nt.mod',
  'nt.div',
  'cp.count',
  'cp.prob',
  'geo.tri',
  'geo.circ',
  'geo.coord',
];
const TECHS = ['tech.pie', 'tech.complement', 'tech.casework', 'tech.symmetry', 'tech.invariant'];

export function makeAttempt(i: number, rnd: () => number, problems: string[]): AttemptRecord {
  const t = T0 + i * 3_600_000 + Math.floor(rnd() * 1000);
  const rbytes = new Uint8Array(10);
  for (let k = 0; k < 10; k++) rbytes[k] = Math.floor(rnd() * 256);
  const correct = rnd() < 0.6;
  const exam = rnd() < 0.5;
  return {
    attempt_key: ulid(t, rbytes),
    problem_id: problems[Math.floor(rnd() * problems.length)] as string,
    session_id: `s${Math.floor(i / 10)}`,
    seq: i % 10,
    slot: exam ? 'exam' : 'core',
    template_id: null,
    pred_p: Math.round(rnd() * 1000) / 1000,
    sel_p: Math.round(rnd() * 1000) / 1000,
    source: exam ? 'exam_sheet' : 'on_screen',
    timing_mode: exam ? 'exam_total' : 'visible_active',
    time_ms: Math.floor(20_000 + rnd() * 600_000),
    answered_at_ms: exam ? Math.floor(rnd() * 4_500_000) : null,
    response: correct ? 'C' : 'B',
    outcome: correct ? 'correct' : 'wrong',
    hints_used: 0,
    technique_hint: 0,
    solution_viewed_before: 0,
    saw_answer_first: 0,
    is_first: 1,
    is_clean: 1,
    self_error: correct ? null : 'slip',
    tech_vote: null,
    arm: null,
    scale_id: 'D-v1',
    model_version: 'elo-topics-3',
    release_id: 'r2026.11.17',
    client_ts: t,
    created_at: t,
  };
}

export function problemIds(n: number): string[] {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push(`amc10-20${10 + Math.floor(i / 25)}a-${(i % 25) + 1}`);
  return ids;
}

/** A heavy-ish user: 600 attempted problems, 120 review items, 5,000 attempts, notes and bookmarks. */
export function fixture600(seed = 42, nAttempts = 5000) {
  const rnd = prng(seed);
  const problems = problemIds(600);
  const probs = problems.map((_, idx) => ({
    idx,
    flags: PROB_FLAGS.attempted | (rnd() < 0.6 ? PROB_FLAGS.solved : PROB_FLAGS.missed_last),
    last_seen_day: 2190 + Math.floor(rnd() * 320),
  }));
  const review = Array.from({ length: 120 }, (_, k) => ({
    idx: k * 5,
    box: 1 + Math.floor(rnd() * 4),
    due_day: 2500 + Math.floor(rnd() * 60),
    reason: Math.floor(rnd() * 4),
  }));
  const theta = {
    g: [0.42, 0.31, 612],
    t: Object.fromEntries(TOPICS.map((t) => [t, [Math.round((rnd() - 0.5) * 2000) / 1000, 0.4, 60, 2500]])),
    tech: Object.fromEntries(TECHS.map((t) => [t, [40, 12, 2501]])),
  };
  const state: StateRecord = {
    key: 'me',
    model_version: 'elo-topics-3',
    theta_json: JSON.stringify(theta),
    probs_blob: encodeProbs(probs),
    review_blob: encodeReview(review),
    recent_ts_json: JSON.stringify(Array.from({ length: 60 }, (_, k) => T0 + k * 1000)),
    state_version: 612,
    updated_at: T0 + 1_000_000,
  };
  const attempts = Array.from({ length: nAttempts }, (_, i) => makeAttempt(i, rnd, problems));
  const notes: NoteRecord[] = Array.from({ length: 60 }, (_, k) => ({
    problem_id: problems[k * 7] as string,
    note: `Forgot to check the case n = ${k}; reread the question.`,
    updated_at: T0 + k,
  }));
  const bookmarks: BookmarkRecord[] = Array.from({ length: 40 }, (_, k) => ({
    problem_id: problems[k * 11] as string,
    note: k % 3 === 0 ? 'Nice trick' : null,
    created_at: T0 + k,
  }));
  const settings: SettingRecord[] = [
    { key: 'preset', value: 'standard', updated_at: T0 },
    { key: 'explain_level', value: 'full', updated_at: T0 },
    { key: 'goal', value: { contest: 'amc10', target: 'aime', date: '2027-11-10' }, updated_at: T0 },
    {
      key: 'reading_source',
      value: { default: 'paper', per_exam: { 'amc10-2023a': 'pdf' } },
      updated_at: T0,
    },
    { key: 'shortcuts_enabled', value: true, updated_at: T0 },
  ];
  const library: LibraryRecord[] = Array.from({ length: 24 }, (_, k) => ({
    exam_id: `amc10-20${10 + k}a`,
    have: true,
    reserved: k === 23,
    reading_source: k % 2 ? 'paper' : 'pdf',
    updated_at: T0,
  }));
  return { state, attempts, notes, bookmarks, settings, library, problems };
}

export async function populate(db: TrainerDb, f: ReturnType<typeof fixture600>): Promise<void> {
  await db.put('state', f.state);
  await db.putMany('attempts', f.attempts);
  await db.putMany('notes', f.notes);
  await db.putMany('bookmarks', f.bookmarks);
  await db.putMany('settings', f.settings);
  await db.putMany('library', f.library);
}

/** A graded exam sheet value as the exam page stores it (`SheetResult`), submitted at `submitted_at`. */
export function sheetValue(
  submitted_at: number,
  score: number,
  rework: Record<string, { response: string | null; correct: boolean | null }> = {},
) {
  return {
    v: 1 as const,
    submitted_at,
    mode: 'exam' as const,
    total_ms: 4_500_000,
    time_limit_ms: 4_500_000,
    rows: [
      { n: 1, response: 'C', answered_at_ms: 60_000 },
      { n: 2, response: null, answered_at_ms: null },
    ],
    results: [true, null],
    score,
    rework,
    answers: {},
  };
}
