// Community solutions for contest problems: the top solution of each problem in the local Trivial
// data set (content-inbox/trivial/public/data, cloned by hand; nothing is fetched), reduced to a safe
// HTML subset with TeX left as source. They are never written to the site's static files: the
// loader (tools/scripts/load-solutions.ts) puts them in the D1 `solution` table and /api/solution
// serves one on click. Only the figures they draw on are published, under the same content-addressed
// names as problem figures (public/d/<sha256>.<ext>), copied there by the content build.
//
// "Top solution": the first section that is a solution and not a video. AoPS Wiki pages are split on
// their <h2> headings; a "Diagram" section just before it is kept with it. Tournament solutions have
// no headings and are taken whole. Author credit lines ("~name") stay in the text.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AOPS_WIKI_BASE } from '@trainer/content-schema';
import { decodeEntities, type Element, type Node, parseHtml, textOf } from '../aops/html';
import { readImage, within } from '../aops/import';
import { identifyTitle } from '../aops/page';
import { identifyTest, TOURNAMENTS } from './import';
import { repairSource } from './repair';

/** D1 caps one SQL statement at 100 KB; a longer solution is left out (the AoPS link still works). */
export const MAX_SOLUTION_BYTES = 90_000;

export interface Section {
  heading: string | null;
  nodes: Node[];
}

export interface SolutionRecord {
  problem_id: string;
  html: string;
  /** Who to credit: shown as "Solution from <source>". */
  source: string;
  heading: string | null;
  /** Where to read more solutions (the AoPS Wiki problem page), or null. */
  more_url: string | null;
  /** Figures the html refers to: published name (sha.ext) → file in the data. */
  figures: Record<string, string>;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) => esc(s).replace(/"/g, '&quot;');

/** Splits MediaWiki HTML on its <h2> headings. Text before the first heading is a section of its own. */
export function splitSections(html: string): Section[] {
  const root = parseHtml(html);
  const out: Section[] = [];
  let cur: Section = { heading: null, nodes: [] };
  for (const n of root.children) {
    if (n.type === 'el' && /^h[1-3]$/.test(n.tag)) {
      if (cur.heading !== null || cur.nodes.some(hasContent)) out.push(cur);
      cur = { heading: textOf(n).replace(/\s+/g, ' ').trim(), nodes: [] };
    } else cur.nodes.push(n);
  }
  if (cur.heading !== null || cur.nodes.some(hasContent)) out.push(cur);
  return out;
}

function hasContent(n: Node): boolean {
  if (n.type === 'comment') return false;
  if (n.type === 'text') return n.text.trim() !== '';
  if (n.tag === 'img') return true;
  return n.children.some(hasContent);
}

const VIDEO_HOST = /(?:youtube\.com|youtu\.be|bilibili\.com|vimeo\.com|wix|tiktok\.com)/i;

/** A section that is only a video link (plus maybe a credit), whatever its heading says. */
export function isVideoOnly(s: Section): boolean {
  if (s.heading && /video/i.test(s.heading)) return true;
  let links = 0;
  const strip = (n: Node): string => {
    if (n.type === 'text') return n.text;
    if (n.type === 'comment') return '';
    if (n.tag === 'a') {
      if (VIDEO_HOST.test(n.attrs.href ?? '')) links += 1;
      return '';
    }
    if (n.tag === 'img') return 'IMG';
    return n.children.map(strip).join(' ');
  };
  const rest = s.nodes.map(strip).join(' ').replace(/~\S+/g, '').replace(/\s+/g, ' ').trim();
  return links > 0 && rest.length < 60 && !rest.includes('\\(') && !rest.includes('IMG');
}

const NOT_A_SOLUTION = /^(?:see also|related|notes?|remarks?|diagrams?|video|external links?|problem)\b/i;

/**
 * The top solution's sections: the first non-video section that is a solution (headed "Solution…", or
 * any other non-note heading), with a "Diagram" section just before it kept in front. Null when there
 * is none (only videos, or nothing).
 */
export function pickTopSolution(html: string): { heading: string | null; nodes: Node[] } | null {
  const sections = splitSections(html).filter((s) => s.nodes.some(hasContent));
  if (sections.length === 0) return null;
  if (sections.length === 1 && sections[0]?.heading === null) {
    const only = sections[0] as Section;
    return isVideoOnly(only) ? null : { heading: null, nodes: only.nodes };
  }
  const usable = (s: Section) => !isVideoOnly(s) && !(s.heading && NOT_A_SOLUTION.test(s.heading));
  let i = sections.findIndex((s) => usable(s) && (s.heading === null || /solution/i.test(s.heading)));
  if (i < 0) i = sections.findIndex(usable);
  if (i < 0) return null;
  const top = sections[i] as Section;
  const prev = sections[i - 1];
  const nodes =
    prev?.heading && /^diagrams?\b/i.test(prev.heading) && !isVideoOnly(prev)
      ? [...prev.nodes, ...top.nodes]
      : top.nodes;
  return { heading: top.heading, nodes };
}

export type ImageResolver = (src: string) => { url: string; width: number; height: number } | null;

const KEEP = new Set([
  'p',
  'b',
  'strong',
  'i',
  'em',
  'u',
  'ol',
  'ul',
  'li',
  'code',
  'blockquote',
  'sub',
  'sup',
]);
const UNWRAP = new Set(['span', 'font', 'center', 'small', 'big', 'tt']);
const BLOCK = new Set(['div', 'section', 'article', 'figure', 'table', 'tbody', 'tr', 'dl']);
const DROP = new Set([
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
  'svg',
  'math',
  'video',
  'audio',
  'source',
  'noscript',
  'head',
  'title',
]);

/**
 * Serializes nodes to the safe subset: p, br, b/strong, i/em, u, sub/sup, lists, code, blockquote,
 * https links (rel noopener, new tab) and local figures through `resolveImg`. No attributes survive
 * except those written here; text is escaped (TeX stays as written, its < and & escaped).
 * `stats.droppedImages` counts images with no local file.
 */
export function sanitizeNodes(
  nodes: Node[],
  resolveImg: ImageResolver,
  stats: { droppedImages: number } = { droppedImages: 0 },
): string {
  const ser = (n: Node): string => {
    if (n.type === 'text') return esc(n.text);
    if (n.type === 'comment') return '';
    const tag = n.tag;
    if (DROP.has(tag)) return '';
    const inner = () => n.children.map(ser).join('');
    if (tag === 'br') return '<br>';
    if (tag === 'hr') return '';
    if (/^h[1-6]$/.test(tag)) {
      const t = inner();
      return t.trim() ? `<p><strong>${t}</strong></p>` : '';
    }
    if (tag === 'img') return img(n);
    if (tag === 'a') {
      const href = (n.attrs.href ?? '').trim();
      const t = inner();
      if (!/^https:\/\/[^\s"'<>]+$/.test(href)) return t;
      return `<a href="${escAttr(href)}" target="_blank" rel="noopener noreferrer nofollow">${t || escAttr(href)}</a>`;
    }
    if (KEEP.has(tag)) {
      const out = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag;
      const t = inner();
      if (!t.trim() && (tag === 'p' || tag === 'li')) return '';
      return `<${out}>${t}</${out}>`;
    }
    if (BLOCK.has(tag) || tag === 'td' || tag === 'th' || tag === 'dd' || tag === 'dt') {
      const t = inner();
      return t.trim() ? (tag === 'td' || tag === 'th' ? `${t} ` : `<div>${t}</div>`) : '';
    }
    if (UNWRAP.has(tag)) return inner();
    return inner();
  };
  const img = (n: Element): string => {
    const r = resolveImg(n.attrs.src ?? '');
    if (!r) {
      stats.droppedImages += 1;
      return '';
    }
    const want = Number(n.attrs.width);
    const w = Number.isFinite(want) && want > 0 ? Math.min(Math.round(want), 1200) : Math.min(r.width, 1200);
    const h = Math.max(1, Math.round((w * r.height) / r.width));
    const alt = decodeEntities(n.attrs.alt ?? '').trim() || 'Diagram for this solution';
    return `<img src="${escAttr(r.url)}" width="${w}" height="${h}" alt="${escAttr(alt)}" loading="lazy" decoding="async">`;
  };
  return nodes
    .map(ser)
    .join('')
    .replace(/<p>\s*<\/p>/g, '')
    .trim();
}

/** The top solution of one problem's HTML as safe HTML (TeX repaired for KaTeX), or null. */
export function topSolutionHtml(
  html: string,
  resolveImg: ImageResolver,
  stats?: { droppedImages: number },
): { heading: string | null; html: string } | null {
  const top = pickTopSolution(html);
  if (!top) return null;
  const out = repairSource(sanitizeNodes(top.nodes, resolveImg, stats)).out;
  const text = out.replace(/<[^>]+>/g, '').trim();
  if (!text && !out.includes('<img')) return null;
  return { heading: top.heading, html: out };
}

export interface ExtractOptions {
  /** The data folder (with aops/ and tournaments/). */
  data: string;
  /** Published problems: only these get a record. Null: every problem in the data. */
  published: ReadonlySet<string> | null;
}

export interface ExtractReport {
  records: SolutionRecord[];
  /** Problems in `published` (or in the data) without a usable solution, with the reason. */
  missing: { problem_id: string; reason: string }[];
  images: number;
  droppedImages: number;
  tooLong: number;
}

interface RawEntry {
  problem?: string;
  solutions?: string;
  page?: string;
}

/** Reads every test file and builds the top solution of each problem in `published`. */
export function extractSolutions(opts: ExtractOptions): ExtractReport {
  const { data } = opts;
  const entries = new Map<string, { entry: RawEntry; source: string; more: string | null; aops: boolean }>();
  for (const src of ['aops', 'tournaments'] as const) {
    const dir = join(data, src);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).sort()) {
      if (!/^\d{4}_.*\.json$/.test(f)) continue;
      let t: { test?: string; year?: number | string; problems?: Record<string, RawEntry> };
      try {
        t = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      } catch {
        continue;
      }
      if (!t.test || !t.problems) continue;
      const year = Number(t.year ?? f.slice(0, 4));
      const id = identifyTest({ source: src, test: String(t.test), year });
      if ('error' in id) continue;
      const org = TOURNAMENTS.find((o) => String(t.test).startsWith(o.prefix));
      for (const [k, entry] of Object.entries(t.problems)) {
        if (!/^\d+$/.test(k) || !entry) continue;
        const pid = `${id.examId}-${Number(k)}`;
        entries.set(pid, {
          entry,
          aops: src === 'aops',
          source: src === 'aops' ? 'the AoPS Wiki' : (org?.prefix ?? String(t.test)),
          more:
            src === 'aops'
              ? `${AOPS_WIKI_BASE}${`${t.test} Problems/Problem ${Number(k)}`.replace(/ /g, '_')}`
              : null,
        });
      }
    }
  }

  const records: SolutionRecord[] = [];
  const missing: ExtractReport['missing'] = [];
  const stats = { droppedImages: 0 };
  const allImages = new Set<string>();
  let tooLong = 0;
  const wanted = opts.published ? [...opts.published].sort() : [...entries.keys()].sort();
  for (const pid of wanted) {
    let e = entries.get(pid);
    if (!e) {
      if (/^o-/.test(pid)) continue;
      missing.push({ problem_id: pid, reason: 'not in the data set' });
      continue;
    }
    // A shared AMC 10/12 problem points at the other exam's page: its solutions live there.
    const seen = new Set<string>();
    while (e?.entry.page && !e.entry.solutions) {
      const t = identifyTitle(e.entry.page);
      if (!t.ok || t.page.kind !== 'problem' || t.page.n === undefined) break;
      const target = `${t.page.examId}-${t.page.n}`;
      if (seen.has(target)) break;
      seen.add(target);
      const next = entries.get(target);
      if (!next) break;
      e = { ...next, more: `${AOPS_WIKI_BASE}${e.entry.page.replace(/ /g, '_')}` };
    }
    const html = e?.entry.solutions;
    if (!e || typeof html !== 'string' || !html.trim()) {
      missing.push({ problem_id: pid, reason: 'the data set has no solution for it' });
      continue;
    }
    const figures: Record<string, string> = {};
    const resolveImg: ImageResolver = (src) => {
      const rel = src.replace(/^https?:\/\/[^/]+/, '').replace(/^\/?data\//, '');
      if (!rel || /^[a-z]+:/i.test(rel)) return null;
      let file: string;
      try {
        file = resolve(data, decodeURIComponent(rel));
      } catch {
        return null;
      }
      if (!within(data, file) || !existsSync(file)) return null;
      const img = readImage(file);
      if ('error' in img) return null;
      const name = `${img.sha}.${img.ext}`;
      figures[name] = file;
      return { url: `/d/${name}`, width: img.width, height: img.height };
    };
    const top = topSolutionHtml(html, resolveImg, stats);
    if (!top) {
      missing.push({ problem_id: pid, reason: 'only video solutions (or an empty section)' });
      continue;
    }
    if (Buffer.byteLength(top.html) > MAX_SOLUTION_BYTES) {
      tooLong += 1;
      missing.push({ problem_id: pid, reason: `the top solution is over ${MAX_SOLUTION_BYTES} bytes` });
      continue;
    }
    for (const k of Object.keys(figures)) allImages.add(k);
    records.push({
      problem_id: pid,
      html: top.html,
      source: e.source,
      heading: top.heading,
      more_url: e.more,
      figures,
    });
  }
  return { records, missing, images: allImages.size, droppedImages: stats.droppedImages, tooLong };
}

/** Published contest problem ids: every content/contest/<exam_id>/<n>.yaml. */
export function publishedContestIds(contentDir: string): Set<string> {
  const out = new Set<string>();
  const dir = join(contentDir, 'contest');
  if (!existsSync(dir)) return out;
  for (const exam of readdirSync(dir)) {
    let files: string[];
    try {
      files = readdirSync(join(dir, exam));
    } catch {
      continue;
    }
    for (const f of files) if (/^\d+\.yaml$/.test(f)) out.add(`${exam}-${f.slice(0, -5)}`);
  }
  return out;
}

/**
 * Writes the figures to <contentDir>/solutions/img/ (byte for byte) and the id list the site build
 * reads (<contentDir>/solutions/index.json: ids only, never solution text).
 */
export function writeSolutionAssets(contentDir: string, records: SolutionRecord[]): void {
  const imgDir = join(contentDir, 'solutions', 'img');
  mkdirSync(imgDir, { recursive: true });
  for (const r of records) {
    for (const [name, file] of Object.entries(r.figures)) {
      const dest = join(imgDir, name);
      if (!existsSync(dest)) writeFileSync(dest, readFileSync(file));
    }
  }
  writeFileSync(
    join(contentDir, 'solutions', 'index.json'),
    `${JSON.stringify({ ids: records.map((r) => r.problem_id).sort() })}\n`,
  );
}
