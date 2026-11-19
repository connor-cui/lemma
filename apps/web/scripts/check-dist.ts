// AT-M1-03 static scan, run after `astro build` (and again from e2e/static-scan.spec.ts).
// Fails if any published static file carries an answer key, a key list, solution or hint text, a
// keys.generated file or a source map. dist/server holds the Worker bundle (keys belong there); only
// dist/client is published as static assets, but file-name checks cover all of dist/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type Key = { format: 'mc5' | 'int_0_999'; answer: string; accepted?: string[] };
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

export async function scanDist(distDir: string, keysModule: string): Promise<ScanResult> {
  const findings: string[] = [];
  if (!existsSync(distDir)) return { files: 0, findings: [`${distDir} does not exist; run the build first`] };
  const all = walk(distDir);
  for (const f of all) {
    const rel = relative(distDir, f).replace(/\\/g, '/');
    // AT-M1-03 scope (deviations-web.md): keys may exist only in the Worker bundle, dist/server. Any
    // keys.generated file or hashed chunk (keys.generated_<hash>.mjs, keys.generated.<hash>.js) under
    // dist/client fails (GRD-A-18, REN-A-13).
    if (/(^|\/)keys\.generated[._-]/.test(rel) && !rel.startsWith('server/')) {
      findings.push(`${rel}: keys.generated file outside the Worker bundle`);
    }
    if (rel.endsWith('.map')) findings.push(`${rel}: source map in dist`);
    if (/sourceMappingURL=/.test(TEXT_EXT.test(rel) ? readFileSync(f, 'utf8') : '')) {
      findings.push(`${rel}: sourceMappingURL comment`);
    }
  }

  const mod = (await import(pathToFileURL(keysModule).href)) as {
    KEYS: Record<string, Key>;
    EXAMS: Record<string, { contest: string; problem_ids: string[] }>;
    SOLUTIONS: Solutions;
  };
  const clientDir = join(distDir, 'client');
  const client = (existsSync(clientDir) ? walk(clientDir) : []).filter((f) => TEXT_EXT.test(f));

  // Key lists: each exam's answers in order, as a letter string, a JSON array or a comma list.
  const keyLists: string[] = [];
  for (const exam of Object.values(mod.EXAMS)) {
    const answers = exam.problem_ids.map((id) => mod.KEYS[id]?.answer ?? '');
    if (exam.contest !== 'aime') keyLists.push(answers.join(''));
    keyLists.push(JSON.stringify(answers), answers.map((a) => `"${a}"`).join(','), answers.join(','));
  }

  // Solution and hint text, minus shingles that also occur in the problem's own public statement.
  // Every public text file: HTML, client JS and JSON (REN-A-13).
  const publicText = client
    .filter((f) => /\.(html|js|mjs|json)$/.test(f))
    .map((f) => flatten(readFileSync(f, 'utf8')))
    .join(' \n ');
  const secret = new Map<string, string>();
  for (const [id, s] of Object.entries(mod.SOLUTIONS)) {
    for (const html of [s.solution_html, ...s.hints.map((h) => h.html)]) {
      for (const sh of shingles(flatten(html))) secret.set(sh, id);
    }
  }

  for (const f of client) {
    const rel = relative(distDir, f).replace(/\\/g, '/');
    const text = readFileSync(f, 'utf8');
    // An object key `answer` with a string value (JSON or minified JS), not prose like `?"answer":"answers"`.
    if (/[{,]\s*["'`]?answer["'`]?\s*:\s*["'`]/.test(text))
      findings.push(`${rel}: an "answer" field with a value`);
    if (/accepted["'`]?\s*:\s*\[/.test(text)) findings.push(`${rel}: an "accepted" answers list`);
    if (/solution_html|"hints"\s*:/.test(text)) findings.push(`${rel}: solution or hint fields`);
    // The old product name must not come back through content (RB-BRAND-02).
    if (text.includes('Trainer contributors')) findings.push(`${rel}: the old name "Trainer contributors"`);
    for (const id of Object.keys(mod.KEYS)) {
      const at = text.indexOf(`"${id}"`);
      if (at >= 0 && /answer/.test(text.slice(at, at + 120))) findings.push(`${rel}: key entry for ${id}`);
    }
    for (const list of keyLists) {
      if (list.length >= 10 && text.includes(list)) findings.push(`${rel}: an exam's answer list`);
    }
  }
  // The problem's own statement and choices are public by design (exempt, as in the content build).
  const problems = JSON.parse(
    readFileSync(join(distDir, '..', 'src', 'data', 'generated', 'problems.json'), 'utf8'),
  ) as {
    id: string;
    statement_html: string;
    choices: { html: string }[] | null;
  }[];
  const stmt = new Map(
    problems.map((p) => [
      p.id,
      flatten([p.statement_html, ...(p.choices ?? []).map((c) => c.html)].join(' ')),
    ]),
  );
  for (const [sh, id] of secret) {
    if (!publicText.includes(sh)) continue;
    if (stmt.get(id)?.includes(sh)) continue;
    findings.push(`solution or hint text of ${id} appears in static output: "${sh}"`);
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
  if (sw.includes('__TRAINER_PRECACHE__')) out.push('sw.js still has the precache marker');
  const m = /const ASSETS = (\[[^\n]*\]);/.exec(sw);
  const listed = new Set<string>(m ? (JSON.parse(m[1] as string) as string[]) : []);
  for (const f of walk(join(client, '_astro'))) {
    const u = `/_astro/${relative(join(client, '_astro'), f).split(/[\\/]/).join('/')}`;
    if (/\.(js|css)$/.test(u) && !listed.has(u)) out.push(`sw.js does not precache ${u}`);
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const res = await scanDist(join(root, 'dist'), join(root, 'src', 'lib', 'keys.generated.ts'));
  res.findings.push(...checkPrecache(join(root, 'dist', 'client')));
  if (res.findings.length > 0) {
    console.error(`AT-M1-03 static scan FAILED (${res.findings.length}):`);
    for (const f of res.findings) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `AT-M1-03 static scan: ${res.files} files in dist/, no answers, key lists, solutions or source maps.`,
  );
}
