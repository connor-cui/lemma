// The problem of the day (landing, lib/practice-map.ts): a fixed schedule of AMC 8/10/12 multiple-choice
// problems of middling difficulty, one per calendar day from DAILY_START. Ids, labels and difficulty
// only: no answers, no text. Fetched by the landing's DailyProblem island after first paint.
import type { APIRoute } from 'astro';
import { EXAMS, hasOwnPage, META, TEXT_PROBLEMS } from '../../../lib/data';
import { buildSchedule, DAILY_START, type DailyDay, type DailySchedule } from '../../../lib/practice-map';

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { v: META.idx_version } }];
}

const CONTESTS = new Set(['amc8', 'amc10', 'amc12']);

export const GET: APIRoute = () => {
  const cands: DailyDay[] = [];
  for (const e of EXAMS) {
    if (!CONTESTS.has(e.contest) || e.key_grade === null || e.year < 2000) continue;
    for (const q of e.problems) {
      const t = TEXT_PROBLEMS.get(q.problem_id);
      if (!t || !hasOwnPage(t) || t.format !== 'mc5' || (t.choices?.length ?? 0) !== 5) continue;
      if (t.statement_html.trim() === '') continue;
      const d = q.difficulty?.d;
      if (typeof d !== 'number' || d < 2 || d > 5.5) continue;
      cands.push([q.problem_id, `${e.label} #${q.n}`, Math.round(d * 100)]);
    }
  }
  const body: DailySchedule = { start: DAILY_START, days: buildSchedule(cands) };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
