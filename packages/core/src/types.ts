// Shared domain types for @trainer/core. Surface-specific types live in surface.ts (§10.3).

/** Contest families covered in R1 (§5.6). */
export type Contest = 'amc8' | 'amc10' | 'amc12' | 'aime';

/** Auto-graded answer formats (§6.9). `proof` (Phase 9) is never auto-graded, so it is not listed. */
export type AnswerFormat = 'mc5' | 'int_0_999';

/** Content tier (§5.2). Tier X is never stored, so it has no value here. */
export type Tier = 'B' | 'O' | 'M';

/** Per-student reading source for a Tier B exam (§5.3). */
export type ReadingSource = 'paper' | 'pdf' | 'web';

/** What an attempt logs as its origin (§8.3, §10.3). `beacon` is a batch-level source, not per attempt. */
export type AttemptSource =
  | 'on_screen'
  | 'pdf_viewer'
  | 'exam_sheet'
  | 'worksheet'
  | 'web_pointer'
  | 'self_report';

/** How time was measured for an attempt (§8.3) [R1-08]. */
export type TimingMode = 'visible_active' | 'wall_clock' | 'exam_total' | 'none';

/** Logged attempt outcome; matches the `attempt.outcome` CHECK in Appendix A.2. */
export type Outcome =
  | 'correct'
  | 'wrong'
  | 'omit'
  | 'skip'
  | 'timeout'
  | 'revealed'
  | 'too_hard'
  | 'too_easy'
  | 'abandoned'
  | 'unavailable';

/** Visible rating state (§7.7, CONTRACTS). Internal names: prior_only / provisional / calibrated. */
export type RatingState = 'rough' | 'early' | 'solid';

/** Internal confidence state names from §7.7. */
export type InternalRatingState = 'prior_only' | 'provisional' | 'calibrated';

/** Answer key entry as emitted to `keys.generated.ts` (CONTRACTS). */
export interface AnswerKey {
  format: AnswerFormat;
  answer: string;
  accepted?: string[];
}

/** Item metadata needed by the pure functions in this package (surface choice, grading, scoring). */
export interface ItemMeta {
  problemId: string;
  tier: Tier;
  format: AnswerFormat;
  /** Tier B/M: contest and exam position. */
  contest?: Contest;
  examId?: string;
  n?: number;
  /** Tier O/M: on-screen slug (`/p/{slug}`). */
  slug?: string;
  /** Human-confirmed primary technique tag, which enables the technique hint (§8.6 step 2). */
  primaryTechnique?: string | null;
  /** Exam-level external page used for the `web` reading source (§5.3). */
  examUrl?: string;
  /** Tier B: whether verified per-problem solution links exist (C18). Defaults to true. */
  hasSolutionLinks?: boolean;
}
