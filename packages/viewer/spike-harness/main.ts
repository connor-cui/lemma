/**
 * Spike harness page: load a PDF, run detection, show the crops, and record timings, memory and
 * CSP violations. Everything stays on this device.
 *
 * Query parameters for headless runs: `?auto=<fixture name>&wasm=0|1&tl=0|1`. In auto mode the run
 * starts when `window.__spikeGo()` is called, so the driver can first check that pdf.js has not been
 * loaded yet (the lazy-chunk criterion).
 */

import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { renderCrop } from '../src/crop';
import { type DetectResult, detect, SOLUTION_WARNING } from '../src/detect';
import { identifyFromPages } from '../src/identify';
import { loadPdfjs, openPdf } from '../src/load';
import { sha256Hex } from '../src/opfs';
import { extractTextLayer } from '../src/textlayer';
import type { CropSegment } from '../src/types';

interface Violation {
  directive: string;
  blocked: string;
  source: string;
}

export interface RunResult {
  file: string;
  bytes: number;
  sha256: string;
  n_pages: number;
  exam_guess: string | null;
  status: DetectResult['status'];
  found: number;
  missing: number[];
  warnings: string[];
  has_solution_markers: boolean;
  columns: number[];
  use_wasm: boolean;
  text_layer: boolean;
  timings_ms: {
    read: number;
    pdfjs_import: number;
    open: number;
    text: number;
    detect: number;
    first_crop_from_start: number;
    all_crops_from_start: number;
  };
  memory: { js_heap_start_mb: number | null; js_heap_peak_mb: number | null; js_heap_end_mb: number | null };
  manual_boxes: { n: number; ms: number; segment: CropSegment }[];
  csp_violations: Violation[];
  errors: string[];
}

declare global {
  interface Window {
    __spikeResults: RunResult[];
    __spikeDone: boolean;
    __spikeGo?: () => void;
    __spikeManualBox?: (n: number, x: number, y: number, w: number, h: number) => Promise<void>;
  }
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const violations: Violation[] = [];
document.addEventListener('securitypolicyviolation', (e) => {
  violations.push({ directive: e.effectiveDirective, blocked: e.blockedURI, source: e.sourceFile });
});
window.__spikeResults = [];
window.__spikeDone = false;

interface PerfMemory {
  usedJSHeapSize: number;
}
const heapMb = () => {
  const m = (performance as Performance & { memory?: PerfMemory }).memory;
  return m ? Math.round((m.usedJSHeapSize / 1048576) * 10) / 10 : null;
};

const status = (s: string) => {
  $('status').textContent = s;
};

async function fixtureList(): Promise<{ name: string; file: string; title: string }[]> {
  const res = await fetch('./manifest.json');
  return res.ok ? res.json() : [];
}

async function run(
  source: { name: string; bytes: () => Promise<Uint8Array> },
  opts: { useWasm: boolean; textLayer: boolean },
): Promise<RunResult> {
  const errors: string[] = [];
  const startViolations = violations.length;
  let peak = heapMb();
  const sampler = setInterval(() => {
    const h = heapMb();
    if (h !== null && (peak === null || h > peak)) peak = h;
  }, 50);
  const t0 = performance.now();
  const heapStart = heapMb();
  const bytes = await source.bytes();
  const tRead = performance.now();
  const sha256 = await sha256Hex(bytes);
  const lib = await loadPdfjs(new URL(workerSrc, location.href).href);
  const tImport = performance.now();
  const task = await openPdf(bytes, {
    workerSrc: new URL(workerSrc, location.href).href,
    useWasm: opts.useWasm,
  });
  const doc: PDFDocumentProxy = await task.promise;
  const tOpen = performance.now();
  const layer = await extractTextLayer(doc, source.name);
  const tText = performance.now();
  const guess = identifyFromPages(layer.pages);
  const r = detect(layer.pages, guess ? { expected: guess.expected } : {});
  const tDetect = performance.now();

  const crops = $('crops');
  crops.replaceChildren();
  let tFirst = Number.NaN;
  for (let i = 0; i < r.crops.length; i++) {
    const segs = r.crops[i];
    const card = document.createElement('article');
    card.className = 'problem';
    const h = document.createElement('h3');
    h.textContent = `Problem ${i + 1}`;
    const warns = r.warnings.filter((w) => w.n === i + 1);
    if (warns.length) {
      const b = document.createElement('span');
      b.className = 'badge';
      b.textContent = warns.map((w) => `${w.message}${w.detail ? ` (${w.detail})` : ''}`).join('; ');
      h.append(b);
    }
    card.append(h);
    crops.append(card);
    if (!segs) continue;
    try {
      card.append(await renderCrop(doc, segs, opts.textLayer ? { textLayer: { lib } } : {}));
    } catch (e) {
      errors.push(`render ${i + 1}: ${String(e)}`);
    }
    if (Number.isNaN(tFirst)) tFirst = performance.now();
  }
  const tAll = performance.now();

  const summary = $('summary');
  summary.innerHTML = '';
  const table = document.createElement('table');
  const rows: [string, string][] = [
    ['File', `${source.name} (${bytes.length.toLocaleString()} bytes, ${doc.numPages} pages)`],
    ['Suggested exam', guess ? `${guess.exam_id} (matched "${guess.matched}")` : 'none'],
    ['Status', `${r.status}: ${r.found.length} of ${r.expected} found`],
    ['Warnings', r.warnings.map((w) => `${w.code}:${w.n}`).join(', ') || 'none'],
    ['Solutions', r.has_solution_markers ? SOLUTION_WARNING : 'no markers'],
    ['First crop', `${Math.round(tFirst - t0)} ms after start`],
  ];
  for (const [k, v] of rows) {
    const tr = table.insertRow();
    tr.insertCell().textContent = k;
    tr.insertCell().textContent = v;
  }
  summary.append(table);

  const result: RunResult = {
    file: source.name,
    bytes: bytes.length,
    sha256,
    n_pages: doc.numPages,
    exam_guess: guess?.exam_id ?? null,
    status: r.status,
    found: r.found.length,
    missing: r.missing,
    warnings: r.warnings.map((w) => `${w.code}:${w.n}`),
    has_solution_markers: r.has_solution_markers,
    columns: r.pages.map((p) => p.columns),
    use_wasm: opts.useWasm,
    text_layer: opts.textLayer,
    timings_ms: {
      read: Math.round(tRead - t0),
      pdfjs_import: Math.round(tImport - tRead),
      open: Math.round(tOpen - tImport),
      text: Math.round(tText - tOpen),
      detect: Math.round((tDetect - tText) * 10) / 10,
      first_crop_from_start: Math.round(tFirst - t0),
      all_crops_from_start: Math.round(tAll - t0),
    },
    memory: { js_heap_start_mb: heapStart, js_heap_peak_mb: peak, js_heap_end_mb: heapMb() },
    manual_boxes: [],
    csp_violations: [],
    errors,
  };
  if (r.status === 'failed') await setupManual(doc, result);
  clearInterval(sampler);
  result.memory.js_heap_peak_mb = peak;
  // Violations can arrive slightly after the work that caused them.
  await new Promise((res) => setTimeout(res, 300));
  result.csp_violations = violations.slice(startViolations);
  window.__spikeResults.push(result);
  $('raw').textContent = JSON.stringify(window.__spikeResults, null, 2);
  status(`Done: ${source.name}`);
  return result;
}

/** Fallback for scanned files (§10.6.3 item 9): render page 1 and let the student drag a box. */
async function setupManual(doc: PDFDocumentProxy, result: RunResult): Promise<void> {
  const section = $('manual');
  section.hidden = false;
  const host = $('manual-page');
  host.replaceChildren();
  const page = await doc.getPage(1);
  const scale = 1;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  host.append(canvas);
  await page.render({ canvas, viewport, annotationMode: 0 }).promise;
  const [vx0 = 0, , , vy1 = 0] = page.view;
  let n = 1;

  const apply = async (x: number, y: number, w: number, h: number) => {
    const t = performance.now();
    const seg: CropSegment = {
      page: 1,
      x0: vx0 + x / scale,
      x1: vx0 + (x + w) / scale,
      y1: vy1 - y / scale,
      y0: vy1 - (y + h) / scale,
    };
    const box = document.createElement('div');
    box.className = 'box';
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    host.append(box);
    const card = document.createElement('article');
    card.className = 'problem';
    const title = document.createElement('h3');
    title.textContent = `Problem ${n} (manual box, stored on this device)`;
    card.append(title, await renderCrop(doc, [seg]));
    $('crops').prepend(card);
    result.manual_boxes.push({ n, ms: Math.round(performance.now() - t), segment: seg });
    n++;
    $('manual-n').textContent = String(n);
  };
  window.__spikeManualBox = async (_n, x, y, w, h) => apply(x, y, w, h);

  let start: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    start = { x: e.offsetX, y: e.offsetY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!start) return;
    const x = Math.min(start.x, e.offsetX);
    const y = Math.min(start.y, e.offsetY);
    const w = Math.abs(e.offsetX - start.x);
    const h = Math.abs(e.offsetY - start.y);
    start = null;
    if (w > 10 && h > 10) void apply(x, y, w, h);
  });
}

async function main(): Promise<void> {
  const list = await fixtureList();
  const sel = $<HTMLSelectElement>('fixture');
  for (const f of list) sel.add(new Option(`${f.title} (${f.file})`, f.file));
  const params = new URLSearchParams(location.search);
  const useWasm = () => params.get('wasm') === '1' || $<HTMLInputElement>('wasm').checked;
  const textLayer = () => params.get('tl') === '1' || $<HTMLInputElement>('textlayer').checked;

  const sourceFromUi = () => {
    const file = $<HTMLInputElement>('file').files?.[0];
    if (file) return { name: file.name, bytes: async () => new Uint8Array(await file.arrayBuffer()) };
    const name = sel.value;
    return {
      name,
      bytes: async () => new Uint8Array(await (await fetch(`./${name}`)).arrayBuffer()),
    };
  };
  $('run').addEventListener('click', () => {
    status('Working…');
    run(sourceFromUi(), { useWasm: useWasm(), textLayer: textLayer() }).catch((e) => status(String(e)));
  });
  $('download').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(window.__spikeResults, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spike-results.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  const auto = params.get('auto');
  if (auto) {
    window.__spikeGo = () => {
      const file = auto.endsWith('.pdf') ? auto : `${auto}.pdf`;
      run(
        { name: file, bytes: async () => new Uint8Array(await (await fetch(`./${file}`)).arrayBuffer()) },
        { useWasm: useWasm(), textLayer: textLayer() },
      )
        .catch((e) => status(String(e)))
        .finally(() => {
          window.__spikeDone = true;
        });
    };
  }
}

void main();
