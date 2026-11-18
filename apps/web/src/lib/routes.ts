// URL helpers shared by pages and islands (§9.2). Dependency-free so islands can import it cheaply.
// exam_id `amc10-2023a` ↔ route `/exams/amc10/2023a`; Tier O slug `o-0001` ↔ `/p/o-0001`.

export type ContestId = 'amc8' | 'amc10' | 'amc12' | 'aime';

export const CONTEST_LABEL: Record<ContestId, string> = {
  amc8: 'AMC 8',
  amc10: 'AMC 10',
  amc12: 'AMC 12',
  aime: 'AIME',
};

export const CONTEST_ORDER: ContestId[] = ['amc8', 'amc10', 'amc12', 'aime'];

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
  const base = CONTEST_LABEL[contest];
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
