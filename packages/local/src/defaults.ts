/**
 * START values used by the local store (blueprint Appendix B, "Persistence" row and §10.7).
 * The values live in `@trainer/core`'s `config/defaults.ts`, the single home for START values;
 * this module re-exports them so local code keeps one import path. Only the IndexedDB name and
 * schema version are local to this package.
 */
import { DAY_EPOCH_MS, DAY_MS } from '@trainer/core/config/defaults';

export {
  ATTEMPTS_CAP,
  BACKUP_NUDGE_FIRST_ATTEMPTS,
  BACKUP_NUDGE_INTERVAL_DAYS,
  DAY_EPOCH_MS,
  DAY_MS,
  INSTALL_PROMPT_MAX_DISMISSALS,
  INSTALL_PROMPT_MIN_EXAMS,
  INSTALL_PROMPT_MIN_SESSIONS,
  INSTALL_PROMPT_RESHOW_DAYS,
  TRANSFER_ATTEMPTS,
  TRANSFER_MAX_CHARS,
} from '@trainer/core/config/defaults';

/**
 * Safety limits for pasted transfer codes (GRD-A-11). Not START values: they only bound hostile
 * input. A real code is under 32 KB (`TRANSFER_MAX_CHARS`); `makeTransferCode` refuses to produce
 * anything these limits would reject.
 */
export const TRANSFER_CODE_MAX_CHARS = 256 * 1024;
export const TRANSFER_INFLATE_MAX_BYTES = 8 * 1024 * 1024;

/** Schema version of the IndexedDB database `trainer` (Appendix A.3). */
export const DB_NAME = 'trainer';
export const DB_VERSION = 2;

export function dayNumber(epochMs: number): number {
  return Math.floor((epochMs - DAY_EPOCH_MS) / DAY_MS);
}
