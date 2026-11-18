/**
 * Compares a detection result with a fixture's ground truth (written by make-fixtures.ts).
 * Used by the unit tests and by the Node-side spike run.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DetectResult } from '../src/detect';
import type { TextLayerFile } from '../src/types';

export const TEXTLAYER_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../fixtures/viewer-textlayers',
);

export const FIXTURE_NAMES = [
  'synthetic-single',
  'synthetic-two-column',
  'synthetic-aime',
  'synthetic-solutions',
  'synthetic-defects',
  'synthetic-scanned',
] as const;

export interface TruthLine {
  page: number;
  x: number;
  y: number;
  kind: 'number' | 'text' | 'choices' | 'solution' | 'diagram';
  top?: number;
}

export interface Truth {
  source: string;
  title: string | null;
  description: string;
  n: number;
  format: 'mc5' | 'int';
  expected: { status: 'accepted' | 'partial' | 'failed'; warnings: string[]; has_solution_markers: boolean };
  problems: { n: number; number_in_text: boolean; choices: string[]; lines: TruthLine[] }[];
}

export function loadFixture(name: string): { layer: TextLayerFile; truth: Truth } {
  return {
    layer: JSON.parse(readFileSync(join(TEXTLAYER_DIR, `${name}.json`), 'utf8')) as TextLayerFile,
    truth: JSON.parse(readFileSync(join(TEXTLAYER_DIR, `${name}.truth.json`), 'utf8')) as Truth,
  };
}

export interface BoundaryCheck {
  /** Problems whose every line (and diagram) lies in its own crop and in no other. */
  correct: number[];
  wrong: { n: number; detail: string }[];
}

/**
 * A problem's boundaries are correct when each of its truth lines (baseline, and a diagram's top and
 * bottom edges) falls inside exactly one crop, its own. Problems whose number is not in the text
 * layer are skipped (they are expected to be missing).
 */
export function checkBoundaries(r: DetectResult, truth: Truth): BoundaryCheck {
  const out: BoundaryCheck = { correct: [], wrong: [] };
  for (const p of truth.problems) {
    if (!p.number_in_text) continue;
    let problem: string | null = null;
    for (const l of p.lines) {
      const ys = l.kind === 'diagram' ? [l.top ?? l.y, l.y] : [l.y];
      for (const y of ys) {
        const owners: number[] = [];
        r.crops.forEach((segs, i) => {
          if (segs?.some((s) => s.page === l.page && y >= s.y0 && y <= s.y1 && l.x >= s.x0 && l.x <= s.x1)) {
            owners.push(i + 1);
          }
        });
        if (!(owners.length === 1 && owners[0] === p.n) && !problem) {
          problem = `${l.kind} line on page ${l.page} at y=${y} is in crops [${owners.join(', ')}]`;
        }
      }
    }
    if (problem) out.wrong.push({ n: p.n, detail: problem });
    else out.correct.push(p.n);
  }
  return out;
}

export function warningKeys(r: DetectResult): string[] {
  return r.warnings.map((w) => `${w.code}:${w.n}`).sort();
}
