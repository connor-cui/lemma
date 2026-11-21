import { describe, expect, it } from 'vitest';
import { checkContent } from '../src/check';
import { checkBadFixtures } from '../src/check-bad';
import { FIXTURE_CONTENT_DIR } from '../src/paths';

describe('AT-M1-01: bad fixtures', () => {
  const { outcomes, problems } = checkBadFixtures();

  it('covers every R1 check and loads every file', () => {
    expect(problems).toEqual([]);
    expect([...new Set(outcomes.map((o) => o.expected))].sort()).toEqual([
      'C01',
      'C02',
      'C03',
      'C04',
      'C05',
      'C06',
      'C07',
      'C09',
      'C10',
      'C11',
      'C12',
      'C13',
      'C14',
      'C15',
      'C16',
      'C18',
      'C19',
      'C20',
    ]);
  });

  // Round-A fixtures fail for their stated reason, not just on the right check.
  const reasons: Record<string, RegExp> = {
    'C01-formula-too-large.yaml': /formula is \d+ bytes \(cap 8192/,
    'C01-problem-too-large.yaml': /problem source is \d+ bytes \(cap 65536/,
    'C02-symbol-not-in-font.yaml': /^statement: symbolNotInFont/,
    'C07-compiled-no-labels.yaml': /asy figure must declare its labels/,
    'C07-hidden-label.yaml': /invisible text \[R\]/,
    'C10-alt-text-leak.yaml': /alt text or long description contains the answer/,
    'C10-boxed-choice.yaml': /^choice_B contains \\boxed/,
    'C10-svg-title-leak.yaml': /SVG <title>\/<desc>\/<metadata> contains the answer/,
    'C12-grant-not-covering.yaml': /^statement: grant own-solutions does not cover this layer$/,
    'C13-negative-kern-overlay.yaml': /spacing \\kern-18em/,
    'C13-overset-sanitizer-drop.yaml': /sanitizer changed rendered markup/,
    'C13-svg-onload.yaml': /sanitizer removed @onload/,
    'C16-entity-tex-syntax.yaml': /entities &#92; decode to TeX syntax/,
    'C19-scaled-labels.yaml': /smallest label 8\.1 px/,
    'C19-small-labels.yaml': /smallest label 6\.8 px/,
    'C19-unmeasurable-font.yaml': /unmeasurable label size/,
    // Round B.
    'C01-nesting-too-deep.yaml': /nesting depth 65 \(cap 64/,
    'C07-offcanvas-label.yaml': /invisible text \[R\]/,
    'C10-dfrac-key-in-statement.yaml': /^statement contains the answer$/,
    'C10-split-integer.yaml': /^statement contains the answer$/,
    'C10-underlined-choice.yaml': /\\underline is used by choice B only/,
    'C13-bidi-override.yaml': /^statement: invisible, bidi-control or look-alike character U\+202E/,
    'C13-colour-dark-theme.yaml': /^statement: colour command \\color/,
    'C13-llap-overlay.yaml': /\\llap can overlay or hide content/,
    'C13-tex-comment.yaml': /TeX comment "% the key is \(C\)" in math/,
    'C14-no-scale-evidence.yaml': /not_to_scale reviewed without an evidence note/,
    'C16-entity-ascii-delimiter.yaml': /entities &#40; &#41; decode to TeX syntax or printable ASCII/,
    'C19-letter-spacing.yaml': /letter-spacing on <text>/,
  };
  for (const [file, re] of Object.entries(reasons)) {
    it(`${file} fails for its stated reason`, () => {
      const o = outcomes.find((x) => x.file.replace(/\\/g, '/').endsWith(`/${file}`));
      expect(o?.own?.message).toMatch(re);
    });
  }

  for (const o of outcomes) {
    it(`${o.expected} fails its own check and no other fail-level check`, () => {
      expect(o.message).toBeTruthy();
      expect(o.otherFails.map((r) => `${r.check}: ${r.message}`)).toEqual([]);
      expect(o.ok).toBe(true);
    });
  }
});

describe('AT-M1-02: good fixtures', () => {
  it('have zero fails', () => {
    const { rows, failed } = checkContent(FIXTURE_CONTENT_DIR);
    expect(rows.filter((r) => r.result === 'fail')).toEqual([]);
    expect(failed).toBe(false);
    const synthetic = [
      'amc10-1999z',
      'aime-1999z',
      'imo-1999z',
      ...Array.from({ length: 25 }, (_, i) => `amc10-1999z-${i + 1}`),
      ...Array.from({ length: 15 }, (_, i) => `aime-1999z-${i + 1}`),
      ...Array.from({ length: 6 }, (_, i) => `imo-1999z-${i + 1}`),
    ];
    expect(new Set(rows.map((r) => r.record))).toEqual(
      new Set(['amc10-2023a', 'aime-2024i', 'o-0001', 'o-0002', 'o-0003', 'o-0004', 'o-0005', ...synthetic]),
    );
  });
});
