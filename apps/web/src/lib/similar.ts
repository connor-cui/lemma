// "More like this" on a problem page (density review DEN-03): three problems from the same contest
// that share the most topics and sit closest in difficulty. Chosen at build time from public data
// (topics and D), so the rail costs no JS and carries no answers.
import { examOf, hasOwnPage, PROBLEMS, type ProblemAny, TEXT_PROBLEMS } from './data';

export interface Similar {
  slug: string;
  name: string;
  topics: string[];
  d: number;
  state: ProblemAny['difficulty']['state'];
}

interface Row extends Similar {
  family: string;
  examId: string;
}

let byFamily: Map<string, Row[]> | null = null;

function familyOf(p: ProblemAny): string {
  return p.tier === 'C' ? p.exam_id.slice(0, p.exam_id.indexOf('-')) : 'orig';
}

function rows(): Map<string, Row[]> {
  if (byFamily) return byFamily;
  const m = new Map<string, Row[]>();
  const add = (r: Row) => {
    const list = m.get(r.family) ?? [];
    list.push(r);
    m.set(r.family, list);
  };
  for (const p of PROBLEMS) {
    add({
      slug: p.slug,
      name: `Original problem ${Number(p.slug.slice(2))}`,
      topics: p.topics,
      d: p.difficulty.d,
      state: p.difficulty.state,
      family: 'orig',
      examId: 'orig',
    });
  }
  for (const p of TEXT_PROBLEMS.values()) {
    if (!hasOwnPage(p) || p.statement_html.trim() === '') continue;
    const exam = examOf(p);
    const diff = exam?.problems.find((x) => x.n === p.n)?.difficulty ?? p.difficulty;
    add({
      slug: p.slug,
      name: `${exam?.label ?? p.exam_id} #${p.n}`,
      topics: p.topics,
      d: diff.d,
      state: diff.state,
      family: familyOf(p),
      examId: p.exam_id,
    });
  }
  byFamily = m;
  return m;
}

/** Up to `k` problems like `p`: same contest, most shared topics, then nearest D, other exams first. */
export function similarTo(p: ProblemAny, d: number, k = 3): Similar[] {
  const list = rows().get(familyOf(p)) ?? [];
  const mine = new Set(p.topics);
  const examId = p.tier === 'C' ? p.exam_id : 'orig';
  const scored: { r: Row; s: number }[] = [];
  for (const r of list) {
    if (r.slug === p.slug) continue;
    let shared = 0;
    for (const t of r.topics) if (mine.has(t)) shared++;
    if (mine.size > 0 && shared === 0) continue;
    // Shared topics dominate; then closeness in D; a problem from the same exam ranks a little lower.
    const s = shared * 10 - Math.abs(r.d - d) * 2 - (r.examId === examId && examId !== 'orig' ? 1.5 : 0);
    scored.push({ r, s });
  }
  scored.sort((a, b) => b.s - a.s || a.r.slug.localeCompare(b.r.slug));
  return scored
    .slice(0, k)
    .map(({ r }) => ({ slug: r.slug, name: r.name, topics: r.topics, d: r.d, state: r.state }));
}
