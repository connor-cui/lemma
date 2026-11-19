// "Not saved yet" (TEC-01, TEC-02, TEC-07): shown, non-modal, while a local write is waiting because it
// failed. Silent while writes go through. Used inside the islands that write (AnswerSheet, AnswerBox).
import { useEffect, useState } from 'preact/hooks';
import { onSaveStatus, type SaveStatus } from '../lib/saver';

// Each text says what is true for its cause (TA-03, TA-07).
const TEXT: Record<NonNullable<SaveStatus['problem']>, string> = {
  offline:
    "Not saved yet: you're offline and this page can't reach its saving code. Your answers are kept in this tab; reconnect, or reload once you're online, to save them.",
  load: "Not saved yet: this page couldn't load the part that saves your answers. They're kept in this tab; reload the page to save them.",
  blocked:
    "Not saved: this browser isn't letting the site store data (private mode or blocked site data). Your answers are kept only in this tab and are gone when you close it.",
  quota:
    "Out of space: this device couldn't store your answers, but they're still here, in this tab and kept for the next visit. Free some space or download a backup (Settings), then reload this page.",
  reset:
    'Storage was reset or upgraded in another tab, so this page can no longer save. Reload this page; your answers are kept in this tab until then.',
  refused:
    "Some answers couldn't be saved: this version of the site couldn't store them as they were. Later answers are still being saved.",
};

export default function SaveNotice() {
  const [s, setS] = useState<SaveStatus>({ pending: 0, failed: 0, problem: null });
  useEffect(() => onSaveStatus(setS), []);
  // The live region is always there, so the notice is announced when it appears.
  return (
    <div role="status" class="save-notice-region">
      {s.problem && (
        <p class="notice notice-save" data-testid="save-notice" data-problem={s.problem}>
          {TEXT[s.problem]}
        </p>
      )}
    </div>
  );
}
