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

import {
  ackId,
  type CheckResult,
  renderProblem,
  type TierBRecord,
  type TierCRecord,
  type TierORecord,
} from '@trainer/render';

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

/**
 * Tier C gate (M2 "Publish gate"). A contest problem publishes when:
 * - it is not withdrawn, and its exam's metadata published (so the key reached the Worker);
 * - its statement grant is an active `kind: user_decision` grant (C12 checks coverage and tier C);
 * - no check fails, and every public field rendered without a math failure.
 * Warnings (C15 renderer drift, C19 unmeasurable raster labels, long alt text) do not block a
 * Tier C record: imports are bulk content without a per-record review, so they are listed in the
 * build report instead of needing an acknowledgement. An acknowledgement in the record is still
 * honoured in the report.
 */
export function gateTierC(
  rec: TierCRecord,
  results: readonly CheckResult[],
  examPublished: boolean,
  /** Math-failure lines already computed by the build's Tier C pass (skips a second render). */
  renderFailures?: readonly string[],
): GateResult & { warnings: string[] } {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const p = rec.problem;
  if (p.withdrawn) reasons.push('withdrawn: true');
  if (!rec.exam) reasons.push(`exam ${p.exam_id} has no exams/ record`);
  else if (!examPublished) reasons.push(`exam ${p.exam_id} is blocked (see its own reasons)`);
  const grant = rec.grants.find((g) => g.id === p.rights.statement);
  if (!grant) reasons.push(`statement grant ${p.rights.statement ?? '(none)'} not found`);
  else if (grant.kind !== 'user_decision')
    reasons.push(`statement grant ${grant.id} is kind ${grant.kind}; Tier C needs kind user_decision`);
  for (const r of results) {
    if (r.result === 'fail') reasons.push(`${r.check} fails: ${r.message}`);
    else if (r.result === 'warn' && !p.acks.some((a) => a.check === r.check && a.result_id === ackId(r)))
      warnings.push(`${r.check}: ${r.message}`);
  }
  if (renderFailures) reasons.push(...renderFailures);
  else
    for (const f of renderProblem(rec).fields) {
      if (f.render.failures.length > 0 || f.render.html.includes('math-error'))
        reasons.push(`${f.name} has ${f.render.failures.length} math span(s) that failed to render`);
    }
  return { publish: reasons.length === 0, reasons: [...new Set(reasons)], warnings };
}
