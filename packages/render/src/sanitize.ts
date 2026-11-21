// DOMPurify 3.4.17 on jsdom (§6.2, §6.4 rule 6). Three profiles:
//  - KaTeX HTML (statements, choices, hints, solutions): HTML + MathML + the SVG KaTeX uses for
//    stretchy glyphs; no links, images, forms or scripts.
//  - Attribution HTML: text plus https links with rel.
//  - Diagram SVG: the DOMPurify SVG profile without foreignObject, scripts, <style>, event
//    attributes, animation, <use>/<image>/<a>, style attributes or any external reference.
// Markup is never changed after sanitizing: callers publish the sanitizer's output verbatim, and
// C13 fails any record whose sanitized output differs from its (parse-normalized) input. The display
// math scroll region (`tabindex`, `role`, `aria-label` on `div.math-display`, CONTRACTS round-A
// rule 2) is emitted by the renderer before sanitizing; the KaTeX profile allows exactly those
// attribute values on exactly that element and drops them anywhere else.

import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><html><body></body></html>');

function makeInstance(): DOMPurify {
  // jsdom's window satisfies DOMPurify's WindowLike at runtime; its types differ slightly.
  return createDOMPurify(window as unknown as Parameters<typeof createDOMPurify>[0]);
}

const htmlPurify = makeInstance();
const attributionPurify = makeInstance();
const svgPurify = makeInstance();

/** The DOMPurify version actually loaded (recorded in RENDERER_ID). */
export const DOMPURIFY_VERSION: string = htmlPurify.version;

/** Attributes of the display-math scroll region (CONTRACTS round-A rule 2). */
export const MATH_DISPLAY_ATTRS: Readonly<Record<string, string>> = Object.freeze({
  tabindex: '0',
  role: 'group',
  'aria-label': 'Equation (scrolls sideways if wide)',
});

/** The opening tag the renderer emits for every display-math block. */
export const MATH_DISPLAY_OPEN = `<div class="math-display"${Object.entries(MATH_DISPLAY_ATTRS)
  .map(([k, v]) => ` ${k}="${v}"`)
  .join('')}>`;

const DANGEROUS_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'link',
  'meta',
  'base',
  'foreignObject',
  'img',
  'image',
  'use',
  'video',
  'audio',
  'source',
  'animate',
  'animateMotion',
  'animateTransform',
  'set',
  'feImage',
];

const KATEX_CONFIG: Config = {
  USE_PROFILES: { html: true, mathMl: true, svg: true },
  ADD_TAGS: ['semantics', 'annotation'],
  FORBID_TAGS: [...DANGEROUS_TAGS, 'a'],
  FORBID_ATTR: ['href', 'xlink:href', 'src', 'action', 'formaction'],
  // Only the anchor marker the web app splits on; no other data-* attribute (pages key off some).
  ALLOW_DATA_ATTR: false,
  ADD_ATTR: ['encoding', 'data-diagram'],
};

// tabindex / role / aria-label: allowed only on div.math-display, only with the exact values above.
function mathDisplayHook(
  node: unknown,
  data: { attrName: string; attrValue: string; keepAttr: boolean },
): void {
  const want = MATH_DISPLAY_ATTRS[data.attrName];
  if (want === undefined) return;
  const el = node as Element;
  const ok = el.localName === 'div' && el.getAttribute('class') === 'math-display' && data.attrValue === want;
  if (!ok) data.keepAttr = false;
}
htmlPurify.addHook('uponSanitizeAttribute', mathDisplayHook as Parameters<DOMPurify['addHook']>[1]);

const ATTRIBUTION_CONFIG: Config = {
  ALLOWED_TAGS: ['a', 'span'],
  ALLOWED_ATTR: ['href', 'rel', 'class'],
  // Only https links. DOMPurify tests every non-"URI-safe" attribute value against this regexp,
  // so `rel` must be declared URI-safe or its value ("license noopener noreferrer") is dropped.
  ALLOWED_URI_REGEXP: /^https:\/\//i,
  ADD_URI_SAFE_ATTR: ['rel'],
};

const SVG_CONFIG: Config = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: [...DANGEROUS_TAGS, 'a'],
  FORBID_ATTR: ['style', 'href', 'xlink:href'],
  ALLOW_DATA_ATTR: false,
};

const EXTERNAL_URL_IN_VALUE = /url\(\s*['"]?\s*(?!#)/i;
svgPurify.addHook('uponSanitizeAttribute', (_node, data) => {
  if (EXTERNAL_URL_IN_VALUE.test(data.attrValue)) data.keepAttr = false;
});

export interface SanitizeResult {
  html: string;
  /** Number of nodes or attributes DOMPurify removed. */
  removed: number;
  removedNames: string[];
}

/**
 * Fragments are parsed into a detached <div> and sanitized in place. DOMPurify's default path parses
 * each input with DOMParser, and jsdom keeps every such document alive (measured: about 1 MB per
 * KaTeX field), which exhausts memory at M2 scale (17k problems). Parsing as a <div>'s innerHTML is
 * the same body-context fragment parse, without the retention.
 */
function run(instance: DOMPurify, dirty: string, config: Config, inPlace = true): SanitizeResult {
  let html: string;
  if (inPlace) {
    const holder = window.document.createElement('div');
    holder.innerHTML = dirty;
    instance.sanitize(holder, { ...config, IN_PLACE: true });
    html = holder.innerHTML;
  } else html = instance.sanitize(dirty, { ...config, RETURN_TRUSTED_TYPE: false }) as unknown as string;
  const removedNames = instance.removed
    .map((r) => {
      const rec = r as { element?: { nodeName?: string }; attribute?: { name?: string } | null };
      return rec.attribute?.name ? `@${rec.attribute.name}` : (rec.element?.nodeName ?? '?');
    })
    // DOMPurify reports the wrapper <body> it parses fragments into when the profile omits it.
    .filter((n) => n !== 'BODY' && n !== 'HTML' && n !== 'HEAD');
  return { html, removed: removedNames.length, removedNames };
}

/**
 * Memo of KaTeX-profile sanitizer results (M2 scale). Sanitizing is a pure function of the input
 * with a fixed config; repeated fragments (choices such as "5", shared statements) are common.
 */
const SANITIZE_MEMO_MAX = 5_000;
/** Only short fragments are memoized (choices and small fields); statements are mostly unique. */
const SANITIZE_MEMO_BYTES = 2_000;
const sanitizeMemo = new Map<string, SanitizeResult>();
const canonMemo = new Map<string, string>();

function remember<V>(m: Map<string, V>, k: string, v: V): V {
  if (m.size >= SANITIZE_MEMO_MAX) m.delete(m.keys().next().value as string);
  m.set(k, v);
  return v;
}

export function sanitizeKatexHtml(dirty: string): SanitizeResult {
  if (dirty.length > SANITIZE_MEMO_BYTES) return run(htmlPurify, dirty, KATEX_CONFIG);
  const hit = sanitizeMemo.get(dirty);
  if (hit) return { ...hit, removedNames: [...hit.removedNames] };
  const r = run(htmlPurify, dirty, KATEX_CONFIG);
  remember(sanitizeMemo, dirty, { ...r, removedNames: [...r.removedNames] });
  return r;
}

export function sanitizeAttributionHtml(dirty: string): SanitizeResult {
  return run(attributionPurify, dirty, ATTRIBUTION_CONFIG, false);
}

/** Parse-normalizes an HTML fragment (what the sanitizer's own serialization of unchanged input looks like). */
export function canonicalHtml(fragment: string): string {
  if (fragment.length > SANITIZE_MEMO_BYTES) {
    const t = window.document.createElement('template');
    t.innerHTML = fragment;
    return t.innerHTML;
  }
  const hit = canonMemo.get(fragment);
  if (hit !== undefined) return hit;
  const t = window.document.createElement('template');
  t.innerHTML = fragment;
  return remember(canonMemo, fragment, t.innerHTML);
}

export interface SvgSanitizeResult extends SanitizeResult {
  svg: string;
  /** Problems that make the output unusable as a standalone SVG file. */
  problems: string[];
}

const XML_DECL = /^﻿?\s*<\?xml[^>]*\?>\s*/;

/** Sanitizes an SVG document with the SVG profile. The result is a standalone, well-formed SVG file. */
export function sanitizeSvg(svgText: string): SvgSanitizeResult {
  const input = svgText.replace(XML_DECL, '').trim();
  const r = run(svgPurify, input, SVG_CONFIG, false);
  const out = r.html.trim();
  const problems: string[] = [];
  if (!out.startsWith('<svg')) problems.push('sanitized output is not a single <svg> element');
  if (!/^<svg[^>]*\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(out)) problems.push('missing SVG xmlns');
  if (out.includes('&nbsp;')) problems.push('contains &nbsp;, which is not valid XML');
  if (problems.length === 0) {
    const doc = new window.DOMParser().parseFromString(out, 'image/svg+xml');
    if (doc.getElementsByTagName('parsererror').length > 0)
      problems.push('sanitized SVG is not well-formed XML');
  }
  return { ...r, svg: out, problems };
}

/** Canonical (parse-normalized) form of SVG input, for comparison with sanitizeSvg output. */
export function canonicalSvg(svgText: string): string {
  return canonicalHtml(svgText.replace(XML_DECL, '').trim()).trim();
}

export function getWindow(): typeof window {
  return window;
}
