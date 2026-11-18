// Seeded PRNG and deterministic softmax selection (§8.5.2, §8.5.4) [R1-23].
// Only integer ops (Math.imul, shifts, xor), correctly rounded float ops and the deterministic exp
// are used, so V8, JavaScriptCore and SpiderMonkey make identical picks (AT-M1-13).

import { SCORE_QUANTUM, SOFTMAX_TEMPERATURE } from './config/defaults';
import { exp } from './math/exp';

const TWO_32 = 4294967296;

/** mulberry32: a small 32-bit PRNG. Returns a generator of uint32 values. */
export function mulberry32U32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** mulberry32 as floats in [0, 1): uint32 / 2^32, which is exact. */
export function mulberry32(seed: number): () => number {
  const next = mulberry32U32(seed);
  return () => next() / TWO_32;
}

/** Convenience wrapper with integer helpers. */
export interface Rng {
  nextU32(): number;
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [0, n). */
  nextInt(n: number): number;
}

export function createRng(seed: number): Rng {
  const u32 = mulberry32U32(seed);
  return {
    nextU32: u32,
    next: () => u32() / TWO_32,
    nextInt: (n) => Math.floor((u32() / TWO_32) * n),
  };
}

/** 32-bit finalizer (murmur3 fmix32): spreads every input bit over the output. */
function fmix32(h: number): number {
  let x = h >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

/** Derive a child seed from a parent seed and integer parts, e.g. (sessionSeed, serveIndex) (§8.5.2). */
export function deriveSeed(seed: number, ...parts: number[]): number {
  let h = fmix32((seed >>> 0) ^ 0x9e3779b9);
  for (const p of parts) h = fmix32((h ^ (p >>> 0)) + 0x9e3779b9);
  return h;
}

/** FNV-1a 32-bit hash of a string's UTF-16 code units; use to seed from an id. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Quantize a score to SCORE_QUANTUM (1e-6) so tiny float differences upstream cannot change a pick (§8.5.4). */
export function quantizeScore(x: number): number {
  return Math.round(x / SCORE_QUANTUM) * SCORE_QUANTUM;
}

/** Softmax probabilities of quantized scores at temperature T, summed in index order. */
export function softmaxProbs(scores: readonly number[], temperature = SOFTMAX_TEMPERATURE): number[] {
  if (scores.length === 0) return [];
  const q = scores.map(quantizeScore);
  let max = Number.NEGATIVE_INFINITY;
  for (const v of q) if (v > max) max = v;
  const e = q.map((v) => exp((v - max) / temperature));
  let sum = 0;
  for (const v of e) sum += v;
  return e.map((v) => v / sum);
}

/**
 * Pick an index by softmax over `weights` (scores/logits, not probabilities) with a seeded draw.
 * Returns -1 for an empty list. Deterministic across engines.
 */
export function softmaxPick(
  weights: readonly number[],
  seed: number,
  temperature = SOFTMAX_TEMPERATURE,
): number {
  return softmaxPickWithP(weights, seed, temperature).index;
}

/** As softmaxPick, also returning the pick's probability (logged as `sel_p`, §8.5.3/§8.5.4). */
export function softmaxPickWithP(
  weights: readonly number[],
  seed: number,
  temperature = SOFTMAX_TEMPERATURE,
): { index: number; p: number } {
  if (weights.length === 0) return { index: -1, p: 0 };
  const q = weights.map(quantizeScore);
  let max = Number.NEGATIVE_INFINITY;
  for (const v of q) if (v > max) max = v;
  const e = q.map((v) => exp((v - max) / temperature));
  let sum = 0;
  for (const v of e) sum += v;
  const u = (mulberry32U32(seed)() / TWO_32) * sum;
  let cum = 0;
  for (let i = 0; i < e.length; i++) {
    const ei = e[i] ?? 0;
    cum += ei;
    if (u < cum) return { index: i, p: ei / sum };
  }
  // Only reachable through rounding at the very top of the range: take the last positive weight.
  for (let i = e.length - 1; i >= 0; i--) {
    const ei = e[i] ?? 0;
    if (ei > 0) return { index: i, p: ei / sum };
  }
  return { index: e.length - 1, p: 0 };
}

/**
 * Softmax over the top K scores (§8.5.2: top 50, T = 1.0). Ties in score are broken by lower index,
 * so the candidate order is deterministic. Returns the index into the original `scores`.
 */
export function softmaxPickTopK(
  scores: readonly number[],
  seed: number,
  k: number,
  temperature = SOFTMAX_TEMPERATURE,
): { index: number; p: number } {
  // One pass with a small sorted buffer (k is ~50, candidates ~7k): O(n·k) worst case but almost
  // always O(n), versus sorting every candidate. Order: higher quantized score first, ties to the
  // lower index. Indices arrive ascending, so an equal score never displaces a buffered entry.
  const cap = Math.max(0, k);
  const order: { s: number; i: number }[] = [];
  for (let i = 0; i < scores.length && cap > 0; i++) {
    const s = quantizeScore(scores[i] as number);
    if (order.length === cap && s <= (order[cap - 1] as { s: number }).s) continue;
    const entry = { s, i };
    if (order.length < cap) order.push(entry);
    else order[cap - 1] = entry;
    for (let j = order.length - 1; j > 0 && (order[j - 1] as { s: number }).s < s; j--) {
      order[j] = order[j - 1] as { s: number; i: number };
      order[j - 1] = entry;
    }
  }
  const pick = softmaxPickWithP(
    order.map((o) => o.s),
    seed,
    temperature,
  );
  const chosen = order[pick.index];
  return chosen ? { index: chosen.i, p: pick.p } : { index: -1, p: 0 };
}

/** One golden case: [seed, weights, pick]. */
export type GoldenSoftmaxCase = [seed: number, weights: number[], pick: number];

/**
 * Deterministic golden cases for cross-engine checks (AT-M1-13). Weights are integer multiples of
 * 1e-6 in [-8, 4] (1–60 of them), built from a seeded PRNG, so the inputs are reproducible
 * everywhere and the picks can be compared with the committed JSON or between engines.
 */
export function goldenSoftmaxVectors(n: number, baseSeed = 0x5eed1234): GoldenSoftmaxCase[] {
  const out: GoldenSoftmaxCase[] = [];
  for (let c = 0; c < n; c++) {
    const caseSeed = deriveSeed(baseSeed, c);
    const gen = createRng(caseSeed);
    const len = 1 + gen.nextInt(60);
    const weights: number[] = [];
    for (let j = 0; j < len; j++) weights.push((gen.nextInt(12_000_001) - 8_000_000) / 1_000_000);
    const pickSeed = deriveSeed(caseSeed, 1);
    out.push([pickSeed, weights, softmaxPick(weights, pickSeed)]);
  }
  return out;
}

/** FNV-1a digest of a list of picks, to compare engines without shipping the whole list. */
export function digestPicks(picks: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const p of picks) {
    h ^= p & 0xff;
    h = Math.imul(h, 0x01000193);
    h ^= (p >>> 8) & 0xff;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
