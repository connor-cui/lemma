// Shared E2E fixtures. Every test automatically:
// - records `securitypolicyviolation` events and fails on any (AT-M1-08, every template);
// - logs every network request and fails if one goes to a host other than our origin (AT-M1-23).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
/**
 * The web app under test, with a trailing slash: apps/web, or the fixture site that
 * e2e/build-fixture-site.ts builds in .e2e-web/apps/web (E2E_WEB_DIR), so the suite never needs
 * apps/web to hold fixture data (M2: it holds the real library).
 */
export const WEB = `${resolve(ROOT, process.env.E2E_WEB_DIR ?? 'apps/web').replace(/\\/g, '/')}/`;

interface CspEvent {
  url: string;
  directive: string;
  blocked: string;
  sample: string;
}

declare global {
  interface Window {
    __csp: CspEvent[];
    __reportCsp?: (v: CspEvent) => void;
  }
}

// Installed in every document before any page script; reports to Node through an exposed binding,
// so violations are collected across navigations.
const CSP_LISTENER = () => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => {
    const v = { url: location.href, directive: e.violatedDirective, blocked: e.blockedURI, sample: e.sample };
    window.__csp.push(v);
    window.__reportCsp?.(v);
  });
};

export interface NetLog {
  urls: string[];
}

export async function cspViolations(page: Page) {
  return page.evaluate(() => window.__csp ?? []).catch(() => []);
}

// biome-ignore lint/suspicious/noConfusingVoidType: Playwright's idiom for a fixture with no value
export const test = base.extend<{ netlog: NetLog; guards: void }>({
  netlog: async ({ page }, use) => {
    const log: NetLog = { urls: [] };
    page.on('request', (r) => log.urls.push(r.url()));
    await use(log);
  },
  guards: [
    async ({ page, netlog, baseURL }, use, testInfo) => {
      const seen: CspEvent[] = [];
      await page.exposeBinding('__reportCsp', (_src, v: CspEvent) => {
        seen.push(v);
      });
      await page.addInitScript(CSP_LISTENER);
      await use();
      const origin = new URL(baseURL ?? 'http://127.0.0.1:4321').origin;
      const foreign = netlog.urls.filter((u) => {
        if (u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank') return false;
        try {
          return new URL(u).origin !== origin;
        } catch {
          return true;
        }
      });
      await testInfo.attach('network-log', { body: netlog.urls.join('\n'), contentType: 'text/plain' });
      expect(foreign, `requests to other hosts (AT-M1-23): ${foreign.join(', ')}`).toEqual([]);
      expect(seen, 'CSP violations (AT-M1-08)').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Fails the current test if the current document recorded a CSP violation. Call before navigating away. */
export async function expectNoCsp(page: Page) {
  expect(await cspViolations(page), `CSP violations on ${page.url()}`).toEqual([]);
}

type Key = { format: 'mc5' | 'int_0_999'; answer: string };

/** Reads the generated answer keys on the Node side (tests only; never shipped to the browser). */
export function loadKeys(): {
  KEYS: Record<string, Key>;
  EXAMS: Record<string, { contest: string; problem_ids: string[] }>;
} {
  const src = readFileSync(`${WEB}src/lib/keys.generated.ts`, 'utf8');
  const grab = (name: string) => {
    const start = src.indexOf(`export const ${name}`);
    const eq = src.indexOf('=', start);
    let depth = 0;
    let i = src.indexOf('{', eq);
    const from = i;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}' && --depth === 0) break;
    }
    return JSON.parse(src.slice(from, i + 1));
  };
  return { KEYS: grab('KEYS'), EXAMS: grab('EXAMS') };
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

/** A wrong mc5 letter for a key, different from `avoid`. */
export function wrongLetter(answer: string, avoid: string[] = []): string {
  const l = LETTERS.find((x) => x !== answer && !avoid.includes(x));
  if (!l) throw new Error('no wrong letter');
  return l;
}
