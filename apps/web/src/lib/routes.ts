// URL helpers shared by pages and islands (§9.2). Dependency-free so islands can import it cheaply.
// exam_id `amc10-2023a` ↔ route `/exams/amc10/2023a`; Tier O slug `o-0001` ↔ `/p/o-0001`.

// M2: the real library adds the AMC's predecessors and short-answer tournaments (content-schema eras.ts).
export type ContestId =
  | 'amc8'
  | 'amc10'
  | 'amc12'
  | 'aime'
  | 'usajmo'
  | 'usamo'
  | 'imo'
  | 'ajhsme'
  | 'ahsme'
  | 'hmmt'
  | 'pumac'
  | 'smt'
  | 'bmt'
  | 'cmimc'
  | 'cmm'
  | 'cmwmc'
  | 'dmm'
  | 'mmaths'
  | 'gim';

export const CONTEST_LABEL: Record<ContestId, string> = {
  amc8: 'AMC 8',
  amc10: 'AMC 10',
  amc12: 'AMC 12',
  aime: 'AIME',
  usajmo: 'USAJMO',
  usamo: 'USAMO',
  imo: 'IMO',
  ajhsme: 'AJHSME',
  ahsme: 'AHSME',
  hmmt: 'HMMT',
  pumac: 'PUMaC',
  smt: 'SMT',
  bmt: 'BMT',
  cmimc: 'CMIMC',
  cmm: 'CMM',
  cmwmc: 'CMWMC',
  dmm: 'DMM',
  mmaths: 'MMATHS',
  gim: 'GiM',
};

export const CONTEST_ORDER: ContestId[] = [
  'amc8',
  'amc10',
  'amc12',
  'aime',
  'usajmo',
  'usamo',
  'imo',
  'ajhsme',
  'ahsme',
  'hmmt',
  'pumac',
  'smt',
  'bmt',
  'cmimc',
  'cmm',
  'cmwmc',
  'dmm',
  'mmaths',
  'gim',
];

/** Contests whose whole exam the site scores (core's officialScore knows them). */
export const SCORED_CONTESTS: readonly string[] = ['amc8', 'amc10', 'amc12', 'aime'];

/**
 * Short-answer tournaments (M2 real library: about 9,600 problems in 860 rounds). Their problems are shown
 * together on the round's exam page (`/exams/<contest>/<exam>#question-<n>`), not one page each, which
 * keeps the static file count under the deployment limit.
 */
export const INLINE_CONTESTS: readonly string[] = [
  'hmmt',
  'pumac',
  'smt',
  'bmt',
  'cmimc',
  'cmm',
  'cmwmc',
  'dmm',
  'mmaths',
  'gim',
];

export function isInline(contest: string): boolean {
  return INLINE_CONTESTS.includes(contest);
}

/** Where a problem with published text is read: its own page, or its round's page for a tournament. */
export function textProblemPath(examId: string, n: number): string {
  const { contest } = splitExamId(examId);
  return isInline(contest) ? `${examPath(examId)}#question-${n}` : problemPath(`${examId}-${n}`);
}

/** MAA competitions (their problems are © MAA). */
export const MAA_CONTESTS: readonly string[] = [
  'amc8',
  'amc10',
  'amc12',
  'aime',
  'usamo',
  'usajmo',
  'ahsme',
  'ajhsme',
];

/** `amc10-2023a` → `{contest: 'amc10', exam: '2023a'}`. */
export function splitExamId(examId: string): { contest: string; exam: string } {
  const i = examId.indexOf('-');
  return { contest: examId.slice(0, i), exam: examId.slice(i + 1) };
}

export function examPath(examId: string): string {
  const { contest, exam } = splitExamId(examId);
  return `/exams/${contest}/${exam}`;
}

/** Permalink of a Tier B problem: its exam-page anchor (§9.2). */
export function examProblemPath(examId: string, n: number): string {
  return `${examPath(examId)}#p${n}`;
}

export function problemPath(slug: string): string {
  return `/p/${slug}`;
}

/** Variant letters per taxonomy `variant_codes` ('' 0, a 1, b 2, fa 3, fb 4, i 5, ii 6). */
export const VARIANTS = ['', 'a', 'b', 'fa', 'fb', 'i', 'ii'] as const;

export function variantLabel(contest: string, variant: string): string {
  if (variant === '') return '';
  if (contest === 'aime') return variant.toUpperCase();
  if (variant === 'fa') return 'Fall A';
  if (variant === 'fb') return 'Fall B';
  return variant.toUpperCase();
}

/** Short exam label from its parts: "2023 AMC 10A", "2024 AIME I", "2021 AMC 10 Fall A". */
export function examLabel(contest: ContestId, year: number, variant: string): string {
  const base = CONTEST_LABEL[contest] ?? String(contest).toUpperCase();
  const v = variantLabel(contest, variant);
  if (v === '') return `${year} ${base}`;
  if (contest === 'aime' || v.startsWith('Fall')) return `${year} ${base} ${v}`;
  return `${year} ${base}${v}`;
}

/** exam_id from bank-index parts. */
export function examIdFrom(contest: ContestId, year: number, variantCode: number): string {
  return `${contest}-${year}${VARIANTS[variantCode] ?? ''}`;
}

/** Tier O slug from the `orig` family's number (`o-0001`). */
export function slugFromNumber(n: number): string {
  return `o-${String(n).padStart(4, '0')}`;
}
