// Round-B pure helpers: zoom sizing (DIA-B-02), sheet helpers (UI-B-18, GRD-B-07, GRD-B-09a), import
// summaries (UI-B-01) and the per-release service worker (GRD-B-04, CONTRACTS round-B rule 3).
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { zoomBarText, zoomFactorText, zoomWidth } from '../src/lib/figure';
import { formatClockHms, isSheetResult } from '../src/lib/sheet';
import {
  cacheName,
  META_CACHE,
  OFFLINE_PATH,
  PRECACHE_MARKER,
  SHELL_PATHS,
  serviceWorkerSource,
} from '../src/lib/sw-source';
import { conflictText, incomingText } from '../src/lib/transfer-text';

describe('zoomWidth (DIA-B-02)', () => {
  it('always enlarges past the inline width', () => {
    // o-0001 at 1280: natural 240, inline already 480 = 2W.
    expect(zoomWidth(240, 480)).toBe(720);
    // o-0005 choice figures: natural 120, inline 240.
    expect(zoomWidth(120, 240)).toBe(360);
    // o-0004 on a phone: natural 480, inline 325 → 2W wins.
    expect(zoomWidth(480, 325)).toBe(960);
    for (const [w, inline] of [
      [100, 200],
      [300, 325],
      [480, 594],
    ] as const) {
      expect(zoomWidth(w, inline)).toBeGreaterThan(inline);
    }
  });

  it('grows until the smallest label reaches 11 px when its size is known', () => {
    // A 240 px figure with 5 px labels: 2W gives 10 px; the label rule gives 528 px (11 px labels).
    expect(zoomWidth(240, 325, 5)).toBe(528);
    expect((zoomWidth(240, 325, 5) / 240) * 5).toBeGreaterThanOrEqual(11);
    expect(zoomWidth(240, 325, 20)).toBe(488);
  });

  it('words the bar from the real factor', () => {
    expect(zoomFactorText(720, 480)).toBe('1.5×');
    expect(zoomFactorText(960, 480)).toBe('2×');
    expect(zoomBarText(360, 240, false)).toBe('Shown at 1.5× the size on the page.');
    expect(zoomBarText(960, 325, true)).toBe(
      'Shown at 3× the size on the page. Scroll or drag to see all of it.',
    );
  });
});

describe('sheet helpers', () => {
  it('formats clocks of an hour or more as h:mm:ss (UI-B-18)', () => {
    expect(formatClockHms(179 * 60_000 + 58_000)).toBe('2:59:58');
    expect(formatClockHms(75 * 60_000)).toBe('1:15:00');
    expect(formatClockHms(24 * 60_000 + 5_000)).toBe('24:05');
    expect(formatClockHms(-5)).toBe('0:00');
  });

  it('accepts only well-formed graded sheets (GRD-B-09a)', () => {
    const good = {
      v: 1,
      submitted_at: 1,
      mode: 'practice',
      total_ms: 5,
      time_limit_ms: null,
      rows: [
        { n: 1, response: 'A', answered_at_ms: null },
        { n: 2, response: null, answered_at_ms: null },
      ],
      results: [true, null],
      score: 7.5,
      rework: {},
      answers: {},
    };
    expect(isSheetResult(good, 2)).toBe(true);
    expect(isSheetResult({ hello: 1 }, 2)).toBe(false);
    expect(isSheetResult(null, 2)).toBe(false);
    expect(isSheetResult(good, 25)).toBe(false);
    expect(isSheetResult({ ...good, results: ['x', null] }, 2)).toBe(false);
    expect(isSheetResult({ ...good, answers: { 1: 5 } }, 2)).toBe(false);
    expect(isSheetResult({ ...good, late: [2], score_with_late: 9 }, 2)).toBe(true);
    expect(isSheetResult({ ...good, late: 'x' }, 2)).toBe(false);
  });
});

describe('import summaries (UI-B-01)', () => {
  const store = (added = 0, extra: Record<string, number> = {}) => ({
    added,
    updated: 0,
    kept_local: 0,
    unchanged: 0,
    removed: 0,
    ...extra,
  });
  it('says what comes in and that nothing is deleted', () => {
    const s = {
      state: 'add',
      attempts: store(12),
      sheets: store(1),
      settings: store(3),
      notes: store(),
      bookmarks: store(),
      library: store(),
      conflicts: 0,
    };
    expect(incomingText(s)).toBe(
      'It brings 12 answers, 1 graded exam, 2 other saved items and your ratings. Nothing on this device is deleted.',
    );
    expect(conflictText(s)).toBeNull();
    expect(incomingText({ state: 'same', attempts: store(), conflicts: 0 })).toMatch(/^Nothing new/);
    // Diagnostics are named, and a test-in-progress record isn't counted as "other saved items" (DQ-12).
    expect(incomingText({ ...s, settings: store(4), diagnostics: 2, diag_other: 1 })).toBe(
      'It brings 12 answers, 1 graded exam, 2 diagnostics and your ratings. Nothing on this device is deleted.',
    );
  });

  it('explains an older-progress refusal and an over-cap refusal', () => {
    expect(conflictText({ state: 'incoming_older', conflicts: 1 })).toMatch(
      /older than the ones on this device/,
    );
    expect(conflictText({ state: 'keep_local', attempts_over_cap: 40, conflicts: 40 })).toMatch(
      /40 old answers would be dropped/,
    );
    expect(conflictText({ state: 'keep_local', conflicts: 2 })).toBe(
      '2 newer items on this device would be overwritten.',
    );
  });
});

// A small in-memory Cache Storage, enough to run the generated worker in node:vm.
class FakeCache {
  entries = new Map<string, Response>();
  key(r: Request | string, ignoreSearch = false) {
    const u = new URL(typeof r === 'string' ? r : r.url, 'https://trainer.test');
    return ignoreSearch ? u.origin + u.pathname : u.href;
  }
  async match(r: Request | string, o: { ignoreSearch?: boolean } = {}) {
    if (!o.ignoreSearch) return this.entries.get(this.key(r))?.clone();
    const want = this.key(r, true);
    for (const [k, v] of this.entries) if (this.key(k, true) === want) return v.clone();
    return undefined;
  }
  async put(r: Request | string, res: Response) {
    this.entries.set(this.key(r), res);
  }
  async add(p: string) {
    this.entries.set(this.key(p), new Response(`asset ${p}`, { status: 200 }));
  }
  async addAll(paths: string[]) {
    for (const p of paths) this.entries.set(this.key(p), new Response(`shell ${p}`, { status: 200 }));
  }
  async delete(r: Request | string, o: { ignoreSearch?: boolean } = {}) {
    let hit = false;
    for (const k of [...this.entries.keys()]) {
      if (o.ignoreSearch ? this.key(k, true) === this.key(r, true) : k === this.key(r)) {
        this.entries.delete(k);
        hit = true;
      }
    }
    return hit;
  }
  async keys() {
    return [...this.entries.keys()].map((k) => new Request(k));
  }
}

class FakeStorage {
  caches = new Map<string, FakeCache>();
  async open(n: string) {
    let c = this.caches.get(n);
    if (!c) {
      c = new FakeCache();
      this.caches.set(n, c);
    }
    return c;
  }
  async keys() {
    return [...this.caches.keys()];
  }
  async delete(n: string) {
    return this.caches.delete(n);
  }
  async match(r: Request | string, o: { ignoreSearch?: boolean } = {}) {
    for (const c of this.caches.values()) {
      const hit = await c.match(r, o);
      if (hit) return hit;
    }
    return undefined;
  }
}

function loadWorker(
  release: string,
  storage: FakeStorage,
  net: (req: Request) => Promise<Response>,
  src = serviceWorkerSource(release),
) {
  const listeners: Record<string, (e: unknown) => void> = {};
  const self = {
    location: { origin: 'https://trainer.test' },
    addEventListener: (t: string, f: (e: unknown) => void) => {
      listeners[t] = f;
    },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
  };
  runInNewContext(src, {
    self,
    caches: storage,
    fetch: net,
    Response,
    Request,
    URL,
    Promise,
  });
  const lifecycle = async (type: string) => {
    let p: Promise<unknown> = Promise.resolve();
    listeners[type]?.({ waitUntil: (x: Promise<unknown>) => (p = x) });
    await p;
  };
  const navigate = async (path: string) => {
    const req = new Request(`https://trainer.test${path}`, { headers: { accept: 'text/html' } });
    let out: Promise<Response> | undefined;
    const waits: Promise<unknown>[] = [];
    listeners.fetch?.({
      request: req,
      respondWith: (r: Promise<Response>) => (out = r),
      waitUntil: (x: Promise<unknown>) => waits.push(x),
    });
    const res = await out;
    await Promise.all(waits);
    return res;
  };
  return { lifecycle, navigate };
}

describe('service worker (GRD-B-04, CONTRACTS round-B rule 3)', () => {
  it('names its cache after the release and precaches the offline page', () => {
    expect(cacheName('2026-11-18-abc')).toBe('trainer-sw-2026-11-18-abc');
    expect(SHELL_PATHS).toContain(OFFLINE_PATH);
    expect(serviceWorkerSource('r1')).not.toBe(serviceWorkerSource('r2'));
  });

  it('install precaches the asset list the build writes in, so lazy chunks work offline (TEC-01)', async () => {
    expect(serviceWorkerSource('r1')).toContain(PRECACHE_MARKER);
    const assets = ['/_astro/local.abc.js', '/_astro/BankFilter.def.js', '/idx/v1/amc10.json'];
    const src = serviceWorkerSource('r1').replace(PRECACHE_MARKER, JSON.stringify(assets));
    const storage = new FakeStorage();
    const sw = loadWorker('r1', storage, async () => new Response('net'), src);
    await sw.lifecycle('install');
    for (const a of assets) expect(await storage.match(`https://trainer.test${a}`)).toBeDefined();
  });

  it('activate deletes every cache that is not the current release (none recorded as previous)', async () => {
    const storage = new FakeStorage();
    await (await storage.open('trainer-sw-v2')).put('/p/o-0001', new Response('old'));
    await (await storage.open('trainer-sw-r0')).put('/x', new Response('old'));
    const sw = loadWorker('r1', storage, async () => new Response('net'));
    await sw.lifecycle('install');
    await sw.lifecycle('activate');
    expect((await storage.keys()).sort()).toEqual([META_CACHE, 'trainer-sw-r1']);
  });

  it('visited pages, fonts and diagrams are carried forward across two deploys (WB-03)', async () => {
    const storage = new FakeStorage();
    let online = true;
    const net = async (req: Request) => {
      if (!online) throw new TypeError('offline');
      return new Response(`net ${new URL(req.url).pathname}`);
    };
    const r1 = loadWorker('r1', storage, net);
    await r1.lifecycle('install');
    await r1.lifecycle('activate');
    // Visited under r1: a page, and (as the asset handler would) a font, a diagram and an r1 chunk.
    await r1.navigate('/p/o-0001');
    const c1 = await storage.open('trainer-sw-r1');
    await c1.put('/_astro/serif.abc.woff2', new Response('font'));
    await c1.put('/d/fig.svg', new Response('svg'));
    await c1.put('/_astro/local.r1.js', new Response('r1 chunk'));
    for (const r of ['r2', 'r3']) {
      const sw = loadWorker(r, storage, net);
      await sw.lifecycle('install');
      await sw.lifecycle('activate');
    }
    expect((await storage.keys()).sort()).toEqual([META_CACHE, 'trainer-sw-r2', 'trainer-sw-r3']);
    const c3 = await storage.open('trainer-sw-r3');
    expect(await c3.match('https://trainer.test/p/o-0001')).toBeDefined();
    expect(await c3.match('https://trainer.test/_astro/serif.abc.woff2')).toBeDefined();
    expect(await c3.match('https://trainer.test/d/fig.svg')).toBeDefined();
    // Release-specific chunks are not carried (the previous cache keeps them one more release).
    expect(await c3.match('https://trainer.test/_astro/local.r1.js')).toBeUndefined();
    // Offline after both deploys, the page visited under r1 still opens.
    online = false;
    const sw3 = loadWorker('r3', storage, net);
    expect(await (await sw3.navigate('/p/o-0001'))?.text()).toBe('net /p/o-0001');
  });

  it('activate keeps the previous release one more time, and no older one (WA-08)', async () => {
    const storage = new FakeStorage();
    const net = async () => new Response('net');
    for (const r of ['r1', 'r2', 'r3']) {
      const sw = loadWorker(r, storage, net);
      await sw.lifecycle('install');
      await (await storage.open(`trainer-sw-${r}`)).put(`/_astro/local.${r}.js`, new Response(r));
      await sw.lifecycle('activate');
    }
    // r3 is current, r2 (the release before) is kept, r1 is gone: at most two releases on disk.
    expect((await storage.keys()).sort()).toEqual([META_CACHE, 'trainer-sw-r2', 'trainer-sw-r3']);
    // An old r2 tab still finds its lazy chunk.
    expect(await storage.match('https://trainer.test/_astro/local.r2.js')).toBeDefined();
  });

  it('a 404 or 410 for a page deletes it from the cache before the 404 is returned', async () => {
    for (const status of [404, 410]) {
      const storage = new FakeStorage();
      let online = true;
      let gone = false;
      const sw = loadWorker('r1', storage, async () => {
        if (!online) throw new TypeError('offline');
        return gone ? new Response('not found', { status }) : new Response('<h1>Problem</h1>');
      });
      await sw.lifecycle('install');
      await sw.lifecycle('activate');
      expect((await sw.navigate('/p/o-0001'))?.status).toBe(200);
      expect(await storage.match('https://trainer.test/p/o-0001')).toBeDefined();
      gone = true;
      expect((await sw.navigate('/p/o-0001?x=1'))?.status).toBe(status);
      expect(await storage.match('https://trainer.test/p/o-0001', { ignoreSearch: true })).toBeUndefined();
      // Later, offline: the withdrawn page is not served; the offline page is.
      online = false;
      expect(await (await sw.navigate('/p/o-0001'))?.text()).toBe(`shell ${OFFLINE_PATH}`);
    }
  });

  it('offline, an uncached page shows the offline page and a cached one still opens', async () => {
    const storage = new FakeStorage();
    let online = true;
    const sw = loadWorker('r1', storage, async (req) => {
      if (!online) throw new TypeError('offline');
      return new Response(`page ${new URL(req.url).pathname}`);
    });
    await sw.lifecycle('install');
    await sw.navigate('/exams/amc10/2023a');
    online = false;
    expect(await (await sw.navigate('/about/sources'))?.text()).toBe(`shell ${OFFLINE_PATH}`);
    expect(await (await sw.navigate('/exams/amc10/2023a'))?.text()).toBe('page /exams/amc10/2023a');
  });
});
