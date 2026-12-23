import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'metro-weather-pwa-dismissed';
const INSTALLED_STORAGE_KEY = 'metro-weather-pwa-installed';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const navigatorStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return mediaStandalone || navigatorStandalone;
}

function detectPlatform() {
  if (typeof window === 'undefined') {
    return { isIOS: false, isIOSSafari: false, isAndroid: false };
  }
  const ua = window.navigator.userAgent || '';
  const platform = window.navigator.platform || '';
  const maxTouchPoints = window.navigator.maxTouchPoints || 0;

  const isIPadOS = platform === 'MacIntel' && maxTouchPoints > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  return {
    isIOS,
    isIOSSafari: isIOS && isSafari,
    isAndroid,
  };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (detectStandalone()) return true;
    return readStorage(INSTALLED_STORAGE_KEY) === 'true';
  });
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [hasDismissed, setHasDismissed] = useState<boolean>(
    () => readStorage(DISMISS_STORAGE_KEY) === 'true'
  );
  const [justInstalled, setJustInstalled] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [platform] = useState(() => detectPlatform());

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const reloadingForUpdateRef = useRef(false);

  // Register Service Worker & listen for application updates
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isHttp = window.location.protocol === 'https:' || window.location.protocol === 'http:';
    if (!isHttp) return;

    let registration: ServiceWorkerRegistration | undefined;
    let isMounted = true;

    const onControllerChange = () => {
      if (reloadingForUpdateRef.current) {
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const trackInstallingWorker = (worker: ServiceWorker) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller && isMounted) {
          waitingWorkerRef.current = worker;
          setUpdateAvailable(true);
        }
      });
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (!isMounted) return;
        registration = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorkerRef.current = reg.waiting;
          setUpdateAvailable(true);
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            trackInstallingWorker(newWorker);
          }
        });
      })
      .catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });

    // Check periodically for updated service worker when user returns to tab
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && registration) {
        registration.update().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Track standalone mode & native install events
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      setIsStandalone(e.matches);
      if (e.matches) {
        setIsInstalled(true);
        writeStorage(INSTALLED_STORAGE_KEY, 'true');
      }
    };
    mediaQuery?.addEventListener('change', onDisplayModeChange);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setJustInstalled(true);
      writeStorage(INSTALLED_STORAGE_KEY, 'true');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mediaQuery?.removeEventListener('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Auto-hide installed confirmation toast after 5 seconds
  useEffect(() => {
    if (!justInstalled) return;
    const id = window.setTimeout(() => setJustInstalled(false), 5000);
    return () => window.clearTimeout(id);
  }, [justInstalled]);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        writeStorage(INSTALLED_STORAGE_KEY, 'true');
        return 'accepted';
      }
      setHasDismissed(true);
      writeStorage(DISMISS_STORAGE_KEY, 'true');
      return 'dismissed';
    } catch {
      setDeferredPrompt(null);
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setHasDismissed(true);
    writeStorage(DISMISS_STORAGE_KEY, 'true');
  }, []);

  const applyUpdate = useCallback(() => {
    const waiting = waitingWorkerRef.current;
    if (!waiting) {
      window.location.reload();
      return;
    }
    reloadingForUpdateRef.current = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  const isEligibleForAutoPrompt =
    !isInstalled && !isStandalone && !hasDismissed && (Boolean(deferredPrompt) || platform.isIOSSafari);

  return {
    canPromptNatively: Boolean(deferredPrompt),
    isInstalled: isInstalled || isStandalone,
    isStandalone,
    isIOS: platform.isIOS,
    isIOSSafari: platform.isIOSSafari,
    isAndroid: platform.isAndroid,
    hasDismissed,
    isEligibleForAutoPrompt,
    justInstalled,
    updateAvailable,
    install,
    dismiss,
    applyUpdate,
    dismissUpdate,
  };
}
