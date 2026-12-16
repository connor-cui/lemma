// Tags contest problems with a primary subject and taxonomy topics.
//
//   CONTENT_DIR=content npx tsx tools/import/src/topics.ts [--report]
//
// Reads content/contest/<exam>/<n>.yaml for AMC 8/10/12, AIME, AHSME and AJHSME, runs the rule
// classifier (topics-classify.ts) on each canonical record, applies the hand decisions in
// tools/import/data/topic-overrides.json (ids and labels only, no problem text), lets `dup_of`
// records inherit their canonical record's tags, and writes content/topics.json. The content
// build (content.ts) merges that file into the exams' problem slots, so tags survive a re-import:
// re-run this script after importing. Hand tags already in an exam YAML win over this file.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseYaml } from '@trainer/content-schema';
import { contentDir, REPO_ROOT } from './paths';
import {
  type Classification,
  classify,
  fallbackTopics,
  SUBJECTS,
  type Subject,
  subjectOfTopic,
} from './topics-classify';

export const TOPIC_FAMILIES = ['amc8', 'amc10', 'amc12', 'aime', 'ahsme', 'ajhsme'] as const;
export const OVERRIDES_FILE = join(REPO_ROOT, 'tools', 'import', 'data', 'topic-overrides.json');
export const TOPICS_VERSION = 1;

export interface TopicEntry {
  subject: Subject;
  topics: string[];
  confidence: number;
  source: 'rule' | 'hand';
  /** Set on `dup_of` records: the canonical id the tags came from. */
  inherited_from?: string;
}

export interface TopicsFile {
  version: number;
  generated_by: string;
  generated_at: string;
  problems: Record<string, TopicEntry>;
}

interface Override {
  subject: Subject;
  topics?: string[];
  /** corrected: the rules got it wrong; confirmed: read and agreed, frozen against rule changes. */
  review?: 'corrected' | 'confirmed';
}

function loadOverrides(): Record<string, Override> {
  if (!existsSync(OVERRIDES_FILE)) return {};
  const raw = JSON.parse(readFileSync(OVERRIDES_FILE, 'utf8')) as { problems: Record<string, Override> };
  for (const [id, o] of Object.entries(raw.problems)) {
    if (!SUBJECTS.includes(o.subject))
      throw new Error(`${OVERRIDES_FILE}: ${id} has unknown subject ${o.subject}`);
    for (const t of o.topics ?? [])
      if (subjectOfTopic(t) !== o.subject)
        throw new Error(`${OVERRIDES_FILE}: ${id} topic ${t} is not a ${o.subject} topic`);
  }
  return raw.problems;
}

interface Rec {
  id: string;
  dup_of?: string;
  statement: string;
  diagrams: number;
}

function readContest(dir: string): Rec[] {
  const root = join(dir, 'contest');
  const out: Rec[] = [];
  for (const exam of readdirSync(root).sort()) {
    const fam = exam.slice(0, exam.indexOf('-'));
    if (!(TOPIC_FAMILIES as readonly string[]).includes(fam)) continue;
    const d = join(root, exam);
    for (const f of readdirSync(d)) {
      if (!f.endsWith('.yaml')) continue;
      const y = parseYaml(readFileSync(join(d, f), 'utf8'), f) as {
        id: string;
        dup_of?: string;
        statement?: string;
        diagrams?: { role?: string }[];
      };
      out.push({
        id: y.id,
        ...(y.dup_of ? { dup_of: y.dup_of } : {}),
        statement: y.statement ?? '',
        diagrams: (y.diagrams ?? []).filter((x) => !x.role || x.role === 'statement').length,
      });
    }
  }
  return out;
}

export function tagAll(dir: string): { file: TopicsFile; rule: Map<string, Classification> } {
  const recs = readContest(dir);
  const overrides = loadOverrides();
  const byId = new Map(recs.map((r) => [r.id, r]));
  const problems: Record<string, TopicEntry> = {};
  const rule = new Map<string, Classification>();
  for (const r of recs) {
    if (r.dup_of) continue;
    const c = classify({ statement: r.statement, diagrams: r.diagrams });
    rule.set(r.id, c);
    const o = overrides[r.id];
    if (o) {
      // Without hand topics, keep the rule's topics when the subject agrees; otherwise take the
      // rule's strongest topic inside the hand subject, if it saw one.
      const best = Object.entries(c.topicScores)
        .filter(([t]) => subjectOfTopic(t) === o.subject)
        .sort((a, b) => b[1] - a[1])[0];
      const topics =
        o.topics ?? (o.subject === c.subject ? c.topics : best ? [best[0]] : fallbackTopics(o.subject));
      problems[r.id] = { subject: o.subject, topics, confidence: 1, source: 'hand' };
    } else {
      problems[r.id] = { subject: c.subject, topics: c.topics, confidence: c.confidence, source: 'rule' };
    }
  }
  for (const r of recs) {
    if (!r.dup_of) continue;
    const canon = problems[r.dup_of];
    if (!canon || !byId.has(r.dup_of)) continue;
    problems[r.id] = { ...canon, inherited_from: r.dup_of };
  }
  const sorted = Object.fromEntries(Object.entries(problems).sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    file: {
      version: TOPICS_VERSION,
      generated_by: 'tools/import/src/topics.ts',
      generated_at: new Date().toISOString().slice(0, 10),
      problems: sorted,
    },
    rule,
  };
}

const isMain = process.argv[1] && /topics\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const dir = contentDir();
  const { file } = tagAll(dir);
  const out = join(dir, 'topics.json');
  writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`);
  const entries = Object.entries(file.problems);
  const table = new Map<string, Record<string, number>>();
  for (const [id, e] of entries) {
    const fam = id.slice(0, id.indexOf('-'));
    const row = table.get(fam) ?? {};
    row[e.subject] = (row[e.subject] ?? 0) + 1;
    table.set(fam, row);
  }
  console.log(`wrote ${out}: ${entries.length} problems`);
  for (const [fam, row] of table)
    console.log(fam.padEnd(7), SUBJECTS.map((s) => `${s}=${row[s] ?? 0}`).join(' '));
  const hand = entries.filter(([, e]) => e.source === 'hand' && !e.inherited_from).length;
  console.log(
    `hand-decided: ${hand}; without a subtopic: ${entries.filter(([, e]) => !e.topics.length).length}`,
  );
}
