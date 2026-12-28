import type { CSSProperties } from 'react';
import { assetUrl } from '../game/assetUrl';

export type PromptGlyph =
  | 'w'
  | 'a'
  | 's'
  | 'd'
  | 'e'
  | 'e_solid'
  | 'f'
  | 'q'
  | 'r'
  | 't'
  | 'g'
  | 'c'
  | 'p'
  | 'shift'
  | 'shift_label'
  | 'space'
  | 'esc'
  | 'enter'
  | 'tab'
  | 'mouse_move'
  | 'mouse_left'
  | 'mouse_right'
  | 'touch_tap'
  | 'touch_swipe'
  | 'touch_hold'
  | 'battery_full'
  | 'battery_half'
  | 'battery_empty'
  | 'arrows'
  | 'target'
  | 'cross';

const GLYPH_FILES: Record<PromptGlyph, string> = {
  w: 'key_w.svg',
  a: 'key_a.svg',
  s: 'key_s.svg',
  d: 'key_d.svg',
  e: 'key_e.svg',
  e_solid: 'key_e_solid.svg',
  f: 'key_f.svg',
  q: 'key_q.svg',
  r: 'key_r.svg',
  t: 'key_t.svg',
  g: 'key_g.svg',
  c: 'key_c.svg',
  p: 'key_p.svg',
  shift: 'key_shift.svg',
  shift_label: 'key_shift_label.svg',
  space: 'key_space.svg',
  esc: 'key_esc.svg',
  enter: 'key_enter.svg',
  tab: 'key_tab.svg',
  mouse_move: 'mouse_move.svg',
  mouse_left: 'mouse_left.svg',
  mouse_right: 'mouse_right.svg',
  touch_tap: 'touch_tap.svg',
  touch_swipe: 'touch_swipe.svg',
  touch_hold: 'touch_hold.svg',
  battery_full: 'icon_battery_full.svg',
  battery_half: 'icon_battery_half.svg',
  battery_empty: 'icon_battery_empty.svg',
  arrows: 'flair_arrows_all.svg',
  target: 'flair_target.svg',
  cross: 'flair_cross.svg',
};

interface KeyPromptProps {
  glyph: PromptGlyph;
  size?: number;
  width?: number;
  color?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders crisp CC0 Kenney Input Prompt SVGs using CSS mask-image so glyphs
 * inherit exact Soviet-industrial palette colors (ivory, brass, sage, danger)
 * with zero blur across desktop and high-DPI mobile displays.
 */
export function KeyPrompt({
  glyph,
  size = 18,
  width,
  color = 'currentColor',
  label,
  className = '',
  style,
}: KeyPromptProps) {
  const url = assetUrl(`assets/ui/prompts/${GLYPH_FILES[glyph]}`);
  const isWide = glyph === 'space' || glyph === 'shift' || glyph === 'shift_label' || glyph === 'esc' || glyph === 'tab';
  const w = width ?? (isWide ? Math.round(size * 1.25) : size);

  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 align-middle ${className}`}
      style={{
        width: `${w}px`,
        height: `${size}px`,
        backgroundColor: color,
        WebkitMaskImage: `url("${url}")`,
        maskImage: `url("${url}")`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        ...style,
      }}
    />
  );
}

/** Compact WASD movement cluster built from Kenney keycap glyphs. */
export function WasdPrompt({ size = 16, color = '#e6ddd0' }: { size?: number; color?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 align-middle" aria-label="WASD">
      <KeyPrompt glyph="w" size={size} color={color} />
      <KeyPrompt glyph="a" size={size} color={color} />
      <KeyPrompt glyph="s" size={size} color={color} />
      <KeyPrompt glyph="d" size={size} color={color} />
    </span>
  );
}

/**
 * Splits a raw engine prompt like "[E] Взять предохранитель К-1" into its
 * keycap glyph and clean human label.
 */
export function parseInteractionPrompt(raw: string): { glyph: PromptGlyph | null; text: string } {
  const trimmed = raw.trim();
  const match = /^\[([A-Za-zА-Яа-я]+)\]\s*(.*)$/.exec(trimmed);
  if (!match) return { glyph: null, text: trimmed };
  const key = match[1].toLowerCase();
  const text = match[2] || trimmed;
  if (key === 'e' || key === 'е') return { glyph: 'e_solid', text };
  if (key === 'f') return { glyph: 'f', text };
  if (key === 'q') return { glyph: 'q', text };
  if (key === 'r') return { glyph: 'r', text };
  if (key === 't') return { glyph: 't', text };
  if (key === 'g') return { glyph: 'g', text };
  if (key === 'c') return { glyph: 'c', text };
  if (key === 'space' || key === 'пробел') return { glyph: 'space', text };
  if (key === 'shift') return { glyph: 'shift', text };
  if (key === 'esc') return { glyph: 'esc', text };
  return { glyph: null, text: trimmed };
}
