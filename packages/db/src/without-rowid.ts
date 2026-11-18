// Adds `WITHOUT ROWID` to drizzle-kit's SQLite `CREATE TABLE` statements for the listed tables
// (Appendix A.2, §12.3 rule 1). Drizzle cannot express the option, so generated migrations are
// post-processed. Handles both forms drizzle-kit emits:
//   - the initial `CREATE TABLE \`attempt\` (...);`
//   - a table rebuild: `CREATE TABLE \`__new_attempt\` (...);` … `ALTER TABLE \`__new_attempt\` RENAME TO \`attempt\`;`
//     (without the suffix on `__new_<table>`, the first ALTER-style migration would silently turn the
//     table back into a rowid table, GRD-A-15).
// Idempotent: a statement that already carries WITHOUT ROWID is left alone.

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `CREATE TABLE [IF NOT EXISTS] <quoted or bare name>` for `t` or `__new_t`, up to the opening "(". */
function createRe(table: string): RegExp {
  const name = `(?:__new_)?${escapeRe(table)}`;
  return new RegExp(
    String.raw`CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:\x60${name}\x60|"${name}"|\[${name}\]|${name}(?![\w$]))\s*`,
    'gi',
  );
}

/** Index just past the ")" matching the "(" at `open`, skipping quoted text; -1 if unbalanced. */
function matchParen(sql: string, open: number): number {
  let depth = 0;
  for (let i = open; i < sql.length; i++) {
    const c = sql[i];
    if (c === "'" || c === '"' || c === '`') {
      const end = sql.indexOf(c, i + 1);
      if (end < 0) return -1;
      i = end; // a doubled quote ('') reopens immediately, which this loop handles the same way
      continue;
    }
    if (c === '[') {
      const end = sql.indexOf(']', i + 1);
      if (end < 0) return -1;
      i = end;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

interface CreateStmt {
  table: string;
  /** Index just after the column list's closing ")". */
  close: number;
  /** Text between ")" and the statement end (";" or end of input): the table options. */
  options: string;
}

function findCreates(sql: string, tables: readonly string[]): { found: CreateStmt[]; unparsed: string[] } {
  const found: CreateStmt[] = [];
  const unparsed: string[] = [];
  for (const table of tables) {
    const re = createRe(table);
    for (let m = re.exec(sql); m; m = re.exec(sql)) {
      const open = m.index + m[0].length;
      const close = sql[open] === '(' ? matchParen(sql, open) : -1;
      if (close < 0) {
        unparsed.push(table); // e.g. CREATE TABLE … AS SELECT: can't carry WITHOUT ROWID here
        continue;
      }
      const semi = sql.indexOf(';', close);
      const options = sql.slice(close, semi < 0 ? sql.length : semi);
      found.push({ table, close, options });
    }
  }
  return { found, unparsed };
}

const HAS_WITHOUT_ROWID = /\bWITHOUT\s+ROWID\b/i;

/** Returns `sql` with WITHOUT ROWID added to every CREATE TABLE of a listed table (and its `__new_` rebuild). */
export function addWithoutRowid(sql: string, tables: readonly string[]): string {
  const edits = findCreates(sql, tables)
    .found.filter((s) => !HAS_WITHOUT_ROWID.test(s.options))
    .sort((a, b) => b.close - a.close); // edit from the end so earlier offsets stay valid
  let out = sql;
  for (const s of edits) {
    // SQLite table options are a comma list: ") WITHOUT ROWID, STRICT".
    const rest = s.options.trim() === '' ? '' : ',';
    out = `${out.slice(0, s.close)} WITHOUT ROWID${rest}${out.slice(s.close)}`;
  }
  return out;
}

/**
 * Listed tables that some CREATE TABLE in `sql` still creates as a rowid table, or in a form this
 * post-processor can't rewrite. Empty means the migration is safe.
 */
export function rowidTableProblems(sql: string, tables: readonly string[]): string[] {
  const { found, unparsed } = findCreates(sql, tables);
  const bad = found.filter((s) => !HAS_WITHOUT_ROWID.test(s.options)).map((s) => s.table);
  return [...new Set([...bad, ...unparsed])];
}
