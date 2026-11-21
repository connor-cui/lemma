// Build-time views over the generated content shared by several pages.
import type { CurveItem } from './curve';
import { EXAMS, PROBLEMS } from './data';
import { SCORED_CONTESTS } from './routes';

/** Every published item for the difficulty curve: Tier B exam items plus Tier O originals. */
export function allCurveItems(): CurveItem[] {
  const out: CurveItem[] = [];
  for (const e of EXAMS) {
    // Only the AMC/AIME scale has a curve (M2: olympiads, predecessors and tournaments are left out).
    if (!SCORED_CONTESTS.includes(e.contest)) continue;
    for (const p of e.problems)
      out.push({ d: p.difficulty.d, state: p.difficulty.state, contest: e.contest });
  }
  for (const p of PROBLEMS) out.push({ d: p.difficulty.d, state: p.difficulty.state, contest: 'orig' });
  return out;
}
