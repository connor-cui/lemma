// The problem of the day on the landing (competitor study 2026-11-25: daily problems with a day streak,
// as on PenguPrep, ZIML and Think Academy). Everyone gets the same AMC 8/10/12 problem on the same date
// (/idx/<v>/daily.json, a fixed schedule built from the library); the streak counts days in a row whose
// problem this device solved. Nothing new is stored: the marks come from the practice cards.
import { useEffect, useState } from 'preact/hooks';
import { readMarks } from '../lib/marks';
import {
  type DailySchedule,
  dailyAt,
  dailyStreak,
  dayIndex,
  localDate,
  type Mark,
} from '../lib/practice-map';

interface Props {
  /** The bank index directory (/idx/v<hash>/), where daily.json lives. */
  idxBase: string;
}

const DATE_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export default function DailyProblem({ idxBase }: Props) {
  const [sched, setSched] = useState<DailySchedule | null>(null);
  const [marks, setMarks] = useState<Map<string, Mark> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`${idxBase}daily.json`)
      .then((r) =>
        r.ok ? (r.json() as Promise<DailySchedule>) : Promise.reject(new Error(String(r.status))),
      )
      .then((s) => live && setSched(s))
      .catch(() => live && setFailed(true));
    void readMarks()
      .then((m) => live && setMarks(m))
      .catch(() => live && setMarks(new Map()));
    return () => {
      live = false;
    };
  }, [idxBase]);

  if (failed) return null;

  const today = sched ? dayIndex(sched.start, localDate()) : 0;
  const day = sched ? dailyAt(sched, today) : null;
  const ready = sched !== null && marks !== null && day !== null;
  const mark = ready ? marks.get(day[0]) : undefined;
  const streak = ready ? dailyStreak(sched, today, (id) => marks.get(id) === 'solved') : 0;
  const solved = mark === 'solved';

  return (
    <div
      class={`card daily${ready ? '' : ' is-loading'}`}
      data-testid="daily-problem"
      aria-busy={ready ? undefined : 'true'}
    >
      <div class="daily-text">
        <p class="t-overline daily-over">
          Problem of the day
          {/* The date only once the browser runs: the built page would otherwise carry the build day. */}
          {sched && <span class="daily-date"> · {DATE_FMT.format(new Date())}</span>}
        </p>
        <p class="daily-title">{ready ? day[1] : 'Today’s problem'}</p>
        <p class="t-small daily-meta">
          {ready ? (
            <>
              Difficulty D {(day[2] / 100).toFixed(1)}
              {solved
                ? ' · Solved. A new one comes at midnight.'
                : mark === 'missed'
                  ? ' · Missed. Read the solution, then try tomorrow’s.'
                  : mark === 'tried'
                    ? ' · One try left.'
                    : ' · Same problem for everyone today.'}
            </>
          ) : (
            'Loading…'
          )}
        </p>
      </div>
      <div class="daily-side">
        {ready && (
          <p class={`daily-streak${streak > 0 ? ' is-on' : ''}`} data-testid="daily-streak">
            <strong>{streak}</strong>
            <span>{streak === 1 ? 'day in a row' : 'days in a row'}</span>
          </p>
        )}
        {ready ? (
          <a class={`btn${solved ? '' : ' btn-primary'} daily-go`} href={`/p/${day[0]}`}>
            {solved ? 'Review it' : mark === 'tried' ? 'Finish it' : 'Solve it'}
          </a>
        ) : (
          <span class="btn daily-go" aria-hidden="true">
            Solve it
          </span>
        )}
        <a class="btn-tertiary daily-map" href="/mini">
          Today’s mini <span aria-hidden="true">›</span>
        </a>
        <a class="btn-tertiary daily-map" href="/progress#problem-map">
          Your problem map <span aria-hidden="true">›</span>
        </a>
      </div>
    </div>
  );
}
