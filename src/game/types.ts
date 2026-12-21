export type GamePhase =
  | 'menu'
  | 'cutscene'
  | 'transform'
  | 'playing'
  | 'paused'
  | 'jumpscare'
  | 'caught'
  | 'escaped';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type DenisState = 'patrol' | 'investigate' | 'hunt' | 'search' | 'caught';

export type DenisForm = 'human' | 'monster';

export type ZoneId =
  | 'gate'
  | 'main_hall'
  | 'boiler'
  | 'rmc'
  | 'pump'
  | 'substation'
  | 'storage'
  | 'corridor';

export interface GameSettings {
  quality: GraphicsQuality;
  volume: number;
  sensitivity: number;
  voiceEnabled: boolean;
  subtitlesEnabled: boolean;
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
  code: 'К-1' | 'Р-2' | 'Н-3';
  label: string;
  zoneName: string;
  collected: boolean;
}

export interface BatteryDef extends WorldPropDef {
  collected: boolean;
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
  kind: 'denis' | 'fuse' | 'breaker' | 'exit' | 'tape';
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
  denisForm: DenisForm;
  denisVisible: boolean;
  powerRestored: boolean;
  fuses: Array<{ x: number; z: number; code: string; zoneName: string; collected: boolean }>;
  batteries: Array<{ x: number; z: number; collected: boolean }>;
  tapes: Array<{ x: number; z: number; played: boolean }>;
  lockers: Array<{ x: number; z: number }>;
  routeCells: GridPoint[];
  breakerX: number;
  breakerZ: number;
  gateX: number;
  gateZ: number;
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
  fusesCollected: number;
  fusesTotal: number;
  fuseCodes: Array<{ code: string; zoneName: string; collected: boolean }>;
  tapesPlayed: number;
  tapesTotal: number;
  bolts: number;
  boltsMax: number;
  powerRestored: boolean;
  gateOpen: boolean;
  denisForm: DenisForm;
  denisState: DenisState;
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
  mapExpanded: boolean;
  radarBlips: RadarBlip[];
  radarSweepAngle: number;
  mapData: MapSnapshot | null;
  waypoint: WaypointMarker | null;
  pointerLocked: boolean;
  objectiveText: string;
  shoutCooldown: number;
  jumpscareProgress: number;
  jumpscareFlash: number;
  isSoftwareGl: boolean;
}
