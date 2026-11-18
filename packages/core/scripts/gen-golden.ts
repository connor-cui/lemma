// Regenerates test/golden/softmax.json (AT-M1-13). Run once and commit; the test asserts against it:
//   npx tsx packages/core/scripts/gen-golden.ts
// Only rerun if the softmax or exp algorithm changes on purpose (that changes the logged picks).

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digestPicks, exp, goldenSoftmaxVectors } from '../src/index';

const N = 10_000;
const BASE_SEED = 0x5eed1234;
const cases = goldenSoftmaxVectors(N, BASE_SEED);
const picks = cases.map((c) => c[2]);

// A few exp values as exact bit patterns (hex) so an exp change is caught directly.
const expInputs = [-745, -700.5, -20, -1, -0.5, -1e-9, 0, 1e-9, 0.25, 0.5, 1, 2, 10, 100, 709.7];
const view = new DataView(new ArrayBuffer(8));
const hex = (x: number) => {
  view.setFloat64(0, x, false);
  return (
    view.getUint32(0, false).toString(16).padStart(8, '0') +
    view.getUint32(4, false).toString(16).padStart(8, '0')
  );
};

const out = {
  description:
    'Golden softmax picks for goldenSoftmaxVectors(10000, 0x5eed1234); see packages/core/src/rng.ts',
  baseSeed: BASE_SEED,
  n: N,
  digest: digestPicks(picks),
  sample: cases.slice(0, 8),
  picks,
  exp: expInputs.map((x) => [x, hex(exp(x))]),
};

const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, '..', 'test', 'golden', 'softmax.json');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${JSON.stringify(out)}\n`);
console.log(`wrote ${file}: ${N} picks, digest ${out.digest}`);
