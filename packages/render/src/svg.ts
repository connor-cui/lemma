// SVG inspection for C06 (MIME sniff, dimensions), C07 (label sets), C10 (hidden metadata text) and
// C19 (label size).
//
// Label size (DIA-A-03): every glyph's size is its inherited computed font-size times the smallest
// singular value of the full current transformation matrix: the root viewBox fit (including
// preserveAspectRatio meet/slice/none), every ancestor `transform`, and nested <svg> viewports.
// font-size is read from the innermost text-bearing element (text, tspan, textPath) and resolves
// absolute units, user units, `%` and `em` against the parent. Anything that cannot be resolved
// (ex, keywords, calc, CSS in <style> or style="", a relative root size, an unparsable transform)
// makes the measurement "unmeasurable": C19 then warns instead of passing (fail closed).
//
// Visibility (DIA-A-11): <text> inside defs/symbol/clipPath/mask/pattern/marker, or with
// display="none", visibility="hidden", opacity="0", font-size 0, or no visible paint (fill none or
// near-white on the light plate and no visible stroke), is never seen by a student. It is reported in
// `hiddenLabels`, not `labels`.

import { MAX_UPSCALE, PHONE_COLUMN_PX, PLATE_CHROME_PX } from './limits';
import { getWindow } from './sanitize';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface SvgInfo {
  ok: boolean;
  error?: string;
  /** Natural size in CSS px, from the root width/height attributes. */
  width: number | null;
  height: number | null;
  viewBox: [number, number, number, number] | null;
  /** Text content of every visible <text> element (trimmed, whitespace collapsed, NFC). */
  labels: string[];
  /** Text a student never sees (inside defs/clipPath/…, display none, invisible paint, …). */
  hiddenLabels: string[];
  /** Natural width in pt (width px × 0.75). */
  naturalWidthPt: number | null;
  /** Smallest visible label in CSS px at natural size; null when there are none or it is unmeasurable. */
  labelPxMin: number | null;
  /** Smallest visible label in pt at natural size (labelPxMin × 0.75). */
  labelPtMin: number | null;
  /** Why the label size could not be resolved (empty when it could). */
  unmeasurable: string[];
}

const LEADING_NOISE = /^(\s+|<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^[>]*(\[[\s\S]*?\])?\s*>)/i;

/** Sniffs whether bytes are an SVG document (not just by file extension). */
export function sniffSvg(bytes: Uint8Array): boolean {
  let head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 4096)).replace(/^﻿/, '');
  // Strip any number of leading whitespace runs, XML declarations, comments and DOCTYPEs
  // (including one with an internal subset) before looking for the root element.
  for (let i = 0; i < 64; i++) {
    const m = LEADING_NOISE.exec(head);
    if (!m) break;
    head = head.slice(m[0].length);
  }
  return /^<svg[\s>]/.test(head);
}

export function sniffMime(bytes: Uint8Array): string {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 6 && /^GIF8[79]a$/.test(String.fromCharCode(...bytes.subarray(0, 6))))
    return 'image/gif';
  if (sniffSvg(bytes)) return 'image/svg+xml';
  return 'application/octet-stream';
}

/** CSS px per absolute unit ('' = user units = px). */
const PX_PER_UNIT: Readonly<Record<string, number>> = {
  '': 1,
  px: 1,
  pt: 96 / 72,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  q: 96 / 101.6,
};

interface Length {
  value: number;
  unit: string;
}

function parseLength(v: string | null): Length | null {
  if (v === null) return null;
  const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)\s*$/i.exec(v);
  if (!m) return null;
  return { value: Number(m[1]), unit: (m[2] ?? '').toLowerCase() };
}

/** Absolute length in px, or null for relative / unknown units. */
function absPx(len: Length | null): number | null {
  if (!len) return null;
  const k = PX_PER_UNIT[len.unit];
  return k === undefined ? null : len.value * k;
}

/** Linear part of a 2-D transform, column-vector convention: [a c; b d] stored as [a, b, c, d]. */
type Lin = readonly [number, number, number, number];
const IDENTITY: Lin = [1, 0, 0, 1];

function mul(m: Lin, n: Lin): Lin {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
  ];
}

/** Smallest singular value: the most a glyph can shrink under this transform. */
export function minScale(m: Lin): number {
  const [a, b, c, d] = m;
  const s = a * a + b * b + c * c + d * d;
  const det = a * d - b * c;
  const disc = Math.sqrt(Math.max(0, s * s - 4 * det * det));
  return Math.sqrt(Math.max(0, (s - disc) / 2));
}

/** Parses an SVG `transform` list into its linear part; null when it cannot be parsed. */
export function parseTransform(v: string): Lin | null {
  let m: Lin = IDENTITY;
  const rest = v.trim();
  if (rest === '') return m;
  const re = /\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)\s*,?/gy;
  let consumed = 0;
  for (let hit = re.exec(rest); hit; hit = re.exec(rest)) {
    consumed = re.lastIndex;
    const args = (hit[2] ?? '')
      .trim()
      .split(/[\s,]+/)
      .filter((x) => x.length > 0)
      .map(Number);
    if (args.some((x) => !Number.isFinite(x))) return null;
    const rad = ((args[0] ?? 0) * Math.PI) / 180;
    let t: Lin;
    switch (hit[1]) {
      case 'matrix':
        if (args.length !== 6) return null;
        t = [args[0] as number, args[1] as number, args[2] as number, args[3] as number];
        break;
      case 'translate':
        if (args.length < 1 || args.length > 2) return null;
        t = IDENTITY;
        break;
      case 'scale':
        if (args.length < 1 || args.length > 2) return null;
        t = [args[0] as number, 0, 0, (args[1] ?? args[0]) as number];
        break;
      case 'rotate':
        if (args.length !== 1 && args.length !== 3) return null;
        t = [Math.cos(rad), Math.sin(rad), -Math.sin(rad), Math.cos(rad)];
        break;
      case 'skewX':
        if (args.length !== 1) return null;
        t = [1, 0, Math.tan(rad), 1];
        break;
      default:
        if (args.length !== 1) return null;
        t = [1, Math.tan(rad), 0, 1];
    }
    m = mul(m, t);
  }
  return consumed === rest.length ? m : null;
}

function parseViewBox(v: string | null): [number, number, number, number] | null {
  if (!v) return null;
  const nums = v
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (nums.length === 4 && nums.every((n) => Number.isFinite(n)) && (nums[2] ?? 0) > 0 && (nums[3] ?? 0) > 0)
    return nums as [number, number, number, number];
  return null;
}

/** viewBox → viewport fit, honouring preserveAspectRatio (meet: min, slice: max, none: per axis). */
function viewBoxFit(w: number, h: number, vb: [number, number, number, number], par: string | null): Lin {
  const sx = w / vb[2];
  const sy = h / vb[3];
  const p = (par ?? '').trim().split(/\s+/);
  if (p[0] === 'none') return [sx, 0, 0, sy];
  const s = p[1] === 'slice' ? Math.max(sx, sy) : Math.min(sx, sy);
  return [s, 0, 0, s];
}

/** Elements whose content is never rendered directly. */
const NEVER_RENDERED = new Set(['defs', 'symbol', 'clippath', 'mask', 'pattern', 'marker']);
/** Elements whose text is metadata, not a label. */
const METADATA = new Set(['title', 'desc', 'metadata']);
const TEXT_CHILDREN = new Set(['tspan', 'textpath', 'a']);

interface Ctx {
  m: Lin;
  /** Viewport size in current user units (for % lengths on nested <svg>). */
  vw: number;
  vh: number;
  /** Inherited computed font-size in user units; null = unresolvable. */
  fontSize: number | null;
  hidden: boolean;
  visibility: string;
  fill: string;
  stroke: string;
  fillOpacity: number;
  /** Full affine map to the root's user space (for the off-canvas test; DIA-B-08). */
  aff: Aff;
  /** Inside a nested <svg>: the anchor position is not checked against the root canvas. */
  nested: boolean;
  /** The element or an ancestor carries clip-path or mask: it may be cut away (fail closed). */
  clipped: boolean;
}

/** Affine map x' = a·x + c·y + e, y' = b·x + d·y + f, stored as [a, b, c, d, e, f]. */
type Aff = readonly [number, number, number, number, number, number];
const AFF_IDENTITY: Aff = [1, 0, 0, 1, 0, 0];

function affMul(m: Aff, n: Aff): Aff {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

/** Full affine form of an SVG transform list (translation included); null when unparsable. */
function parseAffine(v: string): Aff | null {
  let m: Aff = AFF_IDENTITY;
  const rest = v.trim();
  if (rest === '') return m;
  const re = /\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)\s*,?/gy;
  let consumed = 0;
  for (let hit = re.exec(rest); hit; hit = re.exec(rest)) {
    consumed = re.lastIndex;
    const a = (hit[2] ?? '')
      .trim()
      .split(/[\s,]+/)
      .filter((x) => x.length > 0)
      .map(Number);
    if (a.some((x) => !Number.isFinite(x))) return null;
    const n = (i: number) => a[i] ?? 0;
    const rad = (n(0) * Math.PI) / 180;
    let t: Aff;
    switch (hit[1]) {
      case 'matrix':
        if (a.length !== 6) return null;
        t = [n(0), n(1), n(2), n(3), n(4), n(5)];
        break;
      case 'translate':
        t = [1, 0, 0, 1, n(0), n(1)];
        break;
      case 'scale':
        t = [n(0), 0, 0, a[1] ?? n(0), 0, 0];
        break;
      case 'rotate': {
        const r: Aff = [Math.cos(rad), Math.sin(rad), -Math.sin(rad), Math.cos(rad), 0, 0];
        t = a.length === 3 ? affMul(affMul([1, 0, 0, 1, n(1), n(2)], r), [1, 0, 0, 1, -n(1), -n(2)]) : r;
        break;
      }
      case 'skewX':
        t = [1, 0, Math.tan(rad), 1, 0, 0];
        break;
      default:
        t = [1, Math.tan(rad), 0, 1, 0, 0];
    }
    m = affMul(m, t);
  }
  return consumed === rest.length ? m : null;
}

/** First coordinate of an x/y attribute in user units; null when it cannot be resolved. */
function firstCoord(v: string | null, of: number): number | null {
  if (v === null) return 0;
  const first = v.trim().split(/[\s,]+/)[0] ?? '';
  const len = parseLength(first);
  if (!len) return null;
  if (len.unit === '%') return (of * len.value) / 100;
  return absPx(len);
}

/** Attributes that change glyph width or spacing in ways the size measurement cannot see. */
const SPACING_ATTRS = ['textLength', 'lengthAdjust', 'letter-spacing', 'word-spacing'];

function lowerName(el: Element): string {
  return el.localName.toLowerCase();
}

/** Resolves a font-size attribute against the parent's computed size. */
function resolveFontSize(v: string, parent: number | null, reasons: string[]): number | null {
  const len = parseLength(v);
  if (!len) {
    reasons.push(`font-size "${v}" is not a length`);
    return null;
  }
  const abs = absPx(len);
  if (abs !== null) return abs;
  if (len.unit === '%' || len.unit === 'em') {
    if (parent === null) return null;
    return len.unit === '%' ? (parent * len.value) / 100 : parent * len.value;
  }
  reasons.push(`font-size unit "${len.unit}" cannot be resolved`);
  return null;
}

function rgbOf(paint: string): [number, number, number] | null {
  const p = paint.trim().toLowerCase();
  if (p === 'white') return [255, 255, 255];
  let m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(p);
  if (m) return [m[1], m[2], m[3]].map((x) => Number.parseInt(`${x}${x}`, 16)) as [number, number, number];
  m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(p);
  if (m) return [m[1], m[2], m[3]].map((x) => Number.parseInt(x as string, 16)) as [number, number, number];
  m = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(p);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

/** Paint that does not show on the light plate (#FBFAF7): none, transparent, or near-white. */
function invisiblePaint(paint: string): boolean {
  const p = paint.trim().toLowerCase();
  if (p === 'none' || p === 'transparent') return true;
  const rgb = rgbOf(p);
  return rgb?.every((c) => c >= 240) ?? false;
}

function labelText(el: Element): string {
  return (el.textContent ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** Text of <title>, <desc> and <metadata> anywhere in the SVG (public at /d/<sha>.svg; C10). */
export function svgHiddenText(text: string): string[] {
  const w = getWindow();
  const doc = new w.DOMParser().parseFromString(text.replace(/^﻿/, ''), 'image/svg+xml');
  if (doc.getElementsByTagName('parsererror').length > 0) return [];
  const out: string[] = [];
  for (const el of Array.from(doc.getElementsByTagName('*'))) {
    if (METADATA.has(lowerName(el))) {
      const t = labelText(el);
      if (t.length > 0) out.push(t);
    }
  }
  return out;
}

export function inspectSvg(text: string): SvgInfo {
  const empty: SvgInfo = {
    ok: false,
    width: null,
    height: null,
    viewBox: null,
    labels: [],
    hiddenLabels: [],
    naturalWidthPt: null,
    labelPxMin: null,
    labelPtMin: null,
    unmeasurable: [],
  };
  const w = getWindow();
  const doc = new w.DOMParser().parseFromString(text.replace(/^﻿/, ''), 'image/svg+xml');
  if (doc.getElementsByTagName('parsererror').length > 0) return { ...empty, error: 'not well-formed XML' };
  const root = doc.documentElement;
  if (root?.localName !== 'svg') return { ...empty, error: 'root element is not <svg>' };
  const reasons: string[] = [];
  const width = absPx(parseLength(root.getAttribute('width')));
  const height = absPx(parseLength(root.getAttribute('height')));
  if (width === null) reasons.push('root width is missing or relative');
  const viewBox = parseViewBox(root.getAttribute('viewBox'));
  if (root.getAttribute('viewBox') !== null && viewBox === null) reasons.push('viewBox cannot be parsed');
  if (doc.getElementsByTagNameNS(SVG_NS, 'style').length > 0)
    reasons.push('<style> element (CSS can change font sizes)');

  let rootM: Lin = IDENTITY;
  let vw = width ?? 0;
  let vh = height ?? width ?? 0;
  if (viewBox && width !== null) {
    rootM = viewBoxFit(
      width,
      height ?? (width * viewBox[3]) / viewBox[2],
      viewBox,
      root.getAttribute('preserveAspectRatio'),
    );
    vw = viewBox[2];
    vh = viewBox[3];
  }

  const labels: string[] = [];
  const hiddenLabels: string[] = [];
  let minPx: number | null = null;

  const derive = (el: Element, parent: Ctx, isRoot: boolean): Ctx => {
    const ctx: Ctx = { ...parent };
    const name = lowerName(el);
    if (el.hasAttribute('style')) reasons.push(`style attribute on <${el.localName}>`);
    if (!isRoot && name === 'svg') {
      // Nested viewport: width/height default to 100% of the parent viewport.
      const resolve = (attr: string, of: number): number | null => {
        const len = parseLength(el.getAttribute(attr) ?? '100%');
        if (!len) return null;
        if (len.unit === '%') return (of * len.value) / 100;
        return absPx(len);
      };
      const nw = resolve('width', parent.vw);
      const nh = resolve('height', parent.vh);
      const vb = parseViewBox(el.getAttribute('viewBox'));
      if (vb) {
        if (nw === null || nh === null) reasons.push('nested <svg> size cannot be resolved');
        else ctx.m = mul(ctx.m, viewBoxFit(nw, nh, vb, el.getAttribute('preserveAspectRatio')));
        ctx.vw = vb[2];
        ctx.vh = vb[3];
      } else if (nw !== null && nh !== null) {
        ctx.vw = nw;
        ctx.vh = nh;
      }
    }
    if (!isRoot && name === 'svg') ctx.nested = true;
    const tf = el.getAttribute('transform');
    if (tf !== null) {
      const t = parseTransform(tf);
      if (t === null) reasons.push(`transform "${tf.slice(0, 40)}" cannot be parsed`);
      else ctx.m = mul(ctx.m, t);
      const a = parseAffine(tf);
      if (a !== null) ctx.aff = affMul(ctx.aff, a);
    }
    if (el.hasAttribute('clip-path') || el.hasAttribute('mask')) ctx.clipped = true;
    for (const attr of SPACING_ATTRS)
      if (el.hasAttribute(attr))
        reasons.push(`${attr} on <${el.localName}> (squeezed or overlapping glyphs cannot be measured)`);
    const fs = el.getAttribute('font-size');
    if (fs !== null) ctx.fontSize = resolveFontSize(fs, parent.fontSize, reasons);
    if (el.getAttribute('display')?.trim() === 'none') ctx.hidden = true;
    const op = el.getAttribute('opacity');
    if (op !== null && Number(op) <= 0) ctx.hidden = true;
    const vis = el.getAttribute('visibility');
    if (vis !== null) ctx.visibility = vis.trim();
    const fill = el.getAttribute('fill');
    if (fill !== null) ctx.fill = fill;
    const stroke = el.getAttribute('stroke');
    if (stroke !== null) ctx.stroke = stroke;
    const fo = el.getAttribute('fill-opacity');
    if (fo !== null) ctx.fillOpacity = Number(fo);
    return ctx;
  };

  const invisible = (c: Ctx): boolean =>
    c.hidden ||
    c.clipped ||
    c.visibility === 'hidden' ||
    c.visibility === 'collapse' ||
    c.fontSize === 0 ||
    ((invisiblePaint(c.fill) || c.fillOpacity <= 0) && invisiblePaint(c.stroke));

  /** Sizes (user units × scale) of every non-empty text run inside a <text>; hidden runs excluded. */
  const textRuns = (el: Element, c: Ctx, out: { px: number | null }[]): void => {
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === 3) {
        if ((child.textContent ?? '').trim().length === 0 || invisible(c)) continue;
        out.push({ px: c.fontSize === null ? null : c.fontSize * minScale(c.m) });
      } else if (child.nodeType === 1) {
        const ce = child as Element;
        if (!TEXT_CHILDREN.has(lowerName(ce))) continue;
        textRuns(ce, derive(ce, c, false), out);
      }
    }
  };

  const visit = (el: Element, parent: Ctx, neverRendered: boolean, isRoot: boolean): void => {
    const name = lowerName(el);
    if (METADATA.has(name)) return;
    const c = isRoot ? parent : derive(el, parent, false);
    const nr = neverRendered || NEVER_RENDERED.has(name);
    if (name === 'text') {
      const label = labelText(el);
      if (label.length === 0) return;
      const runs: { px: number | null }[] = [];
      if (!nr && !offCanvas(el, c)) textRuns(el, c, runs);
      if (runs.length === 0) {
        hiddenLabels.push(label);
        return;
      }
      labels.push(label);
      for (const r of runs) {
        if (r.px === null) {
          reasons.push(`font-size of "${label}" cannot be resolved`);
          continue;
        }
        if (minPx === null || r.px < minPx) minPx = r.px;
      }
      return;
    }
    for (const child of Array.from(el.children)) visit(child, c, nr, false);
  };

  // Canvas of the root user space: the viewBox, or 0 0 width height.
  const canvas: [number, number, number, number] | null =
    viewBox ?? (width !== null ? [0, 0, width, height ?? width] : null);
  /** The text's anchor lies outside the root canvas, so a student never sees it (DIA-B-08). */
  const offCanvas = (el: Element, c: Ctx): boolean => {
    if (c.nested || canvas === null) return false;
    const x = firstCoord(el.getAttribute('x'), c.vw);
    const y = firstCoord(el.getAttribute('y'), c.vh);
    if (x === null || y === null) return false;
    const px = c.aff[0] * x + c.aff[2] * y + c.aff[4];
    const py = c.aff[1] * x + c.aff[3] * y + c.aff[5];
    return px < canvas[0] || py < canvas[1] || px > canvas[0] + canvas[2] || py > canvas[1] + canvas[3];
  };

  const rootCtx = derive(
    root,
    {
      m: IDENTITY,
      vw,
      vh,
      fontSize: 16,
      hidden: false,
      visibility: 'visible',
      fill: '#000',
      stroke: 'none',
      fillOpacity: 1,
      aff: AFF_IDENTITY,
      nested: false,
      clipped: false,
    },
    true,
  );
  // The root's own transform applies inside its viewBox fit.
  rootCtx.m = mul(rootM, rootCtx.m);
  rootCtx.vw = vw;
  rootCtx.vh = vh;
  visit(root, rootCtx, false, true);

  const unmeasurable = [...new Set(reasons)];
  const labelPx = unmeasurable.length === 0 ? minPx : null;
  return {
    ok: true,
    width,
    height,
    viewBox,
    labels,
    hiddenLabels,
    naturalWidthPt: width !== null ? width * 0.75 : null,
    labelPxMin: labelPx,
    labelPtMin: labelPx !== null ? labelPx * 0.75 : null,
    unmeasurable,
  };
}

/** Width available to a figure on the phone column: 343 − 18 px of plate chrome = 325 px. */
export function phoneImageWidth(columnPx: number, chromePx: number): number {
  return columnPx - chromePx;
}

/**
 * Rendered label size in CSS px at the phone column (§6.5 rule 3, C19; CONTRACTS round-A rule 3):
 * label_px_natural × min(325 / W, 2), where W is the natural width in CSS px and 325 = 343 − 18
 * (the plate's 8 px padding and 1 px border on each side). Units cancel, so pt inputs work as long
 * as label and width use the same unit.
 */
export function labelPxRendered(
  labelNatural: number,
  naturalWidth: number,
  columnPx = PHONE_COLUMN_PX,
  chromePx = PLATE_CHROME_PX,
): number {
  return labelNatural * Math.min(phoneImageWidth(columnPx, chromePx) / naturalWidth, MAX_UPSCALE);
}

export function sameLabelSet(a: readonly string[], b: readonly string[]): boolean {
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.length === sb.length && sa.every((v, i) => v === sb[i]);
}
