// The solution, shown under the answer area once asked for (lazy chunk; see ./lazy.tsx). Fetches it
// from POST /api/solution (never in a static file): a Tier O original's written solution, already
// rendered, or a contest problem's top community solution from D1, whose TeX is rendered here with
// KaTeX (loaded with this chunk, as the Ask Lemma panel does). Loading, error with Try again, and "no
// solution" (onNone, so the caller can hide its control) are all handled here.
import { useEffect, useRef, useState } from 'preact/hooks';
import ExternalLink from '../../components/ExternalLink';
import { ApiError, solution } from '../../lib/api';
import { renderSolutionMath, SOLUTION_MACROS, type TexRenderer } from '../../lib/solution-render';

export interface SolutionPanelProps {
  problemId: string;
  /** Move focus to the solution once it is on screen (the button that opened it is gone by then). */
  autoFocus?: boolean;
  /** Show the "More solutions" link (off where the page already links the source's solutions). */
  showMore?: boolean;
  /** Told when the server has no solution for this problem. */
  onNone?: () => void;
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
        maxExpand: 1000,
        output: 'htmlAndMathml',
        // A fresh copy per call: KaTeX writes to the macros object while it parses.
        macros: { ...SOLUTION_MACROS },
      });
  });
  texPromise.catch(() => {
    texPromise = null;
  });
  return texPromise;
}

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'none' }
  | { kind: 'ready'; html: string; source: string | null; more: string | null };

export default function SolutionPanel({
  problemId,
  autoFocus = false,
  showMore = true,
  onNone,
}: SolutionPanelProps) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let live = true;
    setState({ kind: 'loading' });
    void (async () => {
      try {
        const reply = await solution(problemId, 0);
        const html = reply.tex ? renderSolutionMath(reply.html, await loadTex()) : reply.html;
        if (live)
          setState({ kind: 'ready', html, source: reply.source ?? null, more: reply.more_url ?? null });
      } catch (err) {
        if (!live) return;
        if (err instanceof ApiError && err.status === 404) {
          setState({ kind: 'none' });
          onNone?.();
        } else
          setState({
            kind: 'error',
            message:
              err instanceof ApiError && err.status === 0 ? err.message : 'The solution could not be loaded.',
          });
      }
    })();
    return () => {
      live = false;
    };
  }, [problemId, attempt]);

  useEffect(() => {
    if (state.kind === 'ready' && autoFocus) ref.current?.focus({ preventScroll: false });
  }, [state.kind]);

  if (state.kind === 'loading')
    return (
      <p class="label muted solution-status" aria-live="polite">
        Loading the solution…
      </p>
    );
  if (state.kind === 'none')
    return <p class="t-small muted solution-status">There is no written solution for this problem yet.</p>;
  if (state.kind === 'error')
    return (
      <p class="field-error solution-status" role="alert">
        {state.message}{' '}
        <button
          type="button"
          class="btn-tertiary"
          onClick={() => setAttempt((n) => n + 1)}
          data-focus="solution-retry"
        >
          Try again
        </button>
      </p>
    );
  const label = state.source ? `Solution from ${state.source}` : 'Our solution';
  return (
    <section
      ref={ref}
      class={`solution-body${state.source ? ' is-community' : ''}`}
      data-testid="solution"
      tabIndex={-1}
      data-focus="solution"
      aria-label={label}
    >
      <div class="solution-text" dangerouslySetInnerHTML={{ __html: state.html }} />
      {state.source && (
        <p class="solution-credit t-small muted">
          {label}
          {showMore && state.more && (
            <>
              {' · '}
              <ExternalLink href={state.more} class="ext">
                More solutions <span aria-hidden="true">↗</span>
              </ExternalLink>
            </>
          )}
        </p>
      )}
    </section>
  );
}
