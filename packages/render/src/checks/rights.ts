// C12: every published layer has a covering, non-revoked grant, and the attribution renders (§5.7).

import { isSyntheticVariant } from '../../../content-schema/src/eras';
import type { Grant, Layer } from '../../../content-schema/src/schemas';
import { attributionHtml, attributionVarsFor } from '../problem';
import type { CheckRecord, CheckResult } from './types';
import { result, summarize } from './util';

/** Layers a record publishes. Tier B publishes metadata only. */
export function publishedLayers(rec: CheckRecord): Layer[] {
  if (rec.kind === 'tier_b') return ['metadata'];
  const p = rec.problem;
  // Tier C publishes no hints or solutions (the AoPS solutions are only linked).
  const layers: Layer[] =
    rec.kind === 'tier_c' ? ['metadata', 'statement'] : ['metadata', 'statement', 'hint', 'solution'];
  if (p.format === 'mc5') layers.push('choices');
  if (p.diagrams.length > 0) layers.push('diagram');
  return layers;
}

export function grantFor(rec: CheckRecord, layer: Layer): string | undefined {
  return rec.kind === 'tier_b' ? rec.exam.rights : rec.problem.rights[layer];
}

export function isGrantActive(g: Grant, today: string): boolean {
  if (g.revoked_at && g.revoked_at.slice(0, 10) <= today) return false;
  if (g.expires_at && g.expires_at.slice(0, 10) < today) return false;
  return true;
}

export function c12(rec: CheckRecord, today: string = new Date().toISOString().slice(0, 10)): CheckResult {
  const problems: string[] = [];
  const tier = rec.kind === 'tier_b' ? 'B' : rec.kind === 'tier_c' ? 'C' : 'O';
  // Synthetic fixture exams (variant z, M2) have no rights to anything outside fixtures/.
  const synthetic =
    rec.kind === 'tier_b'
      ? isSyntheticVariant(rec.exam.variant)
      : rec.kind === 'tier_c' && (rec.problem.synthetic || /-\d{4}z-/.test(rec.id));
  if (synthetic && !rec.fixtureMode) problems.push('synthetic (made-up) content outside fixtures/');
  const used = new Set<Grant>();
  for (const layer of publishedLayers(rec)) {
    const id = grantFor(rec, layer);
    if (!id) {
      problems.push(`${layer}: no grant`);
      continue;
    }
    const g = rec.grants.find((x) => x.id === id);
    if (!g) {
      problems.push(`${layer}: unknown grant ${id}`);
      continue;
    }
    if (!isGrantActive(g, today)) problems.push(`${layer}: grant ${id} is revoked or expired`);
    if (!g.covers.includes(layer)) problems.push(`${layer}: grant ${id} does not cover this layer`);
    if (!g.tiers.includes(tier)) problems.push(`${layer}: grant ${id} does not cover tier ${tier}`);
    // Tier C publishes contest text only on the site owner's recorded decision (M2 "Publish gate").
    if (tier === 'C' && layer !== 'metadata' && g.kind !== 'user_decision')
      problems.push(`${layer}: Tier C needs a user_decision grant (${id} is ${g.kind})`);
    used.add(g);
  }
  const vars =
    rec.kind === 'tier_b'
      ? { id: rec.exam.exam_id, label: rec.exam.label, year: rec.exam.year, contest: rec.exam.contest, n: 1 }
      : attributionVarsFor(rec);
  for (const g of used) {
    if (attributionHtml(g, vars) === null) problems.push(`grant ${g.id}: attribution does not render`);
  }
  return problems.length === 0
    ? result(rec, 'C12', 'pass', 'every published layer is covered')
    : result(rec, 'C12', 'fail', summarize(problems));
}
