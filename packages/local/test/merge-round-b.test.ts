// Round-B fixes (CONTRACTS round-B item 2): merging a transfer code or a backup never loses device
// data without `force` (GRD-B-01, GRD-B-02), and hostile imports fail cleanly or are left out
// (GRD-B-08, GRD-B-09). Cases A, A2, B, B2, C, D, F, G and H are the reviewer's `local-adv.mts` cases.
import { describe, expect, it } from 'vitest';
import {
  applyTransferCode,
  BackupError,
  decodeTransferCode,
  deflate,
  encodeProbs,
  encodeReview,
  exportBackup,
  importBackup,
  jsonTooDeep,
  makeTransferCode,
  parseBackup,
  planImport,
  previewBackup,
  previewTransferCode,
  type SettingRecord,
  type StateRecord,
  serializeBackup,
  TRANSFER_PREFIX,
  type TrainerDb,
  TransferCodeError,
  toBase64Url,
  ulid,
  ulidTime,
} from '../src/index';
import { fixture600, makeAttempt, openFresh, populate, prng, problemIds, sheetValue } from './helpers';

const NOW = Date.UTC(2026, 10, 18, 12);
const EXAM = 'amc10-2023a';

function state(updated_at: number, theta: unknown, state_version: number): StateRecord {
  return {
    key: 'me',
    model_version: 'elo-topics-3',
    theta_json: JSON.stringify(theta),
    probs_blob: encodeProbs([{ idx: 3, flags: 1, last_seen_day: 2400 }]),
    review_blob: encodeReview([{ idx: 3, box: 2, due_day: 2410, reason: 1 }]),
    recent_ts_json: '[]',
    state_version,
    updated_at,
  };
}

const sheetRec = (key: string, updated_at: number, value: unknown): SettingRecord => ({
  key,
  value: value as SettingRecord['value'],
  updated_at,
});

async function codeFrom(fill: (db: TrainerDb) => Promise<void>): Promise<string> {
  const { db } = await openFresh();
  await fill(db);
  return (await makeTransferCode(db, { now: NOW })).code;
}

async function rawCode(json: string): Promise<string> {
  return TRANSFER_PREFIX + toBase64Url(await deflate(new TextEncoder().encode(json)));
}

async function backupOf(fill: (db: TrainerDb) => Promise<void>) {
  const { db } = await openFresh();
  await fill(db);
  return parseBackup(serializeBackup(await exportBackup(db, { now: NOW })));
}

const settingsMap = async (db: TrainerDb) =>
  Object.fromEntries((await db.getAll('settings')).map((r) => [r.key, r.value]));

describe('graded sheets survive any merge (GRD-B-01)', () => {
  it('A: an incoming null sheet (newer) never deletes the device sheet scoring 102', async () => {
    const { db } = await openFresh();
    await db.put('settings', sheetRec(`sheet:${EXAM}`, 1000, sheetValue(1000, 102)));
    const code = await codeFrom(async (src) => {
      await src.put('settings', sheetRec(`sheet:${EXAM}`, 5000, null));
    });
    const preview = await previewTransferCode(db, code, { now: NOW });
    expect(preview.summary.conflicts).toBe(0);
    expect(preview.summary.sheets.kept_local).toBe(1);
    expect(preview.summary.sheets.updated).toBe(0);

    const { summary } = await applyTransferCode(db, code, { now: NOW });
    expect(summary.applied).toBe(true);
    expect(await settingsMap(db)).toEqual({ [`sheet:${EXAM}`]: sheetValue(1000, 102) });

    // Also under force, and through a backup merge.
    await applyTransferCode(db, code, { now: NOW, force: true });
    const b = await backupOf(async (src) => {
      await src.put('settings', sheetRec(`sheet:${EXAM}`, 9000, null));
    });
    await importBackup(db, b, { mode: 'merge', now: NOW });
    expect(await settingsMap(db)).toEqual({ [`sheet:${EXAM}`]: sheetValue(1000, 102) });
  });

  it('A2: an incoming newer sheet scoring 60 is kept next to the device sheet scoring 102', async () => {
    const { db } = await openFresh();
    await db.put('settings', sheetRec(`sheet:${EXAM}`, 1000, sheetValue(1000, 102)));
    const code = await codeFrom(async (src) => {
      await src.put('settings', sheetRec(`sheet:${EXAM}`, 3000, sheetValue(3000, 60)));
    });
    const { summary } = await applyTransferCode(db, code, { now: NOW });
    expect(summary.conflicts).toBe(0);
    expect(summary.sheets).toMatchObject({ kept_local: 1, kept_alongside: 1, updated: 0 });
    expect(await settingsMap(db)).toEqual({
      [`sheet:${EXAM}`]: sheetValue(1000, 102),
      [`sheet:${EXAM}:3000`]: sheetValue(3000, 60),
    });
    // Applying it again adds nothing.
    const again = await applyTransferCode(db, code, { now: NOW });
    expect(again.summary.sheets.kept_alongside).toBe(0);
    expect(await db.count('settings')).toBe(2);
  });

  it('the same submission with other rework keeps the device copy', async () => {
    const { db } = await openFresh();
    await db.put('settings', sheetRec(`sheet:${EXAM}`, 1000, sheetValue(1000, 102)));
    const other = sheetValue(1000, 102, { '1': { response: 'B', correct: true } });
    const code = await codeFrom(async (src) => {
      await src.put('settings', sheetRec(`sheet:${EXAM}`, 4000, other));
    });
    const { summary } = await applyTransferCode(db, code, { now: NOW });
    expect(summary.sheets).toMatchObject({ kept_local: 1, kept_alongside: 0 });
    expect(await settingsMap(db)).toEqual({ [`sheet:${EXAM}`]: sheetValue(1000, 102) });
  });

  it('after *Take this exam again* (device sheet null), the archived submission is not duplicated', async () => {
    const { db } = await openFresh();
    await db.putMany('settings', [
      sheetRec(`sheet:${EXAM}:1000`, 2000, sheetValue(1000, 102)),
      sheetRec(`sheet:${EXAM}`, 2000, null),
    ]);
    const code = await codeFrom(async (src) => {
      await src.putMany('settings', [
        sheetRec(`sheet:${EXAM}`, 1500, sheetValue(1000, 102)),
        sheetRec(`sheet:aime-2024i`, 1500, sheetValue(1400, 9)),
      ]);
    });
    const { summary } = await applyTransferCode(db, code, { now: NOW });
    expect(summary.sheets).toMatchObject({ added: 1, kept_local: 1, kept_alongside: 0 });
    expect(await settingsMap(db)).toEqual({
      [`sheet:${EXAM}`]: null,
      [`sheet:${EXAM}:1000`]: sheetValue(1000, 102),
      'sheet:aime-2024i': sheetValue(1400, 9),
    });
  });

  it('replace treats a different graded sheet as a conflict; force overwrites and counts it', async () => {
    const { db } = await openFresh();
    await db.put('settings', sheetRec(`sheet:${EXAM}`, 1000, sheetValue(1000, 102)));
    const b = await backupOf(async (src) => {
      await src.put('settings', sheetRec(`sheet:${EXAM}`, 3000, null));
    });
    const err = await importBackup(db, b, { now: NOW }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BackupError);
    expect((err as BackupError).reason).toBe('would_lose');
    expect((await db.get('settings', `sheet:${EXAM}`))?.value).toEqual(sheetValue(1000, 102));

    const forced = await importBackup(db, b, { now: NOW, force: true });
    expect(forced.forced).toEqual({ overwritten: 1, removed: 0 });
    expect((await db.get('settings', `sheet:${EXAM}`))?.value).toBeNull();
  });
});

describe('learner state: higher state_version wins, then the later time (GRD-B-01)', () => {
  it('C: a version-900 state is not replaced by a version-1 state that is 1 ms newer', async () => {
    const { db } = await openFresh();
    await db.put('state', state(1_000_000, { g: [1.8, 0.3, 900] }, 900));
    const code = await codeFrom(async (src) => {
      await src.put('state', state(1_000_001, { g: [0, 1, 1] }, 1));
    });
    const preview = await previewTransferCode(db, code, { now: NOW });
    expect(preview.summary.state).toBe('incoming_older');
    expect(preview.summary.conflicts).toBe(1);
    expect(preview.summary.local_state_version).toBe(900);
    expect(preview.summary.incoming_state_version).toBe(1);

    const err = await applyTransferCode(db, code, { now: NOW }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TransferCodeError);
    expect((err as TransferCodeError).reason).toBe('older');
    expect((err as TransferCodeError).message).toMatch(/1 update, .* against 900 updates/);
    const kept = await db.get('state', 'me');
    expect(kept?.theta_json).toBe('{"g":[1.8,0.3,900]}');
    expect(kept?.state_version).toBe(900);

    // The same through a backup merge.
    const b = await backupOf(async (src) => {
      await src.put('state', state(1_000_001, { g: [0, 1, 1] }, 1));
    });
    const berr = await importBackup(db, b, { mode: 'merge', now: NOW }).catch((e: unknown) => e);
    expect((berr as BackupError).reason).toBe('older');
    expect((await db.get('state', 'me'))?.state_version).toBe(900);

    // Only force replaces it, and the summary says so.
    const { summary } = await applyTransferCode(db, code, { now: NOW, force: true });
    expect(summary.forced).toEqual({ overwritten: 1, removed: 0 });
    expect((await db.get('state', 'me'))?.state_version).toBe(1);
  });

  it.each([
    ['higher version, earlier time', 901, 5, 'replace_older_local', 0],
    ['same version, later time', 900, 1_000_001, 'replace_older_local', 0],
    ['same version, same time', 900, 1_000_000, 'same', 0],
    ['same version, earlier time', 900, 999_999, 'incoming_older', 1],
    ['lower version, later time', 899, 9_000_000, 'incoming_older', 1],
  ])('%s', async (_name, version, updated, plan, conflicts) => {
    const { db } = await openFresh();
    await db.put('state', state(1_000_000, { g: [1, 1, 900] }, 900));
    const code = await codeFrom(async (src) => {
      await src.put('state', state(updated, { g: [2, 1, version] }, version));
    });
    const { summary } = await previewTransferCode(db, code, { now: NOW });
    expect(summary.state).toBe(plan);
    expect(summary.conflicts).toBe(conflicts);
  });

  it('G: a state dated far in the future is refused (it would block every later code)', async () => {
    const { db } = await openFresh();
    await db.put('state', state(1_000_000, { g: [1, 1, 50] }, 50));
    const b = await backupOf(async (src) => {
      await src.put('state', state(8.64e15, { g: [0, 1, 0] }, 50));
    });
    const preview = await previewBackup(db, b, { mode: 'merge', now: NOW });
    expect(preview.state).toBe('incoming_future');
    const err = await importBackup(db, b, { mode: 'merge', now: NOW }).catch((e: unknown) => e);
    expect((err as BackupError).reason).toBe('future');
    expect((err as BackupError).message).toMatch(/dated in the future/);
    expect((await db.get('state', 'me'))?.updated_at).toBe(1_000_000);
  });
});

describe('attempts are never pruned or overwritten silently (GRD-B-02)', () => {
  it('B: 5,000 far-future ULID keys are rejected; all 5,000 device attempts survive', async () => {
    const { db } = await openFresh();
    const f = fixture600(21, 5000);
    await populate(db, f);
    const hostile = fixture600(22, 5000).attempts.map((a) => ({
      ...a,
      attempt_key: `Z${a.attempt_key.slice(1)}`,
    }));
    const b = await backupOf(async () => undefined);
    const bad = parseBackup(JSON.stringify({ ...b, attempts: hostile }));
    const preview = await previewBackup(db, bad, { mode: 'merge', now: NOW });
    expect(preview.attempts).toMatchObject({ added: 0, removed: 0, rejected: 5000 });
    expect(preview.conflicts).toBe(0);
    await importBackup(db, bad, { mode: 'merge', now: NOW, force: true });
    const keys = new Set((await db.getAll('attempts')).map((a) => a.attempt_key));
    expect(keys.size).toBe(5000);
    expect(f.attempts.every((a) => keys.has(a.attempt_key))).toBe(true);
  });

  it('keys more than 1 day in the future are rejected; within a day they are accepted', () => {
    const rnd = prng(3);
    const ids = problemIds(5);
    const at = (t: number) => ({ ...makeAttempt(0, rnd, ids), attempt_key: ulid(t, new Uint8Array(10)) });
    const plan = planImport(
      { state: null, attempts: [], notes: [], bookmarks: [], settings: [], library: [] },
      {
        state: null,
        attempts: [at(NOW + 3_600_000), at(NOW + 2 * 86_400_000)],
        notes: [{ problem_id: 'p', note: 'x', updated_at: NOW + 3 * 86_400_000 }],
        bookmarks: [],
        settings: [],
        library: [],
      },
      { mode: 'merge', cap: 5000, now: NOW },
    );
    expect(plan.summary.attempts).toMatchObject({ added: 1, rejected: 1 });
    expect(plan.summary.notes.rejected).toBe(1);
    expect(ulidTime(ulid(NOW, new Uint8Array(10)))).toBe(NOW);
    expect(ulidTime('ZZZZZZZZZZ0000000000000000')).toBeGreaterThan(2 ** 49);
  });

  it('B2: 4,950 device + 200 newer from a code is refused without force (150 would be pruned)', async () => {
    const { db } = await openFresh();
    const rnd = prng(9);
    const ids = problemIds(50);
    const all = Array.from({ length: 5150 }, (_, i) => makeAttempt(i, rnd, ids));
    await db.putMany('attempts', all.slice(0, 4950));
    const code = await codeFrom(async (src) => {
      await src.putMany('attempts', all.slice(4950));
    });
    const preview = await previewTransferCode(db, code, { now: NOW });
    expect(preview.summary.attempts).toMatchObject({ added: 200, removed: 150 });
    expect(preview.summary.attempts_over_cap).toBe(150);
    expect(preview.summary.conflicts).toBe(150);
    expect(preview.summary.forced).toEqual({ overwritten: 0, removed: 0 });

    const err = await applyTransferCode(db, code, { now: NOW }).catch((e: unknown) => e);
    expect((err as TransferCodeError).reason).toBe('over_cap');
    expect((err as TransferCodeError).message).toMatch(
      /oldest 150 attempt\(s\) on this device would be deleted/,
    );
    expect(await db.count('attempts')).toBe(4950);

    const { summary } = await applyTransferCode(db, code, { now: NOW, force: true });
    expect(summary.forced.removed).toBe(150);
    expect(await db.count('attempts')).toBe(5000);
  });

  it('a merge over the cap that would only leave out incoming attempts is still a conflict', () => {
    const rnd = prng(4);
    const ids = problemIds(5);
    const all = Array.from({ length: 12 }, (_, i) => makeAttempt(i, rnd, ids));
    const empty = { state: null, notes: [], bookmarks: [], settings: [], library: [] };
    const plan = planImport(
      { ...empty, attempts: all.slice(2) },
      { ...empty, attempts: all.slice(0, 2) },
      { mode: 'merge', cap: 10, now: NOW },
    );
    expect(plan.summary.attempts).toMatchObject({ added: 0, removed: 0 });
    expect(plan.summary.attempts_over_cap).toBe(2);
    expect(plan.summary.conflicts).toBe(1);
  });

  it('replace: device attempts the cap would drop count as conflicts even when the backup has them', async () => {
    const { db } = await openFresh();
    const rnd = prng(5);
    const ids = problemIds(10);
    const all = Array.from({ length: 25 }, (_, i) => makeAttempt(i, rnd, ids));
    await db.putMany('attempts', all.slice(0, 10));
    const b = await backupOf(async (src) => {
      await src.putMany('attempts', all);
    });
    const preview = await previewBackup(db, b, { cap: 20, now: NOW });
    expect(preview.attempts.removed).toBe(5);
    expect(preview.conflicts).toBe(5);
    await expect(importBackup(db, b, { cap: 20, now: NOW })).rejects.toBeInstanceOf(BackupError);
    expect(await db.count('attempts')).toBe(10);
    const forced = await importBackup(db, b, { cap: 20, now: NOW, force: true });
    expect(forced.forced.removed).toBe(5);
    expect(await db.count('attempts')).toBe(20);
  });
});

describe('hostile imports (GRD-B-08, GRD-B-09)', () => {
  const deep = (n: number) => {
    let v: unknown = 1;
    for (let i = 0; i < n; i++) v = [v];
    return v;
  };

  it('D: deeply nested setting values fail with BackupError / TransferCodeError, never RangeError', async () => {
    // Built as text: JSON.stringify itself would overflow on 20,000 levels.
    const nested = (n: number) => `${'['.repeat(n)}1${']'.repeat(n)}`;
    const head = serializeBackup(await exportBackup((await openFresh()).db, { now: NOW }));
    for (const depth of [2000, 20000]) {
      const settings = `[{"key":"goal","value":${nested(depth)},"updated_at":1}]`;
      const text = head.replace('"settings":[]', `"settings":${settings}`);
      expect(text).not.toBe(head);
      expect(() => parseBackup(text)).toThrow(BackupError);
      const code = await rawCode(
        `{"format":"trainer-transfer","v":2,"created_at":1,"state":null,"attempts":[],"notes":[],"bookmarks":[],"settings":${settings},"library":[]}`,
      );
      const err = await decodeTransferCode(code).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(TransferCodeError);
      expect((err as Error).message).toMatch(/damaged/);
    }
    expect(jsonTooDeep(deep(31))).toBe(false);
    expect(jsonTooDeep(deep(33))).toBe(true);
  });

  it('F: a sheet or card that is not one is left out of the import and counted', async () => {
    const { db } = await openFresh();
    const b = await backupOf(async () => undefined);
    const bad = parseBackup(
      JSON.stringify({
        ...b,
        settings: [
          { key: `sheet:${EXAM}`, value: { hello: 1 }, updated_at: 1 },
          { key: `sheet:${EXAM}:5`, value: sheetValue(6, 1), updated_at: 1 },
          { key: 'card:p1', value: { v: 1 }, updated_at: 1 },
          { key: 'card:p2', value: { v: 2, anything: true }, updated_at: 1 },
          { key: 'preset', value: 'standard', updated_at: 1 },
        ],
      }),
    );
    const summary = await importBackup(db, bad, { mode: 'merge', now: NOW });
    expect(summary.applied).toBe(true);
    expect(summary.settings.rejected).toBe(3);
    expect(summary.sheets.rejected).toBe(2);
    expect(Object.keys(await settingsMap(db)).sort()).toEqual(['card:p2', 'preset']);
  });

  it('H: an attempt marked clean that §8.3 says cannot be clean is left out', async () => {
    const { db } = await openFresh();
    const rnd = prng(8);
    const ids = problemIds(5);
    const good = makeAttempt(1, rnd, ids);
    const bad = {
      ...makeAttempt(2, rnd, ids),
      source: 'self_report' as const,
      outcome: 'revealed' as const,
      timing_mode: 'none' as const,
      is_clean: 1 as const,
    };
    const b = await backupOf(async (src) => {
      await src.putMany('attempts', [good, bad]);
    });
    const summary = await importBackup(db, b, { mode: 'merge', now: NOW });
    expect(summary.attempts).toMatchObject({ added: 1, rejected: 1 });
    expect((await db.getAll('attempts')).map((a) => a.attempt_key)).toEqual([good.attempt_key]);
  });
});
