import { useEffect, useRef, useState } from 'react';
import {
  CHALLENGE_META,
  DEFAULT_CHALLENGES,
  DEFAULT_SETTINGS,
  ENDING_META,
  ENDING_ORDER,
  ENDING_UNLOCK_HINTS,
  NOTE_TEMPLATES,
  TAPE_TEMPLATES,
} from '../game/constants';
import { KeyPrompt, WasdPrompt } from './KeyPrompt';
import {
  PsxConfirmDialog,
  PsxMenuButton,
  UI_ASSETS,
  UI_SKINS,
  UI_SKIN_ORDER,
  type UiSkinId,
  useUiSkin,
} from './UiAssets';
import type {
  ChallengeModes,
  GameDifficulty,
  GameHudState,
  GameSettings,
  GraphicsQuality,
  VisualStyle,
} from '../game/types';

const VISUAL_STYLE_META: Record<VisualStyle, { label: string; desc: string }> = {
  clean: {
    label: 'Чистая',
    desc: 'Чёткий естественный рендер без стилизации и лишнего искажения линзы.',
  },
  bodycam: {
    label: 'Бодикам',
    desc: 'Холодный контрастный облик экшн-камеры: мягкая резкость, лёгкая оптика по краям и живые тени.',
  },
  retro_ps1: {
    label: 'MiniDV 2007',
    desc: 'Архивная цифровая плёнка 2007 года: мягкий тёплый цвет, лёгкий сдвиг цветности и аккуратное зерно без мыла.',
  },
};

type SettingsTab = 'game' | 'controls' | 'graphics' | 'audio';

const DIFFICULTY_META: Record<GameDifficulty, { label: string; desc: string; activeCls: string }> = {
  easy: {
    label: 'Лёгкая',
    desc: 'Денис медленнее (−24%) и хуже слышит (−28%). Батарея держится дольше, выносливость восстанавливается быстрее, чуть светлее в цехах.',
    activeCls: 'bg-[#69b88a] text-[#090b0d]',
  },
  normal: {
    label: 'Стандарт',
    desc: 'Баланс по умолчанию: классический темп погонь, расход фонаря и видимость.',
    activeCls: 'bg-[#e6ddd0] text-[#0b0e11]',
  },
  nightmare: {
    label: 'Кошмар',
    desc: 'Денис быстрее (+14%) и дальше видит/слышит (+18%). Фонарь садится быстрее (+28%), выносливость тает активнее.',
    activeCls: 'bg-[#b83228] text-[#f2ead9]',
  },
};

interface GameScreensProps {
  hud: GameHudState;
  settings: GameSettings;
  onStartGame: (withCutscene: boolean) => void;
  onContinueSaved: () => void;
  onRestartCheckpoint: () => void;
  onSaveGame: () => boolean;
  onResume: () => void;
  onReturnToMenu: () => void;
  onStartDevMode?: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onUiSound?: (kind: 'click' | 'toggle_on' | 'toggle_off' | 'tab' | 'tick') => void;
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

export function GameScreens({
  hud,
  settings,
  onStartGame,
  onContinueSaved,
  onRestartCheckpoint,
  onSaveGame,
  onResume,
  onReturnToMenu,
  onStartDevMode,
  onUpdateSettings,
  onUiSound,
}: GameScreensProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [archiveTab, setArchiveTab] = useState<'endings' | 'notes' | 'tapes'>('endings');
  const [archivePreviewIdx, setArchivePreviewIdx] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<'restart' | 'menu' | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('game');
  const [savedToast, setSavedToast] = useState(false);
  const saveToastTimerRef = useRef<number | null>(null);
  const [uiSkinId, setUiSkinId] = useUiSkin();
  const uiSkin = UI_SKINS[uiSkinId] ?? UI_SKINS.steel;
  const activeChallenges: ChallengeModes = {
    ...DEFAULT_CHALLENGES,
    ...(settings.challenges ?? {}),
  };

  const toggleChallenge = (key: keyof ChallengeModes) => {
    const next = { ...activeChallenges, [key]: !activeChallenges[key] };
    onUiSound?.(next[key] ? 'toggle_on' : 'toggle_off');
    onUpdateSettings({ ...settings, challenges: next });
  };

  useEffect(() => {
    return () => {
      if (saveToastTimerRef.current !== null) {
        window.clearTimeout(saveToastTimerRef.current);
      }
    };
  }, []);

  // Ensure overlays close cleanly when resuming or starting gameplay
  useEffect(() => {
    if (hud.phase !== 'menu' && hud.phase !== 'paused') {
      setShowSettings(false);
      setShowBriefing(false);
      setShowArchive(false);
      setConfirmAction(null);
    }
  }, [hud.phase]);

  // Allow Escape to close active sub-modals instead of leaving them stuck open
  useEffect(() => {
    if (!showSettings && !showBriefing && !showArchive && !confirmAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onUiSound?.('click');
        if (confirmAction) {
          setConfirmAction(null);
        } else if (showArchive) {
          setShowArchive(false);
        } else if (showBriefing) {
          setShowBriefing(false);
        } else {
          setShowSettings(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showSettings, showBriefing, showArchive, confirmAction, onUiSound]);

  const handleSaveClick = () => {
    if (onSaveGame()) {
      setSavedToast(true);
      if (saveToastTimerRef.current !== null) {
        window.clearTimeout(saveToastTimerRef.current);
      }
      saveToastTimerRef.current = window.setTimeout(() => {
        saveToastTimerRef.current = null;
        setSavedToast(false);
      }, 1800);
    }
  };

  const renderToggleRow = (
    label: string,
    hint: string | null,
    enabled: boolean,
    onToggle: () => void,
    onText = 'Вкл',
    offText = 'Выкл',
  ) => (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="flex flex-col min-w-0">
        <span className="text-xs text-[#e6ddd0]">{label}</span>
        {hint && <span className="text-[11px] text-[#7f878e] leading-snug">{hint}</span>}
      </div>
      <button
        type="button"
        aria-pressed={enabled}
        onClick={() => {
          onUiSound?.(enabled ? 'toggle_off' : 'toggle_on');
          onToggle();
        }}
        className={`px-3 py-1 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          enabled
            ? 'border-[#69b88a]/65 bg-[#69b88a]/15 text-[#69b88a]'
            : 'border-[#e6ddd0]/15 bg-[#161a1e] text-[#8f969c] hover:text-[#e6ddd0]'
        }`}
      >
        {enabled ? onText : offText}
      </button>
    </div>
  );

  const renderSliderRow = (
    label: string,
    valueText: string,
    min: number,
    max: number,
    step: number,
    value: number,
    onChange: (v: number) => void,
  ) => (
    <label className="flex flex-col gap-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-[#c7cbcf]">{label}</span>
        <span className="font-mono-num text-[#e6ddd0]">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          onUiSound?.('tick');
          onChange(Number(e.target.value));
        }}
        className="steel-slider w-full"
      />
    </label>
  );

  const renderSettingsPanel = () => {
    const tabs: Array<{ id: SettingsTab; label: string }> = [
      { id: 'game', label: 'Игра' },
      { id: 'controls', label: 'Управление' },
      { id: 'graphics', label: 'Графика' },
      { id: 'audio', label: 'Звук' },
    ];
    const diffInfo = DIFFICULTY_META[settings.difficulty] ?? DIFFICULTY_META.normal;

    return (
      <div
        className="relative flex flex-col w-full max-w-lg max-h-[90dvh] border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'rgba(9, 12, 15, 0.97)',
          borderColor: uiSkin.border,
          boxShadow: `0 24px 64px rgba(0,0,0,0.85), 0 0 36px ${uiSkin.glow}`,
        }}
      >
        {/* PSX grunge textured header */}
        <div
          className="relative flex items-center justify-between px-6 pt-5 pb-3.5 border-b overflow-hidden shrink-0"
          style={{ borderColor: uiSkin.border }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url("${uiSkin.banner}")` }}
          />
          <div className="relative z-10 flex items-baseline gap-3">
            <h2 className="font-display text-2xl text-[#f2eae0] tracking-wide">Настройки</h2>
            <span className="text-[11px] font-mono-num text-[#c7cbcf]/85 hidden sm:inline">
              {diffInfo.label} · {uiSkin.label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              setShowSettings(false);
            }}
            className="relative z-10 text-xs font-medium hover:text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            style={{ color: uiSkin.accent }}
          >
            Готово
          </button>
        </div>

        {/* Tab strip */}
        <div role="tablist" aria-label="Разделы настроек" className="grid grid-cols-4 border-b border-[#e6ddd0]/10 px-2 bg-[#070a0d] shrink-0">
          {tabs.map((tab) => {
            const active = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onUiSound?.('tab');
                  setSettingsTab(tab.id);
                }}
                className={`py-2.5 text-xs font-medium transition-colors border-b-2 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#f2eae0]'
                    : 'border-transparent text-[#8f969c] hover:text-[#c7cbcf]'
                }`}
                style={{ borderBottomColor: active ? uiSkin.accent : 'transparent' }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
          {settingsTab === 'game' && (
            <>
              <div
                className="relative flex items-center gap-3 p-3 border overflow-hidden"
                style={{
                  borderColor: 'rgba(224, 155, 82, 0.28)',
                  backgroundColor: 'rgba(12, 9, 6, 0.85)',
                }}
              >
                <img
                  src={UI_ASSETS.crtAmberDossier}
                  alt="Досье смены"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain shrink-0"
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono-num text-xs text-[#f0c078]">ЛИЧНОЕ ДЕЛО · КИПиА-04</span>
                  <span className="text-[11px] text-[#9fa7ae] leading-snug">
                    Сложность, оформление панелей и параметры интерфейса ночной смены.
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs text-[#8f969c]">Сложность смены</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['easy', 'normal', 'nightmare'] as GameDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      aria-pressed={settings.difficulty === diff}
                      onClick={() => {
                        onUiSound?.('click');
                        onUpdateSettings({ ...settings, difficulty: diff });
                      }}
                      className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.difficulty === diff
                          ? DIFFICULTY_META[diff].activeCls
                          : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
                      }`}
                    >
                      {DIFFICULTY_META[diff].label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#8f969c] leading-relaxed">{diffInfo.desc}</p>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#e6ddd0]/10">
                <span className="text-xs text-[#8f969c]">Оформление меню (PSX)</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {UI_SKIN_ORDER.map((id: UiSkinId) => {
                    const sk = UI_SKINS[id];
                    const active = uiSkinId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onUiSound?.('click');
                          setUiSkinId(id);
                        }}
                        className="relative py-2 px-1 text-[11px] font-medium border overflow-hidden cursor-pointer whitespace-nowrap transition-transform active:scale-95"
                        style={{
                          borderColor: active ? sk.accent : 'rgba(230,221,208,0.14)',
                          color: active ? '#f8f2e8' : '#b2b8be',
                          boxShadow: active ? `0 0 12px ${sk.glow}` : 'none',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-cover bg-center"
                          style={{
                            backgroundImage: `url("${sk.banner}")`,
                            opacity: active ? 0.92 : 0.45,
                          }}
                        />
                        <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                          {sk.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-[#e6ddd0]/10">
                <span className="text-xs text-[#8f969c]">Интерфейс и комфорт</span>
                {renderToggleRow(
                  'Показывать FPS',
                  'Счётчик кадров в правом верхнем углу',
                  settings.showFps,
                  () => onUpdateSettings({ ...settings, showFps: !settings.showFps }),
                )}
                {renderToggleRow(
                  'Прицел в центре',
                  'Точка фокуса (подсказка взаимодействия остаётся)',
                  settings.showCrosshair,
                  () => onUpdateSettings({ ...settings, showCrosshair: !settings.showCrosshair }),
                )}
                {renderToggleRow(
                  'Подсказки клавиш',
                  'Нижняя строка с кнопками на ПК',
                  settings.showKeyHints,
                  () => onUpdateSettings({ ...settings, showKeyHints: !settings.showKeyHints }),
                )}
                {renderToggleRow(
                  'Минимальный HUD',
                  'Скрывает REC, таймер, дистанцию и чек-лист сверху',
                  settings.minimalHud,
                  () => onUpdateSettings({ ...settings, minimalHud: !settings.minimalHud }),
                )}
                {renderToggleRow(
                  'Вибрация',
                  'Отклик устройства при нажатиях и скримере (телефон)',
                  settings.vibrationEnabled,
                  () => onUpdateSettings({ ...settings, vibrationEnabled: !settings.vibrationEnabled }),
                )}
              </div>
            </>
          )}

          {settingsTab === 'controls' && (
            <>
              <div
                className="relative flex items-center gap-3 p-3 border overflow-hidden"
                style={{
                  borderColor: 'rgba(105, 184, 138, 0.28)',
                  backgroundColor: 'rgba(8, 14, 10, 0.85)',
                }}
              >
                <img
                  src={UI_ASSETS.crtLayoutGrid}
                  alt="Конфигурация управления"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain shrink-0"
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono-num text-xs text-[#8ee38b]">ПУЛЬТ УПРАВЛЕНИЯ · СМЕНА</span>
                  <span className="text-[11px] text-[#9fa7ae] leading-snug">
                    Чувствительность, режимы бега/приседания и отклик камеры.
                  </span>
                </div>
              </div>

              {renderSliderRow(
                'Чувствительность мыши',
                `${settings.sensitivity.toFixed(1)}×`,
                0.3,
                2.5,
                0.1,
                settings.sensitivity,
                (v) => onUpdateSettings({ ...settings, sensitivity: v }),
              )}

              <div className="flex flex-col gap-2 pt-2 border-t border-[#e6ddd0]/10">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#8f969c]">
                  <span>Режим приседания</span>
                  <KeyPrompt glyph="c" size={16} color="#c49650" />
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    { id: 'toggle', label: 'Переключение' },
                    { id: 'hold', label: 'Удержание' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={settings.crouchMode === m.id}
                      onClick={() => {
                        onUiSound?.('click');
                        onUpdateSettings({ ...settings, crouchMode: m.id });
                      }}
                      className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        settings.crouchMode === m.id
                          ? 'bg-[#e6ddd0] text-[#0b0e11]'
                          : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#8f969c]">
                  <span>Режим бега</span>
                  <KeyPrompt glyph="shift" size={16} color="#c49650" />
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    { id: 'hold', label: 'Удержание' },
                    { id: 'toggle', label: 'Переключение' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={settings.sprintMode === m.id}
                      onClick={() => {
                        onUiSound?.('click');
                        onUpdateSettings({ ...settings, sprintMode: m.id });
                      }}
                      className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        settings.sprintMode === m.id
                          ? 'bg-[#e6ddd0] text-[#0b0e11]'
                          : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-3 border-t border-[#e6ddd0]/10">
                {renderSliderRow(
                  'Покачивание камеры',
                  `${Math.round(settings.headBob * 100)}%`,
                  0,
                  1.5,
                  0.05,
                  settings.headBob,
                  (v) => onUpdateSettings({ ...settings, headBob: v }),
                )}
                {renderToggleRow(
                  'Инверсия мыши (Y)',
                  'Обратное направление взгляда вверх/вниз',
                  settings.invertY,
                  () => onUpdateSettings({ ...settings, invertY: !settings.invertY }),
                )}
                {renderToggleRow(
                  'Тряска камеры',
                  'Толчки при броске болта и ударах',
                  settings.cameraShake,
                  () => onUpdateSettings({ ...settings, cameraShake: !settings.cameraShake }),
                )}
                {renderToggleRow(
                  'Динамический FOV',
                  'Увеличение обзора при беге и сужение в шкафу',
                  settings.dynamicFov,
                  () => onUpdateSettings({ ...settings, dynamicFov: !settings.dynamicFov }),
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-[#e6ddd0]/10">
                <span className="text-xs text-[#8f969c]">Раскладка клавиш (ПК)</span>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] text-[#c7cbcf]">
                  <div className="flex items-center justify-between gap-2">
                    <span>Движение</span>
                    <WasdPrompt size={15} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Обзор</span>
                    <KeyPrompt glyph="mouse_move" size={17} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Действие / шкаф</span>
                    <KeyPrompt glyph="e" size={16} color="#c49650" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Фонарь</span>
                    <KeyPrompt glyph="f" size={16} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Бросить болт</span>
                    <KeyPrompt glyph="q" size={16} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Крик (приманка)</span>
                    <KeyPrompt glyph="g" size={16} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Телефон (схема)</span>
                    <span className="px-1.5 py-[1px] text-[10px] font-mono-num leading-none border border-[#69b88a]/60 text-[#69b88a]">M</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Затаить дыхание</span>
                    <KeyPrompt glyph="space" size={16} color="#e6ddd0" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Пауза / назад</span>
                    <span className="inline-flex items-center gap-0.5">
                      <KeyPrompt glyph="esc" size={16} color="#e6ddd0" />
                      <KeyPrompt glyph="p" size={15} color="#8f969c" />
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {settingsTab === 'graphics' && (
            <>
              <div
                className="relative flex items-center gap-3 p-3 border overflow-hidden"
                style={{
                  borderColor: 'rgba(224, 155, 82, 0.28)',
                  backgroundColor: 'rgba(12, 9, 6, 0.85)',
                }}
              >
                <img
                  src={UI_ASSETS.crtAmberDashboard}
                  alt="Диагностика графики"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain shrink-0"
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono-num text-xs text-[#f0c078]">ВИДЕОСИГНАЛ · КАМ-01</span>
                  <span className="text-[11px] text-[#9fa7ae] leading-snug">
                    Пресет качества, стиль картинки, масштаб рендера и тени.
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs text-[#8f969c]">Качество графики</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      aria-pressed={settings.quality === q}
                      onClick={() => {
                        onUiSound?.('click');
                        onUpdateSettings({ ...settings, quality: q });
                      }}
                      className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.quality === q
                          ? 'bg-[#e6ddd0] text-[#0b0e11]'
                          : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
                      }`}
                    >
                      {q === 'low' ? 'Низкое' : q === 'medium' ? 'Среднее' : 'Высокое'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs text-[#8f969c]">Стиль картинки</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['clean', 'bodycam', 'retro_ps1'] as VisualStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={settings.visualStyle === st}
                      onClick={() => {
                        onUiSound?.('click');
                        onUpdateSettings({ ...settings, visualStyle: st });
                      }}
                      className={`py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.visualStyle === st
                          ? 'bg-[#c49650] text-[#090b0d]'
                          : 'bg-[#161a1e] text-[#c7cbcf] hover:text-[#e6ddd0]'
                      }`}
                    >
                      {VISUAL_STYLE_META[st].label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] leading-snug text-[#8f969c]">
                  {VISUAL_STYLE_META[settings.visualStyle ?? 'clean'].desc}
                </p>
              </div>

              {renderSliderRow(
                'Масштаб рендера',
                `${Math.round(settings.renderScale * 100)}%`,
                0.5,
                1.25,
                0.05,
                settings.renderScale,
                (v) => onUpdateSettings({ ...settings, renderScale: v }),
              )}

              {renderSliderRow(
                'Угол обзора (FOV)',
                `${Math.round(settings.fov)}°`,
                60,
                100,
                1,
                settings.fov,
                (v) => onUpdateSettings({ ...settings, fov: v }),
              )}

              {renderSliderRow(
                'Яркость (экспозиция)',
                `${Math.round(settings.brightness * 100)}%`,
                0.7,
                1.6,
                0.05,
                settings.brightness,
                (v) => onUpdateSettings({ ...settings, brightness: v }),
              )}

              {renderSliderRow(
                'Виньетка',
                `${Math.round(settings.vignette * 100)}%`,
                0,
                1,
                0.05,
                settings.vignette,
                (v) => onUpdateSettings({ ...settings, vignette: v }),
              )}

              {renderSliderRow(
                'Зерно плёнки',
                `${Math.round(settings.filmGrain * 100)}%`,
                0,
                1,
                0.05,
                settings.filmGrain,
                (v) => onUpdateSettings({ ...settings, filmGrain: v }),
              )}

              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#e6ddd0]/10">
                {renderToggleRow(
                  'Динамические тени',
                  'Тени от фонаря (снижает FPS на слабых устройствах)',
                  settings.shadowsEnabled,
                  () => onUpdateSettings({ ...settings, shadowsEnabled: !settings.shadowsEnabled }),
                )}
                {renderToggleRow(
                  'Свечение (Bloom)',
                  settings.quality === 'high' && !hud.isSoftwareGl
                    ? 'Мягкий ореол ламп и дуг (только на ПК)'
                    : 'Работает на высоком качестве (ПК)',
                  settings.bloomEnabled,
                  () => onUpdateSettings({ ...settings, bloomEnabled: !settings.bloomEnabled }),
                )}
                {renderToggleRow(
                  'Объектив «рыбий глаз»',
                  'Лёгкое искажение краёв как на старой камере',
                  settings.fisheye,
                  () => onUpdateSettings({ ...settings, fisheye: !settings.fisheye }),
                )}
              </div>
            </>
          )}

          {settingsTab === 'audio' && (
            <>
              <div
                className="relative flex items-center gap-3 p-3 border overflow-hidden"
                style={{
                  borderColor: 'rgba(224, 155, 82, 0.28)',
                  backgroundColor: 'rgba(12, 9, 6, 0.85)',
                }}
              >
                <img
                  src={UI_ASSETS.crtAmberWave}
                  alt="Осциллограф звука"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain shrink-0"
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono-num text-xs text-[#f0c078]">АКУСТИКА · КАМ-01</span>
                  <span className="text-[11px] text-[#9fa7ae] leading-snug">
                    Наушники усиливают позиционирование шагов, пара и сирен в цехах.
                  </span>
                </div>
              </div>

              {renderSliderRow(
                'Общая громкость',
                `${Math.round(settings.volume * 100)}%`,
                0,
                1,
                0.05,
                settings.volume,
                (v) => onUpdateSettings({ ...settings, volume: v }),
              )}

              {renderSliderRow(
                'Фоновый эмбиент и сирена',
                `${Math.round(settings.ambienceVolume * 100)}%`,
                0,
                1,
                0.05,
                settings.ambienceVolume,
                (v) => onUpdateSettings({ ...settings, ambienceVolume: v }),
              )}

              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#e6ddd0]/10">
                {renderToggleRow(
                  'Озвучка реплик',
                  'Голоса персонажей и аудиокассет',
                  settings.voiceEnabled,
                  () => onUpdateSettings({ ...settings, voiceEnabled: !settings.voiceEnabled }),
                  'Включена',
                  'Выключена',
                )}
                {renderToggleRow(
                  'Субтитры',
                  'Текст реплик и уведомлений внизу экрана',
                  settings.subtitlesEnabled,
                  () => onUpdateSettings({ ...settings, subtitlesEnabled: !settings.subtitlesEnabled }),
                  'Включены',
                  'Выключены',
                )}
                {renderToggleRow(
                  'Сердцебиение и дыхание',
                  'Звуки стресса при приближении угрозы',
                  settings.heartbeatEnabled,
                  () => onUpdateSettings({ ...settings, heartbeatEnabled: !settings.heartbeatEnabled }),
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-[#e6ddd0]/12 shrink-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onUpdateSettings({ ...DEFAULT_SETTINGS });
            }}
            className="text-xs text-[#8f969c] hover:text-[#e6ddd0] transition-colors cursor-pointer whitespace-nowrap"
          >
            Сбросить по умолчанию
          </button>
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              setShowSettings(false);
            }}
            className="px-4 py-1.5 text-xs font-medium bg-[#e6ddd0] text-[#0b0e11] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Применить
          </button>
        </div>
      </div>
    );
  };

  const renderBriefingModal = () => (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сводка и управление"
      onClick={() => setShowBriefing(false)}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'rgba(8, 12, 10, 0.97)',
          borderColor: 'rgba(126, 224, 122, 0.34)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.88), 0 0 32px rgba(72,186,98,0.14)',
        }}
      >
        <div className="relative flex items-center justify-between px-6 py-4 border-b border-[#69b88a]/25 overflow-hidden shrink-0">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url("${UI_ASSETS.skinPhosphor}")` }}
          />
          <div className="relative z-10 flex items-baseline gap-3">
            <h2 className="font-display text-2xl text-[#e2f5e0] tracking-wide">Сводка смены</h2>
            <span className="text-[11px] font-mono-num text-[#9be09a]/85 hidden sm:inline">
              КИПиА-04 · 24.10.2007
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              setShowBriefing(false);
            }}
            className="relative z-10 text-xs font-medium text-[#8ee38b] hover:text-white cursor-pointer whitespace-nowrap"
          >
            Закрыть
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
          <div className="flex flex-col items-center gap-3">
            <div className="w-44 h-44 shrink-0 crt-flicker">
              <img
                src={UI_ASSETS.crtRadar}
                alt="Терминал смены"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.75)]"
              />
            </div>
            <div className="text-center text-[11px] font-mono-num text-[#8ab889] leading-relaxed">
              Телефон со схемой · [M]
              <br />
              Записки: {hud.notesRead}/{hud.notesTotal} · Концовки: {hud.endingsUnlocked ?? 0}/{hud.endingsTotal ?? 4}
            </div>
          </div>

          <div className="flex flex-col gap-4 text-sm text-[#cdd8cc] leading-relaxed">
            <div>
              <h3 className="font-display text-base text-[#8ee38b] tracking-wide mb-1">Задача ночной смены</h3>
              <p className="text-xs sm:text-sm text-[#b9c6b8]">
                Восстановите питание подстанции с помощью 6 предохранителей, вскройте восточный шлюз через Узел КИПиА и остановите угрозу в прессово-термическом зале.
              </p>
            </div>

            <div className="border-t border-[#69b88a]/15 pt-3">
              <h3 className="font-display text-base text-[#8ee38b] tracking-wide mb-2">Основные клавиши</h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#c7d3c6]">
                <div className="flex items-center justify-between gap-2">
                  <span>Движение</span>
                  <WasdPrompt size={15} color="#dcebd9" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Действие</span>
                  <KeyPrompt glyph="e" size={16} color="#c49650" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Фонарь</span>
                  <KeyPrompt glyph="f" size={16} color="#dcebd9" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Бросить болт</span>
                  <KeyPrompt glyph="q" size={16} color="#dcebd9" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Телефон (схема)</span>
                  <span className="px-1.5 py-[1px] text-[10px] font-mono-num leading-none border border-[#69b88a]/60 text-[#69b88a]">M</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Дыхание</span>
                  <KeyPrompt glyph="space" size={16} color="#dcebd9" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-[#69b88a]/15">
              <div className="flex items-center gap-1.5 shrink-0">
                <img
                  src={UI_ASSETS.signBiohazard}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain opacity-85"
                />
                <img
                  src={UI_ASSETS.signRadiation}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain opacity-85"
                />
                <img
                  src={UI_ASSETS.signVoltage}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain opacity-85"
                />
              </div>
              <span className="text-[11px] text-[#98a697]">
                Прячьтесь в металлических шкафчиках и задерживайте дыхание, когда шаги стихают рядом.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderArchiveModal = () => {
    const unlockedEndings = new Set(hud.unlockedEndingIds ?? []);
    const readNotes = new Set(hud.readNoteIds ?? []);
    const playedTapes = new Set(hud.playedTapeIds ?? []);
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Архив смены"
        onClick={() => setShowArchive(false)}
        className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col border shadow-2xl overflow-hidden"
          style={{
            backgroundColor: 'rgba(8, 12, 14, 0.98)',
            borderColor: 'rgba(104, 184, 201, 0.38)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#68b8c9]/25 shrink-0">
            <div className="flex items-baseline gap-3">
              <h2 className="font-display text-2xl text-[#e2f2f5] tracking-wide">Архив Завода №13</h2>
              <span className="text-[11px] font-mono-num text-[#68b8c9]">
                Концовки {unlockedEndings.size}/4 · Записки {readNotes.size}/{NOTE_TEMPLATES.length} · Кассеты {playedTapes.size}/{TAPE_TEMPLATES.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onUiSound?.('click');
                setShowArchive(false);
              }}
              className="text-xs font-medium text-[#8ee3f2] hover:text-white cursor-pointer"
            >
              Закрыть
            </button>
          </div>

          <div className="flex items-center gap-1 px-6 pt-3 border-b border-white/10 shrink-0">
            {(
              [
                ['endings', `Концовки (${unlockedEndings.size}/4)`],
                ['notes', `Записки (${readNotes.size}/${NOTE_TEMPLATES.length})`],
                ['tapes', `Кассеты (${playedTapes.size}/${TAPE_TEMPLATES.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onUiSound?.('tab');
                  setArchiveTab(key);
                  setArchivePreviewIdx(null);
                }}
                className={`px-3.5 py-2 text-xs font-mono-num border-b-2 transition-colors cursor-pointer ${
                  archiveTab === key
                    ? 'border-[#68b8c9] text-[#e8f8fc]'
                    : 'border-transparent text-[#7f939c] hover:text-[#cbd8de]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {archiveTab === 'endings' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ENDING_ORDER.map((id) => {
                  const meta = ENDING_META[id];
                  const unlocked = unlockedEndings.has(id);
                  return (
                    <div
                      key={id}
                      className="flex flex-col gap-2 p-4 border"
                      style={{
                        backgroundColor: unlocked ? 'rgba(14, 18, 20, 0.92)' : 'rgba(8, 10, 12, 0.72)',
                        borderColor: unlocked ? `${meta.accentHex}70` : 'rgba(230,221,208,0.12)',
                      }}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono-num uppercase tracking-wider">
                        <span style={{ color: unlocked ? meta.accentHex : '#6b7278' }}>{meta.label}</span>
                        <span className={unlocked ? 'text-[#8ee38b]' : 'text-[#6b7278]'}>
                          {unlocked ? 'ОТКРЫТО' : 'ЗАКРЫТО'}
                        </span>
                      </div>
                      <h3 className={`font-display text-xl ${unlocked ? 'text-[#f0e9de]' : 'text-[#6e777e]'}`}>
                        {unlocked ? meta.title : 'Неизвестный исход'}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#a8b2b8]">
                        {unlocked ? meta.epilogue : ENDING_UNLOCK_HINTS[id]}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {archiveTab === 'notes' && (
              <div className="flex flex-col gap-3">
                {archivePreviewIdx !== null && readNotes.has(`note_${archivePreviewIdx}`) && (
                  <div className="p-4 border border-[#c49650]/45 bg-[#12100c] text-[#e8dfd2] mb-1">
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#c49650] mb-1">
                      <span>{NOTE_TEMPLATES[archivePreviewIdx].author} · {NOTE_TEMPLATES[archivePreviewIdx].date}</span>
                      <button
                        type="button"
                        onClick={() => setArchivePreviewIdx(null)}
                        className="text-[#c49650] hover:text-white cursor-pointer"
                      >
                        Свернуть
                      </button>
                    </div>
                    <h4 className="font-display text-lg mb-2">{NOTE_TEMPLATES[archivePreviewIdx].title}</h4>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#cfc6ba]">
                      {NOTE_TEMPLATES[archivePreviewIdx].body}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {NOTE_TEMPLATES.map((nt, i) => {
                    const unlocked = readNotes.has(`note_${i}`);
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onUiSound?.('click');
                          setArchivePreviewIdx(i);
                        }}
                        className={`text-left p-3 border transition-colors ${
                          unlocked
                            ? 'border-[#e6ddd0]/25 bg-[#0f1417] hover:border-[#c49650] cursor-pointer'
                            : 'border-white/8 bg-black/30 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#8f969c] mb-0.5">
                          <span>ДОК-{String(i + 1).padStart(2, '0')}</span>
                          <span>{unlocked ? nt.date : 'НЕ НАЙДЕНО'}</span>
                        </div>
                        <div className={`text-sm font-medium ${unlocked ? 'text-[#eee6da]' : 'text-[#6c7378]'}`}>
                          {unlocked ? nt.title : 'Засекречено'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {archiveTab === 'tapes' && (
              <div className="flex flex-col gap-3">
                {archivePreviewIdx !== null && playedTapes.has(`tape_${archivePreviewIdx + 1}`) && (
                  <div className="p-4 border border-[#69b88a]/45 bg-[#0b1310] text-[#e2f5e6] mb-1">
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#69b88a] mb-1">
                      <span>{TAPE_TEMPLATES[archivePreviewIdx].speaker} · {TAPE_TEMPLATES[archivePreviewIdx].date}</span>
                      <button
                        type="button"
                        onClick={() => setArchivePreviewIdx(null)}
                        className="text-[#69b88a] hover:text-white cursor-pointer"
                      >
                        Свернуть
                      </button>
                    </div>
                    <h4 className="font-display text-lg mb-2">{TAPE_TEMPLATES[archivePreviewIdx].title}</h4>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#c6dfd0]">
                      {TAPE_TEMPLATES[archivePreviewIdx].transcript}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TAPE_TEMPLATES.map((tp, i) => {
                    const unlocked = playedTapes.has(`tape_${i + 1}`);
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onUiSound?.('click');
                          setArchivePreviewIdx(i);
                        }}
                        className={`text-left p-3 border transition-colors ${
                          unlocked
                            ? 'border-[#69b88a]/30 bg-[#0c1411] hover:border-[#69b88a] cursor-pointer'
                            : 'border-white/8 bg-black/30 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#8f969c] mb-0.5">
                          <span>КАССЕТА-{i + 1}</span>
                          <span>{unlocked ? tp.date : 'НЕ НАЙДЕНО'}</span>
                        </div>
                        <div className={`text-sm font-medium ${unlocked ? 'text-[#e2f5e6]' : 'text-[#6c7378]'}`}>
                          {unlocked ? tp.title : 'Запись отсутствует'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Main menu: asymmetric Soviet-industrial PSX horror composition over live 3D scene
  if (hud.phase === 'menu') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex items-center sm:px-12 lg:px-20 overflow-y-auto"
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
          background:
            'linear-gradient(100deg, rgba(6,8,10,0.93) 0%, rgba(7,9,11,0.78) 38%, rgba(7,9,11,0.22) 72%, rgba(5,6,8,0.18) 100%)',
        }}
      >
        {/* Subtle left-side industrial deck plate edge mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-0 w-[44vw] max-w-xl industrial-deck-bg opacity-[0.07]"
          style={{
            maskImage: 'linear-gradient(90deg, black 0%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(90deg, black 0%, transparent 100%)',
          }}
        />

        {/* Subtle moonlit factory key art blending softly into the right edge behind the live 3D foundry */}
        <img
          src={UI_ASSETS.factoryKeyart}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed inset-y-0 right-0 h-full w-[min(64vw,860px)] object-cover opacity-[0.16] mix-blend-screen"
          style={{
            maskImage: 'linear-gradient(270deg, black 0%, rgba(0,0,0,0.45) 48%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(270deg, black 0%, rgba(0,0,0,0.45) 48%, transparent 100%)',
          }}
        />

        {/* Subtle left-side uploaded vent grating trim */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-0 w-6 sm:w-8 opacity-[0.14] bg-repeat-y"
          style={{
            backgroundImage: `url("${UI_ASSETS.ventGrating}")`,
            backgroundSize: '32px 32px',
          }}
        />

        {/* Subtle diegetic camcorder corner brackets framing the live 3D foundry */}
        <div className="pointer-events-none fixed inset-5 sm:inset-8 z-0 opacity-35">
          <div className="absolute top-0 left-0 w-5 h-5 border-t border-l border-[#e6ddd0]/60" />
          <div className="absolute top-0 right-0 w-5 h-5 border-t border-r border-[#e6ddd0]/60" />
          <div className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-[#e6ddd0]/60" />
          <div className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-[#e6ddd0]/60" />
        </div>

        {showBriefing && renderBriefingModal()}
        {showArchive && renderArchiveModal()}

        {showSettings ? (
          <div className="relative z-10 w-full flex items-center justify-center my-auto">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-between min-h-[min(100%,380px)] h-full max-h-[580px] [@media(max-height:520px)]:min-h-0 [@media(max-height:520px)]:h-auto [@media(max-height:520px)]:max-w-3xl [@media(max-height:520px)]:gap-2.5 w-full max-w-md py-2 sm:py-4 [@media(max-height:520px)]:py-1 my-auto">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8f969c] [@media(max-height:520px)]:text-[11px]">
              <img
                src={UI_ASSETS.signRadiation}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-4 h-4 object-contain opacity-80 shrink-0"
              />
              <img
                src={UI_ASSETS.signVoltage}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-4 h-4 object-contain opacity-80 shrink-0"
              />
              <span className="inline-flex items-center gap-1.5 text-[#c8c0b4] font-mono-num tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#d4493b]/85 rec-dot" aria-hidden="true" />
                КАМ-01
              </span>
              <span aria-hidden="true">·</span>
              <span>24 октября 2007</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">03:17</span>
              <span aria-hidden="true">·</span>
              <span>Ночная смена</span>
            </div>

            <div className="flex flex-col [@media(max-height:520px)]:grid [@media(max-height:520px)]:grid-cols-[minmax(0,1fr)_minmax(0,260px)] [@media(max-height:520px)]:items-center gap-4 [@media(max-height:520px)]:gap-6 my-auto">
              <div className="flex flex-col gap-3 [@media(max-height:520px)]:gap-2">
                <div className="flex flex-col gap-1">
                  <h1
                    className="font-display leading-[0.95] text-[#eee6da] tracking-tight"
                    style={{
                      fontSize: 'clamp(2.3rem, min(7vw, 12vh), 5.1rem)',
                      textWrap: 'balance',
                      textShadow: '0 4px 24px rgba(0,0,0,0.72)',
                    }}
                  >
                    Завод №13
                  </h1>
                  <p
                    className="font-display text-lg sm:text-2xl [@media(max-height:520px)]:text-lg tracking-wide"
                    style={{ color: uiSkin.accent }}
                  >
                    Денис: Последняя смена
                  </p>
                  <div
                    className="w-24 h-[1px] mt-1.5"
                    style={{ backgroundColor: `${uiSkin.accent}a6` }}
                  />
                </div>

                <p className="text-sm [@media(max-height:520px)]:text-xs text-[#aeb4b9] leading-relaxed max-w-sm">
                  Связь с ночной бригадой оборвалась. Проходная заперта изнутри —
                  дойди до конца смены и узнай, что скрывает Шахта −2.
                </p>
              </div>

              <div className="flex flex-col gap-3 [@media(max-height:520px)]:gap-2">
                {/* Stacked PSX horror menu buttons backed by active SkinXX banner */}
                <nav aria-label="Главное меню" className="flex flex-col gap-2 [@media(max-height:520px)]:gap-1.5 pt-1 [@media(max-height:520px)]:pt-0 max-w-[280px] [@media(max-height:520px)]:max-w-none">
                {hud.hasSave && !activeChallenges.ironman && (
                  <PsxMenuButton
                    skin={uiSkin}
                    primary
                    onClick={onContinueSaved}
                  >
                    Продолжить смену
                  </PsxMenuButton>
                )}
                <PsxMenuButton
                  skin={uiSkin}
                  primary={!hud.hasSave || activeChallenges.ironman}
                  data-start="true"
                  onClick={() => onStartGame(true)}
                >
                  {hud.hasSave && !activeChallenges.ironman ? 'Новая смена' : 'Начать смену'}
                </PsxMenuButton>
                <PsxMenuButton
                  skin={uiSkin}
                  onClick={() => {
                    onUiSound?.('click');
                    setShowBriefing(true);
                  }}
                >
                  Сводка и управление
                </PsxMenuButton>
                <PsxMenuButton
                  skin={uiSkin}
                  onClick={() => {
                    onUiSound?.('click');
                    setShowArchive(true);
                  }}
                >
                  Архив ({hud.endingsUnlocked ?? 0}/4)
                </PsxMenuButton>
                <PsxMenuButton
                  skin={uiSkin}
                  onClick={() => {
                    onUiSound?.('click');
                    setShowSettings(true);
                  }}
                >
                  Настройки
                </PsxMenuButton>
                {onStartDevMode && (
                  <PsxMenuButton
                    skin={uiSkin}
                    onClick={() => {
                      onUiSound?.('click');
                      onStartDevMode();
                    }}
                  >
                    Режим осмотра (Dev)
                  </PsxMenuButton>
                )}
              </nav>

              {/* Challenge modifiers strip */}
              <div className="flex flex-col gap-1.5 pt-1 max-w-[340px]">
                <span className="text-[10px] font-mono-num uppercase tracking-[0.16em] text-[#8f969c]">
                  Челленджи смены
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['ironman', 'speedrun'] as Array<keyof ChallengeModes>).map((k) => {
                    const meta = CHALLENGE_META[k];
                    const on = activeChallenges[k];
                    return (
                      <button
                        key={k}
                        type="button"
                        title={meta.desc}
                        onClick={() => toggleChallenge(k)}
                        className={`px-2.5 py-1 text-[10.5px] font-mono-num border transition-colors cursor-pointer ${
                          on
                            ? k === 'ironman'
                              ? 'border-[#d4493b] bg-[#36110e] text-[#ffd4cf]'
                              : 'border-[#c49650] bg-[#2a1f10] text-[#ffe8bd]'
                            : 'border-white/15 bg-black/40 text-[#97a0a6] hover:text-[#e6ddd0]'
                        }`}
                      >
                        {on ? '● ' : '○ '}
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                {activeChallenges.speedrun && hud.speedrunBestSeconds !== null && hud.speedrunBestSeconds !== undefined && (
                  <span className="text-[10.5px] font-mono-num text-[#f0c078]">
                    Рекорд спидрана: {formatTime(hud.speedrunBestSeconds)}
                  </span>
                )}
              </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 [@media(max-height:520px)]:pt-2 text-xs [@media(max-height:520px)]:text-[11px] text-[#8f969c] border-t border-[#e6ddd0]/12">
              <span className="font-mono-num">Записки {hud.notesRead}/{hud.notesTotal}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num" style={{ color: uiSkin.accent }}>
                Концовки {hud.endingsUnlocked ?? 0}/{hud.endingsTotal ?? 4}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  settings.difficulty === 'easy'
                    ? 'text-[#69b88a]'
                    : settings.difficulty === 'nightmare'
                    ? 'text-[#d4493b]'
                    : 'text-[#c7cbcf]'
                }
              >
                {DIFFICULTY_META[settings.difficulty]?.label ?? 'Стандарт'}
              </span>
              {hud.bestTimeSeconds !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#69b88a]">Рекорд {formatTime(hud.bestTimeSeconds)}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Interactive corner CRT monitors opening shift briefing & settings */}
        {!showSettings && !showBriefing && (
          <div className="hidden lg:flex [@media(max-height:520px)]:!hidden items-end gap-5 fixed bottom-6 right-8 z-10">
            <button
              type="button"
              onClick={() => {
                onUiSound?.('click');
                setShowSettings(true);
              }}
              aria-label="Открыть настройки"
              className="flex flex-col items-center gap-1 group cursor-pointer transition-transform duration-150 hover:scale-[1.04]"
            >
              <img
                src={UI_ASSETS.crtAmberDossier}
                alt="Терминал архива и настроек"
                referrerPolicy="no-referrer"
                className="w-24 h-24 object-contain opacity-80 group-hover:opacity-100 drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
              />
              <span className="font-mono-num text-[10px] tracking-widest text-[#e6b877]/80 group-hover:text-[#ffd89d]">
                ПУЛЬТ · НАСТРОЙКИ
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onUiSound?.('click');
                setShowBriefing(true);
              }}
              aria-label="Открыть сводку смены"
              className="flex flex-col items-center gap-1 group cursor-pointer transition-transform duration-150 hover:scale-[1.04]"
            >
              <img
                src={UI_ASSETS.crtRadar}
                alt="Терминал сводки"
                referrerPolicy="no-referrer"
                className="w-28 h-28 object-contain opacity-85 group-hover:opacity-100 drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]"
              />
              <span className="font-mono-num text-[10px] tracking-widest text-[#9fd99c]/80 group-hover:text-[#c7f7c4]">
                АРХИВ · СВОДКА
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // Pause menu with uploaded PSX grunge frame, inline save confirmation & safety dialogs
  if (hud.phase === 'paused') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-2 sm:p-4 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 industrial-deck-bg opacity-[0.14]" aria-hidden="true" />
        <img
          src={UI_ASSETS.crtAmberBrackets}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed inset-0 m-auto w-[min(96vw,680px)] opacity-[0.12] object-contain"
        />

        {confirmAction === 'restart' && (
          <PsxConfirmDialog
            title="Начать сначала?"
            description="Текущий прогресс смены будет потерян. Вы уверены, что хотите перезапустить завод с самого начала?"
            confirmLabel="Начать сначала"
            danger
            skin={uiSkin}
            onCancel={() => {
              onUiSound?.('click');
              setConfirmAction(null);
            }}
            onConfirm={() => {
              setConfirmAction(null);
              onStartGame(false);
            }}
          />
        )}

        {confirmAction === 'menu' && (
          <PsxConfirmDialog
            title="Выйти в главное меню?"
            description="Несохранённый прогресс смены может быть утерян. Рекомендуем сначала сохранить смену."
            confirmLabel="В меню"
            danger
            skin={uiSkin}
            onCancel={() => {
              onUiSound?.('click');
              setConfirmAction(null);
            }}
            onConfirm={() => {
              setConfirmAction(null);
              onReturnToMenu();
            }}
          />
        )}

        {showSettings ? (
          <div className="relative z-10 w-full max-h-[96dvh] overflow-y-auto flex items-center justify-center">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div
            className="relative z-10 flex flex-col w-full max-w-sm [@media(max-height:520px)]:max-w-xl max-h-[96dvh] overflow-y-auto border shadow-2xl"
            style={{
              backgroundColor: 'rgba(9, 12, 15, 0.96)',
              borderColor: uiSkin.border,
              boxShadow: `0 24px 64px rgba(0,0,0,0.88), 0 0 36px ${uiSkin.glow}`,
            }}
          >
            {/* Textured header with uploaded metallic PSX PAUSE plate (shrink-0 prevents clipping!) */}
            <div
              className="shrink-0 relative px-4 py-3 sm:px-6 sm:pt-5 sm:pb-4 border-b overflow-hidden [@media(max-height:520px)]:py-2.5"
              style={{ borderColor: uiSkin.border }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                style={{ backgroundImage: `url("${uiSkin.banner}")` }}
              />
              <img
                src={UI_ASSETS.pauseText}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute right-3 top-2 h-6 sm:h-8 object-contain opacity-25 mix-blend-screen"
              />
              <div className="relative z-10">
                <div className="flex items-center gap-2">
                  <img
                    src={UI_ASSETS.signVoltage}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 sm:w-5 sm:h-5 object-contain opacity-90 shrink-0"
                  />
                  <h2 className="font-display text-2xl sm:text-3xl [@media(max-height:520px)]:text-xl text-[#f2eae0] tracking-wide leading-tight">
                    Пауза
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#c2c8ce] mt-0.5">
                  <span>{hud.zoneName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{formatTime(hud.elapsedSeconds)}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      settings.difficulty === 'easy'
                        ? 'text-[#69b88a]'
                        : settings.difficulty === 'nightmare'
                        ? 'text-[#d4493b]'
                        : 'text-[#e6ddd0]'
                    }
                  >
                    {DIFFICULTY_META[settings.difficulty]?.label ?? 'Стандарт'}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact uploaded CRT shift status strip */}
            <div className="shrink-0 flex items-center gap-2.5 px-4 sm:px-5 py-2 [@media(max-height:520px)]:py-1.5 border-b border-[#e6ddd0]/10 bg-[#070a0d]/90">
              <img
                src={UI_ASSETS.crtAmberDossier}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-7 h-7 sm:w-10 sm:h-10 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6 object-contain shrink-0 opacity-90"
              />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-[#b8c0c7]">
                <span>Предохранители {hud.fusesCollected}/{hud.fusesTotal}</span>
                <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
                <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
              </div>
            </div>

            {/* Save complete banner (PSX green phosphor toast) */}
            {savedToast && (
              <div
                role="status"
                className="shrink-0 relative px-4 sm:px-6 py-1.5 sm:py-2.5 border-b border-[#69b88a]/40 overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
                  style={{ backgroundImage: `url("${UI_ASSETS.skinPhosphor}")` }}
                />
                <span className="relative z-10 text-xs font-mono-num text-[#d8f8d6] tracking-wide">
                  &gt;&gt; СОХРАНЕНИЕ ЗАВЕРШЕНО
                </span>
              </div>
            )}

            <div className="p-3 sm:p-5 [@media(max-height:520px)]:p-3 grid grid-cols-1 [@media(max-height:520px)]:grid-cols-2 gap-2 sm:gap-2.5">
              <PsxMenuButton skin={uiSkin} primary onClick={onResume}>
                Продолжить
              </PsxMenuButton>
              {!activeChallenges.ironman ? (
                <PsxMenuButton skin={uiSkin} onClick={handleSaveClick}>
                  {savedToast ? 'Смена сохранена' : 'Сохранить смену'}
                </PsxMenuButton>
              ) : (
                <div className="flex items-center justify-center px-3 py-1.5 text-[11px] font-mono-num text-center text-[#ff9c94] border border-[#d4493b]/40 bg-[#240a08]/75">
                  ОДНА ЖИЗНЬ · БЕЗ СОХР.
                </div>
              )}
              {hud.checkpointAvailable && (
                <PsxMenuButton skin={uiSkin} onClick={onRestartCheckpoint}>
                  К контрольной точке
                </PsxMenuButton>
              )}
              <PsxMenuButton
                skin={uiSkin}
                onClick={() => {
                  onUiSound?.('click');
                  setShowSettings(true);
                }}
              >
                Настройки
              </PsxMenuButton>
              <PsxMenuButton
                skin={uiSkin}
                onClick={() => {
                  onUiSound?.('click');
                  setConfirmAction('restart');
                }}
              >
                Начать сначала
              </PsxMenuButton>
              <div className="pt-1.5 mt-0.5 border-t border-[#e6ddd0]/10 [@media(max-height:520px)]:pt-0 [@media(max-height:520px)]:mt-0 [@media(max-height:520px)]:border-t-0">
                <PsxMenuButton
                  skin={uiSkin}
                  danger
                  onClick={() => {
                    onUiSound?.('click');
                    setConfirmAction('menu');
                  }}
                >
                  В главное меню
                </PsxMenuButton>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Jumpscare framing (strobe impact -> shattered camera lens on hand slap -> knockout blackout)
  if (hud.phase === 'jumpscare') {
    const p = hud.jumpscareProgress;
    const slap = hud.jumpscareSlap;
    const cracked = slap > 0.01;
    const blackout = p > 0.74 ? (p - 0.74) / 0.26 : 0;
    const grabFlash = p < 0.032 ? (1 - p / 0.032) * 0.48 : 0;
    const slapFlash = slap > 0.55 ? (slap - 0.55) / 0.45 : 0;
    const edgePulse = 0.34 + hud.jumpscareFlash * 0.42 + slap * 0.35;
    return (
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 72% at center, rgba(0,0,0,0) 38%, rgba(168,14,10,${Math.min(0.86, edgePulse * 0.62).toFixed(2)}) 76%, rgba(6,0,0,0.94) 100%)`,
          }}
        />
        {cracked && (
          <svg
            viewBox="0 0 1000 562"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            style={{
              opacity: Math.min(0.92, 0.32 + slap * 0.62) * (1 - blackout * 0.65),
            }}
          >
            <g
              stroke="rgba(255,112,92,0.42)"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M365 256 L220 120 L110 72 L18 14" strokeWidth="6.2" />
              <path d="M365 256 L176 232 L68 248 L-10 282" strokeWidth="5.8" />
              <path d="M365 256 L248 378 L164 470 L108 564" strokeWidth="5.6" />
              <path d="M365 256 L496 318 L636 422 L788 566" strokeWidth="6.4" />
              <path d="M365 256 L544 196 L728 112 L942 -8" strokeWidth="6.0" />
              <path d="M365 256 L418 124 L436 0" strokeWidth="5.4" />
              <path d="M365 256 L618 272 L812 246 L1008 268" strokeWidth="5.8" />
              <path d="M365 256 L312 426 L296 568" strokeWidth="5.2" />
            </g>
            <g
              stroke="rgba(255,244,236,0.9)"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M365 256 L220 120 L110 72 L18 14" strokeWidth="2.4" />
              <path d="M365 256 L176 232 L68 248 L-10 282" strokeWidth="2.2" />
              <path d="M365 256 L248 378 L164 470 L108 564" strokeWidth="2.1" />
              <path d="M365 256 L496 318 L636 422 L788 566" strokeWidth="2.6" />
              <path d="M365 256 L544 196 L728 112 L942 -8" strokeWidth="2.4" />
              <path d="M365 256 L418 124 L436 0" strokeWidth="2.0" />
              <path d="M365 256 L618 272 L812 246 L1008 268" strokeWidth="2.2" />
              <path d="M365 256 L312 426 L296 568" strokeWidth="1.9" />
              <path d="M292 188 L398 176 L466 226 L448 308 L342 332 L268 286 Z" strokeWidth="1.5" strokeOpacity="0.8" />
              <path d="M220 120 L318 92 L418 124 L544 196 L520 330 L342 396 L248 378 L176 232 Z" strokeWidth="1.15" strokeOpacity="0.62" />
              <path d="M544 196 L640 202 L728 112" strokeWidth="1.2" strokeOpacity="0.58" />
              <path d="M496 318 L512 440 L446 562" strokeWidth="1.25" strokeOpacity="0.6" />
              <path d="M618 272 L696 346 L636 422" strokeWidth="1.1" strokeOpacity="0.54" />
            </g>
            <circle
              cx="365"
              cy="256"
              r="34"
              fill="rgba(255,220,208,0.16)"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.8"
            />
          </svg>
        )}
        {(grabFlash > 0.01 || slapFlash > 0.01) && (
          <div
            className="absolute inset-0"
            style={{
              background:
                slapFlash > 0.01
                  ? `radial-gradient(circle at 36% 46%, rgba(255,244,232,${(slapFlash * 0.82).toFixed(2)}) 0%, rgba(208,28,18,${(slapFlash * 0.62).toFixed(2)}) 58%, rgba(120,0,0,${(slapFlash * 0.45).toFixed(2)}) 100%)`
                  : `rgba(255,224,196,${grabFlash.toFixed(2)})`,
            }}
          />
        )}
        {blackout > 0 && (
          <div
            className="absolute inset-0 bg-[#040000]"
            style={{ opacity: Math.min(1, blackout * blackout * 1.45) }}
          />
        )}
      </div>
    );
  }

  // Caught screen with skull hazard emblem, Skin08 rust-blood banner & checkpoint respawn
  if (hud.phase === 'caught') {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-end px-6 overflow-y-auto"
        style={{
          paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(2.5rem, env(safe-area-inset-bottom))',
          background:
            'linear-gradient(180deg, rgba(44,8,8,0.22) 0%, rgba(12,4,4,0.88) 70%, rgba(6,2,2,0.97) 100%)',
        }}
      >
        <div className="pointer-events-none fixed inset-0 industrial-grate-bg opacity-[0.08]" aria-hidden="true" />
        <img
          src={UI_ASSETS.crtGridHorizon}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed inset-0 m-auto w-[min(86vw,540px)] opacity-[0.10] object-contain"
        />
        <div className="relative z-10 flex flex-col items-center max-w-md w-full">
          <img
            src={UI_ASSETS.signSkull}
            alt="Опасно для жизни"
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-contain mb-3 opacity-90 drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]"
          />
          <div className="relative px-8 py-2 mb-3 overflow-hidden border border-[#d4493b]/40">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
              style={{ backgroundImage: `url("${UI_ASSETS.skinBlood}")` }}
            />
            <h2 className="relative z-10 font-display text-4xl sm:text-5xl text-[#ffe9e6] tracking-wide text-center">
              {hud.denisForm === 'monster' ? 'Конец смены' : 'Пойман'}
            </h2>
          </div>
          <p
            className="text-sm sm:text-base text-white text-center max-w-md mb-5"
            style={{ color: '#f4ebe9' }}
          >
            {hud.denisForm === 'monster'
              ? '«Теперь ты останешься здесь навсегда, Саня.»'
              : '«С этого завода живым никто не уходит.»'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#c7b3b0] mb-6">
            <span>Время {formatTime(hud.elapsedSeconds)}</span>
            <span aria-hidden="true">·</span>
            <span>Предохранители {hud.fusesCollected}/{hud.fusesTotal}</span>
            <span aria-hidden="true">·</span>
            <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full">
            {hud.checkpointAvailable && (
              <PsxMenuButton
                skin={uiSkin}
                primary
                className="sm:w-auto sm:min-w-[190px] justify-center"
                onClick={onRestartCheckpoint}
              >
                С контрольной точки
              </PsxMenuButton>
            )}
            <PsxMenuButton
              skin={uiSkin}
              danger={!hud.checkpointAvailable}
              className="sm:w-auto sm:min-w-[160px] justify-center"
              onClick={() => onStartGame(false)}
            >
              Начать сначала
            </PsxMenuButton>
            <PsxMenuButton
              skin={uiSkin}
              className="sm:w-auto sm:min-w-[120px] justify-center"
              onClick={onReturnToMenu}
            >
              В меню
            </PsxMenuButton>
          </div>
        </div>
      </div>
    );
  }

  // 4-ending finale + rolling Russian credits
  if (hud.phase === 'escaped') {
    const endingId = hud.endingId ?? (hud.secretEnding ? 'secret_sector0' : 'shaft_descent');
    const meta = ENDING_META[endingId];
    const isSecret = endingId === 'secret_sector0';
    const isGate = endingId === 'gate_escape';
    const isOverload = endingId === 'overload_heroic';
    const accent = meta.accentHex;

    return (
      <div
        className="pointer-events-auto fixed inset-0 z-30 flex flex-col justify-between overflow-hidden"
        style={{ background: meta.bgGradient }}
      >
        <style>{`
          @keyframes factoryCreditsRoll {
            0% { transform: translateY(42vh); }
            100% { transform: translateY(-100%); }
          }
          @keyframes factoryArcPulse {
            0%, 100% { opacity: 0.14; transform: scale(0.96); }
            45% { opacity: 0.48; transform: scale(1.04); }
            52% { opacity: 0.18; transform: scale(0.98); }
          }
          @keyframes factoryScanMove {
            0% { transform: translateY(-100%); }
            100% { transform: translateY(100vh); }
          }
          @keyframes factoryDawnDrift {
            0%, 100% { opacity: 0.65; transform: translateX(-3%) scale(1.0); }
            50% { opacity: 1; transform: translateX(3%) scale(1.06); }
          }
          @keyframes factoryDepthDrop {
            0% { transform: translateY(0%); }
            100% { transform: translateY(-28%); }
          }
          .factory-credits-track {
            animation: factoryCreditsRoll 28s linear forwards;
          }
          .ending-arc-pulse {
            animation: factoryArcPulse 2.1s ease-in-out infinite;
          }
          .ending-scan-beam {
            animation: factoryScanMove 5.8s linear infinite;
          }
          .ending-dawn-rays {
            animation: factoryDawnDrift 8s ease-in-out infinite;
          }
          .ending-depth-drop {
            animation: factoryDepthDrop 12s linear infinite;
          }
        `}</style>

        {/* Distinct ending atmospheric backdrop motif (visual only — zero voiceover!) */}
        {isGate && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 ending-dawn-rays"
            style={{
              background:
                'radial-gradient(ellipse 80% 48% at 50% 106%, rgba(111,227,156,0.28) 0%, rgba(111,227,156,0) 70%), repeating-linear-gradient(108deg, transparent 0px, transparent 34px, rgba(160,235,190,0.06) 36px)',
            }}
          />
        )}
        {isSecret && (
          <>
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 crt-scanlines opacity-35" />
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 top-0 h-24 z-0 ending-scan-beam"
              style={{
                background:
                  'linear-gradient(to bottom, transparent 0%, rgba(104,184,201,0.22) 50%, transparent 100%)',
              }}
            />
          </>
        )}
        {isOverload && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 ending-arc-pulse"
            style={{
              background:
                'radial-gradient(circle at 50% 58%, rgba(240,162,58,0.46) 0%, rgba(212,73,59,0.24) 34%, transparent 68%)',
            }}
          />
        )}
        {!isGate && !isSecret && !isOverload && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 flex items-center justify-between px-4 sm:px-10 opacity-35 font-mono-num text-[10px] text-[#d4493b]"
          >
            <div className="flex flex-col gap-6 ending-depth-drop">
              <span>−12 м</span>
              <span>−24 м</span>
              <span>−36 м</span>
              <span>−48 м</span>
              <span>−60 м</span>
              <span>−72 м</span>
            </div>
            <div className="flex flex-col gap-6 items-end ending-depth-drop">
              <span>ШАХТА −2</span>
              <span>ОЗОН 4°C</span>
              <span>СВЯЗЬ НЕТ</span>
              <span>ГЛУБИНА</span>
              <span>СМЕНА 13</span>
              <span>ДНО</span>
            </div>
          </div>
        )}

        <div
          className="relative z-20 flex items-center justify-between px-6 sm:px-12 pt-6 pb-4 text-xs text-[#8f969c]"
          style={{
            background: 'linear-gradient(to bottom, rgba(3,3,4,0.96) 0%, rgba(3,3,4,0) 100%)',
          }}
        >
          <span>{meta.location}</span>
          <span style={{ color: accent }}>
            {meta.label}
          </span>
        </div>

        <div className="relative flex-1 overflow-hidden flex justify-center px-6">
          <div className="factory-credits-track flex flex-col items-center text-center gap-10 max-w-xl pb-24">
            <div className="flex flex-col items-center gap-4">
              {meta.badgeText && (
                <span
                  className="text-[11px] font-mono-num uppercase tracking-[0.22em] border px-3 py-1 bg-black/50"
                  style={{ color: accent, borderColor: `${accent}73` }}
                >
                  {meta.badgeText}
                </span>
              )}
              <h2 className="font-display text-4xl sm:text-6xl text-[#e6ddd0] tracking-tight">
                {meta.title}
              </h2>
              <p className="text-sm sm:text-base text-[#cfc6ba] leading-relaxed">
                {meta.epilogue}
              </p>
            </div>

            <div className="flex flex-col gap-1 text-sm text-[#c49650]">
              <span className="font-display text-xl">Завод №13 — Последняя смена</span>
              <span className="text-xs text-[#8f969c]">
                {meta.footerSub} · {hud.endingsUnlocked ?? 1}/{hud.endingsTotal ?? 4}
              </span>
            </div>

            <div className="flex flex-col gap-6 text-sm text-[#ddd5c9]">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Действующие лица</span>
                <span>Саня — слесарь ночной смены</span>
                <span>Денчик — бригадир / угроза цехов</span>
                <span>{isSecret ? 'Инженер Вересаев — хранитель Сектора-0' : 'Завод №13 — закрытый объект'}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Пройденные сектора</span>
                <span>Главный цех · Котельная · РМЦ · Насосная</span>
                <span>Подстанция · Склад металла</span>
                <span>Узел КИПиА (изолятор давления)</span>
                {isSecret && <span className="text-[#68b8c9]">Сектор-0 · Секретный архив</span>}
                <span>Слесарный · Токарный · Прессовый зал</span>
                <span style={{ color: accent }}>
                  {isGate
                    ? 'Южные ворота · Проходная'
                    : isOverload
                    ? 'Пресс ЭП-13 · Перегрузка ядра'
                    : 'Шахта −2 · Глубина'}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#8f969c]">Атмосфера и звук</span>
                <span>Процедурный промышленный звук Web Audio</span>
                <span>Шесть архивных кассет и схема на телефоне</span>
              </div>

              <div className="flex flex-col gap-1 pt-2">
                <span>Спасибо за прохождение ночной смены.</span>
                <span className="text-[#8f969c]">{meta.endingTag}</span>
              </div>
            </div>

            <div
              className="pt-4 font-display text-2xl sm:text-3xl tracking-wide"
              style={{ color: accent }}
            >
              {meta.finaleText}
            </div>
          </div>
        </div>

        <div
          className="relative z-20 flex flex-col items-center gap-4 px-6 pb-8 pt-8"
          style={{
            background: 'linear-gradient(to top, rgba(3,3,4,0.98) 45%, rgba(3,3,4,0) 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#b8afa5]">
            <span>Время {formatTime(hud.elapsedSeconds, Boolean(hud.challenges?.speedrun))}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#c49650]">
              Концовки {hud.endingsUnlocked ?? 1}/{hud.endingsTotal ?? 4}
            </span>
            <span aria-hidden="true">·</span>
            <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
            <span aria-hidden="true">·</span>
            <span>Записки {hud.notesRead}/{hud.notesTotal}</span>
            {hud.bestTimeSeconds !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#c49650]">Рекорд {formatTime(hud.bestTimeSeconds, Boolean(hud.challenges?.speedrun))}</span>
              </>
            )}
          </div>
          {hud.shiftBadges.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
              {hud.shiftBadges.map((b) => (
                <div
                  key={b.id}
                  title={b.detail}
                  className="px-3 py-1 text-[11px] border border-[#c49650]/45 bg-[#120e0b]/85 text-[#e6ddd0] tracking-wide"
                >
                  <span className="text-[#c49650] mr-1.5">★</span>
                  {b.title}
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={() => onStartGame(false)}
              className="px-6 py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer"
            >
              Сыграть снова
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="px-5 py-2.5 text-sm text-[#e6ddd0] border border-[#e6ddd0]/25 hover:border-[#c49650] transition-colors cursor-pointer"
            >
              В меню
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
