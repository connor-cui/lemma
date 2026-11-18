// Round-B review fixes in @trainer/render (docs/reviews/fixes-B-pipeline.md).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DiagramSchema, type Grant, ProblemSchema } from '../../content-schema/src/index';
import {
  c01,
  c02,
  c07,
  c10,
  c13,
  c14,
  c16,
  c19,
  flatField,
  inspectSvg,
  type LoadedDiagram,
  type MathRenderError,
  nestingDepth,
  oversizedSpacing,
  perceivedText,
  prepareFields,
  refusedChars,
  renderMath,
  sha256Hex,
  type TierORecord,
} from '../src/index';

const ch = (cp: number) => String.fromCodePoint(cp);
const RLO = ch(0x202e);
const PDF = ch(0x202c);
const ZWSP = ch(0x200b);
const FULL = (s: string) => [...s].map((c) => ch((c.codePointAt(0) ?? 0) + 0xfee0)).join('');

const GRANTS: Grant[] = [
  {
    id: 'own',
    kind: 'own',
    holder: 'us',
    basis: 'own_cc_by_sa',
    covers: ['metadata', 'statement', 'choices', 'diagram', 'solution', 'hint'],
    tiers: ['O'],
    attribution: 'Original problem © the Trainer contributors, CC BY-SA 4.0',
  },
];

function tierO(overrides: Record<string, unknown> = {}): TierORecord {
  const problem = ProblemSchema.parse({
    id: 'o-0200',
    tier: 'O',
    format: 'int_0_999',
    status: 'approved',
    published: true,
    rights: 'own',
    statement: 'What is \\(30 + 7\\)?',
    choices: null,
    answer: 37,
    hints: [{ level: 1, src: 'Add.' }],
    solution: { src: 'It is \\(37\\).' },
    intended_band: { contest: 'amc10', n: 1 },
    program: 'on_ramp',
    author: 'a',
    created_at: '2026-11-18',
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

function mc5(statement: string, choices: string[], answer = 'C'): TierORecord {
  return tierO({
    format: 'mc5',
    statement,
    choices: choices.map((src, i) => ({ label: 'ABCDE'[i], src })),
    answer,
  });
}

const enc = new TextEncoder();

function svg(body: string, attrs = 'width="240" height="80" viewBox="0 0 240 80"'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`;
}

function diag(text: string, meta: Record<string, unknown> = {}): LoadedDiagram {
  const bytes = enc.encode(text);
  const m = DiagramSchema.parse({
    n: 1,
    role: 'statement',
    file: 'd.svg',
    sha256: sha256Hex(bytes),
    mime: 'image/svg+xml',
    width: 240,
    height: 80,
    source: 'svg',
    method: 'original',
    labels: ['P', 'Q'],
    not_to_scale: false,
    not_to_scale_reviewed: true,
    not_to_scale_evidence: 'Drawn to scale from the stated coordinates.',
    alt: 'A horizontal segment PQ.',
    alt_author: 'a',
    alt_reviewed_by: 'b',
    alt_gives_away_answer: false,
    validation_status: 'human_approved',
    ...meta,
  });
  return { meta: m, display: { path: 'd.svg', bytes }, original: null };
}

function withDiagram(d: LoadedDiagram, overrides: Record<string, unknown> = {}): TierORecord {
  const rec = tierO({
    statement: 'Segment \\(PQ\\) is drawn below. {{diagram:1}} What is \\(30 + 7\\)?',
    ...overrides,
  });
  rec.diagrams = [d];
  rec.problem.diagrams = [d.meta];
  return rec;
}

const PQ =
  '<line x1="30" y1="40" x2="210" y2="40" stroke="#000"/><text x="24" y="66" font-size="14">P</text>';

// -----------------------------------------------------------------------------------------------
describe('REN-B-01: bidi controls and invisible or look-alike characters', () => {
  it('refusedChars finds Cf, other invisibles, odd spaces and non-ASCII digits, and allows NBSP', () => {
    expect(refusedChars(`a${RLO}b`).map((c) => c.cp)).toEqual(['U+202E']);
    for (const cp of [0x202a, 0x2066, 0x200b, 0x200d, 0x200f, 0x2060, 0xfeff, 0xad, 0x34f, 0x3164, 0x2028])
      expect(refusedChars(ch(cp)), cp.toString(16)).toHaveLength(1);
    expect(refusedChars(FULL('123'))).toHaveLength(3);
    expect(refusedChars(ch(0x0663))).toHaveLength(1); // Arabic-Indic three
    expect(refusedChars(ch(0x1d7d1))).toHaveLength(1); // mathematical bold three
    expect(refusedChars(ch(0x2003))).toHaveLength(1); // em space
    expect(refusedChars(`a${ch(0xa0)}b\t\n°×−é`)).toEqual([]);
  });

  it('C13 fails a bidi override typed raw or written as an entity, in any field', () => {
    for (const statement of [
      `Find the remainder when ${RLO}2026${PDF} is divided by \\(7\\).`,
      'Find the remainder when &#x202E;2026&#x202C; is divided by \\(7\\).',
      'Find the remainder when &#8238;2026&#8236; is divided by \\(7\\).',
    ]) {
      const r = c13(tierO({ statement, answer: 3 }));
      expect(r.result, statement).toBe('fail');
      expect(r.message).toMatch(/statement: invisible, bidi-control or look-alike character U\+202E/);
    }
    expect(c13(tierO({ hints: [{ level: 1, src: `Add ${ZWSP}them.` }] })).message).toMatch(
      /hint_1: .*U\+200B/,
    );
    expect(c13(tierO({ statement: `What is \\(${FULL('30')} + 7\\)?` })).result).toBe('fail');
    expect(c13(tierO({ statement: 'What is 30&nbsp;+&nbsp;7?' })).result).toBe('pass');
  });

  it('C13 fails them in alt text, long descriptions and SVG labels', () => {
    const alt = withDiagram(
      diag(svg(`${PQ}<text x="204" y="66" font-size="14">Q</text>`), { alt: `Segment P${RLO}Q.` }),
    );
    expect(c13(alt).message).toMatch(/diagram 1 alt: invisible/);
    const label = withDiagram(diag(svg(`${PQ}<text x="204" y="66" font-size="14">Q&#x200B;</text>`)));
    expect(c13(label).message).toMatch(/diagram 1 SVG: invisible.*U\+200B/);
  });
});

describe('REN-B-02: C10 compares the rendered form', () => {
  it('flattens equivalent TeX to the same text', () => {
    expect(flatField('\\(\\dfrac{17}{24}\\)')).toBe(flatField('\\(\\frac{17}{24}\\)'));
    expect(flatField('\\(\\tfrac{17}{24}\\)')).toBe('17/24');
    expect(flatField('\\(3\\sqrt2\\)')).toBe(flatField('\\(3\\sqrt{2}\\)'));
    expect(flatField('\\(1{2}3\\)')).toBe('123');
    expect(flatField('\\(\\text{1}\\!\\text{23}\\)')).toBe('123');
    expect(flatField('choose 1 of 23')).toBe('choose 1 of 23');
    expect(perceivedText(`1${ZWSP}23 ${FULL('123')}`)).toBe('123 123');
  });

  it('fails a key that the statement spells differently', () => {
    const choices = [
      '\\(\\dfrac{1}{24}\\)',
      '\\(\\dfrac{7}{24}\\)',
      '\\(\\dfrac{17}{24}\\)',
      '\\(1\\)',
      '\\(2\\)',
    ];
    expect(c10(mc5('If \\(x = \\frac{17}{24}\\), what is \\(x\\)?', choices)).message).toBe(
      'statement contains the answer',
    );
    const t = ['\\(\\frac{1}{24}\\)', '\\(\\frac{7}{24}\\)', '\\(\\frac{17}{24}\\)', '\\(1\\)', '\\(2\\)'];
    expect(c10(mc5('Let \\(x = \\tfrac{17}{24}\\). What is \\(x\\)?', t)).result).toBe('fail');
    const r = ['\\(\\sqrt2\\)', '\\(2\\sqrt2\\)', '\\(3\\sqrt{2}\\)', '\\(4\\)', '\\(5\\)'];
    expect(c10(mc5('Let \\(y = 3\\sqrt2\\). What is \\(y\\)?', r)).result).toBe('fail');
    expect(c10(mc5('Let \\(y = 5\\sqrt2\\). What is \\(y\\)?', r)).result).toBe('pass');
  });

  it('fails a three-digit integer however it is split or spelled', () => {
    for (const statement of [
      `Let \\(N\\) be 1${ZWSP}23. What is \\(N\\)?`,
      'Let \\(N\\) be 1&#8203;23. What is \\(N\\)?',
      `Let \\(N\\) be ${FULL('123')}. What is \\(N\\)?`,
      'Let \\(N = 1{2}3\\). What is \\(N\\)?',
      'Let \\(N = \\text{1}\\!\\text{23}\\). What is \\(N\\)?',
    ]) {
      expect(c10(tierO({ statement, answer: 123 })).result, statement).toBe('fail');
    }
    expect(c10(tierO({ statement: 'Pick 1 of 23 cards. What is \\(N\\)?', answer: 123 })).result).toBe(
      'pass',
    );
  });
});

describe('REN-B-03: colour and emphasis', () => {
  it('C13 fails every colour command in any field', () => {
    for (const s of [
      'What is \\(\\color{black}30 + 7\\)?',
      'What is \\(30 + {\\color{transparent}7}\\)?',
      'What is \\(30+\\textcolor{white}{7}\\)?',
      'What is \\(\\colorbox{yellow}{30} + 7\\)?',
    ])
      expect(c13(tierO({ statement: s })).message, s).toMatch(/colour command/);
    expect(c13(tierO({ solution: { src: 'It is \\(\\color{red}37\\).' } })).message).toMatch(
      /solution: colour command \\color/,
    );
  });

  it('C10 fails emphasis that singles out some choices, and passes emphasis shared by all', () => {
    const base = ['\\(1\\)', '\\(2\\)', '\\(3\\)', '\\(4\\)', '\\(5\\)'];
    const hl = (i: number, cmd: string) =>
      base.map((c, k) => (k === i ? c.replace(/(\d)/, `${cmd}{$1}`) : c));
    for (const cmd of ['\\underline', '\\mathbf', '\\textcolor{red}', '\\boldsymbol']) {
      const r = c10(mc5('Which is three?', hl(2, cmd)));
      expect(r.result, cmd).toBe('fail');
      expect(r.message).toMatch(/used by choice C only/);
    }
    const cancelled = base.map((c, k) => (k === 2 ? c : c.replace(/(\d)/, '\\cancel{$1}')));
    expect(c10(mc5('Which is three?', cancelled)).message).toMatch(
      /\\cancel is used by choice A, B, D, E only/,
    );
    const all = base.map((c) => c.replace(/(\d)/, '\\mathbf{$1}'));
    expect(c10(mc5('Which is three?', all)).result).toBe('pass');
  });
});

describe('REN-B-04: TeX comments', () => {
  it('C13 fails a % comment inside math, but not \\% or a percent sign in prose', () => {
    const r = c13(
      tierO({
        format: 'mc5',
        statement: 'For which \\(n\\) is \\[n^2 % correct choice is (C)\n + 1\\] prime?',
        answer: 'C',
        choices: ['1', '2', '4', '5', '7'].map((v, i) => ({ label: 'ABCDE'[i], src: `\\(${v}\\)` })),
      }),
    );
    expect(r.message).toMatch(/TeX comment "% correct choice is \(C\)" in math/);
    expect(c13(tierO({ statement: 'What is 50% of \\(74\\%\\) of 100?' })).result).toBe('pass');
  });

  it('C02 never allow-lists commentAtEnd', () => {
    const rec = tierO({
      statement: 'What is \\(30 + 7 % note\\)?',
      strict_allow: [{ code: 'commentAtEnd', reason: 'x', by: 'r' }],
    });
    expect(c02(rec).result).toBe('fail');
  });
});

describe('REN-B-06: overlay primitives and cumulative spacing', () => {
  it('C13 fails zero-width overlays and phantoms in the statement and choices', () => {
    for (const s of [
      '\\(5\\llap{3} + 1\\)',
      '\\(\\mathrlap{8}3+1\\)',
      '\\(30+\\smash{\\raisebox{1.5em}{7}}\\)',
      '\\(30+\\phantom{7}\\)',
    ])
      expect(c13(tierO({ statement: `What is ${s}?` })).message, s).toMatch(/can overlay or hide content/);
  });

  it('checks every \\rule dimension and sums runs of negative spacing', () => {
    expect(oversizedSpacing('\\rule{1em}{-30em}')).toEqual(['\\rule{1em}{-30em}']);
    expect(oversizedSpacing('30\\kern-1.9em\\kern-1.9em\\kern-1.9em 7')).toEqual([
      'run of 3 spacing commands totalling -5.70em',
    ]);
    expect(oversizedSpacing(`a${'\\!'.repeat(13)}b`)[0]).toMatch(/run of 13 spacing commands/);
    expect(oversizedSpacing('a\\!\\!b \\kern-1em x \\kern-1em')).toEqual([]);
  });
});

describe('REN-B-07: numeric entities for ASCII', () => {
  it('C16 fails entities that decode to printable ASCII; named entities stay allowed', () => {
    expect(c16(tierO({ statement: 'What is \\&#40;30 + 7\\&#41;?' })).message).toMatch(
      /&#40; &#41; decode to TeX syntax/,
    );
    expect(c16(tierO({ statement: 'What is \\(\\&#104;ref{x}{30}+7\\)?' })).result).toBe('fail');
    expect(c16(tierO({ statement: 'Is 3 &lt; 4 &mdash; yes or no? What is \\(30 + 7\\)?' })).result).toBe(
      'pass',
    );
  });
});

describe('REN-B-08 / REN-B-14: depth and output caps', () => {
  it('measures nesting and refuses spans deeper than the cap before KaTeX runs', () => {
    expect(nestingDepth('\\left( {a} \\right) \\{ \\}')).toBe(2);
    let deep = 'x';
    for (let i = 0; i < 65; i++) deep = `\\frac{${deep}}{2}`;
    let err: unknown;
    try {
      renderMath(deep, { display: false });
    } catch (e) {
      err = e;
    }
    expect((err as MathRenderError).kind).toBe('too_large');
    expect((err as MathRenderError).message).toMatch(/nesting depth 65/);
  });

  it('refuses a span whose rendered output is too large, and C01 fails it', () => {
    const big = '\\xrightarrow{a}'.repeat(500);
    expect(() => renderMath(big, { display: false })).toThrow(/rendered formula is \d+ bytes/);
    expect(c01(tierO({ statement: `What is \\(${big}\\)?` })).result).toBe('fail');
  });
});

describe('REN-B-09: event-attribute pattern', () => {
  it('does not fire on English, but still on markup', () => {
    expect(c13(tierO({ statement: 'If one = two halves, what is \\(30+7\\)?' })).result).toBe('pass');
    expect(c13(tierO({ statement: 'Only = and onto = are words. What is \\(30+7\\)?' })).result).toBe('pass');
    expect(c13(tierO({ statement: 'What is <b onclick=x>30</b> + 7?' })).message).toMatch(/event attribute/);
  });
});

describe('DIA-B-07: not_to_scale evidence', () => {
  it('C14 fails a reviewed flag without an evidence note, for either value of the flag', () => {
    const q = `${PQ}<text x="204" y="66" font-size="14">Q</text>`;
    expect(c14(withDiagram(diag(svg(q)))).result).toBe('pass');
    for (const nts of [false, true]) {
      const d = diag(svg(q), {
        not_to_scale: nts,
        not_to_scale_evidence: undefined,
        alt: nts ? 'Figure not drawn to scale. A segment PQ.' : 'A segment PQ.',
      });
      expect(c14(withDiagram(d)).message).toMatch(/without an evidence note/);
    }
  });
});

describe('DIA-B-08: labels that are not seen or cannot be measured', () => {
  it('treats off-canvas, clipped and masked text as hidden', () => {
    const q = '<text x="204" y="66" font-size="14">Q</text>';
    for (const r of [
      '<text x="-500" y="30" font-size="14">R</text>',
      '<text x="120" y="900" font-size="14">R</text>',
      '<g transform="translate(400 0)"><text x="10" y="30" font-size="14">R</text></g>',
      '<text x="120" y="30" font-size="14" clip-path="url(#c)">R</text>',
      '<g mask="url(#m)"><text x="120" y="30" font-size="14">R</text></g>',
    ]) {
      const info = inspectSvg(svg(PQ + q + r));
      expect(info.labels, r).toEqual(['P', 'Q']);
      expect(info.hiddenLabels, r).toEqual(['R']);
    }
    // Inside the canvas after a transform: still visible.
    expect(
      inspectSvg(
        svg(`${PQ}<g transform="translate(-100 0)"><text x="304" y="66" font-size="14">Q</text></g>`),
      ).labels,
    ).toEqual(['P', 'Q']);
    expect(c07(withDiagram(diag(svg(`${PQ + q}<text x="-500" y="30" font-size="14">R</text>`)))).result).toBe(
      'fail',
    );
  });

  it('treats textLength, lengthAdjust, letter-spacing and word-spacing as unmeasurable', () => {
    for (const a of [
      'textLength="3" lengthAdjust="spacingAndGlyphs"',
      'letter-spacing="-12"',
      'word-spacing="-20"',
    ]) {
      const info = inspectSvg(svg(`${PQ}<text x="204" y="66" font-size="20" ${a}>Q</text>`));
      expect(info.labelPxMin, a).toBeNull();
      expect(info.unmeasurable.join(), a).toMatch(/cannot be measured/);
    }
    const d = diag(svg(`${PQ}<text x="204" y="66" font-size="20" letter-spacing="-12">Q</text>`));
    expect(c19(withDiagram(d)).result).toBe('warn');
  });
});

describe('DIA-B-03 / DIA-B-04: the redrawn o-0004 figure', () => {
  const text = readFileSync(
    join(__dirname, '../../../fixtures/content/diagrams/o-0004-triangle.svg'),
    'utf8',
  );
  const pt = (s: string) => s.split(',').map(Number) as [number, number];
  const poly = /<polygon points="([^"]+)" fill="none"/.exec(text)?.[1]?.split(' ').map(pt) ?? [];
  const [B, C, A] = poly as [[number, number], [number, number], [number, number]];
  const ad = /<line x1="170" y1="50" x2="(\d+)" y2="260"/.exec(text);
  const D: [number, number] = [Number(ad?.[1]), 260];
  const ang = (p: [number, number]) => (Math.atan2(p[1] - A[1], p[0] - A[0]) * 180) / Math.PI;

  it('puts the 102° label inside angle BAC, in its wide part, clear of AD', () => {
    const m = /<text x="([\d.]+)" y="([\d.]+)" font-size="11">102°<\/text>/.exec(text);
    expect(m).not.toBeNull();
    // Label centre: anchor plus half the text width (≈ 22 px), minus half the cap height.
    const centre: [number, number] = [Number(m?.[1]) + 11, Number(m?.[2]) - 4];
    const a = ang(centre);
    expect(a).toBeLessThan(ang(B));
    expect(a).toBeGreaterThan(ang(C));
    // At least 20° from AD and close to the bisector of BAC.
    expect(Math.abs(a - ang(D))).toBeGreaterThan(20);
    expect(Math.abs(a - (ang(B) + ang(C)) / 2)).toBeLessThan(5);
  });

  it('draws the arc from AB to AC with an arrowhead at each end', () => {
    const arc = /<path d="M ([\d.]+) ([\d.]+) A (\d+) \d+ 0 0 0 ([\d.]+) ([\d.]+)"/.exec(text);
    expect(arc).not.toBeNull();
    const s: [number, number] = [Number(arc?.[1]), Number(arc?.[2])];
    const e: [number, number] = [Number(arc?.[4]), Number(arc?.[5])];
    expect(Math.abs(ang(s) - ang(B))).toBeLessThan(0.5);
    expect(Math.abs(ang(e) - ang(C))).toBeLessThan(0.5);
    expect(text).toContain(`<polygon points="${s[0]},${s[1]} `);
    expect(text).toContain(`<polygon points="${e[0]},${e[1]} `);
  });

  it('keeps the figure honestly not to scale and its ticks perpendicular', () => {
    expect(Math.abs(ang(B) - ang(C) - 102)).toBeGreaterThan(10); // drawn ∠BAC ≈ 84°
    const ticks = [
      ...text.matchAll(
        /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#000" stroke-width="1.5"/g,
      ),
    ];
    const segs: [[number, number], [number, number]][] = [
      [A, B],
      [A, D],
      [D, C],
    ];
    expect(ticks).toHaveLength(3);
    ticks.forEach((t, i) => {
      const [p, q] = segs[i] as [[number, number], [number, number]];
      const tv: [number, number] = [Number(t[3]) - Number(t[1]), Number(t[4]) - Number(t[2])];
      const sv: [number, number] = [q[0] - p[0], q[1] - p[1]];
      const cos = (tv[0] * sv[0] + tv[1] * sv[1]) / (Math.hypot(tv[0], tv[1]) * Math.hypot(sv[0], sv[1]));
      expect(Math.abs(cos), `tick ${i}`).toBeLessThan(0.1);
    });
  });
});
