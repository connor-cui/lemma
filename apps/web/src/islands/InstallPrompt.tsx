// InstallPrompt (§10.7 item 2): on iOS/iPadOS Safari, after the 2nd session or the 1st saved exam, a
// dismissible card with the Share → Add to Home Screen steps; on Chromium, a deferred
// beforeinstallprompt drives an *Install* button. Dismissed cards return after 30 days, at most once.
import { useEffect, useRef, useState } from 'preact/hooks';

interface DeferredPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPrompt() {
  const deferred = useRef<DeferredPrompt | null>(null);
  const [kind, setKind] = useState<'ios_card' | 'chromium_button' | null>(null);

  useEffect(() => {
    let alive = true;
    const decide = async () => {
      try {
        const lib = await import('../lib/storage');
        const d = await lib.installDecision(deferred.current !== null);
        if (alive) setKind(d.show ? d.kind : null);
      } catch {
        // No IndexedDB: no prompt.
      }
    };
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred.current = e as DeferredPrompt;
      void decide();
    };
    const onInstalled = () => {
      setKind(null);
      void import('../lib/storage').then((lib) => lib.installed()).catch(() => undefined);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    void decide();
    return () => {
      alive = false;
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function dismiss() {
    setKind(null);
    const lib = await import('../lib/storage');
    await lib.dismissInstall();
  }

  if (kind === 'chromium_button') {
    return (
      <div class="install-card" data-testid="install-prompt">
        <p>Install the app so your progress stays on this device.</p>
        <div class="btn-row">
          <button
            type="button"
            class="btn"
            onClick={async () => {
              const ev = deferred.current;
              if (!ev) return;
              deferred.current = null;
              await ev.prompt();
              setKind(null);
            }}
          >
            Install
          </button>
          <button type="button" class="btn-tertiary" onClick={dismiss}>
            Not now
          </button>
        </div>
      </div>
    );
  }
  if (kind === 'ios_card') {
    return (
      <div class="install-card" data-testid="install-prompt">
        <p>Add to your Home Screen so Safari doesn't erase your progress after a week away.</p>
        <ol>
          <li>Tap the Share button in Safari's toolbar.</li>
          <li>Choose Add to Home Screen, then Add.</li>
          <li>
            The Home Screen app starts empty: it keeps its own copy. To bring your answers over, make a
            transfer code in <a href="/settings#move">Settings</a> here in Safari, then paste it in the app's
            Settings.
          </li>
        </ol>
        <button type="button" class="btn-tertiary" onClick={dismiss}>
          Dismiss
        </button>
      </div>
    );
  }
  return null;
}
