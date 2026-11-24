// The diagnostic item pool (docs/m2/diagnostic.md): every AMC 8/10/12 and AIME problem with text, a
// subject and a key, as [id, subject, D × 100, flags, topic mask] rows. Ids, tags and difficulty only:
// no answers, no text (the static scan checks). Versioned with the bank index, fetched only when a
// student starts a diagnostic, so the /diagnostic page itself stays small.
import type { APIRoute } from 'astro';
import { EXAMS, META, TAXONOMY, TEXT_PROBLEMS } from '../../../lib/data';
import { buildPool } from '../../../lib/diagnostic';

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { v: META.idx_version } }];
}

export const GET: APIRoute = () => {
  const bits = new Map(TAXONOMY.topics.map((t) => [t.id, t.bit]));
  const rows = buildPool(EXAMS, TEXT_PROBLEMS, bits);
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
