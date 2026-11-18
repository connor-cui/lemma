// AT-M1-16: surfaceFor over tier × reading source × context (§10.3, §5.3).
import { describe, expect, it } from 'vitest';
import { type ItemMeta, type LoadedPdf, type ReadingSource, surfaceFor } from '../src/index';

const crop14 = [{ page: 3, x0: 60, y0: 300, x1: 550, y1: 480 }];

const tierB: ItemMeta = {
  problemId: 'amc10-2023a-14',
  tier: 'B',
  format: 'mc5',
  contest: 'amc10',
  examId: 'amc10-2023a',
  n: 14,
  primaryTechnique: 'cp.complementary',
  examUrl: 'https://example.org/2023_AMC_10A_Problems',
};
const tierBPlain: ItemMeta = { ...tierB, primaryTechnique: null, hasSolutionLinks: false };
const tierO: ItemMeta = { problemId: 'o-0001', tier: 'O', format: 'int_0_999', slug: 'o-0001' };
const tierM: ItemMeta = { ...tierB, tier: 'M', slug: 'amc10-2023a-14' };

const pdfMatch: LoadedPdf = {
  sha256: 'abc',
  examId: 'amc10-2023a',
  crops: { 14: crop14 },
  hasSolutionMarkers: false,
};
const pdfNoCrop: LoadedPdf = { ...pdfMatch, crops: { 13: crop14 } };
const pdfOtherExam: LoadedPdf = { ...pdfMatch, examId: 'amc10-2022a' };

type Expect = {
  kind: string;
  canTime: string;
  source: string;
  canHint: string;
  canRevealSolution: string;
};

const sources: ReadingSource[] = ['paper', 'pdf', 'web'];

describe('surfaceFor: Tier O and M are always rendered on screen', () => {
  for (const [item, hint] of [
    [tierO, 'ladder'],
    [tierM, 'technique'],
  ] as const) {
    for (const readingSource of sources) {
      for (const inSheet of [false, true]) {
        it(`tier ${item.tier} · ${readingSource} · ${inSheet ? 'sheet' : 'card'}`, () => {
          const s = surfaceFor(item, { readingSource, inSheet, pdf: pdfMatch });
          expect(s).toEqual({
            kind: 'rendered',
            canTime: 'visible_active',
            canHint: hint,
            canRevealSolution: 'inline',
            source: 'on_screen',
            ref: { slug: item.slug },
          });
        });
      }
    }
  }
});

describe('surfaceFor: Tier B by reading source and context', () => {
  const cases: [string, ReadingSource, boolean, LoadedPdf | undefined, Expect][] = [
    [
      'paper · sheet',
      'paper',
      true,
      undefined,
      {
        kind: 'paper',
        canTime: 'exam_total',
        source: 'exam_sheet',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'paper · worksheet',
      'paper',
      false,
      undefined,
      {
        kind: 'paper',
        canTime: 'wall_clock',
        source: 'worksheet',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'pdf with crop · sheet',
      'pdf',
      true,
      pdfMatch,
      {
        kind: 'pdf_crop',
        canTime: 'visible_active',
        source: 'pdf_viewer',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'pdf with crop · worksheet',
      'pdf',
      false,
      pdfMatch,
      {
        kind: 'pdf_crop',
        canTime: 'visible_active',
        source: 'pdf_viewer',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'pdf not loaded · sheet → paper',
      'pdf',
      true,
      undefined,
      {
        kind: 'paper',
        canTime: 'exam_total',
        source: 'exam_sheet',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'pdf without this crop · worksheet → paper',
      'pdf',
      false,
      pdfNoCrop,
      {
        kind: 'paper',
        canTime: 'wall_clock',
        source: 'worksheet',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'pdf of another exam · sheet → paper',
      'pdf',
      true,
      pdfOtherExam,
      {
        kind: 'paper',
        canTime: 'exam_total',
        source: 'exam_sheet',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'web · sheet',
      'web',
      true,
      undefined,
      {
        kind: 'external_page',
        canTime: 'exam_total',
        source: 'web_pointer',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
    [
      'web · worksheet',
      'web',
      false,
      undefined,
      {
        kind: 'external_page',
        canTime: 'none',
        source: 'web_pointer',
        canHint: 'technique',
        canRevealSolution: 'links',
      },
    ],
  ];

  for (const [name, readingSource, inSheet, pdf, want] of cases) {
    it(name, () => {
      const s = surfaceFor(tierB, pdf ? { readingSource, inSheet, pdf } : { readingSource, inSheet });
      expect(s).toMatchObject(want);
    });
  }

  it('refs: pdf crop carries sha and segments; web carries the exam-level URL; paper has none', () => {
    expect(surfaceFor(tierB, { readingSource: 'pdf', inSheet: false, pdf: pdfMatch }).ref).toEqual({
      pdfSha256: 'abc',
      crop: crop14,
    });
    expect(surfaceFor(tierB, { readingSource: 'web', inSheet: true }).ref).toEqual({
      examUrl: tierB.examUrl,
    });
    expect(surfaceFor(tierB, { readingSource: 'paper', inSheet: true }).ref).toEqual({});
  });

  it('no confirmed technique → no hint; no verified links → no solutions', () => {
    for (const readingSource of sources) {
      for (const inSheet of [false, true]) {
        const s = surfaceFor(tierBPlain, { readingSource, inSheet, pdf: pdfMatch });
        expect(s.canHint).toBe('none');
        expect(s.canRevealSolution).toBe('none');
      }
    }
  });
});
