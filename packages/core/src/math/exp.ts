// Deterministic exp (§8.5.4) [R1-23]. Math.exp is "implementation-approximated" in ECMAScript, so
// V8, JavaScriptCore and SpiderMonkey may differ in the last bit. This version uses only operations
// IEEE 754 requires to be correctly rounded (+ − × ÷), Math.round (exact) and bit-level construction
// of constants, so every engine returns the same double.
//
// Method: Cody–Waite range reduction x = k·ln2 + r with |r| ≤ ln2/2, a fixed degree-13 Taylor
// polynomial for e^r evaluated by Horner's rule in a fixed order, then exact scaling by 2^k.
// Accuracy is a few ulps, which is ample; bit-identical results across engines are the point.

const view = new DataView(new ArrayBuffer(8));

/** Build a double from its big-endian high and low 32-bit words (exact, engine-independent). */
function fromBits(hi: number, lo: number): number {
  view.setUint32(0, hi >>> 0, false);
  view.setUint32(4, lo >>> 0, false);
  return view.getFloat64(0, false);
}

/** 2^k for an integer k in [-1022, 1023], built from exponent bits (exact). */
function pow2(k: number): number {
  return fromBits((k + 1023) << 20, 0);
}

// fdlibm constants, built from bits so no decimal-literal parsing is involved.
const LN2_HI = fromBits(0x3fe62e42, 0xfee00000); // high part of ln 2 (low 21 bits zero: k·LN2_HI exact)
const LN2_LO = fromBits(0x3dea39ef, 0x35793c76); // ln 2 − LN2_HI
const INV_LN2 = fromBits(0x3ff71547, 0x652b82fe); // 1 / ln 2

const OVERFLOW = 709.782712893384; // above this e^x is +Infinity
const UNDERFLOW = -745.1332191019411; // below this e^x rounds to 0

const DEGREE = 13;
/** Taylor coefficients 1/k!, computed by correctly rounded division in a fixed order. */
const COEF: number[] = (() => {
  const c = [1];
  for (let k = 1; k <= DEGREE; k++) c.push((c[k - 1] ?? 0) / k);
  return c;
})();

/** Deterministic e^x. Bit-identical across conforming JavaScript engines. */
export function exp(x: number): number {
  if (Number.isNaN(x)) return Number.NaN;
  if (x > OVERFLOW) return Number.POSITIVE_INFINITY;
  if (x < UNDERFLOW) return 0;
  if (x === 0) return 1;

  const k = Math.round(x * INV_LN2);
  const r = x - k * LN2_HI - k * LN2_LO;

  let p = COEF[DEGREE] ?? 0;
  for (let i = DEGREE - 1; i >= 0; i--) p = p * r + (COEF[i] ?? 0);

  if (k > 1023) return p * 2 * pow2(k - 1);
  if (k < -1022) return p * pow2(k + 54) * pow2(-54);
  return p * pow2(k);
}

/** Deterministic logistic σ(z) = 1 / (1 + e^−z), written to avoid overflow. */
export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + exp(-z));
  const e = exp(z);
  return e / (1 + e);
}
