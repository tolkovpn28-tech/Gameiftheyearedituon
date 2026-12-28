/**
 * Lightweight, fault-tolerant integration wrapper for Yandex Games SDK v2.
 * Safe outside Yandex Games (local dev, AI Studio preview, standalone PWA/Electron/APK):
 * - Dynamically loads `/sdk.js` only when hosted on a Yandex domain (or `?yandex=1`).
 * - Exposes language detection (`ysdk.environment.i18n.lang`).
 * - Reports `LoadingAPI.ready()` once the 3D engine is interactive.
 * - Reports `GameplayAPI.start()` / `GameplayAPI.stop()` on play/pause transitions.
 * - Bridges `game_api_pause` / `game_api_resume` events into the game engine.
 */

interface YaGamesEnvironment {
  i18n?: {
    lang?: string;
    tld?: string;
  };
}

interface YaGamesFeatures {
  LoadingAPI?: {
    ready: () => void;
  };
  GameplayAPI?: {
    start: () => void;
    stop: () => void;
  };
}

interface YaGamesSdk {
  environment?: YaGamesEnvironment;
  features?: YaGamesFeatures;
  EVENTS?: {
    GAME_API_PAUSE?: string;
    GAME_API_RESUME?: string;
  };
  on?: (event: string, cb: () => void) => void;
  off?: (event: string, cb: () => void) => void;
}

declare global {
  interface Window {
    YaGames?: {
      init: () => Promise<YaGamesSdk>;
    };
  }
}

export function isYandexGamesHost(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const host = window.location.hostname.toLowerCase();
    if (
      host.includes('yandex.') ||
      host.endsWith('.yastatic.net') ||
      host.includes('games.s3.yandex')
    ) {
      return true;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('yandex') === '1' || params.has('app-id')) {
      return true;
    }
    if (document.referrer && document.referrer.toLowerCase().includes('yandex.')) {
      return true;
    }
  } catch {
    // Ignore cross-origin referrer errors
  }
  return false;
}

let sdkInstance: YaGamesSdk | null = null;
let initPromise: Promise<YaGamesSdk | null> | null = null;
let loadingReadySent = false;
let gameplayActive = false;
let sdkScriptPromise: Promise<boolean> | null = null;

function loadSdkScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.YaGames) {
    return Promise.resolve(true);
  }
  if (!isYandexGamesHost()) {
    return Promise.resolve(false);
  }
  if (sdkScriptPromise) {
    return sdkScriptPromise;
  }
  sdkScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-yandex-sdk="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.YaGames)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = '/sdk.js';
    script.async = true;
    script.dataset.yandexSdk = '1';
    script.onload = () => resolve(Boolean(window.YaGames));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return sdkScriptPromise;
}

export function initYandexSdk(handlers?: {
  onPause?: () => void;
  onResume?: () => void;
}): Promise<YaGamesSdk | null> {
  if (sdkInstance) {
    return Promise.resolve(sdkInstance);
  }
  if (initPromise) {
    return initPromise;
  }
  initPromise = (async () => {
    const hasScript = await loadSdkScript();
    if (!hasScript || !window.YaGames?.init) {
      return null;
    }
    try {
      const ysdk = await window.YaGames.init();
      sdkInstance = ysdk;

      const lang = ysdk.environment?.i18n?.lang;
      if (lang && typeof document !== 'undefined') {
        document.documentElement.lang = lang;
      }

      const pauseEvent = ysdk.EVENTS?.GAME_API_PAUSE ?? 'game_api_pause';
      const resumeEvent = ysdk.EVENTS?.GAME_API_RESUME ?? 'game_api_resume';
      if (ysdk.on) {
        if (handlers?.onPause) ysdk.on(pauseEvent, handlers.onPause);
        if (handlers?.onResume) ysdk.on(resumeEvent, handlers.onResume);
      }

      if (loadingReadySent) {
        try {
          ysdk.features?.LoadingAPI?.ready();
        } catch {
          // ignore
        }
      }
      return ysdk;
    } catch {
      return null;
    }
  })();
  return initPromise;
}

export function getYandexLang(): string {
  const sdkLang = sdkInstance?.environment?.i18n?.lang;
  if (sdkLang) return sdkLang;
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.slice(0, 2).toLowerCase();
  }
  return 'ru';
}

export function notifyYandexLoadingReady(): void {
  loadingReadySent = true;
  try {
    sdkInstance?.features?.LoadingAPI?.ready();
  } catch {
    // ignore
  }
}

export function notifyYandexGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  try {
    sdkInstance?.features?.GameplayAPI?.start();
  } catch {
    // ignore
  }
}

export function notifyYandexGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  try {
    sdkInstance?.features?.GameplayAPI?.stop();
  } catch {
    // ignore
  }
}
