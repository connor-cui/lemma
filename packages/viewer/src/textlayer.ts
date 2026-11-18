/**
 * Extracts the text layer detection needs from an open pdf.js document. Works with the browser
 * build and the Node legacy build (only type imports from pdfjs-dist here).
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PageText, TextItemLite, TextLayerFile } from './types';

const r3 = (n: number) => Math.round(n * 1000) / 1000;

interface RawItem {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  hasEOL?: boolean;
  fontName?: string;
}

export function liteItems(items: readonly unknown[]): TextItemLite[] {
  const out: TextItemLite[] = [];
  for (const raw of items as RawItem[]) {
    if (typeof raw.str !== 'string' || !raw.transform) continue; // TextMarkedContent
    out.push({
      str: raw.str,
      transform: raw.transform.map(r3),
      width: r3(raw.width ?? 0),
      height: r3(raw.height ?? 0),
      hasEOL: Boolean(raw.hasEOL),
      ...(raw.fontName ? { fontName: raw.fontName } : {}),
    });
  }
  return out;
}

export async function extractPage(doc: PDFDocumentProxy, pageNumber: number): Promise<PageText> {
  const page = await doc.getPage(pageNumber);
  const tc = await page.getTextContent();
  const [x0, y0, x1, y1] = page.view;
  return {
    page: pageNumber,
    view: [r3(x0 ?? 0), r3(y0 ?? 0), r3(x1 ?? 0), r3(y1 ?? 0)],
    items: liteItems(tc.items),
  };
}

export async function extractTextLayer(doc: PDFDocumentProxy, source: string): Promise<TextLayerFile> {
  const pages: PageText[] = [];
  for (let p = 1; p <= doc.numPages; p++) pages.push(await extractPage(doc, p));
  return { format: 'trainer-textlayer', v: 1, source, n_pages: doc.numPages, pages };
}
