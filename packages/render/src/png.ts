// Minimal PNG codec (8-bit, non-interlaced; grey, grey+alpha, RGB, RGBA) for C20 screenshot
// checks. No dependencies beyond node:zlib. Input is untrusted: sizes and lengths are bounded.

import { crc32, deflateSync, inflateSync } from 'node:zlib';

export interface Rgba {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel, row-major. */
  data: Uint8Array;
}

const SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PIXELS = 40_000_000;

export class PngError extends Error {}

export function decodePng(buf: Uint8Array): Rgba {
  if (buf.length < 8 || SIGNATURE.some((b, i) => buf[i] !== b)) throw new PngError('not a PNG');
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let interlace = 0;
  const idat: Uint8Array[] = [];
  while (pos + 8 <= buf.length) {
    const len = view.getUint32(pos);
    const type = String.fromCharCode(...buf.subarray(pos + 4, pos + 8));
    if (pos + 12 + len > buf.length) throw new PngError('truncated chunk');
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = view.getUint32(pos + 8);
      height = view.getUint32(pos + 12);
      bitDepth = buf[pos + 16] ?? 0;
      colorType = buf[pos + 17] ?? -1;
      interlace = buf[pos + 20] ?? 0;
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (width <= 0 || height <= 0 || width * height > MAX_PIXELS) throw new PngError('bad dimensions');
  if (bitDepth !== 8) throw new PngError(`unsupported bit depth ${bitDepth}`);
  if (interlace !== 0) throw new PngError('interlaced PNG not supported');
  const channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[colorType];
  if (!channels) throw new PngError(`unsupported colour type ${colorType}`);
  const raw = inflateSync(Buffer.concat(idat), { maxOutputLength: (width * channels + 1) * height + 1 });
  const stride = width * channels;
  if (raw.length < (stride + 1) * height) throw new PngError('image data too short');
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? pixels.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? (out[x - channels] ?? 0) : 0;
      const b = prev ? (prev[x] ?? 0) : 0;
      const c = prev && x >= channels ? (prev[x - channels] ?? 0) : 0;
      const v = line[x] ?? 0;
      let r: number;
      switch (filter) {
        case 0:
          r = v;
          break;
        case 1:
          r = v + a;
          break;
        case 2:
          r = v + b;
          break;
        case 3:
          r = v + ((a + b) >> 1);
          break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default:
          throw new PngError(`bad filter ${filter}`);
      }
      out[x] = r & 0xff;
    }
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = i * channels;
    const d = i * 4;
    if (channels === 1 || channels === 2) {
      const g = pixels[s] ?? 0;
      data[d] = g;
      data[d + 1] = g;
      data[d + 2] = g;
      data[d + 3] = channels === 2 ? (pixels[s + 1] ?? 255) : 255;
    } else {
      data[d] = pixels[s] ?? 0;
      data[d + 1] = pixels[s + 1] ?? 0;
      data[d + 2] = pixels[s + 2] ?? 0;
      data[d + 3] = channels === 4 ? (pixels[s + 3] ?? 255) : 255;
    }
  }
  return { width, height, data };
}

function chunk(type: string, body: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])) >>> 0, 0);
  return Buffer.concat([head, body, crc]);
}

/** Encodes RGBA pixels as a PNG (filter 0). Used for test images and fixture generation. */
export function encodePng(img: Rgba): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.width, 0);
  ihdr.writeUInt32BE(img.height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = img.width * 4;
  const raw = Buffer.alloc((stride + 1) * img.height);
  for (let y = 0; y < img.height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(img.data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from(SIGNATURE),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

/** A solid image with optional filled rectangles, for tests and fixtures. */
export function solidImage(
  width: number,
  height: number,
  bg: [number, number, number],
  rects: { x: number; y: number; width: number; height: number; color: [number, number, number] }[] = [],
): Rgba {
  const data = new Uint8Array(width * height * 4);
  const paint = (x: number, y: number, c: [number, number, number]) => {
    const i = (y * width + x) * 4;
    data[i] = c[0];
    data[i + 1] = c[1];
    data[i + 2] = c[2];
    data[i + 3] = 255;
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) paint(x, y, bg);
  for (const r of rects) {
    for (let y = r.y; y < Math.min(height, r.y + r.height); y++) {
      for (let x = r.x; x < Math.min(width, r.x + r.width); x++) paint(x, y, r.color);
    }
  }
  return { width, height, data };
}
