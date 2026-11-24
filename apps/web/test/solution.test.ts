// /api/solution's contest path: community solutions from D1 (table `solution`), looked up only after
// the bundled originals; and the browser-side math renderer for their TeX. Fixture text only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { handleSolution, type SolutionDb } from '../src/lib/solution';
import { decodeText, renderSolutionMath, SOLUTION_MACROS } from '../src/lib/solution-render';

const ORIGIN = 'https://trainer.test';
const sreq = (body: unknown) =>
  new Request(`${ORIGIN}/api/solution`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const ROW = {
  html: '<p>Fixture: add \\(1+1\\).</p><p>~someone</p>',
  source: 'the AoPS Wiki',
  heading: 'Solution 1',
  more_url: 'https://artofproblemsolving.com/wiki/index.php/Fixture',
};

/** A fake D1 binding holding rows by problem id; records every query. */
function fakeDb(rows: Record<string, typeof ROW>, opts: { fail?: boolean } = {}) {
  const calls: { sql: string; args: unknown[] }[] = [];
  const db: SolutionDb = {
    prepare(sql) {
      return {
        bind(...args: unknown[]) {
          return {
            async first<T>() {
              calls.push({ sql, args });
              if (opts.fail) throw new Error('D1 down');
              return (rows[String(args[0])] ?? null) as T | null;
            },
          };
        },
      };
    },
  };
  return { db, calls };
}

describe('handleSolution with D1', () => {
  const SOL = { 'o-0001': { hints: [], solution_html: '<p>ours</p>' } };

  it('serves a contest solution from D1 with tex, credit and link', async () => {
    const { db, calls } = fakeDb({ 'amc10-2001-1': ROW });
    const res = await handleSolution(sreq({ problem_id: 'amc10-2001-1', level: 0 }), SOL, { db });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      problem_id: 'amc10-2001-1',
      level: 0,
      html: ROW.html,
      tex: true,
      source: 'the AoPS Wiki',
      heading: 'Solution 1',
      more_url: ROW.more_url,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.sql).toMatch(/FROM solution WHERE problem_id = \?1/);
    expect(calls[0]?.args).toEqual(['amc10-2001-1']);
    expect(res.headers.get('Cache-Control') ?? 'no-store').toMatch(/no-store|private/);
  });

  it('looks in the bundled table first and never queries D1 for an original', async () => {
    const { db, calls } = fakeDb({ 'o-0001': ROW });
    const res = await handleSolution(sreq({ problem_id: 'o-0001', level: 0 }), SOL, { db });
    expect(await res.json()).toMatchObject({ html: '<p>ours</p>' });
    expect(calls).toHaveLength(0);
  });

  it('404s for an unknown problem, a hint level, or no database; echoes reveal', async () => {
    const { db } = fakeDb({ 'hmmt-2001-february-algebra-1': ROW });
    expect((await handleSolution(sreq({ problem_id: 'nope-1', level: 0 }), SOL, { db })).status).toBe(404);
    const hint = await handleSolution(sreq({ problem_id: 'hmmt-2001-february-algebra-1', level: 1 }), SOL, {
      db,
    });
    expect(hint.status).toBe(404);
    expect(
      (await handleSolution(sreq({ problem_id: 'hmmt-2001-february-algebra-1', level: 0 }), SOL)).status,
    ).toBe(404);
    const rev = await handleSolution(
      sreq({ problem_id: 'hmmt-2001-february-algebra-1', level: 0, reveal: true }),
      SOL,
      { db },
    );
    expect(await rev.json()).toMatchObject({ reveal: true, tex: true });
  });

  it('answers 503 when D1 fails, and still refuses cross-origin and GET first', async () => {
    const { db } = fakeDb({}, { fail: true });
    expect((await handleSolution(sreq({ problem_id: 'amc10-2001-1', level: 0 }), SOL, { db })).status).toBe(
      503,
    );
    const cross = new Request(`${ORIGIN}/api/solution`, {
      method: 'POST',
      headers: { Origin: 'https://evil.test', 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem_id: 'amc10-2001-1', level: 0 }),
    });
    const ok = fakeDb({ 'amc10-2001-1': ROW });
    expect((await handleSolution(cross, SOL, { db: ok.db })).status).toBe(403);
    expect((await handleSolution(new Request(`${ORIGIN}/api/solution`), SOL, { db: ok.db })).status).toBe(
      405,
    );
    expect(ok.calls).toHaveLength(0);
  });
});

describe('renderSolutionMath', () => {
  const tex = (t: string, d: boolean) => `[${d ? 'D' : 'I'}:${t}]`;

  it('renders \\( \\) and \\[ \\] in text runs only, decoding entities first', () => {
    const out = renderSolutionMath('<p>So \\(a&lt;b &amp; c\\) and</p><p>\\[x^2\\]</p>', tex);
    expect(out).toBe('<p>So [I:a<b & c] and</p><p><span class="solution-math-display">[D:x^2]</span></p>');
  });

  it('leaves attributes, prices and unclosed spans alone', () => {
    const html = '<p>It costs $5 and $6. <a href="https://x.test/\\(y\\)">link</a> \\(open</p>';
    expect(renderSolutionMath(html, tex)).toBe(html);
  });

  it('joins display math broken by <br>, and falls back to escaped TeX when the renderer throws', () => {
    expect(renderSolutionMath('<p>\\[a<br>b\\]</p>', tex)).toBe(
      '<p><span class="solution-math-display">[D:a b]</span></p>',
    );
    const bad = renderSolutionMath('<p>\\(x<y\\)</p>'.replace('<y', '&lt;y'), () => {
      throw new Error('parse');
    });
    expect(bad).toBe('<p><code class="solution-tex">\\(x&lt;y\\)</code></p>');
  });

  it('decodes numeric references', () => {
    expect(decodeText('&#39;&#x41;&quot;')).toBe(`'A"`);
  });
});

describe('SOLUTION_MACROS', () => {
  it('matches the build macro table statements are rendered with', () => {
    const table = JSON.parse(
      readFileSync(new URL('../../../packages/render/src/macros.v1.json', import.meta.url), 'utf8'),
    );
    expect(SOLUTION_MACROS).toEqual(table);
  });
});
