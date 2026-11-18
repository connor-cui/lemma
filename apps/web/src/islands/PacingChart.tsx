// PacingChart (§8.9.4): cumulative minutes (y) against problem number (x) from answered_at_ms, with an
// even-pace reference line. Splits show when answers were *entered*, not when problems were solved.
// 343 x 200 at phone width; the data table sits behind a disclosure (§9.4.3, AT-M1-17).

import { PACE_LATE_SECTION_START } from '@trainer/core/config/defaults';
import {
  blankAtLine,
  blankVsGuess,
  firstLateEntryLine,
  formatClock,
  pacingChart,
  pacingSplits,
  type SheetRow,
} from '@trainer/core/pacing';
import type { Contest } from '@trainer/core/types';

interface Props {
  contest: Contest;
  rows: SheetRow[];
  results: (boolean | null)[];
  totalMs: number;
}

const W = 343;
const H = 200;
const L = 34;
const R = 8;
const T = 10;
const B = 30;

export default function PacingChart({ contest, rows, results, totalMs }: Props) {
  const n = rows.length;
  const chart = pacingChart(rows, totalMs);
  const splits = pacingSplits(rows);
  const maxMin = totalMs / 60_000;
  const x = (k: number) => L + ((W - L - R) * k) / n;
  const y = (m: number) => H - B - ((H - T - B) * Math.min(m, maxMin)) / maxMin;
  const pts = [...chart.points].sort((a, b) => a.n - b.n);
  const path = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.n).toFixed(1)},${y(p.minutes).toFixed(1)}`)
    .join(' ');
  const even = chart.evenPace
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.n).toFixed(1)},${y(p.minutes).toFixed(1)}`)
    .join(' ');
  const yTicks = [0, Math.round(maxMin / 2), Math.round(maxMin)];
  const xTicks = n === 25 ? [1, 5, 10, 15, 20, 25] : [1, 5, 10, 15];
  const late = firstLateEntryLine(rows, PACE_LATE_SECTION_START[contest]);
  const blank = blankAtLine(rows, totalMs);
  const bvg = blankVsGuess(rows, results, totalMs);

  return (
    <section class="pacing" aria-labelledby="pacing-h">
      <h3 id="pacing-h">Pacing</h3>
      <p class="label muted">
        When you entered each answer, in minutes from the start. The dashed line is an even pace.
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Pacing chart: minutes into the exam when each answer was entered. The table below has the same data."
      >
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} class="pacing-axis" />
        <line x1={L} x2={L} y1={T} y2={H - B} class="pacing-axis" />
        {yTicks.map((m) => (
          <text key={`y${m}`} x={L - 4} y={y(m) + 4} text-anchor="end">
            {m}
          </text>
        ))}
        {xTicks.map((k) => (
          <text key={`x${k}`} x={x(k)} y={H - B + 14} text-anchor="middle">
            {k}
          </text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} text-anchor="middle">
          Problem number
        </text>
        <path d={even} class="pacing-even" />
        {path && <path d={path} class="pacing-line" />}
        {pts.map((p) => (
          <circle
            key={p.n}
            cx={x(p.n)}
            cy={y(p.minutes)}
            r="3"
            class="pacing-dot"
            data-n={p.n}
            data-min={p.minutes.toFixed(2)}
          />
        ))}
      </svg>
      <ul class="rule-list pacing-notes" data-testid="pacing-notes">
        {late && <li>{late}</li>}
        {blank && <li>{blank}</li>}
        <li>
          Left blank: {bvg.blank}. Entered in the last 10 minutes: {bvg.lateEntered}, of which{' '}
          {bvg.lateCorrect} correct.
        </li>
      </ul>
      <details>
        <summary>Pacing as a table</summary>
        <table data-testid="pacing-table">
          <caption class="visually-hidden">When each answer was entered</caption>
          <thead>
            <tr>
              <th scope="col">Problem</th>
              <th scope="col" class="num">
                Entered at
              </th>
              <th scope="col" class="num">
                Time since previous entry
              </th>
              <th scope="col" class="num">
                Entry order
              </th>
            </tr>
          </thead>
          <tbody>
            {splits.map((s) => (
              <tr key={s.n}>
                <th scope="row">{s.n}</th>
                <td class="num">{s.answeredAtMs === null ? 'blank' : formatClock(s.answeredAtMs)}</td>
                <td class="num">{s.splitMs === null ? '–' : formatClock(s.splitMs)}</td>
                <td class="num">{s.entryOrder ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
