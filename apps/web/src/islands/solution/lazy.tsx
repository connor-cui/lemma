// The solution panel, loaded only when a student asks for a solution: the panel, its KaTeX and
// stylesheet are a dynamic import(), so no page pays for them up front (35 KB budget, §10.4).
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { SolutionPanelProps } from './SolutionPanel';

type Panel = (p: SolutionPanelProps) => JSX.Element;
let cached: Panel | null = null;

export function LazySolution(props: SolutionPanelProps) {
  const [P, setP] = useState<Panel | null>(() => cached);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (P) return;
    let live = true;
    import('./SolutionPanel')
      .then((m) => {
        cached = m.default;
        if (live) setP(() => cached);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [P, attempt]);
  if (P) return <P {...props} />;
  if (failed)
    return (
      <p class="field-error solution-status" role="alert">
        The solution could not be loaded.{' '}
        <button
          type="button"
          class="btn-tertiary"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </p>
    );
  return (
    <p class="label muted solution-status" aria-live="polite">
      Loading the solution…
    </p>
  );
}
