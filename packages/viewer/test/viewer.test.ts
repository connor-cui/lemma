import { describe, expect, it } from 'vitest';
import { loadFixture } from '../scripts/truth-check';
import { cropGeometry } from '../src/crop';
import { countMatches, identifyExam, identifyFromPages } from '../src/identify';
import { hardenedOptions } from '../src/load';
import { type BlobFallback, readPdf, removePdf, sha256Hex, storePdf } from '../src/opfs';

describe('identifyExam (§10.6.2)', () => {
  const cases: [string, string | null, number?][] = [
    ['2023 AMC 10A', 'amc10-2023a', 25],
    ['2023 AMC 10 A Problems', 'amc10-2023a'],
    ['2019 AMC 12B', 'amc12-2019b'],
    ['2001 AMC 12', 'amc12-2001'],
    ['2024 AMC 8', 'amc8-2024'],
    ['2021 Fall AMC 10A', 'amc10-2021fa'],
    ['AMC 12 B Fall 2021', 'amc12-2021fb'],
    ['AMC 10A 2022', 'amc10-2022a'],
    ['2024 AIME I', 'aime-2024i', 15],
    ['2024 AIME II', 'aime-2024ii', 15],
    ['2010 American Invitational Mathematics Examination II', 'aime-2010ii'],
    ['AIME I 2015', 'aime-2015i'],
    ['1999 AIME', 'aime-1999'],
    ['A practice set with no contest name', null],
    ['AMC 100 club', null],
  ];
  for (const [text, id, expected] of cases) {
    it(`${text} → ${id}`, () => {
      const g = identifyExam(`Some header text ${text} more text`);
      expect(g?.exam_id ?? null).toBe(id);
      if (expected) expect(g?.expected).toBe(expected);
    });
  }

  it('identifies the synthetic fixtures from their first page', () => {
    expect(identifyFromPages(loadFixture('synthetic-two-column').layer.pages)?.exam_id).toBe('amc12-2099b');
    expect(identifyFromPages(loadFixture('synthetic-aime').layer.pages)?.exam_id).toBe('aime-2099i');
    expect(identifyFromPages(loadFixture('synthetic-scanned').layer.pages)).toBeNull();
  });

  it('confirms the guess by the detected count', () => {
    const g = identifyExam('2024 AIME I');
    if (!g) throw new Error('no guess');
    expect(
      countMatches(
        g,
        Array.from({ length: 15 }, (_, i) => i + 1),
      ),
    ).toBe(true);
    expect(
      countMatches(
        g,
        Array.from({ length: 25 }, (_, i) => i + 1),
      ),
    ).toBe(false);
  });
});

describe('cropGeometry', () => {
  it('puts the crop top-left at the canvas origin', () => {
    const g = cropGeometry({ page: 1, x0: 46, y0: 600, x1: 566, y1: 747 }, [0, 0, 612, 792], 2);
    expect(g.cssWidth).toBe(1040);
    expect(g.cssHeight).toBe(294);
    // canvas_x = s·(x − vx0) + offsetX must be 0 at x = 46; canvas_y = s·(vy1 − y) + offsetY 0 at y = 747.
    expect(2 * (46 - 0) + g.viewport.offsetX).toBe(0);
    expect(2 * (792 - 747) + g.viewport.offsetY).toBe(0);
  });

  it('clips to the page box and honours a non-zero view origin', () => {
    const g = cropGeometry({ page: 1, x0: -10, y0: 10, x1: 300, y1: 900 }, [10, 20, 622, 812], 1);
    expect(g.cssWidth).toBe(290);
    expect(g.cssHeight).toBe(792);
    expect(g.viewport.offsetX).toBe(-0);
    expect(g.viewport.offsetY).toBe(-0);
  });
});

describe('hardened pdf.js options (§10.6.1)', () => {
  it('disables eval, XFA and WebAssembly, and loads no external resources', () => {
    const o = hardenedOptions();
    expect(o).toMatchObject({
      isEvalSupported: false,
      enableXfa: false,
      useWasm: false,
      useSystemFonts: false,
    });
    expect(o).not.toHaveProperty('cMapUrl');
    expect(o).not.toHaveProperty('standardFontDataUrl');
    expect(o).not.toHaveProperty('wasmUrl');
    expect(hardenedOptions({ wasmUrl: '/pdfjs/wasm/' }).wasmUrl).toBe('/pdfjs/wasm/');
  });
});

/* In-memory OPFS: just enough of FileSystemDirectoryHandle for opfs.ts. */
function memoryOpfs(opts: { writable: boolean }) {
  const files = new Map<string, Blob>();
  const fileHandle = (name: string) => ({
    getFile: async () => {
      const b = files.get(name);
      if (!b) throw new DOMException('missing', 'NotFoundError');
      return b;
    },
    ...(opts.writable
      ? {
          createWritable: async () => {
            const parts: Blob[] = [];
            return {
              write: async (b: Blob) => {
                parts.push(b);
              },
              close: async () => {
                files.set(name, new Blob(parts));
              },
            };
          },
        }
      : {}),
  });
  const dir = {
    getFileHandle: async (name: string, o?: { create?: boolean }) => {
      if (!files.has(name)) {
        if (!o?.create) throw new DOMException('missing', 'NotFoundError');
        files.set(name, new Blob([]));
      }
      return fileHandle(name);
    },
    removeEntry: async (name: string) => {
      files.delete(name);
    },
  };
  const root = { getDirectoryHandle: async () => dir };
  return {
    files,
    storage: { getDirectory: async () => root as unknown as FileSystemDirectoryHandle },
  };
}

function memoryFallback(): BlobFallback & { map: Map<string, Blob> } {
  const map = new Map<string, Blob>();
  return {
    map,
    put: async (k, b) => {
      map.set(k, b);
    },
    get: async (k) => map.get(k),
    delete: async (k) => {
      map.delete(k);
    },
  };
}

describe('opfs.ts', () => {
  it('sha256Hex matches the FIPS 180-2 test vector', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  const bytes = new TextEncoder().encode('%PDF-1.7 synthetic bytes');

  it('stores in OPFS when writable', async () => {
    const opfs = memoryOpfs({ writable: true });
    const fallback = memoryFallback();
    const r = await storePdf(bytes, { storage: opfs.storage, fallback });
    expect(r.stored_in).toBe('opfs');
    expect(opfs.files.has(`${r.sha256}.pdf`)).toBe(true);
    expect(fallback.map.size).toBe(0);
    expect(await readPdf(r.sha256, { storage: opfs.storage, fallback })).toEqual(bytes);
    await removePdf(r.sha256, { storage: opfs.storage, fallback });
    expect(await readPdf(r.sha256, { storage: opfs.storage, fallback })).toBeNull();
  });

  it('falls back to the IndexedDB blob store without createWritable or without OPFS', async () => {
    for (const storage of [memoryOpfs({ writable: false }).storage, undefined]) {
      const fallback = memoryFallback();
      const r = await storePdf(bytes, { storage, fallback });
      expect(r.stored_in).toBe('idb');
      expect(fallback.map.size).toBe(1);
      expect(await readPdf(r.sha256, { storage, fallback })).toEqual(bytes);
    }
  });
});
