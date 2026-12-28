import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { assetUrl } from './game/assetUrl';
import { isYandexGamesHost } from './game/yandexSdk';
import './index.css';

// Set relative background texture URLs so CSS overlays work on both `/` and nested CDNs (Yandex Games)
const rootStyle = document.documentElement.style;
rootStyle.setProperty('--deck-plate-bg', `url("${assetUrl('assets/aistudio/deck_plate_f2bef32a.png')}")`);
rootStyle.setProperty('--vent-grate-bg', `url("${assetUrl('assets/aistudio/vent_grating_1b2cb490.png')}")`);

// Always check for new game builds automatically and reload smoothly when a new service worker takes over,
// so installed apps update in-place without uninstalling. Skip inside Yandex Games sandbox iframe.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !isYandexGamesHost()) {
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };
      // Check immediately and whenever the user returns to the app from home screen / background
      checkUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
      window.addEventListener('focus', checkUpdate);
      window.addEventListener('online', checkUpdate);
      window.setInterval(checkUpdate, 15 * 60 * 1000);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
