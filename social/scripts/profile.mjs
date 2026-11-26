// Renders Lemma's Instagram profile picture: the mark (right triangle with its right-angle marker)
// in paper on an ink square, sized to sit inside Instagram's circular crop.
// Run from the repo root: node social/scripts/profile.mjs
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sharp = createRequire(import.meta.url)(
  join(ROOT, 'node_modules', '.pnpm', 'sharp@0.35.5_@types+node@26.6.6', 'node_modules', 'sharp'),
);
const S = 1080,
  scale = 30,
  cx = 10.5,
  cy = 13.5; // mark units -> px; optical centre as in gen-icons
const t = (x, y) => `${(S / 2 + (x - cx) * scale).toFixed(1)} ${(S / 2 + (y - cy) * scale).toFixed(1)}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
<rect width="${S}" height="${S}" fill="#1b1d22"/>
<g fill="none" stroke="#f6f5f2" stroke-width="${2 * scale}" stroke-linecap="round" stroke-linejoin="round">
<path d="M${t(4, 4)} L${t(4, 20)} L${t(20, 20)} Z"/><path d="M${t(4, 15)} L${t(9, 15)} L${t(9, 20)}"/></g></svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toFile('social/brand/profile.jpg');
console.log('wrote social/brand/profile.jpg');
