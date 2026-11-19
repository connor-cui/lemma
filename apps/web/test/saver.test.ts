// lib/saver (TB-02, TB-06, TA-03): dependent writes are one unit; out of space keeps the work in
// localStorage (survives a closed tab); a closed connection is reopened once before the write is judged.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls: string[] = [];
let failSubmit: string | null = null;
let closedOnce = false;

vi.mock('../src/lib/local', () => ({
  db: async () => ({}),
  resetDb: () => {
    calls.push('resetDb');
  },
  submitSheet: async () => {
    calls.push('submitSheet');
    if (failSubmit) throw Object.assign(new Error(failSubmit), { name: failSubmit });
    return 'sheet:x';
  },
  deleteDraft: async () => {
    calls.push('deleteDraft');
  },
  deleteDraftIf: async () => {
    calls.push('deleteDraftIf');
    return true;
  },
  putSetting: async () => {
    calls.push('putSetting');
    if (closedOnce) {
      closedOnce = false;
      throw Object.assign(new Error('closed'), { name: 'InvalidStateError' });
    }
  },
}));

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

beforeEach(() => {
  calls.length = 0;
  failSubmit = null;
  closedOnce = false;
  vi.resetModules();
  (globalThis as unknown as { sessionStorage: MemStorage }).sessionStorage = new MemStorage();
  (globalThis as unknown as { localStorage: MemStorage }).localStorage = new MemStorage();
});

describe('saver', () => {
  it('out of space at submit: no separate draft delete runs, and the unit is kept in localStorage', async () => {
    const saver = await import('../src/lib/saver');
    failSubmit = 'QuotaExceededError';
    await saver.enqueue({
      op: 'submitSheet',
      key: 'sheet:x',
      value: { submitted_at: 1 },
      draftId: 'x',
      startedAt: 1,
    });
    expect(calls).toEqual(['submitSheet']);
    expect(saver.saveStatus().problem).toBe('quota');
    const kept = JSON.parse(localStorage.getItem('trainer:unsaved-writes') ?? '[]') as { op: string }[];
    expect(kept.map((k) => k.op)).toEqual(['submitSheet']);
  });

  it('a closed connection is reopened once, and the write then succeeds', async () => {
    const saver = await import('../src/lib/saver');
    closedOnce = true;
    await saver.enqueue({ op: 'setting', key: 'k', value: 1 });
    expect(calls).toEqual(['putSetting', 'resetDb', 'putSetting']);
    expect(saver.saveStatus().problem).toBeNull();
  });

  it('a run-aware draft delete uses deleteDraftIf', async () => {
    const saver = await import('../src/lib/saver');
    await saver.enqueue({ op: 'deleteDraft', id: 'x', startedAt: 5 });
    expect(calls).toEqual(['deleteDraftIf']);
  });
});
