// SelfAssess (M2 CONTRACTS "New answer format: proof"): proof problems have no key and no grading, so
// the student marks where they got to: Not tried / Idea / Solved / Written up. A radio group of chips;
// on a problem page or in the shuffler it keeps its own value on this device (settings
// `assess:<problem_id>`, written through the saver), and in the proof exam's list it is controlled.
import { useEffect, useState } from 'preact/hooks';
import { readRecord } from '../lib/idb-read';
import { enqueue, resumeStashed } from '../lib/saver';

export type Assess = 'none' | 'idea' | 'solved' | 'written';

export const ASSESS: { v: Assess; label: string; short: string }[] = [
  { v: 'none', label: 'Not tried', short: 'Not tried' },
  { v: 'idea', label: 'Idea', short: 'Idea' },
  { v: 'solved', label: 'Solved', short: 'Solved' },
  { v: 'written', label: 'Written up', short: 'Written' },
];

export const assessKey = (problemId: string) => `assess:${problemId}`;

export function isAssess(v: unknown): v is Assess {
  return v === 'none' || v === 'idea' || v === 'solved' || v === 'written';
}

interface Props {
  problemId: string;
  /** Controlled value (the proof exam). Without it the island keeps its own, stored on this device. */
  value?: Assess;
  onChange?: (v: Assess) => void;
  /** Group name, unique on the page. */
  name?: string;
  label?: string;
  compact?: boolean;
  disabled?: boolean;
}

export default function SelfAssess({
  problemId,
  value,
  onChange,
  name = `assess-${problemId}`,
  label = 'How far did you get?',
  compact = false,
  disabled = false,
}: Props) {
  const controlled = value !== undefined;
  const [own, setOwn] = useState<Assess>('none');
  const [hydrated, setHydrated] = useState(false);
  const cur = controlled ? value : own;

  useEffect(() => {
    setHydrated(true);
    if (controlled) return;
    let alive = true;
    void resumeStashed()
      .then(() => readRecord<{ value: unknown }>('settings', assessKey(problemId)))
      .then((rec) => {
        if (alive && isAssess(rec?.value)) setOwn(rec.value);
      });
    return () => {
      alive = false;
    };
  }, [problemId, controlled]);

  function pick(v: Assess) {
    if (controlled) {
      onChange?.(v);
      return;
    }
    setOwn(v);
    onChange?.(v);
    void enqueue({ op: 'setting', key: assessKey(problemId), value: v });
  }

  return (
    <fieldset class={`assess${compact ? ' assess-compact' : ''}`} data-testid="self-assess" data-value={cur}>
      <legend class={compact ? 'visually-hidden' : 't-overline'}>{label}</legend>
      <span class="assess-chips">
        {ASSESS.map((a) => (
          <label class="assess-chip" key={a.v}>
            <input
              type="radio"
              name={name}
              value={a.v}
              checked={cur === a.v}
              disabled={disabled || !hydrated}
              onChange={() => pick(a.v)}
            />
            <span>{compact ? a.short : a.label}</span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}
