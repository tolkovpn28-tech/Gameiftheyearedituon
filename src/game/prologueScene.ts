import * as THREE from 'three';
import { assetUrl } from './assetUrl';
import type { FactoryMaterialLibrary } from './materials';
import { cloneNormalizedModel, type ModelAssetPack } from './modelLibrary';
import { PROLOGUE_WALL_HEIGHT, type PrologueMapData } from './prologueMap';
import {
  attachPrologueDeskClutter,
  buildPrologueArchitecturalDetails,
  buildVintageCassetteDeck,
  createPrologueClueSheetTexture,
  createPrologueNoteSheetTexture,
} from './prologueDetails';
import { createWallSignTexture } from './signTextures';

export interface PrologueDoorRig {
  leftLeaf: THREE.Mesh;
  rightLeaf: THREE.Mesh;
  baseLeftX: number;
  baseRightX: number;
  openProgress: number;
  beaconMat: THREE.MeshStandardMaterial;
}

export interface PrologueVirtualLight {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export interface BuiltPrologueScene {
  root: THREE.Group;
  cabinDropGroup: THREE.Group;
  shaftGroup: THREE.Group;
  denisSilhouette: THREE.Group;
  clueMeshes: Map<string, THREE.Group>;
  noteMeshes: Map<string, THREE.Group>;
  batteryMeshes: Map<string, THREE.Group>;
  tapeMeshes: Map<string, { group: THREE.Group; ledMat: THREE.MeshStandardMaterial }>;
  fuelCanMesh: THREE.Group;
  flashlightPickupMesh: THREE.Group;
  radarPickupMesh: THREE.Group;
  keypadLedMat: THREE.MeshStandardMaterial;
  powerCableMat: THREE.MeshStandardMaterial;
  elevDoorRig: PrologueDoorRig;
  magDoorRig: PrologueDoorRig;
  elevLeverArm: THREE.Group;
  elevIndicatorMat: THREE.MeshStandardMaterial;
  elevCableMeshes: THREE.Mesh[];
  elevShaftLight: PrologueVirtualLight;
  elevStrobeLight: PrologueVirtualLight;
  elevSparkBurst: THREE.Points;
  attachDenisSilhouette: (denisBody: THREE.Group) => void;
  setOuterDoorClose: (amt: number) => void;
  applyLoadedModels: (pack: ModelAssetPack) => void;
  updateKeypadScreen: (text: string, state: 'off' | 'ready' | 'error' | 'unlocked') => void;
  updateEffects: (
    time: number,
    dt: number,
    generatorStarted: boolean,
    elevatorUnlocked: boolean,
    magDoorOpen: boolean,
    silhouetteAlpha: number,
    mapDownloaded?: boolean,
  ) => void;
  applyDynamicLights: (
    pool: THREE.PointLight[],
    camX: number,
    camZ: number,
    inDropCutscene: boolean,
  ) => void;
  setDropState: (
    cabinOffsetY: number,
    snapAmt: number,
    strobe: number,
    sparkAmt: number,
    elapsedSec?: number,
    floorLabel?: string,
  ) => void;
  refreshClueSheets: () => void;
  dispose: () => void;
}

function makeCrtScreenTexture(title: string, lines: string[], accent = '#5ee8a2'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06120c';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 2);

  // Outer frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = accent;
  ctx.font = 'bold 28px "IBM Plex Mono", monospace';
  ctx.fillText(title, 38, 66);

  ctx.fillStyle = '#a8f0c8';
  ctx.font = '21px "IBM Plex Mono", monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, 38, 128 + i * 38);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePaperClueGroup(
  mats: FactoryMaterialLibrary,
  isPinClue: boolean,
  customSheetMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Slightly thicker clipboard/backing base
  const boardGeo = new THREE.BoxGeometry(0.42, 0.025, 0.56);
  const boardMat = new THREE.MeshStandardMaterial({
    color: isPinClue ? 0x5c3620 : 0x3b352c,
    roughness: 0.78,
    metalness: 0.12,
  });
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.y = 0.015;
  g.add(board);

  // Archival paper sheet (uses crisp per-clue/note CanvasTexture when provided)
  const sheetGeo = new THREE.BoxGeometry(0.36, 0.012, 0.48);
  const sheet = new THREE.Mesh(sheetGeo, customSheetMat ?? mats.notePaper);
  sheet.position.y = 0.032;
  sheet.name = 'paperSheet';
  g.add(sheet);

  // Subtle brass clip at top
  const clipGeo = new THREE.BoxGeometry(0.14, 0.03, 0.045);
  const clip = new THREE.Mesh(clipGeo, mats.brass);
  clip.position.set(0, 0.038, -0.23);
  g.add(clip);

  // Warm readable highlight strip for PIN clues (diegetic amber/brass tape stamp)
  if (isPinClue) {
    const stampGeo = new THREE.BoxGeometry(0.12, 0.014, 0.09);
    const stampMat = new THREE.MeshStandardMaterial({
      color: 0xf2b857,
      emissive: new THREE.Color(0xc97b20),
      emissiveIntensity: 1.5,
      roughness: 0.55,
      metalness: 0.05,
    });
    const stamp = new THREE.Mesh(stampGeo, stampMat);
    stamp.position.set(0.08, 0.039, 0.08);
    g.add(stamp);

    // Subtle soft glow ring on floor/desk underneath
    const haloGeo = new THREE.RingGeometry(0.26, 0.38, 24);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf0aa42,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.012;
    halo.name = 'clueHalo';
    g.add(halo);
  }

  return g;
}

function makeBatteryGroup(mats: FactoryMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Classic Soviet «Элемент 373» heavy lantern cell with crimped steel rims, insulator cap & brass terminals
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.24, 20), mats.batteryGlow);
  body.position.y = 0.12;
  g.add(body);
  const bottomRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 8, 20).rotateX(Math.PI / 2), mats.steelDark);
  bottomRim.position.y = 0.01;
  g.add(bottomRim);
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 20), mats.steelDark);
  basePlate.position.y = 0.009;
  g.add(basePlate);
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 8, 20).rotateX(Math.PI / 2), mats.steelDark);
  topRim.position.y = 0.238;
  g.add(topRim);
  const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.014, 18), mats.rubber);
  insulator.position.y = 0.244;
  g.add(insulator);
  const capWasher = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.01, 14), mats.steelDark);
  capWasher.position.y = 0.252;
  g.add(capWasher);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.038, 14), mats.brass);
  cap.position.y = 0.272;
  g.add(cap);
  const knurlRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 14).rotateX(Math.PI / 2), mats.brass);
  knurlRing.position.y = 0.284;
  g.add(knurlRing);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0905, 0.0905, 0.052, 20), mats.railYellow);
  stripe.position.y = 0.16;
  g.add(stripe);
  const ribLow = new THREE.Mesh(new THREE.TorusGeometry(0.089, 0.005, 6, 20).rotateX(Math.PI / 2), mats.steelDark);
  ribLow.position.y = 0.132;
  const ribHigh = new THREE.Mesh(new THREE.TorusGeometry(0.089, 0.005, 6, 20).rotateX(Math.PI / 2), mats.steelDark);
  ribHigh.position.y = 0.188;
  g.add(ribLow, ribHigh);
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 0.19, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x56f098,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  glowRing.position.y = 0.016;
  g.add(glowRing);
  return g;
}

function makeFuelCanFallback(mats: FactoryMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.48, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xc22e24,
      emissive: new THREE.Color(0x3a0806),
      emissiveIntensity: 0.45,
      roughness: 0.42,
      metalness: 0.48,
    }),
  );
  body.position.y = 0.24;
  body.name = 'fuelFallbackBody';
  g.add(body);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.08), mats.steelDark);
  handle.position.set(0, 0.51, 0);
  handle.name = 'fuelFallbackHandle';
  g.add(handle);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.11, 10), mats.brass);
  spout.position.set(0.11, 0.52, 0);
  spout.rotation.z = -0.35;
  spout.name = 'fuelFallbackSpout';
  g.add(spout);

  // Warm pickup halo ring so fuel canister reads unmistakably in the workshop
  const haloGeo = new THREE.RingGeometry(0.34, 0.48, 24);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf09234,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.02;
  halo.name = 'fuelHalo';
  g.add(halo);

  return g;
}

function makeIndustrialTable(
  w: number,
  h: number,
  d: number,
  mats: FactoryMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const topThick = 0.055;
  const legW = 0.052;
  const footH = 0.025;
  const insetX = w / 2 - legW / 2 - 0.02;
  const insetZ = d / 2 - legW / 2 - 0.02;

  // Wood plank tabletop (top flush at y = 0)
  const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, topThick, d)), mats.woodPlank);
  top.position.y = -topThick / 2;
  g.add(top);

  // Dark steel perimeter apron frame right below tabletop
  const apronH = 0.06;
  const apronLongGeo = trackGeo(new THREE.BoxGeometry(w + 0.015, apronH, 0.022));
  const apronShortGeo = trackGeo(new THREE.BoxGeometry(0.022, apronH, d + 0.015));
  for (const sz of [-1, 1]) {
    const a = new THREE.Mesh(apronLongGeo, mats.steelDark);
    a.position.set(0, -topThick - apronH / 2 + 0.005, sz * (d / 2 - 0.004));
    g.add(a);
  }
  for (const sx of [-1, 1]) {
    const a = new THREE.Mesh(apronShortGeo, mats.steelDark);
    a.position.set(sx * (w / 2 - 0.004), -topThick - apronH / 2 + 0.005, 0);
    g.add(a);
  }

  // Four steel legs + flared foot pads resting strictly at y = -h
  const legH = Math.max(0.1, h - topThick - footH);
  const legGeo = trackGeo(new THREE.BoxGeometry(legW, legH, legW));
  const footGeo = trackGeo(new THREE.BoxGeometry(legW + 0.032, footH, legW + 0.032));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mats.steelDark);
      leg.position.set(sx * insetX, -topThick - legH / 2, sz * insetZ);
      g.add(leg);

      const foot = new THREE.Mesh(footGeo, mats.rubber);
      foot.position.set(sx * insetX, -h + footH / 2, sz * insetZ);
      g.add(foot);
    }
  }

  // Lower steel shelf stretcher linking all 4 legs
  const shelfY = -h * 0.72;
  const shelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(insetX * 2 + legW * 0.4, 0.028, insetZ * 2 + legW * 0.4)),
    mats.steelRusted,
  );
  shelf.position.y = shelfY;
  g.add(shelf);

  // Subtle brass corner gussets on tabletop edges
  const gussetGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.05, 0.055));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gu = new THREE.Mesh(gussetGeo, mats.brass);
      gu.position.set(sx * (w / 2 - 0.015), -topThick / 2 - 0.005, sz * (d / 2 - 0.015));
      g.add(gu);
    }
  }

  return g;
}

function groundToY(obj: THREE.Object3D, targetY: number) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) {
    obj.position.y += targetY - box.min.y;
    obj.updateMatrixWorld(true);
  }
}

function makeFlashlightPickupGroup(
  mats: FactoryMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  // Composite industrial steel-framed worktable resting directly on the floor
  g.add(makeIndustrialTable(0.76, 0.72, 0.62, mats, trackGeo));

  const fl = new THREE.Group();
  fl.rotation.set(0, 0.45, Math.PI / 2);
  fl.position.set(0, 0.062, 0);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.34, 18), mats.steelDark);
  fl.add(barrel);
  // Knurled grip rings + tail cap + lanyard loop
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0525, 0.005, 6, 18).rotateX(Math.PI / 2), mats.rubber);
    ring.position.y = -0.10 + i * 0.036;
    fl.add(ring);
  }
  const tailCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.038, 16), mats.steelRusted);
  tailCap.position.y = -0.18;
  fl.add(tailCap);
  const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 6, 12), mats.brass);
  lanyard.position.y = -0.205;
  fl.add(lanyard);
  // Thumb slide switch housing
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.068, 0.018), mats.rubber);
  swBase.position.set(0.05, 0.075, 0);
  const swKnob = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.022), mats.valveRed);
  swKnob.position.set(0.062, 0.088, 0);
  fl.add(swBase, swKnob);
  // Flared head + reflector cup + brass bezel + warm glass lens
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.052, 0.1, 20), mats.steelDark);
  head.position.y = 0.2;
  fl.add(head);
  const reflector = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.044, 0.055, 20, 1, true), mats.chrome);
  reflector.position.y = 0.228;
  fl.add(reflector);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 8, 20).rotateX(Math.PI / 2), mats.brass);
  bezel.position.y = 0.25;
  fl.add(bezel);
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd996 }),
  );
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.252;
  fl.add(lens);
  g.add(fl);

  // Soft warm amber pickup ring on table top so Sanya immediately spots it by the barrel stove
  const haloGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffc668,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.008;
  halo.name = 'pickupHalo';
  g.add(halo);

  return g;
}

function makeRadarPickupGroup(
  mats: FactoryMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  g.add(makeIndustrialTable(0.82, 0.84, 0.64, mats, trackGeo));

  const unit = new THREE.Group();
  unit.position.set(0, 0.048, 0);
  unit.rotation.y = -0.3;

  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.095, 0.36), mats.steelDark);
  unit.add(casing);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.02, 20), mats.brass);
  bezel.position.set(0, 0.052, -0.025);
  unit.add(bezel);
  const screen = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 20),
    new THREE.MeshBasicMaterial({ color: 0x0d2b1b }),
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0, 0.064, -0.025);
  unit.add(screen);
  const blip = new THREE.Mesh(
    new THREE.CircleGeometry(0.016, 10),
    new THREE.MeshBasicMaterial({ color: 0x62ff9e }),
  );
  blip.rotation.x = -Math.PI / 2;
  blip.position.set(0.026, 0.066, -0.055);
  blip.name = 'radarBlip';
  unit.add(blip);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x48ff8d }),
  );
  led.position.set(0.085, 0.056, 0.125);
  unit.add(led);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.28, 6), mats.chrome);
  antenna.position.set(-0.095, 0.17, -0.14);
  unit.add(antenna);
  g.add(unit);

  // Subtle green pulse ring on duty desk top
  const haloGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x52eb94,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.014;
  halo.name = 'pickupHalo';
  g.add(halo);

  return g;
}

export function buildPrologueScene(
  map: PrologueMapData,
  mats: FactoryMaterialLibrary,
  isSoftwareGl: boolean,
  isTouchHardware = false,
): BuiltPrologueScene {
  const root = new THREE.Group();
  root.name = 'prologue_complex';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTexs.push(t);
    return t;
  };

  const CS = map.cellSize;
  const WH = PROLOGUE_WALL_HEIGHT;
  const ox = map.origin.x;
  const oy = map.origin.y;
  const oz = map.origin.z;

  // Shared soft radial contact-shadow helper for grounded floor props & tables
  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
    const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    sh.position.set(x, oy + 0.012, z);
    sh.scale.set(sx, 1, sz);
    root.add(sh);
  };

  // --- 1. Floors, Ceilings, and Walls (batched InstancedMeshes for crisp FPS!) ---
  const wallCells: Array<{ cx: number; cz: number }> = [];
  const floorCells: Array<{ cx: number; cz: number }> = [];
  for (let cz = 0; cz < map.height; cz++) {
    for (let cx = 0; cx < map.width; cx++) {
      if (map.isWallCell(cx, cz)) {
        // Only instance walls touching at least one walkable cell (saves tons of hidden tris)
        let touchesFloor = false;
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]) {
          if (!map.isWallCell(cx + dx, cz + dz)) {
            touchesFloor = true;
            break;
          }
        }
        if (touchesFloor) wallCells.push({ cx, cz });
      } else {
        floorCells.push({ cx, cz });
      }
    }
  }

  const dummy = new THREE.Object3D();

  // Floor slabs (skip elevator shaft cells which belong to the moving cabin floor)
  const elevFloorCells = floorCells.filter((c) => map.zones[c.cz * map.width + c.cx] === 'prologue_elevator');
  const staticFloorCells = floorCells.filter((c) => map.zones[c.cz * map.width + c.cx] !== 'prologue_elevator');

  // Subtle per-zone color grading on shared InstancedMeshes (zero extra draw calls!)
  const zoneFloorTint = new THREE.Color();
  const zoneWallTint = new THREE.Color();
  const getZoneFloorHex = (z: string): number => {
    switch (z) {
      case 'prologue_vestibule': return 0xb8aa98;
      case 'prologue_lobby': return 0xacb8b8;
      case 'prologue_guard': return 0xa4b8a6;
      case 'prologue_archive': return 0xb4aa96;
      case 'prologue_generator': return 0x9aa0a2;
      case 'prologue_workshop': return 0xb8a68e;
      case 'prologue_dispatch': return 0x92aeb8;
      default: return 0xa2a8ac;
    }
  };
  const getZoneWallHex = (z: string): number => {
    switch (z) {
      case 'prologue_vestibule': return 0xbda892;
      case 'prologue_lobby': return 0x98bbb6;
      case 'prologue_guard': return 0x98b594;
      case 'prologue_archive': return 0xb5aa92;
      case 'prologue_generator': return 0x949ba0;
      case 'prologue_workshop': return 0xb89f82;
      case 'prologue_dispatch': return 0x84b0be;
      default: return 0x9aa6a8;
    }
  };

  const floorGeo = trackGeo(new THREE.BoxGeometry(CS, 0.24, CS));
  const floorInst = new THREE.InstancedMesh(floorGeo, mats.floor, staticFloorCells.length);
  floorInst.receiveShadow = !isSoftwareGl;
  staticFloorCells.forEach((c, i) => {
    const w = map.cellToWorld(c.cx, c.cz);
    dummy.position.set(w.x, oy - 0.12, w.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    floorInst.setMatrixAt(i, dummy.matrix);
    zoneFloorTint.setHex(getZoneFloorHex(map.zones[c.cz * map.width + c.cx]));
    floorInst.setColorAt(i, zoneFloorTint);
  });
  if (floorInst.instanceColor) floorInst.instanceColor.needsUpdate = true;
  floorInst.computeBoundingSphere();
  root.add(floorInst);

  // Ceilings (all walkable cells except upper elevator hoist space)
  const ceilGeo = trackGeo(new THREE.BoxGeometry(CS, 0.26, CS));
  const ceilInst = new THREE.InstancedMesh(ceilGeo, mats.ceiling, floorCells.length);
  floorCells.forEach((c, i) => {
    const w = map.cellToWorld(c.cx, c.cz);
    const isElev = map.zones[c.cz * map.width + c.cx] === 'prologue_elevator';
    dummy.position.set(w.x, oy + (isElev ? WH + 2.4 : WH + 0.13), w.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ceilInst.setMatrixAt(i, dummy.matrix);
  });
  ceilInst.computeBoundingSphere();
  root.add(ceilInst);

  // Walls (teal lower wainscoting + concrete upper section for authentic Soviet vestibule contrast!)
  const wallLowerGeo = trackGeo(new THREE.BoxGeometry(CS, 1.85, CS));
  const wallUpperGeo = trackGeo(new THREE.BoxGeometry(CS, WH - 1.85, CS));
  const wallLowerInst = new THREE.InstancedMesh(wallLowerGeo, mats.wallTeal, wallCells.length);
  const wallUpperInst = new THREE.InstancedMesh(wallUpperGeo, mats.wallConcrete, wallCells.length);
  const plinthGeo = trackGeo(new THREE.BoxGeometry(CS + 0.04, 0.16, CS + 0.04));
  const plinthInst = new THREE.InstancedMesh(plinthGeo, mats.steelDark, wallCells.length);

  wallCells.forEach((c, i) => {
    const w = map.cellToWorld(c.cx, c.cz);
    dummy.position.set(w.x, oy + 0.925, w.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallLowerInst.setMatrixAt(i, dummy.matrix);

    // Pick nearest adjacent walkable room zone to tint wainscoting per room
    let adjZone = 'corridor';
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ncx = c.cx + dx;
      const ncz = c.cz + dz;
      if (!map.isWallCell(ncx, ncz)) {
        adjZone = map.zones[ncz * map.width + ncx];
        if (adjZone !== 'corridor') break;
      }
    }
    zoneWallTint.setHex(getZoneWallHex(adjZone));
    wallLowerInst.setColorAt(i, zoneWallTint);

    dummy.position.set(w.x, oy + 1.85 + (WH - 1.85) / 2, w.z);
    dummy.updateMatrix();
    wallUpperInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.x, oy + 0.08, w.z);
    dummy.updateMatrix();
    plinthInst.setMatrixAt(i, dummy.matrix);
  });
  if (wallLowerInst.instanceColor) wallLowerInst.instanceColor.needsUpdate = true;
  wallLowerInst.computeBoundingSphere();
  wallUpperInst.computeBoundingSphere();
  plinthInst.computeBoundingSphere();
  root.add(wallLowerInst, wallUpperInst, plinthInst);

  // --- 1b. Architectural Detailing (Dado Trim Rails, Wall Pilasters, Overhead Ducts, Pipes & Floor Markings) ---
  // Continuous steel dado molding rail along every exposed inner wall face at the teal/concrete seam (y = 1.85)
  const dadoMats: THREE.Matrix4[] = [];
  const pilasterMats: THREE.Matrix4[] = [];
  const pilasterCollarMats: THREE.Matrix4[] = [];
  const pilasterCapMats: THREE.Matrix4[] = [];
  for (const w of wallCells) {
    const wc = map.cellToWorld(w.cx, w.cz);
    const faces: Array<[number, number, number]> = [
      [0, 1, 0], // south face exposed (+Z)
      [0, -1, Math.PI], // north face exposed (-Z)
      [1, 0, Math.PI * 0.5], // east face exposed (+X)
      [-1, 0, -Math.PI * 0.5], // west face exposed (-X)
    ];
    let exposed = 0;
    for (const [dx, dz, rotY] of faces) {
      if (!map.isWallCell(w.cx + dx, w.cz + dz)) {
        exposed++;
        dummy.position.set(
          wc.x + dx * (CS * 0.5 + 0.03),
          oy + 1.85,
          wc.z + dz * (CS * 0.5 + 0.03),
        );
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dadoMats.push(dummy.matrix.clone());
      }
    }
    // Corner pilasters strictly where two perpendicular faces meet an open room (clean silhouette break!)
    if (exposed >= 2 || ((w.cx + w.cz) % 3 === 0 && exposed === 1)) {
      for (const [sx, sz] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        if (!map.isWallCell(w.cx + sx, w.cz) && !map.isWallCell(w.cx, w.cz + sz)) {
          const px = wc.x + sx * (CS * 0.5);
          const pz = wc.z + sz * (CS * 0.5);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.position.set(px, oy + WH / 2, pz);
          dummy.updateMatrix();
          pilasterMats.push(dummy.matrix.clone());

          dummy.position.set(px, oy + 0.14, pz);
          dummy.updateMatrix();
          pilasterCollarMats.push(dummy.matrix.clone());

          dummy.position.set(px, oy + WH - 0.16, pz);
          dummy.updateMatrix();
          pilasterCapMats.push(dummy.matrix.clone());
        }
      }
    }
  }
  if (dadoMats.length > 0) {
    const dadoGeo = trackGeo(new THREE.BoxGeometry(CS + 0.04, 0.11, 0.07));
    const dadoInst = new THREE.InstancedMesh(dadoGeo, mats.steelDark, dadoMats.length);
    dadoMats.forEach((m, i) => dadoInst.setMatrixAt(i, m));
    dadoInst.computeBoundingSphere();
    root.add(dadoInst);
  }
  if (pilasterMats.length > 0) {
    const pilGeo = trackGeo(new THREE.BoxGeometry(0.28, WH, 0.28));
    const collarGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.28, 0.36));
    const pilInst = new THREE.InstancedMesh(pilGeo, mats.wallConcrete, pilasterMats.length);
    const colInst = new THREE.InstancedMesh(collarGeo, mats.steelDark, pilasterCollarMats.length);
    const capInst = new THREE.InstancedMesh(collarGeo, mats.steelRusted, pilasterCapMats.length);
    pilasterMats.forEach((m, i) => pilInst.setMatrixAt(i, m));
    pilasterCollarMats.forEach((m, i) => colInst.setMatrixAt(i, m));
    pilasterCapMats.forEach((m, i) => capInst.setMatrixAt(i, m));
    pilInst.computeBoundingSphere();
    colInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    root.add(pilInst, colInst, capInst);
  }

  // Overhead steel ceiling beams across ALL main rooms (Lobby, Archive, Generator, Workshop, Guard, Dispatch)
  const addBeamSpan = (cx: number, cz: number, spanCells: number, axis: 'x' | 'z') => {
    const bw = map.cellToWorld(cx, cz);
    const len = spanCells * CS;
    const beam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(axis === 'x' ? len : 0.24, 0.26, axis === 'x' ? 0.24 : len)),
      mats.steelRusted,
    );
    beam.position.set(bw.x, oy + WH - 0.13, bw.z);
    root.add(beam);
  };
  for (const cz of [12, 14, 16]) addBeamSpan(11.5, cz, 8.2, 'x'); // Lobby
  for (const cz of [18, 19.5]) addBeamSpan(11.5, cz, 4.2, 'x'); // Vestibule
  for (const cz of [6, 8.5, 11]) addBeamSpan(19.0, cz, 5.2, 'x'); // Archive
  for (const cz of [12, 14.5, 16.5]) addBeamSpan(4.0, cz, 5.2, 'x'); // Generator
  for (const cz of [5.5, 7.8]) addBeamSpan(4.0, cz, 5.2, 'x'); // Workshop
  for (const cz of [16, 18]) addBeamSpan(19.0, cz, 5.2, 'x'); // Guard Room
  addBeamSpan(11.5, 2.0, 6.2, 'x'); // Dispatch

  // Overhead galvanized ventilation duct running north-south through Lobby & Vestibule (with steel hanger straps!)
  const ductW = 0.62;
  const ductH = 0.36;
  const ductY = oy + WH - 0.44;
  const addDuctRun = (cx0: number, cz0: number, cx1: number, cz1: number) => {
    const a = map.cellToWorld(cx0, cz0);
    const b = map.cellToWorld(cx1, cz1);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const angle = Math.atan2(b.x - a.x, b.z - a.z);
    const duct = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ductW, ductH, len)), mats.steelDark);
    duct.position.set((a.x + b.x) / 2, ductY, (a.z + b.z) / 2);
    duct.rotation.y = angle;
    root.add(duct);

    // Flanges & vertical ceiling hanger straps reaching strictly up to oy + WH
    const straps = Math.max(2, Math.round(len / 4.2));
    const strapH = WH - (ductY - oy) - ductH / 2;
    const strapGeo = trackGeo(new THREE.BoxGeometry(ductW + 0.08, 0.05, 0.08));
    const hangerGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, strapH, 6));
    for (let i = 0; i <= straps; i++) {
      const t = i / straps;
      const sx = a.x + (b.x - a.x) * t;
      const sz = a.z + (b.z - a.z) * t;
      const flange = new THREE.Mesh(strapGeo, mats.steelRusted);
      flange.position.set(sx, ductY, sz);
      flange.rotation.y = angle;
      root.add(flange);
      const hanger = new THREE.Mesh(hangerGeo, mats.steelDark);
      hanger.position.set(sx, ductY + ductH / 2 + strapH / 2, sz);
      root.add(hanger);
    }
  };
  addDuctRun(10.0, 20.48, 10.0, 10.52); // Main Vestibule->Lobby trunk (wall-to-wall)
  addDuctRun(10.0, 13.5, 1.52, 13.5); // West branch into Generator (flush to west wall)
  addDuctRun(10.0, 12.0, 21.48, 12.0); // East branch into Archive (flush to east wall)

  // Paired overhead heating (rust-red) & water (cool slate) industrial pipes with clamps
  const addPipePair = (cx0: number, cz0: number, cx1: number, cz1: number, heightOffset = 0.62) => {
    const a = map.cellToWorld(cx0, cz0);
    const b = map.cellToWorld(cx1, cz1);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const dx = (b.x - a.x) / len;
    const dz = (b.z - a.z) / len;
    const px = -dz;
    const pz = dx;
    const py = oy + WH - heightOffset;
    const angle = Math.atan2(dx, dz);
    for (const [offset, mat, r] of [
      [-0.14, mats.pipeWarm, 0.085],
      [0.14, mats.pipeCool, 0.072],
    ] as const) {
      const geo = trackGeo(new THREE.CylinderGeometry(r, r, len, 8));
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((a.x + b.x) / 2 + px * offset, py, (a.z + b.z) / 2 + pz * offset);
      mesh.rotation.y = angle;
      root.add(mesh);
    }
    const clampCount = Math.max(2, Math.round(len / 4.0));
    const clampRodH = heightOffset - 0.08;
    const rodGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, clampRodH, 5));
    const barGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.08));
    for (let i = 0; i <= clampCount; i++) {
      const t = i / clampCount;
      const cxp = a.x + (b.x - a.x) * t;
      const czp = a.z + (b.z - a.z) * t;
      const bar = new THREE.Mesh(barGeo, mats.steelDark);
      bar.position.set(cxp, py + 0.08, czp);
      bar.rotation.y = angle;
      root.add(bar);
      const rod = new THREE.Mesh(rodGeo, mats.steelDark);
      rod.position.set(cxp, py + 0.08 + clampRodH / 2, czp);
      root.add(rod);
    }
  };
  addPipePair(13.1, 20.48, 13.1, 10.52, 0.56); // Right ceiling run Vestibule->Elevator
  addPipePair(19.0, 19.48, 19.0, 4.52, 0.56); // Guard <-> Archive straight vertical pipe run
  addPipePair(4.4, 17.48, 4.4, 3.52, 0.56); // Generator <-> Workshop straight run
  addPipePair(1.52, 5.2, 21.48, 5.2, 0.56); // North Gallery full-span pipe run

  // Painted Soviet floor guide markings (yellow walkway + elevator loading zone + directional stencils)
  const makeFloorDecalTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    draw(ctx, w, h);
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  // Yellow/black hazard loading apron squarely in front of Freight Elevator №13
  const apronTex = makeFloorDecalTex(512, 256, (ctx, w, h) => {
    ctx.strokeStyle = 'rgba(224,174,64,0.68)';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.save();
    ctx.beginPath();
    ctx.rect(24, h - 56, w - 48, 32);
    ctx.clip();
    ctx.fillStyle = 'rgba(224,174,64,0.62)';
    for (let x = -64; x < w + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, h - 20);
      ctx.lineTo(x + 24, h - 20);
      ctx.lineTo(x + 48, h - 60);
      ctx.lineTo(x + 24, h - 60);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(232,190,90,0.72)';
    ctx.font = 'bold 46px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ЛИФТ №13 · ПОГРУЗКА', w / 2, h / 2 - 14);
  });
  const apronPos = map.cellToWorld(11.5, 11.45);
  const apron = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CS * 2.15, CS * 1.05)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: apronTex,
        roughness: 0.86,
        metalness: 0.04,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    ),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(apronPos.x, oy + 0.032, apronPos.z);
  root.add(apron);

  // Subtle painted central yellow walkway stripe guiding Sanya from Vestibule -> Lobby -> Elevator №13
  const stripeTex = makeFloorDecalTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(214,168,66,0.44)';
    ctx.fillRect(18, 0, 14, h);
    ctx.fillRect(w - 32, 0, 14, h);
    // Faint dashed centerline
    ctx.fillStyle = 'rgba(214,168,66,0.22)';
    for (let y = 20; y < h; y += 64) {
      ctx.fillRect(w / 2 - 6, y, 12, 34);
    }
  });
  stripeTex.wrapS = THREE.ClampToEdgeWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(1, 5);
  const stripePos = map.cellToWorld(11.5, 15.8);
  const stripe = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CS * 1.25, CS * 7.2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: stripeTex,
        roughness: 0.86,
        metalness: 0.04,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    ),
  );
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(stripePos.x, oy + 0.018, stripePos.z);
  root.add(stripe);

  // Raised steel drainage grates cleanly separated above floor decals (zero z-fighting!)
  const grateGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.018, 0.75));
  for (const [cx, cz, rot] of [
    [11.5, 17.6, 0],
    [11.5, 13.5, 0],
    [4.4, 15.4, Math.PI * 0.5],
    [4.2, 7.6, 0],
    [19.2, 9.5, Math.PI * 0.5],
  ] as const) {
    const gw = map.cellToWorld(cx, cz);
    const gr = new THREE.Mesh(grateGeo, mats.diamondPlate);
    gr.position.set(gw.x, oy + 0.029, gw.z);
    gr.rotation.y = rot;
    root.add(gr);
  }

  // Wet puddle decals for reflections & gritty atmosphere
  const puddleGeo = trackGeo(new THREE.PlaneGeometry(2.6, 2.6));
  puddleGeo.rotateX(-Math.PI / 2);
  for (const [cx, cz, s] of [
    [11.5, 18.2, 1.15],
    [10.2, 13.4, 0.95],
    [13.8, 12.6, 0.85],
    [4.8, 15.0, 1.0],
    [18.8, 10.6, 0.9],
    [3.8, 6.2, 0.85],
    [18.4, 17.2, 0.8],
  ] as const) {
    const pw = map.cellToWorld(cx, cz);
    const p = new THREE.Mesh(puddleGeo, mats.puddleDecal);
    p.position.set(pw.x, oy + 0.025, pw.z);
    p.scale.setScalar(s);
    root.add(p);
  }

  // Subtle volumetric amber light-shaft cone beneath the sodium lamp right in front of Freight Elevator №13
  const elevHazePos = map.cellToWorld(11.5, 11.4);
  const hazeCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 2.4, WH - 0.15, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffbe68,
        transparent: true,
        opacity: 0.048,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  hazeCone.position.set(elevHazePos.x, oy + (WH - 0.15) / 2, elevHazePos.z);
  root.add(hazeCone);

  // Hinged outer entrance steel door behind Sanya in Vestibule (slams shut in opening cutscene!)
  const southEntry = map.cellToWorld(11.5, 20.45);
  // Fixed steel frame around outer entrance door so it sits architecturally inside the wall
  const outerFrameH = 3.28;
  const outerDoorW = CS * 2.4;
  const outerJambGeo = trackGeo(new THREE.BoxGeometry(0.22, outerFrameH, 0.36));
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(outerJambGeo, mats.steelDark);
    jamb.position.set(southEntry.x + sx * (outerDoorW / 2 + 0.08), oy + outerFrameH / 2, southEntry.z - 0.04);
    root.add(jamb);
  }
  const outerHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(outerDoorW + 0.38, 0.24, 0.38)), mats.steelDark);
  outerHeader.position.set(southEntry.x, oy + outerFrameH + 0.1, southEntry.z - 0.04);
  root.add(outerHeader);

  const outerDoorPivot = new THREE.Group();
  outerDoorPivot.position.set(southEntry.x - outerDoorW / 2, oy, southEntry.z);
  const outerDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(outerDoorW, 3.2, 0.22)), mats.gateMat);
  outerDoor.position.set(outerDoorW / 2, 1.6, 0);
  outerDoorPivot.add(outerDoor);
  // Vertical push bar & locking bolt accent on inside face
  const doorBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(CS * 1.6, 0.08, 0.12)), mats.steelDark);
  doorBar.position.set(outerDoorW / 2, 1.22, -0.14);
  outerDoorPivot.add(doorBar);
  root.add(outerDoorPivot);
  const setOuterDoorClose = (amt: number) => {
    const clamped = THREE.MathUtils.clamp(amt, 0, 1);
    // 0 = swung slightly ajar outward (+Z into dark yard), 1 = slammed flush shut
    outerDoorPivot.rotation.y = (1 - clamped) * 0.72;
  };
  setOuterDoorClose(1);

  // --- 2. Enamel Soviet Wall Signs (using repo createWallSignTexture!) ---
  const createSignPlate = (
    title: string,
    subtitle: string,
    accent: string,
    arrow: 'left' | 'right' | 'up' | 'down' | 'none',
    w: number,
    h: number,
  ): THREE.Mesh => {
    const tex = trackTex(createWallSignTexture(title, subtitle, accent, arrow));
    const frontMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.18,
        roughness: 0.56,
        metalness: 0.2,
      }),
    );
    const backMat = mats.steelDark;
    return new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.06)), [
      backMat,
      backMat,
      backMat,
      backMat,
      frontMat,
      backMat,
    ]);
  };

  const addWallSign = (
    cx: number,
    cz: number,
    y: number,
    rotY: number,
    title: string,
    subtitle: string,
    accent: string,
    arrow: 'left' | 'right' | 'up' | 'down' | 'none' = 'none',
    w = 2.6,
    h = 0.82,
    hung = false,
  ) => {
    const pos = map.cellToWorld(cx, cz);
    // Single-sided enamel face (+Z) with clean dark steel edges & back (prevents mirrored text!)
    const plate = createSignPlate(title, subtitle, accent, arrow, w, h);
    plate.position.set(pos.x, oy + y, pos.z);
    plate.rotation.y = rotY;
    root.add(plate);

    if (hung) {
      const rodH = Math.max(0.1, WH - (y + h / 2));
      const rodGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, rodH, 6));
      const flangeGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.04, 0.12));
      for (const side of [-1, 1]) {
        const rod = new THREE.Mesh(rodGeo, mats.steelDark);
        rod.position.set(side * (w * 0.36), h / 2 + rodH / 2, 0);
        plate.add(rod);
        // Ceiling anchor flange bracket touching concrete slab at y = oy + WH
        const flange = new THREE.Mesh(flangeGeo, mats.steelRusted);
        flange.position.set(side * (w * 0.36), h / 2 + rodH - 0.02, 0);
        plate.add(flange);
      }
    }
  };

  addWallSign(11.5, 16.52, 3.25, 0, 'ЛИФТ №13', 'СПУСК В ГЛАВНЫЙ ЦЕХ', '#e09a3c', 'up', 2.8, 0.88, true);
  addWallSign(11.5, 10.65, 3.55, 0, 'ГРУЗОВОЙ ЛИФТ №13', 'ВХОД ПО КОДУ «КП-13»', '#d4493b', 'none', 3.4, 0.96, true);
  // Flush on solid east wall cell (14,17) facing west into Vestibule right beside Guard corridor
  addWallSign(13.49, 17.0, 2.5, -Math.PI / 2, 'КПП ОХРАНЫ', 'ПОСТ ДЕЖУРНОГО', '#69b88a', 'right', 2.1, 0.68, false);
  addWallSign(15.48, 12.0, 3.56, -Math.PI / 2, 'АРХИВ СМЕНЫ', 'ЖУРНАЛЫ И ПРИКАЗЫ', '#8aa4c8', 'right', 2.1, 0.68, true);
  addWallSign(7.52, 13.5, 3.56, Math.PI / 2, 'ЭЛЕКТРОЩИТОВАЯ', 'ГЕНЕРАТОР · 380В', '#e06646', 'left', 2.2, 0.68, true);
  addWallSign(4.5, 9.52, 3.54, 0, 'МАСТЕРСКАЯ', 'ТОПЛИВО И ИНСТРУМЕНТ', '#c49650', 'up', 2.1, 0.68, true);
  addWallSign(11.5, 4.62, 3.45, 0, 'ДИСПЕТЧЕРСКАЯ', 'ЭЛЕКТРОМАГНИТНЫЙ ЗАМОК', '#68b8c9', 'up', 2.7, 0.84, true);

  // Mount «ВЫХОД ЗАПЕРТ» directly onto the hinged outer steel door so it swings flush with it!
  const exitSign = createSignPlate('ВЫХОД ЗАПЕРТ', 'АВАРИЙНАЯ БЛОКИРОВКА', '#d4493b', 'none', 2.4, 0.72);
  exitSign.position.set(outerDoorW / 2, 2.55, -0.145);
  exitSign.rotation.y = Math.PI;
  outerDoorPivot.add(exitSign);

  // --- 3. Thick Armored Floor/Wall Power Cable (Generator -> Keypad visual leading line!) ---
  const powerCableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1815,
      emissive: new THREE.Color(0x9a2018),
      emissiveIntensity: 0.45,
      roughness: 0.62,
      metalness: 0.25,
    }),
  );
  const cablePts: THREE.Vector3[] = [];
  for (const [cx, cz, cy] of [
    [3.8, 13.8, 0.14],
    [5.8, 13.8, 0.08],
    [7.8, 13.8, 0.08],
    [9.4, 13.2, 0.08],
    [10.2, 11.2, 0.08],
    [12.8, 11.2, 0.08],
    [13.25, 10.72, 0.12],
    [13.25, 10.525, 1.18],
  ] as const) {
    const w = map.cellToWorld(cx, cz);
    cablePts.push(new THREE.Vector3(w.x, oy + cy, w.z));
  }
  const cableCurve = new THREE.CatmullRomCurve3(cablePts, false, 'catmullrom', 0.15);
  const cableMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cableCurve, 44, 0.055, 8, false)), powerCableMat);
  root.add(cableMesh);

  // Bolted steel conduit clamp brackets along the floor power cable
  const clampGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.09, 0.16));
  for (let i = 1; i <= 6; i++) {
    const u = i / 7;
    const pt = cableCurve.getPoint(u);
    if (pt.y > oy + 0.35) continue;
    const tan = cableCurve.getTangent(u);
    const clamp = new THREE.Mesh(clampGeo, mats.steelDark);
    clamp.position.set(pt.x, oy + 0.045, pt.z);
    clamp.rotation.y = Math.atan2(tan.x, tan.z);
    root.add(clamp);
  }

  // --- 3b. Rich Room-by-Room Soviet Architectural Details, Signage, Switchboards, Stove Fire & Cable Pulses ---
  const detailAnims = buildPrologueArchitecturalDetails(
    root,
    map,
    mats,
    { trackGeo, trackMat, trackTex },
    cableCurve,
    isSoftwareGl,
    isTouchHardware,
  );

  // --- 4. Freight Elevator №13 Open-Cage Cabin + Drop Shaft Rig ---
  const cabinDropGroup = new THREE.Group();
  cabinDropGroup.name = 'prologue_elevator_cabin';
  const elevW = CS * 2.02;
  const elevD = CS * 2.6;
  const elevH = 3.85;
  // Centered squarely inside shaft cells cz=8..10 so cabin stays cleanly behind elevDoorRig (cz=10.45)!
  cabinDropGroup.position.set(map.elevatorCenter.x, oy, map.elevatorCenter.z);
  root.add(cabinDropGroup);

  // Elevator floor steel grate
  const cabFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW, 0.28, elevD)),
    mats.diamondPlate,
  );
  cabFloor.position.y = -0.14;
  cabinDropGroup.add(cabFloor);

  // Avoid unused warning for elevFloorCells
  void elevFloorCells;

  // Open industrial freight cage: solid waist-high kickplates + heavy corner stanchions + open bars above!
  const kickH = 1.18;
  const kickGeoSide = trackGeo(new THREE.BoxGeometry(0.14, kickH, elevD));
  const kickL = new THREE.Mesh(kickGeoSide, mats.steelRusted);
  kickL.position.set(-elevW / 2 + 0.07, kickH / 2, 0);
  const kickR = kickL.clone();
  kickR.position.x = elevW / 2 - 0.07;
  const kickBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elevW, kickH, 0.16)), mats.steelRusted);
  kickBack.position.set(0, kickH / 2, -elevD / 2 + 0.08);
  cabinDropGroup.add(kickL, kickR, kickBack);

  // Corner steel posts & upper perimeter frame
  const postGeo = trackGeo(new THREE.BoxGeometry(0.18, elevH, 0.18));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, mats.steelDark);
      post.position.set(sx * (elevW / 2 - 0.09), elevH / 2, sz * (elevD / 2 - 0.09));
      cabinDropGroup.add(post);
    }
  }
  const topSideGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.2, elevD));
  for (const sx of [-1, 1]) {
    const beam = new THREE.Mesh(topSideGeo, mats.steelDark);
    beam.position.set(sx * (elevW / 2 - 0.09), elevH, 0);
    cabinDropGroup.add(beam);
  }
  const topEndGeo = trackGeo(new THREE.BoxGeometry(elevW, 0.2, 0.18));
  for (const sz of [-1, 1]) {
    const beam = new THREE.Mesh(topEndGeo, mats.steelDark);
    beam.position.set(0, elevH, sz * (elevD / 2 - 0.09));
    cabinDropGroup.add(beam);
  }

  // Open vertical mesh bars on side & back walls so rushing shaft walls & emergency strips are clearly visible!
  const cageBarH = elevH - kickH - 0.08;
  const cageBarGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, cageBarH, 6));
  const sideBarCount = 7;
  for (let i = 1; i < sideBarCount; i++) {
    const bz = -elevD / 2 + (i / sideBarCount) * elevD;
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(cageBarGeo, mats.steelDark);
      b.position.set(sx * (elevW / 2 - 0.09), kickH + cageBarH / 2, bz);
      cabinDropGroup.add(b);
    }
  }
  const backBarCount = 6;
  for (let i = 1; i < backBarCount; i++) {
    const bx = -elevW / 2 + (i / backBarCount) * elevW;
    const b = new THREE.Mesh(cageBarGeo, mats.steelDark);
    b.position.set(bx, kickH + cageBarH / 2, -elevD / 2 + 0.09);
    cabinDropGroup.add(b);
  }
  const midRailSideGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.09, elevD));
  for (const sx of [-1, 1]) {
    const mr = new THREE.Mesh(midRailSideGeo, mats.steelRusted);
    mr.position.set(sx * (elevW / 2 - 0.09), 2.55, 0);
    cabinDropGroup.add(mr);
  }
  const midRailBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elevW, 0.09, 0.08)), mats.steelRusted);
  midRailBack.position.set(0, 2.55, -elevD / 2 + 0.09);
  cabinDropGroup.add(midRailBack);

  // Open grated skylight roof beams (lets falling sparks & snapping hoist cables read dramatically!)
  const roofCrossGeo = trackGeo(new THREE.BoxGeometry(elevW, 0.14, 0.14));
  for (let i = -2; i <= 2; i++) {
    const rBeam = new THREE.Mesh(roofCrossGeo, mats.steelDark);
    rBeam.position.set(0, elevH + 0.04, i * (elevD * 0.19));
    cabinDropGroup.add(rBeam);
  }
  const roofLongGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.1, elevD));
  for (const rx of [-elevW * 0.25, 0, elevW * 0.25]) {
    const rl = new THREE.Mesh(roofLongGeo, mats.steelRusted);
    rl.position.set(rx, elevH + 0.05, 0);
    cabinDropGroup.add(rl);
  }

  // Safety hazard yellow handrails inside cabin
  const railGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, elevD - 0.6, 8));
  railGeo.rotateX(Math.PI / 2);
  const railL = new THREE.Mesh(railGeo, mats.railYellow);
  railL.position.set(-elevW / 2 + 0.28, 1.08, 0);
  const railR = railL.clone();
  railR.position.x = elevW / 2 - 0.28;
  cabinDropGroup.add(railL, railR);

  // Hoist cables stretching straight up from the central roof girder
  const elevCableMeshes: THREE.Mesh[] = [];
  const hoistCableGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 22.0, 8));
  for (const dx of [-0.55, 0, 0.55]) {
    const cable = new THREE.Mesh(hoistCableGeo, mats.chrome);
    cable.position.set(dx, elevH + 11.0, 0);
    cabinDropGroup.add(cable);
    elevCableMeshes.push(cable);
  }

  // Cabin Descend Lever («ПУСК · ВНИЗ −1») mounted on right wall post
  const leverBase = new THREE.Group();
  leverBase.position.set(elevW / 2 - 0.34, 1.38, 0.65);
  const leverBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.56, 0.36)), mats.steelDark);
  leverBase.add(leverBox);
  const elevLeverArm = new THREE.Group();
  const armBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8)), mats.chrome);
  armBar.position.set(-0.14, 0.08, 0);
  armBar.rotation.z = Math.PI * 0.32;
  const armKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 12, 12)), mats.valveRed);
  armKnob.position.set(-0.28, 0.16, 0);
  elevLeverArm.add(armBar, armKnob);
  leverBase.add(elevLeverArm);
  cabinDropGroup.add(leverBase);

  // Inner sliding steel safety cage grate (encloses cabin front during shaft descent!)
  const cabCageGroup = new THREE.Group();
  cabCageGroup.position.set(0, 0, elevD / 2 - 0.14);
  cabCageGroup.visible = false;
  const barGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, elevH - 0.25, 6));
  const barCount = 11;
  for (let i = 0; i < barCount; i++) {
    const bx = -elevW / 2 + 0.28 + (i / (barCount - 1)) * (elevW - 0.56);
    const bar = new THREE.Mesh(barGeo, mats.steelDark);
    bar.position.set(bx, (elevH - 0.25) / 2 + 0.08, 0);
    cabCageGroup.add(bar);
  }
  const railCrossGeo = trackGeo(new THREE.BoxGeometry(elevW - 0.2, 0.12, 0.08));
  for (const ry of [0.14, 1.35, 2.55, elevH - 0.12]) {
    const cross = new THREE.Mesh(railCrossGeo, mats.steelRusted);
    cross.position.set(0, ry, 0);
    cabCageGroup.add(cross);
  }
  cabinDropGroup.add(cabCageGroup);

  // Live elevator floor indicator LCD panel centered above the front cage header (readable when looking south!)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 256;
  flCanvas.height = 128;
  const flCtx = flCanvas.getContext('2d')!;
  const flTex = trackTex(new THREE.CanvasTexture(flCanvas));
  flTex.colorSpace = THREE.SRGBColorSpace;
  const flMat = trackMat(new THREE.MeshBasicMaterial({ map: flTex }));
  const flPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.44)), flMat);
  flPanel.position.set(0, 2.98, elevD / 2 - 0.26);
  flPanel.rotation.y = Math.PI;
  cabinDropGroup.add(flPanel);
  const flFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.54, 0.1)), mats.steelDark);
  flFrame.position.set(0, 2.98, elevD / 2 - 0.2);
  cabinDropGroup.add(flFrame);
  let lastFloorText = '';
  const drawFloorPanel = (label: string, alarm: boolean) => {
    const key = `${label}|${alarm ? 1 : 0}`;
    if (key === lastFloorText) return;
    lastFloorText = key;
    flCtx.fillStyle = alarm ? '#240706' : '#08120c';
    flCtx.fillRect(0, 0, 256, 128);
    flCtx.strokeStyle = alarm ? '#ff4433' : '#f0b650';
    flCtx.lineWidth = 6;
    flCtx.strokeRect(6, 6, 244, 116);
    flCtx.fillStyle = alarm ? '#ff6254' : '#ffd57a';
    flCtx.font = 'bold 62px "IBM Plex Mono", monospace';
    flCtx.textAlign = 'center';
    flCtx.textBaseline = 'middle';
    flCtx.fillText(label, 128, 66);
    flTex.needsUpdate = true;
  };
  drawFloorPanel('+1', false);

  // Overhead cabin floor indicator lamp
  const elevIndicatorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc668,
      emissive: new THREE.Color(0xff9b38),
      emissiveIntensity: 2.2,
      roughness: 0.3,
      metalness: 0.05,
    }),
  );
  const elevBulb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 12)), elevIndicatorMat);
  elevBulb.position.set(0, elevH - 0.08, 0.2);
  cabinDropGroup.add(elevBulb);

  // Virtual cabin lights pooled via engine dynamicLights (zero permanent PointLights in shader!)
  const elevShaftLight: PrologueVirtualLight = {
    x: map.elevatorCenter.x,
    y: oy + elevH - 0.5,
    z: map.elevatorCenter.z + 0.2,
    color: 0xffb45c,
    intensity: 22,
    distance: 18,
  };

  const elevStrobeLight: PrologueVirtualLight = {
    x: map.elevatorCenter.x,
    y: oy + elevH - 0.2,
    z: map.elevatorCenter.z - 0.4,
    color: 0xff2c1a,
    intensity: 0,
    distance: 22,
  };

  // Falling sparks burst particles pouring through the open roof grate & above cabin!
  const sparkCount = isSoftwareGl ? 48 : isTouchHardware ? 56 : 120;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * (elevW * 0.78);
    sparkPos[i * 3 + 1] = 0.6 + Math.random() * 8.2;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * (elevD * 0.78);
  }
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffc85c,
      size: 0.26,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const elevSparkBurst = new THREE.Points(sparkGeo, sparkMat);
  cabinDropGroup.add(elevSparkBurst);

  // Vertical concrete descent shaft below elevator (only shown during drop cutscene!)
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'prologue_drop_shaft';
  shaftGroup.position.set(map.elevatorCenter.x, oy, map.elevatorCenter.z);
  shaftGroup.visible = false;
  root.add(shaftGroup);

  const shaftH = 60;
  const shaftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262b31,
      roughness: 0.85,
      metalness: 0.16,
      side: THREE.BackSide,
    }),
  );
  const shaftTube = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW + 1.8, shaftH, elevD + 1.8)),
    shaftMat,
  );
  // Top sits flush beneath lobby floor (y = -0.05) so looking south during initial descent sees the real lobby retreating above!
  shaftTube.position.y = -shaftH / 2 - 0.05;
  shaftGroup.add(shaftTube);

  // Vertical steel guide rails flanking the cabin so speed reads cleanly
  const guideRailGeo = trackGeo(new THREE.BoxGeometry(0.18, shaftH, 0.24));
  for (const sx of [-1, 1]) {
    const gr = new THREE.Mesh(guideRailGeo, mats.steelDark);
    gr.position.set(sx * (elevW / 2 + 0.35), -shaftH / 2 - 0.05, 0);
    shaftGroup.add(gr);
  }

  // Horizontal steel I-beam rings & dim amber/red emergency strips rushing past during descent!
  const ringMat = mats.steelRusted;
  const stripMatAmber = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff9a3c }),
  );
  const stripMatRed = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe63526 }),
  );
  for (let y = -1; y >= -shaftH + 2; y -= 4.2) {
    const edgeBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elevW + 1.4, 0.28, 0.3)), ringMat);
    edgeBack.position.set(0, y, -(elevD + 1.2) / 2);
    const edgeFront = edgeBack.clone();
    edgeFront.position.z = (elevD + 1.2) / 2;
    const edgeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.28, elevD + 1.2)), ringMat);
    edgeL.position.set(-(elevW + 1.2) / 2, y, 0);
    const edgeR = edgeL.clone();
    edgeR.position.x = (elevW + 1.2) / 2;
    const isDangerZone = y < -20;
    const strip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.1, 0.14, 0.14)),
      isDangerZone ? stripMatRed : stripMatAmber,
    );
    strip.position.set(0, y + 0.4, -(elevD + 1.0) / 2);
    shaftGroup.add(edgeBack, edgeFront, edgeL, edgeR, strip);
  }

  // --- 5. Sliding Door Builder (Elevator doors & Magnetic Dispatch door) ---
  const createSlidingDoor = (
    cx: number,
    cz: number,
    width: number,
    height: number,
    depth: number,
    isElevator: boolean,
  ): PrologueDoorRig => {
    const pos = map.cellToWorld(cx, cz);
    const leafW = width / 2;
    const leafGeo = trackGeo(new THREE.BoxGeometry(leafW - 0.04, height, depth));
    const leafMat = isElevator ? mats.steelRusted : mats.steelDark;
    const leftLeaf = new THREE.Mesh(leafGeo, leafMat);
    const rightLeaf = new THREE.Mesh(leafGeo, leafMat);
    leftLeaf.position.set(pos.x - leafW / 2, oy + height / 2, pos.z);
    rightLeaf.position.set(pos.x + leafW / 2, oy + height / 2, pos.z);
    root.add(leftLeaf, rightLeaf);

    // Hazard stripe trim bar
    const trimGeo = trackGeo(new THREE.BoxGeometry(leafW - 0.1, 0.22, depth + 0.04));
    const tL = new THREE.Mesh(trimGeo, mats.hazard);
    tL.position.set(0, -height / 2 + 0.35, 0);
    leftLeaf.add(tL);
    const tR = new THREE.Mesh(trimGeo, mats.hazard);
    tR.position.set(0, -height / 2 + 0.35, 0);
    rightLeaf.add(tR);

    // Fixed heavy steel doorway frame (left/right jambs + header lintel)
    const jambGeo = trackGeo(new THREE.BoxGeometry(0.24, height + 0.16, depth + 0.16));
    for (const sx of [-1, 1]) {
      const jamb = new THREE.Mesh(jambGeo, mats.steelDark);
      jamb.position.set(pos.x + sx * (width / 2 + 0.04), oy + (height + 0.16) / 2, pos.z);
      root.add(jamb);
    }
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.34, 0.24, depth + 0.2)), mats.steelDark);
    header.position.set(pos.x, oy + height + 0.12, pos.z);
    root.add(header);

    // Overhead status beacon mounted flush on lintel header
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3b2b,
        emissive: new THREE.Color(0xdf2a1c),
        emissiveIntensity: 2.2,
        roughness: 0.28,
        metalness: 0.1,
      }),
    );
    const beacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.16, 0.16)), beaconMat);
    beacon.position.set(pos.x, oy + height + 0.14, pos.z + depth * 0.6 + 0.06);
    root.add(beacon);

    return {
      leftLeaf,
      rightLeaf,
      baseLeftX: leftLeaf.position.x,
      baseRightX: rightLeaf.position.x,
      openProgress: 0,
      beaconMat,
    };
  };

  const elevDoorRig = createSlidingDoor(11.5, 10.45, CS * 2.0, 3.35, 0.24, true);
  const magDoorRig = createSlidingDoor(11.5, 4.0, CS * 2.0, 3.25, 0.24, false);

  // --- 6. Wall-Mounted Keypad «КП-13» beside Freight Elevator (back flush on north wall cz=10.5!) ---
  const keypadGroup = new THREE.Group();
  keypadGroup.position.set(map.keypad.x, oy + 1.48, map.keypad.z + 0.08);
  root.add(keypadGroup);

  const kpBackplate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.73, 0.032)), mats.steelRusted);
  kpBackplate.position.set(0, 0, -0.068);
  const kpHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.66, 0.15)), mats.steelDark);
  const kpHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.028, 0.23)), mats.steelRusted);
  kpHood.position.set(0, 0.338, 0.038);
  kpHood.rotation.x = 0.12;
  const kpBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.355, 0.195, 0.024)), mats.rubber);
  kpBezel.position.set(0, 0.17, 0.072);
  const kpConduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 1.48, 8)), mats.steelRusted);
  kpConduit.position.set(-0.08, -1.07, -0.02);
  const kpConduitNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.032, 6)), mats.brass);
  kpConduitNut.position.set(-0.08, -0.34, -0.02);
  keypadGroup.add(kpBackplate, kpHousing, kpHood, kpBezel, kpConduit, kpConduitNut);

  const boltGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 6));
  boltGeo.rotateX(Math.PI / 2);
  for (const bx of [-0.215, 0.215]) {
    for (const by of [-0.335, 0.335]) {
      const bolt = new THREE.Mesh(boltGeo, mats.brass);
      bolt.position.set(bx, by, -0.048);
      keypadGroup.add(bolt);
    }
  }

  const kpCanvas = document.createElement('canvas');
  kpCanvas.width = 256;
  kpCanvas.height = 128;
  const kpCtx = kpCanvas.getContext('2d')!;
  const kpTex = trackTex(new THREE.CanvasTexture(kpCanvas));
  kpTex.colorSpace = THREE.SRGBColorSpace;
  const kpScreenMat = trackMat(
    new THREE.MeshBasicMaterial({ map: kpTex }),
  );
  const kpScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.31, 0.15)), kpScreenMat);
  kpScreen.position.set(0, 0.17, 0.088);
  keypadGroup.add(kpScreen);

  const updateKeypadScreen = (text: string, state: 'off' | 'ready' | 'error' | 'unlocked') => {
    kpCtx.fillStyle = state === 'off' ? '#070908' : state === 'error' ? '#240808' : state === 'unlocked' ? '#062014' : '#081a12';
    kpCtx.fillRect(0, 0, 256, 128);
    kpCtx.strokeStyle = state === 'off' ? '#262b2c' : state === 'error' ? '#e83e32' : state === 'unlocked' ? '#58e89a' : '#e0a244';
    kpCtx.lineWidth = 6;
    kpCtx.strokeRect(6, 6, 244, 116);
    kpCtx.fillStyle = state === 'off' ? '#394042' : state === 'error' ? '#ff7066' : state === 'unlocked' ? '#7effb8' : '#ffd27e';
    kpCtx.font = 'bold 46px "IBM Plex Mono", monospace';
    kpCtx.textAlign = 'center';
    kpCtx.textBaseline = 'middle';
    kpCtx.fillText(text, 128, 66);
    kpTex.needsUpdate = true;
  };
  updateKeypadScreen('OFF', 'off');

  const keypadLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcc2b20,
      emissive: new THREE.Color(0x9a1a12),
      emissiveIntensity: 1.6,
      roughness: 0.3,
      metalness: 0.1,
    }),
  );
  const kpLedCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.02, 12)).rotateX(Math.PI / 2), mats.steelDark);
  kpLedCollar.position.set(0.14, 0.285, 0.078);
  const kpLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 12, 12)), keypadLedMat);
  kpLed.position.set(0.14, 0.285, 0.088);
  keypadGroup.add(kpLedCollar, kpLed);

  // Recessed 3x4 keypad pad with steel button bezels
  const kpPadPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.33, 0.016)), mats.rubber);
  kpPadPlate.position.set(0, -0.128, 0.076);
  keypadGroup.add(kpPadPlate);
  const btnGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.052, 0.026));
  const btnCapGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.04, 0.012));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = -0.085 + c * 0.085;
      const by = -0.02 - r * 0.072;
      const btn = new THREE.Mesh(btnGeo, mats.steelDark);
      btn.position.set(bx, by, 0.082);
      const cap = new THREE.Mesh(btnCapGeo, r === 3 && c === 2 ? mats.valveRed : mats.brass);
      cap.position.set(bx, by, 0.094);
      keypadGroup.add(btn, cap);
    }
  }

  // --- 7. Dynamic CRT Overlay Screens (hidden until GLTF CRTs mount, then snapped flush to glass face!) ---
  const crtOverlaysByPropId = new Map<string, THREE.Mesh>();
  const crtDefs: Array<{ propId: string; tex: THREE.CanvasTexture }> = [
    {
      propId: 'p_g_crt',
      tex: trackTex(makeCrtScreenTexture('КПП · КАМЕРА 01', ['СТАТУС: ТРЕВОГА', 'ДВЕРЬ: БЛОК.', 'ЛИФТ: НЕТ ПИТ.'], '#69b88a')),
    },
    {
      propId: 'p_a_crt',
      tex: trackTex(makeCrtScreenTexture('АРХИВ · СХЕМА', ['КАРТА ЗАВОДА №13', 'ПЕРЕДАЧА НА ТЕЛ.', '[E] СКАЧАТЬ'], '#5be69c')),
    },
    {
      propId: 'p_d_crt1',
      tex: trackTex(makeCrtScreenTexture('СХЕМА ЗАВОДА №13', ['ЛИФТ · ЦЕХ −1', 'ПЕРЕДАЧА НА ТЕЛ.', '[E] СКАЧАТЬ'], '#5be69c')),
    },
    {
      propId: 'p_d_crt2',
      tex: trackTex(makeCrtScreenTexture('СХЕМА СМЕНЫ', ['ГЕН-13: ОЖИДАНИЕ', 'МАГ.ЗАМОК: АВТО', '03:12:41'], '#e6a64e')),
    },
  ];
  for (const s of crtDefs) {
    const plane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1, 1)),
      trackMat(new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, opacity: 0.9 })),
    );
    plane.visible = false;
    root.add(plane);
    crtOverlaysByPropId.set(s.propId, plane);
  }

  // --- 8. Denis Eerie Silhouette (appears briefly in Dispatch corridor window!) ---
  const denisSilhouette = new THREE.Group();
  denisSilhouette.name = 'prologue_denis_silhouette';
  const silMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x050506, transparent: true, opacity: 0, depthWrite: false }),
  );
  const silBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 1.15, 6, 12)), silMat);
  silBody.position.y = 0.95;
  const silHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 12)), silMat);
  silHead.position.y = 1.85;
  const silEyeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff3b22, transparent: true, opacity: 0, depthWrite: false }),
  );
  const silEyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), silEyeMat);
  silEyeL.position.set(-0.07, 1.88, 0.19);
  const silEyeR = silEyeL.clone();
  silEyeR.position.x = 0.07;
  denisSilhouette.add(silBody, silHead, silEyeL, silEyeR);
  const silPos = map.cellToWorld(11.5, 6.1);
  denisSilhouette.position.set(silPos.x, oy, silPos.z);
  denisSilhouette.visible = false;
  root.add(denisSilhouette);

  let denisCloneAttached = false;
  const attachDenisSilhouette = (denisBody: THREE.Group) => {
    if (denisCloneAttached) return;
    denisCloneAttached = true;
    const cloned = denisBody.clone(true);
    const lightsToRemove: THREE.Object3D[] = [];
    cloned.traverse((obj) => {
      if ((obj as THREE.Light).isLight) {
        lightsToRemove.push(obj);
        return;
      }
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.material = silMat;
        m.castShadow = false;
        m.receiveShadow = false;
      }
    });
    for (const l of lightsToRemove) {
      l.parent?.remove(l);
    }
    // Replace primitive placeholder with Denis's real humanoid silhouette keeping red eyes on top
    silBody.visible = false;
    silHead.visible = false;
    denisSilhouette.add(cloned);
    silEyeL.position.set(-0.075, 1.9, 0.24);
    silEyeR.position.set(0.075, 1.9, 0.24);
  };

  // --- 9. Interactive Pickups & Clue Documents (composite steel-framed industrial tables + clutter + contact shadows) ---
  const clueMeshes = new Map<string, THREE.Group>();
  const clueSheetMats = new Map<string, THREE.MeshStandardMaterial>();
  const clueClutterMap: Record<string, 'clue_guard' | 'clue_archive' | 'clue_gen' | 'clue_dispatch'> = {
    prologue_clue_1: 'clue_guard',
    prologue_clue_2: 'clue_archive',
    prologue_clue_3: 'clue_gen',
    prologue_clue_4: 'clue_dispatch',
  };
  for (const clue of map.clues) {
    const sheetTex = createPrologueClueSheetTexture(clue.digit, clue.digitIndex, trackTex);
    const sheetMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: sheetTex,
        emissiveMap: sheetTex,
        emissive: new THREE.Color(0xdcc28c),
        emissiveIntensity: 0.24,
        roughness: 0.88,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const cg = makePaperClueGroup(mats, true, sheetMat);
    cg.add(makeIndustrialTable(0.84, 0.88, 0.68, mats, trackGeo));
    attachPrologueDeskClutter(cg, clueClutterMap[clue.id] ?? 'clue_guard', mats, { trackGeo, trackMat, trackTex });
    cg.position.set(clue.x, oy + 0.88, clue.z);
    cg.rotation.y = clue.rotY;
    root.add(cg);
    addContactShadow(clue.x, clue.z, 1.2, 1.04);
    clueMeshes.set(clue.id, cg);
    clueSheetMats.set(clue.id, sheetMat);
  }

  const refreshClueSheets = () => {
    for (const clue of map.clues) {
      const mat = clueSheetMats.get(clue.id);
      if (!mat) continue;
      const oldMap = mat.map;
      const freshTex = createPrologueClueSheetTexture(clue.digit, clue.digitIndex, trackTex);
      mat.map = freshTex;
      mat.emissiveMap = freshTex;
      mat.needsUpdate = true;
      oldMap?.dispose();
    }
  };

  const noteMeshes = new Map<string, THREE.Group>();
  for (const note of map.notes) {
    const nTex = createPrologueNoteSheetTexture(note.title, trackTex);
    const nMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: nTex,
        emissiveMap: nTex,
        emissive: new THREE.Color(0xcab98b),
        emissiveIntensity: 0.2,
        roughness: 0.9,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const ng = makePaperClueGroup(mats, false, nMat);
    ng.add(makeIndustrialTable(0.78, 0.84, 0.64, mats, trackGeo));
    attachPrologueDeskClutter(
      ng,
      note.id === 'prologue_note_workshop' ? 'note_workshop' : 'note_entry',
      mats,
      { trackGeo, trackMat, trackTex },
    );
    ng.position.set(note.x, oy + 0.84, note.z);
    ng.rotation.y = note.rotY;
    root.add(ng);
    addContactShadow(note.x, note.z, 1.14, 1.0);
    noteMeshes.set(note.id, ng);
  }

  const batteryMeshes = new Map<string, THREE.Group>();
  for (const bat of map.batteries) {
    const bg = makeBatteryGroup(mats);
    bg.position.set(bat.x, oy, bat.z);
    root.add(bg);
    addContactShadow(bat.x, bat.z, 0.44, 0.44);
    batteryMeshes.set(bat.id, bg);
  }

  const tapeMeshes = new Map<string, { group: THREE.Group; ledMat: THREE.MeshStandardMaterial }>();
  const tapeReelSets: THREE.Object3D[][] = [];
  for (const tape of map.tapes) {
    const tg = buildVintageCassetteDeck(mats, { trackGeo, trackMat, trackTex });
    tg.group.add(makeIndustrialTable(0.78, 0.8, 0.6, mats, trackGeo));
    tg.group.position.set(tape.x, oy + 0.8, tape.z);
    root.add(tg.group);
    addContactShadow(tape.x, tape.z, 1.14, 0.96);
    tapeMeshes.set(tape.id, { group: tg.group, ledMat: tg.ledMat });
    tapeReelSets.push(tg.reels);
  }

  const fuelCanMesh = makeFuelCanFallback(mats);
  fuelCanMesh.position.set(map.fuelCan.x, oy + 0.044, map.fuelCan.z);
  root.add(fuelCanMesh);
  addContactShadow(map.fuelCan.x, map.fuelCan.z, 0.72, 0.58);

  const flashlightPickupMesh = makeFlashlightPickupGroup(mats, trackGeo);
  flashlightPickupMesh.position.set(map.flashlightPickup.x, oy + 0.72, map.flashlightPickup.z);
  root.add(flashlightPickupMesh);
  addContactShadow(map.flashlightPickup.x, map.flashlightPickup.z, 1.12, 0.98);

  const radarPickupMesh = makeRadarPickupGroup(mats, trackGeo);
  radarPickupMesh.position.set(map.radarPickup.x, oy + 0.84, map.radarPickup.z);
  radarPickupMesh.visible = false;
  root.add(radarPickupMesh);

  // Mount previously unused Soviet sprite textures (Exit sign, Hazard plate, Card reader, Switch bank)
  const spriteLoader = new THREE.TextureLoader();
  const loadDecalTex = (url: string) => {
    const t = spriteLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return trackTex(t);
  };
  const exitTex = loadDecalTex(assetUrl('assets/aistudio/board__5__d684f405.png'));
  const hazardTex = loadDecalTex(assetUrl('assets/aistudio/board__6__136531e1.png'));
  const cardReaderTex = loadDecalTex(assetUrl('assets/aistudio/misc__2__deaf8a8f.png'));
  const toggleBankTex = loadDecalTex(assetUrl('assets/aistudio/misc__4__f8d07871.png'));

  const elevSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 0.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: exitTex, transparent: true })),
  );
  elevSign.position.set(map.elevatorCenter.x, oy + 3.05, map.elevatorCabinZone.maxZ + 0.08);
  root.add(elevSign);

  const genHazard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.15, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.72, metalness: 0.15 })),
  );
  genHazard.position.set(map.generator.x - 0.56, oy + 1.55, map.generator.z);
  genHazard.rotation.y = -Math.PI * 0.5;
  root.add(genHazard);

  const kpCardReader = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.24, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ map: cardReaderTex, roughness: 0.5, metalness: 0.35 })),
  );
  kpCardReader.position.set(map.keypad.x + 0.34, oy + 1.32, map.keypad.z + 0.04);
  kpCardReader.rotation.y = map.keypad.rotY;
  root.add(kpCardReader);

  const genSwitches = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.36, 0.24)),
    trackMat(new THREE.MeshStandardMaterial({ map: toggleBankTex, roughness: 0.55, metalness: 0.25 })),
  );
  genSwitches.position.set(map.generator.x + 0.52, oy + 1.18, map.generator.z + 0.26);
  genSwitches.rotation.y = Math.PI * 0.5;
  root.add(genSwitches);

  // --- 10. Scene Lights & Ceiling-Mounted Fixtures (flush to concrete slab oy + WH!) ---
  const stovePos = map.cellToWorld(10.2, 19.3);
  const lightRefs: Array<{
    state: PrologueVirtualLight;
    baseIntensity: number;
    flicker: boolean;
    seed: number;
    kind: string;
  }> = [];
  // Include pooled virtual lights for Dispatch beacon, elevator cabin lamp, hero flashlight pickup & map PCs
  const pickupFlLight: PrologueVirtualLight = {
    x: map.flashlightPickup.x + 0.18,
    y: oy + 1.0,
    z: map.flashlightPickup.z,
    color: 0xffcb78,
    intensity: 3.4,
    distance: 5.2,
  };
  const pickupRadarLight: PrologueVirtualLight = {
    x: map.radarPickup.x,
    y: oy + 1.14,
    z: map.radarPickup.z,
    color: 0x4ee890,
    intensity: 0,
    distance: 5.0,
  };
  const archivePcDef = map.props.find((p) => p.id === 'p_a_crt');
  const dispatchPcDef = map.props.find((p) => p.id === 'p_d_crt1');
  const archivePcLight: PrologueVirtualLight = {
    x: archivePcDef ? archivePcDef.x : map.radarPickup.x,
    y: oy + 1.45,
    z: archivePcDef ? archivePcDef.z : map.radarPickup.z,
    color: 0x4fe89e,
    intensity: archivePcDef ? 2.8 : 0,
    distance: 5.6,
  };
  const dispatchPcLight: PrologueVirtualLight = {
    x: dispatchPcDef ? dispatchPcDef.x : map.elevatorCenter.x,
    y: oy + 1.45,
    z: dispatchPcDef ? dispatchPcDef.z + 0.25 : map.elevatorCenter.z,
    color: 0x4fe89e,
    intensity: dispatchPcDef ? 2.8 : 0,
    distance: 5.6,
  };
  const virtualLightPool: PrologueVirtualLight[] = [
    detailAnims.beaconLight,
    elevShaftLight,
    elevStrobeLight,
    pickupFlLight,
    pickupRadarLight,
    archivePcLight,
    dispatchPcLight,
  ];
  const canopyGeo = trackGeo(new THREE.BoxGeometry(1.24, 0.08, 0.3));
  const capGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.09, 0.24));
  for (const l of map.lights) {
    if (l.kind === 'elevator') {
      // Cabin owns its own dynamic elevBulb & virtual elevShaftLight
      continue;
    }

    const lx = l.kind === 'stove' ? stovePos.x + 0.1 : l.x;
    const ly = l.kind === 'stove' ? oy + 1.25 : oy + WH - 0.34;
    const lz = l.kind === 'stove' ? stovePos.z + 0.1 : l.z;
    const state: PrologueVirtualLight = {
      x: lx,
      y: ly,
      z: lz,
      color: l.color,
      intensity: l.intensity,
      distance: l.distance,
    };
    virtualLightPool.push(state);
    lightRefs.push({ state, baseIntensity: l.intensity, flicker: Boolean(l.flicker), seed: l.seed, kind: l.kind });

    // Mount authentic suspended Soviet industrial pendant trough/cage lamps with steel rods & reflectors!
    if (l.kind === 'fluorescent' || l.kind === 'crt') {
      const fixtureGroup = new THREE.Group();
      fixtureGroup.position.set(l.x, oy + WH, l.z);
      // Ceiling anchor plate & twin suspension rods
      const suspH = 0.22;
      const rodGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, suspH, 6));
      for (const sx of [-0.42, 0.42]) {
        const rod = new THREE.Mesh(rodGeo, mats.steelDark);
        rod.position.set(sx, -suspH / 2, 0);
        fixtureGroup.add(rod);
      }
      const canopy = new THREE.Mesh(canopyGeo, mats.steelDark);
      canopy.position.y = -suspH;
      fixtureGroup.add(canopy);
      const wingGeo = trackGeo(new THREE.BoxGeometry(1.26, 0.025, 0.14));
      for (const sz of [-1, 1]) {
        const wing = new THREE.Mesh(wingGeo, mats.steelRusted);
        wing.position.set(0, -suspH - 0.035, sz * 0.18);
        wing.rotation.x = sz * 0.48;
        fixtureGroup.add(wing);
      }
      const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: l.color }));
      for (const tz of [-0.065, 0.065]) {
        const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.12, 8)), bulbMat);
        tube.rotation.z = Math.PI / 2;
        tube.position.set(0, -suspH - 0.068, tz);
        fixtureGroup.add(tube);
      }
      for (const sx of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, mats.steelDark);
        cap.position.set(sx * 0.58, -suspH - 0.06, 0);
        fixtureGroup.add(cap);
      }
      root.add(fixtureGroup);
    } else if (l.kind === 'sodium' || l.kind === 'emergency') {
      const fixtureGroup = new THREE.Group();
      fixtureGroup.position.set(l.x, oy + WH, l.z);
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6)), mats.steelDark);
      stem.position.y = -0.14;
      fixtureGroup.add(stem);
      const shade = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.32, 0.2, 14, 1, true)),
        mats.steelRusted,
      );
      shade.position.y = -0.3;
      fixtureGroup.add(shade);
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: l.color })),
      );
      bulb.position.y = -0.38;
      fixtureGroup.add(bulb);
      const cage = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.14, 0.012, 6, 14)),
        mats.steelDark,
      );
      cage.rotation.x = Math.PI / 2;
      cage.position.y = -0.4;
      fixtureGroup.add(cage);
      root.add(fixtureGroup);
    }
  }

  // Atmospheric floating dust motes inside the lobby & archive
  const dustCount = isSoftwareGl ? 60 : isTouchHardware ? 80 : 220;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = ox + (2 + Math.random() * 20) * CS;
    dustPos[i * 3 + 1] = oy + 0.3 + Math.random() * (WH - 0.6);
    dustPos[i * 3 + 2] = oz + (2 + Math.random() * 19) * CS;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xd8cdb8,
      size: 0.09,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      map: mats.softParticleTex,
    }),
  );
  const dustPts = new THREE.Points(dustGeo, dustMat);
  root.add(dustPts);

  // Warm rising ember motes above the burning barrel stove in Vestibule
  const emberCount = isSoftwareGl ? 14 : isTouchHardware ? 18 : 34;
  const emberBase = new Float32Array(emberCount * 3);
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeeds = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberBase[i * 3] = stovePos.x + (Math.random() - 0.5) * 0.42;
    emberBase[i * 3 + 1] = oy + 0.72 + Math.random() * 1.1;
    emberBase[i * 3 + 2] = stovePos.z + (Math.random() - 0.5) * 0.42;
    emberPos[i * 3] = emberBase[i * 3];
    emberPos[i * 3 + 1] = emberBase[i * 3 + 1];
    emberPos[i * 3 + 2] = emberBase[i * 3 + 2];
    emberSpeeds[i] = 0.55 + Math.random() * 0.85;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  const emberAttr = new THREE.BufferAttribute(emberPos, 3);
  emberGeo.setAttribute('position', emberAttr);
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xff8c32,
      size: 0.085,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: mats.softParticleTex,
    }),
  );
  const stoveEmbers = new THREE.Points(emberGeo, emberMat);
  root.add(stoveEmbers);

  // --- 11. Async GLTF Asset Hydration ---
  const modelHolder = new THREE.Group();
  modelHolder.name = 'prologue_gltf_props';
  root.add(modelHolder);
  let modelsApplied = false;

  const applyLoadedModels = (pack: ModelAssetPack) => {
    if (modelsApplied) return;
    modelsApplied = true;
    const placedById = new Map<string, THREE.Object3D>();
    const tempBox = new THREE.Box3();
    const tempSize = new THREE.Vector3();
    const tempCenter = new THREE.Vector3();

    const buildClone = (asset: NonNullable<ModelAssetPack['models'][keyof ModelAssetPack['models']]>, scale: number, layFlat?: boolean) => {
      const clone = cloneNormalizedModel(asset, scale);
      if (layFlat) {
        const inner = new THREE.Group();
        while (clone.children.length > 0) {
          inner.add(clone.children[0]);
        }
        inner.rotation.x = Math.PI / 2;
        clone.add(inner);
      }
      return clone;
    };

    // Pass 1: Floor props and wall-mounted props (no parent attachment)
    for (const p of map.props) {
      if (p.mountOnParentId) continue;
      const asset = pack.models[p.model];
      if (!asset) continue;
      const rawScale = p.scale ?? 1;
      const scale =
        p.model === 'crt_monitor'
          ? (0.46 / Math.max(0.1, asset.size.y)) * rawScale
          : rawScale;
      const clone = buildClone(asset, scale, p.layFlat);
      clone.position.set(p.x, oy + (p.y ?? 0), p.z);
      clone.rotation.y = p.rotY;

      if (p.wallFlush) {
        // Push center-pivoted wall props (e.g. power_box) outward by half local Z depth so back hugs wall
        const halfDepth = asset.size.z * scale * 0.5;
        clone.position.x += Math.sin(p.rotY) * halfDepth;
        clone.position.z += Math.cos(p.rotY) * halfDepth;
      }

      modelHolder.add(clone);
      if (p.model === 'industrial_wall_lamp') {
        const backPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.34, 0.05)), mats.steelDark);
        backPlate.position.set(p.x + Math.sin(p.rotY) * 0.02, oy + (p.y ?? 0) + 0.14, p.z + Math.cos(p.rotY) * 0.02);
        backPlate.rotation.y = p.rotY;
        modelHolder.add(backPlate);
        const halo = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(1.15, 1.15)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: mats.softParticleTex,
              color: 0xffd29a,
              transparent: true,
              opacity: 0.28,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          ),
        );
        halo.position.set(p.x + Math.sin(p.rotY) * 0.055, oy + (p.y ?? 0) + 0.14, p.z + Math.cos(p.rotY) * 0.055);
        halo.rotation.y = p.rotY;
        modelHolder.add(halo);
      }
      if (!p.wallFlush && ((p.y ?? 0) === 0 || p.model === 'crt_monitor')) {
        // Seat floor props at oy, generator on its raised pad, and desk-top CRTs flush on p.y
        const targetFloorY = p.id === 'p_gen_hero' ? oy + 0.06 : oy + (p.y ?? 0);
        groundToY(clone, targetFloorY);
        tempBox.setFromObject(clone);
        tempBox.getSize(tempSize);
        tempBox.getCenter(tempCenter);
        if (p.id === 'p_stove') {
          detailAnims.setStoveAnchor(tempCenter.x, tempBox.min.y, tempBox.max.y, tempCenter.z);
        }
        if ((p.y ?? 0) === 0) {
          addContactShadow(tempCenter.x, tempCenter.z, Math.max(0.45, tempSize.x + 0.28), Math.max(0.45, tempSize.z + 0.28));
        }
      }
      placedById.set(p.id, clone);
      if (p.model === 'crt_monitor') {
        const overlay = crtOverlaysByPropId.get(p.id);
        if (overlay) {
          clone.updateMatrixWorld(true);
          tempBox.setFromObject(clone);
          tempBox.getSize(tempSize);
          tempBox.getCenter(tempCenter);
          const frontOffset = asset.size.z * scale * 0.45 + 0.008;
          overlay.scale.set(
            Math.max(0.18, asset.size.x * scale * 0.62),
            Math.max(0.14, asset.size.y * scale * 0.46),
            1,
          );
          overlay.position.set(
            tempCenter.x + Math.sin(p.rotY) * frontOffset,
            tempBox.min.y + tempSize.y * 0.56,
            tempCenter.z + Math.cos(p.rotY) * frontOffset,
          );
          overlay.rotation.set(0, p.rotY, 0);
          overlay.visible = true;
        }
      }
    }

    // Pass 2: Child props mounted cleanly onto parent GLTF Box3.max.y (CRTs on crates, hammer on cart)
    for (const p of map.props) {
      if (!p.mountOnParentId) continue;
      const asset = pack.models[p.model];
      const parent = placedById.get(p.mountOnParentId);
      if (!asset || !parent) continue;
      const rawScale = p.scale ?? 1;
      // Match main factory CRT normalization (raw GLTF is ~3x oversized otherwise)
      const scale =
        p.model === 'crt_monitor'
          ? (0.46 / Math.max(0.1, asset.size.y)) * rawScale
          : rawScale;
      parent.updateMatrixWorld(true);
      tempBox.setFromObject(parent);
      tempBox.getCenter(tempCenter);
      const topY = tempBox.max.y;

      const clone = buildClone(asset, scale, p.layFlat);
      clone.position.set(tempCenter.x, topY, tempCenter.z);
      clone.rotation.y = p.rotY;
      modelHolder.add(clone);
      clone.updateMatrixWorld(true);
      groundToY(clone, topY);
      placedById.set(p.id, clone);

      // Attach matching CRT glowing overlay flush inside this monitor's actual glass bezel
      const overlay = crtOverlaysByPropId.get(p.id);
      if (overlay) {
        clone.updateMatrixWorld(true);
        tempBox.setFromObject(clone);
        tempBox.getSize(tempSize);
        tempBox.getCenter(tempCenter);
        const frontOffset = asset.size.z * scale * 0.45 + 0.008;
        overlay.scale.set(
          Math.max(0.18, asset.size.x * scale * 0.62),
          Math.max(0.14, asset.size.y * scale * 0.46),
          1,
        );
        overlay.position.set(
          tempCenter.x + Math.sin(p.rotY) * frontOffset,
          tempBox.min.y + tempSize.y * 0.56,
          tempCenter.z + Math.cos(p.rotY) * frontOffset,
        );
        overlay.rotation.set(0, p.rotY, 0);
        overlay.visible = true;
      }
    }

    // Upgrade fuel canister with the crisp real red jerrycan GLTF grounded flush to oy!
    const jerryAsset = pack.models.jerrycan;
    if (jerryAsset) {
      for (const name of ['fuelFallbackBody', 'fuelFallbackHandle', 'fuelFallbackSpout']) {
        const old = fuelCanMesh.getObjectByName(name);
        if (old) old.visible = false;
      }
      const realCan = cloneNormalizedModel(jerryAsset, 1.32);
      fuelCanMesh.add(realCan);
      fuelCanMesh.updateMatrixWorld(true);
      tempBox.setFromObject(realCan);
      if (Number.isFinite(tempBox.min.y)) {
        // Seat jerrycan strictly on top of the Workshop steel drip tray (oy + 0.044)
        realCan.position.y += oy + 0.044 - tempBox.min.y;
      }
    }
  };

  const updateDoorAnim = (rig: PrologueDoorRig, open: boolean, dt: number) => {
    const target = open ? 1 : 0;
    rig.openProgress += (target - rig.openProgress) * Math.min(1, dt * 3.8);
    const shift = rig.openProgress * (CS * 0.92);
    rig.leftLeaf.position.x = rig.baseLeftX - shift;
    rig.rightLeaf.position.x = rig.baseRightX + shift;
    rig.beaconMat.color.setHex(open ? 0x56f098 : 0xff3b2b);
    rig.beaconMat.emissive.setHex(open ? 0x26b868 : 0xdf2a1c);
  };

  const updateEffects = (
    time: number,
    dt: number,
    generatorStarted: boolean,
    elevatorUnlocked: boolean,
    magDoorOpen: boolean,
    silhouetteAlpha: number,
    mapDownloaded = false,
  ) => {
    // Animate sliding doors & overhead beacons
    updateDoorAnim(elevDoorRig, elevatorUnlocked, dt);
    updateDoorAnim(magDoorRig, magDoorOpen, dt);

    // Energize armored floor cable & keypad LED when generator runs
    if (generatorStarted) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 4.2);
      powerCableMat.color.setHex(0x1b4730);
      powerCableMat.emissive.setHex(elevatorUnlocked ? 0x42e88a : 0xd99b38);
      powerCableMat.emissiveIntensity = 0.55 + pulse * 0.45;
      keypadLedMat.color.setHex(elevatorUnlocked ? 0x52f298 : 0xffb647);
      keypadLedMat.emissive.setHex(elevatorUnlocked ? 0x25b864 : 0xd98020);
    } else {
      powerCableMat.color.setHex(0x3b1815);
      powerCableMat.emissive.setHex(0x9a2018);
      powerCableMat.emissiveIntensity = 0.25 + 0.15 * Math.sin(time * 2.0);
      keypadLedMat.color.setHex(0xcc2b20);
      keypadLedMat.emissive.setHex(0x9a1a12);
    }

    // Subtle breathing glow halos on uncollected clues & fuel canister
    const haloPulse = 0.28 + 0.18 * Math.sin(time * 3.1);
    clueMeshes.forEach((cg) => {
      if (!cg.visible) return;
      const halo = cg.getObjectByName('clueHalo') as THREE.Mesh | undefined;
      if (halo) {
        (halo.material as THREE.MeshBasicMaterial).opacity = haloPulse;
        halo.scale.setScalar(0.95 + Math.sin(time * 2.6) * 0.08);
      }
    });
    if (fuelCanMesh.visible) {
      const fHalo = fuelCanMesh.getObjectByName('fuelHalo') as THREE.Mesh | undefined;
      if (fHalo) {
        (fHalo.material as THREE.MeshBasicMaterial).opacity = 0.36 + 0.22 * Math.sin(time * 3.6);
        fHalo.scale.setScalar(0.92 + Math.sin(time * 2.9) * 0.1);
      }
    }
    if (flashlightPickupMesh.visible) {
      const flHalo = flashlightPickupMesh.getObjectByName('pickupHalo') as THREE.Mesh | undefined;
      if (flHalo) {
        (flHalo.material as THREE.MeshBasicMaterial).opacity = 0.34 + 0.2 * Math.sin(time * 3.3);
        flHalo.scale.setScalar(0.94 + Math.sin(time * 2.8) * 0.08);
      }
    }
    if (radarPickupMesh.visible) {
      const rHalo = radarPickupMesh.getObjectByName('pickupHalo') as THREE.Mesh | undefined;
      if (rHalo) {
        (rHalo.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.22 * Math.sin(time * 4.0);
        rHalo.scale.setScalar(0.94 + Math.sin(time * 3.0) * 0.09);
      }
      const rBlip = radarPickupMesh.getObjectByName('radarBlip') as THREE.Mesh | undefined;
      if (rBlip) {
        rBlip.visible = Math.sin(time * 5.2) > -0.25;
      }
    }

    // Flicker virtual fluorescent/emergency/stove lights atmospherically (pooled in engine.dynamicLights)
    for (const lr of lightRefs) {
      const boost = generatorStarted && lr.kind !== 'stove' ? 1.28 : 1.0;
      if (lr.kind === 'stove') {
        lr.state.intensity = lr.baseIntensity * 1.22 * (0.88 + Math.sin(time * 7.2 + lr.seed) * 0.12 + Math.sin(time * 13.7) * 0.05);
      } else if (lr.flicker) {
        const wave = Math.sin(time * 3.4 + lr.seed * 4.1) * Math.sin(time * 17.3 + lr.seed * 2.7);
        const drop = wave > 0.86 ? 0.35 : 1.0;
        lr.state.intensity = lr.baseIntensity * boost * drop;
      } else {
        lr.state.intensity = lr.baseIntensity * boost;
      }
    }
    pickupFlLight.intensity = flashlightPickupMesh.visible ? 3.4 : 0;
    pickupRadarLight.intensity = 0;
    const pcPulse = mapDownloaded ? 0.9 : 2.4 + Math.sin(time * 2.8) * 0.45;
    archivePcLight.intensity = archivePcDef ? pcPulse : 0;
    dispatchPcLight.intensity = dispatchPcDef ? pcPulse : 0;
    // Keep virtual cabin lamp position synced with moving cabinDropGroup
    elevShaftLight.y = cabinDropGroup.position.y + elevH - 0.5;
    elevStrobeLight.y = cabinDropGroup.position.y + elevH - 0.2;

    // Slow gentle dust drift & rising vestibule stove embers
    dustPts.position.y = Math.sin(time * 0.24) * 0.16;
    for (let i = 0; i < emberCount; i++) {
      const cycle = ((time * emberSpeeds[i] + i * 0.37) % 1.45);
      emberPos[i * 3] = emberBase[i * 3] + Math.sin(time * 2.4 + i) * 0.07;
      emberPos[i * 3 + 1] = oy + 0.72 + cycle;
      emberPos[i * 3 + 2] = emberBase[i * 3 + 2] + Math.cos(time * 2.1 + i * 1.3) * 0.07;
    }
    emberAttr.needsUpdate = true;

    // Update room-by-room architectural animations (stove flame, cable current pulses, HV LEDs, smoke, water drips)
    detailAnims.update(time, dt, generatorStarted, elevatorUnlocked, magDoorOpen);
    for (const reels of tapeReelSets) {
      reels.forEach((r, idx) => {
        r.rotation.y = time * (idx === 0 ? 0.65 : 0.78);
      });
    }

    // Denis eerie silhouette behind frosted upper gallery glass
    const showSil = silhouetteAlpha > 0.01;
    denisSilhouette.visible = showSil;
    if (showSil) {
      silMat.opacity = silhouetteAlpha * 0.92;
      silEyeMat.opacity = silhouetteAlpha * 0.85;
      denisSilhouette.position.x = silPos.x + Math.sin(time * 0.9) * 0.65;
    }
  };

  const setDropState = (
    cabinOffsetY: number,
    snapAmt: number,
    strobe: number,
    sparkAmt: number,
    elapsedSec = 0,
    floorLabel = '+1',
  ) => {
    cabinDropGroup.position.y = oy + cabinOffsetY;
    elevShaftLight.y = cabinDropGroup.position.y + elevH - 0.5;
    elevStrobeLight.y = cabinDropGroup.position.y + elevH - 0.2;
    cabCageGroup.visible = cabinOffsetY < -0.05 || snapAmt > 0.02 || strobe > 0.05;
    drawFloorPanel(floorLabel, strobe > 0.25 || floorLabel === 'ERR');
    elevLeverArm.rotation.z = -snapAmt * 0.75;
    elevStrobeLight.intensity = strobe * 34;
    elevShaftLight.intensity = Math.max(4.5, 22 * (1 - snapAmt * 0.55));
    elevIndicatorMat.color.setHex(strobe > 0.3 ? 0xff422e : 0xffc668);
    elevIndicatorMat.emissive.setHex(strobe > 0.3 ? 0xd42214 : 0xff9b38);
    sparkMat.opacity = sparkAmt;
    if (sparkAmt > 0.05) {
      elevSparkBurst.rotation.y = elapsedSec * 1.8;
      // Continuous downward shower through the open skylight roof
      elevSparkBurst.position.y = -((elapsedSec * 5.2) % 3.6);
    } else {
      elevSparkBurst.position.y = 0;
    }
    elevCableMeshes.forEach((c, idx) => {
      c.position.x =
        -0.55 + idx * 0.55 + (snapAmt > 0.02 ? Math.sin(elapsedSec * 42 + idx * 1.9) * 0.16 * snapAmt : 0);
      c.visible = snapAmt < 0.88;
    });
  };

  const applyDynamicLights = (
    pool: THREE.PointLight[],
    camX: number,
    camZ: number,
    inDropCutscene: boolean,
  ) => {
    if (pool.length === 0) return;
    if (inDropCutscene) {
      // Dedicated warm cabin lamp + red emergency strobe inside dropping shaft
      const slots: PrologueVirtualLight[] = [elevShaftLight, elevStrobeLight];
      for (let i = 0; i < pool.length; i++) {
        const pl = pool[i];
        if (i < slots.length && slots[i].intensity > 0.01) {
          const s = slots[i];
          pl.position.set(s.x, s.y, s.z);
          pl.color.setHex(s.color);
          pl.intensity = s.intensity;
          pl.distance = s.distance;
          pl.decay = 1.48;
        } else if (pl.intensity !== 0) {
          pl.intensity = 0;
        }
      }
      return;
    }

    // Select nearest active virtual lights to camera without per-frame array allocations
    const n = pool.length;
    const chosen: Array<PrologueVirtualLight | null> = new Array(n).fill(null);
    const chosenD2: number[] = new Array(n).fill(Infinity);
    for (let i = 0; i < virtualLightPool.length; i++) {
      const vl = virtualLightPool[i];
      if (vl.intensity <= 0.05) continue;
      const dx = vl.x - camX;
      const dz = vl.z - camZ;
      const d2 = dx * dx + dz * dz;
      // Only consider lights within reasonable range (keeps GPU warm and avoids distant leak)
      if (d2 > 38 * 38) continue;
      // Insertion into tiny sorted top-N list (N = 4 on mobile, 6 on desktop)
      if (d2 >= chosenD2[n - 1]) continue;
      let pos = n - 1;
      while (pos > 0 && d2 < chosenD2[pos - 1]) {
        chosen[pos] = chosen[pos - 1];
        chosenD2[pos] = chosenD2[pos - 1];
        pos--;
      }
      chosen[pos] = vl;
      chosenD2[pos] = d2;
    }

    for (let i = 0; i < n; i++) {
      const pl = pool[i];
      const vl = chosen[i];
      if (vl) {
        pl.position.set(vl.x, vl.y, vl.z);
        pl.color.setHex(vl.color);
        pl.intensity = vl.intensity;
        pl.distance = vl.distance;
        pl.decay = 1.48;
      } else if (pl.intensity !== 0) {
        pl.intensity = 0;
      }
    }
  };

  const dispose = () => {
    ownedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return {
    root,
    cabinDropGroup,
    shaftGroup,
    denisSilhouette,
    clueMeshes,
    noteMeshes,
    batteryMeshes,
    tapeMeshes,
    fuelCanMesh,
    flashlightPickupMesh,
    radarPickupMesh,
    keypadLedMat,
    powerCableMat,
    elevDoorRig,
    magDoorRig,
    elevLeverArm,
    elevIndicatorMat,
    elevCableMeshes,
    elevShaftLight,
    elevStrobeLight,
    elevSparkBurst,
    attachDenisSilhouette,
    setOuterDoorClose,
    applyLoadedModels,
    updateKeypadScreen,
    updateEffects,
    applyDynamicLights,
    setDropState,
    refreshClueSheets,
    dispose,
  };
}
