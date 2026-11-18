// Round-A fixes: transfer codes and backups never silently erase newer device data (GRD-A-03), and
// hostile or damaged input fails with a friendly error (GRD-A-10, GRD-A-11, GRD-A-16).
import { describe, expect, it } from 'vitest';
import {
  applyTransferCode,
  BackupError,
  decodeProbs,
  decodeReview,
  decodeTransferCode,
  deflate,
  encodeProbs,
  encodeReview,
  exportBackup,
  fromBase64Url,
  importBackup,
  makeTransferCode,
  parseBackup,
  previewBackup,
  previewTransferCode,
  type SettingRecord,
  type StateRecord,
  serializeBackup,
  TRANSFER_CODE_MAX_CHARS,
  TRANSFER_PREFIX,
  type TrainerDb,
  TransferCodeError,
  toBase64Url,
} from '../src/index';
import { fixture600, makeAttempt, openFresh, populate, prng, problemIds, sheetValue } from './helpers';

function state(updated_at: number, theta: unknown, state_version = 50): StateRecord {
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

const sheet = (exam: string, updated_at: number, score: number): SettingRecord => ({
  key: `sheet:${exam}`,
  value: sheetValue(updated_at, score),
  updated_at,
});

async function codeFrom(fill: (db: TrainerDb) => Promise<void>, now = 5): Promise<string> {
  const { db } = await openFresh();
  await fill(db);
  return (await makeTransferCode(db, { now })).code;
}

async function rawCode(value: unknown): Promise<string> {
  const json = typeof value === 'string' ? value : JSON.stringify(value);
  return TRANSFER_PREFIX + toBase64Url(await deflate(new TextEncoder().encode(json)));
}

describe('transfer code never erases newer device data (GRD-A-03)', () => {
  it("reviewer's reproduction: an older code is refused; θ and the note survive", async () => {
    const { db } = await openFresh();
    await db.put('state', state(2_000_000, { g: [1, 1, 50] }));
    await db.put('notes', { problem_id: 'amc10-2023a-1', note: 'check parity', updated_at: 10 });
    const old = await codeFrom(async (src) => {
      await src.put('state', state(1, { g: [0, 1, 0] }, 3));
    });

    const preview = await previewTransferCode(db, old);
    expect(preview.summary.state).toBe('incoming_older');
    expect(preview.summary.conflicts).toBe(1);
    expect(preview.summary.applied).toBe(false);

    const err = await applyTransferCode(db, old).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TransferCodeError);
    expect((err as TransferCodeError).reason).toBe('older');
    expect((err as TransferCodeError).message).toMatch(/behind the progress on this device/);
    expect((err as TransferCodeError).summary?.local_state_updated_at).toBe(2_000_000);

    expect((await db.get('state', 'me'))?.theta_json).toBe('{"g":[1,1,50]}');
    expect(await db.count('notes')).toBe(1);
  });

  it('force takes the older θ but still keeps device-only notes, sheets and attempts', async () => {
    const { db } = await openFresh();
    const rnd = prng(7);
    const ids = problemIds(30);
    await db.put('state', state(2_000_000, { g: [1, 1, 50] }));
    await db.put('notes', { problem_id: 'amc10-2023a-1', note: 'mine', updated_at: 10 });
    await db.put('settings', sheet('amc10-2023a', 900, 99));
    await db.put('attempts', makeAttempt(1, rnd, ids));
    const old = await codeFrom(async (src) => {
      await src.put('state', state(1, { g: [0, 1, 0] }, 3));
      await src.put('notes', { problem_id: 'amc10-2023a-2', note: 'theirs', updated_at: 1 });
      await src.put('attempts', makeAttempt(2, rnd, ids));
    });
    const { summary } = await applyTransferCode(db, old, { force: true });
    expect(summary.applied).toBe(true);
    expect((await db.get('state', 'me'))?.theta_json).toBe('{"g":[0,1,0]}');
    expect((await db.getAll('notes')).map((n) => n.note).sort()).toEqual(['mine', 'theirs']);
    expect((await db.get('settings', 'sheet:amc10-2023a'))?.value).toEqual(sheetValue(900, 99));
    expect(await db.count('attempts')).toBe(2);
  });

  it('a newer code merges record by record: newer copies win, graded sheets are kept side by side', async () => {
    const { db } = await openFresh();
    const rnd = prng(11);
    const ids = problemIds(30);
    const shared = makeAttempt(1, rnd, ids);
    await db.put('state', state(100, { g: [0.1, 1, 5] }));
    await db.putMany('notes', [
      { problem_id: 'p-local-only', note: 'device only', updated_at: 50 },
      { problem_id: 'p-both-device-newer', note: 'device newer', updated_at: 90 },
      { problem_id: 'p-both-code-newer', note: 'device older', updated_at: 20 },
    ]);
    await db.putMany('settings', [sheet('amc10-2023a', 40, 60), sheet('aime-2024i', 70, 7)]);
    await db.put('bookmarks', { problem_id: 'p-local-only', note: null, created_at: 1 });
    await db.putMany('attempts', [shared, makeAttempt(2, rnd, ids)]);

    const code = await codeFrom(async (src) => {
      await src.put('state', state(200, { g: [0.9, 0.5, 80] }));
      await src.putMany('notes', [
        { problem_id: 'p-both-device-newer', note: 'code older', updated_at: 80 },
        { problem_id: 'p-both-code-newer', note: 'code newer', updated_at: 30 },
        { problem_id: 'p-code-only', note: 'code only', updated_at: 5 },
      ]);
      await src.putMany('settings', [sheet('amc10-2023a', 45, 72)]);
      await src.put('bookmarks', { problem_id: 'p-code-only', note: 'x', created_at: 2 });
      await src.putMany('attempts', [shared, makeAttempt(3, rnd, ids)]);
    });

    const { summary } = await applyTransferCode(db, code);
    expect(summary.state).toBe('replace_older_local');
    expect(summary.conflicts).toBe(0);
    const zero = { kept_alongside: 0, rejected: 0 };
    expect(summary.notes).toEqual({ added: 1, updated: 1, kept_local: 1, unchanged: 0, removed: 0, ...zero });
    // GRD-B-01: the device's graded sheet stays; the code's (another submission) is kept next to it.
    expect(summary.sheets).toEqual({
      ...zero,
      added: 0,
      updated: 0,
      kept_local: 1,
      unchanged: 0,
      removed: 0,
      kept_alongside: 1,
    });
    expect(summary.attempts).toEqual({
      added: 1,
      updated: 0,
      kept_local: 0,
      unchanged: 1,
      removed: 0,
      ...zero,
    });

    expect((await db.get('state', 'me'))?.theta_json).toBe('{"g":[0.9,0.5,80]}');
    const notes = Object.fromEntries((await db.getAll('notes')).map((n) => [n.problem_id, n.note]));
    expect(notes).toEqual({
      'p-local-only': 'device only',
      'p-both-device-newer': 'device newer',
      'p-both-code-newer': 'code newer',
      'p-code-only': 'code only',
    });
    expect((await db.get('settings', 'sheet:amc10-2023a'))?.value).toEqual(sheetValue(40, 60));
    expect((await db.get('settings', 'sheet:amc10-2023a:45'))?.value).toEqual(sheetValue(45, 72));
    expect((await db.get('settings', 'sheet:aime-2024i'))?.value).toEqual(sheetValue(70, 7));
    expect((await db.getAll('bookmarks')).map((b) => b.problem_id)).toEqual(['p-code-only', 'p-local-only']);
    expect(await db.count('attempts')).toBe(3);

    // Applying the same code again changes nothing.
    const again = await applyTransferCode(db, code);
    expect(again.summary.state).toBe('same');
    expect(again.summary.notes.added + again.summary.notes.updated).toBe(0);
    expect(again.summary.sheets.kept_alongside).toBe(0);
    expect(await db.count('settings')).toBe(3);
  });

  it('a device state without progress (state_version 0) never blocks a code', async () => {
    const { db } = await openFresh();
    await db.put('state', state(9_000_000, {}, 0));
    const code = await codeFrom(async (src) => {
      await src.put('state', state(1, { g: [0.5, 0.4, 20] }, 20));
    });
    const { summary } = await applyTransferCode(db, code);
    expect(summary.state).toBe('add');
    expect((await db.get('state', 'me'))?.state_version).toBe(20);
  });

  it('over the 5,000 cap: refused without force; force keeps the newest 5,000 and counts the prune', async () => {
    const { db } = await openFresh();
    const f = fixture600(5, 5000);
    await populate(db, f);
    const code = await codeFrom(async (src) => {
      await populate(src, {
        ...fixture600(6, 300),
        state: { ...f.state, updated_at: f.state.updated_at + 1 },
      });
    });
    const err = await applyTransferCode(db, code).catch((e: unknown) => e);
    expect((err as TransferCodeError).reason).toBe('over_cap');
    expect(await db.count('attempts')).toBe(5000);
    expect((await db.getAll('attempts')).map((a) => a.attempt_key).sort()).toEqual(
      f.attempts.map((a) => a.attempt_key).sort(),
    );
    const { summary } = await applyTransferCode(db, code, { force: true });
    expect(await db.count('attempts')).toBe(5000);
    expect(summary.attempts.removed).toBeGreaterThan(0);
    expect(summary.forced.removed).toBe(summary.attempts.removed);
  });
});

describe('backup restore never silently erases newer device data (GRD-A-03)', () => {
  it('replace is refused when the device has data the backup lacks; merge and force work', async () => {
    const src = (await openFresh()).db;
    await src.put('state', state(100, { g: [0, 1, 0] }));
    await src.put('notes', { problem_id: 'p1', note: 'in backup', updated_at: 1 });
    const backup = parseBackup(serializeBackup(await exportBackup(src, { now: 1 })));

    const { db } = await openFresh();
    await db.put('state', state(50, { g: [0, 1, 0] }));
    await db.put('notes', { problem_id: 'p2', note: 'added after the backup', updated_at: 60 });

    const preview = await previewBackup(db, backup);
    expect(preview.notes.removed).toBe(1);
    expect(preview.conflicts).toBe(1);

    const err = await importBackup(db, backup).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BackupError);
    expect((err as BackupError).reason).toBe('would_lose');
    expect(await db.count('notes')).toBe(1);

    const merged = await importBackup(db, backup, { mode: 'merge' });
    expect(merged.applied).toBe(true);
    expect(await db.count('notes')).toBe(2);
    expect((await db.get('state', 'me'))?.updated_at).toBe(100);

    const forced = await importBackup(db, backup, { force: true });
    expect(forced.applied).toBe(true);
    expect((await db.getAll('notes')).map((n) => n.problem_id)).toEqual(['p1']);
  });
});

describe('hostile backups are rejected with a friendly error (GRD-A-10)', () => {
  const base = async () =>
    JSON.parse(serializeBackup(await exportBackup((await openFresh()).db, { now: 1 })));
  const withState = async (patch: Record<string, unknown>) => {
    const b = await base();
    const s = state(1, { g: [0, 1, 0] });
    b.state = {
      ...s,
      probs_blob: toBase64Url(s.probs_blob),
      review_blob: toBase64Url(s.review_blob),
      ...patch,
    };
    return JSON.stringify(b);
  };
  const bytes = (n: number) => toBase64Url(new Uint8Array(n));

  it.each([
    ['probs_blob of 7 bytes', { probs_blob: bytes(7) }, /probs_blob.*multiple of 5/],
    ['review_blob of 5 bytes', { review_blob: bytes(5) }, /review_blob.*multiple of 6/],
    ['theta_json not JSON', { theta_json: 'not json {' }, /theta_json.*not valid JSON/],
    ['theta_json g not a triple', { theta_json: '{"g":[1,2]}' }, /theta_json\.g/],
    ['theta_json NaN-like value', { theta_json: '{"g":[1,null,3]}' }, /theta_json\.g/],
    ['theta_json topic tuple', { theta_json: '{"t":{"cp.count":[1,2,3]}}' }, /cp\.count/],
    ['theta_json an array', { theta_json: '[1,2,3]' }, /must be a JSON object/],
    ['recent_ts_json not JSON', { recent_ts_json: '[1,' }, /recent_ts_json/],
    ['base64 of length 1 mod 4', { probs_blob: 'AAAAA' }, /probs_blob is not valid base64url/],
    ['review box 99', { review_blob: toBase64Url(new Uint8Array([1, 0, 99, 0, 0, 7])) }, /box must be 1–5/],
    [
      'unsorted probs_blob',
      { probs_blob: toBase64Url(new Uint8Array([2, 0, 1, 0, 0, 1, 0, 1, 0, 0])) },
      /not sorted/,
    ],
  ])('%s', async (_name, patch, msg) => {
    const text = await withState(patch);
    let err: unknown;
    try {
      parseBackup(text);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(BackupError);
    expect((err as Error).message).toMatch(/^The backup is damaged/);
    expect((err as Error).message).toMatch(msg);
  });

  it('rejects oversized files and too many records', async () => {
    expect(() => parseBackup(' '.repeat(32 * 1024 * 1024 + 1))).toThrow(/too large/);
    const b = await base();
    b.notes = Array.from({ length: 50_001 }, (_, k) => ({ problem_id: `p${k}`, note: '', updated_at: 1 }));
    expect(() => parseBackup(JSON.stringify(b))).toThrow(/damaged \(notes/);
  });

  it('every state write validates θ JSON and blob layouts', async () => {
    const { db } = await openFresh();
    await expect(db.put('state', { ...state(1, {}), theta_json: 'nope' })).rejects.toThrow(/theta_json/);
    await expect(
      db.put('state', { ...state(1, {}), review_blob: new Uint8Array([1, 0, 0, 0, 0, 0]) }),
    ).rejects.toThrow(/box must be 1–5/);
  });
});

describe('hostile transfer codes (GRD-A-11)', () => {
  it('caps the inflated size of a decompression bomb', async () => {
    const bomb = TRANSFER_PREFIX + toBase64Url(await deflate(new Uint8Array(16 * 1024 * 1024).fill(32)));
    expect(bomb.length).toBeLessThan(TRANSFER_CODE_MAX_CHARS);
    const t0 = performance.now();
    await expect(decodeTransferCode(bomb)).rejects.toThrow(/too much data/);
    expect(performance.now() - t0).toBeLessThan(2000);
  });

  it('rejects over-long input before decoding', async () => {
    await expect(decodeTransferCode(TRANSFER_PREFIX + 'A'.repeat(TRANSFER_CODE_MAX_CHARS))).rejects.toThrow(
      /too long/,
    );
    await expect(decodeTransferCode('x'.repeat(3 * TRANSFER_CODE_MAX_CHARS))).rejects.toThrow(/too long/);
  });

  it('wraps every damaged form in TransferCodeError with a clear message', async () => {
    const cases: [string, RegExp][] = [
      [await rawCode('hello'), /incomplete or damaged/],
      [await rawCode({ format: 'other' }), /incomplete or damaged/],
      [await rawCode({ format: 'trainer-transfer', v: 3 }), /unsupported version/],
      [
        await rawCode({
          format: 'trainer-transfer',
          v: 2,
          created_at: 1,
          state: null,
          attempts: [],
          notes: [{ problem_id: 'p', note: 'x'.repeat(141), updated_at: 1 }],
          bookmarks: [],
          settings: [],
          library: [],
        }),
        /damaged \(notes\.0\.note/,
      ],
      [`${TRANSFER_PREFIX}AAAAA`, /incomplete or damaged/],
      [`${TRANSFER_PREFIX}!!!!`, /incomplete or damaged/],
      ['TRN3.abcd', /newer version/],
      ['hello', /not a transfer code/],
    ];
    for (const [code, msg] of cases) {
      const err = await decodeTransferCode(code).catch((e: unknown) => e);
      expect(err, code.slice(0, 20)).toBeInstanceOf(TransferCodeError);
      expect((err as Error).message).toMatch(msg);
    }
  });

  it('fromBase64Url throws a plain Error, not a DOMException, on a bad length', () => {
    expect(() => fromBase64Url('AAAAA')).toThrow(/Not base64url/);
  });
});

describe('blob codecs (GRD-A-16)', () => {
  it('encodeReview rejects duplicate idx and bad boxes; decoders check box and order', () => {
    expect(() =>
      encodeReview([
        { idx: 1, box: 1, due_day: 0, reason: 0 },
        { idx: 1, box: 2, due_day: 0, reason: 0 },
      ]),
    ).toThrow(/duplicate problem_idx 1/);
    expect(() => encodeReview([{ idx: 1, box: 0, due_day: 0, reason: 0 }])).toThrow(RangeError);
    expect(() => encodeReview([{ idx: 1, box: 2.5, due_day: 0, reason: 0 }])).toThrow(RangeError);
    expect(() => decodeReview(new Uint8Array([1, 0, 99, 0, 0, 7]))).toThrow(/box must be 1–5/);
    expect(() => decodeReview(new Uint8Array([1, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 0]))).toThrow(/not sorted/);
    expect(() => decodeProbs(new Uint8Array([5, 0, 1, 0, 0, 5, 0, 1, 0, 0]))).toThrow(/not sorted/);
    const ok = [
      { idx: 2, box: 5, due_day: 9, reason: 3 },
      { idx: 1, box: 1, due_day: 8, reason: 0 },
    ];
    expect(decodeReview(encodeReview(ok))).toEqual([ok[1], ok[0]]);
  });
});
