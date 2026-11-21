// Child process of content:build's Tier C pass (contest-pass.ts): checks records [start, end) of
// the sorted contest records and appends them to the cache. Run by runWorkers only.

import { loadContent } from './content';
import { contestPass } from './contest-pass';

const [dir, cacheFile, start, end] = process.argv.slice(2);
if (!dir || !cacheFile || start === undefined || end === undefined) {
  console.error('usage: contest-pass-worker <contentDir> <cacheFile> <start> <end>');
  process.exit(2);
}
const content = loadContent(dir);
const recs = [...content.contest].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
await contestPass(recs.slice(Number(start), Number(end)), cacheFile, () => {}, undefined, true);
