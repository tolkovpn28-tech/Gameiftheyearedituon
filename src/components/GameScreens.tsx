import { useState } from 'react';
import type { GameHudState, GameSettings, GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface GameScreensProps {
  hud: GameHudState;
  settings: GameSettings;
  onStartGame: (withCutscene: boolean) => void;
  onContinueSaved: () => void;
  onRestartCheckpoint: () => void;
  onResume: () => void;
  onReturnToMenu: () => void;
  onUpdateSettings: (next: GameSettings) => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameScreens({
  hud,
  settings,
  onStartGame,
  onContinueSaved,
  onRestartCheckpoint,
  onResume,
  onReturnToMenu,
  onUpdateSettings,
}: GameScreensProps) {
  const [showSettings, setShowSettings] = useState(false);

  const renderSettingsPanel = () => (
    <div
      className="flex flex-col gap-5 w-full max-w-md max-h-[82vh] overflow-y-auto p-6 sm:p-8 border border-[#e6ddd0]/15"
      style={{ backgroundColor: 'rgba(11, 14, 17, 0.96)' }}
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#e6ddd0]/12">
        <h2 className="font-display text-2xl text-[#e6ddd0]">Настройки</h2>
        <button
          type="button"
          onClick={() => setShowSettings(false)}
          className="text-xs text-[#c49650] hover:text-[#e6ddd0] cursor-pointer whitespace-nowrap shrink-0"
        >
          Готово
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-[#8f969c]">Качество графики</span>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onUpdateSettings({ ...settings, quality: q })}
              className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.quality === q
                  ? 'bg-[#e6ddd0] text-[#0b0e11]'
                  : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
              }`}
            >
              {q === 'low' ? 'Низкое' : q === 'medium' ? 'Среднее' : 'Высокое'}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <div className="flex justify-between text-xs">
          <span className="text-[#8f969c]">Громкость</span>
          <span className="font-mono-num text-[#e6ddd0]">{Math.round(settings.volume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.volume}
          onChange={(e) => onUpdateSettings({ ...settings, volume: Number(e.target.value) })}
          className="steel-slider w-full"
        />
      </label>

      <label className="flex flex-col gap-2">
        <div className="flex justify-between text-xs">
          <span className="text-[#8f969c]">Чувствительность мыши</span>
          <span className="font-mono-num text-[#e6ddd0]">{settings.sensitivity.toFixed(1)}×</span>
        </div>
        <input
          type="range"
          min={0.4}
          max={2.0}
          step={0.1}
          value={settings.sensitivity}
          onChange={(e) => onUpdateSettings({ ...settings, sensitivity: Number(e.target.value) })}
          className="steel-slider w-full"
        />
      </label>

      <label className="flex flex-col gap-2">
        <div className="flex justify-between text-xs">
          <span className="text-[#8f969c]">Угол обзора (FOV)</span>
          <span className="font-mono-num text-[#e6ddd0]">{Math.round(settings.fov)}°</span>
        </div>
        <input
          type="range"
          min={65}
          max={90}
          step={1}
          value={settings.fov}
          onChange={(e) => onUpdateSettings({ ...settings, fov: Number(e.target.value) })}
          className="steel-slider w-full"
        />
      </label>

      <div className="flex flex-col gap-3 pt-2 border-t border-[#e6ddd0]/10">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#e6ddd0]">Озвучка реплик</span>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, voiceEnabled: !settings.voiceEnabled })}
            className={`text-xs font-medium cursor-pointer transition-colors ${
              settings.voiceEnabled ? 'text-[#69b88a]' : 'text-[#8f969c]'
            }`}
          >
            {settings.voiceEnabled ? 'Включена' : 'Выключена'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[#e6ddd0]">Субтитры</span>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, subtitlesEnabled: !settings.subtitlesEnabled })}
            className={`text-xs font-medium cursor-pointer transition-colors ${
              settings.subtitlesEnabled ? 'text-[#69b88a]' : 'text-[#8f969c]'
            }`}
          >
            {settings.subtitlesEnabled ? 'Включены' : 'Выключены'}
          </button>
        </div>
      </div>
    </div>
  );

  // Main menu: clean asymmetric Soviet-industrial editorial composition over live 3D scene
  if (hud.phase === 'menu') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex items-center px-6 py-6 sm:px-12 lg:px-20 overflow-hidden"
        style={{
          background:
            'linear-gradient(100deg, rgba(6,8,10,0.92) 0%, rgba(7,9,11,0.74) 40%, rgba(7,9,11,0.18) 72%, rgba(5,6,8,0.14) 100%)',
        }}
      >
        {showSettings ? (
          <div className="relative z-10 w-full flex items-center justify-center">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-between h-full max-h-[540px] w-full max-w-xl py-2 sm:py-4">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8f969c]">
              <span>24 октября 2007</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">03:17</span>
              <span aria-hidden="true">·</span>
              <span>Ночная смена</span>
            </div>

            <div className="flex flex-col gap-4 my-auto">
              <div className="flex flex-col gap-1">
                <h1
                  className="font-display leading-[0.95] text-[#e6ddd0] tracking-tight"
                  style={{
                    fontSize: 'clamp(2.5rem, min(7vw, 12vh), 5.25rem)',
                    textWrap: 'balance',
                  }}
                >
                  Завод №13
                </h1>
                <p className="font-display text-lg sm:text-2xl text-[#c49650] tracking-wide">
                  Денис: Последняя смена
                </p>
              </div>

              <p className="text-sm sm:text-[15px] text-[#aeb4b9] leading-relaxed max-w-md">
                Связь с ночной бригадой оборвалась. Проходная заперта изнутри,
                под цехами тянет гарью и озоном — дойди до конца смены и узнай,
                что скрывает Шахта −2.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {hud.hasSave && (
                  <button
                    type="button"
                    onClick={onContinueSaved}
                    className="px-7 py-3 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Продолжить смену
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartGame(true)}
                  className={
                    hud.hasSave
                      ? 'px-5 py-3 text-sm font-medium text-[#e6ddd0] border border-[#e6ddd0]/25 hover:border-[#c49650] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                      : 'px-7 py-3 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                  }
                >
                  {hud.hasSave ? 'Новая смена' : 'Начать смену'}
                </button>
                {!hud.hasSave && (
                  <button
                    type="button"
                    onClick={() => onStartGame(false)}
                    className="px-4 py-3 text-sm font-medium text-[#e6ddd0] border border-[#e6ddd0]/25 hover:border-[#c49650] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Без вступления
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="px-3 py-3 text-sm text-[#a6adb3] hover:text-[#e6ddd0] border-b border-transparent hover:border-[#c49650] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Настройки
                </button>
                <PWAInstallButton />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-[#8f969c] border-t border-[#e6ddd0]/12">
              <span className="font-mono-num">Записки {hud.notesRead}/{hud.notesTotal}</span>
              {hud.bestTimeSeconds !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#69b88a]">Рекорд {formatTime(hud.bestTimeSeconds)}</span>
                </>
              )}
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">Примерное время: 30–35 минут</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Pause menu
  if (hud.phase === 'paused') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4">
        {showSettings ? (
          renderSettingsPanel()
        ) : (
          <div
            className="flex flex-col items-stretch gap-3 w-full max-w-sm p-8 border border-[#e6ddd0]/15"
            style={{ backgroundColor: 'rgba(11, 14, 17, 0.96)' }}
          >
            <div className="pb-4 mb-1 border-b border-[#e6ddd0]/12">
              <h2 className="font-display text-3xl text-[#e6ddd0]">Пауза</h2>
              <div className="flex items-center gap-2 text-xs text-[#8f969c] mt-1">
                <span>{hud.zoneName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{formatTime(hud.elapsedSeconds)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onResume}
              className="py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer"
            >
              Продолжить
            </button>
            {hud.checkpointAvailable && (
              <button
                type="button"
                onClick={onRestartCheckpoint}
                className="py-2.5 text-sm text-[#e6ddd0] border border-[#e6ddd0]/20 hover:border-[#c49650] transition-colors cursor-pointer"
              >
                К контрольной точке
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="py-2.5 text-sm text-[#c7cbcf] hover:text-white border border-transparent hover:border-[#e6ddd0]/15 transition-colors cursor-pointer"
            >
              Настройки
            </button>
            <button
              type="button"
              onClick={() => onStartGame(false)}
              className="py-2.5 text-sm text-[#c7cbcf] hover:text-white transition-colors cursor-pointer"
            >
              Начать сначала
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="py-2 text-xs text-[#8f969c] hover:text-[#e6ddd0] border-t border-[#e6ddd0]/10 pt-3 mt-1 transition-colors cursor-pointer"
            >
              В главное меню
            </button>
          </div>
        )}
      </div>
    );
  }

  // Jumpscare framing
  if (hud.phase === 'jumpscare') {
    const p = hud.jumpscareProgress;
    const blackout = p > 0.78 ? (p - 0.78) / 0.22 : 0;
    const impactHit = p < 0.032 || (p > 0.19 && p < 0.215);
    const impactAlpha = impactHit ? (p < 0.032 ? 0.26 : 0.12) : 0;
    const edgePulse = 0.28 + hud.jumpscareFlash * 0.34;
    return (
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 72% at center, rgba(0,0,0,0) 44%, rgba(140,16,10,${(edgePulse * 0.52).toFixed(2)}) 78%, rgba(6,0,0,0.9) 100%)`,
          }}
        />
        {impactAlpha > 0.01 && (
          <div
            className="absolute inset-0"
            style={{
              background:
                p < 0.032
                  ? `rgba(255,228,200,${impactAlpha.toFixed(2)})`
                  : `rgba(184,34,24,${impactAlpha.toFixed(2)})`,
            }}
          />
        )}
        {blackout > 0 && (
          <div
            className="absolute inset-0 bg-[#040000]"
            style={{ opacity: Math.min(1, blackout * blackout * 1.35) }}
          />
        )}
      </div>
    );
  }

  // Caught screen with checkpoint respawn
  if (hud.phase === 'caught') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-end pb-16 px-6"
        style={{
          background:
            'linear-gradient(180deg, rgba(44,8,8,0.22) 0%, rgba(12,4,4,0.88) 70%, rgba(6,2,2,0.97) 100%)',
        }}
      >
        <h2 className="font-display text-5xl sm:text-6xl text-[#d4493b] tracking-tight mb-3">
          {hud.denisForm === 'monster' ? 'Конец смены' : 'Пойман'}
        </h2>
        <p className="text-sm sm:text-base text-[#e6ddd0]/90 text-center max-w-md mb-6">
          {hud.denisForm === 'monster'
            ? '«Теперь ты останешься здесь навсегда, Саня.»'
            : '«С этого завода живым никто не уходит.»'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#b8aca8] mb-7">
          <span>Время {formatTime(hud.elapsedSeconds)}</span>
          <span aria-hidden="true">·</span>
          <span>Предохранители {hud.fusesCollected}/{hud.fusesTotal}</span>
          <span aria-hidden="true">·</span>
          <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {hud.checkpointAvailable && (
            <button
              type="button"
              onClick={onRestartCheckpoint}
              className="px-6 py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              С контрольной точки
            </button>
          )}
          <button
            type="button"
            onClick={() => onStartGame(false)}
            className={`px-6 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hud.checkpointAvailable
                ? 'border border-[#e6ddd0]/25 text-[#e6ddd0] hover:border-[#c49650]'
                : 'bg-[#b83228] text-[#e6ddd0] hover:bg-[#cc3a2f]'
            }`}
          >
            Начать сначала
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="px-5 py-2.5 text-sm text-[#a6adb3] hover:text-[#e6ddd0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            В меню
          </button>
        </div>
      </div>
    );
  }

  // Deep descent ending + rolling Russian credits
  if (hud.phase === 'escaped') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col justify-between overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(36, 12, 12, 0.86) 0%, rgba(7, 5, 6, 0.96) 58%, rgba(3, 3, 4, 1) 100%)',
        }}
      >
        <style>{`
          @keyframes factoryCreditsRoll {
            0% { transform: translateY(42vh); }
            100% { transform: translateY(-100%); }
          }
          .factory-credits-track {
            animation: factoryCreditsRoll 28s linear forwards;
          }
        `}</style>

        <div
          className="relative z-20 flex items-center justify-between px-6 sm:px-12 pt-6 pb-4 text-xs text-[#8f969c]"
          style={{
            background: 'linear-gradient(to bottom, rgba(3,3,4,0.96) 0%, rgba(3,3,4,0) 100%)',
          }}
        >
          <span>24 октября 2007 · Шахта −2</span>
          <span>Глава I завершена</span>
        </div>

        <div className="relative flex-1 overflow-hidden flex justify-center px-6">
          <div className="factory-credits-track flex flex-col items-center text-center gap-10 max-w-xl pb-24">
            <div className="flex flex-col items-center gap-4">
              <h2 className="font-display text-4xl sm:text-6xl text-[#e6ddd0] tracking-tight">
                Саня не ушёл
              </h2>
              <p className="text-sm sm:text-base text-[#cfc6ba] leading-relaxed">
                Монстр Денис остался под плитой пресса ЭП-13, но ворота проходной
                наглухо завалены. Вместо побега Саня спускается ниже — в красный
                воздух Шахты −2, туда, откуда на самом деле начался Завод №13.
              </p>
            </div>

            <div className="flex flex-col gap-1 text-sm text-[#c49650]">
              <span className="font-display text-xl">Завод №13 — Последняя смена</span>
              <span className="text-xs text-[#8f969c]">Финал первой главы</span>
            </div>

            <div className="flex flex-col gap-6 text-sm text-[#ddd5c9]">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Действующие лица</span>
                <span>Саня — слесарь ночной смены</span>
                <span>Денчик — бригадир / угроза цехов</span>
                <span>Завод №13 — закрытый объект</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Пройденные сектора</span>
                <span>Главный цех · Котельная · РМЦ · Насосная</span>
                <span>Подстанция · Склад металла</span>
                <span>Узел КИПиА (изолятор давления)</span>
                <span>Слесарный · Токарный · Прессовый зал</span>
                <span className="text-[#d4493b]">Шахта −2 · Глубина</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Атмосфера и звук</span>
                <span>Процедурный промышленный звук Web Audio</span>
                <span>Шесть архивных кассет и радиолокатор МД-13</span>
              </div>

              <div className="flex flex-col gap-1 pt-2">
                <span>Спасибо за прохождение ночной смены.</span>
                <span className="text-[#8f969c]">В глубине всё ещё кто-то дышит.</span>
              </div>
            </div>

            <div className="pt-4 font-display text-2xl sm:text-3xl text-[#d4493b] tracking-wide">
              Продолжение следует
            </div>
          </div>
        </div>

        <div
          className="relative z-20 flex flex-col items-center gap-4 px-6 pb-8 pt-8"
          style={{
            background: 'linear-gradient(to top, rgba(3,3,4,0.98) 45%, rgba(3,3,4,0) 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#b8afa5]">
            <span>Время {formatTime(hud.elapsedSeconds)}</span>
            <span aria-hidden="true">·</span>
            <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
            <span aria-hidden="true">·</span>
            <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
            {hud.bestTimeSeconds !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#c49650]">Рекорд {formatTime(hud.bestTimeSeconds)}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onStartGame(false)}
              className="px-6 py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer"
            >
              Сыграть снова
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="px-5 py-2.5 text-sm text-[#e6ddd0] border border-[#e6ddd0]/25 hover:border-[#c49650] transition-colors cursor-pointer"
            >
              В меню
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
