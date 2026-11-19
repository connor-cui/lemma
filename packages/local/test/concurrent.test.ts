// Two tabs on one exam (TEC-03): drafts merge by the rows each tab changed, and a graded sheet is never
// replaced by a different one (it is kept alongside as sheet:<exam>:<submitted_at>).
import { describe, expect, it } from 'vitest';
import {
  asideDraftId,
  asideDrafts,
  clearSheetSlot,
  compareCards,
  deleteDraftIf,
  mergeDraft,
  putCardMerged,
  putSheetMerged,
  saveDraftMerged,
  sheetTarget,
  submitSheetMerged,
} from '../src/concurrent';
import type { DraftRecord } from '../src/schema';
import { openFresh } from './helpers';

const T = Date.UTC(2026, 10, 18);
function draft(responses: (string | null)[], over: Partial<DraftRecord> = {}): DraftRecord {
  return {
    draft_id: 'amc10-2023a',
    kind: 'exam',
    exam_id: 'amc10-2023a',
    started_at: T,
    time_limit_s: null,
    rows: responses.map((r, i) => ({ n: i + 1, response: r, answered_at_ms: null })),
    updated_at: T + 1,
    ...over,
  };
}

describe('mergeDraft', () => {
  it('keeps the other tab rows and this tab dirty rows', () => {
    const stored = draft(['A', 'B', 'C', null]);
    const mine = draft(['A', null, null, 'D']);
    const m = mergeDraft(stored, mine, new Set([4]));
    expect(m.conflict).toBe(false);
    expect(m.draft.rows.map((r) => r.response)).toEqual(['A', 'B', 'C', 'D']);
    expect(m.adopted).toEqual([2, 3]);
  });

  it('a dirty blank wins over the stored answer (the student cleared it here)', () => {
    const m = mergeDraft(draft(['A']), draft([null]), new Set([1]));
    expect(m.draft.rows[0]?.response).toBeNull();
  });

  it('no stored draft: writes this tab as it is', () => {
    const mine = draft(['A']);
    expect(mergeDraft(undefined, mine, new Set())).toEqual({ draft: mine, adopted: [], conflict: false });
  });

  it('a different run is a conflict and is not merged', () => {
    const m = mergeDraft(draft(['A', 'B']), draft([null, 'E'], { started_at: T + 5 }), new Set([2]));
    expect(m.conflict).toBe(true);
    expect(m.draft.rows.map((r) => r.response)).toEqual([null, 'E']);
  });

  it('keeps the larger visible time', () => {
    const m = mergeDraft(draft(['A'], { active_ms: 9000 }), draft(['A'], { active_ms: 4000 }), new Set());
    expect(m.draft.active_ms).toBe(9000);
  });
});

describe('saveDraftMerged (IndexedDB)', () => {
  it('interleaved writes from two tabs lose no row', async () => {
    const { db } = await openFresh();
    // Tab A answers 1–2, tab B (restored from A) answers 3–4, then A answers 5 from its stale copy.
    await saveDraftMerged(db, draft(['A', 'B', null, null, null]), new Set([1, 2]));
    await saveDraftMerged(db, draft(['A', 'B', 'C', 'D', null]), new Set([3, 4]));
    const a = await saveDraftMerged(db, draft(['A', 'B', null, null, 'E']), new Set([5]));
    expect(a.adopted).toEqual([3, 4]);
    const stored = await db.get('drafts', 'amc10-2023a');
    expect(stored?.rows.map((r) => r.response)).toEqual(['A', 'B', 'C', 'D', 'E']);
  });
});

describe('graded sheets from two tabs', () => {
  it('sheetTarget', () => {
    expect(sheetTarget('sheet:x', undefined, { submitted_at: 5 })).toBe('sheet:x');
    expect(sheetTarget('sheet:x', null, { submitted_at: 5 })).toBe('sheet:x');
    expect(sheetTarget('sheet:x', { submitted_at: 5 }, { submitted_at: 5 })).toBe('sheet:x');
    expect(sheetTarget('sheet:x', { submitted_at: 4 }, { submitted_at: 5 })).toBe('sheet:x:5');
  });

  it('the second tab submit is kept alongside; the first graded sheet stays', async () => {
    const { db } = await openFresh();
    const a = { v: 1, submitted_at: T + 10, score: 64.5 };
    const b = { v: 1, submitted_at: T + 20, score: 78 };
    expect(await putSheetMerged(db, 'sheet:amc10-2023a', a)).toBe('sheet:amc10-2023a');
    expect(await putSheetMerged(db, 'sheet:amc10-2023a', b)).toBe(`sheet:amc10-2023a:${T + 20}`);
    expect((await db.get('settings', 'sheet:amc10-2023a'))?.value).toEqual(a);
    expect((await db.get('settings', `sheet:amc10-2023a:${T + 20}`))?.value).toEqual(b);
    // A rework of the same sheet updates it in place.
    const a2 = { ...a, rework: { 3: true } };
    expect(await putSheetMerged(db, 'sheet:amc10-2023a', a2)).toBe('sheet:amc10-2023a');
    expect((await db.get('settings', 'sheet:amc10-2023a'))?.value).toEqual(a2);
  });
});

describe('two runs of one exam (TA-02)', () => {
  it('the newer run owns the slot and the older run is kept aside', () => {
    const older = draft(['A', 'B'], { started_at: T });
    const newer = draft([null, 'E'], { started_at: T + 5 });
    const a = mergeDraft(older, newer, new Set([2]));
    expect(a.draft.started_at).toBe(T + 5);
    expect(a.mineAside).toBe(false);
    expect(a.aside?.draft_id).toBe(asideDraftId('amc10-2023a', T));
    expect(a.aside?.rows.map((r) => r.response)).toEqual(['A', 'B']);
    // A stale tab of the older run writes: it does not take the slot back.
    const b = mergeDraft(newer, older, new Set([1]));
    expect(b.draft).toEqual(newer);
    expect(b.mineAside).toBe(true);
    expect(b.aside?.rows.map((r) => r.response)).toEqual(['A', 'B']);
  });

  it('in IndexedDB, neither run is lost', async () => {
    const { db } = await openFresh();
    await saveDraftMerged(db, draft(['A', 'B', 'C', 'D'], { started_at: T }), new Set([1, 2, 3, 4]));
    await saveDraftMerged(db, draft([null, null, null, null, 'E'], { started_at: T + 9 }), new Set([5]));
    const r = await saveDraftMerged(db, draft(['A', 'B', 'C', 'D', 'A'], { started_at: T }), new Set([5]));
    expect(r.mineAside).toBe(true);
    expect((await db.get('drafts', 'amc10-2023a'))?.started_at).toBe(T + 9);
    // Kept as a setting, so backups and transfer codes carry it (TB-08).
    const aside = (await db.get('settings', asideDraftId('amc10-2023a', T)))?.value as
      | { rows: { response: string | null }[] }
      | undefined;
    expect(aside?.rows.map((x) => x.response)).toEqual(['A', 'B', 'C', 'D', 'A']);
  });
});

describe('Take this exam again never deletes a graded sheet (TA-01)', () => {
  it('a sheet in the slot is kept as a copy before the slot is cleared', async () => {
    const { db } = await openFresh();
    const b = { v: 1, submitted_at: T + 10, score: 40 };
    const a = { v: 1, submitted_at: T + 20, score: 50 };
    await putSheetMerged(db, 'sheet:x', b);
    expect(await putSheetMerged(db, 'sheet:x', a)).toBe(`sheet:x:${T + 20}`);
    // Tab A (whose sheet is the copy) takes the exam again.
    expect(await clearSheetSlot(db, 'sheet:x')).toBe(`sheet:x:${T + 10}`);
    expect((await db.get('settings', 'sheet:x'))?.value).toBeNull();
    expect((await db.get('settings', `sheet:x:${T + 10}`))?.value).toEqual(b);
    expect((await db.get('settings', `sheet:x:${T + 20}`))?.value).toEqual(a);
    // An empty slot just stays empty.
    expect(await clearSheetSlot(db, 'sheet:x')).toBeNull();
  });
});

describe('practice cards from two tabs (TEC-13)', () => {
  const card = (phase: string, graded: number, epoch = 0, hints = 0) => ({
    v: 1,
    epoch,
    card: { phase, graded, hintsUsed: hints },
  });

  it('orders by epoch, then phase, tries and hints', () => {
    expect(compareCards(card('resolved', 1), card('retry_offered', 1))).toBeGreaterThan(0);
    expect(compareCards(card('unanswered', 0, 1), card('resolved', 2, 0))).toBeGreaterThan(0);
    expect(compareCards(card('retry_offered', 1, 0, 1), card('retry_offered', 1))).toBeGreaterThan(0);
    expect(compareCards(card('unanswered', 0), undefined)).toBeGreaterThan(0);
  });

  it('a stale tab cannot turn a resolved card back', async () => {
    const { db } = await openFresh();
    await putCardMerged(db, 'card:o-1', card('resolved', 1));
    const kept = await putCardMerged(db, 'card:o-1', card('retry_offered', 1));
    expect(kept.card?.phase).toBe('resolved');
    const stored = (await db.get('settings', 'card:o-1'))?.value as { card: { phase: string } } | undefined;
    expect(stored?.card.phase).toBe('resolved');
    // Starting over is a new epoch, so it is written.
    await putCardMerged(db, 'card:o-1', card('unanswered', 0, 1));
    const fresh = (await db.get('settings', 'card:o-1'))?.value as { epoch: number } | undefined;
    expect(fresh?.epoch).toBe(1);
  });
});

describe('round B: run-aware deletes and submit (TB-01, TB-02)', () => {
  it('deleteDraftIf never deletes another run', async () => {
    const { db } = await openFresh();
    await saveDraftMerged(db, draft(['C'], { started_at: T + 9 }), new Set([1]));
    expect(await deleteDraftIf(db, 'amc10-2023a', T)).toBe(false);
    expect((await db.get('drafts', 'amc10-2023a'))?.started_at).toBe(T + 9);
    expect(await deleteDraftIf(db, 'amc10-2023a', T + 9)).toBe(true);
    expect(await db.get('drafts', 'amc10-2023a')).toBeUndefined();
  });

  it('submit writes the sheet and deletes only its own run, in one transaction', async () => {
    const { db } = await openFresh();
    await saveDraftMerged(db, draft(['A']), new Set([1]));
    const key = await submitSheetMerged(db, 'sheet:amc10-2023a', { submitted_at: T + 50 }, 'amc10-2023a', T);
    expect(key).toBe('sheet:amc10-2023a');
    expect(await db.get('drafts', 'amc10-2023a')).toBeUndefined();
    // A newer run in the slot survives a stale tab's submit.
    await saveDraftMerged(db, draft(['C'], { started_at: T + 99 }), new Set([1]));
    await submitSheetMerged(db, 'sheet:amc10-2023a', { submitted_at: T + 60 }, 'amc10-2023a', T);
    expect((await db.get('drafts', 'amc10-2023a'))?.started_at).toBe(T + 99);
  });

  it('a sheet that fails validation leaves the draft (the transaction aborts)', async () => {
    const { db } = await openFresh();
    await saveDraftMerged(db, draft(['A']), new Set([1]));
    const bad = { submitted_at: T + 1, bad: () => 0 } as unknown as { submitted_at: number };
    await expect(submitSheetMerged(db, 'sheet:amc10-2023a', bad, 'amc10-2023a', T)).rejects.toBeTruthy();
    expect((await db.get('drafts', 'amc10-2023a'))?.rows[0]?.response).toBe('A');
  });

  it('asideDrafts lists the runs kept aside, newest first', async () => {
    const { db } = await openFresh();
    await saveDraftMerged(db, draft(['A'], { started_at: T }), new Set([1]));
    await saveDraftMerged(db, draft(['B'], { started_at: T + 5 }), new Set([1]));
    const aside = await asideDrafts(db, 'amc10-2023a');
    expect(aside.map((d) => d.started_at)).toEqual([T]);
  });
});
