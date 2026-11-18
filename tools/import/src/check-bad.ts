// pnpm check:fixtures-bad — AT-M1-01: each fixtures/bad/Cxx-*.yaml record fails exactly Cxx and no
// other fail-level check. For warn-level checks (C15, C19) the record must warn on Cxx. Every R1
// check must have at least one bad fixture.

import { CHECKS, type CheckResult, runChecks } from '@trainer/render';
import { loadBadFixtures } from './content';
import { BAD_DIR, FIXTURE_CONTENT_DIR, posixRel, REPO_ROOT } from './paths';

export interface BadOutcome {
  file: string;
  expected: string;
  ok: boolean;
  own: CheckResult | undefined;
  otherFails: CheckResult[];
  message: string;
}

export function checkBadFixtures(
  badDir = BAD_DIR,
  sharedDir = FIXTURE_CONTENT_DIR,
): { outcomes: BadOutcome[]; problems: string[] } {
  const { records, errors } = loadBadFixtures(badDir, sharedDir);
  const problems = errors.map((e) => `${posixRel(REPO_ROOT, e.file)}: ${e.message}`);
  const outcomes: BadOutcome[] = [];
  for (const b of records) {
    const results = runChecks(b.record);
    const info = CHECKS.find((c) => c.id === b.expected);
    const own = results.find((r) => r.check === b.expected);
    const otherFails = results.filter((r) => r.check !== b.expected && r.result === 'fail');
    const wanted = info?.level === 'warn' ? ['warn', 'fail'] : ['fail'];
    let message: string;
    let ok = true;
    if (!info) {
      ok = false;
      message = `${b.expected} is not an R1 check`;
    } else if (!own) {
      ok = false;
      message = `${b.expected} did not run`;
    } else if (!wanted.includes(own.result)) {
      ok = false;
      message = `${b.expected} ${own.result}: ${own.message}`;
    } else {
      message = `${b.expected} ${own.result}: ${own.message}`;
    }
    if (otherFails.length > 0) {
      ok = false;
      message += ` | also failed: ${otherFails.map((r) => `${r.check} (${r.message})`).join('; ')}`;
    }
    outcomes.push({ file: b.file, expected: b.expected, ok, own, otherFails, message });
  }
  for (const c of CHECKS) {
    if (!outcomes.some((o) => o.expected === c.id)) problems.push(`no bad fixture for ${c.id}`);
  }
  return { outcomes, problems };
}

const isMain = process.argv[1] && /check-bad\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const { outcomes, problems } = checkBadFixtures();
  for (const o of outcomes) {
    console.log(`${o.ok ? 'ok  ' : 'FAIL'} ${posixRel(REPO_ROOT, o.file)}  ${o.message}`);
  }
  for (const p of problems) console.log(`FAIL ${p}`);
  const bad = outcomes.filter((o) => !o.ok).length + problems.length;
  console.log(`${outcomes.length} bad fixtures, ${bad} problem(s)`);
  process.exitCode = bad > 0 ? 1 : 0;
}
