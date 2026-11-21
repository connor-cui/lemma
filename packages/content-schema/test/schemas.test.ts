import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  allowedVariants,
  aopsProblemUrlTemplate,
  ContentSchemaError,
  ExamSchema,
  examIdFor,
  examLabel,
  expectedAopsSlug,
  expectedLivePath,
  GrantsFileSchema,
  KeySchema,
  LinksConfigSchema,
  ProblemSchema,
  parseExamId,
  parseYaml,
  TaxonomySchema,
  validate,
} from '../src/index';

const FIX = join(import.meta.dirname, '..', '..', '..', 'fixtures', 'content');
const readYaml = (rel: string) => parseYaml(readFileSync(join(FIX, rel), 'utf8'), rel);

const baseExam = (over: Record<string, unknown> = {}) => ({
  exam_id: 'amc10-2021fa',
  contest: 'amc10',
  year: 2021,
  variant: 'fa',
  label: '2021 Fall AMC 10A',
  n_problems: 25,
  answer_format: 'mc5',
  tagged_by: 'fixture',
  tagged_at: '2026-11-17',
  problems: Array.from({ length: 25 }, (_, i) => ({ n: i + 1 })),
  ...over,
});

describe('eras', () => {
  it('knows which variants existed', () => {
    expect(allowedVariants('amc10', 2001)).toEqual(['']);
    expect(allowedVariants('amc12', 2002)).toEqual(['a', 'b', 'p']);
    expect(allowedVariants('amc12', 2003)).toEqual(['a', 'b']);
    expect(allowedVariants('amc10', 2021)).toEqual(['a', 'b', 'fa', 'fb']);
    expect(allowedVariants('aime', 1999)).toEqual(['']);
    expect(allowedVariants('aime', 2000)).toEqual(['i', 'ii']);
    expect(allowedVariants('amc8', 2021)).toEqual([]);
    expect(allowedVariants('amc10', 1999)).toEqual([]);
  });

  it('builds AoPS slugs per era (§4.3)', () => {
    expect(expectedAopsSlug('amc10', 2019, 'a')).toBe('2019_AMC_10A_Problems');
    expect(expectedAopsSlug('amc8', 2019, '')).toBe('2019_AMC_8_Problems');
    expect(expectedAopsSlug('aime', 2023, 'i')).toBe('2023_AIME_I_Problems');
    expect(expectedAopsSlug('amc12', 2001, '')).toBe('2001_AMC_12_Problems');
    expect(expectedAopsSlug('amc10', 2000, '')).toBe('2000_AMC_10_Problems');
    expect(expectedAopsSlug('amc10', 2021, 'fa')).toBe('2021_Fall_AMC_10A_Problems');
    expect(expectedAopsSlug('amc12', 2021, 'fb')).toBe('2021_Fall_AMC_12B_Problems');
    expect(expectedAopsSlug('aime', 1995, '')).toBe('1995_AIME_Problems');
    expect(expectedAopsSlug('amc12', 2001, 'a')).toBeNull();
    expect(expectedAopsSlug('aime', 1995, 'i')).toBeNull();
    expect(expectedAopsSlug('amc10', 2020, 'fa')).toBeNull();
  });

  it('builds LIVE paths and URL templates', () => {
    expect(expectedLivePath('amc10', 2025, 'a')).toBe('/past-contests/amc10/2025A');
    expect(expectedLivePath('amc8', 2025, '')).toBe('/past-contests/amc8/2025');
    expect(aopsProblemUrlTemplate('2023_AMC_10A_Problems')).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems/Problem_{n}',
    );
  });

  it('labels and ids round-trip', () => {
    expect(examLabel('amc10', 2021, 'fb')).toBe('2021 Fall AMC 10B');
    expect(examLabel('aime', 2024, 'ii')).toBe('2024 AIME II');
    expect(examLabel('amc12', 2001, '')).toBe('2001 AMC 12');
    for (const id of [
      'amc8-2024',
      'amc10-2023a',
      'amc12-2023b',
      'aime-2024i',
      'aime-2024ii',
      'amc10-2021fa',
      'amc12-2001',
    ]) {
      const p = parseExamId(id);
      expect(p).not.toBeNull();
      if (p) expect(examIdFor(p.contest, p.year, p.variant)).toBe(id);
    }
  });
});

describe('exam schema', () => {
  it('accepts a 2021 Fall exam and a pre-2002 exam without a variant', () => {
    expect(ExamSchema.parse(baseExam()).variant).toBe('fa');
    const old = ExamSchema.parse(
      baseExam({ exam_id: 'amc12-2001', contest: 'amc12', year: 2001, variant: '', label: '2001 AMC 12' }),
    );
    expect(old.variant).toBe('');
    const aime = ExamSchema.parse(
      baseExam({
        exam_id: 'aime-1995',
        contest: 'aime',
        year: 1995,
        variant: '',
        label: '1995 AIME',
        n_problems: 15,
        answer_format: 'int_0_999',
        problems: Array.from({ length: 15 }, (_, i) => ({ n: i + 1 })),
      }),
    );
    expect(aime.links).toBeNull();
  });

  it('rejects a variant the era did not have, and a mismatched id', () => {
    expect(
      ExamSchema.safeParse(baseExam({ exam_id: 'amc12-2001a', contest: 'amc12', year: 2001, variant: 'a' }))
        .success,
    ).toBe(false);
    expect(ExamSchema.safeParse(baseExam({ exam_id: 'amc10-2021a' })).success).toBe(false);
    expect(ExamSchema.safeParse(baseExam({ problems: [{ n: 1 }] })).success).toBe(false);
  });

  it('defaults the AoPS problem template and keeps verification records', () => {
    const e = ExamSchema.parse(
      baseExam({
        links: { aops: { slug: '2021_Fall_AMC_10A_Problems', verified_by: 'me', verified_at: '2026-11-17' } },
      }),
    );
    expect(e.links?.aops?.problem_tpl).toBe('{slug}/Problem_{n}');
    expect(e.links?.enabled).toBe(true);
    expect(e.links?.live).toBeNull();
  });
});

describe('fixture content parses', () => {
  it('grants, links and taxonomy', () => {
    const g = validate(GrantsFileSchema, readYaml('rights/grants.yaml'));
    expect(g.grants.map((x) => x.id)).toEqual([
      'own',
      'facts',
      'own-solutions',
      'aops-wiki-maa',
      'aops-wiki-imo',
    ]);
    expect(validate(LinksConfigSchema, readYaml('links.yaml')).aops_enabled).toBe(true);
    const t = validate(TaxonomySchema, readYaml('taxonomy.yaml'));
    expect(new Set(t.topics.map((x) => x.id)).size).toBe(t.topics.length);
  });

  it('exams and placeholder keys (double entry, AIME answers as strings)', () => {
    for (const id of ['amc10-2023a', 'aime-2024i']) {
      const e = validate(ExamSchema, readYaml(`exams/${id}.yaml`));
      expect(e.problems).toHaveLength(e.n_problems);
      expect(e.links?.aops?.verified_by).toBe('fixture');
      const k = validate(KeySchema, readYaml(`keys/${id}.yaml`));
      expect(k.grade).toBe('placeholder');
      expect(k.entries).toHaveLength(2);
      expect(k.entries[0]?.answers).toEqual(k.entries[1]?.answers);
      for (const a of k.entries[0]?.answers ?? []) expect(typeof a).toBe('string');
    }
  });

  it('Tier O problems, with rights expanded to every layer', () => {
    const files = readdirSync(join(FIX, 'problems'));
    expect(files).toHaveLength(5);
    for (const f of files) {
      const p = validate(ProblemSchema, readYaml(`problems/${f}`));
      expect(p.rights.statement).toBe('own');
      expect(p.rights.solution).toBe('own');
      expect(p.hints).toHaveLength(2);
      expect(p.status).toBe('approved');
    }
  });

  it('reports every schema issue with its path', () => {
    try {
      validate(ProblemSchema, { id: 'bad' }, 'x.yaml');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentSchemaError);
      expect((e as ContentSchemaError).issues.some((i) => i.startsWith('id:'))).toBe(true);
    }
  });

  it('parses YAML safely (no duplicate keys)', () => {
    expect(() => parseYaml('a: 1\na: 2\n')).toThrow(ContentSchemaError);
  });
});
