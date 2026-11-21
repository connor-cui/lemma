import { runChecks } from '@trainer/render';
import { loadContent } from './src/content.ts';

const c = loadContent('content');
const mb = () => Math.round(process.memoryUsage().heapUsed / 1e6);
console.log('loaded', mb());
const t = Date.now();
for (let i = 0; i < 3000; i++) {
  runChecks(c.contest[i] as never);
  if (i % 1000 === 999) {
    (globalThis as { gc?: () => void }).gc?.();
    console.log(i + 1, mb(), 'MB', ((Date.now() - t) / 1000).toFixed(0), 's');
  }
}
