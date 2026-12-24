import { useEffect } from 'react';
import { Delete, LockKeyholeOpen, ShieldAlert, X } from 'lucide-react';

interface KeypadOverlayProps {
  input: string;
  pinDigitsFound: Array<string | null>;
  error: boolean;
  success: boolean;
  onDigit: (digit: string) => void;
  onClear: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'] as const;

export function KeypadOverlay({
  input,
  pinDigitsFound,
  error,
  success,
  onDigit,
  onClear,
  onSubmit,
  onClose,
}: KeypadOverlayProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (success) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        onDigit(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        onClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDigit, onClear, onSubmit, onClose, success]);

  const padded = [0, 1, 2, 3].map((i) => input[i] ?? '·');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Кодовый замок КП-13"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[330px] [@media(max-height:520px)]:max-w-[540px] max-h-[94dvh] overflow-y-auto border p-5 [@media(max-height:520px)]:p-3.5 shadow-2xl transition-transform ${
          error ? 'border-[#d4493b] translate-x-0.5' : success ? 'border-[#6fe39c]' : 'border-[#c49650]/45'
        }`}
        style={{ backgroundColor: 'rgba(13, 16, 19, 0.97)' }}
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-3 mb-4 [@media(max-height:520px)]:pb-2 [@media(max-height:520px)]:mb-3">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono-num tracking-[0.18em] text-[#c49650]">
              ТЕРМИНАЛ «КП-13»
            </span>
            <h2 className="font-display text-lg [@media(max-height:520px)]:text-base tracking-wider text-[#ece4d8]">
              ГРУЗОВОЙ ЛИФТ №13
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть терминал"
            className="p-1.5 text-[#8f969c] hover:text-white border border-white/10 hover:border-white/30 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col [@media(max-height:520px)]:grid [@media(max-height:520px)]:grid-cols-[minmax(0,1fr)_minmax(0,220px)] [@media(max-height:520px)]:gap-4 [@media(max-height:520px)]:items-center">
          <div className="flex flex-col">
            {/* LCD display */}
            <div
              className={`flex flex-col items-center justify-center border py-4 [@media(max-height:520px)]:py-3 mb-3 font-mono-num ${
                error
                  ? 'border-[#d4493b]/80 bg-[#240a08] text-[#ff7f74]'
                  : success
                  ? 'border-[#6fe39c]/80 bg-[#082014] text-[#8dffbd]'
                  : 'border-[#c49650]/35 bg-[#08120e] text-[#ffd484]'
              }`}
            >
              <div className="flex items-center gap-4 text-3xl font-bold tracking-[0.25em] pl-[0.25em]">
                {padded.map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[10px] tracking-[0.14em] uppercase">
                {error ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>ОТКАЗ · НЕВЕРНЫЙ КОД</span>
                  </>
                ) : success ? (
                  <>
                    <LockKeyholeOpen className="w-3.5 h-3.5" />
                    <span>ДОСТУП ОТКРЫТ</span>
                  </>
                ) : (
                  <span className="text-[#8f969c]">ВВЕДИТЕ 4-ЗНАЧНЫЙ ШИФР</span>
                )}
              </div>
            </div>

            {/* Discovered clues sticky note strip */}
            <div className="flex items-center justify-between text-[11px] font-mono-num text-[#b7afa0] bg-[#1a1814] border border-white/10 px-3 py-1.5 mb-4 [@media(max-height:520px)]:mb-0">
              <span className="text-[#8f969c]">НАЙДЕНО:</span>
              <span className="tracking-[0.22em] text-[#e6c27a]">
                {pinDigitsFound.map((d) => (d === null ? '_' : d)).join(' ')}
              </span>
            </div>
          </div>

          {/* Tactile 3x4 keypad grid */}
          <div className="grid grid-cols-3 gap-2 [@media(max-height:520px)]:gap-1.5">
            {KEYS.map((k) => {
              const isClear = k === 'C';
              const isOk = k === 'OK';
              return (
                <button
                  key={k}
                  type="button"
                  disabled={success}
                  aria-label={isClear ? 'Стереть последнюю цифру' : isOk ? 'Подтвердить код' : `Цифра ${k}`}
                  onClick={() => {
                    if (success) return;
                    if (isClear) onClear();
                    else if (isOk) onSubmit();
                    else onDigit(k);
                  }}
                  className={`h-12 [@media(max-height:520px)]:h-10 flex items-center justify-center font-mono-num text-lg [@media(max-height:520px)]:text-base font-semibold border transition-colors cursor-pointer select-none active:scale-95 disabled:opacity-60 disabled:cursor-default ${
                    isOk
                      ? 'border-[#69b88a]/70 bg-[#143020] text-[#9df5c2] hover:bg-[#1e462f]'
                      : isClear
                      ? 'border-[#d4493b]/55 bg-[#29100e] text-[#ffaaa2] hover:bg-[#3a1714]'
                      : 'border-white/15 bg-[#1b2025] text-[#ece4d8] hover:border-[#c49650]/70 hover:bg-[#242b31]'
                  }`}
                >
                  {isClear ? <Delete className="w-4 h-4" /> : k}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-3 [@media(max-height:520px)]:hidden text-center text-[10px] font-mono-num text-[#747b82]">
          Клавиатура: 0–9 · Backspace · Enter · Esc
        </p>
      </div>
    </div>
  );
}
