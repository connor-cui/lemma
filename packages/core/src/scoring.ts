// Official exam scores (§8.9.1, §9.4.3): AMC 10/12 score 6 per correct, 1.5 per blank, 0 per wrong;
// AMC 8 and AIME score 1 per correct.

import { CONTESTS } from './contests';
import type { Contest } from './types';

export interface ScoreBreakdown {
  score: number;
  correct: number;
  wrong: number;
  blank: number;
  /** Highest possible score for the contest. */
  max: number;
}

function usesBlankCredit(contest: Contest): boolean {
  return contest === 'amc10' || contest === 'amc12';
}

/** Score plus counts; `results[i]` is true (correct), false (wrong) or null (blank). */
export function scoreBreakdown(contest: Contest, results: readonly (boolean | null)[]): ScoreBreakdown {
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  for (const r of results) {
    if (r === true) correct++;
    else if (r === false) wrong++;
    else blank++;
  }
  const amc = usesBlankCredit(contest);
  const score = amc ? 6 * correct + 1.5 * blank : correct;
  const n = CONTESTS[contest].nProblems;
  return { score, correct, wrong, blank, max: amc ? 6 * n : n };
}

/** Official score (CONTRACTS): AMC 10/12 6/1.5/0; AMC 8 and AIME number correct. */
export function officialScore(contest: Contest, results: readonly (boolean | null)[]): number {
  return scoreBreakdown(contest, results).score;
}

/** A point on the exam-score chart; quick-logged exams are hollow points (§8.9.1, AT-M1-22). */
export interface ScorePoint {
  dateMs: number;
  score: number;
  hollow: boolean;
}

export function scorePoint(
  contest: Contest,
  results: readonly (boolean | null)[],
  dateMs: number,
  opts: { quickLog?: boolean } = {},
): ScorePoint {
  return { dateMs, score: officialScore(contest, results), hollow: opts.quickLog === true };
}

/** "Last 3 AMC 10 exams: 96, 102, 108." from scores in date order (§8.9.1). */
export function lastScoresLine(contest: Contest, scores: readonly number[], count = 3): string | null {
  if (scores.length === 0) return null;
  const last = scores.slice(-count);
  const label = CONTESTS[contest].label;
  const noun = last.length === 1 ? 'exam' : 'exams';
  return `Last ${last.length} ${label} ${noun}: ${last.join(', ')}.`;
}

/** "Answered 22, correct 16, blank 3" (§9.4.3 results view). */
export function resultsSummaryLine(results: readonly (boolean | null)[]): string {
  const { correct, blank, wrong } = scoreBreakdown('amc10', results);
  return `Answered ${correct + wrong}, correct ${correct}, blank ${blank}`;
}
