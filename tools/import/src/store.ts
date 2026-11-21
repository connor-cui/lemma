// Writes build/content.sqlite (Appendix A.1) with node:sqlite. Never deployed.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { ReviewDecisionSchema, scoringRule, timeLimitSeconds } from '@trainer/content-schema';
import {
  type CheckResult,
  DOMPURIFY_VERSION,
  publishedLayers,
  RENDERER_ID,
  type TierBRecord,
  type TierORecord,
} from '@trainer/render';
import type { Content } from './content';
import { CONTENT_DDL } from './ddl';
import { posixRel } from './paths';

export interface Difficulty {
  b: number;
  sd: number;
  d: number;
  state: 'rough' | 'early' | 'solid';
  equiv: string;
}

export interface StoreInput {
  content: Content;
  idx: Record<string, number>;
  results: Map<string, CheckResult[]>;
  publishedO: Set<string>;
  publishedB: Set<string>;
  linksB: Set<string>;
  difficulty: Map<string, Difficulty>;
  sdDisplay: Map<string, number>;
  rendered: Map<
    string,
    {
      statement_html: string;
      choices: { label: string; html: string }[] | null;
      hints: { level: number; html: string }[];
      solution_html: string;
    }
  >;
  displayAssets: Map<string, string>;
  /** Published Tier C ids (M2): their problem row is tier 'C'. */
  publishedC?: Set<string>;
  builtAt: string;
  scale: { alpha: number; beta: number } | undefined;
}

const INTERNAL_STATE = { rough: 'prior_only', early: 'provisional', solid: 'calibrated' } as const;

function sha(bytes: Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function writeStore(file: string, input: StoreInput): { tables: Record<string, number> } {
  mkdirSync(dirname(file), { recursive: true });
  if (existsSync(file)) rmSync(file);
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(CONTENT_DDL);
  const { content, idx, results, builtAt } = input;
  const ins = (table: string, row: Record<string, SQLInputValue | undefined>) => {
    const cols = Object.keys(row);
    const stmt = db.prepare(
      `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
    );
    stmt.run(...cols.map((c) => row[c] ?? null));
  };
  const rel = (p: string) => posixRel(content.dir, p);

  db.exec('BEGIN');
  try {
    for (const g of content.grants) {
      ins('rights_grant', {
        rights_id: g.id,
        holder: g.holder,
        basis: g.basis,
        scope_json: JSON.stringify({ kind: g.kind, layers: g.covers, tiers: g.tiers, commercial: false }),
        document_ref: g.document_ref ?? null,
        attribution_tpl: g.attribution,
        granted_at: g.granted_at ?? null,
        expires_at: g.expires_at ?? null,
        revoked_at: g.revoked_at ?? null,
      });
    }
    for (const t of content.taxonomy.topics) {
      ins('tag', { tag_id: t.id, kind: 'topic', name: t.name, definition: t.name, status: 'active' });
    }
    for (const t of content.taxonomy.techniques) {
      ins('tag', { tag_id: t.id, kind: 'technique', name: t.name, definition: t.name, status: 'active' });
    }

    // Scale and the position-prior "model run" (§7.6: rough guesses before the base fit).
    ins('scale_version', {
      scale_id: 'v1',
      ref_population: 'US AMC 10 contest-day takers; mu10(y)=0',
      alpha: input.scale?.alpha ?? null,
      beta: input.scale?.beta ?? null,
      anchors_json: JSON.stringify([
        { group: 'amc10_1_5', D: 1.25 },
        { group: 'amc12_21_25', D: 4.0 },
      ]),
      frozen_at: null,
    });
    const runId = `position-prior-${builtAt.slice(0, 10)}`;
    ins('model_run', {
      run_id: runId,
      kind: 'base_fit',
      fit_method: 'position_prior',
      code_commit: 'workspace',
      data_snapshot: 'position prior (no data)',
      params_json: '{}',
      scale_id: 'v1',
      created_at: builtAt,
      published: 1,
    });

    for (const rec of content.exams) writeExam(rec);
    for (const rec of content.problems) writeOriginal(rec);

    for (const [id, list] of results) {
      const rec = [...content.exams, ...content.problems, ...content.contest].find((r) => r.id === id);
      const contentId =
        rec?.kind === 'tier_o'
          ? `${id}@v${rec.problem.version}`
          : rec?.kind === 'tier_c'
            ? `${id}@c`
            : `exam:${id}`;
      const acks = rec?.kind === 'tier_o' ? rec.problem.acks : [];
      for (const r of list) {
        const ack = acks.find((a) => a.check === r.check);
        ins('check_result', {
          content_id: contentId,
          check_id: r.check,
          result: r.result,
          detail_json: JSON.stringify({ message: r.message, detail: r.detail ?? null }),
          ack_by: r.result === 'warn' ? (ack?.by ?? null) : null,
          ack_note: r.result === 'warn' ? (ack?.note ?? null) : null,
          run_at: builtAt,
        });
      }
    }

    const reviewsDir = join(content.dir, 'reviews');
    if (existsSync(reviewsDir)) {
      for (const f of readdirSync(reviewsDir)
        .filter((x) => x.endsWith('.jsonl'))
        .sort()) {
        for (const line of readFileSync(join(reviewsDir, f), 'utf8').split('\n')) {
          if (!line.trim()) continue;
          const r = ReviewDecisionSchema.safeParse(JSON.parse(line));
          if (!r.success) continue;
          ins('review_decision', {
            decision_id: r.data.decision_id,
            content_id: r.data.content_id,
            diagram_id: r.data.diagram_id,
            reviewer: r.data.reviewer,
            decision: r.data.decision,
            checks_hash: r.data.checks_hash,
            note: r.data.note,
            decided_at: r.data.decided_at,
          });
        }
      }
    }

    /** Human tags; the first tag in each list is the primary one. */
    function writeTags(problemId: string, tags: readonly string[], tagger: string, taggedAt: string) {
      for (const [k, t] of tags.entries()) {
        ins('problem_tag', {
          problem_id: problemId,
          tag_id: t,
          role: k === 0 ? 'primary' : 'secondary',
          tagger,
          tagged_at: taggedAt,
        });
      }
    }

    function writeDifficulty(problemId: string) {
      const d = input.difficulty.get(problemId);
      if (!d) return;
      ins('difficulty_estimate', {
        problem_id: problemId,
        run_id: runId,
        b_mean: d.b,
        b_sd: d.sd,
        guess_c: problemId.startsWith('aime') ? 0 : 0.2,
        d_display: d.d,
        d_sd: input.sdDisplay.get(problemId) ?? 0,
        state: INTERNAL_STATE[d.state],
        n_clean: 0,
        has_official: 0,
        anchor_eligible: 0,
      });
    }

    function writeExam(rec: TierBRecord) {
      const e = rec.exam;
      ins('contest_exam', {
        exam_id: e.exam_id,
        contest: e.contest,
        year: e.year,
        variant: e.variant,
        n_problems: e.n_problems,
        time_limit_s: e.time_limit_s ?? timeLimitSeconds(e.contest),
        scoring_rule: scoringRule(e.contest),
      });
      if (e.links && input.linksB.has(e.exam_id)) {
        ins('exam_link', {
          exam_id: e.exam_id,
          aops_exam_slug: e.links.aops?.slug ?? null,
          aops_problem_tpl: e.links.aops?.problem_tpl ?? null,
          live_exam_path: e.links.live?.path ?? null,
          live_problem_tpl: e.links.live?.problem_tpl ?? null,
          link_verified_by: e.links.aops?.verified_by ?? e.links.live?.verified_by ?? null,
          link_verified_at: e.links.aops?.verified_at ?? e.links.live?.verified_at ?? null,
        });
      }
      let primary: string | null = null;
      let second: string | null = null;
      if (rec.key && rec.keyFile) {
        const bytes = readFileSync(rec.keyFile);
        const placeholder = rec.key.grade === 'placeholder';
        const aops = rec.key.grade === 'aops_import';
        const [a, b] = rec.key.entries;
        primary = sha(`${sha(bytes)}:1`);
        ins('source_record', {
          source_id: primary,
          source_kind: aops ? 'aops_key_page_read' : placeholder ? 'author_yaml' : 'maa_official_pdf',
          retrieved_from: aops
            ? 'saved AoPS Wiki Answer Key page'
            : placeholder
              ? 'synthetic fixture key'
              : `booklet ${a?.booklet_sha256 ?? ''}`,
          retrieved_at: builtAt,
          payload_path: rel(rec.keyFile),
          sha256: a?.booklet_sha256 ?? sha(bytes),
          rights_id: rec.exam.rights,
          notes: `entry 1 by ${a?.entered_by ?? '?'}`,
        });
        if (b) {
          second = sha(`${sha(bytes)}:2`);
          ins('source_record', {
            source_id: second,
            source_kind: aops ? 'aops_key_page_read' : placeholder ? 'author_yaml' : 'maa_official_pdf',
            retrieved_from: aops
              ? 'saved AoPS Wiki Answer Key page'
              : placeholder
                ? 'synthetic fixture key'
                : `booklet ${b.booklet_sha256 ?? ''}`,
            retrieved_at: builtAt,
            payload_path: rel(rec.keyFile),
            sha256: b.booklet_sha256 ?? sha(bytes),
            rights_id: rec.exam.rights,
            notes: `entry 2 by ${b.entered_by}`,
          });
        }
      }
      for (const p of e.problems) {
        const pid = `${e.exam_id}-${p.n}`;
        const i = idx[pid];
        if (i === undefined) continue;
        ins('problem', {
          problem_id: pid,
          problem_idx: i,
          origin: 'maa',
          tier: input.publishedC?.has(pid) ? 'C' : 'B',
          answer_format: p.format ?? (e.answer_format === 'mixed' ? 'open' : e.answer_format),
          slug: pid,
          has_diagram: p.has_diagram ? 1 : 0,
          published: input.publishedB.has(e.exam_id) ? 1 : 0,
          created_at: e.tagged_at,
        });
        ins('problem_slot', { exam_id: e.exam_id, number: p.n, problem_id: pid });
        ins('problem_rights', { problem_id: pid, layer: 'metadata', rights_id: e.rights });
        writeTags(pid, [...p.topics], e.tagged_by, e.tagged_at);
        writeTags(pid, [...p.techniques], e.tagged_by, e.tagged_at);
        const ans = rec.key?.entries[0]?.answers[p.n - 1];
        const second2 = rec.key?.entries[1];
        const fmt = p.format ?? e.answer_format;
        // Only single-letter and 0-999 keys fit the A.1 answer_key table; voided problems have none.
        if (
          primary &&
          ans !== undefined &&
          rec.key &&
          ans !== 'void' &&
          (fmt === 'mc5' || fmt === 'int_0_999')
        ) {
          const grade = rec.key.grade === 'official_double' ? 'official_booklet' : rec.key.grade;
          ins('answer_key', {
            problem_id: pid,
            answer_letter: fmt === 'mc5' ? ans : null,
            answer_int: fmt === 'int_0_999' ? Number(ans) : null,
            accepted_alt_json: JSON.stringify(rec.key.accepted_alt[String(p.n)] ?? []),
            key_source_grade: grade,
            primary_source_id: primary,
            second_source_id: second,
            entered_by: rec.key.entries[0]?.entered_by ?? '?',
            verified_by: second2?.entered_by ?? '?',
            verified_at: second2?.entered_at ?? builtAt.slice(0, 10),
          });
        }
        writeDifficulty(pid);
      }
    }

    function writeOriginal(rec: TierORecord) {
      const p = rec.problem;
      const i = idx[p.id];
      if (i === undefined) return;
      const published = input.publishedO.has(p.id);
      ins('problem', {
        problem_id: p.id,
        problem_idx: i,
        origin: 'original',
        tier: 'O',
        answer_format: p.format,
        slug: p.id,
        has_diagram: p.diagrams.length > 0 ? 1 : 0,
        primer_of: p.primer_of,
        published: published ? 1 : 0,
        created_at: p.created_at,
      });
      for (const layer of publishedLayers(rec)) {
        const g = p.rights[layer];
        if (g && content.grants.some((x) => x.id === g))
          ins('problem_rights', { problem_id: p.id, layer, rights_id: g });
      }
      const yamlBytes = readFileSync(rec.file);
      const sourceId = sha(yamlBytes);
      ins('source_record', {
        source_id: sourceId,
        problem_id: p.id,
        source_kind: 'author_yaml',
        retrieved_from: rel(rec.file),
        retrieved_at: builtAt,
        payload_path: rel(rec.file),
        sha256: sourceId,
        rights_id: p.rights.statement ?? null,
      });
      const r = input.rendered.get(p.id);
      const stmt = rec.fields.find((f) => f.name === 'statement');
      ins('problem_content', {
        content_id: `${p.id}@v${p.version}`,
        problem_id: p.id,
        version: p.version,
        derived_from: sourceId,
        processed_src: stmt?.processed ?? '',
        choices_json: p.choices
          ? JSON.stringify(
              p.choices.map((c) => ({
                label: c.label,
                src: rec.fields.find((f) => f.name === `choice_${c.label}`)?.processed,
              })),
            )
          : null,
        transforms_json: JSON.stringify(
          rec.fields.map((f) => ({ field: f.name, supplied: f.supplied, transforms: f.transforms })),
        ),
        macros_version: 'v1',
        renderer: RENDERER_ID,
        statement_html: r?.statement_html ?? null,
        choices_html_json: r?.choices ? JSON.stringify(r.choices) : null,
        status: p.status,
        created_at: p.created_at,
      });
      ins('answer_key', {
        problem_id: p.id,
        answer_letter: p.format === 'mc5' ? p.answer : null,
        answer_int: p.format === 'int_0_999' ? Number(p.answer) : null,
        accepted_alt_json: JSON.stringify(p.accepted_alt),
        key_source_grade: 'author',
        primary_source_id: sourceId,
        entered_by: p.author,
        verified_by: p.blind_solve?.solver ?? p.author,
        verified_at: p.blind_solve?.at ?? p.created_at,
      });
      p.hints.forEach((h) => {
        ins('solution', {
          solution_id: `${p.id}-h${h.level}`,
          problem_id: p.id,
          level: Math.min(3, Math.max(1, h.level)),
          author: p.author,
          licence: 'CC BY-SA 4.0',
          src: h.src,
          html: r?.hints.find((x) => x.level === h.level)?.html ?? null,
          version: p.version,
          status: published ? 'approved' : 'draft',
        });
      });
      ins('solution', {
        solution_id: `${p.id}-s`,
        problem_id: p.id,
        level: 3,
        author: p.author,
        licence: 'CC BY-SA 4.0',
        src: p.solution.src,
        html: r?.solution_html ?? null,
        version: p.version,
        status: published ? 'approved' : 'draft',
      });
      ins('original_meta', {
        problem_id: p.id,
        program: p.program,
        primer_role: p.primer_role,
        intended_band: `${p.intended_band.contest} #${p.intended_band.n}`,
        author: p.author,
        blind_solver: p.blind_solve?.solver ?? null,
        blind_match: p.blind_solve ? (p.blind_solve.answer === p.answer ? 1 : 0) : null,
        drafted_by: p.drafted_by,
        authoring_minutes: p.authoring_minutes ?? null,
      });
      for (const d of rec.diagrams) {
        const m = d.meta;
        const diagramId = `${p.id}-d${m.n}`;
        const display = input.displayAssets.get(diagramId) ?? null;
        ins('diagram', {
          diagram_id: diagramId,
          source_kind: m.source,
          source_code: null,
          source_sha256: m.source_file ? null : m.sha256,
          original_asset_sha256: m.derived_from?.sha256 ?? m.sha256,
          original_mime: m.mime,
          original_w: Math.round(m.width),
          original_h: Math.round(m.height),
          retrieved_from: m.derived_from?.file ?? m.file,
          natural_width_pt: m.natural_width_pt ?? m.width * 0.75,
          min_label_pt: m.label_pt_min ?? null,
          not_to_scale: m.not_to_scale ? 1 : 0,
          not_to_scale_evidence: m.not_to_scale_evidence ?? null,
          alt_text: m.alt,
          long_description: m.long_desc.join('\n'),
          alt_author: m.alt_author,
          alt_reviewed_by: m.alt_reviewed_by,
          alt_gives_away_answer: m.alt_gives_away_answer ? 1 : 0,
          display_asset_sha256: display,
          validation_status: m.validation_status,
          rights_id: p.rights.diagram ?? null,
        });
        if (display) {
          ins('diagram_asset', {
            asset_sha256: display,
            diagram_id: diagramId,
            mime: 'image/svg+xml',
            width: Math.round(m.width),
            height: Math.round(m.height),
            variant: m.variant,
            method: m.method,
            toolchain_json: JSON.stringify({
              sanitizer: `dompurify@${DOMPURIFY_VERSION}`,
              ...(m.toolchain ?? {}),
            }),
            derived_from: m.sha256,
            created_at: builtAt,
          });
        }
        ins('problem_diagram', {
          problem_id: p.id,
          diagram_id: diagramId,
          role: m.role,
          ord: m.n,
          anchor_token: `{{diagram:${m.n}}}`,
        });
      }
      writeTags(p.id, p.topics, p.author, p.created_at);
      writeTags(p.id, p.techniques, p.author, p.created_at);
      writeDifficulty(p.id);
      ins('difficulty_observation', {
        obs_id: `${p.id}-author`,
        problem_id: p.id,
        source: 'author_estimate',
        value: input.difficulty.get(p.id)?.b ?? 0,
        provenance: `intended band ${p.intended_band.contest} #${p.intended_band.n}`,
      });
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    db.close();
    throw e;
  }
  const tables: Record<string, number> = {};
  for (const t of db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as {
    name: string;
  }[]) {
    tables[t.name] = (db.prepare(`SELECT COUNT(*) AS n FROM ${t.name}`).get() as { n: number }).n;
  }
  db.close();
  return { tables };
}
