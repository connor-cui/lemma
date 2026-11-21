// One island for every exam card on /exams (M2 scale: about 400 exams). It reads the graded sheets and
// the drafts in two IndexedDB reads and writes each card's status line ("Scored 75", "In progress ·
// 12/25") into its placeholder (`[data-exam-status]`), instead of one island per card. Renders nothing.
import { useEffect } from 'preact/hooks';
import { readAllRecords, readSettingsByPrefix } from '../lib/idb-read';

interface Draft {
  draft_id?: string;
  exam_id?: string;
  started_at: number | null;
  rows?: { response: string | null }[];
}

export default function ExamStatuses() {
  useEffect(() => {
    void (async () => {
      const slots = [...document.querySelectorAll<HTMLElement>('[data-exam-status]')];
      // The year table's chips (/exams at scale) carry no slot: the exam id comes from the link.
      const chips = [...document.querySelectorAll<HTMLAnchorElement>('a.ychip')];
      if (slots.length === 0 && chips.length === 0) return;
      const [sheets, drafts] = await Promise.all([
        readSettingsByPrefix<{ score?: number } | null>('sheet:'),
        readAllRecords<Draft>('drafts'),
      ]);
      const score = new Map<string, number>();
      for (const s of sheets) {
        const id = s.key.slice('sheet:'.length);
        if (!id.includes(':') && s.value && typeof s.value.score === 'number') score.set(id, s.value.score);
      }
      const draft = new Map<string, Draft>();
      for (const d of drafts) {
        const id = d.exam_id ?? d.draft_id;
        if (id && d.started_at !== null) draft.set(id, d);
      }
      const status = (id: string, total: number): string => {
        const sc = score.get(id);
        if (sc !== undefined) return `Scored ${sc}`;
        const d = draft.get(id);
        if (!d) return '';
        const rows = d.rows ?? [];
        const k = rows.filter((r) => typeof r?.response === 'string' && r.response !== '').length;
        const n = total || rows.length;
        return n ? `In progress · ${k}/${n}` : 'In progress';
      };
      for (const a of chips) {
        const [, , contest, exam] = a.pathname.split('/');
        const text = contest && exam ? status(`${contest}-${exam}`, 0) : '';
        if (!text) continue;
        const span = document.createElement('span');
        span.className = 'exam-status';
        span.textContent = text;
        a.append(span);
        a.setAttribute('aria-label', `${a.getAttribute('aria-label') ?? ''}, ${text}`);
      }
      for (const el of slots) {
        const text = status(el.dataset.examStatus ?? '', Number(el.dataset.total) || 0);
        el.textContent = text;
        el.hidden = text === '';
      }
    })();
  }, []);
  return null;
}
