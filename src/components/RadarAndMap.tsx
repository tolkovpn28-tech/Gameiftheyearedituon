import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Layers } from 'lucide-react';
import { ZONE_COLORS, ZONE_LABELS } from '../game/constants';
import type { MapSnapshot, RadarBlip, ZoneId } from '../game/types';

export interface MapPropRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface MapGridInfo {
  width: number;
  height: number;
  minCx?: number;
  minCz?: number;
  cellSize: number;
  walls: Uint8Array;
  zones: ZoneId[];
  propColliders?: MapPropRect[];
  pillars?: Array<{ x: number; z: number; tall: boolean }>;
  puddles?: Array<{ x: number; z: number; rx: number; rz: number }>;
  grates?: Array<{ x: number; z: number; rx: number; rz: number }>;
  steamVents?: Array<{ x: number; z: number; dirX: number; dirZ: number }>;
  sparkBoxes?: Array<{ x: number; z: number }>;
  lights?: Array<{
    x: number;
    z: number;
    color: number;
    kind: 'fluorescent' | 'emergency' | 'furnace' | 'substation' | 'gate' | 'moon_window';
    distance: number;
  }>;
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
  hideMiniCard?: boolean;
}

interface LayerState {
  equipment: boolean;
  lighting: boolean;
  items: boolean;
  objectives: boolean;
  cameras: boolean;
}

interface RoomMeta {
  code: string;
  name: string;
  short: string;
  subtitle: string;
  tip: string;
  cx: number;
  cz: number;
  accent?: string;
}

const ROOM_DIRECTORY: RoomMeta[] = [
  {
    code: 'НАС-01',
    name: 'Насосная станция',
    short: 'НАС',
    subtitle: 'МАГИСТРАЛЬ ХВ',
    tip: 'Шумные насосы заглушают шаги · Есть укрытия и трубы пара',
    cx: 4.0,
    cz: 4.8,
  },
  {
    code: 'ПС-110',
    name: 'Подстанция',
    short: 'ПОДС',
    subtitle: 'РУБИЛЬНИК 110 кВ',
    tip: 'Главный щиток питания · Сюда нужно принести все предохранители',
    cx: 14.5,
    cz: 3.4,
    accent: '#e0b363',
  },
  {
    code: 'СКЛ-03',
    name: 'Склад металла',
    short: 'СКЛ',
    subtitle: 'ПРОКАТ · СТЕЛЛАЖИ',
    tip: 'Длинные стеллажи хорошо скрывают от взгляда, но мало выходов',
    cx: 25.0,
    cz: 4.8,
  },
  {
    code: 'КОТ-02',
    name: 'Котельная',
    short: 'КОТ',
    subtitle: 'КОТЛЫ ПАР-3',
    tip: 'Плотный пар и клапаны сброса — можно ослепить Дениса',
    cx: 4.5,
    cz: 16.5,
  },
  {
    code: 'ЦЕХ-01',
    name: 'Главный цех',
    short: 'ЦЕХ',
    subtitle: 'ДОМНЫ · КРАН 25 т',
    tip: 'Центральный зал с мостовым краном и четырьмя проходами',
    cx: 14.5,
    cz: 15.8,
    accent: '#e88b6b',
  },
  {
    code: 'РМЦ-05',
    name: 'РМЦ',
    short: 'РМЦ',
    subtitle: 'РЕМОНТНЫЙ БЛОК',
    tip: 'Верстаки, шкафы и восточный шлюз в Узел КИПиА',
    cx: 24.5,
    cz: 16.5,
  },
  {
    code: 'КПП-Ю',
    name: 'Южная проходная',
    short: 'КПП',
    subtitle: 'ВОРОТА ВЫХОДА',
    tip: 'Заблокированный южный выезд с территории завода №13',
    cx: 14.5,
    cz: 29.5,
    accent: '#7ee3a6',
  },
  {
    code: 'КИПиА-04',
    name: 'Узел КИПиА',
    short: 'КИП',
    subtitle: 'БЕЗОПАСНАЯ ЗОНА',
    tip: 'Изолированный шлюз · Денис сюда не может войти',
    cx: 35.5,
    cz: 16.0,
    accent: '#cbb2ff',
  },
  {
    code: 'СЛ-06',
    name: 'Слесарный цех',
    short: 'СЛЕС',
    subtitle: 'ВЕРСТАКИ · РЕЛЕ Р-С',
    tip: 'Северо-восточное крыло · Обходные проходы на юг',
    cx: 49.5,
    cz: 5.8,
  },
  {
    code: 'ТК-07',
    name: 'Токарный цех',
    short: 'ТОК',
    subtitle: 'СТАНКИ · РЕЛЕ Р-Т',
    tip: 'Станочные ряды образуют узкие коридоры для погони',
    cx: 49.5,
    cz: 16.4,
  },
  {
    code: 'ПТ-08',
    name: 'Прессовый зал',
    short: 'ПРСС',
    subtitle: 'УСТАНОВКА ЭП-13',
    tip: 'Камера электропресса — единственный способ ликвидировать Дениса',
    cx: 49.5,
    cz: 26.8,
    accent: '#f08278',
  },
  {
    code: 'Ш−2',
    name: 'Шахта −2',
    short: 'Ш−2',
    subtitle: 'ГЛУБИНА −42 м',
    tip: 'Открывается после остановки угрозы в прессовом зале',
    cx: 58.3,
    cz: 24.4,
    accent: '#e35d52',
  },
  {
    code: 'СЕК-0',
    name: 'Сектор-0 · Архив',
    short: 'СЕК-0',
    subtitle: 'ЗАСЕКРЕЧЕННЫЙ ОТСЕК',
    tip: 'Скрытый архив под Узлом КИПиА — ищи рубильник на южной стене',
    cx: 35.5,
    cz: 27.0,
    accent: '#68b8c9',
  },
  {
    code: 'КМП-09',
    name: 'Компрессорная',
    short: 'КМП',
    subtitle: 'РЕСИВЕРЫ · 8 АТМ',
    tip: 'Два воздушных ресивера и щиток резерва · Проход в котельную и гараж',
    cx: -7.5,
    cz: 16.0,
    accent: '#78b0c4',
  },
  {
    code: 'ГАР-10',
    name: 'Гараж и погрузка',
    short: 'ГАР',
    subtitle: 'ПОГРУЗЧИК · ДОК',
    tip: 'Погрузочные ворота и канистры топлива · Обход через ОТК и компрессорную',
    cx: -7.5,
    cz: 4.5,
    accent: '#c2a46f',
  },
  {
    code: 'ОТК-11',
    name: 'Лаборатория ОТК',
    short: 'ОТК',
    subtitle: 'КОНТРОЛЬ · СТЕНДЫ',
    tip: 'Измерительные столы и проход к раздевалке · Один из предохранителей здесь',
    cx: -1.0,
    cz: -5.0,
    accent: '#8db8d0',
  },
  {
    code: 'РЗД-12',
    name: 'Раздевалка',
    short: 'РЗД',
    subtitle: 'ДУШЕВАЯ · ШКАФЧИКИ',
    tip: 'Множество шкафчиков-укрытий между ОТК и столовой',
    cx: 16.5,
    cz: -5.0,
    accent: '#85b0a8',
  },
  {
    code: 'СТЛ-13',
    name: 'Столовая №13',
    short: 'СТЛ',
    subtitle: 'РАЗДАЧА · ЗАЛ',
    tip: 'Линия раздачи и столы · Удобный северный обход склада металла',
    cx: 29.0,
    cz: -5.0,
    accent: '#c29972',
  },
  {
    code: 'ДСП-14',
    name: 'Диспетчерская',
    short: 'ДСП',
    subtitle: 'ПУЛЬТ · СХЕМА СЕТИ',
    tip: 'Юго-западный пост с выходом к котельной и Южной проходной',
    cx: -6.0,
    cz: 27.0,
    accent: '#7aa6b8',
  },
  {
    code: 'ВНТ-15',
    name: 'Венткамера',
    short: 'ВНТ',
    subtitle: 'УЛИТКИ · ВЫТЯЖКА',
    tip: 'Огромные турбины над слесарным цехом · Круговой обход для побега',
    cx: 51.0,
    cz: -4.0,
    accent: '#709eb5',
  },
  {
    code: 'ЛИТ-16',
    name: 'Литейный участок',
    short: 'ЛИТ',
    subtitle: 'ТИГЕЛЬ · ШЛАК',
    tip: 'Раскалённая печь восточного крыла · Проход к инструменталке',
    cx: 65.5,
    cz: 6.5,
    accent: '#e07a54',
  },
  {
    code: 'ИНС-17',
    name: 'Инструменталка',
    short: 'ИНС',
    subtitle: 'КЛАДОВАЯ · ОСНАСТКА',
    tip: 'Стеллажи с оснасткой восточного крыла · Два выхода в цеха',
    cx: 65.0,
    cz: 17.0,
    accent: '#b8a074',
  },
];

const ZONE_META_BY_ID: Partial<Record<ZoneId, RoomMeta>> = {
  pump: ROOM_DIRECTORY[0],
  substation: ROOM_DIRECTORY[1],
  storage: ROOM_DIRECTORY[2],
  boiler: ROOM_DIRECTORY[3],
  main_hall: ROOM_DIRECTORY[4],
  rmc: ROOM_DIRECTORY[5],
  gate: ROOM_DIRECTORY[6],
  puzzle_wing: ROOM_DIRECTORY[7],
  fitters: ROOM_DIRECTORY[8],
  lathe: ROOM_DIRECTORY[9],
  press_hall: ROOM_DIRECTORY[10],
  descent_tunnel: ROOM_DIRECTORY[11],
  secret_archive: ROOM_DIRECTORY[12],
  compressor: ROOM_DIRECTORY[13],
  garage: ROOM_DIRECTORY[14],
  otk_lab: ROOM_DIRECTORY[15],
  locker_room: ROOM_DIRECTORY[16],
  canteen: ROOM_DIRECTORY[17],
  dispatch: ROOM_DIRECTORY[18],
  vent_hall: ROOM_DIRECTORY[19],
  foundry: ROOM_DIRECTORY[20],
  tool_crib: ROOM_DIRECTORY[21],
};

// Static blueprint layout constants
const CELL_PX = 16; // 89×44 -> 1424×704 world canvas
const PAD_L = 34;
const PAD_T = 28;
const PAD_R = 20;
const PAD_B = 58;

const CYR_COLS = [
  'А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К', 'Л', 'М', 'Н', 'П', 'Р', 'С',
  'Т', 'У', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ',
];

const PIPE_RUNS: Array<{
  ax: number;
  az: number;
  bx: number;
  bz: number;
  kind: 'warm' | 'cool';
}> = [
  // Matches factoryBuilder.ts exact runs
  { ax: 2, az: 8.6, bx: 27, bz: 8.6, kind: 'warm' },
  { ax: 2, az: 9.0, bx: 27, bz: 9.0, kind: 'cool' },
  { ax: 2, az: 24.4, bx: 27, bz: 24.4, kind: 'warm' },
  { ax: 9.3, az: 4, bx: 9.3, bz: 26, kind: 'cool' },
  { ax: 19.7, az: 4, bx: 19.7, bz: 26, kind: 'warm' },
  { ax: 1.6, az: 11.5, bx: 1.6, bz: 22, kind: 'warm' },
  // East wing service trunks (visual continuity)
  { ax: 43.3, az: 2.8, bx: 43.3, bz: 30.2, kind: 'cool' },
  { ax: 55.7, az: 2.8, bx: 55.7, bz: 25.0, kind: 'warm' },
  { ax: 43.5, az: 10.6, bx: 55.5, bz: 10.6, kind: 'warm' },
  { ax: 43.5, az: 21.6, bx: 55.5, bz: 21.6, kind: 'cool' },
  // Enlarged West & North wing trunks (compressor, garage, OTK, locker room, canteen, dispatch)
  { ax: -10.8, az: 13.2, bx: 2.0, bz: 13.2, kind: 'cool' },
  { ax: -9.6, az: 18.8, bx: -9.6, bz: 4.5, kind: 'cool' },
  { ax: -9.6, az: 18.8, bx: -9.6, bz: 24.4, kind: 'warm' },
  { ax: -6.0, az: -4.5, bx: 31.0, bz: -4.5, kind: 'cool' },
  { ax: 14.5, az: -4.5, bx: 14.5, bz: 1.5, kind: 'warm' },
  // Enlarged East wing trunks (vent hall, foundry, tool crib)
  { ax: 48.0, az: -4.2, bx: 62.5, bz: -4.2, kind: 'cool' },
  { ax: 55.7, az: 5.5, bx: 65.5, bz: 5.5, kind: 'warm' },
  { ax: 55.7, az: 16.5, bx: 68.5, bz: 16.5, kind: 'cool' },
];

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

function hexToRgbStr(hex: number): string {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return `${r}, ${g}, ${b}`;
}

/** Build the reusable hatch pattern for concrete masonry walls & steel grates. */
function makeDiagonalHatch(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  lineWidth: number,
  cross = false,
): CanvasPattern | null {
  const p = document.createElement('canvas');
  p.width = size;
  p.height = size;
  const pctx = p.getContext('2d');
  if (!pctx) return null;
  pctx.strokeStyle = color;
  pctx.lineWidth = lineWidth;
  pctx.beginPath();
  pctx.moveTo(-2, size + 2);
  pctx.lineTo(size + 2, -2);
  pctx.moveTo(-2, 2);
  pctx.lineTo(2, -2);
  pctx.moveTo(size - 2, size + 2);
  pctx.lineTo(size + 2, size - 2);
  if (cross) {
    pctx.moveTo(-2, -2);
    pctx.lineTo(size + 2, size + 2);
    pctx.moveTo(size - 2, -2);
    pctx.lineTo(size + 2, 2);
    pctx.moveTo(-2, size - 2);
    pctx.lineTo(2, size + 2);
  }
  pctx.stroke();
  return ctx.createPattern(p, 'repeat');
}

/** Pre-render the world-space static architectural layer (exact cellSize × width by height). */
function buildStaticWorldCanvas(
  grid: MapGridInfo,
  showEquipment: boolean,
  showLighting: boolean,
): HTMLCanvasElement {
  const w = grid.width * CELL_PX;
  const h = grid.height * CELL_PX;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const minCx = grid.minCx ?? 0;
  const minCz = grid.minCz ?? 0;
  const pxPerM = CELL_PX / grid.cellSize;
  const toPx = (wx: number, wz: number) => ({
    x: (wx + (0.5 - minCx) * grid.cellSize) * pxPerM,
    y: (wz + (0.5 - minCz) * grid.cellSize) * pxPerM,
  });

  // 1. Dark Soviet blueprint slate substrate
  ctx.fillStyle = '#070f13';
  ctx.fillRect(0, 0, w, h);

  // Faint blueprint graph mesh on solid area
  ctx.strokeStyle = 'rgba(116, 158, 174, 0.045)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let x = 0; x <= grid.width; x++) {
    ctx.moveTo(x * CELL_PX, 0);
    ctx.lineTo(x * CELL_PX, h);
  }
  for (let z = 0; z <= grid.height; z++) {
    ctx.moveTo(0, z * CELL_PX);
    ctx.lineTo(w, z * CELL_PX);
  }
  ctx.stroke();

  // Compute adjacency distance (1 or 2 cells) for crisp masonry cross-hatching near rooms
  const nearFloor = new Uint8Array(grid.width * grid.height);
  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      if (grid.walls[z * grid.width + x] !== 0) continue;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const nz = z + dz;
          if (nx >= 0 && nx < grid.width && nz >= 0 && nz < grid.height) {
            nearFloor[nz * grid.width + nx] = 1;
          }
        }
      }
    }
  }

  // 2. Concrete masonry cross-hatch inside walls bordering walkable rooms
  const wallHatch = makeDiagonalHatch(ctx, 8, 'rgba(130, 166, 180, 0.19)', 0.9, false);
  ctx.fillStyle = '#0d1920';
  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      const i = z * grid.width + x;
      if (grid.walls[i] === 1 && nearFloor[i] === 1) {
        ctx.fillRect(x * CELL_PX, z * CELL_PX, CELL_PX, CELL_PX);
        if (wallHatch) {
          ctx.fillStyle = wallHatch;
          ctx.fillRect(x * CELL_PX, z * CELL_PX, CELL_PX, CELL_PX);
          ctx.fillStyle = '#0d1920';
        }
      }
    }
  }

  // 3. Walkable room bays with rich sector tinting + subtle tile grid
  const corridorHatch = makeDiagonalHatch(ctx, 10, 'rgba(150, 182, 194, 0.055)', 0.6, false);
  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      const i = z * grid.width + x;
      if (grid.walls[i] !== 0) continue;
      const zId = grid.zones[i] ?? 'corridor';
      const base = ZONE_COLORS[zId] ?? '#728c9c';
      const px = x * CELL_PX;
      const py = z * CELL_PX;

      // Room floor substrate
      ctx.fillStyle = '#0c151a';
      ctx.fillRect(px, py, CELL_PX + 0.5, CELL_PX + 0.5);
      // Sector blueprint wash
      ctx.fillStyle = zId === 'corridor' ? `${base}22` : `${base}36`;
      ctx.fillRect(px, py, CELL_PX + 0.5, CELL_PX + 0.5);

      if (zId === 'corridor' && corridorHatch) {
        ctx.fillStyle = corridorHatch;
        ctx.fillRect(px, py, CELL_PX, CELL_PX);
      } else if (zId === 'puzzle_wing') {
        // Sanctuary clean grid highlight
        ctx.strokeStyle = 'rgba(165, 139, 217, 0.16)';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(px + 0.3, py + 0.3, CELL_PX - 0.6, CELL_PX - 0.6);
      } else {
        // Tile seam
        ctx.strokeStyle = 'rgba(220, 232, 236, 0.05)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(px, py, CELL_PX, CELL_PX);
      }
    }
  }

  // 4. Subtle real light fixture pools clipped to walkable cells via soft radials
  if (showLighting && grid.lights && grid.lights.length > 0) {
    ctx.save();
    // Clip light pools cleanly to walkable floor shape so outer walls stay sharp
    ctx.beginPath();
    for (let z = 0; z < grid.height; z++) {
      for (let x = 0; x < grid.width; x++) {
        if (grid.walls[z * grid.width + x] === 0) {
          ctx.rect(x * CELL_PX, z * CELL_PX, CELL_PX + 0.4, CELL_PX + 0.4);
        }
      }
    }
    ctx.clip();

    for (const l of grid.lights) {
      const p = toPx(l.x, l.z);
      const rad = Math.max(18, Math.min(72, l.distance * pxPerM * 0.92));
      const rgb = hexToRgbStr(l.color);
      const alpha =
        l.kind === 'furnace'
          ? 0.24
          : l.kind === 'emergency'
          ? 0.2
          : l.kind === 'gate'
          ? 0.22
          : l.kind === 'substation'
          ? 0.18
          : 0.11;
      const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.36})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Structural architectural equipment layer (puddles, grates, pipes, crane rails, propColliders, pillars)
  if (showEquipment) {
    // 5a. Puddles / oil spills
    if (grid.puddles) {
      for (const pd of grid.puddles) {
        const p = toPx(pd.x, pd.z);
        const rx = Math.max(5, pd.rx * pxPerM);
        const rz = Math.max(4, pd.rz * pxPerM);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = 'rgba(56, 138, 174, 0.24)';
        ctx.strokeStyle = 'rgba(110, 198, 224, 0.38)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, rz, 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Ripple ring
        ctx.strokeStyle = 'rgba(155, 220, 240, 0.22)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.15, -rz * 0.08, rx * 0.56, rz * 0.52, -0.1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5b. Steel floor grates (hatched walkways)
    if (grid.grates) {
      const gratePat = makeDiagonalHatch(ctx, 5, 'rgba(182, 200, 208, 0.32)', 0.7, true);
      for (const g of grid.grates) {
        const p = toPx(g.x, g.z);
        const gw = Math.max(7, g.rx * 2 * pxPerM);
        const gh = Math.max(7, g.rz * 2 * pxPerM);
        ctx.fillStyle = 'rgba(26, 36, 42, 0.65)';
        ctx.fillRect(p.x - gw * 0.5, p.y - gh * 0.5, gw, gh);
        if (gratePat) {
          ctx.fillStyle = gratePat;
          ctx.fillRect(p.x - gw * 0.5, p.y - gh * 0.5, gw, gh);
        }
        ctx.strokeStyle = 'rgba(176, 196, 204, 0.48)';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(p.x - gw * 0.5, p.y - gh * 0.5, gw, gh);
      }
    }

    // 5c. Main Hall gantry crane runway rails (industrial ochre twin I-beam tracks)
    const railTop = (10.3 - minCz) * CELL_PX;
    const railBot = (22.3 - minCz) * CELL_PX;
    const railL = (12.2 - minCx) * CELL_PX;
    const railR = (17.8 - minCx) * CELL_PX;
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 174, 72, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(railL, railTop);
    ctx.lineTo(railL, railBot);
    ctx.moveTo(railR, railTop);
    ctx.lineTo(railR, railBot);
    ctx.stroke();
    // Rail cross-tie ticks
    ctx.strokeStyle = 'rgba(218, 174, 72, 0.25)';
    ctx.lineWidth = 1.0;
    for (let ry = railTop + 4; ry < railBot; ry += 12) {
      ctx.beginPath();
      ctx.moveTo(railL - 2.5, ry);
      ctx.lineTo(railL + 2.5, ry);
      ctx.moveTo(railR - 2.5, ry);
      ctx.lineTo(railR + 2.5, ry);
      ctx.stroke();
    }
    ctx.restore();

    // 5d. Real 3D equipment footprints (machines, boilers, lathes, transformers, shelves, desks!)
    if (grid.propColliders && grid.propColliders.length > 0) {
      for (const r of grid.propColliders) {
        const tl = toPx(r.minX, r.minZ);
        const br = toPx(r.maxX, r.maxZ);
        const rw = Math.max(2.5, br.x - tl.x);
        const rh = Math.max(2.5, br.y - tl.y);
        // Skip tiny clutter dots that would blur the blueprint
        if (rw * rh < 14) continue;
        // Skip huge outer boundary colliders if any
        if (rw > 180 || rh > 180) continue;

        const cx = (tl.x + br.x) * 0.5;
        const cy = (tl.y + br.y) * 0.5;
        const cellX = Math.max(0, Math.min(grid.width - 1, Math.floor(cx / CELL_PX)));
        const cellZ = Math.max(0, Math.min(grid.height - 1, Math.floor(cy / CELL_PX)));
        const zId = grid.zones[cellZ * grid.width + cellX] ?? 'corridor';
        const tint = ZONE_COLORS[zId] ?? '#8ea4b0';

        // Solid CAD machine block
        ctx.fillStyle = 'rgba(13, 24, 30, 0.88)';
        ctx.fillRect(tl.x, tl.y, rw, rh);
        ctx.fillStyle = `${tint}26`;
        ctx.fillRect(tl.x, tl.y, rw, rh);

        ctx.strokeStyle = 'rgba(218, 224, 214, 0.42)';
        ctx.lineWidth = rw > 12 || rh > 12 ? 1.05 : 0.75;
        ctx.strokeRect(tl.x, tl.y, rw, rh);

        // Engineering X-diagonal drafting cross on major units
        if (rw >= 9 && rh >= 9) {
          ctx.strokeStyle = 'rgba(218, 224, 214, 0.16)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(tl.x + 1, tl.y + 1);
          ctx.lineTo(tl.x + rw - 1, tl.y + rh - 1);
          ctx.moveTo(tl.x + rw - 1, tl.y + 1);
          ctx.lineTo(tl.x + 1, tl.y + rh - 1);
          ctx.stroke();
        }
        // Subtle inner rim for large blast furnaces / transformers
        if (rw >= 18 && rh >= 18) {
          ctx.strokeStyle = `${tint}70`;
          ctx.lineWidth = 0.8;
          ctx.strokeRect(tl.x + 2.5, tl.y + 2.5, rw - 5, rh - 5);
        }
      }
    }

    // 5e. Overhead pipe trunks (warm steam & cool water lines)
    ctx.save();
    for (const pipe of PIPE_RUNS) {
      const p1x = (pipe.ax - minCx + 0.5) * CELL_PX;
      const p1y = (pipe.az - minCz + 0.5) * CELL_PX;
      const p2x = (pipe.bx - minCx + 0.5) * CELL_PX;
      const p2y = (pipe.bz - minCz + 0.5) * CELL_PX;
      ctx.strokeStyle =
        pipe.kind === 'warm' ? 'rgba(208, 128, 72, 0.42)' : 'rgba(84, 162, 194, 0.40)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();

      // Flange tick marks along pipe run
      ctx.setLineDash([]);
      ctx.lineWidth = 1.2;
      const len = Math.hypot(p2x - p1x, p2y - p1y);
      const nx = (p2y - p1y) / (len || 1);
      const ny = -(p2x - p1x) / (len || 1);
      for (let t = 28; t < len - 18; t += 44) {
        const fx = p1x + ((p2x - p1x) * t) / len;
        const fy = p1y + ((p2y - p1y) * t) / len;
        ctx.beginPath();
        ctx.moveTo(fx - nx * 2.6, fy - ny * 2.6);
        ctx.lineTo(fx + nx * 2.6, fy + ny * 2.6);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5f. Structural H-beam pillars
    if (grid.pillars) {
      for (const pl of grid.pillars) {
        const p = toPx(pl.x, pl.z);
        const s = pl.tall ? 5.6 : 4.2;
        ctx.fillStyle = '#070f13';
        ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        ctx.strokeStyle = 'rgba(232, 224, 210, 0.62)';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        ctx.beginPath();
        ctx.moveTo(p.x - s * 0.5, p.y - s * 0.5);
        ctx.lineTo(p.x + s * 0.5, p.y + s * 0.5);
        ctx.stroke();
      }
    }

    // 5g. Sparking electrical panel hazard ticks
    if (grid.sparkBoxes) {
      ctx.strokeStyle = 'rgba(240, 184, 72, 0.68)';
      ctx.lineWidth = 1.0;
      for (const sb of grid.sparkBoxes) {
        const p = toPx(sb.x, sb.z);
        ctx.beginPath();
        ctx.moveTo(p.x - 1.5, p.y - 3.5);
        ctx.lineTo(p.x + 1.5, p.y - 0.5);
        ctx.lineTo(p.x - 0.8, p.y + 0.2);
        ctx.lineTo(p.x + 1.8, p.y + 3.5);
        ctx.stroke();
      }
    }

    // 5h. Steam vent nozzle ticks
    if (grid.steamVents) {
      ctx.strokeStyle = 'rgba(186, 214, 224, 0.45)';
      ctx.lineWidth = 0.9;
      for (const sv of grid.steamVents) {
        const p = toPx(sv.x, sv.z);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + sv.dirX * 7, p.y + sv.dirZ * 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // 6. Double-line architectural masonry wall outlines (crisp edges separating rooms from concrete)
  // Outer bevel stroke
  ctx.strokeStyle = 'rgba(130, 170, 184, 0.35)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (let z = 1; z < grid.height - 1; z++) {
    for (let x = 1; x < grid.width - 1; x++) {
      if (grid.walls[z * grid.width + x] !== 0) continue;
      const px = x * CELL_PX;
      const py = z * CELL_PX;
      if (grid.walls[(z - 1) * grid.width + x] === 1) {
        ctx.moveTo(px, py); ctx.lineTo(px + CELL_PX, py);
      }
      if (grid.walls[(z + 1) * grid.width + x] === 1) {
        ctx.moveTo(px, py + CELL_PX); ctx.lineTo(px + CELL_PX, py + CELL_PX);
      }
      if (grid.walls[z * grid.width + (x - 1)] === 1) {
        ctx.moveTo(px, py); ctx.lineTo(px, py + CELL_PX);
      }
      if (grid.walls[z * grid.width + (x + 1)] === 1) {
        ctx.moveTo(px + CELL_PX, py); ctx.lineTo(px + CELL_PX, py + CELL_PX);
      }
    }
  }
  ctx.stroke();

  // Sharp inner chalk drafting edge
  ctx.strokeStyle = 'rgba(232, 224, 208, 0.78)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // 7. Subtle sector structural axis callout lines & transit arrows
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 190, 202, 0.14)';
  ctx.lineWidth = 0.8;
  ctx.setLineDash([4, 6]);
  // Major East-West corridor centerline
  ctx.beginPath();
  ctx.moveTo((3 - minCx) * CELL_PX, (9.0 - minCz) * CELL_PX);
  ctx.lineTo((27 - minCx) * CELL_PX, (9.0 - minCz) * CELL_PX);
  ctx.moveTo((3 - minCx) * CELL_PX, (25.0 - minCz) * CELL_PX);
  ctx.lineTo((27 - minCx) * CELL_PX, (25.0 - minCz) * CELL_PX);
  // Central chase axis through Узел КИПиА
  ctx.moveTo((27.5 - minCx) * CELL_PX, (16.0 - minCz) * CELL_PX);
  ctx.lineTo((44.0 - minCx) * CELL_PX, (16.0 - minCz) * CELL_PX);
  ctx.stroke();
  ctx.restore();

  // Floor stencil arrows for key flow paths
  const drawChevron = (cx: number, cz: number, dirX: number, dirZ: number, color: string) => {
    const x = (cx - minCx + 0.5) * CELL_PX;
    const y = (cz - minCz + 0.5) * CELL_PX;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dirZ, dirX));
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(2, 0);
    ctx.lineTo(-4, 4);
    ctx.moveTo(0, -4);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();
  };
  drawChevron(29.5, 15.5, 1, 0, 'rgba(203, 178, 255, 0.52)');
  drawChevron(41.5, 15.5, 1, 0, 'rgba(126, 227, 166, 0.52)');
  drawChevron(57.5, 26.5, 1, 0, 'rgba(227, 93, 82, 0.65)');
  drawChevron(14.5, 24.5, 0, 1, 'rgba(126, 227, 166, 0.42)');

  return canvas;
}

/** Draw the technical blueprint outer sheet frame (coordinates, title block, compass rose, scale bar). */
function drawBlueprintSheetFrame(
  ctx: CanvasRenderingContext2D,
  grid: MapGridInfo,
  totalW: number,
  totalH: number,
) {
  ctx.fillStyle = '#050b0e';
  ctx.fillRect(0, 0, totalW, totalH);

  const gw = grid.width * CELL_PX;
  const gh = grid.height * CELL_PX;

  // Inner drafting border
  ctx.strokeStyle = 'rgba(186, 206, 212, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(PAD_L - 1, PAD_T - 1, gw + 2, gh + 2);

  // Outer ГОСТ sheet border
  ctx.strokeStyle = 'rgba(186, 206, 212, 0.24)';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(6, 6, totalW - 12, totalH - 12);

  // Corner registration crosshairs
  const corners = [
    [14, 14],
    [totalW - 14, 14],
    [14, totalH - 14],
    [totalW - 14, totalH - 14],
  ];
  ctx.strokeStyle = 'rgba(196, 150, 80, 0.5)';
  ctx.lineWidth = 1.0;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 5, cy);
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx, cy + 5);
    ctx.stroke();
  }

  // Coordinate ticks & Cyrillic/numeric grid indices (every 4 cells = 16m)
  ctx.font = '600 9.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(176, 198, 206, 0.68)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let colIdx = 0;
  for (let x = 2; x < grid.width; x += 4) {
    const px = PAD_L + (x + 0.5) * CELL_PX;
    const ch = CYR_COLS[colIdx % CYR_COLS.length];
    ctx.fillText(ch, px, 17);
    ctx.strokeStyle = 'rgba(176, 198, 206, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, PAD_T - 5);
    ctx.lineTo(px, PAD_T);
    ctx.moveTo(px, PAD_T + gh);
    ctx.lineTo(px, PAD_T + gh + 4);
    ctx.stroke();
    colIdx++;
  }

  let rowNum = 1;
  for (let z = 2; z < grid.height; z += 4) {
    const py = PAD_T + (z + 0.5) * CELL_PX;
    ctx.fillText(String(rowNum), 20, py);
    ctx.strokeStyle = 'rgba(176, 198, 206, 0.28)';
    ctx.beginPath();
    ctx.moveTo(PAD_L - 5, py);
    ctx.lineTo(PAD_L, py);
    ctx.moveTo(PAD_L + gw, py);
    ctx.lineTo(PAD_L + gw + 4, py);
    ctx.stroke();
    rowNum++;
  }

  // Bottom strip: Compass Rose (left) + Meter Scale Bar (center) + Soviet ГОСТ Title Block (right)
  const barY = PAD_T + gh + 8;
  const barH = PAD_B - 18;

  // 1) Compass Rose
  const compX = PAD_L + 22;
  const compY = barY + barH * 0.5;
  ctx.save();
  ctx.translate(compX, compY);
  ctx.strokeStyle = 'rgba(196, 150, 80, 0.55)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  // North needle (bright ochre)
  ctx.fillStyle = '#d9a452';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  // South needle
  ctx.fillStyle = 'rgba(176, 198, 206, 0.42)';
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 8px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#e6ddd0';
  ctx.fillText('С', 0, -17);
  ctx.restore();

  // 2) Meter scale bar (4 cells = 16m, 10 cells = 40m -> exact px)
  const scaleX = PAD_L + 66;
  const scaleY = barY + barH * 0.54;
  const bar40m = 10 * CELL_PX;
  ctx.strokeStyle = 'rgba(220, 228, 232, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.fillStyle = 'rgba(220, 228, 232, 0.72)';
  // Alternating checkerboard scale segments (4 × 10m = 40m)
  for (let s = 0; s < 4; s++) {
    const sx = scaleX + s * (bar40m / 4);
    const sw = bar40m / 4;
    if (s % 2 === 0) ctx.fillRect(sx, scaleY - 3, sw, 4);
    ctx.strokeRect(sx, scaleY - 3, sw, 4);
  }
  ctx.font = '500 8.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(186, 206, 212, 0.78)';
  ctx.textAlign = 'center';
  ctx.fillText('0', scaleX, scaleY + 10);
  ctx.fillText('20 м', scaleX + bar40m * 0.5, scaleY + 10);
  ctx.fillText('40 м', scaleX + bar40m, scaleY + 10);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(196, 150, 80, 0.85)';
  ctx.fillText('МАСШТАБ 1:250 · СЕТКА 4 м', scaleX, scaleY - 12);

  // 3) Pipe & structural micro-key
  const keyX = scaleX + bar40m + 38;
  ctx.font = '500 8.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(176, 198, 206, 0.7)';
  ctx.strokeStyle = 'rgba(208, 128, 72, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 3]);
  ctx.beginPath(); ctx.moveTo(keyX, scaleY - 8); ctx.lineTo(keyX + 20, scaleY - 8); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('Пар', keyX + 25, scaleY - 8);

  ctx.strokeStyle = 'rgba(84, 162, 194, 0.75)';
  ctx.setLineDash([5, 3]);
  ctx.beginPath(); ctx.moveTo(keyX, scaleY + 5); ctx.lineTo(keyX + 20, scaleY + 5); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('Вода', keyX + 25, scaleY + 5);

  ctx.strokeStyle = 'rgba(218, 174, 72, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(keyX + 68, scaleY - 8); ctx.lineTo(keyX + 88, scaleY - 8); ctx.stroke();
  ctx.fillText('Кран 25 т', keyX + 93, scaleY - 8);

  ctx.fillStyle = 'rgba(56, 138, 174, 0.5)';
  ctx.strokeStyle = 'rgba(110, 198, 224, 0.65)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(keyX + 78, scaleY + 5, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(176, 198, 206, 0.7)';
  ctx.fillText('Лужи', keyX + 93, scaleY + 5);

  // 4) Soviet ГОСТ 2.104 Title Block (right corner)
  const tbW = 376;
  const tbX = PAD_L + gw - tbW;
  const tbY = barY + 1;
  const tbH = barH - 2;
  ctx.fillStyle = 'rgba(10, 18, 22, 0.92)';
  ctx.fillRect(tbX, tbY, tbW, tbH);
  ctx.strokeStyle = 'rgba(196, 150, 80, 0.52)';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(tbX, tbY, tbW, tbH);
  // Divider lines
  ctx.strokeStyle = 'rgba(186, 206, 212, 0.25)';
  ctx.beginPath();
  ctx.moveTo(tbX + 186, tbY);
  ctx.lineTo(tbX + 186, tbY + tbH);
  ctx.moveTo(tbX, tbY + tbH * 0.5);
  ctx.lineTo(tbX + tbW, tbY + tbH * 0.5);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e6ddd0';
  ctx.font = '700 10px "IBM Plex Mono", monospace';
  ctx.fillText('ЗАВОД №13 · ПЛАН ЭВАКУАЦИИ', tbX + 8, tbY + tbH * 0.27);
  ctx.fillStyle = 'rgba(176, 198, 206, 0.72)';
  ctx.font = '500 8.5px "IBM Plex Mono", monospace';
  ctx.fillText('ЧЕРТЁЖ П-13/07 · ГОСТ 2.104', tbX + 8, tbY + tbH * 0.76);

  ctx.fillStyle = '#d9a452';
  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.fillText('24.10.2007 · 03:17', tbX + 194, tbY + tbH * 0.27);
  ctx.fillStyle = 'rgba(176, 198, 206, 0.65)';
  ctx.font = '500 8.5px "IBM Plex Mono", monospace';
  ctx.fillText('ИНВ. № 0417-Б · КОРПУС 1–3', tbX + 194, tbY + tbH * 0.76);
}

function buildZoneCellsCache(grid: MapGridInfo): Map<ZoneId, number[]> {
  const map = new Map<ZoneId, number[]>();
  const { width, height, walls, zones } = grid;
  for (let z = 0; z < height; z++) {
    const rowOff = z * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      if (walls[idx] !== 0) continue;
      const zone = zones[idx];
      if (!zone || zone === 'corridor') continue;
      let list = map.get(zone);
      if (!list) {
        list = [];
        map.set(zone, list);
      }
      list.push(x * CELL_PX, z * CELL_PX);
    }
  }
  return map;
}

/** Draw all live tactical entities onto a world-aligned context (scale = 1 => CELL_PX per cell). */
function drawDynamicOverlay(
  ctx: CanvasRenderingContext2D,
  mapData: MapSnapshot,
  grid: MapGridInfo,
  fullLabels: boolean,
  layers: LayerState,
  hoverZone: ZoneId | null,
  zoneCells?: Map<ZoneId, number[]>,
) {
  const minCx = grid.minCx ?? 0;
  const minCz = grid.minCz ?? 0;
  const pxPerM = CELL_PX / grid.cellSize;
  const toPx = (wx: number, wz: number) => ({
    x: (wx + (0.5 - minCx) * grid.cellSize) * pxPerM,
    y: (wz + (0.5 - minCz) * grid.cellSize) * pxPerM,
  });

  // Hover room highlight (expanded blueprint only, O(room cells) cached lookup)
  if (fullLabels && hoverZone && hoverZone !== 'corridor') {
    const base = ZONE_COLORS[hoverZone] ?? '#c49650';
    const coords = zoneCells?.get(hoverZone);
    if (coords && coords.length > 0) {
      ctx.save();
      ctx.fillStyle = `${base}22`;
      for (let i = 0; i < coords.length; i += 2) {
        ctx.fillRect(coords[i], coords[i + 1], CELL_PX, CELL_PX);
      }
      ctx.restore();
    }
  }

  // Live Main Hall gantry crane bridge rolling on rails
  if (layers.equipment) {
    const craneY = toPx(mapData.craneX, mapData.craneZ).y;
    const craneTrolleyX = toPx(mapData.craneX, mapData.craneZ).x;
    const railL = (12.2 - minCx) * CELL_PX;
    const railR = (17.8 - minCx) * CELL_PX;
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 180, 74, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(railL - 2, craneY - 2.5);
    ctx.lineTo(railR + 2, craneY - 2.5);
    ctx.moveTo(railL - 2, craneY + 2.5);
    ctx.lineTo(railR + 2, craneY + 2.5);
    ctx.stroke();
    // Trolley hoist carriage
    ctx.fillStyle = '#091014';
    ctx.fillRect(craneTrolleyX - 4.5, craneY - 4.5, 9, 9);
    ctx.strokeStyle = '#f0c25a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(craneTrolleyX - 4.5, craneY - 4.5, 9, 9);
    ctx.restore();
  }

  // Room typography stamps (drawn beneath dynamic markers so icons always pop clearly)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const rm of ROOM_DIRECTORY) {
    const lx = (rm.cx - minCx + 0.5) * CELL_PX;
    const ly = (rm.cz - minCz + 0.5) * CELL_PX;
    if (fullLabels) {
      // Sector badge tag above name
      ctx.font = '600 7.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = rm.accent ?? 'rgba(182, 204, 212, 0.72)';
      ctx.fillText(rm.code, lx, ly - 10.5);

      // Backing plate for razor-sharp legibility over machines
      ctx.font = '700 10.5px "Manrope", sans-serif';
      const tw = ctx.measureText(rm.name).width;
      ctx.fillStyle = 'rgba(6, 12, 16, 0.82)';
      ctx.fillRect(lx - tw * 0.5 - 4, ly - 6.5, tw + 8, 14);
      ctx.strokeStyle = 'rgba(220, 228, 232, 0.14)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(lx - tw * 0.5 - 4, ly - 6.5, tw + 8, 14);
      ctx.fillStyle = rm.accent ?? '#eee6d8';
      ctx.fillText(rm.name, lx, ly + 0.6);

      // Micro role subtitle
      ctx.font = '500 6.8px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(176, 194, 202, 0.68)';
      ctx.fillText(rm.subtitle, lx, ly + 12.2);
    } else {
      ctx.font = '700 8px "IBM Plex Mono", monospace';
      const tw = ctx.measureText(rm.short).width;
      ctx.fillStyle = 'rgba(6, 12, 16, 0.78)';
      ctx.fillRect(lx - tw * 0.5 - 2.5, ly - 5, tw + 5, 10);
      ctx.fillStyle = rm.accent ?? '#e6ddd0';
      ctx.fillText(rm.short, lx, ly + 0.4);
    }
  }
  ctx.restore();

  // Items layer: lockers, steam valves, tapes, notes, batteries
  if (layers.items) {
    // Lockers (recessed metal cabinets)
    for (const l of mapData.lockers) {
      const p = toPx(l.x, l.z);
      ctx.fillStyle = '#18242b';
      ctx.fillRect(p.x - 2.8, p.y - 2.8, 5.6, 5.6);
      ctx.strokeStyle = 'rgba(222, 226, 218, 0.62)';
      ctx.lineWidth = 0.85;
      ctx.strokeRect(p.x - 2.8, p.y - 2.8, 5.6, 5.6);
    }

    // Steam blast valves (cyan wheel ⊕ + directional jet corridor preview / active barrier)
    for (const v of mapData.steamValves) {
      const p = toPx(v.x, v.z);
      const ready = v.cooldown <= 0.05;
      if (typeof v.dirX === 'number' && typeof v.dirZ === 'number') {
        const end = toPx(v.x + v.dirX * 6.8, v.z + v.dirZ * 6.8);
        ctx.save();
        ctx.strokeStyle = v.active
          ? 'rgba(176, 238, 255, 0.88)'
          : ready
          ? 'rgba(114, 224, 255, 0.38)'
          : 'rgba(120, 146, 158, 0.2)';
        ctx.lineWidth = v.active ? 7.5 : 2.2;
        if (!v.active) ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = v.active ? '#ffffff' : ready ? '#72e0ff' : 'rgba(120, 146, 158, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, fullLabels ? 4.4 : 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3.2, 0); ctx.lineTo(3.2, 0);
      ctx.moveTo(0, -3.2); ctx.lineTo(0, 3.2);
      ctx.stroke();
      ctx.restore();
    }

    // Notes (folded paper sheet)
    for (const n of mapData.notes) {
      const p = toPx(n.x, n.z);
      ctx.fillStyle = n.read ? 'rgba(150, 166, 174, 0.42)' : '#e6ddd0';
      ctx.fillRect(p.x - 2.3, p.y - 2.9, 4.6, 5.8);
      if (!n.read) {
        ctx.fillStyle = '#091014';
        ctx.fillRect(p.x - 1.3, p.y - 1.3, 2.6, 0.7);
        ctx.fillRect(p.x - 1.3, p.y + 0.5, 2.6, 0.7);
      }
    }

    // Batteries (small teal cell)
    for (const b of mapData.batteries) {
      if (b.collected) continue;
      const p = toPx(b.x, b.z);
      ctx.fillStyle = '#5ee2d2';
      ctx.fillRect(p.x - 2.0, p.y - 3.0, 4.0, 6.0);
      ctx.fillStyle = '#d4fff8';
      ctx.fillRect(p.x - 1.0, p.y - 4.0, 2.0, 1.2);
    }

    // Cassettes (dual-reel tape glyph)
    for (const tp of mapData.tapes) {
      const p = toPx(tp.x, tp.z);
      const rw = fullLabels ? 9.5 : 7.5;
      const rh = fullLabels ? 6.2 : 5.0;
      ctx.fillStyle = tp.played ? '#529a72' : '#c49650';
      ctx.fillRect(p.x - rw * 0.5, p.y - rh * 0.5, rw, rh);
      ctx.fillStyle = '#081014';
      ctx.beginPath();
      ctx.arc(p.x - rw * 0.22, p.y, 1.15, 0, Math.PI * 2);
      ctx.arc(p.x + rw * 0.22, p.y, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Blast doors (always visible — architectural steel twin-leaf gate)
  for (const d of mapData.blastDoors) {
    const p = toPx(d.x, d.z);
    const dw = Math.max(4.5, d.width * pxPerM);
    const dh = Math.max(11, d.depth * pxPerM);
    ctx.save();
    if (d.open) {
      ctx.strokeStyle = 'rgba(110, 214, 152, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(p.x - dw * 0.5, p.y - dh * 0.5, dw, dh);
      ctx.setLineDash([]);
      // Retracted leaf bars
      ctx.fillStyle = '#6fe39c';
      ctx.fillRect(p.x - dw * 0.65, p.y - dh * 0.56, dw * 1.3, 3.0);
      ctx.fillRect(p.x - dw * 0.65, p.y + dh * 0.56 - 3.0, dw * 1.3, 3.0);
    } else {
      ctx.fillStyle = '#d4493b';
      ctx.fillRect(p.x - dw * 0.65, p.y - dh * 0.52, dw * 1.3, dh * 1.04);
      ctx.strokeStyle = '#ffccc4';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(p.x - dw * 0.65, p.y - dh * 0.52, dw * 1.3, dh * 1.04);
      // Center lock cross
      ctx.strokeStyle = '#120808';
      ctx.beginPath();
      ctx.moveTo(p.x - dw * 0.65, p.y);
      ctx.lineTo(p.x + dw * 0.65, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Interactive twin-leaf compartment doors (dashed when open, amber steel bar when shut)
  if (mapData.compartmentDoors) {
    for (const cd of mapData.compartmentDoors) {
      const p = toPx(cd.x, cd.z);
      const isHoriz = cd.axis === 'z';
      const w = isHoriz ? Math.max(10, cd.width * pxPerM) : Math.max(3.6, cd.width * pxPerM);
      const h = isHoriz ? Math.max(3.6, cd.depth * pxPerM) : Math.max(10, cd.depth * pxPerM);
      ctx.save();
      if (cd.open) {
        ctx.strokeStyle = 'rgba(114, 196, 156, 0.56)';
        ctx.lineWidth = 1.05;
        ctx.setLineDash([2.5, 2.5]);
        ctx.strokeRect(p.x - w * 0.5, p.y - h * 0.5, w, h);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = '#d98c36';
        ctx.fillRect(p.x - w * 0.5, p.y - h * 0.5, w, h);
        ctx.strokeStyle = '#ffe5b8';
        ctx.lineWidth = 0.95;
        ctx.strokeRect(p.x - w * 0.5, p.y - h * 0.5, w, h);
      }
      ctx.restore();
    }
  }

  // Surveillance CCTV cameras (lens-cone wedges + numbered camera dots) & Dispatch console
  if (layers.cameras) {
    if (mapData.cctvConsole) {
      const cp = toPx(mapData.cctvConsole.x, mapData.cctvConsole.z);
      ctx.save();
      ctx.fillStyle = '#10261e';
      ctx.strokeStyle = '#6fe39c';
      ctx.lineWidth = 1.4;
      ctx.fillRect(cp.x - 5.5, cp.y - 4, 11, 8);
      ctx.strokeRect(cp.x - 5.5, cp.y - 4, 11, 8);
      ctx.fillStyle = '#6fe39c';
      ctx.fillRect(cp.x - 3, cp.y - 1.5, 6, 3);
      if (fullLabels) {
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a5f5c6';
        ctx.fillText('ПУЛЬТ ТВ', cp.x, cp.y - 8);
      }
      ctx.restore();
    }
    if (mapData.cctvCameras) {
      for (let i = 0; i < mapData.cctvCameras.length; i++) {
        const cam = mapData.cctvCameras[i];
        const p = toPx(cam.x, cam.z);
        const dirAngle = Math.atan2(Math.cos(cam.rotY), Math.sin(cam.rotY));
        const coneLen = fullLabels ? 26 : 16;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = 'rgba(114, 224, 255, 0.14)';
        ctx.strokeStyle = 'rgba(114, 224, 255, 0.42)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, coneLen, dirAngle - 0.52, dirAngle + 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#72e0ff';
        ctx.strokeStyle = '#071216';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, fullLabels ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (fullLabels) {
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#b9f0ff';
          ctx.fillText(`${i + 1}`, 0, -5.5);
        }
        ctx.restore();
      }
    }
  }

  // Highlight Sector-0 archive marker when unlocked or discovered
  if (mapData.secretDoorOpen && mapData.secretDisk) {
    const sp = toPx(mapData.secretDisk.x, mapData.secretDisk.z);
    ctx.save();
    ctx.strokeStyle = '#68b8c9';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, fullLabels ? 9 : 6, 0, Math.PI * 2);
    ctx.stroke();
    if (fullLabels) {
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8ee3f2';
      ctx.fillText(mapData.secretDisk.collected ? 'СЕК-0 (ВЗЯТ)' : 'СЕК-0: ДИСК', sp.x, sp.y - 12);
    }
    ctx.restore();
  }

  // Objectives layer (BFS route, fuses, relays, trap parts, КИПиА puzzle, Press ЭП-13, breaker, gate, Shaft -2)
  if (layers.objectives) {
    // Live dashed BFS route to active objective
    if (mapData.routeCells && mapData.routeCells.length > 0) {
      ctx.save();
      ctx.strokeStyle = mapData.denisKilled ? 'rgba(228, 92, 82, 0.92)' : 'rgba(222, 174, 86, 0.88)';
      ctx.lineWidth = fullLabels ? 2.5 : 2.1;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -(mapData.simTime * 18);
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

      // Target reticle at end of path
      const endC = mapData.routeCells[mapData.routeCells.length - 1];
      const ep = toPx(endC.cx * grid.cellSize, endC.cz * grid.cellSize);
      const pulse = 1 + Math.sin(mapData.simTime * 5) * 0.18;
      ctx.setLineDash([]);
      ctx.strokeStyle = mapData.denisKilled ? '#ff695e' : '#f0c46c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, (fullLabels ? 11 : 9) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Узел КИПиА puzzle internals (valves I-IV, pressure clue plaques, safe/gear)
    // Never color individual valves green before puzzleSolved so the math puzzle stays unspoiled!
    for (let i = 0; i < mapData.puzzleValves.length; i++) {
      const pv = mapData.puzzleValves[i];
      const p = toPx(pv.x, pv.z);
      const solved = mapData.puzzleSolved;
      ctx.strokeStyle = solved ? '#6fe39c' : '#cbb2ff';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      if (fullLabels) {
        ctx.fillStyle = solved ? '#6fe39c' : '#d8c8ff';
        ctx.font = '700 6.8px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(['I', 'II', 'III', 'IV'][i] ?? '', p.x, p.y - 7);
      }
    }
    for (const pc of mapData.puzzleClues) {
      const p = toPx(pc.x, pc.z);
      ctx.fillStyle = pc.found ? 'rgba(111, 227, 156, 0.55)' : '#e6d8ff';
      ctx.fillRect(p.x - 2.4, p.y - 2.4, 4.8, 4.8);
    }
    if (!mapData.puzzleGear.collected) {
      const gp = toPx(mapData.puzzleGear.x, mapData.puzzleGear.z);
      ctx.strokeStyle = '#f0c46c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, 4.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    const mp = toPx(mapData.puzzleMech.x, mapData.puzzleMech.z);
    ctx.strokeStyle = mapData.eastUnlocked ? '#6fe39c' : '#cbb2ff';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(mp.x - 4.2, mp.y - 4.2, 8.4, 8.4);

    // Fuses (К-1, Р-2, Н-3, П-4, Г-5, Л-6)
    for (const f of mapData.fuses) {
      if (f.collected) continue;
      const p = toPx(f.x, f.z);
      const r = fullLabels ? 7.2 : 6.0;
      ctx.fillStyle = 'rgba(224, 179, 99, 0.25)';
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8ba62';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#181004';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#090c0e';
      ctx.font = '700 7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.code, p.x, p.y + 0.4);
    }

    // Thermal relays (Р-С, Р-Т, Р-П)
    for (const rel of mapData.relays) {
      const p = toPx(rel.x, rel.z);
      const sz = fullLabels ? 10 : 8.5;
      ctx.fillStyle = rel.active ? '#6fe39c' : '#e08a42';
      ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      ctx.strokeStyle = '#081014';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      if (fullLabels) {
        ctx.fillStyle = '#e6ddd0';
        ctx.font = '700 7.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(rel.code, p.x, p.y - sz * 0.5 - 5.5);
      }
    }

    // Trap parts (В-Э, К-400, КП-1)
    for (const tp of mapData.trapParts) {
      if (tp.collected) continue;
      const p = toPx(tp.x, tp.z);
      const r = fullLabels ? 6.8 : 5.8;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#6fe39c';
      ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      ctx.strokeStyle = '#081014';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      ctx.restore();
      if (fullLabels) {
        ctx.fillStyle = '#baf7d0';
        ctx.font = '700 7.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(tp.code, p.x, p.y - r - 5);
      }
    }

    // Press ЭП-13 HV hazard bay
    const pressPt = toPx(mapData.pressX, mapData.pressZ);
    ctx.save();
    ctx.fillStyle = mapData.denisKilled
      ? 'rgba(111, 227, 156, 0.14)'
      : mapData.trapArmed
      ? 'rgba(255, 222, 128, 0.2)'
      : 'rgba(217, 83, 79, 0.16)';
    ctx.beginPath();
    ctx.arc(pressPt.x, pressPt.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mapData.denisKilled
      ? '#6fe39c'
      : mapData.trapArmed
      ? '#f7e6b5'
      : 'rgba(224, 156, 86, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(pressPt.x, pressPt.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(pressPt.x, pressPt.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eee6d8';
    ctx.font = '700 7.8px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ЭП-13', pressPt.x, pressPt.y + 0.5);
    if (fullLabels && mapData.denisKilled) {
      ctx.fillStyle = '#f0a23a';
      ctx.font = '700 6.8px "IBM Plex Mono", monospace';
      ctx.fillText('ПЕРЕГРУЗ', pressPt.x, pressPt.y + 24);
    }
    ctx.restore();

    // Main Breaker switchboard
    const brk = toPx(mapData.breakerX, mapData.breakerZ);
    ctx.fillStyle = mapData.powerRestored ? '#6fe39c' : '#e8b65c';
    ctx.fillRect(brk.x - 5.5, brk.y - 5.5, 11, 11);
    ctx.strokeStyle = '#081014';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(brk.x - 5.5, brk.y - 5.5, 11, 11);
    ctx.fillStyle = '#081014';
    ctx.font = '700 7.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', brk.x, brk.y + 0.5);
    if (fullLabels) {
      ctx.fillStyle = mapData.powerRestored ? '#a8f2c2' : '#f0cb80';
      ctx.font = '600 7px "IBM Plex Mono", monospace';
      ctx.fillText('ЩИТ', brk.x, brk.y - 10);
    }

    // South Gate (sealed red until Denis defeated, then glowing green escape ending!)
    const gate = toPx(mapData.gateX, mapData.gateZ);
    if (mapData.denisKilled) {
      const pRing = 1 + Math.sin(mapData.simTime * 5.2) * 0.22;
      ctx.strokeStyle = 'rgba(111, 227, 156, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(gate.x - 19 * pRing, gate.y - 7.5 * pRing, 38 * pRing, 15 * pRing);
    }
    ctx.fillStyle = mapData.denisKilled ? '#39a86b' : '#c43b30';
    ctx.fillRect(gate.x - 16, gate.y - 4.5, 32, 9);
    ctx.strokeStyle = mapData.denisKilled ? '#d4ffe3' : '#ffe0d6';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(gate.x - 16, gate.y - 4.5, 32, 9);
    if (fullLabels) {
      ctx.fillStyle = mapData.denisKilled ? '#d4ffe3' : '#ffd6cf';
      ctx.font = '700 6.8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mapData.denisKilled ? 'ПОБЕГ' : 'ВЫХОД', gate.x, gate.y + 0.5);
    }

    // Shaft −2 deep beacon
    const dsc = toPx(mapData.descentX, mapData.descentZ);
    if (mapData.denisKilled) {
      const pRing = 1 + Math.sin(mapData.simTime * 6) * 0.25;
      ctx.strokeStyle = 'rgba(255, 92, 82, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(dsc.x, dsc.y, 11 * pRing, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = mapData.denisKilled ? '#e6473b' : 'rgba(184, 50, 40, 0.55)';
    ctx.beginPath();
    ctx.arc(dsc.x, dsc.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2e8df';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (fullLabels && mapData.denisKilled) {
      ctx.fillStyle = '#ffb5ae';
      ctx.font = '700 6.8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ШАХТА −2', dsc.x, dsc.y - 14);
    }
  }

  // Denis live trail, alert pulse, facing vector & callout badge
  if (mapData.denisVisible) {
    const isM = mapData.denisForm === 'monster';
    const isHunt = mapData.denisState === 'hunt';
    const isSearch = mapData.denisState === 'search' || mapData.denisState === 'investigate';

    // Fading breadcrumb movement trail
    if (mapData.denisTrail.length > 1) {
      for (let i = 1; i < mapData.denisTrail.length; i++) {
        const a = toPx(mapData.denisTrail[i - 1].x, mapData.denisTrail[i - 1].z);
        const b = toPx(mapData.denisTrail[i].x, mapData.denisTrail[i].z);
        const frac = i / mapData.denisTrail.length;
        ctx.strokeStyle = `rgba(235, 76, 64, ${0.12 + frac * 0.52})`;
        ctx.lineWidth = 1.0 + frac * 1.4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    const dp = toPx(mapData.denisX, mapData.denisZ);
    const baseR = isM ? 7.8 : 6.4;
    const pulse = 1 + Math.sin(mapData.simTime * (isHunt ? 9.5 : 4.2)) * (isHunt ? 0.35 : 0.16);

    // State halo ring
    ctx.strokeStyle = isHunt
      ? 'rgba(255, 72, 60, 0.88)'
      : isSearch
      ? 'rgba(242, 162, 68, 0.72)'
      : 'rgba(220, 74, 62, 0.45)';
    ctx.lineWidth = isHunt ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, (baseR + 4.8) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Direction tick (engine denisYaw = atan2(dx, dz))
    const dfx = Math.sin(mapData.denisYaw);
    const dfz = Math.cos(mapData.denisYaw);
    ctx.strokeStyle = '#ffccc4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dp.x + dfx * (baseR - 1), dp.y + dfz * (baseR - 1));
    ctx.lineTo(dp.x + dfx * (baseR + 6), dp.y + dfz * (baseR + 6));
    ctx.stroke();

    // Main marker
    ctx.fillStyle = isHunt ? '#ff3c30' : '#d4493b';
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, baseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3ef';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Callout badge on full blueprint
    if (fullLabels) {
      const distM = Math.round(Math.hypot(mapData.denisX - mapData.playerX, mapData.denisZ - mapData.playerZ));
      const stateTxt = isHunt ? 'ПОГОНЯ' : isSearch ? 'ПОИСК' : 'ПАТРУЛЬ';
      const labelTxt = `${isM ? 'МОНСТР' : 'ДЕНИС'} · ${distM} м · ${stateTxt}`;
      ctx.font = '700 7.5px "IBM Plex Mono", monospace';
      const lw = ctx.measureText(labelTxt).width;
      const bx = Math.max(lw * 0.5 + 4, Math.min(grid.width * CELL_PX - lw * 0.5 - 4, dp.x));
      const by = dp.y - baseR - 13;
      ctx.fillStyle = 'rgba(20, 8, 8, 0.9)';
      ctx.fillRect(bx - lw * 0.5 - 4, by - 6, lw + 8, 12);
      ctx.strokeStyle = isHunt ? 'rgba(255, 86, 74, 0.85)' : 'rgba(212, 73, 59, 0.58)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx - lw * 0.5 - 4, by - 6, lw + 8, 12);
      ctx.fillStyle = isHunt ? '#ffb5ae' : '#f2c8c2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTxt, bx, by + 0.4);
    }
  }

  // Player flashlight vision cone + crisp directional arrow
  const pp = toPx(mapData.playerX, mapData.playerZ);
  ctx.save();
  ctx.translate(pp.x, pp.y);
  ctx.rotate(-mapData.playerYaw);

  // Soft flashlight cone pointing forward (-Y in local rotated coords)
  const coneLen = fullLabels ? 36 : 44;
  const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coneLen);
  coneGrad.addColorStop(0, 'rgba(244, 232, 200, 0.34)');
  coneGrad.addColorStop(1, 'rgba(244, 232, 200, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, coneLen, -Math.PI * 0.5 - 0.46, -Math.PI * 0.5 + 0.46);
  ctx.closePath();
  ctx.fill();

  // Player arrow
  const pr = fullLabels ? 8.2 : 7.5;
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = '#081014';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -pr);
  ctx.lineTo(pr * 0.74, pr * 0.78);
  ctx.lineTo(0, pr * 0.34);
  ctx.lineTo(-pr * 0.74, pr * 0.78);
  ctx.closePath();
  ctx.fill();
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
  hideMiniCard = false,
}: RadarAndMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticWorldRef = useRef<HTMLCanvasElement | null>(null);
  const staticWorldKeyRef = useRef<string>('');
  const frameCacheRef = useRef<HTMLCanvasElement | null>(null);
  const zoneCellsRef = useRef<{ key: string; map: Map<ZoneId, number[]> } | null>(null);

  const [layers, setLayers] = useState<LayerState>({
    equipment: true,
    lighting: true,
    items: true,
    objectives: true,
    cameras: true,
  });
  const [hoverInfo, setHoverInfo] = useState<{
    zone: ZoneId;
    meta: RoomMeta | null;
    coord: string;
    distM: number;
  } | null>(null);

  const fullW = useMemo(() => (grid ? grid.width * CELL_PX + PAD_L + PAD_R : 1046), [grid]);
  const fullH = useMemo(() => (grid ? grid.height * CELL_PX + PAD_T + PAD_B : 630), [grid]);

  // Ensure cached static world canvas stays in sync with grid & layer toggles
  const getStaticWorld = (g: MapGridInfo): HTMLCanvasElement => {
    const key = `${g.width}x${g.height}@${g.minCx ?? 0},${g.minCz ?? 0}|${g.propColliders?.length ?? 0}|${layers.equipment ? 1 : 0}|${layers.lighting ? 1 : 0}`;
    if (!staticWorldRef.current || staticWorldKeyRef.current !== key) {
      staticWorldRef.current = buildStaticWorldCanvas(g, layers.equipment, layers.lighting);
      staticWorldKeyRef.current = key;
    }
    return staticWorldRef.current;
  };

  // Ensure cached ГОСТ blueprint frame exists
  const getSheetFrame = (g: MapGridInfo): HTMLCanvasElement => {
    const tw = g.width * CELL_PX + PAD_L + PAD_R;
    const th = g.height * CELL_PX + PAD_T + PAD_B;
    if (!frameCacheRef.current || frameCacheRef.current.width !== tw || frameCacheRef.current.height !== th) {
      const c = document.createElement('canvas');
      c.width = tw;
      c.height = th;
      const cctx = c.getContext('2d');
      if (cctx) drawBlueprintSheetFrame(cctx, g, tw, th);
      frameCacheRef.current = c;
    }
    return frameCacheRef.current;
  };

  // Mini radar / mini zoomed blueprint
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
      bg.addColorStop(0, '#0f201a');
      bg.addColorStop(0.8, '#08120e');
      bg.addColorStop(1, '#040907');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rotated local wall silhouettes around Sanya inside radar disc
      if (mapData && grid) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
        ctx.clip();
        const maxRange = 46;
        const pxPerM = r / maxRange;
        const cosY = Math.cos(mapData.playerYaw);
        const sinY = Math.sin(mapData.playerYaw);
        ctx.fillStyle = 'rgba(105, 184, 138, 0.10)';
        const minCx = grid.minCx ?? 0;
        const minCz = grid.minCz ?? 0;
        const pCell = {
          cx: Math.round(mapData.playerX / grid.cellSize),
          cz: Math.round(mapData.playerZ / grid.cellSize),
        };
        const radCells = Math.ceil(maxRange / grid.cellSize);
        const radCellsSq = (radCells + 0.5) * (radCells + 0.5);
        const csPx = grid.cellSize * pxPerM;
        for (let dz = -radCells; dz <= radCells; dz++) {
          const dz2 = dz * dz;
          for (let dx = -radCells; dx <= radCells; dx++) {
            if (dx * dx + dz2 > radCellsSq) continue;
            const gx = pCell.cx + dx;
            const gz = pCell.cz + dz;
            const arrX = gx - minCx;
            const arrZ = gz - minCz;
            if (arrX < 0 || arrX >= grid.width || arrZ < 0 || arrZ >= grid.height) continue;
            if (grid.walls[arrZ * grid.width + arrX] === 1) continue;
            const wx = gx * grid.cellSize - mapData.playerX;
            const wz = gz * grid.cellSize - mapData.playerZ;
            const lx = wx * cosY - wz * sinY;
            const lz = wx * sinY + wz * cosY;
            const sx = cx + lx * pxPerM;
            const sy = cy + lz * pxPerM;
            ctx.fillRect(sx - csPx * 0.5, sy - csPx * 0.5, csPx + 0.5, csPx + 0.5);
          }
        }
        ctx.restore();
      }

      // Range rings & crosshair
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

      // Bezel degree ticks
      ctx.strokeStyle = 'rgba(142, 212, 170, 0.32)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const inner = i % 6 === 0 ? r - 5 : r - 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
      }

      // Cardinal ticks rotated relative to player yaw
      if (mapData) {
        const cardinals = [
          { lbl: 'С', dx: 0, dz: -1 },
          { lbl: 'В', dx: 1, dz: 0 },
          { lbl: 'Ю', dx: 0, dz: 1 },
          { lbl: 'З', dx: -1, dz: 0 },
        ];
        const cosY = Math.cos(mapData.playerYaw);
        const sinY = Math.sin(mapData.playerYaw);
        ctx.font = '700 7.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const c of cardinals) {
          const lx = c.dx * cosY - c.dz * sinY;
          const lz = c.dx * sinY + c.dz * cosY;
          ctx.fillStyle = c.lbl === 'С' ? '#e8ba62' : 'rgba(160, 212, 180, 0.6)';
          ctx.fillText(c.lbl, cx + lx * (r + 5), cy + lz * (r + 5));
        }
      }

      // Radar conic sweep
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
          const br = 4.2 + blip.strength * 2.2;
          ctx.strokeStyle = 'rgba(255, 110, 96, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(bx, by, br + 3.0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ff4136';
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff3ef';
          ctx.lineWidth = 1;
          ctx.stroke();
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
      // Zoomed high-detail tactical mini-map reusing cached static world layer
      ctx.fillStyle = '#050b0e';
      ctx.fillRect(0, 0, w, h);

      const staticWorld = getStaticWorld(grid);
      const minCx = grid.minCx ?? 0;
      const minCz = grid.minCz ?? 0;
      const pxPerM = CELL_PX / grid.cellSize;
      const pWx = (mapData.playerX + (0.5 - minCx) * grid.cellSize) * pxPerM;
      const pWz = (mapData.playerZ + (0.5 - minCz) * grid.cellSize) * pxPerM;
      const viewSpanPx = 15 * CELL_PX; // ~60m window zoomed comfortably around Sanya
      const zoomScale = Math.min(w, h) / viewSpanPx;

      ctx.save();
      ctx.translate(w * 0.5 - pWx * zoomScale, h * 0.5 - pWz * zoomScale);
      ctx.scale(zoomScale, zoomScale);
      ctx.drawImage(staticWorld, 0, 0);
      drawDynamicOverlay(ctx, mapData, grid, false, layers, null);
      ctx.restore();

      // Subtle corner vignette + N compass tag
      ctx.strokeStyle = 'rgba(196, 150, 80, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(5, 11, 14, 0.8)';
      ctx.fillRect(w * 0.5 - 7, 3, 14, 11);
      ctx.fillStyle = '#e8ba62';
      ctx.font = '700 8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('С', w * 0.5, 8.8);
    }
  }, [mode, blips, sweepAngle, mapData, grid, layers]);

  // Expanded ГОСТ engineering blueprint
  useEffect(() => {
    if (!expanded || !mapData || !grid) return;
    const canvas = fullCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = getSheetFrame(grid);
    const staticWorld = getStaticWorld(grid);
    const zKey = `${grid.width}x${grid.height}@${grid.minCx ?? 0},${grid.minCz ?? 0}`;
    if (!zoneCellsRef.current || zoneCellsRef.current.key !== zKey) {
      zoneCellsRef.current = { key: zKey, map: buildZoneCellsCache(grid) };
    }

    ctx.drawImage(frame, 0, 0);
    ctx.save();
    ctx.translate(PAD_L, PAD_T);
    ctx.beginPath();
    ctx.rect(0, 0, grid.width * CELL_PX, grid.height * CELL_PX);
    ctx.clip();
    ctx.drawImage(staticWorld, 0, 0);
    drawDynamicOverlay(ctx, mapData, grid, true, layers, hoverInfo?.zone ?? null, zoneCellsRef.current.map);
    ctx.restore();
  }, [expanded, mapData, grid, layers, hoverInfo]);

  const handleBlueprintHover = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!grid || !mapData) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const sy = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    const gx = Math.floor((sx - PAD_L) / CELL_PX);
    const gz = Math.floor((sy - PAD_T) / CELL_PX);
    if (gx < 0 || gx >= grid.width || gz < 0 || gz >= grid.height) {
      setHoverInfo(null);
      return;
    }
    const zone = grid.zones[gz * grid.width + gx] ?? 'corridor';
    const isWall = grid.walls[gz * grid.width + gx] === 1;
    if (isWall) {
      setHoverInfo(null);
      return;
    }
    const minCx = grid.minCx ?? 0;
    const minCz = grid.minCz ?? 0;
    const colCh = CYR_COLS[Math.min(CYR_COLS.length - 1, Math.floor(gx / 4))];
    const rowN = Math.floor(gz / 4) + 1;
    const wx = (gx + minCx) * grid.cellSize;
    const wz = (gz + minCz) * grid.cellSize;
    const distM = Math.round(Math.hypot(wx - mapData.playerX, wz - mapData.playerZ));
    setHoverInfo({
      zone,
      meta: ZONE_META_BY_ID[zone] ?? null,
      coord: `${colCh}-${rowN}`,
      distM,
    });
  };

  const toggleLayer = (key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const borderColor =
    dangerLevel > 0.65 ? 'rgba(184, 50, 40, 0.72)' : 'rgba(230, 221, 208, 0.16)';

  const denisDistM = mapData
    ? Math.round(Math.hypot(mapData.denisX - mapData.playerX, mapData.denisZ - mapData.playerZ))
    : null;
  const fusesLeft = mapData ? mapData.fuses.filter((f) => !f.collected).length : 0;
  const notesFound = mapData ? mapData.notes.filter((n) => n.read).length : 0;
  const tapesFound = mapData ? mapData.tapes.filter((t) => t.played).length : 0;

  return (
    <>
      {!hideMiniCard && (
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
            className="block w-[92px] h-[92px] sm:w-[136px] sm:h-[136px] [@media(max-height:520px)]:w-[86px] [@media(max-height:520px)]:h-[86px]"
          />
        </button>
      </div>
      )}

      {expanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/88 p-1.5 sm:p-4 overflow-hidden"
          onClick={onToggleExpand}
        >
          <div
            className="flex flex-col gap-1.5 sm:gap-2.5 w-full max-w-[1360px] max-h-[calc(100dvh-12px)] sm:max-h-[94dvh] p-2 sm:p-4 border border-[#c49650]/35 overflow-hidden"
            style={{ backgroundColor: '#070d10' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header + Layer Controls (shrink-0 so never crushed on mobile landscape) */}
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#e6ddd0]/12 pb-1.5 sm:pb-2.5">
              <div className="flex flex-col gap-0.5 min-w-0 shrink">
                <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                  <h3 className="font-display text-sm sm:text-lg lg:text-xl text-[#e6ddd0] leading-none whitespace-nowrap truncate">
                    Схема завода №13
                  </h3>
                  <span className="hidden lg:inline-block font-mono text-[10px] tracking-wider text-[#c49650] border border-[#c49650]/35 px-1.5 py-0.5 shrink-0">
                    П-13/07
                  </span>
                </div>
                <p className="hidden lg:block text-[11px] text-[#94a3ad] truncate">
                  {hoverInfo ? (
                    <>
                      <span className="text-[#e6ddd0] font-semibold">
                        {hoverInfo.meta?.code ? `${hoverInfo.meta.code} · ` : ''}
                        {ZONE_LABELS[hoverInfo.zone]}
                      </span>
                      {' · квадрат '}
                      <span className="text-[#d9a452] font-mono">{hoverInfo.coord}</span>
                      {' · '}
                      <span className="font-mono">{hoverInfo.distM} м</span>
                      {hoverInfo.meta ? ` — ${hoverInfo.meta.tip}` : ''}
                    </>
                  ) : (
                    'Наведите на помещение для справки · Пунктир ведёт к текущей цели · Узел КИПиА безопасен'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0 max-w-[74%]">
                <div className="flex items-center gap-1 text-[10px] sm:text-[10.5px] text-[#94a3ad] overflow-x-auto flex-nowrap py-0.5 min-w-0">
                  <Layers className="hidden md:block w-3.5 h-3.5 text-[#c49650] shrink-0" />
                  {(
                    [
                      ['equipment', 'Техника'],
                      ['lighting', 'Свет'],
                      ['items', 'Предметы'],
                      ['objectives', 'Цели'],
                      ['cameras', 'Камеры'],
                    ] as Array<[keyof LayerState, string]>
                  ).map(([key, lbl]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleLayer(key)}
                      className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-[10.5px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        layers[key]
                          ? 'border-[#c49650]/75 bg-[#c49650]/20 text-[#f2e8d5]'
                          : 'border-[#e6ddd0]/14 text-[#6f7e87] hover:text-[#cbd5dc]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onToggleExpand}
                  className="flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs text-[#e6ddd0] border border-[#c49650]/45 bg-[#12181c] hover:border-[#c49650] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Minimize2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden md:inline">Закрыть</span>
                  <span className="hidden lg:inline">(M)</span>
                  <span className="md:hidden">✕</span>
                </button>
              </div>
            </div>

            {/* Blueprint Canvas — flexible remaining height so never overflows viewport */}
            <div className="flex-1 min-h-0 relative flex items-center justify-center bg-[#050b0e] overflow-hidden border border-[#e6ddd0]/12">
              <canvas
                ref={fullCanvasRef}
                width={fullW}
                height={fullH}
                onMouseMove={handleBlueprintHover}
                onMouseLeave={() => setHoverInfo(null)}
                className="block max-h-full max-w-full w-auto h-auto cursor-crosshair"
              />
            </div>

            {/* Live Tactical Status + Compact Legend */}
            {mapData && mapData.puzzleEntered && !mapData.puzzleSolved && (
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border border-[#cbb2ff]/30 bg-[#12101a]/88 px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[#dfd2ff]">
                  <span className="text-[#cbb2ff] font-semibold">КИПиА:</span>
                  {mapData.puzzleClues.some((c) => c.found && c.formula) ? (
                    mapData.puzzleClues.map((c, idx) =>
                      c.found && c.formula ? (
                        <span key={idx} className="text-[#b8f5d0]">
                          {c.label ? `${c.label}: ` : ''}{c.formula}
                        </span>
                      ) : (
                        <span key={idx} className="text-[#786f8c]">
                          {String.fromCharCode(65 + idx)}:[?]
                        </span>
                      ),
                    )
                  ) : (
                    <span className="text-[#9e94b5]">Осмотри таблички A–D</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[#d9c8ff]">
                  <span>
                    ДАВЛ.: [{mapData.puzzleValves.map((pv) => pv.value).join('·')}]
                  </span>
                  {mapData.puzzleValves.some((pv) => pv.couplesTo && pv.couplesTo.length > 0) && (
                    <span className="text-[#9faab5] hidden md:inline">
                      СВЯЗИ:{' '}
                      {mapData.puzzleValves
                        .map((pv, i) => {
                          const rm = ['I', 'II', 'III', 'IV'];
                          const targets = (pv.couplesTo ?? []).map((t) => rm[t] ?? `${t + 1}`).join(',');
                          return `${rm[i] ?? i + 1}→{${targets}}`;
                        })
                        .join(' ')}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[9.5px] sm:text-[11px] text-[#a6adb3]">
              <div className="flex items-center gap-x-2.5 sm:gap-x-4 gap-y-0.5 overflow-x-auto flex-nowrap sm:flex-wrap max-w-full">
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 rounded-full bg-[#fff9ee]" /> Саня</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 rounded-full bg-[#ff4136] ring-1 ring-[#fff3ef]" /> Денис</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 bg-[#e8ba62]" /> Цель</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 bg-[#e08a42]" /> Реле</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 rotate-45 bg-[#6fe39c]" /> ЭП-13</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 rounded-full border border-[#72e0ff]" /> Пар</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2.5 h-1.5 bg-[#d4493b]" /> Дверь</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2.5 bg-[#e6ddd0]" /> Записка</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2 h-2 rounded-full bg-[#72e0ff]" /> Камера</span>
                <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><span className="inline-block w-2.5 h-2 border border-[#6fe39c] bg-[#10261e]" /> ТВ</span>
                {mapData?.secretDoorOpen && (
                  <span className="flex items-center gap-1 whitespace-nowrap shrink-0 text-[#8ee3f2]"><span className="inline-block w-2 h-2 rounded-full border border-[#68b8c9]" /> Сектор-0</span>
                )}
              </div>

              {mapData && (
                <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10.5px] text-[#b4c2ca]">
                  {mapData.denisVisible && denisDistM !== null && (
                    <span className={mapData.denisState === 'hunt' ? 'text-[#ff786e]' : 'text-[#e29f96]'}>
                      {mapData.denisForm === 'monster' ? 'МОНСТР' : 'ДЕНИС'}: {denisDistM} м (
                      {mapData.denisState === 'hunt'
                        ? 'ОХОТА'
                        : mapData.denisState === 'stalk'
                        ? 'ВЫСЛЕЖИВАЕТ'
                        : mapData.denisState === 'vent'
                        ? 'ВЕНТИЛЯЦИЯ'
                        : mapData.denisState === 'search' || mapData.denisState === 'investigate'
                        ? 'ПОИСК'
                        : 'ПАТРУЛЬ'}
                      )
                    </span>
                  )}
                  {!mapData.powerRestored && <span>ПРЕД.: {fusesLeft} ост.</span>}
                  <span>КАССЕТЫ: {tapesFound}/{mapData.tapes.length}</span>
                  <span>ЗАПИСКИ: {notesFound}/{mapData.notes.length}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
