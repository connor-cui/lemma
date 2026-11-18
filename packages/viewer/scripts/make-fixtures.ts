/**
 * Builds the synthetic booklet-like PDFs for the viewer spike and exports their pdf.js text layers.
 *
 *   tsx packages/viewer/scripts/make-fixtures.ts
 *
 * Outputs:
 *   spike/pdf-viewer/fixtures/<name>.pdf            synthetic PDFs (original placeholder text only)
 *   spike/pdf-viewer/fixtures/manifest.json         list used by the spike harness
 *   fixtures/viewer-textlayers/<name>.json          pdf.js text layer (legacy build, Node)
 *   fixtures/viewer-textlayers/<name>.truth.json    ground truth: where every problem's lines are
 *
 * No real contest booklet is used or downloaded. Every problem is an original placeholder written
 * for layout testing. Titles use the fictional year 2099 so the identification regexes have something
 * to match without imitating a real edition.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import {
  clip,
  endPath,
  PDFDocument,
  type PDFFont,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  type PDFPage,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  StandardFonts,
} from 'pdf-lib';
import { extractTextLayer } from '../src/textlayer';
import { formatJson } from './fmt';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '../../..');
const PDF_DIR = join(ROOT, 'spike/pdf-viewer/fixtures');
const TL_DIR = join(ROOT, 'fixtures/viewer-textlayers');

/* ------------------------------------------------------------ text pool ---- */

// Original placeholder sentences, written for this fixture set.
const SENTENCES = [
  'A rectangle has width w and length 2w + 3, and its perimeter is a whole number of units.',
  'Each of the integers from 1 to 50 is written on a separate card, and the cards are shuffled.',
  'Two runners start together on a circular track and run at different constant speeds.',
  'The sum of the digits of a certain three-digit number is 12 and its last digit is even.',
  'A bag holds some red marbles and some blue marbles, and one marble is drawn at random.',
  'A sequence begins with 3 and each later term is twice the previous term minus one.',
  'A square of side 6 is cut into smaller congruent squares along lines parallel to its sides.',
  'Points P and Q lie on a line, and point R is chosen so that triangle PQR is isosceles.',
  'A recipe uses flour and sugar in the ratio 5 to 2 and makes a batch of a fixed weight.',
  'A clock gains the same number of seconds every hour for an entire week.',
  'This is synthetic placeholder text for testing problem-boundary detection only.',
  'An integer is called balanced if the product of its digits equals the sum of its digits.',
];
const QUESTIONS = [
  'What is the value of the quantity described above?',
  'How many such arrangements are possible?',
  'What is the smallest possible value of the sum?',
  'Which of the following is closest to the requested ratio?',
  'What is the probability that the stated condition holds?',
  'How many positive integers satisfy both conditions?',
];

function statementFor(n: number): string {
  const k = 1 + ((n * 7) % 4) + (n % 5 === 0 ? 2 : 0);
  const parts: string[] = [];
  for (let i = 0; i < k; i++) parts.push(SENTENCES[(n * 3 + i * 5) % SENTENCES.length] as string);
  parts.push(QUESTIONS[n % QUESTIONS.length] as string);
  return parts.join(' ');
}

function choicesFor(n: number): string[] {
  return [0, 1, 2, 3, 4].map((k) => String(n * 3 + k * (1 + (n % 3))));
}

/* -------------------------------------------------------------- layout ---- */

interface Fonts {
  body: PDFFont;
  bold: PDFFont;
  sans: PDFFont;
}

interface LineTruth {
  page: number;
  x: number;
  y: number;
  kind: 'number' | 'text' | 'choices' | 'solution' | 'diagram';
  /** For diagram blocks: the block's top edge. */
  top?: number;
}

interface ProblemTruth {
  n: number;
  /** Whether the number token is in the text layer (false for the "number in an image" defect). */
  number_in_text: boolean;
  /** Choice letters present in the text layer. */
  choices: string[];
  lines: LineTruth[];
}

interface Booklet {
  name: string;
  title: string;
  description: string;
  columns: 1 | 2;
  hanging: boolean;
  n: number;
  format: 'mc5' | 'int';
  cover?: boolean;
  solutions?: boolean;
  /** Problem numbers drawn as vector shapes instead of text. */
  numberAsShape?: number[];
  /** Problem numbers whose choice list is cut short after (C). */
  truncatedChoices?: number[];
  /** Problem numbers that get a vector diagram (one of them uses a PostScript-function shading). */
  diagrams?: number[];
  shadingDiagram?: number;
  /** Problems with a very long statement (to force crossing a page break). */
  long?: number[];
  /** Statement override with explicit line breaks (`\n`). */
  forcedBreaks?: Record<number, string>;
  expected: { status: 'accepted' | 'partial' | 'failed'; warnings: string[]; has_solution_markers: boolean };
}

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 54;
const BODY_TOP = 730;
const BODY_BOTTOM = 60;
const SIZE = 11;
const LEAD = 14;
const GAP = 16;
const GUTTER = 22;

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

class Flow {
  pageIdx = 0;
  col = 0;
  y = BODY_TOP;
  pages: PDFPage[] = [];
  constructor(
    private doc: PDFDocument,
    private b: Booklet,
    private fonts: Fonts,
  ) {}

  get colWidth(): number {
    return this.b.columns === 1 ? PAGE_W - 2 * MARGIN_X : (PAGE_W - 2 * MARGIN_X - GUTTER) / 2;
  }
  get colX(): number {
    return MARGIN_X + this.col * (this.colWidth + GUTTER);
  }
  get page(): PDFPage {
    return this.pages[this.pageIdx] as PDFPage;
  }

  newPage(): void {
    const p = this.doc.addPage([PAGE_W, PAGE_H]);
    this.pages.push(p);
    this.pageIdx = this.pages.length - 1;
    this.col = 0;
    this.y = BODY_TOP;
    // Repeated header and footer (dropped by detection step 2).
    p.drawText(`${this.b.title}  |  synthetic layout fixture, not an MAA publication`, {
      x: MARGIN_X,
      y: 760,
      size: 8,
      font: this.fonts.sans,
    });
    p.drawLine({ start: { x: MARGIN_X, y: 752 }, end: { x: PAGE_W - MARGIN_X, y: 752 }, thickness: 0.5 });
    p.drawText(`Page ${this.pages.length}`, { x: PAGE_W / 2 - 14, y: 30, size: 8, font: this.fonts.sans });
  }

  /** Reserves `h` points in the current column, moving to the next column or page if needed. */
  reserve(h: number): void {
    if (this.y - h >= BODY_BOTTOM) return;
    if (this.b.columns === 2 && this.col === 0) {
      this.col = 1;
      this.y = BODY_TOP;
    } else this.newPage();
  }
}

function drawPostScriptShading(
  doc: PDFDocument,
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const ctx = doc.context;
  // Type 4 (PostScript calculator) function: t -> (t, t/2, 1 - t).
  const fn = ctx.stream('{ dup 0.5 mul 1 index 1 exch sub }', {
    FunctionType: 4,
    Domain: [0, 1],
    Range: [0, 1, 0, 1, 0, 1],
  });
  const fnRef = ctx.register(fn);
  const sh = ctx.obj({
    ShadingType: 2,
    ColorSpace: 'DeviceRGB',
    Coords: [x, y, x + w, y + h],
    Function: fnRef,
  });
  const shRef = ctx.register(sh);
  const res = page.node.normalizedEntries().Resources;
  res.set(PDFName.of('Shading'), ctx.obj({ Sh1: shRef }));
  page.pushOperators(
    pushGraphicsState(),
    rectangle(x, y, w, h),
    clip(),
    endPath(),
    PDFOperator.of(PDFOperatorNames.ShadingFill, [PDFName.of('Sh1')]),
    popGraphicsState(),
  );
}

async function buildBooklet(b: Booklet): Promise<{ bytes: Uint8Array; truth: ProblemTruth[] }> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${b.title} (synthetic fixture)`);
  doc.setProducer('amc-problem-trainer make-fixtures');
  doc.setCreationDate(new Date(Date.UTC(2026, 10, 17)));
  doc.setModificationDate(new Date(Date.UTC(2026, 10, 17)));
  const fonts: Fonts = {
    body: await doc.embedFont(StandardFonts.TimesRoman),
    bold: await doc.embedFont(StandardFonts.TimesRomanBold),
    sans: await doc.embedFont(StandardFonts.Helvetica),
  };
  const flow = new Flow(doc, b, fonts);
  flow.newPage();

  if (b.cover) {
    // A cover page whose instructions are numbered at the same left edge as the problems.
    flow.page.drawText(b.title, { x: MARGIN_X, y: 690, size: 20, font: fonts.bold });
    flow.page.drawText('Synthetic instructions (placeholder text)', {
      x: MARGIN_X,
      y: 650,
      size: 12,
      font: fonts.bold,
    });
    const instr = [
      'Do not open this synthetic booklet until told to do so.',
      'This is a placeholder test with numbered questions and five answer choices each.',
      'Mark your placeholder answer on the separate placeholder sheet.',
      'Scratch paper and drawing tools are allowed in this imaginary sitting.',
      'Figures are not necessarily drawn to scale.',
      'You will have an imaginary 75 minutes to complete the fixture.',
    ];
    let y = 620;
    instr.forEach((t, i) => {
      flow.page.drawText(`${i + 1}.`, { x: MARGIN_X, y, size: SIZE, font: fonts.body });
      flow.page.drawText(t, { x: MARGIN_X + 18, y, size: SIZE, font: fonts.body });
      y -= LEAD + 4;
    });
    flow.newPage();
  }

  const truth: ProblemTruth[] = [];
  for (let n = 1; n <= b.n; n++) {
    const indent = b.hanging ? 18 : 0;
    const t: ProblemTruth = { n, number_in_text: !b.numberAsShape?.includes(n), choices: [], lines: [] };
    const statement =
      b.forcedBreaks?.[n] ??
      (b.long?.includes(n)
        ? Array.from({ length: 7 }, (_, k) => statementFor(n + k)).join(' ')
        : statementFor(n));
    const numLabel = `${n}.`;
    const firstIndent = b.hanging ? 18 : fonts.bold.widthOfTextAtSize(numLabel, SIZE) + 4;
    // Wrap with the first line narrower when the number is inline.
    const width = flow.colWidth - indent;
    let lines = wrap(statement, fonts.body, SIZE, width);
    if (!b.hanging) {
      const first = wrap(statement, fonts.body, SIZE, flow.colWidth - firstIndent);
      const firstLine = first[0] ?? '';
      lines = [firstLine, ...wrap(statement.slice(firstLine.length).trim(), fonts.body, SIZE, flow.colWidth)];
    }
    flow.reserve(LEAD * 2);
    lines.forEach((line, i) => {
      if (i > 0) flow.reserve(LEAD);
      const x = flow.colX;
      if (i === 0) {
        if (t.number_in_text) flow.page.drawText(numLabel, { x, y: flow.y, size: SIZE, font: fonts.bold });
        else flow.page.drawRectangle({ x, y: flow.y, width: 8, height: 8, color: rgb(0, 0, 0) });
        flow.page.drawText(line, { x: x + firstIndent, y: flow.y, size: SIZE, font: fonts.body });
        t.lines.push({ page: flow.pageIdx + 1, x, y: flow.y, kind: 'number' });
      } else {
        flow.page.drawText(line, { x: x + indent, y: flow.y, size: SIZE, font: fonts.body });
        t.lines.push({ page: flow.pageIdx + 1, x: x + indent, y: flow.y, kind: 'text' });
      }
      flow.y -= LEAD;
    });

    if (b.diagrams?.includes(n)) {
      const h = 70;
      flow.reserve(h + 8);
      const x = flow.colX + indent + 20;
      const top = flow.y - 2;
      const bottom = top - h;
      if (b.shadingDiagram === n) drawPostScriptShading(doc, flow.page, x, bottom, 110, h);
      else {
        flow.page.drawRectangle({
          x,
          y: bottom,
          width: 110,
          height: h,
          borderWidth: 1,
          borderColor: rgb(0, 0, 0),
        });
        flow.page.drawCircle({
          x: x + 55,
          y: bottom + h / 2,
          size: 24,
          borderWidth: 1,
          borderColor: rgb(0, 0, 0),
        });
      }
      // Diagram labels: a letter and a number, away from the column's left edge.
      flow.page.drawText('A', { x: x - 10, y: top - 8, size: 9, font: fonts.body });
      flow.page.drawText('4', { x: x + 52, y: bottom - 9, size: 9, font: fonts.body });
      t.lines.push({ page: flow.pageIdx + 1, x, y: bottom - 9, top, kind: 'diagram' });
      flow.y = bottom - 14;
    }

    if (b.format === 'mc5') {
      const values = choicesFor(n);
      let letters = ['A', 'B', 'C', 'D', 'E'];
      if (b.truncatedChoices?.includes(n)) letters = ['A', 'B', 'C'];
      t.choices = letters;
      const avail = flow.colWidth - indent;
      const widest = Math.max(
        ...letters.map((l, k) => fonts.body.widthOfTextAtSize(`(${l}) ${values[k]}`, SIZE)),
      );
      const perLine = widest + 12 <= avail / 5 ? 5 : 3;
      const slot = avail / perLine;
      flow.y -= 2;
      for (let start = 0; start < letters.length; start += perLine) {
        flow.reserve(LEAD);
        letters.slice(start, start + perLine).forEach((l, k) => {
          const x = flow.colX + indent + k * slot;
          flow.page.drawText(`(${l})`, { x, y: flow.y, size: SIZE, font: fonts.bold });
          flow.page.drawText(values[start + k] as string, {
            x: x + 16,
            y: flow.y,
            size: SIZE,
            font: fonts.body,
          });
        });
        t.lines.push({ page: flow.pageIdx + 1, x: flow.colX + indent, y: flow.y, kind: 'choices' });
        flow.y -= LEAD;
      }
    }

    if (b.solutions) {
      const sol = wrap(
        `Solution. The placeholder answer is (C), because the synthetic statement for problem ${n} was written so that (C) is correct.`,
        fonts.body,
        SIZE,
        flow.colWidth - indent,
      );
      sol.push('Answer: (C)');
      flow.y -= 4;
      for (const line of sol) {
        flow.reserve(LEAD);
        flow.page.drawText(line, { x: flow.colX + indent, y: flow.y, size: SIZE, font: fonts.body });
        t.lines.push({ page: flow.pageIdx + 1, x: flow.colX + indent, y: flow.y, kind: 'solution' });
        flow.y -= LEAD;
      }
    }
    flow.y -= GAP;
    truth.push(t);
  }
  return { bytes: await doc.save({ useObjectStreams: false }), truth };
}

/* --------------------------------------------------------- scanned page ---- */

function png(width: number, height: number, pixel: (x: number, y: number) => number): Uint8Array {
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0;
    for (let x = 0; x < width; x++) raw[y * (width + 1) + 1 + x] = pixel(x, y);
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // greyscale
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

async function buildScanned(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Scanned-like synthetic fixture');
  doc.setCreationDate(new Date(Date.UTC(2026, 10, 17)));
  doc.setModificationDate(new Date(Date.UTC(2026, 10, 17)));
  const W = 850;
  const H = 1100; // 100 dpi letter page
  for (let p = 0; p < 2; p++) {
    // Dark "word" blocks on text-like lines, with a number block at the left edge of some lines.
    const img = png(W, H, (x, y) => {
      const row = Math.floor((y - 90) / 22);
      const inLine = y > 90 && y < H - 90 && (y - 90) % 22 < 11;
      if (!inLine || x < 75 || x > W - 75) return 255;
      const isNumberLine = row % 6 === 0;
      if (isNumberLine && x < 95) return 30;
      if (x < 105) return 255;
      const word = Math.floor((x + row * 37 + p * 11) / 46);
      return (x + row * 37 + p * 11) % 46 < 38 && (word * 13 + row) % 9 !== 0 ? 40 : 255;
    });
    const image = await doc.embedPng(img);
    const page = doc.addPage([PAGE_W, PAGE_H]);
    page.drawImage(image, { x: 0, y: 0, width: PAGE_W, height: PAGE_H });
  }
  return doc.save({ useObjectStreams: false });
}

/* ----------------------------------------------------------- booklets ---- */

const BOOKLETS: Booklet[] = [
  {
    name: 'synthetic-single',
    title: '2099 AMC 10A',
    description: 'Single column, hanging numbers, repeated header/footer, problems crossing page breaks',
    columns: 1,
    hanging: true,
    n: 25,
    format: 'mc5',
    diagrams: [4, 11, 19],
    long: [12],
    forcedBreaks: {
      6: 'A bag holds red and blue marbles. The number of red marbles is\n12 more than the number of blue marbles, and there are 40 marbles in all. How many marbles are blue?',
    },
    expected: { status: 'accepted', warnings: [], has_solution_markers: false },
  },
  {
    name: 'synthetic-two-column',
    title: '2099 AMC 12B',
    description: 'Cover page with numbered instructions, two columns, problems crossing columns and pages',
    columns: 2,
    hanging: true,
    n: 25,
    format: 'mc5',
    cover: true,
    diagrams: [3, 9, 17, 22],
    shadingDiagram: 9,
    expected: { status: 'accepted', warnings: [], has_solution_markers: false },
  },
  {
    name: 'synthetic-aime',
    title: '2099 AIME I',
    description: 'Fifteen integer-answer problems, inline numbers (no hanging indent), no choices',
    columns: 1,
    hanging: false,
    n: 15,
    format: 'int',
    diagrams: [7],
    forcedBreaks: {
      4: 'A number is chosen so that four times it is\n9 more than twice the number, and the result is then squared. What is the result?',
    },
    expected: { status: 'accepted', warnings: [], has_solution_markers: false },
  },
  {
    name: 'synthetic-solutions',
    title: '2099 AMC 8',
    description: 'Every problem followed by "Solution." and "Answer:" lines',
    columns: 1,
    hanging: true,
    n: 25,
    format: 'mc5',
    solutions: true,
    expected: { status: 'accepted', warnings: [], has_solution_markers: true },
  },
  {
    name: 'synthetic-defects',
    title: '2099 Fall AMC 10B',
    description: 'Two columns; number 9 drawn as a shape (not text); problem 14 has only (A)-(C)',
    columns: 2,
    hanging: true,
    n: 25,
    format: 'mc5',
    numberAsShape: [9],
    truncatedChoices: [14],
    expected: {
      status: 'partial',
      warnings: ['missing_number:9', 'may_include_next:8', 'missing_choices:14'],
      has_solution_markers: false,
    },
  },
];

async function main(): Promise<void> {
  mkdirSync(PDF_DIR, { recursive: true });
  mkdirSync(TL_DIR, { recursive: true });
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const manifest: { name: string; file: string; title: string; description: string; bytes: number }[] = [];

  const outputs: { b: Booklet | null; name: string; bytes: Uint8Array; truth: ProblemTruth[] | null }[] = [];
  for (const b of BOOKLETS) {
    const { bytes, truth } = await buildBooklet(b);
    outputs.push({ b, name: b.name, bytes, truth });
  }
  outputs.push({ b: null, name: 'synthetic-scanned', bytes: await buildScanned(), truth: null });

  for (const o of outputs) {
    const file = `${o.name}.pdf`;
    writeFileSync(join(PDF_DIR, file), o.bytes);
    const task = pdfjs.getDocument({
      data: o.bytes.slice(),
      useWasm: false,
      enableXfa: false,
      disableFontFace: true,
      verbosity: 0,
    });
    const layer = await extractTextLayer(await task.promise, file);
    await task.destroy();
    writeFileSync(join(TL_DIR, `${o.name}.json`), `${JSON.stringify(layer)}\n`);
    const expected = o.b?.expected ?? { status: 'failed', warnings: [], has_solution_markers: false };
    writeFileSync(
      join(TL_DIR, `${o.name}.truth.json`),
      `${JSON.stringify(
        {
          source: file,
          title: o.b?.title ?? null,
          description: o.b?.description ?? 'Two image-only pages, no text layer',
          n: o.b?.n ?? 25,
          format: o.b?.format ?? 'mc5',
          expected,
          problems: o.truth ?? [],
        },
        null,
        1,
      )}\n`,
    );
    manifest.push({
      name: o.name,
      file,
      title: o.b?.title ?? 'Scanned-like (no text layer)',
      description: o.b?.description ?? 'Two image-only pages, no text layer',
      bytes: o.bytes.length,
    });
    console.log(`${file}: ${o.bytes.length} bytes, ${layer.n_pages} pages`);
  }
  writeFileSync(join(PDF_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  formatJson([PDF_DIR, TL_DIR]);
}

await main();
