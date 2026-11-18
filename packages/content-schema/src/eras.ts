// Contest eras: which exam variants exist in which years, exam labels, and the AoPS Wiki / LIVE
// link templates per era (§4.3 "Era details", §5.3). Pure functions, no dependencies, so the
// render package's C18 check and the import tools share one source of truth.

export type Contest = 'amc8' | 'amc10' | 'amc12' | 'aime';
export type Variant = '' | 'a' | 'b' | 'fa' | 'fb' | 'i' | 'ii';

export const CONTESTS: readonly Contest[] = ['amc8', 'amc10', 'amc12', 'aime'];
export const VARIANTS: readonly Variant[] = ['', 'a', 'b', 'fa', 'fb', 'i', 'ii'];

export const CONTEST_LABEL: Readonly<Record<Contest, string>> = {
  amc8: 'AMC 8',
  amc10: 'AMC 10',
  amc12: 'AMC 12',
  aime: 'AIME',
};

export const AOPS_WIKI_BASE = 'https://artofproblemsolving.com/wiki/index.php/';
export const LIVE_BASE = 'https://live.poshenloh.com';
/** Default per-problem templates; `{slug}` / `{path}` are the exam-level value, `{n}` the problem number. */
export const AOPS_PROBLEM_TPL = '{slug}/Problem_{n}';
export const LIVE_PROBLEM_TPL = '{path}/problem/{n}';

/**
 * Variants that existed for a contest in a given year (modern era, §5.6).
 * - AMC 8: 1999+, single exam, no 2021 contest.
 * - AMC 10 / AMC 12: 2000-2001 single exam (no A/B); 2002+ A and B; 2021 also Fall A/B.
 * - AIME: 1983-1999 single exam; 2000+ I and II.
 */
export function allowedVariants(contest: Contest, year: number): Variant[] {
  if (!Number.isInteger(year)) return [];
  switch (contest) {
    case 'amc8':
      return year >= 1999 && year !== 2021 ? [''] : [];
    case 'amc10':
    case 'amc12':
      if (year < 2000) return [];
      if (year <= 2001) return [''];
      if (year === 2021) return ['a', 'b', 'fa', 'fb'];
      return ['a', 'b'];
    case 'aime':
      if (year < 1983) return [];
      return year < 2000 ? [''] : ['i', 'ii'];
  }
}

export function isValidExam(contest: Contest, year: number, variant: Variant): boolean {
  return allowedVariants(contest, year).includes(variant);
}

export function examIdFor(contest: Contest, year: number, variant: Variant): string {
  return `${contest}-${year}${variant}`;
}

const EXAM_ID_RE = /^(amc8|amc10|amc12|aime)-(\d{4})(a|b|fa|fb|i|ii)?$/;

export function parseExamId(examId: string): { contest: Contest; year: number; variant: Variant } | null {
  const m = EXAM_ID_RE.exec(examId);
  if (!m) return null;
  return { contest: m[1] as Contest, year: Number(m[2]), variant: (m[3] ?? '') as Variant };
}

function variantSuffix(variant: Variant): string {
  switch (variant) {
    case '':
      return '';
    case 'a':
    case 'fa':
      return 'A';
    case 'b':
    case 'fb':
      return 'B';
    case 'i':
      return ' I';
    case 'ii':
      return ' II';
  }
}

/** Human label: "2023 AMC 10A", "2021 Fall AMC 10B", "2001 AMC 12", "2024 AIME I", "1995 AIME". */
export function examLabel(contest: Contest, year: number, variant: Variant): string {
  const fall = variant === 'fa' || variant === 'fb' ? 'Fall ' : '';
  return `${year} ${fall}${CONTEST_LABEL[contest]}${variantSuffix(variant)}`;
}

/**
 * The AoPS Wiki exam-level page slug the era calls for:
 * `2023_AMC_10A_Problems`, `2021_Fall_AMC_10A_Problems`, `2001_AMC_12_Problems`,
 * `2024_AIME_I_Problems`, `1995_AIME_Problems`, `2019_AMC_8_Problems`.
 */
export function expectedAopsSlug(contest: Contest, year: number, variant: Variant): string | null {
  if (!isValidExam(contest, year, variant)) return null;
  const fall = variant === 'fa' || variant === 'fb' ? 'Fall_' : '';
  const name = CONTEST_LABEL[contest].replace(' ', '_');
  const suffix = variantSuffix(variant).replace(' ', '_');
  return `${year}_${fall}${name}${suffix}_Problems`;
}

/**
 * LIVE exam path per `/past-contests/{contest}/{year}{variant}` (§4.3), e.g. `/past-contests/amc10/2025A`,
 * `/past-contests/amc8/2025`, `/past-contests/aime/2024I`. The Fall 2021 form (`2021FallA`) is an
 * unverified assumption; see docs/m1/deviations-content.md.
 */
export function expectedLivePath(contest: Contest, year: number, variant: Variant): string | null {
  if (!isValidExam(contest, year, variant)) return null;
  const fall = variant === 'fa' || variant === 'fb' ? 'Fall' : '';
  return `/past-contests/${contest}/${year}${fall}${variantSuffix(variant).trim()}`;
}

export function aopsExamUrl(slug: string): string {
  return `${AOPS_WIKI_BASE}${slug}`;
}

/** Per-problem URL template with `{n}` left in place for the client to fill. */
export function aopsProblemUrlTemplate(slug: string, tpl: string = AOPS_PROBLEM_TPL): string {
  return `${AOPS_WIKI_BASE}${tpl.replace('{slug}', slug)}`;
}

export function liveExamUrl(path: string): string {
  return `${LIVE_BASE}${path}`;
}

export function liveProblemUrlTemplate(path: string, tpl: string = LIVE_PROBLEM_TPL): string {
  return `${LIVE_BASE}${tpl.replace('{path}', path)}`;
}

/** Scoring rule per contest (Appendix A.1 `contest_exam.scoring_rule`). */
export function scoringRule(contest: Contest): 'amc8_1_0' | 'amc_6_1.5_0' | 'aime_1_0' {
  if (contest === 'amc8') return 'amc8_1_0';
  if (contest === 'aime') return 'aime_1_0';
  return 'amc_6_1.5_0';
}

export function timeLimitSeconds(contest: Contest): number {
  if (contest === 'amc8') return 40 * 60;
  if (contest === 'aime') return 180 * 60;
  return 75 * 60;
}
