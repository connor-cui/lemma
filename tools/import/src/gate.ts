// Publish gate (§6.8, build invariant §5.7). A Tier O statement publishes only if the record is
// approved, every check passes or its warning is acknowledged, every diagram role is
// human-approved, grants cover every layer, and every public field rendered without a math
// failure. A Tier B exam publishes its metadata when C09, C11 and C12 pass; it carries links only
// when C18 also passes.
//
// Acknowledgements are bound to the exact result they acknowledge (`result_id` = ackId(result)):
// a warning whose message changed (a new C15 hash, a new C19 measurement) is no longer covered.
//
// C20 (light plate in dark theme) is not decided here: the gate can't screenshot, and the web e2e
// enforces C20 on every published diagram page (CONTRACTS round-A rule 5). The gate never treats a
// missing C20 row as a pass; it simply has nothing to decide on.

import { ackId, type CheckResult, renderProblem, type TierBRecord, type TierORecord } from '@trainer/render';

export interface GateResult {
  publish: boolean;
  reasons: string[];
}

export function gateTierO(rec: TierORecord, results: readonly CheckResult[]): GateResult {
  const reasons: string[] = [];
  const p = rec.problem;
  if (p.tier !== 'O') reasons.push(`tier ${p.tier} cannot publish a statement`);
  if (p.status !== 'approved') reasons.push(`status is ${p.status}, not approved`);
  if (!p.published) reasons.push('published: false');
  for (const r of results) {
    if (r.result === 'fail') {
      reasons.push(`${r.check} fails: ${r.message}`);
      continue;
    }
    if (r.result !== 'warn') continue;
    const id = ackId(r);
    const acks = p.acks.filter((a) => a.check === r.check);
    if (acks.length === 0)
      reasons.push(`${r.check} warning not acknowledged (result_id ${id}): ${r.message}`);
    else if (!acks.some((a) => a.result_id === id))
      reasons.push(
        `${r.check} acknowledgement does not match the current result (needs result_id ${id}; re-review): ${r.message}`,
      );
  }
  // Build invariant (REN-A-01): whatever the acks say, a public field never publishes a math
  // failure (a raw-TeX error block). Solutions and hints are Worker-only but must render too.
  for (const f of renderProblem(rec).fields) {
    if (f.render.failures.length > 0 || f.render.html.includes('math-error'))
      reasons.push(`${f.name} has ${f.render.failures.length} math span(s) that failed to render`);
  }
  for (const d of p.diagrams) {
    if (d.validation_status !== 'human_approved')
      reasons.push(`diagram ${d.n} (${d.role}) is ${d.validation_status}`);
    if (d.method === 'human_redrawn' && new Set(d.reviewed_by).size < 2) {
      reasons.push(`diagram ${d.n} is human_redrawn and needs two reviewers' sign-off`);
    }
  }
  return { publish: reasons.length === 0, reasons };
}

export function gateTierB(
  _rec: TierBRecord,
  results: readonly CheckResult[],
): GateResult & { links: boolean } {
  const reasons: string[] = [];
  for (const r of results) {
    if (r.check === 'C18') continue;
    if (r.result === 'fail') reasons.push(`${r.check} fails: ${r.message}`);
  }
  const links = results.some((r) => r.check === 'C18' && r.result === 'pass');
  return { publish: reasons.length === 0, reasons, links };
}
