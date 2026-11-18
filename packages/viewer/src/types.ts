/** A pdf.js text-content item (the fields detection uses; `TextMarkedContent` items are dropped). */
export interface TextItemLite {
  str: string;
  /** [a, b, c, d, e, f]: x = e, y = f, font size ≈ a (unrotated text). PDF points, origin bottom left. */
  transform: number[];
  width: number;
  height: number;
  hasEOL: boolean;
  fontName?: string;
}

export interface PageText {
  /** 1-based page number. */
  page: number;
  /** Page box in PDF user space, `[x0, y0, x1, y1]` (pdf.js `page.view`). */
  view: [number, number, number, number];
  items: TextItemLite[];
}

/** One rectangle of a problem crop, in PDF user-space points (origin bottom left). */
export interface CropSegment {
  /** 1-based page number. */
  page: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface TextLayerFile {
  format: 'trainer-textlayer';
  v: 1;
  /** Where the PDF came from (a synthetic fixture name; never a real booklet in the public repo). */
  source: string;
  n_pages: number;
  pages: PageText[];
}
