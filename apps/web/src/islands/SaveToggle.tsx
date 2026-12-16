// Save / Saved toggle (UX round 2, "Save for later"): a small bordered button with a bookmark glyph, on
// every problem page, in the shuffler and on each inline tournament problem. The state lives in the
// device's `bookmarks` store (lib/bookmarks); /problems lists the saved ones. Until the island runs the
// button is disabled, so a click before hydration can't be lost.
import { useEffect, useState } from 'preact/hooks';
import { isSaved, onBookmark, setSaved } from '../lib/bookmarks';

interface Props {
  problemId: string;
  /** Visually hidden context after "Save", e.g. "2019 AMC 10B #17" for a list of inline problems. */
  name?: string;
}

export default function SaveToggle({ problemId, name }: Props) {
  const [on, setOn] = useState<boolean | null>(null);
  const [say, setSay] = useState('');

  useEffect(() => {
    let alive = true;
    setOn(null);
    void isSaved(problemId).then((v) => alive && setOn(v));
    const off = onBookmark((id, v) => {
      if (id !== problemId) return;
      if (v === null) void isSaved(problemId).then((x) => alive && setOn(x));
      else setOn(v);
    });
    return () => {
      alive = false;
      off();
    };
  }, [problemId]);

  function toggle() {
    const next = !on;
    setOn(next);
    setSay(next ? 'Saved for later on this device.' : 'Removed from saved problems.');
    void setSaved(problemId, next);
  }

  return (
    <span class="save-toggle-wrap">
      <button
        type="button"
        class={`btn save-toggle${on ? ' is-on' : ''}`}
        aria-pressed={on ? 'true' : 'false'}
        disabled={on === null}
        onClick={toggle}
        data-testid="save-toggle"
      >
        <svg
          class="save-icon"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 1.75h8a.75.75 0 0 1 .75.75v11.6L8 11.1l-4.75 3V2.5A.75.75 0 0 1 4 1.75Z" />
        </svg>
        <span>{on ? 'Saved' : 'Save'}</span>
        {name && <span class="visually-hidden"> {name}</span>}
      </button>
      <span class="visually-hidden" role="status" aria-live="polite">
        {say}
      </span>
    </span>
  );
}
