import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameScreens } from './components/GameScreens';
import { MobileControls } from './components/MobileControls';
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
  fusesTotal: 6,
  fuseCodes: [
    { code: 'К-1', zoneName: 'Котельная', collected: false },
    { code: 'Р-2', zoneName: 'РМЦ', collected: false },
    { code: 'Н-3', zoneName: 'Насосная', collected: false },
    { code: 'П-4', zoneName: 'Компрессорная', collected: false },
    { code: 'Г-5', zoneName: 'Гараж и погрузка', collected: false },
    { code: 'Л-6', zoneName: 'Лаборатория ОТК', collected: false },
  ],
  trapPartsCollected: 0,
  trapPartsTotal: 3,
  trapPartCodes: [
    { code: 'К-400', zoneName: 'Слесарный цех', collected: false },
    { code: 'В-Э', zoneName: 'Токарный цех', collected: false },
    { code: 'КП-1', zoneName: 'Прессово-термический зал', collected: false },
  ],
  blastDoorsOpen: false,
  puzzleEntered: false,
  puzzleSolved: false,
  puzzleGearCollected: false,
  eastUnlocked: false,
  relaysActive: 0,
  relaysTotal: 3,
  relayCodes: [
    { code: 'Р-С', zoneName: 'Слесарный цех', active: false },
    { code: 'Р-Т', zoneName: 'Токарный цех', active: false },
    { code: 'Р-П', zoneName: 'Прессово-термический зал', active: false },
  ],
  cluesFound: 0,
  cluesTotal: 4,
  bossPhase: 0,
  checkpointAvailable: false,
  trapArmed: false,
  denisKilled: false,
  tapesPlayed: 0,
  tapesTotal: 6,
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
  notesTotal: 10,
  activeNote: null,
  interactionPrompt: null,
  subtitle: null,
  cutscene: null,
  radarMode: 'radar',
  radarTargetMode: 'all',
  mapExpanded: false,
  radarBlips: [],
  radarSweepAngle: 0,
  mapData: null,
  waypoint: null,
  pointerLocked: false,
  objectiveText: 'Соберите 6 предохранителей (К-1, Р-2, Н-3, П-4, Г-5, Л-6)',
  objectiveDistance: null,
  hasSave: false,
  shoutCooldown: 0,
  jumpscareProgress: 0,
  jumpscareFlash: 0,
  jumpscareSlap: 0,
  shiftBadges: [],
  difficulty: 'normal',
  fps: 0,
  lensFog: 0,
  isSoftwareGl: false,
};

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
      parsed.fov = clampNum(parsed.fov, 60, 100, DEFAULT_SETTINGS.fov);
      parsed.volume = clampNum(parsed.volume, 0, 1, DEFAULT_SETTINGS.volume);
      parsed.ambienceVolume = clampNum(parsed.ambienceVolume, 0, 1, DEFAULT_SETTINGS.ambienceVolume);
      parsed.sensitivity = clampNum(parsed.sensitivity, 0.3, 2.5, DEFAULT_SETTINGS.sensitivity);
      parsed.brightness = clampNum(parsed.brightness, 0.7, 1.6, DEFAULT_SETTINGS.brightness);
      parsed.renderScale = clampNum(parsed.renderScale, 0.5, 1.25, DEFAULT_SETTINGS.renderScale);
      parsed.filmGrain = clampNum(parsed.filmGrain, 0, 1, DEFAULT_SETTINGS.filmGrain);
      parsed.vignette = clampNum(parsed.vignette, 0, 1, DEFAULT_SETTINGS.vignette);
      parsed.headBob = clampNum(parsed.headBob, 0, 1.5, DEFAULT_SETTINGS.headBob);
      if (parsed.difficulty !== 'easy' && parsed.difficulty !== 'normal' && parsed.difficulty !== 'nightmare') {
        parsed.difficulty = 'normal';
      }
      if (parsed.crouchMode !== 'toggle' && parsed.crouchMode !== 'hold') {
        parsed.crouchMode = 'toggle';
      }
      if (parsed.sprintMode !== 'hold' && parsed.sprintMode !== 'toggle') {
        parsed.sprintMode = 'hold';
      }
      if (parsed.visualStyle !== 'clean' && parsed.visualStyle !== 'bodycam' && parsed.visualStyle !== 'retro_ps1') {
        parsed.visualStyle = 'clean';
      }
      return parsed;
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
              const params = new URLSearchParams(window.location.search);
              if (params.get('autostart') === '1') {
                setHideLoader(true);
                hideTimer = window.setTimeout(() => {
                  if (!cancelled) engineRef.current?.startNewGame(false);
                }, 40);
                return;
              }
              hideTimer = window.setTimeout(() => {
                if (!cancelled) setHideLoader(true);
              }, 720);
            },
          );
          engineRef.current = engine;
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

    setTransitionLabel(withCutscene ? '24 октября 2007 · 03:17' : 'Завод №13 · Начало смены');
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

  const handleContinueSaved = () => {
    if (transitionActive || !engineRef.current?.hasSavedRun()) return;
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];

    setTransitionLabel('Завод №13 · Продолжение смены');
    setTransitionActive(true);
    requestAnimationFrame(() => {
      setTransitionOpaque(true);
      const t1 = window.setTimeout(() => {
        engineRef.current?.continueSavedRun();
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

      {/* Mobile-compatible visual style filter overlay (desktop uses WebGL HorrorPostShader directly) */}
      {settings.visualStyle !== 'clean' && typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[11] overflow-hidden ${
            settings.visualStyle === 'retro_ps1'
              ? 'cam-filter-retro-grade'
              : 'cam-filter-bodycam-grade'
          }`}
        >
          <div
            className="cam-filter-grain pointer-events-none fixed"
            style={{ opacity: settings.visualStyle === 'retro_ps1' ? 0.34 : 0.22 }}
          />
          {settings.visualStyle === 'retro_ps1' && (
            <div className="cam-filter-trackbar pointer-events-none fixed inset-x-0 top-0" />
          )}
        </div>
      )}

      {/* Gameplay HUD & Cutscene overlay */}
      <GameHud
        hud={hud}
        settings={settings}
        onPause={() => engineRef.current?.pauseGame()}
        onCloseNote={() => engineRef.current?.closeNote()}
        onSkipCutscene={() => engineRef.current?.skipCutscene()}
        onInteract={() => engineRef.current?.triggerInteract()}
        onShout={() => engineRef.current?.triggerShout()}
      />

      {/* Touch joystick and action buttons (mobile / tablet devices) */}
      <MobileControls
        hud={hud}
        vibrationEnabled={settings.vibrationEnabled}
        onMove={(x, z) => engineRef.current?.setTouchMove(x, z)}
        onLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
        onSprint={(active) => engineRef.current?.setTouchSprint(active)}
        onHoldBreath={(active) => engineRef.current?.setTouchHoldBreath(active)}
        onInteract={() => engineRef.current?.triggerInteract()}
        onThrowBolt={() => engineRef.current?.throwBolt()}
        onFlashlight={() => engineRef.current?.toggleFlashlight()}
        onCrouch={() => engineRef.current?.toggleCrouch()}
        onShout={() => engineRef.current?.triggerShout()}
        onToggleRadarTarget={() => engineRef.current?.toggleRadarTargetMode()}
      />

      {/* Menu, Pause, Settings, Caught, Escaped */}
      <GameScreens
        hud={hud}
        settings={settings}
        onStartGame={handleStartWithTransition}
        onContinueSaved={handleContinueSaved}
        onRestartCheckpoint={() => engineRef.current?.restartFromCheckpoint()}
        onSaveGame={() => engineRef.current?.saveGame() ?? false}
        onResume={() => engineRef.current?.resumeGame()}
        onReturnToMenu={() => engineRef.current?.returnToMenu()}
        onUpdateSettings={handleUpdateSettings}
        onUiSound={(kind) => engineRef.current?.playUiSound(kind)}
      />

      {/* Minimal shift transition curtain */}
      {transitionActive && (
        <div
          className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#060709] text-[#e6ddd0] transition-opacity ease-out ${
            transitionOpaque ? 'opacity-100 duration-400 pointer-events-auto' : 'opacity-0 duration-550 pointer-events-none'
          }`}
        >
          <div className="text-xs font-mono-num text-[#8f969c] mb-2 text-center px-4">
            {transitionLabel}
          </div>
          <div className="font-display text-2xl sm:text-3xl tracking-wide text-[#e6ddd0]">
            Завод №13
          </div>
        </div>
      )}

      {/* Clean atmospheric loading curtain */}
      {!hideLoader && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060709] text-[#e6ddd0] transition-opacity duration-700 ease-out ${
            engineReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="text-xs font-mono-num text-[#8f969c] mb-2">
            24 октября 2007 · 03:17
          </div>
          <h1 className="font-display text-3xl sm:text-5xl tracking-tight text-[#e6ddd0] mb-6 text-center px-6">
            Завод №13 <span className="text-[#c49650]">— Последняя смена</span>
          </h1>
          <div className="w-48 sm:w-56 h-[1px] bg-white/15 overflow-hidden mb-3">
            <div
              className="h-full bg-[#c49650] transition-all duration-700 ease-out"
              style={{ width: engineReady ? '100%' : '62%' }}
            />
          </div>
          <p className="text-xs text-[#8f969c]">
            {engineReady ? 'Готово' : loadPhase}
          </p>
        </div>
      )}
    </div>
  );
}
