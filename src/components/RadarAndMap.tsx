import { useEffect, useRef } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { ZONE_COLORS } from '../game/constants';
import type { MapSnapshot, RadarBlip, ZoneId } from '../game/types';

export interface MapGridInfo {
  width: number;
  height: number;
  cellSize: number;
  walls: Uint8Array;
  zones: ZoneId[];
}

interface RadarAndMapProps {
  mode: 'radar' | 'map';
  expanded: boolean;
  blips: RadarBlip[];
  sweepAngle: number;
  dangerLevel: number;
  mapData: MapSnapshot | null;
  grid: MapGridInfo | null;
  onToggleMode: () => void;
  onToggleExpand: () => void;
}

function drawBlueprintMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mapData: MapSnapshot,
  grid: MapGridInfo,
  fullLabels: boolean,
) {
  ctx.fillStyle = '#07110d';
  ctx.fillRect(0, 0, w, h);

  const scaleX = w / (grid.width * grid.cellSize);
  const scaleY = h / (grid.height * grid.cellSize);
  const scale = Math.min(scaleX, scaleY) * 0.94;
  const offX = (w - grid.width * grid.cellSize * scale) * 0.5;
  const offY = (h - grid.height * grid.cellSize * scale) * 0.5;

  const toPx = (wx: number, wz: number) => ({
    x: offX + (wx + grid.cellSize * 0.5) * scale,
    y: offY + (wz + grid.cellSize * 0.5) * scale,
  });

  const cw = grid.cellSize * scale;

  // Color-coded rooms so layout is instantly readable
  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      const i = z * grid.width + x;
      if (grid.walls[i] === 0) {
        const zId = grid.zones[i] ?? 'corridor';
        const base = ZONE_COLORS[zId] ?? '#728c9c';
        ctx.fillStyle = `${base}33`;
        ctx.fillRect(offX + x * cw, offY + z * cw, cw + 0.6, cw + 0.6);
        ctx.strokeStyle = `${base}22`;
        ctx.lineWidth = 0.6;
        ctx.strokeRect(offX + x * cw, offY + z * cw, cw, cw);
      }
    }
  }

  // Bold wall outlines between floor and solid cells
  ctx.strokeStyle = 'rgba(220, 238, 226, 0.28)';
  ctx.lineWidth = fullLabels ? 1.5 : 0.9;
  for (let z = 1; z < grid.height - 1; z++) {
    for (let x = 1; x < grid.width - 1; x++) {
      if (grid.walls[z * grid.width + x] !== 0) continue;
      const px = offX + x * cw;
      const py = offY + z * cw;
      if (grid.walls[(z - 1) * grid.width + x] === 1) {
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cw, py); ctx.stroke();
      }
      if (grid.walls[(z + 1) * grid.width + x] === 1) {
        ctx.beginPath(); ctx.moveTo(px, py + cw); ctx.lineTo(px + cw, py + cw); ctx.stroke();
      }
      if (grid.walls[z * grid.width + (x - 1)] === 1) {
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + cw); ctx.stroke();
      }
      if (grid.walls[z * grid.width + (x + 1)] === 1) {
        ctx.beginPath(); ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + cw); ctx.stroke();
      }
    }
  }

  // Crisp Russian zone labels
  ctx.fillStyle = 'rgba(242, 248, 244, 0.88)';
  ctx.font = fullLabels
    ? 'bold 12px "IBM Plex Sans", sans-serif'
    : 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const label = (txt: string, cxCell: number, czCell: number, color = '#ece7dc') => {
    const lx = offX + cxCell * cw;
    const ly = offY + czCell * cw;
    ctx.fillStyle = 'rgba(5, 10, 12, 0.72)';
    const tw = ctx.measureText(txt).width;
    ctx.fillRect(lx - tw * 0.5 - 3, ly - (fullLabels ? 9 : 6), tw + 6, fullLabels ? 14 : 9);
    ctx.fillStyle = color;
    ctx.fillText(txt, lx, ly + (fullLabels ? 2 : 1));
  };

  if (fullLabels) {
    label('НАСОСНАЯ', 4.5, 4.8, ZONE_COLORS.pump);
    label('ПОДСТАНЦИЯ', 14.5, 3.6, ZONE_COLORS.substation);
    label('СКЛАД', 25.2, 4.8, ZONE_COLORS.storage);
    label('КОТЕЛЬНАЯ', 4.5, 16.0, ZONE_COLORS.boiler);
    label('ГЛАВНЫЙ ЦЕХ', 14.5, 16.0, ZONE_COLORS.main_hall);
    label('РМЦ', 25.0, 16.0, ZONE_COLORS.rmc);
    label('ПРОХОДНАЯ (ВЫХОД)', 14.5, 29.8, ZONE_COLORS.gate);
  } else {
    label('НАС', 4.5, 5, ZONE_COLORS.pump);
    label('ПОДС', 14.5, 4, ZONE_COLORS.substation);
    label('СКЛ', 25, 5, ZONE_COLORS.storage);
    label('КОТ', 4.5, 16, ZONE_COLORS.boiler);
    label('ЦЕХ', 14.5, 16, ZONE_COLORS.main_hall);
    label('РМЦ', 25, 16, ZONE_COLORS.rmc);
    label('ВЫХ', 14.5, 30, ZONE_COLORS.gate);
  }

  // Lockers (small cyan squares)
  ctx.fillStyle = 'rgba(130, 198, 222, 0.65)';
  for (const l of mapData.lockers) {
    const p = toPx(l.x, l.z);
    const sz = fullLabels ? 4 : 2.5;
    ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
  }

  // Live dashed BFS route line from Sanya to current objective
  if (mapData.routeCells && mapData.routeCells.length > 0) {
    ctx.save();
    ctx.strokeStyle = mapData.powerRestored ? '#6fe39c' : '#f2be54';
    ctx.lineWidth = fullLabels ? 3.2 : 2.0;
    ctx.setLineDash(fullLabels ? [8, 6] : [4, 3]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const startP = toPx(mapData.playerX, mapData.playerZ);
    ctx.moveTo(startP.x, startP.y);
    for (const c of mapData.routeCells) {
      const rp = toPx(c.cx * grid.cellSize, c.cz * grid.cellSize);
      ctx.lineTo(rp.x, rp.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Cassette Tape Decks (small warm-amber cassette rectangles)
  for (const tp of mapData.tapes) {
    const p = toPx(tp.x, tp.z);
    const rw = fullLabels ? 10 : 5.5;
    const rh = fullLabels ? 7 : 4;
    ctx.fillStyle = tp.played ? '#52b880' : '#e8cb7f';
    ctx.fillRect(p.x - rw * 0.5, p.y - rh * 0.5, rw, rh);
    ctx.strokeStyle = '#07110d';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - rw * 0.5, p.y - rh * 0.5, rw, rh);
  }

  // Fuses (yellow circles with code)
  for (const f of mapData.fuses) {
    if (f.collected) continue;
    const p = toPx(f.x, f.z);
    const r = fullLabels ? 7.5 : 4;
    ctx.fillStyle = '#f2be54';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1014';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (fullLabels) {
      ctx.fillStyle = '#0c1014';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.fillText(f.code, p.x, p.y + 3);
    }
  }

  // Breaker & Exit Gate
  const brk = toPx(mapData.breakerX, mapData.breakerZ);
  ctx.fillStyle = mapData.powerRestored ? '#6fe39c' : '#ffad42';
  const bsz = fullLabels ? 11 : 6;
  ctx.fillRect(brk.x - bsz * 0.5, brk.y - bsz * 0.5, bsz, bsz);

  const gate = toPx(mapData.gateX, mapData.gateZ);
  ctx.fillStyle = mapData.powerRestored ? '#6fe39c' : '#bf2c24';
  ctx.fillRect(gate.x - (fullLabels ? 14 : 7), gate.y - (fullLabels ? 4 : 2), fullLabels ? 28 : 14, fullLabels ? 8 : 4);

  // Denis / Monster marker
  if (mapData.denisVisible) {
    const dp = toPx(mapData.denisX, mapData.denisZ);
    const isM = mapData.denisForm === 'monster';
    const r = fullLabels ? (isM ? 9 : 7) : isM ? 5 : 4;
    ctx.fillStyle = isM ? '#ff1e0e' : '#ff5a6e';
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (fullLabels) {
      ctx.fillStyle = '#ffbfb8';
      ctx.font = 'bold 10px "IBM Plex Sans", sans-serif';
      ctx.fillText(isM ? 'МОНСТР' : 'ДЕНЧИК', dp.x, dp.y - r - 4);
    }
  }

  // Player marker & heading arrow
  const pp = toPx(mapData.playerX, mapData.playerZ);
  ctx.save();
  ctx.translate(pp.x, pp.y);
  ctx.rotate(-mapData.playerYaw);
  ctx.fillStyle = '#6fe39c';
  ctx.beginPath();
  const pr = fullLabels ? 9 : 5;
  ctx.moveTo(0, -pr);
  ctx.lineTo(pr * 0.72, pr * 0.78);
  ctx.lineTo(0, pr * 0.38);
  ctx.lineTo(-pr * 0.72, pr * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#07110d';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function RadarAndMap({
  mode,
  expanded,
  blips,
  sweepAngle,
  dangerLevel,
  mapData,
  grid,
  onToggleMode,
  onToggleExpand,
}: RadarAndMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'radar') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = Math.min(w, h) * 0.45;

      const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      bg.addColorStop(0, '#0a2117');
      bg.addColorStop(0.8, '#05120c');
      bg.addColorStop(1, '#020906');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(111, 227, 156, 0.24)';
      ctx.lineWidth = 1;
      for (const f of [0.33, 0.66, 1.0]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();

      const sweepGrad = ctx.createConicGradient(sweepAngle, cx, cy);
      sweepGrad.addColorStop(0, 'rgba(111, 227, 156, 0.34)');
      sweepGrad.addColorStop(0.14, 'rgba(111, 227, 156, 0.0)');
      sweepGrad.addColorStop(1, 'rgba(111, 227, 156, 0.0)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(130, 255, 178, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * r, cy + Math.sin(sweepAngle) * r);
      ctx.stroke();

      for (const blip of blips) {
        const bx = cx + blip.relX * r * 0.9;
        const by = cy + blip.relZ * r * 0.9;
        if (blip.kind === 'denis') {
          const br = 4 + blip.strength * 3;
          ctx.fillStyle = `rgba(255, 66, 48, ${0.48 + blip.strength * 0.52})`;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        } else if (blip.kind === 'fuse') {
          ctx.fillStyle = '#f2be54';
          ctx.fillRect(bx - 3, by - 3, 6, 6);
        } else if (blip.kind === 'tape') {
          ctx.fillStyle = '#e8cb7f';
          ctx.fillRect(bx - 3, by - 2, 6, 4);
        } else {
          ctx.fillStyle = blip.kind === 'exit' ? '#6fe39c' : '#ffad42';
          ctx.beginPath();
          ctx.moveTo(bx, by - 4.5);
          ctx.lineTo(bx + 4.5, by + 3.5);
          ctx.lineTo(bx - 4.5, by + 3.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.fillStyle = '#6fe39c';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4.5);
      ctx.lineTo(cx + 3.5, cy + 3.5);
      ctx.lineTo(cx, cy + 1.5);
      ctx.lineTo(cx - 3.5, cy + 3.5);
      ctx.closePath();
      ctx.fill();
    } else if (mapData && grid) {
      drawBlueprintMap(ctx, w, h, mapData, grid, false);
    }
  }, [mode, blips, sweepAngle, mapData, grid]);

  useEffect(() => {
    if (!expanded || !mapData || !grid) return;
    const canvas = fullCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBlueprintMap(ctx, canvas.width, canvas.height, mapData, grid, true);
  }, [expanded, mapData, grid]);

  const borderColor =
    dangerLevel > 0.65 ? 'rgba(191, 44, 36, 0.78)' : 'rgba(111, 227, 156, 0.36)';

  return (
    <>
      {/* Compact corner radar/minimap (tucks neatly out of the mobile joystick zone) */}
      <div
        className="pointer-events-auto flex flex-col gap-1"
        style={{
          backgroundColor: 'rgba(8, 13, 15, 0.88)',
          border: `1px solid ${borderColor}`,
          padding: '5px',
          borderRadius: '2px',
        }}
      >
        <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono-num tracking-wider text-[#9cdcb5]">
          <button
            type="button"
            onClick={onToggleMode}
            className="px-1 py-0.5 border border-[#6fe39c]/35 text-[#c7f2d6] hover:bg-[#6fe39c]/15 cursor-pointer whitespace-nowrap shrink-0"
          >
            {mode === 'radar' ? 'Карта' : 'ТР-13'}
          </button>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label="Увеличить карту"
            className="p-0.5 border border-[#6fe39c]/35 text-[#c7f2d6] hover:bg-[#6fe39c]/15 cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleExpand}
          className="relative overflow-hidden border border-[#6fe39c]/25 bg-[#040c08] cursor-pointer block"
          aria-label="Открыть план завода"
        >
          <canvas
            ref={canvasRef}
            width={156}
            height={156}
            className="block w-[92px] h-[92px] sm:w-[144px] sm:h-[144px]"
          />
          <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-40" />
        </button>
      </div>

      {/* Expanded full-screen color-coded blueprint modal */}
      {expanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6"
          onClick={onToggleExpand}
        >
          <div
            className="flex flex-col gap-3 w-full max-w-[680px] p-3.5 sm:p-5 border border-[#6fe39c]/45"
            style={{ backgroundColor: '#07110d', borderRadius: '2px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base sm:text-lg text-[#ece7dc] tracking-wide">
                  ПЛАН ЗАВОДА №13 · ГЛАВА 1
                </h3>
                <p className="text-[11px] font-mono-num text-[#9cdcb5]">
                  Пунктир — маршрут к цели · Жёлтый круг — предохранитель · Кассета — запись · Шкафы — голубые точки
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleExpand}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#12241c] text-[#ece7dc] border border-[#6fe39c]/45 hover:bg-[#1a3328] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Закрыть [M]</span>
              </button>
            </div>
            <div className="relative flex items-center justify-center border border-[#6fe39c]/25 bg-[#040a08] overflow-hidden">
              <canvas
                ref={fullCanvasRef}
                width={620}
                height={660}
                className="block max-h-[68vh] w-auto max-w-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono-num text-[#c4d8cb]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#6fe39c]" /> Саня</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#ff5a6e]" /> Денчик / Монстр</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#f2be54]" /> Предохранитель</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-2 bg-[#e8cb7f]" /> Кассета</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#ffad42]" /> Рубильник</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-4 h-0 border-t-2 border-dashed border-[#f2be54]" /> Маршрут</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
