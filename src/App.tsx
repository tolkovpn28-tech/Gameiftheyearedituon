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

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: FactoryGameEngine | null = null;
    try {
      engine = new FactoryGameEngine(el, settings, (nextHud) => {
        setHud(nextHud);
      });
      engineRef.current = engine;
      setGrid(engine.getMapGridForUi());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setInitError(msg);
      console.error('FactoryGameEngine init error:', err);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        onStartGame={(withCutscene) => engineRef.current?.startNewGame(withCutscene)}
        onResume={() => engineRef.current?.resumeGame()}
        onReturnToMenu={() => engineRef.current?.returnToMenu()}
        onUpdateSettings={handleUpdateSettings}
      />
    </div>
  );
}
