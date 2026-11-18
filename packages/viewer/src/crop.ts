/**
 * Renders detected crops to canvas through pdf.js viewports (§10.6.4). Crops render at
 * `devicePixelRatio` scale through a viewport transform with an offset; the text layer can be
 * rendered on top so selection and browser zoom work.
 */
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { PdfjsLib } from './load';
import type { CropSegment } from './types';

export interface CropGeometry {
  /** CSS pixel size of the crop at `scale`. */
  cssWidth: number;
  cssHeight: number;
  /** pdf.js `getViewport` parameters that put the crop's top-left corner at the canvas origin. */
  viewport: { scale: number; offsetX: number; offsetY: number };
}

/**
 * Pure geometry, unit-tested. For an unrotated page whose view box is `[vx0, vy0, vx1, vy1]`, pdf.js
 * maps PDF point (x, y) to canvas (s·(x − vx0) + offsetX, s·(vy1 − y) + offsetY). Putting
 * (seg.x0, seg.y1) at (0, 0) gives offsetX = −s·(seg.x0 − vx0) and offsetY = −s·(vy1 − seg.y1).
 */
export function cropGeometry(
  seg: CropSegment,
  view: readonly [number, number, number, number] | readonly number[],
  scale: number,
): CropGeometry {
  const [vx0 = 0, vy0 = 0, vx1 = 0, vy1 = 0] = view;
  const x0 = Math.max(seg.x0, vx0);
  const x1 = Math.min(seg.x1, vx1);
  const y0 = Math.max(seg.y0, vy0);
  const y1 = Math.min(seg.y1, vy1);
  return {
    cssWidth: Math.max(1, (x1 - x0) * scale),
    cssHeight: Math.max(1, (y1 - y0) * scale),
    viewport: { scale, offsetX: -scale * (x0 - vx0), offsetY: -scale * (vy1 - y1) },
  };
}

export interface RenderCropOptions {
  /** CSS pixels per PDF point; 1.5 ≈ a 612 pt page at 918 px wide. */
  scale?: number;
  /** Defaults to `window.devicePixelRatio`. */
  dpr?: number;
  /** Render the selectable text layer over the canvas. Needs the loaded pdf.js module. */
  textLayer?: { lib: PdfjsLib };
}

/** Renders one segment into a new `<div>` holding a canvas (and optionally a text layer). */
export async function renderSegment(
  page: PDFPageProxy,
  seg: CropSegment,
  opts: RenderCropOptions = {},
): Promise<HTMLDivElement> {
  const scale = opts.scale ?? 1.5;
  const dpr = opts.dpr ?? globalThis.devicePixelRatio ?? 1;
  const g = cropGeometry(seg, page.view, scale);
  const wrap = document.createElement('div');
  wrap.className = 'crop-segment';
  wrap.style.position = 'relative';
  wrap.style.width = `${g.cssWidth}px`;
  wrap.style.height = `${g.cssHeight}px`;

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(g.cssWidth * dpr);
  canvas.height = Math.ceil(g.cssHeight * dpr);
  canvas.style.width = `${g.cssWidth}px`;
  canvas.style.height = `${g.cssHeight}px`;
  wrap.append(canvas);

  const viewport = page.getViewport({
    scale: scale * dpr,
    offsetX: g.viewport.offsetX * dpr,
    offsetY: g.viewport.offsetY * dpr,
  });
  // annotationMode 0 = AnnotationMode.DISABLE: no forms, links or scripted widgets.
  await page.render({ canvas, viewport, annotationMode: 0 }).promise;

  if (opts.textLayer) {
    const layer = document.createElement('div');
    layer.className = 'textLayer';
    Object.assign(layer.style, { position: 'absolute', inset: '0', overflow: 'hidden', lineHeight: '1' });
    layer.style.setProperty('--scale-factor', String(scale));
    wrap.append(layer);
    const cssViewport = page.getViewport({ scale, offsetX: g.viewport.offsetX, offsetY: g.viewport.offsetY });
    const tl = new opts.textLayer.lib.TextLayer({
      textContentSource: page.streamTextContent(),
      container: layer,
      viewport: cssViewport,
    });
    await tl.render();
  }
  return wrap;
}

/** Renders every segment of one problem's crop, stacked in reading order. */
export async function renderCrop(
  doc: PDFDocumentProxy,
  segments: readonly CropSegment[],
  opts: RenderCropOptions = {},
): Promise<HTMLDivElement> {
  const box = document.createElement('div');
  box.className = 'crop';
  for (const seg of segments) {
    const page = await doc.getPage(seg.page);
    box.append(await renderSegment(page, seg, opts));
  }
  return box;
}
