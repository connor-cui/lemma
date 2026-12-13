// AT-M1-15 JS budget: gzipped JavaScript each page loads up front (§10.4: ≤ 35 KB on /p/* and exam
// pages, viewer excluded). Follows every module script and island (component-url, renderer-url) through
// its static imports; dynamic import() chunks load later on interaction and are listed separately.
// Run after the build: `node scripts/js-budget.ts` (exit 1 if a budgeted page is over).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const BUDGET = 35 * 1024;
const root = fileURLToPath(new URL('../dist/client/', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const gz = (s: string | Buffer) => gzipSync(s).length;

// One spelling per file on every OS, so the seen-set never counts a chunk twice. (Building a URL from
// `file:///${dir}` gave Linux paths an extra leading slash per import level, and each spelling of the
// same chunk counted again.)
const resolveSpec = (spec: string, from: string) =>
  fileURLToPath(new URL(spec, pathToFileURL(from))).replace(/\\/g, '/');

function staticDeps(file: string, seen: Set<string>) {
  if (seen.has(file) || !existsSync(file)) return;
  seen.add(file);
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(
    /(?:^|[;\s}])(?:import|export)\s*(?:[\w*{}\s,$]*?from\s*)?["'`](\.{1,2}\/[^"'`]+)["'`]/g,
  )) {
    staticDeps(resolveSpec(m[1] as string, file), seen);
  }
}

function dynamicDeps(files: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/import\(\s*["'`](\.{1,2}\/[^"'`]+)["'`]\s*\)/g)) {
      const seen = new Set<string>();
      staticDeps(resolveSpec(m[1] as string, f), seen);
      for (const s of seen) if (!files.has(s)) out.add(s);
    }
  }
  return out;
}

export interface PageBudget {
  page: string;
  initialGz: number;
  inlineGz: number;
  lazyGz: number;
  files: string[];
}

export function measure(): PageBudget[] {
  const pages = walk(root).filter((f) => f.endsWith('.html'));
  return pages.map((html) => {
    const text = readFileSync(html, 'utf8');
    const entries = new Set<string>();
    const add = (url: string) => {
      if (url.startsWith('/')) entries.add(join(root, url).replace(/\\/g, '/'));
    };
    for (const m of text.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) add(m[1] as string);
    for (const m of text.matchAll(/(?:component-url|renderer-url|before-hydration-url)="([^"]+)"/g))
      add(m[1] as string);
    let inline = '';
    for (const m of text.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      inline += m[1];
      for (const i of (m[1] as string).matchAll(/["'`](\/_astro\/[^"'`]+\.js)["'`]/g)) add(i[1] as string);
    }
    const seen = new Set<string>();
    for (const e of entries) staticDeps(e, seen);
    const initialGz = [...seen].reduce((a, f) => a + gz(readFileSync(f)), 0);
    const lazy = dynamicDeps(seen);
    const lazyGz = [...lazy].reduce((a, f) => a + gz(readFileSync(f)), 0);
    return {
      page: `/${relative(root, html)
        .replace(/\\/g, '/')
        .replace(/(index)?\.html$/, '')}`,
      initialGz,
      inlineGz: inline ? gz(inline) : 0,
      lazyGz,
      files: [...seen].map((f) => relative(root, f).replace(/\\/g, '/')),
    };
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const rows = measure().sort((a, b) => a.page.localeCompare(b.page));
  let over = false;
  console.log('page                         initial JS (gz)   inline (gz)   lazy on interaction (gz)');
  for (const r of rows) {
    const budgeted =
      r.page.startsWith('/p/') ||
      r.page.startsWith('/exams/') ||
      ['/shuffle', '/diagnostic', '/progress'].includes(r.page.replace(/\/$/, ''));
    const total = r.initialGz + r.inlineGz;
    if (budgeted && total > BUDGET) over = true;
    console.log(
      `${r.page.padEnd(28)} ${(total / 1024).toFixed(1).padStart(8)} KB${budgeted ? (total > BUDGET ? ' OVER' : ' ok  ') : '     '}   ${(r.inlineGz / 1024).toFixed(1).padStart(6)} KB   ${(r.lazyGz / 1024).toFixed(1).padStart(8)} KB`,
    );
  }
  console.log(
    `Budget: ≤ ${BUDGET / 1024} KB gzipped up front on /p/*, /exams/*, /shuffle, /diagnostic and /progress (§10.4, AT-M1-15; M2).`,
  );
  if (over) {
    // What each over-budget page loads, largest first, so a failing run shows where the bytes went.
    const shown = new Set<string>();
    for (const r of rows) {
      const budgeted =
        r.page.startsWith('/p/') ||
        r.page.startsWith('/exams/') ||
        ['/shuffle', '/diagnostic', '/progress'].includes(r.page.replace(/\/$/, ''));
      const key = r.files.slice().sort().join('|');
      if (!budgeted || r.initialGz + r.inlineGz <= BUDGET || shown.has(key)) continue;
      shown.add(key);
      console.log(`\n${r.page} loads:`);
      const sized = r.files.map((f) => ({ f, kb: gz(readFileSync(join(root, f))) / 1024 }));
      for (const { f, kb } of sized.sort((a, b) => b.kb - a.kb))
        console.log(`  ${kb.toFixed(1).padStart(6)} KB  ${f}`);
    }
    process.exit(1);
  }
}
