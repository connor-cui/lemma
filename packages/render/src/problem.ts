// Tier O record preparation (normalize every field) and full rendering (statement, choices, hints,
// solution, attribution). Rendering is memoized per record object so checks and the build share it.

import { createHash } from 'node:crypto';
import type { ContestProblem, Grant, Problem } from '../../content-schema/src/schemas';
import type { TextField, TextRecord } from './checks/types';
import { normalizeSource } from './normalize';
import { sanitizeAttributionHtml, sanitizeKatexHtml } from './sanitize';
import { type RichRender, renderRich } from './statement';

/** Text fields of a record: statement, choices, and (Tier O only) hints and the solution. */
export function prepareFields(problem: Problem | ContestProblem): TextField[] {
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
  // A Tier C `dup_of` record reaches here with its canonical record's text already filled in.
  add('statement', 'statement', problem.statement ?? '', problem.processed_statement);
  for (const c of problem.choices ?? []) add(`choice_${c.label}`, 'choice', c.src);
  // Tier C has no hints and no solution: the AoPS page's solutions are only linked, never imported.
  if (problem.tier === 'O') {
    for (const h of problem.hints) add(`hint_${h.level}`, 'hint', h.src);
    add('solution', 'solution', problem.solution.src);
  }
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

const cache = new WeakMap<TextRecord, RenderedProblem>();
let emptyRender: RichRender | null = null;
function emptyField(): RichRender {
  if (!emptyRender) emptyRender = renderRich('');
  return emptyRender;
}

export function renderProblem(rec: TextRecord): RenderedProblem {
  const hit = cache.get(rec);
  if (hit) return hit;
  const fields = rec.fields.map((f) => ({
    name: f.name,
    kind: f.kind,
    // The cached render drops the pre-sanitize HTML (a large KaTeX string tree nobody reads later).
    render: {
      ...renderRich(f.processed, f.kind === 'choice' ? { inline: true, displayStyle: true } : {}),
      rawHtml: '',
    },
  }));
  const byName = (n: string) => fields.find((f) => f.name === n)?.render;
  const out: RenderedProblem = {
    fields,
    statement: byName('statement') as RichRender,
    choices: (rec.problem.choices ?? []).map((c) => ({
      label: c.label,
      render: byName(`choice_${c.label}`) as RichRender,
    })),
    hints:
      rec.kind === 'tier_o'
        ? rec.problem.hints.map((h) => ({
            level: h.level,
            render: byName(`hint_${h.level}`) as RichRender,
          }))
        : [],
    // Tier C: no solution field; an empty render keeps the shape (it is never published).
    solution: byName('solution') ?? emptyField(),
  };
  cache.set(rec, out);
  return out;
}

/** Drops a record's cached renders (M2 scale: the build keeps only the published strings). */
export function forgetRender(rec: TextRecord): void {
  cache.delete(rec);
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
export function recordRenderHash(rec: TextRecord): string {
  const r = renderProblem(rec);
  const payload = JSON.stringify({
    fields: r.fields.map((f) => [f.name, f.render.html]),
    attribution: recordAttributionHtml(rec),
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
  /** The record's source page (Tier C); the grant's `link_text` links to it. */
  source_url?: string;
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
  if (grant.link_text && vars.source_url && text.includes(grant.link_text)) {
    html = html.replace(
      escapeHtml(grant.link_text),
      `<a href="${escapeHtml(vars.source_url)}" rel="noopener noreferrer">${escapeHtml(grant.link_text)}</a>`,
    );
  }
  const s = sanitizeAttributionHtml(html);
  // An attribution the sanitizer had to alter does not "render" (C12).
  return s.removed === 0 ? s.html : null;
}

/** Attribution variables of a record (Tier C: exam label, number and source page). */
export function attributionVarsFor(rec: TextRecord): AttributionVars {
  if (rec.kind === 'tier_o') return { id: rec.id };
  const p = rec.problem;
  return {
    id: rec.id,
    n: p.n,
    source_url: p.source_url,
    ...(rec.exam ? { label: rec.exam.label, year: rec.exam.year, contest: rec.exam.contest } : {}),
  };
}

/** The published attribution line of a record (statement grant), or null when it does not render. */
export function recordAttributionHtml(rec: TextRecord): string | null {
  const grant = rec.grants.find((g) => g.id === rec.problem.rights.statement);
  return grant ? attributionHtml(grant, attributionVarsFor(rec)) : null;
}
