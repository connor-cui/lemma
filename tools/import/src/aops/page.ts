// Recognises a saved AoPS Wiki page from its title (M2 "Inbox and importer"): an exam's Problems
// page ("2023 AMC 10A Problems", "2024 AIME I Problems", "2023 USAMO Problems", "2023 IMO
// Problems"), a single problem page ("2023 AMC 10A Problems/Problem 5") or an Answer Key page
// ("2023 AMC 10A Answer Key"). Synthetic fixture pages use the variant letter Z
// ("1999 AMC 10Z Problems", "1999 AIME Z Problems", "1999 IMO Z Problems").

import {
  AOPS_WIKI_BASE,
  type Contest,
  examIdFor,
  examLabel,
  expectedAopsSlug,
  isValidExam,
  type Variant,
} from '@trainer/content-schema';
import { type Element, find, hasClass, textOf } from './html';

export type PageKind = 'problems' | 'problem' | 'answer_key';

export interface PageIdentity {
  kind: PageKind;
  title: string;
  contest: Contest;
  year: number;
  variant: Variant;
  examId: string;
  label: string;
  /** Problem number of a single-problem page. */
  n?: number;
  /** AoPS slug of the exam's Problems page (null for synthetic exams). */
  slug: string | null;
  synthetic: boolean;
}

export type IdentifyResult = { ok: true; page: PageIdentity } | { ok: false; title: string; reason: string };

const CONTEST_NAMES: readonly [RegExp, Contest][] = [
  [/^AMC\s*8$/i, 'amc8'],
  [/^AMC\s*10$/i, 'amc10'],
  [/^AMC\s*12$/i, 'amc12'],
  [/^AIME$/i, 'aime'],
  [/^USAMO$/i, 'usamo'],
  [/^USAJMO$/i, 'usajmo'],
  [/^IMO$/i, 'imo'],
  [/^AHSME$/i, 'ahsme'],
  [/^AJHSME$/i, 'ajhsme'],
];

const TITLE_RE =
  /^(\d{4})\s+(Fall\s+)?(AMC\s*8|AMC\s*10|AMC\s*12|AIME|USAMO|USAJMO|IMO|AHSME|AJHSME)\s*([ABP]|III|II|I|Z)?\s+(Problems|Answer\s+Key)(?:\s*\/\s*Problem\s+(\d{1,2}))?$/i;

/** Page title without the site suffix, underscores as spaces, whitespace collapsed. */
export function cleanTitle(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\s+[-–—|]\s+(AoPS Wiki|Art of Problem Solving|AoPS)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The page's title: the MediaWiki h1, else <title>, else the file name. */
export function pageTitle(doc: Element, fileName: string): string {
  const h1 = find(
    doc,
    (e) => e.tag === 'h1' && (e.attrs.id === 'firstHeading' || hasClass(e, 'firstHeading')),
  );
  if (h1) {
    const t = cleanTitle(textOf(h1));
    if (t) return t;
  }
  const title = find(doc, (e) => e.tag === 'title');
  if (title) {
    const t = cleanTitle(textOf(title));
    if (t) return t;
  }
  return cleanTitle(fileName.replace(/\.html?$/i, ''));
}

function variantOf(contest: Contest, letter: string | undefined, fall: boolean): Variant | null {
  const l = (letter ?? '').toUpperCase();
  if (l === 'Z') return 'z';
  if (contest === 'aime') return l === '' ? '' : l === 'I' ? 'i' : l === 'II' ? 'ii' : null;
  if (contest === 'amc10' || contest === 'amc12') {
    if (l === '') return fall ? null : '';
    if (l === 'A') return fall ? 'fa' : 'a';
    if (l === 'B') return fall ? 'fb' : 'b';
    if (l === 'P') return fall ? null : 'p';
    return null;
  }
  return l === '' && !fall ? '' : null;
}

export function identifyTitle(title: string): IdentifyResult {
  const t = cleanTitle(title);
  const m = TITLE_RE.exec(t);
  if (!m) return { ok: false, title: t, reason: 'not an exam Problems, Problem or Answer Key page' };
  const year = Number(m[1]);
  const fall = Boolean(m[2]);
  const name = (m[3] ?? '').replace(/\s+/g, ' ');
  const contest = CONTEST_NAMES.find(([re]) => re.test(name))?.[1];
  if (!contest)
    return {
      ok: false,
      title: t,
      reason: `${name} is not a supported contest (AMC 8/10/12, AHSME, AJHSME, AIME, USAMO, USAJMO, IMO)`,
    };
  const variant = variantOf(contest, m[4], fall);
  if (variant === null || !isValidExam(contest, year, variant))
    return {
      ok: false,
      title: t,
      reason: `no such exam: ${year} ${fall ? 'Fall ' : ''}${name}${m[4] ?? ''}`,
    };
  const kindWord = (m[5] ?? '').toLowerCase();
  const n = m[6] ? Number(m[6]) : undefined;
  const kind: PageKind = kindWord.startsWith('answer')
    ? 'answer_key'
    : n !== undefined
      ? 'problem'
      : 'problems';
  if (kind === 'answer_key' && n !== undefined)
    return { ok: false, title: t, reason: 'unexpected answer key sub-page' };
  return {
    ok: true,
    page: {
      kind,
      title: t,
      contest,
      year,
      variant,
      examId: examIdFor(contest, year, variant),
      label: examLabel(contest, year, variant),
      ...(n !== undefined ? { n } : {}),
      slug: expectedAopsSlug(contest, year, variant),
      synthetic: variant === 'z',
    },
  };
}

/** Base URL of the exam's Problems page; synthetic pages point at example.invalid, never at AoPS. */
export function examPageUrl(page: PageIdentity): string {
  if (page.synthetic || !page.slug) {
    const fake = page.title
      .replace(/\s*\/\s*Problem\s+\d+$/i, '')
      .replace(/ Answer Key$/i, ' Problems')
      .replace(/ /g, '_');
    return `https://example.invalid/lemma-synthetic/${encodeURIComponent(fake)}`;
  }
  return `${AOPS_WIKI_BASE}${page.slug}`;
}

/** URL of a problem's section on the source page (the "Solution on AoPS" link). */
export function problemUrl(page: PageIdentity, n: number, sectionId: string): string {
  const base = examPageUrl(page);
  if (page.kind === 'problem') return `${base}/Problem_${n}`;
  return `${base}#${encodeURIComponent(sectionId).replace(/%20/g, '_')}`;
}
