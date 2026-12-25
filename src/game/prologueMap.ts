import type { NoteDef, ZoneId } from './types';

export const PROLOGUE_CELL_SIZE = 3.2;
export const PROLOGUE_WALL_HEIGHT = 4.6;
export const PROLOGUE_GRID_W = 24;
export const PROLOGUE_GRID_H = 22;

/**
 * Isolated world coordinates for the Prologue complex («Спуск-13 · Верхний вестибюль»).
 * Kept well above and away from the main factory grid (x: -56..408, y: 0..12, z: -40..132)
 * so rendering, culling, lighting, and collision never bleed between segments.
 */
export const PROLOGUE_ORIGIN = {
  x: -220,
  y: 64,
  z: -220,
} as const;

export interface PrologueDoorDef {
  id: 'mag_door' | 'elevator_door';
  label: string;
  cx: number;
  cz: number;
  widthCells: number;
  depthCells: number;
  axis: 'x' | 'z';
  open: boolean;
}

export interface ProloguePinClue {
  id: string;
  digitIndex: 0 | 1 | 2 | 3;
  digit: string;
  zone: ZoneId;
  zoneLabel: string;
  title: string;
  author: string;
  date: string;
  body: string;
  x: number;
  z: number;
  rotY: number;
  found: boolean;
}

export interface PrologueNoteItem extends NoteDef {
  id: string;
}

export interface PrologueBatteryItem {
  id: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface PrologueTapeItem {
  id: string;
  x: number;
  z: number;
  title: string;
  speaker: string;
  date: string;
  transcript: string;
  played: boolean;
}

export interface PrologueLightDef {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  kind: 'fluorescent' | 'sodium' | 'emergency' | 'crt' | 'stove' | 'elevator';
  flicker?: boolean;
  seed: number;
}

export interface ProloguePropPlacement {
  id: string;
  model:
    | 'barrel'
    | 'barrel_stove'
    | 'metal_toolbox'
    | 'trash_can'
    | 'trash_can_rust'
    | 'pipe_wrench'
    | 'portable_generator'
    | 'power_box'
    | 'wooden_crate'
    | 'cross_pein_hammer'
    | 'crowbar'
    | 'industrial_wall_lamp'
    | 'jerrycan'
    | 'jerrycan_green'
    | 'sledgehammer'
    | 'street_lamp'
    | 'tool_cart'
    | 'utility_box_1'
    | 'utility_box_2'
    | 'concrete_road_barrier'
    | 'crt_monitor'
    | 'fire_alarm'
    | 'security_camera'
    | 'worn_metal_rack';
  x: number;
  y?: number;
  z: number;
  rotY: number;
  scale?: number;
  collidable?: boolean;
  colliderHalfX?: number;
  colliderHalfZ?: number;
  /** Attach vertically on top of another prop's actual GLTF Box3 max.y */
  mountOnParentId?: string;
  /** Push a center-pivoted wall prop outward along its rotY normal by half-depth so back hugs wall */
  wallFlush?: boolean;
  /** Lay small tools flat on the floor/surface before grounding */
  layFlat?: boolean;
}

export interface PrologueAabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PrologueMapData {
  width: number;
  height: number;
  cellSize: number;
  origin: { x: number; y: number; z: number };
  walls: Uint8Array;
  zones: ZoneId[];
  pinCode: string;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  elevatorCenter: { x: number; z: number };
  elevatorCabinZone: { minX: number; maxX: number; minZ: number; maxZ: number };
  keypad: { x: number; z: number; rotY: number };
  elevatorLever: { x: number; z: number };
  generator: { x: number; z: number; rotY: number };
  fuelCan: { x: number; z: number; collected: boolean };
  flashlightPickup: { x: number; z: number; collected: boolean };
  radarPickup: { x: number; z: number; collected: boolean };
  clues: ProloguePinClue[];
  notes: PrologueNoteItem[];
  batteries: PrologueBatteryItem[];
  tapes: PrologueTapeItem[];
  doors: PrologueDoorDef[];
  lights: PrologueLightDef[];
  props: ProloguePropPlacement[];
  propColliders: PrologueAabb[];
  cellToWorld: (cx: number, cz: number) => { x: number; z: number };
  worldToCell: (x: number, z: number) => { cx: number; cz: number };
  isWallCell: (cx: number, cz: number) => boolean;
  isSolidWorld: (x: number, z: number, radius?: number) => boolean;
  resolveSolidOverlap: (x: number, z: number, radius?: number) => { x: number; z: number };
  getZoneAt: (x: number, z: number) => ZoneId;
  setDoorOpen: (id: PrologueDoorDef['id'], open: boolean) => void;
  findCellPath: (
    startCx: number,
    startCz: number,
    goalCx: number,
    goalCz: number,
    ignoreDoorIds?: PrologueDoorDef['id'][],
  ) => Array<{ cx: number; cz: number }>;
  resetDynamicState: (newPin?: string) => void;
}

const TRIVIAL_PINS = new Set([
  '0000',
  '1111',
  '2222',
  '3333',
  '4444',
  '5555',
  '6666',
  '7777',
  '8888',
  '9999',
  '1234',
  '4321',
  '1984',
  '2007',
  '1313',
  '0317',
]);

export function generateShiftPin(rng: () => number = Math.random): string {
  for (let attempt = 0; attempt < 32; attempt++) {
    const a = Math.floor(rng() * 9) + 1; // 1..9 so first digit reads cleanly
    const b = Math.floor(rng() * 10);
    const c = Math.floor(rng() * 10);
    const d = Math.floor(rng() * 10);
    const code = `${a}${b}${c}${d}`;
    const distinct = new Set(code.split('')).size;
    if (distinct >= 3 && !TRIVIAL_PINS.has(code)) {
      return code;
    }
  }
  return '4729';
}

function buildClueText(index: 0 | 1 | 2 | 3, digit: string): {
  title: string;
  author: string;
  date: string;
  body: string;
} {
  if (index === 0) {
    return {
      title: 'Журнал дежурного Петровича (1/4)',
      author: 'Охранник Петрович',
      date: '23.10.2007 · 22:40',
      body:
        `Код запуска грузового лифта №13 снова сменили перед ночной проверкой.\n\n` +
        `Чтобы не забыть на обходе, раскидал цифры по объекту. ПЕРВАЯ ЦИФРА: [ ${digit} ]\n\n` +
        `Приписка карандашом: «В 02:35 за оградой снова кто-то стучал трубой по решётке. В камеру попал только капюшон. Если пойдёшь вниз — проверь генератор в щитовой слева от лифта.»`,
    };
  }
  if (index === 1) {
    return {
      title: 'Приказ по режиму №13/07 (2/4)',
      author: 'Архив · Отдел режима',
      date: '24.10.2007 · 00:15',
      body:
        `СЛУЖЕБНАЯ ВЫПИСКА (ДСП)\n\n` +
        `В связи с ночным обесточиванием пульт «КП-13» переведён на резервный бензогенератор. ` +
        `После восстановления питания ввести четырёхзначный шифр смены.\n\n` +
        `ВТОРАЯ ЦИФРА ШИФРА: [ ${digit} ]\n\n` +
        `Примечание архивариуса: «Из шахты второй час тянет гарью и озоном. Тросы гудят, будто снизу кто-то специально их раскачивает.»`,
    };
  }
  if (index === 2) {
    return {
      title: 'Бирка на силовом кабеле (3/4)',
      author: 'Электрик Серёга',
      date: '24.10.2007 · 01:08',
      body:
        `Кабель линии «ГЕН-13 → КП-13» проверен, обрывов нет.\n\n` +
        `Бачок генератора почти сухой — канистра АИ-92 стоит в мастерской прямо на севере. Как заведёшь, щёлкнет магнитный замок в Диспетчерской лифта.\n\n` +
        `На обороте маркером выведена ТРЕТЬЯ ЦИФРА: [ ${digit} ]`,
    };
  }
  return {
    title: 'Памятка оператора лифта (4/4)',
    author: 'Оператор Корнилов',
    date: '24.10.2007 · 02:50',
    body:
      `ПОСЛЕДНЯЯ ЧАСТЬ КОДА «КП-13»\n\n` +
      `ЧЕТВЁРТАЯ ЦИФРА: [ ${digit} ]\n\n` +
      `Жирно подчёркнуто красным:\n` +
      `«Не спускайся в Главный цех один! Внизу бродит этот больной, Денчик. Я слышал, как он пилил крепления решётки над шахтой — если трос поведёт, держись за поручни...»`,
  };
}

export function createPrologueMap(initialPin?: string): PrologueMapData {
  const walls = new Uint8Array(PROLOGUE_GRID_W * PROLOGUE_GRID_H);
  const zones: ZoneId[] = new Array(PROLOGUE_GRID_W * PROLOGUE_GRID_H).fill('corridor');
  walls.fill(1);

  const cellToWorld = (cx: number, cz: number) => ({
    x: PROLOGUE_ORIGIN.x + (cx + 0.5) * PROLOGUE_CELL_SIZE,
    z: PROLOGUE_ORIGIN.z + (cz + 0.5) * PROLOGUE_CELL_SIZE,
  });

  const worldToCell = (x: number, z: number) => ({
    cx: Math.floor((x - PROLOGUE_ORIGIN.x) / PROLOGUE_CELL_SIZE),
    cz: Math.floor((z - PROLOGUE_ORIGIN.z) / PROLOGUE_CELL_SIZE),
  });

  const idx = (cx: number, cz: number) => cz * PROLOGUE_GRID_W + cx;

  const carve = (x0: number, z0: number, x1: number, z1: number, zone: ZoneId) => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (x > 0 && x < PROLOGUE_GRID_W - 1 && z > 0 && z < PROLOGUE_GRID_H - 1) {
          walls[idx(x, z)] = 0;
          zones[idx(x, z)] = zone;
        }
      }
    }
  };

  // --- 1. СЛУЖЕБНЫЙ ВХОД / ТАМБУР (South Entry Vestibule) ---
  carve(10, 17, 13, 20, 'prologue_vestibule');

  // --- 2. ЦЕНТРАЛЬНЫЙ ВЕСТИБЮЛЬ (Main Lobby facing Freight Elevator №13) ---
  carve(8, 11, 15, 16, 'prologue_lobby');

  // --- 3. КАБИНА ГРУЗОВОГО ЛИФТА №13 (North alcove behind sliding steel doors) ---
  carve(11, 8, 12, 10, 'prologue_elevator');

  // --- 4. КПП И КОМНАТА ОХРАНЫ (Southeast) ---
  carve(17, 15, 21, 19, 'prologue_guard');
  carve(15, 16, 17, 16, 'corridor'); // Lobby -> Guard room
  carve(13, 18, 17, 18, 'corridor'); // Vestibule -> Guard room loop

  // --- 5. АРХИВ СМЕНЫ (Northeast) ---
  carve(17, 5, 21, 12, 'prologue_archive');
  carve(15, 12, 17, 12, 'corridor'); // Lobby -> Archive
  carve(19, 12, 19, 15, 'corridor'); // Guard room <-> Archive vertical hallway

  // --- 6. ЭЛЕКТРОЩИТОВАЯ И ГЕНЕРАТОРНАЯ (West) ---
  carve(2, 11, 6, 17, 'prologue_generator');
  carve(6, 13, 8, 14, 'corridor'); // Lobby <-> Generator room
  carve(6, 16, 8, 16, 'corridor'); // Extra stealthy south return link

  // --- 7. КЛАДОВАЯ И МАСТЕРСКАЯ (Northwest — holds Fuel Canister!) ---
  carve(2, 4, 6, 9, 'prologue_workshop');
  carve(4, 9, 5, 11, 'corridor'); // Generator room <-> Workshop

  // --- 8. СЕВЕРНАЯ ГАЛЕРЕЯ (connects Workshop <-> Dispatch <-> Archive) ---
  carve(6, 5, 17, 6, 'corridor');

  // --- 9. ДИСПЕТЧЕРСКАЯ ЛИФТА (North-central room sealed by solid wall at z=4 + Magnetic Lock Door) ---
  carve(9, 1, 14, 3, 'prologue_dispatch');
  carve(11, 4, 12, 4, 'corridor'); // Magnetic door doorway (cx=11..12, cz=4)

  // --- Doors ---
  const doors: PrologueDoorDef[] = [
    {
      id: 'elevator_door',
      label: 'Грузовой лифт №13',
      cx: 11.5,
      cz: 10.45,
      widthCells: 2.0,
      depthCells: 0.25,
      axis: 'z',
      open: false,
    },
    {
      id: 'mag_door',
      label: 'Диспетчерская лифта',
      cx: 11.5,
      cz: 4.0,
      widthCells: 2.0,
      depthCells: 0.28,
      axis: 'z',
      open: false,
    },
  ];

  // Key interactive positions
  const spawn = cellToWorld(11.5, 18.8);
  const elevCenter = cellToWorld(11.5, 9.0);
  const elevMin = cellToWorld(10.6, 8.0);
  const elevMax = cellToWorld(12.4, 10.1);
  const keypadPos = cellToWorld(13.25, 10.5);
  const elevLeverPos = cellToWorld(12.25, 9.1);
  const genPos = cellToWorld(3.4, 13.8);
  const fuelPos = cellToWorld(3.4, 5.2);
  const flashlightPos = cellToWorld(12.2, 18.0);
  const radarPos = cellToWorld(19.4, 16.0);

  // Pin & 4 scattered clues
  let pinCode = initialPin && /^\d{4}$/.test(initialPin) ? initialPin : generateShiftPin();

  const clueLocations: Array<{
    digitIndex: 0 | 1 | 2 | 3;
    zone: ZoneId;
    zoneLabel: string;
    cx: number;
    cz: number;
    rotY: number;
  }> = [
    { digitIndex: 0, zone: 'prologue_guard', zoneLabel: 'КПП охраны', cx: 19.6, cz: 17.6, rotY: -Math.PI * 0.7 },
    { digitIndex: 1, zone: 'prologue_archive', zoneLabel: 'Архив смены', cx: 19.8, cz: 6.2, rotY: -Math.PI * 0.5 },
    { digitIndex: 2, zone: 'prologue_generator', zoneLabel: 'Электрощитовая', cx: 5.5, cz: 11.8, rotY: 0.2 },
    { digitIndex: 3, zone: 'prologue_dispatch', zoneLabel: 'Диспетчерская лифта', cx: 11.6, cz: 2.0, rotY: 0.0 },
  ];

  const makeClues = (pin: string): ProloguePinClue[] =>
    clueLocations.map((loc) => {
      const w = cellToWorld(loc.cx, loc.cz);
      const digit = pin[loc.digitIndex];
      const txt = buildClueText(loc.digitIndex, digit);
      return {
        id: `prologue_clue_${loc.digitIndex + 1}`,
        digitIndex: loc.digitIndex,
        digit,
        zone: loc.zone,
        zoneLabel: loc.zoneLabel,
        title: txt.title,
        author: txt.author,
        date: txt.date,
        body: txt.body,
        x: w.x,
        z: w.z,
        rotY: loc.rotY,
        found: false,
      };
    });

  const clues: ProloguePinClue[] = makeClues(pinCode);

  const notes: PrologueNoteItem[] = [
    {
      id: 'prologue_note_entry',
      zone: 'prologue_vestibule',
      ...cellToWorld(10.6, 17.6),
      rotY: 0.25,
      title: 'Наряд на ночную смену',
      author: 'Диспетчер смены',
      date: '24.10.2007 · 03:00',
      body:
        'Саня, добро пожаловать на верхний спуск «Завода №13».\n\n' +
        'Главный вход перекрыт — спускайся в цех на грузовом лифте №13. Замок «КП-13» рядом с дверями сейчас обесточен: пройди по силовому кабелю на запад в Электрощитовую и запусти генератор.\n\n' +
        '4 цифры кода лифта разбросаны в журналах: КПП охраны (восток), Архив (северо-восток), Электрощитовая (запад) и Диспетчерская лифта (север).',
      read: false,
    },
    {
      id: 'prologue_note_workshop',
      zone: 'prologue_workshop',
      ...cellToWorld(5.8, 7.6),
      rotY: -0.4,
      title: 'Записка слесаря Витька',
      author: 'Слесарь Витёк',
      date: '23.10.2007 · 19:22',
      body:
        'Канистру АИ-92 задвинул к дальнему стеллажу у северной стены. Генератор жрёт как трактор, но одного бака хватит запустить лифт и снять магнитный замок в Диспетчерской.\n\n' +
        'А вообще — к чёрту эту шахту. Третий вечер подряд снизу доносится скрежет, будто кто-то колотит по дверям ломом.',
      read: false,
    },
  ];

  const batteries: PrologueBatteryItem[] = [
    { id: 'prologue_bat_guard', ...cellToWorld(18.0, 18.6), collected: false },
    { id: 'prologue_bat_workshop', ...cellToWorld(5.5, 4.7), collected: false },
    { id: 'prologue_bat_archive', ...cellToWorld(17.7, 9.6), collected: false },
  ];

  const tapes: PrologueTapeItem[] = [
    {
      id: 'prologue_tape_archive',
      ...cellToWorld(17.8, 5.6),
      title: 'Кассета «Спуск-13» — Пост охраны',
      speaker: 'Охранник Петрович',
      date: '24.10.2007 · 02:14',
      transcript:
        '«Если кто придёт на ночную — не лезьте сразу в шахту... Денчик проскочил мимо КПП полчаса назад с обрезком трубы. Сказал, что "подготовил встречу" в Главном цеху. Я запер вход и ухожу. Код от лифта разнесён по постам...»',
      played: false,
    },
  ];

  // Atmospheric warm/cool lighting layout
  const pLight = (
    cx: number,
    cz: number,
    y: number,
    color: number,
    intensity: number,
    distance: number,
    kind: PrologueLightDef['kind'],
    flicker: boolean,
    seed: number,
  ): PrologueLightDef => {
    const w = cellToWorld(cx, cz);
    return { x: w.x, y, z: w.z, color, intensity, distance, kind, flicker, seed };
  };

  const ceilY = PROLOGUE_WALL_HEIGHT - 0.14;
  const lights: PrologueLightDef[] = [
    // Primary room lighting (bright, high-contrast Soviet industrial palette — clearly readable!)
    pLight(11.5, 19.1, ceilY, 0xffb35c, 34, 22, 'stove', true, 1.1),
    pLight(11.5, 18.6, ceilY, 0xd8d2c4, 22, 20, 'fluorescent', false, 1.7),
    pLight(11.5, 14.2, ceilY, 0xc8e0da, 34, 28, 'fluorescent', true, 2.3),
    pLight(11.5, 11.4, ceilY, 0xffbe68, 36, 24, 'sodium', false, 3.7),
    pLight(11.5, 9.0, 3.72, 0xff9b3a, 24, 16, 'elevator', true, 4.9),
    pLight(19.2, 17.2, ceilY, 0x92ebb8, 28, 22, 'crt', false, 5.2),
    pLight(19.2, 8.2, ceilY, 0xb8d4ea, 30, 26, 'fluorescent', true, 6.4),
    pLight(4.0, 14.0, ceilY, 0xff8a5c, 32, 24, 'emergency', true, 7.8),
    pLight(4.2, 6.4, ceilY, 0xe8c888, 28, 22, 'sodium', false, 8.1),
    pLight(11.5, 5.5, ceilY, 0xb8cde0, 24, 22, 'fluorescent', true, 9.2),
    pLight(11.5, 2.2, ceilY, 0x8ae8c8, 30, 22, 'crt', false, 10.5),
    // Corridor fill fixtures so no passage drops into pitch black
    pLight(16.0, 16.0, ceilY, 0xffc278, 18, 16, 'sodium', false, 11.1),
    pLight(15.5, 18.0, ceilY, 0xc2d8cc, 16, 15, 'fluorescent', false, 11.4),
    pLight(16.0, 12.0, ceilY, 0xbcd4e6, 18, 16, 'fluorescent', false, 11.7),
    pLight(19.0, 13.5, ceilY, 0xa8c8dc, 16, 16, 'fluorescent', false, 12.1),
    pLight(7.0, 13.5, ceilY, 0xff9868, 18, 16, 'emergency', false, 12.4),
    pLight(4.5, 10.0, ceilY, 0xe8c27a, 16, 15, 'sodium', false, 12.7),
    pLight(7.8, 5.5, ceilY, 0xb6cde0, 16, 16, 'fluorescent', false, 13.1),
    pLight(15.2, 5.5, ceilY, 0xb6cde0, 16, 16, 'fluorescent', false, 13.4),
  ];

  // Rich GLTF props using assets already in the repository!
  const propAt = (
    id: string,
    model: ProloguePropPlacement['model'],
    cx: number,
    cz: number,
    rotY = 0,
    opts?: Partial<Omit<ProloguePropPlacement, 'id' | 'model' | 'x' | 'z' | 'rotY'>>,
  ): ProloguePropPlacement => {
    const w = cellToWorld(cx, cz);
    return { id, model, x: w.x, z: w.z, rotY, ...opts };
  };

  // Note: room inner wall faces sit at carved boundary ±0.5 in cell coords:
  //   Vestibule (10..13, 17..20): W=9.5, E=13.5, S=20.5
  //   Lobby     (8..15, 11..16):  W=7.5, E=15.5, N=10.5
  //   Guard     (17..21, 15..19): E=21.5, S=19.5
  //   Archive   (17..21, 5..12):  W=16.5, E=21.5, N=4.5
  //   Generator (2..6, 11..17):   W=1.5, N=10.5, S=17.5
  //   Workshop  (2..6, 4..9):     W=1.5, N=3.5
  //   Dispatch  (9..14, 1..3):    W=8.5, E=14.5, N=0.5
  const props: ProloguePropPlacement[] = [
    // Vestibule — warm burning barrel stove, road barrier, trash can, crate, wall sconces bolted flush to real walls!
    propAt('p_stove', 'barrel_stove', 10.2, 19.3, 0.35, { scale: 1.0, collidable: true, colliderHalfX: 0.45, colliderHalfZ: 0.45 }),
    propAt('p_v_barrier', 'concrete_road_barrier', 12.6, 19.8, 0.12, { scale: 0.72, collidable: true, colliderHalfX: 0.85, colliderHalfZ: 0.32 }),
    propAt('p_v_trash', 'trash_can_rust', 13.0, 17.5, -0.5, { scale: 0.9, collidable: true, colliderHalfX: 0.32, colliderHalfZ: 0.32 }),
    propAt('p_v_crate', 'wooden_crate', 10.3, 17.4, 0.1, { scale: 0.78, collidable: true, colliderHalfX: 0.42, colliderHalfZ: 0.42 }),
    propAt('p_v_lamp_w', 'industrial_wall_lamp', 9.5, 18.6, Math.PI * 0.5, { y: 2.75, scale: 1.35 }),
    propAt('p_v_lamp_e', 'industrial_wall_lamp', 13.5, 19.2, -Math.PI * 0.5, { y: 2.75, scale: 1.35 }),

    // Lobby — security camera, fire alarm, wall sconces bolted flush to real north/side walls!
    propAt('p_l_cam1', 'security_camera', 8.5, 10.5, 0.36, { y: 3.45, scale: 1.3 }),
    propAt('p_l_alarm', 'fire_alarm', 14.3, 10.5, 0, { y: 1.5, scale: 1.5 }),
    propAt('p_l_lamp_e', 'industrial_wall_lamp', 15.5, 14.2, -Math.PI * 0.5, { y: 2.95, scale: 1.35 }),
    propAt('p_l_lamp_w', 'industrial_wall_lamp', 7.5, 12.0, Math.PI * 0.5, { y: 2.95, scale: 1.35 }),
    propAt('p_l_rack1', 'worn_metal_rack', 8.1, 15.5, Math.PI * 0.5, { scale: 1.0, collidable: true, colliderHalfX: 0.42, colliderHalfZ: 0.95 }),
    propAt('p_l_crate1', 'wooden_crate', 14.8, 15.5, 0.2, { scale: 0.88, collidable: true, colliderHalfX: 0.45, colliderHalfZ: 0.45 }),
    propAt('p_l_barrel1', 'barrel', 9.0, 11.4, 0.2, { scale: 0.95, collidable: true, colliderHalfX: 0.36, colliderHalfZ: 0.36 }),
    propAt('p_l_barrel2', 'barrel', 9.5, 11.8, 1.4, { scale: 0.92, collidable: true, colliderHalfX: 0.35, colliderHalfZ: 0.35 }),
    propAt('p_l_cart', 'tool_cart', 14.6, 13.7, -Math.PI * 0.5, { scale: 0.95, collidable: true, colliderHalfX: 0.42, colliderHalfZ: 0.65 }),
    propAt('p_l_trash', 'trash_can', 14.9, 10.9, 0.2, { scale: 0.88, collidable: true, colliderHalfX: 0.3, colliderHalfZ: 0.3 }),

    // Guard Room — CRT monitor dynamically stacked on crate, power box & sconce bolted flush to east wall
    propAt('p_g_crate', 'wooden_crate', 20.6, 16.5, 0, { scale: 1.0, collidable: true, colliderHalfX: 0.5, colliderHalfZ: 0.5 }),
    propAt('p_g_crt', 'crt_monitor', 20.6, 16.5, -Math.PI * 0.5, { scale: 1.08, mountOnParentId: 'p_g_crate' }),
    propAt('p_g_pbox', 'power_box', 21.5, 18.2, -Math.PI * 0.5, { y: 1.35, scale: 1.05, wallFlush: true }),
    propAt('p_g_lamp', 'industrial_wall_lamp', 21.5, 16.5, -Math.PI * 0.5, { y: 2.9, scale: 1.35 }),
    propAt('p_g_tbox', 'metal_toolbox', 18.6, 15.6, 0.3, { scale: 1.0 }),
    propAt('p_g_trash', 'trash_can', 17.5, 19.0, 0.5, { scale: 0.9, collidable: true, colliderHalfX: 0.3, colliderHalfZ: 0.3 }),
    propAt('p_g_jcan', 'jerrycan_green', 20.7, 19.1, -0.8, { scale: 1.05 }),

    // Archive — shelving racks, CRT dynamically stacked on crate, barrels
    propAt('p_a_rack1', 'worn_metal_rack', 20.9, 7.6, -Math.PI * 0.5, { scale: 1.02, collidable: true, colliderHalfX: 0.44, colliderHalfZ: 1.05 }),
    propAt('p_a_rack2', 'worn_metal_rack', 20.9, 10.2, -Math.PI * 0.5, { scale: 1.02, collidable: true, colliderHalfX: 0.44, colliderHalfZ: 1.05 }),
    propAt('p_a_rack3', 'worn_metal_rack', 17.1, 7.8, Math.PI * 0.5, { scale: 1.02, collidable: true, colliderHalfX: 0.44, colliderHalfZ: 1.05 }),
    propAt('p_a_crate1', 'wooden_crate', 19.8, 5.2, 0.08, { scale: 0.9, collidable: true, colliderHalfX: 0.45, colliderHalfZ: 0.45 }),
    propAt('p_a_crt', 'crt_monitor', 19.8, 5.2, -0.35, { scale: 1.05, mountOnParentId: 'p_a_crate1' }),
    propAt('p_a_trash', 'trash_can_rust', 17.4, 11.4, 0.9, { scale: 0.92, collidable: true, colliderHalfX: 0.32, colliderHalfZ: 0.32 }),
    propAt('p_a_bar', 'barrel', 20.7, 5.3, 0.5, { scale: 0.95, collidable: true, colliderHalfX: 0.36, colliderHalfZ: 0.36 }),

    // Generator Room — hero portable_generator, wall-flush power box/lamp/alarm, flat grounded pipe wrench
    propAt('p_gen_hero', 'portable_generator', 3.4, 13.8, Math.PI * 0.5, { scale: 1.32, collidable: true, colliderHalfX: 0.72, colliderHalfZ: 0.52 }),
    propAt('p_gen_pbox', 'power_box', 1.5, 12.6, Math.PI * 0.5, { y: 1.35, scale: 1.1, wallFlush: true }),
    propAt('p_gen_lamp', 'industrial_wall_lamp', 1.5, 15.8, Math.PI * 0.5, { y: 2.95, scale: 1.35 }),
    propAt('p_gen_ubox1', 'utility_box_1', 2.05, 16.0, Math.PI * 0.5, { scale: 1.0, collidable: true, colliderHalfX: 0.42, colliderHalfZ: 0.6 }),
    propAt('p_gen_ubox2', 'utility_box_2', 5.8, 17.0, Math.PI, { scale: 1.0, collidable: true, colliderHalfX: 0.6, colliderHalfZ: 0.42 }),
    propAt('p_gen_wrench', 'pipe_wrench', 4.3, 14.4, 0.9, { scale: 1.15, layFlat: true }),
    propAt('p_gen_bar1', 'barrel', 2.2, 11.2, 0.1, { scale: 0.96, collidable: true, colliderHalfX: 0.36, colliderHalfZ: 0.36 }),
    propAt('p_gen_bar2', 'barrel', 2.2, 17.0, 2.2, { scale: 0.95, collidable: true, colliderHalfX: 0.36, colliderHalfZ: 0.36 }),
    propAt('p_gen_alarm', 'fire_alarm', 6.0, 10.5, 0, { y: 1.5, scale: 1.5 }),

    // Workshop — tool cart, flat grounded tools, hammer seated on cart top!
    propAt('p_w_rack1', 'worn_metal_rack', 2.1, 6.6, Math.PI * 0.5, { scale: 1.02, collidable: true, colliderHalfX: 0.44, colliderHalfZ: 1.05 }),
    propAt('p_w_cart', 'tool_cart', 6.0, 6.6, -Math.PI * 0.5, { scale: 1.0, collidable: true, colliderHalfX: 0.42, colliderHalfZ: 0.65 }),
    propAt('p_w_tbox', 'metal_toolbox', 2.8, 4.4, 0.4, { scale: 1.1 }),
    propAt('p_w_crow', 'crowbar', 4.8, 4.5, -0.5, { scale: 1.2, layFlat: true }),
    propAt('p_w_sledge', 'sledgehammer', 5.8, 8.6, 0.9, { scale: 1.12, layFlat: true }),
    propAt('p_w_hammer', 'cross_pein_hammer', 6.0, 6.6, 0.3, { scale: 1.2, layFlat: true, mountOnParentId: 'p_w_cart' }),
    propAt('p_w_crate1', 'wooden_crate', 2.4, 8.5, 0.25, { scale: 0.9, collidable: true, colliderHalfX: 0.46, colliderHalfZ: 0.46 }),
    propAt('p_w_jcan_bg', 'jerrycan_green', 2.5, 4.8, 1.1, { scale: 1.0 }),

    // Upper Dispatch Room — twin crates with CRTs seated dynamically on top, camera & alarm bolted flush to east wall
    propAt('p_d_crate1', 'wooden_crate', 10.2, 1.3, 0, { scale: 0.98, collidable: true, colliderHalfX: 0.48, colliderHalfZ: 0.48 }),
    propAt('p_d_crt1', 'crt_monitor', 10.2, 1.3, 0.15, { scale: 1.08, mountOnParentId: 'p_d_crate1' }),
    propAt('p_d_crate2', 'wooden_crate', 13.0, 1.3, 0, { scale: 0.98, collidable: true, colliderHalfX: 0.48, colliderHalfZ: 0.48 }),
    propAt('p_d_crt2', 'crt_monitor', 13.0, 1.3, -0.2, { scale: 1.08, mountOnParentId: 'p_d_crate2' }),
    propAt('p_d_ubox', 'utility_box_1', 9.0, 2.9, Math.PI * 0.5, { scale: 0.95, collidable: true, colliderHalfX: 0.4, colliderHalfZ: 0.55 }),
    propAt('p_d_cam', 'security_camera', 14.5, 2.8, -Math.PI * 0.5 - 0.35, { y: 3.35, scale: 1.3 }),
    propAt('p_d_alarm', 'fire_alarm', 14.5, 1.3, -Math.PI * 0.5, { y: 1.5, scale: 1.5 }),

    // Extra wall-mounted sconces & grounded storytelling props across Archive, Workshop, Lobby & North Gallery
    propAt('p_a_lamp_e', 'industrial_wall_lamp', 21.5, 9.0, -Math.PI * 0.5, { y: 2.95, scale: 1.35 }),
    propAt('p_a_lamp_n', 'industrial_wall_lamp', 18.8, 4.5, 0, { y: 2.95, scale: 1.35 }),
    propAt('p_w_lamp_w', 'industrial_wall_lamp', 1.5, 5.6, Math.PI * 0.5, { y: 2.95, scale: 1.35 }),
    propAt('p_w_lamp_n', 'industrial_wall_lamp', 4.6, 3.5, 0, { y: 2.95, scale: 1.35 }),
    propAt('p_ng_lamp_w', 'industrial_wall_lamp', 9.0, 4.5, 0, { y: 2.95, scale: 1.3 }),
    propAt('p_ng_lamp_e', 'industrial_wall_lamp', 14.0, 4.5, 0, { y: 2.95, scale: 1.3 }),
    propAt('p_l_barrier', 'concrete_road_barrier', 10.0, 15.8, 0.14, { scale: 0.68, collidable: true, colliderHalfX: 0.78, colliderHalfZ: 0.32 }),
    propAt('p_l_jcan', 'jerrycan_green', 14.9, 15.0, -0.5, { scale: 1.0 }),
    propAt('p_w_bar', 'barrel', 2.2, 4.3, 0.7, { scale: 0.94, collidable: true, colliderHalfX: 0.36, colliderHalfZ: 0.36 }),
    propAt('p_d_lamp_w', 'industrial_wall_lamp', 8.5, 2.0, Math.PI * 0.5, { y: 2.95, scale: 1.3 }),
  ];

  // Build static prop AABB colliders
  const propColliders: PrologueAabb[] = [];
  for (const p of props) {
    if (!p.collidable) continue;
    const hx = p.colliderHalfX ?? 0.45;
    const hz = p.colliderHalfZ ?? 0.45;
    propColliders.push({
      minX: p.x - hx,
      maxX: p.x + hx,
      minZ: p.z - hz,
      maxZ: p.z + hz,
    });
  }

  const getDoorAabb = (d: PrologueDoorDef): PrologueAabb => {
    const c = cellToWorld(d.cx - 0.5, d.cz - 0.5); // align fractional center
    const hw = (d.widthCells * PROLOGUE_CELL_SIZE) / 2;
    const hd = (d.depthCells * PROLOGUE_CELL_SIZE) / 2;
    // Slight adjust because cellToWorld adds +0.5
    const cxWorld = PROLOGUE_ORIGIN.x + (d.cx + 0.5) * PROLOGUE_CELL_SIZE;
    const czWorld = PROLOGUE_ORIGIN.z + (d.cz + 0.5) * PROLOGUE_CELL_SIZE;
    void c;
    return {
      minX: cxWorld - (d.axis === 'z' ? hw : hd),
      maxX: cxWorld + (d.axis === 'z' ? hw : hd),
      minZ: czWorld - (d.axis === 'z' ? hd : hw),
      maxZ: czWorld + (d.axis === 'z' ? hd : hw),
    };
  };

  const isWallCell = (cx: number, cz: number): boolean => {
    if (cx < 0 || cz < 0 || cx >= PROLOGUE_GRID_W || cz >= PROLOGUE_GRID_H) return true;
    return walls[idx(cx, cz)] === 1;
  };

  const isSolidWorld = (x: number, z: number, radius = 0.5): boolean => {
    // Check wall grid neighborhood
    const minCx = Math.floor((x - radius - PROLOGUE_ORIGIN.x) / PROLOGUE_CELL_SIZE);
    const maxCx = Math.floor((x + radius - PROLOGUE_ORIGIN.x) / PROLOGUE_CELL_SIZE);
    const minCz = Math.floor((z - radius - PROLOGUE_ORIGIN.z) / PROLOGUE_CELL_SIZE);
    const maxCz = Math.floor((z + radius - PROLOGUE_ORIGIN.z) / PROLOGUE_CELL_SIZE);
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        if (!isWallCell(cx, cz)) continue;
        const bx0 = PROLOGUE_ORIGIN.x + cx * PROLOGUE_CELL_SIZE;
        const bx1 = bx0 + PROLOGUE_CELL_SIZE;
        const bz0 = PROLOGUE_ORIGIN.z + cz * PROLOGUE_CELL_SIZE;
        const bz1 = bz0 + PROLOGUE_CELL_SIZE;
        const closestX = Math.max(bx0, Math.min(x, bx1));
        const closestZ = Math.max(bz0, Math.min(z, bz1));
        const dx = x - closestX;
        const dz = z - closestZ;
        if (dx * dx + dz * dz < radius * radius) return true;
      }
    }
    // Check closed doors
    for (const d of doors) {
      if (d.open) continue;
      const b = getDoorAabb(d);
      const closestX = Math.max(b.minX, Math.min(x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    // Check collidable props
    for (const p of propColliders) {
      const closestX = Math.max(p.minX, Math.min(x, p.maxX));
      const closestZ = Math.max(p.minZ, Math.min(z, p.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  };

  const resolveSolidOverlap = (x: number, z: number, radius = 0.5): { x: number; z: number } => {
    let rx = x;
    let rz = z;
    for (let iter = 0; iter < 3; iter++) {
      const pushBox = (b: PrologueAabb) => {
        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq >= radius * radius) return;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const pen = radius - dist;
          rx += (dx / dist) * pen;
          rz += (dz / dist) * pen;
        } else {
          // Inside box: push along shallowest axis
          const dl = Math.abs(rx - b.minX);
          const dr = Math.abs(b.maxX - rx);
          const dt = Math.abs(rz - b.minZ);
          const db = Math.abs(b.maxZ - rz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) rx = b.minX - radius;
          else if (m === dr) rx = b.maxX + radius;
          else if (m === dt) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      };

      const minCx = Math.floor((rx - radius - PROLOGUE_ORIGIN.x) / PROLOGUE_CELL_SIZE);
      const maxCx = Math.floor((rx + radius - PROLOGUE_ORIGIN.x) / PROLOGUE_CELL_SIZE);
      const minCz = Math.floor((rz - radius - PROLOGUE_ORIGIN.z) / PROLOGUE_CELL_SIZE);
      const maxCz = Math.floor((rz + radius - PROLOGUE_ORIGIN.z) / PROLOGUE_CELL_SIZE);
      for (let cz = minCz; cz <= maxCz; cz++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          if (!isWallCell(cx, cz)) continue;
          const bx0 = PROLOGUE_ORIGIN.x + cx * PROLOGUE_CELL_SIZE;
          const bz0 = PROLOGUE_ORIGIN.z + cz * PROLOGUE_CELL_SIZE;
          pushBox({
            minX: bx0,
            maxX: bx0 + PROLOGUE_CELL_SIZE,
            minZ: bz0,
            maxZ: bz0 + PROLOGUE_CELL_SIZE,
          });
        }
      }
      for (const d of doors) {
        if (!d.open) pushBox(getDoorAabb(d));
      }
      for (const p of propColliders) {
        pushBox(p);
      }
    }
    return { x: rx, z: rz };
  };

  const getZoneAt = (x: number, z: number): ZoneId => {
    const c = worldToCell(x, z);
    if (c.cx < 0 || c.cz < 0 || c.cx >= PROLOGUE_GRID_W || c.cz >= PROLOGUE_GRID_H) {
      return 'prologue_vestibule';
    }
    return zones[idx(c.cx, c.cz)];
  };

  const setDoorOpen = (id: PrologueDoorDef['id'], open: boolean) => {
    const d = doors.find((item) => item.id === id);
    if (d) d.open = open;
  };

  const findCellPath = (
    startCx: number,
    startCz: number,
    goalCx: number,
    goalCz: number,
    ignoreDoorIds: PrologueDoorDef['id'][] = [],
  ): Array<{ cx: number; cz: number }> => {
    const sx = Math.floor(startCx);
    const sz = Math.floor(startCz);
    const gx = Math.floor(goalCx);
    const gz = Math.floor(goalCz);
    if (isWallCell(sx, sz) || isWallCell(gx, gz)) return [];

    const isBlockedByDoor = (cx: number, cz: number) => {
      const w = cellToWorld(cx, cz);
      for (const d of doors) {
        if (d.open || ignoreDoorIds.includes(d.id)) continue;
        const b = getDoorAabb(d);
        if (w.x >= b.minX - 0.1 && w.x <= b.maxX + 0.1 && w.z >= b.minZ - 0.1 && w.z <= b.maxZ + 0.1) {
          return true;
        }
      }
      return false;
    };

    const key = (cx: number, cz: number) => `${cx},${cz}`;
    const q: Array<{ cx: number; cz: number }> = [{ cx: sx, cz: sz }];
    const visited = new Set<string>([key(sx, sz)]);
    const parent = new Map<string, string>();
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (q.length > 0) {
      const cur = q.shift()!;
      if (cur.cx === gx && cur.cz === gz) {
        const out: Array<{ cx: number; cz: number }> = [];
        let k: string | undefined = key(gx, gz);
        while (k) {
          const [px, pz] = k.split(',').map(Number);
          out.push({ cx: px, cz: pz });
          k = parent.get(k);
        }
        return out.reverse();
      }
      for (const [dx, dz] of dirs) {
        const nx = cur.cx + dx;
        const nz = cur.cz + dz;
        const nk = key(nx, nz);
        if (visited.has(nk) || isWallCell(nx, nz)) continue;
        // Prevent crossing directly across closed door plane
        const a = cellToWorld(cur.cx, cur.cz);
        const b = cellToWorld(nx, nz);
        const midX = (a.x + b.x) / 2;
        const midZ = (a.z + b.z) / 2;
        let blockedEdge = false;
        for (const d of doors) {
          if (d.open || ignoreDoorIds.includes(d.id)) continue;
          const bb = getDoorAabb(d);
          if (midX >= bb.minX - 0.35 && midX <= bb.maxX + 0.35 && midZ >= bb.minZ - 0.35 && midZ <= bb.maxZ + 0.35) {
            blockedEdge = true;
            break;
          }
        }
        if (blockedEdge || isBlockedByDoor(nx, nz)) continue;
        visited.add(nk);
        parent.set(nk, key(cur.cx, cur.cz));
        q.push({ cx: nx, cz: nz });
      }
    }
    return [];
  };

  const resetDynamicState = (newPin?: string) => {
    pinCode = newPin && /^\d{4}$/.test(newPin) ? newPin : generateShiftPin();
    data.pinCode = pinCode;
    const rebuilt = makeClues(pinCode);
    for (let i = 0; i < clues.length; i++) {
      clues[i] = rebuilt[i];
    }
    data.fuelCan.collected = false;
    data.flashlightPickup.collected = false;
    data.radarPickup.collected = false;
    notes.forEach((n) => {
      n.read = false;
    });
    batteries.forEach((b) => {
      b.collected = false;
    });
    tapes.forEach((t) => {
      t.played = false;
    });
    doors.forEach((d) => {
      d.open = false;
    });
  };

  const data: PrologueMapData = {
    width: PROLOGUE_GRID_W,
    height: PROLOGUE_GRID_H,
    cellSize: PROLOGUE_CELL_SIZE,
    origin: { ...PROLOGUE_ORIGIN },
    walls,
    zones,
    pinCode,
    spawnX: spawn.x,
    spawnZ: spawn.z,
    spawnYaw: 0, // facing North toward the Lobby & Freight Elevator №13
    elevatorCenter: elevCenter,
    elevatorCabinZone: {
      minX: elevMin.x - 0.25,
      maxX: elevMax.x + 0.25,
      minZ: elevMin.z - 0.25,
      maxZ: elevMax.z + 0.25,
    },
    keypad: { x: keypadPos.x, z: keypadPos.z, rotY: 0 },
    elevatorLever: { x: elevLeverPos.x, z: elevLeverPos.z },
    generator: { x: genPos.x, z: genPos.z, rotY: Math.PI * 0.5 },
    fuelCan: { x: fuelPos.x, z: fuelPos.z, collected: false },
    flashlightPickup: { x: flashlightPos.x, z: flashlightPos.z, collected: false },
    radarPickup: { x: radarPos.x, z: radarPos.z, collected: false },
    clues,
    notes,
    batteries,
    tapes,
    doors,
    lights,
    props,
    propColliders,
    cellToWorld,
    worldToCell,
    isWallCell,
    isSolidWorld,
    resolveSolidOverlap,
    getZoneAt,
    setDoorOpen,
    findCellPath,
    resetDynamicState,
  };

  return data;
}
