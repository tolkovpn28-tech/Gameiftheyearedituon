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
          className="pointer-events-auto absolute bottom-5 left-4 w-26 h-26 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(10, 14, 18, 0.56)',
            border: '1px solid rgba(201, 157, 87, 0.42)',
          }}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
        >
          <div
            className="w-10 h-10 rounded-full"
            style={{
              backgroundColor: 'rgba(201, 157, 87, 0.78)',
              border: '1px solid rgba(236, 231, 220, 0.65)',
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      )}

      {/* Right thumb action cluster: Interact + Utility */}
      <div className="pointer-events-auto absolute bottom-4 right-3 flex flex-col items-end gap-2">
        {!hud.hiding && hud.interactionPrompt && (
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="w-14 h-14 rounded-full flex items-center justify-center text-[#0c1014] bg-[#c99d57] active:scale-95 shadow-lg"
            aria-label="Действие"
          >
            <Hand className="w-6 h-6" />
          </button>
        )}

        {/* Row 2: Movement & utility buttons */}
        <div className="flex items-center gap-2">
          {hud.hiding ? (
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
              className="px-4 h-12 rounded-full flex items-center gap-1.5 border text-xs font-medium text-[#ece7dc]"
              style={{
                backgroundColor: hud.holdingBreath ? 'rgba(111, 227, 156, 0.32)' : 'rgba(191, 44, 36, 0.75)',
                borderColor: hud.holdingBreath ? '#6fe39c' : '#ef6351',
              }}
            >
              <Wind className="w-4 h-4" />
              <span>Дыхание</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onThrowBolt();
                }}
                disabled={hud.bolts <= 0}
                className="relative w-11 h-11 rounded-full flex items-center justify-center border border-[#f2be54]/60 text-[#f2be54] active:scale-95 disabled:opacity-40"
                style={{ backgroundColor: 'rgba(10, 14, 18, 0.8)' }}
                aria-label="Бросить болт"
              >
                <Target className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 text-[9px] font-mono-num bg-[#0c1014] text-[#f2be54] border border-[#f2be54]/50 rounded-full w-4 h-4 flex items-center justify-center">
                  {hud.bolts}
                </span>
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onShout();
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center border border-white/25 text-[#ece7dc] active:scale-95"
                style={{ backgroundColor: 'rgba(10, 14, 18, 0.8)' }}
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
                className="w-11 h-11 rounded-full flex items-center justify-center border border-[#c99d57]/55 text-[#ece7dc] active:scale-95"
                style={{
                  backgroundColor: hud.flashlightOn ? 'rgba(201, 157, 87, 0.36)' : 'rgba(10, 14, 18, 0.8)',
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
                className="w-11 h-11 rounded-full flex items-center justify-center border text-[#ece7dc] active:scale-95"
                style={{
                  backgroundColor: hud.crouching ? 'rgba(111, 227, 156, 0.28)' : 'rgba(10, 14, 18, 0.8)',
                  borderColor: hud.crouching ? '#6fe39c' : 'rgba(255,255,255,0.22)',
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
                className="w-11 h-11 rounded-full flex items-center justify-center border border-[#c99d57]/60 text-[#c99d57] active:scale-95"
                style={{
                  backgroundColor: hud.sprinting ? 'rgba(201, 157, 87, 0.34)' : 'rgba(10, 14, 18, 0.8)',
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
