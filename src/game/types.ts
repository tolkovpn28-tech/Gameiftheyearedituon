export type GamePhase =
  | 'menu'
  | 'prologue_cutscene'
  | 'prologue'
  | 'elevator_drop_cutscene'
  | 'transform'
  | 'chase'
  | 'boss_kill'
  | 'playing'
  | 'paused'
  | 'jumpscare'
  | 'descent_cutscene'
  | 'caught'
  | 'escaped';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type DenisState = 'patrol' | 'investigate' | 'stalk' | 'vent' | 'hunt' | 'search' | 'caught';

export type DenisForm = 'human' | 'monster';

export type CheckpointStage = 'west' | 'puzzle' | 'east';

export type EndingId = 'gate_escape' | 'shaft_descent' | 'secret_sector0' | 'overload_heroic';

export type ZoneId =
  | 'gate'
  | 'main_hall'
  | 'boiler'
  | 'rmc'
  | 'pump'
  | 'substation'
  | 'storage'
  | 'compressor'
  | 'garage'
  | 'otk_lab'
  | 'locker_room'
  | 'canteen'
  | 'dispatch'
  | 'lathe'
  | 'fitters'
  | 'foundry'
  | 'tool_crib'
  | 'vent_hall'
  | 'press_hall'
  | 'puzzle_wing'
  | 'secret_archive'
  | 'descent_tunnel'
  | 'prologue_vestibule'
  | 'prologue_lobby'
  | 'prologue_guard'
  | 'prologue_archive'
  | 'prologue_generator'
  | 'prologue_workshop'
  | 'prologue_dispatch'
  | 'prologue_elevator'
  | 'corridor';

export type GameDifficulty = 'easy' | 'normal' | 'nightmare';

export type CrouchMode = 'toggle' | 'hold';

export type SprintMode = 'hold' | 'toggle';

export type VisualStyle = 'clean' | 'bodycam' | 'retro_ps1';

export interface ChallengeModes {
  noRadar: boolean;
  ironman: boolean;
  speedrun: boolean;
}

export interface CctvCameraDef {
  id: string;
  label: string;
  zone: ZoneId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pitch: number;
}

export interface ChasePromptState {
  id: 'steam' | 'bolt' | 'shutter';
  label: string;
  progress: number;
  status: 'active' | 'hit' | 'miss';
}

export interface GameSettings {
  quality: GraphicsQuality;
  visualStyle: VisualStyle;
  volume: number;
  ambienceVolume: number;
  sensitivity: number;
  invertY: boolean;
  crouchMode: CrouchMode;
  sprintMode: SprintMode;
  dynamicFov: boolean;
  fov: number;
  brightness: number;
  renderScale: number;
  shadowsEnabled: boolean;
  bloomEnabled: boolean;
  filmGrain: number;
  vignette: number;
  fisheye: boolean;
  headBob: number;
  cameraShake: boolean;
  showFps: boolean;
  showCrosshair: boolean;
  showKeyHints: boolean;
  minimalHud: boolean;
  voiceEnabled: boolean;
  subtitlesEnabled: boolean;
  radarPingEnabled: boolean;
  heartbeatEnabled: boolean;
  vibrationEnabled: boolean;
  difficulty: GameDifficulty;
  challenges?: ChallengeModes;
}

export interface GridPoint {
  cx: number;
  cz: number;
}

export interface WorldPropDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  zone: ZoneId;
}

export interface LockerDef extends WorldPropDef {
  normalX: number;
  normalZ: number;
  exitX: number;
  exitZ: number;
}

export interface FuseDef extends WorldPropDef {
  code: 'К-1' | 'Р-2' | 'Н-3' | 'П-4' | 'Г-5' | 'Л-6';
  label: string;
  zoneName: string;
  collected: boolean;
}

export interface TrapPartDef extends WorldPropDef {
  code: 'В-Э' | 'К-400' | 'КП-1';
  label: string;
  zoneName: string;
  collected: boolean;
}

export interface WorkshopRelayDef extends WorldPropDef {
  code: 'Р-С' | 'Р-Т' | 'Р-П';
  label: string;
  zoneName: string;
  active: boolean;
}

export interface BlastDoorDef {
  id: string;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  open: boolean;
  /** Orientation of doorway: 'x' blocks movement along X (door slab runs along Z). */
  axis: 'x' | 'z';
}

export interface CompartmentDoorDef {
  id: string;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  open: boolean;
  /** Orientation of doorway: 'x' blocks movement along X (door slab runs along Z). */
  axis: 'x' | 'z';
  slammed: boolean;
  breachProgress: number;
}

export interface BatteryDef extends WorldPropDef {
  collected: boolean;
}

export interface BoltPickupDef extends WorldPropDef {
  collected: boolean;
  count: number;
}

export interface TapeDef extends WorldPropDef {
  title: string;
  speaker: string;
  date: string;
  transcript: string;
  played: boolean;
}

export interface NoteDef extends WorldPropDef {
  title: string;
  author: string;
  date: string;
  body: string;
  read: boolean;
}

export interface LightFixtureDef {
  x: number;
  y: number;
  z: number;
  kind: 'fluorescent' | 'emergency' | 'furnace' | 'substation' | 'gate' | 'moon_window';
  color: number;
  intensity: number;
  distance: number;
  flickerSpeed: number;
  flickerSeed: number;
  flicker?: boolean;
  rotY?: number;
}

export interface SteamVentDef {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

export interface SparkBoxDef {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface CutsceneFrame {
  shotIndex: number;
  caption: string;
  timecode: string;
  progress: number;
  fade?: number;
}

export interface RadarBlip {
  relX: number;
  relZ: number;
  strength: number;
  kind:
    | 'denis'
    | 'fuse'
    | 'breaker'
    | 'exit'
    | 'tape'
    | 'trap_part'
    | 'press_console'
    | 'kill_zone'
    | 'puzzle_valve'
    | 'puzzle_gear'
    | 'puzzle_mech'
    | 'relay'
    | 'code_plaque'
    | 'secret_switch'
    | 'secret_disk'
    | 'descent';
}

export interface WaypointMarker {
  screenX: number;
  screenY: number;
  visible: boolean;
  distance: number;
  label: string;
  color: string;
}

export interface MapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  denisX: number;
  denisZ: number;
  denisYaw: number;
  denisForm: DenisForm;
  denisState: DenisState;
  denisVisible: boolean;
  denisInVent?: boolean;
  denisKilled: boolean;
  denisTrail: Array<{ x: number; z: number }>;
  powerRestored: boolean;
  blastDoorsOpen: boolean;
  puzzleEntered: boolean;
  puzzleSolved: boolean;
  puzzleGearCollected: boolean;
  eastUnlocked: boolean;
  trapArmed: boolean;
  bossPhase: 0 | 1 | 2;
  fuses: Array<{ x: number; z: number; code: string; zoneName: string; collected: boolean }>;
  trapParts: Array<{ x: number; z: number; code: string; zoneName: string; collected: boolean }>;
  relays: Array<{ x: number; z: number; code: string; zoneName: string; active: boolean }>;
  batteries: Array<{ x: number; z: number; collected: boolean }>;
  tapes: Array<{ x: number; z: number; played: boolean }>;
  notes: Array<{ x: number; z: number; read: boolean }>;
  steamValves: Array<{ x: number; z: number; cooldown: number; dirX?: number; dirZ?: number; active?: boolean }>;
  puzzleValves: Array<{ x: number; z: number; value: number; couplesTo?: number[] }>;
  puzzleClues: Array<{ x: number; z: number; valveRoman: string; found: boolean; label?: string; formula?: string }>;
  puzzleGear: { x: number; z: number; collected: boolean };
  puzzleMech: { x: number; z: number };
  secretDoorOpen?: boolean;
  secretDiskCollected?: boolean;
  secretSwitch?: { x: number; z: number; activated: boolean };
  secretDisk?: { x: number; z: number; collected: boolean };
  lockers: Array<{ x: number; z: number }>;
  blastDoors: Array<{ x: number; z: number; width: number; depth: number; open: boolean; axis: 'x' | 'z' }>;
  compartmentDoors?: Array<{ x: number; z: number; width: number; depth: number; open: boolean; axis: 'x' | 'z' }>;
  cctvCameras?: CctvCameraDef[];
  cctvConsole?: { x: number; z: number };
  routeCells: GridPoint[];
  craneX: number;
  craneZ: number;
  breakerX: number;
  breakerZ: number;
  pressX: number;
  pressZ: number;
  pressConsoleX: number;
  pressConsoleZ: number;
  gateX: number;
  gateZ: number;
  descentX: number;
  descentZ: number;
  simTime: number;
}

export interface ActiveSubtitle {
  speaker: 'Денчик' | 'Монстр Денис' | 'Саня' | 'Кассета' | 'Завод';
  text: string;
  urgent?: boolean;
}

export interface GameHudState {
  phase: GamePhase;
  zoneName: string;
  zoneId: ZoneId;
  stamina: number;
  battery: number;
  flashlightOn: boolean;
  crouching: boolean;
  sprinting: boolean;
  hiding: boolean;
  holdingBreath: boolean;
  breathLeft: number;
  breathRequired: boolean;
  breathExhausted?: boolean;
  lockerSuspicion?: number;
  fusesCollected: number;
  fusesTotal: number;
  fuseCodes: Array<{ code: string; zoneName: string; collected: boolean }>;
  trapPartsCollected: number;
  trapPartsTotal: number;
  trapPartCodes: Array<{ code: string; zoneName: string; collected: boolean }>;
  blastDoorsOpen: boolean;
  puzzleEntered: boolean;
  puzzleSolved: boolean;
  puzzleGearCollected: boolean;
  eastUnlocked: boolean;
  secretDoorOpen?: boolean;
  secretDiskCollected?: boolean;
  secretEnding?: boolean;
  endingId?: EndingId;
  endingsUnlocked?: number;
  endingsTotal?: number;
  pressOverloadAvailable?: boolean;
  relaysActive: number;
  relaysTotal: number;
  relayCodes: Array<{ code: string; zoneName: string; active: boolean }>;
  cluesFound: number;
  cluesTotal: number;
  bossPhase: 0 | 1 | 2;
  checkpointAvailable: boolean;
  trapArmed: boolean;
  denisKilled: boolean;
  tapesPlayed: number;
  tapesTotal: number;
  bolts: number;
  boltsMax: number;
  powerRestored: boolean;
  gateOpen: boolean;
  denisForm: DenisForm;
  denisState: DenisState;
  denisInVent?: boolean;
  denisSuspicion?: number;
  denisAdaptationTier?: 0 | 1 | 2 | 3;
  denisDistance: number;
  dangerLevel: number;
  noiseLevel: number;
  elapsedSeconds: number;
  bestTimeSeconds: number | null;
  notesRead: number;
  notesTotal: number;
  activeNote: NoteDef | null;
  interactionPrompt: string | null;
  subtitle: ActiveSubtitle | null;
  cutscene: CutsceneFrame | null;
  radarMode: 'radar' | 'map';
  radarTargetMode?: 'all' | 'denis';
  mapExpanded: boolean;
  phoneOpen?: boolean;
  mapDownloaded?: boolean;
  radarBlips: RadarBlip[];
  radarSweepAngle: number;
  mapData: MapSnapshot | null;
  waypoint: WaypointMarker | null;
  pointerLocked: boolean;
  objectiveText: string;
  objectiveDistance: number | null;
  hasSave: boolean;
  shoutCooldown: number;
  jumpscareProgress: number;
  jumpscareFlash: number;
  jumpscareSlap: number;
  shiftBadges: Array<{ id: string; title: string; detail: string }>;
  difficulty: GameDifficulty;
  fps: number;
  lensFog: number;
  isSoftwareGl: boolean;
  devMode?: boolean;
  devNoclip?: boolean;
  devFullbright?: boolean;
  devCoords?: { x: number; y: number; z: number };
  devZones?: Array<{ id: ZoneId; label: string; x: number; z: number }>;
  cctvActive?: boolean;
  cctvCameraIndex?: number;
  cctvCameraLabel?: string;
  cctvCameraCount?: number;
  cctvDenisVisible?: boolean;
  cctvScareActive?: boolean;
  cctvCameras?: Array<{ id: string; label: string }>;
  chasePrompt?: ChasePromptState | null;
  readNoteIds?: string[];
  playedTapeIds?: string[];
  unlockedEndingIds?: EndingId[];
  speedrunBestSeconds?: number | null;
  challenges?: ChallengeModes;
  prologue?: PrologueHudState;
}

export interface PrologueHudState {
  pinDigitsFound: Array<string | null>;
  cluesFound: number;
  cluesTotal: number;
  fuelCollected: boolean;
  hasFlashlight: boolean;
  hasRadar: boolean;
  mapDownloaded?: boolean;
  generatorStarted: boolean;
  elevatorUnlocked: boolean;
  keypadOpen: boolean;
  keypadInput: string;
  keypadError: boolean;
  keypadSuccess: boolean;
  notesRead: number;
  notesTotal: number;
  tapesPlayed: number;
  tapesTotal: number;
  powerTip: string;
}
