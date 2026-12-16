// Joins four screenshot tiles (515x914 CSS px each, captured at the pane's pixel ratio) (top-left, top-right, bottom-left, bottom-right) of a ChatGPT
// image, shown at 1030x1828 in the Claude browser pane, into one 1080x1920 PNG.
// Why tiles: ChatGPT's page blocks downloads and transfers out of the pane, and a single screenshot is
// capped at the pane's size; showing the image 2x2 and capturing each quarter keeps its resolution.
//   node social/scripts/stitch-art.mjs <out.png> <tl.jpg> <tr.jpg> <bl.jpg> <br.jpg>   (or just <out.png> <full.jpg>)
import { sharp } from './lib.mjs';

const [out, ...tiles] = process.argv.slice(2);
if (tiles.length === 1) {
  // One full-frame capture (quicker, a little softer): just scale it to 1080x1920.
  await sharp(tiles[0]).resize(1080, 1920, { fit: 'cover' }).png().toFile(out);
  console.log('wrote', out);
  process.exit(0);
}
if (tiles.length !== 4) throw new Error('need 1 full frame or 4 tiles: tl tr bl br');
const meta = await sharp(tiles[0]).metadata();
const TW = meta.width,
  TH = meta.height;
const bufs = await Promise.all(
  tiles.map((t) =>
    sharp(t)
      .extract({ left: 2, top: 2, width: TW - 4, height: TH - 4 })
      .resize(TW, TH, { fit: 'fill' })
      .toBuffer(),
  ),
);
const pos = [
  [0, 0],
  [TW, 0],
  [0, TH],
  [TW, TH],
];
const joined = await sharp({ create: { width: 2 * TW, height: 2 * TH, channels: 3, background: '#000' } })
  .composite(bufs.map((input, i) => ({ input, left: pos[i][0], top: pos[i][1] })))
  .png()
  .toBuffer();
await sharp(joined).resize(1080, 1920, { fit: 'fill' }).png().toFile(out);
console.log('wrote', out);
