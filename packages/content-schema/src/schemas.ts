// Zod schemas for the content source (CONTRACTS.md "Content source"; blueprint §5, §6.4, §6.9).
//
// The schemas are deliberately STRUCTURAL: they reject malformed records, but they leave semantic
// rules (answer formats, double-entry agreement, grant coverage, link eras, ...) to the check suite
// in @trainer/render/checks, so that each bad fixture fails exactly one named check (AT-M1-01).

import { z } from 'zod';
import { CONTESTS, type Contest, examIdFor, isValidExam, VARIANTS, type Variant } from './eras';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z)?$/, 'ISO-8601 date');
const sha256 = z.string().regex(/^[0-9a-f]{64}$/, 'lowercase hex sha256');
const slugId = z.string().regex(/^[a-z0-9][a-z0-9_.-]*$/);
const answerScalar = z.union([z.string(), z.number()]).transform((v) => String(v).trim());

export const LAYERS = ['metadata', 'statement', 'choices', 'diagram', 'solution', 'hint'] as const;
export const Layer = z.enum(LAYERS);
export type Layer = z.infer<typeof Layer>;

export const ContestSchema = z.enum(CONTESTS as [Contest, ...Contest[]]);
export const VariantSchema = z.enum(VARIANTS as [Variant, ...Variant[]]);
/** Answer formats a Tier O original can use (graded). */
export const AnswerFormat = z.enum(['mc5', 'int_0_999']);
export type AnswerFormat = z.infer<typeof AnswerFormat>;
/** Exam and Tier C formats (M2): `proof` (USAMO, USAJMO, IMO) has no key and is never graded. */
export const ExamAnswerFormat = z.enum(['mc5', 'int_0_999', 'proof', 'int', 'expr', 'open', 'mixed']);
/**
 * Problem answer formats: `mc5` (A-E), `int_0_999` (AIME), `proof` (olympiad, self-assessed), and
 * for tournaments `int` (any integer), `expr` (an exact expression such as \frac{3}{2}, matched as
 * written) and `open` (the data holds no answer: self-assessed). `mixed` is an exam-level value only.
 */
export const ProblemAnswerFormat = z.enum(['mc5', 'int_0_999', 'proof', 'int', 'expr', 'open']);
export type ProblemAnswerFormat = z.infer<typeof ProblemAnswerFormat>;
export type ExamAnswerFormat = z.infer<typeof ExamAnswerFormat>;

// ---------------------------------------------------------------------------------------------
// Rights (§5.2, §5.7)

export const GrantSchema = z.object({
  id: slugId,
  /**
   * own = our copyright (CC BY-SA 4.0); maa = MAA written permission; none = no permission needed
   * (facts); user_decision = the site owner's recorded decision to publish imported contest text
   * without a permission request (M2 "User decisions"; Tier C only).
   */
  kind: z.enum(['own', 'maa', 'none', 'user_decision']),
  holder: z.string().min(1),
  basis: z.enum([
    'fact',
    'maa_written_permission',
    'own_cc_by_sa',
    'contributor_cla',
    'other_written',
    'user_decision',
  ]),
  covers: z.array(Layer).min(1),
  tiers: z.array(z.enum(['B', 'M', 'O', 'C'])).min(1),
  /** Attribution template. Placeholders: {label} {year} {contest} {n} {id}. */
  attribution: z.string(),
  /**
   * Text inside the attribution that links to the record's source page (Tier C: "AoPS Wiki" links
   * to `source_url`). Ignored when the record has no source URL.
   */
  link_text: z.string().min(1).optional(),
  licence: z.string().optional(),
  licence_url: z.string().url().optional(),
  document_ref: z.string().nullable().optional(),
  granted_at: isoDate.nullable().optional(),
  expires_at: isoDate.nullable().optional(),
  revoked_at: isoDate.nullable().optional(),
});
export type Grant = z.infer<typeof GrantSchema>;
export const GrantsFileSchema = z.object({ grants: z.array(GrantSchema).min(1) });

// ---------------------------------------------------------------------------------------------
// Taxonomy. Bit positions in the bank index masks are the array positions, so both lists are
// append-only (like problem_idx).

const TagSchema = z.object({ id: z.string().regex(/^[a-z]+(\.[a-z0-9-]+)+$/), name: z.string().min(1) });
export const TaxonomySchema = z.object({
  version: z.number().int().positive(),
  topics: z.array(TagSchema).max(31),
  techniques: z.array(TagSchema).max(31),
});
export type Taxonomy = z.infer<typeof TaxonomySchema>;

// ---------------------------------------------------------------------------------------------
// Link slugs with verification records (§5.3, §4.3, C18)

const verification = {
  verified_by: z.string().nullable().optional(),
  verified_at: isoDate.nullable().optional(),
};
export const AopsLinkSchema = z.object({
  slug: z.string().min(1),
  problem_tpl: z.string().default('{slug}/Problem_{n}'),
  ...verification,
});
export const LiveLinkSchema = z.object({
  path: z.string().min(1),
  problem_tpl: z.string().default('{path}/problem/{n}'),
  ...verification,
});
export const ExamLinksSchema = z.object({
  enabled: z.boolean().default(true),
  aops: AopsLinkSchema.nullable().default(null),
  live: LiveLinkSchema.nullable().default(null),
});
export type ExamLinks = z.infer<typeof ExamLinksSchema>;

/** content/links.yaml: global link kill switch (§5.7). */
export const LinksConfigSchema = z.object({
  aops_enabled: z.boolean(),
  live_enabled: z.boolean(),
});
export type LinksConfig = z.infer<typeof LinksConfigSchema>;

// ---------------------------------------------------------------------------------------------
// Tier B exams (metadata only; no problem text, §5.2)

/** Primary subject of a contest problem (one per problem; topics refine it). */
export const SubjectSchema = z.enum(['algebra', 'geometry', 'number_theory', 'combinatorics']);
export type Subject = z.infer<typeof SubjectSchema>;

export const ExamProblemSchema = z.object({
  n: z.number().int().positive(),
  /** Primary subject. Usually merged at build time from content/topics.json (tools/import/src/topics.ts). */
  subject: SubjectSchema.optional(),
  topics: z.array(z.string()).default([]),
  techniques: z.array(z.string()).default([]),
  has_diagram: z.boolean().default(false),
  /** Per-problem answer format; required when the exam's answer_format is `mixed`. */
  format: ProblemAnswerFormat.optional(),
});

export const ExamSchema = z
  .object({
    exam_id: z.string(),
    contest: ContestSchema,
    year: z.number().int(),
    variant: VariantSchema,
    label: z.string().min(1),
    n_problems: z.number().int().positive(),
    answer_format: ExamAnswerFormat,
    time_limit_s: z.number().int().positive().optional(),
    /** Tournament round slug (part of exam_id) and its display name, e.g. `feb-algebra`, "February Algebra". */
    round: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .optional(),
    round_label: z.string().min(1).optional(),
    /** Grant covering the metadata layer. */
    rights: z.string().default('facts'),
    /** Who assigned the topic/technique tags ("fixture" for synthetic M1 tags). */
    tagged_by: z.string().min(1),
    tagged_at: isoDate,
    links: ExamLinksSchema.nullable().default(null),
    problems: z.array(ExamProblemSchema),
  })
  .superRefine((e, ctx) => {
    if (!isValidExam(e.contest, e.year, e.variant)) {
      ctx.addIssue({ code: 'custom', message: `${e.contest} ${e.year} has no variant '${e.variant}'` });
    }
    const want = examIdFor(e.contest, e.year, e.variant, e.round);
    if (e.exam_id !== want) ctx.addIssue({ code: 'custom', message: `exam_id must be ${want}` });
    if (e.answer_format === 'mixed' && e.problems.some((p) => !p.format))
      ctx.addIssue({ code: 'custom', message: 'a mixed-format exam gives every problem a format' });
    const ns = e.problems.map((p) => p.n);
    const wantN = Array.from({ length: e.n_problems }, (_, i) => i + 1);
    if (ns.length !== wantN.length || ns.some((n, i) => n !== wantN[i])) {
      ctx.addIssue({ code: 'custom', message: 'problems must list n = 1..n_problems in order' });
    }
  });
export type Exam = z.infer<typeof ExamSchema>;

// ---------------------------------------------------------------------------------------------
// Answer keys: double entry (§5.6, C11)

export const KeyGrade = z.enum([
  'official_double',
  'official_booklet',
  'official_key_page',
  'secondary_agreed',
  'placeholder',
  /** M2: parsed from a saved AoPS Wiki "Answer Key" page (single entry; needs a user_decision grant). */
  'aops_import',
]);
export type KeyGrade = z.infer<typeof KeyGrade>;

export const KeyEntrySchema = z.object({
  entered_by: z.string().min(1),
  entered_at: isoDate.optional(),
  booklet_sha256: sha256.nullable(),
  answers: z.array(answerScalar),
});
export const KeySchema = z.object({
  exam_id: z.string(),
  grade: KeyGrade,
  /**
   * Problem numbers with no correct answer (an official ruling such as "none of the choices was
   * correct"). Their slot in `answers` holds `void`; they are never graded and carry no Tier C record.
   */
  void: z.array(z.number().int().positive()).default([]),
  entries: z.array(KeyEntrySchema).min(1),
  /** Optional accepted alternatives per problem number (rare; e.g. a disputed item). */
  accepted_alt: z.record(z.string(), z.array(z.string())).default({}),
});
export type Key = z.infer<typeof KeySchema>;

// ---------------------------------------------------------------------------------------------
// Diagrams (§6.4 full metadata; Appendix A.1 `diagram`, `diagram_asset`, `problem_diagram`)

export const DIAGRAM_ROLES = [
  'statement',
  'choice_A',
  'choice_B',
  'choice_C',
  'choice_D',
  'choice_E',
  'solution_1',
  'solution_2',
  'solution_3',
] as const;
export const DiagramRole = z.enum(DIAGRAM_ROLES);
export type DiagramRole = z.infer<typeof DiagramRole>;

export const DiagramSchema = z.object({
  /** Anchor number: `{{diagram:n}}`. */
  n: z.number().int().positive(),
  role: DiagramRole,
  /** Display asset, relative to the record's base directory. */
  file: z.string().min(1),
  sha256,
  mime: z.string().min(1),
  /** Natural size in CSS px (the SVG's width/height attributes). */
  width: z.number().positive(),
  height: z.number().positive(),
  /** Source language of the figure. M1 fixtures are hand-authored SVG. */
  /** `aops_image`: a figure copied byte-for-byte from a saved AoPS Wiki page (PNG, GIF, JPEG or SVG; M2). */
  source: z.enum(['svg', 'asy', 'tikz', 'pdf_vector', 'pdf_raster', 'maa_file', 'aops_image']),
  source_file: z.string().optional(),
  method: z.enum(['original', 'compiled', 'extracted', 'human_redrawn']),
  /** For compiled / extracted / human_redrawn assets: the original it must match (C07). */
  derived_from: z.object({ file: z.string(), sha256 }).nullable().default(null),
  variant: z.enum(['default', 'narrow']).default('default'),
  /** Build metadata for C19; derived from the SVG for `source: svg` when absent. */
  natural_width_pt: z.number().positive().optional(),
  label_pt_min: z.number().positive().optional(),
  /** Expected label set (C07 compares it with the SVG's <text> labels). */
  labels: z.array(z.string()).optional(),
  not_to_scale: z.boolean(),
  not_to_scale_reviewed: z.boolean(),
  not_to_scale_evidence: z.string().optional(),
  alt: z.string(),
  long_desc: z.array(z.string()).default([]),
  alt_author: z.string().min(1),
  alt_reviewed_by: z.string().nullable(),
  alt_gives_away_answer: z.boolean(),
  validation_status: z.enum(['unreviewed', 'auto_pass', 'auto_fail', 'human_approved', 'rejected']),
  reviewed_by: z.array(z.string()).default([]),
  toolchain: z.record(z.string(), z.string()).optional(),
});
export type Diagram = z.infer<typeof DiagramSchema>;

// ---------------------------------------------------------------------------------------------
// Tier O problems (§5.4, §6.9)

export const ChoiceSchema = z.object({
  label: z.string(),
  src: z.string(),
  diagram_role: DiagramRole.optional(),
});
export type Choice = z.infer<typeof ChoiceSchema>;

export const HintSchema = z.object({ level: z.number().int(), src: z.string().min(1) });
export const AckSchema = z.object({
  check: z.string().regex(/^C\d\d$/),
  /**
   * The acknowledged result's id (`ackId` in @trainer/render: first 12 hex of
   * sha256 of record, check and message joined by newlines). The publish gate honours an ack only when it matches the
   * current result, so a changed warning needs a fresh review (REN-A-12). The gate prints the id.
   */
  result_id: z
    .string()
    .regex(/^[0-9a-f]{12}$/)
    .optional(),
  by: z.string().min(1),
  note: z.string().min(1),
});
export const StrictAllowSchema = z.object({
  code: z.string(),
  reason: z.string().min(1),
  by: z.string().min(1),
});
export const ScreenshotSchema = z.object({
  theme: z.enum(['light', 'dark']),
  diagram_n: z.number().int().positive(),
  file: z.string(),
  plate_rect: z.object({
    x: z.number().int().nonnegative(),
    y: z.number().int().nonnegative(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
});

const RightsField = z
  .union([z.string(), z.partialRecord(Layer, z.string())])
  .transform(
    (r): Partial<Record<Layer, string>> =>
      typeof r === 'string' ? Object.fromEntries(LAYERS.map((l) => [l, r])) : r,
  );

export const ProblemSchema = z.object({
  id: z.string().regex(/^o-\d{4}$/),
  tier: z.literal('O'),
  format: AnswerFormat,
  version: z.number().int().positive().default(1),
  status: z.enum(['draft', 'checked', 'approved', 'withdrawn']),
  published: z.boolean(),
  /** One grant id for every layer, or a per-layer map. */
  rights: RightsField,
  /** Author LaTeX: prose with \( \) / \[ \] math and {{diagram:n}} anchors. */
  statement: z.string().min(1),
  /** Optional stored processed source (e.g. from a previous version); C16 verifies it. */
  processed_statement: z.string().optional(),
  choices: z.array(ChoiceSchema).nullable(),
  answer: answerScalar,
  accepted_alt: z.array(z.string()).default([]),
  hints: z.array(HintSchema).min(1),
  solution: z.object({ src: z.string().min(1) }),
  diagrams: z.array(DiagramSchema).default([]),
  topics: z.array(z.string()).default([]),
  techniques: z.array(z.string()).default([]),
  /** Author's intended band, mapped to a position prior (§7.4 "Author estimate"). */
  intended_band: z.object({
    contest: ContestSchema,
    n: z.number().int().positive(),
    year: z.number().int().optional(),
  }),
  program: z.enum(['on_ramp', 'primer']),
  primer_role: z.enum(['core', 'stretch', 'transfer']).nullable().default(null),
  primer_of: z.string().nullable().default(null),
  author: z.string().min(1),
  drafted_by: z.enum(['human', 'llm']).default('human'),
  blind_solve: z.object({ solver: z.string(), answer: answerScalar, at: isoDate }).nullable().default(null),
  authoring_minutes: z.number().int().nonnegative().optional(),
  acks: z.array(AckSchema).default([]),
  c05_override: z
    .object({ by: z.string().min(1), note: z.string().min(1) })
    .nullable()
    .default(null),
  strict_allow: z.array(StrictAllowSchema).default([]),
  screenshots: z.array(ScreenshotSchema).default([]),
  created_at: isoDate,
});
export type Problem = z.infer<typeof ProblemSchema>;

// ---------------------------------------------------------------------------------------------
// Tier C contest problems (M2 CONTRACTS "Tier C"): CONTENT_DIR/contest/<exam_id>/<n>.yaml, written
// by `pnpm content:import` from a saved AoPS Wiki page. Full statement text; the key stays in
// keys/<exam_id>.yaml (Worker only). No hints, no solutions.

/**
 * A figure kept as the original image bytes. The defaults describe what the importer knows: an
 * original AoPS image, alt text from the page (or "Figure k for problem n"), not reviewed by a person.
 */
export const ContestDiagramSchema = DiagramSchema.extend({
  role: DiagramRole.default('statement'),
  source: DiagramSchema.shape.source.default('aops_image'),
  method: DiagramSchema.shape.method.default('original'),
  not_to_scale: z.boolean().default(false),
  not_to_scale_reviewed: z.boolean().default(false),
  /** `aops_wiki` = the page's own alt; `import_fallback` = generated "Figure k for problem n". */
  alt_author: z.string().min(1).default('aops_wiki'),
  alt_reviewed_by: z.string().nullable().default(null),
  alt_gives_away_answer: z.boolean().default(false),
  validation_status: DiagramSchema.shape.validation_status.default('auto_pass'),
});
export type ContestDiagram = z.infer<typeof ContestDiagramSchema>;

export const ContestSourceSchema = z.object({
  /** File name of the saved page in the inbox (provenance only; the inbox is never committed). */
  page: z.string().min(1),
  page_sha256: sha256,
  /** Heading id of the problem section on the page, e.g. `Problem_7`. */
  section: z.string().min(1),
  imported_at: isoDate,
  importer: z.string().min(1),
});

export const ContestProblemSchema = z
  .object({
    /** `${exam_id}-${n}`: the Tier B problem id, so saved attempts line up. */
    id: z.string().regex(/^[a-z0-9]+-\d{4}[a-z]*(?:-[a-z0-9]+)*-\d{1,2}$/),
    tier: z.literal('C'),
    exam_id: z.string(),
    n: z.number().int().positive(),
    format: ProblemAnswerFormat,
    /** One grant id for every layer, or a per-layer map (kind user_decision for publication). */
    rights: RightsField,
    /** Importer output: prose with \( \) / \[ \] math and {{diagram:n}} anchors. */
    /** Absent only for a `dup_of` record, which takes its text from the canonical record. */
    statement: z.string().min(1).optional(),
    processed_statement: z.string().optional(),
    choices: z.array(ChoiceSchema).nullable().default(null),
    diagrams: z.array(ContestDiagramSchema).default([]),
    /**
     * The same problem appears on another exam (AMC 10/12 shared problems, USAJMO/USAMO): the
     * canonical problem id, whose record holds the text. Never a chain (the canonical record has none).
     */
    dup_of: z
      .string()
      .regex(/^[a-z0-9]+-\d{4}[a-z]*(?:-[a-z0-9]+)*-\d{1,2}$/)
      .nullable()
      .default(null),
    /** Difficulty estimate from the source data set (0-10 scale), when it has one. */
    source_rating: z.number().min(0).max(10).optional(),
    /** The source page's problem section on the AoPS Wiki (the "Solution on AoPS" link). */
    source_url: z.string().regex(/^https:\/\/[^\s"'<>]+$/, 'https URL'),
    source: ContestSourceSchema,
    /** Made-up fixture problem (exam variant `z`). C12 fails it outside fixtures/. */
    synthetic: z.boolean().default(false),
    /** Takedown switch: a withdrawn record never publishes (docs/runbooks/takedown.md). */
    withdrawn: z.boolean().default(false),
    acks: z.array(AckSchema).default([]),
    strict_allow: z.array(StrictAllowSchema).default([]),
    c05_override: z
      .object({ by: z.string().min(1), note: z.string().min(1) })
      .nullable()
      .default(null),
    screenshots: z.array(ScreenshotSchema).default([]),
  })
  .superRefine((p, ctx) => {
    if (p.id !== `${p.exam_id}-${p.n}`)
      ctx.addIssue({ code: 'custom', message: `id must be ${p.exam_id}-${p.n}` });
    if (p.dup_of) {
      if (p.statement !== undefined || p.choices !== null || p.diagrams.length > 0)
        ctx.addIssue({
          code: 'custom',
          message: 'a dup_of record holds no text (the canonical record does)',
        });
      if (p.dup_of === p.id) ctx.addIssue({ code: 'custom', message: 'dup_of points at itself' });
      return;
    }
    if (p.statement === undefined) ctx.addIssue({ code: 'custom', message: 'statement is required' });
    if (p.format === 'mc5' && p.choices === null)
      ctx.addIssue({ code: 'custom', message: 'mc5 problems need choices' });
    if (p.format !== 'mc5' && p.choices !== null)
      ctx.addIssue({ code: 'custom', message: `${p.format} problems have no choices` });
  });
export type ContestProblem = z.infer<typeof ContestProblemSchema>;

// ---------------------------------------------------------------------------------------------
// fixtures/bad/*.yaml wrapper: one record per file, Tier O problem or Tier B exam + key.

export const BadFixtureSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('tier_o'), note: z.string(), problem: z.unknown() }),
  z.object({ kind: z.literal('tier_b'), note: z.string(), exam: z.unknown(), key: z.unknown() }),
]);
export type BadFixture = z.infer<typeof BadFixtureSchema>;

// ---------------------------------------------------------------------------------------------
// problem_idx.json (CONTRACTS "IDs")

export const ProblemIdxSchema = z.record(z.string(), z.number().int().nonnegative().max(65535));
export type ProblemIdx = z.infer<typeof ProblemIdxSchema>;

// ---------------------------------------------------------------------------------------------
// Review decisions (§6.7): appended to reviews/YYYY-MM.jsonl

export const ReviewDecisionSchema = z.object({
  decision_id: z.string(),
  content_id: z.string(),
  diagram_id: z.string().nullable().default(null),
  reviewer: z.string().min(1),
  decision: z.enum(['approve', 'reject', 'send_back', 'use_original_raster']),
  checks_hash: sha256,
  note: z.string().default(''),
  decided_at: z.string(),
});
export type ReviewDecision = z.infer<typeof ReviewDecisionSchema>;
