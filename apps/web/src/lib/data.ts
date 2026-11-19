// Typed access to the content build's public outputs (CONTRACTS "Build outputs"). These files hold no
// answers, hints or solutions; keys live only in keys.generated.ts, which only /api/* imports.
import type { Contest, EquivalentsTable, RatingState } from '@trainer/core';
import equivalentsJson from '../data/generated/equivalents.json';
import examsJson from '../data/generated/exams.json';
import metaJson from '../data/generated/meta.json';
import problemsJson from '../data/generated/problems.json';
import taxonomyJson from '../data/generated/taxonomy.json';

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

export interface ExamProblem {
  problem_id: string;
  idx: number;
  n: number;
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
  answer_format: 'mc5' | 'int_0_999';
  key_grade: string;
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
  flag_bits: { hasDiagram: number; placeholderKey: number; onScreen: number; solutionLinks: number };
}

export const PROBLEMS = problemsJson as unknown as ProblemO[];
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
