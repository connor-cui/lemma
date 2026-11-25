// The practice map's data (/progress, lib/practice-map.ts): every AMC 8/10/12, AIME, AJHSME and AHSME
// exam as a row of problem cells, newest first. Ids and labels only: no answers, no text. Versioned with
// the bank index and fetched only when /progress opens.
import type { APIRoute } from 'astro';
import { EXAMS, hasOwnPage, META, TEXT_PROBLEMS } from '../../../lib/data';
import { MAP_CONTESTS, type MapContest, type MapExam } from '../../../lib/practice-map';
import { CONTEST_LABEL, variantLabel } from '../../../lib/routes';

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { v: META.idx_version } }];
}

export const GET: APIRoute = () => {
  const out: MapContest[] = [];
  for (const c of MAP_CONTESTS) {
    const exams: MapExam[] = EXAMS.filter((e) => e.contest === c && e.answer_format !== 'proof')
      .sort((a, b) => b.year - a.year || b.variant.localeCompare(a.variant))
      .map((e) => {
        const cells: string[] = [];
        for (let n = 1; n <= e.n_problems; n++) {
          const t = TEXT_PROBLEMS.get(`${e.exam_id}-${n}`);
          if (!t || t.statement_html.trim() === '') cells.push('');
          else if (t.dup_of) cells.push(t.dup_of);
          else cells.push(hasOwnPage(t) ? '=' : '');
        }
        const v = variantLabel(c, e.variant);
        return [e.exam_id, v ? `${e.year} ${v}` : String(e.year), cells];
      });
    if (exams.length > 0) out.push({ id: c, label: CONTEST_LABEL[c] ?? c.toUpperCase(), exams });
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
