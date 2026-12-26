import * as THREE from 'three';
import type { FactoryMaterialLibrary } from './materials';
import type { PrologueMapData } from './prologueMap';
import { PROLOGUE_WALL_HEIGHT } from './prologueMap';
import { createExtinguisherLabelTexture, createVuMeterTexture } from './propModels';
import { createWallSignTexture } from './signTextures';
import { createAnalogGaugeTexture } from './textures';

export interface PrologueTrackers {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

export interface PrologueVirtualLightState {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export interface PrologueDetailAnimations {
  update: (
    time: number,
    dt: number,
    generatorStarted: boolean,
    elevatorUnlocked: boolean,
    magDoorOpen: boolean,
  ) => void;
  setStoveAnchor: (x: number, baseY: number, topY: number, z: number) => void;
  setGeneratorActive: (active: boolean) => void;
  beaconLight: PrologueVirtualLightState;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  trackTex: PrologueTrackers['trackTex'],
  anisotropy = 8,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an authentic weathered Soviet floor-schematic wall board showing the
 * actual Prologue complex layout so players can orient diegetically.
 */
function createComplexSchematicTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(1024, 640, (ctx, w, h) => {
    // Dark blueprint slate enamel background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#102126');
    bg.addColorStop(1, '#081216');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle millimeter grid
    ctx.strokeStyle = 'rgba(110, 190, 185, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Outer double border
    ctx.strokeStyle = '#6fb0a8';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(214, 168, 86, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Header
    ctx.fillStyle = '#e8c474';
    ctx.font = 'bold 34px "Oswald", sans-serif';
    ctx.fillText('СХЕМА ВЕРХНЕГО ЯРУСА «СПУСК-13»', 52, 74);
    ctx.fillStyle = '#7ac2ba';
    ctx.font = '18px "IBM Plex Mono", monospace';
    ctx.fillText('ГОСТ 24.10.2007 · УРОВЕНЬ +1 · РЕЗЕРВНОЕ ПИТАНИЕ 380В', 52, 102);

    // Helper to draw schematic rooms
    const room = (
      x: number,
      y: number,
      rw: number,
      rh: number,
      title: string,
      sub: string,
      accent: string,
    ) => {
      ctx.fillStyle = 'rgba(22, 46, 52, 0.72)';
      ctx.fillRect(x, y, rw, rh);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x, y, rw, rh);
      ctx.fillStyle = '#ece0c6';
      ctx.font = 'bold 20px "Oswald", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + rw / 2, y + rh / 2 - 4);
      ctx.fillStyle = accent;
      ctx.font = '14px "IBM Plex Mono", monospace';
      ctx.fillText(sub, x + rw / 2, y + rh / 2 + 18);
      ctx.textAlign = 'left';
    };

    // Corridors drawn first
    ctx.fillStyle = 'rgba(42, 74, 80, 0.65)';
    ctx.fillRect(250, 224, 480, 24); // North gallery
    ctx.fillRect(275, 368, 95, 38); // Lobby <-> Generator
    ctx.fillRect(625, 344, 95, 26); // Lobby <-> Archive
    ctx.fillRect(625, 456, 95, 26); // Lobby <-> Guard
    ctx.fillRect(795, 360, 28, 80); // Archive <-> Guard
    ctx.fillRect(150, 300, 34, 60); // Workshop <-> Generator

    // Highlighted orange cable path from Generator -> Elevator Keypad
    ctx.strokeStyle = '#ff9842';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(205, 415);
    ctx.lineTo(445, 415);
    ctx.lineTo(445, 326);
    ctx.lineTo(548, 326);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rooms matching real Prologue layout
    room(86, 178, 176, 128, 'МАСТЕРСКАЯ', 'ГСМ / АИ-92', '#e0a24c');
    room(86, 356, 192, 166, 'ЩИТОВАЯ', 'ГЕНЕРАТОР 380В', '#e06646');
    room(386, 128, 228, 96, 'ДИСПЕТЧЕРСКАЯ', 'МАГ. ЗАМОК', '#68b8c9');
    room(448, 256, 108, 66, 'ЛИФТ №13', 'КП-13', '#ff5b42');
    room(368, 336, 260, 146, 'ВЕСТИБЮЛЬ', 'ВЫ ЗДЕСЬ •', '#78d8b2');
    room(432, 502, 136, 84, 'ВХОД', 'ЗАПЕРТ', '#c8b48e');
    room(716, 198, 196, 170, 'АРХИВ СМЕНЫ', 'ЖУРНАЛЫ', '#8aa4c8');
    room(716, 434, 196, 130, 'КПП ОХРАНЫ', 'ПОСТ №1', '#69b88a');

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(46, 540, 338, 64);
    ctx.strokeStyle = 'rgba(111,176,168,0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, 540, 338, 64);
    ctx.fillStyle = '#ff9842';
    ctx.fillRect(62, 558, 26, 6);
    ctx.fillStyle = '#d4c9b2';
    ctx.font = '14px "IBM Plex Mono", monospace';
    ctx.fillText('СИЛОВОЙ КАБЕЛЬ К «КП-13»', 100, 566);
    ctx.fillStyle = '#ff5b42';
    ctx.fillRect(62, 582, 14, 12);
    ctx.fillStyle = '#d4c9b2';
    ctx.fillText('КЛЮЧЕВЫЕ ЦИФРЫ КОДА (4 ШТ.)', 100, 593);

    // Wear / coffee stain / grime
    const stain = ctx.createRadialGradient(840, 135, 10, 840, 135, 90);
    stain.addColorStop(0, 'rgba(62, 42, 22, 0.34)');
    stain.addColorStop(1, 'rgba(62, 42, 22, 0)');
    ctx.fillStyle = stain;
    ctx.fillRect(720, 40, 240, 190);
  }, trackTex);
}

/**
 * Generates a high-contrast Soviet dispatch shaft cross-section wall board.
 */
function createShaftSchematicTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#091316';
    ctx.fillRect(0, 0, w, h);

    // Scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);

    ctx.strokeStyle = '#68b8c9';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = '#7ad4e8';
    ctx.font = 'bold 34px "Oswald", sans-serif';
    ctx.fillText('ШАХТА №13 · КОНТРОЛЬ ПОДЪЁМНИКА', 42, 66);

    // Vertical shaft diagram
    const sx = 120;
    ctx.strokeStyle = '#4e8a96';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx, 100, 160, 360);
    // Floor notches
    const levels = [
      { label: '+1 ВЕСТИБЮЛЬ', y: 145, color: '#69b88a' },
      { label: ' 0 ТЕХ. ЯРУС', y: 245, color: '#e0a24c' },
      { label: '-1 ГЛАВ. ЦЕХ', y: 345, color: '#ff5242' },
      { label: '-2 ШАХТА', y: 430, color: '#9c1c14' },
    ];
    for (const lv of levels) {
      ctx.strokeStyle = lv.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 18, lv.y);
      ctx.lineTo(sx + 178, lv.y);
      ctx.stroke();
      ctx.fillStyle = lv.color;
      ctx.font = 'bold 20px "IBM Plex Mono", monospace';
      ctx.fillText(lv.label, sx + 196, lv.y + 6);
    }
    // Cables + cabin box at +1
    ctx.strokeStyle = '#ff6b52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 56, 100);
    ctx.lineTo(sx + 56, 140);
    ctx.moveTo(sx + 80, 100);
    ctx.lineTo(sx + 80, 140);
    ctx.moveTo(sx + 104, 100);
    ctx.lineTo(sx + 104, 140);
    ctx.stroke();
    ctx.fillStyle = '#e0a24c';
    ctx.fillRect(sx + 30, 128, 100, 44);
    ctx.strokeStyle = '#101414';
    ctx.strokeRect(sx + 30, 128, 100, 44);

    // Right status readouts
    ctx.fillStyle = '#ff5c4a';
    ctx.fillRect(580, 118, 392, 66);
    ctx.fillStyle = '#140504';
    ctx.font = 'bold 30px "IBM Plex Mono", monospace';
    ctx.fillText('ИЗНОС ТРОСОВ: 84%', 606, 162);

    ctx.fillStyle = '#d4e8ec';
    ctx.font = '24px "IBM Plex Mono", monospace';
    ctx.fillText('ГРУЗОПОДЪЁМНОСТЬ: 2.5 Т', 580, 236);
    ctx.fillText('РЕЖИМ ПУЛЬТА:     КП-13', 580, 276);
    ctx.fillStyle = '#e0b058';
    ctx.fillText('МАГНИТНЫЙ ЗАМОК:  АВТО', 580, 316);
    ctx.fillStyle = '#ff6b5c';
    ctx.fillText('ПРЕДУПР.: НЕ СПУСКАТЬСЯ', 580, 368);
    ctx.fillText('ПОСЛЕ 02:00 В ОДИНОЧКУ', 580, 404);
  }, trackTex);
}

/**
 * Vintage Soviet round clock stuck at 03:17.
 */
function createWallClockTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 118);
    grad.addColorStop(0, '#ded5be');
    grad.addColorStop(0.84, '#b8ab8e');
    grad.addColorStop(1, '#756a54');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e1b16';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 116, 0, Math.PI * 2);
    ctx.stroke();

    // Hour ticks & Cyrillic factory mark
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      const r0 = major ? 86 : 98;
      const r1 = 108;
      ctx.strokeStyle = '#1c1814';
      ctx.lineWidth = major ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = '#241e18';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ЗАВОД №13', cx, cy + 54);

    // Hands frozen at 03:17
    const hAngle = ((3 + 17 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const mAngle = (17 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#14110f';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hAngle) * 58, cy + Math.sin(hAngle) * 58);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(mAngle) * 86, cy + Math.sin(mAngle) * 86);
    ctx.stroke();

    ctx.strokeStyle = '#9c241b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(Math.PI * 0.9) * 90, cy + Math.sin(Math.PI * 0.9) * 90);
    ctx.stroke();

    ctx.fillStyle = '#1c1814';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }, trackTex);
}

/**
 * Soviet round dial floor indicator mounted above Freight Elevator №13.
 */
function createElevatorDialTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181410';
    ctx.fillRect(0, 0, w, h);

    // Semicircular brass/cream dial arc
    ctx.beginPath();
    ctx.arc(w / 2, h - 18, 212, Math.PI, 0, false);
    ctx.fillStyle = '#c8ba98';
    ctx.fill();
    ctx.strokeStyle = '#624824';
    ctx.lineWidth = 10;
    ctx.stroke();

    const labels = [
      { txt: '−2', a: Math.PI * 1.16, col: '#9e1c14' },
      { txt: '−1', a: Math.PI * 1.38, col: '#a8341c' },
      { txt: '0', a: Math.PI * 1.61, col: '#2a2216' },
      { txt: '+1', a: Math.PI * 1.84, col: '#184a2c' },
    ];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lv of labels) {
      const lx = w / 2 + Math.cos(lv.a) * 160;
      const ly = h - 18 + Math.sin(lv.a) * 160;
      ctx.fillStyle = lv.col;
      ctx.font = 'bold 38px "Oswald", sans-serif';
      ctx.fillText(lv.txt, lx, ly);
      const tx0 = w / 2 + Math.cos(lv.a) * 192;
      const ty0 = h - 18 + Math.sin(lv.a) * 192;
      const tx1 = w / 2 + Math.cos(lv.a) * 208;
      const ty1 = h - 18 + Math.sin(lv.a) * 208;
      ctx.strokeStyle = lv.col;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      ctx.lineTo(tx1, ty1);
      ctx.stroke();
    }
    ctx.fillStyle = '#241c12';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText('ЭТАЖ ЛИФТА', w / 2, h - 68);
  }, trackTex);
}

/**
 * Cork bulletin notice board for the Vestibule with pinned yellowed shift memos.
 */
function createNoticeBoardTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(0, 0, w, h);
    // Cork grain noise
    for (let i = 0; i < 600; i++) {
      const x = (i * 73) % w;
      const y = (i * 139) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(40,24,10,0.28)' : 'rgba(145,104,62,0.18)';
      ctx.fillRect(x, y, 4, 3);
    }
    // Pinned archival papers
    const drawSheet = (x: number, y: number, sw: number, sh: number, rot: number, title: string, accent: string) => {
      ctx.save();
      ctx.translate(x + sw / 2, y + sh / 2);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(-sw / 2 + 4, -sh / 2 + 5, sw, sh);
      ctx.fillStyle = '#d8ccb0';
      ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      ctx.fillStyle = accent;
      ctx.fillRect(-sw / 2 + 8, -sh / 2 + 12, sw - 16, 16);
      ctx.fillStyle = '#241e18';
      ctx.font = 'bold 12px "IBM Plex Mono", monospace';
      ctx.fillText(title, -sw / 2 + 10, -sh / 2 + 44);
      ctx.fillStyle = 'rgba(36,30,24,0.5)';
      for (let ly = -sh / 2 + 60; ly < sh / 2 - 14; ly += 12) {
        ctx.fillRect(-sw / 2 + 10, ly, sw - 22 - ((ly * 7) & 24), 4);
      }
      // Red pushpin
      ctx.fillStyle = '#b82c22';
      ctx.beginPath();
      ctx.arc(0, -sh / 2 + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawSheet(24, 28, 148, 190, -0.05, 'ГРАФИК СМЕН', '#8f241c');
    drawSheet(192, 20, 142, 168, 0.04, 'ТБ · ЛИФТ 13', '#b88224');
    drawSheet(348, 42, 136, 200, -0.03, 'ПРИКАЗ №13', '#2d584e');
    drawSheet(184, 198, 146, 98, 0.06, 'НЕ КУРИТЬ!', '#a82218');
  }, trackTex);
}

/**
 * Steel pegboard silhouette backdrop for the Workshop.
 */
function createPegboardTexture(trackTex: PrologueTrackers['trackTex']): THREE.CanvasTexture {
  return makeCanvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#2c3438';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14191c';
    for (let y = 16; y < h - 8; y += 20) {
      for (let x = 16; x < w - 8; x += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Painted faded tool outlines (wrench, hammer, saw, pliers)
    ctx.fillStyle = 'rgba(12, 15, 17, 0.78)';
    // Hammer
    ctx.fillRect(68, 70, 18, 165);
    ctx.fillRect(42, 56, 70, 30);
    // Wrench
    ctx.save();
    ctx.translate(160, 140);
    ctx.rotate(0.18);
    ctx.fillRect(-10, -76, 20, 160);
    ctx.beginPath();
    ctx.arc(0, -80, 22, 0, Math.PI * 2);
    ctx.arc(0, 86, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Hacksaw
    ctx.fillRect(240, 74, 180, 16);
    ctx.fillRect(240, 74, 18, 110);
    ctx.fillRect(402, 74, 18, 96);
    ctx.fillStyle = '#8b969c';
    ctx.fillRect(256, 164, 152, 6);
    // Screwdrivers
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 1 ? '#8a2b1f' : '#9c6e26';
      ctx.fillRect(275 + i * 38, 210, 18, 42);
      ctx.fillStyle = '#8e989e';
      ctx.fillRect(281 + i * 38, 250, 6, 48);
    }
    // Frame border
    ctx.strokeStyle = '#6c5a3e';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }, trackTex);
}

/**
 * Generates crisp Soviet clue sheet textures showing the actual PIN digit & red stamp!
 */
export function createPrologueClueSheetTexture(
  digit: string,
  digitIndex: number,
  trackTex: PrologueTrackers['trackTex'],
): THREE.CanvasTexture {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#e3d5b2');
    bg.addColorStop(1, '#c7b589');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle ruled lines
    ctx.strokeStyle = 'rgba(72, 60, 42, 0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 52; y < h - 24; y += 22) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    }
    // Title bar
    ctx.fillStyle = '#241e18';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText(`КОД КП-13 · #${digitIndex + 1}/4`, 22, 34);

    // Red «СЕКРЕТНО» stamp
    ctx.save();
    ctx.translate(158, 72);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(162, 30, 22, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-54, -18, 108, 32);
    ctx.fillStyle = 'rgba(162, 30, 22, 0.78)';
    ctx.font = 'bold 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ДСП · 2007', 0, 3);
    ctx.restore();

    // Fake body ink lines
    ctx.fillStyle = 'rgba(30, 25, 20, 0.56)';
    for (let y = 104; y < 170; y += 22) {
      ctx.fillRect(24, y, 160 + ((y * 3) % 34), 6);
    }

    // Highlighted circled digit box
    ctx.fillStyle = 'rgba(240, 178, 76, 0.45)';
    ctx.fillRect(46, 184, 164, 104);
    ctx.strokeStyle = '#9c2218';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 184, 164, 104);
    ctx.fillStyle = '#6c120c';
    ctx.font = 'bold 74px "Oswald", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, w / 2, 238);
  }, trackTex);
}

/**
 * Generates weathered Soviet note sheet texture (non-PIN lore notes).
 */
export function createPrologueNoteSheetTexture(
  title: string,
  trackTex: PrologueTrackers['trackTex'],
): THREE.CanvasTexture {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#ddd0ae');
    bg.addColorStop(1, '#bfb088');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(68, 56, 38, 0.24)';
    ctx.lineWidth = 1.5;
    for (let y = 58; y < h - 24; y += 22) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#241d15';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.fillText(title.slice(0, 18), 20, 36);
    ctx.fillStyle = 'rgba(30, 25, 20, 0.58)';
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(22, 70 + i * 24, 140 + ((i * 53) % 68), 5);
    }
  }, trackTex);
}

/**
 * Adds rich room-by-room Soviet architectural detailing, hanging industrial cage lamps,
 * wall switchboards, fire extinguishers, doorway archways, animated barrel stove flames,
 * leaking pipe drips, and energized power-cable pulse beads to the Prologue complex.
 */
export function buildPrologueArchitecturalDetails(
  root: THREE.Group,
  map: PrologueMapData,
  mats: FactoryMaterialLibrary,
  trackers: PrologueTrackers,
  cableCurve: THREE.CatmullRomCurve3,
  isSoftwareGl: boolean,
  isTouchHardware = false,
): PrologueDetailAnimations {
  const { trackGeo, trackMat, trackTex } = trackers;
  const CS = map.cellSize;
  const WH = PROLOGUE_WALL_HEIGHT;
  const oy = map.origin.y;

  const extinguisherTex = trackTex(createExtinguisherLabelTexture());

  // --- Shared helper: Mounted Red Soviet «ОУ-5» Fire Extinguisher ---
  const extBodyGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.56, 14));
  const extDomeGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const extLabelGeo = trackGeo(new THREE.CylinderGeometry(0.098, 0.098, 0.24, 16, 1, true));
  const extLabelMat = trackMat(
    new THREE.MeshStandardMaterial({ map: extinguisherTex, roughness: 0.45, metalness: 0.1 }),
  );
  const extBracketGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.68, 0.05));
  const extNozzleGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.22, 10));
  const extValveGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.032, 0.1, 8));

  const addFireExtinguisher = (cx: number, cz: number, rotY: number) => {
    const pos = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(pos.x, oy + 1.15, pos.z);
    g.rotation.y = rotY;
    const bracket = new THREE.Mesh(extBracketGeo, mats.steelDark);
    bracket.position.z = 0.025;
    g.add(bracket);
    const body = new THREE.Mesh(extBodyGeo, mats.extinguisherRed);
    body.position.set(0, -0.02, 0.12);
    g.add(body);
    const dome = new THREE.Mesh(extDomeGeo, mats.extinguisherRed);
    dome.position.set(0, 0.26, 0.12);
    g.add(dome);
    const label = new THREE.Mesh(extLabelGeo, extLabelMat);
    label.position.set(0, 0.02, 0.12);
    g.add(label);
    const valve = new THREE.Mesh(extValveGeo, mats.brass);
    valve.position.set(0, 0.36, 0.12);
    g.add(valve);
    const nozzle = new THREE.Mesh(extNozzleGeo, mats.rubber);
    nozzle.position.set(0.08, 0.22, 0.18);
    nozzle.rotation.z = -0.35;
    g.add(nozzle);
    root.add(g);
  };

  // --- Shared helper: Heavy Steel Doorway Arch Frame ---
  const addDoorArch = (
    cx: number,
    cz: number,
    widthCells: number,
    axis: 'x' | 'z',
    height = 3.35,
    hazardTop = false,
  ) => {
    const pos = map.cellToWorld(cx, cz);
    const w = widthCells * CS;
    const g = new THREE.Group();
    g.position.set(pos.x, oy, pos.z);
    g.rotation.y = axis === 'x' ? Math.PI / 2 : 0;

    const jambGeo = trackGeo(new THREE.BoxGeometry(0.24, height, 0.42));
    for (const sx of [-1, 1]) {
      const j = new THREE.Mesh(jambGeo, mats.steelDark);
      j.position.set(sx * (w / 2 - 0.08), height / 2, 0);
      g.add(j);
      // Yellow/black lower bumper plate on jamb
      const bump = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.26, 0.56, 0.44)),
        hazardTop ? mats.hazard : mats.steelRusted,
      );
      bump.position.set(sx * (w / 2 - 0.08), 0.28, 0);
      g.add(bump);
    }
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.26, 0.46)), mats.steelDark);
    header.position.set(0, height + 0.08, 0);
    g.add(header);
    if (hazardTop) {
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.18, 0.18, 0.49)), mats.hazard);
      trim.position.set(0, height - 0.02, 0);
      g.add(trim);
    }
    root.add(g);
  };

  // Frame every major room transition archway cleanly (flush inside walls, zero passage obstruction!)
  addDoorArch(11.5, 16.5, 4.0, 'z', 3.65, false); // Vestibule <-> Lobby wide monumental portal
  addDoorArch(7.5, 13.5, 2.0, 'x', 3.3, true); // Lobby <-> Generator (HV hazard!)
  addDoorArch(7.5, 16.0, 1.0, 'x', 3.15, true); // Lobby <-> Generator south link
  addDoorArch(15.5, 12.0, 1.0, 'x', 3.15, false); // Lobby <-> Archive
  addDoorArch(15.5, 16.0, 1.0, 'x', 3.15, false); // Lobby <-> Guard
  addDoorArch(13.5, 18.0, 1.0, 'x', 3.1, false); // Vestibule <-> Guard
  addDoorArch(19.0, 14.5, 1.0, 'z', 3.1, false); // Archive <-> Guard
  addDoorArch(4.5, 10.5, 2.0, 'z', 3.2, false); // Generator <-> Workshop
  addDoorArch(6.5, 5.5, 2.0, 'x', 3.15, false); // Workshop <-> North Gallery
  addDoorArch(16.5, 5.5, 2.0, 'x', 3.15, false); // Archive <-> North Gallery

  // --- Shared helper: Flush-mounted Enamel Wall Stencil Plate ---
  const addStencilPlate = (
    cx: number,
    cz: number,
    y: number,
    rotY: number,
    title: string,
    subtitle: string,
    accent: string,
    arrow: 'left' | 'right' | 'up' | 'down' | 'none',
    w = 1.85,
    h = 0.56,
  ) => {
    const tex = trackTex(createWallSignTexture(title, subtitle, accent, arrow));
    const frontMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.24,
        roughness: 0.56,
        metalness: 0.18,
      }),
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.04)), [
      mats.steelDark,
      mats.steelDark,
      mats.steelDark,
      mats.steelDark,
      frontMat,
      mats.steelDark,
    ]);
    const pos = map.cellToWorld(cx, cz);
    mesh.position.set(pos.x, oy + y, pos.z);
    mesh.rotation.y = rotY;
    root.add(mesh);
  };

  // --- 1. VESTIBULE («Служебный вход»): Welcome atmosphere, stove flame, mat, notice board, coat rack ---
  // Heavy ribbed rubber welcome mat inside outer steel door
  const matPos = map.cellToWorld(11.5, 19.85);
  const rubberMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.032, 1.35)), mats.rubber);
  rubberMat.position.set(matPos.x, oy + 0.016, matPos.z);
  root.add(rubberMat);
  const matTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.02, 1.43)), mats.steelDark);
  matTrim.position.set(matPos.x, oy + 0.01, matPos.z);
  root.add(matTrim);

  // Cork bulletin notice board on west wall (facing east)
  const boardTex = createNoticeBoardTexture(trackTex);
  const boardPos = map.cellToWorld(9.52, 17.5);
  const boardGroup = new THREE.Group();
  boardGroup.position.set(boardPos.x, oy + 1.82, boardPos.z);
  boardGroup.rotation.y = Math.PI / 2;
  boardGroup.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 1.04, 0.06)), mats.woodDark));
  const corkFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.5, 0.92)),
    trackMat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.92, metalness: 0.02 })),
  );
  corkFace.position.z = 0.035;
  boardGroup.add(corkFace);
  root.add(boardGroup);

  // Soviet coat & yellow hard-hat rack on east wall near entrance
  const rackPos = map.cellToWorld(13.48, 19.75);
  const coatRack = new THREE.Group();
  coatRack.position.set(rackPos.x, oy + 1.72, rackPos.z);
  coatRack.rotation.y = -Math.PI / 2;
  coatRack.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.05)), mats.woodDark));
  for (const hx of [-0.42, -0.14, 0.14, 0.42]) {
    const hook = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6)), mats.brass);
    hook.rotation.x = Math.PI / 2;
    hook.position.set(hx, 0, 0.065);
    coatRack.add(hook);
  }
  // Yellow Soviet construction helmet hanging on peg
  const helmet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    mats.railYellow,
  );
  helmet.position.set(-0.14, 0.06, 0.14);
  helmet.rotation.x = -0.35;
  coatRack.add(helmet);
  const helmetBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.16, 0.02, 14)), mats.railYellow);
  helmetBrim.position.set(-0.14, 0.04, 0.16);
  helmetBrim.rotation.x = -0.35;
  coatRack.add(helmetBrim);
  root.add(coatRack);

  // Animated burning fire inside the barrel stove (glowing coal bed + layered flickering tongues + stovepipe!)
  const stoveAnchorGroup = new THREE.Group();
  root.add(stoveAnchorGroup);
  const stoveFlames: THREE.Mesh[] = [];
  const coalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1206,
      emissive: new THREE.Color(0xff5212),
      emissiveIntensity: 3.4,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );
  const coalBed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.08, 12)), coalMat);
  stoveAnchorGroup.add(coalBed);

  for (let i = 0; i < 4; i++) {
    const fm = trackMat(
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffae3c : 0xff621a,
        transparent: true,
        opacity: 0.85 - i * 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const fCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.16 - i * 0.025, 0.42 - i * 0.04, 7)),
      fm,
    );
    fCone.position.set((i - 1.5) * 0.05, 0.21 + i * 0.02, (i % 2 === 0 ? 1 : -1) * 0.04);
    stoveAnchorGroup.add(fCone);
    stoveFlames.push(fCone);
  }
  const stovePipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 1, 10)), mats.steelRusted);
  const stoveCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12)), mats.steelDark);
  stoveAnchorGroup.add(stovePipe, stoveCollar);

  const setStoveAnchor = (x: number, baseY: number, topY: number, z: number) => {
    stoveAnchorGroup.position.set(x, baseY, z);
    coalBed.position.y = Math.max(0.45, (topY - baseY) * 0.62);
    stoveFlames.forEach((f, i) => {
      f.position.y = coalBed.position.y + 0.18 + i * 0.02;
    });
    const pipeLen = Math.max(0.8, oy + WH - topY + 0.08);
    stovePipe.scale.set(1, pipeLen, 1);
    stovePipe.position.set(0, topY - baseY + pipeLen / 2 - 0.06, 0);
    stoveCollar.position.set(0, oy + WH - baseY - 0.03, 0);
  };
  const defStove = map.cellToWorld(10.2, 19.3);
  setStoveAnchor(defStove.x, oy, oy + 1.05, defStove.z);

  // Subtle warm volumetric glow shaft above the stove
  const stoveHaze = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.15, 2.5, 14, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff9a3c,
        transparent: true,
        opacity: 0.042,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  stoveHaze.position.set(defStove.x, oy + 2.25, defStove.z);
  root.add(stoveHaze);

  // --- 2. LOBBY: Complex Schematic Wall Board, Round Elevator Floor Dial, Sliding Door Tracks, Conduit, Fire Extinguisher ---
  const schematicTex = createComplexSchematicTexture(trackTex);
  const schPos = map.cellToWorld(9.45, 10.54);
  const schGroup = new THREE.Group();
  schGroup.position.set(schPos.x, oy + 2.15, schPos.z);
  const schFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.18, 1.38, 0.07)), mats.steelDark);
  schGroup.add(schFrame);
  const schFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.04, 1.24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: schematicTex,
        emissiveMap: schematicTex,
        emissive: new THREE.Color(0x9bd2c8),
        emissiveIntensity: 0.28,
        roughness: 0.42,
        metalness: 0.12,
      }),
    ),
  );
  schFace.position.z = 0.042;
  schGroup.add(schFace);
  root.add(schGroup);

  // Round Soviet elevator floor dial centered above the sliding doors lintel
  const dialTex = createElevatorDialTexture(trackTex);
  const dialPos = map.cellToWorld(11.5, 10.58);
  const dialGroup = new THREE.Group();
  dialGroup.position.set(dialPos.x, oy + 4.02, dialPos.z);
  dialGroup.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.72, 0.09)), mats.steelDark));
  const dialFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.3, 0.62)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        emissiveMap: dialTex,
        emissive: new THREE.Color(0xffd288),
        emissiveIntensity: 0.36,
        roughness: 0.4,
        metalness: 0.1,
      }),
    ),
  );
  dialFace.position.z = 0.05;
  dialGroup.add(dialFace);
  // Brass pointer needle pivoted at dial bottom center pointing to +1!
  const dialNeedle = new THREE.Group();
  dialNeedle.position.set(0, -0.24, 0.068);
  const needleBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.42, 0.02)), mats.valveRed);
  needleBar.position.y = 0.21;
  dialNeedle.add(needleBar);
  dialNeedle.rotation.z = -1.04; // points to +1 initially
  dialGroup.add(dialNeedle);
  root.add(dialGroup);

  // Recessed floor steel channel tracks beneath both sliding doors
  for (const d of map.doors) {
    const dp = map.cellToWorld(d.cx, d.cz);
    const trackLen = d.widthCells * CS + 0.12;
    const channel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trackLen, 0.032, 0.34)), mats.steelDark);
    channel.position.set(dp.x, oy + 0.016, dp.z);
    root.add(channel);
    const groove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trackLen - 0.1, 0.036, 0.08)), mats.rubber);
    groove.position.set(dp.x, oy + 0.018, dp.z);
    root.add(groove);
  }

  // Keypad protective rain hood & vertical armored steel conduit connecting «КП-13» up into elevator lintel
  const kpPos = map.keypad;
  const kpHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.06, 0.26)), mats.steelRusted);
  kpHood.position.set(kpPos.x, oy + 1.84, kpPos.z + 0.13);
  root.add(kpHood);
  const kpConduitVert = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 1.85, 8)), mats.steelDark);
  kpConduitVert.position.set(kpPos.x, oy + 2.74, kpPos.z + 0.07);
  root.add(kpConduitVert);
  const kpConduitHorz = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 2.55, 8)), mats.steelDark);
  kpConduitHorz.rotation.z = Math.PI / 2;
  kpConduitHorz.position.set(kpPos.x - 1.28, oy + 3.64, kpPos.z + 0.07);
  root.add(kpConduitHorz);
  addStencilPlate(13.25, 10.53, 2.02, 0, 'ПУЛЬТ «КП-13»', 'ПИТАНИЕ 380В', '#e09a3c', 'none', 0.92, 0.32);

  // Fire extinguishers mounted flush on walls across key zones
  addFireExtinguisher(7.53, 11.45, Math.PI / 2); // Lobby NW near Generator
  addFireExtinguisher(15.47, 14.95, -Math.PI / 2); // Lobby SE near Guard
  addFireExtinguisher(16.53, 15.05, Math.PI / 2); // Guard room
  addFireExtinguisher(1.53, 15.05, Math.PI / 2); // Generator room

  // Animated traveling electricity pulse beads along the floor power cable (Generator -> Keypad)
  const pulseCount = isSoftwareGl ? 6 : 12;
  const pulseGeo = trackGeo(new THREE.SphereGeometry(0.09, 8, 8));
  const pulseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffc858,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const cablePulses: THREE.Mesh[] = [];
  const tempPt = new THREE.Vector3();
  for (let i = 0; i < pulseCount; i++) {
    const pm = new THREE.Mesh(pulseGeo, pulseMat);
    pm.visible = false;
    root.add(pm);
    cablePulses.push(pm);
  }

  // --- 3. GUARD ROOM: 3-Screen CCTV Bank, Key Cabinet, Frozen 03:17 Wall Clock ---
  const cctvGroup = new THREE.Group();
  const cctvPos = map.cellToWorld(18.0, 19.44);
  cctvGroup.position.set(cctvPos.x, oy + 2.38, cctvPos.z);
  cctvGroup.rotation.y = Math.PI;
  const cctvBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.72, 0.14)), mats.steelDark);
  cctvGroup.add(cctvBar);
  const cctvRecMats: THREE.MeshBasicMaterial[] = [];
  const camLabels: Array<[string, string, string]> = [
    ['КАМ-01 ВХОД', 'СЛУЖ. ДВЕРЬ', '#69b88a'],
    ['КАМ-02 ЛИФТ', 'ЗАБЛОКИР.', '#e0a24c'],
    ['КАМ-03 ШАХТА', 'СИГНАЛ 0%', '#e05246'],
  ];
  camLabels.forEach(([title, sub, col], i) => {
    const sx = (i - 1) * 0.84;
    const screenTex = makeCanvasTex(256, 192, (ctx, w, h) => {
      ctx.fillStyle = '#04120c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      // Scanlines + faint noise lines
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(130, 220, 175, 0.16)';
      ctx.fillRect(28, 52 + i * 16, w - 56, 36);
      ctx.fillStyle = col;
      ctx.font = 'bold 24px "IBM Plex Mono", monospace';
      ctx.fillText(title, 22, 40);
      ctx.font = '20px "IBM Plex Mono", monospace';
      ctx.fillText(sub, 22, 162);
    }, trackTex);
    const sc = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.72, 0.52)),
      trackMat(new THREE.MeshBasicMaterial({ map: screenTex })),
    );
    sc.position.set(sx, 0, 0.075);
    cctvGroup.add(sc);
    const recMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b2c }));
    const recDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 8, 8)), recMat);
    recDot.position.set(sx + 0.28, 0.2, 0.085);
    cctvGroup.add(recDot);
    cctvRecMats.push(recMat);
  });
  root.add(cctvGroup);

  // Wall-mounted key cabinet («КЛЮЧИ ПОСТОВ») on Guard east wall
  const keyCabPos = map.cellToWorld(21.48, 15.45);
  const keyCab = new THREE.Group();
  keyCab.position.set(keyCabPos.x, oy + 1.65, keyCabPos.z);
  keyCab.rotation.y = -Math.PI / 2;
  keyCab.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.72, 0.14)), mats.machineGreen));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const k = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.11, 0.015)), mats.brass);
      k.position.set(-0.18 + c * 0.12, 0.16 - r * 0.16, 0.082);
      keyCab.add(k);
    }
  }
  root.add(keyCab);

  // Frozen 03:17 Soviet wall clock in Guard room (south wall facing north)
  const clockTex = createWallClockTexture(trackTex);
  const clockPos = map.cellToWorld(19.6, 19.45);
  const clockGroup = new THREE.Group();
  clockGroup.position.set(clockPos.x, oy + 2.68, clockPos.z);
  clockGroup.rotation.y = Math.PI;
  const clockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.09, 24)), mats.steelDark);
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.28, 24)),
    trackMat(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.48, metalness: 0.04 })),
  );
  clockFace.position.z = 0.05;
  clockGroup.add(clockFace);
  root.add(clockGroup);

  // --- 4. ARCHIVE: Populated Ledger/Binder Stacks & Scattered Loose Floor Papers ---
  const boxGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.32));
  const binderGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.28, 0.26));
  const archiveBoxMatA = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f7d58, roughness: 0.92, metalness: 0.02 }));
  const archiveBoxMatB = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c362e, roughness: 0.85, metalness: 0.04 }));
  const archiveBoxMatC = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b5145, roughness: 0.86, metalness: 0.04 }));
  const populateShelf = (cx: number, cz: number, rotY: number) => {
    const base = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(base.x, oy, base.z);
    g.rotation.y = rotY;
    for (const sy of [0.46, 0.96, 1.46]) {
      for (let i = -2; i <= 2; i++) {
        if ((i + Math.round(sy * 10)) % 3 === 0) continue; // natural gaps
        const isBinder = i > 0;
        const m = new THREE.Mesh(
          isBinder ? binderGeo : boxGeo,
          isBinder ? (i === 1 ? archiveBoxMatB : archiveBoxMatC) : archiveBoxMatA,
        );
        m.position.set(i * 0.28, sy + (isBinder ? 0.14 : 0.12), (i % 2 === 0 ? 0.01 : -0.01));
        m.rotation.y = ((i * 7) % 5 - 2) * 0.03;
        g.add(m);
      }
    }
    root.add(g);
  };
  populateShelf(20.9, 7.6, -Math.PI * 0.5);
  populateShelf(20.9, 10.2, -Math.PI * 0.5);
  populateShelf(17.1, 7.8, Math.PI * 0.5);
  addStencilPlate(18.2, 4.54, 2.75, 0, 'АРХИВ · ДСП', 'ДЕЛА 1987–2007', '#8aa4c8', 'none', 2.2, 0.62);

  // Scattered fallen papers on Archive & Lobby floors
  const paperGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.32));
  paperGeo.rotateX(-Math.PI / 2);
  for (const [cx, cz, oxm, ozm, rot] of [
    [17.4, 11.4, -0.45, -0.25, 0.6],
    [17.4, 11.4, 0.38, -0.42, -1.1],
    [19.2, 6.9, 0.1, 0.2, 0.35],
    [19.4, 7.2, -0.3, -0.1, 2.1],
    [11.8, 17.5, 0.2, 0.3, -0.7],
    [12.1, 14.1, -0.4, 0.1, 1.3],
  ] as const) {
    const p = map.cellToWorld(cx, cz);
    const sh = new THREE.Mesh(paperGeo, mats.notePaper);
    sh.position.set(p.x + oxm, oy + 0.02, p.z + ozm);
    sh.rotation.y = rot;
    root.add(sh);
  }

  // --- 5. GENERATOR ROOM: Raised Diamond-Plate Pad, HV Switchgear Wall «ВРУ-380В», Safety Warning & Status LEDs ---
  const genCenter = map.generator;
  const genPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.25, 0.06, 2.5)), mats.diamondPlate);
  genPad.position.set(genCenter.x, oy + 0.03, genCenter.z);
  root.add(genPad);
  const genBorder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.44, 0.04, 2.68)), mats.hazard);
  genBorder.position.set(genCenter.x, oy + 0.02, genCenter.z);
  root.add(genBorder);

  // Generator exhaust vent pipe anchored cleanly from enlarged muffler flange (top ~1.10m on pad) -> cast-iron elbows -> clamped vertical stack
  const exhCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.112, 0.06, 12)), mats.brass);
  exhCollar.position.set(genCenter.x + 0.18, oy + 1.04, genCenter.z - 0.34);
  root.add(exhCollar);
  const exhDrop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.072, 0.34, 10)), mats.steelDark);
  exhDrop.position.set(genCenter.x + 0.18, oy + 1.19, genCenter.z - 0.34);
  root.add(exhDrop);
  const exhElbowGen = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), mats.steelDark);
  exhElbowGen.position.set(genCenter.x + 0.18, oy + 1.36, genCenter.z - 0.34);
  root.add(exhElbowGen);
  const exhHorz = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.064, 1.24, 10)), mats.steelRusted);
  exhHorz.rotation.z = Math.PI / 2;
  exhHorz.position.set(genCenter.x - 0.43, oy + 1.36, genCenter.z - 0.34);
  root.add(exhHorz);
  const exhElbowWall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), mats.steelDark);
  exhElbowWall.position.set(genCenter.x - 1.04, oy + 1.36, genCenter.z - 0.34);
  root.add(exhElbowWall);
  const exhVert = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.066, 0.066, WH - 0.06, 10)), mats.steelRusted);
  exhVert.position.set(genCenter.x - 1.04, oy + (WH + 0.06) * 0.5, genCenter.z - 0.34);
  root.add(exhVert);
  const exhFloorBoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.07, 12)), mats.steelDark);
  exhFloorBoot.position.set(genCenter.x - 1.04, oy + 0.095, genCenter.z - 0.34);
  root.add(exhFloorBoot);
  const exhClampTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 12)), mats.steelDark);
  exhClampTop.position.set(genCenter.x - 1.04, oy + 2.35, genCenter.z - 0.34);
  root.add(exhClampTop);
  const exhCeilFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12)), mats.steelDark);
  exhCeilFlange.position.set(genCenter.x - 1.04, oy + WH - 0.03, genCenter.z - 0.34);
  root.add(exhCeilFlange);

  // Giant Soviet High-Voltage Switchgear Cabinet Wall («ВРУ-380В») on north wall
  const swPos = map.cellToWorld(3.4, 10.58);
  const swGroup = new THREE.Group();
  swGroup.position.set(swPos.x, oy, swPos.z);
  const swBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 2.25, 0.42)), mats.machineGreen);
  swBody.position.set(0, 1.125, 0.21);
  swGroup.add(swBody);
  // Rubber dielectric safety mat laid on floor in front of cabinet
  const dielecMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.024, 0.92)), mats.rubber);
  dielecMat.position.set(0, 0.012, 0.94);
  swGroup.add(dielecMat);
  // 3 analog voltage gauges + status lamps
  const swLedMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const gx = (i - 1) * 0.68;
    const bezel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 18)), mats.steelDark);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(gx, 1.72, 0.43);
    swGroup.add(bezel);
    const face = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.125, 18)), mats.gaugeFace);
    face.position.set(gx, 1.72, 0.46);
    swGroup.add(face);
    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd93226,
        emissive: new THREE.Color(0xa81d14),
        emissiveIntensity: 2.0,
        roughness: 0.3,
        metalness: 0.1,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 10)), ledMat);
    led.position.set(gx, 1.42, 0.44);
    swGroup.add(led);
    swLedMats.push(ledMat);
    // Copper busbar drop strips inside frame
    const bus = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.55, 0.025)), mats.copper);
    bus.position.set(gx, 0.95, 0.43);
    swGroup.add(bus);
  }
  root.add(swGroup);
  addStencilPlate(3.4, 10.54, 2.75, 0, 'НЕ ВЛЕЗАЙ · 380В', 'ВРУ-13 · ОПАСНО', '#e0483a', 'none', 2.15, 0.64);

  // Subtle rising exhaust puffs from generator vent when running
  const smokeCount = isSoftwareGl ? 8 : isTouchHardware ? 10 : 20;
  const smokePos = new Float32Array(smokeCount * 3);
  for (let i = 0; i < smokeCount; i++) {
    smokePos[i * 3] = genCenter.x - 1.04;
    smokePos[i * 3 + 1] = oy + 1.48;
    smokePos[i * 3 + 2] = genCenter.z - 0.34;
  }
  const smokeGeo = trackGeo(new THREE.BufferGeometry());
  const smokeAttr = new THREE.BufferAttribute(smokePos, 3);
  smokeGeo.setAttribute('position', smokeAttr);
  const smokeMat = trackMat(
    new THREE.PointsMaterial({
      color: 0x9aa4a8,
      size: 0.34,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      map: mats.softParticleTex,
    }),
  );
  const genSmoke = new THREE.Points(smokeGeo, smokeMat);
  root.add(genSmoke);

  // --- 6. WORKSHOP: Steel Pegboard Tool Wall, Fuel Drip Tray, «ОГНЕОПАСНО · ГСМ», Warm Hero Fuel Cone ---
  const pegTex = createPegboardTexture(trackTex);
  const pegPos = map.cellToWorld(4.8, 3.55);
  const pegGroup = new THREE.Group();
  pegGroup.position.set(pegPos.x, oy + 1.92, pegPos.z);
  pegGroup.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 1.32, 0.06)), mats.steelDark));
  const pegFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.05, 1.22)),
    trackMat(new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.72, metalness: 0.25 })),
  );
  pegFace.position.z = 0.036;
  pegGroup.add(pegFace);
  root.add(pegGroup);

  // Wooden slatted pallet frame + yellow/black drip curb directly beneath Fuel Canister
  const fp = map.fuelCan;
  const fuelPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.032, 0.85)), mats.hazard);
  fuelPad.position.set(fp.x, oy + 0.016, fp.z);
  root.add(fuelPad);
  const fuelTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.044, 0.66)), mats.steelDark);
  fuelTray.position.set(fp.x, oy + 0.022, fp.z);
  root.add(fuelTray);
  addStencilPlate(3.4, 3.54, 2.55, 0, 'ОГНЕОПАСНО · ГСМ', 'ТОПЛИВО АИ-92', '#e09a3c', 'none', 1.85, 0.56);

  // Soft warm amber cone spotlighting the workshop fuel canister hero pickup
  const fuelCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 1.45, WH - 0.2, 14, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb858,
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  fuelCone.position.set(fp.x, oy + (WH - 0.2) / 2, fp.z);
  root.add(fuelCone);

  populateShelf(2.1, 6.6, Math.PI * 0.5);

  // --- 7. DISPATCH: Full Soviet Elevator Control & Telemetry Room (replaces barren empty box!) ---
  const shaftSchTex = createShaftSchematicTexture(trackTex);
  const dSchPos = map.cellToWorld(11.5, 0.54);
  const dSchGroup = new THREE.Group();
  dSchGroup.position.set(dSchPos.x, oy + 2.48, dSchPos.z);
  dSchGroup.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 1.92, 0.12)), mats.steelDark));
  const dSchFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.64, 1.72)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: shaftSchTex,
        emissiveMap: shaftSchTex,
        emissive: new THREE.Color(0x88dce8),
        emissiveIntensity: 0.48,
        roughness: 0.32,
        metalness: 0.14,
      }),
    ),
  );
  dSchFace.position.z = 0.066;
  dSchGroup.add(dSchFace);
  root.add(dSchGroup);

  // Overhead rotating/pulsing amber alarm dome in Dispatch
  const dBeaconPos = map.cellToWorld(11.5, 2.95);
  const dBeaconBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 14)), mats.steelDark);
  dBeaconBase.position.set(dBeaconPos.x, oy + WH - 0.07, dBeaconPos.z);
  root.add(dBeaconBase);
  const dBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1814,
      emissive: new THREE.Color(0xd94b20),
      emissiveIntensity: 0.3,
      roughness: 0.24,
      metalness: 0.1,
    }),
  );
  const dBeaconDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), dBeaconMat);
  dBeaconDome.position.set(dBeaconPos.x, oy + WH - 0.2, dBeaconPos.z);
  root.add(dBeaconDome);
  const beaconLight: PrologueVirtualLightState = {
    x: dBeaconPos.x,
    y: oy + WH - 0.45,
    z: dBeaconPos.z,
    color: 0xff6b2e,
    intensity: 0,
    distance: 12,
  };

  // Shared materials for Dispatch Control Room console & relay racks
  const consolePaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x394542, roughness: 0.56, metalness: 0.38 }),
  );
  const consoleTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x222829, roughness: 0.62, metalness: 0.52 }),
  );
  const deskTopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4732, roughness: 0.68, metalness: 0.08 }),
  );
  const ledGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x244230, emissive: 0x52eb94, emissiveIntensity: 1.6, roughness: 0.2 }),
  );
  const ledAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b3518, emissive: 0xf2b046, emissiveIntensity: 1.5, roughness: 0.2 }),
  );
  const ledRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4d1814, emissive: 0xff4538, emissiveIntensity: 1.7, roughness: 0.2 }),
  );
  const dGaugeTex = trackTex(createAnalogGaugeTexture(4));
  const dGaugeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: dGaugeTex, roughness: 0.25, metalness: 0.1 }),
  );
  const matRubber = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1d1f, roughness: 0.88, metalness: 0.05 }),
  );

  // 7A. Wide Continuous Multi-Bay Operator Control Console Desk flanking the central clue table (cx=11.6, cz=2.0)
  const addConsoleWing = (cx: number, cz: number, width: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const wg = new THREE.Group();
    wg.position.set(p.x, oy, p.z);
    wg.rotation.y = rotY;
    // Kick plinth + steel cabinet pedestal + laminated tabletop flush at y = 0.78m (matches clue table!)
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.1, 0.1, 0.86)), consoleTrimMat);
    plinth.position.set(0, 0.05, 0);
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.64, 0.9)), consolePaintMat);
    cab.position.set(0, 0.42, 0);
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.12, 0.06, 1.04)), deskTopMat);
    top.position.set(0, 0.77, 0);
    wg.add(plinth, cab, top);
    // Front cabinet doors & brass handles facing operator (south / +Z)
    const bays = Math.max(2, Math.round(width / 1.1));
    for (let i = 0; i < bays; i++) {
      const bx = -width * 0.5 + (i + 0.5) * (width / bays);
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width / bays - 0.12, 0.52, 0.03)), consoleTrimMat);
      door.position.set(bx, 0.42, 0.455);
      const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.025, 0.04)), mats.brass);
      handle.position.set(bx, 0.56, 0.478);
      wg.add(door, handle);
    }
    // Raised slanted instrument fascia strip along rear edge of desk wing
    const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.08, 0.36, 0.34)), consolePaintMat);
    fascia.position.set(0, 0.94, -0.34);
    fascia.rotation.x = 0.38;
    wg.add(fascia);
    // Analog dial gauges & glowing pilot lamp row along fascia
    const gaugeCount = Math.max(2, Math.round(width / 0.82));
    for (let g = 0; g < gaugeCount; g++) {
      const gx = -width * 0.4 + (g / Math.max(1, gaugeCount - 1)) * (width * 0.8);
      const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12)), dGaugeMat);
      dial.rotation.x = Math.PI / 2 + 0.38;
      dial.position.set(gx, 0.98, -0.17);
      const led = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.055, 0.035, 0.035)),
        g % 3 === 0 ? ledRedMat : g % 2 === 0 ? ledAmberMat : ledGreenMat,
      );
      led.position.set(gx + 0.13, 0.95, -0.155);
      wg.add(dial, led);
    }
    // Heavy red emergency lift stop button box
    const stopBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.16)), mats.craneYellow);
    stopBox.position.set(width * 0.34, 0.835, 0.2);
    const stopBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.06, 10)), ledRedMat);
    stopBtn.position.set(width * 0.34, 0.895, 0.2);
    wg.add(stopBox, stopBtn);
    root.add(wg);
  };
  // Left & Right console wings wrapping cleanly onto both sides of the central clue table (cx=11.6, cz=2.0)
  addConsoleWing(10.52, 1.98, 2.55, 0.12);
  addConsoleWing(12.68, 1.98, 2.55, -0.12);
  // Central back instrument bridge joining the two wings behind the red phone & clue log
  addConsoleWing(11.6, 1.62, 1.9, 0);

  // Two Soviet operator swivel chairs pushed back/angled naturally in front of the console
  const addOperatorChair = (cx: number, cz: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const ch = new THREE.Group();
    ch.position.set(p.x, oy, p.z);
    ch.rotation.y = rotY;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.44, 8)), mats.steelDark);
    pole.position.y = 0.24;
    ch.add(pole);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.04, 0.34)), mats.steelDark);
      leg.position.set(Math.sin(ang) * 0.16, 0.05, Math.cos(ang) * 0.16);
      leg.rotation.y = ang;
      ch.add(leg);
    }
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.075, 0.46)), matRubber);
    seat.position.y = 0.48;
    const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.44, 0.05)), mats.steelDark);
    spine.position.set(0, 0.68, 0.21);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.06)), matRubber);
    back.position.set(0, 0.88, 0.19);
    ch.add(seat, spine, back);
    root.add(ch);
  };
  addOperatorChair(10.68, 2.52, -0.52);
  addOperatorChair(12.56, 2.66, 0.68);

  // 7B. Full Rear Wall Master Relay / Telemetry Rack Banks flanking the backlit shaft schematic!
  const addRelayRack = (cx: number, cz: number, count: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, oy, p.z);
    rg.rotation.y = rotY;
    const rw = 1.02;
    const totalW = count * rw;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.12, 0.12, 0.72)), consoleTrimMat);
    base.position.set(0, 0.06, 0);
    rg.add(base);
    for (let i = 0; i < count; i++) {
      const rx = -totalW * 0.5 + (i + 0.5) * rw;
      const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw - 0.06, 2.38, 0.66)), consolePaintMat);
      cab.position.set(rx, 1.31, 0);
      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw - 0.18, 2.18, 0.04)), consoleTrimMat);
      face.position.set(rx, 1.31, 0.335);
      rg.add(cab, face);
      // Horizontal relay module stripes, voltmeters & glowing status LEDs
      for (const my of [0.75, 1.25, 1.75, 2.12]) {
        const slot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw - 0.28, 0.14, 0.03)), mats.steelRusted);
        slot.position.set(rx, my, 0.36);
        rg.add(slot);
        const led = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.055, 0.035, 0.03)),
          (i + Math.round(my * 10)) % 3 === 0 ? ledAmberMat : (i + Math.round(my * 10)) % 5 === 0 ? ledRedMat : ledGreenMat,
        );
        led.position.set(rx - 0.24, my, 0.378);
        rg.add(led);
      }
      // Vertical steel conduit rising neatly into overhead cable tray
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.28, 6)), mats.steelRusted);
      pipe.position.set(rx, 3.1, -0.1);
      rg.add(pipe);
    }
    root.add(rg);
  };
  addRelayRack(9.55, 0.72, 3, 0);
  addRelayRack(13.45, 0.72, 3, 0);

  // Overhead horizontal galvanized steel cable tray linking both relay banks above the schematic
  const trayPos = map.cellToWorld(11.5, 0.75);
  const trayBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.8, 0.1, 0.42)), consoleTrimMat);
  trayBar.position.set(trayPos.x, oy + 3.45, trayPos.z);
  root.add(trayBar);

  // West wall filing cabinets & radiator + East wall archive rack & fire extinguisher + Round Soviet clock!
  const addFilingCabinet = (cx: number, cz: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const fg = new THREE.Group();
    fg.position.set(p.x, oy, p.z);
    fg.rotation.y = rotY;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 1.48, 0.56)), consolePaintMat);
    body.position.y = 0.74;
    fg.add(body);
    for (let d = 0; d < 4; d++) {
      const dr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.28, 0.03)), consoleTrimMat);
      dr.position.set(0, 0.24 + d * 0.34, 0.285);
      const hdl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.03, 0.04)), mats.brass);
      hdl.position.set(0, 0.28 + d * 0.34, 0.305);
      fg.add(dr, hdl);
    }
    root.add(fg);
  };
  addFilingCabinet(8.72, 1.85, Math.PI / 2);
  addFilingCabinet(8.72, 2.22, Math.PI / 2);

  // Wall clock (stopped at 03:17) on the East wall above the archive rack
  const clkPos = map.cellToWorld(14.44, 1.95);
  const clkRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16)), consoleTrimMat);
  clkRim.rotation.z = Math.PI / 2;
  clkRim.position.set(clkPos.x, oy + 2.55, clkPos.z);
  const clkFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16)), dGaugeMat);
  clkFace.rotation.z = Math.PI / 2;
  clkFace.position.set(clkPos.x - 0.005, oy + 2.55, clkPos.z);
  root.add(clkRim, clkFace);

  // Grounded anti-static rubber mats + thick armored floor cables tying rear racks straight into the console
  const addDispatchMat = (cx: number, cz: number, sx: number, sz: number) => {
    const p = map.cellToWorld(cx, cz);
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sx, sz)), matRubber);
    m.rotation.x = -Math.PI / 2;
    m.position.set(p.x, oy + 0.014, p.z);
    root.add(m);
  };
  addDispatchMat(11.6, 2.55, 8.8, 2.2);
  addDispatchMat(11.5, 3.35, 3.6, 1.6);

  for (const [cx0, cx1] of [[9.8, 10.5], [13.2, 12.6]] as const) {
    const a = map.cellToWorld(cx0, 0.92);
    const b = map.cellToWorld(cx1, 1.82);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, oy + 0.04, a.z),
      new THREE.Vector3((a.x + b.x) * 0.5, oy + 0.04, (a.z + b.z) * 0.5 + 0.22),
      new THREE.Vector3(b.x, oy + 0.04, b.z),
    ]);
    const cab = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.045, 6, false)), mats.rubber);
    root.add(cab);
  }

  // Hanging overhead fluorescent hood bar directly above the operator console for dramatic control-room focus
  const hoodPos = map.cellToWorld(11.6, 1.98);
  const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.14, 0.42)), consoleTrimMat);
  hood.position.set(hoodPos.x, oy + 3.25, hoodPos.z);
  const tube = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.2, 0.06, 0.2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd0efe8,
        emissive: 0x8fe8d2,
        emissiveIntensity: 1.55,
        roughness: 0.25,
      }),
    ),
  );
  tube.position.set(hoodPos.x, oy + 3.16, hoodPos.z);
  root.add(hood, tube);
  for (const hx of [-3.4, 3.4]) {
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 6)), mats.steelDark);
    rod.position.set(hoodPos.x + hx, oy + 3.85, hoodPos.z);
    root.add(rod);
  }

  // --- 8. Directional Stencil Signs inside corridors for effortless navigation ---
  addStencilPlate(16.0, 15.52, 2.3, 0, 'КПП ОХРАНЫ', 'ПОСТ №1', '#69b88a', 'right', 1.45, 0.46);
  addStencilPlate(7.0, 12.52, 2.3, 0, 'ЩИТОВАЯ 380В', 'ГЕНЕРАТОР', '#e06646', 'left', 1.55, 0.48);
  addStencilPlate(16.0, 11.52, 2.3, 0, 'АРХИВ СМЕНЫ', 'ЖУРНАЛЫ', '#8aa4c8', 'right', 1.45, 0.46);
  addStencilPlate(7.8, 4.54, 2.45, 0, 'МАСТЕРСКАЯ', 'ТОПЛИВО АИ-92', '#c49650', 'left', 1.65, 0.5);
  addStencilPlate(15.2, 4.54, 2.45, 0, 'АРХИВ СМЕНЫ', 'ДОКУМЕНТЫ', '#8aa4c8', 'right', 1.65, 0.5);

  // --- 9. Atmospheric Leaking Pipe Water Drips & Expanding Puddle Ripples ---
  const dripSpecs = [
    { ...map.cellToWorld(10.2, 13.4), phase: 0.0 },
    { ...map.cellToWorld(3.8, 6.2), phase: 1.7 },
    { ...map.cellToWorld(18.8, 10.6), phase: 0.9 },
  ];
  const dropGeo = trackGeo(new THREE.SphereGeometry(0.028, 6, 6));
  const dropMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xaad4e6, transparent: true, opacity: 0.72 }),
  );
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.08, 0.13, 20));
  rippleGeo.rotateX(-Math.PI / 2);
  const drips = dripSpecs.map((ds) => {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.position.set(ds.x, oy + WH - 0.65, ds.z);
    root.add(drop);
    const ripMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x9ac6d8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    const ripple = new THREE.Mesh(rippleGeo, ripMat);
    ripple.position.set(ds.x, oy + 0.042, ds.z);
    root.add(ripple);
    return { x: ds.x, z: ds.z, phase: ds.phase, drop, ripple, ripMat };
  });

  // --- Animation Tick ---
  let genActive = false;
  const setGeneratorActive = (active: boolean) => {
    genActive = active;
  };

  const update = (
    time: number,
    _dt: number,
    generatorStarted: boolean,
    elevatorUnlocked: boolean,
    _magDoorOpen: boolean,
  ) => {
    genActive = generatorStarted;

    // Flickering warm stove tongues & coal glow
    coalMat.emissiveIntensity = 2.8 + Math.sin(time * 9.3) * 0.55 + Math.sin(time * 17.1) * 0.25;
    stoveFlames.forEach((f, i) => {
      const s = 0.85 + Math.sin(time * (11 + i * 2.7) + i * 1.9) * 0.22;
      f.scale.set(0.92 + Math.cos(time * 8 + i) * 0.08, s, 0.92 + Math.sin(time * 9 + i) * 0.08);
      f.rotation.y = time * (i % 2 === 0 ? 1.2 : -1.5) + i;
    });

    // HV Switchgear cabinet LEDs flip crimson -> emerald green when generator starts!
    swLedMats.forEach((lm, idx) => {
      if (genActive) {
        const p = 0.82 + 0.18 * Math.sin(time * 4.5 + idx);
        lm.color.setHex(0x56f098);
        lm.emissive.setHex(0x28c86a);
        lm.emissiveIntensity = 1.9 * p;
      } else {
        lm.color.setHex(0xd93226);
        lm.emissive.setHex(0xa81d14);
        lm.emissiveIntensity = 1.6 + 0.4 * Math.sin(time * 2.2 + idx * 1.3);
      }
    });

    // Generator exhaust smoke puffs rising precisely from the exhaust manifold elbow & clamped vertical stack
    if (genActive) {
      smokeMat.opacity = 0.22;
      for (let i = 0; i < smokeCount; i++) {
        const cyc = (time * 0.65 + i / smokeCount) % 1;
        smokePos[i * 3] = genCenter.x - 1.04 + Math.sin(time * 2 + i) * 0.12 * cyc;
        smokePos[i * 3 + 1] = oy + 1.42 + cyc * 2.4;
        smokePos[i * 3 + 2] = genCenter.z - 0.34 + Math.cos(time * 1.7 + i) * 0.12 * cyc;
      }
      smokeAttr.needsUpdate = true;
    } else {
      smokeMat.opacity = 0;
    }

    // Energized traveling current pulses along armored cable -> Keypad «КП-13»
    if (genActive) {
      pulseMat.color.setHex(elevatorUnlocked ? 0x58ff9c : 0xffc858);
      pulseMat.opacity = 0.78;
      cablePulses.forEach((pm, i) => {
        pm.visible = true;
        const u = ((time * 0.28 + i / cablePulses.length) % 1 + 1) % 1;
        cableCurve.getPoint(u, tempPt);
        pm.position.copy(tempPt);
        pm.position.y += 0.03;
      });
    } else {
      pulseMat.opacity = 0;
      cablePulses.forEach((pm) => {
        pm.visible = false;
      });
    }

    // Dispatch warning beacon pulses once generator restores power
    if (genActive) {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(time * 4.4), 2.5);
      dBeaconMat.color.setHex(elevatorUnlocked ? 0x56f098 : 0xff7e30);
      dBeaconMat.emissive.setHex(elevatorUnlocked ? 0x24c868 : 0xe84a18);
      dBeaconMat.emissiveIntensity = 0.8 + pulse * 2.4;
      beaconLight.color = elevatorUnlocked ? 0x48e88c : 0xff6b2e;
      beaconLight.intensity = 2.0 + pulse * 10.0;
    } else {
      dBeaconMat.emissiveIntensity = 0.25;
      beaconLight.intensity = 0;
    }

    // Round elevator dial gently trembles with standby tension when unlocked
    dialNeedle.rotation.z = elevatorUnlocked
      ? -1.04 + Math.sin(time * 9.5) * 0.03
      : -1.04 + Math.sin(time * 1.4) * 0.01;

    // Animated falling water droplets & puddle ripple expansion
    for (const d of drips) {
      const period = 2.15;
      const t = (time + d.phase) % period;
      if (t < 0.75) {
        const f = t / 0.75;
        d.drop.visible = true;
        d.drop.position.y = oy + WH - 0.65 - (WH - 0.68) * f * f;
        d.ripMat.opacity = 0;
      } else {
        d.drop.visible = false;
        const r = Math.min(1, (t - 0.75) / 0.85);
        d.ripple.scale.setScalar(0.55 + r * 3.8);
        d.ripMat.opacity = Math.max(0, (1 - r) * 0.52);
      }
    }
  };

  return {
    update,
    setStoveAnchor,
    setGeneratorActive,
    beaconLight,
  };
}

/**
 * Adds authentic Soviet desk clutter (banker/clip lamp, mug, folders, tools) directly onto
 * prologue clue/note tables using local coordinates where tabletop surface is y = 0.
 */
export function attachPrologueDeskClutter(
  tableGroup: THREE.Group,
  kind: 'clue_guard' | 'clue_archive' | 'clue_gen' | 'clue_dispatch' | 'note_entry' | 'note_workshop',
  mats: FactoryMaterialLibrary,
  trackers: PrologueTrackers,
) {
  const { trackGeo, trackMat } = trackers;

  // Miniature gooseneck industrial desk lamp seated flush at back-left corner
  const addLamp = (colorHex: number, shadeHex: number, lx = -0.27, lz = -0.2) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 0.025, 12)), mats.steelDark);
    base.position.y = 0.0125;
    lamp.add(base);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 8)), mats.brass);
    stem.position.set(0.02, 0.14, 0.01);
    stem.rotation.z = -0.2;
    lamp.add(stem);
    const shadeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: shadeHex,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 0.75,
        roughness: 0.35,
        metalness: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.088, 0.1, 12, 1, true)), shadeMat);
    shade.position.set(0.075, 0.26, 0.04);
    shade.rotation.z = -0.45;
    lamp.add(shade);
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.028, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color: colorHex })),
    );
    bulb.position.set(0.075, 0.23, 0.04);
    lamp.add(bulb);
    tableGroup.add(lamp);
  };

  // Enamel Soviet mug
  const addMug = (mx: number, mz: number, colHex: number) => {
    const mug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.42, metalness: 0.18 })),
    );
    mug.position.set(mx, 0.0475, mz);
    tableGroup.add(mug);
  };

  // Stack of archival folders
  const addFolderStack = (fx: number, fz: number) => {
    for (let i = 0; i < 2; i++) {
      const folder = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.3)),
        trackMat(new THREE.MeshStandardMaterial({ color: i === 0 ? 0x6b563a : 0x42382b, roughness: 0.88 })),
      );
      folder.position.set(fx, 0.016 + i * 0.033, fz);
      folder.rotation.y = i === 0 ? 0.18 : -0.1;
      tableGroup.add(folder);
    }
  };

  if (kind === 'clue_guard') {
    addLamp(0x69f0a8, 0x1a5638);
    addMug(0.26, -0.16, 0x5c7d78);
  } else if (kind === 'clue_archive') {
    addLamp(0xffcb78, 0x4c341a);
    addFolderStack(0.26, -0.14);
  } else if (kind === 'clue_gen') {
    addLamp(0xff9b5c, 0x522618);
    // Brass multimeter block
    const meter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.045, 0.19)), mats.craneYellow);
    meter.position.set(0.26, 0.0225, -0.12);
    meter.rotation.y = -0.3;
    tableGroup.add(meter);
  } else if (kind === 'clue_dispatch') {
    addLamp(0xff5a42, 0x521814);
    addMug(0.27, -0.17, 0xb8a88c);
  } else if (kind === 'note_entry') {
    addLamp(0xffbe68, 0x3b352e);
  } else if (kind === 'note_workshop') {
    addLamp(0xffb452, 0x44321e);
    addMug(0.24, -0.15, 0x8a3022);
  }
}

/**
 * Helper used by upgraded cassette deck («Электроника-302») inside prologueScene.ts.
 */
export function buildVintageCassetteDeck(
  mats: FactoryMaterialLibrary,
  trackers: PrologueTrackers,
): { group: THREE.Group; ledMat: THREE.MeshStandardMaterial; reels: THREE.Object3D[] } {
  const { trackGeo, trackMat } = trackers;
  const g = new THREE.Group();

  // Main chassis & dark wood side cheeks
  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.36)), mats.steelDark);
  body.position.y = 0.08;
  g.add(body);
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.17, 0.37)), mats.woodDark);
    cheek.position.set(sx * 0.28, 0.085, 0);
    g.add(cheek);
  }

  // Brushed aluminum faceplate
  const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.018, 0.22)), mats.chrome);
  plate.position.set(0, 0.168, -0.05);
  g.add(plate);

  // Backlit amber VU level meter window using repo's createVuMeterTexture()!
  const vuTex = trackers.trackTex(createVuMeterTexture());
  const vu = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.16, 0.068)),
    trackMat(new THREE.MeshBasicMaterial({ map: vuTex })),
  );
  vu.rotation.x = -Math.PI / 2;
  vu.position.set(0.14, 0.179, -0.09);
  g.add(vu);

  // Twin spinning brass cassette reels
  const reelGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 16));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.028, 6));
  const reels: THREE.Object3D[] = [];
  for (const rx of [-0.14, -0.01]) {
    const rg = new THREE.Group();
    rg.position.set(rx, 0.18, -0.03);
    rg.add(new THREE.Mesh(reelGeo, mats.brass));
    rg.add(new THREE.Mesh(hubGeo, mats.steelDark));
    g.add(rg);
    reels.push(rg);
  }

  // Transport buttons row
  for (let i = 0; i < 5; i++) {
    const btn = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.028, 0.055)),
      i === 0 ? mats.valveRed : mats.rubber,
    );
    btn.position.set(-0.14 + i * 0.072, 0.168, 0.11);
    g.add(btn);
  }

  // Status LED (flips red -> emerald when listened to)
  const ledMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b2c,
      emissive: new THREE.Color(0xdf3022),
      emissiveIntensity: 2.3,
      roughness: 0.25,
      metalness: 0.1,
    }),
  );
  const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), ledMat);
  led.position.set(0.22, 0.175, 0.08);
  g.add(led);

  // Soft speaker grille slits on top
  const grill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.008, 0.09)), mats.rubber);
  grill.position.set(0.14, 0.177, 0.01);
  g.add(grill);

  return { group: g, ledMat, reels };
}
