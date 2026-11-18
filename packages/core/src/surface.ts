// The ProblemSurface abstraction (§10.3) [R2-23]. Every runner is "a list of items × a surface per
// item × an answer control". surfaceFor is pure; AT-M1-16 tests it over tier × reading source × context.

import type { AttemptSource, ItemMeta, ReadingSource, TimingMode } from './types';

export type { AttemptSource, TimingMode } from './types';

export type SurfaceKind = 'rendered' | 'pdf_crop' | 'paper' | 'external_page';

export interface ProblemSurface {
  kind: SurfaceKind;
  /** rendered/pdf_crop → visible_active; paper → wall_clock | exam_total | none. */
  canTime: TimingMode;
  canHint: 'ladder' | 'technique' | 'none';
  /** Tier O inline; Tier B links after resolution. */
  canRevealSolution: 'inline' | 'links' | 'none';
  /** What an attempt on this surface logs. */
  source: AttemptSource;
  ref: { slug?: string; pdfSha256?: string; crop?: CropSegment[]; examUrl?: string };
}

/** A crop rectangle in PDF points (origin bottom left, §10.6.3). */
export interface CropSegment {
  page: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** The student's loaded PDF as far as surface choice needs it (§10.6.4 `pdf_files` metadata). */
export interface LoadedPdf {
  sha256: string;
  examId: string;
  /** Detected (or hand-drawn) crops by problem number; a missing entry means no crop yet. */
  crops: Partial<Record<number, CropSegment[]>>;
  /** Solution markers found in the text layer: attempts from this file are not clean (§10.6.3 step 8). */
  hasSolutionMarkers: boolean;
}

export interface SurfaceContext {
  readingSource: ReadingSource;
  pdf?: LoadedPdf;
  /** True inside an exam answer sheet; false for worksheet rows, review and single cards. */
  inSheet: boolean;
}

function hintMode(item: ItemMeta): ProblemSurface['canHint'] {
  if (item.tier === 'O') return 'ladder';
  return item.primaryTechnique ? 'technique' : 'none';
}

/** Look up the crop for an item if the loaded PDF is this item's exam and has a crop for it. */
function cropFor(item: ItemMeta, pdf: LoadedPdf | undefined): CropSegment[] | null {
  if (!pdf || item.examId === undefined || item.n === undefined || pdf.examId !== item.examId) return null;
  const crop = pdf.crops[item.n];
  return crop && crop.length > 0 ? crop : null;
}

/**
 * Choose the surface for an item.
 * - Tier O and M are shown on screen (`rendered`, `on_screen`, visible_active) whatever the reading source.
 *   Tier O has its own hint ladder; Tier O and M solutions are inline (Tier M carries our own solutions).
 * - Tier B depends on the reading source (§5.3):
 *   - `pdf` with a crop for this problem → `pdf_crop`, `pdf_viewer`, visible_active. Without a matching
 *     file or crop it falls back to `paper`.
 *   - `paper` → in a sheet `exam_sheet` with exam_total; otherwise a worksheet row with wall_clock
 *     (recorded only if the student taps *Start*; else `none`).
 *   - `web` → `external_page` linking the exam-level page, `web_pointer`; exam_total in a sheet, else none.
 *   Tier B hints are the technique hint when a human-confirmed primary technique exists; solutions are
 *   links after resolution, or none if the exam has no verified links.
 */
export function surfaceFor(item: ItemMeta, ctx: SurfaceContext): ProblemSurface {
  if (item.tier === 'O' || item.tier === 'M') {
    return {
      kind: 'rendered',
      canTime: 'visible_active',
      canHint: hintMode(item),
      canRevealSolution: 'inline',
      source: 'on_screen',
      ref: item.slug !== undefined ? { slug: item.slug } : {},
    };
  }

  const canHint = hintMode(item);
  const canRevealSolution = item.hasSolutionLinks === false ? 'none' : 'links';

  if (ctx.readingSource === 'pdf' && ctx.pdf) {
    const crop = cropFor(item, ctx.pdf);
    if (crop) {
      return {
        kind: 'pdf_crop',
        canTime: 'visible_active',
        canHint,
        canRevealSolution,
        source: 'pdf_viewer',
        ref: { pdfSha256: ctx.pdf.sha256, crop },
      };
    }
  }

  if (ctx.readingSource === 'web') {
    return {
      kind: 'external_page',
      canTime: ctx.inSheet ? 'exam_total' : 'none',
      canHint,
      canRevealSolution,
      source: 'web_pointer',
      ref: item.examUrl !== undefined ? { examUrl: item.examUrl } : {},
    };
  }

  return {
    kind: 'paper',
    canTime: ctx.inSheet ? 'exam_total' : 'wall_clock',
    canHint,
    canRevealSolution,
    source: ctx.inSheet ? 'exam_sheet' : 'worksheet',
    ref: {},
  };
}
