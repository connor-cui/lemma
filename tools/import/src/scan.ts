// Static scan of public build outputs (AT-M1-03): no answers, hints or solutions may reach anything
// served to browsers. Two layers:
//  1. structural: public JSON may not contain answer/hint/solution keys;
//  2. textual: no 8-word shingle of any original's hints or solution (math flattened to its TeX)
//     may appear in public text, after KaTeX output is flattened back to its TeX annotation.
//     Shingles that also occur in the problem's own statement or choices are exempt.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { getWindow, type TierORecord, tokenize } from '@trainer/render';

/** JSON keys that must never appear in public data. */
const FORBIDDEN_KEY =
  /^(answers?|answer_(letter|int|src|html)|accepted(_alt)?|solutions?|solution_(src|html)|hints?|hint_(src|html)|key|keys|blind_solve)$/i;
/** Contract fields that legitimately mention solutions or keys: link templates and the key grade. */
const ALLOWED_KEYS = new Set(['aops_solution_url_template', 'live_solution_url_template', 'key_grade']);
const SHINGLE = 8;

export interface ScanFinding {
  file: string;
  problem: string;
}

export function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(p);
    }
  };
  walk(dir);
  return out.sort();
}

function walkJson(
  v: unknown,
  path: string,
  onKey: (k: string, path: string) => void,
  onString: (s: string) => void,
) {
  if (typeof v === 'string') onString(v);
  else if (Array.isArray(v)) {
    for (const [i, x] of v.entries()) walkJson(x, `${path}[${i}]`, onKey, onString);
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      onKey(k, `${path}.${k}`);
      walkJson(x, `${path}.${k}`, onKey, onString);
    }
  }
}

function words(s: string): string[] {
  return s
    .normalize('NFC')
    .replace(/\\[,;:! ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/** Source text with math replaced by its TeX body (delimiters dropped). */
function flattenSource(src: string): string {
  return tokenize(src)
    .tokens.map((t) =>
      t.type === 'text' ? t.value.replace(/\\([$%&#_{}])/g, '$1') : t.type === 'math' ? t.body : ' ',
    )
    .join('');
}

/** HTML with every KaTeX span replaced by its TeX annotation, then reduced to text. */
export function flattenHtml(html: string): string {
  if (!html.includes('<')) return html;
  const doc = getWindow().document;
  const t = doc.createElement('template');
  t.innerHTML = html;
  for (const k of Array.from(t.content.querySelectorAll('.katex'))) {
    const tex = k.querySelector('annotation')?.textContent ?? '';
    k.replaceWith(doc.createTextNode(tex));
  }
  return t.content.textContent ?? '';
}

function shingles(ws: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + SHINGLE <= ws.length; i++) out.add(ws.slice(i, i + SHINGLE).join(' '));
  return out;
}

/** Solution-only shingles of a Tier O record. */
export function solutionShingles(rec: TierORecord): string[] {
  const publicText = rec.fields
    .filter((f) => f.kind === 'statement' || f.kind === 'choice')
    .map((f) => flattenSource(f.processed))
    .join(' ');
  const exempt = shingles(words(publicText));
  const out = new Set<string>();
  for (const f of rec.fields) {
    if (f.kind !== 'hint' && f.kind !== 'solution') continue;
    for (const s of shingles(words(flattenSource(f.processed)))) if (!exempt.has(s)) out.add(s);
  }
  return [...out];
}

export function scanPublic(
  files: readonly string[],
  root: string,
  records: readonly TierORecord[],
): ScanFinding[] {
  const findings: ScanFinding[] = [];
  const secret = records.flatMap((r) => solutionShingles(r).map((s) => ({ id: r.id, s })));
  for (const file of files) {
    const rel = relative(root, file).split('\\').join('/');
    if (/keys\.generated\.ts$/.test(file) || /\.map$/.test(file)) {
      findings.push({ file: rel, problem: 'key file or source map in a public directory' });
      continue;
    }
    const text = readFileSync(file, 'utf8');
    const strings: string[] = [];
    if (file.endsWith('.json')) {
      try {
        walkJson(
          JSON.parse(text),
          '$',
          (k, path) => {
            if (FORBIDDEN_KEY.test(k) && !ALLOWED_KEYS.has(k))
              findings.push({ file: rel, problem: `forbidden key ${path}` });
          },
          (s) => strings.push(flattenHtml(s)),
        );
      } catch {
        findings.push({ file: rel, problem: 'unparseable JSON' });
      }
    } else {
      strings.push(text);
    }
    const hay = words(strings.join('\n')).join(' ');
    const seen = new Set<string>();
    for (const { id, s } of secret) {
      if (!seen.has(id) && hay.includes(s)) {
        seen.add(id);
        findings.push({ file: rel, problem: `solution/hint text of ${id}: "${s}"` });
      }
    }
  }
  return findings;
}

/**
 * Tracked paths that must never be committed (M2 "Static scan"): the private content directory
 * (`content/`), the inbox of saved pages (`content-inbox/`), saved-page folders (`*_files/`) and
 * imported figures (`contest/<exam_id>/img/`) anywhere outside fixtures/. Synthetic fixtures under
 * fixtures/ are allowed. Pass `paths` to test the rule without git.
 */
export function trackedLeaks(paths: readonly string[]): string[] {
  const out: string[] = [];
  for (const raw of paths) {
    const p = raw.split('\\').join('/');
    const inFixtures = p.startsWith('fixtures/');
    if (/^content\//.test(p)) out.push(`${p}: the private content directory is never committed`);
    else if (/(^|\/)content-inbox\//.test(p))
      out.push(`${p}: saved pages (content-inbox/) are never committed`);
    else if (!inFixtures && /(^|\/)contest\/[^/]+\/img\//.test(p))
      out.push(`${p}: an imported contest figure is never committed`);
    else if (!inFixtures && /(^|\/)contest\/[a-z0-9]+-\d{4}[a-z]*\/\d+\.ya?ml$/.test(p))
      out.push(`${p}: imported contest text is never committed`);
    else if (!inFixtures && /_files\/[^/]+\.(png|gif|jpe?g|svg)$/i.test(p))
      out.push(`${p}: looks like a saved web page's image folder`);
  }
  return out;
}

/** Runs `git ls-files` at `repoRoot` and applies trackedLeaks; `skipped` when git is unavailable. */
export function gitTrackedLeaks(repoRoot: string): { findings: string[]; skipped: string | null } {
  const r = spawnSync('git', ['ls-files', '-z'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.error || r.status !== 0)
    return { findings: [], skipped: `git ls-files unavailable (${r.error?.message ?? r.stderr})` };
  return { findings: trackedLeaks(r.stdout.split('\0').filter(Boolean)), skipped: null };
}
