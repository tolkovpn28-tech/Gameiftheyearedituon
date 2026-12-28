import * as THREE from 'three';
import { assetUrl } from './assetUrl';
import { CELL_SIZE, MAIN_HALL_HEIGHT, WALL_HEIGHT } from './constants';
import { CHASE_SHIFT, type FactoryMapData } from './factoryMap';
import {
  buildCncCenter,
  buildHydraulicShear,
  buildSurfaceGrinder,
  buildVerticalMill,
} from './heavyMachines';
import type { FactoryMaterialLibrary } from './materials';
import { cloneNormalizedModel, type ModelAssetPack } from './modelLibrary';
import {
  createExtinguisherLabelTexture,
  createSector0TerminalTexture,
  createSharedBoltAssets,
  createSparkTexture,
  createVuMeterTexture,
  spawnDetailedHexBolt,
} from './propModels';
import { createWallSignTexture } from './signTextures';
import {
  createBatteryLabelTexture,
  createBoneTextures,
  createCompartmentDoorTextures,
} from './textures';
import type { CctvCameraDef } from './types';

export interface AnimatedLightEntry {
  x: number;
  y: number;
  z: number;
  color: number;
  distance: number;
  currentIntensity: number;
  currentColor: number;
  bulbMat?: THREE.MeshStandardMaterial;
  haloMat?: THREE.SpriteMaterial;
  coneMat?: THREE.ShaderMaterial;
  poolMat?: THREE.MeshBasicMaterial;
  haloObj?: THREE.Object3D;
  coneObj?: THREE.Object3D;
  poolObj?: THREE.Object3D;
  baseHaloOpacity?: number;
  baseConeOpacity?: number;
  basePoolOpacity?: number;
  kind: 'fluorescent' | 'emergency' | 'furnace' | 'substation' | 'gate' | 'moon_window';
  baseIntensity: number;
  flickerSpeed: number;
  flickerSeed: number;
  flicker?: boolean;
}

export interface LockerRig {
  id: string;
  doorPivot: THREE.Group;
  openAmount: number;
  targetOpen: number;
}

export interface SparkSystem {
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  points: THREE.Points;
  positions: Float32Array;
  velocities: Float32Array;
  life: Float32Array;
  timer: number;
  burstIntensity: number;
  flashSprite?: THREE.Sprite;
  flashMat?: THREE.SpriteMaterial;
}

export interface TapeRig {
  id: string;
  ledMat: THREE.MeshStandardMaterial;
  reelL: THREE.Object3D;
  reelR: THREE.Object3D;
  playing: boolean;
}

export interface ValveRig {
  id: string;
  wheel: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  dialCtx: CanvasRenderingContext2D;
  dialTex: THREE.CanvasTexture;
  targetAngle: number;
  currentAngle: number;
}

export interface BuiltFactory {
  root: THREE.Group;
  animatedLights: AnimatedLightEntry[];
  lockerRigs: Map<string, LockerRig>;
  fuseMeshes: Map<string, THREE.Group>;
  batteryMeshes: Map<string, THREE.Group>;
  boltMeshes: Map<string, THREE.Group>;
  noteMeshes: Map<string, THREE.Mesh>;
  tapeRigs: Map<string, TapeRig>;
  breakerLever: THREE.Group;
  breakerSlotMats: THREE.MeshStandardMaterial[];
  breakerStatusMat: THREE.MeshStandardMaterial;
  gateLeft: THREE.Group;
  gateRight: THREE.Group;
  gateBeaconMat: THREE.MeshStandardMaterial;
  craneTrolley: THREE.Group;
  fanBlades: THREE.Group[];
  floorArrowMats: THREE.MeshBasicMaterial[];
  steamParticles: THREE.Points;
  steamData: Array<{
    ox: number;
    oy: number;
    oz: number;
    dx: number;
    dy: number;
    dz: number;
    life: number;
    maxLife: number;
    speed: number;
  }>;
  dustParticles: THREE.Points;
  smokeSprites: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    ox: number;
    oy: number;
    oz: number;
    baseScaleX: number;
    baseScaleY: number;
    baseOpacity: number;
    driftAmp: number;
    speed: number;
    phase: number;
  }>;
  sparkSystems: SparkSystem[];
  waterDrips: Array<{
    drop: THREE.Mesh;
    ripple: THREE.Mesh;
    rippleMat: THREE.MeshBasicMaterial;
    ceilY: number;
    phase: number;
    speed: number;
  }>;
  setTrenchBreak: (amt: number) => void;
  blastDoorRigs: Array<{
    id: string;
    panel: THREE.Group;
    beaconMat: THREE.MeshStandardMaterial;
    closedY: number;
    openY: number;
  }>;
  compartmentDoorRigs: Array<{
    id: string;
    pivotL: THREE.Group;
    pivotR: THREE.Group;
    ledMat: THREE.MeshStandardMaterial;
    openAmount: number;
    targetOpen: number;
  }>;
  valveRigs: Map<string, ValveRig>;
  updateValveDial: (id: string, value: number, matched: boolean) => void;
  clueLedMats: Map<string, THREE.MeshStandardMaterial>;
  puzzleResetLever: THREE.Group;
  puzzleConfirmLever: THREE.Group;
  puzzleConfirmLedMat: THREE.MeshStandardMaterial;
  relayRigs: Map<string, { lever: THREE.Group; ledMat: THREE.MeshStandardMaterial }>;
  puzzleSafeDoor: THREE.Group;
  puzzleSafeLedMat: THREE.MeshStandardMaterial;
  puzzleGearMesh: THREE.Group;
  puzzleMechGears: THREE.Group[];
  puzzleMechInsertedGear: THREE.Mesh;
  puzzleMechStatusMat: THREE.MeshStandardMaterial;
  secretSwitchLever: THREE.Group;
  secretSwitchLedMat: THREE.MeshStandardMaterial;
  secretDiskMesh: THREE.Group;
  descentBeaconMat: THREE.MeshStandardMaterial;
  trapPartMeshes: Map<string, THREE.Group>;
  installedPartMeshes: Map<string, THREE.Mesh>;
  pressRam: THREE.Group;
  pressArcGroup: THREE.Group;
  pressStatusMat: THREE.MeshStandardMaterial;
  pressBeaconMat: THREE.MeshStandardMaterial;
  pressFloorRingMat: THREE.MeshBasicMaterial;
  pressKillZoneMat: THREE.MeshBasicMaterial;
  pressStrobePivot: THREE.Group;
  pressGoreGroup: THREE.Group;
  pressRamBloodMat: THREE.MeshStandardMaterial;
  pressBloodBurst: THREE.Points;
  pressBloodBurstPos: Float32Array;
  pressBloodBurstVel: Float32Array;
  pressLight: THREE.PointLight;
  pressWorkLight: THREE.PointLight;
  pressLightEntry: AnimatedLightEntry;
  pressWorkLightEntry: AnimatedLightEntry;
  emberParticles: THREE.Points;
  emberData: Array<{ ox: number; oy: number; oz: number; life: number; maxLife: number; speed: number; drift: number }>;
  rotatingBeacons: Array<{ spinner: THREE.Group; speed: number; phase: number }>;
  craneHookSwing: THREE.Group;
  puddleZones: Array<{ x: number; z: number; rx: number; rz: number }>;
  grateZones: Array<{ x: number; z: number; rx: number; rz: number }>;
  steamValves: Array<{
    id: string;
    x: number;
    z: number;
    dirX: number;
    dirZ: number;
    wheel: THREE.Group;
    ledMat: THREE.MeshStandardMaterial;
    cloud: THREE.Mesh;
    cloudMat: THREE.MeshBasicMaterial;
    puffMats: THREE.MeshBasicMaterial[];
    barrierGroup: THREE.Group;
    cooldown: number;
    burstTimer: number;
  }>;
  cullables: Array<{
    obj: THREE.Object3D;
    x: number;
    z: number;
    maxDist2: number;
    touchMaxDist2: number;
  }>;
  cctvCameras: CctvCameraDef[];
  cctvConsole: { x: number; z: number };
  applyLoadedModels: (pack: ModelAssetPack) => void;
  dispose: () => void;
}

export function buildFactoryScene(
  map: FactoryMapData,
  mats: FactoryMaterialLibrary,
  isSoftwareGl: boolean,
): BuiltFactory {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];
  const signTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  // Progressive GLTF upgrade registries (colliders & gameplay remain instant and synchronous!)
  const modelUpgradeHooks: Array<(pack: ModelAssetPack) => void> = [];
  const cabinetFaceMats: THREE.MeshStandardMaterial[] = [];
  const cullables: BuiltFactory['cullables'] = [];
  const registerCullable = (
    obj: THREE.Object3D,
    x: number,
    z: number,
    desktopDist: number,
    touchDist: number,
  ) => {
    // Respect per-prop cull distances (tight for sub-meter high-poly tools, generous for large landmarks)
    const safeDesktop = Math.max(18, desktopDist);
    const safeTouch = Math.max(12, touchDist);
    obj.updateMatrixWorld(true);
    obj.traverse((child) => {
      child.matrixAutoUpdate = false;
    });
    cullables.push({
      obj,
      x,
      z,
      maxDist2: safeDesktop * safeDesktop,
      touchMaxDist2: safeTouch * safeTouch,
    });
  };
  const freezeStaticSubtree = (obj: THREE.Object3D) => {
    obj.updateMatrixWorld(true);
    obj.traverse((child) => {
      child.matrixAutoUpdate = false;
    });
  };
  let modelsApplied = false;

  // Shared high-craft PBR industrial materials (owned & disposed by FactoryMaterialLibrary)
  const machineGreenMat = mats.machineGreen;
  const valveRedMat = mats.valveRed;
  const copperMat = mats.copper;
  const brassMat = mats.brass;
  const rubberMat = mats.rubber;
  const woodMat = mats.woodPlank;
  const woodDarkMat = mats.woodDark;
  const craneYellowMat = mats.craneYellow;
  const ceramicMat = mats.ceramic;
  const gaugeFaceMat = mats.gaugeFace;
  const moltenSlagTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 148);
    grad.addColorStop(0, '#ffd46b');
    grad.addColorStop(0.35, '#ff731a');
    grad.addColorStop(0.7, '#c42e0c');
    grad.addColorStop(1, '#2b0d06');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Dark cooled volcanic slag crust plates floating across molten metal
    let seed = 413;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 42; i++) {
      const px = rand() * 256;
      const py = rand() * 256;
      const rx = 10 + rand() * 26;
      const ry = 6 + rand() * 18;
      ctx.fillStyle = `rgba(${28 + Math.round(rand() * 22)}, ${10 + Math.round(rand() * 10)}, 6, ${0.42 + rand() * 0.44})`;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    signTextures.push(tex);
    return tex;
  })();
  const ingotGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: moltenSlagTex,
      color: 0xffb36b,
      emissive: new THREE.Color(0xff5a18),
      emissiveMap: moltenSlagTex,
      emissiveIntensity: 2.35,
      roughness: 0.48,
      metalness: 0.35,
    }),
  );
  const railMat = mats.railYellow;
  const extinguisherRedMat = mats.extinguisherRed;
  const chromeMat = mats.chrome;
  const insulatorProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.12, 0.34),
    new THREE.Vector2(0.22, 0.46),
    new THREE.Vector2(0.11, 0.58),
    new THREE.Vector2(0.19, 0.7),
    new THREE.Vector2(0.1, 0.84),
    new THREE.Vector2(0.15, 0.94),
    new THREE.Vector2(0.05, 1.04),
    new THREE.Vector2(0.0, 1.04),
  ];
  const hvInsulatorGeo = trackGeo(new THREE.LatheGeometry(insulatorProfile, 14));

  // Helper returning exact local ceiling height for anchoring suspension rods
  const ceilingHeightAt = (x: number, z: number): number => {
    const cx = x / CELL_SIZE;
    const cz = z / CELL_SIZE;
    if (cx >= 10.4 && cx <= 18.6 && cz >= 9.6 && cz <= 22.6) {
      return MAIN_HALL_HEIGHT;
    }
    return WALL_HEIGHT;
  };

  // Helper to push AABB collider safely
  const addCollider = (x: number, z: number, hx: number, hz: number) => {
    map.propColliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });
  };

  // Rotation-aware AABB collider matching rotated local (hw along X, hd along Z)
  const addRotCollider = (x: number, z: number, hw: number, hd: number, rotY: number) => {
    const c = Math.abs(Math.cos(rotY));
    const s = Math.abs(Math.sin(rotY));
    addCollider(x, z, c * hw + s * hd, s * hw + c * hd);
  };

  // Grounding contact shadow disc helper
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const shadowDiscGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const addGroundShadow = (x: number, z: number, sx: number, sz: number) => {
    const s = new THREE.Mesh(shadowDiscGeo, shadowMat);
    s.rotation.x = -Math.PI / 2;
    s.scale.set(sx, sz, 1);
    s.position.set(x, 0.016, z);
    root.add(s);
  };

  // Helper: add vertical suspension rod/conduit from y0 to y1 with top flange
  const addSuspensionRod = (x: number, z: number, y0: number, y1: number, r = 0.032) => {
    const len = y1 - y0;
    if (len <= 0.05) return;
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, len, 6)), mats.steelDark);
    rod.position.set(x, y0 + len * 0.5, z);
    root.add(rod);
    const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 2.8, r * 2.8, 0.08, 8)), mats.steelRusted);
    flange.position.set(x, y1 - 0.04, z);
    root.add(flange);
  };

  // Load-time exact grounding helper (zero floating or sunk props after arbitrary rotation/scale!)
  const _groundBox = new THREE.Box3();
  const groundToY = (obj: THREE.Object3D, targetY: number) => {
    obj.updateMatrixWorld(true);
    _groundBox.setFromObject(obj);
    if (!_groundBox.isEmpty()) {
      obj.position.y += targetY - _groundBox.min.y;
      obj.updateMatrixWorld(true);
    }
  };
  const hasSolidWallBehind = (x: number, z: number, rotY: number, probe = 0.45) => {
    const bx = x - Math.sin(rotY) * probe;
    const bz = z - Math.cos(rotY) * probe;
    return map.isSolidWorld(bx, bz, 0.06);
  };

  // Helper: whisper-soft volumetric air haze ShaderMaterial (zero rigid paper-cone edges!)
  const makeVolumetricConeMat = (colorHex: number, peakOpacity: number): THREE.ShaderMaterial =>
    trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uOpacity: { value: peakOpacity },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vec3 n = normalize(vNormalView);
            vec3 v = normalize(vViewPos);
            float edgeFade = pow(abs(dot(n, v)), 4.6);
            float bottomFade = smoothstep(0.0, 0.72, vUv.y);
            float topFade = smoothstep(1.0, 0.62, vUv.y);
            float alpha = uOpacity * edgeFade * bottomFade * topFade;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );

  // --- 1. CONTINUOUS TILED WET CONCRETE FLOOR & CEILING ---
  const minCx = map.minCx ?? 0;
  const minCz = map.minCz ?? 0;
  const maxCx = minCx + map.width - 1;
  const maxCz = minCz + map.height - 1;
  const cellIdx = (cx: number, cz: number) => (cz - minCz) * map.width + (cx - minCx);
  const totalW = map.width * CELL_SIZE;
  const totalH = map.height * CELL_SIZE;
  const centerX = (minCx + maxCx) * CELL_SIZE * 0.5;
  const centerZ = (minCz + maxCz) * CELL_SIZE * 0.5;

  // Keep shared floor textures at repeat(1,1) so Prologue & Chase Tunnel tiles stay crisp;
  // bake main-hall tiling directly into floorGeo UVs below.
  const floorRepX = map.width * 0.92;
  const floorRepY = map.height * 0.92;

  // Cut a real 3D opening through the concrete floor slab for the South Lobby maintenance trench
  const trenchPos = map.cellToWorld(14.5, 30.8);
  const pitW = 4.2;
  const pitD = 2.6;
  const floorTotalW = totalW + 24;
  const floorTotalD = totalH + 24;
  const halfFW = floorTotalW * 0.5;
  const halfFD = floorTotalD * 0.5;

  const floorShape = new THREE.Shape();
  floorShape.moveTo(-halfFW, -halfFD);
  floorShape.lineTo(halfFW, -halfFD);
  floorShape.lineTo(halfFW, halfFD);
  floorShape.lineTo(-halfFW, halfFD);
  floorShape.closePath();

  // Under floorMesh.rotation.x = -PI/2: local (lx, ly) -> world (centerX + lx, centerZ - ly)
  const hx0 = trenchPos.x - pitW * 0.5 - centerX;
  const hx1 = trenchPos.x + pitW * 0.5 - centerX;
  const hy0 = centerZ - (trenchPos.z + pitD * 0.5);
  const hy1 = centerZ - (trenchPos.z - pitD * 0.5);
  const pitHole = new THREE.Path();
  pitHole.moveTo(hx0, hy0);
  pitHole.lineTo(hx0, hy1);
  pitHole.lineTo(hx1, hy1);
  pitHole.lineTo(hx1, hy0);
  pitHole.closePath();
  floorShape.holes.push(pitHole);

  const floorGeo = trackGeo(new THREE.ShapeGeometry(floorShape, 1));
  const fPos = floorGeo.getAttribute('position') as THREE.BufferAttribute;
  const fUv = floorGeo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const lx = fPos.getX(i);
    const ly = fPos.getY(i);
    fUv.setXY(i, ((lx + halfFW) / floorTotalW) * floorRepX, ((ly + halfFD) / floorTotalD) * floorRepY);
  }
  fUv.needsUpdate = true;

  const floorMesh = new THREE.Mesh(floorGeo, mats.floor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(centerX, 0, centerZ);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Exterior rain-slick asphalt beyond South Gate (extends far for street intro cutscene)
  mats.wetAsphalt.map!.repeat.set(22, 12);
  mats.wetAsphalt.normalMap!.repeat.set(22, 12);
  mats.wetAsphalt.roughnessMap!.repeat.set(22, 12);
  const yardGeo = trackGeo(new THREE.PlaneGeometry(220, 120));
  const yardMesh = new THREE.Mesh(yardGeo, mats.wetAsphalt);
  yardMesh.rotation.x = -Math.PI / 2;
  yardMesh.position.set(14.5 * CELL_SIZE, -0.02, (maxCz + 1) * CELL_SIZE + 46);
  yardMesh.receiveShadow = true;
  root.add(yardMesh);

  // Waffle-ribbed ceiling slab over Main Hall (bake UVs directly so shared mats.ceiling stays 1:1)
  const mainCeilRepX = map.width * 0.5;
  const mainCeilRepY = map.height * 0.5;
  const ceilGeo = trackGeo(new THREE.PlaneGeometry(totalW + 8, totalH + 8));
  const cUv = ceilGeo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < cUv.count; i++) {
    cUv.setXY(i, cUv.getX(i) * mainCeilRepX, cUv.getY(i) * mainCeilRepY);
  }
  cUv.needsUpdate = true;
  const ceilMesh = new THREE.Mesh(ceilGeo, mats.ceiling);
  ceilMesh.rotation.x = Math.PI / 2;
  ceilMesh.position.set(centerX, MAIN_HALL_HEIGHT, centerZ);
  root.add(ceilMesh);

  // --- 2. INSTANCED WALL BLOCKS BY ARCHITECTURAL ZONE ---
  const wallCellsTeal: Array<{ x: number; z: number; h: number }> = [];
  const wallCellsBrick: Array<{ x: number; z: number; h: number }> = [];
  const wallCellsConc: Array<{ x: number; z: number; h: number }> = [];

  const getNeighborZone = (cx: number, cz: number) => {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx >= minCx && nx <= maxCx && nz >= minCz && nz <= maxCz && !map.isWallCell(nx, nz)) {
        return map.zones[cellIdx(nx, nz)];
      }
    }
    return null;
  };

  for (let cz = minCz; cz <= maxCz; cz++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      if (!map.isWallCell(cx, cz)) continue;
      if (cz === maxCz && cx >= 13 && cx <= 16) continue;
      const nZone = getNeighborZone(cx, cz);
      if (!nZone) continue;
      const pos = map.cellToWorld(cx, cz);
      const isMainAdjacent = nZone === 'main_hall';
      const h = isMainAdjacent ? MAIN_HALL_HEIGHT : WALL_HEIGHT;
      if (nZone === 'boiler' || nZone === 'main_hall' || nZone === 'foundry' || nZone === 'compressor') {
        wallCellsBrick.push({ x: pos.x, z: pos.z, h });
      } else if (nZone === 'substation' || nZone === 'pump' || nZone === 'storage' || nZone === 'garage' || nZone === 'vent_hall') {
        wallCellsConc.push({ x: pos.x, z: pos.z, h });
      } else {
        wallCellsTeal.push({ x: pos.x, z: pos.z, h });
      }
    }
  }

  const dummy = new THREE.Object3D();

  const makeWallGeo = (h: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(CELL_SIZE, h, CELL_SIZE));
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const tileV = h / 4.2;
    for (let i = 0; i < uv.count; i++) {
      const faceIdx = Math.floor(i / 4);
      if (faceIdx !== 2 && faceIdx !== 3) {
        uv.setY(i, uv.getY(i) * tileV);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };

  const wallGeoLow = makeWallGeo(WALL_HEIGHT);
  const wallGeoTall = makeWallGeo(MAIN_HALL_HEIGHT);
  // Keep teal peeling-paint dado strictly on the lower half of wall segments (no awkward doubled mid-wall stripes)
  const wallGeoTealSingle = trackGeo(new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE));
  const baseGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.12, 0.44, CELL_SIZE + 0.12));
  const dadoGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.06, 0.1, CELL_SIZE + 0.06));
  const crownGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.14, 0.28, CELL_SIZE + 0.14));

  const addWallBatch = (
    list: Array<{ x: number; z: number; h: number }>,
    mat: THREE.Material,
    lowGeo: THREE.BufferGeometry = wallGeoLow,
  ) => {
    if (list.length === 0) return;
    const lows = list.filter((c) => c.h <= WALL_HEIGHT + 0.5);
    const talls = list.filter((c) => c.h > WALL_HEIGHT + 0.5);

    const emitGroup = (subset: Array<{ x: number; z: number; h: number }>, geo: THREE.BufferGeometry) => {
      if (subset.length === 0) return;
      const mesh = new THREE.InstancedMesh(geo, mat, subset.length);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;

      const baseMesh = new THREE.InstancedMesh(baseGeo, mats.steelDark, subset.length);
      const dadoMesh = new THREE.InstancedMesh(dadoGeo, mats.steelRusted, subset.length);
      const crownMesh = new THREE.InstancedMesh(crownGeo, mats.steelRusted, subset.length);

      subset.forEach((cell, i) => {
        dummy.position.set(cell.x, cell.h * 0.5, cell.z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, 0.22, cell.z);
        dummy.updateMatrix();
        baseMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, 1.55, cell.z);
        dummy.updateMatrix();
        dadoMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, cell.h - 0.14, cell.z);
        dummy.updateMatrix();
        crownMesh.setMatrixAt(i, dummy.matrix);
      });
      [mesh, baseMesh, dadoMesh, crownMesh].forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
        root.add(m);
      });
    };

    emitGroup(lows, lowGeo);
    emitGroup(talls, wallGeoTall);
  };

  addWallBatch(wallCellsTeal, mats.wallTeal, wallGeoTealSingle);
  addWallBatch(wallCellsBrick, mats.wallBrick);
  addWallBatch(wallCellsConc, mats.wallConcrete);

  // --- 2B. HIGH-POLY INSTANCED ARCHITECTURAL WALL RELIEF (Alien: Isolation ribbed steel industrial look!) ---
  {
    interface WallFace {
      wx: number;
      wz: number;
      nx: number;
      nz: number;
      rotY: number;
      h: number;
      zone: string;
    }
    const faces: WallFace[] = [];
    const faceDirs = [
      { dx: 1, dz: 0, rotY: Math.PI / 2 },
      { dx: -1, dz: 0, rotY: -Math.PI / 2 },
      { dx: 0, dz: 1, rotY: 0 },
      { dx: 0, dz: -1, rotY: Math.PI },
    ];
    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        if (!map.isWallCell(cx, cz)) continue;
        if (cz === maxCz && cx >= 13 && cx <= 16) continue;
        const pos = map.cellToWorld(cx, cz);
        for (const d of faceDirs) {
          const nx = cx + d.dx;
          const nz = cz + d.dz;
          if (nx < minCx || nx > maxCx || nz < minCz || nz > maxCz) continue;
          if (map.isWallCell(nx, nz)) continue;
          const nZone = map.zones[cellIdx(nx, nz)];
          const h = nZone === 'main_hall' ? MAIN_HALL_HEIGHT : WALL_HEIGHT;
          faces.push({
            wx: pos.x + d.dx * (CELL_SIZE * 0.5),
            wz: pos.z + d.dz * (CELL_SIZE * 0.5),
            nx: d.dx,
            nz: d.dz,
            rotY: d.rotY,
            h,
            zone: nZone,
          });
        }
      }
    }

    // 1. Beveled vertical steel H-channel wall pilasters (every exposed interior wall seam!)
    const pilShape = new THREE.Shape();
    pilShape.moveTo(-0.18, 0);
    pilShape.lineTo(0.18, 0);
    pilShape.lineTo(0.18, 0.08);
    pilShape.lineTo(0.08, 0.08);
    pilShape.lineTo(0.08, 0.16);
    pilShape.lineTo(0.14, 0.16);
    pilShape.lineTo(0.14, 0.22);
    pilShape.lineTo(-0.14, 0.22);
    pilShape.lineTo(-0.14, 0.16);
    pilShape.lineTo(-0.08, 0.16);
    pilShape.lineTo(-0.08, 0.08);
    pilShape.lineTo(-0.18, 0.08);
    pilShape.closePath();
    const pilGeo = trackGeo(
      new THREE.ExtrudeGeometry(pilShape, {
        depth: 1.0,
        bevelEnabled: false,
        curveSegments: 1,
      }),
    );
    pilGeo.rotateX(-Math.PI / 2); // extrudes vertically along +Y from 0..1
    pilGeo.rotateY(Math.PI); // flips flange protrusion to +Z so ribs project into the room!

    const pilCount = faces.length;
    if (pilCount > 0) {
      const pilInst = new THREE.InstancedMesh(pilGeo, mats.steelDark, pilCount);
      pilInst.receiveShadow = true;

      // 2. Twin horizontal steel conduit pipes along interior walls
      const wallConduitGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, CELL_SIZE, 8));
      const conduitInst = new THREE.InstancedMesh(wallConduitGeo, mats.steelRusted, pilCount * 2);

      // 3. Bolted pipe clamp collars
      const clampGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.02, 6, 8));
      const clampInst = new THREE.InstancedMesh(clampGeo, mats.steelDark, pilCount * 2);

      // 4. Hex anchor bolts along wall dado rail + baseboard
      const hexBoltGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.065, 6));
      hexBoltGeo.rotateX(Math.PI / 2);
      const boltInst = new THREE.InstancedMesh(hexBoltGeo, chromeMat, pilCount * 2);

      // Keep the Sector-0 south wall panel directly behind the framed portrait clean (no beam/conduits piercing photo)
      const isBehindSector0Photo = (f: typeof faces[number]) =>
        f.nz < -0.5 &&
        Math.abs(f.wz - 30.5 * CELL_SIZE) < 0.3 &&
        Math.abs(f.wx - map.secretDisk.x) < 2.6;

      // Also catch neighbor-face corner pilasters that land directly over the portrait width!
      const isPilasterOverSector0Photo = (px: number, wz: number, nz: number) =>
        nz < -0.5 &&
        Math.abs(wz - 30.5 * CELL_SIZE) < 0.3 &&
        Math.abs(px - map.secretDisk.x) < 1.35;

      // 5. Recessed louvered steel vent grilles on periodic interior faces
      const ventIndices: number[] = [];
      for (let i = 0; i < faces.length; i++) {
        if (isBehindSector0Photo(faces[i])) continue;
        if ((i * 7 + Math.round(faces[i].wx)) % 3 === 0) {
          ventIndices.push(i);
        }
      }
      const ventFrameGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.62, 0.1));
      const ventSlatGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.048, 0.095));
      const ventFrameInst = new THREE.InstancedMesh(
        ventFrameGeo,
        mats.steelDark,
        Math.max(1, ventIndices.length),
      );
      const ventSlatInst = new THREE.InstancedMesh(
        ventSlatGeo,
        mats.steelRusted,
        Math.max(1, ventIndices.length * 4),
      );

      let ci = 0;
      let bi = 0;
      let li = 0;
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        const sideX = f.nz;
        const sideZ = -f.nx;

        if (isBehindSector0Photo(f)) {
          dummy.scale.set(0, 0, 0);
          dummy.position.set(f.wx, -10, f.wz);
          dummy.updateMatrix();
          pilInst.setMatrixAt(i, dummy.matrix);
          conduitInst.setMatrixAt(ci, dummy.matrix);
          clampInst.setMatrixAt(ci, dummy.matrix);
          ci++;
          conduitInst.setMatrixAt(ci, dummy.matrix);
          clampInst.setMatrixAt(ci, dummy.matrix);
          ci++;
          boltInst.setMatrixAt(bi++, dummy.matrix);
          boltInst.setMatrixAt(bi++, dummy.matrix);
          continue;
        }

        // Pilaster positioned at corner edge of wall segment so panels look modular & riveted
        const pilX = f.wx + sideX * (CELL_SIZE * 0.48);
        const pilZ = f.wz + sideZ * (CELL_SIZE * 0.48);
        if (isPilasterOverSector0Photo(pilX, f.wz, f.nz)) {
          dummy.scale.set(0, 0, 0);
          dummy.position.set(pilX, -10, pilZ);
        } else {
          dummy.position.set(pilX, 0.42, pilZ);
          dummy.rotation.set(0, f.rotY, 0);
          dummy.scale.set(1, f.h - 0.64, 1);
        }
        dummy.updateMatrix();
        pilInst.setMatrixAt(i, dummy.matrix);

        // Twin horizontal steel conduits at y=2.62 and y=2.84
        for (const cy of [2.62, 2.84]) {
          dummy.position.set(f.wx + f.nx * 0.085, cy, f.wz + f.nz * 0.085);
          dummy.rotation.set(0, f.rotY, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          conduitInst.setMatrixAt(ci, dummy.matrix);

          dummy.position.set(
            f.wx + f.nx * 0.085 + sideX * (cy < 2.7 ? -0.9 : 0.9),
            cy,
            f.wz + f.nz * 0.085 + sideZ * (cy < 2.7 ? -0.9 : 0.9),
          );
          dummy.rotation.set(0, f.rotY + Math.PI / 2, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          clampInst.setMatrixAt(ci, dummy.matrix);
          ci++;
        }

        // Hex anchor bolts riveted onto dado rail & baseboard
        for (const off of [-1.05, 1.05]) {
          const by = off < 0 ? 1.55 : 0.24;
          dummy.position.set(
            f.wx + f.nx * 0.068 + sideX * off,
            by,
            f.wz + f.nz * 0.068 + sideZ * off,
          );
          dummy.rotation.set(0, f.rotY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          boltInst.setMatrixAt(bi++, dummy.matrix);
        }
      }

      ventIndices.forEach((fi, vi) => {
        const f = faces[fi];
        dummy.position.set(f.wx + f.nx * 0.055, 3.65, f.wz + f.nz * 0.055);
        dummy.rotation.set(0, f.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ventFrameInst.setMatrixAt(vi, dummy.matrix);
        for (let s = 0; s < 4; s++) {
          const sy = 3.45 + s * 0.13;
          dummy.position.set(f.wx + f.nx * 0.095, sy, f.wz + f.nz * 0.095);
          dummy.rotation.set(0, f.rotY, 0);
          dummy.rotateX(0.42);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          ventSlatInst.setMatrixAt(li++, dummy.matrix);
        }
      });

      [pilInst, conduitInst, clampInst, boltInst, ventFrameInst, ventSlatInst].forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
        root.add(m);
      });

      // 6. Single-draw-call baked floor-wall Ambient Occlusion shadow crease along every wall base!
      const aoCanvas = document.createElement('canvas');
      aoCanvas.width = 16;
      aoCanvas.height = 64;
      const aoCtx = aoCanvas.getContext('2d');
      if (aoCtx) {
        const g = aoCtx.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0.0, 'rgba(2, 4, 6, 0.72)');
        g.addColorStop(0.32, 'rgba(2, 4, 6, 0.34)');
        g.addColorStop(1.0, 'rgba(2, 4, 6, 0.0)');
        aoCtx.fillStyle = g;
        aoCtx.fillRect(0, 0, 16, 64);
      }
      const aoTex = new THREE.CanvasTexture(aoCanvas);
      signTextures.push(aoTex);
      aoTex.colorSpace = THREE.SRGBColorSpace;
      const aoGeo = trackGeo(new THREE.PlaneGeometry(CELL_SIZE + 0.16, 1.48));
      aoGeo.rotateX(-Math.PI / 2);
      aoGeo.translate(0, 0, 0.74); // extends outward from wall edge (+Z)
      const aoMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: aoTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      const aoInst = new THREE.InstancedMesh(aoGeo, aoMat, pilCount);
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        dummy.position.set(f.wx + f.nx * 0.02, 0.022, f.wz + f.nz * 0.02);
        dummy.rotation.set(0, f.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        aoInst.setMatrixAt(i, dummy.matrix);
      }
      aoInst.instanceMatrix.needsUpdate = true;
      aoInst.computeBoundingSphere();
      root.add(aoInst);
    }
  }

  // Lower ceiling slabs over side wings — world-meter UVs prevent stretched waffle moiré!
  const ceilRepX = map.width * 0.5;
  const ceilRepZ = map.height * 0.5;
  const addRoofSlab = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const p0 = map.cellToWorld(x0, z0);
    const p1 = map.cellToWorld(x1, z1);
    const w = p1.x - p0.x + CELL_SIZE;
    const d = p1.z - p0.z + CELL_SIZE;
    const geo = trackGeo(new THREE.BoxGeometry(w, 0.35, d));
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const scaleU = (w / (totalW + 8)) * ceilRepX;
    const scaleV = (d / (totalH + 8)) * ceilRepZ;
    for (let i = 0; i < uv.count; i++) {
      // Scale BoxGeometry face UVs proportionally to Main Hall slab so tile size matches everywhere!
      uv.setXY(i, uv.getX(i) * scaleU, uv.getY(i) * scaleV);
    }
    uv.needsUpdate = true;
    const slab = new THREE.Mesh(geo, mats.ceiling);
    slab.position.set((p0.x + p1.x) * 0.5, y + 0.175, (p0.z + p1.z) * 0.5);
    root.add(slab);
  };
  addRoofSlab(1, 1, 9, 32, WALL_HEIGHT);
  addRoofSlab(20, 1, 28, 32, WALL_HEIGHT);
  addRoofSlab(10, 1, 19, 9, WALL_HEIGHT);
  addRoofSlab(10, 23, 19, 32, WALL_HEIGHT);
  // Middle Puzzle Wing, Expanded East Wing & Deep Descent Shaft roof slabs
  addRoofSlab(29, 1, 61, 32, WALL_HEIGHT);
  // Enlarged West, North & East wings (seals every new room flush at WALL_HEIGHT!)
  addRoofSlab(minCx, minCz, 0, maxCz, WALL_HEIGHT);
  addRoofSlab(1, minCz, maxCx, 0, WALL_HEIGHT);
  addRoofSlab(62, 1, maxCx, maxCz, WALL_HEIGHT);

  // Heavy exposed ceiling cross-ribs across corridors & wings for architectural depth
  const beamGeoZ = trackGeo(new THREE.BoxGeometry(0.32, 0.42, 24));
  const beamDefs: Array<[number, number, number]> = [
    // Core wings (col, row, scaleZ)
    [4.5, 3.5, 1.35],
    [4.5, 6.5, 1.35],
    [4.5, 13.5, 1.35],
    [4.5, 17.5, 1.35],
    [4.5, 21.0, 1.35],
    [14.5, 26.5, 1.55],
    [14.5, 29.5, 1.55],
    [24.5, 13.5, 1.35],
    [24.5, 17.5, 1.35],
    [24.5, 21.0, 1.35],
    // New West & North rooms
    [-7.5, 14.0, 1.45],
    [-7.5, 18.0, 1.45],
    [-7.5, 4.5, 1.45],
    [-1.0, -5.0, 1.15],
    [16.5, -5.0, 1.15],
    [29.0, -5.0, 1.15],
    [-6.0, 27.0, 1.25],
    // New East rooms
    [51.0, -4.0, 1.15],
    [65.5, 4.5, 1.6],
    [65.5, 8.5, 1.6],
    [65.0, 16.8, 1.55],
  ];
  const wingBeamInst = new THREE.InstancedMesh(beamGeoZ, mats.steelDark, beamDefs.length);
  for (let i = 0; i < beamDefs.length; i++) {
    const [bc, br, bs] = beamDefs[i];
    dummy.position.set(bc * CELL_SIZE, WALL_HEIGHT - 0.21, br * CELL_SIZE);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.scale.set(1, 1, bs);
    dummy.updateMatrix();
    wingBeamInst.setMatrixAt(i, dummy.matrix);
  }
  wingBeamInst.instanceMatrix.needsUpdate = true;
  wingBeamInst.computeBoundingSphere();
  root.add(wingBeamInst);

  // --- 3. MULTI-PART I-BEAM PILLARS, PRATT TRUSSES & OVERHEAD BRIDGE CRANE ---
  for (const pil of map.pillars) {
    const h = pil.tall ? MAIN_HALL_HEIGHT : WALL_HEIGHT;
    const g = new THREE.Group();
    g.position.set(pil.x, 0, pil.z);

    // Chamfered concrete plinth + steel baseplate + 4 anchor bolts
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.82, 1.16)), mats.hazard);
    plinth.position.y = 0.41;
    plinth.receiveShadow = true;
    g.add(plinth);
    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.08, 0.92)), mats.steelDark);
    basePlate.position.y = 0.86;
    g.add(basePlate);
    for (const bx of [-0.34, 0.34]) {
      for (const bz of [-0.34, 0.34]) {
        const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 6)), chromeMat);
        bolt.position.set(bx, 0.92, bz);
        g.add(bolt);
      }
    }

    // Flanged I-beam shaft
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, h - 0.86, 0.38)), mats.steelRusted);
    core.position.y = 0.86 + (h - 0.86) * 0.5;
    core.castShadow = !isSoftwareGl;
    g.add(core);
    for (const sz of [-0.21, 0.21]) {
      const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, h - 0.86, 0.09)), mats.steelDark);
      flange.position.set(0, 0.86 + (h - 0.86) * 0.5, sz);
      g.add(flange);
    }
    // Horizontal stiffener gusset collars every 2.8m
    for (let gy = 2.6; gy < h - 1.2; gy += 2.8) {
      const stiff = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.1, 0.56)), mats.steelRusted);
      stiff.position.y = gy;
      g.add(stiff);
    }
    // Top capital haunch seated flush against ceiling
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.36, 0.9)), mats.steelDark);
    cap.position.y = h - 0.18;
    g.add(cap);

    // Crane runway corbel bracket on tall Main Hall pillars
    if (pil.tall) {
      const dirIn = pil.x < 14.5 * CELL_SIZE ? 1 : -1;
      const corbel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.5, 0.55)), mats.steelDark);
      corbel.position.set(dirIn * 0.45, MAIN_HALL_HEIGHT - 2.95, 0);
      g.add(corbel);
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.2)), mats.steelRusted);
      brace.position.set(dirIn * 0.35, MAIN_HALL_HEIGHT - 3.35, 0);
      brace.rotation.z = dirIn * 0.72;
      g.add(brace);
    }

    root.add(g);
    addGroundShadow(pil.x, pil.z, 2.2, 2.2);
    addCollider(pil.x, pil.z, 0.58, 0.58);
  }

  // Continuous steel crane runway girders connecting Main Hall pillars (so crane beam sits ON rails!)
  for (const cx of [12.0, 17.0]) {
    const dirIn = cx < 14.5 ? 0.45 : -0.45;
    const girder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.56, 48)), mats.steelDark);
    girder.position.set(cx * CELL_SIZE + dirIn, MAIN_HALL_HEIGHT - 2.45, 16.0 * CELL_SIZE);
    root.add(girder);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 48)), chromeMat);
    rail.position.set(cx * CELL_SIZE + dirIn, MAIN_HALL_HEIGHT - 2.12, 16.0 * CELL_SIZE);
    root.add(rail);
  }

  // Towering Pratt steel roof trusses across Главный цех (anchored to side walls!)
  const trussSpan = 17.0 * CELL_SIZE - 12.0 * CELL_SIZE + 8;
  for (let cz = 11; cz <= 21; cz += 2.5) {
    const zPos = cz * CELL_SIZE;
    const chordBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussSpan, 0.32, 0.4)), mats.steelDark);
    chordBot.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.5, zPos);
    const chordTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussSpan, 0.28, 0.36)), mats.steelDark);
    chordTop.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 0.18, zPos);
    root.add(chordBot, chordTop);

    let flip = 1;
    for (let cx = 11.2; cx <= 17.8; cx += 1.32) {
      const vert = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.34, 0.16)), mats.steelDark);
      vert.position.set(cx * CELL_SIZE, MAIN_HALL_HEIGHT - 0.84, zPos);
      root.add(vert);
      if (cx < 17.2) {
        const diag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 1.78, 0.13)), mats.steelRusted);
        diag.position.set((cx + 0.66) * CELL_SIZE, MAIN_HALL_HEIGHT - 0.84, zPos);
        diag.rotation.z = flip * 0.78;
        root.add(diag);
        flip *= -1;
      }
    }
  }

  // Overhead yellow double-girder bridge crane resting directly ON runway rails!
  const craneW = (17.0 - 12.0) * CELL_SIZE;
  const craneGroup = new THREE.Group();
  craneGroup.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.65, 15.8 * CELL_SIZE);
  for (const dz of [-0.55, 0.55]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(craneW + 0.8, 0.78, 0.32)), craneYellowMat);
    beam.position.z = dz;
    beam.castShadow = !isSoftwareGl;
    craneGroup.add(beam);
  }
  for (const sx of [-craneW * 0.5 + 0.45, craneW * 0.5 - 0.45]) {
    const endTruck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.65, 2.2)), mats.steelDark);
    endTruck.position.set(sx, -0.22, 0);
    craneGroup.add(endTruck);
  }
  // Operator cab suspended from crane beam
  const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.65, 1.4)), craneYellowMat);
  cab.position.set(-craneW * 0.34, -1.2, 0.9);
  craneGroup.add(cab);
  const cabWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.75, 1.44)), mats.glassDirty);
  cabWin.position.set(-craneW * 0.34, -0.95, 0.9);
  craneGroup.add(cabWin);
  root.add(craneGroup);

  const craneTrolley = new THREE.Group();
  craneTrolley.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.65, 15.8 * CELL_SIZE);
  const trolleyBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.72, 1.5)), mats.steelDark);
  trolleyBox.position.y = 0.2;
  craneTrolley.add(trolleyBox);
  const winchDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 14)), mats.steelRusted);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.y = 0.42;
  craneTrolley.add(winchDrum);
  const craneHookSwing = new THREE.Group();
  craneHookSwing.position.set(0, 0.2, 0);
  for (const dx of [-0.22, 0.22]) {
    const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 5.4, 6)), mats.steelDark);
    cable.position.set(dx, -2.7, 0);
    craneHookSwing.add(cable);
  }
  const hookBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.72, 0.42)), mats.hazard);
  hookBlock.position.y = -5.45;
  craneHookSwing.add(hookBlock);
  const hookTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.06, 8, 16, Math.PI * 1.45)),
    mats.steelDark,
  );
  hookTorus.position.y = -6.02;
  hookTorus.rotation.z = Math.PI * 0.78;
  craneHookSwing.add(hookTorus);
  // Hanging heavy steel chains dangling asymmetrically from the hook block
  const chainLinkGeo = trackGeo(new THREE.TorusGeometry(0.075, 0.022, 6, 10));
  for (const side of [-0.22, 0.22]) {
    const linkCount = side < 0 ? 7 : 5;
    for (let li = 0; li < linkCount; li++) {
      const link = new THREE.Mesh(chainLinkGeo, mats.steelRusted);
      link.position.set(side, -5.88 - li * 0.14, 0);
      if (li % 2 === 1) link.rotation.y = Math.PI / 2;
      craneHookSwing.add(link);
    }
  }
  craneTrolley.add(craneHookSwing);
  root.add(craneTrolley);

  // Concrete clerestory backing wall bridging lower corridor roof (y=7.4) to Main Hall ceiling (y=11.2)
  // so high industrial windows are physically anchored instead of floating in dark void!
  const clerestoryWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, MAIN_HALL_HEIGHT - WALL_HEIGHT + 0.1, 13.5 * CELL_SIZE)),
    mats.wallConcrete,
  );
  clerestoryWall.position.set(10.3 * CELL_SIZE, (MAIN_HALL_HEIGHT + WALL_HEIGHT) * 0.5, 16.5 * CELL_SIZE);
  root.add(clerestoryWall);

  // High clerestory windows with steel mullions & whisper-soft moonlight shafts
  const shaftMat = makeVolumetricConeMat(0x5c82a8, 0.028);
  for (let i = 0; i < 3; i++) {
    const zPos = (12.5 + i * 3.8) * CELL_SIZE;
    const wg = new THREE.Group();
    wg.position.set(10.52 * CELL_SIZE, 9.25, zPos);
    wg.rotation.y = Math.PI / 2;
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.5, 2.2)), mats.glassDirty);
    wg.add(pane);
    const frameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.7, 0.18, 0.24)), mats.steelDark);
    frameT.position.y = 1.1;
    const frameB = frameT.clone();
    frameB.position.y = -1.1;
    wg.add(frameT, frameB);
    for (let mx = -2.75; mx <= 2.75; mx += 1.375) {
      const mul = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.3, 0.18)), mats.steelDark);
      mul.position.x = mx;
      wg.add(mul);
    }
    root.add(wg);

    const shaft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 13.0, 20, 1, true)), shaftMat);
    shaft.position.set(12.2 * CELL_SIZE, 4.9, zPos);
    shaft.rotation.z = Math.PI * 0.16;
    root.add(shaft);
  }

  // Overhead grated steel catwalk bridge spanning north end of Main Hall (with yellow railings, columns & caged ladder!)
  {
    const catZ = 11.8 * CELL_SIZE;
    const catY = 5.45;
    const xMin = 10.55 * CELL_SIZE;
    const xMax = 18.45 * CELL_SIZE;
    const span = xMax - xMin;
    const catX = (xMin + xMax) * 0.5;
    const catGroup = new THREE.Group();
    catGroup.position.set(catX, catY, catZ);

    // Side I-beam stringers
    for (const sz of [-0.95, 0.95]) {
      const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.24, 0.12)), mats.steelDark);
      stringer.position.set(0, -0.06, sz);
      catGroup.add(stringer);
      // Yellow safety handrail top + mid + toe-board
      const topR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.07, 0.07)), railMat);
      topR.position.set(0, 1.08, sz);
      const midR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.055, 0.055)), railMat);
      midR.position.set(0, 0.58, sz);
      const toe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.14, 0.05)), railMat);
      toe.position.set(0, 0.09, sz);
      catGroup.add(topR, midR, toe);
      const postCount = 14;
      for (let i = 0; i <= postCount; i++) {
        const px = -span * 0.5 + (i / postCount) * span;
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 1.12, 0.065)), railMat);
        post.position.set(px, 0.56, sz);
        catGroup.add(post);
      }
    }
    // Instanced grated steel walkway deck slats
    const slatCount = 38;
    const slatGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.06, 1.84));
    const slats = new THREE.InstancedMesh(slatGeo, mats.steelRusted, slatCount);
    for (let i = 0; i < slatCount; i++) {
      dummy.position.set(-span * 0.49 + (i / (slatCount - 1)) * span * 0.98, 0.02, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slats.setMatrixAt(i, dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    slats.computeBoundingSphere();
    catGroup.add(slats);

    // Side structural cross-braces & wall-anchored support columns descending flush to floor
    for (const sx of [-span * 0.48, span * 0.48]) {
      for (const sz of [-0.9, 0.9]) {
        const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, catY, 0.22)), mats.steelDark);
        col.position.set(sx, -catY * 0.5, sz);
        catGroup.add(col);
        const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.42)), mats.steelRusted);
        plate.position.set(sx, -catY + 0.04, sz);
        catGroup.add(plate);
      }
    }
    // Overhead hanger rods tying catwalk up into Main Hall roof trusses
    for (const hx of [-span * 0.28, 0, span * 0.28]) {
      addSuspensionRod(catX + hx, catZ - 0.92, catY + 0.08, MAIN_HALL_HEIGHT - 1.5, 0.036);
      addSuspensionRod(catX + hx, catZ + 0.92, catY + 0.08, MAIN_HALL_HEIGHT - 1.5, 0.036);
    }
    // Vertical steel access ladder descending along the west side wall column
    const ladX = -span * 0.455;
    for (const lz of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, catY + 0.75, 0.055)), craneYellowMat);
      rail.position.set(ladX, -catY * 0.5 + 0.35, lz);
      catGroup.add(rail);
    }
    const rungGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6));
    const rungCount = 15;
    const rungs = new THREE.InstancedMesh(rungGeo, mats.steelRusted, rungCount);
    for (let i = 0; i < rungCount; i++) {
      dummy.position.set(ladX, -catY + 0.35 + i * 0.38, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rungs.setMatrixAt(i, dummy.matrix);
    }
    rungs.instanceMatrix.needsUpdate = true;
    rungs.computeBoundingSphere();
    catGroup.add(rungs);
    // Safety cage hoops around upper half of ladder
    for (const cy of [-2.4, -1.6, -0.8, 0.0]) {
      const hoop = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.42, 0.022, 6, 12, Math.PI * 1.15)),
        craneYellowMat,
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.rotation.z = -Math.PI * 0.075;
      hoop.position.set(ladX + 0.32, cy, 0);
      catGroup.add(hoop);
    }
    root.add(catGroup);
    // Solid colliders for catwalk floor columns & west access ladder so player cannot walk through steel posts
    for (const sx of [-span * 0.48, span * 0.48]) {
      for (const sz of [-0.9, 0.9]) {
        addCollider(catX + sx, catZ + sz, 0.24, 0.24);
      }
    }
    addCollider(catX + ladX + 0.14, catZ, 0.28, 0.36);
  }

  // Overhead steel cable trays loaded with armored power cables running down Main Hall walls
  for (const side of [-1, 1]) {
    const trayX = (side < 0 ? 10.68 : 18.32) * CELL_SIZE;
    const trayZStart = 10.8 * CELL_SIZE;
    const trayZEnd = 22.1 * CELL_SIZE;
    const trayLen = trayZEnd - trayZStart;
    const trayZMid = (trayZStart + trayZEnd) * 0.5;
    const trayY = 5.15;

    const trayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.06, trayLen)), mats.steelRusted);
    trayBase.position.set(trayX, trayY, trayZMid);
    root.add(trayBase);
    for (const sx of [-0.26, 0.26]) {
      const lip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.14, trayLen)), mats.steelDark);
      lip.position.set(trayX + sx, trayY + 0.06, trayZMid);
      root.add(lip);
    }
    // 3 bundled armored cables resting inside tray
    for (const cx of [-0.14, 0.0, 0.14]) {
      const cable = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, trayLen, 6)),
        cx === 0 ? copperMat : rubberMat,
      );
      cable.rotation.x = Math.PI / 2;
      cable.position.set(trayX + cx, trayY + 0.08, trayZMid);
      root.add(cable);
    }
    // Periodic ceiling hanger rods supporting the cable tray
    for (let z = trayZStart + 1.5; z < trayZEnd - 1.0; z += 6.0) {
      addSuspensionRod(trayX + side * -0.18, z, trayY + 0.06, MAIN_HALL_HEIGHT - 0.1, 0.028);
    }
  }

  // Hanging chains anchored to ceiling trusses with forged steel anchor plates & hooks!
  const chainSpots: Array<[number, number, number]> = [
    [12.8, 12.2, 4.4], [16.2, 12.2, 3.8], [13.4, 16.5, 5.0],
    [15.6, 16.8, 4.1], [12.5, 19.6, 4.5], [16.4, 19.8, 3.8],
  ];
  chainSpots.forEach(([cx, cz, len]) => {
    const p = map.cellToWorld(cx, cz);
    const topY = MAIN_HALL_HEIGHT - 1.5;
    addSuspensionRod(p.x, p.z, topY - len, topY, 0.036);
    const hook = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.16, 0.038, 8, 12, Math.PI * 1.4)),
      mats.steelRusted,
    );
    hook.position.set(p.x, topY - len - 0.14, p.z);
    hook.rotation.z = Math.PI * 0.78;
    root.add(hook);
  });

  // (Old hard-edged metallic circle puddles replaced by soft organic puddle decals + drips in section 12)

  // Spinning industrial exhaust fans MOUNTED STRICTLY FLUSH ON SOLID WALLS!
  const fanBlades: THREE.Group[] = [];
  const addExhaustFanWorld = (wx: number, wz: number, y: number, rotY: number) => {
    const housing = new THREE.Group();
    housing.position.set(wx, y, wz);
    housing.rotation.y = rotY;
    // Heavy bolted wall flange backing
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 2.65, 0.14)), mats.steelDark);
    plate.position.z = 0.02;
    housing.add(plate);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.14, 10, 22)), mats.steelRusted);
    ring.position.z = 0.14;
    housing.add(ring);
    const back = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.06, 18)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x040709 })),
    );
    back.position.z = 0.1;
    housing.add(back);
    const rotor = new THREE.Group();
    rotor.position.z = 0.18;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.92, 0.045)), mats.steelRusted);
      blade.rotation.z = a;
      blade.position.set(-Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0);
      blade.rotation.y = 0.34;
      rotor.add(blade);
    }
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 12)), mats.hazard);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    housing.add(rotor);
    // Protective wire guard bars
    for (const ang of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.24, 6)), mats.steelDark);
      bar.rotation.z = ang;
      bar.position.z = 0.29;
      housing.add(bar);
    }
    root.add(housing);
    fanBlades.push(rotor);
  };
  // Verified solid wall coordinates: West wall face x = 2.0, East wall face x = 114.0, North face of wall row 23 z = 90.0
  addExhaustFanWorld(2.02, 16.5 * CELL_SIZE, 4.7, Math.PI / 2);     // Boiler west wall
  addExhaustFanWorld(2.02, 4.5 * CELL_SIZE, 4.6, Math.PI / 2);      // Pump west wall
  addExhaustFanWorld(113.98, 12.6 * CELL_SIZE, 4.7, -Math.PI / 2);  // RMC east wall (north of chase door)
  addExhaustFanWorld(113.98, 5.0 * CELL_SIZE, 4.6, -Math.PI / 2);   // Storage east wall
  addExhaustFanWorld(11.6 * CELL_SIZE, 89.98, 4.7, Math.PI);        // Main Hall south-west wall block (11..12, 23)
  addExhaustFanWorld(17.4 * CELL_SIZE, 89.98, 4.7, Math.PI);        // Main Hall south-east wall block (17..18, 23)

  // --- 4. OVERHEAD PIPING WITH CEILING HANGERS & BOLTED FLANGES ---
  const flangeGeo = trackGeo(new THREE.CylinderGeometry(1.38, 1.38, 0.14, 24));
  const addPipeRun = (ax: number, az: number, bx: number, bz: number, y: number, r: number, mat: THREE.Material) => {
    const len = Math.hypot(bx - ax, bz - az);
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, len, 22)), mat);
    pipe.position.set((ax + bx) * 0.5, y, (az + bz) * 0.5);
    if (alongX) pipe.rotation.z = Math.PI / 2;
    else pipe.rotation.x = Math.PI / 2;
    root.add(pipe);

    const steps = Math.max(2, Math.floor(len / 7.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const ceilY = ceilingHeightAt(px, pz);
      addSuspensionRod(px, pz, y + r * 0.9, ceilY, 0.036);
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r * 1.18, 0.032, 10, 20)), mats.steelDark);
      collar.position.set(px, y, pz);
      if (alongX) collar.rotation.y = Math.PI / 2;
      root.add(collar);

      if (i > 0 && i < steps) {
        const fl = new THREE.Mesh(flangeGeo, mats.steelDark);
        fl.scale.set(r, 1, r);
        fl.position.set(px + (alongX ? 1.1 : 0), y, pz + (alongX ? 0 : 1.1));
        if (alongX) fl.rotation.z = Math.PI / 2;
        else fl.rotation.x = Math.PI / 2;
        root.add(fl);
      }
    }
  };
  addPipeRun(2 * CELL_SIZE, 8.6 * CELL_SIZE, 27 * CELL_SIZE, 8.6 * CELL_SIZE, 5.4, 0.24, mats.pipeWarm);
  addPipeRun(2 * CELL_SIZE, 9.0 * CELL_SIZE, 27 * CELL_SIZE, 9.0 * CELL_SIZE, 5.9, 0.18, mats.pipeCool);
  addPipeRun(2 * CELL_SIZE, 24.4 * CELL_SIZE, 27 * CELL_SIZE, 24.4 * CELL_SIZE, 5.3, 0.22, mats.pipeWarm);
  addPipeRun(9.3 * CELL_SIZE, 4 * CELL_SIZE, 9.3 * CELL_SIZE, 26 * CELL_SIZE, 5.5, 0.2, mats.pipeCool);
  addPipeRun(19.7 * CELL_SIZE, 4 * CELL_SIZE, 19.7 * CELL_SIZE, 26 * CELL_SIZE, 5.5, 0.2, mats.pipeWarm);
  addPipeRun(1.6 * CELL_SIZE, 11.5 * CELL_SIZE, 1.6 * CELL_SIZE, 22 * CELL_SIZE, 4.9, 0.34, mats.pipeWarm);

  // --- 5. HIGH-POLY MULTI-PART WING HERO LANDMARKS ---
  // A. Главный цех: Multi-tier Blast Furnaces with bustle pipes, tuyeres, downcomers & grates!
  const buildFurnace = (cx: number, cz: number, sideDir: number) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);

    // Stepped octagonal brick hearth plinth
    const plinthLow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.35, 0.65, 8)), mats.wallConcrete);
    plinthLow.position.y = 0.325;
    g.add(plinthLow);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 1.1, 3.5)), mats.wallBrick);
    plinth.position.y = 1.05;
    g.add(plinth);

    // Conical bosh & cylindrical steel furnace shell (high-segment curved steel!)
    const bosh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 1.5, 1.5, 32)), mats.steelDark);
    bosh.position.y = 2.25;
    g.add(bosh);
    const shell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.48, 1.78, 4.2, 36)), mats.steelRusted);
    shell.position.y = 5.0;
    shell.castShadow = !isSoftwareGl;
    g.add(shell);

    // Riveted structural belly bands
    for (const by of [2.9, 4.4, 5.9, 7.1]) {
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.66 - (by - 3) * 0.04, 0.075, 12, 36)), mats.steelDark);
      band.rotation.x = Math.PI / 2;
      band.position.y = by;
      g.add(band);
    }

    // Torus hot-blast bustle pipe wrapping waist + 6 tuyere nozzles into hearth
    const bustle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.18, 0.24, 14, 36)), mats.pipeWarm);
    bustle.rotation.x = Math.PI / 2;
    bustle.position.y = 3.2;
    g.add(bustle);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 14)), mats.steelDark);
      nozzle.position.set(Math.cos(a) * 1.88, 2.75, Math.sin(a) * 1.88);
      nozzle.rotation.z = -Math.cos(a) * 0.85;
      nozzle.rotation.x = Math.sin(a) * 0.85;
      g.add(nozzle);
    }

    // Curved overhead downcomer gas pipe anchored straight into ceiling hood
    const downCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideDir * 0.95, 7.8, 0),
      new THREE.Vector3(sideDir * 2.25, 8.2, 0.4),
      new THREE.Vector3(sideDir * 2.55, 5.4, 0.55),
      new THREE.Vector3(sideDir * 2.55, 0.6, 0.55),
    ]);
    const downcomer = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(downCurve, 32, 0.28, 16, false)), mats.steelDark);
    g.add(downcomer);

    // Flared chimney stack meeting roof slab cleanly (no gap!)
    const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.38, MAIN_HALL_HEIGHT - 7.0, 28)), mats.steelDark);
    stack.position.y = 7.0 + (MAIN_HALL_HEIGHT - 7.0) * 0.5;
    g.add(stack);

    // Glowing molten firebox door with cast-iron bolted frame & heavy bars
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 1.48, 0.34)), mats.steelDark);
    frame.position.set(0, 1.68, 1.72);
    g.add(frame);
    const grate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 1.12, 0.16)), mats.furnaceGlow);
    grate.position.set(0, 1.68, 1.83);
    g.add(grate);
    for (let i = -0.6; i <= 0.6; i += 0.24) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 1.24, 0.12)), mats.steelDark);
      bar.position.set(i, 1.68, 1.9);
      g.add(bar);
    }

    // Steel slag trough extending from furnace tap-hole to floor
    const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.36, 1.6)), mats.steelRusted);
    trough.position.set(0, 0.48, 2.3);
    g.add(trough);
    const molten = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.08, 1.4)), ingotGlowMat);
    molten.position.set(0, 0.64, 2.28);
    g.add(molten);

    root.add(g);
    addGroundShadow(p.x, p.z, 5.8, 5.8);
    addCollider(p.x, p.z, 2.05, 2.05);
    // Solid colliders for downcomer pipe & projecting slag trough
    addCollider(p.x + sideDir * 2.55, p.z + 0.55, 0.34, 0.34);
    addCollider(p.x, p.z + 2.3, 0.46, 0.78);
  };
  buildFurnace(13.0, 14.5, -1);
  buildFurnace(16.0, 14.5, 1);

  // Detailed multi-part Industrial Conveyor Belt in Главный цех
  {
    const p = map.cellToWorld(14.5, 18.2);
    const cg = new THREE.Group();
    cg.position.set(p.x, 0, p.z);

    // Side steel C-channel rails
    for (const sz of [-0.68, 0.68]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 0.36, 0.14)), mats.steelRusted);
      rail.position.set(0, 1.18, sz);
      cg.add(rail);
      const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.18, 0.06)), craneYellowMat);
      skirt.position.set(0, 1.48, sz);
      cg.add(skirt);
    }
    // Belt surface
    const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.12, 1.16)), rubberMat);
    belt.position.set(0, 1.32, 0);
    cg.add(belt);
    // Instanced spinning-style steel rollers under belt
    const rollerGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 1.32, 10));
    const rollers = new THREE.InstancedMesh(rollerGeo, chromeMat, 13);
    for (let i = 0; i < 13; i++) {
      dummy.position.set(-3.6 + i * 0.6, 1.24, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rollers.setMatrixAt(i, dummy.matrix);
    }
    rollers.instanceMatrix.needsUpdate = true;
    rollers.computeBoundingSphere();
    cg.add(rollers);
    // Gusseted legs anchored with base plates flush on floor
    for (const sx of [-3.4, -1.1, 1.1, 3.4]) {
      for (const sz of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.12, 0.16)), mats.steelDark);
        leg.position.set(sx, 0.56, sz);
        cg.add(leg);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.06, 0.32)), mats.steelRusted);
        foot.position.set(sx, 0.03, sz);
        cg.add(foot);
      }
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.24)), mats.steelDark);
      cross.position.set(sx, 0.42, 0);
      cg.add(cross);
    }
    // Electric drive gearbox housing on side
    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 12)), machineGreenMat);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(3.4, 1.0, 1.12);
    cg.add(motor);
    // Steel billets & glowing hot ingot riding on the conveyor
    for (const [ix, hot] of [[-2.4, false], [-0.4, true], [1.8, false]] as Array<[number, boolean]>) {
      const ingot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.78, 0.28, 0.68)),
        hot ? ingotGlowMat : mats.steelDark,
      );
      ingot.position.set(ix, 1.52, (Math.sin(ix) * 0.1));
      ingot.rotation.y = ix * 0.15;
      cg.add(ingot);
    }
    root.add(cg);
    addGroundShadow(p.x, p.z, 8.8, 2.6);
    addCollider(p.x, p.z, 3.9, 0.85);
  }

  // Grounded atmospheric floor storytelling inside Main Hall (drainage grates, power cables & molten ember pools!)
  {
    const hallMid = map.cellToWorld(14.5, 16.5);
    // Heavy steel floor drainage trench grate spanning front of furnaces
    const drainFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.03, 0.92)), mats.steelDark);
    drainFrame.position.set(hallMid.x, 0.015, 16.8 * CELL_SIZE);
    drainFrame.receiveShadow = true;
    root.add(drainFrame);
    const barGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.04, 0.78));
    const barCount = 26;
    const drainBars = new THREE.InstancedMesh(barGeo, mats.steelRusted, barCount);
    for (let i = 0; i < barCount; i++) {
      dummy.position.set(hallMid.x - 5.1 + (i / (barCount - 1)) * 10.2, 0.022, 16.8 * CELL_SIZE);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      drainBars.setMatrixAt(i, dummy.matrix);
    }
    drainBars.instanceMatrix.needsUpdate = true;
    drainBars.computeBoundingSphere();
    root.add(drainBars);

    // Braided heavy armored rubber cables snaking across the wet concrete floor
    const cablePaths = [
      [
        new THREE.Vector3(10.7 * CELL_SIZE, 0.045, 15.6 * CELL_SIZE),
        new THREE.Vector3(12.2 * CELL_SIZE, 0.045, 16.1 * CELL_SIZE),
        new THREE.Vector3(13.8 * CELL_SIZE, 0.045, 17.5 * CELL_SIZE),
        new THREE.Vector3(15.2 * CELL_SIZE, 0.045, 17.9 * CELL_SIZE),
      ],
      [
        new THREE.Vector3(18.3 * CELL_SIZE, 0.045, 15.9 * CELL_SIZE),
        new THREE.Vector3(16.8 * CELL_SIZE, 0.045, 16.3 * CELL_SIZE),
        new THREE.Vector3(15.8 * CELL_SIZE, 0.045, 17.2 * CELL_SIZE),
        new THREE.Vector3(15.3 * CELL_SIZE, 0.045, 18.0 * CELL_SIZE),
      ],
    ];
    cablePaths.forEach((pts, idx) => {
      const c = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, idx === 0 ? 0.048 : 0.036, 8, false)),
        idx === 0 ? rubberMat : copperMat,
      );
      root.add(c);
    });

    // Subtle warm molten fire glow reflection discs under both blast furnace troughs
    const emberMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: mats.contactShadowTex,
        color: 0xff5a18,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    for (const fx of [13.0, 16.0]) {
      const fp = map.cellToWorld(fx, 15.35);
      const disc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 5.4)), emberMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(fp.x, 0.024, fp.z);
      root.add(disc);
    }
  }

  // B. Котельная: High-poly riveted horizontal boilers with domed caps, steam domes, ladders, valves & curved pipes!
  const buildBoiler = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    // Stepped brick cradle arches seated flush on floor
    for (const sx of [-1.85, 1.85]) {
      const cradle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 1.75, 2.8)), mats.wallBrick);
      cradle.position.set(sx, 0.875, 0);
      g.add(cradle);
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.25, 3.1)), mats.wallConcrete);
      pad.position.set(sx, 0.125, 0);
      g.add(pad);
    }

    // Horizontal steel drum + domed hemispherical caps (smooth high-segment curvature)
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 5.2, 36)), mats.steelRusted);
    drum.rotation.z = Math.PI / 2;
    drum.position.y = 2.55;
    drum.castShadow = !isSoftwareGl;
    g.add(drum);
    for (const sx of [-2.6, 2.6]) {
      const domeCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.45, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.steelDark,
      );
      domeCap.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      domeCap.position.set(sx, 2.55, 0);
      g.add(domeCap);
    }
    // Riveted girth straps
    for (const sx of [-1.9, 0, 1.9]) {
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.48, 0.06, 12, 36)), mats.steelDark);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 2.55, 0);
      g.add(strap);
    }
    // Top steam dome + pressure relief pipe ascending to ceiling
    const steamDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 24)), mats.steelDark);
    steamDome.position.set(-0.4, 4.15, 0);
    g.add(steamDome);
    const riserCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.4, 4.6, 0),
      new THREE.Vector3(-0.4, 5.8, 0),
      new THREE.Vector3(-0.4, 6.4, 0.8),
      new THREE.Vector3(-0.4, WALL_HEIGHT, 0.8),
    ]);
    const riser = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(riserCurve, 26, 0.19, 14, false)), mats.pipeWarm);
    g.add(riser);

    // Front glowing furnace hatch + bolted ring + pressure gauge + red handwheel
    const doorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.12, 14, 28)), mats.steelDark);
    doorRing.rotation.y = Math.PI / 2;
    doorRing.position.set(3.25, 2.4, 0);
    g.add(doorRing);
    const door = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.7, 24)), mats.furnaceGlow);
    door.position.set(3.23, 2.4, 0);
    door.rotation.y = Math.PI / 2;
    g.add(door);
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 12, 24)), valveRedMat);
    wheel.position.set(2.9, 1.55, 1.1);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6)), valveRedMat);
      sp.position.set(2.9, 1.55, 1.1);
      sp.rotation.x = (i * Math.PI) / 4;
      g.add(sp);
    }
    // Pressure gauge dial
    const gaugeBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14)), brassMat);
    gaugeBody.rotation.z = Math.PI / 2;
    gaugeBody.position.set(2.92, 3.35, 0.72);
    g.add(gaugeBody);
    const gaugeFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.17, 14)), gaugeFaceMat);
    gaugeFace.rotation.y = Math.PI / 2;
    gaugeFace.position.set(2.98, 3.35, 0.72);
    g.add(gaugeFace);

    // Side steel access ladder anchored flush to floor & drum top
    for (const lx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 4.1, 0.06)), mats.steelDark);
      rail.position.set(-1.1 + lx, 2.05, 1.56);
      g.add(rail);
    }
    for (let ry = 0.45; ry < 4.0; ry += 0.42) {
      const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), mats.steelRusted);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(-1.1, ry, 1.56);
      g.add(rung);
    }

    root.add(g);
    addGroundShadow(p.x, p.z, 7.2, 4.2);
    addRotCollider(p.x, p.z, 3.18, 1.55, rotY);
  };
  buildBoiler(3.0, 14.0, 0);
  buildBoiler(6.0, 18.0, Math.PI);

  // C. РМЦ: Multi-part Soviet Lathes with chuck jaws, carriage, handwheels, tailstock & work lamp!
  const buildLathe = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    // Cast-iron cabinet pedestals + chip pan
    for (const sx of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.92, 1.15)), machineGreenMat);
      leg.position.set(sx, 0.46, 0);
      g.add(leg);
    }
    const chipPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.14, 1.38)), mats.steelDark);
    chipPan.position.set(0, 0.96, 0);
    g.add(chipPan);
    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 0.28, 0.72)), mats.steelRusted);
    bed.position.set(0, 1.15, 0);
    g.add(bed);

    // Geared headstock + chuck + 3 jaws
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.0, 1.02)), machineGreenMat);
    head.position.set(-1.12, 1.65, 0);
    g.add(head);
    const chuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.26, 16)), chromeMat);
    chuck.rotation.z = Math.PI / 2;
    chuck.position.set(-0.52, 1.62, 0);
    g.add(chuck);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.08)), mats.steelDark);
      jaw.position.set(-0.36, 1.62 + Math.sin(a) * 0.16, Math.cos(a) * 0.16);
      jaw.rotation.x = a;
      g.add(jaw);
    }
    // Leadscrew + workpiece rod
    const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 8)), chromeMat);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(0.35, 1.18, 0.42);
    g.add(screw);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 12)), chromeMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0.32, 1.62, 0);
    g.add(rod);

    // Cross-slide carriage + brass handwheels
    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.45, 0.32)), machineGreenMat);
    apron.position.set(0.32, 1.25, 0.46);
    g.add(apron);
    const hw1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.025, 8, 14)), brassMat);
    hw1.position.set(0.18, 1.24, 0.65);
    g.add(hw1);
    const hw2 = hw1.clone();
    hw2.position.set(0.48, 1.48, 0.56);
    g.add(hw2);
    const toolPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.24)), mats.steelDark);
    toolPost.position.set(0.32, 1.64, 0.18);
    g.add(toolPost);

    // Tailstock
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.52, 0.62)), machineGreenMat);
    tail.position.set(1.26, 1.55, 0);
    g.add(tail);
    const quill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.35, 10)), chromeMat);
    quill.rotation.z = Math.PI / 2;
    quill.position.set(0.92, 1.62, 0);
    g.add(quill);

    // Curved gooseneck work lamp mounted to headstock
    const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 6)), mats.steelDark);
    lampArm.position.set(-0.95, 2.45, -0.35);
    lampArm.rotation.z = -0.35;
    g.add(lampArm);
    const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.18, 10)), mats.steelDark);
    shade.position.set(-0.78, 2.75, -0.35);
    shade.rotation.z = -0.6;
    g.add(shade);

    root.add(g);
    addGroundShadow(p.x, p.z, 4.4, 2.4);
    addRotCollider(p.x, p.z, 1.72, 0.78, rotY);
  };
  buildLathe(23.5, 14.5, 0);
  buildLathe(26.2, 18.5, Math.PI);
  buildLathe(23.8, 20.4, 0.08);

  // D. Насосная: Detailed ribbed turbine pump skids with flanged pipes, valve wheels & cooling fins!
  const buildTurbine = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.58, 2.15)), mats.wallConcrete);
    plinth.position.y = 0.29;
    g.add(plinth);
    const skid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.18, 1.75)), mats.steelDark);
    skid.position.y = 0.67;
    g.add(skid);

    // Finned electric motor
    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.55, 28)), machineGreenMat);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-0.85, 1.44, 0);
    g.add(motor);
    for (let i = -0.56; i <= 0.56; i += 0.22) {
      const fin = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.71, 0.04, 10, 28)), mats.steelDark);
      fin.rotation.y = Math.PI / 2;
      fin.position.set(-0.85 + i, 1.44, 0);
      g.add(fin);
    }

    // Coupling guard
    const coupling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 20)), craneYellowMat);
    coupling.rotation.z = Math.PI / 2;
    coupling.position.set(0.18, 1.44, 0);
    g.add(coupling);

    // Centrifugal volute pump casing + flanges
    const volute = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.82, 0.82, 0.92, 28)), mats.pipeCool);
    volute.rotation.z = Math.PI / 2;
    volute.position.set(0.92, 1.48, 0);
    g.add(volute);
    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, WALL_HEIGHT - 1.8, 20)), mats.pipeCool);
    riser.position.set(0.92, 1.8 + (WALL_HEIGHT - 1.8) * 0.5, 0);
    g.add(riser);
    const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.05, 10, 22)), valveRedMat);
    valve.position.set(0.92, 2.55, 0.38);
    g.add(valve);

    root.add(g);
    addGroundShadow(p.x, p.z, 4.8, 3.0);
    addRotCollider(p.x, p.z, 1.9, 1.08, rotY);
  };
  buildTurbine(4.2, 4.2, 0);
  buildTurbine(5.8, 6.4, Math.PI * 0.5);

  // Horizontal cylindrical coolant receiver tank on concrete saddles in Pump Station NE corner
  {
    const p = map.cellToWorld(6.35, 2.35);
    const tg = new THREE.Group();
    tg.position.set(p.x, 0, p.z);
    for (const sx of [-1.05, 1.05]) {
      const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 1.05, 1.38)), mats.wallConcrete);
      saddle.position.set(sx, 0.525, 0);
      tg.add(saddle);
    }
    const tankCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 2.9, 32)), mats.pipeCool);
    tankCyl.rotation.z = Math.PI / 2;
    tankCyl.position.y = 1.48;
    tg.add(tankCyl);
    for (const sx of [-1.45, 1.45]) {
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.76, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.pipeCool,
      );
      dome.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      dome.position.set(sx, 1.48, 0);
      tg.add(dome);
    }
    for (const bx of [-0.95, 0, 0.95]) {
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.78, 0.04, 10, 32)), mats.steelDark);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(bx, 1.48, 0);
      tg.add(strap);
    }
    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, WALL_HEIGHT - 2.24, 10)), mats.steelDark);
    riser.position.set(-0.6, 2.24 + (WALL_HEIGHT - 2.24) * 0.5, 0);
    tg.add(riser);
    const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.038, 8, 12)), valveRedMat);
    valve.position.set(-0.6, 2.38, 0.18);
    tg.add(valve);
    root.add(tg);
    addGroundShadow(p.x, p.z, 3.8, 2.2);
    addCollider(p.x, p.z, 1.75, 0.85);
  }

  // Vertical cylindrical fuel-oil storage tank with bund curb, conical roof, sight-glass & pipe riser in Boiler NW corner
  {
    const p = map.cellToWorld(1.85, 11.95);
    const og = new THREE.Group();
    og.position.set(p.x, 0, p.z);
    // Concrete containment bund curb
    const curb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.58, 1.66, 0.34, 28)), mats.wallConcrete);
    curb.position.y = 0.17;
    og.add(curb);
    // Main welded steel tank shell
    const shell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.28, 1.28, 4.35, 34)), mats.steelRusted);
    shell.position.y = 0.34 + 2.175;
    og.add(shell);
    for (const ry of [1.2, 2.35, 3.5, 4.65]) {
      const weld = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.3, 0.038, 10, 34)), mats.steelDark);
      weld.rotation.x = Math.PI / 2;
      weld.position.y = ry;
      og.add(weld);
    }
    // Conical bolted roof + vent pipe reaching ceiling
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.36, 0.62, 34)), mats.steelDark);
    roof.position.y = 4.69 + 0.31;
    og.add(roof);
    const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, WALL_HEIGHT - 5.2, 16)), mats.steelDark);
    vent.position.set(0, 5.2 + (WALL_HEIGHT - 5.2) * 0.5, 0);
    og.add(vent);
    // Sight-glass tube & valve on front face
    const sight = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 8)), chromeMat);
    sight.position.set(0.35, 2.2, 1.35);
    og.add(sight);
    const redWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.035, 8, 12)), valveRedMat);
    redWheel.position.set(-0.32, 1.35, 1.38);
    og.add(redWheel);
    const manway = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 14)), mats.steelDark);
    manway.rotation.x = Math.PI / 2;
    manway.position.set(-0.18, 0.92, 1.28);
    og.add(manway);
    root.add(og);
    addGroundShadow(p.x, p.z, 3.8, 3.8);
    addCollider(p.x, p.z, 1.38, 1.38);
  }

  // E. Подстанция: Multi-fin Transformers, Lathe HV insulators, overhead copper busbars & HERO Switchboard!
  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(map.breaker.x, 0, map.breaker.z);
  const cabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.9, 0.96)), mats.steelDark);
  cabBody.position.y = 1.45;
  breakerGroup.add(cabBody);
  const cabTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.54, 0.14, 1.06)), mats.steelRusted);
  cabTop.position.y = 2.94;
  breakerGroup.add(cabTop);
  // Conduit pipes rising straight from cabinet top to ceiling!
  for (const cx of [-1.2, -0.4, 0.4, 1.2]) {
    addSuspensionRod(map.breaker.x + cx, map.breaker.z, 2.95, WALL_HEIGHT, 0.075);
  }
  const panelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 1.56, 0.14)), mats.lockerBody);
  panelFrame.position.set(0, 1.66, 0.52);
  breakerGroup.add(panelFrame);

  const breakerSlotMats: THREE.MeshStandardMaterial[] = [];
  // 2 rows × 3 columns of fuse indicator lamps & sockets for all 6 Act-1 fuses
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const lx = -0.82 + col * 0.56;
    const ly = row === 0 ? 2.12 : 1.56;
    const sm = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x331614,
        emissive: new THREE.Color(0xc92c22),
        emissiveIntensity: 2.8,
        roughness: 0.3,
      }),
    );
    breakerSlotMats.push(sm);
    const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12)), sm);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(lx, ly + 0.16, 0.6);
    breakerGroup.add(lamp);

    const socket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.14)), mats.hazard);
    socket.position.set(lx, ly - 0.12, 0.6);
    breakerGroup.add(socket);
  }

  const breakerLever = new THREE.Group();
  breakerLever.position.set(0.95, 1.58, 0.62);
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.58, 0.085)), chromeMat);
  arm.position.y = 0.25;
  breakerLever.add(arm);
  const grip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 10)),
    valveRedMat,
  );
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 0.52;
  breakerLever.add(grip);
  breakerLever.rotation.x = -0.6;
  breakerGroup.add(breakerLever);

  const breakerStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1310,
      emissive: new THREE.Color(0xdf3022),
      emissiveIntensity: 3.4,
      roughness: 0.25,
    }),
  );
  const statusBeacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.22, 0.2)), breakerStatusMat);
  statusBeacon.position.set(0, 3.08, 0.34);
  breakerGroup.add(statusBeacon);
  root.add(breakerGroup);
  addGroundShadow(map.breaker.x, map.breaker.z, 4.6, 2.2);
  addCollider(map.breaker.x, map.breaker.z, 1.72, 0.58);

  // High-voltage ribbed transformers with radiator cooling fins, ceramic Lathe insulators & copper busbars
  for (const tx of [12.0, 17.0]) {
    const p = map.cellToWorld(tx, 3.5);
    const tg = new THREE.Group();
    tg.position.set(p.x, 0, p.z);

    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.28, 3.7)), mats.wallConcrete);
    pad.position.y = 0.14;
    tg.add(pad);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.65, 2.9)), mats.steelRusted);
    body.position.y = 1.6;
    tg.add(body);
    // Oil conservator tank mounted atop transformer
    const oilTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 2.4, 14)), mats.steelDark);
    oilTank.rotation.x = Math.PI / 2;
    oilTank.position.set(0.6, 3.35, 0);
    tg.add(oilTank);
    // Cooling radiator fin banks on both sides
    for (let f = -1.1; f <= 1.1; f += 0.31) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 2.1, 0.06)), mats.steelDark);
      fin.position.set(0, 1.6, f);
      tg.add(fin);
    }
    // 3 ribbed ceramic HV insulator stacks using LatheGeometry
    for (const iz of [-0.9, 0, 0.9]) {
      const ins = new THREE.Mesh(hvInsulatorGeo, ceramicMat);
      ins.position.set(-0.45, 2.92, iz);
      tg.add(ins);
      const bus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 3.4, 8)), copperMat);
      bus.position.set(-0.45, 5.65, iz);
      tg.add(bus);
    }
    // Horizontal copper busbars linking across to breaker ceiling rack
    const spanBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 12.0, 8)), copperMat);
    spanBar.rotation.z = Math.PI / 2;
    spanBar.position.set(tx < 14.5 ? 2.4 : -2.4, 6.2, -0.9);
    tg.add(spanBar);

    root.add(tg);
    addGroundShadow(p.x, p.z, 3.6, 4.6);
    addCollider(p.x, p.z, 1.35, 1.85);
  }

  // Yellow safety railings with kick-plates framing Substation bay
  const addRail = (cx: number, cz: number, len: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, 0, p.z);
    rg.rotation.y = rotY;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.08)), railMat);
    topBar.position.y = 1.05;
    const midBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.06, 0.06)), railMat);
    midBar.position.y = 0.58;
    const kick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.14, 0.05)), railMat);
    kick.position.y = 0.07;
    rg.add(topBar, midBar, kick);
    const posts = Math.max(2, Math.round(len / 1.4) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -len * 0.5 + (i / (posts - 1)) * len;
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.1, 0.08)), railMat);
      post.position.set(px, 0.55, 0);
      rg.add(post);
      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.18)), mats.steelDark);
      shoe.position.set(px, 0.02, 0);
      rg.add(shoe);
    }
    root.add(rg);
    const halfLen = len * 0.5;
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    addCollider(p.x, p.z, isRot ? 0.22 : halfLen, isRot ? halfLen : 0.22);
  };
  addRail(12.0, 4.9, 3.1, 0);
  addRail(17.0, 4.9, 3.1, 0);

  // --- 5B. СКЛАД МЕТАЛЛА: Multi-tier steel pallet racks, coiled steel spools, I-beam stacks & SOVIET FORKLIFT! ---
  const addStorageRack = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, 0, p.z);
    rg.rotation.y = rotY;
    for (const sx of [-1.85, 0, 1.85]) {
      for (const sz of [-0.62, 0.62]) {
        const upright = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 4.0, 0.11)), mats.steelDark);
        upright.position.set(sx, 2.0, sz);
        rg.add(upright);
        // Bolted steel footplate anchoring upright to concrete
        const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.24)), mats.steelRusted);
        plate.position.set(sx, 0.02, sz);
        rg.add(plate);
      }
    }
    // End-frame diagonal steel X-bracing & yellow safety aisle bollards
    for (const sx of [-1.85, 1.85]) {
      for (const sy of [0.85, 2.25]) {
        const diagA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.72, 0.045)), mats.steelDark);
        diagA.position.set(sx, sy, 0);
        diagA.rotation.x = 0.72;
        const diagB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.72, 0.045)), mats.steelDark);
        diagB.position.set(sx, sy, 0);
        diagB.rotation.x = -0.72;
        rg.add(diagA, diagB);
      }
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.56, 10)), craneYellowMat);
      bollard.position.set(sx * 1.07, 0.28, 0.62);
      const bCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10)), mats.steelDark);
      bCap.position.set(sx * 1.07, 0.56, 0.62);
      rg.add(bollard, bCap);
    }
    for (const sy of [0.18, 1.55, 2.95]) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.06, 1.28)), mats.steelRusted);
      shelf.position.y = sy;
      rg.add(shelf);
      // Stepped orange/yellow industrial load beam flanges front & back
      for (const sz of [-0.63, 0.63]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.88, 0.13, 0.06)), craneYellowMat);
        beam.position.set(0, sy - 0.01, sz);
        rg.add(beam);
      }
    }
    // Helper: detailed slatted Euro-pallet + strapped wooden cargo crate
    const addPalletCrate = (lx: number, baseY: number, lz: number, cw: number, ch: number, cd: number, mat: THREE.Material) => {
      for (const rx of [-cw * 0.38, 0, cw * 0.38]) {
        const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, cd)), woodDarkMat);
        runner.position.set(lx + rx, baseY + 0.045, lz);
        rg.add(runner);
      }
      for (let s = -1; s <= 1; s++) {
        const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw + 0.06, 0.03, cd * 0.26)), woodMat);
        slat.position.set(lx, baseY + 0.105, lz + s * cd * 0.32);
        rg.add(slat);
      }
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw, ch, cd)), mat);
      crate.position.set(lx, baseY + 0.12 + ch * 0.5, lz);
      rg.add(crate);
      // Corner iron bands & center cargo strap
      for (const sx of [-cw * 0.32, cw * 0.32]) {
        const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, ch + 0.02, cd + 0.02)), mats.steelDark);
        strap.position.set(lx + sx, baseY + 0.12 + ch * 0.5, lz);
        rg.add(strap);
      }
      const lidTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw + 0.04, 0.06, cd + 0.04)), woodDarkMat);
      lidTrim.position.set(lx, baseY + 0.12 + ch - 0.02, lz);
      rg.add(lidTrim);
    };
    addPalletCrate(-0.95, 0.21, 0, 1.15, 0.84, 0.98, woodMat);
    addPalletCrate(0.95, 0.21, 0, 1.04, 0.62, 0.94, woodDarkMat);
    addPalletCrate(0.92, 1.58, 0, 0.96, 0.72, 0.9, woodDarkMat);
    // Flanged steel & copper wire spools with wooden cheek discs + hub axles
    const addShelfSpool = (lx: number, baseY: number, radius: number, width: number, wireMat: THREE.Material, axisX: boolean) => {
      const sg = new THREE.Group();
      sg.position.set(lx, baseY + radius, 0);
      if (axisX) sg.rotation.z = Math.PI / 2;
      else sg.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, width, 16)), wireMat);
      const flA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.06, 16)), woodDarkMat);
      flA.position.y = width * 0.5;
      const flB = flA.clone();
      flB.position.y = -width * 0.5;
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, width + 0.12, 10)), mats.steelDark);
      sg.add(core, flA, flB, hub);
      rg.add(sg);
    };
    addShelfSpool(-0.92, 1.58, 0.44, 0.82, chromeMat, false);
    addShelfSpool(0.85, 2.98, 0.40, 0.78, copperMat, true);

    root.add(rg);
    addGroundShadow(p.x, p.z, 4.4, 2.0);
    addRotCollider(p.x, p.z, 1.95, 0.74, rotY);
  };
  addStorageRack(24.2, 2.9, 0);
  addStorageRack(24.2, 7.2, 0);
  addStorageRack(27.0, 5.2, Math.PI / 2);

  // Detailed Soviet Warehouse Forklift in Storage Wing
  {
    const p = map.cellToWorld(25.2, 5.1);
    const fk = new THREE.Group();
    fk.position.set(p.x, 0, p.z);
    fk.rotation.y = -0.65;

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.88, 2.1)), craneYellowMat);
    body.position.set(0, 0.68, -0.2);
    fk.add(body);
    // Sloped engine hood & rear radiator louver grille + exhaust stack
    const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.24, 1.05)), craneYellowMat);
    hood.position.set(0, 1.18, -0.58);
    hood.rotation.x = 0.08;
    const rearGrille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.42, 0.05)), mats.steelDark);
    rearGrille.position.set(0, 0.86, -1.55);
    for (let lv = -2; lv <= 2; lv++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.025, 0.07)), mats.steelRusted);
      slat.position.set(0, 0.86 + lv * 0.075, -1.56);
      fk.add(slat);
    }
    const exhaust = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.82, 8)), mats.steelDark);
    exhaust.position.set(-0.52, 1.48, -1.12);
    const exhaustTip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.14, 8)), mats.steelRusted);
    exhaustTip.position.set(-0.52, 1.9, -1.16);
    exhaustTip.rotation.x = -0.45;
    fk.add(hood, rearGrille, exhaust, exhaustTip);

    const counterW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 1.05, 0.68)), mats.steelDark);
    counterW.position.set(0, 0.78, -1.2);
    fk.add(counterW);
    // Twin taillights on rear counterweight
    const tailLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x992018, emissive: new THREE.Color(0x66120c), emissiveIntensity: 1.2, roughness: 0.3 }));
    for (const tx of [-0.48, 0.48]) {
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.04)), tailLightMat);
      tl.position.set(tx, 1.16, -1.55);
      fk.add(tl);
    }

    // Padded driver seat, angled steering column/wheel & 3 hydraulic control levers
    const seatBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.52)), rubberMat);
    seatBase.position.set(0, 1.35, -0.35);
    const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.48, 0.11)), rubberMat);
    seatBack.position.set(0, 1.62, -0.58);
    seatBack.rotation.x = -0.14;
    const steerCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.66, 8)), mats.steelDark);
    steerCol.position.set(0, 1.38, 0.24);
    steerCol.rotation.x = -0.48;
    const steerWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.02, 7, 16)), rubberMat);
    steerWheel.position.set(0, 1.67, 0.1);
    steerWheel.rotation.x = Math.PI / 2 - 0.48;
    fk.add(seatBase, seatBack, steerCol, steerWheel);
    for (let hl = 0; hl < 3; hl++) {
      const lever = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6)), chromeMat);
      lever.position.set(0.28 + hl * 0.075, 1.34, 0.18);
      lever.rotation.x = 0.15 - hl * 0.1;
      const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), hl === 0 ? valveRedMat : rubberMat);
      knob.position.set(0.28 + hl * 0.075, 1.52, 0.21 - hl * 0.02);
      fk.add(lever, knob);
    }

    // 4 treaded rubber wheels with rim hubs & lug bolts
    for (const [wx, wz, r] of [[-0.68, 0.55, 0.32], [0.68, 0.55, 0.32], [-0.66, -1.05, 0.25], [0.66, -1.05, 0.25]]) {
      const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.22, 16)), rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, r, wz);
      fk.add(wheel);
      for (const s of [-1, 1]) {
        const tread = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r * 0.99, 0.018, 6, 16)), mats.steelDark);
        tread.rotation.y = Math.PI / 2;
        tread.position.set(wx + s * 0.065, r, wz);
        fk.add(tread);
      }
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.25, 12)), mats.steelRusted);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, r, wz);
      fk.add(hub);
      for (let lb = 0; lb < 5; lb++) {
        const a = (lb / 5) * Math.PI * 2;
        const lug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.27, 6)), chromeMat);
        lug.rotation.z = Math.PI / 2;
        lug.position.set(wx, r + Math.sin(a) * r * 0.31, wz + Math.cos(a) * r * 0.31);
        fk.add(lug);
      }
    }
    // Overhead safety cage with barred roof guard, twin headlights & amber roof beacon
    for (const cx of [-0.58, 0.58]) {
      for (const cz of [-0.88, 0.38]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.08)), mats.steelDark);
        post.position.set(cx, 1.76, cz);
        fk.add(post);
      }
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.08, 1.38)), mats.steelDark);
    roof.position.set(0, 2.46, -0.25);
    fk.add(roof);
    for (let rb = -2; rb <= 2; rb++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.03, 0.045)), mats.steelRusted);
      bar.position.set(0, 2.505, -0.25 + rb * 0.24);
      fk.add(bar);
    }
    const beaconBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.08, 12)), mats.steelDark);
    beaconBase.position.set(0, 2.55, -0.45);
    const beaconMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a030, emissive: new THREE.Color(0xd97d18), emissiveIntensity: 1.6, roughness: 0.25 }));
    const beaconDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.14, 12)), beaconMat);
    beaconDome.position.set(0, 2.65, -0.45);
    fk.add(beaconBase, beaconDome);
    const hlMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffecc0, emissive: new THREE.Color(0xffd288), emissiveIntensity: 1.1, roughness: 0.2 }));
    for (const hx of [-0.52, 0.52]) {
      const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.1, 10)), mats.steelDark);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 2.34, 0.44);
      const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.062, 10)), hlMat);
      lens.position.set(hx, 2.34, 0.495);
      fk.add(lamp, lens);
    }
    // Twin hydraulic mast rails, lift cylinders, chains & tapered L-shaped forks
    for (const mx of [-0.42, 0.42]) {
      const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.75, 0.14)), mats.steelDark);
      mast.position.set(mx, 1.42, 0.96);
      fk.add(mast);
      const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 2.2, 10)), chromeMat);
      cyl.position.set(mx * 0.72, 1.25, 0.94);
      const chain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 2.35, 0.024)), mats.steelRusted);
      chain.position.set(mx * 0.85, 1.38, 1.0);
      fk.add(cyl, chain);
      // L-shaped vertical shank + tapered horizontal blade fork
      const shank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.52, 0.055)), mats.steelRusted);
      shank.position.set(mx * 0.85, 0.38, 1.06);
      const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.055, 1.22)), mats.steelRusted);
      fork.position.set(mx * 0.85, 0.13, 1.62);
      const forkTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.028, 0.18)), chromeMat);
      forkTip.position.set(mx * 0.85, 0.118, 2.24);
      fk.add(shank, fork, forkTip);
    }
    const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.85, 0.08)), mats.steelDark);
    backrest.position.set(0, 0.54, 1.05);
    fk.add(backrest);

    root.add(fk);
    addGroundShadow(p.x, p.z, 2.6, 3.6);
    addRotCollider(p.x, p.z, 0.78, 1.28, -0.65);
    // Protruding hydraulic mast & steel forks collider
    addCollider(p.x + Math.sin(-0.65) * 1.45, p.z + Math.cos(-0.65) * 1.45, 0.54, 0.54);
  }

  // --- 5C. WORKBENCHES WITH VISES, BOLLARDS, TOOL CABINETS & FIRE EXTINGUISHERS ---
  const addWorkbench = (wx: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, wz);
    wg.rotation.y = rotY;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.085, 0.92)), woodMat);
    top.position.y = 0.92;
    // Steel angle-iron edge trim around butcher-block tabletop
    for (const sz of [-0.465, 0.465]) {
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.24, 0.095, 0.028)), mats.steelDark);
      trim.position.set(0, 0.92, sz);
      wg.add(trim);
    }
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.055, 0.78)), mats.steelRusted);
    shelf.position.y = 0.28;
    // 2-drawer steel cabinet bay tucked under left side with chrome pulls
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.48, 0.72)), mats.steelDark);
    cab.position.set(-0.56, 0.62, 0);
    for (const dy of [0.51, 0.73]) {
      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.18, 0.03)), mats.steelRusted);
      face.position.set(-0.56, dy, 0.365);
      const pull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.028, 0.045)), chromeMat);
      pull.position.set(-0.56, dy, 0.39);
      wg.add(face, pull);
    }
    // Framed perforated pegboard backsplash at rear edge
    const peg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 0.62, 0.04)), mats.steelDark);
    peg.position.set(0, 1.32, -0.43);
    const pegTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.05, 0.07)), mats.steelRusted);
    pegTrim.position.set(0, 1.64, -0.43);
    for (const hx of [-0.72, -0.48, -0.24, 0.18, 0.44]) {
      const toolSil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.24 + (Math.abs(hx) * 0.12), 0.025)), chromeMat);
      toolSil.position.set(hx, 1.34, -0.40);
      wg.add(toolSil);
    }
    wg.add(top, shelf, cab, peg, pegTrim);
    for (const lx of [-0.98, 0.98]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.92, 0.08)), mats.steelDark);
        leg.position.set(lx, 0.46, lz);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.14)), mats.steelRusted);
        foot.position.set(lx, 0.015, lz);
        wg.add(leg, foot);
      }
      const sideStrut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.72)), mats.steelDark);
      sideStrut.position.set(lx, 0.28, 0);
      wg.add(sideStrut);
    }
    // Multi-part cast-iron bench vise (swivel base, fixed/moving jaws, lead screw & T-handle)
    const viseSwivel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.05, 12)), mats.steelDark);
    viseSwivel.position.set(0.75, 0.99, 0.22);
    const viseFixed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.12)), mats.steelDark);
    viseFixed.position.set(0.75, 1.09, 0.18);
    const viseSlide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.17, 0.09)), mats.steelRusted);
    viseSlide.position.set(0.75, 1.09, 0.33);
    const viseScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8)), chromeMat);
    viseScrew.rotation.x = Math.PI / 2;
    viseScrew.position.set(0.75, 1.07, 0.36);
    const viseTBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8)), chromeMat);
    viseTBar.rotation.z = Math.PI / 2;
    viseTBar.position.set(0.75, 1.07, 0.50);
    wg.add(viseSwivel, viseFixed, viseSlide, viseScrew, viseTBar);
    const toolbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.24)), valveRedMat);
    toolbox.position.set(-0.58, 1.08, -0.1);
    wg.add(toolbox);
    modelUpgradeHooks.push((pack) => {
      const tbAsset = pack.models.metal_toolbox;
      if (tbAsset) {
        toolbox.visible = false;
        const tbClone = cloneNormalizedModel(tbAsset, 1.25);
        tbClone.position.set(-0.58, 0.97, -0.1);
        tbClone.rotation.y = 0.14;
        wg.add(tbClone);
        groundToY(tbClone, 0.963);
        registerCullable(tbClone, wx, wz, 28, 19);
      }
      const pwAsset = pack.models.pipe_wrench;
      if (pwAsset) {
        const pwClone = cloneNormalizedModel(pwAsset, 1.15);
        pwClone.position.set(0.18, 0.963, 0.12);
        pwClone.rotation.set(Math.PI / 2, 0, 0.85);
        wg.add(pwClone);
        groundToY(pwClone, 0.963);
        registerCullable(pwClone, wx, wz, 20, 13);
      }
      const hmAsset = pack.models.cross_pein_hammer;
      if (hmAsset) {
        const hmClone = cloneNormalizedModel(hmAsset, 1.25);
        hmClone.position.set(0.45, 0.963, -0.18);
        hmClone.rotation.set(Math.PI / 2, 0, -0.45);
        wg.add(hmClone);
        groundToY(hmClone, 0.963);
        registerCullable(hmClone, wx, wz, 20, 13);
      }
    });
    root.add(wg);
    addGroundShadow(wx, wz, 2.6, 1.3);
    addRotCollider(wx, wz, 1.12, 0.48, rotY);
  };
  addWorkbench(27.95 * CELL_SIZE, 18.8 * CELL_SIZE, -Math.PI / 2);
  addWorkbench(1.05 * CELL_SIZE, 18.0 * CELL_SIZE, Math.PI / 2);
  addWorkbench(26.2 * CELL_SIZE, 10.95 * CELL_SIZE, 0);

  // Wall-mounted red Soviet CO2 fire extinguishers («ОУ-5») anchored flush on solid walls
  const extLabelTex = createExtinguisherLabelTexture();
  signTextures.push(extLabelTex);
  const extLabelMat = trackMat(new THREE.MeshStandardMaterial({ map: extLabelTex, roughness: 0.42, metalness: 0.08 }));
  const addExtinguisher = (wx: number, wz: number, rotY: number) => {
    const eg = new THREE.Group();
    eg.position.set(wx, 1.05, wz);
    eg.rotation.y = rotY;
    const baseSkirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.114, 0.116, 0.07, 14)), rubberMat);
    baseSkirt.position.y = -0.31;
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 16)), extinguisherRedMat);
    const labelBand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1125, 0.1125, 0.28, 16, 1, true)),
      extLabelMat,
    );
    labelBand.position.y = 0.02;
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 10)), extinguisherRedMat);
    dome.position.y = 0.31;
    // Brass valve neck, twin squeeze levers, safety pin ring & pressure gauge
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.09, 10)), brassMat);
    neck.position.y = 0.43;
    const leverTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.016, 0.14)), mats.steelDark);
    leverTop.position.set(0, 0.49, -0.055);
    leverTop.rotation.x = 0.24;
    const leverBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.014, 0.12)), mats.steelDark);
    leverBot.position.set(0, 0.455, -0.055);
    const pinRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.022, 0.004, 6, 12)), chromeMat);
    pinRing.position.set(0.032, 0.45, -0.015);
    const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12)), chromeMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.02, 0.44, 0.042);
    // Curved discharge hose + flared CO2 horn nozzle
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, 0.43, 0.02),
      new THREE.Vector3(0.135, 0.36, 0.06),
      new THREE.Vector3(0.155, 0.14, 0.075),
      new THREE.Vector3(0.145, -0.06, 0.065),
    ]);
    const hose = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hoseCurve, 12, 0.015, 7, false)), rubberMat);
    const horn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.048, 0.16, 10)), rubberMat);
    horn.position.set(0.142, -0.13, 0.062);
    const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.06)), mats.steelDark);
    bracket.position.set(0, 0.1, -0.12);
    const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.114, 0.008, 6, 16)), mats.steelDark);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.1;
    eg.add(baseSkirt, tank, labelBand, dome, neck, leverTop, leverBot, pinRing, gauge, hose, horn, bracket, strap);
    root.add(eg);
    freezeStaticSubtree(eg);
    registerCullable(eg, wx, wz, 22, 16);
  };
  addExtinguisher(10.5 * CELL_SIZE + 0.14, 28.0 * CELL_SIZE, Math.PI / 2);
  addExtinguisher(18.5 * CELL_SIZE - 0.14, 28.0 * CELL_SIZE, -Math.PI / 2);
  addExtinguisher(0.5 * CELL_SIZE + 0.14, 18.0 * CELL_SIZE, Math.PI / 2);
  addExtinguisher(28.5 * CELL_SIZE - 0.14, 12.5 * CELL_SIZE, -Math.PI / 2);
  addExtinguisher(0.5 * CELL_SIZE + 0.14, 5.5 * CELL_SIZE, Math.PI / 2);

  // Stacked hollow steel pipes on wooden chocks with binding straps
  const pipeHollowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.96, metalness: 0.1 }));
  const addPipeStack = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = rotY;
    for (const sx of [-1.2, 1.2]) {
      const chock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.14, 1.25)), woodDarkMat);
      chock.position.set(sx, 0.07, 0);
      pg.add(chock);
    }
    for (const [py, pz] of [[0.28, -0.28], [0.28, 0], [0.28, 0.28], [0.54, -0.14], [0.54, 0.14]]) {
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 14)), mats.steelRusted);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, py, pz);
      pg.add(pipe);
      // Dark recessed inner bore discs at both pipe ends
      for (const s of [-1, 1]) {
        const bore = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.105, 12)), pipeHollowMat);
        bore.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        bore.position.set(s * 1.603, py, pz);
        pg.add(bore);
      }
    }
    // Steel strapping bands binding the pipe bundle together
    for (const bx of [-0.75, 0.75]) {
      const topStrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.025, 0.84)), mats.steelDark);
      topStrap.position.set(bx, 0.685, 0);
      const botStrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.025, 0.84)), mats.steelDark);
      botStrap.position.set(bx, 0.145, 0);
      for (const sz of [-0.42, 0.42]) {
        const sideStrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.55, 0.025)), mats.steelDark);
        sideStrap.position.set(bx, 0.415, sz);
        pg.add(sideStrap);
      }
      pg.add(topStrap, botStrap);
    }
    root.add(pg);
    addGroundShadow(p.x, p.z, 3.6, 1.6);
    addRotCollider(p.x, p.z, 1.62, 0.65, rotY);
  };
  addPipeStack(23.2, 4.8, 0);
  addPipeStack(12.2, 20.8, Math.PI / 2);

  // F. Южная проходная: Heavy Ribbed Double Motorized Gate + Steel Floor Tracks + Guard Booth!
  const gateFrameW = 16.4;
  const gateTopBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateFrameW, 0.96, 1.48)), mats.hazard);
  gateTopBeam.position.set(map.gate.x, 5.45, map.gate.z);
  root.add(gateTopBeam);
  // Concrete support piers anchoring gate frame cleanly into side walls & floor
  for (const s of [-1, 1]) {
    const pierX = map.gate.x + s * (gateFrameW * 0.5 - 0.4);
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 6.2, 1.35)), mats.wallConcrete);
    pier.position.set(pierX, 3.1, map.gate.z);
    root.add(pier);
    addCollider(pierX, map.gate.z, 0.48, 0.72);
  }
  const floorTrack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateFrameW + 6, 0.06, 0.52)), mats.steelDark);
  floorTrack.position.set(map.gate.x, 0.03, map.gate.z);
  root.add(floorTrack);

  const buildGateLeaf = (xOffset: number): THREE.Group => {
    const leaf = new THREE.Group();
    leaf.position.set(map.gate.x + xOffset, 0, map.gate.z);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 4.96, 0.42)), mats.gateMat);
    panel.position.y = 2.5;
    leaf.add(panel);
    for (let rx = -3.0; rx <= 3.0; rx += 1.5) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 4.86, 0.52)), mats.steelDark);
      rib.position.set(rx, 2.5, 0);
      leaf.add(rib);
    }
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.45, 0.54)), mats.hazard);
    bar.position.y = 1.1;
    leaf.add(bar);
    root.add(leaf);
    return leaf;
  };
  const gateLeft = buildGateLeaf(-3.95);
  const gateRight = buildGateLeaf(3.95);

  const gateSignTex = createWallSignTexture('ПРОХОДНАЯ №13', 'ВЫХОД', '#e09a3c', 'none');
  signTextures.push(gateSignTex);
  const gateSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gateSignTex,
      normalMap: mats.enamelSignNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: mats.enamelSignRough,
      roughness: 1.0,
      metalness: 0.35,
      emissive: new THREE.Color(0x2a1a0a),
      emissiveMap: gateSignTex,
      emissiveIntensity: 0.32,
    }),
  );
  const gateHeaderSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 0.78)), gateSignMat);
  gateHeaderSign.position.set(map.gate.x, 5.45, map.gate.z - 0.76);
  gateHeaderSign.rotation.y = Math.PI;
  root.add(gateHeaderSign);

  const gateBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x331210,
      emissive: new THREE.Color(0xe62d20),
      emissiveIntensity: 2.1,
      roughness: 0.28,
    }),
  );
  const gateBeaconBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.14, 0.42)), mats.steelDark);
  gateBeaconBracket.position.set(map.gate.x, 6.0, map.gate.z - 0.56);
  const gateBeaconBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.44, 0.14, 12)), mats.steelDark);
  gateBeaconBase.position.set(map.gate.x, 6.14, map.gate.z - 0.56);
  const gateBeacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.44, 12)), gateBeaconMat);
  gateBeacon.position.set(map.gate.x, 6.42, map.gate.z - 0.56);
  root.add(gateBeaconBracket, gateBeaconBase, gateBeacon);

  // --- EXTERIOR NIGHT ENTRANCE COURTYARD & STREET («ЗАВОД №13») ---
  // Reuse photorealistic textured PBR materials instead of flat smooth solid colors
  const asphaltMat = mats.wetAsphalt;
  const roadLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d8876,
      normalMap: mats.wetAsphalt.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: mats.wetAsphalt.roughnessMap,
      roughness: 0.94,
    }),
  );
  const curbMat = mats.wallConcrete;
  const fenceConcreteMat = mats.wallConcrete;
  const boothWallMat = mats.wallTeal;
  const boothWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc26b,
      emissive: new THREE.Color(0xd98426),
      emissiveIntensity: 1.55,
      roughness: 0.25,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const sodiumBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd28c,
      emissive: new THREE.Color(0xff9c38),
      emissiveIntensity: 2.8,
      roughness: 0.28,
    }),
  );
  const redBarrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa62a20,
      map: mats.wallConcrete.map,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 0.78,
    }),
  );
  const whiteBarrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8c4ba,
      map: mats.wallConcrete.map,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 0.78,
    }),
  );

  // Rain-slick cracked asphalt approach road leading to South Gate
  const roadGeo = trackGeo(new THREE.PlaneGeometry(16.0, 52.0));
  const roadUv = roadGeo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < roadUv.count; i++) {
    roadUv.setXY(i, roadUv.getX(i) * 0.2, roadUv.getY(i) * 0.5);
  }
  roadUv.needsUpdate = true;
  const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(map.gate.x, 0.022, map.gate.z + 25.5);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Side curbs & faded painted road lines
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.2, 52.0)), curbMat);
    curb.position.set(map.gate.x + s * 8.15, 0.08, map.gate.z + 25.5);
    root.add(curb);

    const edgeLine = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.16, 48.0)), roadLineMat);
    edgeLine.rotation.x = -Math.PI / 2;
    edgeLine.position.set(map.gate.x + s * 6.9, 0.036, map.gate.z + 24.5);
    root.add(edgeLine);
  }
  for (let dz = 4; dz < 46; dz += 5.0) {
    const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 2.5)), roadLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(map.gate.x, 0.036, map.gate.z + dz);
    root.add(dash);
  }

  // Ribbed Soviet ПО-2 concrete perimeter fence flanking the entrance
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const fx = map.gate.x + side * (10.4 + i * 4.2);
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 3.1, 0.24)), fenceConcreteMat);
      panel.position.set(fx, 1.55, map.gate.z + 1.0);
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 3.35, 0.36)), curbMat);
      post.position.set(fx + side * 2.0, 1.675, map.gate.z + 1.0);
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.14, 0.36)), curbMat);
      cap.position.set(fx, 3.15, map.gate.z + 1.0);
      root.add(panel, post, cap);
    }
    addCollider(map.gate.x + side * 20.9, map.gate.z + 1.0, 12.6, 0.24);
  }

  // Soviet arched steel entrance portal «ЗАВОД №13» over the road
  const portalZ = map.gate.z + 15.8;
  for (const s of [-1, 1]) {
    const px = map.gate.x + s * 8.2;
    const pPillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 6.9, 1.15)), fenceConcreteMat);
    pPillar.position.set(px, 3.45, portalZ);
    const pCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.28, 1.42)), curbMat);
    pCap.position.set(px, 6.95, portalZ);
    root.add(pPillar, pCap);
    addCollider(px, portalZ, 0.62, 0.62);
  }
  const portalBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.6, 0.55, 0.68)), mats.steelDark);
  portalBeam.position.set(map.gate.x, 6.65, portalZ);
  root.add(portalBeam);
  const archSignTex = createWallSignTexture('ЗАВОД №13', 'МЕТАЛЛУРГИЧЕСКИЙ КОМБИНАТ', '#e28842', 'none');
  signTextures.push(archSignTex);
  const archSignFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 2.25, 0.22)), mats.steelDark);
  archSignFrame.position.set(map.gate.x, 7.65, portalZ);
  const archSignFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.4, 1.98)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: archSignTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: archSignTex,
        emissiveIntensity: 0.58,
        side: THREE.DoubleSide,
      }),
    ),
  );
  archSignFace.position.set(map.gate.x, 7.65, portalZ + 0.12);
  const archSignBack = archSignFace.clone();
  archSignBack.position.z = portalZ - 0.12;
  archSignBack.rotation.y = Math.PI;
  root.add(archSignFrame, archSignFace, archSignBack);

  // Exterior Guardhouse Booth (проходная) beside entrance + broken striped barrier arm
  const booth = new THREE.Group();
  booth.position.set(map.gate.x - 10.6, 0, map.gate.z + 5.8);
  const bBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.95, 3.2)), boothWallMat);
  bBody.position.y = 1.475;
  const bRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.22, 3.95)), mats.steelDark);
  bRoof.position.y = 3.04;
  const bWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.85, 1.15)), boothWindowMat);
  bWin.position.set(1.72, 1.68, 0);
  bWin.rotation.y = Math.PI / 2;
  const bWinMullV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.24, 0.09)), mats.steelDark);
  bWinMullV.position.set(1.74, 1.68, 0);
  const bWinSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 2.02)), mats.steelDark);
  bWinSill.position.set(1.74, 1.09, 0);
  const bWinFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 1.08)), boothWindowMat);
  bWinFront.position.set(0, 1.68, 1.62);
  const bWinFMull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 1.18, 0.08)), mats.steelDark);
  bWinFMull.position.set(0, 1.68, 1.64);
  const bWinFSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.1, 0.16)), mats.steelDark);
  bWinFSill.position.set(0, 1.12, 1.64);
  const bStep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.16, 0.9)), curbMat);
  bStep.position.set(0.2, 0.08, 2.0);
  booth.add(bWinMullV, bWinSill, bWinFMull, bWinFSill);
  // Crisp checkpoint facade sign («КПП · КОНТРОЛЬ») above guardhouse window
  const kppSignTex = createWallSignTexture('КПП · КОНТРОЛЬ', 'ПРОПУСКНОЙ ПУНКТ №1', '#e28842', 'none');
  signTextures.push(kppSignTex);
  const kppSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.1, 0.72)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: kppSignTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: kppSignTex,
        emissiveIntensity: 0.52,
        side: THREE.DoubleSide,
      }),
    ),
  );
  kppSign.position.set(0, 2.68, 1.63);
  booth.add(bBody, bRoof, bWin, bWinFront, bStep, kppSign);
  root.add(booth);
  addCollider(map.gate.x - 10.6, map.gate.z + 5.8, 1.78, 1.68);

  // Lifted/bent barrier boom arm (шлагбаум)
  const barStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 1.12, 0.38)), mats.hazard);
  barStand.position.set(map.gate.x - 7.3, 0.56, map.gate.z + 6.9);
  root.add(barStand);
  addCollider(map.gate.x - 7.3, map.gate.z + 6.9, 0.24, 0.24);
  const barPivot = new THREE.Group();
  barPivot.position.set(map.gate.x - 7.3, 0.98, map.gate.z + 6.9);
  barPivot.rotation.z = 0.52; // tilted halfway up like abandoned/broken
  for (let bi = 0; bi < 8; bi++) {
    const seg = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.1, 0.08)),
      bi % 2 === 0 ? redBarrierMat : whiteBarrierMat,
    );
    seg.position.set(0.45 + bi * 0.85, 0, 0);
    barPivot.add(seg);
  }
  root.add(barPivot);

  // Tall concrete sodium street lamp posts with soft Fresnel light cones
  const streetConeGeo = trackGeo(new THREE.ConeGeometry(4.8, 7.6, 22, 1, true));
  streetConeGeo.translate(0, -3.8, 0);
  const streetConeMat = trackMat(makeVolumetricConeMat(0xffa64c, 0.22));
  for (const [lx, lz, dir] of [
    [map.gate.x + 8.9, map.gate.z + 10.5, -1],
    [map.gate.x - 8.9, map.gate.z + 23.0, 1],
  ] as const) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 8.2, 10)), curbMat);
    pole.position.set(lx, 4.1, lz);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.14, 0.14)), mats.steelDark);
    arm.position.set(lx + dir * 1.15, 7.95, lz);
    const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.22, 0.48)), mats.steelDark);
    hood.position.set(lx + dir * 2.35, 7.82, lz);
    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.32)), sodiumBulbMat);
    bulb.position.set(lx + dir * 2.35, 7.68, lz);
    const cone = new THREE.Mesh(streetConeGeo, streetConeMat);
    cone.position.set(lx + dir * 2.35, 7.65, lz);
    root.add(pole, arm, hood, bulb, cone);
    addCollider(lx, lz, 0.28, 0.28);
  }

  // Exterior warm amber entrance light is pooled into animatedLights below to reduce NUM_POINT_LIGHTS in every shader.

  // Exterior distant night silhouette towers & aviation warning beacons beyond South Gate
  const siloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161c22,
      map: mats.wallConcrete.map,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 0.96,
    }),
  );
  const avBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x441010,
      emissive: new THREE.Color(0xff2c1c),
      emissiveIntensity: 3.4,
    }),
  );
  for (const [ox, oz, r, h] of [
    [-22, 26, 4.5, 28],
    [18, 30, 3.2, 34],
    [32, 20, 5.5, 22],
    [-8, 42, 6.0, 26],
  ]) {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.8, r, h, 20)), siloMat);
    tower.position.set(map.gate.x + ox, h * 0.5, map.gate.z + oz);
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), avBeaconMat);
    beacon.position.set(map.gate.x + ox, h + 0.35, map.gate.z + oz);
    root.add(tower, beacon);
  }

  // --- REAL 3D RECESSED MAINTENANCE TRENCH (КАНАВА) & DYNAMIC BREAKING STEEL GRATE ---
  const pitDepth = 2.65;
  const trench = new THREE.Group();
  trench.position.set(trenchPos.x, 0, trenchPos.z);

  // 4 concrete shaft walls descending to y = -2.65m (real textured concrete slabs!)
  const pitWallMat = mats.wallConcrete;
  for (const [px, pz, pw, pd] of [
    [0, -pitD * 0.5 - 0.14, pitW + 0.56, 0.28],
    [0, pitD * 0.5 + 0.14, pitW + 0.56, 0.28],
    [-pitW * 0.5 - 0.14, 0, 0.28, pitD],
    [pitW * 0.5 + 0.14, 0, 0.28, pitD],
  ] as const) {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pw, pitDepth, pd)), pitWallMat);
    wall.position.set(px, -pitDepth * 0.5, pz);
    wall.receiveShadow = true;
    trench.add(wall);
  }

  // Recessed wet concrete rubble pit floor + shallow oil puddle + debris chunks
  const pitFloorMat = mats.floor;
  const pitFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pitW + 0.4, 0.16, pitD + 0.4)), pitFloorMat);
  pitFloor.position.y = -pitDepth - 0.08;
  pitFloor.receiveShadow = true;
  trench.add(pitFloor);
  const pitWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1014,
      roughness: 0.32,
      metalness: 0.14,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const pitWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(pitW - 0.1, pitD - 0.1)), pitWaterMat);
  pitWater.rotation.x = -Math.PI / 2;
  pitWater.position.y = -pitDepth + 0.03;
  trench.add(pitWater);
  for (const [rx, rz, sx, sy, sz, rot] of [
    [-1.1, 0.55, 0.34, 0.14, 0.28, 0.4],
    [0.85, -0.42, 0.28, 0.12, 0.24, 1.1],
    [1.35, 0.72, 0.22, 0.1, 0.2, 2.0],
    [-0.4, -0.68, 0.3, 0.11, 0.22, 0.75],
  ] as const) {
    const chunk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), mats.wallConcrete);
    chunk.position.set(rx, -pitDepth + sy * 0.45, rz);
    chunk.rotation.y = rot;
    trench.add(chunk);
  }

  // Horizontal cast-iron utility pipes mounted along both inner pit walls with flanges
  for (const [pz, py, r, pMat] of [
    [-pitD * 0.5 + 0.18, -0.82, 0.11, mats.pipeWarm],
    [-pitD * 0.5 + 0.18, -1.68, 0.085, mats.pipeCool],
    [pitD * 0.5 - 0.18, -1.15, 0.12, mats.steelRusted],
  ] as const) {
    const pp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, pitW - 0.1, 16)), pMat);
    pp.rotation.z = Math.PI / 2;
    pp.position.set(0, py, pz);
    trench.add(pp);
    for (const fx of [-1.2, 0, 1.2]) {
      const fl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.09, 14)), mats.steelDark);
      fl.rotation.z = Math.PI / 2;
      fl.position.set(fx, py, pz);
      trench.add(fl);
    }
  }

  // Rusted vertical steel ladder bolted to inner north pit wall
  for (const lx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, pitDepth - 0.1, 0.055)), mats.steelRusted);
    rail.position.set(lx, -pitDepth * 0.5, -pitD * 0.5 + 0.14);
    trench.add(rail);
  }
  for (let ry = -pitDepth + 0.32; ry <= -0.22; ry += 0.34) {
    const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 10)), chromeMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, ry, -pitD * 0.5 + 0.14);
    trench.add(rung);
  }

  // Dim emergency bulkhead lamp deep inside the pit so shaft geometry reads during the fall cutscene
  const pitLampBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.12)), mats.steelDark);
  pitLampBox.position.set(1.55, -0.78, -pitD * 0.5 + 0.08);
  trench.add(pitLampBox);
  const pitLampBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.075, 10, 8)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x330d0a,
        emissive: new THREE.Color(0xe63a26),
        emissiveIntensity: 3.0,
      }),
    ),
  );
  pitLampBulb.position.set(1.55, -0.78, -pitD * 0.5 + 0.15);
  trench.add(pitLampBulb);
  // Pit emergency bulkhead light is pooled into animatedLights below to reduce NUM_POINT_LIGHTS in every shader.

  // Heavy hazard steel curb framing the opening cleanly at y = 0
  for (const [bx, bz, bw, bd] of [
    [0, -pitD * 0.5 - 0.11, pitW + 0.48, 0.22],
    [0, pitD * 0.5 + 0.11, pitW + 0.48, 0.22],
    [-pitW * 0.5 - 0.11, 0, 0.22, pitD + 0.04],
    [pitW * 0.5 + 0.11, 0, 0.22, pitD + 0.04],
  ] as const) {
    const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.055, bd)), mats.hazard);
    rim.position.set(bx, 0.025, bz);
    rim.receiveShadow = true;
    trench.add(rim);
  }
  // Anchor bolts around curb rim
  const curbBoltGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 6));
  const curbBoltCount = 12;
  const curbBolts = new THREE.InstancedMesh(curbBoltGeo, chromeMat, curbBoltCount);
  let cbi = 0;
  for (const bx of [-1.9, -0.95, 0, 0.95, 1.9]) {
    for (const bz of [-pitD * 0.5 - 0.11, pitD * 0.5 + 0.11]) {
      if (cbi >= curbBoltCount) break;
      dummy.position.set(bx, 0.06, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      curbBolts.setMatrixAt(cbi++, dummy.matrix);
    }
  }
  for (const bz of [-0.65, 0.65]) {
    if (cbi < curbBoltCount) {
      dummy.position.set(-pitW * 0.5 - 0.11, 0.06, bz);
      dummy.updateMatrix();
      curbBolts.setMatrixAt(cbi++, dummy.matrix);
    }
  }
  curbBolts.instanceMatrix.needsUpdate = true;
  curbBolts.computeBoundingSphere();
  trench.add(curbBolts);

  // Dual-leaf hinged heavy steel grating: starts 100% intact & flush, then buckles and snaps DOWN into the pit!
  const leafSpan = pitW * 0.5 - 0.015;
  const buildGrateLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (pitW * 0.5), 0.018, 0);
    const dir = -side; // points inward from wall hinge toward x = 0 center seam

    // Outer perimeter C-frame
    for (const fz of [-pitD * 0.5 + 0.055, pitD * 0.5 - 0.055]) {
      const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafSpan, 0.065, 0.095)), mats.steelDark);
      sideRail.position.set(dir * leafSpan * 0.5, 0, fz);
      pivot.add(sideRail);
    }
    const hingeEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.075, pitD - 0.04)), mats.steelDark);
    hingeEdge.position.set(dir * 0.055, 0, 0);
    pivot.add(hingeEdge);
    const seamEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.068, pitD - 0.04)), mats.steelRusted);
    seamEdge.position.set(dir * (leafSpan - 0.055), 0, 0);
    pivot.add(seamEdge);

    // 10 lengthwise heavy steel bearing bars spanning the leaf closely (solid intact appearance!)
    const barCount = 10;
    for (let i = 0; i < barCount; i++) {
      const frac = (i + 0.5) / barCount;
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.068, 0.048, pitD - 0.14)),
        i % 2 === 0 ? mats.steelRusted : mats.steelDark,
      );
      bar.position.set(dir * (0.11 + frac * (leafSpan - 0.22)), 0.002, 0);
      pivot.add(bar);
    }
    // 5 transverse cross tie bars
    for (const tz of [-0.95, -0.48, 0, 0.48, 0.95]) {
      const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafSpan - 0.04, 0.036, 0.052)), mats.steelDark);
      tie.position.set(dir * leafSpan * 0.5, -0.004, tz);
      pivot.add(tie);
    }
    return pivot;
  };
  const grateLeftPivot = buildGrateLeaf(-1);
  const grateRightPivot = buildGrateLeaf(1);
  trench.add(grateLeftPivot, grateRightPivot);

  // Center seam splice bolts (visible while intact, snap off when the grate breaks!)
  const seamBolts = new THREE.Group();
  for (const bz of [-0.88, -0.29, 0.29, 0.88]) {
    const sb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6)), chromeMat);
    sb.position.set(0, 0.048, bz);
    seamBolts.add(sb);
  }
  trench.add(seamBolts);

  // Dynamic grate break controller (0 = 100% intact flat steel grate, 0..0.25 = buckling strain, 0.25..1 = snapped open!)
  const setTrenchBreak = (amt: number) => {
    const a = THREE.MathUtils.clamp(amt, 0, 1);
    if (a <= 0.25) {
      const s = a / 0.25;
      const sag = s * 0.16;
      grateLeftPivot.rotation.set(0, 0, -sag);
      grateRightPivot.rotation.set(0, 0, sag);
      grateLeftPivot.position.y = 0.018 - s * 0.032;
      grateRightPivot.position.y = 0.018 - s * 0.032;
      seamBolts.visible = true;
      seamBolts.position.y = -s * 0.04;
    } else {
      const t = (a - 0.25) / 0.75;
      const eased = 1 - Math.pow(1 - t, 2.2);
      grateLeftPivot.rotation.set(eased * 0.035, 0, -(0.16 + eased * 1.24));
      grateRightPivot.rotation.set(-eased * 0.028, 0, 0.16 + eased * 1.22);
      grateLeftPivot.position.y = 0.018 - 0.032 - eased * 0.02;
      grateRightPivot.position.y = 0.018 - 0.032 - eased * 0.02;
      seamBolts.visible = false;
    }
  };
  setTrenchBreak(1.0); // default broken state for free-roam gameplay; cutscene sets 0 on start!

  // Tipped orange safety cone lying next to the trench
  const coneTipped = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.56, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xcc4a1e, roughness: 0.62 })),
  );
  coneTipped.position.set(-2.65, 0.16, 0.85);
  coneTipped.rotation.set(0.12, 0.6, Math.PI * 0.44);
  trench.add(coneTipped);
  // Subtle crimson emergency caution glow spilling right at the rim
  const rimGlow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 14)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x330d0a,
        emissive: new THREE.Color(0xe63524),
        emissiveIntensity: 3.2,
      }),
    ),
  );
  rimGlow.position.set(2.58, 0.07, -1.25);
  trench.add(rimGlow);
  root.add(trench);
  // Prevent Sanya & Denis from walking on thin air across the open broken pit (wide 7m+ aisles remain on both sides)
  addCollider(trenchPos.x, trenchPos.z, pitW * 0.46, pitD * 0.44);

  // --- BROKEN OVERHEAD ELEVATOR SHAFT №13 ABOVE MAIN HALL (where Sanya crashes through from the lobby!) ---
  {
    const dropPos = map.cellToWorld(14.5, 20.6);
    const chute = new THREE.Group();
    chute.name = 'elevator_shaft_13_drop';
    chute.position.set(dropPos.x, MAIN_HALL_HEIGHT - 0.12, dropPos.z);

    // Wide square dark recessed shaft opening flush under ceiling
    const shaftW = 4.6;
    const shaftD = 4.6;
    const darkOpening = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(shaftW, shaftD)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x020305 })),
    );
    darkOpening.rotation.x = Math.PI / 2;
    darkOpening.position.y = -0.02;
    chute.add(darkOpening);

    // Deep steel shaft throat collar descending 0.85m below ceiling (reads like a real elevator shaft, not a flat vent!)
    for (const [fx, fz, fw, fd] of [
      [0, -shaftD * 0.5 - 0.14, shaftW + 0.56, 0.28],
      [0, shaftD * 0.5 + 0.14, shaftW + 0.56, 0.28],
      [-shaftW * 0.5 - 0.14, 0, 0.28, shaftD],
      [shaftW * 0.5 + 0.14, 0, 0.28, shaftD],
    ] as const) {
      const wallCollar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.88, fd)), mats.steelDark);
      wallCollar.position.set(fx, -0.44, fz);
      chute.add(wallCollar);
    }

    // Yellow/black hazard rim framing the shaft mouth
    for (const [fx, fz, fw, fd] of [
      [0, -shaftD * 0.5 - 0.16, shaftW + 0.64, 0.34],
      [0, shaftD * 0.5 + 0.16, shaftW + 0.64, 0.34],
      [-shaftW * 0.5 - 0.16, 0, 0.34, shaftD + 0.04],
      [shaftW * 0.5 + 0.16, 0, 0.34, shaftD + 0.04],
    ] as const) {
      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.16, fd)), mats.hazard);
      rim.position.set(fx, -0.92, fz);
      chute.add(rim);
    }

    // Two heavy vertical elevator guide rail stubs descending from the shaft walls (snapped off cleanly)
    for (const s of [-1, 1] as const) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.2, 0.24)), mats.steelRusted);
      rail.position.set(s * (shaftW * 0.5 - 0.14), -1.15, -0.15);
      rail.rotation.z = s * 0.08;
      chute.add(rail);
      const railFlange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.25, 0.1)), chromeMat);
      railFlange.position.set(s * (shaftW * 0.5 - 0.26), -1.15, -0.15);
      railFlange.rotation.z = s * 0.08;
      chute.add(railFlange);
    }

    // Torn bipartite elevator sliding doors jammed ajar & buckled downward at the shaft lip
    for (const s of [-1, 1] as const) {
      const doorLeaf = new THREE.Group();
      doorLeaf.position.set(s * 1.92, -0.82, shaftD * 0.35);
      doorLeaf.rotation.z = s * 0.34;
      doorLeaf.rotation.x = 0.22 * s;
      doorLeaf.rotation.y = s * 0.16;
      const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.08, 1.95)), mats.steelRusted);
      leaf.position.x = -s * 0.58;
      doorLeaf.add(leaf);
      const leafBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.1, 0.26)), mats.hazard);
      leafBand.position.set(-s * 0.58, -0.02, 0.62);
      doorLeaf.add(leafBand);
      chute.add(doorLeaf);
    }

    // Enamel Soviet shaft sign mounted on north inner collar facing the player on impact wake-up
    const shaftSignTex = createWallSignTexture('ШАХТА №13 · ОБРЫВ', 'ГРУЗОВОЙ ЛИФТ', '#ff5b46');
    signTextures.push(shaftSignTex);
    const shaftSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: shaftSignTex,
        emissive: new THREE.Color(0x3a0c08),
        emissiveIntensity: 0.45,
        roughness: 0.52,
        metalness: 0.35,
      }),
    );
    const shaftSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 0.68)), shaftSignMat);
    shaftSign.position.set(0, -0.5, -shaftD * 0.5 + 0.04);
    chute.add(shaftSign);

    // Crimson shaft emergency warning beacon on the south-east corner collar
    const shaftBeacon = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 12)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3b0c09,
          emissive: new THREE.Color(0xe63524),
          emissiveIntensity: 3.4,
        }),
      ),
    );
    shaftBeacon.position.set(1.65, -1.04, shaftD * 0.5 + 0.12);
    chute.add(shaftBeacon);

    // Three snapped steel hoist cables dangling visibly down from inside the elevator shaft!
    const hangingCables: Array<THREE.Vector3[]> = [
      [
        new THREE.Vector3(-0.75, 0.1, -0.55),
        new THREE.Vector3(-0.82, -1.65, -0.45),
        new THREE.Vector3(-0.62, -3.1, -0.25),
        new THREE.Vector3(-0.88, -4.35, -0.5),
      ],
      [
        new THREE.Vector3(0.68, 0.1, -0.25),
        new THREE.Vector3(0.84, -1.85, -0.15),
        new THREE.Vector3(0.55, -3.45, 0.12),
        new THREE.Vector3(0.72, -4.65, -0.1),
      ],
      [
        new THREE.Vector3(-0.1, 0.1, 0.65),
        new THREE.Vector3(0.12, -1.4, 0.55),
        new THREE.Vector3(-0.18, -2.85, 0.72),
      ],
    ];
    for (const hPts of hangingCables) {
      const hCurve = new THREE.CatmullRomCurve3(hPts, false, 'catmullrom', 0.45);
      const hMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(hCurve, 18, 0.036, 7, false)),
        chromeMat,
      );
      chute.add(hMesh);
    }

    // Dusty cold-red shaft beam spilling down from the shattered elevator shaft overhead
    const dropShaft = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.2, MAIN_HALL_HEIGHT - 0.8, 18, 1, true)),
      makeVolumetricConeMat(0xb84c3c, 0.06),
    );
    dropShaft.position.set(0, -(MAIN_HALL_HEIGHT - 0.8) * 0.5 - 0.4, 0);
    chute.add(dropShaft);

    root.add(chute);

    // Crashed freight elevator №13 wreckage scattered on the Main Hall floor beneath the shaft
    const wreck = new THREE.Group();
    wreck.name = 'elevator_wreck_debris';
    wreck.position.set(dropPos.x, 0, dropPos.z);

    // Twisted dark steel elevator cage chassis beam lying across the drop impact zone
    const bentBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.18, 0.2)), mats.steelDark);
    bentBeam.position.set(-0.35, 0.09, -0.78);
    bentBeam.rotation.set(0.06, 0.34, -0.07);
    wreck.add(bentBeam);

    // Bent diamond-plate elevator floor slab crumpled at an angle
    const grateSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.1, 1.65)), mats.diamondPlate);
    grateSlab.position.set(0.95, 0.2, -0.62);
    grateSlab.rotation.set(0.22, -0.46, -0.16);
    wreck.add(grateSlab);

    // Battered elevator cabin control panel with glowing red ERR indicator lying beside the wreckage
    const panelBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.72, 0.16)), mats.steelDark);
    panelBox.position.set(-1.32, 0.11, -0.62);
    panelBox.rotation.set(-Math.PI / 2 + 0.14, 0.28, -0.35);
    wreck.add(panelBox);
    const panelErr = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.02)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3b0c09,
          emissive: new THREE.Color(0xe63524),
          emissiveIntensity: 2.8,
        }),
      ),
    );
    panelErr.position.set(-1.32, 0.2, -0.52);
    panelErr.rotation.set(-Math.PI / 2 + 0.14, 0.28, -0.35);
    wreck.add(panelErr);

    // Broken cage vertical bar rack leaning beside the crumpled slab
    const cageRack = new THREE.Group();
    cageRack.position.set(-1.38, 0.04, 0.12);
    cageRack.rotation.set(-0.14, 0.62, 0.18);
    const barFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.07, 0.07)), mats.steelRusted);
    barFrame.position.set(0, 0.05, -0.5);
    cageRack.add(barFrame);
    const barFrame2 = barFrame.clone();
    barFrame2.position.z = 0.5;
    cageRack.add(barFrame2);
    const wreckBarGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 6));
    wreckBarGeo.rotateX(Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      const wb = new THREE.Mesh(wreckBarGeo, mats.steelDark);
      wb.position.set(i * 0.28, 0.05, 0);
      cageRack.add(wb);
    }
    wreck.add(cageRack);

    // Cracked yellow safety handrail snapped off the cage wall
    const railPiece1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.55, 8)), mats.railYellow);
    railPiece1.position.set(-0.85, 0.055, 0.26);
    railPiece1.rotation.set(0, 0.42, Math.PI / 2 - 0.06);
    wreck.add(railPiece1);
    const railPiece2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.92, 8)), mats.railYellow);
    railPiece2.position.set(1.25, 0.05, 0.36);
    railPiece2.rotation.set(0.04, -0.88, Math.PI / 2);
    wreck.add(railPiece2);

    // Three snapped coiled steel hoist cables spilling across the concrete floor
    const cableConfigs: Array<THREE.Vector3[]> = [
      [
        new THREE.Vector3(-0.55, 0.06, -0.95),
        new THREE.Vector3(-0.18, 0.09, -0.22),
        new THREE.Vector3(0.42, 0.07, 0.14),
        new THREE.Vector3(0.75, 0.1, -0.18),
        new THREE.Vector3(0.32, 0.06, -0.64),
      ],
      [
        new THREE.Vector3(0.62, 0.06, -1.12),
        new THREE.Vector3(1.22, 0.1, -0.65),
        new THREE.Vector3(1.48, 0.07, 0.02),
        new THREE.Vector3(0.95, 0.06, 0.44),
      ],
      [
        new THREE.Vector3(-1.35, 0.05, -0.78),
        new THREE.Vector3(-1.62, 0.08, -0.15),
        new THREE.Vector3(-1.12, 0.07, 0.48),
        new THREE.Vector3(-0.45, 0.05, 0.62),
      ],
    ];
    for (const pts of cableConfigs) {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
      const cableMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 24, 0.038, 7, false)),
        chromeMat,
      );
      wreck.add(cableMesh);
    }

    // Scattered cracked concrete chunks & scorched floor dust ring
    const chunkGeo = trackGeo(new THREE.DodecahedronGeometry(0.18, 0));
    const chunkOffsets: Array<[number, number, number]> = [
      [-1.55, -0.92, 1.1],
      [-0.85, -1.25, 0.85],
      [0.25, -1.32, 1.2],
      [1.42, -1.05, 0.95],
      [1.68, -0.22, 0.78],
      [-1.82, 0.24, 0.9],
      [0.12, 0.56, 0.7],
      [1.36, 0.72, 0.82],
    ];
    for (const [cx, cz, s] of chunkOffsets) {
      const ch = new THREE.Mesh(chunkGeo, mats.wallConcrete);
      ch.position.set(cx, 0.08 * s, cz);
      ch.rotation.set(cx * 1.4, cz * 1.8, s);
      ch.scale.set(s * 1.2, s * 0.58, s * 0.95);
      wreck.add(ch);
    }

    root.add(wreck);
  }

  // --- INDUSTRIAL HORROR CORPSES, CNC OPERATOR & SKELETONS ---
  const boneTex = createBoneTextures(8);
  signTextures.push(boneTex.map, boneTex.normalMap, boneTex.roughnessMap);
  const boneRemainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: boneTex.map,
      normalMap: boneTex.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: boneTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.03,
    }),
  );
  const corpseFabricTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, 128, 128);
    let seed = 701;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Subtle woven cotton & oil-stained workwear mottling
    for (let y = 0; y < 128; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y, 128, 1);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(40,34,26,${0.12 + rand() * 0.24})`;
      ctx.beginPath();
      ctx.arc(rand() * 128, rand() * 128, 6 + rand() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    signTextures.push(tex);
    return tex;
  })();
  const corpseSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x867c74,
      map: corpseFabricTex,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const corpseSuitBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x355066,
      map: corpseFabricTex,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
    }),
  );
  const corpseSuitNavyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a364a,
      map: corpseFabricTex,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 1.0,
      metalness: 0.06,
    }),
  );
  const driedStainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x280c0a,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: mats.floor.roughnessMap,
      roughness: 0.72,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const fallenHatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa68424,
      normalMap: mats.craneYellow.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: mats.craneYellow.roughnessMap,
      metalnessMap: mats.craneYellow.metalnessMap,
      roughness: 1.0,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const socketDarkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x050506 }));

  const addFloorStain = (x: number, z: number, rx: number, rz: number, rot = 0) => {
    const st = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1, 14)), driedStainMat);
    st.rotation.x = -Math.PI / 2;
    st.rotation.z = rot;
    st.scale.set(rx, rz, 1);
    st.position.set(x, 0.018, z);
    root.add(st);
  };

  const addFallenHardHat = (x: number, z: number, rotY = 0.5) => {
    const hg = new THREE.Group();
    hg.position.set(x, 0.11, z);
    hg.rotation.set(Math.PI * 0.92, rotY, 0.24);
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      fallenHatMat,
    );
    dome.scale.set(0.96, 0.92, 1.06);
    const brim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.162, 0.018, 7, 20)), fallenHatMat);
    brim.rotation.x = Math.PI / 2;
    const crest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.032, 0.25)), fallenHatMat);
    crest.position.set(0, 0.138, 0);
    const liner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.014, 6, 16)), mats.rubber);
    liner.rotation.x = Math.PI / 2;
    liner.position.set(0, 0.024, 0);
    hg.add(dome, brim, crest, liner);
    root.add(hg);
  };

  const buildSkull = (): THREE.Group => {
    const sk = new THREE.Group();
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 14, 12)), boneRemainMat);
    dome.scale.set(0.88, 1.02, 1.08);
    sk.add(dome);
    const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.075, 0.11)), boneRemainMat);
    jaw.position.set(0, -0.075, 0.045);
    sk.add(jaw);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), socketDarkMat);
      eye.position.set(s * 0.042, 0.012, 0.098);
      sk.add(eye);
    }
    const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.042, 4)), socketDarkMat);
    nose.position.set(0, -0.022, 0.115);
    nose.rotation.x = Math.PI * 0.45;
    sk.add(nose);
    return sk;
  };

  const buildSlumpedSkeleton = (cx: number, cz: number, rotY: number, withHat = true) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    // Spine + pelvis
    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.11, 0.18)), boneRemainMat);
    pelvis.position.set(0, 0.11, 0);
    g.add(pelvis);
    const spine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.48, 8)), boneRemainMat);
    spine.position.set(0, 0.34, -0.06);
    spine.rotation.x = 0.28;
    g.add(spine);
    // Curved ribcage arcs
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145 - Math.abs(r - 2) * 0.012, 0.014, 6, 14, Math.PI * 1.45)), boneRemainMat);
      rib.position.set(0, 0.28 + r * 0.056, -0.03 + r * 0.012);
      rib.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 0.78);
      g.add(rib);
    }
    // Slumped legs & femurs in dark boots
    for (const s of [-1, 1]) {
      const femur = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.02, 0.42, 7)), boneRemainMat);
      femur.position.set(s * 0.12, 0.08, 0.2);
      femur.rotation.set(Math.PI / 2 - 0.12, s * 0.22, 0);
      g.add(femur);
      const tibia = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.016, 0.38, 7)), boneRemainMat);
      tibia.position.set(s * 0.19, 0.06, 0.56);
      tibia.rotation.set(Math.PI / 2, -s * 0.15, 0);
      g.add(tibia);
      const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.1, 0.22)), rubberMat);
      boot.position.set(s * 0.22, 0.05, 0.76);
      g.add(boot);
      // Dropped arms
      const humerus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.016, 0.32, 6)), boneRemainMat);
      humerus.position.set(s * 0.22, 0.36, 0.06);
      humerus.rotation.set(0.32, 0, -s * 0.36);
      g.add(humerus);
    }
    // Tilted skull resting on chest/ribcage
    const sk = buildSkull();
    sk.position.set(0.04, 0.62, 0.04);
    sk.rotation.set(0.45, -0.35, 0.28);
    g.add(sk);

    root.add(g);
    addFloorStain(p.x, p.z, 0.85, 0.65, rotY);
    if (withHat) addFallenHardHat(p.x + Math.cos(rotY) * 0.52, p.z - Math.sin(rotY) * 0.45, rotY + 0.8);
  };

  // 1. DEAD CNC OPERATOR slumped dead over a steel work stool right beside RMC Lathe (23.5, 14.5)
  {
    const latheP = map.cellToWorld(23.5, 14.5);
    const p = { x: latheP.x, z: latheP.z + 1.18 };
    const op = new THREE.Group();
    op.position.set(p.x, 0, p.z);
    op.rotation.y = Math.PI; // facing North straight into lathe apron/handwheels

    // Overturned/crooked shop stool beneath him
    const stoolSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14)), mats.steelDark);
    stoolSeat.position.y = 0.52;
    op.add(stoolSeat);
    for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6)), mats.steelRusted);
      leg.position.set(lx, 0.26, lz);
      op.add(leg);
    }
    // Legs seated bent forward
    for (const s of [-1, 1]) {
      const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.09, 0.34, 6, 10)), corpseSuitBlueMat);
      thigh.position.set(s * 0.14, 0.56, 0.18);
      thigh.rotation.x = Math.PI / 2 - 0.18;
      op.add(thigh);
      const shin = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.36, 6, 10)), corpseSuitBlueMat);
      shin.position.set(s * 0.16, 0.26, 0.36);
      shin.rotation.x = 0.15;
      op.add(shin);
      const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.11, 0.26)), rubberMat);
      boot.position.set(s * 0.16, 0.055, 0.44);
      op.add(boot);
    }
    // Slumped torso bent forward across lathe controls
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.21, 0.38, 8, 14)), corpseSuitBlueMat);
    torso.position.set(0.02, 0.88, 0.26);
    torso.rotation.set(1.12, 0, -0.18);
    op.add(torso);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 14, 12)), corpseSkinMat);
    head.position.set(0.08, 1.0, 0.58);
    head.scale.set(0.9, 1.05, 1.02);
    head.rotation.set(0.4, 0.65, -0.5);
    op.add(head);
    // Lifeless left arm dangling to floor, right hand outstretched onto machine
    const lArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.46, 6, 10)), corpseSuitBlueMat);
    lArm.position.set(-0.24, 0.68, 0.32);
    lArm.rotation.set(0.22, 0, 0.32);
    op.add(lArm);
    const lHand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 10, 8)), corpseSkinMat);
    lHand.position.set(-0.34, 0.42, 0.39);
    op.add(lHand);
    const rArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.44, 6, 10)), corpseSuitBlueMat);
    rArm.position.set(0.22, 0.98, 0.48);
    rArm.rotation.set(1.42, -0.2, 0);
    op.add(rArm);
    const rHand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 10, 8)), corpseSkinMat);
    rHand.position.set(0.28, 1.04, 0.74);
    op.add(rHand);

    root.add(op);
    addFloorStain(p.x, p.z - 0.15, 1.05, 0.78, 0.4);
    addFallenHardHat(p.x + 0.72, p.z + 0.38, 1.15);
    addCollider(p.x, p.z, 0.45, 0.45);
  }

  // 2. SLUMPED SECURITY GUARD CORPSE inside South Lobby near the collapsed trench
  {
    const p = map.cellToWorld(11.6, 29.8);
    const grd = new THREE.Group();
    grd.position.set(p.x, 0, p.z);
    grd.rotation.y = Math.PI * 0.42;
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.2, 0.42, 8, 12)), corpseSuitNavyMat);
    torso.position.set(0, 0.42, 0);
    torso.rotation.set(-0.32, 0, 0.12);
    grd.add(torso);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), corpseSkinMat);
    head.position.set(-0.04, 0.72, -0.06);
    head.rotation.set(0.38, 0.3, 0.55);
    grd.add(head);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.58, 6, 10)), corpseSuitNavyMat);
      leg.position.set(s * 0.14, 0.11, 0.34);
      leg.rotation.set(Math.PI / 2, s * 0.18, 0);
      grd.add(leg);
      const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.1, 0.26)), rubberMat);
      boot.position.set(s * 0.2, 0.055, 0.72);
      grd.add(boot);
    }
    root.add(grd);
    addFloorStain(p.x + 0.15, p.z + 0.2, 0.92, 0.7, 0.2);
    addCollider(p.x, p.z, 0.42, 0.42);
  }

  // 3. BOILER WORKER SKELETON slumped against West boiler pipe wall
  buildSlumpedSkeleton(3.0, 14.0, Math.PI * 0.46, true);

  // 4. PUMP STATION SKELETAL REMAINS beside NW corner
  buildSlumpedSkeleton(6.2, 3.0, -Math.PI * 0.65, false);
  {
    const skP = map.cellToWorld(6.2, 3.0);
    addCollider(skP.x, skP.z, 0.36, 0.36);
  }

  // 5. HANGING CHAIN SKELETON tucked darkly in Storage NE alcove (anchored straight up to ceiling!)
  {
    const p = map.cellToWorld(27.5, 7.6);
    const ceilY = ceilingHeightAt(p.x, p.z);
    const hg = new THREE.Group();
    hg.position.set(p.x, 2.35, p.z);
    hg.rotation.y = -0.8;
    const sk = buildSkull();
    sk.position.set(0, 0.48, 0.04);
    sk.rotation.set(0.32, 0.15, 0.18);
    hg.add(sk);
    const spine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.56, 7)), boneRemainMat);
    spine.position.set(0, 0.14, 0);
    hg.add(spine);
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14 - Math.abs(r - 2) * 0.014, 0.014, 6, 12, Math.PI * 1.4)), boneRemainMat);
      rib.position.set(0, 0.08 + r * 0.058, 0.02);
      rib.rotation.set(Math.PI / 2, 0, Math.PI * 0.8);
      hg.add(rib);
    }
    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.15)), boneRemainMat);
    pelvis.position.set(0, -0.18, 0);
    hg.add(pelvis);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.017, 0.66, 6)), boneRemainMat);
      leg.position.set(s * 0.1, -0.54, 0);
      leg.rotation.z = s * 0.08;
      hg.add(leg);
      const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.014, 0.52, 6)), boneRemainMat);
      arm.position.set(s * 0.2, 0.06, 0.03);
      arm.rotation.z = s * 0.14;
      hg.add(arm);
    }
    root.add(hg);
    // Anchor heavy rusted steel hanging chain from skull mount straight up to exact ceiling slab
    addSuspensionRod(p.x, p.z, 2.86, ceilY, 0.032);
    addFloorStain(p.x, p.z, 0.72, 0.72, 0);
  }

  // --- 6. INSTANCED ENVIRONMENTAL PROPS (Ribbed drums & framed wooden crates) ---
  const drumSpots: Array<[number, number]> = [
    [11.8, 27.6], [12.4, 28.0], [17.4, 27.5],
    [12.2, 12.2], [17.2, 12.5], [17.0, 19.2],
    [2.4, 19.2], [2.9, 19.5], [6.8, 12.4],
    [22.4, 19.6], [27.0, 13.0], [26.8, 20.6],
    [23.2, 3.6], [23.8, 3.9], [27.2, 6.8],
    [5.8, 2.8], [6.3, 3.0], [11.6, 5.8],
  ];
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 1.05, 24));
  const drumRibGeo = trackGeo(new THREE.TorusGeometry(0.385, 0.025, 10, 24));
  const drumInst = new THREE.InstancedMesh(drumGeo, mats.pipeWarm, drumSpots.length);
  const drumRibInst = new THREE.InstancedMesh(drumRibGeo, mats.steelDark, drumSpots.length * 2);
  const tintColor = new THREE.Color();
  drumSpots.forEach(([cx, cz], i) => {
    const p = map.cellToWorld(cx, cz);
    const s = 0.92 + (i % 4) * 0.04;
    dummy.position.set(p.x, 0.525 * s, p.z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    drumInst.setMatrixAt(i, dummy.matrix);
    tintColor.setHex(i % 3 === 0 ? 0x3b585f : i % 3 === 1 ? 0x7e4226 : 0x51594d);
    drumInst.setColorAt(i, tintColor);

    for (let r = 0; r < 2; r++) {
      dummy.position.set(p.x, (r === 0 ? 0.35 : 0.72) * s, p.z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      drumRibInst.setMatrixAt(i * 2 + r, dummy.matrix);
    }
    addGroundShadow(p.x, p.z, 1.35, 1.35);
    addCollider(p.x, p.z, 0.40 * s, 0.40 * s);
  });
  [drumInst, drumRibInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    root.add(m);
  });
  if (drumInst.instanceColor) drumInst.instanceColor.needsUpdate = true;
  modelUpgradeHooks.push((pack) => {
    const barrelAsset = pack.models.barrel;
    if (!barrelAsset) return;
    drumInst.visible = false;
    drumRibInst.visible = false;
    drumSpots.forEach(([cx, cz], i) => {
      const p = map.cellToWorld(cx, cz);
      const s = 1.05 + (i % 4) * 0.045;
      const b = cloneNormalizedModel(barrelAsset, s);
      b.position.set(p.x, 0, p.z);
      b.rotation.y = i * 1.1;
      root.add(b);
      registerCullable(b, p.x, p.z, 38, 25);
    });
  });

  // Braced wooden shipping crates
  const crateSpots: Array<[number, number, number]> = [
    [16.8, 28.0, 0.2], [23.2, 7.2, 0.5], [27.2, 4.4, 0.1],
    [11.4, 21.6, -0.3], [7.2, 20.6, 0.4], [21.6, 12.2, -0.15],
  ];
  const crateGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.9, 1.1));
  const crateTrimGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.1, 1.18));
  const crateInst = new THREE.InstancedMesh(crateGeo, woodMat, crateSpots.length);
  const crateTrimInst = new THREE.InstancedMesh(crateTrimGeo, woodDarkMat, crateSpots.length * 2);
  crateSpots.forEach(([cx, cz, ry], i) => {
    const p = map.cellToWorld(cx, cz);
    dummy.position.set(p.x, 0.45, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    crateInst.setMatrixAt(i, dummy.matrix);

    for (let t = 0; t < 2; t++) {
      dummy.position.set(p.x, t === 0 ? 0.05 : 0.85, p.z);
      dummy.updateMatrix();
      crateTrimInst.setMatrixAt(i * 2 + t, dummy.matrix);
    }
    addGroundShadow(p.x, p.z, 1.9, 1.9);
    addCollider(p.x, p.z, 0.58, 0.58);
  });
  [crateInst, crateTrimInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    root.add(m);
  });
  modelUpgradeHooks.push((pack) => {
    const crateAsset = pack.models.wooden_crate;
    if (!crateAsset) return;
    crateInst.visible = false;
    crateTrimInst.visible = false;
    const h = crateAsset.size.y;
    crateSpots.forEach(([cx, cz, ry], i) => {
      const p = map.cellToWorld(cx, cz);
      const s = 1.36;
      const bot = cloneNormalizedModel(crateAsset, s);
      bot.position.set(p.x, 0, p.z);
      bot.rotation.y = ry;
      root.add(bot);
      groundToY(bot, 0);
      registerCullable(bot, p.x, p.z, 38, 25);
      // Stack a second slightly offset crate flush on top of bottom crate's exact max.y
      if (i % 2 === 0) {
        bot.updateMatrixWorld(true);
        _groundBox.setFromObject(bot);
        const topY = _groundBox.isEmpty() ? h * s : _groundBox.max.y;
        const top = cloneNormalizedModel(crateAsset, s * 0.92);
        top.position.set(p.x + 0.04, topY, p.z - 0.03);
        top.rotation.y = ry + 0.22;
        root.add(top);
        groundToY(top, topY);
        registerCullable(top, p.x, p.z, 38, 25);
      }
    });
  });

  // --- 6B. AUTHENTIC SOVIET INDUSTRIAL PROPS (cable reels, gas racks, workbenches, pipe stacks, tipped drums, pallets, rubble) ---
  const addCableReel = (cx: number, cz: number, rotY: number, scale = 1.0) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, 0, p.z);
    rg.rotation.y = rotY;
    rg.scale.setScalar(scale);

    const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 22));
    const fL = new THREE.Mesh(flangeGeo, woodMat);
    fL.rotation.z = Math.PI / 2;
    fL.position.set(-0.34, 0.68, 0);
    const fR = fL.clone();
    fR.position.x = 0.34;
    // Wooden radial cross-battens & stamped steel reinforcement rings + tie-rod bolts on both flanges
    for (const sx of [-0.385, 0.385]) {
      const battenA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 1.24, 0.11)), woodDarkMat);
      battenA.position.set(sx, 0.68, 0);
      const battenB = battenA.clone();
      battenB.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.65, 0.022, 6, 22)), mats.steelRusted);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx, 0.68, 0);
      const hubPlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.035, 14)), mats.steelDark);
      hubPlate.rotation.z = Math.PI / 2;
      hubPlate.position.set(sx, 0.68, 0);
      rg.add(battenA, battenB, ring, hubPlate);
      for (let bi = 0; bi < 6; bi++) {
        const ba = (bi / 6) * Math.PI * 2;
        const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6)), chromeMat);
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(sx, 0.68 + Math.cos(ba) * 0.44, Math.sin(ba) * 0.44);
        rg.add(bolt);
      }
    }
    const cableCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.62, 20)), rubberMat);
    cableCore.rotation.z = Math.PI / 2;
    cableCore.position.set(0, 0.68, 0);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 12)), mats.steelRusted);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(0, 0.68, 0);
    // Steel ribbed wraps simulating heavy armored copper cable coils
    for (let r = -2; r <= 2; r++) {
      const wrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.505, 0.026, 6, 20)), rubberMat);
      wrap.rotation.y = Math.PI / 2;
      wrap.position.set(r * 0.105, 0.68, 0);
      rg.add(wrap);
    }
    // Trailing armored cable unspooled smoothly onto the concrete floor
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.24, 0.34),
      new THREE.Vector3(0.12, 0.05, 0.68),
      new THREE.Vector3(-0.24, 0.032, 0.96),
      new THREE.Vector3(0.18, 0.032, 1.24),
    ]);
    const tailCable = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.032, 7, false)), rubberMat);
    // Corner timber chocks preventing reel from rolling
    for (const s of [-1, 1]) {
      const chock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.13, 0.18)), woodDarkMat);
      chock.position.set(0, 0.065, s * 0.42);
      rg.add(chock);
    }
    rg.add(fL, fR, cableCore, hub, tailCable);
    root.add(rg);
    addGroundShadow(p.x, p.z, 1.8 * scale, 1.6 * scale);
    addRotCollider(p.x, p.z, 0.42 * scale, 0.68 * scale, rotY);
  };

  addCableReel(5.4, 11.4, 0.4, 1.0);     // Boiler/Main north flank (clear of gas rack & bays)
  addCableReel(17.5, 16.0, -0.45, 0.96);  // Main Hall east flank
  addCableReel(17.4, 31.2, 0.42, 0.92);   // South Lobby SE corner (clear of generator & locker)
  addCableReel(2.2, 13.0, 0.25, 1.0);     // Boiler Room NW
  addCableReel(26.9, 17.6, -0.5, 1.02);   // RMC east bay
  addCableReel(21.5, 2.6, 0.55, 1.05);    // Metal Storage NW corner (clear of rack!)

  const oxygenBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x265c8c,
      normalMap: mats.enamelSignNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: mats.enamelSignRough,
      roughness: 1.0,
      metalness: 0.68,
    }),
  );
  const propaneRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99261d,
      normalMap: mats.enamelSignNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: mats.enamelSignRough,
      roughness: 1.0,
      metalness: 0.62,
    }),
  );
  const toolboxRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a2820,
      normalMap: mats.enamelSignNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: mats.enamelSignRough,
      roughness: 1.0,
      metalness: 0.58,
    }),
  );
  const addGasCylinderRack = (cx: number, cz: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const cg = new THREE.Group();
    cg.position.set(p.x, 0, p.z);
    cg.rotation.y = rotY;

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.08, 0.64)), mats.steelDark);
    base.position.y = 0.04;
    cg.add(base);
    // Steel cage frame rails with side guard bars & curved hazard safety chain
    for (const sx of [-0.65, 0.65]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.28, 0.05)), mats.steelRusted);
      post.position.set(sx, 0.68, -0.27);
      const sideBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.05, 0.54)), mats.steelRusted);
      sideBar.position.set(sx, 0.96, 0);
      const frontPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.96, 0.045)), mats.steelDark);
      frontPost.position.set(sx, 0.52, 0.25);
      cg.add(post, sideBar, frontPost);
    }
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.07, 0.04)), mats.hazard);
    strap.position.set(0, 0.96, 0.25);
    const backRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.08, 0.05)), mats.steelRusted);
    backRail.position.set(0, 1.24, -0.27);
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.72, 0.26),
      new THREE.Vector3(0, 0.64, 0.28),
      new THREE.Vector3(0.62, 0.72, 0.26),
    ]);
    const chain = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(chainCurve, 10, 0.012, 6, false)), chromeMat);
    cg.add(strap, backRail, chain);

    const matsCycle = [oxygenBlueMat, propaneRedMat, oxygenBlueMat];
    for (let i = 0; i < 3; i++) {
      const tx = -0.38 + i * 0.38;
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 1.18, 16)), matsCycle[i]);
      body.position.set(tx, 0.67, 0);
      const footRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.154, 0.08, 14)), mats.steelDark);
      footRing.position.set(tx, 0.12, 0);
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.08, 16)),
        i === 1 ? craneYellowMat : chromeMat,
      );
      band.position.set(tx, 1.05, 0);
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        matsCycle[i],
      );
      dome.position.set(tx, 1.26, 0);
      const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.078, 0.09, 12, 1, true)), mats.steelDark);
      collar.position.set(tx, 1.41, 0);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.14, 10)), brassMat);
      neck.position.set(tx, 1.45, 0);
      const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.012, 6, 12)), valveRedMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(tx, 1.54, 0);
      // Brass pressure regulator dial gauge on cylinder manifold
      const reg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 10)), brassMat);
      reg.rotation.x = Math.PI / 2;
      reg.position.set(tx + 0.045, 1.46, 0.052);
      const regFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.026, 10)), gaugeFaceMat);
      regFace.position.set(tx + 0.045, 1.46, 0.066);
      cg.add(body, footRing, band, dome, collar, neck, wheel, reg, regFace);
    }
    root.add(cg);
    addGroundShadow(p.x, p.z, 1.85, 1.15);
    addRotCollider(p.x, p.z, 0.68, 0.34, rotY);
  };

  // All 6 gas cylinder racks anchored flush to verified solid walls!
  addGasCylinderRack(7.4, 10.95, 0);              // North Boiler/Main Hall wall
  addGasCylinderRack(18.05, 30.6, -Math.PI / 2);  // South Lobby east wall (clear of locker)
  addGasCylinderRack(3.2, 10.95, 0);              // Boiler Room north wall
  addGasCylinderRack(28.05, 13.8, -Math.PI / 2);  // RMC east wall
  addGasCylinderRack(1.05, 2.3, Math.PI / 2);     // Pump Station west wall
  addGasCylinderRack(18.6, 2.4, -Math.PI / 2);    // Substation east wall

  const addExtraPipeStack = (cx: number, cz: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = rotY;
    // Wooden sleepers + outer wedge chocks lifting steel pipes off wet concrete
    for (const sz of [-0.95, 0.95]) {
      const sleeper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 0.12, 0.18)), woodDarkMat);
      sleeper.position.set(0, 0.06, sz);
      pg.add(sleeper);
      for (const cxOff of [-0.56, 0.56]) {
        const wedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.16, 0.16)), woodMat);
        wedge.position.set(cxOff, 0.18, sz);
        pg.add(wedge);
      }
    }
    const offsets: Array<[number, number, boolean]> = [
      [-0.36, 0.27, true], [0, 0.27, false], [0.36, 0.27, true],
      [-0.18, 0.56, false], [0.18, 0.56, true],
      [0, 0.85, true],
    ];
    for (const [ox, oy, warm] of offsets) {
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 2.75, 14)),
        warm ? mats.pipeWarm : mats.pipeCool,
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ox, oy, 0);
      pg.add(pipe);
      // Hollow bore discs + steel end flanges on both ends
      for (const end of [-1, 1]) {
        const fl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.175, 0.04, 14)), mats.steelDark);
        fl.rotation.x = Math.PI / 2;
        fl.position.set(ox, oy, end * 1.355);
        const bore = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.115, 12)), pipeHollowMat);
        if (end < 0) bore.rotation.y = Math.PI;
        bore.position.set(ox, oy, end * 1.38);
        pg.add(fl, bore);
      }
    }
    // Tensioned steel strapping bands binding stack together
    for (const bz of [-0.62, 0.62]) {
      const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.03, 0.05)), mats.steelDark);
      band.position.set(0, 0.99, bz);
      pg.add(band);
    }
    root.add(pg);
    addGroundShadow(p.x, p.z, 1.85, 3.1);
    addRotCollider(p.x, p.z, 0.62, 1.38, rotY);
  };

  addExtraPipeStack(22.4, 7.6, Math.PI / 2);     // Metal Storage south
  addExtraPipeStack(26.6, 4.6, 0.05);            // Metal Storage east
  addExtraPipeStack(1.8, 17.8, 0.0);             // Boiler Room west
  addExtraPipeStack(27.5, 21.0, Math.PI / 2);    // RMC SE
  addExtraPipeStack(17.5, 11.4, Math.PI / 2);    // Main Hall NE side

  const addToolWorkbench = (cx: number, cz: number, rotY: number) => {
    const p = map.cellToWorld(cx, cz);
    const wg = new THREE.Group();
    wg.position.set(p.x, 0, p.z);
    wg.rotation.y = rotY;
    for (const lx of [-0.95, 0.95]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.88, 0.08)), mats.steelDark);
        leg.position.set(lx, 0.44, lz);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.14)), mats.steelRusted);
        foot.position.set(lx, 0.015, lz);
        wg.add(leg, foot);
      }
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.72)), mats.steelDark);
      cross.position.set(lx, 0.24, 0);
      wg.add(cross);
    }
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.05, 0.78)), mats.steelRusted);
    shelf.position.y = 0.24;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.085, 0.92)), woodMat);
    top.position.y = 0.91;
    // Steel tabletop edge trim + rear tool pegboard backsplash
    const trimF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.19, 0.095, 0.028)), mats.steelDark);
    trimF.position.set(0, 0.91, 0.465);
    const peg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.56, 0.04)), mats.steelDark);
    peg.position.set(0, 1.24, -0.43);
    const pegRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 0.045, 0.065)), mats.steelRusted);
    pegRail.position.set(0, 1.53, -0.43);
    // Under-bench 2-drawer steel cabinet with chrome pulls
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.46, 0.7)), mats.steelDark);
    cab.position.set(0.56, 0.62, 0);
    for (const dy of [0.51, 0.72]) {
      const dr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.17, 0.03)), mats.steelRusted);
      dr.position.set(0.56, dy, 0.355);
      const pl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.026, 0.04)), chromeMat);
      pl.position.set(0.56, dy, 0.38);
      wg.add(dr, pl);
    }
    // Multi-jaw cast-iron bench vise with lead screw & T-handle + red steel toolbox + brass oil can
    const viseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.22)), mats.steelDark);
    viseBase.position.set(-0.78, 1.03, 0.3);
    const viseJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.15, 0.08)), mats.steelRusted);
    viseJaw.position.set(-0.78, 1.04, 0.42);
    const viseScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8)), chromeMat);
    viseScrew.rotation.x = Math.PI / 2;
    viseScrew.position.set(-0.78, 1.04, 0.42);
    const viseTBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 8)), chromeMat);
    viseTBar.rotation.z = Math.PI / 2;
    viseTBar.position.set(-0.78, 1.04, 0.56);
    const toolbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.24, 0.26)), toolboxRedMat);
    toolbox.position.set(0.52, 1.07, -0.14);
    toolbox.rotation.y = -0.18;
    const tbHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.04, 0.04)), chromeMat);
    tbHandle.position.set(0.52, 1.21, -0.14);
    tbHandle.rotation.y = -0.18;
    const oilCan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.14, 10)), brassMat);
    oilCan.position.set(-0.08, 1.02, 0.08);
    wg.add(shelf, top, trimF, peg, pegRail, cab, viseBase, viseJaw, viseScrew, viseTBar, toolbox, tbHandle, oilCan);
    modelUpgradeHooks.push((pack) => {
      const tbAsset = pack.models.metal_toolbox;
      if (tbAsset) {
        toolbox.visible = false;
        tbHandle.visible = false;
        const tbClone = cloneNormalizedModel(tbAsset, 1.32);
        tbClone.position.set(0.52, 0.955, -0.14);
        tbClone.rotation.y = -0.18;
        wg.add(tbClone);
        groundToY(tbClone, 0.955);
        registerCullable(tbClone, p.x, p.z, 28, 19);
      }
      const pwAsset = pack.models.pipe_wrench;
      if (pwAsset) {
        const pwClone = cloneNormalizedModel(pwAsset, 1.2);
        pwClone.position.set(-0.22, 0.955, 0.22);
        pwClone.rotation.set(Math.PI / 2, 0, -0.62);
        wg.add(pwClone);
        groundToY(pwClone, 0.955);
        registerCullable(pwClone, p.x, p.z, 20, 13);
      }
      const hmAsset = pack.models.cross_pein_hammer;
      if (hmAsset) {
        const hmClone = cloneNormalizedModel(hmAsset, 1.25);
        hmClone.position.set(0.08, 0.955, -0.22);
        hmClone.rotation.set(Math.PI / 2, 0, 0.58);
        wg.add(hmClone);
        groundToY(hmClone, 0.955);
        registerCullable(hmClone, p.x, p.z, 20, 13);
      }
      const cbAsset = pack.models.crowbar;
      if (cbAsset) {
        const cbClone = cloneNormalizedModel(cbAsset, 1.15);
        cbClone.position.set(-0.55, 0.0, 0.56);
        cbClone.rotation.set(Math.PI / 2, 0, 0.34);
        wg.add(cbClone);
        groundToY(cbClone, 0);
        registerCullable(cbClone, p.x, p.z, 20, 13);
      }
    });
    root.add(wg);
    addGroundShadow(p.x, p.z, 2.55, 1.45);
    addRotCollider(p.x, p.z, 1.08, 0.50, rotY);
  };

  // All 5 tool workbenches anchored flush to verified solid walls!
  addToolWorkbench(27.95, 14.5, -Math.PI / 2); // RMC east wall
  addToolWorkbench(27.95, 20.6, -Math.PI / 2); // RMC SE wall
  addToolWorkbench(11.6, 0.95, 0);             // Substation north wall
  addToolWorkbench(6.8, 22.0, Math.PI);        // Boiler Room south wall
  addToolWorkbench(22.2, 22.0, Math.PI);       // RMC south wall

  // Tipped leaking 200L oil drums + glossy dark oil spills
  const tippedDrums: Array<[number, number, number]> = [
    [12.7, 19.8, 0.6],
    [16.2, 27.9, -0.8],
    [3.8, 15.8, 1.1],
    [25.2, 19.5, -0.4],
    [5.8, 6.2, 0.3],
    [25.0, 6.5, 2.1],
  ];
  for (const [cx, cz, ry] of tippedDrums) {
    const p = map.cellToWorld(cx, cz);
    const dg = new THREE.Group();
    dg.position.set(p.x, 0.38, p.z);
    dg.rotation.set(0, ry, Math.PI / 2);
    const body = new THREE.Mesh(drumGeo, mats.pipeWarm);
    dg.add(body);
    for (const yOff of [-0.18, 0.18]) {
      const rib = new THREE.Mesh(drumRibGeo, mats.steelDark);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = yOff;
      dg.add(rib);
    }
    root.add(dg);
    modelUpgradeHooks.push((pack) => {
      const barrelAsset = pack.models.barrel;
      if (!barrelAsset) return;
      dg.visible = false;
      const s = 1.08;
      const tipped = new THREE.Group();
      tipped.position.set(p.x, 0, p.z);
      tipped.rotation.y = ry;
      const inner = cloneNormalizedModel(barrelAsset, s);
      // Barrel height is ~0.93m, radius ~0.317m — lay strictly flush on y=0 via Box3 grounding
      const halfLen = (barrelAsset.size.y * s) * 0.5;
      const rad = (barrelAsset.size.x * s) * 0.5;
      inner.rotation.z = Math.PI / 2;
      inner.position.set(halfLen, rad, 0);
      tipped.add(inner);
      root.add(tipped);
      groundToY(inner, 0);
      registerCullable(tipped, p.x, p.z, 34, 22);
    });
    addGroundShadow(p.x, p.z, 1.65, 1.35);
    const slick = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 18)), mats.puddleDecal);
    slick.rotation.x = -Math.PI / 2;
    slick.position.set(p.x + Math.sin(ry) * 0.52, 0.028, p.z + Math.cos(ry) * 0.52);
    root.add(slick);
    addRotCollider(p.x, p.z, 0.53, 0.40, ry);
  }

  // Scattered wooden pallets & fallen concrete rubble chunks (zero collision snagging!)
  const palletSpots: Array<[number, number, number]> = [
    [12.0, 22.0, 0.15], [17.0, 22.0, -0.2], [23.8, 4.6, 0.4],
    [25.8, 21.8, -0.3], [3.2, 20.6, 0.25], [13.2, 30.2, 0.1],
    [16.0, 30.1, -0.15], [1.9, 6.2, 0.5],
  ];
  for (const [cx, cz, ry] of palletSpots) {
    const p = map.cellToWorld(cx, cz);
    const plg = new THREE.Group();
    plg.position.set(p.x, 0, p.z);
    plg.rotation.y = ry;
    for (const sx of [-0.45, 0, 0.45]) {
      const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.09, 1.15)), woodDarkMat);
      runner.position.set(sx, 0.045, 0);
      plg.add(runner);
    }
    for (let i = -2; i <= 2; i++) {
      const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.032, 0.17)), woodMat);
      plank.position.set(0, 0.105, i * 0.22);
      plg.add(plank);
    }
    root.add(plg);
    addGroundShadow(p.x, p.z, 1.5, 1.5);
  }

  // Fallen concrete rubble debris clusters using textured wallConcrete material
  const rubbleSpots: Array<[number, number]> = [
    [14.2, 20.9], [15.1, 20.4], [13.7, 20.3], [14.9, 21.1], // beneath blown overhead drop hatch!
    [12.2, 28.6], [16.9, 28.4], [9.6, 17.5], [19.4, 15.8],
    [4.4, 9.1], [23.6, 9.0], [11.2, 25.0], [18.0, 24.9],
  ];
  const rubbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const rubbleInst = new THREE.InstancedMesh(rubbleGeo, mats.wallConcrete, rubbleSpots.length * 4);
  rubbleSpots.forEach(([cx, cz], i) => {
    const p = map.cellToWorld(cx, cz);
    for (let j = 0; j < 4; j++) {
      const ang = (i * 1.9 + j * 1.57) % (Math.PI * 2);
      const dist = j === 0 ? 0.08 : 0.35 + (j % 3) * 0.22;
      const sx = 0.65 + ((i + j) % 4) * 0.26;
      const sy = 0.36 + ((i * 2 + j) % 3) * 0.16;
      const sz = 0.6 + ((i + j * 3) % 4) * 0.24;
      dummy.position.set(p.x + Math.cos(ang) * dist, sy * 0.12, p.z + Math.sin(ang) * dist);
      dummy.rotation.set(i * 0.4 + j, ang, j * 0.5);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rubbleInst.setMatrixAt(i * 4 + j, dummy.matrix);
    }
  });
  rubbleInst.instanceMatrix.needsUpdate = true;
  rubbleInst.computeBoundingSphere();
  root.add(rubbleInst);

  // --- 7. STEEL LOCKERS (verified wall-flush, real open 3D louver grate for clear hiding sightlines!) ---
  const lockerRigs = new Map<string, LockerRig>();
  for (const l of map.lockers) {
    const lg = new THREE.Group();
    lg.position.set(l.x, 0, l.z);
    lg.rotation.y = l.rotY;

    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 2.38, 0.08)), mats.lockerBody);
    back.position.set(0, 1.19, -0.48);
    const sideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.38, 1.0)), mats.lockerBody);
    sideL.position.set(-0.59, 1.19, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.59;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.09, 1.04)), mats.lockerBody);
    top.position.set(0, 2.34, 0.02);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.14, 1.02)), mats.steelDark);
    base.position.set(0, 0.07, 0.01);
    lg.add(back, sideL, sideR, top, base);

    // Door pivot at left edge; eye height sits right behind open horizontal grate window!
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.56, 1.2, 0.49);

    // Outer steel frame stiles (left/right) + top rail + solid lower panel (height ~1.12m)
    const stileL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 2.18, 0.055)), mats.lockerBody);
    stileL.position.set(0.045, 0, 0);
    const stileR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 2.18, 0.055)), mats.lockerBody);
    stileR.position.set(1.075, 0, 0);
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.24, 0.055)), mats.lockerBody);
    topRail.position.set(0.56, 0.97, 0);
    const bottomPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 1.12, 0.055)), mats.lockerDoor);
    bottomPanel.position.set(0.56, -0.53, 0);
    doorPivot.add(stileL, stileR, topRail, bottomPanel);

    // Real 3D open horizontal steel grate slats across eye level (local y = 0.03 .. 0.85 -> world y = 1.23 .. 2.05)
    // Player eye (y = 1.62) looks cleanly RIGHT BETWEEN the slats out into the factory!
    const slatCount = 5;
    for (let s = 0; s < slatCount; s++) {
      const sy = 0.14 + s * 0.155;
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.022, 0.038)), mats.steelDark);
      slat.position.set(0.56, sy, 0);
      slat.rotation.x = 0.2;
      doorPivot.add(slat);
    }
    // Thin vertical center stiffener bar
    const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.84, 0.032)), mats.steelDark);
    mullion.position.set(0.56, 0.44, 0.008);
    doorPivot.add(mullion);

    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.24, 0.08)), chromeMat);
    handle.position.set(1.02, -0.1, 0.055);
    doorPivot.add(handle);
    lg.add(doorPivot);

    root.add(lg);
    addGroundShadow(l.x, l.z, 2.1, 1.8);
    // Solid collider matching locker cabinet footprint (exitX/Z sits >0.85m clear in front)
    addRotCollider(l.x, l.z, 0.63, 0.50, l.rotY);
    lockerRigs.set(l.id, { id: l.id, doorPivot, openAmount: 0, targetOpen: 0 });
  }

  // --- 8. GROUNDED COLLECTIBLES: FUSES (no floating halo ring!), BATTERIES, NOTES ---
  const fuseMeshes = new Map<string, THREE.Group>();
  const fusePorcelainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8c0ae,
      map: mats.ceramic.map,
      normalMap: mats.ceramic.normalMap,
      roughnessMap: mats.ceramic.roughnessMap,
      roughness: 0.34,
      metalness: 0.05,
    }),
  );
  for (const f of map.fuses) {
    // Stepped bolted steel fuse pedestal anchored flush to floor with conduit riser
    const pedBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.16, 1.06)), mats.wallConcrete);
    pedBase.position.set(f.x, 0.08, f.z);
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.84, 0.78)), mats.steelDark);
    ped.position.set(f.x, 0.58, f.z);
    const pedTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.08, 0.9)), mats.hazard);
    pedTop.position.set(f.x, 1.04, f.z);
    const conduitRiser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.96, 8)), mats.steelRusted);
    conduitRiser.position.set(f.x - 0.44, 0.48, f.z - 0.28);
    // Steel contact clips holding the fuse flush on pedestal + corner anchor bolts
    const clipL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.18, 0.26)), brassMat);
    clipL.position.set(f.x - 0.24, 1.15, f.z);
    const clipR = clipL.clone();
    clipR.position.x = f.x + 0.24;
    for (const [bx, bz] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]] as const) {
      const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6)), chromeMat);
      bolt.position.set(f.x + bx, 0.18, f.z + bz);
      root.add(bolt);
    }
    root.add(pedBase, ped, pedTop, conduitRiser, clipL, clipR);
    addGroundShadow(f.x, f.z, 1.8, 1.8);
    addCollider(f.x, f.z, 0.52, 0.52);

    // Detailed industrial cartridge fuse: ribbed porcelain body, knurled brass ferrules, copper blades & glowing filament
    const fg = new THREE.Group();
    fg.position.set(f.x, 1.24, f.z);
    fg.rotation.z = Math.PI / 2;
    const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.46, 16)), mats.fuseGlow);
    fg.add(core);
    for (let rb = -2; rb <= 2; rb++) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125, 0.014, 7, 18)), fusePorcelainMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = rb * 0.08;
      fg.add(ring);
    }
    for (const cy of [-0.25, 0.25]) {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.1, 16)), brassMat);
      cap.position.y = cy;
      const knurl = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.158, 0.01, 6, 18)), mats.steelDark);
      knurl.rotation.x = Math.PI / 2;
      knurl.position.y = cy;
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.11, 0.16)), brassMat);
      blade.position.y = cy + Math.sign(cy) * 0.08;
      fg.add(cap, knurl, blade);
    }
    root.add(fg);
    fuseMeshes.set(f.id, fg);
  }

  const batteryMeshes = new Map<string, THREE.Group>();
  const boltAssets = createSharedBoltAssets();
  const sparkTex = createSparkTexture();
  const batLabelTex = createBatteryLabelTexture(12);
  signTextures.push(batLabelTex);
  const batRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16191d,
      normalMap: mats.rubber.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: mats.rubber.roughnessMap,
      roughness: 1.0,
      metalness: 0.08,
    }),
  );
  const batCaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e3940,
      normalMap: mats.steelDark.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: mats.steelDark.roughnessMap,
      metalnessMap: mats.steelDark.metalnessMap,
      roughness: 1.0,
      metalness: 0.72,
    }),
  );
  const batLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: batLabelTex,
      emissive: new THREE.Color(0x6c4208),
      emissiveMap: batLabelTex,
      emissiveIntensity: 0.42,
      roughness: 0.44,
      metalness: 0.2,
    }),
  );
  const batRedInsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb82e24,
      normalMap: mats.rubber.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.44,
      metalness: 0.12,
    }),
  );
  const batBlueInsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b5f8c,
      normalMap: mats.rubber.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.44,
      metalness: 0.12,
    }),
  );
  for (const b of map.batteries) {
    // Grounded ribbed rubber insulation mat under the industrial accumulator
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.045, 0.48)), batRubberMat);
    pad.position.set(b.x, 0.0225, b.z);
    root.add(pad);
    addGroundShadow(b.x, b.z, 0.92, 0.85);

    const bg = new THREE.Group();
    bg.position.set(b.x, 0.045, b.z);
    bg.rotation.y = (b.rotY ?? 0.2);

    // Main heavy Soviet accumulator housing («Д-37»)
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.31, 0.26)), batCaseMat);
    body.position.y = 0.155;
    bg.add(body);

    // Reinforced stepped top lid
    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.40, 0.045, 0.28)), mats.steelDark);
    lid.position.y = 0.325;
    bg.add(lid);

    // Protective steel corner ribs & base skirt
    for (const rx of [-0.185, 0.185]) {
      for (const rz of [-0.125, 0.125]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.31, 0.028)), mats.steelRusted);
        rib.position.set(rx, 0.155, rz);
        bg.add(rib);
      }
    }

    // Wraparound copper/amber warning label band
    const labelBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.39, 0.105, 0.27)), batLabelMat);
    labelBand.position.y = 0.17;
    bg.add(labelBand);

    // Front glowing green charge-status bar (readable in dark halls!)
    const chargeBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.048, 0.022)), batRubberMat);
    chargeBezel.position.set(0, 0.265, 0.13);
    bg.add(chargeBezel);
    const chargeBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.024, 0.016)), mats.batteryGlow);
    chargeBar.position.set(0, 0.265, 0.14);
    bg.add(chargeBar);

    // Dual +/- insulated terminals with brass lugs
    const termSpecs: Array<[number, THREE.Material]> = [
      [-0.11, batRedInsMat],
      [0.11, batBlueInsMat],
    ];
    for (const [tx, insMat] of termSpecs) {
      const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.028, 12)), insMat);
      collar.position.set(tx, 0.36, -0.02);
      bg.add(collar);
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.06, 10)), brassMat);
      post.position.set(tx, 0.395, -0.02);
      bg.add(post);
      const capNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 6)), chromeMat);
      capNut.position.set(tx, 0.422, -0.02);
      bg.add(capNut);
    }

    // Center vent caps (3 electrolyte cells)
    for (const vx of [-0.065, 0, 0.065]) {
      const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8)), brassMat);
      vent.position.set(vx, 0.355, 0.065);
      bg.add(vent);
    }

    // Folded steel carry handle arch
    const handleBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 8)), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 0.46, 0.01);
    bg.add(handleBar);
    for (const hx of [-0.13, 0.13]) {
      const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 6)), mats.steelDark);
      strut.position.set(hx, 0.405, 0.01);
      bg.add(strut);
    }

    root.add(bg);
    batteryMeshes.set(b.id, bg);
  }

  // --- Physical M24 hex-bolt bundles placed logically on rubber/steel parts trays ---
  const boltMeshes = new Map<string, THREE.Group>();
  const boltTrayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a3f44,
      normalMap: mats.steelDark.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: mats.steelDark.roughnessMap,
      metalnessMap: mats.steelDark.metalnessMap,
      roughness: 1.0,
      metalness: 0.85,
    }),
  );
  const boltGlowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdca84a,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const boltRingGeo = trackGeo(new THREE.RingGeometry(0.24, 0.285, 20));
  for (const bp of map.bolts) {
    // Low grounded stamped-steel parts tray remains subtly visible even after bolts are taken
    const tray = new THREE.Group();
    tray.position.set(bp.x, 0, bp.z);
    tray.rotation.y = bp.rotY ?? 0;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.024, 0.34)), boltTrayMat);
    base.position.y = 0.024;
    tray.add(base);
    for (const rz of [-0.16, 0.16]) {
      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.052, 0.02)), mats.steelDark);
      rim.position.set(0, 0.026, rz);
      tray.add(rim);
    }
    for (const rx of [-0.22, 0.22]) {
      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.052, 0.32)), mats.steelDark);
      rim.position.set(rx, 0.026, 0);
      tray.add(rim);
    }
    root.add(tray);
    addGroundShadow(bp.x, bp.z, 0.72, 0.6);

    const group = new THREE.Group();
    group.position.set(bp.x, 0.026, bp.z);
    group.rotation.y = bp.rotY ?? 0;

    // Subtle brass rim sheen ring so pickups read cleanly in dark factory lighting
    const sheen = new THREE.Mesh(boltRingGeo, boltGlowRingMat);
    sheen.rotation.x = -Math.PI / 2;
    sheen.position.y = 0.024;
    group.add(sheen);

    const offsets: Array<[number, number, number, number]> =
      bp.count >= 2
        ? [
            [-0.08, -0.02, 0.35, 0],
            [0.07, 0.04, -0.45, 0.6],
          ]
        : [[0, 0, 0.22, 0.3]];
    for (const [ox, oz, ry, rz] of offsets) {
      const bMesh = spawnDetailedHexBolt(boltAssets, 1.18, true);
      bMesh.position.set(ox, 0.056, oz);
      bMesh.rotation.set(Math.PI / 2 + rz * 0.08, ry, 0);
      group.add(bMesh);
    }
    root.add(group);
    boltMeshes.set(bp.id, group);
  }

  const noteMeshes = new Map<string, THREE.Mesh>();
  for (const n of map.notes) {
    const cg = new THREE.Group();
    cg.position.set(n.x, 0, n.z);
    const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.78, 0.75)), woodMat);
    crate.position.y = 0.39;
    cg.add(crate);
    // Corner reinforcement battens & diagonal slat braces on wooden crate
    for (const [bx, bz] of [[-0.365, -0.365], [0.365, -0.365], [-0.365, 0.365], [0.365, 0.365]] as const) {
      const batten = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.8, 0.06)), woodDarkMat);
      batten.position.set(bx, 0.4, bz);
      cg.add(batten);
    }
    for (const s of [-1, 1]) {
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.055, 0.03)), woodDarkMat);
      brace.position.set(0, 0.39, s * 0.38);
      brace.rotation.z = s * 0.76;
      cg.add(brace);
    }
    const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.045, 0.8)), woodDarkMat);
    rim.position.y = 0.768;
    cg.add(rim);
    root.add(cg);
    addGroundShadow(n.x, n.z, 1.35, 1.35);
    addCollider(n.x, n.z, 0.40, 0.40);

    const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.54)), mats.notePaper);
    sheet.rotation.x = -Math.PI / 2;
    sheet.rotation.z = n.rotY;
    sheet.position.set(n.x, 0.798, n.z);
    // Small metal clipboard clip holding the note sheet
    const clip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.02, 0.045)), chromeMat);
    clip.position.set(
      n.x + Math.sin(n.rotY) * 0.23,
      0.806,
      n.z - Math.cos(n.rotY) * 0.23,
    );
    clip.rotation.y = -n.rotY;
    root.add(sheet, clip);
    noteMeshes.set(n.id, sheet);
  }

  // --- 9. SUSPENDED FLICKERING FLUORESCENT FIXTURES & EMERGENCY BEACONS (anchored to ceiling!) ---
  const animatedLights: AnimatedLightEntry[] = [];
  // Pool static local accent lights (exterior street & maintenance pit) so every fragment shader evaluates fewer lights
  animatedLights.push(
    {
      x: map.gate.x + 4.5,
      y: 7.2,
      z: map.gate.z + 11.2,
      color: 0xffa245,
      distance: 26,
      currentIntensity: 36,
      currentColor: 0xffa245,
      kind: 'moon_window',
      baseIntensity: 36,
      flickerSpeed: 0,
      flickerSeed: 0,
    },
    {
      x: trenchPos.x + 1.1,
      y: -0.95,
      z: trenchPos.z - 0.35,
      color: 0xd64830,
      distance: 6.2,
      currentIntensity: 5.2,
      currentColor: 0xd64830,
      kind: 'moon_window',
      baseIntensity: 5.2,
      flickerSpeed: 0,
      flickerSeed: 0,
    },
  );
  for (const lf of map.lights) {
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: lf.color,
        emissive: new THREE.Color(lf.color),
        emissiveIntensity: lf.kind === 'emergency' || lf.kind === 'gate' ? 4.2 : 3.5,
        roughness: 0.18,
      }),
    );
    const ceilY = ceilingHeightAt(lf.x, lf.z);

    let haloMatRef: THREE.SpriteMaterial | undefined;
    let coneMatRef: THREE.ShaderMaterial | undefined;
    let poolMatRef: THREE.MeshBasicMaterial | undefined;
    let haloObjRef: THREE.Object3D | undefined;
    let coneObjRef: THREE.Object3D | undefined;
    let poolObjRef: THREE.Object3D | undefined;
    let baseHaloOpacity = 0;
    let baseConeOpacity = 0;
    let basePoolOpacity = 0;

    if (lf.kind === 'fluorescent') {
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.42)), mats.steelDark);
      housing.position.set(lf.x, lf.y + 0.35, lf.z);
      const reflector = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.04, 0.36)), mats.steelRusted);
      reflector.position.set(lf.x, lf.y + 0.29, lf.z);
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 1.96, 10)), bulbMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(lf.x, lf.y + 0.22, lf.z);
      root.add(housing, reflector, tube);

      // Clear glowing incandescent halo synced to fixture state (From The Darkness warm bloom feel)
      baseHaloOpacity = 0.42;
      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: mats.softParticleTex,
          color: lf.color,
          transparent: true,
          opacity: baseHaloOpacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      haloMatRef = haloMat;
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(lf.x, lf.y + 0.16, lf.z);
      halo.scale.set(4.4, 1.95, 1);
      haloObjRef = halo;
      root.add(halo);

      // Twin steel suspension rods running cleanly from lamp housing up to ceiling slab!
      addSuspensionRod(lf.x - 0.85, lf.z, lf.y + 0.42, ceilY, 0.025);
      addSuspensionRod(lf.x + 0.85, lf.z, lf.y + 0.42, ceilY, 0.025);

      // Visible soft light shaft under fixture synced to fixture state
      baseConeOpacity = 0.105;
      const coneH = Math.max(4.4, lf.y - 0.25);
      const coneMat = makeVolumetricConeMat(lf.color, baseConeOpacity);
      coneMatRef = coneMat;
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.35, coneH, 12, 1, true)), coneMat);
      cone.position.set(lf.x, lf.y + 0.2 - coneH * 0.5, lf.z);
      coneObjRef = cone;
      root.add(cone);

      // Rich warm incandescent light pool resting flush on wet concrete floor below fixture
      basePoolOpacity = 0.24;
      const poolMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: mats.softParticleTex,
          color: lf.color,
          transparent: true,
          opacity: basePoolOpacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      poolMatRef = poolMat;
      const pool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 8.6)), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lf.x, 0.022, lf.z);
      poolObjRef = pool;
      root.add(pool);
    } else if (lf.kind === 'emergency' || lf.kind === 'gate') {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10)), mats.steelDark);
      cap.position.set(lf.x, lf.y + 0.4, lf.z);
      const cage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.21, 0.28, 10)), bulbMat);
      cage.position.set(lf.x, lf.y + 0.22, lf.z);
      root.add(cap, cage);
      // Rigid steel drop-pipe anchored directly to ceiling!
      addSuspensionRod(lf.x, lf.z, lf.y + 0.44, ceilY, 0.032);

      baseHaloOpacity = 0.46;
      const eHaloMat = trackMat(
        new THREE.SpriteMaterial({
          map: mats.softParticleTex,
          color: lf.color,
          transparent: true,
          opacity: baseHaloOpacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      haloMatRef = eHaloMat;
      const eHalo = new THREE.Sprite(eHaloMat);
      eHalo.position.set(lf.x, lf.y + 0.2, lf.z);
      eHalo.scale.set(3.5, 3.5, 1);
      haloObjRef = eHalo;
      root.add(eHalo);

      baseConeOpacity = 0.115;
      const coneH = 4.6;
      const eConeMat = makeVolumetricConeMat(lf.color, baseConeOpacity);
      coneMatRef = eConeMat;
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, coneH, 12, 1, true)), eConeMat);
      cone.position.set(lf.x, lf.y + 0.18 - coneH * 0.5, lf.z);
      coneObjRef = cone;
      root.add(cone);

      basePoolOpacity = 0.24;
      const ePoolMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: mats.softParticleTex,
          color: lf.color,
          transparent: true,
          opacity: basePoolOpacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      poolMatRef = ePoolMat;
      const ePool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 8.2)), ePoolMat);
      ePool.rotation.x = -Math.PI / 2;
      ePool.position.set(lf.x, 0.022, lf.z);
      poolObjRef = ePool;
      root.add(ePool);
    }

    animatedLights.push({
      x: lf.x,
      y: lf.y,
      z: lf.z,
      color: lf.color,
      distance: lf.distance,
      currentIntensity: lf.intensity,
      currentColor: lf.color,
      bulbMat,
      haloMat: haloMatRef,
      coneMat: coneMatRef,
      poolMat: poolMatRef,
      haloObj: haloObjRef,
      coneObj: coneObjRef,
      poolObj: poolObjRef,
      baseHaloOpacity,
      baseConeOpacity,
      basePoolOpacity,
      kind: lf.kind,
      baseIntensity: lf.intensity,
      flickerSpeed: lf.flickerSpeed,
      flickerSeed: lf.flickerSeed,
      flicker: lf.flicker,
    });
  }

  // --- 10. PARTICLE SYSTEMS: DENSE STEAM, SMOKE, DUST, WALL-MOUNTED SPARKING BOXES ---
  const steamPerVent = 22;
  const steamTotal = map.steamVents.length * steamPerVent;
  const steamPos = new Float32Array(steamTotal * 3);
  const steamData: BuiltFactory['steamData'] = [];
  for (let v = 0; v < map.steamVents.length; v++) {
    const vent = map.steamVents[v];
    for (let i = 0; i < steamPerVent; i++) {
      const k = v * steamPerVent + i;
      const life = Math.random() * 2.4;
      steamData.push({
        ox: vent.x,
        oy: vent.y,
        oz: vent.z,
        dx: vent.dirX,
        dy: vent.dirY,
        dz: vent.dirZ,
        life,
        maxLife: 2.0 + Math.random() * 1.4,
        speed: 1.0 + Math.random() * 0.9,
      });
      steamPos[k * 3] = vent.x;
      steamPos[k * 3 + 1] = vent.y;
      steamPos[k * 3 + 2] = vent.z;
    }
  }
  const steamGeo = trackGeo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = trackMat(
    new THREE.PointsMaterial({
      map: mats.softParticleTex,
      color: 0x8f9ea8,
      size: 3.15,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.NormalBlending,
    }),
  );
  const steamParticles = new THREE.Points(steamGeo, steamMat);
  steamParticles.frustumCulled = false;
  root.add(steamParticles);

  const dustCount = 720;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = 8 + Math.random() * (totalW - 16);
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 8.4;
    dustPos[i * 3 + 2] = 8 + Math.random() * (totalH - 16);
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: mats.softParticleTex,
      color: 0xd4c6ab,
      size: 0.14,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dustParticles = new THREE.Points(dustGeo, dustMat);
  dustParticles.frustumCulled = false;
  root.add(dustParticles);

  // Low-lying drifting industrial smoke / haze clouds across major halls & corridors (very cheap!)
  const smokeSprites: BuiltFactory['smokeSprites'] = [];
  const smokeSpots: Array<[number, number, number, number, number, number]> = [
    // [cellX, cellZ, y, sx, sy, opacity]
    [13.4, 29.8, 1.35, 11.5, 4.6, 0.12],
    [15.6, 27.8, 1.75, 10.5, 4.2, 0.11],
    [14.5, 25.0, 2.2, 13.0, 5.4, 0.10],
    [12.4, 19.6, 1.9, 14.0, 5.8, 0.11],
    [16.6, 19.0, 2.4, 13.5, 5.6, 0.10],
    [14.5, 14.6, 2.1, 15.5, 6.2, 0.12],
    [12.8, 11.8, 3.0, 12.5, 5.2, 0.10],
    [16.2, 11.6, 2.8, 12.0, 5.0, 0.09],
    [14.5, 5.2, 1.85, 12.5, 5.0, 0.11],
    [5.2, 5.6, 1.7, 11.0, 4.4, 0.12],
    [3.8, 13.8, 1.95, 12.5, 5.2, 0.14],
    [5.8, 18.2, 1.65, 12.0, 4.8, 0.13],
    [8.6, 16.0, 1.8, 10.0, 4.2, 0.11],
    [22.4, 16.2, 1.7, 11.5, 4.8, 0.12],
    [26.2, 16.8, 2.0, 12.0, 5.0, 0.11],
    [24.8, 6.2, 2.1, 13.0, 5.2, 0.10],
    [33.4, 15.2, 1.75, 11.0, 4.5, 0.11],
    [37.6, 17.4, 1.9, 11.5, 4.6, 0.12],
    [45.6, 6.8, 1.85, 12.0, 4.8, 0.11],
    [51.4, 6.4, 1.9, 12.0, 4.8, 0.10],
    [46.8, 16.4, 1.95, 13.5, 5.4, 0.12],
    [52.6, 17.0, 2.1, 13.0, 5.2, 0.11],
    [45.8, 27.6, 2.05, 14.0, 5.6, 0.14],
    [50.2, 26.8, 2.35, 15.0, 6.0, 0.13],
    [54.2, 27.2, 1.8, 12.5, 5.0, 0.13],
    [58.4, 26.5, 1.45, 9.5, 3.8, 0.14],
  ];
  for (let i = 0; i < smokeSpots.length; i++) {
    const [cx, cz, syPos, sx, sy, opacity] = smokeSpots[i];
    const p = map.cellToWorld(cx, cz);
    const sMat = trackMat(
      new THREE.SpriteMaterial({
        map: mats.softParticleTex,
        color: i % 3 === 0 ? 0x263742 : 0x2d3439,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.NormalBlending,
      }),
    );
    const sp = new THREE.Sprite(sMat);
    sp.position.set(p.x, syPos, p.z);
    sp.scale.set(sx, sy, 1);
    root.add(sp);
    smokeSprites.push({
      sprite: sp,
      mat: sMat,
      ox: p.x,
      oy: syPos,
      oz: p.z,
      baseScaleX: sx,
      baseScaleY: sy,
      baseOpacity: opacity,
      driftAmp: 1.0 + (i % 4) * 0.45,
      speed: 0.16 + (i % 5) * 0.045,
      phase: i * 1.13,
    });
  }
  // Low exterior courtyard mist hugging the South Gate road
  for (const [ox, oz, syPos, sx, sy, opacity] of [
    [map.gate.x - 4.2, map.gate.z + 7.2, 1.5, 14.0, 4.8, 0.13],
    [map.gate.x + 4.4, map.gate.z + 10.6, 1.65, 15.0, 5.2, 0.12],
    [map.gate.x, map.gate.z + 15.0, 1.9, 17.5, 5.8, 0.11],
  ] as const) {
    const sMat = trackMat(
      new THREE.SpriteMaterial({
        map: mats.softParticleTex,
        color: 0x22333f,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.NormalBlending,
      }),
    );
    const sp = new THREE.Sprite(sMat);
    sp.position.set(ox, syPos, oz);
    sp.scale.set(sx, sy, 1);
    root.add(sp);
    smokeSprites.push({
      sprite: sp,
      mat: sMat,
      ox,
      oy: syPos,
      oz,
      baseScaleX: sx,
      baseScaleY: sy,
      baseOpacity: opacity,
      driftAmp: 1.8,
      speed: 0.14,
      phase: ox * 0.25,
    });
  }

  // Wall-anchored sparking electrical junction boxes WITH steel conduit pipes running floor-to-ceiling!
  const sparkSystems: SparkSystem[] = [];
  for (const sb of map.sparkBoxes) {
    const ceilY = ceilingHeightAt(sb.x, sb.z);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.28)), mats.steelDark);
    box.position.set(sb.x, 2.25, sb.z);
    box.rotation.y = sb.rotY;
    root.add(box);
    modelUpgradeHooks.push((pack) => {
      const pbAsset = pack.models.power_box;
      if (!pbAsset) return;
      box.visible = false;
      const pbScale = 1.85;
      const pb = cloneNormalizedModel(pbAsset, pbScale);
      const halfY = (pbAsset.size.y * pbScale) * 0.5;
      const offsetFwd = (pbAsset.size.z * pbScale) * 0.5;
      pb.position.set(
        sb.x + Math.sin(sb.rotY) * offsetFwd,
        2.25 - halfY,
        sb.z + Math.cos(sb.rotY) * offsetFwd,
      );
      pb.rotation.y = sb.rotY;
      root.add(pb);
      registerCullable(pb, sb.x, sb.z, 34, 22);
    });
    // Steel conduit running up to ceiling AND down to floor
    const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, ceilY, 8)), mats.steelRusted);
    conduit.position.set(sb.x, ceilY * 0.5, sb.z);
    root.add(conduit);

    const sparkCount = 26;
    const positions = new Float32Array(sparkCount * 3);
    const velocities = new Float32Array(sparkCount * 3);
    const life = new Float32Array(sparkCount);
    const sg = trackGeo(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sm = trackMat(
      new THREE.PointsMaterial({
        map: sparkTex,
        color: 0xffd27a,
        size: 0.44,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const pts = new THREE.Points(sg, sm);
    pts.frustumCulled = false;
    root.add(pts);

    // Bright radial electrical arc flash sprite at the junction box origin
    const flashMat = trackMat(
      new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xffe4a8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const flashSprite = new THREE.Sprite(flashMat);
    flashSprite.position.set(
      sb.x + Math.sin(sb.rotY) * 0.18,
      2.2,
      sb.z + Math.cos(sb.rotY) * 0.18,
    );
    flashSprite.scale.set(0.95, 0.95, 1);
    root.add(flashSprite);

    sparkSystems.push({
      origin: new THREE.Vector3(sb.x, 2.2, sb.z),
      dir: new THREE.Vector3(Math.sin(sb.rotY), 0.2, Math.cos(sb.rotY)),
      points: pts,
      positions,
      velocities,
      life,
      timer: 0.8 + Math.random() * 2.5,
      burstIntensity: 0,
      flashSprite,
      flashMat,
    });
  }

  // --- 11. RETRO SOVIET REEL-TO-REEL / CASSETTE TAPE PLAYERS ON STEEL WORKBENCHES ---
  const tapeRigs = new Map<string, TapeRig>();
  const deckBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x353c42,
      map: mats.steelDark.map,
      normalMap: mats.steelDark.normalMap,
      roughnessMap: mats.steelDark.roughnessMap,
      roughness: 0.56,
      metalness: 0.65,
    }),
  );
  const deckTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa2a8,
      normalMap: mats.chrome.normalMap,
      roughnessMap: mats.chrome.roughnessMap,
      roughness: 0.36,
      metalness: 0.84,
    }),
  );
  const deckDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181c20,
      normalMap: mats.steelDark.normalMap,
      roughnessMap: mats.steelDark.roughnessMap,
      roughness: 0.68,
      metalness: 0.35,
    }),
  );
  const reelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6db,
      normalMap: mats.chrome.normalMap,
      roughnessMap: mats.chrome.roughnessMap,
      roughness: 0.32,
      metalness: 0.86,
    }),
  );
  const tapeStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x241c17,
      normalMap: mats.rubber.normalMap,
      roughness: 0.48,
      metalness: 0.3,
    }),
  );
  const recKeyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9352b,
      normalMap: mats.steelDark.normalMap,
      roughness: 0.42,
      metalness: 0.22,
    }),
  );
  const buildSpokedReel = () => {
    const rg = new THREE.Group();
    const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 20)), reelMat);
    rg.add(flange);
    const coil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.024, 18)), tapeStripMat);
    coil.position.y = 0.024;
    rg.add(coil);
    const topFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.008, 20)), deckTrimMat);
    topFlange.position.y = 0.028;
    rg.add(topFlange);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.009, 0.022)), deckDarkMat);
      spoke.rotation.y = (s / 3) * Math.PI;
      spoke.position.y = 0.032;
      rg.add(spoke);
    }
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.044, 10)), brassMat);
    hub.position.y = 0.02;
    rg.add(hub);
    return rg;
  };
  const vuMeterTex = createVuMeterTexture();
  signTextures.push(vuMeterTex);
  const vuMeterMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: vuMeterTex,
      emissive: new THREE.Color(0xdc9a42),
      emissiveMap: vuMeterTex,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.05,
    }),
  );
  for (const tp of map.tapes) {
    const tg = new THREE.Group();
    tg.position.set(tp.x, 0, tp.z);
    tg.rotation.y = tp.rotY;

    // 4-leg grounded steel pedestal table with cross-braces
    for (const lx of [-0.52, 0.52]) {
      for (const lz of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 1.0, 0.055)), mats.steelRusted);
        leg.position.set(lx, 0.5, lz);
        tg.add(leg);
      }
    }
    const crossBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.04, 0.04)), mats.steelDark);
    crossBar.position.set(0, 0.28, -0.3);
    tg.add(crossBar);
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.08, 0.76)), mats.diamondPlate);
    deskTop.position.y = 1.02;
    tg.add(deskTop);

    // Rubber isolation feet under chassis
    for (const fx of [-0.31, 0.31]) {
      for (const fz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.02, 8)), deckDarkMat);
        foot.position.set(fx, 1.07, fz);
        tg.add(foot);
      }
    }

    // Main dual-tone Soviet portable recorder chassis («Электроника-302 / Маяк»)
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.22, 0.48)), deckBodyMat);
    deck.position.set(0, 1.19, 0);
    tg.add(deck);
    // Brushed aluminum front fascia bezel with corner screws
    const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.77, 0.185, 0.025)), deckTrimMat);
    fascia.position.set(0, 1.19, 0.235);
    tg.add(fascia);
    for (const [sx, sy] of [[-0.365, 1.265], [0.365, 1.265], [-0.365, 1.115], [0.365, 1.115]] as const) {
      const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6)), chromeMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(sx, sy, 0.25);
      tg.add(screw);
    }
    // Top tape deck recess frame
    const deckWell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.022, 0.29)), deckDarkMat);
    deckWell.position.set(-0.02, 1.305, -0.02);
    tg.add(deckWell);

    // Dual perforated speaker grilles on front fascia
    for (const sx of [-0.24, 0.02]) {
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.12, 0.016)), deckDarkMat);
      frame.position.set(sx, 1.19, 0.248);
      tg.add(frame);
      for (let r = -2; r <= 2; r++) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.008, 0.008)), deckTrimMat);
        rib.position.set(sx, 1.19 + r * 0.02, 0.258);
        tg.add(rib);
      }
    }

    // Backlit amber VU level meter window with printed scale & needle
    const vuFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.145, 0.068, 0.016)), deckDarkMat);
    vuFrame.position.set(0.255, 1.225, 0.248);
    tg.add(vuFrame);
    const vuGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.125, 0.048)), vuMeterMat);
    vuGlass.position.set(0.255, 1.225, 0.257);
    tg.add(vuGlass);

    // Two rotary volume / tone knobs
    for (const kx of [0.22, 0.31]) {
      const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.028, 12)), deckDarkMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, 1.14, 0.255);
      tg.add(knob);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 10)), deckTrimMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, 1.14, 0.27);
      tg.add(cap);
    }

    // Twin detailed spoked magnetic tape reels + magnetic tape ribbon + guide rollers
    const reelL = buildSpokedReel();
    reelL.position.set(-0.155, 1.32, -0.04);
    const reelR = buildSpokedReel();
    reelR.position.set(0.125, 1.32, -0.04);
    tg.add(reelL, reelR);

    for (const gx of [-0.14, 0.11]) {
      const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 10)), chromeMat);
      roller.position.set(gx, 1.325, 0.095);
      tg.add(roller);
    }
    const tapeSpan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.016, 0.006)), tapeStripMat);
    tapeSpan.position.set(-0.015, 1.325, 0.105);
    tg.add(tapeSpan);
    const headBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.036, 0.045)), deckTrimMat);
    headBlock.position.set(-0.015, 1.325, 0.078);
    tg.add(headBlock);

    // 5 tactile transport piano keys along front top edge (including red REC key)
    for (let k = 0; k < 5; k++) {
      const key = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.048, 0.022, 0.056)),
        k === 0 ? recKeyMat : k === 2 ? deckTrimMat : deckDarkMat,
      );
      key.position.set(-0.16 + k * 0.068, 1.312, 0.185);
      key.rotation.x = 0.22;
      tg.add(key);
    }

    // Telescopic chrome whip antenna angled at back-right
    const antenna = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.005, 0.009, 0.62, 6)), chromeMat);
    antenna.position.set(0.32, 1.56, -0.2);
    antenna.rotation.z = -0.18;
    antenna.rotation.x = -0.08;
    tg.add(antenna);
    const antTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 6, 6)), chromeMat);
    antTip.position.set(0.375, 1.86, -0.224);
    tg.add(antTip);

    // Rear folding carry handle anchored with dual side mounting brackets
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.44, 10)), deckDarkMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 1.36, -0.255);
    tg.add(handle);
    for (const hx of [-0.215, 0.215]) {
      const bracketPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.1, 0.036)), chromeMat);
      bracketPost.position.set(hx, 1.32, -0.248);
      const bracketPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.048, 0.018)), deckTrimMat);
      bracketPlate.position.set(hx, 1.275, -0.238);
      tg.add(bracketPost, bracketPlate);
    }

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3b2c,
        emissive: new THREE.Color(0xff2a1c),
        emissiveIntensity: 3.0,
        roughness: 0.2,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 10, 10)), ledMat);
    led.position.set(0.33, 1.255, 0.256);
    tg.add(led);

    root.add(tg);
    addGroundShadow(tp.x, tp.z, 1.9, 1.5);
    addRotCollider(tp.x, tp.z, 0.60, 0.38, tp.rotY);
    tapeRigs.set(tp.id, { id: tp.id, ledMat, reelL, reelR, playing: false });
  }

  // --- 12. ARCHITECTURAL HAZARD LINTEL ARCHWAYS WITH SAFETY BOLLARDS ---
  const addArch = (cx: number, cz: number, rotY: number, width = 8.4) => {
    const p = map.cellToWorld(cx, cz);
    const ag = new THREE.Group();
    ag.position.set(p.x, 0, p.z);
    ag.rotation.y = rotY;
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.48, 0.62)), mats.hazard);
    beam.position.y = 4.6;
    ag.add(beam);
    for (const s of [-1, 1]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 4.84, 0.56)), mats.steelRusted);
      jamb.position.set(s * (width * 0.5 - 0.18), 2.42, 0);
      ag.add(jamb);
      // Flanged yellow/black safety bollard guarding each arch jamb
      const bx = s * (width * 0.5 - 0.62);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.08, 10)), mats.steelDark);
      base.position.set(bx, 0.04, 0);
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 1.05, 12)), craneYellowMat);
      bollard.position.set(bx, 0.56, 0);
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.24, 12)), mats.hazard);
      band.position.set(bx, 0.84, 0);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), craneYellowMat);
      cap.position.set(bx, 1.08, 0);
      ag.add(base, bollard, band, cap);
      // Solid colliders for archway jamb & flanged safety bollard
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const jx = s * (width * 0.5 - 0.18);
      addRotCollider(p.x + cosR * jx, p.z - sinR * jx, 0.22, 0.30, rotY);
      addCollider(p.x + cosR * bx, p.z - sinR * bx, 0.18, 0.18);
    }
    root.add(ag);
  };
  addArch(14.5, 22.8, 0, 12.4);
  addArch(14.5, 10.2, 0, 8.2);
  addArch(10.5, 12.5, Math.PI / 2, 8.2);
  addArch(18.5, 12.5, Math.PI / 2, 8.2);
  addArch(14.5, 26.8, 0, 10.2);

  // --- 13. SOVIET SUSPENDED SIGNS (framed & anchored by steel rods straight up to ceiling!) ---
  const addHangingSign = (
    cx: number,
    cz: number,
    y: number,
    rotY: number,
    title: string,
    sub: string,
    accent: string,
    arrow: 'left' | 'right' | 'up' | 'down' | 'none',
  ) => {
    const tex = createWallSignTexture(title, sub, accent, arrow);
    signTextures.push(tex);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.5, 1.5),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.45,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: 0.16,
        side: THREE.DoubleSide,
      }),
    );
    const p = map.cellToWorld(cx, cz);
    const sg = new THREE.Group();
    sg.position.set(p.x, y, p.z);
    sg.rotation.y = rotY;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.96, 1.32, 0.1)), mats.steelDark);
    sg.add(frame);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.18)), mat);
    face.position.z = 0.056;
    const faceBack = face.clone();
    faceBack.position.z = -0.056;
    faceBack.rotation.y = Math.PI;
    sg.add(face, faceBack);
    root.add(sg);

    // Anchor twin hanger rods from sign top frame straight up to exact ceiling slab!
    const ceilY = ceilingHeightAt(p.x, p.z);
    const dx = Math.cos(rotY) * 1.45;
    const dz = -Math.sin(rotY) * 1.45;
    addSuspensionRod(p.x - dx, p.z - dz, y + 0.65, ceilY, 0.026);
    addSuspensionRod(p.x + dx, p.z + dz, y + 0.65, ceilY, 0.026);
  };

  addHangingSign(14.5, 25.4, 4.35, 0, 'ГЛАВНЫЙ ЦЕХ', 'СБОР ПРЕДОХРАНИТЕЛЕЙ', '#e06646', 'up');
  addHangingSign(11.6, 24.1, 3.9, 0, 'КОТЕЛЬНАЯ', 'К-1 · ЗАПАД', '#f0a23a', 'left');
  addHangingSign(17.4, 24.1, 3.9, 0, 'РМЦ', 'Р-2 · ВОСТОК', '#4cc4b0', 'right');
  addHangingSign(14.5, 10.2, 5.2, 0, 'ПОДСТАНЦИЯ', 'РУБИЛЬНИК · СЕВЕР', '#d9b44a', 'up');
  addHangingSign(10.8, 12.6, 4.2, Math.PI / 2, 'КОТЕЛЬНАЯ', 'К-1', '#f0a23a', 'up');
  addHangingSign(18.2, 12.6, 4.2, -Math.PI / 2, 'РМЦ', 'Р-2', '#4cc4b0', 'up');
  addHangingSign(14.5, 22.8, 4.8, Math.PI, 'ЮЖНАЯ ПРОХОДНАЯ', 'ВЫХОД', '#6fe39c', 'up');
  addHangingSign(9.5, 8.6, 4.2, 0, 'НАСОСНАЯ', 'Н-3 · С-З', '#4ea8de', 'left');
  addHangingSign(19.5, 8.6, 4.2, 0, 'СКЛАД', 'БАТАРЕИ Д-37', '#94a86e', 'right');

  // --- 12. STANDING REFLECTIVE OIL/WATER PUDDLES + ANIMATED CEILING DRIPS & RIPPLES ---
  const puddleSpots: Array<[number, number, number, number, number, boolean]> = [
    // [cellX, cellZ, sx, sz, rotY, hasDrip]
    [14.5, 29.2, 4.4, 3.2, 0.4, true],   // South Entrance Lobby (first impression!)
    [14.0, 20.6, 5.2, 3.8, -0.5, true],  // Main Hall south entry reflecting furnaces
    [16.1, 16.4, 4.8, 3.4, 1.1, false],  // Menu hero shot puddle catching orange molten glow!
    [12.2, 13.8, 4.1, 2.9, 0.7, true],   // Main Hall near left furnace
    [14.5, 24.4, 3.6, 2.8, 0.2, false],  // Lobby junction
    [14.5, 11.4, 4.0, 2.9, -0.8, false], // Substation doorway
    [5.8, 17.5, 4.6, 3.4, 0.6, true],    // Boiler room
    [4.2, 12.0, 3.8, 2.6, 1.5, false],   // Boiler furnace side
    [23.2, 18.2, 4.2, 3.0, -0.3, true],  // RMC lathe workshop
    [24.2, 13.4, 3.6, 2.5, 0.9, false],  // RMC tool aisle
    [5.6, 4.8, 4.8, 3.8, 0.2, true],     // Pump station flooding
    [23.5, 5.8, 3.5, 2.8, -1.2, false],  // Storage damp alcove
    [10.8, 20.0, 2.8, 2.2, 0.5, false],  // West corridor
    [18.2, 20.0, 3.0, 2.2, -0.4, false], // East corridor
  ];
  const puddleGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const dripGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.022, 0.36, 6));
  const dripMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xb6dced,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
  );
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.11, 0.165, 24));
  const waterDrips: BuiltFactory['waterDrips'] = [];
  const puddleZones: BuiltFactory['puddleZones'] = [];

  for (let i = 0; i < puddleSpots.length; i++) {
    const [cx, cz, sx, sz, rotY, hasDrip] = puddleSpots[i];
    const p = map.cellToWorld(cx, cz);
    puddleZones.push({ x: p.x, z: p.z, rx: sx * 0.46, rz: sz * 0.46 });
    const pd = new THREE.Mesh(puddleGeo, mats.puddleDecal);
    pd.rotation.x = -Math.PI / 2;
    pd.rotation.z = rotY;
    pd.scale.set(sx, sz, 1);
    pd.position.set(p.x, 0.012, p.z);
    pd.receiveShadow = false;
    root.add(pd);

    if (hasDrip) {
      const ceilY = ceilingHeightAt(p.x, p.z);
      const drop = new THREE.Mesh(dripGeo, dripMat);
      drop.position.set(p.x, ceilY - 0.5, p.z);
      root.add(drop);

      const rippleMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xb7d9e8,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const ripple = new THREE.Mesh(rippleGeo, rippleMat);
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.set(p.x, 0.02, p.z);
      root.add(ripple);

      waterDrips.push({
        drop,
        ripple,
        rippleMat,
        ceilY,
        phase: (i * 0.37) % 1,
        speed: 0.52 + (i % 3) * 0.14,
      });
    }
  }

  // NOTE: No glowing floor chevron markers painted on the 3D world — all objective markers live solely on Radar / Map!
  const floorArrowMats: THREE.MeshBasicMaterial[] = [];

  // =========================================================================
  // --- 9. EXPANDED EAST WING: BLAST DOORS, FITTERS, LATHE & HV PRESS HALL ---
  // =========================================================================
  const blastDoorRigs: BuiltFactory['blastDoorRigs'] = [];
  const trapPartMeshes = new Map<string, THREE.Group>();
  const installedPartMeshes = new Map<string, THREE.Mesh>();

  // Shared crisp painted Soviet industrial steel door PBR texture set (used by blast doors & compartment doors)
  const sharedDoorTex = createCompartmentDoorTextures(isSoftwareGl ? 2 : 4);
  signTextures.push(sharedDoorTex.map, sharedDoorTex.normalMap, sharedDoorTex.roughnessMap);
  const blastLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sharedDoorTex.map,
      normalMap: sharedDoorTex.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: sharedDoorTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.56,
      color: 0x9aa4a0,
    }),
  );

  // 9A. 3 Sealed Steel Blast Doors (Гермодвери) leading into East Wing
  for (const door of map.blastDoors) {
    const dg = new THREE.Group();
    dg.position.set(door.x, 0, door.z);
    if (door.axis === 'z') dg.rotation.y = Math.PI / 2;

    // Overhead hydraulic steel header & frame jambs
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 2.2, 8.8)), mats.steelDark);
    header.position.set(0, 6.2, 0);
    dg.add(header);
    for (const sz of [-4.15, 4.15]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 7.2, 0.55)), mats.steelRusted);
      jamb.position.set(0, 3.6, sz);
      dg.add(jamb);
    }

    // Sliding armored door leaf using shared painted steel PBR door texture
    const panel = new THREE.Group();
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 5.1, 7.9)), blastLeafMat);
    slab.position.set(0, 2.55, 0);
    slab.castShadow = !isSoftwareGl;
    slab.receiveShadow = true;
    panel.add(slab);
    const hazBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.65, 7.7)), mats.hazard);
    hazBand.position.set(0, 0.65, 0);
    panel.add(hazBand);
    for (const ry of [1.8, 3.2, 4.4]) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.22, 7.6)), mats.steelDark);
      rib.position.set(0, ry, 0);
      panel.add(rib);
    }
    // Hydraulic twin lift pistons
    for (const pz of [-2.4, 2.4]) {
      const piston = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8)), chromeMat);
      piston.position.set(0, 5.1, pz);
      panel.add(piston);
    }
    dg.add(panel);

    // Dual-sided status beacons (red locked -> green unlocked)
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b1210,
        emissive: new THREE.Color(0xe62d22),
        emissiveIntensity: 3.4,
        roughness: 0.25,
      }),
    );
    for (const sx of [-0.82, 0.82]) {
      const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.28, 1.4)), beaconMat);
      bulb.position.set(sx, 5.45, 0);
      dg.add(bulb);

      const signTex = createWallSignTexture(door.label.toUpperCase(), 'ГЕРМОДВЕРЬ', '#ffad42');
      signTextures.push(signTex);
      const signMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: signTex,
          normalMap: mats.enamelSignNormal,
          normalScale: new THREE.Vector2(1.3, 1.3),
          roughnessMap: mats.enamelSignRough,
          roughness: 1.0,
          metalness: 0.42,
        }),
      );
      const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 0.88)), signMat);
      sign.position.set(sx, 6.25, 0);
      sign.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      dg.add(sign);
    }

    if (door.id === 'door_chase_in') {
      // Barred blast door, header, beacons, and sign for Узел КИПиА are rendered directly inside chaseRig!
      panel.visible = false;
      dg.visible = false;
    }
    root.add(dg);
    blastDoorRigs.push({ id: door.id, panel, beaconMat, closedY: 0, openY: 4.95 });
  }

  const compartmentDoorRigs: BuiltFactory['compartmentDoorRigs'] = [];
  const cdLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sharedDoorTex.map,
      normalMap: sharedDoorTex.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: sharedDoorTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.44,
      color: 0xc2ccc7,
    }),
  );
  const cdHeaderGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.8, 8.6));
  const cdJambGeo = trackGeo(new THREE.BoxGeometry(0.95, 7.2, 0.42));
  const cdLeafGeo = trackGeo(new THREE.BoxGeometry(0.18, 4.9, 3.82));
  const cdRibGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 3.74));
  const cdPushBarGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.065, 2.05));
  const cdPushBracketGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.14, 0.12));
  const cdWinGlassGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.78, 1.38));
  const cdWinFrameHGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.08, 1.54));
  const cdWinFrameVGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.94, 0.08));
  const cdWinBarGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 6));
  const cdWinCrossGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.032, 1.38));
  const cdGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162426,
      emissive: 0x0b191c,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.78,
    }),
  );
  const cdBeaconGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.2, 0.9));
  for (const cd of map.compartmentDoors) {
    const cg = new THREE.Group();
    cg.position.set(cd.x, 0, cd.z);
    if (cd.axis === 'z') cg.rotation.y = Math.PI / 2;
    const header = new THREE.Mesh(cdHeaderGeo, mats.steelDark);
    header.position.set(0, 6.2, 0);
    cg.add(header);
    for (const sz of [-4.05, 4.05]) {
      const jamb = new THREE.Mesh(cdJambGeo, mats.steelRusted);
      jamb.position.set(0, 3.6, sz);
      cg.add(jamb);
    }
    const buildLeaf = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, side * 3.84);
      const leaf = new THREE.Mesh(cdLeafGeo, cdLeafMat);
      leaf.position.set(0, 2.45, -side * 1.92);
      leaf.castShadow = !isSoftwareGl;
      leaf.receiveShadow = true;
      pivot.add(leaf);
      for (const ry of [0.95, 2.45, 4.18]) {
        const rib = new THREE.Mesh(cdRibGeo, mats.steelDark);
        rib.position.set(0, ry, -side * 1.92);
        pivot.add(rib);
      }
      const haz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.38, 3.66)), mats.hazard);
      haz.position.set(0, 0.38, -side * 1.92);
      pivot.add(haz);
      // Real recessed steel-framed observation window with tinted glass & safety bars (both faces!)
      const winZ = -side * 2.15;
      const winGlass = new THREE.Mesh(cdWinGlassGeo, cdGlassMat);
      winGlass.position.set(0, 3.28, winZ);
      pivot.add(winGlass);
      for (const wy of [-0.43, 0.43]) {
        const fh = new THREE.Mesh(cdWinFrameHGeo, mats.steelDark);
        fh.position.set(0, 3.28 + wy, winZ);
        pivot.add(fh);
      }
      for (const wz of [-0.73, 0.73]) {
        const fv = new THREE.Mesh(cdWinFrameVGeo, mats.steelDark);
        fv.position.set(0, 3.28, winZ + wz);
        pivot.add(fv);
      }
      const cross = new THREE.Mesh(cdWinCrossGeo, mats.steelDark);
      cross.position.set(0, 3.28, winZ);
      pivot.add(cross);
      for (const bz of [-0.36, 0, 0.36]) {
        for (const bx of [-0.11, 0.11]) {
          const bar = new THREE.Mesh(cdWinBarGeo, chromeMat);
          bar.position.set(bx, 3.28, winZ + bz);
          pivot.add(bar);
        }
      }
      // Small enamel stencil badge identifying door side
      const badgeTex = createWallSignTexture('СЕКТОР', cd.label.toUpperCase().slice(0, 12), '#d8a64b', 'none');
      signTextures.push(badgeTex);
      const badgeMat = trackMat(
        new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.48, metalness: 0.2 }),
      );
      for (const bx of [-0.098, 0.098]) {
        const badge = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.24)), badgeMat);
        badge.position.set(bx, 2.02, -side * 1.92);
        badge.rotation.y = bx > 0 ? Math.PI / 2 : -Math.PI / 2;
        pivot.add(badge);
      }
      // Chrome panic push-bars with bolted mounting brackets
      for (const sx of [-0.14, 0.14]) {
        const bar = new THREE.Mesh(cdPushBarGeo, chromeMat);
        bar.position.set(sx, 1.35, -side * 2.05);
        pivot.add(bar);
        for (const bz of [-0.95, 0.95]) {
          const brk = new THREE.Mesh(cdPushBracketGeo, mats.steelDark);
          brk.position.set(sx * 0.72, 1.35, -side * 2.05 + bz);
          pivot.add(brk);
        }
      }
      return pivot;
    };
    const pivotL = buildLeaf(-1);
    const pivotR = buildLeaf(1);
    pivotL.rotation.y = Math.PI * 0.46;
    pivotR.rotation.y = -Math.PI * 0.46;
    cg.add(pivotL, pivotR);
    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f6b47, emissive: new THREE.Color(0x52eb94), emissiveIntensity: 1.9, roughness: 0.28 }),
    );
    for (const sx of [-0.52, 0.52]) {
      const led = new THREE.Mesh(cdBeaconGeo, ledMat);
      led.position.set(sx, 5.2, 0);
      cg.add(led);
    }
    root.add(cg);
    compartmentDoorRigs.push({ id: cd.id, pivotL, pivotR, ledMat, openAmount: cd.open ? 1 : 0, targetOpen: cd.open ? 1 : 0 });
  }

  // Shared context for rich multi-part Soviet heavy machine builders
  const machineCtx = {
    trackGeo,
    trackMat,
    signTextures,
    mats,
    machineGreenMat,
    craneYellowMat,
    chromeMat,
    brassMat,
    rubberMat,
    valveRedMat,
    copperMat,
    gaugeFaceMat,
    isSoftwareGl,
  };

  // 9B. СЛЕСАРНЫЙ ЦЕХ (Fitters / Locksmith Workshop: x=43..56, z=2..10)
  // Upgraded detailed workbench: gusseted angle-iron frame, oak-trimmed worktop, lower steel drawer chest,
  // perforated backsplash shadowboard, cast-iron vise w/ lead screw & jaws, task lamp bar!
  const addFitterBench = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const bg = new THREE.Group();
    bg.position.set(p.x, 0, p.z);
    bg.rotation.y = rotY;
    for (const lx of [-1.46, 1.46]) {
      for (const lz of [-0.48, 0.48]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.92, 0.09)), mats.steelDark);
        leg.position.set(lx, 0.46, lz);
        bg.add(leg);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.18)), mats.steelRusted);
        foot.position.set(lx, 0.02, lz);
        bg.add(foot);
      }
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.92)), mats.steelDark);
      cross.position.set(lx, 0.28, 0);
      bg.add(cross);
    }
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.26, 0.09, 1.18)), woodDarkMat);
    top.position.y = 0.93;
    top.receiveShadow = true;
    top.castShadow = !isSoftwareGl;
    bg.add(top);
    const edgeBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.28, 0.09, 0.05)), mats.steelRusted);
    edgeBand.position.set(0, 0.93, 0.59);
    bg.add(edgeBand);
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.86, 0.05, 0.88)), mats.steelRusted);
    shelf.position.y = 0.30;
    bg.add(shelf);
    // Lockable 3-drawer tool pedestal under right bay
    const drawerCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.58, 0.90)), machineGreenMat);
    drawerCab.position.set(0.95, 0.60, 0.02);
    bg.add(drawerCab);
    for (let d = 0; d < 3; d++) {
      const pull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.035, 0.04)), chromeMat);
      pull.position.set(0.95, 0.44 + d * 0.16, 0.49);
      bg.add(pull);
    }
    // Rear tool pegboard backsplash + horizontal overhead task bar
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.82, 0.06)), mats.steelDark);
    board.position.set(0, 1.38, -0.54);
    bg.add(board);
    const lampArmL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.42, 0.32)), mats.steelDark);
    lampArmL.position.set(-1.1, 1.92, -0.40);
    const lampArmR = lampArmL.clone();
    lampArmR.position.x = 1.1;
    const lampShade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.08, 0.18)), mats.steelRusted);
    lampShade.position.set(0, 2.08, -0.24);
    bg.add(lampArmL, lampArmR, lampShade);
    // Cast-iron bench vise bolted on front-left corner
    const viseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.28)), mats.steelDark);
    viseBase.position.set(-1.12, 1.05, 0.28);
    const viseJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.07)), chromeMat);
    viseJaw.position.set(-1.12, 1.14, 0.38);
    const viseHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 8)), chromeMat);
    viseHandle.rotation.z = Math.PI / 2;
    viseHandle.position.set(-1.12, 1.09, 0.49);
    bg.add(viseBase, viseJaw, viseHandle);
    root.add(bg);
    freezeStaticSubtree(bg);
    registerCullable(bg, p.x, p.z, 34, 24);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    addGroundShadow(p.x, p.z, isRot ? 1.8 : 3.9, isRot ? 3.9 : 1.8);
    addCollider(p.x, p.z, isRot ? 0.64 : 1.68, isRot ? 1.68 : 0.64);
  };

  // Upgraded upright drill press: ribbed base, flanged column, belt guard, 3-spoke quill wheel, coolant spout, E-stop box
  const addDrillPress = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const dg = new THREE.Group();
    dg.position.set(p.x, 0, p.z);
    dg.rotation.y = rotY;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.18, 1.24)), mats.steelDark);
    base.position.y = 0.09;
    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.05, 0.88)), chromeMat);
    basePlate.position.set(0, 0.20, 0.14);
    const colFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.12, 14)), mats.steelRusted);
    colFlange.position.set(0, 0.24, -0.32);
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.38, 14)), chromeMat);
    col.position.set(0, 1.32, -0.32);
    const tableArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.58)), machineGreenMat);
    tableArm.position.set(0, 1.12, -0.06);
    const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.09, 0.76)), mats.steelDark);
    table.position.set(0, 1.21, 0.16);
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.72, 1.12)), machineGreenMat);
    head.position.set(0, 2.26, 0.04);
    const beltGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.26, 1.06)), craneYellowMat);
    beltGuard.position.set(0, 2.74, -0.02);
    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12)), mats.steelDark);
    motor.position.set(0, 2.32, -0.68);
    const spindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.018, 0.48, 10)), chromeMat);
    spindle.position.set(0, 1.72, 0.26);
    const feedHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10)), mats.steelDark);
    feedHub.rotation.z = Math.PI / 2;
    feedHub.position.set(0.38, 2.15, 0.22);
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6)), chromeMat);
      spoke.position.set(0.43, 2.15 + Math.cos(a) * 0.14, 0.22 + Math.sin(a) * 0.14);
      spoke.rotation.x = a;
      dg.add(spoke);
    }
    const stopBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.12)), mats.steelDark);
    stopBox.position.set(-0.38, 2.18, 0.46);
    const stopBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 10)), valveRedMat);
    stopBtn.rotation.x = Math.PI / 2;
    stopBtn.position.set(-0.38, 2.21, 0.54);
    dg.add(base, basePlate, colFlange, col, tableArm, table, head, beltGuard, motor, spindle, feedHub, stopBox, stopBtn);
    root.add(dg);
    freezeStaticSubtree(dg);
    registerCullable(dg, p.x, p.z, 34, 24);
    addGroundShadow(p.x, p.z, 1.7, 1.9);
    addRotCollider(p.x, p.z, 0.56, 0.66, rotY);
  };

  const ex = (cx: number) => cx + CHASE_SHIFT;

  // Logical Слесарный цех layout (north bench row facing south, south machine & bench row facing north, wide central lane z=5.8)
  addFitterBench(ex(45.6), 3.3, 0);
  addFitterBench(ex(48.6), 3.3, 0);
  addFitterBench(ex(51.6), 3.3, 0);
  addDrillPress(ex(45.4), 8.6, Math.PI);
  addDrillPress(ex(53.4), 8.6, Math.PI);
  addFitterBench(ex(48.0), 8.8, Math.PI);
  {
    const grinder = buildSurfaceGrinder(machineCtx);
    const gp = map.cellToWorld(ex(51.1), 8.6);
    grinder.group.position.set(gp.x, 0, gp.z);
    grinder.group.rotation.y = Math.PI;
    root.add(grinder.group);
    freezeStaticSubtree(grinder.group);
    registerCullable(grinder.group, gp.x, gp.z, 38, 28);
    addGroundShadow(gp.x, gp.z, grinder.hw * 2.4, grinder.hd * 2.4);
    addRotCollider(gp.x, gp.z, grinder.hw, grinder.hd, Math.PI);
  }
  {
    const shear = buildHydraulicShear(machineCtx);
    const sp = map.cellToWorld(ex(54.4), 3.5);
    shear.group.position.set(sp.x, 0, sp.z);
    shear.group.rotation.y = 0;
    root.add(shear.group);
    freezeStaticSubtree(shear.group);
    registerCullable(shear.group, sp.x, sp.z, 38, 28);
    addGroundShadow(sp.x, sp.z, shear.hw * 2.4, shear.hd * 2.4);
    addRotCollider(sp.x, sp.z, shear.hw, shear.hd, 0);
  }

  // Painted yellow workshop walkway stripe down Слесарный цех central aisle
  {
    const laneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc29c3a,
        roughness: 0.85,
        metalness: 0.06,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const fLane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(13.0 * CELL_SIZE, 0.22)), laneMat);
    fLane.rotation.x = -Math.PI / 2;
    fLane.position.set(ex(49.5) * CELL_SIZE, 0.02, 6.0 * CELL_SIZE);
    root.add(fLane);
    const fLane2 = fLane.clone();
    fLane2.position.z = 7.1 * CELL_SIZE;
    root.add(fLane2);
  }

  // 9C. ТОКАРНЫЙ ЦЕХ (Lathe / Turning Shop: x=43..56, z=12..21)
  // Upgraded classic Soviet 1К62 lathe: heavy pedestals, rear splash guard, lead-screw & feed-rod,
  // gearbox dials, safety chuck hood, 4-way toolpost turret, tailstock handwheel!
  const addSovietLathe = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const lg = new THREE.Group();
    lg.position.set(p.x, 0, p.z);
    lg.rotation.y = rotY;
    for (const lx of [-1.85, 1.85]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.0, 1.22)), mats.steelDark);
      foot.position.set(lx, 0.50, 0);
      foot.castShadow = !isSoftwareGl;
      lg.add(foot);
    }
    const baseTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.62, 0.14, 1.38)), mats.steelRusted);
    baseTray.position.y = 0.96;
    const splashShield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.52, 0.68, 0.08)), machineGreenMat);
    splashShield.position.set(0, 1.36, -0.62);
    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.28, 0.68)), chromeMat);
    bed.position.y = 1.15;
    // Lead screw & feed rod running along front bed face
    const leadScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 3.05, 8)), chromeMat);
    leadScrew.rotation.z = Math.PI / 2;
    leadScrew.position.set(0.32, 1.10, 0.42);
    const feedRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 3.05, 8)), brassMat);
    feedRod.rotation.z = Math.PI / 2;
    feedRod.position.set(0.32, 1.02, 0.42);
    // Iconic Soviet green-grey headstock + speed levers & dial plates
    const headstock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.96, 0.98)), machineGreenMat);
    headstock.position.set(-1.45, 1.66, 0);
    headstock.castShadow = !isSoftwareGl;
    const dialPlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14)), gaugeFaceMat);
    dialPlate.rotation.x = Math.PI / 2;
    dialPlate.position.set(-1.25, 1.72, 0.51);
    // Yellow hinged safety chuck guard (double-sided curved shield!)
    const latheGuardMat = trackMat((craneYellowMat as THREE.MeshStandardMaterial).clone());
    latheGuardMat.side = THREE.DoubleSide;
    const chuckGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 16, 1, true, 0, Math.PI)),
      latheGuardMat,
    );
    chuckGuard.rotation.z = Math.PI / 2;
    chuckGuard.rotation.x = -0.35;
    chuckGuard.position.set(-0.74, 1.68, 0);
    // 3-jaw spinning chuck
    const chuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 18)), chromeMat);
    chuck.rotation.z = Math.PI / 2;
    chuck.position.set(-0.74, 1.62, 0);
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2;
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, 0.08, 0.16)), mats.steelDark);
      jaw.position.set(-0.62, 1.62 + Math.cos(a) * 0.14, Math.sin(a) * 0.14);
      jaw.rotation.x = a;
      lg.add(jaw);
    }
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.35, 14)), mats.steelRusted);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.45, 1.62, 0);
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.66, 0.58)), machineGreenMat);
    tail.position.set(1.65, 1.54, 0);
    // Spoked tailstock & apron handwheels with hub + crank handles
    const buildLatheWheel = (r: number, x: number, y: number, z: number, ry: number) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      wg.rotation.y = ry;
      wg.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, r * 0.14, 8, 16)), chromeMat));
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.3, 10)), mats.steelDark);
      hub.rotation.x = Math.PI / 2;
      wg.add(hub);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const sp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.06, r * 0.075, r * 0.9, 6)), chromeMat);
        sp.position.set(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0);
        sp.rotation.z = a - Math.PI / 2;
        wg.add(sp);
      }
      const crank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.018, 0.07, 6)), mats.rubber);
      crank.rotation.x = Math.PI / 2;
      crank.position.set(0, r * 0.96, 0.04);
      wg.add(crank);
      lg.add(wg);
    };
    buildLatheWheel(0.15, 2.04, 1.58, 0, Math.PI / 2);
    const carriage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.44, 0.90)), mats.steelDark);
    carriage.position.set(0.28, 1.36, 0.18);
    const turret = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.26, 0.26)), chromeMat);
    turret.position.set(0.28, 1.68, 0.12);
    const turretBolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 6)), mats.steelDark);
    turretBolt.position.set(0.28, 1.84, 0.12);
    buildLatheWheel(0.16, 0.15, 1.24, 0.67, 0);
    // Speed selector levers on headstock front
    for (const sx of [-1.62, -1.48]) {
      const lv = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6)), chromeMat);
      lv.position.set(sx, 1.92, 0.52);
      lv.rotation.x = 0.55;
      lg.add(lv);
    }
    const emg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10)), valveRedMat);
    emg.rotation.x = Math.PI / 2;
    emg.position.set(-1.68, 1.48, 0.51);
    lg.add(baseTray, splashShield, bed, leadScrew, feedRod, headstock, dialPlate, chuckGuard, chuck, shaft, tail, carriage, turret, turretBolt, emg);
    root.add(lg);
    freezeStaticSubtree(lg);
    registerCullable(lg, p.x, p.z, 38, 28);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    addGroundShadow(p.x, p.z, isRot ? 2.1 : 5.3, isRot ? 5.3 : 2.1);
    addRotCollider(p.x, p.z, 2.34, 0.74, rotY);
  };

  // Symmetrical opposing machining lines flanking central chip-transport aisle (z=16.5)
  addSovietLathe(ex(46.2), 13.8, 0);
  addSovietLathe(ex(50.2), 13.8, 0);
  {
    const cnc = buildCncCenter(machineCtx);
    const cp = map.cellToWorld(ex(54.2), 14.0);
    cnc.group.position.set(cp.x, 0, cp.z);
    cnc.group.rotation.y = 0;
    root.add(cnc.group);
    freezeStaticSubtree(cnc.group);
    registerCullable(cnc.group, cp.x, cp.z, 40, 28);
    addGroundShadow(cp.x, cp.z, cnc.hw * 2.4, cnc.hd * 2.4);
    addRotCollider(cp.x, cp.z, cnc.hw, cnc.hd, 0);
  }
  addSovietLathe(ex(46.4), 19.6, Math.PI);
  addSovietLathe(ex(50.4), 19.6, Math.PI);
  {
    const mill = buildVerticalMill(machineCtx);
    const mp = map.cellToWorld(ex(54.4), 19.4);
    mill.group.position.set(mp.x, 0, mp.z);
    mill.group.rotation.y = Math.PI;
    root.add(mill.group);
    freezeStaticSubtree(mill.group);
    registerCullable(mill.group, mp.x, mp.z, 40, 28);
    addGroundShadow(mp.x, mp.z, mill.hw * 2.4, mill.hd * 2.4);
    addRotCollider(mp.x, mp.z, mill.hw, mill.hd, Math.PI);
  }

  // Painted safety walkway stripes down Токарный цех central aisle
  {
    const laneMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xc29c3a,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const l1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(13.0 * CELL_SIZE, 0.22)), laneMat);
    l1.rotation.x = -Math.PI / 2;
    l1.position.set(ex(49.5) * CELL_SIZE, 0.02, 15.8 * CELL_SIZE);
    root.add(l1);
    const l2 = l1.clone();
    l2.position.z = 17.6 * CELL_SIZE;
    root.add(l2);
  }

  // 9D. ПРЕССОВО-ТЕРМИЧЕСКИЙ ЗАЛ — REWORKED ICONIC HV ELECTRO-PRESS «ЭП-13 · 400 Т» + GORE SYSTEM
  const pressGroup = new THREE.Group();
  pressGroup.position.set(map.press.x, 0, map.press.z);

  // Heavy stepped cast-steel anvil die bed with drainage gutters & hazard bevel aprons (flush to walk across!)
  const anvilApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.7, 0.08, 7.7)), mats.hazard);
  anvilApron.position.y = 0.04;
  anvilApron.receiveShadow = true;
  pressGroup.add(anvilApron);
  const anvilBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.14, 6.8)), mats.steelDark);
  anvilBase.position.y = 0.07;
  anvilBase.receiveShadow = true;
  pressGroup.add(anvilBase);
  const anvilDie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.35, 0.18, 4.35)), mats.steelRusted);
  anvilDie.position.y = 0.09;
  anvilDie.receiveShadow = true;
  pressGroup.add(anvilDie);
  for (let gi = -1.8; gi <= 1.81; gi += 0.6) {
    const ribX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.035, 0.08)), chromeMat);
    ribX.position.set(0, 0.19, gi);
    pressGroup.add(ribX);
    const ribZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.035, 4.2)), chromeMat);
    ribZ.position.set(gi, 0.19, 0);
    pressGroup.add(ribZ);
  }

  // Crisp glowing square kill-zone perimeter rails + center target ring (1:1 match with killRadius!)
  const pressKillZoneMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd99b38,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const railSpan = 6.9;
  for (const side of [-1, 1]) {
    const rX = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(railSpan, 0.22)), pressKillZoneMat);
    rX.rotation.x = -Math.PI / 2;
    rX.position.set(0, 0.17, side * 3.38);
    pressGroup.add(rX);
    const rZ = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.22, railSpan)), pressKillZoneMat);
    rZ.rotation.x = -Math.PI / 2;
    rZ.position.set(side * 3.38, 0.17, 0);
    pressGroup.add(rZ);
  }
  const pressFloorRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd99b38,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const pressFloorRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.15, 2.75, 40)), pressFloorRingMat);
  pressFloorRing.rotation.x = -Math.PI / 2;
  pressFloorRing.position.y = 0.18;
  pressGroup.add(pressFloorRing);
  const innerTargetRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.95, 1.15, 32)), pressFloorRingMat);
  innerTargetRing.rotation.x = -Math.PI / 2;
  innerTargetRing.position.y = 0.185;
  pressGroup.add(innerTargetRing);
  // Subtle floor X-crosshair right on the anvil bed so the crush center reads instantly
  for (const rot of [Math.PI / 4, -Math.PI / 4]) {
    const cross = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 0.14)), pressKillZoneMat);
    cross.rotation.x = -Math.PI / 2;
    cross.rotation.z = rot;
    cross.position.y = 0.19;
    pressGroup.add(cross);
  }

  // 4 towering bolted H-beam steel corner columns with yellow guide rails & gusset plates (colliders on corners ONLY!)
  for (const cx of [-2.95, 2.95]) {
    for (const cz of [-2.95, 2.95]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 7.35, 0.76)), mats.steelRusted);
      col.position.set(cx, 3.675, cz);
      col.castShadow = !isSoftwareGl;
      pressGroup.add(col);
      // Chrome inner vertical ram guide rail on each column corner
      const guideX = cx > 0 ? cx - 0.44 : cx + 0.44;
      const guideZ = cz > 0 ? cz - 0.44 : cz + 0.44;
      const guide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 5.6, 0.14)), chromeMat);
      guide.position.set(guideX, 3.1, guideZ);
      pressGroup.add(guide);
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 0.22, 1.28)), mats.steelDark);
      foot.position.set(cx, 0.11, cz);
      pressGroup.add(foot);
      const collar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.62, 0.98)), mats.hazard);
      collar.position.set(cx, 0.72, cz);
      pressGroup.add(collar);
      const midBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.22, 0.88)), craneYellowMat);
      midBand.position.set(cx, 3.15, cz);
      pressGroup.add(midBand);
      // Low glowing HV emitter bar bolted onto the bottom of each column pointing inward
      const emBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.72, 0.12)), pressKillZoneMat);
      emBar.position.set(cx > 0 ? cx - 0.42 : cx + 0.42, 0.55, cz > 0 ? cz - 0.42 : cz + 0.42);
      pressGroup.add(emBar);
      const gusset = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 1.15, 1.15)), mats.steelDark);
      gusset.position.set(cx, 5.55, cz > 0 ? cz - 0.4 : cz + 0.4);
      pressGroup.add(gusset);
      addCollider(map.press.x + cx, map.press.z + cz, 0.52, 0.52);
    }
  }

  // Diagonal steel X-braces near top of side & rear openings (keeps front/south & east sightlines crisp!)
  const braceMat = mats.steelDark;
  for (const sgn of [-1, 1]) {
    const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 5.8)), braceMat);
    brace.position.set(sgn * 2.95, 5.35, 0);
    brace.rotation.x = 0.26 * sgn;
    pressGroup.add(brace);
  }
  const backBrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.18, 0.16)), braceMat);
  backBrace.position.set(0, 5.45, -2.95);
  pressGroup.add(backBrace);

  // Massive overhead gantry crown with backlit Soviet header sign on BOTH front (+Z) & west (-X) sides!
  const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.35, 1.48, 7.35)), mats.steelDark);
  crown.position.y = 6.65;
  pressGroup.add(crown);
  const crownBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 0.28, 7.5)), mats.hazard);
  crownBand.position.y = 6.02;
  pressGroup.add(crownBand);
  const crownTopBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 0.18, 7.5)), craneYellowMat);
  crownTopBand.position.y = 7.32;
  pressGroup.add(crownTopBand);

  // Crisp backlit header board texture («ПРЕСС ЭП-13 · 400 Т · ОПАСНО»)
  const pressSignCanvas = document.createElement('canvas');
  pressSignCanvas.width = 1024;
  pressSignCanvas.height = 256;
  const psc = pressSignCanvas.getContext('2d');
  if (psc) {
    psc.fillStyle = '#120d0a';
    psc.fillRect(0, 0, 1024, 256);
    // Hazard stripes top & bottom
    for (let sx = -40; sx < 1080; sx += 48) {
      psc.fillStyle = '#d98f2b';
      psc.beginPath();
      psc.moveTo(sx, 0); psc.lineTo(sx + 24, 0); psc.lineTo(sx + 10, 28); psc.lineTo(sx - 14, 28);
      psc.closePath();
      psc.fill();
      psc.beginPath();
      psc.moveTo(sx, 228); psc.lineTo(sx + 24, 228); psc.lineTo(sx + 10, 256); psc.lineTo(sx - 14, 256);
      psc.closePath();
      psc.fill();
    }
    psc.strokeStyle = '#ff5244';
    psc.lineWidth = 8;
    psc.strokeRect(18, 38, 988, 180);
    psc.fillStyle = '#fff0d4';
    psc.font = '800 84px "Arial Black", "Manrope", sans-serif';
    psc.textAlign = 'center';
    psc.textBaseline = 'middle';
    psc.fillText('ПРЕСС ЭП-13 · 400 Т', 512, 110);
    psc.fillStyle = '#ff5a4a';
    psc.font = '700 40px "IBM Plex Mono", monospace';
    psc.fillText('ОПАСНАЯ ЗОНА · 40 кВ · СМЕРТЕЛЬНО', 512, 178);
  }
  const pressSignTex = new THREE.CanvasTexture(pressSignCanvas);
  pressSignTex.colorSpace = THREE.SRGBColorSpace;
  signTextures.push(pressSignTex);
  const pressSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pressSignTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: pressSignTex,
      emissiveIntensity: 0.44,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );
  const signGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.18));
  const frontSign = new THREE.Mesh(signGeo, pressSignMat);
  frontSign.position.set(0, 6.66, 3.7);
  pressGroup.add(frontSign);
  const westSign = new THREE.Mesh(signGeo, pressSignMat);
  westSign.rotation.y = -Math.PI / 2;
  westSign.position.set(-3.7, 6.66, 0);
  pressGroup.add(westSign);
  const eastSign = new THREE.Mesh(signGeo, pressSignMat);
  eastSign.rotation.y = Math.PI / 2;
  eastSign.position.set(3.7, 6.66, 0);
  pressGroup.add(eastSign);

  // Twin oversized hydraulic accumulator tanks & flexible copper power feeds
  for (const ax of [-1.8, 1.8]) {
    const accum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 2.5, 16)), machineGreenMat);
    accum.position.set(ax, 8.5, 0);
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.24, 16)), mats.hazard);
    band.position.set(ax, 8.1, 0);
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 14, 10)), mats.steelDark);
    cap.position.set(ax, 9.75, 0);
    pressGroup.add(accum, band, cap);
  }
  for (const ix of [-2.25, 2.25]) {
    const ins = new THREE.Mesh(hvInsulatorGeo, ceramicMat);
    ins.scale.setScalar(1.45);
    ins.position.set(ix, 5.1, -2.55);
    pressGroup.add(ins);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 2.9)), copperMat);
    bar.position.set(ix, 6.25, -4.15);
    pressGroup.add(bar);
  }
  // Copper Tesla coil discharge rings surrounding the ram shaft opening
  for (const cy of [4.85, 5.45]) {
    const coil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.3, 0.14, 10, 32)), copperMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = cy;
    pressGroup.add(coil);
  }

  // Brutal animated hydraulic ram (starts high at y=4.65 -> slams to y=0.84 crushing Denis instantly!)
  const pressRam = new THREE.Group();
  pressRam.position.y = 4.65;
  const ramBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 1.32, 4.15)), mats.steelDark);
  ramBlock.castShadow = !isSoftwareGl;
  pressRam.add(ramBlock);
  const ramFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.32, 0.28, 4.32)), mats.hazard);
  ramFace.position.y = -0.54;
  pressRam.add(ramFace);
  const ramRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.34, 0.2, 4.34)), craneYellowMat);
  ramRib.position.y = 0.28;
  pressRam.add(ramRib);
  // Heavy main chrome ram cylinder + twin stabilizer pistons!
  const ramRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 4.0, 18)), chromeMat);
  ramRod.position.y = 2.25;
  pressRam.add(ramRod);
  for (const rx of [-1.42, 1.42]) {
    const subRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 3.8, 12)), chromeMat);
    subRod.position.set(rx, 2.2, 0);
    pressRam.add(subRod);
  }
  // Serrated steel crush die ridges & blood-coat underside plate (flashes glistening crimson on crush!)
  const pressRamBloodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x35393f,
      map: mats.steelRusted.map,
      normalMap: mats.steelRusted.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: mats.steelRusted.roughnessMap,
      roughness: 0.58,
      metalness: 0.72,
    }),
  );
  const ramUnderside = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.14, 4.2)), pressRamBloodMat);
  ramUnderside.position.y = -0.71;
  pressRam.add(ramUnderside);
  for (let tx = -1.6; tx <= 1.61; tx += 0.8) {
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.16, 4.0)), pressRamBloodMat);
    tooth.position.set(tx, -0.78, 0);
    pressRam.add(tooth);
  }
  // 4 guide sleeves clamping the column rails
  for (const gx of [-2.05, 2.05]) {
    for (const gz of [-2.05, 2.05]) {
      const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.86, 0.46)), mats.steelRusted);
      sleeve.position.set(gx, 0.1, gz);
      pressRam.add(sleeve);
    }
  }
  pressGroup.add(pressRam);

  // 3 visible sockets where collected Trap Parts snap into place once installed
  const partSocketColors = [0x4cc4ff, 0xf2be54, 0xff6a3d];
  map.trapParts.forEach((tp, idx) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: partSocketColors[idx],
        emissive: new THREE.Color(partSocketColors[idx]),
        emissiveIntensity: 2.2,
        roughness: 0.28,
        metalness: 0.65,
      }),
    );
    const socket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.95, 12)), mat);
    socket.position.set(-2.35 + idx * 2.35, 1.35, -3.25);
    socket.visible = false;
    pressGroup.add(socket);
    installedPartMeshes.set(tp.id, socket);
  });

  // Electric Arc Bolts group (layered cyan outer arcs + white-hot filament core + plasma glow sprite!)
  const pressArcGroup = new THREE.Group();
  pressArcGroup.visible = false;
  const arcMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4c3d,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const arcCyanMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5be4ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const arcCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    const pts = [
      new THREE.Vector3(Math.cos(ang) * 2.75, 4.95, Math.sin(ang) * 2.75),
      new THREE.Vector3(Math.cos(ang + 0.18) * 1.45, 3.2 + (a % 2) * 0.4, Math.sin(ang - 0.12) * 1.45),
      new THREE.Vector3(Math.cos(ang - 0.15) * 0.58, 1.85, Math.sin(ang + 0.1) * 0.58),
      new THREE.Vector3(Math.cos(ang) * 1.15, 0.25, Math.sin(ang) * 1.15),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    pressArcGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 14, 0.095, 6, false)), a % 2 === 0 ? arcCyanMat : arcMat));
    pressArcGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 14, 0.032, 5, false)), arcCoreMat));
  }
  const plasmaMat = trackMat(
    new THREE.SpriteMaterial({
      map: sparkTex,
      color: 0x8ef2ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const plasmaCore = new THREE.Sprite(plasmaMat);
  plasmaCore.position.set(0, 2.35, 0);
  plasmaCore.scale.set(5.4, 5.4, 1);
  pressArcGroup.add(plasmaCore);
  pressGroup.add(pressArcGroup);

  // Detached light state refs folded into animatedLights pool (eliminates 2 permanent PointLights from every PBR shader!)
  const pressWorkLight = new THREE.PointLight(0xffb466, 6.5, 19, 1.65);
  const pressWorkLightEntry: AnimatedLightEntry = {
    x: map.press.x,
    y: 4.9,
    z: map.press.z + 1.4,
    color: 0xffb466,
    distance: 19,
    currentIntensity: 6.5,
    currentColor: 0xffb466,
    kind: 'substation',
    baseIntensity: 6.5,
    flickerSpeed: 0,
    flickerSeed: 0,
  };
  animatedLights.push(pressWorkLightEntry);

  const pressLight = new THREE.PointLight(0x5edfff, 0, 26, 1.6);
  const pressLightEntry: AnimatedLightEntry = {
    x: map.press.x,
    y: 3.0,
    z: map.press.z,
    color: 0x5edfff,
    distance: 26,
    currentIntensity: 0,
    currentColor: 0x5edfff,
    kind: 'substation',
    baseIntensity: 0,
    flickerSpeed: 0,
    flickerSeed: 0,
  };
  animatedLights.push(pressLightEntry);

  // Rotating warning strobe beacon cage perched atop crown
  const pressBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1210,
      emissive: new THREE.Color(0xff9a38),
      emissiveIntensity: 2.6,
      roughness: 0.22,
    }),
  );
  const pressStrobePivot = new THREE.Group();
  pressStrobePivot.position.set(0, 7.62, 0);
  const strobeBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.56, 12)), pressBeaconMat);
  const strobeBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5244,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  for (const sgn of [-1, 1]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.15, 5.8, 12, 1, true)), strobeBeamMat);
    beam.rotation.z = sgn * Math.PI * 0.44;
    beam.position.set(sgn * 2.9, -0.35, 0);
    pressStrobePivot.add(beam);
  }
  pressStrobePivot.add(strobeBody);
  pressGroup.add(pressStrobePivot);

  // === BRUTAL GORE / BLOOD AFTERMATH SYSTEM (revealed on exact hydraulic crush impact!) ===
  const makeBloodTexture = (seed: number, radial: boolean): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      let s = seed >>> 0;
      const rnd = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      ctx.clearRect(0, 0, 512, 512);
      if (radial) {
        // Thick glossy arterial central pool with irregular jagged lobes + peripheral splatter droplets
        const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 210);
        g.addColorStop(0, 'rgba(54, 4, 6, 0.98)');
        g.addColorStop(0.52, 'rgba(116, 10, 12, 0.94)');
        g.addColorStop(0.82, 'rgba(148, 14, 16, 0.65)');
        g.addColorStop(1, 'rgba(110, 6, 8, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let i = 0; i < 42; i++) {
          const a = (i / 42) * Math.PI * 2;
          const r = 135 + rnd() * 72 + Math.sin(a * 5 + seed) * 28;
          const px = 256 + Math.cos(a) * r;
          const py = 256 + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        // Arterial bright streaks & glossy highlight blobs
        for (let i = 0; i < 36; i++) {
          const a = rnd() * Math.PI * 2;
          const len = 120 + rnd() * 128;
          const w = 3 + rnd() * 14;
          ctx.strokeStyle = rnd() > 0.35 ? 'rgba(128, 10, 14, 0.88)' : 'rgba(66, 4, 6, 0.92)';
          ctx.lineWidth = w;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(256 + Math.cos(a) * 45, 256 + Math.sin(a) * 45);
          ctx.lineTo(256 + Math.cos(a) * len, 256 + Math.sin(a) * len);
          ctx.stroke();
        }
        for (let i = 0; i < 90; i++) {
          const a = rnd() * Math.PI * 2;
          const dist = 130 + rnd() * 118;
          const rr = 2 + rnd() * 13;
          ctx.fillStyle = rnd() > 0.25 ? 'rgba(138, 12, 16, 0.86)' : 'rgba(72, 4, 8, 0.92)';
          ctx.beginPath();
          ctx.ellipse(256 + Math.cos(a) * dist, 256 + Math.sin(a) * dist, rr * 1.4, rr * 0.85, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Directional streak / drip splatter decal for columns & floor rays
        for (let i = 0; i < 18; i++) {
          const x = 60 + rnd() * 392;
          const topY = rnd() * 140;
          const len = 140 + rnd() * 320;
          const w = 8 + rnd() * 28;
          const sg = ctx.createLinearGradient(x, topY, x, topY + len);
          sg.addColorStop(0, 'rgba(62, 4, 8, 0.96)');
          sg.addColorStop(0.65, 'rgba(132, 12, 16, 0.88)');
          sg.addColorStop(1, 'rgba(98, 6, 10, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(x, topY + len * 0.38, w * 0.5, len * 0.5, (rnd() - 0.5) * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 55; i++) {
          const x = 35 + rnd() * 442;
          const y = 30 + rnd() * 452;
          const r = 3 + rnd() * 14;
          ctx.fillStyle = 'rgba(124, 10, 14, 0.82)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(tex);
    return tex;
  };

  const bloodPoolTex = makeBloodTexture(1337, true);
  const bloodSprayTex = makeBloodTexture(9001, false);
  const bloodPoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bloodPoolTex,
      transparent: true,
      opacity: 0.96,
      roughness: 0.14,
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  const bloodSprayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bloodSprayTex,
      transparent: true,
      opacity: 0.92,
      roughness: 0.18,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  const goreChunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x520b10,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: mats.wallConcrete.roughnessMap,
      emissive: new THREE.Color(0x160102),
      roughness: 0.24,
      metalness: 0.08,
    }),
  );
  const goreBoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb6a493,
      normalMap: mats.wallConcrete.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: mats.wallConcrete.roughnessMap,
      roughness: 0.52,
      metalness: 0.05,
    }),
  );
  const visorShardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ef0ff,
      emissive: new THREE.Color(0x1a5666),
      emissiveIntensity: 0.85,
      roughness: 0.1,
      metalness: 0.6,
    }),
  );

  const pressGoreGroup = new THREE.Group();
  pressGoreGroup.visible = false;

  // Massive central arterial pool oozing across the anvil & spilling onto concrete
  const mainPool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.8, 8.8)), bloodPoolMat);
  mainPool.rotation.x = -Math.PI / 2;
  mainPool.position.y = 0.205;
  pressGoreGroup.add(mainPool);

  // Outer radial splatter rays shooting 4.0–6.2m outward across the concrete floor
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.22;
    const dist = 3.85 + (i % 3) * 0.68;
    const splat = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4 + (i % 2) * 1.1, 4.4)), bloodSprayMat);
    splat.rotation.x = -Math.PI / 2;
    splat.rotation.z = -a + Math.PI * 0.5;
    splat.position.set(Math.cos(a) * dist, 0.05 + (i % 2) * 0.004, Math.sin(a) * dist);
    pressGoreGroup.add(splat);
  }

  // Thick blood streaks & splatters painted onto the inner faces of all 4 corner columns!
  for (const cx of [-2.95, 2.95]) {
    for (const cz of [-2.95, 2.95]) {
      const inwardX = cx > 0 ? -0.4 : 0.4;
      const inwardZ = cz > 0 ? -0.4 : 0.4;
      const s1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 2.55)), bloodSprayMat);
      s1.position.set(cx + inwardX, 1.35, cz);
      s1.rotation.y = cx > 0 ? -Math.PI / 2 : Math.PI / 2;
      pressGoreGroup.add(s1);
      const s2 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 2.35)), bloodSprayMat);
      s2.position.set(cx, 1.25, cz + inwardZ);
      s2.rotation.y = cz > 0 ? Math.PI : 0;
      pressGoreGroup.add(s2);
    }
  }

  // Grisly oozing tissue chunks, bone fragments & shattered visor shards squeezed out around the ram edge
  const chunkGeo = trackGeo(new THREE.DodecahedronGeometry(0.18, 1));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (i % 3) * 0.14;
    const rad = 2.25 + (i % 4) * 0.38;
    const sx = 0.65 + (i % 3) * 0.42;
    const sy = 0.25 + (i % 2) * 0.18;
    const sz = 0.55 + ((i + 1) % 3) * 0.35;
    const chunk = new THREE.Mesh(chunkGeo, i % 5 === 0 ? goreBoneMat : goreChunkMat);
    chunk.position.set(Math.cos(a) * rad, 0.22, Math.sin(a) * rad);
    chunk.scale.set(sx, sy, sz);
    chunk.rotation.set(i * 0.7, a, i * 1.1);
    pressGoreGroup.add(chunk);
  }
  const shardGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.03, 0.11));
  for (let i = 0; i < 8; i++) {
    const a = 0.4 + i * 0.74;
    const rad = 2.4 + (i % 3) * 0.45;
    const shard = new THREE.Mesh(shardGeo, visorShardMat);
    shard.position.set(Math.cos(a) * rad, 0.21, Math.sin(a) * rad);
    shard.rotation.y = a * 2.1;
    pressGoreGroup.add(shard);
  }
  pressGroup.add(pressGoreGroup);

  // Dynamic radial arterial blood burst particles (180 glossy droplets erupting on slam impact!)
  const bloodCount = 180;
  const pressBloodBurstPos = new Float32Array(bloodCount * 3);
  const pressBloodBurstVel = new Float32Array(bloodCount * 3);
  const bloodGeo = trackGeo(new THREE.BufferGeometry());
  bloodGeo.setAttribute('position', new THREE.BufferAttribute(pressBloodBurstPos, 3));
  const bloodPtsMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xa80a12,
      size: 0.28,
      map: sparkTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
  );
  const pressBloodBurst = new THREE.Points(bloodGeo, bloodPtsMat);
  pressBloodBurst.visible = false;
  pressBloodBurst.frustumCulled = false;
  pressGroup.add(pressBloodBurst);

  root.add(pressGroup);

  // Symmetrical HV Transformer / Capacitor Banks flanking the Press Hall north wall + armored floor cable conduit
  for (const bx of [ex(47.2), ex(52.8)]) {
    const bp = map.cellToWorld(bx, 23.6);
    const tg = new THREE.Group();
    tg.position.set(bp.x, 0, bp.z);
    const tank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.3, 1.45)), mats.steelDark);
    tank.position.y = 1.15;
    tg.add(tank);
    for (let fin = -1.0; fin <= 1.01; fin += 0.33) {
      const fMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.85, 1.65)), mats.steelRusted);
      fMesh.position.set(fin, 1.1, 0);
      tg.add(fMesh);
    }
    for (const ix of [-0.75, 0.75]) {
      const ins = new THREE.Mesh(hvInsulatorGeo, ceramicMat);
      ins.scale.setScalar(0.85);
      ins.position.set(ix, 2.3, 0);
      tg.add(ins);
    }
    root.add(tg);
    addGroundShadow(bp.x, bp.z, 3.2, 2.1);
    addCollider(bp.x, bp.z, 1.38, 0.85);
  }
  // Armored floor conduit connecting pressConsole straight to ЭП-13 + yellow sightline lane
  {
    const cLen = map.press.x - map.pressConsole.x - 3.6;
    const conduit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cLen, 0.08, 0.34)), mats.steelDark);
    conduit.position.set((map.pressConsole.x + map.press.x) * 0.5 - 1.5, 0.04, map.press.z);
    root.add(conduit);
    const laneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc29c3a,
        roughness: 0.85,
        metalness: 0.06,
        transparent: true,
        opacity: 0.48,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    const lane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cLen, 0.16)), laneMat);
    lane.rotation.x = -Math.PI / 2;
    lane.position.set((map.pressConsole.x + map.press.x) * 0.5 - 1.5, 0.018, map.press.z + 1.0);
    root.add(lane);
    const lane2 = lane.clone();
    lane2.position.z = map.press.z - 1.0;
    root.add(lane2);
  }

  // Upgraded Armored HV Press Control Console (sloped desk, analog gauges, toggle bank, shrouded E-stop, status screen)
  const pcGroup = new THREE.Group();
  pcGroup.position.set(map.pressConsole.x, 0, map.pressConsole.z);
  pcGroup.rotation.y = map.pressConsole.rotY;
  const pcPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.16, 1.08)), mats.hazard);
  pcPlinth.position.y = 0.08;
  const pcCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 1.48, 0.94)), mats.steelDark);
  pcCab.position.y = 0.84;
  pcCab.castShadow = !isSoftwareGl;
  const pcDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.20, 0.90)), mats.steelRusted);
  pcDesk.position.set(0, 1.30, 0.28);
  pcDesk.rotation.x = 0.42;
  const pcHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.62, 0.50)), machineGreenMat);
  pcHood.position.set(0, 1.82, -0.18);
  pcGroup.add(pcPlinth, pcCab, pcDesk, pcHood);
  for (const gx of [-0.52, 0.52]) {
    const g = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14)), gaugeFaceMat);
    g.rotation.x = Math.PI / 2;
    g.position.set(gx, 1.82, 0.09);
    pcGroup.add(g);
  }
  const eStop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12)), valveRedMat);
  eStop.position.set(0.58, 1.42, 0.42);
  eStop.rotation.x = 0.42;
  pcGroup.add(eStop);
  for (let tb = -3; tb <= 1; tb++) {
    const sw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.09, 0.04)), chromeMat);
    sw.position.set(tb * 0.16, 1.40, 0.42);
    sw.rotation.x = 0.42;
    pcGroup.add(sw);
  }
  const pressStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x201812,
      emissive: new THREE.Color(0xf2be54),
      emissiveIntensity: 2.4,
      roughness: 0.24,
    }),
  );
  const pcScreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.30, 0.08)), pressStatusMat);
  pcScreen.position.set(0, 1.82, 0.08);
  pcGroup.add(pcScreen);

  // Mount previously unused Soviet sprite textures (press controls, exit signs, hazard plates, dials, card reader)
  const uiSpriteLoader = new THREE.TextureLoader();
  const loadUiSprite = (url: string) => {
    const tex = uiSpriteLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    signTextures.push(tex);
    return tex;
  };
  const sprExit = loadUiSprite(assetUrl('assets/aistudio/board__5__d684f405.png'));
  const sprHazard = loadUiSprite(assetUrl('assets/aistudio/board__6__136531e1.png'));
  const sprCardReader = loadUiSprite(assetUrl('assets/aistudio/misc__2__deaf8a8f.png'));
  const sprEmergBtn = loadUiSprite(assetUrl('assets/aistudio/misc__3__0e343c16.png'));
  const sprToggleBank = loadUiSprite(assetUrl('assets/aistudio/misc__4__f8d07871.png'));
  const sprDialA = loadUiSprite(assetUrl('assets/aistudio/misc__5__61590585.png'));
  const sprDialB = loadUiSprite(assetUrl('assets/aistudio/misc__6__4858caa5.png'));

  const pcHazard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.52, 0.32)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprHazard, roughness: 0.72, metalness: 0.14 })),
  );
  pcHazard.position.set(0, 0.62, 0.48);
  pcGroup.add(pcHazard);

  const pcEmergDecal = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.24, 0.24)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprEmergBtn, roughness: 0.42, metalness: 0.22, transparent: true })),
  );
  pcEmergDecal.position.set(0.58, 0.104, 0.08);
  pcEmergDecal.rotation.x = -Math.PI / 2;
  pcDesk.add(pcEmergDecal);

  const pcToggleDecal = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.72, 0.28)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprToggleBank, roughness: 0.55, metalness: 0.28, transparent: true })),
  );
  pcToggleDecal.position.set(-0.16, 0.104, 0.08);
  pcToggleDecal.rotation.x = -Math.PI / 2;
  pcDesk.add(pcToggleDecal);

  const pcDialLeft = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.22, 0.22)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprDialA, roughness: 0.48, metalness: 0.2, transparent: true })),
  );
  pcDialLeft.position.set(-0.52, 1.82, 0.123);
  const pcDialRight = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.22, 0.22)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprDialB, roughness: 0.48, metalness: 0.2, transparent: true })),
  );
  pcDialRight.position.set(0.52, 1.82, 0.123);
  pcGroup.add(pcDialLeft, pcDialRight);

  const exitSignMat = trackMat(new THREE.MeshBasicMaterial({ map: sprExit, transparent: true }));
  const gateExitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.65, 0.62)), exitSignMat);
  gateExitSign.position.set(map.gate.x, 4.15, map.gate.z - 0.55);
  gateExitSign.rotation.y = Math.PI;
  root.add(gateExitSign);

  const descentDoor = map.blastDoors.find((d) => d.id === 'door_descent');
  if (descentDoor) {
    const descExit = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.25, 0.48)), exitSignMat);
    descExit.position.set(descentDoor.x - 0.48, 3.65, descentDoor.z);
    descExit.rotation.y = -Math.PI * 0.5;
    root.add(descExit);
  }

  const breakerReader = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.28, 0.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: sprCardReader, roughness: 0.52, metalness: 0.3, transparent: true })),
  );
  breakerReader.position.set(map.breaker.x + 1.15, 1.38, map.breaker.z + 0.18);
  root.add(breakerReader);

  root.add(pcGroup);
  addGroundShadow(map.pressConsole.x, map.pressConsole.z, 2.5, 1.9);
  addRotCollider(map.pressConsole.x, map.pressConsole.z, 0.96, 0.64, map.pressConsole.rotY);

  // 9E. Collectible Glowing Trap Parts perched on sturdy steel crates
  map.trapParts.forEach((tp, idx) => {
    const g = new THREE.Group();
    g.position.set(tp.x, 0, tp.z);
    g.rotation.y = tp.rotY;
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.9, 0.88)), mats.steelRusted);
    ped.position.y = 0.45;
    g.add(ped);
    const pColor = idx === 0 ? 0x4cc4ff : idx === 1 ? 0xf2be54 : 0xff6a3d;
    const partMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: pColor,
        emissive: new THREE.Color(pColor),
        emissiveIntensity: 1.9,
        roughness: 0.3,
        metalness: 0.72,
      }),
    );
    const mesh = new THREE.Mesh(
      trackGeo(
        idx === 0
          ? new THREE.CylinderGeometry(0.2, 0.2, 0.56, 12)
          : idx === 1
          ? new THREE.CylinderGeometry(0.09, 0.09, 0.76, 10)
          : new THREE.TorusGeometry(0.22, 0.055, 8, 16),
      ),
      partMat,
    );
    mesh.position.y = 1.24;
    if (idx === 1) mesh.rotation.z = Math.PI / 3;
    g.add(mesh);
    animatedLights.push({
      x: tp.x,
      y: 1.45,
      z: tp.z,
      color: pColor,
      distance: 7.5,
      currentIntensity: 6.5,
      currentColor: pColor,
      kind: 'moon_window',
      baseIntensity: 6.5,
      flickerSpeed: 0,
      flickerSeed: 0,
    });
    root.add(g);
    addGroundShadow(tp.x, tp.z, 1.45, 1.45);
    addCollider(tp.x, tp.z, 0.5, 0.5);
    trapPartMeshes.set(tp.id, g);
  });

  // =========================================================================
  // --- 9F. УЗЕЛ КИПиА (Upgraded 4-Valve Coupled Hydraulic Manifold Puzzle) ---
  // =========================================================================
  const valveRigs = new Map<string, ValveRig>();
  const drawValveDial = (ctx: CanvasRenderingContext2D, value: number, matched: boolean) => {
    ctx.fillStyle = '#0f1416';
    ctx.fillRect(0, 0, 128, 128);
    // 1..5 segmented gauge ring
    for (let s = 0; s < 5; s++) {
      const a0 = Math.PI * 0.75 + s * 0.31 * Math.PI;
      const a1 = a0 + 0.24 * Math.PI;
      ctx.strokeStyle = s < value ? (matched ? '#52eb94' : '#e6a84c') : '#2c3336';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(64, 64, 52, a0, a1);
      ctx.stroke();
    }

    ctx.fillStyle = matched ? '#7dffb3' : '#f2ede2';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), 64, 66);

    ctx.fillStyle = matched ? '#52eb94' : '#d4a359';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('АТМ (1–5)', 64, 104);
  };

  // Non-spoiler coupling schematic placard mounted on the north wall behind the 4 valves
  {
    const hintTex = createWallSignTexture(
      'СХЕМА БАЙПАСА КИПиА (1–5 АТМ)',
      'I→{I,II,IV} · II→{II,III} · III→{I,III,IV} · IV→{II,IV}',
      '#c49650',
    );
    signTextures.push(hintTex);
    const hintMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: hintTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: hintTex,
        emissiveIntensity: 0.14,
      }),
    );
    const hintPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.8, 2.0)), hintMat);
    hintPlane.position.set(ex(35.0) * CELL_SIZE, 3.85, 10.5 * CELL_SIZE + 0.16);
    root.add(hintPlane);
  }

  // Equation plaques mounted in the 4 corners of Узел КИПиА (solve the chain I → II → III → IV!)
  const clueLedMats = new Map<string, THREE.MeshStandardMaterial>();
  map.puzzleClues.forEach((cl) => {
    const cg = new THREE.Group();
    cg.position.set(cl.x, 1.95, cl.z);
    cg.rotation.y = cl.rotY;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 1.48, 0.12)), mats.steelDark);
    cg.add(frame);

    const clTex = createWallSignTexture(`МАГИСТРАЛЬ ${cl.valveRoman}`, cl.formula, '#d4a359');
    signTextures.push(clTex);
    const clMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: clTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: clTex,
        emissiveIntensity: 0.18,
      }),
    );
    const clPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.35, 1.24)), clMat);
    clPlane.position.set(0, 0, 0.08);
    cg.add(clPlane);

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2a14,
        emissive: new THREE.Color(0xc49650),
        emissiveIntensity: 1.65,
        roughness: 0.3,
      }),
    );
    const ledHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.1, 0.14)), mats.steelDark);
    ledHood.position.set(0, 0.80, 0.08);
    cg.add(ledHood);
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.055, 0.07)), ledMat);
    led.position.set(0, 0.74, 0.11);
    cg.add(led);
    clueLedMats.set(cl.id, ledMat);

    animatedLights.push({
      x: cl.x + Math.sin(cl.rotY) * 0.9,
      y: 2.3,
      z: cl.z + Math.cos(cl.rotY) * 0.9,
      color: 0xd4a359,
      distance: 6.5,
      currentIntensity: 1.9,
      currentColor: 0xd4a359,
      kind: 'moon_window',
      baseIntensity: 1.9,
      flickerSpeed: 0,
      flickerSeed: 0,
    });
    root.add(cg);
  });

  // Central Soviet КИПиА instrumentation consoles (replaces crude rusted cubes with flat beige stripes!)
  {
    const rackPanelCanvas = document.createElement('canvas');
    rackPanelCanvas.width = 512;
    rackPanelCanvas.height = 256;
    const rpc = rackPanelCanvas.getContext('2d');
    if (rpc) {
      rpc.fillStyle = '#1b2421';
      rpc.fillRect(0, 0, 512, 256);
      rpc.strokeStyle = '#3d4c46';
      rpc.lineWidth = 6;
      rpc.strokeRect(6, 6, 500, 244);
      // Horizontal divider rails
      rpc.fillStyle = '#111815';
      rpc.fillRect(8, 124, 496, 8);
      // Row of 4 round Soviet analog pressure/ampere dials
      for (let i = 0; i < 4; i++) {
        const cx = 74 + i * 120;
        const cy = 66;
        rpc.fillStyle = '#0e1312';
        rpc.beginPath();
        rpc.arc(cx, cy, 40, 0, Math.PI * 2);
        rpc.fill();
        rpc.strokeStyle = '#8b948e';
        rpc.lineWidth = 4;
        rpc.stroke();
        rpc.fillStyle = '#e5dcc8';
        rpc.beginPath();
        rpc.arc(cx, cy, 33, 0, Math.PI * 2);
        rpc.fill();
        rpc.strokeStyle = '#252927';
        rpc.lineWidth = 2;
        for (let t = 0; t <= 6; t++) {
          const a = Math.PI * 0.8 + (t / 6) * Math.PI * 1.4;
          rpc.beginPath();
          rpc.moveTo(cx + Math.cos(a) * 21, cy + Math.sin(a) * 21);
          rpc.lineTo(cx + Math.cos(a) * 29, cy + Math.sin(a) * 29);
          rpc.stroke();
        }
        const na = Math.PI * (0.95 + i * 0.34);
        rpc.strokeStyle = '#b52f24';
        rpc.lineWidth = 3;
        rpc.beginPath();
        rpc.moveTo(cx, cy);
        rpc.lineTo(cx + Math.cos(na) * 25, cy + Math.sin(na) * 25);
        rpc.stroke();
      }
      // Oscilloscope trace screen + indicator lights + louver vents
      rpc.fillStyle = '#0c1c18';
      rpc.fillRect(28, 146, 178, 86);
      rpc.strokeStyle = '#53625c';
      rpc.lineWidth = 4;
      rpc.strokeRect(28, 146, 178, 86);
      rpc.strokeStyle = '#58d68d';
      rpc.lineWidth = 2.5;
      rpc.beginPath();
      for (let x = 0; x < 168; x += 4) {
        const y = 189 + Math.sin(x * 0.14) * 18 * Math.sin(x * 0.03);
        if (x === 0) rpc.moveTo(34 + x, y);
        else rpc.lineTo(34 + x, y);
      }
      rpc.stroke();
      // Pilot LEDs & toggle switches
      const ledColors = ['#52eb94', '#e6a84c', '#e63d2f', '#52eb94', '#e6a84c', '#52eb94'];
      for (let l = 0; l < 6; l++) {
        const lx = 240 + l * 38;
        rpc.fillStyle = ledColors[l];
        rpc.beginPath();
        rpc.arc(lx, 166, 9, 0, Math.PI * 2);
        rpc.fill();
        rpc.fillStyle = '#7b857f';
        rpc.fillRect(lx - 5, 194, 10, 26);
        rpc.fillStyle = '#141918';
        rpc.fillRect(lx - 3, l % 2 === 0 ? 196 : 208, 6, 10);
      }
    }
    const rackPanelTex = new THREE.CanvasTexture(rackPanelCanvas);
    rackPanelTex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(rackPanelTex);
    const rackPanelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: rackPanelTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: rackPanelTex,
        emissiveIntensity: 0.28,
        roughness: 0.42,
        metalness: 0.35,
      }),
    );

    for (const [rx, rz] of [
      [ex(34.2), 16.4],
      [ex(37.0), 16.4],
    ] as const) {
      const wx = rx * CELL_SIZE;
      const wz = rz * CELL_SIZE;
      const rg = new THREE.Group();
      rg.position.set(wx, 0, wz);
      // Solid grounded plinth kickplate
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.22, 3.66)), mats.hazard);
      plinth.position.y = 0.11;
      // Dark enameled steel instrument cabinet body
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 2.28, 3.5)), machineGreenMat);
      body.position.y = 1.36;
      body.castShadow = !isSoftwareGl;
      // Structural steel top crown & corner trim rails
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.14, 3.62)), mats.steelDark);
      cap.position.y = 2.57;
      for (const lz of [-1.72, 1.72]) {
        const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 2.48, 0.12)), mats.steelDark);
        trim.position.set(0, 1.32, lz);
        rg.add(trim);
      }
      // Dual-sided framed analog gauge / oscilloscope panels (no flat beige floating box!)
      for (const side of [-1, 1]) {
        const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.05, 1.48)), rackPanelMat);
        face.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        face.position.set(side * 0.725, 1.62, 0);
        rg.add(face);
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 3.16)), mats.steelDark);
        shelf.position.set(side * 0.78, 0.86, 0);
        rg.add(shelf);
      }
      // Twin overhead steel cable conduit trunks rising solidly to the ceiling
      for (const czOff of [-1.1, 1.1]) {
        const conduit = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.085, 0.085, WALL_HEIGHT - 2.6, 10)),
          mats.steelRusted,
        );
        conduit.position.set(0, 2.6 + (WALL_HEIGHT - 2.6) * 0.5, czOff);
        rg.add(conduit);
      }
      rg.add(plinth, body, cap);
      root.add(rg);
      addGroundShadow(wx, wz, 2.1, 4.1);
      addCollider(wx, wz, 0.88, 1.92);
    }
  }

  // Pressurized header manifold + visible brass bypass coupling bridges linking I → II → III → IV
  {
    const mani = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 24.5, 12)), mats.pipeCool);
    mani.rotation.z = Math.PI / 2;
    mani.position.set(ex(35.0) * CELL_SIZE, 0.72, 11.45 * CELL_SIZE);
    root.add(mani);
    for (let i = 0; i < map.puzzleValves.length - 1; i++) {
      const a = map.puzzleValves[i];
      const b = map.puzzleValves[i + 1];
      const span = Math.abs(b.x - a.x);
      const midX = (a.x + b.x) * 0.5;
      const pipeZ = a.z - 0.55;
      const bridge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, span, 10)), brassMat);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(midX, 1.56, pipeZ);
      root.add(bridge);
      const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10)), copperMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(midX, 1.56, pipeZ);
      root.add(flange);
      // Ground vertical brass tee-drop supports straight down into the y=0.72 header manifold
      for (const sx of [midX - span * 0.32, midX + span * 0.32]) {
        const dropLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.92, 8)), brassMat);
        dropLeg.position.set(sx, 1.12, pipeZ);
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 8)), mats.steelDark);
        foot.position.set(sx, 0.72, pipeZ);
        root.add(dropLeg, foot);
      }
      // Floor stanchion beneath center flange so nothing appears suspended
      const stanchion = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.052, 1.56, 8)), mats.steelDark);
      stanchion.position.set(midX, 0.78, pipeZ);
      const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.05, 0.24)), mats.steelRusted);
      basePlate.position.set(midX, 0.025, pipeZ);
      root.add(stanchion, basePlate);
    }
  }

  map.puzzleValves.forEach((v) => {
    const vg = new THREE.Group();
    vg.position.set(v.x, 0, v.z);
    vg.rotation.y = v.rotY;

    const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.42, 0.74)), mats.steelDark);
    stand.position.set(0, 1.21, -0.2);
    stand.castShadow = !isSoftwareGl;
    vg.add(stand);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.18, 0.82)), mats.hazard);
    trim.position.set(0, 0.12, -0.2);
    vg.add(trim);

    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.55, 10)), mats.pipeWarm);
    riser.position.set(0, 0.96, -0.60);
    vg.add(riser);

    // Numeric dial gauge face (1..5 АТМ)
    const dCanvas = document.createElement('canvas');
    dCanvas.width = 128;
    dCanvas.height = 128;
    const dialCtx = dCanvas.getContext('2d')!;
    drawValveDial(dialCtx, v.value, false);
    const dialTex = new THREE.CanvasTexture(dCanvas);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(dialTex);
    const dialMat = trackMat(new THREE.MeshBasicMaterial({ map: dialTex, toneMapped: false }));
    const dialMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.38, 22)), dialMat);
    dialMesh.position.set(0, 1.96, 0.19);
    vg.add(dialMesh);

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b1a12,
        emissive: new THREE.Color(0xc49650),
        emissiveIntensity: 2.6,
        roughness: 0.25,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.14, 0.12)), ledMat);
    led.position.set(0, 2.50, 0.08);
    vg.add(led);

    // Central brass packing gland, 6-bolt flange ring & curved pressure pipe tie-in
    const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.19, 0.045, 14)), mats.steelRusted);
    flange.rotation.x = Math.PI / 2;
    flange.position.set(0, 1.15, 0.175);
    for (let fb = 0; fb < 6; fb++) {
      const a = (fb / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6)), chromeMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(a) * 0.145, 1.15 + Math.sin(a) * 0.145, 0.205);
      vg.add(bolt);
    }
    const gland = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.088, 0.08, 12)), brassMat);
    gland.rotation.x = Math.PI / 2;
    gland.position.set(0, 1.15, 0.21);
    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.15, -0.18),
      new THREE.Vector3(0, 1.15, -0.44),
      new THREE.Vector3(0, 1.02, -0.60),
    ]);
    const feedPipe = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(feedCurve, 10, 0.068, 8, false)), mats.pipeWarm);
    vg.add(flange, gland, feedPipe);

    const wheel = new THREE.Group();
    wheel.position.set(0, 1.15, 0.28);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.045, 8, 18)), valveRedMat);
    wheel.add(rim);
    const spoke1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.055, 0.04)), valveRedMat);
    const spoke2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.62, 0.04)), valveRedMat);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 10)), chromeMat);
    hub.rotation.x = Math.PI / 2;
    const stemNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 6)), brassMat);
    stemNut.rotation.x = Math.PI / 2;
    stemNut.position.z = 0.095;
    wheel.add(spoke1, spoke2, hub, stemNut);
    vg.add(wheel);

    root.add(vg);
    addGroundShadow(v.x, v.z, 1.9, 1.5);
    addCollider(v.x, v.z - 0.15, 0.62, 0.45);
    valveRigs.set(v.id, { id: v.id, wheel, ledMat, dialCtx, dialTex, targetAngle: 0, currentAngle: 0 });
  });

  // RESET pressure lever stand (returns all valves to [1·1·1·1])
  const puzzleResetLever = new THREE.Group();
  {
    const rg = new THREE.Group();
    rg.position.set(map.puzzleReset.x, 0, map.puzzleReset.z);
    rg.rotation.y = map.puzzleReset.rotY;
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.38, 0.54)), mats.steelDark);
    ped.position.y = 0.69;
    rg.add(ped);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.12, 0.62)), mats.hazard);
    cap.position.y = 1.40;
    rg.add(cap);
    puzzleResetLever.position.set(0, 1.24, 0.28);
    puzzleResetLever.rotation.x = -0.42;
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 8)), chromeMat);
    arm.position.y = 0.24;
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 8)), mats.hazard);
    knob.position.y = 0.50;
    puzzleResetLever.add(arm, knob);
    rg.add(puzzleResetLever);
    const lblTex = createWallSignTexture('СБРОС', '1·1·1·1', '#e6a84c');
    signTextures.push(lblTex);
    const lbl = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.72, 0.34)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: lblTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: lblTex,
          emissiveIntensity: 0.24,
          roughness: 0.55,
          metalness: 0.12,
        }),
      ),
    );
    lbl.position.set(0, 1.02, 0.28);
    rg.add(lbl);
    root.add(rg);
    addGroundShadow(map.puzzleReset.x, map.puzzleReset.z, 1.2, 1.0);
    addCollider(map.puzzleReset.x, map.puzzleReset.z, 0.44, 0.35);
  }

  // CONFIRM pressure test lever stand («ПУСК ПРЕССОВКИ»)
  const puzzleConfirmLever = new THREE.Group();
  const puzzleConfirmLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2814,
      emissive: new THREE.Color(0xd99b38),
      emissiveIntensity: 2.8,
      roughness: 0.25,
    }),
  );
  {
    const cg = new THREE.Group();
    cg.position.set(map.puzzleConfirm.x, 0, map.puzzleConfirm.z);
    cg.rotation.y = map.puzzleConfirm.rotY;
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.56, 0.58)), mats.steelDark);
    ped.position.y = 0.78;
    cg.add(ped);
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.10)), puzzleConfirmLedMat);
    led.position.set(0, 1.66, 0.22);
    cg.add(led);
    puzzleConfirmLever.position.set(0, 1.26, 0.30);
    puzzleConfirmLever.rotation.x = -0.52;
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 8)), chromeMat);
    arm.position.y = 0.26;
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), valveRedMat);
    knob.position.y = 0.54;
    puzzleConfirmLever.add(arm, knob);
    cg.add(puzzleConfirmLever);
    const lblTex = createWallSignTexture('ПРЕССОВКА', 'ПУСК', '#52eb94');
    signTextures.push(lblTex);
    const lbl = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.76, 0.34)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: lblTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: lblTex,
          emissiveIntensity: 0.24,
          roughness: 0.55,
          metalness: 0.12,
        }),
      ),
    );
    lbl.position.set(0, 0.96, 0.30);
    cg.add(lbl);
    root.add(cg);
    addGroundShadow(map.puzzleConfirm.x, map.puzzleConfirm.z, 1.3, 1.1);
    addRotCollider(map.puzzleConfirm.x, map.puzzleConfirm.z, 0.48, 0.36, map.puzzleConfirm.rotY);
  }

  const updateValveDial = (id: string, value: number, matched: boolean) => {
    const rig = valveRigs.get(id);
    if (!rig) return;
    drawValveDial(rig.dialCtx, value, matched);
    rig.dialTex.needsUpdate = true;
    rig.ledMat.emissive.setHex(matched ? 0x52eb94 : 0xe6a84c);
    rig.targetAngle += Math.PI * 0.5;
  };

  // Upgraded Armored Safe Cabinet housing the glowing «Приводной ключ-редуктор МП-13»
  const safeGroup = new THREE.Group();
  safeGroup.position.set(map.puzzleGear.x, 0, map.puzzleGear.z);
  const safeBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 2.58, 1.16)), mats.steelDark);
  safeBack.position.set(0, 1.29, -0.34);
  safeGroup.add(safeBack);
  const safeFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.98, 0.16, 1.28)), craneYellowMat);
  safeFrameTop.position.set(0, 2.56, -0.30);
  safeGroup.add(safeFrameTop);
  const safePlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.92, 0.94)), mats.steelRusted);
  safePlinth.position.set(0, 0.46, 0.05);
  safeGroup.add(safePlinth);
  const puzzleSafeLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1210,
      emissive: new THREE.Color(0xe63628),
      emissiveIntensity: 3.2,
      roughness: 0.25,
    }),
  );
  const safeLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.16, 0.14)), puzzleSafeLedMat);
  safeLed.position.set(0, 2.72, 0.22);
  safeGroup.add(safeLed);

  // Sliding armored front door with riveted locking wheel & sight grille covering the gear key
  const puzzleSafeDoor = new THREE.Group();
  const sDoorSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 1.56, 0.14)), mats.steelRusted);
  sDoorSlab.position.set(0, 1.72, 0.44);
  const sDoorBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.64, 0.22, 0.17)), mats.hazard);
  sDoorBand.position.set(0, 1.16, 0.44);
  const sDoorWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.036, 8, 16)), brassMat);
  sDoorWheel.position.set(0, 1.74, 0.54);
  const sDoorBarH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.04)), brassMat);
  sDoorBarH.position.set(0, 1.74, 0.54);
  puzzleSafeDoor.add(sDoorSlab, sDoorBand, sDoorWheel, sDoorBarH);
  safeGroup.add(puzzleSafeDoor);

  // Glowing Brass/Steel Gear Key inside the safe
  const puzzleGearMesh = new THREE.Group();
  puzzleGearMesh.position.set(0, 1.48, 0.1);
  const gearCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12)), brassMat);
  gearCore.rotation.x = Math.PI / 2;
  const gearGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffcf6e,
      emissive: new THREE.Color(0xffb42e),
      emissiveIntensity: 2.2,
      roughness: 0.26,
      metalness: 0.8,
    }),
  );
  for (let t = 0; t < 8; t++) {
    const ang = (t / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.2, 0.18)), gearGlowMat);
    tooth.position.set(Math.cos(ang) * 0.35, Math.sin(ang) * 0.35, 0);
    tooth.rotation.z = ang;
    puzzleGearMesh.add(tooth);
  }
  const gearShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10)), chromeMat);
  gearShaft.rotation.x = Math.PI / 2;
  animatedLights.push({
    x: map.puzzleGear.x,
    y: 1.48,
    z: map.puzzleGear.z + 0.1,
    color: 0xffb42e,
    distance: 6.5,
    currentIntensity: 5.5,
    currentColor: 0xffb42e,
    kind: 'moon_window',
    baseIntensity: 5.5,
    flickerSpeed: 0,
    flickerSeed: 0,
  });
  puzzleGearMesh.add(gearCore, gearShaft);
  safeGroup.add(puzzleGearMesh);
  root.add(safeGroup);
  addGroundShadow(map.puzzleGear.x, map.puzzleGear.z, 2.3, 1.8);
  addCollider(map.puzzleGear.x, map.puzzleGear.z - 0.15, 0.9, 0.62);

  // Heavy Gate Drive Mechanism beside door_to_lathe (insert MP-13 gear key to spin open East Wing!)
  const mechGroup = new THREE.Group();
  mechGroup.position.set(map.puzzleMechanism.x, 0, map.puzzleMechanism.z);
  const mechBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 2.6, 2.1)), mats.steelDark);
  mechBody.position.set(0, 1.3, 0);
  mechGroup.add(mechBody);
  const puzzleMechStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1a12,
      emissive: new THREE.Color(0xff9a38),
      emissiveIntensity: 3.0,
      roughness: 0.24,
    }),
  );
  const mechLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.26, 1.35)), puzzleMechStatusMat);
  mechLed.position.set(-0.72, 2.35, 0);
  mechGroup.add(mechLed);

  const puzzleMechGears: THREE.Group[] = [];
  for (let gIdx = 0; gIdx < 2; gIdx++) {
    const cg = new THREE.Group();
    cg.position.set(-0.76, gIdx === 0 ? 1.55 : 0.92, gIdx === 0 ? -0.35 : 0.35);
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 14)), gIdx === 0 ? brassMat : mats.steelRusted);
    disc.rotation.z = Math.PI / 2;
    cg.add(disc);
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.18, 0.12)), gIdx === 0 ? brassMat : chromeMat);
      tooth.position.set(0, Math.sin(a) * 0.44, Math.cos(a) * 0.44);
      tooth.rotation.x = -a;
      cg.add(tooth);
    }
    mechGroup.add(cg);
    puzzleMechGears.push(cg);
  }
  const puzzleMechInsertedGear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12)), gearGlowMat);
  puzzleMechInsertedGear.rotation.z = Math.PI / 2;
  puzzleMechInsertedGear.position.set(-0.84, 1.55, -0.35);
  puzzleMechInsertedGear.visible = false;
  mechGroup.add(puzzleMechInsertedGear);

  root.add(mechGroup);
  addGroundShadow(map.puzzleMechanism.x, map.puzzleMechanism.z, 2.2, 2.8);
  addCollider(map.puzzleMechanism.x, map.puzzleMechanism.z, 0.85, 1.15);

  // Clean wall sign above exit doorway from puzzle_wing -> Токарный цех
  {
    const mechSignTex = createWallSignTexture('ПРИВОД МП-13', 'ВСТАВЬТЕ РЕДУКТОР →', '#ffad42');
    signTextures.push(mechSignTex);
    const mechSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: mechSignTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: mechSignTex,
        emissiveIntensity: 0.12,
      }),
    );
    const mechSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.0)), mechSignMat);
    mechSign.position.set(ex(40.48) * CELL_SIZE, 3.85, 18.0 * CELL_SIZE);
    mechSign.rotation.y = -Math.PI / 2;
    root.add(mechSign);
  }

  // --- Hidden Sector-0 Switch (tucked in SE corner of Узел КИПиА) ---
  const secretSwitchGroup = new THREE.Group();
  secretSwitchGroup.position.set(map.secretSwitch.x, 0, map.secretSwitch.z);
  secretSwitchGroup.rotation.y = map.secretSwitch.rotY;

  const swBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.92, 0.34)), mats.steelDark);
  swBox.position.set(0, 1.42, 0.08);
  secretSwitchGroup.add(swBox);
  const swTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.1, 0.38)), mats.hazard);
  swTrim.position.set(0, 1.88, 0.09);
  secretSwitchGroup.add(swTrim);
  const swConduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.45, 8)), mats.steelRusted);
  swConduit.position.set(-0.22, 0.72, 0.04);
  secretSwitchGroup.add(swConduit);
  const swConduit2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8)), mats.steelRusted);
  swConduit2.position.set(0.22, 2.95, 0.04);
  secretSwitchGroup.add(swConduit2);

  const secretSwitchLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2a12,
      emissive: new THREE.Color(0xd99038),
      emissiveIntensity: 2.3,
      roughness: 0.25,
    }),
  );
  const swLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.09, 0.08)), secretSwitchLedMat);
  swLed.position.set(0, 1.72, 0.25);
  secretSwitchGroup.add(swLed);

  const secretSwitchLever = new THREE.Group();
  secretSwitchLever.position.set(0, 1.38, 0.22);
  const swArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8)), chromeMat);
  swArm.position.set(0, 0.16, 0.12);
  swArm.rotation.x = 0.55;
  const swKnobMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa62a22, roughness: 0.45, metalness: 0.15 }));
  const swKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10)), swKnobMat);
  swKnob.rotation.z = Math.PI / 2;
  swKnob.position.set(0, 0.31, 0.25);
  secretSwitchLever.add(swArm, swKnob);
  secretSwitchLever.rotation.x = -0.35;
  secretSwitchGroup.add(secretSwitchLever);

  const swSignTex = createWallSignTexture('АВАР. СЕК-0', 'ПЛОМБА СОРВАНА', '#d9a452');
  signTextures.push(swSignTex);
  const swSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: swSignTex,
      roughness: 0.65,
      metalness: 0.38,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: swSignTex,
      emissiveIntensity: 0.1,
    }),
  );
  const swSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 0.38)), swSignMat);
  swSign.position.set(0, 2.24, 0.02);
  secretSwitchGroup.add(swSign);
  root.add(secretSwitchGroup);

  // --- СЕКТОР-0 · АРХИВ interior (desk, glowing Disk #0, CRT terminal, containment pods, cabinets) ---
  const secretDiskMesh = new THREE.Group();
  {
    const diskCenter = map.secretDisk;
    const cyanGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b8c9c,
        emissive: new THREE.Color(0x52d4e8),
        emissiveIntensity: 2.1,
        roughness: 0.22,
        metalness: 0.2,
      }),
    );
    const vatGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6ac8d6,
        emissive: new THREE.Color(0x1f6470),
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.36,
        roughness: 0.12,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    );
    const vatLiquidMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4cc4d4,
        emissive: new THREE.Color(0x3baec2),
        emissiveIntensity: 1.55,
        transparent: true,
        opacity: 0.72,
        roughness: 0.18,
      }),
    );

    // Overhead archival plaque inside entrance
    const secSignTex = createWallSignTexture('СЕКТОР-0 · АРХИВ', 'СОВЕРШЕННО СЕКРЕТНО · 1998', '#68b8c9');
    signTextures.push(secSignTex);
    const secSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: secSignTex,
        roughness: 0.5,
        metalness: 0.35,
        emissive: new THREE.Color(0x88dce8),
        emissiveMap: secSignTex,
        emissiveIntensity: 0.18,
      }),
    );
    const secSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 1.0)), secSignMat);
    secSign.position.set(ex(35.5) * CELL_SIZE, 4.1, 23.62 * CELL_SIZE);
    root.add(secSign);

    // Central steel archival desk + glowing CRT terminal
    const deskGroup = new THREE.Group();
    deskGroup.position.set(diskCenter.x, 0, diskCenter.z);
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.14, 1.35)), mats.steelDark);
    deskTop.position.set(0, 0.88, 0);
    deskTop.castShadow = !isSoftwareGl;
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);
    for (const lx of [-1.48, 1.48]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.86, 1.15)), mats.steelRusted);
      leg.position.set(lx, 0.43, 0);
      deskGroup.add(leg);
    }
    const deskApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.78, 0.46, 0.08)), mats.steelRusted);
    deskApron.position.set(0, 0.58, 0.48);
    deskGroup.add(deskApron);

    // CRT Terminal on left side of desk with real Russian Sector-0 terminal screen, hood bezel, keys & coiled cord
    const crtBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.18, 0.62)), mats.steelDark);
    crtBase.position.set(-0.92, 1.04, 0.08);
    const crtBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.54, 0.54)), mats.steelRusted);
    crtBody.position.set(-0.92, 1.38, 0.06);
    // Beveled monitor bezel hood + side ventilation louver slots
    const crtHoodTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.05, 0.12)), mats.steelDark);
    crtHoodTop.position.set(-0.92, 1.625, -0.23);
    const crtHoodBot = crtHoodTop.clone();
    crtHoodBot.position.y = 1.135;
    for (const hs of [-1, 1]) {
      const sideBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.54, 0.12)), mats.steelDark);
      sideBezel.position.set(-0.92 + hs * 0.305, 1.38, -0.23);
      deskGroup.add(sideBezel);
      for (let vl = 0; vl < 4; vl++) {
        const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, 0.02, 0.28)), mats.steelDark);
        louver.position.set(-0.92 + hs * 0.334, 1.24 + vl * 0.08, 0.12);
        deskGroup.add(louver);
      }
    }
    const termTex = createSector0TerminalTexture();
    signTextures.push(termTex);
    const termMat = trackMat(
      new THREE.MeshBasicMaterial({ map: termTex, toneMapped: false }),
    );
    const crtScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 0.38)), termMat);
    crtScreen.position.set(-0.92, 1.39, -0.218);
    crtScreen.rotation.y = Math.PI;
    const crtKey = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.06, 0.24)), mats.steelDark);
    crtKey.position.set(-0.92, 0.98, -0.36);
    // Sculpted keyboard key rows
    const keyRowGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.022, 0.034));
    for (let kr = 0; kr < 3; kr++) {
      for (let kc = 0; kc < 9; kc++) {
        const cap = new THREE.Mesh(keyRowGeo, kc === 8 && kr === 1 ? valveRedMat : mats.steelRusted);
        cap.position.set(-0.92 - 0.22 + kc * 0.054, 1.02, -0.295 - kr * 0.052);
        deskGroup.add(cap);
      }
    }
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 0.99, -0.34),
      new THREE.Vector3(-0.56, 0.96, -0.18),
      new THREE.Vector3(-0.58, 1.02, 0.04),
      new THREE.Vector3(-0.62, 1.18, 0.18),
    ]);
    const crtCord = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cordCurve, 12, 0.012, 6, false)), rubberMat);
    deskGroup.add(crtBase, crtBody, crtHoodTop, crtHoodBot, crtScreen, crtKey, crtCord);

    // Tape stack & dossier folder on right side
    const stackBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.26, 0.46)), mats.woodDark);
    stackBox.position.set(0.95, 1.08, 0.04);
    const stackLabel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.05, 0.3)), mats.hazard);
    stackLabel.position.set(0.95, 1.22, 0.04);
    deskGroup.add(stackBox, stackLabel);

    // Cradle for glowing «Архивный диск №0»
    const cradle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 16)), brassMat);
    cradle.position.set(0, 1.0, -0.04);
    deskGroup.add(cradle);

    // Collectible rotating Disk #0 (seated cleanly above the brass cradle top at y=1.05)
    secretDiskMesh.position.set(0, 1.39, -0.04);
    const diskPlatter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.045, 24)), chromeMat);
    diskPlatter.rotation.x = Math.PI / 2;
    const diskRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.27, 0.022, 8, 24)), cyanGlowMat);
    const diskHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.065, 12)), brassMat);
    diskHub.rotation.x = Math.PI / 2;
    const diskCase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.62, 0.05)), trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b2228,
        emissive: new THREE.Color(0x2fa8bc),
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      }),
    ));
    secretDiskMesh.add(diskPlatter, diskRim, diskHub, diskCase);
    deskGroup.add(secretDiskMesh);

    root.add(deskGroup);
    addGroundShadow(diskCenter.x, diskCenter.z, 3.8, 1.9);
    addCollider(diskCenter.x, diskCenter.z, 1.75, 0.72);

    // Hazard border tape framing the archival desk
    const tapeFloorMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x68b8c9,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    for (const [dx, dz, sx, sz] of [
      [0, -1.85, 5.2, 0.14],
      [0, 1.55, 5.2, 0.14],
      [-2.6, -0.15, 0.14, 3.4],
      [2.6, -0.15, 0.14, 3.4],
    ] as Array<[number, number, number, number]>) {
      const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sx, sz)), tapeFloorMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(diskCenter.x + dx, 0.02, diskCenter.z + dz);
      root.add(strip);
    }

    // Twin «ОБРАЗЕЦ №13» containment pods flanking the desk
    for (const side of [-1, 1]) {
      const px = ex(side < 0 ? 32.8 : 38.2) * CELL_SIZE;
      const pz = 28.8 * CELL_SIZE;
      const pod = new THREE.Group();
      pod.position.set(px, 0, pz);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.28, 0.75, 16)), mats.steelDark);
      base.position.y = 0.375;
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.22, 1.15, 0.62, 16)), mats.steelRusted);
      cap.position.y = 4.2;
      const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 3.15, 18, 1, true)), vatGlassMat);
      glass.position.y = 2.32;
      const liquid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 2.35, 16)), vatLiquidMat);
      liquid.position.y = 1.92;
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 10)), mats.steelDark);
      core.position.y = 2.0;
      core.rotation.z = side * 0.12;
      pod.add(base, cap, glass, liquid, core);
      for (let r = 0; r < 4; r++) {
        const ang = (r / 4) * Math.PI * 2 + 0.4;
        const rib = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.45, 6)), mats.steelRusted);
        rib.position.set(Math.cos(ang) * 1.04, 2.36, Math.sin(ang) * 1.04);
        pod.add(rib);
      }
      const podBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.06, 0.05, 8, 18)), mats.hazard);
      podBand.rotation.x = Math.PI / 2;
      podBand.position.y = 0.76;
      pod.add(podBand);
      root.add(pod);
      addGroundShadow(px, pz, 2.8, 2.8);
      addCollider(px, pz, 1.24, 1.24);
    }

    // Tall archival steel filing cabinets along West & East walls
    for (const side of [-1, 1]) {
      const fx = ex(side < 0 ? 31.68 : 39.32) * CELL_SIZE;
      const rotY = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const fzCell of [25.2, 26.8]) {
        const fz = fzCell * CELL_SIZE;
        const cab = new THREE.Group();
        cab.position.set(fx, 0, fz);
        cab.rotation.y = rotY;
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 2.35, 0.72)), mats.steelDark);
        body.position.y = 1.175;
        cab.add(body);
        for (let dr = 0; dr < 4; dr++) {
          const dy = 0.36 + dr * 0.54;
          const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.46, 0.04)), mats.steelRusted);
          face.position.set(0, dy, 0.37);
          const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.06)), brassMat);
          handle.position.set(0, dy + 0.08, 0.4);
          cab.add(face, handle);
        }
        root.add(cab);
        addCollider(fx, fz, 0.42, 0.68);
      }
    }

    // --- Framed Portrait Photo + Pull-up Bar (турник) + Cast-Iron Dumbbells on South Wall ---
    {
      const southWallZ = 30.5 * CELL_SIZE - 0.08;
      const photoX = diskCenter.x;
      const photoY = 2.68;
      const photoW = 1.56;
      const photoH = 2.08; // exact 3:4 portrait aspect matching 1920x2560

      const photoGroup = new THREE.Group();
      photoGroup.position.set(photoX, photoY, southWallZ);
      photoGroup.rotation.y = Math.PI;

      const photoTexLoader = new THREE.TextureLoader();
      const photoTex = photoTexLoader.load(
        assetUrl('assets/aistudio/uwOzB7nm1brlaBGOJiwJZ8iAb_vAo70plNBk9AMsLJOX6samXzGdzEj2UKm9EhAvfXf4tIFYJiwOhuHtbCdN-92f_88bcd8bd.jpg'),
      );
      photoTex.colorSpace = THREE.SRGBColorSpace;
      photoTex.anisotropy = 8;
      signTextures.push(photoTex);

      // Backing plate & dark walnut/steel beveled frame
      const backPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(photoW + 0.24, photoH + 0.24, 0.06)),
        mats.woodDark,
      );
      backPlate.position.z = 0.02;
      const matBoard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(photoW + 0.09, photoH + 0.09, 0.03)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xcabfaa,
            map: mats.notePaper.map,
            roughnessMap: mats.notePaper.roughnessMap,
            roughness: 0.92,
            metalness: 0.0,
          }),
        ),
      );
      matBoard.position.z = 0.045;
      const photoFace = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(photoW, photoH)),
        trackMat(
          new THREE.MeshStandardMaterial({
            map: photoTex,
            roughness: 0.72,
            metalness: 0.02,
            envMapIntensity: 0.12,
          }),
        ),
      );
      photoFace.position.z = 0.064;
      photoGroup.add(backPlate, matBoard, photoFace);

      // Raised outer frame molding rails + brass corner brackets
      const fw = 0.075;
      const fd = 0.085;
      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(photoW + 0.26, fw, fd)), mats.woodDark);
      topRail.position.set(0, photoH * 0.5 + 0.095, 0.048);
      const botRail = topRail.clone();
      botRail.position.y = -(photoH * 0.5 + 0.095);
      const leftRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, photoH + 0.14, fd)), mats.woodDark);
      leftRail.position.set(-(photoW * 0.5 + 0.095), 0, 0.048);
      const rightRail = leftRail.clone();
      rightRail.position.x = photoW * 0.5 + 0.095;
      photoGroup.add(topRail, botRail, leftRail, rightRail);

      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const rivet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.02)), brassMat);
          rivet.position.set(sx * (photoW * 0.5 + 0.095), sy * (photoH * 0.5 + 0.095), 0.094);
          photoGroup.add(rivet);
        }
      }

      // Subtle brass gallery lamp hood above the frame
      const lampBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.055, 0.12)), brassMat);
      lampBar.position.set(0, photoH * 0.5 + 0.24, 0.22);
      const lampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.24)), mats.steelDark);
      lampArm.position.set(0, photoH * 0.5 + 0.24, 0.1);
      photoGroup.add(lampBar, lampArm);

      root.add(photoGroup);
      freezeStaticSubtree(photoGroup);

      // Wall-mounted Soviet steel pull-up bar (турник) right beside the framed photo
      const barGroup = new THREE.Group();
      barGroup.position.set(diskCenter.x + 2.85, 0, southWallZ);
      barGroup.rotation.y = Math.PI;
      const ironMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x383d42,
          map: mats.steelDark.map,
          normalMap: mats.steelDark.normalMap,
          roughnessMap: mats.steelDark.roughnessMap,
          roughness: 0.72,
          metalness: 0.65,
          envMapIntensity: 0.28,
        }),
      );
      const barY = 2.28;
      const barSpan = 1.44;
      const barProj = 0.62;
      for (const sx of [-1, 1]) {
        const bx = sx * 0.44;
        const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.04)), mats.steelDark);
        flange.position.set(bx, barY - 0.12, 0.02);
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, barProj)), ironMat);
        arm.position.set(bx, barY, barProj * 0.5);
        const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.04, 0.66)), ironMat);
        brace.position.set(bx, barY - 0.2, 0.28);
        brace.rotation.x = -0.64;
        barGroup.add(flange, arm, brace);
        for (const boltY of [-0.14, 0.14]) {
          const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 6)), brassMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(bx, barY - 0.12 + boltY, 0.046);
          barGroup.add(bolt);
        }
      }
      const pullBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, barSpan, 14)), ironMat);
      pullBar.rotation.z = Math.PI / 2;
      pullBar.position.set(0, barY, barProj);
      barGroup.add(pullBar);
      for (const gx of [-0.48, 0.48]) {
        const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 12)), rubberMat);
        grip.rotation.z = Math.PI / 2;
        grip.position.set(gx, barY, barProj);
        barGroup.add(grip);
      }
      // Subtle angled bent ends on the pull-up bar
      for (const sx of [-1, 1]) {
        const tip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 12)), ironMat);
        tip.position.set(sx * (barSpan * 0.5 + 0.06), barY - 0.04, barProj);
        tip.rotation.z = sx * 1.05;
        barGroup.add(tip);
      }
      root.add(barGroup);
      freezeStaticSubtree(barGroup);

      // Pair of cast-iron Soviet dumbbells resting flush on the concrete floor under the pull-up bar
      const buildDumbbell = (wx: number, wz: number, rotY: number, heavy: boolean) => {
        const dg = new THREE.Group();
        const rBig = heavy ? 0.135 : 0.112;
        const rMid = heavy ? 0.105 : 0.088;
        const handleLen = heavy ? 0.34 : 0.29;
        const shaft = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.019, 0.019, handleLen + 0.22, 12)),
          chromeMat,
        );
        shaft.rotation.z = Math.PI / 2;
        const knurl = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.024, 0.024, handleLen * 0.56, 12)),
          rubberMat,
        );
        knurl.rotation.z = Math.PI / 2;
        dg.add(shaft, knurl);
        for (const sx of [-1, 1]) {
          const pInner = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(rBig, rBig, 0.042, 8)),
            ironMat,
          );
          pInner.rotation.z = Math.PI / 2;
          pInner.position.x = sx * (handleLen * 0.5 - 0.01);
          const pOuter = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(rMid, rMid, 0.036, 8)),
            ironMat,
          );
          pOuter.rotation.z = Math.PI / 2;
          pOuter.position.x = sx * (handleLen * 0.5 + 0.035);
          const collar = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 10)),
            brassMat,
          );
          collar.rotation.z = Math.PI / 2;
          collar.position.x = sx * (handleLen * 0.5 + 0.07);
          dg.add(pInner, pOuter, collar);
        }
        dg.position.set(wx, rBig * Math.cos(Math.PI / 8), wz);
        dg.rotation.y = rotY;
        root.add(dg);
        groundToY(dg, 0);
        freezeStaticSubtree(dg);
        addGroundShadow(wx, wz, 0.68, 0.42);
      };
      buildDumbbell(diskCenter.x + 2.45, southWallZ - 0.95, 0.42, true);
      buildDumbbell(diskCenter.x + 3.22, southWallZ - 1.18, -0.58, false);
    }

    animatedLights.push({
      x: diskCenter.x,
      y: 1.9,
      z: diskCenter.z,
      color: 0x52d4e8,
      distance: 6.8,
      currentIntensity: 4.0,
      currentColor: 0x52d4e8,
      kind: 'moon_window',
      baseIntensity: 4.0,
      flickerSpeed: 0,
      flickerSeed: 0,
    });
  }

  // =========================================================================
  // --- 9H. NEW SOVIET FACTORY ROOMS (9 authentic rooms across West & East) ---
  // =========================================================================
  {
    const addRoomSign = (x: number, y: number, z: number, rotY: number, title: string, sub: string, color = '#d9b468') => {
      const tex = createWallSignTexture(title, sub, color);
      signTextures.push(tex);
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.55,
          metalness: 0.35,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: tex,
          emissiveIntensity: 0.14,
        }),
      );
      const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.0, 0.96)), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      root.add(mesh);
    };

    const monitorGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e4a36,
        emissive: new THREE.Color(0x52c484),
        emissiveIntensity: 1.4,
        roughness: 0.25,
      }),
    );
    const sovietTileTex = (() => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#3b423f';
      ctx.fillRect(0, 0, 256, 256);
      const grid = 4;
      const step = 256 / grid;
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const x = gx * step;
          const y = gy * step;
          const tint = Math.round((rand() - 0.5) * 18);
          const r = Math.min(255, Math.max(0, 108 + tint));
          const g = Math.min(255, Math.max(0, 122 + tint));
          const b = Math.min(255, Math.max(0, 114 + tint));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
          // Subtle grime along bottom edge of each Soviet glazed tile
          const grad = ctx.createLinearGradient(0, y + 2, 0, y + step - 2);
          grad.addColorStop(0, 'rgba(255,255,255,0.06)');
          grad.addColorStop(0.75, 'rgba(0,0,0,0.02)');
          grad.addColorStop(1, 'rgba(20,26,18,0.28)');
          ctx.fillStyle = grad;
          ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
          if (rand() > 0.72) {
            ctx.fillStyle = 'rgba(72,56,36,0.22)';
            ctx.fillRect(x + 6 + rand() * 30, y + 6 + rand() * 36, 4 + rand() * 12, 10 + rand() * 20);
          }
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      tex.anisotropy = 4;
      signTextures.push(tex);
      return tex;
    })();
    const tileMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: sovietTileTex,
        color: 0xc2cbc6,
        roughness: 0.62,
        metalness: 0.04,
      }),
    );
    const moltenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: moltenSlagTex,
        color: 0xffb36b,
        emissive: new THREE.Color(0xf05a1c),
        emissiveMap: moltenSlagTex,
        emissiveIntensity: 2.9,
        roughness: 0.38,
      }),
    );

    // Shared low-poly helper builders for the 9 side-wing rooms (zero extra lights)
    const addCrateStack = (cx: number, cz: number, count: number, rotY = 0) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      grp.rotation.y = rotY;
      const pallet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.14, 1.35)), mats.woodDark);
      pallet.position.y = 0.07;
      grp.add(pallet);
      const b1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.68, 0.72)), mats.woodPlank);
      b1.position.set(-0.28, 0.48, -0.18);
      grp.add(b1);
      if (count >= 2) {
        const b2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.56, 0.64)), mats.woodDark);
        b2.position.set(0.36, 0.42, 0.2);
        grp.add(b2);
      }
      if (count >= 3) {
        const b3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.52, 0.6)), mats.woodPlank);
        b3.position.set(-0.2, 1.08, -0.12);
        b3.rotation.y = 0.18;
        grp.add(b3);
      }
      root.add(grp);
      addGroundShadow(wx, wz, 1.9, 1.7);
      addCollider(wx, wz, 0.85, 0.75);
    };
    const addCabinet = (cx: number, cz: number, rotY: number, w = 1.4, h = 2.05, d = 0.62, green = false) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      grp.rotation.y = rotY;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), green ? machineGreenMat : mats.steelDark);
      body.position.y = h * 0.5;
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.88, h * 0.88, 0.05)), mats.steelRusted);
      door.position.set(0, h * 0.5, d * 0.5 + 0.02);
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.04)), monitorGlowMat);
      led.position.set(w * 0.25, h * 0.78, d * 0.5 + 0.05);
      grp.add(body, door, led);
      root.add(grp);
      addGroundShadow(wx, wz, w + 0.3, d + 0.3);
      const hx = Math.abs(Math.sin(rotY)) > 0.5 ? d * 0.55 : w * 0.52;
      const hz = Math.abs(Math.sin(rotY)) > 0.5 ? w * 0.52 : d * 0.55;
      addCollider(wx, wz, hx, hz);
    };
    const addDrumCluster = (cx: number, cz: number, offsets: Array<[number, number, boolean]>) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      for (const [ox, oz, useGreen] of offsets) {
        const drum = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.94, 12)),
          useGreen ? machineGreenMat : mats.steelRusted,
        );
        drum.position.set(ox, 0.47, oz);
        const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 12)), mats.hazard);
        band.position.set(ox, 0.56, oz);
        grp.add(drum, band);
      }
      root.add(grp);
      addGroundShadow(wx, wz, 1.8, 1.8);
      addCollider(wx, wz, 0.78, 0.78);
    };
    const addToolCart = (cx: number, cz: number, rotY = 0) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      grp.rotation.y = rotY;
      const trayB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.68)), valveRedMat);
      trayB.position.y = 0.24;
      const trayT = trayB.clone();
      trayT.position.y = 0.84;
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.28, 0.38)), craneYellowMat);
      box.position.set(-0.18, 1.02, 0);
      grp.add(trayB, trayT, box);
      for (const lx of [-0.52, 0.52]) {
        for (const lz of [-0.28, 0.28]) {
          const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.86, 0.06)), mats.steelDark);
          leg.position.set(lx, 0.43, lz);
          grp.add(leg);
        }
      }
      root.add(grp);
      addGroundShadow(wx, wz, 1.4, 0.9);
      addCollider(wx, wz, 0.62, 0.42);
    };
    const addShelvingRack = (cx: number, cz: number, rotY: number, width = 3.2) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const rack = new THREE.Group();
      rack.position.set(wx, 0, wz);
      rack.rotation.y = rotY;
      for (const lx of [-width * 0.46, width * 0.46]) {
        for (const lz of [-0.36, 0.36]) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.85, 0.1)), mats.steelDark);
          post.position.set(lx, 1.425, lz);
          rack.add(post);
        }
      }
      for (let sh = 0; sh < 4; sh++) {
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.07, 0.82)), mats.steelRusted);
        shelf.position.y = 0.48 + sh * 0.72;
        rack.add(shelf);
        for (let b = -1; b <= 1; b++) {
          const bin = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(width * 0.22, 0.32, 0.58)),
            (sh + b) % 2 === 0 ? machineGreenMat : mats.woodDark,
          );
          bin.position.set(b * width * 0.28, 0.68 + sh * 0.72, 0);
          rack.add(bin);
        }
      }
      root.add(rack);
      addGroundShadow(wx, wz, width + 0.3, 1.2);
      const hx = Math.abs(Math.sin(rotY)) > 0.5 ? 0.52 : width * 0.52;
      const hz = Math.abs(Math.sin(rotY)) > 0.5 ? width * 0.52 : 0.52;
      addCollider(wx, wz, hx, hz);
    };
    const addWorkbench = (cx: number, cz: number, rotY: number) => {
      const wx = cx * CELL_SIZE;
      const wz = cz * CELL_SIZE;
      const grp = new THREE.Group();
      grp.position.set(wx, 0, wz);
      grp.rotation.y = rotY;
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 1.05)), mats.woodPlank);
      top.position.y = 0.9;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.84, 0.88)), mats.steelDark);
      base.position.y = 0.42;
      const tbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.32, 0.38)), valveRedMat);
      tbox.position.set(-0.7, 1.12, -0.1);
      const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10)), brassMat);
      can.position.set(0.82, 1.11, 0.12);
      grp.add(top, base, tbox, can);
      root.add(grp);
      addGroundShadow(wx, wz, 3.1, 1.4);
      const hx = Math.abs(Math.sin(rotY)) > 0.5 ? 0.62 : 1.45;
      const hz = Math.abs(Math.sin(rotY)) > 0.5 ? 1.45 : 0.62;
      addCollider(wx, wz, hx, hz);
    };

    // 1. КОМПРЕССОРНАЯ (-12..-3, 11..21): twin horizontal air receivers + manifold + gauges
    addRoomSign(-2.55 * CELL_SIZE, 4.1, 16.5 * CELL_SIZE, -Math.PI / 2, 'КОМПРЕССОРНАЯ', 'ДАВЛЕНИЕ 8 АТМ');
    for (const tz of [13.2, 18.8]) {
      const tx = -9.6 * CELL_SIZE;
      const pz = tz * CELL_SIZE;
      const tg = new THREE.Group();
      tg.position.set(tx, 0, pz);
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 5.8, 16)), machineGreenMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.y = 1.65;
      const capL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 14, 10)), machineGreenMat);
      capL.position.set(-2.9, 1.65, 0);
      const capR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 14, 10)), machineGreenMat);
      capR.position.set(2.9, 1.65, 0);
      const band1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.17, 0.06, 8, 18)), mats.hazard);
      band1.rotation.y = Math.PI / 2;
      band1.position.set(-1.6, 1.65, 0);
      const band2 = band1.clone();
      band2.position.x = 1.6;
      const saddleL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 1.1, 1.9)), mats.steelDark);
      saddleL.position.set(-1.7, 0.55, 0);
      const saddleR = saddleL.clone();
      saddleR.position.x = 1.7;
      const motor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.25, 1.25)), mats.steelRusted);
      motor.position.set(0, 3.05, 0);
      const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.04, 8, 14)), valveRedMat);
      valve.position.set(2.1, 2.85, 0.45);
      const gaugeStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 8)), brassMat);
      gaugeStem.position.set(2.55, 2.75, 0);
      const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14)), chromeMat);
      gauge.rotation.x = Math.PI / 2;
      gauge.position.set(2.55, 3.02, 0.04);
      tg.add(tank, capL, capR, band1, band2, saddleL, saddleR, motor, valve, gaugeStem, gauge);
      root.add(tg);
      addSuspensionRod(tx - 1.2, pz, 3.6, WALL_HEIGHT, 0.12);
      addGroundShadow(tx, pz, 7.6, 2.8);
      addCollider(tx, pz, 3.4, 1.28);
    }
    // Overhead steel header connecting both air receivers
    const compHeader = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.16, (18.8 - 13.2) * CELL_SIZE, 10)),
      mats.steelRusted,
    );
    compHeader.rotation.x = Math.PI / 2;
    compHeader.position.set(-9.6 * CELL_SIZE - 1.2, 4.15, 16.0 * CELL_SIZE);
    root.add(compHeader);
    // Secondary compressor dressing: flush wall cabinet, workbench, oil drums & air-filter rack
    addCabinet(-6.2, 10.60, 0, 1.8, 2.25, 0.68, true);
    addWorkbench(-2.66, 16.5, -Math.PI / 2);
    addDrumCluster(-4.7, 20.9, [[-0.42, -0.25, true], [0.34, -0.2, false], [0.0, 0.4, false]]);
    addShelvingRack(-7.2, 21.36, 0, 3.0);
    addCabinet(-12.38, 16.0, Math.PI / 2, 1.6, 2.15, 0.62, false);
    addWorkbench(-9.2, 21.34, Math.PI);

    // 2. ГАРАЖ И ПОГРУЗКА (-12..-3, 1..8): forklift + corrugated dock doors + safety bollards
    addRoomSign(-2.55 * CELL_SIZE, 4.1, 7.0 * CELL_SIZE, -Math.PI / 2, 'ГАРАЖ И ПОГРУЗКА', 'УЧАСТОК №4');
    const dockDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 4.8, 7.2)), mats.steelRusted);
    dockDoor.position.set(-12.42 * CELL_SIZE, 2.4, 3.2 * CELL_SIZE);
    root.add(dockDoor);
    const dockBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.55, 7.1)), mats.hazard);
    dockBand.position.set(-12.42 * CELL_SIZE, 0.55, 3.2 * CELL_SIZE);
    root.add(dockBand);
    for (const bz of [2.15, 4.25]) {
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 10)), craneYellowMat);
      bollard.position.set(-11.8 * CELL_SIZE, 0.575, bz * CELL_SIZE);
      const bCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.18, 10)), mats.hazard);
      bCap.position.set(-11.8 * CELL_SIZE, 1.05, bz * CELL_SIZE);
      root.add(bollard, bCap);
      addCollider(-11.8 * CELL_SIZE, bz * CELL_SIZE, 0.24, 0.24);
    }
    {
      const fx = -7.8 * CELL_SIZE;
      const fz = 6.4 * CELL_SIZE;
      const fl = new THREE.Group();
      fl.position.set(fx, 0, fz);
      fl.rotation.y = 0.25;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.05, 1.55)), craneYellowMat);
      body.position.set(-0.2, 0.78, 0);
      const cw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.35, 1.58)), mats.steelDark);
      cw.position.set(-1.35, 0.92, 0);
      for (const [wx, wz, r] of [[-1.0, -0.78, 0.34], [-1.0, 0.78, 0.34], [0.8, -0.78, 0.46], [0.8, 0.78, 0.46]]) {
        const wh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.28, 12)), mats.rubber);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, r, wz);
        fl.add(wh);
      }
      for (const pz of [-0.62, 0.62]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.35, 0.1)), mats.steelDark);
        post.position.set(-0.95, 1.95, pz);
        const postF = post.clone();
        postF.position.x = 0.42;
        const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.95, 0.18)), mats.steelDark);
        mast.position.set(1.22, 1.55, pz * 0.75);
        const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.08, 0.16)), mats.steelRusted);
        fork.position.set(1.98, 0.16, pz * 0.65);
        fl.add(post, postF, mast, fork);
      }
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.1, 1.36)), mats.steelDark);
      roof.position.set(-0.26, 2.62, 0);
      fl.add(body, cw, roof);
      root.add(fl);
      addGroundShadow(fx, fz, 4.4, 2.4);
      addCollider(fx, fz, 1.95, 1.05);
    }
    // Secondary garage dressing: pallets with crates, tire stack, jerrycans & rolling tool cart
    addCrateStack(-10.8, 0.92, 3, 0.05);
    addCrateStack(-3.2, 0.92, 2, -0.06);
    addToolCart(-2.95, 7.6, -0.25);
    addShelvingRack(-2.64, 2.4, -Math.PI / 2, 2.8);
    {
      const tx = -11.9 * CELL_SIZE;
      const tz = 7.75 * CELL_SIZE;
      for (let t = 0; t < 3; t++) {
        const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.19, 8, 16)), mats.rubber);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(tx, 0.19 + t * 0.34, tz);
        root.add(tire);
      }
      addGroundShadow(tx, tz, 1.4, 1.4);
      addCollider(tx, tz, 0.66, 0.66);
      // Pair of metal fuel jerrycans flush against north wall (z = 0.5)
      for (const [jx, mat] of [[-8.5, valveRedMat], [-8.28, machineGreenMat]] as Array<[number, THREE.Material]>) {
        const can = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.56, 0.18)), mat);
        can.position.set(jx * CELL_SIZE, 0.28, 0.62 * CELL_SIZE);
        can.rotation.y = jx < -8.4 ? 0.16 : -0.18;
        root.add(can);
      }
    }

    // 3. ЛАБОРАТОРИЯ ОТК (-8..6, -8..-2): metrology benches + oscilloscope rack
    addRoomSign(-1.0 * CELL_SIZE, 4.0, -8.45 * CELL_SIZE, 0, 'ЛАБОРАТОРИЯ ОТК', 'ПОВЕРКА И КОНТРОЛЬ', '#7ec4b0');
    for (const bx of [-5.2, 2.2]) {
      const wx = bx * CELL_SIZE;
      const wz = -6.8 * CELL_SIZE;
      const bench = new THREE.Group();
      bench.position.set(wx, 0, wz);
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.14, 1.4)), tileMat);
      top.position.y = 0.92;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.86, 1.15)), mats.steelDark);
      base.position.y = 0.43;
      const osc = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.68, 0.62)), machineGreenMat);
      osc.position.set(-1.1, 1.32, 0.1);
      const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.54, 0.36)), monitorGlowMat);
      scr.position.set(-1.1, 1.34, 0.42);
      const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.62, 10)), brassMat);
      stand.position.set(0.95, 1.28, 0);
      bench.add(top, base, osc, scr, stand);
      root.add(bench);
      addGroundShadow(wx, wz, 4.6, 1.8);
      addCollider(wx, wz, 2.15, 0.78);
    }
    // Secondary OTK dressing: calibration rack, filing cabinets, corner desk + stool, crates (all wall-flush!)
    addShelvingRack(-1.6, -8.36, 0, 3.4);
    addCabinet(5.4, -8.40, 0, 1.65, 2.0, 0.62, false);
    addCabinet(6.38, -5.0, -Math.PI / 2, 1.65, 2.05, 0.62, true);
    addWorkbench(5.2, -1.66, Math.PI);
    addCrateStack(-2.5, -1.92, 2, 0.08);
    {
      const cx = -7.8 * CELL_SIZE;
      const cz = -7.9 * CELL_SIZE;
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 12)), mats.steelDark);
      ped.position.set(cx, 0.575, cz);
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.48, 0.52)), chromeMat);
      head.position.set(cx, 1.38, cz);
      root.add(ped, head);
      addGroundShadow(cx, cz, 1.1, 1.1);
      addCollider(cx, cz, 0.48, 0.48);
    }

    // 4. РАЗДЕВАЛКА И ДУШЕВАЯ (11..22, -8..-2; walls W=10.5=42m, E=22.5=90m, N=-8.5=-34m, S=-1.5=-6m)
    addRoomSign(16.5 * CELL_SIZE, 4.0, -8.45 * CELL_SIZE, 0, 'РАЗДЕВАЛКА · ДУШЕВАЯ', 'СМЕНА №1–3', '#889db8');
    {
      // Reuse full PBR lockerDoor/lockerBody materials (zero extra texture uploads & crisp normals/roughness!)
      const lockerSteelMat = mats.lockerDoor;
      const lockerBodyMat = mats.lockerBody;
      const mirrorGlassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x7a8a8e,
          emissive: 0x162226,
          emissiveIntensity: 0.32,
          roughness: 0.08,
          metalness: 0.92,
        }),
      );
      const sinkEnamelMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xadb8b5,
          roughness: 0.32,
          metalness: 0.25,
        }),
      );
      const hardhatMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.38, metalness: 0.08 }),
      );
      const towelHangMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x7b898c, roughness: 0.92, metalness: 0.0 }),
      );
      const overallMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.9, metalness: 0.0 }),
      );
      const lockerDoorFrontGeo = trackGeo(new THREE.BoxGeometry(0.66, 1.88, 0.045));
      const lockerVentGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.055, 0.06));
      const lockerHandleGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.16, 0.05));
      const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.44, 0.44));
      const benchSlatGeo = trackGeo(new THREE.BoxGeometry(1, 0.055, 0.16));
      const rubberRunnerMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x1c1f21, roughness: 0.88, metalness: 0.05 }),
      );

      // Helper: build a slatted Soviet wooden changing bench with steel legs & optional overhead coat rail
      const addChangingBench = (cx: number, cz: number, lenX: number, withCoatRack = false) => {
        const bg = new THREE.Group();
        bg.position.set(cx, 0, cz);
        for (const dz of [-0.17, 0, 0.17]) {
          const slat = new THREE.Mesh(benchSlatGeo, mats.woodPlank);
          slat.scale.x = lenX;
          slat.position.set(0, 0.46, dz);
          bg.add(slat);
        }
        const legCount = Math.max(2, Math.round(lenX / 1.8) + 1);
        for (let i = 0; i < legCount; i++) {
          const lx = -lenX * 0.5 + 0.25 + (i / (legCount - 1)) * (lenX - 0.5);
          const leg = new THREE.Mesh(benchLegGeo, mats.steelDark);
          leg.position.set(lx, 0.22, 0);
          bg.add(leg);
        }
        if (withCoatRack) {
          for (const px of [-lenX * 0.42, 0, lenX * 0.42]) {
            const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.48, 0.06)), mats.steelDark);
            post.position.set(px, 1.18, 0);
            bg.add(post);
          }
          const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenX * 0.92, 0.07, 0.14)), mats.steelRusted);
          rail.position.set(0, 1.88, 0);
          bg.add(rail);
          const topShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenX * 0.92, 0.045, 0.34)), mats.woodDark);
          topShelf.position.set(0, 1.94, 0);
          bg.add(topShelf);
          // Hanging towels / work overalls + yellow worker hardhat resting on bench
          const jacket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.82, 0.14)), overallMat);
          jacket.position.set(-lenX * 0.2, 1.42, 0.09);
          jacket.rotation.z = 0.06;
          bg.add(jacket);
          const towel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.62, 0.06)), towelHangMat);
          towel.position.set(lenX * 0.24, 1.54, -0.09);
          towel.rotation.z = -0.04;
          bg.add(towel);
          const helm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), hardhatMat);
          helm.position.set(lenX * 0.12, 0.5, 0.04);
          bg.add(helm);
        }
        root.add(bg);
        addGroundShadow(cx, cz, lenX + 0.3, 0.95);
        addCollider(cx, cz, lenX * 0.5, 0.32);
      };

      // Helper: build a double-sided (or single-sided) bank of authentic Soviet steel worker lockers
      const addLockerBank = (cx: number, cz: number, count: number, doubleSided: boolean, rotY = 0, ajarIdx = -1) => {
        const pitch = 0.72;
        const len = count * pitch;
        const depth = doubleSided ? 1.06 : 0.54;
        const grp = new THREE.Group();
        grp.position.set(cx, 0, cz);
        grp.rotation.y = rotY;

        // Concrete plinth base + dark steel sloped dust cap
        const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 0.1, 0.12, depth + 0.06)), mats.wallConcrete);
        plinth.position.set(0, 0.06, 0);
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 1.98, depth)), lockerBodyMat);
        body.position.set(0, 1.11, 0);
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 0.08, 0.08, depth + 0.06)), mats.steelDark);
        cap.position.set(0, 2.14, 0);
        grp.add(plinth, body, cap);

        const sides = doubleSided ? [-1, 1] : [1];
        for (const side of sides) {
          for (let i = 0; i < count; i++) {
            const lx = -len * 0.5 + (i + 0.5) * pitch;
            const doorPivot = new THREE.Group();
            doorPivot.position.set(lx - 0.33, 1.1, side * (depth * 0.5 + 0.02));
            const door = new THREE.Mesh(lockerDoorFrontGeo, lockerSteelMat);
            door.position.set(0.33, 0, 0);
            doorPivot.add(door);
            for (const vy of [0.72, -0.74]) {
              const vent = new THREE.Mesh(lockerVentGeo, mats.steelDark);
              vent.position.set(0.33, vy, side * 0.015);
              doorPivot.add(vent);
            }
            const handle = new THREE.Mesh(lockerHandleGeo, chromeMat);
            handle.position.set(0.58, 0.04, side * 0.022);
            doorPivot.add(handle);
            if (side === 1 && i === ajarIdx) {
              doorPivot.rotation.y = 0.58;
            } else if (side === -1 && i === ajarIdx - 2) {
              doorPivot.rotation.y = -0.35;
            }
            grp.add(doorPivot);
          }
        }
        root.add(grp);
        addGroundShadow(cx, cz, (rotY ? depth : len) + 0.4, (rotY ? len : depth) + 0.4);
        const hx = Math.abs(Math.sin(rotY)) > 0.5 ? depth * 0.5 + 0.05 : len * 0.5 + 0.05;
        const hz = Math.abs(Math.sin(rotY)) > 0.5 ? len * 0.5 + 0.05 : depth * 0.5 + 0.05;
        addCollider(cx, cz, hx, hz);
      };

      // --- WEST CHANGING BAYS (fills the vast empty space visible straight from X 57, Z -13.1!) ---
      // Bay A: North-west double-sided locker bank + flanking benches
      addLockerBank(49.5, -28.4, 9, true, 0, 4);
      addChangingBench(49.5, -26.85, 5.8, false);
      addChangingBench(49.5, -29.95, 5.8, false);

      // Bay B: Central-north double-sided locker bank + flanking benches
      addLockerBank(61.5, -28.4, 10, true, 0, 2);
      addChangingBench(61.5, -26.85, 6.4, false);
      addChangingBench(61.5, -29.95, 6.4, false);

      // Bay C: Mid-west aisle bank (separates west lockers from south entry foyer)
      addLockerBank(48.2, -16.8, 8, true, 0, 6);
      addChangingBench(48.2, -15.25, 5.0, false);
      addChangingBench(48.2, -18.35, 5.0, false);

      // Bay D: Flush locker row against South-West wall (west of door x=54)
      addLockerBank(47.8, -6.7, 9, false, Math.PI, 3);
      addChangingBench(47.8, -8.35, 5.4, false);

      // Bay E: Flush locker row against South-East wall (east of door x=62, clear of bat_locker at x=76, z=-12!)
      addLockerBank(70.5, -6.7, 10, false, Math.PI, 7);
      addChangingBench(70.5, -8.35, 6.0, false);

      // --- CENTRAL CHANGING ISLANDS (with overhead coat racks & hanging overalls, wide clear promenade!) ---
      // Leaves z = -20..-15.5 (including test point x=68, z=-18) AND x=76, z=-12 (bat_locker) 100% open!
      addChangingBench(62.2, -22.2, 6.2, true);
      addChangingBench(68.2, -12.6, 4.6, true);
      // West-wall vertical coat-hook bench bay
      addLockerBank(42.75, -23.0, 5, false, Math.PI / 2, 1);

      // Anti-slip rubber walkway runners down the main changing aisles
      const addRunner = (x: number, z: number, sx: number, sz: number) => {
        const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sx, sz)), rubberRunnerMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.014, z);
        m.receiveShadow = true;
        root.add(m);
      };
      addRunner(58.0, -18.0, 2.2, 18.0);
      addRunner(66.5, -25.4, 24.0, 1.5);
      addRunner(66.5, -10.8, 22.0, 1.4);

      // --- COMMUNAL WASHBASIN TROUGH & GRIMY MIRRORS (North wall, x = 70.5..80.5, z = -33.2) ---
      {
        const wx = 75.5;
        const wz = -33.25;
        const wLen = 9.2;
        const backSplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wLen + 0.2, 1.85, 0.14)), mats.wallTeal);
        backSplash.position.set(wx, 1.38, -33.86);
        const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wLen, 0.34, 0.72)), sinkEnamelMat);
        trough.position.set(wx, 0.86, wz);
        const troughRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wLen + 0.06, 0.06, 0.78)), mats.steelDark);
        troughRim.position.set(wx, 1.03, wz);
        const drainPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8)), mats.steelRusted);
        drainPipe.position.set(wx, 0.36, wz);
        root.add(backSplash, trough, troughRim, drainPipe);
        for (const lx of [-4.0, -1.4, 1.4, 4.0]) {
          const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.56)), mats.steelDark);
          leg.position.set(wx + lx, 0.36, wz);
          root.add(leg);
        }
        // 6 chrome gooseneck faucets + soap bars + framed grimy wall mirrors
        for (let f = 0; f < 6; f++) {
          const fx = wx - 3.6 + f * 1.44;
          const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6)), chromeMat);
          stem.position.set(fx, 1.15, -33.58);
          const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6)), chromeMat);
          spout.rotation.x = Math.PI / 2;
          spout.position.set(fx, 1.24, -33.46);
          const valve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 6)), f % 2 === 0 ? valveRedMat : mats.pipeCool);
          valve.position.set(fx + 0.08, 1.12, -33.56);
          root.add(stem, spout, valve);
          if (f < 5) {
            const mFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.88, 0.04)), mats.steelDark);
            mFrame.position.set(fx + 0.72, 1.78, -33.76);
            const mGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.76)), mirrorGlassMat);
            mGlass.position.set(fx + 0.72, 1.78, -33.735);
            root.add(mFrame, mGlass);
          }
        }
        const sinkPuddle = new THREE.Mesh(puddleGeo, mats.puddleDecal);
        sinkPuddle.rotation.x = -Math.PI / 2;
        sinkPuddle.position.set(wx + 0.4, 0.015, wz + 0.75);
        sinkPuddle.scale.set(2.4, 1.2, 1);
        sinkPuddle.receiveShadow = false;
        root.add(sinkPuddle);
        addRoomSign(wx, 2.75, -33.86, 0, 'УМЫВАЛЬНИК', 'САНИТАРНЫЙ УЗЕЛ', '#7ec4b0');
        addGroundShadow(wx, wz, wLen + 0.5, 1.1);
        addCollider(wx, wz, wLen * 0.5, 0.46);
      }

      // --- SHOWER VESTIBULE PRIVACY SCREEN & DRYING BENCH (x = 82.8, z = -33.8..-25.2) ---
      {
        const div = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.15, 7.6)), mats.wallTeal);
        div.position.set(82.4, 1.075, -30.0);
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 7.7)), mats.steelDark);
        cap.position.set(82.4, 2.18, -30.0);
        const postS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 2.38, 0.26)), mats.steelDark);
        postS.position.set(82.4, 1.19, -26.2);
        root.add(div, cap, postS);
        addGroundShadow(82.4, -30.0, 0.6, 8.0);
        addCollider(82.4, -30.0, 0.22, 3.85);
        // Drying bench tucked inside the vestibule facing the shower stalls
        const dryBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.08, 4.6)), mats.woodPlank);
        dryBench.position.set(84.4, 0.46, -29.8);
        root.add(dryBench);
        for (const dz of [-1.8, 0, 1.8]) {
          const dl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.44, 0.1)), mats.steelDark);
          dl.position.set(84.4, 0.22, -29.8 + dz);
          root.add(dl);
        }
        addCollider(84.4, -29.8, 0.34, 2.3);
      }

      // --- JANITOR CORNER, LAUNDRY CART & OVERHEAD STEAM PIPING ---
      // Wire mesh laundry cart tucked near SE corner (clear of East exit z=-22..-14 & bat_locker x=76, z=-12)
      {
        const lx = 86.4;
        const lz = -9.6;
        const cart = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.72, 0.92)), mats.steelRusted);
        cart.position.set(lx, 0.56, lz);
        const linen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.26, 0.78)), towelHangMat);
        linen.position.set(lx, 0.94, lz);
        root.add(cart, linen);
        for (const [dx, dz] of [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]]) {
          const wh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8)), rubberRunnerMat);
          wh.rotation.x = Math.PI / 2;
          wh.position.set(lx + dx, 0.11, lz + dz);
          root.add(wh);
        }
        addGroundShadow(lx, lz, 1.8, 1.2);
        addCollider(lx, lz, 0.8, 0.52);
      }
      // Trash bins beside locker aisles
      for (const [tx, tz] of [[54.4, -28.4], [69.2, -32.8], [80.8, -32.8], [76.2, -7.2]] as const) {
        const bin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.68, 10)), mats.steelDark);
        bin.position.set(tx, 0.34, tz);
        const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.025, 6, 12)), chromeMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(tx, 0.68, tz);
        root.add(bin, rim);
        addCollider(tx, tz, 0.28, 0.28);
      }
      // Overhead hot/cold main feed pipes spanning from West wall across the room into the NE showers
      for (const [py, pMat] of [[3.95, mats.pipeWarm], [4.25, mats.pipeCool]] as Array<[number, THREE.Material]>) {
        const mainPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 47.4, 8)), pMat);
        mainPipe.rotation.z = Math.PI / 2;
        mainPipe.position.set(66.0, py, -31.8);
        root.add(mainPipe);
      }
      // Notice board & fire extinguisher on North wall near entry axis
      const boardTex = createWallSignTexture('ГРАФИК СМЕН', '#d8a64b', 'СМЕНА 1: 07:00 · 2: 15:00 · 3: 23:00', 'none');
      signTextures.push(boardTex);
      const board = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.8, 1.15)),
        trackMat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.7 })),
      );
      board.position.set(55.5, 2.05, -33.85);
      root.add(board);
      const extBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 10)), valveRedMat);
      extBody.position.set(63.4, 1.25, -33.65);
      const extTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.12)), mats.steelDark);
      extTop.position.set(63.4, 1.61, -33.65);
      root.add(extBody, extTop);
      // Warm overhead tube bounce strips along the new locker aisles (emissive + floor pool, ZERO extra PointLights!)
      const tubeGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.08, 0.24));
      const tubeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xdbe0d4,
          emissive: 0xffe4b0,
          emissiveIntensity: 1.65,
          roughness: 0.3,
        }),
      );
      for (const [lx, lz] of [[50.0, -23.0], [61.5, -23.0], [75.5, -32.2], [50.0, -11.5], [70.5, -11.5]] as const) {
        const fix = new THREE.Mesh(tubeGeo, tubeMat);
        fix.position.set(lx, 4.45, lz);
        root.add(fix);
      }
    }
    // Detailed 4-stall Soviet tiled shower bay anchored flush in North-East corner (z = -33.90..-25.58, 3.58m north of corridor!)
    {
      const wallE = 22.5 * CELL_SIZE; // 90.0
      const stallCount = 4;
      const stallPitch = 2.08;
      const stallLen = stallCount * stallPitch; // 8.32
      const stallDepth = 1.92;
      const zNorth = -33.9;
      const zSouth = zNorth + stallLen; // -25.58 (3.58m north of corridor edge -22.0!)
      const stallCenterZ = (zNorth + zSouth) * 0.5;
      const frontX = wallE - stallDepth; // 88.08
      const backX = wallE - 0.06;

      // Crisp wet glazed sea-green Soviet shower tile texture with wainscot band & water grime
      const showerTileTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#252c29';
        ctx.fillRect(0, 0, 256, 256);
        const grid = 8;
        const step = 256 / grid;
        let seed = 4109;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let gy = 0; gy < grid; gy++) {
          for (let gx = 0; gx < grid; gx++) {
            const x = gx * step;
            const y = gy * step;
            const isBorder = gy === 2;
            const isLower = gy >= 5;
            const tint = Math.round((rand() - 0.5) * 16);
            const r = isBorder ? 48 + tint : isLower ? 76 + tint : 98 + tint;
            const g = isBorder ? 76 + tint : isLower ? 98 + tint : 118 + tint;
            const b = isBorder ? 70 + tint : isLower ? 90 + tint : 109 + tint;
            ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, r))},${Math.max(0, Math.min(255, g))},${Math.max(0, Math.min(255, b))})`;
            ctx.fillRect(x + 1.5, y + 1.5, step - 3, step - 3);
            const grad = ctx.createLinearGradient(0, y + 1.5, 0, y + step - 1.5);
            grad.addColorStop(0, 'rgba(255,255,255,0.09)');
            grad.addColorStop(0.7, 'rgba(0,0,0,0.02)');
            grad.addColorStop(1, 'rgba(18,24,20,0.34)');
            ctx.fillStyle = grad;
            ctx.fillRect(x + 1.5, y + 1.5, step - 3, step - 3);
            if (rand() > 0.74) {
              ctx.fillStyle = 'rgba(78,52,32,0.24)';
              ctx.fillRect(x + 4 + rand() * 14, y + 3, 2 + rand() * 5, 10 + rand() * 18);
            }
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.anisotropy = 4;
        signTextures.push(tex);
        return tex;
      })();

      // Dark wet mosaic floor pan texture
      const showerFloorTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#1f2523';
        ctx.fillRect(0, 0, 256, 256);
        const grid = 12;
        const step = 256 / grid;
        let seed = 7331;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let gy = 0; gy < grid; gy++) {
          for (let gx = 0; gx < grid; gx++) {
            const v = Math.round(62 + (rand() - 0.5) * 28);
            const gShift = rand() > 0.5 ? 6 : 2;
            ctx.fillStyle = `rgb(${v},${v + gShift},${v + 2})`;
            ctx.fillRect(gx * step + 1.2, gy * step + 1.2, step - 2.4, step - 2.4);
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 4);
        tex.anisotropy = 4;
        signTextures.push(tex);
        return tex;
      })();

      // Dirty frosted Soviet PVC shower curtain texture with vertical pleats & mildew bottom hem
      const showerCurtainTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d')!;
        const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
        vGrad.addColorStop(0, '#c2bda6');
        vGrad.addColorStop(0.55, '#ada891');
        vGrad.addColorStop(0.84, '#7d7a64');
        vGrad.addColorStop(1, '#4f4c3c');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 16; i++) {
          const x = (i / 16) * 256;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,245,0.08)' : 'rgba(28,26,20,0.14)';
          ctx.fillRect(x, 0, 8, 256);
        }
        // Subtle water-line grime & rust specks
        let seed = 8219;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let i = 0; i < 42; i++) {
          ctx.fillStyle = `rgba(62,48,32,${0.08 + rand() * 0.16})`;
          ctx.fillRect(rand() * 250, 150 + rand() * 102, 2 + rand() * 10, 4 + rand() * 18);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        signTextures.push(tex);
        return tex;
      })();

      // Tiny brushed enamel texture for cold-water valve handles & ceramic soap dishes
      const enamelGrainTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#cfcfcf';
        ctx.fillRect(0, 0, 64, 64);
        let seed = 9923;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let i = 0; i < 120; i++) {
          const a = rand() > 0.5 ? 0.08 : 0.06;
          ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(20,24,26,${a})`;
          ctx.fillRect(rand() * 64, rand() * 64, 3 + rand() * 12, 1 + rand() * 2);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        signTextures.push(tex);
        return tex;
      })();

      const showerTileMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: showerTileTex,
          color: 0xc8d2cd,
          roughness: 0.36,
          metalness: 0.08,
        }),
      );
      const showerFloorMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: showerFloorTex,
          color: 0xaab4b0,
          roughness: 0.28,
          metalness: 0.14,
        }),
      );
      const showerCurtainMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: showerCurtainTex,
          color: 0xd9d4c2,
          roughness: 0.54,
          metalness: 0.02,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        }),
      );
      const valveBlueMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: enamelGrainTex,
          color: 0x316fa0,
          roughness: 0.42,
          metalness: 0.25,
        }),
      );
      const soapCeramicMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: enamelGrainTex,
          color: 0xbec5be,
          roughness: 0.34,
          metalness: 0.06,
        }),
      );
      const soapBarMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: enamelGrainTex,
          color: 0xc9b898,
          roughness: 0.68,
          metalness: 0.0,
        }),
      );
      const towelMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: corpseFabricTex,
          color: 0x7e8a88,
          roughness: 0.92,
          metalness: 0.0,
        }),
      );
      const showerSprayMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: showerFloorTex,
          color: 0x262928,
          roughness: 0.55,
          metalness: 0.72,
        }),
      );

      const makeStallPlaqueMat = (num: string) => {
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 64;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#1f4160';
        ctx.fillRect(0, 0, 96, 64);
        ctx.strokeStyle = '#d8e0e6';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, 88, 56);
        ctx.fillStyle = '#e7edf2';
        ctx.font = 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(num, 48, 34);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        signTextures.push(tex);
        return trackMat(
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.38,
            metalness: 0.18,
          }),
        );
      };

      // Pleated shower curtain geometry factory (subtle natural hanging wave folds)
      const makePleatedCurtainGeo = (width: number, height: number, pleats: number, depth = 0.048) => {
        const geo = trackGeo(new THREE.PlaneGeometry(width, height, 14, 1));
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const u = pos.getX(i) / width + 0.5;
          pos.setZ(i, Math.sin(u * Math.PI * pleats * 2) * depth);
        }
        geo.computeVertexNormals();
        return geo;
      };

      // Tiled back wall + recessed dark mosaic shower pan + outer concrete curb lip with wet steel trim
      const backTile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.75, stallLen + 0.14)), showerTileMat);
      backTile.position.set(backX, 1.375, stallCenterZ);
      const backCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.08, stallLen + 0.22)), mats.steelDark);
      backCap.position.set(backX, 2.76, stallCenterZ);
      const dadoTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, stallLen + 0.04)), mats.steelDark);
      dadoTrim.position.set(wallE - 0.13, 1.88, stallCenterZ);
      const showerPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stallDepth - 0.14, 0.08, stallLen)), showerFloorMat);
      showerPan.position.set(wallE - (stallDepth - 0.14) * 0.5, 0.04, stallCenterZ);
      const curbLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, stallLen + 0.14)), mats.wallConcrete);
      curbLip.position.set(frontX + 0.08, 0.06, stallCenterZ);
      const curbCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.025, stallLen + 0.16)), mats.steelDark);
      curbCap.position.set(frontX + 0.08, 0.125, stallCenterZ);
      // Continuous overhead transom fascia beam & chrome curtain rod
      const headerBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.28, stallLen + 0.16)), mats.steelDark);
      headerBeam.position.set(frontX, 2.52, stallCenterZ);
      const curtainRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, stallLen - 0.06, 10)), chromeMat);
      curtainRod.rotation.x = Math.PI / 2;
      curtainRod.position.set(frontX + 0.06, 2.26, stallCenterZ);
      root.add(backTile, backCap, dadoTrim, showerPan, curbLip, curbCap, headerBeam, curtainRod);

      // Enamel bay header sign mounted on a solid steel fascia backing above the transom beam
      const signBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.02, 4.12)), mats.steelDark);
      signBack.position.set(frontX - 0.02, 3.16, stallCenterZ);
      root.add(signBack);
      addRoomSign(frontX - 0.065, 3.16, stallCenterZ, -Math.PI / 2, 'ДУШЕВАЯ', 'ГОРЯЧАЯ · ХОЛОДНАЯ', '#7ec4b0');

      // Continuous horizontal hot & cold supply manifold pipes + main shutoff valves at south end
      for (const [py, vMat] of [[1.14, valveRedMat], [1.38, valveBlueMat]] as Array<[number, THREE.Material]>) {
        const hPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, stallLen - 0.25, 8)), chromeMat);
        hPipe.rotation.x = Math.PI / 2;
        hPipe.position.set(wallE - 0.16, py, stallCenterZ);
        root.add(hPipe);
        // Main wheel shutoff valve near south edge of pipe run
        const shutoff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.016, 6, 12)), vMat);
        shutoff.rotation.y = Math.PI / 2;
        shutoff.position.set(wallE - 0.24, py, zSouth - 0.18);
        root.add(shutoff);
      }

      // 5 framed glazed-tile divider walls with steel posts, floor anchor flanges & pipe brackets
      for (let i = 0; i <= stallCount; i++) {
        const divZ = zNorth + i * stallPitch;
        const divX = wallE - stallDepth * 0.5;
        const div = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stallDepth, 2.38, 0.14)), showerTileMat);
        div.position.set(divX, 1.19, divZ);
        const topTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stallDepth + 0.04, 0.06, 0.18)), mats.steelDark);
        topTrim.position.set(divX, 2.4, divZ);
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 2.66, 0.18)), mats.steelDark);
        post.position.set(frontX, 1.33, divZ);
        const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.04, 0.28)), mats.steelRusted);
        flange.position.set(frontX, 0.02, divZ);
        const pipeClamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.36, 0.06)), brassMat);
        pipeClamp.position.set(wallE - 0.16, 1.26, divZ + (i === stallCount ? -0.14 : 0.14));
        root.add(div, topTrim, post, flange, pipeClamp);
        addGroundShadow(divX, divZ, stallDepth + 0.16, 0.38);
        addCollider(divX, divZ, stallDepth * 0.5, 0.1);
      }

      // Reusable fixture geometries
      const drainRingGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.018, 12));
      const drainBarGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.012, 0.016));
      const duckSlatGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.028, 1.18));
      const duckRailGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.024, 0.06));
      const curtainRingGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.007, 6, 10));
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.08, 0.12, 0),
        new THREE.Vector3(-0.28, 0.16, 0),
        new THREE.Vector3(-0.42, 0.04, 0),
      ]);
      const gooseneckGeo = trackGeo(new THREE.TubeGeometry(armCurve, 8, 0.022, 7, false));

      // Per-stall curtains, plumbing, mixers, soap niches, duckboards, drains, plaques & drips
      const curtainSpecs: Array<{ width: number; offsetZ: number; pleats: number; skewZ?: number }> = [
        { width: 0.92, offsetZ: -0.46, pleats: 4 },          // Stall 01: half-open
        { width: 1.84, offsetZ: 0.0, pleats: 7 },            // Stall 02: pulled shut (eerie!)
        { width: 0.52, offsetZ: -0.68, pleats: 3 },          // Stall 03: mostly open
        { width: 0.72, offsetZ: 0.58, pleats: 4, skewZ: 0.07 }, // Stall 04: torn/bunched askew
      ];

      for (let i = 0; i < stallCount; i++) {
        const cz = zNorth + (i + 0.5) * stallPitch;
        const sx = wallE - 0.17;
        const stallGrp = new THREE.Group();

        // Enamel stall number plaque above front transom bar
        const plaque = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.03, 0.2, 0.3)),
          makeStallPlaqueMat(`0${i + 1}`),
        );
        plaque.position.set(frontX - 0.07, 2.52, cz);
        stallGrp.add(plaque);

        // Vertical chrome riser pipe, mounting flange & bent gooseneck showerhead
        const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.96, 8)), chromeMat);
        riser.position.set(sx, 1.72, cz);
        const wallCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 10)), chromeMat);
        wallCollar.rotation.z = Math.PI / 2;
        wallCollar.position.set(wallE - 0.12, 2.16, cz);
        const gooseneck = new THREE.Mesh(gooseneckGeo, chromeMat);
        gooseneck.position.set(sx, 2.16, cz);
        const headBell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.115, 0.13, 12)), brassMat);
        headBell.position.set(sx - 0.42, 2.14, cz);
        const headDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.014, 12)), showerSprayMat);
        headDisc.position.set(sx - 0.42, 2.075, cz);
        stallGrp.add(riser, wallCollar, gooseneck, headBell, headDisc);

        // Classic Soviet two-valve wall mixer (red hot / blue cold cross handles + diverter)
        const mixerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.12, 0.34)), brassMat);
        mixerBody.position.set(sx - 0.04, 1.26, cz);
        stallGrp.add(mixerBody);
        for (const [dz, vMat] of [[-0.12, valveRedMat], [0.12, valveBlueMat]] as Array<[number, THREE.Material]>) {
          const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8)), chromeMat);
          stem.rotation.z = Math.PI / 2;
          stem.position.set(sx - 0.12, 1.26, cz + dz);
          const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.028, 8)), vMat);
          knob.rotation.z = Math.PI / 2;
          knob.position.set(sx - 0.17, 1.26, cz + dz);
          stallGrp.add(stem, knob);
        }

        // Ceramic soap shelf + soap bar (plus rusty enamel mug in Stall 02)
        const soapShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.34)), soapCeramicMat);
        soapShelf.position.set(wallE - 0.22, 1.04, cz + 0.44);
        const soapBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.032, 0.13)), soapBarMat);
        soapBar.position.set(wallE - 0.22, 1.072, cz + 0.41);
        soapBar.rotation.y = i * 0.35;
        stallGrp.add(soapShelf, soapBar);
        if (i === 1) {
          const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 10)), mats.steelRusted);
          mug.position.set(wallE - 0.22, 1.12, cz + 0.54);
          stallGrp.add(mug);
        }

        // Towel hook on inner north divider face + damp hanging grey towel in Stall 03
        const hook = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.09, 6)), chromeMat);
        hook.rotation.x = Math.PI / 2;
        hook.position.set(frontX + 0.38, 1.64, cz - stallPitch * 0.5 + 0.11);
        stallGrp.add(hook);
        if (i === 2) {
          const towel = new THREE.Mesh(makePleatedCurtainGeo(0.32, 0.72, 2, 0.025), towelMat);
          towel.position.set(frontX + 0.38, 1.28, cz - stallPitch * 0.5 + 0.16);
          stallGrp.add(towel);
        }

        // Slatted wooden duckboard raised cleanly on the wet mosaic pan (clear of curb & drain)
        const duckGrp = new THREE.Group();
        duckGrp.position.set(sx - 1.05, 0.092, cz);
        duckGrp.rotation.y = i === 3 ? 0.14 : i === 1 ? -0.04 : 0.02;
        for (const rz of [-0.46, 0.46]) {
          const rail = new THREE.Mesh(duckRailGeo, mats.woodDark);
          rail.position.set(0, 0, rz);
          duckGrp.add(rail);
        }
        for (let s = 0; s < 6; s++) {
          const slat = new THREE.Mesh(duckSlatGeo, mats.woodPlank);
          slat.position.set(-0.375 + s * 0.15, 0.022, 0);
          duckGrp.add(slat);
        }
        stallGrp.add(duckGrp);

        // Recessed cast-iron slotted floor drain beneath showerhead arc
        const drainX = sx - 0.36;
        const drainRing = new THREE.Mesh(drainRingGeo, mats.steelDark);
        drainRing.position.set(drainX, 0.088, cz);
        stallGrp.add(drainRing);
        for (let g = -2; g <= 2; g++) {
          const bar = new THREE.Mesh(drainBarGeo, mats.steelRusted);
          bar.position.set(drainX, 0.095, cz + g * 0.036);
          stallGrp.add(bar);
        }

        // Pleated hanging PVC shower curtain + brass rings along overhead chrome rod
        const cSpec = curtainSpecs[i];
        const curtain = new THREE.Mesh(
          makePleatedCurtainGeo(cSpec.width, 1.98, cSpec.pleats),
          showerCurtainMat,
        );
        curtain.rotation.y = -Math.PI / 2;
        if (cSpec.skewZ) curtain.rotation.x = cSpec.skewZ;
        curtain.position.set(frontX + 0.06, 1.24, cz + cSpec.offsetZ);
        stallGrp.add(curtain);
        const ringCount = Math.max(3, Math.round(cSpec.width / 0.24));
        for (let r = 0; r < ringCount; r++) {
          const t = ringCount === 1 ? 0.5 : r / (ringCount - 1);
          const rz = cz + cSpec.offsetZ - cSpec.width * 0.46 + t * cSpec.width * 0.92;
          const ring = new THREE.Mesh(curtainRingGeo, brassMat);
          ring.position.set(frontX + 0.06, 2.24, rz);
          stallGrp.add(ring);
        }

        // Soft wet puddle decals inside stalls + spilling slightly onto concrete outside Stalls 02 & 03
        const inPuddle = new THREE.Mesh(puddleGeo, mats.puddleDecal);
        inPuddle.rotation.x = -Math.PI / 2;
        inPuddle.position.set(sx - 0.55, 0.086, cz);
        inPuddle.scale.set(1.35, 1.35, 1);
        inPuddle.receiveShadow = false;
        stallGrp.add(inPuddle);
        if (i === 1 || i === 2) {
          const outPuddle = new THREE.Mesh(puddleGeo, mats.puddleDecal);
          outPuddle.rotation.x = -Math.PI / 2;
          outPuddle.position.set(frontX - 0.58, 0.012, cz + (i === 1 ? 0.14 : -0.18));
          outPuddle.scale.set(1.5, 1.9, 1);
          outPuddle.receiveShadow = false;
          stallGrp.add(outPuddle);
        }

        // Live animated dripping water from Stall 02 & Stall 04 showerheads (zero extra lights!)
        if (i === 1 || i === 3) {
          const drop = new THREE.Mesh(dripGeo, dripMat);
          drop.position.set(sx - 0.42, 2.04, cz);
          const rippleMat = trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xb7d9e8,
              transparent: true,
              opacity: 0.0,
              depthWrite: false,
              side: THREE.DoubleSide,
            }),
          );
          const ripple = new THREE.Mesh(rippleGeo, rippleMat);
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.set(sx - 0.42, 0.098, cz);
          root.add(drop, ripple);
          waterDrips.push({
            drop,
            ripple,
            rippleMat,
            ceilY: 2.22,
            phase: i === 1 ? 0.12 : 0.61,
            speed: i === 1 ? 0.62 : 0.44,
          });
        }

        root.add(stallGrp);
      }

      // Relocated ribbed rubber bath mat flush outside Stall 02–03 + rusted bucket & leaning mop beside Stall 04
      const bathMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.032, 4.4)), mats.rubber);
      bathMat.position.set(frontX - 0.78, 0.016, stallCenterZ);
      root.add(bathMat);
      for (let r = -4; r <= 4; r++) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.014, 4.15)), mats.steelDark);
        rib.position.set(frontX - 0.78 + r * 0.11, 0.036, stallCenterZ);
        root.add(rib);
      }
      const bucketX = frontX - 0.45;
      const bucketZ = zSouth + 0.52; // -25.06 (3.06m north of corridor!)
      const bucket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.42, 12)), mats.steelRusted);
      bucket.position.set(bucketX, 0.21, bucketZ);
      const mopHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.55, 6)), mats.woodPlank);
      mopHandle.position.set(bucketX + 0.14, 0.74, bucketZ - 0.08);
      mopHandle.rotation.set(-0.08, 0, -0.2);
      const mopHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.09, 0.16)), towelMat);
      mopHead.position.set(bucketX, 0.08, bucketZ);
      root.add(bucket, mopHandle, mopHead);
      addCollider(bucketX, bucketZ, 0.26, 0.26);
    }
    // Secondary locker-room dressing: worker locker banks FLUSH against North wall (-8.5)
    for (const lx of [12.5, 15.2, 17.9, 20.4]) {
      addCabinet(lx, -8.40, 0, 2.1, 2.15, 0.56, lx === 15.2);
    }
    // South benches FLUSH against South wall (-1.5)
    for (const bx of [12.5, 16.9, 19.8]) {
      const wx = bx * CELL_SIZE;
      const wz = -1.63 * CELL_SIZE;
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.11, 0.55)), mats.woodPlank);
      seat.position.set(wx, 0.48, wz);
      root.add(seat);
      for (const dx of [-1.05, 1.05]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.46, 0.5)), mats.steelDark);
        leg.position.set(wx + dx, 0.23, wz);
        root.add(leg);
      }
      addCollider(wx, wz, 1.4, 0.34);
    }
    // Washbasin sink trough & mirror flush on West wall (x = 10.5, north of corridor -5..-4)
    {
      const sinkX = 10.68 * CELL_SIZE;
      const sinkZ = -6.8 * CELL_SIZE;
      const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.28, 3.6)), tileMat);
      trough.position.set(sinkX, 0.88, sinkZ);
      const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.74, 3.4)), mats.steelDark);
      stand.position.set(sinkX, 0.37, sinkZ);
      const mirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.92, 3.2)), chromeMat);
      mirror.position.set(10.53 * CELL_SIZE, 1.66, sinkZ);
      root.add(trough, stand, mirror);
      addCollider(sinkX, sinkZ, 0.42, 1.82);
    }

    // 5. СТОЛОВАЯ №13 (24..34, -8..-2): dining tables + serving counter
    addRoomSign(29.0 * CELL_SIZE, 4.0, -8.45 * CELL_SIZE, 0, 'СТОЛОВАЯ №13', 'ОБЕД 12:00–13:00', '#e0a96d');
    for (const [tx, tz] of [[26.8, -5.6], [30.2, -5.6], [27.6, -7.65]] as Array<[number, number]>) {
      const wx = tx * CELL_SIZE;
      const wz = tz * CELL_SIZE;
      const tbl = new THREE.Group();
      tbl.position.set(wx, 0, wz);
      const wLen = tz < -7 ? 2.6 : 3.2;
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wLen, 0.1, 1.4)), tileMat);
      top.position.y = 0.8;
      for (const lx of [-wLen * 0.4, wLen * 0.4]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8)), mats.steelDark);
        leg.position.set(lx, 0.4, 0);
        tbl.add(leg);
      }
      const stoolZs = tz < -7 ? [1.0] : [-1.05, 1.05];
      for (const sx of [-0.9, 0.9]) {
        for (const sz of stoolZs) {
          const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.48, 10)), mats.woodDark);
          stool.position.set(sx, 0.24, sz);
          tbl.add(stool);
        }
      }
      tbl.add(top);
      root.add(tbl);
      addGroundShadow(wx, wz, wLen + 0.4, 2.0);
      addCollider(wx, wz, wLen * 0.52, tz < -7 ? 0.8 : 0.95);
    }
    const cntX = 32.8 * CELL_SIZE;
    const cntZ = -8.2 * CELL_SIZE;
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 1.08, 1.2)), mats.steelRusted);
    counter.position.set(cntX, 0.54, cntZ);
    const cntTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.08, 1.34)), chromeMat);
    cntTop.position.set(cntX, 1.12, cntZ);
    root.add(counter, cntTop);
    addCollider(cntX, cntZ, 2.25, 0.72);
    // Secondary canteen dressing: fridge cooler, tray rack, trash bin & supply crates (wall-flush!)
    addCabinet(24.9, -8.36, 0, 1.25, 2.15, 0.92, false);
    addShelvingRack(30.9, -8.36, 0, 2.1);
    addCrateStack(33.9, -1.9, 2, -0.08);
    {
      const bin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.78, 12)), mats.steelDark);
      bin.position.set(24.2 * CELL_SIZE, 0.39, -1.68 * CELL_SIZE);
      root.add(bin);
      addCollider(24.2 * CELL_SIZE, -1.68 * CELL_SIZE, 0.32, 0.32);
      addRoomSign(29.0 * CELL_SIZE, 2.35, -8.42 * CELL_SIZE, 0, 'МЕНЮ ДНЯ', 'ЩИ · КОТЛЕТА · КОМПОТ', '#d8b482');
    }

    // 6. ДИСПЕТЧЕРСКАЯ (-12..0, 24..30): foreman console
    addRoomSign(-6.0 * CELL_SIZE, 4.0, 23.55 * CELL_SIZE, 0, 'ДИСПЕТЧЕРСКАЯ', 'НАЧАЛЬНИК СМЕНЫ', '#b2a6e0');
    {
      const makeCrtFeedMat = (variant: 0 | 1 | 2) => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 160;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#06150d';
        ctx.fillRect(0, 0, 256, 160);
        if (variant === 1) {
          // Center schematic monitor
          ctx.strokeStyle = 'rgba(92,226,148,0.25)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < 256; gx += 24) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 160); ctx.stroke();
          }
          for (let gy = 0; gy < 160; gy += 24) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(256, gy); ctx.stroke();
          }
          ctx.strokeStyle = '#6fe39c';
          ctx.lineWidth = 2;
          ctx.strokeRect(14, 24, 68, 44);
          ctx.strokeRect(98, 24, 60, 44);
          ctx.strokeRect(174, 24, 68, 44);
          ctx.strokeRect(48, 86, 160, 48);
          ctx.beginPath(); ctx.moveTo(82, 46); ctx.lineTo(98, 46); ctx.moveTo(158, 46); ctx.lineTo(174, 46); ctx.moveTo(128, 68); ctx.lineTo(128, 86); ctx.stroke();
          ctx.fillStyle = '#f0c078';
          ctx.fillRect(114, 98, 28, 18);
          ctx.fillStyle = '#8ef5b5';
          ctx.font = 'bold 12px monospace';
          ctx.fillText('ЗАВОД №13 · ПУЛЬТ ТВ', 14, 16);
          ctx.font = '10px monospace';
          ctx.fillText('КАМЕРЫ: 10 АКТИВ.', 14, 150);
          ctx.fillStyle = '#f0c078';
          ctx.fillText('[E] СМОТРЕТЬ', 166, 150);
        } else {
          // 2x2 quad CCTV security feeds
          const labels = variant === 0 ? ['К-01', 'К-02', 'К-03', 'К-04'] : ['К-05', 'К-06', 'К-07', 'К-10'];
          for (let q = 0; q < 4; q++) {
            const qx = (q % 2) * 128;
            const qy = Math.floor(q / 2) * 80;
            ctx.fillStyle = q === 2 && variant === 0 ? '#0c2317' : '#081a11';
            ctx.fillRect(qx + 3, qy + 3, 122, 74);
            // Faux corridor perspective lines
            ctx.strokeStyle = 'rgba(110,235,160,0.34)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(qx + 8, qy + 72); ctx.lineTo(qx + 50, qy + 36);
            ctx.moveTo(qx + 120, qy + 72); ctx.lineTo(qx + 78, qy + 36);
            ctx.strokeRect(qx + 48, qy + 26, 32, 22);
            ctx.stroke();
            ctx.fillStyle = '#8df5b4';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(labels[q], qx + 8, qy + 15);
            ctx.fillStyle = '#ff594d';
            ctx.beginPath(); ctx.arc(qx + 114, qy + 12, 3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(111,227,156,0.55)';
            ctx.strokeRect(qx + 3, qy + 3, 122, 74);
          }
        }
        // Subtle CRT scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        for (let sy = 0; sy < 160; sy += 3) {
          ctx.fillRect(0, sy, 256, 1);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        signTextures.push(tex);
        return trackMat(
          new THREE.MeshStandardMaterial({
            map: tex,
            color: 0xffffff,
            emissive: new THREE.Color(0x52c484),
            emissiveMap: tex,
            emissiveIntensity: 0.95,
            roughness: 0.22,
          }),
        );
      };

      const dx = -6.2 * CELL_SIZE;
      const dz = 28.4 * CELL_SIZE;
      const desk = new THREE.Group();
      desk.position.set(dx, 0, dz);
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.94, 1.6)), mats.steelDark);
      body.position.y = 0.47;
      // Desk edge lip & sloped operator keyboard/switch panel facing -Z
      const topLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.36, 0.08, 1.72)), mats.steelRusted);
      topLip.position.y = 0.95;
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.14, 0.46)), mats.steelDark);
      panel.position.set(0, 1.01, -0.52);
      panel.rotation.x = -0.32;
      desk.add(body, topLip, panel);
      // Small status LEDs & brass switches across operator console
      for (let bi = -7; bi <= 7; bi++) {
        const isLed = bi % 3 === 0;
        const m = isLed
          ? (bi === 0 ? mats.valveRed : monitorGlowMat)
          : brassMat;
        const btn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.05, 0.1)), m);
        btn.position.set(bi * 0.27, 1.09, -0.52);
        desk.add(btn);
      }
      // 3 framed retro CRT CCTV monitors with real CanvasTexture feeds
      const monXs: Array<[number, 0 | 1 | 2]> = [[-1.55, 0], [0.0, 1], [1.55, 2]];
      for (const [mx, variant] of monXs) {
        const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.78, 0.74)), mats.steelRusted);
        housing.position.set(mx, 1.38, 0.12);
        const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.72, 0.08)), mats.steelDark);
        bezel.position.set(mx, 1.38, -0.25);
        const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 0.56)), makeCrtFeedMat(variant));
        scr.position.set(mx, 1.38, -0.295);
        scr.rotation.y = Math.PI;
        desk.add(housing, bezel, scr);
      }
      root.add(desk);
      // Foreman swivel chair tucked behind desk
      const chair = new THREE.Group();
      chair.position.set(dx, 0, 29.45 * CELL_SIZE);
      const cBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 10)), mats.steelDark);
      cBase.position.y = 0.05;
      const cPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8)), chromeMat);
      cPost.position.y = 0.28;
      const cSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.1, 0.56)), mats.rubber);
      cSeat.position.y = 0.54;
      const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.62, 0.1)), mats.rubber);
      cBack.position.set(0, 0.88, 0.24);
      chair.add(cBase, cPost, cSeat, cBack);
      root.add(chair);
      // Wall electrical schematic board behind foreman console
      addRoomSign(dx, 2.65, 30.38 * CELL_SIZE, Math.PI, 'СХЕМА ПИТАНИЯ №13', 'СЕКЦИИ А–Е · 110 кВ', '#7cc4e0');
      addGroundShadow(dx, dz, 5.6, 2.0);
      addCollider(dx, dz, 2.65, 0.9);
    }
    // Secondary dispatch dressing: flush wall archive/relay cabinets, radio rack & planning table
    addCabinet(-12.38, 25.0, Math.PI / 2, 1.6, 2.25, 0.62, false);
    addCabinet(-12.38, 26.4, Math.PI / 2, 1.4, 2.25, 0.62, true);
    addCabinet(0.38, 28.9, -Math.PI / 2, 2.1, 2.2, 0.62, false);
    addShelvingRack(0.36, 27.6, -Math.PI / 2, 2.6);
    addCabinet(-2.2, 23.62, 0, 1.5, 2.0, 0.65, true);
    addWorkbench(-4.9, 23.66, 0);

    // 7. ВЕНТИЛЯЦИОННАЯ (ex(45)..ex(57), -7..-1): twin colossal intake turbine fans
    addRoomSign(ex(51.0) * CELL_SIZE, 4.1, -7.45 * CELL_SIZE, 0, 'ВЕНТИЛЯЦИОННАЯ №2', 'ПРИТОК · 380 В', '#7eb2de');
    for (const fxCell of [48.2, 54.4]) {
      const fx = ex(fxCell) * CELL_SIZE;
      const fz = -6.8 * CELL_SIZE;
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.28, 10, 22)), mats.steelDark);
      ring.position.set(fx, 2.8, fz);
      const hub = new THREE.Group();
      hub.position.set(fx, 2.8, fz + 0.1);
      const boss = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.55, 12)), brassMat);
      boss.rotation.x = Math.PI / 2;
      hub.add(boss);
      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 1.85, 0.08)), mats.steelRusted);
        const a = (b / 6) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
        blade.rotation.z = a - Math.PI / 2;
        blade.rotation.x = 0.28;
        hub.add(blade);
      }
      fanBlades.push(hub);
      root.add(ring, hub);
      addCollider(fx, fz, 2.2, 0.9);
      // Overhead steel air duct trunk anchored to ceiling (no floor collision)
      const duct = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.95, 12.5)), mats.steelRusted);
      duct.position.set(fx, WALL_HEIGHT - 0.72, -3.5 * CELL_SIZE);
      root.add(duct);
    }
    // Secondary vent-hall dressing: flush starter cabinets, spare blower housing & crates
    addCabinet(ex(51.3), -7.38, 0, 1.8, 2.2, 0.68, true);
    addCabinet(ex(44.61), -3.9, Math.PI / 2, 1.8, 2.1, 0.62, false);
    addShelvingRack(ex(57.36), -1.8, -Math.PI / 2, 2.6);
    addWorkbench(ex(51.0), -0.66, Math.PI);
    addCrateStack(ex(56.9), -0.92, 3, -0.1);
    {
      const mx = ex(45.6) * CELL_SIZE;
      const mz = -1.7 * CELL_SIZE;
      const skid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.16, 1.25)), mats.woodDark);
      skid.position.set(mx, 0.08, mz);
      const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 1.28, 12)), machineGreenMat);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(mx, 0.64, mz);
      root.add(skid, motor);
      addGroundShadow(mx, mz, 2.0, 1.5);
      addCollider(mx, mz, 0.9, 0.68);
    }

    // 8. ЛИТЕЙНЫЙ ПРОЛЁТ (ex(59)..ex(72), 2..11): molten crucible pit + overhead steel hoist ladle
    addRoomSign(ex(65.5) * CELL_SIZE, 4.3, 1.55 * CELL_SIZE, 0, 'ЛИТЕЙНЫЙ ПРОЛЁТ', 'ОПАСНО · 1420 °C', '#f08242');
    {
      const cx = ex(65.5) * CELL_SIZE;
      const cz = 6.2 * CELL_SIZE;
      const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.6, 0.72, 20)), mats.steelDark);
      rim.position.set(cx, 0.36, cz);
      const molten = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.55, 2.55, 0.18, 20)), moltenMat);
      molten.position.set(cx, 0.68, cz);
      const haz = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.38, 0.14, 8, 24)), mats.hazard);
      haz.rotation.x = Math.PI / 2;
      haz.position.set(cx, 0.74, cz);
      const ladleX = cx - 1.4;
      const ladle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 0.85, 1.9, 14)), mats.steelRusted);
      ladle.position.set(ladleX, 4.15, cz);
      ladle.rotation.z = 0.28;
      const ladleGlow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 14)), moltenMat);
      ladleGlow.position.set(ladleX + 0.24, 4.98, cz);
      ladleGlow.rotation.z = 0.28;
      // Overhead steel hoist beam & twin chains anchoring ladle solidly to ceiling!
      const hoistBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.38, 0.38)), craneYellowMat);
      hoistBeam.position.set(cx, WALL_HEIGHT - 0.55, cz);
      const trolley = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.42, 0.72)), mats.steelDark);
      trolley.position.set(ladleX, WALL_HEIGHT - 0.88, cz);
      for (const dz of [-0.36, 0.36]) {
        addSuspensionRod(ladleX, cz + dz, 4.85, WALL_HEIGHT - 0.95, 0.045);
      }
      for (const bx of [-4.6, 4.6]) {
        addSuspensionRod(cx + bx, cz, WALL_HEIGHT - 0.38, WALL_HEIGHT, 0.09);
      }
      // Yellow warning stanchions around the crucible perimeter
      for (const [sx, sz] of [[-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]]) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8)), craneYellowMat);
        post.position.set(cx + sx, 0.525, cz + sz);
        root.add(post);
      }
      root.add(rim, molten, haz, ladle, ladleGlow, hoistBeam, trolley);
      addGroundShadow(cx, cz, 7.6, 7.6);
      addCollider(cx, cz, 3.4, 3.4);
    }
    // Secondary foundry dressing: wall-flush ingot pallets, slag cart, heat shields & sand casting molds
    addCrateStack(ex(59.1), 2.0, 3, 0.08);
    addCrateStack(ex(71.8), 10.9, 2, -0.08);
    addShelvingRack(ex(72.36), 6.5, -Math.PI / 2, 3.2);
    addCabinet(ex(58.62), 9.2, Math.PI / 2, 1.8, 2.2, 0.62, true);
    addToolCart(ex(71.6), 5.2, 0.2);
    {
      // Heat shield screens
      for (const [hx, hz, rot] of [[60.3, 10.3, 0.35], [68.4, 2.1, -0.35]] as Array<[number, number, number]>) {
        const shield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.1, 0.16)), mats.steelRusted);
        shield.position.set(ex(hx) * CELL_SIZE, 1.05, hz * CELL_SIZE);
        shield.rotation.y = rot;
        root.add(shield);
        addCollider(ex(hx) * CELL_SIZE, hz * CELL_SIZE, 1.25, 0.35);
      }
      // Sand casting molds
      for (const [mx, mz] of [[66.2, 2.25], [67.8, 10.4]] as Array<[number, number]>) {
        const mold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.62, 1.15)), mats.steelDark);
        mold.position.set(ex(mx) * CELL_SIZE, 0.31, mz * CELL_SIZE);
        root.add(mold);
        addGroundShadow(ex(mx) * CELL_SIZE, mz * CELL_SIZE, 1.7, 1.4);
        addCollider(ex(mx) * CELL_SIZE, mz * CELL_SIZE, 0.78, 0.65);
      }
    }

    // 9. ИНСТРУМЕНТАЛЬНАЯ (ex(59)..ex(71), 13..21): tall tool racks + issue counter
    addRoomSign(ex(68.5) * CELL_SIZE, 4.0, 12.55 * CELL_SIZE, 0, 'ИНСТРУМЕНТАЛЬНАЯ', 'ВЫДАЧА ОСНАСТКИ', '#86c496');
    {
      const scx = ex(60.4) * CELL_SIZE;
      const scz = 14.5 * CELL_SIZE;
      const scBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.08, 3.2)), mats.steelDark);
      scBody.position.set(scx, 0.54, scz);
      const scTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.09, 3.35)), mats.woodPlank);
      scTop.position.set(scx, 1.12, scz);
      root.add(scBody, scTop);
      addCollider(scx, scz, 0.65, 1.68);
    }
    for (const rxCell of [62.2, 66.8]) {
      const rx = ex(rxCell) * CELL_SIZE;
      const rz = 16.6 * CELL_SIZE;
      const rack = new THREE.Group();
      rack.position.set(rx, 0, rz);
      for (const lx of [-1.8, 1.8]) {
        for (const lz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 3.2, 0.12)), mats.steelDark);
          post.position.set(lx, 1.6, lz);
          rack.add(post);
        }
      }
      for (let sh = 0; sh < 4; sh++) {
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.08, 1.02)), mats.steelRusted);
        shelf.position.y = 0.55 + sh * 0.78;
        rack.add(shelf);
        for (const bx of [-1.1, 0.1, 1.1]) {
          const bin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.36, 0.76)), (sh + bx) > 0.5 ? mats.woodDark : machineGreenMat);
          bin.position.set(bx, 0.77 + sh * 0.78, 0);
          rack.add(bin);
        }
      }
      root.add(rack);
      addGroundShadow(rx, rz, 4.2, 1.4);
      addCollider(rx, rz, 1.95, 0.62);
    }
    // Secondary tool-crib dressing: wall-flush back shelving, workbench, cable spool, crate pallet & cart
    addShelvingRack(ex(61.8), 21.36, 0, 3.2);
    addShelvingRack(ex(68.2), 21.36, 0, 3.2);
    addWorkbench(ex(67.6), 12.66, 0);
    addCrateStack(ex(71.0), 13.0, 2, 0.08);
    addToolCart(ex(64.8), 14.3, 0.25);
    {
      const sx = ex(59.9) * CELL_SIZE;
      const sz = 19.8 * CELL_SIZE;
      const flL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 14)), mats.woodDark);
      flL.position.set(sx, 0.05, sz);
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.92, 12)), mats.rubber);
      core.position.set(sx, 0.56, sz);
      const flR = flL.clone();
      flR.position.y = 1.07;
      root.add(flL, core, flR);
      addGroundShadow(sx, sz, 1.7, 1.7);
      addCollider(sx, sz, 0.78, 0.78);
    }
  }

  // Subtle calm floor chevron guide inside puzzle_wing connecting valves -> safe -> mechanism
  const guideMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc49650,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const pipeMark = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 0.14)), guideMat);
  pipeMark.rotation.x = -Math.PI / 2;
  pipeMark.position.set(ex(36.2) * CELL_SIZE, 0.025, 12.85 * CELL_SIZE);
  root.add(pipeMark);

  // =========================================================================
  // --- 9F-B. EAST WING THERMAL RELAYS (Р-С, Р-Т, Р-П) ---
  // =========================================================================
  const relayRigs = new Map<string, { lever: THREE.Group; ledMat: THREE.MeshStandardMaterial }>();
  map.relays.forEach((rel) => {
    const rg = new THREE.Group();
    rg.position.set(rel.x, 0, rel.z);
    rg.rotation.y = rel.rotY;

    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 2.5, 0.72)), mats.steelDark);
    cab.position.set(0, 1.25, -0.1);
    cab.castShadow = !isSoftwareGl;
    rg.add(cab);

    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 2.1, 0.08)), mats.steelRusted);
    door.position.set(0, 1.32, 0.28);
    rg.add(door);

    const haz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.58, 0.22, 0.76)), mats.hazard);
    haz.position.set(0, 0.12, -0.1);
    rg.add(haz);

    const lblTex = createWallSignTexture(`РЕЛЕ ${rel.code}`, 'СБРОС ПИТАНИЯ ЭП-13', '#c49650');
    signTextures.push(lblTex);
    const lblMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: lblTex,
        normalMap: mats.enamelSignNormal,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: mats.enamelSignRough,
        roughness: 1.0,
        metalness: 0.42,
      }),
    );
    const lblPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.26, 0.42)), lblMat);
    lblPlane.position.set(0, 2.15, 0.34);
    rg.add(lblPlane);

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b1210,
        emissive: new THREE.Color(0xd9382c),
        emissiveIntensity: 3.0,
        roughness: 0.25,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.12)), ledMat);
    led.position.set(0, 2.58, 0.15);
    rg.add(led);

    const lever = new THREE.Group();
    lever.position.set(0, 1.35, 0.34);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8)), chromeMat);
    rod.position.set(0, 0.24, 0.12);
    rod.rotation.x = 0.45;
    const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10)), valveRedMat);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0, 0.46, 0.24);
    lever.add(rod, knob);
    lever.rotation.x = -0.58;
    rg.add(lever);

    animatedLights.push({
      x: rel.x + Math.sin(rel.rotY) * 0.9,
      y: 2.4,
      z: rel.z + Math.cos(rel.rotY) * 0.9,
      color: 0xd9382c,
      distance: 8.5,
      currentIntensity: 4.2,
      currentColor: 0xd9382c,
      kind: 'moon_window',
      baseIntensity: 4.2,
      flickerSpeed: 0,
      flickerSeed: 0,
    });

    root.add(rg);
    addGroundShadow(rel.x, rel.z, 2.0, 1.5);
    addCollider(rel.x, rel.z, 0.85, 0.45);
    relayRigs.set(rel.id, { lever, ledMat });
  });

  // =========================================================================
  // --- 9G. ШАХТА −2 · ГЛУБИНА (Final Deep-Descent Ending Tunnel) ---
  // =========================================================================
  const descentBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1210,
      emissive: new THREE.Color(0xbf2c24),
      emissiveIntensity: 3.4,
      roughness: 0.25,
    }),
  );
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(ex(58.5) * CELL_SIZE, 0, 26.5 * CELL_SIZE);
  // Dark abyss floor pit framing the final step downward with steel curbing
  const abyssMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020102,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const abyss = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10.5, 6.2)), abyssMat);
  abyss.rotation.x = -Math.PI / 2;
  abyss.position.set(4.5, 0.024, 0);
  shaftGroup.add(abyss);
  for (const cz of [-3.15, 3.15]) {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.18, 0.22)), mats.hazard);
    curb.position.set(4.5, 0.09, cz);
    shaftGroup.add(curb);
  }
  const frontCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 6.5)), mats.hazard);
  frontCurb.position.set(-0.78, 0.08, 0);
  shaftGroup.add(frontCurb);
  // Crimson emergency tunnel strips drawing Sanya into the depths
  for (const dz of [-3.3, 3.3]) {
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 0.18, 0.18)), descentBeaconMat);
    strip.position.set(0, 4.9, dz);
    shaftGroup.add(strip);
    const hazFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 0.05, 0.48)), mats.hazard);
    hazFloor.position.set(-1.5, 0.03, dz * 0.72);
    shaftGroup.add(hazFloor);
  }
  const shaftSignTex = createWallSignTexture('ШАХТА −2 · ГЛУБИНА', 'ПРОХОД ТОЛЬКО ВНИЗ', '#ff4d3a');
  signTextures.push(shaftSignTex);
  const shaftSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shaftSignTex,
      normalMap: mats.enamelSignNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: mats.enamelSignRough,
      roughness: 1.0,
      metalness: 0.42,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: shaftSignTex,
      emissiveIntensity: 0.14,
    }),
  );
  const shaftSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 1.3)), shaftSignMat);
  shaftSign.position.set(-5.8, 5.2, 0);
  shaftSign.rotation.y = -Math.PI / 2;
  shaftGroup.add(shaftSign);
  // Fold descent shaft beacon light into animatedLights pool instead of keeping a permanent PointLight in scene
  animatedLights.push({
    x: ex(58.5) * CELL_SIZE + 3.0,
    y: 2.2,
    z: 26.5 * CELL_SIZE,
    color: 0xd9281e,
    distance: 18,
    currentIntensity: 14,
    currentColor: 0xd9281e,
    kind: 'gate',
    baseIntensity: 14,
    flickerSpeed: 2.4,
    flickerSeed: 1.7,
  });
  root.add(shaftGroup);

  // =========================================================================
  // --- 9H. GROUNDED INDUSTRIAL RUBBLE & RUSTED SCRAP DEBRIS (instanced) ---
  // =========================================================================
  {
    const rubbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
    const rPos = rubbleGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const wobble = 0.72 + 0.36 * Math.sin(vx * 19.3 + vy * 13.7 + vz * 23.1);
      rPos.setXYZ(i, vx * wobble * 1.18, vy * wobble * 0.52, vz * wobble);
    }
    rubbleGeo.computeVertexNormals();
    rubbleGeo.computeBoundingSphere();

    const scrapGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.035, 0.14));
    scrapGeo.computeBoundingSphere();

    const concreteMatrices: THREE.Matrix4[] = [];
    const scrapMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const maxConcrete = isSoftwareGl ? 140 : 280;
    const maxScrap = isSoftwareGl ? 70 : 140;

    let dSeed = 48271;
    const dRand = () => {
      dSeed = (dSeed * 16807) % 2147483647;
      return (dSeed - 1) / 2147483646;
    };

    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let cz = minCz + 1; cz < maxCz; cz++) {
      for (let cx = minCx + 1; cx < maxCx; cx++) {
        if (!map.isWallCell(cx, cz)) continue;
        for (const [dx, dz] of dirs) {
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx < minCx || nx > maxCx || nz < minCz || nz > maxCz) continue;
          if (map.isWallCell(nx, nz)) continue;
          if (dRand() > 0.24) continue;

          const base = map.cellToWorld(cx, cz);
          const count = 1 + Math.floor(dRand() * 2);
          for (let k = 0; k < count; k++) {
            const tangent = (dRand() - 0.5) * CELL_SIZE * 0.78;
            const outDist = CELL_SIZE * 0.5 + 0.16 + dRand() * 0.52;
            const wx = base.x + dx * outDist - dz * tangent;
            const wz = base.z + dz * outDist + dx * tangent;
            const sx = 0.55 + dRand() * 0.95;
            const sy = 0.45 + dRand() * 0.85;
            const sz = 0.55 + dRand() * 0.95;

            if (dRand() < 0.32 && scrapMatrices.length < maxScrap) {
              dummy.position.set(wx, 0.018 * sy, wz);
              dummy.rotation.set((dRand() - 0.5) * 0.16, dRand() * Math.PI * 2, (dRand() - 0.5) * 0.16);
              dummy.scale.set(sx * 1.1, 1.0, sz * 1.05);
              dummy.updateMatrix();
              scrapMatrices.push(dummy.matrix.clone());
            } else if (concreteMatrices.length < maxConcrete) {
              dummy.position.set(wx, 0.032 * sy, wz);
              dummy.rotation.set((dRand() - 0.5) * 0.4, dRand() * Math.PI * 2, (dRand() - 0.5) * 0.4);
              dummy.scale.set(sx, sy, sz);
              dummy.updateMatrix();
              concreteMatrices.push(dummy.matrix.clone());
            }
          }
        }
      }
    }

    if (concreteMatrices.length > 0) {
      const rubbleMesh = new THREE.InstancedMesh(rubbleGeo, mats.wallConcrete, concreteMatrices.length);
      rubbleMesh.receiveShadow = true;
      for (let i = 0; i < concreteMatrices.length; i++) {
        rubbleMesh.setMatrixAt(i, concreteMatrices[i]);
      }
      rubbleMesh.instanceMatrix.needsUpdate = true;
      rubbleMesh.computeBoundingSphere();
      root.add(rubbleMesh);
    }

    if (scrapMatrices.length > 0) {
      const scrapMesh = new THREE.InstancedMesh(scrapGeo, mats.steelRusted, scrapMatrices.length);
      scrapMesh.receiveShadow = true;
      for (let i = 0; i < scrapMatrices.length; i++) {
        scrapMesh.setMatrixAt(i, scrapMatrices[i]);
      }
      scrapMesh.instanceMatrix.needsUpdate = true;
      scrapMesh.computeBoundingSphere();
      root.add(scrapMesh);
    }
  }

  // =========================================================================
  // --- 9I. DENSE SOVIET INDUSTRIAL CLUTTER (solid colliders, safe clearances) ---
  // =========================================================================
  {
    const keepClearPts: Array<{ x: number; z: number; r: number }> = [
      { x: map.spawnX, z: map.spawnZ, r: 3.4 },
      { x: map.breaker.x, z: map.breaker.z, r: 3.2 },
      { x: map.gate.x, z: map.gate.z, r: 6.5 },
      { x: map.puzzleGear.x, z: map.puzzleGear.z, r: 3.4 },
      { x: map.puzzleMechanism.x, z: map.puzzleMechanism.z, r: 3.2 },
      { x: map.press.x, z: map.press.z, r: 5.8 },
      { x: map.pressConsole.x, z: map.pressConsole.z, r: 3.0 },
      { x: ex(56.5) * CELL_SIZE, z: 26.5 * CELL_SIZE, r: 4.5 },
      { x: ex(29.5) * CELL_SIZE, z: 15.5 * CELL_SIZE, r: 4.5 },
      { x: ex(41.5) * CELL_SIZE, z: 15.5 * CELL_SIZE, r: 4.5 },
      { x: 14.5 * CELL_SIZE, z: 29.5 * CELL_SIZE, r: 4.2 },
    ];
    map.fuses.forEach((f) => keepClearPts.push({ x: f.x, z: f.z, r: 2.5 }));
    map.batteries.forEach((b) => keepClearPts.push({ x: b.x, z: b.z, r: 1.8 }));
    map.notes.forEach((n) => keepClearPts.push({ x: n.x, z: n.z, r: 2.0 }));
    map.tapes.forEach((t) => keepClearPts.push({ x: t.x, z: t.z, r: 2.3 }));
    map.lockers.forEach((l) => keepClearPts.push({ x: l.x, z: l.z, r: 2.6 }));
    map.puzzleValves.forEach((v) => keepClearPts.push({ x: v.x, z: v.z, r: 2.3 }));
    map.puzzleClues.forEach((c) => keepClearPts.push({ x: c.x, z: c.z, r: 2.2 }));
    keepClearPts.push({ x: map.puzzleReset.x, z: map.puzzleReset.z, r: 2.0 });
    keepClearPts.push({ x: map.puzzleConfirm.x, z: map.puzzleConfirm.z, r: 2.0 });
    keepClearPts.push({ x: map.secretSwitch.x, z: map.secretSwitch.z, r: 2.2 });
    keepClearPts.push({ x: map.secretDisk.x, z: map.secretDisk.z, r: 4.2 });
    map.relays.forEach((r) => keepClearPts.push({ x: r.x, z: r.z, r: 2.5 }));
    map.trapParts.forEach((tp) => keepClearPts.push({ x: tp.x, z: tp.z, r: 2.2 }));
    map.blastDoors.forEach((d) => keepClearPts.push({ x: d.x, z: d.z, r: 4.6 }));

    const isClear = (x: number, z: number, hx: number, hz: number, wallFlush = false) => {
      const r = wallFlush ? Math.max(0.06, Math.min(hx, hz) - 0.12) : Math.hypot(hx, hz) + 0.55;
      if (map.isSolidWorld(x, z, r)) return false;
      for (const kp of keepClearPts) {
        if (Math.hypot(x - kp.x, z - kp.z) < kp.r + Math.max(hx, hz)) return false;
      }
      return true;
    };

    const cabLedGreen = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b4029,
        emissive: new THREE.Color(0x52eb94),
        emissiveIntensity: 1.9,
        roughness: 0.25,
      }),
    );
    const cabLedAmber = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x453112,
        emissive: new THREE.Color(0xf0a83a),
        emissiveIntensity: 1.8,
        roughness: 0.25,
      }),
    );

    // 1. Tall Soviet electrical switch/control cabinets
    const addControlCabinet = (cx: number, cz: number, rotY = 0) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRot ? 0.36 : 0.72;
      const hz = isRot ? 0.72 : 0.36;
      if (!isClear(p.x, p.z, hx, hz, true)) return;
      const cg = new THREE.Group();
      cg.position.set(p.x, 0, p.z);
      cg.rotation.y = rotY;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 2.25, 0.62)), machineGreenMat);
      body.position.y = 1.125;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.16, 0.66)), mats.hazard);
      base.position.y = 0.08;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.1, 0.7)), mats.steelDark);
      cap.position.y = 2.28;
      const doorSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 1.95, 0.03)), mats.steelDark);
      doorSeam.position.set(0, 1.16, 0.315);
      const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.07)), chromeMat);
      handle.position.set(0.14, 1.18, 0.335);
      const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14)), gaugeFaceMat);
      gauge.rotation.x = Math.PI / 2;
      gauge.position.set(-0.34, 1.72, 0.315);
      const led = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.07, 0.05)),
        Math.round(cx + cz) % 2 === 0 ? cabLedAmber : cabLedGreen,
      );
      led.position.set(0.34, 1.82, 0.32);
      const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.04)), mats.steelRusted);
      louver.position.set(-0.34, 0.64, 0.315);
      const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8)), mats.steelRusted);
      conduit.position.set(0.4, 2.95, -0.14);
      // Front electrical panel overlay seeded with lockerDoor texture, then upgraded with utility_box_01 GLTF
      const panelFaceMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: mats.lockerDoor.map,
          normalMap: mats.lockerDoor.normalMap,
          roughnessMap: mats.lockerDoor.roughnessMap,
          color: 0x628072,
          roughness: 0.76,
          metalness: 0.42,
          envMapIntensity: 0.55,
        }),
      );
      cabinetFaceMats.push(panelFaceMat);
      const panelFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.26, 1.98)), panelFaceMat);
      panelFace.position.set(0, 1.16, 0.312);
      cg.add(body, base, cap, doorSeam, handle, gauge, led, louver, conduit, panelFace);
      modelUpgradeHooks.push((pack) => {
        const ubAsset =
          Math.round(cx + cz) % 2 === 0 ? pack.models.utility_box_2 : pack.models.utility_box_1;
        if (!ubAsset) return;
        // Hide procedural cabinet parts so nothing floats above the real GLTF box
        body.visible = false;
        base.visible = false;
        cap.visible = false;
        doorSeam.visible = false;
        handle.visible = false;
        gauge.visible = false;
        led.visible = false;
        louver.visible = false;
        panelFace.visible = false;
        conduit.visible = false;
        const ubScale = Math.round(cx + cz) % 2 === 0 ? 1.52 : 1.72;
        const ub = cloneNormalizedModel(ubAsset, ubScale);
        ub.position.set(0, 0, 0);
        cg.add(ub);
        registerCullable(ub, p.x, p.z, 36, 24);
      });
      root.add(cg);
      addGroundShadow(p.x, p.z, isRot ? 1.1 : 1.75, isRot ? 1.75 : 1.1);
      addRotCollider(p.x, p.z, 0.72, 0.36, rotY);
    };

    // 2. Pressurized steel coolant / receiver tanks with brass gauges & red valve wheels
    const addPressureTank = (cx: number, cz: number, colorMat: THREE.Material) => {
      const p = map.cellToWorld(cx, cz);
      if (!isClear(p.x, p.z, 0.66, 0.66)) return;
      const tg = new THREE.Group();
      tg.position.set(p.x, 0, p.z);
      const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.14, 16)), mats.wallConcrete);
      pad.position.y = 0.07;
      const leg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.38, 0.85)), mats.steelDark);
      leg1.position.set(-0.32, 0.25, 0);
      const leg2 = leg1.clone();
      leg2.position.x = 0.32;
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 2.1, 18)), colorMat);
      tank.position.y = 1.42;
      const domeTop = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.52, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        colorMat,
      );
      domeTop.position.y = 2.47;
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.53, 0.032, 8, 20)), mats.hazard);
      band.rotation.x = Math.PI / 2;
      band.position.y = 1.88;
      const topPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 8)), copperMat);
      topPipe.position.y = 3.12;
      const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.025, 8, 14)), valveRedMat);
      wheel.position.set(0, 1.45, 0.58);
      const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12)), gaugeFaceMat);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0.28, 1.98, 0.52);
      tg.add(pad, leg1, leg2, tank, domeTop, band, topPipe, wheel, dial);
      root.add(tg);
      addGroundShadow(p.x, p.z, 1.85, 1.85);
      addCollider(p.x, p.z, 0.62, 0.62);
    };

    // 3. Heavy wheeled steel cargo carts loaded with wooden crates & copper coils
    const addCargoCart = (cx: number, cz: number, rotY = 0) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRot ? 0.56 : 0.96;
      const hz = isRot ? 0.96 : 0.56;
      if (!isClear(p.x, p.z, hx, hz)) return;
      const cg = new THREE.Group();
      cg.position.set(p.x, 0, p.z);
      cg.rotation.y = rotY;
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.1, 0.98)), mats.diamondPlate);
      deck.position.y = 0.28;
      for (const [wx, wz] of [[-0.68, -0.38], [0.68, -0.38], [-0.68, 0.38], [0.68, 0.38]]) {
        const w = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12)), rubberMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.14, wz);
        cg.add(w);
      }
      const handleL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 6)), craneYellowMat);
      handleL.position.set(-0.84, 0.72, -0.38);
      const handleR = handleL.clone();
      handleR.position.z = 0.38;
      const cross = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.82, 6)), craneYellowMat);
      cross.rotation.x = Math.PI / 2;
      cross.position.set(-0.84, 1.14, 0);
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.62, 0.74)), woodMat);
      crate.position.set(0.32, 0.64, 0.04);
      crate.rotation.y = 0.08;
      const coil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 14)), copperMat);
      coil.position.set(-0.36, 0.54, -0.05);
      cg.add(deck, handleL, handleR, cross, crate, coil);
      modelUpgradeHooks.push((pack) => {
        const tcAsset = pack.models.tool_cart;
        if (!tcAsset) return;
        cg.children.forEach((child) => {
          child.visible = false;
        });
        const cart = cloneNormalizedModel(tcAsset, 1.24);
        cart.position.set(0, 0, 0);
        cg.add(cart);
        registerCullable(cart, p.x, p.z, 34, 22);
      });
      root.add(cg);
      addGroundShadow(p.x, p.z, isRot ? 1.5 : 2.3, isRot ? 2.3 : 1.5);
      addRotCollider(p.x, p.z, 0.92, 0.52, rotY);
    };

    // 4. Stacked steel I-beam / billet bundles on timber skids
    const addIBeamStack = (cx: number, cz: number, rotY = 0) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRot ? 0.62 : 1.55;
      const hz = isRot ? 1.55 : 0.62;
      if (!isClear(p.x, p.z, hx, hz)) return;
      const ig = new THREE.Group();
      ig.position.set(p.x, 0, p.z);
      ig.rotation.y = rotY;
      for (const sx of [-1.05, 1.05]) {
        const skid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.14, 1.12)), woodDarkMat);
        skid.position.set(sx, 0.07, 0);
        ig.add(skid);
      }
      for (let row = 0; row < 2; row++) {
        const count = row === 0 ? 3 : 2;
        for (let k = 0; k < count; k++) {
          const zOff = (k - (count - 1) * 0.5) * 0.34;
          const beam = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(3.0, 0.22, 0.24)),
            row === 0 ? mats.steelRusted : mats.steelDark,
          );
          beam.position.set(0, 0.25 + row * 0.24, zOff);
          ig.add(beam);
        }
      }
      root.add(ig);
      addGroundShadow(p.x, p.z, isRot ? 1.6 : 3.5, isRot ? 3.5 : 1.6);
      addRotCollider(p.x, p.z, 1.52, 0.58, rotY);
    };

    // 5. Bolted steel spare-parts racks (loaded with brass gears, crates, oil drums, toolboxes)
    const addPartsRack = (cx: number, cz: number, rotY = 0) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRot ? 0.44 : 1.28;
      const hz = isRot ? 1.28 : 0.44;
      if (!isClear(p.x, p.z, hx, hz, true)) return;
      const rg = new THREE.Group();
      rg.position.set(p.x, 0, p.z);
      rg.rotation.y = rotY;
      for (const sx of [-1.18, 0, 1.18]) {
        for (const sz of [-0.36, 0.36]) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 2.55, 0.07)), mats.steelDark);
          post.position.set(sx, 1.275, sz);
          rg.add(post);
        }
      }
      for (const sy of [0.16, 0.96, 1.76, 2.48]) {
        const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.44, 0.06, 0.78)), mats.steelRusted);
        shelf.position.y = sy;
        rg.add(shelf);
      }
      const box1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.48, 0.56)), woodMat);
      box1.position.set(-0.62, 0.43, 0);
      const box2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.28, 0.34)), toolboxRedMat);
      box2.position.set(0.54, 1.13, 0.04);
      const gear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12)), brassMat);
      gear.rotation.x = Math.PI / 2;
      gear.position.set(-0.56, 1.22, 0);
      const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 12)), craneYellowMat);
      can.position.set(0.62, 2.02, 0);
      const can2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12)), oxygenBlueMat);
      can2.position.set(0.18, 1.97, -0.05);
      rg.add(box1, box2, gear, can, can2);
      root.add(rg);
      addGroundShadow(p.x, p.z, isRot ? 1.2 : 2.9, isRot ? 2.9 : 1.2);
      addRotCollider(p.x, p.z, 1.26, 0.42, rotY);
    };

    // 6. Yellow/black hazard safety saw-horse barricades
    const addHazardBarrier = (cx: number, cz: number, rotY = 0) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRot ? 0.34 : 0.92;
      const hz = isRot ? 0.92 : 0.34;
      if (!isClear(p.x, p.z, hx, hz)) return;
      const bg = new THREE.Group();
      bg.position.set(p.x, 0, p.z);
      bg.rotation.y = rotY;
      for (const sx of [-0.72, 0.72]) {
        const l1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.08, 0.08)), mats.steelDark);
        l1.position.set(sx, 0.52, -0.18);
        l1.rotation.x = 0.24;
        const l2 = l1.clone();
        l2.position.z = 0.18;
        l2.rotation.x = -0.24;
        bg.add(l1, l2);
      }
      const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.22, 0.08)), mats.hazard);
      railTop.position.set(0, 0.94, 0);
      const railBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.12, 0.07)), craneYellowMat);
      railBot.position.set(0, 0.54, 0);
      bg.add(railTop, railBot);
      root.add(bg);
      addGroundShadow(p.x, p.z, isRot ? 0.9 : 2.1, isRot ? 2.1 : 0.9);
      addRotCollider(p.x, p.z, 0.88, 0.28, rotY);
    };

    // 7. Stacked heavy rubber industrial tires
    const addTireStack = (cx: number, cz: number, count = 3) => {
      const p = map.cellToWorld(cx, cz);
      if (!isClear(p.x, p.z, 0.48, 0.48)) return;
      const tg = new THREE.Group();
      tg.position.set(p.x, 0, p.z);
      for (let i = 0; i < count; i++) {
        const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.14, 10, 18)), rubberMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(((i % 2) - 0.5) * 0.05, 0.14 + i * 0.25, ((i + 1) % 2 - 0.5) * 0.04);
        tg.add(tire);
      }
      root.add(tg);
      addGroundShadow(p.x, p.z, 1.3, 1.3);
      addCollider(p.x, p.z, 0.46, 0.46);
    };

    // 8. Safe solid oil drum cluster helper
    const addDrumCluster = (cx: number, cz: number) => {
      const p = map.cellToWorld(cx, cz);
      if (!isClear(p.x, p.z, 0.42, 0.42)) return;
      const dg = new THREE.Group();
      dg.position.set(p.x, 0, p.z);
      const body = new THREE.Mesh(drumGeo, Math.round(cx * 3) % 2 === 0 ? mats.pipeWarm : oxygenBlueMat);
      body.position.y = 0.525;
      dg.add(body);
      for (const ry of [0.35, 0.72]) {
        const rib = new THREE.Mesh(drumRibGeo, mats.steelDark);
        rib.rotation.x = Math.PI / 2;
        rib.position.y = ry;
        dg.add(rib);
      }
      root.add(dg);
      modelUpgradeHooks.push((pack) => {
        const barrelAsset = pack.models.barrel;
        if (!barrelAsset) return;
        dg.visible = false;
        const b = cloneNormalizedModel(barrelAsset, 1.08);
        b.position.set(p.x, 0, p.z);
        b.rotation.y = (cx * 1.7 + cz * 0.9) % (Math.PI * 2);
        root.add(b);
        registerCullable(b, p.x, p.z, 36, 24);
      });
      addGroundShadow(p.x, p.z, 1.3, 1.3);
      addCollider(p.x, p.z, 0.40, 0.40);
    };

    // --- POPULATE EVERY SPARSE ZONE AROUND THE FACTORY (all wall props snapped flush to walls!) ---
    // Узел КИПиА (puzzle_wing: walls W=30.5, E=40.5, N=10.5, S=21.5)
    addControlCabinet(ex(30.60), 17.6, Math.PI / 2);
    addControlCabinet(ex(30.60), 19.2, Math.PI / 2);
    addControlCabinet(ex(40.40), 13.6, -Math.PI / 2);
    addPressureTank(ex(31.05), 11.15, oxygenBlueMat);
    addPressureTank(ex(39.95), 20.95, machineGreenMat);
    addPartsRack(ex(40.39), 12.6, -Math.PI / 2);
    addCargoCart(ex(36.9), 19.3, 0.2);
    addDrumCluster(ex(38.9), 13.9);

    // Слесарный цех (walls W=42.5, E=56.5, N=1.5, S=10.5)
    addPartsRack(ex(45.2), 1.61, 0);
    // Shifted clear of Fitters-Vent west doorway (ex(47..48), -1..2) onto the solid north wall bay
    addPartsRack(ex(50.6), 1.61, 0);
    addPartsRack(ex(52.4), 1.61, 0);
    addControlCabinet(ex(56.40), 7.4, -Math.PI / 2);
    addControlCabinet(ex(42.60), 6.4, Math.PI / 2);
    addCargoCart(ex(49.6), 6.3, 0.08);
    // Moved clear of the east doorway (carve ex(53..54), 10..12) onto the solid south wall bay
    addIBeamStack(ex(51.1), 9.85, 0);
    addPressureTank(ex(43.05), 9.95, mats.pipeWarm);

    // Токарный цех (walls W=42.5, E=56.5, N=11.5, S=21.5)
    addPartsRack(ex(44.8), 11.61, 0);
    addPartsRack(ex(52.0), 11.61, 0);
    addControlCabinet(ex(56.40), 14.8, -Math.PI / 2);
    // Moved clear of the east doorway (carve ex(53..54), 21..23) onto the solid south wall bay
    addIBeamStack(ex(51.1), 20.95, 0);
    addCargoCart(ex(43.9), 16.5, 0.0);
    addPressureTank(ex(55.95), 20.95, oxygenBlueMat);

    // Прессово-термический зал (walls W=42.5, E=56.5, N=22.5, S=31.5 — chase arena wide open!)
    addControlCabinet(ex(42.60), 24.4, Math.PI / 2);
    addControlCabinet(ex(42.60), 29.4, Math.PI / 2);
    addPressureTank(ex(43.15), 30.85, propaneRedMat);
    addPressureTank(ex(55.95), 23.25, mats.pipeWarm);
    addIBeamStack(ex(47.2), 31.1, 0);
    addPartsRack(ex(52.2), 31.39, Math.PI);
    addDrumCluster(ex(55.85), 30.4);

    // Главный цех (main_hall flanks), Южная проходная (gate), Подстанция, Насосная, Котельная, РМЦ
    addControlCabinet(11.6, 11.4, Math.PI / 2);
    addControlCabinet(17.4, 14.2, -Math.PI / 2);
    addCargoCart(12.2, 15.8, -0.3);
    addIBeamStack(17.2, 18.2, Math.PI / 2);
    addPressureTank(11.7, 29.6, mats.pipeWarm);
    addHazardBarrier(12.8, 28.2, 0.2);
    addHazardBarrier(16.2, 28.2, -0.2);
    addTireStack(17.8, 29.0, 3);
    addPartsRack(2.0, 2.8, Math.PI / 2);
    addPressureTank(6.2, 3.0, oxygenBlueMat);
    addControlCabinet(10.8, 2.6, Math.PI / 2);
    addControlCabinet(18.2, 5.2, -Math.PI / 2);
    addCargoCart(4.5, 13.8, 0.5);
    addIBeamStack(6.6, 13.5, Math.PI / 2);
    addPartsRack(27.5, 12.2, -Math.PI / 2);
    addCargoCart(23.5, 19.2, -0.4);
    addTireStack(21.8, 20.8, 2);
    addDrumCluster(27.4, 19.5);
    addDrumCluster(2.2, 16.0);
    addDrumCluster(10.6, 29.2);
  }

  // --- 9J. LIVING ATMOSPHERIC DETAILS (Embers, Ductwork, 03:17 Clocks, Rotating Beacons, Drag Trail) ---
  // 1) Rising molten embers around the twin blast furnaces in Главный цех
  const emberCount = isSoftwareGl ? 60 : 120;
  const emberPos = new Float32Array(emberCount * 3);
  const emberData: Array<{ ox: number; oy: number; oz: number; life: number; maxLife: number; speed: number; drift: number }> = [];
  const furnaceCenters = [
    [13.0 * CELL_SIZE, 14.5 * CELL_SIZE],
    [16.0 * CELL_SIZE, 14.5 * CELL_SIZE],
  ];
  for (let i = 0; i < emberCount; i++) {
    const fc = furnaceCenters[i % 2];
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.8 + Math.random() * 2.6;
    const ox = fc[0] + Math.cos(ang) * rad;
    const oz = fc[1] + Math.sin(ang) * rad + Math.random() * 2.1;
    const oy = 1.45 + Math.random() * 2.0;
    const maxLife = 4.2 + Math.random() * 3.8;
    const life = Math.random() * maxLife;
    emberData.push({
      ox,
      oy,
      oz,
      life,
      maxLife,
      speed: 0.95 + Math.random() * 1.15,
      drift: 0.35 + Math.random() * 0.75,
    });
    emberPos[i * 3] = ox;
    emberPos[i * 3 + 1] = oy;
    emberPos[i * 3 + 2] = oz;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      map: sparkTex,
      color: 0xff9a3e,
      size: 0.30,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const emberParticles = new THREE.Points(emberGeo, emberMat);
  emberParticles.frustumCulled = false;
  root.add(emberParticles);

  // 2) Overhead sheet-metal ventilation ductwork across East Wing & puzzle sanctuary ceilings
  const addVentDuctRun = (cx0: number, cz0: number, cx1: number, cz1: number, y = WALL_HEIGHT - 0.56) => {
    const x0 = cx0 * CELL_SIZE;
    const z0 = cz0 * CELL_SIZE;
    const x1 = cx1 * CELL_SIZE;
    const z1 = cz1 * CELL_SIZE;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1) return;
    const angle = Math.atan2(dx, dz);
    const group = new THREE.Group();
    group.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
    group.rotation.y = angle;

    const ductBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.44, len)), mats.steelDark);
    group.add(ductBody);

    const flangeGeo = trackGeo(new THREE.BoxGeometry(0.88, 0.56, 0.08));
    const strapGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.58, 0.05));
    const steps = Math.max(2, Math.floor(len / (CELL_SIZE * 1.45)));
    for (let i = 0; i <= steps; i++) {
      const zOff = -len * 0.5 + (i / steps) * len;
      const flange = new THREE.Mesh(flangeGeo, mats.steelRusted);
      flange.position.z = zOff;
      group.add(flange);
      if (i % 2 === 0 || i === 0 || i === steps) {
        const sL = new THREE.Mesh(strapGeo, mats.steelRusted);
        sL.position.set(-0.42, 0.29, zOff);
        group.add(sL);
        const sR = new THREE.Mesh(strapGeo, mats.steelRusted);
        sR.position.set(0.42, 0.29, zOff);
        group.add(sR);
      }
    }
    root.add(group);
  };
  addVentDuctRun(ex(31.4), 12.6, ex(39.6), 12.6);
  addVentDuctRun(ex(31.4), 19.6, ex(39.6), 19.6);
  addVentDuctRun(ex(43.4), 4.6, ex(55.6), 4.6);
  addVentDuctRun(ex(43.4), 8.2, ex(55.6), 8.2);
  addVentDuctRun(ex(43.4), 14.2, ex(55.6), 14.2);
  addVentDuctRun(ex(43.4), 19.2, ex(55.6), 19.2);
  addVentDuctRun(ex(43.4), 24.4, ex(55.6), 24.4);
  addVentDuctRun(ex(43.4), 29.8, ex(55.6), 29.8);

  // 3) Soviet wall clocks frozen at 03:17 (exact time of the shift blackout)
  const makeFrozenClockTex = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const cx = 128;
    const cy = 128;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
    grad.addColorStop(0, '#cfc3a1');
    grad.addColorStop(0.75, '#a89a78');
    grad.addColorStop(1, '#5d533f');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();

    // Subtle grime ring
    ctx.strokeStyle = 'rgba(42, 30, 18, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Minute & hour ticks
    for (let m = 0; m < 60; m++) {
      const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
      const major = m % 5 === 0;
      const r0 = major ? 92 : 104;
      const r1 = 112;
      ctx.strokeStyle = major ? '#1d1812' : '#3a3022';
      ctx.lineWidth = major ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Major numerals
    ctx.fillStyle = '#1b1610';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', cx, 48);
    ctx.fillText('3', 208, cy);
    ctx.fillText('6', cx, 208);
    ctx.fillText('9', 48, cy);

    // Plant stamp
    ctx.fillStyle = '#472d22';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('ЗАВОД №13', cx, 82);

    // Glass hairline crack
    ctx.strokeStyle = 'rgba(30, 26, 22, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(42, 62);
    ctx.lineTo(96, 118);
    ctx.lineTo(138, 134);
    ctx.lineTo(188, 198);
    ctx.stroke();

    // Hands frozen at 03:17
    const hrA = ((3 + 17 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minA = (17 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#14110d';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(hrA) * 14, cy - Math.sin(hrA) * 14);
    ctx.lineTo(cx + Math.cos(hrA) * 62, cy + Math.sin(hrA) * 62);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(minA) * 18, cy - Math.sin(minA) * 18);
    ctx.lineTo(cx + Math.cos(minA) * 88, cy + Math.sin(minA) * 88);
    ctx.stroke();

    // Thin red second hand stopped at 42s
    const secA = (42 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#8b241d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(secA) * 18, cy - Math.sin(secA) * 18);
    ctx.lineTo(cx + Math.cos(secA) * 94, cy + Math.sin(secA) * 94);
    ctx.stroke();

    ctx.fillStyle = '#1c1711';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(tex);
    return tex;
  };
  const clockTex = makeFrozenClockTex();
  const clockFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: clockTex,
      roughness: 0.42,
      metalness: 0.08,
      emissive: 0x1a150c,
      emissiveIntensity: 0.25,
    }),
  );
  const clockBezelGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.48, 0.12, 24));
  const clockFaceGeo = trackGeo(new THREE.CircleGeometry(0.41, 24));
  const addWallClock = (wx: number, wy: number, wz: number, rotY: number) => {
    const cg = new THREE.Group();
    cg.position.set(wx, wy, wz);
    cg.rotation.y = rotY;
    const bezel = new THREE.Mesh(clockBezelGeo, mats.steelRusted);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.z = 0.06;
    cg.add(bezel);
    const face = new THREE.Mesh(clockFaceGeo, clockFaceMat);
    face.position.z = 0.125;
    cg.add(face);
    root.add(cg);
  };
  // Solid wall faces verified from carved room boundaries
  addWallClock(10.52 * CELL_SIZE, 4.9, 16.0 * CELL_SIZE, Math.PI / 2);      // main_hall west wall
  addWallClock(18.48 * CELL_SIZE, 4.9, 16.0 * CELL_SIZE, -Math.PI / 2);     // main_hall east wall
  addWallClock(10.52 * CELL_SIZE, 4.5, 29.8 * CELL_SIZE, Math.PI / 2);      // gate west wall
  addWallClock(ex(35.5) * CELL_SIZE, 4.6, 10.52 * CELL_SIZE, 0);                // puzzle_wing north wall
  addWallClock(ex(49.5) * CELL_SIZE, 4.6, 1.52 * CELL_SIZE, 0);                 // fitters north wall
  addWallClock(ex(56.48) * CELL_SIZE, 4.6, 16.5 * CELL_SIZE, -Math.PI / 2);     // lathe east wall
  addWallClock(ex(49.5) * CELL_SIZE, 4.6, 31.48 * CELL_SIZE, Math.PI);          // press_hall south wall

  // 4) Rotating amber / crimson industrial warning beacons with soft volumetric sweep cones
  const rotatingBeacons: Array<{ spinner: THREE.Group; speed: number; phase: number }> = [];
  const beaconConeGeo = trackGeo(new THREE.ConeGeometry(1.15, 4.8, 12, 1, true));
  beaconConeGeo.translate(0, -2.4, 0);
  beaconConeGeo.rotateX(Math.PI / 2);
  const beaconBulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  const beaconAmberConeMat = makeVolumetricConeMat(0xf59e0b, 0.085);
  const beaconRedConeMat = makeVolumetricConeMat(0xef4444, 0.10);
  const beaconAmberBulbMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffb732 }),
  );
  const beaconRedBulbMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff453a }),
  );
  const addRotatingBeacon = (cx: number, cz: number, y: number, color: 'amber' | 'red', speed: number) => {
    const bg = new THREE.Group();
    bg.position.set(cx * CELL_SIZE, y, cz * CELL_SIZE);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 14)), mats.steelDark);
    base.position.y = -0.08;
    bg.add(base);
    const dome = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.17, 0.19, 0.28, 14)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: color === 'amber' ? 0xd97706 : 0xb91c1c,
          emissive: color === 'amber' ? 0xd97706 : 0xdc2626,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.58,
          roughness: 0.30,
        }),
      ),
    );
    dome.position.y = -0.28;
    bg.add(dome);

    const spinner = new THREE.Group();
    spinner.position.y = -0.28;
    const bulbMat = color === 'amber' ? beaconAmberBulbMat : beaconRedBulbMat;
    const coneMat = color === 'amber' ? beaconAmberConeMat : beaconRedConeMat;
    for (const dir of [1, -1]) {
      const bulb = new THREE.Mesh(beaconBulbGeo, bulbMat);
      bulb.position.z = dir * 0.08;
      spinner.add(bulb);
      const cone = new THREE.Mesh(beaconConeGeo, coneMat);
      cone.rotation.y = dir === 1 ? 0 : Math.PI;
      cone.rotation.x = 0.22;
      spinner.add(cone);
    }
    bg.add(spinner);
    root.add(bg);
    rotatingBeacons.push({ spinner, speed, phase: Math.random() * Math.PI * 2 });
  };
  addRotatingBeacon(14.5, 17.5, MAIN_HALL_HEIGHT - 0.18, 'amber', 2.4);
  addRotatingBeacon(14.5, 3.6, WALL_HEIGHT - 0.04, 'amber', 2.8);
  addRotatingBeacon(35.5, 15.8, WALL_HEIGHT - 0.04, 'amber', 1.9);
  addRotatingBeacon(43.8, 15.8, WALL_HEIGHT - 0.04, 'red', 3.1);
  addRotatingBeacon(54.8, 26.5, WALL_HEIGHT - 0.04, 'red', 3.6);

  // 5) Ominous dark rust / oil drag streaks leading from Press EP-13 toward Shaft −2 · Глубина
  const makeDragStreakTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 64);
    for (let i = 0; i < 6; i++) {
      const y = 14 + i * 7 + (Math.random() - 0.5) * 4;
      const g = ctx.createLinearGradient(0, y, 128, y);
      g.addColorStop(0, 'rgba(38, 16, 12, 0)');
      g.addColorStop(0.25, 'rgba(46, 14, 10, 0.55)');
      g.addColorStop(0.75, 'rgba(28, 10, 8, 0.45)');
      g.addColorStop(1, 'rgba(28, 10, 8, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3 + Math.random() * 5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(40, y + (Math.random() - 0.5) * 8, 86, y + (Math.random() - 0.5) * 8, 128, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(tex);
    return tex;
  };
  const dragStreakMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: makeDragStreakTex(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const dragGeo = trackGeo(new THREE.PlaneGeometry(3.2, 1.35));
  const targetShaftX = ex(57.5) * CELL_SIZE;
  const targetShaftZ = 26.5 * CELL_SIZE;
  const trailSteps = 6;
  for (let i = 0; i < trailSteps; i++) {
    const t = i / (trailSteps - 1);
    const sx = THREE.MathUtils.lerp(map.press.x + 1.9, targetShaftX, t);
    const sz = THREE.MathUtils.lerp(map.press.z, targetShaftZ, t) + Math.sin(t * Math.PI) * 0.65;
    const dx = targetShaftX - (map.press.x + 1.9);
    const dz = targetShaftZ - map.press.z;
    const sm = new THREE.Mesh(dragGeo, dragStreakMat);
    sm.rotation.x = -Math.PI / 2;
    sm.rotation.z = -Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.14;
    sm.position.set(sx, 0.015, sz);
    root.add(sm);
  }

  // --- 9K. INTERACTIVE STEAM-TRAP VALVES, GLOWING GRAFFITI & TORN SOVIET POSTERS ---
  const steamValves: BuiltFactory['steamValves'] = [];
  // All 6 valves are bolted flush onto solid doorway jambs with clear 6.5–7.6m jets sealing open arches!
  const steamValveSpecs: Array<[string, number, number, number]> = [
    ['sv_main', 12.66, 23.0, Math.PI / 2],     // Main Hall ↔ South Wing arch (eastward jet)
    ['sv_boiler', 8.66, 23.0, Math.PI / 2],    // Boiler ↔ South Corridor arch (eastward jet)
    ['sv_rmc', 20.34, 23.0, -Math.PI / 2],     // RMC ↔ South Corridor arch (westward jet, opposite lock_corr_e)
    ['sv_chase', 28.85, 14.66, 0],             // КИПиА chase corridor north jamb (southward jet)
    ['sv_fitters', ex(46.66), 11.0, Math.PI / 2],  // Fitters ↔ Lathe open passage (eastward jet)
    ['sv_press', ex(46.66), 22.0, Math.PI / 2],    // Lathe ↔ Press Hall open passage (eastward jet)
  ];
  const valvePipeGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 10));
  const valveFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 12));
  const valveBracketGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.72));
  const valveWheelRimGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.032, 8, 18));
  const valveSpokeGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6));
  const valveCloudGeo = trackGeo(new THREE.SphereGeometry(1.0, 12, 10));
  for (const [id, cx, cz, rotY] of steamValveSpecs) {
    const wx = cx * CELL_SIZE;
    const wz = cz * CELL_SIZE;
    const vg = new THREE.Group();
    vg.position.set(wx, 0, wz);
    vg.rotation.y = rotY;

    const pipe = new THREE.Mesh(valvePipeGeo, mats.pipeWarm);
    pipe.position.y = 1.8;
    vg.add(pipe);
    for (const fy of [0.22, 1.45, 2.75]) {
      const fl = new THREE.Mesh(valveFlangeGeo, mats.steelDark);
      fl.position.y = fy;
      vg.add(fl);
    }
    // Steel wall-anchor collars tying the vertical steam riser into the masonry jamb behind it
    for (const by of [0.9, 2.55]) {
      const br = new THREE.Mesh(valveBracketGeo, mats.steelDark);
      br.position.set(0, by, -0.34);
      vg.add(br);
    }

    const wheel = new THREE.Group();
    wheel.position.set(0, 1.38, 0.24);
    const rim = new THREE.Mesh(valveWheelRimGeo, mats.valveRed);
    wheel.add(rim);
    const sp1 = new THREE.Mesh(valveSpokeGeo, mats.valveRed);
    const sp2 = new THREE.Mesh(valveSpokeGeo, mats.valveRed);
    sp2.rotation.z = Math.PI / 2;
    wheel.add(sp1, sp2);
    vg.add(wheel);

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38d87b,
        emissive: 0x22c55e,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.06)), ledMat);
    led.position.set(0, 1.82, 0.14);
    vg.add(led);

    const makePuffMat = () =>
      trackMat(
        new THREE.MeshBasicMaterial({ color: 0xdce8ee, transparent: true, opacity: 0, depthWrite: false }),
      );
    const cloudMat = makePuffMat();
    const puffMats: THREE.MeshBasicMaterial[] = [cloudMat];
    const barrierGroup = new THREE.Group();
    barrierGroup.visible = false;
    const cloud = new THREE.Mesh(valveCloudGeo, cloudMat);
    cloud.position.set(0, 1.4, 1.35);
    barrierGroup.add(cloud);
    const puffOffsets: Array<[number, number, number, number, number, number]> = [
      [-0.85, 1.15, 2.5, 1.15, 1.0, 1.35],
      [0.85, 1.25, 3.3, 1.25, 1.05, 1.45],
      [-0.45, 1.5, 4.7, 1.45, 1.15, 1.65],
      [0.55, 1.35, 6.1, 1.55, 1.2, 1.8],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffOffsets) {
      const pm = makePuffMat();
      puffMats.push(pm);
      const puff = new THREE.Mesh(valveCloudGeo, pm);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      barrierGroup.add(puff);
    }
    vg.add(barrierGroup);
    root.add(vg);
    addCollider(wx, wz, 0.32, 0.32);
    const dirX = Math.sin(rotY);
    const dirZ = Math.cos(rotY);
    steamValves.push({ id, x: wx, z: wz, dirX, dirZ, wheel, ledMat, cloud, cloudMat, puffMats, barrierGroup, cooldown: 0, burstTimer: 0 });
  }

  // (Floating glowing neon graffiti removed — keeps serious Soviet industrial horror atmosphere)

  // Torn vintage Soviet safety posters on factory walls
  const makePosterTex = (title: string, body: string, accent: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 360;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c8bd9e';
    ctx.fillRect(0, 0, 256, 360);
    // Border & grime corners
    ctx.strokeStyle = '#241f18';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 340);
    ctx.fillStyle = accent;
    ctx.fillRect(20, 22, 216, 78);
    ctx.fillStyle = '#f2ead9';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 70);
    ctx.fillStyle = '#1f1912';
    ctx.font = 'bold 22px Georgia, serif';
    const words = body.split(' ');
    let line = '';
    let y = 165;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 192) {
        ctx.fillText(line, 128, y);
        line = w;
        y += 32;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 128, y);
    ctx.fillStyle = '#5a4d3b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ЗАВОД №13 · ОТ И ТБ', 128, 326);
    // Torn corner shadow
    ctx.fillStyle = 'rgba(20, 16, 12, 0.35)';
    ctx.beginPath();
    ctx.moveTo(206, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 54);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(tex);
    return tex;
  };
  const posterGeo = trackGeo(new THREE.PlaneGeometry(0.95, 1.34));
  const addPoster = (wx: number, wy: number, wz: number, rotY: number, title: string, body: string, accent: string) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: makePosterTex(title, body, accent),
        roughness: 0.9,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    const m = new THREE.Mesh(posterGeo, mat);
    m.position.set(wx, wy, wz);
    m.rotation.y = rotY;
    root.add(m);
  };
  addPoster(12.2 * CELL_SIZE, 2.35, 0.52 * CELL_SIZE, 0, 'ОСТОРОЖНО', 'ВЫСОКОЕ НАПРЯЖЕНИЕ — НЕ ПРИКАСАТЬСЯ', '#b91c1c');
  addPoster(24.5 * CELL_SIZE, 2.35, 10.52 * CELL_SIZE, 0, 'РАБОТАЙ В КАСКЕ', 'НАРУШИТЕЛИ ЛИШАЮТСЯ ПРЕМИИ', '#b45309');
  addPoster(ex(51.0) * CELL_SIZE, 2.35, 10.48 * CELL_SIZE, Math.PI, 'БЕРЕГИ РУКИ', 'НЕ ЛЕЗЬ ПОД РАБОЧИЙ ПРЕСС ЭП-13', '#991b1b');

  // --- 9L. RATTLING STEEL FLOOR GRATES / DRAIN HATCHES ---
  const grateZones: BuiltFactory['grateZones'] = [];
  const grateSpots: Array<[number, number, number, number]> = [
    [14.5, 18.8, 2.4, 1.4],
    [14.5, 25.4, 2.2, 1.4],
    [9.5, 15.6, 1.4, 2.2],
    [19.5, 15.6, 1.4, 2.2],
    [5.2, 15.2, 2.4, 1.5],
    [24.4, 16.8, 2.4, 1.5],
    [ex(47.8), 6.2, 2.2, 1.4],
    [ex(50.2), 16.4, 2.4, 1.6],
    [ex(48.2), 26.8, 2.2, 1.5],
  ];
  const grateFrameGeo = trackGeo(new THREE.BoxGeometry(1, 0.04, 1));
  const grateBarGeo = trackGeo(new THREE.BoxGeometry(1, 0.05, 0.08));
  for (const [cx, cz, sx, sz] of grateSpots) {
    const gx = cx * CELL_SIZE;
    const gz = cz * CELL_SIZE;
    const gg = new THREE.Group();
    gg.position.set(gx, 0.022, gz);
    const recess = new THREE.Mesh(grateFrameGeo, mats.steelDark);
    recess.scale.set(sx, 1, sz);
    gg.add(recess);
    const bars = Math.max(4, Math.floor(sz / 0.24));
    for (let bi = 0; bi < bars; bi++) {
      const zOff = -sz * 0.44 + (bi / (bars - 1)) * sz * 0.88;
      const bar = new THREE.Mesh(grateBarGeo, mats.steelRusted);
      bar.scale.set(sx * 0.94, 1, 1);
      bar.position.z = zOff;
      gg.add(bar);
    }
    root.add(gg);
    grateZones.push({ x: gx, z: gz, rx: sx * 0.52, rz: sz * 0.52 });
  }

  // =========================================================================
  // --- 9M. COHESIVE INDUSTRIAL WORKSTATION BAYS (REFERENCE-DRIVEN STAGING) ---
  // Wall-flush anchors, Rule-of-Thirds groupings, clear central chase lanes.
  // =========================================================================
  {
    const safeClear = (x: number, z: number, hx: number, hz: number, wallFlush = false): boolean => {
      if (wallFlush) {
        const probe = Math.max(0.08, Math.min(hx, hz) - 0.14);
        if (map.isSolidWorld(x, z, probe)) return false;
      } else {
        // Test true AABB center + 4 corners + edge midpoints instead of an over-inflated circle of radius max(hx, hz)!
        const pad = 0.18;
        const px = hx + pad;
        const pz = hz + pad;
        if (
          map.isSolidWorld(x, z, 0.14) ||
          map.isSolidWorld(x - px, z - pz, 0.08) ||
          map.isSolidWorld(x + px, z - pz, 0.08) ||
          map.isSolidWorld(x - px, z + pz, 0.08) ||
          map.isSolidWorld(x + px, z + pz, 0.08) ||
          map.isSolidWorld(x - px, z, 0.08) ||
          map.isSolidWorld(x + px, z, 0.08) ||
          map.isSolidWorld(x, z - pz, 0.08) ||
          map.isSolidWorld(x, z + pz, 0.08)
        ) {
          return false;
        }
      }
      for (const c of map.propColliders) {
        if (x + hx + 0.08 > c.minX && x - hx - 0.08 < c.maxX && z + hz + 0.08 > c.minZ && z - hz - 0.08 < c.maxZ) {
          return false;
        }
      }
      return true;
    };

    const localToWorld = (ox: number, oz: number, rotY: number, lx: number, lz: number) => {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      return {
        x: ox + lx * c + lz * s,
        z: oz - lx * s + lz * c,
      };
    };

    const stoveEmberMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: moltenSlagTex,
        color: 0x6e2a14,
        emissive: new THREE.Color(0xff5b18),
        emissiveMap: moltenSlagTex,
        emissiveIntensity: 3.2,
        roughness: 0.7,
        metalness: 0.1,
      }),
    );

    const placeBarrel = (wx: number, wz: number, ry: number, scale = 1.06) => {
      if (!safeClear(wx, wz, 0.34 * scale, 0.34 * scale)) return;
      addGroundShadow(wx, wz, 1.05 * scale, 1.05 * scale);
      addCollider(wx, wz, 0.32 * scale, 0.32 * scale);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.barrel;
        if (!asset) return;
        const b = cloneNormalizedModel(asset, scale);
        b.position.set(wx, 0, wz);
        b.rotation.y = ry;
        root.add(b);
        freezeStaticSubtree(b);
        registerCullable(b, wx, wz, 34, 22);
      });
    };

    const placeJerrycan = (wx: number, wz: number, ry: number, green: boolean, scale = 1.12) => {
      if (!safeClear(wx, wz, 0.28 * scale, 0.28 * scale)) return;
      modelUpgradeHooks.push((pack) => {
        const asset = green ? pack.models.jerrycan_green : pack.models.jerrycan;
        if (!asset) return;
        const jc = cloneNormalizedModel(asset, scale);
        jc.position.set(wx, 0, wz);
        jc.rotation.y = ry;
        root.add(jc);
        freezeStaticSubtree(jc);
        registerCullable(jc, wx, wz, 24, 16);
      });
    };

    const placeToolCluster = (wx: number, wz: number, ry: number, withWrench = true) => {
      if (!safeClear(wx, wz, 0.34, 0.34)) return;
      modelUpgradeHooks.push((pack) => {
        const tbAsset = pack.models.metal_toolbox;
        if (tbAsset) {
          const tb = cloneNormalizedModel(tbAsset, 1.32);
          tb.position.set(wx, 0, wz);
          tb.rotation.y = ry;
          root.add(tb);
          freezeStaticSubtree(tb);
          registerCullable(tb, wx, wz, 26, 17);
        }
        if (withWrench) {
          const pwAsset = pack.models.pipe_wrench;
          if (pwAsset) {
            const pw = cloneNormalizedModel(pwAsset, 1.2);
            pw.position.set(wx + Math.cos(ry) * 0.38, 0, wz - Math.sin(ry) * 0.38);
            pw.rotation.set(Math.PI / 2, 0, ry + 0.95);
            root.add(pw);
            groundToY(pw, 0);
            freezeStaticSubtree(pw);
            registerCullable(pw, wx, wz, 19, 13);
          }
        }
      });
    };

    // Vignette 1: Diesel Generator Power Bay (generator + twin fuel cans + drum + toolbox)
    const addGeneratorBay = (cx: number, cz: number, rotY: number, scale = 1.38) => {
      const p = map.cellToWorld(cx, cz);
      const hx = 0.44 * scale;
      const hz = 0.31 * scale;
      if (!safeClear(p.x, p.z, hx, hz)) return;
      addGroundShadow(p.x, p.z, 1.9 * scale * 0.72, 1.45 * scale * 0.72);
      addRotCollider(p.x, p.z, hx, hz, rotY);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.portable_generator;
        if (!asset) return;
        const g = cloneNormalizedModel(asset, scale);
        g.position.set(p.x, 0, p.z);
        g.rotation.y = rotY;
        root.add(g);
        freezeStaticSubtree(g);
        registerCullable(g, p.x, p.z, 36, 24);
      });
      const jcRed = localToWorld(p.x, p.z, rotY, hx + 0.34, 0.14);
      const jcGrn = localToWorld(p.x, p.z, rotY, hx + 0.24, -0.22);
      placeJerrycan(jcRed.x, jcRed.z, rotY + 0.28, false, 1.12);
      placeJerrycan(jcGrn.x, jcGrn.z, rotY - 0.35, true, 1.08);
      const tbPos = localToWorld(p.x, p.z, rotY, -0.24, hz + 0.32);
      placeToolCluster(tbPos.x, tbPos.z, rotY + 0.18, true);
      const drumPos = localToWorld(p.x, p.z, rotY, -(hx + 0.48), -0.05);
      placeBarrel(drumPos.x, drumPos.z, rotY + 0.9, 1.04);
    };

    // Vignette 2: Maintenance Corner (wall-flush utility cabinet + angled tool cart + trash can + leaning sledge)
    const addMaintenanceBay = (
      cx: number,
      cz: number,
      rotY: number,
      wideBox: boolean,
      rustedCan: boolean,
      cartOffsetSign: 1 | -1 = 1,
      withCrt = false,
    ) => {
      const p = map.cellToWorld(cx, cz);
      const hx = wideBox ? 0.72 : 0.42;
      const hz = 0.36;
      const checkHx = Math.abs(Math.sin(rotY)) > 0.5 ? hz : hx;
      const checkHz = Math.abs(Math.sin(rotY)) > 0.5 ? hx : hz;
      if (!safeClear(p.x, p.z, checkHx, checkHz, true)) return;
      addGroundShadow(p.x, p.z, wideBox ? 1.85 : 1.2, 1.0);
      addRotCollider(p.x, p.z, hx, hz, rotY);
      modelUpgradeHooks.push((pack) => {
        const asset = wideBox ? pack.models.utility_box_2 : pack.models.utility_box_1;
        if (!asset) return;
        const box = cloneNormalizedModel(asset, 1.56);
        box.position.set(p.x, 0, p.z);
        box.rotation.y = rotY;
        root.add(box);
        freezeStaticSubtree(box);
        registerCullable(box, p.x, p.z, 34, 22);
        if (withCrt && wideBox && pack.models.crt_monitor) {
          box.updateMatrixWorld(true);
          _groundBox.setFromObject(box);
          const topY = _groundBox.isEmpty() ? asset.size.y * 1.56 : _groundBox.max.y;
          const crtAsset = pack.models.crt_monitor;
          const crtScale = 0.44 / Math.max(0.1, crtAsset.size.y);
          const crt = cloneNormalizedModel(crtAsset, crtScale);
          crt.position.set(p.x, topY, p.z);
          crt.rotation.y = rotY + 0.14 * cartOffsetSign;
          root.add(crt);
          groundToY(crt, topY);
          freezeStaticSubtree(crt);
          registerCullable(crt, p.x, p.z, 28, 18);
        }
      });

      // Trash can tucked tightly beside the cabinet
      const canPos = localToWorld(p.x, p.z, rotY, -(hx + 0.42) * cartOffsetSign, 0.08);
      if (safeClear(canPos.x, canPos.z, 0.31, 0.31)) {
        addGroundShadow(canPos.x, canPos.z, 0.98, 0.98);
        addCollider(canPos.x, canPos.z, 0.30, 0.30);
        modelUpgradeHooks.push((pack) => {
          const asset = rustedCan ? pack.models.trash_can_rust : pack.models.trash_can;
          if (!asset) return;
          const tc = cloneNormalizedModel(asset, 0.96);
          tc.position.set(canPos.x, 0, canPos.z);
          tc.rotation.y = rotY + 0.45 * cartOffsetSign;
          root.add(tc);
          freezeStaticSubtree(tc);
          registerCullable(tc, canPos.x, canPos.z, 28, 18);
        });
      }

      // Rolling tool cart pulled forward and angled subtly for natural workshop depth
      const cartPos = localToWorld(p.x, p.z, rotY, (hx + 0.55) * cartOffsetSign, 1.18);
      const cartRot = rotY + (wideBox ? -0.32 : -0.44) * cartOffsetSign;
      if (safeClear(cartPos.x, cartPos.z, 0.78, 0.48)) {
        addGroundShadow(cartPos.x, cartPos.z, 1.95, 1.25);
        addRotCollider(cartPos.x, cartPos.z, 0.76, 0.45, cartRot);
        modelUpgradeHooks.push((pack) => {
          const asset = pack.models.tool_cart;
          if (!asset) return;
          const tc = cloneNormalizedModel(asset, 1.22);
          tc.position.set(cartPos.x, 0, cartPos.z);
          tc.rotation.y = cartRot;
          root.add(tc);
          freezeStaticSubtree(tc);
          registerCullable(tc, cartPos.x, cartPos.z, 32, 20);
        });
      }

      // Heavy sledgehammer grounded cleanly flat beside the utility cabinet (never hovering diagonally!)
      const shPos = localToWorld(p.x, p.z, rotY, (hx + 0.14) * cartOffsetSign, 0.22);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.sledgehammer;
        if (!asset) return;
        const sh = cloneNormalizedModel(asset, 1.12);
        sh.position.set(shPos.x, 0, shPos.z);
        sh.rotation.set(Math.PI / 2, 0, rotY + 0.28 * cartOffsetSign);
        root.add(sh);
        groundToY(sh, 0);
        freezeStaticSubtree(sh);
        registerCullable(sh, shPos.x, shPos.z, 22, 14);
      });

      // Small cross-pein hammer resting strictly flush on the concrete floor beside the cabinet
      const hmPos = localToWorld(p.x, p.z, rotY, 0.15 * cartOffsetSign, 0.52);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.cross_pein_hammer;
        if (!asset) return;
        const hm = cloneNormalizedModel(asset, 1.25);
        hm.position.set(hmPos.x, 0, hmPos.z);
        hm.rotation.set(Math.PI / 2, 0, rotY + 0.65);
        root.add(hm);
        groundToY(hm, 0);
        freezeStaticSubtree(hm);
        registerCullable(hm, hmPos.x, hmPos.z, 19, 13);
      });
    };

    // Vignette 3: Warehouse Pallet Bay (paired/stacked wooden crates + flanking oil drum + grounded crowbar)
    const addCrateStorageBay = (
      cx: number,
      cz: number,
      rotY: number,
      scale = 1.4,
      stacked = true,
      withDrum = true,
      withCrt = false,
    ) => {
      const p = map.cellToWorld(cx, cz);
      const hx = 0.42 * scale;
      const hz = 0.22 * scale;
      if (!safeClear(p.x, p.z, hx, hz)) return;
      addGroundShadow(p.x, p.z, 1.65, 1.15);
      addRotCollider(p.x, p.z, hx, hz, rotY);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.wooden_crate;
        if (!asset) return;
        const bot = cloneNormalizedModel(asset, scale);
        bot.position.set(p.x, 0, p.z);
        bot.rotation.y = rotY;
        root.add(bot);
        groundToY(bot, 0);
        freezeStaticSubtree(bot);
        registerCullable(bot, p.x, p.z, 36, 24);
        bot.updateMatrixWorld(true);
        _groundBox.setFromObject(bot);
        let topY = _groundBox.isEmpty() ? asset.size.y * scale : _groundBox.max.y;
        if (stacked) {
          const top = cloneNormalizedModel(asset, scale * 0.92);
          top.position.set(p.x + 0.04, topY, p.z - 0.02);
          top.rotation.y = rotY + 0.16;
          root.add(top);
          groundToY(top, topY);
          freezeStaticSubtree(top);
          registerCullable(top, p.x, p.z, 36, 24);
          top.updateMatrixWorld(true);
          _groundBox.setFromObject(top);
          topY = _groundBox.isEmpty() ? topY + asset.size.y * scale * 0.92 : _groundBox.max.y;
        }
        if (withCrt && pack.models.crt_monitor) {
          const crtAsset = pack.models.crt_monitor;
          const crtScale = 0.46 / Math.max(0.1, crtAsset.size.y);
          const crt = cloneNormalizedModel(crtAsset, crtScale);
          crt.position.set(p.x + (stacked ? 0.04 : 0), topY, p.z + (stacked ? -0.02 : 0));
          crt.rotation.y = rotY + (stacked ? 0.24 : -0.18);
          root.add(crt);
          groundToY(crt, topY);
          freezeStaticSubtree(crt);
          registerCullable(crt, p.x, p.z, 28, 18);
        }
      });
      if (withDrum) {
        const dPos = localToWorld(p.x, p.z, rotY, hx + 0.48, 0.05);
        placeBarrel(dPos.x, dPos.z, rotY + 0.5, 1.06);
      }
      const cbPos = localToWorld(p.x, p.z, rotY, -(hx + 0.22), 0.18);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.crowbar;
        if (!asset) return;
        const cb = cloneNormalizedModel(asset, 1.18);
        cb.position.set(cbPos.x, 0, cbPos.z);
        cb.rotation.set(Math.PI / 2, 0, rotY + 0.35);
        root.add(cb);
        groundToY(cb, 0);
        freezeStaticSubtree(cb);
        registerCullable(cb, cbPos.x, cbPos.z, 20, 13);
      });
    };

    // Vignette 4: Night Watch Burn-Barrel Post (lit barrel stove + crate + jerrycan + rusted trash can)
    const addWatchPost = (wx: number, wz: number, rotY: number, lit: boolean) => {
      if (!safeClear(wx, wz, 0.36, 0.36)) return;
      addGroundShadow(wx, wz, 1.32, 1.32);
      addCollider(wx, wz, 0.36, 0.36);
      if (lit) {
        animatedLights.push({
          x: wx,
          y: 1.38,
          z: wz,
          color: 0xff6a20,
          distance: 10.5,
          currentIntensity: 15,
          currentColor: 0xff6a20,
          kind: 'furnace',
          baseIntensity: 15,
          flickerSpeed: 3.6,
          flickerSeed: wx * 0.19 + wz * 0.27,
        });
      }
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.barrel_stove;
        if (!asset) return;
        const st = cloneNormalizedModel(asset, 1.16);
        st.position.set(wx, 0, wz);
        st.rotation.y = rotY;
        if (lit) {
          const emberBed = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.24, 0.21, 0.14, 12)),
            stoveEmberMat,
          );
          emberBed.position.y = 0.62;
          st.add(emberBed);
        }
        root.add(st);
        freezeStaticSubtree(st);
        registerCullable(st, wx, wz, 34, 22);
      });
      const crPos = localToWorld(wx, wz, rotY, 0.92, -0.18);
      if (safeClear(crPos.x, crPos.z, 0.52, 0.3)) {
        addGroundShadow(crPos.x, crPos.z, 1.45, 1.0);
        addRotCollider(crPos.x, crPos.z, 0.5, 0.28, rotY - 0.25);
        modelUpgradeHooks.push((pack) => {
          const asset = pack.models.wooden_crate;
          if (!asset) return;
          const cr = cloneNormalizedModel(asset, 1.24);
          cr.position.set(crPos.x, 0, crPos.z);
          cr.rotation.y = rotY - 0.25;
          root.add(cr);
          freezeStaticSubtree(cr);
          registerCullable(cr, crPos.x, crPos.z, 34, 22);
        });
      }
      const jcPos = localToWorld(wx, wz, rotY, -0.68, 0.26);
      placeJerrycan(jcPos.x, jcPos.z, rotY + 0.55, false, 1.1);
    };

    // --- Place Cohesive Bays Per Zone (central chase lanes kept 100% open!) ---

    // 1. Exterior South Gate Courtyard (symmetric guard framing under gooseneck street lamps)
    addWatchPost(map.gate.x + 5.8, map.gate.z + 8.6, 0.4, true);
    addWatchPost(map.gate.x - 6.0, map.gate.z + 11.8, -0.7, true);
    {
      const gx = map.gate.x - 5.8;
      const gz = map.gate.z + 6.8;
      addGroundShadow(gx, gz, 1.65, 1.25);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.portable_generator;
        if (!asset) return;
        const g = cloneNormalizedModel(asset, 1.42);
        g.position.set(gx, 0, gz);
        g.rotation.y = 0.6;
        root.add(g);
        registerCullable(g, gx, gz, 42, 30);
      });
      placeJerrycan(gx + 0.95, gz + 0.32, 0.3, false, 1.14);
      placeJerrycan(gx + 0.66, gz - 0.42, -0.5, true, 1.1);
      placeToolCluster(gx - 0.45, gz + 0.72, 0.45, true);
    }

    // 2. Южная проходная (South Lobby — grounded entry vignette flanking trench & doors)
    addGeneratorBay(12.2, 29.0, 0.15, 1.38);
    {
      const wp = map.cellToWorld(16.3, 27.9);
      addWatchPost(wp.x, wp.z, -2.3, true);
    }
    addMaintenanceBay(10.61, 31.2, Math.PI / 2, true, false, 1, true);
    addMaintenanceBay(0.61, 21.6, Math.PI / 2, false, true, -1);

    // 3. Главный цех (Main Hall — clear central crane avenue; bays anchored flush to outer walls)
    addGeneratorBay(17.1, 13.4, -Math.PI / 2, 1.42);
    {
      const wp = map.cellToWorld(12.1, 13.4);
      addWatchPost(wp.x, wp.z, 0.65, true);
    }
    addCrateStorageBay(17.0, 22.0, -0.18, 1.38, true, true);
    addCrateStorageBay(12.1, 21.8, 0.22, 1.35, true, false);
    addMaintenanceBay(22.6, 10.61, 0, false, false, 1);
    addMaintenanceBay(24.5, 10.61, 0, true, true, -1, true);

    // 4. Подстанция (Substation — twin backup diesel bays + wall-flush breaker tool station)
    addGeneratorBay(12.1, 3.3, 0.12, 1.42);
    addGeneratorBay(17.4, 5.2, -Math.PI / 2, 1.36);
    addMaintenanceBay(12.2, 0.61, 0, true, false, 1, true);
    {
      const brTools = map.cellToWorld(14.3, 2.7);
      placeToolCluster(brTools.x, brTools.z, 0.35, true);
    }

    // 5. Насосная станция (Pump Station)
    addGeneratorBay(6.6, 5.0, -0.45, 1.38);
    {
      const pt = map.cellToWorld(4.3, 5.8);
      placeToolCluster(pt.x, pt.z, -0.5, true);
    }

    // 6. Котельная (Boiler Room — maintenance bay snapped flush to solid West brick wall!)
    addGeneratorBay(2.5, 12.1, 0.35, 1.4);
    {
      const wp = map.cellToWorld(3.5, 17.6);
      addWatchPost(wp.x, wp.z, 1.1, true);
    }
    addMaintenanceBay(0.61, 16.5, Math.PI / 2, false, true, -1);
    {
      const bt = map.cellToWorld(4.3, 19.2);
      placeToolCluster(bt.x, bt.z, 0.55, true);
    }

    // 7. Склад металла & РМЦ (Storage & Repair Workshop)
    addCrateStorageBay(22.6, 5.8, 0.12, 1.42, true, true);
    addCrateStorageBay(26.4, 3.2, -0.25, 1.38, true, true);
    addCrateStorageBay(27.2, 7.6, 0.42, 1.35, false, false, true);
    addGeneratorBay(26.2, 13.0, -0.45, 1.36);
    {
      const wp = map.cellToWorld(25.5, 17.9);
      addWatchPost(wp.x, wp.z, 0.85, true);
    }
    addMaintenanceBay(28.39, 11.7, -Math.PI / 2, true, true, 1);

    // 8. Узел КИПиА (Puzzle Wing — wall-flush instrumentation room, no open burning barrel or floating white box!)
    addGeneratorBay(ex(32.1), 19.3, 0.0, 1.32);
    addCrateStorageBay(ex(34.5), 20.8, 0.0, 1.28, true, false, true);
    addMaintenanceBay(ex(30.61), 18.2, Math.PI / 2, false, false, 1);
    {
      const vt1 = map.cellToWorld(ex(33.6), 13.0);
      const vt2 = map.cellToWorld(ex(35.6), 13.0);
      placeToolCluster(vt1.x, vt1.z, -0.2, true);
      placeToolCluster(vt2.x, vt2.z, 0.4, false);
    }

    // 9. Слесарный цех (Fitters — perimeter wall-flush bays away from workbench rows)
    addMaintenanceBay(ex(42.61), 5.2, Math.PI / 2, true, true, 1, true);
    addCrateStorageBay(ex(55.4), 7.6, -Math.PI / 2, 1.32, true, false);

    // 10. Токарный цех (Lathe Hall — clean perimeter wall-flush support bays)
    addMaintenanceBay(ex(42.61), 14.2, Math.PI / 2, false, false, -1);
    addGeneratorBay(ex(55.2), 16.5, -Math.PI / 2, 1.32);

    // 11. Прессово-термический зал (Press Hall — keep pressConsole & press lane 100% clear!)
    addGeneratorBay(ex(55.2), 24.4, -0.25, 1.34);
    addCrateStorageBay(ex(53.8), 30.7, -0.08, 1.32, true, true);
    addMaintenanceBay(ex(56.39), 25.4, -Math.PI / 2, false, true, -1);
    {
      const prTools = map.cellToWorld(ex(48.0), 29.8);
      placeToolCluster(prTools.x, prTools.z, -0.35, true);
    }

    // --- MASSIVE TEXTURED LANDMARK MACHINERY (filling large empty hall interiors, zero tiny barrels!) ---
    const HEAVY_MACHINE_HALF_EXTENTS: Record<'cnc' | 'mill' | 'grinder' | 'shear', [number, number]> = {
      cnc: [2.02, 1.24],
      mill: [1.22, 1.06],
      grinder: [1.88, 0.86],
      shear: [1.84, 0.92],
    };
    const placeHeavyMachine = (
      kind: 'cnc' | 'mill' | 'grinder' | 'shear',
      cx: number,
      cz: number,
      rotY: number,
    ) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const [estHw, estHd] = HEAVY_MACHINE_HALF_EXTENTS[kind];
      const checkHx = isRot ? estHd : estHw;
      const checkHz = isRot ? estHw : estHd;
      if (!safeClear(p.x, p.z, checkHx + 0.35, checkHz + 0.35)) return;
      const built =
        kind === 'cnc'
          ? buildCncCenter(machineCtx)
          : kind === 'mill'
          ? buildVerticalMill(machineCtx)
          : kind === 'grinder'
          ? buildSurfaceGrinder(machineCtx)
          : buildHydraulicShear(machineCtx);
      built.group.position.set(p.x, 0, p.z);
      built.group.rotation.y = rotY;
      root.add(built.group);
      freezeStaticSubtree(built.group);
      registerCullable(built.group, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, checkHx * 2.45, checkHz * 2.45);
      addRotCollider(p.x, p.z, built.hw, built.hd, rotY);
    };

    const addHvSwitchgearBay = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.0;
      const hd = 0.72;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.24, 1.38)), mats.hazard);
      base.position.y = 0.12;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 2.55, 1.24)), machineGreenMat);
      body.position.y = 1.5;
      const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.06, 0.2, 1.42)), mats.steelDark);
      hood.position.y = 2.86;
      g.add(base, body, hood);
      for (const sx of [-1.25, 0, 1.25]) {
        const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 2.15, 0.06)), mats.steelRusted);
        door.position.set(sx, 1.5, 0.64);
        const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14)), gaugeFaceMat);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(sx, 2.08, 0.68);
        const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.09)), chromeMat);
        handle.position.set(sx + 0.36, 1.42, 0.69);
        const ins = new THREE.Mesh(hvInsulatorGeo, ceramicMat);
        ins.scale.set(0.65, 0.85, 0.65);
        ins.position.set(sx, 2.94, -0.1);
        g.add(door, dial, handle, ins);
      }
      const busbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.09, 0.12)), copperMat);
      busbar.position.set(0, 3.82, -0.1);
      g.add(busbar);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, isRot ? 2.1 : 4.7, isRot ? 4.7 : 2.1);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const addHeavySteelStockRack = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.3;
      const hd = 0.85;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      for (const lx of [-2.1, 0, 2.1]) {
        for (const lz of [-0.65, 0.65]) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.65, 0.16)), mats.steelDark);
          post.position.set(lx, 1.825, lz);
          g.add(post);
        }
      }
      for (const sy of [0.85, 1.95, 3.05]) {
        const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.1, 1.48)), mats.steelRusted);
        deck.position.y = sy;
        g.add(deck);
        const beam = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.1, 0.34, 0.62)),
          sy < 1.5 ? mats.woodPlank : mats.steelDark,
        );
        beam.position.set(0, sy + 0.22, -0.2);
        const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 4.0, 10)), mats.pipeCool);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0.05, sy + 0.2, 0.38);
        g.add(beam, pipe);
      }
      const hazBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.58, 0.14, 1.56)), mats.hazard);
      hazBand.position.y = 0.07;
      g.add(hazBand);
      // Crossed diagonal steel X-bracing struts & upper crate cargo
      for (const side of [-1, 1]) {
        const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 3.85, 0.06)), mats.steelDark);
        brace.position.set(0, 1.92, side * 0.68);
        brace.rotation.z = side * 0.88;
        g.add(brace);
      }
      for (const cxOff of [-1.25, 1.15]) {
        const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.62, 0.78)), mats.woodPlank);
        crate.position.set(cxOff, 2.31, 0.05);
        g.add(crate);
      }
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, isRot ? 2.4 : 5.2, isRot ? 5.2 : 2.4);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const addHorizontalVesselSkid = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.45;
      const hd = 0.95;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.2, 1.8)), mats.steelDark);
      base.position.y = 0.1;
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 4.1, 16)), machineGreenMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.y = 1.48;
      const capL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.86, 12, 10)), mats.steelRusted);
      capL.position.set(-2.05, 1.48, 0);
      const capR = capL.clone();
      capR.position.x = 2.05;
      const band1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.055, 8, 16)), mats.hazard);
      band1.rotation.y = Math.PI / 2;
      band1.position.set(-1.15, 1.48, 0);
      const band2 = band1.clone();
      band2.position.x = 1.15;
      const saddleL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.95, 1.5)), mats.steelDark);
      saddleL.position.set(-1.25, 0.62, 0);
      const saddleR = saddleL.clone();
      saddleR.position.x = 1.25;
      const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.04, 8, 14)), valveRedMat);
      wheel.position.set(1.65, 2.38, 0.42);
      const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12)), gaugeFaceMat);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(-0.2, 2.48, 0.48);
      // Bolted end manway flange + vertical pressure relief riser
      const manway = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 12)), mats.steelDark);
      manway.rotation.z = Math.PI / 2;
      manway.position.set(-2.82, 1.48, 0);
      const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8)), mats.pipeWarm);
      riser.position.set(-0.85, 3.65, -0.15);
      const elbow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.24)), mats.steelDark);
      elbow.position.set(-0.85, 2.34, -0.15);
      g.add(base, tank, capL, capR, band1, band2, saddleL, saddleR, wheel, dial, manway, riser, elbow);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, isRot ? 2.6 : 5.4, isRot ? 5.4 : 2.6);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const createKipiaTelemetryTex = (variant: number): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 160;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#07150f';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = 'rgba(72, 198, 126, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = 16; gx < 256; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 22);
        ctx.lineTo(gx, 144);
        ctx.stroke();
      }
      for (let gy = 28; gy < 148; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(10, gy);
        ctx.lineTo(246, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = '#53e89a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 12; x <= 244; x += 4) {
        const t = x / 24 + variant * 1.4;
        const y =
          variant === 1
            ? 84 + Math.sin(t * 2.1) * 24 + Math.cos(t * 5.2) * 8
            : variant === 2
              ? 90 - Math.abs(Math.sin(t * 1.3)) * 42 + ((x % 32) < 4 ? -12 : 0)
              : 86 + Math.sin(t * 1.8) * 20 + Math.sin(t * 4.4) * 10;
        if (x === 12) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#6df5aa';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(
        variant === 0 ? 'КОНТУР-1  ДАВЛ 4.2 МПа' : variant === 1 ? 'ИЗОЛЯТОР  380В  НОРМА' : 'НАГРЕВ   184°C  [АВАР]',
        12,
        16,
      );
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      for (let y = 0; y < 160; y += 4) ctx.fillRect(0, y, 256, 1);
      ctx.strokeStyle = '#2d8254';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 156);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      signTextures.push(tex);
      return tex;
    };

    const addKipiaInstrumentIsland = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.15;
      const hd = 0.85;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 0.16, 1.65)), mats.hazard);
      curb.position.y = 0.08;
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 1.2, 1.32)), mats.steelDark);
      plinth.position.y = 0.76;
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.92, 0.72)), mats.steelRusted);
      desk.position.y = 1.78;
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.02, 0.14, 0.88)), mats.steelDark);
      top.position.y = 2.28;
      g.add(curb, plinth, desk, top);
      const xs = [-1.25, 0, 1.25];
      xs.forEach((sx, idx) => {
        const crtTex = createKipiaTelemetryTex(idx);
        const crtMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: crtTex,
            emissive: new THREE.Color(idx === 2 ? 0xffb36b : 0x52d48c),
            emissiveMap: crtTex,
            emissiveIntensity: 0.95,
            roughness: 0.25,
            metalness: 0.12,
          }),
        );
        const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.64, 0.04)), mats.steelDark);
        bezel.position.set(sx, 1.78, 0.365);
        const bezelBack = bezel.clone();
        bezelBack.position.z = -0.365;
        const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.56)), crtMat);
        scr.position.set(sx, 1.78, 0.39);
        const scrBack = scr.clone();
        scrBack.position.z = -0.39;
        scrBack.rotation.y = Math.PI;
        const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12)), gaugeFaceMat);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(sx, 1.12, 0.68);
        const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.8, 8)), copperMat);
        pipe.position.set(sx * 0.72, 4.18, 0);
        // Sloped front/back control button tray with rotary knobs
        const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.14, 0.24)), mats.steelDark);
        tray.position.set(sx, 1.38, 0.56);
        tray.rotation.x = 0.42;
        const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 8)), idx === 2 ? valveRedMat : chromeMat);
        knob.position.set(sx - 0.22, 1.44, 0.58);
        const knob2 = knob.clone();
        knob2.position.x = sx + 0.22;
        g.add(bezel, bezelBack, scr, scrBack, dial, pipe, tray, knob, knob2);
      });
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, isRot ? 2.4 : 4.8, isRot ? 4.8 : 2.4);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    // 4 NEW massive textured landmark builders for truly rich hall silhouettes
    const addArcFurnace = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.55;
      const hd = 2.35;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.35 : hw + 0.35, isRot ? hw + 0.35 : hd + 0.35)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      // Heavy octagonal-style hazard plinth
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.34, 4.6)), mats.hazard);
      plinth.position.y = 0.17;
      // Refractory brick/concrete smelting drum + top domed cap
      const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.02, 2.12, 3.05, 16)), mats.wallBrick);
      drum.position.set(-0.22, 1.85, 0);
      const bandLo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.14, 0.08, 8, 18)), mats.steelDark);
      bandLo.rotation.x = Math.PI / 2;
      bandLo.position.set(-0.22, 0.85, 0);
      const bandHi = bandLo.clone();
      bandHi.position.y = 3.05;
      const dome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 2.08, 0.62, 16)), mats.steelRusted);
      dome.position.set(-0.22, 3.65, 0);
      g.add(plinth, drum, bandLo, bandHi, dome);
      // 4 vertical steel buckstay ribs clamping the furnace shell
      for (let bi = 0; bi < 4; bi++) {
        const ang = (bi * Math.PI) / 2 + Math.PI / 4;
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 3.3, 0.36)), mats.steelDark);
        rib.position.set(-0.22 + Math.cos(ang) * 2.1, 1.9, Math.sin(ang) * 2.1);
        rib.rotation.y = -ang;
        g.add(rib);
      }
      // 3 towering graphite electrode columns rising toward rafters
      for (const ex of [-0.62, 0, 0.62]) {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 2.55, 10)), mats.rubber);
        col.position.set(-0.22 + ex, 4.95, 0);
        const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10)), copperMat);
        collar.position.set(-0.22 + ex, 4.02, 0);
        g.add(col, collar);
      }
      // Glowing molten slag viewport door framed in dark steel
      const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.25, 0.28)), mats.steelDark);
      doorFrame.position.set(-0.22, 1.45, 2.04);
      const slagWindow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 0.84)), ingotGlowMat);
      slagWindow.position.set(-0.22, 1.45, 2.19);
      // Side heavy power bus-duct cabinet
      const busCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 2.95, 2.1)), mats.steelRusted);
      busCab.position.set(1.98, 1.65, -0.35);
      const busBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.28, 0.65)), copperMat);
      busBridge.position.set(1.25, 2.95, -0.2);
      g.add(doorFrame, slagWindow, busCab, busBridge);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 48, 34);
      addGroundShadow(p.x, p.z, 5.8, 5.4);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const addAssemblyConveyorLine = (cx: number, cz: number, rotY: number, length = 7.2) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = length * 0.5;
      const hd = 0.92;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      // Twin side steel frame rails + hazard bumper ends
      for (const sz of [-0.74, 0.74]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(length, 0.26, 0.14)), craneYellowMat);
        rail.position.set(0, 1.02, sz);
        g.add(rail);
      }
      for (const ex of [-hw + 0.12, hw - 0.12]) {
        const bumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.34, 1.66)), mats.hazard);
        bumper.position.set(ex, 1.02, 0);
        g.add(bumper);
      }
      // Support leg pairs along length
      const legCount = Math.max(3, Math.round(length / 2.2));
      for (let i = 0; i < legCount; i++) {
        const lx = -hw + 0.55 + (i / (legCount - 1)) * (length - 1.1);
        for (const sz of [-0.7, 0.7]) {
          const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.96, 0.14)), mats.steelDark);
          leg.position.set(lx, 0.48, sz);
          g.add(leg);
        }
        const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.44)), mats.steelDark);
        cross.position.set(lx, 0.32, 0);
        g.add(cross);
      }
      // Steel conveyor rollers
      const rollerCount = Math.max(8, Math.round(length * 1.6));
      for (let i = 0; i < rollerCount; i++) {
        const rx = -hw + 0.35 + (i / (rollerCount - 1)) * (length - 0.7);
        const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 1.38, 8)), chromeMat);
        roller.rotation.x = Math.PI / 2;
        roller.position.set(rx, 1.02, 0);
        g.add(roller);
      }
      // Overhead sensor / inspection gantry arch straddling the midpoint
      for (const sz of [-0.88, 0.88]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.55, 0.18)), mats.steelDark);
        post.position.set(0, 1.275, sz);
        g.add(post);
      }
      const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 1.98)), machineGreenMat);
      header.position.set(0, 2.58, 0);
      const warnStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.12, 2.02)), mats.hazard);
      warnStrip.position.set(0, 2.34, 0);
      g.add(header, warnStrip);
      // Heavy industrial cargo crates / steel billets resting on rollers
      const c1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.76, 1.04)), mats.woodPlank);
      c1.position.set(-hw * 0.46, 1.46, 0.04);
      const c2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.54, 0.92)), mats.steelRusted);
      c2.position.set(hw * 0.44, 1.35, -0.05);
      const billet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 1.12, 10)), mats.pipeCool);
      billet.rotation.z = Math.PI / 2;
      billet.position.set(0.15, 1.28, 0);
      g.add(c1, c2, billet);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 46, 32);
      addGroundShadow(p.x, p.z, isRot ? 2.4 : length + 0.8, isRot ? length + 0.8 : 2.4);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const addCompressorSkid = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.45;
      const hd = 1.22;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.3 : hw + 0.3, isRot ? hw + 0.3 : hd + 0.3)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      // Structural skid frame
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.24, 2.35)), mats.hazard);
      base.position.y = 0.12;
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.18, 2.15)), mats.steelDark);
      deck.position.y = 0.32;
      // Twin-stage horizontal air receiver tank behind compressor heads
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 3.8, 14)), machineGreenMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(0, 1.18, -0.45);
      const capL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 10, 8)), mats.steelRusted);
      capL.position.set(-1.9, 1.18, -0.45);
      const capR = capL.clone();
      capR.position.x = 1.9;
      // Electric drive motor + caged flywheel guard on front
      const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 1.25, 14)), mats.steelDark);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-1.25, 0.94, 0.56);
      const flywheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.18, 16)), craneYellowMat);
      flywheel.rotation.x = Math.PI / 2;
      flywheel.position.set(0.05, 1.08, 0.95);
      // Twin finned vertical compressor cylinders + copper intercooler pipes
      for (const bx of [0.65, 1.48]) {
        const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 1.22, 12)), mats.steelRusted);
        cyl.position.set(bx, 1.02, 0.52);
        const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.24, 0.66)), mats.steelDark);
        head.position.set(bx, 1.72, 0.52);
        const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.98, 8)), copperMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(bx, 1.62, 0.02);
        g.add(cyl, head, pipe);
      }
      const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12)), gaugeFaceMat);
      gauge.rotation.x = Math.PI / 2;
      gauge.position.set(0.0, 2.02, -0.02);
      const relief = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 8)), mats.pipeWarm);
      relief.position.set(-1.2, 2.55, -0.45);
      const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.036, 8, 12)), valveRedMat);
      valve.position.set(1.6, 2.02, -0.45);
      g.add(base, deck, tank, capL, capR, motor, flywheel, gauge, relief, valve);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 46, 32);
      addGroundShadow(p.x, p.z, isRot ? 3.0 : 5.4, isRot ? 5.4 : 3.0);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    const addKipiaWallConsole = (cx: number, cz: number, rotY: number) => {
      const p = map.cellToWorld(cx, cz);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = 2.05;
      const hd = 0.72;
      if (!safeClear(p.x, p.z, isRot ? hd + 0.25 : hw + 0.25, isRot ? hw + 0.25 : hd + 0.25)) return;
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rotY;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.2, 1.32)), mats.hazard);
      base.position.y = 0.1;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.96, 2.45, 1.1)), machineGreenMat);
      body.position.y = 1.42;
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.12, 0.18, 1.28)), mats.steelDark);
      crown.position.y = 2.74;
      g.add(base, body, crown);
      [-1.24, 0, 1.24].forEach((sx, idx) => {
        const crtTex = createKipiaTelemetryTex(idx);
        const crtMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: crtTex,
            emissive: new THREE.Color(idx === 2 ? 0xffb36b : 0x52d48c),
            emissiveMap: crtTex,
            emissiveIntensity: 0.9,
            roughness: 0.24,
            metalness: 0.12,
          }),
        );
        const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.68, 0.05)), mats.steelDark);
        bezel.position.set(sx, 1.92, 0.56);
        const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.56)), crtMat);
        scr.position.set(sx, 1.92, 0.59);
        const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12)), gaugeFaceMat);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(sx - 0.25, 1.25, 0.57);
        const dial2 = dial.clone();
        dial2.position.x = sx + 0.25;
        const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 8)), copperMat);
        riser.position.set(sx * 0.85, 4.7, -0.15);
        g.add(bezel, scr, dial, dial2, riser);
      });
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 44, 30);
      addGroundShadow(p.x, p.z, isRot ? 2.1 : 4.7, isRot ? 4.7 : 2.1);
      addRotCollider(p.x, p.z, hw, hd, rotY);
    };

    // Non-blocking overhead double-girder bridge cranes for massive vertical hall silhouettes
    const addOverheadBridgeCrane = (
      cxCenter: number,
      czCenter: number,
      spanCells: number,
      yBeam: number,
      alongX: boolean,
      trolleyOffset = 0.22,
    ) => {
      const p = map.cellToWorld(cxCenter, czCenter);
      const span = spanCells * CELL_SIZE;
      const g = new THREE.Group();
      g.position.set(p.x, yBeam, p.z);
      if (!alongX) g.rotation.y = Math.PI / 2;
      // Twin massive yellow box girders spanning the entire hall width
      for (const gz of [-0.55, 0.55]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.58, 0.34)), craneYellowMat);
        beam.position.set(0, 0, gz);
        const hazardRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.14, 0.38)), mats.hazard);
        hazardRail.position.set(0, -0.26, gz);
        g.add(beam, hazardRail);
      }
      // End carriage trucks resting on continuous wall-anchored steel runway rail segments
      for (const ex of [-span * 0.5 + 0.35, span * 0.5 - 0.35]) {
        const truck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.66, 1.85)), mats.steelDark);
        truck.position.set(ex, 0.18, 0);
        const runwayRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 8.6)), mats.steelRusted);
        runwayRail.position.set(ex, -0.32, 0);
        const railCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.08, 8.6)), chromeMat);
        railCap.position.set(ex, -0.12, 0);
        g.add(truck, runwayRail, railCap);
      }
      // Hoist trolley crab + twin steel cables + heavy hazard hook block (high overhead, never blocks player)
      const tx = span * trolleyOffset;
      const crab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.62, 1.38)), mats.steelRusted);
      crab.position.set(tx, 0.52, 0);
      const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 12)), mats.steelDark);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(tx, 0.18, 0);
      const cableLen = Math.max(1.2, yBeam - 4.15);
      for (const cz of [-0.16, 0.16]) {
        const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, cableLen, 6)), chromeMat);
        cable.position.set(tx, -0.15 - cableLen * 0.5, cz);
        g.add(cable);
      }
      const hookBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.52, 0.42)), mats.hazard);
      hookBlock.position.set(tx, -0.15 - cableLen, 0);
      const hookCurve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.045, 6, 10, Math.PI * 1.4)), mats.steelDark);
      hookCurve.position.set(tx, -0.62 - cableLen, 0);
      hookCurve.rotation.z = Math.PI;
      g.add(crab, drum, hookBlock, hookCurve);
      root.add(g);
      freezeStaticSubtree(g);
      registerCullable(g, p.x, p.z, 64, 46);
    };

    // Place verified massive machinery & landmark structures across EVERY large factory wing
    // 1. Узел КИПиА (puzzle_wing)
    addKipiaInstrumentIsland(ex(36.2), 17.6, 0);
    addHeavySteelStockRack(ex(31.8), 17.6, Math.PI / 2);
    addKipiaWallConsole(ex(38.6), 14.6, -Math.PI / 2);
    addKipiaWallConsole(ex(32.8), 14.8, 0);
    addCompressorSkid(ex(36.2), 14.0, 0);

    // 2. Главный цех (main_hall — clearly framed on BOTH flanks, keeping spawn & drop hatch completely clear!)
    placeHeavyMachine('cnc', 11.4, 14.0, Math.PI / 2);
    placeHeavyMachine('mill', 17.6, 14.0, -Math.PI / 2);
    placeHeavyMachine('grinder', 11.4, 19.2, Math.PI / 2);
    placeHeavyMachine('shear', 17.6, 19.2, -Math.PI / 2);
    addHvSwitchgearBay(11.6, 11.0, Math.PI / 2);
    addHvSwitchgearBay(17.4, 11.0, -Math.PI / 2);

    // 3. Компрессорная (compressor)
    placeHeavyMachine('cnc', -4.2, 13.0, Math.PI / 2);
    placeHeavyMachine('shear', -6.8, 19.6, Math.PI);
    placeHeavyMachine('mill', -5.4, 16.4, -Math.PI / 2);
    addCompressorSkid(-8.2, 14.2, 0);
    addCompressorSkid(-4.2, 19.2, Math.PI);
    addHeavySteelStockRack(-10.8, 16.4, Math.PI / 2);

    // 4. Гараж и погрузка (garage)
    addHeavySteelStockRack(-8.8, 2.4, 0);
    placeHeavyMachine('shear', -4.2, 5.4, -Math.PI / 2);
    addHorizontalVesselSkid(-10.8, 4.8, Math.PI / 2);
    addAssemblyConveyorLine(-6.2, 2.4, 0, 6.4);
    placeHeavyMachine('mill', -6.2, 7.2, 0);

    // 5. РМЦ (rmc — keep central z=14.5..17.2 chase lane wide open for sprinting to Узел КИПиА!)
    placeHeavyMachine('cnc', 23.2, 13.2, 0);
    placeHeavyMachine('grinder', 25.2, 12.2, Math.PI);
    placeHeavyMachine('mill', 21.8, 17.6, Math.PI / 2);
    addAssemblyConveyorLine(24.8, 19.8, 0, 6.0);
    addHeavySteelStockRack(21.8, 20.6, 0);

    // 6. Склад металла (storage)
    addHeavySteelStockRack(23.2, 3.4, 0);
    addAssemblyConveyorLine(25.0, 6.6, 0, 6.0);

    // 7. Котельная (boiler) & Насосная (pump)
    addHorizontalVesselSkid(7.4, 19.4, Math.PI / 2);
    addCompressorSkid(7.6, 15.8, Math.PI / 2);
    addHorizontalVesselSkid(5.2, 21.0, 0);
    placeHeavyMachine('cnc', 7.6, 8.2, -Math.PI / 2);
    addCompressorSkid(3.4, 7.0, 0);

    // 8. Лаборатория ОТК (otk_lab)
    placeHeavyMachine('grinder', 4.2, -6.2, 0);
    addHeavySteelStockRack(-5.4, -3.8, 0);
    addKipiaWallConsole(0.2, -3.8, Math.PI);
    addKipiaInstrumentIsland(-3.2, -5.2, 0);
    addKipiaWallConsole(3.2, -3.0, Math.PI);

    // 9. Столовая №13 (canteen) & Диспетчерская (dispatch)
    addHeavySteelStockRack(28.2, -3.0, 0);
    addKipiaWallConsole(32.0, -4.0, -Math.PI / 2);
    addKipiaInstrumentIsland(-9.0, 25.4, 0);
    addKipiaWallConsole(-3.2, 27.0, -Math.PI / 2);
    addHvSwitchgearBay(-9.8, 29.0, 0);
    addAssemblyConveyorLine(-4.2, 29.2, 0, 6.4);

    // 10. Подстанция (substation)
    addHvSwitchgearBay(11.8, 2.2, 0);
    addHvSwitchgearBay(17.0, 2.2, 0);
    addCompressorSkid(14.5, 4.2, 0);

    // 11. Слесарный (fitters)
    placeHeavyMachine('cnc', ex(44.2), 6.8, Math.PI / 2);
    addAssemblyConveyorLine(ex(48.2), 6.2, 0, 7.2);
    addCompressorSkid(ex(52.4), 6.2, 0);
    addHeavySteelStockRack(ex(44.2), 3.8, Math.PI / 2);

    // 12. Токарный (lathe)
    placeHeavyMachine('mill', ex(44.2), 17.6, Math.PI / 2);
    addAssemblyConveyorLine(ex(48.2), 14.4, 0, 7.2);
    addAssemblyConveyorLine(ex(48.2), 19.4, 0, 7.2);
    addAssemblyConveyorLine(ex(52.6), 17.0, Math.PI / 2, 6.4);
    addHeavySteelStockRack(ex(55.2), 13.4, Math.PI / 2);

    // 13. Прессово-термический зал (press_hall)
    placeHeavyMachine('shear', ex(45.2), 24.4, 0);
    placeHeavyMachine('cnc', ex(45.2), 29.8, Math.PI);
    addArcFurnace(ex(52.0), 26.8, -Math.PI / 2);
    addAssemblyConveyorLine(ex(49.2), 24.2, 0, 6.8);
    addHeavySteelStockRack(ex(48.4), 30.0, 0);
    addCompressorSkid(ex(53.0), 29.6, Math.PI);

    // 14. Литейный пролёт (foundry)
    placeHeavyMachine('shear', ex(60.8), 9.2, Math.PI);
    placeHeavyMachine('mill', ex(70.2), 3.6, -Math.PI / 2);
    addArcFurnace(ex(62.5), 4.6, 0);
    addArcFurnace(ex(69.2), 8.6, Math.PI);
    addAssemblyConveyorLine(ex(64.4), 9.8, 0, 7.2);
    addHeavySteelStockRack(ex(69.0), 5.8, Math.PI / 2);
    addHorizontalVesselSkid(ex(60.4), 6.2, Math.PI / 2);

    // 15. Инструментальная (tool_crib)
    placeHeavyMachine('cnc', ex(64.4), 19.6, Math.PI);
    addHeavySteelStockRack(ex(61.2), 15.6, Math.PI / 2);
    addAssemblyConveyorLine(ex(66.2), 15.8, 0, 7.2);
    placeHeavyMachine('mill', ex(69.4), 19.4, -Math.PI / 2);
    addHeavySteelStockRack(ex(69.2), 15.0, Math.PI / 2);
    placeHeavyMachine('grinder', ex(62.2), 19.2, Math.PI / 2);

    // 16. Венткамера (vent_hall) & Сектор-0 (secret_archive)
    addHorizontalVesselSkid(ex(47.4), -2.2, 0);
    addCompressorSkid(ex(52.8), -3.8, 0);
    addHorizontalVesselSkid(ex(55.6), -4.4, Math.PI / 2);
    addCompressorSkid(ex(49.8), -4.4, 0);
    addKipiaWallConsole(ex(36.0), 27.2, 0);
    addKipiaInstrumentIsland(ex(35.0), 24.4, 0);

    // Overhead double-girder bridge cranes across high-ceiling halls (non-blocking!)
    addOverheadBridgeCrane(14.5, 16.0, 8.2, 8.2, true, -0.18);
    addOverheadBridgeCrane(14.5, 12.6, 8.2, 8.2, true, 0.22);
    addOverheadBridgeCrane(ex(35.5), 16.2, 9.6, 5.55, true, 0.24);
    addOverheadBridgeCrane(ex(49.5), 6.2, 13.0, 5.55, true, 0.16);
    addOverheadBridgeCrane(ex(49.5), 16.6, 13.0, 5.55, true, -0.22);
    addOverheadBridgeCrane(ex(49.5), 27.0, 13.0, 5.55, true, 0.14);
    addOverheadBridgeCrane(ex(65.5), 6.5, 13.2, 5.55, true, -0.12);
    addOverheadBridgeCrane(-7.5, 16.0, 9.6, 5.55, true, 0.2);
    addOverheadBridgeCrane(ex(65.0), 17.0, 12.2, 5.55, true, -0.26);
    addOverheadBridgeCrane(-6.0, 27.2, 11.4, 5.55, true, 0.18);

    // Wall-mounted Soviet power boxes flanking key doors, breaker, relays & maintenance bays
    const isClearOfWallFixtures = (x: number, z: number, minDist = 2.6) => {
      for (const cl of map.puzzleClues) {
        if (Math.hypot(x - cl.x, z - cl.z) < minDist) return false;
      }
      for (const rl of map.relays) {
        if (Math.hypot(x - rl.x, z - rl.z) < minDist) return false;
      }
      for (const lk of map.lockers) {
        if (Math.hypot(x - lk.x, z - lk.z) < 2.1) return false;
      }
      if (Math.hypot(x - map.breaker.x, z - map.breaker.z) < 2.4) return false;
      return true;
    };
    const extraPowerBoxes: Array<{ x: number; z: number; y: number; rotY: number }> = [
      { x: 10.5 * CELL_SIZE + 0.04, z: 29.8 * CELL_SIZE, y: 1.55, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.04, z: 30.8 * CELL_SIZE, y: 1.55, rotY: -Math.PI / 2 },
      { x: 13.0 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.04, y: 1.62, rotY: 0 },
      { x: 16.0 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.04, y: 1.62, rotY: 0 },
      { x: 0.5 * CELL_SIZE + 0.04, z: 18.1 * CELL_SIZE, y: 1.55, rotY: Math.PI / 2 },
      { x: 28.5 * CELL_SIZE - 0.04, z: 18.2 * CELL_SIZE, y: 1.55, rotY: -Math.PI / 2 },
      // Moved away from clue_1 plaque (30.5, 13.0) to clear wall south of doorway!
      { x: ex(30.5) * CELL_SIZE + 0.04, z: 18.0 * CELL_SIZE, y: 1.6, rotY: Math.PI / 2 },
      { x: ex(40.5) * CELL_SIZE - 0.04, z: 14.0 * CELL_SIZE, y: 1.6, rotY: -Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.04, z: 17.5 * CELL_SIZE, y: 1.58, rotY: Math.PI / 2 },
      { x: ex(56.5) * CELL_SIZE - 0.04, z: 25.0 * CELL_SIZE, y: 1.62, rotY: -Math.PI / 2 },
      { x: ex(56.5) * CELL_SIZE - 0.04, z: 28.0 * CELL_SIZE, y: 1.62, rotY: -Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.04, z: 26.2 * CELL_SIZE, y: 1.58, rotY: Math.PI / 2 },
    ];
    for (const pbDef of extraPowerBoxes) {
      if (!hasSolidWallBehind(pbDef.x, pbDef.z, pbDef.rotY, 0.45)) continue;
      if (!isClearOfWallFixtures(pbDef.x, pbDef.z)) continue;
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.power_box;
        if (!asset) return;
        const scale = 1.75;
        const pb = cloneNormalizedModel(asset, scale);
        const fwd = (asset.size.z * scale) * 0.5;
        pb.position.set(
          pbDef.x + Math.sin(pbDef.rotY) * fwd,
          pbDef.y,
          pbDef.z + Math.cos(pbDef.rotY) * fwd,
        );
        pb.rotation.y = pbDef.rotY;
        root.add(pb);
        freezeStaticSubtree(pb);
        registerCullable(pb, pbDef.x, pbDef.z, 34, 22);
      });
    }

    // Industrial Caged Bulkhead Wall Lamps mounted ONLY on verified solid walls — emitting real warm tungsten light!
    const wallLampSpots: Array<{ x: number; z: number; y: number; rotY: number }> = [
      { x: 10.5 * CELL_SIZE + 0.02, z: 28.8 * CELL_SIZE, y: 3.15, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.02, z: 28.8 * CELL_SIZE, y: 3.15, rotY: -Math.PI / 2 },
      { x: 10.5 * CELL_SIZE + 0.02, z: 14.5 * CELL_SIZE, y: 3.4, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.02, z: 14.5 * CELL_SIZE, y: 3.4, rotY: -Math.PI / 2 },
      { x: 10.5 * CELL_SIZE + 0.02, z: 19.5 * CELL_SIZE, y: 3.4, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.02, z: 19.5 * CELL_SIZE, y: 3.4, rotY: -Math.PI / 2 },
      { x: 14.5 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.02, y: 3.5, rotY: 0 },
      { x: 0.5 * CELL_SIZE + 0.02, z: 16.5 * CELL_SIZE, y: 3.1, rotY: Math.PI / 2 },
      { x: 0.5 * CELL_SIZE + 0.02, z: 5.5 * CELL_SIZE, y: 3.1, rotY: Math.PI / 2 },
      { x: 28.5 * CELL_SIZE - 0.02, z: 14.0 * CELL_SIZE, y: 3.1, rotY: -Math.PI / 2 },
      { x: 28.5 * CELL_SIZE - 0.02, z: 6.0 * CELL_SIZE, y: 3.1, rotY: -Math.PI / 2 },
      { x: ex(30.5) * CELL_SIZE + 0.02, z: 14.2 * CELL_SIZE, y: 3.1, rotY: Math.PI / 2 },
      { x: ex(40.5) * CELL_SIZE - 0.02, z: 17.0 * CELL_SIZE, y: 3.1, rotY: -Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.02, z: 6.0 * CELL_SIZE, y: 3.1, rotY: Math.PI / 2 },
      { x: ex(56.5) * CELL_SIZE - 0.02, z: 16.5 * CELL_SIZE, y: 3.2, rotY: -Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.02, z: 27.5 * CELL_SIZE, y: 3.2, rotY: Math.PI / 2 },
      { x: ex(58.0) * CELL_SIZE, z: 25.5 * CELL_SIZE + 0.02, y: 2.95, rotY: 0 },
      { x: ex(59.5) * CELL_SIZE, z: 27.5 * CELL_SIZE - 0.02, y: 2.95, rotY: Math.PI },
    ];
    for (const wl of wallLampSpots) {
      if (!hasSolidWallBehind(wl.x, wl.z, wl.rotY, 0.45)) continue;
      // Add subtle warm incandescent sconce halo + floor bounce pool + live PointLight entry!
      const lx = wl.x + Math.sin(wl.rotY) * 0.52;
      const lz = wl.z + Math.cos(wl.rotY) * 0.52;
      const sconceColor = 0xffd28c;
      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: mats.softParticleTex,
          color: 0xffdfab,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(lx, wl.y - 0.04, lz);
      halo.scale.set(3.2, 3.2, 1);
      root.add(halo);
      const poolMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: mats.softParticleTex,
          color: sconceColor,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      const pool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 5.6)), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx + Math.sin(wl.rotY) * 1.15, 0.024, lz + Math.cos(wl.rotY) * 1.15);
      root.add(pool);
      animatedLights.push({
        x: lx,
        y: wl.y - 0.08,
        z: lz,
        color: sconceColor,
        distance: 15.5,
        currentIntensity: 14.5,
        currentColor: sconceColor,
        haloMat,
        poolMat,
        haloObj: halo,
        poolObj: pool,
        baseHaloOpacity: 0.46,
        basePoolOpacity: 0.22,
        kind: 'fluorescent',
        baseIntensity: 14.5,
        flickerSpeed: 0,
        flickerSeed: wl.x * 0.17 + wl.z * 0.13,
      });
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.industrial_wall_lamp;
        if (!asset) return;
        const lamp = cloneNormalizedModel(asset, 1.48);
        lamp.position.set(wl.x, wl.y, wl.z);
        lamp.rotation.y = wl.rotY;
        root.add(lamp);
        freezeStaticSubtree(lamp);
        registerCullable(lamp, wl.x, wl.z, 34, 22);
      });
    }

    // Gooseneck Industrial Street Lamps flanking the Exterior Gate Portal ONLY (skip floating open-hall spots!)
    const streetLampSpots: Array<{ x: number; z: number; y: number; rotY: number }> = [
      { x: map.gate.x - 7.62, z: map.gate.z + 15.8, y: 4.35, rotY: Math.PI / 2 },
      { x: map.gate.x + 7.62, z: map.gate.z + 15.8, y: 4.35, rotY: -Math.PI / 2 },
      { x: map.gate.x - 9.4, z: map.gate.z + 1.15, y: 4.15, rotY: 0 },
      { x: map.gate.x + 9.4, z: map.gate.z + 1.15, y: 4.15, rotY: 0 },
      { x: 10.5 * CELL_SIZE + 0.04, z: 16.5 * CELL_SIZE, y: 5.85, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.04, z: 16.5 * CELL_SIZE, y: 5.85, rotY: -Math.PI / 2 },
    ];
    for (const sl of streetLampSpots) {
      if (!hasSolidWallBehind(sl.x, sl.z, sl.rotY, 0.45)) continue;
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.street_lamp;
        if (!asset) return;
        const lamp = cloneNormalizedModel(asset, 1.28);
        lamp.position.set(sl.x, sl.y, sl.z);
        lamp.rotation.y = sl.rotY;
        root.add(lamp);
        freezeStaticSubtree(lamp);
        registerCullable(lamp, sl.x, sl.z, 42, 28);
      });
    }

    // --- Concrete Jersey Barriers (high-poly 61k tris → kept to 4 strategic exterior gate roadblock spots!) ---
    const barrierSpots: Array<{ x: number; z: number; rotY: number; scale?: number }> = [
      { x: map.gate.x - 4.6, z: map.gate.z + 14.8, rotY: 0.28, scale: 1.35 },
      { x: map.gate.x + 4.8, z: map.gate.z + 14.6, rotY: -0.32, scale: 1.35 },
      { x: map.gate.x + 7.4, z: map.gate.z + 11.4, rotY: -0.58, scale: 1.32 },
      { x: map.gate.x - 7.8, z: map.gate.z + 10.6, rotY: 0.46, scale: 1.32 },
    ];
    for (const bs of barrierSpots) {
      const sc = bs.scale ?? 1.35;
      addGroundShadow(bs.x, bs.z, 2.2 * sc * 0.72, 0.9 * sc * 0.72);
      addRotCollider(bs.x, bs.z, 0.78 * sc, 0.34 * sc, bs.rotY);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.concrete_road_barrier;
        if (!asset) return;
        const b = cloneNormalizedModel(asset, sc);
        b.position.set(bs.x, 0, bs.z);
        b.rotation.y = bs.rotY;
        root.add(b);
        groundToY(b, 0);
        freezeStaticSubtree(b);
        registerCullable(b, bs.x, bs.z, 46, 28);
      });
    }

    // --- Worn Industrial Metal Shelving Racks (wall-flush storage framing across key wings) ---
    const rackSpots: Array<{ cx: number; cz: number; rotY: number; scale?: number; withCrt?: boolean }> = [
      { cx: 11.1, cz: 27.3, rotY: Math.PI / 2, scale: 1.12 },
      { cx: 17.8, cz: 17.6, rotY: -Math.PI / 2, scale: 1.15 },
      { cx: 11.2, cz: 1.9, rotY: Math.PI / 2, scale: 1.12 },
      { cx: 2.2, cz: 1.6, rotY: 0, scale: 1.12 },
      { cx: 22.1, cz: 1.3, rotY: 0, scale: 1.18 },
      { cx: 27.7, cz: 5.1, rotY: -Math.PI / 2, scale: 1.16 },
      { cx: 38.6, cz: 20.6, rotY: -Math.PI / 2, scale: 1.12 },
      { cx: 55.5, cz: 3.1, rotY: -Math.PI / 2, scale: 1.14 },
      { cx: 55.6, cz: 28.9, rotY: -Math.PI / 2, scale: 1.14 },
    ];
    for (const rk of rackSpots) {
      const p = map.cellToWorld(rk.cx, rk.cz);
      const sc = rk.scale ?? 1.12;
      const hx = 0.46 * sc;
      const hz = 0.31 * sc;
      const checkHx = Math.abs(Math.sin(rk.rotY)) > 0.5 ? hz : hx;
      const checkHz = Math.abs(Math.sin(rk.rotY)) > 0.5 ? hx : hz;
      if (!safeClear(p.x, p.z, checkHx, checkHz, true)) continue;
      addGroundShadow(p.x, p.z, 1.35 * sc, 0.92 * sc);
      addRotCollider(p.x, p.z, hx, hz, rk.rotY);
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.worn_metal_rack;
        if (!asset) return;
        const r = cloneNormalizedModel(asset, sc);
        r.position.set(p.x, 0, p.z);
        r.rotation.y = rk.rotY;
        root.add(r);
        groundToY(r, 0);
        freezeStaticSubtree(r);
        registerCullable(r, p.x, p.z, 36, 24);
      });
    }

    // --- Wall-Mounted Soviet Fire Alarm Pull Boxes (verified solid walls, eye/chest height) ---
    const fireAlarmSpots: Array<{ x: number; z: number; y: number; rotY: number }> = [
      { x: 10.5 * CELL_SIZE + 0.03, z: 30.8 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.03, z: 27.6 * CELL_SIZE, y: 1.46, rotY: -Math.PI / 2 },
      { x: 10.5 * CELL_SIZE + 0.03, z: 16.0 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: 18.5 * CELL_SIZE - 0.03, z: 20.6 * CELL_SIZE, y: 1.46, rotY: -Math.PI / 2 },
      { x: 11.4 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.03, y: 1.46, rotY: 0 },
      { x: 0.5 * CELL_SIZE + 0.03, z: 18.4 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: 0.5 * CELL_SIZE + 0.03, z: 4.2 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: 28.5 * CELL_SIZE - 0.03, z: 8.6 * CELL_SIZE, y: 1.46, rotY: -Math.PI / 2 },
      { x: ex(30.5) * CELL_SIZE + 0.03, z: 19.6 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.03, z: 7.4 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: ex(42.5) * CELL_SIZE + 0.03, z: 15.8 * CELL_SIZE, y: 1.46, rotY: Math.PI / 2 },
      { x: ex(56.5) * CELL_SIZE - 0.03, z: 29.4 * CELL_SIZE, y: 1.46, rotY: -Math.PI / 2 },
    ];
    for (const fa of fireAlarmSpots) {
      if (!hasSolidWallBehind(fa.x, fa.z, fa.rotY, 0.45)) continue;
      if (!isClearOfWallFixtures(fa.x, fa.z, 1.9)) continue;
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.fire_alarm;
        if (!asset) return;
        const box = cloneNormalizedModel(asset, 1.85);
        box.position.set(fa.x, fa.y, fa.z);
        box.rotation.y = fa.rotY;
        root.add(box);
        freezeStaticSubtree(box);
        registerCullable(box, fa.x, fa.z, 26, 18);
      });
    }

    // --- Wall-Mounted Industrial Security Cameras (YXZ pitch-down looking into rooms/corridors) ---
    const cameraSpots: Array<{ x: number; z: number; y: number; rotY: number; pitch?: number }> = [
      { x: map.gate.x - 8.75, z: map.gate.z + 1.05, y: 3.65, rotY: 0.42, pitch: 0.28 },
      { x: 10.5 * CELL_SIZE + 0.03, z: 27.9 * CELL_SIZE, y: 3.55, rotY: Math.PI / 2 - 0.35, pitch: 0.3 },
      { x: 18.5 * CELL_SIZE - 0.03, z: 12.6 * CELL_SIZE, y: 3.85, rotY: -Math.PI / 2 - 0.35, pitch: 0.32 },
      { x: 10.5 * CELL_SIZE + 0.03, z: 21.8 * CELL_SIZE, y: 3.85, rotY: Math.PI / 2 + 0.32, pitch: 0.3 },
      { x: 17.6 * CELL_SIZE, z: 0.5 * CELL_SIZE + 0.03, y: 3.65, rotY: -0.35, pitch: 0.3 },
      { x: 0.5 * CELL_SIZE + 0.03, z: 14.0 * CELL_SIZE, y: 3.5, rotY: Math.PI / 2 + 0.25, pitch: 0.28 },
      { x: 28.5 * CELL_SIZE - 0.03, z: 3.8 * CELL_SIZE, y: 3.55, rotY: -Math.PI / 2 + 0.3, pitch: 0.3 },
      { x: ex(30.5) * CELL_SIZE + 0.03, z: 11.4 * CELL_SIZE, y: 3.45, rotY: Math.PI / 2 - 0.35, pitch: 0.28 },
      { x: ex(42.5) * CELL_SIZE + 0.03, z: 3.6 * CELL_SIZE, y: 3.55, rotY: Math.PI / 2 - 0.32, pitch: 0.28 },
      { x: ex(56.5) * CELL_SIZE - 0.03, z: 23.6 * CELL_SIZE, y: 3.65, rotY: -Math.PI / 2 + 0.32, pitch: 0.3 },
    ];
    for (const cm of cameraSpots) {
      if (!hasSolidWallBehind(cm.x, cm.z, cm.rotY, 0.45)) continue;
      modelUpgradeHooks.push((pack) => {
        const asset = pack.models.security_camera;
        if (!asset) return;
        const cam = cloneNormalizedModel(asset, 1.75);
        cam.position.set(cm.x, cm.y, cm.z);
        cam.rotation.order = 'YXZ';
        cam.rotation.set(cm.pitch ?? 0.28, cm.rotY, 0);
        root.add(cam);
        freezeStaticSubtree(cam);
        registerCullable(cam, cm.x, cm.z, 34, 22);
      });
    }
  }

  const applyLoadedModels = (pack: ModelAssetPack) => {
    if (modelsApplied) return;
    modelsApplied = true;
    // Time-sliced GLTF streaming (max 2.8ms or 3 props per frame) to eliminate mid-game clone/upload hitches!
    let idx = 0;
    const maxPerFrame = 3;
    const budgetMs = 2.8;
    const step = () => {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      let ran = 0;
      while (idx < modelUpgradeHooks.length && ran < maxPerFrame) {
        modelUpgradeHooks[idx++](pack);
        ran++;
        if (typeof performance !== 'undefined' && performance.now() - t0 >= budgetMs) break;
      }
      if (idx < modelUpgradeHooks.length) {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(step);
        } else {
          setTimeout(step, 16);
        }
      } else if (pack.utilityBoxDiffTex) {
        for (const fm of cabinetFaceMats) {
          fm.map = pack.utilityBoxDiffTex;
          fm.color.setHex(0xffffff);
          fm.needsUpdate = true;
        }
      }
    };
    step();
  };

  const cctvConsole = { x: -6.2 * CELL_SIZE, z: 28.4 * CELL_SIZE };
  const cctvCameras: CctvCameraDef[] = [
    { id: 'cam_01', label: 'КАМ-01 · Проходная', zone: 'gate', x: 10.65 * CELL_SIZE, y: 3.65, z: 31.2 * CELL_SIZE, rotY: 1.27, pitch: 0.28 },
    { id: 'cam_02', label: 'КАМ-02 · Южный зал', zone: 'gate', x: 10.6 * CELL_SIZE, y: 3.55, z: 27.9 * CELL_SIZE, rotY: 1.22, pitch: 0.3 },
    { id: 'cam_03', label: 'КАМ-03 · Главный цех', zone: 'main_hall', x: 11.6 * CELL_SIZE, y: 3.85, z: 22.4 * CELL_SIZE, rotY: 2.79, pitch: 0.3 },
    { id: 'cam_04', label: 'КАМ-04 · Котельная', zone: 'boiler', x: 0.65 * CELL_SIZE, y: 3.65, z: 21.0 * CELL_SIZE, rotY: 1.82, pitch: 0.28 },
    { id: 'cam_05', label: 'КАМ-05 · Подстанция', zone: 'substation', x: 17.6 * CELL_SIZE, y: 3.65, z: 0.6 * CELL_SIZE, rotY: -0.35, pitch: 0.3 },
    { id: 'cam_06', label: 'КАМ-06 · Насосная', zone: 'pump', x: 0.65 * CELL_SIZE, y: 3.5, z: 3.0 * CELL_SIZE, rotY: 1.27, pitch: 0.28 },
    { id: 'cam_07', label: 'КАМ-07 · Склад металла', zone: 'storage', x: 28.4 * CELL_SIZE, y: 3.55, z: 3.8 * CELL_SIZE, rotY: -1.27, pitch: 0.3 },
    { id: 'cam_08', label: 'КАМ-08 · Узел КИПиА', zone: 'puzzle_wing', x: ex(30.6) * CELL_SIZE, y: 3.45, z: 11.4 * CELL_SIZE, rotY: 1.22, pitch: 0.28 },
    { id: 'cam_09', label: 'КАМ-09 · Слесарный цех', zone: 'fitters', x: ex(42.6) * CELL_SIZE, y: 3.55, z: 3.6 * CELL_SIZE, rotY: 1.25, pitch: 0.28 },
    { id: 'cam_10', label: 'КАМ-10 · Прессовый зал', zone: 'press_hall', x: ex(56.4) * CELL_SIZE, y: 3.65, z: 23.6 * CELL_SIZE, rotY: -1.25, pitch: 0.3 },
  ];

  return {
    root,
    animatedLights,
    lockerRigs,
    fuseMeshes,
    batteryMeshes,
    boltMeshes,
    noteMeshes,
    tapeRigs,
    breakerLever,
    breakerSlotMats,
    breakerStatusMat,
    gateLeft,
    gateRight,
    gateBeaconMat,
    craneTrolley,
    fanBlades,
    floorArrowMats,
    steamParticles,
    steamData,
    dustParticles,
    smokeSprites,
    sparkSystems,
    waterDrips,
    setTrenchBreak,
    blastDoorRigs,
    compartmentDoorRigs,
    valveRigs,
    updateValveDial,
    clueLedMats,
    puzzleResetLever,
    puzzleConfirmLever,
    puzzleConfirmLedMat,
    relayRigs,
    puzzleSafeDoor,
    puzzleSafeLedMat,
    puzzleGearMesh,
    puzzleMechGears,
    puzzleMechInsertedGear,
    puzzleMechStatusMat,
    secretSwitchLever,
    secretSwitchLedMat,
    secretDiskMesh,
    descentBeaconMat,
    trapPartMeshes,
    installedPartMeshes,
    pressRam,
    pressArcGroup,
    pressStatusMat,
    pressBeaconMat,
    pressFloorRingMat,
    pressKillZoneMat,
    pressStrobePivot,
    pressGoreGroup,
    pressRamBloodMat,
    pressBloodBurst,
    pressBloodBurstPos,
    pressBloodBurstVel,
    pressLight,
    pressWorkLight,
    pressLightEntry,
    pressWorkLightEntry,
    emberParticles,
    emberData,
    rotatingBeacons,
    craneHookSwing,
    puddleZones,
    grateZones,
    steamValves,
    cullables,
    cctvCameras,
    cctvConsole,
    applyLoadedModels,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
      signTextures.forEach((t) => t.dispose());
      boltAssets.dispose();
      sparkTex.dispose();
    },
  };
}
