// Contest eras: which exam variants exist in which years, exam labels, and the AoPS Wiki / LIVE
// link templates per era (§4.3 "Era details", §5.3). Pure functions, no dependencies, so the
// render package's C18 check and the import tools share one source of truth.

export type Contest =
  | 'amc8'
  | 'amc10'
  | 'amc12'
  | 'aime'
  | 'usamo'
  | 'usajmo'
  | 'imo'
  /** AHSME (1950-1999), the AMC 12's predecessor; 30-50 problems by era. */
  | 'ahsme'
  /** AJHSME (1985-1998), the AMC 8's predecessor. */
  | 'ajhsme'
  /** Short-answer tournaments (M2, from the Trivial data set): one exam per round, e.g. `hmmt-2005-feb-algebra`. */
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
/**
 * `z` is the SYNTHETIC variant (M2): fixture exams such as `amc10-1999z` whose problems are made up.
 * It never collides with a real exam id, and C12 fails it outside fixtures/.
 */
export type Variant = '' | 'a' | 'b' | 'fa' | 'fb' | 'i' | 'ii' | 'z' | 'p';

export const CONTESTS: readonly Contest[] = [
  'amc8',
  'amc10',
  'amc12',
  'aime',
  'usamo',
  'usajmo',
  'imo',
  'ahsme',
  'ajhsme',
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
/** Tournaments: several rounds a year, short answers (integers or expressions). */
export const TOURNAMENT_CONTESTS: readonly Contest[] = [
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

export function isTournament(contest: Contest): boolean {
  return TOURNAMENT_CONTESTS.includes(contest);
}
/** The M1 contests with a short-answer key (AMC 8/10/12 multiple choice, AIME integer). */
export const KEYED_CONTESTS: readonly Contest[] = ['amc8', 'amc10', 'amc12', 'aime'];
/** Proof olympiads (M2): no key, no grading; the UI offers self-assessment. */
export const PROOF_CONTESTS: readonly Contest[] = ['usamo', 'usajmo', 'imo'];
/** `p` is the 2002 AMC 10P / 12P (the AoPS Wiki's name for that year's extra exam). */
export const VARIANTS: readonly Variant[] = ['', 'a', 'b', 'fa', 'fb', 'i', 'ii', 'z', 'p'];

export const CONTEST_LABEL: Readonly<Record<Contest, string>> = {
  amc8: 'AMC 8',
  amc10: 'AMC 10',
  amc12: 'AMC 12',
  aime: 'AIME',
  usamo: 'USAMO',
  usajmo: 'USAJMO',
  imo: 'IMO',
  ahsme: 'AHSME',
  ajhsme: 'AJHSME',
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

export function isProofContest(contest: Contest): boolean {
  return PROOF_CONTESTS.includes(contest);
}

/** Answer format per contest: AMC mc5, AIME int_0_999, olympiads proof. */
export function answerFormatFor(contest: Contest): 'mc5' | 'int_0_999' | 'proof' | 'mixed' {
  if (contest === 'aime') return 'int_0_999';
  // Tournament rounds mix integer, expression and unkeyed answers: each problem carries its own format.
  if (isTournament(contest)) return 'mixed';
  return isProofContest(contest) ? 'proof' : 'mc5';
}

/**
 * Usual problems per exam: AMC 25, AIME 15, USAMO/USAJMO/IMO 6 (two days of three), AHSME 50
 * (1950-59), 40 (1960-67), 35 (1968-73), 30 (1974-99). Importers read the real count from their
 * data when they have it (early USAMOs have 5 problems, two early IMOs 7).
 */
export function problemCountFor(contest: Contest, year?: number): number {
  if (contest === 'aime') return 15;
  if (contest === 'ahsme') {
    const y = year ?? 1999;
    return y < 1960 ? 50 : y < 1968 ? 40 : y < 1974 ? 35 : 30;
  }
  return isProofContest(contest) ? 6 : 25;
}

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
 * - USAMO 1972+, USAJMO 2010+, IMO 1959+ (no 1980 IMO): one exam a year.
 * The synthetic variant `z` is not listed here; `isValidExam` accepts it for any year.
 */
export function allowedVariants(contest: Contest, year: number): Variant[] {
  if (!Number.isInteger(year)) return [];
  if (isTournament(contest)) return year >= 1990 ? [''] : [];
  switch (contest) {
    case 'usamo':
      return year >= 1972 ? [''] : [];
    case 'usajmo':
      return year >= 2010 ? [''] : [];
    case 'imo':
      return year >= 1959 && year !== 1980 ? [''] : [];
    case 'ahsme':
      return year >= 1950 && year <= 1999 ? [''] : [];
    case 'ajhsme':
      return year >= 1985 && year <= 1998 ? [''] : [];
    case 'amc8':
      return year >= 1999 && year !== 2021 ? [''] : [];
    case 'amc10':
    case 'amc12':
      if (year < 2000) return [];
      if (year <= 2001) return [''];
      if (year === 2021) return ['a', 'b', 'fa', 'fb'];
      if (year === 2002) return ['a', 'b', 'p'];
      return ['a', 'b'];
    case 'aime':
      if (year < 1983) return [];
      return year < 2000 ? [''] : ['i', 'ii'];
    default:
      return [];
  }
}

export function isValidExam(contest: Contest, year: number, variant: Variant): boolean {
  if (variant === 'z')
    return Number.isInteger(year) && year >= 1900 && year <= 2999 && CONTESTS.includes(contest);
  return allowedVariants(contest, year).includes(variant);
}

export function isSyntheticVariant(variant: Variant): boolean {
  return variant === 'z';
}

/** `amc10-2023a`; tournament rounds add a round slug: `hmmt-2005-feb-algebra`. */
export function examIdFor(contest: Contest, year: number, variant: Variant, round?: string): string {
  return `${contest}-${year}${variant}${round ? `-${round}` : ''}`;
}

const EXAM_ID_RE =
  /^(amc8|amc10|amc12|aime|usamo|usajmo|imo|ahsme|ajhsme|hmmt|pumac|smt|bmt|cmimc|cmm|cmwmc|dmm|mmaths|gim)-(\d{4})(a|b|fa|fb|i|ii|z|p)?(?:-([a-z0-9]+(?:-[a-z0-9]+)*))?$/;

export function parseExamId(
  examId: string,
): { contest: Contest; year: number; variant: Variant; round?: string } | null {
  const m = EXAM_ID_RE.exec(examId);
  if (!m) return null;
  const out = { contest: m[1] as Contest, year: Number(m[2]), variant: (m[3] ?? '') as Variant };
  return m[4] ? { ...out, round: m[4] } : out;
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
    case 'z':
      return '';
    case 'p':
      return 'P';
  }
}

/**
 * Human label: "2023 AMC 10A", "2021 Fall AMC 10B", "2001 AMC 12", "2024 AIME I", "1995 AIME",
 * "2023 USAMO", "2023 IMO"; synthetic exams read "1999 AMC 10 (synthetic)".
 */
export function examLabel(contest: Contest, year: number, variant: Variant, roundLabel?: string): string {
  if (variant === 'z') return `${year} ${CONTEST_LABEL[contest]} (synthetic)`;
  if (roundLabel) return `${year} ${CONTEST_LABEL[contest]} ${roundLabel}`;
  const fall = variant === 'fa' || variant === 'fb' ? 'Fall ' : '';
  return `${year} ${fall}${CONTEST_LABEL[contest]}${variantSuffix(variant)}`;
}

/**
 * The AoPS Wiki exam-level page slug the era calls for:
 * `2023_AMC_10A_Problems`, `2021_Fall_AMC_10A_Problems`, `2001_AMC_12_Problems`,
 * `2024_AIME_I_Problems`, `1995_AIME_Problems`, `2019_AMC_8_Problems`.
 */
export function expectedAopsSlug(contest: Contest, year: number, variant: Variant): string | null {
  if (variant === 'z' || isTournament(contest) || !isValidExam(contest, year, variant)) return null;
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
  if (
    variant === 'z' ||
    isProofContest(contest) ||
    isTournament(contest) ||
    !isValidExam(contest, year, variant)
  )
    return null;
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
export function scoringRule(contest: Contest): 'amc8_1_0' | 'amc_6_1.5_0' | 'aime_1_0' | 'proof_7' | 'none' {
  if (isProofContest(contest)) return 'proof_7';
  if (isTournament(contest)) return 'none';
  if (contest === 'amc8' || contest === 'ajhsme') return 'amc8_1_0';
  if (contest === 'aime') return 'aime_1_0';
  return 'amc_6_1.5_0';
}

/** Exam time limit; for the proof olympiads this is one day (4.5 h; two days of three problems). */
export function timeLimitSeconds(contest: Contest): number {
  if (isProofContest(contest)) return 270 * 60;
  if (isTournament(contest)) return 60 * 60;
  if (contest === 'amc8' || contest === 'ajhsme') return 40 * 60;
  if (contest === 'ahsme') return 90 * 60;
  if (contest === 'aime') return 180 * 60;
  return 75 * 60;
}
