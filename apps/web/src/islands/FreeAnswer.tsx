// FreeAnswer (M2 user request): a problem whose answer format this site can't grade yet (any format the
// pipeline adds beyond mc5, int_0_999 and proof) gets a free-text field with a short note. The answer is
// kept on this device (settings `free:<problem_id>`, through the saver) and checked by the student
// against the source's solution, or against the solution shown on request (SolutionToggle).
import { useEffect, useState } from 'preact/hooks';
import ExternalLink from '../components/ExternalLink';
import { FREE_NOTE, solutionLinkText } from '../lib/formats';
import { readRecord } from '../lib/idb-read';
import { enqueue, resumeStashed } from '../lib/saver';
import SolutionToggle from './SolutionToggle';

interface Props {
  problemId: string;
  solutionUrl?: string | null;
  /** The build's has_solution flag: a *Show solution* button loads it from /api/solution. */
  hasSolution?: boolean;
}

export default function FreeAnswer({ problemId, solutionUrl, hasSolution = false }: Props) {
  const key = `free:${problemId}`;
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);
  const id = `free-${problemId}`;

  useEffect(() => {
    let alive = true;
    void resumeStashed()
      .then(() => readRecord<{ value: unknown }>('settings', key))
      .then((rec) => {
        if (alive && typeof rec?.value === 'string') setValue(rec.value);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  return (
    <div class="free-answer" data-testid="free-answer">
      <label class="t-overline" for={id}>
        Your answer
      </label>
      <input
        id={id}
        type="text"
        autocomplete="off"
        value={value}
        aria-describedby={`${id}-note`}
        onInput={(e) => {
          setValue((e.currentTarget as HTMLInputElement).value);
          setSaved(false);
        }}
        onChange={(e) => {
          void enqueue({ op: 'setting', key, value: (e.currentTarget as HTMLInputElement).value }).then(() =>
            setSaved(true),
          );
        }}
      />
      <p class="field-hint" id={`${id}-note`}>
        {FREE_NOTE}
      </p>
      {saved && <p class="t-small muted">Saved on this device.</p>}
      {solutionUrl && (
        <p class="solution-link">
          <ExternalLink href={solutionUrl} class="ext btn-tertiary">
            {solutionLinkText(solutionUrl)} <span aria-hidden="true">↗</span>
          </ExternalLink>
        </p>
      )}
      {hasSolution && <SolutionToggle key={problemId} problemId={problemId} showMore={!solutionUrl} />}
    </div>
  );
}
