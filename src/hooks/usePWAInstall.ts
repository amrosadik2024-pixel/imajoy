import { useCallback, useEffect, useState } from 'react';

const STORAGE_APK_DOWNLOADED_KEY = 'imajoy_apk_downloaded';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __imajoyInstallPrompt?: BeforeInstallPromptEvent | null;
    __imajoyAppInstalled?: boolean;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== 'undefined' ? window.__imajoyInstallPrompt || null : null,
    );
  const [isInstalled, setIsInstalled] = useState(false);
  const [hasDownloadedApk, setHasDownloadedApk] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_APK_DOWNLOADED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isIOS, setIsIOS] = useState(false);

  const markDownloaded = useCallback(() => {
    setHasDownloadedApk(true);
    try {
      localStorage.setItem(STORAGE_APK_DOWNLOADED_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      Boolean(window.__imajoyAppInstalled);

    if (isStandalone) {
      setIsInstalled(true);
      markDownloaded();
    }

    if (window.__imajoyInstallPrompt) {
      setDeferredPrompt(window.__imajoyInstallPrompt);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvt = e as BeforeInstallPromptEvent;
      window.__imajoyInstallPrompt = promptEvt;
      setDeferredPrompt(promptEvt);
    };

    const handleAppInstalled = () => {
      window.__imajoyAppInstalled = true;
      window.__imajoyInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      markDownloaded();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [markDownloaded]);

  const install = useCallback(async () => {
    const promptEvt = deferredPrompt || window.__imajoyInstallPrompt || null;
    if (!promptEvt) return false;
    await promptEvt.prompt();
    const { outcome } = await promptEvt.userChoice;
    if (outcome === 'accepted') {
      window.__imajoyInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      markDownloaded();
      return true;
    }
    return false;
  }, [deferredPrompt, markDownloaded]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    hasDownloadedApk: isInstalled || hasDownloadedApk,
    isIOS,
    install,
    markDownloaded,
  };
}
