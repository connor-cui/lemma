// Settings → Local data and the install prompt (§10.7). Loaded with a dynamic import() from the islands.
import './zod-csp';
import { attemptCount } from '@trainer/local/attempts';
import { backupFilename, exportBackup, recordBackupDownloaded, serializeBackup } from '@trainer/local/backup';
import {
  currentPlatformEnv,
  dismissInstallPrompt,
  recordInstalled,
  recordSessionStart,
  shouldShowInstallPrompt,
} from '@trainer/local/install';
import { onLaunch, persistenceStatus, requestPersistence } from '@trainer/local/persistence';
import { db } from './local';

export async function status() {
  const d = await db();
  const [st, attempts] = await Promise.all([persistenceStatus(d), attemptCount(d)]);
  return { ...st, attempts, standalone: currentPlatformEnv().standalone };
}

export async function askPersistence() {
  return requestPersistence(await db(), { reason: 'manual' });
}

/** Builds the backup file (§10.7 item 5) and hands it to the browser as a download. */
export async function downloadBackup(): Promise<string> {
  const d = await db();
  const now = Date.now();
  const text = serializeBackup(await exportBackup(d, { now }));
  const name = backupFilename(now);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await recordBackupDownloaded(d, now);
  return name;
}

const SESSION_FLAG = 'trainer.session-counted';

/** Counts a session once per browser session and requests persistence on first standalone launch. */
export async function installDecision(hasDeferredPrompt: boolean) {
  const d = await db();
  try {
    if (!sessionStorage.getItem(SESSION_FLAG)) {
      sessionStorage.setItem(SESSION_FLAG, '1');
      await recordSessionStart(d);
    }
  } catch {
    // sessionStorage can be unavailable; the count is only a heuristic.
  }
  await onLaunch(d);
  return shouldShowInstallPrompt(d, { ...currentPlatformEnv(), hasDeferredPrompt });
}

export async function dismissInstall() {
  await dismissInstallPrompt(await db());
}

export async function installed() {
  await recordInstalled(await db());
}
