// Tier O record preparation (normalize every field) and full rendering (statement, choices, hints,
// solution, attribution). Rendering is memoized per record object so checks and the build share it.

import { createHash } from 'node:crypto';
import type { Grant, Problem } from '../../content-schema/src/schemas';
import type { TextField, TierORecord } from './checks/types';
import { normalizeSource } from './normalize';
import { sanitizeAttributionHtml, sanitizeKatexHtml } from './sanitize';
import { type RichRender, renderRich } from './statement';

export function prepareFields(problem: Problem): TextField[] {
  const fields: TextField[] = [];
  const add = (name: string, kind: TextField['kind'], source: string, supplied?: string) => {
    if (supplied !== undefined) {
      // Stored processed source: no transforms are run; C16 verifies it against the author source.
      fields.push({ name, kind, source, processed: supplied, transforms: [], supplied: true });
      return;
    }
    const n = normalizeSource(source);
    fields.push({ name, kind, source, processed: n.processed, transforms: n.transforms, supplied: false });
  };
  add('statement', 'statement', problem.statement, problem.processed_statement);
  for (const c of problem.choices ?? []) add(`choice_${c.label}`, 'choice', c.src);
  for (const h of problem.hints) add(`hint_${h.level}`, 'hint', h.src);
  add('solution', 'solution', problem.solution.src);
  return fields;
}

export interface RenderedField {
  name: string;
  kind: TextField['kind'];
  render: RichRender;
}

export interface RenderedProblem {
  fields: RenderedField[];
  statement: RichRender;
  choices: { label: string; render: RichRender }[];
  hints: { level: number; render: RichRender }[];
  solution: RichRender;
}

const cache = new WeakMap<TierORecord, RenderedProblem>();

export function renderProblem(rec: TierORecord): RenderedProblem {
  const hit = cache.get(rec);
  if (hit) return hit;
  const fields = rec.fields.map((f) => ({
    name: f.name,
    kind: f.kind,
    render: renderRich(f.processed, f.kind === 'choice' ? { inline: true, displayStyle: true } : {}),
  }));
  const byName = (n: string) => fields.find((f) => f.name === n)?.render;
  const out: RenderedProblem = {
    fields,
    statement: byName('statement') as RichRender,
    choices: (rec.problem.choices ?? []).map((c) => ({
      label: c.label,
      render: byName(`choice_${c.label}`) as RichRender,
    })),
    hints: rec.problem.hints.map((h) => ({
      level: h.level,
      render: byName(`hint_${h.level}`) as RichRender,
    })),
    solution: byName('solution') as RichRender,
  };
  cache.set(rec, out);
  return out;
}

/** Hash of the rendered text fields only (kept for callers that have no record). */
export function renderHash(r: RenderedProblem): string {
  const payload = JSON.stringify(r.fields.map((f) => [f.name, f.render.html]));
  return createHash('sha256').update(payload).digest('hex');
}

/** A diagram's long description as published (`long_desc_html` in problems.json). */
export function longDescHtml(lines: readonly string[]): string {
  return lines.length
    ? sanitizeKatexHtml(`<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`).html
    : '';
}

/**
 * C15 snapshot hash of everything the sanitizer produces for a record (REN-B-11c): every rendered
 * text field, the attribution line and each diagram's long description. A KaTeX or DOMPurify
 * upgrade that changes any of them lists the record.
 */
export function recordRenderHash(rec: TierORecord): string {
  const r = renderProblem(rec);
  const grant = rec.grants.find((g) => g.id === rec.problem.rights.statement);
  const payload = JSON.stringify({
    fields: r.fields.map((f) => [f.name, f.render.html]),
    attribution: grant ? attributionHtml(grant, { id: rec.id }) : null,
    long_desc: rec.problem.diagrams.map((d) => [d.n, longDescHtml(d.long_desc)]),
  });
  return createHash('sha256').update(payload).digest('hex');
}

export interface AttributionVars {
  id?: string;
  label?: string;
  year?: number | string;
  contest?: string;
  n?: number | string;
}

/** Fills an attribution template; returns null if a placeholder is left unresolved. */
export function fillAttribution(tpl: string, vars: AttributionVars): string | null {
  const out = tpl.replace(/\{(id|label|year|contest|n)\}/g, (m, k: keyof AttributionVars) => {
    const v = vars[k];
    return v === undefined ? m : String(v);
  });
  return /\{[a-z_]+\}/.test(out) || out.trim().length === 0 ? null : out;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Attribution line as sanitized HTML; links the licence when the grant names one. */
export function attributionHtml(grant: Grant, vars: AttributionVars): string | null {
  const text = fillAttribution(grant.attribution, vars);
  if (text === null) return null;
  let html = escapeHtml(text);
  if (grant.licence && grant.licence_url && text.includes(grant.licence)) {
    html = html.replace(
      escapeHtml(grant.licence),
      `<a href="${escapeHtml(grant.licence_url)}" rel="license noopener noreferrer">${escapeHtml(grant.licence)}</a>`,
    );
  }
  const s = sanitizeAttributionHtml(html);
  // An attribution the sanitizer had to alter does not "render" (C12).
  return s.removed === 0 ? s.html : null;
}
