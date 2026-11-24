// AoPS saved-page parser (M2 "Inbox and importer"). All page content here is SYNTHETIC: made-up
// problems in the AoPS MediaWiki saved-page format, never real contest text.

import { describe, expect, it } from 'vitest';
import { decodeEntities, parseHtml, textOf } from '../src/aops/html';
import { cleanTitle, examPageUrl, identifyTitle, pageTitle, problemUrl } from '../src/aops/page';
import {
  contentRoot,
  linearize,
  type ParsedProblem,
  type ProblemFailure,
  parseAnswerKeyPage,
  parseKeyItem,
  parseProblemsPage,
} from '../src/aops/parse';
import {
  altToMath,
  escapeProse,
  findChoiceMarkers,
  type Seg,
  splitChoices,
  trimSeparators,
} from '../src/aops/tex';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const L = (tex: string, cls = 'latex') =>
  `<img src="./x_files/${tex.length}.png" class="${cls}" alt="${esc(tex)}" width="20" height="10">`;
const CHOICES = L(
  '$\\textbf{(A) }\\frac{1}{2}\\qquad\\textbf{(B) }1\\qquad\\textbf{(C) }\\frac{3}{2}\\qquad\\textbf{(D) }2\\qquad\\textbf{(E) }\\frac{5}{2}$',
);

function page(
  title: string,
  body: string,
  opts: { wrapper?: 'parser-output' | 'content-text' | 'none' } = {},
): string {
  const wrap = opts.wrapper ?? 'parser-output';
  const inner =
    wrap === 'parser-output'
      ? `<div id="mw-content-text" class="mw-content-ltr"><div class="mw-parser-output">${body}</div></div>`
      : wrap === 'content-text'
        ? `<div id="mw-content-text">${body}</div>`
        : body;
  return `<!DOCTYPE html><html><head><title>${title} - AoPS Wiki</title><script>var x = "<h2>Problem 9</h2>";</script></head>
<body><div id="content"><h1 id="firstHeading" class="firstHeading">${title}</h1><div id="bodyContent">${inner}</div></div></body></html>`;
}

const H2 = (t: string) =>
  `<h2><span class="mw-headline" id="${t.replace(/ /g, '_')}">${t}</span><span class="mw-editsection"><span class="mw-editsection-bracket">[</span><a href="#">edit</a><span class="mw-editsection-bracket">]</span></span></h2>`;
const SOL = (n: number) => `<p><a href="/wiki/index.php/X/Problem_${n}" title="X">Solution</a></p>`;

function parse(title: string, body: string, opts?: Parameters<typeof page>[2]) {
  const doc = parseHtml(page(title, body, opts));
  const id = identifyTitle(pageTitle(doc, 'f.html'));
  if (!id.ok) throw new Error(id.reason);
  const fmt =
    id.page.contest === 'aime'
      ? 'int_0_999'
      : ['usamo', 'usajmo', 'imo'].includes(id.page.contest)
        ? 'proof'
        : 'mc5';
  return parseProblemsPage(doc, id.page, fmt);
}

function only(r: ReturnType<typeof parse>, n = 1): ParsedProblem {
  const p = r.problems.find((x) => x.n === n);
  if (!p) throw new Error(`problem ${n} not parsed: ${JSON.stringify(r.failures)}`);
  return p;
}

function failure(r: ReturnType<typeof parse>, n = 1): ProblemFailure {
  const f = r.failures.find((x) => x.n === n);
  if (!f) throw new Error(`problem ${n} did not fail`);
  return f;
}

describe('HTML parser', () => {
  it('decodes named and numeric entities, keeps unknown ones', () => {
    expect(decodeEntities('a &lt; b &amp;&amp; c &gt; d &#36;5 &#x3B1; &nbsp;&bogus; &amp')).toBe(
      'a < b && c > d $5 α \u00a0&bogus; &',
    );
  });
  it('closes <p> and <li> implicitly and ignores stray end tags', () => {
    const doc = parseHtml('<div><p>one<p>two</span></div><ol><li>A<li>B</ol></p>');
    const ps = linearize(doc);
    expect(ps.length).toBeGreaterThan(0);
    expect(textOf(doc)).toBe('onetwoAB');
  });
  it('treats <script> and <style> as raw text (a fake heading inside a script is not a heading)', () => {
    const doc = parseHtml('<script>if (a<b) document.write("<h2>Problem 1</h2>")</script><h2>Real</h2>');
    const items = linearize(doc);
    expect(
      items.filter((i) => i.kind === 'heading').map((i) => (i.kind === 'heading' ? i.text : '')),
    ).toEqual(['Real']);
  });
  it('reads unquoted, single-quoted and entity-bearing attributes', () => {
    const doc = parseHtml(`<img alt='$a&lt;b$' src=./f.png class=latex>`);
    const img = doc.children[0];
    expect(img?.type === 'el' && img.attrs).toEqual({ alt: '$a<b$', src: './f.png', class: 'latex' });
  });
});

describe('page titles', () => {
  it.each([
    ['2023 AMC 10A Problems', 'amc10-2023a', 'problems'],
    ['2021 Fall AMC 12B Problems', 'amc12-2021fb', 'problems'],
    ['2001 AMC 12 Problems', 'amc12-2001', 'problems'],
    ['2019 AMC 8 Problems', 'amc8-2019', 'problems'],
    ['2024 AIME I Problems', 'aime-2024i', 'problems'],
    ['2024 AIME II Answer Key', 'aime-2024ii', 'answer_key'],
    ['1995 AIME Problems', 'aime-1995', 'problems'],
    ['2023 USAMO Problems', 'usamo-2023', 'problems'],
    ['2023 USAJMO Problems', 'usajmo-2023', 'problems'],
    ['2023 IMO Problems', 'imo-2023', 'problems'],
    ['2023 AMC 10A Answer Key', 'amc10-2023a', 'answer_key'],
    ['2023 AMC 10A Problems/Problem 5', 'amc10-2023a', 'problem'],
    ['2023_AMC_10A_Problems', 'amc10-2023a', 'problems'],
    ['1999 AMC 10Z Problems', 'amc10-1999z', 'problems'],
    ['1999 IMO Z Problems', 'imo-1999z', 'problems'],
    ['1985 AHSME Problems', 'ahsme-1985', 'problems'],
    ['1990 AJHSME Problems', 'ajhsme-1990', 'problems'],
    ['2002 AMC 12P Problems/Problem 3', 'amc12-2002p', 'problem'],
  ])('%s → %s (%s)', (title, examId, kind) => {
    const r = identifyTitle(title);
    expect(r.ok && r.page.examId).toBe(examId);
    expect(r.ok && r.page.kind).toBe(kind);
  });
  it.each([
    ['Main Page'],
    ['2023 AMC 10C Problems'],
    ['1999 AMC 10A Problems'],
    ['2021 AMC 8 Problems'],
    ['1949 AHSME Problems'],
    ['2003 AMC 10P Problems'],
    ['2023 AMC 10A Problems/Solutions'],
    ['1980 IMO Problems'],
  ])('rejects %s', (title) => {
    expect(identifyTitle(title).ok).toBe(false);
  });
  it('strips the site suffix and prefers h1#firstHeading over <title>', () => {
    expect(cleanTitle('2023 AMC 10A Problems - AoPS Wiki')).toBe('2023 AMC 10A Problems');
    const doc = parseHtml('<title>Wrong - AoPS Wiki</title><h1 id="firstHeading">2023 AMC 12A Problems</h1>');
    expect(pageTitle(doc, 'x.html')).toBe('2023 AMC 12A Problems');
    expect(pageTitle(parseHtml('<p>no title</p>'), '2024 AIME I Problems - AoPS Wiki.html')).toBe(
      '2024 AIME I Problems',
    );
  });
  it('builds source URLs: AoPS for real exams, example.invalid for synthetic ones', () => {
    const r = identifyTitle('2023 AMC 10A Problems');
    if (!r.ok) throw new Error();
    expect(problemUrl(r.page, 7, 'Problem_7')).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2023_AMC_10A_Problems#Problem_7',
    );
    const z = identifyTitle('1999 AMC 10Z Problems');
    if (!z.ok) throw new Error();
    expect(examPageUrl(z.page)).toMatch(/^https:\/\/example\.invalid\//);
  });
});

describe('LaTeX alt text', () => {
  it.each([
    ['$x^2$', false, 'x^2', false],
    ['$$x^2$$', false, 'x^2', true],
    ['\\[x^2\\]', false, 'x^2', true],
    ['\\(x\\)', false, 'x', false],
    ['$x$', true, 'x', true],
    ['\\begin{align*}a&=b\\end{align*}', false, '\\begin{align*}a&=b\\end{align*}', true],
    ['$\\begin{align*}a&=b\\end{align*}$', false, '\\begin{align*}a&=b\\end{align*}', true],
    ['$\\$5$', false, '\\$5', false],
    ['$a\\ $', false, 'a\\ ', false],
  ])('%s (centered %s)', (alt, centered, body, display) => {
    const m = altToMath(alt, centered);
    expect(m).toMatchObject({ body, display });
  });
  it('keeps an undelimited alt with a note, and refuses empty or multi-formula alts', () => {
    expect(altToMath('x+1', false)).toMatchObject({
      body: 'x+1',
      note: expect.stringContaining('without $'),
    });
    expect(altToMath('  ', false)).toHaveProperty('error');
    expect(altToMath('$a$ and $b$', false)).toHaveProperty('error');
    expect(altToMath('$$', false)).toHaveProperty('error');
  });
  it('refuses an alt whose closing $ is escaped (an unterminated formula)', () => {
    expect(altToMath('$a\\$', false)).toHaveProperty('error');
  });
  it('escapes prose specials', () => {
    expect(escapeProse('costs $5 {x} a\\b')).toBe('costs \\$5 \\{x\\} a\\\\b');
  });
  it('keeps an already escaped dollar in prose as one \\$ (no backslash shown before it)', () => {
    expect(escapeProse(String.raw`paid \$4 and $3`)).toBe(String.raw`paid \$4 and \$3`);
    expect(escapeProse(String.raw`a\b \$1`)).toBe(String.raw`a\\b \$1`);
  });
});

describe('answer choices', () => {
  const seg = (s: string): Seg => ({ t: 'math', s, display: false });
  it.each([
    [
      '\\textbf{(A) }1\\qquad\\textbf{(B) }2\\qquad\\textbf{(C) }3\\qquad\\textbf{(D) }4\\qquad\\textbf{(E) }5',
    ],
    [
      '\\mathrm{(A)}\\ 1 \\qquad\\mathrm{(B)}\\ 2 \\qquad\\mathrm{(C)}\\ 3 \\qquad\\mathrm{(D)}\\ 4 \\qquad\\mathrm{(E)}\\ 5',
    ],
    ['\\text{(A) }1\\quad\\text{(B) }2\\quad\\text{(C) }3\\quad\\text{(D) }4\\quad\\text{(E) }5'],
    ['{\\bf (A)}\\ 1\\qquad{\\bf (B)}\\ 2\\qquad{\\bf (C)}\\ 3\\qquad{\\bf (D)}\\ 4\\qquad{\\bf (E)}\\ 5'],
    [
      '(\\mathrm{A})\\ 1\\qquad(\\mathrm{B})\\ 2\\qquad(\\mathrm{C})\\ 3\\qquad(\\mathrm{D})\\ 4\\qquad(\\mathrm{E})\\ 5',
    ],
    [
      '\\textbf{(A)}~1\\qquad\\textbf{(B)}~2\\qquad\\textbf{(C)}~3\\qquad\\textbf{(D)}~4\\qquad\\textbf{(E)}~5',
    ],
    [
      '\\mathrm{(A) \\ } 1 \\qquad \\mathrm{(B) \\ } 2 \\qquad \\mathrm{(C) \\ } 3 \\qquad \\mathrm{(D) \\ } 4 \\qquad \\mathrm{(E) \\ } 5',
    ],
    ['(A)\\ 1\\qquad (B)\\ 2\\qquad (C)\\ 3\\qquad (D)\\ 4\\qquad (E)\\ 5'],
  ])('splits %s', (tex) => {
    const r = splitChoices([seg(tex)]);
    expect(r.ok).toBe(true);
    if (r.ok)
      expect(r.choices.map((c) => c.segs.map((s) => (s.t === 'math' ? s.s : '')).join(''))).toEqual([
        '1',
        '2',
        '3',
        '4',
        '5',
      ]);
  });
  it('splits choices spread over two formulas and keeps fractions intact', () => {
    const r = splitChoices([
      seg('\\textbf{(A) }\\frac{1}{2}\\qquad\\textbf{(B) }\\dfrac{2}{3}\\qquad'),
      { t: 'text', s: ' ' },
      seg('\\textbf{(C) }\\frac34\\qquad\\textbf{(D) }\\tfrac{4}{5}\\qquad\\textbf{(E) }\\frac{5}{6}'),
    ]);
    expect(r.ok && r.choices.map((c) => (c.segs[0] as { s: string }).s)).toEqual([
      '\\frac{1}{2}',
      '\\dfrac{2}{3}',
      '\\frac34',
      '\\tfrac{4}{5}',
      '\\frac{5}{6}',
    ]);
  });
  it('splits choices written inside their wrapper (mathrm{(A) 5})', () => {
    const r = splitChoices([
      seg(
        String.raw`\mathrm{(A) 5 } \qquad \mathrm{(B) 6 } \qquad \mathrm{(C) 7 } \qquad \mathrm{(D) 8 } \qquad \mathrm{(E) \frac{1}{2} }`,
      ),
    ]);
    expect(r.ok && r.choices.map((c) => (c.segs[0] as { s: string }).s)).toEqual([
      String.raw`\mathrm{ 5 }`,
      String.raw`\mathrm{ 6 }`,
      String.raw`\mathrm{ 7 }`,
      String.raw`\mathrm{ 8 }`,
      String.raw`\mathrm{ \frac{1}{2} }`,
    ]);
  });
  it('splits plain-text choices', () => {
    const r = splitChoices([{ t: 'text', s: '(A) Alice (B) Bob (C) Carol (D) Dave (E) Eve' }]);
    expect(r.ok && r.choices.map((c) => (c.segs[0] as { s: string }).s)).toEqual([
      'Alice',
      'Bob',
      'Carol',
      'Dave',
      'Eve',
    ]);
  });
  it('uses the last complete A–E run, so an earlier "(A)" in the statement is left alone', () => {
    const r = splitChoices([
      { t: 'text', s: 'Point (A) is shown. Which is true?' },
      { t: 'para' },
      seg(
        '\\textbf{(A) }1\\qquad\\textbf{(B) }2\\qquad\\textbf{(C) }3\\qquad\\textbf{(D) }4\\qquad\\textbf{(E) }5',
      ),
    ]);
    expect(r.ok && r.before.map((s) => (s.t === 'text' ? s.s : s.t))).toEqual([
      'Point (A) is shown. Which is true?',
      'para',
    ]);
  });
  it('refuses incomplete, out-of-order, empty and brace-breaking choices', () => {
    expect(
      splitChoices([seg('\\textbf{(A) }1\\qquad\\textbf{(B) }2\\qquad\\textbf{(C) }3\\qquad\\textbf{(D) }4')])
        .ok,
    ).toBe(false);
    expect(
      splitChoices([
        seg(
          '\\textbf{(A) }1\\qquad\\textbf{(C) }2\\qquad\\textbf{(B) }3\\qquad\\textbf{(D) }4\\qquad\\textbf{(E) }5',
        ),
      ]).ok,
    ).toBe(false);
    const empty = splitChoices([
      seg(
        '\\textbf{(A) }\\qquad\\textbf{(B) }2\\qquad\\textbf{(C) }3\\qquad\\textbf{(D) }4\\qquad\\textbf{(E) }5',
      ),
    ]);
    expect(!empty.ok && empty.error).toMatch(/choice A is empty/);
    const braces = splitChoices([
      seg('\\text{(A) one \\qquad (B) two \\qquad (C) three \\qquad (D) four \\qquad (E) five}'),
    ]);
    expect(!braces.ok && braces.error).toMatch(/unbalanced braces/);
    const env = splitChoices([
      seg(
        '\\begin{array}{ll}\\textbf{(A) }1&\\textbf{(B) }2\\\\\\textbf{(C) }3&\\textbf{(D) }4\\\\\\textbf{(E) }5\\end{array}',
      ),
    ]);
    expect(env.ok).toBe(false);
  });
  it('finds no markers in a statement without choices', () => {
    expect(findChoiceMarkers([seg('f(A)+f(B)')])).toBeNull();
  });
  it('trims separators but not escaped characters', () => {
    expect(trimSeparators('\\qquad 3\\sqrt{2}\\quad ')).toBe('3\\sqrt{2}');
    expect(trimSeparators('\\ \\,5\\;\\\\')).toBe('5');
    expect(trimSeparators('7,')).toBe('7');
    expect(trimSeparators('\\$5')).toBe('\\$5');
  });
});

describe('Problems pages', () => {
  it('parses statements, inline and display math, choices and the solution cut-off', () => {
    const r = parse(
      '2023 AMC 10A Problems',
      `<table class="wikitable"><tr><td>nav</td></tr></table>
<div id="toc" class="toc"><h2>Contents</h2><ul><li>Problem 1</li></ul></div>
${H2('Problem 1')}<p>What is ${L('$\\frac12+1$')} &amp; more? It costs $5 in {braces}.</p>
<p>${L('$$\\sum_{k=1}^{3} k$$', 'latexcenter')}</p><p>${CHOICES}</p>${SOL(1)}<p>Not part of the problem.</p>
${H2('See also')}<p>links</p>`,
    );
    const p = only(r);
    expect(p.statement).toBe(
      'What is \\(\\frac12+1\\) & more? It costs \\$5 in \\{braces\\}.\n\n\\[\\sum_{k=1}^{3} k\\]',
    );
    expect(p.choices?.map((c) => c.src)).toEqual([
      '\\(\\frac{1}{2}\\)',
      '\\(1\\)',
      '\\(\\frac{3}{2}\\)',
      '\\(2\\)',
      '\\(\\frac{5}{2}\\)',
    ]);
    expect(r.failures).toEqual([]);
  });

  it('handles MediaWiki 1.4x heading wrappers, <p> splits and a bare #mw-content-text', () => {
    const body = `<div class="mw-heading mw-heading2"><h2 id="Problem_1">Problem 1</h2><span class="mw-editsection">[edit]</span></div>
<p>First half of the</p><p>question with ${L('$x$')}.</p><div><p>${CHOICES}</p></div>${SOL(1)}
<div class="mw-heading mw-heading2"><h2 id="Problem_2">Problem 2</h2></div><p>Next ${L('$y$')}?</p><p>${CHOICES}</p>`;
    const r = parse('2023 AMC 10A Problems', body, { wrapper: 'content-text' });
    expect(only(r, 1).statement).toBe('First half of the\n\nquestion with \\(x\\).');
    expect(only(r, 1).sectionId).toBe('Problem_1');
    expect(only(r, 2).statement).toBe('Next \\(y\\)?');
  });

  it('keeps an Asymptote figure as a statement diagram with an anchor, and reads "not drawn to scale"', () => {
    const fig = `<img src="./x_files/abc.png" class="latexcenter" alt="[asy] draw((0,0)--(1,1)); [/asy]" width="100" height="80">`;
    const r = parse(
      '2023 AMC 10A Problems',
      `${H2('Problem 3')}<p>In the figure, not drawn to scale, find the angle.</p><p>${fig}</p><p>${CHOICES}</p>`,
    );
    const p = only(r, 3);
    expect(p.statement).toBe('In the figure, not drawn to scale, find the angle.\n\n{{diagram:1}}');
    expect(p.figures).toEqual([
      { n: 1, role: 'statement', src: './x_files/abc.png', alt: null, width: 100, height: 80 },
    ]);
    expect(p.notToScale).toBe(true);
  });

  it('turns figures inside the choice line into choice diagrams', () => {
    const img = (k: string) =>
      `<img src="./x_files/${k}.png" class="latexcenter" alt="[asy] draw(unitcircle); [/asy]">`;
    const r = parse(
      '2023 AMC 10A Problems',
      `${H2('Problem 4')}<p>Which figure has the most symmetry?</p><p>${L('$\\textbf{(A)}$')}${img('a')}${L('$\\textbf{(B)}$')}${img('b')}${L('$\\textbf{(C)}$')}${img('c')}${L('$\\textbf{(D)}$')}${img('d')}${L('$\\textbf{(E)}$')}${img('e')}</p>`,
    );
    const p = only(r, 4);
    expect(p.choices?.map((c) => c.diagram_role)).toEqual([
      'choice_A',
      'choice_B',
      'choice_C',
      'choice_D',
      'choice_E',
    ]);
    expect(p.figures.map((f) => f.role)).toEqual([
      'choice_A',
      'choice_B',
      'choice_C',
      'choice_D',
      'choice_E',
    ]);
    expect(p.statement).toBe('Which figure has the most symmetry?');
  });

  it('fails one problem (not the page) for a LaTeX image without alt, a table, missing choices', () => {
    const r = parse(
      '2023 AMC 10A Problems',
      `${H2('Problem 1')}<p>What is <img class="latex" src="./x_files/q.png">?</p><p>${CHOICES}</p>
${H2('Problem 2')}<table><tr><td>1</td></tr></table><p>${CHOICES}</p>
${H2('Problem 3')}<p>No choices here.</p>
${H2('Problem 4')}<p>Fine ${L('$z$')}.</p><p>${CHOICES}</p>
${H2('Problem 5')}<p>${L('$a$ and $b$')}</p><p>${CHOICES}</p>
${H2('Problem 6')}${SOL(6)}`,
    );
    expect(failure(r, 1).reason).toMatch(/no alt text/);
    expect(failure(r, 2).reason).toMatch(/<table>/);
    expect(failure(r, 3).reason).toMatch(/answer choices/);
    expect(failure(r, 5).reason).toMatch(/more than one formula/);
    expect(failure(r, 6).reason).toMatch(/empty/);
    expect(only(r, 4).statement).toBe('Fine \\(z\\).');
  });

  it('reports a duplicate problem heading and keeps the first', () => {
    const r = parse(
      '2023 AMC 10A Problems',
      `${H2('Problem 1')}<p>One ${L('$1$')}</p><p>${CHOICES}</p>${H2('Problem 1')}<p>Two</p>`,
    );
    expect(only(r).statement).toBe('One \\(1\\)');
    expect(failure(r).reason).toMatch(/second "Problem 1"/);
  });

  it('strips zero-width characters and keeps NBSP', () => {
    const r = parse(
      '2024 AIME I Problems',
      `${H2('Problem 1')}<p>Find\u200b the&nbsp;value of ${L('$n$')}.</p>`,
    );
    const p = only(r);
    expect(p.statement).toBe('Find the\u00a0value of \\(n\\).');
    expect(p.notes.join(' ')).toMatch(/invisible/);
  });

  it('AIME problems have no choices; content after a list of choices-like text stays', () => {
    const r = parse('2024 AIME I Problems', `${H2('Problem 2')}<p>Let ${L('$N$')} be (A) the answer.</p>`);
    expect(only(r, 2).choices).toBeNull();
    expect(only(r, 2).statement).toBe('Let \\(N\\) be (A) the answer.');
  });

  it('olympiad pages: Day 1 / Day 2 headings with h3 problems; MathJax script math', () => {
    const r = parse(
      '2023 USAMO Problems',
      `${H2('Day 1')}<h3><span class="mw-headline" id="Problem_1">Problem 1</span></h3><p>Prove that <script type="math/tex">a^2 \\ge 0</script> for real <script type="math/tex; mode=display">a</script></p>
<h3><span class="mw-headline" id="Problem_2">Problem 2</span></h3><p>Show it.</p>${H2('Day 2')}<h3>Problem 4</h3><p>Four.</p>`,
    );
    expect(only(r, 1).statement).toBe('Prove that \\(a^2 \\ge 0\\) for real\n\n\\[a\\]');
    expect(only(r, 2).statement).toBe('Show it.');
    expect(only(r, 4).statement).toBe('Four.');
    expect(only(r, 4).sectionId).toBe('Problem_4');
  });

  it('single problem pages use the "Problem" section only', () => {
    const r = parse(
      '2023 AMC 10A Problems/Problem 7',
      `${H2('Problem')}<p>Seven ${L('$7$')}?</p><p>${CHOICES}</p>${H2('Solution 1')}<p>Because ${L('$7$')}.</p>`,
    );
    expect(only(r, 7).statement).toBe('Seven \\(7\\)?');
    expect(r.problems).toHaveLength(1);
  });

  it('superscripts in plain HTML become math; formatting tags are dropped', () => {
    const r = parse(
      '2024 AIME I Problems',
      `${H2('Problem 3')}<p>Area is 5 m<sup>2</sup>, <b>bold</b> and <i>it</i>.</p>`,
    );
    expect(only(r, 3).statement).toBe('Area is 5 m\\({}^{\\text{2}}\\), bold and it.');
  });

  it('a page with no problem headings parses to nothing, with a note', () => {
    const r = parse('2023 AMC 10A Problems', '<p>Nothing here.</p>');
    expect(r.problems).toEqual([]);
    expect(r.notes.join()).toMatch(/no "Problem n" headings/);
    expect(contentRoot(parseHtml(page('x', '<p>a</p>'))).attrs.class).toContain('mw-parser-output');
  });
});

describe('Answer Key pages', () => {
  it.each([
    ['C', 'mc5', 'C', []],
    ['(D)', 'mc5', 'D', []],
    [' b. ', 'mc5', 'B', []],
    ['C or D', 'mc5', 'C', ['D']],
    ['A, E', 'mc5', 'A', ['E']],
    ['033', 'int_0_999', '33', []],
    ['080 or 081 (both were accepted)', 'int_0_999', '80', ['81']],
    ['0', 'int_0_999', '0', []],
    ['999', 'int_0_999', '999', []],
  ] as const)('%s (%s)', (raw, fmt, answer, alt) => {
    expect(parseKeyItem(raw, fmt)).toEqual({ answer, alt });
  });
  it.each([
    ['F', 'mc5'],
    ['All', 'mc5'],
    ['1000', 'int_0_999'],
    ['12.5', 'int_0_999'],
    ['', 'mc5'],
  ] as const)('refuses %s (%s)', (raw, fmt) => {
    expect(parseKeyItem(raw, fmt)).toBeNull();
  });
  it('reads the first list with enough items and records multiple accepted answers', () => {
    const items = ['B', 'C or D', ...Array(23).fill('A')];
    const doc = parseHtml(
      page(
        '2023 AMC 10A Answer Key',
        `<ul><li>nav</li></ul><ol>${items.map((a) => `<li>${a}</li>`).join('')}</ol>`,
      ),
    );
    const k = parseAnswerKeyPage(doc, 'mc5', 25);
    expect('answers' in k && k.answers.slice(0, 3)).toEqual(['B', 'C', 'A']);
    expect('accepted' in k && k.accepted).toEqual({ '2': ['D'] });
  });
  it('fails on a short list or an unreadable answer', () => {
    const short = parseHtml(page('2023 AMC 10A Answer Key', `<ol>${'<li>A</li>'.repeat(24)}</ol>`));
    expect(parseAnswerKeyPage(short, 'mc5', 25)).toHaveProperty('error');
    const bad = parseHtml(
      page('2024 AIME I Answer Key', `<ol>${'<li>12</li>'.repeat(14)}<li>see note</li></ol>`),
    );
    const r = parseAnswerKeyPage(bad, 'int_0_999', 15);
    expect('error' in r && r.error).toMatch(/#15/);
  });
});
