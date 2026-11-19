// Round-A review fixes in @trainer/render (docs/reviews/fixes-A-pipeline.md).

import createDOMPurify from 'dompurify';
import { describe, expect, it } from 'vitest';
import { DiagramSchema, type Grant, ProblemSchema } from '../../content-schema/src/index';
import {
  ackId,
  applyMacroMap,
  c04,
  c06,
  c07,
  c10,
  c13,
  c14,
  c19,
  c19Warnings,
  canonicalTex,
  DOMPURIFY_VERSION,
  encodePng,
  entityUnescape,
  inspectSvg,
  type LoadedDiagram,
  labelMetrics,
  labelPxRendered,
  MAX_FORMULA_BYTES,
  MathRenderError,
  minScale,
  normalizeSource,
  oversizedSpacing,
  PLATE_CHROME_PX,
  parseTransform,
  prepareFields,
  renderMath,
  renderRich,
  runC20Figure,
  sanitizeKatexHtml,
  sha256Hex,
  sniffSvg,
  solidImage,
  svgHiddenText,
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
  },
];

function tierO(overrides: Record<string, unknown> = {}): TierORecord {
  const problem = ProblemSchema.parse({
    id: 'o-0100',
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

const enc = new TextEncoder();

function svg(body: string, attrs = 'width="240" height="80" viewBox="0 0 240 80"'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`;
}

function diag(text: string | Uint8Array, meta: Record<string, unknown> = {}): LoadedDiagram {
  const bytes = typeof text === 'string' ? enc.encode(text) : text;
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

function withDiagrams(...ds: LoadedDiagram[]): TierORecord {
  const rec = tierO();
  rec.diagrams = ds;
  rec.problem.diagrams = ds.map((d) => d.meta);
  return rec;
}

// -----------------------------------------------------------------------------------------------
describe('REN-A-03: display math leaves the pipeline with its final attributes', () => {
  it('emits tabindex/role/aria-label before sanitizing, and the sanitizer keeps them unchanged', () => {
    const r = renderRich('Let \\[x^2\\] be wide.');
    expect(r.html).toContain(
      '<div class="math-display" tabindex="0" role="group" aria-label="Equation (scrolls sideways if wide)">',
    );
    expect(r.sanitizerStable).toBe(true);
    expect(r.removed).toBe(0);
  });

  it('allows those attributes only on div.math-display, only with the exact values', () => {
    const s = sanitizeKatexHtml(
      '<span tabindex="0" role="button">a</span><div class="math-display" tabindex="-1">b</div><div class="x" aria-label="y">c</div>',
    );
    expect(s.html).toBe('<span>a</span><div class="math-display">b</div><div class="x">c</div>');
    expect(s.removed).toBe(4);
  });
});

describe('REN-A-04: §13.1 formula cap', () => {
  it('renders a formula at the cap and refuses one byte over it', () => {
    const at = 'x'.repeat(MAX_FORMULA_BYTES);
    expect(() => renderMath(at, { display: false })).not.toThrow();
    let err: unknown;
    try {
      renderMath(`${at}x`, { display: false });
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(MathRenderError);
    expect((err as MathRenderError).kind).toBe('too_large');
  });
});

describe('REN-A-05: spacing that could overlay content', () => {
  it('flags large or negative spacing in any TeX unit and allows ordinary spacing', () => {
    expect(oversizedSpacing('\\kern-18em\\rule{9em}{1em}\\kern9em')).toEqual(['\\kern-18em']);
    expect(oversizedSpacing('\\raisebox{-300em}{X}')).toEqual(['\\raisebox{-300em']);
    // Since round B every \rule dimension is checked and the whole command is reported (REN-B-06).
    expect(oversizedSpacing('\\rule[-400em]{1em}{1em}')).toEqual(['\\rule[-400em]{1em}{1em}']);
    expect(oversizedSpacing('\\mkern-60mu x')).toEqual(['\\mkern-60mu']);
    expect(oversizedSpacing('\\hspace{120pt}')).toEqual(['\\hspace{120pt']);
    expect(oversizedSpacing('a\\!b \\kern-0.5em c \\hspace{2em} \\mkern-3mu \\rule{5em}{0.4pt}')).toEqual([]);
  });

  it('fails C13 on a negative kern overlay', () => {
    const rec = tierO({ statement: 'What is it? \\(\\kern-18em\\rule{9em}{1em}\\)' });
    expect(c13(rec).result).toBe('fail');
    expect(c13(tierO()).result).toBe('pass');
  });
});

describe('REN-A-06: macro map uses a literal replacement', () => {
  it("keeps $' $& $$ in the argument", () => {
    expect(applyMacroMap("\\overarc{\\text{\\$'}}").out).toBe("\\overgroup{\\text{\\$'}}");
    expect(applyMacroMap('\\overarc{\\text{\\$&}}').out).toBe('\\overgroup{\\text{\\$&}}');
    expect(applyMacroMap('\\overarc{$$}').out).toBe('\\overgroup{$$}');
  });
});

describe('REN-A-07 / REN-A-08: entity unescape', () => {
  it('reports numeric entities that decode to TeX syntax, not named or ordinary ones', () => {
    expect(entityUnescape('Write &#92;(x&#92;) and &#36;5').texSyntax).toEqual(['&#92;', '&#92;', '&#36;']);
    expect(entityUnescape('&#x5c;textbf').texSyntax).toEqual(['&#x5c;']);
    expect(entityUnescape('&lt; &amp; &mdash; &#233;').texSyntax).toEqual([]);
  });

  it('is a one-shot transport decoding: not idempotent, and never re-applied to processed source', () => {
    const once = normalizeSource('&amp;lt; \\(x\\)').processed;
    expect(once).toBe('&lt; \\(x\\)');
    expect(normalizeSource(once).processed).toBe('< \\(x\\)');
    // Stored processed source is used verbatim (prepareFields marks it supplied, no transforms).
    const rec = tierO({ statement: '&amp;lt; \\(x\\)', processed_statement: '&lt; \\(x\\)' });
    const f = rec.fields.find((x) => x.name === 'statement');
    expect(f?.processed).toBe('&lt; \\(x\\)');
    expect(f?.supplied).toBe(true);
  });
});

describe('REN-A-09: C16 canonicalization keeps spaces in text tokens', () => {
  it('distinguishes \\text{if }x from \\text{if}x but not \\(x+1\\) from \\( x + 1 \\)', () => {
    expect(canonicalTex('\\text{if }x', false)).not.toBe(canonicalTex('\\text{if}x', false));
    expect(canonicalTex('\\text{ a}', false)).not.toBe(canonicalTex('\\text{a}', false));
    expect(canonicalTex(' x + 1 ', false)).toBe(canonicalTex('x+1', false));
  });
});

describe('REN-A-14 / REN-A-15: sanitizer identity and data attributes', () => {
  it('reads the DOMPurify version from the library', () => {
    expect(DOMPURIFY_VERSION).toBe((createDOMPurify as unknown as { version: string }).version);
  });

  it('drops data-* attributes except data-diagram', () => {
    const s = sanitizeKatexHtml(
      '<span data-zoom-open="fig-x">a</span><div class="diagram-anchor" data-diagram="1"></div>',
    );
    expect(s.html).toBe('<span>a</span><div class="diagram-anchor" data-diagram="1"></div>');
  });
});

describe('REN-A-02: boxed or highlighted content in any public field', () => {
  it('fails \\boxed, \\fbox, \\colorbox and \\fcolorbox in the statement or a choice', () => {
    expect(c10(tierO({ statement: 'What is \\(\\fbox{2} \\cdot 3\\)?' })).result).toBe('fail');
    const choices = ['5', '\\colorbox{yellow}{6}', '7', '8', '9'].map((v, i) => ({
      label: 'ABCDE'[i],
      src: `\\(${v}\\)`,
    }));
    const mc = tierO({ format: 'mc5', answer: 'B', choices, statement: 'What is \\(2 \\cdot 3\\)?' });
    expect(c10(mc).message).toMatch(/choice_B contains \\colorbox/);
    const fc = choices.map((c) => (c.label === 'D' ? { ...c, src: '\\(\\fcolorbox{red}{white}{8}\\)' } : c));
    fc[1] = { label: 'B', src: '\\(6\\)' };
    expect(c10(tierO({ format: 'mc5', answer: 'B', choices: fc, statement: 'What?' })).message).toMatch(
      /choice_D contains \\fcolorbox/,
    );
  });

  it('allows \\boxed in a solution (Worker-only)', () => {
    expect(c10(tierO({ solution: { src: 'So \\(\\boxed{37}\\).' } })).result).toBe('pass');
  });
});

describe('REN-A-12 / DIA-A-10: acknowledgement ids', () => {
  it('change whenever the result message changes', () => {
    const r = { record: 'o-1', check: 'C19' as const, message: 'smallest label 7.4 px' };
    expect(ackId(r)).toMatch(/^[0-9a-f]{12}$/);
    expect(ackId(r)).toBe(ackId({ ...r }));
    expect(ackId(r)).not.toBe(ackId({ ...r, message: 'smallest label 10.5 px' }));
    expect(ackId(r)).not.toBe(ackId({ ...r, record: 'o-2' }));
  });
});

// -----------------------------------------------------------------------------------------------
describe('DIA-A-02: C19 contract formula', () => {
  it('is label × min(325 / W, 2) with 18 px plate chrome', () => {
    expect(PLATE_CHROME_PX).toBe(18);
    expect(labelPxRendered(11, 480)).toBeCloseTo((11 * 325) / 480, 9); // o-0004: 7.45 px
    expect(labelPxRendered(8, 120)).toBeCloseTo(16, 9); // narrow figure: capped at 2×
    expect(labelPxRendered(10, 300)).toBeCloseTo(10.833, 3);
    expect(labelPxRendered(5.5, 162.5)).toBeCloseTo(11, 9); // exactly at the 2× boundary
    expect(labelPxRendered(5.5, 162)).toBeCloseTo(11, 9);
    expect(labelPxRendered(5.5, 163)).toBeLessThan(11);
  });

  it('warns for a narrow figure that the old formula passed only through upscaling', () => {
    // 8 px labels in a 120 px figure: 16 px (pass). 5 px labels: 10 px (warn), old formula 14.3 (pass).
    const t = (fs: number) =>
      svg(`<text font-size="${fs}">P</text>`, 'width="120" height="40" viewBox="0 0 120 40"');
    expect(c19(withDiagrams(diag(t(8), { width: 120, height: 40 }))).result).toBe('pass');
    expect(c19(withDiagrams(diag(t(5), { width: 120, height: 40 }))).result).toBe('warn');
  });
});

describe('DIA-A-03: label size measurement', () => {
  const px = (body: string, attrs?: string) => inspectSvg(svg(body, attrs));
  it('applies transforms, tspan sizes, % and em, nested viewports and preserveAspectRatio', () => {
    expect(px('<g transform="scale(0.3)"><text font-size="20">P</text></g>').labelPxMin).toBeCloseTo(6, 6);
    expect(px('<text font-size="20"><tspan font-size="4">P</tspan></text>').labelPxMin).toBeCloseTo(4, 6);
    expect(px('<g font-size="20"><text font-size="30%">P</text></g>').labelPxMin).toBeCloseTo(6, 6);
    expect(px('<g font-size="20"><text font-size="0.3em">P</text></g>').labelPxMin).toBeCloseTo(6, 6);
    // viewBox 240×240 into 240×80 with "meet": scale min(1, 1/3).
    expect(
      px('<text font-size="20">P</text>', 'width="240" height="80" viewBox="0 0 240 240"').labelPxMin,
    ).toBeCloseTo(20 / 3, 6);
    // ... and with "none": the smaller axis scale.
    expect(
      px(
        '<text font-size="20">P</text>',
        'width="240" height="80" viewBox="0 0 240 240" preserveAspectRatio="none"',
      ).labelPxMin,
    ).toBeCloseTo(20 / 3, 6);
    // Nested viewport: 60 px wide showing 240 units → ×0.25.
    expect(
      px('<svg x="0" y="0" width="60" height="20" viewBox="0 0 240 80"><text font-size="20">P</text></svg>')
        .labelPxMin,
    ).toBeCloseTo(5, 6);
    // Root in pt: 180pt wide = 240 px for a 180-unit viewBox → ×4/3.
    expect(
      px('<text font-size="9">P</text>', 'width="180pt" height="60pt" viewBox="0 0 180 60"').labelPxMin,
    ).toBeCloseTo(12, 6);
    // Rotation keeps the size; a skew shrinks the smallest axis.
    expect(px('<text transform="rotate(30)" font-size="14">P</text>').labelPxMin).toBeCloseTo(14, 6);
  });

  it('parses transform lists and computes the smallest singular value', () => {
    const m = parseTransform('translate(10,20) scale(2 0.5) rotate(45)');
    expect(m).not.toBeNull();
    expect(minScale(m as never)).toBeCloseTo(0.5, 9);
    expect(parseTransform('scale(2) bogus(1)')).toBeNull();
    expect(minScale(parseTransform('matrix(3 0 0 2 5 5)') as never)).toBeCloseTo(2, 9);
  });

  it('fails closed: unresolvable sizes make C19 warn "unmeasurable"', () => {
    for (const body of [
      '<text font-size="small">P</text>',
      '<text font-size="2ex">P</text>',
      '<text style="font-size:4px">P</text>',
      '<style>text{font-size:4px}</style><text>P</text>',
      '<g transform="perspective(3)"><text>P</text></g>',
    ]) {
      const i = inspectSvg(svg(body));
      expect(i.labelPxMin, body).toBeNull();
      expect(i.unmeasurable.length, body).toBeGreaterThan(0);
      expect(c19Warnings(diag(svg(body))).join(), body).toMatch(/unmeasurable/);
    }
    expect(inspectSvg(svg('<text>P</text>', 'width="100%" viewBox="0 0 240 80"')).unmeasurable).toContain(
      'root width is missing or relative',
    );
  });
});

describe('DIA-A-11: invisible text is not a label', () => {
  it('separates hidden text from visible labels, and C07 fails on it', () => {
    for (const hidden of [
      '<defs><text id="h">R</text></defs>',
      '<text display="none">R</text>',
      '<g visibility="hidden"><text>R</text></g>',
      '<text opacity="0">R</text>',
      '<text fill="#FBFAF7">R</text>',
      '<text fill="none">R</text>',
      '<clipPath id="c"><text>R</text></clipPath>',
    ]) {
      const i = inspectSvg(svg(`<text font-size="14">P</text>${hidden}`));
      expect(i.labels, hidden).toEqual(['P']);
      expect(i.hiddenLabels, hidden).toEqual(['R']);
      expect(c07(withDiagrams(diag(svg(`<text font-size="14">P</text>${hidden}`)))).result, hidden).toBe(
        'fail',
      );
    }
    // Outlined text (no fill, black stroke) is visible.
    expect(inspectSvg(svg('<text fill="none" stroke="#000">R</text>')).labels).toEqual(['R']);
  });
});

describe('DIA-A-08: compiled figures', () => {
  const paths = svg('<path d="M0 0L10 10" stroke="#000"/>');
  it('C07 fails a compiled figure without declared labels and uses the declared list otherwise', () => {
    expect(c07(withDiagrams(diag(paths, { source: 'asy' }))).result).toBe('fail');
    expect(c07(withDiagrams(diag(paths, { source: 'asy', labels: ['P', 'Q'] }))).result).toBe('pass');
  });

  it('C07 does not report "match" for two path-only figures', () => {
    const d = diag(paths, {
      source: 'asy',
      method: 'compiled',
      derived_from: { file: 'o.svg', sha256: '0'.repeat(64) },
    });
    d.original = { path: 'o.svg', bytes: enc.encode(paths) };
    expect(c07(withDiagrams(d)).message).toMatch(/neither figure has readable labels/);
  });

  it('C19 needs label_pt_min for a compiled figure and warns "unmeasurable" without it', () => {
    expect(c19Warnings(diag(paths, { source: 'asy', labels: ['P'] })).join()).toMatch(/unmeasurable/);
    expect(c19Warnings(diag(paths, { source: 'asy', labels: [] }))).toEqual([]);
    // 12 pt labels in a 240 px (180 pt) figure: 16 px natural × 325 / 240 ≈ 21.7 px.
    const ok = labelMetrics(diag(paths, { source: 'asy', labels: ['P'], label_pt_min: 12 }));
    expect(ok.pxPhone).toBeCloseTo((16 * 325) / 240, 6);
  });
});

describe('DIA-A-12: SVG metadata text is scanned for the answer', () => {
  it('extracts title/desc/metadata and C10 fails when they contain the answer', () => {
    const s = svg(
      '<title>Answer: 37</title><desc>d</desc><metadata>m</metadata><text font-size="14">P</text>',
    );
    expect(svgHiddenText(s)).toEqual(['Answer: 37', 'd', 'm']);
    expect(c10(withDiagrams(diag(s))).message).toMatch(/<title>/);
    expect(c10(withDiagrams(diag(svg('<title>Segment</title>')))).result).toBe('pass');
  });
});

describe('DIA-A-14: tap_to_enlarge follows the C19 warning', () => {
  it('is set for small and for unmeasurable labels, not for fine or unlabelled figures', () => {
    expect(c19Warnings(diag(svg('<text font-size="5">P</text>'))).length).toBeGreaterThan(0);
    expect(c19Warnings(diag(svg('<text font-size="small">P</text>'))).length).toBeGreaterThan(0);
    expect(c19Warnings(diag(svg('<text font-size="14">P</text>')))).toEqual([]);
    expect(c19Warnings(diag(svg('<path d="M0 0L1 1"/>')))).toEqual([]);
  });
});

describe('DIA-A-15: alt length and recorded metadata', () => {
  it('C14 warns on alt text over 250 characters', () => {
    const r = c14(
      withDiagrams(diag(svg('<text font-size="14">P</text>'), { alt: `A segment. ${'x'.repeat(250)}` })),
    );
    expect(r.result).toBe('warn');
  });

  it('C19 warns when recorded metadata disagrees with the SVG', () => {
    const d = diag(svg('<text font-size="14">P</text>'), { label_pt_min: 12, natural_width_pt: 180 });
    expect(c19Warnings(d).join()).toMatch(/recorded label_pt_min 12 ≠ measured 10.50 pt/);
    expect(c19Warnings(diag(svg('<text font-size="14">P</text>'), { label_pt_min: 10.5 }))).toEqual([]);
  });
});

describe('DIA-A-16: raster dimensions and viewBox aspect', () => {
  it('C06 checks PNG IHDR dimensions', () => {
    const png = encodePng(solidImage(30, 20, [255, 255, 255]));
    const ok = diag(png, { mime: 'image/png', width: 30, height: 20, source: 'pdf_raster', labels: [] });
    expect(c06(withDiagrams(ok)).result).toBe('pass');
    const bad = diag(png, { mime: 'image/png', width: 40, height: 20, source: 'pdf_raster', labels: [] });
    expect(c06(withDiagrams(bad)).message).toMatch(/PNG is 30×20, recorded 40×20/);
  });

  it('C06 warns when the viewBox aspect differs from width/height', () => {
    const r = c06(withDiagrams(diag(svg('<text>P</text>', 'width="240" height="80" viewBox="0 0 240 240"'))));
    expect(r.result).toBe('warn');
  });
});

describe('DIA-A-18: SVG sniffing', () => {
  it('skips several comments and a DOCTYPE with an internal subset', () => {
    const s = `<?xml version="1.0"?>\n<!-- a -->\n<!-- b -->\n<!DOCTYPE svg [ <!ENTITY e "x"> ]>\n<svg xmlns="http://www.w3.org/2000/svg"/>`;
    expect(sniffSvg(enc.encode(s))).toBe(true);
    expect(sniffSvg(enc.encode('<!-- a --><html></html>'))).toBe(false);
  });
});

describe('DIA-A-13: C20 compares the figure across themes', () => {
  it('passes identical figure pixels and fails an inverted figure', () => {
    const light = encodePng(
      solidImage(100, 60, [251, 250, 247], [{ x: 20, y: 20, width: 40, height: 2, color: [0, 0, 0] }]),
    );
    const inverted = encodePng(
      solidImage(100, 60, [21, 22, 26], [{ x: 20, y: 20, width: 40, height: 2, color: [255, 255, 255] }]),
    );
    const rect = { x: 10, y: 10, width: 60, height: 30 };
    expect(runC20Figure(light, light, rect).result).toBe('pass');
    expect(runC20Figure(light, inverted, rect).result).toBe('fail');
  });
});

describe('C04: choice diagrams belong to their own choice (DIA-A-05)', () => {
  it('fails choice B pointing at choice_A', () => {
    const d = diag(svg('<path d="M0 0L1 1"/>'), { role: 'choice_A' });
    const choices = ['A', 'B', 'C', 'D', 'E'].map((l) => ({
      label: l,
      src: '',
      ...(l === 'B' ? { diagram_role: 'choice_A' } : {}),
    }));
    const rec = tierO({ format: 'mc5', answer: 'A', choices, statement: 'Which figure?' });
    rec.diagrams = [d];
    rec.problem.diagrams = [d.meta];
    expect(c04(rec).message).toMatch(/choice B references choice_A; it must use choice_B/);
  });
});

describe('C19 measures choice figures in the 2-up phone grid (layout spec §2)', () => {
  // 300 px wide figure with 16 px labels: 16 × 307/300 ≈ 16.4 px at the statement column (fine),
  // 16 × 140/300 ≈ 7.5 px in a choice tile (too small).
  const body =
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><text x="5" y="50" font-size="16">P</text></svg>';
  it('passes as a statement figure', () => {
    expect(c19Warnings(diag(body, { width: 300, height: 100 }))).toEqual([]);
  });
  it('warns as a choice figure, naming the choice column', () => {
    const w = c19Warnings(diag(body, { role: 'choice_A', width: 300, height: 100 })).join();
    expect(w).toMatch(/158 px column/);
  });
});
