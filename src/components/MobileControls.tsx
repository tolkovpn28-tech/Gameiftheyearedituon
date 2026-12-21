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

  if (!isTouchDevice || hud.phase !== 'playing' || hud.activeNote || hud.mapExpanded) return null;

  const MAX_RADIUS = 34;

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    joyTouchId.current = t.identifier;
    joyOrigin.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    setKnob({ x: 0, y: 0 });
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== joyTouchId.current) continue;
      let dx = t.clientX - joyOrigin.current.x;
      let dy = t.clientY - joyOrigin.current.y;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_RADIUS) {
        dx = (dx / dist) * MAX_RADIUS;
        dy = (dy / dist) * MAX_RADIUS;
      }
      setKnob({ x: dx, y: dy });
      onMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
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
      onLook(dx, dy);
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
      }
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-25 touch-none select-none">
      {/* Right-half invisible swipe-to-look surface */}
      <div
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[38%]"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Left virtual movement joystick (clean lower-left zone, zero overlap) */}
      {!hud.hiding && (
        <div
          className="pointer-events-auto absolute bottom-4 left-4 w-24 h-24 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(6, 9, 12, 0.36)',
            border: '1px solid rgba(209, 163, 90, 0.34)',
          }}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
        >
          <div
            className="w-9 h-9 rounded-full"
            style={{
              backgroundColor: 'rgba(209, 163, 90, 0.62)',
              border: '1px solid rgba(242, 237, 227, 0.55)',
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      )}

      {/* Right thumb action cluster: Interact + Utility */}
      <div className="pointer-events-auto absolute bottom-4 right-3.5 flex flex-col items-end gap-2">
        {!hud.hiding && hud.interactionPrompt && (
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="w-12 h-12 rounded-full flex items-center justify-center text-[#0b0e12] bg-[#d1a35a]/92 active:scale-95 shadow-lg"
            aria-label="Действие"
          >
            <Hand className="w-5 h-5" />
          </button>
        )}

        {/* Row 2: Movement & utility buttons */}
        <div className="flex items-center gap-1.5">
          {hud.hiding ? (
            <>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onInteract();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onInteract();
                }}
                className="px-4 h-11 rounded-full flex items-center gap-1.5 border text-xs font-semibold text-[#0b0e12] bg-[#d1a35a] border-[#f2d49a] active:scale-95 shadow-lg"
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
                className="px-4 h-11 rounded-full flex items-center gap-1.5 border text-xs font-medium text-[#ece7dc]"
                style={{
                  backgroundColor: hud.holdingBreath ? 'rgba(116, 226, 160, 0.28)' : 'rgba(184, 42, 34, 0.72)',
                  borderColor: hud.holdingBreath ? '#74e2a0' : '#ef6351',
                }}
              >
                <Wind className="w-4 h-4" />
                <span>Дыхание</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onThrowBolt();
                }}
                disabled={hud.bolts <= 0}
                className="relative w-10 h-10 rounded-full flex items-center justify-center border border-[#d1a35a]/45 text-[#e6be72] active:scale-95 disabled:opacity-35"
                style={{ backgroundColor: 'rgba(6, 9, 12, 0.56)' }}
                aria-label="Бросить болт"
              >
                <Target className="w-4 h-4" />
                <span className="absolute -top-1 -right-0.5 text-[8px] font-mono-num bg-[#0b0e12] text-[#e6be72] border border-[#d1a35a]/45 rounded-full w-3.5 h-3.5 flex items-center justify-center">
                  {hud.bolts}
                </span>
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onShout();
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center border border-white/20 text-[#ece7dc]/90 active:scale-95"
                style={{ backgroundColor: 'rgba(6, 9, 12, 0.56)' }}
                aria-label="Крик"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onFlashlight();
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center border border-[#d1a35a]/45 text-[#ece7dc] active:scale-95"
                style={{
                  backgroundColor: hud.flashlightOn ? 'rgba(209, 163, 90, 0.28)' : 'rgba(6, 9, 12, 0.56)',
                }}
                aria-label="Фонарик"
              >
                <Flashlight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onCrouch();
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center border text-[#ece7dc] active:scale-95"
                style={{
                  backgroundColor: hud.crouching ? 'rgba(116, 226, 160, 0.26)' : 'rgba(6, 9, 12, 0.56)',
                  borderColor: hud.crouching ? '#74e2a0' : 'rgba(255,255,255,0.2)',
                }}
                aria-label="Присесть"
              >
                <PersonStanding className="w-4 h-4" />
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onSprint(true);
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  onSprint(false);
                }}
                onTouchCancel={() => onSprint(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center border border-[#d1a35a]/50 text-[#d1a35a] active:scale-95"
                style={{
                  backgroundColor: hud.sprinting ? 'rgba(209, 163, 90, 0.3)' : 'rgba(6, 9, 12, 0.56)',
                }}
                aria-label="Бег"
              >
                <Zap className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
