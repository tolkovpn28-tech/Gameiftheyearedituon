import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCharacterTextures, createWatchDialTexture } from './textures';
import { createSharedBoltAssets, spawnDetailedHexBolt } from './propModels';
import {
  SANYA_MODEL_URL,
  computeSanyaPlacement,
  computeSanyaPose,
  createSanyaRigController,
  type SanyaArmIKTargets,
  type SanyaRigController,
} from './sanyaRig';

import { drawPhoneScreen, type PhoneScreenState } from './phoneMapCanvas';
import { cloneNormalizedModel, type NormalizedModelAsset } from './modelLibrary';
import { computeRadarBlipSweepState } from './radarSweep';
import type { RadarBlip } from './types';

export interface PlayerRadarFeed {
  blips: RadarBlip[];
  sweepAngle: number;
  danger: number;
  denisDist: number;
  powerRestored: boolean;
  denisOnly?: boolean;
}

export interface PlayerBodyRig {
  /** World-space lower body (torso, belt, legs, laced boots, swinging left arm) synced to player position/yaw. */
  root: THREE.Group;
  /** Camera-space right forearm (flashlight) + throw hand. */
  handGroup: THREE.Group;
  /** Camera-space held red fuel canister (shown in Prologue while carrying АИ-92 to the generator). */
  fuelCanGroup: THREE.Group;
  /** Camera-space rugged handheld phone/PDA displaying the downloaded factory map (toggled with [M]). */
  phoneGroup: THREE.Group;
  update: (
    time: number,
    playerX: number,
    playerZ: number,
    yaw: number,
    pitch: number,
    moveSpeed: number,
    crouchAmount: number,
    sprinting: boolean,
    flashlightOn: boolean,
    visible: boolean,
    bobPhase: number,
    radarFeed?: PlayerRadarFeed,
    radarEquipped?: boolean,
    throwProgress?: number,
    dt?: number,
    carryingFuel?: boolean,
    flPickupAnim?: number,
    radarPickupAnim?: number,
    floorY?: number,
    phoneOpen?: boolean,
    phoneState?: PhoneScreenState,
  ) => void;
  applySanyaModel: (
    rawScene: THREE.Group,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
    isTouchHardware?: boolean,
  ) => void;
  applyFuelCanModel: (asset?: NormalizedModelAsset) => void;
  hidePhoneImmediate: () => void;
  hasLoadedModel: () => boolean;
  dispose: () => void;
}

/**
 * Loads Sanya's uploaded rigged Mixamo GLTF body asynchronously.
 * Returns null gracefully if the asset fails to load so the procedural fallback stays active.
 */
export async function loadSanyaModel(): Promise<THREE.Group | null> {
  const loader = new GLTFLoader();
  return new Promise((resolve) => {
    loader.load(
      SANYA_MODEL_URL,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => {
        console.warn('[PlayerBody] Failed to load Sanya GLTF model:', err);
        resolve(null);
      },
    );
  });
}

function disposeObjectSubtree(obj: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geos.add(mesh.geometry);
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of list) {
      if (!m) continue;
      mats.add(m);
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) texs.add(value);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}

/**
 * Visible first-person body for Саня (Soviet night-shift worker):
 * - Lower body (torso, belt, legs, boots, swinging left arm) visible when looking down.
 * - Right hand completely rebuilt with real articulated knuckles, curved multi-phalanx fingers
 *   wrapped around a heavy gunmetal Soviet flashlight, opposable thumb on the red rubber switch,
 *   leather wristwatch, heat-sink fins, parabolic reflector dish & hanging wrist lanyard.
 */
export function createPlayerBody(): PlayerBodyRig {
  const root = new THREE.Group();
  const handGroup = new THREE.Group();
  const fuelCanGroup = new THREE.Group();
  fuelCanGroup.visible = false;
  const phoneGroup = new THREE.Group();
  phoneGroup.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const charTex = createCharacterTextures(8);
  const watchDialTex = createWatchDialTexture(8);
  textures.push(
    watchDialTex,
    charTex.jacketMap,
    charTex.jacketBump,
    charTex.jacketNormal,
    charTex.jacketRough,
    charTex.skinMap,
    charTex.skinNormal,
    charTex.skinRough,
    charTex.fleshMap,
    charTex.fleshNormal,
    charTex.fleshRough,
    charTex.eyeMap,
    charTex.helmetMap,
    charTex.helmetNormal,
  );

  const jacketMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: charTex.jacketRough,
      color: 0x415b6d,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 0.85,
    }),
  );
  const cuffMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      color: 0x2a3944,
      roughness: 0.86,
      metalness: 0.06,
    }),
  );
  const pantsMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: charTex.jacketRough,
      color: 0x29323b,
      roughness: 1.0,
      metalness: 0.05,
    }),
  );
  const reflectorMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xaab094,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: charTex.jacketRough,
      emissive: new THREE.Color(0x1b1c12),
      emissiveIntensity: 0.16,
      roughness: 0.44,
      metalness: 0.48,
      envMapIntensity: 0.75,
    }),
  );
  const leatherMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      color: 0x241913,
      roughness: 0.56,
      metalness: 0.14,
      envMapIntensity: 0.65,
    }),
  );
  const gloveLeatherMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: charTex.jacketRough,
      color: 0x26201c,
      roughness: 0.78,
      metalness: 0.12,
      envMapIntensity: 0.55,
    }),
  );
  const skinMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.skinMap,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: charTex.skinRough,
      color: 0xb58d78,
      roughness: 1.0,
      metalness: 0.03,
      envMapIntensity: 0.9,
    }),
  );
  const nailMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xcab4a6,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: charTex.skinRough,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.70,
    }),
  );
  const bootMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: 0x1a1718,
      roughness: 0.62,
      metalness: 0.18,
      envMapIntensity: 0.65,
    }),
  );
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xc29842,
      roughness: 0.26,
      metalness: 0.92,
      envMapIntensity: 0.88,
    }),
  );
  const watchDialMat = tMat(
    new THREE.MeshStandardMaterial({
      map: watchDialTex,
      emissiveMap: watchDialTex,
      emissive: new THREE.Color(0x52884f),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.35,
      envMapIntensity: 0.72,
    }),
  );
  const gunmetalMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x4c565e,
      roughness: 0.3,
      metalness: 0.92,
      envMapIntensity: 0.82,
    }),
  );
  const chromeMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      color: 0xcbd4da,
      roughness: 0.24,
      metalness: 0.98,
      envMapIntensity: 0.92,
    }),
  );
  const rubberMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0x181a1d,
      roughness: 0.88,
      metalness: 0.06,
      envMapIntensity: 0.7,
    }),
  );
  const buttonRedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xb82b20,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.42,
      metalness: 0.18,
      envMapIntensity: 0.72,
    }),
  );
  const lensMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff4d9,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 2.6,
      roughness: 0.24,
      metalness: 0.05,
    }),
  );

  // Offset slightly behind camera eye so camera sits naturally in front of neck/shoulders
  const bodyCore = new THREE.Group();
  bodyCore.position.set(0, 0, 0.11);
  root.add(bodyCore);

  // Uploaded rigged GLTF body anchor (full replacement of old procedural body, arms & hands!)
  const sanyaAnchor = new THREE.Group();
  sanyaAnchor.position.set(0, 0, 0.085);
  sanyaAnchor.visible = false;
  root.add(sanyaAnchor);

  // World-space 1:1 meter equipment mount synced live to Billy's real Mixamo hand bones
  const sanyaPropsGroup = new THREE.Group();
  sanyaPropsGroup.visible = false;
  root.add(sanyaPropsGroup);

  let sanyaRigCtrl: SanyaRigController | null = null;
  let loadedSanyaScene: THREE.Group | null = null;
  let smoothedMoveSpeed = 0;
  let isTouchSanya = false;

  // Scratch vectors for zero-allocation real-hand IK & prop sync
  const _rightWristTarget = new THREE.Vector3();
  const _leftWristTarget = new THREE.Vector3();
  const _rightPole = new THREE.Vector3();
  const _leftPole = new THREE.Vector3();
  const _handWorld = new THREE.Vector3();
  const _handWorldQ = new THREE.Quaternion();
  const _rootWorldQInv = new THREE.Quaternion();
  const _handLocalQ = new THREE.Quaternion();
  const _handAxisY = new THREE.Vector3();
  const _handAxisZ = new THREE.Vector3();
  const _handAxisX = new THREE.Vector3();
  const _propLocal = new THREE.Vector3();
  const _propOffset = new THREE.Vector3();
  const _rightFingersDir = new THREE.Vector3();
  const _rightPalmNormal = new THREE.Vector3();
  const _leftFingersDir = new THREE.Vector3();
  const _leftPalmNormal = new THREE.Vector3();
  const _flRight = new THREE.Vector3();
  const _flUp = new THREE.Vector3();
  const _flLocalQ = new THREE.Quaternion();
  const _armIK: SanyaArmIKTargets = {};

  // --- TORSO (starts below collarbone so nothing clips the camera when looking forward) ---
  const torso = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(0.185, 0.175, 0.52, 18)),
    jacketMat,
  );
  torso.position.set(0, 1.18, 0);
  torso.scale.set(1.18, 1.0, 0.78);
  bodyCore.add(torso);

  const chestStripe = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(0.19, 0.015, 7, 20)),
    reflectorMat,
  );
  chestStripe.rotation.x = Math.PI / 2;
  chestStripe.position.set(0, 1.16, 0);
  chestStripe.scale.set(1.18, 0.78, 1);
  bodyCore.add(chestStripe);

  const placket = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.5, 0.025)), leatherMat);
  placket.position.set(0, 1.18, -0.145);
  bodyCore.add(placket);

  const belt = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.182, 0.024, 8, 22)), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.94, 0);
  belt.scale.set(1.18, 0.79, 1);
  bodyCore.add(belt);
  const buckle = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.075, 0.056, 0.026)), brassMat);
  buckle.position.set(0, 0.94, -0.155);
  bodyCore.add(buckle);

  // --- LEFT ARM (swings in view during walking/sprinting/crouching) ---
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.25, 1.38, -0.02);
  const lUpper = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.068, 0.24, 6, 12)), jacketMat);
  lUpper.position.set(0, -0.18, -0.02);
  leftArm.add(lUpper);
  const lFore = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.056, 0.24, 6, 12)), jacketMat);
  lFore.position.set(0.02, -0.4, -0.1);
  lFore.rotation.x = 0.65;
  leftArm.add(lFore);
  const lStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.062, 0.01, 6, 14)), reflectorMat);
  lStripe.rotation.x = Math.PI / 2 + 0.65;
  lStripe.position.set(0.02, -0.45, -0.14);
  leftArm.add(lStripe);
  const lGlove = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.088, 0.048, 0.11)), gloveLeatherMat);
  lGlove.position.set(0.03, -0.51, -0.22);
  leftArm.add(lGlove);
  bodyCore.add(leftArm);

  // --- ARTICULATED LEGS & LACED BOOTS (pointing forward along -Z) ---
  const makeLeg = (side: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.135, 0.9, 0);

    const thigh = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.088, 0.3, 8, 12)), pantsMat);
    thigh.position.set(0, -0.21, 0);
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    const kPad = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.08, 10, 8)), leatherMat);
    kPad.position.set(0, 0, -0.04);
    kPad.scale.set(0.92, 0.88, 0.62);
    knee.add(kPad);

    const shin = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.072, 0.31, 8, 12)), pantsMat);
    shin.position.set(0, -0.22, 0);
    knee.add(shin);

    const vamp = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.07, 0.15, 6, 12)), bootMat);
    vamp.rotation.x = Math.PI / 2;
    vamp.position.set(0, -0.43, -0.08);
    knee.add(vamp);

    const sole = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.145, 0.036, 0.29)), rubberMat);
    sole.position.set(0, -0.47, -0.07);
    knee.add(sole);

    leg.add(knee);
    return { leg, knee };
  };
  const leftLegRig = makeLeg(-1);
  const rightLegRig = makeLeg(1);
  bodyCore.add(leftLegRig.leg, rightLegRig.leg);

  // --- CAMERA-ATTACHED RIGHT FOREARM, SCULPTED FINGERLESS-GLOVE HAND & SOVIET FLASHLIGHT ---
  const rightHandRig = new THREE.Group();
  rightHandRig.position.set(0.24, -0.245, -0.41);
  handGroup.add(rightHandRig);

  // Tapered forearm jacket sleeve coming naturally from bottom-right edge of screen
  const sleeveGroup = new THREE.Group();
  sleeveGroup.position.set(0.09, -0.1, 0.24);
  sleeveGroup.rotation.set(0.2, -0.32, 0.12);
  const sleeve = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.062, 0.34, 16)), jacketMat);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.z = 0.04;
  sleeveGroup.add(sleeve);

  const sleeveStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.0085, 7, 18)), reflectorMat);
  sleeveStripe.position.z = -0.05;
  sleeveGroup.add(sleeveStripe);

  const cuff = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.048, 0.048, 16)), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.z = -0.125;
  sleeveGroup.add(cuff);
  rightHandRig.add(sleeveGroup);

  // Wrist & classic Soviet leather wristwatch on inner forearm
  const wrist = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.09, 14)), skinMat);
  wrist.rotation.set(Math.PI / 2 - 0.14, 0, -0.28);
  wrist.position.set(0.032, -0.046, 0.095);
  rightHandRig.add(wrist);

  const watchStrap = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0345, 0.006, 6, 16)), leatherMat);
  watchStrap.position.set(0.036, -0.05, 0.105);
  watchStrap.rotation.set(-0.14, 0.28, 0);
  rightHandRig.add(watchStrap);
  const watchCase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 12)), brassMat);
  watchCase.position.set(0.012, -0.024, 0.105);
  watchCase.rotation.set(0.35, -0.2, 0.9);
  rightHandRig.add(watchCase);
  const watchFace = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.0115, 12)), watchDialMat);
  watchFace.position.set(0.009, -0.02, 0.104);
  watchFace.rotation.set(-1.22, -0.22, 0.9);
  rightHandRig.add(watchFace);
  // Watch winding crown + bezel tick marks
  const watchCrown = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0045, 8)), brassMat);
  watchCrown.position.set(0.016, -0.022, 0.092);
  watchCrown.rotation.set(0.4, 0, -0.4);
  rightHandRig.add(watchCrown);

  // Flashlight local group (tilted slightly inward toward crosshair center!)
  const flGroup = new THREE.Group();
  flGroup.position.set(-0.018, 0.012, -0.028);
  flGroup.rotation.set(0.04, 0.08, 0.03);
  rightHandRig.add(flGroup);

  // Heavy Soviet aluminum flashlight (tailcap -> knurled rubber grip -> heat-sink fins -> flared head -> parabolic dish)
  const tailCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.038, 18)), gunmetalMat);
  tailCap.rotation.x = Math.PI / 2;
  tailCap.position.z = 0.118;
  flGroup.add(tailCap);
  // Knurled grip rings machined onto tailcap
  for (let kr = 0; kr < 3; kr++) {
    const knurl = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0258, 0.0022, 6, 18)), rubberMat);
    knurl.position.z = 0.106 + kr * 0.012;
    flGroup.add(knurl);
  }

  const lanyardLoop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.0035, 6, 14)), rubberMat);
  lanyardLoop.position.set(0.016, -0.016, 0.145);
  lanyardLoop.rotation.set(0.9, 0.4, 0);
  flGroup.add(lanyardLoop);
  // Curved woven wrist lanyard tail hanging beneath tailcap
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.018, -0.02, 0.155),
    new THREE.Vector3(0.028, -0.062, 0.165),
    new THREE.Vector3(0.01, -0.095, 0.15),
    new THREE.Vector3(-0.008, -0.072, 0.135),
  ]);
  const lanyardCord = new THREE.Mesh(tGeo(new THREE.TubeGeometry(cordCurve, 12, 0.0032, 6, false)), leatherMat);
  flGroup.add(lanyardCord);

  const barrel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.0255, 0.21, 18)), rubberMat);
  barrel.rotation.x = Math.PI / 2;
  flGroup.add(barrel);

  // Gunmetal grip rings & steel pocket clip
  for (let g = 0; g < 5; g++) {
    const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0252, 0.0028, 6, 18)), gunmetalMat);
    ring.position.z = -0.05 + g * 0.03;
    flGroup.add(ring);
  }
  const pocketClip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.008, 0.004, 0.095)), chromeMat);
  pocketClip.position.set(0.027, 0.004, 0.04);
  flGroup.add(pocketClip);

  // Recessed thumb switch housing & tactile red slider button
  const switchBezel = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.024, 0.012, 0.044)), gunmetalMat);
  switchBezel.position.set(0, 0.023, -0.042);
  flGroup.add(switchBezel);
  const thumbBtn = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.016, 0.01, 0.024)), buttonRedMat);
  thumbBtn.position.set(0, 0.03, -0.044);
  flGroup.add(thumbBtn);
  // Embossed tactile thumb grip ridges on switch slider
  for (let rg = -1; rg <= 1; rg++) {
    const ridge = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.0025, 0.0025)), rubberMat);
    ridge.position.set(0, 0.036, -0.044 + rg * 0.006);
    flGroup.add(ridge);
  }

  // Flared head with machined cooling heat-sink fins
  const neckCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.03, 18)), gunmetalMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.z = -0.112;
  flGroup.add(neckCollar);
  for (let f = 0; f < 3; f++) {
    const fin = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.037 + f * 0.003, 0.037 + f * 0.003, 0.008, 18)), gunmetalMat);
    fin.rotation.x = Math.PI / 2;
    fin.position.z = -0.128 - f * 0.013;
    flGroup.add(fin);
  }
  const headFlare = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.036, 0.055, 22)), gunmetalMat);
  headFlare.rotation.x = Math.PI / 2;
  headFlare.position.z = -0.168;
  flGroup.add(headFlare);
  const bezel = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.044, 0.0055, 8, 22)), rubberMat);
  bezel.position.z = -0.195;
  flGroup.add(bezel);
  // Crenellated stainless strike-bezel crown tabs
  for (let cb = 0; cb < 4; cb++) {
    const ang = cb * (Math.PI / 2) + Math.PI / 4;
    const tab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.005, 0.012)), chromeMat);
    tab.position.set(Math.cos(ang) * 0.043, Math.sin(ang) * 0.043, -0.198);
    tab.rotation.z = ang + Math.PI / 2;
    flGroup.add(tab);
  }
  const dishReflectorMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ea,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      metalness: 0.94,
      roughness: 0.16,
      side: THREE.DoubleSide,
    }),
  );
  const reflectorDish = new THREE.Mesh(
    tGeo(new THREE.ConeGeometry(0.039, 0.036, 20, 1, true)),
    dishReflectorMat,
  );
  reflectorDish.rotation.x = -Math.PI / 2;
  reflectorDish.position.z = -0.175;
  flGroup.add(reflectorDish);
  const lens = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.038, 20)), lensMat);
  lens.rotation.y = Math.PI;
  lens.position.z = -0.193;
  flGroup.add(lens);

  // --- REAL ANATOMICAL GLOVED HAND WRAPPING SNUGLY AROUND THE FLASHLIGHT ---
  const handGrip = new THREE.Group();
  flGroup.add(handGrip);

  // Leather wrist strap around glove cuff
  const gloveCuff = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.035, 0.037, 0.028, 14)), leatherMat);
  gloveCuff.rotation.set(Math.PI / 2 - 0.16, 0, -0.35);
  gloveCuff.position.set(0.038, -0.044, 0.072);
  handGrip.add(gloveCuff);

  // Rounded anatomical palm & metacarpal pad cradling the right side/underside of barrel
  const palmCore = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.032, 0.068, 0.088)), gloveLeatherMat);
  palmCore.position.set(0.034, -0.012, 0.02);
  palmCore.rotation.set(0.08, -0.12, -0.18);
  handGrip.add(palmCore);
  const palmPad = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.029, 12, 10)), gloveLeatherMat);
  palmPad.position.set(0.026, -0.032, 0.028);
  palmPad.scale.set(0.85, 0.65, 1.38);
  handGrip.add(palmPad);

  // 4 sculpted multi-segment fingers curving smoothly OVER the barrel from right -> top -> left side!
  const fingerSpecs = [
    { z: -0.018, r: 0.0102, len: 0.042 }, // index
    { z: 0.005, r: 0.0106, len: 0.046 },  // middle
    { z: 0.028, r: 0.0098, len: 0.043 },  // ring
    { z: 0.049, r: 0.0086, len: 0.036 },  // pinky
  ];
  fingerSpecs.forEach((fs, idx) => {
    // Knuckle ridge on right metacarpal edge
    const kn = new THREE.Mesh(tGeo(new THREE.SphereGeometry(fs.r * 1.12, 8, 8)), gloveLeatherMat);
    kn.position.set(0.029, 0.022 - idx * 0.003, fs.z);
    handGrip.add(kn);

    // Curved continuous tube tightly hugging barrel radius (~0.028m) from right-top to left side
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.029, 0.021 - idx * 0.002, fs.z),
      new THREE.Vector3(0.006, 0.033 - idx * 0.002, fs.z),
      new THREE.Vector3(-0.024, 0.022 - idx * 0.002, fs.z),
      new THREE.Vector3(-0.031, -0.002 - idx * 0.002, fs.z - 0.002),
    ]);
    // Proximal gloved segment wrapping over top
    const segCurve1 = new THREE.CatmullRomCurve3([curve.getPoint(0), curve.getPoint(0.32), curve.getPoint(0.62)]);
    const seg1 = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(segCurve1, 8, fs.r, 8, false)),
      gloveLeatherMat,
    );
    handGrip.add(seg1);

    // Exposed fingertip & fingernail hugging left side of barrel (fingerless work glove!)
    const segCurve2 = new THREE.CatmullRomCurve3([curve.getPoint(0.6), curve.getPoint(0.84), curve.getPoint(1)]);
    const seg2 = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(segCurve2, 6, fs.r * 0.88, 8, false)),
      skinMat,
    );
    handGrip.add(seg2);
    const tip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(fs.r * 0.84, 7, 7)), skinMat);
    tip.position.copy(curve.getPoint(1));
    handGrip.add(tip);
    const nail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.004, 0.009, 0.008)), nailMat);
    nail.position.set(-0.036, -0.004 - idx * 0.002, fs.z - 0.002);
    handGrip.add(nail);
  });

  // Opposable articulated thumb reaching forward to press the red rubber power switch!
  const thumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, -0.015, 0.036),
    new THREE.Vector3(0.024, 0.018, 0.006),
    new THREE.Vector3(0.01, 0.034, -0.024),
    new THREE.Vector3(0.002, 0.037, -0.042),
  ]);
  const thumbBase = new THREE.Mesh(
    tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([thumbCurve.getPoint(0), thumbCurve.getPoint(0.45)]), 6, 0.0125, 8, false)),
    gloveLeatherMat,
  );
  const thumbTipTube = new THREE.Mesh(
    tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([thumbCurve.getPoint(0.42), thumbCurve.getPoint(0.76), thumbCurve.getPoint(1)]), 6, 0.0108, 8, false)),
    skinMat,
  );
  const thumbEnd = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0105, 8, 8)), skinMat);
  thumbEnd.position.copy(thumbCurve.getPoint(1));
  handGrip.add(thumbBase, thumbTipTube, thumbEnd);

  // --- CAMERA-ATTACHED LEFT FOREARM & LIVE SOVIET CRT MOTION RADAR («МД-13») ---
  const radarCanvas = document.createElement('canvas');
  radarCanvas.width = 512;
  radarCanvas.height = 512;
  const radarCtx = radarCanvas.getContext('2d')!;
  const radarTex = new THREE.CanvasTexture(radarCanvas);
  radarTex.colorSpace = THREE.SRGBColorSpace;
  radarTex.anisotropy = 8;
  radarTex.minFilter = THREE.LinearMipmapLinearFilter;
  radarTex.magFilter = THREE.LinearFilter;
  textures.push(radarTex);

  const radarCaseMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x353f34,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.56,
      metalness: 0.66,
    }),
  );
  const radarScreenMat = tMat(
    new THREE.MeshBasicMaterial({
      map: radarTex,
      toneMapped: false,
    }),
  );
  const radarLedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x52eb94,
      emissive: new THREE.Color(0x52eb94),
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
  );
  const radarDangerLedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x381210,
      emissive: new THREE.Color(0xff2c18),
      emissiveIntensity: 0.2,
      roughness: 0.2,
    }),
  );

  const leftRadarRig = new THREE.Group();
  leftRadarRig.position.set(-0.275, -0.255, -0.43);
  leftRadarRig.rotation.set(-0.26, 0.42, -0.08);
  handGroup.add(leftRadarRig);

  // Tapered left jacket sleeve coming from lower-left edge of screen
  const lSleeveGroup = new THREE.Group();
  lSleeveGroup.position.set(-0.08, -0.11, 0.22);
  lSleeveGroup.rotation.set(0.24, 0.34, -0.12);
  const lSleeve = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.062, 0.34, 16)), jacketMat);
  lSleeve.rotation.x = Math.PI / 2;
  lSleeve.position.z = 0.04;
  lSleeveGroup.add(lSleeve);
  const lSleeveStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.0085, 7, 18)), reflectorMat);
  lSleeveStripe.position.z = -0.05;
  lSleeveGroup.add(lSleeveStripe);
  const lSleeveCuff = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.048, 0.048, 16)), cuffMat);
  lSleeveCuff.rotation.x = Math.PI / 2;
  lSleeveCuff.position.z = -0.125;
  lSleeveGroup.add(lSleeveCuff);
  leftRadarRig.add(lSleeveGroup);

  // Dedicated radar hardware group (reparented onto Billy's real LeftHand once GLTF loads!)
  const radarPropGroup = new THREE.Group();
  leftRadarRig.add(radarPropGroup);

  // Heavy Soviet industrial steel radar body («МД-13»)
  const radarBody = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.145, 0.168, 0.044)), radarCaseMat);
  radarBody.position.set(0.015, 0.015, -0.015);
  radarPropGroup.add(radarBody);

  // Rubber side bumper guards
  for (const bx of [-0.058, 0.088]) {
    const bumper = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.172, 0.052)), rubberMat);
    bumper.position.set(bx, 0.015, -0.015);
    radarPropGroup.add(bumper);
  }
  // Recessed dark bezel hood framing CRT glass
  const bezelTop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.132, 0.016, 0.022)), gunmetalMat);
  bezelTop.position.set(0.015, 0.08, 0.012);
  const bezelBot = bezelTop.clone();
  bezelBot.position.set(0.015, -0.048, 0.012);
  const bezelL = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.128, 0.022)), gunmetalMat);
  bezelL.position.set(-0.044, 0.016, 0.012);
  const bezelR = bezelL.clone();
  bezelR.position.set(0.074, 0.016, 0.012);
  radarPropGroup.add(bezelTop, bezelBot, bezelL, bezelR);

  // Corner brass bolts on front housing
  for (const [cx, cy] of [[-0.048, 0.088], [0.078, 0.088], [-0.048, -0.058], [0.078, -0.058]] as const) {
    const bolt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 6)), brassMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(cx, cy, 0.009);
    radarPropGroup.add(bolt);
  }

  // Live CRT phosphor screen plane
  const radarScreen = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.108, 0.108)), radarScreenMat);
  radarScreen.position.set(0.015, 0.016, 0.01);
  radarPropGroup.add(radarScreen);

  // Top telescopic antenna stub with stepped collars + amber/red threat LED + rotary gain dial
  const antennaBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.02, 10)), gunmetalMat);
  antennaBase.position.set(-0.03, 0.105, -0.02);
  const antennaRod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0028, 0.0042, 0.13, 8)), chromeMat);
  antennaRod.position.set(-0.03, 0.175, -0.02);
  for (let ac = 0; ac < 2; ac++) {
    const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0052 - ac * 0.0008, 0.0052 - ac * 0.0008, 0.008, 10)), gunmetalMat);
    collar.position.set(-0.03, 0.145 + ac * 0.046, -0.02);
    radarPropGroup.add(collar);
  }
  const antennaTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 8, 8)), rubberMat);
  antennaTip.position.set(-0.03, 0.24, -0.02);
  // Steel carry-strap lug on top-right corner
  const strapLug = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.01, 0.0028, 6, 12)), chromeMat);
  strapLug.position.set(0.072, 0.104, -0.018);
  radarPropGroup.add(antennaBase, antennaRod, antennaTip, strapLug);

  const pwrLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 8, 8)), radarLedMat);
  pwrLed.position.set(0.055, 0.082, 0.024);
  const threatLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0068, 8, 8)), radarDangerLedMat);
  threatLed.position.set(0.032, 0.082, 0.024);
  // Micro toggle switches beside status LEDs
  for (const sx of [-0.026, -0.006]) {
    const swBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 8)), gunmetalMat);
    swBase.rotation.x = Math.PI / 2;
    swBase.position.set(sx, 0.081, 0.023);
    const swLever = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.014, 6)), chromeMat);
    swLever.position.set(sx, 0.083, 0.03);
    swLever.rotation.x = Math.PI / 2 - 0.35;
    radarPropGroup.add(swBase, swLever);
  }
  // Slotted piezo speaker grille vents along lower housing apron
  for (let sg = 0; sg < 4; sg++) {
    const slot = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.068, 0.004, 0.006)), gunmetalMat);
    slot.position.set(0.015, -0.064 + sg * 0.007, 0.008);
    radarPropGroup.add(slot);
  }
  const knob = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 12)), gunmetalMat);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.098, 0.05, -0.01);
  radarPropGroup.add(pwrLed, threatLed, knob);

  // Sculpted gloved left hand gripping the bottom-left casing edge
  const lPalm = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.042, 0.068, 0.052)), gloveLeatherMat);
  lPalm.position.set(-0.055, -0.038, 0.015);
  lPalm.rotation.set(0.18, 0.25, 0.35);
  leftRadarRig.add(lPalm);
  const lThumb = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0105, 0.034, 6, 8)), skinMat);
  lThumb.position.set(-0.035, -0.054, 0.026);
  lThumb.rotation.set(0.2, 0.1, -0.95);
  leftRadarRig.add(lThumb);
  for (let i = 0; i < 3; i++) {
    const fg = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.009, 0.028, 6, 8)), gloveLeatherMat);
    fg.position.set(-0.072, -0.012 - i * 0.02, -0.008);
    fg.rotation.set(0.1, 0.2, 0.4);
    leftRadarRig.add(fg);
  }

  // --- DEDICATED BOLT-THROWING HAND WITH DETAILED SOVIET M24 HEX BOLT ---
  const boltAssets = createSharedBoltAssets();
  const throwHandRig = new THREE.Group();
  throwHandRig.visible = false;
  handGroup.add(throwHandRig);

  const tPalm = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.056, 0.044, 0.088)), gloveLeatherMat);
  tPalm.position.set(0.01, -0.022, 0.036);
  tPalm.rotation.set(0.22, -0.18, 0.14);
  throwHandRig.add(tPalm);
  const tCuff = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.046, 0.14, 12)), jacketMat);
  tCuff.rotation.set(Math.PI / 2 - 0.18, 0, -0.22);
  tCuff.position.set(0.028, -0.042, 0.125);
  throwHandRig.add(tCuff);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0085, 0.034, 5, 8)), skinMat);
    f.position.set(-0.016 + i * 0.016, 0.008, -0.002 + i * 0.004);
    f.rotation.set(1.05, 0.06, -0.2 + i * 0.1);
    throwHandRig.add(f);
  }
  const tThumb = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0095, 0.03, 5, 8)), skinMat);
  tThumb.position.set(-0.03, -0.004, 0.022);
  tThumb.rotation.set(0.6, 0.35, -0.85);
  throwHandRig.add(tThumb);

  const heldBolt = spawnDetailedHexBolt(boltAssets, 0.85, true);
  heldBolt.position.set(-0.004, 0.028, -0.016);
  heldBolt.rotation.set(Math.PI * 0.38, 0.25, -0.55);
  throwHandRig.add(heldBolt);

  // Smooth equip/stow animation states (0 = stowed, 1 = raised)
  let flashlightDeploy = 1;
  let radarDeploy = 1;

  const buildStaticRadarBg = (powerOn: boolean, denisOnly: boolean) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d')!;
    const cx = 256;
    const cy = 256;
    const outerR = 212;

    g.fillStyle = denisOnly ? '#090304' : '#020c07';
    g.fillRect(0, 0, 512, 512);
    const bgGrad = g.createRadialGradient(cx, cy, 16, cx, cy, 248);
    if (denisOnly) {
      bgGrad.addColorStop(0, 'rgba(130, 32, 24, 0.32)');
      bgGrad.addColorStop(0.68, 'rgba(34, 8, 8, 0.45)');
      bgGrad.addColorStop(1, 'rgba(6, 2, 2, 0.98)');
    } else {
      bgGrad.addColorStop(0, powerOn ? 'rgba(36, 138, 86, 0.30)' : 'rgba(22, 108, 62, 0.26)');
      bgGrad.addColorStop(0.68, 'rgba(4, 28, 16, 0.44)');
      bgGrad.addColorStop(1, 'rgba(1, 5, 3, 0.98)');
    }
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, 512, 512);

    g.strokeStyle = denisOnly ? 'rgba(255, 112, 92, 0.32)' : 'rgba(98, 242, 156, 0.30)';
    g.lineWidth = 2.2;
    for (const r of [70, 140]) {
      g.setLineDash([8, 8]);
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.setLineDash([]);
    g.strokeStyle = denisOnly ? 'rgba(255, 128, 104, 0.72)' : 'rgba(116, 250, 172, 0.62)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(cx, cy, outerR, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = denisOnly ? 'rgba(255, 112, 92, 0.24)' : 'rgba(96, 236, 152, 0.24)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(cx, cy - outerR); g.lineTo(cx, cy + outerR);
    g.moveTo(cx - outerR, cy); g.lineTo(cx + outerR, cy);
    g.stroke();

    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const major = deg % 90 === 0;
      const mid = deg % 45 === 0;
      const inner = major ? outerR - 18 : mid ? outerR - 12 : outerR - 7;
      g.strokeStyle = denisOnly
        ? major ? 'rgba(255, 168, 150, 0.85)' : 'rgba(255, 110, 92, 0.40)'
        : major ? 'rgba(164, 255, 200, 0.85)' : 'rgba(104, 238, 158, 0.40)';
      g.lineWidth = major ? 3.4 : 2.0;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      g.stroke();
    }
    return c;
  };
  const staticRadarBgNormal = buildStaticRadarBg(false, false);
  const staticRadarBgPower = buildStaticRadarBg(true, false);
  const staticRadarBgDenis = buildStaticRadarBg(false, true);

  // Subtle crisp CRT glass sheen & ultra-light scanlines so radar stays razor-sharp!
  const staticRadarOverlay = document.createElement('canvas');
  staticRadarOverlay.width = 512;
  staticRadarOverlay.height = 512;
  {
    const g = staticRadarOverlay.getContext('2d')!;
    g.strokeStyle = 'rgba(225, 255, 240, 0.06)';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(256, 256, 182, -Math.PI * 0.84, -Math.PI * 0.58);
    g.stroke();
    g.fillStyle = 'rgba(0, 0, 0, 0.065)';
    for (let y = 0; y < 512; y += 8) g.fillRect(0, y, 512, 1.5);
  }

  let lastRadarDrawTime = -1;
  let lastDenisOnly = false;
  let lastPowerOn = false;
  const drawRadarScreen = (time: number, feed?: PlayerRadarFeed) => {
    const ctx = radarCtx;
    const danger = feed?.danger ?? 0;
    const sweep = feed?.sweepAngle ?? (time * 1.65) % (Math.PI * 2);
    const denisDist = feed?.denisDist ?? 99;
    const powerOn = feed?.powerRestored ?? false;
    const denisOnly = feed?.denisOnly ?? false;

    const cx = 256;
    const cy = 256;
    const outerR = 212;

    ctx.drawImage(
      denisOnly ? staticRadarBgDenis : powerOn ? staticRadarBgPower : staticRadarBgNormal,
      0,
      0,
    );

    // Smooth layered phosphor persistence trail (~1.35 rad crisp afterglow)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweep - Math.PI * 0.5);
    const trailArc = 1.35;
    const slices = 12;
    const isRed = denisOnly || danger > 0.55;
    for (let i = 0; i < slices; i++) {
      const t0 = i / slices;
      const t1 = (i + 1) / slices;
      const a0 = -trailArc * (1 - t0);
      const a1 = -trailArc * (1 - t1);
      const intensity = Math.pow(t1, 2.3);
      const alpha = 0.015 + intensity * (isRed ? 0.28 : 0.24);
      ctx.fillStyle = isRed
        ? `rgba(255, 92, 68, ${alpha.toFixed(3)})`
        : `rgba(92, 248, 156, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, outerR - 2, a0, a1 + 0.004);
      ctx.closePath();
      ctx.fill();
    }
    // Crisp high-contrast leading scan beam
    ctx.strokeStyle = isRed ? 'rgba(255, 130, 108, 0.42)' : 'rgba(130, 255, 184, 0.36)';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(outerR - 2, 0); ctx.stroke();
    ctx.strokeStyle = isRed ? 'rgba(255, 224, 214, 0.98)' : 'rgba(222, 255, 236, 0.98)';
    ctx.lineWidth = 4.0;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(outerR - 2, 0); ctx.stroke();
    ctx.restore();

    // Live target blips with crisp phosphor persistence & echo rings
    const blips = feed?.blips ?? [];
    for (const b of blips) {
      if (denisOnly && b.kind !== 'denis') continue;
      const bx = cx + b.relX * 196;
      const by = cy + b.relZ * 196;
      const sw = computeRadarBlipSweepState(sweep, b.relX, b.relZ);
      const p = sw.persistence;
      const flash = sw.flash;

      if (b.kind === 'denis') {
        const alpha = denisOnly ? 1 : Math.min(1, 0.42 + p * 0.58 + flash * 0.35);
        if (sw.ringProgress !== null) {
          const rRing = 14 + sw.ringProgress * 46;
          const rAlpha = (1 - sw.ringProgress) * 0.85;
          ctx.strokeStyle = `rgba(255, 96, 72, ${rAlpha.toFixed(3)})`;
          ctx.lineWidth = 3.8;
          ctx.beginPath(); ctx.arc(bx, by, rRing, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 58, 40, ${(0.38 * alpha + flash * 0.25).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, 22 + flash * 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255, 72, 52, ${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, (denisOnly ? 13 : 11) + flash * 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255, 245, 240, ${(0.65 * p + flash * 0.55).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, 5.5 + flash * 2.2, 0, Math.PI * 2); ctx.fill();
        if (denisOnly) {
          // Crisp rim chevron when Denis is beyond 46m radar range
          if (denisDist > 46) {
            const ang = Math.atan2(b.relZ, b.relX);
            ctx.save();
            ctx.translate(cx + Math.cos(ang) * (outerR - 6), cy + Math.sin(ang) * (outerR - 6));
            ctx.rotate(ang);
            ctx.fillStyle = '#ffe5de';
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-7, -8);
            ctx.lineTo(-7, 8);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          // Clamped crisp meter tag right beside Denis's blip (never clipped off CRT edge)
          ctx.font = 'bold 28px monospace';
          ctx.textAlign = 'center';
          const tagX = Math.max(76, Math.min(436, bx));
          const tagY = Math.max(92, Math.min(414, by < cy ? by + 38 : by - 22));
          const tagText = Number.isFinite(denisDist) && denisDist < 500 ? `${Math.round(denisDist)}м` : '>46м';
          ctx.fillStyle = '#060202';
          ctx.fillText(tagText, tagX + 2, tagY + 2);
          ctx.fillStyle = '#ffe5de';
          ctx.fillText(tagText, tagX, tagY);
        }
      } else if (b.kind === 'fuse') {
        const alpha = Math.min(1, 0.36 + p * 0.64 + flash * 0.35);
        if (sw.ringProgress !== null) {
          const rRing = 10 + sw.ringProgress * 30;
          ctx.strokeStyle = `rgba(255, 206, 98, ${((1 - sw.ringProgress) * 0.7).toFixed(3)})`;
          ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.arc(bx, by, rRing, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 202, 86, ${alpha.toFixed(3)})`;
        const s = 9 + flash * 3.8;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (b.kind === 'trap_part' || b.kind === 'press_console' || b.kind === 'kill_zone') {
        const alpha = Math.min(1, 0.38 + p * 0.62 + flash * 0.35);
        if (sw.ringProgress !== null) {
          ctx.strokeStyle = `rgba(92, 244, 255, ${((1 - sw.ringProgress) * 0.72).toFixed(3)})`;
          ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.arc(bx, by, 10 + sw.ringProgress * 32, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(88, 244, 255, ${alpha.toFixed(3)})`;
        const s = 9.2 + flash * 4.0;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (
        b.kind === 'puzzle_valve' ||
        b.kind === 'puzzle_gear' ||
        b.kind === 'puzzle_mech' ||
        b.kind === 'relay' ||
        b.kind === 'code_plaque'
      ) {
        const alpha = Math.min(1, 0.36 + p * 0.64 + flash * 0.3);
        const rgb = b.kind === 'puzzle_gear' ? '248,212,126' : b.kind === 'relay' ? '230,148,80' : '212,166,92';
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        const s = 9 + flash * 3.6;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (b.kind === 'descent') {
        const alpha = Math.min(1, 0.44 + p * 0.56 + flash * 0.35);
        if (sw.ringProgress !== null) {
          ctx.strokeStyle = `rgba(255, 92, 72, ${((1 - sw.ringProgress) * 0.78).toFixed(3)})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.arc(bx, by, 12 + sw.ringProgress * 38, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 80, 62, ${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, 10.5 + flash * 4.4, 0, Math.PI * 2); ctx.fill();
      } else if (b.kind === 'exit' || b.kind === 'breaker') {
        const alpha = Math.min(1, 0.42 + p * 0.58 + flash * 0.35);
        if (sw.ringProgress !== null) {
          ctx.strokeStyle = `rgba(136, 255, 186, ${((1 - sw.ringProgress) * 0.74).toFixed(3)})`;
          ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.arc(bx, by, 10 + sw.ringProgress * 36, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = `rgba(136, 255, 186, ${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, 11 + flash * 4.0, 0, Math.PI * 2); ctx.fill();
      } else {
        const alpha = Math.min(1, 0.32 + p * 0.68 + flash * 0.3);
        ctx.fillStyle = `rgba(138, 224, 245, ${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(bx, by, 6.8 + flash * 3.0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Center player heading marker
    ctx.fillStyle = '#f2fff6';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx - 10, cy + 12);
    ctx.lineTo(cx + 10, cy + 12);
    ctx.closePath();
    ctx.fill();

    // Authentic proximity EMI flicker when Denis is dangerously close (including slamming behind the barred KIPiA door!)
    const proxStress = Number.isFinite(denisDist) && denisDist < 12 ? (1 - denisDist / 12) * 0.92 : 0;
    const emiLevel = Math.max(danger, proxStress);
    if (emiLevel > 0.35) {
      const nBars = Math.max(1, Math.floor(emiLevel * 4));
      for (let i = 0; i < nBars; i++) {
        const sy = Math.random() * 512;
        ctx.fillStyle = `rgba(255, 108, 82, ${(0.06 + emiLevel * 0.11 * Math.random()).toFixed(3)})`;
        ctx.fillRect(0, sy, 512, 2 + Math.random() * 4);
      }
      if (emiLevel > 0.58) {
        const borderAlpha = (emiLevel - 0.5) * 0.45 * (0.65 + 0.35 * Math.sin(performance.now() * 0.016));
        ctx.strokeStyle = `rgba(255, 86, 62, ${borderAlpha.toFixed(3)})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 504, 504);
      }
    }

    // Ultra-subtle CRT sheen + hairline scanlines
    ctx.drawImage(staticRadarOverlay, 0, 0);

    // Razor-sharp header & distance HUD printed directly onto the 512px CRT face
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = isRed ? '#ff917a' : '#adffd0';
    ctx.fillText(denisOnly ? 'ДЕНИС' : 'МД-13', 24, 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = isRed ? '#ffd5cc' : '#dcffe8';
    const hasDenisTarget = Number.isFinite(denisDist) && denisDist < 500;
    const distStr = hasDenisTarget ? `${Math.round(denisDist)}м` : 'НЕТ';
    ctx.fillText(distStr, 488, 48);

    if (denisOnly) {
      // Prominent bottom banner showing exact distance in meters
      ctx.fillStyle = 'rgba(28, 6, 6, 0.86)';
      ctx.fillRect(18, 434, 476, 60);
      ctx.strokeStyle = 'rgba(255, 118, 96, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(18, 434, 476, 60);
      ctx.textAlign = 'center';
      ctx.font = 'bold 36px monospace';
      ctx.fillStyle = '#ffeae4';
      const banner = hasDenisTarget ? `ДО НЕГО: ${Math.round(denisDist)} м` : 'ЦЕЛЬ НЕ НАЙДЕНА';
      ctx.fillText(banner, 256, 476);
    } else {
      ctx.textAlign = 'left';
      ctx.font = 'bold 28px monospace';
      ctx.fillStyle = isRed ? 'rgba(255, 148, 124, 0.95)' : 'rgba(156, 248, 192, 0.92)';
      ctx.fillText(powerOn ? 'ВЫХОД' : danger > 0.5 ? 'ТРЕВОГА' : 'ПОИСК', 24, 484);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(156, 248, 192, 0.76)';
      ctx.fillText('46м', 488, 484);
    }

    radarTex.needsUpdate = true;
  };
  drawRadarScreen(0);

  // --- SLEEK HORIZONTAL (16:9 LANDSCAPE) RUGGED FIELD PHONE / TABLET ---
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.width = 640;
  phoneCanvas.height = 360;
  const phoneCtx = phoneCanvas.getContext('2d')!;
  const phoneTex = new THREE.CanvasTexture(phoneCanvas);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  phoneTex.generateMipmaps = false;
  phoneTex.anisotropy = 1;
  phoneTex.minFilter = THREE.LinearFilter;
  phoneTex.magFilter = THREE.LinearFilter;
  textures.push(phoneTex);

  const makeRoundedRectShape = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    const hw = w * 0.5;
    const hh = h * 0.5;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  };

  const phoneShellMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x20252b,
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 0.9,
    }),
  );
  const phoneRubberMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x121519,
      roughness: 0.86,
      metalness: 0.08,
    }),
  );
  const phoneGlassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x0a0d11,
      roughness: 0.14,
      metalness: 0.2,
    }),
  );
  const phoneScreenMat = tMat(
    new THREE.MeshBasicMaterial({
      map: phoneTex,
      toneMapped: false,
    }),
  );
  const phoneLedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x68d2f0,
      emissive: new THREE.Color(0x68d2f0),
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );

  // Screen uses MeshBasicMaterial (toneMapped: false) so it glows crisply with ZERO extra PointLight shader recompiles!

  // Back matte rubberized grip shell (landscape 0.244 × 0.142 m, rounded r=0.014)
  const backShellGeo = tGeo(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(0.244, 0.142, 0.014), {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.0028,
      bevelSize: 0.0024,
      bevelSegments: 4,
    }),
  );
  backShellGeo.translate(0, 0, -0.009);
  phoneGroup.add(new THREE.Mesh(backShellGeo, phoneRubberMat));

  // Brushed anodized aluminum landscape body frame
  const metalFrameGeo = tGeo(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(0.238, 0.136, 0.012), {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.0018,
      bevelSegments: 4,
    }),
  );
  metalFrameGeo.translate(0, 0, -0.002);
  phoneGroup.add(new THREE.Mesh(metalFrameGeo, phoneShellMat));

  // Flush obsidian front glass plate framing widescreen LCD
  const frontGlassGeo = tGeo(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(0.228, 0.128, 0.008), {
      depth: 0.0015,
      bevelEnabled: false,
    }),
  );
  frontGlassGeo.translate(0, 0, 0.0056);
  phoneGroup.add(new THREE.Mesh(frontGlassGeo, phoneGlassMat));

  // Landscape widescreen LCD map plane (0.214 × 0.120 m -> exact 16:9 matching 768×432 canvas)
  const phoneScreen = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.214, 0.120)), phoneScreenMat);
  phoneScreen.position.set(0, 0, 0.0076);
  phoneGroup.add(phoneScreen);

  // Subtle hardware details along right/top edges (recessed speaker slit, tiny camera dot, status LED, side buttons)
  const speakerSlit = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.0022, 0.028, 0.0014)), phoneRubberMat);
  speakerSlit.position.set(-0.114, 0, 0.0074);
  const camRing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0012, 12)), gunmetalMat);
  camRing.rotation.x = Math.PI / 2;
  camRing.position.set(0.114, 0.026, 0.0072);
  const phoneLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0019, 8, 8)), phoneLedMat);
  phoneLed.position.set(0.114, -0.026, 0.0074);
  const sidePower = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.022, 0.0026, 0.005)), gunmetalMat);
  sidePower.position.set(0.068, 0.072, -0.001);
  const sideVol = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.0026, 0.005)), gunmetalMat);
  sideVol.position.set(-0.06, 0.072, -0.001);
  phoneGroup.add(speakerSlit, camRing, phoneLed, sidePower, sideVol);
  phoneGroup.visible = false;

  // Pre-warm offline screen once at startup so the first [M] press never stalls allocating the canvas backing store
  drawPhoneScreen(phoneCtx, phoneCanvas.width, phoneCanvas.height, 0, {
    phase: 'prologue',
    zoneName: 'ЗАВОД №13',
    elapsedSeconds: 0,
    battery: 100,
    mapDownloaded: false,
    playerX: 0,
    playerZ: 0,
    playerYaw: 0,
    grid: null,
    snapshot: null,
  });
  phoneTex.needsUpdate = true;

  let phoneRaise = 0;
  let lastPhoneDrawTime = -1;
  let lastPhoneDownloaded = false;
  let lastPhoneX = NaN;
  let lastPhoneZ = NaN;
  let lastPhoneYaw = NaN;
  let lastPhoneSec = -1;
  let lastPhoneBat = -1;
  let lastPhoneZone = '';
  let lastPhoneFlash = 0;

  const hidePhoneImmediate = () => {
    phoneRaise = 0;
    phoneGroup.visible = false;
  };

  // Camera-space red steel jerrycan (АИ-92) carried in Prologue; swapped to real GLTF jerrycan as soon as assets stream!
  const fuelFallbackGroup = new THREE.Group();
  const fuelRedMat = tMat(new THREE.MeshStandardMaterial({ color: 0x9b241b, roughness: 0.44, metalness: 0.42 }));
  const fuelDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.56, metalness: 0.65 }));
  const fuelBrassMat = tMat(new THREE.MeshStandardMaterial({ color: 0xc29c4a, roughness: 0.34, metalness: 0.85 }));
  const fcBodyShape = makeRoundedRectShape(0.16, 0.24, 0.022);
  const fcBodyGeo = tGeo(
    new THREE.ExtrudeGeometry(fcBodyShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
    }),
  );
  fcBodyGeo.translate(0, 0, -0.1);
  const fcBody = new THREE.Mesh(fcBodyGeo, fuelRedMat);
  const fcRib = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.184, 0.13, 0.028)), fuelRedMat);
  fcRib.position.set(0, -0.01, 0.02);
  const fcHandleL = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.028, 0.055, 0.028)), fuelDarkMat);
  fcHandleL.position.set(0, 0.145, -0.065);
  const fcHandleR = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.028, 0.055, 0.028)), fuelDarkMat);
  fcHandleR.position.set(0, 0.145, 0.015);
  const fcHandleTop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.032, 0.024, 0.115)), fuelDarkMat);
  fcHandleTop.position.set(0, 0.168, -0.025);
  const fcSpoutCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.022, 12)), fuelDarkMat);
  fcSpoutCollar.position.set(0, 0.132, 0.072);
  fcSpoutCollar.rotation.x = 0.42;
  const fcSpout = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.021, 0.025, 0.068, 12)), fuelBrassMat);
  fcSpout.position.set(0, 0.155, 0.088);
  fcSpout.rotation.x = 0.42;
  fuelFallbackGroup.add(fcBody, fcRib, fcHandleL, fcHandleR, fcHandleTop, fcSpoutCollar, fcSpout);
  fuelCanGroup.add(fuelFallbackGroup);
  let loadedFuelCan: THREE.Group | null = null;

  const applyFuelCanModel = (asset?: NormalizedModelAsset) => {
    if (!asset || loadedFuelCan) return;
    const realScale = 0.34 / Math.max(0.1, asset.size.y);
    const clone = cloneNormalizedModel(asset, realScale);
    clone.rotation.y = Math.PI * 0.5;
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.sub(center);
    fuelFallbackGroup.visible = false;
    loadedFuelCan = clone;
    fuelCanGroup.add(clone);
  };

  const update = (
    time: number,
    playerX: number,
    playerZ: number,
    yaw: number,
    pitch: number,
    moveSpeed: number,
    crouchAmount: number,
    sprinting: boolean,
    flashlightOn: boolean,
    visible: boolean,
    bobPhase: number,
    radarFeed?: PlayerRadarFeed,
    _radarEquipped = false,
    throwProgress = 0,
    dt = 0.016,
    carryingFuel = false,
    flPickupAnim = 0,
    _radarPickupAnim = 0,
    floorY = 0,
    phoneOpen = false,
    phoneState?: PhoneScreenState,
  ) => {
    const radarEquipped = false;
    const radarPickupAnim = 0;
    void _radarEquipped;
    void _radarPickupAnim;
    const usingSanyaModel = sanyaRigCtrl !== null;
    root.visible = visible;
    handGroup.visible = visible && !usingSanyaModel;
    sanyaPropsGroup.visible = visible && usingSanyaModel;
    fuelCanGroup.visible = visible && carryingFuel && !phoneOpen;
    if (!visible) {
      phoneRaise = 0;
      phoneGroup.visible = false;
      return;
    }

    root.position.set(playerX, floorY, playerZ);
    root.rotation.y = yaw;

    // Smooth deploy/stow & movement blending
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    smoothedMoveSpeed = THREE.MathUtils.damp(smoothedMoveSpeed, moveSpeed, 11, safeDt);
    const moveFactor = Math.min(1, smoothedMoveSpeed / 4.2);

    const flTarget = flashlightOn ? 1 : 0;
    const radTarget = radarEquipped ? 1 : 0;
    flashlightDeploy = THREE.MathUtils.damp(flashlightDeploy, flTarget, flashlightOn ? 10.5 : 8.5, safeDt);
    radarDeploy = THREE.MathUtils.damp(radarDeploy, radTarget, radarEquipped ? 9.5 : 8.2, safeDt);

    const flHide = 1 - flashlightDeploy;
    const flHideEase = flHide * flHide * (3 - 2 * flHide);
    const radHide = 1 - radarDeploy;
    const radHideEase = radHide * radHide * (3 - 2 * radHide);

    const throwing = throwProgress > 0.001 && throwProgress < 1;
    const throwDip = throwing ? Math.sin(throwProgress * Math.PI) : 0;

    const breathY = Math.sin(time * 2.2) * 0.008;
    const bobX = Math.cos(bobPhase * 0.5) * (sprinting ? 0.026 : 0.012) * moveFactor;
    const bobY = Math.abs(Math.sin(bobPhase)) * (sprinting ? 0.028 : 0.014) * moveFactor;

    // One-shot pickup raise/inspect curves (1 -> 0)
    const flLift = flPickupAnim > 0.001 ? Math.sin(flPickupAnim * Math.PI) : 0;
    const flRise = flPickupAnim > 0.001 ? Math.pow(flPickupAnim, 1.5) : 0;
    const radLift = radarPickupAnim > 0.001 ? Math.sin(radarPickupAnim * Math.PI) : 0;
    const radRise = radarPickupAnim > 0.001 ? Math.pow(radarPickupAnim, 1.5) : 0;

    if (fuelCanGroup.visible) {
      const canSide = radarDeploy > 0.2 ? -0.34 : -0.26;
      fuelCanGroup.position.set(
        canSide + bobX * 0.65,
        -0.31 + breathY * 0.9 - bobY * 0.95 - crouchAmount * 0.04,
        -0.46,
      );
      fuelCanGroup.rotation.set(
        -0.08 + Math.sin(bobPhase) * 0.045 * moveFactor,
        0.42 + bobX * 0.9,
        -0.06 + Math.cos(bobPhase * 0.5) * 0.03 * moveFactor,
      );
    }

    if (sanyaRigCtrl) {
      // Shift torso slightly behind eye so looking down shows denim overalls & striding boots without collar seam.
      // When raising the phone, lean torso slightly forward/up so Billy's real left arm reaches at a natural ~85% bend!
      const crouchDrop = crouchAmount * 0.67;
      const phoneEaseRig = phoneRaise * phoneRaise * (3 - 2 * phoneRaise);
      sanyaAnchor.position.set(
        0,
        phoneEaseRig * 0.055,
        THREE.MathUtils.lerp(0.085, 0.025, phoneEaseRig) + crouchAmount * 0.11,
      );

      // Clamp IK vertical follow so arms always look natural even when looking straight down or up
      const pitchFollow = THREE.MathUtils.clamp(pitch, -0.58, 0.65);

      // Right wrist IK target: lower-right palm cradling Soviet flashlight barrel, or whips during bolt throw
      if (throwing) {
        if (throwProgress < 0.32) {
          const e = 1 - Math.pow(1 - throwProgress / 0.32, 2);
          _rightWristTarget.set(
            THREE.MathUtils.lerp(0.25, 0.28, e),
            THREE.MathUtils.lerp(1.485, 1.60, e) - crouchDrop,
            THREE.MathUtils.lerp(-0.27, -0.12, e),
          );
          heldBolt.visible = true;
        } else if (throwProgress < 0.5) {
          const k = (throwProgress - 0.32) / 0.18;
          const e = k * k * (3 - 2 * k);
          _rightWristTarget.set(
            THREE.MathUtils.lerp(0.28, 0.08, e),
            THREE.MathUtils.lerp(1.60, 1.54, e) - crouchDrop,
            THREE.MathUtils.lerp(-0.12, -0.30, e),
          );
          heldBolt.visible = k < 0.38;
        } else {
          const e = (throwProgress - 0.5) / 0.5;
          _rightWristTarget.set(
            THREE.MathUtils.lerp(0.08, 0.25, e),
            THREE.MathUtils.lerp(1.54, 1.485, e) - crouchDrop,
            THREE.MathUtils.lerp(-0.30, -0.27, e),
          );
          heldBolt.visible = false;
        }
        _armIK.rightWristRoot = _rightWristTarget;
      } else if (flashlightDeploy > 0.03) {
        _rightWristTarget.set(
          0.265 + bobX + flHideEase * 0.06 - flLift * 0.075,
          1.435 - crouchDrop + breathY - bobY + pitchFollow * 0.16 - (sprinting ? 0.03 : 0) - flHideEase * 0.34 - flRise * 0.24 + flLift * 0.085,
          -0.315 + flHideEase * 0.22 + Math.abs(pitchFollow) * 0.04 - flLift * 0.06,
        );
        _armIK.rightWristRoot = _rightWristTarget;
        heldBolt.visible = false;
      } else {
        _armIK.rightWristRoot = null;
        heldBolt.visible = false;
      }

      // Compute flashlight orientation first so Billy's right hand locks mathematically onto the barrel axis!
      const flPitch =
        0.05 +
        THREE.MathUtils.clamp(pitch * 0.42, -0.32, 0.36) +
        (sprinting ? -0.14 : 0) +
        Math.sin(bobPhase) * 0.025 * moveFactor +
        flLift * 0.28 -
        flRise * 0.22;
      const flYaw = 0.16 + bobX * 0.9 - flLift * 0.22;
      const flRoll = 0.02 + flLift * 0.32;
      flGroup.rotation.set(flPitch, flYaw, flRoll);
      _flLocalQ.setFromEuler(flGroup.rotation);
      _flRight.set(1, 0, 0).applyQuaternion(_flLocalQ);
      _flUp.set(0, 1, 0).applyQuaternion(_flLocalQ);

      // Right-hand patrol grip: +Y (fingers) wraps UP-LEFT over the barrel, +Z (palm) presses LEFT-DOWN into the grip,
      // and +X (= Y × Z) aligns straight along the flashlight barrel axis so the fist never detaches!
      _rightFingersDir
        .set(0, 0, 0)
        .addScaledVector(_flUp, 0.88)
        .addScaledVector(_flRight, -0.47)
        .normalize();
      _rightPalmNormal
        .set(0, 0, 0)
        .addScaledVector(_flRight, -0.88)
        .addScaledVector(_flUp, -0.47)
        .normalize();
      _armIK.rightFingersDirRoot = _rightFingersDir;
      _armIK.rightPalmNormalRoot = _rightPalmNormal;

      // Drive Billy's REAL Mixamo left hand along the exact same trajectory as phoneGroup (bottom-left cradle, palm on rear shell, thumb along left bumper)
      const cosPF = Math.cos(pitchFollow);
      const sinPF = Math.sin(pitchFollow);
      if (phoneRaise > 0.02) {
        const eyeY = 1.72 - crouchDrop;
        // Exact offset from phoneGroup center (0, -0.022, -0.195) to wrist (-0.142, -0.090, -0.214) -> (-0.142, -0.068, -0.019)
        const gripLocalX = THREE.MathUtils.lerp(-0.222, -0.142, phoneEaseRig);
        const gripLocalY = THREE.MathUtils.lerp(-0.388, -0.090, phoneEaseRig);
        const gripLocalZ = THREE.MathUtils.lerp(-0.319, -0.214, phoneEaseRig);
        const worldGripY = eyeY + (gripLocalY * cosPF - gripLocalZ * sinPF);
        const worldGripZ = gripLocalY * sinPF + gripLocalZ * cosPF;
        _leftWristTarget.set(
          gripLocalX + bobX * (0.32 * (1 - phoneEaseRig * 0.76)),
          worldGripY + breathY * 0.36 - bobY * 0.32,
          worldGripZ,
        );
        _armIK.leftWristRoot = _leftWristTarget;
      } else {
        _armIK.leftWristRoot = null;
      }

      // Left hand bone frame: +Y (fingers) fans up-right BEHIND the rear rubber shell (never clips LCD),
      // +Z (palm skin) presses forward/right flat onto the backplate, -X (thumb) hugs the outer left bumper!
      _leftFingersDir
        .set(0.76, 0.64 * cosPF + 0.08 * sinPF, 0.64 * sinPF - 0.08 * cosPF)
        .normalize();
      _leftPalmNormal
        .set(0.16, -0.14 * cosPF - 0.97 * sinPF, -0.14 * sinPF + 0.97 * cosPF)
        .normalize();
      _armIK.leftFingersDirRoot = _leftFingersDir;
      _armIK.leftPalmNormalRoot = _leftPalmNormal;

      _rightPole.set(0.42, Math.max(0.42, 1.12 - crouchDrop * 0.78), 0.08);
      _leftPole.set(
        THREE.MathUtils.lerp(-0.42, -0.36, phoneEaseRig),
        Math.max(0.42, THREE.MathUtils.lerp(1.14, 1.28, phoneEaseRig) - crouchDrop * 0.78),
        THREE.MathUtils.lerp(0.08, 0.04, phoneEaseRig),
      );
      _armIK.rightElbowPoleRoot = _rightPole;
      _armIK.leftElbowPoleRoot = _leftPole;
      _armIK.rightGripCurl = throwing ? 1.08 : 0.96;
      _armIK.leftGripCurl = 0.28;

      // Full-body Mixamo animation (idle breathing, crisp walk, sprint, crouch-walk, real arms!)
      sanyaRigCtrl.applyPose(
        computeSanyaPose({
          time,
          moveSpeed: smoothedMoveSpeed,
          crouchAmount,
          sprinting,
          bobPhase,
          hideHead: true,
          firstPersonArms: true,
        }),
        _armIK,
      );

      // Update world matrices once so live hand positions & quaternions are 100% current on this exact frame!
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(_rootWorldQInv).invert();

      // Seat heavy Soviet flashlight barrel dead-center inside Billy's curled right palm cavity
      flGroup.visible = !throwing && flashlightDeploy > 0.03;
      if (
        flGroup.visible &&
        sanyaRigCtrl.getHandWorldPosition('right', _handWorld) &&
        sanyaRigCtrl.getHandWorldQuaternion('right', _handWorldQ)
      ) {
        _propLocal.copy(_handWorld);
        root.worldToLocal(_propLocal);
        _handLocalQ.copy(_rootWorldQInv).multiply(_handWorldQ);
        _handAxisX.set(1, 0, 0).applyQuaternion(_handLocalQ);
        _handAxisY.set(0, 1, 0).applyQuaternion(_handLocalQ);
        _handAxisZ.set(0, 0, 1).applyQuaternion(_handLocalQ);
        flGroup.scale.setScalar(1.0);
        flGroup.position
          .copy(_propLocal)
          .addScaledVector(_handAxisY, 0.096)
          .addScaledVector(_handAxisZ, 0.022)
          .addScaledVector(_handAxisX, 0.014);
      }

      // Seat enlarged Soviet CRT radar «МД-13» flush against Billy's cupped left palm (zero top/screen clipping!)
      radarPropGroup.visible = radarDeploy > 0.03;
      if (
        radarPropGroup.visible &&
        sanyaRigCtrl.getHandWorldPosition('left', _handWorld) &&
        sanyaRigCtrl.getHandWorldQuaternion('left', _handWorldQ)
      ) {
        _propLocal.copy(_handWorld);
        root.worldToLocal(_propLocal);
        _handLocalQ.copy(_rootWorldQInv).multiply(_handWorldQ);
        _handAxisX.set(1, 0, 0).applyQuaternion(_handLocalQ);
        _handAxisY.set(0, 1, 0).applyQuaternion(_handLocalQ);
        _handAxisZ.set(0, 0, 1).applyQuaternion(_handLocalQ);
        const rScale = 0.90;
        radarPropGroup.scale.setScalar(rScale);
        radarPropGroup.rotation.set(
          -0.14 + THREE.MathUtils.clamp(pitch * 0.3, -0.2, 0.2) - (sprinting ? 0.1 : 0) + Math.sin(bobPhase) * 0.018 * moveFactor,
          0.28 - bobX * 0.7,
          -0.02,
        );
        // Offset by radarBody's local center (0.015, 0.015, -0.015) so the casing backplate rests flush on the palm!
        _propOffset.set(0.015 * rScale, 0.015 * rScale, -0.015 * rScale).applyEuler(radarPropGroup.rotation);
        radarPropGroup.position
          .copy(_propLocal)
          .addScaledVector(_handAxisY, 0.102)
          .addScaledVector(_handAxisZ, 0.046)
          .addScaledVector(_handAxisX, 0.014)
          .sub(_propOffset);
      }

      // Position thrown M24 hex bolt inside Billy's curled right fingertips during throw animation
      if (
        heldBolt.visible &&
        sanyaRigCtrl.getHandWorldPosition('right', _handWorld) &&
        sanyaRigCtrl.getHandWorldQuaternion('right', _handWorldQ)
      ) {
        _propLocal.copy(_handWorld);
        root.worldToLocal(_propLocal);
        _handLocalQ.copy(_rootWorldQInv).multiply(_handWorldQ);
        _handAxisY.set(0, 1, 0).applyQuaternion(_handLocalQ);
        _handAxisZ.set(0, 0, 1).applyQuaternion(_handLocalQ);
        heldBolt.position
          .copy(_propLocal)
          .addScaledVector(_handAxisY, 0.095)
          .addScaledVector(_handAxisZ, 0.036);
        heldBolt.rotation.set(Math.PI * 0.38, time * 1.4, -0.55);
      }
    } else {
      // Fallback procedural body + procedural hands before uploaded GLTF finishes streaming
      bodyCore.position.y = -crouchAmount * 0.56;
      bodyCore.position.z = 0.11 + crouchAmount * 0.08;
      torso.rotation.x = -crouchAmount * 0.24;

      const swing = Math.sin(bobPhase) * (sprinting ? 0.62 : 0.42) * moveFactor;
      leftLegRig.leg.rotation.x = swing + crouchAmount * 0.55;
      rightLegRig.leg.rotation.x = -swing + crouchAmount * 0.55;
      leftLegRig.knee.rotation.x = -Math.max(0, swing * 0.8) - crouchAmount * 0.95;
      rightLegRig.knee.rotation.x = -Math.max(0, -swing * 0.8) - crouchAmount * 0.95;
      leftArm.visible = false;

      rightHandRig.visible = flashlightDeploy > 0.02;
      rightHandRig.position.set(
        0.245 + bobX + flHideEase * 0.14 + throwDip * 0.075 - flLift * 0.075,
        -0.24 + breathY - bobY - (sprinting ? 0.035 : 0) - crouchAmount * 0.065 - flHideEase * 0.34 - throwDip * 0.09 - flRise * 0.22 + flLift * 0.08,
        -0.41 + crouchAmount * 0.04 + flHideEase * 0.16 - flLift * 0.05,
      );
      rightHandRig.rotation.set(
        (sprinting ? -0.2 : 0) - crouchAmount * 0.07 + Math.sin(bobPhase) * 0.028 * moveFactor - flHideEase * 0.92 - throwDip * 0.25 + flLift * 0.28 - flRise * 0.3,
        bobX * 1.25 - flHideEase * 0.42 - flLift * 0.24,
        -flHideEase * 0.38 + flLift * 0.26,
      );

      leftRadarRig.visible = radarDeploy > 0.02;
      leftRadarRig.position.set(
        -0.255 + bobX * 0.72 - radHideEase * 0.16 - throwDip * 0.04 + radLift * 0.11,
        -0.172 + breathY * 0.8 - bobY * 0.85 - (sprinting ? 0.05 : 0) - crouchAmount * 0.07 - radHideEase * 0.36 - throwDip * 0.05 - radRise * 0.24 + radLift * 0.095,
        -0.395 + crouchAmount * 0.04 + radHideEase * 0.18 + radLift * 0.05,
      );
      leftRadarRig.rotation.set(
        -0.16 - (sprinting ? 0.18 : 0) - crouchAmount * 0.06 + Math.sin(bobPhase) * 0.02 * moveFactor - radHideEase * 1.05 + radLift * 0.16 - radRise * 0.35,
        0.34 - bobX * 0.8 + radHideEase * 0.48 - radLift * 0.22,
        -0.04 + radHideEase * 0.34 - radLift * 0.1,
      );

      throwHandRig.visible = throwing;
      if (throwing) {
        let tx = 0.12;
        let ty = -0.34;
        let tz = -0.38;
        let rx = -0.2;
        let ry = 0;
        let rz = 0;
        if (throwProgress < 0.32) {
          const k = throwProgress / 0.32;
          const e = 1 - Math.pow(1 - k, 2);
          tx = THREE.MathUtils.lerp(0.22, 0.11, e);
          ty = THREE.MathUtils.lerp(-0.4, -0.09, e);
          tz = THREE.MathUtils.lerp(-0.3, -0.33, e);
          rx = THREE.MathUtils.lerp(-0.6, 0.46, e);
          ry = THREE.MathUtils.lerp(0.2, -0.18, e);
          rz = THREE.MathUtils.lerp(-0.2, -0.14, e);
          heldBolt.visible = true;
        } else if (throwProgress < 0.5) {
          const k = (throwProgress - 0.32) / 0.18;
          const e = k * k * (3 - 2 * k);
          tx = THREE.MathUtils.lerp(0.11, -0.02, e);
          ty = THREE.MathUtils.lerp(-0.09, -0.04, e);
          tz = THREE.MathUtils.lerp(-0.33, -0.58, e);
          rx = THREE.MathUtils.lerp(0.46, -0.78, e);
          ry = THREE.MathUtils.lerp(-0.18, 0.24, e);
          rz = THREE.MathUtils.lerp(-0.14, 0.28, e);
          heldBolt.visible = k < 0.38;
        } else {
          const k = (throwProgress - 0.5) / 0.5;
          const e = k * k * (3 - 2 * k);
          tx = THREE.MathUtils.lerp(-0.02, 0.18, e);
          ty = THREE.MathUtils.lerp(-0.04, -0.46, e);
          tz = THREE.MathUtils.lerp(-0.58, -0.3, e);
          rx = THREE.MathUtils.lerp(-0.78, -0.95, e);
          ry = THREE.MathUtils.lerp(0.24, 0.1, e);
          rz = THREE.MathUtils.lerp(0.28, 0.0, e);
          heldBolt.visible = false;
        }
        throwHandRig.position.set(tx, ty, tz);
        throwHandRig.rotation.set(rx, ry, rz);
        heldBolt.rotation.y = time * 1.4;
      }
    }

    // Legacy handheld CRT radar is permanently hidden (replaced by diegetic phone map)
    radarPropGroup.visible = false;
    leftRadarRig.visible = false;
    radarDangerLedMat.emissiveIntensity = 0;
    void radarFeed;
    void drawRadarScreen;

    // Smoothly raise/lower Sanya's horizontal widescreen phone CLOSE to the camera when [M] is toggled
    phoneRaise = THREE.MathUtils.damp(phoneRaise, phoneOpen ? 1 : 0, phoneOpen ? 13 : 12, safeDt);
    const phoneEase = phoneRaise * phoneRaise * (3 - 2 * phoneRaise);
    phoneGroup.visible = phoneRaise > 0.015;
    if (phoneGroup.visible) {
      const px = THREE.MathUtils.lerp(-0.08, 0.0, phoneEase) + bobX * (0.32 * (1 - phoneEase * 0.76));
      const py = THREE.MathUtils.lerp(-0.32, -0.022, phoneEase) + breathY * 0.36 - bobY * 0.32;
      const pz = THREE.MathUtils.lerp(-0.30, -0.195, phoneEase);
      phoneGroup.position.set(px, py, pz);
      phoneGroup.rotation.set(
        THREE.MathUtils.lerp(0.48, 0.02, phoneEase) + Math.sin(bobPhase) * 0.004 * moveFactor,
        THREE.MathUtils.lerp(0.16, 0.0, phoneEase) - bobX * 0.22,
        THREE.MathUtils.lerp(-0.06, 0.0, phoneEase),
      );
      if (phoneState) {
        const phoneInterval = isTouchSanya ? 0.14 : 0.09;
        const secInt = Math.floor(phoneState.elapsedSeconds);
        const batInt = Math.round(phoneState.battery);
        const flashVal = phoneState.downloadFlash ?? 0;
        const moved =
          !(Math.abs(phoneState.playerX - lastPhoneX) < 0.06 &&
            Math.abs(phoneState.playerZ - lastPhoneZ) < 0.06 &&
            Math.abs(phoneState.playerYaw - lastPhoneYaw) < 0.025);
        const metaChanged =
          Boolean(phoneState.mapDownloaded) !== lastPhoneDownloaded ||
          secInt !== lastPhoneSec ||
          batInt !== lastPhoneBat ||
          phoneState.zoneName !== lastPhoneZone ||
          Math.abs(flashVal - lastPhoneFlash) > 0.01;
        const pulseDue = time - lastPhoneDrawTime >= 0.26;
        if (
          lastPhoneDrawTime < 0 ||
          time < lastPhoneDrawTime ||
          metaChanged ||
          ((moved || pulseDue) && time - lastPhoneDrawTime >= phoneInterval)
        ) {
          lastPhoneDrawTime = time;
          lastPhoneDownloaded = Boolean(phoneState.mapDownloaded);
          lastPhoneX = phoneState.playerX;
          lastPhoneZ = phoneState.playerZ;
          lastPhoneYaw = phoneState.playerYaw;
          lastPhoneSec = secInt;
          lastPhoneBat = batInt;
          lastPhoneZone = phoneState.zoneName;
          lastPhoneFlash = flashVal;
          drawPhoneScreen(phoneCtx, phoneCanvas.width, phoneCanvas.height, time, phoneState);
          phoneTex.needsUpdate = true;
        }
      }
      phoneLedMat.emissive.setHex(phoneState?.mapDownloaded ? 0x65e8a4 : 0xf08a72);
      phoneLedMat.emissiveIntensity = phoneState?.mapDownloaded ? 1.5 : 1.0;
    }

    lensMat.emissiveIntensity = flashlightOn ? 3.8 : 0.0;
    lensMat.color.setHex(flashlightOn ? 0xfff4d9 : 0x22262a);
  };

  const applySanyaModel = (
    rawScene: THREE.Group,
    renderer: THREE.WebGLRenderer,
    _isSoftwareGl: boolean,
    isTouchHardware = false,
  ) => {
    isTouchSanya = isTouchHardware;
    if (isTouchHardware) {
      radarTex.generateMipmaps = false;
      radarTex.minFilter = THREE.LinearFilter;
      radarTex.needsUpdate = true;
    }
    if (loadedSanyaScene) {
      sanyaAnchor.clear();
      disposeObjectSubtree(loadedSanyaScene);
      loadedSanyaScene = null;
      sanyaRigCtrl = null;
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy() || 1;
    const anisotropy = isTouchHardware ? Math.min(4, maxAniso) : Math.min(8, maxAniso);

    // Normalize materials so photo-scanned denim overalls/skin react naturally to factory lighting
    const replacedMats = new Set<THREE.Material>();
    const keptTexs = new Set<THREE.Texture>();
    rawScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false; // Prevent shoulder self-shadowing camera-attached flashlight
      mesh.receiveShadow = !isTouchHardware;
      mesh.frustumCulled = false; // Keep skinned body visible when looking straight down

      const origMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const upgraded = origMats.map((m) => {
        const std = m as THREE.MeshStandardMaterial;
        const baseMap = std?.map ?? null;
        if (baseMap) {
          baseMap.colorSpace = THREE.SRGBColorSpace;
          baseMap.anisotropy = anisotropy;
          baseMap.needsUpdate = true;
          keptTexs.add(baseMap);
        }
        if (m) replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          map: baseMap,
          color: baseMap ? 0xc8c8c8 : 0x2d445d,
          roughness: 0.88,
          metalness: 0.04,
          envMapIntensity: 0.65,
          side: THREE.FrontSide,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
    });
    replacedMats.forEach((m) => {
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture && !keptTexs.has(value)) {
          value.dispose();
        }
      }
      m.dispose();
    });

    // Measure exact bind-pose bounds before rotating/scaling so proportions stay 100% intact
    rawScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rawScene);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const { scale, groundOffsetY } = computeSanyaPlacement(box.min.y, box.max.y);

    // Rotate PI around Y because Billy natively faces +Z while player camera faces -Z
    const facingWrapper = new THREE.Group();
    facingWrapper.rotation.y = Math.PI;
    rawScene.scale.setScalar(scale);
    rawScene.position.set(-center.x * scale, groundOffsetY, -center.z * scale);
    facingWrapper.add(rawScene);
    sanyaAnchor.add(facingWrapper);

    sanyaRigCtrl = createSanyaRigController(rawScene);
    const mappedCount = Object.keys(sanyaRigCtrl.bones).length;
    if (mappedCount < 10) {
      console.warn('[PlayerBody] Unexpectedly few Mixamo bones mapped:', mappedCount, Object.keys(sanyaRigCtrl.bones));
    }
    loadedSanyaScene = rawScene;

    // Apply initial relaxed FP pose with real arms holding props immediately
    sanyaRigCtrl.applyPose(
      computeSanyaPose({
        time: 0,
        moveSpeed: 0,
        crouchAmount: 0,
        sprinting: false,
        bobPhase: 0,
        hideHead: true,
        firstPersonArms: true,
      }),
      {
        rightWristRoot: new THREE.Vector3(0.24, 1.50, -0.26),
        leftWristRoot: new THREE.Vector3(-0.185, 1.49, -0.24),
      },
    );

    // Full replacement: hide ALL old procedural body, sleeves, wrists, palms & fingers!
    handGrip.visible = false;
    bodyCore.visible = false;
    handGroup.visible = false;

    // Reparent ONLY equipment props onto Billy's 1:1 world-space prop mount
    sanyaPropsGroup.add(flGroup);
    sanyaPropsGroup.add(radarPropGroup);
    sanyaPropsGroup.add(heldBolt);
    heldBolt.visible = false;

    sanyaAnchor.visible = true;
    sanyaPropsGroup.visible = true;
  };

  return {
    root,
    handGroup,
    fuelCanGroup,
    phoneGroup,
    update,
    applySanyaModel,
    applyFuelCanModel,
    hidePhoneImmediate,
    hasLoadedModel: () => loadedSanyaScene !== null,
    dispose: () => {
      if (loadedFuelCan) {
        disposeObjectSubtree(loadedFuelCan);
        loadedFuelCan = null;
      }
      if (loadedSanyaScene) {
        disposeObjectSubtree(loadedSanyaScene);
        loadedSanyaScene = null;
        sanyaRigCtrl = null;
      }
      boltAssets.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
