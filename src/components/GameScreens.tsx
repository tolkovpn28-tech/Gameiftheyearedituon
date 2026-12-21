import { useState } from 'react';
import type { GameHudState, GameSettings, GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface GameScreensProps {
  hud: GameHudState;
  settings: GameSettings;
  onStartGame: (withCutscene: boolean) => void;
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
  onResume,
  onReturnToMenu,
  onUpdateSettings,
}: GameScreensProps) {
  const [showSettings, setShowSettings] = useState(false);

  const renderSettingsPanel = () => (
    <div
      className="flex flex-col gap-3 w-full max-w-md max-h-[82vh] overflow-y-auto p-4 sm:p-6 border border-[#c99d57]/35"
      style={{ backgroundColor: 'rgba(9, 13, 17, 0.96)', borderRadius: '2px' }}
    >
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <h2 className="font-display text-base sm:text-lg text-[#ece7dc] tracking-wide">Настройки</h2>
        <button
          type="button"
          onClick={() => setShowSettings(false)}
          className="px-2.5 py-1 text-xs text-[#c99d57] border border-[#c99d57]/35 hover:text-[#ece7dc] hover:bg-[#c99d57]/15 cursor-pointer"
        >
          Готово
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-[#98a2ab]">Качество графики</span>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onUpdateSettings({ ...settings, quality: q })}
              className={`py-1.5 sm:py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.quality === q
                  ? 'bg-[#c99d57] text-[#0c1014] border-[#c99d57]'
                  : 'bg-[#12181d] text-[#ece7dc] border-white/15 hover:border-[#c99d57]/50'
              }`}
            >
              {q === 'low' ? 'Низкое' : q === 'medium' ? 'Среднее' : 'Высокое'}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs">
          <span className="text-[#98a2ab]">Громкость звука</span>
          <span className="font-mono-num text-[#ece7dc]">{Math.round(settings.volume * 100)}%</span>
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

      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs">
          <span className="text-[#98a2ab]">Чувствительность</span>
          <span className="font-mono-num text-[#ece7dc]">{settings.sensitivity.toFixed(1)}x</span>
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

      <div className="flex items-center justify-between pt-0.5">
        <span className="text-xs text-[#ece7dc]">Озвучка реплик (TTS)</span>
        <button
          type="button"
          onClick={() => onUpdateSettings({ ...settings, voiceEnabled: !settings.voiceEnabled })}
          className={`px-3 py-1 text-xs border cursor-pointer ${
            settings.voiceEnabled
              ? 'border-[#6fe39c]/60 text-[#6fe39c] bg-[#6fe39c]/10'
              : 'border-white/20 text-[#98a2ab] bg-transparent'
          }`}
        >
          {settings.voiceEnabled ? 'Вкл' : 'Выкл'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-[#ece7dc]">Субтитры диалогов</span>
        <button
          type="button"
          onClick={() => onUpdateSettings({ ...settings, subtitlesEnabled: !settings.subtitlesEnabled })}
          className={`px-3 py-1 text-xs border cursor-pointer ${
            settings.subtitlesEnabled
              ? 'border-[#6fe39c]/60 text-[#6fe39c] bg-[#6fe39c]/10'
              : 'border-white/20 text-[#98a2ab] bg-transparent'
          }`}
        >
          {settings.subtitlesEnabled ? 'Вкл' : 'Выкл'}
        </button>
      </div>
    </div>
  );

  // --- MAIN MENU (atmospheric Soviet industrial horror over live 3D factory scene) ---
  if (hud.phase === 'menu') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex items-center px-5 py-3 sm:px-10 sm:py-6 lg:px-16 overflow-hidden"
        style={{
          background:
            'linear-gradient(96deg, rgba(4,7,10,0.94) 0%, rgba(5,8,12,0.82) 38%, rgba(5,8,12,0.28) 68%, rgba(4,6,8,0.18) 100%)',
        }}
      >
        {/* Ultra-subtle industrial CRT scanline veil */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0.5) 1px, transparent 1px, transparent 4px)',
          }}
        />
        {/* Left amber vertical accent rule */}
        <div
          className="pointer-events-none hidden sm:block absolute left-0 top-0 bottom-0 w-1.5 opacity-85"
          style={{
            background:
              'linear-gradient(180deg, rgba(191,44,36,0) 0%, rgba(201,157,87,0.8) 22%, rgba(191,44,36,0.9) 74%, rgba(191,44,36,0) 100%)',
          }}
        />

        {showSettings ? (
          <div className="relative z-10 w-full flex items-center justify-center">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-between h-full max-h-[560px] w-full max-w-xl py-1 sm:py-4">
            {/* Top dossier line */}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs font-mono-num text-[#c99d57] tracking-[0.2em] uppercase">
                <span className="inline-block w-1.5 h-1.5 bg-[#bf2c24]" />
                <span>ГЛАВА I</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>24.10.2007</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>03:17</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-[#d4dce1]">ЗАВОД №13</span>
              </div>
              <div
                className="w-36 sm:w-48 h-[3px] opacity-85"
                style={{
                  background:
                    'repeating-linear-gradient(-45deg, #c99d57 0px, #c99d57 6px, rgba(12,16,20,0.9) 6px, rgba(12,16,20,0.9) 12px)',
                }}
              />
            </div>

            {/* Center title & atmospheric synopsis */}
            <div className="flex flex-col gap-2.5 sm:gap-4 my-auto py-1">
              <h1
                className="font-display leading-[0.94] tracking-[0.04em] text-[#f0ebe0] uppercase"
                style={{
                  fontSize: 'clamp(1.85rem, min(6.5vw, 11.4vh), 4.4rem)',
                  textShadow: '0 8px 34px rgba(0, 0, 0, 0.85), 0 0 28px rgba(191, 44, 36, 0.16)',
                }}
              >
                ДЕНИС:
                <br />
                <span className="text-[#c99d57]">ПОСЛЕДНЯЯ</span>
                <br className="hidden sm:block" />{' '}
                <span className="text-[#ece7dc]">СМЕНА</span>
              </h1>

              <p
                className="text-[#bfc8cf] leading-snug sm:leading-relaxed max-w-md border-l-2 border-[#bf2c24]/65 pl-3"
                style={{ fontSize: 'clamp(0.76rem, min(1.8vw, 3.1vh), 0.96rem)' }}
              >
                Связь с ночной бригадой оборвалась в 03:17. Ворота проходной заперты изнутри,
                домны ещё тлеют — и в темноте цеха кто-то ходит.
              </p>

              {/* Primary industrial action bar */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1.5 sm:pt-2">
                <button
                  type="button"
                  onClick={() => onStartGame(true)}
                  className="px-6 py-2.5 sm:px-8 sm:py-3.5 font-display text-xs sm:text-sm tracking-[0.12em] uppercase bg-[#bf2c24] text-[#f3eee4] border border-[#ff7b6b]/45 hover:bg-[#d8382e] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_28px_rgba(191,44,36,0.34)]"
                  style={{ borderRadius: '2px' }}
                >
                  Начать смену
                </button>
                <button
                  type="button"
                  onClick={() => onStartGame(false)}
                  className="px-4 py-2.5 sm:px-5 sm:py-3.5 text-xs sm:text-sm font-medium border border-[#c99d57]/55 text-[#ece7dc] bg-[#0b1116]/90 hover:bg-[#17212b] hover:border-[#c99d57] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                  style={{ borderRadius: '2px' }}
                >
                  Без вступления
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="px-4 py-2.5 sm:px-5 sm:py-3.5 text-xs sm:text-sm font-medium border border-white/22 text-[#d7dfe4] bg-[#0b1116]/85 hover:border-[#c99d57]/60 hover:text-[#ece7dc] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                  style={{ borderRadius: '2px' }}
                >
                  Настройки
                </button>
                <PWAInstallButton />
              </div>
            </div>

            {/* Bottom compact record strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-2.5 text-[10px] sm:text-xs font-mono-num text-[#98a2ab] border-t border-white/12">
              <span>Записки: <strong className="text-[#ece7dc] font-normal">{hud.notesRead}/{hud.notesTotal}</strong></span>
              {hud.bestTimeSeconds !== null && (
                <>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="text-[#6fe39c]">Рекорд: {formatTime(hud.bestTimeSeconds)}</span>
                </>
              )}
              <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
              <span className="hidden sm:inline text-[#7a868e]">WASD · Мышь · F · E · C · Q</span>
              <span aria-hidden="true" className="sm:hidden text-white/25">·</span>
              <span className="sm:hidden text-[#7a868e]">Сенсорное управление</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- PAUSE MENU ---
  if (hud.phase === 'paused') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4">
        {showSettings ? (
          renderSettingsPanel()
        ) : (
          <div
            className="flex flex-col items-stretch gap-4 w-full max-w-sm p-7 border border-[#c99d57]/35"
            style={{ backgroundColor: 'rgba(10, 14, 18, 0.96)', borderRadius: '2px' }}
          >
            <h2 className="font-display text-2xl text-[#ece7dc] text-center tracking-wide">Пауза</h2>
            <div className="flex justify-center gap-3 text-xs font-mono-num text-[#98a2ab] pb-2 border-b border-white/10">
              <span>{hud.zoneName}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTime(hud.elapsedSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={onResume}
              className="py-2.5 font-display text-sm tracking-wide bg-[#c99d57] text-[#0c1014] hover:bg-[#d8ad66] transition-colors cursor-pointer"
            >
              Продолжить
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="py-2.5 text-sm border border-white/15 text-[#ece7dc] hover:border-[#c99d57]/50 transition-colors cursor-pointer"
            >
              Настройки
            </button>
            <button
              type="button"
              onClick={() => onStartGame(false)}
              className="py-2.5 text-sm border border-white/15 text-[#ece7dc] hover:border-[#c99d57]/50 transition-colors cursor-pointer"
            >
              Начать заново
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="py-2 text-xs text-[#98a2ab] hover:text-[#ece7dc] transition-colors cursor-pointer"
            >
              В главное меню
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- JUMPSCARE (full-screen visceral lunge strobe BEFORE death screen!) ---
  if (hud.phase === 'jumpscare') {
    const p = hud.jumpscareProgress;
    const blackout = p > 0.78 ? (p - 0.78) / 0.22 : 0;
    const impactHit = p < 0.055 || (p > 0.175 && p < 0.21) || (p > 0.365 && p < 0.4);
    const impactAlpha = impactHit ? (p < 0.055 ? 0.62 : 0.34) : 0;
    const edgePulse = 0.36 + hud.jumpscareFlash * 0.48;
    const tearY1 = `${((Math.sin(p * 190) * 0.5 + 0.5) * 18 + 2).toFixed(1)}%`;
    const tearY2 = `${((Math.cos(p * 230) * 0.5 + 0.5) * 18 + 78).toFixed(1)}%`;
    return (
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        {/* Tightening crimson tunnel framing — center stays 100% open on Denis's screaming face! */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 58% 62% at center, rgba(0, 0, 0, 0) 32%, rgba(155, 8, 4, ${(edgePulse * 0.68).toFixed(2)}) 70%, rgba(8, 0, 0, 0.96) 100%)`,
          }}
        />
        {/* Brief high-contrast strobe impact hits */}
        {impactAlpha > 0.01 && (
          <div
            className="absolute inset-0"
            style={{
              background:
                p < 0.055
                  ? `rgba(255, 226, 210, ${impactAlpha.toFixed(2)})`
                  : `rgba(220, 28, 18, ${impactAlpha.toFixed(2)})`,
            }}
          />
        )}
        {/* Rapid VHS / signal tear bars strictly on outer top & bottom bands */}
        {hud.jumpscareFlash > 0.35 && (
          <>
            <div
              className="absolute left-0 right-0 h-2 opacity-60"
              style={{
                top: tearY1,
                background:
                  'linear-gradient(90deg, rgba(255,40,20,0.85) 0%, rgba(255,255,255,0.45) 45%, rgba(20,0,0,0.9) 100%)',
              }}
            />
            <div
              className="absolute left-0 right-0 h-3 opacity-55"
              style={{
                top: tearY2,
                background:
                  'linear-gradient(90deg, rgba(10,0,0,0.9) 0%, rgba(255,60,35,0.8) 60%, rgba(255,220,200,0.4) 100%)',
              }}
            />
          </>
        )}
        {/* CRT scanlines */}
        <div
          className="absolute inset-0 opacity-28"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.62) 0px, rgba(0,0,0,0.62) 1px, transparent 1px, transparent 3px)',
          }}
        />
        {/* Brutal slam to pitch black right before death screen */}
        {blackout > 0 && (
          <div
            className="absolute inset-0 bg-[#040000]"
            style={{ opacity: Math.min(1, blackout * blackout * 1.35) }}
          />
        )}
      </div>
    );
  }

  // --- CAUGHT ---
  if (hud.phase === 'caught') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-end pb-16 px-6"
        style={{
          background:
            'linear-gradient(180deg, rgba(60, 8, 6, 0.25) 0%, rgba(16, 4, 4, 0.88) 72%, rgba(8, 2, 2, 0.96) 100%)',
        }}
      >
        <h2 className="font-display text-4xl sm:text-6xl text-[#ef4d3d] tracking-wider mb-3">
          {hud.denisForm === 'monster' ? 'МОНСТР ДОГНАЛ' : 'ПОЙМАН'}
        </h2>
        <p className="text-sm sm:text-base text-[#ece7dc] text-center max-w-lg mb-6">
          {hud.denisForm === 'monster'
            ? '«С-САНЯ... КОНЕЦ СМЕНЫ. ТЕПЕРЬ ТЫ ОСТАНЕШЬСЯ ЗДЕСЬ НАВСЕГДА...»'
            : '«Попался, Саня! Кричи сколько влезет — с этого завода живым никто не уходит.»'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#c4b4b0] mb-6">
          <span>Время: {formatTime(hud.elapsedSeconds)}</span>
          <span aria-hidden="true">·</span>
          <span>Предохранители: {hud.fusesCollected}/{hud.fusesTotal}</span>
          <span aria-hidden="true">·</span>
          <span>Кассеты: {hud.tapesPlayed}/{hud.tapesTotal}</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onStartGame(false)}
            className="px-6 py-2.5 font-display text-sm tracking-wide bg-[#bf2c24] text-[#ece7dc] hover:bg-[#d6362c] transition-colors cursor-pointer"
          >
            Ещё попытка
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="px-5 py-2.5 text-sm border border-white/20 text-[#ece7dc] hover:bg-white/10 transition-colors cursor-pointer"
          >
            В меню
          </button>
        </div>
      </div>
    );
  }

  // --- ESCAPED ---
  if (hud.phase === 'escaped') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-center px-6"
        style={{ backgroundColor: 'rgba(6, 12, 10, 0.9)' }}
      >
        <div className="text-xs font-mono-num text-[#6fe39c] tracking-widest mb-2">
          24.10.2007 · Завод №13 · Продолжение следует
        </div>
        <h2 className="font-display text-3xl sm:text-5xl text-[#6fe39c] tracking-wider mb-3 text-center">
          ГЛАВА 1 ЗАВЕРШЕНА
        </h2>
        <p className="text-sm sm:text-base text-[#ece7dc] text-center max-w-lg mb-6">
          Саня вырвался за ворота Южной проходной, а последняя кассета ещё крутится в голове.
          Позади в цеху гремит сирена и рычит мутировавший Денчик...
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#c4d8cb] mb-8">
          <span>Время: {formatTime(hud.elapsedSeconds)}</span>
          <span aria-hidden="true">·</span>
          <span>Кассеты: {hud.tapesPlayed}/{hud.tapesTotal}</span>
          <span aria-hidden="true">·</span>
          <span>Записки: {hud.notesRead}/{hud.notesTotal}</span>
          {hud.bestTimeSeconds !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>Рекорд: {formatTime(hud.bestTimeSeconds)}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onStartGame(false)}
            className="px-6 py-2.5 font-display text-sm tracking-wide bg-[#6fe39c] text-[#07120c] hover:bg-[#82eda9] transition-colors cursor-pointer"
          >
            Сыграть снова
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="px-5 py-2.5 text-sm border border-white/20 text-[#ece7dc] hover:bg-white/10 transition-colors cursor-pointer"
          >
            В меню
          </button>
        </div>
      </div>
    );
  }

  return null;
}
