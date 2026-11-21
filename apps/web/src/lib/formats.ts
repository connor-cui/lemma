// Answer formats as the data names them (M2 user request: the answer input follows the problem type).
// mc5 → A–E choices; int_0_999 → the 0–999 field with its note; proof and open → self-assessment; int,
// expr and any other format → a free-text field kept on this device (not graded here yet).

export type AnswerKind = 'mc5' | 'int' | 'proof' | 'free';

export function answerKind(format: string | null | undefined): AnswerKind {
  if (format === 'mc5') return 'mc5';
  if (format === 'int_0_999') return 'int';
  // `open`: the data has no answer, so it is self-assessed like a proof (M2 contract).
  if (format === 'proof' || format === 'open') return 'proof';
  return 'free';
}

/** The visible note under every AIME field. */
export const AIME_NOTE = 'Leading zeros are optional.';

/** The note under a free-text answer (a format this site can't grade yet). */
export const FREE_NOTE = 'Type your answer; it stays on this device. Check it against the official solution.';

/** "Statement not available" fallback copy (a problem without published text never renders as a bare row). */
export const NO_TEXT = 'Statement not available — read it on AoPS';

/** The lead of the inline fallback; the rest ("read it on AoPS ↗") is the link (noTextLink). */
export const NO_TEXT_LEAD = 'Statement not available —';

/** The fallback's link words: "read it on AoPS" for the AoPS Wiki, else "read it at the source". */
export function noTextLink(url: string | null | undefined): string {
  return !url || /artofproblemsolving\.com/.test(url) ? 'read it on AoPS' : 'read it at the source';
}

/**
 * The AoPS Wiki page for a problem, from its exam label ("2019 AMC 10B" → …/2019_AMC_10B_Problems/Problem_17).
 * Used only when the build gives no link; the exam page's own links win.
 */
export function aopsProblemUrl(examLabel: string, n: number): string {
  const page = `${examLabel.replace(/\s+/g, '_')}_Problems`;
  return `https://artofproblemsolving.com/wiki/index.php/${encodeURIComponent(page)}/Problem_${n}`;
}

/** The solution link's words: "Solution on AoPS" for the AoPS Wiki, else "Solution at the source". */
export function solutionLinkText(url: string | null | undefined): string {
  return url && /artofproblemsolving\.com/.test(url) ? 'Solution on AoPS' : 'Solution at the source';
}
