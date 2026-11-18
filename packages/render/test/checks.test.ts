import { crc32, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  DiagramSchema,
  ExamSchema,
  type Grant,
  KeySchema,
  ProblemSchema,
} from '../../content-schema/src/index';
import {
  c10,
  c11,
  c12,
  c18,
  c19,
  checksHash,
  decodePng,
  encodePng,
  labelPxRendered,
  PLATE_RGB,
  prepareFields,
  runC20,
  solidImage,
  type TierBRecord,
  type TierORecord,
} from '../src/index';

const GRANTS: Grant[] = [
  {
    id: 'own',
    kind: 'own',
    holder: 'us',
    basis: 'own_cc_by_sa',
    covers: ['metadata', 'statement', 'choices', 'diagram', 'solution', 'hint'],
    tiers: ['O'],
    attribution: 'Original problem © the Trainer contributors, CC BY-SA 4.0',
    revoked_at: null,
  },
  {
    id: 'facts',
    kind: 'none',
    holder: 'MAA',
    basis: 'fact',
    covers: ['metadata'],
    tiers: ['B'],
    attribution: '{label} Problem #{n} © Mathematical Association of America',
  },
];

function tierB(
  examId: string,
  slug: string | null,
  opts: { verified?: boolean; fixtureMode?: boolean; live?: boolean } = {},
): TierBRecord {
  const m = /^(amc8|amc10|amc12|aime)-(\d{4})([a-z]*)$/.exec(examId);
  if (!m) throw new Error(examId);
  const contest = m[1] as 'amc8' | 'amc10' | 'amc12' | 'aime';
  const n = contest === 'aime' ? 15 : 25;
  const exam = ExamSchema.parse({
    exam_id: examId,
    contest,
    year: Number(m[2]),
    variant: m[3],
    label: examId,
    n_problems: n,
    answer_format: contest === 'aime' ? 'int_0_999' : 'mc5',
    tagged_by: 't',
    tagged_at: '2026-11-17',
    links: {
      enabled: true,
      aops: slug
        ? {
            slug,
            verified_by: opts.verified === false ? null : 'tester',
            verified_at: opts.verified === false ? null : '2026-11-17',
          }
        : null,
    },
    problems: Array.from({ length: n }, (_, i) => ({ n: i + 1 })),
  });
  return {
    kind: 'tier_b',
    id: examId,
    file: `${examId}.yaml`,
    exam,
    key: null,
    keyFile: null,
    grants: GRANTS,
    fixtureMode: opts.fixtureMode ?? true,
    links: { aops_enabled: true, live_enabled: opts.live ?? false },
  };
}

describe('C18 link slugs per era (AT-M1-21)', () => {
  const cases: [string, string, 'pass' | 'fail'][] = [
    ['amc10-2023a', '2023_AMC_10A_Problems', 'pass'],
    ['amc10-2021fa', '2021_Fall_AMC_10A_Problems', 'pass'],
    ['amc12-2021fb', '2021_Fall_AMC_12B_Problems', 'pass'],
    ['amc10-2021fa', '2021_AMC_10A_Problems', 'fail'],
    ['amc10-2021a', '2021_AMC_10A_Problems', 'pass'],
    ['amc12-2001', '2001_AMC_12_Problems', 'pass'],
    ['amc12-2001', '2001_AMC_12A_Problems', 'fail'],
    ['amc10-2000', '2000_AMC_10_Problems', 'pass'],
    ['aime-1995', '1995_AIME_Problems', 'pass'],
    ['aime-1995', '1995_AIME_I_Problems', 'fail'],
    ['aime-2024i', '2024_AIME_I_Problems', 'pass'],
    ['aime-2024ii', '2024_AIME_I_Problems', 'fail'],
    ['amc8-2019', '2019_AMC_8_Problems', 'pass'],
  ];
  for (const [id, slug, want] of cases) {
    it(`${id} with ${slug} → ${want}`, () => {
      expect(c18(tierB(id, slug)).result).toBe(want);
    });
  }

  it('fails an unverified slug, and the exam ships without links', () => {
    const r = c18(tierB('amc10-2023a', '2023_AMC_10A_Problems', { verified: false }));
    expect(r.result).toBe('fail');
    expect(r.message).toMatch(/ships without links/);
  });

  it('accepts verified_by "fixture" only under fixtures/', () => {
    const rec = tierB('amc10-2023a', '2023_AMC_10A_Problems', { fixtureMode: false });
    rec.exam.links = {
      enabled: true,
      aops: {
        slug: '2023_AMC_10A_Problems',
        problem_tpl: '{slug}/Problem_{n}',
        verified_by: 'fixture',
        verified_at: '2026-11-17',
      },
      live: null,
    };
    expect(c18(rec).result).toBe('fail');
  });

  it('fails a missing slug while links are enabled, and passes when links are disabled', () => {
    expect(c18(tierB('amc10-2023a', null)).result).toBe('fail');
    const off = tierB('amc10-2023a', null);
    off.exam.links = null;
    expect(c18(off).result).toBe('pass');
  });

  it('checks LIVE paths when LIVE links are enabled', () => {
    const rec = tierB('amc10-2023a', '2023_AMC_10A_Problems', { live: true });
    expect(c18(rec).result).toBe('fail');
    rec.exam.links = {
      enabled: true,
      aops: rec.exam.links?.aops ?? null,
      live: {
        path: '/past-contests/amc10/2023A',
        problem_tpl: '{path}/problem/{n}',
        verified_by: 'tester',
        verified_at: '2026-11-17',
      },
    };
    expect(c18(rec).result).toBe('pass');
  });
});

describe('C11 key grade', () => {
  const key = (grade: string) =>
    KeySchema.parse({
      exam_id: 'amc10-2023a',
      grade,
      entries: [1, 2].map((k) => ({
        entered_by: `p${k}`,
        booklet_sha256: null,
        answers: Array(25).fill('A'),
      })),
    });
  it('accepts placeholder keys only under fixtures/', () => {
    const rec = tierB('amc10-2023a', null);
    rec.key = key('placeholder');
    expect(c11(rec).result).toBe('pass');
    rec.fixtureMode = false;
    expect(c11(rec).result).toBe('fail');
  });
  it('requires booklet hashes for official grades', () => {
    const rec = tierB('amc10-2023a', null);
    rec.key = key('official_double');
    expect(c11(rec).message).toMatch(/booklet_sha256/);
  });
});

function tierO(overrides: Record<string, unknown> = {}): TierORecord {
  const problem = ProblemSchema.parse({
    id: 'o-0100',
    tier: 'O',
    format: 'int_0_999',
    status: 'approved',
    published: true,
    rights: 'own',
    statement: 'What is \\(300 + 15\\)?',
    choices: null,
    answer: 315,
    hints: [{ level: 1, src: 'Add.' }],
    solution: { src: 'It is \\(315\\).' },
    intended_band: { contest: 'amc10', n: 1 },
    program: 'on_ramp',
    author: 'a',
    created_at: '2026-11-17',
    ...overrides,
  });
  return {
    kind: 'tier_o',
    id: problem.id,
    file: 'x.yaml',
    problem,
    fields: prepareFields(problem),
    diagrams: [],
    screenshots: [],
    grants: GRANTS,
    fixtureMode: true,
    snapshot: null,
  };
}

describe('C10, C12 and the checks hash', () => {
  it('C10 passes when a 3-digit answer is absent from the statement', () => {
    expect(c10(tierO()).result).toBe('pass');
    expect(c10(tierO({ statement: 'What is \\(N\\) if \\(N = 315\\)?' })).result).toBe('fail');
  });

  it('C10 fails \\boxed in a statement', () => {
    expect(c10(tierO({ statement: 'Find \\(\\boxed{x}\\).' })).result).toBe('fail');
  });

  it('C12 fails a revoked grant', () => {
    const rec = tierO();
    rec.grants = GRANTS.map((g) => (g.id === 'own' ? { ...g, revoked_at: '2026-01-01' } : g));
    expect(c12(rec, '2026-11-17').result).toBe('fail');
    expect(c12(tierO(), '2026-11-17').result).toBe('pass');
  });

  it('checksHash ignores order but not content', () => {
    const a = { record: 'r', check: 'C01' as const, result: 'pass' as const, message: 'm' };
    const b = { record: 'r', check: 'C02' as const, result: 'warn' as const, message: 'n' };
    expect(checksHash([a, b])).toBe(checksHash([b, a]));
    expect(checksHash([a, b])).not.toBe(checksHash([a, { ...b, result: 'fail' }]));
  });
});

describe('C19 label size formula', () => {
  it('uses label × min(325 / W, 2) (CONTRACTS round-A rule 3); units cancel', () => {
    // 325 = 343 − 18 px of plate chrome. A 325-unit figure renders at 1:1.
    expect(labelPxRendered(9, 325)).toBeCloseTo(9, 9);
    expect(labelPxRendered(7.5, 180)).toBeCloseTo((7.5 * 325) / 180, 9);
  });

  it('warns below 11 px using recorded build metadata', () => {
    const rec = tierO();
    const meta = DiagramSchema.parse({
      n: 1,
      role: 'statement',
      file: 'd.svg',
      sha256: '0'.repeat(64),
      mime: 'image/png',
      width: 400,
      height: 200,
      source: 'asy',
      method: 'compiled',
      derived_from: null,
      variant: 'default',
      natural_width_pt: 300,
      label_pt_min: 7,
      not_to_scale: false,
      not_to_scale_reviewed: true,
      not_to_scale_evidence: 'Drawn to scale from the stated coordinates.',
      alt: 'alt text here',
      long_desc: [],
      alt_author: 'a',
      alt_reviewed_by: 'b',
      alt_gives_away_answer: false,
      validation_status: 'human_approved',
      reviewed_by: [],
    });
    rec.diagrams = [{ meta: { ...meta }, display: { path: 'd', bytes: null }, original: null }];
    expect(c19(rec).result).toBe('warn');
    rec.diagrams = [
      // 11 pt in a 300 pt figure: 11 × 325 / 400 px ≈ 11.9 px (10 pt would be 10.8 px and warn).
      { meta: { ...meta, label_pt_min: 11 }, display: { path: 'd', bytes: null }, original: null },
    ];
    expect(c19(rec).result).toBe('pass');
  });
});

/** Encodes RGBA rows with a given PNG filter type, to exercise the decoder's unfiltering. */
function encodeFiltered(img: { width: number; height: number; data: Uint8Array }, filter: number): Buffer {
  const base = encodePng(img);
  const stride = img.width * 4;
  const raw = Buffer.alloc((stride + 1) * img.height);
  for (let y = 0; y < img.height; y++) {
    raw[y * (stride + 1)] = filter;
    for (let x = 0; x < stride; x++) {
      const v = img.data[y * stride + x] ?? 0;
      const a = x >= 4 ? (img.data[y * stride + x - 4] ?? 0) : 0;
      const b = y > 0 ? (img.data[(y - 1) * stride + x] ?? 0) : 0;
      const c = y > 0 && x >= 4 ? (img.data[(y - 1) * stride + x - 4] ?? 0) : 0;
      let pred = 0;
      if (filter === 1) pred = a;
      else if (filter === 2) pred = b;
      else if (filter === 3) pred = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      raw[y * (stride + 1) + 1 + x] = (v - pred) & 0xff;
    }
  }
  // Replace the IDAT chunk of the filter-0 encoding.
  const idat = deflateSync(raw);
  const ihdrEnd = 8 + 25;
  const head = base.subarray(0, ihdrEnd);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(idat.length);
  const type = Buffer.from('IDAT');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([type, idat])) >>> 0);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([head, len, type, idat, crc, iend]);
}

describe('PNG codec and C20 (runC20 over a supplied screenshot)', () => {
  const plate = { x: 10, y: 20, width: 120, height: 80 };
  const lightPlate = () =>
    solidImage(
      200,
      140,
      [0x15, 0x16, 0x1a],
      [
        { ...plate, color: [0x6e, 0x73, 0x7d] },
        {
          x: plate.x + 1,
          y: plate.y + 1,
          width: plate.width - 2,
          height: plate.height - 2,
          color: [...PLATE_RGB] as [number, number, number],
        },
        { x: 40, y: 55, width: 60, height: 2, color: [0, 0, 0] },
      ],
    );

  it('round-trips and decodes every filter type', () => {
    const img = lightPlate();
    for (const f of [0, 1, 2, 3, 4]) {
      const back = decodePng(encodeFiltered(img, f));
      expect(back.width).toBe(200);
      expect(Buffer.from(back.data).equals(Buffer.from(img.data)), `filter ${f}`).toBe(true);
    }
  });

  it('passes when the plate corners are #FBFAF7', () => {
    expect(runC20(encodePng(lightPlate()), plate).result).toBe('pass');
  });

  it('fails when the plate is dark', () => {
    const dark = solidImage(200, 140, [0x15, 0x16, 0x1a]);
    const r = runC20(encodePng(dark), plate);
    expect(r.result).toBe('fail');
    expect(r.check).toBe('C20');
  });

  it('honours the device pixel ratio', () => {
    const img = solidImage(
      400,
      280,
      [0x15, 0x16, 0x1a],
      [{ x: 22, y: 42, width: 236, height: 156, color: [...PLATE_RGB] as [number, number, number] }],
    );
    expect(runC20(encodePng(img), plate, { devicePixelRatio: 2 }).result).toBe('pass');
    expect(runC20(encodePng(img), plate).result).toBe('fail');
  });

  it('fails a non-PNG buffer without throwing', () => {
    expect(runC20(Buffer.from('not a png'), plate).result).toBe('fail');
  });
});
