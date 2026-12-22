import type { DenisForm, EndingId, GameDifficulty } from './types';

export const STEAM_BARRIER_DURATION_SEC = 8.0;
export const STEAM_BARRIER_COOLDOWN_SEC = 20.0;
export const STEAM_BARRIER_LENGTH = 7.4;
export const STEAM_BARRIER_HALF_WIDTH = 2.6;

export const BREATH_EXHAUST_RECOVER_THRESHOLD = 32;

export const ALL_ENDING_IDS: readonly EndingId[] = [
  'gate_escape',
  'shaft_descent',
  'secret_sector0',
  'overload_heroic',
] as const;

export interface DoorToggleResult {
  open: boolean;
  slammed: boolean;
  noiseLevel: number;
  noiseRadius: number;
}

export function computeDoorToggle(
  currentlyOpen: boolean,
  isUrgentClose: boolean,
): DoorToggleResult {
  if (currentlyOpen) {
    if (isUrgentClose) {
      return { open: false, slammed: true, noiseLevel: 0.94, noiseRadius: 34 };
    }
    return { open: false, slammed: false, noiseLevel: 0.36, noiseRadius: 12 };
  }
  return { open: true, slammed: false, noiseLevel: 0.32, noiseRadius: 11 };
}

export interface DoorBreachStep {
  breached: boolean;
  nextProgress: number;
  poundCue: boolean;
}

export function advanceDenisDoorBreach(
  currentProgress: number,
  dt: number,
  form: DenisForm,
  difficulty: GameDifficulty,
  slammed: boolean,
): DoorBreachStep {
  const baseDuration = form === 'monster' ? 1.55 : 2.35;
  const diffScale = difficulty === 'easy' ? 1.32 : difficulty === 'nightmare' ? 0.78 : 1.0;
  const slamBonus = slammed ? 1.25 : 1.0;
  const totalSec = Math.max(0.9, baseDuration * diffScale * slamBonus);

  const prevBeat = Math.floor(currentProgress * 3);
  const nextProgress = Math.min(1, currentProgress + Math.max(0, dt) / totalSec);
  const nextBeat = Math.floor(nextProgress * 3);

  return {
    breached: nextProgress >= 1,
    nextProgress: nextProgress >= 1 ? 0 : nextProgress,
    poundCue: nextProgress < 1 && nextBeat > prevBeat,
  };
}

export function isPointInsideSteamBarrier(
  px: number,
  pz: number,
  originX: number,
  originZ: number,
  dirX: number,
  dirZ: number,
  length = STEAM_BARRIER_LENGTH,
  halfWidth = STEAM_BARRIER_HALF_WIDTH,
): boolean {
  const len = Math.hypot(dirX, dirZ);
  if (len < 1e-4) return false;
  const nx = dirX / len;
  const nz = dirZ / len;
  const relX = px - originX;
  const relZ = pz - originZ;
  const along = relX * nx + relZ * nz;
  const across = Math.abs(-relX * nz + relZ * nx);
  return along >= -0.4 && along <= length && across <= halfWidth;
}

export function recordLockerUse(
  counts: Record<string, number>,
  lockerId: string,
): Record<string, number> {
  return {
    ...counts,
    [lockerId]: (counts[lockerId] ?? 0) + 1,
  };
}

export function getLockerSuspicion(
  counts: Record<string, number>,
  lockerId: string,
): number {
  const c = counts[lockerId] ?? 0;
  if (c <= 0) return 0;
  if (c === 1) return 1;
  return Math.min(3, c);
}

export interface LockerCandidate {
  id: string;
  x: number;
  z: number;
  exitX: number;
  exitZ: number;
}

export function pickSuspiciousLocker<T extends LockerCandidate>(
  counts: Record<string, number>,
  lockers: readonly T[],
  originX: number,
  originZ: number,
  radius: number,
): T | null {
  let best: T | null = null;
  let bestScore = -Infinity;
  for (const l of lockers) {
    const dist = Math.hypot(l.x - originX, l.z - originZ);
    if (dist > radius) continue;
    const uses = counts[l.id] ?? 0;
    const score = uses * 6.5 + (radius - dist) * 0.45;
    if (score > bestScore) {
      bestScore = score;
      best = l;
    }
  }
  return best;
}

export interface BreathState {
  breathLeft: number;
  holdingBreath: boolean;
  exhausted: boolean;
}

export interface BreathStepResult extends BreathState {
  gasped: boolean;
  noiseLevel: number;
}

export function stepLockerBreath(
  state: BreathState,
  dt: number,
  wantHold: boolean,
  denisDist: number,
  difficulty: GameDifficulty,
): BreathStepResult {
  const safeDt = Math.max(0, dt);
  const panic = denisDist < 6.5;
  const diffDrain = difficulty === 'easy' ? 0.78 : difficulty === 'nightmare' ? 1.2 : 1.0;
  const drainRate = (panic ? 31 : 23) * diffDrain;
  const recoverRate = panic ? 17 : 23;

  let { breathLeft, exhausted } = state;
  let holdingBreath = false;
  let gasped = false;

  if (exhausted) {
    breathLeft = Math.min(100, breathLeft + recoverRate * safeDt);
    if (breathLeft >= BREATH_EXHAUST_RECOVER_THRESHOLD) {
      exhausted = false;
    }
  } else if (wantHold && breathLeft > 0) {
    holdingBreath = true;
    breathLeft = Math.max(0, breathLeft - drainRate * safeDt);
    if (breathLeft <= 0.01) {
      breathLeft = 0;
      holdingBreath = false;
      exhausted = true;
      gasped = true;
    }
  } else {
    breathLeft = Math.min(100, breathLeft + recoverRate * safeDt);
  }

  let noiseLevel = 0.02;
  if (gasped) noiseLevel = 0.92;
  else if (exhausted && denisDist < 12) noiseLevel = 0.68;
  else if (!holdingBreath && denisDist < 5.2) noiseLevel = 0.56;

  return { breathLeft, holdingBreath, exhausted, gasped, noiseLevel };
}

export interface FlashlightDetectionInput {
  flashlightOn: boolean;
  hasLos: boolean;
  distance: number;
  maxRange: number;
  playerLookX: number;
  playerLookZ: number;
  denisX: number;
  denisZ: number;
  playerX: number;
  playerZ: number;
  hiding: boolean;
}

export function isFlashlightBeamOnDenis(input: FlashlightDetectionInput): boolean {
  if (!input.flashlightOn || input.hiding || !input.hasLos) return false;
  if (input.distance > input.maxRange || input.distance < 0.2) return false;
  const toDX = (input.denisX - input.playerX) / input.distance;
  const toDZ = (input.denisZ - input.playerZ) / input.distance;
  const dot = input.playerLookX * toDX + input.playerLookZ * toDZ;
  const requiredDot = input.distance < 9 ? 0.72 : 0.86;
  return dot >= requiredDot;
}

export type SoundEventKind =
  | 'footstep'
  | 'bolt'
  | 'door_slam'
  | 'door_open'
  | 'steam'
  | 'tape'
  | 'gasp'
  | 'shout'
  | 'relay'
  | 'breaker';

export interface SoundEvent {
  x: number;
  z: number;
  intensity: number;
  kind: SoundEventKind;
  time: number;
}

const MAX_SOUND_QUEUE = 6;

export function pushSoundEvent(
  queue: readonly SoundEvent[],
  event: SoundEvent,
  nowSec: number,
  maxAgeSec = 18,
): SoundEvent[] {
  const fresh = queue.filter((e) => nowSec - e.time <= maxAgeSec);
  const merged = fresh.filter(
    (e) => !(e.kind === event.kind && Math.hypot(e.x - event.x, e.z - event.z) < 3.0),
  );
  merged.push(event);
  merged.sort((a, b) => scoreSoundEvent(b, nowSec) - scoreSoundEvent(a, nowSec));
  return merged.slice(0, MAX_SOUND_QUEUE);
}

export function scoreSoundEvent(event: SoundEvent, nowSec: number): number {
  const age = Math.max(0, nowSec - event.time);
  const kindBonus =
    event.kind === 'gasp' || event.kind === 'door_slam' || event.kind === 'shout'
      ? 0.28
      : event.kind === 'breaker' || event.kind === 'relay'
      ? 0.22
      : 0;
  return Math.max(0, event.intensity + kindBonus - age * 0.045);
}

export function pickTopSoundEvent(
  queue: readonly SoundEvent[],
  nowSec: number,
  maxAgeSec = 16,
): SoundEvent | null {
  let best: SoundEvent | null = null;
  let bestScore = 0.2;
  for (const e of queue) {
    if (nowSec - e.time > maxAgeSec) continue;
    const sc = scoreSoundEvent(e, nowSec);
    if (sc > bestScore) {
      bestScore = sc;
      best = e;
    }
  }
  return best;
}

export interface EscalationProfile {
  searchFanCount: number;
  lockerCheckChance: number;
  ripOpenUsesThreshold: number;
  flashlightReactRange: number;
  soundMemorySec: number;
}

export function getDenisEscalationProfile(
  form: DenisForm,
  bossPhase: 0 | 1 | 2,
  difficulty: GameDifficulty,
): EscalationProfile {
  const isMonster = form === 'monster';
  const diffScale = difficulty === 'easy' ? 0.8 : difficulty === 'nightmare' ? 1.18 : 1.0;
  return {
    searchFanCount: isMonster ? (bossPhase >= 1 ? 5 : 4) : 3,
    lockerCheckChance: isMonster ? (bossPhase >= 1 ? 0.82 : 0.65) : 0.4,
    ripOpenUsesThreshold: difficulty === 'nightmare' ? 2 : isMonster ? 2 : 3,
    flashlightReactRange: (isMonster ? 22 : 16) * diffScale,
    soundMemorySec: isMonster ? 22 : 15,
  };
}

export type EndingTrigger = 'gate' | 'shaft' | 'overload';

export function resolveEndingId(
  trigger: EndingTrigger,
  secretDiskCollected: boolean,
): EndingId {
  if (trigger === 'gate') return 'gate_escape';
  if (trigger === 'overload') return 'overload_heroic';
  return secretDiskCollected ? 'secret_sector0' : 'shaft_descent';
}

export function mergeUnlockedEndings(
  existing: readonly EndingId[],
  newlyUnlocked: EndingId,
): EndingId[] {
  const set = new Set<EndingId>(existing);
  set.add(newlyUnlocked);
  return ALL_ENDING_IDS.filter((id) => set.has(id));
}

export function parseUnlockedEndings(raw: string | null): EndingId[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const valid = new Set<string>(ALL_ENDING_IDS);
    return ALL_ENDING_IDS.filter((id) => arr.includes(id) && valid.has(id));
  } catch {
    return [];
  }
}
