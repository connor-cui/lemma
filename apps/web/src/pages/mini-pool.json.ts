// /mini-pool.json (lib/mini.ts): per mini level, the problems a mini can draw, in five bands by problem
// number. Ids only: no answers, no text. At a fixed path because the Worker reads it too (through the
// ASSETS binding) to work out today's five; the day's pick itself needs a server-side salt.
import type { APIRoute } from 'astro';
import { EXAMS, isPlaceholderKey, TEXT_PROBLEMS } from '../lib/data';
import { bandOf, MINI_LEVELS, MINI_N, type MiniPool } from '../lib/mini';

export const prerender = true;

/** The first year of each level in the pool (AMC 10/12 began in 2000; the AMC 8 was renamed in 1999). */
const FROM: Record<string, number> = { amc8: 1999, amc10: 2000, amc12: 2000, aime: 1983 };

export const GET: APIRoute = () => {
  const pool = {} as MiniPool;
  for (const level of MINI_LEVELS) {
    const bands: Set<string>[] = Array.from({ length: MINI_N }, () => new Set());
    for (const e of EXAMS) {
      if (e.contest !== level || e.year < (FROM[level] ?? 0) || e.key_grade === null) continue;
      if (isPlaceholderKey(e)) continue;
      for (let n = 1; n <= e.n_problems; n++) {
        const t = TEXT_PROBLEMS.get(`${e.exam_id}-${n}`);
        if (!t || t.statement_html.trim() === '') continue;
        if (t.format === 'mc5' ? (t.choices?.length ?? 0) !== 5 : t.format !== 'int_0_999') continue;
        bands[bandOf(n, e.n_problems)]?.add(t.dup_of ?? t.id);
      }
    }
    pool[level] = bands.map((b) => [...b].sort());
  }
  return new Response(JSON.stringify(pool), { headers: { 'Content-Type': 'application/json' } });
};
