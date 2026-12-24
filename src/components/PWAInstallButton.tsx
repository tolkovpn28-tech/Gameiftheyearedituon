import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      setDeferredPrompt(null);
      try {
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === 'accepted') {
          setIsInstalled(true);
        }
      } catch {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        className="flex items-center gap-2 px-4 py-3 text-sm font-medium border border-[#6fe39c]/45 text-[#6fe39c] bg-[#071510]/85 hover:bg-[#0e261d] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>На телефон</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Установка на телефон"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 border border-[#c99d57]/40 text-[#ece7dc] flex flex-col gap-3"
            style={{ backgroundColor: 'rgba(10, 14, 18, 0.96)', borderRadius: '2px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg text-[#c99d57]">
              Установка на телефон
            </h3>
            {isIOS ? (
              <p className="text-sm text-[#c4ccd1] leading-relaxed">
                1. Откройте ссылку игры в <strong>Safari</strong>.<br />
                2. Нажмите <strong>«Поделиться»</strong> внизу экрана.<br />
                3. Выберите <strong>«На экран „Домой“»</strong> — игра появится как отдельное приложение.
              </p>
            ) : (
              <p className="text-sm text-[#c4ccd1] leading-relaxed">
                1. Откройте ссылку игры в <strong>Chrome</strong> на Android.<br />
                2. Нажмите меню <strong>⋮</strong> в правом верхнем углу.<br />
                3. Выберите <strong>«Установить приложение»</strong> или <strong>«Добавить на главный экран»</strong>.
              </p>
            )}
            <p className="text-xs text-[#98a2ab] leading-relaxed">
              После установки игра запускается на весь экран в горизонтальном режиме с сенсорным джойстиком.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2 text-xs font-medium bg-[#c99d57] text-[#0c1014] cursor-pointer"
              >
                Понятно
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
