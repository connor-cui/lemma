// This device's mark on every problem it has met (the practice map and the daily problem): practice
// cards (settings `card:<id>`) and graded attempts (exams and practice), merged so solved beats missed
// beats tried. Read-only: opening IndexedDB never creates or upgrades it (idb-read).
import { readAllRecords, readSettingsByPrefix } from './idb-read';
import { attemptMark, better, cardMark, type Mark } from './practice-map';

export async function readMarks(): Promise<Map<string, Mark>> {
  const [cards, attempts] = await Promise.all([
    readSettingsByPrefix<{ card?: { phase?: string; resolvedBy?: string | null } } | null>('card:'),
    readAllRecords<{ problem_id?: string; outcome?: string }>('attempts'),
  ]);
  // Graded attempts first (exams, and practice tries)...
  const m = new Map<string, Mark>();
  for (const a of attempts) {
    const k = attemptMark(a.outcome);
    if (k && typeof a.problem_id === 'string') m.set(a.problem_id, better(m.get(a.problem_id), k));
  }
  // ...then a practice card speaks for its problem: a first miss with a retry still open is "tried", not
  // "missed". Only a solve recorded elsewhere (an exam) still lifts it.
  for (const r of cards) {
    const k = cardMark(r.value?.card);
    if (!k) continue;
    const id = r.key.slice(5);
    m.set(id, m.get(id) === 'solved' ? 'solved' : k);
  }
  return m;
}
