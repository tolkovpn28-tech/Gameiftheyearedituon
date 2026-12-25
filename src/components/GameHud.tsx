import { useEffect, useState } from 'react';
import { Map as MapIcon, Pause, Volume2 } from 'lucide-react';
import { KeyPrompt, WasdPrompt, parseInteractionPrompt } from './KeyPrompt';
import { KeypadOverlay } from './KeypadOverlay';
import { RadarAndMap, type MapGridInfo } from './RadarAndMap';
import { UI_ASSETS } from './UiAssets';
import type { GameHudState, GameSettings } from '../game/types';

interface GameHudProps {
  hud: GameHudState;
  settings: GameSettings;
  onPause: () => void;
  onCloseNote: () => void;
  onSkipCutscene: () => void;
  onInteract: () => void;
  onShout: () => void;
  onToggleDevFullbright?: () => void;
  onToggleDevNoclip?: () => void;
  onTeleportZone?: (zoneId: GameHudState['zoneId']) => void;
  onExitDevMode?: () => void;
  onTriggerChasePrompt?: () => void;
  onCycleCctv?: (delta: number) => void;
  onSelectCctv?: (index: number) => void;
  onExitCctv?: () => void;
  onToggleMap?: () => void;
  mapGrid?: MapGridInfo | null;
  onKeypadDigit?: (digit: string) => void;
  onKeypadClear?: () => void;
  onKeypadSubmit?: () => void;
  onKeypadClose?: () => void;
}

function formatTime(sec: number, showTenths = false): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  if (showTenths) {
    const tenths = Math.floor((sec - Math.floor(sec)) * 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
  }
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
  settings,
  onPause,
  onCloseNote,
  onSkipCutscene,
  onInteract,
  onShout,
  onToggleDevFullbright,
  onToggleDevNoclip,
  onTeleportZone,
  onExitDevMode,
  onTriggerChasePrompt,
  onCycleCctv,
  onSelectCctv,
  onExitCctv,
  onToggleMap,
  mapGrid,
  onKeypadDigit,
  onKeypadClear,
  onKeypadSubmit,
  onKeypadClose,
}: GameHudProps) {
  const isTouch = useIsTouchDevice();

  // Intro, prologue arrival, elevator drop, transformation, chase, execution & descent cutscenes
  if (
    (hud.phase === 'prologue_cutscene' ||
      hud.phase === 'elevator_drop_cutscene' ||
      hud.phase === 'transform' ||
      hud.phase === 'chase' ||
      hud.phase === 'boss_kill' ||
      hud.phase === 'descent_cutscene') &&
    hud.cutscene
  ) {
    const isTransform = hud.phase === 'transform';
    const isChase = hud.phase === 'chase';
    const isBossKill = hud.phase === 'boss_kill';
    const isDescent = hud.phase === 'descent_cutscene';
    const isElevatorDrop = hud.phase === 'elevator_drop_cutscene';
    const isDropAlarm = isElevatorDrop && hud.cutscene.shotIndex >= 1 && hud.cutscene.shotIndex <= 3;
    const endingAccent =
      hud.endingId === 'gate_escape'
        ? '#6fe39c'
        : hud.endingId === 'overload_heroic'
        ? '#f0a23a'
        : hud.endingId === 'secret_sector0'
        ? '#68b8c9'
        : '#d4493b';
    const accentColor = isDescent
      ? endingAccent
      : isBossKill
      ? '#69b88a'
      : isTransform || isChase || isDropAlarm
      ? '#d4493b'
      : '#c49650';
    const fadeOpacity = Math.max(0, Math.min(1, hud.cutscene.fade ?? 0));
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
        {isDropAlarm && (
          <div
            className="pointer-events-none fixed inset-0"
            style={{
              boxShadow: 'inset 0 0 110px rgba(180,22,16,0.48), inset 0 0 38px rgba(220,38,24,0.28)',
            }}
          />
        )}
        {isChase && (
          <div
            className="pointer-events-none fixed inset-0"
            style={{
              boxShadow: 'inset 0 0 110px rgba(180,22,16,0.52), inset 0 0 42px rgba(220,38,24,0.34)',
            }}
          />
        )}
        {isDescent && hud.endingId === 'overload_heroic' && (
          <div
            className="pointer-events-none fixed inset-0"
            style={{
              boxShadow: 'inset 0 0 120px rgba(240,146,52,0.38)',
            }}
          />
        )}
        {isDescent && hud.endingId === 'gate_escape' && (
          <div
            className="pointer-events-none fixed inset-0"
            style={{
              boxShadow: 'inset 0 0 96px rgba(111,227,156,0.22)',
            }}
          />
        )}
        {isDescent && hud.endingId === 'secret_sector0' && (
          <div
            className="pointer-events-none fixed inset-0"
            style={{
              boxShadow: 'inset 0 0 96px rgba(104,184,201,0.26)',
            }}
          />
        )}
        {fadeOpacity > 0.005 && (
          <div
            className="pointer-events-none fixed inset-0 bg-[#050608]"
            style={{ opacity: fadeOpacity }}
          />
        )}

        <div
          className="relative z-10 h-[12dvh] min-h-[48px] w-full flex items-start justify-between"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top))',
            paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
            paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
            background: isTransform || isChase || (isDescent && hud.endingId !== 'gate_escape' && hud.endingId !== 'secret_sector0')
              ? 'linear-gradient(to bottom, rgba(16,4,4,0.92) 0%, rgba(16,4,4,0) 100%)'
              : 'linear-gradient(to bottom, rgba(5,6,8,0.9) 0%, rgba(5,6,8,0) 100%)',
          }}
        >
          <span
            className="text-xs font-mono-num tracking-wider"
            style={{ color: accentColor }}
          >
            {hud.cutscene.timecode}
          </span>
          {!isTransform && !isBossKill && (
            <button
              type="button"
              onClick={onSkipCutscene}
              className="pointer-events-auto flex items-center gap-1.5 text-xs text-[#e6ddd0]/85 hover:text-white border-b border-white/25 hover:border-[#c49650] pb-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {!isTouch && <KeyPrompt glyph="space" size={16} color={accentColor} />}
              <span>{isChase ? 'Пропустить погоню' : 'Пропустить'}</span>
            </button>
          )}
        </div>

        <div
          className="relative z-10 h-[18dvh] min-h-[76px] w-full flex flex-col items-center justify-end gap-3 px-6 sm:px-12 pb-5 sm:pb-7"
          style={{
            background: isTransform
              ? 'linear-gradient(to top, rgba(16,4,4,0.94) 0%, rgba(16,4,4,0) 100%)'
              : 'linear-gradient(to top, rgba(5,6,8,0.94) 0%, rgba(5,6,8,0) 100%)',
          }}
        >
          <div className="w-full flex flex-col items-center gap-3">
            {isChase && hud.chasePrompt && (
              <div className="pointer-events-auto flex flex-col items-center gap-1.5 mb-1">
                {hud.chasePrompt.status === 'active' ? (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onTriggerChasePrompt?.();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTriggerChasePrompt?.();
                    }}
                    className="flex flex-col items-center gap-1.5 px-7 py-3 min-h-[54px] border-2 border-[#f0c078] bg-[#140d09]/95 text-[#fff4de] hover:bg-[#26160d] active:scale-95 transition-transform cursor-pointer shadow-2xl touch-none select-none"
                  >
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-display tracking-wider uppercase">
                      {!isTouch && <KeyPrompt glyph="e_solid" size={18} color="#f0c078" />}
                      <span>{hud.chasePrompt.label}</span>
                    </span>
                    <span className="w-40 sm:w-48 h-1.5 bg-white/15 overflow-hidden block">
                      <span
                        className="block h-full origin-left"
                        style={{
                          transform: `scaleX(${Math.max(0, Math.min(1, hud.chasePrompt.progress))})`,
                          backgroundColor: hud.chasePrompt.progress < 0.35 ? '#d4493b' : '#f0c078',
                        }}
                      />
                    </span>
                  </button>
                ) : (
                  <span
                    className={`px-4 py-1 text-xs font-mono-num tracking-widest uppercase border ${
                      hud.chasePrompt.status === 'hit'
                        ? 'border-[#6fe39c] bg-[#0b1f14]/90 text-[#9df5be]'
                        : 'border-[#d4493b] bg-[#240a08]/90 text-[#ff9f96]'
                    }`}
                  >
                    {hud.chasePrompt.status === 'hit' ? 'УСПЕХ · ВЫИГРАНО ВРЕМЯ' : 'СРЫВ · ОН БЛИЖЕ!'}
                  </span>
                )}
              </div>
            )}
            <p
              className="text-center text-white text-sm sm:text-base max-w-2xl leading-relaxed"
            style={{
              color: '#ffffff',
              textShadow: '0 1px 4px rgba(0,0,0,0.95), 0 0 10px rgba(0,0,0,0.85)',
            }}
          >
            {hud.cutscene.caption}
          </p>
          <div className="w-40 sm:w-52 h-[1px] bg-white/15 overflow-hidden">
            <div
              className="h-full w-full origin-left will-change-transform"
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, hud.cutscene.progress))})`,
                backgroundColor: accentColor,
              }}
            />
          </div>
          </div>
        </div>
      </div>
    );
  }

  // Dedicated atmospheric HUD for the Prologue (Upper Vestibule & Freight Elevator №13)
  if (hud.phase === 'prologue') {
    const p = hud.prologue;
    const promptParsed = hud.interactionPrompt ? parseInteractionPrompt(hud.interactionPrompt) : null;
    const shadowText = '0 1px 4px rgba(0,0,0,0.92), 0 0 12px rgba(0,0,0,0.75)';
    const pinDigits = p?.pinDigitsFound ?? [null, null, null, null];
    const keypadBlocked = Boolean(p?.keypadOpen || hud.activeNote);
    const powerActive = Boolean(p?.generatorStarted);
    const hasFuel = Boolean(p?.fuelCollected);
    const unlocked = Boolean(p?.elevatorUnlocked);

    return (
      <div
        className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        {/* Top row: zone, objective, 4-digit PIN tracker, power badge & pause */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-[min(68vw,460px)]" style={{ textShadow: shadowText }}>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#c49650]">
              <span>{hud.zoneName}</span>
              <span className="text-white/25">·</span>
              <span
                className={
                  unlocked
                    ? 'text-[#6fe39c]'
                    : powerActive
                    ? 'text-[#84e3ad]'
                    : hasFuel
                    ? 'text-[#f0c078]'
                    : 'text-[#d86455]'
                }
              >
                {unlocked ? 'ЛИФТ ОТКРЫТ' : p?.powerTip ?? 'НЕТ ПИТАНИЯ'}
              </span>
            </div>
            <p className="text-sm sm:text-[15px] text-[#f2ece1] leading-snug">{hud.objectiveText}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-mono-num uppercase tracking-[0.12em] text-[#9ea6ad]">
                Код КП-13
              </span>
              <div className="flex items-center gap-1.5">
                {pinDigits.map((d, i) => (
                  <span
                    key={i}
                    className={`w-6 h-7 flex items-center justify-center border font-mono-num text-sm ${
                      d !== null
                        ? 'border-[#6fe39c]/75 bg-[#0b1f15]/90 text-[#9df5be]'
                        : 'border-white/20 bg-[#0b0e11]/80 text-[#717a82]'
                    }`}
                  >
                    {d ?? '_'}
                  </span>
                ))}
              </div>
              <span className="text-[11px] font-mono-num text-[#9ea6ad]">
                {p ? `${p.cluesFound}/${p.cluesTotal}` : '0/4'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPause}
            aria-label="Пауза"
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 border border-white/20 text-[#ece7dc] hover:border-[#c49650] hover:text-white transition-colors cursor-pointer shrink-0"
            style={{ backgroundColor: 'rgba(8, 11, 14, 0.86)' }}
          >
            <Pause className="w-4 h-4" />
            {!isTouch && <span className="text-[11px] font-mono-num uppercase tracking-wider">Пауза</span>}
          </button>
        </div>

        {/* Center reticle + interaction prompt */}
        {!keypadBlocked && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div
              className={`rounded-full transition-all duration-100 ${
                hud.interactionPrompt
                  ? 'w-2 h-2 bg-[#f0c078] shadow-[0_0_8px_rgba(240,192,120,0.85)]'
                  : 'w-1.5 h-1.5 bg-white/55'
              }`}
            />
            {hud.interactionPrompt && (
              <button
                type="button"
                onClick={onInteract}
                className="pointer-events-auto mt-6 flex items-center gap-2 px-4 py-2 border border-[#c49650]/70 text-xs sm:text-sm text-[#f4eee2] hover:bg-[#1a1f24] transition-colors cursor-pointer shadow-xl"
                style={{ backgroundColor: 'rgba(9, 12, 15, 0.9)' }}
              >
                {!isTouch && <KeyPrompt glyph="e_solid" size={18} color="#f0c078" />}
                <span>{promptParsed ? promptParsed.text : hud.interactionPrompt}</span>
              </button>
            )}
          </div>
        )}

        {/* Bottom row: subtitle, key hints & desktop corner meters */}
        <div className="relative z-10 flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2 max-w-xl" style={{ textShadow: shadowText }}>
            {hud.subtitle && (
              <div
                className="inline-flex flex-col gap-0.5 px-3.5 py-2 border-l-2 border-[#c49650] text-sm text-[#f4eee2]"
                style={{ backgroundColor: 'rgba(7, 10, 13, 0.82)' }}
              >
                <span className="text-[10px] font-mono-num uppercase tracking-[0.14em] text-[#c49650] flex items-center gap-1.5">
                  <Volume2 className="w-3 h-3" />
                  {hud.subtitle.speaker}
                </span>
                <span className="leading-snug">{hud.subtitle.text}</span>
              </div>
            )}
            {!isTouch && !keypadBlocked && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#cfc7ba]/85">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <WasdPrompt size={15} color="#cfc7ba" />
                  <span>шаг</span>
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <KeyPrompt glyph="e" size={16} color="#cfc7ba" />
                  <span>действие</span>
                </span>
                {p?.hasFlashlight && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <KeyPrompt glyph="f" size={16} color="#cfc7ba" />
                    <span>фонарь</span>
                  </span>
                )}
                {p?.hasRadar && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <KeyPrompt glyph="r" size={16} color="#cfc7ba" />
                    <span>радар</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <KeyPrompt glyph="c" size={16} color="#cfc7ba" />
                  <span>присесть</span>
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <KeyPrompt glyph="shift" size={16} color="#cfc7ba" />
                  <span>бег</span>
                </span>
              </div>
            )}
          </div>

          {!isTouch && (
            <div className="flex flex-col gap-2 min-w-[148px] pb-1 shrink-0" style={{ textShadow: shadowText }}>
              {p?.hasFlashlight && (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#e6ddd0]/85">Фонарь</span>
                    <span className={`font-mono-num ${hud.battery < 20 ? 'text-[#d4493b]' : 'text-[#8f969c]'}`}>
                      {Math.round(hud.battery)}%
                    </span>
                  </div>
                  <div className="h-[2px] w-full bg-white/14 overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.round(hud.battery)}%`,
                        backgroundColor: hud.battery < 20 ? '#b83228' : hud.flashlightOn ? '#c49650' : '#5e6469',
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#e6ddd0]/80">Выносливость</span>
                  <span className="font-mono-num text-[#8f969c]">{Math.round(hud.stamina)}%</span>
                </div>
                <div className="h-[2px] w-full bg-white/14 overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${Math.round(hud.stamina)}%`,
                      backgroundColor: hud.stamina < 25 ? '#b83228' : '#e6ddd0',
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8f969c]">
                <span>Архив {p ? `${p.notesRead}/${p.notesTotal}` : '0/6'}</span>
                <span>{hud.crouching ? 'Тихо' : hud.sprinting ? 'Бег' : 'Шаг'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Archival note / clue modal */}
        {hud.activeNote && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={hud.activeNote.title}
            onClick={onCloseNote}
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.86)' }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="paper-dossier relative w-full max-w-lg text-[#1c1814] p-6 sm:p-8 shadow-2xl max-h-[88dvh] overflow-y-auto border border-[#8f7f62]/45"
            >
              <div className="border border-[#1c1814]/15 p-4 sm:p-5">
                <div className="flex items-center justify-between text-[10px] font-mono-num uppercase tracking-[0.14em] text-[#7a3428]/85 pb-2">
                  <span>Завод №13 · Верхний вестибюль</span>
                  <span className="border border-[#7a3428]/45 px-1.5 py-0.5 text-[9px] tracking-[0.16em]">ДСП</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono-num text-[#5b503e] pb-3 border-b border-[#1c1814]/20">
                  <span>{hud.activeNote.author}</span>
                  <span>{hud.activeNote.date}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl text-[#17130f] mt-4 mb-3 tracking-wide">
                  {hud.activeNote.title}
                </h3>
                <p className="text-sm leading-relaxed whitespace-pre-line text-[#2a241d]">
                  {hud.activeNote.body}
                </p>
                <div className="mt-6 flex items-center justify-end gap-3">
                  {!isTouch && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#5b503e]">
                      <KeyPrompt glyph="esc" size={16} color="#5b503e" />
                      <span>/</span>
                      <KeyPrompt glyph="e" size={15} color="#5b503e" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onCloseNote}
                    className="px-5 py-2 text-xs font-medium bg-[#181b1e] text-[#e6ddd0] hover:bg-[#2a2f34] transition-colors cursor-pointer"
                  >
                    Закрыть
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tactile Soviet keypad modal «КП-13» */}
        {p?.keypadOpen && (
          <KeypadOverlay
            input={p.keypadInput}
            error={p.keypadError}
            success={p.keypadSuccess}
            pinDigitsFound={p.pinDigitsFound}
            onDigit={(d) => onKeypadDigit?.(d)}
            onClear={() => onKeypadClear?.()}
            onSubmit={() => onKeypadSubmit?.()}
            onClose={() => onKeypadClose?.()}
          />
        )}
      </div>
    );
  }

  // Interactive CCTV Surveillance Console Overlay (no backdrop-filter over WebGL!)
  if (hud.phase === 'playing' && hud.cctvActive) {
    const cams = hud.cctvCameras ?? [];
    const activeIdx = hud.cctvCameraIndex ?? 0;
    const motion = Boolean(hud.cctvDenisVisible);
    const scare = Boolean(hud.cctvScareActive);
    return (
      <div
        className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between overflow-hidden"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
          boxShadow: scare
            ? 'inset 0 0 0 4px rgba(255,60,46,0.95), inset 0 0 120px rgba(220,30,20,0.75)'
            : motion
            ? 'inset 0 0 0 3px rgba(212,73,59,0.82), inset 0 0 70px rgba(180,32,22,0.35)'
            : 'inset 0 0 0 2px rgba(111,227,156,0.28), inset 0 0 90px rgba(4,16,10,0.6)',
        }}
      >
        <div className="pointer-events-none fixed inset-0 crt-scanlines opacity-40" aria-hidden="true" />
        {scare && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0"
            style={{
              background:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 2px, rgba(160,20,16,0.18) 2px, rgba(0,0,0,0.35) 5px)',
            }}
          />
        )}

        {/* Top bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#060c09]/88 border border-[#6fe39c]/35">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num">
            <span className="inline-flex items-center gap-1.5 text-[#ff7062] tracking-wider">
              <span className="w-2 h-2 rounded-full bg-[#ff4b3b] rec-dot" aria-hidden="true" />
              CCTV REC
            </span>
            <span className="text-[#9ef2c0] font-semibold">{hud.cctvCameraLabel ?? 'КАМ-01'}</span>
            <span className="text-[#7da38c]">{activeIdx + 1}/{hud.cctvCameraCount ?? cams.length}</span>
            {motion && (
              <span className="px-2 py-0.5 text-[10px] tracking-widest bg-[#5c1410] border border-[#ff6b5e] text-[#ffd4cf]">
                {scare ? 'ОБЪЕКТ У ОБЪЕКТИВА!' : 'ДВИЖЕНИЕ: ОБЪЕКТ'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onToggleMap && (
              <button
                type="button"
                onClick={onToggleMap}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono-num border border-[#6fe39c]/35 bg-[#0d1913] text-[#c2f7d6] hover:border-[#6fe39c] cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5 text-[#6fe39c]" />
                <span>Схема{!isTouch ? ' [M]' : ''}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitCctv}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono-num border border-[#e6ddd0]/35 bg-[#121714] text-[#e6ddd0] hover:border-[#6fe39c] cursor-pointer"
            >
              {!isTouch && <KeyPrompt glyph="esc" size={14} color="#e6ddd0" />}
              <span>Выход</span>
            </button>
          </div>
        </div>

        {/* Bottom camera switcher */}
        <div className="relative z-10 flex flex-col gap-2 items-center">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCycleCctv?.(-1)}
              className="px-3.5 py-2 text-xs font-mono-num border border-[#6fe39c]/45 bg-[#07110c]/92 text-[#c2f7d6] hover:bg-[#10261b] cursor-pointer"
            >
              ← Пред. (A)
            </button>
            <button
              type="button"
              onClick={() => onCycleCctv?.(1)}
              className="px-3.5 py-2 text-xs font-mono-num border border-[#6fe39c]/45 bg-[#07110c]/92 text-[#c2f7d6] hover:bg-[#10261b] cursor-pointer"
            >
              След. (D) →
            </button>
          </div>
          {cams.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap justify-center gap-1 max-w-2xl px-2 py-1.5 bg-[#060c09]/88 border border-[#6fe39c]/25">
              {cams.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCctv?.(idx)}
                  className={`px-2 py-1 text-[10.5px] font-mono-num border cursor-pointer transition-colors ${
                    idx === activeIdx
                      ? 'border-[#6fe39c] bg-[#163626] text-[#e2ffec]'
                      : 'border-white/15 bg-black/40 text-[#86a694] hover:text-[#d2f5e0]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (hud.phase !== 'playing') return null;

  const shadowText = '0 1px 4px rgba(0,0,0,0.92)';
  const batteryGlyph =
    hud.battery < 20 ? 'battery_empty' : hud.battery < 60 ? 'battery_half' : 'battery_full';
  const batteryColor = hud.battery < 20 ? '#d4493b' : hud.flashlightOn ? '#c49650' : '#737a80';
  const parsedPrompt = hud.interactionPrompt ? parseInteractionPrompt(hud.interactionPrompt) : null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.85rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* Subtle metal louver locker frame when hiding */}
      {hud.hiding && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background:
              'linear-gradient(to bottom, rgba(5,6,8,0.82) 0%, rgba(5,6,8,0) 16%, rgba(5,6,8,0) 84%, rgba(5,6,8,0.86) 100%), linear-gradient(to right, rgba(5,6,8,0.86) 0%, rgba(5,6,8,0) 18%, rgba(5,6,8,0) 82%, rgba(5,6,8,0.86) 100%)',
          }}
        >
          <div
            className="absolute inset-0 industrial-grate-bg opacity-[0.22]"
            style={{
              maskImage: 'radial-gradient(ellipse 68% 66% at center, transparent 36%, black 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 68% 66% at center, transparent 36%, black 100%)',
            }}
          />
        </div>
      )}


      {/* Cool steam condensation mist on camera lens (no heavy backdrop blur over WebGL) */}
      {hud.lensFog > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            opacity: Math.min(0.75, hud.lensFog * 0.72),
            background:
              'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(210,224,232,0.08) 0%, rgba(196,214,224,0.28) 66%, rgba(168,188,200,0.48) 100%)',
          }}
        />
      )}

      {/* Top row: quiet unboxed typography without left accent bars */}
      {hud.devMode ? (
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 bg-[#0a0c0e]/85 border-b border-[#c49650]/35 px-3 py-1.5 text-[11px] font-mono-num text-[#e6ddd0] pointer-events-auto">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[#c49650] font-semibold tracking-wider">DEV ОСМОТР</span>
            <span className="text-white/30">|</span>
            <span>{hud.zoneName}</span>
            {hud.devCoords && (
              <>
                <span className="text-white/30">|</span>
                <span className="text-[#9ec5a8]">
                  X {hud.devCoords.x.toFixed(1)} · Y {hud.devCoords.y.toFixed(1)} · Z {hud.devCoords.z.toFixed(1)}
                </span>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleDevFullbright && (
              <button
                type="button"
                onClick={onToggleDevFullbright}
                className={`px-2 py-0.5 border text-[11px] cursor-pointer transition-colors ${
                  hud.devFullbright
                    ? 'border-[#e5c17b] bg-[#c49650]/25 text-[#ffe6b0]'
                    : 'border-white/25 bg-black/40 text-[#aeb4b9] hover:text-white'
                }`}
              >
                Свет [L]: {hud.devFullbright ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            )}
            {onToggleDevNoclip && (
              <button
                type="button"
                onClick={onToggleDevNoclip}
                className={`px-2 py-0.5 border text-[11px] cursor-pointer transition-colors ${
                  hud.devNoclip
                    ? 'border-[#69b88a] bg-[#2a5c42]/45 text-[#b8f0cf]'
                    : 'border-white/25 bg-black/40 text-[#aeb4b9] hover:text-white'
                }`}
              >
                Полёт [V]: {hud.devNoclip ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            )}
            {hud.devZones && hud.devZones.length > 0 && onTeleportZone && (
              <select
                aria-label="Телепорт в зону"
                value={hud.zoneId}
                onChange={(e) => {
                  onTeleportZone(e.target.value as GameHudState['zoneId']);
                  e.target.blur();
                }}
                className="px-1.5 py-0.5 border border-white/25 bg-[#0f1316] text-[#e6ddd0] text-[11px] cursor-pointer"
              >
                {hud.devZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            )}
            {onExitDevMode && (
              <button
                type="button"
                onClick={onExitDevMode}
                className="px-2 py-0.5 border border-[#d4493b]/60 bg-[#40120f]/60 text-[#f5b4ad] hover:bg-[#5c1915] text-[11px] cursor-pointer"
              >
                В меню
              </button>
            )}
          </div>
        </div>
      ) : (
      <div className={`relative z-20 flex items-start justify-between ${isTouch ? 'gap-2' : 'gap-4'}`}>
        <div className={`flex flex-col gap-0.5 ${isTouch ? 'max-w-[58vw]' : 'max-w-[65vw] sm:max-w-lg'}`} style={{ textShadow: shadowText }}>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8f969c]">
            {!settings.minimalHud && (
              <>
                <span className="inline-flex items-center gap-1.5 text-[#c8c0b4] font-mono-num tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4493b]/85 rec-dot" aria-hidden="true" />
                  REC
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="text-[#e6ddd0] font-medium truncate">{hud.zoneName}</span>
            {!settings.minimalHud && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`font-mono-num ${hud.challenges?.speedrun ? 'text-[#f0c078]' : ''}`}>
                  {formatTime(hud.elapsedSeconds, Boolean(hud.challenges?.speedrun))}
                </span>
                {hud.challenges?.noRadar && (
                  <span className="text-[10px] font-mono-num px-1.5 border border-[#c49650]/45 text-[#e6c484]">
                    БЕЗ РАДАРА
                  </span>
                )}
                {hud.challenges?.ironman && (
                  <span className="text-[10px] font-mono-num px-1.5 border border-[#d4493b]/55 text-[#ff9c94]">
                    1 ЖИЗНЬ
                  </span>
                )}
                {hud.objectiveDistance !== null && hud.objectiveDistance > 3 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#c49650]">{hud.objectiveDistance} м</span>
                  </>
                )}
              </>
            )}
            {hud.denisForm === 'monster' && !hud.denisKilled && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#d4493b]">
                  {hud.puzzleEntered && !hud.eastUnlocked ? 'Изолятор' : 'Опасность'}
                </span>
              </>
            )}
          </div>

          <div className="text-xs sm:text-sm text-[#e6ddd0]/95 font-normal leading-snug">
            {hud.objectiveText}
          </div>

          {/* Unboxed typographic progress checklist */}
          {!settings.minimalHud && !hud.powerRestored && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#9ca3a8] pt-0.5">
              {hud.fuseCodes.map((fc) => (
                <span
                  key={fc.code}
                  className={fc.collected ? 'text-[#69b88a] line-through opacity-75' : 'text-[#e6ddd0]/85'}
                >
                  {fc.code}
                </span>
              ))}
              <span aria-hidden="true">·</span>
              <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
              <span aria-hidden="true">·</span>
              <span>Болты {hud.bolts}</span>
            </div>
          )}

          {!settings.minimalHud && hud.puzzleEntered && !hud.eastUnlocked && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#9ca3a8] pt-0.5">
              <span className={hud.cluesFound >= hud.cluesTotal ? 'text-[#69b88a] line-through opacity-75' : 'text-[#c49650]'}>
                Таблички {hud.cluesFound}/{hud.cluesTotal}
              </span>
              <span aria-hidden="true">·</span>
              <span className={hud.puzzleSolved ? 'text-[#69b88a] line-through opacity-75' : 'text-[#e6ddd0]/85'}>
                Вентили
              </span>
              <span aria-hidden="true">·</span>
              <span className={hud.puzzleGearCollected ? 'text-[#69b88a] line-through opacity-75' : 'text-[#9ca3a8]'}>
                МП-13
              </span>
            </div>
          )}

          {!settings.minimalHud && hud.eastUnlocked && !hud.denisKilled && hud.relaysActive < hud.relaysTotal && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#9ca3a8] pt-0.5">
              {hud.relayCodes.map((rc) => (
                <span
                  key={rc.code}
                  className={rc.active ? 'text-[#69b88a] line-through opacity-75' : 'text-[#c49650]'}
                >
                  {rc.code}
                </span>
              ))}
              <span aria-hidden="true">·</span>
              <span>Реле {hud.relaysActive}/{hud.relaysTotal}</span>
            </div>
          )}

          {!settings.minimalHud && hud.eastUnlocked && !hud.denisKilled && hud.relaysActive >= hud.relaysTotal && !hud.trapArmed && hud.bossPhase === 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#9ca3a8] pt-0.5">
              {hud.trapPartCodes.map((tc) => (
                <span
                  key={tc.code}
                  className={tc.collected ? 'text-[#69b88a] line-through opacity-75' : 'text-[#e6ddd0]/85'}
                >
                  {tc.code}
                </span>
              ))}
              <span aria-hidden="true">·</span>
              <span>Болты {hud.bolts}</span>
            </div>
          )}

          {!settings.minimalHud && hud.eastUnlocked && !hud.denisKilled && (hud.bossPhase >= 1 || hud.trapArmed) && (
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono-num text-[#d4493b] pt-0.5">
              <span>{hud.bossPhase === 0 ? 'Разряд 1/2' : 'Финальный разряд 2/2'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9ca3a8]">Болты {hud.bolts}</span>
            </div>
          )}
        </div>

        {/* Top right: minimal functional controls */}
        <div className="flex items-center gap-3 shrink-0">
          {settings.showFps && (
            <span
              className="text-[11px] font-mono-num text-[#69b88a] tracking-wide whitespace-nowrap shrink-0"
              style={{ textShadow: shadowText }}
            >
              {hud.fps} FPS
            </span>
          )}
          {isTouch && (
            <div className="flex flex-col gap-1 min-w-[82px]" style={{ textShadow: shadowText }}>
              <div className="flex items-center gap-1.5">
                <KeyPrompt glyph={batteryGlyph} size={14} color={batteryColor} />
                <div className="h-[2px] flex-1 bg-white/18 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(hud.battery)}%`,
                      backgroundColor: hud.battery < 20 ? '#b83228' : hud.flashlightOn ? '#c49650' : '#656c72',
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-num text-[#e6ddd0] w-6 text-right">
                  {Math.round(hud.battery)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-[#8f969c] w-3 text-center">С</span>
                <div className="h-[2px] flex-1 bg-white/18 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(hud.stamina)}%`,
                      backgroundColor: hud.stamina < 25 ? '#b83228' : '#e6ddd0',
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-num text-[#8f969c] w-6 text-right">
                  {Math.round(hud.stamina)}
                </span>
              </div>
              <div className="text-[9px] font-mono-num text-[#9ca3a8] text-right leading-none pt-0.5">
                Зап. {hud.notesRead}/{hud.notesTotal}
              </div>
            </div>
          )}

          {!isTouch && (
            <button
              type="button"
              onClick={onShout}
              disabled={hud.hiding || hud.shoutCooldown > 0}
              className="pointer-events-auto flex items-center gap-1.5 py-1 text-xs text-[#e6ddd0]/85 hover:text-white border-b border-transparent hover:border-[#c49650] disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ textShadow: shadowText }}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#c49650]" />
              <span>Крик</span>
              <KeyPrompt glyph="g" size={16} color="#c49650" />
            </button>
          )}

          {onToggleMap && (
            <button
              type="button"
              onClick={onToggleMap}
              aria-label="Схема завода"
              className="pointer-events-auto flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-full sm:w-auto sm:h-auto sm:px-0 sm:rounded-none sm:py-1 text-xs text-[#e6ddd0]/85 hover:text-white border border-white/20 sm:border-0 sm:border-b sm:border-transparent sm:hover:border-[#c49650] bg-[#0d1013]/75 sm:bg-transparent transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ textShadow: shadowText }}
            >
              <MapIcon className="w-3.5 h-3.5 text-[#c49650]" />
              <span className="text-[11px] sm:text-xs">Схема</span>
              {!isTouch && (
                <span className="hidden sm:inline-block px-1 py-[1px] text-[10px] font-mono-num leading-none border border-white/25 text-[#8f969c]">
                  M
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onPause}
            aria-label="Пауза"
            className="pointer-events-auto flex items-center justify-center gap-1.5 w-9 h-9 rounded-full sm:w-auto sm:h-auto sm:rounded-none sm:py-1 text-xs text-[#e6ddd0]/85 hover:text-white border border-white/20 sm:border-0 sm:border-b sm:border-transparent sm:hover:border-[#c49650] bg-[#0d1013]/75 sm:bg-transparent transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ textShadow: shadowText }}
          >
            <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#c49650]" />
            {!isTouch && <span className="hidden sm:inline">Пауза</span>}
            {!isTouch && <KeyPrompt glyph="esc" size={15} color="#8f969c" className="hidden sm:inline-block" />}
          </button>
        </div>
      </div>
      )}

      {/* Center reticle & clean interaction prompt */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
        {!hud.activeNote && !hud.hiding && !hud.mapExpanded && (settings.showCrosshair || Boolean(hud.interactionPrompt)) && (
          <div className="relative flex items-center justify-center">
            {hud.interactionPrompt && (
              <div className="absolute w-6 h-6 rounded-full border border-[#c49650]/85 interact-ring" />
            )}
            <div
              className={`rounded-full transition-all duration-150 ${
                hud.interactionPrompt ? 'w-1.5 h-1.5 bg-[#e6c484] shadow-[0_0_8px_rgba(196,150,80,0.85)]' : 'w-1 h-1 bg-[#e6ddd0]/78'
              }`}
            />
          </div>
        )}

        {parsedPrompt && !hud.hiding && !hud.activeNote && !hud.mapExpanded && !isTouch && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto mt-12 inline-flex items-center gap-2 px-5 py-1.5 text-xs sm:text-sm font-medium text-[#e6ddd0] border-b border-[#c49650]/75 hover:border-[#e6c484] transition-colors cursor-pointer"
            style={{
              background: 'linear-gradient(to right, transparent, rgba(7,9,11,0.82) 18%, rgba(7,9,11,0.82) 82%, transparent)',
              textShadow: shadowText,
            }}
          >
            {parsedPrompt.glyph && (
              <KeyPrompt glyph={parsedPrompt.glyph} size={22} color="#e6c484" />
            )}
            <span>{parsedPrompt.text}</span>
          </button>
        )}

        {hud.hiding && (
          <div
            className="pointer-events-auto mt-6 flex flex-col items-center gap-2.5 px-6 py-3"
            style={{
              background: 'linear-gradient(to right, transparent, rgba(7,9,11,0.86) 20%, rgba(7,9,11,0.86) 80%, transparent)',
              textShadow: shadowText,
            }}
          >
            <span className="inline-flex items-center gap-1.5 text-xs text-[#e6ddd0] text-center">
              {hud.breathExhausted ? (
                'Сорвал дыхание! Задыхается — он услышал'
              ) : hud.breathRequired ? (
                hud.holdingBreath ? (
                  'Дыхание задержано'
                ) : isTouch ? (
                  <>
                    <KeyPrompt glyph="touch_hold" size={16} color="#d4493b" />
                    <span>Он рядом — удерживайте «Дыхание»</span>
                  </>
                ) : (
                  <>
                    <span>Он рядом — удерживайте</span>
                    <KeyPrompt glyph="space" size={20} color="#e6c484" />
                  </>
                )
              ) : isTouch ? (
                <>
                  <KeyPrompt glyph="touch_hold" size={15} color="#c49650" />
                  <span>В укрытии · удерживайте «Дыхание»</span>
                </>
              ) : (
                <>
                  <span>В укрытии ·</span>
                  <KeyPrompt glyph="space" size={18} color="#e6ddd0" />
                  <span>затаить дыхание</span>
                </>
              )}
            </span>
            {typeof hud.lockerSuspicion === 'number' && hud.lockerSuspicion > 0 && (
              <span className="text-[11px] font-mono-num tracking-wide text-[#d48b3b]">
                {hud.lockerSuspicion >= 2
                  ? 'Он запомнил этот шкафчик'
                  : 'Он проверял здесь раньше'}
              </span>
            )}
            <div className="w-40 h-[2px] bg-white/18 overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.breathLeft)}%`,
                  backgroundColor:
                    hud.breathExhausted || (hud.breathRequired && !hud.holdingBreath)
                      ? '#b83228'
                      : '#e6ddd0',
                }}
              />
            </div>
            {!isTouch && (
              <button
                type="button"
                onClick={onInteract}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-[#07090b] bg-[#e6ddd0] hover:bg-white transition-colors cursor-pointer"
              >
                <KeyPrompt glyph="e_solid" size={16} color="#07090b" />
                <span>Выйти</span>
              </button>
            )}
          </div>
        )}

        {!isTouch && !hud.pointerLocked && !hud.activeNote && !hud.mapExpanded && (
          <div
            className="mt-6 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#e6ddd0]/78"
            style={{ textShadow: shadowText }}
          >
            <span className="inline-flex items-center gap-1">
              <KeyPrompt glyph="mouse_move" size={17} color="#c49650" />
              <span>Нажмите для обзора</span>
            </span>
            <span aria-hidden="true" className="text-[#8f969c]">·</span>
            <span className="inline-flex items-center gap-1">
              <KeyPrompt glyph="r" size={15} color="#e6ddd0" />
              <span>радар</span>
            </span>
            <span aria-hidden="true" className="text-[#8f969c]">·</span>
            <span className="inline-flex items-center gap-1">
              <KeyPrompt glyph="t" size={15} color="#e6ddd0" />
              <span>Денис</span>
            </span>
          </div>
        )}
      </div>

      {/* Bottom row: subtitle + whisper-thin meters (only handheld МД-13 radar is active) */}
      <div className="relative z-20 flex items-end justify-between gap-4">
        {!isTouch && <div className="w-24 shrink-0" />}

        <div className="flex-1 flex flex-col items-center justify-end gap-2 px-2 pb-1">
          {hud.subtitle && (
            <div
              className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center text-white leading-snug ${
                isTouch
                  ? 'text-[11px] max-w-[min(56vw,26rem)] px-4 py-1'
                  : 'text-[12px] sm:text-[13px] max-w-[78vw] sm:max-w-xl px-2'
              }`}
              style={{
                color: '#ffffff',
                background: isTouch
                  ? 'linear-gradient(to right, transparent, rgba(0,0,0,0.56) 14%, rgba(0,0,0,0.56) 86%, transparent)'
                  : undefined,
                bottom: isTouch
                  ? 'max(0.85rem, calc(env(safe-area-inset-bottom) + 0.45rem))'
                  : 'max(0.65rem, env(safe-area-inset-bottom))',
                textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.8)',
              }}
            >
              {hud.subtitle.text}
            </div>
          )}

          {!isTouch && settings.showKeyHints && (
            <div
              className={`hidden lg:flex items-center gap-3 text-[11px] text-[#a3aaaf]/90 transition-opacity duration-150 ${hud.subtitle ? 'opacity-0' : 'opacity-100'}`}
              style={{ textShadow: shadowText }}
            >
              <WasdPrompt size={15} color="#cfc7ba" />
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="e" size={16} color="#e6c484" />
                <span>действие</span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="f" size={16} color="#cfc7ba" />
                <span>фонарь</span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="q" size={16} color="#cfc7ba" />
                <span>болт</span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="c" size={16} color="#cfc7ba" />
                <span>тихо</span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="shift" size={16} color="#cfc7ba" />
                <span>бег</span>
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="r" size={16} color="#cfc7ba" />
                <span>радар</span>
              </span>
              {onToggleMap && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="px-1 py-[1px] text-[10px] font-mono-num leading-none border border-[#cfc7ba]/55 text-[#cfc7ba]">M</span>
                  <span>схема</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <KeyPrompt glyph="t" size={16} color="#cfc7ba" />
                <span>Денис</span>
              </span>
            </div>
          )}
        </div>

        {/* Minimal corner meters */}
        {!isTouch && (
          <div
            className="flex flex-col gap-2.5 min-w-[148px] pb-1 shrink-0"
            style={{ textShadow: shadowText }}
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-[#e6ddd0]/85">
                  <KeyPrompt glyph={batteryGlyph} size={15} color={batteryColor} />
                  Фонарь
                </span>
                <span className={`font-mono-num ${hud.battery < 20 ? 'text-[#d4493b]' : 'text-[#8f969c]'}`}>
                  {Math.round(hud.battery)}%
                </span>
              </div>
              <div className="h-[2px] w-full bg-white/14 overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.round(hud.battery)}%`,
                    backgroundColor: hud.battery < 20 ? '#b83228' : hud.flashlightOn ? '#c49650' : '#5e6469',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#e6ddd0]/80">Выносливость</span>
                <span className="font-mono-num text-[#8f969c]">{Math.round(hud.stamina)}%</span>
              </div>
              <div className="h-[2px] w-full bg-white/14 overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.round(hud.stamina)}%`,
                    backgroundColor: hud.stamina < 25 ? '#b83228' : '#e6ddd0',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8f969c]">
              <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
              <span>{hud.crouching ? 'Тихо' : hud.sprinting ? 'Бег' : 'Шаг'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Aged archival factory paper note modal */}
      {hud.activeNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={hud.activeNote.title}
          onClick={onCloseNote}
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="paper-dossier relative w-full max-w-lg text-[#1c1814] p-6 sm:p-8 shadow-2xl max-h-[88dvh] overflow-y-auto border border-[#8f7f62]/45"
          >
            <div className="border border-[#1c1814]/15 p-4 sm:p-5">
              <div className="flex items-center justify-between text-[10px] font-mono-num uppercase tracking-[0.14em] text-[#7a3428]/85 pb-2">
                <span className="inline-flex items-center gap-1.5">
                  <img
                    src={UI_ASSETS.signRadiation}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 object-contain opacity-75"
                  />
                  <span>Завод №13 · Архивный документ</span>
                </span>
                <span className="border border-[#7a3428]/45 px-1.5 py-0.5 text-[9px] tracking-[0.16em]">ДСП</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-num text-[#5b503e] pb-3 border-b border-[#1c1814]/20">
                <span>{hud.activeNote.author}</span>
                <span>{hud.activeNote.date}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl text-[#17130f] mt-4 mb-3 tracking-wide">
                {hud.activeNote.title}
              </h3>
              <p className="text-sm leading-relaxed whitespace-pre-line text-[#2a241d]">
                {hud.activeNote.body}
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                {!isTouch && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#5b503e]">
                    <KeyPrompt glyph="esc" size={16} color="#5b503e" />
                    <span>/</span>
                    <KeyPrompt glyph="e" size={15} color="#5b503e" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={onCloseNote}
                  className="px-5 py-2 text-xs font-medium bg-[#181b1e] text-[#e6ddd0] hover:bg-[#2a2f34] transition-colors cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chase QTE overlay rendered above MobileControls (z-25) and bottom row (z-20) so mobile taps never get swallowed */}
      {hud.chasePrompt && !hud.hiding && !hud.activeNote && !hud.mapExpanded && (
        <div
          className="pointer-events-auto fixed left-1/2 -translate-x-1/2 z-40 flex flex-col items-center touch-none select-none"
          style={{
            bottom: isTouch
              ? 'max(6.4rem, calc(env(safe-area-inset-bottom) + 5.8rem))'
              : 'max(4.4rem, calc(env(safe-area-inset-bottom) + 3.8rem))',
          }}
        >
          {hud.chasePrompt.status === 'active' ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerChasePrompt?.();
              }}
              onClick={(e) => {
                e.stopPropagation();
                onTriggerChasePrompt?.();
              }}
              className="flex flex-col items-center gap-1.5 px-7 py-3 min-h-[56px] border-2 border-[#f0c078] bg-[#140d09]/95 text-[#fff4de] hover:bg-[#26160d] active:scale-95 transition-transform cursor-pointer shadow-2xl touch-none select-none animate-pulse"
            >
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-display tracking-wider uppercase whitespace-nowrap">
                {!isTouch && <KeyPrompt glyph="e_solid" size={18} color="#f0c078" />}
                <span>{hud.chasePrompt.label}</span>
              </span>
              <span className="w-44 sm:w-52 h-2 bg-white/15 overflow-hidden block">
                <span
                  className="block h-full origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.chasePrompt.progress))})`,
                    backgroundColor: hud.chasePrompt.progress < 0.35 ? '#d4493b' : '#f0c078',
                  }}
                />
              </span>
            </button>
          ) : (
            <span
              className={`px-4 py-1.5 text-xs font-mono-num tracking-widest uppercase border whitespace-nowrap ${
                hud.chasePrompt.status === 'hit'
                  ? 'border-[#6fe39c] bg-[#0b1f14]/94 text-[#9df5be]'
                  : 'border-[#d4493b] bg-[#240a08]/94 text-[#ff9f96]'
              }`}
            >
              {hud.chasePrompt.status === 'hit' ? 'УСПЕХ · ВЫИГРАНО ВРЕМЯ' : 'СРЫВ · ОН БЛИЖЕ!'}
            </span>
          )}
        </div>
      )}

      {hud.mapExpanded && (
        <RadarAndMap
          hideMiniCard
          mode="map"
          expanded={hud.mapExpanded}
          blips={hud.radarBlips}
          sweepAngle={hud.radarSweepAngle}
          dangerLevel={hud.dangerLevel}
          mapData={hud.mapData}
          grid={mapGrid ?? null}
          onToggleMode={() => {}}
          onToggleExpand={() => onToggleMap?.()}
        />
      )}
    </div>
  );
}
