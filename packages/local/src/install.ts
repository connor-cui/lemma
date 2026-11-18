/**
 * Standalone detection and install-prompt eligibility (§10.7 items 1–2).
 */
import type { TrainerDb } from './db';
import {
  DAY_MS,
  INSTALL_PROMPT_MAX_DISMISSALS,
  INSTALL_PROMPT_MIN_EXAMS,
  INSTALL_PROMPT_MIN_SESSIONS,
  INSTALL_PROMPT_RESHOW_DAYS,
} from './defaults';
import { getMeta, updateMeta } from './meta';
import type { InstallState } from './schema';

export interface PlatformEnv {
  userAgent: string;
  maxTouchPoints: number;
  /** Running as an installed app (display-mode standalone, or iOS `navigator.standalone`). */
  standalone: boolean;
  /** A `beforeinstallprompt` event was captured and deferred (Chromium). */
  hasDeferredPrompt?: boolean;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

/** True when the page runs as a Home Screen / installed app. */
export function isStandalone(win: Window | undefined = globalThis.window): boolean {
  if (!win) return false;
  const nav = win.navigator as NavigatorWithStandalone | undefined;
  if (nav?.standalone === true) return true;
  try {
    return (
      win.matchMedia?.('(display-mode: standalone)').matches === true ||
      win.matchMedia?.('(display-mode: fullscreen)').matches === true ||
      win.matchMedia?.('(display-mode: minimal-ui)').matches === true
    );
  } catch {
    return false;
  }
}

export function currentPlatformEnv(win: Window | undefined = globalThis.window): PlatformEnv {
  const nav = win?.navigator;
  return {
    userAgent: nav?.userAgent ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    standalone: isStandalone(win),
  };
}

/** iPhone/iPod/iPad, including iPadOS 13+ which reports a Mac user agent with touch points. */
export function isIOSDevice(env: Pick<PlatformEnv, 'userAgent' | 'maxTouchPoints'>): boolean {
  if (/\b(iPhone|iPod|iPad)\b/.test(env.userAgent)) return true;
  return /\bMacintosh\b/.test(env.userAgent) && env.maxTouchPoints > 1;
}

/**
 * iOS/iPadOS Safari itself (not Chrome/Firefox/Edge for iOS or an in-app web view). Those other
 * shells share WebKit's storage rules, but the card's Share → Add to Home Screen steps are Safari's.
 */
export function isIOSSafari(env: Pick<PlatformEnv, 'userAgent' | 'maxTouchPoints'>): boolean {
  if (!isIOSDevice(env)) return false;
  const ua = env.userAgent;
  if (/\b(CriOS|FxiOS|EdgiOS|OPiOS|GSA|YaBrowser|DuckDuckGo)\//.test(ua)) return false;
  if (/\b(FBAN|FBAV|Instagram|Line|Twitter|LinkedInApp)\b/.test(ua)) return false;
  return /\bSafari\//.test(ua) && /\bVersion\//.test(ua);
}

export type InstallPromptKind = 'ios_card' | 'chromium_button';

export interface InstallPromptDecision {
  show: boolean;
  kind: InstallPromptKind | null;
  reason:
    | 'standalone'
    | 'installed'
    | 'not_yet'
    | 'dismissed_recently'
    | 'dismissed_max'
    | 'unsupported_browser'
    | 'eligible';
}

/**
 * §10.7 item 2: on iOS/iPadOS Safari outside standalone mode, after the 2nd session or the 1st
 * saved exam, show the dismissible card. A dismissed card returns after 30 days, at most once.
 * On Chromium, a deferred `beforeinstallprompt` drives an Install button.
 */
export function installPromptEligibility(
  env: PlatformEnv,
  st: InstallState,
  now: number,
): InstallPromptDecision {
  if (env.standalone) return { show: false, kind: null, reason: 'standalone' };
  if (st.installed) return { show: false, kind: null, reason: 'installed' };
  if (!isIOSSafari(env)) {
    if (env.hasDeferredPrompt) return { show: true, kind: 'chromium_button', reason: 'eligible' };
    return { show: false, kind: null, reason: 'unsupported_browser' };
  }
  if (st.sessions < INSTALL_PROMPT_MIN_SESSIONS && st.exams_saved < INSTALL_PROMPT_MIN_EXAMS) {
    return { show: false, kind: null, reason: 'not_yet' };
  }
  if (st.dismiss_count >= INSTALL_PROMPT_MAX_DISMISSALS)
    return { show: false, kind: null, reason: 'dismissed_max' };
  if (
    st.dismiss_count > 0 &&
    st.dismissed_at !== null &&
    now - st.dismissed_at < INSTALL_PROMPT_RESHOW_DAYS * DAY_MS
  ) {
    return { show: false, kind: null, reason: 'dismissed_recently' };
  }
  return { show: true, kind: 'ios_card', reason: 'eligible' };
}

export async function recordSessionStart(db: TrainerDb, now: number = Date.now()): Promise<InstallState> {
  const m = await updateMeta(
    db,
    (m) => ({ ...m, install: { ...m.install, sessions: m.install.sessions + 1 } }),
    now,
  );
  return m.install;
}

export async function recordExamSaved(db: TrainerDb, now: number = Date.now()): Promise<InstallState> {
  const m = await updateMeta(
    db,
    (m) => ({ ...m, install: { ...m.install, exams_saved: m.install.exams_saved + 1 } }),
    now,
  );
  return m.install;
}

export async function dismissInstallPrompt(db: TrainerDb, now: number = Date.now()): Promise<InstallState> {
  const m = await updateMeta(
    db,
    (m) => ({
      ...m,
      install: { ...m.install, dismissed_at: now, dismiss_count: m.install.dismiss_count + 1 },
    }),
    now,
  );
  return m.install;
}

export async function recordInstalled(db: TrainerDb, now: number = Date.now()): Promise<InstallState> {
  const m = await updateMeta(db, (m) => ({ ...m, install: { ...m.install, installed: true } }), now);
  return m.install;
}

export async function shouldShowInstallPrompt(
  db: TrainerDb,
  env: PlatformEnv = currentPlatformEnv(),
  now: number = Date.now(),
): Promise<InstallPromptDecision> {
  return installPromptEligibility(env, (await getMeta(db, now)).install, now);
}
