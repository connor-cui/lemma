// Generates the manifest icons (solid PNGs, no dependencies). Run: node scripts/gen-icons.mjs
// Accent square with three paper-coloured rules, a nod to an answer sheet.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const ACCENT = [0x2d, 0x46, 0xb9];
const PAPER = [0xfb, 0xfa, 0xf7];

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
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

function png(size, { maskable }) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  // Maskable icons keep the art inside the central 80% safe zone.
  const pad = maskable ? 0.3 : 0.22;
  const x0 = Math.round(size * pad);
  const x1 = Math.round(size * (1 - pad));
  const barH = Math.max(2, Math.round(size * 0.07));
  const bars = [0.34, 0.47, 0.6].map((f) => Math.round(size * f));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const onBar = x >= x0 && x < x1 && bars.some((b) => y >= b && y < b + barH);
      const short = y >= bars[2] && y < bars[2] + barH && x >= Math.round(x0 + (x1 - x0) * 0.6);
      const col = onBar && !short ? PAPER : ACCENT;
      const i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = col[0];
      raw[i + 1] = col[1];
      raw[i + 2] = col[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/icons/', import.meta.url);
writeFileSync(new URL('icon-192.png', out), png(192, { maskable: false }));
writeFileSync(new URL('icon-512.png', out), png(512, { maskable: false }));
writeFileSync(new URL('icon-maskable-512.png', out), png(512, { maskable: true }));
console.log('icons written');
