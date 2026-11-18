// /api/grade handler (§10.5, CONTRACTS): validation, same-origin, reveal flag, exam score, headers.
import { describe, expect, it } from 'vitest';
import {
  canonicalInput,
  type ExamTable,
  gradeRequest,
  handleGrade,
  isJsonContentType,
  type KeyTable,
  limiterFrom,
  MAX_BODY_BYTES,
  type RateLimiter,
  readBodyCapped,
} from '../src/lib/grade';
import { handleSolution } from '../src/lib/solution';

const KEYS: KeyTable = {
  'amc10-x-1': { format: 'mc5', answer: 'B' },
  'amc10-x-2': { format: 'mc5', answer: 'D' },
  'amc10-x-3': { format: 'mc5', answer: 'A' },
  'aime-x-1': { format: 'int_0_999', answer: '7' },
  'o-0001': { format: 'mc5', answer: 'C' },
};
const EXAMS: ExamTable = {
  'amc10-x': { contest: 'amc10', problem_ids: ['amc10-x-1', 'amc10-x-2', 'amc10-x-3'] },
};

const ORIGIN = 'https://trainer.test';

function req(body: unknown, init: { origin?: string | null; type?: string; method?: string } = {}) {
  const headers: Record<string, string> = { 'Content-Type': init.type ?? 'application/json' };
  if (init.origin !== null) headers.Origin = init.origin ?? ORIGIN;
  return new Request(`${ORIGIN}/api/grade`, {
    method: init.method ?? 'POST',
    headers,
    body: init.method === 'GET' ? undefined : JSON.stringify(body),
  });
}

describe('gradeRequest', () => {
  it('omits answers with reveal:false and includes them with reveal:true', () => {
    const items = [{ problem_id: 'o-0001', response: 'A' }];
    const hidden = gradeRequest({ reveal: false, items }, KEYS, EXAMS);
    expect(hidden).toEqual({ ok: true, body: { results: [{ problem_id: 'o-0001', correct: false }] } });
    const shown = gradeRequest({ reveal: true, items }, KEYS, EXAMS);
    expect(shown.ok && shown.body.results[0]?.answer).toBe('C');
  });

  it('a null response with reveal is Show answer; blank grades as null', () => {
    const out = gradeRequest(
      { reveal: true, items: [{ problem_id: 'o-0001', response: null }] },
      KEYS,
      EXAMS,
    );
    expect(out.ok && out.body.results[0]).toEqual({ problem_id: 'o-0001', correct: null, answer: 'C' });
  });

  it('AIME treats 7, 07 and 007 alike', () => {
    for (const r of ['7', '07', '007']) {
      const out = gradeRequest(
        { reveal: false, items: [{ problem_id: 'aime-x-1', response: r }] },
        KEYS,
        EXAMS,
      );
      expect(out.ok && out.body.results[0]?.correct).toBe(true);
    }
  });

  it('scores a whole exam 6 / 1.5 / 0 and only when the items cover it', () => {
    const items = [
      { problem_id: 'amc10-x-1', response: 'B' },
      { problem_id: 'amc10-x-2', response: 'A' },
      { problem_id: 'amc10-x-3', response: null },
    ];
    const full = gradeRequest({ exam_id: 'amc10-x', reveal: false, items }, KEYS, EXAMS);
    expect(full.ok && full.body.score).toBe(7.5);
    const part = gradeRequest({ exam_id: 'amc10-x', reveal: false, items: items.slice(0, 2) }, KEYS, EXAMS);
    expect(part.ok && part.body.score).toBeUndefined();
  });

  it('refuses invalid responses with 400 instead of grading them as blanks (GRD-A-04)', () => {
    const exam = (r: string | null) =>
      gradeRequest(
        {
          exam_id: 'amc10-x',
          reveal: false,
          items: [
            { problem_id: 'amc10-x-1', response: r },
            { problem_id: 'amc10-x-2', response: null },
            { problem_id: 'amc10-x-3', response: null },
          ],
        },
        KEYS,
        EXAMS,
      );
    for (const bad of ['F', 'AB', '7', '-']) {
      expect(exam(bad), bad).toEqual({ ok: false, status: 400, error: 'invalid response' });
    }
    for (const bad of ['1000', '-7', '7.0', 'x']) {
      const out = gradeRequest(
        { reveal: false, items: [{ problem_id: 'aime-x-1', response: bad }] },
        KEYS,
        EXAMS,
      );
      expect(out, bad).toEqual({ ok: false, status: 400, error: 'invalid response' });
    }
    // Real blanks still grade as null and earn blank credit.
    const blank = exam(null);
    expect(blank.ok && blank.body.score).toBe(4.5);
    expect(exam('  ').ok).toBe(true);
  });

  it('reads full-width digits and letters as ASCII (NFKC, GRD-A-05)', () => {
    const aime = gradeRequest(
      { reveal: false, items: [{ problem_id: 'aime-x-1', response: '\uff10\uff10\uff17' }] },
      KEYS,
      EXAMS,
    );
    expect(aime.ok && aime.body.results[0]?.correct).toBe(true);
    const mc = gradeRequest(
      { reveal: false, items: [{ problem_id: 'o-0001', response: '\uff23' }] },
      KEYS,
      EXAMS,
    );
    expect(mc.ok && mc.body.results[0]?.correct).toBe(true);
  });

  it('rejects unknown ids, duplicates and items outside the exam', () => {
    expect(
      gradeRequest({ reveal: false, items: [{ problem_id: 'nope', response: 'A' }] }, KEYS, EXAMS).ok,
    ).toBe(false);
    expect(
      gradeRequest(
        {
          reveal: false,
          items: [
            { problem_id: 'o-0001', response: 'A' },
            { problem_id: 'o-0001', response: 'B' },
          ],
        },
        KEYS,
        EXAMS,
      ).ok,
    ).toBe(false);
    expect(
      gradeRequest(
        { exam_id: 'amc10-x', reveal: false, items: [{ problem_id: 'o-0001', response: 'A' }] },
        KEYS,
        EXAMS,
      ).ok,
    ).toBe(false);
    expect(
      gradeRequest(
        { exam_id: 'zzz', reveal: false, items: [{ problem_id: 'o-0001', response: 'A' }] },
        KEYS,
        EXAMS,
      ).ok,
    ).toBe(false);
  });

  it('does not treat inherited properties as keys', () => {
    expect(
      gradeRequest({ reveal: true, items: [{ problem_id: 'constructor', response: 'A' }] }, KEYS, EXAMS).ok,
    ).toBe(false);
  });
});

describe('handleGrade', () => {
  it('grades a same-origin JSON POST and sets the Worker headers', async () => {
    const res = await handleGrade(
      req({ reveal: false, items: [{ problem_id: 'o-0001', response: 'C' }] }),
      KEYS,
      EXAMS,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [{ problem_id: 'o-0001', correct: true }] });
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Content-Security-Policy')).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  it('refuses cross-origin and Origin-less requests', async () => {
    const body = { reveal: false, items: [{ problem_id: 'o-0001', response: 'C' }] };
    expect((await handleGrade(req(body, { origin: 'https://evil.test' }), KEYS, EXAMS)).status).toBe(403);
    expect((await handleGrade(req(body, { origin: null }), KEYS, EXAMS)).status).toBe(403);
  });

  it('validates with zod: shape, extra fields, 30-item cap, content type', async () => {
    const one = { problem_id: 'o-0001', response: 'C' };
    expect((await handleGrade(req({ items: [one] }), KEYS, EXAMS)).status).toBe(400);
    expect((await handleGrade(req({ reveal: false, items: [one], extra: 1 }), KEYS, EXAMS)).status).toBe(400);
    expect((await handleGrade(req({ reveal: false, items: [] }), KEYS, EXAMS)).status).toBe(400);
    const many = Array.from({ length: 31 }, () => one);
    expect((await handleGrade(req({ reveal: false, items: many }), KEYS, EXAMS)).status).toBe(400);
    expect(
      (await handleGrade(req({ reveal: false, items: [one] }, { type: 'text/plain' }), KEYS, EXAMS)).status,
    ).toBe(415);
    const bad = new Request(`${ORIGIN}/api/grade`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
      body: '{not json',
    });
    expect((await handleGrade(bad, KEYS, EXAMS)).status).toBe(400);
  });

  it('only POST is allowed', async () => {
    expect((await handleGrade(req(null, { method: 'GET' }), KEYS, EXAMS)).status).toBe(405);
  });

  it('accepts only the application/json media type (GRD-A-17)', async () => {
    expect(isJsonContentType('application/json')).toBe(true);
    expect(isJsonContentType('Application/JSON; charset=utf-8')).toBe(true);
    expect(isJsonContentType('application/jsonfoo')).toBe(false);
    expect(isJsonContentType('application/json-patch+json')).toBe(false);
    expect(isJsonContentType(null)).toBe(false);
    const one = { reveal: false, items: [{ problem_id: 'o-0001', response: 'C' }] };
    expect((await handleGrade(req(one, { type: 'application/jsonfoo' }), KEYS, EXAMS)).status).toBe(415);
  });

  it('stops reading a body at the byte cap, chunked or declared (GRD-A-06)', async () => {
    let pulled = 0;
    const chunk = new Uint8Array(1024).fill(32);
    const endless = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled++;
        c.enqueue(chunk);
      },
    });
    const chunked = new Request(`${ORIGIN}/api/grade`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
      body: endless,
      duplex: 'half',
    } as RequestInit);
    const res = await handleGrade(chunked, KEYS, EXAMS);
    expect(res.status).toBe(413);
    // The reader stops just past the cap instead of buffering the whole stream.
    expect(pulled).toBeLessThanOrEqual(MAX_BODY_BYTES / 1024 + 3);
    const declared = new Request(`${ORIGIN}/api/grade`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'Content-Length': '999999' },
      body: '{}',
    });
    expect((await readBodyCapped(declared)).ok).toBe(false);
    // Multi-byte text is counted in bytes, not UTF-16 units: 3000 euro signs are 9000 bytes.
    const wide = new Request(`${ORIGIN}/api/grade`, { method: 'POST', body: '\u20ac'.repeat(3000) });
    expect(await readBodyCapped(wide)).toEqual({ ok: false, status: 413, error: 'body too large' });
  });

  it('applies the rate limiter per client (GRD-A-07)', async () => {
    const keys: string[] = [];
    const deny: RateLimiter = {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: false };
      },
    };
    const one = { reveal: false, items: [{ problem_id: 'o-0001', response: 'C' }] };
    const limited = new Request(`${ORIGIN}/api/grade`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9' },
      body: JSON.stringify(one),
    });
    const res = await handleGrade(limited, KEYS, EXAMS, { limiter: deny });
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(keys).toEqual(['grade:203.0.113.9']);
  });

  // GRD-B-11: no hostname exemption; a missing client address has its own bucket; fail-open is decided;
  // /api/solution is limited too; the only off switch is the TRAINER_RL_OFF variable.
  describe('rate-limit edge cases (GRD-B-11)', () => {
    const one = { reveal: false, items: [{ problem_id: 'o-0001', response: 'C' }] };
    const recorder = (success: boolean) => {
      const keys: string[] = [];
      const limiter: RateLimiter = {
        limit: async ({ key }) => {
          keys.push(key);
          return { success };
        },
      };
      return { keys, limiter };
    };
    const at = (origin: string, path: string, body: unknown, ip?: string) =>
      new Request(`${origin}${path}`, {
        method: 'POST',
        headers: {
          Origin: origin,
          'Content-Type': 'application/json',
          ...(ip ? { 'CF-Connecting-IP': ip } : {}),
        },
        body: JSON.stringify(body),
      });

    it('limits loopback hosts like any other (the Host header is not trusted)', async () => {
      for (const origin of ['http://127.0.0.1:4321', 'http://localhost:4321', 'http://[::1]:4321']) {
        const { keys, limiter } = recorder(false);
        const res = await handleGrade(at(origin, '/api/grade', one), KEYS, EXAMS, { limiter });
        expect(res.status, origin).toBe(429);
        expect(keys, origin).toEqual(['grade:noip']);
      }
    });

    it('puts requests without CF-Connecting-IP in their own bucket', async () => {
      const { keys, limiter } = recorder(true);
      await handleGrade(at(ORIGIN, '/api/grade', one), KEYS, EXAMS, { limiter });
      await handleGrade(at(ORIGIN, '/api/grade', one, '198.51.100.4'), KEYS, EXAMS, { limiter });
      expect(keys).toEqual(['grade:noip', 'grade:198.51.100.4']);
    });

    it('fails open when the limiter throws (decided: availability first)', async () => {
      const broken: RateLimiter = {
        limit: async () => {
          throw new Error('binding down');
        },
      };
      const res = await handleGrade(at(ORIGIN, '/api/grade', one, '203.0.113.9'), KEYS, EXAMS, {
        limiter: broken,
      });
      expect(res.status).toBe(200);
    });

    it('limits /api/solution under its own scope', async () => {
      const { keys, limiter } = recorder(false);
      const sol = { 'o-0001': { hints: [{ level: 1, html: '<p>h</p>' }], solution_html: '<p>s</p>' } };
      const res = await handleSolution(
        at(ORIGIN, '/api/solution', { problem_id: 'o-0001', level: 1 }, '203.0.113.9'),
        sol,
        { limiter },
      );
      expect(res.status).toBe(429);
      expect(res.headers.get('Retry-After')).toBe('60');
      expect(res.headers.get('Cache-Control')).toBe('private, no-store');
      expect(keys).toEqual(['solution:203.0.113.9']);
    });

    it('turns off only through the TRAINER_RL_OFF variable', () => {
      const binding: RateLimiter = { limit: async () => ({ success: true }) };
      expect(limiterFrom({ API_RL: binding })).toBe(binding);
      expect(limiterFrom({ API_RL: binding, TRAINER_RL_OFF: '1' })).toBeUndefined();
      expect(limiterFrom({ API_RL: binding, TRAINER_RL_OFF: 'true' })).toBe(binding);
    });
  });
});

describe('duplicate JSON keys (GRD-B-12)', () => {
  const raw = (path: string, text: string) =>
    new Request(`${ORIGIN}${path}`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
      body: text,
    });
  it('refuses a body that repeats a key, on both endpoints', async () => {
    const g = await handleGrade(
      raw('/api/grade', '{"reveal":false,"reveal":true,"items":[{"problem_id":"o-0001","response":"C"}]}'),
      KEYS,
      EXAMS,
    );
    expect(g.status).toBe(400);
    expect(await g.json()).toEqual({ error: 'duplicate key' });
    const sol = { 'o-0001': { hints: [{ level: 2, html: '<p>h2</p>' }], solution_html: '<p>s</p>' } };
    const s = await handleSolution(raw('/api/solution', '{"problem_id":"o-0001","level":5,"level":2}'), sol);
    expect(s.status).toBe(400);
    expect(s.headers.get('Cache-Control')).toBe('private, no-store');
  });
});

describe('canonicalInput (GRD-B-14)', () => {
  it('maps full-width IME forms only', () => {
    expect(canonicalInput('１２')).toBe('12');
    expect(canonicalInput('Ｃ')).toBe('C');
    expect(canonicalInput('　７')).toBe(' 7');
    for (const s of ['⑦', '⁷', '𝟕', '㉗', 'Ⅽ', 'Ⓒ', '⒞']) expect(canonicalInput(s)).toBe(s);
  });

  it('grades full-width answers and refuses look-alikes', () => {
    const r = (response: string) =>
      gradeRequest({ reveal: false, items: [{ problem_id: 'aime-x-1', response }] }, KEYS, EXAMS);
    expect(r('７')).toEqual({ ok: true, body: { results: [{ problem_id: 'aime-x-1', correct: true }] } });
    expect(r('⑦')).toEqual({ ok: false, status: 400, error: 'invalid response' });
    const c = gradeRequest({ reveal: false, items: [{ problem_id: 'o-0001', response: 'Ⅽ' }] }, KEYS, EXAMS);
    expect(c).toEqual({ ok: false, status: 400, error: 'invalid response' });
  });
});

describe('handleSolution', () => {
  const SOL = { 'o-0001': { hints: [{ level: 1, html: '<p>h1</p>' }], solution_html: '<p>sol</p>' } };
  const sreq = (body: unknown) =>
    new Request(`${ORIGIN}/api/solution`, {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('returns a hint or the solution, never on GET', async () => {
    expect(await (await handleSolution(sreq({ problem_id: 'o-0001', level: 1 }), SOL)).json()).toMatchObject({
      html: '<p>h1</p>',
      levels: 1,
    });
    expect(await (await handleSolution(sreq({ problem_id: 'o-0001', level: 0 }), SOL)).json()).toMatchObject({
      html: '<p>sol</p>',
    });
    expect((await handleSolution(sreq({ problem_id: 'o-0001', level: 2 }), SOL)).status).toBe(404);
    expect((await handleSolution(sreq({ problem_id: 'x', level: 0 }), SOL)).status).toBe(404);
    expect((await handleSolution(new Request(`${ORIGIN}/api/solution`), SOL)).status).toBe(405);
  });

  it('accepts the contract field reveal and echoes it (GRD-A-08)', async () => {
    const res = await handleSolution(sreq({ problem_id: 'o-0001', level: 0, reveal: true }), SOL);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ html: '<p>sol</p>', reveal: true });
    const bad = await handleSolution(sreq({ problem_id: 'o-0001', level: 0, reveal: 'yes' }), SOL);
    expect(bad.status).toBe(400);
  });
});
