/// <reference types="astro/client" />
// The Ask Lemma chat panel (docs/m2/chatbot.md), loaded by MathChat on first open. A native modal
// <dialog>: the page behind is inert, Tab is kept inside, Escape closes, and focus goes back to the
// button. A bottom sheet on phones, a side panel from 840 px (styles/chat.css). Replies stream from
// POST /api/ask as SSE and render as Markdown-lite plus KaTeX (self-hosted, imported here, so it is a
// lazy chunk). The chat lives only in this page's memory: nothing is stored.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { renderChatMarkdown, type TexRenderer } from '../../lib/chat-md';

export interface ChatPanelProps {
  problemId?: string;
  onClose: () => void;
}

interface Msg {
  role: 'user' | 'assistant';
  content: string;
}

/** Mirrors the server's limits (lib/ask.ts), so the request is never refused for size. */
const MAX_MESSAGES = 16;
const MAX_MESSAGE_CHARS = 2000;
const MAX_TOTAL_CHARS = 12_000;

const FALLBACK: Record<number, string> = {
  0: 'Couldn’t reach the tutor. Check your connection and try again.',
  404: 'The tutor is resting: it isn’t available on this server.',
  429: 'You’re asking quickly. Wait a minute, then try again.',
  503: 'The tutor is resting until tomorrow.',
};

function errorFor(status: number, message?: unknown): string {
  if (typeof message === 'string' && message) return message;
  return FALLBACK[status] ?? 'The tutor couldn’t answer just now. Try again in a minute.';
}

/** The history to send: the latest messages that fit the server's limits, starting with a user turn. */
export function historyToSend(all: Msg[]): Msg[] {
  let out = all.slice(-MAX_MESSAGES);
  while (out.length > 1 && out.reduce((n, m) => n + m.content.length, 0) > MAX_TOTAL_CHARS)
    out = out.slice(1);
  while (out.length > 0 && out[0]?.role !== 'user') out = out.slice(1);
  return out;
}

let texPromise: Promise<TexRenderer> | null = null;
function loadTex(): Promise<TexRenderer> {
  texPromise ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([k]) => {
    const katex = k.default;
    return (tex: string, display: boolean) =>
      katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        trust: false,
        strict: 'ignore',
        maxSize: 20,
        maxExpand: 300,
        output: 'htmlAndMathml',
      });
  });
  return texPromise;
}

/** renderChatMarkdown escapes all model text; only its own tags and KaTeX's output remain. */
function Reply({ text, tex, busy }: { text: string; tex: TexRenderer | null; busy: boolean }) {
  const html = renderChatMarkdown(text, tex ?? undefined);
  return <div class="chat-reply" aria-busy={busy} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function ChatPanel({ problemId, onClose }: ChatPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tex, setTex] = useState<TexRenderer | null>(null);

  useLayoutEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    inputRef.current?.focus();
    loadTex()
      .then((fn) => setTex(() => fn))
      .catch(() => undefined);
    return () => {
      abortRef.current?.abort();
      if (d?.open) d.close();
    };
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, error]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const send = useCallback(
    async (text: string, base: Msg[] = messages) => {
      const q = text.trim().slice(0, MAX_MESSAGE_CHARS);
      if (!q || busy) return;
      const history = [...base, { role: 'user' as const, content: q }];
      setMessages([...history, { role: 'assistant', content: '' }]);
      setDraft('');
      setError(null);
      setBusy(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let reply = '';
      const show = (t: string) =>
        setMessages((ms) => {
          const next = ms.slice();
          next[next.length - 1] = { role: 'assistant', content: t };
          return next;
        });
      try {
        const body: Record<string, unknown> = { messages: historyToSend(history) };
        if (problemId) body.problemId = problemId;
        let res: Response;
        try {
          res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            credentials: 'same-origin',
            cache: 'no-store',
            signal: ctrl.signal,
          });
        } catch (e) {
          if (ctrl.signal.aborted) throw e;
          throw new Error(errorFor(0));
        }
        if (!res.ok) {
          const j = (await res.json().catch(() => null)) as { message?: unknown } | null;
          throw new Error(errorFor(res.status, j?.message));
        }
        if ((res.headers.get('Content-Type') ?? '').includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          let frame = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const events = buf.split('\n\n');
            buf = events.pop() ?? '';
            for (const ev of events) {
              let name = 'message';
              let data = '';
              for (const line of ev.split('\n')) {
                if (line.startsWith('event:')) name = line.slice(6).trim();
                else if (line.startsWith('data:')) data += line.slice(5).trim();
              }
              const obj = (data ? JSON.parse(data) : {}) as { t?: string; message?: string };
              if (name === 'error') throw new Error(errorFor(500, obj.message));
              if (typeof obj.t === 'string') reply += obj.t;
            }
            if (!frame) {
              frame = requestAnimationFrame(() => {
                frame = 0;
                show(reply);
              });
            }
          }
          if (frame) cancelAnimationFrame(frame);
        } else {
          const j = (await res.json()) as { reply?: unknown };
          reply = typeof j.reply === 'string' ? j.reply : '';
        }
        if (!reply.trim()) throw new Error(errorFor(500));
        show(reply);
      } catch (e) {
        if (ctrl.signal.aborted) {
          if (reply.trim()) show(`${reply}\n\n*(stopped)*`);
          else setMessages(history.slice(0, -1));
        } else {
          setError(e instanceof Error ? e.message : errorFor(500));
          // Drop the empty reply; keep a partial one, and the question, so they can ask again.
          setMessages(reply.trim() ? [...history, { role: 'assistant', content: reply }] : history);
        }
      } finally {
        abortRef.current = null;
        setBusy(false);
        inputRef.current?.focus();
      }
    },
    [busy, messages, problemId],
  );

  /** Tab and Shift+Tab wrap inside the panel (the modal dialog already makes the page inert). */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const d = dialogRef.current;
    if (!d) return;
    const items = [
      ...d.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), [tabindex="0"]'),
    ].filter((el) => el.offsetParent !== null);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const suggestions = problemId
    ? [
        'Give me a hint for this problem',
        'What topic is this problem testing?',
        'How does scoring work here?',
      ]
    : ['How do I take a timed mock exam?', 'What does difficulty D mean?', 'Teach me a counting trick'];
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');

  return (
    <dialog
      ref={dialogRef}
      class="chat-panel"
      aria-labelledby="chat-h"
      aria-describedby="chat-note"
      data-testid="chat-panel"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <header class="chat-head">
        <h2 id="chat-h" class="chat-title">
          Ask Lemma
        </h2>
        <button type="button" class="chat-close" aria-label="Close the tutor" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the log scrolls, so keyboard users must reach it. */}
      <div class="chat-log" ref={logRef} role="log" aria-label="Conversation" tabIndex={0}>
        {messages.length === 0 && (
          <div class="chat-empty">
            <p>
              A patient math tutor. Ask for a hint, a check of your idea, or a full solution when you’re
              ready.
              {problemId ? ' It can read the problem on this page.' : ''}
            </p>
            <ul class="chat-suggest" aria-label="Suggestions">
              {suggestions.map((s) => (
                <li key={s}>
                  <button type="button" class="chat-chip" onClick={() => send(s)}>
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div class="chat-msg is-user" key={i}>
              <span class="visually-hidden">You: </span>
              {m.content}
            </div>
          ) : (
            <div class="chat-msg is-tutor" key={i}>
              <span class="visually-hidden">Lemma: </span>
              {m.content === '' && busy ? (
                <span class="chat-thinking">Thinking…</span>
              ) : (
                <Reply text={m.content} tex={tex} busy={busy && i === messages.length - 1} />
              )}
            </div>
          ),
        )}
        {error && (
          <div class="chat-error" role="alert">
            <p>{error}</p>
            {lastUser && (
              <button
                type="button"
                class="btn-tertiary"
                onClick={() => send(lastUser.content, messages.slice(0, messages.lastIndexOf(lastUser)))}
              >
                Try again
              </button>
            )}
          </div>
        )}
      </div>
      <form
        class="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label for="chat-input" class="visually-hidden">
          Your question
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          class="chat-input"
          rows={2}
          maxLength={MAX_MESSAGE_CHARS}
          placeholder={problemId ? 'Ask about this problem…' : 'Ask a math question…'}
          value={draft}
          onInput={(e) => setDraft((e.currentTarget as HTMLTextAreaElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
        />
        {busy ? (
          <button type="button" class="btn chat-send" onClick={stop}>
            Stop
          </button>
        ) : (
          <button type="submit" class="btn btn-primary chat-send" disabled={!draft.trim()}>
            Send
          </button>
        )}
      </form>
      <p id="chat-note" class="chat-note">
        Answers come from an AI model on Cloudflare and can be wrong; check the math. Lemma keeps no copy of
        this chat.
      </p>
    </dialog>
  );
}
