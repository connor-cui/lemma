// Diagnostic results (docs/m2/diagnostic.md "Results page"), in this order: the headline (the contest
// level and the rating with its likely range, then points, the by-difficulty line and the next
// milestone; on a retest the change since last time and the targeted block against expectation), what
// to work on (a concrete first step, the four subjects, Shuffle links near the rating), the review of
// every miss and skip as a flow (within reach first, one open at a time, "Next miss", progress kept in
// settings `diag:rev:<id>`), how it was scored, and when to retest.
// Everything is recomputed from the stored answers with the one model in lib/diag-score.ts.
import { useEffect, useState } from 'preact/hooks';
import Glyph, { ResultMark } from '../../components/Glyph';
import {
  change,
  type DiagScore,
  dAt,
  type EquivTable,
  type Estimate,
  FAMILIARITY_DAYS,
  fmtRating,
  LABEL_TEXT,
  lowestThisTime,
  MODEL,
  milestone,
  milestoneRange,
  scoreDiagnostic,
  weakest,
} from '../../lib/diag-score';
import {
  BAND_LABEL,
  type DiagResult,
  fmtDate,
  IDK,
  isReview,
  outcomeOf,
  type ReviewState,
  reviewKey,
  scoredItems,
  sourceOf,
} from '../../lib/diag-store';
import { BAND_ORDER, SUBJECT_NAME, SUBJECT_PREFIX, SUBJECTS, type Subject } from '../../lib/diagnostic';
import { readRecord } from '../../lib/idb-read';
import { fetchProblemPage, type Loaded } from '../../lib/page-lift';
import { enqueue } from '../../lib/saver';
import { onZoomClick } from '../../lib/zoom';
import AnswerBox from '../AnswerBox';

export interface ResultsProps {
  result: DiagResult;
  history: DiagResult[];
  equiv: string;
  topics: { id: string; name: string; bit: number }[];
  releaseId: string;
  onHome: () => void;
}

const DAY = 86_400_000;
const SHUFFLE_CONTESTS = 'amc8,amc10,amc12,aime';

/** The practice range around a rating (−0.5 to +0.75, rounded out to halves): shown and linked alike. */
function practiceRange(rating: number): { lo: number; hi: number } {
  return {
    lo: Math.max(0, Math.floor((rating - 0.5) * 2) / 2),
    hi: Math.min(10, Math.ceil((rating + 0.75) * 2) / 2),
  };
}

function shuffleHref(t: string, range: { lo: number; hi: number }): string {
  return `/shuffle?c=${SHUFFLE_CONTESTS}${t ? `&t=${encodeURIComponent(t)}` : ''}&d=${range.lo}-${range.hi}`;
}

/** Contest anchors under the range bar. */
const ANCHORS: [string, number, string][] = [
  ['amc10', 1, 'AMC 10 #1'],
  ['amc10', 25, 'AMC 10 #25'],
  ['aime', 15, 'AIME #15'],
];

/** The rating and its ranges on a 0–7 D track: the 90% range light, the likely range dark. */
function RangeBar({ est, label, tables }: { est: Estimate; label: string; tables: EquivTable[] }) {
  const max = 7;
  const x = (d: number) => 8 + (Math.min(max, Math.max(0, d)) / max) * 284;
  const anchors = ANCHORS.flatMap(([c, n, name]) => {
    const t = tables.find((tb) => tb.contest === c);
    const d = t ? dAt(t, n) : null;
    return d === null ? [] : [{ d, name }];
  });
  return (
    <svg class="diag-range" viewBox="0 0 300 50" role="img" aria-label={label} data-testid="diag-range">
      <line class="diag-range-track" x1="8" y1="12" x2="292" y2="12" />
      <rect
        class="diag-range-90"
        x={x(est.lo90)}
        y="6"
        width={Math.max(2, x(est.hi90) - x(est.lo90))}
        height="12"
        rx="3"
      />
      <rect
        class="diag-range-68"
        x={x(est.lo)}
        y="6"
        width={Math.max(2, x(est.hi) - x(est.lo))}
        height="12"
        rx="3"
      />
      <circle class="diag-range-dot" cx={x(est.mean)} cy="12" r="5" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
        <g key={d}>
          <line class="diag-range-tick" x1={x(d)} y1="20" x2={x(d)} y2="23" />
          <text class="diag-range-num" x={x(d)} y="32" text-anchor="middle">
            {d}
          </text>
        </g>
      ))}
      {anchors.map((a) => (
        <g key={a.name}>
          <line class="diag-range-anchor" x1={x(a.d)} y1="18" x2={x(a.d)} y2="38" />
          <text class="diag-range-label" x={x(a.d)} y="47" text-anchor="middle">
            {a.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function topicNames(mask: number, topics: ResultsProps['topics']): { id: string; name: string }[] {
  return topics.filter((t) => (mask & (1 << t.bit)) !== 0).map((t) => ({ id: t.id, name: t.name }));
}

/**
 * Several problems can be open at once: their fetched HTML gets per-row ids (the page's `answer` field,
 * figure dialogs), so labels and descriptions point inside their own row.
 */
function uniq(html: string, i: number): string {
  const attrs = /(?<![\w-])(id|for|aria-describedby|aria-labelledby|aria-controls|data-zoom-open)="([^"]+)"/g;
  return html.replace(
    attrs,
    (_m, a: string, v: string) =>
      `${a}="${v
        .split(' ')
        .map((x) => `${x}-m${i}`)
        .join(' ')}"`,
  );
}

function answered(resp: string | null, f: string): string {
  return resp === null
    ? 'left it blank'
    : resp === IDK
      ? 'chose I don’t know'
      : `answered ${f === 'mc5' ? `(${resp})` : resp}`;
}

/** One missed or skipped problem: its text, a fresh try in place (AnswerBox), then its solution. */
function MissItem({
  r,
  i,
  releaseId,
  topics,
  open,
  state,
  onOpen,
  onResolved,
  next,
  onNext,
}: {
  r: DiagResult;
  i: number;
  releaseId: string;
  topics: ResultsProps['topics'];
  open: boolean;
  state: ReviewState | undefined;
  onOpen: (i: number | null) => void;
  onResolved: (i: number, s: ReviewState) => void;
  /** The next miss to review ("Q6"), or null at the end. */
  next: string | null;
  onNext: () => void;
}) {
  const it = r.items[i];
  const [page, setPage] = useState<Loaded | null>(null);
  useEffect(() => {
    if (open && it && (!page || page.missing)) void fetchProblemPage(it.id).then(setPage);
  }, [open]);
  if (!it) return null;
  const resp = r.responses[i] ?? null;
  const yours = answered(resp, it.f);
  const tnames = topicNames(it.topicMask, topics).map((t) => t.name);
  const status =
    state === 'fixed' ? (
      <>
        <Glyph name="check" /> Fixed on retry · you {yours}
      </>
    ) : state === 'shown' ? (
      `Answer shown · you ${yours}`
    ) : (
      `You ${yours}`
    );
  return (
    <li class={`diag-miss${state ? ` is-${state}` : ''}`} id={`diag-miss-${i}`} data-testid="diag-miss">
      <details
        open={open}
        onToggle={(e) => {
          const o = (e.currentTarget as HTMLDetailsElement).open;
          if (o !== open) onOpen(o ? i : null);
        }}
      >
        <summary data-testid="diag-miss-summary">
          <span class="diag-miss-n num">Q{i + 1}</span>
          <span class="diag-miss-what">
            <span class="diag-miss-subj">{SUBJECT_NAME[it.s]}</span>
            <span class="t-small muted">
              {tnames[0] ? ` · ${tnames[0]}` : ''} · {BAND_LABEL[it.band]}
            </span>
          </span>
          <span class="diag-miss-yours t-small" data-testid="diag-miss-status">
            {status}
          </span>
          <span class="diag-miss-go t-small" aria-hidden="true">
            {open ? 'Hide' : state ? 'Review again' : 'Try again'}
          </span>
        </summary>
        <div class="diag-miss-body">
          <p class="t-small muted diag-miss-src">
            <a href={`/p/${it.id}`}>{sourceOf(it.id)}</a> · difficulty {it.d.toFixed(1)}
            {tnames.length > 0 && <> · {tnames.join(' · ')}</>}
          </p>
          {open && !page && <p class="t-small muted">Loading the problem…</p>}
          {page?.missing && (
            <p class="notice">
              This problem couldn’t be loaded. Check your connection, then close and reopen it.
            </p>
          )}
          {page && !page.missing && (
            <div class="diag-miss-grid">
              {/* biome-ignore lint/a11y/noStaticElementInteractions: zoom buttons inside the fetched statement */}
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: the zoom buttons take the keyboard themselves */}
              <div
                class="shuffle-statement"
                onClick={onZoomClick}
                dangerouslySetInnerHTML={{ __html: uniq(page.statement ?? '', i) }}
              />
              {page.inputs && (
                <AnswerBox
                  problemId={it.id}
                  format={it.f}
                  releaseId={releaseId}
                  hintLevels={0}
                  solutionUrl={page.source ?? undefined}
                  hasSolution={page.hasSolution === true}
                  onResolved={({ correct }) => onResolved(i, correct ? 'fixed' : 'shown')}
                >
                  <div class="shuffle-inputs" dangerouslySetInnerHTML={{ __html: uniq(page.inputs, i) }} />
                </AnswerBox>
              )}
            </div>
          )}
          {state && (
            <div class="diag-miss-after">
              <p class="t-small diag-miss-was" data-testid="diag-miss-was">
                On the test you {yours}.
              </p>
              {next && (
                <button type="button" class="btn btn-primary" onClick={onNext} data-testid="diag-next-miss">
                  Next miss: {next} <Glyph name="right" />
                </button>
              )}
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export default function Results({ result: r, history, equiv, topics, releaseId, onHome }: ResultsProps) {
  const tables = JSON.parse(equiv) as EquivTable[];
  const sc: DiagScore = scoreDiagnostic(scoredItems(r));
  const ms = milestone(sc.rating.mean, tables);
  const mr = milestoneRange(sc.rating.lo, sc.rating.hi, tables);
  const before = history
    .filter((h) => h.submitted_at < r.submitted_at)
    .sort((a, b) => b.submitted_at - a.submitted_at)[0];
  const prev = before ? scoreDiagnostic(scoredItems(before)) : null;
  const ch = prev ? change(prev.rating, sc.rating) : null;
  const soon = before ? (r.submitted_at - before.submitted_at) / DAY < FAMILIARITY_DAYS : false;
  const weak = weakest(sc);
  const lowest = lowestThisTime(sc);
  const outcomes = r.items.map((_, i) => outcomeOf(r.responses[i] ?? null, r.correct[i] ?? null));
  const missIdx = outcomes.flatMap((o, i) => (o === 'right' ? [] : [i]));
  // Misses at or below the top of the likely range come first: the cheapest points, and the likeliest
  // slips or gaps. The rest are stretch problems.
  const inReach = missIdx.filter((i) => (r.items[i]?.d ?? 99) <= sc.rating.hi);
  const stretch = missIdx.filter((i) => (r.items[i]?.d ?? 99) > sc.rating.hi);
  const order = [...inReach, ...stretch];
  const minutes = Math.max(1, Math.round(r.total_ms / 60000));
  const rating = fmtRating(sc.rating.mean);
  const lo = fmtRating(sc.rating.lo);
  const hi = fmtRating(sc.rating.hi);
  const range = practiceRange(sc.rating.mean);
  const retestOn = fmtDate(r.submitted_at + FAMILIARITY_DAYS * DAY).replace(/, \d{4}$/, '');

  const [rev, setRev] = useState<Record<string, ReviewState>>({});
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    void readRecord<{ value: unknown }>('settings', reviewKey(r.id)).then((x) => {
      if (alive && isReview(x?.value)) {
        const saved = x.value;
        setRev((cur) => ({ ...saved, ...cur }));
      }
    });
    // The page opens on the results: focus their heading so a screen reader starts there (S9).
    document.getElementById('diag-res-h')?.focus();
    return () => {
      alive = false;
    };
  }, [r.id]);

  function resolved(i: number, s: ReviewState) {
    setRev((cur) => {
      const next = { ...cur, [i]: s };
      void enqueue({ op: 'setting', key: reviewKey(r.id), value: next });
      return next;
    });
  }

  function openRow(i: number) {
    setOpenIdx(i);
    requestAnimationFrame(() => {
      const el = document.getElementById(`diag-miss-${i}`);
      el?.scrollIntoView({ block: 'start' });
      el?.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
    });
  }

  /** The first miss not yet reviewed after `from` in review order (wrapping), or null. */
  function nextUnreviewed(from: number | null): number | null {
    const start = from === null ? 0 : order.indexOf(from) + 1;
    for (let k = 0; k < order.length; k++) {
      const i = order[(start + k) % order.length] as number;
      if (i !== from && !rev[i]) return i;
    }
    return null;
  }

  const reviewed = missIdx.filter((i) => rev[i]).length;
  const fixed = missIdx.filter((i) => rev[i] === 'fixed').length;

  // Subtopics missed at least twice: weakest subjects first, then by how many (at most three).
  const topicCount = new Map<string, { id: string; name: string; s: Subject; n: number }>();
  for (const i of missIdx) {
    const it = r.items[i];
    if (!it) continue;
    for (const t of topicNames(it.topicMask, topics)) {
      const e = topicCount.get(t.id) ?? { ...t, s: it.s, n: 0 };
      e.n++;
      topicCount.set(t.id, e);
    }
  }
  const missTopics = [...topicCount.values()]
    .filter((t) => t.n >= 2)
    .sort((a, b) => Number(weak.subjects.includes(b.s)) - Number(weak.subjects.includes(a.s)) || b.n - a.n)
    .slice(0, 3);
  const ladder = r.items
    .map((it, i) => ({ it, i, o: outcomes[i] }))
    .sort((a, b) => a.it.d - b.it.d || a.i - b.i);
  const kindLabel = r.kind === 'baseline' ? 'Baseline diagnostic' : `Retest ${r.index}`;
  const bands = BAND_ORDER.map((b) => {
    const idx = r.items.flatMap((it, i) => (it.band === b ? [i] : []));
    return { b, n: idx.length, right: idx.filter((i) => outcomes[i] === 'right').length };
  }).filter((x) => x.n > 0);

  const level = ms.level.startsWith('below') ? (
    <>
      You’re solving <strong>below AMC 8 #1</strong> level for now
    </>
  ) : ms.level.startsWith('beyond') ? (
    <>
      You’re solving <strong>beyond AIME #15</strong> level
    </>
  ) : (
    <>
      You’re solving at about <strong>{ms.level}</strong> level
    </>
  );

  const focus = weak.subjects[0] ?? null;
  const focusX = focus ? sc.subjects[focus] : null;
  const missRows = (list: number[]) => (
    <ul class="diag-misses">
      {list.map((i) => {
        const nx = nextUnreviewed(i);
        return (
          <MissItem
            key={r.items[i]?.id}
            r={r}
            i={i}
            releaseId={releaseId}
            topics={topics}
            open={openIdx === i}
            state={rev[i]}
            onOpen={setOpenIdx}
            onResolved={resolved}
            next={nx === null ? null : `Q${nx + 1}`}
            onNext={() => {
              if (nx !== null) openRow(nx);
            }}
          />
        );
      })}
    </ul>
  );

  return (
    <div class="diag-results" data-testid="diag-results">
      <section class="card diag-headline" aria-labelledby="diag-res-h">
        <p class="t-overline">
          {kindLabel} · {fmtDate(r.submitted_at)} · {r.limit_ms === null ? 'untimed' : 'timed'}, {minutes} min
        </p>
        <h2 id="diag-res-h" class="diag-level" tabIndex={-1} data-testid="diag-level">
          {level}
        </h2>
        <div class="diag-rating">
          <p class="diag-rating-line" data-testid="diag-rating">
            Rating <strong class="num">{rating}</strong>{' '}
            <span class="muted">
              likely {lo}–{hi}
            </span>
          </p>
          <RangeBar
            est={sc.rating}
            tables={tables}
            label={`Rating ${rating} on Lemma’s difficulty scale, likely ${lo} to ${hi}`}
          />
          <p class="diag-range-legend t-small muted">
            Dark: your likely range (about 2 times in 3). Light: 9 times in 10. Lemma’s difficulty scale.
          </p>
          {sc.fit.flag && (
            <p class="notice diag-fit" data-testid="diag-fit">
              You missed {plural(sc.fit.easyMisses, 'easier problem', 'easier problems')} but solved{' '}
              {plural(sc.fit.hardRights, 'much harder one', 'much harder ones')}. Check those misses for
              slips: your rating may be higher than this.
            </p>
          )}
        </div>
        <p class="diag-counts" data-testid="diag-counts">
          {sc.points} of {sc.max} points · {sc.right} of {sc.n} right, {sc.wrong} wrong, {sc.skipped} skipped
        </p>
        <p class="diag-bands t-small" data-testid="diag-bands">
          {bands.map((x, k) => (
            <span key={x.b}>
              {k > 0 && ' · '}
              {BAND_LABEL[x.b]}{' '}
              <span class="num">
                {x.right}/{x.n}
              </span>
            </span>
          ))}
        </p>
        <p class="diag-milestone" data-testid="diag-milestone">
          {mr.lo !== mr.hi && (
            <>
              {mr.lo.startsWith('below ')
                ? `Likely below ${mr.hi}.`
                : `Likely between ${mr.lo} and ${mr.hi}.`}{' '}
            </>
          )}
          {ms.next && (
            <>
              Next milestone: <strong>{ms.next}</strong>.{' '}
            </>
          )}
          <a href="#diag-how-h" class="diag-how-link">
            How this was scored<span aria-hidden="true"> ↓</span>
          </a>
        </p>
        <p class="t-small muted diag-gloss">
          {ms.level.startsWith('below') || ms.level.startsWith('beyond')
            ? 'Points reward harder problems but differ from test to test, so compare tests by rating.'
            : `You’d solve about half the problems around ${ms.level} (a bit more on multiple choice). Points differ from test to test, so compare tests by rating.`}
        </p>
        {prev && ch && before && (
          <p class="diag-change" data-testid="diag-change">
            {ch.kind === 'margin' ? 'Within the margin' : ch.kind === 'up' ? 'A clear gain' : 'A clear drop'}{' '}
            since {fmtDate(before.submitted_at)}: {fmtRating(prev.rating.mean)} → {rating} (
            {ch.delta >= 0 ? '+' : '−'}
            {Math.abs(ch.delta).toFixed(1)}; a change counts as real beyond ±{ch.margin.toFixed(1)}).
          </p>
        )}
        {sc.targeted && (
          <p class="diag-targeted" data-testid="diag-targeted">
            On problems like your past mistakes:{' '}
            <strong>
              {sc.targeted.right} of {sc.targeted.n}
            </strong>{' '}
            right (about {Math.round(sc.targeted.expected)} expected at your rating).
          </p>
        )}
        {soon && (
          <p class="t-small muted diag-familiar" data-testid="diag-familiar">
            This retest came less than three weeks after the last one, so part of any gain may be familiarity
            with the format.
          </p>
        )}
      </section>

      <section class="diag-section diag-work" aria-labelledby="diag-work-h" data-testid="diag-work">
        <h2 id="diag-work-h" class="t-h3">
          What to work on
        </h2>
        {missIdx.length === 0 ? (
          <>
            <p class="t-prose">
              Everything right. Push higher: practise problems a little above your rating.
            </p>
            <div class="btn-row">
              <a class="btn btn-primary" href={shuffleHref('', practiceRange(sc.rating.mean + 0.75))}>
                Shuffle harder problems
              </a>
            </div>
          </>
        ) : (
          <ol class="diag-steps">
            {inReach.length > 0 && (
              <li data-testid="diag-step-retry">
                <p>
                  <strong>Retry your {plural(inReach.length, 'miss', 'misses')} within reach first</strong>{' '}
                  (problems no harder than the top of your likely range). They are the cheapest points.
                </p>
                <div class="btn-row">
                  <button
                    type="button"
                    class="btn btn-primary"
                    onClick={() => {
                      const first = inReach.find((i) => !rev[i]) ?? inReach[0];
                      if (first !== undefined) openRow(first);
                    }}
                  >
                    Retry them one by one
                  </button>
                </div>
              </li>
            )}
            <li data-testid="diag-step-practise">
              <p>
                {focus && focusX ? (
                  weak.soft ? (
                    <>
                      <strong>{SUBJECT_NAME[focus]} came out lowest this time</strong> ({focusX.right} of{' '}
                      {focusX.n} right), so practise it first.
                    </>
                  ) : (
                    <>
                      <strong>
                        {weak.subjects.map((s) => SUBJECT_NAME[s]).join(' and ')}{' '}
                        {weak.subjects.length > 1
                          ? 'are your likely weakest subjects'
                          : 'is your likely weakest subject'}
                      </strong>{' '}
                      ({focusX.right} of {focusX.n} right).
                    </>
                  )
                ) : (
                  <strong>No subject stands out yet, so practise all four near your level.</strong>
                )}{' '}
                Practise at difficulty {range.lo}–{range.hi}, then take a retest after about {retestOn}.
              </p>
              <div class="btn-row">
                {weak.subjects.length > 0 ? (
                  weak.subjects.slice(0, 2).map((s, k) => (
                    <a
                      key={s}
                      class={k === 0 && inReach.length === 0 ? 'btn btn-primary' : 'btn'}
                      href={shuffleHref(SUBJECT_PREFIX[s], range)}
                      data-testid={`diag-work-${s}`}
                    >
                      Practise {SUBJECT_NAME[s].toLowerCase()}
                    </a>
                  ))
                ) : (
                  <a
                    class={inReach.length === 0 ? 'btn btn-primary' : 'btn'}
                    href={shuffleHref('', range)}
                    data-testid="diag-work-all"
                  >
                    Practise near your level
                  </a>
                )}
              </div>
              {missTopics.length > 0 && (
                <>
                  <p class="t-small diag-topics-lead">Topics you missed more than once:</p>
                  <ul class="diag-topics">
                    {missTopics.map((t) => (
                      <li key={t.id}>
                        <a class="chip diag-topic" href={shuffleHref(t.id, range)}>
                          {t.name}
                          <span class="muted"> · {t.n} missed</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          </ol>
        )}

        <h3 class="t-overline diag-subj-lead">By subject</h3>
        <ul class="diag-subjects" data-testid="diag-subjects">
          {SUBJECTS.map((s) => {
            const x = sc.subjects[s];
            const was = prev?.subjects[s];
            const chip =
              x.label !== 'none' ? LABEL_TEXT[x.label] : s === lowest && weak.soft ? 'Lowest this time' : '';
            const cls = x.label !== 'none' ? x.label : chip ? 'lowest' : 'none';
            return (
              <li key={s} class={`diag-subj is-${cls}`} data-testid={`diag-subj-${s}`}>
                <p class="diag-subj-head">
                  <span class="diag-subj-name">{SUBJECT_NAME[s]}</span>
                  {chip && <span class={`diag-chip chip-${cls}`}>{chip}</span>}
                </p>
                <p class="t-small diag-subj-count">
                  {x.right} of {x.n} right · {x.points} of {x.max} pts
                  {x.skipped > 0 ? ` · ${x.skipped} skipped` : ''}
                </p>
                <p class="t-small muted">
                  Estimate {fmtRating(x.est.mean)} ({fmtRating(x.est.lo)}–{fmtRating(x.est.hi)})
                  {was ? ` · was ${fmtRating(was.est.mean)}` : ''}
                </p>
              </li>
            );
          })}
        </ul>
        <p class="t-small muted diag-subj-note">
          With only 5–7 problems per subject, a gap smaller than about 1 D often doesn’t show. The counts are
          the evidence.
          {sc.rating.mean < 1 &&
            ' Your rating is below most of this test’s problems, so the subjects can’t be told apart yet.'}
        </p>
      </section>

      {missIdx.length > 0 && (
        <section class="diag-section" aria-labelledby="diag-review-h" data-testid="diag-review">
          <h2 id="diag-review-h" class="t-h3">
            Your misses and skips ({missIdx.length})
          </h2>
          <div class="diag-review-bar">
            <button
              type="button"
              class="btn btn-primary"
              onClick={() => {
                const first = nextUnreviewed(null) ?? order[0];
                if (first !== undefined) openRow(first);
              }}
              data-testid="diag-review-start"
            >
              Review mistakes one by one ({missIdx.length})
            </button>
            <p class="t-small diag-review-count" role="status" data-testid="diag-review-count">
              {reviewed} of {missIdx.length} reviewed · {fixed} fixed
            </p>
          </div>
          <p class="t-small muted">
            Each one is a fresh try. After a second miss, or on request, you see the answer and the solution.
          </p>
          {inReach.length > 0 && (
            <>
              <h3 class="t-overline diag-group-h">Within reach ({inReach.length})</h3>
              {missRows(inReach)}
            </>
          )}
          {stretch.length > 0 && (
            <>
              <h3 class="t-overline diag-group-h">Stretch problems ({stretch.length})</h3>
              {missRows(stretch)}
            </>
          )}
        </section>
      )}

      <section class="diag-section diag-how" aria-labelledby="diag-how-h" data-testid="diag-how">
        <h2 id="diag-how-h" class="t-h3">
          How this was scored
        </h2>
        <div class="t-prose diag-how-text">
          <p>
            <strong>Points.</strong> Harder problems are worth more: Easy 1, Medium 2, Hard 3 and the AIME
            problems 4. You solved problems worth {sc.points} of the {sc.max} points on this test. "I don’t
            know" and blanks earn 0. Each test has its own total, so points can’t be compared from one test to
            the next; ratings can.
          </p>
          <p>
            <strong>Rating.</strong> Every problem has a difficulty on Lemma’s difficulty scale, the D on each
            problem page (AMC 8 #1 ≈ 0.5, AMC 10 #25 ≈ 3.75, AIME #15 ≈ 6.5). Your rating is the difficulty at
            which you’d solve about half the problems, worked out from which problems you solved and how hard
            each one was. It also asks whether your answers hang together: a right answer far above your level
            counts for less than one near it, and an AIME answer, which can’t be guessed, counts most. The
            rating allows for guessing from how often you chose "I don’t know", so an honest "I don’t know"
            isn’t rated below a guess. With 25 problems the rating is likely within {lo}–{hi}, and 9 times in
            10 within {fmtRating(sc.rating.lo90)}–{fmtRating(sc.rating.hi90)}. Every retest is scored the same
            way, so ratings can be compared even though the problems differ.
          </p>
          <p>
            <strong>Subjects.</strong> Each subject’s estimate starts from your overall rating and moves only
            as far as its 5–7 problems show, so a subject is called a strength or a likely weakness only when
            its likely range sits clearly above or below your rating. Problem difficulties are still estimated
            from their position on the contest, so a subject that is harder than its position suggests can
            look weaker than it is.
          </p>
        </div>
        <p class="t-small muted diag-strip-lead">Every problem, easiest to hardest:</p>
        <ol class="diag-strip" data-testid="diag-strip">
          {ladder.map(({ it, i, o }) => (
            <li
              key={it.id}
              class={`is-${o}`}
              title={`Q${i + 1}: ${o === 'right' ? 'right' : o === 'wrong' ? 'wrong' : 'skipped'}`}
            >
              <span aria-hidden="true">
                <ResultMark ok={o === 'right' ? true : o === 'wrong' ? false : null} />
              </span>
              <span class="visually-hidden">
                Question {i + 1}, difficulty {it.d.toFixed(1)}:{' '}
                {o === 'right' ? 'right' : o === 'wrong' ? 'wrong' : 'skipped'}
              </span>
            </li>
          ))}
        </ol>
        <details class="diag-more" data-testid="diag-ladder-more">
          <summary>All {r.items.length} problems, easiest first</summary>
          <table class="diag-ladder" data-testid="diag-ladder">
            <thead>
              <tr>
                <th scope="col">Q</th>
                <th scope="col">Problem</th>
                <th scope="col">Subject</th>
                <th scope="col" class="num">
                  D
                </th>
                <th scope="col" class="num">
                  Pts
                </th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {ladder.map(({ it, i, o }) => (
                <tr key={it.id} class={`is-${o}`}>
                  <td class="num">{i + 1}</td>
                  <td>
                    <a href={`/p/${it.id}`}>{sourceOf(it.id)}</a>
                    {it.block === 'target' && <span class="t-small muted"> · past-mistake topic</span>}
                  </td>
                  <td>{SUBJECT_NAME[it.s]}</td>
                  <td class="num">{it.d.toFixed(1)}</td>
                  <td class="num">{it.points}</td>
                  <td class="diag-res-cell">
                    {o === 'right' ? (
                      <span class="diag-ok">
                        <Glyph name="check" /> Right
                      </span>
                    ) : o === 'wrong' ? (
                      <span class="diag-x">
                        <Glyph name="cross" /> Wrong
                      </span>
                    ) : (
                      <span class="muted">– Skipped</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <details class="diag-more" data-testid="diag-formula">
          <summary>The formula</summary>
          <p class="t-small muted">
            P(right) = c + (1 − c) / (1 + e^(−{MODEL.k}(rating − D))). For your multiple-choice answers c ={' '}
            {sc.c.toFixed(2)}: 0.2 for someone who answers everything, lower the more often "I don’t know" is
            chosen. c = 0 for AIME. The rating is the posterior mean under a broad prior (centre{' '}
            {MODEL.priorMean}, SD {MODEL.priorSd}); the likely range is ±1 posterior SD. Problem difficulties
            are position-based estimates.
          </p>
        </details>
      </section>

      <section class="card diag-next" aria-labelledby="diag-next-h">
        <h2 id="diag-next-h" class="t-h3">
          Retake later
        </h2>
        <p class="t-prose">
          Study for a few weeks, then take a retest: 25 new problems, 9 aimed at what you missed here. A
          retest is most useful after about <strong data-testid="diag-retest-date">{retestOn}</strong>. A
          change is called real only when it is bigger than the two tests' combined margin.
        </p>
        <div class="btn-row">
          <button type="button" class="btn" onClick={onHome} data-testid="diag-home-btn">
            Start a retest
          </button>
          <a class="btn-tertiary" href="/progress">
            Your progress <span aria-hidden="true">›</span>
          </a>
        </div>
      </section>
    </div>
  );
}
