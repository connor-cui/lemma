// Stable, append-only problem_idx (§10.4, CONTRACTS "IDs"). Per-user blobs are keyed by it, so an
// existing mapping may never change or disappear; new problems get the next free integers.

export class IdxStabilityError extends Error {}

/** Throws if any mapping in `prev` is missing from or different in `next`, or if `next` reuses an idx. */
export function assertIdxStable(
  prev: Readonly<Record<string, number>>,
  next: Readonly<Record<string, number>>,
  source: string,
): void {
  const problems: string[] = [];
  for (const [id, idx] of Object.entries(prev)) {
    if (!(id in next)) problems.push(`${id} (idx ${idx}) was removed`);
    else if (next[id] !== idx) problems.push(`${id} moved from idx ${idx} to ${next[id]}`);
  }
  const seen = new Map<number, string>();
  for (const [id, idx] of Object.entries(next)) {
    const other = seen.get(idx);
    if (other !== undefined) problems.push(`idx ${idx} is used by both ${other} and ${id}`);
    seen.set(idx, id);
  }
  if (problems.length > 0) {
    throw new IdxStabilityError(`problem_idx is append-only; against ${source}: ${problems.join('; ')}`);
  }
}

/** Appends ids missing from `current` (in the given order), never touching existing entries. */
export function appendIds(
  current: Readonly<Record<string, number>>,
  ids: readonly string[],
): { next: Record<string, number>; added: string[] } {
  const next: Record<string, number> = { ...current };
  let max = Math.max(-1, ...Object.values(current));
  const added: string[] = [];
  for (const id of ids) {
    if (id in next) continue;
    max += 1;
    if (max > 65535) throw new IdxStabilityError('problem_idx exceeds u16 (65535)');
    next[id] = max;
    added.push(id);
  }
  return { next, added };
}
