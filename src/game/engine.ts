import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { HorrorAudioEngine } from './audio';
import {
  BEST_TIME_STORAGE_KEY,
  CROUCH_SPEED,
  DENIS_CAUGHT_LINE,
  DENIS_HUNT_LINES,
  DENIS_INVESTIGATE_LINES,
  DENIS_PATROL_LINES,
  DENIS_POWER_ON_LINES,
  DENIS_SEARCH_LINES,
  FLASHLIGHT_DRAIN_PER_SEC,
  MONSTER_CAUGHT_LINE,
  MONSTER_HUNT_LINES,
  MONSTER_PATROL_LINES,
  NOTES_STORAGE_KEY,
  PLAYER_EYE_CROUCH,
  PLAYER_EYE_STAND,
  PLAYER_RADIUS,
  SANYA_SHOUT_LINES,
  SHOUT_COOLDOWN_SEC,
  SPRINT_SPEED,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_RECOVER_PER_SEC,
  WALK_SPEED,
} from './constants';
import {
  CUTSCENE_DURATION,
  TRANSFORM_DURATION,
  evaluateIntroCutscene,
  evaluateTransformCutscene,
} from './cutscene';
import { createDenisModel, type DenisRig } from './denisModel';
import { createPlayerBody, type PlayerBodyRig } from './playerBody';
import { buildFactoryScene, type BuiltFactory } from './factoryBuilder';
import { createFactoryMap, type FactoryMapData } from './factoryMap';
import { createFlashlightCookieTexture, createIndustrialEnvironment } from './industrialEnv';
import { createFactoryMaterials, type FactoryMaterialLibrary } from './materials';
import type {
  ActiveSubtitle,
  CutsceneFrame,
  DenisForm,
  DenisState,
  GameHudState,
  GamePhase,
  GameSettings,
  LockerDef,
  NoteDef,
  RadarBlip,
  WaypointMarker,
} from './types';

// Reusable scratch math objects (zero GC in render loop!)
const _vecForward = new THREE.Vector3();
const _vecRight = new THREE.Vector3();
const _vecMove = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _headWorldPos = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

const HorrorPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDanger: { value: 0 },
    uGrain: { value: 0.0 },
    uPowerOn: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSharp: { value: 0.0 },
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
    uniform float uGrain;
    uniform float uPowerOn;
    uniform vec2 uTexel;
    uniform float uSharp;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle optical edge chromatic aberration ONLY when danger spikes (clean glass look otherwise)
      float chroma = 0.0002 + uDanger * 0.0038;
      float r = texture2D(tDiffuse, vUv + centered * chroma * dist).r;
      vec3 cCenter = texture2D(tDiffuse, vUv).rgb;
      float b = texture2D(tDiffuse, vUv - centered * chroma * dist).b;
      vec3 col = vec3(r, cCenter.g, b);

      // Clean filmic S-curve matching Alien: Isolation contrast (zero sharpening halos or pixel snow)
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shoulder = col / (col + 0.88);
      col = mix(col, shoulder * 1.32, 0.22);
      vec3 sCurve = col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0));
      col = mix(col, sCurve, 0.16);

      // Signature Alien: Isolation split-toning: cool steel-teal shadows vs warm tungsten/amber highlights
      vec3 coldShadow = mix(vec3(0.72, 0.90, 1.08), vec3(0.88, 0.91, 0.94), uPowerOn);
      vec3 warmHigh = vec3(1.06, 0.97, 0.88);
      col *= mix(coldShadow, warmHigh, smoothstep(0.06, 0.56, lum));

      // Gentle optical vignette + crimson pulse when Denis stalks close
      float vig = smoothstep(1.04, 0.36, dist * (1.04 + uDanger * 0.18));
      col *= mix(0.46, 1.0, vig);
      col.r += smoothstep(0.36, 0.84, dist) * uDanger * (0.26 + 0.12 * sin(uTime * 11.0));

      // Zero TV-static grain (optional ultra-subtle film texture only if uGrain > 0)
      if (uGrain > 0.0) {
        col += (rand(vUv * 1200.0 + fract(uTime * 7.13)) - 0.5) * uGrain;
      }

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

  private map: FactoryMapData;
  private mats: FactoryMaterialLibrary;
  private factory: BuiltFactory;
  private denis: DenisRig;
  private playerBody: PlayerBodyRig;
  private audio = new HorrorAudioEngine();

  private flashlight: THREE.SpotLight;
  private flashlightBounce: THREE.PointLight;
  private hemiLight: THREE.HemisphereLight;
  private dynamicLights: THREE.PointLight[] = [];
  private sparkPoolLight: THREE.PointLight;
  private industrialEnv: { texture: THREE.Texture; dispose: () => void } | null = null;
  private flashlightCookieTex: THREE.CanvasTexture | null = null;
  private isTouchHardware = false;
  private lightSortAccum = 1.0;
  private sortedLightEntries: BuiltFactory['animatedLights'] = [];
  private warmupFrames = 0;
  private readyCalled = false;
  private onReadyCb?: () => void;

  // Game State
  private phase: GamePhase = 'menu';
  private simTime = 0;
  private elapsedSeconds = 0;
  private cutsceneTime = 0;
  private transformTime = 0;
  private transformTriggered = false;
  private trenchGroanPlayed = false;
  private trenchCollapsePlayed = false;
  private trenchImpactPlayed = false;
  private wakeGroanPlayed = false;
  private ladderClimbPlayed = false;
  private ladderClimbSecondPlayed = false;
  private introDenisVoicePlayed = false;
  private introVoiceStage: 0 | 1 | 2 = 0;
  private exhaustedGroanCooldown = 0;
  private lastCutsceneFrame: CutsceneFrame | null = null;
  private hudEmitAccum = 0;
  private radarSweepAngle = 0;
  private radarMode: 'radar' | 'map' = 'radar';
  private mapExpanded = false;
  private pointerLocked = false;
  private bestTimeSeconds: number | null = null;
  private readNoteIds = new Set<string>();
  private activeNote: NoteDef | null = null;

  // Player state
  private playerX = 0;
  private playerZ = 0;
  private playerEyeY = PLAYER_EYE_STAND;
  private yaw = 0;
  private pitch = 0;
  private stamina = 100;
  private battery = 100;
  private flashlightOn = true;
  private crouching = false;
  private sprinting = false;
  private hidingLocker: LockerDef | null = null;
  private holdingBreath = false;
  private breathLeft = 100;
  private footstepTimer = 0;
  private headBobPhase = 0;
  private noiseLevel = 0;
  private shoutCooldown = 0;
  private powerRestored = false;
  private gateOpenProgress = 0;
  private gateOpen = false;
  private fusesCollected = 0;
  private tapesPlayed = 0;
  private bolts = 3;
  private readonly boltsMax = 3;
  private boltRechargeTimer = 0;
  private camShake = 0;
  private monsterGrowlCooldown = 6.0;
  private activeBolts: Array<{
    mesh: THREE.Mesh;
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
  private boltGeo: THREE.CylinderGeometry;
  private boltMat: THREE.MeshStandardMaterial;
  private ringGeo: THREE.RingGeometry;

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
  private jumpscareTime = 0;
  private readonly jumpscareDuration = 1.85;
  private jumpscareFlash = 0;
  private jumpscareCamDirX = 0;
  private jumpscareCamDirZ = 1;
  private jumpscareLight: THREE.PointLight;
  private jumpscareRimLight: THREE.PointLight;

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
  private lastTickMs = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (state: GameHudState) => void,
    onReady?: () => void,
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

    // Load persisted best time & read notes
    try {
      const bt = localStorage.getItem(BEST_TIME_STORAGE_KEY);
      if (bt) this.bestTimeSeconds = Number(bt);
      const nr = localStorage.getItem(NOTES_STORAGE_KEY);
      if (nr) (JSON.parse(nr) as string[]).forEach((id) => this.readNoteIds.add(id));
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
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : this.getTargetPixelRatio());
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene + deep atmospheric Soviet night industrial fog (rich contrast without crushing midtones!)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04070c);
    this.scene.fog = new THREE.FogExp2(0x04070c, 0.024);

    // Custom moody night industrial PMREM map (makes steel, puddles & painted brick pop!)
    try {
      this.industrialEnv = createIndustrialEnvironment(this.renderer);
      this.scene.environment = this.industrialEnv.texture;
      this.scene.environmentIntensity = 0.38;
    } catch {
      // Safe fallback if PMREM fails on restricted WebGL drivers
    }

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.12, 190);
    this.scene.add(this.camera);

    // Moody cool steel-blue ambient vs faint warm furnace bounce
    this.hemiLight = new THREE.HemisphereLight(0x28435e, 0x18100b, 0.19);
    this.scene.add(this.hemiLight);

    const moonKey = new THREE.DirectionalLight(0x4a739c, 0.1);
    moonKey.position.set(45, 80, 35);
    this.scene.add(moonKey);

    // Fast dynamic light pool (5 lights on touch/mobile GPUs for smooth FPS, 8 on desktop!)
    const lightPoolCount = this.isTouchHardware ? 5 : 8;
    for (let i = 0; i < lightPoolCount; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 32, 1.8);
      this.scene.add(pl);
      this.dynamicLights.push(pl);
    }
    this.sparkPoolLight = new THREE.PointLight(0xffb552, 0, 12, 2);
    this.scene.add(this.sparkPoolLight);

    // Build factory map, PBR materials, 3D scene & Denis model
    this.map = createFactoryMap();
    this.mats = createFactoryMaterials(this.renderer);
    this.factory = buildFactoryScene(this.map, this.mats, this.isSoftwareGl);
    this.map.rebuildNavGrid();
    this.scene.add(this.factory.root);

    this.denis = createDenisModel(this.mats.contactShadowTex);
    this.scene.add(this.denis.root);

    // Visible first-person body of Саня (torso, belt, walking boots, swinging left arm + held flashlight)
    this.playerBody = createPlayerBody();
    this.scene.add(this.playerBody.root);
    this.camera.add(this.playerBody.handGroup);

    // Reusable steel bolt distraction geometry & sound-ring geometry
    this.boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 6);
    this.boltMat = new THREE.MeshStandardMaterial({
      color: 0xd8a84e,
      emissive: new THREE.Color(0x5a3e10),
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.3,
    });
    this.ringGeo = new THREE.RingGeometry(0.4, 0.56, 28);

    // Realistic high-output Soviet aluminum-reflector flashlight — warm tungsten beam pops PBR normal maps!
    this.flashlight = new THREE.SpotLight(0xffebd0, 195, 58, Math.PI / 3.85, 0.62, 1.32);
    this.flashlightCookieTex = createFlashlightCookieTexture();
    this.flashlight.map = this.flashlightCookieTex;
    this.flashlight.position.set(0.24, -0.22, -0.64);
    this.flashlight.target.position.set(0, -0.06, -10);
    if (!this.isSoftwareGl && this.settings.quality !== 'low') {
      this.flashlight.castShadow = true;
      const sm =
        this.settings.quality === 'high' && !this.isTouchHardware ? 1024 : 512;
      this.flashlight.shadow.mapSize.set(sm, sm);
      this.flashlight.shadow.camera.near = 0.28;
      this.flashlight.shadow.camera.far = 42;
      this.flashlight.shadow.bias = -0.00045;
      this.flashlight.shadow.normalBias = 0.025;
      this.flashlight.shadow.focus = 1;
    }
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    this.flashlightBounce = new THREE.PointLight(0xe6d3b8, 3.2, 8.2, 1.85);
    this.flashlightBounce.position.set(0, 0, -0.3);
    this.camera.add(this.flashlightBounce);

    // Dual-light crisp horror close-up framing (key + crimson rim fill) activated ONLY during jumpscare!
    this.jumpscareLight = new THREE.PointLight(0xfff0dc, 0, 5.8, 1.6);
    this.jumpscareLight.position.set(0.38, 0.28, 0.16);
    this.camera.add(this.jumpscareLight);

    this.jumpscareRimLight = new THREE.PointLight(0xff4c24, 0, 5.0, 1.7);
    this.jumpscareRimLight.position.set(-0.46, -0.08, -0.18);
    this.camera.add(this.jumpscareRimLight);

    // Post-processing pipeline (skipped on software WebGL for smooth responsiveness)
    if (!this.isSoftwareGl) {
      this.setupPostProcessing();
    }

    // Apply initial audio volume/voice
    this.audio.setVolume(this.settings.volume);
    this.audio.setVoiceEnabled(this.settings.voiceEnabled);

    // Initialize world positions
    this.resetWorldState();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore shader pre-warm issues
      }
    }

    this.emitHud();
    this.lastTickMs = performance.now();
    this.tick();
  }

  private getTargetPixelRatio(): number {
    const dpr = window.devicePixelRatio || 1;
    if (this.isTouchHardware) {
      if (this.settings.quality === 'low') return Math.min(0.8, dpr);
      if (this.settings.quality === 'medium') return Math.min(0.95, dpr);
      return Math.min(1.15, dpr);
    }
    if (this.settings.quality === 'low') return Math.min(1, dpr);
    if (this.settings.quality === 'medium') return Math.min(1.2, dpr);
    return Math.min(1.5, dpr);
  }

  private shouldEnableBloom(): boolean {
    if (this.isSoftwareGl || this.settings.quality === 'low') return false;
    if (this.isTouchHardware && this.settings.quality !== 'high') return false;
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

    // Half-resolution calibrated bloom (only real lights/furnace/CRT glow — never washes out faces!)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.45)), Math.max(1, Math.floor(h * 0.45))),
      this.settings.quality === 'medium' ? 0.15 : 0.18,
      0.36,
      0.92,
    );
    this.bloomPass.enabled = this.shouldEnableBloom();
    this.composer.addPass(this.bloomPass);

    this.postPass = new ShaderPass(HorrorPostShader);
    this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
    this.postPass.uniforms.uSharp.value = 0.0;
    this.postPass.uniforms.uGrain.value = 0.0;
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
    this.hidingLocker = null;
    this.holdingBreath = false;
    this.breathLeft = 100;
    this.noiseLevel = 0;
    this.shoutCooldown = 0;
    this.elapsedSeconds = 0;
    this.cutsceneTime = 0;
    this.transformTime = 0;
    this.transformTriggered = false;
    this.trenchGroanPlayed = false;
    this.trenchCollapsePlayed = false;
    this.trenchImpactPlayed = false;
    this.wakeGroanPlayed = false;
    this.ladderClimbPlayed = false;
    this.ladderClimbSecondPlayed = false;
    this.introDenisVoicePlayed = false;
    this.introVoiceStage = 0;
    this.exhaustedGroanCooldown = 0;
    this.audio.stopTapeVoice();
    this.audio.stopCharacterVoice();
    this.audio.setTapeDucked(false);
    this.lastCutsceneFrame = null;
    this.mapExpanded = false;
    this.powerRestored = false;
    this.gateOpenProgress = 0;
    this.gateOpen = false;
    this.fusesCollected = 0;
    this.tapesPlayed = 0;
    this.bolts = this.boltsMax;
    this.boltRechargeTimer = 0;
    this.camShake = 0;
    this.jumpscareTime = 0;
    this.jumpscareFlash = 0;
    this.jumpscareLight.intensity = 0;
    this.camera.fov = 72;
    this.camera.updateProjectionMatrix();
    this.monsterGrowlCooldown = 6.0;
    for (const b of this.activeBolts) this.scene.remove(b.mesh);
    this.activeBolts = [];
    for (const r of this.noiseRings) {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    }
    this.noiseRings = [];
    this.activeNote = null;
    this.subtitle = null;
    this.subtitleTimer = 0;
    this.scene.fog = new THREE.FogExp2(0x020508, 0.028);
    this.hemiLight.intensity = 0.13;
    this.hemiLight.color.setHex(0x1e344a);
    this.factory.setTrenchBreak(1.0);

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
    this.denisLineCooldown = 5.0;
    this.denisLunge = 0;
    this.denisDanger = 0;
    this.denis.setTransform(0);
    this.denis.root.position.set(this.denisX, 0, this.denisZ);
    this.denis.root.rotation.y = this.denisYaw;
  }

  // --- PUBLIC API ---
  public startNewGame(withCutscene = true) {
    this.audio.unlock();
    this.resetWorldState();
    this.keys.clear();
    if (withCutscene) {
      this.phase = 'cutscene';
      this.cutsceneTime = 0;
      this.factory.setTrenchBreak(0);
    } else {
      this.phase = 'playing';
      this.factory.setTrenchBreak(1);
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  public skipCutscene() {
    if (this.phase !== 'cutscene') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.lastCutsceneFrame = null;
    this.factory.setTrenchBreak(1);
    this.denisX = this.map.denisSpawnX;
    this.denisZ = this.map.denisSpawnZ;
    this.yaw = 0;
    this.pitch = 0;
    this.showSubtitle('Денчик', 'Саня-а-а... Зря ты приехал. Смена сегодня будет последней.');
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
    this.denisPath = [];
    this.denisDanger = 0.65;
    this.phase = 'playing';
    this.showSubtitle('Монстр Денис', 'ИДИ СЮДА, САНЯ! РАЗОРВУ!', true);
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public pauseGame() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keys.clear();
    this.audio.setTapeDucked(true);
    this.exitPointerLockSafe();
    this.emitHud();
  }

  public resumeGame() {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.audio.setTapeDucked(false);
    this.activeNote = null;
    this.phase = 'playing';
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public closeNote() {
    if (this.activeNote?.title === 'Дневник Сани') {
      this.audio.stopCharacterVoice();
    }
    this.activeNote = null;
    if (this.phase === 'playing') {
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  public returnToMenu() {
    this.exitPointerLockSafe();
    this.resetWorldState();
    this.phase = 'menu';
    this.emitHud();
  }

  public toggleRadarMode() {
    this.radarMode = this.radarMode === 'radar' ? 'map' : 'radar';
    this.emitHud();
  }

  public toggleMapExpanded() {
    if (this.phase !== 'playing') return;
    this.mapExpanded = !this.mapExpanded;
    if (this.mapExpanded) {
      this.radarMode = 'map';
      this.exitPointerLockSafe();
    } else {
      this.requestPointerLockSafe();
    }
    this.emitHud();
  }

  public setTouchMove(x: number, z: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  public addTouchLook(dx: number, dy: number) {
    if (this.phase !== 'playing' || this.activeNote) return;
    const sens = 0.0042 * this.settings.sensitivity;
    this.applyLookDelta(dx * sens, dy * sens);
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public setTouchHoldBreath(active: boolean) {
    this.touchHoldBreath = active;
  }

  public toggleFlashlight() {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (this.battery > 0.5) {
      this.flashlightOn = !this.flashlightOn;
      this.audio.playFlashlightClick();
    }
  }

  public toggleCrouch() {
    if (this.phase !== 'playing' || this.hidingLocker) return;
    this.crouching = !this.crouching;
  }

  public updateSettings(next: GameSettings) {
    this.settings = { ...next };
    this.audio.setVolume(next.volume);
    this.audio.setVoiceEnabled(next.voiceEnabled);
    if (!this.isSoftwareGl) {
      const pr = this.getTargetPixelRatio();
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.renderer.setPixelRatio(pr);
      this.renderer.shadowMap.enabled = next.quality !== 'low';
      this.flashlight.castShadow = next.quality !== 'low';
      if (this.composer) {
        this.composer.setPixelRatio(pr);
        this.composer.setSize(w, h);
      }
      if (this.bloomPass) {
        this.bloomPass.enabled = this.shouldEnableBloom();
        this.bloomPass.strength = next.quality === 'medium' ? 0.2 : 0.24;
      }
      if (this.postPass) {
        this.postPass.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
        this.postPass.uniforms.uSharp.value = 0.0;
        this.postPass.uniforms.uGrain.value = 0.0;
      }
    }
  }

  public triggerInteract() {
    if (this.phase !== 'playing' || this.activeNote) return;
    this.audio.unlock();
    this.handleInteract();
  }

  public triggerShout() {
    if (this.phase !== 'playing' || this.hidingLocker || this.shoutCooldown > 0) return;
    this.audio.unlock();
    this.shoutCooldown = SHOUT_COOLDOWN_SEC;
    const line = SANYA_SHOUT_LINES[Math.floor(Math.random() * SANYA_SHOUT_LINES.length)];
    this.showSubtitle('Саня', line);
    this.noiseLevel = 1.0;
    this.alertDenis(this.playerX, this.playerZ, true);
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
          : this.phase === 'cutscene' || this.phase === 'caught' || this.phase === 'jumpscare'
          ? 0.12
          : Math.min(1, Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ) / 36);
      this.audio.speak(
        text,
        speaker,
        (dur) => {
          this.subtitleTimer = Math.max(4.2, dur);
        },
        undefined,
        dist,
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
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.45)), Math.max(1, Math.floor(h * 0.45)));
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

    if (this.phase === 'cutscene' && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) {
      this.skipCutscene();
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.mapExpanded) {
        this.toggleMapExpanded();
        return;
      }
      if (this.activeNote) {
        this.closeNote();
        return;
      }
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'KeyF') {
      if (this.hidingLocker) {
        this.handleInteract();
        return;
      }
      this.audio.unlock();
      if (this.battery > 0.5) {
        this.flashlightOn = !this.flashlightOn;
        this.audio.playFlashlightClick();
      }
    } else if (e.code === 'KeyC') {
      if (!this.hidingLocker) this.crouching = !this.crouching;
    } else if (e.code === 'KeyE') {
      if (this.activeNote) {
        this.closeNote();
      } else {
        this.handleInteract();
      }
    } else if (e.code === 'KeyM' || e.code === 'Tab') {
      this.toggleMapExpanded();
    } else if (e.code === 'KeyQ') {
      this.throwBolt();
    } else if (e.code === 'KeyG') {
      this.triggerShout();
    }
  };

  public throwBolt() {
    if (this.phase !== 'playing' || this.hidingLocker || this.activeNote || this.mapExpanded) return;
    if (this.bolts <= 0) {
      this.showSubtitle('Завод', 'Болты кончились — подождите пару секунд, Саня найдёт ещё.');
      return;
    }
    this.audio.unlock();
    this.bolts--;
    this.audio.playBoltThrow();
    const mesh = new THREE.Mesh(this.boltGeo, this.boltMat);
    const fx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const fy = Math.sin(this.pitch);
    const fz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    mesh.position.set(this.playerX + fx * 0.65, this.playerEyeY - 0.14 + fy * 0.35, this.playerZ + fz * 0.65);
    this.scene.add(mesh);
    const throwSpeed = 16.5;
    this.activeBolts.push({
      mesh,
      vx: fx * throwSpeed,
      vy: fy * throwSpeed + 3.2,
      vz: fz * throwSpeed,
      bounced: false,
      life: 3.4,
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
    if (this.phase !== 'playing' || this.activeNote || this.mapExpanded) return;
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
    if (this.phase !== 'playing' || this.activeNote || this.mapExpanded) return;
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
  };

  private applyLookDelta(dx: number, dy: number) {
    if (this.hidingLocker) {
      // Wide peek angle inside locker looking cleanly through open 3D metal grate slats
      const baseYaw = Math.atan2(-this.hidingLocker.normalX, -this.hidingLocker.normalZ);
      let rel = this.yaw - baseYaw - dx;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      rel = THREE.MathUtils.clamp(rel, -0.64, 0.64);
      this.yaw = baseYaw + rel;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -0.4, 0.4);
    } else {
      this.yaw -= dx;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.25, 1.25);
    }
  }

  private onFirstUserGesture = () => {
    this.audio.unlock();
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onFirstUserGesture, { once: true, passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  // --- INTERACTIONS ---
  private findNearestInteractable():
    | { kind: 'fuse'; id: string; prompt: string }
    | { kind: 'battery'; id: string; prompt: string }
    | { kind: 'tape'; id: string; prompt: string }
    | { kind: 'note'; id: string; prompt: string }
    | { kind: 'locker'; locker: LockerDef; prompt: string }
    | { kind: 'breaker'; prompt: string }
    | null {
    if (this.hidingLocker) {
      return { kind: 'locker', locker: this.hidingLocker, prompt: '[E] Выйти из шкафа' };
    }

    for (const f of this.map.fuses) {
      if (!f.collected && Math.hypot(f.x - this.playerX, f.z - this.playerZ) < 2.65) {
        return { kind: 'fuse', id: f.id, prompt: `[E] Взять ${f.label}` };
      }
    }
    for (const b of this.map.batteries) {
      if (!b.collected && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 2.45) {
        return { kind: 'battery', id: b.id, prompt: '[E] Взять батарею Д-37 (+100%)' };
      }
    }
    for (const tp of this.map.tapes) {
      if (Math.hypot(tp.x - this.playerX, tp.z - this.playerZ) < 2.75) {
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
      if (Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 2.4) {
        return { kind: 'note', id: n.id, prompt: `[E] Прочитать: «${n.title}»` };
      }
    }
    if (!this.powerRestored && Math.hypot(this.map.breaker.x - this.playerX, this.map.breaker.z - this.playerZ) < 3.4) {
      if (this.fusesCollected < this.map.fuses.length) {
        return {
          kind: 'breaker',
          prompt: `Нужно предохранителей: ${this.fusesCollected}/${this.map.fuses.length}`,
        };
      }
      return { kind: 'breaker', prompt: '[E] ВРУБИТЬ РУБИЛЬНИК ПОДСТАНЦИИ' };
    }
    for (const l of this.map.lockers) {
      if (Math.hypot(l.exitX - this.playerX, l.exitZ - this.playerZ) < 2.25) {
        return { kind: 'locker', locker: l, prompt: '[E] Спрятаться в шкафу' };
      }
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
    if (this.fusesCollected === 2 && !this.transformTriggered) {
      this.startTransformCutscene();
      return;
    }
    this.showSubtitle(
      'Завод',
      this.fusesCollected >= 3
        ? 'Всё готово! Бегите на Подстанцию (север) и врубайте рубильник!'
        : `Подобран ${f.label} (${this.fusesCollected}/3).`,
    );
  }

  private activateBreaker() {
    if (this.fusesCollected < this.map.fuses.length) {
      this.showSubtitle('Завод', 'В щитке не хватает предохранителей: ищите К-1, Р-2 и Н-3.');
      return;
    }
    if (!this.powerRestored) {
      this.powerRestored = true;
      this.factory.breakerStatusMat.emissive.setHex(0x52eb94);
      this.factory.gateBeaconMat.emissive.setHex(0x52eb94);
      this.audio.playBreakerClunk();
      this.scene.fog = new THREE.FogExp2(0x0e0606, 0.025);
      this.hemiLight.intensity = 0.28;
      this.hemiLight.color.setHex(0x703430);
      this.showSubtitle(
        this.getDenisSpeaker(),
        DENIS_POWER_ON_LINES[Math.floor(Math.random() * DENIS_POWER_ON_LINES.length)],
        true,
      );
      this.alertDenis(this.map.breaker.x, this.map.breaker.z, true);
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

    if (target.kind === 'tape') {
      const tp = this.map.tapes.find((item) => item.id === target.id);
      if (tp) {
        if (!tp.played) {
          tp.played = true;
          this.tapesPlayed++;
        }
        const rig = this.factory.tapeRigs.get(tp.id);
        if (rig) {
          rig.playing = true;
          rig.ledMat.color.setHex(0x6fe39c);
          rig.ledMat.emissive.setHex(0x6fe39c);
        }
        this.audio.playTapeClick();
        this.showSubtitle('Кассета', tp.transcript, false);
        this.audio.playTapeVoice(tp.id, tp.transcript, (dur) => {
          this.subtitleTimer = Math.max(this.subtitleTimer, dur);
        });
        const denisDist = Math.hypot(this.denisX - tp.x, this.denisZ - tp.z);
        if (denisDist < 26) {
          this.noiseLevel = Math.max(this.noiseLevel, 0.55);
          this.alertDenis(tp.x, tp.z, false);
        }
      }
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
        this.activeNote = n;
        this.exitPointerLockSafe();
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
        this.playerX = ex;
        this.playerZ = ez;
        this.hidingLocker = null;
        this.holdingBreath = false;
        this.touchHoldBreath = false;
        this.audio.playLockerCreak(false);
        if (rig) rig.targetOpen = 0.0;
        this.emitHud();
      } else {
        this.hidingLocker = target.locker;
        this.playerX = target.locker.x;
        this.playerZ = target.locker.z;
        this.yaw = Math.atan2(-target.locker.normalX, -target.locker.normalZ);
        this.pitch = 0;
        this.crouching = false;
        this.sprinting = false;
        this.flashlightOn = false;
        this.audio.playLockerCreak(true);
        if (rig) rig.targetOpen = 0.0;
      }
    }
  }

  // --- DENIS AI (prop-aware 3x sub-grid A* + whisker steering + stuck recovery!) ---
  private alertDenis(tx: number, tz: number, strong: boolean) {
    this.denisTargetX = tx;
    this.denisTargetZ = tz;
    this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, tx, tz);
    this.denisPathTimer = 0.7;
    if (strong || this.denisState !== 'hunt') {
      this.denisState = 'investigate';
      this.denisAlertTimer = 9.5;
      if (this.denisLineCooldown <= 0 && (strong || (!this.audio.isVoicePlaying() && this.audio.getActiveTapeKey() === null))) {
        this.denisLineCooldown = 8.5;
        const pool = this.denisForm === 'monster' ? MONSTER_HUNT_LINES : DENIS_INVESTIGATE_LINES;
        this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)], true);
      }
    }
  }

  private pickNextPatrolTarget() {
    this.denisPatrolIdx = (this.denisPatrolIdx + 1) % this.map.patrolPoints.length;
    const nextP = this.map.patrolPoints[this.denisPatrolIdx];
    const nextW = this.map.cellToWorld(nextP.cx, nextP.cz);
    this.denisTargetX = nextW.x;
    this.denisTargetZ = nextW.z;
    this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, nextW.x, nextW.z);
    this.denisPathTimer = 1.6;
  }

  private updateDenis(dt: number) {
    const distToPlayer = Math.hypot(this.playerX - this.denisX, this.playerZ - this.denisZ);
    const hasLos = this.map.hasLineOfSight(this.denisX, this.denisZ, this.playerX, this.playerZ);

    this.denisLineCooldown -= dt;
    this.denisPathTimer -= dt;

    const isMonster = this.denisForm === 'monster';
    const monsterBoost = isMonster ? 1.18 : 1.0;

    // Detection rules
    const playerHiddenSafe =
      this.hidingLocker !== null && (!this.holdingBreath ? distToPlayer > 4.2 : true);
    const detectRange = this.powerRestored
      ? 28
      : this.flashlightOn
      ? this.crouching
        ? 15
        : 22
      : this.crouching
      ? 7.5
      : 12;

    const hearsPlayer =
      !this.hidingLocker &&
      ((this.sprinting && distToPlayer < 22) || (this.noiseLevel > 0.65 && distToPlayer < 32));

    if (!playerHiddenSafe && ((hasLos && distToPlayer < detectRange) || (this.hidingLocker && !this.holdingBreath && distToPlayer < 4.2 && hasLos))) {
      if (this.denisState !== 'hunt') {
        this.audio.playSpottedSting();
        if (this.denisLineCooldown <= 0) {
          this.denisLineCooldown = 7.0;
          const pool = isMonster ? MONSTER_HUNT_LINES : DENIS_HUNT_LINES;
          this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)], true);
        }
      }
      this.denisState = 'hunt';
      this.denisTargetX = this.playerX;
      this.denisTargetZ = this.playerZ;
      this.denisAlertTimer = 7.0;
    } else if (hearsPlayer && this.denisState !== 'hunt') {
      this.alertDenis(this.playerX, this.playerZ, false);
    }

    // State speed & A* goal selection
    let targetSpeed = (this.powerRestored ? 4.3 : 3.3) * monsterBoost;
    if (this.denisState === 'patrol') {
      const pp = this.map.patrolPoints[this.denisPatrolIdx];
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
    } else if (this.denisState === 'investigate' || this.denisState === 'search') {
      targetSpeed = (this.powerRestored ? 5.1 : 4.1) * monsterBoost;
      this.denisAlertTimer -= dt;
      if (this.denisPathTimer <= 0 || this.denisPath.length === 0) {
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
        this.denisPathTimer = 0.85;
      }
      if (Math.hypot(this.denisTargetX - this.denisX, this.denisTargetZ - this.denisZ) < 2.0 || this.denisAlertTimer <= 0) {
        if (this.denisState === 'investigate') {
          this.denisState = 'search';
          this.denisAlertTimer = 5.0;
          if (this.denisLineCooldown <= 0 && !this.audio.isVoicePlaying() && this.audio.getActiveTapeKey() === null) {
            this.denisLineCooldown = 10.0;
            const pool = isMonster ? MONSTER_PATROL_LINES : DENIS_SEARCH_LINES;
            this.showSubtitle(this.getDenisSpeaker(), pool[Math.floor(Math.random() * pool.length)]);
          }
        } else {
          this.denisState = 'patrol';
          this.pickNextPatrolTarget();
        }
      }
    } else if (this.denisState === 'hunt') {
      targetSpeed = (this.powerRestored ? 6.4 : 5.4) * monsterBoost;
      this.denisAlertTimer -= dt;
      if (this.denisPathTimer <= 0) {
        this.denisPath = this.map.findNavPath(this.denisX, this.denisZ, this.denisTargetX, this.denisTargetZ);
        this.denisPathTimer = 0.35;
      }
      if (!hasLos && this.denisAlertTimer <= 0) {
        this.denisState = 'search';
        this.denisAlertTimer = 4.5;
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
    if (len > 0.05) {
      const baseNx = moveX / len;
      const baseNz = moveZ / len;
      const stepDist = targetSpeed * dt;

      // Angled whisker steering so Denis gracefully slides around unexpected corners, pillars & machines!
      let chosenNx = baseNx;
      let chosenNz = baseNz;
      let moved = false;
      const angles = [0, 0.45 * this.denisSideDir, -0.45 * this.denisSideDir, 0.9 * this.denisSideDir, -0.9 * this.denisSideDir, 1.36 * this.denisSideDir, -1.36 * this.denisSideDir, 1.85 * this.denisSideDir, -1.85 * this.denisSideDir];
      for (let i = 0; i < angles.length; i++) {
        const ang = angles[i];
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

      // Heavy metallic footsteps audible through walls + subtle proximity tremor
      if (moved) {
        this.denisFootstepTimer -= dt;
        if (this.denisFootstepTimer <= 0) {
          this.denisFootstepTimer = this.denisState === 'hunt' ? 0.34 : 0.56;
          const prox = Math.max(0, 1 - distToPlayer / 32);
          if (prox > 0.05) {
            this.audio.playFootstep(true, prox, this.denisState === 'hunt' || isMonster);
            if (distToPlayer < 16) {
              const amp = (1 - distToPlayer / 16) * (isMonster ? 0.095 : 0.045);
              this.camShake = Math.max(this.camShake, amp);
            }
          }
        }
      }
    } else {
      this.denisSpeed = 0;
      // Creepy scanning head turn while searching in place
      if (this.denisState === 'search') {
        this.denisYaw += Math.sin(this.simTime * 2.1) * dt * 1.4;
      }
    }

    // Eerie low-frequency growl when Monster Denis stalks nearby
    if (isMonster) {
      this.monsterGrowlCooldown -= dt;
      if (this.monsterGrowlCooldown <= 0 && distToPlayer < 26) {
        this.monsterGrowlCooldown = 6.5 + Math.random() * 5.0;
        this.audio.playMonsterGrowl(Math.max(0.15, 1 - distToPlayer / 26));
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
    );

    // Smooth danger factor for heartbeat / vignette / camera tension
    const rawDanger = Math.max(0, 1 - distToPlayer / 24);
    const boost = this.denisState === 'hunt' ? 0.3 : 0;
    this.denisDanger = THREE.MathUtils.damp(this.denisDanger, Math.min(1, rawDanger + boost), 4.0, dt);

    // Catch check!
    const catchDist = this.hidingLocker ? (this.holdingBreath ? 0 : 2.3) : isMonster ? 2.25 : 1.95;
    if (catchDist > 0 && distToPlayer < catchDist && hasLos) {
      this.triggerCaught();
    }
  }

  private triggerCaught() {
    this.phase = 'jumpscare';
    this.denisState = 'caught';
    this.denisLunge = 1;
    this.jumpscareTime = 0;
    this.jumpscareFlash = 1;
    this.hidingLocker = null;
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
    try {
      navigator.vibrate?.([140, 40, 260, 50, 180]);
    } catch {
      // ignore unsupported vibration API
    }
    this.emitHud();
  }

  private finishJumpscare() {
    this.phase = 'caught';
    this.jumpscareFlash = 0;
    this.jumpscareLight.intensity = 0;
    this.camera.fov = 72;
    this.camera.updateProjectionMatrix();
    this.showSubtitle(
      this.getDenisSpeaker(),
      this.denisForm === 'monster' ? MONSTER_CAUGHT_LINE : DENIS_CAUGHT_LINE,
      true,
    );
    this.emitHud();
  }

  private triggerEscaped() {
    this.phase = 'escaped';
    this.exitPointerLockSafe();
    if (this.bestTimeSeconds === null || this.elapsedSeconds < this.bestTimeSeconds) {
      this.bestTimeSeconds = this.elapsedSeconds;
      try {
        localStorage.setItem(BEST_TIME_STORAGE_KEY, String(this.elapsedSeconds));
      } catch {
        // ignore
      }
    }
    this.audio.stopTapeVoice();
    this.audio.stopCharacterVoice();
    this.audio.playPickup('fuse');
    this.showSubtitle('Завод', 'Вы вырвались с Завода №13! Ночная смена окончена.');
    this.emitHud();
  }

  // --- UPDATE LOOP ---
  private updatePlayer(dt: number) {
    // Arrow keys camera rotation fallback
    const turnSpeed = 2.0 * this.settings.sensitivity;
    if (this.keys.has('ArrowLeft')) this.applyLookDelta(-turnSpeed * dt, 0);
    if (this.keys.has('ArrowRight')) this.applyLookDelta(turnSpeed * dt, 0);

    // Breath holding inside locker
    const denisDist = Math.hypot(this.playerX - this.denisX, this.playerZ - this.denisZ);
    if (this.hidingLocker) {
      const wantHold = this.keys.has('Space') || this.touchHoldBreath;
      if (wantHold && this.breathLeft > 2) {
        this.holdingBreath = true;
        this.breathLeft = Math.max(0, this.breathLeft - 24 * dt);
      } else {
        this.holdingBreath = false;
        this.breathLeft = Math.min(100, this.breathLeft + 22 * dt);
      }
      this.sprinting = false;
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, denisDist < 5 && !this.holdingBreath ? 0.55 : 0.02, 5, dt);
    } else {
      this.holdingBreath = false;
      this.breathLeft = Math.min(100, this.breathLeft + 30 * dt);

      const keyFwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const keyStrafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
      const fwd = Math.max(-1, Math.min(1, keyFwd + this.touchMoveZ));
      const strafe = Math.max(-1, Math.min(1, keyStrafe + this.touchMoveX));
      const moving = Math.abs(fwd) > 0.08 || Math.abs(strafe) > 0.08;

      const crouchHold = this.keys.has('ControlLeft') || this.keys.has('ControlRight');
      const isCrouch = this.crouching || crouchHold;
      const wantSprint = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) && moving && !isCrouch && this.stamina > 6;

      this.exhaustedGroanCooldown = Math.max(0, this.exhaustedGroanCooldown - dt);
      this.sprinting = wantSprint;
      if (this.sprinting) {
        this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN_PER_SEC * dt);
        if (this.stamina <= 6 && this.exhaustedGroanCooldown <= 0) {
          this.exhaustedGroanCooldown = 12.0;
          this.audio.playWakeGroan(0.32);
        }
      } else {
        this.stamina = Math.min(100, this.stamina + STAMINA_RECOVER_PER_SEC * dt);
      }

      const speed = this.sprinting ? SPRINT_SPEED : isCrouch ? CROUCH_SPEED : WALK_SPEED;
      _vecForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _vecRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _vecMove.set(0, 0, 0);
      _vecMove.addScaledVector(_vecForward, fwd);
      _vecMove.addScaledVector(_vecRight, strafe);
      if (_vecMove.lengthSq() > 0.001) {
        _vecMove.normalize();
        const nx = this.playerX + _vecMove.x * speed * dt;
        const nz = this.playerZ + _vecMove.z * speed * dt;
        if (!this.map.isSolidWorld(nx, this.playerZ, PLAYER_RADIUS)) this.playerX = nx;
        if (!this.map.isSolidWorld(this.playerX, nz, PLAYER_RADIUS)) this.playerZ = nz;

        this.headBobPhase += dt * (this.sprinting ? 13.5 : isCrouch ? 6.2 : 9.2);
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.sprinting ? 0.28 : isCrouch ? 0.62 : 0.44;
          if (!isCrouch) this.audio.playFootstep(false, 1, this.sprinting);
        }
      }

      const targetNoise = this.sprinting ? 0.92 : moving ? (isCrouch ? 0.08 : 0.34) : 0.02;
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, targetNoise, 6, dt);

      const targetEye = isCrouch ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
      this.playerEyeY = THREE.MathUtils.damp(this.playerEyeY, targetEye, 10, dt);

      // Escape check through open South Gate
      if (
        this.gateOpen &&
        this.playerX > this.map.exitZone.minX &&
        this.playerX < this.map.exitZone.maxX &&
        this.playerZ > this.map.exitZone.minZ
      ) {
        this.triggerEscaped();
      }
    }

    // Flashlight battery drain & low-battery flicker
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - FLASHLIGHT_DRAIN_PER_SEC * dt);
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
    const lightMult = lowFlicker * emiWave;
    this.flashlight.intensity = this.flashlightOn ? 185 * lightMult : 0;
    this.flashlightBounce.intensity = this.flashlightOn ? 2.8 * lightMult : 0.08;

    // Cooldowns & bolt auto-recharge
    if (this.shoutCooldown > 0) this.shoutCooldown = Math.max(0, this.shoutCooldown - dt);
    if (this.bolts < this.boltsMax) {
      this.boltRechargeTimer += dt;
      if (this.boltRechargeTimer >= 14.0) {
        this.boltRechargeTimer = 0;
        this.bolts++;
      }
    } else {
      this.boltRechargeTimer = 0;
    }
    this.camShake = THREE.MathUtils.damp(this.camShake, 0, 10, dt);

    // Apply camera transform with head bob, breathing sway & proximity shake
    const bobY = this.hidingLocker
      ? Math.sin(this.simTime * (this.holdingBreath ? 0.9 : 2.8)) * (this.holdingBreath ? 0.008 : 0.022)
      : Math.sin(this.headBobPhase) * (this.sprinting ? 0.075 : 0.04);
    const shakeX = this.camShake > 0.001 ? (Math.random() - 0.5) * this.camShake : 0;
    const shakeY = this.camShake > 0.001 ? (Math.random() - 0.5) * this.camShake : 0;
    this.camera.position.set(this.playerX + shakeX, this.playerEyeY + bobY + shakeY, this.playerZ);
    _euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
    const targetFov = this.sprinting ? 78 : this.hidingLocker ? 62 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Sync visible first-person body of Саня (hidden inside locker so camera never clips doors)
    const crouchAmt = THREE.MathUtils.clamp(
      (PLAYER_EYE_STAND - this.playerEyeY) / (PLAYER_EYE_STAND - PLAYER_EYE_CROUCH),
      0,
      1,
    );
    const bodyMoveSpeed = this.hidingLocker
      ? 0
      : this.noiseLevel > 0.1
        ? this.sprinting ? SPRINT_SPEED : this.crouching ? CROUCH_SPEED : WALK_SPEED
        : 0;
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
        blips: this.phase === 'playing' ? this.buildRadarBlips() : [],
        sweepAngle: this.radarSweepAngle,
        danger: this.denisDanger,
        denisDist: Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ),
        powerRestored: this.powerRestored,
      },
    );

    this.camera.updateMatrixWorld();
  }

  private updateWorldEffects(dt: number) {
    // Animate flickering industrial lights & beacons and drive nearest-6 light pool
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;
    for (const entry of this.factory.animatedLights) {
      if (entry.kind === 'emergency' || entry.kind === 'gate') {
        const pulse = Math.sin(this.simTime * (this.powerRestored ? 7.2 : entry.flickerSpeed) + entry.flickerSeed) * 0.5 + 0.5;
        const mult = 0.25 + pulse * 0.95;
        entry.currentIntensity = entry.baseIntensity * mult;
        if (entry.kind === 'gate' && this.powerRestored) {
          entry.currentColor = 0x52eb94;
          entry.bulbMat?.emissive.setHex(0x52eb94);
        } else {
          entry.currentColor = entry.color;
        }
        if (entry.bulbMat) entry.bulbMat.emissiveIntensity = 1.2 + pulse * 3.0;
      } else if (entry.kind === 'furnace') {
        const f = 0.85 + Math.sin(this.simTime * 5.2 + entry.flickerSeed) * 0.12 + Math.sin(this.simTime * 11.7) * 0.06;
        entry.currentIntensity = entry.baseIntensity * f;
        entry.currentColor = entry.color;
      } else if (entry.kind === 'fluorescent') {
        const n = Math.sin(this.simTime * entry.flickerSpeed + entry.flickerSeed) * Math.sin(this.simTime * 19.3 + entry.flickerSeed);
        const drop = !this.powerRestored && n > 0.82 ? 0.22 : 1.0;
        const mult = this.powerRestored ? 1.38 : 1.0;
        entry.currentIntensity = entry.baseIntensity * drop * mult;
        entry.currentColor = entry.color;
        if (entry.bulbMat) entry.bulbMat.emissiveIntensity = (drop > 0.5 ? 2.6 : 0.4) * mult;
      } else if (entry.kind === 'substation') {
        if (this.powerRestored) {
          entry.currentColor = 0x6fe39c;
          entry.currentIntensity = entry.baseIntensity * 1.4;
        } else {
          entry.currentColor = entry.color;
          entry.currentIntensity = entry.baseIntensity;
        }
      }
    }

    // Re-sort nearest active light fixtures ~4.5x/sec instead of allocating/sorting every single frame!
    this.lightSortAccum += dt;
    if (this.lightSortAccum >= 0.22 || this.sortedLightEntries.length === 0) {
      this.lightSortAccum = 0;
      this.sortedLightEntries = [...this.factory.animatedLights].sort((a, b) => {
        const da = (a.x - cx) * (a.x - cx) + (a.z - cz) * (a.z - cz);
        const db = (b.x - cx) * (b.x - cx) + (b.z - cz) * (b.z - cz);
        return da - db;
      });
    }

    for (let i = 0; i < this.dynamicLights.length; i++) {
      const pl = this.dynamicLights[i];
      if (i < this.sortedLightEntries.length) {
        const e = this.sortedLightEntries[i];
        const d2 = (e.x - cx) * (e.x - cx) + (e.z - cz) * (e.z - cz);
        if (d2 < 38 * 38) {
          pl.position.set(e.x, e.y, e.z);
          pl.color.setHex(e.currentColor);
          pl.intensity = e.currentIntensity;
          pl.distance = e.distance;
        } else {
          pl.intensity = 0;
        }
      } else {
        pl.intensity = 0;
      }
    }

    // Overhead bridge crane slow haunting sway
    this.factory.craneTrolley.position.x =
      14.5 * this.map.cellSize + Math.sin(this.simTime * 0.18) * 9.0;

    // Grounded fuses & batteries sit physically flush in their steel clips/pads (zero floating bob!)
    this.factory.batteryMeshes.forEach((bg) => {
      if (!bg.visible) return;
      bg.rotation.y += dt * 0.45;
    });

    // Smooth breaker lever pull & motorized South Gate opening
    if (this.powerRestored) {
      this.factory.breakerLever.rotation.x = THREE.MathUtils.damp(
        this.factory.breakerLever.rotation.x,
        0.65,
        5,
        dt,
      );
      if (this.gateOpenProgress < 1) {
        this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 0.35);
        this.factory.gateLeft.position.x = this.map.gate.x - 3.95 - this.gateOpenProgress * 6.2;
        this.factory.gateRight.position.x = this.map.gate.x + 3.95 + this.gateOpenProgress * 6.2;
        if (this.gateOpenProgress > 0.5) this.gateOpen = true;
      }
    }

    // Animate locker doors
    this.factory.lockerRigs.forEach((rig) => {
      rig.openAmount = THREE.MathUtils.damp(rig.openAmount, rig.targetOpen, 8, dt);
      rig.doorPivot.rotation.y = -rig.openAmount * 1.6;
    });

    // Animate retro cassette tape decks (spinning reels + pulsing LED when active)
    this.factory.tapeRigs.forEach((rig) => {
      if (rig.playing) {
        rig.reelL.rotation.y += dt * 3.5;
        rig.reelR.rotation.y += dt * 3.5;
        rig.ledMat.emissiveIntensity = 1.8 + Math.sin(this.simTime * 6.5) * 1.1;
      } else {
        rig.ledMat.emissiveIntensity = 1.4 + Math.sin(this.simTime * 2.8) * 0.9;
      }
    });

    // Rising steam plumes
    const steamAttr = this.factory.steamParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const sArr = steamAttr.array as Float32Array;
    for (let i = 0; i < this.factory.steamData.length; i++) {
      const p = this.factory.steamData[i];
      p.life += dt;
      if (p.life >= p.maxLife) p.life -= p.maxLife;
      const t = p.life / p.maxLife;
      sArr[i * 3] = p.ox + p.dx * t * 3.4 + Math.sin(this.simTime + i) * 0.35 * t;
      sArr[i * 3 + 1] = p.oy + p.dy * t * 3.8;
      sArr[i * 3 + 2] = p.oz + p.dz * t * 3.4 + Math.cos(this.simTime + i) * 0.35 * t;
    }
    steamAttr.needsUpdate = true;

    // Gentle floating dust drift
    this.factory.dustParticles.position.y = Math.sin(this.simTime * 0.25) * 0.3;

    // Animated ceiling water drips accelerating into puddles with expanding concentric splash ripples!
    for (const wd of this.factory.waterDrips) {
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

    // Electrical spark bursts (share 1 dynamic spark pool light for max FPS)
    let bestSparkIntensity = 0;
    let bestSparkOrigin: THREE.Vector3 | null = null;
    for (const sys of this.factory.sparkSystems) {
      sys.timer -= dt;
      if (sys.timer <= 0) {
        sys.timer = 1.6 + Math.random() * 3.4;
        sys.burstIntensity = 18;
        const prox = Math.max(0, 1 - Math.hypot(sys.origin.x - this.playerX, sys.origin.z - this.playerZ) / 22);
        if (this.phase === 'playing') this.audio.playSparkBurst(prox);
        for (let i = 0; i < sys.life.length; i++) {
          sys.life[i] = 0.25 + Math.random() * 0.45;
          sys.positions[i * 3] = sys.origin.x;
          sys.positions[i * 3 + 1] = sys.origin.y;
          sys.positions[i * 3 + 2] = sys.origin.z;
          sys.velocities[i * 3] = sys.dir.x * (1.8 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.5;
          sys.velocities[i * 3 + 1] = 0.8 + Math.random() * 2.8;
          sys.velocities[i * 3 + 2] = sys.dir.z * (1.8 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.5;
        }
      }
      sys.burstIntensity = THREE.MathUtils.damp(sys.burstIntensity, 0, 14, dt);
      if (sys.burstIntensity > bestSparkIntensity) {
        bestSparkIntensity = sys.burstIntensity;
        bestSparkOrigin = sys.origin;
      }
      const attr = sys.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sys.life.length; i++) {
        if (sys.life[i] > 0) {
          sys.life[i] -= dt;
          sys.velocities[i * 3 + 1] -= 9.5 * dt;
          sys.positions[i * 3] += sys.velocities[i * 3] * dt;
          sys.positions[i * 3 + 1] = Math.max(0.05, sys.positions[i * 3 + 1] + sys.velocities[i * 3 + 1] * dt);
          sys.positions[i * 3 + 2] += sys.velocities[i * 3 + 2] * dt;
        } else {
          sys.positions[i * 3 + 1] = -20;
        }
      }
      attr.needsUpdate = true;
    }
    if (bestSparkOrigin && bestSparkIntensity > 0.2) {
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
        r.mat.dispose();
        this.noiseRings.splice(i, 1);
      } else {
        const s = 0.5 + t * 9.5;
        r.mesh.scale.set(s, s, 1);
        r.mat.opacity = (1 - t) * 0.65;
      }
    }

    // Subtitle timer
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.subtitle = null;
    }
  }

  private triggerBoltImpact(b: { mesh: THREE.Mesh; bounced: boolean }) {
    b.bounced = true;
    const x = b.mesh.position.x;
    const z = b.mesh.position.z;
    const distP = Math.hypot(x - this.playerX, z - this.playerZ);
    const prox = Math.max(0.15, 1 - distP / 34);
    this.audio.playBoltClang(prox);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf2be54,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    this.scene.add(ring);
    this.noiseRings.push({ mesh: ring, mat: ringMat, age: 0, maxAge: 0.95 });

    const distD = Math.hypot(x - this.denisX, z - this.denisZ);
    if (distD < 34) {
      this.alertDenis(x, z, false);
    }
  }

  private buildRadarBlips(): RadarBlip[] {
    const blips: RadarBlip[] = [];
    const maxRange = 38;
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);

    const project = (wx: number, wz: number, kind: RadarBlip['kind'], strength: number) => {
      const dx = wx - this.playerX;
      const dz = wz - this.playerZ;
      const d = Math.hypot(dx, dz);
      if (d > maxRange && kind === 'denis') return;
      const clampedD = Math.min(maxRange, d);
      const scale = d > 0.01 ? clampedD / (maxRange * d) : 0;
      const lx = (dx * cosY - dz * sinY) * scale;
      const lz = (dx * sinY + dz * cosY) * scale;
      blips.push({ relX: lx, relZ: lz, strength, kind });
    };

    const denisDist = Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
    if (denisDist < maxRange) {
      project(this.denisX, this.denisZ, 'denis', Math.max(0.25, 1 - denisDist / maxRange));
    }

    if (!this.powerRestored) {
      for (const f of this.map.fuses) {
        if (!f.collected) project(f.x, f.z, 'fuse', 0.85);
      }
      for (const tp of this.map.tapes) {
        if (!tp.played) project(tp.x, tp.z, 'tape', 0.68);
      }
      if (this.fusesCollected >= this.map.fuses.length) {
        project(this.map.breaker.x, this.map.breaker.z, 'breaker', 1);
      }
    } else {
      project(this.map.gate.x, this.map.gate.z, 'exit', 1);
    }

    return blips;
  }

  private getCurrentObjectiveTarget(): { x: number; y: number; z: number; label: string; color: string } {
    if (this.powerRestored) {
      return { x: this.map.gate.x, y: 2.6, z: this.map.gate.z, label: 'ВЫХОД', color: '#6fe39c' };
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
    if (this.powerRestored) return 'Бегите к Южной проходной (выход на юге)!';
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
    const zoneId = this.map.getZoneAt(this.playerX, this.playerZ);
    const denisDist = Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
    const interact = this.phase === 'playing' && !this.activeNote && !this.mapExpanded ? this.findNearestInteractable() : null;
    const showMap = (this.radarMode === 'map' || this.mapExpanded) && this.phase === 'playing';
    const tgt = showMap ? this.getCurrentObjectiveTarget() : null;

    this.onHudUpdate({
      phase: this.phase,
      zoneId,
      zoneName: this.map.getZoneLabel(zoneId),
      stamina: this.stamina,
      battery: this.battery,
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      sprinting: this.sprinting,
      hiding: this.hidingLocker !== null,
      holdingBreath: this.holdingBreath,
      breathLeft: this.breathLeft,
      breathRequired: this.hidingLocker !== null && denisDist < 10.5,
      fusesCollected: this.fusesCollected,
      fusesTotal: this.map.fuses.length,
      fuseCodes: this.map.fuses.map((f) => ({
        code: f.code,
        zoneName: f.zoneName,
        collected: f.collected,
      })),
      tapesPlayed: this.tapesPlayed,
      tapesTotal: this.map.tapes.length,
      bolts: this.bolts,
      boltsMax: this.boltsMax,
      powerRestored: this.powerRestored,
      gateOpen: this.gateOpen,
      denisForm: this.denisForm,
      denisState: this.denisState,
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
        this.phase === 'cutscene' || this.phase === 'transform' ? this.lastCutsceneFrame : null,
      radarMode: this.radarMode,
      mapExpanded: this.mapExpanded,
      radarBlips: this.phase === 'playing' ? this.buildRadarBlips() : [],
      radarSweepAngle: this.radarSweepAngle,
      mapData: showMap && tgt
        ? {
            playerX: this.playerX,
            playerZ: this.playerZ,
            playerYaw: this.yaw,
            denisX: this.denisX,
            denisZ: this.denisZ,
            denisForm: this.denisForm,
            denisVisible: denisDist < 36 || this.powerRestored,
            powerRestored: this.powerRestored,
            fuses: this.map.fuses.map((f) => ({
              x: f.x,
              z: f.z,
              code: f.code,
              zoneName: f.zoneName,
              collected: f.collected,
            })),
            batteries: this.map.batteries.map((b) => ({ x: b.x, z: b.z, collected: b.collected })),
            tapes: this.map.tapes.map((tp) => ({ x: tp.x, z: tp.z, played: tp.played })),
            lockers: this.map.lockers.map((l) => ({ x: l.x, z: l.z })),
            routeCells: this.map.findPath(this.playerX, this.playerZ, tgt.x, tgt.z),
            breakerX: this.map.breaker.x,
            breakerZ: this.map.breaker.z,
            gateX: this.map.gate.x,
            gateZ: this.map.gate.z,
          }
        : null,
      waypoint: null,
      pointerLocked: this.pointerLocked,
      objectiveText: this.getObjectiveText(),
      shoutCooldown: this.shoutCooldown / SHOUT_COOLDOWN_SEC,
      jumpscareProgress: Math.min(1, this.jumpscareTime / this.jumpscareDuration),
      jumpscareFlash: this.jumpscareFlash,
      isSoftwareGl: this.isSoftwareGl,
    });
  }

  public getMapGridForUi() {
    return {
      width: this.map.width,
      height: this.map.height,
      cellSize: this.map.cellSize,
      walls: this.map.walls,
      zones: this.map.zones,
    };
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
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
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    this.simTime += dt;

    if (this.phase === 'menu') {
      // Dramatic low-angle diagonal hero shot showcasing exposed twin blast furnaces, bridge crane,
      // glowing molten grates & Denis looming on the right third (clear of left-side title typography!)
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
    } else if (this.phase === 'cutscene') {
      this.cutsceneTime += dt;
      if (this.cutsceneTime >= 9.6 && !this.trenchGroanPlayed) {
        this.trenchGroanPlayed = true;
        this.audio.playTrenchGroan();
      }
      if (this.cutsceneTime >= 10.8 && !this.trenchCollapsePlayed) {
        this.trenchCollapsePlayed = true;
        this.audio.playTrenchCollapse();
      }
      if (this.cutsceneTime >= 11.95 && !this.trenchImpactPlayed) {
        this.trenchImpactPlayed = true;
        this.audio.playTrenchImpact();
      }
      if (this.cutsceneTime >= 13.45 && !this.wakeGroanPlayed) {
        this.wakeGroanPlayed = true;
        this.audio.playWakeGroan(0.86);
      }
      if (this.cutsceneTime >= 17.2 && !this.introDenisVoicePlayed) {
        this.introDenisVoicePlayed = true;
        this.introVoiceStage = 1;
        this.audio.playCharacterVoiceKey('denis_intro_1', {
          volume: 0.98,
          dry: 1.0,
          wet: 0.24,
          echo: 0.12,
          onEnded: () => {
            if (this.phase === 'cutscene') {
              this.introVoiceStage = 2;
              this.audio.playCharacterVoiceKey('denis_intro_2', {
                volume: 0.98,
                dry: 1.0,
                wet: 0.24,
                echo: 0.12,
                onEnded: () => {
                  if (this.phase === 'cutscene') {
                    this.introVoiceStage = 0;
                  }
                },
              });
            }
          },
        });
      }
      this.audio.updateAmbience(
        this.simTime,
        this.cutsceneTime >= 9.6 && this.cutsceneTime < 22.6 ? 0.36 : 0.08,
        false,
        false,
        false,
      );
      this.lastCutsceneFrame = evaluateIntroCutscene(
        this.cutsceneTime,
        this.map,
        this.camera,
        this.denis.root,
        this.denis.updateAnimation,
        this.denis.setTransform,
        this.factory.setTrenchBreak,
        this.introVoiceStage,
      );
      this.flashlight.intensity = 0;
      this.playerBody.root.visible = false;
      this.playerBody.handGroup.visible = false;
      this.updateWorldEffects(dt);
      if (this.cutsceneTime >= CUTSCENE_DURATION) {
        this.skipCutscene();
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
    } else if (this.phase === 'playing' && !this.activeNote && !this.mapExpanded) {
      this.elapsedSeconds += dt;
      this.radarSweepAngle = (this.radarSweepAngle + dt * 2.5) % (Math.PI * 2);
      this.updatePlayer(dt);
      this.updateDenis(dt);
      this.updateWorldEffects(dt);
      this.audio.updateAmbience(this.simTime, this.denisDanger, this.powerRestored, true);
      const denisDist = Math.hypot(this.denisX - this.playerX, this.denisZ - this.playerZ);
      this.audio.maybePlayRadarPing(this.simTime, denisDist < 38, this.denisDanger);
    } else if (this.phase === 'jumpscare') {
      // 3-phase visceral jumpscare: whip-snap grab -> screaming face rattle -> slam to concrete floor!
      this.jumpscareTime += dt;
      const t = this.jumpscareTime;
      const p = Math.min(1, t / this.jumpscareDuration);
      const isM = this.denisForm === 'monster';

      this.denis.root.position.set(this.denisX, 0, this.denisZ);
      this.denis.root.rotation.y = this.denisYaw;
      this.denis.updateAnimation(this.simTime * 1.9, 0, true, true, 1.0);
      this.denis.root.updateMatrixWorld(true);
      this.denis.head.getWorldPosition(_headWorldPos);

      // Phase 1 (0..0.22s): brutal whip-zoom grab straight into his eyes
      // Phase 2 (0.22..1.40s): screaming face fills viewport with erratic lunge rattle
      // Phase 3 (1.40..1.85s): violent yank sideways & slam toward the concrete floor!
      const snapK = Math.min(1, t / 0.22);
      const snapEase = 1 - Math.pow(1 - snapK, 3);
      const slamK = t > 1.4 ? Math.min(1, (t - 1.4) / 0.45) : 0;
      const slamEase = slamK * slamK;

      const baseDist = THREE.MathUtils.lerp(
        isM ? 2.25 : 1.85,
        isM ? 1.24 : 0.92,
        snapEase,
      );
      const pulseZoom = t > 0.22 && t < 1.4 ? Math.sin((t - 0.22) * 20) * 0.035 : 0;
      const dist = Math.max(0.78, baseDist + pulseZoom + slamEase * 0.34);

      const shakeAmp = t < 0.22 ? 0.08 : 0.028 + (1 - p) * 0.025;
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp * 0.85;

      const camYOffset = (isM ? -0.02 : -0.01) - slamEase * 0.62;
      this.camera.position.set(
        _headWorldPos.x + this.jumpscareCamDirX * dist + sx,
        _headWorldPos.y + camYOffset + sy,
        _headWorldPos.z + this.jumpscareCamDirZ * dist,
      );
      this.camera.lookAt(
        _headWorldPos.x + sx * 0.2 + slamEase * 0.32,
        _headWorldPos.y + (isM ? -0.03 : 0.01) + sy * 0.2 - slamEase * 0.8,
        _headWorldPos.z,
      );
      const roll =
        (1 - snapEase) * 0.14 +
        Math.sin(t * 32) * 0.055 * (1 - slamEase * 0.5) +
        slamEase * 0.45;
      this.camera.rotateZ(roll);

      const targetFov =
        t < 0.22
          ? THREE.MathUtils.lerp(82, isM ? 54 : 50, snapEase)
          : (isM ? 54 : 50) + Math.sin(t * 24) * 2.2 + slamEase * 12;
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();

      // Crisp 2-point horror portrait lighting: warm key + crimson rim so every eye, scar, tooth & horn pops!
      const flutter = 0.86 + Math.sin(t * 34) * 0.14;
      const impact = t < 0.055;
      this.jumpscareFlash = impact ? 0.55 : (0.18 + Math.sin(t * 28) * 0.08) * (1 - slamEase);
      this.jumpscareLight.position.set(0.36, 0.28, 0.16);
      this.jumpscareLight.color.setHex(0xfff0dc);
      this.jumpscareLight.intensity = (impact ? 14.5 : 10.5 * flutter) * (1 - slamEase * 0.45);
      this.jumpscareRimLight.color.setHex(isM ? 0xff3b18 : 0xff5a2c);
      this.jumpscareRimLight.intensity = (isM ? 7.2 : 5.4) * flutter * (1 - slamEase * 0.5);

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

    // Update post shader uniforms
    if (this.postPass) {
      this.postPass.uniforms.uTime.value = this.simTime;
      this.postPass.uniforms.uDanger.value =
        this.phase === 'jumpscare' || this.phase === 'caught' ? 1.0 : this.denisDanger;
      this.postPass.uniforms.uPowerOn.value = this.powerRestored ? 1.0 : 0.0;
    }

    // Render frame
    if (!this.isSoftwareGl && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Emit HUD at ~15Hz (faster ~30Hz during jumpscare for crisp strobe flash!)
    this.hudEmitAccum += dt;
    const emitInterval = this.phase === 'jumpscare' ? 0.032 : 0.066;
    if (this.hudEmitAccum >= emitInterval) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    // Signal React splash curtain to cross-fade smoothly after 2 warm-up rendered frames
    if (!this.readyCalled) {
      this.warmupFrames += 1;
      if (this.warmupFrames >= 2) {
        this.readyCalled = true;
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
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onFirstUserGesture);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.dispose();
    this.boltGeo.dispose();
    this.boltMat.dispose();
    this.ringGeo.dispose();
    for (const r of this.noiseRings) r.mat.dispose();
    this.denis.dispose();
    this.playerBody.dispose();
    this.factory.dispose();
    this.mats.dispose();
    this.industrialEnv?.dispose();
    this.flashlightCookieTex?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
