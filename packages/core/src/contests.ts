// Fixed facts about each contest (not START values): length, time limit, answer format, label.

import type { AnswerFormat, Contest } from './types';

export interface ContestInfo {
  label: string;
  nProblems: number;
  minutes: number;
  format: AnswerFormat;
}

export const CONTESTS: Readonly<Record<Contest, ContestInfo>> = {
  amc8: { label: 'AMC 8', nProblems: 25, minutes: 40, format: 'mc5' },
  amc10: { label: 'AMC 10', nProblems: 25, minutes: 75, format: 'mc5' },
  amc12: { label: 'AMC 12', nProblems: 25, minutes: 75, format: 'mc5' },
  aime: { label: 'AIME', nProblems: 15, minutes: 180, format: 'int_0_999' },
};

/** Exam time limit in milliseconds. */
export function examDurationMs(contest: Contest): number {
  return CONTESTS[contest].minutes * 60_000;
}
