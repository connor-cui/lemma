// Rule-based subject/topic classifier for contest problems (AMC 8/10/12, AIME, AHSME, AJHSME).
//
// Every rule is a pattern over the statement text with a weight for one subject and, optionally,
// one taxonomy topic. The subject with the highest total wins; ties and empty scores fall back
// to algebra (word problems, arithmetic and statistics live there). Confidence is the winner's
// margin over the runner-up, scaled by how much evidence there was at all.
//
// The rules are deliberately transparent: read them, fix them, re-run `tools/import/src/topics.ts`.
// Hand decisions for problems the rules get wrong live in tools/import/data/topic-overrides.json.

export type Subject = 'algebra' | 'geometry' | 'number_theory' | 'combinatorics';
export const SUBJECTS: readonly Subject[] = ['algebra', 'geometry', 'number_theory', 'combinatorics'];

/** Taxonomy topic ids that belong to each subject (taxonomy.yaml prefixes). */
export const SUBJECT_PREFIX: Record<Subject, string> = {
  algebra: 'alg.',
  geometry: 'geo.',
  number_theory: 'nt.',
  combinatorics: 'comb.',
};

export function subjectOfTopic(topic: string): Subject | null {
  for (const s of SUBJECTS) if (topic.startsWith(SUBJECT_PREFIX[s])) return s;
  return null;
}

interface Rule {
  /** Matched against the normalised text (lower case unless `cs`). */
  re: RegExp;
  subject: Subject;
  topic?: string;
  w: number;
  /** Count every match (capped at `cap`) instead of once. */
  each?: boolean;
  cap?: number;
  /** Match against the case-preserving text (point names such as AB, ABC). */
  cs?: boolean;
}

const G: Subject = 'geometry';
const C: Subject = 'combinatorics';
const N: Subject = 'number_theory';
const A: Subject = 'algebra';

// "square" that is a shape: not "perfect square", "square root", "squares of", "sum of squares".
const SHAPE_SQUARE =
  /(?<!perfect |sum of the |sum of |of the )\bsquares?\b(?! (?:root|of|free|number|integer|units?\b))/;

const RULES: Rule[] = [
  // ---- Geometry --------------------------------------------------------------------------------
  { re: /\\triangle|\btriangles?\b|triangular\b/, subject: G, topic: 'geo.triangles', w: 3 },
  {
    re: /\bright triangle|hypotenuse|isosceles|equilateral|\baltitudes?\b|angle bisector|\bincenter|circumcenter|orthocenter|centroid|\blegs? of\b/,
    subject: G,
    topic: 'geo.triangles',
    w: 2,
  },
  {
    re: /\bcircles?\b|\bradius\b|\bradii\b|\bdiameters?\b|\bchords?\b|\barcs?\b|circumference|semicircle|\bsectors?\b|circumscribed|inscribed|incircle|circumcircle|circumradius|inradius|\btangent (?:to|at|line|externally|internally)|externally tangent|internally tangent|\bannulus|\bdisks?\b|\\pi\b/,
    subject: G,
    topic: 'geo.circles',
    w: 3,
  },
  {
    re: /\bpolygons?\b|\bpentagon|\bhexagon|\bheptagon|\boctagon|\bnonagon|\bdecagon|dodecagon|\bquadrilateral|parallelogram|trapezoid|rhomb|\bkite\b|\brectangles?\b|rectangular region|\b\d+-gon|\bn-gon|regular polygon|\bvertices\b/,
    subject: G,
    topic: 'geo.polygons',
    w: 2.5,
  },
  { re: SHAPE_SQUARE, subject: G, topic: 'geo.polygons', w: 1.5 },
  {
    re: /\bareas?\b|square (?:units|inches|feet|meters|centimeters|cm|yards|miles)|shaded region|\bregion\b/,
    subject: G,
    topic: 'geo.area',
    w: 2.5,
  },
  {
    re: /\barea of (?:the )?(?:region|figure|polygon|triangle|quadrilateral)|\bbounded by\b|\benclosed by\b/,
    subject: G,
    topic: 'geo.area',
    w: 2.5,
  },
  { re: /\bperimeters?\b/, subject: G, topic: 'geo.polygons', w: 2 },
  { re: /\\angle|\bangles?\b|\^\s*\{?\\circ|°|\bdegrees?\b/, subject: G, w: 2 },
  {
    re: /\\sin|\\cos|\\tan|\\cot|\\sec|\\csc|\bsine\b|\bcosine\b|\barcsin|\barctan/,
    subject: G,
    topic: 'geo.trig',
    w: 3,
  },
  {
    re: /coordinate plane|\bxy-plane|cartesian plane|\bx-axis|\by-axis|\bx-intercept|\by-intercept|\bslope\b|\blattice points?|coordinates?\b|\bline y\s*=|\blines?\b[^.?]{0,40}\by\s*=|equation of (?:the )?line|\bthe lines? (?:with equations?|y\s*=)/,
    subject: G,
    topic: 'geo.coordinate',
    w: 2,
  },
  {
    re: /\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)/,
    subject: G,
    topic: 'geo.coordinate',
    w: 1,
    each: true,
    cap: 3,
  },
  {
    re: /\bcubes?\b(?! root)|\bspheres?\b|\bcylind|\bcones?\b|\bprisms?\b|\bpyramid|tetrahed|octahed|\bvolume|surface area|\bfaces?\b|\bpolyhed|\bsolid\b|rectangular (?:box|solid|prism)|\bhemispher|\bcuboid|unit cubes|\bcubical/,
    subject: G,
    topic: 'geo.solid',
    w: 3,
  },
  // A "box" is a solid only when it has dimensions (a box of chocolates is not geometry).
  {
    re: /\bbox(?:es)?\b[^.?]{0,60}\b(?:high|wide|long|dimensions?|height|width|length|twice as)\b/,
    subject: G,
    topic: 'geo.solid',
    w: 3,
  },
  {
    re: /\bsegments?\b|\\overline|perpendicular|\bparallel\b|\bmidpoints?\b|\bfoot of\b|\bcollinear|\bconcurrent|\bsimilar\b|\bcongruent|\bdiagonals?\b|reflect(?:ion|ed)|\brotat|\bdistance from (?:point|the point|\w to)|\bpoints? [A-Za-z]\b (?:is|lies|are)|\blies on\b|\bon side\b|\bsides?\b/,
    subject: G,
    w: 1.5,
  },
  // Point names: AB, ABC, ABCD, P_1 (case-sensitive).
  { re: /(?<![A-Za-z\\])[A-Z]{2,4}(?![A-Za-z])/g, subject: G, w: 0.6, each: true, cap: 5, cs: true },
  { re: /\bgrid\b|\bfigure\b|\bshown\b|\bpictured\b/, subject: G, w: 0.5 },

  // ---- Combinatorics ---------------------------------------------------------------------------
  {
    re: /\bprobabilit|\bat random\b|\brandomly\b|\bexpected (?:value|number)|\bfair (?:coin|die|six)|\bcoins? (?:is |are )?(?:flipped|tossed)|\bdice\b|\bdie\b|\bspinner|\bflip|\btoss|uniformly|\bodds\b|\blikely\b|\bchance\b/,
    subject: C,
    topic: 'comb.probability',
    w: 3.5,
  },
  {
    re: /how many (?:different |distinct )?ways|number of (?:different |distinct )?ways|in how many|\barrangements?\b|\barrange|\bpermutations?\b|\bcombinations?\b|\\binom|\\dbinom|\\tbinom|\bcommittee|\bseat(?:ed|s|ing)?\b|(?:how many|number of|different|distinct|lattice|shortest) (?:\w+ )?(?:paths|routes)\b|\bcolou?r(?:s|ed|ing|ings)?\b|\bdistinguishable|\bsubsets?\b|\bordered (?:pairs|triples|quadruples)|\bstrings?\b|\bselect(?:ed|ion)?\b|\bchoose|\bchosen\b|\bschedul|\bhandshake|\bsequences of\b|\bwords?\b|\blicen[sc]e plates?/,
    subject: C,
    topic: 'comb.counting',
    w: 2.5,
  },
  {
    re: /how many (?:different |distinct |possible )+|how many (?:colorings|arrangements|outcomes|orderings|sequences|subsets)/,
    subject: C,
    topic: 'comb.counting',
    w: 1.5,
  },
  { re: /\bstatements?\b[^.]*\b(?:true|false)\b|\b(?:lying|lies|liar|truth-teller)/, subject: C, w: 2 },
  // Formal logic (negation, converse, syllogisms) is filed with discrete mathematics.
  {
    re: /\bnegation\b|\bconverse\b|\bcontrapositive\b|\bvalid conclusion|\bnecessary conclusion|\bwe can (?:then )?conclude\b|\bif p is true\b|\bsome \w+ are not\b|\ball \w+ are\b/,
    subject: C,
    w: 3,
  },
  { re: /\bhow many\b|\bnumber of\b/, subject: C, topic: 'comb.counting', w: 0.8 },
  {
    re: /how many (?:\w+ ){0,3}?(?:(?:\d+|two|three|four|five|six|seven|eight|nine|ten)-digit|digit)|how many (?:\w+ )?(?:numbers|integers|numerals)[^.?]*\b(?:digits?|as a digit)\b/,
    subject: C,
    topic: 'comb.counting',
    w: 3.5,
  },
  {
    re: /\bteams?\b|\btournament|\bcoins?\b|\bgames?\b|\bplayers?\b|takes? turns|\bwins?\b|\bmoves?\b|\bliars?\b|\btruth|\bknights?\b|\bcards?\b|\bdeck\b|\bmarbles?\b|\bballs?\b|\burn\b|\bbags?\b|\bdraws?\b|\bdrawn\b/,
    subject: C,
    w: 1.2,
  },

  // ---- Number theory ---------------------------------------------------------------------------
  {
    re: /\bdivisib|\bdivides\b|\bdivisors?\b|\bfactors? of\b(?! (?:\(|the polynomial|the expression|[a-z]\^|[a-z] ?[+-]))|\bmultiples? of\b|\bgcd\b|\\gcd|\blcm\b|\\operatorname\{lcm|greatest common (?:divisor|factor)|least common multiple|\bperfect (?:square|cube|power)s?\b|\bsquare-free|\bfactorization|\btrailing zeros|ends? in \w+ zeros|\bproper divisors/,
    subject: N,
    topic: 'nt.divisibility',
    w: 3,
  },
  {
    re: /\bremainders?\b|\bmod\b|\\pmod|\\bmod|\\mod|\bmodulo|\bcongruent to\b|\\equiv|\bunits?['’]? digit|\bone['’]?s digit|\blast (?:two |three )?digits?/,
    subject: N,
    topic: 'nt.modular',
    w: 3,
  },
  {
    re: /(?<!relatively )\bprimes?\b|\bcomposite\b|prime factor|prime number/,
    subject: N,
    topic: 'nt.primes',
    w: 3,
  },
  {
    re: /\bdigits?\b|\bbase[- ](?:\d+|ten|two|b|n|eight|\{)|\d_\{?\d+\}?|\bpalindrom|\bdecimal (?:representation|expansion)|\brepeating decimal|\bbinary\b/,
    subject: N,
    topic: 'nt.digits',
    w: 2.5,
  },
  { re: /\bintegers?\b|\bwhole numbers?\b|\bnatural numbers?\b/, subject: N, w: 0.7 },
  { re: /\bodd\b|\beven\b|\bintegral\b|\bfactorial/, subject: N, w: 0.6 },
  {
    re: /(?:pairs|triples|quadruples|solutions)(?: \([^)]*\))? (?:of|in) (?:positive |nonnegative |non-negative )?integers|\binteger (?:solutions|values|pairs|roots)|\bis (?:also )?an integer|\bare (?:all )?integers|\binteger (?:leg|side) lengths/,
    subject: N,
    w: 3.5,
  },
  { re: /\bpositive integers?\b|\bpowers? of \d/, subject: N, w: 0.8 },
  {
    re: /\b(?:squares|cubes) (?:that )?divides?\b|\bis (?:a|also a) (?:perfect )?(?:square|cube)\b|\bare (?:both )?(?:perfect )?(?:squares|cubes)\b/,
    subject: N,
    topic: 'nt.divisibility',
    w: 5,
  },
  { re: /\bremthousand\b/, subject: N, w: 1 },
  { re: /\brelatively prime\b|\bcoprime/, subject: N, w: 0.3 },

  // ---- Algebra ---------------------------------------------------------------------------------
  {
    re: /\bequations?\b|\bsolve\b|\bsolutions?\b|\bsystem of|\bvariables?\b|\breal numbers?\b|\breal solutions|\bsatisfies|\bsatisfy/,
    subject: A,
    w: 1.2,
  },
  {
    re: /\bpolynomials?\b|\bcoefficients?\b|\broots?\b(?! of unity)|\bzeros of|\bmonic\b|\bdegree \d|\bcubic\b|\bvieta/,
    subject: A,
    topic: 'alg.polynomials',
    w: 3,
  },
  // Division by a linear binomial is the remainder/factor theorem, not number theory.
  {
    re: /divi(?:ded|sible) by \(?[a-z] ?[+-] ?\d|\(?[a-z] ?[+-] ?\d+\)? is a factor of|\bremainder theorem/,
    subject: A,
    topic: 'alg.polynomials',
    w: 4.5,
  },
  // Clock-hand problems are rate problems.
  {
    re: /o['’]clock|\bhands? of (?:a|the|his|her) (?:clock|watch)|\bhour hand|\bminute hand/,
    subject: A,
    topic: 'alg.linear',
    w: 3.5,
  },
  {
    re: /\bquadratic|x\^2|\^\{?2\}?\s*[+-]\s*\d*\s*[a-z]\b|\bparabola|\bvertex of the parabola|\bdiscriminant|completing the square/,
    subject: A,
    topic: 'alg.quadratics',
    w: 2,
  },
  {
    re: /\bfunctions?\b|\bf\s*\(|\bg\s*\(|\bdomain\b|\brange of\b|\binverse\b|\bcompos|\bfloor|\\lfloor|\\lceil|\bgraphs? of\b/,
    subject: A,
    topic: 'alg.functions',
    w: 2.5,
  },
  {
    re: /\bsequences?\b|\barithmetic (?:sequence|progression|series)|geometric (?:sequence|progression|series)|\bseries\b|\bterms?\b|a_\{?n|a_\{?1|\brecursi|\\sum|\\prod|\bsum of the first|\binfinite sum|\btelescop|\\cdots|\\ldots|\\dots/,
    subject: A,
    topic: 'alg.sequences',
    w: 2,
  },
  {
    re: /\binequalit|\\le\b|\\leq|\\ge\b|\\geq|\bmaximum\b|\bminimum\b|\blargest possible|\bsmallest possible|\bgreatest possible|\bleast possible|\bmaximize|\bminimize|\bam-gm|\babsolute value|\|x/,
    subject: A,
    topic: 'alg.inequalities',
    w: 1.2,
  },
  {
    re: /\\log|\blogarithm|\\ln\b|\bexponent|\^\{?[a-z]\}?\b|\\sqrt\[/,
    subject: A,
    topic: 'alg.logs',
    w: 2.5,
  },
  // Large numeric exponents appear in exponent algebra and in remainder problems alike: weak cue.
  { re: /\^\{?\d{2,}/, subject: A, topic: 'alg.logs', w: 1 },
  {
    re: /\bcomplex numbers?|\bimaginary|\bi\^2|\bi\s*=\s*\\sqrt\{-1\}|\\sqrt\{-1\}|\broots? of unity|\b[a-z]\s*\+\s*[a-z]?i\b|\|z|\bz\^|\\overline\{z|\bz_\d|\bargument\b|\\operatorname\{Re|\\text\{Re|\bconjugate/,
    subject: A,
    topic: 'alg.complex',
    w: 3.5,
  },
  {
    re: /\bmiles? per|\bmph\b|\bspeed|\brates?\b|\bper (?:hour|minute|second|day|week)|\bkm\/h|\btravel|\bdrives?\b|\bwalks?\b|\bruns?\b|\bhours?\b|\bminutes?\b|\btrains?\b|\bmeets?\b/,
    subject: A,
    topic: 'alg.linear',
    w: 1.5,
  },
  {
    re: /\bdollars?\b|\bcents?\b|\\\$|\bcosts?\b|\bprice|\bpercent|\\%|\bdiscount|\binterest\b|\bprofit|\bsalary|\bbuys?\b|\bsold\b|\bpaid\b|\bpays?\b|\bwage/,
    subject: A,
    topic: 'alg.linear',
    w: 1.5,
  },
  {
    re: /\baverage|\barithmetic mean|\bmean\b|\bmedian\b(?! (?:of|to|from) (?:the )?(?:triangle|side))|\bmode\b|\bscores?\b/,
    subject: A,
    w: 1.5,
  },
  {
    re: /\bratio\b|\bproportion|\btimes as\b|\bfraction of\b|\bhalf as\b|\bages?\b|\byears old\b|\bolder\b|\byounger\b/,
    subject: A,
    topic: 'alg.linear',
    w: 1,
  },
  {
    re: /\blinear\b|\bsimplif|\bexpression|\bevaluate|\bvalue of\b|\bx\s*=|\by\s*=|\bwhich of the following is equal/,
    subject: A,
    w: 0.8,
  },
  { re: /\\frac\{\d+\}\{\d+\}\s*[+\-\\]|\bcompute\b|\bestimate|\bclosest to\b/, subject: A, w: 0.5 },
];

// Boilerplate that carries no subject signal (answer-format phrases on AIME and AMC 12).
const BOILERPLATE: RegExp[] = [
  /,?\s*where (?:\\\()?[a-z](?:\\\))? and (?:\\\()?[a-z](?:\\\))? are relatively prime(?: positive)? integers\.?/g,
  /(?:can be |is |be )?(?:written|expressed) (?:uniquely )?(?:as|in the form)[^.?]*?where[^.?]*?(?:integers|prime)[^.?]*[.?]/g,
  /\bfind (?:\\\()?[a-z]\s*\+\s*[a-z](?:\s*\+\s*[a-z])*(?:\\\))?\.?/g,
  /(?:is )?not divisible by the square of any prime/g,
  /\bexpress(?:ed)? (?:your answer )?as a (?:common )?fraction(?: in (?:lowest|simplest) terms)?\.?/g,
  /\bin (?:lowest|simplest) terms\b/g,
  /\bto the nearest (?:whole number|integer|tenth|hundredth)\b/g,
  /\bpositive integers? (?:\\\()?[a-z](?:\\\))? and (?:\\\()?[a-z](?:\\\))?\b/g,
];

export interface ClassifyInput {
  statement: string;
  /** Number of statement figures (a weak geometry signal). */
  diagrams?: number;
}

export interface Classification {
  subject: Subject;
  topics: string[];
  /** 0..1: winner's margin over the runner-up, scaled by evidence. */
  confidence: number;
  scores: Record<Subject, number>;
  topicScores: Record<string, number>;
}

/** Strips TeX delimiters and answer-format boilerplate; returns [lowercase, case-preserving]. */
export function normalise(statement: string): [string, string] {
  let s = statement
    .replace(/\\\(|\\\)|\\\[|\\\]|\$/g, ' ')
    .replace(/\\text(?:bf|it)?\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/~/g, ' ')
    .replace(/\s+/g, ' ');
  // AIME's "find the remainder when N is divided by 1000" is an answer format, not a sign of
  // modular arithmetic: it becomes a weak token of its own.
  let lower = s
    .toLowerCase()
    .replace(/(?:find|what is) the remainder when [^.?]{1,80}? is divided by 1000[.?]?/g, ' remthousand ');
  for (const re of BOILERPLATE) {
    lower = lower.replace(re, ' ');
  }
  // Case-preserving copy: drop TeX commands so \frac, \sqrt do not read as point names.
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  return [lower, s];
}

function countMatches(re: RegExp, text: string): number {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  return text.match(g)?.length ?? 0;
}

export function classify(input: ClassifyInput): Classification {
  const [lower, cased] = normalise(input.statement);
  // Algebra starts ahead so that a lone weak cue ("how many", "integer", a figure) does not pull
  // an arithmetic or word problem out of algebra.
  const scores: Record<Subject, number> = { algebra: 1, geometry: 0, number_theory: 0, combinatorics: 0 };
  const topicScores: Record<string, number> = {};
  for (const r of RULES) {
    const text = r.cs ? cased : lower;
    let n: number;
    if (r.each) n = Math.min(countMatches(r.re, text), r.cap ?? 99);
    else n = new RegExp(r.re.source, r.re.flags.replace('g', '')).test(text) ? 1 : 0;
    if (!n) continue;
    scores[r.subject] += r.w * n;
    if (r.topic) topicScores[r.topic] = (topicScores[r.topic] ?? 0) + r.w * n;
  }
  if (input.diagrams) scores.geometry += 1;

  // Interactions: a count of integers with a divisibility/digit condition is number theory, not
  // counting; "how many" over geometric objects stays with geometry unless counting words dominate.
  const ntCore =
    (topicScores['nt.divisibility'] ?? 0) +
    (topicScores['nt.modular'] ?? 0) +
    (topicScores['nt.primes'] ?? 0);
  if (ntCore >= 3 && (topicScores['comb.counting'] ?? 0) <= 3.3 && !topicScores['comb.probability'])
    scores.combinatorics *= 0.5;
  // Probability is combinatorics even on a geometric stage unless the geometry is heavy.
  if ((topicScores['comb.probability'] ?? 0) > 0) scores.combinatorics += 2.5;

  const ranked = [...SUBJECTS].sort((a, b) => scores[b] - scores[a]);
  const top = ranked[0] as Subject;
  const s1 = scores[top];
  const s2 = scores[ranked[1] as Subject];
  const confidence = Math.max(0, Math.min(1, ((s1 - s2) / (s1 + 1)) * Math.min(1, s1 / 4) * 1.6));

  const topics = Object.entries(topicScores)
    .filter(([t]) => subjectOfTopic(t) === top)
    .sort((a, b) => b[1] - a[1]);
  const out: string[] = [];
  if (topics[0]) out.push(topics[0][0]);
  if (topics[1] && topics[1][1] >= 2.5 && topics[1][1] >= 0.75 * topics[0]![1]) out.push(topics[1][0]);
  if (!out.length) out.push(...fallbackTopics(top));
  return { subject: top, topics: out, confidence: Math.round(confidence * 1000) / 1000, scores, topicScores };
}

/**
 * Topic for a subject when no topic rule fired. Only combinatorics has an umbrella topic (any
 * non-probability combinatorics problem is counting); the other subjects stay untagged rather
 * than guess.
 */
export function fallbackTopics(subject: Subject): string[] {
  return subject === 'combinatorics' ? ['comb.counting'] : [];
}
