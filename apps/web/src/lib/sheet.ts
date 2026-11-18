// Small pure helpers for the exam sheet (§9.4.3). Unit-tested.

/** "2:59:58" for an hour or more, "24:05" below (UI-B-18: the AIME timer read "179:58"). */
export function formatClockHms(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (v: number) => (v < 10 ? `0${v}` : String(v));
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/**
 * True when a value read back from `settings` under `sheet:<exam_id>` has the shape the results view
 * needs, for this exam's row count. A damaged or crafted import must not break the exam page
 * (GRD-B-09a): anything else is ignored and the page starts fresh.
 */
export function isSheetResult(v: unknown, rows: number): boolean {
  if (v === null || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  const isObj = (x: unknown) => x !== null && typeof x === 'object' && !Array.isArray(x);
  if (r.v !== 1) return false;
  if (typeof r.submitted_at !== 'number' || typeof r.total_ms !== 'number') return false;
  if (r.mode !== 'exam' && r.mode !== 'practice') return false;
  if (r.time_limit_ms !== null && typeof r.time_limit_ms !== 'number') return false;
  if (typeof r.score !== 'number' || !Number.isFinite(r.score)) return false;
  if (!Array.isArray(r.results) || r.results.length !== rows) return false;
  if (!r.results.every((x) => x === true || x === false || x === null)) return false;
  if (!Array.isArray(r.rows) || r.rows.length !== rows) return false;
  for (const row of r.rows) {
    if (!isObj(row)) return false;
    const o = row as Record<string, unknown>;
    if (typeof o.n !== 'number') return false;
    if (o.response !== null && typeof o.response !== 'string') return false;
  }
  if (!isObj(r.rework) || !isObj(r.answers)) return false;
  if (r.late !== undefined && !(Array.isArray(r.late) && r.late.every((x) => typeof x === 'number')))
    return false;
  if (r.score_with_late !== undefined && typeof r.score_with_late !== 'number') return false;
  return Object.values(r.answers as Record<string, unknown>).every((a) => typeof a === 'string');
}
