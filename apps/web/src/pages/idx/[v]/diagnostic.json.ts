// The diagnostic item pool (docs/m2/diagnostic.md): every AMC 8/10/12 and AIME problem with text, a
// subject and a key, as [id, subject, D × 100, flags, topic mask] rows. Ids, tags and difficulty only:
// no answers, no text (the static scan checks). Versioned with the bank index, fetched only when a
// student starts a diagnostic, so the /diagnostic page itself stays small.
import type { APIRoute } from 'astro';
import { EXAMS, META, TAXONOMY, TEXT_PROBLEMS } from '../../../lib/data';
import { buildPool, POOL_CONTESTS } from '../../../lib/diagnostic';

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { v: META.idx_version } }];
}

export const GET: APIRoute = () => {
  const bits = new Map(TAXONOMY.topics.map((t) => [t.id, t.bit]));
  const rows = buildPool(EXAMS, TEXT_PROBLEMS, bits);
  // An empty pool shipped once (2026-11-25): content/topics.json was missing after a re-import, so
  // no problem had a subject and the live diagnostic could not start. Fail the build instead.
  const keyed = EXAMS.filter(
    (e) => (POOL_CONTESTS as readonly string[]).includes(e.contest) && e.key_grade !== null,
  ).length;
  if (keyed >= 20 && rows.length < 100) {
    throw new Error(
      `diagnostic pool has ${rows.length} items from ${keyed} keyed exams; run \`pnpm content:topics\` (writes content/topics.json) and rebuild`,
    );
  }
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
