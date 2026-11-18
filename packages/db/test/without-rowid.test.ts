// GRD-A-15: the WITHOUT ROWID post-processor handles drizzle-kit's initial CREATE TABLE and its
// `__new_<table>` rebuilds, is idempotent, and the result applies in SQLite as WITHOUT ROWID tables.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { WITHOUT_ROWID_TABLES } from '../src/schema.ts';
import { addWithoutRowid, rowidTableProblems } from '../src/without-rowid.ts';

const MIGRATIONS = join(import.meta.dirname, '..', 'migrations');
const migrationFiles = () =>
  readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(MIGRATIONS, f), 'utf8'));

/** What drizzle-kit emits for a SQLite change it can't do with ALTER (a table rebuild). */
const REBUILD = [
  'PRAGMA foreign_keys=OFF;--> statement-breakpoint',
  'CREATE TABLE `__new_miss_note` (',
  '\t`user_id` text NOT NULL,',
  '\t`problem_id` text NOT NULL,',
  "\t`note` text DEFAULT '(none); really' NOT NULL,",
  '\t`category` text,',
  '\t`updated_at` integer NOT NULL,',
  '\tPRIMARY KEY(`user_id`, `problem_id`),',
  "\tCONSTRAINT \"cat_enum\" CHECK(category IN ('slip','it''s (odd)'))",
  ');',
  '--> statement-breakpoint',
  'INSERT INTO `__new_miss_note`("user_id", "problem_id", "note", "updated_at") SELECT "user_id", "problem_id", "note", "updated_at" FROM `miss_note`;--> statement-breakpoint',
  'DROP TABLE `miss_note`;--> statement-breakpoint',
  'ALTER TABLE `__new_miss_note` RENAME TO `miss_note`;--> statement-breakpoint',
  'PRAGMA foreign_keys=ON;',
].join('\n');

describe('addWithoutRowid', () => {
  it('rewrites the initial CREATE TABLE and leaves other tables alone', () => {
    const sql =
      'CREATE TABLE `attempt` (\n\t`user_id` text NOT NULL,\n\tPRIMARY KEY(`user_id`)\n);\n--> statement-breakpoint\n' +
      'CREATE TABLE `attempt_archive` (\n\t`k` text PRIMARY KEY\n);\n--> statement-breakpoint\n' +
      'CREATE TABLE `user` (\n\t`id` text PRIMARY KEY NOT NULL\n);\n';
    const out = addWithoutRowid(sql, ['attempt']);
    expect(out).toContain('PRIMARY KEY(`user_id`)\n) WITHOUT ROWID;');
    expect(out).toContain('`k` text PRIMARY KEY\n);');
    expect(out).toContain('`id` text PRIMARY KEY NOT NULL\n);');
    expect(rowidTableProblems(out, ['attempt'])).toEqual([]);
  });

  it("rewrites drizzle-kit's __new_<table> rebuild, skipping parentheses and ';' inside quotes", () => {
    expect(rowidTableProblems(REBUILD, ['miss_note'])).toEqual(['miss_note']);
    const out = addWithoutRowid(REBUILD, WITHOUT_ROWID_TABLES);
    expect(out).toContain("CHECK(category IN ('slip','it''s (odd)'))\n) WITHOUT ROWID;");
    expect(rowidTableProblems(out, WITHOUT_ROWID_TABLES)).toEqual([]);
  });

  it('is idempotent, handles CRLF, IF NOT EXISTS and other table options', () => {
    const crlf =
      'CREATE TABLE IF NOT EXISTS "bookmark" (\r\n\t"a" text,\r\n\tPRIMARY KEY("a")\r\n) STRICT;\r\n';
    const once = addWithoutRowid(crlf, ['bookmark']);
    expect(once).toContain(') WITHOUT ROWID, STRICT;');
    expect(addWithoutRowid(once, ['bookmark'])).toBe(once);
    const twice = addWithoutRowid(addWithoutRowid(REBUILD, ['miss_note']), ['miss_note']);
    expect(twice).toBe(addWithoutRowid(REBUILD, ['miss_note']));
    expect(twice.match(/WITHOUT ROWID/g)?.length).toBe(1);
  });

  it('flags a form it cannot rewrite', () => {
    expect(rowidTableProblems('CREATE TABLE `attempt` AS SELECT 1;', ['attempt'])).toEqual(['attempt']);
  });

  it('the checked-in migrations are already processed (running the script again changes nothing)', () => {
    for (const sql of migrationFiles()) {
      expect(addWithoutRowid(sql, WITHOUT_ROWID_TABLES)).toBe(sql);
      expect(rowidTableProblems(sql, WITHOUT_ROWID_TABLES)).toEqual([]);
    }
  });
});

describe('applied in SQLite', () => {
  const run = (db: DatabaseSync, sql: string) => {
    for (const stmt of sql.split('--> statement-breakpoint')) if (stmt.trim()) db.exec(stmt);
  };
  const withoutRowid = (db: DatabaseSync) =>
    (
      db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table'").all() as {
        name: string;
        sql: string;
      }[]
    )
      .filter((r) => /WITHOUT ROWID/i.test(r.sql))
      .map((r) => r.name)
      .sort();

  it('every listed table is WITHOUT ROWID after all migrations plus a rebuild', () => {
    const db = new DatabaseSync(':memory:');
    for (const sql of migrationFiles()) run(db, sql);
    expect(withoutRowid(db)).toEqual([...WITHOUT_ROWID_TABLES].sort());

    run(db, addWithoutRowid(REBUILD, WITHOUT_ROWID_TABLES));
    expect(withoutRowid(db)).toEqual([...WITHOUT_ROWID_TABLES].sort());
    expect(() => db.prepare('SELECT rowid FROM miss_note').all()).toThrow(/rowid/);
    // No secondary indexes (§12.3 rule 1); SQLite's own autoindexes are excluded.
    const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL").all();
    expect(idx).toEqual([]);
    db.close();
  });

  it('without the post-processor, the rebuild would silently produce a rowid table', () => {
    const db = new DatabaseSync(':memory:');
    for (const sql of migrationFiles()) run(db, sql);
    run(db, REBUILD);
    expect(withoutRowid(db)).not.toContain('miss_note');
    db.close();
  });
});
