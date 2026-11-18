/** Formats generated JSON and Markdown with the repo's Biome config so `biome check` stays clean. */
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

export function formatJson(paths: string[]): void {
  const bin = join(ROOT, 'node_modules/@biomejs/biome/bin/biome');
  execFileSync(process.execPath, [bin, 'format', '--write', ...paths], { cwd: ROOT, stdio: 'ignore' });
}
