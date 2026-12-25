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
  main_hall: 'ЦЕХ',
  gate: 'ВОРОТА',
  boiler: 'КОТЕЛ.',
  rmc: 'РМЦ',
  pump: 'НАСОС.',
  substation: 'ЩП-13',
  storage: 'СКЛАД',
  compressor: 'КОМПР.',
  garage: 'ГАРАЖ',
  otk_lab: 'ОТК',
  locker_room: 'РАЗД.',
  canteen: 'СТОЛ.',
  dispatch: 'ДИСП.',
  puzzle_wing: 'КИПиА',
  lathe: 'ТОКАР.',
  fitters: 'СЛЕС.',
  foundry: 'ЛИТ.',
  tool_crib: 'ИНСТР.',
  vent_hall: 'ВЕНТ.',
  press_hall: 'ПРЕСС',
  secret_archive: 'СЕКТ.0',
  descent_tunnel: 'ШАХТА',
  prologue_vestibule: 'ВХОД',
  prologue_lobby: 'ХОЛЛ',
  prologue_guard: 'ОХР.',
  prologue_archive: 'АРХИВ',
  prologue_generator: 'ГЕН.',
  prologue_workshop: 'МАСТ.',
  prologue_dispatch: 'ДИСП.',
  prologue_elevator: 'ЛИФТ',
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

  // Deep matte slate-phosphor LCD background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#07110d');
  bgGrad.addColorStop(0.55, '#091512');
  bgGrad.addColorStop(1, '#050b09');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle top bezel status bar
  ctx.fillStyle = 'rgba(18, 36, 28, 0.92)';
  ctx.fillRect(0, 0, width, 46);
  ctx.strokeStyle = 'rgba(105, 184, 138, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(width, 46);
  ctx.stroke();

  // Signal bars (offline icon) + time + battery
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7de0a8';
  ctx.fillText('НЕТ СЕТИ', 16, 23);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6f5ec';
  ctx.fillText(formatMmSs(state.elapsedSeconds), width * 0.5, 23);

  // Battery glyph
  const batPct = Math.max(0, Math.min(100, Math.round(state.battery)));
  ctx.textAlign = 'right';
  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#d8e8dc';
  ctx.fillText(`${batPct}%`, width - 54, 23);
  ctx.strokeStyle = batPct < 20 ? '#ff6f61' : '#8ecba6';
  ctx.lineWidth = 2;
  ctx.strokeRect(width - 46, 13, 30, 20);
  ctx.fillStyle = batPct < 20 ? '#ff6f61' : '#8ecba6';
  ctx.fillRect(width - 16, 18, 4, 10);
  const fillW = Math.max(2, Math.round((batPct / 100) * 24));
  ctx.fillRect(width - 43, 16, fillW, 14);

  // Active header strip: current zone name
  ctx.fillStyle = 'rgba(10, 22, 18, 0.78)';
  ctx.fillRect(0, 48, width, 40);
  ctx.textAlign = 'left';
  ctx.font = '700 19px "Oswald", sans-serif';
  ctx.fillStyle = '#f0c078';
  ctx.fillText(state.zoneName.toUpperCase(), 16, 68);
  ctx.textAlign = 'right';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = state.mapDownloaded ? '#69b88a' : '#d87a6a';
  ctx.fillText(state.mapDownloaded ? 'СХЕМА ОК' : 'ОФФЛАЙН', width - 16, 68);

  const mapTop = 98;
  const mapBottom = height - 66;
  const mapLeft = 16;
  const mapRight = width - 16;
  const mapW = mapRight - mapLeft;
  const mapH = mapBottom - mapTop;

  // Frame
  ctx.fillStyle = '#040a08';
  ctx.fillRect(mapLeft, mapTop, mapW, mapH);
  ctx.strokeStyle = 'rgba(105, 184, 138, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapLeft, mapTop, mapW, mapH);

  if (!state.mapDownloaded || !state.grid) {
    // Clean offline schematic grid + download hint
    ctx.strokeStyle = 'rgba(105, 184, 138, 0.08)';
    ctx.lineWidth = 1;
    for (let x = mapLeft + 32; x < mapRight; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, mapTop);
      ctx.lineTo(x, mapBottom);
      ctx.stroke();
    }
    for (let y = mapTop + 32; y < mapBottom; y += 32) {
      ctx.beginPath();
      ctx.moveTo(mapLeft, y);
      ctx.lineTo(mapRight, y);
      ctx.stroke();
    }

    const cx = width * 0.5;
    const cy = (mapTop + mapBottom) * 0.5;
    ctx.strokeStyle = 'rgba(216, 122, 106, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 56, cy - 82, 112, 74);
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 64);
    ctx.lineTo(cx + 38, cy - 26);
    ctx.moveTo(cx + 38, cy - 64);
    ctx.lineTo(cx - 38, cy - 26);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 24px "Oswald", sans-serif';
    ctx.fillStyle = '#f0a698';
    ctx.fillText('СХЕМА НЕ ЗАГРУЖЕНА', cx, cy + 28);

    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#a5bcb0';
    ctx.fillText('Найдите терминал ПК', cx, cy + 62);
    ctx.fillStyle = '#f0c078';
    ctx.fillText(
      state.phase === 'prologue' ? 'в Архиве или Диспетчерской' : 'у пульта видеонаблюдения',
      cx,
      cy + 88,
    );
  } else {
    const grid = state.grid;
    const worldW = grid.width * grid.cellSize;
    const worldH = grid.height * grid.cellSize;

    // Fit entire map cleanly inside phone screen (with subtle margin)
    const pad = 12;
    const availW = mapW - pad * 2;
    const availH = mapH - pad * 2;
    const scale = Math.min(availW / worldW, availH / worldH);
    const drawW = worldW * scale;
    const drawH = worldH * scale;
    const offX = mapLeft + (mapW - drawW) * 0.5;
    const offY = mapTop + (mapH - drawH) * 0.5;

    const toScreen = (wx: number, wz: number) => ({
      x: offX + (wx - grid.originX) * scale,
      y: offY + (wz - grid.originZ) * scale,
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapLeft + 1, mapTop + 1, mapW - 2, mapH - 2);
    ctx.clip();

    // Draw walkable cells & zone tints
    const cellPx = Math.max(1, grid.cellSize * scale);
    const zoneSum = new Map<ZoneId, { sx: number; sy: number; n: number }>();

    for (let cz = 0; cz < grid.height; cz++) {
      for (let cx = 0; cx < grid.width; cx++) {
        const idx = cz * grid.width + cx;
        const isWall = grid.walls[idx] === 1;
        const px = offX + cx * cellPx;
        const py = offY + cz * cellPx;
        if (!isWall) {
          const zid = grid.zones[idx];
          ctx.fillStyle =
            zid === 'puzzle_wing'
              ? 'rgba(130, 110, 190, 0.24)'
              : zid === 'secret_archive'
              ? 'rgba(84, 178, 200, 0.24)'
              : zid === 'press_hall' || zid === 'foundry'
              ? 'rgba(196, 132, 74, 0.20)'
              : 'rgba(105, 184, 138, 0.14)';
          ctx.fillRect(px, py, cellPx + 0.5, cellPx + 0.5);

          if (zid && zid !== 'corridor') {
            const acc = zoneSum.get(zid) ?? { sx: 0, sy: 0, n: 0 };
            acc.sx += px + cellPx * 0.5;
            acc.sy += py + cellPx * 0.5;
            acc.n++;
            zoneSum.set(zid, acc);
          }
        } else {
          ctx.fillStyle = 'rgba(32, 54, 44, 0.45)';
          ctx.fillRect(px, py, cellPx + 0.35, cellPx + 0.35);
        }
      }
    }

    // Crisp wall contour pass for readability
    ctx.fillStyle = '#3c6e56';
    for (let cz = 0; cz < grid.height; cz++) {
      for (let cx = 0; cx < grid.width; cx++) {
        if (grid.walls[cz * grid.width + cx] !== 1) continue;
        const touchesFloor =
          (cx > 0 && grid.walls[cz * grid.width + cx - 1] === 0) ||
          (cx + 1 < grid.width && grid.walls[cz * grid.width + cx + 1] === 0) ||
          (cz > 0 && grid.walls[(cz - 1) * grid.width + cx] === 0) ||
          (cz + 1 < grid.height && grid.walls[(cz + 1) * grid.width + cx] === 0);
        if (touchesFloor) {
          ctx.fillRect(offX + cx * cellPx, offY + cz * cellPx, Math.max(1.2, cellPx), Math.max(1.2, cellPx));
        }
      }
    }

    // Quiet high-contrast short zone labels with dark halo stroke
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(4, 10, 8, 0.88)';
    ctx.fillStyle = 'rgba(228, 246, 236, 0.78)';
    for (const [zid, acc] of zoneSum.entries()) {
      const label = ZONE_SHORT_LABELS[zid];
      if (!label || acc.n < 8) continue;
      const lx = acc.sx / acc.n;
      const ly = acc.sy / acc.n;
      ctx.strokeText(label, lx, ly);
      ctx.fillText(label, lx, ly);
    }

    // Subtle hint markers (NO Denis live dot!)
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.2);
    const drawDiamond = (wx: number, wz: number, r: number, color: string, tag?: string) => {
      const p = toScreen(wx, wz);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x + r, p.y);
      ctx.lineTo(p.x, p.y + r);
      ctx.lineTo(p.x - r, p.y);
      ctx.closePath();
      ctx.fill();
      if (tag) {
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(4, 10, 8, 0.92)';
        ctx.strokeText(tag, p.x, p.y - r - 2);
        ctx.fillStyle = color;
        ctx.fillText(tag, p.x, p.y - r - 2);
      }
    };

    if (state.phase === 'prologue' && state.prologueHints) {
      for (const h of state.prologueHints) {
        const col =
          h.kind === 'exit'
            ? '#6fe39c'
            : h.kind === 'terminal'
            ? '#68d2e8'
            : h.kind === 'clue'
            ? '#f0c078'
            : '#c49650';
        drawDiamond(h.x, h.z, h.kind === 'exit' ? 7.2 : 5.8, col, h.label);
      }
    } else if (state.snapshot) {
      const snap = state.snapshot;
      // Uncollected fuses (West Wing hint markers)
      if (!snap.powerRestored) {
        for (const f of snap.fuses) {
          if (!f.collected) {
            drawDiamond(f.x, f.z, 5.6 * (0.9 + 0.14 * pulse), '#f0c078');
          }
        }
        drawDiamond(snap.breakerX, snap.breakerZ, 6.8, '#e8a23d', 'ЩП-13');
      }
      // KIPiA puzzle hints
      if (snap.puzzleEntered && !snap.eastUnlocked) {
        for (const c of snap.puzzleClues) {
          if (!c.found) drawDiamond(c.x, c.z, 5.2, '#8ec2ff');
        }
        if (!snap.puzzleGearCollected) {
          drawDiamond(snap.puzzleGear.x, snap.puzzleGear.z, 6.0, '#c4a6ff', 'ШЕСТ.');
        }
      }
      // East Wing relays & trap parts
      if (snap.eastUnlocked && !snap.denisKilled) {
        for (const r of snap.relays) {
          if (!r.active) drawDiamond(r.x, r.z, 5.8, '#f0a23a');
        }
        for (const tp of snap.trapParts) {
          if (!tp.collected) drawDiamond(tp.x, tp.z, 5.4, '#ffd480');
        }
        drawDiamond(snap.pressConsoleX, snap.pressConsoleZ, 6.6, snap.trapArmed ? '#6fe39c' : '#e08050', 'ПРЕСС');
      }
      // Secret archive hint (when unlocked)
      if (snap.secretDoorOpen && snap.secretDisk && !snap.secretDisk.collected) {
        drawDiamond(snap.secretDisk.x, snap.secretDisk.z, 5.8, '#68d2e8', 'ДИСК');
      }
      // Exit gate & shaft once Denis is defeated
      if (snap.denisKilled) {
        drawDiamond(snap.gateX, snap.gateZ, 7.6, '#6fe39c', 'ВЫХОД');
        drawDiamond(snap.descentX, snap.descentZ, 7.2, '#68d2e8', 'ШАХТА');
      }
    }

    // Player heading cone + dot
    const pp = toScreen(state.playerX, state.playerZ);
    const fx = -Math.sin(state.playerYaw);
    const fz = -Math.cos(state.playerYaw);
    const angle = Math.atan2(fz, fx);
    const coneLen = 28;
    const coneGrad = ctx.createRadialGradient(pp.x, pp.y, 2, pp.x, pp.y, coneLen);
    coneGrad.addColorStop(0, 'rgba(130, 240, 178, 0.55)');
    coneGrad.addColorStop(1, 'rgba(130, 240, 178, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(pp.x, pp.y);
    ctx.arc(pp.x, pp.y, coneLen, angle - 0.5, angle + 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#eafff3';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10281c';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  // Subtle green download confirmation flash
  if (state.downloadFlash && state.downloadFlash > 0.01) {
    ctx.fillStyle = `rgba(111, 227, 156, ${Math.min(0.45, state.downloadFlash * 0.45)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Bottom compact legend bar
  ctx.fillStyle = 'rgba(10, 22, 18, 0.92)';
  ctx.fillRect(0, height - 56, width, 56);
  ctx.strokeStyle = 'rgba(105, 184, 138, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, height - 56);
  ctx.lineTo(width, height - 56);
  ctx.stroke();

  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b9dec8';
  ctx.fillText('● ВЫ   ◆ НАМЁКИ ЦЕЛЕЙ', 18, height - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8aa896';
  ctx.fillText('[M] УБРАТЬ', width - 18, height - 28);

  // Faint CRT/LCD scanlines + subtle corner sheen
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }
  const glare = ctx.createLinearGradient(0, 0, width, height * 0.55);
  glare.addColorStop(0, 'rgba(220, 255, 240, 0.06)');
  glare.addColorStop(0.4, 'rgba(220, 255, 240, 0.0)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, width, height * 0.55);

  ctx.restore();
}
