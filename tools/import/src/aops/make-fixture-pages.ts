// Writes the SYNTHETIC AoPS-format fixture pages in fixtures/aops-pages/ (M2). Every problem on them
// is made up for tests; none is a real contest problem. The pages copy the structure of a MediaWiki
// page saved with "Webpage, complete": a <title> and h1#firstHeading, the article in
// .mw-parser-output, a navigation table and table of contents, h2 "Problem n" sections (Day 1 /
// Day 2 h2 with h3 problems for the olympiad), LaTeX as <img class="latex" alt="$…$">, display
// LaTeX as <img class="latexcenter">, Asymptote figures as <img class="latexcenter" alt="[asy]…">
// whose files sit in the page's _files/ folder, and "Solution" links after each problem.
//
//   npx tsx tools/import/src/aops/make-fixture-pages.ts
// then import them into the fixture content directory:
//   npx tsx tools/import/src/import-cli.ts --inbox fixtures/aops-pages --out fixtures/content --date 2026-11-19

import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from '@trainer/render';
import { REPO_ROOT } from '../paths';

export const PAGES_DIR = join(REPO_ROOT, 'fixtures', 'aops-pages');

// ------------------------------------------------------------------------------------------------
// Tiny image writers (synthetic figures; real imports copy the saved bytes)

type Rgba = [number, number, number, number];

class Canvas {
  data: Uint8Array;
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8Array(width * height * 4); // transparent, like Asymptote PNGs on AoPS
  }
  dot(x: number, y: number, c: Rgba, r = 1) {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const px = Math.round(x + dx);
        const py = Math.round(y + dy);
        if (px < 0 || py < 0 || px >= this.width || py >= this.height) continue;
        this.data.set(c, (py * this.width + px) * 4);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Rgba, r = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++)
      this.dot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, c, r);
  }
  poly(points: [number, number][], c: Rgba, r = 1) {
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length] as [number, number];
      this.line(p[0], p[1], q[0], q[1], c, r);
    });
  }
  circle(cx: number, cy: number, rad: number, c: Rgba, r = 1) {
    const n = Math.ceil(2 * Math.PI * rad);
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      this.dot(cx + rad * Math.cos(a), cy + rad * Math.sin(a), c, r);
    }
  }
}

const INK: Rgba = [0, 0, 0, 255];

function png(c: Canvas): Buffer {
  return encodePng({ width: c.width, height: c.height, data: c.data });
}

/**
 * A GIF89a with a 4-colour palette (index 0 transparent). LZW with a clear code after every two
 * pixels, so every code stays 3 bits wide: valid for every decoder, small enough for fixtures.
 */
function gif(c: Canvas): Buffer {
  const { width, height } = c;
  const idx: number[] = [];
  for (let i = 0; i < width * height; i++) idx.push((c.data[i * 4 + 3] ?? 0) > 0 ? 1 : 0);
  const bits: number[] = [];
  const put = (code: number) => {
    for (let b = 0; b < 3; b++) bits.push((code >> b) & 1);
  };
  const CLEAR = 4;
  const EOI = 5;
  put(CLEAR);
  idx.forEach((v, i) => {
    put(v);
    if (i % 2 === 1) put(CLEAR);
  });
  put(EOI);
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8 && i + b < bits.length; b++) byte |= (bits[i + b] ?? 0) << b;
    bytes.push(byte);
  }
  const blocks: number[] = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  const u16 = (v: number) => [v & 0xff, v >> 8];
  return Buffer.from([
    ...Buffer.from('GIF89a', 'ascii'),
    ...u16(width),
    ...u16(height),
    0b10000001, // global colour table, 2 bits per entry (4 colours)
    0,
    0,
    ...[255, 255, 255, 0, 0, 0, 128, 128, 128, 200, 200, 200],
    // Graphic control extension: colour 0 is transparent.
    0x21,
    0xf9,
    4,
    0b00000001,
    0,
    0,
    0,
    0,
    0x2c,
    ...u16(0),
    ...u16(0),
    ...u16(width),
    ...u16(height),
    0,
    2, // LZW minimum code size
    ...blocks,
    0,
    0x3b,
  ]);
}

function rightTriangle(): Buffer {
  const c = new Canvas(200, 160);
  c.poly(
    [
      [20, 140],
      [180, 140],
      [20, 20],
    ],
    INK,
  );
  c.line(20, 128, 32, 128, INK, 0);
  c.line(32, 128, 32, 140, INK, 0);
  return png(c);
}

function squareWithCircle(): Buffer {
  const c = new Canvas(160, 160);
  c.poly(
    [
      [10, 10],
      [150, 10],
      [150, 150],
      [10, 150],
    ],
    INK,
  );
  c.circle(80, 80, 70, INK);
  return gif(c);
}

function rectangleWithDiagonal(): Buffer {
  const c = new Canvas(260, 130);
  c.poly(
    [
      [10, 120],
      [250, 120],
      [250, 20],
      [10, 20],
    ],
    INK,
  );
  c.line(10, 120, 250, 20, INK);
  return png(c);
}

function triangleWithMedian(): Buffer {
  const c = new Canvas(240, 180);
  c.poly(
    [
      [90, 15],
      [15, 165],
      [225, 165],
    ],
    INK,
  );
  c.line(90, 15, 120, 165, INK);
  c.dot(120, 165, INK, 3);
  return png(c);
}

const HEXAGON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="160" viewBox="0 0 180 160" font-family="serif">
  <title>Regular hexagon with one side labelled 2</title>
  <polygon points="50,10 130,10 170,80 130,150 50,150 10,80" fill="none" stroke="#000" stroke-width="2"/>
  <text x="84" y="30" font-size="14" font-style="italic">2</text>
</svg>
`;

// ------------------------------------------------------------------------------------------------
// Page writer

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface PageWriter {
  files: Map<string, Buffer>;
  latex(alt: string, centered?: boolean): string;
  figure(name: string, bytes: Buffer, alt: string, w: number, h: number): string;
}

function writer(folder: string, encodeSpaces: boolean): PageWriter {
  const files = new Map<string, Buffer>();
  const prefix = `./${encodeSpaces ? folder.replace(/ /g, '%20') : folder}/`;
  return {
    files,
    latex(alt, centered = false) {
      // The real wiki names each LaTeX image by a hash; the parser reads only the alt.
      const h = createHash('sha256').update(alt).digest('hex').slice(0, 40);
      const w = Math.min(600, 12 + alt.length * 6);
      const cls = centered ? 'latexcenter' : 'latex';
      const style = centered ? '' : ' style="vertical-align: -3px"';
      return `<img src="${prefix}${h}.png" class="${cls}" alt="${esc(alt)}" width="${w}" height="${centered ? 40 : 17}"${style}>`;
    },
    figure(name, bytes, alt, w, h) {
      files.set(name, bytes);
      // An uploaded file ([[File:…|alt=…]]) is a linked plain <img>; Asymptote renders are latexcenter images.
      if (!alt.startsWith('[asy]'))
        return `<a href="/wiki/index.php/File:${name}" class="image"><img alt="${esc(alt)}" src="${prefix}${name}" decoding="async" width="${w}" height="${h}"></a>`;
      return `<img src="${prefix}${name}" class="latexcenter" alt="${esc(alt)}" width="${w}" height="${h}">`;
    },
  };
}

/** Inline `$…$` and display `$$…$$` in a template become LaTeX images; other text stays HTML. */
function rich(w: PageWriter, tpl: string): string {
  return tpl.replace(
    /\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g,
    (_m, disp: string | undefined, inl: string | undefined) =>
      disp !== undefined ? w.latex(`$$${disp}$$`, true) : w.latex(`$${inl}$`),
  );
}

type ChoiceStyle = 'textbf' | 'mathrm' | 'split';

interface McProblem {
  stmt: string[];
  choices: [string, string, string, string, string];
  style?: ChoiceStyle;
  fig?: { name: string; bytes: Buffer; alt: string; w: number; h: number; after?: number };
}

function choiceLine(w: PageWriter, cs: readonly string[], style: ChoiceStyle): string {
  const L = ['A', 'B', 'C', 'D', 'E'];
  if (style === 'mathrm')
    return `<p>${w.latex(`$\\mathrm{(A)}\\ ${cs[0]} \\qquad\\mathrm{(B)}\\ ${cs[1]} \\qquad\\mathrm{(C)}\\ ${cs[2]} \\qquad\\mathrm{(D)}\\ ${cs[3]} \\qquad\\mathrm{(E)}\\ ${cs[4]}$`)}\n</p>`;
  const parts = cs.map((c, i) => `\\textbf{(${L[i]}) }${c}`);
  if (style === 'split')
    return `<p>${w.latex(`$${parts.slice(0, 3).join('\\qquad')}\\qquad$`)}<br>\n${w.latex(`$${parts.slice(3).join('\\qquad')}$`)}\n</p>`;
  return `<p>${w.latex(`$${parts.join('\\qquad')}$`)}\n</p>`;
}

function head(title: string, slug: string): string {
  return `<!DOCTYPE html>
<!-- saved from url=(0071)https://example.invalid/lemma-synthetic/${slug} -->
<!-- SYNTHETIC FIXTURE for Lemma's AoPS importer tests. Every problem on this page is made up. -->
<html class="client-js vector-feature-zebra-design-disabled" lang="en" dir="ltr"><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<title>${title} - AoPS Wiki</title>
<script>document.documentElement.className="client-js";var RLCONF={"wgPageName":"${slug}","wgTitle":"${title}","wgIsArticle":true};if(1<2&&"</b>".length){}</script>
<link rel="stylesheet" href="./${title} - AoPS Wiki_files/load.php">
<meta name="generator" content="MediaWiki 1.35.1">
<link rel="canonical" href="https://example.invalid/lemma-synthetic/${slug}">
<style>.latex{vertical-align:middle}</style>
</head>
<body class="mediawiki ltr sitedir-ltr mw-hide-empty-elt ns-0 ns-subject page-${slug} rootpage-${slug} skin-vector action-view">
<div id="mw-page-base" class="noprint"></div>
<div id="content" class="mw-body" role="main">
\t<a id="top"></a>
\t<h1 id="firstHeading" class="firstHeading" lang="en">${title}</h1>
\t<div id="bodyContent" class="mw-body-content">
\t\t<div id="siteSub" class="noprint">From AoPS Wiki (SYNTHETIC test page: made-up problems)</div>
\t\t<div id="contentSub"></div>
\t\t<div id="jump-to-nav"></div><a class="mw-jump-link" href="#mw-head">Jump to navigation</a>
\t\t<div id="mw-content-text" lang="en" dir="ltr" class="mw-content-ltr"><div class="mw-parser-output">`;
}

function foot(title: string): string {
  return `<h2><span class="mw-headline" id="See_also">See also</span><span class="mw-editsection"><span class="mw-editsection-bracket">[</span><a href="#" title="Edit section: See also">edit</a><span class="mw-editsection-bracket">]</span></span></h2>
<ul><li><a href="#">${title.replace(/ (Problems|Answer Key)$/, '')}</a></li><li><a href="#">Mathematics competitions</a></li></ul>
<p>The problems on this page are SYNTHETIC test data for Lemma; they are not from any contest.
</p>
<!--
NewPP limit report
-->
</div></div><div class="printfooter">Retrieved from "<a dir="ltr" href="#">#</a>"</div>
\t\t<div id="catlinks" class="catlinks" data-mw="interface"><div id="mw-normal-catlinks" class="mw-normal-catlinks"><a href="#">Category</a>: <ul><li><a href="#">Synthetic fixtures</a></li></ul></div></div>
\t</div>
</div>
<div id="footer" role="contentinfo"><ul id="footer-info"><li id="footer-info-copyright">Synthetic fixture page.</li></ul></div>
</body></html>
`;
}

function navTable(label: string): string {
  return `<table class="wikitable" style="margin:0.5em auto; font-size:95%; border:1px solid #aaa;">
<tbody><tr><td colspan="2" style="text-align:center;"><b>${label}</b> (synthetic) | <a href="#">Answer Key</a> | <a href="#">Resources</a></td></tr>
<tr><td><a href="#">Preceded by<br>Problem 0</a></td><td><a href="#">Followed by<br>Problem 26</a></td></tr></tbody></table>`;
}

function toc(names: string[]): string {
  return `<div id="toc" class="toc" role="navigation" aria-labelledby="mw-toc-heading"><input type="checkbox" role="button" id="toctogglecheckbox" class="toctogglecheckbox" style="display:none"><div class="toctitle" lang="en" dir="ltr"><h2 id="mw-toc-heading">Contents</h2><span class="toctogglespan"><label class="toctogglelabel" for="toctogglecheckbox"></label></span></div>
<ul>
${names.map((n, i) => `<li class="toclevel-1 tocsection-${i + 1}"><a href="#${n.replace(/ /g, '_')}"><span class="tocnumber">${i + 1}</span> <span class="toctext">${n}</span></a></li>`).join('\n')}
</ul>
</div>`;
}

function h(level: 2 | 3, text: string): string {
  const id = text.replace(/ /g, '_');
  return `<h${level}><span class="mw-headline" id="${id}">${text}</span><span class="mw-editsection"><span class="mw-editsection-bracket">[</span><a href="#" title="Edit section: ${text}">edit</a><span class="mw-editsection-bracket">]</span></span></h${level}>`;
}

function solutionLink(page: string, n: number): string {
  return `<p><a href="/wiki/index.php/${page}/Problem_${n}" title="${page.replace(/_/g, ' ')}/Problem ${n}">Solution</a>\n</p>`;
}

// ------------------------------------------------------------------------------------------------
// The synthetic exams (made up; answers in the matching Answer Key pages)

const AMC: McProblem[] = [
  {
    stmt: ['What is $\\frac{1}{2}+\\frac{1}{3}$?'],
    choices: ['\\frac{1}{6}', '\\frac{2}{5}', '\\frac{5}{6}', '1', '\\frac{7}{6}'],
  },
  {
    stmt: ['A rectangle has length $8$ and width $5$. What is its perimeter?'],
    choices: ['13', '26', '30', '40', '80'],
  },
  { stmt: ['What is the value of $2^5-5^2$?'], choices: ['7', '0', '3', '10', '17'] },
  {
    stmt: [
      'In the right triangle shown, the legs have lengths $3$ and $4$. What is the length of the hypotenuse?',
    ],
    choices: ['4', '5', '6', '7', '12'],
    fig: {
      name: 'b1e0c0aa3f5e2d1c9a8b7c6d5e4f3a2b1c0d9e8f.png',
      bytes: rightTriangle(),
      alt: '[asy] draw((0,0)--(4,0)--(0,3)--cycle); draw(rightanglemark((4,0),(0,0),(0,3))); label("$4$",(2,0),S); label("$3$",(0,1.5),W); [/asy]',
      w: 200,
      h: 160,
    },
  },
  { stmt: ['How many positive divisors does $36$ have?'], choices: ['6', '8', '10', '12', '9'] },
  {
    stmt: [
      'A bag holds $3$ red marbles and $5$ blue marbles. One marble is drawn at random. What is the probability that it is red?',
    ],
    choices: ['\\frac{1}{8}', '\\frac{1}{5}', '\\frac{3}{8}', '\\frac{3}{5}', '\\frac{5}{8}'],
  },
  { stmt: ['If $3x+7=22$, what is $x$?'], choices: ['3', '5', '4', '6', '7'] },
  {
    stmt: ['What is the sum of the interior angles of a hexagon, in degrees?'],
    choices: ['540', '600', '720', '900', '1080'],
  },
  {
    stmt: ['The mean of the four numbers $4$, $8$, $15$, and $x$ is $10$. What is $x$?'],
    choices: ['10', '11', '12', '13', '14'],
    style: 'mathrm',
  },
  {
    stmt: ['If today is a Monday, what day of the week will it be <i>exactly</i> $100$ days from today?'],
    choices: ['\\text{Monday}', '\\text{Tuesday}', '\\text{Wednesday}', '\\text{Thursday}', '\\text{Friday}'],
  },
  {
    stmt: [
      'In the figure below, which is not drawn to scale, a circle is inscribed in a square of side length $6$. What is the area of the region inside the square but outside the circle?',
    ],
    choices: ['36-9\\pi', '36-6\\pi', '36-3\\pi', '9\\pi', '27'],
    fig: {
      name: 'c2f1d1bb4a6f3e2d0b9c8d7e6f5a4b3c2d1e0f9a.gif',
      bytes: squareWithCircle(),
      alt: '[asy] draw((0,0)--(6,0)--(6,6)--(0,6)--cycle); draw(circle((3,3),3)); [/asy]',
      w: 160,
      h: 160,
      after: 0,
    },
  },
  {
    stmt: ['What is $\\frac{2}{3}\\cdot\\frac{9}{4}$?'],
    choices: ['\\frac{1}{2}', '\\frac{2}{3}', '1', '\\frac{3}{2}', '2'],
  },
  { stmt: ['What is the smallest prime number greater than $50$?'], choices: ['51', '53', '55', '57', '59'] },
  {
    stmt: ['In how many distinct ways can the letters of the word &quot;LEMMA&quot; be arranged in a row?'],
    choices: ['24', '30', '60', '100', '120'],
  },
  { stmt: ['Evaluate $$\\sum_{k=1}^{10} k.$$'], choices: ['45', '50', '55', '60', '100'] },
  {
    stmt: ['Which of the following is equal to $\\sqrt{50}$?'],
    choices: ['5\\sqrt{2}', '2\\sqrt{5}', '10\\sqrt{5}', '25\\sqrt{2}', '5'],
  },
  {
    stmt: ['The regular hexagon shown has a side of length $2$. What is the perimeter of the hexagon?'],
    choices: ['6', '8', '10', '12', '14'],
    fig: {
      name: 'hexagon_synthetic.svg',
      bytes: Buffer.from(HEXAGON_SVG, 'utf8'),
      alt: 'Regular hexagon with one side labelled 2',
      w: 180,
      h: 160,
    },
  },
  { stmt: ['If $f(x)=2x^2-3$, what is $f(3)$?'], choices: ['9', '12', '15', '18', '33'] },
  {
    stmt: ['What is $0.25$ written as a common fraction?'],
    choices: ['\\frac{1}{2}', '\\frac{1}{3}', '\\frac{1}{4}', '\\frac{1}{5}', '\\frac{2}{5}'],
    style: 'split',
  },
  { stmt: ['What is the least common multiple of $12$ and $18$?'], choices: ['6', '18', '24', '36', '216'] },
  {
    stmt: ['How many integers $n$ with $1\\le n\\le 100$ are multiples of $3$ or of $5$ (or both)?'],
    choices: ['45', '47', '46', '48', '53'],
  },
  {
    stmt: [
      'A recipe uses flour and sugar in the ratio $5:2$ by volume. If $35$ cups of flour are used, how many cups of sugar are needed?',
    ],
    choices: ['7', '10', '14', '17.5', '20'],
  },
  {
    stmt: ['A fair six-sided die is rolled once.', 'What is the expected value of the number rolled?'],
    choices: ['3', '\\frac{7}{2}', '4', '\\frac{9}{2}', '6'],
  },
  { stmt: ['What is $\\log_2 64$?'], choices: ['4', '5', '8', '6', '32'] },
  {
    stmt: ['What is the distance between the points $(1,2)$ and $(4,6)$ in the coordinate plane?'],
    choices: ['3', '4', '6', '7', '5'],
  },
];
export const AMC_KEY = [
  'C',
  'B',
  'A',
  'B',
  'E',
  'C',
  'B',
  'C',
  'D',
  'C',
  'A',
  'D',
  'B',
  'C',
  'C',
  'A',
  'D',
  'C',
  'C',
  'D',
  'B',
  'C',
  'B',
  'D',
  'E',
];

const AIME: { stmt: string[]; fig?: McProblem['fig'] }[] = [
  { stmt: ['Find the remainder when $2^{10}$ is divided by $7$.'] },
  { stmt: ['How many positive integers less than $1000$ are divisible by $7$?'] },
  { stmt: ['Find the sum of the digits of $10^{5}-1$.'] },
  {
    stmt: ['In the figure, rectangle $ABCD$ has $AB=12$ and $BC=5$. Find $AB+BC+AC$.'],
    fig: {
      name: 'd3a2e2cc5b7a4f3e1c0d9e8f7a6b5c4d3e2f1a0b.png',
      bytes: rectangleWithDiagonal(),
      alt: '[asy] pair A=(0,0),B=(12,0),C=(12,5),D=(0,5); draw(A--B--C--D--cycle); draw(A--C); label("$A$",A,SW); label("$B$",B,SE); label("$C$",C,NE); label("$D$",D,NW); [/asy]',
      w: 260,
      h: 130,
    },
  },
  { stmt: ['How many subsets of a $9$-element set have an even number of elements?'] },
  { stmt: ['Find the number of ordered pairs $(a,b)$ of positive integers such that $a+b=20$.'] },
  { stmt: ['The equation $x^2-14x+33=0$ has two real roots. Find the square of the larger root.'] },
  { stmt: ['Find the sum of the first $20$ odd positive integers.'] },
  { stmt: ['How many zeros are at the end of the decimal representation of $100!$?'] },
  { stmt: ['Find $\\binom{10}{3}$.'] },
  { stmt: ['Find the area of the triangle with vertices $(0,0)$, $(20,0)$, and $(0,15)$.'] },
  { stmt: ['Find the number of positive divisors of $720$.'] },
  { stmt: ['Find the least positive integer $n$ such that $n!$ is divisible by $1000$.'] },
  { stmt: ['Evaluate $$\\sum_{k=1}^{12} k^2.$$'] },
  { stmt: ['Find the number of points $(x,y)$ with integer coordinates on the circle $x^2+y^2=25$.'] },
];
export const AIME_KEY = [
  '002',
  '142',
  '045',
  '030',
  '256',
  '019',
  '121',
  '400',
  '024',
  '120',
  '150',
  '030',
  '015',
  '650',
  '012',
];

const IMO: { stmt: string[]; fig?: McProblem['fig'] }[] = [
  { stmt: ['Prove that for every positive integer $n$, the number $n^3-n$ is divisible by $6$.'] },
  { stmt: ['Let $a$, $b$, $c$ be positive real numbers with $abc=1$. Prove that $$a+b+c\\ge 3.$$'] },
  {
    stmt: [
      'Prove that there are infinitely many prime numbers of the form $4k+3$, where $k$ is a nonnegative integer.',
    ],
  },
  {
    stmt: [
      'Let $ABC$ be a triangle and let $M$ be the midpoint of side $BC$, as in the diagram. Prove that $$AB^2+AC^2=2AM^2+2BM^2.$$',
    ],
    fig: {
      name: 'e4b3f3dd6c8b5a4f2d1e0f9a8b7c6d5e4f3a2b1c.png',
      bytes: triangleWithMedian(),
      alt: '[asy] pair A=(2,4),B=(0,0),C=(7,0),M=(3.5,0); draw(A--B--C--cycle); draw(A--M); dot(M); label("$M$",M,S); [/asy]',
      w: 240,
      h: 180,
    },
  },
  {
    stmt: [
      'Let $n$ be a positive integer. Prove that among any $n+1$ integers chosen from $\\{1,2,\\ldots,2n\\}$, some two are coprime.',
    ],
  },
  {
    stmt: [
      'Determine all functions $f:\\mathbb{R}\\to\\mathbb{R}$ such that',
      '$$f(x+y)=f(x)+f(y)\\quad\\text{and}\\quad f(xy)=f(x)f(y)$$',
      'for all real numbers $x$ and $y$.',
    ],
  },
];

function problemBody(w: PageWriter, p: { stmt: string[]; fig?: McProblem['fig'] }): string {
  const paras = p.stmt.map((s) => `<p>${rich(w, s)}\n</p>`);
  if (p.fig) {
    const img = `<p>${w.figure(p.fig.name, p.fig.bytes, p.fig.alt, p.fig.w, p.fig.h)}\n</p>`;
    paras.splice((p.fig.after ?? paras.length - 1) + 1, 0, img);
  }
  return paras.join('');
}

function problemsPage(title: string, slug: string, body: string, names: string[]): string {
  return `${head(title, slug)}${navTable(title.replace(/ Problems$/, ''))}
${toc(names)}
${body}
${foot(title)}`;
}

function answerKeyPage(title: string, slug: string, answers: readonly string[]): string {
  return `${head(title, slug)}<ol><li>${answers.join('</li>\n<li>')}</li></ol>
${foot(title)}`;
}

export function buildFixturePages(): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  const add = (title: string, html: string, w: PageWriter | null) => {
    const base = `${title} - AoPS Wiki`;
    out.set(`${base}.html`, Buffer.from(html, 'utf8'));
    if (w) for (const [name, bytes] of w.files) out.set(`${base}_files/${name}`, bytes);
  };

  // AMC 10 (synthetic): literal spaces in src, as Chrome writes them.
  {
    const title = '1999 AMC 10Z Problems';
    const slug = '1999_AMC_10Z_Problems';
    const w = writer(`${title} - AoPS Wiki_files`, false);
    const body = AMC.map((p, i) => {
      const n = i + 1;
      return `${h(2, `Problem ${n}`)}\n${problemBody(w, p)}${choiceLine(w, p.choices, p.style ?? 'textbf')}${solutionLink(slug, n)}`;
    }).join('\n');
    add(title, problemsPage(title, slug, body, AMC.map((_, i) => `Problem ${i + 1}`).concat('See also')), w);
    add(
      '1999 AMC 10Z Answer Key',
      answerKeyPage('1999 AMC 10Z Answer Key', '1999_AMC_10Z_Answer_Key', AMC_KEY),
      null,
    );
  }
  // AIME (synthetic): %20-encoded src, as Firefox writes them.
  {
    const title = '1999 AIME Z Problems';
    const slug = '1999_AIME_Z_Problems';
    const w = writer(`${title} - AoPS Wiki_files`, true);
    const body = AIME.map(
      (p, i) => `${h(2, `Problem ${i + 1}`)}\n${problemBody(w, p)}${solutionLink(slug, i + 1)}`,
    ).join('\n');
    add(title, problemsPage(title, slug, body, AIME.map((_, i) => `Problem ${i + 1}`).concat('See also')), w);
    add(
      '1999 AIME Z Answer Key',
      answerKeyPage('1999 AIME Z Answer Key', '1999_AIME_Z_Answer_Key', AIME_KEY),
      null,
    );
  }
  // IMO-style proof exam (synthetic): Day 1 / Day 2 h2, problems as h3.
  {
    const title = '1999 IMO Z Problems';
    const slug = '1999_IMO_Z_Problems';
    const w = writer(`${title} - AoPS Wiki_files`, false);
    const day = (d: number) =>
      `${h(2, `Day ${d}`)}\n${IMO.slice((d - 1) * 3, d * 3)
        .map((p, k) => {
          const n = (d - 1) * 3 + k + 1;
          return `${h(3, `Problem ${n}`)}\n${problemBody(w, p)}${solutionLink(slug, n)}`;
        })
        .join('\n')}`;
    add(title, problemsPage(title, slug, `${day(1)}\n${day(2)}`, ['Day 1', 'Day 2', 'See also']), w);
  }
  // Saved web pages are test input, not project code: Biome neither lints nor formats them.
  out.set(
    'biome.json',
    Buffer.from(
      `${JSON.stringify(
        {
          $schema: '../../node_modules/@biomejs/biome/configuration_schema.json',
          root: false,
          extends: '//',
          linter: { enabled: false },
          formatter: { enabled: false },
          assist: { enabled: false },
        },
        null,
        2,
      )}\n`,
      'utf8',
    ),
  );
  out.set(
    '.gitattributes',
    Buffer.from(
      "# Synthetic saved pages: the importer records each page's sha256, so git must not touch the bytes.\n*.html -text\n*.png binary\n*.gif binary\n*.svg -text\n",
      'utf8',
    ),
  );
  out.set(
    'README.md',
    Buffer.from(
      [
        '# SYNTHETIC AoPS-format pages (test fixtures)',
        '',
        'Every problem in this folder is MADE UP for tests. None is a real contest problem, and the',
        'answer keys belong to these made-up problems only. The exams use the synthetic variant `z`',
        '(`amc10-1999z`, `aime-1999z`, `imo-1999z`), which can never collide with a real exam id.',
        '',
        'The pages copy the structure of an AoPS Wiki page saved with "Webpage, complete", so the',
        'importer (`tools/import/src/aops/`) can be tested without fetching anything from AoPS.',
        '',
        'Regenerate: `npx tsx tools/import/src/aops/make-fixture-pages.ts`, then import into the fixture',
        'content: `npx tsx tools/import/src/import-cli.ts --inbox fixtures/aops-pages --out fixtures/content --date 2026-11-19`.',
        '',
      ].join('\n'),
      'utf8',
    ),
  );
  return out;
}

const isMain = process.argv[1] && /make-fixture-pages\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  rmSync(PAGES_DIR, { recursive: true, force: true });
  for (const [rel, bytes] of buildFixturePages()) {
    const file = join(PAGES_DIR, rel);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, bytes);
  }
  console.log(`wrote synthetic AoPS-format pages to ${PAGES_DIR}`);
}
