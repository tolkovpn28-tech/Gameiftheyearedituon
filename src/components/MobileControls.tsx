import { useEffect, useRef, useState } from 'react';
import { Flashlight, PersonStanding, Radar, Volume2, Zap } from 'lucide-react';
import { KeyPrompt } from './KeyPrompt';
import type { GameHudState } from '../game/types';

interface MobileControlsProps {
  hud: GameHudState;
  vibrationEnabled: boolean;
  onMove: (x: number, z: number) => void;
  onLook: (dx: number, dy: number) => void;
  onSprint: (active: boolean) => void;
  onHoldBreath: (active: boolean) => void;
  onInteract: () => void;
  onThrowBolt: () => void;
  onFlashlight: () => void;
  onCrouch: () => void;
  onShout: () => void;
  onToggleRadarTarget: () => void;
}

const MAX_RADIUS = 48;
const DEADZONE = 0.08;

function pulseHaptic(ms = 10, enabled = true) {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

function shortPromptLabel(prompt: string | null): string {
  if (!prompt) return 'Действие';
  const cleaned = prompt.replace(/^\[E\]\s*/i, '').trim();
  if (cleaned.length <= 20) return cleaned;
  return `${cleaned.slice(0, 19).trimEnd()}…`;
}

export function MobileControls({
  hud,
  vibrationEnabled,
  onMove,
  onLook,
  onSprint,
  onHoldBreath,
  onInteract,
  onThrowBolt,
  onFlashlight,
  onCrouch,
  onShout,
  onToggleRadarTarget,
}: MobileControlsProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [joyCenter, setJoyCenter] = useState<{ x: number; y: number } | null>(null);
  const [sprintLocked, setSprintLocked] = useState(false);

  const joyTouchId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lookTouchId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const check = () => {
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(hasTouch);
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

  // Reset sprint toggle and movement if player hides, pauses, dies, opens a note or keypad
  const isActivePlayPhase = hud.phase === 'playing' || hud.phase === 'prologue';
  const isKeypadOpen = Boolean(hud.prologue?.keypadOpen);
  useEffect(() => {
    if (!isActivePlayPhase || hud.hiding || hud.activeNote || hud.mapExpanded || hud.cctvActive || isKeypadOpen) {
      joyTouchId.current = null;
      lookTouchId.current = null;
      setKnob({ x: 0, y: 0 });
      setJoyActive(false);
      setJoyCenter(null);
      onMove(0, 0);
      if (!hud.hiding || !isActivePlayPhase || hud.activeNote || hud.mapExpanded || hud.cctvActive || isKeypadOpen) {
        onHoldBreath(false);
      }
      if (hud.hiding || !isActivePlayPhase) {
        setSprintLocked(false);
        onSprint(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActivePlayPhase, hud.hiding, hud.activeNote, hud.mapExpanded, hud.cctvActive, isKeypadOpen]);

  // Safety reset if browser loses focus / phone switches apps mid-drag or unmounts
  useEffect(() => {
    const clearAllTouches = () => {
      joyTouchId.current = null;
      lookTouchId.current = null;
      setKnob({ x: 0, y: 0 });
      setJoyActive(false);
      setJoyCenter(null);
      setSprintLocked(false);
      onMove(0, 0);
      onSprint(false);
      onHoldBreath(false);
    };
    window.addEventListener('blur', clearAllTouches);
    document.addEventListener('visibilitychange', clearAllTouches);
    return () => {
      window.removeEventListener('blur', clearAllTouches);
      document.removeEventListener('visibilitychange', clearAllTouches);
      onMove(0, 0);
      onSprint(false);
      onHoldBreath(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clear local sprint lock if the engine stopped sprinting due to exhausted stamina
  useEffect(() => {
    if (sprintLocked && !hud.sprinting && hud.stamina <= 6) {
      setSprintLocked(false);
      onSprint(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprintLocked, hud.sprinting, hud.stamina]);

  if (!isTouchDevice || !isActivePlayPhase || hud.activeNote || hud.mapExpanded || hud.cctvActive || isKeypadOpen) return null;

  const applyJoystickVector = (rawDx: number, rawDy: number) => {
    let dx = rawDx;
    let dy = rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });

    const normDist = Math.min(1, dist / MAX_RADIUS);
    if (normDist < DEADZONE) {
      onMove(0, 0);
      return;
    }
    const linear = (normDist - DEADZONE) / (1 - DEADZONE);
    // Gentle quadratic-blended precision curve near center for quiet creeping
    const scaled = linear * (0.45 + 0.55 * linear);
    const nx = dist > 0.001 ? (rawDx / dist) * scaled : 0;
    const ny = dist > 0.001 ? (rawDy / dist) * scaled : 0;
    onMove(nx, -ny);
  };

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyTouchId.current !== null) return;
    let picked: React.Touch | null = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const cand = e.changedTouches[i];
      if (cand.identifier !== lookTouchId.current) {
        picked = cand;
        break;
      }
    }
    if (!picked) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Clamp floating joystick center inside safe visible margins
    const cx = Math.max(76, Math.min(vw * 0.34, picked.clientX));
    const cy = Math.max(vh * 0.48, Math.min(vh - 76, picked.clientY));
    joyTouchId.current = picked.identifier;
    joyOrigin.current = { x: cx, y: cy };
    setJoyCenter({ x: cx, y: cy });
    setJoyActive(true);
    applyJoystickVector(picked.clientX - cx, picked.clientY - cy);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== joyTouchId.current) continue;
      applyJoystickVector(t.clientX - joyOrigin.current.x, t.clientY - joyOrigin.current.y);
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setJoyActive(false);
        setJoyCenter(null);
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current !== null) return;
    let picked: React.Touch | null = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const cand = e.changedTouches[i];
      if (cand.identifier !== joyTouchId.current) {
        picked = cand;
        break;
      }
    }
    if (!picked) return;
    lookTouchId.current = picked.identifier;
    lookLast.current = { x: picked.clientX, y: picked.clientY };
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== lookTouchId.current) continue;
      const dx = t.clientX - lookLast.current.x;
      const dy = t.clientY - lookLast.current.y;
      lookLast.current = { x: t.clientX, y: t.clientY };
      // Mild velocity acceleration: slow drags stay accurate, quick swipes execute fast 180° turns
      const speed = Math.hypot(dx, dy);
      const accel = Math.min(2.15, 1.0 + Math.max(0, speed - 3) * 0.048);
      onLook(dx * 1.18 * accel, dy * 0.92 * Math.min(1.5, accel));
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
      }
    }
  };

  const swallowMove = (e: React.TouchEvent<HTMLElement>) => {
    e.stopPropagation();
  };

  const toggleSprint = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    pulseHaptic(10, vibrationEnabled);
    const next = !sprintLocked;
    setSprintLocked(next);
    onSprint(next);
  };

  const handleCrouchTap = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    pulseHaptic(8, vibrationEnabled);
    if (!hud.crouching && sprintLocked) {
      setSprintLocked(false);
      onSprint(false);
    }
    onCrouch();
  };

  const canInteract = !hud.hiding && Boolean(hud.interactionPrompt);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-25 touch-none select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Generous right-side swipe-to-look area (zero overlap with joystick zone!) */}
      <div
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[38%] touch-none"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Forgiving dynamic left-thumb floating joystick zone */}
      {!hud.hiding && (
        <div
          className="pointer-events-auto absolute left-0 bottom-0 w-[38%] h-[62%] touch-none"
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
        >
          {/* Floating active ring OR quiet resting anchor */}
          <div
            className="pointer-events-none flex items-center justify-center rounded-full"
            style={
              joyActive && joyCenter
                ? {
                    position: 'fixed',
                    left: `${joyCenter.x}px`,
                    top: `${joyCenter.y}px`,
                    width: '7.6rem',
                    height: '7.6rem',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: 'rgba(10, 14, 18, 0.56)',
                    border: '1.5px solid rgba(209, 163, 90, 0.78)',
                    boxShadow: '0 0 24px rgba(209, 163, 90, 0.18)',
                  }
                : {
                    position: 'absolute',
                    left: 'max(1.1rem, env(safe-area-inset-left))',
                    bottom: 'max(1.1rem, env(safe-area-inset-bottom))',
                    width: '7.2rem',
                    height: '7.2rem',
                    backgroundColor: 'rgba(6, 9, 12, 0.28)',
                    border: '1px solid rgba(209, 163, 90, 0.28)',
                  }
            }
          >
            <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
            <div
              className="pointer-events-none w-12 h-12 rounded-full"
              style={{
                backgroundColor: joyActive ? 'rgba(209, 163, 90, 0.88)' : 'rgba(209, 163, 90, 0.44)',
                border: '1.5px solid rgba(242, 237, 227, 0.72)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)',
                transform: `translate(${knob.x}px, ${knob.y}px)`,
              }}
            />
          </div>
        </div>
      )}

      {/* Right thumb ergonomic action cluster with safe-area padding */}
      <div
        className="pointer-events-auto absolute flex flex-col items-end gap-2.5 touch-none"
        style={{
          right: 'max(0.85rem, env(safe-area-inset-right))',
          bottom: 'max(0.9rem, env(safe-area-inset-bottom))',
        }}
        onTouchMove={swallowMove}
      >
        {/* Persistent Interact button when not hiding (no layout jump!) */}
        {!hud.hiding && (
          <button
            type="button"
            disabled={!canInteract}
            onTouchStart={(e) => {
              e.stopPropagation();
              if (!canInteract) return;
              pulseHaptic(14, vibrationEnabled);
              onInteract();
            }}
            onTouchMove={swallowMove}
            className="px-4 min-h-[50px] min-w-[138px] max-w-[210px] rounded-full flex items-center justify-center gap-2 text-xs font-semibold transition-opacity active:scale-95 touch-none"
            style={{
              backgroundColor: canInteract ? '#d1a35a' : 'rgba(8, 11, 15, 0.34)',
              color: canInteract ? '#0b0e12' : 'rgba(230, 221, 208, 0.38)',
              border: canInteract
                ? '1.5px solid #f5dfa9'
                : '1px solid rgba(209, 163, 90, 0.2)',
              boxShadow: canInteract ? '0 6px 22px rgba(209,163,90,0.42)' : 'none',
              opacity: canInteract ? 1 : 0.65,
            }}
            aria-label="Действие"
          >
            <span className="shrink-0 flex items-center justify-center">
              <KeyPrompt
                glyph="touch_tap"
                size={18}
                color={canInteract ? '#0b0e12' : 'rgba(230, 221, 208, 0.45)'}
              />
            </span>
            <span className="truncate">{shortPromptLabel(hud.interactionPrompt)}</span>
          </button>
        )}

        {hud.hiding ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                pulseHaptic(12, vibrationEnabled);
                onInteract();
              }}
              onTouchMove={swallowMove}
              className="px-5 h-13 rounded-full flex items-center gap-2 border text-xs font-semibold text-[#0b0e12] bg-[#d1a35a] border-[#f2d49a] active:scale-95 shadow-lg touch-none"
              aria-label="Выйти из шкафа"
            >
              <KeyPrompt glyph="touch_tap" size={18} color="#0b0e12" />
              <span>Выйти</span>
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                pulseHaptic(10, vibrationEnabled);
                onHoldBreath(true);
              }}
              onTouchMove={swallowMove}
              onTouchEnd={(e) => {
                e.stopPropagation();
                onHoldBreath(false);
              }}
              onTouchCancel={() => onHoldBreath(false)}
              className="px-5 h-13 rounded-full flex items-center gap-2 border text-xs font-semibold text-[#ece7dc] active:scale-95 touch-none"
              style={{
                backgroundColor: hud.holdingBreath ? 'rgba(116, 226, 160, 0.36)' : 'rgba(184, 42, 34, 0.84)',
                borderColor: hud.holdingBreath ? '#74e2a0' : '#ef6351',
              }}
              aria-pressed={hud.holdingBreath}
              aria-label="Задержать дыхание"
            >
              <KeyPrompt glyph="touch_hold" size={18} color="#ece7dc" />
              <span>Дыхание</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-end gap-2.5">
            {/* Upper utility row: Radar mode + Bolt + Shout (factory chapter only) */}
            {hud.phase === 'playing' && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    pulseHaptic(8, vibrationEnabled);
                    onToggleRadarTarget();
                  }}
                  onTouchMove={swallowMove}
                  className="w-12 h-12 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                  style={{
                    backgroundColor:
                      hud.radarTargetMode === 'denis' ? 'rgba(184, 42, 34, 0.52)' : 'rgba(6, 9, 12, 0.66)',
                    borderColor:
                      hud.radarTargetMode === 'denis' ? '#f06e5c' : 'rgba(125, 232, 168, 0.45)',
                    color: hud.radarTargetMode === 'denis' ? '#ffe0d9' : '#b2f5ca',
                    boxShadow:
                      hud.radarTargetMode === 'denis' ? '0 0 14px rgba(240, 110, 92, 0.45)' : 'none',
                  }}
                  aria-pressed={hud.radarTargetMode === 'denis'}
                  aria-label="Режим радара: только Денис"
                >
                  <Radar className="w-4.5 h-4.5" />
                  <span className="text-[8px] font-mono-num leading-none mt-0.5">
                    {hud.radarTargetMode === 'denis' ? 'Денис' : 'Все'}
                  </span>
                </button>
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (hud.bolts <= 0) return;
                    pulseHaptic(10, vibrationEnabled);
                    onThrowBolt();
                  }}
                  onTouchMove={swallowMove}
                  disabled={hud.bolts <= 0}
                  className="relative w-12 h-12 rounded-full flex flex-col items-center justify-center border border-[#d1a35a]/52 text-[#e6be72] active:scale-95 disabled:opacity-35 touch-none"
                  style={{ backgroundColor: 'rgba(6, 9, 12, 0.66)' }}
                  aria-label="Бросить болт"
                >
                  <KeyPrompt glyph="target" size={18} color="#e6be72" />
                  <span className="text-[8px] font-mono-num leading-none mt-0.5">Болт</span>
                  <span className="absolute -top-1 -right-0.5 text-[10px] font-mono-num bg-[#0b0e12] text-[#e6be72] border border-[#d1a35a]/60 rounded-full w-4.5 h-4.5 flex items-center justify-center">
                    {hud.bolts}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={hud.shoutCooldown > 0}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (hud.shoutCooldown > 0) return;
                    pulseHaptic(10, vibrationEnabled);
                    onShout();
                  }}
                  onTouchMove={swallowMove}
                  className="w-12 h-12 rounded-full flex flex-col items-center justify-center border border-white/25 text-[#ece7dc]/95 active:scale-95 disabled:opacity-35 touch-none"
                  style={{ backgroundColor: 'rgba(6, 9, 12, 0.66)' }}
                  aria-label="Крик"
                >
                  <Volume2 className="w-4.5 h-4.5" />
                  <span className="text-[8px] font-mono-num leading-none mt-0.5">
                    {hud.shoutCooldown > 0 ? `${Math.ceil(hud.shoutCooldown)}с` : 'Крик'}
                  </span>
                </button>
              </div>
            )}

            {/* Lower primary thumb row: larger 56px targets */}
            <div className="flex items-center gap-2.5">
              {(hud.phase !== 'prologue' || hud.prologue?.hasFlashlight) && (
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    pulseHaptic(8, vibrationEnabled);
                    onFlashlight();
                  }}
                  onTouchMove={swallowMove}
                  className="w-14 h-14 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                  style={{
                    backgroundColor: hud.flashlightOn ? 'rgba(209, 163, 90, 0.36)' : 'rgba(6, 9, 12, 0.66)',
                    borderColor: hud.flashlightOn ? '#e6be72' : 'rgba(209, 163, 90, 0.42)',
                    color: hud.flashlightOn ? '#f5e4be' : '#cfd6dc',
                  }}
                  aria-pressed={hud.flashlightOn}
                  aria-label="Фонарик"
                >
                  <Flashlight className="w-5 h-5" />
                  <span className="text-[9px] font-mono-num leading-none mt-0.5">Свет</span>
                </button>
              )}
              <button
                type="button"
                onTouchStart={handleCrouchTap}
                onTouchMove={swallowMove}
                className="w-14 h-14 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                style={{
                  backgroundColor: hud.crouching ? 'rgba(116, 226, 160, 0.32)' : 'rgba(6, 9, 12, 0.66)',
                  borderColor: hud.crouching ? '#74e2a0' : 'rgba(255,255,255,0.28)',
                  color: hud.crouching ? '#b8f5cf' : '#ece7dc',
                }}
                aria-pressed={hud.crouching}
                aria-label="Присесть"
              >
                <PersonStanding className="w-5 h-5" />
                <span className="text-[9px] font-mono-num leading-none mt-0.5">Тихо</span>
              </button>
              <button
                type="button"
                onTouchStart={toggleSprint}
                onTouchMove={swallowMove}
                className="w-14 h-14 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                style={{
                  backgroundColor:
                    sprintLocked || hud.sprinting ? 'rgba(209, 163, 90, 0.44)' : 'rgba(6, 9, 12, 0.68)',
                  borderColor:
                    sprintLocked || hud.sprinting ? '#f5d48a' : 'rgba(209, 163, 90, 0.52)',
                  color: sprintLocked || hud.sprinting ? '#fff2cf' : '#d1a35a',
                  boxShadow: sprintLocked ? '0 0 18px rgba(209, 163, 90, 0.4)' : 'none',
                }}
                aria-pressed={sprintLocked || hud.sprinting}
                aria-label="Бег (переключатель)"
              >
                <Zap className="w-5 h-5" />
                <span className="text-[9px] font-mono-num leading-none mt-0.5">
                  {sprintLocked ? 'Бег!' : 'Бег'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
