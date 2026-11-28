// Progress at /progress (docs/m2/diagnostic.md): every diagnostic this device holds, on one scale.
// The latest rating with its next milestone and one "Next" step, a rating-over-time chart (inline SVG
// drawn here, with each test's likely range as a band and the next milestone as a dashed line; classes
// only, no inline styles), per-subject history, and the list of diagnostics linking to their results.
// Only diagnostics move the rating; practice elsewhere on the site does not.
import { useEffect, useState } from 'preact/hooks';
import {
  change,
  type EquivTable,
  FAMILIARITY_DAYS,
  fmtRating,
  milestone,
  scoreDiagnostic,
  weakest,
} from '../lib/diag-score';
import {
  type DiagResult,
  fmtDate,
  isResult,
  RESULT_PREFIX,
  scoredItems,
  testLabels,
} from '../lib/diag-store';
import { SUBJECT_NAME, SUBJECT_PREFIX, SUBJECTS } from '../lib/diagnostic';
import { readSettingsByPrefix } from '../lib/idb-read';
import { resumeStashed } from '../lib/saver';

type Row = { r: DiagResult; sc: ReturnType<typeof scoreDiagnostic> };

const DAY = 86_400_000;

function kindOf(r: DiagResult): string {
  return r.kind === 'baseline' ? 'Baseline' : `Retest ${r.index}`;
}

function Chart({
  rows,
  labels,
  goal,
}: {
  rows: Row[];
  labels: string[];
  goal: { d: number; name: string } | null;
}) {
  const W = 640;
  const H = 220;
  const L = 36;
  const R = 12;
  const T = 12;
  const B = 34;
  const vals = rows.flatMap((x) => [x.sc.rating.lo, x.sc.rating.hi]);
  if (goal) vals.push(goal.d);
  const lo = Math.max(0, Math.floor(Math.min(...vals) - 0.5));
  const hi = Math.min(10, Math.ceil(Math.max(...vals) + 0.5));
  const n = rows.length;
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + (i / (n - 1)) * (W - L - R));
  const y = (v: number) => T + ((hi - Math.max(lo, v)) / (hi - lo || 1)) * (H - T - B);
  const band = `${rows.map((p, i) => `${x(i)},${y(p.sc.rating.hi)}`).join(' ')} ${rows
    .map((p, i) => `${x(i)},${y(p.sc.rating.lo)}`)
    .reverse()
    .join(' ')}`;
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v++) ticks.push(v);
  return (
    <svg
      class="prog-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Rating over ${n} diagnostics: ${rows.map((p) => fmtRating(p.sc.rating.mean)).join(', ')}${goal ? `; next milestone ${goal.name} at ${goal.d.toFixed(1)}` : ''}`}
      data-testid="prog-chart"
    >
      {ticks.map((v) => (
        <g key={v}>
          <line class="prog-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
          <text class="prog-axis" x={L - 8} y={y(v) + 4} text-anchor="end">
            {v}
          </text>
        </g>
      ))}
      {goal && (
        <g data-testid="prog-goal">
          <line class="prog-goal" x1={L} x2={W - R} y1={y(goal.d)} y2={y(goal.d)} />
          <text class="prog-goal-label" x={W - R - 4} y={y(goal.d) - 6} text-anchor="end">
            Next: {goal.name}
          </text>
        </g>
      )}
      <polygon class="prog-band" points={band} />
      <polyline class="prog-line" points={rows.map((p, i) => `${x(i)},${y(p.sc.rating.mean)}`).join(' ')} />
      {rows.map((p, i) => (
        <g key={p.r.id}>
          <circle
            class={`prog-dot${p.sc.fit.flag ? ' is-odd' : ''}`}
            cx={x(i)}
            cy={y(p.sc.rating.mean)}
            r="5"
          />
          <text class="prog-axis" x={x(i)} y={H - 12} text-anchor="middle">
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** One test's rating and likely range on a 0–7 track (the single-test state). */
function OneBand({ row }: { row: Row }) {
  const max = 7;
  const x = (d: number) => 8 + (Math.min(max, Math.max(0, d)) / max) * 284;
  const e = row.sc.rating;
  return (
    <svg
      class="diag-range prog-one"
      viewBox="0 0 300 34"
      role="img"
      aria-label={`Rating ${fmtRating(e.mean)}, likely ${fmtRating(e.lo)} to ${fmtRating(e.hi)}`}
      data-testid="prog-one"
    >
      <line class="diag-range-track" x1="8" y1="12" x2="292" y2="12" />
      <rect
        class="diag-range-68"
        x={x(e.lo)}
        y="6"
        width={Math.max(2, x(e.hi) - x(e.lo))}
        height="12"
        rx="3"
      />
      <circle class="diag-range-dot" cx={x(e.mean)} cy="12" r="5" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
        <g key={d}>
          <line class="diag-range-tick" x1={x(d)} y1="20" x2={x(d)} y2="23" />
          <text class="diag-range-num" x={x(d)} y="32" text-anchor="middle">
            {d}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Progress({ equiv }: { equiv: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    void resumeStashed()
      .then(() => readSettingsByPrefix<unknown>(RESULT_PREFIX))
      .then((res) => {
        const list = res
          .map((x) => x.value)
          .filter(isResult)
          .sort((a, b) => a.submitted_at - b.submitted_at);
        setRows(list.map((r) => ({ r, sc: scoreDiagnostic(scoredItems(r)) })));
      });
  }, []);

  if (rows === null) return <p class="t-small muted">Loading…</p>;
  if (rows.length === 0) {
    return (
      <section class="card prog-empty" data-testid="prog-empty">
        <h2 class="t-h3">No diagnostics yet</h2>
        <p class="t-prose">
          Take the 25-question diagnostic for a baseline. Retest after a few weeks of study, and your ratings
          show up here on one scale.
        </p>
        <div class="btn-row">
          <a class="btn btn-primary" href="/diagnostic">
            Take the diagnostic
          </a>
        </div>
      </section>
    );
  }
  const tables = JSON.parse(equiv) as EquivTable[];
  const first = rows[0] as Row;
  const last = rows[rows.length - 1] as Row;
  const ch = rows.length > 1 ? change(first.sc.rating, last.sc.rating) : null;
  const ms = milestone(last.sc.rating.mean, tables);
  const goal = ms.next && ms.nextD !== null ? { d: ms.nextD, name: ms.next } : null;
  const labels = testLabels(rows.map((p) => p.r.submitted_at));
  const weak = weakest(last.sc);
  const focus = weak.subjects[0] ?? null;
  const center = last.sc.rating.mean;
  const lo = Math.max(0, Math.floor((center - 0.5) * 2) / 2);
  const hi = Math.min(10, Math.ceil((center + 0.75) * 2) / 2);
  const href = `/shuffle?c=amc8,amc10,amc12,aime${focus ? `&t=${SUBJECT_PREFIX[focus]}` : ''}&d=${lo}-${hi}`;
  const retestAt = last.r.submitted_at + FAMILIARITY_DAYS * DAY;
  const retestOn = fmtDate(retestAt).replace(/, \d{4}$/, '');
  const odd = rows.some((p) => p.sc.fit.flag);
  return (
    <div class="prog" data-testid="progress">
      <section class="card prog-summary" aria-labelledby="prog-h">
        <h2 id="prog-h" class="t-h3">
          Rating over time
        </h2>
        <p class="prog-line-text" data-testid="prog-latest">
          Latest <strong class="num">{fmtRating(last.sc.rating.mean)}</strong>{' '}
          <span class="muted">
            (likely {fmtRating(last.sc.rating.lo)}–{fmtRating(last.sc.rating.hi)})
          </span>
          {ch && (
            <>
              {' · '}
              {ch.kind === 'margin'
                ? 'within the margin of'
                : ch.kind === 'up'
                  ? 'a clear gain on'
                  : 'a clear drop from'}{' '}
              your first ({fmtRating(first.sc.rating.mean)}, {ch.delta >= 0 ? '+' : '−'}
              {Math.abs(ch.delta).toFixed(1)})
            </>
          )}
        </p>
        {goal && (
          <p class="t-small prog-goal-text" data-testid="prog-milestone">
            {/^(below|beyond) /.test(ms.level)
              ? `You’re ${ms.level} level.`
              : `You’re at about ${ms.level} level.`}{' '}
            Next milestone: <strong>{goal.name}</strong> (difficulty {goal.d.toFixed(1)}).
          </p>
        )}
        {rows.length > 1 ? (
          <>
            <Chart rows={rows} labels={labels} goal={goal} />
            <p class="t-small muted">
              The band is each test’s likely range; the dashed line is your next milestone. Only diagnostics
              move this rating.
              {odd &&
                ' A hollow dot is a test whose answers didn’t follow the usual pattern, so read it with care.'}
            </p>
          </>
        ) : (
          <>
            <OneBand row={last} />
            <p class="t-small muted" data-testid="prog-single">
              Your trend appears after your first retest. The bar is this test’s likely range.
            </p>
          </>
        )}
        <div class="prog-next" data-testid="prog-next">
          <p>
            <strong>Next:</strong>{' '}
            {focus
              ? `practise ${SUBJECT_NAME[focus].toLowerCase()} near your level (difficulty ${lo}–${hi})`
              : `practise near your level (difficulty ${lo}–${hi})`}
            , then retest after about {retestOn}.
          </p>
          <div class="btn-row">
            <a class="btn btn-primary" href={href}>
              {focus ? `Practise ${SUBJECT_NAME[focus].toLowerCase()}` : 'Practise near your level'}
            </a>
            <a class="btn-tertiary" href="/diagnostic">
              Take a retest <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>
      </section>

      <section class="prog-section" aria-labelledby="prog-subj-h">
        <h2 id="prog-subj-h" class="t-h3">
          By subject
        </h2>
        <div class="prog-table-wrap">
          <table class="diag-ladder prog-table" data-testid="prog-subjects">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                {rows.map((p, i) => (
                  <th key={p.r.id} scope="col" class="num">
                    {kindOf(p.r)}
                    <span class="prog-th-date">{labels[i]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Overall</th>
                {rows.map((p) => (
                  <td key={p.r.id} class="num">
                    {fmtRating(p.sc.rating.mean)}
                  </td>
                ))}
              </tr>
              {SUBJECTS.map((s) => (
                <tr key={s}>
                  <th scope="row">{SUBJECT_NAME[s]}</th>
                  {rows.map((p) => {
                    const x = p.sc.subjects[s];
                    return (
                      <td key={p.r.id} class="num">
                        {fmtRating(x.est.mean)}
                        <span class="t-small muted">
                          {' '}
                          {x.right}/{x.n}
                        </span>
                        {x.label === 'weakness' && (
                          <span class="prog-flag">
                            <span aria-hidden="true"> ▾</span>
                            <span class="visually-hidden"> (likely weakness)</span>
                          </span>
                        )}
                        {x.label === 'strength' && (
                          <span class="prog-flag is-up">
                            <span aria-hidden="true"> ▴</span>
                            <span class="visually-hidden"> (strength)</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p class="t-small muted">
          Subject estimates with right/total; ▾ marks a likely weakness, ▴ a strength. Subject changes are
          rarely clear on 5–7 problems each.
        </p>
      </section>

      <section class="prog-section" aria-labelledby="prog-list-h">
        <h2 id="prog-list-h" class="t-h3">
          Your diagnostics
        </h2>
        <ul class="prog-list" data-testid="prog-list">
          {[...rows].reverse().map((p) => (
            <li key={p.r.id}>
              <a href={`/diagnostic?r=${encodeURIComponent(p.r.id)}`}>
                {fmtDate(p.r.submitted_at)} · {kindOf(p.r)}
              </a>
              <span class="t-small muted"> · rating {fmtRating(p.sc.rating.mean)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
