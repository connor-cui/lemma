// Generates the app icons and /favicon.ico from the mark (visual spec §5.3–5.4). No dependencies: a
// small PNG writer plus an anti-aliased rasteriser (4 × 4 supersampling) for one stroked shape.
// Run: node scripts/gen-icons.mjs
//
// The mark is a right triangle with its right-angle marker on a 24-unit grid (public/mark.svg):
//   M4 4 L4 20 L20 20 Z  and  M4 15 H9 V20, stroke 2, round caps and joins.
// Here it is drawn in paper (#f6f5f2) on an ink (#1b1d22) square. The icon is monochrome ink: the accent
// is not a brand colour (principle 3).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const INK = [0x1b, 0x1d, 0x22];
const PAPER = [0xf6, 0xf5, 0xf2];

/** The mark's strokes, as polylines in 24-unit mark space. */
const PATHS = [
  [
    [4, 4],
    [4, 20],
    [20, 20],
    [4, 4],
  ],
  [
    [4, 15],
    [9, 15],
    [9, 20],
  ],
];
/** The legs span 16 units (4 → 20). */
const LEG = 16;
/**
 * The mark-space point placed at the icon's centre. The bounding-box centre (12, 12) sits on the
 * hypotenuse; this point is optically centred (between the box centre and the triangle's centroid) and
 * lies inside the triangle, clear of every stroke, so the icon's centre pixel is ink.
 */
const CENTRE = [10.5, 13.5];

function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Distance from a mark-space point to the nearest stroke centreline (round caps and joins). */
function strokeDist(x, y) {
  let d = Infinity;
  for (const path of PATHS)
    for (let i = 1; i < path.length; i++) d = Math.min(d, segDist(x, y, path[i - 1], path[i]));
  return d;
}

/** Inside a rounded square of side `s` with corner radius `r` (pixel space)? */
function inRoundedSquare(x, y, s, r) {
  if (r <= 0) return x >= 0 && y >= 0 && x <= s && y <= s;
  const cx = Math.min(Math.max(x, r), s - r);
  const cy = Math.min(Math.max(y, r), s - r);
  return Math.hypot(x - cx, y - cy) <= r;
}

/**
 * Rasterises one icon as RGBA rows.
 * - size: pixels; markSpan: the legs' share of the size (0.6 app icons, 0.5 maskable);
 * - radius: corner radius as a share of the size (0 = full-bleed square);
 * - stroke: stroke width in mark units (2; 2.5 for the 16 px favicon, so it stays visible).
 */
function render(size, { markSpan, radius, stroke }) {
  const SS = 4;
  const scale = (size * markSpan) / LEG; // pixels per mark unit
  const half = stroke / 2;
  const r = size * radius;
  const rgba = new Float64Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let a = 0;
      let cr = 0;
      let cg = 0;
      let cb = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          if (!inRoundedSquare(px, py, size, r)) continue;
          const mx = CENTRE[0] + (px - size / 2) / scale;
          const my = CENTRE[1] + (py - size / 2) / scale;
          const col = strokeDist(mx, my) <= half ? PAPER : INK;
          a += 1;
          cr += col[0];
          cg += col[1];
          cb += col[2];
        }
      }
      const i = (y * size + x) * 4;
      const n = SS * SS;
      rgba[i + 3] = a / n;
      if (a > 0) {
        rgba[i] = cr / a;
        rgba[i + 1] = cg / a;
        rgba[i + 2] = cb / a;
      }
    }
  }
  return rgba;
}

function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Encodes RGBA floats as a PNG: colour type 6 (RGBA) when `alpha`, else 2 (RGB, opaque). */
function png(size, rgba, { alpha }) {
  const ch = alpha ? 4 : 3;
  const raw = Buffer.alloc((size * ch + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * ch + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4;
      const o = y * (size * ch + 1) + 1 + x * ch;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(rgba[s + c]);
      if (alpha) raw[o + 3] = Math.round(rgba[s + 3] * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = alpha ? 6 : 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function icon(size, opts) {
  return png(size, render(size, opts), { alpha: opts.radius > 0 });
}

/** PNG-in-ICO container (read by every current browser), one entry per image. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, buf }, k) => {
    const e = 6 + 16 * k;
    head[e] = size;
    head[e + 1] = size;
    head[e + 2] = 0;
    head[e + 3] = 0;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(buf.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.buf)]);
}

const APP = { markSpan: 0.6, radius: 0.22, stroke: 2 };
const out = new URL('../public/icons/', import.meta.url);
writeFileSync(new URL('icon-192.png', out), icon(192, APP));
writeFileSync(new URL('icon-512.png', out), icon(512, APP));
// Maskable: full-bleed ink; the mark spans the central 50 %, inside the 80 % safe zone.
writeFileSync(new URL('icon-maskable-512.png', out), icon(512, { markSpan: 0.5, radius: 0, stroke: 2 }));
// apple-touch-icon: as 192 but opaque (iOS draws its own corners).
writeFileSync(new URL('icon-180.png', out), icon(180, { ...APP, radius: 0 }));
// /favicon.ico (WEB-10): browsers ask for it whatever the <link>s say. 16 and 32 px.
writeFileSync(
  new URL('../public/favicon.ico', import.meta.url),
  ico([
    { size: 16, buf: icon(16, { ...APP, stroke: 2.5 }) },
    { size: 32, buf: icon(32, { ...APP, stroke: 2.25 }) },
  ]),
);
console.log('icons written');
