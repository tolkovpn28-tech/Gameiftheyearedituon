import type { MapSnapshot, ZoneId } from './types';

export interface PhoneMapGrid {
  width: number;
  height: number;
  cellSize: number;
  originX: number;
  originZ: number;
  walls: Uint8Array;
  zones: ZoneId[];
}

export interface PhoneHintMarker {
  x: number;
  z: number;
  kind: 'objective' | 'clue' | 'relay' | 'exit' | 'terminal' | 'secret';
  label?: string;
}

export interface PhoneScreenState {
  phase: 'prologue' | 'playing';
  zoneName: string;
  elapsedSeconds: number;
  battery: number;
  mapDownloaded: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  powerRestored?: boolean;
  puzzleEntered?: boolean;
  eastUnlocked?: boolean;
  denisKilled?: boolean;
  grid: PhoneMapGrid | null;
  snapshot: MapSnapshot | null;
  prologueHints?: PhoneHintMarker[];
  downloadFlash?: number;
}

const ZONE_SHORT_LABELS: Partial<Record<ZoneId, string>> = {
  main_hall: 'ГЛАВНЫЙ ЦЕХ',
  gate: 'ВОРОТА',
  boiler: 'КОТЕЛЬНАЯ',
  rmc: 'РМЦ',
  pump: 'НАСОСНАЯ',
  substation: 'ЩП-13',
  storage: 'СКЛАД',
  compressor: 'КОМПР.',
  garage: 'ГАРАЖ',
  otk_lab: 'ОТК',
  locker_room: 'РАЗДЕВАЛКА',
  canteen: 'СТОЛОВАЯ',
  dispatch: 'ДИСПЕТЧ.',
  puzzle_wing: 'УЗЕЛ КИПиА',
  lathe: 'ТОКАРНЫЙ',
  fitters: 'СЛЕСАРНЫЙ',
  foundry: 'ЛИТЕЙНЫЙ',
  tool_crib: 'ИНСТРУМ.',
  vent_hall: 'ВЕНТ. ЗАЛ',
  press_hall: 'ПРЕССОВЫЙ',
  secret_archive: 'СЕКТОР-0',
  descent_tunnel: 'ШАХТА −2',
  prologue_vestibule: 'ВЕСТИБЮЛЬ',
  prologue_lobby: 'ХОЛЛ',
  prologue_guard: 'ОХРАНА',
  prologue_archive: 'АРХИВ',
  prologue_generator: 'ЩИТОВАЯ',
  prologue_workshop: 'МАСТЕРСКАЯ',
  prologue_dispatch: 'ДИСПЕТЧ.',
  prologue_elevator: 'ЛИФТ №13',
};

function formatMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

interface CachedMapLayer {
  canvas: HTMLCanvasElement;
  wallsRef: Uint8Array;
  phase: 'prologue' | 'playing';
  gridWidth: number;
  gridHeight: number;
  scale: number;
  worldW: number;
  worldH: number;
  pxW: number;
  pxH: number;
}

interface CachedStaticChrome {
  width: number;
  height: number;
  bgGrad: CanvasGradient;
  glareGrad: CanvasGradient;
  coneGrad: CanvasGradient;
}

let cachedMap: CachedMapLayer | null = null;
let cachedChrome: CachedStaticChrome | null = null;

const CONE_LEN = 58;

function getChrome(ctx: CanvasRenderingContext2D, width: number, height: number): CachedStaticChrome {
  if (cachedChrome && cachedChrome.width === width && cachedChrome.height === height) {
    return cachedChrome;
  }
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0a131c');
  bgGrad.addColorStop(0.5, '#0c1824');
  bgGrad.addColorStop(1, '#081018');

  const glareGrad = ctx.createLinearGradient(0, 0, width * 0.5, height * 0.55);
  glareGrad.addColorStop(0, 'rgba(220, 240, 255, 0.055)');
  glareGrad.addColorStop(0.55, 'rgba(220, 240, 255, 0.0)');

  const coneGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, CONE_LEN);
  coneGrad.addColorStop(0, 'rgba(104, 240, 172, 0.44)');
  coneGrad.addColorStop(1, 'rgba(104, 240, 172, 0.0)');

  cachedChrome = { width, height, bgGrad, glareGrad, coneGrad };
  return cachedChrome;
}

function getBakedMapLayer(
  phase: 'prologue' | 'playing',
  grid: PhoneMapGrid,
  scale: number,
): CachedMapLayer {
  const worldW = grid.width * grid.cellSize;
  const worldH = grid.height * grid.cellSize;
  if (
    cachedMap &&
    cachedMap.wallsRef === grid.walls &&
    cachedMap.phase === phase &&
    cachedMap.gridWidth === grid.width &&
    cachedMap.gridHeight === grid.height &&
    Math.abs(cachedMap.scale - scale) < 0.01
  ) {
    return cachedMap;
  }

  // Cap offscreen backing canvas to stay fast and memory-safe on mobile WebGL
  const rawW = Math.ceil(worldW * scale);
  const rawH = Math.ceil(worldH * scale);
  const capRatio = Math.min(1, 1536 / Math.max(1, Math.max(rawW, rawH)));
  const effScale = scale * capRatio;
  const pxW = Math.max(1, Math.ceil(worldW * effScale));
  const pxH = Math.max(1, Math.ceil(worldH * effScale));

  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const bctx = canvas.getContext('2d')!;

  bctx.fillStyle = '#070e15';
  bctx.fillRect(0, 0, pxW, pxH);

  // Subtle world-aligned blueprint coordinate grid (baked once)
  const gridStepPx = 6 * effScale;
  if (gridStepPx >= 10) {
    bctx.strokeStyle = 'rgba(110, 178, 224, 0.07)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    for (let x = 0; x <= pxW; x += gridStepPx) {
      bctx.moveTo(x, 0);
      bctx.lineTo(x, pxH);
    }
    for (let y = 0; y <= pxH; y += gridStepPx) {
      bctx.moveTo(0, y);
      bctx.lineTo(pxW, y);
    }
    bctx.stroke();
  }

  const cellPx = Math.max(1, grid.cellSize * effScale);
  const zoneSum = new Map<ZoneId, { sx: number; sy: number; n: number }>();

  // Floor fills & static room centroids
  for (let cz = 0; cz < grid.height; cz++) {
    const rowOff = cz * grid.width;
    const py = cz * cellPx;
    for (let cx = 0; cx < grid.width; cx++) {
      const idx = rowOff + cx;
      if (grid.walls[idx] === 1) continue;
      const px = cx * cellPx;
      const zid = grid.zones[idx];
      bctx.fillStyle =
        zid === 'puzzle_wing'
          ? 'rgba(138, 120, 214, 0.28)'
          : zid === 'secret_archive'
          ? 'rgba(72, 192, 224, 0.28)'
          : zid === 'press_hall' || zid === 'foundry'
          ? 'rgba(220, 142, 76, 0.26)'
          : zid === 'prologue_elevator' || zid === 'descent_tunnel'
          ? 'rgba(92, 214, 152, 0.28)'
          : 'rgba(66, 122, 162, 0.24)';
      bctx.fillRect(px, py, cellPx + 0.6, cellPx + 0.6);

      if (zid && zid !== 'corridor') {
        const acc = zoneSum.get(zid);
        if (acc) {
          acc.sx += px + cellPx * 0.5;
          acc.sy += py + cellPx * 0.5;
          acc.n++;
        } else {
          zoneSum.set(zid, { sx: px + cellPx * 0.5, sy: py + cellPx * 0.5, n: 1 });
        }
      }
    }
  }

  // Crisp wall contours (baked once!)
  bctx.fillStyle = '#629bc2';
  const contourPad = Math.max(1.4, cellPx * 0.24);
  for (let cz = 0; cz < grid.height; cz++) {
    const rowOff = cz * grid.width;
    const wy = cz * cellPx;
    for (let cx = 0; cx < grid.width; cx++) {
      const idx = rowOff + cx;
      if (grid.walls[idx] !== 1) continue;
      const leftOpen = cx > 0 && grid.walls[idx - 1] === 0;
      const rightOpen = cx + 1 < grid.width && grid.walls[idx + 1] === 0;
      const topOpen = cz > 0 && grid.walls[idx - grid.width] === 0;
      const botOpen = cz + 1 < grid.height && grid.walls[idx + grid.width] === 0;
      if (!leftOpen && !rightOpen && !topOpen && !botOpen) continue;
      const wx = cx * cellPx;
      if (leftOpen) bctx.fillRect(wx, wy, contourPad, cellPx + 0.5);
      if (rightOpen) bctx.fillRect(wx + cellPx - contourPad, wy, contourPad, cellPx + 0.5);
      if (topOpen) bctx.fillRect(wx, wy, cellPx + 0.5, contourPad);
      if (botOpen) bctx.fillRect(wx, wy + cellPx - contourPad, cellPx + 0.5, contourPad);
    }
  }

  // Pre-bake room labels with crisp dark outline halo
  bctx.font = `700 ${Math.max(11, Math.round(13 * capRatio))}px "IBM Plex Mono", monospace`;
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.lineWidth = 3.5;
  bctx.strokeStyle = 'rgba(6, 12, 19, 0.92)';
  bctx.fillStyle = 'rgba(222, 240, 252, 0.90)';
  for (const [zid, acc] of zoneSum.entries()) {
    const label = ZONE_SHORT_LABELS[zid];
    if (!label || acc.n < 8) continue;
    const lx = acc.sx / acc.n;
    const ly = acc.sy / acc.n;
    bctx.strokeText(label, lx, ly);
    bctx.fillText(label, lx, ly);
  }

  cachedMap = {
    canvas,
    wallsRef: grid.walls,
    phase,
    gridWidth: grid.width,
    gridHeight: grid.height,
    scale: effScale,
    worldW,
    worldH,
    pxW,
    pxH,
  };
  return cachedMap;
}

function drawCrispTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign,
  baseline: CanvasTextBaseline,
) {
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = 'rgba(5, 10, 16, 0.94)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawPhoneScreen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  state: PhoneScreenState,
) {
  const chrome = getChrome(ctx, width, height);
  const uiScale = width / 768;

  ctx.save();
  ctx.fillStyle = chrome.bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Sleek slim top status bar
  const barH = Math.round(44 * uiScale);
  ctx.fillStyle = 'rgba(13, 24, 36, 0.96)';
  ctx.fillRect(0, 0, width, barH);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.28)';
  ctx.lineWidth = Math.max(1, 2 * uiScale);
  ctx.beginPath();
  ctx.moveTo(0, barH);
  ctx.lineTo(width, barH);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(20 * uiScale)}px "Oswald", sans-serif`;
  ctx.fillStyle = '#f2c77d';
  ctx.fillText(state.zoneName.toUpperCase(), Math.round(18 * uiScale), barH * 0.5 + 1);

  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(18 * uiScale)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = '#d9ebf7';
  ctx.fillText(formatMmSs(state.elapsedSeconds), width * 0.5, barH * 0.5 + 1);

  const batPct = Math.max(0, Math.min(100, Math.round(state.battery)));
  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(15 * uiScale)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = state.mapDownloaded ? '#67e0a8' : '#f08a72';
  ctx.fillText(
    state.mapDownloaded ? 'СХЕМА ОК' : 'ОФФЛАЙН',
    width - Math.round(110 * uiScale),
    barH * 0.5 + 1,
  );

  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#c8dfee';
  ctx.fillText(`${batPct}%`, width - Math.round(56 * uiScale), barH * 0.5 + 1);
  const bx = width - Math.round(46 * uiScale);
  const by = Math.round(12 * uiScale);
  const bw = Math.round(30 * uiScale);
  const bh = Math.round(20 * uiScale);
  ctx.strokeStyle = batPct < 20 ? '#ff6f61' : '#7cb8db';
  ctx.lineWidth = Math.max(1, 2 * uiScale);
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#7cb8db';
  ctx.fillRect(bx + bw, by + Math.round(5 * uiScale), Math.max(2, Math.round(4 * uiScale)), Math.round(10 * uiScale));
  const fillW = Math.max(2, Math.round((batPct / 100) * (bw - 6)));
  ctx.fillRect(bx + 3, by + 3, fillW, bh - 6);

  const legendH = Math.round(34 * uiScale);
  const mapTop = barH + Math.round(7 * uiScale);
  const mapBottom = height - legendH - Math.round(4 * uiScale);
  const mapLeft = Math.round(9 * uiScale);
  const mapRight = width - Math.round(9 * uiScale);
  const mapW = mapRight - mapLeft;
  const mapH = mapBottom - mapTop;

  ctx.fillStyle = '#070e15';
  ctx.fillRect(mapLeft, mapTop, mapW, mapH);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.30)';
  ctx.lineWidth = Math.max(1, 1.5 * uiScale);
  ctx.strokeRect(mapLeft, mapTop, mapW, mapH);

  if (!state.mapDownloaded || !state.grid) {
    ctx.strokeStyle = 'rgba(110, 178, 224, 0.08)';
    ctx.lineWidth = 1;
    const step = Math.round(36 * uiScale);
    ctx.beginPath();
    for (let x = mapLeft + step; x < mapRight; x += step) {
      ctx.moveTo(x, mapTop);
      ctx.lineTo(x, mapBottom);
    }
    for (let y = mapTop + step; y < mapBottom; y += step) {
      ctx.moveTo(mapLeft, y);
      ctx.lineTo(mapRight, y);
    }
    ctx.stroke();

    const cx = width * 0.5;
    const cy = (mapTop + mapBottom) * 0.5;
    ctx.strokeStyle = 'rgba(240, 138, 114, 0.8)';
    ctx.lineWidth = Math.max(1.5, 3 * uiScale);
    const rw = Math.round(104 * uiScale);
    const rh = Math.round(68 * uiScale);
    const ry = cy - Math.round(86 * uiScale);
    ctx.strokeRect(cx - rw * 0.5, ry, rw, rh);
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.33, ry + rh * 0.26);
    ctx.lineTo(cx + rw * 0.33, ry + rh * 0.74);
    ctx.moveTo(cx + rw * 0.33, ry + rh * 0.26);
    ctx.lineTo(cx - rw * 0.33, ry + rh * 0.74);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(28 * uiScale)}px "Oswald", sans-serif`;
    ctx.fillStyle = '#f5b0a0';
    ctx.fillText('СХЕМА НЕ ЗАГРУЖЕНА', cx, cy + Math.round(16 * uiScale));

    ctx.font = `500 ${Math.round(18 * uiScale)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = '#bfd4e3';
    ctx.fillText('Скачайте с терминала ПК', cx, cy + Math.round(52 * uiScale));
    ctx.fillStyle = '#f2c77d';
    ctx.fillText(
      state.phase === 'prologue' ? 'в Архиве или Диспетчерской' : 'у пульта видеонаблюдения',
      cx,
      cy + Math.round(82 * uiScale),
    );
  } else {
    const grid = state.grid;
    const worldW = grid.width * grid.cellSize;
    const worldH = grid.height * grid.cellSize;

    // Player-centered zoomed tactical blueprint
    const desiredViewH = state.phase === 'prologue' ? 28 : 42;
    const fitScale = Math.min(mapW / worldW, mapH / worldH);
    const zoomScale = mapH / desiredViewH;
    const desiredScale = Math.max(fitScale * 1.15, zoomScale);

    const baked = getBakedMapLayer(state.phase, grid, desiredScale);
    const scale = baked.scale;

    const viewWorldW = mapW / scale;
    const viewWorldH = mapH / scale;
    const minCenterX = grid.originX + viewWorldW * 0.5;
    const maxCenterX = grid.originX + worldW - viewWorldW * 0.5;
    const minCenterZ = grid.originZ + viewWorldH * 0.5;
    const maxCenterZ = grid.originZ + worldH - viewWorldH * 0.5;

    const camCenterX =
      minCenterX <= maxCenterX
        ? Math.max(minCenterX, Math.min(maxCenterX, state.playerX))
        : grid.originX + worldW * 0.5;
    const camCenterZ =
      minCenterZ <= maxCenterZ
        ? Math.max(minCenterZ, Math.min(maxCenterZ, state.playerZ))
        : grid.originZ + worldH * 0.5;

    const offX = mapLeft + mapW * 0.5 - (camCenterX - grid.originX) * scale;
    const offY = mapTop + mapH * 0.5 - (camCenterZ - grid.originZ) * scale;

    const toScreenX = (wx: number) => offX + (wx - grid.originX) * scale;
    const toScreenY = (wz: number) => offY + (wz - grid.originZ) * scale;

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapLeft + 1, mapTop + 1, mapW - 2, mapH - 2);
    ctx.clip();

    // Single fast GPU/canvas blit of the entire pre-baked blueprint!
    const srcX = (camCenterX - grid.originX) * scale - mapW * 0.5;
    const srcY = (camCenterZ - grid.originZ) * scale - mapH * 0.5;
    const clampedSrcX = Math.max(0, srcX);
    const clampedSrcY = Math.max(0, srcY);
    const clampedSrcR = Math.min(baked.pxW, srcX + mapW);
    const clampedSrcB = Math.min(baked.pxH, srcY + mapH);
    const copyW = clampedSrcR - clampedSrcX;
    const copyH = clampedSrcB - clampedSrcY;
    if (copyW > 0 && copyH > 0) {
      ctx.drawImage(
        baked.canvas,
        clampedSrcX,
        clampedSrcY,
        copyW,
        copyH,
        mapLeft + (clampedSrcX - srcX),
        mapTop + (clampedSrcY - srcY),
        copyW,
        copyH,
      );
    }

    // Blast door status ticks
    if (state.snapshot) {
      for (const d of state.snapshot.blastDoors) {
        const px = toScreenX(d.x);
        const py = toScreenY(d.z);
        if (px < mapLeft - 24 || px > mapRight + 24 || py < mapTop - 24 || py > mapBottom + 24) continue;
        ctx.fillStyle = d.open ? 'rgba(98, 224, 160, 0.78)' : 'rgba(235, 110, 92, 0.88)';
        const dw = (d.axis === 'z' ? Math.max(0.8, d.width) : 0.7) * scale;
        const dh = (d.axis === 'x' ? Math.max(0.8, d.depth) : 0.7) * scale;
        ctx.fillRect(px - dw * 0.5, py - dh * 0.5, Math.max(4, dw), Math.max(4, dh));
      }
    }

    // Objective & clue hint markers (NO Denis live tracking)
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.4);
    const pad = Math.round(18 * uiScale);
    ctx.font = `700 ${Math.max(10, Math.round(12 * uiScale))}px "IBM Plex Mono", monospace`;

    const drawHint = (wx: number, wz: number, rRaw: number, color: string, tag?: string) => {
      const px = toScreenX(wx);
      const py = toScreenY(wz);
      const r = rRaw * uiScale;
      const offscreen = px < mapLeft + pad || px > mapRight - pad || py < mapTop + pad || py > mapBottom - pad;

      if (offscreen) {
        const cx = mapLeft + mapW * 0.5;
        const cy = mapTop + mapH * 0.5;
        const dx = px - cx;
        const dy = py - cy;
        const ang = Math.atan2(dy, dx);
        const rx = Math.max(0.01, mapW * 0.5 - pad);
        const ry = Math.max(0.01, mapH * 0.5 - pad);
        const t = Math.min(
          Math.abs(dx) > 0.001 ? rx / Math.abs(dx) : Infinity,
          Math.abs(dy) > 0.001 ? ry / Math.abs(dy) : Infinity,
        );
        const ex = cx + dx * t;
        const ey = cy + dy * t;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(8 * uiScale, 0);
        ctx.lineTo(-5 * uiScale, -5 * uiScale);
        ctx.lineTo(-2.5 * uiScale, 0);
        ctx.lineTo(-5 * uiScale, 5 * uiScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (tag) {
          const tx = ex + (ex > cx ? -11 * uiScale : 11 * uiScale);
          const ty = Math.max(mapTop + 12 * uiScale, Math.min(mapBottom - 12 * uiScale, ey));
          drawCrispTag(ctx, tag, tx, ty, color, ex > cx ? 'right' : 'left', 'middle');
        }
        return;
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px, py - r);
      ctx.lineTo(px + r, py);
      ctx.lineTo(px, py + r);
      ctx.lineTo(px - r, py);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 12, 19, 0.85)';
      ctx.lineWidth = Math.max(1, 1.8 * uiScale);
      ctx.stroke();

      if (tag) {
        drawCrispTag(ctx, tag, px, py - r - 3 * uiScale, color, 'center', 'bottom');
      }
    };

    if (state.phase === 'prologue' && state.prologueHints) {
      for (const h of state.prologueHints) {
        const col =
          h.kind === 'exit'
            ? '#65e8a4'
            : h.kind === 'terminal'
            ? '#68d2f0'
            : h.kind === 'clue'
            ? '#f2c77d'
            : '#e0a24a';
        drawHint(h.x, h.z, h.kind === 'exit' ? 9.5 : 8.2, col, h.label);
      }
    } else if (state.snapshot) {
      const snap = state.snapshot;
      if (!snap.powerRestored) {
        for (const f of snap.fuses) {
          if (!f.collected) drawHint(f.x, f.z, 7.6 * (0.92 + 0.14 * pulse), '#f2c77d');
        }
        drawHint(snap.breakerX, snap.breakerZ, 9.2, '#f0a642', 'ЩП-13');
      }
      if (snap.puzzleEntered && !snap.eastUnlocked) {
        for (const c of snap.puzzleClues) {
          if (!c.found) drawHint(c.x, c.z, 7.4, '#8cc8ff');
        }
        if (!snap.puzzleGearCollected) {
          drawHint(snap.puzzleGear.x, snap.puzzleGear.z, 8.6, '#c4a6ff', 'ШЕСТ.');
        }
      }
      if (snap.eastUnlocked && !snap.denisKilled) {
        for (const r of snap.relays) {
          if (!r.active) drawHint(r.x, r.z, 8.2, '#f2a63a');
        }
        for (const tp of snap.trapParts) {
          if (!tp.collected) drawHint(tp.x, tp.z, 7.6, '#ffd680');
        }
        drawHint(snap.pressConsoleX, snap.pressConsoleZ, 9.4, snap.trapArmed ? '#65e8a4' : '#e68452', 'ПРЕСС');
      }
      if (snap.secretDoorOpen && snap.secretDisk && !snap.secretDisk.collected) {
        drawHint(snap.secretDisk.x, snap.secretDisk.z, 8.2, '#68d2f0', 'ДИСК');
      }
      if (snap.denisKilled) {
        drawHint(snap.gateX, snap.gateZ, 10.0, '#65e8a4', 'ВЫХОД');
        drawHint(snap.descentX, snap.descentZ, 9.6, '#68d2f0', 'ШАХТА');
      }
    }

    // Crisp player directional FOV cone + chevron marker (reuses cached radial gradient)
    const ppx = toScreenX(state.playerX);
    const ppy = toScreenY(state.playerZ);
    const fx = -Math.sin(state.playerYaw);
    const fz = -Math.cos(state.playerYaw);
    const angle = Math.atan2(fz, fx);

    ctx.save();
    ctx.translate(ppx, ppy);
    ctx.rotate(angle);
    ctx.fillStyle = chrome.coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, CONE_LEN, -0.46, 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#effff7';
    ctx.strokeStyle = '#071118';
    ctx.lineWidth = Math.max(1.5, 2.2 * uiScale);
    ctx.beginPath();
    ctx.moveTo(9 * uiScale, 0);
    ctx.lineTo(-6.5 * uiScale, -6 * uiScale);
    ctx.lineTo(-3.5 * uiScale, 0);
    ctx.lineTo(-6.5 * uiScale, 6 * uiScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // Soft confirmation flash right after downloading map from PC
  if (state.downloadFlash && state.downloadFlash > 0.01) {
    ctx.fillStyle = `rgba(101, 232, 164, ${Math.min(0.42, state.downloadFlash * 0.42)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Minimal slim bottom legend strip
  ctx.fillStyle = 'rgba(11, 20, 30, 0.96)';
  ctx.fillRect(0, height - legendH, width, legendH);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.24)';
  ctx.lineWidth = Math.max(1, 1.5 * uiScale);
  ctx.beginPath();
  ctx.moveTo(0, height - legendH);
  ctx.lineTo(width, height - legendH);
  ctx.stroke();

  ctx.font = `600 ${Math.max(10, Math.round(13 * uiScale))}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8cce2';
  ctx.fillText('▲ ВЫ    ◆ ОРИЕНТИРЫ    ▸ ЗА КРАЕМ', Math.round(16 * uiScale), height - legendH * 0.5);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7da2bc';
  ctx.fillText('[M] УБРАТЬ', width - Math.round(16 * uiScale), height - legendH * 0.5);

  ctx.fillStyle = chrome.glareGrad;
  ctx.fillRect(0, 0, width * 0.5, height * 0.55);

  ctx.restore();
}
