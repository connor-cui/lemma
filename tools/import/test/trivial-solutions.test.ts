// Top-solution extraction for the D1 `solution` table (tools/import/src/trivial/solutions.ts), on
// fixture HTML shaped like the Trivial data set (MediaWiki sections, \( \) math, local figures).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  extractSolutions,
  type ImageResolver,
  isVideoOnly,
  pickTopSolution,
  sanitizeNodes,
  splitSections,
  topSolutionHtml,
} from '../src/trivial/solutions';

const h2 = (t: string) => `<h2><span class="mw-headline" id="${t.replace(/ /g, '_')}">${t}</span></h2>`;
const noImg: ImageResolver = () => null;

describe('pickTopSolution', () => {
  it('takes the first solution section and keeps its credit line', () => {
    const html = `${h2('Solution 1')}<p>First way \\(x=1\\).</p><p>~alpha</p>${h2('Solution 2')}<p>Second.</p>`;
    const top = topSolutionHtml(html, noImg);
    expect(top).toEqual({ heading: 'Solution 1', html: '<p>First way \\(x=1\\).</p><p>~alpha</p>' });
  });

  it('skips video sections, by heading or by being only a video link', () => {
    const html = [
      h2('Video Solution by Someone'),
      '<p><a class="external" href="https://youtu.be/abc">https://youtu.be/abc</a></p>',
      h2('Solution (quick)'),
      '<p><a class="external" href="https://www.youtube.com/watch?v=x">watch</a> ~beta</p>',
      h2('Solution 2'),
      '<p>The real one.</p>',
    ].join('');
    expect(pickTopSolution(html)?.heading).toBe('Solution 2');
    expect(isVideoOnly(splitSections(html)[1] as never)).toBe(true);
  });

  it('keeps a Diagram section in front, takes headless text whole, and gives null for videos only', () => {
    const d = `${h2('Diagram')}<p>A figure.</p>${h2('Solution')}<p>Uses it.</p>${h2('See also')}<p>x</p>`;
    expect(topSolutionHtml(d, noImg)?.html).toBe('<p>A figure.</p><p>Uses it.</p>');
    expect(topSolutionHtml('<p>Solution: whole text.</p>', noImg)?.html).toBe('<p>Solution: whole text.</p>');
    expect(
      topSolutionHtml(`${h2('Video Solution')}<p><a href="https://youtu.be/z">z</a></p>`, noImg),
    ).toBeNull();
    expect(topSolutionHtml('', noImg)).toBeNull();
  });
});

describe('sanitizeNodes', () => {
  const ser = (html: string, img: ImageResolver = noImg) =>
    sanitizeNodes(splitSections(html)[0]?.nodes ?? [], img);

  it('keeps the safe subset and drops scripts, styles, handlers and unsafe links', () => {
    const out = ser(
      '<p style="color:red" onclick="x()"><b>Bold</b> <i>it</i> <script>alert(1)</script>' +
        '<a href="javascript:alert(1)">bad</a> <a href="https://example.test/a?b=1&amp;c">ok</a></p>' +
        '<ul style="x"><li>one</li></ul><iframe src="https://e.test"></iframe><div style="a">d</div>',
    );
    expect(out).toBe(
      '<p><strong>Bold</strong> <em>it</em> bad <a href="https://example.test/a?b=1&amp;c" target="_blank" rel="noopener noreferrer nofollow">ok</a></p>' +
        '<ul><li>one</li></ul><div>d</div>',
    );
  });

  it('escapes text so TeX stays source and nothing becomes markup', () => {
    expect(ser('<p>\\(a&lt;b\\) &lt;img src=x onerror=y&gt;</p>')).toBe(
      '<p>\\(a&lt;b\\) &lt;img src=x onerror=y&gt;</p>',
    );
  });

  it('rewrites local figures to /d/ with a size, and leaves out images it cannot resolve', () => {
    const img: ImageResolver = (src) =>
      src.endsWith('fig1.png') ? { url: '/d/abc.png', width: 800, height: 400 } : null;
    const stats = { droppedImages: 0 };
    const out = sanitizeNodes(
      splitSections(
        '<p><img class="latexcenter" src="/data/aops/X/1-fig1.png" width="404" alt=""><img src="https://evil.test/t.png"></p>',
      )[0]?.nodes ?? [],
      img,
      stats,
    );
    expect(out).toBe(
      '<p><img src="/d/abc.png" width="404" height="202" alt="Diagram for this solution" loading="lazy" decoding="async"></p>',
    );
    expect(stats.droppedImages).toBe(1);
  });
});

describe('extractSolutions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lemma-sol-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('maps ids like the importer, follows shared-problem pages, and reports problems without one', () => {
    mkdirSync(join(dir, 'aops'), { recursive: true });
    writeFileSync(
      join(dir, 'aops', '2001_AMC_12.json'),
      JSON.stringify({
        test: '2001 AMC 12',
        year: 2001,
        problems: {
          '1': { problem: '<p>P</p>', solutions: `${h2('Solution 1')}<p>Fixture solution.</p>`, answer: 'A' },
          '2': {
            problem: '<p>Q</p>',
            solutions: `${h2('Video Solution')}<p><a href="https://youtu.be/q">q</a></p>`,
          },
        },
      }),
    );
    writeFileSync(
      join(dir, 'aops', '2001_AMC_10.json'),
      JSON.stringify({
        test: '2001 AMC 10',
        year: 2001,
        problems: { '3': { page: '2001 AMC 12 Problems/Problem 1' } },
      }),
    );
    const r = extractSolutions({
      data: dir,
      published: new Set(['amc12-2001-1', 'amc12-2001-2', 'amc10-2001-3']),
    });
    const byId = new Map(r.records.map((x) => [x.problem_id, x]));
    expect(byId.get('amc12-2001-1')?.html).toBe('<p>Fixture solution.</p>');
    expect(byId.get('amc12-2001-1')?.source).toBe('the AoPS Wiki');
    expect(byId.get('amc12-2001-1')?.more_url).toMatch(/2001_AMC_12_Problems\/Problem_1$/);
    expect(byId.get('amc10-2001-3')?.html).toBe('<p>Fixture solution.</p>');
    expect(byId.get('amc10-2001-3')?.more_url).toMatch(/2001_AMC_12_Problems\/Problem_1$/);
    expect(r.missing).toEqual([
      { problem_id: 'amc12-2001-2', reason: 'only video solutions (or an empty section)' },
    ]);
  });
});
