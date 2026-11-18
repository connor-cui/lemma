// AT-M1-09: WCAG 2.x contrast ratios for every §9.7 token pair (light and dark) and for the
// difficulty-ramp labels, computed from the shipped tokens.css.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

function block(src: string, start: number): string {
  const open = src.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  throw new Error('unbalanced CSS');
}

function tokens(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g))
    out[m[1] as string] = (m[2] as string).toLowerCase();
  return out;
}

const light = tokens(block(css, css.indexOf(':root')));
const darkAt = css.indexOf('@media (prefers-color-scheme: dark)');
const dark = { ...light, ...tokens(block(block(css, darkAt), 0)) };

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (lin[0] ?? 0) + 0.7152 * (lin[1] ?? 0) + 0.0722 * (lin[2] ?? 0);
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return ((x ?? 0) + 0.05) / ((y ?? 0) + 0.05);
}

// §9.7 table: token → [published light ratio, published dark ratio, WCAG minimum for its use].
const TABLE: Record<string, [number, number, number]> = {
  ink: [16.2, 15.0, 4.5],
  'ink-2': [7.9, 9.5, 4.5],
  'ink-3': [5.4, 6.3, 4.5],
  rule: [3.1, 3.8, 3.0],
  accent: [7.5, 7.5, 4.5],
  correct: [5.5, 7.8, 4.5],
  wrong: [4.8, 8.7, 4.5],
};

describe('§9.7 colour tokens against --paper', () => {
  for (const [name, [pubLight, pubDark, min]] of Object.entries(TABLE)) {
    it(`--${name} light ≥ ${min} (published ${pubLight})`, () => {
      const r = ratio(light[name] ?? '', light.paper ?? '');
      expect(r).toBeGreaterThanOrEqual(min);
      expect(Math.abs(r - pubLight)).toBeLessThan(0.15);
    });
    it(`--${name} dark ≥ ${min} (published ${pubDark})`, () => {
      const r = ratio(dark[name] ?? '', dark.paper ?? '');
      expect(r).toBeGreaterThanOrEqual(min);
      expect(Math.abs(r - pubDark)).toBeLessThan(0.15);
    });
  }

  it('text also clears AA on the --paper-2 rail and the --accent-wash selection', () => {
    for (const theme of [light, dark]) {
      for (const bg of ['paper-2', 'accent-wash']) {
        for (const fg of ['ink', 'ink-2', 'ink-3', 'accent']) {
          expect(ratio(theme[fg] ?? '', theme[bg] ?? ''), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('primary-button text on --accent clears AA', () => {
    expect(ratio(light['on-accent'] ?? '', light.accent ?? '')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(dark['on-accent'] ?? '', dark.accent ?? '')).toBeGreaterThanOrEqual(4.5);
  });

  it('the diagram plate is #FBFAF7 in both themes and its border clears 3:1 against it', () => {
    expect(light.plate).toBe('#fbfaf7');
    expect(dark.plate).toBe('#fbfaf7');
    expect(ratio(light.rule ?? '', light.plate ?? '')).toBeGreaterThanOrEqual(3);
  });
});

describe('§9.7 difficulty ramp labels', () => {
  const ramp = ['#fee838', '#dec958', '#bcae6c', '#9b9476', '#61656f', '#434e6c', '#1a386f', '#00224e'];

  it('the light ramp in tokens.css is the cividis sequence and dark reverses it', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => light[`ramp-${i}`])).toEqual(ramp);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => dark[`ramp-${i}`])).toEqual([...ramp].reverse());
  });

  it('steps 0–3 take ink labels and steps 4–7 take white labels at ≥ 4.5:1', () => {
    ramp.forEach((fill, i) => {
      const label = i < 4 ? '#1b1d22' : '#ffffff';
      expect(ratio(label, fill), `step ${i}`).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('every bar keeps a --rule outline because light fills d0–d3 fall below 3:1 on paper', () => {
    for (let i = 0; i < 4; i++) expect(ratio(ramp[i] ?? '', light.paper ?? '')).toBeLessThan(3);
    expect(ratio(light.rule ?? '', light.paper ?? '')).toBeGreaterThanOrEqual(3);
  });
});
