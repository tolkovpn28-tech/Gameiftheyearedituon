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

function isBrassTarget(kind: RadarBlip['kind']): boolean {
  return (
    kind === 'trap_part' ||
    kind === 'press_console' ||
    kind === 'kill_zone' ||
    kind === 'puzzle_valve' ||
    kind === 'puzzle_gear' ||
    kind === 'puzzle_mech' ||
    kind === 'relay' ||
    kind === 'code_plaque'
  );
}

function drawBlueprintMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mapData: MapSnapshot,
  grid: MapGridInfo,
  fullLabels: boolean,
) {
  ctx.fillStyle = '#090c0e';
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

  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      const i = z * grid.width + x;
      if (grid.walls[i] === 0) {
        const zId = grid.zones[i] ?? 'corridor';
        const base = ZONE_COLORS[zId] ?? '#728c9c';
        ctx.fillStyle = `${base}2b`;
        ctx.fillRect(offX + x * cw, offY + z * cw, cw + 0.6, cw + 0.6);
        ctx.strokeStyle = 'rgba(230, 221, 208, 0.04)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(offX + x * cw, offY + z * cw, cw, cw);
      }
    }
  }

  ctx.strokeStyle = 'rgba(230, 221, 208, 0.34)';
  ctx.lineWidth = fullLabels ? 1.4 : 0.85;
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

  ctx.font = fullLabels
    ? '600 11px "Manrope", sans-serif'
    : '500 7.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  const label = (txt: string, cxCell: number, czCell: number, color = '#e6ddd0') => {
    const lx = offX + cxCell * cw;
    const ly = offY + czCell * cw;
    ctx.fillStyle = 'rgba(9, 12, 14, 0.78)';
    const tw = ctx.measureText(txt).width;
    ctx.fillRect(lx - tw * 0.5 - 3, ly - (fullLabels ? 8 : 5), tw + 6, fullLabels ? 13 : 9);
    ctx.fillStyle = color;
    ctx.fillText(txt, lx, ly + (fullLabels ? 2 : 1));
  };

  if (fullLabels) {
    label('Насосная', 4.5, 4.8);
    label('Подстанция', 14.5, 3.6);
    label('Склад', 25.2, 4.8);
    label('Котельная', 4.5, 16.0);
    label('Главный цех', 14.5, 16.0);
    label('РМЦ', 25.0, 16.0);
    label('Проходная', 14.5, 29.8);
    label('Узел КИПиА', 35.5, 16.5, '#c49650');
    label('Слесарный цех', 49.5, 6.2);
    label('Токарный цех', 49.5, 16.5);
    label('Прессовый зал', 49.5, 27.0);
    label('Шахта −2', 58.2, 24.4, '#d4493b');
  } else {
    label('НАС', 4.5, 5);
    label('ПОДС', 14.5, 4);
    label('СКЛ', 25, 5);
    label('КОТ', 4.5, 16);
    label('ЦЕХ', 14.5, 16);
    label('РМЦ', 25, 16);
    label('КПП', 14.5, 30);
    label('КИП', 35.5, 16.5, '#c49650');
    label('СЛЕС', 49.5, 6);
    label('ТОК', 49.5, 16.5);
    label('ПРСС', 49.5, 27);
    label('Ш−2', 58.4, 26.5, '#d4493b');
  }

  // Lockers
  ctx.fillStyle = 'rgba(230, 221, 208, 0.34)';
  for (const l of mapData.lockers) {
    const p = toPx(l.x, l.z);
    const sz = fullLabels ? 3.5 : 2.2;
    ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
  }

  // Live dashed BFS route to current objective
  if (mapData.routeCells && mapData.routeCells.length > 0) {
    ctx.save();
    ctx.strokeStyle = mapData.denisKilled ? '#d4493b' : '#c49650';
    ctx.lineWidth = fullLabels ? 2.6 : 1.6;
    ctx.setLineDash(fullLabels ? [7, 6] : [4, 3]);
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

  // Cassettes
  for (const tp of mapData.tapes) {
    const p = toPx(tp.x, tp.z);
    const rw = fullLabels ? 8.5 : 5;
    const rh = fullLabels ? 6 : 3.5;
    ctx.fillStyle = tp.played ? '#69b88a' : '#c49650';
    ctx.fillRect(p.x - rw * 0.5, p.y - rh * 0.5, rw, rh);
  }

  // Fuses
  for (const f of mapData.fuses) {
    if (f.collected) continue;
    const p = toPx(f.x, f.z);
    const r = fullLabels ? 7 : 3.8;
    ctx.fillStyle = '#e0b363';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (fullLabels) {
      ctx.fillStyle = '#090c0e';
      ctx.font = 'bold 8px "IBM Plex Mono", monospace';
      ctx.fillText(f.code, p.x, p.y + 3);
    }
  }

  // Thermal relays (Р-С, Р-Т, Р-П)
  for (const rel of mapData.relays) {
    const p = toPx(rel.x, rel.z);
    const sz = fullLabels ? 9 : 4.5;
    ctx.fillStyle = rel.active ? '#69b88a' : '#d98a4a';
    ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    if (fullLabels) {
      ctx.fillStyle = '#e6ddd0';
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.fillText(rel.code, p.x, p.y - sz * 0.5 - 3);
    }
  }

  // Blast doors
  for (const d of mapData.blastDoors) {
    const p = toPx(d.x, d.z);
    const dw = Math.max(3, d.width * scale);
    const dh = Math.max(6, d.depth * scale);
    ctx.fillStyle = d.open ? 'rgba(105, 184, 138, 0.45)' : '#b83228';
    ctx.fillRect(p.x - dw * 0.5, p.y - dh * 0.5, dw, dh);
  }

  // Trap parts
  for (const tp of mapData.trapParts) {
    if (tp.collected) continue;
    const p = toPx(tp.x, tp.z);
    const r = fullLabels ? 6.5 : 3.5;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#69b88a';
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.restore();
    if (fullLabels) {
      ctx.fillStyle = '#e6ddd0';
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.fillText(tp.code, p.x, p.y - r - 3);
    }
  }

  // Press ЭП-13 ring & console
  const pressPt = toPx(mapData.pressX, mapData.pressZ);
  ctx.strokeStyle = mapData.denisKilled ? '#69b88a' : mapData.trapArmed ? '#e6ddd0' : 'rgba(196, 150, 80, 0.75)';
  ctx.lineWidth = fullLabels ? 2 : 1.1;
  ctx.beginPath();
  ctx.arc(pressPt.x, pressPt.y, fullLabels ? 15 : 8, 0, Math.PI * 2);
  ctx.stroke();
  if (fullLabels) {
    ctx.fillStyle = '#e6ddd0';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillText('ЭП-13', pressPt.x, pressPt.y + 3);
  }

  // Breaker & sealed South Gate
  const brk = toPx(mapData.breakerX, mapData.breakerZ);
  ctx.fillStyle = mapData.powerRestored ? '#69b88a' : '#c49650';
  const bsz = fullLabels ? 10 : 5.5;
  ctx.fillRect(brk.x - bsz * 0.5, brk.y - bsz * 0.5, bsz, bsz);

  const gate = toPx(mapData.gateX, mapData.gateZ);
  ctx.fillStyle = '#b83228';
  ctx.fillRect(gate.x - (fullLabels ? 14 : 7), gate.y - (fullLabels ? 4 : 2), fullLabels ? 28 : 14, fullLabels ? 8 : 4);

  // Shaft -2 beacon
  const dsc = toPx(mapData.descentX, mapData.descentZ);
  ctx.fillStyle = mapData.denisKilled ? '#d4493b' : 'rgba(184, 50, 40, 0.45)';
  ctx.beginPath();
  ctx.arc(dsc.x, dsc.y, fullLabels ? 8.5 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e6ddd0';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Denis marker
  if (mapData.denisVisible) {
    const dp = toPx(mapData.denisX, mapData.denisZ);
    const isM = mapData.denisForm === 'monster';
    const r = fullLabels ? (isM ? 8 : 6.5) : isM ? 4.5 : 3.5;
    ctx.fillStyle = '#d4493b';
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e6ddd0';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (fullLabels) {
      ctx.fillStyle = '#f2bfb9';
      ctx.font = '600 9px "Manrope", sans-serif';
      ctx.fillText(isM ? 'Монстр' : 'Денис', dp.x, dp.y - r - 4);
    }
  }

  // Player heading arrow
  const pp = toPx(mapData.playerX, mapData.playerZ);
  ctx.save();
  ctx.translate(pp.x, pp.y);
  ctx.rotate(-mapData.playerYaw);
  ctx.fillStyle = '#e6ddd0';
  ctx.beginPath();
  const pr = fullLabels ? 8.5 : 4.5;
  ctx.moveTo(0, -pr);
  ctx.lineTo(pr * 0.72, pr * 0.78);
  ctx.lineTo(0, pr * 0.38);
  ctx.lineTo(-pr * 0.72, pr * 0.78);
  ctx.closePath();
  ctx.fill();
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
      const r = Math.min(w, h) * 0.46;

      const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      bg.addColorStop(0, '#0f1d17');
      bg.addColorStop(0.82, '#08100c');
      bg.addColorStop(1, '#040806');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(105, 184, 138, 0.22)';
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
      sweepGrad.addColorStop(0, 'rgba(105, 184, 138, 0.30)');
      sweepGrad.addColorStop(0.14, 'rgba(105, 184, 138, 0.0)');
      sweepGrad.addColorStop(1, 'rgba(105, 184, 138, 0.0)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(130, 206, 162, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * r, cy + Math.sin(sweepAngle) * r);
      ctx.stroke();

      for (const blip of blips) {
        const bx = cx + blip.relX * r * 0.9;
        const by = cy + blip.relZ * r * 0.9;
        if (blip.kind === 'denis') {
          const br = 3.5 + blip.strength * 3;
          ctx.fillStyle = `rgba(212, 73, 59, ${0.5 + blip.strength * 0.5})`;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        } else if (blip.kind === 'fuse' || blip.kind === 'tape') {
          ctx.fillStyle = '#c49650';
          ctx.fillRect(bx - 2.6, by - 2.6, 5.2, 5.2);
        } else if (isBrassTarget(blip.kind)) {
          ctx.fillStyle = blip.kind === 'relay' ? '#d98a4a' : blip.kind === 'trap_part' ? '#69b88a' : '#c49650';
          ctx.beginPath();
          ctx.moveTo(bx, by - 4);
          ctx.lineTo(bx + 4, by);
          ctx.lineTo(bx, by + 4);
          ctx.lineTo(bx - 4, by);
          ctx.closePath();
          ctx.fill();
        } else if (blip.kind === 'descent') {
          ctx.fillStyle = '#d4493b';
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#e6ddd0';
          ctx.beginPath();
          ctx.moveTo(bx, by - 4);
          ctx.lineTo(bx + 4, by + 3);
          ctx.lineTo(bx - 4, by + 3);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.fillStyle = '#e6ddd0';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4);
      ctx.lineTo(cx + 3, cy + 3);
      ctx.lineTo(cx, cy + 1.5);
      ctx.lineTo(cx - 3, cy + 3);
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
    dangerLevel > 0.65 ? 'rgba(184, 50, 40, 0.72)' : 'rgba(230, 221, 208, 0.16)';

  return (
    <>
      <div
        className="pointer-events-auto flex flex-col gap-1"
        style={{
          backgroundColor: 'rgba(9, 12, 14, 0.84)',
          border: `1px solid ${borderColor}`,
          padding: '6px',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] text-[#8f969c] px-0.5">
          <button
            type="button"
            onClick={onToggleMode}
            className="hover:text-[#e6ddd0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {mode === 'radar' ? 'План' : 'Радар'}
          </button>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label="Увеличить карту"
            className="hover:text-[#e6ddd0] transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleExpand}
          className="relative overflow-hidden bg-[#06090a] cursor-pointer block"
          aria-label="Открыть план завода"
        >
          <canvas
            ref={canvasRef}
            width={156}
            height={156}
            className="block w-[92px] h-[92px] sm:w-[136px] sm:h-[136px]"
          />
          <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-30" />
        </button>
      </div>

      {expanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 sm:p-6"
          onClick={onToggleExpand}
        >
          <div
            className="flex flex-col gap-4 w-full max-w-[840px] p-5 sm:p-6 border border-[#e6ddd0]/15"
            style={{ backgroundColor: '#0a0d0f' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e6ddd0]/10 pb-3">
              <div>
                <h3 className="font-display text-xl text-[#e6ddd0]">
                  Схема завода №13
                </h3>
                <p className="text-xs text-[#8f969c]">
                  Пунктир ведёт к текущей цели · Узел КИПиА закрыт от Дениса
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleExpand}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#e6ddd0] border border-[#e6ddd0]/20 hover:border-[#c49650] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Закрыть (M)</span>
              </button>
            </div>
            <div className="relative flex items-center justify-center bg-[#07090b] overflow-hidden border border-[#e6ddd0]/10">
              <canvas
                ref={fullCanvasRef}
                width={960}
                height={540}
                className="block max-h-[68vh] w-auto max-w-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-[#a6adb3]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-[#e6ddd0]" /> Саня</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-[#d4493b]" /> Денис</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 bg-[#c49650]" /> Цель / кассета</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 bg-[#d98a4a]" /> Реле</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rotate-45 bg-[#69b88a]" /> Деталь ЭП-13</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-1.5 bg-[#b83228]" /> Закрытая дверь</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
