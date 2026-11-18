import { describe, expect, it } from 'vitest';
import {
  ATTEMPTS_CAP,
  applyTransferCode,
  attemptCount,
  BackupError,
  backupFilename,
  decodeProbs,
  decodeReview,
  decodeTransferCode,
  enqueueOutbox,
  exportBackup,
  getAgeScreen,
  getMeta,
  importBackup,
  installPromptEligibility,
  isIOSSafari,
  isStandalone,
  listOutbox,
  makeTransferCode,
  markOutboxFailure,
  onAttemptSaved,
  onLaunch,
  parseBackup,
  persistenceStatus,
  recentAttempts,
  STORE_NAMES,
  saveAttempts,
  serializeBackup,
  setAgeScreen,
  shouldNudgeBackup,
  TRANSFER_MAX_CHARS,
  TrainerDb,
  TransferCodeError,
  ulid,
} from '../src/index';
import { fixture600, openFresh, populate } from './helpers';

const IOS_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPADOS_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const IOS_CHROME_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';
const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36';

const DAY = 86_400_000;

describe('schema v2', () => {
  it('creates every Appendix A.3 store plus the outbox index', async () => {
    const { db } = await openFresh();
    expect(db.raw.version).toBe(2);
    expect([...db.raw.objectStoreNames].sort()).toEqual([...STORE_NAMES].sort());
    for (const s of [
      'meta',
      'state',
      'attempts',
      'drafts',
      'notes',
      'bookmarks',
      'settings',
      'library',
      'pdf_files',
      'outbox',
    ]) {
      expect(db.raw.objectStoreNames.contains(s)).toBe(true);
    }
    const tx = db.raw.transaction('outbox');
    expect(tx.objectStore('outbox').indexNames.contains('by_idempotency_key')).toBe(true);
  });

  it('rejects invalid records on write', async () => {
    const { db } = await openFresh();
    await expect(
      db.put('notes', { problem_id: 'x', note: 'n'.repeat(141), updated_at: 1 }),
    ).rejects.toThrow();
  });

  it('upgrades a v1 database without losing data', async () => {
    const { factory } = await openFresh();
    await new Promise<void>((resolve, reject) => {
      const req = factory.open('trainer-up', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('notes', { keyPath: 'problem_id' });
      req.onsuccess = () => {
        const tx = req.result.transaction('notes', 'readwrite');
        tx.objectStore('notes').put({ problem_id: 'p1', note: 'kept', updated_at: 5 });
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
      };
      req.onerror = () => reject(req.error);
    });
    const db = await TrainerDb.open({ factory, name: 'trainer-up' });
    expect(db.raw.objectStoreNames.contains('attempts')).toBe(true);
    expect((await db.get('notes', 'p1'))?.note).toBe('kept');
  });
});

describe('attempts', () => {
  it('caps the store at the newest 5,000 records', async () => {
    const { db } = await openFresh();
    const f = fixture600(1, ATTEMPTS_CAP + 37);
    const res = await saveAttempts(db, f.attempts);
    expect(res.trimmed).toBe(37);
    expect(await attemptCount(db)).toBe(ATTEMPTS_CAP);
    const keys = (await db.getAll('attempts')).map((a) => a.attempt_key);
    const expected = f.attempts
      .map((a) => a.attempt_key)
      .sort()
      .slice(37);
    expect(keys).toEqual(expected);
    const last = await recentAttempts(db, 3);
    expect(last.map((a) => a.attempt_key)).toEqual(expected.slice(-3));
  });

  it('is idempotent on attempt_key', async () => {
    const { db } = await openFresh();
    const f = fixture600(2, 10);
    await saveAttempts(db, f.attempts);
    await saveAttempts(db, f.attempts);
    expect(await attemptCount(db)).toBe(10);
  });

  it('ulid sorts by time', () => {
    const a = ulid(1_700_000_000_000);
    const b = ulid(1_700_000_000_001);
    expect(a).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(a < b).toBe(true);
  });
});

describe('outbox', () => {
  it('dedupes by idempotency key and records failures', async () => {
    const { db } = await openFresh();
    const first = await enqueueOutbox(db, 'grade', { items: [1] }, { idempotencyKey: 'k1', now: 1000 });
    const again = await enqueueOutbox(db, 'grade', { items: [1] }, { idempotencyKey: 'k1', now: 2000 });
    expect(first.duplicate).toBe(false);
    expect(again.duplicate).toBe(true);
    expect(again.record.key).toBe(first.record.key);
    await enqueueOutbox(db, 'beacon', { b: true }, { now: 3000 });
    expect((await listOutbox(db)).length).toBe(2);
    const failed = await markOutboxFailure(db, first.record.key, 'offline', 60_000, 5000);
    expect(failed?.tries).toBe(1);
    expect((await listOutbox(db, { due: 6000 })).map((r) => r.kind)).toEqual(['beacon']);
  });
});

describe('blobs', () => {
  it('round-trips the §12.2 layouts', async () => {
    const f = fixture600();
    const probs = decodeProbs(f.state.probs_blob);
    expect(probs.length).toBe(600);
    expect(f.state.probs_blob.length).toBe(3000);
    expect(decodeReview(f.state.review_blob).length).toBe(120);
  });
});

describe('backup codec (AT-M1-20)', () => {
  it('export → wipe → import restores state byte-identically', async () => {
    const { db, factory } = await openFresh();
    const f = fixture600();
    await populate(db, f);
    await db.put('drafts', {
      draft_id: 'amc10-2023a',
      kind: 'exam',
      exam_id: 'amc10-2023a',
      started_at: 1,
      time_limit_s: 4500,
      rows: [{ n: 1, response: 'A', answered_at_ms: 1000 }],
      updated_at: 2,
    });
    await setAgeScreen(db, '13plus');
    const NOW = Date.UTC(2026, 10, 17);
    const before = await exportBackup(db, { now: NOW });
    const text = serializeBackup(before);
    const rawStateBefore = await db.get('state', 'me');

    // Wipe: delete the whole database, then reopen an empty one.
    db.close();
    await TrainerDb.destroy({ factory });
    const db2 = await TrainerDb.open({ factory });
    expect(await db2.count('attempts')).toBe(0);
    expect(await db2.get('state', 'me')).toBeUndefined();

    await importBackup(db2, parseBackup(text));
    const after = serializeBackup(await exportBackup(db2, { now: NOW }));
    expect(after).toBe(text);

    const rawStateAfter = await db2.get('state', 'me');
    expect(rawStateAfter?.probs_blob).toBeInstanceOf(Uint8Array);
    expect(
      Buffer.from(rawStateAfter?.probs_blob ?? []).equals(Buffer.from(rawStateBefore?.probs_blob ?? [])),
    ).toBe(true);
    expect(
      Buffer.from(rawStateAfter?.review_blob ?? []).equals(Buffer.from(rawStateBefore?.review_blob ?? [])),
    ).toBe(true);
    expect(rawStateAfter?.theta_json).toBe(rawStateBefore?.theta_json);

    // Never exported: drafts, PDFs, the age-screen result.
    expect(text).not.toContain('13plus');
    expect(text).not.toContain('answered_at_ms":1000');
    expect(await db2.count('drafts')).toBe(0);
    expect(await getAgeScreen(db2)).toBeNull();
  });

  it('rejects foreign, damaged or future files with a clear error', () => {
    expect(() => parseBackup('nope')).toThrow(BackupError);
    expect(() => parseBackup('{"format":"other"}')).toThrow(/not a trainer backup/);
    expect(() => parseBackup('{"format":"trainer-backup","v":3}')).toThrow(/Unsupported backup version/);
    expect(() =>
      parseBackup(
        '{"format":"trainer-backup","v":2,"exported_at":1,"state":null,"attempts":[{}],"notes":[],"bookmarks":[],"settings":[],"library":[]}',
      ),
    ).toThrow(/damaged/);
  });

  it('names the file and nudges after 50 attempts, then monthly', () => {
    expect(backupFilename(Date.UTC(2026, 10, 17, 23))).toBe('trainer-backup-2026-11-17.json');
    expect(shouldNudgeBackup({ attemptCount: 49, lastBackupAt: null, now: 0 })).toBe(false);
    expect(shouldNudgeBackup({ attemptCount: 50, lastBackupAt: null, now: 0 })).toBe(true);
    expect(shouldNudgeBackup({ attemptCount: 80, lastBackupAt: 0, now: 29 * DAY })).toBe(false);
    expect(shouldNudgeBackup({ attemptCount: 80, lastBackupAt: 0, now: 30 * DAY })).toBe(true);
  });
});

describe('transfer code (AT-M1-20)', () => {
  it('round-trips and stays under 32 KB for a 600-problem fixture', async () => {
    const { db } = await openFresh();
    const f = fixture600();
    await populate(db, f);
    const NOW = Date.UTC(2026, 10, 17);
    const tc = await makeTransferCode(db, { now: NOW });
    console.info(`transfer code: ${tc.chars} chars for 600 problems, 120 reviews, 200 attempts`);
    expect(tc.chars).toBeLessThan(TRANSFER_MAX_CHARS);
    expect(tc.withinTarget).toBe(true);

    const decoded = await decodeTransferCode(tc.code);
    expect(decoded.attempts.length).toBe(200);
    expect(decoded.attempts.map((a) => a.attempt_key)).toEqual(
      f.attempts
        .map((a) => a.attempt_key)
        .sort()
        .slice(-200),
    );

    // Receiving side: an empty installed app.
    const { db: app } = await openFresh();
    await applyTransferCode(app, `  ${tc.code.slice(0, 100)}\n${tc.code.slice(100)}  `);
    const s1 = await db.get('state', 'me');
    const s2 = await app.get('state', 'me');
    expect(Buffer.from(s2?.probs_blob ?? []).equals(Buffer.from(s1?.probs_blob ?? []))).toBe(true);
    expect(Buffer.from(s2?.review_blob ?? []).equals(Buffer.from(s1?.review_blob ?? []))).toBe(true);
    expect(s2?.theta_json).toBe(s1?.theta_json);
    expect(await app.getAll('notes')).toEqual(await db.getAll('notes'));
    expect(await app.getAll('bookmarks')).toEqual(await db.getAll('bookmarks'));
    expect(await app.getAll('settings')).toEqual(await db.getAll('settings'));
    expect(await app.getAll('library')).toEqual(await db.getAll('library'));
    expect(await app.count('attempts')).toBe(200);

    // Re-encoding on the receiving side gives the same code (deterministic payload).
    const again = await makeTransferCode(app, { now: NOW });
    expect(again.code).toBe(tc.code);
  });

  it('rejects pasted junk and truncated codes', async () => {
    await expect(decodeTransferCode('hello')).rejects.toThrow(TransferCodeError);
    const { db } = await openFresh();
    await populate(db, fixture600(3, 20));
    const { code } = await makeTransferCode(db);
    await expect(decodeTransferCode(code.slice(0, code.length - 40))).rejects.toThrow(
      /incomplete or damaged/,
    );
  });
});

describe('persistence (AT-M1-19)', () => {
  const desktop = { userAgent: DESKTOP_CHROME_UA, maxTouchPoints: 0, standalone: false };

  it('requests persist() after the first saved attempt only, and records the result', async () => {
    const { db } = await openFresh();
    let calls = 0;
    const storage = {
      persist: async () => {
        calls++;
        return true;
      },
      persisted: async () => calls > 0,
      estimate: async () => ({ usage: 1234, quota: 10_000_000 }),
    };
    const first = await onAttemptSaved(db, { storage, env: desktop, now: 10 });
    expect(first?.result).toBe('granted');
    expect(first?.reason).toBe('first_attempt');
    expect(await onAttemptSaved(db, { storage, env: desktop, now: 20 })).toBeNull();
    expect(calls).toBe(1);
    const st = await persistenceStatus(db, { storage, env: desktop });
    expect(st).toMatchObject({ supported: true, persisted: true, at_risk: false, usage: 1234 });
    expect(st.last?.requested_at).toBe(10);
  });

  it('records denied and unsupported results; iOS Safari tabs stay at risk', async () => {
    const { db } = await openFresh();
    const ios = { userAgent: IOS_SAFARI_UA, maxTouchPoints: 5, standalone: false };
    const denied = await onAttemptSaved(db, { storage: { persist: async () => false }, env: ios });
    expect(denied?.result).toBe('denied');
    const st = await persistenceStatus(db, { storage: { persisted: async () => true }, env: ios });
    expect(st.at_risk).toBe(true);
    expect(st.ios_safari_tab).toBe(true);

    const { db: db2 } = await openFresh();
    expect((await onAttemptSaved(db2, { storage: undefined, env: desktop }))?.result).toBe('unsupported');
  });

  it('requests again on the first standalone launch', async () => {
    const { db } = await openFresh();
    let calls = 0;
    const storage = { persist: async () => ++calls > 0 };
    await onAttemptSaved(db, { storage, env: desktop });
    const app = { ...desktop, standalone: true };
    expect((await onLaunch(db, { storage, env: app }))?.reason).toBe('standalone_launch');
    expect(await onLaunch(db, { storage, env: app })).toBeNull();
    expect(await onLaunch(db, { storage, env: desktop })).toBeNull();
    expect(calls).toBe(2);
  });
});

describe('install prompt (§10.7 item 2)', () => {
  const ios = { userAgent: IOS_SAFARI_UA, maxTouchPoints: 5, standalone: false };
  const base = { sessions: 0, exams_saved: 0, dismissed_at: null, dismiss_count: 0, installed: false };

  it('detects iOS and iPadOS Safari but not other iOS browsers', () => {
    expect(isIOSSafari(ios)).toBe(true);
    expect(isIOSSafari({ userAgent: IPADOS_UA, maxTouchPoints: 5 })).toBe(true);
    expect(isIOSSafari({ userAgent: IPADOS_UA, maxTouchPoints: 0 })).toBe(false);
    expect(isIOSSafari({ userAgent: IOS_CHROME_UA, maxTouchPoints: 5 })).toBe(false);
    expect(isIOSSafari({ userAgent: DESKTOP_CHROME_UA, maxTouchPoints: 0 })).toBe(false);
  });

  it('shows after the 2nd session or 1st exam, re-shows once after 30 days', () => {
    const now = 100 * DAY;
    expect(installPromptEligibility(ios, { ...base, sessions: 1 }, now).reason).toBe('not_yet');
    expect(installPromptEligibility(ios, { ...base, sessions: 2 }, now)).toMatchObject({
      show: true,
      kind: 'ios_card',
    });
    expect(installPromptEligibility(ios, { ...base, exams_saved: 1 }, now).show).toBe(true);
    const dismissed = { ...base, sessions: 5, dismiss_count: 1, dismissed_at: now };
    expect(installPromptEligibility(ios, dismissed, now + 29 * DAY).reason).toBe('dismissed_recently');
    expect(installPromptEligibility(ios, dismissed, now + 30 * DAY).show).toBe(true);
    expect(installPromptEligibility(ios, { ...dismissed, dismiss_count: 2 }, now + 400 * DAY).reason).toBe(
      'dismissed_max',
    );
    expect(installPromptEligibility({ ...ios, standalone: true }, { ...base, sessions: 9 }, now).show).toBe(
      false,
    );
  });

  it('uses the deferred beforeinstallprompt on Chromium', () => {
    const chrome = { userAgent: DESKTOP_CHROME_UA, maxTouchPoints: 0, standalone: false };
    expect(installPromptEligibility(chrome, base, 0).show).toBe(false);
    expect(installPromptEligibility({ ...chrome, hasDeferredPrompt: true }, base, 0).kind).toBe(
      'chromium_button',
    );
  });

  it('isStandalone reads display-mode and navigator.standalone', () => {
    const win = (standalone: boolean, mq: boolean) =>
      ({ navigator: { standalone }, matchMedia: () => ({ matches: mq }) }) as unknown as Window;
    expect(isStandalone(win(true, false))).toBe(true);
    expect(isStandalone(win(false, true))).toBe(true);
    expect(isStandalone(win(false, false))).toBe(false);
    expect(isStandalone(undefined)).toBe(false);
  });
});

describe('age screen', () => {
  it('is stored once and honoured on return', async () => {
    const { db } = await openFresh();
    expect(await getAgeScreen(db)).toBeNull();
    expect(await setAgeScreen(db, 'under13')).toBe('under13');
    expect(await setAgeScreen(db, '13plus')).toBe('under13');
    expect(await setAgeScreen(db, '13plus', { force: true })).toBe('13plus');
    expect((await getMeta(db)).schema_version).toBe(2);
  });
});
