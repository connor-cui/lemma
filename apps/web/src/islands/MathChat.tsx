// Ask Lemma (docs/m2/chatbot.md): the header button that opens the math tutor. Mounted once in
// Base.astro. Kept tiny on purpose: the panel, the Markdown renderer and KaTeX load with a dynamic
// import only when the panel first opens, so no page's first-load JS grows by more than this file.
// Hidden and disabled while a mock exam is running (the split exam, or a timed answer sheet).
import type { ComponentType } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { ChatPanelProps } from './chat/ChatPanel';

interface Props {
  /** The problem on screen (set on /p pages), sent so the tutor can read its statement. */
  problemId?: string;
}

/** True while an exam is running: the split-screen exam is on screen, or a timed sheet is counting. */
export function examRunning(doc: Document = document): boolean {
  if (doc.querySelector('[data-testid="split-exam"], [data-testid="diag-exam"]')) return true;
  for (const t of doc.querySelectorAll('[data-testid="sheet"] [data-testid="timer"]')) {
    if ((t.textContent ?? '').trim() !== 'Untimed') return true;
  }
  return false;
}

export default function MathChat({ problemId }: Props) {
  const [exam, setExam] = useState(false);
  const [open, setOpen] = useState(false);
  const [Panel, setPanel] = useState<ComponentType<ChatPanelProps> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const running = examRunning();
      setExam(running);
      if (running) setOpen(false);
    };
    check();
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(check);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const show = useCallback(() => {
    if (examRunning()) return;
    setLoadError(false);
    setOpen(true);
    if (!Panel) {
      import('./chat/ChatPanel')
        .then((m) => setPanel(() => m.default))
        .catch(() => {
          setOpen(false);
          setLoadError(true);
        });
    }
  }, [Panel]);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => buttonRef.current?.focus());
  }, []);

  if (exam) return null;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        class="ask-trigger"
        data-testid="ask-lemma"
        aria-label="Ask Lemma"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={show}
        disabled={open}
      >
        <svg
          class="ask-trigger-icon"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" />
        </svg>
        <span>Ask Lemma</span>
      </button>
      {loadError && (
        <p class="ask-trigger-error" role="status">
          The tutor couldn’t load. Check your connection and try again.
        </p>
      )}
      {open && Panel && <Panel problemId={problemId} onClose={close} />}
    </>
  );
}
