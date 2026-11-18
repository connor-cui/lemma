// Per-exam status on /exams (§9.4.2, UI-A-14): "In progress" when a draft exists, "Scored 75" when a
// graded sheet is kept, nothing otherwise. Reads IndexedDB with the dependency-free reader, so the
// island adds no zod or @trainer/local code to the page.
import { useEffect, useState } from 'preact/hooks';
import { readRecord } from '../lib/idb-read';

interface Props {
  examId: string;
}

export default function ExamStatus({ examId }: Props) {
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
      const draft = await readRecord<{ started_at: number | null }>('drafts', examId);
      if (alive && draft && draft.started_at !== null) setText('In progress');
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
