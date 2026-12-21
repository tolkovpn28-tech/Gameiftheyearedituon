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

  // --- MAIN MENU (responsive for both desktop & short phone-landscape screens!) ---
  if (hud.phase === 'menu') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex items-center px-5 py-3 sm:px-10 sm:py-5 lg:px-16 overflow-hidden"
        style={{
          background:
            'linear-gradient(92deg, rgba(4,7,10,0.92) 0%, rgba(4,7,10,0.72) 42%, rgba(4,7,10,0.14) 100%)',
        }}
      >
        {showSettings ? (
          <div className="w-full flex items-center justify-center">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div className="flex flex-col justify-between h-full max-h-[540px] w-full max-w-xl py-1 sm:py-3">
            {/* Top metadata line */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs font-mono-num text-[#c99d57] tracking-widest uppercase">
              <span>ГЛАВА 1</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>24.10.2007</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>03:17</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>ЗАВОД №13</span>
            </div>

            {/* Center title & atmospheric synopsis */}
            <div className="flex flex-col gap-2 sm:gap-4 my-auto py-1">
              <h1
                className="font-display leading-[0.98] tracking-wide text-[#ece7dc]"
                style={{
                  fontSize: 'clamp(1.75rem, min(6.2vw, 11.2vh), 4.25rem)',
                  textShadow: '0 6px 28px rgba(0, 0, 0, 0.75)',
                }}
              >
                ДЕНИС:
                <br />
                <span className="text-[#c99d57]">ПОСЛЕДНЯЯ</span> СМЕНА
              </h1>

              <p
                className="text-[#c4ccd1] leading-snug sm:leading-relaxed max-w-md"
                style={{ fontSize: 'clamp(0.76rem, min(1.8vw, 3.2vh), 0.98rem)' }}
              >
                Связь с ночной бригадой оборвалась в 03:17. Ворота проходной заперты изнутри,
                домны ещё тлеют — и в темноте цеха кто-то ходит.
              </p>

              {/* Clean bordered action bar (never wraps awkwardly or floats unstyled) */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() => onStartGame(true)}
                  className="px-5 py-2 sm:px-7 sm:py-3 font-display text-xs sm:text-sm tracking-wider bg-[#bf2c24] text-[#ece7dc] border border-[#ff6b5c]/35 hover:bg-[#d6362c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{ borderRadius: '2px' }}
                >
                  Начать смену
                </button>
                <button
                  type="button"
                  onClick={() => onStartGame(false)}
                  className="px-4 py-2 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium border border-[#c99d57]/50 text-[#ece7dc] bg-[#0b1116]/90 hover:bg-[#162029] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{ borderRadius: '2px' }}
                >
                  Без вступления
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="px-4 py-2 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium border border-white/22 text-[#dce2e6] bg-[#0b1116]/85 hover:border-[#c99d57]/60 hover:text-[#ece7dc] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{ borderRadius: '2px' }}
                >
                  Настройки
                </button>
                <PWAInstallButton />
              </div>
            </div>

            {/* Bottom compact record strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-2 text-[10px] sm:text-xs font-mono-num text-[#98a2ab] border-t border-white/12">
              <span>Записки: {hud.notesRead}/{hud.notesTotal}</span>
              {hud.bestTimeSeconds !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6fe39c]">Рекорд: {formatTime(hud.bestTimeSeconds)}</span>
                </>
              )}
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline text-[#7a868e]">ПК / Android</span>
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
    const blackout = hud.jumpscareProgress > 0.87 ? (hud.jumpscareProgress - 0.87) / 0.13 : 0;
    const impactFlash = hud.jumpscareProgress < 0.08 ? (1 - hud.jumpscareProgress / 0.08) * 0.45 : 0;
    const edgePulse = 0.28 + hud.jumpscareFlash * 0.42;
    return (
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        {/* Edge-only crimson framing so Denis's face, eyes & jaw remain 100% visible in center! */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 68% at center, rgba(0, 0, 0, 0) 40%, rgba(165, 14, 8, ${(edgePulse * 0.55).toFixed(2)}) 78%, rgba(10, 0, 0, 0.92) 100%)`,
          }}
        />
        {impactFlash > 0.01 && (
          <div
            className="absolute inset-0"
            style={{ background: `rgba(255, 224, 210, ${impactFlash.toFixed(2)})` }}
          />
        )}
        {/* Subtle CRT scanlines */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 1px, transparent 1px, transparent 4px)',
          }}
        />
        {/* Hard slam to black right before death screen appears */}
        {blackout > 0 && (
          <div
            className="absolute inset-0 bg-[#050101]"
            style={{ opacity: Math.min(1, blackout * 1.15) }}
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
