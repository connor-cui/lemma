// C05 (diagram implied but none attached): phrases that use "figure"/"shown" without pointing at a
// picture, and statements that draw their table as a display array. All statements are SYNTHETIC.

import { describe, expect, it } from 'vitest';
import { type Grant, ProblemSchema } from '../../content-schema/src/index';
import { c05, prepareFields, type TierORecord } from '../src/index';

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

function rec(statement: string): TierORecord {
  const problem = ProblemSchema.parse({
    id: 'o-0100',
    tier: 'O',
    format: 'int_0_999',
    status: 'approved',
    published: true,
    rights: 'own',
    statement,
    choices: null,
    answer: 37,
    hints: [{ level: 1, src: 'Add.' }],
    solution: { src: 'It is \\(37\\).' },
    intended_band: { contest: 'amc10', n: 1 },
    program: 'on_ramp',
    author: 'a',
    created_at: '2026-11-17',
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

const status = (s: string) => c05(rec(s)).result;

describe('C05 diagram implied', () => {
  it.each([
    'In the figure shown, each small square has side \\(1\\). What is the area?',
    'The triangle is shown below. Find its perimeter.',
    'A wheel is pictured. How many spokes does it have?',
    'Look at the diagram. How many dots are there?',
    'In the figure below, find \\(x\\).',
  ])('still fails when a picture is missing: %s', (s) => {
    expect(status(s)).toBe('fail');
  });

  it.each([
    'Pat wants to figure out how many marbles are left. How many?',
    'It can be shown that \\(n\\) is unique. Find \\(n\\).',
    'A strip is folded in half. What is the area of the resulting figure?',
    'Let \\([X]\\) denote the area of figure \\(X\\). Find \\([ABC]\\).',
    'A convex figure has seven sides. How many diagonals does it have?',
  ])('passes a phrase that names no picture: %s', (s) => {
    expect(status(s)).toBe('pass');
  });

  it('passes when the "shown" table is drawn as a display array', () => {
    expect(
      status(
        'One valid grid is shown below.\n\n\\[\\begin{array}{|c|c|}\\hline 1 & 2 \\\\ \\hline 3 & 4 \\\\ \\hline\\end{array}\\]\n\nHow many grids are there?',
      ),
    ).toBe('pass');
  });

  it('still fails a display array when the prose names a diagram or "the figure below"', () => {
    expect(
      status('The diagram shows a grid.\n\n\\[\\begin{array}{cc} 1 & 2 \\end{array}\\]\n\nFind the sum.'),
    ).toBe('fail');
    expect(
      status(
        'In the figure below, the grid is\n\n\\[\\begin{array}{cc} 1 & 2 \\end{array}\\]\n\nFind \\(x\\).',
      ),
    ).toBe('fail');
  });
});
