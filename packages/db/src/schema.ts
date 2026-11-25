// Runtime store (Cloudflare D1), blueprint Appendix A.2.
// M1 ships this schema but writes to D1 only from the anonymous beacon (Phase 4+ adds accounts).
// `user` is a minimal stand-in: Better Auth generates its real user/session/account/verification
// tables into this file in Phase 4, ordered so the foreign keys below resolve [R1-28].
// Drizzle cannot emit `WITHOUT ROWID`; the generated migration is post-edited by
// `scripts/without-rowid.ts` for the tables marked below (see docs/m1/deviations-coordinator.md).
import { sql } from 'drizzle-orm';
import { blob, check, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
});

export const userProfile = sqliteTable(
  'user_profile',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    ageAttested13plus: integer('age_attested_13plus').notNull(),
    selfLevel: text('self_level'),
    goalContest: text('goal_contest'),
    goalTarget: text('goal_target'),
    goalDate: text('goal_date'),
    preset: text('preset').notNull().default('standard'),
    explainLevel: text('explain_level').notNull().default('full'),
    adaptiveEnabled: integer('adaptive_enabled').notNull().default(1),
    showDifficultyPre: integer('show_difficulty_pre').notNull().default(0),
    retryBeforeReveal: integer('retry_before_reveal').notNull().default(1),
    maxBooklets: integer('max_booklets').notNull().default(2),
    shortcutsEnabled: integer('shortcuts_enabled').notNull().default(1),
    researchConsent: integer('research_consent').notNull().default(0),
    bookletLibraryJson: text('booklet_library_json'),
    readingSourceJson: text('reading_source_json'),
    createdAt: integer('created_at').notNull(),
    lastActiveAt: integer('last_active_at').notNull(),
  },
  (t) => [
    check('age_13plus', sql`${t.ageAttested13plus} = 1`),
    check('preset_enum', sql`${t.preset} IN ('easier','standard','challenge')`),
    check('explain_enum', sql`${t.explainLevel} IN ('full','brief','off')`),
    check('max_booklets_enum', sql`${t.maxBooklets} IN (1,2,3)`),
  ],
);

/** One row per user: 1 read per serve, 1 write per submit (§12.2, §12.3). */
export const userState = sqliteTable('user_state', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  modelVersion: text('model_version').notNull(),
  thetaJson: text('theta_json').notNull(),
  probsBlob: blob('probs_blob', { mode: 'buffer' }).notNull(),
  reviewBlob: blob('review_blob', { mode: 'buffer' }).notNull(),
  recentTsJson: text('recent_ts_json').notNull(),
  stateVersion: integer('state_version').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

const SOURCES = `'on_screen','pdf_viewer','exam_sheet','worksheet','web_pointer','self_report'`;
const TIMING = `'visible_active','wall_clock','exam_total','none'`;
const OUTCOMES = `'correct','wrong','omit','skip','timeout','revealed','too_hard','too_easy','abandoned','unavailable'`;

/** Append-only; no secondary index; insert with ON CONFLICT (user_id, attempt_key) DO NOTHING. WITHOUT ROWID. */
export const attempt = sqliteTable(
  'attempt',
  {
    userId: text('user_id').notNull(),
    attemptKey: text('attempt_key').notNull(),
    problemId: text('problem_id').notNull(),
    sessionId: text('session_id'),
    seq: integer('seq'),
    slot: text('slot'),
    templateId: text('template_id'),
    predP: real('pred_p'),
    selP: real('sel_p'),
    source: text('source').notNull(),
    timingMode: text('timing_mode').notNull(),
    timeMs: integer('time_ms'),
    answeredAtMs: integer('answered_at_ms'),
    response: text('response'),
    outcome: text('outcome').notNull(),
    hintsUsed: integer('hints_used').notNull().default(0),
    techniqueHint: integer('technique_hint').notNull().default(0),
    solutionViewedBefore: integer('solution_viewed_before').notNull().default(0),
    sawAnswerFirst: integer('saw_answer_first').notNull().default(0),
    isFirst: integer('is_first').notNull(),
    isClean: integer('is_clean').notNull(),
    selfError: text('self_error'),
    techVote: text('tech_vote'),
    arm: text('arm'),
    scaleId: text('scale_id').notNull(),
    modelVersion: text('model_version').notNull(),
    releaseId: text('release_id').notNull(),
    clientTs: integer('client_ts'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.attemptKey] }),
    check('slot_enum', sql`${t.slot} IN ('core','stretch','review','warmup','custom','exam','quick_log')`),
    check('source_enum', sql.raw(`source IN (${SOURCES})`)),
    check('timing_enum', sql.raw(`timing_mode IN (${TIMING})`)),
    check('outcome_enum', sql.raw(`outcome IN (${OUTCOMES})`)),
    check('self_error_enum', sql`${t.selfError} IN ('slip','misread','method','time','guess')`),
  ],
);

export const practiceSession = sqliteTable(
  'practice_session',
  {
    userId: text('user_id').notNull(),
    sessionId: text('session_id').notNull(),
    kind: text('kind').notNull(),
    specJson: text('spec_json').notNull(),
    timed: integer('timed').notNull(),
    timeLimitS: integer('time_limit_s'),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at'),
    nServed: integer('n_served'),
    nCorrect: integer('n_correct'),
    score: real('score'),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.sessionId] }),
    check(
      'kind_enum',
      sql`${t.kind} IN ('adaptive_on_screen','worksheet','custom','exam','review','warmup','quick_log')`,
    ),
  ],
);

export const overrideEvent = sqliteTable(
  'override_event',
  {
    userId: text('user_id').notNull(),
    eventKey: text('event_key').notNull(),
    kind: text('kind').notNull(),
    problemId: text('problem_id'),
    tagId: text('tag_id'),
    templateId: text('template_id'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.eventKey] }),
    check(
      'kind_enum',
      sql`${t.kind} IN ('too_hard','too_easy','not_topic','remove_review','adaptive_off','adaptive_on','preset_change','level_reset','library_change','retry_toggle','reading_source_change')`,
    ),
  ],
);

export const missNote = sqliteTable(
  'miss_note',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    problemId: text('problem_id').notNull(),
    note: text('note').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.problemId] }), check('note_len', sql`length(${t.note}) <= 140`)],
);

export const bookmark = sqliteTable(
  'bookmark',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    problemId: text('problem_id').notNull(),
    note: text('note'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.problemId] }), check('note_len', sql`length(${t.note}) <= 500`)],
);

/** Anonymous; one row per session; no IP, no identifier (§10.8). WITHOUT ROWID. */
export const beaconBatch = sqliteTable(
  'beacon_batch',
  {
    day: integer('day').notNull(),
    batchId: text('batch_id').notNull(),
    releaseId: text('release_id').notNull(),
    payloadJson: text('payload_json').notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.batchId] })],
);

export const contentFlag = sqliteTable(
  'content_flag',
  {
    flagKey: text('flag_key').primaryKey(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    problemId: text('problem_id').notNull(),
    kind: text('kind').notNull(),
    note: text('note'),
    status: text('status').notNull().default('open'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    check(
      'kind_enum',
      sql`${t.kind} IN ('wrong_key','render','diagram','typo','rights','broken_link','other')`,
    ),
    check('note_len', sql`length(${t.note}) <= 1000`),
  ],
);

/** Auth endpoints only, if the ratelimit binding is unavailable. */
export const rateBucket = sqliteTable('rate_bucket', {
  bucketKey: text('bucket_key').primaryKey(),
  tokens: real('tokens').notNull(),
  refilledAt: integer('refilled_at').notNull(),
});

export const deletionQueue = sqliteTable('deletion_queue', {
  userId: text('user_id').primaryKey(),
  requestedAt: integer('requested_at').notNull(),
  purgedThrough: text('purged_through'),
  doneAt: integer('done_at'),
});

export const dataRequestLog = sqliteTable(
  'data_request_log',
  {
    requestId: text('request_id').primaryKey(),
    userHash: text('user_hash').notNull(),
    kind: text('kind').notNull(),
    completedAt: integer('completed_at').notNull(),
  },
  (t) => [check('kind_enum', sql`${t.kind} IN ('export','delete')`)],
);

/**
 * Community solutions for contest problems (M2): the top AoPS Wiki or tournament solution per problem,
 * sanitized HTML with TeX left as source (the browser renders it with KaTeX on click). Served only by
 * POST /api/solution, never written to static files. Loaded by tools/scripts/load-solutions.ts.
 * A rowid table: rows are a few KB each, too large for WITHOUT ROWID to pay off.
 */
export const solution = sqliteTable('solution', {
  problemId: text('problem_id').primaryKey(),
  html: text('html').notNull(),
  /** Who to credit, shown as "Solution from <source>": "the AoPS Wiki", or the tournament ("HMMT"). */
  source: text('source').notNull(),
  /** The section heading it was taken from (e.g. "Solution 1"), or null. */
  heading: text('heading'),
  /** Link to read more solutions, or null. */
  moreUrl: text('more_url'),
});

/**
 * One run of today's mini (apps/web/src/lib/mini.ts): written at start, so the clock is the server's;
 * graded and timed at submit. A run is on the board when `ranked` is 1: the first submitted run under
 * its nickname that day and level, inside the time limit. No account, no address, no IP: the nickname
 * is the only thing about the student, chosen by them and shown publicly.
 */
export const miniRun = sqliteTable(
  'mini_run',
  {
    /** YYYY-MM-DD, US Eastern. */
    day: text('day').notNull(),
    level: text('level').notNull(),
    /** 128-bit random id, hex. The client's handle is `<day>.<level>.<id>`, so a lookup uses the whole key. */
    id: text('id').notNull(),
    /** The five problem ids, comma-separated, in order. */
    ids: text('ids').notNull(),
    startedAt: integer('started_at').notNull(),
    submittedAt: integer('submitted_at'),
    score: integer('score'),
    ms: integer('ms'),
    nickname: text('nickname'),
    ranked: integer('ranked').notNull().default(0),
  },
  // Keyed by day and level first, so the board reads one day and level by its key (no secondary index).
  (t) => [primaryKey({ columns: [t.day, t.level, t.id] })],
);

/** Tables the migration post-processor rewrites to WITHOUT ROWID (Appendix A.2). */
export const WITHOUT_ROWID_TABLES = [
  'attempt',
  'practice_session',
  'override_event',
  'miss_note',
  'bookmark',
  'beacon_batch',
  'mini_run',
] as const;
