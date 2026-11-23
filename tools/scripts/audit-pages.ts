// Audit of the built site's problem pages: finds pages that "have issues" without a browser.
//
//   npx tsx tools/scripts/audit-pages.ts [--dist apps/web/dist/client] [--examples 8] [--json out.json]
//
// Scans /p/*.html (one problem per page), /exams/**/*.html (previews and mock-exam panels) and
// /idx/*/find/*.json (finder previews) and prints a count and a few examples per finding:
//   placeholder      "synthetic", "lorem ipsum", "TODO", "[object Object]", "undefined" … in problem text
//   math-error       <code class="math-error"> / .katex-error spans (KaTeX failed at build time)
//   raw-tex          TeX left in prose: \frac, \( \[, $…$ pairs, ^{ _{
//   empty-statement  a statement block with no text, math or figure
//   no-text          "Statement not available" (per exam: the most affected exams are listed)
//   broken-image     a /d/<sha>.<ext> reference with no file in dist/client/d
//   choices          an mc5 problem whose choice list does not have exactly A–E
//   garbled          <pre>, [asy], asymptote calls, wiki markup ('''  [[  {{  __TOC__), escaped tags
//   aime-input       an AIME problem without the integer answer field
//   preview-tex      a finder preview with TeX residue (backslashes, $, glued \leq → "leq")
// Exit code is 0; this is a report, not a gate. Problem text is printed only as short excerpts.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const args = process.argv.slice(2);
const arg = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? (args[i + 1] as string) : def;
};
const root = resolve(import.meta.dirname, '..', '..');
const dist = resolve(root, arg('dist', 'apps/web/dist/client'));
const EXAMPLES = Number(arg('examples', '8'));
const jsonOut = arg('json', '');

const MC5 = new Set(['ahsme', 'ajhsme', 'amc8', 'amc10', 'amc12']);

type Kind =
  | 'placeholder'
  | 'math-error'
  | 'raw-tex'
  | 'empty-statement'
  | 'no-text'
  | 'broken-image'
  | 'choices'
  | 'garbled'
  | 'aime-input'
  | 'preview-tex'
  | 'preview-empty';

interface Finding {
  kind: Kind;
  where: string;
  detail: string;
}
const findings: Finding[] = [];
const add = (kind: Kind, where: string, detail: string) => findings.push({ kind, where, detail });

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) walk(f, out);
    else out.push(f);
  }
  return out;
}

/** Removes every KaTeX-rendered span (span.katex / span.katex-display, with nesting) and MathML. */
export function stripKatex(html: string): string {
  let out = '';
  let i = 0;
  const open = /<span class="katex(?:-display)?"[^>]*>/g;
  while (i < html.length) {
    open.lastIndex = i;
    const m = open.exec(html);
    if (!m) {
      out += html.slice(i);
      break;
    }
    out += html.slice(i, m.index);
    let depth = 1;
    let j = m.index + m[0].length;
    const tag = /<\/?span\b[^>]*>/g;
    while (depth > 0) {
      tag.lastIndex = j;
      const t = tag.exec(html);
      if (!t) {
        j = html.length;
        break;
      }
      depth += t[0].startsWith('</') ? -1 : 1;
      j = t.index + t[0].length;
    }
    out += ' ⟨math⟩ ';
    i = j;
  }
  return out;
}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
function textOf(html: string): string {
  return stripKatex(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(
      /&(#?\w+);/g,
      (m, e: string) => ENT[e] ?? (e.startsWith('#') ? String.fromCodePoint(Number(e.slice(1))) : m),
    )
    .replace(/\s+/g, ' ')
    .trim();
}

const excerpt = (s: string, at: number, w = 50) =>
  JSON.stringify(s.slice(Math.max(0, at - w), at + w).replace(/\s+/g, ' '));

const PLACEHOLDER =
  /\b(synthetic|placeholder|lorem ipsum|dummy text|sample problem|todo|fixme)\b|\[object Object\]|\bNaN\b/i;
const RAW_TEX: [string, RegExp][] = [
  ['command', /\\[A-Za-z]{2,}/],
  ['delimiter', /\\[()[\]]/],
  ['dollar-pair', /\$[^$\s\d][^$]{0,60}\$/],
  ['script', /[\^_]\{/],
];
const GARBLED: [string, RegExp][] = [
  ['<pre>', /<pre\b/i],
  ['[asy]', /\[\/?asy\]/i],
  ['asymptote', /\b(draw|fill|filldraw|label|dot|unitsize|size)\s*\(\s*[^)]*\)\s*;/],
  ["wiki '''", /'''/],
  ['wiki [[', /\[\[|\]\]/],
  ['wiki {{', /\{\{(?!diagram:)|\}\}/],
  ['__TOC__', /__[A-Z]+__/],
  ['escaped tag', /&lt;\/?(br|p|div|span|img|math|sup|sub|i|b)\b/i],
  ['<math> text', /&lt;math&gt;|<math>(?!<semantics)/],
];

/** Checks one problem's rendered block (statement, choices, answer field). */
function checkProblem(
  where: string,
  contest: string,
  block: string,
  opts: { panel: boolean; answers?: boolean },
) {
  const noText = /data-testid="(preview-|proof-)?no-text"/.test(block);
  if (noText) {
    add('no-text', where, 'Statement not available');
    return;
  }
  if (/class="math-error"|class="katex-error"/.test(block))
    add('math-error', where, excerpt(block, block.search(/math-error|katex-error/)));
  const stmtAt = block.indexOf('class="statement"');
  if (stmtAt < 0 && !opts.panel) return;
  const stmtEnd = (() => {
    const ends = [
      '<ul class="choices',
      'class="answer-form"',
      'class="answer-inputs',
      'class="qp-open"',
      '</section>',
    ]
      .map((k) => block.indexOf(k, stmtAt))
      .filter((x) => x > stmtAt);
    return ends.length ? Math.min(...ends) : block.length;
  })();
  const stmtHtml = stmtAt >= 0 ? block.slice(stmtAt, stmtEnd) : '';
  const prose = textOf(stmtHtml.replace(/^class="statement"[^>]*>/, ''));
  if (
    stmtAt >= 0 &&
    prose.replace(/⟨math⟩/g, '').trim() === '' &&
    !/⟨math⟩/.test(prose) &&
    !/<img\b/.test(stmtHtml)
  )
    add('empty-statement', where, 'statement has no text, math or figure');
  const choicesHtml = (() => {
    const a = block.indexOf('<ul class="choices');
    return a < 0 ? '' : block.slice(a, block.indexOf('</ul>', a) + 5);
  })();
  const allProse = `${prose} ${textOf(choicesHtml)}`;
  const ph = PLACEHOLDER.exec(allProse);
  if (ph) add('placeholder', where, excerpt(allProse, ph.index));
  for (const [name, re] of RAW_TEX) {
    const m = re.exec(allProse);
    if (m) {
      add('raw-tex', where, `${name}: ${excerpt(allProse, m.index)}`);
      break;
    }
  }
  const raw = `${stmtHtml}${choicesHtml}`;
  const rawText = stripKatex(raw);
  for (const [name, re] of GARBLED) {
    const m = re.exec(
      name === '<pre>' || name.startsWith('escaped') || name.startsWith('<math') ? rawText : textOf(raw),
    );
    if (m) {
      add('garbled', where, `${name}: ${excerpt(name === '<pre>' ? rawText : textOf(raw), m.index)}`);
      break;
    }
  }
  if (opts.answers === false) return;
  if (MC5.has(contest)) {
    const letters = [...choicesHtml.matchAll(/data-choice="([A-Z])"/g)].map((m) => m[1]).join('');
    if (letters !== 'ABCDE') add('choices', where, `choices "${letters || '(none)'}"`);
    else {
      // Every choice must have a body.
      const bodies = [
        ...choicesHtml.matchAll(
          /<span class="choice-text"[^>]*>([\s\S]*?)<\/span><\/span>|<span class="choice-body"[^>]*>([\s\S]*?)<\/label>/g,
        ),
      ];
      for (const b of bodies) {
        const t = textOf(b[1] ?? b[2] ?? '').replace(/^\(?[A-E]\)?\s*/, '');
        if (t === '' && !/⟨math⟩|<img/.test(stripKatex(b[0]) + b[0])) {
          add('choices', where, 'a choice has no text');
          break;
        }
      }
    }
  }
  if (contest === 'aime' && !/inputmode="numeric"|int-answer/.test(block))
    add('aime-input', where, 'no integer answer field');
}

const contestOf = (id: string) => id.replace(/-\d{4}.*$/, '');

// 1. /p/*.html ---------------------------------------------------------------------------------------
const imgRefs = new Map<string, string>(); // file → first page
const pDir = join(dist, 'p');
const pFiles = existsSync(pDir) ? readdirSync(pDir).filter((f) => f.endsWith('.html')) : [];
for (const f of pFiles) {
  const html = readFileSync(join(pDir, f), 'utf8');
  const id = f.replace(/\.html$/, '');
  for (const m of html.matchAll(/\/d\/([0-9a-f]{16,64}\.[a-z0-9]+)/g))
    if (!imgRefs.has(m[1] as string)) imgRefs.set(m[1] as string, `/p/${f}`);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  if (id.startsWith('o-')) continue; // the five Lemma originals (fixture content)
  checkProblem(`/p/${id}`, contestOf(id), main, { panel: false });
}

// 2. /exams/**/*.html -----------------------------------------------------------------------------------
const noTextPerExam = new Map<string, { n: number; total: number }>();
const examFiles = walk(join(dist, 'exams')).filter((f) => f.endsWith('.html'));
for (const file of examFiles) {
  const html = readFileSync(file, 'utf8');
  const rel = `/${relative(dist, file)
    .replace(/\\/g, '/')
    .replace(/\.html$/, '')}`;
  const contest = rel.split('/')[2] ?? '';
  for (const m of html.matchAll(/\/d\/([0-9a-f]{16,64}\.[a-z0-9]+)/g))
    if (!imgRefs.has(m[1] as string)) imgRefs.set(m[1] as string, rel);
  // Preview list items and mock-exam panels: each problem appears once per list.
  const previews = html.split('<li class="qp-item"').slice(1);
  const panels = html.split('<section class="q-panel"').slice(1);
  // Listed rounds (tournaments, AHSME…): one <article class="inline-q"> per problem; a problem
  // without text is a bare `<p class="notice no-text">` there (no q-panel).
  const inline = html.split('<article class="inline-q"').slice(1);
  let noText = 0;
  let inlineNoText = 0;
  for (const [i, seg] of inline.entries()) {
    const block = seg.slice(0, seg.indexOf('</article>'));
    if (previews.length === 0 && /class="notice no-text"/.test(block)) {
      inlineNoText += 1;
      add('no-text', `${rel}#iq-${/id="iq-(\d+)"/.exec(block)?.[1] ?? i + 1}`, 'Statement not available');
    }
  }
  previews.forEach((seg, i) => {
    const n = /id="preview-(\d+)"/.exec(seg)?.[1] ?? String(i + 1);
    const end = seg.indexOf('<li class="qp-item"');
    const block = end > 0 ? seg.slice(0, end) : seg;
    if (/no-text"/.test(block)) noText += 1;
    // A preview shows the statement only (no choices or answer field).
    checkProblem(`${rel}#${n}`, contest, block, { panel: false, answers: false });
  });
  panels.forEach((seg, i) => {
    const n = /data-q="(\d+)"/.exec(seg)?.[1] ?? String(i + 1);
    const block = seg.slice(0, seg.indexOf('</section>') + 10);
    if (previews.length === 0 && /no-text"/.test(block)) noText += 1;
    // Panels repeat the preview's problem: only check what previews cannot show (answer fields).
    if (previews.length > 0) {
      if (contest === 'aime' && !/no-text"/.test(block) && !/inputmode="numeric"|int-answer/.test(block))
        add('aime-input', `${rel}?panel=${n}`, 'no integer answer field');
      if (MC5.has(contest) && !/no-text"/.test(block)) {
        const letters = [...block.matchAll(/data-choice="([A-Z])"/g)].map((m) => m[1]).join('');
        if (letters && letters !== 'ABCDE') add('choices', `${rel}?panel=${n}`, `choices "${letters}"`);
      }
    } else checkProblem(`${rel}?panel=${n}`, contest, block, { panel: true });
  });
  noText = Math.max(noText, inlineNoText);
  const total = Math.max(previews.length, panels.length, inline.length);
  if (total > 0) noTextPerExam.set(rel, { n: noText, total });
}

// 3. images --------------------------------------------------------------------------------------------
const dDir = join(dist, 'd');
const have = new Set(existsSync(dDir) ? readdirSync(dDir) : []);
for (const [f, page] of imgRefs) if (!have.has(f)) add('broken-image', page, `/d/${f} is missing`);

// 4. /idx/*/find/*.json -------------------------------------------------------------------------------
const GLUED =
  /(?:^|[^A-Za-z])[A-Za-z0-9]?(leq|geq|neq|frac|dfrac|tfrac|sqrt|cdots?|ldots|infty|overline|mathrm|mathbf|mathbb|textbf|qquad|lfloor|rfloor|lceil|rceil|binom|pmod|equiv|displaystyle|circ)(?![a-z])/;
let previewsSeen = 0;
for (const file of walk(join(dist, 'idx')).filter((f) => /[\\/]find[\\/][^\\/]+\.json$/.test(f))) {
  const rows = JSON.parse(readFileSync(file, 'utf8')) as unknown[];
  if (!Array.isArray(rows)) continue;
  for (const r of rows) {
    if (!Array.isArray(r)) continue;
    previewsSeen += 1;
    const url = String(r[0] ?? '');
    const text = String(r[3] ?? '');
    const where = `${relative(dist, file).replace(/\\/g, '/')} ${url}`;
    if (text.trim() === '') {
      add('preview-empty', where, 'empty preview text');
      continue;
    }
    // A lone "$" is currency ($10,000); a backslash or a glued command name is TeX residue.
    const m = /\\[A-Za-z([]/.exec(text) ?? GLUED.exec(text);
    if (m) add('preview-tex', where, excerpt(text, m.index, 40));
    const ph = PLACEHOLDER.exec(text);
    if (ph) add('placeholder', where, excerpt(text, ph.index, 40));
  }
}

// Report ------------------------------------------------------------------------------------------------
const kinds: Kind[] = [
  'placeholder',
  'math-error',
  'raw-tex',
  'empty-statement',
  'no-text',
  'broken-image',
  'choices',
  'garbled',
  'aime-input',
  'preview-tex',
  'preview-empty',
];
console.log(`Audit of ${relative(root, dist).replace(/\\/g, '/')}`);
console.log(
  `  ${pFiles.length} problem pages, ${examFiles.length} exam pages, ${imgRefs.size} distinct images, ${previewsSeen} finder previews`,
);
console.log('');
for (const k of kinds) {
  const list = findings.filter((f) => f.kind === k);
  const pages = new Set(list.map((f) => f.where.replace(/[#?].*$/, ''))).size;
  console.log(`${k.padEnd(16)} ${String(list.length).padStart(6)}  (${pages} page(s)/file(s))`);
  if (k === 'no-text') continue;
  // Sub-kinds (the text before the first colon) for kinds with several detectors.
  if (k === 'raw-tex' || k === 'garbled') {
    const sub = new Map<string, number>();
    for (const f of list)
      sub.set(f.detail.split(':')[0] as string, (sub.get(f.detail.split(':')[0] as string) ?? 0) + 1);
    for (const [s, c] of sub) console.log(`    ${s}: ${c}`);
  }
  for (const f of list.slice(0, EXAMPLES)) console.log(`    ${f.where}  ${f.detail.slice(0, 160)}`);
}
const worst = [...noTextPerExam]
  .filter(([, v]) => v.n > 0)
  .sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1));
console.log('');
console.log(
  `"Statement not available": ${worst.reduce((s, [, v]) => s + v.n, 0)} problem(s) on ${worst.length} exam page(s). Most affected:`,
);
for (const [e, v] of worst.slice(0, 25)) console.log(`    ${e}  ${v.n}/${v.total}`);
const perContest = new Map<string, number>();
for (const [e, v] of worst)
  perContest.set(e.split('/')[2] ?? '', (perContest.get(e.split('/')[2] ?? '') ?? 0) + v.n);
console.log(`  per contest: ${[...perContest].map(([c, n]) => `${c} ${n}`).join(', ')}`);

if (jsonOut) {
  writeFileSync(
    resolve(process.cwd(), jsonOut),
    `${JSON.stringify({ dist: relative(root, dist), findings, noTextPerExam: Object.fromEntries(noTextPerExam) }, null, 1)}\n`,
  );
  console.log(`\nfindings written to ${jsonOut}`);
}
