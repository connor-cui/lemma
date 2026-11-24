// A problem's text out of its own static page (/p/<id>), fetched as HTML and read with DOMParser, so
// an island shows exactly the build's statement, figures and choices without them in its own JSON.
// Used by the shuffler and the diagnostic (its questions and its mistake review).
import type { AnswerKind } from './formats';

export interface Loaded {
  id: string;
  statement: string | null;
  inputs: string | null;
  attribution: string | null;
  /** The page couldn't be fetched (offline and never cached). */
  missing: boolean;
  /** The source page's problem section, from the attribution link (Tier C `source_url`). */
  source?: string | null;
  /** The answer input the problem's own page uses (its record's format wins over the exam's). */
  kind?: AnswerKind;
  /** The page marks a written solution behind /api/solution (data-solution). */
  hasSolution?: boolean;
}

/** Reads the statement, the answer controls and the attribution out of a /p page. */
export function liftProblemPage(html: string, id: string): Loaded {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const st = doc.querySelector('.problem-main .statement');
  const inputs = doc.querySelector('fieldset.answer-inputs');
  const attr = doc.querySelector('.problem-after .attribution');
  const source = attr?.querySelector<HTMLAnchorElement>('a[href^="http"]')?.getAttribute('href') ?? null;
  const kind: AnswerKind | undefined = doc.querySelector('[data-testid="proof-panel"]')
    ? 'proof'
    : doc.querySelector('[data-testid="free-answer"]')
      ? 'free'
      : inputs?.querySelector('input[type="radio"]')
        ? 'mc5'
        : inputs
          ? 'int'
          : undefined;
  return {
    source,
    kind,
    hasSolution: doc.querySelector('.problem-layout[data-solution]') !== null,
    id,
    statement: st?.outerHTML ?? null,
    inputs: inputs?.outerHTML ?? null,
    attribution: attr?.outerHTML ?? null,
    missing: st === null,
  };
}

/** A problem's own page (a duplicate follows its redirect); `missing` when it can't be fetched. */
export async function fetchProblemPage(id: string): Promise<Loaded> {
  try {
    const res = await fetch(`/p/${encodeURIComponent(id)}`, { headers: { accept: 'text/html' } });
    if (!res.ok) throw new Error(String(res.status));
    return liftProblemPage(await res.text(), id);
  } catch {
    return { id, statement: null, inputs: null, attribution: null, missing: true };
  }
}
