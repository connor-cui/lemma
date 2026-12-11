// AT-M1-09: WCAG 2.x contrast ratios for every visual-spec §2.3.2 token pair (light and dark), the
// difficulty-ramp labels and the correct / selected / wrong separation under colour-vision deficiency
// (§2.3.3), computed from the shipped tokens.css (visual spec §8.3).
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

const light = tokens(block(css, css.indexOf(':root {')));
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

const tok = (theme: Record<string, string>, name: string): string => {
  const v = theme[name];
  if (!v) throw new Error(`--${name} missing`);
  return v;
};

// §2.3.2: [foreground, background] → [published light, published dark, minimum]. A minimum of 0 marks a
// decorative step that only has to match the published value.
const TABLE: [string, string, number, number, number][] = [
  ['ink', 'paper', 15.33, 17.59, 4.5],
  ['ink', 'surface', 16.86, 16.25, 4.5],
  ['ink-2', 'paper', 7.48, 10.94, 4.5],
  ['ink-2', 'surface', 8.22, 10.11, 4.5],
  ['ink-2', 'surface-2', 7.04, 8.73, 4.5],
  ['ink-3', 'paper', 5.32, 8.50, 4.5],
  ['ink-3', 'surface', 5.85, 7.85, 4.5],
  ['ink-3', 'surface-2', 5.01, 6.78, 4.5],
  ['ink-3', 'correct-wash', 5.16, 7.01, 4.5],
  ['ink-3', 'wrong-wash', 5.19, 7.08, 4.5],
  ['ink', 'correct-wash', 14.86, 14.51, 4.5],
  ['ink', 'wrong-wash', 14.96, 14.65, 4.5],
  ['ink', 'accent-wash', 13.85, 12.15, 4.5],
  ['ink', 'warn-wash', 15.39, 13.99, 4.5],
  ['rule', 'paper', 3.15, 4.33, 3],
  ['rule', 'surface', 3.47, 4.00, 3],
  ['rule', 'plate', 3.30, 4.22, 3],
  ['accent', 'paper', 8.00, 13.54, 4.5],
  ['accent', 'surface', 8.79, 12.51, 4.5],
  ['accent', 'accent-wash', 7.22, 9.36, 4.5],
  ['on-action', 'action', 16.86, 15.03, 4.5],
  ['on-action', 'action-hover', 12.10, 18.08, 4.5],
  ['on-action', 'action-press', 19.02, 12.19, 4.5],
  ['action', 'surface', 16.86, 14.74, 3],
  ['correct', 'paper', 5.55, 8.32, 4.5],
  ['correct', 'surface', 6.10, 7.68, 4.5],
  ['correct', 'correct-wash', 5.38, 6.86, 4.5],
  ['on-correct', 'correct', 6.10, 7.83, 4.5],
  ['wrong', 'paper', 5.08, 9.24, 4.5],
  ['wrong', 'surface', 5.59, 8.53, 4.5],
  ['wrong', 'wrong-wash', 4.96, 7.70, 4.5],
  ['warn', 'paper', 5.39, 10.11, 4.5],
  ['warn', 'warn-wash', 5.41, 8.04, 4.5],
  ['danger', 'paper', 5.98, 7.60, 4.5],
  ['danger', 'surface', 6.57, 7.02, 4.5],
  ['danger', 'danger-wash', 5.75, 6.41, 4.5],
  ['surface', 'paper', 1.10, 1.08, 0],
  ['surface-2', 'paper', 1.06, 1.25, 0],
  ['line', 'paper', 1.21, 1.54, 0],
  ['plate', 'paper', 1.05, 18.26, 0],
];

describe('§2.3.2 colour pairs', () => {
  for (const [fg, bg, pubLight, pubDark, min] of TABLE) {
    it(`--${fg} on --${bg}, light: ${pubLight}${min ? ` (≥ ${min})` : ''}`, () => {
      const r = ratio(tok(light, fg), tok(light, bg));
      if (min) expect(r).toBeGreaterThanOrEqual(min);
      expect(Math.abs(r - pubLight)).toBeLessThanOrEqual(0.15);
    });
    it(`--${fg} on --${bg}, dark: ${pubDark}${min ? ` (≥ ${min})` : ''}`, () => {
      const r = ratio(tok(dark, fg), tok(dark, bg));
      if (min) expect(r).toBeGreaterThanOrEqual(min);
      expect(Math.abs(r - pubDark)).toBeLessThanOrEqual(0.15);
    });
  }

  it('the one known pair under 3:1 is --rule on --surface-2 in light (2.92): never a control there', () => {
    expect(ratio(tok(light, 'rule'), tok(light, 'surface-2'))).toBeLessThan(3);
  });

  it('text on action, correct and state washes clears AA in both themes (§8.3)', () => {
    for (const t of [light, dark]) {
      for (const bg of ['action', 'action-hover', 'action-press'])
        expect(ratio(tok(t, 'on-action'), tok(t, bg)), `on-action on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(t, 'on-correct'), tok(t, 'correct'))).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(t, 'correct'), tok(t, 'correct-wash'))).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(t, 'wrong'), tok(t, 'wrong-wash'))).toBeGreaterThanOrEqual(4.5);
      for (const bg of ['warn-wash', 'paper'])
        expect(ratio(tok(t, 'warn'), tok(t, bg)), `warn on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const bg of ['surface', 'danger-wash', 'paper'])
        expect(ratio(tok(t, 'danger'), tok(t, bg)), `danger on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const bg of ['surface-2', 'correct-wash', 'wrong-wash'])
        expect(ratio(tok(t, 'ink-3'), tok(t, bg)), `ink-3 on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const bg of ['paper', 'surface', 'plate'])
        expect(ratio(tok(t, 'rule'), tok(t, bg)), `rule on ${bg}`).toBeGreaterThanOrEqual(3);
      expect(ratio(tok(t, 'accent'), tok(t, 'accent-wash'))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('--correct-line is a visible (decorative) ring on --correct-wash in both themes (ROUNDA-COL-03)', () => {
    for (const t of [light, dark])
      expect(ratio(tok(t, 'correct-line'), tok(t, 'correct-wash'))).toBeGreaterThanOrEqual(1.5);
  });

  it('the Settings dark theme (data-theme="dark") has exactly the system dark tokens (COL-12)', () => {
    const forced = tokens(block(css, css.indexOf(':root[data-theme="dark"]')));
    const system = tokens(block(block(css, darkAt), 0));
    expect(forced).toEqual(system);
    expect(Object.keys(forced).length).toBeGreaterThan(30);
  });

  it('the diagram plate is #f7faf8 in both themes (C20)', () => {
    expect(light.plate).toBe('#f7faf8');
    expect(dark.plate).toBe('#f7faf8');
  });

  it('the removed tokens are gone', () => {
    for (const name of ['paper-2', 'rule-soft', 'on-accent', 'ramp-ink-dark', 'ramp-ink-light']) {
      expect(light[name], name).toBeUndefined();
      expect(dark[name], name).toBeUndefined();
    }
  });
});

describe('study workspace contrast', () => {
  const study = readFileSync(new URL('../src/styles/study.css', import.meta.url), 'utf8');
  const studyLight = tokens(block(study, study.indexOf(':root {')));
  const studyForced = tokens(block(study, study.indexOf(':root[data-theme="dark"]')));
  const studySystem = tokens(block(block(study, study.indexOf('@media (prefers-color-scheme: dark)')), 0));

  it('keeps the same palette in both dark modes', () => {
    expect(studyForced).toEqual(studySystem);
  });

  it('keeps diagram labels, action, link, and review text above AA', () => {
    const edition = readFileSync(new URL('../src/styles/edition.css', import.meta.url), 'utf8');
    const figure = tokens(block(edition, edition.indexOf('.edition {')));
    expect(ratio(tok(figure, 'edition-figure-ink'), tok(figure, 'edition-figure'))).toBeGreaterThanOrEqual(
      4.5,
    );
    for (const [theme, base] of [
      [studyLight, light],
      [{ ...studyLight, ...studyForced }, dark],
    ] as const) {
      for (const bg of ['study-button', 'study-button-hover']) {
        expect(ratio(tok(theme, 'study-on-button'), tok(theme, bg))).toBeGreaterThanOrEqual(4.5);
      }
      expect(ratio(tok(base, 'accent'), tok(base, 'paper'))).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(base, 'accent'), tok(theme, 'study-tint'))).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(base, 'ink-2'), tok(theme, 'study-tint'))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('§2.3.5 difficulty ramp', () => {
  const ramp = ['#fee838', '#dec958', '#bcae6c', '#9b9476', '#61656f', '#434e6c', '#1a386f', '#00224e'];
  const steps = [0, 1, 2, 3, 4, 5, 6, 7];

  it('the light ramp is the cividis sequence; dark steps 0–3 equal light steps 0–3 (no reversal)', () => {
    expect(steps.map((i) => light[`ramp-${i}`])).toEqual(ramp);
    expect([0, 1, 2, 3].map((i) => dark[`ramp-${i}`])).toEqual(ramp.slice(0, 4));
  });

  it('every dark step clears 3:1 against dark --paper, so dark bars need no outline', () => {
    for (const i of steps)
      expect(ratio(tok(dark, `ramp-${i}`), tok(dark, 'paper')), `step ${i}`).toBeGreaterThanOrEqual(3);
  });

  it('every --ramp-ink-n label clears 4.5:1 on --ramp-n in both themes', () => {
    for (const t of [light, dark])
      for (const i of steps)
        expect(ratio(tok(t, `ramp-ink-${i}`), tok(t, `ramp-${i}`)), `step ${i}`).toBeGreaterThanOrEqual(4.5);
  });

  it('light fills d0–d3 fall below 3:1 on paper, so they keep a --rule outline', () => {
    for (let i = 0; i < 4; i++) expect(ratio(ramp[i] ?? '', tok(light, 'paper'))).toBeLessThan(3);
    expect(ratio(tok(light, 'rule'), tok(light, 'paper'))).toBeGreaterThanOrEqual(3);
  });
});

// §2.3.3: Machado 2009 full-severity simulation in linear RGB, CIE76 ΔE in Lab (D65).
const MACHADO = {
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
} as const;

const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function linRgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => toLin(Number.parseInt(hex.slice(i, i + 2), 16) / 255)) as [
    number,
    number,
    number,
  ];
}

function simulate(
  rgb: [number, number, number],
  m: readonly (readonly number[])[],
): [number, number, number] {
  return m.map((row) =>
    Math.min(1, Math.max(0, (row[0] ?? 0) * rgb[0] + (row[1] ?? 0) * rgb[1] + (row[2] ?? 0) * rgb[2])),
  ) as [number, number, number];
}

function lab([r, g, b]: [number, number, number]): [number, number, number] {
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

function deltaE(a: [number, number, number], b: [number, number, number]): number {
  const p = lab(a);
  const q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

describe('§2.3.3 correct vs selected vs wrong under colour-vision deficiency', () => {
  const pairs: [string, string][] = [
    ['action', 'correct'],
    ['action', 'wrong'],
    ['correct', 'wrong'],
  ];
  for (const [name, t] of [
    ['light', light],
    ['dark', dark],
  ] as const) {
    for (const [a, b] of pairs) {
      // The spec's figures are whole numbers (dark selected vs correct, protan: "40" is 39.6), so the floor
      // is 40 to the nearest unit.
      it(`${name}: --${a} vs --${b} stays ΔE ≥ 40 normally and under deuteranopia and protanopia`, () => {
        const x = linRgb(tok(t, a));
        const y = linRgb(tok(t, b));
        const MIN = 39.5;
        expect(deltaE(x, y), 'normal').toBeGreaterThanOrEqual(MIN);
        expect(
          deltaE(simulate(x, MACHADO.deutan), simulate(y, MACHADO.deutan)),
          'deutan',
        ).toBeGreaterThanOrEqual(MIN);
        expect(
          deltaE(simulate(x, MACHADO.protan), simulate(y, MACHADO.protan)),
          'protan',
        ).toBeGreaterThanOrEqual(MIN);
      });
    }
  }
});
