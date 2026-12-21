import { CELL_SIZE, NOTE_TEMPLATES, TAPE_TEMPLATES, ZONE_LABELS } from './constants';
import type {
  BatteryDef,
  FuseDef,
  GridPoint,
  LightFixtureDef,
  LockerDef,
  NoteDef,
  SparkBoxDef,
  SteamVentDef,
  TapeDef,
  ZoneId,
} from './types';

export const MAP_W = 30;
export const MAP_H = 34;

export interface FactoryMapData {
  width: number;
  height: number;
  cellSize: number;
  walls: Uint8Array; // 1 = solid wall, 0 = walkable floor
  zones: ZoneId[];
  spawnX: number;
  spawnZ: number;
  denisSpawnX: number;
  denisSpawnZ: number;
  breaker: { x: number; z: number; cx: number; cz: number; rotY: number };
  gate: { x: number; z: number; cx: number; cz: number };
  exitZone: { minX: number; maxX: number; minZ: number; maxZ: number };
  fuses: FuseDef[];
  batteries: BatteryDef[];
  tapes: TapeDef[];
  lockers: LockerDef[];
  notes: NoteDef[];
  lights: LightFixtureDef[];
  steamVents: SteamVentDef[];
  sparkBoxes: SparkBoxDef[];
  patrolPoints: GridPoint[];
  pillars: Array<{ x: number; z: number; tall: boolean }>;
  propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  isWallCell: (cx: number, cz: number) => boolean;
  isSolidWorld: (x: number, z: number, radius?: number) => boolean;
  getZoneAt: (x: number, z: number) => ZoneId;
  getZoneLabel: (zone: ZoneId) => string;
  cellToWorld: (cx: number, cz: number) => { x: number; z: number };
  worldToCell: (x: number, z: number) => GridPoint;
  hasLineOfSight: (ax: number, az: number, bx: number, bz: number) => boolean;
  hasClearMoveLine: (ax: number, az: number, bx: number, bz: number, radius?: number) => boolean;
  rebuildNavGrid: () => void;
  findNavPath: (startX: number, startZ: number, endX: number, endZ: number) => Array<{ x: number; z: number }>;
  findPath: (startX: number, startZ: number, endX: number, endZ: number) => GridPoint[];
  nearestWalkable: (cx: number, cz: number) => GridPoint;
}

export function createFactoryMap(): FactoryMapData {
  const walls = new Uint8Array(MAP_W * MAP_H);
  const zones: ZoneId[] = new Array(MAP_W * MAP_H).fill('corridor');

  // Start with everything solid walls, then carve out rich interconnected factory rooms & galleries
  walls.fill(1);

  const idx = (cx: number, cz: number) => cz * MAP_W + cx;

  const carve = (x0: number, z0: number, x1: number, z1: number, zone: ZoneId) => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (x >= 1 && x < MAP_W - 1 && z >= 1 && z < MAP_H - 1) {
          walls[idx(x, z)] = 0;
          zones[idx(x, z)] = zone;
        }
      }
    }
  };

  // --- 1. ПОДСТАНЦИЯ (North: Substation) ---
  carve(10, 1, 19, 6, 'substation');

  // --- 2. НАСОСНАЯ СТАНЦИЯ (Northwest: Pump Station) ---
  carve(1, 2, 7, 8, 'pump');

  // --- 3. СКЛАД МЕТАЛЛА (Northeast: Metal Storage) ---
  carve(22, 2, 28, 8, 'storage');

  // --- 4. КОТЕЛЬНАЯ (West: Boiler Room) ---
  carve(1, 11, 8, 22, 'boiler');

  // --- 5. ГЛАВНЫЙ ЦЕХ (Center: Massive Smelting Hall) ---
  carve(11, 10, 18, 22, 'main_hall');

  // --- 6. РМЦ (East: Machine Shop) ---
  carve(21, 11, 28, 22, 'rmc');

  // --- 7. ЮЖНАЯ ПРОХОДНАЯ (South: Exit Gate & Lobby) ---
  carve(11, 27, 18, 32, 'gate');
  // Gate vestibule alcove
  carve(13, 32, 16, 32, 'gate');

  // --- 8. INTERCONNECTED CORRIDORS & GALLERIES (loops everywhere!) ---
  // North gallery linking Pump <-> Substation <-> Storage
  carve(7, 4, 10, 5, 'corridor');
  carve(19, 4, 22, 5, 'corridor');
  // Cross gallery separating north wings from main factory
  carve(3, 8, 26, 9, 'corridor');
  // West vertical service corridor (Pump -> Boiler -> South corridor)
  carve(9, 6, 10, 25, 'corridor');
  // East vertical service corridor (Storage -> RMC -> South corridor)
  carve(19, 6, 20, 25, 'corridor');
  // Wide doors from Главный цех into Boiler & RMC & North & South
  carve(8, 12, 11, 13, 'corridor');
  carve(8, 19, 11, 20, 'corridor');
  carve(18, 12, 21, 13, 'corridor');
  carve(18, 19, 21, 20, 'corridor');
  // Extra center doors between Substation and Main Hall
  carve(14, 6, 15, 10, 'corridor');
  // South cross gallery linking Boiler <-> Main Hall <-> RMC <-> Gate
  carve(3, 24, 26, 25, 'corridor');
  carve(4, 22, 5, 24, 'corridor');
  carve(24, 22, 25, 24, 'corridor');
  // Twin entries from South gallery into Южная проходная
  carve(13, 22, 16, 27, 'corridor');
  carve(11, 25, 12, 27, 'corridor');
  carve(17, 25, 18, 27, 'corridor');
  // Outer bypass side tunnels for tense stealth escapes
  carve(1, 22, 2, 25, 'corridor');
  carve(27, 22, 28, 25, 'corridor');
  carve(2, 26, 11, 26, 'corridor');
  carve(18, 26, 27, 26, 'corridor');
  carve(2, 25, 3, 27, 'corridor');
  carve(26, 25, 27, 27, 'corridor');

  // Keep Main Hall and Substation open so our multi-part blast furnaces & ribbed HV transformers
  // stand exposed with full silhouettes and dedicated prop colliders!

  const cellToWorld = (cx: number, cz: number) => ({
    x: cx * CELL_SIZE,
    z: cz * CELL_SIZE,
  });

  const worldToCell = (x: number, z: number): GridPoint => ({
    cx: Math.max(0, Math.min(MAP_W - 1, Math.round(x / CELL_SIZE))),
    cz: Math.max(0, Math.min(MAP_H - 1, Math.round(z / CELL_SIZE))),
  });

  const isWallCell = (cx: number, cz: number) => {
    if (cx < 0 || cx >= MAP_W || cz < 0 || cz >= MAP_H) return true;
    return walls[idx(cx, cz)] === 1;
  };

  const propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];

  const isSolidWorld = (x: number, z: number, radius = 0.5) => {
    const minCx = Math.floor((x - radius + CELL_SIZE * 0.5) / CELL_SIZE);
    const maxCx = Math.floor((x + radius + CELL_SIZE * 0.5) / CELL_SIZE);
    const minCz = Math.floor((z - radius + CELL_SIZE * 0.5) / CELL_SIZE);
    const maxCz = Math.floor((z + radius + CELL_SIZE * 0.5) / CELL_SIZE);
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        if (isWallCell(cx, cz)) {
          const wx = cx * CELL_SIZE;
          const wz = cz * CELL_SIZE;
          const half = CELL_SIZE * 0.5;
          const nearestX = Math.max(wx - half, Math.min(x, wx + half));
          const nearestZ = Math.max(wz - half, Math.min(z, wz + half));
          const dx = x - nearestX;
          const dz = z - nearestZ;
          if (dx * dx + dz * dz < radius * radius) return true;
        }
      }
    }
    for (const c of propColliders) {
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  };

  const getZoneAt = (x: number, z: number): ZoneId => {
    const p = worldToCell(x, z);
    return zones[idx(p.cx, p.cz)];
  };

  const hasLineOfSight = (ax: number, az: number, bx: number, bz: number): boolean => {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.01) return true;
    const steps = Math.ceil(dist / 0.85);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = ax + dx * t;
      const pz = az + dz * t;
      const cell = worldToCell(px, pz);
      if (isWallCell(cell.cx, cell.cz)) return false;
    }
    return true;
  };

  const nearestWalkable = (cx: number, cz: number): GridPoint => {
    if (!isWallCell(cx, cz)) return { cx, cz };
    for (let r = 1; r <= 6; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (!isWallCell(cx + dx, cz + dz)) return { cx: cx + dx, cz: cz + dz };
        }
      }
    }
    return { cx: 14, cz: 29 };
  };

  const findPath = (startX: number, startZ: number, endX: number, endZ: number): GridPoint[] => {
    const startRaw = worldToCell(startX, startZ);
    const endRaw = worldToCell(endX, endZ);
    const start = nearestWalkable(startRaw.cx, startRaw.cz);
    const goal = nearestWalkable(endRaw.cx, endRaw.cz);
    if (start.cx === goal.cx && start.cz === goal.cz) return [goal];

    const visited = new Uint8Array(MAP_W * MAP_H);
    const parent = new Int32Array(MAP_W * MAP_H).fill(-1);
    const q: number[] = [];
    const sIdx = idx(start.cx, start.cz);
    const gIdx = idx(goal.cx, goal.cz);
    visited[sIdx] = 1;
    q.push(sIdx);

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let found = false;
    let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      if (cur === gIdx) {
        found = true;
        break;
      }
      const cx = cur % MAP_W;
      const cz = Math.floor(cur / MAP_W);
      for (let i = 0; i < 4; i++) {
        const nx = cx + dirs[i][0];
        const nz = cz + dirs[i][1];
        if (isWallCell(nx, nz)) continue;
        const nIdx = idx(nx, nz);
        if (!visited[nIdx]) {
          visited[nIdx] = 1;
          parent[nIdx] = cur;
          q.push(nIdx);
        }
      }
    }

    if (!found) return [];
    const path: GridPoint[] = [];
    let cur = gIdx;
    while (cur !== -1 && cur !== sIdx) {
      path.push({ cx: cur % MAP_W, cz: Math.floor(cur / MAP_W) });
      cur = parent[cur];
    }
    path.reverse();
    return path;
  };

  // --- High-Resolution Obstacle-Aware A* Navigation Grid (3x sub-cells per 4m tile = 1.33m resolution!) ---
  const NAV_SUB = 3;
  const NAV_W = MAP_W * NAV_SUB;
  const NAV_H = MAP_H * NAV_SUB;
  const NAV_CELL = CELL_SIZE / NAV_SUB;
  const NAV_ORIGIN = -CELL_SIZE * 0.5;
  const navBlocked = new Uint8Array(NAV_W * NAV_H);
  let navReady = false;

  const navIdx = (nx: number, nz: number) => nz * NAV_W + nx;
  const navToWorld = (nx: number, nz: number) => ({
    x: NAV_ORIGIN + (nx + 0.5) * NAV_CELL,
    z: NAV_ORIGIN + (nz + 0.5) * NAV_CELL,
  });
  const worldToNav = (x: number, z: number) => ({
    nx: Math.max(0, Math.min(NAV_W - 1, Math.floor((x - NAV_ORIGIN) / NAV_CELL))),
    nz: Math.max(0, Math.min(NAV_H - 1, Math.floor((z - NAV_ORIGIN) / NAV_CELL))),
  });

  const rebuildNavGrid = () => {
    for (let nz = 0; nz < NAV_H; nz++) {
      for (let nx = 0; nx < NAV_W; nx++) {
        const w = navToWorld(nx, nz);
        // Bake BOTH walls AND every prop collider (furnaces, lathes, boilers, crates, pumps, pillars!)
        navBlocked[navIdx(nx, nz)] = isSolidWorld(w.x, w.z, 0.50) ? 1 : 0;
      }
    }
    navReady = true;
  };

  const findNearestNavWalkable = (sx: number, sz: number): { nx: number; nz: number } => {
    if (navBlocked[navIdx(sx, sz)] === 0) return { nx: sx, nz: sz };
    for (let r = 1; r <= 7; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = sx + dx;
          const z = sz + dz;
          if (x >= 0 && x < NAV_W && z >= 0 && z < NAV_H && navBlocked[navIdx(x, z)] === 0) {
            return { nx: x, nz: z };
          }
        }
      }
    }
    return { nx: sx, nz: sz };
  };

  const hasClearMoveLine = (ax: number, az: number, bx: number, bz: number, radius = 0.56): boolean => {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return true;
    const steps = Math.ceil(dist / 0.52);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolidWorld(ax + dx * t, az + dz * t, radius)) return false;
    }
    return true;
  };

  const findNavPath = (
    startX: number,
    startZ: number,
    endX: number,
    endZ: number,
  ): Array<{ x: number; z: number }> => {
    if (!navReady) rebuildNavGrid();
    const sRaw = worldToNav(startX, startZ);
    const eRaw = worldToNav(endX, endZ);
    const start = findNearestNavWalkable(sRaw.nx, sRaw.nz);
    const goal = findNearestNavWalkable(eRaw.nx, eRaw.nz);

    if (start.nx === goal.nx && start.nz === goal.nz) {
      return [{ x: endX, z: endZ }];
    }
    if (hasClearMoveLine(startX, startZ, endX, endZ, 0.56)) {
      return [{ x: endX, z: endZ }];
    }

    const total = NAV_W * NAV_H;
    const gScore = new Float32Array(total);
    gScore.fill(1e9);
    const parent = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    // Compact binary min-heap on open nodes for blazing-fast <1ms A*!
    const heapNodes: number[] = [];
    const heapF: number[] = [];
    const heapPush = (node: number, f: number) => {
      let i = heapNodes.length;
      heapNodes.push(node);
      heapF.push(f);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= heapF[i]) break;
        const tn = heapNodes[p]; heapNodes[p] = heapNodes[i]; heapNodes[i] = tn;
        const tf = heapF[p]; heapF[p] = heapF[i]; heapF[i] = tf;
        i = p;
      }
    };
    const heapPop = (): number => {
      const top = heapNodes[0];
      const lastN = heapNodes.pop()!;
      const lastF = heapF.pop()!;
      if (heapNodes.length > 0) {
        heapNodes[0] = lastN;
        heapF[0] = lastF;
        let i = 0;
        const n = heapNodes.length;
        while (true) {
          let s = i;
          const l = (i << 1) + 1;
          const r = l + 1;
          if (l < n && heapF[l] < heapF[s]) s = l;
          if (r < n && heapF[r] < heapF[s]) s = r;
          if (s === i) break;
          const tn = heapNodes[s]; heapNodes[s] = heapNodes[i]; heapNodes[i] = tn;
          const tf = heapF[s]; heapF[s] = heapF[i]; heapF[i] = tf;
          i = s;
        }
      }
      return top;
    };

    const hOctile = (x: number, z: number) => {
      const dx = Math.abs(x - goal.nx);
      const dz = Math.abs(z - goal.nz);
      return Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz);
    };

    const sIdx = navIdx(start.nx, start.nz);
    const gIdx = navIdx(goal.nx, goal.nz);
    gScore[sIdx] = 0;
    inOpen[sIdx] = 1;
    heapPush(sIdx, hOctile(start.nx, start.nz));

    const dirs: Array<[number, number, number]> = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142],
    ];

    let found = false;
    let expanded = 0;
    while (heapNodes.length > 0 && expanded < 4500) {
      const cur = heapPop();
      if (closed[cur]) continue;
      if (cur === gIdx) {
        found = true;
        break;
      }
      closed[cur] = 1;
      expanded++;

      const cx = cur % NAV_W;
      const cz = Math.floor(cur / NAV_W);
      for (let i = 0; i < 8; i++) {
        const dx = dirs[i][0];
        const dz = dirs[i][1];
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nx >= NAV_W || nz < 0 || nz >= NAV_H) continue;
        const nIdx = navIdx(nx, nz);
        if (closed[nIdx] || navBlocked[nIdx]) continue;
        // Strict diagonal corner-cutting prevention so Denis never snags on machines or doorframes!
        if (dx !== 0 && dz !== 0) {
          if (navBlocked[navIdx(cx + dx, cz)] || navBlocked[navIdx(cx, cz + dz)]) continue;
        }
        const tentG = gScore[cur] + dirs[i][2];
        if (tentG < gScore[nIdx]) {
          parent[nIdx] = cur;
          gScore[nIdx] = tentG;
          if (!inOpen[nIdx] || tentG < 1e8) {
            inOpen[nIdx] = 1;
            heapPush(nIdx, tentG + hOctile(nx, nz));
          }
        }
      }
    }

    if (!found) {
      // Fallback to coarse room BFS if tightly enclosed
      const coarse = findPath(startX, startZ, endX, endZ);
      return coarse.map((c) => cellToWorld(c.cx, c.cz));
    }

    const rawPts: Array<{ x: number; z: number }> = [];
    let cur = gIdx;
    while (cur !== -1 && cur !== sIdx) {
      rawPts.push(navToWorld(cur % NAV_W, Math.floor(cur / NAV_W)));
      cur = parent[cur];
    }
    rawPts.reverse();

    // Greedy line-of-sight string-pulling so Denis moves in smooth natural curves instead of stair-steps!
    if (rawPts.length <= 2) return rawPts;
    const smooth: Array<{ x: number; z: number }> = [];
    let anchor = { x: startX, z: startZ };
    let i = 0;
    while (i < rawPts.length) {
      let best = i;
      for (let j = Math.min(rawPts.length - 1, i + 7); j > i; j--) {
        if (hasClearMoveLine(anchor.x, anchor.z, rawPts[j].x, rawPts[j].z, 0.56)) {
          best = j;
          break;
        }
      }
      smooth.push(rawPts[best]);
      anchor = rawPts[best];
      i = best + 1;
    }
    return smooth;
  };

  // --- Key gameplay positions ---
  // Spawn right where Sanya fell through into Главный цех (south bay, safe ~40m from Denis at 14.5, 11.5)
  const spawnPos = cellToWorld(14.5, 21.4);
  const denisSpawn = cellToWorld(14.5, 11.5);
  // Flush against North perimeter wall (row 0 south face is z = 2.0; cabinet half-depth = 0.48)
  const breakerPos = { x: 14.5 * CELL_SIZE, z: 2.0 + 0.48 };
  const gatePos = cellToWorld(14.5, 32.5);

  const fuses: FuseDef[] = [
    {
      id: 'fuse_k1',
      code: 'К-1',
      label: 'Предохранитель К-1',
      zoneName: 'Котельная',
      zone: 'boiler',
      ...cellToWorld(2.2, 16.5),
      rotY: 0,
      collected: false,
    },
    {
      id: 'fuse_r2',
      code: 'Р-2',
      label: 'Предохранитель Р-2',
      zoneName: 'РМЦ',
      zone: 'rmc',
      ...cellToWorld(27.0, 15.0),
      rotY: Math.PI / 2,
      collected: false,
    },
    {
      id: 'fuse_n3',
      code: 'Н-3',
      label: 'Предохранитель Н-3',
      zoneName: 'Насосная',
      zone: 'pump',
      ...cellToWorld(2.2, 4.5),
      rotY: 0,
      collected: false,
    },
  ];

  const batteryCells: Array<[number, number, ZoneId]> = [
    [17.5, 28.5, 'gate'],
    [12.0, 19.5, 'main_hall'],
    [7.2, 12.2, 'boiler'],
    [22.0, 21.0, 'rmc'],
    [6.5, 7.2, 'pump'],
    [27.2, 3.0, 'storage'],
    [18.2, 4.8, 'substation'],
    [9.5, 23.0, 'corridor'],
  ];

  const batteries: BatteryDef[] = batteryCells.map(([cx, cz, zone], i) => ({
    id: `bat_${i}`,
    ...cellToWorld(cx, cz),
    rotY: (i * 0.9) % (Math.PI * 2),
    zone,
    collected: false,
  }));

  // Steel lockers for hiding (positioned strictly flush against verified solid wall cells!)
  const makeLocker = (
    id: string,
    cx: number,
    cz: number,
    normalX: number,
    normalZ: number,
    zone: ZoneId,
  ): LockerDef => {
    const base = cellToWorld(cx, cz);
    const rotY = Math.atan2(normalX, normalZ);
    // Wall face is at base - normal * 2.0; locker depth is 1.0 (back offset -0.48), so center is base - normal * 1.48
    return {
      id,
      x: base.x - normalX * 1.48,
      z: base.z - normalZ * 1.48,
      rotY,
      normalX,
      normalZ,
      exitX: base.x - normalX * 0.12,
      exitZ: base.z - normalZ * 0.12,
      zone,
    };
  };

  const lockers: LockerDef[] = [
    makeLocker('lock_gate_w', 11, 29, 1, 0, 'gate'),          // back against wall (10,29)
    makeLocker('lock_gate_e', 18, 29, -1, 0, 'gate'),         // back against wall (19,29)
    makeLocker('lock_main_sw', 11, 22, 0, -1, 'main_hall'),   // back against wall (11,23)
    makeLocker('lock_main_se', 18, 22, 0, -1, 'main_hall'),   // back against wall (18,23)
    makeLocker('lock_boiler_n', 5, 11, 0, 1, 'boiler'),       // back against wall (5,10)
    makeLocker('lock_boiler_s', 3, 22, 0, -1, 'boiler'),      // back against wall (3,23)
    makeLocker('lock_boiler_w', 1, 16, 1, 0, 'boiler'),       // back against wall (0,16)
    makeLocker('lock_rmc_n', 24, 11, 0, 1, 'rmc'),            // back against wall (24,10)
    makeLocker('lock_rmc_s', 26, 22, 0, -1, 'rmc'),           // back against wall (26,23)
    makeLocker('lock_rmc_e', 28, 17, -1, 0, 'rmc'),           // back against wall (29,17)
    makeLocker('lock_pump', 1, 7, 1, 0, 'pump'),              // back against wall (0,7)
    makeLocker('lock_sub_w', 10, 2, 1, 0, 'substation'),      // back against wall (9,2)
    makeLocker('lock_storage', 28, 6, -1, 0, 'storage'),      // back against wall (29,6)
    makeLocker('lock_corr_w', 10, 23, -1, 0, 'corridor'),     // back against wall (11,23)
    makeLocker('lock_corr_e', 19, 23, 1, 0, 'corridor'),      // back against wall (18,23)
  ];

  // Readable 2007 factory notes
  const noteCoords: Array<[number, number, ZoneId]> = [
    [12.2, 28.2, 'gate'],
    [17.2, 20.6, 'main_hall'],
    [6.6, 14.2, 'boiler'],
    [22.4, 12.2, 'rmc'],
    [25.2, 6.2, 'storage'],
  ];

  const notes: NoteDef[] = NOTE_TEMPLATES.map((tpl, i) => ({
    id: `note_${i}`,
    ...cellToWorld(noteCoords[i][0], noteCoords[i][1]),
    rotY: (i * 0.6) - 0.3,
    zone: noteCoords[i][2],
    title: tpl.title,
    author: tpl.author,
    date: tpl.date,
    body: tpl.body,
    read: false,
  }));

  // Structural steel pillars in wide halls
  const pillars: Array<{ x: number; z: number; tall: boolean }> = [
    { ...cellToWorld(12, 11), tall: true },
    { ...cellToWorld(17, 11), tall: true },
    { ...cellToWorld(12, 17), tall: true },
    { ...cellToWorld(17, 17), tall: true },
    { ...cellToWorld(12, 21), tall: true },
    { ...cellToWorld(17, 21), tall: true },
    { ...cellToWorld(4, 19), tall: false },
    { ...cellToWorld(25, 14), tall: false },
    { ...cellToWorld(14.5, 29.0), tall: false },
  ];
  // Remove pillar at player spawn
  pillars.pop();

  // Dynamic & atmospheric light fixtures across every wing (deep dark horror atmosphere — flashlight is ESSENTIAL!)
  const lights: LightFixtureDef[] = [
    // Южная проходная
    { ...cellToWorld(14.5, 31.2), y: 5.2, kind: 'gate', color: 0xd93025, intensity: 11, distance: 16, flickerSpeed: 3.1, flickerSeed: 0.4 },
    { ...cellToWorld(14.5, 28.0), y: 6.2, kind: 'fluorescent', color: 0x8ac8e0, intensity: 5.2, distance: 14, flickerSpeed: 5.2, flickerSeed: 1.7 },
    // Главный цех (twin blazing furnace grates vs deep cavernous shadows!)
    { ...cellToWorld(13.0, 15.8), y: 2.35, kind: 'furnace', color: 0xff5a18, intensity: 26, distance: 20, flickerSpeed: 7.4, flickerSeed: 2.1 },
    { ...cellToWorld(16.0, 15.8), y: 2.35, kind: 'furnace', color: 0xff621e, intensity: 26, distance: 20, flickerSpeed: 6.9, flickerSeed: 4.8 },
    { ...cellToWorld(14.5, 19.5), y: 9.0, kind: 'fluorescent', color: 0x8dc4e6, intensity: 8.5, distance: 19, flickerSpeed: 4.4, flickerSeed: 3.9 },
    { ...cellToWorld(14.5, 11.5), y: 9.0, kind: 'fluorescent', color: 0x7cb0d8, intensity: 7.5, distance: 18, flickerSpeed: 9.0, flickerSeed: 5.3 },
    { ...cellToWorld(11.6, 15.0), y: 6.4, kind: 'emergency', color: 0xd12e22, intensity: 8.2, distance: 15, flickerSpeed: 2.4, flickerSeed: 1.1 },
    { ...cellToWorld(17.4, 15.0), y: 6.4, kind: 'emergency', color: 0xd12e22, intensity: 8.2, distance: 15, flickerSpeed: 2.4, flickerSeed: 4.2 },
    // Котельная (heavy fiery amber steam pockets in deep shadow)
    { ...cellToWorld(3.0, 16.5), y: 3.2, kind: 'furnace', color: 0xff581a, intensity: 24, distance: 19, flickerSpeed: 6.8, flickerSeed: 0.8 },
    { ...cellToWorld(6.5, 12.5), y: 5.9, kind: 'emergency', color: 0xd13224, intensity: 7.5, distance: 14, flickerSpeed: 2.8, flickerSeed: 2.5 },
    { ...cellToWorld(4.5, 20.5), y: 5.9, kind: 'fluorescent', color: 0xcab082, intensity: 5.8, distance: 13, flickerSpeed: 6.2, flickerSeed: 6.1 },
    // РМЦ (sickly teal-cold isolated fluorescent pools)
    { ...cellToWorld(25.5, 15.0), y: 5.9, kind: 'fluorescent', color: 0x7bd4c4, intensity: 8.5, distance: 16, flickerSpeed: 10.5, flickerSeed: 0.3 },
    { ...cellToWorld(22.5, 19.5), y: 5.9, kind: 'fluorescent', color: 0x7ac2d6, intensity: 5.4, distance: 14, flickerSpeed: 4.1, flickerSeed: 3.2 },
    { ...cellToWorld(27.0, 12.2), y: 5.5, kind: 'emergency', color: 0xc92c22, intensity: 6.8, distance: 13, flickerSpeed: 3.0, flickerSeed: 5.8 },
    // Насосная (cool damp cyan-steel + red beacon)
    { ...cellToWorld(3.5, 4.5), y: 5.7, kind: 'fluorescent', color: 0x62bdd6, intensity: 7.8, distance: 16, flickerSpeed: 3.6, flickerSeed: 1.9 },
    { ...cellToWorld(6.2, 6.8), y: 5.6, kind: 'emergency', color: 0xcf2f24, intensity: 6.5, distance: 13, flickerSpeed: 2.7, flickerSeed: 4.7 },
    // Подстанция (high-voltage hub)
    { ...cellToWorld(14.5, 2.8), y: 5.4, kind: 'substation', color: 0xe69f3a, intensity: 12.5, distance: 17, flickerSpeed: 2.2, flickerSeed: 0.9 },
    { ...cellToWorld(14.5, 5.2), y: 5.9, kind: 'fluorescent', color: 0x94c2d8, intensity: 5.5, distance: 14, flickerSpeed: 5.5, flickerSeed: 2.8 },
    // Склад металла
    { ...cellToWorld(25.5, 4.5), y: 5.8, kind: 'fluorescent', color: 0x9cb490, intensity: 5.6, distance: 15, flickerSpeed: 7.5, flickerSeed: 3.5 },
    // Corridors (tiny dim pools forcing flashlight use)
    { ...cellToWorld(9.5, 16.0), y: 5.8, kind: 'fluorescent', color: 0x82a4ba, intensity: 4.2, distance: 12, flickerSpeed: 6.0, flickerSeed: 1.3 },
    { ...cellToWorld(19.5, 16.0), y: 5.8, kind: 'fluorescent', color: 0x82a4ba, intensity: 4.2, distance: 12, flickerSpeed: 4.7, flickerSeed: 4.0 },
    { ...cellToWorld(9.0, 24.5), y: 5.8, kind: 'emergency', color: 0xbd3024, intensity: 6.2, distance: 13, flickerSpeed: 2.3, flickerSeed: 6.3 },
    { ...cellToWorld(20.0, 24.5), y: 5.8, kind: 'emergency', color: 0xbd3024, intensity: 6.2, distance: 13, flickerSpeed: 2.5, flickerSeed: 2.2 },
    { ...cellToWorld(14.5, 8.5), y: 5.8, kind: 'fluorescent', color: 0x8bb0c4, intensity: 4.5, distance: 12, flickerSpeed: 4.0, flickerSeed: 5.1 },
  ];

  const steamVents: SteamVentDef[] = [
    { ...cellToWorld(13.0, 14.5), y: 4.2, dirX: 0.4, dirY: 1, dirZ: 0.2 },
    { ...cellToWorld(16.0, 14.5), y: 4.2, dirX: -0.3, dirY: 0.9, dirZ: 0.3 },
    { ...cellToWorld(3.0, 14.0), y: 3.2, dirX: 0.9, dirY: 0.6, dirZ: 0 },
    { ...cellToWorld(6.0, 18.0), y: 3.2, dirX: -0.6, dirY: 0.8, dirZ: 0.2 },
    { ...cellToWorld(4.0, 4.5), y: 2.6, dirX: 0.5, dirY: 1, dirZ: -0.2 },
    { ...cellToWorld(23.5, 14.5), y: 2.1, dirX: 0.5, dirY: 0.8, dirZ: 0.1 },
    { ...cellToWorld(14.5, 24.4), y: 5.1, dirX: 0, dirY: -0.5, dirZ: 0.7 },
  ];

  // Spark boxes mounted FLUSH against verified solid wall faces (never floating in mid-air!)
  const sparkBoxes: SparkBoxDef[] = [
    { x: 12.0 * CELL_SIZE, z: 23.5 * CELL_SIZE + 0.14, y: 2.25, rotY: 0 },          // South face of wall (12,23)
    { x: 28.5 * CELL_SIZE - 0.14, z: 15.0 * CELL_SIZE, y: 2.25, rotY: -Math.PI / 2 }, // West face of wall (29,15)
    { x: 16.5 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.14, y: 2.25, rotY: 0 },           // South face of North wall (16,0)
    { x: 0.5 * CELL_SIZE + 0.14, z: 15.0 * CELL_SIZE, y: 2.25, rotY: Math.PI / 2 }, // East face of West wall (0,15)
    { x: 18.5 * CELL_SIZE - 0.14, z: 29.0 * CELL_SIZE, y: 2.25, rotY: -Math.PI / 2 }, // West face of wall (19,29)
  ];

  const patrolPoints: GridPoint[] = [
    { cx: 14, cz: 12 },
    { cx: 15, cz: 20 },
    { cx: 9, cz: 24 },
    { cx: 4, cz: 20 },
    { cx: 2, cz: 15 },
    { cx: 6, cz: 12 },
    { cx: 9, cz: 8 },
    { cx: 3, cz: 6 },
    { cx: 14, cz: 4 },
    { cx: 23, cz: 4 },
    { cx: 25, cz: 8 },
    { cx: 20, cz: 12 },
    { cx: 25, cz: 15 },
    { cx: 22, cz: 20 },
    { cx: 20, cz: 24 },
    { cx: 14, cz: 27 },
  ];

  return {
    width: MAP_W,
    height: MAP_H,
    cellSize: CELL_SIZE,
    walls,
    zones,
    spawnX: spawnPos.x,
    spawnZ: spawnPos.z,
    denisSpawnX: denisSpawn.x,
    denisSpawnZ: denisSpawn.z,
    breaker: { x: breakerPos.x, z: breakerPos.z, cx: 14, cz: 2, rotY: 0 },
    gate: { x: gatePos.x, z: gatePos.z, cx: 14, cz: 32 },
    exitZone: {
      minX: 12.2 * CELL_SIZE,
      maxX: 16.8 * CELL_SIZE,
      minZ: 31.3 * CELL_SIZE,
      maxZ: 34.0 * CELL_SIZE,
    },
    fuses,
    batteries,
    tapes: [
      {
        id: 'tape_1',
        ...TAPE_TEMPLATES[0],
        zone: 'gate',
        ...cellToWorld(16.6, 28.0),
        rotY: -0.45,
        played: false,
      },
      {
        id: 'tape_2',
        ...TAPE_TEMPLATES[1],
        zone: 'boiler',
        ...cellToWorld(6.8, 13.5),
        rotY: -Math.PI / 2,
        played: false,
      },
      {
        id: 'tape_3',
        ...TAPE_TEMPLATES[2],
        zone: 'rmc',
        ...cellToWorld(22.2, 13.8),
        rotY: Math.PI / 2,
        played: false,
      },
    ],
    lockers,
    notes,
    lights,
    steamVents,
    sparkBoxes,
    patrolPoints,
    pillars,
    propColliders,
    isWallCell,
    isSolidWorld,
    getZoneAt,
    getZoneLabel: (zone: ZoneId) => ZONE_LABELS[zone],
    cellToWorld,
    worldToCell,
    hasLineOfSight,
    hasClearMoveLine,
    rebuildNavGrid,
    findNavPath,
    findPath,
    nearestWalkable,
  };
}
