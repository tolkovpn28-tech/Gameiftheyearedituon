import * as THREE from 'three';
import { createCharacterTextures } from './textures';

import type { RadarBlip } from './types';

export interface PlayerRadarFeed {
  blips: RadarBlip[];
  sweepAngle: number;
  danger: number;
  denisDist: number;
  powerRestored: boolean;
}

export interface PlayerBodyRig {
  /** World-space lower body (torso, belt, legs, laced boots, swinging left arm) synced to player position/yaw. */
  root: THREE.Group;
  /** Camera-space right forearm (flashlight) + left forearm (live Soviet CRT radar «МД-13»). */
  handGroup: THREE.Group;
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
  ) => void;
  dispose: () => void;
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

  const charTex = createCharacterTextures(4);
  textures.push(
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
      emissive: new THREE.Color(0x1b1c12),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.48,
      envMapIntensity: 1.35,
    }),
  );
  const leatherMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      color: 0x241913,
      roughness: 0.56,
      metalness: 0.14,
      envMapIntensity: 1.1,
    }),
  );
  const gloveLeatherMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: charTex.jacketRough,
      color: 0x332722,
      roughness: 0.82,
      metalness: 0.1,
      envMapIntensity: 1.05,
    }),
  );
  const skinMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.skinMap,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: charTex.skinRough,
      color: 0xc29e8a,
      roughness: 1.0,
      metalness: 0.03,
      envMapIntensity: 0.9,
    }),
  );
  const nailMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xcab4a6,
      roughness: 0.36,
      metalness: 0.06,
      envMapIntensity: 1.2,
    }),
  );
  const bootMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: 0x1a1718,
      roughness: 0.62,
      metalness: 0.18,
      envMapIntensity: 1.1,
    }),
  );
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xc29842,
      roughness: 0.26,
      metalness: 0.92,
      envMapIntensity: 1.65,
    }),
  );
  const watchDialMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6cfb8,
      emissive: new THREE.Color(0x283822),
      emissiveIntensity: 0.34,
      roughness: 0.18,
      metalness: 0.42,
      envMapIntensity: 1.5,
    }),
  );
  const gunmetalMat = tMat(
    new THREE.MeshStandardMaterial({
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x4c565e,
      roughness: 0.3,
      metalness: 0.92,
      envMapIntensity: 1.55,
    }),
  );
  const chromeMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd4da,
      roughness: 0.12,
      metalness: 0.98,
      envMapIntensity: 1.85,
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
      roughness: 0.38,
      metalness: 0.18,
      envMapIntensity: 1.2,
    }),
  );
  const lensMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff4d9,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 3.8,
      roughness: 0.12,
      metalness: 0.05,
    }),
  );

  // Offset slightly behind camera eye so camera sits naturally in front of neck/shoulders
  const bodyCore = new THREE.Group();
  bodyCore.position.set(0, 0, 0.11);
  root.add(bodyCore);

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

  const lanyardLoop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.0035, 6, 14)), rubberMat);
  lanyardLoop.position.set(0.016, -0.016, 0.145);
  lanyardLoop.rotation.set(0.9, 0.4, 0);
  flGroup.add(lanyardLoop);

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
  const reflectorDish = new THREE.Mesh(
    tGeo(new THREE.ConeGeometry(0.039, 0.036, 20, 1, true)),
    chromeMat,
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
  radarCanvas.width = 256;
  radarCanvas.height = 256;
  const radarCtx = radarCanvas.getContext('2d')!;
  const radarTex = new THREE.CanvasTexture(radarCanvas);
  radarTex.colorSpace = THREE.SRGBColorSpace;
  radarTex.anisotropy = 4;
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

  // Heavy Soviet industrial steel radar body («МД-13»)
  const radarBody = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.145, 0.168, 0.044)), radarCaseMat);
  radarBody.position.set(0.015, 0.015, -0.015);
  leftRadarRig.add(radarBody);

  // Rubber side bumper guards
  for (const bx of [-0.058, 0.088]) {
    const bumper = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.172, 0.052)), rubberMat);
    bumper.position.set(bx, 0.015, -0.015);
    leftRadarRig.add(bumper);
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
  leftRadarRig.add(bezelTop, bezelBot, bezelL, bezelR);

  // Corner brass bolts on front housing
  for (const [cx, cy] of [[-0.048, 0.088], [0.078, 0.088], [-0.048, -0.058], [0.078, -0.058]] as const) {
    const bolt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 6)), brassMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(cx, cy, 0.009);
    leftRadarRig.add(bolt);
  }

  // Live CRT phosphor screen plane
  const radarScreen = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.108, 0.108)), radarScreenMat);
  radarScreen.position.set(0.015, 0.016, 0.01);
  leftRadarRig.add(radarScreen);

  // Top telescopic antenna stub + amber/red threat LED + rotary gain dial
  const antennaBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.02, 10)), gunmetalMat);
  antennaBase.position.set(-0.03, 0.105, -0.02);
  const antennaRod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0028, 0.0042, 0.13, 8)), chromeMat);
  antennaRod.position.set(-0.03, 0.175, -0.02);
  const antennaTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 8, 8)), rubberMat);
  antennaTip.position.set(-0.03, 0.24, -0.02);
  leftRadarRig.add(antennaBase, antennaRod, antennaTip);

  const pwrLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 8, 8)), radarLedMat);
  pwrLed.position.set(0.055, 0.082, 0.024);
  const threatLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0068, 8, 8)), radarDangerLedMat);
  threatLed.position.set(0.032, 0.082, 0.024);
  const knob = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 12)), gunmetalMat);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.098, 0.05, -0.01);
  leftRadarRig.add(pwrLed, threatLed, knob);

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

  let lastRadarDrawTime = -1;
  const drawRadarScreen = (time: number, feed?: PlayerRadarFeed) => {
    const ctx = radarCtx;
    const danger = feed?.danger ?? 0;
    const sweep = feed?.sweepAngle ?? (time * 2.5) % (Math.PI * 2);
    const denisDist = feed?.denisDist ?? 99;
    const powerOn = feed?.powerRestored ?? false;

    // Deep CRT phosphor dark green background
    ctx.fillStyle = '#03120b';
    ctx.fillRect(0, 0, 256, 256);
    const bgGrad = ctx.createRadialGradient(128, 128, 14, 128, 128, 126);
    bgGrad.addColorStop(0, powerOn ? 'rgba(32, 118, 72, 0.26)' : 'rgba(22, 92, 54, 0.24)');
    bgGrad.addColorStop(0.75, 'rgba(5, 32, 18, 0.45)');
    bgGrad.addColorStop(1, 'rgba(1, 6, 4, 0.96)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle concentric range rings & crosshair
    const cx = 128;
    const cy = 128;
    ctx.strokeStyle = 'rgba(84, 228, 142, 0.28)';
    ctx.lineWidth = 1.5;
    for (const r of [36, 72, 108]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, 18); ctx.lineTo(cx, 238);
    ctx.moveTo(18, cy); ctx.lineTo(238, cy);
    ctx.stroke();

    // Sweeping phosphor cone wedge
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweep - Math.PI * 0.5);
    const wedge = ctx.createLinearGradient(0, -108, -68, -40);
    wedge.addColorStop(0, danger > 0.5 ? 'rgba(255, 112, 82, 0.44)' : 'rgba(116, 255, 166, 0.42)');
    wedge.addColorStop(1, 'rgba(40, 200, 110, 0)');
    ctx.fillStyle = wedge;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 108, -0.78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = danger > 0.5 ? 'rgba(255, 148, 120, 0.92)' : 'rgba(150, 255, 188, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(108, 0); ctx.stroke();
    ctx.restore();

    // Live target blips relative to player heading
    const blips = feed?.blips ?? [];
    for (const b of blips) {
      const bx = cx + b.relX * 102;
      const by = cy + b.relZ * 102;
      if (b.kind === 'denis') {
        const pulse = 0.65 + 0.35 * Math.sin(time * 12);
        ctx.fillStyle = `rgba(255, 62, 42, ${0.42 * pulse})`;
        ctx.beginPath(); ctx.arc(bx, by, 14 + pulse * 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff3f2b';
        ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe5db';
        ctx.beginPath(); ctx.arc(bx, by, 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (b.kind === 'fuse') {
        ctx.fillStyle = '#ffbe4a';
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      } else if (b.kind === 'trap_part' || b.kind === 'press_console' || b.kind === 'kill_zone') {
        ctx.fillStyle = '#4cf0ff';
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-4.8, -4.8, 9.6, 9.6);
        ctx.restore();
      } else if (
        b.kind === 'puzzle_valve' ||
        b.kind === 'puzzle_gear' ||
        b.kind === 'puzzle_mech' ||
        b.kind === 'relay' ||
        b.kind === 'code_plaque'
      ) {
        ctx.fillStyle = b.kind === 'puzzle_gear' ? '#f2cb79' : b.kind === 'relay' ? '#d98a4a' : '#c49650';
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      } else if (b.kind === 'descent') {
        const pulse = 0.65 + 0.35 * Math.sin(time * 8);
        ctx.fillStyle = `rgba(255, 62, 46, ${0.42 * pulse})`;
        ctx.beginPath(); ctx.arc(bx, by, 11 + pulse * 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4a38';
        ctx.beginPath(); ctx.arc(bx, by, 5.8, 0, Math.PI * 2); ctx.fill();
      } else if (b.kind === 'exit' || b.kind === 'breaker') {
        ctx.fillStyle = '#7dffb3';
        ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(120, 212, 232, 0.85)';
        ctx.beginPath(); ctx.arc(bx, by, 3.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Player heading triangle at center
    ctx.fillStyle = '#e5ffef';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx - 5.5, cy + 6);
    ctx.lineTo(cx + 5.5, cy + 6);
    ctx.closePath();
    ctx.fill();

    // EMI static interference bars when Denis stalks close!
    if (danger > 0.35) {
      const nBars = Math.floor(danger * 7);
      for (let i = 0; i < nBars; i++) {
        const sy = Math.random() * 256;
        ctx.fillStyle = `rgba(255, 110, 82, ${0.14 + Math.random() * 0.22})`;
        ctx.fillRect(0, sy, 256, 2 + Math.random() * 5);
      }
    }

    // Subtle CRT scanlines + Soviet «МД-13» & distance readout
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1.5);

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = danger > 0.5 ? '#ff7c63' : '#8ef5b4';
    ctx.textAlign = 'left';
    ctx.fillText('МД-13', 14, 28);
    ctx.textAlign = 'right';
    ctx.fillText(denisDist < 42 ? `${Math.round(denisDist)}м` : '---', 242, 28);
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = 'rgba(130, 232, 168, 0.72)';
    ctx.fillText(powerOn ? 'ВЫХОД' : 'ПОИСК', 14, 240);

    radarTex.needsUpdate = true;
  };
  drawRadarScreen(0);

  const update = (
    time: number,
    playerX: number,
    playerZ: number,
    yaw: number,
    _pitch: number,
    moveSpeed: number,
    crouchAmount: number,
    sprinting: boolean,
    flashlightOn: boolean,
    visible: boolean,
    bobPhase: number,
    radarFeed?: PlayerRadarFeed,
  ) => {
    root.visible = visible;
    handGroup.visible = visible;
    if (!visible) return;

    root.position.set(playerX, 0, playerZ);
    root.rotation.y = yaw;

    // Lower torso & bend knees smoothly when crouching
    bodyCore.position.y = -crouchAmount * 0.56;
    bodyCore.position.z = 0.11 + crouchAmount * 0.08;
    torso.rotation.x = -crouchAmount * 0.24;

    const moveFactor = Math.min(1, moveSpeed / 5.2);
    const swing = Math.sin(bobPhase) * (sprinting ? 0.62 : 0.42) * moveFactor;

    leftLegRig.leg.rotation.x = swing + crouchAmount * 0.55;
    rightLegRig.leg.rotation.x = -swing + crouchAmount * 0.55;
    leftLegRig.knee.rotation.x = -Math.max(0, swing * 0.8) - crouchAmount * 0.95;
    rightLegRig.knee.rotation.x = -Math.max(0, -swing * 0.8) - crouchAmount * 0.95;

    // Keep lower-body left arm tucked out of frame since left hand now raises the CRT radar
    leftArm.visible = false;

    // Natural subtle breathing, sprint dip & horizontal sway
    const breathY = Math.sin(time * 2.2) * 0.0055;
    const bobX = Math.cos(bobPhase * 0.5) * (sprinting ? 0.02 : 0.008) * moveFactor;
    const bobY = Math.abs(Math.sin(bobPhase)) * (sprinting ? 0.022 : 0.009) * moveFactor;
    rightHandRig.position.set(
      0.245 + bobX,
      -0.24 + breathY - bobY - (sprinting ? 0.035 : 0),
      -0.41,
    );
    rightHandRig.rotation.set(
      (sprinting ? -0.2 : 0) + Math.sin(bobPhase) * 0.028 * moveFactor,
      bobX * 1.25,
      0,
    );

    // Subtle opposite sway for left-hand Soviet motion radar
    leftRadarRig.position.set(
      -0.275 + bobX * 0.72,
      -0.252 + breathY * 0.8 - bobY * 0.85 - (sprinting ? 0.055 : 0),
      -0.43,
    );
    leftRadarRig.rotation.set(
      -0.26 - (sprinting ? 0.22 : 0) + Math.sin(bobPhase) * 0.02 * moveFactor,
      0.42 - bobX * 0.8,
      -0.08,
    );

    // Redraw CRT radar canvas at ~18 Hz (sharp motion, zero CPU drag!)
    if (time - lastRadarDrawTime >= 0.055) {
      lastRadarDrawTime = time;
      drawRadarScreen(time, radarFeed);
    }
    const danger = radarFeed?.danger ?? 0;
    const alertPulse = danger > 0.2 ? (Math.sin(time * (8 + danger * 18)) > 0 ? 1 : 0.15) : 0;
    radarDangerLedMat.emissiveIntensity = alertPulse * (1.2 + danger * 3.0);

    lensMat.emissiveIntensity = flashlightOn ? 3.8 : 0.0;
    lensMat.color.setHex(flashlightOn ? 0xfff4d9 : 0x22262a);
  };

  return {
    root,
    handGroup,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
