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

export function drawPhoneScreen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  state: PhoneScreenState,
) {
  ctx.save();

  // Deep architectural slate-navy LCD background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#0a131c');
  bgGrad.addColorStop(0.5, '#0c1824');
  bgGrad.addColorStop(1, '#081018');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Sleek slim top status bar (44px tall)
  const barH = 44;
  ctx.fillStyle = 'rgba(13, 24, 36, 0.94)';
  ctx.fillRect(0, 0, width, barH);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, barH);
  ctx.lineTo(width, barH);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 20px "Oswald", sans-serif';
  ctx.fillStyle = '#f2c77d';
  ctx.fillText(state.zoneName.toUpperCase(), 20, barH * 0.5 + 1);

  ctx.textAlign = 'center';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#d9ebf7';
  ctx.fillText(formatMmSs(state.elapsedSeconds), width * 0.5, barH * 0.5 + 1);

  // Status + compact battery icon on right
  const batPct = Math.max(0, Math.min(100, Math.round(state.battery)));
  ctx.textAlign = 'right';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = state.mapDownloaded ? '#67e0a8' : '#f08a72';
  ctx.fillText(state.mapDownloaded ? 'СХЕМА ОК' : 'ОФФЛАЙН', width - 114, barH * 0.5 + 1);

  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#c8dfee';
  ctx.fillText(`${batPct}%`, width - 58, barH * 0.5 + 1);
  ctx.strokeStyle = batPct < 20 ? '#ff6f61' : '#7cb8db';
  ctx.lineWidth = 2;
  ctx.strokeRect(width - 48, 12, 30, 20);
  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#7cb8db';
  ctx.fillRect(width - 18, 17, 4, 10);
  const fillW = Math.max(2, Math.round((batPct / 100) * 24));
  ctx.fillRect(width - 45, 15, fillW, 14);

  const mapTop = barH + 8;
  const mapBottom = height - 38;
  const mapLeft = 10;
  const mapRight = width - 10;
  const mapW = mapRight - mapLeft;
  const mapH = mapBottom - mapTop;

  // Map frame
  ctx.fillStyle = '#070e15';
  ctx.fillRect(mapLeft, mapTop, mapW, mapH);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mapLeft, mapTop, mapW, mapH);

  if (!state.mapDownloaded || !state.grid) {
    // Clean offline blueprint grid + exact terminal location
    ctx.strokeStyle = 'rgba(110, 178, 224, 0.08)';
    ctx.lineWidth = 1;
    for (let x = mapLeft + 36; x < mapRight; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, mapTop);
      ctx.lineTo(x, mapBottom);
      ctx.stroke();
    }
    for (let y = mapTop + 36; y < mapBottom; y += 36) {
      ctx.beginPath();
      ctx.moveTo(mapLeft, y);
      ctx.lineTo(mapRight, y);
      ctx.stroke();
    }

    const cx = width * 0.5;
    const cy = (mapTop + mapBottom) * 0.5;
    ctx.strokeStyle = 'rgba(240, 138, 114, 0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 52, cy - 86, 104, 68);
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 68);
    ctx.lineTo(cx + 34, cy - 36);
    ctx.moveTo(cx + 34, cy - 68);
    ctx.lineTo(cx - 34, cy - 36);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 28px "Oswald", sans-serif';
    ctx.fillStyle = '#f5b0a0';
    ctx.fillText('СХЕМА НЕ ЗАГРУЖЕНА', cx, cy + 16);

    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#bfd4e3';
    ctx.fillText('Скачайте с терминала ПК', cx, cy + 52);
    ctx.fillStyle = '#f2c77d';
    ctx.fillText(
      state.phase === 'prologue' ? 'в Архиве или Диспетчерской' : 'у пульта видеонаблюдения',
      cx,
      cy + 82,
    );
  } else {
    const grid = state.grid;
    const worldW = grid.width * grid.cellSize;
    const worldH = grid.height * grid.cellSize;

    // Player-centered zoomed tactical blueprint!
    // Keeps nearby rooms, doorways, and hallways HUGE & crystal clear on widescreen 16:9.
    const desiredViewH = state.phase === 'prologue' ? 28 : 42;
    const fitScale = Math.min(mapW / worldW, mapH / worldH);
    const zoomScale = mapH / desiredViewH;
    const scale = Math.max(fitScale * 1.15, zoomScale);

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

    const toScreen = (wx: number, wz: number) => ({
      x: offX + (wx - grid.originX) * scale,
      y: offY + (wz - grid.originZ) * scale,
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapLeft + 1, mapTop + 1, mapW - 2, mapH - 2);
    ctx.clip();

    // Subtle blueprint coordinate grid aligned to world meters
    const gridStepWorld = 6;
    const gridStepPx = gridStepWorld * scale;
    ctx.strokeStyle = 'rgba(110, 178, 224, 0.07)';
    ctx.lineWidth = 1;
    const startGx = Math.floor((camCenterX - viewWorldW * 0.5) / gridStepWorld) * gridStepWorld;
    for (let wx = startGx; wx < camCenterX + viewWorldW * 0.5 + gridStepWorld; wx += gridStepWorld) {
      const sx = offX + (wx - grid.originX) * scale;
      ctx.beginPath();
      ctx.moveTo(sx, mapTop);
      ctx.lineTo(sx, mapBottom);
      ctx.stroke();
    }
    const startGz = Math.floor((camCenterZ - viewWorldH * 0.5) / gridStepWorld) * gridStepWorld;
    for (let wz = startGz; wz < camCenterZ + viewWorldH * 0.5 + gridStepWorld; wz += gridStepWorld) {
      const sy = offY + (wz - grid.originZ) * scale;
      ctx.beginPath();
      ctx.moveTo(mapLeft, sy);
      ctx.lineTo(mapRight, sy);
      ctx.stroke();
    }

    // Visible cell range only (fast & razor crisp!)
    const cellPx = Math.max(1, grid.cellSize * scale);
    const cMinX = Math.max(0, Math.floor((mapLeft - offX) / cellPx) - 1);
    const cMaxX = Math.min(grid.width - 1, Math.ceil((mapRight - offX) / cellPx) + 1);
    const cMinZ = Math.max(0, Math.floor((mapTop - offY) / cellPx) - 1);
    const cMaxZ = Math.min(grid.height - 1, Math.ceil((mapBottom - offY) / cellPx) + 1);

    const zoneSum = new Map<ZoneId, { sx: number; sy: number; n: number }>();

    for (let cz = cMinZ; cz <= cMaxZ; cz++) {
      for (let cx = cMinX; cx <= cMaxX; cx++) {
        const idx = cz * grid.width + cx;
        if (grid.walls[idx] === 1) continue;
        const px = offX + cx * cellPx;
        const py = offY + cz * cellPx;
        const zid = grid.zones[idx];
        ctx.fillStyle =
          zid === 'puzzle_wing'
            ? 'rgba(138, 120, 214, 0.28)'
            : zid === 'secret_archive'
            ? 'rgba(72, 192, 224, 0.28)'
            : zid === 'press_hall' || zid === 'foundry'
            ? 'rgba(220, 142, 76, 0.26)'
            : zid === 'prologue_elevator' || zid === 'descent_tunnel'
            ? 'rgba(92, 214, 152, 0.28)'
            : 'rgba(66, 122, 162, 0.24)';
        ctx.fillRect(px, py, cellPx + 0.6, cellPx + 0.6);

        if (zid && zid !== 'corridor') {
          const acc = zoneSum.get(zid) ?? { sx: 0, sy: 0, n: 0 };
          acc.sx += px + cellPx * 0.5;
          acc.sy += py + cellPx * 0.5;
          acc.n++;
          zoneSum.set(zid, acc);
        }
      }
    }

    // Crisp wall contour outline pass
    ctx.fillStyle = '#5e96bd';
    const contourPad = Math.max(1.6, cellPx * 0.24);
    for (let cz = cMinZ; cz <= cMaxZ; cz++) {
      for (let cx = cMinX; cx <= cMaxX; cx++) {
        if (grid.walls[cz * grid.width + cx] !== 1) continue;
        const leftOpen = cx > 0 && grid.walls[cz * grid.width + cx - 1] === 0;
        const rightOpen = cx + 1 < grid.width && grid.walls[cz * grid.width + cx + 1] === 0;
        const topOpen = cz > 0 && grid.walls[(cz - 1) * grid.width + cx] === 0;
        const botOpen = cz + 1 < grid.height && grid.walls[(cz + 1) * grid.width + cx] === 0;
        if (!leftOpen && !rightOpen && !topOpen && !botOpen) continue;
        const wx = offX + cx * cellPx;
        const wy = offY + cz * cellPx;
        if (leftOpen) ctx.fillRect(wx, wy, contourPad, cellPx + 0.5);
        if (rightOpen) ctx.fillRect(wx + cellPx - contourPad, wy, contourPad, cellPx + 0.5);
        if (topOpen) ctx.fillRect(wx, wy, cellPx + 0.5, contourPad);
        if (botOpen) ctx.fillRect(wx, wy + cellPx - contourPad, cellPx + 0.5, contourPad);
      }
    }

    // Subtle blast door markers in main factory
    if (state.snapshot) {
      for (const d of state.snapshot.blastDoors) {
        const p = toScreen(d.x, d.z);
        ctx.fillStyle = d.open ? 'rgba(98, 224, 160, 0.7)' : 'rgba(235, 110, 92, 0.85)';
        const dw = (d.axis === 'z' ? Math.max(0.8, d.width) : 0.7) * scale;
        const dh = (d.axis === 'x' ? Math.max(0.8, d.depth) : 0.7) * scale;
        ctx.fillRect(p.x - dw * 0.5, p.y - dh * 0.5, Math.max(4, dw), Math.max(4, dh));
      }
    }

    // Crisp large readable room names with dark outline halo
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(6, 12, 19, 0.92)';
    ctx.fillStyle = 'rgba(222, 240, 252, 0.88)';
    for (const [zid, acc] of zoneSum.entries()) {
      const label = ZONE_SHORT_LABELS[zid];
      if (!label || acc.n < 6) continue;
      const lx = acc.sx / acc.n;
      const ly = acc.sy / acc.n;
      if (lx < mapLeft + 24 || lx > mapRight - 24 || ly < mapTop + 16 || ly > mapBottom - 16) continue;
      ctx.strokeText(label, lx, ly);
      ctx.fillText(label, lx, ly);
    }

    // Collect objective hints (NO Denis live tracking!)
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.4);
    const drawHint = (wx: number, wz: number, r: number, color: string, tag?: string) => {
      const p = toScreen(wx, wz);
      const pad = 20;
      const offscreen =
        p.x < mapLeft + pad || p.x > mapRight - pad || p.y < mapTop + pad || p.y > mapBottom - pad;

      if (offscreen) {
        // Clamp directional arrow chevron neatly onto the inside map border
        const cx = mapLeft + mapW * 0.5;
        const cy = mapTop + mapH * 0.5;
        const dx = p.x - cx;
        const dy = p.y - cy;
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
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (tag) {
          ctx.font = '700 12px "IBM Plex Mono", monospace';
          ctx.textAlign = ex > cx ? 'right' : 'left';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(6, 12, 19, 0.94)';
          const tx = ex + (ex > cx ? -13 : 13);
          const ty = Math.max(mapTop + 14, Math.min(mapBottom - 14, ey));
          ctx.strokeText(tag, tx, ty);
          ctx.fillStyle = color;
          ctx.fillText(tag, tx, ty);
        }
        return;
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x + r, p.y);
      ctx.lineTo(p.x, p.y + r);
      ctx.lineTo(p.x - r, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 12, 19, 0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (tag) {
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(6, 12, 19, 0.94)';
        ctx.strokeText(tag, p.x, p.y - r - 4);
        ctx.fillStyle = color;
        ctx.fillText(tag, p.x, p.y - r - 4);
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
          if (!f.collected) {
            drawHint(f.x, f.z, 7.6 * (0.92 + 0.14 * pulse), '#f2c77d');
          }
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

    // Crisp player directional FOV cone + triangle marker
    const pp = toScreen(state.playerX, state.playerZ);
    const fx = -Math.sin(state.playerYaw);
    const fz = -Math.cos(state.playerYaw);
    const angle = Math.atan2(fz, fx);
    const coneLen = 68;
    const coneGrad = ctx.createRadialGradient(pp.x, pp.y, 4, pp.x, pp.y, coneLen);
    coneGrad.addColorStop(0, 'rgba(104, 240, 172, 0.45)');
    coneGrad.addColorStop(1, 'rgba(104, 240, 172, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(pp.x, pp.y);
    ctx.arc(pp.x, pp.y, coneLen, angle - 0.46, angle + 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(angle);
    ctx.fillStyle = '#effff7';
    ctx.strokeStyle = '#071118';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -6.5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 6.5);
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

  // Minimal slim bottom legend strip (34px)
  ctx.fillStyle = 'rgba(11, 20, 30, 0.94)';
  ctx.fillRect(0, height - 34, width, 34);
  ctx.strokeStyle = 'rgba(110, 178, 224, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, height - 34);
  ctx.lineTo(width, height - 34);
  ctx.stroke();

  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8cce2';
  ctx.fillText('▲ ВЫ    ◆ ОРИЕНТИРЫ    ▸ ЗА КРАЕМ ЭКРАНА', 18, height - 17);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7da2bc';
  ctx.fillText('[M] УБРАТЬ', width - 18, height - 17);

  // Subtle glass sheen across upper-left corner
  const glare = ctx.createLinearGradient(0, 0, width * 0.5, height * 0.55);
  glare.addColorStop(0, 'rgba(220, 240, 255, 0.06)');
  glare.addColorStop(0.5, 'rgba(220, 240, 255, 0.0)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, width * 0.5, height * 0.55);

  ctx.restore();
}
