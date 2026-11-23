// Problem finder index (browse redesign): one file per contest, loaded only when that contest is shown.
// Each row is [href, statusRef, label, preview, d, year, n, flags]: flags bit 1 = has a figure. statusRef
// is '' when the saved-attempt id is the one in href, else `@<id>` (a shared problem saved under its
// canonical id); never a bare quoted id, so the static scan's key-entry rule stays strict. Only
// problems whose statement is on this site are listed. No answers: same content as the public pages.
import type { APIRoute } from 'astro';
import { EXAMS, META, PROBLEMS, TEXT_PROBLEMS } from '../../../../lib/data';
import { statementPreview } from '../../../../lib/preview';
import { CONTEST_ORDER, examPath, isInline } from '../../../../lib/routes';

export const prerender = true;

const CONTESTS = [...CONTEST_ORDER.filter((c) => EXAMS.some((e) => e.contest === c)), 'orig'];

export function getStaticPaths() {
  return CONTESTS.map((c) => ({ params: { v: META.idx_version, contest: c } }));
}

type Row = [string, string, string, string, number | null, number, number, number];

export const GET: APIRoute = ({ params }) => {
  const contest = params.contest ?? '';
  const rows: Row[] = [];
  if (contest === 'orig') {
    PROBLEMS.forEach((p, i) => {
      rows.push([
        `/p/${p.slug}`,
        '',
        `Original problem ${i + 1}`,
        statementPreview(p.statement_html),
        p.difficulty.d ?? null,
        0,
        i + 1,
        p.diagrams.length > 0 ? 1 : 0,
      ]);
    });
  } else {
    const inline = isInline(contest);
    for (const e of EXAMS) {
      if (e.contest !== contest) continue;
      for (const q of e.problems) {
        const t = TEXT_PROBLEMS.get(q.problem_id);
        if (!t) continue;
        const d = q.difficulty?.d;
        rows.push([
          inline ? `${examPath(e.exam_id)}#iq-${q.n}` : `/p/${q.problem_id}`,
          t.dup_of ? `@${t.dup_of}` : inline ? `@${q.problem_id}` : '',
          `${e.label} #${q.n}`,
          statementPreview(t.statement_html),
          typeof d === 'number' ? Math.round(d * 10) / 10 : null,
          e.year,
          q.n,
          t.diagrams.length > 0 ? 1 : 0,
        ]);
      }
    }
  }
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
