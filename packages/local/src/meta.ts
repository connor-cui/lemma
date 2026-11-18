import type { TrainerDb } from './db';
import { dayNumber } from './defaults';
import type { AgeScreen, MetaRecord } from './schema';

export function defaultMeta(now: number = Date.now()): MetaRecord {
  return {
    key: 'v',
    schema_version: 2,
    first_use_day: dayNumber(now),
    age_screen: null,
    age_screen_at: null,
    persistence: null,
    persistence_standalone_requested: false,
    install: { sessions: 0, exams_saved: 0, dismissed_at: null, dismiss_count: 0, installed: false },
    last_backup_at: null,
  };
}

/** Reads the meta record, creating it on first use. */
export async function getMeta(db: TrainerDb, now: number = Date.now()): Promise<MetaRecord> {
  const cur = await db.get('meta', 'v');
  if (cur) return cur;
  const fresh = defaultMeta(now);
  await db.put('meta', fresh);
  return fresh;
}

export async function updateMeta(
  db: TrainerDb,
  patch: (m: MetaRecord) => MetaRecord,
  now: number = Date.now(),
): Promise<MetaRecord> {
  const next = patch(await getMeta(db, now));
  await db.put('meta', next);
  return next;
}

export async function getAgeScreen(db: TrainerDb): Promise<AgeScreen | null> {
  return (await getMeta(db)).age_screen;
}

/**
 * Stores the age-screen result (§10.9). Until answered the site runs in the under-13 posture. Once
 * answered, the result is honoured on return and is not overwritten unless `force` is set (used
 * only by "wipe local data"). It is never sent and never exported.
 */
export async function setAgeScreen(
  db: TrainerDb,
  value: AgeScreen,
  opts: { now?: number; force?: boolean } = {},
): Promise<AgeScreen> {
  const now = opts.now ?? Date.now();
  const m = await getMeta(db, now);
  if (m.age_screen !== null && !opts.force) return m.age_screen;
  await db.put('meta', { ...m, age_screen: value, age_screen_at: now });
  return value;
}

/** The posture the rest of the app should assume (unanswered counts as under 13). */
export async function effectiveAgePosture(db: TrainerDb): Promise<AgeScreen> {
  return (await getAgeScreen(db)) ?? 'under13';
}
