// Round-A fixes GRD-A-01/02/16/21: D is rounded once, at display time, with ties to even (§7.3).
import { describe, expect, it } from 'vitest';
import {
  type Contest,
  DISPLAY_STEP_SOLID,
  displayForState,
  displayStep,
  formatDisplay,
  fromDisplay,
  positionEquivalent,
  priorEquivalents,
  type RatingState,
  roundDisplay,
  roundHalfEven,
  stateDetail,
  toDisplay,
  toDisplayRaw,
  toDisplayStored,
} from '../src/index';

const STATES: RatingState[] = ['rough', 'early', 'solid'];

/** The number a badge prints, read back from its text. */
const badgeNumber = (text: string) => Number(text.replace('≈ ', ''));

/** The pre-fix pipeline: build stored toDisplay(b) (0.25, half-up), then the badge rounded again half-up. */
function oldBadge(b: number, state: RatingState): number {
  const step = displayStep(state);
  const stored = Math.round(toDisplayRaw(b) / DISPLAY_STEP_SOLID) * DISPLAY_STEP_SOLID;
  return Math.round(stored / step) * step;
}

describe('one rounding, ties to even (GRD-A-01)', () => {
  it('anchor A1 (D 1.25) and A2 (D 4.0) at each state granularity (§7.3)', () => {
    expect(formatDisplay(1.25, 'solid')).toBe('1.25');
    // 1.25 is exactly halfway on the 0.5 grid: ties go to the even multiple (1.0), never always up.
    expect(formatDisplay(1.25, 'early')).toBe('1.0');
    expect(formatDisplay(1.25, 'rough')).toBe('≈ 1.0');
    expect(formatDisplay(4.0, 'solid')).toBe('4.0');
    expect(formatDisplay(4.0, 'early')).toBe('4.0');
    expect(formatDisplay(4.0, 'rough')).toBe('≈ 4.0');
    // The anchors' unrounded prior D values round the same way.
    expect(formatDisplay(toDisplayStored(fromDisplay(1.25)), 'rough')).toBe('≈ 1.0');
    expect(formatDisplay(toDisplayStored(fromDisplay(4.0)), 'rough')).toBe('≈ 4.0');
  });

  it('rounds the unrounded D directly, so no value is pushed up twice', () => {
    // Old path: 1.13 → 1.25 → "≈ 1.5". One rounding gives 1.0.
    expect(formatDisplay(1.13, 'rough')).toBe('≈ 1.0');
    expect(formatDisplay(1.249, 'rough')).toBe('≈ 1.0');
    expect(formatDisplay(1.251, 'rough')).toBe('≈ 1.5');
    // Reviewer's example: raw 0.1253 showed "≈ 0.5"; stored as 0.125 it is a tie and goes to 0.
    expect(formatDisplay(toDisplayStored(fromDisplay(0.1253)), 'rough')).toBe('≈ 0.0');
    expect(formatDisplay(0.376, 'rough')).toBe('≈ 0.5');
  });

  it('ties go to the even multiple of the step, half down and half up', () => {
    expect([0.25, 0.75, 1.75, 2.25, 2.75, 3.25].map((d) => displayForState(d, 'rough'))).toEqual([
      0, 1, 2, 2, 3, 3,
    ]);
    expect([1.125, 1.375, 1.625, 1.875].map((d) => displayForState(d, 'solid'))).toEqual([
      1.0, 1.5, 1.5, 2.0,
    ]);
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    expect(roundHalfEven(-2.5)).toBe(-2);
    expect(roundHalfEven(2.5000000000001)).toBe(2); // float noise from α + β·b still counts as a tie
    expect(roundHalfEven(2.51)).toBe(3);
  });

  it('has no upward bias over the stored D grid', () => {
    for (const state of STATES) {
      let sum = 0;
      let n = 0;
      for (let k = 500; k <= 9500; k++) {
        const d = k / 1000; // every stored 3-decimal D in [0.5, 9.5]
        sum += displayForState(d, state) - d;
        n++;
      }
      expect(Math.abs(sum / n), state).toBeLessThan(1e-6);
    }
  });

  it('stored D keeps 3 decimals and is not quantized to 0.25', () => {
    const b = fromDisplay(1.13);
    expect(toDisplayStored(b)).toBe(1.13);
    expect(toDisplay(b)).toBe(1.25); // the 0.25 helper still exists for display, but is never stored
    expect(toDisplayStored(-100)).toBe(0);
    expect(toDisplayStored(100)).toBe(10);
  });
});

describe('badge, equivalent and single rounding agree over the b range (GRD-A-02 property)', () => {
  const tables = priorEquivalents();
  const contests: Contest[] = ['amc8', 'amc10', 'amc12', 'aime'];

  it('for every b in [-6, 15] step 0.001 and every state', () => {
    const tabs = contests.flatMap((c) => tables.filter((x) => x.contest === c));
    const failures: string[] = [];
    const fail = (msg: string) => {
      if (failures.length < 10) failures.push(msg);
    };
    let oldMismatches = 0;
    let checked = 0;
    for (let i = -6000; i <= 15000; i++) {
      const b = i / 1000;
      const raw = toDisplayRaw(b);
      const d = toDisplayStored(b); // what the build stores
      for (const state of STATES) {
        const step = displayStep(state);
        const shown = displayForState(d, state);
        const text = formatDisplay(d, state);
        // 1. The badge prints exactly displayForState(d, state).
        if (badgeNumber(text) !== shown) fail(`badge b=${b} ${state}: ${text} vs ${shown}`);
        // 2. The equivalent the build stores (from displayForState) is the one for the printed number.
        for (const t of tabs) {
          if (positionEquivalent(badgeNumber(text), t) !== positionEquivalent(shown, t)) {
            fail(`equiv b=${b} ${state} ${t.contest}`);
          }
        }
        // 3. One rounding: equal to rounding the unrounded D, except within the 3-decimal storage
        //    window around an exact tie (|raw − tie| < 0.0005), where the stored value decides.
        const q = raw / step;
        const distToTie = Math.abs(q - Math.floor(q) - 0.5) * step;
        if (distToTie > 0.0005 + 1e-9) {
          if (shown !== roundDisplay(raw, step)) fail(`single rounding b=${b} ${state}: ${shown}`);
          checked++;
        }
        if (Math.abs(shown - raw) > step / 2 + 0.0005 + 1e-9) fail(`distance b=${b} ${state}`);
        if (state !== 'solid' && oldBadge(b, state) !== roundDisplay(raw, step)) oldMismatches++;
      }
    }
    expect(failures).toEqual([]);
    expect(checked).toBeGreaterThan(60_000);
    // The old double-rounding pipeline disagreed with single rounding on thousands of these points.
    expect(oldMismatches).toBeGreaterThan(4_000);
  }, 30_000);
});

describe('non-finite and out-of-range values (GRD-A-16)', () => {
  it('throws on a non-finite b or D instead of printing NaN', () => {
    expect(() => toDisplayRaw(Number.NaN)).toThrow(RangeError);
    expect(() => toDisplayRaw(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => toDisplay(Number.NaN)).toThrow(RangeError);
    expect(() => roundDisplay(Number.NaN, 0.5)).toThrow(RangeError);
    expect(() => roundDisplay(1, 0)).toThrow(RangeError);
    expect(() => displayForState(Number.NaN, 'solid')).toThrow(RangeError);
  });

  it('formats a non-finite D as a dash and gives it no equivalent', () => {
    expect(formatDisplay(Number.NaN, 'rough')).toBe('≈ –');
    expect(formatDisplay(Number.NaN, 'solid')).toBe('–');
    const t = priorEquivalents().find((x) => x.contest === 'amc10');
    expect(t && positionEquivalent(Number.NaN, t)).toBe('');
  });

  it('clamps finite out-of-range D to [0, 10]', () => {
    expect(displayForState(-3, 'rough')).toBe(0);
    expect(displayForState(12.3, 'solid')).toBe(10);
    expect(formatDisplay(11, 'early')).toBe('10.0');
  });
});

describe('state detail text (GRD-A-21)', () => {
  it('names only the evidence that was used', () => {
    expect(stateDetail('rough')).toBe('Based only on where it sits in the exam.');
    expect(stateDetail('early')).toBe('Based on some real attempts; may move.');
    expect(stateDetail('solid')).toBe('Based on lots of attempts.');
    expect(stateDetail('solid', { nClean: 214 })).toBe('Based on lots of attempts.');
    expect(stateDetail('solid', { officialData: true, nClean: 214 })).toBe(
      'Based on lots of attempts and official MAA data.',
    );
    expect(stateDetail('solid', { officialData: true, nClean: 3 })).toBe('Based on official MAA data.');
    expect(stateDetail('solid', { officialData: true })).toBe('Based on official MAA data.');
  });
});
