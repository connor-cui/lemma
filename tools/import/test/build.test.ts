import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ackId,
  DOMPURIFY_VERSION,
  prepareFields,
  runChecks,
  type TierCRecord,
  type TierORecord,
} from '@trainer/render';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildFamilies, FLAG, maskOf, toTuple } from '../../index-builder/src/index';
import { build, dMilli, equivFor, katexVersionMismatch, storedD } from '../src/build';
import { loadContent } from '../src/content';
import * as core from '../src/core-adapter';
import { gateTierB, gateTierO } from '../src/gate';
import { DEFAULT_BUILD_PATHS, FIXTURE_CONTENT_DIR, scratchBuildPaths, WEB_DIR } from '../src/paths';
import { listFiles, scanPublic } from '../src/scan';

type Json = Record<string, unknown>;
const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

// REN-B-13: the build under test writes into a scratch directory, never into apps/web.
const scratch = mkdtempSync(join(tmpdir(), 'trainer-build-test-'));
const P = scratchBuildPaths(scratch);
const { buildDir: BUILD_DIR, generatedDir: GENERATED_DIR, publicDir: PUBLIC_DIR, keysFile: KEYS_FILE } = P;
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** mtimes of the real web outputs, to prove the test build leaves them alone. */
function realOutputStamps(): Record<string, number> {
  const files = [
    ...listFiles(DEFAULT_BUILD_PATHS.generatedDir),
    ...listFiles(join(DEFAULT_BUILD_PATHS.publicDir, 'idx')),
    ...listFiles(join(DEFAULT_BUILD_PATHS.publicDir, 'd')),
    DEFAULT_BUILD_PATHS.keysFile,
  ].filter((f) => existsSync(f));
  return Object.fromEntries(files.map((f) => [f, statSync(f).mtimeMs]));
}

describe('content:build on the M1 fixtures', () => {
  let summary: Awaited<ReturnType<typeof build>>;
  let before: Record<string, number>;
  beforeAll(async () => {
    before = realOutputStamps();
    summary = await build({ quiet: true, paths: P, contentDir: FIXTURE_CONTENT_DIR });
  }, 120_000);

  it('REN-B-13: builds into the scratch directory and leaves apps/web untouched', () => {
    expect(realOutputStamps()).toEqual(before);
    for (const o of summary.outputs) expect(relative(scratch, o.path).startsWith('..')).toBe(false);
    expect(existsSync(join(GENERATED_DIR, 'problems.json'))).toBe(true);
  });

  it('succeeds and publishes all five originals and both exams', () => {
    expect(summary.blocked).toEqual([]);
    expect(summary.ok).toBe(true);
    const problems = readJson(join(GENERATED_DIR, 'problems.json')) as Json[];
    expect(problems.filter((p) => p.tier === 'O').map((p) => p.id)).toEqual([
      'o-0001',
      'o-0002',
      'o-0003',
      'o-0004',
      'o-0005',
    ]);
    const exams = readJson(join(GENERATED_DIR, 'exams.json')) as Json[];
    // M2 adds the three SYNTHETIC Tier C fixture exams (variant z).
    expect(exams.map((e) => e.exam_id)).toEqual([
      'aime-1999z',
      'aime-2024i',
      'amc10-1999z',
      'amc10-2023a',
      'imo-1999z',
    ]);
  });

  it('writes problems.json in the contract shape, without answers, hints or solutions', () => {
    const problems = (readJson(join(GENERATED_DIR, 'problems.json')) as Json[]).filter((p) => p.tier === 'O');
    for (const p of problems) {
      expect(Object.keys(p).sort()).toEqual(
        [
          'attribution_html',
          'choices',
          'diagrams',
          'difficulty',
          'format',
          'id',
          'idx',
          'slug',
          'statement_html',
          'techniques',
          'tier',
          'topics',
        ].sort(),
      );
      expect(Object.keys(p.difficulty as Json).sort()).toEqual(['b', 'd', 'equiv', 'sd', 'state']);
      expect((p.difficulty as Json).state).toBe('rough');
    }
    const o4 = problems.find((p) => p.id === 'o-0004') as Json;
    const d = (o4.diagrams as Json[])[0] as Json;
    expect(d.not_to_scale).toBe(true);
    expect(d.tap_to_enlarge).toBe(true);
    // DIA-B-02 support: the smallest label at natural size, so the zoom can reach 11 px.
    expect(d.label_px_natural).toBe(11);
    expect(String(d.url)).toMatch(/^\/d\/[0-9a-f]{64}\.svg$/);
    expect(existsSync(join(PUBLIC_DIR, String(d.url)))).toBe(true);
    expect(String(o4.attribution_html)).toContain('rel="license noopener noreferrer"');
    const o5 = problems.find((p) => p.id === 'o-0005') as Json;
    for (const x of o5.diagrams as Json[]) expect(x.label_px_natural).toBeNull();
  });

  it('writes exams.json with era-correct AoPS links (C18 passed)', () => {
    const exams = readJson(join(GENERATED_DIR, 'exams.json')) as Json[];
    const a = exams.find((e) => e.exam_id === 'amc10-2023a') as Json;
    expect(a.links).toEqual({
      aops_exam_url: 'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems',
      aops_solution_url_template:
        'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems/Problem_{n}',
    });
    expect(a.key_grade).toBe('placeholder');
    expect((a.problems as Json[]).length).toBe(25);
    const i = exams.find((e) => e.exam_id === 'aime-2024i') as Json;
    expect((i.links as Json).aops_exam_url).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2024_AIME_I_Problems',
    );
  });

  it('writes the bank index tuples per family under idx/v<hash>/', () => {
    const meta = readJson(join(GENERATED_DIR, 'meta.json')) as Json;
    expect(Object.keys(meta).sort()).toEqual(['built_at', 'content_hash', 'idx_version', 'release_id']);
    const dir = join(PUBLIC_DIR, 'idx', String(meta.idx_version));
    expect(readdirSync(dir).sort()).toEqual([
      'ahsme.json',
      'aime.json',
      'ajhsme.json',
      'amc10.json',
      'amc12.json',
      'amc8.json',
      'bmt.json',
      'cmimc.json',
      'cmm.json',
      'cmwmc.json',
      'dmm.json',
      'gim.json',
      'hmmt.json',
      'imo.json',
      'mmaths.json',
      'orig.json',
      'pumac.json',
      'smt.json',
      'usajmo.json',
      'usamo.json',
    ]);
    const amc10 = readJson(join(dir, 'amc10.json')) as number[][];
    // amc10-2023a (Tier B) + amc10-1999z (synthetic Tier C).
    expect(amc10).toHaveLength(50);
    for (const t of amc10) expect(t).toHaveLength(9);
    expect(amc10[0]?.[1]).toBe(2023);
    expect(amc10[0]?.[2]).toBe(1); // variant a
    expect((amc10[0]?.[8] ?? 0) & FLAG.placeholderKey).toBe(FLAG.placeholderKey);
    expect(readJson(join(dir, 'orig.json'))).toHaveLength(5);
  });

  it('GRD-B-03: every bank tuple carries dMilli = difficulty.d × 1000 of problems.json/exams.json', () => {
    const meta = readJson(join(GENERATED_DIR, 'meta.json')) as Json;
    const dir = join(PUBLIC_DIR, 'idx', String(meta.idx_version));
    const problems = readJson(join(GENERATED_DIR, 'problems.json')) as Json[];
    const exams = readJson(join(GENERATED_DIR, 'exams.json')) as Json[];
    const dByIdx = new Map<number, number>();
    for (const p of problems) dByIdx.set(p.idx as number, (p.difficulty as Json).d as number);
    for (const e of exams)
      for (const q of e.problems as Json[]) dByIdx.set(q.idx as number, (q.difficulty as Json).d as number);
    let n = 0;
    for (const f of readdirSync(dir)) {
      for (const t of readJson(join(dir, f)) as number[][]) {
        const d = dByIdx.get(t[0] as number);
        expect(d).toBeDefined();
        expect(t[6]).toBe(Math.round((d as number) * 1000));
        // Decoding gives back exactly the stored D, so the bank and the page round the same value.
        expect((t[6] as number) / 1000).toBe(d);
        n += 1;
      }
    }
    expect(n).toBe(dByIdx.size);
    // 45 M1 items + 46 synthetic Tier C items (M2).
    expect(n).toBe(91);
    const tax = readJson(join(GENERATED_DIR, 'taxonomy.json')) as Json;
    expect((tax.tuple as string[])[6]).toBe('dMilli');
    // The tie cases from the review: half-up d20 moved these across a display boundary.
    for (const d of [0.125, 0.251, 1.26, 2.375, 9.999]) expect(dMilli(d) / 1000).toBe(d);
  });

  it('writes Worker-only keys and solutions for every published problem', () => {
    const ts = readFileSync(KEYS_FILE, 'utf8');
    expect(ts).toContain('export const KEYS');
    expect(ts).toContain('export const EXAMS');
    expect(ts).toContain('export const SOLUTIONS');
    expect(ts).toContain('"o-0002": {\n      "format": "int_0_999",\n      "answer": "45"');
    expect(DEFAULT_BUILD_PATHS.keysFile.startsWith(join(WEB_DIR, 'src', 'lib'))).toBe(true);
  });

  it('AT-M1-03: public outputs carry no answers or solution text', () => {
    const content = loadContent(FIXTURE_CONTENT_DIR);
    const files = [...listFiles(GENERATED_DIR), ...listFiles(PUBLIC_DIR)];
    expect(scanPublic(files, P.webDir, content.problems)).toEqual([]);
    const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(all).not.toContain('Since \\(3600');
    expect(all).not.toMatch(/"answer"/);
  });

  it('the static scan does catch a leak', () => {
    const content = loadContent(FIXTURE_CONTENT_DIR);
    const tmp = join(BUILD_DIR, 'scan-probe');
    // A JSON file with an answer key and a sentence of o-0004's solution.
    const leak = { answer: 'D', note: 'Since AD = DC, triangle ADC is isosceles with' };
    mkdirSync(tmp, { recursive: true });
    writeFileSync(join(tmp, 'leak.json'), JSON.stringify(leak));
    const findings = scanPublic([join(tmp, 'leak.json')], BUILD_DIR, content.problems);
    expect(findings.some((f) => /forbidden key/.test(f.problem))).toBe(true);
    expect(findings.some((f) => /solution\/hint text of o-0004/.test(f.problem))).toBe(true);
    rmSync(tmp, { recursive: true, force: true });
  });

  it('writes build/content.sqlite with the Appendix A.1 tables', () => {
    const db = new DatabaseSync(join(BUILD_DIR, 'content.sqlite'));
    const count = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
    // M1: 45 problems (40 exam slots + 5 originals); M2 adds the synthetic exams' 46 slots, whose
    // keys (40; the proof exam has none) are aops_import.
    expect(count('problem')).toBe(91);
    expect(count('problem_slot')).toBe(86);
    expect(count('answer_key')).toBe(85);
    expect(count('contest_exam')).toBe(5);
    expect(count('exam_link')).toBe(2);
    expect(count('diagram')).toBe(7);
    expect(count('solution')).toBe(15);
    expect(count('check_result')).toBeGreaterThan(60);
    expect(() => db.exec("UPDATE source_record SET notes = 'x'")).toThrow(/immutable/);
    // REN-B-11b: derived files record the sanitizer actually loaded, not a hard-coded version.
    const tc = db.prepare('SELECT toolchain_json FROM diagram_asset LIMIT 1').get() as
      | { toolchain_json: string }
      | undefined;
    expect(tc).toBeDefined();
    expect(JSON.parse(tc?.toolchain_json ?? '{}').sanitizer).toBe(`dompurify@${DOMPURIFY_VERSION}`);
    db.close();
  });

  it('stores unrounded D and an equivalent of the displayed D (GRD-A-01/02/14)', () => {
    const problems = readJson(join(GENERATED_DIR, 'problems.json')) as Json[];
    const exams = readJson(join(GENERATED_DIR, 'exams.json')) as Json[];
    const tables = readJson(join(GENERATED_DIR, 'equivalents.json')) as core.EquivalentsTable[];
    const all = [
      ...problems.map((p) => p.difficulty as Json),
      ...exams.flatMap((e) => (e.problems as Json[]).map((q) => q.difficulty as Json)),
    ];
    // Not every stored D sits on the 0.25 grid: it is the unrounded clamped value, 3 decimals.
    expect(all.some((d) => Math.abs((d.d as number) * 4 - Math.round((d.d as number) * 4)) > 1e-9)).toBe(
      true,
    );
    for (const d of all) expect(Math.round((d.d as number) * 1000)).toBeCloseTo((d.d as number) * 1000, 6);
    // storedD is core.toDisplayStored (unrounded clamped D, 3 decimals).
    expect(storedD(0.123456)).toBe(core.toDisplayStored(0.123456));
    // equiv is the equivalent of the value the badge shows: displayForState(d, state).
    const a10 = exams.find((e) => e.exam_id === 'amc10-2023a') as Json;
    const table = tables.find((t) => t.contest === 'amc10') as core.EquivalentsTable;
    for (const q of a10.problems as Json[]) {
      const d = q.difficulty as Json;
      const own = { contest: 'amc10' as const, n: q.n as number, state: 'rough' as const };
      expect(d.equiv).toBe(core.positionEquivalent(core.displayForState(d.d as number, 'rough'), table, own));
      expect(d.equiv).toBe(equivFor(d.d as number, 'rough', table, own));
    }
  });

  it("UI-B-07: no exam item's equiv contradicts its own contest and number", () => {
    const exams = readJson(join(GENERATED_DIR, 'exams.json')) as Json[];
    const labels: Record<string, string> = {
      amc8: 'AMC 8',
      amc10: 'AMC 10',
      amc12: 'AMC 12',
      aime: 'AIME',
      usamo: 'USAMO',
      usajmo: 'USAJMO',
      imo: 'IMO',
    };
    let n = 0;
    for (const e of exams) {
      const label = labels[e.contest as string] as string;
      for (const q of e.problems as Json[]) {
        const d = q.difficulty as Json;
        const equiv = String(d.equiv);
        // Never "above/below <own contest> #k" for the item's own contest.
        expect(equiv).not.toMatch(new RegExp(`^(above|below) ${label} #`));
        // A rough rating is the position prior: it reads as the item's own number.
        if (d.state === 'rough') expect(equiv).toBe(`about ${label} #${q.n}`);
        n += 1;
      }
    }
    expect(n).toBe(86);
  });

  it('publishes choice diagrams in diagrams[] with their roles (DIA-A-05)', () => {
    const problems = readJson(join(GENERATED_DIR, 'problems.json')) as Json[];
    const o5 = problems.find((p) => p.id === 'o-0005') as Json;
    expect((o5.diagrams as Json[]).map((d) => d.role)).toEqual([
      'choice_A',
      'choice_B',
      'choice_C',
      'choice_D',
      'choice_E',
    ]);
    for (const d of o5.diagrams as Json[]) expect(existsSync(join(PUBLIC_DIR, String(d.url)))).toBe(true);
    expect((o5.choices as Json[]).map((c) => c.label)).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  it('emits display math with its final scroll-region attributes (REN-A-03)', () => {
    const problems = readJson(join(GENERATED_DIR, 'problems.json')) as Json[];
    const o3 = problems.find((p) => p.id === 'o-0003') as Json;
    expect(String(o3.statement_html)).toContain(
      '<div class="math-display" tabindex="0" role="group" aria-label="Equation (scrolls sideways if wide)">',
    );
  });

  it('REN-B-11a: the web app and the renderer resolve the same KaTeX', () => {
    expect(katexVersionMismatch()).toBeNull();
  });

  it('keeps problem_idx stable across rebuilds', async () => {
    const before = readJson(join(FIXTURE_CONTENT_DIR, 'problem_idx.json'));
    const again = await build({ quiet: true, paths: P, contentDir: FIXTURE_CONTENT_DIR });
    expect(again.ok).toBe(true);
    expect(readJson(join(FIXTURE_CONTENT_DIR, 'problem_idx.json'))).toEqual(before);
  }, 120_000);
});

describe('REN-B-05: the C15 release baseline', () => {
  const content = loadContent(FIXTURE_CONTENT_DIR);
  const results = (rec: TierORecord | TierCRecord) => runChecks(rec);

  it('is frozen for every published original, and every record is unchanged against it', () => {
    const snap = readJson(join(FIXTURE_CONTENT_DIR, 'release', 'render-snapshot.json')) as Record<
      string,
      string
    >;
    // M2: the baseline also covers the published Tier C records (the synthetic fixture exams).
    const published = [
      ...content.problems.filter((p) => p.problem.published).map((p) => p.id),
      ...content.contest.filter((c) => !c.problem.withdrawn).map((c) => c.id),
    ];
    expect(Object.keys(snap).sort()).toEqual(published.sort());
    for (const rec of [...content.problems, ...content.contest]) {
      expect(rec.snapshot).not.toBeNull();
      const c15 = results(rec).find((r) => r.check === 'C15');
      expect(c15?.result).toBe('pass');
      expect(c15?.message).toBe('rendered HTML unchanged since the last release');
    }
  });

  it('lists a record whose render hash really changed, refuses a stale ack and accepts the new id', () => {
    const o1 = content.problems.find((p) => p.id === 'o-0001') as TierORecord;
    // A real change to the rendered output (as a renderer upgrade would make), not a synthetic hash.
    const problem = { ...o1.problem, statement: `${o1.problem.statement} (Give an exact value.)` };
    const changed: TierORecord = { ...o1, problem, fields: prepareFields(problem) };
    const c15 = results(changed).find((r) => r.check === 'C15');
    expect(c15?.result).toBe('warn');
    const prev = (o1.snapshot as Record<string, string>)['o-0001'] as string;
    expect(c15?.message).toContain(`(${prev.slice(0, 12)} → `);
    if (!c15) throw new Error('no C15 row');
    const others = results(changed).filter((r) => r.check !== 'C15');

    // Not acknowledged: blocked, and the record is listed with the id it needs.
    const none = gateTierO(changed, [...others, c15]);
    expect(none.publish).toBe(false);
    expect(none.reasons.join('\n')).toMatch(/C15 warning not acknowledged \(result_id [0-9a-f]{12}\)/);

    // An ack for an earlier change (a different message) is refused.
    const staleId = ackId({ ...c15, message: c15.message.replace(prev.slice(0, 12), '000000000000') });
    const stale = {
      ...changed,
      problem: {
        ...problem,
        acks: [...problem.acks, { check: 'C15', result_id: staleId, by: 'r', note: 'old' }],
      },
    };
    const refused = gateTierO(stale, [...others, c15]);
    expect(refused.publish).toBe(false);
    expect(refused.reasons.join('\n')).toContain(`needs result_id ${ackId(c15)}`);

    // The fresh id publishes.
    const fresh = {
      ...changed,
      problem: {
        ...problem,
        acks: [...problem.acks, { check: 'C15', result_id: ackId(c15), by: 'r', note: 'ok' }],
      },
    };
    expect(gateTierO(fresh, [...others, c15]).reasons).toEqual([]);
  });
});

describe('publish gate', () => {
  const content = loadContent(FIXTURE_CONTENT_DIR);
  const o1 = content.problems.find((p) => p.id === 'o-0001');
  if (!o1) throw new Error('fixture o-0001 missing');

  it('blocks a failing check, an unacknowledged warning and an unapproved diagram', () => {
    const fail = gateTierO(o1, [{ record: 'o-0001', check: 'C06', result: 'fail', message: 'bad' }]);
    expect(fail.publish).toBe(false);
    const warn = gateTierO(o1, [{ record: 'o-0001', check: 'C15', result: 'warn', message: 'changed' }]);
    expect(warn.reasons.join()).toMatch(/C15 warning not acknowledged/);
    // Acks are bound to the exact result (REN-A-12): o-0001's C11 ack carries the id of this message.
    const c11 = {
      record: 'o-0001',
      check: 'C11' as const,
      result: 'warn' as const,
      message: 'no blind solve recorded (§5.4 requires a second solver before release)',
    };
    expect(gateTierO(o1, [c11]).publish).toBe(true);
    const changed = gateTierO(o1, [{ ...c11, message: 'no blind solve recorded (new wording)' }]);
    expect(changed.publish).toBe(false);
    expect(changed.reasons.join()).toMatch(
      /C11 acknowledgement does not match the current result \(needs result_id [0-9a-f]{12}/,
    );
    const draft = { ...o1, problem: { ...o1.problem, status: 'draft' as const } };
    expect(gateTierO(draft, []).reasons).toContain('status is draft, not approved');
    const unreviewed = {
      ...o1,
      problem: {
        ...o1.problem,
        diagrams: o1.problem.diagrams.map((d) => ({ ...d, validation_status: 'unreviewed' as const })),
      },
    };
    expect(gateTierO(unreviewed, []).publish).toBe(false);
  });

  it('REN-B-12: an ack on a truncated list binds to the full list, not the shortened message', () => {
    const base = {
      record: 'o-0001',
      check: 'C19' as const,
      result: 'warn' as const,
      message: 'a; b; c; d; and 1 more',
    };
    const one = { ...base, full: 'a; b; c; d; e' };
    const two = { ...base, full: 'a; b; c; d; E' };
    expect(ackId(one)).not.toBe(ackId(two));
    expect(ackId({ ...base })).not.toBe(ackId(one));
  });

  it('never publishes a field whose math failed to render, whatever the acks say (REN-A-01)', () => {
    const p = { ...o1.problem, statement: 'Let \\(\\char"1F600 = 5\\). What is it?' };
    const rec = { ...o1, problem: p, fields: prepareFields(p) };
    const g = gateTierO(rec, []);
    expect(g.publish).toBe(false);
    expect(g.reasons.join()).toMatch(/statement has 1 math span\(s\) that failed to render/);
  });

  it('ships a Tier B exam without links when only C18 fails', () => {
    const exam = content.exams[0];
    if (!exam) throw new Error('no exam');
    const g = gateTierB(exam, [
      { record: exam.id, check: 'C11', result: 'pass', message: '' },
      { record: exam.id, check: 'C18', result: 'fail', message: 'unverified' },
    ]);
    expect(g.publish).toBe(true);
    expect(g.links).toBe(false);
  });
});

describe('index builder', () => {
  it('builds masks and tuples (dMilli in slot 6, GRD-B-03)', () => {
    expect(maskOf(['b', 'd'], ['a', 'b', 'c', 'd'])).toBe(0b1010);
    expect(() => maskOf(['z'], ['a'])).toThrow();
    const t = toTuple(
      {
        family: 'aime',
        problemIdx: 7,
        year: 2024,
        variant: 'ii',
        number: 3,
        topics: ['a'],
        techniques: [],
        d: 2.263,
        stateCode: 0,
        flags: 2,
      },
      ['a'],
      [],
    );
    expect(t).toEqual([7, 2024, 6, 3, 1, 0, 2263, 0, 2]);
    const fams = buildFamilies([], [], []);
    expect(Object.keys(fams)).toEqual([
      'amc8',
      'amc10',
      'amc12',
      'aime',
      'orig',
      'usamo',
      'usajmo',
      'imo',
      'ahsme',
      'ajhsme',
      'hmmt',
      'pumac',
      'smt',
      'bmt',
      'cmimc',
      'cmm',
      'cmwmc',
      'dmm',
      'mmaths',
      'gim',
    ]);
  });
});
