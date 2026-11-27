// Typed access to the content build's public outputs (CONTRACTS "Build outputs"). These files hold no
// answers, hints or solutions; keys live only in keys.generated.ts, which only /api/* imports.
import type { Contest, EquivalentsTable, RatingState } from '@trainer/core';
import equivalentsJson from '../data/generated/equivalents.json';
import examsJson from '../data/generated/exams.json';
import metaJson from '../data/generated/meta.json';
import problemsJson from '../data/generated/problems.json';
import taxonomyJson from '../data/generated/taxonomy.json';
import { glueMathPunct } from './glue';
import { CONTEST_LABEL, type ContestId, isInline } from './routes';

/** Primary subject of a contest problem (one per problem; `topics` refine it). */
export type Subject = 'algebra' | 'geometry' | 'number_theory' | 'combinatorics';

export interface Difficulty {
  b: number;
  sd: number;
  d: number;
  state: RatingState;
  equiv: string;
}

export interface DiagramRef {
  n: number;
  role: string;
  url: string;
  width: number;
  height: number;
  alt: string;
  long_desc_html: string;
  not_to_scale: boolean;
  tap_to_enlarge: boolean;
  /**
   * Smallest visible label at natural size, in CSS px, when the build publishes it (DIA-B-02). The zoom
   * view then grows the figure until that label reaches 11 px. Optional: without it the zoom uses
   * max(2W, 1.5 × inline width), and the E2E measures the labels itself.
   */
  label_px_natural?: number | null;
}

export interface ProblemO {
  id: string;
  slug: string;
  idx: number;
  tier: 'O';
  format: 'mc5' | 'int_0_999';
  statement_html: string;
  choices: { label: string; html: string }[] | null;
  diagrams: DiagramRef[];
  topics: string[];
  techniques: string[];
  difficulty: Difficulty;
  attribution_html: string;
}

/**
 * Tier C (M2 CONTRACTS "Tier C"): a contest problem with its full text, imported from a page the
 * student saved. Same shape as Tier O plus its exam, number and source page; no answers, hints or
 * solutions. `proof` problems (USAMO, USAJMO, IMO) have no key and are self-assessed.
 */
export interface ProblemC extends Omit<ProblemO, 'tier' | 'format'> {
  tier: 'C';
  format: 'mc5' | 'int_0_999' | 'proof' | (string & {});
  exam_id: string;
  n: number;
  source_url: string;
  /** Optional: a statement hash or a `dup_of` id, when the build publishes them (AMC 10/12 dedupe). */
  statement_hash?: string;
  dup_of?: string | null;
  /** A community solution is served by /api/solution (D1); the text is never in static files. */
  has_solution?: boolean;
  /** Primary subject (AMC 8/10/12, AIME, AHSME, AJHSME), from content/topics.json. */
  subject?: Subject;
}

export type ProblemAny = ProblemO | ProblemC;

export interface ExamProblem {
  problem_id: string;
  idx: number;
  n: number;
  /** Primary subject, when the problem is tagged (content/topics.json). */
  subject?: Subject;
  topics: string[];
  techniques: string[];
  difficulty: Difficulty;
}

export interface ExamLinks {
  aops_exam_url?: string;
  live_exam_url?: string;
  aops_solution_url_template?: string;
  live_solution_url_template?: string;
}

export interface Exam {
  exam_id: string;
  contest: Contest;
  year: number;
  variant: string;
  label: string;
  n_problems: number;
  /** mc5, int_0_999, proof, or a format the pipeline adds (tournaments: `mixed`). */
  answer_format: 'mc5' | 'int_0_999' | 'proof' | (string & {});
  /** `null` for proof exams (no key, M2). */
  key_grade: string | null;
  /** Every problem of the exam has a Tier C record (M2): the exam page is the split-screen mock exam. */
  has_text?: boolean;
  links: ExamLinks | null;
  problems: ExamProblem[];
}

export interface TagDef {
  id: string;
  name: string;
  bit: number;
}

export interface Taxonomy {
  version: number;
  topics: TagDef[];
  techniques: TagDef[];
  families: string[];
  tuple: string[];
  variant_codes: Record<string, number>;
  state_codes: Record<RatingState, number>;
  flag_bits: {
    hasDiagram: number;
    placeholderKey: number;
    onScreen: number;
    solutionLinks: number;
    hasText?: number;
  };
}

// Punctuation stays on the line of the formula before it (lib/glue.ts), for every page and JSON feed.
const ALL_PROBLEMS = (problemsJson as unknown as ProblemAny[]).map((p) => {
  const q = p as ProblemAny & { statement_html?: string; choices?: { label: string; html: string }[] | null };
  return {
    ...q,
    ...(typeof q.statement_html === 'string' ? { statement_html: glueMathPunct(q.statement_html) } : {}),
    ...(Array.isArray(q.choices)
      ? { choices: q.choices.map((c) => ({ ...c, html: glueMathPunct(c.html) })) }
      : {}),
  } as ProblemAny;
});
/** Tier O originals (the M1 pages, the curve, the landing specimen). */
export const PROBLEMS = ALL_PROBLEMS.filter((p): p is ProblemO => p.tier === 'O');
/** Tier C contest problems with text, by problem id (every record, duplicates and tournament rounds too). */
export const TEXT_PROBLEMS: ReadonlyMap<string, ProblemC> = new Map(
  ALL_PROBLEMS.filter((p): p is ProblemC => p.tier === 'C').map((p) => [p.id, p]),
);
export const EXAMS = examsJson as unknown as Exam[];
export const EQUIVALENTS = equivalentsJson as unknown as EquivalentsTable[];
export const META = metaJson as {
  release_id: string;
  content_hash: string;
  built_at: string;
  idx_version: string;
};
export const TAXONOMY = taxonomyJson as unknown as Taxonomy;

const topicNames = new Map(TAXONOMY.topics.map((t) => [t.id, t.name]));
const techNames = new Map(TAXONOMY.techniques.map((t) => [t.id, t.name]));

export function topicName(id: string): string {
  return topicNames.get(id) ?? id;
}

export function techniqueName(id: string): string {
  return techNames.get(id) ?? id;
}

/** CONTRACTS: a placeholder-keyed exam shows "Practice answer key: still being checked.". */
export function isPlaceholderKey(exam: Pick<Exam, 'key_grade'>): boolean {
  return exam.key_grade === 'placeholder';
}

/** Equivalents table for one contest. */
export function tableFor(contest: Contest): EquivalentsTable | undefined {
  return EQUIVALENTS.find((t) => t.contest === contest);
}

/**
 * Contest facts for every family the web shows (M2 adds USAMO, USAJMO and IMO, which @trainer/core may
 * not know yet). Proof olympiads: two days of 3 problems, 4.5 hours each.
 */
export interface ContestFacts {
  label: string;
  minutes: number;
  format: 'mc5' | 'int_0_999' | 'proof' | 'mixed';
  /** Problems per day for proof contests (Day 1 / Day 2). */
  perDay?: number;
}

const FACTS: Record<string, ContestFacts> = {
  amc8: { label: 'AMC 8', minutes: 40, format: 'mc5' },
  amc10: { label: 'AMC 10', minutes: 75, format: 'mc5' },
  amc12: { label: 'AMC 12', minutes: 75, format: 'mc5' },
  aime: { label: 'AIME', minutes: 180, format: 'int_0_999' },
  usajmo: { label: 'USAJMO', minutes: 270, format: 'proof', perDay: 3 },
  usamo: { label: 'USAMO', minutes: 270, format: 'proof', perDay: 3 },
  imo: { label: 'IMO', minutes: 270, format: 'proof', perDay: 3 },
  ajhsme: { label: 'AJHSME', minutes: 40, format: 'mc5' },
  ahsme: { label: 'AHSME', minutes: 90, format: 'mc5' },
};

/** Short-answer tournaments: answers are integers or expressions, so this site can't grade them yet. */
const TOURNAMENTS = ['hmmt', 'pumac', 'smt', 'bmt', 'cmimc', 'cmm', 'cmwmc', 'dmm', 'mmaths', 'gim'];

export function contestFacts(contest: string): ContestFacts {
  const f = FACTS[contest];
  if (f) return f;
  const label = CONTEST_LABEL[contest as ContestId] ?? contest.toUpperCase();
  return { label, minutes: TOURNAMENTS.includes(contest) ? 60 : 0, format: 'mixed' };
}

/** "2019 AMC 10B #17": the source line of a contest problem. */
export function sourceLine(exam: Pick<Exam, 'label'>, n: number): string {
  return `${exam.label} #${n}`;
}

/** The exam a Tier C problem belongs to. */
export function examOf(p: Pick<ProblemC, 'exam_id'>): Exam | undefined {
  return EXAMS.find((e) => e.exam_id === p.exam_id);
}

/** Other exams' copies of a problem that has its own page (AMC 10/12 shared problems: `dup_of` points at the
 *  page that holds them), by that page's id. Built once, for the "Also 2019 AMC 10A Problem 12" line. */
export const ALIASES_OF: ReadonlyMap<string, ProblemC[]> = (() => {
  const m = new Map<string, ProblemC[]>();
  for (const p of TEXT_PROBLEMS.values()) {
    if (!p.dup_of) continue;
    const list = m.get(p.dup_of) ?? [];
    list.push(p);
    m.set(p.dup_of, list);
  }
  return m;
})();

/** Tier C problems by exam, in problem order (built once: the page builds would otherwise filter 17k
 *  records for each of 17k pages). */
export const TEXT_BY_EXAM: ReadonlyMap<string, ProblemC[]> = (() => {
  const m = new Map<string, ProblemC[]>();
  for (const p of TEXT_PROBLEMS.values()) {
    const list = m.get(p.exam_id) ?? [];
    list.push(p);
    m.set(p.exam_id, list);
  }
  for (const list of m.values()) list.sort((a, b) => a.n - b.n);
  return m;
})();

/**
 * Tier C problems that get their own /p page: not a duplicate (`dup_of` redirects to its canonical page
 * through _redirects) and not a tournament problem (read on its round's page).
 */
export function hasOwnPage(p: ProblemC): boolean {
  return !p.dup_of && !isInline(p.exam_id.slice(0, p.exam_id.indexOf('-')));
}
