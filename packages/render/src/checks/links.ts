// C18: link slugs present and human-verified for every Tier B exam with links enabled, and the
// stored slug matches the template the exam's era calls for (§4.3, §5.3).

import {
  AOPS_PROBLEM_TPL,
  expectedAopsSlug,
  expectedLivePath,
  LIVE_PROBLEM_TPL,
} from '../../../content-schema/src/eras';
import type { CheckResult, TierBRecord } from './types';
import { result, summarize } from './util';

function verification(
  what: string,
  v: { verified_by?: string | null | undefined; verified_at?: string | null | undefined },
  fixtureMode: boolean,
  problems: string[],
) {
  if (!v.verified_by || !v.verified_at)
    problems.push(`${what}: not human-verified (verified_by and verified_at required)`);
  else if (v.verified_by === 'fixture' && !fixtureMode)
    problems.push(`${what}: verified_by "fixture" outside fixtures/`);
}

export function c18(rec: TierBRecord): CheckResult {
  const { exam, links } = rec;
  if (!exam.links?.enabled) return result(rec, 'C18', 'pass', 'links disabled for this exam');
  if (!links.aops_enabled && !links.live_enabled)
    return result(rec, 'C18', 'pass', 'links disabled globally');
  const problems: string[] = [];
  if (links.aops_enabled) {
    const a = exam.links.aops;
    if (!a) problems.push('AoPS slug missing');
    else {
      verification('AoPS slug', a, rec.fixtureMode, problems);
      const want = expectedAopsSlug(exam.contest, exam.year, exam.variant);
      if (a.slug !== want) problems.push(`AoPS slug ${a.slug} does not match the era template ${want}`);
      if (a.problem_tpl !== AOPS_PROBLEM_TPL)
        problems.push(`AoPS problem template ${a.problem_tpl} ≠ ${AOPS_PROBLEM_TPL}`);
    }
  }
  if (links.live_enabled) {
    const l = exam.links.live;
    if (!l) problems.push('LIVE path missing');
    else {
      verification('LIVE path', l, rec.fixtureMode, problems);
      const want = expectedLivePath(exam.contest, exam.year, exam.variant);
      if (l.path !== want) problems.push(`LIVE path ${l.path} does not match the era template ${want}`);
      if (l.problem_tpl !== LIVE_PROBLEM_TPL)
        problems.push(`LIVE problem template ${l.problem_tpl} ≠ ${LIVE_PROBLEM_TPL}`);
    }
  }
  return problems.length === 0
    ? result(rec, 'C18', 'pass', 'link slugs verified and match the era')
    : result(rec, 'C18', 'fail', `exam ships without links: ${summarize(problems)}`);
}
