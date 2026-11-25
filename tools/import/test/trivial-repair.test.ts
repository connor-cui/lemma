// Trivial adapter repairs: TeX KaTeX cannot set, choice lines with source typos, choices drawn in
// figures. All problem text here is SYNTHETIC (made up for the test), never real contest text.

import { renderMath } from '@trainer/render';
import { describe, expect, it } from 'vitest';
import { type Seg, splitChoices, trimSeparators } from '../src/aops/tex';
import { katexFailures, parseTrivialProblem } from '../src/trivial/import';
import {
  fixArraySpecs,
  katexColumnSpec,
  repairSource,
  stripMathDollars,
  tabularToArray,
} from '../src/trivial/repair';

const seg = (s: string): Seg => ({ t: 'math', s, display: false });
const renders = (tex: string) => {
  expect(() => renderMath(tex, { display: true })).not.toThrow();
};

describe('repairSource: TeX that KaTeX cannot set', () => {
  it('turns a tabular into an array with text-mode cells', () => {
    const tex = String.raw`\begin{tabular}[t]{|c|l|}\hline & Red & Blue\\ \hline Cats & 3 & $x^2$\\ \hline\end{tabular}`;
    const out = tabularToArray(tex);
    expect(out).toContain(String.raw`\begin{array}{|c|l|}`);
    expect(out).toContain(String.raw`\text{Red}`);
    expect(out).toContain(String.raw`\text{$x^2$}`);
    expect(out).not.toContain('tabular');
    renders(out);
  });
  it('keeps math-only cells in math mode and control spaces intact', () => {
    const out = tabularToArray(String.raw`\begin{tabular}{cc}\ & \boxed{} \\ 7 & \frac12\end{tabular}`);
    expect(out).toContain(String.raw`\boxed{}`);
    expect(out).toContain(String.raw`\frac12`);
    renders(out);
  });
  it('rewrites array options and column glue', () => {
    expect(katexColumnSpec('c@{\\hspace{2em}}c*{3}{r}p{2cm}')).toBe('ccrrrl');
    const out = fixArraySpecs(String.raw`\begin{array}[t]{c@{\quad}c} 1 & 2 \end{array}`);
    expect(out).toBe(String.raw`\begin{array}{cc} 1 & 2 \end{array}`);
    renders(out);
  });
  it('replaces an empty \\makebox, drops \\vspace and moves cents to prose', () => {
    const r = repairSource(
      String.raw`A pen costs \(12\text{¢}\). Let \(\sqrt{\makebox[5mm]{}}\) be blank. \[\begin{array}{c}\vspace{4pt} 1\end{array}\]`,
    );
    expect(r.out).toContain('12¢');
    expect(r.out).toContain(String.raw`\sqrt{\hspace{5mm}}`);
    expect(r.out).not.toContain('vspace');
    expect(r.applied.sort()).toEqual(['cent', 'makebox', 'vspace']);
  });
  it('keeps an escaped dollar in table cells (text and math-only cells)', () => {
    const tex = String.raw`\begin{tabular}{|c|c|}\hline Pen & \$1.50\\ \hline $\frac12$ off & \frac{\$3}{2}\\ \hline\end{tabular}`;
    const out = tabularToArray(tex);
    expect(out).toContain(String.raw`\text{\$1.50}`);
    // A math-only cell loses its `$` delimiters but never the `$` of a `\$`.
    expect(out).toContain(String.raw`\frac{\$3}{2}`);
    expect(out).not.toMatch(/\\(?![$A-Za-z\\ ])/);
    renders(out);
    expect(stripMathDollars(String.raw`$x$ + \$2 + $\frac12$`)).toBe(String.raw`x + \$2 + \frac12`);
  });
  it('leaves money in math untouched', () => {
    const src = String.raw`Pens cost \(\$1.00\) and \(\textdollar 2\); a table: \[\begin{array}{c}\$3\end{array}\]`;
    expect(repairSource(src).out).toBe(src);
  });
  it('leaves sources that need no repair unchanged', () => {
    const src = String.raw`Find \(x\) if \(\frac{x}{2} = 3\). \[\begin{array}{cc}1&2\end{array}\]`;
    expect(repairSource(src)).toEqual({ out: src, applied: [] });
  });
});

describe('choice splitting: source typos and layouts', () => {
  const values = (r: ReturnType<typeof splitChoices>): string[] =>
    r.ok ? r.choices.map((c) => c.segs.map((s) => (s.t === 'math' ? s.s : '')).join('')) : [r.error];
  it.each([
    [
      String.raw`\textbf{A} 1\qquad\textbf{(B) }2\qquad\textbf{(C) }3\qquad\textbf{(D) }4\qquad\textbf{(E) }5`,
    ],
    [
      String.raw`\textbf{(a) }1\qquad\textbf{(B) }2\qquad\textbf{(C) }3\qquad\textbf{(D) }4\qquad\textbf{(E) }5`,
    ],
    [
      String.raw`\textbf{(A) }1\qquad\textbf{(B) }2\qquad\textbf{(C) }3\qquad\textbf{(D) }4\qquad\textbf{(4) }5`,
    ],
    [String.raw`\textbf{A. }1\quad\textbf{B. }2\quad\textbf{C. }3\quad\textbf{D. }4\quad\textbf{E. }5`],
    [
      String.raw`\textbf{(A)}\ 1\qquad\textbf{{(B)}}\ 2\qquad\textbf{{(C)}}\ 3\qquad\textbf{{(D)}}\ 4\qquad\textbf{{(E)}}\ 5`,
    ],
    [
      String.raw`\mathrm{\textbf{(A)} \ 1 } \qquad \mathrm{\textbf{(B)} \ 2 } \qquad \mathrm{\textbf{(C)} \ 3 } \qquad \mathrm{\textbf{(D)} \ 4 } \qquad \mathrm{\textbf{(E)} \ 5 }`,
    ],
  ])('splits %s', (tex) => {
    const r = splitChoices([seg(tex)]);
    expect(r.ok).toBe(true);
    expect(values(r).map((v) => v.replace(/\\mathrm\{\s*\\?\s*|\s*\}$/g, '').trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
  });
  it('refuses two misnumbered markers, or letters out of order', () => {
    expect(
      splitChoices([
        seg(
          String.raw`\textbf{(1) }1\qquad\textbf{(2) }2\qquad\textbf{(C) }3\qquad\textbf{(D) }4\qquad\textbf{(E) }5`,
        ),
      ]).ok,
    ).toBe(false);
    expect(
      splitChoices([
        seg(
          String.raw`\textbf{A. }1\quad\textbf{C. }2\quad\textbf{B. }3\quad\textbf{D. }4\quad\textbf{E. }5`,
        ),
      ]).ok,
    ).toBe(false);
  });
  it('drops a control space split from its space at the end of a choice', () => {
    expect(trimSeparators('a+b\\quad\\')).toBe('a+b');
    expect(trimSeparators('a\\\\')).toBe('a');
  });
  it('gives choice E the figure in the paragraph after its marker', () => {
    const r = splitChoices([
      { t: 'text', s: 'Which graph fits?' },
      { t: 'para' },
      seg('\\textbf{(A)}'),
      { t: 'para' },
      { t: 'fig', k: 1 },
      { t: 'para' },
      seg('\\textbf{(B)}'),
      { t: 'para' },
      { t: 'fig', k: 2 },
      { t: 'para' },
      seg('\\textbf{(C)}'),
      { t: 'para' },
      { t: 'fig', k: 3 },
      { t: 'para' },
      seg('\\textbf{(D)}'),
      { t: 'para' },
      { t: 'fig', k: 4 },
      { t: 'para' },
      seg('\\textbf{(E)}'),
      { t: 'para' },
      { t: 'fig', k: 5 },
    ]);
    expect(r.ok && r.choices.map((c) => c.fig)).toEqual([1, 2, 3, 4, 5]);
  });
  it('accepts a bare (A)–(E) row under a figure as letter-only choices, but not without a figure', () => {
    const row = seg(
      '\\textbf{(A)}\\qquad\\textbf{(B)}\\qquad\\textbf{(C)}\\qquad\\textbf{(D)}\\qquad\\textbf{(E)}',
    );
    const withFig = splitChoices([
      { t: 'text', s: 'Which shape?' },
      { t: 'para' },
      { t: 'fig', k: 1 },
      { t: 'para' },
      row,
    ]);
    expect(withFig.ok && withFig.choices.every((c) => c.segs.length === 0 && c.fig === null)).toBe(true);
    expect(splitChoices([{ t: 'text', s: 'Which shape?' }, { t: 'para' }, row]).ok).toBe(false);
  });
});

describe('parseTrivialProblem', () => {
  const html = (body: string) => body;
  it('imports listed choices-in-figure problems with letters only (ids on the reviewed list)', () => {
    // amc8-2000-4 is on CHOICES_IN_FIGURE; the HTML here is synthetic.
    const r = parseTrivialProblem(
      'amc8-2000-4',
      4,
      html(
        '<p>Which graph shows a made-up growth?</p><p><img class="latexcenter" src="/data/aops/x/4-fig1.png" width="900" alt=""></p>',
      ),
      'mc5',
    );
    expect('reason' in r.result).toBe(false);
    if (!('reason' in r.result)) {
      expect(r.result.choices?.map((c) => c.label + c.src)).toEqual(['A', 'B', 'C', 'D', 'E']);
      expect(r.result.figures).toHaveLength(1);
      expect(r.result.statement).toContain('{{diagram:1}}');
    }
  });
  it('drops unrendered wiki heading text after the statement (synthetic)', () => {
    const r = parseTrivialProblem(
      'aime-1900-5',
      5,
      '<p>Made-up: find the number of widgets.</p><p>==Video Solution</p><p>Watch it here.</p>',
      'int_0_999',
    );
    expect('reason' in r.result).toBe(false);
    if (!('reason' in r.result)) {
      expect(r.result.statement).toBe('Made-up: find the number of widgets.');
    }
    expect(r.reportNotes.join(' ')).toMatch(/wiki heading/);
  });
  it('keeps an unlisted problem without choices skipped', () => {
    const r = parseTrivialProblem(
      'amc8-1900-4',
      4,
      '<p>Which graph shows a made-up growth?</p><p><img class="latexcenter" src="/data/aops/x/4-fig1.png" width="900" alt=""></p>',
      'mc5',
    );
    expect('reason' in r.result && r.result.reason).toMatch(/not found/);
  });
  it('keeps currency dollars in statement math, prose and choices', () => {
    const r = parseTrivialProblem(
      'amc12-1900-9',
      9,
      String.raw`<p>Made-up: \(3\) pens cost \(\$1.00\), a cap costs \(\textdollar 2\), \(\,\)\(\$\,1.50\) each; a tip of \$4 or $5.</p><p>\(\textbf{(A) }\ \$1.05\qquad\textbf{(B) }\ \$1.25\qquad\textbf{(C) }\ \$1.45\qquad\textbf{(D) }\ \$1.65\qquad\textbf{(E) }\ \$1.85\)</p>`,
      'mc5',
    );
    expect('reason' in r.result).toBe(false);
    if (!('reason' in r.result)) {
      const st = r.result.statement;
      expect(st).toContain(String.raw`\(\$1.00\)`);
      expect(st).toContain(String.raw`\(\textdollar 2\)`);
      expect(st).toContain(String.raw`\(\$\,1.50\)`);
      expect(st).toContain(String.raw`tip of \$4 or \$5`);
      expect(st).not.toContain(String.raw`\\$`);
      expect(r.result.choices?.map((c) => c.src)).toEqual(
        ['1.05', '1.25', '1.45', '1.65', '1.85'].map((v) => String.raw`\(\$${v}\)`),
      );
      expect(katexFailures(r.result)).toEqual([]);
    }
  });
  it('repairs a tabular so the problem renders', () => {
    const r = parseTrivialProblem(
      'aime-1900-1',
      1,
      '<p>Use the made-up table.</p><p>\\[\\begin{tabular}{|c|c|}\\hline Apples &amp; 3\\\\ \\hline Pears &amp; 4\\\\ \\hline\\end{tabular}\\]</p><p>Find the total.</p>',
      'int_0_999',
    );
    expect('reason' in r.result).toBe(false);
    if (!('reason' in r.result)) {
      expect(katexFailures(r.result)).toEqual([]);
      expect(r.reportNotes.join(' ')).toMatch(/tabular/);
    }
  });
});
