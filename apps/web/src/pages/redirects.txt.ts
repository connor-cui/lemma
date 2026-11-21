// Duplicate problems (M2: the same problem in the AMC 10 and the AMC 12, `dup_of` in problems.json) have
// no page of their own; each old address redirects to its canonical page. Built as /redirects.txt and
// renamed to /_redirects by the build hook (astro.config.mjs), since Astro skips `_` routes. Workers
// static assets read it; the free plan allows 2,000 static rules (this list is about 550).
import type { APIRoute } from 'astro';
import { hasOwnPage, TEXT_PROBLEMS } from '../lib/data';
import { problemPath, textProblemPath } from '../lib/routes';

export const prerender = true;

export const GET: APIRoute = () => {
  const lines: string[] = [];
  for (const p of TEXT_PROBLEMS.values()) {
    if (!p.dup_of || hasOwnPage(p)) continue;
    const target = TEXT_PROBLEMS.get(p.dup_of);
    const to = target
      ? hasOwnPage(target)
        ? problemPath(target.slug)
        : textProblemPath(target.exam_id, target.n)
      : textProblemPath(p.exam_id, p.n);
    if (to.includes('#')) continue;
    lines.push(`${problemPath(p.slug)} ${to} 301`);
  }
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
