// Raster figure metadata (M2 Tier C): header-only size reading for PNG, GIF and JPEG, so C06 can
// verify the dimensions of an imported AoPS figure without decoding it (AoPS PNGs are often
// palette or 16-bit images that the minimal C20 decoder does not handle). Input is untrusted:
// every read is bounds-checked and nothing is decompressed.

import { decodePng } from './png';

export type RasterMime = 'image/png' | 'image/gif' | 'image/jpeg';

export interface RasterInfo {
  mime: RasterMime;
  width: number;
  height: number;
}

export const RASTER_MIMES: readonly string[] = ['image/png', 'image/gif', 'image/jpeg'];

export function isRasterMime(mime: string): mime is RasterMime {
  return RASTER_MIMES.includes(mime);
}

/** File extension for a published figure of this MIME type. */
export function extensionFor(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/gif':
      return 'gif';
    case 'image/jpeg':
      return 'jpg';
    case 'image/svg+xml':
      return 'svg';
    default:
      return 'bin';
  }
}

function u16be(b: Uint8Array, i: number): number {
  return ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
}

function u16le(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
}

function u32be(b: Uint8Array, i: number): number {
  return (((b[i] ?? 0) << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0)) >>> 0;
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Width and height from the file header, or null when the bytes are not a well-formed PNG/GIF/JPEG. */
export function rasterInfo(bytes: Uint8Array): RasterInfo | null {
  if (bytes.length >= 24 && PNG_SIG.every((v, i) => bytes[i] === v)) {
    // IHDR must be the first chunk.
    if (String.fromCharCode(...bytes.subarray(12, 16)) !== 'IHDR') return null;
    const width = u32be(bytes, 16);
    const height = u32be(bytes, 20);
    return width > 0 && height > 0 ? { mime: 'image/png', width, height } : null;
  }
  if (bytes.length >= 10) {
    const sig = String.fromCharCode(...bytes.subarray(0, 6));
    if (sig === 'GIF87a' || sig === 'GIF89a') {
      const width = u16le(bytes, 6);
      const height = u16le(bytes, 8);
      return width > 0 && height > 0 ? { mime: 'image/gif', width, height } : null;
    }
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    // Walk the segments to the first SOFn marker.
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1] ?? 0;
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = u16be(bytes, i + 2);
      if (len < 2) return null;
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) {
        const height = u16be(bytes, i + 5);
        const width = u16be(bytes, i + 7);
        return width > 0 && height > 0 ? { mime: 'image/jpeg', width, height } : null;
      }
      i += 2 + len;
    }
    return null;
  }
  return null;
}

export type RasterBackground = 'transparent' | 'light' | 'dark' | 'unknown';

/**
 * What the four corner pixels of a PNG look like: transparent (the light plate shows through),
 * light, or dark (an opaque dark box on the light plate). 'unknown' when the PNG can't be decoded
 * by the minimal decoder (palette, 16-bit or interlaced images) or for GIF/JPEG.
 */
export function rasterBackground(bytes: Uint8Array): RasterBackground {
  let img: ReturnType<typeof decodePng>;
  try {
    img = decodePng(bytes);
  } catch {
    return 'unknown';
  }
  const at = (x: number, y: number) => {
    const i = (y * img.width + x) * 4;
    return [img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0, img.data[i + 3] ?? 0] as const;
  };
  const corners = [at(0, 0), at(img.width - 1, 0), at(0, img.height - 1), at(img.width - 1, img.height - 1)];
  if (corners.every((c) => c[3] < 16)) return 'transparent';
  const opaque = corners.filter((c) => c[3] >= 16);
  const dark = opaque.some((c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 160);
  return dark ? 'dark' : 'light';
}
