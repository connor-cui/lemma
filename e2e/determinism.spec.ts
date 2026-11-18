// AT-M1-13: the seeded softmax pick is identical in Chromium, WebKit and Firefox. @trainer/core's rng
// runs inside each engine on one of our pages; the digest of 10,000 picks must equal the golden value.
import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';
import { bundle } from './support/bundle';

const GOLDEN_DIGEST = 347498350;
const RNG = fileURLToPath(new URL('../packages/core/src/rng.ts', import.meta.url));

test('softmax picks match the golden digest for 10k seeded cases', async ({ page, browserName }) => {
  await page.goto('/about/difficulty');
  const code = bundle(RNG, '__coreRng');
  const digest = await page.evaluate(`(() => {
    ${code}
    const core = globalThis.__coreRng;
    const cases = core.goldenSoftmaxVectors(10000);
    return core.digestPicks(cases.map((c) => c[2]));
  })()`);
  test.info().annotations.push({ type: 'engine', description: `${browserName}: ${digest}` });
  expect(digest).toBe(GOLDEN_DIGEST);
});
