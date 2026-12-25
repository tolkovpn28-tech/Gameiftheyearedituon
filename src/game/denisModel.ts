import * as THREE from 'three';
import { createCharacterTextures } from './textures';

export interface DenisRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  visorMat: THREE.MeshStandardMaterial;
  visorLight: THREE.SpotLight;
  visorGlow: THREE.PointLight;
  beamCone: THREE.Mesh;
  beamMat: THREE.ShaderMaterial;
  setTransform: (amount: number) => void; // 0 = stalker Денчик, 1 = hulking ~2.34m mutated foreman
  setDefeated: (dead: boolean) => void;
  updateAnimation: (
    time: number,
    speed: number,
    chasing: boolean,
    enraged: boolean,
    lunge: number,
    scareTime?: number,
    stalking?: boolean,
    chaseMode?: 'drop' | 'crawl_run' | 'swipe' | 'door_slam',
  ) => void;
  dispose: () => void;
}

/**
 * Helper: deform a high-segment sphere/lathe into sculpted organic anatomy
 * using deterministic sinusoidal sculpting + smooth recomputed vertex normals.
 */
function sculptGeometry(
  geo: THREE.BufferGeometry,
  deform: (x: number, y: number, z: number, out: THREE.Vector3) => void,
): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    deform(v.x, v.y, v.z, v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-poly sculpted Soviet industrial horror character rig (~36k–48k triangles).
 * - Form 0 (Денчик): hulking night intruder in a dirty quilted canvas work jacket,
 *   reflective hazard stripes, leather harness, utility belt with pliers/keys/pouch,
 *   articulated 5-finger hands, laced steel-toe boots, cracked yellow Soviet hard hat,
 *   anatomically sculpted face (cheekbones, brow ridge, nose bridge, nostrils, sunken eye
 *   sockets, stitched wide grin, individual crooked teeth, layered wet hair strands) and
 *   a detailed Soviet Gas Wrench №3.
 * - Form 1 (МОНСТР ДЕНИС): ~3.2m bio-industrial nightmare with bursting 6-pair ribcage,
 *   pulsing molten reactor heart with cooling rings & braided conduit tendrils, curved
 *   dorsal osteoderm spines, twisted skull horns, hinged gaping jaw with 14 fangs,
 *   organic vein growths wrapping musculature, shoulder bone pauldrons & curved scythe claws.
 */
export function createDenisModel(contactShadowTex: THREE.CanvasTexture): DenisRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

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

  let transformAmt = 0;
  let isDefeated = false;

  // --- PBR MATERIALS (real Sobel normal & roughness maps across cloth, skin, flesh & metal!) ---
  const jacketMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: charTex.jacketRough,
      color: 0x5c554f,
      roughness: 1.0,
      metalness: 0.08,
    }),
  );
  const jacketTrimMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      color: 0x2c2724,
      roughness: 0.82,
      metalness: 0.16,
    }),
  );
  const shirtMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      color: 0x3e3a34,
      roughness: 0.94,
      metalness: 0.05,
    }),
  );
  const pantsMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: charTex.jacketRough,
      color: 0x282e35,
      roughness: 1.0,
      metalness: 0.06,
    }),
  );
  const reflectorMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xa89f6d,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: charTex.jacketRough,
      emissive: new THREE.Color(0x26200b),
      emissiveIntensity: 0.24,
      roughness: 0.42,
      metalness: 0.56,
    }),
  );
  const helmetMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.helmetMap,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      color: 0xd2a832,
      roughness: 0.42,
      metalness: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  const leatherMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1612,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.52,
      metalness: 0.22,
    }),
  );
  const bootRubberMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x121113,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  const skinMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.skinMap,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: charTex.skinRough,
      color: 0xcbb2a5,
      roughness: 1.0,
      metalness: 0.04,
    }),
  );
  const eyeBallMat = tMat(
    new THREE.MeshPhysicalMaterial({
      map: charTex.eyeMap,
      color: 0xffffff,
      emissive: new THREE.Color(0x4a1208),
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const gumMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b2025,
      map: charTex.fleshMap,
      normalMap: charTex.fleshNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: charTex.fleshRough,
      roughness: 0.34,
      metalness: 0.12,
    }),
  );
  const salivaMat = tMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xebe1d5,
      transparent: true,
      opacity: 0.62,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1.0,
    }),
  );
  const fleshMat = tMat(
    new THREE.MeshPhysicalMaterial({
      map: charTex.fleshMap,
      normalMap: charTex.fleshNormal,
      normalScale: new THREE.Vector2(2.1, 2.1),
      roughnessMap: charTex.fleshRough,
      emissive: new THREE.Color(0x6e140b),
      emissiveIntensity: 0.78,
      roughness: 1.0,
      metalness: 0.22,
      clearcoat: 0.68,
      clearcoatRoughness: 0.16,
    }),
  );
  const scarMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1210,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: charTex.skinRough,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );
  const stitchMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x161210,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: charTex.jacketRough,
      roughness: 0.92,
    }),
  );
  const hairMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1412,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: charTex.jacketRough,
      roughness: 0.82,
      metalness: 0.12,
    }),
  );
  const boneMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xcabca0,
      map: charTex.skinMap,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: charTex.skinRough,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const steelMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x778087,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: charTex.jacketRough,
      roughness: 0.34,
      metalness: 0.9,
    }),
  );
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xb68d3c,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: charTex.jacketRough,
      roughness: 0.38,
      metalness: 0.86,
    }),
  );
  const wrenchRedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x86231b,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      bumpMap: charTex.jacketBump,
      bumpScale: 0.018,
      roughnessMap: charTex.jacketRough,
      roughness: 0.56,
      metalness: 0.58,
    }),
  );
  const spikeMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2a22,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: charTex.jacketRough,
      roughness: 0.76,
      metalness: 0.76,
    }),
  );
  const coreMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b1d0c,
      emissive: new THREE.Color(0xc9310c),
      emissiveIntensity: 1.65,
      roughness: 0.36,
      metalness: 0.12,
    }),
  );
  const veinMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c1d1c,
      map: charTex.fleshMap,
      normalMap: charTex.fleshNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: charTex.fleshRough,
      emissive: new THREE.Color(0x3a0705),
      emissiveIntensity: 0.55,
      roughness: 0.44,
      metalness: 0.08,
    }),
  );
  const mutantMuscleMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a4b49,
      map: charTex.fleshMap,
      normalMap: charTex.fleshNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: charTex.fleshRough,
      roughness: 0.48,
      metalness: 0.04,
    }),
  );
  const rustRebarMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c301e,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: charTex.jacketRough,
      roughness: 0.86,
      metalness: 0.68,
    }),
  );
  const socketMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x070506,
      normalMap: charTex.skinNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.96,
    }),
  );
  const visorMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffa45c,
      emissive: new THREE.Color(0xff4a18),
      emissiveIntensity: 3.4,
      roughness: 0.08,
    }),
  );
  const apronMat = tMat(
    new THREE.MeshStandardMaterial({
      map: charTex.jacketMap,
      bumpMap: charTex.jacketBump,
      bumpScale: 0.04,
      color: 0x1b1714,
      roughness: 0.62,
      metalness: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  const goggleGlassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2429,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.14,
      metalness: 0.78,
    }),
  );

  // Soft radial contact shadow decal beneath boots
  const shadowPlane = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(2.35, 2.35)),
    tMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.88,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // --- SHARED HIGH-POLY SCULPTED GEOMETRIES ---
  const thighGeo = tGeo(
    sculptGeometry(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, -0.44),
      new THREE.Vector2(0.086, -0.42),
      new THREE.Vector2(0.098, -0.26),
      new THREE.Vector2(0.118, -0.08),
      new THREE.Vector2(0.128, 0.04),
      new THREE.Vector2(0.11, 0.08),
      new THREE.Vector2(0.0, 0.09),
    ], 24), (x, y, z, out) => {
      // Subtle trouser fold ripples & quad muscle swell
      const quad = Math.max(0, z) * Math.sin(((y + 0.44) / 0.52) * Math.PI) * 0.22;
      const crease = Math.sin(y * 36 + x * 12) * 0.005;
      out.set(x * (1 + crease * 2), y, z * 0.96 + quad * 0.06 + crease);
    }),
  );

  const shinGeo = tGeo(
    sculptGeometry(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.072, -0.31),
      new THREE.Vector2(0.082, -0.18),
      new THREE.Vector2(0.104, -0.01),
      new THREE.Vector2(0.095, 0.09),
      new THREE.Vector2(0.0, 0.11),
    ], 22), (x, y, z, out) => {
      const calf = Math.max(0, -z) * Math.sin(((y + 0.34) / 0.45) * Math.PI) * 0.032;
      const cuff = y < -0.24 ? 0.012 : 0;
      out.set(x * (1 + cuff * 2), y, z - calf);
    }),
  );

  // --- SCULPTED ARTICULATED LEGS & HIGH-POLY LACED STEEL-TOE BOOTS ---
  const makeLeg = (side: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.21, 0.98, 0);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.set(0, -0.02, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    // Side cargo pocket on outer thigh
    const pocket = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.045, 0.18, 0.15)), jacketTrimMat);
    pocket.position.set(side * 0.112, -0.19, 0.01);
    pocket.rotation.z = side * -0.08;
    leg.add(pocket);
    const flap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.052, 0.048, 0.16)), jacketMat);
    flap.position.set(side * 0.114, -0.11, 0.01);
    leg.add(flap);

    // Reflective safety band wrapping calf
    const legBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.092, 0.012, 10, 24)), reflectorMat);
    legBand.rotation.x = Math.PI / 2;
    legBand.position.set(0, -0.68, -0.01);
    leg.add(legBand);

    // Moulded ribbed rubber knee pad + dual straps
    const kneeShell = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.105, 18, 14, -Math.PI * 0.45, Math.PI * 0.9, Math.PI * 0.22, Math.PI * 0.56)),
      bootRubberMat,
    );
    kneeShell.position.set(0, -0.45, 0.032);
    kneeShell.scale.set(0.96, 1.05, 0.85);
    leg.add(kneeShell);
    for (const sy of [-0.41, -0.5]) {
      const strap = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.096, 0.01, 8, 22)), leatherMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, sy, -0.005);
      leg.add(strap);
    }

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, -0.53, -0.01);
    shin.castShadow = true;
    leg.add(shin);

    // Heavy Soviet steel-toe laced combat/work boot
    const bootShaft = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.088, 0.084, 0.2, 18)),
      leatherMat,
    );
    bootShaft.position.set(0, -0.82, -0.01);
    leg.add(bootShaft);

    const bootCollar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.09, 0.016, 10, 20)), jacketTrimMat);
    bootCollar.rotation.x = Math.PI / 2;
    bootCollar.position.set(0, -0.725, -0.01);
    leg.add(bootCollar);

    const vamp = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.088, 0.16, 10, 18)), leatherMat);
    vamp.rotation.x = Math.PI / 2;
    vamp.position.set(0, -0.895, 0.085);
    vamp.scale.set(1.06, 1.0, 0.84);
    leg.add(vamp);

    const steelCap = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.094, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      steelMat,
    );
    steelCap.rotation.x = Math.PI / 2;
    steelCap.position.set(0, -0.9, 0.145);
    steelCap.scale.set(1.02, 0.9, 0.8);
    leg.add(steelCap);

    // Crisscrossed shoelaces + brass eyelets
    for (let l = 0; l < 4; l++) {
      const ly = -0.76 - l * 0.036;
      const lz = 0.068 + l * 0.014;
      const lace = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.095, 0.01, 0.014)), jacketTrimMat);
      lace.position.set(0, ly, lz);
      lace.rotation.z = l % 2 === 0 ? 0.18 : -0.18;
      leg.add(lace);
      for (const es of [-1, 1]) {
        const eyelet = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.008, 0.003, 6, 10)), brassMat);
        eyelet.position.set(es * 0.044, ly, lz + 0.002);
        leg.add(eyelet);
      }
    }

    // Thick lugged rubber sole & raised heel block
    const sole = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.21, 0.042, 0.37)), bootRubberMat);
    sole.position.set(0, -0.952, 0.075);
    leg.add(sole);
    const heel = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.195, 0.035, 0.11)), bootRubberMat);
    heel.position.set(0, -0.962, -0.055);
    leg.add(heel);
    for (let t = 0; t < 5; t++) {
      const lug = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.2, 0.018, 0.025)), bootRubberMat);
      lug.position.set(0, -0.972, -0.07 + t * 0.068);
      leg.add(lug);
    }
    // Rear leather pull-loop at boot collar
    const pullLoop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.019, 0.0055, 6, 12)), leatherMat);
    pullLoop.position.set(0, -0.715, -0.105);
    pullLoop.rotation.y = Math.PI / 2;
    leg.add(pullLoop);

    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // --- SCULPTED PELVIS, UTILITY BELT, BUCKLE, POUCHES & HANGING KEYRING ---
  const pelvis = new THREE.Mesh(
    tGeo(
      sculptGeometry(new THREE.SphereGeometry(0.26, 24, 18), (x, y, z, out) => {
        out.set(x * 1.18, y * 0.72, z * 0.84);
      }),
    ),
    pantsMat,
  );
  pelvis.position.set(0, 1.0, 0);
  body.add(pelvis);

  const belt = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.255, 0.032, 12, 32)), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 1.08, 0.005);
  belt.scale.set(1.18, 0.84, 1);
  body.add(belt);

  // Double-prong heavy steel Soviet belt buckle
  const buckleFrame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.105, 0.078, 0.028)), brassMat);
  buckleFrame.position.set(0, 1.08, 0.22);
  body.add(buckleFrame);
  const bucklePin = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.068, 0.044, 0.034)), steelMat);
  bucklePin.position.set(0, 1.08, 0.222);
  body.add(bucklePin);

  // Leather tool pouch + pliers protruding on left hip
  const pouch = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.068, 0.12, 8, 14)), leatherMat);
  pouch.position.set(-0.31, 0.99, 0.04);
  pouch.scale.set(0.82, 1.0, 1.1);
  body.add(pouch);
  const pouchFlap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.1, 0.07, 0.14)), leatherMat);
  pouchFlap.position.set(-0.31, 1.06, 0.04);
  body.add(pouchFlap);
  const pouchSnap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.015, 10)), brassMat);
  pouchSnap.rotation.z = Math.PI / 2;
  pouchSnap.position.set(-0.362, 1.045, 0.04);
  body.add(pouchSnap);
  // Pliers handles protruding from left leather pouch
  for (const ps of [-1, 1]) {
    const plierHandle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0085, 0.007, 0.11, 8)), wrenchRedMat);
    plierHandle.position.set(-0.315, 1.11, 0.03 + ps * 0.022);
    plierHandle.rotation.set(ps * 0.16, 0, -0.08);
    body.add(plierHandle);
  }
  // Leather belt keeper loops spaced around waist
  for (const ang of [-2.4, -1.2, 0.65, 2.0, 2.9]) {
    const loop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.022, 0.082, 0.026)), leatherMat);
    loop.position.set(Math.sin(ang) * 0.305, 1.08, 0.005 + Math.cos(ang) * 0.218);
    loop.rotation.y = ang;
    body.add(loop);
  }

  // Hanging brass keyring & 3 steel factory keys on right hip
  const keyRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.006, 8, 18)), brassMat);
  keyRing.position.set(0.3, 1.01, 0.09);
  keyRing.rotation.y = 0.6;
  body.add(keyRing);
  for (let k = 0; k < 3; k++) {
    const key = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.012, 0.075 + k * 0.012, 0.006)), steelMat);
    key.position.set(0.3 + (k - 1) * 0.016, 0.955, 0.095);
    key.rotation.z = (k - 1) * 0.16;
    body.add(key);
  }

  // Heavy tattered oil-stained industrial rubberized apron skirts hanging below waist
  const apronFlaps: THREE.Mesh[] = [];
  for (const [fx, fz, w, h, rotY, rotX] of [
    [-0.12, 0.23, 0.23, 0.56, -0.18, -0.06],
    [0.12, 0.23, 0.23, 0.52, 0.18, -0.06],
    [0.0, -0.22, 0.42, 0.48, 0, 0.1],
  ] as const) {
    const flapGeo = tGeo(new THREE.BoxGeometry(w, h, 0.022));
    flapGeo.translate(0, -h * 0.5, 0);
    const flap = new THREE.Mesh(flapGeo, apronMat);
    flap.position.set(fx, 1.09, fz);
    flap.rotation.set(rotX, rotY, 0);
    flap.castShadow = true;
    body.add(flap);
    apronFlaps.push(flap);
  }

  // --- HUNCHED ANATOMICAL TORSO, QUILTED SOVIET WORK JACKET, STRIPES & HARNESS ---
  const torsoGeo = tGeo(
    sculptGeometry(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.245, 0.03),
          new THREE.Vector2(0.258, 0.18),
          new THREE.Vector2(0.285, 0.34),
          new THREE.Vector2(0.368, 0.54),
          new THREE.Vector2(0.352, 0.66),
          new THREE.Vector2(0.275, 0.74),
          new THREE.Vector2(0.115, 0.78),
        ],
        32,
      ),
      (x, y, z, out) => {
        const chest = z > 0 ? Math.sin(Math.min(1, y / 0.72) * Math.PI) * 0.048 : 0;
        const hump = z < 0 && y > 0.38 ? Math.sin(((y - 0.38) / 0.38) * Math.PI) * 0.055 : 0;
        const pecs = z > 0.08 && y > 0.42 && y < 0.65 ? Math.abs(Math.sin(x * 8)) * 0.022 : 0;
        out.set(x * 1.07, y, z * 0.76 + chest + pecs - hump);
      },
    ),
  );
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.set(0, 1.04, 0.0);
  torso.rotation.x = 0.16;
  torso.castShadow = true;
  body.add(torso);

  // Quilted layered jacket panels, lapels, pockets, brass buttons & reflective vest bands
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(
      tGeo(
        sculptGeometry(new THREE.CapsuleGeometry(0.165, 0.44, 12, 22), (x, y, z, out) => {
          const rib = Math.sin(y * 32) * 0.008;
          out.set(x * 0.9 + rib, y, z * 0.85 + rib);
        }),
      ),
      jacketMat,
    );
    panel.position.set(s * 0.215, 1.41, 0.04);
    panel.rotation.set(0.16, 0, -s * 0.14);
    panel.castShadow = true;
    body.add(panel);

    // Rolled outer shoulder jacket cuff/epaulet + deltoid muscle pad
    const shoulder = new THREE.Mesh(
      tGeo(
        sculptGeometry(new THREE.SphereGeometry(0.19, 22, 18), (x, y, z, out) => {
          out.set(x * 1.16, y * 0.88, z * 0.96);
        }),
      ),
      jacketMat,
    );
    shoulder.position.set(s * 0.37, 1.66, 0.02);
    shoulder.castShadow = true;
    body.add(shoulder);

    const epaulet = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.16, 0.024, 0.072)), jacketTrimMat);
    epaulet.position.set(s * 0.3, 1.765, 0.02);
    epaulet.rotation.z = -s * 0.28;
    epaulet.rotation.x = 0.16;
    body.add(epaulet);

    // Diagonal leather chest harness strap over shoulders
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.16, 1.07, 0.23),
      new THREE.Vector3(s * 0.23, 1.45, 0.25),
      new THREE.Vector3(s * 0.26, 1.76, 0.06),
      new THREE.Vector3(s * 0.22, 1.56, -0.24),
      new THREE.Vector3(s * 0.16, 1.09, -0.2),
    ]);
    const harnessStrap = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(hCurve, 24, 0.026, 8, false)),
      leatherMat,
    );
    body.add(harnessStrap);

    // Chest pocket with flap & brass button
    const cp = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.12, 0.13, 0.042)), jacketTrimMat);
    cp.position.set(s * 0.175, 1.48, 0.255);
    cp.rotation.x = 0.14;
    cp.rotation.y = s * 0.26;
    body.add(cp);
    const cFlap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.128, 0.044, 0.05)), jacketMat);
    cFlap.position.set(s * 0.175, 1.535, 0.26);
    cFlap.rotation.x = 0.14;
    cFlap.rotation.y = s * 0.26;
    body.add(cFlap);

    // Brass lapel snaps running down open coat front
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 10)), brassMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(s * 0.095, 1.24 + b * 0.18, 0.265 + b * 0.012);
      body.add(btn);
    }
  }

  // Reflective safety belt band across lower torso & upper back
  const reflWaist = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.285, 0.018, 10, 32)), reflectorMat);
  reflWaist.rotation.x = Math.PI / 2 + 0.14;
  reflWaist.position.set(0, 1.26, 0.02);
  reflWaist.scale.set(1.12, 0.85, 1);
  body.add(reflWaist);

  // Thick hunched neck with sternocleidomastoid tendons & raised furred coat collar
  const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.092, 0.124, 0.24, 18)), skinMat);
  neck.position.set(0, 1.82, 0.1);
  neck.rotation.x = 0.28;
  body.add(neck);
  for (const s of [-1, 1]) {
    const tendon = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.2, 8)), skinMat);
    tendon.position.set(s * 0.056, 1.81, 0.155);
    tendon.rotation.set(0.32, 0, s * 0.24);
    body.add(tendon);
  }
  const collar = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(0.158, 0.062, 14, 28, Math.PI * 1.48)),
    jacketTrimMat,
  );
  collar.rotation.x = Math.PI / 2 + 0.22;
  collar.rotation.z = -Math.PI * 0.24;
  collar.position.set(0, 1.79, 0.05);
  body.add(collar);

  // Riveted rusted boiler-plate shoulder armor strapped crookedly onto left shoulder
  const rustedPlateMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2a22,
      normalMap: charTex.helmetNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      bumpMap: charTex.jacketBump,
      bumpScale: 0.04,
      roughnessMap: charTex.jacketRough,
      roughness: 0.78,
      metalness: 0.68,
      side: THREE.DoubleSide,
    }),
  );
  const shPlate = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.215, 16, 12, -Math.PI * 0.55, Math.PI * 1.1, Math.PI * 0.14, Math.PI * 0.42)),
    rustedPlateMat,
  );
  shPlate.position.set(-0.37, 1.69, 0.02);
  shPlate.rotation.set(0.08, -0.18, 0.36);
  body.add(shPlate);
  for (let rv = 0; rv < 4; rv++) {
    const rivet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.013, 8, 6)), brassMat);
    const ang = -0.7 + rv * 0.46;
    rivet.position.set(-0.37 - Math.cos(ang) * 0.19, 1.74 + Math.sin(ang) * 0.06, 0.02 + Math.sin(ang) * 0.12);
    body.add(rivet);
  }

  // Hanging Soviet GP-5 gas-mask filter canister & ribbed rubber hose strapped on chest
  const canister = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.135, 16)), jacketTrimMat);
  canister.position.set(-0.14, 1.33, 0.285);
  canister.rotation.set(0.18, 0.1, 0.26);
  body.add(canister);
  const canisterRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.068, 0.01, 8, 18)), steelMat);
  canisterRim.position.set(-0.128, 1.39, 0.295);
  canisterRim.rotation.set(Math.PI / 2 + 0.18, 0.1, 0.26);
  body.add(canisterRim);
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, 1.4, 0.29),
    new THREE.Vector3(-0.22, 1.56, 0.29),
    new THREE.Vector3(-0.18, 1.72, 0.19),
    new THREE.Vector3(-0.08, 1.78, 0.12),
  ]);
  const hose = new THREE.Mesh(tGeo(new THREE.TubeGeometry(hoseCurve, 22, 0.022, 10, false)), bootRubberMat);
  body.add(hose);
  for (let hr = 0; hr < 6; hr++) {
    const pt = hoseCurve.getPoint(0.12 + hr * 0.14);
    const rib = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.025, 0.005, 6, 12)), bootRubberMat);
    rib.position.copy(pt);
    rib.rotation.x = Math.PI / 2 - 0.3;
    body.add(rib);
  }

  // --- GROUNDED AAA HUMAN-INDUSTRIAL BODY HORROR (no cartoon demon ball or giant horns!) ---
  const mutantGroup = new THREE.Group();
  mutantGroup.scale.setScalar(0.001);
  body.add(mutantGroup);

  // Recessed smoldering arc-scarred sternum cavity behind real curved human ribs (not a glowing soccer ball!)
  const chestCavity = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.14, 18, 14)), coreMat);
  chestCavity.position.set(0, 1.46, 0.19);
  chestCavity.scale.set(1.05, 1.35, 0.45);
  mutantGroup.add(chestCavity);
  // Smoldering sinew/ember tendon fibers stretching across the ruptured sternum cavity
  for (let tf = 0; tf < 4; tf++) {
    const side = tf % 2 === 0 ? -1 : 1;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 1.36 + tf * 0.06, 0.22),
      new THREE.Vector3(0, 1.41 + tf * 0.055, 0.255),
      new THREE.Vector3(-side * 0.095, 1.44 + tf * 0.045, 0.215),
    ]);
    const fiber = new THREE.Mesh(tGeo(new THREE.TubeGeometry(tCurve, 10, 0.0075, 6, false)), tf % 2 === 0 ? coreMat : veinMat);
    mutantGroup.add(fiber);
  }

  // Dark torn sternum flap edges framing the ruptured ribcage
  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.085, 0.34, 0.045)), jacketMat);
    flap.position.set(side * 0.155, 1.46, 0.245);
    flap.rotation.y = side * 0.32;
    flap.rotation.z = side * -0.09;
    mutantGroup.add(flap);

    // Swollen bruised human deltoid & trapezius muscle tearing through shoulder seams
    const trap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.155, 18, 14)), mutantMuscleMat);
    trap.position.set(side * 0.29, 1.72, -0.02);
    trap.scale.set(1.25, 0.85, 0.92);
    mutantGroup.add(trap);

    const pec = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.13, 16, 12)), mutantMuscleMat);
    pec.position.set(side * 0.16, 1.54, 0.18);
    pec.scale.set(1.15, 0.88, 0.62);
    mutantGroup.add(pec);

    // 4 realistic human rib arches exposed over the dark smoldering sternum
    for (let i = 0; i < 4; i++) {
      const y = 1.30 + i * 0.075;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, y, 0.12),
        new THREE.Vector3(side * (0.20 + (i === 2 ? 0.02 : 0)), y + 0.015, 0.21),
        new THREE.Vector3(side * 0.085, y - 0.01, 0.26),
      ]);
      const rib = new THREE.Mesh(tGeo(new THREE.TubeGeometry(curve, 12, 0.014, 7, false)), boneMat);
      mutantGroup.add(rib);
    }

    // Thick darkened raised veins pulsing across torso into neck
    const veinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.08, 1.44, 0.25),
      new THREE.Vector3(side * 0.18, 1.62, 0.20),
      new THREE.Vector3(side * 0.11, 1.82, 0.12),
    ]);
    mutantGroup.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(veinCurve, 12, 0.011, 6, false)), veinMat));
  }

  // Brutal industrial impalements: rusted rebar rods jammed diagonally through his hunched back & left shoulder!
  const rebarSpecs = [
    { px: -0.22, py: 1.82, pz: -0.06, rx: 0.35, rz: 0.58, len: 0.92 },
    { px: 0.18, py: 1.72, pz: -0.18, rx: -0.45, rz: -0.32, len: 0.84 },
    { px: -0.06, py: 1.56, pz: -0.22, rx: 0.62, rz: 0.12, len: 0.68 },
  ];
  for (const rb of rebarSpecs) {
    const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.012, rb.len, 8)), rustRebarMat);
    rod.position.set(rb.px, rb.py, rb.pz);
    rod.rotation.set(rb.rx, 0, rb.rz);
    mutantGroup.add(rod);
  }
  // Bent red Soviet industrial steam-valve wheel jammed into his right shoulder/back
  const valveGroup = new THREE.Group();
  valveGroup.position.set(0.24, 1.68, -0.24);
  valveGroup.rotation.set(0.45, -0.62, 0.25);
  valveGroup.add(new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.145, 0.018, 8, 18)), wrenchRedMat));
  for (let sp = 0; sp < 4; sp++) {
    const spoke = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.27, 0.018, 0.018)), rustRebarMat);
    spoke.rotation.z = (sp * Math.PI) / 4;
    valveGroup.add(spoke);
  }
  const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8)), steelMat);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = 0.08;
  valveGroup.add(stem);
  mutantGroup.add(valveGroup);

  // Heavy iron surgical/industrial harness straps bolted into his flesh with riveted end-flanges
  for (const by of [1.34, 1.64]) {
    const strap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.62, 0.032, 0.026)), steelMat);
    strap.position.set(0, by, -0.20);
    mutantGroup.add(strap);
    for (const fx of [-0.26, -0.1, 0.1, 0.26]) {
      const flange = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.056, 0.052, 0.03)), rustRebarMat);
      flange.position.set(fx, by, -0.205);
      const rivet = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 6)), brassMat);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(fx, by, -0.222);
      mutantGroup.add(flange, rivet);
    }
  }

  // --- ANATOMICALLY SCULPTED HEAD + CRACKED SOVIET YELLOW HARD HAT + MONSTER HORNS ---
  const head = new THREE.Group();
  head.position.set(0, 1.9, 0.16);
  body.add(head);

  // Sculpted high-segment organic cranium with cheekbones, gaunt cheeks, brow & chin
  const craniumGeo = tGeo(
    sculptGeometry(new THREE.SphereGeometry(0.158, 36, 28), (x, y, z, out) => {
      let sx = x * 0.92;
      let sy = y * 1.18;
      let sz = z * 1.04;
      // Pronounced cheekbones
      if (z > 0.04 && y > -0.04 && y < 0.06 && Math.abs(x) > 0.05) {
        sx += Math.sign(x) * 0.018;
        sz += 0.014;
      }
      // Hollowed gaunt cheeks below cheekbones
      if (z > 0.02 && y > -0.1 && y < -0.03 && Math.abs(x) > 0.055) {
        sx -= Math.sign(x) * 0.016;
      }
      // Heavy brow ridge overhang
      if (z > 0.07 && y > 0.045 && y < 0.1) {
        sz += 0.024;
      }
      // Deep sunken eye socket hollows
      if (z > 0.08 && y > 0.0 && y < 0.055 && Math.abs(x) > 0.025 && Math.abs(x) < 0.095) {
        sz -= 0.036;
      }
      // Squared jawline chin
      if (y < -0.09 && z > 0) {
        sz += 0.018;
        sx *= 0.88;
      }
      out.set(sx, sy, sz);
    }),
  );
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.position.set(0, 0.15, -0.01);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted nose bridge, tip & nostrils
  const noseBridge = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.019, 0.055, 8, 12)), skinMat);
  noseBridge.position.set(0, 0.158, 0.156);
  noseBridge.rotation.x = 0.28;
  head.add(noseBridge);
  const noseTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 14, 12)), skinMat);
  noseTip.position.set(0, 0.125, 0.175);
  noseTip.scale.set(1.18, 0.82, 1.0);
  head.add(noseTip);
  for (const ns of [-1, 1]) {
    const nostril = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.01, 8, 8)), socketMat);
    nostril.position.set(ns * 0.014, 0.114, 0.178);
    head.add(nostril);
  }

  for (const s of [-1, 1]) {
    // Detailed outer ear helix
    const ear = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.01, 8, 16)), skinMat);
    ear.position.set(s * 0.145, 0.142, -0.01);
    ear.rotation.y = s * Math.PI * 0.42;
    ear.scale.set(0.75, 1.15, 0.72);
    head.add(ear);

    // Deep recessed socket + bruised upper/lower eyelids + glossy bloodshot eyeball facing camera!
    const socket = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.046, 18, 14)), socketMat);
    socket.position.set(s * 0.056, 0.168, 0.108);
    socket.scale.set(1.16, 0.88, 0.78);
    head.add(socket);

    const upperLid = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.0085, 8, 18, Math.PI * 1.1)), jacketTrimMat);
    upperLid.position.set(s * 0.056, 0.172, 0.132);
    upperLid.rotation.z = -Math.PI * 0.05;
    head.add(upperLid);
    const lowerLid = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.033, 0.0065, 8, 16, Math.PI * 0.95)), scarMat);
    lowerLid.position.set(s * 0.056, 0.157, 0.132);
    lowerLid.rotation.z = Math.PI * 1.02;
    head.add(lowerLid);

    // High-gloss bloodshot eyeball oriented forward so iris & pinpoint pupil lock straight onto player!
    const eyeSphere = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0255, 20, 16)), eyeBallMat);
    eyeSphere.position.set(s * 0.056, 0.167, 0.131);
    eyeSphere.rotation.y = -Math.PI * 0.5;
    head.add(eyeSphere);

    // Subtle tiny ember glint tucked right at center of dark iris (terrifying close-up readability)
    const eyeGlint = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0052, 10, 8)), visorMat);
    eyeGlint.position.set(s * 0.056, 0.167, 0.156);
    head.add(eyeGlint);
  }

  // Greasy layered hair locks curving naturally around temples & nape
  for (let i = -5; i <= 5; i++) {
    const t = i / 5;
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(t * 0.11, 0.255, -0.06),
      new THREE.Vector3(t * 0.138, 0.22 - Math.abs(t) * 0.02, 0.08 - Math.abs(t) * 0.04),
      new THREE.Vector3(t * 0.125, 0.14 - Math.abs(t) * 0.04, 0.135 - Math.abs(t) * 0.08),
    ]);
    const lock = new THREE.Mesh(tGeo(new THREE.TubeGeometry(hCurve, 12, 0.018, 7, false)), hairMat);
    head.add(lock);
  }
  for (let i = -4; i <= 4; i++) {
    const t = i / 4;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(t * 0.115, 0.21, -0.14),
      new THREE.Vector3(t * 0.125, 0.11, -0.16),
      new THREE.Vector3(t * 0.11, 0.01, -0.14),
    ]);
    const backLock = new THREE.Mesh(tGeo(new THREE.TubeGeometry(bCurve, 10, 0.022, 7, false)), hairMat);
    head.add(backLock);
  }

  // Heavy furrowed frown brow ridge + stitched scar across left cheek & dried grime streaks
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.015, 0.056, 6, 10)), skinMat);
    brow.position.set(s * 0.056, 0.205, 0.148);
    brow.rotation.set(0.15, 0, s * 1.24);
    head.add(brow);
    // Subtle dark dried grime / tear streak beneath each recessed socket
    const streak = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.018, 0.062)), scarMat);
    streak.position.set(s * 0.06, 0.128, 0.156);
    streak.rotation.z = s * 0.14;
    head.add(streak);
  }
  const cheekScarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, 0.185, 0.132),
    new THREE.Vector3(-0.098, 0.14, 0.146),
    new THREE.Vector3(-0.072, 0.098, 0.15),
  ]);
  head.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(cheekScarCurve, 12, 0.0045, 6, false)), scarMat));
  for (let st = 0; st < 4; st++) {
    const sp = cheekScarCurve.getPoint(0.2 + st * 0.22);
    const stitch = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.022, 0.004, 0.006)), stitchMat);
    stitch.position.copy(sp);
    stitch.rotation.z = 0.28;
    head.add(stitch);
  }

  // Articulated gaping human mouth & hinged lower jaw with upper + lower crooked teeth & wet tongue
  const mouthCavity = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 16, 12)), socketMat);
  mouthCavity.position.set(0, 0.066, 0.124);
  mouthCavity.scale.set(1.16, 0.62, 0.68);
  head.add(mouthCavity);

  const upperGum = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.066, 0.012, 8, 18, Math.PI)), gumMat);
  upperGum.position.set(0, 0.082, 0.146);
  upperGum.rotation.z = Math.PI;
  upperGum.scale.set(1.12, 0.36, 0.62);
  head.add(upperGum);
  for (let t = -4; t <= 4; t++) {
    const tooth = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0095, 0.028 + (Math.abs(t) === 2 ? 0.007 : 0), 6)), boneMat);
    tooth.position.set(t * 0.0155, 0.07 + Math.abs(t) * 0.003, 0.16 - Math.abs(t) * 0.004);
    tooth.rotation.x = Math.PI + (t % 2 === 0 ? 0.08 : -0.06);
    tooth.rotation.z = t * 0.06;
    head.add(tooth);
  }

  const humanJawGroup = new THREE.Group();
  humanJawGroup.position.set(0, 0.07, 0.08);
  const chinSculpt = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.048, 0.04, 10, 16)), skinMat);
  chinSculpt.position.set(0, -0.036, 0.06);
  chinSculpt.rotation.z = Math.PI / 2;
  chinSculpt.scale.set(0.75, 1.0, 0.92);
  humanJawGroup.add(chinSculpt);
  const lowerGum = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.056, 0.011, 8, 16, Math.PI)), gumMat);
  lowerGum.position.set(0, -0.014, 0.072);
  lowerGum.scale.set(1.06, 0.32, 0.58);
  humanJawGroup.add(lowerGum);
  const tongue = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 12, 10)), gumMat);
  tongue.position.set(0, -0.01, 0.052);
  tongue.scale.set(0.95, 0.45, 1.2);
  humanJawGroup.add(tongue);
  for (let t = -3; t <= 3; t++) {
    const lt = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0085, 0.024, 6)), boneMat);
    lt.position.set(t * 0.015, -0.003, 0.08 - Math.abs(t) * 0.003);
    lt.rotation.z = -t * 0.05;
    humanJawGroup.add(lt);
  }
  head.add(humanJawGroup);

  // Glistening wet saliva threads stretching across the unhinged grinning mouth
  for (const sx of [-0.042, -0.012, 0.028, 0.048]) {
    const strand = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.0018, 0.0024, 0.068, 6)),
      salivaMat,
    );
    strand.position.set(sx, 0.048, 0.156 - Math.abs(sx) * 0.25);
    strand.rotation.z = sx * 1.4;
    head.add(strand);
  }

  // Iconic dirty yellow Soviet hard hat (tilted slightly askew, cracked off when mutated!)
  const helmetGroup = new THREE.Group();
  helmetGroup.position.set(0, 0.235, -0.005);
  helmetGroup.rotation.set(-0.08, 0.05, 0.11);
  const hatDome = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.186, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    helmetMat,
  );
  hatDome.scale.set(0.98, 0.94, 1.08);
  helmetGroup.add(hatDome);
  const hatBrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.19, 0.022, 10, 32)), helmetMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.set(0, 0.01, 0.022);
  hatBrim.scale.set(1.0, 1.18, 0.65);
  helmetGroup.add(hatBrim);
  const hatCrest = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.055, 0.045, 0.29)), helmetMat);
  hatCrest.position.set(0, 0.156, 0.0);
  helmetGroup.add(hatCrest);
  // Subtle diagonal reflective hazard stripe & hairline crack mark across dome side
  const hatStripe = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.012, 0.028, 0.12)), reflectorMat);
  hatStripe.position.set(0.165, 0.092, -0.02);
  hatStripe.rotation.z = -0.35;
  const hatCrack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.008, 0.068, 0.01)), bootRubberMat);
  hatCrack.position.set(-0.138, 0.118, 0.068);
  hatCrack.rotation.set(0.32, 0.2, 0.44);
  helmetGroup.add(hatStripe, hatCrack);
  // Detailed Soviet mining headlamp housing, aluminum bezel, glowing bulb & cable on front of hard hat
  const lampMount = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.074, 0.052, 0.044)), steelMat);
  lampMount.position.set(0, 0.07, 0.2);
  helmetGroup.add(lampMount);
  const lampHousing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.05, 16)), steelMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.075, 0.228);
  helmetGroup.add(lampHousing);
  const lampBezel = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0355, 0.0055, 8, 18)), steelMat);
  lampBezel.position.set(0, 0.075, 0.252);
  helmetGroup.add(lampBezel);
  const lampBulbMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4aa,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 2.2,
      roughness: 0.1,
    }),
  );
  const lampLens = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.03, 14)), lampBulbMat);
  lampLens.position.set(0, 0.075, 0.254);
  helmetGroup.add(lampLens);
  // Side strap clip buckles anchoring goggles & lamp cable
  for (const cs of [-1, 1]) {
    const clip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.018, 0.032, 0.024)), steelMat);
    clip.position.set(cs * 0.184, 0.054, -0.02);
    helmetGroup.add(clip);
  }
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.036, 0.072, 0.205),
    new THREE.Vector3(0.14, 0.06, 0.12),
    new THREE.Vector3(0.18, 0.03, -0.06),
    new THREE.Vector3(0.14, -0.14, -0.16),
  ]);
  helmetGroup.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(cableCurve, 14, 0.006, 6, false)), bootRubberMat));
  // Protective safety goggles pushed crookedly up onto the hard hat dome
  const goggleStrap = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.184, 0.011, 8, 28)), leatherMat);
  goggleStrap.rotation.x = Math.PI / 2 - 0.14;
  goggleStrap.position.set(0, 0.058, -0.01);
  goggleStrap.scale.set(1.0, 1.09, 1.0);
  helmetGroup.add(goggleStrap);
  for (const gs of [-1, 1]) {
    const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.042, 0.012, 8, 18)), bootRubberMat);
    rim.position.set(gs * 0.055, 0.068, 0.185);
    rim.rotation.y = gs * 0.22;
    helmetGroup.add(rim);
    const lens = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 16)), goggleGlassMat);
    lens.rotation.x = Math.PI / 2;
    lens.rotation.z = gs * 0.22;
    lens.position.set(gs * 0.055, 0.068, 0.187);
    helmetGroup.add(lens);
  }
  const goggleBridge = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.014, 0.014)), leatherMat);
  goggleBridge.position.set(0, 0.068, 0.19);
  helmetGroup.add(goggleBridge);
  head.add(helmetGroup);

  // Grounded terrifying mutated HUMAN head: iron staples, split stitched cheek & crooked jaw (NO cartoon demon horns!)
  const mutantHead = new THREE.Group();
  mutantHead.scale.setScalar(0.001);
  head.add(mutantHead);

  // Rusted surgical iron staples & torn dark scar bridging brow and split cheek
  const stapleGeo = tGeo(new THREE.BoxGeometry(0.016, 0.004, 0.008));
  for (let st = 0; st < 5; st++) {
    const cheekStaple = new THREE.Mesh(stapleGeo, steelMat);
    cheekStaple.position.set(0.068 + st * 0.011, 0.062 - st * 0.012, 0.138 - st * 0.012);
    cheekStaple.rotation.set(0, 0.55, 0.72);
    mutantHead.add(cheekStaple);
  }
  for (let st = 0; st < 4; st++) {
    const browStaple = new THREE.Mesh(stapleGeo, steelMat);
    browStaple.position.set(-0.075 + st * 0.014, 0.165 + (st % 2) * 0.006, 0.138 - Math.abs(st - 1.5) * 0.008);
    browStaple.rotation.set(0, -0.35, 0.18);
    mutantHead.add(browStaple);
  }

  // Torn blackened lower jaw extension with crooked human teeth & wet gums (stays uncanny human!)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.048, 0.036);
  jawGroup.rotation.x = 0.42;
  const jawBone = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(0.082, 0.032, 10, 20, Math.PI)),
    mutantMuscleMat,
  );
  jawBone.rotation.x = Math.PI / 2;
  jawBone.position.set(0, -0.03, 0.038);
  jawGroup.add(jawBone);
  const gulletGlow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.07, 14, 10)), coreMat);
  gulletGlow.position.set(0, 0.01, 0.055);
  gulletGlow.scale.set(1.0, 0.42, 0.78);
  jawGroup.add(gulletGlow);
  // Crooked irregular human teeth (blunt jagged rectangles/cones, NOT monster shark spikes)
  for (let t = -3; t <= 3; t++) {
    const toothH = 0.022 + ((Math.abs(t * 7) % 3) * 0.006);
    const tooth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, toothH, 0.009)), boneMat);
    tooth.position.set(t * 0.021, 0.008, 0.116 - Math.abs(t) * 0.009);
    tooth.rotation.z = (t % 2 === 0 ? 1 : -1) * 0.14;
    jawGroup.add(tooth);
  }
  mutantHead.add(jawGroup);
  for (let t = -3; t <= 3; t++) {
    const uTooth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.024, 0.009)), boneMat);
    uTooth.position.set(t * 0.021, 0.072, 0.142 - Math.abs(t) * 0.009);
    uTooth.rotation.z = (t % 2 === 0 ? -1 : 1) * 0.12;
    mutantHead.add(uTooth);
  }
  // Bent steel rebar bolt lodged horizontally through left temple (Frankenstein industrial horror!)
  const templeBolt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 6)), rustRebarMat);
  templeBolt.rotation.z = Math.PI / 2 - 0.18;
  templeBolt.position.set(-0.155, 0.162, 0.02);
  mutantHead.add(templeBolt);
  const boltNut = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 6)), steelMat);
  boltNut.rotation.z = Math.PI / 2 - 0.18;
  boltNut.position.set(-0.195, 0.17, 0.02);
  mutantHead.add(boltNut);

  // Keep detached light refs for interface compatibility without adding 2 extra lights to every PBR shader!
  const visorLight = new THREE.SpotLight(0xff4c1a, 0, 7.2, Math.PI / 6.5, 0.85, 2.0);
  const visorGlow = new THREE.PointLight(0xff481c, 0, 3.4, 2.0);

  // Keep cone object on rig for interface compatibility, hidden to remove goofy neon beam glare
  const coneGeo = tGeo(new THREE.ConeGeometry(0.9, 3.2, 16, 1, true));
  coneGeo.translate(0, -1.6, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const beamMat = tMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xff4a1c) },
        uOpacity: { value: 0.0 },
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
          float edgeFade = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 2.6);
          float farFade = smoothstep(0.0, 0.55, vUv.y);
          float nearFade = smoothstep(1.0, 0.85, vUv.y);
          gl_FragColor = vec4(uColor, uOpacity * edgeFade * farFade * nearFade);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamCone = new THREE.Mesh(coneGeo, beamMat);
  beamCone.position.set(0, 0.168, 0.2);
  beamCone.visible = false;
  head.add(beamCone);

  // --- MULTI-JOINTED ARMS, 5-FINGER HANDS, SCYTHE CLAWS & SOVIET GAS WRENCH №3 ---
  const leftClaws = new THREE.Group();
  const rightClaws = new THREE.Group();
  leftClaws.scale.setScalar(0.001);
  rightClaws.scale.setScalar(0.001);

  const makeArm = (side: number, clawGroup: THREE.Group): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.43, 1.66, 0.02);

    const upper = new THREE.Mesh(
      tGeo(
        sculptGeometry(new THREE.CapsuleGeometry(0.09, 0.28, 12, 20), (x, y, z, out) => {
          const bicep = Math.sin(((y + 0.23) / 0.46) * Math.PI) * 0.018;
          out.set(x + Math.sign(x) * bicep * 0.5, y, z + (z > 0 ? bicep : 0));
        }),
      ),
      jacketMat,
    );
    upper.position.set(0, -0.2, 0.0);
    upper.castShadow = true;
    arm.add(upper);

    // Reflective safety band around bicep sleeve
    const armStripe = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.095, 0.013, 8, 22)), reflectorMat);
    armStripe.rotation.x = Math.PI / 2;
    armStripe.position.set(0, -0.18, 0.005);
    arm.add(armStripe);

    const elbow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.084, 16, 12)), jacketTrimMat);
    elbow.position.set(0, -0.37, 0.01);
    arm.add(elbow);

    const fore = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.074, 0.29, 12, 20)), jacketMat);
    fore.position.set(0, -0.56, 0.068);
    fore.rotation.x = -0.28;
    fore.castShadow = true;
    arm.add(fore);

    // Rolled canvas cuff & heavy work glove/wrist strap
    const cuff = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.072, 0.018, 10, 22)), jacketTrimMat);
    cuff.rotation.x = Math.PI / 2 - 0.28;
    cuff.position.set(0, -0.71, 0.116);
    arm.add(cuff);

    // Sculpted palm with knuckles
    const palm = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.074, 18, 14)), skinMat);
    palm.position.set(0, -0.77, 0.145);
    palm.scale.set(0.9, 1.15, 0.72);
    arm.add(palm);

    // 4 jointed fingers + opposable thumb
    for (let f = -1.5; f <= 1.5; f += 1) {
      const fBase = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.013, 0.044, 6, 10)), skinMat);
      fBase.position.set(f * 0.022, -0.835, 0.158);
      fBase.rotation.x = 0.22;
      arm.add(fBase);
      const fTip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.011, 0.036, 6, 8)), skinMat);
      fTip.position.set(f * 0.022, -0.875, 0.175);
      fTip.rotation.x = 0.45;
      arm.add(fTip);
      const knuckle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 8, 8)), skinMat);
      knuckle.position.set(f * 0.022, -0.81, 0.17);
      arm.add(knuckle);
    }
    const thumb = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.015, 0.056, 6, 10)), skinMat);
    thumb.position.set(-side * 0.055, -0.78, 0.18);
    thumb.rotation.set(0.35, 0, side * 0.55);
    arm.add(thumb);

    // Darkened swollen veins creeping down forearm
    const armVeinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.035, -0.08, 0.055),
      new THREE.Vector3(-side * 0.062, -0.28, 0.048),
      new THREE.Vector3(side * 0.045, -0.52, 0.095),
      new THREE.Vector3(0, -0.72, 0.15),
    ]);
    const armVein = new THREE.Mesh(tGeo(new THREE.TubeGeometry(armVeinCurve, 14, 0.009, 6, false)), veinMat);
    clawGroup.add(armVein);

    // Grounded elongated human fingernails / jagged keratin talons (realistic, NOT cartoon tube scythes)
    clawGroup.position.set(0, -0.86, 0.17);
    for (let i = -1.5; i <= 1.5; i += 1) {
      const talon = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.009, 0.088 + (Math.abs(i) === 0.5 ? 0.018 : 0), 6)), boneMat);
      talon.position.set(i * 0.022, -0.042, 0.015);
      talon.rotation.set(Math.PI + 0.28, 0, i * -0.06);
      clawGroup.add(talon);
    }
    arm.add(clawGroup);

    return arm;
  };

  const leftArm = makeArm(-1, leftClaws);
  const rightArm = makeArm(1, rightClaws);

  // Coiled rusted steel chain wrapped around left forearm & dangling link
  for (let c = 0; c < 3; c++) {
    const chainRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.088, 0.011, 8, 18)), steelMat);
    chainRing.rotation.set(Math.PI / 2 - 0.25 + (c - 1) * 0.14, 0, (c % 2) * 0.22);
    chainRing.position.set(0, -0.52 - c * 0.068, 0.055 + c * 0.02);
    leftArm.add(chainRing);
  }
  const chainDrop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), steelMat);
  chainDrop.position.set(-0.075, -0.71, 0.11);
  chainDrop.rotation.y = Math.PI * 0.35;
  leftArm.add(chainDrop);

  // Grimy gauze bandage wrap around right forearm/wrist gripping the Gas Wrench
  const bandageMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d8374,
      normalMap: charTex.jacketNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: charTex.jacketRough,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  for (let bw = 0; bw < 4; bw++) {
    const wrap = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.077, 0.012, 8, 18)), bandageMat);
    wrap.rotation.x = Math.PI / 2 - 0.26 + (bw % 2 === 0 ? 0.06 : -0.06);
    wrap.position.set(0, -0.58 - bw * 0.032, 0.072 + bw * 0.01);
    rightArm.add(wrap);
  }

  // Ultra-detailed Soviet Gas Wrench №3 (pipe wrench)
  const wrench = new THREE.Group();
  wrench.position.set(0, -0.79, 0.23);
  wrench.rotation.x = 0.58;
  const handle = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.029, 0.72, 10, 16)), wrenchRedMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.26;
  wrench.add(handle);
  // Handle reinforcement rib, rubber grip grooves + pommel hanging hole
  const rib = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.018, 0.042, 0.62)), wrenchRedMat);
  rib.position.set(0, 0.0, 0.26);
  wrench.add(rib);
  for (let gg = 0; gg < 4; gg++) {
    const groove = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.03, 0.0045, 6, 14)), bootRubberMat);
    groove.position.set(0, 0, -0.04 + gg * 0.06);
    wrench.add(groove);
  }
  const pommel = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.012, 8, 16)), wrenchRedMat);
  pommel.position.set(0, 0, -0.14);
  wrench.add(pommel);
  // Forged steel housing + beveled cheek guides + sliding serrated jaw + threaded knurled wheel
  const jawHead = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.07, 0.17, 0.18)), steelMat);
  jawHead.position.set(0, 0.04, 0.66);
  wrench.add(jawHead);
  for (const cs of [-1, 1]) {
    const cheek = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.012, 0.135, 0.12)), rustRebarMat);
    cheek.position.set(cs * 0.04, 0.06, 0.66);
    wrench.add(cheek);
  }
  const upperHook = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.056, 0.08, 0.22)), steelMat);
  upperHook.position.set(0, 0.148, 0.7);
  wrench.add(upperHook);
  const nut = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.055, 16)), brassMat);
  nut.position.set(0, -0.025, 0.57);
  wrench.add(nut);
  const nutCollar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.043, 0.006, 6, 16)), steelMat);
  nutCollar.rotation.x = Math.PI / 2;
  nutCollar.position.set(0, -0.025, 0.57);
  wrench.add(nutCollar);
  for (let t = 0; t < 4; t++) {
    const tooth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.052, 0.018, 0.016)), steelMat);
    tooth.position.set(0, 0.105, 0.63 + t * 0.036);
    wrench.add(tooth);
    // Lower jaw opposing serration tooth
    const lowTooth = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.052, 0.014, 0.014)), steelMat);
    lowTooth.position.set(0, 0.032, 0.63 + t * 0.036);
    wrench.add(lowTooth);
  }
  rightArm.add(wrench);

  body.add(leftArm, rightArm);

  // Hoisted target colors to avoid per-call allocations in setTransform
  const jacketMutantCol = new THREE.Color(0x3a2f2c);
  const shirtMutantCol = new THREE.Color(0x301b19);
  const skinMutantCol = new THREE.Color(0x9a837f);

  const setTransform = (amount: number) => {
    transformAmt = Math.max(0, Math.min(1, amount));
    // Terrifying realistic hulking foreman scale (~2.02m -> ~2.38m, NOT a 3.3m cartoon giant!)
    const scale = 1.0 + transformAmt * 0.18;
    root.scale.set(scale, scale, scale);
    mutantGroup.scale.setScalar(Math.max(0.001, transformAmt));
    mutantHead.scale.setScalar(Math.max(0.001, transformAmt));
    leftClaws.scale.setScalar(Math.max(0.001, transformAmt));
    rightClaws.scale.setScalar(Math.max(0.001, transformAmt));
    // Keep his iconic heavy pipe wrench gripped tightly even when mutated!
    wrench.visible = true;

    // Hard hat stays crookedly jammed on his bruised skull for unmistakable silhouette continuity
    helmetGroup.visible = true;
    helmetGroup.rotation.z = 0.08 + transformAmt * 0.24;
    helmetGroup.rotation.x = transformAmt * -0.14;
    helmetGroup.position.x = transformAmt * 0.032;

    // Blend skin & dirty work canvas into pale bruised corpse-like tones & oil grime
    jacketMat.color.setHex(0x5c554f).lerp(jacketMutantCol, transformAmt);
    shirtMat.color.setHex(0x3e3a34).lerp(shirtMutantCol, transformAmt);
    skinMat.color.setHex(0xcbb2a5).lerp(skinMutantCol, transformAmt);

    // Subtle unsettling elongation of arms & hunched heavy shoulders
    leftArm.scale.set(1 + transformAmt * 0.14, 1 + transformAmt * 0.16, 1 + transformAmt * 0.14);
    rightArm.scale.set(1 + transformAmt * 0.14, 1 + transformAmt * 0.16, 1 + transformAmt * 0.14);
    shadowPlane.scale.setScalar(1 + transformAmt * 0.22);
  };

  const setDefeated = (dead: boolean) => {
    isDefeated = dead;
    if (dead) {
      // Crushed, lifeless slump flat beneath the hydraulic press ram
      body.position.y = -0.82;
      body.rotation.set(Math.PI * 0.46, 0, 0.24);
      leftArm.rotation.set(-0.35, 0, 0.72);
      rightArm.rotation.set(-0.18, 0, -0.68);
      leftLeg.rotation.x = -0.12;
      rightLeg.rotation.x = 0.14;
      head.rotation.set(0.28, -0.35, 0.42);
      visorLight.intensity = 0;
      visorGlow.intensity = 0;
      visorMat.emissiveIntensity = 0.05;
      coreMat.emissiveIntensity = 0.08;
      fleshMat.emissiveIntensity = 0.0;
      lampBulbMat.emissiveIntensity = 0;
      lampBulbMat.color.setHex(0x2d2924);
    } else {
      body.position.y = 0;
      body.rotation.set(0, 0, 0);
      lampBulbMat.emissiveIntensity = 2.2;
      lampBulbMat.color.setHex(0xffe4aa);
    }
  };

  const updateAnimation = (
    time: number,
    speed: number,
    chasing: boolean,
    enraged: boolean,
    lunge: number,
    scareTime?: number,
    stalking = false,
    chaseMode?: 'drop' | 'crawl_run' | 'swipe' | 'door_slam',
  ) => {
    if (isDefeated) {
      return;
    }
    const moveFactor = Math.min(1, speed / 3.8);
    const freq =
      chaseMode === 'crawl_run'
        ? 14.2
        : chaseMode === 'door_slam'
        ? 11.5
        : chasing
        ? enraged || transformAmt > 0.5
          ? 11.8
          : 9.2
        : 4.8;
    const phase = time * freq;

    const legSwing = Math.sin(phase) * (chaseMode === 'crawl_run' ? 0.88 : 0.62) * moveFactor;
    leftLeg.rotation.x = legSwing;
    rightLeg.rotation.x = -legSwing;
    // Sway tattered industrial apron flaps with stride
    if (apronFlaps.length >= 3) {
      apronFlaps[0].rotation.x = -0.06 - Math.max(0, legSwing) * 0.55 - (chasing ? 0.14 : 0);
      apronFlaps[1].rotation.x = -0.06 - Math.max(0, -legSwing) * 0.55 - (chasing ? 0.14 : 0);
      apronFlaps[2].rotation.x = 0.1 + Math.abs(legSwing) * 0.3;
    }

    const isScare = lunge > 0.85;
    const baseArmXZ = 1 + transformAmt * 0.14;
    const baseArmY = 1 + transformAmt * 0.16;

    if (chaseMode === 'drop') {
      // Heavy ceiling-grate landing impact: crouched coil then violent upward roar
      const impact = Math.max(0, Math.min(1, lunge));
      const crouchAmt = 1 - impact;
      leftLeg.rotation.x = -0.78 * crouchAmt;
      rightLeg.rotation.x = -0.66 * crouchAmt;
      body.position.y = -0.62 * crouchAmt + Math.sin(time * 28) * 0.025 * impact;
      body.rotation.set(0.66 * crouchAmt + 0.18 * impact, Math.sin(time * 16) * 0.08 * impact, Math.sin(time * 22) * 0.06);
      leftArm.scale.set(baseArmXZ * 1.12, baseArmY * 1.14, baseArmXZ * 1.12);
      rightArm.scale.set(baseArmXZ * 1.12, baseArmY * 1.14, baseArmXZ * 1.12);
      leftArm.rotation.set(-0.95 * crouchAmt - 1.65 * impact + Math.sin(time * 24) * 0.12, -0.15, -0.35 - 0.32 * impact);
      rightArm.rotation.set(-0.85 * crouchAmt - 1.55 * impact + Math.cos(time * 22) * 0.12, 0.15, 0.35 + 0.32 * impact);
      head.rotation.set(-0.28 * impact + 0.22 * crouchAmt, Math.sin(time * 18) * 0.12 * impact, Math.sin(time * 31) * 0.14 * impact);
      humanJawGroup.rotation.x = 0.72 * impact + 0.16 + Math.sin(time * 36) * 0.1;
      jawGroup.rotation.x = 0.96 * impact + 0.24 + Math.sin(time * 34) * 0.12;
    } else if (chaseMode === 'crawl_run') {
      // Feral Poppy-Playtime asymmetrical hunched sprint with wild flailing claw reaches
      leftArm.scale.set(baseArmXZ * 1.08, baseArmY * 1.16, baseArmXZ * 1.08);
      rightArm.scale.set(baseArmXZ * 1.08, baseArmY * 1.16, baseArmXZ * 1.08);
      const strideSin = Math.sin(phase);
      const strideCos = Math.cos(phase);
      leftLeg.rotation.x = strideSin * 0.95 - 0.16;
      rightLeg.rotation.x = -strideSin * 0.95 - 0.16;
      leftArm.rotation.set(-1.12 - strideSin * 0.92, -0.18 + strideCos * 0.14, 0.28 + Math.abs(strideCos) * 0.26);
      rightArm.rotation.set(-1.26 + strideSin * 0.88, 0.18 - strideCos * 0.14, -0.28 - Math.abs(strideSin) * 0.24);
      body.position.y = Math.abs(strideCos) * 0.18 - 0.14;
      body.rotation.set(0.56 + Math.abs(strideSin) * 0.08, strideSin * 0.16, strideCos * 0.13);
      head.rotation.set(-0.34 + Math.sin(time * 19) * 0.08, strideSin * 0.12 + Math.sin(time * 27) * 0.06, Math.sin(time * 23) * 0.18);
      humanJawGroup.rotation.x = 0.54 + Math.sin(time * 28) * 0.14;
      jawGroup.rotation.x = 0.82 + Math.sin(time * 25) * 0.16;
    } else if (chaseMode === 'swipe') {
      // Brutal leaping haymaker claw slash straight toward camera lens
      const k = Math.max(0, Math.min(1, lunge));
      const whip = Math.pow(k, 0.55);
      leftArm.scale.set(baseArmXZ * (1.1 + whip * 0.24), baseArmY * (1.12 + whip * 0.24), baseArmXZ * (1.1 + whip * 0.24));
      rightArm.scale.set(baseArmXZ * 1.08, baseArmY * 1.08, baseArmXZ * 1.08);
      leftLeg.rotation.x = -0.35 + whip * 0.72;
      rightLeg.rotation.x = 0.42 - whip * 0.86;
      leftArm.rotation.set(-1.35 - whip * 0.92, -0.45 + whip * 0.95, -0.95 + whip * 1.95);
      rightArm.rotation.set(-1.72 + whip * 0.42, 0.1, 0.34);
      body.position.y = 0.12 * Math.sin(k * Math.PI) - 0.08;
      body.rotation.set(0.38 + whip * 0.28, -0.42 + whip * 0.88, -0.14 + whip * 0.3);
      head.rotation.set(-0.2 + Math.sin(time * 32) * 0.06, 0.22 - whip * 0.44, Math.sin(time * 29) * 0.14);
      humanJawGroup.rotation.x = 0.86 + Math.sin(time * 38) * 0.12;
      jawGroup.rotation.x = 1.04 + Math.sin(time * 36) * 0.14;
    } else if (chaseMode === 'door_slam') {
      // Alternates furious double-fist pounding with lunging one-arm claw reaches straight through the bars!
      const cycle = (time * 0.34) % 1;
      const reaching = cycle > 0.46;
      const reachLeft = Math.floor(time * 0.34) % 2 === 0;
      const reachBlend = reaching ? Math.sin(((cycle - 0.46) / 0.54) * Math.PI) : 0;
      const pound = Math.sin(time * 13.5);
      const scrape = Math.sin(time * 4.2) * 0.5 + 0.5;
      const stretchL = reachLeft ? 1.15 + reachBlend * 0.38 : 1.15;
      const stretchR = !reachLeft ? 1.15 + reachBlend * 0.38 : 1.15;
      leftArm.scale.set(baseArmXZ * 1.15, baseArmY * stretchL, baseArmXZ * 1.15);
      rightArm.scale.set(baseArmXZ * 1.15, baseArmY * stretchR, baseArmXZ * 1.15);
      leftLeg.rotation.x = 0.12 + reachBlend * 0.16;
      rightLeg.rotation.x = -0.18 - reachBlend * 0.14;
      if (reaching) {
        const swipeX = Math.sin(time * 9.8) * 0.24;
        const grabY = Math.cos(time * 11.4) * 0.18;
        if (reachLeft) {
          leftArm.rotation.set(-1.62 + grabY, 0.1 + swipeX, -0.08 + swipeX * 0.6);
          rightArm.rotation.set(-1.62 - Math.max(0, -pound) * 0.42, -0.12, 0.24);
        } else {
          rightArm.rotation.set(-1.62 + grabY, -0.1 - swipeX, 0.08 - swipeX * 0.6);
          leftArm.rotation.set(-1.62 - Math.max(0, pound) * 0.42, 0.12, -0.24);
        }
        body.position.y = 0.06 * reachBlend + Math.abs(pound) * 0.04;
        body.rotation.set(
          0.38 + reachBlend * 0.22,
          (reachLeft ? 0.22 : -0.22) * reachBlend + Math.sin(time * 8.0) * 0.08,
          Math.sin(time * 14.0) * 0.06,
        );
      } else {
        leftArm.rotation.set(-1.68 - Math.max(0, pound) * 0.48 + scrape * 0.34, 0.08, -0.22 + Math.sin(time * 21) * 0.18);
        rightArm.rotation.set(-1.68 - Math.max(0, -pound) * 0.48 + scrape * 0.34, -0.08, 0.22 - Math.cos(time * 19) * 0.18);
        body.position.y = Math.abs(pound) * 0.075 - 0.04;
        body.rotation.set(0.32 + Math.abs(pound) * 0.2, Math.sin(time * 9.5) * 0.14, Math.sin(time * 16) * 0.09);
      }
      head.rotation.set(-0.12 + Math.sin(time * 26) * 0.09, Math.sin(time * 20) * 0.16, Math.cos(time * 24) * 0.18);
      humanJawGroup.rotation.x = 0.88 + Math.sin(time * 36) * 0.1;
      jawGroup.rotation.x = 1.08 + Math.sin(time * 32) * 0.14;
    } else if (isScare && scareTime !== undefined) {
      // Jumpscare 4-beat animation:
      // 0.00..0.92: frantic scream lunge straight into viewer's face
      // 0.92..1.24: chained LEFT arm winds wide back & torso coils
      // 1.24..1.46: brutal palm/claw SLAP across the camera lens (impact ~1.38s)
      // 1.46..2.45: follow-through swat & heavy looming over the fallen camera
      const windupK = Math.min(1, Math.max(0, (scareTime - 0.92) / 0.32));
      const windupEase = windupK * windupK * (3 - 2 * windupK);
      const strikeK = Math.min(1, Math.max(0, (scareTime - 1.24) / 0.18));
      const strikeWhip = Math.pow(strikeK, 0.52);
      const followK = Math.min(1, Math.max(0, (scareTime - 1.42) / 0.55));
      const followEase = 1 - Math.pow(1 - followK, 3);

      // Left arm (massive bare clawed hand with coiled chain) smashes across the lens!
      let lRx = -1.92 + Math.sin(time * 42) * 0.18;
      let lRy = Math.sin(time * 29) * 0.08;
      let lRz = -0.26 + Math.cos(time * 37) * 0.12;
      let lScaleBoost = 0;

      // Right arm (gas wrench) pulls fiercely back to frame the menacing silhouette
      let rRx = -1.98 + Math.cos(time * 40) * 0.2;
      let rRy = 0;
      let rRz = 0.2 + Math.sin(time * 35) * 0.09;

      let bodyRx = 0.32 + Math.sin(time * 34) * 0.035;
      let bodyRy = Math.sin(time * 26) * 0.04;
      let bodyRz = Math.sin(time * 39) * 0.09;

      if (scareTime >= 0.92 && scareTime < 1.24) {
        // Coil wide out to viewer's left (-X) preparing the haymaker slap
        lRx = -1.92 + windupEase * 0.58; // -1.92 -> -1.34
        lRy = -0.58 * windupEase;
        lRz = -0.26 - windupEase * 0.96; // -0.26 -> -1.22 (wide windup!)
        rRx = -1.98 + windupEase * 0.45;
        rRz = 0.2 - windupEase * 0.22;
        bodyRx = 0.32 - windupEase * 0.2;
        bodyRy = -0.44 * windupEase;
        bodyRz = -0.14 * windupEase;
      } else if (scareTime >= 1.24 && scareTime < 1.42) {
        // Explosive whip across center straight into & past the camera lens!
        lRx = -1.34 + strikeWhip * -0.78; // -1.34 -> -2.12 (straight up into lens height!)
        lRy = -0.58 + strikeWhip * 0.9; // palm opens directly onto glass
        lRz = -1.22 + strikeWhip * 2.02; // -1.22 -> +0.80 (violent sweep left -> right!)
        lScaleBoost = Math.sin(strikeK * Math.PI) * 0.28 + strikeK * 0.14;
        rRx = -1.53 - strikeWhip * 0.28;
        rRz = -0.02 - strikeWhip * 0.25;
        bodyRx = 0.12 + strikeWhip * 0.34; // lunge hard forward
        bodyRy = -0.44 + strikeWhip * 0.86; // massive torso torque!
        bodyRz = -0.14 + strikeWhip * 0.3;
      } else if (scareTime >= 1.42) {
        // Follow-through sweeping past lens, then loom darkly above the fallen camera
        lRx = -2.12 + followEase * 0.86;
        lRy = 0.32 * (1 - followEase);
        lRz = 0.8 - followEase * 0.44;
        lScaleBoost = 0.14 * (1 - followEase);
        rRx = -1.81 + followEase * 0.42;
        rRz = -0.27 + followEase * 0.18;
        bodyRx = 0.46 - followEase * 0.14;
        bodyRy = 0.42 - followEase * 0.36;
        bodyRz = 0.16 - followEase * 0.12;
      }

      leftArm.rotation.set(lRx, lRy, lRz);
      rightArm.rotation.set(rRx, rRy, rRz);
      leftArm.scale.set(
        baseArmXZ * (1 + lScaleBoost),
        baseArmY * (1 + lScaleBoost * 1.15),
        baseArmXZ * (1 + lScaleBoost),
      );
      rightArm.scale.set(baseArmXZ, baseArmY, baseArmXZ);

      const breathe = Math.sin(time * 6.5) * 0.03;
      body.position.y =
        breathe +
        (scareTime < 1.42
          ? Math.sin(time * 48) * 0.055
          : Math.sin(time * 16) * 0.02 * (1 - followEase));
      body.rotation.set(bodyRx, bodyRy, bodyRz);

      // Sharp vicious head snaps during scream; locks glaring downward after slap
      const snapJerk = Math.tanh(Math.sin(time * 24) * 3.2);
      head.rotation.x =
        scareTime < 1.42
          ? Math.sin(time * 44) * 0.07 - 0.04
          : 0.16 * followEase + Math.sin(time * 14) * 0.03;
      head.rotation.z =
        scareTime < 1.42
          ? snapJerk * 0.14 + Math.cos(time * 31) * 0.06
          : -0.08 * followEase + Math.sin(time * 12) * 0.04;
      head.rotation.y =
        scareTime < 0.92
          ? Math.sin(time * 34) * 0.11 + Math.cos(time * 17) * 0.05
          : scareTime < 1.24
          ? 0.28 * windupEase // keep eyes dead-locked on camera while shoulder coils back!
          : scareTime < 1.42
          ? 0.28 - strikeWhip * 0.56
          : -0.14 * (1 - followEase);

      // Unnaturally wide screaming jaw ripping open with violent chatter
      const jawOpen = scareTime < 1.48 ? 1.0 : 0.42 + (1 - followEase) * 0.45;
      humanJawGroup.rotation.x = (0.94 + Math.sin(time * 46) * 0.12) * jawOpen;
      jawGroup.rotation.x = (1.1 + Math.sin(time * 42) * 0.14) * jawOpen;
    } else {
      leftArm.scale.set(baseArmXZ, baseArmY, baseArmXZ);
      rightArm.scale.set(baseArmXZ, baseArmY, baseArmXZ);
      leftArm.rotation.x = isScare
        ? -1.85 + Math.sin(time * 38) * 0.22
        : lunge > 0.5
        ? -1.45 - lunge * 0.3 + Math.sin(time * 28) * 0.14
        : -legSwing * 0.7 - (chasing ? 0.45 : 0.14) - transformAmt * 0.38;
      leftArm.rotation.y = 0;
      rightArm.rotation.x = isScare
        ? -2.02 + Math.cos(time * 41) * 0.24
        : lunge > 0
        ? -1.75 - lunge * 0.48 + Math.sin(time * 32) * 0.12
        : legSwing * 0.52 - (chasing ? 0.78 : 0.25) - transformAmt * 0.3;
      rightArm.rotation.y = 0;
      // Pull both arms slightly INWARD during jumpscare as if lunging straight at your throat!
      rightArm.rotation.z = isScare
        ? 0.22 + Math.sin(time * 35) * 0.1
        : -(0.08 + transformAmt * 0.26);
      leftArm.rotation.z = isScare
        ? -0.22 + Math.cos(time * 33) * 0.1
        : 0.08 + transformAmt * 0.26;

      const breathe = Math.sin(time * (chasing ? 5.6 : 2.3)) * 0.025;
      const bob =
        Math.abs(Math.cos(phase)) * (0.085 + transformAmt * 0.05) * moveFactor + breathe;
      body.position.y = bob + (isScare ? Math.sin(time * 44) * 0.045 : 0);
      body.rotation.x = (chasing ? 0.24 : stalking ? 0.21 : 0.08) + transformAmt * 0.16 + lunge * (isScare ? 0.3 : 0.22);
      body.rotation.y = 0;
      body.rotation.z = isScare
        ? Math.sin(time * 39) * 0.09
        : Math.sin(phase) * (0.045 + transformAmt * 0.04) * moveFactor;

      // Keep Denis's face locked tightly toward camera during jumpscare or stalk stare with predatory tilt
      head.rotation.x = isScare
        ? Math.sin(time * 42) * 0.055 - 0.02
        : stalking
        ? -0.09 + Math.sin(time * 4.5) * 0.02
        : 0;
      head.rotation.z = isScare
        ? Math.sin(time * 36) * 0.1 + Math.cos(time * 21) * 0.045
        : stalking
        ? 0.24 + Math.sin(time * 2.4) * 0.04
        : transformAmt < 0.5
        ? Math.sin(time * 2.8) * 0.22
        : Math.sin(time * 9.5) * 0.14;
      head.rotation.y = isScare
        ? Math.sin(time * 33) * 0.08 + Math.cos(time * 19) * 0.035
        : stalking
        ? Math.sin(time * 5.2) * 0.03
        : chasing
        ? Math.sin(time * 14) * 0.06
        : Math.sin(time * 1.8) * 0.4;

      // Both human & monster jaws rip unnaturally wide with frenetic scream chatter during jumpscare!
      humanJawGroup.rotation.x = isScare
        ? 0.78 + Math.sin(time * 42) * 0.1
        : chasing
        ? 0.32 + Math.sin(time * 10) * 0.06
        : stalking
        ? 0.2 + Math.sin(time * 6) * 0.03
        : 0.08 + Math.sin(time * 2.5) * 0.03;
      jawGroup.rotation.x = isScare
        ? 0.94 + Math.sin(time * 38) * 0.12
        : 0.48 + (chasing ? 0.42 : stalking ? 0.28 : 0.12) + Math.sin(time * 12) * 0.08;
    }

    // Controlled menacing ember glint (never blasts whitebloom over eyes & sculpted cheeks!)
    const targetHex = isScare
      ? transformAmt > 0.4
        ? 0xff2c0a
        : 0xff5a18
      : transformAmt > 0.4
      ? 0xff2808
      : chasing
      ? 0xff4214
      : 0xe86c28;
    visorMat.emissive.setHex(targetHex);
    visorMat.emissiveIntensity = isScare
      ? 4.6 + Math.sin(time * 34) * 0.9
      : (chasing || transformAmt > 0.5 ? 3.6 : 3.05) + Math.sin(time * 12) * 0.45;
    eyeBallMat.emissiveIntensity = isScare ? 1.15 : 0.72;
    visorLight.color.setHex(targetHex);
    visorLight.intensity = isScare ? 3.2 : transformAmt > 0.5 ? 4.2 : chasing ? 2.8 : 1.5;
    visorGlow.color.setHex(targetHex);
    visorGlow.intensity = isScare ? 2.2 : transformAmt > 0.5 ? 2.2 : chasing ? 1.5 : 1.0;
    beamMat.uniforms.uColor.value.setHex(targetHex);
    beamMat.uniforms.uOpacity.value = 0.0;
    beamCone.visible = false;

    // Restrained smoldering sternum glow (not blinding neon orange!)
    coreMat.emissiveIntensity = isScare ? 2.1 + Math.sin(time * 18) * 0.6 : 1.45 + Math.sin(time * 8.5) * 0.45;
    fleshMat.emissiveIntensity = isScare ? 0.24 + Math.sin(time * 14) * 0.08 : 0.14 + Math.sin(time * 5.2) * 0.06;
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    visorMat,
    visorLight,
    visorGlow,
    beamCone,
    beamMat,
    setTransform,
    setDefeated,
    updateAnimation,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
