/**
 * Binary layouts of `probs_blob` and `review_blob` (§12.2). Integers are little-endian
 * (§12.2 does not fix the byte order; see docs/m1/deviations-local.md).
 */

export const PROB_FLAGS = {
  attempted: 1 << 0,
  solved: 1 << 1,
  solved_with_help: 1 << 2,
  missed_last: 1 << 3,
  revealed: 1 << 4,
  bookmarked: 1 << 5,
  saw_answer_first: 1 << 6,
  in_review: 1 << 7,
} as const;

export interface ProbRecord {
  idx: number;
  flags: number;
  last_seen_day: number;
}

export interface ReviewRecord {
  idx: number;
  /** 1–4, 5 = retired. */
  box: number;
  due_day: number;
  reason: number;
}

function u16(n: number, what: string): number {
  if (!Number.isInteger(n) || n < 0 || n > 0xffff) throw new RangeError(`${what} out of u16 range: ${n}`);
  return n;
}
function u8(n: number, what: string): number {
  if (!Number.isInteger(n) || n < 0 || n > 0xff) throw new RangeError(`${what} out of u8 range: ${n}`);
  return n;
}

/** Encodes sparse problem records, sorted by `problem_idx` (duplicates rejected). */
export function encodeProbs(records: readonly ProbRecord[]): Uint8Array {
  const sorted = [...records].sort((a, b) => a.idx - b.idx);
  const out = new Uint8Array(sorted.length * 5);
  const dv = new DataView(out.buffer);
  sorted.forEach((r, i) => {
    if (i > 0 && sorted[i - 1]?.idx === r.idx) throw new Error(`duplicate problem_idx ${r.idx}`);
    dv.setUint16(i * 5, u16(r.idx, 'idx'), true);
    dv.setUint8(i * 5 + 2, u8(r.flags, 'flags'));
    dv.setUint16(i * 5 + 3, u16(r.last_seen_day, 'last_seen_day'), true);
  });
  return out;
}

/** Throws unless each idx is strictly greater than the previous one (sorted, no duplicates, §12.2). */
function assertAscending(prev: number | undefined, idx: number, what: string): void {
  if (prev !== undefined && idx <= prev) {
    throw new Error(`${what} is not sorted by problem_idx (idx ${idx} after ${prev})`);
  }
}

/** Decodes and validates `probs_blob`: length a multiple of 5, idx strictly ascending. */
export function decodeProbs(blob: Uint8Array): ProbRecord[] {
  if (blob.length % 5 !== 0) throw new Error('probs_blob length is not a multiple of 5');
  const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  const out: ProbRecord[] = [];
  for (let o = 0; o < blob.length; o += 5) {
    const idx = dv.getUint16(o, true);
    assertAscending(out[out.length - 1]?.idx, idx, 'probs_blob');
    out.push({ idx, flags: dv.getUint8(o + 2), last_seen_day: dv.getUint16(o + 3, true) });
  }
  return out;
}

/** Encodes review records sorted by `problem_idx` (duplicates rejected, box 1–5). */
export function encodeReview(records: readonly ReviewRecord[]): Uint8Array {
  const sorted = [...records].sort((a, b) => a.idx - b.idx);
  const out = new Uint8Array(sorted.length * 6);
  const dv = new DataView(out.buffer);
  sorted.forEach((r, i) => {
    if (i > 0 && sorted[i - 1]?.idx === r.idx) throw new Error(`duplicate problem_idx ${r.idx}`);
    if (!Number.isInteger(r.box) || r.box < 1 || r.box > 5) throw new RangeError(`box must be 1–5: ${r.box}`);
    dv.setUint16(i * 6, u16(r.idx, 'idx'), true);
    dv.setUint8(i * 6 + 2, u8(r.box, 'box'));
    dv.setUint16(i * 6 + 3, u16(r.due_day, 'due_day'), true);
    dv.setUint8(i * 6 + 5, u8(r.reason, 'reason'));
  });
  return out;
}

/** Decodes and validates `review_blob`: length a multiple of 6, idx strictly ascending, box 1–5. */
export function decodeReview(blob: Uint8Array): ReviewRecord[] {
  if (blob.length % 6 !== 0) throw new Error('review_blob length is not a multiple of 6');
  const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  const out: ReviewRecord[] = [];
  for (let o = 0; o < blob.length; o += 6) {
    const idx = dv.getUint16(o, true);
    assertAscending(out[out.length - 1]?.idx, idx, 'review_blob');
    const box = dv.getUint8(o + 2);
    if (box < 1 || box > 5) throw new RangeError(`review_blob box must be 1–5 (idx ${idx} has ${box})`);
    out.push({ idx, box, due_day: dv.getUint16(o + 3, true), reason: dv.getUint8(o + 5) });
  }
  return out;
}
