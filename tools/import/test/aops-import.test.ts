// AoPS importer end to end (M2): saved pages → content files → content:build → Tier C records, the
// Tier C publish gate, raster figure checks and the git static scan. Every page here is SYNTHETIC
// (made-up problems in the AoPS saved-page format); nothing is fetched.

import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ContestProblemSchema, parseYaml, validate } from '@trainer/content-schema';
import {
  c06,
  c10,
  c11,
  c12,
  c14,
  c19,
  encodePng,
  prepareFields,
  rasterInfo,
  runChecks,
  type TierCRecord,
} from '@trainer/render';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FLAG } from '../../index-builder/src/index';
import { runImport } from '../src/aops/import';
import { buildFixturePages } from '../src/aops/make-fixture-pages';
import { build } from '../src/build';
import { buildTierC, loadContent } from '../src/content';
import { gateTierC } from '../src/gate';
import { FIXTURE_CONTENT_DIR, REPO_ROOT, scratchBuildPaths } from '../src/paths';
import { gitTrackedLeaks, trackedLeaks } from '../src/scan';

type Json = Record<string, unknown>;
const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const scratch = mkdtempSync(join(tmpdir(), 'trainer-import-test-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const L = (tex: string, cls = 'latex') =>
  `<img src="./P_files/h${tex.length}.png" class="${cls}" alt="${esc(tex)}">`;
const H2 = (t: string) => `<h2><span class="mw-headline" id="${t.replace(/ /g, '_')}">${t}</span></h2>`;
const SOL = '<p><a href="#">Solution</a></p>';

function savedPage(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><title>${title} - AoPS Wiki</title></head><body><div id="content">
<h1 id="firstHeading" class="firstHeading">${title}</h1><div id="bodyContent"><div id="mw-content-text"><div class="mw-parser-output">
${body}
${H2('See also')}<ul><li><a href="#">More</a></li></ul></div></div></div></div></body></html>`;
}

function triangle(): Buffer {
  const w = 60;
  const h = 40;
  const data = new Uint8Array(w * h * 4);
  for (let x = 5; x < 55; x++) data.set([0, 0, 0, 255], (35 * w + x) * 4);
  return encodePng({ width: w, height: h, data });
}

/** A synthetic "2023 AMC 10A" Problems page (made-up problems), its answer key, and a USAMO page. */
function writeInbox(dir: string) {
  mkdirSync(join(dir, 'P_files'), { recursive: true });
  mkdirSync(join(dir, 'sub'), { recursive: true });
  writeFileSync(join(dir, 'P_files', 'tri.png'), triangle());
  const choices = (k: number) =>
    L(
      `$\\textbf{(A) }${k}\\qquad\\textbf{(B) }\\frac{${k}}{2}\\qquad\\textbf{(C) }${k + 2}\\qquad\\textbf{(D) }${k + 3}\\qquad\\textbf{(E) }${k + 4}$`,
    );
  const problems = Array.from({ length: 25 }, (_, i) => {
    const n = i + 1;
    let body = `<p>Synthetic question ${n}: what is ${L(`$${n}+${n}$`)}?</p>`;
    if (n === 3)
      body = `<p>In the triangle shown, find the base.</p><p><img src="./P_files/tri.png" class="latexcenter" alt="[asy] draw((0,0)--(5,0)); [/asy]" width="60" height="40"></p>`;
    if (n === 5)
      body = `<p>The figure shown is missing.</p><p><img src="https://latex.artofproblemsolving.com/x/y/zzz.png" class="latexcenter" alt="[asy] dot((0,0)); [/asy]"></p>`;
    if (n === 8) body = `<p>What is ${L('$\\undefinedmacro{8}$')}?</p>`;
    return `${H2(`Problem ${n}`)}${body}<p>${choices(n)}</p>${SOL}`;
  }).join('\n');
  writeFileSync(join(dir, 'P.html'), savedPage('2023 AMC 10A Problems', problems));
  const key = Array.from({ length: 25 }, (_, i) => ['A', 'B', 'C', 'D', 'E'][i % 5]);
  writeFileSync(
    join(dir, 'K.html'),
    savedPage('2023 AMC 10A Answer Key', `<ol>${key.map((a) => `<li>${a}</li>`).join('')}</ol>`),
  );
  const usamo = [1, 2, 3, 4, 5, 6]
    .map(
      (n) =>
        `${n === 1 || n === 4 ? H2(`Day ${n === 1 ? 1 : 2}`) : ''}<h3><span class="mw-headline" id="Problem_${n}">Problem ${n}</span></h3><p>Prove synthetic claim ${L(`$P_{${n}}$`)}.</p>${SOL}`,
    )
    .join('\n');
  writeFileSync(join(dir, 'U.html'), savedPage('2023 USAMO Problems', usamo));
  writeFileSync(join(dir, 'other.html'), savedPage('Main Page', '<p>hello</p>'));
  // An exam whose Answer Key page was not saved: imported, held back, and the build still succeeds.
  writeFileSync(
    join(dir, 'sub', 'B.html'),
    savedPage(
      '2022 AMC 12B Problems',
      `${H2('Problem 1')}<p>Synthetic ${L('$1$')}?</p><p>${choices(1)}</p>${SOL}`,
    ),
  );
  // A synthetic fixture page must not import into a real content directory.
  writeFileSync(join(dir, 'Z.html'), savedPage('1999 AMC 10Z Problems', `${H2('Problem 1')}<p>x</p>`));
}

describe('content:import end to end (real-style titles, synthetic content)', () => {
  const inbox = join(scratch, 'inbox');
  const out = join(scratch, 'content');
  const reports = join(scratch, 'reports');
  const paths = scratchBuildPaths(join(scratch, 'site'));
  let report: Awaited<ReturnType<typeof runImport>>;
  let summary: Awaited<ReturnType<typeof build>>;
  beforeAll(async () => {
    writeInbox(inbox);
    report = await runImport({ inbox, out, reportDir: reports, date: '2026-11-19', quiet: true });
    summary = await build({ quiet: true, paths, contentDir: out });
  }, 180_000);

  it('bootstraps the content dir and records the user_decision grants', () => {
    expect(report.bootstrapped).toBe(true);
    const grants = readFileSync(join(out, 'rights', 'grants.yaml'), 'utf8');
    expect(grants).toMatch(/id: aops-wiki-maa[\s\S]*kind: user_decision/);
    expect(grants).toMatch(/id: aops-wiki-imo/);
  });

  it('writes exams, keys, one record per parsed problem and the figure bytes unchanged', () => {
    expect(existsSync(join(out, 'exams', 'amc10-2023a.yaml'))).toBe(true);
    expect(existsSync(join(out, 'exams', 'usamo-2023.yaml'))).toBe(true);
    expect(readFileSync(join(out, 'keys', 'amc10-2023a.yaml'), 'utf8')).toMatch(/grade: aops_import/);
    expect(existsSync(join(out, 'keys', 'usamo-2023.yaml'))).toBe(false);
    const files = readdirSync(join(out, 'contest', 'amc10-2023a')).filter((f) => f.endsWith('.yaml'));
    expect(files).toHaveLength(24); // #5's figure was not saved
    const rec = validate(
      ContestProblemSchema,
      parseYaml(readFileSync(join(out, 'contest', 'amc10-2023a', '3.yaml'), 'utf8')),
    );
    const d = rec.diagrams[0];
    expect(d?.mime).toBe('image/png');
    expect(readFileSync(join(out, d?.file ?? '')).equals(triangle())).toBe(true);
    expect(rec.source_url).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems#Problem_3',
    );
    expect(rec.choices?.[1]?.src).toBe('\\(\\frac{3}{2}\\)');
    expect(readdirSync(join(out, 'contest', 'usamo-2023'))).toHaveLength(6);
    const idx = readJson(join(out, 'problem_idx.json')) as Record<string, number>;
    expect(idx['amc10-2023a-25']).toBeTypeOf('number');
    expect(idx['usamo-2023-6']).toBeTypeOf('number');
  });

  it('reports what it skipped and what the build will block', () => {
    const p = report.pages.find((x) => x.file === 'P.html');
    expect(p?.status).toBe('partial');
    expect(p?.problems?.find((o) => o.n === 5)).toMatchObject({
      status: 'skipped',
      reason: expect.stringMatching(/not saved/),
    });
    expect(p?.problems?.find((o) => o.n === 8)?.blocked?.join(' ')).toMatch(/C01/);
    expect(report.pages.find((x) => x.file === 'other.html')).toMatchObject({ status: 'skipped' });
    expect(report.pages.find((x) => x.file === 'Z.html')?.reason).toMatch(/synthetic/);
    expect(report.exams.find((e) => e.examId === 'amc10-2023a')).toMatchObject({
      imported: 24,
      key: true,
      publishable: 23,
    });
    const md = readFileSync(join(reports, 'import-report.md'), 'utf8');
    expect(md).toMatch(/#5 \*\*skipped\*\*/);
    expect(md).toMatch(/#8 imported, but \*\*blocked at build\*\*/);
  });

  it('an imported exam without its Answer Key is held back without failing the build', () => {
    expect(summary.ok).toBe(true);
    expect(summary.blocked.find((b) => b.record === 'amc12-2022b')?.reasons.join(' ')).toMatch(
      /C11 fails: no answer key/,
    );
    expect(summary.blocked.find((b) => b.record === 'amc12-2022b-1')?.reasons.join(' ')).toMatch(
      /exam amc12-2022b is blocked/,
    );
    expect(report.exams.find((e) => e.examId === 'amc12-2022b')).toMatchObject({
      imported: 1,
      key: false,
      publishable: 0,
    });
    expect(readFileSync(join(reports, 'import-report.md'), 'utf8')).toMatch(
      /No answer key yet: save the "2022 AMC 12B Answer Key" page/,
    );
  });

  it('content:build publishes the Tier C records in the contract shape, without answers', () => {
    expect(summary.ok).toBe(true);
    const problems = readJson(join(paths.generatedDir, 'problems.json')) as Json[];
    const c = problems.filter((p) => p.tier === 'C');
    expect(c.map((p) => p.id)).toContain('amc10-2023a-3');
    expect(c.map((p) => p.id)).not.toContain('amc10-2023a-8');
    expect(c.filter((p) => String(p.id).startsWith('usamo'))).toHaveLength(6);
    const p3 = c.find((p) => p.id === 'amc10-2023a-3') as Json;
    expect(Object.keys(p3).sort()).toEqual(
      [
        'attribution_html',
        'choices',
        'contest',
        'diagrams',
        'difficulty',
        'dup_of',
        'exam_id',
        'format',
        'id',
        'idx',
        'n',
        'slug',
        'source_label',
        'source_url',
        'statement_hash',
        'statement_html',
        'techniques',
        'tier',
        'topics',
        'variant',
        'year',
      ].sort(),
    );
    expect(String(p3.attribution_html)).toBe(
      '© MAA · from the <a href="https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems#Problem_3" rel="noopener noreferrer">AoPS Wiki</a>',
    );
    const fig = (p3.diagrams as Json[])[0] as Json;
    expect(fig.url).toMatch(/^\/d\/[0-9a-f]{64}\.png$/);
    expect(fig.tap_to_enlarge).toBe(true);
    expect(readFileSync(join(paths.publicDir, String(fig.url))).equals(triangle())).toBe(true);
    const u = c.find((p) => p.id === 'usamo-2023-1') as Json;
    expect(u.format).toBe('proof');
    expect(u.choices).toBeNull();
    expect(String(u.attribution_html)).toMatch(/^© MAA/);
    const raw = readFileSync(join(paths.generatedDir, 'problems.json'), 'utf8');
    expect(raw).not.toMatch(/"(answer|answers|key|solution_html|hints)"/);
  });

  it('exams.json: has_text only when every problem published; keys reach the Worker only', () => {
    const exams = readJson(join(paths.generatedDir, 'exams.json')) as Json[];
    const a = exams.find((e) => e.exam_id === 'amc10-2023a') as Json;
    expect(a.has_text).toBe(false); // #5 and #8 are missing
    expect(a.key_grade).toBe('aops_import');
    expect(a.links).toMatchObject({
      aops_exam_url: 'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems',
    });
    const u = exams.find((e) => e.exam_id === 'usamo-2023') as Json;
    expect(u).toMatchObject({ has_text: true, answer_format: 'proof', key_grade: null });
    const keys = readFileSync(paths.keysFile, 'utf8');
    expect(keys).toMatch(/"amc10-2023a-1"/);
    expect(keys).not.toMatch(/"usamo-2023-1"/);
  });

  it('bank index: usamo family and the hasText flag bit', () => {
    const meta = readJson(join(paths.generatedDir, 'meta.json')) as Json;
    const dir = join(paths.publicDir, 'idx', String(meta.idx_version));
    const usamo = readJson(join(dir, 'usamo.json')) as number[][];
    expect(usamo).toHaveLength(6);
    for (const t of usamo) expect((t[8] ?? 0) & FLAG.hasText).toBe(FLAG.hasText);
    const amc10 = readJson(join(dir, 'amc10.json')) as number[][];
    const flagged = amc10.filter((t) => ((t[8] ?? 0) & FLAG.hasText) !== 0);
    expect(flagged).toHaveLength(23);
  });

  it('a re-import with no page changes writes nothing and keeps human edits', async () => {
    const f = join(out, 'contest', 'amc10-2023a', '1.yaml');
    writeFileSync(f, `${readFileSync(f, 'utf8')}withdrawn: true\n`);
    const again = await runImport({ inbox, out, reportDir: reports, date: '2026-12-01', quiet: true });
    // The hand edit sits where the importer would write it, so nothing at all is rewritten.
    expect(again.written).toEqual([]);
    expect(readFileSync(f, 'utf8')).toMatch(/withdrawn: true/);
    expect(readFileSync(f, 'utf8')).toMatch(/imported_at: 2026-11-19/);
    const content = loadContent(out);
    const rec = content.contest.find((r) => r.id === 'amc10-2023a-1') as TierCRecord;
    expect(gateTierC(rec, runChecks(rec), true).reasons).toContain('withdrawn: true');
  });
});

describe('fixture content is the importer output of fixtures/aops-pages', () => {
  it('a dry-run import over the committed fixtures has nothing to write', async () => {
    const r = await runImport({
      inbox: join(REPO_ROOT, 'fixtures', 'aops-pages'),
      out: FIXTURE_CONTENT_DIR,
      reportDir: join(scratch, 'fixture-report'),
      date: '2026-11-19',
      dryRun: true,
      quiet: true,
    });
    expect(r.written).toEqual([]);
    expect(r.exams.map((e) => [e.examId, e.imported, e.of])).toEqual([
      ['aime-1999z', 15, 15],
      ['amc10-1999z', 25, 25],
      ['imo-1999z', 6, 6],
    ]);
  });
  it('the generator reproduces the committed pages byte for byte', () => {
    for (const [rel, bytes] of buildFixturePages()) {
      const file = join(REPO_ROOT, 'fixtures', 'aops-pages', rel);
      expect(readFileSync(file).equals(bytes), rel).toBe(true);
    }
  });
  it('synthetic fixture records publish in fixtures/ only (C12)', () => {
    const content = loadContent(FIXTURE_CONTENT_DIR);
    const rec = content.contest.find((r) => r.id === 'amc10-1999z-4') as TierCRecord;
    expect(c12(rec).result).toBe('pass');
    expect(c12({ ...rec, fixtureMode: false }).message).toMatch(/synthetic/);
    const exam = content.exams.find((e) => e.id === 'amc10-1999z');
    expect(exam && c12({ ...exam, fixtureMode: false }).result).toBe('fail');
  });
});

describe('Tier C publish gate', () => {
  const content = loadContent(FIXTURE_CONTENT_DIR);
  const base = content.contest.find((r) => r.id === 'amc10-1999z-1') as TierCRecord;

  it('publishes with the user_decision grant and a published exam', () => {
    expect(gateTierC(base, runChecks(base), true)).toMatchObject({ publish: true, reasons: [] });
  });
  it('blocks a record whose grant is not kind user_decision', () => {
    const problem = { ...base.problem, rights: { ...base.problem.rights, statement: 'own', choices: 'own' } };
    const rec: TierCRecord = { ...base, problem };
    const g = gateTierC(rec, runChecks(rec), true);
    expect(g.publish).toBe(false);
    expect(g.reasons.join(' ')).toMatch(/needs kind user_decision/);
    expect(c12(rec).message).toMatch(/Tier C needs a user_decision grant/);
  });
  it('blocks a revoked decision', () => {
    const grants = base.grants.map((g) =>
      g.id === 'aops-wiki-maa' ? { ...g, revoked_at: '2026-11-19' } : g,
    );
    const rec: TierCRecord = { ...base, grants };
    expect(gateTierC(rec, runChecks(rec, { today: '2026-11-20' }), true).publish).toBe(false);
  });
  it('blocks when the exam is blocked or missing, or the key answer is missing', () => {
    expect(gateTierC(base, runChecks(base), false).reasons.join()).toMatch(/exam amc10-1999z is blocked/);
    const noExam: TierCRecord = { ...base, exam: null };
    expect(gateTierC(noExam, runChecks(noExam), true).publish).toBe(false);
    const noKey: TierCRecord = { ...base, answer: null };
    expect(c11(noKey)).toMatchObject({ result: 'fail', message: expect.stringMatching(/Answer Key/) });
  });
  it('proof problems need no key; a key for a proof exam fails C11', () => {
    const imo = content.contest.find((r) => r.id === 'imo-1999z-1') as TierCRecord;
    expect(c11(imo).result).toBe('pass');
    const exam = content.exams.find((e) => e.id === 'imo-1999z');
    if (!exam) throw new Error('no exam');
    const withKey = {
      ...exam,
      key: { exam_id: 'imo-1999z', grade: 'aops_import' as const, entries: [], accepted_alt: {}, void: [] },
    };
    expect(c11(withKey).result).toBe('fail');
  });
  it('an aops_import key needs a user_decision grant', () => {
    const exam = content.exams.find((e) => e.id === 'amc10-1999z');
    if (!exam) throw new Error('no exam');
    expect(c11(exam).result).toBe('pass');
    expect(c11({ ...exam, grants: exam.grants.filter((g) => g.kind !== 'user_decision') }).message).toMatch(
      /user_decision grant/,
    );
  });
});

describe('raster figures (C06, C10, C14, C19)', () => {
  const content = loadContent(FIXTURE_CONTENT_DIR);
  const gifRec = content.contest.find((r) => r.id === 'amc10-1999z-11') as TierCRecord;
  const pngRec = content.contest.find((r) => r.id === 'amc10-1999z-4') as TierCRecord;

  it('reads PNG and GIF sizes from the header and checks them (C06)', () => {
    const g = gifRec.diagrams[0];
    expect(g?.display.bytes && rasterInfo(g.display.bytes)).toEqual({
      mime: 'image/gif',
      width: 160,
      height: 160,
    });
    expect(c06(gifRec).result).toBe('pass');
    const wrong: TierCRecord = {
      ...pngRec,
      diagrams: pngRec.diagrams.map((d) => ({ ...d, meta: { ...d.meta, width: d.meta.width + 1 } })),
    };
    expect(c06(wrong).message).toMatch(/PNG is 200×160, recorded 201×160/);
  });
  it('warns on an opaque dark PNG background', () => {
    const w = 8;
    const data = new Uint8Array(w * w * 4).fill(0);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    const bytes = encodePng({ width: w, height: w, data });
    const meta = {
      ...(pngRec.diagrams[0]?.meta as TierCRecord['diagrams'][number]['meta']),
      width: w,
      height: w,
    };
    const rec: TierCRecord = {
      ...pngRec,
      diagrams: [
        {
          meta: { ...meta, sha256: createHash('sha256').update(bytes).digest('hex') },
          display: { path: 'x.png', bytes },
          original: null,
        },
      ],
    };
    expect(c06(rec)).toMatchObject({
      result: 'warn',
      message: expect.stringMatching(/opaque dark background/),
    });
  });
  it('C19 cannot measure raster labels: warns, so the build sets tap_to_enlarge', () => {
    expect(c19(pngRec)).toMatchObject({ result: 'warn', message: expect.stringMatching(/raster figure/) });
  });
  it('C14 for Tier C: alt present and not-to-scale stated first; no reviewer needed', () => {
    expect(c14(gifRec).result).toBe('pass');
    expect(gifRec.problem.diagrams[0]?.alt).toMatch(/^Figure not drawn to scale\. /);
    const noAlt: TierCRecord = {
      ...gifRec,
      problem: { ...gifRec.problem, diagrams: gifRec.problem.diagrams.map((d) => ({ ...d, alt: 'fig' })) },
      diagrams: gifRec.diagrams.map((d) => ({ ...d, meta: { ...d.meta, alt: 'fig' } })),
    };
    expect(c14(noAlt).result).toBe('fail');
  });
  it('C10: the generated "Figure k for problem n" alt never counts as a leak; a statement value only warns', () => {
    const rec: TierCRecord = { ...pngRec, answer: 'B' };
    expect(c10(rec).result).toBe('pass');
    const aime = content.contest.find((r) => r.id === 'aime-1999z-4') as TierCRecord;
    // Answer 30; alt "Figure 1 for problem 4" has no 30, but an answer of 4 would appear in it.
    expect(c10({ ...aime, answer: '4' }).result).toBe('pass');
    const problem = { ...aime.problem, statement: 'Find \\(AB+BC+AC\\), which is \\(300\\) here.' };
    const leak = buildTierC(
      problem,
      aime.file,
      FIXTURE_CONTENT_DIR,
      { grants: aime.grants, links: content.links, taxonomy: content.taxonomy },
      null,
      content.exams.find((e) => e.id === 'aime-1999z') ?? null,
    );
    expect(c10({ ...leak, answer: '300' })).toMatchObject({ result: 'warn' });
    expect(prepareFields(problem).map((f) => f.name)).toEqual(['statement']);
  });
});

describe('static scan: imported content is never tracked by git', () => {
  it.each([
    ['content/exams/amc10-2023a.yaml', true],
    ['content-inbox/2023 AMC 10A Problems - AoPS Wiki.html', true],
    ['docs/content-inbox/x.html', true],
    ['some/where/contest/amc10-2023a/img/abc.png', true],
    ['contest/amc10-2023a/7.yaml', true],
    ['notes/2023 AMC 10A Problems - AoPS Wiki_files/x.png', true],
    ['fixtures/content/contest/amc10-1999z/img/abc.png', false],
    ['fixtures/aops-pages/1999 AMC 10Z Problems - AoPS Wiki_files/a.png', false],
    ['fixtures/content/exams/amc10-2023a.yaml', false],
    ['apps/web/src/lib/content.ts', false],
  ])('%s → leak %s', (path, leak) => {
    expect(trackedLeaks([path]).length > 0).toBe(leak);
  });
  it('the repository tracks no imported content', () => {
    const r = gitTrackedLeaks(REPO_ROOT);
    expect(r.findings).toEqual([]);
  });
});
