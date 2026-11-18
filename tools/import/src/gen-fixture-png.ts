// Regenerates fixtures/bad/screenshots/C20-dark-plate.png: a synthetic dark-theme "screenshot" in
// which the diagram plate was NOT painted light (the page background shows through), so C20 fails.
// Run: npx tsx tools/import/src/gen-fixture-png.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng, solidImage } from '@trainer/render';
import { BAD_DIR } from './paths';

const PAPER_DARK: [number, number, number] = [0x15, 0x16, 0x1a];
const RULE_DARK: [number, number, number] = [0x6e, 0x73, 0x7d];
const INK: [number, number, number] = [0x00, 0x00, 0x00];

/** Plate at x=16, y=40, 260×160 CSS px (DPR 1): 1 px border, dark interior, a black segment inside. */
export function darkPlateScreenshot(): Buffer {
  const x = 16;
  const y = 40;
  const w = 260;
  const h = 160;
  const img = solidImage(320, 240, PAPER_DARK, [
    { x, y, width: w, height: 1, color: RULE_DARK },
    { x, y: y + h - 1, width: w, height: 1, color: RULE_DARK },
    { x, y, width: 1, height: h, color: RULE_DARK },
    { x: x + w - 1, y, width: 1, height: h, color: RULE_DARK },
    { x: x + 40, y: y + 80, width: 180, height: 2, color: INK },
  ]);
  return encodePng(img);
}

const isMain = process.argv[1] && /gen-fixture-png\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const dir = join(BAD_DIR, 'screenshots');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'C20-dark-plate.png');
  writeFileSync(file, darkPlateScreenshot());
  console.log(`wrote ${file}`);
}
