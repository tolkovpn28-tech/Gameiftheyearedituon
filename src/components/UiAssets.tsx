import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from 'react';
import { assetUrl } from '../game/assetUrl';

export const UI_ASSETS = {
  // Olive-beige CRT monitors (green phosphor)
  crtRadar: assetUrl('assets/aistudio/screen__1__d80bd3b5.png'),
  crtLayoutGrid: assetUrl('assets/aistudio/screen__2__8767940c.png'),
  crtGridHorizon: assetUrl('assets/aistudio/screen__3__63f229af.png'),
  crtLoadingBar: assetUrl('assets/aistudio/screen__4__17ba9cec.png'),

  // Dark steel CRT monitors (amber phosphor)
  crtAmberBrackets: assetUrl('assets/aistudio/screen__5__d1095be8.png'),
  crtAmberWave: assetUrl('assets/aistudio/screen__6__5fa7f910.png'),
  crtAmberDashboard: assetUrl('assets/aistudio/screen__7__f1750238.png'),
  crtAmberDossier: assetUrl('assets/aistudio/screen__8__43c94c46.png'),

  // Blank PSX horror grunge panel backdrops (no baked English text)
  skinMaroon: assetUrl('assets/aistudio/Skin01-Cropped_Text-Block_83bc7073.png'),
  skinConcrete: assetUrl('assets/aistudio/Skin02-Cropped_Text-Block_d1949045.png'),
  skinRust: assetUrl('assets/aistudio/Skin03-Cropped_Text-Block_4be8d016.png'),
  skinSlate: assetUrl('assets/aistudio/Skin04-Cropped_Text-Block_9d89dc3c.png'),
  skinSteel: assetUrl('assets/aistudio/Skin05-Cropped_Text-Block_1834f2c4.png'),
  skinOlive: assetUrl('assets/aistudio/Skin06-Cropped_Text-Block_ccf3442d.png'),
  skinPhosphor: assetUrl('assets/aistudio/Skin07-Cropped_Text-Block_0575152f.png'),
  skinBlood: assetUrl('assets/aistudio/Skin08-Cropped_Text-Block_07219e74.png'),
  skinTeal: assetUrl('assets/aistudio/Skin09-Cropped_Text-Block_c98e0f3d.png'),

  // Repeating industrial surface textures
  deckPlate: assetUrl('assets/aistudio/deck_plate_f2bef32a.png'),
  ventGrating: assetUrl('assets/aistudio/vent_grating_1b2cb490.png'),
  paddedWall: assetUrl('assets/aistudio/padded_wall_7f609a38.png'),

  // Weathered pixel hazard plates & industrial controls
  signRadiation: assetUrl('assets/aistudio/board__1__56ae416d.png'),
  signBiohazard: assetUrl('assets/aistudio/board__2__f5bab553.png'),
  signVoltage: assetUrl('assets/aistudio/board__3__d5459de8.png'),
  signSkull: assetUrl('assets/aistudio/board__4__c5a7dcdc.png'),
  signExit: assetUrl('assets/aistudio/board__5__d684f405.png'),
  signHazard: assetUrl('assets/aistudio/board__6__136531e1.png'),
  keypadSprite: assetUrl('assets/aistudio/misc__1__effee78d.png'),
  cardReader: assetUrl('assets/aistudio/misc__2__deaf8a8f.png'),
  emergButton: assetUrl('assets/aistudio/misc__3__0e343c16.png'),
  toggleBank: assetUrl('assets/aistudio/misc__4__f8d07871.png'),
  dialA: assetUrl('assets/aistudio/misc__5__61590585.png'),
  dialB: assetUrl('assets/aistudio/misc__6__4858caa5.png'),
  factoryKeyart: assetUrl('assets/aistudio/factory_keyart.jpg'),
  pauseText: assetUrl('assets/aistudio/Cropped_Pause-Text_babea5c4.png'),
} as const;

export type UiSkinId = 'steel' | 'rust' | 'phosphor' | 'blood' | 'teal';

export interface UiSkinMeta {
  id: UiSkinId;
  label: string;
  banner: string;
  accent: string;
  accentSoft: string;
  border: string;
  glow: string;
  buttonBg: string;
}

export const UI_SKINS: Record<UiSkinId, UiSkinMeta> = {
  steel: {
    id: 'steel',
    label: 'Сталь',
    banner: UI_ASSETS.skinSteel,
    accent: '#c49650',
    accentSoft: 'rgba(196, 150, 80, 0.16)',
    border: 'rgba(176, 198, 214, 0.24)',
    glow: 'rgba(130, 168, 196, 0.18)',
    buttonBg: 'rgba(13, 19, 25, 0.88)',
  },
  rust: {
    id: 'rust',
    label: 'Ржавчина',
    banner: UI_ASSETS.skinRust,
    accent: '#e09b52',
    accentSoft: 'rgba(224, 155, 82, 0.18)',
    border: 'rgba(218, 146, 86, 0.30)',
    glow: 'rgba(204, 118, 52, 0.22)',
    buttonBg: 'rgba(22, 13, 8, 0.90)',
  },
  phosphor: {
    id: 'phosphor',
    label: 'Фосфор',
    banner: UI_ASSETS.skinPhosphor,
    accent: '#69b88a',
    accentSoft: 'rgba(105, 184, 138, 0.16)',
    border: 'rgba(105, 184, 138, 0.28)',
    glow: 'rgba(72, 186, 98, 0.18)',
    buttonBg: 'rgba(9, 17, 11, 0.90)',
  },
  blood: {
    id: 'blood',
    label: 'Авария',
    banner: UI_ASSETS.skinBlood,
    accent: '#d4493b',
    accentSoft: 'rgba(212, 73, 59, 0.18)',
    border: 'rgba(206, 90, 74, 0.30)',
    glow: 'rgba(196, 52, 38, 0.20)',
    buttonBg: 'rgba(22, 10, 8, 0.90)',
  },
  teal: {
    id: 'teal',
    label: 'Цех',
    banner: UI_ASSETS.skinTeal,
    accent: '#68b8c9',
    accentSoft: 'rgba(104, 184, 201, 0.16)',
    border: 'rgba(104, 184, 201, 0.28)',
    glow: 'rgba(62, 158, 180, 0.20)',
    buttonBg: 'rgba(8, 19, 24, 0.90)',
  },
};

export const UI_SKIN_ORDER: UiSkinId[] = ['steel', 'rust', 'phosphor', 'blood', 'teal'];

const UI_SKIN_STORAGE_KEY = 'factory13_ui_skin_v1';

export function useUiSkin(): [UiSkinId, (next: UiSkinId) => void] {
  const [skin, setSkinState] = useState<UiSkinId>(() => {
    try {
      const saved = localStorage.getItem(UI_SKIN_STORAGE_KEY);
      if (saved && saved in UI_SKINS) {
        return saved as UiSkinId;
      }
    } catch {
      // Ignore storage errors
    }
    return 'steel';
  });

  const setSkin = (next: UiSkinId) => {
    setSkinState(next);
    try {
      localStorage.setItem(UI_SKIN_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === UI_SKIN_STORAGE_KEY && e.newValue && e.newValue in UI_SKINS) {
        setSkinState(e.newValue as UiSkinId);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return [skin, setSkin];
}

interface PsxMenuButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  skin: UiSkinMeta;
  primary?: boolean;
  danger?: boolean;
  children: ReactNode;
}

/**
 * Industrial PSX-style menu button backed by the active SkinXX grunge banner.
 * Hover/focus reveals a crisp `>>` chevron matching the uploaded horror menu kit.
 */
export function PsxMenuButton({
  skin,
  primary = false,
  danger = false,
  className = '',
  children,
  ...rest
}: PsxMenuButtonProps) {
  const banner = danger ? UI_ASSETS.skinBlood : skin.banner;
  const accent = danger ? '#d4493b' : skin.accent;
  const borderColor = danger
    ? 'rgba(212, 73, 59, 0.50)'
    : primary
    ? `${accent}`
    : skin.border;

  return (
    <button
      type="button"
      {...rest}
      className={`psx-btn group relative flex items-center justify-between gap-3 w-full px-4 py-2.5 text-left text-sm font-medium border overflow-hidden cursor-pointer whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed ${
        primary ? 'text-[#f4ede2] font-semibold' : 'text-[#dfd6c8] hover:text-white'
      } ${className}`}
      style={{
        borderColor,
        backgroundColor: danger ? 'rgba(26, 9, 8, 0.92)' : skin.buttonBg,
        boxShadow: primary
          ? `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 18px ${skin.glow}`
          : 'inset 0 1px 0 rgba(255,255,255,0.06)',
      }}
    >
      {/* Uploaded PSX grunge banner texture */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-150"
        style={{
          backgroundImage: `url("${banner}")`,
          opacity: primary ? 0.62 : 0.28,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
        style={{
          background: `linear-gradient(90deg, ${danger ? 'rgba(212,73,59,0.22)' : skin.accentSoft} 0%, transparent 78%)`,
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2 min-w-0 truncate">
        <span
          aria-hidden="true"
          className="font-mono-num text-xs transition-all duration-150 opacity-65 group-hover:opacity-100 group-hover:translate-x-0.5"
          style={{ color: accent }}
        >
          &gt;&gt;
        </span>
        <span className="truncate">{children}</span>
      </span>
      {/* Subtle PSX industrial corner rivets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 left-0.5 w-1.5 h-1.5 border-t border-l opacity-45 group-hover:opacity-90 transition-opacity"
        style={{ borderColor: accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-b border-r opacity-45 group-hover:opacity-90 transition-opacity"
        style={{ borderColor: accent }}
      />
    </button>
  );
}

interface PsxConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  skin: UiSkinMeta;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * In-page PSX-style confirmation modal (replaces native confirm dialogs).
 */
export function PsxConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Отмена',
  danger = false,
  skin,
  onConfirm,
  onCancel,
}: PsxConfirmDialogProps) {
  const banner = danger ? UI_ASSETS.skinBlood : skin.banner;
  const accent = danger ? '#d4493b' : skin.accent;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'rgba(9, 12, 15, 0.97)',
          borderColor: danger ? 'rgba(212, 73, 59, 0.48)' : skin.border,
        }}
      >
        <div
          className="relative px-5 py-3.5 border-b overflow-hidden"
          style={{ borderColor: danger ? 'rgba(212, 73, 59, 0.30)' : 'rgba(230,221,208,0.12)' }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url("${banner}")` }}
          />
          <div className="relative z-10 flex items-center gap-2.5">
            {danger && (
              <img
                src={UI_ASSETS.signVoltage}
                alt="Предупреждение"
                referrerPolicy="no-referrer"
                className="w-5 h-5 object-contain shrink-0"
              />
            )}
            <h3 className="font-display text-xl text-[#f0e8db] tracking-wide">{title}</h3>
          </div>
        </div>

        <div className="px-5 py-4 text-sm text-[#c7cbcf] leading-relaxed">
          {description}
        </div>

        <div className="px-5 pb-4 pt-1 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-[#b8c0c7] border border-[#e6ddd0]/18 hover:border-[#e6ddd0]/40 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold text-[#090b0d] hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: accent }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CrtLoadingMonitorProps {
  ready: boolean;
  progress: number;
  phaseText: string;
}

/**
 * Real uploaded CRT monitor bezel (`screen__4`) hosting a live segmented
 * Russian loading progress display aligned strictly inside the glass aperture.
 */
export function CrtLoadingMonitor({ ready, progress, phaseText }: CrtLoadingMonitorProps) {
  const [displayPct, setDisplayPct] = useState(() => Math.max(4, Math.min(100, Math.round(progress))));

  useEffect(() => {
    if (ready) {
      setDisplayPct(100);
      return;
    }
    const target = Math.max(4, Math.min(99, Math.round(progress)));
    setDisplayPct((prev) => (target > prev ? target : prev));
    // Gentle micro-advance while an async stage runs so the bar always feels alive
    const id = window.setInterval(() => {
      setDisplayPct((prev) => {
        const cap = Math.min(96, target + 10);
        return prev < cap ? prev + 1 : prev;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [ready, progress]);

  const totalSegments = 14;
  const pct = ready ? 100 : displayPct;
  const filledCount = ready ? totalSegments : Math.max(1, Math.round((pct / 100) * totalSegments));

  return (
    <div
      className="relative shrink-0 aspect-square select-none"
      style={{
        width: 'min(92vw, 88dvh, 520px)',
        containerType: 'inline-size',
      }}
    >
      {/* Uploaded olive-beige CRT monitor chassis (trimmed 550×550 centered square) */}
      <img
        src={UI_ASSETS.crtLoadingBar}
        alt="Терминал загрузки Завод №13"
        referrerPolicy="no-referrer"
        className="block w-full h-full pointer-events-none drop-shadow-[0_28px_60px_rgba(0,0,0,0.88)]"
      />

      {/* Inner curved CRT glass aperture: aligned to exact symmetrical bounds of trimmed screen__4__17ba9cec.png */}
      <div
        className="absolute flex flex-col items-center justify-between overflow-hidden crt-scanlines"
        style={{
          top: '11.1%',
          left: '7.8%',
          right: '7.8%',
          bottom: '17.5%',
          padding: '5.6% 6.5%',
          borderRadius: '5.5% / 7.5%',
          background:
            'radial-gradient(ellipse at 50% 42%, rgb(15, 42, 17) 0%, rgb(6, 19, 7) 72%, rgb(2, 8, 3) 100%)',
          boxShadow: 'inset 0 0 28px rgba(0, 0, 0, 0.92), inset 0 0 10px rgba(98, 224, 98, 0.14)',
        }}
      >
        {/* GPU-composited phosphor scan sweep (stays smooth even during WebGL shader compile) */}
        {!ready && (
          <div
            aria-hidden="true"
            className="crt-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-[28%]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(126,240,112,0) 0%, rgba(126,240,112,0.12) 50%, rgba(126,240,112,0) 100%)',
            }}
          />
        )}

        {/* Top CRT line */}
        <div
          className="relative z-10 w-full flex items-center justify-between gap-1.5 font-mono-num text-[#7fd97a]/80 tracking-[0.04em] whitespace-nowrap"
          style={{ fontSize: 'clamp(7px, 2.0cqw, 11px)' }}
        >
          <span>ТЕРМИНАЛ КИПиА-04</span>
          <span>24.10.2007 · 03:17</span>
        </div>

        {/* Center title + segmented phosphor progress bar */}
        <div
          className="relative z-10 w-full flex flex-col items-center my-auto"
          style={{ gap: 'clamp(8px, 3cqw, 16px)' }}
        >
          <div className="text-center">
            <h1
              className="font-display tracking-tight text-[#d8f6d2] leading-none"
              style={{
                fontSize: 'clamp(22px, 7.2cqw, 40px)',
                textShadow: '0 0 16px rgba(102, 232, 92, 0.45)',
              }}
            >
              Завод №13
            </h1>
            <p
              className="font-mono-num text-[#8be683]/85 tracking-[0.16em]"
              style={{
                fontSize: 'clamp(7.5px, 2.2cqw, 12px)',
                marginTop: 'clamp(3px, 1.1cqw, 6px)',
              }}
            >
              ДЕНИС: ПОСЛЕДНЯЯ СМЕНА
            </p>
          </div>

          <div
            className="relative w-full max-w-[84%] border border-[#74df6c]/75 overflow-hidden"
            style={{
              padding: 'clamp(3px, 1cqw, 6px)',
              backgroundColor: 'rgb(4, 15, 6)',
              boxShadow: '0 0 14px rgba(102, 232, 92, 0.25), inset 0 0 10px rgba(102, 232, 92, 0.12)',
            }}
          >
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${totalSegments}, minmax(0, 1fr))`,
                gap: 'clamp(2px, 0.7cqw, 4px)',
                height: 'clamp(11px, 3.6cqw, 20px)',
              }}
            >
              {Array.from({ length: totalSegments }).map((_, idx) => {
                const filled = idx < filledCount;
                return (
                  <div
                    key={idx}
                    className="h-full transition-colors duration-200"
                    style={{
                      backgroundColor: filled ? '#7ef070' : 'rgba(116, 223, 108, 0.12)',
                      boxShadow: filled ? '0 0 8px rgba(126, 240, 112, 0.65)' : 'none',
                    }}
                  />
                );
              })}
            </div>
            {!ready && (
              <div
                aria-hidden="true"
                className="crt-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-[36%]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(210,255,205,0.28) 50%, rgba(255,255,255,0) 100%)',
                }}
              />
            )}
          </div>

          <div
            className="w-full max-w-[84%] flex items-center justify-between gap-2 font-mono-num text-[#98ee8f]/90"
            style={{ fontSize: 'clamp(8px, 2.1cqw, 11px)' }}
          >
            <span className="truncate">{ready ? 'Готово к смене' : phaseText}</span>
            <span className="shrink-0">{pct}%</span>
          </div>
        </div>

        {/* Bottom CRT line */}
        <div
          className="relative z-10 w-full flex items-center justify-between gap-2 font-mono-num text-[#7fd97a]/55 whitespace-nowrap"
          style={{ fontSize: 'clamp(7px, 1.9cqw, 10px)' }}
        >
          <span>НОЧНАЯ СМЕНА</span>
          <span>КОРПУС 1–3</span>
        </div>
      </div>
    </div>
  );
}
