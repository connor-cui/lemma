// "Show solution" for problems without the graded answer panel (free answers, proofs, tournament
// rounds): one small button; the panel, its KaTeX and its styles load only on click (./solution/lazy).
// Nothing is graded on these problems, so opening the solution only shows it.
import { useState } from 'preact/hooks';
import { LazySolution } from './solution/lazy';

interface Props {
  problemId: string;
  /** Show the panel's "More solutions" link (off where the page already links the source). */
  showMore?: boolean;
}

export default function SolutionToggle({ problemId, showMore = false }: Props) {
  const [open, setOpen] = useState(false);
  const [none, setNone] = useState(false);
  if (none && !open) return null;
  return (
    <div class="solution-toggle" data-testid="solution-toggle">
      {open ? (
        <LazySolution problemId={problemId} autoFocus showMore={showMore} onNone={() => setNone(true)} />
      ) : (
        <button type="button" class="btn btn-reveal btn-solution" onClick={() => setOpen(true)}>
          Show solution
        </button>
      )}
    </div>
  );
}
