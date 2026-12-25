import { createHabitTracker, type PlayerHabitTracker } from './denisAi';
import type { CheckpointStage, DenisForm, DenisState } from './types';

export interface MainSavePayload {
  v: 2;
  savedAt: number;
  checkpointStage: CheckpointStage;
  elapsedSeconds: number;
  playerX?: number;
  playerZ?: number;
  yaw?: number;
  pitch?: number;
  crouching?: boolean;
  flashlightOn?: boolean;
  mapDownloaded: boolean;
  powerRestored: boolean;
  transformTriggered: boolean;
  blastDoorsOpen: boolean;
  chaseDone: boolean;
  puzzleEntered: boolean;
  puzzleSolved: boolean;
  puzzleGearCollected: boolean;
  eastUnlocked: boolean;
  secretDoorOpen: boolean;
  secretDiskCollected: boolean;
  bossPhase: 0 | 1 | 2;
  trapArmed: boolean;
  denisForm: DenisForm;
  denisState?: DenisState;
  denisX?: number;
  denisZ?: number;
  denisYaw?: number;
  denisSuspicion?: number;
  battery: number;
  bolts: number;
  fusesCollected: string[];
  batteriesCollected: string[];
  boltsCollected: string[];
  tapesPlayed: string[];
  readNoteIds: string[];
  cluesFound: string[];
  valveValues: Array<{ id: string; value: number }>;
  relaysActive: string[];
  trapPartsCollected: string[];
  usedLockerCounts: Record<string, number>;
  denisHabits: PlayerHabitTracker;
  closedCompartmentDoors: string[];
  denisKilled: boolean;
  gateOpen: boolean;
}

export interface PrologueSavePayload {
  v: 2;
  savedAt: number;
  elapsedSeconds: number;
  playerX?: number;
  playerZ?: number;
  yaw?: number;
  pitch?: number;
  crouching?: boolean;
  flashlightOn?: boolean;
  battery: number;
  hasFlashlight: boolean;
  mapDownloaded: boolean;
  fuelCollected: boolean;
  generatorStarted: boolean;
  elevatorUnlocked: boolean;
  cluesFound: string[];
  notesRead: string[];
  batteriesCollected: string[];
  tapesPlayed: string[];
}

export function sanitizeFiniteNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeOptionalFinite(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && item.length > 0 && item.length <= 128 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeLockerCounts(value: unknown): Record<string, number> {
  const clean: Record<string, number> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return clean;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      clean[k] = Math.min(999, Math.floor(v));
    }
  }
  return clean;
}

export function sanitizeHabits(value: unknown): PlayerHabitTracker {
  const base = createHabitTracker();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const raw = value as Record<string, unknown>;
  return {
    lockerHides: sanitizeFiniteNumber(raw.lockerHides, 0, 20, base.lockerHides),
    sprints: sanitizeFiniteNumber(raw.sprints, 0, 25, base.sprints),
    flashlightSpots: sanitizeFiniteNumber(raw.flashlightSpots, 0, 20, base.flashlightSpots),
    doorSlams: sanitizeFiniteNumber(raw.doorSlams, 0, 15, base.doorSlams),
    steamBlasts: sanitizeFiniteNumber(raw.steamBlasts, 0, 12, base.steamBlasts),
    boltThrows: sanitizeFiniteNumber(raw.boltThrows, 0, 25, base.boltThrows),
    lastBoltTime: sanitizeFiniteNumber(raw.lastBoltTime, -999, 1e9, base.lastBoltTime),
    recentBoltCount: sanitizeFiniteNumber(raw.recentBoltCount, 0, 6, base.recentBoltCount),
  };
}

function normalizeCheckpointStage(rawStage: unknown): CheckpointStage {
  if (rawStage === 'boss_phase2' || rawStage === 'east') return 'east';
  if (rawStage === 'puzzle') return 'puzzle';
  return 'west';
}

function normalizeDenisState(raw: unknown): DenisState | undefined {
  if (
    raw === 'patrol' ||
    raw === 'investigate' ||
    raw === 'stalk' ||
    raw === 'vent' ||
    raw === 'hunt' ||
    raw === 'search'
  ) {
    return raw;
  }
  return undefined;
}

export function parseMainSave(rawJson: string | null | undefined): MainSavePayload | null {
  if (!rawJson) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const data = parsed as Record<string, unknown>;
  if (data.v !== 1 && data.v !== 2) return null;

  const rawValves = Array.isArray(data.valveValues) ? data.valveValues : [];
  const valveValues: Array<{ id: string; value: number }> = [];
  for (const v of rawValves) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const rec = v as Record<string, unknown>;
    if (
      typeof rec.id === 'string' &&
      typeof rec.value === 'number' &&
      Number.isFinite(rec.value) &&
      rec.value >= 1 &&
      rec.value <= 5
    ) {
      valveValues.push({ id: rec.id, value: Math.round(rec.value) });
    }
  }

  const transformTriggered = Boolean(data.transformTriggered);
  const puzzleEntered = Boolean(data.puzzleEntered);
  const eastUnlocked = Boolean(data.eastUnlocked);
  const denisKilled = Boolean(data.denisKilled);
  const rawBoss = data.bossPhase;
  const bossPhase: 0 | 1 | 2 = rawBoss === 2 ? 2 : rawBoss === 1 ? 1 : 0;

  return {
    v: 2,
    savedAt: sanitizeFiniteNumber(data.savedAt, 0, 9e15, 0),
    checkpointStage: normalizeCheckpointStage(data.checkpointStage),
    elapsedSeconds: sanitizeFiniteNumber(data.elapsedSeconds, 0, 1e6, 0),
    playerX: sanitizeOptionalFinite(data.playerX, -500, 500),
    playerZ: sanitizeOptionalFinite(data.playerZ, -500, 500),
    yaw: sanitizeOptionalFinite(data.yaw, -100, 100),
    pitch: sanitizeOptionalFinite(data.pitch, -Math.PI, Math.PI),
    crouching: typeof data.crouching === 'boolean' ? data.crouching : undefined,
    flashlightOn: typeof data.flashlightOn === 'boolean' ? data.flashlightOn : undefined,
    // Legacy v1 saves had map always available; default true on v1 so old players aren't locked out.
    mapDownloaded: typeof data.mapDownloaded === 'boolean' ? data.mapDownloaded : true,
    powerRestored: Boolean(data.powerRestored),
    transformTriggered,
    blastDoorsOpen: Boolean(data.blastDoorsOpen),
    chaseDone: Boolean(data.chaseDone || puzzleEntered),
    puzzleEntered,
    puzzleSolved: Boolean(data.puzzleSolved),
    puzzleGearCollected: Boolean(data.puzzleGearCollected),
    eastUnlocked,
    secretDoorOpen: Boolean(data.secretDoorOpen),
    secretDiskCollected: Boolean(data.secretDiskCollected),
    bossPhase,
    trapArmed: Boolean(data.trapArmed),
    denisForm:
      data.denisForm === 'monster' || transformTriggered || puzzleEntered || eastUnlocked
        ? 'monster'
        : 'human',
    denisState: normalizeDenisState(data.denisState),
    denisX: sanitizeOptionalFinite(data.denisX, -500, 500),
    denisZ: sanitizeOptionalFinite(data.denisZ, -500, 500),
    denisYaw: sanitizeOptionalFinite(data.denisYaw, -100, 100),
    denisSuspicion: sanitizeOptionalFinite(data.denisSuspicion, 0, 1),
    battery: sanitizeFiniteNumber(data.battery, 10, 100, 100),
    bolts: Math.round(sanitizeFiniteNumber(data.bolts, 0, 10, 3)),
    fusesCollected: sanitizeStringArray(data.fusesCollected),
    batteriesCollected: sanitizeStringArray(data.batteriesCollected),
    boltsCollected: sanitizeStringArray(data.boltsCollected),
    tapesPlayed: sanitizeStringArray(data.tapesPlayed),
    readNoteIds: sanitizeStringArray(data.readNoteIds),
    cluesFound: sanitizeStringArray(data.cluesFound),
    valveValues,
    relaysActive: sanitizeStringArray(data.relaysActive),
    trapPartsCollected: sanitizeStringArray(data.trapPartsCollected),
    usedLockerCounts: sanitizeLockerCounts(data.usedLockerCounts),
    denisHabits: sanitizeHabits(data.denisHabits),
    closedCompartmentDoors: sanitizeStringArray(data.closedCompartmentDoors),
    denisKilled,
    gateOpen: Boolean(data.gateOpen || denisKilled),
  };
}

export function parsePrologueSave(rawJson: string | null | undefined): PrologueSavePayload | null {
  if (!rawJson) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const data = parsed as Record<string, unknown>;
  if (data.v !== 1 && data.v !== 2) return null;

  return {
    v: 2,
    savedAt: sanitizeFiniteNumber(data.savedAt, 0, 9e15, 0),
    elapsedSeconds: sanitizeFiniteNumber(data.elapsedSeconds, 0, 1e6, 0),
    playerX: sanitizeOptionalFinite(data.playerX, -500, 500),
    playerZ: sanitizeOptionalFinite(data.playerZ, -500, 500),
    yaw: sanitizeOptionalFinite(data.yaw, -100, 100),
    pitch: sanitizeOptionalFinite(data.pitch, -Math.PI, Math.PI),
    crouching: typeof data.crouching === 'boolean' ? data.crouching : undefined,
    flashlightOn: typeof data.flashlightOn === 'boolean' ? data.flashlightOn : undefined,
    battery: sanitizeFiniteNumber(data.battery, 10, 100, 100),
    hasFlashlight: Boolean(data.hasFlashlight),
    mapDownloaded: Boolean(data.mapDownloaded),
    fuelCollected: Boolean(data.fuelCollected),
    generatorStarted: Boolean(data.generatorStarted),
    elevatorUnlocked: Boolean(data.elevatorUnlocked),
    cluesFound: sanitizeStringArray(data.cluesFound),
    notesRead: sanitizeStringArray(data.notesRead),
    batteriesCollected: sanitizeStringArray(data.batteriesCollected),
    tapesPlayed: sanitizeStringArray(data.tapesPlayed),
  };
}

export function resolvePreferredSave(
  mainRaw: string | null | undefined,
  prologueRaw: string | null | undefined,
): { kind: 'main'; data: MainSavePayload } | { kind: 'prologue'; data: PrologueSavePayload } | null {
  const main = parseMainSave(mainRaw);
  const prologue = parsePrologueSave(prologueRaw);
  if (main && prologue) {
    return prologue.savedAt > main.savedAt
      ? { kind: 'prologue', data: prologue }
      : { kind: 'main', data: main };
  }
  if (main) return { kind: 'main', data: main };
  if (prologue) return { kind: 'prologue', data: prologue };
  return null;
}
