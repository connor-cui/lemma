// Source-level checks: C01 parse, C02 strict, C03 delimiters, C04 anchors, C05 implied diagram,
// C13 unsafe markup, C16 normalization round trip.

import { FATAL_STRICT_CODES, macroMapAsMacros, utf8Bytes } from '../katex';
import {
  MAX_NEGATIVE_SPACING_EM,
  MAX_PROBLEM_BYTES,
  MAX_PROBLEM_HTML_BYTES,
  MAX_SPACING_EM,
} from '../limits';
import { canonicalField } from '../mathml-canon';
import { entityUnescape } from '../normalize';
import { renderProblem } from '../problem';
import { canonicalSvg, sanitizeSvg } from '../sanitize';
import { renderRich } from '../statement';
import { proseOf, tokenize } from '../tokenize';
import { refusedChars } from '../unicode';
import type { CheckResult, TextRecord } from './types';
import { listResult, result, summarize } from './util';

/**
 * C01: every math span parses under KaTeX (throwOnError); unknown macros are listed. Also enforces
 * the §13.1 caps: 8 KB per formula (renderMath refuses larger spans) and 64 KB per problem.
 */
export function c01(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const unknown = new Set<string>();
  const total = rec.fields.reduce((n, f) => n + utf8Bytes(f.processed), 0);
  if (total > MAX_PROBLEM_BYTES)
    problems.push(`problem source is ${total} bytes (cap ${MAX_PROBLEM_BYTES}, §13.1)`);
  let htmlBytes = 0;
  // M2 scale: a field that rendered cleanly for publication (strict 'callback' fails only on fatal
  // codes) parses under strict 'ignore' too, so that render is reused; only a field with a
  // failure is rendered again in 'ignore' mode to tell parse errors from strict codes (C02).
  const published = new Map(renderProblem(rec).fields.map((x) => [x.name, x.render]));
  for (const f of rec.fields) {
    const pub = published.get(f.name);
    const r =
      pub && pub.failures.length === 0 && pub.proseCommands.length === 0
        ? pub
        : renderRich(f.processed, { inline: f.kind === 'choice', strict: 'ignore' });
    htmlBytes += utf8Bytes(r.html);
    for (const fail of r.failures) {
      if (fail.unknownMacro) unknown.add(fail.unknownMacro);
      problems.push(`${f.name}: ${fail.message.split('\n')[0]}`);
    }
    for (const cmd of r.proseCommands) problems.push(`${f.name}: unsupported command outside math: ${cmd}`);
  }
  if (htmlBytes > MAX_PROBLEM_HTML_BYTES)
    problems.push(`rendered problem is ${htmlBytes} bytes (cap ${MAX_PROBLEM_HTML_BYTES}, §13.1)`);
  if (problems.length === 0) return result(rec, 'C01', 'pass', 'all math spans parse');
  return result(rec, 'C01', 'fail', summarize(problems), { unknown_macros: [...unknown] });
}

/**
 * C02: strict warnings; warn only if on the record's allow-list. The fatal codes (§6.2:
 * symbolNotInFont, htmlExtension) can never be allow-listed: they abort rendering, so the field
 * would publish a raw-TeX error block (REN-A-01). Nor can `commentAtEnd`: a TeX comment would ship
 * in the MathML annotation (REN-B-04; C13 also fails every comment in math).
 */
const NEVER_ALLOWED: ReadonlySet<string> = new Set([...FATAL_STRICT_CODES, 'commentAtEnd']);

export function c02(rec: TextRecord): CheckResult {
  const allowed = new Map(rec.problem.strict_allow.map((a) => [a.code, a]));
  const failing: string[] = [];
  const warned: string[] = [];
  const rendered = renderProblem(rec);
  for (const f of rendered.fields) {
    const items = [
      ...f.render.failures
        .filter((x) => x.kind === 'strict')
        .map((x) => ({ code: x.code ?? '?', tex: x.tex })),
      ...f.render.notes.map((n) => ({ code: n.code, tex: n.tex })),
    ];
    for (const it of items) {
      const line = `${f.name}: ${it.code} in ${JSON.stringify(it.tex)}`;
      if (allowed.has(it.code) && !NEVER_ALLOWED.has(it.code)) warned.push(line);
      else failing.push(line);
    }
  }
  if (failing.length > 0) return result(rec, 'C02', 'fail', summarize(failing));
  if (warned.length > 0) return listResult(rec, 'C02', 'warn', warned, 'allow-listed: ');
  return result(rec, 'C02', 'pass', 'no strict warnings');
}

/** C03: delimiter balance (fail); `$` in prose that looks like currency (warn). */
export function c03(rec: TextRecord): CheckResult {
  const fails: string[] = [];
  const warns: string[] = [];
  for (const f of rec.fields) {
    for (const issue of tokenize(f.processed).issues) {
      if (issue.kind === 'unclosed') fails.push(`${f.name}: unclosed ${issue.delim} at ${issue.pos}`);
      else if (issue.kind === 'stray_close') fails.push(`${f.name}: stray ${issue.delim} at ${issue.pos}`);
      else if (issue.kind === 'currency')
        warns.push(`${f.name}: unescaped $ at ${issue.pos} (write \\$ for money)`);
    }
    // Unbalanced braces inside math are parse errors (C01); here only \left/\right pairing outside KaTeX's view.
  }
  if (fails.length > 0) return result(rec, 'C03', 'fail', summarize(fails));
  if (warns.length > 0) return listResult(rec, 'C03', 'warn', warns);
  return result(rec, 'C03', 'pass', 'delimiters balanced');
}

/** C04: every {{diagram:n}} anchor resolves, and every attached diagram is referenced. */
export function c04(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const diagrams = rec.problem.diagrams;
  const seen = new Set<number>();
  for (const d of diagrams) {
    if (seen.has(d.n)) problems.push(`duplicate diagram n=${d.n}`);
    seen.add(d.n);
  }
  const anchorsIn = (fieldName: string) => {
    const f = rec.fields.find((x) => x.name === fieldName);
    if (!f) return [] as number[];
    const { tokens, issues } = tokenize(f.processed);
    for (const i of issues)
      if (i.kind === 'bad_anchor') problems.push(`${fieldName}: malformed anchor ${i.raw}`);
    return tokens.flatMap((t) => (t.type === 'anchor' && t.n !== null ? [t.n] : []));
  };
  const stmt = anchorsIn('statement');
  const sol = anchorsIn('solution');
  for (const f of rec.fields) {
    if (f.name === 'statement' || f.name === 'solution') continue;
    if (anchorsIn(f.name).length > 0)
      problems.push(`${f.name}: anchors are only allowed in the statement and solution`);
  }
  for (const n of stmt) {
    const d = diagrams.find((x) => x.n === n);
    if (!d) problems.push(`statement anchor {{diagram:${n}}} has no diagram`);
    else if (d.role !== 'statement')
      problems.push(`statement anchor {{diagram:${n}}} points at a ${d.role} diagram`);
  }
  for (const n of sol) {
    const d = diagrams.find((x) => x.n === n);
    if (!d) problems.push(`solution anchor {{diagram:${n}}} has no diagram`);
    else if (!d.role.startsWith('solution_'))
      problems.push(`solution anchor {{diagram:${n}}} points at a ${d.role} diagram`);
  }
  const choiceRoles = new Set(
    (rec.problem.choices ?? []).flatMap((c) => (c.diagram_role ? [c.diagram_role] : [])),
  );
  for (const d of diagrams) {
    if (d.role === 'statement' && !stmt.includes(d.n))
      problems.push(`diagram ${d.n} (statement) is never anchored`);
    if (d.role.startsWith('solution_') && !sol.includes(d.n))
      problems.push(`diagram ${d.n} (${d.role}) is never anchored`);
    if (d.role.startsWith('choice_') && !choiceRoles.has(d.role))
      problems.push(`diagram ${d.n} (${d.role}) is not used by a choice`);
  }
  // The web app renders diagram role choice_X inside choice X (CONTRACTS round-A rule 4).
  for (const c of rec.problem.choices ?? []) {
    if (c.diagram_role && c.diagram_role !== `choice_${c.label}`)
      problems.push(`choice ${c.label} references ${c.diagram_role}; it must use choice_${c.label}`);
  }
  for (const r of choiceRoles) {
    if (!diagrams.some((d) => d.role === r)) problems.push(`choice references missing diagram role ${r}`);
  }
  return problems.length === 0
    ? result(rec, 'C04', 'pass', 'anchors and diagrams match')
    : result(rec, 'C04', 'fail', summarize(problems));
}

const IMPLIED = /\b(shown|figure|figures|diagram|diagrams|pictured)\b/i;
const NEAR =
  /\b(below|above)\b(\W+\w+){0,3}?\W+\b(figure|diagram)\b|\b(figure|diagram)\b(\W+\w+){0,3}?\W+\b(below|above)\b/i;

/**
 * Phrases that use the trigger words without pointing at a picture: the verb "figure out", "it can
 * be shown that", and "figure" as a plain noun for a shape ("the resulting figure", "a convex figure",
 * "the area of figure X"). They are removed before C05 looks for an implied diagram.
 */
const NOT_A_PICTURE: readonly RegExp[] = [
  /\bfigur(?:e|es|ed|ing)\s+out\b/gi,
  /\b(?:can|could|may|might|will|must|is|are|be|been|was)\s+(?:be\s+|easily\s+)?shown\s+that\b/gi,
  /\b(?:resulting|geometric|geometrical|convex|closed|plane|new)\s+figures?\b/gi,
  /\barea\s+of\s+(?:the\s+)?figures?\b/gi,
];

/** A display formula that is itself the "figure": a table, array, grid or aligned layout. */
const DISPLAY_TABLE = /\\begin\{(?:array|tabular|matrix|[pbBvV]matrix|aligned|alignedat|gathered)\}/;

/** C05: a diagram is implied by the statement but none is attached. */
export function c05(rec: TextRecord): CheckResult {
  if (rec.problem.diagrams.length > 0) return result(rec, 'C05', 'pass', 'diagram attached');
  const stmt = rec.fields.find((f) => f.name === 'statement');
  const tokens = stmt ? tokenize(stmt.processed).tokens : [];
  let prose = proseOf(tokens);
  for (const re of NOT_A_PICTURE) prose = prose.replace(re, ' ');
  const m = IMPLIED.exec(prose) ?? NEAR.exec(prose);
  // "the table shown", "one such grid is shown below": the statement draws it as a display array.
  // Not when the prose also names a diagram, a picture, or "the figure below/above".
  if (
    m &&
    !/\b(?:diagrams?|pictured)\b/i.test(prose) &&
    !NEAR.exec(prose) &&
    tokens.some((t) => t.type === 'math' && t.display && DISPLAY_TABLE.test(t.body))
  )
    return result(rec, 'C05', 'pass', 'the statement shows its table or array as a display formula');
  if (!m) return result(rec, 'C05', 'pass', 'no diagram implied');
  const ov = rec.problem.c05_override;
  if (ov) return result(rec, 'C05', 'pass', `overridden by ${ov.by}: ${ov.note}`);
  return result(rec, 'C05', 'fail', `statement implies a diagram ("${m[0]}") but none is attached`);
}

/** Patterns for SVG markup: any `on…=` is an event attribute there. */
const SVG_UNSAFE_PATTERNS: [RegExp, string][] = [
  [/javascript:/i, 'javascript:'],
  [/<script/i, '<script'],
  [/\bon[a-z]+\s*=/i, 'event attribute (on…=)'],
  [/foreignObject/i, 'foreignObject'],
];

/**
 * Patterns for prose and TeX fields. An event attribute is only matched inside markup
 * (`<x onload=`), so English such as "If one = two halves" is not a false positive (REN-B-09);
 * prose is HTML-escaped anyway and the sanitizer comparison catches real attributes.
 */
const UNSAFE_PATTERNS: [RegExp, string][] = [
  [/javascript:/i, 'javascript:'],
  [/<script/i, '<script'],
  [/<[^>]*\son[a-z]+\s*=/i, 'event attribute (on…=)'],
  [/foreignObject/i, 'foreignObject'],
  [/\\href\b/, '\\href'],
  [/\\url\b/, '\\url'],
  [/\\includegraphics\b/, '\\includegraphics'],
  [/\\html[A-Za-z]*/, '\\html…'],
];

/**
 * Colour commands (REN-B-03). An explicit dark colour vanishes in the dark theme, `transparent` or
 * a background colour hides content in both, and colour can highlight a choice. No field may use
 * them; if colour is ever needed it must come from a reviewed palette mapped to theme tokens.
 */
const COLOUR = /\\(color|textcolor|colorbox|fcolorbox|pagecolor|definecolor)(?![A-Za-z])/g;

/**
 * Zero-width overlay and invisible-content primitives (REN-B-06): they let one glyph sit on another
 * (`5\llap{3}`) or hide a value (`\phantom{7}`). Refused in the statement and choices.
 */
const OVERLAY = /\\(llap|rlap|clap|mathllap|mathrlap|mathclap|smash|phantom|hphantom|vphantom)(?![A-Za-z])/g;

/** Unescaped `%` (a TeX comment) inside a math span (REN-B-04). */
export function texComments(tex: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < tex.length; i++) {
    if (tex[i] === '\\') {
      i += 1;
      continue;
    }
    if (tex[i] === '%') {
      const end = tex.indexOf('\n', i);
      out.push(tex.slice(i, end < 0 ? tex.length : end).slice(0, 40));
      if (end < 0) break;
      i = end;
    }
  }
  return out;
}

/** TeX units in em at KaTeX's 10 pt base size (1 em = 10 pt; 1 mu = 1/18 em; 1 ex ≈ 0.431 em). */
const EM_PER_UNIT: Readonly<Record<string, number>> = {
  em: 1,
  ex: 0.431,
  mu: 1 / 18,
  pt: 0.1,
  bp: 0.1 * (72.27 / 72),
  pc: 1.2,
  dd: 0.1 * (1238 / 1157),
  cc: 1.2 * (1238 / 1157),
  nd: 0.1 * (685 / 642),
  nc: 1.2 * (685 / 642),
  sp: 0.1 / 65536,
  px: 0.1 * (72.27 / 96),
  mm: 0.1 * (72.27 / 25.4),
  cm: 0.1 * (72.27 / 2.54),
  in: 0.1 * 72.27,
};

const UNIT = '(em|ex|mu|pt|bp|pc|dd|cc|nd|nc|sp|px|mm|cm|in)';

/** Spacing and offset commands; the first dimension after the command (and an optional `{`/`[`) is checked. */
const SPACING_DIM = new RegExp(
  `\\\\(kern|mkern|hskip|mskip|hspace\\*?|mspace|raisebox|vspace|lower|raise|moveleft|moveright)(?![A-Za-z])\\s*[{[]?\\s*([+-]?)\\s*(\\d*\\.?\\d+)\\s*${UNIT}`,
  'g',
);

/** `\rule[raise]{width}{height}`: every dimension is checked (REN-B-06). */
const RULE = /\\rule(?![A-Za-z])\s*(?:\[([^\]]*)\])?\s*(?:\{([^}]*)\})?\s*(?:\{([^}]*)\})?/g;

/** Horizontal spacing items that can form a run (REN-B-06): explicit kerns and the `\!` family. */
const HSPACE_ITEM = new RegExp(
  `\\\\(?:(kern|mkern|hskip|mskip|hspace\\*?|mspace)(?![A-Za-z])\\s*\\{?\\s*([+-]?)\\s*(\\d*\\.?\\d+)\\s*${UNIT}\\s*\\}?|(!)|(negthinspace|negmedspace|negthickspace)(?![A-Za-z]))`,
  'g',
);

const NAMED_NEG_EM: Readonly<Record<string, number>> = {
  '!': -3 / 18,
  negthinspace: -3 / 18,
  negmedspace: -4 / 18,
  negthickspace: -5 / 18,
};

function dimEm(d: string): number | null {
  const m = new RegExp(`^\\s*([+-]?)\\s*(\\d*\\.?\\d+)\\s*${UNIT}\\s*$`).exec(d);
  if (!m) return null;
  const v = Number(m[2]) * (EM_PER_UNIT[m[3] ?? 'em'] ?? 1);
  return m[1] === '-' ? -v : v;
}

function beyond(em: number): boolean {
  return Math.abs(em) > MAX_SPACING_EM || em < -MAX_NEGATIVE_SPACING_EM;
}

/**
 * Spacing dimensions that could overlay or hide content (REN-A-05, REN-B-06): any above
 * MAX_SPACING_EM in magnitude, or negative beyond MAX_NEGATIVE_SPACING_EM; every dimension of a
 * `\rule`; and a run of adjacent horizontal spacing (kerns, `\!`, …) whose sum is beyond either
 * bound. KaTeX's maxSize bounds only positive sizes.
 */
export function oversizedSpacing(tex: string): string[] {
  const out: string[] = [];
  for (const m of tex.matchAll(SPACING_DIM)) {
    const em = Number(m[3]) * (EM_PER_UNIT[m[4] ?? 'em'] ?? 1);
    const neg = m[2] === '-';
    if (em > MAX_SPACING_EM || (neg && em > MAX_NEGATIVE_SPACING_EM)) out.push(m[0].replace(/\s+/g, ''));
  }
  for (const m of tex.matchAll(RULE)) {
    const dims = [m[1], m[2], m[3]].filter((d): d is string => d !== undefined);
    if (
      dims.some((d) => {
        const em = dimEm(d);
        return em !== null && beyond(em);
      })
    )
      out.push(m[0].replace(/\s+/g, ''));
  }
  let run = 0;
  let items = 0;
  let start = -1;
  let lastEnd = -1;
  const flush = () => {
    if (items >= 2 && beyond(run)) out.push(`run of ${items} spacing commands totalling ${run.toFixed(2)}em`);
    run = 0;
    items = 0;
  };
  for (const m of tex.matchAll(HSPACE_ITEM)) {
    const at = m.index ?? 0;
    if (start < 0 || !/^\s*$/.test(tex.slice(lastEnd, at))) flush();
    start = at;
    lastEnd = at + m[0].length;
    const em = m[1]
      ? Number(m[3]) * (EM_PER_UNIT[m[4] ?? 'em'] ?? 1) * (m[2] === '-' ? -1 : 1)
      : (NAMED_NEG_EM[m[5] ?? m[6] ?? ''] ?? 0);
    run += em;
    items += 1;
  }
  flush();
  return out;
}

/** C13: unsafe markup in sources, sanitizer instability in rendered fields, unsafe SVG, overlay spacing. */
export function c13(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const scan = (where: string, text: string) => {
    for (const [re, name] of UNSAFE_PATTERNS) if (re.test(text)) problems.push(`${where}: ${name}`);
  };
  // Invisible, bidi and look-alike characters, typed or written as entities (REN-B-01).
  const chars = (where: string, ...texts: string[]) => {
    const cps = new Set(texts.flatMap((t) => refusedChars(t).map((c) => c.cp)));
    if (cps.size > 0)
      problems.push(
        `${where}: invisible, bidi-control or look-alike character ${[...cps].slice(0, 4).join(', ')} (type plain text; NBSP is allowed)`,
      );
  };
  for (const f of rec.fields) scan(f.name, `${f.source}\n${f.processed}`);
  for (const f of rec.fields) chars(f.name, entityUnescape(f.source).out, f.processed);
  for (const f of rec.fields) {
    const pub = f.kind === 'statement' || f.kind === 'choice';
    for (const m of `${f.source}\n${f.processed}`.matchAll(COLOUR))
      problems.push(`${f.name}: colour command ${m[0]} (not theme-safe; can hide or highlight content)`);
    for (const t of tokenize(f.processed).tokens) {
      if (t.type !== 'math') continue;
      for (const d of oversizedSpacing(t.body))
        problems.push(
          `${f.name}: spacing ${d} is beyond ±${MAX_SPACING_EM}em or −${MAX_NEGATIVE_SPACING_EM}em (could overlay content)`,
        );
      for (const c of texComments(t.body))
        problems.push(
          `${f.name}: TeX comment ${JSON.stringify(c)} in math (it would ship in the MathML annotation)`,
        );
      if (pub)
        for (const m of t.body.matchAll(OVERLAY))
          problems.push(`${f.name}: ${m[0]} can overlay or hide content`);
    }
  }
  for (const d of rec.problem.diagrams) {
    scan(`diagram ${d.n} alt`, d.alt);
    for (const l of d.long_desc) scan(`diagram ${d.n} long_desc`, l);
    chars(`diagram ${d.n} alt`, entityUnescape(d.alt).out);
    chars(`diagram ${d.n} long_desc`, ...d.long_desc.map((l) => entityUnescape(l).out));
  }
  for (const f of renderProblem(rec).fields) {
    if (!f.render.sanitizerStable) {
      problems.push(
        `${f.name}: sanitizer changed rendered markup (removed ${f.render.removedNames.join(', ') || 'content'})`,
      );
    }
  }
  for (const d of rec.diagrams) {
    if (!d.display.bytes || d.meta.mime !== 'image/svg+xml') continue;
    const text = new TextDecoder().decode(d.display.bytes);
    for (const [re, name] of SVG_UNSAFE_PATTERNS)
      if (re.test(text)) problems.push(`diagram ${d.meta.n} SVG: ${name}`);
    const noBom = text.replace(/^\u{FEFF}/u, '');
    chars(`diagram ${d.meta.n} SVG`, noBom, entityUnescape(noBom).out);
    const s = sanitizeSvg(text);
    if (s.removed > 0)
      problems.push(`diagram ${d.meta.n} SVG: sanitizer removed ${s.removedNames.join(', ')}`);
    else if (s.svg !== canonicalSvg(text))
      problems.push(`diagram ${d.meta.n} SVG: sanitizer output differs from input`);
    for (const p of s.problems) problems.push(`diagram ${d.meta.n} SVG: ${p}`);
  }
  const unique = [...new Set(problems)];
  return unique.length === 0
    ? result(rec, 'C13', 'pass', 'no unsafe markup')
    : result(rec, 'C13', 'fail', summarize(unique));
}

/**
 * C16: canonical MathML of the processed source equals that of the pre-normalization source.
 * The baseline is the author source after entity unescape (a transport decoding, applied before
 * tokenization), rendered with the macro-map table defined as KaTeX macros. Because that baseline
 * hides what unescaping did, a numeric entity that decodes to a TeX-special character
 * (`&#92;` → backslash, `&#36;` → `$`, …) fails C16 outright (REN-A-07).
 */
export function c16(rec: TextRecord): CheckResult {
  const problems: string[] = [];
  const mapMacros = macroMapAsMacros();
  for (const f of rec.fields) {
    const ent = entityUnescape(f.source);
    if (ent.texSyntax.length > 0) {
      problems.push(
        `${f.name}: entities ${[...new Set(ent.texSyntax)].join(' ')} decode to TeX syntax or printable ASCII; write the characters directly`,
      );
      continue;
    }
    const baseline = canonicalField(ent.out, mapMacros);
    const processed = canonicalField(f.processed);
    if (!baseline.ok && !processed.ok) continue; // does not parse at all: reported by C01
    if (baseline.ok !== processed.ok) {
      problems.push(
        `${f.name}: normalization changed whether the source parses (${baseline.error ?? processed.error})`,
      );
      continue;
    }
    if (
      baseline.parts.length !== processed.parts.length ||
      baseline.parts.some((p, i) => p !== processed.parts[i])
    ) {
      const i = baseline.parts.findIndex((p, k) => p !== processed.parts[k]);
      problems.push(`${f.name}: canonical MathML differs at span ${i + 1}`);
    }
  }
  return problems.length === 0
    ? result(rec, 'C16', 'pass', 'normalization preserves canonical MathML')
    : result(rec, 'C16', 'fail', summarize(problems));
}
