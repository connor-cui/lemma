// Per-exam status on /exams (§9.4.2, UI-A-14; visual spec §4.4): "In progress · 12/25" when a draft
// exists, "Scored 75" when a graded sheet is kept, nothing otherwise. Reads IndexedDB with the dependency-free reader, so the
// island adds no zod or @trainer/local code to the page.
import { useEffect, useState } from 'preact/hooks';
import { readRecord } from '../lib/idb-read';

interface Props {
  examId: string;
  /** The exam's length, for "12/25". Without it the draft line is just "In progress". */
  total?: number;
}

interface DraftRecord {
  started_at: number | null;
  rows?: { response: string | null }[];
}

/** Rows of a draft that hold an answer. */
function answered(d: DraftRecord): number {
  return (d.rows ?? []).filter((r) => typeof r?.response === 'string' && r.response !== '').length;
}

export default function ExamStatus({ examId, total }: Props) {
  const [text, setText] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      const sheet = await readRecord<{ value: { score?: number } | null }>('settings', `sheet:${examId}`);
      if (!alive) return;
      if (sheet?.value && typeof sheet.value.score === 'number') {
        setText(`Scored ${sheet.value.score}`);
        return;
      }
      const draft = await readRecord<DraftRecord>('drafts', examId);
      if (alive && draft && draft.started_at !== null) {
        setText(total ? `In progress · ${answered(draft)}/${total}` : 'In progress');
      }
    })();
    return () => {
      alive = false;
    };
  }, [examId]);

  return text ? (
    <span class="exam-status" data-testid="exam-status">
      {text}
    </span>
  ) : null;
}
