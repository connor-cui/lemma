// Plain-words summaries of an import plan (Settings → Move your progress, UI-B-01). Pure, so it is
// unit-tested. It reads `ImportSummary` from @trainer/local loosely: the merge rules are being tightened
// (CONTRACTS round-B rule 2) and newer fields (`kept_alongside`, `attempts_over_cap`) are optional here.

interface StoreCounts {
  added?: number;
  updated?: number;
  kept_local?: number;
  unchanged?: number;
  removed?: number;
  kept_alongside?: number;
  rejected?: number;
}

export interface SummaryLike {
  state?: string;
  attempts?: StoreCounts;
  sheets?: StoreCounts;
  settings?: StoreCounts;
  notes?: StoreCounts;
  bookmarks?: StoreCounts;
  library?: StoreCounts;
  attempts_over_cap?: number;
  conflicts?: number;
  /**
   * Of the incoming settings: diagnostics this device doesn't have yet (`diag:res:` keys), and other
   * diagnostic records (a test in progress, review progress) that shouldn't read as "other saved items"
   * (DQ-12). Set by lib/transfer.ts from the incoming data.
   */
  diagnostics?: number;
  diag_other?: number;
}

const n = (v: number | undefined) => v ?? 0;
const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

/** What applying would bring in, e.g. "12 answers, 1 graded exam and your ratings". */
export function incomingText(s: SummaryLike): string {
  const parts: string[] = [];
  const answers = n(s.attempts?.added);
  if (answers > 0) parts.push(plural(answers, 'answer', 'answers'));
  const sheets = n(s.sheets?.added) + n(s.sheets?.updated) + n(s.sheets?.kept_alongside);
  if (sheets > 0) parts.push(plural(sheets, 'graded exam', 'graded exams'));
  const diags = n(s.diagnostics);
  if (diags > 0) parts.push(plural(diags, 'diagnostic', 'diagnostics'));
  const otherSettings =
    n(s.settings?.added) +
    n(s.settings?.updated) +
    n(s.settings?.kept_alongside) -
    sheets -
    diags -
    n(s.diag_other);
  const other =
    Math.max(0, otherSettings) +
    n(s.notes?.added) +
    n(s.notes?.updated) +
    n(s.bookmarks?.added) +
    n(s.library?.added) +
    n(s.library?.updated);
  if (other > 0) parts.push(plural(other, 'other saved item', 'other saved items'));
  if (s.state === 'add' || s.state === 'replace_older_local') parts.push('your ratings');
  if (parts.length === 0) return 'Nothing new: this device already has everything in it.';
  const last = parts.pop();
  return `It brings ${parts.length ? `${parts.join(', ')} and ${last}` : last}. Nothing on this device is deleted.`;
}

/** Why applying would be refused without "anyway", or null when it can go ahead. */
export function conflictText(s: SummaryLike): string | null {
  if (n(s.conflicts) === 0) return null;
  const why: string[] = [];
  if (s.state === 'incoming_older') {
    why.push('Its ratings are older than the ones on this device, so they would replace newer progress.');
  }
  const over = n(s.attempts_over_cap);
  if (over > 0) {
    why.push(
      `Together there are more saved answers than the device keeps, so ${plural(over, 'old answer', 'old answers')} would be dropped.`,
    );
  }
  if (why.length === 0) {
    why.push(`${plural(n(s.conflicts), 'newer item', 'newer items')} on this device would be overwritten.`);
  }
  return why.join(' ');
}
