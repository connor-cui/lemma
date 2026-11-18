// Loads the content source (CONTRACTS "Content source") into check records.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import {
  BadFixtureSchema,
  ContentSchemaError,
  type Exam,
  ExamSchema,
  type Grant,
  GrantsFileSchema,
  type Key,
  KeySchema,
  type LinksConfig,
  LinksConfigSchema,
  type Problem,
  ProblemIdxSchema,
  ProblemSchema,
  parseYaml,
  type Taxonomy,
  TaxonomySchema,
  validate,
} from '@trainer/content-schema';
import { type LoadedFile, prepareFields, type TierBRecord, type TierORecord } from '@trainer/render';
import { isFixturePath, posixRel, REPO_ROOT, safeJoin } from './paths';

export interface LoadError {
  file: string;
  message: string;
}

export interface Shared {
  grants: Grant[];
  links: LinksConfig;
  taxonomy: Taxonomy;
}

export interface Content extends Shared {
  dir: string;
  fixtureMode: boolean;
  exams: TierBRecord[];
  problems: TierORecord[];
  idx: Record<string, number>;
  errors: LoadError[];
  /** sha256 inputs for the content hash: [relative path, bytes]. */
  files: [string, Buffer][];
}

function readText(file: string): string {
  return readFileSync(file, 'utf8');
}

function listYaml(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => join(dir, f));
}

function loadFile(base: string, rel: string): LoadedFile {
  const p = safeJoin(base, rel);
  if (!p || !existsSync(p) || !statSync(p).isFile()) return { path: p ?? rel, bytes: null };
  return { path: p, bytes: readFileSync(p) };
}

export function loadShared(dir: string): Shared {
  const grantsFile = join(dir, 'rights', 'grants.yaml');
  const grants = validate(GrantsFileSchema, parseYaml(readText(grantsFile), grantsFile), grantsFile).grants;
  const linksFile = join(dir, 'links.yaml');
  const links = validate(LinksConfigSchema, parseYaml(readText(linksFile), linksFile), linksFile);
  const taxFile = join(dir, 'taxonomy.yaml');
  const taxonomy = validate(TaxonomySchema, parseYaml(readText(taxFile), taxFile), taxFile);
  return { grants, links, taxonomy };
}

export function loadSnapshot(dir: string): Record<string, string> | null {
  const f = join(dir, 'release', 'render-snapshot.json');
  if (!existsSync(f)) return null;
  return JSON.parse(readText(f)) as Record<string, string>;
}

function checkTags(
  file: string,
  topics: readonly string[],
  techniques: readonly string[],
  tax: Taxonomy,
  errors: LoadError[],
) {
  const t = new Set(tax.topics.map((x) => x.id));
  const k = new Set(tax.techniques.map((x) => x.id));
  for (const id of topics) if (!t.has(id)) errors.push({ file, message: `unknown topic tag ${id}` });
  for (const id of techniques) if (!k.has(id)) errors.push({ file, message: `unknown technique tag ${id}` });
}

export function buildTierO(
  problem: Problem,
  file: string,
  baseDir: string,
  shared: Shared,
  snapshot: Record<string, string> | null,
): TierORecord {
  return {
    kind: 'tier_o',
    id: problem.id,
    file,
    problem,
    fields: prepareFields(problem),
    diagrams: problem.diagrams.map((d) => ({
      meta: d,
      display: loadFile(baseDir, d.file),
      original: d.derived_from ? loadFile(baseDir, d.derived_from.file) : null,
    })),
    screenshots: problem.screenshots.map((s) => ({ meta: s, file: loadFile(baseDir, s.file) })),
    grants: shared.grants,
    fixtureMode: isFixturePath(baseDir),
    snapshot,
  };
}

export function buildTierB(
  exam: Exam,
  key: Key | null,
  file: string,
  keyFile: string | null,
  shared: Shared,
  baseDir: string,
): TierBRecord {
  return {
    kind: 'tier_b',
    id: exam.exam_id,
    file,
    exam,
    key,
    keyFile,
    grants: shared.grants,
    fixtureMode: isFixturePath(baseDir),
    links: shared.links,
  };
}

function errMsg(e: unknown): string {
  if (e instanceof ContentSchemaError) return e.issues.join('; ');
  return e instanceof Error ? e.message : String(e);
}

export function loadContent(dir: string): Content {
  const errors: LoadError[] = [];
  const files: [string, Buffer][] = [];
  const track = (f: string) => {
    if (existsSync(f)) files.push([posixRel(dir, f), readFileSync(f)]);
  };
  const shared = loadShared(dir);
  for (const f of ['rights/grants.yaml', 'links.yaml', 'taxonomy.yaml']) track(join(dir, f));
  const snapshot = loadSnapshot(dir);

  const exams: TierBRecord[] = [];
  for (const f of listYaml(join(dir, 'exams'))) {
    track(f);
    try {
      const exam = validate(ExamSchema, parseYaml(readText(f), f), f);
      if (basename(f).replace(/\.ya?ml$/, '') !== exam.exam_id) {
        errors.push({ file: f, message: `file name must be ${exam.exam_id}.yaml` });
      }
      for (const p of exam.problems) checkTags(f, p.topics, p.techniques, shared.taxonomy, errors);
      const keyFile = join(dir, 'keys', `${exam.exam_id}.yaml`);
      let key: Key | null = null;
      if (existsSync(keyFile)) {
        track(keyFile);
        try {
          key = validate(KeySchema, parseYaml(readText(keyFile), keyFile), keyFile);
        } catch (e) {
          errors.push({ file: keyFile, message: errMsg(e) });
        }
      }
      exams.push(buildTierB(exam, key, f, existsSync(keyFile) ? keyFile : null, shared, dir));
    } catch (e) {
      errors.push({ file: f, message: errMsg(e) });
    }
  }

  const problems: TierORecord[] = [];
  for (const f of listYaml(join(dir, 'problems'))) {
    track(f);
    try {
      const problem = validate(ProblemSchema, parseYaml(readText(f), f), f);
      if (basename(f).replace(/\.ya?ml$/, '') !== problem.id) {
        errors.push({ file: f, message: `file name must be ${problem.id}.yaml` });
      }
      checkTags(f, problem.topics, problem.techniques, shared.taxonomy, errors);
      const rec = buildTierO(problem, f, dir, shared, snapshot);
      for (const d of rec.diagrams)
        if (d.display.bytes) files.push([posixRel(dir, d.display.path), Buffer.from(d.display.bytes)]);
      problems.push(rec);
    } catch (e) {
      errors.push({ file: f, message: errMsg(e) });
    }
  }

  const idxFile = join(dir, 'problem_idx.json');
  let idx: Record<string, number> = {};
  if (existsSync(idxFile)) {
    try {
      idx = validate(ProblemIdxSchema, JSON.parse(readText(idxFile)), idxFile);
    } catch (e) {
      errors.push({ file: idxFile, message: errMsg(e) });
    }
  }
  files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { dir, fixtureMode: isFixturePath(dir), ...shared, exams, problems, idx, errors, files };
}

export interface BadRecord {
  file: string;
  expected: string;
  note: string;
  record: TierORecord | TierBRecord;
}

/** Loads fixtures/bad/Cxx-*.yaml. Grants, link switches and taxonomy come from `sharedDir`. */
export function loadBadFixtures(
  badDir: string,
  sharedDir: string,
): { records: BadRecord[]; errors: LoadError[] } {
  const shared = loadShared(sharedDir);
  const snapshot = loadSnapshot(badDir);
  const records: BadRecord[] = [];
  const errors: LoadError[] = [];
  for (const f of listYaml(badDir)) {
    const m = /^(C\d\d)-[a-z0-9-]+\.ya?ml$/.exec(basename(f));
    if (!m) {
      errors.push({ file: f, message: 'bad fixture names must look like C05-diagram-implied-missing.yaml' });
      continue;
    }
    try {
      const w = validate(BadFixtureSchema, parseYaml(readText(f), f), f);
      if (w.kind === 'tier_o') {
        const problem = validate(ProblemSchema, w.problem, f);
        records.push({
          file: f,
          expected: m[1] as string,
          note: w.note,
          record: buildTierO(problem, f, badDir, shared, snapshot),
        });
      } else {
        const exam = validate(ExamSchema, w.exam, f);
        const key = validate(KeySchema, w.key, f);
        records.push({
          file: f,
          expected: m[1] as string,
          note: w.note,
          record: buildTierB(exam, key, f, f, shared, badDir),
        });
      }
    } catch (e) {
      errors.push({ file: f, message: errMsg(e) });
    }
  }
  return { records, errors };
}

export function relToRepo(p: string): string {
  return posixRel(REPO_ROOT, p);
}

export function dirOf(p: string): string {
  return dirname(p);
}
