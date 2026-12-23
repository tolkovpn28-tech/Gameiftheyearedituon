import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, ENDING_META } from '../game/constants';
import { KeyPrompt, WasdPrompt } from './KeyPrompt';
import type { GameDifficulty, GameHudState, GameSettings, GraphicsQuality, VisualStyle } from '../game/types';

const VISUAL_STYLE_META: Record<VisualStyle, { label: string; desc: string }> = {
  clean: {
    label: 'Чистая',
    desc: 'Обычный чёткий рендер без стилизации и дополнительных фильтров.',
  },
  bodycam: {
    label: 'Бодикам',
    desc: 'Гуще туман, приглушённый грязный цветокор, зерно, пыль на линзе и лёгкая хроматика.',
  },
  retro_ps1: {
    label: 'VHS / PS1',
    desc: 'Плотный мрак, пиксельный рендер, дизеринг цвета, строки развёртки и жёсткий контраст.',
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
  onUpdateSettings: (next: GameSettings) => void;
  onUiSound?: (kind: 'click' | 'toggle_on' | 'toggle_off' | 'tab' | 'tick') => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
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
  onUpdateSettings,
  onUiSound,
}: GameScreensProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('game');
  const [savedToast, setSavedToast] = useState(false);
  const saveToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveToastTimerRef.current !== null) {
        window.clearTimeout(saveToastTimerRef.current);
      }
    };
  }, []);

  // Ensure settings overlay closes cleanly when resuming or starting gameplay
  useEffect(() => {
    if (hud.phase !== 'menu' && hud.phase !== 'paused') {
      setShowSettings(false);
    }
  }, [hud.phase]);

  // Allow Escape to close Settings modal instead of leaving it stuck open
  useEffect(() => {
    if (!showSettings) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onUiSound?.('click');
        setShowSettings(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showSettings, onUiSound]);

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
        className="flex flex-col w-full max-w-lg max-h-[84vh] border border-[#e6ddd0]/15 shadow-2xl"
        style={{ backgroundColor: 'rgba(11, 14, 17, 0.96)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-[#e6ddd0]/12 shrink-0">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl text-[#e6ddd0]">Настройки</h2>
            <span className="text-[11px] font-mono-num text-[#8f969c] hidden sm:inline">
              {diffInfo.label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              setShowSettings(false);
            }}
            className="text-xs text-[#c49650] hover:text-[#e6ddd0] cursor-pointer whitespace-nowrap shrink-0"
          >
            Готово
          </button>
        </div>

        {/* Tab strip */}
        <div role="tablist" aria-label="Разделы настроек" className="grid grid-cols-4 border-b border-[#e6ddd0]/10 px-2 shrink-0">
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
                    ? 'border-[#c49650] text-[#e6ddd0]'
                    : 'border-transparent text-[#8f969c] hover:text-[#c7cbcf]'
                }`}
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
                    <span>Радар МД-13</span>
                    <KeyPrompt glyph="r" size={16} color="#69b88a" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Цель: Денис</span>
                    <KeyPrompt glyph="t" size={16} color="#d4493b" />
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
                  'Сигнал радара МД-13',
                  'Звуковой пинг при сканировании',
                  settings.radarPingEnabled,
                  () => onUpdateSettings({ ...settings, radarPingEnabled: !settings.radarPingEnabled }),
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

  // Main menu: clean asymmetric Soviet-industrial editorial composition over live 3D scene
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
            'linear-gradient(100deg, rgba(6,8,10,0.92) 0%, rgba(7,9,11,0.74) 40%, rgba(7,9,11,0.18) 72%, rgba(5,6,8,0.14) 100%)',
        }}
      >
        {/* Subtle diegetic camcorder corner brackets framing the live 3D foundry */}
        <div className="pointer-events-none fixed inset-5 sm:inset-8 z-0 opacity-35">
          <div className="absolute top-0 left-0 w-5 h-5 border-t border-l border-[#e6ddd0]/60" />
          <div className="absolute top-0 right-0 w-5 h-5 border-t border-r border-[#e6ddd0]/60" />
          <div className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-[#e6ddd0]/60" />
          <div className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-[#e6ddd0]/60" />
        </div>

        {showSettings ? (
          <div className="relative z-10 w-full flex items-center justify-center my-auto">
            {renderSettingsPanel()}
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-between min-h-[min(100%,340px)] h-full max-h-[540px] w-full max-w-xl py-2 sm:py-4 my-auto">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8f969c]">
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

            <div className="flex flex-col gap-4 my-auto">
              <div className="flex flex-col gap-1">
                <h1
                  className="font-display leading-[0.95] text-[#e6ddd0] tracking-tight"
                  style={{
                    fontSize: 'clamp(2.5rem, min(7vw, 12vh), 5.25rem)',
                    textWrap: 'balance',
                  }}
                >
                  Завод №13
                </h1>
                <p className="font-display text-lg sm:text-2xl text-[#c49650] tracking-wide">
                  Денис: Последняя смена
                </p>
                <div className="w-16 h-[1px] bg-[#c49650]/65 mt-2" />
              </div>

              <p className="text-sm sm:text-[15px] text-[#aeb4b9] leading-relaxed max-w-md">
                Связь с ночной бригадой оборвалась. Проходная заперта изнутри,
                под цехами тянет гарью и озоном — дойди до конца смены и узнай,
                что скрывает Шахта −2.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {hud.hasSave && (
                  <button
                    type="button"
                    onClick={onContinueSaved}
                    className="px-7 py-3 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Продолжить смену
                  </button>
                )}
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onStartGame(true)}
                  className={
                    hud.hasSave
                      ? 'px-5 py-3 text-sm font-medium text-[#e6ddd0] border border-[#e6ddd0]/25 hover:border-[#c49650] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                      : 'px-7 py-3 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                  }
                >
                  {hud.hasSave ? 'Новая смена' : 'Начать смену'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUiSound?.('click');
                    setShowSettings(true);
                  }}
                  className="px-3 py-3 text-sm text-[#a6adb3] hover:text-[#e6ddd0] border-b border-transparent hover:border-[#c49650] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Настройки
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-[#8f969c] border-t border-[#e6ddd0]/12">
              <span className="font-mono-num">Записки {hud.notesRead}/{hud.notesTotal}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#c49650]">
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
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">Примерное время: 30–35 минут</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Pause menu
  if (hud.phase === 'paused') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
        {showSettings ? (
          renderSettingsPanel()
        ) : (
          <div
            className="flex flex-col items-stretch gap-2.5 sm:gap-3 w-full max-w-sm max-h-[92vh] overflow-y-auto p-5 sm:p-8 border border-[#e6ddd0]/18 shadow-2xl"
            style={{ backgroundColor: 'rgba(11, 14, 17, 0.94)' }}
          >
            <div className="pb-4 mb-1 border-b border-[#e6ddd0]/12">
              <h2 className="font-display text-3xl text-[#e6ddd0]">Пауза</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8f969c] mt-1">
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
                      : 'text-[#c7cbcf]'
                  }
                >
                  {DIFFICULTY_META[settings.difficulty]?.label ?? 'Стандарт'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onResume}
              className="py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer"
            >
              Продолжить
            </button>
            <button
              type="button"
              onClick={handleSaveClick}
              className="py-2.5 text-sm text-[#e6ddd0] border border-[#e6ddd0]/20 hover:border-[#69b88a] transition-colors cursor-pointer"
            >
              {savedToast ? 'Смена сохранена' : 'Сохранить смену'}
            </button>
            {hud.checkpointAvailable && (
              <button
                type="button"
                onClick={onRestartCheckpoint}
                className="py-2.5 text-sm text-[#e6ddd0] border border-[#e6ddd0]/20 hover:border-[#c49650] transition-colors cursor-pointer"
              >
                К контрольной точке
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onUiSound?.('click');
                setShowSettings(true);
              }}
              className="py-2.5 text-sm text-[#c7cbcf] hover:text-white border border-transparent hover:border-[#e6ddd0]/15 transition-colors cursor-pointer"
            >
              Настройки
            </button>
            <button
              type="button"
              onClick={() => onStartGame(false)}
              className="py-2.5 text-sm text-[#c7cbcf] hover:text-white transition-colors cursor-pointer"
            >
              Начать сначала
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="py-2 text-xs text-[#8f969c] hover:text-[#e6ddd0] border-t border-[#e6ddd0]/10 pt-3 mt-1 transition-colors cursor-pointer"
            >
              В главное меню
            </button>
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

  // Caught screen with checkpoint respawn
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
        <h2 className="font-display text-5xl sm:text-6xl text-[#d4493b] tracking-tight mb-3">
          {hud.denisForm === 'monster' ? 'Конец смены' : 'Пойман'}
        </h2>
        <p
          className="text-sm sm:text-base text-white text-center max-w-md mb-6"
          style={{ color: '#ffffff' }}
        >
          {hud.denisForm === 'monster'
            ? '«Теперь ты останешься здесь навсегда, Саня.»'
            : '«С этого завода живым никто не уходит.»'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono-num text-[#b8aca8] mb-7">
          <span>Время {formatTime(hud.elapsedSeconds)}</span>
          <span aria-hidden="true">·</span>
          <span>Предохранители {hud.fusesCollected}/{hud.fusesTotal}</span>
          <span aria-hidden="true">·</span>
          <span>Кассеты {hud.tapesPlayed}/{hud.tapesTotal}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {hud.checkpointAvailable && (
            <button
              type="button"
              onClick={onRestartCheckpoint}
              className="px-6 py-2.5 text-sm font-semibold bg-[#e6ddd0] text-[#090b0d] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              С контрольной точки
            </button>
          )}
          <button
            type="button"
            onClick={() => onStartGame(false)}
            className={`px-6 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hud.checkpointAvailable
                ? 'border border-[#e6ddd0]/25 text-[#e6ddd0] hover:border-[#c49650]'
                : 'bg-[#b83228] text-[#e6ddd0] hover:bg-[#cc3a2f]'
            }`}
          >
            Начать сначала
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="px-5 py-2.5 text-sm text-[#a6adb3] hover:text-[#e6ddd0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            В меню
          </button>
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
          .factory-credits-track {
            animation: factoryCreditsRoll 28s linear forwards;
          }
        `}</style>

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
                <span>Шесть архивных кассет и радиолокатор МД-13</span>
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
            <span>Время {formatTime(hud.elapsedSeconds)}</span>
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
                <span className="text-[#c49650]">Рекорд {formatTime(hud.bestTimeSeconds)}</span>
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
