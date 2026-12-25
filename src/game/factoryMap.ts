import { CELL_SIZE, NOTE_TEMPLATES, TAPE_TEMPLATES, ZONE_LABELS } from './constants';
import type {
  BatteryDef,
  BlastDoorDef,
  BoltPickupDef,
  CompartmentDoorDef,
  FuseDef,
  GridPoint,
  LightFixtureDef,
  LockerDef,
  NoteDef,
  SparkBoxDef,
  SteamVentDef,
  TapeDef,
  TrapPartDef,
  WorkshopRelayDef,
  ZoneId,
} from './types';

export const CHASE_SHIFT = 28; // +112m straight Poppy Playtime chase corridor between РМЦ (x=28) and Узел КИПиА (x=59)
export const CHASE_START_X = 28.5 * CELL_SIZE; // 114.0m (east wall face of РМЦ)
export const CHASE_DOOR_X = (29.5 + CHASE_SHIFT) * CELL_SIZE; // 230.0m (barred blast door into Узел КИПиА)
export const CHASE_TUNNEL_LEN = CHASE_DOOR_X - CHASE_START_X; // 116.0m
export const CHASE_CENTER_Z = 15.5 * CELL_SIZE; // 62.0m

// Symmetrical T-junction fork inside the 116m chase corridor (local +Z = world +X east, local +X = world -Z north/left)
export const CHASE_FORK_ENTRY_Z = 68.0; // worldX = 182.0
export const CHASE_FORK_SPLIT_Z = 73.4; // worldX = 187.4 (center bulkhead starts)
export const CHASE_FORK_REJOIN_Z = 83.6; // worldX = 197.6 (bypass rejoins main tunnel)
export const CHASE_FORK_EXIT_Z = 89.0; // worldX = 203.0 (main tunnel resumes)
export const CHASE_FORK_BYPASS_MIN = 7.4; // inner edge of side bypass corridors (5.0m clear lane)
export const CHASE_FORK_WING_END = 12.6; // far end wall & decoy blast door face
export const CHASE_FORK_TRAP_KILL_X = 8.9; // entering deeper than 8.9m into the wrong wing = dead-end death!

export type ChaseForkSide = 'left' | 'right';

export const MAP_MIN_X = -14;
export const MAP_MIN_Z = -10;
export const MAP_W = 89 + CHASE_SHIFT; // x: -14 .. 102 (468 m wide)
export const MAP_H = 44; // z: -10 .. 33 (176 m deep; south wall stays at cz=33!)

export interface PuzzleValveDef {
  id: string;
  label: string;
  x: number;
  z: number;
  rotY: number;
  value: number;
  target: number;
  /** Valve indices incremented (+1 mod 5, range 1..5) when this valve is turned. */
  couplesTo: number[];
}

export interface PuzzleClueDef {
  id: string;
  label: string;
  valveRoman: string;
  value: number;
  formula: string;
  x: number;
  z: number;
  rotY: number;
  found: boolean;
}

export interface FactoryMapData {
  width: number;
  height: number;
  minCx: number;
  minCz: number;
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
  descentTarget: { x: number; z: number };
  descentZone: { minX: number; maxX: number; minZ: number; maxZ: number };
  fuses: FuseDef[];
  trapParts: TrapPartDef[];
  relays: WorkshopRelayDef[];
  blastDoors: BlastDoorDef[];
  compartmentDoors: CompartmentDoorDef[];
  puzzleValves: PuzzleValveDef[];
  puzzleClues: PuzzleClueDef[];
  puzzleReset: { x: number; z: number; rotY: number };
  puzzleConfirm: { x: number; z: number; rotY: number };
  puzzleGear: { x: number; z: number; collected: boolean };
  puzzleMechanism: { x: number; z: number };
  secretSwitch: { x: number; z: number; rotY: number; activated: boolean };
  secretDisk: { x: number; z: number; collected: boolean };
  press: { x: number; z: number; killRadius: number };
  pressConsole: { x: number; z: number; rotY: number };
  batteries: BatteryDef[];
  bolts: BoltPickupDef[];
  tapes: TapeDef[];
  lockers: LockerDef[];
  notes: NoteDef[];
  lights: LightFixtureDef[];
  steamVents: SteamVentDef[];
  sparkBoxes: SparkBoxDef[];
  patrolPoints: GridPoint[];
  eastPatrolPoints: GridPoint[];
  pillars: Array<{ x: number; z: number; tall: boolean }>;
  propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  setBlastDoorsOpen: (open: boolean) => void;
  setBlastDoorOpen: (id: string, open: boolean) => void;
  setCompartmentDoorOpen: (id: string, open: boolean, slammed?: boolean) => void;
  setExitGateOpen: (open: boolean) => void;
  getChaseForkSafeSide: () => ChaseForkSide;
  setChaseForkSafeSide: (side: ChaseForkSide) => void;
  isWallCell: (cx: number, cz: number) => boolean;
  isSolidWorld: (x: number, z: number, radius?: number, ignoreCompartmentDoors?: boolean) => boolean;
  resolveSolidOverlap: (x: number, z: number, radius?: number) => { x: number; z: number };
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

  const idx = (cx: number, cz: number) => (cz - MAP_MIN_Z) * MAP_W + (cx - MAP_MIN_X);

  const carve = (x0: number, z0: number, x1: number, z1: number, zone: ZoneId) => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (x > MAP_MIN_X && x < MAP_MIN_X + MAP_W - 1 && z > MAP_MIN_Z && z < MAP_MIN_Z + MAP_H - 1) {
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

  const ex = (cx: number) => cx + CHASE_SHIFT;

  // --- 9. LONG PLAYABLE CHASE CORRIDOR (Poppy Playtime style, 116m straight!) -> УЗЕЛ КИПиА ---
  carve(ex(31), 11, ex(40), 21, 'puzzle_wing');
  // Dead-straight chase corridor from РМЦ (x=28) -> T-junction fork (cx=45..52) -> Узел КИПиА (door_chase_in at x=29.5+CHASE_SHIFT)
  carve(28, 15, ex(31), 16, 'corridor');
  // Symmetrical left/right fork cavity (walls enforced cleanly by chaseSequence meshes + propColliders)
  carve(45, 11, 52, 20, 'corridor');
  // Exit tunnel from Узел КИПиА -> Токарный цех (door_to_lathe opens once MP-13 gear key is inserted!)
  carve(ex(40), 15, ex(43), 16, 'corridor');

  // --- 9B. SECRET WING: СЕКТОР-0 · АРХИВ (hidden behind south hatch unlocked by secret switch in КИПиА!) ---
  carve(ex(35), 21, ex(36), 24, 'corridor');
  carve(ex(32), 24, ex(39), 30, 'secret_archive');

  // --- 10. EXPANDED EAST WING (shifted +CHASE_SHIFT on X) ---
  // Слесарный цех (Fitters / Locksmith Workshop, NE)
  carve(ex(43), 2, ex(56), 10, 'fitters');
  // Токарный цех (Lathe / Turning Shop, E-center)
  carve(ex(43), 12, ex(56), 21, 'lathe');
  // Прессово-термический зал (HV Electro-Press Kill Chamber, SE)
  carve(ex(43), 23, ex(56), 31, 'press_hall');

  // Internal heavy service galleries tying the 3 workshops into full chase loops
  carve(ex(47), 10, ex(49), 12, 'corridor');
  carve(ex(53), 10, ex(54), 12, 'corridor');
  carve(ex(47), 21, ex(49), 23, 'corridor');
  carve(ex(53), 21, ex(54), 23, 'corridor');

  // --- 11. DEEP DESCENT TUNNEL: ШАХТА −2 · ГЛУБИНА (opens ONLY after Denis is killed!) ---
  carve(ex(56), 26, ex(60), 27, 'descent_tunnel');

  // --- 12. ENLARGED WEST WING (Act 1 — 6 authentic Soviet factory rooms!) ---
  // Компрессорная (West of Boiler)
  carve(-12, 11, -3, 21, 'compressor');
  carve(-3, 13, 1, 14, 'corridor');
  carve(-3, 19, 1, 20, 'corridor');
  // Гараж и погрузка (NW loading dock west of Pump)
  carve(-12, 1, -3, 8, 'garage');
  carve(-3, 4, 1, 5, 'corridor');
  carve(-10, 8, -9, 11, 'corridor');
  // Лаборатория ОТК (North metrology lab above Garage & Pump)
  carve(-8, -8, 6, -2, 'otk_lab');
  carve(-6, -2, -5, 1, 'corridor');
  carve(3, -2, 4, 2, 'corridor');
  // Раздевалка и душевая (Workers' change room & showers north of Substation)
  carve(11, -8, 22, -2, 'locker_room');
  carve(6, -5, 11, -4, 'corridor');
  carve(14, -2, 15, 1, 'corridor');
  // Столовая №13 (Factory canteen NE of Locker Room, above Storage)
  carve(24, -8, 34, -2, 'canteen');
  carve(22, -5, 24, -4, 'corridor');
  carve(25, -2, 26, 2, 'corridor');
  // Диспетчерская (Foreman dispatch office SW of South Lobby)
  carve(-12, 24, 0, 30, 'dispatch');
  carve(-10, 21, -9, 24, 'corridor');
  carve(0, 25, 2, 26, 'corridor');

  // --- 13. ENLARGED EAST WING (Act 3 — 3 authentic heavy-industry rooms, Шахта −2 untouched!) ---
  // Вентиляционная и щитовая (North of Fitters)
  carve(ex(45), -7, ex(57), -1, 'vent_hall');
  carve(ex(47), -1, ex(48), 2, 'corridor');
  carve(ex(54), -1, ex(55), 2, 'corridor');
  // Литейный пролёт (Foundry bay East of Fitters)
  carve(ex(59), 2, ex(72), 11, 'foundry');
  carve(ex(56), 5, ex(59), 6, 'corridor');
  carve(ex(57), -4, ex(63), -3, 'corridor');
  carve(ex(62), -3, ex(63), 2, 'corridor');
  // Инструментальная кладовая (Tool crib East of Lathe, stops north of Шахта −2!)
  carve(ex(59), 13, ex(71), 21, 'tool_crib');
  carve(ex(56), 16, ex(59), 17, 'corridor');
  carve(ex(63), 11, ex(65), 13, 'corridor');

  // Keep Main Hall and Substation open so our multi-part blast furnaces & ribbed HV transformers
  // stand exposed with full silhouettes and dedicated prop colliders!

  const cellToWorld = (cx: number, cz: number) => ({
    x: cx * CELL_SIZE,
    z: cz * CELL_SIZE,
  });

  const worldToCell = (x: number, z: number): GridPoint => ({
    cx: Math.max(MAP_MIN_X, Math.min(MAP_MIN_X + MAP_W - 1, Math.round(x / CELL_SIZE))),
    cz: Math.max(MAP_MIN_Z, Math.min(MAP_MIN_Z + MAP_H - 1, Math.round(z / CELL_SIZE))),
  });

  const isWallCell = (cx: number, cz: number) => {
    if (cx < MAP_MIN_X || cx >= MAP_MIN_X + MAP_W || cz < MAP_MIN_Z || cz >= MAP_MIN_Z + MAP_H) return true;
    return walls[idx(cx, cz)] === 1;
  };

  // Helper to convert chase-local rect (localX = North/Left, localZ = East/Forward) into world AABB
  const chaseBox = (lx0: number, lx1: number, lz0: number, lz1: number) => ({
    minX: CHASE_START_X + Math.min(lz0, lz1),
    maxX: CHASE_START_X + Math.max(lz0, lz1),
    minZ: CHASE_CENTER_Z - Math.max(lx0, lx1),
    maxZ: CHASE_CENTER_Z - Math.min(lx0, lx1),
  });

  let chaseForkSafeSide: ChaseForkSide = 'left';
  const getChaseForkSafeSide = (): ChaseForkSide => chaseForkSafeSide;
  const setChaseForkSafeSide = (side: ChaseForkSide) => {
    chaseForkSafeSide = side;
  };
  const getDeadEndSealBox = () =>
    chaseForkSafeSide === 'right'
      ? chaseBox(CHASE_FORK_BYPASS_MIN - 0.1, CHASE_FORK_WING_END + 1.2, CHASE_FORK_SPLIT_Z, CHASE_FORK_SPLIT_Z + 1.4)
      : chaseBox(-CHASE_FORK_WING_END - 1.2, -CHASE_FORK_BYPASS_MIN + 0.1, CHASE_FORK_SPLIT_Z, CHASE_FORK_SPLIT_Z + 1.4);

  const propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
    // Approach tunnel side walls (before T-junction fork opening at local z=68.0)
    chaseBox(2.38, 4.2, 2.2, CHASE_FORK_ENTRY_Z),
    chaseBox(-4.2, -2.38, 2.2, CHASE_FORK_ENTRY_Z),
    // Post-fork main tunnel side walls (after rejoin opening at local z=89.0)
    chaseBox(2.38, 4.2, CHASE_FORK_EXIT_Z, CHASE_TUNNEL_LEN + 3.8),
    chaseBox(-4.2, -2.38, CHASE_FORK_EXIT_Z, CHASE_TUNNEL_LEN + 3.8),
    // Central bulkhead island blocking straight sprint & LOS between left/right branches
    chaseBox(-CHASE_FORK_BYPASS_MIN, CHASE_FORK_BYPASS_MIN, CHASE_FORK_SPLIT_Z, CHASE_FORK_REJOIN_Z),
    // West (near) outer walls framing the T-junction side wings
    chaseBox(2.38, CHASE_FORK_WING_END + 1.4, CHASE_FORK_ENTRY_Z - 1.4, CHASE_FORK_ENTRY_Z),
    chaseBox(-CHASE_FORK_WING_END - 1.4, -2.38, CHASE_FORK_ENTRY_Z - 1.4, CHASE_FORK_ENTRY_Z),
    // East (far) outer walls framing the rejoin side wings
    chaseBox(2.38, CHASE_FORK_WING_END + 1.4, CHASE_FORK_EXIT_Z, CHASE_FORK_EXIT_Z + 1.4),
    chaseBox(-CHASE_FORK_WING_END - 1.4, -2.38, CHASE_FORK_EXIT_Z, CHASE_FORK_EXIT_Z + 1.4),
    // Far left & right end walls behind the identical decoy blast doors
    chaseBox(CHASE_FORK_WING_END, CHASE_FORK_WING_END + 1.4, CHASE_FORK_ENTRY_Z - 1.4, CHASE_FORK_EXIT_Z + 1.4),
    chaseBox(-CHASE_FORK_WING_END - 1.4, -CHASE_FORK_WING_END, CHASE_FORK_ENTRY_Z - 1.4, CHASE_FORK_EXIT_Z + 1.4),
  ];

  // Dynamic blast doors controlling story progression across all 4 acts
  const blastDoors: BlastDoorDef[] = [
    {
      id: 'door_chase_entry',
      label: 'Переход · Туннель',
      x: CHASE_START_X,
      z: CHASE_CENTER_Z,
      width: 0.9,
      depth: 8.2,
      open: false,
      axis: 'x',
    },
    {
      id: 'door_chase_in',
      label: 'Узел КИПиА',
      x: CHASE_DOOR_X,
      z: CHASE_CENTER_Z,
      width: 0.9,
      depth: 8.2,
      open: false,
      axis: 'x',
    },
    {
      id: 'door_to_lathe',
      label: 'Токарный цех',
      x: ex(41.5) * CELL_SIZE,
      z: 15.5 * CELL_SIZE,
      width: 0.9,
      depth: 8.2,
      open: false,
      axis: 'x',
    },
    {
      id: 'door_descent',
      label: 'Шахта −2 · Глубина',
      x: ex(56.5) * CELL_SIZE,
      z: 26.5 * CELL_SIZE,
      width: 0.9,
      depth: 8.2,
      open: false,
      axis: 'x',
    },
    {
      id: 'door_secret',
      label: 'Сектор-0 · Архив',
      x: ex(35.5) * CELL_SIZE,
      z: 22.5 * CELL_SIZE,
      width: 8.2,
      depth: 0.9,
      open: false,
      axis: 'z',
    },
  ];
  const compartmentDoors: CompartmentDoorDef[] = [
    { id: 'cd_comp_boiler', label: 'Компрессорная', x: -1.0 * CELL_SIZE, z: 13.5 * CELL_SIZE, width: 0.44, depth: 8.0, open: true, axis: 'x', slammed: false, breachProgress: 0 },
    { id: 'cd_sub_main', label: 'Подстанция', x: 14.5 * CELL_SIZE, z: 7.0 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
    { id: 'cd_locker_sub', label: 'Раздевалка', x: 14.5 * CELL_SIZE, z: -0.5 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
    { id: 'cd_boiler_south', label: 'Котельная', x: 4.5 * CELL_SIZE, z: 23.0 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
    { id: 'cd_rmc_south', label: 'РМЦ', x: 24.5 * CELL_SIZE, z: 23.0 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
    { id: 'cd_fitters_lathe', label: 'Слесарный / Токарный', x: ex(53.5) * CELL_SIZE, z: 11.0 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
    { id: 'cd_lathe_press', label: 'Прессовый зал', x: ex(53.5) * CELL_SIZE, z: 22.0 * CELL_SIZE, width: 8.0, depth: 0.44, open: true, axis: 'z', slammed: false, breachProgress: 0 },
  ];
  const setCompartmentDoorOpen = (id: string, open: boolean, slammed = false) => {
    const target = compartmentDoors.find((d) => d.id === id);
    if (!target) return;
    target.open = open;
    target.slammed = open ? false : slammed;
    if (open) target.breachProgress = 0;
  };
  let exitGateOpen = false;
  const setBlastDoorsOpen = (open: boolean) => {
    for (const d of blastDoors) d.open = open;
  };
  const setBlastDoorOpen = (id: string, open: boolean) => {
    const target = blastDoors.find((d) => d.id === id);
    if (target) target.open = open;
  };
  const setExitGateOpen = (open: boolean) => {
    exitGateOpen = open;
  };

  const gateCenterX = 14.5 * CELL_SIZE;
  const gateBlockZ = 31.8 * CELL_SIZE;

  const isSolidWorld = (x: number, z: number, radius = 0.5, ignoreCompartmentDoors = false) => {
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
    // Block closed steel blast doors physically
    for (const d of blastDoors) {
      if (d.open) continue;
      const hx = d.width * 0.5;
      const hz = d.depth * 0.5;
      const nx = Math.max(d.x - hx, Math.min(x, d.x + hx));
      const nz = Math.max(d.z - hz, Math.min(z, d.z + hz));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    if (!ignoreCompartmentDoors) {
      for (const cd of compartmentDoors) {
        if (cd.open) continue;
        const hx = cd.width * 0.5;
        const hz = cd.depth * 0.5;
        const nx = Math.max(cd.x - hx, Math.min(x, cd.x + hx));
        const nz = Math.max(cd.z - hz, Math.min(z, cd.z + hz));
        const dx = x - nx;
        const dz = z - nz;
        if (dx * dx + dz * dz < radius * radius) return true;
      }
    }
    // Block closed South Exit Gate leaves so player cannot walk through shut steel gate
    if (!exitGateOpen) {
      const gx0 = gateCenterX - 8.5;
      const gx1 = gateCenterX + 8.5;
      const gz0 = gateBlockZ - 0.55;
      const gz1 = gateBlockZ + 0.55;
      const nx = Math.max(gx0, Math.min(x, gx1));
      const nz = Math.max(gz0, Math.min(z, gz1));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    for (const c of propColliders) {
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    // Dynamic dead-end seal inside the wrong branch of the chase fork
    const deadSeal = getDeadEndSealBox();
    {
      const nx = Math.max(deadSeal.minX, Math.min(x, deadSeal.maxX));
      const nz = Math.max(deadSeal.minZ, Math.min(z, deadSeal.maxZ));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  };

  // Push-out unstuck solver so players can never stay trapped inside a prop/jerrycan/drum after hits or transitions
  const resolveSolidOverlap = (x: number, z: number, radius = 0.42): { x: number; z: number } => {
    let rx = x;
    let rz = z;
    if (!isSolidWorld(rx, rz, radius)) return { x: rx, z: rz };

    // First try analytic minimum-penetration push-out from overlapping prop AABBs
    for (let iter = 0; iter < 4; iter++) {
      let pushed = false;
      for (const c of propColliders) {
        const cx = Math.max(c.minX, Math.min(rx, c.maxX));
        const cz = Math.max(c.minZ, Math.min(rz, c.maxZ));
        const dx = rx - cx;
        const dz = rz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = radius - d + 0.03;
            rx += (dx / d) * push;
            rz += (dz / d) * push;
          } else {
            // Exactly inside box: push out toward nearest face
            const dl = rx - c.minX;
            const dr = c.maxX - rx;
            const dt = rz - c.minZ;
            const db = c.maxZ - rz;
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) rx = c.minX - radius - 0.03;
            else if (m === dr) rx = c.maxX + radius + 0.03;
            else if (m === dt) rz = c.minZ - radius - 0.03;
            else rz = c.maxZ + radius + 0.03;
          }
          pushed = true;
        }
      }
      if (!isSolidWorld(rx, rz, radius)) return { x: rx, z: rz };
      if (!pushed) break;
    }

    // Radial spiral fallback if wedged in a wall corner or multiple overlapping props
    for (let ring = 1; ring <= 14; ring++) {
      const dist = ring * 0.24;
      const samples = 8 + ring * 2;
      for (let i = 0; i < samples; i++) {
        const a = (i / samples) * Math.PI * 2;
        const tx = x + Math.cos(a) * dist;
        const tz = z + Math.sin(a) * dist;
        if (!isSolidWorld(tx, tz, radius)) return { x: tx, z: tz };
      }
    }
    return { x, z };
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
      for (const d of blastDoors) {
        if (!d.open && Math.abs(px - d.x) < d.width * 0.65 && Math.abs(pz - d.z) < d.depth * 0.52) {
          return false;
        }
      }
      for (const cd of compartmentDoors) {
        if (!cd.open && Math.abs(px - cd.x) < cd.width * 0.6 && Math.abs(pz - cd.z) < cd.depth * 0.6) {
          return false;
        }
      }
      // Solid center bulkhead inside the chase corridor fork blocks LOS straight through to the exit door
      if (
        px >= CHASE_START_X + CHASE_FORK_SPLIT_Z &&
        px <= CHASE_START_X + CHASE_FORK_REJOIN_Z &&
        Math.abs(pz - CHASE_CENTER_Z) <= CHASE_FORK_BYPASS_MIN
      ) {
        return false;
      }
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
      const cx = (cur % MAP_W) + MAP_MIN_X;
      const cz = Math.floor(cur / MAP_W) + MAP_MIN_Z;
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
      path.push({ cx: (cur % MAP_W) + MAP_MIN_X, cz: Math.floor(cur / MAP_W) + MAP_MIN_Z });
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
  const NAV_ORIGIN_X = (MAP_MIN_X - 0.5) * CELL_SIZE;
  const NAV_ORIGIN_Z = (MAP_MIN_Z - 0.5) * CELL_SIZE;
  const navBlocked = new Uint8Array(NAV_W * NAV_H);
  let navReady = false;

  const navIdx = (nx: number, nz: number) => nz * NAV_W + nx;
  const navToWorld = (nx: number, nz: number) => ({
    x: NAV_ORIGIN_X + (nx + 0.5) * NAV_CELL,
    z: NAV_ORIGIN_Z + (nz + 0.5) * NAV_CELL,
  });
  const worldToNav = (x: number, z: number) => ({
    nx: Math.max(0, Math.min(NAV_W - 1, Math.floor((x - NAV_ORIGIN_X) / NAV_CELL))),
    nz: Math.max(0, Math.min(NAV_H - 1, Math.floor((z - NAV_ORIGIN_Z) / NAV_CELL))),
  });

  const rebuildNavGrid = () => {
    for (let nz = 0; nz < NAV_H; nz++) {
      for (let nx = 0; nx < NAV_W; nx++) {
        const w = navToWorld(nx, nz);
        navBlocked[navIdx(nx, nz)] = isSolidWorld(w.x, w.z, 0.50, true) ? 1 : 0;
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
    while (heapNodes.length > 0 && expanded < 9500) {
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
    {
      id: 'fuse_p4',
      code: 'П-4',
      label: 'Предохранитель П-4',
      zoneName: 'Компрессорная',
      zone: 'compressor',
      ...cellToWorld(-8.5, 16.0),
      rotY: Math.PI / 2,
      collected: false,
    },
    {
      id: 'fuse_g5',
      code: 'Г-5',
      label: 'Предохранитель Г-5',
      zoneName: 'Гараж и погрузка',
      zone: 'garage',
      ...cellToWorld(-8.0, 3.8),
      rotY: 0,
      collected: false,
    },
    {
      id: 'fuse_l6',
      code: 'Л-6',
      label: 'Предохранитель Л-6',
      zoneName: 'Лаборатория ОТК',
      zone: 'otk_lab',
      ...cellToWorld(-1.0, -5.8),
      rotY: -Math.PI / 2,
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

  // Readable 2007 factory notes (10 across all acts including 2 secret Sector-0 dossiers)
  const noteCoords: Array<[number, number, ZoneId]> = [
    [12.2, 28.2, 'gate'],
    [17.2, 20.6, 'main_hall'],
    [6.6, 14.2, 'boiler'],
    [22.4, 12.2, 'rmc'],
    [25.2, 6.2, 'storage'],
    [ex(33.2), 20.4, 'puzzle_wing'],
    [ex(44.8), 19.6, 'lathe'],
    [ex(55.2), 28.2, 'press_hall'],
    [ex(33.2), 26.0, 'secret_archive'],
    [ex(37.8), 26.0, 'secret_archive'],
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

  // Dynamic & atmospheric light fixtures across every wing:
  // Deep dark horror atmosphere + dim pale washed-out yellow lamps everywhere + ONLY a few flickering lamps!
  const lights: LightFixtureDef[] = [
    // Южная проходная (warm industrial tubes + pulsing red exit beacon)
    { ...cellToWorld(14.5, 31.2), y: 5.2, kind: 'gate', color: 0xe6382c, intensity: 10.5, distance: 15.0, flickerSpeed: 3.1, flickerSeed: 0.4 },
    { ...cellToWorld(12.2, 29.5), y: 5.8, kind: 'fluorescent', color: 0xe6d49c, intensity: 8.5, distance: 14.5, flickerSpeed: 10.4, flickerSeed: 1.2 },
    { ...cellToWorld(16.8, 29.5), y: 5.8, kind: 'fluorescent', color: 0xdecb92, intensity: 8.2, distance: 14.5, flickerSpeed: 4.8, flickerSeed: 3.4, flicker: true },
    { ...cellToWorld(14.5, 28.0), y: 6.0, kind: 'fluorescent', color: 0xead8a0, intensity: 9.8, distance: 15.8, flickerSpeed: 9.2, flickerSeed: 1.7 },
    { ...cellToWorld(14.5, 25.0), y: 6.0, kind: 'fluorescent', color: 0xdcc88c, intensity: 8.8, distance: 14.8, flickerSpeed: 11.6, flickerSeed: 5.6 },
    // Главный цех (bright industrial overhead bays + glowing furnace ember pockets)
    { ...cellToWorld(13.0, 15.8), y: 2.35, kind: 'furnace', color: 0xea6422, intensity: 17.5, distance: 18.0, flickerSpeed: 7.4, flickerSeed: 2.1 },
    { ...cellToWorld(16.0, 15.8), y: 2.35, kind: 'furnace', color: 0xea6b28, intensity: 17.5, distance: 18.0, flickerSpeed: 6.9, flickerSeed: 4.8 },
    { ...cellToWorld(14.5, 22.0), y: 8.6, kind: 'fluorescent', color: 0xe4d298, intensity: 11.8, distance: 17.8, flickerSpeed: 8.4, flickerSeed: 2.9 },
    { ...cellToWorld(14.5, 19.5), y: 8.6, kind: 'fluorescent', color: 0xe8d69c, intensity: 12.2, distance: 18.0, flickerSpeed: 4.4, flickerSeed: 3.9, flicker: true },
    { ...cellToWorld(14.5, 14.5), y: 8.6, kind: 'fluorescent', color: 0xdecb92, intensity: 11.0, distance: 17.2, flickerSpeed: 13.1, flickerSeed: 7.2 },
    { ...cellToWorld(14.5, 11.5), y: 8.6, kind: 'fluorescent', color: 0xdcc88c, intensity: 11.0, distance: 17.2, flickerSpeed: 9.0, flickerSeed: 5.3 },
    { ...cellToWorld(11.6, 20.5), y: 6.2, kind: 'fluorescent', color: 0xdecb92, intensity: 7.6, distance: 13.8, flickerSpeed: 10.2, flickerSeed: 6.4 },
    { ...cellToWorld(17.4, 20.5), y: 6.2, kind: 'fluorescent', color: 0xdecb92, intensity: 7.6, distance: 13.8, flickerSpeed: 5.8, flickerSeed: 8.1 },
    { ...cellToWorld(11.6, 15.0), y: 6.2, kind: 'emergency', color: 0xd9382a, intensity: 8.8, distance: 13.5, flickerSpeed: 2.4, flickerSeed: 1.1 },
    { ...cellToWorld(17.4, 15.0), y: 6.2, kind: 'emergency', color: 0xd9382a, intensity: 8.8, distance: 13.5, flickerSpeed: 2.4, flickerSeed: 4.2 },
    { ...cellToWorld(11.6, 12.2), y: 6.2, kind: 'fluorescent', color: 0xe4d298, intensity: 7.6, distance: 13.8, flickerSpeed: 14.2, flickerSeed: 9.5 },
    { ...cellToWorld(17.4, 12.2), y: 6.2, kind: 'fluorescent', color: 0xe4d298, intensity: 7.6, distance: 13.8, flickerSpeed: 6.7, flickerSeed: 10.8 },
    // Котельная (dusty yellow lamps + warm boiler glow)
    { ...cellToWorld(3.0, 16.5), y: 3.2, kind: 'furnace', color: 0xea6422, intensity: 16.0, distance: 17.0, flickerSpeed: 6.8, flickerSeed: 0.8 },
    { ...cellToWorld(3.4, 12.6), y: 5.8, kind: 'fluorescent', color: 0xe4cf96, intensity: 8.2, distance: 14.0, flickerSpeed: 11.8, flickerSeed: 4.9, flicker: true },
    { ...cellToWorld(6.5, 12.5), y: 5.8, kind: 'emergency', color: 0xd9382a, intensity: 8.4, distance: 13.5, flickerSpeed: 2.8, flickerSeed: 2.5 },
    { ...cellToWorld(6.4, 16.8), y: 5.8, kind: 'fluorescent', color: 0xe0cc92, intensity: 7.8, distance: 13.8, flickerSpeed: 7.4, flickerSeed: 8.6 },
    { ...cellToWorld(4.5, 20.5), y: 5.8, kind: 'fluorescent', color: 0xe0cc92, intensity: 8.4, distance: 14.5, flickerSpeed: 13.5, flickerSeed: 6.1 },
    // РМЦ (overhead industrial tubes)
    { ...cellToWorld(23.0, 12.6), y: 5.8, kind: 'fluorescent', color: 0xdecb92, intensity: 8.0, distance: 14.0, flickerSpeed: 8.8, flickerSeed: 11.2 },
    { ...cellToWorld(25.5, 15.0), y: 5.8, kind: 'fluorescent', color: 0xead8a0, intensity: 9.6, distance: 15.5, flickerSpeed: 10.5, flickerSeed: 0.3, flicker: true },
    { ...cellToWorld(22.5, 19.5), y: 5.8, kind: 'fluorescent', color: 0xe4d298, intensity: 8.2, distance: 14.2, flickerSpeed: 13.9, flickerSeed: 3.2 },
    { ...cellToWorld(26.5, 19.2), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.8, distance: 13.8, flickerSpeed: 6.1, flickerSeed: 12.4 },
    { ...cellToWorld(27.0, 12.2), y: 5.5, kind: 'emergency', color: 0xd93528, intensity: 8.2, distance: 13.2, flickerSpeed: 3.0, flickerSeed: 5.8 },
    // Насосная (damp overhead lamps + red beacon)
    { ...cellToWorld(3.5, 4.5), y: 5.7, kind: 'fluorescent', color: 0xe2cf98, intensity: 9.0, distance: 15.0, flickerSpeed: 9.6, flickerSeed: 1.9 },
    { ...cellToWorld(6.4, 3.8), y: 5.7, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.6, distance: 13.6, flickerSpeed: 12.7, flickerSeed: 13.1 },
    { ...cellToWorld(6.2, 6.8), y: 5.6, kind: 'emergency', color: 0xd93629, intensity: 8.0, distance: 13.0, flickerSpeed: 2.7, flickerSeed: 4.7 },
    // Подстанция (high-voltage hub)
    { ...cellToWorld(14.5, 2.8), y: 5.4, kind: 'substation', color: 0xf0b258, intensity: 11.5, distance: 16.5, flickerSpeed: 2.2, flickerSeed: 0.9 },
    { ...cellToWorld(12.2, 4.6), y: 5.8, kind: 'fluorescent', color: 0xe4d298, intensity: 8.0, distance: 14.0, flickerSpeed: 11.4, flickerSeed: 14.3 },
    { ...cellToWorld(16.8, 4.6), y: 5.8, kind: 'fluorescent', color: 0xe4d298, intensity: 8.0, distance: 14.0, flickerSpeed: 6.2, flickerSeed: 15.2 },
    { ...cellToWorld(14.5, 5.2), y: 5.8, kind: 'fluorescent', color: 0xead8a0, intensity: 8.6, distance: 14.8, flickerSpeed: 5.5, flickerSeed: 2.8 },
    // Склад металла
    { ...cellToWorld(23.0, 4.2), y: 5.8, kind: 'fluorescent', color: 0xdecb92, intensity: 8.0, distance: 14.0, flickerSpeed: 12.1, flickerSeed: 16.5 },
    { ...cellToWorld(25.5, 4.5), y: 5.8, kind: 'fluorescent', color: 0xe6d49c, intensity: 8.4, distance: 14.5, flickerSpeed: 7.5, flickerSeed: 3.5 },
    { ...cellToWorld(25.5, 7.6), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.4, distance: 13.5, flickerSpeed: 14.4, flickerSeed: 17.8 },
    // Corridors (frequent warm pools guiding sightlines)
    { ...cellToWorld(9.5, 16.0), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.2, distance: 13.0, flickerSpeed: 13.0, flickerSeed: 1.3 },
    { ...cellToWorld(19.5, 16.0), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.2, distance: 13.0, flickerSpeed: 4.7, flickerSeed: 4.0 },
    { ...cellToWorld(9.0, 24.5), y: 5.8, kind: 'emergency', color: 0xd4362a, intensity: 7.6, distance: 12.8, flickerSpeed: 2.3, flickerSeed: 6.3 },
    { ...cellToWorld(20.0, 24.5), y: 5.8, kind: 'emergency', color: 0xd4362a, intensity: 7.6, distance: 12.8, flickerSpeed: 2.5, flickerSeed: 2.2 },
    { ...cellToWorld(14.5, 8.5), y: 5.8, kind: 'fluorescent', color: 0xe2cf98, intensity: 7.8, distance: 13.6, flickerSpeed: 10.6, flickerSeed: 5.1 },
    { ...cellToWorld(8.8, 8.8), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.0, distance: 12.8, flickerSpeed: 12.8, flickerSeed: 18.2 },
    { ...cellToWorld(20.2, 8.8), y: 5.8, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.0, distance: 12.8, flickerSpeed: 7.1, flickerSeed: 18.9 },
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
    { x: 28.5 * CELL_SIZE - 0.14, z: 14.0 * CELL_SIZE, y: 2.25, rotY: -Math.PI / 2 }, // West face of solid wall (29,14), clear of doorway (29,15)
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
    { cx: -7, cz: 16 },
    { cx: -7, cz: 5 },
    { cx: -1, cz: -5 },
    { cx: 16, cz: -5 },
    { cx: 29, cz: -5 },
    { cx: -6, cz: 27 },
  ];

  const eastPatrolPoints: GridPoint[] = [
    { cx: ex(45), cz: 6 },
    { cx: ex(53), cz: 6 },
    { cx: ex(50), cz: 16 },
    { cx: ex(44), cz: 16 },
    { cx: ex(54), cz: 16 },
    { cx: ex(46), cz: 24 },
    { cx: ex(53), cz: 27 },
    { cx: ex(50), cz: 30 },
    { cx: ex(51), cz: -4 },
    { cx: ex(62), cz: 8 },
    { cx: ex(65), cz: 17 },
  ];

  // Add hiding lockers flush against verified solid walls inside puzzle sanctuary and East/West-Wing workshops
  lockers.push(
    {
      id: 'locker_puzzle_1',
      ...cellToWorld(ex(30.63), 20.2),
      rotY: Math.PI / 2,
      zone: 'puzzle_wing',
      normalX: 1,
      normalZ: 0,
      exitX: ex(30.63) * CELL_SIZE + 1.5,
      exitZ: 20.2 * CELL_SIZE,
    },
    {
      id: 'locker_fitters_1',
      ...cellToWorld(ex(42.63), 3.0),
      rotY: Math.PI / 2,
      zone: 'fitters',
      normalX: 1,
      normalZ: 0,
      exitX: ex(42.63) * CELL_SIZE + 1.5,
      exitZ: 3.0 * CELL_SIZE,
    },
    {
      id: 'locker_lathe_1',
      ...cellToWorld(ex(56.37), 13.0),
      rotY: -Math.PI / 2,
      zone: 'lathe',
      normalX: -1,
      normalZ: 0,
      exitX: ex(56.37) * CELL_SIZE - 1.5,
      exitZ: 13.0 * CELL_SIZE,
    },
    {
      id: 'locker_press_1',
      ...cellToWorld(ex(42.63), 30.2),
      rotY: Math.PI / 2,
      zone: 'press_hall',
      normalX: 1,
      normalZ: 0,
      exitX: ex(42.63) * CELL_SIZE + 1.5,
      exitZ: 30.2 * CELL_SIZE,
    },
    {
      id: 'locker_comp_1',
      ...cellToWorld(-12.37, 16.0),
      rotY: Math.PI / 2,
      zone: 'compressor',
      normalX: 1,
      normalZ: 0,
      exitX: -12.37 * CELL_SIZE + 1.5,
      exitZ: 16.0 * CELL_SIZE,
    },
    {
      id: 'locker_garage_1',
      ...cellToWorld(-12.37, 5.2),
      rotY: Math.PI / 2,
      zone: 'garage',
      normalX: 1,
      normalZ: 0,
      exitX: -12.37 * CELL_SIZE + 1.5,
      exitZ: 5.2 * CELL_SIZE,
    },
    {
      id: 'locker_otk_1',
      ...cellToWorld(-8.37, -5.0),
      rotY: Math.PI / 2,
      zone: 'otk_lab',
      normalX: 1,
      normalZ: 0,
      exitX: -8.37 * CELL_SIZE + 1.5,
      exitZ: -5.0 * CELL_SIZE,
    },
    {
      id: 'locker_canteen_1',
      ...cellToWorld(34.37, -5.2),
      rotY: -Math.PI / 2,
      zone: 'canteen',
      normalX: -1,
      normalZ: 0,
      exitX: 34.37 * CELL_SIZE - 1.5,
      exitZ: -5.2 * CELL_SIZE,
    },
    {
      id: 'locker_dispatch_1',
      ...cellToWorld(-12.37, 28.0),
      rotY: Math.PI / 2,
      zone: 'dispatch',
      normalX: 1,
      normalZ: 0,
      exitX: -12.37 * CELL_SIZE + 1.5,
      exitZ: 28.0 * CELL_SIZE,
    },
    {
      id: 'locker_foundry_1',
      ...cellToWorld(ex(72.37), 8.6),
      rotY: -Math.PI / 2,
      zone: 'foundry',
      normalX: -1,
      normalZ: 0,
      exitX: ex(72.37) * CELL_SIZE - 1.5,
      exitZ: 8.6 * CELL_SIZE,
    },
    {
      id: 'locker_tool_1',
      ...cellToWorld(ex(71.37), 18.0),
      rotY: -Math.PI / 2,
      zone: 'tool_crib',
      normalX: -1,
      normalZ: 0,
      exitX: ex(71.37) * CELL_SIZE - 1.5,
      exitZ: 18.0 * CELL_SIZE,
    },
  );

  // Add extra batteries in Puzzle Wing, East Wing, Secret Sector & all new wings
  batteries.push(
    { id: 'bat_puzzle', ...cellToWorld(ex(34.5), 19.8), rotY: 0.25, zone: 'puzzle_wing', collected: false },
    { id: 'bat_fitters', ...cellToWorld(ex(54.5), 8.8), rotY: 0.4, zone: 'fitters', collected: false },
    { id: 'bat_lathe', ...cellToWorld(ex(45.2), 20.2), rotY: -0.6, zone: 'lathe', collected: false },
    { id: 'bat_press', ...cellToWorld(ex(55.0), 29.5), rotY: 1.1, zone: 'press_hall', collected: false },
    { id: 'bat_secret_1', ...cellToWorld(ex(33.0), 24.8), rotY: 0.5, zone: 'secret_archive', collected: false },
    { id: 'bat_secret_2', ...cellToWorld(ex(38.0), 24.8), rotY: -0.7, zone: 'secret_archive', collected: false },
    { id: 'bat_comp', ...cellToWorld(-5.5, 18.8), rotY: 0.2, zone: 'compressor', collected: false },
    { id: 'bat_garage', ...cellToWorld(-5.0, 2.2), rotY: -0.4, zone: 'garage', collected: false },
    { id: 'bat_otk', ...cellToWorld(2.5, -3.5), rotY: 0.8, zone: 'otk_lab', collected: false },
    { id: 'bat_locker', ...cellToWorld(18.5, -3.5), rotY: -0.9, zone: 'locker_room', collected: false },
    { id: 'bat_canteen', ...cellToWorld(31.2, -3.4), rotY: 0.3, zone: 'canteen', collected: false },
    { id: 'bat_dispatch', ...cellToWorld(-3.2, 28.4), rotY: 1.2, zone: 'dispatch', collected: false },
    { id: 'bat_foundry', ...cellToWorld(ex(69.2), 3.8), rotY: -0.5, zone: 'foundry', collected: false },
    { id: 'bat_tool', ...cellToWorld(ex(68.2), 15.2), rotY: 0.6, zone: 'tool_crib', collected: false },
    { id: 'bat_vent', ...cellToWorld(ex(51.5), -5.8), rotY: 0.1, zone: 'vent_hall', collected: false },
  );

  // Add Puzzle Wing, East Wing & Deep Descent dim pale-yellow lighting fixtures (only 3 more flickers!)
  lights.push(
    // Узел КИПиА — warm dusty yellow fluorescent sanctuary tubes
    { ...cellToWorld(ex(32.2), 13.5), y: 6.0, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.2, distance: 15.2, flickerSpeed: 6.4, flickerSeed: 19.1 },
    { ...cellToWorld(ex(35.5), 13.5), y: 6.0, kind: 'fluorescent', color: 0xedd89e, intensity: 10.4, distance: 16.0, flickerSpeed: 11.2, flickerSeed: 19 },
    { ...cellToWorld(ex(38.6), 13.5), y: 6.0, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.2, distance: 15.2, flickerSpeed: 5.1, flickerSeed: 19.7 },
    { ...cellToWorld(ex(33.2), 18.8), y: 6.0, kind: 'fluorescent', color: 0xdecb92, intensity: 8.6, distance: 14.8, flickerSpeed: 13.6, flickerSeed: 20.4 },
    { ...cellToWorld(ex(36.8), 18.8), y: 6.0, kind: 'fluorescent', color: 0xdecb92, intensity: 8.8, distance: 14.8, flickerSpeed: 8.2, flickerSeed: 20, flicker: true },
    // Слесарный цех — evenly spaced bright workshop tubes over workbench rows
    { ...cellToWorld(ex(44.5), 4.2), y: 6.1, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.0, distance: 15.2, flickerSpeed: 10.4, flickerSeed: 21.1 },
    { ...cellToWorld(ex(48.0), 5.8), y: 6.1, kind: 'fluorescent', color: 0xead8a0, intensity: 9.8, distance: 15.8, flickerSpeed: 13.8, flickerSeed: 21 },
    { ...cellToWorld(ex(51.5), 5.8), y: 6.1, kind: 'fluorescent', color: 0xdecb92, intensity: 8.6, distance: 15.0, flickerSpeed: 6.8, flickerSeed: 21.9 },
    { ...cellToWorld(ex(54.4), 5.8), y: 6.1, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.0, distance: 15.2, flickerSpeed: 9.4, flickerSeed: 22 },
    // Токарный цех — aligned overhead bays over the central chip aisle
    { ...cellToWorld(ex(44.6), 16.4), y: 6.1, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.0, distance: 15.2, flickerSpeed: 12.2, flickerSeed: 23.1 },
    { ...cellToWorld(ex(47.8), 16.4), y: 6.1, kind: 'fluorescent', color: 0xedd89e, intensity: 9.8, distance: 16.0, flickerSpeed: 7.5, flickerSeed: 23, flicker: true },
    { ...cellToWorld(ex(51.0), 16.4), y: 6.1, kind: 'fluorescent', color: 0xdecb92, intensity: 8.6, distance: 15.0, flickerSpeed: 14.1, flickerSeed: 23.8 },
    { ...cellToWorld(ex(54.2), 16.4), y: 6.1, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.0, distance: 15.2, flickerSpeed: 5.8, flickerSeed: 24 },
    // Прессово-термический зал — dramatic perimeter bays + pulsing red warning lights
    { ...cellToWorld(ex(46.0), 26.8), y: 6.3, kind: 'fluorescent', color: 0xe4d094, intensity: 9.0, distance: 15.4, flickerSpeed: 11.6, flickerSeed: 25.3 },
    { ...cellToWorld(ex(50.0), 27.0), y: 6.6, kind: 'substation', color: 0xf0cc7a, intensity: 12.5, distance: 17.5, flickerSpeed: 2.4, flickerSeed: 25 },
    { ...cellToWorld(ex(54.0), 26.8), y: 6.3, kind: 'fluorescent', color: 0xe4d094, intensity: 8.8, distance: 15.4, flickerSpeed: 8.6, flickerSeed: 25.9, flicker: true },
    { ...cellToWorld(ex(50.0), 23.8), y: 6.2, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.8, distance: 14.2, flickerSpeed: 9.8, flickerSeed: 26.2 },
    { ...cellToWorld(ex(50.0), 30.2), y: 6.2, kind: 'fluorescent', color: 0xdcc88c, intensity: 7.8, distance: 14.2, flickerSpeed: 10.2, flickerSeed: 26.7 },
    { ...cellToWorld(ex(44.5), 24.5), y: 5.9, kind: 'emergency', color: 0xe6382c, intensity: 9.8, distance: 15.0, flickerSpeed: 2.5, flickerSeed: 26 },
    { ...cellToWorld(ex(55.0), 30.0), y: 5.9, kind: 'emergency', color: 0xe63c2c, intensity: 9.8, distance: 15.0, flickerSpeed: 2.1, flickerSeed: 27 },
    // Шахта −2 · Глубина — crimson abyss beacons
    { ...cellToWorld(ex(57.4), 26.5), y: 5.2, kind: 'emergency', color: 0xe63024, intensity: 10.2, distance: 15.0, flickerSpeed: 1.9, flickerSeed: 27.6 },
    { ...cellToWorld(ex(59.4), 26.5), y: 5.2, kind: 'emergency', color: 0xf2362a, intensity: 11.2, distance: 15.5, flickerSpeed: 1.6, flickerSeed: 28 },
    // Сектор-0 · Архив — cyan-amber containment tubes
    { ...cellToWorld(ex(35.5), 25.0), y: 5.8, kind: 'fluorescent', color: 0xe8d094, intensity: 9.2, distance: 15.0, flickerSpeed: 7.4, flickerSeed: 29.1, flicker: true },
    { ...cellToWorld(ex(33.2), 28.4), y: 5.4, kind: 'substation', color: 0x74d6e8, intensity: 9.5, distance: 14.8, flickerSpeed: 2.1, flickerSeed: 29.8 },
    { ...cellToWorld(ex(37.8), 28.4), y: 5.4, kind: 'substation', color: 0x84c8dc, intensity: 8.8, distance: 14.5, flickerSpeed: 2.6, flickerSeed: 30.2 },
    // Компрессорная — dusty yellow fluorescent over air receivers
    { ...cellToWorld(-8.5, 13.5), y: 6.0, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.6, distance: 15.8, flickerSpeed: 8.1, flickerSeed: 31.1 },
    { ...cellToWorld(-6.0, 18.0), y: 6.0, kind: 'fluorescent', color: 0xe4d298, intensity: 9.2, distance: 15.8, flickerSpeed: 6.2, flickerSeed: 31.6, flicker: true },
    // Гараж и погрузка — industrial overhead bays
    { ...cellToWorld(-8.5, 4.5), y: 6.1, kind: 'fluorescent', color: 0xedd89e, intensity: 10.2, distance: 16.5, flickerSpeed: 5.5, flickerSeed: 32.1 },
    { ...cellToWorld(-5.0, 6.2), y: 6.1, kind: 'fluorescent', color: 0xe4d094, intensity: 9.0, distance: 15.5, flickerSpeed: 9.1, flickerSeed: 32.8 },
    // Лаборатория ОТК — cooler metrology lamps
    { ...cellToWorld(-4.0, -5.0), y: 5.9, kind: 'fluorescent', color: 0xdde6c0, intensity: 9.8, distance: 15.8, flickerSpeed: 7.2, flickerSeed: 33.2 },
    { ...cellToWorld(2.5, -5.0), y: 5.9, kind: 'fluorescent', color: 0xdde6c0, intensity: 9.4, distance: 15.8, flickerSpeed: 5.9, flickerSeed: 33.7 },
    // Раздевалка и душевая — warm-yellow ceiling tubes
    { ...cellToWorld(14.5, -5.0), y: 5.8, kind: 'fluorescent', color: 0xe6d49c, intensity: 9.0, distance: 15.2, flickerSpeed: 10.8, flickerSeed: 34.1 },
    { ...cellToWorld(19.5, -5.0), y: 5.8, kind: 'fluorescent', color: 0xdecb92, intensity: 8.6, distance: 15.0, flickerSpeed: 6.4, flickerSeed: 34.6 },
    // Столовая №13 — warm tungsten cafeteria bulbs
    { ...cellToWorld(27.0, -5.0), y: 5.8, kind: 'fluorescent', color: 0xf0d496, intensity: 9.8, distance: 15.8, flickerSpeed: 4.9, flickerSeed: 35.1 },
    { ...cellToWorld(31.5, -5.0), y: 5.8, kind: 'fluorescent', color: 0xe8ce8e, intensity: 9.0, distance: 15.4, flickerSpeed: 8.6, flickerSeed: 35.8 },
    // Диспетчерская — warm office lamps
    { ...cellToWorld(-8.0, 27.0), y: 5.7, kind: 'fluorescent', color: 0xead294, intensity: 9.4, distance: 15.2, flickerSpeed: 6.1, flickerSeed: 36.2 },
    { ...cellToWorld(-3.0, 27.0), y: 5.7, kind: 'fluorescent', color: 0xe4cc8e, intensity: 8.8, distance: 15.0, flickerSpeed: 7.4, flickerSeed: 36.7 },
    // Вентиляционная — industrial tubes
    { ...cellToWorld(ex(49.0), -4.0), y: 6.1, kind: 'fluorescent', color: 0xe2d6a4, intensity: 9.6, distance: 15.8, flickerSpeed: 7.9, flickerSeed: 37.1 },
    { ...cellToWorld(ex(54.5), -4.0), y: 6.1, kind: 'fluorescent', color: 0xdcd09e, intensity: 9.0, distance: 15.5, flickerSpeed: 6.8, flickerSeed: 37.6 },
    // Литейный пролёт — deep orange furnace glow + overhead tubes
    { ...cellToWorld(ex(65.0), 6.2), y: 4.2, kind: 'furnace', color: 0xee6e2c, intensity: 14.0, distance: 17.8, flickerSpeed: 3.1, flickerSeed: 38.1 },
    { ...cellToWorld(ex(61.5), 4.2), y: 6.2, kind: 'fluorescent', color: 0xe4d094, intensity: 8.6, distance: 15.2, flickerSpeed: 8.4, flickerSeed: 38.6 },
    { ...cellToWorld(ex(69.5), 8.6), y: 6.2, kind: 'fluorescent', color: 0xe0cc8e, intensity: 8.4, distance: 15.0, flickerSpeed: 9.2, flickerSeed: 39.0 },
    // Инструментальная — steady shelving aisle tubes
    { ...cellToWorld(ex(63.0), 17.0), y: 5.9, kind: 'fluorescent', color: 0xead8a0, intensity: 9.6, distance: 15.8, flickerSpeed: 5.2, flickerSeed: 39.4 },
    { ...cellToWorld(ex(68.2), 17.0), y: 5.9, kind: 'fluorescent', color: 0xe4d298, intensity: 9.0, distance: 15.4, flickerSpeed: 6.9, flickerSeed: 39.9 },
  );

  steamVents.push(
    { ...cellToWorld(ex(35.5), 11.4), y: 3.6, dirX: 0, dirY: -0.2, dirZ: 1 },
    { ...cellToWorld(ex(45.0), 2.6), y: 3.1, dirX: 0, dirY: -0.25, dirZ: 1 },
    { ...cellToWorld(ex(55.4), 17.5), y: 2.8, dirX: -1, dirY: -0.1, dirZ: 0 },
    { ...cellToWorld(ex(53.5), 23.6), y: 3.2, dirX: -0.3, dirY: -0.2, dirZ: 1 },
  );

  sparkBoxes.push(
    { x: ex(50.5) * CELL_SIZE, z: 1.5 * CELL_SIZE + 0.14, y: 2.2, rotY: 0 },
    { x: ex(56.5) * CELL_SIZE - 0.14, z: 19.5 * CELL_SIZE, y: 2.1, rotY: -Math.PI / 2 },
    { x: ex(45.0) * CELL_SIZE, z: 31.5 * CELL_SIZE - 0.14, y: 2.1, rotY: Math.PI },
  );

  // Puzzle Wing interactive 4-valve COUPLED hydraulic manifold (scale 1..5 АТМ, target [4, 5, 2, 3]).
  // Asymmetric invertible coupling over Z/5Z (det = 2 mod 5, guaranteed unique solution from [1,1,1,1]):
  //   V1 -> I +1, II +1, IV +1 | V2 -> II +1, III +1 | V3 -> I +1, III +1, IV +1 | V4 -> II +1, IV +1
  // Unique click solution from [1,1,1,1]: V1×1, V2×4, V3×2, V4×4 (11 clicks total).
  const puzzleValves: PuzzleValveDef[] = [
    { id: 'valve_1', label: 'Вентиль I', ...cellToWorld(ex(32.3), 12.1), rotY: 0, value: 1, target: 4, couplesTo: [0, 1, 3] },
    { id: 'valve_2', label: 'Вентиль II', ...cellToWorld(ex(34.1), 12.1), rotY: 0, value: 1, target: 5, couplesTo: [1, 2] },
    { id: 'valve_3', label: 'Вентиль III', ...cellToWorld(ex(35.9), 12.1), rotY: 0, value: 1, target: 2, couplesTo: [0, 2, 3] },
    { id: 'valve_4', label: 'Вентиль IV', ...cellToWorld(ex(37.7), 12.1), rotY: 0, value: 1, target: 3, couplesTo: [1, 3] },
  ];
  // Pure linear system over Z/R with UNIQUE solution (I=4, II=5, III=2, IV=3):
  //   I + II = 9 | II − IV = 2 | I + III = 6 | III + IV = 5
  const puzzleClues: PuzzleClueDef[] = [
    {
      id: 'clue_1',
      label: 'Табличка A (система)',
      valveRoman: 'I+II',
      value: 4,
      formula: 'I + II = 9 АТМ',
      x: ex(30.5) * CELL_SIZE + 0.24,
      z: 13.0 * CELL_SIZE,
      rotY: Math.PI / 2,
      found: false,
    },
    {
      id: 'clue_2',
      label: 'Табличка B (система)',
      valveRoman: 'II−IV',
      value: 5,
      formula: 'II − IV = 2 АТМ',
      x: ex(33.0) * CELL_SIZE,
      z: 21.5 * CELL_SIZE - 0.24,
      rotY: Math.PI,
      found: false,
    },
    {
      id: 'clue_3',
      label: 'Табличка C (система)',
      valveRoman: 'I+III',
      value: 2,
      formula: 'I + III = 6 АТМ',
      x: ex(38.0) * CELL_SIZE,
      z: 21.5 * CELL_SIZE - 0.24,
      rotY: Math.PI,
      found: false,
    },
    {
      id: 'clue_4',
      label: 'Табличка D (система)',
      valveRoman: 'III+IV',
      value: 3,
      formula: 'III + IV = 5 АТМ',
      x: ex(40.5) * CELL_SIZE - 0.24,
      z: 20.0 * CELL_SIZE,
      rotY: -Math.PI / 2,
      found: false,
    },
  ];
  const puzzleReset = { ...cellToWorld(ex(31.2), 12.2), rotY: 0 };
  const puzzleConfirm = { ...cellToWorld(ex(38.9), 13.7), rotY: -Math.PI / 2 };
  const puzzleGear = { ...cellToWorld(ex(39.4), 12.2), collected: false };
  const puzzleMechanism = cellToWorld(ex(39.8), 18.0);
  // Secret Sector-0 switch tucked in SE corner of Узел КИПиА (clear of clue_3 at 37.8,21.5 and clue_4 at 40.5,20.2)
  const secretSwitch = {
    x: ex(39.4) * CELL_SIZE,
    z: 21.5 * CELL_SIZE - 0.36,
    rotY: Math.PI,
    activated: false,
  };
  const secretDisk = { ...cellToWorld(ex(35.5), 28.8), collected: false };

  // 3 East Wing Thermal Breakers / Relays that must be reset BEFORE collecting press parts!
  const relays: WorkshopRelayDef[] = [
    {
      id: 'relay_fitters',
      code: 'Р-С',
      label: 'Тепловое реле Р-С (Слесарный цех)',
      zoneName: 'Слесарный цех',
      zone: 'fitters',
      x: ex(45.0) * CELL_SIZE,
      z: 1.5 * CELL_SIZE + 0.52,
      rotY: 0,
      active: false,
    },
    {
      id: 'relay_lathe',
      code: 'Р-Т',
      label: 'Тепловое реле Р-Т (Токарный цех)',
      zoneName: 'Токарный цех',
      zone: 'lathe',
      x: ex(51.0) * CELL_SIZE,
      z: 11.5 * CELL_SIZE + 0.52,
      rotY: 0,
      active: false,
    },
    {
      id: 'relay_press',
      code: 'Р-П',
      label: 'Тепловое реле Р-П (Прессовый зал)',
      zoneName: 'Прессово-термический зал',
      zone: 'press_hall',
      x: ex(51.0) * CELL_SIZE,
      z: 31.5 * CELL_SIZE - 0.52,
      rotY: Math.PI,
      active: false,
    },
  ];

  // Add 3 Trap Parts across the East Wing workshops for killing Monster Denis!
  const trapParts: TrapPartDef[] = [
    {
      id: 'part_capacitor',
      code: 'К-400',
      label: 'Конденсатор К-400 (Слесарный цех)',
      zoneName: 'Слесарный цех',
      zone: 'fitters',
      ...cellToWorld(ex(54.2), 4.0),
      rotY: -0.6,
      collected: false,
    },
    {
      id: 'part_electrode',
      code: 'В-Э',
      label: 'Вал-электрод (Токарный цех)',
      zoneName: 'Токарный цех',
      zone: 'lathe',
      ...cellToWorld(ex(53.8), 19.6),
      rotY: 0.35,
      collected: false,
    },
    {
      id: 'part_valve',
      code: 'КП-1',
      label: 'Клапан перегрузки (Прессовый зал)',
      zoneName: 'Прессово-термический зал',
      zone: 'press_hall',
      ...cellToWorld(ex(54.8), 24.4),
      rotY: -1.1,
      collected: false,
    },
  ];

  // Centerpiece HV Electro-Press «ЭП-13» & control console (clean unobstructed sightline!)
  const pressPos = cellToWorld(ex(50.0), 27.0);
  const pressConsolePos = cellToWorld(ex(45.2), 27.0);
  const descentTarget = cellToWorld(ex(59.4), 26.5);

  return {
    width: MAP_W,
    height: MAP_H,
    minCx: MAP_MIN_X,
    minCz: MAP_MIN_Z,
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
    descentTarget,
    descentZone: {
      minX: ex(57.6) * CELL_SIZE,
      maxX: ex(60.8) * CELL_SIZE,
      minZ: 25.0 * CELL_SIZE,
      maxZ: 28.4 * CELL_SIZE,
    },
    fuses,
    trapParts,
    relays,
    blastDoors,
    compartmentDoors,
    puzzleValves,
    puzzleClues,
    puzzleReset,
    puzzleConfirm,
    puzzleGear,
    puzzleMechanism,
    secretSwitch,
    secretDisk,
    press: { x: pressPos.x, z: pressPos.z, killRadius: 3.8 },
    pressConsole: { x: pressConsolePos.x, z: pressConsolePos.z, rotY: Math.PI / 2 },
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
      {
        id: 'tape_4',
        ...TAPE_TEMPLATES[3],
        zone: 'puzzle_wing',
        ...cellToWorld(ex(37.8), 19.5),
        rotY: -Math.PI * 0.75,
        played: false,
      },
      {
        id: 'tape_5',
        ...TAPE_TEMPLATES[4],
        zone: 'fitters',
        ...cellToWorld(ex(50.2), 4.2),
        rotY: 0.15,
        played: false,
      },
      {
        id: 'tape_6',
        ...TAPE_TEMPLATES[5],
        zone: 'press_hall',
        ...cellToWorld(ex(55.2), 26.5),
        rotY: -Math.PI / 2,
        played: false,
      },
    ],
    lockers,
    bolts: [
      // Южная проходная (near spawn generator & trench work edge)
      { id: 'bolt_gate_1', ...cellToWorld(12.9, 28.6), rotY: 0.4, zone: 'gate', collected: false, count: 2 },
      // Главный цех (near tool bays & stacked crates)
      { id: 'bolt_main_1', ...cellToWorld(12.2, 20.6), rotY: -0.35, zone: 'main_hall', collected: false, count: 2 },
      { id: 'bolt_main_2', ...cellToWorld(16.8, 13.9), rotY: 0.85, zone: 'main_hall', collected: false, count: 2 },
      { id: 'bolt_main_3', ...cellToWorld(17.1, 21.1), rotY: 1.4, zone: 'main_hall', collected: false, count: 1 },
      // Котельная (near steam manifold & boiler bench)
      { id: 'bolt_boiler_1', ...cellToWorld(3.0, 12.8), rotY: 0.5, zone: 'boiler', collected: false, count: 2 },
      { id: 'bolt_boiler_2', ...cellToWorld(4.8, 18.8), rotY: -0.7, zone: 'boiler', collected: false, count: 1 },
      // Насосная (near pump manifold)
      { id: 'bolt_pump_1', ...cellToWorld(5.2, 5.4), rotY: 0.25, zone: 'pump', collected: false, count: 2 },
      // Подстанция (near breaker & backup diesel bay)
      { id: 'bolt_sub_1', ...cellToWorld(13.6, 2.5), rotY: -0.4, zone: 'substation', collected: false, count: 2 },
      // Склад металла (beside shipping crates)
      { id: 'bolt_storage_1', ...cellToWorld(23.5, 5.9), rotY: 0.9, zone: 'storage', collected: false, count: 2 },
      // РМЦ (near repair benches & utility cabinet)
      { id: 'bolt_rmc_1', ...cellToWorld(26.4, 12.6), rotY: -0.55, zone: 'rmc', collected: false, count: 2 },
      // Узел КИПиА (near valves & safe crates)
      { id: 'bolt_puzzle_1', ...cellToWorld(ex(34.6), 19.6), rotY: 0.2, zone: 'puzzle_wing', collected: false, count: 2 },
      // Слесарный цех (near fitter benches & racks)
      { id: 'bolt_fitters_1', ...cellToWorld(ex(46.2), 7.6), rotY: 1.1, zone: 'fitters', collected: false, count: 2 },
      // Токарный цех (near lathes & tool cart)
      { id: 'bolt_lathe_1', ...cellToWorld(ex(48.8), 14.0), rotY: -0.3, zone: 'lathe', collected: false, count: 2 },
      // Прессово-термический зал (beside console & press crates for boss distraction)
      { id: 'bolt_press_1', ...cellToWorld(ex(49.2), 25.0), rotY: 0.65, zone: 'press_hall', collected: false, count: 2 },
      { id: 'bolt_press_2', ...cellToWorld(ex(53.4), 28.9), rotY: -0.9, zone: 'press_hall', collected: false, count: 2 },
      // Сектор-0 · Архив (bonus stash)
      { id: 'bolt_secret_1', ...cellToWorld(ex(36.9), 27.6), rotY: 0.3, zone: 'secret_archive', collected: false, count: 3 },
      // New West & East Wing bolt pickups
      { id: 'bolt_comp_1', ...cellToWorld(-6.0, 13.0), rotY: 0.4, zone: 'compressor', collected: false, count: 2 },
      { id: 'bolt_garage_1', ...cellToWorld(-4.6, 6.8), rotY: -0.5, zone: 'garage', collected: false, count: 2 },
      { id: 'bolt_otk_1', ...cellToWorld(-4.8, -6.2), rotY: 0.9, zone: 'otk_lab', collected: false, count: 2 },
      { id: 'bolt_canteen_1', ...cellToWorld(28.0, -3.5), rotY: 0.2, zone: 'canteen', collected: false, count: 1 },
      { id: 'bolt_foundry_1', ...cellToWorld(ex(61.5), 9.2), rotY: -0.8, zone: 'foundry', collected: false, count: 2 },
      { id: 'bolt_tool_1', ...cellToWorld(ex(64.8), 19.6), rotY: 0.5, zone: 'tool_crib', collected: false, count: 2 },
    ],
    notes,
    lights,
    steamVents,
    sparkBoxes,
    patrolPoints,
    eastPatrolPoints,
    pillars,
    propColliders,
    setBlastDoorsOpen,
    setBlastDoorOpen,
    setCompartmentDoorOpen,
    setExitGateOpen,
    getChaseForkSafeSide,
    setChaseForkSafeSide,
    isWallCell,
    isSolidWorld,
    resolveSolidOverlap,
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
