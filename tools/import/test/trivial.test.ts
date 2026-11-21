// Trivial data-set adapter (M2). All test files here are SYNTHETIC: made-up problems written in the
// data set's JSON format, never real contest text.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePng } from '@trainer/render';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build } from '../src/build';
import { scratchBuildPaths } from '../src/paths';
import {
  boxedLetters,
  coverage,
  expectedCount,
  identifyTest,
  katexFailures,
  runTrivialImport,
  type TrivialReport,
  tournamentFormat,
} from '../src/trivial/import';

type Json = Record<string, unknown>;
const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const scratch = mkdtempSync(join(tmpdir(), 'trainer-trivial-test-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const CH = (a: string, b: string, c: string, d: string, e: string) =>
  `<p>\\(\\textbf{(A) }${a}\\qquad\\textbf{(B) }${b}\\qquad\\textbf{(C) }${c}\\qquad\\textbf{(D) }${d}\\qquad\\textbf{(E) }${e}\\)</p>`;

function dot(): Buffer {
  const data = new Uint8Array(20 * 10 * 4);
  for (let i = 3; i < data.length; i += 40) data[i] = 255;
  return encodePng({ width: 20, height: 10, data });
}

function write(dir: string, rel: string, data: unknown) {
  const f = join(dir, rel);
  mkdirSync(join(f, '..'), { recursive: true });
  writeFileSync(f, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

/** A small synthetic data set in the Trivial format. */
function writeData(dir: string) {
  write(dir, 'aops/2023_AMC_10A/1-fig1.png', dot());
  write(dir, 'aops/2023_AMC_10A.json', {
    test: '2023 AMC 10A',
    year: 2023,
    problems: {
      '1': {
        problem: `<p>A synthetic square has side \\(3\\). What is its area?</p><p><img class="latexcenter" src="/data/aops/2023_AMC_10A/1-fig1.png" width="20" alt=""></p>${CH('6', '9', '\\frac{9}{2}', '12', '3')}`,
        solutions: '<h2>Solution</h2><p>NOT IMPORTED solution text</p>',
        answer: 'B',
      },
      '2': { page: '2023 AMC 12A Problems/Problem 1', answer: 'C' },
      '3': {
        problem: `<p>Synthetic shared question about \\(x+1\\)?</p>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'A',
      },
      '4': {
        problem: `<p>Bad macro \\(\\undefinedmacro{4}\\)?</p>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'A',
      },
      '5': {
        problem: `<p>Voided synthetic \\(y\\).</p>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'None of the official answer choices were correct.',
      },
    },
  });
  write(dir, 'aops/2023_AMC_12A.json', {
    test: '2023 AMC 12A',
    year: 2023,
    problems: {
      '1': {
        problem: `<p>Synthetic twelve-A first question \\(\\frac{1}{2}\\)?</p>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'C',
      },
      '2': {
        problem: `<p>Synthetic shared question about \\(x+1\\)?</p>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'A',
      },
    },
  });
  write(dir, 'aops/1999_AIME.json', {
    test: '1999 AIME',
    year: 1999,
    problems: {
      '1': {
        problem: '<p>Find the synthetic number \\(n\\).</p>',
        solutions: '',
        answer: '080 or 081 (both were accepted)',
      },
      '2': {
        problem: '<p>Find \\(m\\) in this synthetic item.</p><p>Solution</p>',
        solutions: '',
        answer: '007',
      },
    },
  });
  write(dir, 'aops/2010_USAJMO.json', {
    test: '2010 USAJMO',
    year: 2010,
    problems: {
      '1': { problem: '<p>Prove a synthetic claim about \\(P\\).</p>', solutions: '', answer: null },
    },
  });
  write(dir, 'aops/1985_AHSME.json', {
    test: '1985 AHSME',
    year: 1985,
    problems: {
      '1': {
        problem: `<p>Synthetic AHSME item \\(z\\).</p><ol><li>first</li><li>second</li></ol>${CH('1', '2', '3', '4', '5')}`,
        solutions: '',
        answer: 'E',
      },
    },
  });
  write(dir, 'tournaments/2005_HMMT_February_Algebra.json', {
    test: 'HMMT February Algebra',
    year: 2005,
    name: 'Algebra',
    url: 'https://example.invalid/hmmt/2005/alg.pdf',
    problems: {
      '1': { problem: '<p>Synthetic tournament integer question \\(a\\).</p>', solutions: '', answer: '42' },
      '2': {
        problem: '<p>Synthetic tournament expression question \\(b\\).</p>',
        solutions: '',
        answer: '\\frac{3}{2}',
      },
      '3': {
        problem: '<p>Synthetic tournament question without an answer.</p>',
        solutions: '',
        answer: null,
      },
    },
  });
  write(dir, 'tournaments/2005_FOO_Bar.json', {
    test: 'FOO Bar',
    year: 2005,
    problems: { '1': { problem: '<p>x</p>', answer: '1' } },
  });
  write(dir, 'tournaments/index.json', {
    '2005 HMMT February Algebra': { '1': [2.5, 'algebra'], '2': [4, 'algebra'] },
  });
}

describe('accuracy audit helpers', () => {
  it('reads boxed answer letters from solution HTML', () => {
    expect(
      boxedLetters(
        String.raw`so \(\boxed{\textbf{(E) 27}}\) and \(\boxed{\textbf{(E)}}\) or \(\boxed{C}\) \(\boxed{12}\)`,
      ),
    ).toEqual(['E', 'E', 'C']);
  });
  it.each([
    ['amc10', 2023, 25],
    ['aime', 1999, 15],
    ['ahsme', 1955, 50],
    ['ahsme', 1965, 40],
    ['ahsme', 1970, 35],
    ['ahsme', 1980, 30],
    ['usamo', 1990, 5],
    ['usamo', 2000, 6],
    ['imo', 1960, 7],
    ['imo', 2000, 6],
  ] as const)('%s %s has %s problems', (c, y, n) => {
    expect(expectedCount(c, y)).toBe(n);
  });
});

describe('Trivial adapter helpers', () => {
  it('identifies AoPS tests and tournament rounds', () => {
    expect(identifyTest({ source: 'aops', test: '2021 Fall AMC 12B', year: 2021 })).toMatchObject({
      examId: 'amc12-2021fb',
    });
    expect(identifyTest({ source: 'aops', test: '2002 AMC 10P', year: 2002 })).toMatchObject({
      examId: 'amc10-2002p',
    });
    expect(identifyTest({ source: 'aops', test: '1950 AHSME', year: 1950 })).toMatchObject({
      examId: 'ahsme-1950',
    });
    expect(identifyTest({ source: 'aops', test: '1990 AJHSME', year: 1990 })).toMatchObject({
      examId: 'ajhsme-1990',
    });
    expect(identifyTest({ source: 'aops', test: '1999 AIME', year: 1999 })).toMatchObject({
      examId: 'aime-1999',
    });
    expect(identifyTest({ source: 'tournaments', test: 'CMM Individual (Fall)', year: 2010 })).toMatchObject({
      examId: 'cmm-2010-individual-fall',
      label: '2010 CMM Individual (Fall)',
    });
    expect(identifyTest({ source: 'tournaments', test: 'XYZ Round', year: 2010 })).toHaveProperty('error');
  });
  it.each([
    [null, 'open', null],
    ['42', 'int', '42'],
    ['-007', 'int', '-7'],
    ['$\\frac{3}{2}$', 'expr', '\\frac{3}{2}'],
    ['(1, 2)', 'expr', '(1, 2)'],
    ['', 'open', null],
  ])('tournament answer %s → %s', (a, format, answer) => {
    expect(tournamentFormat(a)).toEqual({ format, answer });
  });
  it('reports KaTeX failures', () => {
    expect(katexFailures({ statement: 'ok \\(x\\)', choices: null })).toEqual([]);
    expect(katexFailures({ statement: '\\(\\nosuchmacro\\)', choices: null }).join()).toMatch(/nosuchmacro/);
  });
});

describe('Trivial import end to end (synthetic data)', () => {
  const data = join(scratch, 'data');
  const out = join(scratch, 'content');
  const reports = join(scratch, 'reports');
  const paths = scratchBuildPaths(join(scratch, 'site'));
  let r: TrivialReport;
  let summary: Awaited<ReturnType<typeof build>>;
  beforeAll(async () => {
    writeData(data);
    r = await runTrivialImport({
      data,
      out,
      reportDir: reports,
      cacheDir: join(scratch, 'cache'),
      date: '2026-11-19',
      quiet: true,
      auditCounts: false,
    });
    summary = await build({ quiet: true, paths, contentDir: out });
  }, 240_000);

  const outcome = (id: string) => r.tests.flatMap((t) => t.problems).find((o) => o.id === id);

  it('lists every test: imported or skipped with a reason', () => {
    expect(r.tests.map((t) => [t.file, t.status])).toEqual(
      expect.arrayContaining([
        ['aops/2023_AMC_10A.json', 'imported'],
        ['tournaments/2005_HMMT_February_Algebra.json', 'imported'],
        ['tournaments/2005_FOO_Bar.json', 'skipped'],
      ]),
    );
    expect(r.tests.find((t) => t.file.includes('FOO'))?.reason).toMatch(/not one of/);
  });

  it('records page references and statement-hash repeats as dup_of the canonical problem', () => {
    expect(outcome('amc10-2023a-2')).toMatchObject({
      status: 'dup',
      dup_of: 'amc12-2023a-1',
      dupKind: 'page',
    });
    // Same text on 10A #3 and 12A #2: the canonical copy is the AMC 12 (contest order), found by hash.
    expect(outcome('amc10-2023a-3')).toMatchObject({
      status: 'dup',
      dup_of: 'amc12-2023a-2',
      dupKind: 'hash',
    });
    const dup = readFileSync(join(out, 'contest', 'amc10-2023a', '2.yaml'), 'utf8');
    expect(dup).toMatch(/dup_of: amc12-2023a-1/);
    expect(dup).not.toMatch(/statement:/);
  });

  it('skips KaTeX failures and voided answers with reasons; never imports solutions', () => {
    expect(outcome('amc10-2023a-4')).toMatchObject({ status: 'skipped' });
    expect(outcome('amc10-2023a-4')?.katex?.join()).toMatch(/undefinedmacro/);
    expect(outcome('amc10-2023a-5')?.reason).toMatch(/voided/);
    const key = readFileSync(join(out, 'keys', 'amc10-2023a.yaml'), 'utf8');
    expect(key).toMatch(/void:\n\s+- 5/);
    const all = readFileSync(join(out, 'contest', 'amc10-2023a', '1.yaml'), 'utf8');
    expect(all).not.toMatch(/NOT IMPORTED/);
    expect(all).toMatch(
      /source_url: https:\/\/artofproblemsolving\.com\/wiki\/index\.php\/2023_AMC_10A_Problems\/Problem_1/,
    );
  });

  it('copies figures byte for byte and keeps list numbering', () => {
    const rec = readFileSync(join(out, 'contest', 'amc10-2023a', '1.yaml'), 'utf8');
    const file = /file: (contest\/amc10-2023a\/img\/[0-9a-f]{64}\.png)/.exec(rec)?.[1] ?? '';
    expect(readFileSync(join(out, file)).equals(dot())).toBe(true);
    expect(readFileSync(join(out, 'contest', 'ahsme-1985', '1.yaml'), 'utf8')).toMatch(
      /1\. first[\s\S]*2\. second/,
    );
  });

  it('keys: AIME alternatives, tournament formats; proof exams have none', () => {
    const aime = readFileSync(join(out, 'keys', 'aime-1999.yaml'), 'utf8');
    expect(aime).toMatch(/- 80\n\s+- 7/);
    expect(aime).toMatch(/"1":\n\s+- "81"/);
    expect(() => readFileSync(join(out, 'keys', 'usajmo-2010.yaml'))).toThrow();
    const exam = readFileSync(join(out, 'exams', 'hmmt-2005-february-algebra.yaml'), 'utf8');
    expect(exam).toMatch(/answer_format: mixed/);
    expect(exam).toMatch(/format: int[\s\S]*format: expr[\s\S]*format: open/);
    const grants = readFileSync(join(out, 'rights', 'grants.yaml'), 'utf8');
    expect(grants).toMatch(/id: hmmt-official/);
  });

  it('coverage table adds up per contest', () => {
    const c = coverage(r);
    const amc10 = c.find((x) => x.contest === 'amc10');
    expect(amc10).toMatchObject({
      tests: 1,
      problems: 5,
      canonical: 1,
      dupPage: 1,
      dupHash: 1,
      skipped: 2,
      katex: 1,
    });
    expect(readFileSync(join(reports, 'import-report.md'), 'utf8')).toMatch(
      /## Coverage per contest[\s\S]*## KaTeX failures/,
    );
  });

  it('content:build publishes text records only, with labels, formats and dup_of', () => {
    expect(summary.ok).toBe(true);
    const problems = readJson(join(paths.generatedDir, 'problems.json')) as Json[];
    const c = new Map(problems.filter((p) => p.tier === 'C').map((p) => [p.id as string, p]));
    expect(c.get('amc10-2023a-2')).toMatchObject({
      dup_of: 'amc12-2023a-1',
      source_label: '2023 AMC 10A #2',
      format: 'mc5',
    });
    expect(String(c.get('amc10-2023a-2')?.statement_html)).toMatch(/twelve-A/);
    expect(c.get('amc10-2023a-2')?.statement_hash).toBe(c.get('amc12-2023a-1')?.statement_hash);
    expect(c.has('amc10-2023a-4')).toBe(false);
    expect(c.get('hmmt-2005-february-algebra-2')).toMatchObject({
      format: 'expr',
      contest: 'hmmt',
      round: 'february-algebra',
    });
    expect(c.get('hmmt-2005-february-algebra-3')).toMatchObject({ format: 'open' });
    expect(c.get('ahsme-1985-1')).toMatchObject({ source_label: '1985 AHSME #1' });
    const keys = readFileSync(paths.keysFile, 'utf8');
    expect(keys).toMatch(
      /EXTRA_KEYS[\s\S]*"hmmt-2005-february-algebra-2":\{"format":"expr","answer":"\\\\frac\{3\}\{2\}"\}/,
    );
    expect(keys).not.toMatch(/"amc10-2023a-5"/);
    const exams = readJson(join(paths.generatedDir, 'exams.json')) as Json[];
    const e = exams.find((x) => x.exam_id === 'amc10-2023a') as Json;
    expect((e.problems as Json[]).map((p) => p.has_text)).toEqual([true, true, true, false, false]);
    const meta = readJson(join(paths.generatedDir, 'meta.json')) as Json;
    const bank = readJson(join(paths.publicDir, 'idx', String(meta.idx_version), 'amc10.json')) as number[][];
    expect(bank.map((t) => t[3])).toEqual([1, 2, 3]);
  });

  it('a second run changes nothing', async () => {
    const again = await runTrivialImport({
      data,
      out,
      reportDir: reports,
      cacheDir: join(scratch, 'cache'),
      date: '2026-12-01',
      quiet: true,
      skipChecks: true,
      auditCounts: false,
    });
    expect(again.writtenFiles).toEqual([]);
    expect(again.removed).toBe(0);
  });
});
