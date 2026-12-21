import { useEffect, useRef, useState } from 'react';
import { Flashlight, Hand, PersonStanding, Target, Volume2, Wind, Zap } from 'lucide-react';
import type { GameHudState } from '../game/types';

interface MobileControlsProps {
  hud: GameHudState;
  onMove: (x: number, z: number) => void;
  onLook: (dx: number, dy: number) => void;
  onSprint: (active: boolean) => void;
  onHoldBreath: (active: boolean) => void;
  onInteract: () => void;
  onThrowBolt: () => void;
  onFlashlight: () => void;
  onCrouch: () => void;
  onShout: () => void;
}

export function MobileControls({
  hud,
  onMove,
  onLook,
  onSprint,
  onHoldBreath,
  onInteract,
  onThrowBolt,
  onFlashlight,
  onCrouch,
  onShout,
}: MobileControlsProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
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
    return () => window.removeEventListener('resize', check);
  }, []);

  // Reset sprint toggle and movement if player hides, pauses, dies, or opens a note
  useEffect(() => {
    if (hud.phase !== 'playing' || hud.hiding || hud.activeNote || hud.mapExpanded) {
      joyTouchId.current = null;
      lookTouchId.current = null;
      setKnob({ x: 0, y: 0 });
      setJoyActive(false);
      onMove(0, 0);
      if (hud.hiding || hud.phase !== 'playing') {
        setSprintLocked(false);
        onSprint(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hud.phase, hud.hiding, hud.activeNote, hud.mapExpanded]);

  if (!isTouchDevice || hud.phase !== 'playing' || hud.activeNote || hud.mapExpanded) return null;

  const MAX_RADIUS = 42;
  const DEADZONE = 0.12;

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
    const scaled = (normDist - DEADZONE) / (1 - DEADZONE);
    const nx = dist > 0.001 ? (rawDx / dist) * scaled : 0;
    const ny = dist > 0.001 ? (rawDy / dist) * scaled : 0;
    onMove(nx, -ny);
  };

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    joyTouchId.current = t.identifier;
    joyOrigin.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    setJoyActive(true);
    applyJoystickVector(t.clientX - joyOrigin.current.x, t.clientY - joyOrigin.current.y);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== joyTouchId.current) continue;
      applyJoystickVector(t.clientX - joyOrigin.current.x, t.clientY - joyOrigin.current.y);
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setJoyActive(false);
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    lookTouchId.current = t.identifier;
    lookLast.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== lookTouchId.current) continue;
      const dx = t.clientX - lookLast.current.x;
      const dy = t.clientY - lookLast.current.y;
      lookLast.current = { x: t.clientX, y: t.clientY };
      onLook(dx * 1.15, dy * 1.05);
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
      }
    }
  };

  const toggleSprint = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !sprintLocked;
    setSprintLocked(next);
    onSprint(next);
  };

  const handleCrouchTap = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!hud.crouching && sprintLocked) {
      setSprintLocked(false);
      onSprint(false);
    }
    onCrouch();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-25 touch-none select-none">
      {/* Right-side swipe-to-look area (never blocks top HUD or left joystick) */}
      <div
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[34%] touch-none"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Ergonomic left virtual movement joystick */}
      {!hud.hiding && (
        <div
          className="pointer-events-auto absolute flex items-center justify-center rounded-full touch-none"
          style={{
            left: 'max(1rem, env(safe-area-inset-left))',
            bottom: 'max(1rem, env(safe-area-inset-bottom))',
            width: '7rem',
            height: '7rem',
            backgroundColor: joyActive ? 'rgba(10, 14, 18, 0.56)' : 'rgba(6, 9, 12, 0.36)',
            border: joyActive
              ? '1.5px solid rgba(209, 163, 90, 0.72)'
              : '1px solid rgba(209, 163, 90, 0.34)',
            boxShadow: joyActive ? '0 0 22px rgba(209, 163, 90, 0.16)' : 'none',
          }}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
        >
          {/* Subtle inner crosshair guides */}
          <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
          <div
            className="pointer-events-none w-11 h-11 rounded-full transition-transform duration-0"
            style={{
              backgroundColor: joyActive ? 'rgba(209, 163, 90, 0.85)' : 'rgba(209, 163, 90, 0.58)',
              border: '1.5px solid rgba(242, 237, 227, 0.72)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)',
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      )}

      {/* Right thumb action cluster with safe-area padding */}
      <div
        className="pointer-events-auto absolute flex flex-col items-end gap-2.5 touch-none"
        style={{
          right: 'max(0.9rem, env(safe-area-inset-right))',
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Prominent Interact Button whenever player faces an interactive object */}
        {!hud.hiding && hud.interactionPrompt && (
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="px-4 h-12 rounded-full flex items-center gap-2 text-xs font-semibold text-[#0b0e12] bg-[#d1a35a] border border-[#f5dfa9] active:scale-95 shadow-[0_6px_22px_rgba(209,163,90,0.45)] touch-none"
            aria-label="Действие"
          >
            <Hand className="w-4.5 h-4.5" />
            <span>Взять / Действ.</span>
          </button>
        )}

        {hud.hiding ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              className="px-5 h-12 rounded-full flex items-center gap-2 border text-xs font-semibold text-[#0b0e12] bg-[#d1a35a] border-[#f2d49a] active:scale-95 shadow-lg touch-none"
              aria-label="Выйти из шкафа"
            >
              <Hand className="w-4 h-4" />
              <span>Выйти</span>
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onHoldBreath(true);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                onHoldBreath(false);
              }}
              onTouchCancel={() => onHoldBreath(false)}
              className="px-5 h-12 rounded-full flex items-center gap-2 border text-xs font-semibold text-[#ece7dc] active:scale-95 touch-none"
              style={{
                backgroundColor: hud.holdingBreath ? 'rgba(116, 226, 160, 0.34)' : 'rgba(184, 42, 34, 0.8)',
                borderColor: hud.holdingBreath ? '#74e2a0' : '#ef6351',
              }}
            >
              <Wind className="w-4 h-4" />
              <span>Дыхание</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-end gap-2">
            {/* Upper compact utility row: Bolt + Shout */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onThrowBolt();
                }}
                disabled={hud.bolts <= 0}
                className="relative w-11 h-11 rounded-full flex items-center justify-center border border-[#d1a35a]/50 text-[#e6be72] active:scale-95 disabled:opacity-35 touch-none"
                style={{ backgroundColor: 'rgba(6, 9, 12, 0.62)' }}
                aria-label="Бросить болт"
              >
                <Target className="w-4.5 h-4.5" />
                <span className="absolute -top-1 -right-0.5 text-[9px] font-mono-num bg-[#0b0e12] text-[#e6be72] border border-[#d1a35a]/55 rounded-full w-4 h-4 flex items-center justify-center">
                  {hud.bolts}
                </span>
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onShout();
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center border border-white/25 text-[#ece7dc]/95 active:scale-95 touch-none"
                style={{ backgroundColor: 'rgba(6, 9, 12, 0.62)' }}
                aria-label="Крик"
              >
                <Volume2 className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Lower primary thumb row: Flashlight + Crouch + Sprint TOGGLE */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onFlashlight();
                }}
                className="w-12 h-12 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                style={{
                  backgroundColor: hud.flashlightOn ? 'rgba(209, 163, 90, 0.34)' : 'rgba(6, 9, 12, 0.62)',
                  borderColor: hud.flashlightOn ? '#e6be72' : 'rgba(209, 163, 90, 0.42)',
                  color: hud.flashlightOn ? '#f5e4be' : '#cfd6dc',
                }}
                aria-label="Фонарик"
              >
                <Flashlight className="w-4.5 h-4.5" />
                <span className="text-[8px] font-mono-num leading-none mt-0.5">Свет</span>
              </button>
              <button
                type="button"
                onTouchStart={handleCrouchTap}
                className="w-12 h-12 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                style={{
                  backgroundColor: hud.crouching ? 'rgba(116, 226, 160, 0.3)' : 'rgba(6, 9, 12, 0.62)',
                  borderColor: hud.crouching ? '#74e2a0' : 'rgba(255,255,255,0.24)',
                  color: hud.crouching ? '#b8f5cf' : '#ece7dc',
                }}
                aria-label="Присесть"
              >
                <PersonStanding className="w-4.5 h-4.5" />
                <span className="text-[8px] font-mono-num leading-none mt-0.5">Тихо</span>
              </button>
              <button
                type="button"
                onTouchStart={toggleSprint}
                className="w-13 h-13 rounded-full flex flex-col items-center justify-center border active:scale-95 touch-none"
                style={{
                  backgroundColor:
                    sprintLocked || hud.sprinting ? 'rgba(209, 163, 90, 0.42)' : 'rgba(6, 9, 12, 0.64)',
                  borderColor:
                    sprintLocked || hud.sprinting ? '#f5d48a' : 'rgba(209, 163, 90, 0.5)',
                  color: sprintLocked || hud.sprinting ? '#fff2cf' : '#d1a35a',
                  boxShadow: sprintLocked ? '0 0 16px rgba(209, 163, 90, 0.35)' : 'none',
                }}
                aria-label="Бег (переключатель)"
              >
                <Zap className="w-5 h-5" />
                <span className="text-[8px] font-mono-num leading-none mt-0.5">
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
