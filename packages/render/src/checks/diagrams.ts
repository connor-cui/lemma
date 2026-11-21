// Diagram checks: C06 asset integrity, C07 label sets, C14 accessibility, C19 label size,
// C20 light plate in dark theme (pixel check over a supplied screenshot).
//
// C20 is enforced by the web e2e over every published diagram page and plate (CONTRACTS round-A
// rule 5): the content gate cannot screenshot. Here C20 runs only on screenshots a record supplies
// (the bad fixture), and when none is supplied it emits no row: it never reports a pass it did not run.

import {
  ALT_MAX_CHARS,
  C19_MIN_PX,
  PHONE_CHOICE_COLUMN_PX,
  PHONE_COLUMN_PX,
  PLATE_CHROME_PX,
} from '../limits';
import { decodePng } from '../png';
import { isRasterMime, rasterBackground, rasterInfo } from '../raster';
import { inspectSvg, labelPxRendered, type SvgInfo, sameLabelSet, sniffMime } from '../svg';
import type { CheckResult, LoadedDiagram, TextRecord } from './types';
import { listResult, result, sha256Hex, summarize } from './util';

const decoder = new TextDecoder();

function svgText(d: LoadedDiagram): string | null {
  return d.display.bytes && d.meta.mime === 'image/svg+xml' ? decoder.decode(d.display.bytes) : null;
}

const infoCache = new WeakMap<Uint8Array, SvgInfo>();
function info(d: LoadedDiagram): SvgInfo | null {
  const text = svgText(d);
  if (text === null || !d.display.bytes) return null;
  const hit = infoCache.get(d.display.bytes);
  if (hit) return hit;
  const i = inspectSvg(text);
  infoCache.set(d.display.bytes, i);
  return i;
}

/** Figures compiled from another source have no <text> (dvisvgm draws glyphs as paths). */
function compiled(d: LoadedDiagram): boolean {
  return d.meta.source !== 'svg';
}

/** An imported raster figure (M2 Tier C): its labels are pixels, so their size can't be measured. */
function rasterFigure(d: LoadedDiagram): boolean {
  return isRasterMime(d.meta.mime);
}

/**
 * C06: the asset exists, its sha256 matches, the MIME sniff matches, and the dimensions match
 * (SVG root size, PNG IHDR). Warns when an SVG's viewBox aspect differs from its width/height by
 * more than 1% (the figure is letterboxed).
 */
export function c06(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const warns: string[] = [];
  for (const d of rec.diagrams) {
    const { meta } = d;
    if (!d.display.bytes) {
      problems.push(`diagram ${meta.n}: missing file ${meta.file}`);
      continue;
    }
    const sha = sha256Hex(d.display.bytes);
    if (sha !== meta.sha256)
      problems.push(`diagram ${meta.n}: sha256 ${sha.slice(0, 12)}… ≠ recorded ${meta.sha256.slice(0, 12)}…`);
    const mime = sniffMime(d.display.bytes);
    if (mime !== meta.mime) problems.push(`diagram ${meta.n}: sniffed ${mime}, recorded ${meta.mime}`);
    if (mime === 'image/svg+xml') {
      const i = inspectSvg(decoder.decode(d.display.bytes));
      if (!i.ok) problems.push(`diagram ${meta.n}: ${i.error}`);
      else if (i.width !== meta.width || i.height !== meta.height) {
        problems.push(
          `diagram ${meta.n}: SVG is ${i.width}×${i.height}, recorded ${meta.width}×${meta.height}`,
        );
      } else if (i.viewBox && i.width && i.height) {
        const a = i.width / i.height;
        const b = i.viewBox[2] / i.viewBox[3];
        if (Math.abs(a / b - 1) > 0.01)
          warns.push(
            `diagram ${meta.n}: viewBox aspect ${b.toFixed(3)} ≠ width/height ${a.toFixed(3)} (letterboxed)`,
          );
      }
    } else if (isRasterMime(mime)) {
      // Header-only size read (M2): AoPS PNGs are often palette images the C20 decoder can't open.
      const r = rasterInfo(d.display.bytes);
      const kind = mime.slice(6).toUpperCase();
      if (!r) problems.push(`diagram ${meta.n}: ${kind} header unreadable`);
      else if (r.width !== meta.width || r.height !== meta.height)
        problems.push(
          `diagram ${meta.n}: ${kind} is ${r.width}×${r.height}, recorded ${meta.width}×${meta.height}`,
        );
      else if (mime === 'image/png' && rasterBackground(d.display.bytes) === 'dark')
        warns.push(
          `diagram ${meta.n}: PNG has an opaque dark background (it shows as a dark box on the light plate)`,
        );
    }
    if (meta.derived_from) {
      if (!d.original?.bytes) problems.push(`diagram ${meta.n}: missing original ${meta.derived_from.file}`);
      else if (sha256Hex(d.original.bytes) !== meta.derived_from.sha256) {
        problems.push(`diagram ${meta.n}: original sha256 does not match`);
      }
    }
  }
  if (rec.diagrams.length === 0) return result(rec, 'C06', 'pass', 'no diagrams');
  if (problems.length > 0) return result(rec, 'C06', 'fail', summarize(problems));
  if (warns.length > 0) return listResult(rec, 'C06', 'warn', warns);
  return result(rec, 'C06', 'pass', `${rec.diagrams.length} asset(s) intact`);
}

/**
 * C07: label set of a derived or redrawn figure equals the original's (SVG to SVG: fail on mismatch).
 * Originals are compared with their declared `labels` list when one is given. Text a student can't
 * see (in defs, display none, invisible paint, …) fails: it would count as a label without being
 * one. Compiled figures (source other than svg) must declare `labels`, because dvisvgm output has
 * no <text> to compare (`labels: []` declares a figure with no labels).
 */
export function c07(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  let compared = 0;
  for (const d of rec.diagrams) {
    // Imported AoPS figures are originals kept byte for byte: there is nothing to compare against.
    if (compiled(d) && d.meta.source !== 'aops_image' && d.meta.labels === undefined)
      problems.push(
        `diagram ${d.meta.n}: ${d.meta.source} figure must declare its labels (no <text> to read)`,
      );
    const i = info(d);
    if (!i) continue;
    if (i.hiddenLabels.length > 0)
      problems.push(`diagram ${d.meta.n}: invisible text [${i.hiddenLabels.join(', ')}] in a display asset`);
    const labels = i.labels;
    // A compiled figure's glyphs are paths: its declared list stands in for the file's labels.
    const effective = compiled(d) && labels.length === 0 ? (d.meta.labels ?? []) : labels;
    if (d.meta.labels && effective === labels) {
      compared += 1;
      if (!sameLabelSet(labels, d.meta.labels)) {
        problems.push(
          `diagram ${d.meta.n}: SVG labels [${labels.join(', ')}] ≠ declared [${d.meta.labels.join(', ')}]`,
        );
      }
    }
    if (d.meta.method !== 'original') {
      if (!d.meta.derived_from) {
        problems.push(`diagram ${d.meta.n}: ${d.meta.method} asset has no derived_from original`);
        continue;
      }
      if (!d.original?.bytes) continue; // C06 reports the missing original
      const orig = inspectSvg(decoder.decode(d.original.bytes));
      if (!orig.ok) continue; // raster originals are Tier M scope (OCR, warn)
      if (orig.labels.length === 0 && effective.length === 0) {
        // Two figures with no readable labels: "label sets match" would claim a comparison that
        // never happened (DIA-A-08). Path-only originals need a human label review instead.
        problems.push(`diagram ${d.meta.n}: neither figure has readable labels to compare`);
        continue;
      }
      compared += 1;
      if (!sameLabelSet(effective, orig.labels)) {
        const missing = orig.labels.filter((l) => !effective.includes(l));
        const extra = effective.filter((l) => !orig.labels.includes(l));
        problems.push(
          `diagram ${d.meta.n}: label set differs from original (missing [${missing.join(', ')}], extra [${extra.join(', ')}])`,
        );
      }
    }
  }
  if (problems.length > 0) return result(rec, 'C07', 'fail', summarize(problems));
  return result(rec, 'C07', 'pass', compared > 0 ? `${compared} label set(s) match` : 'nothing to compare');
}

const NTS_PREFIX = /^figure not drawn to scale\b/i;

/**
 * C14: alt text present and reviewed; long description when > 3 labels; not_to_scale reviewed with
 * an evidence note (DIA-B-07) and
 * stated first. Warns when alt text exceeds the NCAM "brief" ceiling (move detail to long_desc).
 */
export function c14(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const warns: string[] = [];
  // Tier C (M2): the alt text is the AoPS page's own (or "Figure k for problem n"), and nobody
  // reviews thousands of imported figures; alt presence and the not-to-scale prefix still fail.
  const tierC = rec.kind === 'tier_c';
  for (const d of rec.diagrams) {
    const { meta } = d;
    const alt = meta.alt.trim();
    if (alt.length < 10) problems.push(`diagram ${meta.n}: alt text missing or too short`);
    if (alt.length > ALT_MAX_CHARS)
      warns.push(
        `diagram ${meta.n}: alt text is ${alt.length} characters (> ${ALT_MAX_CHARS}); move detail to long_desc`,
      );
    if (!meta.alt_reviewed_by && !tierC)
      problems.push(`diagram ${meta.n}: alt text not reviewed (alt_reviewed_by)`);
    const nLabels = meta.labels?.length ?? info(d)?.labels.length ?? 0;
    if (nLabels > 3 && meta.long_desc.filter((l) => l.trim().length > 0).length === 0) {
      if (tierC) warns.push(`diagram ${meta.n}: ${nLabels} labels but no long description`);
      else problems.push(`diagram ${meta.n}: ${nLabels} labels but no long description`);
    }
    if (!meta.not_to_scale_reviewed) {
      if (!tierC) problems.push(`diagram ${meta.n}: not_to_scale flag not reviewed`);
    }
    // §6.7: the reviewed flag carries an evidence note, for either value (DIA-B-07).
    else if ((meta.not_to_scale_evidence ?? '').trim().length < 10)
      problems.push(
        `diagram ${meta.n}: not_to_scale reviewed without an evidence note (not_to_scale_evidence)`,
      );
    if (meta.not_to_scale && !NTS_PREFIX.test(alt)) {
      problems.push(`diagram ${meta.n}: not to scale, but the alt text does not say so first`);
    }
  }
  if (rec.diagrams.length === 0) return result(rec, 'C14', 'pass', 'no diagrams');
  if (problems.length > 0) return result(rec, 'C14', 'fail', summarize(problems));
  if (warns.length > 0) return listResult(rec, 'C14', 'warn', warns);
  return result(rec, 'C14', 'pass', 'alt text and long descriptions present');
}

export interface LabelMetrics {
  /** Natural width in CSS px. */
  naturalWidthPx: number | null;
  /** Smallest label at natural size in CSS px. */
  labelPxNatural: number | null;
  /** Smallest label as rendered at the phone column (C19 formula), or null. */
  pxPhone: number | null;
  /** The figure has no labels at all (nothing for C19 to measure). */
  noLabels: boolean;
  /** Why the size is unknown or untrustworthy (C19 warns on any). */
  problems: string[];
}

const PT_TO_PX = 96 / 72;

/**
 * Build metadata for C19. For `source: svg` the SVG is measured (transforms, tspans, nested
 * viewports; see svg.ts) and recorded values, when present, must agree with it within 2%. For
 * compiled figures the SVG has no <text>, so the recorded `label_pt_min` is required.
 */
export function labelMetrics(d: LoadedDiagram): LabelMetrics {
  const problems: string[] = [];
  const recW = d.meta.natural_width_pt !== undefined ? d.meta.natural_width_pt * PT_TO_PX : null;
  const recL = d.meta.label_pt_min !== undefined ? d.meta.label_pt_min * PT_TO_PX : null;
  const i = info(d);
  const naturalWidthPx = i?.width ?? recW ?? (rasterFigure(d) ? d.meta.width : null);
  const near = (a: number, b: number) => Math.abs(a / b - 1) <= 0.02;
  let labelPxNatural: number | null = null;
  let noLabels = false;
  if (i && i.labels.length > 0) {
    if (i.unmeasurable.length > 0) problems.push(`unmeasurable label size (${i.unmeasurable.join('; ')})`);
    labelPxNatural = i.labelPxMin;
    if (recL !== null && labelPxNatural !== null && !near(recL, labelPxNatural))
      problems.push(
        `recorded label_pt_min ${d.meta.label_pt_min} ≠ measured ${(labelPxNatural * 0.75).toFixed(2)} pt`,
      );
  } else if (recL !== null) {
    labelPxNatural = recL;
  } else if (compiled(d) || !i) {
    if (d.meta.labels?.length === 0) noLabels = true;
    else if (rasterFigure(d))
      problems.push('unmeasurable label size (raster figure: labels are pixels; offer "Tap to enlarge")');
    else problems.push('unmeasurable label size (no label_pt_min for a figure without <text>)');
  } else {
    noLabels = true;
  }
  if (recW !== null && i?.width != null && !near(recW, i.width))
    problems.push(
      `recorded natural_width_pt ${d.meta.natural_width_pt} ≠ measured ${(i.width * 0.75).toFixed(2)} pt`,
    );
  if (!noLabels && naturalWidthPx === null) problems.push('unmeasurable label size (natural width unknown)');
  const pxPhone =
    labelPxNatural !== null && naturalWidthPx !== null && naturalWidthPx > 0
      ? labelPxRendered(labelPxNatural, naturalWidthPx, phoneColumnFor(d))
      : null;
  return { naturalWidthPx, labelPxNatural, pxPhone, noLabels, problems };
}

/** The phone column a diagram renders in: choice figures sit in the 2-up grid (layout spec §2). */
export function phoneColumnFor(d: LoadedDiagram): number {
  return d.meta.role.startsWith('choice_') ? PHONE_CHOICE_COLUMN_PX : PHONE_COLUMN_PX;
}

/** C19 warnings for one diagram (empty = fine). The build sets tap_to_enlarge from this. */
export function c19Warnings(d: LoadedDiagram): string[] {
  const m = labelMetrics(d);
  if (m.noLabels) return [];
  const out = m.problems.map((p) => `diagram ${d.meta.n}: ${p}`);
  if (out.length === 0 && m.pxPhone === null) out.push(`diagram ${d.meta.n}: unmeasurable label size`);
  if (m.pxPhone !== null && m.pxPhone < C19_MIN_PX) {
    out.push(
      `diagram ${d.meta.n}: smallest label ${m.pxPhone.toFixed(1)} px at the ${phoneColumnFor(d)} px column (< ${C19_MIN_PX}); needs a narrow variant or "Tap to enlarge"`,
    );
  }
  return out;
}

/**
 * C19 (warn): smallest label ≥ 11 CSS px at the 343 px phone column. Rendered size =
 * label_px_natural × min(325 / W, 2), W = natural width in CSS px, 325 = 343 − 18 px plate chrome
 * (CONTRACTS round-A rule 3; supersedes the §6.5 rule 3 formula). A `narrow` variant is measured
 * against its own width like any other asset. Anything unmeasurable warns (fail closed).
 */
export function c19(rec: TextRecord): CheckResult {
  const warns: string[] = [];
  let measured = 0;
  for (const d of rec.diagrams) {
    if (!labelMetrics(d).noLabels) measured += 1;
    warns.push(...c19Warnings(d));
  }
  if (warns.length > 0) return listResult(rec, 'C19', 'warn', warns);
  return result(
    rec,
    'C19',
    'pass',
    measured > 0
      ? `labels ≥ ${C19_MIN_PX} px at ${PHONE_COLUMN_PX} px (image ${PHONE_COLUMN_PX - PLATE_CHROME_PX} px)`
      : 'no labelled diagrams',
  );
}

export const PLATE_RGB: readonly [number, number, number] = [0xfb, 0xfa, 0xf7];

export interface PlateRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface C20Options {
  /** Screenshot device pixel ratio; plateRect is in CSS px. Default 1. */
  devicePixelRatio?: number;
  /** Per-channel tolerance. Default 6. */
  tolerance?: number;
  record?: string;
}

/**
 * C20: in a dark-theme screenshot the diagram sits on the light plate. Samples the plate just
 * inside its 1 px border at all four corners (inset 3 CSS px, within the 8 px padding) and
 * requires --plate #FBFAF7 within tolerance. Exposed for the web worker's Playwright test.
 */
export function runC20(png: Uint8Array, plateRect: PlateRect, opts: C20Options = {}): CheckResult {
  const record = opts.record ?? 'screenshot';
  const dpr = opts.devicePixelRatio ?? 1;
  const tol = opts.tolerance ?? 6;
  let img: ReturnType<typeof decodePng>;
  try {
    img = decodePng(png);
  } catch (e) {
    return result(record, 'C20', 'fail', `screenshot is not a readable PNG: ${(e as Error).message}`);
  }
  const { x, y, width, height } = plateRect;
  const inset = 3;
  const points: [string, number, number][] = [
    ['top-left', x + inset, y + inset],
    ['top-right', x + width - 1 - inset, y + inset],
    ['bottom-left', x + inset, y + height - 1 - inset],
    ['bottom-right', x + width - 1 - inset, y + height - 1 - inset],
  ];
  const bad: string[] = [];
  for (const [name, cx, cy] of points) {
    const px = Math.round(cx * dpr);
    const py = Math.round(cy * dpr);
    if (px < 0 || py < 0 || px >= img.width || py >= img.height) {
      bad.push(`${name} corner outside the screenshot`);
      continue;
    }
    const i = (py * img.width + px) * 4;
    const rgb = [img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0];
    if (rgb.some((v, k) => Math.abs(v - (PLATE_RGB[k] ?? 0)) > tol)) {
      bad.push(`${name} corner is #${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`);
    }
  }
  return bad.length === 0
    ? result(record, 'C20', 'pass', 'plate corners show --plate #FBFAF7')
    : result(record, 'C20', 'fail', `plate not light: ${bad.join('; ')}`);
}

/** C20 over the record's supplied dark-theme screenshots; null when none were supplied (not run). */
export function c20(rec: TextRecord): CheckResult | null {
  const dark = rec.screenshots.filter((s) => s.meta.theme === 'dark');
  if (dark.length === 0) return null;
  const problems: string[] = [];
  for (const s of dark) {
    if (!s.file.bytes) {
      problems.push(`diagram ${s.meta.diagram_n}: screenshot ${s.meta.file} missing`);
      continue;
    }
    const r = runC20(s.file.bytes, s.meta.plate_rect, { record: rec.id });
    if (r.result !== 'pass') problems.push(`diagram ${s.meta.diagram_n}: ${r.message}`);
  }
  return problems.length === 0
    ? result(rec, 'C20', 'pass', `${dark.length} dark screenshot(s) show the light plate`)
    : result(rec, 'C20', 'fail', summarize(problems));
}

/**
 * C20, figure part (DIA-A-13): the figure itself must look the same in both themes. Compares the
 * image box pixel by pixel between a light-theme and a dark-theme screenshot (same layout, same
 * DPR). Catches inversion, filters, blend modes and an opaque dark figure background, which the
 * plate-corner sample cannot see. For the web e2e; `imageRect` is in CSS px.
 */
export function runC20Figure(
  lightPng: Uint8Array,
  darkPng: Uint8Array,
  imageRect: PlateRect,
  opts: C20Options & { maxDifferentFraction?: number } = {},
): CheckResult {
  const record = opts.record ?? 'screenshot';
  const dpr = opts.devicePixelRatio ?? 1;
  const tol = opts.tolerance ?? 6;
  const maxFrac = opts.maxDifferentFraction ?? 0.001;
  let light: ReturnType<typeof decodePng>;
  let dark: ReturnType<typeof decodePng>;
  try {
    light = decodePng(lightPng);
    dark = decodePng(darkPng);
  } catch (e) {
    return result(record, 'C20', 'fail', `screenshot is not a readable PNG: ${(e as Error).message}`);
  }
  const x0 = Math.ceil(imageRect.x * dpr);
  const y0 = Math.ceil(imageRect.y * dpr);
  const x1 = Math.floor((imageRect.x + imageRect.width) * dpr);
  const y1 = Math.floor((imageRect.y + imageRect.height) * dpr);
  for (const img of [light, dark]) {
    if (x0 < 0 || y0 < 0 || x1 > img.width || y1 > img.height || x1 <= x0 || y1 <= y0)
      return result(record, 'C20', 'fail', 'image box outside the screenshot');
  }
  let diff = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const il = (y * light.width + x) * 4;
      const id = (y * dark.width + x) * 4;
      for (let k = 0; k < 3; k++) {
        if (Math.abs((light.data[il + k] ?? 0) - (dark.data[id + k] ?? 0)) > tol) {
          diff += 1;
          break;
        }
      }
    }
  }
  const frac = diff / ((x1 - x0) * (y1 - y0));
  return frac <= maxFrac
    ? result(record, 'C20', 'pass', 'figure pixels identical in light and dark themes')
    : result(record, 'C20', 'fail', `figure differs between themes in ${(frac * 100).toFixed(2)}% of pixels`);
}
