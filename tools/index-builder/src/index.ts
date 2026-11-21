// Bank index writer (§10.4, CONTRACTS "Build outputs"): one JSON file per contest family of tuples
// [problem_idx, year, variantCode, number, topicMask, techMask, dMilli, stateCode, flags], written to
// apps/web/public/idx/v<hash>/<family>.json. The hash covers every family file, so a new index
// gets a new immutable URL.

import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Contest families plus `orig` (Tier O). M2 appends the proof olympiads (append-only list). */
export const FAMILIES = [
  'amc8',
  'amc10',
  'amc12',
  'aime',
  'orig',
  'usamo',
  'usajmo',
  'imo',
  'ahsme',
  'ajhsme',
  'hmmt',
  'pumac',
  'smt',
  'bmt',
  'cmimc',
  'cmm',
  'cmwmc',
  'dmm',
  'mmaths',
  'gim',
] as const;
export type Family = (typeof FAMILIES)[number];

export const VARIANT_CODE: Readonly<Record<string, number>> = {
  '': 0,
  a: 1,
  b: 2,
  fa: 3,
  fb: 4,
  i: 5,
  ii: 6,
  /** Synthetic fixture exams (M2, e.g. amc10-1999z). */
  z: 7,
  /** 2002 AMC 10P / 12P. */
  p: 8,
};

/** Flag bits in the last tuple slot. */
export const FLAG = {
  hasDiagram: 1,
  placeholderKey: 2,
  onScreen: 4,
  solutionLinks: 8,
  /** M2: the problem has a published Tier C record (full statement text on /p/<id>). */
  hasText: 16,
} as const;

export type IndexTuple = [
  problemIdx: number,
  year: number,
  variantCode: number,
  number: number,
  topicMask: number,
  techMask: number,
  dMilli: number,
  stateCode: number,
  flags: number,
];

export interface IndexItem {
  family: Family;
  problemIdx: number;
  year: number;
  variant: string;
  number: number;
  topics: readonly string[];
  techniques: readonly string[];
  /** Stored difficulty D (0–10, unrounded, 3 decimals: difficulty.d in problems.json). */
  d: number;
  stateCode: number;
  flags: number;
}

/** Bit mask over an append-only tag list (bit i = list position i; at most 31 tags). */
export function maskOf(tags: readonly string[], vocabulary: readonly string[]): number {
  let m = 0;
  for (const t of tags) {
    const bit = vocabulary.indexOf(t);
    if (bit < 0) throw new Error(`tag ${t} is not in the taxonomy`);
    if (bit > 30) throw new Error(`tag ${t} has bit ${bit}; masks hold 31 bits`);
    m |= 1 << bit;
  }
  return m;
}

export function toTuple(
  item: IndexItem,
  topics: readonly string[],
  techniques: readonly string[],
): IndexTuple {
  const variantCode = VARIANT_CODE[item.variant];
  if (variantCode === undefined) throw new Error(`unknown variant ${item.variant}`);
  return [
    item.problemIdx,
    item.year,
    variantCode,
    item.number,
    maskOf(item.topics, topics),
    maskOf(item.techniques, techniques),
    // dMilli = the stored 3-decimal D in thousandths (CONTRACTS round-B rule 1, GRD-B-03). The
    // bank decodes dMilli / 1000 and rounds once with displayForState, like the problem page.
    Math.round(item.d * 1000),
    item.stateCode,
    item.flags,
  ];
}

export interface WrittenIndex {
  version: string;
  dir: string;
  files: Record<Family, { path: string; bytes: number; rows: number }>;
}

/** Builds the family files in memory: tuples sorted by problem_idx. */
export function buildFamilies(
  items: readonly IndexItem[],
  topics: readonly string[],
  techniques: readonly string[],
): Record<Family, IndexTuple[]> {
  const out = Object.fromEntries(FAMILIES.map((f) => [f, [] as IndexTuple[]])) as Record<
    Family,
    IndexTuple[]
  >;
  for (const it of items) out[it.family].push(toTuple(it, topics, techniques));
  for (const f of FAMILIES) out[f].sort((a, b) => a[0] - b[0]);
  return out;
}

export function indexVersion(families: Record<Family, IndexTuple[]>): string {
  const h = createHash('sha256');
  for (const f of FAMILIES) h.update(`${f}:${JSON.stringify(families[f])}\n`);
  return `v${h.digest('hex').slice(0, 10)}`;
}

/** Writes `<publicDir>/idx/v<hash>/<family>.json`, removing older index versions. */
export function writeBankIndex(
  publicDir: string,
  items: readonly IndexItem[],
  topics: readonly string[],
  techniques: readonly string[],
): WrittenIndex {
  const families = buildFamilies(items, topics, techniques);
  const version = indexVersion(families);
  const root = join(publicDir, 'idx');
  rmSync(root, { recursive: true, force: true });
  const dir = join(root, version);
  mkdirSync(dir, { recursive: true });
  const files = {} as WrittenIndex['files'];
  for (const f of FAMILIES) {
    const body = `${JSON.stringify(families[f])}\n`;
    const path = join(dir, `${f}.json`);
    writeFileSync(path, body);
    files[f] = { path, bytes: Buffer.byteLength(body), rows: families[f].length };
  }
  return { version, dir, files };
}
