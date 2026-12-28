import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameScreens } from './components/GameScreens';
import { MobileControls } from './components/MobileControls';
import { CrtLoadingMonitor, UI_ASSETS } from './components/UiAssets';
import { DEFAULT_CHALLENGES, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './game/constants';
import { FactoryGameEngine } from './game/engine';
import type { GameHudState, GameSettings } from './game/types';
import {
  initYandexSdk,
  notifyYandexGameplayStart,
  notifyYandexGameplayStop,
  notifyYandexLoadingReady,
} from './game/yandexSdk';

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
  phoneOpen: false,
  mapDownloaded: false,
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
      const json: unknown = JSON.parse(raw);
      if (!json || typeof json !== 'object' || Array.isArray(json)) {
        return DEFAULT_SETTINGS;
      }
      const parsed = { ...DEFAULT_SETTINGS, ...(json as Partial<GameSettings>) };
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
      const rawCh =
        parsed.challenges && typeof parsed.challenges === 'object' && !Array.isArray(parsed.challenges)
          ? parsed.challenges
          : DEFAULT_CHALLENGES;
      parsed.challenges = {
        ...DEFAULT_CHALLENGES,
        noRadar: Boolean(rawCh.noRadar),
        ironman: Boolean(rawCh.ironman),
        speedrun: Boolean(rawCh.speedrun),
      };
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
  const [loadProgress, setLoadProgress] = useState(4);
  const [loadPhase, setLoadPhase] = useState('Подготовка цехов и освещения...');
  const [transitionActive, setTransitionActive] = useState(false);
  const [transitionOpaque, setTransitionOpaque] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState('ЗАВОД №13 · 03:17');
  const transitionTimersRef = useRef<number[]>([]);
  const transitionRafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: FactoryGameEngine | null = null;
    let cancelled = false;
    let hideTimer: number | null = null;
    let startTimer: number | null = null;

    void initYandexSdk({
      onPause: () => engineRef.current?.setSystemPaused(true),
      onResume: () => engineRef.current?.setSystemPaused(false),
    });

    // Yield one paint frame so the CRT loading screen renders smoothly before async engine stages start
    const raf = requestAnimationFrame(() => {
      startTimer = window.setTimeout(() => {
        if (cancelled) return;
        void FactoryGameEngine.createAsync(
          el,
          settings,
          (nextHud) => {
            if (!cancelled) setHud(nextHud);
          },
          (pct, phaseText) => {
            if (cancelled) return;
            setLoadProgress(pct);
            setLoadPhase(phaseText);
          },
          () => {
            if (cancelled) return;
            setLoadProgress(100);
            setLoadPhase('Готово к смене');
            setEngineReady(true);
            notifyYandexLoadingReady();
            const params = new URLSearchParams(window.location.search);
            if (params.get('autostart') === '1') {
              setHideLoader(true);
              hideTimer = window.setTimeout(() => {
                if (!cancelled) engineRef.current?.startNewGame(false, true);
              }, 40);
              return;
            }
            hideTimer = window.setTimeout(() => {
              if (!cancelled) setHideLoader(true);
            }, 680);
          },
        )
          .then((created) => {
            if (cancelled) {
              created.dispose();
              return;
            }
            engine = created;
            engineRef.current = created;
          })
          .catch((err) => {
            if (cancelled) return;
            const msg = err instanceof Error ? err.message : String(err);
            setInitError(msg);
            console.error('FactoryGameEngine init error:', err);
          });
      }, 32);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (transitionRafRef.current !== null) {
        cancelAnimationFrame(transitionRafRef.current);
        transitionRafRef.current = null;
      }
      if (startTimer !== null) window.clearTimeout(startTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const isNonGameplay =
      hud.phase === 'menu' ||
      hud.phase === 'paused' ||
      hud.phase === 'caught' ||
      hud.phase === 'escaped';
    if (isNonGameplay) {
      notifyYandexGameplayStop();
    } else {
      notifyYandexGameplayStart();
    }
  }, [hud.phase]);

  const handleStartWithTransition = (withCutscene: boolean) => {
    if (transitionActive) return;
    if (transitionRafRef.current !== null) {
      cancelAnimationFrame(transitionRafRef.current);
      transitionRafRef.current = null;
    }
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];

    setTransitionLabel(withCutscene ? '24 октября 2007 · 03:11' : 'Завод №13 · Начало смены');
    setTransitionActive(true);
    // Yield a frame so the curtain mounts at opacity 0 and then smoothly fades to black
    transitionRafRef.current = requestAnimationFrame(() => {
      transitionRafRef.current = null;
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
    if (transitionRafRef.current !== null) {
      cancelAnimationFrame(transitionRafRef.current);
      transitionRafRef.current = null;
    }
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];

    setTransitionLabel('Завод №13 · Продолжение смены');
    setTransitionActive(true);
    transitionRafRef.current = requestAnimationFrame(() => {
      transitionRafRef.current = null;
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
      <div className="relative flex flex-col items-center justify-center w-screen h-screen supports-[height:100dvh]:h-[100dvh] bg-[#06090c] text-[#ece7dc] p-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 industrial-deck-bg opacity-[0.14]" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 horror-vignette" aria-hidden="true" />
        <div
          className="relative z-10 w-full max-w-md border border-[#d4493b]/45 shadow-2xl overflow-hidden"
          style={{ backgroundColor: 'rgba(11, 8, 8, 0.96)' }}
        >
          <div className="relative px-6 py-4 border-b border-[#d4493b]/30 overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
              style={{ backgroundImage: `url("${UI_ASSETS.skinBlood}")` }}
            />
            <div className="relative z-10 flex items-center gap-3">
              <img
                src={UI_ASSETS.signVoltage}
                alt="Авария 3D-движка"
                referrerPolicy="no-referrer"
                className="w-7 h-7 object-contain shrink-0"
              />
              <h1 className="font-display text-2xl text-[#f2e8df] tracking-wide">Ошибка запуска 3D-движка</h1>
            </div>
          </div>
          <div className="p-6 flex flex-col gap-4">
            <p className="text-sm text-[#aeb6bc] leading-relaxed">{initError}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2 text-xs font-semibold bg-[#c49650] text-[#0c1014] hover:brightness-110 transition-all cursor-pointer"
              >
                Перезагрузить
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden bg-[#06090c]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Software-GL / touch screen vignette (desktop WebGL uses HorrorPostShader directly to avoid double vignetting) */}
      {(hud.isSoftwareGl ||
        (typeof window !== 'undefined' &&
          (window.matchMedia('(pointer: coarse)').matches ||
            (window.matchMedia('(hover: none)').matches && navigator.maxTouchPoints > 0)))) &&
        (settings.vignette ?? 0.45) > 0.01 && (
        <div
          className="horror-vignette pointer-events-none fixed inset-0 z-10"
          style={{ opacity: Math.min(1, Math.max(0, settings.vignette ?? 0.45)) }}
        />
      )}

      {/* Mobile-compatible visual style filter overlay (mirrors desktop WebGL HorrorPostShader) */}
      {settings.visualStyle !== 'clean' &&
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          (window.matchMedia('(hover: none)').matches && navigator.maxTouchPoints > 0)) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[11] overflow-hidden ${
            settings.visualStyle === 'retro_ps1'
              ? 'cam-filter-retro-grade'
              : 'cam-filter-bodycam-grade'
          }`}
          style={{
            opacity: 0.45 + Math.min(0.55, Math.max(0, settings.vignette ?? 0.45) * 0.55),
          }}
        >
          <div
            className="cam-filter-grain pointer-events-none fixed"
            style={{
              opacity: Math.min(
                0.38,
                (settings.filmGrain ?? 0) * 0.28 +
                  (settings.visualStyle === 'retro_ps1' ? 0.10 : 0.05),
              ),
            }}
          />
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
        onToggleDevFullbright={() => engineRef.current?.toggleDevFullbright()}
        onToggleDevNoclip={() => engineRef.current?.toggleDevNoclip()}
        onTeleportZone={(zoneId) => engineRef.current?.teleportToZone(zoneId)}
        onExitDevMode={() => engineRef.current?.returnToMenu()}
        onTriggerChasePrompt={() => engineRef.current?.triggerChasePrompt()}
        onCycleCctv={(delta) => engineRef.current?.cycleCctvCamera(delta)}
        onSelectCctv={(idx) => engineRef.current?.selectCctvCamera(idx)}
        onExitCctv={() => engineRef.current?.exitCctv()}
        onToggleMap={() => engineRef.current?.toggleMapExpanded()}
        onKeypadDigit={(digit) => engineRef.current?.pressKeypadDigit(digit)}
        onKeypadClear={() => engineRef.current?.clearKeypad()}
        onKeypadSubmit={() => engineRef.current?.submitKeypad()}
        onKeypadClose={() => engineRef.current?.closeKeypad()}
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
        onToggleMap={() => engineRef.current?.toggleMapExpanded()}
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
        onStartDevMode={() => engineRef.current?.startDevMode()}
        onUpdateSettings={handleUpdateSettings}
        onUiSound={(kind) => engineRef.current?.playUiSound(kind)}
      />

      {/* Atmospheric shift transition curtain with CRT horizon grid */}
      {transitionActive && (
        <div
          className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#040607] text-[#e6ddd0] transition-opacity ease-out overflow-hidden ${
            transitionOpaque ? 'opacity-100 duration-400 pointer-events-auto' : 'opacity-0 duration-550 pointer-events-none'
          }`}
        >
          <img
            src={UI_ASSETS.crtGridHorizon}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute w-[min(90vw,540px)] opacity-[0.14] object-contain"
          />
          <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-35" aria-hidden="true" />
          <div className="relative z-10 flex flex-col items-center text-center px-6 gap-2">
            <div className="text-xs font-mono-num text-[#7fd97a]/85 tracking-widest">
              {transitionLabel}
            </div>
            <div className="font-display text-3xl sm:text-4xl tracking-wide text-[#f0e9de]">
              Завод №13
            </div>
          </div>
        </div>
      )}

      {/* Full-screen CRT industrial loading screen */}
      {!hideLoader && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050708] text-[#e6ddd0] transition-opacity duration-700 ease-out overflow-hidden p-4 ${
            engineReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="pointer-events-none absolute inset-0 industrial-deck-bg opacity-[0.18]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(16, 28, 16, 0.25) 0%, rgba(5, 7, 8, 0.88) 64%, rgba(2, 3, 4, 0.98) 100%)',
            }}
          />

          <div className="relative z-10 shrink-0 flex flex-col items-center justify-center crt-flicker">
            <CrtLoadingMonitor ready={engineReady} progress={loadProgress} phaseText={loadPhase} />
          </div>

          {/* Quiet industrial plates in bottom corners (hidden on narrow or short landscape viewports) */}
          <div className="pointer-events-none fixed bottom-4 left-5 right-5 z-10 loader-corner-plates items-center justify-between opacity-55">
            <div className="flex items-center gap-2.5 text-[11px] font-mono-num text-[#8f969c]">
              <img
                src={UI_ASSETS.signRadiation}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-6 h-6 object-contain"
              />
              <span>ОБЪЕКТ 13 · ВХОД ВОСПРЕЩЁН</span>
            </div>
            <div className="flex items-center gap-2.5 text-[11px] font-mono-num text-[#8f969c]">
              <span>ВЫСОКОЕ НАПРЯЖЕНИЕ</span>
              <img
                src={UI_ASSETS.signVoltage}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-6 h-6 object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
