// AT-M1-03 static scan, run after `astro build` (and again from e2e/static-scan.spec.ts).
// Fails if any published static file carries an answer key, a key list, solution or hint text, a
// keys.generated file or a source map. dist/server holds the Worker bundle (keys belong there); only
// dist/client is published as static assets, but file-name checks cover all of dist/.
//
// M2 scale (about 20k files, 17k keys): one pass over the files, each read once, with every check done
// by a Set lookup on candidates the file itself yields (quoted ids, answer-like runs, 8-word shingles),
// never by looping over every key per file. The full library scans in well under a minute.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type Key = { format: string; answer: string; accepted?: string[] };
type Solutions = Record<string, { hints: { level: number; html: string }[]; solution_html: string }>;

const TEXT_EXT = /\.(html|js|mjs|css|json|svg|webmanifest|txt|xml)$/i;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/** Visible text of an HTML fragment, with KaTeX output reduced to its TeX annotation. */
export function flatten(html: string): string {
  return html
    .replace(/<span class="katex-html"[\s\S]*?<\/span><\/span><\/span>/g, ' ')
    .replace(/<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/g, ' $1 ')
    .replace(/<math[\s\S]*?<\/math>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function shingles(text: string, k = 8): Set<string> {
  const w = text.split(' ').filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + k <= w.length; i++) out.add(w.slice(i, i + k).join(' '));
  return out;
}

export interface ScanResult {
  files: number;
  findings: string[];
}

/** Answer lists as they could be written: letters run together, a JSON array, quoted or plain commas. */
function listForms(answers: string[], letters: boolean): string[] {
  const out = [JSON.stringify(answers), answers.map((a) => `"${a}"`).join(','), answers.join(',')];
  if (letters) out.push(answers.join(''));
  return out.filter((s) => s.length >= 10);
}

// Candidate runs a key list could hide in: 10+ letters A–E, and 10+ short comma-separated tokens.
const LETTER_RUN = /[A-E]{10,}/g;
const TOKEN_RUN = /\[?"?[^\s,"[\]{}]{1,12}"?(?:,"?[^\s,"[\]{}]{1,12}"?){9,}\]?/g;
// A quoted problem id (`"amc10-2019a-17"`), the only way a key entry can be keyed in text.
const QUOTED_ID = /"([a-z][a-z0-9]*-[a-z0-9-]*\d)"/g;

export async function scanDist(distDir: string, keysModule: string): Promise<ScanResult> {
  const findings: string[] = [];
  if (!existsSync(distDir)) return { files: 0, findings: [`${distDir} does not exist; run the build first`] };
  const all = walk(distDir);

  const mod = (await import(pathToFileURL(keysModule).href)) as {
    KEYS: Record<string, Key>;
    EXAMS: Record<string, { contest: string; problem_ids: string[] }>;
    SOLUTIONS: Solutions;
  };
  const keyIds = new Set(Object.keys(mod.KEYS));
  const lists: string[] = [];
  for (const exam of Object.values(mod.EXAMS)) {
    const answers = exam.problem_ids.map((id) => mod.KEYS[id]?.answer ?? '');
    lists.push(
      ...listForms(
        answers,
        answers.every((a) => /^[A-E]$/.test(a)),
      ),
    );
  }
  const listSet = new Set(lists);
  const hasList = (cand: string) => {
    if (listSet.has(cand)) return true;
    for (const l of lists) if (l.length <= cand.length && cand.includes(l)) return true;
    return false;
  };

  // Solution and hint text (8-word shingles), indexed by first word so a file is shingled only where
  // a secret shingle could start.
  const secret = new Map<string, string>();
  for (const [id, s] of Object.entries(mod.SOLUTIONS)) {
    for (const html of [s.solution_html, ...s.hints.map((h) => h.html)]) {
      for (const sh of shingles(flatten(html))) secret.set(sh, id);
    }
  }
  const firstWords = new Set([...secret.keys()].map((s) => s.slice(0, s.indexOf(' '))));
  const seen = new Set<string>();

  for (const f of all) {
    const rel = relative(distDir, f).replace(/\\/g, '/');
    // AT-M1-03 scope (deviations-web.md): keys may exist only in the Worker bundle, dist/server.
    if (/(^|\/)keys\.generated[._-]/.test(rel) && !rel.startsWith('server/')) {
      findings.push(`${rel}: keys.generated file outside the Worker bundle`);
    }
    if (rel.endsWith('.map')) findings.push(`${rel}: source map in dist`);
    if (!TEXT_EXT.test(rel)) continue;
    const text = readFileSync(f, 'utf8');
    if (text.includes('sourceMappingURL=')) findings.push(`${rel}: sourceMappingURL comment`);
    if (!rel.startsWith('client/')) continue;

    // An object key `answer` with a string value (JSON or minified JS), not prose like `?"answer":"answers"`.
    if (/[{,]\s*["'`]?answer["'`]?\s*:\s*["'`]/.test(text))
      findings.push(`${rel}: an "answer" field with a value`);
    if (/accepted["'`]?\s*:\s*\[/.test(text)) findings.push(`${rel}: an "accepted" answers list`);
    if (/solution_html|"hints"\s*:/.test(text)) findings.push(`${rel}: solution or hint fields`);
    // The old product name must not come back through content (RB-BRAND-02).
    if (text.includes('Trainer contributors')) findings.push(`${rel}: the old name "Trainer contributors"`);
    for (const m of text.matchAll(QUOTED_ID)) {
      if (keyIds.has(m[1] as string) && /answer/.test(text.slice(m.index ?? 0, (m.index ?? 0) + 120))) {
        findings.push(`${rel}: key entry for ${m[1]}`);
      }
    }
    for (const re of [LETTER_RUN, TOKEN_RUN]) {
      for (const m of text.matchAll(re)) {
        if (hasList(m[0])) {
          findings.push(`${rel}: an exam's answer list`);
          break;
        }
      }
    }
    if (firstWords.size > 0 && /\.(html|js|mjs|json)$/.test(rel)) {
      const w = flatten(text).split(' ');
      for (let i = 0; i + 8 <= w.length; i++) {
        if (!firstWords.has(w[i] as string)) continue;
        const sh = w.slice(i, i + 8).join(' ');
        if (secret.has(sh)) seen.add(sh);
      }
    }
  }

  if (seen.size > 0) {
    // The problem's own statement and choices are public by design (exempt, as in the content build).
    const ids = new Set([...seen].map((sh) => secret.get(sh)));
    const problems = JSON.parse(
      readFileSync(join(distDir, '..', 'src', 'data', 'generated', 'problems.json'), 'utf8'),
    ) as { id: string; statement_html: string; choices: { html: string }[] | null }[];
    const stmt = new Map(
      problems
        .filter((p) => ids.has(p.id))
        .map((p) => [p.id, flatten([p.statement_html, ...(p.choices ?? []).map((c) => c.html)].join(' '))]),
    );
    for (const sh of seen) {
      const id = secret.get(sh) ?? '';
      if (stmt.get(id)?.includes(sh)) continue;
      findings.push(`solution or hint text of ${id} appears in static output: "${sh}"`);
    }
  }
  return { files: all.length, findings };
}

/**
 * TEC-01/TEC-04: dist/client/sw.js lists every client JS chunk and stylesheet (the build writes the
 * list; a left-over marker or a missing chunk fails the build).
 */
export function checkPrecache(client: string): string[] {
  const out: string[] = [];
  let sw: string;
  try {
    sw = readFileSync(join(client, 'sw.js'), 'utf8');
  } catch {
    return ['dist/client/sw.js is missing'];
  }
  if (sw.includes('__TRAINER_PRECACHE__')) {
    out.push('sw.js still has the precache marker');
    return out;
  }
  const m = /const ASSETS = (\[[^\n]*\]);/.exec(sw);
  let listedArr: string[] = [];
  try {
    listedArr = m ? (JSON.parse(m[1] as string) as string[]) : [];
  } catch {
    out.push('sw.js has an unreadable precache list');
  }
  const listed = new Set<string>(listedArr);
  for (const f of walk(join(client, '_astro'))) {
    const u = `/_astro/${relative(join(client, '_astro'), f).split(/[\\/]/).join('/')}`;
    if (/\.(js|css)$/.test(u) && !listed.has(u)) out.push(`sw.js does not precache ${u}`);
  }
  // The shell and chunks only, never the pages (M2: about 20k files in dist/client).
  if (listed.size > 400) out.push(`sw.js precaches ${listed.size} files (limit 400: shell and chunks only)`);
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const t0 = Date.now();
  const root = fileURLToPath(new URL('..', import.meta.url));
  const res = await scanDist(join(root, 'dist'), join(root, 'src', 'lib', 'keys.generated.ts'));
  res.findings.push(...checkPrecache(join(root, 'dist', 'client')));
  if (res.findings.length > 0) {
    console.error(`AT-M1-03 static scan FAILED (${res.findings.length}):`);
    for (const f of res.findings.slice(0, 200)) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `AT-M1-03 static scan: ${res.files} files in dist/, no answers, key lists, solutions or source maps (${Math.round((Date.now() - t0) / 1000)} s).`,
  );
}
