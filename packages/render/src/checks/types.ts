// Inputs and outputs of the R1 check suite (§6.6). The import tool loads files and builds these
// records; checks are pure functions over them (C20 decodes a supplied screenshot buffer).

// Type-only import (erased at runtime): @trainer/render has no package dependency on
// @trainer/content-schema; see docs/m1/deviations-content.md.
import type { Diagram, Exam, Grant, Key, LinksConfig, Problem } from '../../../content-schema/src/schemas';
import type { TransformLogEntry } from '../normalize';

export type CheckId =
  | 'C01'
  | 'C02'
  | 'C03'
  | 'C04'
  | 'C05'
  | 'C06'
  | 'C07'
  | 'C09'
  | 'C10'
  | 'C11'
  | 'C12'
  | 'C13'
  | 'C14'
  | 'C15'
  | 'C16'
  | 'C18'
  | 'C19'
  | 'C20';

export type CheckOutcome = 'pass' | 'warn' | 'fail';

export interface CheckResult {
  record: string;
  check: CheckId;
  result: CheckOutcome;
  message: string;
  detail?: unknown;
  /** Untruncated item list when `message` was shortened; part of the ack identity (REN-B-12). */
  full?: string;
}

export interface TextField {
  /** 'statement', 'choice_A', 'hint_1', 'solution'. */
  name: string;
  kind: 'statement' | 'choice' | 'hint' | 'solution';
  /** Author source as written. */
  source: string;
  /** Processed source (normalize output, or the record's stored processed source). */
  processed: string;
  transforms: TransformLogEntry[];
  /** True when the processed source came from the record rather than from normalizeSource. */
  supplied: boolean;
}

export interface LoadedFile {
  path: string;
  bytes: Uint8Array | null;
}

export interface LoadedDiagram {
  meta: Diagram;
  display: LoadedFile;
  original: LoadedFile | null;
}

export interface LoadedScreenshot {
  meta: Problem['screenshots'][number];
  file: LoadedFile;
}

export interface TierORecord {
  kind: 'tier_o';
  id: string;
  file: string;
  problem: Problem;
  fields: TextField[];
  diagrams: LoadedDiagram[];
  screenshots: LoadedScreenshot[];
  grants: Grant[];
  /** CONTENT_DIR (or the bad-fixture dir) resolves under fixtures/: placeholder keys and `verified_by: fixture` are allowed. */
  fixtureMode: boolean;
  /** Last release's rendered-HTML hashes by record id (C15), or null when there is no baseline. */
  snapshot: Readonly<Record<string, string>> | null;
}

export interface TierBRecord {
  kind: 'tier_b';
  id: string;
  file: string;
  exam: Exam;
  key: Key | null;
  keyFile: string | null;
  grants: Grant[];
  fixtureMode: boolean;
  links: LinksConfig;
}

export type CheckRecord = TierORecord | TierBRecord;
