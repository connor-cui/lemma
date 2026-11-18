/**
 * Suggests which exam a PDF is from its first page's text (§10.6.2). The student always confirms.
 * Exam ids follow docs/m1/CONTRACTS.md: amc10-2023a, amc12-2001, amc8-2024, aime-2024i,
 * aime-2024ii, amc10-2021fa (Fall A).
 */
import type { PageText } from './types';

export type Contest = 'amc8' | 'amc10' | 'amc12' | 'aime';

export interface ExamGuess {
  exam_id: string;
  contest: Contest;
  year: number;
  /** 'a' | 'b' | 'fa' | 'fb' | 'i' | 'ii' | null */
  variant: string | null;
  /** Problems the booklet should contain: 25 (AMC) or 15 (AIME). */
  expected: number;
  /** The text that matched. */
  matched: string;
}

const YEAR = '((?:19|20)\\d{2})';
/** "{year} AMC 8|10|12 [A|B]", with an optional "Fall" before AMC or after the letter. */
const AMC_YEAR_FIRST = new RegExp(
  `\\b${YEAR}\\s+(Fall\\s+)?AMC\\s*(8|10|12)(?:\\s*([AB]))?(?![0-9A-Za-z])`,
  'i',
);
/** "AMC 10 A Fall 2021", "AMC 12B 2019" (year after). */
const AMC_YEAR_LAST = new RegExp(
  `\\bAMC\\s*(8|10|12)(?:\\s*([AB]))?(?![0-9A-Za-z])\\s*(?:[-–—,]\\s*)?(Fall\\s+)?${YEAR}\\b`,
  'i',
);
/** "{year} AIME [I|II]" and "{year} American Invitational Mathematics Examination [I|II]". */
const AIME_YEAR_FIRST = new RegExp(
  `\\b${YEAR}\\s+(?:AIME|American\\s+Invitational\\s+Mathematics\\s+Examination)(?:\\s+(II|I|2|1)\\b)?`,
  'i',
);
const AIME_YEAR_LAST = new RegExp(
  `\\b(?:AIME|American\\s+Invitational\\s+Mathematics\\s+Examination)(?:\\s+(II|I|2|1)\\b)?\\s*(?:[-–—,]\\s*)?${YEAR}\\b`,
  'i',
);
const FALL_2021 = /\bFall\b/i;

export function expectedCount(contest: Contest): number {
  return contest === 'aime' ? 15 : 25;
}

function amcGuess(
  contest: Contest,
  year: number,
  letter: string | undefined,
  fall: boolean,
  matched: string,
) {
  const l = letter?.toLowerCase();
  let variant: string | null = null;
  if (contest !== 'amc8' && l) variant = fall && year === 2021 ? `f${l}` : l;
  return {
    exam_id: `${contest}-${year}${variant ?? ''}`,
    contest,
    year,
    variant,
    expected: expectedCount(contest),
    matched,
  };
}

/** Suggests an exam from text (normally the first page's text layer). Null when nothing matches. */
export function identifyExam(text: string): ExamGuess | null {
  const t = text.replace(/\s+/g, ' ');
  const fallAnywhere = FALL_2021.test(t);
  let m = AMC_YEAR_FIRST.exec(t);
  if (m) {
    const contest = `amc${m[3]}` as Contest;
    return amcGuess(contest, Number(m[1]), m[4], Boolean(m[2]) || fallAnywhere, m[0]);
  }
  m = AMC_YEAR_LAST.exec(t);
  if (m) {
    const contest = `amc${m[1]}` as Contest;
    return amcGuess(contest, Number(m[4]), m[2], Boolean(m[3]) || fallAnywhere, m[0]);
  }
  const a = AIME_YEAR_FIRST.exec(t);
  const b = a ? null : AIME_YEAR_LAST.exec(t);
  const hit = a ? { year: a[1], part: a[2], s: a[0] } : b ? { year: b[2], part: b[1], s: b[0] } : null;
  if (hit) {
    const year = Number(hit.year);
    const p = hit.part?.toUpperCase();
    const variant = p === 'I' || p === '1' ? 'i' : p === 'II' || p === '2' ? 'ii' : null;
    return {
      exam_id: `aime-${year}${variant ?? ''}`,
      contest: 'aime',
      year,
      variant,
      expected: 15,
      matched: hit.s,
    };
  }
  return null;
}

export function pageText(page: PageText): string {
  return page.items.map((i) => i.str).join(' ');
}

/** Identifies from the first page; falls back to the second (some files start with a blank cover). */
export function identifyFromPages(pages: readonly PageText[]): ExamGuess | null {
  for (const p of pages.slice(0, 2)) {
    const g = identifyExam(pageText(p));
    if (g) return g;
  }
  return null;
}

/** §10.6.2: the guess is confirmed when detection found exactly the expected count. */
export function countMatches(guess: ExamGuess, found: readonly number[]): boolean {
  if (found.length !== guess.expected) return false;
  return found.every((n, i) => n === i + 1);
}
