// AT-M1-03: no answer letter or integer and no solution text in dist/**; keys.generated.ts and source
// maps absent from dist/. Runs the same scan as the build (apps/web/scripts/check-dist.ts), then checks
// what the server actually sends for every page.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, loadKeys, ROOT, test } from './fixtures';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('dist/ passes the static scan', () => {
  const out = execFileSync(process.execPath, ['scripts/check-dist.ts'], {
    cwd: join(ROOT, 'apps/web'),
    encoding: 'utf8',
  });
  expect(out).toContain('no answers');
  const files = walk(join(ROOT, 'apps/web/dist')).map((f) => relative(ROOT, f).replace(/\\/g, '/'));
  expect(files.filter((f) => f.endsWith('.map'))).toEqual([]);
  // The Worker bundle (dist/server) must hold the keys; the published static assets must not.
  expect(files.filter((f) => /keys\.generated\.ts$/.test(f))).toEqual([]);
  expect(files.filter((f) => f.startsWith('apps/web/dist/client/') && /keys/i.test(f))).toEqual([]);
});

test('served pages carry no answers or solutions', async ({ request }) => {
  const { KEYS } = loadKeys();
  const pages = [
    '/',
    '/exams',
    '/problems',
    '/p/o-0001',
    '/p/o-0002',
    '/p/o-0003',
    '/p/o-0004',
    '/p/o-0005',
    '/exams/amc10/2023a',
    '/exams/aime/2024i',
  ];
  for (const p of pages) {
    const html = await (await request.get(p)).text();
    expect(html, p).not.toMatch(/[{,]\s*"?answer"?\s*:\s*"/);
    expect(html, p).not.toContain('solution_html');
    expect(html, p).not.toMatch(/data-correct|aria-correct/);
  }
  // A 3-digit Tier O integer answer never appears as plain text on its own page.
  const intKey = KEYS['o-0002'];
  expect(intKey?.format).toBe('int_0_999');
  const text = (await (await request.get('/p/o-0002')).text()).replace(/<[^>]+>/g, ' ');
  if ((intKey?.answer.length ?? 0) >= 3) expect(text).not.toMatch(new RegExp(`\\b${intKey?.answer}\\b`));
});
