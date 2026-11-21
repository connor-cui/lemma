import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

function findRepoRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    dir = dirname(dir);
  }
  return process.cwd();
}

export const REPO_ROOT = findRepoRoot();

/**
 * CONTENT_DIR when set; otherwise the real library in `content/` (M2: the site the user serves is
 * built from the imported contests plus the originals) when it exists, else the fixtures. Tests
 * and fixture builds name `fixtures/content` explicitly (`pnpm content:build:fixtures`).
 */
export function contentDir(): string {
  const env = process.env.CONTENT_DIR;
  if (env) return resolve(REPO_ROOT, env);
  const real = join(REPO_ROOT, 'content');
  return existsSync(join(real, 'rights', 'grants.yaml')) ? real : join(REPO_ROOT, 'fixtures', 'content');
}

export const BAD_DIR = join(REPO_ROOT, 'fixtures', 'bad');
export const FIXTURE_CONTENT_DIR = join(REPO_ROOT, 'fixtures', 'content');
export const BUILD_DIR = join(REPO_ROOT, 'build');
export const WEB_DIR = join(REPO_ROOT, 'apps', 'web');
export const GENERATED_DIR = join(WEB_DIR, 'src', 'data', 'generated');
export const PUBLIC_DIR = join(WEB_DIR, 'public');
export const KEYS_FILE = join(WEB_DIR, 'src', 'lib', 'keys.generated.ts');

/**
 * Where content:build writes. Defaults to the real web app; tests pass a temporary directory so
 * `vitest run tools/import` never rewrites the site's inputs (REN-B-13).
 */
export interface BuildPaths {
  buildDir: string;
  /** Root that public files are reported relative to (the web app). */
  webDir: string;
  generatedDir: string;
  publicDir: string;
  keysFile: string;
}

export const DEFAULT_BUILD_PATHS: Readonly<BuildPaths> = Object.freeze({
  buildDir: BUILD_DIR,
  webDir: WEB_DIR,
  generatedDir: GENERATED_DIR,
  publicDir: PUBLIC_DIR,
  keysFile: KEYS_FILE,
});

/** Build paths under one scratch root, laid out like the repository (for tests). */
export function scratchBuildPaths(root: string): BuildPaths {
  const web = join(root, 'apps', 'web');
  return {
    buildDir: join(root, 'build'),
    webDir: web,
    generatedDir: join(web, 'src', 'data', 'generated'),
    publicDir: join(web, 'public'),
    keysFile: join(web, 'src', 'lib', 'keys.generated.ts'),
  };
}

/** True when `p` resolves inside `<repo>/fixtures/` (C11 placeholder keys, C18 `verified_by: fixture`). */
export function isFixturePath(p: string): boolean {
  const rel = relative(join(REPO_ROOT, 'fixtures'), resolve(p));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** Resolves a record-relative path, refusing anything that escapes `base` (content is untrusted). */
export function safeJoin(base: string, rel: string): string | null {
  if (isAbsolute(rel) || rel.includes('\0')) return null;
  const full = resolve(base, rel);
  const r = relative(resolve(base), full);
  if (r.startsWith('..') || isAbsolute(r)) return null;
  return full;
}

export function posixRel(from: string, to: string): string {
  return relative(from, to).split(sep).join('/');
}
