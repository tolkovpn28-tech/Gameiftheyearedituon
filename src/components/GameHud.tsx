import { useEffect, useState } from 'react';
import { Flashlight, Map, Pause, Volume2 } from 'lucide-react';
import type { GameHudState } from '../game/types';
import { RadarAndMap, type MapGridInfo } from './RadarAndMap';

interface GameHudProps {
  hud: GameHudState;
  grid: MapGridInfo | null;
  onToggleRadar: () => void;
  onToggleMapExpand: () => void;
  onPause: () => void;
  onCloseNote: () => void;
  onSkipCutscene: () => void;
  onInteract: () => void;
  onShout: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0);
      setIsTouch(coarse);
    };
    check();
    window.addEventListener('resize', check);
    const mq = window.matchMedia('(pointer: coarse)');
    mq.addEventListener?.('change', check);
    return () => {
      window.removeEventListener('resize', check);
      mq.removeEventListener?.('change', check);
    };
  }, []);

  return isTouch;
}

export function GameHud({
  hud,
  grid,
  onToggleRadar,
  onToggleMapExpand,
  onPause,
  onCloseNote,
  onSkipCutscene,
  onInteract,
  onShout,
}: GameHudProps) {
  const isTouch = useIsTouchDevice();

  // Intro story cutscene OR mid-Chapter 1 Monster Transformation cutscene overlay
  if ((hud.phase === 'cutscene' || hud.phase === 'transform') && hud.cutscene) {
    const isTransform = hud.phase === 'transform';
    const accentColor = isTransform ? '#ff5542' : '#d1a35a';
    const fadeOpacity = Math.max(0, Math.min(1, hud.cutscene.fade ?? 0));
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
        {/* Impact eye-blink / smooth cinema fade */}
        {fadeOpacity > 0.005 && (
          <div
            className="pointer-events-none fixed inset-0 bg-[#040608]"
            style={{ opacity: fadeOpacity }}
          />
        )}
        {/* Top soft gradient letterbox */}
        <div
          className="relative z-10 h-[13vh] min-h-[48px] w-full flex items-start justify-between px-5 sm:px-10 pt-3 sm:pt-5"
          style={{
            background: isTransform
              ? 'linear-gradient(to bottom, rgba(20,3,3,0.94) 0%, rgba(20,3,3,0.68) 62%, rgba(20,3,3,0) 100%)'
              : 'linear-gradient(to bottom, rgba(3,5,7,0.92) 0%, rgba(3,5,7,0.62) 60%, rgba(3,5,7,0) 100%)',
          }}
        >
          <div
            className="flex items-center gap-2 text-[10px] sm:text-xs font-mono-num tracking-[0.14em] uppercase"
            style={{ color: accentColor, textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
          >
            <span>{hud.cutscene.timecode}</span>
          </div>
          {!isTransform && (
            <button
              type="button"
              onClick={onSkipCutscene}
              className="pointer-events-auto px-3 py-1 text-[10px] sm:text-xs font-mono-num tracking-wider uppercase text-[#ece7dc]/85 hover:text-white border-b border-white/25 hover:border-[#d1a35a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
            >
              Пропустить
            </button>
          )}
        </div>

        {/* Bottom cinema caption gradient */}
        <div
          className="relative z-10 h-[19vh] min-h-[76px] w-full flex flex-col items-center justify-end gap-2.5 px-5 sm:px-12 pb-4 sm:pb-6"
          style={{
            background: isTransform
              ? 'linear-gradient(to top, rgba(20,3,3,0.96) 0%, rgba(20,3,3,0.7) 58%, rgba(20,3,3,0) 100%)'
              : 'linear-gradient(to top, rgba(3,5,7,0.95) 0%, rgba(3,5,7,0.68) 56%, rgba(3,5,7,0) 100%)',
          }}
        >
          <p
            className="text-center text-xs sm:text-[15px] max-w-2xl leading-relaxed font-normal tracking-[0.01em]"
            style={{
              color: isTransform ? '#ffd0c9' : '#f1ece2',
              textShadow: '0 2px 10px rgba(0,0,0,0.95)',
            }}
          >
            {hud.cutscene.caption}
          </p>
          <div className="w-40 sm:w-56 h-[1px] bg-white/15 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(hud.cutscene.progress * 100)}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase !== 'playing') return null;

  const textShadow = '0 1px 4px rgba(0,0,0,0.96), 0 0 12px rgba(0,0,0,0.72)';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Locker horizontal louver vent overlay when hiding */}
      {hud.hiding && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between bg-transparent">
          <div className="h-[24vh] w-full bg-[#06090b]" />
          <div className="flex-1 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-[6.5vh] w-full bg-[#070b0d]/95 border-y border-[#1a2428]" />
            ))}
          </div>
          <div className="h-[24vh] w-full bg-[#06090b]" />
        </div>
      )}

      {/* Subtle corner edge vignette */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 62%, rgba(2,4,6,0.42) 100%)',
        }}
      />

      {/* Subtle danger pulse edge frame */}
      {hud.dangerLevel > 0.25 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
          style={{
            boxShadow: `inset 0 0 ${Math.round(52 + hud.dangerLevel * 95)}px rgba(176, 34, 26, ${(hud.dangerLevel * 0.48).toFixed(2)})`,
          }}
        />
      )}

      {/* TOP BAR: Open cinema typography (zero chunky dark rectangles!) */}
      <div className="relative z-20 flex items-start justify-between gap-3">
        <div
          className="flex flex-col gap-0.5 pl-3 max-w-[62vw] sm:max-w-md border-l-2"
          style={{
            borderColor: hud.denisForm === 'monster' ? 'rgba(255,72,56,0.85)' : 'rgba(209,163,90,0.72)',
            textShadow,
          }}
        >
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono-num tracking-[0.1em] uppercase text-[#d1a35a]">
            <span className="truncate">{hud.zoneName}</span>
            <span className="opacity-50" aria-hidden="true">·</span>
            <span className="text-[#d7d0c2]/80">{formatTime(hud.elapsedSeconds)}</span>
            {hud.denisForm === 'monster' && (
              <>
                <span className="opacity-50" aria-hidden="true">·</span>
                <span className="text-[#ff5946] font-semibold">ТРЕВОГА</span>
              </>
            )}
          </div>
          <div className="text-[11px] sm:text-[13px] text-[#f2ede3] font-medium leading-snug line-clamp-2">
            {hud.objectiveText}
          </div>
          {!hud.powerRestored && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9px] sm:text-[10px] font-mono-num pt-0.5 tracking-wider">
              {hud.fuseCodes.map((fc) => (
                <span
                  key={fc.code}
                  className={fc.collected ? 'text-[#74e2a0] line-through opacity-75' : 'text-[#c9cfd4]/85'}
                >
                  {fc.code}
                </span>
              ))}
              <span className="text-[#e3c782]/85">
                {hud.tapesPlayed}/{hud.tapesTotal} кас.
              </span>
              <span className={hud.bolts > 0 ? 'text-[#d1a35a]' : 'text-[#848d94]/75'}>
                {hud.bolts} болт.
              </span>
            </div>
          )}
        </div>

        {/* TOP RIGHT: Minimal compact status + controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Compact bare meter strip shown on touch phones */}
          {isTouch && (
            <div
              className="flex flex-col gap-1.5 min-w-[82px] pr-1"
              style={{ textShadow }}
            >
              <div className="flex items-center gap-1.5">
                <Flashlight className="w-3 h-3 text-[#d1a35a] shrink-0" />
                <div className="h-[3px] flex-1 bg-white/18 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(hud.battery)}%`,
                      backgroundColor: hud.battery < 20 ? '#d93d32' : hud.flashlightOn ? '#d1a35a' : '#737c82',
                    }}
                  />
                </div>
                <span className="text-[9px] font-mono-num text-[#ece7dc]/90 w-6 text-right">
                  {Math.round(hud.battery)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[8px] font-mono-num text-[#74e2a0]/90 w-3 text-center">С</span>
                <div className="h-[3px] flex-1 bg-white/18 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(hud.stamina)}%`,
                      backgroundColor: hud.stamina < 25 ? '#d93d32' : '#74e2a0',
                    }}
                  />
                </div>
                <span className="text-[9px] font-mono-num text-[#9fa8b0] w-6 text-right">
                  {Math.round(hud.stamina)}
                </span>
              </div>
            </div>
          )}

          {isTouch && (
            <button
              type="button"
              onClick={onToggleMapExpand}
              aria-label="Карта"
              className="pointer-events-auto flex items-center justify-center w-9 h-9 rounded-full text-[#74e2a0] border border-[#74e2a0]/45 bg-[#080d0b]/70 active:scale-95 cursor-pointer shrink-0"
            >
              <Map className="w-4 h-4" />
            </button>
          )}

          {!isTouch && (
            <button
              type="button"
              onClick={onShout}
              disabled={hud.hiding || hud.shoutCooldown > 0}
              className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-num tracking-wide text-[#ece7dc]/85 hover:text-white border-b border-white/20 hover:border-[#d1a35a] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ textShadow }}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#d1a35a]" />
              <span>G</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPause}
            aria-label="Пауза"
            className="pointer-events-auto flex items-center justify-center gap-1.5 w-9 h-9 rounded-full sm:w-auto sm:h-auto sm:rounded-none sm:px-2.5 sm:py-1.5 text-[11px] font-mono-num tracking-wide text-[#ece7dc]/90 hover:text-white border border-white/25 sm:border-0 sm:border-b sm:border-white/20 sm:hover:border-[#d1a35a] bg-[#080b0e]/65 sm:bg-transparent transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ textShadow }}
          >
            <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#d1a35a]" />
            {!isTouch && <span className="hidden sm:inline">Пауза</span>}
          </button>
        </div>
      </div>

      {/* CENTER: Minimal crosshair dot + clean interaction prompt + breath gauge */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
        {!hud.activeNote && !hud.hiding && !hud.mapExpanded && (
          <div className="w-1 h-1 rounded-full bg-[#f5f0e6]/75 shadow-[0_0_4px_rgba(0,0,0,0.9)]" />
        )}

        {hud.interactionPrompt && !hud.hiding && !hud.activeNote && !hud.mapExpanded && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto mt-12 px-4 py-1.5 text-xs sm:text-[13px] font-medium tracking-wide text-[#f2ede3] border-b border-[#d1a35a]/80 cursor-pointer"
            style={{
              background: 'linear-gradient(to right, transparent, rgba(8,10,12,0.78) 20%, rgba(8,10,12,0.78) 80%, transparent)',
              textShadow,
            }}
          >
            {hud.interactionPrompt}
          </button>
        )}

        {hud.hiding && (
          <div
            className="pointer-events-auto mt-6 flex flex-col items-center gap-2 px-6 py-2.5"
            style={{
              background: 'linear-gradient(to right, transparent, rgba(6,9,11,0.86) 18%, rgba(6,9,11,0.86) 82%, transparent)',
              textShadow,
            }}
          >
            <span className="text-[11px] sm:text-xs font-mono-num tracking-wide text-[#ece7dc] text-center">
              {hud.breathRequired
                ? hud.holdingBreath
                  ? 'Тишина... Дыхание задержано'
                  : 'ОН РЯДОМ — зажмите [Space] / Дыхание'
                : 'В шкафу · [Space] затаить дыхание'}
            </span>
            <div className="w-40 h-[2px] bg-white/18 overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.breathLeft)}%`,
                  backgroundColor: hud.breathRequired && !hud.holdingBreath ? '#d93d32' : '#74e2a0',
                }}
              />
            </div>
            <button
              type="button"
              onClick={onInteract}
              className="mt-1 px-4 py-1.5 text-xs font-medium tracking-wide text-[#0b0e12] bg-[#d1a35a] hover:bg-[#e3b972] active:scale-95 transition-colors cursor-pointer"
            >
              [E] Выйти из шкафа
            </button>
          </div>
        )}

        {/* Mouse-lock hint ONLY on desktop non-touch browsers */}
        {!isTouch && !hud.pointerLocked && !hud.activeNote && !hud.mapExpanded && (
          <div
            className="mt-5 text-[11px] font-mono-num tracking-wider text-[#d1a35a]/85"
            style={{ textShadow }}
          >
            Кликните для обзора мышью · M — карта
          </div>
        )}
      </div>

      {/* BOTTOM: Desktop radar + Subtitles + Desktop slim corner meters */}
      <div className="relative z-20 flex items-end justify-between gap-3">
        {!isTouch ? (
          <div className="shrink-0">
            <RadarAndMap
              mode={hud.radarMode}
              expanded={hud.mapExpanded}
              blips={hud.radarBlips}
              sweepAngle={hud.radarSweepAngle}
              dangerLevel={hud.dangerLevel}
              mapData={hud.mapData}
              grid={grid}
              onToggleMode={onToggleRadar}
              onToggleExpand={onToggleMapExpand}
            />
          </div>
        ) : (
          <div className="w-24 shrink-0" />
        )}

        {/* Subtitle stream — clean open typography above touch thumb row */}
        <div className="flex-1 flex flex-col items-center justify-end gap-1.5 px-2 pb-1">
          {hud.subtitle && (
            <div
              className={`max-w-lg px-4 py-1.5 text-center ${isTouch ? 'mb-20' : 'mb-1'}`}
              style={{
                background: 'linear-gradient(to right, transparent, rgba(5,7,9,0.74) 16%, rgba(5,7,9,0.74) 84%, transparent)',
                borderBottom: hud.subtitle.urgent ? '1px solid rgba(217,61,50,0.65)' : '1px solid rgba(209,163,90,0.32)',
                textShadow,
              }}
            >
              <span
                className="text-[10px] sm:text-xs font-mono-num tracking-wider uppercase mr-1.5"
                style={{
                  color:
                    hud.subtitle.speaker === 'Монстр Денис'
                      ? '#ff4d3a'
                      : hud.subtitle.speaker === 'Денчик'
                      ? '#e07a60'
                      : hud.subtitle.speaker === 'Саня'
                      ? '#74e2a0'
                      : hud.subtitle.speaker === 'Кассета'
                      ? '#e8cb7f'
                      : '#d1a35a',
                }}
              >
                {hud.subtitle.speaker}:
              </span>
              <span className="text-[11px] sm:text-sm text-[#f2ede3]">{hud.subtitle.text}</span>
            </div>
          )}

          {!isTouch && (
            <div
              className="hidden lg:flex items-center gap-2.5 text-[10px] font-mono-num text-[#a6b0b8]/70 tracking-wider"
              style={{ textShadow }}
            >
              <span>WASD</span>
              <span aria-hidden="true">·</span>
              <span>Shift</span>
              <span aria-hidden="true">·</span>
              <span>C тихо</span>
              <span aria-hidden="true">·</span>
              <span>F фонарь</span>
              <span aria-hidden="true">·</span>
              <span>E действие</span>
              <span aria-hidden="true">·</span>
              <span>Q болт</span>
              <span aria-hidden="true">·</span>
              <span>G крик</span>
              <span aria-hidden="true">·</span>
              <span>M карта</span>
            </div>
          )}
        </div>

        {/* Desktop slim open meters (zero boxed border card!) */}
        {!isTouch && (
          <div
            className="flex flex-col gap-2 min-w-[148px] pb-1 pr-1 shrink-0"
            style={{ textShadow }}
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] font-mono-num tracking-wider">
                <span className="flex items-center gap-1.5 text-[#ece7dc]/90 uppercase">
                  <Flashlight className="w-3 h-3 text-[#d1a35a]" />
                  Фонарь
                </span>
                <span className={hud.battery < 20 ? 'text-[#ef6351]' : 'text-[#d1a35a]'}>
                  {Math.round(hud.battery)}%
                </span>
              </div>
              <div className="h-[2px] w-full bg-white/15 overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.round(hud.battery)}%`,
                    backgroundColor: hud.battery < 20 ? '#d93d32' : hud.flashlightOn ? '#d1a35a' : '#657078',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] font-mono-num tracking-wider">
                <span className="text-[#ece7dc]/85 uppercase">Силы</span>
                <span className="text-[#a4aeb6]">{Math.round(hud.stamina)}%</span>
              </div>
              <div className="h-[2px] w-full bg-white/15 overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.round(hud.stamina)}%`,
                    backgroundColor: hud.stamina < 25 ? '#d93d32' : '#74e2a0',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] font-mono-num tracking-wider text-[#9ea8b0]/85 uppercase pt-0.5">
              <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
              <span>{hud.powerRestored ? 'ТРЕВОГА' : hud.crouching ? 'ТИХО' : hud.sprinting ? 'БЕГ' : 'ШАГ'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Touch device expanded map overlay */}
      {isTouch && hud.mapExpanded && (
        <RadarAndMap
          mode="map"
          expanded={true}
          blips={hud.radarBlips}
          sweepAngle={hud.radarSweepAngle}
          dangerLevel={hud.dangerLevel}
          mapData={hud.mapData}
          grid={grid}
          onToggleMode={onToggleRadar}
          onToggleExpand={onToggleMapExpand}
        />
      )}

      {/* Archival 2007 Note Reader Modal */}
      {hud.activeNote && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4">
          <div className="w-full max-w-lg bg-[#d9ceb0] text-[#1f1b16] p-5 sm:p-7 border border-[#7c6a4a] shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between text-xs font-mono-num text-[#5c4f38] pb-2 border-b border-[#7c6a4a]/40">
              <span>{hud.activeNote.author}</span>
              <span>{hud.activeNote.date}</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl text-[#1c1712] mt-3 mb-2">
              {hud.activeNote.title}
            </h3>
            <p className="text-xs sm:text-[15px] leading-relaxed whitespace-pre-line">
              {hud.activeNote.body}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onCloseNote}
                className="px-5 py-2 text-xs font-medium tracking-wide bg-[#1b2024] text-[#ece7dc] hover:bg-[#2a3137] transition-colors cursor-pointer"
              >
                Закрыть [E]
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
