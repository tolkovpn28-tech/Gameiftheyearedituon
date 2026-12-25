import * as THREE from 'three';
import type { FactoryMaterialLibrary } from './materials';
import { createWallSignTexture } from './signTextures';
import type { CutsceneFrame } from './types';

import {
  CHASE_CENTER_Z,
  CHASE_FORK_BYPASS_MIN,
  CHASE_FORK_ENTRY_Z,
  CHASE_FORK_EXIT_Z,
  CHASE_FORK_REJOIN_Z,
  CHASE_FORK_SPLIT_Z,
  CHASE_FORK_WING_END,
  CHASE_START_X,
  CHASE_TUNNEL_LEN,
  type ChaseForkSide,
} from './factoryMap';

export const CHASE_DURATION = 30.0;
export const CHASE_ORIGIN_X = CHASE_START_X;
export const CHASE_EXIT_DOOR_LOCAL_Z = CHASE_TUNNEL_LEN; // 116.0m -> exact match to door_chase_in.x (230.0m)!
export const CHASE_SHUTTER_LOCAL_Z = 98; // Dramatic dropping shutter after the fork, 18m before Узел КИПиА!
const TUNNEL_LEN = CHASE_TUNNEL_LEN + 4.0; // 120.0m (connects flush into Узел КИПиА vestibule at x=234m!)
const TUNNEL_W = 5.4;
const TUNNEL_H = 4.6;
const EXIT_DOOR_Z = CHASE_EXIT_DOOR_LOCAL_Z;
const SHUTTER_Z = CHASE_SHUTTER_LOCAL_Z;

export const CHASE_QTE_STATIONS: Array<{
  id: 'steam' | 'bolt' | 'shutter';
  label: string;
  triggerMinX: number;
  triggerMaxX: number;
  fxLocalZ: number;
}> = [
  { id: 'steam', label: 'Сбросить пар', triggerMinX: CHASE_START_X + 24, triggerMaxX: CHASE_START_X + 44, fxLocalZ: 34 },
  { id: 'bolt', label: 'Бросить болт', triggerMinX: CHASE_START_X + 49, triggerMaxX: CHASE_START_X + 66, fxLocalZ: 58 },
  { id: 'shutter', label: 'Сбить затвор', triggerMinX: CHASE_START_X + 90, triggerMaxX: CHASE_START_X + 109, fxLocalZ: SHUTTER_Z },
];

export interface ChaseTunnelRig {
  root: THREE.Group;
  shutterPanel: THREE.Group;
  exitDoorPanel: THREE.Group;
  exitBeaconMat: THREE.MeshStandardMaterial;
  strobeMats: THREE.MeshStandardMaterial[];
  strobeLights: THREE.PointLight[];
  steamPlumes: Array<{ mesh: THREE.Mesh; baseZ: number; side: number; phase: number }>;
  hangingCables: Array<{ mesh: THREE.Mesh; phase: number }>;
  sparkParticles: THREE.Points;
  sparkPos: Float32Array;
  sparkVel: Float32Array;
  sparkLife: Float32Array;
  setForkSafeSide: (side: ChaseForkSide) => void;
  dispose: () => void;
}

export interface ChaseEvalState {
  frame: CutsceneFrame;
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  camRoll: number;
  camFov: number;
  flashlightIntensity: number;
  handBobX: number;
  handBobY: number;
  handTiltZ: number;
  denisPos: THREE.Vector3;
  denisYaw: number;
  denisSpeed: number;
  denisLunge: number;
  denisVisible: boolean;
  denisMode: 'drop' | 'crawl_run' | 'swipe' | 'door_slam';
  shutterY: number;
  exitDoorY: number;
  exitBeaconRed: boolean;
  strobePulse: number;
  shake: number;
  heartInterval: number;
  cues: {
    ventRattle?: boolean;
    drop?: boolean;
    roar?: boolean;
    shutterStart?: boolean;
    shutterScrape?: boolean;
    swipe?: boolean;
    alarm?: boolean;
    doorSlam?: boolean;
    denisImpact?: boolean;
    clawScrape?: boolean;
    secondSlam?: boolean;
    stepInterval: number;
    playerRunning: boolean;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatChaseTimecode(t: number): string {
  const sec = Math.min(30, Math.floor(t));
  const tenths = Math.floor((t - Math.floor(t)) * 10);
  return `ПОГОНЯ · 00:${String(sec).padStart(2, '0')}.${tenths}`;
}

export function buildChaseTunnel(mats: FactoryMaterialLibrary): ChaseTunnelRig {
  const root = new THREE.Group();
  // Embedded physically in the real factory corridor between РМЦ (x=114m) and Узел КИПиА (x=230m).
  // Rotating +PI/2 around Y maps local +Z directly to world +X (straight east sprint!).
  root.position.set(CHASE_START_X, 0, CHASE_CENTER_Z);
  root.rotation.y = Math.PI / 2;
  root.visible = true;

  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];
  const signTextures: THREE.CanvasTexture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  const bakeBoxUVs = (geo: THREE.BoxGeometry, tileU = 3.8, tileV = 3.8) => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ax = Math.abs(norm.getX(i));
      const ay = Math.abs(norm.getY(i));
      if (ax > 0.5) {
        // Side wall faces (±X): tile horizontally along Z, vertically along Y
        uv.setXY(i, z / tileU, y / tileV);
      } else if (ay > 0.5) {
        // Top/bottom faces (±Y): tile along X and Z
        uv.setXY(i, x / tileU, z / tileV);
      } else {
        // End cap faces (±Z): tile along X and Y
        uv.setXY(i, x / tileU, y / tileV);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };

  // Floor slab raised slightly above y=0 factory floor to avoid z-fighting + center diamond walkway + hazard curbing
  const floorGeo = trackGeo(new THREE.PlaneGeometry(TUNNEL_W + 0.8, TUNNEL_LEN));
  const chFloorUv = floorGeo.getAttribute('uv') as THREE.BufferAttribute;
  const chRepX = (TUNNEL_W + 0.8) / 3.4;
  const chRepY = TUNNEL_LEN / 3.4;
  for (let i = 0; i < chFloorUv.count; i++) {
    chFloorUv.setXY(i, chFloorUv.getX(i) * chRepX, chFloorUv.getY(i) * chRepY);
  }
  chFloorUv.needsUpdate = true;
  const floor = new THREE.Mesh(floorGeo, mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.015, TUNNEL_LEN * 0.5);
  root.add(floor);

  const grateGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(2.05, 0.04, TUNNEL_LEN - 2)), 1.8, 1.8);
  const grate = new THREE.Mesh(grateGeo, mats.diamondPlate);
  grate.position.set(0, 0.032, TUNNEL_LEN * 0.5);
  root.add(grate);

  const segPreLen = CHASE_FORK_ENTRY_Z;
  const segPostLen = TUNNEL_LEN - CHASE_FORK_EXIT_Z;
  const segPreMid = segPreLen * 0.5;
  const segPostMid = CHASE_FORK_EXIT_Z + segPostLen * 0.5;

  const curbPreGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(0.28, 0.14, segPreLen)), 1.6, 0.4);
  const curbPostGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(0.28, 0.14, segPostLen)), 1.6, 0.4);
  for (const sx of [-1, 1]) {
    const c1 = new THREE.Mesh(curbPreGeo, mats.hazard);
    c1.position.set(sx * (TUNNEL_W * 0.5 - 0.16), 0.08, segPreMid);
    const c2 = new THREE.Mesh(curbPostGeo, mats.hazard);
    c2.position.set(sx * (TUNNEL_W * 0.5 - 0.16), 0.08, segPostMid);
    root.add(c1, c2);
  }

  // Side concrete walls split around the T-junction fork opening (z = 68.0 .. 89.0) + heavy industrial ceiling
  const wallPreGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(1.4, TUNNEL_H, segPreLen)), 4.0, TUNNEL_H);
  const wallPostGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(1.4, TUNNEL_H, segPostLen)), 4.0, TUNNEL_H);
  for (const sx of [-1, 1]) {
    const wallMat = sx < 0 ? mats.wallConcrete : mats.wallTeal;
    const w1 = new THREE.Mesh(wallPreGeo, wallMat);
    w1.position.set(sx * (TUNNEL_W * 0.5 + 0.7), TUNNEL_H * 0.5, segPreMid);
    const w2 = new THREE.Mesh(wallPostGeo, wallMat);
    w2.position.set(sx * (TUNNEL_W * 0.5 + 0.7), TUNNEL_H * 0.5, segPostMid);
    root.add(w1, w2);
  }

  const ceilGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(TUNNEL_W + 2.8, 0.45, TUNNEL_LEN)), 4.0, 4.0);
  const ceil = new THREE.Mesh(ceilGeo, mats.ceiling);
  ceil.position.set(0, TUNNEL_H + 0.22, TUNNEL_LEN * 0.5);
  root.add(ceil);

  // --- SYMMETRICAL T-JUNCTION FORK (Left = +X local / North, Right = -X local / South) ---
  const forkSpanZ = CHASE_FORK_EXIT_Z - CHASE_FORK_ENTRY_Z;
  const forkMidZ = (CHASE_FORK_ENTRY_Z + CHASE_FORK_EXIT_Z) * 0.5;
  const forkFullW = (CHASE_FORK_WING_END + 1.4) * 2;
  const forkFloorGeo = trackGeo(new THREE.PlaneGeometry(forkFullW, forkSpanZ + 2.4));
  const ffUv = forkFloorGeo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < ffUv.count; i++) {
    ffUv.setXY(i, ffUv.getX(i) * (forkFullW / 3.4), ffUv.getY(i) * ((forkSpanZ + 2.4) / 3.4));
  }
  ffUv.needsUpdate = true;
  const forkFloor = new THREE.Mesh(forkFloorGeo, mats.floor);
  forkFloor.rotation.x = -Math.PI / 2;
  forkFloor.position.set(0, 0.015, forkMidZ);
  root.add(forkFloor);

  const forkCeil = new THREE.Mesh(
    bakeBoxUVs(trackGeo(new THREE.BoxGeometry(forkFullW + 0.8, 0.45, forkSpanZ + 2.8)), 4.0, 4.0),
    mats.ceiling,
  );
  forkCeil.position.set(0, TUNNEL_H + 0.22, forkMidZ);
  root.add(forkCeil);

  // Diamond-plate walkways across BOTH left & right branches so silhouettes match identically!
  const branchZMid = (CHASE_FORK_ENTRY_Z + CHASE_FORK_SPLIT_Z) * 0.5;
  const rejoinZMid = (CHASE_FORK_REJOIN_Z + CHASE_FORK_EXIT_Z) * 0.5;
  const wingGrateGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(CHASE_FORK_WING_END * 2 - 0.8, 0.04, 2.05)), 1.8, 1.8);
  const wgEntry = new THREE.Mesh(wingGrateGeo, mats.diamondPlate);
  wgEntry.position.set(0, 0.032, branchZMid);
  const wgExit = new THREE.Mesh(wingGrateGeo, mats.diamondPlate);
  wgExit.position.set(0, 0.032, rejoinZMid);
  root.add(wgEntry, wgExit);

  // Central concrete bulkhead island blocking straight sightline & sprint!
  const islandW = CHASE_FORK_BYPASS_MIN * 2;
  const islandD = CHASE_FORK_REJOIN_Z - CHASE_FORK_SPLIT_Z;
  const islandMidZ = (CHASE_FORK_SPLIT_Z + CHASE_FORK_REJOIN_Z) * 0.5;
  const islandMesh = new THREE.Mesh(
    bakeBoxUVs(trackGeo(new THREE.BoxGeometry(islandW, TUNNEL_H, islandD)), 3.6, TUNNEL_H),
    mats.wallConcrete,
  );
  islandMesh.position.set(0, TUNNEL_H * 0.5, islandMidZ);
  root.add(islandMesh);
  const islandBaseHazard = new THREE.Mesh(
    bakeBoxUVs(trackGeo(new THREE.BoxGeometry(TUNNEL_W + 0.2, 0.52, 0.14)), 1.8, 0.52),
    mats.hazard,
  );
  islandBaseHazard.position.set(0, 0.26, CHASE_FORK_SPLIT_Z - 0.06);
  root.add(islandBaseHazard);

  // Huge illuminated split sign right on the bulkhead facing the sprinting player
  const forkSignTex = createWallSignTexture('← ЛЕВО  |  ПРАВО →', '#ff4c38', 'РАЗВИЛКА · ВЫБИРАЙ', 'none');
  signTextures.push(forkSignTex);
  const forkSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.2, 1.1)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: forkSignTex,
        emissive: 0x7c1f14,
        emissiveMap: forkSignTex,
        emissiveIntensity: 0.92,
        roughness: 0.45,
      }),
    ),
  );
  forkSign.position.set(0, 2.35, CHASE_FORK_SPLIT_Z - 0.09);
  forkSign.rotation.y = Math.PI;
  root.add(forkSign);

  // Outer wing walls (west entry & east rejoin frames) + far wing end caps
  const outerWingW = CHASE_FORK_WING_END + 1.4 - TUNNEL_W * 0.5;
  const outerWingGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(outerWingW, TUNNEL_H, 1.4)), 3.8, TUNNEL_H);
  const farCapGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(1.4, TUNNEL_H, forkSpanZ + 2.8)), 3.8, TUNNEL_H);
  for (const sx of [-1, 1]) {
    const cx = sx * (TUNNEL_W * 0.5 + outerWingW * 0.5);
    const wNear = new THREE.Mesh(outerWingGeo, mats.wallConcrete);
    wNear.position.set(cx, TUNNEL_H * 0.5, CHASE_FORK_ENTRY_Z - 0.7);
    const wFar = new THREE.Mesh(outerWingGeo, mats.wallConcrete);
    wFar.position.set(cx, TUNNEL_H * 0.5, CHASE_FORK_EXIT_Z + 0.7);
    const cap = new THREE.Mesh(farCapGeo, mats.wallTeal);
    cap.position.set(sx * (CHASE_FORK_WING_END + 0.7), TUNNEL_H * 0.5, forkMidZ);
    root.add(wNear, wFar, cap);
  }

  // Identical glowing decoy blast doors at BOTH wing ends (|localX| = 12.52, z = 70.7) so you CANNOT tell from afar!
  const decoyDoorTex = createWallSignTexture('УЗЕЛ КИПиА · ШЛЮЗ', '#52eb94', 'АВАРИЙНЫЙ ВЫХОД', 'none');
  signTextures.push(decoyDoorTex);
  const decoyDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: decoyDoorTex,
      emissive: 0x1a5a38,
      emissiveMap: decoyDoorTex,
      emissiveIntensity: 0.78,
      roughness: 0.5,
    }),
  );
  const decoyBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26382c,
      emissive: 0x4ae88c,
      emissiveIntensity: 1.55,
      roughness: 0.3,
    }),
  );
  const decoyFrameGeo = trackGeo(new THREE.BoxGeometry(0.45, TUNNEL_H - 0.2, 4.9));
  const decoyLeafGeo = trackGeo(new THREE.BoxGeometry(0.28, 3.1, 3.7));
  const decoyBarGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 8));
  const decoyLightGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 10));
  for (const sx of [-1, 1]) {
    const dg = new THREE.Group();
    dg.position.set(sx * (CHASE_FORK_WING_END - 0.12), 0, branchZMid);
    dg.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    const frame = new THREE.Mesh(decoyFrameGeo, mats.steelDark);
    frame.rotation.y = Math.PI / 2;
    frame.position.set(0, TUNNEL_H * 0.5, 0);
    const leaf = new THREE.Mesh(decoyLeafGeo, mats.gateMat);
    leaf.rotation.y = Math.PI / 2;
    leaf.position.set(0, 1.55, 0);
    const haz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.28, 0.36)), mats.hazard);
    haz.position.set(0, 0.14, 0.08);
    const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 0.68)), decoyDoorMat);
    sign.position.set(0, 3.65, 0.26);
    dg.add(frame, leaf, haz, sign);
    for (let i = -3; i <= 3; i++) {
      const b = new THREE.Mesh(decoyBarGeo, mats.steelRusted);
      b.position.set(i * 0.42, 2.38, 0.16);
      dg.add(b);
    }
    for (const bx of [-2.0, 2.0]) {
      const bl = new THREE.Mesh(decoyLightGeo, decoyBeaconMat);
      bl.position.set(bx, 2.75, 0.26);
      dg.add(bl);
    }
    root.add(dg);
  }

  // Toggleable dead-end seal shutters (closes off bypass at z = 73.4 ONLY on the wrong branch)
  const sealW = CHASE_FORK_WING_END - CHASE_FORK_BYPASS_MIN + 0.15;
  const sealGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(sealW, TUNNEL_H, 0.65)), 2.4, TUNNEL_H);
  const sealStripeGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(sealW - 0.1, 0.36, 0.72)), 1.8, 0.36);
  const makeDeadEndSeal = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * (CHASE_FORK_BYPASS_MIN + sealW * 0.5 - 0.05), 0, CHASE_FORK_SPLIT_Z + 0.32);
    const wall = new THREE.Mesh(sealGeo, mats.wallConcrete);
    wall.position.y = TUNNEL_H * 0.5;
    const stripe = new THREE.Mesh(sealStripeGeo, mats.steelRusted);
    stripe.position.y = 0.2;
    g.add(wall, stripe);
    root.add(g);
    return g;
  };
  const deadEndWallLeft = makeDeadEndSeal(1);
  const deadEndWallRight = makeDeadEndSeal(-1);

  // Subtle floor arrow guide strips ONLY inside the safe bypass (visible once committed past the bulkhead corner!)
  const guideMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ae88c,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  const makeSafeGuide = (sx: number) => {
    const g = new THREE.Group();
    const cx = sx * ((CHASE_FORK_BYPASS_MIN + CHASE_FORK_WING_END) * 0.5);
    for (let gz = CHASE_FORK_SPLIT_Z + 1.4; gz <= CHASE_FORK_REJOIN_Z - 1.0; gz += 2.6) {
      const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.45, 1.35)), guideMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.045, gz);
      g.add(strip);
    }
    root.add(g);
    return g;
  };
  const safeGuideLeft = makeSafeGuide(1);
  const safeGuideRight = makeSafeGuide(-1);

  const setForkSafeSide = (side: ChaseForkSide) => {
    deadEndWallLeft.visible = side === 'right';
    deadEndWallRight.visible = side === 'left';
    safeGuideLeft.visible = side === 'left';
    safeGuideRight.visible = side === 'right';
  };
  setForkSafeSide('left');

  // Entry overhead steel header framing the transition from РМЦ straight into the long chase tunnel
  const entryHeader = new THREE.Mesh(
    bakeBoxUVs(trackGeo(new THREE.BoxGeometry(TUNNEL_W + 2.6, 1.8, 0.55)), 2.8, 1.8),
    mats.steelDark,
  );
  entryHeader.position.set(0, TUNNEL_H + 0.85, 0.2);
  root.add(entryHeader);
  const entrySignTex = createWallSignTexture('ТУННЕЛЬ ПЕРЕХОДА', '#f0a040', 'УЗЕЛ КИПиА · 116 м →', 'none');
  signTextures.push(entrySignTex);
  const entrySign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 0.7)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: entrySignTex,
        emissive: 0x6a3b14,
        emissiveMap: entrySignTex,
        emissiveIntensity: 0.72,
        roughness: 0.55,
      }),
    ),
  );
  entrySign.position.set(0, TUNNEL_H - 0.35, -0.05);
  entrySign.rotation.y = Math.PI;
  root.add(entrySign);

  // Steel rib arches + overhead pipes + cable trays split around the fork opening!
  const ribCount = Math.floor(TUNNEL_LEN / 4.5);
  const sideRibGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(0.28, TUNNEL_H, 0.34)), 1.6, 2.2);
  const topRibGeo = bakeBoxUVs(trackGeo(new THREE.BoxGeometry(TUNNEL_W, 0.32, 0.36)), 2.4, 1.2);
  const pipePreGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, segPreLen - 1, 10));
  pipePreGeo.rotateX(Math.PI / 2);
  const pipePostGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, segPostLen - 1, 10));
  pipePostGeo.rotateX(Math.PI / 2);

  for (const sx of [-1, 1]) {
    const pLow1 = new THREE.Mesh(pipePreGeo, sx < 0 ? mats.pipeWarm : mats.pipeCool);
    pLow1.position.set(sx * (TUNNEL_W * 0.5 - 0.32), 2.95, segPreMid);
    const pLow2 = new THREE.Mesh(pipePostGeo, sx < 0 ? mats.pipeWarm : mats.pipeCool);
    pLow2.position.set(sx * (TUNNEL_W * 0.5 - 0.32), 2.95, segPostMid);
    const pHigh1 = new THREE.Mesh(pipePreGeo, mats.steelRusted);
    pHigh1.position.set(sx * (TUNNEL_W * 0.5 - 0.38), 3.45, segPreMid);
    const pHigh2 = new THREE.Mesh(pipePostGeo, mats.steelRusted);
    pHigh2.position.set(sx * (TUNNEL_W * 0.5 - 0.38), 3.45, segPostMid);
    const tray1 = new THREE.Mesh(
      bakeBoxUVs(trackGeo(new THREE.BoxGeometry(0.32, 0.08, segPreLen - 1)), 2.2, 2.2),
      mats.steelDark,
    );
    tray1.position.set(sx * (TUNNEL_W * 0.5 - 0.68), TUNNEL_H - 0.42, segPreMid);
    const tray2 = new THREE.Mesh(
      bakeBoxUVs(trackGeo(new THREE.BoxGeometry(0.32, 0.08, segPostLen - 1)), 2.2, 2.2),
      mats.steelDark,
    );
    tray2.position.set(sx * (TUNNEL_W * 0.5 - 0.68), TUNNEL_H - 0.42, segPostMid);
    root.add(pLow1, pLow2, pHigh1, pHigh2, tray1, tray2);
  }

  for (let i = 1; i < ribCount; i++) {
    const rz = i * 4.5;
    if (rz > CHASE_FORK_ENTRY_Z - 0.8 && rz < CHASE_FORK_EXIT_Z + 0.8) continue;
    for (const sx of [-1, 1]) {
      const col = new THREE.Mesh(sideRibGeo, mats.steelDark);
      col.position.set(sx * (TUNNEL_W * 0.5 - 0.14), TUNNEL_H * 0.5, rz);
      root.add(col);
    }
    const beam = new THREE.Mesh(topRibGeo, mats.steelDark);
    beam.position.set(0, TUNNEL_H - 0.16, rz);
    root.add(beam);
  }

  // Torn ceiling grate at z=12 (Denis drops straight from here!)
  const ventFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.8, 0.25, 3.0)),
    mats.steelDark,
  );
  ventFrame.position.set(0, TUNNEL_H - 0.06, 12);
  root.add(ventFrame);
  const brokenGrateL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 0.06, 2.5)),
    mats.steelRusted,
  );
  brokenGrateL.position.set(-1.1, TUNNEL_H - 0.58, 12);
  brokenGrateL.rotation.z = 0.85;
  root.add(brokenGrateL);
  const brokenGrateR = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 0.06, 2.5)),
    mats.steelRusted,
  );
  brokenGrateR.position.set(1.12, TUNNEL_H - 0.65, 12);
  brokenGrateR.rotation.z = -1.05;
  root.add(brokenGrateR);

  // Red emergency cage strobes + additive floor glow pools (zero permanent PointLights -> zero global shader bloat!)
  const strobeMats: THREE.MeshStandardMaterial[] = [];
  const strobeLights: THREE.PointLight[] = [];
  const cageGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.22, 0.62));
  const bulbGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.5));
  const poolGeo = trackGeo(new THREE.PlaneGeometry(4.8, 6.4));
  const redPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softParticleTex,
      color: 0xff2b1f,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const greenPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softParticleTex,
      color: 0x4de088,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const stripGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.18, 2.4));
  for (let z = 9; z <= EXIT_DOOR_Z + 3; z += 11.5) {
    const cage = new THREE.Mesh(cageGeo, mats.steelDark);
    cage.position.set(0, TUNNEL_H - 0.22, z);
    root.add(cage);

    const isRefuge = z >= EXIT_DOOR_Z - 2;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isRefuge ? 0x628068 : 0x5c1814,
        emissive: isRefuge ? 0x4de088 : 0xff2218,
        emissiveIntensity: isRefuge ? 2.1 : 2.5,
        roughness: 0.35,
      }),
    );
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.set(0, TUNNEL_H - 0.32, z);
    root.add(bulb);
    strobeMats.push(mat);

    // Side emergency glow strips + floor additive light wash (skip inside fork arch openings)
    if (z < CHASE_FORK_ENTRY_Z - 1.5 || z > CHASE_FORK_EXIT_Z + 1.5) {
      for (const sx of [-1, 1]) {
        const strip = new THREE.Mesh(stripGeo, mat);
        strip.position.set(sx * (TUNNEL_W * 0.5 - 0.05), 1.35, z);
        root.add(strip);
      }
    }
    const pool = new THREE.Mesh(poolGeo, isRefuge ? greenPoolMat : redPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.055, z);
    root.add(pool);
  }

  // Floor puddle strips reflecting emergency strobe light
  const puddleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0e10,
      roughness: 0.14,
      metalness: 0.65,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  for (const [px, pz, sx, sz] of [
    [-1.4, 24, 1.3, 4.2],
    [1.3, 44, 1.4, 5.1],
    [-0.9, 69, 1.7, 5.6],
    [1.2, 92, 1.5, 4.8],
    [-1.1, 112, 1.6, 4.4],
  ] as const) {
    const pd = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sx, sz)), puddleMat);
    pd.rotation.x = -Math.PI / 2;
    pd.position.set(px, 0.045, pz);
    root.add(pd);
  }

  // Hanging swaying cables & side grounded warning barricades / junction boxes (central lane 100% clear)
  const hangingCables: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const cableGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 1.55, 6));
  for (const [cz, side, phase] of [
    [20, -1, 0.2], [33, 1, 1.1], [47, -1, 2.3], [65, 1, 0.8],
    [82, -1, 1.9], [99, 1, 2.7], [114, -1, 0.5],
  ] as const) {
    const cb = new THREE.Mesh(cableGeo, mats.steelDark);
    cb.position.set(side * 1.48, TUNNEL_H - 0.88, cz);
    root.add(cb);
    hangingCables.push({ mesh: cb, phase });
  }

  const sideBoxGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.92, 0.72));
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.36));
  const coneBodyGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.48, 8));
  for (let z = 18; z < EXIT_DOOR_Z - 6; z += 18) {
    if (z > CHASE_FORK_ENTRY_Z - 2 && z < CHASE_FORK_EXIT_Z + 2) continue;
    const side = (z / 18) % 2 === 0 ? 1 : -1;
    const jbox = new THREE.Mesh(sideBoxGeo, mats.steelRusted);
    jbox.position.set(side * (TUNNEL_W * 0.5 - 0.22), 1.42, z);
    root.add(jbox);

    // Grounded safety cone tucked beside the hazard curb
    const cx = -side * (TUNNEL_W * 0.5 - 0.56);
    const cb = new THREE.Mesh(coneBaseGeo, mats.steelDark);
    cb.position.set(cx, 0.03, z + 4.5);
    const cc = new THREE.Mesh(coneBodyGeo, mats.hazard);
    cc.position.set(cx, 0.30, z + 4.5);
    root.add(cb, cc);
  }

  // Distance & fork warning signs so sprint tension reads cleanly
  const distSigns: Array<[number, string, string, string]> = [
    [28, 'ШЛЮЗ 88 м →', '#ff9d3b', 'БЕГИ'],
    [55, 'РАЗВИЛКА ВПЕРЕДИ', '#ff5a30', 'ЛЕВО ИЛИ ПРАВО'],
    [92, 'ШЛЮЗ 24 м →', '#ff3b28', 'УСКОРЬСЯ'],
  ];
  for (const [sz, title, color, sub] of distSigns) {
    const tex = createWallSignTexture(title, color, sub, 'none');
    signTextures.push(tex);
    const sMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(color),
        emissiveMap: tex,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      }),
    );
    const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.1, 0.54)), sMat);
    sign.position.set(0, TUNNEL_H - 0.56, sz);
    sign.rotation.y = Math.PI;
    root.add(sign);
  }

  // Maintenance shutter #1 near exit (drops dynamically as Sanya sprints past!)
  const shutterPanel = new THREE.Group();
  shutterPanel.position.set(0, 4.9, SHUTTER_Z);
  const shSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W - 0.1, 2.8, 0.32)),
    mats.steelRusted,
  );
  shutterPanel.add(shSlab);
  const shStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W - 0.2, 0.38, 0.38)),
    mats.hazard,
  );
  shStripe.position.set(0, -1.2, 0);
  shutterPanel.add(shStripe);
  const shGuideGeo = trackGeo(new THREE.BoxGeometry(0.18, TUNNEL_H, 0.42));
  for (const sx of [-1, 1]) {
    const guide = new THREE.Mesh(shGuideGeo, mats.steelDark);
    guide.position.set(sx * (TUNNEL_W * 0.5 - 0.08), TUNNEL_H * 0.5, SHUTTER_Z);
    root.add(guide);
  }
  root.add(shutterPanel);

  // Final Massive Blast Door («УЗЕЛ КИПиА») at z=122 with barred slit so you see Denis slam behind it!
  const doorHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W, 1.2, 0.55)),
    mats.steelDark,
  );
  doorHeader.position.set(0, TUNNEL_H - 0.6, EXIT_DOOR_Z);
  root.add(doorHeader);

  const exitSignTex = createWallSignTexture('УЗЕЛ КИПиА · ШЛЮЗ', '#52eb94', 'СЕКТОР 2 · АВАРИЙНОЕ ЗАКРЫТИЕ', 'none');
  signTextures.push(exitSignTex);
  const exitSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 0.72)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: exitSignTex,
        emissive: 0x1a5a38,
        emissiveMap: exitSignTex,
        emissiveIntensity: 0.75,
        roughness: 0.55,
      }),
    ),
  );
  exitSign.position.set(0, TUNNEL_H - 0.72, EXIT_DOOR_Z - 0.32);
  exitSign.rotation.y = Math.PI;
  root.add(exitSign);

  const exitBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x243028,
      emissive: 0x4ae88c,
      emissiveIntensity: 1.45,
      roughness: 0.32,
      metalness: 0.15,
    }),
  );
  const beaconBackGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.44, 0.08));
  const beaconLensGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 10));
  const beaconCapGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.05, 0.16));
  const beaconRibGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.34, 0.15));
  for (const sx of [-1, 1]) {
    for (const szDir of [-1, 1]) {
      const lamp = new THREE.Group();
      lamp.position.set(sx * 2.15, 2.75, EXIT_DOOR_Z + szDir * 0.26);
      lamp.rotation.y = szDir > 0 ? 0 : Math.PI;
      lamp.add(new THREE.Mesh(beaconBackGeo, mats.steelDark));
      const lens = new THREE.Mesh(beaconLensGeo, exitBeaconMat);
      lens.position.set(0, 0, 0.06);
      lamp.add(lens);
      for (const cy of [-0.16, 0.16]) {
        const cap = new THREE.Mesh(beaconCapGeo, mats.steelRusted);
        cap.position.set(0, cy, 0.08);
        lamp.add(cap);
      }
      for (const cx of [-0.08, 0.08]) {
        const rib = new THREE.Mesh(beaconRibGeo, mats.steelDark);
        rib.position.set(cx, 0, 0.085);
        lamp.add(rib);
      }
      root.add(lamp);
    }
  }

  // Exit blast door panel with upper observation bars (so Denis looms behind it slamming the glass/bars!)
  const exitDoorPanel = new THREE.Group();
  exitDoorPanel.position.set(0, 4.4, EXIT_DOOR_Z);
  const lowerSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W - 0.12, 2.05, 0.42)),
    mats.gateMat,
  );
  lowerSlab.position.y = -0.98;
  exitDoorPanel.add(lowerSlab);

  const doorPlateTex = createWallSignTexture('УЗЕЛ КИПиА', 'ИЗОЛЯТОР · НЕ ОТКРЫВАТЬ', '#e09a3c', 'none');
  signTextures.push(doorPlateTex);
  const doorPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: doorPlateTex,
      emissive: 0x2a1808,
      emissiveMap: doorPlateTex,
      emissiveIntensity: 0.28,
      roughness: 0.52,
      metalness: 0.25,
    }),
  );
  const doorPlate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.55, 0.68)), doorPlateMat);
  doorPlate.position.set(0, -0.78, 0.22);
  exitDoorPanel.add(doorPlate);

  const topSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W - 0.12, 1.05, 0.42)),
    mats.gateMat,
  );
  topSlab.position.y = 1.6;
  exitDoorPanel.add(topSlab);

  for (const sx of [-1, 1]) {
    const sideSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 1.25, 0.42)),
      mats.steelDark,
    );
    sideSlab.position.set(sx * 2.05, 0.52, 0);
    exitDoorPanel.add(sideSlab);
  }
  const barGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.2, 8));
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(barGeo, mats.steelRusted);
    bar.position.set(i * 0.42, 0.52, 0);
    exitDoorPanel.add(bar);
  }
  const hazardEdge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(TUNNEL_W - 0.1, 0.28, 0.46)),
    mats.hazard,
  );
  hazardEdge.position.y = -1.9;
  exitDoorPanel.add(hazardEdge);
  root.add(exitDoorPanel);

  // Steam blast plumes along corridor
  const steamPlumes: Array<{ mesh: THREE.Mesh; baseZ: number; side: number; phase: number }> = [];
  const steamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softParticleTex,
      color: 0xd8c8be,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const steamGeo = trackGeo(new THREE.PlaneGeometry(3.4, 2.8));
  [
    { z: 36, side: -1 },
    { z: 52, side: 1 },
    { z: 74, side: 1 },
    { z: 92, side: -1 },
    { z: 110, side: 1 },
  ].forEach((sp, idx) => {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(steamGeo, steamMat);
      m.position.set(sp.side * 0.85, 1.7 + k * 0.3, sp.z + (k - 1) * 0.9);
      root.add(m);
      steamPlumes.push({ mesh: m, baseZ: sp.z, side: sp.side, phase: idx * 2.1 + k * 1.4 });
    }
  });

  // Flying sparks burst pool (triggered on ceiling drop, shutter scrape & door slam!)
  const sparkCount = 120;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffb347,
      size: 0.24,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkParticles = new THREE.Points(sparkGeo, sparkMat);
  sparkParticles.frustumCulled = false;
  root.add(sparkParticles);

  return {
    root,
    shutterPanel,
    exitDoorPanel,
    exitBeaconMat,
    strobeMats,
    strobeLights,
    steamPlumes,
    hangingCables,
    sparkParticles,
    sparkPos,
    sparkVel,
    sparkLife,
    setForkSafeSide,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
      signTextures.forEach((t) => t.dispose());
    },
  };
}

export function evaluateChaseSequence(tRaw: number, lookOffsetX = 0, lookOffsetY = 0): ChaseEvalState {
  const t = Math.max(0, Math.min(CHASE_DURATION, tRaw));
  const ox = CHASE_ORIGIN_X;

  // Player longitudinal Z travel (0 -> 128m over 26.8s, decelerating in refuge vestibule)
  let pz = 5.0;
  if (t < 3.6) {
    // Freeze in shock watching Denis drop from ceiling grate!
    pz = 4.6;
  } else if (t < 5.2) {
    // Whip around and break into dead sprint!
    const k = smoothstep(3.6, 5.2, t);
    pz = lerp(4.6, 11.2, k * k);
  } else if (t < 13.0) {
    pz = lerp(11.2, 49.5, (t - 5.2) / 7.8);
  } else if (t < 15.1) {
    // Slide under shutter #1 at z=56!
    pz = lerp(49.5, 62.5, smoothstep(13.0, 15.1, t));
  } else if (t < 24.4) {
    pz = lerp(62.5, 111.5, (t - 15.1) / 9.3);
  } else if (t < 26.85) {
    // Last-second desperate dive-slide underneath slamming steel blast door at z=122!
    const k = smoothstep(24.4, 26.85, t);
    pz = lerp(111.5, 126.4, k);
  } else {
    // Skid to a stop inside safe vestibule facing the slammed steel door!
    pz = lerp(126.4, 127.8, smoothstep(26.85, 28.0, t));
  }

  // Player height (standing sprint 1.66m, crouch-slide 0.62m under shutter & exit door!)
  let py = 1.66;
  let slideRoll = 0;
  if (t >= 12.8 && t <= 15.3) {
    const k = t < 13.8 ? smoothstep(12.8, 13.8, t) : 1 - smoothstep(14.4, 15.3, t);
    py = lerp(1.66, 0.62, k);
    slideRoll = -0.18 * k;
  } else if (t >= 25.0 && t <= 27.6) {
    const k = t < 25.75 ? smoothstep(25.0, 25.75, t) : 1 - smoothstep(26.7, 27.6, t);
    py = lerp(1.66, 0.58, k);
    slideRoll = 0.22 * k;
  }

  // Sprint bob + lateral weave
  const isRunning = t >= 4.0 && t < 26.85;
  const isSliding = (t >= 13.0 && t <= 14.9) || (t >= 25.2 && t <= 26.9);
  const runAmp = isRunning && !isSliding ? 1 : 0;
  const bobY = Math.abs(Math.sin(t * 10.6)) * 0.14 * runAmp + Math.sin(t * 5.2) * 0.025 * (isRunning ? 0 : 1);
  const bobX = Math.sin(t * 5.3) * 0.14 * runAmp + Math.sin(t * 1.4) * 0.06;

  // Shoulder-check look-back beats (Poppy-Playtime iconic terror glances!)
  let lookBack = 0; // 0 = forward (+Z), 1 = backward (-Z toward Denis!)
  if (t < 3.7) lookBack = 0; // facing Denis directly at start (z=12 -> looking +Z!)
  else if (t >= 8.2 && t <= 10.4) {
    lookBack = t < 8.65 ? smoothstep(8.2, 8.65, t) : t > 9.9 ? 1 - smoothstep(9.9, 10.4, t) : 1;
  } else if (t >= 16.4 && t <= 18.6) {
    lookBack = t < 16.85 ? smoothstep(16.4, 16.85, t) : t > 18.1 ? 1 - smoothstep(18.1, 18.6, t) : 1;
  } else if (t >= 22.8 && t <= 24.4) {
    lookBack = t < 23.2 ? smoothstep(22.8, 23.2, t) : t > 23.95 ? 1 - smoothstep(23.95, 24.4, t) : 1;
  } else if (t >= 26.75) {
    // Turn back to watch the blast door SLAM shut and Denis hammer the bars!
    lookBack = smoothstep(26.75, 27.35, t);
  }

  // Note: at t < 3.7 Denis is AHEAD of Sanya (z=12) while Sanya hasn't turned yet — actually let's place camera facing +Z toward Denis,
  // Wait: if camera faces +Z toward exit (z=122) during sprint, then at t < 3.7 Denis drops from ceiling AHEAD? No, in Poppy Playtime
  // you turn and run DOWN the corridor away from him! So we put camera at z=16 looking -Z toward Denis at z=10? Better:
  // Put camera starting at z=15.5 facing -Z (Denis drops at z=11), then at t=3.8 Sanya whips 180° to face +Z and sprints toward z=122!
  const startWait = t < 3.6 ? 1 : t < 4.35 ? 1 - smoothstep(3.6, 4.35, t) : 0;
  const totalLookBack = Math.max(lookBack, startWait);

  // Denis position, erratic lateral weave & animation state machine
  let dz = 11.0;
  let dy = 0;
  let dx = 0;
  let denisMode: 'drop' | 'crawl_run' | 'swipe' | 'door_slam' = 'crawl_run';
  let denisLunge = 0;
  let denisSpeed = 5.8;
  let denisVisible = true;

  if (t < 0.7) {
    denisVisible = false;
  } else if (t < 1.35) {
    // Drops furiously straight down from the broken ceiling grate at z=12!
    const k = (t - 0.7) / 0.65;
    dz = 12.0;
    dy = lerp(4.2, 0, k * k);
    denisMode = 'drop';
    denisLunge = 0;
    denisSpeed = 0;
  } else if (t < 3.65) {
    // Lands, unfolds, roars straight at camera!
    dz = 12.0;
    dy = 0;
    denisMode = 'drop';
    denisLunge = smoothstep(1.35, 2.35, t);
    denisSpeed = 0;
  } else if (t < 16.9) {
    // Feral sprint chasing behind Sanya with menacing lateral weaving
    const targetDz = t < 5.2 ? lerp(12.0, 5.2, smoothstep(3.65, 5.2, t)) : pz - lerp(6.6, 3.85, smoothstep(5.2, 16.9, t));
    dz = Math.max(4.5, targetDz);
    dx = Math.sin(t * 2.9) * 0.55;
    denisMode = 'crawl_run';
    denisSpeed = 6.35;
  } else if (t < 18.25) {
    // Terrifying leaping claw swipe barely missing the lens!
    const arc = Math.sin(((t - 16.9) / 1.35) * Math.PI);
    dz = pz - lerp(3.85, 2.15, arc);
    dx = lerp(0.35, -0.25, (t - 16.9) / 1.35);
    dy = arc * 0.28;
    denisMode = 'swipe';
    denisLunge = arc;
    denisSpeed = 6.8;
  } else if (t < 26.85) {
    // All-out final sprint right on Sanya's heels!
    dz = Math.min(EXIT_DOOR_Z - 1.35, pz - lerp(3.75, 2.05, smoothstep(18.25, 26.4, t)));
    dx = Math.sin(t * 3.8) * 0.42;
    denisMode = 'crawl_run';
    denisSpeed = 7.15;
  } else {
    // Slammed right against the sealed blast door observation bars!
    dz = EXIT_DOOR_Z - 1.22;
    dx = Math.sin(t * 14.0) * 0.08 * (t < 28.9 ? 1 : 0);
    denisMode = 'door_slam';
    denisSpeed = 0;
    denisLunge = 0.92;
  }

  // Shutter #1 (z=56) drops halfway down so Sanya slides underneath
  const shutterDrop = smoothstep(10.6, 13.3, t);
  const shutterY = lerp(4.5, 2.58, shutterDrop);

  // Final massive blast door (z=122) slams down just as Sanya dives underneath!
  let exitDoorY = 4.55;
  if (t >= 20.0 && t < 26.35) {
    exitDoorY = lerp(4.55, 3.05, smoothstep(20.0, 26.35, t));
  } else if (t >= 26.35 && t < 26.92) {
    const k = (t - 26.35) / 0.57;
    exitDoorY = lerp(3.05, 1.98, k * k);
  } else if (t >= 26.92) {
    exitDoorY = 1.98;
  }

  const exitBeaconRed = t >= 26.85;

  // Camera placement (at t < 3.6 Sanya starts at z=18.0 watching Denis drop from the vent at z=12)
  const camZ = t < 3.6 ? 18.0 : t < 4.4 ? lerp(18.0, pz, smoothstep(3.6, 4.4, t)) : pz;
  const camX = ox + bobX * 0.65;
  const camY = py + bobY;

  // Forward corridor target (+Z) blended seamlessly into true Denis eye-level tracking during drop, whip-pans & finale!
  const fwdTarget = new THREE.Vector3(
    camX + lookOffsetX * 6.0,
    camY + (isSliding ? -1.1 : 0.18) + lookOffsetY * 2.1,
    camZ + 12.0,
  );
  const denisAimY =
    t < 1.35
      ? Math.max(1.5, dy + 1.15)
      : t >= 26.8
      ? 2.02
      : dy + (denisMode === 'swipe' ? 1.72 : 1.56);
  const denisTarget = new THREE.Vector3(
    ox + dx * 0.8 + lookOffsetX * 2.0,
    denisAimY + lookOffsetY * 1.4,
    dz,
  );

  // Compute natural over-the-shoulder whip-pan arc when snapping between forward and backward
  const camPos = new THREE.Vector3(camX, camY, camZ);
  const fwdDir = fwdTarget.clone().sub(camPos).normalize();
  const backDir = denisTarget.clone().sub(camPos).normalize();
  const turnBlend = totalLookBack;
  let aimDir: THREE.Vector3;
  if (turnBlend <= 0.001) {
    aimDir = fwdDir;
  } else if (turnBlend >= 0.999) {
    aimDir = backDir;
  } else {
    // Rotate horizontally around right shoulder (+X) so whip-pan feels physical instead of passing straight down the nose
    const angFwd = Math.atan2(fwdDir.x, fwdDir.z);
    const angBack = Math.atan2(backDir.x, backDir.z);
    let delta = angBack - angFwd;
    if (delta < 0) delta += Math.PI * 2;
    const yaw = angFwd + delta * turnBlend;
    const pitchY = lerp(fwdDir.y, backDir.y, turnBlend);
    aimDir = new THREE.Vector3(Math.sin(yaw), pitchY, Math.cos(yaw)).normalize();
  }
  const camTarget = camPos.clone().addScaledVector(aimDir, 10.0);

  // Subtle camera roll (sway + slide tilt + whip-pan lean + claw swipe jolt)
  const whipLean = Math.sin(turnBlend * Math.PI) * 0.11;
  const swipeJolt = t >= 17.3 && t <= 17.85 ? -0.17 * Math.sin(((t - 17.3) / 0.55) * Math.PI) : 0;
  const camRoll = slideRoll + Math.sin(t * 5.3) * 0.025 * runAmp + whipLean + swipeJolt;

  // Dynamic adrenaline FOV widening + horror zoom punch when looking back at Denis!
  const lookZoom = totalLookBack * (t < 3.6 ? -6 : t >= 26.8 ? -8 : -5);
  const camFov =
    t < 3.6
      ? lerp(74, 64, smoothstep(1.1, 2.8, t))
      : t < 26.85
      ? lerp(76, 89, smoothstep(4.2, 24.5, t)) + (isSliding ? 5.5 : 0) + lookZoom * 0.45
      : lerp(85, 68, smoothstep(26.85, 28.8, t));

  // Hand & flashlight frantically pumping during sprint (cuts out wildly during claw swipe!)
  const swipeFlicker = t >= 17.28 && t <= 17.92 ? (Math.sin(t * 62) > 0 ? 0.1 : 1.15) : 1.0;
  const strobeFlicker = Math.sin(t * 14.5) > 0.65 ? 0.72 : 1.0;
  const flashlightIntensity = 185 * swipeFlicker * strobeFlicker * (t > 29.2 ? 1 - smoothstep(29.2, 30.0, t) : 1);

  // Red emergency strobe pulse
  const strobePulse = 0.5 + 0.5 * Math.sin(t * 10.6);

  // Camera shake spikes on key beats
  let shake = isRunning ? 0.036 : 0.01;
  if (t >= 0.15 && t <= 0.65) shake = 0.06;
  if (t >= 1.32 && t <= 1.8) shake = 0.40;
  if (t >= 2.0 && t <= 2.95) shake = 0.16;
  if (t >= 13.0 && t <= 13.7) shake = 0.12;
  if (t >= 17.32 && t <= 17.88) shake = 0.34;
  if (t >= 26.82 && t <= 27.28) shake = 0.46;
  if (t >= 27.38 && t <= 29.0) shake = 0.24 * (0.55 + 0.45 * Math.abs(Math.sin(t * 14.5)));

  // Caption & progress beats (Poppy Playtime Russian horror tension!)
  let caption = '';
  let shotIndex = 0;
  if (t < 1.35) {
    caption = 'Что-то грохочет прямо в вентиляции над головой...';
    shotIndex = 0;
  } else if (t < 3.8) {
    caption = 'ДЕНИС: «ПОПАЛСЯ, САША! НИКУДА ТЫ НЕ УЙДЁШЬ!»';
    shotIndex = 1;
  } else if (t < 8.4) {
    caption = 'БЕГИ ПО СЕРВИСНОМУ ТУННЕЛЮ К УЗЛУ КИПиА!';
    shotIndex = 2;
  } else if (t < 12.6) {
    caption = 'ОН БУКВАЛЬНО НА ХВОСТЕ — НЕ ОГЛЯДЫВАЙСЯ!';
    shotIndex = 3;
  } else if (t < 15.6) {
    caption = 'ЗАСЛОНКА ЗАКРЫВАЕТСЯ — ПРОСКАЛЬЗЫВАЙ ПОД НЕЙ!';
    shotIndex = 4;
  } else if (t < 19.2) {
    caption = 'ПРОМАЗАЛ! ЖМИ НА ПОЛНУЮ, ШЛЮЗ ВПЕРЕДИ!';
    shotIndex = 5;
  } else if (t < 24.4) {
    caption = 'АВАРИЙНОЕ ЗАКРЫТИЕ ШЛЮЗА — УСПЕЙ ДО УДАРА!';
    shotIndex = 6;
  } else if (t < 26.95) {
    caption = 'НЫРЯЙ ПОД ГЕРМОДВЕРЬ!';
    shotIndex = 7;
  } else if (t < 29.3) {
    caption = 'ГЕРМОДВЕРЬ ВЫДЕРЖАЛА... Он рвёт когтями сталь.';
    shotIndex = 8;
  } else {
    caption = 'Вход в «Узел КИПиА»...';
    shotIndex = 9;
  }

  // Soft fade-out at the very end to blend seamlessly into Узел КИПиА!
  const fade = t < 0.3 ? 1 - t / 0.3 : t > 29.25 ? smoothstep(29.25, 30.0, t) : 0;

  // Heartbeat accelerates as Denis closes the gap
  const heartInterval = t < 3.8 ? 0.56 : lerp(0.58, 0.37, smoothstep(4.0, 26.5, t));

  return {
    frame: {
      shotIndex,
      caption,
      timecode: formatChaseTimecode(t),
      progress: t / CHASE_DURATION,
      fade,
    },
    camPos,
    camTarget,
    camRoll,
    camFov,
    flashlightIntensity,
    handBobX: Math.sin(t * 5.8) * 0.05 * runAmp,
    handBobY: Math.abs(Math.cos(t * 10.6)) * 0.045 * runAmp,
    handTiltZ: slideRoll * 0.85 + Math.sin(t * 5.8) * 0.07 * runAmp,
    denisPos: new THREE.Vector3(ox + dx, dy, dz),
    denisYaw: Math.atan2((camX - (ox + dx)) * 0.25, 1),
    denisSpeed,
    denisLunge,
    denisVisible,
    denisMode,
    shutterY,
    exitDoorY,
    exitBeaconRed,
    strobePulse,
    shake,
    heartInterval,
    cues: {
      ventRattle: t >= 0.15 && t < 0.35,
      drop: t >= 1.32 && t < 1.5,
      roar: t >= 1.9 && t < 2.1,
      shutterStart: t >= 10.6 && t < 10.8,
      shutterScrape: t >= 13.0 && t < 13.2,
      swipe: t >= 17.32 && t < 17.5,
      alarm: t >= 20.0 && t < 20.2,
      doorSlam: t >= 26.85 && t < 27.05,
      denisImpact: t >= 27.32 && t < 27.52,
      clawScrape: t >= 27.85 && t < 28.05,
      secondSlam: t >= 28.48 && t < 28.68,
      stepInterval: isSliding ? 99 : 0.295,
      playerRunning: isRunning && !isSliding,
    },
  };
}
