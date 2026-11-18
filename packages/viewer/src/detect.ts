/**
 * On-device problem-boundary detection (blueprint §10.6.3). Pure: text-layer items in, crops out.
 * Nothing about any edition leaves the device; results are versioned by `DETECTOR_VERSION`.
 */
import type { CropSegment, PageText, TextItemLite } from './types';

export const DETECTOR_VERSION = 'detect-1';

/** START values (Appendix B, "Viewer" row) plus the two this implementation adds (see deviations). */
export const DETECT_DEFAULTS = {
  /** Items whose baselines differ by at most this many points share a line. */
  lineTol: 2,
  /** Header/footer band: top or bottom fraction of the page. */
  bandFrac: 0.06,
  /** A band line is a header/footer when its text repeats on at least this fraction of pages. */
  repeatFrac: 0.5,
  /** Minimum gap between line-start clusters that counts as a new column. */
  columnGap: 40,
  /** Number tokens must start within this many points of the column's left edge. */
  numberXTol: 12,
  /** Crop margins: vertical above the number line, horizontal around the column's text extent. */
  cropPadY: 6,
  cropPadX: 8,
  /** Added: narrowest text-free vertical band accepted as a column gutter. */
  minGutter: 6,
  /** Added: fraction of a page's lines allowed to cross the gutter (full-width titles, rules). */
  gutterCrossFrac: 0.05,
};
export type DetectOptions = Partial<typeof DETECT_DEFAULTS> & {
  /** Number of problems expected (25 for AMC, 15 for AIME). Inferred from the chain when absent. */
  expected?: number;
  /** `mc5` checks each crop for (A)–(E). `auto` decides from the crops themselves. */
  format?: 'mc5' | 'int' | 'auto';
};

export type DetectStatus = 'accepted' | 'partial' | 'failed';

export interface DetectWarning {
  n: number;
  code: 'missing_number' | 'missing_choices' | 'duplicate_number' | 'may_include_next';
  message: string;
  detail?: string;
}

export interface NumberHit {
  n: number;
  page: number;
  x: number;
  y: number;
}

export interface PageLayout {
  page: number;
  columns: 1 | 2;
  gutter_x: number | null;
  header_footer_lines: number;
  body_lines: number;
}

export interface DetectResult {
  detector_version: string;
  status: DetectStatus;
  expected: number;
  format: 'mc5' | 'int';
  /** Index n-1 holds problem n's crop segments in reading order; null when n was not found. */
  crops: (CropSegment[] | null)[];
  found: number[];
  missing: number[];
  numbers: NumberHit[];
  warnings: DetectWarning[];
  has_solution_markers: boolean;
  solution_marker_samples: string[];
  pages: PageLayout[];
}

/* ------------------------------------------------------------ internals ---- */

interface Item {
  str: string;
  x: number;
  y: number;
  w: number;
  size: number;
}

interface Row {
  page: number;
  y: number;
  items: Item[];
}

interface Line {
  page: number;
  col: number;
  y: number;
  top: number;
  bottom: number;
  x0: number;
  x1: number;
  text: string;
  order: number;
}

interface Slot {
  page: number;
  col: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  lines: Line[];
}

interface Candidate {
  value: number;
  punct: boolean;
  line: Line;
  order: number;
}

const NUMBER_RE = /^\s*(\d{1,2})\s*([.)])?(\s|$)/;
const SOLUTION_RES = [
  /^\s*Solutions?\b/i,
  /^\s*Answer\s*:/i,
  /^\s*Answer\s*\(\s*[A-E]\s*\)/i,
  /\\(boxed|fbox)\s*\{/,
];
const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

function toItem(t: TextItemLite): Item | null {
  if (!t.str?.trim()) return null;
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = t.transform;
  const size = t.height > 0 ? t.height : Math.hypot(c, d) || Math.hypot(a, b) || 10;
  return { str: t.str, x: e, y: f, w: t.width, size };
}

function groupRows(page: PageText, tol: number): Row[] {
  const items = page.items.map(toItem).filter((i): i is Item => i !== null);
  items.sort((p, q) => q.y - p.y || p.x - q.x);
  const rows: Row[] = [];
  for (const it of items) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.y - it.y) <= tol) last.items.push(it);
    else rows.push({ page: page.page, y: it.y, items: [it] });
  }
  for (const r of rows) r.items.sort((p, q) => p.x - q.x);
  return rows;
}

function joinText(items: Item[]): string {
  let out = '';
  let prevEnd: number | null = null;
  for (const it of items) {
    if (prevEnd !== null && it.x - prevEnd > it.size * 0.15 && !out.endsWith(' ')) out += ' ';
    out += it.str;
    prevEnd = it.x + it.w;
  }
  return out.replace(/\s+/g, ' ').trim();
}

const normalize = (s: string) => s.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();

/** Finds a text-free vertical band near the middle of the text block (two-column layout). */
function findGutter(rows: Row[], o: typeof DETECT_DEFAULTS): number | null {
  if (rows.length < 6) return null;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  for (const r of rows)
    for (const it of r.items) {
      minX = Math.min(minX, it.x);
      maxX = Math.max(maxX, it.x + it.w);
    }
  const width = maxX - minX;
  if (!(width > 4 * o.columnGap)) return null;
  const n = Math.ceil(width) + 1;
  const cov = new Uint16Array(n);
  const mark = new Uint8Array(n);
  for (const r of rows) {
    mark.fill(0);
    for (const it of r.items) {
      const a = Math.max(0, Math.floor(it.x - minX));
      const b = Math.min(n - 1, Math.ceil(it.x + it.w - minX));
      for (let k = a; k <= b; k++) mark[k] = 1;
    }
    for (let k = 0; k < n; k++) cov[k] = (cov[k] as number) + (mark[k] as number);
  }
  const thr = Math.max(0, Math.floor(o.gutterCrossFrac * rows.length));
  const lo = 0.3 * width;
  const hi = 0.7 * width;
  const mid = width / 2;
  let best: { center: number; dist: number } | null = null;
  let start = -1;
  for (let k = 0; k <= n; k++) {
    const free = k < n && (cov[k] as number) <= thr;
    if (free && start < 0) start = k;
    if (!free && start >= 0) {
      const runW = k - start;
      const center = (start + k - 1) / 2;
      if (runW >= o.minGutter && center >= lo && center <= hi) {
        // Prefer the run that contains, or lies closest to, the middle of the text block.
        const dist = mid >= start && mid <= k ? 0 : Math.abs(center - mid);
        if (!best || dist < best.dist) best = { center, dist };
      }
      start = -1;
    }
  }
  if (!best) return null;
  const gx = minX + best.center;
  // Both sides need real text, and the two sides' line starts must be > columnGap apart.
  const leftRows = rows.filter((r) => r.items.some((i) => i.x + i.w < gx)).length;
  const rightRows = rows.filter((r) => r.items.some((i) => i.x > gx)).length;
  if (leftRows < 3 || rightRows < 3) return null;
  const rightStart = Math.min(...rows.flatMap((r) => r.items.filter((i) => i.x > gx).map((i) => i.x)));
  if (rightStart - minX <= o.columnGap) return null;
  return gx;
}

function lineFrom(page: number, col: number, items: Item[]): Omit<Line, 'order'> {
  let top = Number.NEGATIVE_INFINITY;
  let bottom = Number.POSITIVE_INFINITY;
  let x0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y = Number.NEGATIVE_INFINITY;
  for (const it of items) {
    top = Math.max(top, it.y + it.size);
    bottom = Math.min(bottom, it.y - 0.25 * it.size);
    x0 = Math.min(x0, it.x);
    x1 = Math.max(x1, it.x + it.w);
    y = Math.max(y, it.y);
  }
  return { page, col, y, top, bottom, x0, x1, text: joinText(items) };
}

function inSegment(l: Line, s: CropSegment): boolean {
  return l.page === s.page && l.y >= s.y0 && l.y <= s.y1 && l.x0 < s.x1 && l.x1 > s.x0;
}

/* ---------------------------------------------------------------- main ---- */

export function detect(pages: readonly PageText[], options: DetectOptions = {}): DetectResult {
  const o = { ...DETECT_DEFAULTS, ...options };

  // Step 2: lines by y; drop repeated header/footer lines in the top/bottom bands.
  const rowsByPage = pages.map((p) => groupRows(p, o.lineTol));
  const bandKeyPages = new Map<string, Set<number>>();
  const inBand = (p: PageText, r: Row) => {
    const [, y0, , y1] = p.view;
    const h = y1 - y0;
    return r.y > y1 - o.bandFrac * h || r.y < y0 + o.bandFrac * h;
  };
  pages.forEach((p, i) => {
    for (const r of rowsByPage[i] ?? []) {
      if (!inBand(p, r)) continue;
      const k = normalize(joinText(r.items));
      if (!bandKeyPages.has(k)) bandKeyPages.set(k, new Set());
      bandKeyPages.get(k)?.add(p.page);
    }
  });
  const minRepeat = Math.max(2, Math.ceil(o.repeatFrac * pages.length));
  const isHeaderFooter = (p: PageText, r: Row) =>
    inBand(p, r) && (bandKeyPages.get(normalize(joinText(r.items)))?.size ?? 0) >= minRepeat;

  // Step 3: columns per page; then lines per column in reading order.
  const slots: Slot[] = [];
  const layouts: PageLayout[] = [];
  const allLines: Line[] = [];
  pages.forEach((p, i) => {
    const rows = rowsByPage[i] ?? [];
    const body = rows.filter((r) => !isHeaderFooter(p, r));
    const gutter = findGutter(body, o);
    layouts.push({
      page: p.page,
      columns: gutter === null ? 1 : 2,
      gutter_x: gutter === null ? null : Math.round(gutter * 10) / 10,
      header_footer_lines: rows.length - body.length,
      body_lines: body.length,
    });
    const nCols = gutter === null ? 1 : 2;
    for (let col = 0; col < nCols; col++) {
      const lines: Line[] = [];
      for (const r of body) {
        const items =
          gutter === null ? r.items : r.items.filter((it) => (it.x + it.w / 2 < gutter ? 0 : 1) === col);
        if (items.length) lines.push({ ...lineFrom(p.page, col, items), order: 0 });
      }
      if (!lines.length) continue;
      const textual = lines.filter((l) => /[A-Za-z0-9]/.test(l.text));
      const src = textual.length ? textual : lines;
      slots.push({
        page: p.page,
        col,
        left: Math.min(...src.map((l) => l.x0)),
        right: Math.max(...lines.map((l) => l.x1)),
        top: Math.max(...lines.map((l) => l.top)),
        bottom: Math.min(...lines.map((l) => l.bottom)),
        lines,
      });
    }
  });
  slots.forEach((s) => {
    for (const l of s.lines) {
      l.order = allLines.length;
      allLines.push(l);
    }
  });

  // Step 4: candidates at the column's left edge.
  const slotOf = (l: Line) => slots.find((s) => s.page === l.page && s.col === l.col) as Slot;
  const cap = options.expected ?? 30;
  const cands: Candidate[] = [];
  for (const l of allLines) {
    const m = NUMBER_RE.exec(l.text);
    if (!m) continue;
    const value = Number(m[1]);
    if (value < 1 || value > cap) continue;
    if (l.x0 - slotOf(l).left > o.numberXTol) continue;
    cands.push({ value, punct: Boolean(m[2]), line: l, order: l.order });
  }

  // Step 5: best increasing chain in reading order. Score = (found, consecutive links, punctuated);
  // ties go to the latest predecessor, which skips cover-page instruction lists and stray numbers.
  type Score = [number, number, number];
  const better = (a: Score, b: Score) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const score: Score[] = [];
  const prev: number[] = [];
  cands.forEach((c, i) => {
    let s: Score = [1, 0, c.punct ? 1 : 0];
    let pj = -1;
    for (let j = 0; j < i; j++) {
      const cj = cands[j] as Candidate;
      if (cj.value >= c.value) continue;
      const sj = score[j] as Score;
      const t: Score = [sj[0] + 1, sj[1] + (cj.value === c.value - 1 ? 1 : 0), sj[2] + (c.punct ? 1 : 0)];
      if (better(t, s) >= 0) {
        s = t;
        pj = j;
      }
    }
    score.push(s);
    prev.push(pj);
  });
  let end = -1;
  cands.forEach((_, i) => {
    if (end < 0 || better(score[i] as Score, score[end] as Score) > 0) end = i;
  });
  const chain: Candidate[] = [];
  for (let i = end; i >= 0; i = prev[i] as number) chain.unshift(cands[i] as Candidate);

  const N = options.expected ?? (chain.length ? (chain[chain.length - 1] as Candidate).value : 0);
  const warnings: DetectWarning[] = [];
  const byValue = new Map(chain.map((c) => [c.value, c]));
  const found = chain.map((c) => c.value);
  const missing: number[] = [];
  for (let n = 1; n <= N; n++) if (!byValue.has(n)) missing.push(n);
  for (const n of missing) {
    warnings.push({
      n,
      code: 'missing_number',
      message: `Problem ${n} was not found. Drag a box around it.`,
    });
  }

  // A duplicate is ambiguous only if it could replace the chain's choice (it lies between the
  // neighbouring chain entries), is at least as well punctuated, and is not explained by a separate
  // list (a v+1 between the duplicate and the chain's v, as in a cover page's numbered instructions).
  let ambiguous = false;
  chain.forEach((c, k) => {
    const lo = k > 0 ? (chain[k - 1] as Candidate).order : -1;
    const hi = k < chain.length - 1 ? (chain[k + 1] as Candidate).order : Number.POSITIVE_INFINITY;
    const explained = (d: Candidate) => {
      const [a, b] = d.order < c.order ? [d.order, c.order] : [c.order, d.order];
      return cands.some((e) => e.value === c.value + 1 && e.order > a && e.order < b);
    };
    const rival = cands.find(
      (d) =>
        d !== c &&
        d.value === c.value &&
        d.order > lo &&
        d.order < hi &&
        (d.punct || !c.punct) &&
        !explained(d),
    );
    if (rival) {
      ambiguous = true;
      warnings.push({
        n: c.value,
        code: 'duplicate_number',
        message: `Check this crop: problem ${c.value} appears more than once.`,
        detail: `page ${rival.line.page}: "${rival.line.text.slice(0, 40)}"`,
      });
    }
  });

  // Step 6: crops, as segments over the column slots in reading order.
  const slotIndex = (l: Line) => slots.findIndex((s) => s.page === l.page && s.col === l.col);
  const crops: (CropSegment[] | null)[] = Array.from({ length: N }, () => null);
  const seg = (s: Slot, top: number, bottom: number): CropSegment => ({
    page: s.page,
    x0: s.left - o.cropPadX,
    y0: bottom,
    x1: s.right + o.cropPadX,
    y1: top,
  });
  chain.forEach((c, k) => {
    if (c.value > N) return;
    const next = chain[k + 1];
    const a = slotIndex(c.line);
    const sA = slots[a] as Slot;
    const segs: CropSegment[] = [];
    const startTop = Math.min(c.line.top + o.cropPadY, sA.top + o.cropPadY);
    if (next) {
      const b = slotIndex(next.line);
      const endY = next.line.top + o.cropPadY;
      if (a === b) segs.push(seg(sA, startTop, endY));
      else {
        segs.push(seg(sA, startTop, sA.bottom - o.cropPadY));
        for (let m = a + 1; m < b; m++) {
          const s = slots[m] as Slot;
          segs.push(seg(s, s.top + o.cropPadY, s.bottom - o.cropPadY));
        }
        const sB = slots[b] as Slot;
        // Skip an empty tail when n+1 is the first line of its column.
        if (sB.top + o.cropPadY - endY > o.cropPadY) segs.push(seg(sB, sB.top + o.cropPadY, endY));
      }
      if (next.value !== c.value + 1) {
        warnings.push({
          n: c.value,
          code: 'may_include_next',
          message: `Check this crop: it may also contain problem ${c.value + 1}.`,
        });
      }
    } else {
      // Last problem: the rest of its column and any later columns on the same page.
      segs.push(seg(sA, startTop, sA.bottom - o.cropPadY));
      for (let m = a + 1; m < slots.length && (slots[m] as Slot).page === sA.page; m++) {
        const s = slots[m] as Slot;
        segs.push(seg(s, s.top + o.cropPadY, s.bottom - o.cropPadY));
      }
    }
    crops[c.value - 1] = segs;
  });

  // Steps 7–8: (A)–(E) sanity check and solution markers.
  const cropText = (segs: CropSegment[]) =>
    allLines.filter((l) => segs.some((s) => inSegment(l, s))).map((l) => l.text);
  const texts = crops.map((segs) => (segs ? cropText(segs) : null));
  let format: 'mc5' | 'int' = options.format === 'int' ? 'int' : 'mc5';
  if (!options.format || options.format === 'auto') {
    const present = texts.filter((t): t is string[] => t !== null);
    const withA = present.filter((t) => /\(\s*A\s*\)/.test(t.join(' '))).length;
    format = present.length && withA * 2 >= present.length ? 'mc5' : 'int';
  }
  if (format === 'mc5') {
    texts.forEach((t, i) => {
      if (!t) return;
      const joined = t.join(' ');
      const absent: string[] = [];
      let from = 0;
      for (const L of LETTERS) {
        const re = new RegExp(`\\(\\s*${L}\\s*\\)`, 'g');
        re.lastIndex = from;
        const m = re.exec(joined);
        if (m) from = m.index + m[0].length;
        else absent.push(L);
      }
      if (absent.length) {
        warnings.push({
          n: i + 1,
          code: 'missing_choices',
          message: 'Check this crop',
          detail: `missing ${absent.map((l) => `(${l})`).join(' ')}`,
        });
      }
    });
  }
  const samples: string[] = [];
  for (const t of texts) {
    for (const line of t ?? []) {
      if (SOLUTION_RES.some((re) => re.test(line)) && samples.length < 5) samples.push(line.slice(0, 60));
    }
  }

  warnings.sort((p, q) => p.n - q.n || p.code.localeCompare(q.code));
  const status: DetectStatus =
    chain.length === 0 ? 'failed' : missing.length === 0 && !ambiguous ? 'accepted' : 'partial';
  return {
    detector_version: DETECTOR_VERSION,
    status,
    expected: N,
    format,
    crops,
    found,
    missing,
    numbers: chain.map((c) => ({ n: c.value, page: c.line.page, x: c.line.x0, y: c.line.y })),
    warnings,
    has_solution_markers: samples.length > 0,
    solution_marker_samples: samples,
    pages: layouts,
  };
}

/** Warning text the viewer shows when solution markers are found (§10.6.3 item 8). */
export const SOLUTION_WARNING =
  "This file seems to include solutions. Attempts from it won't count toward problem ratings.";
