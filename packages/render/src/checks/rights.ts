// C12: every published layer has a covering, non-revoked grant, and the attribution renders (§5.7).

import type { Grant, Layer } from '../../../content-schema/src/schemas';
import { attributionHtml } from '../problem';
import type { CheckRecord, CheckResult } from './types';
import { result, summarize } from './util';

/** Layers a record publishes. Tier B publishes metadata only. */
export function publishedLayers(rec: CheckRecord): Layer[] {
  if (rec.kind === 'tier_b') return ['metadata'];
  const p = rec.problem;
  const layers: Layer[] = ['metadata', 'statement', 'hint', 'solution'];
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
  const tier = rec.kind === 'tier_b' ? 'B' : 'O';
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
    used.add(g);
  }
  const vars =
    rec.kind === 'tier_b'
      ? { id: rec.exam.exam_id, label: rec.exam.label, year: rec.exam.year, contest: rec.exam.contest, n: 1 }
      : { id: rec.problem.id };
  for (const g of used) {
    if (attributionHtml(g, vars) === null) problems.push(`grant ${g.id}: attribution does not render`);
  }
  return problems.length === 0
    ? result(rec, 'C12', 'pass', 'every published layer is covered')
    : result(rec, 'C12', 'fail', summarize(problems));
}
