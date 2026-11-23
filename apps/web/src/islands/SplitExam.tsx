// SplitExam (M2 CONTRACTS "Split-screen mock exam"): the island on exam pages that have text. It is the
// M1 AnswerSheet (timer, autosaved draft, two tabs, submit, scoring, results: all unchanged) with its
// running view replaced by SplitView, plus what only the split view has: the question on screen and the
// flags for review, kept per run in settings `split:<exam_id>` (matched to the run's started_at), so a
// reload comes back to the same question with the same flags. A separate island, so the M1 answer-sheet
// pages never download any of it.
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { readRecord } from '../lib/idb-read';
import { enqueue } from '../lib/saver';
import AnswerSheet, { type SplitHooks } from './AnswerSheet';
import type { SheetProblem } from './ResultsView';
import SplitView from './SplitView';

interface Props {
  examId: string;
  contest: Parameters<typeof AnswerSheet>[0]['contest'];
  label: string;
  format: 'mc5' | 'int_0_999';
  minutes: number;
  releaseId: string;
  problems: SheetProblem[];
  solutionTemplates: { aops?: string; live?: string };
  children?: ComponentChildren;
}

interface SplitState {
  started_at: number;
  cur: number;
  flags: number[];
}

export default function SplitExam(props: Props) {
  const { examId, problems, format, children } = props;
  const n = problems.length;
  const key = `split:${examId}`;
  const [qi, setQi] = useState(0);
  const [flags, setFlags] = useState<boolean[]>(() => Array(n).fill(false));
  const run = useRef<number | null>(null);

  function save(at: number, fl: boolean[]) {
    if (run.current === null) return;
    const value: SplitState = {
      started_at: run.current,
      cur: at,
      flags: problems.filter((_, i) => fl[i]).map((p) => p.n),
    };
    void enqueue({ op: 'setting', key, value });
  }

  async function onRun(startedAt: number, fresh: boolean) {
    run.current = startedAt;
    setQi(0);
    setFlags(Array(n).fill(false));
    if (fresh) {
      void enqueue({ op: 'setting', key, value: { started_at: startedAt, cur: 0, flags: [] } });
      return;
    }
    const v = (await readRecord<{ value: SplitState | null }>('settings', key))?.value;
    if (!v || v.started_at !== startedAt || !Array.isArray(v.flags) || run.current !== startedAt) return;
    setQi(Math.min(n - 1, Math.max(0, Math.floor(Number(v.cur) || 0))));
    setFlags(problems.map((p) => v.flags.includes(p.n)));
  }

  function go(i: number) {
    setQi(i);
    save(i, flags);
  }

  function flag(i: number) {
    const fl = flags.slice();
    fl[i] = !fl[i];
    setFlags(fl);
    save(qi, fl);
  }

  const k = flags.filter(Boolean).length;
  const split: SplitHooks = {
    onRun: (st, fresh) => void onRun(st, fresh),
    jumpTo: go,
    confirmNote: k > 0 ? `${k} flagged for review. ` : '',
    title: props.label,
    // After grading: only the questions under review, in the same question view (UX round 2).
    renderReview: (api) => (
      <SplitView
        label={props.label}
        problems={api.problems}
        format={format}
        responses={api.responses}
        flags={api.problems.map(() => false)}
        cur={api.cur}
        onGo={api.onGo}
        onChange={api.onChange}
        onFlag={() => undefined}
        footer={
          <>
            {api.facts}
            {api.note}
          </>
        }
        review
      >
        {children}
      </SplitView>
    ),
    render: ({ responses, change, footer }) => (
      <SplitView
        label={props.label}
        problems={problems}
        format={format}
        responses={responses}
        flags={flags}
        cur={qi}
        onGo={go}
        onChange={change}
        onFlag={flag}
        footer={footer}
      >
        {children}
      </SplitView>
    ),
  };

  return <AnswerSheet {...props} split={split} />;
}
