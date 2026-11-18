/**
 * Device store, IndexedDB database `trainer`, schema v2 (blueprint Appendix A.3, §10.7, §12.2).
 *
 * Every record is validated with zod on write. Timestamps are integer epoch ms (§12.1).
 */
import { CLEAN_ALLOW_UNTIMED } from '@trainer/core/config/defaults';
import { z } from 'zod';
import { decodeProbs, decodeReview } from './blobs';

const int = () => z.number().int();
const epochMs = () => z.number().int().nonnegative();
const flag01 = () => z.union([z.literal(0), z.literal(1)]);
const bytes = () => z.custom<Uint8Array>((v) => v instanceof Uint8Array, 'expected a Uint8Array');

/* ---------------------------------------------------------------- meta ---- */

export const AgeScreenSchema = z.enum(['under13', '13plus']);
export type AgeScreen = z.infer<typeof AgeScreenSchema>;

export const PersistenceRecordSchema = z.object({
  requested_at: epochMs(),
  /** `granted` / `denied` from `navigator.storage.persist()`; `unsupported` when the API is missing. */
  result: z.enum(['granted', 'denied', 'unsupported', 'error']),
  reason: z.enum(['first_attempt', 'standalone_launch', 'manual']),
  standalone: z.boolean(),
});
export type PersistenceRecord = z.infer<typeof PersistenceRecordSchema>;

export const InstallStateSchema = z.object({
  sessions: int().nonnegative(),
  exams_saved: int().nonnegative(),
  dismissed_at: epochMs().nullable(),
  dismiss_count: int().nonnegative(),
  installed: z.boolean(),
});
export type InstallState = z.infer<typeof InstallStateSchema>;

export const MetaRecordSchema = z.object({
  key: z.literal('v'),
  schema_version: z.literal(2),
  first_use_day: int(),
  /** Age-screen result (§10.9). Never sent, and never put in a backup or transfer code (A.3). */
  age_screen: AgeScreenSchema.nullable(),
  age_screen_at: epochMs().nullable(),
  persistence: PersistenceRecordSchema.nullable(),
  /** Whether persist() has been requested while running standalone (§10.7 item 4). */
  persistence_standalone_requested: z.boolean(),
  install: InstallStateSchema,
  last_backup_at: epochMs().nullable(),
});
export type MetaRecord = z.infer<typeof MetaRecordSchema>;

/* --------------------------------------------------------------- state ---- */

/** Upper bound on `theta_json` text (§12.2 puts a heavy user's whole row near 20 KB). */
export const THETA_JSON_MAX_CHARS = 256 * 1024;
/** §12.2: `recent_ts_json` is a ring of the last 60 submit times. */
export const RECENT_TS_MAX = 60;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isFiniteTuple = (v: unknown, len: number): boolean =>
  Array.isArray(v) && v.length === len && v.every((x) => typeof x === 'number' && Number.isFinite(x));

/**
 * Checks `theta_json` against §12.2 (`{"g":[θ,sd,n],"t":{topic:[θ,sd,n,last_day]},"tech":{tech:[att,miss,last_day]}}`).
 * Returns null when valid, or a message. Every key is optional; unknown top-level keys are allowed.
 */
export function thetaJsonProblem(text: string): string | null {
  if (text.length > THETA_JSON_MAX_CHARS) return 'theta_json is too large';
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return 'theta_json is not valid JSON';
  }
  if (!isPlainObject(v)) return 'theta_json must be a JSON object';
  if (v.g !== undefined && !isFiniteTuple(v.g, 3)) return 'theta_json.g must be [θ, sd, n]';
  for (const [field, len] of [
    ['t', 4],
    ['tech', 3],
  ] as const) {
    const m = v[field];
    if (m === undefined) continue;
    if (!isPlainObject(m)) return `theta_json.${field} must be an object`;
    for (const [k, tuple] of Object.entries(m)) {
      if (!isFiniteTuple(tuple, len)) return `theta_json.${field}["${k}"] must hold ${len} numbers`;
    }
  }
  return null;
}

/** Checks `recent_ts_json`: a JSON array of at most 60 epoch-ms integers. Null when valid. */
export function recentTsJsonProblem(text: string): string | null {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return 'recent_ts_json is not valid JSON';
  }
  if (!Array.isArray(v) || v.length > RECENT_TS_MAX) return 'recent_ts_json must be an array of ≤ 60 times';
  if (!v.every((x) => Number.isSafeInteger(x) && (x as number) >= 0)) {
    return 'recent_ts_json must hold epoch-ms integers';
  }
  return null;
}

/** The state record's fields without the cross-field checks (so it can be extended). */
export const StateRecordShape = z.object({
  key: z.literal('me'),
  model_version: z.string(),
  /** §12.2 `theta_json`: `{"g":[θ,sd,n],"t":{...},"tech":{...}}`, kept as text so it round-trips exactly. */
  theta_json: z.string(),
  /** §12.2: sparse 5-byte records (idx u16, flags u8, last_seen_day u16). */
  probs_blob: bytes(),
  /** §12.2: 6-byte records (idx u16, box u8, due_day u16, reason u8). */
  review_blob: bytes(),
  recent_ts_json: z.string(),
  state_version: int().nonnegative(),
  updated_at: epochMs(),
});

/** Adds a zod issue for each JSON text field of a state record that fails its §12.2 shape. */
export function checkStateText(
  s: { theta_json: string; recent_ts_json: string },
  ctx: { addIssue: (i: { code: 'custom'; message: string; path: string[] }) => void },
): void {
  const t = thetaJsonProblem(s.theta_json);
  if (t) ctx.addIssue({ code: 'custom', message: t, path: ['theta_json'] });
  const r = recentTsJsonProblem(s.recent_ts_json);
  if (r) ctx.addIssue({ code: 'custom', message: r, path: ['recent_ts_json'] });
}

/** Adds a zod issue when a blob fails its §12.2 layout (length, sorted unique idx, review box 1–5). */
export function checkStateBlobs(
  s: { probs_blob: Uint8Array; review_blob: Uint8Array },
  ctx: { addIssue: (i: { code: 'custom'; message: string; path: string[] }) => void },
): void {
  for (const [field, decode] of [
    ['probs_blob', decodeProbs],
    ['review_blob', decodeReview],
  ] as const) {
    try {
      decode(s[field]);
    } catch (e) {
      ctx.addIssue({ code: 'custom', message: (e as Error).message, path: [field] });
    }
  }
}

/** Every write validates θ JSON, the ring of submit times and both blob layouts (GRD-A-10). */
export const StateRecordSchema = StateRecordShape.superRefine((s, ctx) => {
  checkStateText(s, ctx);
  checkStateBlobs(s, ctx);
});
export type StateRecord = z.infer<typeof StateRecordSchema>;

/* ------------------------------------------------------------ attempts ---- */

export const SourceSchema = z.enum([
  'on_screen',
  'pdf_viewer',
  'exam_sheet',
  'worksheet',
  'web_pointer',
  'self_report',
]);
export const TimingModeSchema = z.enum(['visible_active', 'wall_clock', 'exam_total', 'none']);
export const OutcomeSchema = z.enum([
  'correct',
  'wrong',
  'omit',
  'skip',
  'timeout',
  'revealed',
  'too_hard',
  'too_easy',
  'abandoned',
  'unavailable',
]);
export const SlotSchema = z.enum(['core', 'stretch', 'review', 'warmup', 'custom', 'exam', 'quick_log']);

/** The A.2 `attempt` row without `user_id` (§8.3 fields). */
export const AttemptRecordSchema = z.object({
  attempt_key: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/, 'attempt_key must be a ULID'),
  problem_id: z.string().min(1),
  session_id: z.string().nullable(),
  seq: int().nullable(),
  slot: SlotSchema.nullable(),
  template_id: z.string().nullable(),
  pred_p: z.number().nullable(),
  sel_p: z.number().nullable(),
  source: SourceSchema,
  timing_mode: TimingModeSchema,
  time_ms: int().nullable(),
  answered_at_ms: int().nullable(),
  response: z.string().nullable(),
  outcome: OutcomeSchema,
  hints_used: int().nonnegative(),
  technique_hint: flag01(),
  solution_viewed_before: flag01(),
  saw_answer_first: flag01(),
  is_first: flag01(),
  is_clean: flag01(),
  self_error: z.enum(['slip', 'misread', 'method', 'time', 'guess']).nullable(),
  tech_vote: z.string().nullable(),
  arm: z.string().nullable(),
  scale_id: z.string(),
  model_version: z.string(),
  release_id: z.string(),
  client_ts: epochMs().nullable(),
  created_at: epochMs(),
});
export type AttemptRecord = z.infer<typeof AttemptRecordSchema>;

/** Outcomes that can be clean (§8.3; `isClean` in `@trainer/core`). */
const CLEANABLE_OUTCOMES = new Set(['correct', 'wrong', 'omit']);

/**
 * Cross-field checks for an imported attempt (GRD-B-09b). Only the structural rules of §8.3 that
 * no START value can change: a clean row is a first attempt with a gradable outcome, no hint,
 * solution or *I saw the answer first*, a source other than `web_pointer`/`self_report`, and a time.
 * (The time floors are START values and may move, so their thresholds are not re-checked: an old
 * genuine row must stay importable.) Returns null when consistent, else a reason.
 */
export function attemptProblem(a: AttemptRecord): string | null {
  if (a.is_clean === 1) {
    if (a.is_first !== 1) return 'clean but not a first attempt';
    if (!CLEANABLE_OUTCOMES.has(a.outcome)) return `clean with outcome ${a.outcome}`;
    if (a.hints_used > 0 || a.technique_hint === 1) return 'clean after a hint';
    if (a.solution_viewed_before === 1 || a.saw_answer_first === 1) return 'clean after the answer was seen';
    if (a.source === 'web_pointer' || a.source === 'self_report') return `clean from ${a.source}`;
    if (a.timing_mode === 'none' ? !CLEAN_ALLOW_UNTIMED : a.time_ms === null) return 'clean without a time';
  }
  return null;
}

/* -------------------------------------------------------------- drafts ---- */

export const DraftRecordSchema = z.object({
  /** `exam_id` for an answer sheet, `session_id` for a worksheet/session. */
  draft_id: z.string().min(1),
  kind: z.enum(['exam', 'session']),
  exam_id: z.string().nullable(),
  started_at: epochMs().nullable(),
  time_limit_s: int().positive().nullable(),
  /**
   * Visible time (ms) the sheet has been open across earlier visits, for an untimed sheet resumed
   * later (GRD-B-07). Optional; `examTotalMs` in `@trainer/core` uses it when present.
   */
  active_ms: int().nonnegative().optional(),
  rows: z.array(
    z.object({
      n: int().positive(),
      response: z.string().nullable(),
      /** ms from exam start to the row's last change (§8.3; pacing only). */
      answered_at_ms: int().nonnegative().nullable(),
    }),
  ),
  updated_at: epochMs(),
});
export type DraftRecord = z.infer<typeof DraftRecordSchema>;

/* ------------------------------------- notes, bookmarks, settings, library */

export const NoteRecordSchema = z.object({
  problem_id: z.string().min(1),
  note: z.string().max(140),
  updated_at: epochMs(),
});
export type NoteRecord = z.infer<typeof NoteRecordSchema>;

export const BookmarkRecordSchema = z.object({
  problem_id: z.string().min(1),
  note: z.string().max(500).nullable(),
  created_at: epochMs(),
});
export type BookmarkRecord = z.infer<typeof BookmarkRecordSchema>;

export const SettingRecordSchema = z.object({
  key: z.string().min(1),
  value: z.json(),
  updated_at: epochMs(),
});
export type SettingRecord = z.infer<typeof SettingRecordSchema>;

/* ------------------------------------ imported setting values (GRD-B-09) */

/** `sheet:<exam_id>` (the current graded sheet) — not `sheet:<exam_id>:<submitted_at>` (a kept one). */
export const CURRENT_SHEET_KEY = /^sheet:[^:]+$/;
/** `sheet:<exam_id>:<submitted_at>`: a graded sheet kept after *Take this exam again* or an import. */
export const KEPT_SHEET_KEY = /^sheet:[^:]+:\d+$/;

const SheetRowSchema = z.looseObject({
  n: int().positive(),
  response: z.string().max(64).nullable(),
  answered_at_ms: int().nonnegative().nullable(),
});

/**
 * A graded exam sheet as the exam page stores it (`SheetResult` in `apps/web/src/islands/ResultsView.tsx`).
 * Loose: extra fields pass, so the web app can add optional fields without breaking imports. Checked
 * only on import (`settingValueProblem`), never on the device's own writes.
 */
export const SheetValueSchema = z
  .looseObject({
    v: z.literal(1),
    submitted_at: epochMs(),
    mode: z.enum(['exam', 'practice']),
    total_ms: int(),
    time_limit_ms: int().nonnegative().nullable(),
    rows: z.array(SheetRowSchema).max(30),
    results: z.array(z.boolean().nullable()).max(30),
    score: z.number().nonnegative(),
    rework: z.record(
      z.string().max(4),
      z.looseObject({ response: z.string().max(64).nullable(), correct: z.boolean().nullable() }),
    ),
    answers: z.record(z.string().max(4), z.string().max(64)),
    reworkLine: z.string().max(200).optional(),
  })
  .refine((s) => s.rows.length === s.results.length, 'rows and results differ in length');

const CardValueSchema = z.looseObject({
  v: z.literal(1),
  card: z.looseObject({
    phase: z.enum(['unanswered', 'retry_offered', 'resolved']),
    graded: int().nonnegative(),
    hintsUsed: int().nonnegative(),
    answerVisible: z.boolean(),
    solutionsVisible: z.boolean(),
    techniqueHint: z.boolean(),
  }),
  answer: z.string().max(64).nullable(),
  response: z.string().max(64).nullable(),
  message: z.string().max(2000),
});

/** Largest imported setting value, as JSON text (a graded sheet is about 3 KB). */
export const SETTING_VALUE_MAX_CHARS = 64 * 1024;

/**
 * Checks an imported setting's value against its key: `sheet:<exam>` is null or a graded sheet,
 * `sheet:<exam>:<t>` is a graded sheet submitted at t, `card:<id>` with `v: 1` is a saved card. Any
 * value must be at most 64 KB of JSON. Returns null when acceptable, else a short reason. A record
 * that fails is left out of the import and counted as `rejected`; it never reaches the page that
 * would read it (GRD-B-09a).
 */
export function settingValueProblem(key: string, value: unknown): string | null {
  let text: string | undefined;
  try {
    text = JSON.stringify(value);
  } catch {
    return 'not JSON';
  }
  if (text !== undefined && text.length > SETTING_VALUE_MAX_CHARS) return 'value too large';
  if (CURRENT_SHEET_KEY.test(key)) {
    if (value === null) return null;
    return SheetValueSchema.safeParse(value).success ? null : 'not a graded sheet';
  }
  if (KEPT_SHEET_KEY.test(key)) {
    const r = SheetValueSchema.safeParse(value);
    if (!r.success) return 'not a graded sheet';
    return key.endsWith(`:${r.data.submitted_at}`) ? null : 'key does not match submitted_at';
  }
  if (key.startsWith('sheet:')) return 'unknown sheet key';
  if (key.startsWith('card:')) {
    if (value === null) return null;
    if (typeof value !== 'object' || Array.isArray(value)) return 'not a saved card';
    if ((value as { v?: unknown }).v !== 1) return null; // another version: the page ignores it
    return CardValueSchema.safeParse(value).success ? null : 'not a saved card';
  }
  return null;
}

export const LibraryRecordSchema = z.object({
  exam_id: z.string().min(1),
  have: z.boolean(),
  reserved: z.boolean(),
  reading_source: z.enum(['paper', 'pdf', 'on_screen']).nullable(),
  updated_at: epochMs(),
});
export type LibraryRecord = z.infer<typeof LibraryRecordSchema>;

/* ----------------------------------------------------------- pdf files ---- */

/** One rectangle of a problem crop, in PDF points (origin bottom left); `page` is 1-based. */
export const CropSegmentSchema = z.object({
  page: int().positive(),
  x0: z.number(),
  y0: z.number(),
  x1: z.number(),
  y1: z.number(),
});

export const PdfFileRecordSchema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  exam_id: z.string().nullable(),
  n_pages: int().positive(),
  detector_version: z.string(),
  status: z.enum(['accepted', 'partial', 'failed', 'manual']),
  /** Index n-1 holds problem n's segments; null while undetected. */
  crops: z.array(z.array(CropSegmentSchema).nullable()),
  /** Problem numbers whose crop came from a manual "drag a box" step (§10.6.3 item 9). */
  manual: z.array(int().positive()),
  has_solution_markers: z.boolean(),
  added_at: epochMs(),
  size_bytes: int().nonnegative(),
  bytes_in: z.enum(['opfs', 'idb']),
});
export type PdfFileRecord = z.infer<typeof PdfFileRecordSchema>;

/** IndexedDB Blob fallback for PDF bytes when OPFS is unavailable (§10.6.4). Never leaves the device. */
export const PdfBlobRecordSchema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  blob: z.instanceof(Blob),
});
export type PdfBlobRecord = z.infer<typeof PdfBlobRecordSchema>;

/* -------------------------------------------------------------- outbox ---- */

export const OutboxRecordSchema = z.object({
  /** ULID; sorts by creation time. */
  key: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/),
  kind: z.enum(['grade', 'attempt', 'beacon']),
  /** Sent as the request's idempotency key; unique in the store. */
  idempotency_key: z.string().min(1),
  payload: z.json(),
  created_at: epochMs(),
  tries: int().nonnegative(),
  next_at: epochMs(),
  last_error: z.string().nullable(),
});
export type OutboxRecord = z.infer<typeof OutboxRecordSchema>;

/* ------------------------------------------------------------- stores ---- */

export const STORES = {
  meta: { keyPath: 'key', schema: MetaRecordSchema },
  state: { keyPath: 'key', schema: StateRecordSchema },
  attempts: { keyPath: 'attempt_key', schema: AttemptRecordSchema },
  drafts: { keyPath: 'draft_id', schema: DraftRecordSchema },
  notes: { keyPath: 'problem_id', schema: NoteRecordSchema },
  bookmarks: { keyPath: 'problem_id', schema: BookmarkRecordSchema },
  settings: { keyPath: 'key', schema: SettingRecordSchema },
  library: { keyPath: 'exam_id', schema: LibraryRecordSchema },
  pdf_files: { keyPath: 'sha256', schema: PdfFileRecordSchema },
  pdf_blobs: { keyPath: 'sha256', schema: PdfBlobRecordSchema },
  outbox: { keyPath: 'key', schema: OutboxRecordSchema },
} as const;

export interface StoreMap {
  meta: MetaRecord;
  state: StateRecord;
  attempts: AttemptRecord;
  drafts: DraftRecord;
  notes: NoteRecord;
  bookmarks: BookmarkRecord;
  settings: SettingRecord;
  library: LibraryRecord;
  pdf_files: PdfFileRecord;
  pdf_blobs: PdfBlobRecord;
  outbox: OutboxRecord;
}
export type StoreName = keyof StoreMap;
export const STORE_NAMES = Object.keys(STORES) as StoreName[];

/** Secondary indexes: only the outbox needs one (unique idempotency key). */
export const INDEXES: { store: StoreName; name: string; keyPath: string; unique: boolean }[] = [
  { store: 'outbox', name: 'by_idempotency_key', keyPath: 'idempotency_key', unique: true },
];
