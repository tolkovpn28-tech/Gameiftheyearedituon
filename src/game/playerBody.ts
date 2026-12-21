import * as THREE from 'three';
import { createCharacterTextures } from './textures';

export interface PlayerBodyRig {
  /** World-space lower body (torso, belt, legs, laced boots, swinging left arm) synced to player position/yaw. */
  root: THREE.Group;
  /** Camera-space right forearm, glove & detailed Soviet aluminum flashlight aligned to view pitch. */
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
  ) => void;
  dispose: () => void;
}

/**
 * Visible first-person body for Саня (Soviet night-shift worker):
 * - Looking down reveals blue-grey canvas jacket torso, reflective chest stripes, leather belt
 *   with brass buckle, dark work trousers, articulated knees & laced steel-toe boots walking in sync!
 * - Right hand holds a high-detail Soviet aluminum flashlight anchored to camera view with recoil/bob.
 * - No head/neck meshes near camera near-plane so view is never occluded when looking straight ahead.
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
  textures.push(charTex.jacketMap, charTex.jacketBump, charTex.skinMap, charTex.fleshMap);

  const jacketMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      bumpMap: charTex.jacketBump,
      bumpScale: 0.036,
      color: 0x3f5b70,
      roughness: 0.88,
      metalness: 0.08,
    }),
  );
  const pantsMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      bumpMap: charTex.jacketBump,
      bumpScale: 0.03,
      color: 0x262d34,
      roughness: 0.92,
      metalness: 0.06,
    }),
  );
  const reflectorMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d4be,
      emissive: new THREE.Color(0x28291d),
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.52,
    }),
  );
  const leatherMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1411, roughness: 0.58, metalness: 0.2 }),
  );
  const gloveMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.78, metalness: 0.1 }),
  );
  const bootMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x141315, roughness: 0.72, metalness: 0.18 }),
  );
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xc2983f, roughness: 0.32, metalness: 0.88 }),
  );
  const alumMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x767f85, roughness: 0.28, metalness: 0.92 }),
  );
  const rubberMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x181a1c, roughness: 0.9, metalness: 0.08 }),
  );
  const buttonRedMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xb62b22, roughness: 0.45, metalness: 0.2 }),
  );
  const lensMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5de,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 4.5,
      roughness: 0.1,
      metalness: 0.05,
    }),
  );

  // Offset slightly behind camera eye so camera sits naturally in front of neck/shoulders
  const bodyCore = new THREE.Group();
  bodyCore.position.set(0, 0, 0.11);
  root.add(bodyCore);

  // --- TORSO (starts below collarbone so nothing clips the camera when looking forward!) ---
  const torso = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(0.185, 0.175, 0.52, 22)),
    jacketMat,
  );
  torso.position.set(0, 1.18, 0);
  torso.scale.set(1.18, 1.0, 0.78);
  bodyCore.add(torso);

  // Reflective chest safety stripe + vertical straps
  const chestStripe = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(0.19, 0.015, 8, 24)),
    reflectorMat,
  );
  chestStripe.rotation.x = Math.PI / 2;
  chestStripe.position.set(0, 1.16, 0);
  chestStripe.scale.set(1.18, 0.78, 1);
  bodyCore.add(chestStripe);

  // Jacket zipper placket running down center front (-Z is forward in engine!)
  const placket = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.5, 0.025)), leatherMat);
  placket.position.set(0, 1.18, -0.145);
  bodyCore.add(placket);

  // Waist belt & brass buckle visible right when looking down
  const belt = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.182, 0.024, 10, 26)), leatherMat);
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
  const lUpper = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.068, 0.24, 8, 14)), jacketMat);
  lUpper.position.set(0, -0.18, -0.02);
  leftArm.add(lUpper);
  const lFore = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.056, 0.24, 8, 14)), jacketMat);
  lFore.position.set(0.02, -0.4, -0.1);
  lFore.rotation.x = 0.65;
  leftArm.add(lFore);
  const lStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.062, 0.01, 8, 18)), reflectorMat);
  lStripe.rotation.x = Math.PI / 2 + 0.65;
  lStripe.position.set(0.02, -0.45, -0.14);
  leftArm.add(lStripe);
  const lGlove = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.054, 12, 10)), gloveMat);
  lGlove.position.set(0.03, -0.51, -0.22);
  lGlove.scale.set(0.88, 0.9, 1.15);
  leftArm.add(lGlove);
  bodyCore.add(leftArm);

  // --- ARTICULATED LEGS & LACED BOOTS (pointing forward along -Z) ---
  const makeLeg = (side: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.135, 0.9, 0);

    const thigh = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.088, 0.3, 10, 16)), pantsMat);
    thigh.position.set(0, -0.21, 0);
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    const kPad = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082, 12, 10)), leatherMat);
    kPad.position.set(0, 0, -0.04);
    kPad.scale.set(0.92, 0.88, 0.62);
    knee.add(kPad);

    const shin = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.072, 0.31, 10, 16)), pantsMat);
    shin.position.set(0, -0.22, 0);
    knee.add(shin);

    // Boot facing -Z (forward)
    const vamp = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.07, 0.15, 8, 14)), bootMat);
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

  // --- CAMERA-ATTACHED RIGHT HAND + DETAILED SOVIET FLASHLIGHT ---
  const rightHandRig = new THREE.Group();
  rightHandRig.position.set(0.27, -0.26, -0.42);
  handGroup.add(rightHandRig);

  // Forearm sleeve coming from bottom-right corner
  const rSleeve = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.056, 0.28, 10, 16)), jacketMat);
  rSleeve.rotation.x = Math.PI / 2 - 0.18;
  rSleeve.rotation.z = 0.22;
  rSleeve.position.set(0.06, -0.08, 0.22);
  rightHandRig.add(rSleeve);

  const rCuffStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.059, 0.011, 8, 18)), reflectorMat);
  rCuffStripe.position.set(0.025, -0.04, 0.11);
  rCuffStripe.rotation.x = -0.18;
  rCuffStripe.rotation.y = 0.22;
  rightHandRig.add(rCuffStripe);

  // Gloved hand gripping flashlight cylinder
  const palm = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.054, 14, 12)), gloveMat);
  palm.position.set(-0.01, -0.01, 0.02);
  palm.scale.set(0.92, 0.9, 1.15);
  rightHandRig.add(palm);
  for (let f = -1.5; f <= 1.5; f++) {
    const finger = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.012, 0.046, 6, 8)), gloveMat);
    finger.rotation.z = Math.PI / 2;
    finger.position.set(-0.042, 0.02 - Math.abs(f) * 0.004, f * 0.019 + 0.005);
    rightHandRig.add(finger);
  }

  // Heavy Soviet aluminum flashlight body (barrel, knurled grip rings, flared reflector head, glass lens)
  const flGroup = new THREE.Group();
  flGroup.position.set(-0.01, 0.015, -0.03);
  flGroup.rotation.x = 0.03;
  flGroup.rotation.y = 0.06;
  const barrel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.22, 18)), rubberMat);
  barrel.rotation.x = Math.PI / 2;
  flGroup.add(barrel);
  for (let g = 0; g < 4; g++) {
    const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.004, 6, 18)), alumMat);
    ring.position.set(0, 0, -0.03 + g * 0.036);
    flGroup.add(ring);
  }
  const headFlare = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.029, 0.075, 20)), alumMat);
  headFlare.rotation.x = Math.PI / 2;
  headFlare.position.set(0, 0, -0.14);
  flGroup.add(headFlare);
  const bezel = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.044, 0.006, 8, 22)), rubberMat);
  bezel.position.set(0, 0, -0.176);
  flGroup.add(bezel);
  const lens = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.04, 20)), lensMat);
  lens.rotation.y = Math.PI;
  lens.position.set(0, 0, -0.174);
  flGroup.add(lens);
  const thumbBtn = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.018, 0.012, 0.032)), buttonRedMat);
  thumbBtn.position.set(0, 0.028, -0.05);
  flGroup.add(thumbBtn);
  rightHandRig.add(flGroup);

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

    leftArm.rotation.x = -swing * 0.55 - (sprinting ? 0.3 : 0);

    // Subtle hand sway, sprint dip & breathing on the held flashlight
    const breathY = Math.sin(time * 2.4) * 0.006;
    const bobX = Math.cos(bobPhase * 0.5) * (sprinting ? 0.022 : 0.009) * moveFactor;
    const bobY = Math.abs(Math.sin(bobPhase)) * (sprinting ? 0.024 : 0.01) * moveFactor;
    rightHandRig.position.set(
      0.26 + bobX,
      -0.255 + breathY - bobY - (sprinting ? 0.035 : 0),
      -0.41,
    );
    rightHandRig.rotation.set(
      (sprinting ? -0.22 : 0) + Math.sin(bobPhase) * 0.03 * moveFactor,
      bobX * 1.4,
      0,
    );

    lensMat.emissiveIntensity = flashlightOn ? 4.5 : 0.0;
    lensMat.color.setHex(flashlightOn ? 0xfff5de : 0x26292c);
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
