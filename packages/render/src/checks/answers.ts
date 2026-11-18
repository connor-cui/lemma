// Answer checks: C09 answer format, C10 answer not leaked, C11 key grade and double entry.

import { flatField, flatPlain } from '../flat';
import { svgHiddenText } from '../svg';
import type { CheckRecord, CheckResult, TierBRecord, TierORecord } from './types';
import { result, summarize } from './util';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const INT_RE = /^(0|[1-9]\d{0,2})$/;

export function validAnswer(format: 'mc5' | 'int_0_999', a: string): boolean {
  return format === 'mc5' ? (LETTERS as readonly string[]).includes(a) : INT_RE.test(a) && Number(a) <= 999;
}

/** C09: answer format valid (§6.9). */
export function c09(rec: CheckRecord): CheckResult {
  const problems: string[] = [];
  if (rec.kind === 'tier_o') {
    const p = rec.problem;
    if (p.format === 'mc5') {
      const labels = (p.choices ?? []).map((c) => c.label);
      if (labels.length !== 5 || labels.some((l, i) => l !== LETTERS[i])) {
        problems.push(`mc5 needs exactly 5 choices labelled A–E in order (got [${labels.join(', ')}])`);
      }
      if (!validAnswer('mc5', p.answer)) problems.push(`answer ${JSON.stringify(p.answer)} is not A–E`);
      for (const a of p.accepted_alt)
        if (!validAnswer('mc5', a)) problems.push(`accepted_alt ${a} is not A–E`);
    } else {
      if (p.choices !== null) problems.push('int_0_999 problems have no choices');
      if (!validAnswer('int_0_999', p.answer))
        problems.push(`answer ${JSON.stringify(p.answer)} is not an integer 0–999 (no leading zeros)`);
      for (const a of p.accepted_alt)
        if (!validAnswer('int_0_999', a)) problems.push(`accepted_alt ${a} is not 0–999`);
    }
  } else {
    const { exam, key } = rec;
    if (key) {
      key.entries.forEach((e, k) => {
        if (e.answers.length !== exam.n_problems) {
          problems.push(`entry ${k + 1}: ${e.answers.length} answers for ${exam.n_problems} problems`);
        }
        e.answers.forEach((a, i) => {
          if (!validAnswer(exam.answer_format, a))
            problems.push(
              `entry ${k + 1} #${i + 1}: ${JSON.stringify(a)} is not valid ${exam.answer_format}`,
            );
        });
      });
    }
  }
  return problems.length === 0
    ? result(rec, 'C09', 'pass', 'answer format valid')
    : result(rec, 'C09', 'fail', summarize(problems));
}

/**
 * Forms an answer value takes as a student would read it (for leak scanning; REN-B-02). The
 * correct choice is flattened from its rendered MathML, so `\dfrac{17}{24}` and `\frac{17}{24}`
 * both read `17/24`, and `3\sqrt2` and `3\sqrt{2}` both read `3sqrt2`.
 */
function answerForms(rec: TierORecord): { forms: string[]; numeric: string | null; nonTrivial: boolean } {
  const p = rec.problem;
  if (p.format === 'int_0_999')
    return { forms: [p.answer], numeric: p.answer, nonTrivial: p.answer.length >= 3 };
  const choice = (p.choices ?? []).find((c) => c.label === p.answer);
  if (!choice) return { forms: [], numeric: null, nonTrivial: false };
  const flat = flatField(choice.src).replace(/\s+/g, '');
  const numeric = /^-?\d+(\.\d+)?$/.test(flat) ? flat : null;
  const nonTrivial =
    numeric === null ? /[\p{L}^_/+*\-√]/u.test(flat) && flat.length > 1 : flat.replace('-', '').length >= 3;
  return { forms: flat.length > 0 ? [flat] : [], numeric, nonTrivial };
}

function containsNumber(text: string, n: string): boolean {
  const re = new RegExp(`(?<![\\d.])0*${n.replace(/^0+(?=\d)/, '').replace('.', '\\.')}(?![\\d])`);
  return re.test(text);
}

/** Commands that box a value: a visual "this one" cue anywhere in the statement or a choice (REN-A-02). */
const BOXED = /\\(boxed|fbox|framebox|colorbox|fcolorbox)(?![A-Za-z])/;

/**
 * Emphasis commands (REN-B-03). Harmless when every choice uses them alike; a highlight when they
 * single out some choices (`\underline{3}` on the key, `\cancel` on every other choice).
 */
const EMPHASIS =
  /\\(underline|underbar|uline|cancel|bcancel|xcancel|sout|mathbf|boldsymbol|bm|pmb|textbf|bf|bfseries|emph|color|textcolor|large|Large|LARGE|huge|Huge|small|tiny|scriptsize|footnotesize)(?![A-Za-z])/g;

/**
 * C10: answer not leaked into alt text, long descriptions or a published SVG's own
 * <title>/<desc>/<metadata> (any answer), or the statement (≥ 3 digits or non-trivial
 * expressions). Comparisons use the rendered form (REN-B-02): math is flattened from its MathML,
 * text is NFKC-normalized with invisible characters removed. No public field (statement or choice)
 * may box anything, and no emphasis may single out some choices (REN-A-02, REN-B-03).
 */
export function c10(rec: TierORecord): CheckResult {
  const problems: string[] = [];
  const { forms, numeric, nonTrivial } = answerForms(rec);
  const leaksIn = (flat: string): boolean => {
    const compact = flat.replace(/\s+/g, '');
    return numeric !== null ? containsNumber(flat, numeric) : forms.some((f) => compact.includes(f));
  };
  const leaks = (t: string): boolean => leaksIn(flatPlain(t));
  for (const d of rec.problem.diagrams) {
    if (d.alt_gives_away_answer) problems.push(`diagram ${d.n}: marked alt_gives_away_answer`);
    if ([d.alt, ...d.long_desc].some(leaks))
      problems.push(`diagram ${d.n}: alt text or long description contains the answer`);
  }
  for (const d of rec.diagrams) {
    // Solution diagrams are never published; every other SVG is public at /d/<sha>.svg (DIA-A-12).
    if (d.meta.role.startsWith('solution_') || !d.display.bytes || d.meta.mime !== 'image/svg+xml') continue;
    const meta = svgHiddenText(new TextDecoder().decode(d.display.bytes));
    if (meta.some(leaks))
      problems.push(`diagram ${d.meta.n}: SVG <title>/<desc>/<metadata> contains the answer`);
  }
  for (const f of rec.fields) {
    if (f.kind !== 'statement' && f.kind !== 'choice') continue;
    const m = BOXED.exec(f.processed);
    if (m) problems.push(`${f.name} contains ${m[0]} (a boxed or highlighted value points at an answer)`);
  }
  const choices = rec.fields.filter((f) => f.kind === 'choice' && f.processed.trim().length > 0);
  if (choices.length > 1) {
    const used = choices.map((f) => new Set([...f.processed.matchAll(EMPHASIS)].map((m) => m[0])));
    const all = new Set(used.flatMap((u) => [...u]));
    for (const cmd of [...all].sort()) {
      const having = choices.filter((_, i) => used[i]?.has(cmd)).map((f) => f.name.replace('choice_', ''));
      if (having.length < choices.length)
        problems.push(
          `${cmd} is used by choice ${having.join(', ')} only (emphasis that singles out choices points at an answer)`,
        );
    }
  }
  const stmt = rec.fields.find((f) => f.name === 'statement');
  if (stmt && nonTrivial && leaksIn(flatField(stmt.processed)))
    problems.push('statement contains the answer');
  return problems.length === 0
    ? result(rec, 'C10', 'pass', 'answer not leaked')
    : result(rec, 'C10', 'fail', summarize(problems));
}

const OFFICIAL_GRADES = new Set(['official_double', 'official_booklet', 'official_key_page']);

/** C11: key at an allowed grade with agreeing double entry (Tier B); blind solve agrees (Tier O). */
export function c11(rec: CheckRecord): CheckResult {
  if (rec.kind === 'tier_o') return c11TierO(rec);
  return c11TierB(rec);
}

function c11TierO(rec: TierORecord): CheckResult {
  const b = rec.problem.blind_solve;
  if (!b)
    return result(
      rec,
      'C11',
      'warn',
      'no blind solve recorded (§5.4 requires a second solver before release)',
    );
  if (b.answer !== rec.problem.answer) {
    return result(
      rec,
      'C11',
      'fail',
      `blind solve by ${b.solver} (${b.answer}) disagrees with the key (${rec.problem.answer})`,
    );
  }
  return result(rec, 'C11', 'pass', `blind solve by ${b.solver} agrees`);
}

function c11TierB(rec: TierBRecord): CheckResult {
  const { key, exam } = rec;
  if (!key) return result(rec, 'C11', 'fail', 'no answer key');
  const problems: string[] = [];
  if (key.exam_id !== exam.exam_id) problems.push(`key is for ${key.exam_id}`);
  if (key.grade === 'placeholder') {
    if (!rec.fixtureMode) problems.push('placeholder key outside fixtures/');
  } else if (!OFFICIAL_GRADES.has(key.grade) && key.grade !== 'secondary_agreed') {
    problems.push(`grade ${key.grade} not allowed`);
  }
  if (key.entries.length !== 2)
    problems.push(`double entry needs exactly 2 entries (got ${key.entries.length})`);
  if (OFFICIAL_GRADES.has(key.grade)) {
    for (const [i, e] of key.entries.entries())
      if (!e.booklet_sha256) problems.push(`entry ${i + 1}: no booklet_sha256`);
  }
  const [a, b] = key.entries;
  if (a && b) {
    if (a.entered_by === b.entered_by && key.grade !== 'placeholder')
      problems.push('both entries by the same person');
    const n = Math.max(a.answers.length, b.answers.length);
    const diff: number[] = [];
    for (let i = 0; i < n; i++) if (a.answers[i] !== b.answers[i]) diff.push(i + 1);
    if (diff.length > 0) problems.push(`entries disagree on #${diff.join(', #')}`);
  }
  return problems.length === 0
    ? result(rec, 'C11', 'pass', `key grade ${key.grade}; double entry agrees`)
    : result(rec, 'C11', 'fail', summarize(problems));
}
