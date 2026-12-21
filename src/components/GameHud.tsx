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
  // Intro cutscene OR mid-Chapter 1 Monster Transformation cutscene overlay
  if ((hud.phase === 'cutscene' || hud.phase === 'transform') && hud.cutscene) {
    const isTransform = hud.phase === 'transform';
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
        <div
          className="h-[11vh] min-h-[48px] w-full flex items-center justify-between px-4 sm:px-10"
          style={{ backgroundColor: isTransform ? '#180404' : '#040608' }}
        >
          <div
            className="flex items-center gap-2 text-[11px] sm:text-xs font-mono-num"
            style={{ color: isTransform ? '#ff6b59' : 'rgba(201,157,87,0.92)' }}
          >
            <span>24.10.2007</span>
            <span aria-hidden="true">·</span>
            <span>{hud.cutscene.timecode}</span>
          </div>
          {!isTransform && (
            <button
              type="button"
              onClick={onSkipCutscene}
              className="pointer-events-auto px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-medium tracking-wide text-[#ece7dc] border border-[#c99d57]/45 bg-[#12181d] hover:bg-[#1e262e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Пропустить
            </button>
          )}
        </div>

        <div
          className="h-[14vh] min-h-[68px] w-full flex flex-col items-center justify-center gap-2 px-4 sm:px-6"
          style={{ backgroundColor: isTransform ? '#180404' : '#040608' }}
        >
          <p
            className="text-center text-xs sm:text-base max-w-2xl leading-snug"
            style={{ color: isTransform ? '#ffbfb5' : '#ece7dc' }}
          >
            {hud.cutscene.caption}
          </p>
          <div className="w-44 sm:w-56 h-[2px] bg-white/15 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(hud.cutscene.progress * 100)}%`,
                backgroundColor: isTransform ? '#ff3b28' : '#c99d57',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase !== 'playing') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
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

      {/* Subtle danger pulse edge frame */}
      {hud.dangerLevel > 0.25 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
          style={{
            boxShadow: `inset 0 0 ${Math.round(52 + hud.dangerLevel * 85)}px rgba(191, 44, 36, ${(hud.dangerLevel * 0.45).toFixed(2)})`,
          }}
        />
      )}

      {/* All objective markers are displayed solely on the radar / map (no floating 3D markers). */}

      {/* TOP BAR: Compact Zone/Objective + Radar shortcut + Pause (phone-first!) */}
      <div className="relative z-20 flex items-start justify-between gap-2">
        <div
          className="flex flex-col gap-0.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 max-w-[60vw] sm:max-w-md"
          style={{
            backgroundColor: 'rgba(8, 12, 16, 0.84)',
            border: '1px solid rgba(201, 157, 87, 0.24)',
            borderRadius: '2px',
          }}
        >
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-[#c99d57] font-mono-num truncate">
            <span className="truncate">{hud.zoneName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatTime(hud.elapsedSeconds)}</span>
            {hud.denisForm === 'monster' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#ff5a45] font-semibold">МОНСТР</span>
              </>
            )}
          </div>
          <div className="text-[11px] sm:text-sm text-[#ece7dc] font-medium leading-tight line-clamp-2">
            {hud.objectiveText}
          </div>
          {!hud.powerRestored && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] sm:text-[11px] font-mono-num pt-0.5">
              {hud.fuseCodes.map((fc) => (
                <span
                  key={fc.code}
                  className={fc.collected ? 'text-[#6fe39c] line-through' : 'text-[#b5bec4]'}
                >
                  {fc.code}:{fc.collected ? '✓' : '•'}
                </span>
              ))}
              <span className="text-[#e8cb7f]">
                Кассеты:{hud.tapesPlayed}/{hud.tapesTotal}
              </span>
              <span className={hud.bolts > 0 ? 'text-[#f2be54]' : 'text-[#7c858c]'}>
                Болты:{hud.bolts}/{hud.boltsMax}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-start gap-1.5 sm:gap-2">
          {/* Top-right compact battery & stamina strip on mobile */}
          <div
            className="hidden max-sm:flex flex-col gap-1 px-2 py-1.5 min-w-[78px]"
            style={{
              backgroundColor: 'rgba(8, 12, 16, 0.84)',
              border: '1px solid rgba(201, 157, 87, 0.24)',
              borderRadius: '2px',
            }}
          >
            <div className="flex items-center justify-between text-[9px] font-mono-num text-[#c99d57]">
              <Flashlight className="w-2.5 h-2.5" />
              <span>{Math.round(hud.battery)}%</span>
            </div>
            <div className="h-1 w-full bg-white/15">
              <div
                className="h-full"
                style={{
                  width: `${Math.round(hud.battery)}%`,
                  backgroundColor: hud.battery < 20 ? '#bf2c24' : '#c99d57',
                }}
              />
            </div>
            <div className="h-1 w-full bg-white/15">
              <div
                className="h-full"
                style={{
                  width: `${Math.round(hud.stamina)}%`,
                  backgroundColor: hud.stamina < 25 ? '#bf2c24' : '#6fe39c',
                }}
              />
            </div>
          </div>

          {/* Mobile quick map button + desktop Shout button */}
          <button
            type="button"
            onClick={onToggleMapExpand}
            aria-label="Карта"
            className="pointer-events-auto sm:hidden flex items-center justify-center w-9 h-9 text-[#6fe39c] border border-[#6fe39c]/45 bg-[#0a1410]/90 cursor-pointer shrink-0"
          >
            <Map className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onShout}
            disabled={hud.hiding || hud.shoutCooldown > 0}
            className="pointer-events-auto hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#ece7dc] border border-white/15 bg-[#0a0f14]/85 hover:border-[#c99d57]/55 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#c99d57]" />
            <span>Крик [G]</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Пауза"
            className="pointer-events-auto flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3 sm:py-2 text-xs font-medium text-[#ece7dc] border border-white/15 bg-[#0a0f14]/85 hover:border-[#c99d57]/55 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#c99d57]" />
            <span className="hidden sm:inline">Пауза</span>
          </button>
        </div>
      </div>

      {/* CENTER: Crosshair + Interaction Prompt + Breath Warning */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
        {!hud.activeNote && !hud.hiding && !hud.mapExpanded && (
          <div className="w-1.5 h-1.5 rounded-full bg-[#ece7dc]/75 border border-black/70" />
        )}

        {hud.interactionPrompt && !hud.activeNote && !hud.mapExpanded && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto mt-12 px-4 py-2 text-xs sm:text-sm font-medium tracking-wide text-[#ece7dc] border border-[#c99d57]/60 cursor-pointer"
            style={{ backgroundColor: 'rgba(10, 14, 18, 0.92)', borderRadius: '2px' }}
          >
            {hud.interactionPrompt}
          </button>
        )}

        {hud.hiding && (
          <div
            className="mt-6 flex flex-col items-center gap-1.5 px-4 py-2 border border-[#c99d57]/40"
            style={{ backgroundColor: 'rgba(8, 12, 16, 0.92)', borderRadius: '2px' }}
          >
            <span className="text-[11px] sm:text-xs font-mono-num text-[#ece7dc] text-center">
              {hud.breathRequired
                ? hud.holdingBreath
                  ? 'Тишина... Дыхание задержано'
                  : 'ОН РЯДОМ! Зажмите [Space] / Дыхание!'
                : 'Вы в шкафу · [Space] затаить дыхание'}
            </span>
            <div className="w-44 h-1.5 bg-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.breathLeft)}%`,
                  backgroundColor: hud.breathRequired && !hud.holdingBreath ? '#bf2c24' : '#6fe39c',
                }}
              />
            </div>
          </div>
        )}

        {!hud.pointerLocked && !hud.activeNote && !hud.mapExpanded && (
          <div
            className="hidden sm:block mt-4 px-3 py-1 text-[11px] text-[#c99d57]/90 border border-[#c99d57]/25"
            style={{ backgroundColor: 'rgba(8, 12, 16, 0.78)' }}
          >
            Кликните по экрану для обзора мышью · M — план с маршрутом
          </div>
        )}
      </div>

      {/* BOTTOM: Radar/Map (desktop bottom-left; mobile top-left-under-header) + Subtitles + Desktop Meters */}
      <div className="relative z-20 flex items-end justify-between gap-2 sm:gap-4">
        <div className="hidden sm:block">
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

        {/* Dynamic Subtitle Bar (visible on both desktop & mobile above thumb buttons) */}
        <div className="flex-1 flex flex-col items-center justify-end gap-1.5 px-2 pb-1">
          {hud.subtitle && (
            <div
              className="max-w-lg px-3 py-1.5 sm:px-4 sm:py-2 text-center border mb-1 max-sm:mb-32"
              style={{
                backgroundColor: 'rgba(8, 12, 16, 0.92)',
                borderColor: hud.subtitle.urgent
                  ? 'rgba(191, 44, 36, 0.72)'
                  : 'rgba(201, 157, 87, 0.34)',
                borderRadius: '2px',
              }}
            >
              <span
                className="text-[11px] sm:text-xs font-mono-num mr-1.5"
                style={{
                  color:
                    hud.subtitle.speaker === 'Монстр Денис'
                      ? '#ff3b28'
                      : hud.subtitle.speaker === 'Денчик'
                      ? '#ff7a90'
                      : hud.subtitle.speaker === 'Саня'
                      ? '#6fe39c'
                      : hud.subtitle.speaker === 'Кассета'
                      ? '#e8cb7f'
                      : '#c99d57',
                }}
              >
                {hud.subtitle.speaker}:
              </span>
              <span className="text-[11px] sm:text-sm text-[#ece7dc]">{hud.subtitle.text}</span>
            </div>
          )}

          {/* Desktop concise control hint bar */}
          <div className="hidden lg:flex items-center gap-2.5 text-[10px] font-mono-num text-[#98a2ab]/90">
            <span>WASD</span>
            <span aria-hidden="true">·</span>
            <span>Shift бег</span>
            <span aria-hidden="true">·</span>
            <span>C тихо</span>
            <span aria-hidden="true">·</span>
            <span>F фонарь</span>
            <span aria-hidden="true">·</span>
            <span>E кассета/шкаф/предмет</span>
            <span aria-hidden="true">·</span>
            <span>M карта</span>
            <span aria-hidden="true">·</span>
            <span>Q болт</span>
            <span aria-hidden="true">·</span>
            <span>G крик</span>
          </div>
        </div>

        {/* Desktop Battery & Stamina Bars */}
        <div
          className="hidden sm:flex flex-col gap-2 min-w-[164px] px-3.5 py-2.5"
          style={{
            backgroundColor: 'rgba(8, 12, 16, 0.86)',
            border: '1px solid rgba(201, 157, 87, 0.22)',
            borderRadius: '2px',
          }}
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-mono-num">
              <span className="flex items-center gap-1.5 text-[#ece7dc]">
                <Flashlight className="w-3.5 h-3.5 text-[#c99d57]" />
                Фонарь
              </span>
              <span className={hud.battery < 20 ? 'text-[#ef6351]' : 'text-[#c99d57]'}>
                {Math.round(hud.battery)}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/12 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.round(hud.battery)}%`,
                  backgroundColor: hud.battery < 20 ? '#bf2c24' : hud.flashlightOn ? '#c99d57' : '#5e6b73',
                }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-mono-num">
              <span className="text-[#ece7dc]">Силы</span>
              <span className="text-[#98a2ab]">{Math.round(hud.stamina)}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/12 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.round(hud.stamina)}%`,
                  backgroundColor: hud.stamina < 25 ? '#bf2c24' : '#6fe39c',
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono-num text-[#98a2ab] pt-0.5 border-t border-white/10">
            <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
            <span>{hud.powerRestored ? 'ТРЕВОГА' : hud.crouching ? 'ТИХО' : hud.sprinting ? 'БЕГ' : 'ШАГ'}</span>
          </div>
        </div>
      </div>

      {/* On mobile, expanded map overlay is still rendered cleanly by RadarAndMap */}
      {hud.mapExpanded && (
        <div className="sm:hidden">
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
        </div>
      )}

      {/* Archival 2007 Note Reader Modal */}
      {hud.activeNote && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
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
