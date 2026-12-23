import type { DenisForm, GameDifficulty } from './types';

export type DirectorMode = 'stalk_close' | 'vent_reposition' | 'retreat_cooldown';

export interface DenisDirectorState {
  mode: DirectorMode;
  /** 0..100 live tension gauge mirroring Alien: Isolation's Menace Gauge. */
  menace: number;
  /** Time spent in the current director mode (sec). */
  modeTimer: number;
  /** Minimum cooldown before Denis may enter ceiling vents again (sec). */
  ventCooldown: number;
  /** Time accumulated since Denis last had line of sight to the player (sec). */
  timeSinceLos: number;
  /** Time accumulated inside ceiling vents before dropping out (sec). */
  ventTimer: number;
  /** Scheduled target duration for the current vent travel leg (sec). */
  ventDuration: number;
  /** Active leash target radius (meters) Denis prefers to stay within. */
  leashRadius: number;
  /** Recent peak intensity timer for breather pacing. */
  highMenaceAccum: number;
}

export interface DirectorInput {
  dt: number;
  distToPlayer: number;
  hasLos: boolean;
  isHunting: boolean;
  isSearching: boolean;
  playerHiding: boolean;
  playerNoise: number;
  form: DenisForm;
  bossPhase: 0 | 1 | 2;
  difficulty: GameDifficulty;
  /** Prevent vent travel in scripted small encounters if false. */
  ventsAllowed: boolean;
  /** Deterministic roll in [0, 1) for testability. */
  roll?: number;
}

export interface DirectorStepResult {
  state: DenisDirectorState;
  enterVent: boolean;
  exitVent: boolean;
  modeChanged: boolean;
}

export function createDenisDirectorState(): DenisDirectorState {
  return {
    mode: 'stalk_close',
    menace: 18,
    modeTimer: 0,
    ventCooldown: 18,
    timeSinceLos: 0,
    ventTimer: 0,
    ventDuration: 0,
    leashRadius: 19,
    highMenaceAccum: 0,
  };
}

export function stepDenisDirector(
  prev: DenisDirectorState,
  input: DirectorInput,
): DirectorStepResult {
  const dt = Math.max(0, input.dt);
  const diffScale =
    input.difficulty === 'easy' ? 0.78 : input.difficulty === 'nightmare' ? 1.22 : 1.0;
  const monsterScale = input.form === 'monster' ? (input.bossPhase >= 1 ? 1.25 : 1.12) : 1.0;
  const roll = input.roll ?? 0.5;

  let {
    mode,
    menace,
    modeTimer,
    ventCooldown,
    timeSinceLos,
    ventTimer,
    ventDuration,
    leashRadius,
    highMenaceAccum,
  } = prev;

  modeTimer += dt;
  ventCooldown = Math.max(0, ventCooldown - dt);

  if (input.hasLos) {
    timeSinceLos = 0;
  } else {
    timeSinceLos += dt;
  }

  // Update Menace Gauge (Alien: Isolation style tension accumulation + relief decay)
  let menaceDelta = -3.8;
  if (input.isHunting) {
    menaceDelta = 18.5 * monsterScale;
  } else if (input.hasLos && input.distToPlayer < 24) {
    menaceDelta = 11.5 * (1 - input.distToPlayer / 28) * monsterScale;
  } else if (mode === 'vent_reposition') {
    menaceDelta = -1.6; // Dread holds steady during vent crawls
  } else if (input.distToPlayer < 12) {
    menaceDelta = (input.playerHiding ? 9.2 : 6.4) * (1 - input.distToPlayer / 16) * diffScale;
  } else if (input.distToPlayer < 22 && input.isSearching) {
    menaceDelta = 4.5 * diffScale;
  } else if (input.playerNoise > 0.6) {
    menaceDelta = 3.2;
  } else if (mode === 'retreat_cooldown') {
    menaceDelta = -8.5;
  }
  menace = Math.max(0, Math.min(100, menace + menaceDelta * dt));

  if (menace >= 76 && !input.isHunting) {
    highMenaceAccum += dt;
  } else {
    highMenaceAccum = Math.max(0, highMenaceAccum - dt * 0.5);
  }

  let enterVent = false;
  let exitVent = false;
  let modeChanged = false;

  // Dynamic mode transitions (Director AI pacing)
  if (mode === 'vent_reposition') {
    ventTimer += dt;
    leashRadius = 17;
    if (ventTimer >= ventDuration) {
      exitVent = true;
      mode = 'stalk_close';
      modeTimer = 0;
      ventTimer = 0;
      ventDuration = 0;
      // Shorter cooldown as escalation rises, never instant spam
      const baseCd = input.form === 'monster' ? 24 : 34;
      ventCooldown = Math.max(16, baseCd / diffScale);
      modeChanged = true;
    }
  } else if (mode === 'retreat_cooldown') {
    leashRadius = input.form === 'monster' ? 28 : 34;
    const minBreather = input.difficulty === 'nightmare' ? 7.5 : input.difficulty === 'easy' ? 14 : 10.5;
    if (
      input.isHunting ||
      input.playerNoise > 0.85 ||
      (modeTimer >= minBreather && menace <= 38) ||
      modeTimer >= minBreather + 9
    ) {
      mode = 'stalk_close';
      modeTimer = 0;
      leashRadius = input.form === 'monster' ? 15 : 19;
      modeChanged = true;
    }
  } else {
    // stalk_close
    const baseLeash = input.form === 'monster' ? 14.5 : 18.5;
    leashRadius = Math.max(11, baseLeash - Math.min(4, (menace - 30) * 0.06));

    // Give a tense breather after prolonged high-menace stalking once player loses LOS
    const breatherThreshold = input.difficulty === 'nightmare' ? 16 : 10.5;
    if (!input.isHunting && !input.hasLos && highMenaceAccum >= breatherThreshold && menace >= 70) {
      mode = 'retreat_cooldown';
      modeTimer = 0;
      highMenaceAccum = 0;
      leashRadius = 33;
      modeChanged = true;
    } else if (
      input.ventsAllowed &&
      !input.isHunting &&
      !input.hasLos &&
      ventCooldown <= 0 &&
      ((timeSinceLos >= 11 && input.distToPlayer > 28) ||
        (timeSinceLos >= 8 && input.playerHiding && menace >= 66 && roll < 0.45) ||
        (timeSinceLos >= 18 && input.distToPlayer > 16))
    ) {
      // Climb into ceiling ventilation ducts to silently reposition ahead of the player!
      mode = 'vent_reposition';
      modeTimer = 0;
      ventTimer = 0;
      ventDuration = 4.2 + roll * 3.0;
      enterVent = true;
      modeChanged = true;
    }
  }

  return {
    state: {
      mode,
      menace,
      modeTimer,
      ventCooldown,
      timeSinceLos,
      ventTimer,
      ventDuration,
      leashRadius,
      highMenaceAccum,
    },
    enterVent,
    exitVent,
    modeChanged,
  };
}

// ============================================================================
// Adaptive Habit Learning (Anti-Cheese Memory — learns how YOU survive!)
// ============================================================================

export type PlayerHabitKind =
  | 'locker_hide'
  | 'sprint'
  | 'flashlight_spot'
  | 'door_slam'
  | 'steam_blast'
  | 'bolt_throw';

export interface PlayerHabitTracker {
  lockerHides: number;
  sprints: number;
  flashlightSpots: number;
  doorSlams: number;
  steamBlasts: number;
  boltThrows: number;
  /** Timestamp (simTime) of recent bolt throws for skepticism decay. */
  lastBoltTime: number;
  recentBoltCount: number;
}

export interface AdaptationModifiers {
  visionRangeMult: number;
  hearingRangeMult: number;
  lockerCheckBonus: number;
  ripOpenThresholdDelta: number;
  steamStunMult: number;
  boltSkepticism: number; // 0..1 (higher = less fooled by decoys!)
  doorBreachSpeedMult: number;
  aggressionTier: 0 | 1 | 2 | 3;
}

export function createHabitTracker(): PlayerHabitTracker {
  return {
    lockerHides: 0,
    sprints: 0,
    flashlightSpots: 0,
    doorSlams: 0,
    steamBlasts: 0,
    boltThrows: 0,
    lastBoltTime: -999,
    recentBoltCount: 0,
  };
}

export function recordPlayerHabit(
  prev: PlayerHabitTracker,
  kind: PlayerHabitKind,
  nowSec = 0,
): PlayerHabitTracker {
  const next = { ...prev };
  switch (kind) {
    case 'locker_hide':
      next.lockerHides = Math.min(20, next.lockerHides + 1);
      break;
    case 'sprint':
      next.sprints = Math.min(25, next.sprints + 1);
      break;
    case 'flashlight_spot':
      next.flashlightSpots = Math.min(20, next.flashlightSpots + 1);
      break;
    case 'door_slam':
      next.doorSlams = Math.min(15, next.doorSlams + 1);
      break;
    case 'steam_blast':
      next.steamBlasts = Math.min(12, next.steamBlasts + 1);
      break;
    case 'bolt_throw':
      next.boltThrows = Math.min(25, next.boltThrows + 1);
      if (nowSec - prev.lastBoltTime <= 28) {
        next.recentBoltCount = Math.min(6, prev.recentBoltCount + 1);
      } else {
        next.recentBoltCount = 1;
      }
      next.lastBoltTime = nowSec;
      break;
  }
  return next;
}

export function getAdaptationModifiers(
  h: PlayerHabitTracker,
  nowSec = 0,
): AdaptationModifiers {
  const lockerLevel = Math.min(1, h.lockerHides / 5);
  const sprintLevel = Math.min(1, h.sprints / 8);
  const lightLevel = Math.min(1, h.flashlightSpots / 4);
  const doorLevel = Math.min(1, h.doorSlams / 4);
  const steamLevel = Math.min(1, h.steamBlasts / 4);

  const boltAge = nowSec - h.lastBoltTime;
  const activeBoltSpam = boltAge <= 32 ? Math.max(0, h.recentBoltCount - 1) : 0;
  const boltSkepticism = Math.min(
    1,
    activeBoltSpam * 0.34 + Math.max(0, h.boltThrows - 3) * 0.08,
  );

  const totalAdaptation =
    lockerLevel + sprintLevel + lightLevel + doorLevel + steamLevel + Math.min(1, h.boltThrows / 6);
  const aggressionTier: 0 | 1 | 2 | 3 =
    totalAdaptation >= 3.2 ? 3 : totalAdaptation >= 2.0 ? 2 : totalAdaptation >= 0.9 ? 1 : 0;

  return {
    visionRangeMult: 1 + lightLevel * 0.22,
    hearingRangeMult: 1 + sprintLevel * 0.24,
    lockerCheckBonus: lockerLevel * 0.35,
    ripOpenThresholdDelta: h.lockerHides >= 4 ? -1 : 0,
    steamStunMult: Math.max(0.48, 1 - steamLevel * 0.45),
    boltSkepticism,
    doorBreachSpeedMult: 1 + doorLevel * 0.28,
    aggressionTier,
  };
}

// ============================================================================
// Suspicion Meter (Fair Alien: Isolation "Pause-and-Stare" Telegraph!)
// ============================================================================

export interface SuspicionInput {
  current: number;
  dt: number;
  seesPlayer: boolean;
  distToPlayer: number;
  detectRange: number;
  viewDot: number;
  flashlightOn: boolean;
  crouching: boolean;
  hidingBreathingLoudly: boolean;
  isMonster: boolean;
  difficulty: GameDifficulty;
}

export interface SuspicionResult {
  suspicion: number;
  triggerStalk: boolean;
  triggerHunt: boolean;
}

export function stepSuspicionMeter(input: SuspicionInput): SuspicionResult {
  const dt = Math.max(0, input.dt);
  const diffScale =
    input.difficulty === 'easy' ? 0.72 : input.difficulty === 'nightmare' ? 1.28 : 1.0;

  if (input.hidingBreathingLoudly) {
    return {
      suspicion: 1,
      triggerStalk: false,
      triggerHunt: true,
    };
  }

  let s = input.current;
  if (input.seesPlayer) {
    const distFactor = Math.max(0.35, 1.35 - input.distToPlayer / Math.max(4, input.detectRange));
    const centerFactor = input.viewDot >= 0.84 ? 1.3 : input.viewDot >= 0.68 ? 1.0 : 0.72;
    const stealthMult =
      (input.flashlightOn ? 1.55 : 1.0) *
      (input.crouching ? 0.68 : 1.0) *
      (input.isMonster ? 1.25 : 1.0);

    // Point-blank standing exposure snaps straight into hunt — otherwise telegraph via stalk!
    if (input.distToPlayer < 6.4 && !input.crouching) {
      s = 1;
    } else if (input.distToPlayer < 4.4) {
      s = 1;
    } else {
      const rate = 0.82 * distFactor * centerFactor * stealthMult * diffScale;
      s = Math.min(1, s + rate * dt);
    }
  } else {
    s = Math.max(0, s - 0.34 * dt);
  }

  const triggerHunt = s >= 1;
  const triggerStalk = !triggerHunt && input.seesPlayer && s >= 0.32 && input.current < 0.32;

  return {
    suspicion: s,
    triggerStalk,
    triggerHunt,
  };
}

// ============================================================================
// Anti-Bait Bolt Target Selection (Stops endless decoy cheese!)
// ============================================================================

export function chooseBoltInvestigateTarget(
  boltX: number,
  boltZ: number,
  playerX: number,
  playerZ: number,
  boltSkepticism: number,
): { x: number; z: number; skeptical: boolean } {
  const clamped = Math.max(0, Math.min(1, boltSkepticism));
  if (clamped < 0.35) {
    return { x: boltX, z: boltZ, skeptical: false };
  }
  // Denis traces the throw arc back toward the thrower!
  const blend = Math.min(0.72, (clamped - 0.2) * 0.85);
  return {
    x: boltX + (playerX - boltX) * blend,
    z: boltZ + (playerZ - boltZ) * blend,
    skeptical: true,
  };
}

// ============================================================================
// Ambush Vent Exit Selection (Drops ahead & OUT OF SIGHT, never on top!)
// ============================================================================

export interface AmbushCandidate {
  x: number;
  z: number;
  hasLosToPlayer: boolean;
}

export function chooseAmbushDropPoint(
  candidates: readonly AmbushCandidate[],
  playerX: number,
  playerZ: number,
  playerLookX: number,
  playerLookZ: number,
  minDist = 13.5,
  maxDist = 24.5,
  roll = 0.5,
): AmbushCandidate | null {
  const lookLen = Math.hypot(playerLookX, playerLookZ);
  const lx = lookLen > 1e-4 ? playerLookX / lookLen : 0;
  const lz = lookLen > 1e-4 ? playerLookZ / lookLen : -1;

  const scored: Array<{ c: AmbushCandidate; score: number }> = [];
  for (const c of candidates) {
    const dx = c.x - playerX;
    const dz = c.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist || dist > maxDist) continue;
    // Never pop straight into the player's direct sightline!
    if (c.hasLosToPlayer) continue;

    const nx = dx / dist;
    const nz = dz / dist;
    const dot = lx * nx + lz * nz;
    // Prefer out-of-cone flanks & ahead-around-the-corner drops (never straight in center view)
    if (dot > 0.68 && dist < 18) continue;

    const idealDist = 17.5;
    const distScore = Math.abs(dist - idealDist) * 0.6;
    const flankBias = Math.abs(dot - 0.2) * 4.0;
    scored.push({ c, score: distScore + flankBias });
  }

  if (scored.length === 0) {
    // Relaxed fallback: any non-LOS point >= minDist
    for (const c of candidates) {
      const dist = Math.hypot(c.x - playerX, c.z - playerZ);
      if (dist >= minDist * 0.85 && !c.hasLosToPlayer) {
        scored.push({ c, score: Math.abs(dist - 19) });
      }
    }
  }
  if (scored.length === 0) return null;

  scored.sort((a, b) => a.score - b.score);
  const poolSize = Math.min(3, scored.length);
  const pick = Math.min(poolSize - 1, Math.floor(Math.max(0, Math.min(0.999, roll)) * poolSize));
  return scored[pick].c;
}

// ============================================================================
// Flank / Intercept Waypoint Scoring
// ============================================================================

export function scoreInterceptPoint(
  candX: number,
  candZ: number,
  denisX: number,
  denisZ: number,
  playerX: number,
  playerZ: number,
  playerVelX: number,
  playerVelZ: number,
  leashRadius: number,
): number {
  const leadX = playerX + playerVelX * 1.65;
  const leadZ = playerZ + playerVelZ * 1.65;
  const distToLead = Math.hypot(candX - leadX, candZ - leadZ);
  const distFromDenis = Math.hypot(candX - denisX, candZ - denisZ);
  const distFromPlayer = Math.hypot(candX - playerX, candZ - playerZ);

  // Stay menacingly near leashRadius without camping straight on top of player
  const leashPenalty = Math.abs(distFromPlayer - leashRadius) * 0.85;
  const travelCost = distFromDenis * 0.14;
  const interceptBonus = Math.min(10, distToLead * 0.35);

  return leashPenalty + travelCost + interceptBonus;
}

// ============================================================================
// Motion Tracker Acoustic Leak (Alien: Isolation beep risk!)
// ============================================================================

export function shouldRadarPingLeak(
  radarFocused: boolean,
  distToDenis: number,
  hiding: boolean,
  playerHoldingBreath: boolean,
): boolean {
  if (!radarFocused) return false;
  const effectiveRange = hiding ? (playerHoldingBreath ? 7.2 : 9.2) : 11.2;
  return distToDenis <= effectiveRange;
}
