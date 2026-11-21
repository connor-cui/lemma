// The bank index tuple has no room for a tournament round (`hmmt-2005-february-algebra`): its exam id
// can't be rebuilt from family, year and variant code. This file maps each such exam to the
// problem_idx values of its problems, so /problems and /shuffle name and link those rows exactly. It sits
// beside the family files under /idx/<version>/ (immutable, precached by the service worker).
import type { APIRoute } from 'astro';
import { EXAMS, META } from '../../../lib/data';

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { v: META.idx_version } }];
}

export const GET: APIRoute = () => {
  const out: Record<string, number[]> = {};
  for (const e of EXAMS) {
    if (e.exam_id === `${e.contest}-${e.year}${e.variant}`) continue;
    out[e.exam_id] = e.problems.map((p) => p.idx);
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
