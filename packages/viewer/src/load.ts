/**
 * Lazy pdf.js loading (§10.6.1). `pdfjs-dist` is imported dynamically, only when the student
 * chooses *My PDF*, so pages that don't use the viewer never load the chunk.
 */
import type { DocumentInitParameters, PDFDocumentLoadingTask } from 'pdfjs-dist/types/src/display/api';

export type PdfjsLib = typeof import('pdfjs-dist');

export interface LoadOptions {
  /** Same-origin URL of our own (hashed) copy of `pdf.worker.min.mjs`. */
  workerSrc: string;
  /**
   * Same-origin directory holding pdf.js's `wasm/` decoders (JPX, JBIG2) and their JS fallbacks.
   * Leave unset to load nothing extra; JPX/JBIG2 images then fail to decode (scanned files only).
   */
  wasmUrl?: string;
  /**
   * Off by default, so pdf.js never compiles WebAssembly and the page's CSP needs no
   * `'wasm-unsafe-eval'`. pdf.js then uses its JS fallbacks (slower; no ICC colour management).
   */
  useWasm?: boolean;
}

/**
 * Hardened `getDocument` options. `isEvalSupported` no longer exists in pdf.js 6 (the eval-based
 * font path was removed after the 2024 advisory); it is still passed as `false` so an older
 * pdf.js would get the documented mitigation.
 */
export function hardenedOptions(opts: Omit<LoadOptions, 'workerSrc'> = {}): DocumentInitParameters & {
  isEvalSupported: false;
} {
  return {
    isEvalSupported: false,
    enableXfa: false,
    useWasm: opts.useWasm ?? false,
    ...(opts.wasmUrl ? { wasmUrl: opts.wasmUrl } : {}),
    // No external resources: no CMap, standard-font or ICC URLs, no credentials, no range requests.
    useSystemFonts: false,
    withCredentials: false,
    disableRange: true,
    disableStream: true,
    stopAtErrors: false,
  };
}

function assertSameOrigin(url: string): void {
  const base = globalThis.location?.href;
  if (!base) return; // Node / tests
  const u = new URL(url, base);
  if (u.origin !== new URL(base).origin) throw new Error(`pdf.js asset must be same-origin: ${url}`);
}

let libPromise: Promise<PdfjsLib> | null = null;

/** Loads pdf.js once and points it at our same-origin worker. */
export function loadPdfjs(workerSrc: string): Promise<PdfjsLib> {
  assertSameOrigin(workerSrc);
  libPromise ??= import('pdfjs-dist').then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = workerSrc;
    return lib;
  });
  return libPromise;
}

/**
 * Opens a PDF from bytes. A copy is passed because pdf.js transfers (detaches) the buffer.
 * Scripting is never enabled: we don't load pdf.js's sandbox, and annotation layers are not used.
 */
export async function openPdf(bytes: Uint8Array, opts: LoadOptions): Promise<PDFDocumentLoadingTask> {
  if (opts.wasmUrl) assertSameOrigin(opts.wasmUrl);
  const lib = await loadPdfjs(opts.workerSrc);
  return lib.getDocument({ data: bytes.slice(), ...hardenedOptions(opts) });
}
