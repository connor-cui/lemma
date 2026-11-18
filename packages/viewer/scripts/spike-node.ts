/**
 * Node-side spike measurements: pdf.js (legacy build) open + text extraction, and detect(), per
 * synthetic fixture, with boundary checks against ground truth. Writes spike/pdf-viewer/node-results.json.
 *
 *   tsx packages/viewer/scripts/spike-node.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detect } from '../src/detect';
import { identifyFromPages } from '../src/identify';
import { hardenedOptions } from '../src/load';
import { extractTextLayer } from '../src/textlayer';
import { formatJson } from './fmt';
import { checkBoundaries, FIXTURE_NAMES, loadFixture, warningKeys } from './truth-check';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '../../..');
const PDF_DIR = join(ROOT, 'spike/pdf-viewer/fixtures');

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] as number;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

async function main(): Promise<void> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const rows: unknown[] = [];
  for (const name of FIXTURE_NAMES) {
    const bytes = new Uint8Array(readFileSync(join(PDF_DIR, `${name}.pdf`)));
    const { truth } = loadFixture(name);
    const openTimes: number[] = [];
    const textTimes: number[] = [];
    let pages = null as Awaited<ReturnType<typeof extractTextLayer>>['pages'] | null;
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      const task = pdfjs.getDocument({
        data: bytes.slice(),
        ...hardenedOptions(),
        disableFontFace: true,
        verbosity: 0,
      });
      const doc = await task.promise;
      const t1 = performance.now();
      const layer = await extractTextLayer(doc, `${name}.pdf`);
      const t2 = performance.now();
      await task.destroy();
      openTimes.push(t1 - t0);
      textTimes.push(t2 - t1);
      pages = layer.pages;
    }
    if (!pages) throw new Error('no pages');
    const guess = identifyFromPages(pages);
    const detectTimes: number[] = [];
    let r = detect(pages, { expected: truth.n });
    for (let k = 0; k < 20; k++) {
      const t = performance.now();
      r = detect(pages, { expected: truth.n });
      detectTimes.push(performance.now() - t);
    }
    const b = checkBoundaries(r, truth);
    rows.push({
      fixture: name,
      description: truth.description,
      bytes: bytes.length,
      pages: pages.length,
      exam_guess: guess?.exam_id ?? null,
      expected_status: truth.expected.status,
      status: r.status,
      found: r.found.length,
      of: r.expected,
      columns: r.pages.map((p) => p.columns),
      warnings: r.status === 'failed' ? [`missing_number x${r.missing.length}`] : warningKeys(r),
      expected_warnings: truth.expected.warnings,
      has_solution_markers: r.has_solution_markers,
      boundaries_correct: b.correct.length,
      boundaries_checked: truth.problems.filter((p) => p.number_in_text).length,
      boundary_errors: b.wrong,
      median_ms: {
        open: r1(median(openTimes)),
        text: r1(median(textTimes)),
        detect: r1(median(detectTimes)),
      },
    });
    console.log(`${name}: ${r.status} ${r.found.length}/${r.expected}, detect ${r1(median(detectTimes))} ms`);
  }
  const out = {
    generated_at: new Date().toISOString(),
    node: process.version,
    cpu: cpus()[0]?.model ?? 'unknown',
    pdfjs: pdfjs.version,
    rows,
  };
  writeFileSync(join(ROOT, 'spike/pdf-viewer/node-results.json'), `${JSON.stringify(out, null, 1)}\n`);
  formatJson([join(ROOT, 'spike/pdf-viewer/node-results.json')]);
}

await main();
