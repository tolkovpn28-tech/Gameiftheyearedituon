import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { HorrorAudioEngine } from './audio';
import {
  BEST_TIME_STORAGE_KEY,
  BLAST_DOORS_OPEN_LINE,
  BREATH_GASP_LINE,
  CROUCH_SPEED,
  DEFAULT_CHALLENGES,
  DENIS_BAIT_SKEPTIC_LINES,
  DENIS_CAUGHT_LINE,
  DENIS_DOOR_FORCE_LINES,
  DENIS_FLASHLIGHT_LINES,
  DENIS_HUNT_LINES,
  DENIS_INVESTIGATE_LINES,
  DENIS_KILLED_LINE,
  DENIS_LOCKER_MEMORY_LINES,
  DENIS_LURED_TRAP_LINE,
  DENIS_PATROL_LINES,
  DENIS_POWER_ON_LINES,
  DENIS_SEARCH_LINES,
  DENIS_STALK_LINES,
  DENIS_STEAM_ADAPT_LINE,
  DENIS_VENT_DROP_CUE,
  DENIS_VENT_ENTER_CUE,
  DOOR_SLAM_LINE,
  EAST_RELAYS_OPEN_LINE,
  EAST_UNLOCKED_LINE,
  ENDING_META,
  ENDINGS_STORAGE_KEY,
  FLASHLIGHT_DRAIN_PER_SEC,
  GATE_ESCAPE_LINE,
  MONSTER_CAUGHT_LINE,
  MONSTER_HUNT_LINES,
  CHASE_TRIGGER_LINE,
  MONSTER_PATROL_LINES,
  NOTES_STORAGE_KEY,
  OVERLOAD_HEROIC_LINE,
  PUZZLE_LOCKED_IN_LINE,
  PUZZLE_SOLVED_LINE,
  PLAYER_EYE_CROUCH,
  PLAYER_EYE_STAND,
  PLAYER_RADIUS,
  SAVE_STORAGE_KEY,
  SECRET_DISK_LINE,
  SECRET_OPEN_LINE,
  SPEEDRUN_BEST_STORAGE_KEY,
  STEAM_BARRIER_BLOCK_LINE,
  TAPES_STORAGE_KEY,
  TRAP_ARMED_LINE,
  SANYA_SHOUT_LINES,
  SHOUT_COOLDOWN_SEC,
  SPRINT_SPEED,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_RECOVER_PER_SEC,
  WALK_SPEED,
  ZONE_LABELS,
} from './constants';
import {
  BOSS_KILL_DURATION,
  DESCENT_DURATION,
  ELEVATOR_DROP_DURATION,
  GATE_ESCAPE_DURATION,
  OVERLOAD_DURATION,
  PROLOGUE_CUTSCENE_DURATION,
  TRANSFORM_DURATION,
  evaluateBossKillCutscene,
  evaluateDescentCutscene,
  evaluateElevatorDropCutscene,
  evaluateGateEscapeCutscene,
  evaluateOverloadCutscene,
  evaluatePrologueOpeningCutscene,
  evaluateTransformCutscene,
} from './cutscene';
import {
  chooseAmbushDropPoint,
  chooseBoltInvestigateTarget,
  createDenisDirectorState,
  createHabitTracker,
  getAdaptationModifiers,
  recordPlayerHabit,
  scoreInterceptPoint,
  stepDenisDirector,
  stepSuspicionMeter,
  type DenisDirectorState,
  type PlayerHabitTracker,
} from './denisAi';
import { createDenisModel, type DenisRig } from './denisModel';
import {
  ALL_ENDING_IDS,
  STEAM_BARRIER_COOLDOWN_SEC,
  STEAM_BARRIER_DURATION_SEC,
  advanceDenisDoorBreach,
  computeDoorToggle,
  getDenisEscalationProfile,
  getLockerSuspicion,
  isFlashlightBeamOnDenis,
  isPointInsideSteamBarrier,
  mergeUnlockedEndings,
  parseUnlockedEndings,
  pickSuspiciousLocker,
  pickTopSoundEvent,
  pushSoundEvent,
  recordLockerUse,
  resolveEndingId,
  stepLockerBreath,
  type SoundEvent,
  type SoundEventKind,
} from './gameSystems';
import {
  CHASE_DURATION,
  CHASE_EXIT_DOOR_LOCAL_Z,
  CHASE_QTE_STATIONS,
  CHASE_SHUTTER_LOCAL_Z,
  buildChaseTunnel,
  evaluateChaseSequence,
  type ChaseTunnelRig,
} from './chaseSequence';
import { createPlayerBody, loadSanyaModel, type PlayerBodyRig } from './playerBody';
import { buildFactoryScene, type BuiltFactory } from './factoryBuilder';
import {
  CHASE_CENTER_Z,
  CHASE_DOOR_X,
  CHASE_FORK_ENTRY_Z,
  CHASE_FORK_SPLIT_Z,
  CHASE_FORK_TRAP_KILL_X,
  CHASE_SHIFT,
  CHASE_START_X,
  createFactoryMap,
  type ChaseForkSide,
  type FactoryMapData,
} from './factoryMap';
import { createFlashlightCookieTexture, createIndustrialEnvironment } from './industrialEnv';
import { createFactoryMaterials, type FactoryMaterialLibrary } from './materials';
import { loadFactoryModels, type ModelAssetPack } from './modelLibrary';
import { createPrologueMap, type PrologueMapData } from './prologueMap';
import { buildPrologueScene, type BuiltPrologueScene } from './prologueScene';
import type { PhoneHintMarker, PhoneMapGrid, PhoneScreenState } from './phoneMapCanvas';
import { resolvePreferredSave } from './saveSystem';
import {
  createSharedBoltAssets,
  createSparkTexture,
  spawnDetailedHexBolt,
  type BoltGeometrySet,
} from './propModels';
import type {
  ActiveSubtitle,
  CheckpointStage,
  CutsceneFrame,
  DenisForm,
  DenisState,
  EndingId,
  GameHudState,
  GamePhase,
  GameSettings,
  LockerDef,
  NoteDef,
  RadarBlip,
  WaypointMarker,
  ZoneId,
} from './types';

// Reusable scratch math objects (zero GC in render loop!)
const _vecForward = new THREE.Vector3();
const _vecRight = new THREE.Vector3();
const _vecMove = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _headWorldPos = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const WHISKER_ANGLES = [0, 0.45, -0.45, 0.9, -0.9, 1.36, -1.36, 1.85, -1.85] as const;

const HorrorPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDanger: { value: 0 },
    uSlap: { value: 0 },
    uFlash: { value: 0 },
    uGrain: { value: 0.0 },
    uVignette: { value: 0.45 },
    uFisheye: { value: 1.0 },
    uPowerOn: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSharp: { value: 0.0 },
    uStyleMode: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDanger;
    uniform float uSlap;
    uniform float uFlash;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uFisheye;
    uniform float uPowerOn;
    uniform vec2 uTexel;
    uniform float uSharp;
    uniform float uStyleMode;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    // Aspect-correct luminance-weighted fine film/sensor grain helper
    float sensorGrain(vec2 uv, float t, vec2 scale) {
      vec2 p = uv * scale;
      float n1 = rand(p + fract(t * 13.71));
      float n2 = rand(p * 0.5 + fract(t * 7.13));
      return (n1 * 0.68 + n2 * 0.32) - 0.5;
    }

    void main() {
      bool isBodycam = uStyleMode > 0.5 && uStyleMode < 1.5;
      bool isMiniDV = uStyleMode >= 1.5;

      // Optional lens barrel distortion — ALWAYS respects user's fisheye toggle (flat when off)
      vec2 fCentered = vUv - 0.5;
      float r2 = dot(fCentered, fCentered);
      float fishAmt = clamp(uFisheye, 0.0, 1.0);
      float barrelK = isBodycam ? 0.058 : isMiniDV ? 0.032 : 0.038;
      float barrelZoom = isBodycam ? 0.972 : isMiniDV ? 0.984 : 0.981;
      vec2 barrelUv = fCentered * (1.0 + barrelK * r2) * barrelZoom + 0.5;
      vec2 uv = mix(vUv, barrelUv, fishAmt);

      // Violent horizontal signal-tear / slap whip glitch ONLY when Denis smashes the lens (or press crush)
      if (uSlap > 0.01) {
        float tear = (rand(vec2(floor(uv.y * 26.0), floor(uTime * 58.0))) - 0.5) * uSlap * 0.048;
        float wave = sin(uv.y * 42.0 + uTime * 70.0) * uSlap * 0.012;
        uv.x = clamp(uv.x + tear + wave, 0.0, 1.0);
      }

      vec2 centered = uv - 0.5;
      float dist = length(centered);

      vec3 col = texture2D(tDiffuse, uv).rgb;

      if (uSlap > 0.01) {
        // Impact shock chromatic split
        vec2 rOffset = centered * (uSlap * 0.024);
        col.r = texture2D(tDiffuse, clamp(uv + rOffset, 0.0, 1.0)).r;
        col.b = texture2D(tDiffuse, clamp(uv - rOffset, 0.0, 1.0)).b;
      } else if (isBodycam) {
        // Tactical action-cam micro-contrast sharpening (keeps signs, gauges, and steel crisp)
        vec3 nL = texture2D(tDiffuse, clamp(uv - vec2(uTexel.x, 0.0), 0.0, 1.0)).rgb;
        vec3 nR = texture2D(tDiffuse, clamp(uv + vec2(uTexel.x, 0.0), 0.0, 1.0)).rgb;
        vec3 nT = texture2D(tDiffuse, clamp(uv + vec2(0.0, uTexel.y), 0.0, 1.0)).rgb;
        vec3 nB = texture2D(tDiffuse, clamp(uv - vec2(0.0, uTexel.y), 0.0, 1.0)).rgb;
        vec3 laplacian = clamp(col * 4.0 - (nL + nR + nT + nB), vec3(-0.35), vec3(0.35));
        col = max(col + laplacian * 0.16, 0.0);

        // Very subtle optical refraction ONLY near extreme lens edges (center stays razor sharp)
        float edgeCa = 0.0014 * smoothstep(0.32, 0.78, dist);
        if (edgeCa > 0.0001) {
          vec2 caOff = centered * edgeCa;
          col.r = mix(col.r, texture2D(tDiffuse, clamp(uv + caOff, 0.0, 1.0)).r, 0.75);
          col.b = mix(col.b, texture2D(tDiffuse, clamp(uv - caOff, 0.0, 1.0)).b, 0.75);
        }
      } else if (isMiniDV) {
        // Resolution-independent 2007 MiniDV 4:1:1 feel: keep LUMA 100% sharp so text is readable,
        // softly bleed/shift horizontal chroma only
        vec2 chromaShift = vec2(max(uTexel.x * 1.6, 1.0 / 920.0), 0.0);
        vec3 cLeft = texture2D(tDiffuse, clamp(uv - chromaShift, 0.0, 1.0)).rgb;
        vec3 cRight = texture2D(tDiffuse, clamp(uv + chromaShift, 0.0, 1.0)).rgb;
        float sharpLuma = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 softChroma = vec3(
          mix(col.r, (cRight.r + col.r) * 0.5, 0.62),
          col.g,
          mix(col.b, (cLeft.b + col.b) * 0.5, 0.62)
        );
        float softLuma = dot(softChroma, vec3(0.299, 0.587, 0.114));
        col = max(softChroma + (sharpLuma - softLuma), 0.0);
      }

      // Soft filmic shoulder roll-off & contrast shaping
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shoulder = col / (col + 0.84);
      col = mix(col, shoulder * 1.44, 0.24);
      vec3 sCurve = col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0));
      col = mix(col, sCurve, isBodycam ? 0.26 : isMiniDV ? 0.22 : 0.16);

      if (isBodycam) {
        // Crisp cool-concrete tactical camera grade (zero green swamp mud, punches reds/ambers)
        col = mix(col, vec3(lum), 0.12 + uDanger * 0.14);
        vec3 bodyShadow = vec3(0.84, 0.92, 1.03);
        vec3 bodyHigh = vec3(1.04, 1.01, 0.96);
        col *= mix(bodyShadow, bodyHigh, smoothstep(0.06, 0.60, lum));
      } else if (isMiniDV) {
        // Late-2000s Soviet archival MiniDV film grade: lifted charcoal shadows, warm-amber highlights
        col = mix(col, vec3(lum), 0.18 + uDanger * 0.14);
        vec3 dvShadow = vec3(0.82, 0.90, 0.94);
        vec3 dvHigh = vec3(1.07, 0.99, 0.87);
        col *= mix(dvShadow, dvHigh, smoothstep(0.08, 0.58, lum));
        // Gentle analog highlight halation off pre-shoulder luminance around bright bulbs/lamps
        float halation = smoothstep(0.56, 1.02, lum);
        col += vec3(0.085, 0.042, 0.018) * halation;
        // Soft lifted shadow toe (authentic magnetic tape black level, keeps dark rooms readable)
        col = col * 0.965 + vec3(0.010, 0.012, 0.015);
      } else {
        // Clean natural cinematic grade
        col = mix(col, vec3(lum), uDanger * 0.12);
        vec3 coldShadow = mix(vec3(0.82, 0.91, 1.03), vec3(0.92, 0.95, 0.98), uPowerOn);
        vec3 warmHigh = vec3(1.05, 0.99, 0.92);
        col *= mix(coldShadow, warmHigh, smoothstep(0.06, 0.56, lum));
      }

      // Optical vignette — ALWAYS respects user's slider with a readable edge floor (no black tunnel)
      float vigOuter = isBodycam ? 1.12 : isMiniDV ? 1.10 : 1.14;
      float vigInner = isBodycam ? 0.36 : isMiniDV ? 0.34 : 0.40;
      float vigFloor = isBodycam ? 0.24 : isMiniDV ? 0.28 : 0.30;
      float vig = smoothstep(vigOuter, vigInner, dist * (1.02 + uSlap * 0.22));
      float vigGain = mix(1.0, mix(vigFloor, 1.0, vig), clamp(uVignette, 0.0, 1.0));
      col *= vigGain;

      // Luminance-weighted organic sensor/film grain — aspect-correct square grains
      float presetGrain = isMiniDV ? 0.10 : isBodycam ? 0.05 : 0.0;
      float effGrain = clamp(uGrain + presetGrain, 0.0, 1.0);
      if (effGrain > 0.005) {
        float shadowWeight = mix(1.0, 0.32, smoothstep(0.14, 0.78, lum));
        vec2 gScale = isMiniDV ? vec2(720.0, 405.0) : vec2(960.0, 540.0);
        float g = sensorGrain(vUv, uTime, gScale) * effGrain * 0.075 * shadowWeight;
        col += isMiniDV ? vec3(g * 1.05, g * 1.0, g * 0.92) : vec3(g);
      }

      // Raw punch flash / blood shock on jumpscare & camera slap
      col = mix(col, col * vec3(1.38, 0.68, 0.56) + vec3(0.22, 0.02, 0.0), clamp(uSlap * 0.72, 0.0, 0.72));
      col += vec3(0.95, 0.86, 0.8) * uFlash * 0.36;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FactoryGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (state: GameHudState) => void;
  private settings: GameSettings;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private postPass: ShaderPass | null = null;

  private map!: FactoryMapData;
  private mats!: FactoryMaterialLibrary;
  private factory!: BuiltFactory;
  private loadedModels: ModelAssetPack | null = null;
  private denis!: DenisRig;
  private playerBody!: PlayerBodyRig;
  private audio = new HorrorAudioEngine();

  private flashlight!: THREE.SpotLight;
  private flashlightBounce!: THREE.PointLight;
  private flashlightBeamCone!: THREE.Mesh;
  private flashlightBeamMat!: THREE.ShaderMaterial;
  private hemiLight: THREE.HemisphereLight;
  private dynamicLights: THREE.PointLight[] = [];
  private sparkPoolLight: THREE.PointLight;
  private industrialEnv: { texture: THREE.Texture; dispose: () => void } | null = null;
  private flashlightCookieTex: THREE.CanvasTexture | null = null;
  private isTouchHardware = false;
  private lightSortAccum = 1.0;
  private cullAccum = 1.0;
  private lastCullX = -999;
  private lastCullZ = -999;
  private lastShadowX = -999;
  private lastShadowZ = -999;
  private lastShadowYaw = -999;
  private lastShadowPitch = -999;
  private lastShadowDenisX = -999;
  private lastShadowDenisZ = -999;
  private sortedLightEntries: BuiltFactory['animatedLights'] = [];
  private cachedRouteKey = '';
  private cachedRouteCells: Array<{ cx: number; cz: number }> = [];
  private denisTrail: Array<{ x: number; z: number }> = [];
  private warmupFrames = 0;
  private readyCalled = false;
  private onReadyCb?: () => void;
  private drsScale = 1.0;
  private drsSampleAccum = 0;
  private drsSampleFrames = 0;
  private drsGoodWindows = 0;
  private shadowRedrawAccum = 0;
  private onProgressCb?: (pct: number, text: string) => void;

  // Game State
  private phase: GamePhase = 'menu';
  private pausedFromPhase: 'playing' | 'prologue' = 'playing';
  private prologueMap!: PrologueMapData;
  private prologueScene!: BuiltPrologueScene;
  private prologueTime = 0;
  private elevatorDropTime = 0;
  private prologueFuelCollected = false;
  private prologueGeneratorStarted = false;
  private prologueElevatorUnlocked = false;
  private prologueKeypadOpen = false;
  private prologueKeypadInput = '';
  private prologueKeypadError = false;
  private prologueKeypadSuccess = false;
  private prologueKeypadErrorTimer = 0;
  private prologueKeypadSuccessTimer = 0;
  private prologueDoorSlamPlayed = false;
  private prologueShaftScarePlayed = false;
  private prologueShaftGroanPlayed = false;
  private prologueSparkPlayed = false;
  private prologueCableSnapPlayed = false;
  private prologueDropImpactPlayed = false;
  private prologueDropWakePlayed = false;
  private prologueDropDenisVoicePlayed = false;
  private prologueSilhouetteTimer = 0;
  private prologueHasFlashlight = false;
  private prologueHasRadar = false;
  private prologueFlPickupAnim = 0;
  private prologueRadarPickupAnim = 0;
  private prologueTensionTimer = 18;
  private prologueNoteReadIds = new Set<string>();
  private prologueTapesPlayed = 0;
  private simTime = 0;
  private elapsedSeconds = 0;
  private transformTime = 0;
  private transformTriggered = false;
  private introVoiceStage: 0 | 1 | 2 = 0;
  private exhaustedGroanCooldown = 0;
  private lastCutsceneFrame: CutsceneFrame | null = null;
  private hudEmitAccum = 0;
  private radarSweepAngle = 0;
  private radarMode: 'radar' | 'map' = 'radar';
  private radarTargetMode: 'all' | 'denis' = 'all';
  private denisPatrolCounter = 0;
  private mapExpanded = false;
  private phoneOpen = false;
  private mapDownloaded = false;
  private phoneDownloadFlash = 0;
  private cachedFactoryPhoneGrid: PhoneMapGrid | null = null;
  private cachedProloguePhoneGrid: PhoneMapGrid | null = null;
  private cachedPhoneState: PhoneScreenState | null = null;
  private cachedPhoneStateTime = -1;
  private cachedPhoneStatePhase: 'prologue' | 'playing' | null = null;
  private cachedPhoneStateDl = false;
  private pointerLocked = false;
  private bestTimeSeconds: number | null = null;
  private readNoteIds = new Set<string>();
  private playedTapeIds = new Set<string>();
  private speedrunBestSeconds: number | null = null;
  private cctvActive = false;
  private cctvCameraIndex = 0;
  private cctvCam = new THREE.PerspectiveCamera(62, 16 / 9, 0.25, 92);
  private cctvDenisVisible = false;
  private cctvScareTimer = 0;
  private cctvScaredCamIds = new Set<string>();
  private chasePrompt: import('./types').ChasePromptState | null = null;
  private chasePromptHandled = new Set<string>();
  private chasePromptResultTimer = 0;
  private chaseDenisOffset = 0;
  private chaseStumbleShake = 0;
  private chaseHits = 0;
  private chaseShutterJammed = false;
  private activeNote: NoteDef | null = null;

  // Player state
  private playerX = 0;
  private playerZ = 0;
  private playerEyeY = PLAYER_EYE_STAND;
  private playerMoveSpeed = 0;
  private yaw = 0;
  private pitch = 0;
  private stamina = 100;
  private battery = 100;
  private flashlightOn = true;
  private crouching = false;
  private sprinting = false;
  private sprintToggled = false;
  private hidingLocker: LockerDef | null = null;
  private holdingBreath = false;
  private breathLeft = 100;
  private pressOverloadArmed = false;
  private footstepTimer = 0;
  private headBobPhase = 0;
  private camRoll = 0;
  private flashLagX = 0;
  private flashLagY = 0;
  private footDip = 0;
  private strafeInput = 0;
  private flashWarmup = 0;
  private actionKickPitch = 0;
  private noiseLevel = 0;
  private shoutCooldown = 0;
  private ambientScareTimer = 18;
  private denisStunTimer = 0;
  private denisBootDist = 0;
  private denisBootStepLeft = true;
  private lockerKnockCooldown = 0;
  private lastLockerUsedId: string | null = null;
  private usedLockerCounts: Record<string, number> = {};
  private breathExhausted = false;
  private soundEvents: SoundEvent[] = [];
  private denisFlashlightCooldown = 0;
  private denisDoorBreachId: string | null = null;
  private steamBlockLineCooldown = 0;
  private activeEndingId: EndingId = 'shaft_descent';
  private unlockedEndings: EndingId[] = [];
  private descentTime = 0;
  private descentDuration = DESCENT_DURATION;
  private descentThumpPlayed = false;
  private lastDescentFrame: CutsceneFrame | null = null;
  private usedLockerCount = 0;
  private boltsThrownCount = 0;
  private steamTrapsTriggered = 0;
  private bootprintTex: THREE.CanvasTexture | null = null;
  private bootprintGeo: THREE.PlaneGeometry | null = null;
  private bootprintMat: THREE.MeshBasicMaterial | null = null;
  private bootprints: THREE.Mesh[] = [];
  private bootprintIdx = 0;
  private blackoutTimer = 0;
  private blackoutCooldown = 28;
  private blackoutOriginX = 0;
  private blackoutOriginZ = 0;
  private bulbPopTimer = 18;
  private deadBulbs = new Map<object, number>();
  private lensFog = 0;
  private breathPuffTimer = 2.6;
  private breathPuffPhase = 0;
  private breathPuffSprite: THREE.Sprite | null = null;
  private breathPuffMat: THREE.SpriteMaterial | null = null;
  private heartbeatTimer = 0;
  private flashSparkTimer = 0;
  private flashSparkIntensity = 0;
  private flashSparkPos = new THREE.Vector3();
  private powerRestored = false;
  private blastDoorsOpen = false;
  private chaseDone = false;
  private chaseFatalMistake = false;
  private chaseTime = 0;
  private chaseStepTimer = 0;
  private chaseHeartTimer = 0;
  private chaseCuesFired = new Set<string>();
  private lastChaseFrame: CutsceneFrame | null = null;
  private chaseRig: ChaseTunnelRig | null = null;
  private doorPoundTimer = 0;
  private doorPoundRattle = 0;
  private puzzleEntered = false;
  private puzzleSolved = false;
  private puzzleGearCollected = false;
  private eastUnlocked = false;
  private secretDoorOpen = false;
  private secretDiskCollected = false;
  private devMode = false;
  private devNoclip = false;
  private devFullbright = false;
  private devSavedEnvIntensity: number | null = null;
  private devZonesCache: Array<{ id: ZoneId; label: string; x: number; z: number }> | null = null;
  private relaysActive = 0;
  private cluesFound = 0;
  private bossPhase: 0 | 1 | 2 = 0;
  private checkpointStage: CheckpointStage = 'west';
  private mechSpinSpeed = 0;
  private trapPartsCollected = 0;
  private trapArmed = false;
  private pressStrikeAnim = 0;
  private denisKilled = false;
  private bossKillTime = 0;
  private readonly bossKillDuration = BOSS_KILL_DURATION;
  private bossKillCamStart = new THREE.Vector3();
  private bossKillSlamPlayed = false;
  private pressBloodBurstActive = false;
  private pressBloodBurstAge = 0;
  private bossKillBloodFlash = 0;
  private lastBossFrame: CutsceneFrame | null = null;
  private puzzleResetAnim = 0;
  private puzzleConfirmAnim = 0;
  private flashlightToggleLockUntil = 0;
  private gateOpenProgress = 0;
  private gateOpen = false;
  private fusesCollected = 0;
  private tapesPlayed = 0;
  private bolts = 2;
  private readonly boltsMax = 5;
  private radarEquipped = true;
  private throwAnimActive = false;
  private throwAnimTime = 0;
  private throwBoltSpawned = false;
  private readonly throwAnimDuration = 0.44;
  private camShake = 0;
  private monsterGrowlCooldown = 6.0;
  private activeBolts: Array<{
    mesh: THREE.Object3D;
    vx: number;
    vy: number;
    vz: number;
    bounced: boolean;
    life: number;
  }> = [];
  private noiseRings: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    maxAge: number;
  }> = [];
  private noiseRingPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];
  private spawnRingFromPool(x: number, z: number, colorHex: number, maxAge: number) {
    let entry = this.noiseRingPool.pop();
    if (!entry) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.noiseRingTex,
        color: colorHex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      entry = { mesh, mat };
    } else {
      entry.mat.color.setHex(colorHex);
      entry.mat.opacity = 0.72;
      entry.mesh.scale.set(0.55, 0.55, 1);
      entry.mesh.visible = true;
    }
    entry.mesh.position.set(x, 0.055, z);
    this.scene.add(entry.mesh);
    this.noiseRings.push({ mesh: entry.mesh, mat: entry.mat, age: 0, maxAge });
  }
  private boltAssets!: BoltGeometrySet;
  private boltSparkTex!: THREE.CanvasTexture;
  private boltSparkPts!: THREE.Points;
  private boltSparkMat!: THREE.PointsMaterial;
  private boltSparkPos!: Float32Array;
  private boltSparkVel!: Float32Array;
  private boltSparkLife!: Float32Array;
  private ringGeo!: THREE.PlaneGeometry;
  private noiseRingTex!: THREE.CanvasTexture;

  // Denis AI state
  private denisX = 0;
  private denisZ = 0;
  private denisYaw = 0;
  private denisForm: DenisForm = 'human';
  private denisState: DenisState = 'patrol';
  private denisPath: Array<{ x: number; z: number }> = [];
  private denisPathTimer = 0;
  private denisAlertTimer = 0;
  private denisTargetX = 0;
  private denisTargetZ = 0;
  private denisPatrolIdx = 0;
  private denisFootstepTimer = 0;
  private denisLineCooldown = 4.0;
  private denisLunge = 0;
  private denisDanger = 0;
  private denisSpeed = 0;
  private denisStuckX = 0;
  private denisStuckZ = 0;
  private denisStuckTimer = 0;
  private denisSideDir = 1;
  private denisLastPlayerX = 0;
  private denisLastPlayerZ = 0;
  private denisLastVelX = 0;
  private denisLastVelZ = 0;
  private denisHasSeenPlayer = false;
  private denisSearchPoints: Array<{ x: number; z: number }> = [];
  private denisSearchIdx = 0;
  // Alien: Isolation dual-brain AI state (Director + Suspicion + Adaptive Habits + Ceiling Vents)
  private denisDirector: DenisDirectorState = createDenisDirectorState();
  private denisHabits: PlayerHabitTracker = createHabitTracker();
  private denisSuspicion = 0;
  private denisStalkTimer = 0;
  private denisVentAudioTimer = 0;
  private denisRadarLeakCooldown = 0;
  private denisSprintHabitCooldown = 0;
  private denisSteamAdaptNotified = false;
  private denisScanPauseTimer = 0;
  private jumpscareTime = 0;
  private readonly jumpscareDuration = 2.42;
  private jumpscareFlash = 0;
  private jumpscareSlap = 0;
  private jumpscareSlapPlayed = false;
  private jumpscareThudPlayed = false;
  private jumpscareCamDirX = 0;
  private jumpscareCamDirZ = 1;
  private jumpscareLight!: THREE.PointLight;
  private jumpscareRimLight!: THREE.PointLight;

  // Subtitle
  private subtitle: ActiveSubtitle | null = null;
  private subtitleTimer = 0;

  // Input
  private keys = new Set<string>();
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;
  private touchHoldBreath = false;

  // Loop management
  private frameId = 0;
  private activeFenceSync: WebGLSync | null = null;
  private lastTickMs = 0;
  private disposed = false;
  private powerOnLineTimer: number | null = null;
  private hasSaveFlag = false;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 0;
  private lastShadowPhase: GamePhase | null = null;
  private particleUpdateAccum = 0;
  private cachedRadarBlips: RadarBlip[] = [];
  private lastRadarBlipsTime = -1;
  private readonly emptyBlips: RadarBlip[] = [];

  static async createAsync(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (state: GameHudState) => void,
    onProgress: (pct: number, text: string) => void,
    onReady?: () => void,
  ): Promise<FactoryGameEngine> {
    const yieldPaint = () =>
      new Promise<void>((resolve) => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => window.setTimeout(resolve, 0));
        } else {
          window.setTimeout(resolve, 0);
        }
      });

    onProgress(8, 'Инициализация WebGL...');
    await yieldPaint();
    const engine = new FactoryGameEngine(container, initialSettings, onHudUpdate, onReady, true);
    engine.onProgressCb = onProgress;
    await engine.initializeAsync(yieldPaint);
    return engine;
  }

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (state: GameHudState) => void,
    onReady?: () => void,
    deferInit = false,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onReadyCb = onReady;
    this.isSoftwareGl = detectSoftwareGl();
    this.isTouchHardware =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0);

    // Load persisted best time, speedrun record, read notes, heard tapes & unlocked endings
    try {
      const bt = localStorage.getItem(BEST_TIME_STORAGE_KEY);
      if (bt) {
        const n = Number(bt);
        if (Number.isFinite(n) && n > 0) this.bestTimeSeconds = n;
      }
      const sb = localStorage.getItem(SPEEDRUN_BEST_STORAGE_KEY);
      if (sb) {
        const n = Number(sb);
        if (Number.isFinite(n) && n > 0) this.speedrunBestSeconds = n;
      }
      const nr = localStorage.getItem(NOTES_STORAGE_KEY);
      if (nr) {
        const parsed: unknown = JSON.parse(nr);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string') this.readNoteIds.add(id);
          }
        }
      }
      const tp = localStorage.getItem(TAPES_STORAGE_KEY);
      if (tp) {
        const parsed: unknown = JSON.parse(tp);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string') this.playedTapeIds.add(id);
          }
        }
      }
      this.unlockedEndings = parseUnlockedEndings(localStorage.getItem(ENDINGS_STORAGE_KEY));
    } catch {
      // Ignore storage failures
    }

    // Create renderer with software WebGL & mobile GPU guard
    const useAA = !this.isSoftwareGl && !(this.isTouchHardware && (window.devicePixelRatio || 1) > 1.25);
    this.renderer = new THREE.WebGLRenderer({
      antialias: useAA,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = THREE.MathUtils.clamp(this.settings.brightness ?? 1.0, 0.7, 1.6) * 0.88;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : this.getTargetPixelRatio());
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl &&
      !this.isTouchHardware &&
      this.settings.shadowsEnabled &&
      this.settings.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene + deep warm-charcoal horror gloom matching high-contrast incandescent lamp aesthetic
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090705);
    this.scene.fog = new THREE.FogExp2(0x090705, 0.023);

    // Custom moody night industrial PMREM map (subtle specular glints without washing out dark shadows)
    try {
      this.industrialEnv = createIndustrialEnvironment(this.renderer);
      this.scene.environment = this.industrialEnv.texture;
      this.scene.environmentIntensity = 0.12;
    } catch {
      // Safe fallback if PMREM fails on restricted WebGL drivers
    }

    // Camera (raised near & tightened far for much stronger depth-buffer precision & zero surface flicker!)
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.08, 130);
    this.scene.add(this.camera);

    // Tight dark warm bounce so real PointLight pools cut dramatically out of velvet shadow
    this.hemiLight = new THREE.HemisphereLight(0x3f3020, 0x120d09, 0.14);
    this.scene.add(this.hemiLight);

    const moonKey = new THREE.DirectionalLight(0x6e5a44, 0.06);
    moonKey.position.set(45, 80, 35);
    this.scene.add(moonKey);

    // Balanced real dynamic light pool (4 simultaneous lights on mobile, 6 on desktop!) for rich warm pools & fast PBR shaders
    const lightPoolCount = this.isTouchHardware ? 4 : 6;
    for (let i = 0; i < lightPoolCount; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 24, 1.92);
      this.scene.add(pl);
      this.dynamicLights.push(pl);
    }
    this.sparkPoolLight = new THREE.PointLight(0xffb552, 0, 12, 2);
    this.scene.add(this.sparkPoolLight);

    if (!deferInit) {
      this.buildWorldSync();
      this.finishInitSync();
    }
  }

  private async initializeAsync(yieldPaint: () => Promise<void>) {
    if (this.disposed) return;
    this.onProgressCb?.(22, 'Генерация материалов и текстур...');
    await yieldPaint();
    if (this.disposed) return;

    this.map = createFactoryMap();
    this.mats = createFactoryMaterials(this.renderer, this.isTouchHardware);

    this.onProgressCb?.(44, 'Сборка цехов Завода №13...');
    await yieldPaint();
    if (this.disposed) return;

    this.factory = buildFactoryScene(this.map, this.mats, this.isSoftwareGl);
    if (this.isTouchHardware) {
      this.factory.dustParticles.geometry.setDrawRange(0, 220);
      const steamMat = this.factory.steamParticles.material as THREE.PointsMaterial;
      if (steamMat && 'size' in steamMat) steamMat.size = 1.75;
    }
    this.map.rebuildNavGrid();
    this.scene.add(this.factory.root);
    this.chaseRig = buildChaseTunnel(this.mats);
    this.scene.add(this.chaseRig.root);
    this.prologueMap = createPrologueMap();
    this.prologueScene = buildPrologueScene(this.prologueMap, this.mats, this.isSoftwareGl, this.isTouchHardware);
    this.prologueScene.root.visible = false;
    this.scene.add(this.prologueScene.root);

    this.onProgressCb?.(66, 'Подготовка персонажей и освещения...');
    await yieldPaint();
    if (this.disposed) return;

    this.initActorsAndRig();

    this.onProgressCb?.(84, 'Компиляция шейдеров...');
    await yieldPaint();
    if (this.disposed) return;

    this.finishInitSync();
    this.onProgressCb?.(94, 'Прогрев сцены...');
  }

  private buildWorldSync() {
    // Build factory map, PBR materials, 3D scene & Denis model
    this.map = createFactoryMap();
    this.mats = createFactoryMaterials(this.renderer, this.isTouchHardware);
    this.factory = buildFactoryScene(this.map, this.mats, this.isSoftwareGl);
    if (this.isTouchHardware) {
      // Trim particle overdraw on mobile TBDR GPUs (saves massive alpha fill-rate in open halls)
      this.factory.dustParticles.geometry.setDrawRange(0, 220);
      const steamMat = this.factory.steamParticles.material as THREE.PointsMaterial;
      if (steamMat && 'size' in steamMat) steamMat.size = 1.75;
    }
    this.map.rebuildNavGrid();
    this.scene.add(this.factory.root);
    this.chaseRig = buildChaseTunnel(this.mats);
    this.scene.add(this.chaseRig.root);
    this.prologueMap = createPrologueMap();
    this.prologueScene = buildPrologueScene(this.prologueMap, this.mats, this.isSoftwareGl, this.isTouchHardware);
    this.prologueScene.root.visible = false;
    this.scene.add(this.prologueScene.root);
    this.initActorsAndRig();
  }

  private initActorsAndRig() {
    // Stream real GLTF hero models & PBR utility box textures asynchronously (zero boot stall!)
    void loadFactoryModels(this.renderer, this.isSoftwareGl, this.isTouchHardware).then((pack) => {
      if (this.disposed) {
        pack.dispose();
        return;
      }
      this.loadedModels = pack;
      this.factory.applyLoadedModels(pack);
      this.prologueScene?.applyLoadedModels(pack);
      this.playerBody?.applyFuelCanModel(pack.models.jerrycan);
      // Immediately cull far-off GLTF props BEFORE next render so unseen East Wing textures don't hitch mid-cutscene!
      this.cullFactoryProps(this.camera.position.x, this.camera.position.z);
      this.cullAccum = 0;
    });

    this.denis = createDenisModel(this.mats.contactShadowTex);
    this.scene.add(this.denis.root);
    this.prologueScene?.attachDenisSilhouette(this.denis.body);

    // Visible first-person body of Саня (torso, belt, walking boots, swinging left arm + held flashlight + carried fuel can)
    this.playerBody = createPlayerBody();
    this.scene.add(this.playerBody.root);
    this.camera.add(this.playerBody.handGroup);
    this.camera.add(this.playerBody.fuelCanGroup);
    this.camera.add(this.playerBody.phoneGroup);

    // Stream uploaded Mixamo-rigged Sanya GLTF body asynchronously (zero boot stall!)
    void loadSanyaModel().then((sanyaScene) => {
      if (!sanyaScene) return;
      if (this.disposed) {
        sanyaScene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry?.dispose();
          const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          list.forEach((m) => m?.dispose());
        });
        return;
      }
      this.playerBody.applySanyaModel(
        sanyaScene,
        this.renderer,
        this.isSoftwareGl,
        this.isTouchHardware,
      );
    });

    // Subtle cold-air breath puff sprite attached below the player's camera view
    this.breathPuffMat = new THREE.SpriteMaterial({
      map: this.mats.softParticleTex,
      color: 0xd0e2ea,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this.breathPuffSprite = new THREE.Sprite(this.breathPuffMat);
    this.breathPuffSprite.position.set(0, -0.32, -0.68);
    this.breathPuffSprite.scale.set(0.38, 0.24, 1);
    this.camera.add(this.breathPuffSprite);

    // Reusable machined M24 hex-bolt kit, impact spark burst & sound-ring geometry
    this.boltAssets = createSharedBoltAssets();
    this.boltSparkTex = createSparkTexture();
    const bsCount = 20;
    this.boltSparkPos = new Float32Array(bsCount * 3);
    this.boltSparkVel = new Float32Array(bsCount * 3);
    this.boltSparkLife = new Float32Array(bsCount);
    for (let i = 0; i < bsCount; i++) this.boltSparkPos[i * 3 + 1] = -20;
    const bsGeo = new THREE.BufferGeometry();
    bsGeo.setAttribute('position', new THREE.BufferAttribute(this.boltSparkPos, 3));
    this.boltSparkMat = new THREE.PointsMaterial({
      map: this.boltSparkTex,
      color: 0xffd782,
      size: 0.34,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.boltSparkPts = new THREE.Points(bsGeo, this.boltSparkMat);
    this.boltSparkPts.frustumCulled = false;
    this.scene.add(this.boltSparkPts);
    const rc = document.createElement('canvas');
    rc.width = 128;
    rc.height = 128;
    const rctx = rc.getContext('2d')!;
    const rg = rctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0.0, 'rgba(255,255,255,0)');
    rg.addColorStop(0.46, 'rgba(255,255,255,0)');
    rg.addColorStop(0.54, 'rgba(255,255,255,0.22)');
    rg.addColorStop(0.60, 'rgba(255,255,255,0)');
    rg.addColorStop(0.74, 'rgba(255,255,255,0)');
    rg.addColorStop(0.84, 'rgba(255,255,255,0.88)');
    rg.addColorStop(0.92, 'rgba(255,255,255,0.28)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(0, 0, 128, 128);
    this.noiseRingTex = new THREE.CanvasTexture(rc);
    this.noiseRingTex.needsUpdate = true;
    this.ringGeo = new THREE.PlaneGeometry(1.4, 1.4);

    // Balanced warm halogen flashlight (reduced intensity & softer penumbra to stop blinding glare)
    this.flashlight = new THREE.SpotLight(0xffeed6, 175, 58, Math.PI / 3.9, 0.72, 1.38);
    this.flashlightCookieTex = createFlashlightCookieTexture();
    this.flashlight.map = this.flashlightCookieTex;
    this.flashlight.position.set(0.24, -0.22, -0.64);
    this.flashlight.target.position.set(0, -0.06, -10);
    const allowFlashShadow =
      !this.isSoftwareGl &&
      !this.isTouchHardware &&
      this.settings.shadowsEnabled &&
      this.settings.quality !== 'low';
    const sm = this.isTouchHardware ? 256 : 512;
    this.flashlight.shadow.mapSize.set(sm, sm);
    this.flashlight.shadow.camera.near = 0.28;
    this.flashlight.shadow.camera.far = 52;
    this.flashlight.shadow.bias = -0.0008;
    this.flashlight.shadow.normalBias = 0.032;
    this.flashlight.shadow.focus = 1;
    this.flashlight.castShadow = allowFlashShadow;
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    // 1-draw-call Fresnel-faded volumetric dust shaft cutting through dark smoky factory air
    const beamLen = 15.5;
    const beamGeo = new THREE.ConeGeometry(Math.tan(Math.PI / 4.0) * beamLen * 0.78, beamLen, 20, 1, true);
    beamGeo.translate(0, -beamLen * 0.5, 0);
    beamGeo.rotateX(Math.PI / 2);
    this.flashlightBeamMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xffeccf) },
        uOpacity: { value: 0.068 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vUv = uv;
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vec3 n = normalize(vNormalView);
          vec3 v = normalize(vViewPos);
          float fresnel = pow(abs(dot(n, v)), 3.2);
          float distFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float dust = 0.86 + 0.14 * sin(vLocalPos.z * 1.9 + uTime * 0.85) * cos(vLocalPos.x * 2.8 - uTime * 0.55);
          float alpha = uOpacity * fresnel * distFade * dust;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.flashlightBeamCone = new THREE.Mesh(beamGeo, this.flashlightBeamMat);
    this.flashlightBeamCone.frustumCulled = false;
    this.flashlightBeamCone.position.copy(this.flashlight.position);
    this.flashlightBeamCone.renderOrder = 3;
    this.camera.add(this.flashlightBeamCone);

    this.flashlightBounce = new THREE.PointLight(0xffe8c6, 4.6, 12.0, 1.65);
    this.flashlightBounce.position.set(0, 0, -0.3);
    this.camera.add(this.flashlightBounce);

    // Detached jumpscare light refs (we reuse flashlightBounce + sparkPoolLight during jumpscare/caught
    // to eliminate 2 permanent PointLights from every PBR shader across the entire game!)
    this.jumpscareLight = new THREE.PointLight(0xfff0dc, 0, 5.8, 1.6);
    this.jumpscareRimLight = new THREE.PointLight(0xff4c24, 0, 5.0, 1.7);

    // Post-processing pipeline (skipped on software WebGL for smooth responsiveness)
    if (!this.isSoftwareGl) {
      this.setupPostProcessing();
    }
  }

  private finishInitSync() {
    // Apply initial audio volume/voice/ambience/radar/heartbeat
    this.audio.setVolume(this.settings.volume);
    this.audio.setAmbienceVolume(this.settings.ambienceVolume);
    this.audio.setVoiceEnabled(this.settings.voiceEnabled);
    this.audio.setRadarPingEnabled(false);
    this.audio.setHeartbeatEnabled(this.settings.heartbeatEnabled);

    // Initialize world positions
    this.resetWorldState();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      // Pre-compile Denis & ember shaders right at boot so skipping the intro cutscene never freezes!
      const prevDenisVis = this.denis.root.visible;
      const prevEmberVis = this.factory.emberParticles.visible;
      this.denis.root.visible = true;
      this.factory.emberParticles.visible = true;
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore shader pre-warm issues
      }
      this.denis.root.visible = prevDenisVis;
      this.factory.emberParticles.visible = prevEmberVis;
    }

    this.hasSaveFlag = this.checkSavedRunExists();
    this.emitHud();
    this.lastTickMs = performance.now();
    this.tick();
  }

  private getEasyAmbientBoost(): number {
    return this.settings.difficulty === 'easy' ? 0.032 : 0;
  }

  private getStyleModeNumber(): number {
    if (this.settings.visualStyle === 'bodycam') return 1.0;
    if (this.settings.visualStyle === 'retro_ps1') return 2.0;
    return 0.0;
  }

  private applyStageHemiIntensity() {
    if (this.devMode && this.devFullbright) {
      this.applyDevLighting(true);
      return;
    }
    const styleMult =
      this.settings.visualStyle === 'retro_ps1'
        ? 0.94
        : this.settings.visualStyle === 'bodycam'
        ? 0.96
        : 1.0;
    // Dedicated atmospheric industrial lighting for the upper Prologue vestibule complex
    // (kept clearly readable even before Sanya grabs the flashlight, brightening further when generator runs!)
    if (
      this.phase === 'prologue' ||
      this.phase === 'prologue_cutscene' ||
      this.phase === 'elevator_drop_cutscene'
    ) {
      const genBoost = this.prologueGeneratorStarted ? 0.24 : 0;
      const easyBoost = this.getEasyAmbientBoost() * 0.45;
      this.hemiLight.color.setHex(this.prologueGeneratorStarted ? 0xb4cad6 : 0x8ea4b2);
      this.hemiLight.groundColor.setHex(this.prologueGeneratorStarted ? 0x4e463b : 0x3b342b);
      this.hemiLight.intensity = (0.72 + genBoost + easyBoost) * styleMult;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x111820);
        const targetPrologueFog =
          this.settings.visualStyle === 'retro_ps1'
            ? 0.012
            : this.settings.visualStyle === 'bodycam'
            ? 0.011
            : 0.010;
        if (Math.abs(this.scene.fog.density - targetPrologueFog) > 0.0005) {
          this.scene.fog.density = targetPrologueFog;
        }
      }
      return;
    }

    this.hemiLight.color.setHex(this.puzzleEntered && !this.eastUnlocked ? 0x463626 : 0x3f3020);
    this.hemiLight.groundColor.setHex(0x120d09);
    if (this.puzzleEntered && !this.eastUnlocked) {
      this.hemiLight.intensity = (0.18 + this.getEasyAmbientBoost() * 0.6) * styleMult;
    } else if (this.eastUnlocked || this.powerRestored || this.denisKilled) {
      this.hemiLight.intensity = (0.19 + this.getEasyAmbientBoost() * 0.6) * styleMult;
    } else {
      this.hemiLight.intensity = (0.14 + this.getEasyAmbientBoost() * 0.6) * styleMult;
    }
    // Match atmospheric fog density smoothly to selected visual style without crushing visibility
    if (this.scene.fog instanceof THREE.FogExp2 && this.phase !== 'transform') {
      this.scene.fog.color.setHex(0x090705);
      const targetFog =
        this.settings.visualStyle === 'retro_ps1'
          ? 0.025
          : this.settings.visualStyle === 'bodycam'
          ? 0.024
          : this.powerRestored || this.eastUnlocked
          ? 0.022
          : 0.023;
      if (Math.abs(this.scene.fog.density - targetFog) > 0.0005) {
        this.scene.fog.density = targetFog;
      }
    }
  }

  private getTargetPixelRatio(): number {
    const dpr = window.devicePixelRatio || 1;
    const scale = THREE.MathUtils.clamp(this.settings.renderScale ?? 1.0, 0.5, 1.25) * this.drsScale;
    if (this.isTouchHardware) {
      const base = this.settings.quality === 'low' ? 0.72 : this.settings.quality === 'medium' ? 0.9 : 1.08;
      return Math.min(1.15, Math.max(0.62, Math.min(base, dpr) * scale));
    }
    const base = this.settings.quality === 'low' ? 0.78 : this.settings.quality === 'medium' ? 0.9 : 1.0;
    return Math.min(1.15, Math.max(0.45, Math.min(base, dpr) * scale));
  }

  private applyDynamicResolution(rawDt: number) {
    if (this.isSoftwareGl || this.phase !== 'playing') return;
    // Ignore isolated spike frames so shader/gc hitches never trigger expensive FBO reallocations
    if (rawDt > 0.25) return;
    this.drsSampleAccum += rawDt;
    this.drsSampleFrames += 1;
    // Sample long 4.5s windows to eliminate mid-gameplay renderer.setSize() freezes on PC
    if (this.drsSampleAccum < 4.5) return;
    const avgFps = this.drsSampleFrames / this.drsSampleAccum;
    this.drsSampleAccum = 0;
    this.drsSampleFrames = 0;

    let nextDrs = this.drsScale;
    if (avgFps < 26) {
      this.drsGoodWindows = 0;
      const minDrs = this.isTouchHardware ? 0.68 : 0.84;
      nextDrs = Math.max(minDrs, this.drsScale - 0.08);
    } else if (avgFps > 56) {
      this.drsGoodWindows += 1;
      if (this.drsGoodWindows >= 3) {
        this.drsGoodWindows = 0;
        nextDrs = Math.min(1.0, this.drsScale + 0.08);
      }
    } else {
      this.drsGoodWindows = 0;
    }

    if (Math.abs(nextDrs - this.drsScale) >= 0.06) {
      this.drsScale = nextDrs;
      const pr = this.getTargetPixelRatio();
      if (Math.abs(pr - this.renderer.getPixelRatio()) >= 0.06) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.renderer.setPixelRatio(pr);
        this.renderer.setSize(w, h);
        if (this.composer) {
          this.composer.setPixelRatio(pr);
          this.composer.setSize(w, h);
        }
        if (this.postPass) {
          this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
        }
      }
    }
  }

  private shouldEnableBloom(): boolean {
    if (this.isSoftwareGl || !this.settings.bloomEnabled || this.settings.quality !== 'high') return false;
    if (this.isTouchHardware) return false;
    return true;
  }

  private setupPostProcessing() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.renderer.getPixelRatio();
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Subtle low-resolution bloom (only enabled on desktop High quality; high threshold stops glare)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.25)), Math.max(1, Math.floor(h * 0.25))),
      0.07,
      0.28,
      0.94,
    );
    this.bloomPass.enabled = this.shouldEnableBloom();
    this.composer.addPass(this.bloomPass);

    this.postPass = new ShaderPass(HorrorPostShader);
    this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
    this.postPass.uniforms.uSharp.value = 0.0;
    this.postPass.uniforms.uGrain.value = THREE.MathUtils.clamp(this.settings.filmGrain ?? 0, 0, 1);
    this.postPass.uniforms.uVignette.value = THREE.MathUtils.clamp(this.settings.vignette ?? 0.45, 0, 1);
    this.postPass.uniforms.uFisheye.value = this.settings.fisheye ? 1.0 : 0.0;
    this.composer.addPass(this.postPass);

    this.composer.addPass(new OutputPass());
  }

  private resetWorldState() {
    this.playerX = this.map.spawnX;
    this.playerZ = this.map.spawnZ;
    this.playerEyeY = PLAYER_EYE_STAND;
    this.yaw = 0; // looking North into factory (-Z)
    this.pitch = 0.03;
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.crouching = false;
    this.sprinting = false;
    this.sprintToggled = false;
    this.hidingLocker = null;
    this.holdingBreath = false;
    this.breathLeft = 100;
    this.noiseLevel = 0;
    this.shoutCooldown = 0;
    this.elapsedSeconds = 0;
    this.cachedRouteKey = '';
    this.cachedRouteCells = [];
    this.transformTime = 0;
    this.transformTriggered = false;
    this.introVoiceStage = 0;
    this.exhaustedGroanCooldown = 0;
    this.clearPowerOnTimer();
    this.audio.stopTapeVoice();
    this.audio.stopCharacterVoice();
    this.audio.setTapeDucked(false);
    this.lastCutsceneFrame = null;
    this.mapExpanded = false;
    this.phoneOpen = false;
    this.playerBody?.hidePhoneImmediate();
    this.mapDownloaded = false;
    this.phoneDownloadFlash = 0;
    this.powerRestored = false;
    this.blastDoorsOpen = false;
    this.chaseDone = false;
    this.chaseFatalMistake = false;
    this.chaseTime = 0;
    this.chaseCuesFired.clear();
    this.lastChaseFrame = null;
    this.chaseShutterJammed = false;
    if (this.chaseRig) {
      this.chaseRig.root.visible = false;
      this.chaseRig.shutterPanel.position.y = 4.9;
      this.chaseRig.exitDoorPanel.position.x = 0;
      this.chaseRig.exitDoorPanel.rotation.z = 0;
    }
    this.doorPoundTimer = 0;
    this.doorPoundRattle = 0;
    this.puzzleEntered = false;
    this.puzzleSolved = false;
    this.puzzleGearCollected = false;
    this.eastUnlocked = false;
    this.secretDoorOpen = false;
    this.secretDiskCollected = false;
    this.devMode = false;
    this.devNoclip = false;
    this.devFullbright = false;
    if (this.devSavedEnvIntensity !== null) {
      this.scene.environmentIntensity = this.devSavedEnvIntensity;
      this.devSavedEnvIntensity = null;
    }
    this.renderer.toneMappingExposure = THREE.MathUtils.clamp(this.settings.brightness ?? 1.0, 0.7, 1.6) * 0.88;
    this.hemiLight.color.setHex(0x3f3020);
    this.hemiLight.groundColor.setHex(0x120d09);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.023;
    }
    if (this.camera.far !== 130) {
      this.camera.far = 130;
      this.camera.updateProjectionMatrix();
    }
    this.relaysActive = 0;
    this.cluesFound = 0;
    this.bossPhase = 0;
    this.checkpointStage = 'west';
    this.mechSpinSpeed = 0;
    this.trapPartsCollected = 0;
    this.trapArmed = false;
    this.denisKilled = false;
    this.bossKillTime = 0;
    this.bossKillSlamPlayed = false;
    this.flashlightToggleLockUntil = 0;
    this.gateOpenProgress = 0;
    this.gateOpen = false;
    this.pressOverloadArmed = false;
    this.fusesCollected = 0;
    this.tapesPlayed = 0;
    this.ambientScareTimer = 16 + Math.random() * 10;
    this.denisStunTimer = 0;
    this.denisBootDist = 0;
    this.lockerKnockCooldown = 0;
    this.lastLockerUsedId = null;
    this.usedLockerCounts = {};
    this.breathExhausted = false;
    this.soundEvents = [];
    this.denisFlashlightCooldown = 0;
    this.denisDoorBreachId = null;
    this.steamBlockLineCooldown = 0;
    this.activeEndingId = 'shaft_descent';
    this.descentTime = 0;
    this.descentThumpPlayed = false;
    this.usedLockerCount = 0;
    this.boltsThrownCount = 0;
    this.steamTrapsTriggered = 0;
    for (const bp of this.bootprints) this.scene.remove(bp);
    this.bootprints = [];
    this.bootprintIdx = 0;
    this.blackoutTimer = 0;
    this.blackoutCooldown = 28 + Math.random() * 14;
    this.bulbPopTimer = 18 + Math.random() * 12;
    this.deadBulbs.clear();
    this.lensFog = 0;
    this.breathPuffTimer = 2.6;
    this.breathPuffPhase = 0;
    if (this.breathPuffMat) this.breathPuffMat.opacity = 0;
    this.heartbeatTimer = 0;
    this.flashSparkTimer = 0;
    for (const sv of this.factory.steamValves) {
      sv.cooldown = 0;
      sv.burstTimer = 0;
      sv.cloud.visible = false;
      sv.cloudMat.opacity = 0;
      sv.barrierGroup.visible = false;
      sv.ledMat.emissive.setHex(0x22c55e);
    }
    for (const cd of this.map.compartmentDoors) {
      this.map.setCompartmentDoorOpen(cd.id, true, false);
    }
    for (const rig of this.factory.compartmentDoorRigs) {
      rig.openAmount = 1;
      rig.targetOpen = 1;
      rig.pivotL.rotation.y = Math.PI * 0.46;
      rig.pivotR.rotation.y = -Math.PI * 0.46;
      rig.ledMat.emissive.setHex(0x52eb94);
    }
    this.map.setBlastDoorsOpen(false);
    this.map.setExitGateOpen(false);
    this.map.rebuildNavGrid();
    this.puzzleResetAnim = 0;
    this.puzzleConfirmAnim = 0;
    this.lastBossFrame = null;
    this.lastDescentFrame = null;
    this.denisHasSeenPlayer = false;
    this.denisSearchPoints = [];
    this.denisSearchIdx = 0;
    this.denisLastVelX = 0;
    this.denisLastVelZ = 0;
    this.factory.puzzleResetLever.rotation.x = -0.42;
    this.factory.puzzleConfirmLever.rotation.x = -0.52;
    this.factory.puzzleConfirmLedMat.emissive.setHex(0xd99b38);
    this.pressStrikeAnim = 0;
    this.map.puzzleValves.forEach((v) => {
      v.value = 1;
      this.factory.updateValveDial(v.id, 1, false);
      const rig = this.factory.valveRigs.get(v.id);
      if (rig) {
        rig.targetAngle = 0;
        rig.currentAngle = 0;
        rig.wheel.rotation.z = 0;
      }
    });
    this.map.puzzleClues.forEach((cl) => {
      cl.found = false;
      const led = this.factory.clueLedMats.get(cl.id);
      if (led) led.emissive.setHex(0xc49650);
    });
    this.map.relays.forEach((rel) => {
      rel.active = false;
      const rig = this.factory.relayRigs.get(rel.id);
      if (rig) {
        rig.lever.rotation.x = -0.58;
        rig.ledMat.emissive.setHex(0xd9382c);
      }
    });
    this.map.puzzleGear.collected = false;
    this.factory.puzzleSafeDoor.position.y = 0;
    this.factory.puzzleSafeLedMat.emissive.setHex(0xe63628);
    this.factory.puzzleGearMesh.visible = true;
    this.factory.puzzleMechInsertedGear.visible = false;
    this.factory.puzzleMechStatusMat.emissive.setHex(0xff9a38);
    this.map.secretSwitch.activated = false;
    this.map.secretDisk.collected = false;
    this.factory.secretSwitchLever.rotation.x = -0.35;
    this.factory.secretSwitchLedMat.emissive.setHex(0xd99038);
    this.factory.secretDiskMesh.visible = true;
    this.factory.descentBeaconMat.emissive.setHex(0xbf2c24);
    this.denis.setDefeated(false);
    this.factory.pressRam.position.y = 4.65;
    this.factory.pressArcGroup.visible = false;
    this.factory.pressLight.intensity = 0;
    this.factory.pressWorkLight.color.setHex(0xffb466);
    this.factory.pressWorkLight.intensity = 6.5;
    this.factory.pressStatusMat.emissive.setHex(0xf2be54);
    this.factory.pressBeaconMat.emissive.setHex(0xff9a38);
    this.factory.pressFloorRingMat.color.setHex(0xd99b38);
    this.factory.pressFloorRingMat.opacity = 0.36;
    this.factory.pressKillZoneMat.color.setHex(0xd99b38);
    this.factory.pressKillZoneMat.opacity = 0.42;
    this.factory.pressGoreGroup.visible = false;
    this.factory.pressBloodBurst.visible = false;
    this.factory.pressRamBloodMat.color.setHex(0x26292d);
    this.factory.pressRamBloodMat.roughness = 0.55;
    this.pressBloodBurstActive = false;
    this.pressBloodBurstAge = 0;
    this.bossKillBloodFlash = 0;
    this.factory.gateBeaconMat.emissive.setHex(0xdf3022);
    this.factory.breakerStatusMat.emissive.setHex(0xdf3022);
    this.factory.blastDoorRigs.forEach((d) => {
      d.panel.position.y = d.closedY;
      d.beaconMat.emissive.setHex(0xe62d22);
    });
    this.map.trapParts.forEach((tp) => {
      tp.collected = false;
      const m = this.factory.trapPartMeshes.get(tp.id);
      if (m) m.visible = true;
      const sock = this.factory.installedPartMeshes.get(tp.id);
      if (sock) sock.visible = false;
    });
    this.clearPowerOnTimer();
    this.bolts = 2;
    this.radarEquipped = !this.getChallenges().noRadar;
    this.cctvActive = false;
    this.cctvDenisVisible = false;
    this.cctvScareTimer = 0;
    this.cctvScaredCamIds.clear();
    this.chasePrompt = null;
    this.chasePromptHandled.clear();
    this.chasePromptResultTimer = 0;
    this.chaseDenisOffset = 0;
    this.chaseStumbleShake = 0;
    this.chaseHits = 0;
    this.throwAnimActive = false;
    this.throwAnimTime = 0;
    this.throwBoltSpawned = false;
    for (let i = 0; i < this.boltSparkLife.length; i++) {
      this.boltSparkLife[i] = 0;
      this.boltSparkPos[i * 3 + 1] = -20;
    }
    this.camShake = 0;
    this.camRoll = 0;
    this.flashLagX = 0;
    this.flashLagY = 0;
    this.footDip = 0;
    this.strafeInput = 0;
    this.footstepTimer = 0.2;
    this.audio.stopPlayerFootsteps();
    this.flashWarmup = 0;
    this.actionKickPitch = 0;
    this.flashlight.position.set(0.24, -0.22, -0.64);
    this.flashlight.target.position.set(0, -0.06, -10);
    this.jumpscareTime = 0;
    this.jumpscareFlash = 0;
    this.jumpscareSlap = 0;
    this.jumpscareSlapPlayed = false;
    this.jumpscareThudPlayed = false;
    this.jumpscareLight.intensity = 0;
    this.jumpscareRimLight.intensity = 0;
    this.camera.near = 0.08;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.monsterGrowlCooldown = 6.0;
    for (const b of this.activeBolts) this.scene.remove(b.mesh);
    this.activeBolts = [];
    for (const r of this.noiseRings) {
      this.scene.remove(r.mesh);
      this.noiseRingPool.push({ mesh: r.mesh, mat: r.mat });
    }
    this.noiseRings = [];
    this.activeNote = null;
    this.subtitle = null;
    this.subtitleTimer = 0;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(0x090705);
      this.scene.fog.density = 0.023;
    } else {
      this.scene.fog = new THREE.FogExp2(0x090705, 0.023);
    }
    this.hemiLight.intensity = 0.14 + this.getEasyAmbientBoost() * 0.6;
    this.hemiLight.color.setHex(0x3f3020);
    this.factory.setTrenchBreak(1.0);
    this.pausedFromPhase = 'playing';
    this.resetPrologueState();
    this.factory.root.visible = true;
    if (this.chaseRig) this.chaseRig.root.visible = true;
    if (this.prologueScene) this.prologueScene.root.visible = false;

    // Reset collectibles, cassettes & props
    this.map.fuses.forEach((f) => {
      f.collected = false;
      const m = this.factory.fuseMeshes.get(f.id);
      if (m) m.visible = true;
    });
    this.map.batteries.forEach((b) => {
      b.collected = false;
      const m = this.factory.batteryMeshes.get(b.id);
      if (m) m.visible = true;
    });
    this.map.bolts.forEach((bp) => {
      bp.collected = false;
      const m = this.factory.boltMeshes.get(bp.id);
      if (m) m.visible = true;
    });
    this.map.tapes.forEach((tp) => {
      tp.played = false;
      const rig = this.factory.tapeRigs.get(tp.id);
      if (rig) {
        rig.playing = false;
        rig.ledMat.color.setHex(0xdf3022);
        rig.ledMat.emissive.setHex(0xdf3022);
        rig.ledMat.emissiveIntensity = 2.4;
      }
    });
    this.map.notes.forEach((n) => {
      n.read = this.readNoteIds.has(n.id);
    });
    this.factory.lockerRigs.forEach((rig) => {
      rig.openAmount = 0;
      rig.targetOpen = 0;
      rig.doorPivot.rotation.y = 0;
    });
    this.factory.breakerLever.rotation.x = -0.6;
    this.factory.breakerSlotMats.forEach((m) => {
      m.emissive.setHex(0xc92c22);
      m.emissiveIntensity = 2.8;
    });
    this.factory.breakerStatusMat.emissive.setHex(0xdf3022);
    this.factory.gateBeaconMat.emissive.setHex(0xe62d20);
    this.factory.gateLeft.position.x = this.map.gate.x - 3.95;
    this.factory.gateRight.position.x = this.map.gate.x + 3.95;

    // Reset Denis (human stalker form)
    this.denisX = this.map.denisSpawnX;
    this.denisZ = this.map.denisSpawnZ;
    this.denisYaw = 0;
    this.denisForm = 'human';
    this.denisState = 'patrol';
    this.denisPath = [];
    this.denisPathTimer = 0;
    this.denisAlertTimer = 0;
    this.denisPatrolIdx = 0;
    this.denisPatrolCounter = 0;
    this.lastRadarBlipsTime = -1;
    this.denisLineCooldown = 5.0;
    this.denisLunge = 0;
    this.denisDanger = 0;
    this.denisTrail = [{ x: this.denisX, z: this.denisZ }];
    this.denis.setTransform(0);
    this.denis.root.visible = true;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = this.denisYaw;
    this.denisDirector = createDenisDirectorState();
    this.denisHabits = createHabitTracker();
    this.denisSuspicion = 0;
    this.denisStalkTimer = 0;
    this.denisVentAudioTimer = 0;
    this.denisRadarLeakCooldown = 0;
    this.denisSprintHabitCooldown = 0;
    this.denisSteamAdaptNotified = false;
    this.denisScanPauseTimer = 0;
  }

  private clearPowerOnTimer() {
    if (this.powerOnLineTimer !== null) {
      window.clearTimeout(this.powerOnLineTimer);
      this.powerOnLineTimer = null;
    }
  }

  private static readonly PROLOGUE_SAVE_KEY = 'zavod13_prologue_save_v1';

  private checkSavedRunExists(): boolean {
    try {
      const mainRaw = localStorage.getItem(SAVE_STORAGE_KEY);
      const pRaw = localStorage.getItem(FactoryGameEngine.PROLOGUE_SAVE_KEY);
      return resolvePreferredSave(mainRaw, pRaw) !== null;
    } catch {
      return false;
    }
  }

  public hasSavedRun(): boolean {
    return this.hasSaveFlag;
  }

  private clearSavedRun() {
    this.hasSaveFlag = false;
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
      localStorage.removeItem(FactoryGameEngine.PROLOGUE_SAVE_KEY);
    } catch {
      // ignore
    }
  }

  private savePrologueProgress(): boolean {
    if (this.devMode || this.getChallenges().ironman || !this.prologueMap) return false;
    try {
      const payload = {
        v: 2 as const,
        savedAt: Date.now(),
        elapsedSeconds: Math.round(this.elapsedSeconds),
        playerX: this.playerX,
        playerZ: this.playerZ,
        yaw: this.yaw,
        pitch: this.pitch,
        crouching: this.crouching,
        flashlightOn: this.flashlightOn,
        battery: Math.round(this.battery),
        hasFlashlight: this.prologueHasFlashlight,
        mapDownloaded: this.mapDownloaded,
        fuelCollected: this.prologueFuelCollected,
        generatorStarted: this.prologueGeneratorStarted,
        elevatorUnlocked: this.prologueElevatorUnlocked,
        cluesFound: this.prologueMap.clues.filter((c) => c.found).map((c) => c.id),
        notesRead: Array.from(this.prologueNoteReadIds),
        batteriesCollected: this.prologueMap.batteries.filter((b) => b.collected).map((b) => b.id),
        tapesPlayed: this.prologueMap.tapes.filter((t) => t.played).map((t) => t.id),
      };
      localStorage.setItem(FactoryGameEngine.PROLOGUE_SAVE_KEY, JSON.stringify(payload));
      this.hasSaveFlag = true;
      return true;
    } catch {
      return false;
    }
  }

  private getChallenges() {
    const c = this.settings.challenges;
    return {
      noRadar: true,
      ironman: Boolean(c?.ironman),
      speedrun: Boolean(c?.speedrun),
    };
  }

  private saveProgress(force = false): boolean {
    if (this.devMode || this.getChallenges().ironman) return false;
    if (this.denisKilled && this.phase === 'escaped') return false;
    // Single-try finale: keep checkpoint strictly locked at the entrance of Location 3 (East Wing)
    if (!force && this.eastUnlocked && !this.denisKilled) return false;
    try {
      const payload = {
        v: 2 as const,
        savedAt: Date.now(),
        checkpointStage: this.checkpointStage,
        elapsedSeconds: Math.round(this.elapsedSeconds),
        playerX: this.playerX,
        playerZ: this.playerZ,
        yaw: this.yaw,
        pitch: this.pitch,
        crouching: this.crouching,
        flashlightOn: this.flashlightOn,
        mapDownloaded: this.mapDownloaded,
        powerRestored: this.powerRestored,
        transformTriggered: this.transformTriggered,
        blastDoorsOpen: this.blastDoorsOpen,
        chaseDone: this.chaseDone,
        puzzleEntered: this.puzzleEntered,
        puzzleSolved: this.puzzleSolved,
        puzzleGearCollected: this.puzzleGearCollected,
        eastUnlocked: this.eastUnlocked,
        secretDoorOpen: this.secretDoorOpen,
        secretDiskCollected: this.secretDiskCollected,
        bossPhase: this.bossPhase,
        trapArmed: this.trapArmed,
        denisForm: this.denisForm,
        denisState: this.denisState,
        denisX: this.denisX,
        denisZ: this.denisZ,
        denisYaw: this.denisYaw,
        denisSuspicion: this.denisSuspicion,
        battery: Math.round(this.battery),
        bolts: this.bolts,
        fusesCollected: this.map.fuses.filter((f) => f.collected).map((f) => f.id),
        batteriesCollected: this.map.batteries.filter((b) => b.collected).map((b) => b.id),
        boltsCollected: this.map.bolts.filter((bp) => bp.collected).map((bp) => bp.id),
        tapesPlayed: this.map.tapes.filter((t) => t.played).map((t) => t.id),
        readNoteIds: Array.from(this.readNoteIds),
        cluesFound: this.map.puzzleClues.filter((c) => c.found).map((c) => c.id),
        valveValues: this.map.puzzleValves.map((v) => ({ id: v.id, value: v.value })),
        relaysActive: this.map.relays.filter((r) => r.active).map((r) => r.id),
        trapPartsCollected: this.map.trapParts.filter((tp) => tp.collected).map((tp) => tp.id),
        usedLockerCounts: this.usedLockerCounts,
        denisHabits: this.denisHabits,
        closedCompartmentDoors: this.map.compartmentDoors.filter((d) => !d.open).map((d) => d.id),
        denisKilled: this.denisKilled,
        gateOpen: this.gateOpen,
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      this.hasSaveFlag = true;
      return true;
    } catch {
      return false;
    }
  }

  private resetEastWingFinaleState() {
    const eastZones = new Set(['lathe', 'fitters', 'press_hall', 'foundry', 'tool_crib', 'vent_hall']);
    this.bossPhase = 0;
    this.trapArmed = false;
    this.pressStrikeAnim = 0;
    this.relaysActive = 0;
    this.map.relays.forEach((rel) => {
      rel.active = false;
      const rig = this.factory.relayRigs.get(rel.id);
      if (rig) {
        rig.lever.rotation.x = -0.58;
        rig.ledMat.emissive.setHex(0xd9382c);
      }
    });
    this.trapPartsCollected = 0;
    this.map.trapParts.forEach((tp) => {
      tp.collected = false;
      const m = this.factory.trapPartMeshes.get(tp.id);
      if (m) m.visible = true;
      const sock = this.factory.installedPartMeshes.get(tp.id);
      if (sock) sock.visible = false;
    });
    this.map.batteries.forEach((b) => {
      if (eastZones.has(this.map.getZoneAt(b.x, b.z))) {
        b.collected = false;
        const m = this.factory.batteryMeshes.get(b.id);
        if (m) m.visible = true;
      }
    });
    this.map.bolts.forEach((bp) => {
      if (eastZones.has(this.map.getZoneAt(bp.x, bp.z))) {
        bp.collected = false;
        const m = this.factory.boltMeshes.get(bp.id);
        if (m) m.visible = true;
      }
    });
    this.factory.pressRam.position.y = 4.65;
    this.factory.pressArcGroup.visible = false;
    this.factory.pressLight.intensity = 0;
    this.factory.pressWorkLight.color.setHex(0xffb466);
    this.factory.pressWorkLight.intensity = 6.5;
    this.factory.pressStatusMat.emissive.setHex(0xf2be54);
    this.factory.pressBeaconMat.emissive.setHex(0xff9a38);
    this.factory.pressFloorRingMat.color.setHex(0xd99b38);
    this.factory.pressFloorRingMat.opacity = 0.36;
    this.factory.pressKillZoneMat.color.setHex(0xd99b38);
    this.factory.pressKillZoneMat.opacity = 0.42;
    this.factory.pressGoreGroup.visible = false;
    this.factory.pressBloodBurst.visible = false;
    this.factory.pressRamBloodMat.color.setHex(0x26292d);
    this.factory.pressRamBloodMat.roughness = 0.55;
    this.pressBloodBurstActive = false;
    this.pressBloodBurstAge = 0;
    this.bossKillBloodFlash = 0;
    this.battery = Math.max(this.battery, 75);
    this.bolts = Math.max(this.bolts, 2);
  }

  public saveGame(): boolean {
    if (this.phase === 'prologue' || (this.phase === 'paused' && this.pausedFromPhase === 'prologue')) {
      const ok = this.savePrologueProgress();
      if (ok) this.emitHud();
      return ok;
    }
    if (this.phase !== 'playing' && this.phase !== 'paused') return false;
    if (this.eastUnlocked && !this.denisKilled) {
      this.showSubtitle('Завод', 'В финале сохранение отключено — один забег от входа в Восточное крыло!');
      this.emitHud();
      return false;
    }
    const ok = this.saveProgress();
    if (ok) this.emitHud();
    return ok;
  }

  public continueSavedRun() {
    this.audio.unlock();
    let mainRaw: string | null = null;
    let pRaw: string | null = null;
    try {
      mainRaw = localStorage.getItem(SAVE_STORAGE_KEY);
      pRaw = localStorage.getItem(FactoryGameEngine.PROLOGUE_SAVE_KEY);
    } catch {
      mainRaw = null;
      pRaw = null;
    }
    const resolved = resolvePreferredSave(mainRaw, pRaw);
    if (!resolved) {
      this.startNewGame(false);
      return;
    }

    if (resolved.kind === 'prologue') {
      const pData = resolved.data;
      this.resetWorldState();
      this.keys.clear();
      this.elapsedSeconds = pData.elapsedSeconds;
      this.prologueHasFlashlight = pData.hasFlashlight;
      this.prologueHasRadar = false;
      this.mapDownloaded = pData.mapDownloaded;
      this.prologueMap.flashlightPickup.collected = this.prologueHasFlashlight;
      this.prologueMap.radarPickup.collected = true;
      this.prologueScene.flashlightPickupMesh.visible = !this.prologueHasFlashlight;
      this.prologueScene.radarPickupMesh.visible = false;
      this.prologueFuelCollected = pData.fuelCollected;
      this.prologueMap.fuelCan.collected = this.prologueFuelCollected;
      this.prologueScene.fuelCanMesh.visible = !this.prologueFuelCollected && !pData.generatorStarted;
      this.prologueGeneratorStarted = pData.generatorStarted;
      this.prologueElevatorUnlocked = pData.elevatorUnlocked;
      if (this.prologueGeneratorStarted) {
        this.prologueMap.setDoorOpen('mag_door', true);
        this.prologueScene.updateKeypadScreen(this.prologueElevatorUnlocked ? 'OPEN' : '----', this.prologueElevatorUnlocked ? 'unlocked' : 'ready');
      }
      if (this.prologueElevatorUnlocked) {
        this.prologueMap.setDoorOpen('elevator_door', true);
      }
      const clueSet = new Set(pData.cluesFound);
      this.prologueMap.clues.forEach((c) => {
        if (clueSet.has(c.id)) {
          c.found = true;
          const halo = this.prologueScene.clueMeshes.get(c.id)?.getObjectByName('clueHalo');
          if (halo) halo.visible = false;
        }
      });
      this.prologueScene.refreshClueSheets();
      const noteSet = new Set(pData.notesRead);
      this.prologueNoteReadIds = noteSet;
      this.prologueMap.notes.forEach((n) => {
        if (noteSet.has(n.id)) n.read = true;
      });
      const batSet = new Set(pData.batteriesCollected);
      this.prologueMap.batteries.forEach((b) => {
        if (batSet.has(b.id)) {
          b.collected = true;
          const bm = this.prologueScene.batteryMeshes.get(b.id);
          if (bm) bm.visible = false;
        }
      });
      const tapeSet = new Set(pData.tapesPlayed);
      this.prologueTapesPlayed = 0;
      this.prologueMap.tapes.forEach((t) => {
        if (tapeSet.has(t.id)) {
          t.played = true;
          this.prologueTapesPlayed++;
          const rig = this.prologueScene.tapeMeshes.get(t.id);
          if (rig) {
            rig.ledMat.color.setHex(0x69b88a);
            rig.ledMat.emissive.setHex(0x3ba86b);
          }
        }
      });
      this.enterPrologueGameplay(true);
      this.elapsedSeconds = pData.elapsedSeconds;
      if (typeof pData.playerX === 'number' && typeof pData.playerZ === 'number') {
        const safePos = this.prologueMap.resolveSolidOverlap(pData.playerX, pData.playerZ, PLAYER_RADIUS);
        this.playerX = safePos.x;
        this.playerZ = safePos.z;
      }
      if (typeof pData.yaw === 'number') this.yaw = pData.yaw;
      if (typeof pData.pitch === 'number') this.pitch = THREE.MathUtils.clamp(pData.pitch, -1.25, 1.25);
      if (typeof pData.crouching === 'boolean') this.crouching = pData.crouching;
      if (typeof pData.flashlightOn === 'boolean') {
        this.flashlightOn = pData.hasFlashlight && pData.flashlightOn;
      }
      this.battery = THREE.MathUtils.clamp(pData.battery, 10, 100);
      this.playerEyeY = this.crouching ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
      this.camera.position.set(this.playerX, this.prologueMap.origin.y + this.playerEyeY, this.playerZ);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0);
      this.showSubtitle('Завод', 'Загружено сохранение: Пролог (Проходная Завода №13).');
      this.emitHud();
      return;
    }

    const data = resolved.data;
    this.resetWorldState();
    this.keys.clear();
    this.factory.setTrenchBreak(1);
    this.elapsedSeconds = data.elapsedSeconds;
    this.battery = Math.min(100, Math.max(35, data.battery));
    this.bolts = Math.max(0, Math.min(this.boltsMax, Math.round(data.bolts)));
    this.mapDownloaded = data.mapDownloaded;
    this.transformTriggered = data.transformTriggered;
    this.powerRestored = data.powerRestored;
    this.blastDoorsOpen = data.blastDoorsOpen;
    this.chaseDone = data.chaseDone || data.puzzleEntered;
    this.puzzleEntered = data.puzzleEntered;
    this.puzzleSolved = data.puzzleSolved;
    this.puzzleGearCollected = data.puzzleGearCollected;
    this.eastUnlocked = data.eastUnlocked;
    this.secretDoorOpen = data.secretDoorOpen;
    this.secretDiskCollected = data.secretDiskCollected;
    this.denisKilled = data.denisKilled;
    this.gateOpen = data.gateOpen || data.denisKilled;
    this.bossPhase = 0;
    this.checkpointStage = data.checkpointStage;
    this.readNoteIds = new Set(data.readNoteIds);
    this.map.notes.forEach((n) => {
      n.read = this.readNoteIds.has(n.id);
    });

    const fuseSet = new Set(data.fusesCollected);
    this.fusesCollected = 0;
    this.map.fuses.forEach((f) => {
      if (fuseSet.has(f.id)) {
        f.collected = true;
        this.fusesCollected++;
        const m = this.factory.fuseMeshes.get(f.id);
        if (m) m.visible = false;
        const slot = this.factory.breakerSlotMats[this.fusesCollected - 1];
        if (slot) {
          slot.emissive.setHex(0x52eb94);
          slot.emissiveIntensity = 3.2;
        }
      }
    });

    const batSet = new Set(data.batteriesCollected);
    this.map.batteries.forEach((b) => {
      if (batSet.has(b.id)) {
        b.collected = true;
        const m = this.factory.batteryMeshes.get(b.id);
        if (m) m.visible = false;
      }
    });

    const boltSet = new Set(data.boltsCollected);
    this.map.bolts.forEach((bp) => {
      if (boltSet.has(bp.id)) {
        bp.collected = true;
        const m = this.factory.boltMeshes.get(bp.id);
        if (m) m.visible = false;
      }
    });

    const tapeSet = new Set(data.tapesPlayed);
    this.tapesPlayed = 0;
    this.map.tapes.forEach((tp) => {
      if (tapeSet.has(tp.id)) {
        tp.played = true;
        this.tapesPlayed++;
        const rig = this.factory.tapeRigs.get(tp.id);
        if (rig) {
          rig.ledMat.color.setHex(0x6fe39c);
          rig.ledMat.emissive.setHex(0x6fe39c);
        }
      }
    });

    const clueSet = new Set(data.cluesFound);
    this.cluesFound = 0;
    this.map.puzzleClues.forEach((cl) => {
      if (clueSet.has(cl.id)) {
        cl.found = true;
        this.cluesFound++;
        const led = this.factory.clueLedMats.get(cl.id);
        if (led) led.emissive.setHex(0x69b88a);
      }
    });

    const valveMap = new Map(data.valveValues.map((v) => [v.id, v.value]));
    this.map.puzzleValves.forEach((v) => {
      const val = valveMap.get(v.id);
      if (typeof val === 'number' && val >= 1 && val <= 5) {
        v.value = val;
        this.factory.updateValveDial(v.id, val, this.puzzleSolved);
        const rig = this.factory.valveRigs.get(v.id);
        if (rig) {
          const ang = (val - 1) * (Math.PI * 0.5);
          rig.targetAngle = ang;
          rig.currentAngle = ang;
          rig.wheel.rotation.z = ang;
        }
      }
    });

    if (this.puzzleSolved) {
      this.factory.puzzleSafeDoor.position.y = 1.55;
      this.factory.puzzleSafeLedMat.emissive.setHex(0x52eb94);
      this.factory.puzzleConfirmLedMat.emissive.setHex(0x52eb94);
    }
    if (this.puzzleGearCollected) {
      this.map.puzzleGear.collected = true;
      this.factory.puzzleGearMesh.visible = false;
    }

    if (this.powerRestored) {
      this.factory.breakerLever.rotation.x = 0.65;
      this.factory.breakerStatusMat.emissive.setHex(0x52eb94);
      this.factory.gateBeaconMat.emissive.setHex(0xe62d22);
      if (!this.puzzleEntered) {
        this.map.setBlastDoorOpen('door_chase_entry', true);
        this.map.setBlastDoorOpen('door_chase_in', true);
      }
    }
    if (this.eastUnlocked) {
      this.factory.puzzleMechInsertedGear.visible = true;
      this.factory.puzzleMechStatusMat.emissive.setHex(0x52eb94);
      this.map.setBlastDoorOpen('door_to_lathe', true);
      this.map.setBlastDoorOpen('door_chase_entry', true);
      this.map.setBlastDoorOpen('door_chase_in', true);
    }
    if (this.secretDoorOpen) {
      this.map.secretSwitch.activated = true;
      this.factory.secretSwitchLever.rotation.x = 0.65;
      this.factory.secretSwitchLedMat.emissive.setHex(0x52d4e8);
      this.map.setBlastDoorOpen('door_secret', true);
    }
    if (this.secretDiskCollected) {
      this.map.secretDisk.collected = true;
      this.factory.secretDiskMesh.visible = false;
    }
    this.usedLockerCounts = { ...data.usedLockerCounts };
    this.denisHabits = { ...data.denisHabits };
    const closedDoorSet = new Set(data.closedCompartmentDoors);
    this.map.compartmentDoors.forEach((cd) => {
      const shouldBeOpen = !closedDoorSet.has(cd.id);
      this.map.setCompartmentDoorOpen(cd.id, shouldBeOpen, false);
      const rig = this.factory.compartmentDoorRigs.find((r) => r.id === cd.id);
      if (rig) {
        rig.openAmount = shouldBeOpen ? 1 : 0;
        rig.targetOpen = rig.openAmount;
        rig.pivotL.rotation.y = rig.openAmount * Math.PI * 0.46;
        rig.pivotR.rotation.y = -rig.openAmount * Math.PI * 0.46;
        rig.ledMat.emissive.setHex(shouldBeOpen ? 0x52eb94 : 0xd97706);
      }
    });
    this.map.rebuildNavGrid();
    this.factory.blastDoorRigs.forEach((d) => {
      const def = this.map.blastDoors.find((b) => b.id === d.id);
      d.panel.position.y = def?.open ? d.openY : d.closedY;
      d.beaconMat.emissive.setHex(def?.open ? 0x52eb94 : 0xe62d22);
    });

    const relaySet = new Set(data.relaysActive);
    this.relaysActive = 0;
    this.map.relays.forEach((rel) => {
      if (relaySet.has(rel.id)) {
        rel.active = true;
        this.relaysActive++;
        const rig = this.factory.relayRigs.get(rel.id);
        if (rig) {
          rig.lever.rotation.x = 0.62;
          rig.ledMat.emissive.setHex(0x69b88a);
        }
      }
    });

    const tpSet = new Set(data.trapPartsCollected);
    this.trapPartsCollected = 0;
    this.map.trapParts.forEach((tp) => {
      if (tpSet.has(tp.id)) {
        tp.collected = true;
        this.trapPartsCollected++;
        const m = this.factory.trapPartMeshes.get(tp.id);
        if (m) m.visible = false;
      }
    });

    // Restore atmosphere & Denis (kept moody & smoky in every act!)
    if (this.puzzleEntered && !this.eastUnlocked) {
      this.scene.fog = new THREE.FogExp2(0x090705, 0.022);
      this.hemiLight.intensity = 0.18 + this.getEasyAmbientBoost() * 0.6;
      this.hemiLight.color.setHex(0x463626);
    } else if (this.eastUnlocked || this.powerRestored) {
      this.scene.fog = new THREE.FogExp2(0x0a0705, 0.022);
      this.hemiLight.intensity = 0.19 + this.getEasyAmbientBoost() * 0.6;
      this.hemiLight.color.setHex(0x4c3726);
    }

    if (data.denisForm === 'monster' || this.transformTriggered || this.puzzleEntered || this.eastUnlocked) {
      this.denisForm = 'monster';
      this.denis.setTransform(1);
    }
    if (this.puzzleEntered && !this.eastUnlocked && !this.denisKilled) {
      this.denisX = CHASE_DOOR_X - 1.18;
      this.denisZ = CHASE_CENTER_Z;
      this.denisYaw = Math.PI / 2;
      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.root.visible = true;
    }

    if (this.denisKilled) {
      this.denis.setDefeated(true);
      this.factory.pressRam.position.y = 0.84;
      this.factory.pressArcGroup.visible = false;
      this.factory.pressStatusMat.emissive.setHex(0x52eb94);
      this.factory.pressBeaconMat.emissive.setHex(0x52eb94);
      this.factory.pressFloorRingMat.color.setHex(0x8a1016);
      this.factory.pressFloorRingMat.opacity = 0.25;
      this.factory.pressKillZoneMat.color.setHex(0x8a1016);
      this.factory.pressKillZoneMat.opacity = 0.25;
      this.factory.pressWorkLight.color.setHex(0xff4a38);
      this.factory.pressWorkLight.intensity = 5.5;
      this.factory.pressGoreGroup.visible = true;
      this.factory.pressRamBloodMat.color.setHex(0x6e080c);
      this.factory.pressRamBloodMat.roughness = 0.16;
      this.factory.gateBeaconMat.emissive.setHex(0x52eb94);
      this.map.setExitGateOpen(true);
      this.gateOpenProgress = 1;
      this.factory.gateLeft.position.x = this.map.gate.x - 3.95 - 3.8;
      this.factory.gateRight.position.x = this.map.gate.x + 3.95 + 3.8;
      this.map.setBlastDoorOpen('door_chase_entry', true);
      this.map.setBlastDoorOpen('door_chase_in', true);
      this.map.setBlastDoorOpen('door_to_lathe', true);
      this.map.setBlastDoorOpen('door_descent', true);
      this.map.rebuildNavGrid();
      this.factory.blastDoorRigs.forEach((d) => {
        if (
          d.id === 'door_descent' ||
          d.id === 'door_chase_entry' ||
          d.id === 'door_chase_in' ||
          d.id === 'door_to_lathe'
        ) {
          d.panel.position.y = d.openY;
          d.beaconMat.emissive.setHex(0x52eb94);
        }
      });
      const sp = this.map.resolveSolidOverlap(
        this.map.pressConsole.x - 1.6,
        this.map.pressConsole.z,
        PLAYER_RADIUS,
      );
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.yaw = Math.atan2(
        -(this.map.descentTarget.x - this.playerX),
        -(this.map.descentTarget.z - this.playerZ),
      );
      this.showSubtitle('Завод', 'Смена продолжена: Денис ликвидирован. Выбери финал — ворота, Шахта −2 или перегрузка ЭП-13.');
    } else if (this.checkpointStage === 'east') {
      // Single-try finale: always restart cleanly at Location 3 entrance with fresh East Wing state
      this.resetEastWingFinaleState();
      const sp = this.map.cellToWorld(43.8 + CHASE_SHIFT, 15.5);
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.yaw = -Math.PI / 2;
      this.denisX = (53.5 + CHASE_SHIFT) * this.map.cellSize;
      this.denisZ = 5.5 * this.map.cellSize;
      this.showSubtitle('Завод', 'Смена продолжена: начало Восточного крыла (один забег до финала).');
    } else if (this.checkpointStage === 'puzzle') {
      const sp = this.map.cellToWorld(32.5 + CHASE_SHIFT, 15.5);
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.yaw = -Math.PI / 2;
      this.showSubtitle('Завод', 'Смена продолжена: Узел КИПиА.');
    } else {
      this.playerX = this.map.spawnX;
      this.playerZ = this.map.spawnZ;
      this.yaw = 0;
      this.showSubtitle('Завод', 'Смена продолжена: Южная проходная.');
    }

    // Restore exact player position & camera for non-finale saves
    const allowExactPos = !this.denisKilled && this.checkpointStage !== 'east';
    if (allowExactPos && typeof data.playerX === 'number' && typeof data.playerZ === 'number') {
      this.playerX = data.playerX;
      this.playerZ = data.playerZ;
    }
    if (allowExactPos && typeof data.yaw === 'number') this.yaw = data.yaw;
    if (typeof data.pitch === 'number') this.pitch = THREE.MathUtils.clamp(data.pitch, -1.25, 1.25);
    if (typeof data.crouching === 'boolean') this.crouching = data.crouching;
    if (typeof data.flashlightOn === 'boolean') this.flashlightOn = data.flashlightOn;
    if (!this.denisKilled && this.checkpointStage !== 'east' && !this.puzzleEntered) {
      if (typeof data.denisX === 'number' && typeof data.denisZ === 'number') {
        const safeDenis = this.map.resolveSolidOverlap(data.denisX, data.denisZ, 0.55);
        this.denisX = safeDenis.x;
        this.denisZ = safeDenis.z;
      }
      if (typeof data.denisYaw === 'number') this.denisYaw = data.denisYaw;
      if (typeof data.denisSuspicion === 'number') this.denisSuspicion = data.denisSuspicion;
      if (data.denisState && data.denisState !== 'vent') this.denisState = data.denisState;
    }

    // Prevent softlock if an older save placed the player inside the chase tunnel before power was restored
    if (
      !this.powerRestored &&
      this.playerX > CHASE_START_X - 0.5 &&
      this.playerX < CHASE_DOOR_X + 0.5 &&
      Math.abs(this.playerZ - CHASE_CENTER_Z) < 4.5
    ) {
      this.playerX = CHASE_START_X - 2.4;
      this.playerZ = CHASE_CENTER_Z;
    }

    const fixedSpawn = this.map.resolveSolidOverlap(this.playerX, this.playerZ, PLAYER_RADIUS);
    this.playerX = fixedSpawn.x;
    this.playerZ = fixedSpawn.z;
    this.playerEyeY = this.crouching ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
    this.denisPath = [];
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = this.denisYaw;
    this.prologueScene.root.visible = false;
    this.prologueScene.shaftGroup.visible = false;
    this.factory.root.visible = true;
    if (this.chaseRig) this.chaseRig.root.visible = true;
    this.denis.root.visible = !this.denisKilled;
    this.playerBody.fuelCanGroup.visible = false;
    this.phoneOpen = false;
    this.mapExpanded = false;
    this.cullFactoryProps(this.playerX, this.playerZ);
    this.cullAccum = 0;
    this.shadowRedrawAccum = 0;
    this.camera.position.set(this.playerX, this.playerEyeY, this.playerZ);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.phase = 'playing';
    this.pausedFromPhase = 'playing';
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public startNewGame(withCutscene = true, skipPrologue = false) {
    this.audio.unlock();
    this.clearSavedRun();
    this.resetWorldState();
    this.keys.clear();
    if (skipPrologue) {
      this.phase = 'playing';
      this.factory.root.visible = true;
      if (this.chaseRig) this.chaseRig.root.visible = true;
      this.prologueScene.root.visible = false;
      this.factory.setTrenchBreak(1);
      this.flashlightOn = true;
      this.radarEquipped = false;
      this.mapDownloaded = true;
      this.phoneOpen = false;
      this.playerBody.fuelCanGroup.visible = false;
      this.requestPointerLockSafe();
    } else if (withCutscene) {
      this.phase = 'prologue_cutscene';
      this.prologueTime = 0;
      this.prologueDoorSlamPlayed = false;
      this.playerX = this.prologueMap.spawnX;
      this.playerZ = this.prologueMap.spawnZ;
      this.factory.root.visible = false;
      if (this.chaseRig) this.chaseRig.root.visible = false;
      this.denis.root.visible = false;
      this.prologueScene.root.visible = true;
      this.prologueScene.shaftGroup.visible = false;
      this.prologueScene.setOuterDoorClose(0);
      this.prologueScene.setDropState(0, 0, 0, 0);
      this.factory.setTrenchBreak(0);
      this.applyStageHemiIntensity();
    } else {
      this.enterPrologueGameplay();
    }
    this.emitHud();
  }

  private resetPrologueState() {
    if (!this.prologueMap || !this.prologueScene) return;
    this.prologueMap.resetDynamicState();
    this.prologueTime = 0;
    this.elevatorDropTime = 0;
    this.prologueFuelCollected = false;
    this.prologueGeneratorStarted = false;
    this.prologueElevatorUnlocked = false;
    this.prologueKeypadOpen = false;
    this.prologueKeypadInput = '';
    this.prologueKeypadError = false;
    this.prologueKeypadSuccess = false;
    this.prologueKeypadErrorTimer = 0;
    this.prologueKeypadSuccessTimer = 0;
    this.prologueDoorSlamPlayed = false;
    this.prologueShaftScarePlayed = false;
    this.prologueShaftGroanPlayed = false;
    this.prologueSparkPlayed = false;
    this.prologueCableSnapPlayed = false;
    this.prologueDropImpactPlayed = false;
    this.prologueDropWakePlayed = false;
    this.prologueDropDenisVoicePlayed = false;
    this.prologueSilhouetteTimer = 0;
    this.prologueHasFlashlight = false;
    this.prologueHasRadar = false;
    this.phoneOpen = false;
    this.mapDownloaded = false;
    this.phoneDownloadFlash = 0;
    this.prologueFlPickupAnim = 0;
    this.prologueRadarPickupAnim = 0;
    this.prologueTensionTimer = 18;
    this.prologueNoteReadIds.clear();
    this.prologueTapesPlayed = 0;
    this.prologueScene.clueMeshes.forEach((m) => {
      m.visible = true;
      const halo = m.getObjectByName('clueHalo');
      if (halo) halo.visible = true;
    });
    this.prologueScene.noteMeshes.forEach((m) => {
      m.visible = true;
    });
    this.prologueScene.batteryMeshes.forEach((m) => {
      m.visible = true;
    });
    this.prologueScene.tapeMeshes.forEach((t) => {
      t.ledMat.color.setHex(0xff3b2c);
      t.ledMat.emissive.setHex(0xdf3022);
    });
    this.prologueScene.fuelCanMesh.visible = true;
    this.prologueScene.flashlightPickupMesh.visible = true;
    this.prologueScene.radarPickupMesh.visible = false;
    this.prologueScene.setOuterDoorClose(1);
    this.prologueScene.shaftGroup.visible = false;
    this.prologueScene.elevDoorRig.openProgress = 0;
    this.prologueScene.magDoorRig.openProgress = 0;
    this.prologueScene.updateKeypadScreen('OFF', 'off');
    this.prologueScene.setDropState(0, 0, 0, 0);
    this.prologueScene.refreshClueSheets();
  }

  private enterPrologueGameplay(fromSave = false) {
    this.phase = 'prologue';
    this.pausedFromPhase = 'prologue';
    this.factory.root.visible = false;
    if (this.chaseRig) this.chaseRig.root.visible = false;
    this.denis.root.visible = false;
    this.prologueScene.root.visible = true;
    this.prologueScene.shaftGroup.visible = false;
    this.prologueScene.setOuterDoorClose(1);
    this.prologueScene.setDropState(0, 0, 0, 0);
    this.playerX = this.prologueMap.spawnX;
    this.playerZ = this.prologueMap.spawnZ;
    this.playerEyeY = PLAYER_EYE_STAND;
    this.yaw = this.prologueMap.spawnYaw;
    this.pitch = 0;
    this.crouching = false;
    this.sprinting = false;
    this.sprintToggled = false;
    this.flashLagX = 0;
    this.flashLagY = 0;
    if (!fromSave) {
      this.prologueHasFlashlight = false;
      this.prologueHasRadar = false;
      this.mapDownloaded = false;
      this.phoneOpen = false;
      this.flashlightOn = false;
      this.radarEquipped = false;
      this.battery = 100;
    } else {
      this.flashlightOn = this.prologueHasFlashlight;
      this.radarEquipped = false;
    }
    this.flashlightBounce.intensity = this.flashlightOn ? 3.1 : 0.12;
    this.stamina = 100;
    this.camera.position.set(this.playerX, this.prologueMap.origin.y + this.playerEyeY, this.playerZ);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.camera.fov = this.settings.fov ?? 72;
    this.camera.updateProjectionMatrix();
    if (!fromSave) {
      this.showSubtitle('Завод', 'Темно... Забери фонарь на верстаке у печки справа и осмотри проходную.');
    }
    this.applyStageHemiIntensity();
    this.requestPointerLockSafe();
    this.emitHud();
  }

  private startElevatorDropCutscene() {
    this.phase = 'elevator_drop_cutscene';
    this.elevatorDropTime = 0;
    this.prologueShaftGroanPlayed = false;
    this.prologueSparkPlayed = false;
    this.prologueCableSnapPlayed = false;
    this.prologueDropImpactPlayed = false;
    this.prologueDropWakePlayed = false;
    this.prologueDropDenisVoicePlayed = false;
    this.introVoiceStage = 0;
    this.prologueKeypadOpen = false;
    this.activeNote = null;
    this.keys.clear();
    this.audio.stopPlayerFootsteps();
    this.exitPointerLockSafe();
    // Lock elevator doors visually behind Sanya during descent
    this.prologueMap.setDoorOpen('elevator_door', false);
    this.prologueScene.elevDoorRig.openProgress = 0;
    this.prologueScene.shaftGroup.visible = true;
    this.audio.playElevatorStart();
    this.emitHud();
  }

  private finishElevatorDropToFactory() {
    this.audio.stopCharacterVoice();
    this.lastCutsceneFrame = null;
    this.phase = 'playing';
    this.pausedFromPhase = 'playing';
    this.prologueScene.root.visible = false;
    this.prologueScene.shaftGroup.visible = false;
    this.factory.root.visible = true;
    if (this.chaseRig) this.chaseRig.root.visible = true;
    this.factory.setTrenchBreak(1);
    this.factory.emberParticles.visible = true;
    // Guarantee player enters Main Hall with core gear ready (preserve downloaded map state)
    this.prologueHasFlashlight = true;
    this.prologueHasRadar = false;
    this.phoneOpen = false;
    this.flashlightOn = true;
    this.battery = Math.max(this.battery, 65);
    this.radarEquipped = false;
    try {
      localStorage.removeItem(FactoryGameEngine.PROLOGUE_SAVE_KEY);
    } catch {
      // ignore
    }
    this.playerX = this.map.spawnX;
    this.playerZ = this.map.spawnZ;
    this.playerEyeY = PLAYER_EYE_STAND;
    this.yaw = 0;
    this.pitch = 0;
    this.denisX = this.map.denisSpawnX;
    this.denisZ = this.map.denisSpawnZ;
    this.denis.root.visible = true;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.camera.position.set(this.playerX, this.playerEyeY, this.playerZ);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    if (Math.abs(this.camera.fov - (this.settings.fov ?? 72)) > 0.1) {
      this.camera.fov = this.settings.fov ?? 72;
      this.camera.updateProjectionMatrix();
    }
    this.cullFactoryProps(this.playerX, this.playerZ);
    this.cullAccum = 0;
    this.shadowRedrawAccum = 0;
    this.applyStageHemiIntensity();
    this.showSubtitle('Денчик', 'Ох, Саня... Знал бы ты, что с прошлым слесарем тут случилось.');
    this.requestPointerLockSafe();
    this.emitHud();
  }

  // --- PROLOGUE KEYPAD PUBLIC API ---
  public pressKeypadDigit(digit: string) {
    if (this.phase !== 'prologue' || !this.prologueKeypadOpen || this.prologueKeypadSuccess) return;
    if (!/^\d$/.test(digit)) return;
    this.audio.unlock();
    this.prologueKeypadError = false;
    if (this.prologueKeypadInput.length >= 4) return;
    this.prologueKeypadInput += digit;
    this.audio.playKeypadBeep(Number(digit));
    this.prologueScene.updateKeypadScreen(this.prologueKeypadInput.padEnd(4, '_'), 'ready');
    this.emitHud();
  }

  public clearKeypad() {
    if (this.phase !== 'prologue' || !this.prologueKeypadOpen || this.prologueKeypadSuccess) return;
    this.audio.unlock();
    this.prologueKeypadError = false;
    this.prologueKeypadInput = this.prologueKeypadInput.slice(0, -1);
    this.audio.playKeypadBeep();
    this.prologueScene.updateKeypadScreen(
      this.prologueKeypadInput.length ? this.prologueKeypadInput.padEnd(4, '_') : '----',
      'ready',
    );
    this.emitHud();
  }

  public submitKeypad() {
    if (this.phase !== 'prologue' || !this.prologueKeypadOpen || this.prologueKeypadSuccess) return;
    this.audio.unlock();
    if (this.prologueKeypadInput === this.prologueMap.pinCode) {
      this.prologueKeypadSuccess = true;
      this.prologueKeypadError = false;
      this.prologueKeypadSuccessTimer = 1.1;
      this.prologueElevatorUnlocked = true;
      this.prologueMap.setDoorOpen('elevator_door', true);
      this.prologueScene.updateKeypadScreen('OPEN', 'unlocked');
      this.audio.playKeypadResult(true);
      this.savePrologueProgress();
      this.showSubtitle('Завод', 'Код принят! Двери грузового лифта №13 открываются — зайди внутрь и потяни рычаг спуска.');
    } else {
      this.prologueKeypadError = true;
      this.prologueKeypadErrorTimer = 1.1;
      this.prologueKeypadInput = '';
      this.prologueScene.updateKeypadScreen('ERR!', 'error');
      this.audio.playKeypadResult(false);
    }
    this.emitHud();
  }

  public closeKeypad() {
    if (!this.prologueKeypadOpen) return;
    this.prologueKeypadOpen = false;
    this.prologueKeypadError = false;
    if (this.phase === 'prologue') {
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  private findPrologueInteractable(): { kind: string; id: string; prompt: string } | null {
    const px = this.playerX;
    const pz = this.playerZ;
    let best: { kind: string; id: string; prompt: string; dist: number } | null = null;
    const check = (kind: string, id: string, x: number, z: number, prompt: string, maxDist = 2.65) => {
      const d = Math.hypot(x - px, z - pz);
      if (d <= maxDist && (!best || d < best.dist)) {
        best = { kind, id, prompt, dist: d };
      }
    };

    for (const c of this.prologueMap.clues) {
      check('clue', c.id, c.x, c.z, c.found ? `[E] Перечитать: ${c.title}` : `[E] Изучить: ${c.title}`, 2.65);
    }
    for (const n of this.prologueMap.notes) {
      check('note', n.id, n.x, n.z, `[E] Читать: ${n.title}`, 2.65);
    }
    for (const b of this.prologueMap.batteries) {
      if (!b.collected) check('battery', b.id, b.x, b.z, '[E] Взять батарейку', 2.45);
    }
    for (const t of this.prologueMap.tapes) {
      check('tape', t.id, t.x, t.z, t.played ? `[E] Прослушать снова: ${t.title}` : `[E] Включить: ${t.title}`, 2.65);
    }
    if (!this.prologueHasFlashlight) {
      check('flashlight_pickup', 'flashlight_pickup', this.prologueMap.flashlightPickup.x, this.prologueMap.flashlightPickup.z, '[E] Взять советский фонарь', 2.7);
    }
    if (!this.mapDownloaded) {
      const archivePc = this.prologueMap.props.find((p) => p.id === 'p_a_crt');
      const dispatchPc = this.prologueMap.props.find((p) => p.id === 'p_d_crt1');
      if (archivePc) {
        check('map_terminal', 'p_a_crt', archivePc.x, archivePc.z, '[E] Скачать схему завода на телефон', 2.9);
      }
      if (dispatchPc) {
        check('map_terminal', 'p_d_crt1', dispatchPc.x, dispatchPc.z, '[E] Скачать схему завода на телефон', 2.9);
      }
    }
    if (!this.prologueFuelCollected) {
      check('fuel', 'fuel_can', this.prologueMap.fuelCan.x, this.prologueMap.fuelCan.z, '[E] Взять канистру топлива АИ-92', 2.7);
    }
    check(
      'generator',
      'generator',
      this.prologueMap.generator.x,
      this.prologueMap.generator.z,
      this.prologueGeneratorStarted
        ? '[E] Генератор работает (380В)'
        : this.prologueFuelCollected
        ? '[E] Заправить и запустить генератор'
        : '[E] Осмотреть генератор (нужно топливо)',
      3.0,
    );
    check(
      'keypad',
      'keypad',
      this.prologueMap.keypad.x,
      this.prologueMap.keypad.z,
      this.prologueElevatorUnlocked
        ? '[E] Замок КП-13 разблокирован'
        : this.prologueGeneratorStarted
        ? '[E] Ввести ПИН-код на терминале «КП-13»'
        : '[E] Терминал «КП-13» обесточен',
      2.75,
    );
    if (this.prologueElevatorUnlocked) {
      check(
        'elevator_lever',
        'elevator_lever',
        this.prologueMap.elevatorLever.x,
        this.prologueMap.elevatorLever.z,
        '[E] Потянуть рычаг: «Спуск в Цех −1»',
        3.1,
      );
    }

    return best ? { kind: (best as { kind: string }).kind, id: (best as { id: string }).id, prompt: (best as { prompt: string }).prompt } : null;
  }

  private handlePrologueInteract() {
    const target = this.findPrologueInteractable();
    if (!target) return;

    if (target.kind === 'clue') {
      const c = this.prologueMap.clues.find((item) => item.id === target.id);
      if (!c) return;
      const wasNew = !c.found;
      c.found = true;
      this.prologueNoteReadIds.add(c.id);
      this.phoneOpen = false;
      this.activeNote = {
        id: c.id,
        x: c.x,
        z: c.z,
        rotY: c.rotY,
        zone: c.zone,
        title: c.title,
        author: c.author,
        date: c.date,
        body: c.body,
        read: true,
      };
      this.keys.clear();
      this.isDraggingLook = false;
      this.playerMoveSpeed = 0;
      this.audio.stopPlayerFootsteps();
      this.exitPointerLockSafe();
      this.audio.playPickup('note');
      if (wasNew) {
        const halo = this.prologueScene.clueMeshes.get(c.id)?.getObjectByName('clueHalo');
        if (halo) halo.visible = false;
        this.savePrologueProgress();
        this.showSubtitle('Завод', `Найдена ${c.digitIndex + 1}-я цифра ПИН-кода: [ ${c.digit} ]`);
        // Eerie atmospheric scare in Dispatch when finding the final clue!
        if (c.digitIndex === 3 && !this.prologueShaftScarePlayed) {
          this.prologueShaftScarePlayed = true;
          this.prologueSilhouetteTimer = 2.6;
          this.audio.playDoorSlam();
          this.showSubtitle('Завод', 'Над шахтой что-то тяжело прошагало... Пора спускаться в лифт!', true);
        }
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'flashlight_pickup') {
      this.prologueHasFlashlight = true;
      this.prologueMap.flashlightPickup.collected = true;
      this.prologueScene.flashlightPickupMesh.visible = false;
      this.flashlightOn = true;
      this.battery = 100;
      this.flashWarmup = 1.0;
      this.prologueFlPickupAnim = 1.0;
      this.camShake = Math.max(this.camShake, 0.045);
      this.audio.playEquipmentPickup('flashlight');
      this.savePrologueProgress();
      this.showSubtitle('Завод', 'Найден советский фонарь! [F] — включить/выключить свет.');
      this.emitHud();
      return;
    }

    if (target.kind === 'map_terminal') {
      this.mapDownloaded = true;
      this.phoneDownloadFlash = 1.0;
      this.phoneOpen = true;
      this.cachedPhoneState = null;
      this.audio.playEquipmentPickup('radar');
      this.savePrologueProgress();
      this.emitHud();
      return;
    }

    if (target.kind === 'note') {
      const n = this.prologueMap.notes.find((item) => item.id === target.id);
      if (!n) return;
      n.read = true;
      this.prologueNoteReadIds.add(n.id);
      this.phoneOpen = false;
      this.activeNote = n;
      this.keys.clear();
      this.isDraggingLook = false;
      this.playerMoveSpeed = 0;
      this.audio.stopPlayerFootsteps();
      this.exitPointerLockSafe();
      this.audio.playPickup('note');
      this.savePrologueProgress();
      this.emitHud();
      return;
    }

    if (target.kind === 'battery') {
      const b = this.prologueMap.batteries.find((item) => item.id === target.id);
      if (!b || b.collected) return;
      b.collected = true;
      const m = this.prologueScene.batteryMeshes.get(b.id);
      if (m) m.visible = false;
      this.battery = Math.min(100, this.battery + 45);
      this.audio.playPickup('battery');
      this.savePrologueProgress();
      this.showSubtitle('Завод', 'Взята батарейка (+45% заряда фонаря).');
      this.emitHud();
      return;
    }

    if (target.kind === 'tape') {
      const t = this.prologueMap.tapes.find((item) => item.id === target.id);
      if (!t) return;
      if (!t.played) {
        t.played = true;
        this.prologueTapesPlayed++;
        const rig = this.prologueScene.tapeMeshes.get(t.id);
        if (rig) {
          rig.ledMat.color.setHex(0x69b88a);
          rig.ledMat.emissive.setHex(0x3ba86b);
        }
        this.savePrologueProgress();
      }
      this.showSubtitle('Кассета', t.transcript);
      this.audio.playTapeVoice(t.id, t.transcript, (dur) => {
        this.subtitleTimer = Math.max(this.subtitleTimer, dur);
      });
      this.emitHud();
      return;
    }

    if (target.kind === 'fuel') {
      this.prologueFuelCollected = true;
      this.prologueMap.fuelCan.collected = true;
      this.prologueScene.fuelCanMesh.visible = false;
      this.audio.playPickup('fuse');
      this.savePrologueProgress();
      this.showSubtitle('Завод', 'Взята канистра топлива АИ-92! Отнеси её в Электрощитовую (юг) и запусти генератор.');
      this.emitHud();
      return;
    }

    if (target.kind === 'generator') {
      if (this.prologueGeneratorStarted) {
        this.showSubtitle('Завод', 'Генератор работает на полную. Терминал «КП-13» и Диспетчерская запитаны.');
      } else if (!this.prologueFuelCollected) {
        this.audio.playKeypadResult(false);
        this.showSubtitle('Завод', 'Бачок сухой! Найди канистру топлива АИ-92 в Мастерской к северу отсюда.');
      } else {
        this.prologueGeneratorStarted = true;
        this.prologueMap.setDoorOpen('mag_door', true);
        this.prologueScene.updateKeypadScreen('----', 'ready');
        this.audio.playGeneratorStart();
        this.audio.playMagUnlock();
        this.camShake = Math.max(this.camShake, 0.09);
        this.applyStageHemiIntensity();
        this.savePrologueProgress();
        this.showSubtitle('Завод', 'Генератор запущен! Питание на «КП-13» подано, магнитный замок Диспетчерской (север) открыт!');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'keypad') {
      if (this.prologueElevatorUnlocked) {
        this.showSubtitle('Завод', 'Лифт уже открыт — зайди в кабину и потяни рычаг спуска.');
        return;
      }
      if (!this.prologueGeneratorStarted) {
        this.audio.playKeypadResult(false);
        this.showSubtitle('Завод', 'Терминал «КП-13» обесточен! Запусти генератор в Электрощитовой на западе.');
        return;
      }
      this.phoneOpen = false;
      this.prologueKeypadOpen = true;
      this.prologueKeypadInput = '';
      this.prologueKeypadError = false;
      this.prologueKeypadSuccess = false;
      this.keys.clear();
      this.isDraggingLook = false;
      this.playerMoveSpeed = 0;
      this.audio.stopPlayerFootsteps();
      this.audio.playFlashlightClick();
      this.exitPointerLockSafe();
      this.emitHud();
      return;
    }

    if (target.kind === 'elevator_lever') {
      this.startElevatorDropCutscene();
    }
  }

  private getPrologueObjectiveText(): string {
    const found = this.prologueMap.clues.filter((c) => c.found).length;
    if (this.prologueElevatorUnlocked) {
      return 'Зайдите в грузовой лифт №13 и потяните рычаг спуска [E]';
    }
    if (!this.prologueHasFlashlight) {
      return 'Подберите фонарь на ящике у печки справа [E]';
    }
    if (!this.prologueFuelCollected && !this.prologueGeneratorStarted) {
      return `Найдите топливо в Мастерской и соберите цифры кода (${found}/4)`;
    }
    if (this.prologueFuelCollected && !this.prologueGeneratorStarted) {
      return `Запустите генератор в Электрощитовой (цифры кода: ${found}/4)`;
    }
    if (found < 4) {
      return `Найдите оставшиеся цифры ПИН-кода (${found}/4) — Диспетчерская открыта`;
    }
    return 'Введите 4-значный ПИН-код на терминале «КП-13» у лифта №13';
  }

  private getDevZones(): Array<{ id: ZoneId; label: string; x: number; z: number }> {
    if (this.devZonesCache) return this.devZonesCache;
    const sums = new Map<ZoneId, { sx: number; sz: number; count: number }>();
    const w = this.map.width;
    const h = this.map.height;
    const minCx = this.map.minCx;
    const minCz = this.map.minCz;
    for (let iz = 0; iz < h; iz++) {
      for (let ix = 0; ix < w; ix++) {
        const idx = iz * w + ix;
        if (this.map.walls[idx]) continue;
        const zone = this.map.zones[idx];
        const wx = (minCx + ix) * this.map.cellSize;
        const wz = (minCz + iz) * this.map.cellSize;
        if (this.map.isSolidWorld(wx, wz, 0.35)) continue;
        const cur = sums.get(zone) ?? { sx: 0, sz: 0, count: 0 };
        cur.sx += wx;
        cur.sz += wz;
        cur.count++;
        sums.set(zone, cur);
      }
    }
    const list: Array<{ id: ZoneId; label: string; x: number; z: number }> = [];
    sums.forEach((v, id) => {
      if (v.count === 0) return;
      const cx = v.sx / v.count;
      const cz = v.sz / v.count;
      const safe = this.map.isSolidWorld(cx, cz, 0.35)
        ? this.map.resolveSolidOverlap(cx, cz, 0.5)
        : { x: cx, z: cz };
      list.push({ id, label: ZONE_LABELS[id] ?? id, x: safe.x, z: safe.z });
    });
    list.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    this.devZonesCache = list;
    return list;
  }

  private applyDevLighting(enabled: boolean) {
    if (enabled) {
      if (this.devSavedEnvIntensity === null) {
        this.devSavedEnvIntensity = this.scene.environmentIntensity;
      }
      this.hemiLight.color.setHex(0xfff6e8);
      this.hemiLight.groundColor.setHex(0xb8afa0);
      this.hemiLight.intensity = 2.65;
      this.scene.environmentIntensity = 1.65;
      this.renderer.toneMappingExposure = 1.38;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = 0.0022;
      }
      this.camera.far = 160;
      this.camera.updateProjectionMatrix();
    } else {
      if (this.devSavedEnvIntensity !== null) {
        this.scene.environmentIntensity = this.devSavedEnvIntensity;
        this.devSavedEnvIntensity = null;
      }
      this.renderer.toneMappingExposure = THREE.MathUtils.clamp(this.settings.brightness ?? 1.0, 0.7, 1.6) * 0.88;
      this.hemiLight.color.setHex(0x3f3020);
      this.hemiLight.groundColor.setHex(0x120d09);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = 0.023;
      }
      if (this.camera.far !== 130) {
        this.camera.far = 130;
        this.camera.updateProjectionMatrix();
      }
      this.applyStageHemiIntensity();
    }
  }

  public startDevMode() {
    this.audio.unlock();
    this.resetWorldState();
    this.keys.clear();
    this.devMode = true;
    this.devNoclip = false;
    this.devFullbright = true;
    this.powerRestored = true;
    this.blastDoorsOpen = true;
    this.secretDoorOpen = true;
    this.eastUnlocked = true;
    this.puzzleEntered = true;
    this.puzzleSolved = true;
    this.gateOpen = true;
    this.chaseDone = true;
    this.denisKilled = true;
    this.denis.root.visible = false;
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.factory.setTrenchBreak(1);
    for (const bd of this.map.blastDoors) {
      this.map.setBlastDoorOpen(bd.id, true);
    }
    for (const cd of this.map.compartmentDoors) {
      this.map.setCompartmentDoorOpen(cd.id, true, false);
    }
    this.map.setExitGateOpen(true);
    this.map.rebuildNavGrid();
    this.factory.blastDoorRigs.forEach((d) => {
      d.beaconMat.emissive.setHex(0x52eb94);
    });
    this.deadBulbs.clear();
    this.blackoutTimer = 0;
    this.playerX = 14.5 * this.map.cellSize;
    this.playerZ = 18.0 * this.map.cellSize;
    this.playerEyeY = PLAYER_EYE_STAND;
    this.yaw = 0;
    this.pitch = 0;
    this.applyDevLighting(true);
    this.phase = 'playing';
    this.showSubtitle('Завод', 'Режим осмотра (Dev): L — свет, V — сквозь стены/полёт (Space/C — высота).');
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public toggleDevFullbright() {
    if (!this.devMode) return;
    this.devFullbright = !this.devFullbright;
    this.applyDevLighting(this.devFullbright);
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public toggleDevNoclip() {
    if (!this.devMode) return;
    this.devNoclip = !this.devNoclip;
    if (!this.devNoclip) {
      this.playerEyeY = PLAYER_EYE_STAND;
      if (this.map.isSolidWorld(this.playerX, this.playerZ, PLAYER_RADIUS)) {
        const safe = this.map.resolveSolidOverlap(this.playerX, this.playerZ, PLAYER_RADIUS);
        this.playerX = safe.x;
        this.playerZ = safe.z;
      }
    }
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public teleportToZone(zoneId: ZoneId) {
    if (!this.devMode) return;
    const target = this.getDevZones().find((z) => z.id === zoneId);
    if (!target) return;
    this.playerX = target.x;
    this.playerZ = target.z;
    if (!this.devNoclip) this.playerEyeY = PLAYER_EYE_STAND;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public cycleCctvCamera(delta: number) {
    if (!this.cctvActive) return;
    const count = this.factory.cctvCameras.length;
    if (count === 0) return;
    this.cctvCameraIndex = (this.cctvCameraIndex + delta + count) % count;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public selectCctvCamera(index: number) {
    if (!this.cctvActive) return;
    const count = this.factory.cctvCameras.length;
    if (index < 0 || index >= count) return;
    this.cctvCameraIndex = index;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public exitCctv() {
    if (!this.cctvActive) return;
    this.cctvActive = false;
    this.cctvDenisVisible = false;
    this.cctvScareTimer = 0;
    this.cullFactoryProps(this.playerX, this.playerZ);
    this.audio.playFlashlightClick();
    if (this.phase === 'playing' && !this.activeNote && !this.mapExpanded) {
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  public triggerChasePrompt() {
    if ((this.phase !== 'chase' && this.phase !== 'playing') || !this.chasePrompt || this.chasePrompt.status !== 'active') return;
    const id = this.chasePrompt.id;
    this.chasePromptHandled.add(id);
    this.chasePrompt = { ...this.chasePrompt, status: 'hit', progress: 1 };
    this.chasePromptResultTimer = 0.85;
    this.chaseHits += 1;
    this.chaseDenisOffset = Math.max(-2.6, this.chaseDenisOffset - 1.35);
    this.chaseStumbleShake = 0.14;
    if (this.phase === 'playing') {
      // Physical stun halt in place — zero artificial teleport/warp!
      this.denisStunTimer = Math.max(this.denisStunTimer, 2.1);
      this.denisPath = [];
      this.camShake = Math.max(this.camShake, 0.16);
      this.stamina = Math.min(100, this.stamina + 26);
    }
    const station = CHASE_QTE_STATIONS.find((s) => s.id === id);
    const fxZ =
      this.phase === 'playing' && station
        ? station.fxLocalZ
        : Math.min(118, this.camera.position.z + 2.0);
    // Procedural SFX + sparks ONLY (no voiceover!)
    if (id === 'steam') {
      this.audio.playSteamRelease();
      this.triggerChaseSparks(0, 1.6, fxZ, 34);
      this.showSubtitle('Завод', 'Пар ударил в проход — Денис притормозил!', false);
    } else if (id === 'bolt') {
      this.audio.playGrateClank(true);
      this.audio.playSparkBurst(0.85);
      this.triggerChaseSparks(0.3, 1.25, fxZ, 38);
      this.showSubtitle('Завод', 'Болт срикошетил от трубы — выиграны секунды!', false);
    } else {
      if (this.phase === 'playing') this.chaseShutterJammed = true;
      this.audio.playDoorSlam();
      this.audio.playSparkBurst(0.95);
      this.triggerChaseSparks(0, 2.2, fxZ, 44);
      this.showSubtitle('Завод', 'Затвор сбит — рывок к гермодвери!', false);
    }
    this.emitHud();
  }

  public restartFromCheckpoint() {
    if (this.getChallenges().ironman) return;
    this.audio.unlock();
    this.clearPowerOnTimer();
    this.keys.clear();
    this.isDraggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.touchHoldBreath = false;
    this.hidingLocker = null;
    this.holdingBreath = false;
    this.breathExhausted = false;
    this.soundEvents = [];
    this.denisDoorBreachId = null;
    this.denisFlashlightCooldown = 0;
    this.pressOverloadArmed = false;
    for (const sv of this.factory.steamValves) {
      sv.cooldown = 0;
      sv.burstTimer = 0;
      sv.barrierGroup.visible = false;
      sv.ledMat.emissive.setHex(0x22c55e);
      for (const pm of sv.puffMats) pm.opacity = 0;
    }
    for (const cd of this.map.compartmentDoors) {
      cd.breachProgress = 0;
    }
    this.breathLeft = 100;
    this.stamina = 100;
    this.battery = Math.max(this.battery, 85);
    this.flashlightOn = true;
    this.activeNote = null;
    this.mapExpanded = false;
    this.phoneOpen = false;
    this.subtitle = null;
    this.subtitleTimer = 0;
    this.camShake = 0;
    this.camRoll = 0;
    this.flashLagX = 0;
    this.flashLagY = 0;
    this.footDip = 0;
    this.strafeInput = 0;
    this.flashWarmup = 0;
    this.actionKickPitch = 0;
    this.flashlight.position.set(0.24, -0.22, -0.64);
    this.flashlight.target.position.set(0, -0.06, -10);
    this.denisLunge = 0;
    this.denisAlertTimer = 0;
    this.denisPathTimer = 0;
    this.denisDanger = 0;
    this.denisState = 'patrol';
    this.denisSuspicion = 0;
    this.denisStalkTimer = 0;
    this.denisScanPauseTimer = 0;
    this.denisDirector = createDenisDirectorState();
    this.denis.root.visible = true;
    this.denis.setDefeated(false);
    this.jumpscareTime = 0;
    this.jumpscareFlash = 0;
    this.jumpscareSlap = 0;
    this.jumpscareSlapPlayed = false;
    this.jumpscareThudPlayed = false;
    this.jumpscareLight.intensity = 0;
    this.jumpscareRimLight.intensity = 0;
    this.camera.near = 0.08;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.audio.stopCharacterVoice();
    this.audio.stopTapeVoice();
    this.audio.setTapeDucked(false);

    if (this.checkpointStage === 'east') {
      this.resetEastWingFinaleState();
      const sp = this.map.cellToWorld(43.8 + CHASE_SHIFT, 15.5);
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.yaw = -Math.PI / 2;
      this.denisX = (53.5 + CHASE_SHIFT) * this.map.cellSize;
      this.denisZ = 5.5 * this.map.cellSize;
      this.denisForm = 'monster';
      this.denis.setTransform(1);
      this.denisSuspicion = 0;
      this.denisStunTimer = 0;
      this.denisState = 'patrol';
      this.showSubtitle('Завод', 'Контрольная точка: начало Восточного крыла. Финал — с одного захода!');
    } else if (this.checkpointStage === 'puzzle') {
      const sp = this.map.cellToWorld(32.5 + CHASE_SHIFT, 15.5);
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.yaw = -Math.PI / 2;
      this.denisForm = 'monster';
      this.denis.setTransform(1);
      this.showSubtitle('Завод', 'Контрольная точка: Узел КИПиА. Здесь Денис не достанет.');
    } else {
      this.resetWorldState();
    }

    this.denisPath = [];
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.phase = 'playing';
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public skipCutscene() {
    if (this.phase === 'prologue_cutscene') {
      this.lastCutsceneFrame = null;
      this.enterPrologueGameplay();
      return;
    }
    if (this.phase === 'elevator_drop_cutscene') {
      this.finishElevatorDropToFactory();
      return;
    }
    if (this.phase === 'chase') {
      this.finishChaseSequence();
      return;
    }
    if (this.phase === 'descent_cutscene') {
      this.lastDescentFrame = null;
      this.camera.fov = this.settings.fov ?? 72;
      this.camera.updateProjectionMatrix();
      this.triggerEscaped(this.activeEndingId);
      return;
    }
  }

  private startChaseSequence() {
    if (!this.chaseRig || this.chaseDone) return;
    this.chaseDone = true;
    this.phase = 'chase';
    this.chaseTime = 0;
    this.chaseStepTimer = 0.25;
    this.chaseHeartTimer = 0.4;
    this.chaseCuesFired.clear();
    this.hidingLocker = null;
    this.keys.clear();
    this.audio.stopPlayerFootsteps();
    this.audio.stopCharacterVoice();
    this.audio.playPowerCut();
    this.audio.playBulbPop();
    this.factory.root.visible = false;
    this.chaseRig.root.visible = true;
    this.denis.setTransform(1);
    this.denis.root.visible = false;
    this.scene.fog = new THREE.FogExp2(0x160404, 0.036);
    this.hemiLight.color.setHex(0x6e1a18);
    this.hemiLight.intensity = 0.34;
    this.showSubtitle('Завод', CHASE_TRIGGER_LINE, true);
    this.emitHud();
  }

  private triggerChaseSparks(x: number, y: number, z: number, count = 35) {
    if (!this.chaseRig) return;
    const { sparkPos, sparkVel, sparkLife, sparkParticles } = this.chaseRig;
    const n = sparkLife.length;
    let spawned = 0;
    for (let i = 0; i < n && spawned < count; i++) {
      if (sparkLife[i] <= 0) {
        sparkPos[i * 3] = x + (Math.random() - 0.5) * 1.6;
        sparkPos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.6;
        sparkPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.8;
        sparkVel[i * 3] = (Math.random() - 0.5) * 7.5;
        sparkVel[i * 3 + 1] = 1.5 + Math.random() * 5.2;
        sparkVel[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
        sparkLife[i] = 0.45 + Math.random() * 0.55;
        spawned++;
      }
    }
    (sparkParticles.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  private finishChaseSequence() {
    if (this.chaseRig) {
      this.chaseRig.root.visible = true;
    }
    this.factory.root.visible = true;
    this.lastChaseFrame = null;
    this.puzzleEntered = true;
    this.checkpointStage = 'puzzle';
    this.map.setBlastDoorOpen('door_chase_entry', false);
    this.map.setBlastDoorOpen('door_chase_in', false);
    this.map.rebuildNavGrid();
    this.factory.blastDoorRigs.forEach((d) => {
      if (d.id === 'door_chase_entry' || d.id === 'door_chase_in') d.beaconMat.emissive.setHex(0xe62d22);
    });
    // Place Sanya cleanly inside Узел КИПиА doorway facing East into the sanctuary!
    this.playerX = (32.6 + CHASE_SHIFT) * this.map.cellSize;
    this.playerZ = 15.5 * this.map.cellSize;
    this.playerEyeY = PLAYER_EYE_STAND;
    this.yaw = -Math.PI / 2;
    this.pitch = 0.02;
    this.camera.fov = this.settings.fov ?? 72;
    this.camera.rotation.order = 'YXZ';
    this.camera.updateProjectionMatrix();
    this.playerBody.handGroup.rotation.set(0, 0, 0);
    this.playerBody.handGroup.position.set(0, 0, 0);
    this.denisDanger = 0;
    this.denisState = 'patrol';
    this.denis.root.visible = true;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.scene.fog = new THREE.FogExp2(0x090705, 0.022);
    this.hemiLight.intensity = 0.18 + this.getEasyAmbientBoost() * 0.6;
    this.hemiLight.color.setHex(0x463626);
    this.phase = 'playing';
    this.audio.playDoorSlam();
    this.audio.playBreathPuff(true);
    this.showSubtitle('Завод', PUZZLE_LOCKED_IN_LINE, false);
    this.saveProgress();
    this.requestPointerLockSafe();
    this.emitHud();
  }

  private startTransformCutscene() {
    this.transformTriggered = true;
    this.phase = 'transform';
    this.transformTime = 0;
    this.hidingLocker = null;
    this.keys.clear();
    this.audio.stopCharacterVoice();
    this.audio.playTransformRoar();
    this.scene.fog = new THREE.FogExp2(0x160606, 0.03);
    this.hemiLight.color.setHex(0x88322c);
    this.hemiLight.intensity = 0.56;
    this.emitHud();
  }

  private finishTransformCutscene() {
    this.denisForm = 'monster';
    this.denis.setTransform(1);
    const hall = this.map.cellToWorld(14.5, 16.2);
    this.denisX = hall.x;
    this.denisZ = hall.z;
    this.denisState = 'patrol';
    this.denisSuspicion = 0;
    this.denisStalkTimer = 0;
    this.denisDirector = createDenisDirectorState();
    this.denis.root.visible = true;
    this.denisPath = [];
    this.denisDanger = 0.65;
    this.phase = 'playing';
    this.showSubtitle('Монстр Денис', 'ИДИ СЮДА, САНЯ! РАЗОРВУ!', true);
    this.requestPointerLockSafe();
    this.emitHud();
  }

  private triggerPlayableChase() {
    if (this.chaseDone) return;
    this.chaseDone = true;
    this.chaseFatalMistake = false;
    this.chasePromptHandled.clear();
    this.chasePrompt = null;
    this.chasePromptResultTimer = 0;
    this.chaseHits = 0;
    this.chaseShutterJammed = false;
    this.chaseStumbleShake = 0;
    // Fixed deterministic safe branch (no RNG): LEFT (north) bends to exit, RIGHT (south) is the decoy dead end!
    const forkSafeSide: ChaseForkSide = 'left';
    this.map.setChaseForkSafeSide(forkSafeSide);
    this.chaseRig?.setForkSafeSide(forkSafeSide);
    // Pure real-time gameplay chase inside the real 116m tunnel: NO cutscene, NO camera hijack, NO teleport!
    if (this.chaseRig) {
      this.chaseRig.root.visible = true;
      this.chaseRig.shutterPanel.position.y = 4.9;
    }
    this.denisForm = 'monster';
    this.denis.setTransform(1);
    this.denis.root.visible = true;
    // Spawn Monster Denis right behind Sanya inside the corridor entrance so the player sprints straight down the tunnel!
    const spawnX = Math.max(CHASE_START_X - 10.5, this.playerX - 10.5);
    const spawnZ = CHASE_CENTER_Z;
    this.denisX = spawnX;
    this.denisZ = spawnZ;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denisState = 'hunt';
    this.denisDanger = 0.96;
    this.denisSuspicion = 1.0;
    this.denisStunTimer = 0;
    this.denisPath = [];
    this.denisAlertTimer = 36.0;
    this.alertDenis(this.playerX, this.playerZ, true, 'breaker', 1.0);
    // Keep both chase blast doors wide open with bright green beacons guiding player straight into Узел КИПиА
    this.map.setBlastDoorOpen('door_chase_entry', true);
    this.map.setBlastDoorOpen('door_chase_in', true);
    this.map.rebuildNavGrid();
    this.factory.blastDoorRigs.forEach((d) => {
      if (d.id === 'door_chase_entry' || d.id === 'door_chase_in') d.beaconMat.emissive.setHex(0x52eb94);
    });
    // Burst sparks from the torn ceiling grate directly ahead as the chase begins
    this.triggerChaseSparks(0, 3.8, 12, 42);
    // Adrenaline stamina surge so player can immediately sprint east on both PC and mobile
    this.stamina = Math.max(this.stamina, 100);
    this.camShake = Math.max(this.camShake, 0.24);
    this.scene.fog = new THREE.FogExp2(0x1a0605, 0.017);
    this.hemiLight.color.setHex(0x82241d);
    this.hemiLight.intensity = 0.36 + this.getEasyAmbientBoost() * 0.45;
    this.audio.playPowerCut();
    this.audio.playBulbPop();
    this.audio.playTransformRoar();
    this.showSubtitle(
      'Завод',
      this.isTouchHardware
        ? 'ПОГОНЯ! Беги по туннелю к зелёному шлюзу Узла КИПиА — нажимай на ловушки!'
        : 'ПОГОНЯ! Беги по туннелю к зелёному шлюзу Узла КИПиА — жми [E] на ловушках!',
      true,
    );
    this.emitHud();
  }

  public pauseGame() {
    if (this.phase !== 'playing' && this.phase !== 'prologue') return;
    if (this.cctvActive) {
      this.cctvActive = false;
      this.cctvDenisVisible = false;
      this.cctvScareTimer = 0;
      this.cullFactoryProps(this.playerX, this.playerZ);
    }
    this.pausedFromPhase = this.phase;
    this.prologueKeypadOpen = false;
    this.phoneOpen = false;
    this.playerBody?.hidePhoneImmediate();
    this.phase = 'paused';
    this.keys.clear();
    this.holdingBreath = false;
    this.touchHoldBreath = false;
    this.touchSprint = false;
    this.playerMoveSpeed = 0;
    this.audio.stopPlayerFootsteps();
    this.audio.setTapeDucked(true);
    this.exitPointerLockSafe();
    this.emitHud();
  }

  private systemPaused = false;

  public setSystemPaused(paused: boolean) {
    this.systemPaused = paused;
    if (paused) {
      this.onWindowBlur();
      if (this.phase === 'playing' || this.phase === 'prologue') {
        this.pauseGame();
      }
      this.audio.setSystemMuted(true);
    } else if (!document.hidden) {
      this.audio.setSystemMuted(false);
    }
  }

  public resumeGame() {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.audio.setTapeDucked(false);
    this.activeNote = null;
    this.phase = this.pausedFromPhase;
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public closeNote() {
    if (this.activeNote?.title === 'Дневник Сани') {
      this.audio.stopCharacterVoice();
    }
    this.activeNote = null;
    if (this.phase === 'playing' || this.phase === 'prologue') {
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  public returnToMenu() {
    this.exitPointerLockSafe();
    this.playerBody?.hidePhoneImmediate();
    this.resetWorldState();
    this.phase = 'menu';
    this.emitHud();
  }

  public toggleRadarMode() {
    this.radarMode = this.radarMode === 'radar' ? 'map' : 'radar';
    this.emitHud();
  }

  public toggleRadarTargetMode() {
    this.radarTargetMode = this.radarTargetMode === 'all' ? 'denis' : 'all';
    this.lastRadarBlipsTime = -1;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public toggleMapExpanded() {
    if (this.phase !== 'playing' && this.phase !== 'prologue') return;
    if (this.activeNote || this.prologueKeypadOpen || this.hidingLocker) return;
    if (this.chasePrompt?.status === 'active') return;
    if (this.cctvActive) {
      this.cctvActive = false;
      this.cctvDenisVisible = false;
      this.cctvScareTimer = 0;
      this.cullFactoryProps(this.playerX, this.playerZ);
    }
    this.mapExpanded = false;
    this.phoneOpen = !this.phoneOpen;
    this.audio.playFlashlightClick();
    if (this.phoneOpen && !this.mapDownloaded) {
      this.showSubtitle(
        'Завод',
        this.phase === 'prologue'
          ? 'Схема не загружена — найдите терминал в Архиве или Диспетчерской.'
          : 'Схема не загружена — скачайте её с терминала у пульта видеонаблюдения.',
      );
    }
    this.emitHud();
  }

  public setTouchMove(x: number, z: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  public addTouchLook(dx: number, dy: number) {
    if (
      (this.phase !== 'playing' && this.phase !== 'prologue') ||
      this.activeNote ||
      this.mapExpanded ||
      this.cctvActive ||
      this.prologueKeypadOpen
    ) {
      return;
    }
    const sens = 0.0062 * this.settings.sensitivity;
    this.applyLookDelta(dx * sens, dy * sens);
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public setTouchHoldBreath(active: boolean) {
    this.touchHoldBreath = active;
  }

  public toggleFlashlight() {
    if (
      (this.phase !== 'playing' && this.phase !== 'prologue') ||
      this.activeNote ||
      this.cctvActive ||
      this.mapExpanded ||
      this.prologueKeypadOpen
    ) return;
    if (this.phase === 'prologue' && !this.prologueHasFlashlight) {
      this.showSubtitle('Завод', 'У тебя пока нет фонаря — забери его на ящике у печки в вестибюле.');
      return;
    }
    const nowMs = performance.now();
    if (nowMs < this.flashlightToggleLockUntil) return;
    this.flashlightToggleLockUntil = nowMs + 165;
    this.audio.unlock();
    if (this.battery > 0.5) {
      this.flashlightOn = !this.flashlightOn;
      if (this.flashlightOn) this.flashWarmup = 1.0;
      this.audio.playFlashlightClick();
    }
  }

  public toggleCrouch() {
    if ((this.phase !== 'playing' && this.phase !== 'prologue') || this.hidingLocker || this.cctvActive || this.mapExpanded || this.prologueKeypadOpen) return;
    this.crouching = !this.crouching;
  }

  public playUiSound(kind: 'click' | 'toggle_on' | 'toggle_off' | 'tab' | 'tick') {
    this.audio.unlock();
    this.audio.playUiSound(kind);
  }

  public updateSettings(next: GameSettings) {
    const safeFov = THREE.MathUtils.clamp(Number.isFinite(next.fov) ? next.fov : 72, 60, 100);
    const safeBrightness = THREE.MathUtils.clamp(Number.isFinite(next.brightness) ? next.brightness : 1.0, 0.7, 1.6);
    const safeRenderScale = THREE.MathUtils.clamp(Number.isFinite(next.renderScale) ? next.renderScale : 1.0, 0.5, 1.25);
    const safeSens = THREE.MathUtils.clamp(Number.isFinite(next.sensitivity) ? next.sensitivity : 1.0, 0.3, 2.5);
    const safeHeadBob = THREE.MathUtils.clamp(Number.isFinite(next.headBob) ? next.headBob : 1.0, 0, 1.5);
    const safeGrain = THREE.MathUtils.clamp(Number.isFinite(next.filmGrain) ? next.filmGrain : 0, 0, 1);
    const safeVignette = THREE.MathUtils.clamp(Number.isFinite(next.vignette) ? next.vignette : 0.45, 0, 1);
    const safeDiff =
      next.difficulty === 'easy' || next.difficulty === 'nightmare' ? next.difficulty : 'normal';
    const safeStyle =
      next.visualStyle === 'bodycam' || next.visualStyle === 'retro_ps1' ? next.visualStyle : 'clean';

    this.settings = {
      ...next,
      visualStyle: safeStyle,
      fov: safeFov,
      brightness: safeBrightness,
      renderScale: safeRenderScale,
      sensitivity: safeSens,
      headBob: safeHeadBob,
      filmGrain: safeGrain,
      vignette: safeVignette,
      difficulty: safeDiff,
      challenges: {
        noRadar: Boolean(next.challenges?.noRadar),
        ironman: Boolean(next.challenges?.ironman),
        speedrun: Boolean(next.challenges?.speedrun),
      },
    };
    if (this.settings.challenges?.noRadar) {
      this.radarEquipped = false;
    }

    if (next.sprintMode === 'hold') {
      this.sprintToggled = false;
    }

    this.audio.setVolume(next.volume);
    this.audio.setAmbienceVolume(next.ambienceVolume);
    this.audio.setVoiceEnabled(next.voiceEnabled);
    this.audio.setRadarPingEnabled(false);
    this.audio.setHeartbeatEnabled(next.heartbeatEnabled);

    if (this.devMode && this.devFullbright) {
      this.applyDevLighting(true);
    } else {
      this.renderer.toneMappingExposure = safeBrightness * 0.88;
      if (this.phase !== 'transform' && this.phase !== 'chase') {
        this.applyStageHemiIntensity();
      }
    }

    if (this.phase === 'menu' || this.phase === 'playing' || this.phase === 'paused') {
      this.camera.fov = safeFov;
      this.camera.updateProjectionMatrix();
    }

    if (!this.isSoftwareGl) {
      const pr = this.getTargetPixelRatio();
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.renderer.setPixelRatio(pr);
      const allowShadow =
        !this.isTouchHardware &&
        this.settings.shadowsEnabled &&
        next.quality !== 'low';
      this.renderer.shadowMap.enabled = allowShadow;
      this.flashlight.castShadow = allowShadow;
      if (allowShadow) {
        this.renderer.shadowMap.needsUpdate = true;
      }
      if (this.composer) {
        this.composer.setPixelRatio(pr);
        this.composer.setSize(w, h);
      }
      if (this.bloomPass) {
        this.bloomPass.enabled = this.shouldEnableBloom();
        this.bloomPass.strength = 0.07;
      }
      if (this.postPass) {
        this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
        this.postPass.uniforms.uSharp.value = 0.0;
        this.postPass.uniforms.uGrain.value = safeGrain;
        this.postPass.uniforms.uVignette.value = safeVignette;
        this.postPass.uniforms.uFisheye.value = next.fisheye ? 1.0 : 0.0;
        this.postPass.uniforms.uStyleMode.value = this.getStyleModeNumber();
      }
    }

    this.emitHud();
  }

  public triggerInteract() {
    if (this.activeNote || this.prologueKeypadOpen) return;
    if (this.phase === 'playing' && this.chasePrompt?.status === 'active') {
      this.audio.unlock();
      this.triggerChasePrompt();
      return;
    }
    if (this.phase === 'prologue') {
      this.audio.unlock();
      this.handlePrologueInteract();
      return;
    }
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.handleInteract();
  }

  public triggerShout() {
    if (this.phase !== 'playing' || this.hidingLocker || this.cctvActive || this.mapExpanded || this.shoutCooldown > 0) return;
    this.audio.unlock();
    this.shoutCooldown = SHOUT_COOLDOWN_SEC;
    this.actionKickPitch = 0.032;
    this.camShake = Math.max(this.camShake, 0.045);
    const line = SANYA_SHOUT_LINES[Math.floor(Math.random() * SANYA_SHOUT_LINES.length)];
    this.showSubtitle('Саня', line);
    this.noiseLevel = 1.0;
    this.alertDenis(this.playerX, this.playerZ, true, 'shout', 1.0);
  }

  public requestPointerLockSafe() {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag-look / arrow keys still work smoothly
    }
  }

  private exitPointerLockSafe() {
    try {
      if (document.pointerLockElement) document.exitPointerLock?.();
    } catch {
      // Ignore
    }
  }

  private getDenisSpeaker(): 'Денчик' | 'Монстр Денис' {
    return this.denisForm === 'monster' ? 'Монстр Денис' : 'Денчик';
  }

  private getSpatialAudioHints(wx: number, wz: number): { pan: number; occluded: boolean } {
    const dx = wx - this.playerX;
    const dz = wz - this.playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return { pan: 0, occluded: false };
    // Camera right vector for YXZ rotation yaw around Y (forward = -sin(yaw), -cos(yaw))
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const dotRight = (dx * rx + dz * rz) / dist;
    const closeFade = Math.min(1, dist / 2.6);
    const pan = THREE.MathUtils.clamp(dotRight * 0.88 * closeFade, -0.88, 0.88);
    const occluded =
      dist > 1.8 &&
      this.phase === 'playing' &&
      !this.map.hasLineOfSight(this.playerX, this.playerZ, wx, wz);
    return { pan, occluded };
  }

  private showSubtitle(
    speaker: 'Денчик' | 'Монстр Денис' | 'Саня' | 'Кассета' | 'Завод',
    text: string,
    urgent = false,
  ) {
    if (!this.settings.subtitlesEnabled && speaker !== 'Завод' && speaker !== 'Кассета') return;
    this.subtitle = { speaker, text, urgent };
    // Comfortable Russian reading duration (kept alive even longer when MP3 reports exact duration!)
    const maxDur = speaker === 'Кассета' ? 24.0 : 12.0;
    this.subtitleTimer = Math.max(4.6, Math.min(maxDur, text.length * 0.12));
    if (speaker === 'Денчик' || speaker === 'Монстр Денис' || speaker === 'Саня') {
      const dist =
        speaker === 'Саня'
          ? 0
          : this.phase === 'caught' || this.phase === 'jumpscare'
          ? 0.12
          : Math.min(1, Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ) / 36);
      const spatial =
        speaker === 'Саня' || this.phase === 'caught' || this.phase === 'jumpscare'
          ? undefined
          : this.getSpatialAudioHints(this.denisX, this.denisZ);
      this.audio.speak(
        text,
        speaker,
        (dur) => {
          this.subtitleTimer = Math.max(4.2, dur);
        },
        undefined,
        dist,
        spatial,
      );
    }
  }

  // --- EVENTS ---
  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const pr = this.renderer.getPixelRatio();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.25)), Math.max(1, Math.floor(h * 0.25)));
    }
    if (this.postPass) {
      this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (
      (this.phase === 'chase' || (this.phase === 'playing' && this.chasePrompt?.status === 'active')) &&
      e.code === 'KeyE' &&
      !e.repeat
    ) {
      this.triggerChasePrompt();
      return;
    }

    if (
      (this.phase === 'prologue_cutscene' || this.phase === 'elevator_drop_cutscene' || this.phase === 'chase' || this.phase === 'descent_cutscene') &&
      (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')
    ) {
      this.skipCutscene();
      return;
    }

    if (this.prologueKeypadOpen) {
      // Handled cleanly by KeypadOverlay window listener
      return;
    }

    if (this.cctvActive) {
      if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'KeyP') {
        this.exitCctv();
      } else if (e.code === 'KeyM' && !e.repeat) {
        this.toggleMapExpanded();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.cycleCctvCamera(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.cycleCctvCamera(1);
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phoneOpen && e.code === 'Escape') {
        this.toggleMapExpanded();
        return;
      }
      if (this.activeNote) {
        this.closeNote();
        return;
      }
      if (this.phase === 'playing' || this.phase === 'prologue') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (this.phase === 'prologue') {
      if (e.code === 'KeyE') {
        if (this.activeNote) this.closeNote();
        else this.handlePrologueInteract();
        return;
      }
      if (this.activeNote) return;
      if (e.code === 'KeyF' && !e.repeat) {
        this.toggleFlashlight();
      } else if (e.code === 'KeyM' && !e.repeat) {
        this.toggleMapExpanded();
      } else if (e.code === 'KeyC' && this.settings.crouchMode === 'toggle' && !e.repeat) {
        this.crouching = !this.crouching;
        if (this.crouching) this.sprintToggled = false;
      } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.settings.sprintMode === 'toggle' && !e.repeat) {
        this.sprintToggled = !this.sprintToggled;
        if (this.sprintToggled) this.crouching = false;
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'KeyE') {
      if (this.activeNote) {
        this.closeNote();
      } else {
        this.handleInteract();
      }
      return;
    }

    if (this.activeNote) return;

    if (e.code === 'KeyF') {
      if (e.repeat) return;
      if (this.hidingLocker) {
        this.showSubtitle('Завод', 'Вы в шкафу — нажмите [E], чтобы выйти.');
        return;
      }
      this.toggleFlashlight();
    } else if (e.code === 'KeyC') {
      if (!this.hidingLocker && this.settings.crouchMode === 'toggle' && !e.repeat) {
        this.crouching = !this.crouching;
        if (this.crouching) this.sprintToggled = false;
      }
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!this.hidingLocker && this.settings.sprintMode === 'toggle' && !e.repeat) {
        this.sprintToggled = !this.sprintToggled;
        if (this.sprintToggled) this.crouching = false;
      }
    } else if (e.code === 'KeyQ') {
      this.throwBolt();
    } else if (e.code === 'KeyG') {
      this.triggerShout();
    } else if (e.code === 'KeyM' && !e.repeat && !this.activeNote) {
      this.toggleMapExpanded();
    } else if (e.code === 'KeyV' && this.devMode && !e.repeat) {
      this.toggleDevNoclip();
    } else if (e.code === 'KeyL' && this.devMode && !e.repeat) {
      this.toggleDevFullbright();
    }
  };

  public throwBolt() {
    if (this.phase !== 'playing' || this.hidingLocker || this.activeNote || this.mapExpanded || this.cctvActive) return;
    if (this.throwAnimActive) return;
    if (this.bolts <= 0) {
      this.showSubtitle('Завод', 'Болты кончились — поищите запасные на верстаках, у генераторов и ящиков.');
      return;
    }
    this.audio.unlock();
    this.throwAnimActive = true;
    this.throwAnimTime = 0;
    this.throwBoltSpawned = false;
  }

  private releaseThrownBolt() {
    if (this.bolts <= 0) return;
    this.bolts--;
    this.boltsThrownCount++;
    this.actionKickPitch = -0.028;
    this.camShake = Math.max(this.camShake, 0.022);
    this.audio.playBoltThrow();
    const mesh = spawnDetailedHexBolt(this.boltAssets, 1.05, true);
    const fx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const fy = Math.sin(this.pitch);
    const fz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    mesh.position.set(
      this.playerX + fx * 0.62 + rx * 0.16,
      this.playerEyeY - 0.12 + fy * 0.3,
      this.playerZ + fz * 0.62 + rz * 0.16,
    );
    mesh.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
    this.scene.add(mesh);
    const throwSpeed = 16.5;
    this.activeBolts.push({
      mesh,
      vx: fx * throwSpeed,
      vy: fy * throwSpeed + 3.2,
      vz: fz * throwSpeed,
      bounced: false,
      life: 3.6,
    });
    this.emitHud();
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onMouseMove = (e: MouseEvent) => {
    if ((this.phase !== 'playing' && this.phase !== 'prologue') || this.activeNote || this.mapExpanded || this.cctvActive || this.prologueKeypadOpen) return;
    const sens = 0.0022 * this.settings.sensitivity;
    if (this.pointerLocked) {
      this.applyLookDelta(e.movementX * sens, e.movementY * sens);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.applyLookDelta(dx * sens * 1.4, dy * sens * 1.4);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if ((this.phase !== 'playing' && this.phase !== 'prologue') || this.activeNote || this.mapExpanded || this.cctvActive || this.prologueKeypadOpen) return;
    this.audio.unlock();
    if (!this.pointerLocked) {
      this.requestPointerLockSafe();
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    }
  };

  private onMouseUp = () => {
    this.isDraggingLook = false;
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.onWindowBlur();
    if (this.phase === 'playing' || this.phase === 'prologue') {
      this.pauseGame();
    }
  };

  private applyLookDelta(dx: number, dy: number) {
    const invDy = this.settings.invertY ? -dy : dy;
    if (this.hidingLocker) {
      // Wide peek angle inside locker looking cleanly through open 3D metal grate slats
      const baseYaw = Math.atan2(-this.hidingLocker.normalX, -this.hidingLocker.normalZ);
      let rel = this.yaw - baseYaw - dx;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      rel = THREE.MathUtils.clamp(rel, -0.64, 0.64);
      this.yaw = baseYaw + rel;
      this.pitch = THREE.MathUtils.clamp(this.pitch - invDy, -0.4, 0.4);
    } else {
      this.yaw -= dx;
      this.pitch = THREE.MathUtils.clamp(this.pitch - invDy, -1.25, 1.25);
      // Heavy aluminum flashlight wrist inertia lags behind fast mouse whips
      this.flashLagX = THREE.MathUtils.clamp(this.flashLagX + dx * 0.55, -0.34, 0.34);
      this.flashLagY = THREE.MathUtils.clamp(this.flashLagY - invDy * 0.45, -0.24, 0.24);
    }
  }

  private onFirstUserGesture = () => {
    this.audio.unlock();
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.isDraggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.sprintToggled = false;
    this.touchHoldBreath = false;
    this.holdingBreath = false;
    this.playerMoveSpeed = 0;
    this.audio.stopPlayerFootsteps();
  };

  private onContextMenu = (e: Event) => {
    e.preventDefault();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.onWindowBlur();
      if (this.phase === 'playing' || this.phase === 'prologue') {
        this.pauseGame();
      }
      this.audio.setSystemMuted(true);
    } else if (!this.systemPaused) {
      this.audio.setSystemMuted(false);
    }
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pointerdown', this.onFirstUserGesture, { once: true, passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  // --- INTERACTIONS ---
  private findNearestInteractable():
    | { kind: 'fuse'; id: string; prompt: string }
    | { kind: 'puzzle_clue'; id: string; prompt: string }
    | { kind: 'puzzle_valve'; id: string; prompt: string }
    | { kind: 'puzzle_reset'; prompt: string }
    | { kind: 'puzzle_confirm'; prompt: string }
    | { kind: 'puzzle_gear'; prompt: string }
    | { kind: 'puzzle_mech'; prompt: string }
    | { kind: 'secret_switch'; prompt: string }
    | { kind: 'secret_disk'; prompt: string }
    | { kind: 'relay'; id: string; prompt: string }
    | { kind: 'trap_part'; id: string; prompt: string }
    | { kind: 'press_console'; prompt: string }
    | { kind: 'press_overload'; prompt: string }
    | { kind: 'compartment_door'; id: string; prompt: string }
    | { kind: 'battery'; id: string; prompt: string }
    | { kind: 'bolt'; id: string; prompt: string }
    | { kind: 'tape'; id: string; prompt: string }
    | { kind: 'note'; id: string; prompt: string }
    | { kind: 'locker'; locker: LockerDef; prompt: string }
    | { kind: 'steam_valve'; id: string; prompt: string }
    | { kind: 'breaker'; prompt: string }
    | { kind: 'cctv_console'; prompt: string }
    | { kind: 'locked_blast_door'; id: string; prompt: string }
    | null {
    if (this.cctvActive) return null;
    if (this.hidingLocker) {
      return { kind: 'locker', locker: this.hidingLocker, prompt: '[E] Выйти из шкафа' };
    }

    const canReach = (x: number, z: number, maxDist: number) =>
      Math.hypot(x - this.playerX, z - this.playerZ) < maxDist &&
      this.map.hasLineOfSight(this.playerX, this.playerZ, x, z);

    for (const f of this.map.fuses) {
      if (!f.collected && canReach(f.x, f.z, 2.65)) {
        return { kind: 'fuse', id: f.id, prompt: `[E] Взять ${f.label}` };
      }
    }
    if (this.puzzleEntered && !this.eastUnlocked) {
      for (const cl of this.map.puzzleClues) {
        if (canReach(cl.x, cl.z, 3.1)) {
          return {
            kind: 'puzzle_clue',
            id: cl.id,
            prompt: `[E] Осмотреть ${cl.label} (${cl.formula})`,
          };
        }
      }
      if (!this.puzzleSolved) {
        const roman = ['I', 'II', 'III', 'IV'];
        for (const v of this.map.puzzleValves) {
          if (canReach(v.x, v.z, 2.65)) {
            const linked = v.couplesTo.map((i) => roman[i] ?? `${i + 1}`).join('+');
            return {
              kind: 'puzzle_valve',
              id: v.id,
              prompt: `[E] ${v.label} (${v.value} АТМ · сдвиг ${linked})`,
            };
          }
        }
        if (canReach(this.map.puzzleReset.x, this.map.puzzleReset.z, 2.75)) {
          return { kind: 'puzzle_reset', prompt: '[E] Сбросить вентили [1·1·1·1]' };
        }
        if (canReach(this.map.puzzleConfirm.x, this.map.puzzleConfirm.z, 2.95)) {
          return { kind: 'puzzle_confirm', prompt: '[E] Дёрнуть рычаг «ПУСК ПРЕССОВКИ»' };
        }
      }
      if (
        this.puzzleSolved &&
        !this.puzzleGearCollected &&
        canReach(this.map.puzzleGear.x, this.map.puzzleGear.z, 2.85)
      ) {
        return { kind: 'puzzle_gear', prompt: '[E] Взять приводной ключ-редуктор МП-13' };
      }
      if (canReach(this.map.puzzleMechanism.x, this.map.puzzleMechanism.z, 3.2)) {
        return {
          kind: 'puzzle_mech',
          prompt: this.puzzleGearCollected
            ? '[E] Вставить редуктор МП-13 и открыть цехи'
            : 'Нужен приводной ключ-редуктор МП-13 (из сейфа)',
        };
      }
    }
    if (!this.secretDoorOpen && canReach(this.map.secretSwitch.x, this.map.secretSwitch.z, 2.85)) {
      return { kind: 'secret_switch', prompt: '[E] Сорвать пломбу: рубильник «СЕК-0»' };
    }
    if (this.secretDoorOpen && !this.secretDiskCollected && canReach(this.map.secretDisk.x, this.map.secretDisk.z, 3.1)) {
      return { kind: 'secret_disk', prompt: '[E] Взять «Архивный диск №0»' };
    }
    if (this.eastUnlocked && !this.denisKilled) {
      if (this.relaysActive < this.map.relays.length) {
        for (const rel of this.map.relays) {
          if (!rel.active && canReach(rel.x, rel.z, 3.1)) {
            return { kind: 'relay', id: rel.id, prompt: `[E] Взвести ${rel.label}` };
          }
        }
      }
      if (!this.trapArmed) {
        for (const tp of this.map.trapParts) {
          if (!tp.collected && canReach(tp.x, tp.z, 2.75)) {
            return {
              kind: 'trap_part',
              id: tp.id,
              prompt:
                this.relaysActive < this.map.relays.length
                  ? `Сначала взведите тепловые реле (${this.relaysActive}/${this.map.relays.length})`
                  : `[E] Взять ${tp.label}`,
            };
          }
        }
        if (canReach(this.map.pressConsole.x, this.map.pressConsole.z, 3.4)) {
          if (this.relaysActive < this.map.relays.length) {
            return {
              kind: 'press_console',
              prompt: `Линия обесточена: реле ${this.relaysActive}/${this.map.relays.length}`,
            };
          }
          if (this.trapPartsCollected < this.map.trapParts.length) {
            return {
              kind: 'press_console',
              prompt: `Нужно деталей для пресса: ${this.trapPartsCollected}/${this.map.trapParts.length}`,
            };
          }
          return { kind: 'press_console', prompt: '[E] Взвести пресс ЭП-13 (400 т — смертельный удар)' };
        }
      }
    }
    for (const b of this.map.batteries) {
      if (!b.collected && canReach(b.x, b.z, 2.45)) {
        return { kind: 'battery', id: b.id, prompt: '[E] Взять батарею Д-37 (+100%)' };
      }
    }
    for (const bp of this.map.bolts) {
      if (!bp.collected && canReach(bp.x, bp.z, 2.4)) {
        return {
          kind: 'bolt',
          id: bp.id,
          prompt:
            this.bolts >= this.boltsMax
              ? `Карманы полны: болты ${this.bolts}/${this.boltsMax}`
              : `[E] Подобрать болты М24 (+${bp.count})`,
        };
      }
    }
    for (const tp of this.map.tapes) {
      if (canReach(tp.x, tp.z, 2.75)) {
        return {
          kind: 'tape',
          id: tp.id,
          prompt: tp.played
            ? `[E] Переслушать кассету: «${tp.title}»`
            : `[E] Включить кассету: «${tp.title}»`,
        };
      }
    }
    for (const n of this.map.notes) {
      if (canReach(n.x, n.z, 2.4)) {
        return { kind: 'note', id: n.id, prompt: `[E] Прочитать: «${n.title}»` };
      }
    }
    if (this.denisKilled && canReach(this.map.pressConsole.x, this.map.pressConsole.z, 3.6)) {
      return {
        kind: 'press_overload',
        prompt: this.pressOverloadArmed
          ? '[E] ПОДТВЕРДИТЬ: перегрузить ЭП-13 и похоронить завод'
          : '[E] Взвести перегрузку ЭП-13 (героический финал)',
      };
    }
    for (const cd of this.map.compartmentDoors) {
      const dx = Math.abs(cd.x - this.playerX);
      const dz = Math.abs(cd.z - this.playerZ);
      const inSlab = cd.axis === 'x' ? dx < 3.4 && dz < 3.6 : dz < 3.4 && dx < 3.6;
      if (inSlab) {
        return {
          kind: 'compartment_door',
          id: cd.id,
          prompt: cd.open
            ? this.sprinting || this.denisState === 'hunt'
              ? '[E] Захлопнуть гермостворку (громко!)'
              : '[E] Закрыть дверь отсека'
            : '[E] Открыть дверь отсека',
        };
      }
    }
    for (const sv of this.factory.steamValves) {
      if (canReach(sv.x, sv.z, 2.6)) {
        return {
          kind: 'steam_valve',
          id: sv.id,
          prompt: sv.cooldown > 0
            ? `Давление пара: ${Math.ceil(sv.cooldown)} с`
            : `[E] Перекрыть проход паром (${STEAM_BARRIER_DURATION_SEC} с)`,
        };
      }
    }
    if (!this.powerRestored && canReach(this.map.breaker.x, this.map.breaker.z, 3.4)) {
      if (this.fusesCollected < this.map.fuses.length) {
        return {
          kind: 'breaker',
          prompt: `Нужно предохранителей: ${this.fusesCollected}/${this.map.fuses.length}`,
        };
      }
      return { kind: 'breaker', prompt: '[E] ВРУБИТЬ РУБИЛЬНИК ПОДСТАНЦИИ' };
    }
    for (const l of this.map.lockers) {
      if (canReach(l.exitX, l.exitZ, 2.25)) {
        const susp = getLockerSuspicion(this.usedLockerCounts, l.id);
        return {
          kind: 'locker',
          locker: l,
          prompt:
            susp >= 2
              ? '[E] Спрятаться в шкафу (Он запомнил это место!)'
              : susp === 1
              ? '[E] Спрятаться в шкафу (проверял раньше)'
              : '[E] Спрятаться в шкафу',
        };
      }
    }
    if (canReach(this.factory.cctvConsole.x, this.factory.cctvConsole.z, 3.6)) {
      return {
        kind: 'cctv_console',
        prompt: this.mapDownloaded
          ? '[E] Открыть пульт камер видеонаблюдения'
          : '[E] Скачать схему завода и открыть камеры',
      };
    }
    const chaseEntry = this.map.blastDoors.find((d) => d.id === 'door_chase_entry');
    if (
      chaseEntry &&
      !chaseEntry.open &&
      !this.powerRestored &&
      Math.hypot(chaseEntry.x - this.playerX, chaseEntry.z - this.playerZ) < 3.4
    ) {
      return {
        kind: 'locked_blast_door',
        id: chaseEntry.id,
        prompt: '[E] Гермодверь обесточена (нужен рубильник)',
      };
    }
    return null;
  }

  private collectFuse(f: { id: string; label: string; collected: boolean }) {
    if (f.collected) return;
    f.collected = true;
    this.fusesCollected++;
    const mesh = this.factory.fuseMeshes.get(f.id);
    if (mesh) mesh.visible = false;
    const slot = this.factory.breakerSlotMats[this.fusesCollected - 1];
    if (slot) {
      slot.emissive.setHex(0x52eb94);
      slot.emissiveIntensity = 3.2;
    }
    this.audio.playPickup('fuse');
    this.saveProgress();
    if (this.fusesCollected >= 3 && !this.transformTriggered) {
      this.startTransformCutscene();
      return;
    }
    this.showSubtitle(
      'Завод',
      this.fusesCollected >= this.map.fuses.length
        ? 'Все 6 предохранителей собраны! Бегите на Подстанцию (север) и врубайте рубильник!'
        : `Подобран ${f.label} (${this.fusesCollected}/${this.map.fuses.length}).`,
    );
  }

  private activateBreaker() {
    if (this.fusesCollected < this.map.fuses.length) {
      this.showSubtitle('Завод', `В щитке не хватает предохранителей (${this.fusesCollected}/${this.map.fuses.length}): ищите К-1, Р-2, Н-3, П-4, Г-5 и Л-6.`);
      return;
    }
    if (!this.powerRestored) {
      this.powerRestored = true;
      this.blastDoorsOpen = false;
      // Open ONLY the chase tunnel blast doors into Узел КИПиА — exit slams shut behind player!
      this.map.setBlastDoorOpen('door_chase_entry', true);
      this.map.setBlastDoorOpen('door_chase_in', true);
      this.map.rebuildNavGrid();
      this.factory.breakerStatusMat.emissive.setHex(0x52eb94);
      this.factory.blastDoorRigs.forEach((d) => {
        d.beaconMat.emissive.setHex(
          d.id === 'door_chase_entry' || d.id === 'door_chase_in' ? 0x52eb94 : 0xe62d22,
        );
      });
      // South Gate stays permanently sealed red!
      this.factory.gateBeaconMat.emissive.setHex(0xe62d22);
      this.audio.playBreakerClunk();
      this.audio.playBlastDoorOpen();
      this.scene.fog = new THREE.FogExp2(0x0a0705, 0.022);
      this.hemiLight.intensity = 0.19 + this.getEasyAmbientBoost() * 0.6;
      this.hemiLight.color.setHex(0x4c3726);
      this.showSubtitle('Завод', BLAST_DOORS_OPEN_LINE, false);
      this.saveProgress();
      this.clearPowerOnTimer();
      this.powerOnLineTimer = window.setTimeout(() => {
        this.powerOnLineTimer = null;
        if (!this.disposed && this.phase === 'playing' && !this.puzzleEntered && !this.denisKilled) {
          this.showSubtitle(
            this.getDenisSpeaker(),
            DENIS_POWER_ON_LINES[Math.floor(Math.random() * DENIS_POWER_ON_LINES.length)],
            true,
          );
        }
      }, 4200);
      this.alertDenis(this.map.breaker.x, this.map.breaker.z, true, 'breaker', 1.0);
    }
  }

  private handleInteract() {
    const target = this.findNearestInteractable();
    if (!target) return;

    if (target.kind === 'fuse') {
      const f = this.map.fuses.find((item) => item.id === target.id);
      if (f) this.collectFuse(f);
      return;
    }

    if (target.kind === 'puzzle_clue') {
      const cl = this.map.puzzleClues.find((item) => item.id === target.id);
      if (cl) {
        if (!cl.found) {
          cl.found = true;
          this.cluesFound++;
          const led = this.factory.clueLedMats.get(cl.id);
          if (led) led.emissive.setHex(0x69b88a);
        }
        this.audio.playPickup('note');
        this.showSubtitle('Завод', `Записано: ${cl.label} — формула: ${cl.formula}.`);
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'puzzle_valve') {
      const v = this.map.puzzleValves.find((item) => item.id === target.id);
      if (v && !this.puzzleSolved) {
        const roman = ['I', 'II', 'III', 'IV'];
        for (const idx of v.couplesTo) {
          const targetV = this.map.puzzleValves[idx];
          if (!targetV) continue;
          targetV.value = (targetV.value % 5) + 1;
          // No per-valve green LED spoiler while tuning — verify only via master lever!
          this.factory.updateValveDial(targetV.id, targetV.value, false);
        }
        this.audio.playValveTurn(false);
        const changed = v.couplesTo.map((i) => roman[i] ?? `${i + 1}`).join(', ');
        const stateStr = this.map.puzzleValves.map((pv) => pv.value).join('·');
        this.showSubtitle('Завод', `${v.label} → сдвинулись [${changed}]. Давление: [${stateStr}].`);
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'puzzle_reset') {
      if (!this.puzzleSolved) {
        this.puzzleResetAnim = 0.45;
        this.map.puzzleValves.forEach((pv) => {
          pv.value = 1;
          this.factory.updateValveDial(pv.id, 1, false);
          const rig = this.factory.valveRigs.get(pv.id);
          if (rig) rig.targetAngle = 0;
        });
        this.audio.playSteamRelease();
        this.showSubtitle('Завод', 'Давление сброшено: [1·1·1·1].');
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'puzzle_confirm') {
      if (!this.puzzleSolved) {
        this.puzzleConfirmAnim = 0.65;
        const matched = this.map.puzzleValves.filter((pv) => pv.value === pv.target).length;
        if (matched === this.map.puzzleValves.length) {
          this.puzzleSolved = true;
          this.map.puzzleValves.forEach((pv) => {
            this.factory.updateValveDial(pv.id, pv.value, true);
          });
          this.factory.puzzleSafeLedMat.emissive.setHex(0x52eb94);
          this.factory.puzzleConfirmLedMat.emissive.setHex(0x52eb94);
          this.audio.playBlastDoorOpen();
          this.showSubtitle('Завод', PUZZLE_SOLVED_LINE, false);
          this.saveProgress();
        } else {
          this.audio.playSteamRelease();
          this.camShake = Math.max(this.camShake, 0.08);
          this.showSubtitle(
            'Завод',
            `Сброс опрессовки! Совпало манометров: ${matched}/${this.map.puzzleValves.length}.`,
          );
        }
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'puzzle_gear') {
      if (this.puzzleSolved && !this.puzzleGearCollected) {
        this.puzzleGearCollected = true;
        this.map.puzzleGear.collected = true;
        this.factory.puzzleGearMesh.visible = false;
        this.audio.playPickup('fuse');
        this.showSubtitle(
          'Завод',
          'Взят приводной ключ-редуктор МП-13! Вставь его в механизм у гермодвери в Токарный цех.',
        );
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'puzzle_mech') {
      if (!this.puzzleGearCollected) {
        this.showSubtitle(
          'Завод',
          'Механизм заблокирован — сперва найди таблички I–IV, настрой вентили, дёрни «ПУСК ПРЕССОВКИ» и забери редуктор МП-13 из сейфа.',
        );
        return;
      }
      if (!this.eastUnlocked) {
        this.eastUnlocked = true;
        this.checkpointStage = 'east';
        this.blastDoorsOpen = true;
        this.mechSpinSpeed = 3.8;
        this.factory.puzzleMechInsertedGear.visible = true;
        this.factory.puzzleMechStatusMat.emissive.setHex(0x52eb94);
        this.map.setBlastDoorOpen('door_to_lathe', true);
        this.map.setBlastDoorOpen('door_chase_entry', true);
        this.map.setBlastDoorOpen('door_chase_in', true);
        this.map.rebuildNavGrid();
        this.factory.blastDoorRigs.forEach((d) => {
          if (d.id === 'door_to_lathe' || d.id === 'door_chase_entry' || d.id === 'door_chase_in') {
            d.beaconMat.emissive.setHex(0x52eb94);
          }
        });
        this.audio.playGearMechanism();
        this.audio.playBlastDoorOpen();
        this.scene.fog = new THREE.FogExp2(0x0a0705, 0.022);
        this.hemiLight.intensity = 0.19 + this.getEasyAmbientBoost() * 0.6;
        this.hemiLight.color.setHex(0x4c3726);
        // Bring Denis straight back into the chase right behind the player!
        const reenter = this.map.cellToWorld(32.5 + CHASE_SHIFT, 15.5);
        if (Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ) > 16) {
          this.denisX = reenter.x;
          this.denisZ = reenter.z;
          this.denis.root.position.set(this.denisX, 0, this.denisZ);
        }
        this.denisPatrolIdx = 0;
        this.denisPatrolCounter = 0;
        this.lastRadarBlipsTime = -1;
        this.alertDenis(this.playerX, this.playerZ, true);
        this.showSubtitle('Завод', EAST_UNLOCKED_LINE, true);
        this.saveProgress(true);
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'secret_switch') {
      if (!this.secretDoorOpen) {
        this.secretDoorOpen = true;
        this.map.secretSwitch.activated = true;
        this.factory.secretSwitchLever.rotation.x = 0.65;
        this.factory.secretSwitchLedMat.emissive.setHex(0x52d4e8);
        this.map.setBlastDoorOpen('door_secret', true);
        this.map.rebuildNavGrid();
        this.factory.blastDoorRigs.forEach((d) => {
          if (d.id === 'door_secret') d.beaconMat.emissive.setHex(0x52d4e8);
        });
        this.audio.playBreakerClunk();
        this.audio.playBlastDoorOpen();
        this.showSubtitle('Завод', SECRET_OPEN_LINE, false);
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'secret_disk') {
      if (!this.secretDiskCollected) {
        this.secretDiskCollected = true;
        this.map.secretDisk.collected = true;
        this.factory.secretDiskMesh.visible = false;
        this.audio.playPickup('fuse');
        this.showSubtitle('Завод', SECRET_DISK_LINE, false);
        this.saveProgress();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'relay') {
      const rel = this.map.relays.find((item) => item.id === target.id);
      if (rel && !rel.active) {
        rel.active = true;
        this.relaysActive++;
        const rig = this.factory.relayRigs.get(rel.id);
        if (rig) {
          rig.ledMat.emissive.setHex(0x69b88a);
        }
        this.audio.playBreakerClunk();
        this.alertDenis(rel.x, rel.z, true, 'relay', 0.9);
        if (this.relaysActive >= this.map.relays.length) {
          this.showSubtitle('Завод', EAST_RELAYS_OPEN_LINE, false);
        } else {
          this.showSubtitle(
            'Завод',
            `Реле ${rel.code} включено (${this.relaysActive}/${this.map.relays.length}). Денис услышал щелчок!`,
          );
        }
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'trap_part') {
      if (this.relaysActive < this.map.relays.length) {
        this.showSubtitle(
          'Завод',
          `Отсеки деталей под блокировкой — сначала взведите тепловые реле Р-С, Р-Т и Р-П (${this.relaysActive}/3).`,
        );
        return;
      }
      const tp = this.map.trapParts.find((item) => item.id === target.id);
      if (tp && !tp.collected) {
        tp.collected = true;
        this.trapPartsCollected++;
        const mesh = this.factory.trapPartMeshes.get(tp.id);
        if (mesh) mesh.visible = false;
        this.audio.playPickup('fuse');
        this.showSubtitle(
          'Завод',
          this.trapPartsCollected >= this.map.trapParts.length
            ? 'Все 3 детали собраны! Идите к пульту пресса ЭП-13 (Прессовый зал) и взведите ловушку!'
            : `Подобрана деталь: ${tp.label} (${this.trapPartsCollected}/3).`,
        );
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'press_console') {
      if (this.relaysActive < this.map.relays.length) {
        this.showSubtitle('Завод', `Линия пресса обесточена: взведите реле Р-С, Р-Т и Р-П (${this.relaysActive}/3).`);
        return;
      }
      if (this.trapPartsCollected < this.map.trapParts.length) {
        this.showSubtitle('Завод', 'Для запуска пресса ЭП-13 нужны 3 детали: К-400 (Слесарный), В-Э (Токарный), КП-1 (Прессовый зал).');
        return;
      }
      if (!this.trapArmed && !this.denisKilled) {
        this.trapArmed = true;
        this.map.trapParts.forEach((tp) => {
          const sock = this.factory.installedPartMeshes.get(tp.id);
          if (sock) sock.visible = true;
        });
        this.factory.pressStatusMat.emissive.setHex(0xff382e);
        this.factory.pressBeaconMat.emissive.setHex(0xff382e);
        this.factory.pressFloorRingMat.color.setHex(0xff382e);
        this.factory.pressFloorRingMat.opacity = 0.85;
        this.factory.pressKillZoneMat.color.setHex(0xff382e);
        this.factory.pressKillZoneMat.opacity = 0.9;
        this.factory.pressWorkLight.color.setHex(0xff4a3d);
        this.factory.pressWorkLight.intensity = 9.5;
        this.factory.pressArcGroup.visible = true;
        this.audio.playTrapArmed();
        this.showSubtitle('Завод', TRAP_ARMED_LINE, true);
        this.alertDenis(this.map.press.x, this.map.press.z, true);
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'battery') {
      const b = this.map.batteries.find((item) => item.id === target.id);
      if (b && !b.collected) {
        b.collected = true;
        this.battery = 100;
        this.flashlightOn = true;
        const mesh = this.factory.batteryMeshes.get(b.id);
        if (mesh) mesh.visible = false;
        this.audio.playPickup('battery');
        this.showSubtitle('Завод', 'Батарея Д-37 установлена — фонарик заряжен на 100%.');
      }
      return;
    }

    if (target.kind === 'bolt') {
      const bp = this.map.bolts.find((item) => item.id === target.id);
      if (bp && !bp.collected) {
        if (this.bolts >= this.boltsMax) {
          this.showSubtitle('Завод', `Больше не унести — болтов максимум (${this.bolts}/${this.boltsMax}).`);
          return;
        }
        const added = Math.min(bp.count, this.boltsMax - this.bolts);
        bp.collected = true;
        this.bolts += added;
        const mesh = this.factory.boltMeshes.get(bp.id);
        if (mesh) mesh.visible = false;
        this.audio.playPickup('battery');
        this.showSubtitle(
          'Завод',
          `Подобраны болты М24 (+${added}). Теперь в кармане: ${this.bolts}/${this.boltsMax}.`,
        );
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'tape') {
      const tp = this.map.tapes.find((item) => item.id === target.id);
      if (tp) {
        if (!tp.played) {
          tp.played = true;
          this.tapesPlayed++;
        }
        if (!this.playedTapeIds.has(tp.id)) {
          this.playedTapeIds.add(tp.id);
          try {
            localStorage.setItem(TAPES_STORAGE_KEY, JSON.stringify(Array.from(this.playedTapeIds)));
          } catch {
            // ignore
          }
        }
        const rig = this.factory.tapeRigs.get(tp.id);
        if (rig) {
          rig.playing = true;
          rig.ledMat.color.setHex(0x6fe39c);
          rig.ledMat.emissive.setHex(0x6fe39c);
        }
        this.audio.playTapeClick();
        this.saveProgress();
        this.showSubtitle('Кассета', tp.transcript, false);
        this.audio.playTapeVoice(tp.id, tp.transcript, (dur) => {
          this.subtitleTimer = Math.max(this.subtitleTimer, dur);
        });
        const denisDist = Math.hypot(this.denisX - tp.x, this.denisZ - tp.z);
        if (denisDist < 26) {
          this.noiseLevel = Math.max(this.noiseLevel, 0.55);
          this.alertDenis(tp.x, tp.z, false, 'tape', 0.62);
        }
      }
      return;
    }

    if (target.kind === 'cctv_console') {
      if (!this.mapDownloaded) {
        this.mapDownloaded = true;
        this.phoneDownloadFlash = 1.0;
        this.audio.playEquipmentPickup('radar');
        this.saveProgress();
        this.showSubtitle('Завод', 'Схема Завода №13 загружена на телефон [M]. Открыт пульт видеонаблюдения.');
      }
      this.phoneOpen = false;
      this.cctvActive = true;
      this.cctvDenisVisible = false;
      this.cctvScareTimer = 0;
      this.keys.clear();
      this.isDraggingLook = false;
      this.playerMoveSpeed = 0;
      this.audio.stopPlayerFootsteps();
      this.exitPointerLockSafe();
      this.audio.playFlashlightClick();
      this.emitHud();
      return;
    }

    if (target.kind === 'locked_blast_door') {
      this.audio.playBreakerClunk();
      this.camShake = Math.max(this.camShake, 0.04);
      const remaining = Math.max(0, this.map.fuses.length - this.fusesCollected);
      this.showSubtitle(
        'Завод',
        remaining > 0
          ? `Гермодверь обесточена! Соберите предохранители (осталось: ${remaining}) и врубите рубильник на Подстанции.`
          : 'Гермодверь обесточена! Все предохранители собраны — врубите рубильник на Подстанции.',
        false,
      );
      this.emitHud();
      return;
    }

    if (target.kind === 'note') {
      const n = this.map.notes.find((item) => item.id === target.id);
      if (n) {
        n.read = true;
        this.readNoteIds.add(n.id);
        try {
          localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(Array.from(this.readNoteIds)));
        } catch {
          // ignore
        }
        this.audio.playPickup('note');
        if (n.title === 'Дневник Сани') {
          this.audio.playCharacterVoiceKey('sanya_diary', {
            volume: 0.96,
            dry: 1.0,
            wet: 0.06,
            echo: 0.0,
          });
        }
        this.phoneOpen = false;
        this.activeNote = n;
        this.keys.clear();
        this.isDraggingLook = false;
        this.playerMoveSpeed = 0;
        this.audio.stopPlayerFootsteps();
        this.exitPointerLockSafe();
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'press_overload') {
      if (!this.denisKilled) return;
      if (!this.pressOverloadArmed) {
        this.pressOverloadArmed = true;
        this.audio.playBreakerClunk();
        this.camShake = Math.max(this.camShake, 0.08);
        this.factory.pressStatusMat.emissive.setHex(0xf0a23a);
        this.factory.pressBeaconMat.emissive.setHex(0xf0a23a);
        this.factory.pressFloorRingMat.color.setHex(0xf0a23a);
        this.factory.pressFloorRingMat.opacity = 0.65;
        this.showSubtitle(
          'Завод',
          'Контур перегрузки взведён! Нажмите [E] ещё раз для самоуничтожения Завода №13 — или уйдите к воротам / Шахте −2.',
          false,
        );
        this.emitHud();
        return;
      }
      this.audio.playBreakerClunk();
      this.audio.playElectroExecution();
      this.camShake = 0.25;
      this.factory.pressArcGroup.visible = true;
      this.factory.pressLight.intensity = 16;
      this.factory.pressStatusMat.emissive.setHex(0xf0a23a);
      this.factory.pressBeaconMat.emissive.setHex(0xf0a23a);
      this.showSubtitle('Завод', OVERLOAD_HEROIC_LINE, false);
      this.startEndingCutscene(resolveEndingId('overload', this.secretDiskCollected));
      return;
    }

    if (target.kind === 'compartment_door') {
      const cd = this.map.compartmentDoors.find((d) => d.id === target.id);
      if (!cd) return;
      const urgent = this.sprinting || this.denisState === 'hunt';
      const toggle = computeDoorToggle(cd.open, urgent);
      this.map.setCompartmentDoorOpen(cd.id, toggle.open, toggle.slammed);
      const rig = this.factory.compartmentDoorRigs.find((r) => r.id === cd.id);
      if (rig) {
        rig.targetOpen = toggle.open ? 1 : 0;
        rig.ledMat.emissive.setHex(toggle.open ? 0x52eb94 : toggle.slammed ? 0xe62d22 : 0xd97706);
      }
      if (toggle.slammed) {
        this.denisHabits = recordPlayerHabit(this.denisHabits, 'door_slam', this.simTime);
        this.audio.playDoorSlam();
        this.camShake = Math.max(this.camShake, 0.09);
        this.spawnNoiseRing(cd.x, cd.z, 0xe64d3b);
        this.showSubtitle('Завод', DOOR_SLAM_LINE, true);
      } else {
        this.audio.playLockerCreak(toggle.open);
      }
      this.noiseLevel = Math.max(this.noiseLevel, toggle.noiseLevel);
      if (
        !this.denisKilled &&
        this.denisState !== 'vent' &&
        Math.hypot(this.denisX - cd.x, this.denisZ - cd.z) <= toggle.noiseRadius
      ) {
        this.alertDenis(cd.x, cd.z, toggle.slammed, toggle.slammed ? 'door_slam' : 'door_open', toggle.noiseLevel);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'steam_valve') {
      const sv = this.factory.steamValves.find((item) => item.id === target.id);
      if (sv && sv.cooldown <= 0) {
        sv.cooldown = STEAM_BARRIER_COOLDOWN_SEC;
        sv.burstTimer = STEAM_BARRIER_DURATION_SEC;
        sv.barrierGroup.visible = true;
        sv.ledMat.emissive.setHex(0xd97706);
        this.steamTrapsTriggered++;
        this.audio.playSteamRelease();
        this.camShake = Math.max(this.camShake, 0.09);
        this.spawnNoiseRing(sv.x, sv.z, 0xa8d5e5);
        const hitDenis =
          !this.denisKilled &&
          (Math.hypot(this.denisX - sv.x, this.denisZ - sv.z) < 5.5 ||
            isPointInsideSteamBarrier(this.denisX, this.denisZ, sv.x, sv.z, sv.dirX, sv.dirZ));
        if (hitDenis && this.denisState !== 'vent') {
          this.denisHabits = recordPlayerHabit(this.denisHabits, 'steam_blast', this.simTime);
          const adapt = getAdaptationModifiers(this.denisHabits, this.simTime);
          this.denisStunTimer = 4.2 * adapt.steamStunMult;
          this.denisPath = [];
          if (this.denisHabits.steamBlasts >= 2 && !this.denisSteamAdaptNotified) {
            this.denisSteamAdaptNotified = true;
            this.showSubtitle('Завод', DENIS_STEAM_ADAPT_LINE, true);
          } else {
            this.showSubtitle(
              'Завод',
              'Стена горячего пара ослепила Дениса — есть время уйти!',
              true,
            );
          }
        } else {
          this.showSubtitle('Завод', `Аварийный пар перекрыл проход на ${STEAM_BARRIER_DURATION_SEC} с!`);
          if (this.denisState !== 'vent') {
            this.alertDenis(sv.x, sv.z, false, 'steam', 0.72);
          }
        }
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'breaker') {
      this.activateBreaker();
      return;
    }

    if (target.kind === 'locker') {
      const rig = this.factory.lockerRigs.get(target.locker.id);
      if (this.hidingLocker) {
        const locker = this.hidingLocker;
        let ex = locker.exitX;
        let ez = locker.exitZ;
        // Safety push along locker facing normal so player can never exit into a wall or prop
        for (const step of [0, 0.35, 0.7, 1.05, 1.4]) {
          const tx = locker.exitX + locker.normalX * step;
          const tz = locker.exitZ + locker.normalZ * step;
          if (!this.map.isSolidWorld(tx, tz, PLAYER_RADIUS)) {
            ex = tx;
            ez = tz;
            break;
          }
        }
        const fixedExit = this.map.resolveSolidOverlap(ex, ez, PLAYER_RADIUS);
        this.playerX = fixedExit.x;
        this.playerZ = fixedExit.z;
        this.hidingLocker = null;
        this.holdingBreath = false;
        this.touchHoldBreath = false;
        this.audio.playLockerCreak(false);
        if (rig) rig.targetOpen = 0.0;
        this.emitHud();
      } else {
        this.hidingLocker = target.locker;
        this.lastLockerUsedId = target.locker.id;
        this.usedLockerCounts = recordLockerUse(this.usedLockerCounts, target.locker.id);
        this.denisHabits = recordPlayerHabit(this.denisHabits, 'locker_hide', this.simTime);
        this.usedLockerCount++;
        this.playerX = target.locker.x;
        this.playerZ = target.locker.z;
        this.yaw = Math.atan2(-target.locker.normalX, -target.locker.normalZ);
        this.pitch = 0;
        this.crouching = false;
        this.sprinting = false;
        this.sprintToggled = false;
        this.touchSprint = false;
        this.playerMoveSpeed = 0;
        this.flashlightOn = false;
        this.audio.stopPlayerFootsteps();
        this.audio.playLockerCreak(true);
        if (rig) rig.targetOpen = 0.0;
      }
    }
  }

  // --- DENIS AI (prop-aware 3x sub-grid A* + whisker steering + sound memory + locker memory!) ---
  private alertDenis(
    tx: number,
    tz: number,
    strong: boolean,
    kind: SoundEventKind = 'footstep',
    intensity?: number,
  ) {
    const evIntensity = intensity ?? (strong ? 0.92 : 0.6);
    this.soundEvents = pushSoundEvent(
      this.soundEvents,
      { x: tx, z: tz, kind, intensity: evIntensity, time: this.simTime },
      this.simTime,
    );
    const esc = getDenisEscalationProfile(this.denisForm, this.bossPhase, this.settings.difficulty);
    if (this.denisState === 'vent') {
      // If a huge sound occurs while crawling overhead, shorten remaining vent duration for an eerie ambush drop!
      if (strong && this.denisDirector.ventDuration - this.denisDirector.ventTimer > 2.2) {
        this.denisDirector.ventDuration = this.denisDirector.ventTimer + 1.8;
      }
      return;
    }
    const top = pickTopSoundEvent(this.soundEvents, this.simTime, esc.soundMemorySec);
    const goalX = strong ? tx : top?.x ?? tx;
    const goalZ = strong ? tz : top?.z ?? tz;

    this.denisTargetX = goalX;
    this.denisTargetZ = goalZ;
    this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, goalX, goalZ);
    this.denisPathTimer = 0.7;
    if (strong || this.denisState !== 'hunt') {
      this.denisState = 'investigate';
      this.denisAlertTimer = strong ? 11.0 : 9.5;
      if (this.denisLineCooldown <= 0 && (strong || (!this.audio.isVoicePlaying() && this.audio.getActiveTapeKey() === null))) {
        this.denisLineCooldown = 8.5;
        const pool = this.denisForm === 'monster' ? MONSTER_HUNT_LINES : DENIS_INVESTIGATE_LINES;
        this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)], true);
      }
    }
  }

  private pickNextPatrolTarget() {
    const pool = this.eastUnlocked ? this.map.eastPatrolPoints : this.map.patrolPoints;
    this.denisPatrolCounter++;
    // Every 3rd patrol leg explicitly sweeps one of the 9 newer side compartments so Denis visibly visits them all!
    const sideStartIdx = this.eastUnlocked ? 8 : 16;
    const hasSideRooms = pool.length > sideStartIdx;
    if (hasSideRooms && this.denisPatrolCounter % 3 === 0) {
      const sideCount = pool.length - sideStartIdx;
      this.denisPatrolIdx = sideStartIdx + ((Math.floor(this.denisPatrolCounter / 3) - 1) % sideCount);
    } else if (pool.length > 2 && Math.random() < 0.72) {
      // Alien: Isolation Director-leashed intercept patrol (stays menacingly close during stalk_close, backs off in retreat_cooldown!)
      const leash = this.denisDirector.leashRadius;
      let bestIdx = (this.denisPatrolIdx + 1) % pool.length;
      let bestScore = Infinity;
      for (let i = 0; i < pool.length; i++) {
        if (i === this.denisPatrolIdx) continue;
        const w = this.map.cellToWorld(pool[i].cx, pool[i].cz);
        const sideBonus = i >= sideStartIdx ? -4.0 : 0;
        const baseScore = scoreInterceptPoint(
          w.x,
          w.z,
          this.denisX,
          this.denisZ,
          this.playerX,
          this.playerZ,
          this.denisLastVelX,
          this.denisLastVelZ,
          leash,
        );
        const score = baseScore + Math.random() * 9.5 + sideBonus;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      this.denisPatrolIdx = bestIdx;
    } else {
      this.denisPatrolIdx = (this.denisPatrolIdx + 1) % pool.length;
    }
    const nextP = pool[this.denisPatrolIdx];
    const nextW = this.map.cellToWorld(nextP.cx, nextP.cz);
    this.denisTargetX = nextW.x;
    this.denisTargetZ = nextW.z;
    this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, nextW.x, nextW.z);
    this.denisPathTimer = 1.6;
  }

  private startBossKillCutscene() {
    this.phase = 'boss_kill';
    this.bossKillTime = 0;
    this.bossKillSlamPlayed = false;
    this.lastBossFrame = null;
    this.hidingLocker = null;
    this.exitPointerLockSafe();
    this.audio.stopCharacterVoice();
    this.audio.playElectroExecution();
    // Snap Denis centered onto HV Press anvil deck facing dramatic camera
    this.denisX = this.map.press.x;
    this.denisZ = this.map.press.z;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = Math.atan2(-1, 0.7);
    this.bossKillCamStart.copy(this.camera.position);
    this.showSubtitle(this.getDenisSpeaker(), DENIS_LURED_TRAP_LINE, true);
    this.emitHud();
  }

  private finishBossKillCutscene() {
    this.denisKilled = true;
    this.trapArmed = false;
    this.lastBossFrame = null;
    this.denis.setDefeated(true);
    this.factory.pressRam.position.y = 0.84;
    this.factory.pressArcGroup.visible = false;
    this.factory.pressLight.intensity = 1.6;
    this.factory.pressWorkLight.color.setHex(0xff4a38);
    this.factory.pressWorkLight.intensity = 5.5;
    this.factory.pressStatusMat.emissive.setHex(0x52eb94);
    this.factory.pressBeaconMat.emissive.setHex(0x52eb94);
    this.factory.pressFloorRingMat.color.setHex(0x8a1016);
    this.factory.pressFloorRingMat.opacity = 0.25;
    this.factory.pressKillZoneMat.color.setHex(0x8a1016);
    this.factory.pressKillZoneMat.opacity = 0.25;
    this.factory.pressGoreGroup.visible = true;
    this.factory.pressRamBloodMat.color.setHex(0x6e080c);
    this.factory.pressRamBloodMat.roughness = 0.16;
    this.bossKillBloodFlash = 0;
    // Unlock South Gate (escape), Shaft -2 (descent/secret), and Press Overload (heroic) — 4 endings!
    this.gateOpen = true;
    this.factory.gateBeaconMat.emissive.setHex(0x52eb94);
    this.map.setExitGateOpen(true);
    this.map.setBlastDoorOpen('door_chase_entry', true);
    this.map.setBlastDoorOpen('door_chase_in', true);
    this.map.setBlastDoorOpen('door_to_lathe', true);
    this.map.setBlastDoorOpen('door_descent', true);
    this.map.rebuildNavGrid();
    this.factory.blastDoorRigs.forEach((d) => {
      if (
        d.id === 'door_descent' ||
        d.id === 'door_chase_entry' ||
        d.id === 'door_chase_in' ||
        d.id === 'door_to_lathe'
      ) {
        d.beaconMat.emissive.setHex(0x52eb94);
      }
    });
    this.audio.playBlastDoorOpen();
    this.scene.fog = new THREE.FogExp2(0x0a0606, 0.023);
    this.hemiLight.intensity = 0.18 + this.getEasyAmbientBoost() * 0.6;
    this.hemiLight.color.setHex(0x4a2a24);
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.phase = 'playing';
    const fixedPos = this.map.resolveSolidOverlap(
      this.map.pressConsole.x - 1.6,
      this.map.pressConsole.z,
      PLAYER_RADIUS,
    );
    this.playerX = fixedPos.x;
    this.playerZ = fixedPos.z;
    this.yaw = Math.atan2(
      -(this.map.descentTarget.x - this.playerX),
      -(this.map.descentTarget.z - this.playerZ),
    );
    this.pitch = 0;
    this.denisDanger = 0;
    this.showSubtitle('Завод', DENIS_KILLED_LINE, false);
    this.saveProgress();
    this.emitHud();
  }

  private updateDenis(dt: number) {
    if (this.denisKilled) {
      this.denisDanger = THREE.MathUtils.damp(this.denisDanger, 0, 5, dt);
      return;
    }
    // After chase lock-in, keep KIPiA safe while Denis actively slams & reaches through the barred exit door!
    if (this.puzzleEntered && !this.eastUnlocked) {
      this.denisDanger = THREE.MathUtils.damp(this.denisDanger, 0, 4, dt);
      this.denisForm = 'monster';
      this.denis.setTransform(1);
      const cycle = (this.simTime * 0.34) % 1;
      const reaching = cycle > 0.46;
      const reachBlend = reaching ? Math.sin(((cycle - 0.46) / 0.54) * Math.PI) : 0;
      const pound = Math.sin(this.simTime * 13.5);
      // Lunge tight up to the steel bars during reaches & slams so claws thrust past the barred slit!
      const baseDoorX = CHASE_DOOR_X - 1.18;
      const targetX = baseDoorX + reachBlend * 0.32 + Math.max(0, pound) * 0.14 * (reaching ? 0.4 : 1);
      this.denisX = targetX;
      this.denisZ = CHASE_CENTER_Z + Math.sin(this.simTime * 2.1) * 0.14;
      this.denisYaw = Math.PI / 2 + Math.sin(this.simTime * 3.4) * 0.08;
      this.denis.root.visible = true;
      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime, 0, true, true, 0.92, undefined, false, 'door_slam');

      this.doorPoundRattle = Math.max(0, this.doorPoundRattle - dt * 3.8);
      this.doorPoundTimer -= dt;
      if (this.doorPoundTimer <= 0 && !reaching) {
        this.doorPoundTimer = 0.72 + (Math.sin(this.simTime * 7.3) * 0.5 + 0.5) * 0.38;
        this.doorPoundRattle = 1.0;
        const pDist = Math.hypot(this.playerX - CHASE_DOOR_X, this.playerZ - CHASE_CENTER_Z);
        if (pDist < 28) {
          const prox = THREE.MathUtils.clamp(1 - pDist / 28, 0.12, 1);
          this.audio.playLockerKnock(0.45 + prox * 0.48);
          if (Math.sin(this.simTime * 3.1) > 0.35) {
            this.audio.playMonsterGrowl(prox * 0.72);
          }
          this.camShake = Math.max(this.camShake, prox * prox * 0.09);
          this.triggerChaseSparks(0, 2.35, CHASE_EXIT_DOOR_LOCAL_Z - 0.15, pDist < 12 ? 12 : 6);
        }
      }
      return;
    }
    const distToPlayer = Math.hypot(this.playerX - this.denisX, this.playerZ - this.denisZ);
    const hasLos = this.map.hasLineOfSight(this.denisX, this.denisZ, this.playerX, this.playerZ);

    // Armed HV Electro-Press «ЭП-13» crushes and KILLS Denis outright in ONE single brutal strike (no stun!)
    if (
      this.trapArmed &&
      Math.hypot(this.denisX - this.map.press.x, this.denisZ - this.map.press.z) < this.map.press.killRadius
    ) {
      this.startBossKillCutscene();
      return;
    }

    this.denisLineCooldown -= dt;
    this.denisPathTimer -= dt;
    this.lockerKnockCooldown = Math.max(0, this.lockerKnockCooldown - dt);
    this.denisFlashlightCooldown = Math.max(0, this.denisFlashlightCooldown - dt);
    this.steamBlockLineCooldown = Math.max(0, this.steamBlockLineCooldown - dt);

    // Active directional steam barriers physically repel & blind Denis
    for (const sv of this.factory.steamValves) {
      if (sv.burstTimer > 0 && isPointInsideSteamBarrier(this.denisX, this.denisZ, sv.x, sv.z, sv.dirX, sv.dirZ)) {
        const pushStep = 3.2 * dt;
        const pushed = this.map.resolveSolidOverlap(
          this.denisX + sv.dirX * pushStep,
          this.denisZ + sv.dirZ * pushStep,
          0.56,
        );
        this.denisX = pushed.x;
        this.denisZ = pushed.z;
        this.denisStunTimer = Math.max(this.denisStunTimer, 2.2);
        this.denisPath = [];
        if (this.steamBlockLineCooldown <= 0) {
          this.steamBlockLineCooldown = 6.0;
          this.showSubtitle('Завод', STEAM_BARRIER_BLOCK_LINE, false);
        }
        break;
      }
    }

    if (this.denisStunTimer > 0) {
      this.denisStunTimer = Math.max(0, this.denisStunTimer - dt);
      this.denisSpeed = 0;
      this.denisYaw += Math.sin(this.simTime * 14) * dt * 2.2;
      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime * 1.4, 0, false, this.powerRestored || this.denisForm === 'monster', 0.2);
      return;
    }

    const isMonster = this.denisForm === 'monster';
    const esc = getDenisEscalationProfile(this.denisForm, this.bossPhase, this.settings.difficulty);
    const adapt = getAdaptationModifiers(this.denisHabits, this.simTime);

    // Track sprint habits periodically when player bolts around loudly
    this.denisSprintHabitCooldown = Math.max(0, this.denisSprintHabitCooldown - dt);
    if (this.sprinting && !this.hidingLocker && this.denisSprintHabitCooldown <= 0) {
      this.denisSprintHabitCooldown = 6.5;
      this.denisHabits = recordPlayerHabit(this.denisHabits, 'sprint', this.simTime);
    }

    // Track Denis's live velocity memory of the player even during brief glances
    const dirRes = stepDenisDirector(this.denisDirector, {
      dt,
      distToPlayer,
      hasLos: this.denisState === 'vent' ? false : hasLos,
      isHunting: this.denisState === 'hunt',
      isSearching: this.denisState === 'search' || this.denisState === 'investigate' || this.denisState === 'stalk',
      playerHiding: this.hidingLocker !== null,
      playerNoise: this.noiseLevel,
      form: this.denisForm,
      bossPhase: this.bossPhase,
      difficulty: this.settings.difficulty,
      ventsAllowed: !this.trapArmed && this.bossPhase === 0,
      roll: Math.random(),
    });
    this.denisDirector = dirRes.state;

    // Enter ceiling ventilation ducts (Alien: Isolation repositioning!)
    if (dirRes.enterVent) {
      this.denisState = 'vent';
      this.denis.root.visible = false;
      this.denisPath = [];
      this.denisSuspicion = 0;
      this.denisStalkTimer = 0;
      this.denisVentAudioTimer = 1.1;
      this.audio.playVentCrawl(0.62, this.getSpatialAudioHints(this.denisX, this.denisZ));
      if (this.denisLineCooldown <= 0 && !this.audio.isVoicePlaying()) {
        this.denisLineCooldown = 9.0;
        this.showSubtitle('Завод', DENIS_VENT_ENTER_CUE, false);
      }
      this.denisDanger = THREE.MathUtils.damp(this.denisDanger, 0.34, 2.5, dt);
      return;
    }

    // Currently crawling inside overhead ventilation ducts
    if (this.denisState === 'vent') {
      this.denisVentAudioTimer -= dt;
      if (this.denisVentAudioTimer <= 0) {
        this.denisVentAudioTimer = 1.7 + Math.random() * 1.4;
        this.audio.playVentCrawl(0.45 + Math.random() * 0.3, this.getSpatialAudioHints(this.denisX, this.denisZ));
        this.camShake = Math.max(this.camShake, 0.018);
      }
      if (dirRes.exitVent) {
        const patrolPool = this.eastUnlocked ? this.map.eastPatrolPoints : this.map.patrolPoints;
        const lookX = -Math.sin(this.yaw);
        const lookZ = -Math.cos(this.yaw);
        const candidates = patrolPool.map((pp) => {
          const w = this.map.cellToWorld(pp.cx, pp.cz);
          return {
            x: w.x,
            z: w.z,
            hasLosToPlayer: this.map.hasLineOfSight(w.x, w.z, this.playerX, this.playerZ),
          };
        });
        const drop = chooseAmbushDropPoint(
          candidates,
          this.playerX,
          this.playerZ,
          lookX,
          lookZ,
          13.5,
          24.5,
          Math.random(),
        );
        if (drop) {
          const safe = this.map.resolveSolidOverlap(drop.x, drop.z, 0.56);
          this.denisX = safe.x;
          this.denisZ = safe.z;
        }
        this.denis.root.visible = true;
        this.denis.root.position.set(this.denisX, 0, this.denisZ);
        this.denisState = 'patrol';
        this.denisPath = [];
        this.denisAlertTimer = 0;
        this.pickNextPatrolTarget();
        const dropDist = Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
        const dropProx = Math.max(0.28, 1 - dropDist / 34);
        this.audio.playVentDrop(dropProx, this.getSpatialAudioHints(this.denisX, this.denisZ));
        this.camShake = Math.max(this.camShake, 0.12 * dropProx);
        if (this.denisLineCooldown <= 0) {
          this.denisLineCooldown = 8.0;
          this.showSubtitle('Завод', DENIS_VENT_DROP_CUE, true);
        }
      } else {
        this.denisDanger = THREE.MathUtils.damp(this.denisDanger, 0.32, 2.0, dt);
        return;
      }
    }

    // Safety guarantee: Denis is always visible on foot
    if (!this.denis.root.visible) this.denis.root.visible = true;

    const diffBoost =
      this.settings.difficulty === 'easy' ? 0.76 : this.settings.difficulty === 'nightmare' ? 1.14 : 1.0;
    const detectScale =
      this.settings.difficulty === 'easy' ? 0.72 : this.settings.difficulty === 'nightmare' ? 1.18 : 1.0;
    const monsterBoost = (isMonster ? (this.bossPhase >= 1 ? 1.28 : 1.18) : 1.0) * diffBoost;

    // Detection rules: ~115° forward vision cone + peripheral + adaptive flashlight/sprint learning!
    const playerHiddenSafe =
      this.hidingLocker !== null && (!this.holdingBreath ? distToPlayer > 4.2 : true);
    const baseDetectRange = this.powerRestored
      ? 24
      : this.flashlightOn
      ? this.crouching
        ? 15
        : 22
      : this.crouching
      ? 7.5
      : 12;
    const detectRange = baseDetectRange * detectScale * adapt.visionRangeMult;
    const fwdX = Math.sin(this.denisYaw);
    const fwdZ = Math.cos(this.denisYaw);
    const toPX = distToPlayer > 1e-4 ? (this.playerX - this.denisX) / distToPlayer : 0;
    const toPZ = distToPlayer > 1e-4 ? (this.playerZ - this.denisZ) / distToPlayer : 1;
    const viewDot = fwdX * toPX + fwdZ * toPZ;
    const inVisionCone = viewDot >= 0.54; // ~115° total cone
    const peripheralRange = (this.flashlightOn ? 7.5 : 5.8) * detectScale;
    const seesPlayer = hasLos && ((inVisionCone && distToPlayer < detectRange) || distToPlayer < peripheralRange);

    const beamHitsDenis = isFlashlightBeamOnDenis({
      flashlightOn: this.flashlightOn,
      hasLos,
      distance: distToPlayer,
      maxRange: esc.flashlightReactRange,
      playerLookX: -Math.sin(this.yaw),
      playerLookZ: -Math.cos(this.yaw),
      denisX: this.denisX,
      denisZ: this.denisZ,
      playerX: this.playerX,
      playerZ: this.playerZ,
      hiding: this.hidingLocker !== null,
    });
    if (beamHitsDenis && this.denisState !== 'hunt' && this.denisFlashlightCooldown <= 0) {
      this.denisFlashlightCooldown = 6.5;
      this.denisHabits = recordPlayerHabit(this.denisHabits, 'flashlight_spot', this.simTime);
      this.showSubtitle(
        this.getDenisSpeaker(),
        DENIS_FLASHLIGHT_LINES[Math.floor(Math.random() * DENIS_FLASHLIGHT_LINES.length)],
        true,
      );
      this.alertDenis(this.playerX, this.playerZ, true, 'footstep', 0.88);
    }

    const hearsPlayer =
      !this.hidingLocker &&
      ((this.sprinting && distToPlayer < 22 * detectScale * adapt.hearingRangeMult) ||
        (this.noiseLevel > 0.65 && distToPlayer < 32 * detectScale * adapt.hearingRangeMult));

    const hidingBreathingLoudly = Boolean(
      this.hidingLocker && !this.holdingBreath && distToPlayer < 4.2 * detectScale && hasLos,
    );
    const suspRes = stepSuspicionMeter({
      current: this.denisSuspicion,
      dt,
      seesPlayer: !playerHiddenSafe && seesPlayer,
      distToPlayer,
      detectRange,
      viewDot,
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      hidingBreathingLoudly,
      isMonster,
      difficulty: this.settings.difficulty,
    });
    this.denisSuspicion = suspRes.suspicion;

    if (suspRes.triggerStalk && this.denisState !== 'hunt' && this.denisState !== 'stalk') {
      // Fair Alien: Isolation "pause-and-stare" telegraph before breaking into full hunt!
      this.denisState = 'stalk';
      this.denisStalkTimer = isMonster ? 0.55 : 0.82;
      this.denisLastPlayerX = this.playerX;
      this.denisLastPlayerZ = this.playerZ;
      this.denisTargetX = this.playerX;
      this.denisTargetZ = this.playerZ;
      this.denisAlertTimer = 5.5;
      this.audio.playSuspicionSting(0.68);
      if (this.denisLineCooldown <= 0 && !this.audio.isVoicePlaying()) {
        this.denisLineCooldown = 8.0;
        this.showSubtitle(
          this.getDenisSpeaker(),
          DENIS_STALK_LINES[Math.floor(Math.random() * DENIS_STALK_LINES.length)],
          true,
        );
      }
    }

    if (!playerHiddenSafe && (suspRes.triggerHunt || hidingBreathingLoudly)) {
      if (this.denisState !== 'hunt') {
        this.audio.playSpottedSting();
        if (this.denisLineCooldown <= 0) {
          this.denisLineCooldown = 7.0;
          const pool = isMonster ? MONSTER_HUNT_LINES : DENIS_HUNT_LINES;
          this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)], true);
        }
      }
      if (this.denisHasSeenPlayer && dt > 1e-3) {
        const vx = (this.playerX - this.denisLastPlayerX) / dt;
        const vz = (this.playerZ - this.denisLastPlayerZ) / dt;
        this.denisLastVelX = THREE.MathUtils.lerp(this.denisLastVelX, THREE.MathUtils.clamp(vx, -7, 7), 0.35);
        this.denisLastVelZ = THREE.MathUtils.lerp(this.denisLastVelZ, THREE.MathUtils.clamp(vz, -7, 7), 0.35);
      }
      this.denisLastPlayerX = this.playerX;
      this.denisLastPlayerZ = this.playerZ;
      this.denisHasSeenPlayer = true;
      this.denisState = 'hunt';
      this.denisStalkTimer = 0;
      this.denisTargetX = this.playerX;
      this.denisTargetZ = this.playerZ;
      this.denisAlertTimer = 7.5;
    } else if (this.denisState === 'hunt' && this.denisHasSeenPlayer && !seesPlayer) {
      // Just lost sight: project velocity 1.1s ahead to intercept around corners!
      const predX = this.denisLastPlayerX + this.denisLastVelX * 1.1;
      const predZ = this.denisLastPlayerZ + this.denisLastVelZ * 1.1;
      const clamped = this.map.resolveSolidOverlap(predX, predZ, 0.56);
      this.denisTargetX = clamped.x;
      this.denisTargetZ = clamped.z;
      this.denisHasSeenPlayer = false;
      this.denisPathTimer = 0;
    } else if (hearsPlayer && this.denisState !== 'hunt' && this.denisState !== 'stalk') {
      this.alertDenis(this.playerX, this.playerZ, false, 'footstep', this.sprinting ? 0.82 : 0.6);
    }

    const buildSearchFan = (originX: number, originZ: number) => {
      const pts: Array<{ x: number; z: number }> = [];
      const vx = this.denisLastVelX;
      const vz = this.denisLastVelZ;
      const vLen = Math.hypot(vx, vz);
      const dirX = vLen > 0.4 ? vx / vLen : Math.sin(this.denisYaw);
      const dirZ = vLen > 0.4 ? vz / vLen : Math.cos(this.denisYaw);
      const perpX = -dirZ;
      const perpZ = dirX;
      // Prioritize lockers the player repeatedly hid in!
      const memLocker = pickSuspiciousLocker(
        this.usedLockerCounts,
        this.map.lockers,
        originX,
        originZ,
        12.5,
      );
      if (memLocker) {
        pts.push(this.map.resolveSolidOverlap(memLocker.exitX, memLocker.exitZ, 0.56));
      }
      // Check recent sound event location if distinct
      const topSound = pickTopSoundEvent(this.soundEvents, this.simTime, esc.soundMemorySec);
      if (topSound && Math.hypot(topSound.x - originX, topSound.z - originZ) > 3.5) {
        pts.push(this.map.resolveSolidOverlap(topSound.x, topSound.z, 0.56));
      }
      pts.push(this.map.resolveSolidOverlap(originX + perpX * 3.8, originZ + perpZ * 3.8, 0.56));
      pts.push(this.map.resolveSolidOverlap(originX - perpX * 3.8, originZ - perpZ * 3.8, 0.56));
      pts.push(this.map.resolveSolidOverlap(originX + dirX * 3.4, originZ + dirZ * 3.4, 0.56));
      this.denisSearchPoints = pts.slice(0, esc.searchFanCount);
      this.denisSearchIdx = 0;
      if (this.denisSearchPoints.length > 0) {
        this.denisTargetX = this.denisSearchPoints[0].x;
        this.denisTargetZ = this.denisSearchPoints[0].z;
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
        this.denisPathTimer = 0.65;
      }
    };

    // State speed & A* goal selection
    let targetSpeed = (this.powerRestored ? 4.3 : 3.3) * monsterBoost;
    if (this.denisState === 'patrol') {
      const patrolPool = this.eastUnlocked ? this.map.eastPatrolPoints : this.map.patrolPoints;
      const pp = patrolPool[this.denisPatrolIdx % patrolPool.length];
      const pw = this.map.cellToWorld(pp.cx, pp.cz);
      if (Math.hypot(pw.x - this.denisX, pw.z - this.denisZ) < 2.2) {
        this.pickNextPatrolTarget();
      } else if (this.denisPathTimer <= 0 || this.denisPath.length === 0) {
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, pw.x, pw.z);
        this.denisPathTimer = 1.6;
        if (this.denisPath.length === 0) this.pickNextPatrolTarget();
      }
      if (this.denisLineCooldown <= 0 && distToPlayer < 34 && !this.audio.isVoicePlaying() && this.audio.getActiveTapeKey() === null) {
        this.denisLineCooldown = 15 + Math.random() * 6;
        const pool = isMonster ? MONSTER_PATROL_LINES : DENIS_PATROL_LINES;
        this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)]);
      }
    } else if (this.denisState === 'stalk') {
      this.denisStalkTimer = Math.max(0, this.denisStalkTimer - dt);
      this.denisAlertTimer -= dt;
      // Pause-and-stare intently toward last glimpse before advancing slowly toward it
      const stareYaw = Math.atan2(this.denisLastPlayerX - this.denisX, this.denisLastPlayerZ - this.denisZ);
      let dSY = stareYaw - this.denisYaw;
      while (dSY > Math.PI) dSY -= Math.PI * 2;
      while (dSY < -Math.PI) dSY += Math.PI * 2;
      this.denisYaw += dSY * Math.min(1, dt * 6.5);
      if (this.denisStalkTimer > 0) {
        targetSpeed = 0;
      } else {
        targetSpeed = (this.powerRestored ? 4.8 : 3.9) * monsterBoost;
        if (this.denisPathTimer <= 0 || this.denisPath.length === 0) {
          this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
          this.denisPathTimer = 0.7;
        }
        const reached = Math.hypot(this.denisTargetX - this.denisX, this.denisTargetZ - this.denisZ) < 2.0;
        if (reached || this.denisAlertTimer <= 0) {
          this.denisState = 'search';
          this.denisAlertTimer = 6.5;
          this.denisScanPauseTimer = 1.3;
          buildSearchFan(this.denisTargetX, this.denisTargetZ);
        }
      }
    } else if (this.denisState === 'investigate' || this.denisState === 'search') {
      if (this.denisScanPauseTimer > 0) {
        this.denisScanPauseTimer = Math.max(0, this.denisScanPauseTimer - dt);
        targetSpeed = 0;
      } else {
        targetSpeed = (this.powerRestored ? 5.1 : 4.1) * monsterBoost;
      }
      this.denisAlertTimer -= dt;
      if (this.denisPathTimer <= 0 || this.denisPath.length === 0) {
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
        this.denisPathTimer = 0.78;
      }
      const arrived = Math.hypot(this.denisTargetX - this.denisX, this.denisTargetZ - this.denisZ) < 2.0;
      if (arrived || this.denisAlertTimer <= 0) {
        if (this.denisState === 'investigate') {
          this.denisState = 'search';
          this.denisAlertTimer = 6.8;
          this.denisScanPauseTimer = 1.25;
          buildSearchFan(this.denisTargetX, this.denisTargetZ);
          if (this.denisLineCooldown <= 0 && !this.audio.isVoicePlaying() && this.audio.getActiveTapeKey() === null) {
            this.denisLineCooldown = 10.0;
            const pool = isMonster ? MONSTER_PATROL_LINES : DENIS_SEARCH_LINES;
            this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)]);
          }
        } else if (arrived && this.denisSearchIdx + 1 < this.denisSearchPoints.length && this.denisAlertTimer > 1.2) {
          this.denisSearchIdx++;
          this.denisScanPauseTimer = 0.95;
          this.denisTargetX = this.denisSearchPoints[this.denisSearchIdx].x;
          this.denisTargetZ = this.denisSearchPoints[this.denisSearchIdx].z;
          this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
          this.denisPathTimer = 0.65;
        } else {
          this.denisState = 'patrol';
          this.denisSearchPoints = [];
          this.pickNextPatrolTarget();
        }
      }
    } else if (this.denisState === 'hunt') {
      targetSpeed =
        this.chaseFatalMistake && !this.puzzleEntered
          ? 14.5
          : (this.powerRestored ? 6.4 : 5.4) * monsterBoost;
      this.denisAlertTimer -= dt;
      if (this.denisPathTimer <= 0) {
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
        this.denisPathTimer = this.chaseFatalMistake ? 0.14 : this.bossPhase >= 1 ? 0.25 : 0.35;
      }
      if (!seesPlayer && this.denisAlertTimer <= 0) {
        this.denisState = 'search';
        this.denisAlertTimer = 6.2;
        this.denisScanPauseTimer = 1.2;
        buildSearchFan(this.denisTargetX, this.denisTargetZ);
      }
    }

    // Move straight ONLY if path to target is genuinely clear of ALL walls AND machines; otherwise follow smoothed A*!
    let moveX = 0;
    let moveZ = 0;
    const directClear =
      this.denisState === 'hunt' &&
      !this.hidingLocker &&
      hasLos &&
      this.map.hasClearMoveLine(this.denisX, this.denisZ, this.playerX, this.playerZ, 0.54);

    if (directClear) {
      moveX = this.playerX - this.denisX;
      moveZ = this.playerZ - this.denisZ;
    } else {
      // Advance past reached waypoints smoothly
      while (this.denisPath.length > 0) {
        const wp = this.denisPath[0];
        if (Math.hypot(wp.x - this.denisX, wp.z - this.denisZ) < 1.05) {
          this.denisPath.shift();
        } else {
          break;
        }
      }
      if (this.denisPath.length > 0) {
        const wp = this.denisPath[0];
        moveX = wp.x - this.denisX;
        moveZ = wp.z - this.denisZ;
      }
    }

    const len = Math.hypot(moveX, moveZ);
    const bodyRadius = 0.52;

    // Denis pounds & breaches closed compartment doors directly in front of him!
    const blockingDoor = this.map.compartmentDoors.find(
      (cd) => !cd.open && Math.hypot(cd.x - this.denisX, cd.z - this.denisZ) < 2.85,
    );
    if (blockingDoor) {
      if (this.denisDoorBreachId !== blockingDoor.id) {
        this.denisDoorBreachId = blockingDoor.id;
        if (this.denisLineCooldown <= 0) {
          this.denisLineCooldown = 7.0;
          this.showSubtitle(
            this.getDenisSpeaker(),
            DENIS_DOOR_FORCE_LINES[Math.floor(Math.random() * DENIS_DOOR_FORCE_LINES.length)],
            true,
          );
        }
      }
      const step = advanceDenisDoorBreach(
        blockingDoor.breachProgress,
        dt * adapt.doorBreachSpeedMult,
        this.denisForm,
        this.settings.difficulty,
        blockingDoor.slammed,
      );
      blockingDoor.breachProgress = step.nextProgress;
      const prox = Math.max(0, 1 - distToPlayer / 32);
      if (step.poundCue && prox > 0.06) {
        this.audio.playLockerKnock(prox, this.getSpatialAudioHints(this.denisX, this.denisZ));
        if (distToPlayer < 16) this.camShake = Math.max(this.camShake, 0.1 * prox);
      }
      if (step.breached) {
        this.map.setCompartmentDoorOpen(blockingDoor.id, true, false);
        const rig = this.factory.compartmentDoorRigs.find((r) => r.id === blockingDoor.id);
        if (rig) {
          rig.targetOpen = 1;
          rig.ledMat.emissive.setHex(0x52eb94);
        }
        if (prox > 0.05) {
          this.audio.playDoorSlam(this.getSpatialAudioHints(this.denisX, this.denisZ));
          if (distToPlayer < 18) this.camShake = Math.max(this.camShake, 0.14 * prox);
        }
        this.denisDoorBreachId = null;
      }
      this.denisSpeed = 0;
      this.denisYaw = Math.atan2(blockingDoor.x - this.denisX, blockingDoor.z - this.denisZ);
      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime * 1.4, 0, true, this.powerRestored || isMonster, 0.65);
      return;
    } else {
      this.denisDoorBreachId = null;
    }

    if (len > 0.05 && targetSpeed > 0.01) {
      const baseNx = moveX / len;
      const baseNz = moveZ / len;
      const stepDist = targetSpeed * dt;

      // Angled whisker steering so Denis gracefully slides around unexpected corners, pillars & machines!
      let chosenNx = baseNx;
      let chosenNz = baseNz;
      let moved = false;
      for (let i = 0; i < WHISKER_ANGLES.length; i++) {
        const ang = WHISKER_ANGLES[i] * this.denisSideDir;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const tx = baseNx * ca - baseNz * sa;
        const tz = baseNx * sa + baseNz * ca;
        const probe = Math.max(stepDist, 0.34);
        if (!this.map.isSolidWorld(this.denisX + tx * probe, this.denisZ + tz * probe, bodyRadius)) {
          chosenNx = tx;
          chosenNz = tz;
          this.denisX += tx * stepDist;
          this.denisZ += tz * stepDist;
          moved = true;
          break;
        }
      }
      if (!moved) {
        // Axis-slide fallback
        const cx = this.denisX + baseNx * stepDist;
        const cz = this.denisZ + baseNz * stepDist;
        if (!this.map.isSolidWorld(cx, this.denisZ, bodyRadius)) {
          this.denisX = cx;
          moved = true;
        }
        if (!this.map.isSolidWorld(this.denisX, cz, bodyRadius)) {
          this.denisZ = cz;
          moved = true;
        }
      }

      // Stuck detector: force instant A* re-route + flip preferred bypass side if barely progressing!
      this.denisStuckTimer += dt;
      if (this.denisStuckTimer >= 0.5) {
        const movedDist = Math.hypot(this.denisX - this.denisStuckX, this.denisZ - this.denisStuckZ);
        if (movedDist < 0.28) {
          this.denisSideDir = -this.denisSideDir;
          this.denisPathTimer = 0;
          if (this.map.isSolidWorld(this.denisX, this.denisZ, bodyRadius)) {
            const fixedD = this.map.resolveSolidOverlap(this.denisX, this.denisZ, bodyRadius + 0.02);
            this.denisX = fixedD.x;
            this.denisZ = fixedD.z;
          }
          if (this.denisState === 'patrol') {
            this.pickNextPatrolTarget();
          } else {
            this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
          }
        }
        this.denisStuckX = this.denisX;
        this.denisStuckZ = this.denisZ;
        this.denisStuckTimer = 0;
      }

      const targetYaw = Math.atan2(chosenNx, chosenNz);
      let dYaw = targetYaw - this.denisYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      this.denisYaw += dYaw * Math.min(1, dt * 8.5);
      this.denisSpeed = moved ? targetSpeed : 0;

      // Heavy metallic footsteps audible through walls + wet bootprint decals + locker knocks
      if (moved) {
        const lastTr = this.denisTrail[this.denisTrail.length - 1];
        if (!lastTr || Math.hypot(this.denisX - lastTr.x, this.denisZ - lastTr.z) >= 2.6) {
          this.denisTrail.push({ x: this.denisX, z: this.denisZ });
          if (this.denisTrail.length > 20) this.denisTrail.shift();
        }
        this.denisBootDist += stepDist;
        if (this.denisBootDist >= 1.2) {
          this.denisBootDist = 0;
          this.spawnDenisBootprint(this.denisX, this.denisZ, this.denisYaw);
        }
        this.denisFootstepTimer -= dt;
        if (this.denisFootstepTimer <= 0) {
          this.denisFootstepTimer = this.denisState === 'hunt' ? 0.34 : 0.56;
          const prox = Math.max(0, 1 - distToPlayer / 38);
          if (prox > 0.05) {
            this.audio.playFootstep(
              true,
              prox,
              this.denisState === 'hunt' || isMonster,
              this.getSpatialAudioHints(this.denisX, this.denisZ),
            );
          }
        }
      }
      // Locker memory + adaptive habit learning: Denis knocks & rips open overused lockers!
      if ((this.denisState === 'search' || this.denisState === 'stalk') && this.lockerKnockCooldown <= 0) {
        const nearbyLocker = pickSuspiciousLocker(
          this.usedLockerCounts,
          this.map.lockers,
          this.denisX,
          this.denisZ,
          6.0,
        );
        if (nearbyLocker) {
          const uses = this.usedLockerCounts[nearbyLocker.id] ?? 0;
          const adaptedChance = Math.min(0.95, esc.lockerCheckChance + adapt.lockerCheckBonus);
          const adaptedRipThreshold = Math.max(1, esc.ripOpenUsesThreshold + adapt.ripOpenThresholdDelta);
          if (uses > 0 || nearbyLocker.id === this.lastLockerUsedId || Math.random() < adaptedChance) {
            this.lockerKnockCooldown = Math.max(5.5, 8.8 - adapt.aggressionTier * 0.9);
            const prox = Math.max(0, 1 - distToPlayer / 30);
            if (prox > 0.05) {
              const adaptedVol = Math.min(1, prox * (1 + Math.min(0.45, uses * 0.16)));
              this.audio.playLockerKnock(adaptedVol, this.getSpatialAudioHints(nearbyLocker.x, nearbyLocker.z));
              if (distToPlayer < 13) this.camShake = Math.max(this.camShake, (uses >= 2 ? 0.15 : 0.09) * prox);
              if (this.hidingLocker?.id === nearbyLocker.id) {
                this.denisDanger = Math.max(this.denisDanger, uses >= 2 ? 0.92 : 0.72);
              }
            }
            if ((uses >= 1 || this.denisHabits.lockerHides >= 2) && this.denisLineCooldown <= 0) {
              this.denisLineCooldown = 7.2;
              this.showSubtitle(
                this.getDenisSpeaker(),
                DENIS_LOCKER_MEMORY_LINES[Math.floor(Math.random() * DENIS_LOCKER_MEMORY_LINES.length)],
                true,
              );
            }
            if (
              this.hidingLocker?.id === nearbyLocker.id &&
              uses >= adaptedRipThreshold &&
              !this.holdingBreath
            ) {
              const rig = this.factory.lockerRigs.get(nearbyLocker.id);
              if (rig) rig.targetOpen = 1;
              this.hidingLocker = null;
              this.audio.playDoorSlam();
              this.camShake = Math.max(this.camShake, 0.28);
              this.denisState = 'hunt';
              this.denisTargetX = this.playerX;
              this.denisTargetZ = this.playerZ;
              this.denisAlertTimer = 8.0;
            }
          }
        }
      }
    } else {
      this.denisSpeed = 0;
      // Creepy scanning head turn while pausing to sweep corners & doorways
      if (this.denisState === 'search' || this.denisState === 'investigate') {
        this.denisYaw += Math.sin(this.simTime * 2.1) * dt * 1.4;
      }
    }

    // Eerie low-frequency growl when Monster Denis stalks nearby
    if (isMonster) {
      this.monsterGrowlCooldown -= dt;
      if (this.monsterGrowlCooldown <= 0 && distToPlayer < 32) {
        this.monsterGrowlCooldown = 6.5 + Math.random() * 5.0;
        this.audio.playMonsterGrowl(Math.max(0.15, 1 - distToPlayer / 32));
      }
    }

    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = this.denisYaw;
    this.denis.updateAnimation(
      this.simTime,
      this.denisSpeed,
      this.denisState === 'hunt',
      this.powerRestored || isMonster,
      this.denisLunge,
      undefined,
      this.denisState === 'stalk' || this.denisSuspicion >= 0.35,
    );

    // Smooth danger factor incorporating Director menace & suspicion for heartbeat / vignette tension
    const rawDanger = Math.max(0, 1 - distToPlayer / 24);
    const boost = this.denisState === 'hunt' ? 0.3 : this.denisState === 'stalk' ? 0.2 : 0;
    const menaceFloor = this.denisDirector.menace * 0.0045;
    this.denisDanger = THREE.MathUtils.damp(
      this.denisDanger,
      Math.min(1, Math.max(rawDanger + boost, menaceFloor)),
      4.0,
      dt,
    );

    // Catch check!
    const catchDist = this.hidingLocker ? (this.holdingBreath ? 0 : 2.3) : isMonster ? 2.25 : 1.95;
    if (catchDist > 0 && distToPlayer < catchDist && hasLos) {
      this.triggerCaught();
    }
  }

  private triggerCaught() {
    this.cctvActive = false;
    this.cctvDenisVisible = false;
    this.cctvScareTimer = 0;
    this.mapExpanded = false;
    this.phoneOpen = false;
    this.playerBody?.hidePhoneImmediate();
    this.phase = 'jumpscare';
    this.denisState = 'caught';
    this.denisLunge = 1;
    this.jumpscareTime = 0;
    this.jumpscareFlash = 1;
    this.jumpscareSlap = 0;
    this.jumpscareSlapPlayed = false;
    this.jumpscareThudPlayed = false;
    this.camera.near = 0.04;
    this.camera.updateProjectionMatrix();
    this.hidingLocker = null;
    this.holdingBreath = false;
    this.touchHoldBreath = false;
    this.playerMoveSpeed = 0;
    this.audio.stopPlayerFootsteps();
    this.subtitle = null;
    this.exitPointerLockSafe();

    // Pick a GUARANTEED unobstructed camera direction facing straight at Denis's face!
    const prefDx = this.playerX - this.denisX;
    const prefDz = this.playerZ - this.denisZ;
    const prefLen = Math.hypot(prefDx, prefDz);
    const baseAngle = prefLen > 0.05 ? Math.atan2(prefDx, prefDz) : this.yaw + Math.PI;
    const checkDist = this.denisForm === 'monster' ? 1.85 : 1.45;
    let chosenAng = baseAngle;
    for (let i = 0; i < 8; i++) {
      const ang = baseAngle + i * (Math.PI / 4);
      const sx = this.denisX + Math.sin(ang) * checkDist;
      const sz = this.denisZ + Math.cos(ang) * checkDist;
      if (!this.map.isSolidWorld(sx, sz, 0.25) && this.map.hasClearMoveLine(this.denisX, this.denisZ, sx, sz, 0.2)) {
        chosenAng = ang;
        break;
      }
    }
    this.jumpscareCamDirX = Math.sin(chosenAng);
    this.jumpscareCamDirZ = Math.cos(chosenAng);
    // Spin Denis DEAD-ON toward the camera immediately!
    this.denisYaw = chosenAng;
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = this.denisYaw;

    this.audio.stopCharacterVoice();
    this.audio.playJumpscare(this.denisForm === 'monster');
    if (this.settings.vibrationEnabled) {
      try {
        navigator.vibrate?.([180, 35, 290, 45, 210]);
      } catch {
        // ignore unsupported vibration API
      }
    }
    this.emitHud();
  }

  private finishJumpscare() {
    this.phase = 'caught';
    this.phoneOpen = false;
    this.playerBody?.hidePhoneImmediate();
    this.jumpscareFlash = 0;
    this.jumpscareSlap = 0;
    this.jumpscareLight.intensity = 0;
    this.jumpscareRimLight.intensity = 0;
    this.camera.near = 0.08;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.showSubtitle(
      this.getDenisSpeaker(),
      this.denisForm === 'monster' ? MONSTER_CAUGHT_LINE : DENIS_CAUGHT_LINE,
      true,
    );
    this.emitHud();
  }

  private spawnDenisBootprint(x: number, z: number, yaw: number) {
    if (!this.bootprintTex) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 128);
      ctx.fillStyle = 'rgba(18, 12, 8, 0.62)';
      // Heavy ribbed boot sole
      ctx.beginPath();
      ctx.ellipse(32, 42, 20, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(32, 98, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      this.bootprintTex = new THREE.CanvasTexture(c);
      this.bootprintTex.colorSpace = THREE.SRGBColorSpace;
      this.bootprintGeo = new THREE.PlaneGeometry(0.28, 0.56);
      this.bootprintMat = new THREE.MeshBasicMaterial({
        map: this.bootprintTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
    }
    const maxPrints = this.isSoftwareGl ? 20 : 44;
    let mesh: THREE.Mesh;
    if (this.bootprints.length < maxPrints) {
      mesh = new THREE.Mesh(this.bootprintGeo!, this.bootprintMat!);
      this.scene.add(mesh);
      this.bootprints.push(mesh);
    } else {
      mesh = this.bootprints[this.bootprintIdx % maxPrints];
      this.bootprintIdx++;
    }
    const side = this.denisBootStepLeft ? -0.19 : 0.19;
    this.denisBootStepLeft = !this.denisBootStepLeft;
    const rx = Math.cos(yaw) * side;
    const rz = -Math.sin(yaw) * side;
    mesh.position.set(x + rx, 0.016, z + rz);
    mesh.rotation.set(-Math.PI / 2, 0, -yaw);
  }

  private computeShiftBadges(): Array<{ id: string; title: string; detail: string }> {
    const out: Array<{ id: string; title: string; detail: string }> = [];
    if (this.usedLockerCount === 0) {
      out.push({ id: 'no_locker', title: 'Стальные нервы', detail: 'Ни разу не прятался в шкафу' });
    }
    if (this.boltsThrownCount === 0) {
      out.push({ id: 'no_bolt', title: 'Экономный слесарь', detail: 'Не бросил ни одного болта' });
    }
    if (this.elapsedSeconds < 420) {
      out.push({ id: 'speedrun', title: 'Быстрая смена', detail: 'Прошёл быстрее 7 минут' });
    }
    if (this.steamTrapsTriggered > 0) {
      out.push({ id: 'steam', title: 'Пар в рожу', detail: `Сорвал паровой вентиль ×${this.steamTrapsTriggered}` });
    }
    if (this.settings.difficulty === 'nightmare') {
      out.push({ id: 'nightmare', title: 'Ночной кошмар', detail: 'Выжил на максимальной сложности' });
    }
    if (this.tapesPlayed >= this.map.tapes.length) {
      out.push({ id: 'archivist', title: 'Архивариус', detail: 'Прослушал все кассеты смены' });
    }
    if (this.secretDiskCollected) {
      out.push({ id: 'truth', title: 'Правда о Заводе №13', detail: 'Нашёл «Архивный диск №0» в Секторе-0' });
    }
    if (this.activeEndingId === 'overload_heroic') {
      out.push({ id: 'hero', title: 'Точка невозврата', detail: 'Перегрузил ЭП-13 и похоронил объект' });
    }
    if (this.activeEndingId === 'gate_escape') {
      out.push({ id: 'survivor', title: 'Свободный слесарь', detail: 'Вырвался через Южную проходную' });
    }
    const ch = this.getChallenges();
    if (ch.ironman) {
      out.push({ id: 'ch_ironman', title: 'Одна жизнь', detail: 'Пройдено без сохранений и чекпоинтов' });
    }
    if (ch.speedrun) {
      out.push({ id: 'ch_speedrun', title: 'Спидран', detail: 'Забег на рекорд времени' });
    }
    if (this.chaseHits >= 3) {
      out.push({ id: 'chase_master', title: 'Хладнокровие в туннеле', detail: 'Отбиты все 3 рывка в погоне' });
    }
    return out;
  }

  private startEndingCutscene(endingId: EndingId) {
    this.activeEndingId = endingId;
    this.phase = 'descent_cutscene';
    this.descentTime = 0;
    this.descentThumpPlayed = false;
    this.lastDescentFrame = null;
    this.keys.clear();
    this.isDraggingLook = false;
    this.exitPointerLockSafe();
    this.audio.stopTapeVoice();
    this.audio.stopCharacterVoice();

    if (endingId === 'gate_escape') {
      this.descentDuration = GATE_ESCAPE_DURATION;
      this.scene.fog = new THREE.FogExp2(0x0c1816, 0.016);
      this.hemiLight.color.setHex(0x88b8a6);
      this.hemiLight.intensity = 0.52;
      this.showSubtitle('Завод', GATE_ESCAPE_LINE, false);
    } else if (endingId === 'overload_heroic') {
      this.descentDuration = OVERLOAD_DURATION;
      this.factory.pressArcGroup.visible = true;
      this.scene.fog = new THREE.FogExp2(0x211006, 0.024);
      this.hemiLight.color.setHex(0xf09234);
      this.hemiLight.intensity = 0.45;
      this.showSubtitle('Завод', OVERLOAD_HEROIC_LINE, false);
    } else {
      this.descentDuration = DESCENT_DURATION;
      this.map.setBlastDoorOpen('door_descent', false);
      this.factory.blastDoorRigs.forEach((d) => {
        if (d.id === 'door_descent') d.beaconMat.emissive.setHex(endingId === 'secret_sector0' ? 0x68b8c9 : 0xe62d22);
      });
      this.audio.playDoorSlam();
      if (endingId === 'secret_sector0') {
        this.scene.fog = new THREE.FogExp2(0x06161c, 0.022);
        this.hemiLight.color.setHex(0x529cb0);
        this.hemiLight.intensity = 0.32;
        this.showSubtitle('Завод', 'Диск №0 у тебя. Остаётся спуститься вглубь за правдой о Заводе №13...');
      } else {
        this.showSubtitle('Завод', 'Шлюз за спиной захлопывается. Остаётся только путь вниз...');
      }
    }
    this.emitHud();
  }

  private startDescentCutscene() {
    this.startEndingCutscene(resolveEndingId('shaft', this.secretDiskCollected));
  }

  private triggerEscaped(endingId?: EndingId) {
    if (this.devMode) return;
    this.activeEndingId = endingId ?? resolveEndingId('shaft', this.secretDiskCollected);
    this.unlockedEndings = mergeUnlockedEndings(this.unlockedEndings, this.activeEndingId);
    try {
      localStorage.setItem(ENDINGS_STORAGE_KEY, JSON.stringify(this.unlockedEndings));
    } catch {
      // ignore
    }
    this.phase = 'escaped';
    this.clearSavedRun();
    this.exitPointerLockSafe();
    if (this.bestTimeSeconds === null || this.elapsedSeconds < this.bestTimeSeconds) {
      this.bestTimeSeconds = this.elapsedSeconds;
      try {
        localStorage.setItem(BEST_TIME_STORAGE_KEY, String(this.elapsedSeconds));
      } catch {
        // ignore
      }
    }
    if (
      this.getChallenges().speedrun &&
      (this.speedrunBestSeconds === null || this.elapsedSeconds < this.speedrunBestSeconds)
    ) {
      this.speedrunBestSeconds = this.elapsedSeconds;
      try {
        localStorage.setItem(SPEEDRUN_BEST_STORAGE_KEY, String(this.elapsedSeconds));
      } catch {
        // ignore
      }
    }
    this.audio.stopTapeVoice();
    this.audio.stopCharacterVoice();
    this.audio.playPickup('fuse');
    this.showSubtitle('Завод', ENDING_META[this.activeEndingId].epilogue);
    this.emitHud();
  }

  // --- UPDATE LOOP ---
  private updatePlayer(dt: number) {
    // Arrow keys camera rotation fallback
    const turnSpeed = 2.0 * this.settings.sensitivity;
    if (this.keys.has('ArrowLeft')) this.applyLookDelta(-turnSpeed * dt, 0);
    if (this.keys.has('ArrowRight')) this.applyLookDelta(turnSpeed * dt, 0);

    // Breath holding inside locker (panic drain near Denis + involuntary gasp alert at 0!)
    const denisDist = Math.hypot(this.playerX - this.denisX, this.playerZ - this.denisZ);
    if (this.hidingLocker) {
      const wantHold = this.keys.has('Space') || this.touchHoldBreath;
      const step = stepLockerBreath(
        { breathLeft: this.breathLeft, holdingBreath: this.holdingBreath, exhausted: this.breathExhausted },
        dt,
        wantHold,
        denisDist,
        this.settings.difficulty,
      );
      this.breathLeft = step.breathLeft;
      this.holdingBreath = step.holdingBreath;
      this.breathExhausted = step.exhausted;
      this.sprinting = false;
      this.sprintToggled = false;
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, step.noiseLevel, 5, dt);
      if (step.gasped) {
        this.audio.playWakeGroan(0.62);
        this.camShake = Math.max(this.camShake, 0.08);
        this.showSubtitle('Саня', BREATH_GASP_LINE, false);
        if (!this.denisKilled && denisDist < 18) {
          this.alertDenis(this.hidingLocker.exitX, this.hidingLocker.exitZ, true, 'gasp', 0.95);
        }
      }
    } else {
      this.holdingBreath = false;
      this.breathExhausted = false;
      this.breathLeft = Math.min(100, this.breathLeft + 30 * dt);

      const keyFwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const keyStrafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
      const fwd = Math.max(-1, Math.min(1, keyFwd + this.touchMoveZ));
      const strafe = Math.max(-1, Math.min(1, keyStrafe + this.touchMoveX));
      this.strafeInput = strafe;
      const moving = Math.abs(fwd) > 0.08 || Math.abs(strafe) > 0.08;

      const crouchHold =
        this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        (this.settings.crouchMode === 'hold' && this.keys.has('KeyC'));
      const isCrouch = (this.settings.crouchMode === 'toggle' ? this.crouching : false) || crouchHold;
      const sprintKeyActive =
        this.settings.sprintMode === 'toggle'
          ? this.sprintToggled || this.touchSprint
          : this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;
      const wantSprint = sprintKeyActive && moving && !isCrouch && this.stamina > 6;
      if (!moving || isCrouch || this.stamina <= 6) {
        this.sprintToggled = false;
      }

      const staminaDrainScale =
        this.settings.difficulty === 'easy' ? 0.65 : this.settings.difficulty === 'nightmare' ? 1.2 : 1.0;
      const staminaRecoverScale =
        this.settings.difficulty === 'easy' ? 1.35 : this.settings.difficulty === 'nightmare' ? 0.9 : 1.0;

      this.exhaustedGroanCooldown = Math.max(0, this.exhaustedGroanCooldown - dt);
      this.sprinting = wantSprint;
      if (this.sprinting) {
        this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN_PER_SEC * staminaDrainScale * dt);
        if (this.stamina <= 6 && this.exhaustedGroanCooldown <= 0) {
          this.exhaustedGroanCooldown = 12.0;
          this.audio.playWakeGroan(0.32);
        }
      } else {
        this.stamina = Math.min(100, this.stamina + STAMINA_RECOVER_PER_SEC * staminaRecoverScale * dt);
      }

      if (this.devMode) {
        this.stamina = 100;
        this.battery = 100;
      }
      const speed = this.devMode && this.devNoclip
        ? (this.sprinting ? 14.0 : 7.5)
        : this.chaseFatalMistake && this.chaseDone && !this.puzzleEntered
        ? 1.15
        : (this.sprinting ? SPRINT_SPEED : isCrouch ? CROUCH_SPEED : WALK_SPEED);
      _vecForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _vecRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _vecMove.set(0, 0, 0);
      _vecMove.addScaledVector(_vecForward, fwd);
      _vecMove.addScaledVector(_vecRight, strafe);
      let actualMovedDist = 0;
      if (this.devMode && this.devNoclip) {
        if (_vecMove.lengthSq() > 0.001) {
          _vecMove.normalize();
          this.playerX += _vecMove.x * speed * dt;
          this.playerZ += _vecMove.z * speed * dt;
          actualMovedDist = speed * dt;
        }
        const vert = (this.keys.has('Space') ? 1 : 0) - (this.keys.has('KeyC') || this.keys.has('ControlLeft') ? 1 : 0);
        if (vert !== 0) {
          this.playerEyeY = THREE.MathUtils.clamp(this.playerEyeY + vert * (this.sprinting ? 7.0 : 4.2) * dt, 0.5, 18.0);
        }
        this.audio.stopPlayerFootsteps();
      } else if (_vecMove.lengthSq() > 0.001) {
        const startX = this.playerX;
        const startZ = this.playerZ;
        _vecMove.normalize();
        const totalDist = speed * dt;
        // Substepped anti-tunneling collision resolution so sprinting diagonally can never clip thin walls/corners
        const steps = Math.max(1, Math.ceil(totalDist / 0.16));
        const stepDx = (_vecMove.x * totalDist) / steps;
        const stepDz = (_vecMove.z * totalDist) / steps;
        if (this.map.isSolidWorld(this.playerX, this.playerZ, PLAYER_RADIUS)) {
          const fixedP = this.map.resolveSolidOverlap(this.playerX, this.playerZ, PLAYER_RADIUS);
          this.playerX = fixedP.x;
          this.playerZ = fixedP.z;
        }
        for (let s = 0; s < steps; s++) {
          const nx = this.playerX + stepDx;
          if (!this.map.isSolidWorld(nx, this.playerZ, PLAYER_RADIUS)) this.playerX = nx;
          const nz = this.playerZ + stepDz;
          if (!this.map.isSolidWorld(this.playerX, nz, PLAYER_RADIUS)) this.playerZ = nz;
        }
        if (this.map.isSolidWorld(this.playerX, this.playerZ, PLAYER_RADIUS)) {
          const fixedP = this.map.resolveSolidOverlap(this.playerX, this.playerZ, PLAYER_RADIUS);
          this.playerX = fixedP.x;
          this.playerZ = fixedP.z;
        }
        actualMovedDist = Math.hypot(this.playerX - startX, this.playerZ - startZ);
        const instSpeed = dt > 1e-4 ? actualMovedDist / dt : 0;
        if (instSpeed > 0.35) {
          this.headBobPhase += dt * (this.sprinting ? 13.5 : isCrouch ? 6.8 : 9.6);
          this.footstepTimer -= dt;
          if (this.footstepTimer <= 0) {
            this.footstepTimer = this.sprinting ? 0.28 : isCrouch ? 0.62 : 0.44;
            if (!isCrouch) {
              const inPuddle = this.factory.puddleZones.some(
                (pz) =>
                  Math.abs(this.playerX - pz.x) < pz.rx &&
                  Math.abs(this.playerZ - pz.z) < pz.rz,
              );
              const onGrate = this.factory.grateZones.some(
                (gz) =>
                  Math.abs(this.playerX - gz.x) < gz.rx &&
                  Math.abs(this.playerZ - gz.z) < gz.rz,
              );
              if (inPuddle) {
                this.audio.playPuddleSplash(this.sprinting);
                this.noiseLevel = Math.max(this.noiseLevel, this.sprinting ? 0.98 : 0.68);
                if (this.sprinting) this.alertDenis(this.playerX, this.playerZ, false);
              } else if (onGrate) {
                this.audio.playGrateClank(this.sprinting);
                this.noiseLevel = Math.max(this.noiseLevel, this.sprinting ? 0.94 : 0.64);
                if (this.sprinting) this.alertDenis(this.playerX, this.playerZ, false);
              } else {
                const stepVol = isCrouch ? 0.38 : this.sprinting ? 1.0 : 0.78;
                this.audio.playFootstep(false, stepVol, this.sprinting);
              }
              // Weighty grounded step dip
              this.footDip = this.sprinting ? 0.048 : isCrouch ? 0.01 : 0.018;
            }
          }
        } else {
          // Blocked by a wall/corner or barely moving: cut active step & reset timer to avoid phantom steps
          this.audio.stopPlayerFootsteps();
          this.footstepTimer = Math.max(this.footstepTimer, 0.2);
        }
      } else {
        // Player stopped cleanly in place: fade out ringing step sample immediately & prevent stale timer fire
        this.audio.stopPlayerFootsteps();
        this.footstepTimer = Math.max(this.footstepTimer, 0.2);
      }
      this.playerMoveSpeed = dt > 1e-4 ? Math.min(SPRINT_SPEED, actualMovedDist / dt) : 0;

      const targetNoise = this.devMode ? 0 : this.sprinting ? 0.92 : moving ? (isCrouch ? 0.08 : 0.34) : 0.02;
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, targetNoise, 6, dt);

      if (!(this.devMode && this.devNoclip)) {
        const targetEye = isCrouch ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
        this.playerEyeY = THREE.MathUtils.damp(this.playerEyeY, targetEye, 10, dt);
      }

      // Trigger REAL playable chase the moment Sanya steps into the unlocked green chase tunnel doorway
      if (
        !this.devMode &&
        this.powerRestored &&
        !this.puzzleEntered &&
        !this.chaseDone &&
        this.playerX > CHASE_START_X - 1.0 &&
        this.playerZ > 11.5 * this.map.cellSize &&
        this.playerZ < 21.0 * this.map.cellSize
      ) {
        this.triggerPlayableChase();
      }

      // Live QTE encounters along the 116m playable chase tunnel (steam valve, bolt ricochet, dropping shutter!)
      if (this.chaseDone && !this.puzzleEntered) {
        if (this.chasePromptResultTimer > 0) {
          this.chasePromptResultTimer -= dt;
          if (this.chasePromptResultTimer <= 0) {
            this.chasePrompt = null;
          }
        }
        const activeStation = CHASE_QTE_STATIONS.find(
          (st) =>
            this.playerX >= st.triggerMinX &&
            this.playerX <= st.triggerMaxX &&
            !this.chasePromptHandled.has(st.id),
        );
        if (activeStation) {
          const span = Math.max(1, activeStation.triggerMaxX - activeStation.triggerMinX);
          const progress = THREE.MathUtils.clamp(1 - (this.playerX - activeStation.triggerMinX) / span, 0.02, 1);
          const prev = this.chasePrompt;
          if (this.phoneOpen) {
            this.phoneOpen = false;
            this.playerBody?.hidePhoneImmediate();
          }
          this.chasePrompt = {
            id: activeStation.id,
            label: activeStation.label,
            progress,
            status: 'active',
          };
          if (
            !prev ||
            prev.id !== activeStation.id ||
            prev.status !== 'active' ||
            Math.abs(prev.progress - progress) >= 0.035
          ) {
            this.emitHud();
          }
        } else {
          const missedStation = CHASE_QTE_STATIONS.find(
            (st) => this.playerX > st.triggerMaxX && !this.chasePromptHandled.has(st.id),
          );
          if (missedStation) {
            this.chasePromptHandled.add(missedStation.id);
            this.chasePrompt = {
              id: missedStation.id,
              label: missedStation.label,
              progress: 0,
              status: 'miss',
            };
            this.chasePromptResultTimer = 1.05;
            this.chaseStumbleShake = 0.34;
            this.camShake = Math.max(this.camShake, 0.3);
            // Missing even ONE QTE triggers lethal chase lock: Sanya stumbles while Denis physically charges in (zero teleport!)
            this.chaseFatalMistake = true;
            this.denisForm = 'monster';
            this.denis.setTransform(1);
            this.denisStunTimer = 0;
            this.denisState = 'hunt';
            this.denisTargetX = this.playerX;
            this.denisTargetZ = this.playerZ;
            this.denisAlertTimer = 30.0;
            this.denisPathTimer = 0;
            this.audio.playLockerKnock(1.0);
            this.showSubtitle('Завод', 'ПРОВАЛ! Оступился — Денис настигает!', true);
            this.emitHud();
          } else if (this.chasePromptResultTimer <= 0 && this.chasePrompt?.status === 'active') {
            this.chasePrompt = null;
          }
        }
        // Symmetrical Left/Right Fork dead-end trap check (no teleport: Denis physically runs you down inside the sealed dead end!)
        const forkLocalZ = this.playerX - CHASE_START_X;
        const forkLocalX = CHASE_CENTER_Z - this.playerZ;
        if (!this.chaseFatalMistake && forkLocalZ >= CHASE_FORK_ENTRY_Z - 0.5 && forkLocalZ <= CHASE_FORK_SPLIT_Z + 1.2) {
          const safeSide = this.map.getChaseForkSafeSide();
          const inWrongDeadEnd =
            safeSide === 'left'
              ? forkLocalX <= -CHASE_FORK_TRAP_KILL_X
              : forkLocalX >= CHASE_FORK_TRAP_KILL_X;
          if (inWrongDeadEnd) {
            this.chaseFatalMistake = true;
            this.chasePrompt = null;
            this.chasePromptResultTimer = 0;
            this.denisForm = 'monster';
            this.denis.setTransform(1);
            this.denisStunTimer = 0;
            this.denisState = 'hunt';
            this.denisTargetX = this.playerX;
            this.denisTargetZ = this.playerZ;
            this.denisAlertTimer = 30.0;
            this.denisPathTimer = 0;
            this.triggerChaseSparks(forkLocalX, 1.8, forkLocalZ, 44);
            this.audio.playDoorSlam();
            this.camShake = Math.max(this.camShake, 0.34);
            this.showSubtitle('Завод', 'ТУПИК! Это обманка — выхода нет!', true);
            this.emitHud();
          }
        }
        // Keep Denis tracking Sanya continuously while chaseFatalMistake is active so he runs physically around corners
        if (this.chaseFatalMistake) {
          this.denisTargetX = this.playerX;
          this.denisTargetZ = this.playerZ;
          this.denisAlertTimer = 30.0;
        }
        // Keep a steady subtle refill on stamina inside the sprint tunnel so the chase never feels sluggish
        if (!this.chaseFatalMistake && this.sprinting && this.playerX > CHASE_START_X && this.playerX < CHASE_DOOR_X) {
          this.stamina = Math.min(100, this.stamina + 4.5 * dt);
        }
      }

      // Lock-in trigger when player escapes the 116m chase tunnel into Узел КИПиА (blocked once a fatal mistake occurred!)
      if (
        this.powerRestored &&
        !this.puzzleEntered &&
        !this.chaseFatalMistake &&
        this.playerX > CHASE_DOOR_X + 2.8 &&
        this.playerZ > 11.0 * this.map.cellSize &&
        this.playerZ < 21.0 * this.map.cellSize
      ) {
        this.puzzleEntered = true;
        this.checkpointStage = 'puzzle';
        this.chasePrompt = null;
        this.chasePromptResultTimer = 0;
        this.map.setBlastDoorOpen('door_chase_entry', false);
        this.map.setBlastDoorOpen('door_chase_in', false);
        this.map.rebuildNavGrid();
        this.factory.blastDoorRigs.forEach((d) => {
          if (d.id === 'door_chase_entry' || d.id === 'door_chase_in') d.beaconMat.emissive.setHex(0xe62d22);
        });
        // Slam Monster Denis right against the outer side of the barred steel blast door
        this.denisForm = 'monster';
        this.denis.setTransform(1);
        this.denisX = CHASE_DOOR_X - 1.18;
        this.denisZ = CHASE_CENTER_Z;
        this.denisYaw = Math.PI / 2;
        this.denis.root.position.set(this.denisX, 0, this.denisZ);
        this.denis.root.rotation.y = this.denisYaw;
        this.doorPoundTimer = 0.35;
        this.doorPoundRattle = 1.0;
        this.denisDanger = 0;
        this.denisState = 'patrol';
        this.audio.playDoorSlam();
        this.triggerChaseSparks(0, 2.2, CHASE_EXIT_DOOR_LOCAL_Z - 0.15, 36);
        this.camShake = Math.max(this.camShake, 0.25);
        this.scene.fog = new THREE.FogExp2(0x090705, 0.022);
        this.hemiLight.intensity = 0.18 + this.getEasyAmbientBoost() * 0.6;
        this.hemiLight.color.setHex(0x463626);
        this.showSubtitle('Завод', PUZZLE_LOCKED_IN_LINE, false);
        this.saveProgress();
        this.emitHud();
      }

      // South Gate escape ending (plays real 3D exit animation before credits!)
      if (
        this.denisKilled &&
        this.gateOpen &&
        this.playerX > this.map.exitZone.minX &&
        this.playerX < this.map.exitZone.maxX &&
        this.playerZ > this.map.exitZone.minZ &&
        this.playerZ < this.map.exitZone.maxZ
      ) {
        this.startEndingCutscene(resolveEndingId('gate', this.secretDiskCollected));
      }

      // Deep-descent ending trigger inside Shaft -2 tunnel (ordinary or Secret Sector-0!)
      if (
        this.denisKilled &&
        this.playerX > this.map.descentZone.minX &&
        this.playerZ > this.map.descentZone.minZ &&
        this.playerZ < this.map.descentZone.maxZ
      ) {
        this.startDescentCutscene();
      }
    }

    // Flashlight battery drain & low-battery flicker (slower on Easy, faster on Nightmare)
    const drainRate =
      this.settings.difficulty === 'easy'
        ? FLASHLIGHT_DRAIN_PER_SEC * 0.45
        : this.settings.difficulty === 'nightmare'
        ? FLASHLIGHT_DRAIN_PER_SEC * 1.28
        : FLASHLIGHT_DRAIN_PER_SEC;
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - drainRate * dt);
      if (this.battery <= 0.1) {
        this.flashlightOn = false;
        this.audio.playFlashlightClick();
      }
    }
    const lowFlicker =
      this.flashlightOn && this.battery < 18
        ? Math.sin(this.simTime * 32) > -0.35 ? 1 : 0.18
        : 1;
    // Diegetic EMI interference flicker when Denis / Monster approaches closely!
    const emiNear = denisDist < 13.5 ? 1 - denisDist / 13.5 : 0;
    const emiWave =
      emiNear > 0 && Math.sin(this.simTime * (22 + emiNear * 24)) * Math.sin(this.simTime * 13.7) > 0.72 - emiNear * 0.25
        ? 0.28
        : 1;
    this.flashWarmup = THREE.MathUtils.damp(this.flashWarmup, 0, 12, dt);
    const lightMult = lowFlicker * emiWave * (1 + this.flashWarmup * 0.42);
    this.flashlight.intensity = this.flashlightOn ? 175 * lightMult : 0;
    this.flashlightBounce.intensity = this.flashlightOn ? 3.2 * lightMult : 0.04;

    // Cooldowns & bolt throw wind-up/release animation (no auto-recharge: collect bolts on the map!)
    if (this.shoutCooldown > 0) this.shoutCooldown = Math.max(0, this.shoutCooldown - dt);
    if (this.throwAnimActive) {
      this.throwAnimTime += dt;
      if (!this.throwBoltSpawned && this.throwAnimTime >= 0.165) {
        this.throwBoltSpawned = true;
        this.releaseThrownBolt();
      }
      if (this.throwAnimTime >= this.throwAnimDuration) {
        this.throwAnimActive = false;
        this.throwAnimTime = 0;
        this.throwBoltSpawned = false;
      }
    }
    this.camShake = THREE.MathUtils.damp(this.camShake, 0, 10, dt);
    this.footDip = THREE.MathUtils.damp(this.footDip, 0, 14, dt);
    this.actionKickPitch = THREE.MathUtils.damp(this.actionKickPitch, 0, 11, dt);
    this.flashLagX = THREE.MathUtils.damp(this.flashLagX, 0, 8.2, dt);
    this.flashLagY = THREE.MathUtils.damp(this.flashLagY, 0, 8.2, dt);

    // Grounded strafe banking & subtle step tilt (scaled by headBob setting)
    const bobScale = THREE.MathUtils.clamp(this.settings.headBob ?? 0.55, 0, 1.5);
    const targetRoll = this.hidingLocker
      ? 0
      : (-this.strafeInput * (this.sprinting ? 0.024 : 0.015) +
        Math.cos(this.headBobPhase * 0.5) * (this.sprinting ? 0.0055 : 0.002) * (this.noiseLevel > 0.1 ? 1 : 0)) * bobScale;
    this.camRoll = THREE.MathUtils.damp(this.camRoll, targetRoll, 8.5, dt);

    // Calm organic figure-8 head bob (toned down so movement feels weighty without wobbling)
    const exhaust = this.stamina < 35 ? (35 - this.stamina) / 35 : 0;
    const breathAmp = (this.holdingBreath ? 0.0025 : 0.005 + exhaust * 0.007) * bobScale;
    const breathFreq = this.holdingBreath ? 0.9 : 1.7 + exhaust * 1.4;
    const breathY = Math.sin(this.simTime * breathFreq) * breathAmp;
    const moveBobAmp = this.hidingLocker ? 0 : (this.sprinting ? 0.028 : 0.015) * bobScale;
    const bobY = breathY + (this.hidingLocker ? 0 : Math.sin(this.headBobPhase) * moveBobAmp) - this.footDip * 0.38 * bobScale;
    const bobSwayX = this.hidingLocker ? 0 : Math.cos(this.headBobPhase * 0.5) * (this.sprinting ? 0.012 : 0.006) * bobScale;
    const totalShake = this.settings.cameraShake ? Math.min(0.18, this.camShake) * 0.38 : 0;
    const shakeX = totalShake > 0.001 ? (Math.random() - 0.5) * totalShake : 0;
    const shakeY = totalShake > 0.001 ? (Math.random() - 0.5) * totalShake : 0;

    // Weighty handheld flashlight inertia on turns, sprints, and strafes
    const strafeFlashLag = this.hidingLocker ? 0 : -this.strafeInput * (this.sprinting ? 0.08 : 0.042);
    this.flashlight.position.set(
      0.24 + bobSwayX * 0.95 + (this.flashLagX + strafeFlashLag) * 0.16,
      -0.22 + bobY * 0.52 + this.flashLagY * 0.15,
      -0.64,
    );
    this.flashlight.target.position.set(
      (this.flashLagX + strafeFlashLag * 1.4) * 7.2,
      -0.06 + this.flashLagY * 5.6,
      -10,
    );
    this.flashlightBeamCone.position.copy(this.flashlight.position);
    // Keep volumetric beam shaft aligned cleanly in camera local space toward target
    this.flashlightBeamCone.rotation.set(
      THREE.MathUtils.clamp((this.flashlight.target.position.y - this.flashlight.position.y) * 0.1, -0.25, 0.25),
      THREE.MathUtils.clamp(-(this.flashlight.target.position.x - this.flashlight.position.x) * 0.1, -0.25, 0.25),
      0,
    );

    _vecRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.camera.position.set(
      this.playerX + shakeX + _vecRight.x * bobSwayX,
      this.playerEyeY + bobY + shakeY,
      this.playerZ + _vecRight.z * bobSwayX,
    );
    _euler.set(
      this.pitch + (this.sprinting ? 0 : breathY * 0.28) - this.footDip * 0.07 * bobScale + (this.settings.cameraShake ? this.actionKickPitch * 0.45 : 0),
      this.yaw,
      this.camRoll,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(_euler);

    const baseFov = this.settings.fov;
    const targetFov = !this.settings.dynamicFov
      ? baseFov
      : this.sprinting
      ? Math.min(106, baseFov + 6)
      : this.hidingLocker
        ? Math.max(56, baseFov - 10)
        : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Sync visible first-person body of Саня (hidden inside locker so camera never clips doors)
    const crouchAmt = THREE.MathUtils.clamp(
      (PLAYER_EYE_STAND - this.playerEyeY) / (PLAYER_EYE_STAND - PLAYER_EYE_CROUCH),
      0,
      1,
    );
    const bodyMoveSpeed = this.hidingLocker ? 0 : this.playerMoveSpeed;
    const throwProgress = this.throwAnimActive
      ? Math.min(1, this.throwAnimTime / this.throwAnimDuration)
      : 0;
    const showPhoneInHand = this.phoneOpen && !this.activeNote && !this.hidingLocker;
    const phoneState = showPhoneInHand || this.phoneDownloadFlash > 0
      ? this.buildPhoneScreenState(dt)
      : undefined;
    this.playerBody.update(
      this.simTime,
      this.playerX,
      this.playerZ,
      this.yaw,
      this.pitch,
      bodyMoveSpeed,
      crouchAmt,
      this.sprinting,
      this.flashlightOn,
      !this.hidingLocker && this.phase === 'playing',
      this.headBobPhase,
      {
        blips: this.emptyBlips,
        sweepAngle: 0,
        danger: 0,
        denisDist: 999,
        powerRestored: this.powerRestored,
        denisOnly: false,
      },
      false,
      throwProgress,
      dt,
      false,
      0,
      0,
      0,
      showPhoneInHand,
      phoneState,
    );

    this.camera.updateMatrixWorld();
  }

  private cullFactoryProps(cx: number, cz: number) {
    const isTouch = this.isTouchHardware;
    const scale2 = this.devMode ? (isTouch ? 1.0 : 1.2) : 1.0;
    const wallCullEnabled = !this.map.isSolidWorld(cx, cz, 0.05);
    const cullList = this.factory.cullables;
    for (let i = 0; i < cullList.length; i++) {
      const c = cullList[i];
      const dx = c.x - cx;
      const dz = c.z - cz;
      const d2 = dx * dx + dz * dz;
      const limit = (isTouch ? c.touchMaxDist2 : c.maxDist2) * scale2;
      let vis = d2 <= limit;
      if (vis && wallCullEnabled && d2 > 14 * 14) {
        // Skip heavy GLTF props completely hidden behind solid concrete walls (check slight lateral offsets so doorway props never pop)
        const inv = 1 / Math.sqrt(d2);
        const px = -dz * inv * 1.1;
        const pz = dx * inv * 1.1;
        vis =
          this.map.hasLineOfSight(cx, cz, c.x, c.z) ||
          this.map.hasLineOfSight(cx, cz, c.x + px, c.z + pz) ||
          this.map.hasLineOfSight(cx, cz, c.x - px, c.z - pz);
      }
      if (c.obj.visible !== vis) c.obj.visible = vis;
    }
  }

  private updateWorldEffects(dt: number) {
    // Animate flickering industrial lights & beacons and drive nearest-light pool + REAL visibility culling
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;
    const isTouch = this.isTouchHardware;
    const inCutscene = false;

    // Cull the embedded 116m chase tunnel rig cleanly when hidden behind closed blast doors (huge РМЦ FPS win!)
    const entryDoor = this.map.blastDoors.find((d) => d.id === 'door_chase_entry');
    const exitDoor = this.map.blastDoors.find((d) => d.id === 'door_chase_in');
    const entryOpen = Boolean(entryDoor?.open);
    const inTunnelBody =
      cx >= CHASE_START_X - 4 &&
      cx <= CHASE_DOOR_X + 6 &&
      Math.abs(cz - CHASE_CENTER_Z) < 16;
    const nearOpenEntry =
      entryOpen &&
      cx >= CHASE_START_X - 18 &&
      cx < CHASE_START_X &&
      Math.abs(cz - CHASE_CENTER_Z) < 10;
    const nearKipiaExit =
      cx > CHASE_DOOR_X &&
      cx <= CHASE_DOOR_X + 28 &&
      Math.abs(cz - CHASE_CENTER_Z) < 18;
    if (this.chaseRig && this.phase !== 'chase') {
      const inChaseVisRange = inTunnelBody || nearOpenEntry || nearKipiaExit;
      if (this.chaseRig.root.visible !== inChaseVisRange) {
        this.chaseRig.root.visible = inChaseVisRange;
      }
    }

    // Fog-matched camera.far (boost ONLY inside or facing straight down the open 116m chase tunnel!)
    const outdoors = cz > this.map.gate.z + 1.5;
    const inLongTunnel =
      inTunnelBody ||
      (entryOpen && cx >= CHASE_START_X - 14 && cx < CHASE_START_X && Math.abs(cz - CHASE_CENTER_Z) < 8);
    const desiredFar =
      inLongTunnel
        ? isTouch ? 128 : 148
        : this.devMode && this.devFullbright
        ? isTouch ? 58 : 96
        : this.phase === 'menu'
        ? isTouch ? 62 : 84
        : inCutscene
        ? outdoors
          ? isTouch ? 52 : 70
          : isTouch ? 42 : 58
        : outdoors
        ? isTouch ? 60 : 82
        : isTouch ? 46 : 68;
    if (this.camera.far !== desiredFar) {
      this.camera.far = desiredFar;
      this.camera.updateProjectionMatrix();
    }

    // Live animation of the embedded 116m chase tunnel (strobes, steam plumes, swaying cables, sparks, shutter & exit door!)
    if (this.chaseRig && this.chaseRig.root.visible && this.phase !== 'chase') {
      const targetExitY = exitDoor?.open ? 4.65 : 1.92;
      this.chaseRig.exitDoorPanel.position.y = THREE.MathUtils.damp(
        this.chaseRig.exitDoorPanel.position.y,
        targetExitY,
        exitDoor?.open ? 4.2 : 12.0,
        dt,
      );
      if (!exitDoor?.open && this.puzzleEntered && !this.eastUnlocked && this.doorPoundRattle > 0.01) {
        this.chaseRig.exitDoorPanel.position.x = Math.sin(this.simTime * 54) * 0.045 * this.doorPoundRattle;
        this.chaseRig.exitDoorPanel.rotation.z = Math.cos(this.simTime * 48) * 0.006 * this.doorPoundRattle;
      } else if (this.chaseRig.exitDoorPanel.position.x !== 0 || this.chaseRig.exitDoorPanel.rotation.z !== 0) {
        this.chaseRig.exitDoorPanel.position.x = 0;
        this.chaseRig.exitDoorPanel.rotation.z = 0;
      }
      this.chaseRig.exitBeaconMat.emissive.setHex(exitDoor?.open ? 0x4ae88c : 0xe62d22);
      if (!exitDoor?.open && this.puzzleEntered && !this.eastUnlocked) {
        this.chaseRig.exitBeaconMat.emissiveIntensity = 1.25 + this.doorPoundRattle * 0.95 + Math.sin(this.simTime * 6.5) * 0.18;
      } else {
        this.chaseRig.exitBeaconMat.emissiveIntensity = 1.45;
      }

      // Dropping steel shutter 22m before Узел КИПиА (never softlocks: stops at 3.25 if jammed by QTE, 2.05 if missed!)
      let targetShutterY = 4.9;
      if (this.chaseDone && !this.puzzleEntered) {
        const approach = THREE.MathUtils.clamp((cx - (CHASE_START_X + CHASE_SHUTTER_LOCAL_Z - 20)) / 18, 0, 1);
        const lowY = this.chaseShutterJammed ? 3.25 : 2.05;
        targetShutterY = THREE.MathUtils.lerp(4.9, lowY, approach);
      } else if (this.puzzleEntered) {
        targetShutterY = 3.55;
      }
      this.chaseRig.shutterPanel.position.y = THREE.MathUtils.damp(
        this.chaseRig.shutterPanel.position.y,
        targetShutterY,
        this.chaseShutterJammed ? 5.0 : 8.5,
        dt,
      );

      const alarmActive = this.chaseDone && !this.puzzleEntered;
      for (let i = 0; i < this.chaseRig.strobeMats.length; i++) {
        const isLast = i === this.chaseRig.strobeMats.length - 1;
        if (!isLast) {
          const wave = alarmActive
            ? 0.5 + 0.5 * Math.sin(this.simTime * 10.6 - i * 0.95)
            : 0.4 + 0.35 * Math.sin(this.simTime * 2.1 - i * 0.65);
          this.chaseRig.strobeMats[i].emissiveIntensity = alarmActive ? 0.9 + wave * 2.4 : 0.35 + wave * 0.65;
          if (this.chaseRig.strobeLights[i]) {
            this.chaseRig.strobeLights[i].intensity = alarmActive ? 6 + wave * 18 : 2 + wave * 4;
          }
        }
      }
      for (const sp of this.chaseRig.steamPlumes) {
        sp.mesh.position.x = sp.side * (0.4 + Math.sin(this.simTime * 2.2 + sp.phase) * 0.55);
        sp.mesh.rotation.z = Math.sin(this.simTime * 0.9 + sp.phase) * 0.12;
      }
      for (const cb of this.chaseRig.hangingCables) {
        cb.mesh.rotation.z = Math.sin(this.simTime * 3.1 + cb.phase) * 0.14;
        cb.mesh.rotation.x = Math.cos(this.simTime * 2.4 + cb.phase) * 0.08;
      }
      const spPos = this.chaseRig.sparkPos;
      const spVel = this.chaseRig.sparkVel;
      const spLife = this.chaseRig.sparkLife;
      let spDirty = false;
      for (let i = 0; i < spLife.length; i++) {
        if (spLife[i] > 0) {
          spLife[i] -= dt;
          spVel[i * 3 + 1] -= 11.5 * dt;
          spPos[i * 3] += spVel[i * 3] * dt;
          spPos[i * 3 + 1] = Math.max(0.04, spPos[i * 3 + 1] + spVel[i * 3 + 1] * dt);
          spPos[i * 3 + 2] += spVel[i * 3 + 2] * dt;
          spDirty = true;
        } else if (spPos[i * 3 + 1] > -5) {
          spPos[i * 3 + 1] = -20;
          spDirty = true;
        }
      }
      if (spDirty) {
        (this.chaseRig.sparkParticles.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // Distance + wall-occlusion cull heavy GLTF props (stops unseen rooms drawing hundreds of thousands of tris through walls!)
    this.cullAccum += dt;
    const moveCullSq = (cx - this.lastCullX) ** 2 + (cz - this.lastCullZ) ** 2;
    if (this.cullAccum >= 0.14 || moveCullSq > 0.64) {
      this.cullAccum = 0;
      this.lastCullX = cx;
      this.lastCullZ = cz;
      this.cullFactoryProps(cx, cz);
    }

    const wallCullFx =
      !(this.devMode && this.devNoclip) && !this.map.isSolidWorld(cx, cz, 0.05);
    const lightUpdateDist2 = inCutscene
      ? isTouch ? 30 * 30 : 42 * 42
      : isTouch ? 36 * 36 : 50 * 50;
    const fxVisDist2 = inCutscene
      ? isTouch ? 24 * 24 : 36 * 36
      : isTouch ? 30 * 30 : 46 * 46;
    const coneVisDist2 = inCutscene
      ? isTouch ? 18 * 18 : 26 * 26
      : isTouch ? 22 * 22 : 34 * 34;
    for (const entry of this.factory.animatedLights) {
      // Truly hide distant or wall-occluded volumetric cones, bulb halos & floor pools
      const lx = entry.x - cx;
      const lz = entry.z - cz;
      const d2 = lx * lx + lz * lz;
      const clearWall = !wallCullFx || d2 <= 14 * 14 || this.map.hasLineOfSight(cx, cz, entry.x, entry.z);
      const fxVis = clearWall && d2 <= fxVisDist2;
      const coneVis = clearWall && d2 <= coneVisDist2;
      if (entry.haloObj && entry.haloObj.visible !== fxVis) entry.haloObj.visible = fxVis;
      if (entry.coneObj && entry.coneObj.visible !== coneVis) entry.coneObj.visible = coneVis;
      if (entry.poolObj && entry.poolObj.visible !== fxVis) entry.poolObj.visible = fxVis;
      if (d2 > lightUpdateDist2 || !clearWall) continue;
      if (entry.kind === 'emergency' || entry.kind === 'gate') {
        const pulse = Math.sin(this.simTime * (this.powerRestored ? 7.2 : entry.flickerSpeed) + entry.flickerSeed) * 0.5 + 0.5;
        const mult = 0.18 + pulse * 0.92;
        entry.currentIntensity = entry.baseIntensity * mult;
        // South Gate stays permanently sealed red even after power is restored
        entry.currentColor = entry.kind === 'gate' ? 0xe62d22 : entry.color;
        if (entry.kind === 'gate') {
          entry.bulbMat?.emissive.setHex(0xe62d22);
        }
        if (entry.bulbMat) entry.bulbMat.emissiveIntensity = 0.75 + pulse * 2.75;
        if (entry.haloMat && entry.baseHaloOpacity !== undefined) {
          entry.haloMat.opacity = entry.baseHaloOpacity * (0.25 + pulse * 0.95);
        }
        if (entry.coneMat && entry.baseConeOpacity !== undefined) {
          entry.coneMat.uniforms.uOpacity.value = entry.baseConeOpacity * (0.2 + pulse * 0.95);
        }
        if (entry.poolMat && entry.basePoolOpacity !== undefined) {
          entry.poolMat.opacity = entry.basePoolOpacity * (0.2 + pulse * 0.95);
        }
      } else if (entry.kind === 'furnace') {
        const f = 0.84 + Math.sin(this.simTime * 5.2 + entry.flickerSeed) * 0.14 + Math.sin(this.simTime * 11.7) * 0.08;
        entry.currentIntensity = entry.baseIntensity * f;
        entry.currentColor = entry.color;
      } else if (entry.kind === 'fluorescent') {
        const deadUntil = this.deadBulbs.get(entry) ?? 0;
        const isPopped = deadUntil > this.simTime;
        const isBlackout =
          this.blackoutTimer > 0 &&
          (entry.x - this.blackoutOriginX) ** 2 + (entry.z - this.blackoutOriginZ) ** 2 < 24 * 24;
        if (isPopped || isBlackout) {
          entry.currentIntensity = 0;
          entry.currentColor = entry.color;
          if (entry.bulbMat) entry.bulbMat.emissiveIntensity = 0.04;
          if (entry.haloMat) entry.haloMat.opacity = 0;
          if (entry.coneMat) entry.coneMat.uniforms.uOpacity.value = 0;
          if (entry.poolMat) entry.poolMat.opacity = 0;
        } else {
          // Only the ~7 explicitly marked fixtures across the entire map flicker!
          const isDyingBallast = Boolean(entry.flicker);
          let flickerFactor = 1.0;
          if (isDyingBallast) {
            const w1 = Math.sin(this.simTime * (entry.flickerSpeed * 0.85 + 2.4) + entry.flickerSeed);
            const w2 = Math.sin(this.simTime * (entry.flickerSpeed * 2.1 + 11.3) + entry.flickerSeed * 1.9);
            const w3 = Math.sin(this.simTime * 1.45 + entry.flickerSeed * 3.1);
            if (w3 > 0.35 && w1 * w2 > 0.42) {
              flickerFactor = 0.06;
            } else if (w1 * w2 > 0.62) {
              flickerFactor = 0.24;
            } else if (w3 > 0.72) {
              flickerFactor = 0.52;
            }
          }

          // Diegetic Denis EMF brownout: overhead ceiling tubes nervously sag & die as he walks underneath
          let emfDrop = 1.0;
          if (!this.denisKilled && (fxVis || !isTouch)) {
            const ddx = entry.x - this.denisX;
            const ddz = entry.z - this.denisZ;
            const dDist2 = ddx * ddx + ddz * ddz;
            if (dDist2 < 12 * 12) {
              const prox = 1 - Math.sqrt(dDist2) / 12;
              const stutter =
                Math.sin(this.simTime * (28 + prox * 26) + entry.flickerSeed) *
                Math.sin(this.simTime * 14.3);
              if (stutter > 0.58 - prox * 0.42) emfDrop = 0.05;
              else emfDrop = 1.0 - prox * 0.38;
            }
          }
          const drop = flickerFactor * emfDrop;
          const mult = this.powerRestored ? 1.18 : 1.05;
          entry.currentIntensity = entry.baseIntensity * drop * mult;
          entry.currentColor = entry.color;
          const visMult = THREE.MathUtils.clamp(drop, 0.04, 1.0) * (this.powerRestored ? 1.14 : 1.0);
          if (entry.bulbMat) entry.bulbMat.emissiveIntensity = (drop > 0.5 ? 2.1 : drop > 0.2 ? 0.95 : 0.1) * mult;
          if (entry.haloMat && entry.baseHaloOpacity !== undefined) {
            entry.haloMat.opacity = entry.baseHaloOpacity * visMult;
          }
          if (entry.coneMat && entry.baseConeOpacity !== undefined) {
            entry.coneMat.uniforms.uOpacity.value = entry.baseConeOpacity * visMult;
          }
          if (entry.poolMat && entry.basePoolOpacity !== undefined) {
            entry.poolMat.opacity = entry.basePoolOpacity * visMult;
          }
        }
      } else if (entry.kind === 'substation') {
        if (this.powerRestored) {
          entry.currentColor = 0x6fe39c;
          entry.currentIntensity = entry.baseIntensity * 1.28;
        } else {
          entry.currentColor = entry.color;
          entry.currentIntensity = entry.baseIntensity;
        }
      }
    }

    // Sync detached HV press light state refs into their pooled animatedLights entries
    this.factory.pressWorkLightEntry.baseIntensity = this.factory.pressWorkLight.intensity;
    this.factory.pressWorkLightEntry.currentIntensity = this.factory.pressWorkLight.intensity;
    this.factory.pressWorkLightEntry.color = this.factory.pressWorkLight.color.getHex();
    this.factory.pressWorkLightEntry.currentColor = this.factory.pressWorkLightEntry.color;

    this.factory.pressLightEntry.baseIntensity = this.factory.pressLight.intensity;
    this.factory.pressLightEntry.currentIntensity = this.factory.pressLight.intensity;
    this.factory.pressLightEntry.color = this.factory.pressLight.color.getHex();
    this.factory.pressLightEntry.currentColor = this.factory.pressLightEntry.color;

    // Re-sort nearest visible light fixtures ~4.5x/sec in-place (prioritize LOS so dynamic slots never waste on lights behind walls!)
    this.lightSortAccum += dt;
    if (this.lightSortAccum >= 0.22 || this.sortedLightEntries.length !== this.factory.animatedLights.length) {
      this.lightSortAccum = 0;
      if (this.sortedLightEntries.length !== this.factory.animatedLights.length) {
        this.sortedLightEntries = this.factory.animatedLights.slice();
      }
      this.sortedLightEntries.sort((a, b) => {
        const da = (a.x - cx) * (a.x - cx) + (a.z - cz) * (a.z - cz);
        const db = (b.x - cx) * (b.x - cx) + (b.z - cz) * (b.z - cz);
        const pa = wallCullFx && da > 144 && !this.map.hasLineOfSight(cx, cz, a.x, a.z) ? 900 : 0;
        const pb = wallCullFx && db > 144 && !this.map.hasLineOfSight(cx, cz, b.x, b.z) ? 900 : 0;
        return da + pa - (db + pb);
      });
    }

    const activeLightCap = inCutscene ? (isTouch ? 4 : 6) : this.dynamicLights.length;
    for (let i = 0; i < this.dynamicLights.length; i++) {
      const pl = this.dynamicLights[i];
      if (i < activeLightCap && i < this.sortedLightEntries.length) {
        const e = this.sortedLightEntries[i];
        const d2 = (e.x - cx) * (e.x - cx) + (e.z - cz) * (e.z - cz);
        if (d2 < (inCutscene ? 34 * 34 : 42 * 42)) {
          pl.position.set(e.x, e.y, e.z);
          pl.color.setHex(e.currentColor);
          // Balanced inverse-square falloff without blowing out specular highlights
          pl.intensity = e.currentIntensity * 1.25;
          pl.distance = Math.min(25, e.distance * 1.15);
          pl.decay = 1.92;
        } else if (pl.intensity !== 0) {
          pl.intensity = 0;
        }
      } else if (pl.intensity !== 0) {
        pl.intensity = 0;
      }
    }

    // Overhead bridge crane slow haunting sway + swinging hook & chains pendulum
    this.factory.craneTrolley.position.x =
      14.5 * this.map.cellSize + Math.sin(this.simTime * 0.18) * 9.0;
    this.factory.craneHookSwing.rotation.z = Math.sin(this.simTime * 0.72) * 0.085;
    this.factory.craneHookSwing.rotation.x = Math.cos(this.simTime * 0.54) * 0.055;

    // Interactive steam-trap barriers (8s directional wall of steam blocking Denis & fogging lens)
    for (let i = 0; i < this.factory.steamValves.length; i++) {
      const sv = this.factory.steamValves[i];
      if (sv.cooldown > 0) {
        sv.cooldown = Math.max(0, sv.cooldown - dt);
        if (sv.cooldown === 0) sv.ledMat.emissive.setHex(0x22c55e);
      }
      if (sv.burstTimer > 0) {
        sv.burstTimer = Math.max(0, sv.burstTimer - dt);
        const progress = 1 - sv.burstTimer / STEAM_BARRIER_DURATION_SEC;
        sv.wheel.rotation.z += dt * Math.max(1.2, 10 * (1 - progress * 0.85));
        const fade = sv.burstTimer < 1.2 ? sv.burstTimer / 1.2 : Math.min(1, progress * 5);
        sv.barrierGroup.visible = true;
        sv.barrierGroup.children.forEach((child, idx) => {
          const mesh = child as THREE.Mesh;
          const drift = ((this.simTime * 2.1 + idx * 0.37) % 1) * 0.9;
          mesh.scale.setScalar(0.85 + fade * 0.55 + drift * 0.25);
          const pm = sv.puffMats[idx];
          if (pm) {
            pm.opacity = fade * Math.max(0.18, 0.56 - idx * 0.085);
          }
        });
        if (sv.burstTimer === 0) {
          sv.barrierGroup.visible = false;
          for (const pm of sv.puffMats) pm.opacity = 0;
        } else if (
          this.phase === 'playing' &&
          isPointInsideSteamBarrier(this.playerX, this.playerZ, sv.x, sv.z, sv.dirX, sv.dirZ)
        ) {
          this.lensFog = Math.min(1.0, this.lensFog + dt * 1.45);
        }
      }
    }
    this.lensFog = THREE.MathUtils.damp(this.lensFog, 0, 0.55, dt);

    // Grounded fuses & batteries sit physically flush in their steel clips/pads (zero floating bob!)
    this.factory.batteryMeshes.forEach((bg) => {
      if (!bg.visible) return;
      bg.rotation.y += dt * 0.45;
    });

    // Smooth breaker lever pull, blast doors, compartment doors & South Gate sliding open!
    if (this.powerRestored) {
      this.factory.breakerLever.rotation.x = THREE.MathUtils.damp(
        this.factory.breakerLever.rotation.x,
        0.65,
        5,
        dt,
      );
    }
    for (let i = 0; i < this.factory.blastDoorRigs.length; i++) {
      const rig = this.factory.blastDoorRigs[i];
      let isOpen = false;
      for (let j = 0; j < this.map.blastDoors.length; j++) {
        if (this.map.blastDoors[j].id === rig.id) {
          isOpen = this.map.blastDoors[j].open;
          break;
        }
      }
      const targetY = isOpen ? rig.openY : rig.closedY;
      if (Math.abs(rig.panel.position.y - targetY) > 0.002) {
        rig.panel.position.y = THREE.MathUtils.damp(rig.panel.position.y, targetY, 2.8, dt);
      }
    }
    for (let i = 0; i < this.factory.compartmentDoorRigs.length; i++) {
      const rig = this.factory.compartmentDoorRigs[i];
      if (Math.abs(rig.openAmount - rig.targetOpen) > 0.002) {
        rig.openAmount = THREE.MathUtils.damp(rig.openAmount, rig.targetOpen, 8.5, dt);
        rig.pivotL.rotation.y = rig.openAmount * Math.PI * 0.46;
        rig.pivotR.rotation.y = -rig.openAmount * Math.PI * 0.46;
      }
    }
    if (this.gateOpen && this.gateOpenProgress < 1) {
      this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 0.42);
      const slide = this.gateOpenProgress * 3.8;
      this.factory.gateLeft.position.x = this.map.gate.x - 3.95 - slide;
      this.factory.gateRight.position.x = this.map.gate.x + 3.95 + slide;
    }
    // Animate KIPiA puzzle valve handwheels, safe door, glowing gear & spinning mechanism cogwheels
    for (const rig of this.factory.valveRigs.values()) {
      if (Math.abs(rig.currentAngle - rig.targetAngle) > 0.002) {
        rig.currentAngle = THREE.MathUtils.damp(rig.currentAngle, rig.targetAngle, 9, dt);
        rig.wheel.rotation.z = rig.currentAngle;
      }
    }
    if (this.puzzleResetAnim > 0) this.puzzleResetAnim = Math.max(0, this.puzzleResetAnim - dt);
    const resetTargetRot = this.puzzleResetAnim > 0 ? 0.48 : -0.42;
    this.factory.puzzleResetLever.rotation.x = THREE.MathUtils.damp(
      this.factory.puzzleResetLever.rotation.x,
      resetTargetRot,
      11,
      dt,
    );
    if (this.puzzleConfirmAnim > 0) this.puzzleConfirmAnim = Math.max(0, this.puzzleConfirmAnim - dt);
    const confirmTargetRot = this.puzzleSolved ? 0.58 : this.puzzleConfirmAnim > 0 ? 0.52 : -0.52;
    this.factory.puzzleConfirmLever.rotation.x = THREE.MathUtils.damp(
      this.factory.puzzleConfirmLever.rotation.x,
      confirmTargetRot,
      10,
      dt,
    );
    const safeTargetY = this.puzzleSolved ? 1.55 : 0;
    if (Math.abs(this.factory.puzzleSafeDoor.position.y - safeTargetY) > 0.002) {
      this.factory.puzzleSafeDoor.position.y = THREE.MathUtils.damp(
        this.factory.puzzleSafeDoor.position.y,
        safeTargetY,
        3.5,
        dt,
      );
    }
    if (this.factory.puzzleGearMesh.visible) {
      this.factory.puzzleGearMesh.rotation.z += dt * 1.1;
    }
    if (this.factory.secretDiskMesh.visible) {
      this.factory.secretDiskMesh.rotation.y += dt * 1.35;
      this.factory.secretDiskMesh.position.y = 1.32 + Math.sin(this.simTime * 2.2) * 0.04;
    }
    if (this.eastUnlocked) {
      this.mechSpinSpeed = THREE.MathUtils.damp(this.mechSpinSpeed, 1.8, 2.0, dt);
      for (let idx = 0; idx < this.factory.puzzleMechGears.length; idx++) {
        this.factory.puzzleMechGears[idx].rotation.x += dt * this.mechSpinSpeed * (idx === 0 ? 1 : -1);
      }
      this.factory.puzzleMechInsertedGear.rotation.x += dt * this.mechSpinSpeed;
    }
    for (const [id, rig] of this.factory.relayRigs) {
      let active = false;
      for (let j = 0; j < this.map.relays.length; j++) {
        if (this.map.relays[j].id === id) {
          active = Boolean(this.map.relays[j].active);
          break;
        }
      }
      const targetRot = active ? 0.62 : -0.58;
      if (Math.abs(rig.lever.rotation.x - targetRot) > 0.002) {
        rig.lever.rotation.x = THREE.MathUtils.damp(rig.lever.rotation.x, targetRot, 7, dt);
      }
    }
    if (this.pressStrikeAnim > 0) {
      this.pressStrikeAnim = Math.max(0, this.pressStrikeAnim - dt * 0.55);
      // Fast slam down (1.0 -> 0.78), brief hold, slow hydraulic rebound back up (0.55 -> 0)
      const p = 1 - this.pressStrikeAnim;
      const ramY =
        p < 0.14
          ? THREE.MathUtils.lerp(4.65, 1.15, p / 0.14)
          : p < 0.42
            ? 1.15
            : THREE.MathUtils.lerp(1.15, 4.65, (p - 0.42) / 0.58);
      this.factory.pressRam.position.y = ramY;
    } else if (!this.denisKilled && this.factory.pressRam.position.y < 4.64) {
      this.factory.pressRam.position.y = THREE.MathUtils.damp(this.factory.pressRam.position.y, 4.65, 6, dt);
    }
    // Strobe beacon rotation & kill-zone floor pulse on reworked HV press «ЭП-13»
    this.factory.pressStrobePivot.rotation.y += dt * (this.trapArmed ? 7.8 : this.denisKilled ? 0.6 : 1.8);
    if (this.trapArmed && !this.denisKilled) {
      this.factory.pressArcGroup.visible = Math.sin(this.simTime * 46) > -0.35;
      this.factory.pressArcGroup.rotation.y += dt * 8.4;
      this.factory.pressLight.intensity = 12 + Math.sin(this.simTime * 36) * 7;
      this.factory.pressLight.color.setHex(Math.sin(this.simTime * 18) > 0 ? 0xff4236 : 0x5be4ff);
      const pulse = 0.62 + Math.sin(this.simTime * 11) * 0.28;
      this.factory.pressFloorRingMat.opacity = pulse;
      this.factory.pressKillZoneMat.opacity = pulse + 0.1;
    } else if (this.factory.pressLight.intensity > 0.05 && this.phase !== 'boss_kill') {
      this.factory.pressLight.intensity = THREE.MathUtils.damp(this.factory.pressLight.intensity, 0, 5, dt);
    }
    // Step radial arterial blood burst particles under gravity until droplets splatter onto floor
    if (this.pressBloodBurstActive) {
      this.pressBloodBurstAge += dt;
      const pos = this.factory.pressBloodBurstPos;
      const vel = this.factory.pressBloodBurstVel;
      for (let i = 0; i < pos.length; i += 3) {
        if (pos[i + 1] > 0.06 || vel[i + 1] > 0) {
          pos[i] += vel[i] * dt;
          pos[i + 1] += vel[i + 1] * dt;
          pos[i + 2] += vel[i + 2] * dt;
          vel[i + 1] -= 15.5 * dt;
          if (pos[i + 1] <= 0.06) {
            pos[i + 1] = 0.06;
            vel[i] = 0;
            vel[i + 1] = 0;
            vel[i + 2] = 0;
          }
        }
      }
      const attr = this.factory.pressBloodBurst.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
      if (this.pressBloodBurstAge > 2.6) {
        this.pressBloodBurstActive = false;
      }
    }
    if (this.bossKillBloodFlash > 0) {
      this.bossKillBloodFlash = Math.max(0, this.bossKillBloodFlash - dt * 1.65);
    }
    // Deep descent shaft beacon pulse after Denis is defeated
    if (this.denisKilled) {
      this.factory.descentBeaconMat.emissiveIntensity = 2.4 + Math.sin(this.simTime * 4.2) * 1.4;
    }

    // Animate locker doors
    for (const rig of this.factory.lockerRigs.values()) {
      if (Math.abs(rig.openAmount - rig.targetOpen) > 0.002) {
        rig.openAmount = THREE.MathUtils.damp(rig.openAmount, rig.targetOpen, 8, dt);
        rig.doorPivot.rotation.y = -rig.openAmount * 1.6;
      }
    }

    // Animate retro cassette tape decks (spinning reels + pulsing LED when active)
    for (const rig of this.factory.tapeRigs.values()) {
      if (rig.playing) {
        rig.reelL.rotation.y += dt * 3.5;
        rig.reelR.rotation.y += dt * 3.5;
        rig.ledMat.emissiveIntensity = 1.8 + Math.sin(this.simTime * 6.5) * 1.1;
      } else {
        rig.ledMat.emissiveIntensity = 1.4 + Math.sin(this.simTime * 2.8) * 0.9;
      }
    }

    const showEmbers = true;
    if (this.factory.emberParticles.visible !== showEmbers) {
      this.factory.emberParticles.visible = showEmbers;
    }

    // Throttle steam & ember GPU vertex buffer uploads AND skip completely when far from vents/furnaces
    this.particleUpdateAccum += dt;
    if (this.particleUpdateAccum >= (inCutscene ? 0.05 : 0.032)) {
      const pDt = this.particleUpdateAccum;
      this.particleUpdateAccum = 0;

      let nearSteam = false;
      const steamData = this.factory.steamData;
      for (let i = 0; i < steamData.length; i += 4) {
        const p = steamData[i];
        const dx = p.ox - cx;
        const dz = p.oz - cz;
        if (dx * dx + dz * dz <= 38 * 38) {
          nearSteam = true;
          break;
        }
      }
      if (this.factory.steamParticles.visible !== nearSteam) {
        this.factory.steamParticles.visible = nearSteam;
      }
      if (nearSteam) {
        const steamAttr = this.factory.steamParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
        const sArr = steamAttr.array as Float32Array;
        for (let i = 0; i < steamData.length; i++) {
          const p = steamData[i];
          p.life += pDt;
          if (p.life >= p.maxLife) p.life -= p.maxLife;
          const t = p.life / p.maxLife;
          sArr[i * 3] = p.ox + p.dx * t * 3.4 + Math.sin(this.simTime + i) * 0.35 * t;
          sArr[i * 3 + 1] = p.oy + p.dy * t * 3.8;
          sArr[i * 3 + 2] = p.oz + p.dz * t * 3.4 + Math.cos(this.simTime + i) * 0.35 * t;
        }
        steamAttr.needsUpdate = true;
      }

      if (showEmbers) {
        let nearEmber = false;
        const emberData = this.factory.emberData;
        for (let i = 0; i < emberData.length; i += 4) {
          const e = emberData[i];
          const dx = e.ox - cx;
          const dz = e.oz - cz;
          if (dx * dx + dz * dz <= 42 * 42) {
            nearEmber = true;
            break;
          }
        }
        if (this.factory.emberParticles.visible !== nearEmber) {
          this.factory.emberParticles.visible = nearEmber;
        }
        if (nearEmber) {
          const emberAttr = this.factory.emberParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
          const eArr = emberAttr.array as Float32Array;
          for (let i = 0; i < emberData.length; i++) {
            const e = emberData[i];
            e.life += pDt;
            if (e.life >= e.maxLife) e.life -= e.maxLife;
            const t = e.life / e.maxLife;
            const swirl = this.simTime * 0.9 + i * 1.37;
            eArr[i * 3] = e.ox + Math.sin(swirl) * e.drift * (0.4 + t * 1.4);
            eArr[i * 3 + 1] = e.oy + t * 8.4 * e.speed;
            eArr[i * 3 + 2] = e.oz + Math.cos(swirl * 0.85) * e.drift * (0.4 + t * 1.4);
          }
          emberAttr.needsUpdate = true;
        }
      }
    }

    // Gentle floating dust drift
    this.factory.dustParticles.position.y = Math.sin(this.simTime * 0.25) * 0.3;

    // Slow drifting industrial floor smoke & mist haze (distance + wall-occlusion culled to slash mobile TBDR alpha overdraw!)
    const smokeCullSq = isTouch ? 18 * 18 : 38 * 38;
    for (let i = 0; i < this.factory.smokeSprites.length; i++) {
      const sm = this.factory.smokeSprites[i];
      if (isTouch && (i & 1) === 1) {
        if (sm.sprite.visible) sm.sprite.visible = false;
        continue;
      }
      const dx = sm.ox - cx;
      const dz = sm.oz - cz;
      const d2 = dx * dx + dz * dz;
      const vis =
        d2 <= smokeCullSq &&
        (!wallCullFx || d2 <= 10 * 10 || this.map.hasLineOfSight(cx, cz, sm.ox, sm.oz));
      if (sm.sprite.visible !== vis) sm.sprite.visible = vis;
      if (!vis) continue;
      const t = this.simTime * sm.speed + sm.phase;
      sm.sprite.position.set(
        sm.ox + Math.sin(t) * sm.driftAmp,
        sm.oy + Math.cos(t * 0.65) * 0.22,
        sm.oz + Math.cos(t * 0.8) * sm.driftAmp * 0.7,
      );
      const breathe = 0.94 + Math.sin(t * 0.7) * 0.08;
      sm.sprite.scale.set(sm.baseScaleX * breathe, sm.baseScaleY * breathe, 1);
      sm.mat.opacity = sm.baseOpacity * (0.85 + Math.sin(t * 0.9) * 0.15);
    }

    // Rotating amber/crimson industrial warning beacons
    for (let i = 0; i < this.factory.rotatingBeacons.length; i++) {
      const b = this.factory.rotatingBeacons[i];
      b.spinner.rotation.y = this.simTime * b.speed + b.phase;
    }

    // Animated ceiling water drips accelerating into puddles with expanding concentric splash ripples (distance + wall-occlusion culled)
    const dripCullSq = isTouch ? 20 * 20 : 32 * 32;
    for (const wd of this.factory.waterDrips) {
      const dx = wd.drop.position.x - cx;
      const dz = wd.drop.position.z - cz;
      const d2 = dx * dx + dz * dz;
      const vis =
        d2 <= dripCullSq &&
        (!wallCullFx || d2 <= 12 * 12 || this.map.hasLineOfSight(cx, cz, wd.drop.position.x, wd.drop.position.z));
      if (!vis) {
        if (wd.drop.visible) wd.drop.visible = false;
        if (wd.ripple.visible) wd.ripple.visible = false;
        continue;
      }
      if (!wd.ripple.visible) wd.ripple.visible = true;
      wd.phase = (wd.phase + dt * wd.speed) % 1;
      if (wd.phase < 0.62) {
        const f = wd.phase / 0.62;
        wd.drop.visible = true;
        wd.drop.position.y = wd.ceilY - 0.18 - f * f * (wd.ceilY - 0.18);
        wd.rippleMat.opacity = 0;
      } else {
        wd.drop.visible = false;
        const rf = (wd.phase - 0.62) / 0.38;
        const sc = 0.7 + rf * 5.2;
        wd.ripple.scale.set(sc, sc, 1);
        wd.rippleMat.opacity = (1 - rf) * 0.44;
      }
    }

    // Electrical spark bursts (share 1 dynamic spark pool light; distance-culled & dirty-uploaded)
    let bestSparkIntensity = 0;
    let bestSparkOrigin: THREE.Vector3 | null = null;
    const sparkCullSq = 45 * 45;
    for (const sys of this.factory.sparkSystems) {
      const sdx = sys.origin.x - cx;
      const sdz = sys.origin.z - cz;
      const near = sdx * sdx + sdz * sdz <= sparkCullSq;
      sys.timer -= dt;
      let dirty = false;
      if (sys.timer <= 0) {
        sys.timer = 1.6 + Math.random() * 3.4;
        if (near) {
          sys.burstIntensity = 18;
          const prox = Math.max(0, 1 - Math.hypot(sys.origin.x - this.playerX, sys.origin.z - this.playerZ) / 22);
          if (this.phase === 'playing') {
            this.audio.playSparkBurst(
              prox,
              this.getSpatialAudioHints(sys.origin.x, sys.origin.z),
            );
          }
          for (let i = 0; i < sys.life.length; i++) {
            sys.life[i] = 0.25 + Math.random() * 0.45;
            sys.positions[i * 3] = sys.origin.x;
            sys.positions[i * 3 + 1] = sys.origin.y;
            sys.positions[i * 3 + 2] = sys.origin.z;
            sys.velocities[i * 3] = sys.dir.x * (1.8 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.5;
            sys.velocities[i * 3 + 1] = 0.8 + Math.random() * 2.8;
            sys.velocities[i * 3 + 2] = sys.dir.z * (1.8 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.5;
          }
          dirty = true;
        }
      }
      if (!near && sys.burstIntensity <= 0.01 && !dirty) continue;
      if (sys.burstIntensity > 0.01) {
        sys.burstIntensity = THREE.MathUtils.damp(sys.burstIntensity, 0, 14, dt);
        if (sys.burstIntensity <= 0.01) sys.burstIntensity = 0;
        if (sys.flashMat && sys.flashSprite) {
          const fk = Math.min(1, sys.burstIntensity / 12);
          sys.flashMat.opacity = fk * fk * 0.92;
          const fs = 0.65 + fk * 0.95;
          sys.flashSprite.scale.set(fs, fs, 1);
        }
      }
      if (sys.burstIntensity > bestSparkIntensity) {
        bestSparkIntensity = sys.burstIntensity;
        bestSparkOrigin = sys.origin;
      }
      for (let i = 0; i < sys.life.length; i++) {
        if (sys.life[i] > 0) {
          dirty = true;
          sys.life[i] -= dt;
          sys.velocities[i * 3 + 1] -= 9.5 * dt;
          sys.positions[i * 3] += sys.velocities[i * 3] * dt;
          sys.positions[i * 3 + 1] = Math.max(0.05, sys.positions[i * 3 + 1] + sys.velocities[i * 3 + 1] * dt);
          sys.positions[i * 3 + 2] += sys.velocities[i * 3 + 2] * dt;
        } else if (sys.positions[i * 3 + 1] > -10) {
          dirty = true;
          sys.positions[i * 3 + 1] = -20;
        }
      }
      if (dirty) {
        (sys.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // Update thrown-bolt metallic concrete impact sparks
    let bsDirty = false;
    for (let i = 0; i < this.boltSparkLife.length; i++) {
      if (this.boltSparkLife[i] > 0) {
        bsDirty = true;
        this.boltSparkLife[i] -= dt;
        this.boltSparkVel[i * 3 + 1] -= 11.5 * dt;
        this.boltSparkPos[i * 3] += this.boltSparkVel[i * 3] * dt;
        this.boltSparkPos[i * 3 + 1] = Math.max(0.04, this.boltSparkPos[i * 3 + 1] + this.boltSparkVel[i * 3 + 1] * dt);
        this.boltSparkPos[i * 3 + 2] += this.boltSparkVel[i * 3 + 2] * dt;
      } else if (this.boltSparkPos[i * 3 + 1] > -10) {
        bsDirty = true;
        this.boltSparkPos[i * 3 + 1] = -20;
      }
    }
    if (bsDirty) {
      (this.boltSparkPts.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    if (this.flashSparkTimer > 0) {
      this.flashSparkTimer = Math.max(0, this.flashSparkTimer - dt);
      const k = this.flashSparkTimer / 0.28;
      this.sparkPoolLight.position.copy(this.flashSparkPos);
      this.sparkPoolLight.intensity = this.flashSparkIntensity * k * k;
    } else if (bestSparkOrigin && bestSparkIntensity > 0.2) {
      this.sparkPoolLight.position.copy(bestSparkOrigin);
      this.sparkPoolLight.intensity = bestSparkIntensity;
    } else {
      this.sparkPoolLight.intensity = 0;
    }

    // Spinning industrial exhaust fans & pulsing exit chevrons after power restoration
    for (let i = 0; i < this.factory.fanBlades.length; i++) {
      this.factory.fanBlades[i].rotation.z += dt * (this.powerRestored ? 4.2 : 1.7 + (i % 2) * 0.4);
    }
    const chevronOp = this.powerRestored
      ? 0.55 + Math.sin(this.simTime * 5.2) * 0.28
      : 0.48 + Math.sin(this.simTime * 1.8) * 0.08;
    for (const mat of this.factory.floorArrowMats) {
      mat.opacity = chevronOp;
    }

    // Active thrown steel bolts (ballistic bounce + metallic clang lures Denis!)
    for (let i = this.activeBolts.length - 1; i >= 0; i--) {
      const b = this.activeBolts[i];
      b.life -= dt;
      b.vy -= 19.0 * dt;
      const nx = b.mesh.position.x + b.vx * dt;
      const nz = b.mesh.position.z + b.vz * dt;
      const ny = b.mesh.position.y + b.vy * dt;
      if (this.map.isSolidWorld(nx, b.mesh.position.z, 0.16)) {
        b.vx *= -0.45;
        if (!b.bounced) this.triggerBoltImpact(b);
      } else {
        b.mesh.position.x = nx;
      }
      if (this.map.isSolidWorld(b.mesh.position.x, nz, 0.16)) {
        b.vz *= -0.45;
        if (!b.bounced) this.triggerBoltImpact(b);
      } else {
        b.mesh.position.z = nz;
      }
      if (ny <= 0.08) {
        b.mesh.position.y = 0.08;
        b.vy = Math.abs(b.vy) * 0.36;
        b.vx *= 0.62;
        b.vz *= 0.62;
        if (!b.bounced) this.triggerBoltImpact(b);
      } else {
        b.mesh.position.y = ny;
      }
      b.mesh.rotation.x += dt * 14;
      b.mesh.rotation.z += dt * 11;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.activeBolts.splice(i, 1);
      }
    }

    // Expanding metallic noise rings on concrete floor
    for (let i = this.noiseRings.length - 1; i >= 0; i--) {
      const r = this.noiseRings[i];
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        this.scene.remove(r.mesh);
        this.noiseRingPool.push({ mesh: r.mesh, mat: r.mat });
        this.noiseRings.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - t, 2.2);
        const s = 0.55 + ease * 7.8;
        r.mesh.scale.set(s, s, 1);
        r.mat.opacity = Math.pow(1 - t, 1.45) * 0.72;
      }
    }

    // Subtitle timer
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.subtitle = null;
    }
  }

  private triggerBoltImpact(b: { mesh: THREE.Object3D; bounced: boolean }) {
    b.bounced = true;
    const x = b.mesh.position.x;
    const y = Math.max(0.08, b.mesh.position.y);
    const z = b.mesh.position.z;
    const distP = Math.hypot(x - this.playerX, z - this.playerZ);
    const prox = Math.max(0.15, 1 - distP / 34);
    this.audio.playBoltClang(prox);
    // Bright metallic impact spark flash + flying spark shower so player clearly sees decoy landing in darkness
    this.flashSparkPos.set(x, 0.22, z);
    this.flashSparkIntensity = 36;
    this.flashSparkTimer = 0.28;
    for (let i = 0; i < this.boltSparkLife.length; i++) {
      const ang = (i / this.boltSparkLife.length) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.8;
      this.boltSparkLife[i] = 0.18 + Math.random() * 0.34;
      this.boltSparkPos[i * 3] = x;
      this.boltSparkPos[i * 3 + 1] = y;
      this.boltSparkPos[i * 3 + 2] = z;
      this.boltSparkVel[i * 3] = Math.cos(ang) * spd;
      this.boltSparkVel[i * 3 + 1] = 1.8 + Math.random() * 3.6;
      this.boltSparkVel[i * 3 + 2] = Math.sin(ang) * spd;
    }
    (this.boltSparkPts.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;

    this.spawnRingFromPool(x, z, 0xf2be54, 0.95);

    this.denisHabits = recordPlayerHabit(this.denisHabits, 'bolt_throw', this.simTime);
    const distD = Math.hypot(x - this.denisX, z - this.denisZ);
    if (distD < 34 && this.denisState !== 'vent') {
      const adapt = getAdaptationModifiers(this.denisHabits, this.simTime);
      const bait = chooseBoltInvestigateTarget(
        x,
        z,
        this.playerX,
        this.playerZ,
        adapt.boltSkepticism,
      );
      const clampedGoal = this.map.resolveSolidOverlap(bait.x, bait.z, 0.56);
      if (bait.skeptical && this.denisLineCooldown <= 0) {
        this.denisLineCooldown = 9.0;
        this.showSubtitle(
          this.getDenisSpeaker(),
          DENIS_BAIT_SKEPTIC_LINES[Math.floor(Math.random() * DENIS_BAIT_SKEPTIC_LINES.length)],
          true,
        );
      }
      this.alertDenis(clampedGoal.x, clampedGoal.z, false, 'bolt', 0.8);
    }
  }

  private spawnNoiseRing(x: number, z: number, colorHex: number) {
    this.spawnRingFromPool(x, z, colorHex, 1.05);
  }

  private buildRadarBlips(): RadarBlip[] {
    return this.emptyBlips;
  }

  private getCurrentObjectiveTarget(): { x: number; y: number; z: number; label: string; color: string } {
    if (this.denisKilled) {
      return {
        x: this.map.descentTarget.x,
        y: 2.6,
        z: this.map.descentTarget.z,
        label: 'ШАХТА −2 · ГЛУБИНА',
        color: '#ff5244',
      };
    }
    if (this.powerRestored && !this.puzzleEntered) {
      return {
        x: (33.2 + CHASE_SHIFT) * this.map.cellSize,
        y: 2.2,
        z: 15.5 * this.map.cellSize,
        label: this.chaseDone ? 'БЕГИ! УЗЕЛ КИПиА' : 'УЗЕЛ КИПиА (ТУННЕЛЬ)',
        color: this.chaseDone ? '#52eb94' : '#a58bd9',
      };
    }
    if (this.puzzleEntered && !this.eastUnlocked) {
      if (!this.puzzleSolved) {
        const nextClue = this.map.puzzleClues.find((c) => !c.found);
        if (nextClue) {
          return { x: nextClue.x, y: 2.0, z: nextClue.z, label: nextClue.label, color: '#c49650' };
        }
        return {
          x: this.map.puzzleConfirm.x,
          y: 2.0,
          z: this.map.puzzleConfirm.z,
          label: 'Стойка КИПиА',
          color: '#c49650',
        };
      }
      if (!this.puzzleGearCollected) {
        return { x: this.map.puzzleGear.x, y: 1.8, z: this.map.puzzleGear.z, label: 'Редуктор МП-13', color: '#d9b468' };
      }
      return { x: this.map.puzzleMechanism.x, y: 2.0, z: this.map.puzzleMechanism.z, label: 'Механизм шлюза', color: '#c49650' };
    }
    if (this.eastUnlocked) {
      if (this.relaysActive < this.map.relays.length) {
        const missingRelays = this.map.relays.filter((r) => !r.active);
        missingRelays.sort(
          (a, b) =>
            Math.hypot(a.x - this.playerX, a.z - this.playerZ) -
            Math.hypot(b.x - this.playerX, b.z - this.playerZ),
        );
        const rel = missingRelays[0];
        return { x: rel.x, y: 2.0, z: rel.z, label: `${rel.code} · ${rel.zoneName}`, color: '#c49650' };
      }
      if (this.trapArmed) {
        return { x: this.map.press.x, y: 2.2, z: this.map.press.z, label: 'Пресс ЭП-13 (400 т)', color: '#ff5244' };
      }
      const missingParts = this.map.trapParts.filter((tp) => !tp.collected);
      if (missingParts.length > 0) {
        missingParts.sort(
          (a, b) =>
            Math.hypot(a.x - this.playerX, a.z - this.playerZ) -
            Math.hypot(b.x - this.playerX, b.z - this.playerZ),
        );
        const tp = missingParts[0];
        return { x: tp.x, y: 1.9, z: tp.z, label: `${tp.code} · ${tp.zoneName}`, color: '#69b88a' };
      }
      return { x: this.map.pressConsole.x, y: 2.0, z: this.map.pressConsole.z, label: 'Пульт пресса', color: '#69b88a' };
    }
    const missingFuses = this.map.fuses.filter((f) => !f.collected);
    if (missingFuses.length > 0) {
      missingFuses.sort(
        (a, b) =>
          Math.hypot(a.x - this.playerX, a.z - this.playerZ) -
          Math.hypot(b.x - this.playerX, b.z - this.playerZ),
      );
      const f = missingFuses[0];
      return { x: f.x, y: 1.9, z: f.z, label: `${f.code} · ${f.zoneName}`, color: '#f2be54' };
    }
    return {
      x: this.map.breaker.x,
      y: 2.2,
      z: this.map.breaker.z,
      label: 'РУБИЛЬНИК',
      color: '#ffad42',
    };
  }

  private computeWaypoint(): WaypointMarker | null {
    if (this.phase !== 'playing') return null;

    const tgt = this.getCurrentObjectiveTarget();
    const dist = Math.hypot(tgt.x - this.playerX, tgt.z - this.playerZ);
    _projVec.set(tgt.x, tgt.y, tgt.z).project(this.camera);

    let sx = (_projVec.x + 1) * 0.5;
    let sy = (1 - _projVec.y) * 0.5;
    if (_projVec.z > 1) {
      sx = 1 - sx;
      sy = 0.86;
    }
    sx = Math.max(0.08, Math.min(0.92, sx));
    sy = Math.max(0.16, Math.min(0.84, sy));

    return {
      screenX: sx,
      screenY: sy,
      visible: dist > 3.2,
      distance: Math.round(dist),
      label: tgt.label,
      color: tgt.color,
    };
  }

  private getObjectiveText(): string {
    if (this.denisKilled) {
      return 'Денис ликвидирован! Выбирай финал: Южные ворота (побег), Шахта −2 (глубина/Сектор-0) или перегрузка на пульте ЭП-13.';
    }
    if (this.powerRestored && !this.puzzleEntered) {
      return this.chaseDone
        ? 'БЕГИ ВПЕРЁД В УЗЕЛ КИПиА! Гермодверь закроется за тобой!'
        : 'Беги через РМЦ в открывшийся шлюз «Узел КИПиА».';
    }
    if (this.puzzleEntered && !this.eastUnlocked) {
      if (!this.puzzleSolved) {
        if (this.cluesFound < this.map.puzzleClues.length) {
          return `Осмотри таблички магистрали (${this.cluesFound}/${this.map.puzzleClues.length}), настрой связанные вентили и дёрни «ПУСК ПРЕССОВКИ».`;
        }
        return 'Настрой 4 связанных вентиля (1–5 АТМ) по формулам (M — журнал) и дёрни «ПУСК ПРЕССОВКИ».';
      }
      if (!this.puzzleGearCollected) {
        return 'Забери приводной ключ-редуктор МП-13 из бронешкафа.';
      }
      return 'Вставь редуктор МП-13 в механизм шлюза в Токарный цех.';
    }
    if (this.eastUnlocked) {
      if (this.relaysActive < this.map.relays.length) {
        const left = this.map.relays
          .filter((r) => !r.active)
          .map((r) => `${r.code} (${r.zoneName})`)
          .join(' · ');
        return `Взведите тепловые реле: ${left}`;
      }
      if (this.trapArmed) {
        return 'Заманите Дениса в красную зону пресса ЭП-13 — раздавит с одного удара!';
      }
      if (this.trapPartsCollected >= this.map.trapParts.length) {
        return 'Запустите пресс ЭП-13 на пульте в Прессовом зале.';
      }
      const left = this.map.trapParts
        .filter((tp) => !tp.collected)
        .map((tp) => `${tp.code} (${tp.zoneName})`)
        .join(' · ');
      return `Детали пресса: ${left}`;
    }
    if (this.fusesCollected >= this.map.fuses.length) {
      return 'Дойдите до Подстанции (север) и включите рубильник!';
    }
    const left = this.map.fuses
      .filter((f) => !f.collected)
      .map((f) => `${f.code} (${f.zoneName})`)
      .join(' · ');
    return `Предохранители: ${left}`;
  }

  private emitHud() {
    const isPrologue = this.phase === 'prologue' || this.phase === 'prologue_cutscene';
    const zoneId = isPrologue
      ? this.prologueMap.getZoneAt(this.playerX, this.playerZ)
      : this.map.getZoneAt(this.playerX, this.playerZ);
    // Zone-aware acoustic reverb morphing (zero overhead when zone category unchanged)
    if (this.hidingLocker) {
      this.audio.setAcousticSpace('locker');
    } else if (
      zoneId === 'main_hall' || zoneId === 'boiler' || zoneId === 'rmc' ||
      zoneId === 'storage' || zoneId === 'garage' || zoneId === 'foundry' ||
      zoneId === 'vent_hall' || zoneId === 'press_hall'
    ) {
      this.audio.setAcousticSpace('hall');
    } else if (
      zoneId === 'corridor' || zoneId === 'tool_crib' || zoneId === 'locker_room' ||
      zoneId === 'otk_lab' || zoneId === 'dispatch' || zoneId === 'secret_archive' ||
      zoneId === 'descent_tunnel' || zoneId === 'prologue_guard' || zoneId === 'prologue_archive' ||
      zoneId === 'prologue_dispatch' || zoneId === 'prologue_elevator' || zoneId === 'prologue_vestibule'
    ) {
      this.audio.setAcousticSpace('tight');
    } else {
      this.audio.setAcousticSpace('room');
    }
    const denisDist = isPrologue ? 99 : Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
    const interact =
      this.phase === 'prologue' && !this.activeNote && !this.prologueKeypadOpen
        ? this.findPrologueInteractable()
        : this.phase === 'playing' && !this.activeNote
        ? this.findNearestInteractable()
        : null;
    const tgt = this.phase === 'playing' ? this.getCurrentObjectiveTarget() : null;
    const objectiveDistance = tgt ? Math.round(Math.hypot(tgt.x - this.playerX, tgt.z - this.playerZ)) : null;

    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.state = this.phase;
    }

    this.onHudUpdate({
      phase: this.phase,
      zoneId,
      zoneName: ZONE_LABELS[zoneId] ?? this.map.getZoneLabel(zoneId),
      stamina: this.stamina,
      battery: this.battery,
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      sprinting: this.sprinting,
      hiding: this.hidingLocker !== null,
      holdingBreath: this.holdingBreath,
      breathLeft: this.breathLeft,
      breathRequired: this.hidingLocker !== null && denisDist < 10.5,
      breathExhausted: this.breathExhausted,
      lockerSuspicion: this.hidingLocker ? getLockerSuspicion(this.usedLockerCounts, this.hidingLocker.id) : 0,
      fusesCollected: this.fusesCollected,
      fusesTotal: this.map.fuses.length,
      fuseCodes: this.map.fuses.map((f) => ({
        code: f.code,
        zoneName: f.zoneName,
        collected: f.collected,
      })),
      trapPartsCollected: this.trapPartsCollected,
      trapPartsTotal: this.map.trapParts.length,
      trapPartCodes: this.map.trapParts.map((tp) => ({
        code: tp.code,
        zoneName: tp.zoneName,
        collected: tp.collected,
      })),
      blastDoorsOpen: this.blastDoorsOpen,
      puzzleEntered: this.puzzleEntered,
      puzzleSolved: this.puzzleSolved,
      puzzleGearCollected: this.puzzleGearCollected,
      eastUnlocked: this.eastUnlocked,
      secretDoorOpen: this.secretDoorOpen,
      secretDiskCollected: this.secretDiskCollected,
      secretEnding: this.phase === 'escaped' && this.secretDiskCollected,
      endingId: this.phase === 'escaped' || this.phase === 'descent_cutscene' ? this.activeEndingId : undefined,
      endingsUnlocked: this.unlockedEndings.length,
      endingsTotal: ALL_ENDING_IDS.length,
      pressOverloadAvailable: this.denisKilled,
      relaysActive: this.relaysActive,
      relaysTotal: this.map.relays.length,
      relayCodes: this.map.relays.map((r) => ({
        code: r.code,
        zoneName: r.zoneName,
        active: r.active,
      })),
      cluesFound: this.cluesFound,
      cluesTotal: this.map.puzzleClues.length,
      bossPhase: this.bossPhase,
      checkpointAvailable: this.checkpointStage !== 'west' && !this.getChallenges().ironman,
      trapArmed: this.trapArmed,
      denisKilled: this.denisKilled,
      tapesPlayed: this.tapesPlayed,
      tapesTotal: this.map.tapes.length,
      bolts: this.bolts,
      boltsMax: this.boltsMax,
      powerRestored: this.powerRestored,
      gateOpen: this.gateOpen,
      denisForm: this.denisForm,
      denisState: this.denisState,
      denisInVent: this.denisState === 'vent',
      denisSuspicion: this.denisSuspicion,
      denisAdaptationTier: getAdaptationModifiers(this.denisHabits, this.simTime).aggressionTier,
      denisDistance: denisDist,
      dangerLevel: this.denisDanger,
      noiseLevel: this.noiseLevel,
      elapsedSeconds: this.elapsedSeconds,
      bestTimeSeconds: this.bestTimeSeconds,
      notesRead: this.readNoteIds.size,
      notesTotal: this.map.notes.length,
      activeNote: this.activeNote,
      interactionPrompt: interact ? interact.prompt : null,
      subtitle: this.subtitle,
      cutscene:
        this.phase === 'transform' ||
        this.phase === 'prologue_cutscene' ||
        this.phase === 'elevator_drop_cutscene'
          ? this.lastCutsceneFrame
          : this.phase === 'chase'
          ? this.lastChaseFrame
          : this.phase === 'boss_kill'
          ? this.lastBossFrame
          : this.phase === 'descent_cutscene'
          ? this.lastDescentFrame
          : null,
      radarMode: this.radarMode,
      radarTargetMode: this.radarTargetMode,
      mapExpanded: false,
      phoneOpen: this.phoneOpen,
      mapDownloaded: this.mapDownloaded,
      radarBlips: this.emptyBlips,
      radarSweepAngle: 0,
      mapData: null,
      waypoint: null,
      pointerLocked: this.pointerLocked,
      objectiveText: isPrologue ? this.getPrologueObjectiveText() : this.getObjectiveText(),
      objectiveDistance,
      hasSave: this.hasSaveFlag,
      shoutCooldown: this.shoutCooldown / SHOUT_COOLDOWN_SEC,
      jumpscareProgress: Math.min(1, this.jumpscareTime / this.jumpscareDuration),
      jumpscareFlash: this.jumpscareFlash,
      jumpscareSlap: this.jumpscareSlap,
      shiftBadges: this.phase === 'escaped' ? this.computeShiftBadges() : [],
      difficulty: this.settings.difficulty,
      fps: this.currentFps,
      lensFog: this.lensFog,
      isSoftwareGl: this.isSoftwareGl,
      devMode: this.devMode,
      devNoclip: this.devNoclip,
      devFullbright: this.devFullbright,
      cctvActive: this.cctvActive,
      cctvCameraIndex: this.cctvCameraIndex,
      cctvCameraLabel: this.factory.cctvCameras[this.cctvCameraIndex]?.label ?? 'КАМ-01',
      cctvCameraCount: this.factory.cctvCameras.length,
      cctvDenisVisible: this.cctvDenisVisible,
      cctvScareActive: this.cctvScareTimer > 0,
      cctvCameras: this.factory.cctvCameras.map((c) => ({ id: c.id, label: c.label })),
      chasePrompt: this.phase === 'chase' || this.phase === 'playing' ? this.chasePrompt : null,
      readNoteIds: Array.from(this.readNoteIds),
      playedTapeIds: Array.from(this.playedTapeIds),
      unlockedEndingIds: this.unlockedEndings,
      speedrunBestSeconds: this.speedrunBestSeconds,
      challenges: this.getChallenges(),
      prologue: this.prologueMap
        ? {
            pinDigitsFound: this.prologueMap.clues.map((c) => (c.found ? c.digit : null)),
            cluesFound: this.prologueMap.clues.filter((c) => c.found).length,
            cluesTotal: this.prologueMap.clues.length,
            fuelCollected: this.prologueFuelCollected,
            generatorStarted: this.prologueGeneratorStarted,
            elevatorUnlocked: this.prologueElevatorUnlocked,
            keypadOpen: this.prologueKeypadOpen,
            keypadInput: this.prologueKeypadInput,
            keypadError: this.prologueKeypadError,
            keypadSuccess: this.prologueKeypadSuccess,
            notesRead: this.prologueNoteReadIds.size,
            notesTotal: this.prologueMap.notes.length + this.prologueMap.clues.length,
            tapesPlayed: this.prologueTapesPlayed,
            tapesTotal: this.prologueMap.tapes.length,
            powerTip: this.prologueGeneratorStarted
              ? 'ГЕНЕРАТОР 380В · ВКЛ'
              : this.prologueFuelCollected
              ? 'ТОПЛИВО В РУКАХ'
              : 'НЕТ ПИТАНИЯ',
            hasFlashlight: this.prologueHasFlashlight,
            hasRadar: false,
            mapDownloaded: this.mapDownloaded,
          }
        : undefined,
      devCoords: this.devMode
        ? {
            x: Math.round(this.playerX * 10) / 10,
            y: Math.round(this.playerEyeY * 10) / 10,
            z: Math.round(this.playerZ * 10) / 10,
          }
        : undefined,
      devZones: this.devMode ? this.getDevZones() : undefined,
    });
  }

  private getFactoryPhoneGrid(): PhoneMapGrid {
    if (!this.cachedFactoryPhoneGrid) {
      this.cachedFactoryPhoneGrid = {
        width: this.map.width,
        height: this.map.height,
        cellSize: this.map.cellSize,
        originX: (this.map.minCx - 0.5) * this.map.cellSize,
        originZ: (this.map.minCz - 0.5) * this.map.cellSize,
        walls: this.map.walls,
        zones: this.map.zones,
      };
    }
    return this.cachedFactoryPhoneGrid;
  }

  private getProloguePhoneGrid(): PhoneMapGrid | null {
    if (!this.prologueMap) return null;
    if (!this.cachedProloguePhoneGrid) {
      this.cachedProloguePhoneGrid = {
        width: this.prologueMap.width,
        height: this.prologueMap.height,
        cellSize: this.prologueMap.cellSize,
        originX: this.prologueMap.origin.x,
        originZ: this.prologueMap.origin.z,
        walls: this.prologueMap.walls,
        zones: this.prologueMap.zones,
      };
    }
    return this.cachedProloguePhoneGrid;
  }

  private buildPhoneScreenState(dt: number): PhoneScreenState {
    if (this.phoneDownloadFlash > 0) {
      this.phoneDownloadFlash = Math.max(0, this.phoneDownloadFlash - dt * 1.4);
    }
    const isPrologue = this.phase === 'prologue';
    const curPhase: 'prologue' | 'playing' = isPrologue ? 'prologue' : 'playing';
    const interval = this.isTouchHardware ? 0.14 : 0.09;
    if (
      this.cachedPhoneState &&
      this.cachedPhoneStatePhase === curPhase &&
      this.cachedPhoneStateDl === this.mapDownloaded &&
      this.phoneDownloadFlash <= 0 &&
      this.simTime >= this.cachedPhoneStateTime &&
      this.simTime - this.cachedPhoneStateTime < interval
    ) {
      this.cachedPhoneState.playerX = this.playerX;
      this.cachedPhoneState.playerZ = this.playerZ;
      this.cachedPhoneState.playerYaw = this.yaw;
      this.cachedPhoneState.elapsedSeconds = this.elapsedSeconds;
      this.cachedPhoneState.battery = this.battery;
      return this.cachedPhoneState;
    }
    this.cachedPhoneStateTime = this.simTime;
    this.cachedPhoneStatePhase = curPhase;
    this.cachedPhoneStateDl = this.mapDownloaded;
    const zoneId = isPrologue
      ? this.prologueMap.getZoneAt(this.playerX, this.playerZ)
      : this.map.getZoneAt(this.playerX, this.playerZ);
    const zoneName = ZONE_LABELS[zoneId] ?? this.map.getZoneLabel(zoneId);

    if (isPrologue) {
      const prologueHints: PhoneHintMarker[] = [];
      if (!this.mapDownloaded) {
        const archivePc = this.prologueMap.props.find((p) => p.id === 'p_a_crt');
        const dispatchPc = this.prologueMap.props.find((p) => p.id === 'p_d_crt1');
        if (archivePc) prologueHints.push({ x: archivePc.x, z: archivePc.z, kind: 'terminal', label: 'ПК' });
        if (dispatchPc) prologueHints.push({ x: dispatchPc.x, z: dispatchPc.z, kind: 'terminal', label: 'ПК' });
      } else {
        if (!this.prologueFuelCollected) {
          prologueHints.push({ x: this.prologueMap.fuelCan.x, z: this.prologueMap.fuelCan.z, kind: 'objective', label: 'АИ-92' });
        } else if (!this.prologueGeneratorStarted) {
          prologueHints.push({ x: this.prologueMap.generator.x, z: this.prologueMap.generator.z, kind: 'objective', label: 'ГЕН.' });
        }
        this.prologueMap.clues.forEach((c) => {
          if (!c.found) prologueHints.push({ x: c.x, z: c.z, kind: 'clue' });
        });
        if (this.prologueGeneratorStarted && !this.prologueElevatorUnlocked) {
          prologueHints.push({ x: this.prologueMap.keypad.x, z: this.prologueMap.keypad.z, kind: 'terminal', label: 'КП-13' });
        }
        if (this.prologueElevatorUnlocked) {
          prologueHints.push({ x: this.prologueMap.elevatorCenter.x, z: this.prologueMap.elevatorCenter.z, kind: 'exit', label: 'ЛИФТ' });
        }
      }
      const pState: PhoneScreenState = {
        phase: 'prologue',
        zoneName,
        elapsedSeconds: this.elapsedSeconds,
        battery: this.battery,
        mapDownloaded: this.mapDownloaded,
        playerX: this.playerX,
        playerZ: this.playerZ,
        playerYaw: this.yaw,
        grid: this.getProloguePhoneGrid(),
        snapshot: null,
        prologueHints,
        downloadFlash: this.phoneDownloadFlash,
      };
      this.cachedPhoneState = pState;
      return pState;
    }

    // Main factory snapshot — subtle objective/room hints only; NEVER leak Denis position or radar blips!
    const mState: PhoneScreenState = {
      phase: 'playing',
      zoneName,
      elapsedSeconds: this.elapsedSeconds,
      battery: this.battery,
      mapDownloaded: this.mapDownloaded,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.yaw,
      powerRestored: this.powerRestored,
      puzzleEntered: this.puzzleEntered,
      eastUnlocked: this.eastUnlocked,
      denisKilled: this.denisKilled,
      grid: this.getFactoryPhoneGrid(),
      snapshot: {
        playerX: this.playerX,
        playerZ: this.playerZ,
        playerYaw: this.yaw,
        denisX: 0,
        denisZ: 0,
        denisYaw: 0,
        denisForm: this.denisForm,
        denisState: 'patrol',
        denisVisible: false,
        denisInVent: false,
        denisKilled: this.denisKilled,
        denisTrail: [],
        powerRestored: this.powerRestored,
        blastDoorsOpen: this.blastDoorsOpen,
        puzzleEntered: this.puzzleEntered,
        puzzleSolved: this.puzzleSolved,
        puzzleGearCollected: this.puzzleGearCollected,
        eastUnlocked: this.eastUnlocked,
        trapArmed: this.trapArmed,
        bossPhase: this.bossPhase,
        fuses: this.map.fuses.map((f) => ({
          x: f.x,
          z: f.z,
          code: f.code,
          zoneName: f.zoneName,
          collected: f.collected,
        })),
        trapParts: this.map.trapParts.map((tp) => ({
          x: tp.x,
          z: tp.z,
          code: tp.code,
          zoneName: tp.zoneName,
          collected: tp.collected,
        })),
        relays: this.map.relays.map((r) => ({
          x: r.x,
          z: r.z,
          code: r.code,
          zoneName: r.zoneName,
          active: r.active,
        })),
        batteries: [],
        tapes: [],
        notes: [],
        steamValves: [],
        puzzleValves: this.map.puzzleValves.map((pv) => ({
          x: pv.x,
          z: pv.z,
          value: pv.value,
          couplesTo: pv.couplesTo,
        })),
        puzzleClues: this.map.puzzleClues.map((pc) => ({
          x: pc.x,
          z: pc.z,
          valveRoman: pc.valveRoman,
          found: pc.found,
        })),
        puzzleGear: {
          x: this.map.puzzleGear.x,
          z: this.map.puzzleGear.z,
          collected: this.map.puzzleGear.collected,
        },
        puzzleMech: {
          x: this.map.puzzleMechanism.x,
          z: this.map.puzzleMechanism.z,
        },
        secretDoorOpen: this.secretDoorOpen,
        secretDiskCollected: this.secretDiskCollected,
        secretSwitch: {
          x: this.map.secretSwitch.x,
          z: this.map.secretSwitch.z,
          activated: this.secretDoorOpen,
        },
        secretDisk: {
          x: this.map.secretDisk.x,
          z: this.map.secretDisk.z,
          collected: this.secretDiskCollected,
        },
        lockers: [],
        blastDoors: this.map.blastDoors.map((d) => ({
          x: d.x,
          z: d.z,
          width: d.width,
          depth: d.depth,
          open: d.open,
          axis: d.axis,
        })),
        compartmentDoors: [],
        cctvCameras: [],
        cctvConsole: this.factory.cctvConsole,
        routeCells: [],
        craneX: this.factory.craneTrolley.position.x,
        craneZ: this.factory.craneTrolley.position.z,
        breakerX: this.map.breaker.x,
        breakerZ: this.map.breaker.z,
        pressX: this.map.press.x,
        pressZ: this.map.press.z,
        pressConsoleX: this.map.pressConsole.x,
        pressConsoleZ: this.map.pressConsole.z,
        gateX: this.map.gate.x,
        gateZ: this.map.gate.z,
        descentX: this.map.descentTarget.x,
        descentZ: this.map.descentTarget.z,
        simTime: this.simTime,
      },
      downloadFlash: this.phoneDownloadFlash,
    };
    this.cachedPhoneState = mState;
    return mState;
  }

  public getMapGridForUi() {
    return {
      width: this.map.width,
      height: this.map.height,
      minCx: this.map.minCx,
      minCz: this.map.minCz,
      cellSize: this.map.cellSize,
      walls: this.map.walls,
      zones: this.map.zones,
      propColliders: this.map.propColliders,
      pillars: this.map.pillars,
      puddles: this.factory.puddleZones,
      grates: this.factory.grateZones,
      steamVents: this.map.steamVents.map((v) => ({
        x: v.x,
        z: v.z,
        dirX: v.dirX,
        dirZ: v.dirZ,
      })),
      sparkBoxes: this.map.sparkBoxes.map((s) => ({ x: s.x, z: s.z })),
      lights: this.map.lights.map((l) => ({
        x: l.x,
        z: l.z,
        color: l.color,
        kind: l.kind,
        distance: l.distance,
      })),
    };
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      if (this.activeFenceSync) {
        gl.deleteSync(this.activeFenceSync);
        this.activeFenceSync = null;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this.activeFenceSync = sync;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (this.activeFenceSync) {
            gl.deleteSync(this.activeFenceSync);
            this.activeFenceSync = null;
          }
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          if (this.activeFenceSync === sync) this.activeFenceSync = null;
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 85);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTickMs) / 1000);
    const dt = Math.min(0.05, rawDt);
    this.lastTickMs = now;
    this.simTime += dt;
    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.45) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.phase !== 'playing' && this.phase !== 'prologue') {
      this.playerBody.hidePhoneImmediate();
    }
    if (this.phase === 'menu') {
      // Dramatic low-angle diagonal hero shot showcasing exposed twin blast furnaces, bridge crane,
      // glowing molten grates & Denis looming on the right third (clear of left-side title typography!)
      this.factory.root.visible = true;
      if (this.chaseRig) this.chaseRig.root.visible = true;
      this.denis.root.visible = true;
      if (this.prologueScene) this.prologueScene.root.visible = false;
      const hall = this.map.cellToWorld(14.5, 14.5);
      const sway = Math.sin(this.simTime * 0.22);
      const camX = hall.x - 4.6 + sway * 1.4;
      const camY = 2.15 + Math.sin(this.simTime * 0.34) * 0.22;
      const camZ = hall.z + 9.2 + Math.cos(this.simTime * 0.16) * 0.7;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(hall.x + 1.15, 2.55, hall.z - 0.8);
      this.denis.root.position.set(hall.x + 0.1, 0, hall.z + 1.65);
      this.denis.root.rotation.y = -0.35 + Math.sin(this.simTime * 0.28) * 0.22;
      this.denis.updateAnimation(this.simTime, 0, false, false, 0);
      this.flashlight.intensity = 0;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, 0, this.powerRestored, false, true);
    } else if (this.phase === 'prologue_cutscene') {
      this.prologueTime += dt;
      if (this.prologueTime >= 1.15 && !this.prologueDoorSlamPlayed) {
        this.prologueDoorSlamPlayed = true;
        this.audio.playDoorSlam();
      }
      this.lastCutsceneFrame = evaluatePrologueOpeningCutscene(
        this.prologueTime,
        this.prologueMap,
        this.camera,
        this.prologueScene.setOuterDoorClose,
      );
      this.flashlight.intensity = 62;
      this.flashlightBounce.intensity = 1.4;
      this.flashlight.position.set(0.24, -0.22, -0.64);
      this.flashlight.target.position.set(0, -0.06, -10);
      this.flashlightBeamCone.position.copy(this.flashlight.position);
      this.hemiLight.intensity = 0.28 + this.getEasyAmbientBoost() * 0.45;
      this.hemiLight.color.setHex(0x6b7078);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x0c0f12);
        this.scene.fog.density = 0.017;
      }
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.playerBody.fuelCanGroup.visible = false;
      this.prologueScene.updateEffects(
        this.simTime,
        dt,
        this.prologueGeneratorStarted,
        this.prologueElevatorUnlocked,
        this.prologueGeneratorStarted,
        0,
      );
      this.prologueScene.applyDynamicLights(
        this.dynamicLights,
        this.camera.position.x,
        this.camera.position.z,
        false,
      );
      this.audio.updateAmbience(this.simTime, 0.08, false, false, false);
      if (this.prologueTime >= PROLOGUE_CUTSCENE_DURATION) {
        this.enterPrologueGameplay();
      }
    } else if (this.phase === 'prologue') {
      if (this.subtitleTimer > 0) {
        this.subtitleTimer -= dt;
        if (this.subtitleTimer <= 0) this.subtitle = null;
      }
      if (this.prologueKeypadErrorTimer > 0) {
        this.prologueKeypadErrorTimer -= dt;
        if (this.prologueKeypadErrorTimer <= 0 && this.prologueKeypadError) {
          this.prologueKeypadError = false;
          this.prologueScene.updateKeypadScreen('----', 'ready');
          this.emitHud();
        }
      }
      if (this.prologueKeypadSuccessTimer > 0) {
        this.prologueKeypadSuccessTimer -= dt;
        if (this.prologueKeypadSuccessTimer <= 0 && this.prologueKeypadOpen) {
          this.closeKeypad();
        }
      }
      if (this.prologueSilhouetteTimer > 0) {
        this.prologueSilhouetteTimer = Math.max(0, this.prologueSilhouetteTimer - dt);
      }
      const silAlpha = this.prologueSilhouetteTimer > 0 ? Math.min(1, this.prologueSilhouetteTimer / 0.8) : 0;

      // Update player movement & elapsed run timer inside Prologue
      const locked = Boolean(this.activeNote) || this.prologueKeypadOpen;
      if (!locked && !this.devMode) {
        this.elapsedSeconds += dt;
      }
      if (!locked) {
        // Use the EXACT same forward/strafe convention & basis vectors as Main Hall ('playing')
        // so keyboard AND mobile joystick (up = +touchMoveZ) always move in the true camera direction!
        const keyFwd =
          (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
          (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
        const keyStrafe =
          (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
          (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
        const fwd = Math.max(-1, Math.min(1, keyFwd + this.touchMoveZ));
        const strafe = Math.max(-1, Math.min(1, keyStrafe + this.touchMoveX));
        const mag = Math.hypot(fwd, strafe);
        const moving = Math.abs(fwd) > 0.08 || Math.abs(strafe) > 0.08;
        this.strafeInput = moving ? strafe / Math.max(1, mag) : 0;

        const wantSprint =
          (this.settings.sprintMode === 'toggle'
            ? this.sprintToggled || this.touchSprint
            : this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) &&
          moving &&
          !this.crouching &&
          this.stamina > 2;
        if (this.settings.crouchMode === 'hold') {
          this.crouching = this.keys.has('KeyC');
        }
        this.sprinting = wantSprint;
        if (!moving || this.crouching || this.stamina <= 2) {
          this.sprintToggled = false;
        }
        if (this.sprinting) {
          this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN_PER_SEC * dt * 0.75);
        } else {
          this.stamina = Math.min(100, this.stamina + STAMINA_RECOVER_PER_SEC * dt);
        }
        const speed = this.crouching ? CROUCH_SPEED : this.sprinting ? SPRINT_SPEED * 0.92 : WALK_SPEED;

        _vecForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        _vecRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        _vecMove.set(0, 0, 0);
        _vecMove.addScaledVector(_vecForward, fwd);
        _vecMove.addScaledVector(_vecRight, strafe);

        if (_vecMove.lengthSq() > 0.001) {
          const startX = this.playerX;
          const startZ = this.playerZ;
          _vecMove.normalize();
          const inputMag = Math.min(1, mag);
          const totalDist = speed * inputMag * dt;
          const steps = Math.max(1, Math.ceil(totalDist / 0.16));
          const stepDx = (_vecMove.x * totalDist) / steps;
          const stepDz = (_vecMove.z * totalDist) / steps;
          for (let s = 0; s < steps; s++) {
            const nx = this.playerX + stepDx;
            if (!this.prologueMap.isSolidWorld(nx, this.playerZ, PLAYER_RADIUS)) {
              this.playerX = nx;
            }
            const nz = this.playerZ + stepDz;
            if (!this.prologueMap.isSolidWorld(this.playerX, nz, PLAYER_RADIUS)) {
              this.playerZ = nz;
            }
            const fixed = this.prologueMap.resolveSolidOverlap(this.playerX, this.playerZ, PLAYER_RADIUS);
            this.playerX = fixed.x;
            this.playerZ = fixed.z;
          }
          const moved = Math.hypot(this.playerX - startX, this.playerZ - startZ);
          this.playerMoveSpeed = dt > 0.0001 ? moved / dt : 0;
        } else {
          this.playerMoveSpeed = 0;
        }

        if (moving && this.playerMoveSpeed > 0.25) {
          this.footstepTimer -= dt;
          if (this.footstepTimer <= 0) {
            this.footstepTimer = this.sprinting ? 0.34 : this.crouching ? 0.68 : 0.48;
            const stepVol = this.sprinting ? 0.96 : this.crouching ? 0.38 : 0.72;
            this.audio.playFootstep(false, stepVol, this.sprinting);
            this.footDip = this.sprinting ? 0.044 : this.crouching ? 0.01 : 0.018;
          }
        } else {
          this.audio.stopPlayerFootsteps();
          this.footstepTimer = Math.max(this.footstepTimer, 0.2);
        }
      } else {
        this.audio.stopPlayerFootsteps();
        this.footstepTimer = Math.max(this.footstepTimer, 0.2);
        this.playerMoveSpeed = 0;
        this.strafeInput = 0;
      }

      const targetEyeY = this.crouching ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
      this.playerEyeY = THREE.MathUtils.damp(this.playerEyeY, targetEyeY, 10, dt);
      this.footDip = THREE.MathUtils.damp(this.footDip, 0, 12, dt);
      const bobScale = THREE.MathUtils.clamp(this.settings.headBob ?? 0.55, 0, 1.5);
      const bob = this.playerMoveSpeed > 0.1
        ? Math.sin(this.simTime * (this.sprinting ? 11.5 : 7.8)) * 0.036 * bobScale
        : Math.sin(this.simTime * 1.65) * 0.005 * bobScale;
      const swayX = this.playerMoveSpeed > 0.1
        ? Math.cos(this.simTime * (this.sprinting ? 5.75 : 3.9)) * 0.009 * bobScale
        : 0;

      if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 0.32);
      const allowShake = this.settings.cameraShake ? this.camShake : 0;
      const sx = allowShake > 0 ? Math.sin(this.simTime * 52) * allowShake * 0.45 : 0;
      const sy = allowShake > 0 ? Math.cos(this.simTime * 47) * allowShake * 0.45 : 0;

      const targetRoll = (
        -this.strafeInput * (this.sprinting ? 0.022 : 0.014) +
        (this.playerMoveSpeed > 0.1 ? Math.cos(this.simTime * (this.sprinting ? 5.75 : 3.9)) * (this.sprinting ? 0.0045 : 0.002) : 0)
      ) * bobScale;
      this.camRoll = THREE.MathUtils.damp(this.camRoll, targetRoll, 8.5, dt);

      this.camera.position.set(
        this.playerX + sx,
        this.prologueMap.origin.y + this.playerEyeY + bob - this.footDip * 0.38 * bobScale + sy,
        this.playerZ,
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, this.camRoll);

      // Weighty handheld flashlight inertia on turns/strafes + low-battery flicker
      this.flashLagX = THREE.MathUtils.damp(this.flashLagX, 0, 8.2, dt);
      this.flashLagY = THREE.MathUtils.damp(this.flashLagY, 0, 8.2, dt);
      const strafeFlashLag = -this.strafeInput * (this.sprinting ? 0.075 : 0.04);
      const lowFlicker =
        this.flashlightOn && this.battery < 18
          ? Math.sin(this.simTime * 32) > -0.35
            ? 1
            : 0.2
          : 1;
      const styleMult = 1.0;
      if (this.flashlightOn && this.battery > 0) {
        this.battery = Math.max(0, this.battery - FLASHLIGHT_DRAIN_PER_SEC * dt * 0.65);
        this.flashlight.intensity = 172 * styleMult * lowFlicker;
        this.flashlightBounce.intensity = 3.1 * lowFlicker;
      } else {
        if (this.battery <= 0) this.flashlightOn = false;
        this.flashlight.intensity = 0;
        this.flashlightBounce.intensity = 0.04;
      }
      this.flashlight.position.set(
        0.24 + swayX * 0.95 + (this.flashLagX + strafeFlashLag) * 0.16,
        -0.22 + bob * 0.52 + this.flashLagY * 0.15,
        -0.64,
      );
      this.flashlight.target.position.set(
        (this.flashLagX + strafeFlashLag * 1.4) * 6.8,
        -0.06 + this.flashLagY * 5.4,
        -10,
      );
      this.flashlightBeamCone.position.copy(this.flashlight.position);
      this.flashlightBeamCone.rotation.set(
        THREE.MathUtils.clamp((this.flashlight.target.position.y - this.flashlight.position.y) * 0.1, -0.25, 0.25),
        THREE.MathUtils.clamp(-(this.flashlight.target.position.x - this.flashlight.position.x) * 0.1, -0.25, 0.25),
        0,
      );

      this.hemiLight.intensity =
        (this.prologueGeneratorStarted ? 0.34 : 0.24) + this.getEasyAmbientBoost() * 0.45;
      this.hemiLight.color.setHex(this.prologueGeneratorStarted ? 0x627470 : 0x56544e);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x0a0d10);
        this.scene.fog.density = this.prologueGeneratorStarted ? 0.015 : 0.018;
      }
      this.playerBody.root.visible = false;
      if (this.prologueFlPickupAnim > 0) {
        this.prologueFlPickupAnim = Math.max(0, this.prologueFlPickupAnim - dt * 0.92);
      }
      if (this.prologueRadarPickupAnim > 0) {
        this.prologueRadarPickupAnim = Math.max(0, this.prologueRadarPickupAnim - dt * 0.88);
      }
      const carryingFuel = this.prologueFuelCollected && !this.prologueGeneratorStarted;
      const showPrologueHands = !this.activeNote && !this.prologueKeypadOpen;
      const showPhoneInHand = this.phoneOpen && showPrologueHands;
      const phoneState = showPhoneInHand || this.phoneDownloadFlash > 0
        ? this.buildPhoneScreenState(dt)
        : undefined;
      this.playerBody.update(
        this.simTime,
        this.playerX,
        this.playerZ,
        this.yaw,
        this.pitch,
        this.playerMoveSpeed,
        this.crouching ? 1 : 0,
        this.sprinting,
        this.prologueHasFlashlight && this.flashlightOn,
        showPrologueHands,
        this.simTime * (this.sprinting ? 11.5 : 7.8),
        {
          blips: this.emptyBlips,
          sweepAngle: 0,
          danger: 0,
          denisDist: 999,
          powerRestored: this.prologueGeneratorStarted,
          denisOnly: false,
        },
        false,
        0,
        dt,
        carryingFuel,
        this.prologueFlPickupAnim,
        0,
        this.prologueMap.origin.y,
        showPhoneInHand,
        phoneState,
      );

      // Eerie distant shaft tension events (clangs, structural groans & brief silhouette flicker)
      this.prologueTensionTimer -= dt;
      if (this.prologueTensionTimer <= 0 && !this.prologueKeypadOpen) {
        this.prologueTensionTimer = 16 + Math.random() * 8;
        const variant = (Math.floor(this.simTime) % 3) as 0 | 1 | 2;
        this.audio.playDistantShaftTension(variant);
        if (this.prologueGeneratorStarted && !this.prologueElevatorUnlocked && Math.random() < 0.45) {
          this.prologueSilhouetteTimer = Math.max(this.prologueSilhouetteTimer, 1.45);
        }
      }

      this.prologueScene.updateEffects(
        this.simTime,
        dt,
        this.prologueGeneratorStarted,
        this.prologueElevatorUnlocked,
        this.prologueGeneratorStarted,
        silAlpha,
        this.mapDownloaded,
      );
      this.prologueScene.applyDynamicLights(
        this.dynamicLights,
        this.camera.position.x,
        this.camera.position.z,
        false,
      );
      this.audio.updateAmbience(this.simTime, 0.06, this.prologueGeneratorStarted, false, false);
    } else if (this.phase === 'elevator_drop_cutscene') {
      this.elevatorDropTime += dt;
      if (this.elevatorDropTime >= 3.4 && !this.prologueShaftGroanPlayed) {
        this.prologueShaftGroanPlayed = true;
        this.audio.playTrenchGroan();
      }
      if (this.elevatorDropTime >= 4.7 && !this.prologueSparkPlayed) {
        this.prologueSparkPlayed = true;
        this.audio.playSparkBurst(1.0);
      }
      if (this.elevatorDropTime >= 7.2 && !this.prologueCableSnapPlayed) {
        this.prologueCableSnapPlayed = true;
        this.audio.playCableSnap();
      }
      if (this.elevatorDropTime >= 9.4 && !this.prologueDropImpactPlayed) {
        this.prologueDropImpactPlayed = true;
        this.audio.playTrenchImpact();
      }
      if (this.elevatorDropTime >= 11.85 && !this.prologueDropWakePlayed) {
        this.prologueDropWakePlayed = true;
        this.audio.playWakeGroan(0.88);
      }
      if (this.elevatorDropTime >= 15.0 && !this.prologueDropDenisVoicePlayed) {
        this.prologueDropDenisVoicePlayed = true;
        this.introVoiceStage = 1;
        this.audio.playCharacterVoiceKey('denis_skip', {
          volume: 0.98,
          dry: 1.0,
          wet: 0.24,
          echo: 0.12,
          onEnded: () => {
            if (this.phase === 'elevator_drop_cutscene') {
              this.introVoiceStage = 2;
              this.audio.playCharacterVoiceKey('denis_intro_2', {
                volume: 0.98,
                dry: 1.0,
                wet: 0.24,
                echo: 0.12,
                onEnded: () => {
                  if (this.phase === 'elevator_drop_cutscene') {
                    this.introVoiceStage = 0;
                  }
                },
              });
            }
          },
        });
      }

      const ev = evaluateElevatorDropCutscene(
        this.elevatorDropTime,
        this.prologueMap,
        this.map,
        this.camera,
        this.denis.root,
        this.denis.updateAnimation,
        this.denis.setTransform,
        this.factory.setTrenchBreak,
        this.prologueScene.setDropState,
        this.introVoiceStage,
      );
      this.lastCutsceneFrame = ev.frame;
      this.prologueScene.root.visible = !ev.inFactory;
      this.factory.root.visible = ev.inFactory;
      if (this.chaseRig) this.chaseRig.root.visible = ev.inFactory;
      this.denis.root.visible = ev.denisVisible;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.playerBody.fuelCanGroup.visible = false;
      if (ev.inFactory) {
        this.flashlight.intensity = 0;
        this.flashlightBounce.intensity = 0;
        this.hemiLight.intensity = 0.22 + this.getEasyAmbientBoost() * 0.5;
        this.hemiLight.color.setHex(0x3f3020);
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.setHex(0x090705);
          this.scene.fog.density = 0.023;
        }
        this.updateWorldEffects(dt);
      } else {
        this.flashlight.intensity = 28;
        this.flashlightBounce.intensity = 0.9;
        this.flashlight.position.set(0.24, -0.22, -0.64);
        this.flashlight.target.position.set(0, 0.25, -10);
        this.flashlightBeamCone.position.copy(this.flashlight.position);
        this.hemiLight.intensity = 0.28;
        this.hemiLight.color.setHex(0x5c5044);
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.setHex(0x080707);
          this.scene.fog.density = 0.011;
        }
        this.prologueScene.updateEffects(this.simTime, dt, true, false, true, 0);
        this.prologueScene.applyDynamicLights(
          this.dynamicLights,
          this.camera.position.x,
          this.camera.position.z,
          true,
        );
      }
      this.audio.updateAmbience(
        this.simTime,
        this.elevatorDropTime >= 3.4 && this.elevatorDropTime < 18.8 ? 0.42 : 0.1,
        false,
        false,
        false,
      );
      if (this.elevatorDropTime >= ELEVATOR_DROP_DURATION) {
        this.finishElevatorDropToFactory();
      }
    } else if (this.phase === 'transform') {
      this.transformTime += dt;
      this.lastCutsceneFrame = evaluateTransformCutscene(
        this.transformTime,
        this.map,
        this.camera,
        this.denis.root,
        this.denis.updateAnimation,
        this.denis.setTransform,
      );
      this.flashlight.intensity = 0;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, 0.9, this.powerRestored, false);
      if (this.transformTime >= TRANSFORM_DURATION) {
        this.finishTransformCutscene();
      }
    } else if (this.phase === 'chase' && this.chaseRig) {
      this.chaseTime += dt;
      const ev = evaluateChaseSequence(this.chaseTime);
      this.lastChaseFrame = ev.frame;

      // Interactive chase QTE windows (strictly SFX & visual feedback, NO voiceover!)
      this.chaseStumbleShake = Math.max(0, this.chaseStumbleShake - dt * 0.65);
      this.chaseDenisOffset = THREE.MathUtils.damp(
        this.chaseDenisOffset,
        this.chaseFatalMistake ? 3.8 : 0,
        this.chaseFatalMistake ? 2.4 : 1.35,
        dt,
      );
      if (this.chaseFatalMistake && this.chaseDenisOffset > 3.15) {
        this.chaseFatalMistake = false;
        this.triggerCaught();
        return;
      }
      if (this.chasePromptResultTimer > 0) {
        this.chasePromptResultTimer -= dt;
        if (this.chasePromptResultTimer <= 0) this.chasePrompt = null;
      } else {
        const windows: Array<{ id: 'steam' | 'bolt' | 'shutter'; label: string; start: number; end: number }> = [
          { id: 'steam', label: 'Сбросить пар', start: 7.4, end: 10.2 },
          { id: 'bolt', label: 'Бросить болт', start: 14.0, end: 16.6 },
          { id: 'shutter', label: 'Сбить затвор', start: 21.0, end: 23.6 },
        ];
        const activeWin = windows.find(
          (w) => this.chaseTime >= w.start && this.chaseTime <= w.end && !this.chasePromptHandled.has(w.id),
        );
        if (activeWin) {
          this.chasePrompt = {
            id: activeWin.id,
            label: activeWin.label,
            progress: Math.max(0, Math.min(1, 1 - (this.chaseTime - activeWin.start) / (activeWin.end - activeWin.start))),
            status: 'active',
          };
        } else {
          // Missed prompt in cutscene chase -> Denis surges physically forward and catches you!
          const missedWin = windows.find(
            (w) => this.chaseTime > w.end && !this.chasePromptHandled.has(w.id),
          );
          if (missedWin) {
            this.chasePromptHandled.add(missedWin.id);
            this.chasePrompt = { id: missedWin.id, label: missedWin.label, progress: 0, status: 'miss' };
            this.chasePromptResultTimer = 0.85;
            this.chaseFatalMistake = true;
            this.chaseStumbleShake = 0.34;
            this.audio.playLockerKnock(1.0);
          } else {
            this.chasePrompt = null;
          }
        }
      }

      // Apply camera chase kinematics + dynamic FOV + roll + impact shake
      const shakeAmt = this.settings.cameraShake
        ? ev.shake + this.chaseStumbleShake
        : (ev.shake + this.chaseStumbleShake) * 0.2;
      this.camera.position.set(
        ev.camPos.x + (Math.random() - 0.5) * shakeAmt,
        ev.camPos.y + (Math.random() - 0.5) * shakeAmt,
        ev.camPos.z,
      );
      this.camera.lookAt(ev.camTarget);
      this.camera.rotateZ(ev.camRoll);
      if (Math.abs(this.camera.fov - ev.camFov) > 0.1) {
        this.camera.fov = ev.camFov;
        this.camera.updateProjectionMatrix();
      }

      this.flashlight.intensity = ev.flashlightIntensity;
      this.flashlightBounce.intensity = ev.flashlightIntensity > 5 ? 2.6 : 0.04;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = true;
      this.playerBody.handGroup.position.set(ev.handBobX, ev.handBobY, 0);
      this.playerBody.handGroup.rotation.set(0, 0, ev.handTiltZ);

      // Update Denis full-body Poppy-Playtime chase animation
      this.denis.root.visible = ev.denisVisible;
      this.denis.root.position.set(
        ev.denisPos.x,
        ev.denisPos.y,
        this.chaseTime >= 3.8 && this.chaseTime < 26.8
          ? Math.min(ev.camPos.z - 1.4, ev.denisPos.z + this.chaseDenisOffset)
          : ev.denisPos.z,
      );
      this.denis.root.rotation.y = ev.denisYaw;
      this.denis.updateAnimation(
        this.simTime * 1.15,
        ev.denisSpeed,
        true,
        true,
        ev.denisLunge,
        undefined,
        false,
        ev.denisMode,
      );

      // Update tunnel doors, strobe lights, steam plumes & sparks
      this.chaseRig.shutterPanel.position.y = ev.shutterY;
      this.chaseRig.exitDoorPanel.position.y = ev.exitDoorY;
      this.chaseRig.exitBeaconMat.emissive.setHex(ev.exitBeaconRed ? 0xe62d22 : 0x4ae88c);
      for (let i = 0; i < this.chaseRig.strobeMats.length; i++) {
        const isLast = i === this.chaseRig.strobeMats.length - 1;
        if (!isLast) {
          const wave = 0.5 + 0.5 * Math.sin(this.chaseTime * 10.6 - i * 0.95);
          this.chaseRig.strobeMats[i].emissiveIntensity = 0.85 + wave * 2.2;
          if (this.chaseRig.strobeLights[i]) {
            this.chaseRig.strobeLights[i].intensity = 6 + wave * 18;
          }
        }
      }
      for (const sp of this.chaseRig.steamPlumes) {
        sp.mesh.position.x = sp.side * (0.4 + Math.sin(this.simTime * 2.2 + sp.phase) * 0.55);
        sp.mesh.rotation.z = Math.sin(this.simTime * 0.9 + sp.phase) * 0.12;
      }
      for (const cb of this.chaseRig.hangingCables) {
        cb.mesh.rotation.z = Math.sin(this.simTime * 3.1 + cb.phase) * 0.14;
        cb.mesh.rotation.x = Math.cos(this.simTime * 2.4 + cb.phase) * 0.08;
      }
      const spPos = this.chaseRig.sparkPos;
      const spVel = this.chaseRig.sparkVel;
      const spLife = this.chaseRig.sparkLife;
      let spDirty = false;
      for (let i = 0; i < spLife.length; i++) {
        if (spLife[i] > 0) {
          spLife[i] -= dt;
          spVel[i * 3 + 1] -= 11.5 * dt;
          spPos[i * 3] += spVel[i * 3] * dt;
          spPos[i * 3 + 1] = Math.max(0.04, spPos[i * 3 + 1] + spVel[i * 3 + 1] * dt);
          spPos[i * 3 + 2] += spVel[i * 3 + 2] * dt;
          spDirty = true;
        } else if (spPos[i * 3 + 1] > -5) {
          spPos[i * 3 + 1] = -20;
          spDirty = true;
        }
      }
      if (spDirty) {
        (this.chaseRig.sparkParticles.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      }

      // One-shot chase audio & spark cues
      const fire = (key: string, cond: boolean | undefined, fn: () => void) => {
        if (cond && !this.chaseCuesFired.has(key)) {
          this.chaseCuesFired.add(key);
          fn();
        }
      };
      fire('ventRattle', ev.cues.ventRattle, () => {
        this.audio.playGrateClank(true);
        this.audio.playDistantBang(0.75);
      });
      fire('drop', ev.cues.drop, () => {
        this.audio.playVentDrop(1.0);
        this.audio.playGrateClank(true);
        this.triggerChaseSparks(0, 0.4, 12, 48);
      });
      fire('roar', ev.cues.roar, () => {
        this.audio.playTransformRoar();
      });
      fire('shutter', ev.cues.shutterStart, () => {
        this.audio.playBlastDoorOpen();
        this.audio.playSteamRelease();
      });
      fire('shutterScrape', ev.cues.shutterScrape, () => {
        this.audio.playSparkBurst(0.9);
        this.triggerChaseSparks(0, 1.35, 56, 36);
      });
      fire('swipe', ev.cues.swipe, () => {
        this.audio.playJumpscareSlap(true);
        this.audio.playSparkBurst(0.95);
        this.triggerChaseSparks(0, 1.4, ev.camPos.z - 2.2, 42);
      });
      fire('alarm', ev.cues.alarm, () => {
        this.audio.playBlastDoorOpen();
        this.audio.playDistantBang(0.95);
      });
      fire('slam', ev.cues.doorSlam, () => {
        this.audio.playDoorSlam();
        this.audio.playSparkBurst(1.0);
        this.triggerChaseSparks(0, 1.0, 122, 52);
      });
      fire('impact', ev.cues.denisImpact, () => {
        this.audio.playLockerKnock(1.0);
        this.audio.playTransformRoar();
        this.triggerChaseSparks(0, 1.6, 121.6, 44);
      });
      fire('scrape', ev.cues.clawScrape, () => {
        this.audio.playLockerKnock(0.9);
        this.audio.playSparkBurst(0.8);
      });
      fire('secondSlam', ev.cues.secondSlam, () => {
        this.audio.playDoorSlam();
        this.audio.playSparkBurst(0.9);
        this.triggerChaseSparks(0, 1.75, 121.8, 36);
      });

      if (ev.cues.playerRunning) {
        this.chaseStepTimer -= dt;
        if (this.chaseStepTimer <= 0) {
          this.chaseStepTimer = ev.cues.stepInterval;
          this.audio.playGrateClank(false);
          this.audio.playFootstep(true, 0.78, true);
        }
      }
      this.chaseHeartTimer -= dt;
      if (this.chaseHeartTimer <= 0) {
        this.chaseHeartTimer = ev.heartInterval;
        this.audio.playHeartbeatPulse(0.95);
      }

      this.denisDanger = 0.95;
      this.audio.updateAmbience(this.simTime, 1.0, true, false);
      if (this.chaseTime >= CHASE_DURATION) {
        this.finishChaseSequence();
      }
    } else if (this.phase === 'boss_kill') {
      this.bossKillTime += dt;
      const t = this.bossKillTime;

      this.flashlight.intensity = 0;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;

      const res = evaluateBossKillCutscene(
        t,
        this.map,
        this.camera,
        this.denis.root,
        (time, speed, chasing, enraged, lunge) =>
          this.denis.updateAnimation(time, speed, chasing, enraged, lunge),
      );
      this.lastBossFrame = res.frame;
      this.factory.pressRam.position.y = res.ramY;
      this.factory.pressArcGroup.visible = res.arcVisible;
      if (res.arcVisible) this.factory.pressArcGroup.rotation.y += dt * 15;
      this.factory.pressLight.intensity = res.lightIntensity;
      if (res.impactNow && !this.bossKillSlamPlayed) {
        this.bossKillSlamPlayed = true;
        this.denis.setDefeated(true);
        // Reveal massive permanent blood pool, radial concrete splatters, column streaks, chunks & blood-coated ram!
        this.factory.pressGoreGroup.visible = true;
        this.factory.pressRamBloodMat.color.setHex(0x6e080c);
        this.factory.pressRamBloodMat.roughness = 0.16;
        // Fire 180-particle radial arterial blood burst out from beneath the crushed ram!
        const pos = this.factory.pressBloodBurstPos;
        const vel = this.factory.pressBloodBurstVel;
        for (let i = 0; i < pos.length; i += 3) {
          const ang = Math.random() * Math.PI * 2;
          const speed = 4.2 + Math.random() * 10.5;
          const rad0 = 0.7 + Math.random() * 1.1;
          pos[i] = Math.cos(ang) * rad0;
          pos[i + 1] = 0.25 + Math.random() * 0.65;
          pos[i + 2] = Math.sin(ang) * rad0;
          vel[i] = Math.cos(ang) * speed;
          vel[i + 1] = 2.6 + Math.random() * 6.4;
          vel[i + 2] = Math.sin(ang) * speed;
        }
        const bAttr = this.factory.pressBloodBurst.geometry.getAttribute('position') as THREE.BufferAttribute;
        bAttr.needsUpdate = true;
        this.factory.pressBloodBurst.visible = true;
        this.pressBloodBurstActive = true;
        this.pressBloodBurstAge = 0;
        this.bossKillBloodFlash = 1.0;
        this.factory.pressLight.color.setHex(0xff2820);
        this.factory.pressWorkLight.color.setHex(0xff4a38);
        this.factory.pressWorkLight.intensity = 10.5;
        this.map.setBlastDoorOpen('door_descent', true);
        this.factory.blastDoorRigs.forEach((d) => {
          if (d.id === 'door_descent') d.beaconMat.emissive.setHex(0x52eb94);
        });
        this.audio.playDoorSlam();
        this.audio.playTransformRoar();
        this.audio.playBlastDoorOpen();
        this.camShake = 0.6;
      }
      this.updateWorldEffects(dt);
      if (t >= this.bossKillDuration) {
        this.finishBossKillCutscene();
      }
    } else if (this.phase === 'playing' && !this.activeNote && !this.mapExpanded) {
      if (!this.devMode) {
        this.elapsedSeconds += dt;
      }
      this.radarSweepAngle = (this.radarSweepAngle + dt * 1.65) % (Math.PI * 2);
      if (!this.cctvActive) {
        this.updatePlayer(dt);
      } else {
        this.cctvScareTimer = Math.max(0, this.cctvScareTimer - dt);
        const camDef = this.factory.cctvCameras[this.cctvCameraIndex];
        if (camDef && !this.devMode && !this.denisKilled && this.denisState !== 'vent') {
          const dx = this.denisX - camDef.x;
          const dz = this.denisZ - camDef.z;
          const dist = Math.hypot(dx, dz);
          const fwdX = Math.sin(camDef.rotY);
          const fwdZ = Math.cos(camDef.rotY);
          const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
          const visible =
            dist < 28 &&
            dot > 0.36 &&
            this.map.hasLineOfSight(camDef.x, camDef.z, this.denisX, this.denisZ);
          this.cctvDenisVisible = visible;
          // Rare lens-stare scare if Denis gets close and faces this camera
          if (visible && dist < 13.5 && !this.cctvScaredCamIds.has(camDef.id)) {
            const dToCamX = -dx / dist;
            const dToCamZ = -dz / dist;
            const denisFacingCam = dToCamX * Math.sin(this.denisYaw) + dToCamZ * Math.cos(this.denisYaw);
            if (denisFacingCam > 0.25) {
              this.cctvScaredCamIds.add(camDef.id);
              this.cctvScareTimer = 0.9;
              this.audio.playSparkBurst(0.88);
              this.audio.playLockerKnock(0.72);
            }
          }
        } else {
          this.cctvDenisVisible = false;
        }
      }
      if (!this.devMode) {
        this.updateDenis(dt);
      } else {
        this.denis.root.visible = false;
        this.denisDanger = 0;
      }
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, this.devMode ? 0 : this.denisDanger, this.powerRestored, !this.devMode);
      // Handheld radar removed: no phantom radar ping beeps or acoustic leaks to Denis.

      // Random industrial horror ambient events & Soviet PA announcements (disabled in Dev mode!)
      if (!this.devMode) {
        this.ambientScareTimer -= dt;
        if (this.ambientScareTimer <= 0 && this.denisState !== 'hunt' && !this.audio.isVoicePlaying()) {
          this.ambientScareTimer = 20 + Math.random() * 16;
          const roll = Math.random();
          if (roll < 0.28) {
            this.audio.playDistantBang(0.65 + Math.random() * 0.25);
            this.camShake = Math.max(this.camShake, 0.032);
          } else if (roll < 0.54) {
            this.audio.playCraneCreak();
          } else if (roll < 0.78) {
            this.audio.playShaftThump();
            this.camShake = Math.max(this.camShake, 0.04);
          } else {
            const announcements = [
              '«Внимание смены №13... В секторе Б зафиксировано падение давления.»',
              '«Напоминание ОТ и ТБ: вход в Шахту −2 после 03:00 строго запрещён.»',
              '«Бригадиру Денчику... Вернитесь на пост охраны. Повторяю: вернитесь...»',
            ];
            this.audio.playPaAnnouncement();
            this.showSubtitle('Завод', announcements[Math.floor(Math.random() * announcements.length)]);
          }
        }
      }

      // 1) Denis sector power sabotage: occasionally kills fluorescent tubes around him!
      const denisDist = Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
      if (this.blackoutTimer > 0) this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
      this.blackoutCooldown = Math.max(0, this.blackoutCooldown - dt);
      if (
        !this.devMode &&
        !this.denisKilled &&
        !(this.puzzleEntered && !this.eastUnlocked) &&
        this.blackoutTimer <= 0 &&
        this.blackoutCooldown <= 0 &&
        (this.denisState === 'search' || this.denisState === 'patrol') &&
        denisDist < 34
      ) {
        this.blackoutTimer = 12.5;
        this.blackoutCooldown = 46 + Math.random() * 18;
        this.blackoutOriginX = this.denisX;
        this.blackoutOriginZ = this.denisZ;
        this.audio.playPowerCut();
        this.camShake = Math.max(this.camShake, 0.06);
      }

      // 2) Random exploding ceiling fluorescent bulb near player
      if (!this.devMode) {
        this.bulbPopTimer -= dt;
        if (this.bulbPopTimer <= 0) {
          this.bulbPopTimer = 22 + Math.random() * 18;
          const candidate = this.factory.animatedLights.find((l) => {
            if (l.kind !== 'fluorescent') return false;
            if ((this.deadBulbs.get(l) ?? 0) > this.simTime) return false;
            const d = Math.hypot(l.x - this.playerX, l.z - this.playerZ);
            return d > 3.5 && d < 15.0;
          });
          if (candidate) {
            this.deadBulbs.set(candidate, this.simTime + 28);
            this.flashSparkPos.set(candidate.x, candidate.y - 0.3, candidate.z);
            this.flashSparkIntensity = 42;
            this.flashSparkTimer = 0.28;
            this.audio.playBulbPop();
            this.camShake = Math.max(this.camShake, 0.048);
          }
        }
      }

      // 3) Cold-air breath puffs & subtle panic heartbeat/breathing audio
      const stress = Math.max(
        this.stamina < 38 ? (38 - this.stamina) / 38 : 0,
        this.denisDanger > 0.42 ? (this.denisDanger - 0.42) / 0.58 : 0,
      );
      if (this.breathPuffSprite && this.breathPuffMat) {
        this.breathPuffTimer -= dt * (1 + stress * 1.4);
        if (this.breathPuffTimer <= 0 && !this.holdingBreath) {
          this.breathPuffTimer = this.hidingLocker ? 2.4 : 3.2;
          this.breathPuffPhase = 1.0;
          if (this.settings.heartbeatEnabled && (stress > 0.2 || this.hidingLocker)) {
            this.audio.playBreathPuff(stress > 0.55);
          }
        }
        if (this.breathPuffPhase > 0) {
          this.breathPuffPhase = Math.max(0, this.breathPuffPhase - dt * 0.9);
          const p = 1 - this.breathPuffPhase;
          this.breathPuffSprite.position.set(0.02 * p, -0.3 + p * 0.2, -0.66 - p * 0.35);
          this.breathPuffSprite.scale.set(0.32 + p * 0.48, 0.22 + p * 0.32, 1);
          this.breathPuffMat.opacity = Math.sin(p * Math.PI) * (this.hidingLocker ? 0.22 : 0.14 + stress * 0.12);
        } else {
          this.breathPuffMat.opacity = 0;
        }
      }
      if (this.settings.heartbeatEnabled && stress > 0.25) {
        this.heartbeatTimer -= dt;
        if (this.heartbeatTimer <= 0) {
          this.heartbeatTimer = THREE.MathUtils.lerp(1.05, 0.48, Math.min(1, stress));
          this.audio.playHeartbeatPulse(0.4 + stress * 0.55);
        }
      }
    } else if (this.phase === 'descent_cutscene') {
      this.descentTime += dt;
      if (this.activeEndingId === 'gate_escape') {
        const res = evaluateGateEscapeCutscene(this.descentTime, this.map, this.camera);
        this.lastDescentFrame = res.frame;
        this.flashlight.intensity = res.flashlightIntensity;
        if (!this.descentThumpPlayed && this.descentTime >= 2.2) {
          this.descentThumpPlayed = true;
          this.audio.playBreathPuff(false);
        }
      } else if (this.activeEndingId === 'overload_heroic') {
        const res = evaluateOverloadCutscene(this.descentTime, this.map, this.camera);
        this.lastDescentFrame = res.frame;
        this.flashlight.intensity = res.flashlightIntensity;
        this.factory.pressLight.intensity = 10 + res.pulse * 24;
        this.hemiLight.intensity = 0.25 + res.pulse * 0.55;
        if (!this.descentThumpPlayed && this.descentTime >= 1.85) {
          this.descentThumpPlayed = true;
          this.audio.playElectroExecution();
        }
      } else {
        const isSecret = this.activeEndingId === 'secret_sector0';
        const res = evaluateDescentCutscene(this.descentTime, this.map, this.camera, isSecret);
        this.lastDescentFrame = res.frame;
        this.flashlight.intensity = res.flashlightIntensity;
        if (!this.descentThumpPlayed && this.descentTime >= 1.55) {
          this.descentThumpPlayed = true;
          this.audio.playShaftThump();
        }
      }
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      if (this.descentTime >= this.descentDuration) {
        this.lastDescentFrame = null;
        this.camera.fov = this.settings.fov;
        this.camera.updateProjectionMatrix();
        this.triggerEscaped(this.activeEndingId);
      }
    } else if (this.phase === 'jumpscare') {
      // 4-phase visceral jumpscare:
      // 1) 0.00..0.16s: brutal whip-snap grab straight into Denis's eyes
      // 2) 0.16..1.24s: screaming face lunge + left-arm windup telegraph (0.92..1.24s)
      // 3) 1.24..1.42s: Denis hurls his chained left hand straight across the camera lens (SLAP at 1.38s!)
      // 4) 1.38..2.42s: camera knocked violently sideways, cracks, spins & bounces on the wet concrete floor!
      this.jumpscareTime += dt;
      const t = this.jumpscareTime;
      const p = Math.min(1, t / this.jumpscareDuration);
      const isM = this.denisForm === 'monster';
      const SLAP_TIME = 1.38;
      const THUD_TIME = 1.98;

      if (!this.jumpscareSlapPlayed && t >= SLAP_TIME) {
        this.jumpscareSlapPlayed = true;
        this.jumpscareSlap = 0.85;
        this.jumpscareFlash = 0.85;
        this.audio.playJumpscareSlap(isM);
        if (this.settings.vibrationEnabled) {
          try {
            navigator.vibrate?.([220, 30, 290]);
          } catch {
            // ignore
          }
        }
      }
      if (!this.jumpscareThudPlayed && t >= THUD_TIME) {
        this.jumpscareThudPlayed = true;
        this.audio.playJumpscareFloorThud();
        if (this.settings.vibrationEnabled) {
          try {
            navigator.vibrate?.([115]);
          } catch {
            // ignore
          }
        }
      }

      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime * 1.9, 0, true, true, 1.0, t);
      this.denis.root.updateMatrixWorld(true);
      this.denis.head.getWorldPosition(_headWorldPos);

      // Camera right vector (facing Denis along -jumpscareCamDir -> right = (dirZ, 0, -dirX))
      const camRightX = this.jumpscareCamDirZ;
      const camRightZ = -this.jumpscareCamDirX;

      const snapK = Math.min(1, t / 0.16);
      const snapEase = 1 - Math.pow(1 - snapK, 3);
      const windupPull =
        t > 0.92 && t < SLAP_TIME
          ? Math.sin(Math.min(1, (t - 0.92) / (SLAP_TIME - 0.92)) * Math.PI * 0.5) * 0.14
          : 0;

      // After Denis's left hand sweeps left->right across lens, camera gets WHIPPED hard to the RIGHT!
      const postSlap = t > SLAP_TIME ? t - SLAP_TIME : 0;
      const whipK = Math.min(1, postSlap / 0.36);
      const whipEase = 1 - Math.pow(1 - whipK, 3);
      const fallK = Math.min(1, postSlap / 0.62);
      // Gravity drop onto concrete floor with realistic crisp floor bounce around 1.98s
      const bounce =
        t > THUD_TIME
          ? Math.sin(Math.min(1, (t - THUD_TIME) / 0.28) * Math.PI) *
            0.16 *
            Math.max(0, 1 - (t - THUD_TIME) / 0.44)
          : 0;
      const fallEase = Math.min(1, fallK * fallK);

      const baseDist = THREE.MathUtils.lerp(
        isM ? 2.4 : 1.92,
        isM ? 1.12 : 0.88,
        snapEase,
      );
      const pulseZoom = t > 0.16 && t < 1.05 ? Math.sin((t - 0.16) * 26) * 0.042 : 0;
      const dist = Math.max(
        0.74,
        baseDist + pulseZoom + windupPull + whipEase * 0.46 + fallEase * 0.25,
      );

      // Decay slap shock intensity rapidly after peak hit (keeps hairline cracks visible, toned down ~15%)
      this.jumpscareSlap =
        t >= SLAP_TIME ? Math.max(0.068, Math.exp(-postSlap * 3.1) * 0.85) : 0;

      const shakeAmp =
        t < 0.16
          ? 0.094
          : t >= SLAP_TIME && postSlap < 0.22
          ? 0.136 * (1 - postSlap / 0.22)
          : t < SLAP_TIME
          ? 0.031 + (1 - p) * 0.025
          : 0.021 * (1 - Math.min(1, postSlap / 0.9));
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp * 0.9;

      // Lateral knock to viewer's RIGHT when slapped by Denis's left hand!
      const sideKnock = whipEase * 0.62;
      const camHeightDrop = Math.max(0, fallEase * 1.12 - Math.max(0, bounce));
      const camY = Math.max(0.24, _headWorldPos.y + (isM ? -0.02 : -0.01) - camHeightDrop + sy);

      this.camera.position.set(
        _headWorldPos.x + this.jumpscareCamDirX * dist + camRightX * sideKnock + sx,
        camY,
        _headWorldPos.z + this.jumpscareCamDirZ * dist + camRightZ * sideKnock,
      );

      // Look direction violently whipped right & then tilted crookedly up toward Denis from the floor
      const lookRight = whipEase * 0.92;
      const lookY =
        _headWorldPos.y +
        (isM ? -0.04 : 0.0) +
        sy * 0.25 -
        (postSlap < 0.35 ? whipEase * 0.24 : 0.24 - Math.min(1, (postSlap - 0.35) / 0.55) * 0.32);
      this.camera.lookAt(
        _headWorldPos.x + camRightX * lookRight + sx * 0.25,
        lookY,
        _headWorldPos.z + camRightZ * lookRight,
      );

      const roll =
        (1 - snapEase) * 0.18 +
        Math.sin(t * 36) * 0.068 * (t < SLAP_TIME ? 1 : 0.25) -
        whipEase * 0.88 +
        Math.max(0, bounce) * 0.45;
      this.camera.rotateZ(roll);

      const targetFov =
        t < 0.16
          ? THREE.MathUtils.lerp(88, isM ? 49 : 45, snapEase)
          : t < SLAP_TIME
          ? (isM ? 49 : 45) + Math.sin(t * 28) * 2.8 + windupPull * 18
          : THREE.MathUtils.lerp(isM ? 49 : 45, 92, whipEase) - fallEase * 12;
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();

      // Dramatic horror portrait strobe + brutal white-red flash right on slap!
      const flutter = 0.82 + Math.sin(t * 40) * 0.18;
      const grabImpact = t < 0.065;
      const slapImpact = t >= SLAP_TIME && postSlap < 0.09;
      this.jumpscareFlash = slapImpact
        ? 0.85
        : grabImpact
        ? 0.66
        : t < SLAP_TIME
        ? 0.19 + Math.sin(t * 34) * 0.09
        : Math.max(0, 0.29 * Math.exp(-postSlap * 4.2));

      this.jumpscareLight.position.set(0.32, 0.26, 0.18);
      this.jumpscareLight.color.setHex(slapImpact ? 0xffffff : 0xfff0dc);
      this.jumpscareLight.intensity =
        (slapImpact ? 20.4 : grabImpact ? 16.2 : 10.6 * flutter) * (1 - fallEase * 0.52);
      this.jumpscareRimLight.color.setHex(isM ? 0xff280c : 0xff461a);
      this.jumpscareRimLight.intensity =
        (slapImpact ? 11.0 : isM ? 7.8 : 5.8) * flutter * (1 - fallEase * 0.45);

      this.flashlight.intensity = 0;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, 1, this.powerRestored, false);

      if (t >= this.jumpscareDuration) {
        this.finishJumpscare();
      }
    } else if (this.phase === 'caught') {
      // Lingering dark ominous head-tracked close-up behind the death screen
      const isM = this.denisForm === 'monster';
      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime, 0, true, true, 0.45);
      this.denis.root.updateMatrixWorld(true);
      this.denis.head.getWorldPosition(_headWorldPos);

      const dist = isM ? 2.05 : 1.52;
      this.camera.position.set(
        _headWorldPos.x + this.jumpscareCamDirX * dist + (Math.random() - 0.5) * 0.02,
        _headWorldPos.y - 0.04 + (Math.random() - 0.5) * 0.02,
        _headWorldPos.z + this.jumpscareCamDirZ * dist,
      );
      this.camera.lookAt(_headWorldPos.x, _headWorldPos.y - 0.02, _headWorldPos.z);
      this.jumpscareLight.color.setHex(0xffe0c4);
      this.jumpscareLight.intensity = 5.4;
      this.jumpscareRimLight.color.setHex(0xff3e20);
      this.jumpscareRimLight.intensity = 3.2;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, 0.75, this.powerRestored, false);
    } else {
      this.jumpscareLight.intensity = 0;
      this.jumpscareRimLight.intensity = 0;
      this.playerBody.root.visible = this.phase === 'paused' && !this.hidingLocker;
      this.playerBody.handGroup.visible = this.phase === 'paused' && !this.hidingLocker;
      this.updateWorldEffects(dt * 0.35);
      this.audio.updateAmbience(this.simTime, 0, this.powerRestored, false, false);
    }

    // Drive jumpscare/caught portrait lighting by reusing camera flashlightBounce + sparkPoolLight
    // (saves 2 permanent PointLights from every PBR shader across the entire game!)
    if (this.phase === 'jumpscare' || this.phase === 'caught') {
      this.flashlightBounce.color.copy(this.jumpscareLight.color);
      this.flashlightBounce.intensity = this.jumpscareLight.intensity;
      this.flashlightBounce.distance = 6.2;
      this.camera.getWorldPosition(_headWorldPos);
      _vecRight.set(-0.46, -0.08, -0.18).applyQuaternion(this.camera.quaternion).add(_headWorldPos);
      this.sparkPoolLight.position.copy(_vecRight);
      this.sparkPoolLight.color.copy(this.jumpscareRimLight.color);
      this.sparkPoolLight.intensity = this.jumpscareRimLight.intensity;
    } else if (this.flashlightBounce.distance !== 12.0) {
      this.flashlightBounce.color.setHex(0xffe8c6);
      this.flashlightBounce.distance = 12.0;
      this.sparkPoolLight.color.setHex(0xffb552);
    }

    // Smooth automatic dynamic resolution scaling during active gameplay/cutscenes
    this.applyDynamicResolution(rawDt);

    // Toggle flashlight node visibility and throttle shadow map redraws (max ~15Hz during fast turns)
    const flashActive = this.flashlight.intensity > 0.01;
    this.flashlight.visible = flashActive;
    if (this.renderer.shadowMap.enabled) {
      const isHighQ = this.settings.quality === 'high';
      const moveThreshSq = isHighQ ? 0.04 : 0.10;
      const angleThresh = isHighQ ? 0.026 : 0.055;
      const denisThreshSq = isHighQ ? 0.16 : 0.30;
      const minRedrawSec = isHighQ ? 0.028 : 0.055;
      this.shadowRedrawAccum += dt;
      const camMoved =
        (this.camera.position.x - this.lastShadowX) ** 2 +
          (this.camera.position.z - this.lastShadowZ) ** 2 >
          moveThreshSq ||
        Math.abs(this.yaw - this.lastShadowYaw) > angleThresh ||
        Math.abs(this.pitch - this.lastShadowPitch) > angleThresh;
      const denisMoved =
        !this.denisKilled &&
        (this.denisX - this.lastShadowDenisX) ** 2 +
          (this.denisZ - this.lastShadowDenisZ) ** 2 >
          denisThreshSq;
      if (
        this.lastShadowPhase !== this.phase ||
        (flashActive && (camMoved || denisMoved) && this.shadowRedrawAccum >= minRedrawSec)
      ) {
        this.shadowRedrawAccum = 0;
        this.lastShadowPhase = this.phase;
        this.lastShadowX = this.camera.position.x;
        this.lastShadowZ = this.camera.position.z;
        this.lastShadowYaw = this.yaw;
        this.lastShadowPitch = this.pitch;
        this.lastShadowDenisX = this.denisX;
        this.lastShadowDenisZ = this.denisZ;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    // Sync volumetric flashlight dust shaft cone with actual flashlight intensity (cutscenes, flicker, EMI!)
    const beamRatio = THREE.MathUtils.clamp(this.flashlight.intensity / 175, 0, 1.35);
    this.flashlightBeamCone.visible = beamRatio > 0.01;
    if (this.flashlightBeamCone.visible) {
      this.flashlightBeamMat.uniforms.uOpacity.value = 0.068 * beamRatio;
      this.flashlightBeamMat.uniforms.uTime.value = this.simTime;
    }

    // Keep style fog density synchronized cleanly during active gameplay & menu
    if (
      this.scene.fog instanceof THREE.FogExp2 &&
      this.phase !== 'transform' &&
      this.phase !== 'chase' &&
      this.phase !== 'prologue' &&
      this.phase !== 'prologue_cutscene' &&
      this.phase !== 'elevator_drop_cutscene'
    ) {
      const inPlayableChase = this.powerRestored && !this.puzzleEntered && this.chaseDone;
      const inLongTunnel =
        this.camera.position.x >= CHASE_START_X - 10 &&
        this.camera.position.x <= CHASE_DOOR_X + 6 &&
        Math.abs(this.camera.position.z - CHASE_CENTER_Z) < 16;
      const targetFog =
        this.devMode && this.devFullbright
          ? 0.0022
          : inPlayableChase && inLongTunnel
          ? 0.0145
          : inPlayableChase
          ? 0.022
          : inLongTunnel
          ? 0.0155
          : this.settings.visualStyle === 'retro_ps1'
          ? 0.025
          : this.settings.visualStyle === 'bodycam'
          ? 0.024
          : this.powerRestored || this.eastUnlocked
          ? 0.022
          : 0.023;
      if (Math.abs(this.scene.fog.density - targetFog) > 0.0005) {
        this.scene.fog.density = targetFog;
      }
    }

    // Decide whether EffectComposer is needed this frame (bypass on touch gameplay to save TBDR FBO resolve cost)
    const styleMode = this.getStyleModeNumber();
    const hasPostFx =
      styleMode > 0.5 ||
      this.shouldEnableBloom() ||
      this.settings.fisheye ||
      this.settings.filmGrain >= 0.01 ||
      this.settings.vignette >= 0.01;
    const useComposer =
      !this.isSoftwareGl &&
      Boolean(this.composer) &&
      !this.isTouchHardware &&
      (this.settings.quality !== 'low' || styleMode > 0.5) &&
      hasPostFx;

    // Update post shader uniforms only when composer will run
    if (useComposer && this.postPass) {
      this.postPass.uniforms.uTime.value = this.simTime;
      this.postPass.uniforms.uDanger.value =
        this.phase === 'jumpscare' || this.phase === 'caught' ? 1.0 : this.denisDanger;
      this.postPass.uniforms.uSlap.value =
        this.phase === 'jumpscare' ? this.jumpscareSlap : this.bossKillBloodFlash * 0.85;
      this.postPass.uniforms.uFlash.value =
        this.phase === 'jumpscare' ? this.jumpscareFlash : this.bossKillBloodFlash * 0.55;
      this.postPass.uniforms.uPowerOn.value = this.powerRestored ? 1.0 : 0.0;
      this.postPass.uniforms.uGrain.value = THREE.MathUtils.clamp(this.settings.filmGrain ?? 0, 0, 1);
      this.postPass.uniforms.uVignette.value = THREE.MathUtils.clamp(this.settings.vignette ?? 0.45, 0, 1);
      this.postPass.uniforms.uFisheye.value = this.settings.fisheye ? 1.0 : 0.0;
      this.postPass.uniforms.uStyleMode.value = styleMode;
    }

    // Render frame (live CCTV console reuses main WebGLRenderer directly — zero extra FBO cost during play!)
    if (this.cctvActive && this.phase === 'playing') {
      const camDef = this.factory.cctvCameras[this.cctvCameraIndex];
      if (camDef) {
        const aspect = this.camera.aspect || 16 / 9;
        if (Math.abs(this.cctvCam.aspect - aspect) > 0.01) {
          this.cctvCam.aspect = aspect;
          this.cctvCam.updateProjectionMatrix();
        }
        const jx = this.cctvScareTimer > 0 ? (Math.random() - 0.5) * 0.14 : 0;
        const jy = this.cctvScareTimer > 0 ? (Math.random() - 0.5) * 0.1 : 0;
        this.cctvCam.position.set(camDef.x + jx, camDef.y + jy, camDef.z);
        this.cctvCam.rotation.order = 'YXZ';
        this.cctvCam.rotation.set(
          -(camDef.pitch ?? 0.28) + Math.sin(this.simTime * 0.22) * 0.025,
          camDef.rotY + Math.PI + Math.sin(this.simTime * 0.31) * 0.18,
          0,
        );
        this.playerBody.root.visible = false;
        this.playerBody.handGroup.visible = false;
        const prevHemi = this.hemiLight.intensity;
        const prevHemiColor = this.hemiLight.color.getHex();
        const fogObj = this.scene.fog instanceof THREE.FogExp2 ? this.scene.fog : null;
        const prevFogDensity = fogObj ? fogObj.density : 0.023;
        // Temporary IR night-vision gain for legible CCTV feeds (restored immediately after render)
        this.hemiLight.intensity = Math.max(prevHemi, 0.78);
        this.hemiLight.color.setHex(0x88cfa0);
        if (fogObj) fogObj.density = Math.min(prevFogDensity, 0.015);
        this.cullFactoryProps(camDef.x, camDef.z);
        this.renderer.render(this.scene, this.cctvCam);
        this.hemiLight.intensity = prevHemi;
        this.hemiLight.color.setHex(prevHemiColor);
        if (fogObj) fogObj.density = prevFogDensity;
      }
    } else if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Emit HUD at ~10Hz (throttled during cutscene to cut React re-renders; crisp cadence during jumpscare)
    this.hudEmitAccum += dt;
    const emitInterval =
      this.phase === 'jumpscare'
        ? this.isTouchHardware ? 0.066 : 0.05
        : this.phase === 'prologue_cutscene' || this.phase === 'elevator_drop_cutscene'
        ? 0.14
        : 0.1;
    if (this.hudEmitAccum >= emitInterval) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    // Signal React splash curtain to cross-fade smoothly after 2 warm-up rendered frames
    if (!this.readyCalled) {
      this.warmupFrames += 1;
      if (this.warmupFrames >= 2) {
        this.readyCalled = true;
        this.onProgressCb?.(100, 'Готово к смене');
        this.onReadyCb?.();
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    this.clearPowerOnTimer();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.activeFenceSync) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.deleteSync === 'function') {
        gl.deleteSync(this.activeFenceSync);
      }
      this.activeFenceSync = null;
    }
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pointerdown', this.onFirstUserGesture);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.dispose();
    this.boltAssets?.dispose();
    this.boltSparkTex?.dispose();
    this.boltSparkPts?.geometry?.dispose();
    this.boltSparkMat?.dispose();
    this.ringGeo?.dispose();
    this.noiseRingTex?.dispose();
    for (const r of this.noiseRings) r.mat.dispose();
    this.noiseRings = [];
    for (const r of this.noiseRingPool) r.mat.dispose();
    this.noiseRingPool = [];
    for (const bp of this.bootprints) this.scene.remove(bp);
    this.bootprints = [];
    this.bootprintTex?.dispose();
    this.bootprintGeo?.dispose();
    this.bootprintMat?.dispose();
    this.breathPuffMat?.dispose();
    this.denis?.dispose();
    this.playerBody?.dispose();
    this.factory?.dispose();
    this.chaseRig?.dispose();
    this.prologueScene?.dispose();
    this.loadedModels?.dispose();
    this.mats?.dispose();
    this.industrialEnv?.dispose();
    this.flashlightCookieTex?.dispose();
    this.flashlightBeamCone?.geometry?.dispose();
    this.flashlightBeamMat?.dispose();
    this.bloomPass?.dispose?.();
    this.postPass?.dispose?.();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
