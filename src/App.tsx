import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameScreens } from './components/GameScreens';
import { MobileControls } from './components/MobileControls';
import type { MapGridInfo } from './components/RadarAndMap';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './game/constants';
import { FactoryGameEngine } from './game/engine';
import type { GameHudState, GameSettings } from './game/types';

const INITIAL_HUD: GameHudState = {
  phase: 'menu',
  zoneName: 'Главный цех',
  zoneId: 'main_hall',
  stamina: 100,
  battery: 100,
  flashlightOn: true,
  crouching: false,
  sprinting: false,
  hiding: false,
  holdingBreath: false,
  breathLeft: 100,
  breathRequired: false,
  fusesCollected: 0,
  fusesTotal: 3,
  fuseCodes: [
    { code: 'К-1', zoneName: 'Котельная', collected: false },
    { code: 'Р-2', zoneName: 'РМЦ', collected: false },
    { code: 'Н-3', zoneName: 'Насосная', collected: false },
  ],
  tapesPlayed: 0,
  tapesTotal: 3,
  bolts: 3,
  boltsMax: 3,
  powerRestored: false,
  gateOpen: false,
  denisForm: 'human',
  denisState: 'patrol',
  denisDistance: 99,
  dangerLevel: 0,
  noiseLevel: 0,
  elapsedSeconds: 0,
  bestTimeSeconds: null,
  notesRead: 0,
  notesTotal: 5,
  activeNote: null,
  interactionPrompt: null,
  subtitle: null,
  cutscene: null,
  radarMode: 'radar',
  mapExpanded: false,
  radarBlips: [],
  radarSweepAngle: 0,
  mapData: null,
  waypoint: null,
  pointerLocked: false,
  objectiveText: 'Соберите 3 предохранителя (К-1, Р-2, Н-3)',
  shoutCooldown: 0,
  jumpscareProgress: 0,
  jumpscareFlash: 0,
  isSoftwareGl: false,
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FactoryGameEngine | null>(null);
  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [hud, setHud] = useState<GameHudState>(INITIAL_HUD);
  const [grid, setGrid] = useState<MapGridInfo | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [hideLoader, setHideLoader] = useState(false);
  const [loadPhase, setLoadPhase] = useState('Подготовка цехов и освещения...');
  const [transitionActive, setTransitionActive] = useState(false);
  const [transitionOpaque, setTransitionOpaque] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState('ЗАВОД №13 · 03:17');
  const transitionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: FactoryGameEngine | null = null;
    let cancelled = false;
    let hideTimer: number | null = null;
    let startTimer: number | null = null;

    // Yield one paint frame so the dark loading curtain renders crisply BEFORE heavy WebGL build starts!
    const raf = requestAnimationFrame(() => {
      startTimer = window.setTimeout(() => {
        if (cancelled) return;
        setLoadPhase('Сборка Завода №13 и загрузка шейдеров...');
        try {
          engine = new FactoryGameEngine(
            el,
            settings,
            (nextHud) => {
              setHud(nextHud);
            },
            () => {
              if (cancelled) return;
              setEngineReady(true);
              hideTimer = window.setTimeout(() => {
                if (!cancelled) setHideLoader(true);
              }, 720);
            },
          );
          engineRef.current = engine;
          setGrid(engine.getMapGridForUi());
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          setInitError(msg);
          console.error('FactoryGameEngine init error:', err);
        }
      }, 32);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (startTimer !== null) window.clearTimeout(startTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartWithTransition = (withCutscene: boolean) => {
    if (transitionActive) return;
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];

    setTransitionLabel(withCutscene ? '24.10.2007 · 03:17 · ВЪЕЗД НА ЗАВОД' : '24.10.2007 · 03:17 · НАЧАЛО СМЕНЫ');
    setTransitionActive(true);
    // Yield a frame so the curtain mounts at opacity 0 and then smoothly fades to black
    requestAnimationFrame(() => {
      setTransitionOpaque(true);
      const t1 = window.setTimeout(() => {
        engineRef.current?.startNewGame(withCutscene);
        // Hold briefly behind black so the first cutscene/gameplay frames render seamlessly
        const t2 = window.setTimeout(() => {
          setTransitionOpaque(false);
          const t3 = window.setTimeout(() => {
            setTransitionActive(false);
          }, 560);
          transitionTimersRef.current.push(t3);
        }, 260);
        transitionTimersRef.current.push(t2);
      }, 420);
      transitionTimersRef.current.push(t1);
    });
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    engineRef.current?.updateSettings(next);
  };

  if (initError) {
    return (
      <div className="flex flex-col items-center justify-center w-screen h-screen bg-[#06090c] text-[#ece7dc] p-8 text-center gap-4">
        <h1 className="font-display text-2xl text-[#bf2c24]">Ошибка запуска 3D-движка</h1>
        <p className="text-sm text-[#98a2ab] max-w-md">{initError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2 text-xs font-medium bg-[#c99d57] text-[#0c1014] cursor-pointer"
        >
          Перезагрузить
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#06090c]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Subtle screen vignette */}
      <div className="horror-vignette pointer-events-none fixed inset-0 z-10" />

      {/* Gameplay HUD & Cutscene overlay */}
      <GameHud
        hud={hud}
        grid={grid}
        onToggleRadar={() => engineRef.current?.toggleRadarMode()}
        onToggleMapExpand={() => engineRef.current?.toggleMapExpanded()}
        onPause={() => engineRef.current?.pauseGame()}
        onCloseNote={() => engineRef.current?.closeNote()}
        onSkipCutscene={() => engineRef.current?.skipCutscene()}
        onInteract={() => engineRef.current?.triggerInteract()}
        onShout={() => engineRef.current?.triggerShout()}
      />

      {/* Touch joystick and action buttons (mobile / tablet devices) */}
      <MobileControls
        hud={hud}
        onMove={(x, z) => engineRef.current?.setTouchMove(x, z)}
        onLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
        onSprint={(active) => engineRef.current?.setTouchSprint(active)}
        onHoldBreath={(active) => engineRef.current?.setTouchHoldBreath(active)}
        onInteract={() => engineRef.current?.triggerInteract()}
        onThrowBolt={() => engineRef.current?.throwBolt()}
        onFlashlight={() => engineRef.current?.toggleFlashlight()}
        onCrouch={() => engineRef.current?.toggleCrouch()}
        onShout={() => engineRef.current?.triggerShout()}
      />

      {/* Menu, Pause, Settings, Caught, Escaped */}
      <GameScreens
        hud={hud}
        settings={settings}
        onStartGame={handleStartWithTransition}
        onResume={() => engineRef.current?.resumeGame()}
        onReturnToMenu={() => engineRef.current?.returnToMenu()}
        onUpdateSettings={handleUpdateSettings}
      />

      {/* Smooth Cinematic Shift Transition Curtain (prevents hitch when entering game/cutscene) */}
      {transitionActive && (
        <div
          className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#040608] text-[#ece7dc] transition-opacity ease-out ${
            transitionOpaque ? 'opacity-100 duration-400 pointer-events-auto' : 'opacity-0 duration-550 pointer-events-none'
          }`}
        >
          <div className="w-28 h-[2px] mb-4" style={{ background: 'repeating-linear-gradient(-45deg, #c99d57 0px, #c99d57 6px, #1a1a1a 6px, #1a1a1a 12px)' }} />
          <div className="text-[11px] sm:text-xs font-mono-num tracking-[0.28em] text-[#c99d57] uppercase mb-2 text-center px-4">
            {transitionLabel}
          </div>
          <div className="font-display text-lg sm:text-2xl tracking-[0.14em] text-[#ece7dc]/95">
            ЗАВОД №13
          </div>
        </div>
      )}

      {/* Smooth Soviet Terminal Loading Curtain (cross-fades cleanly after GPU warm-up frames) */}
      {!hideLoader && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040608] text-[#ece7dc] transition-opacity duration-700 ease-out ${
            engineReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="text-[10px] sm:text-xs font-mono-num tracking-[0.26em] text-[#d1a35a]/90 uppercase mb-3">
            24.10.2007 · 03:17 · Объект №13
          </div>
          <h1 className="font-display text-2xl sm:text-4xl tracking-wider text-[#f2ede3] mb-5 text-center px-6">
            ДЕНИС: <span className="text-[#d1a35a]">ПОСЛЕДНЯЯ</span> СМЕНА
          </h1>
          <div className="w-52 sm:w-64 h-[2px] bg-white/12 overflow-hidden mb-3">
            <div
              className="h-full bg-[#d1a35a] transition-all duration-700 ease-out"
              style={{ width: engineReady ? '100%' : '62%' }}
            />
          </div>
          <p className="text-[11px] font-mono-num text-[#98a2ab] tracking-wide">
            {engineReady ? 'Готово' : loadPhase}
          </p>
        </div>
      )}
    </div>
  );
}
