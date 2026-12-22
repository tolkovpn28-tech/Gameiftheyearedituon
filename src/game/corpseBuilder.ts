import * as THREE from 'three';

export interface CorpseAssetContext {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  boneRemainMat: THREE.Material;
  corpseSkinMat: THREE.Material;
  corpseSuitBlueMat: THREE.Material;
  corpseSuitNavyMat: THREE.Material;
  driedStainMat: THREE.Material;
  fallenHatMat: THREE.Material;
  socketDarkMat: THREE.Material;
  rubberMat: THREE.Material;
  steelDarkMat: THREE.Material;
  steelRustedMat: THREE.Material;
  brassMat: THREE.Material;
}

/**
 * Shared solid-looking Soviet hard hat with crest stiffening rib, rim brim,
 * and dark inner suspension band (prevents hollow back-face artifacts).
 */
function buildDetailedHardHat(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, fallenHatMat, rubberMat, steelDarkMat, brassMat } = ctx;
  const hat = new THREE.Group();
  const dome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    fallenHatMat,
  );
  dome.scale.set(0.96, 0.92, 1.06);
  const brim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.162, 0.017, 7, 22)), fallenHatMat);
  brim.rotation.x = Math.PI / 2;
  brim.scale.set(1.0, 1.12, 0.7);
  const crest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.032, 0.25)), fallenHatMat);
  crest.position.set(0, 0.138, 0);
  // Hairline impact crack groove across the crest rib
  const crack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.008, 0.008)), steelDarkMat);
  crack.position.set(0, 0.15, 0.035);
  crack.rotation.y = 0.42;
  // Front headlamp mounting bracket
  const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.036, 0.022)), steelDarkMat);
  bracket.position.set(0, 0.068, 0.158);
  const bracketLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.008, 0.028)), steelDarkMat);
  bracketLip.position.set(0, 0.052, 0.162);
  const liner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.014, 6, 18)), rubberMat);
  liner.rotation.x = Math.PI / 2;
  liner.position.set(0, 0.024, 0);
  // Sweatband suspension rivets around shell perimeter
  const rivetGeo = trackGeo(new THREE.SphereGeometry(0.0065, 6, 5));
  for (const [rx, rz] of [
    [-0.142, 0.068],
    [0.142, 0.068],
    [-0.14, -0.072],
    [0.14, -0.072],
  ] as const) {
    const rivet = new THREE.Mesh(rivetGeo, brassMat);
    rivet.position.set(rx, 0.032, rz);
    hat.add(rivet);
  }
  hat.add(dome, brim, crest, crack, bracket, bracketLip, liner);
  return hat;
}

/**
 * Cast Soviet open-jaw pipe wrench (replaces plain box prop).
 */
function buildOpenJawWrench(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, steelRustedMat, steelDarkMat, brassMat } = ctx;
  const w = new THREE.Group();
  const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.02, 0.3)), steelRustedMat);
  // I-beam recessed web ribs along handle edges
  for (const s of [-1, 1]) {
    const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.026, 0.25)), steelDarkMat);
    flange.position.set(s * 0.016, 0, -0.01);
    w.add(flange);
  }
  const headBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.026, 0.055)), steelDarkMat);
  headBase.position.set(0, 0, 0.155);
  // Knurled brass adjuster collar at base of jaw housing
  const adjuster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.028, 12)), brassMat);
  adjuster.rotation.z = Math.PI / 2;
  adjuster.position.set(0.016, 0, 0.132);
  for (const s of [-1, 1]) {
    const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.028, 0.058)), steelDarkMat);
    jaw.position.set(s * 0.026, 0, 0.195);
    jaw.rotation.y = s * -0.18;
    w.add(jaw);
    // Serrated grip teeth inside each jaw face
    for (let t = 0; t < 3; t++) {
      const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.005, 0.022, 0.008)), steelRustedMat);
      tooth.position.set(s * 0.014, 0, 0.182 + t * 0.016);
      w.add(tooth);
    }
  }
  const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.02, 0.006, 5, 10)), steelRustedMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0, -0.155);
  w.add(handle, headBase, adjuster, ring);
  return w;
}

/**
 * Stepped metal industrial flashlight (replaces plain bare cylinder).
 */
function buildDroppedFlashlight(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, steelDarkMat, steelRustedMat, rubberMat, brassMat } = ctx;
  const fl = new THREE.Group();
  const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.17, 12)), steelDarkMat);
  barrel.rotation.z = Math.PI / 2;
  // Rubberized grip bands along barrel
  for (const gx of [-0.052, -0.024, 0.004]) {
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.0245, 0.0032, 6, 14)), rubberMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = gx;
    fl.add(band);
  }
  // Machined cooling heat-sink rings behind flared head
  for (let f = 0; f < 3; f++) {
    const fin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03 + f * 0.0025, 0.03 + f * 0.0025, 0.006, 14)), steelDarkMat);
    fin.rotation.z = Math.PI / 2;
    fin.position.x = 0.068 + f * 0.01;
    fl.add(fin);
  }
  const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.028, 0.065, 14)), steelRustedMat);
  head.rotation.z = Math.PI / 2;
  head.position.x = 0.11;
  // Concave reflector dish & glass lens face
  const reflector = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.024, 14, 1, true)), brassMat);
  reflector.rotation.z = Math.PI / 2;
  reflector.position.x = 0.132;
  const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.035, 14)), steelDarkMat);
  lens.rotation.y = Math.PI / 2;
  lens.position.x = 0.143;
  const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.04, 0.006, 6, 14)), rubberMat);
  bezel.rotation.y = Math.PI / 2;
  bezel.position.x = 0.143;
  const btn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.012, 0.016)), rubberMat);
  btn.position.set(0.04, 0.025, 0);
  const tail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.026, 12)), rubberMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.095;
  const lanyardLoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.016, 0.003, 6, 12)), rubberMat);
  lanyardLoop.position.set(-0.112, 0, 0);
  lanyardLoop.rotation.y = Math.PI / 2;
  fl.add(barrel, head, reflector, lens, bezel, btn, tail, lanyardLoop);
  return fl;
}

/**
 * Anatomically richer horror skull with brow ridge, orbital rim arches, cheekbones,
 * nasal cavity, sculpted hinged jaw & upper/lower teeth.
 */
export function buildDetailedSkull(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, boneRemainMat, socketDarkMat } = ctx;
  const sk = new THREE.Group();

  // Vaulted cranium + sagittal suture ridge & temporal hollows
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.122, 18, 16)), boneRemainMat);
  cranium.scale.set(0.86, 0.98, 1.08);
  sk.add(cranium);
  const suture = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.008, 0.17)), socketDarkMat);
  suture.position.set(0, 0.116, -0.008);
  suture.rotation.x = 0.12;
  sk.add(suture);

  // Heavy supraorbital brow ridge, temporal hollows & zygomatic cheekbones/arches
  const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.145, 0.028, 0.055)), boneRemainMat);
  brow.position.set(0, 0.045, 0.098);
  sk.add(brow);
  for (const s of [-1, 1]) {
    const temple = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.048, 0.068)), socketDarkMat);
    temple.position.set(s * 0.096, 0.026, 0.022);
    temple.rotation.y = s * 0.15;
    sk.add(temple);

    const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.068)), boneRemainMat);
    cheek.position.set(s * 0.068, -0.018, 0.078);
    cheek.rotation.y = s * 0.35;
    const zygomaticArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.018, 0.078)), boneRemainMat);
    zygomaticArch.position.set(s * 0.088, -0.014, 0.036);
    zygomaticArch.rotation.y = s * -0.18;
    sk.add(cheek, zygomaticArch);

    // Deep sunken dark orbital sockets with bony rim rings
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.029, 10, 8)), socketDarkMat);
    eye.position.set(s * 0.041, 0.012, 0.104);
    eye.scale.set(1.06, 0.88, 0.65);
    const orbitRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.031, 0.006, 6, 12)), boneRemainMat);
    orbitRim.position.set(s * 0.041, 0.012, 0.11);
    orbitRim.scale.set(1.08, 0.92, 0.8);
    sk.add(eye, orbitRim);
  }

  // Piriform nasal cavity with central bony septum
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.046, 4)), socketDarkMat);
  nose.position.set(0, -0.025, 0.118);
  nose.rotation.x = Math.PI * 0.48;
  const septum = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.004, 0.034, 0.018)), boneRemainMat);
  septum.position.set(0, -0.028, 0.115);
  sk.add(nose, septum);

  // Maxilla (upper jaw) + weathered varied upper teeth row
  const maxilla = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.096, 0.036, 0.062)), boneRemainMat);
  maxilla.position.set(0, -0.054, 0.088);
  sk.add(maxilla);
  for (let t = -2; t <= 2; t++) {
    const h = 0.016 + ((t + 2) % 2) * 0.004;
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.013, h, 0.01)), boneRemainMat);
    tooth.position.set(t * 0.016, -0.076, 0.116 - Math.abs(t) * 0.005);
    tooth.rotation.z = t * 0.05;
    sk.add(tooth);
  }

  // Slightly slack/ajar mandible (lower jaw) + varied lower teeth
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.065, 0.025);
  jawGroup.rotation.x = 0.24;
  const chin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.094, 0.032, 0.072)), boneRemainMat);
  chin.position.set(0, -0.032, 0.068);
  jawGroup.add(chin);
  for (const s of [-1, 1]) {
    const ramus = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.056, 0.048)), boneRemainMat);
    ramus.position.set(s * 0.052, -0.012, 0.028);
    ramus.rotation.x = -0.3;
    jawGroup.add(ramus);
  }
  for (let t = -2; t <= 2; t++) {
    if (t === 1) continue; // missing tooth for weathered horror realism
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.015 + (t === 0 ? 0.003 : 0), 0.01)), boneRemainMat);
    tooth.position.set(t * 0.015, -0.012, 0.098 - Math.abs(t) * 0.005);
    tooth.rotation.z = -t * 0.06;
    jawGroup.add(tooth);
  }
  sk.add(jawGroup);

  return sk;
}

function buildHandBones(ctx: CorpseAssetContext, side: number): THREE.Group {
  const { trackGeo, boneRemainMat } = ctx;
  const hg = new THREE.Group();
  const wrist = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.018, 0.032)), boneRemainMat);
  wrist.position.z = -0.01;
  hg.add(wrist);
  for (let f = -1.5; f <= 1.5; f += 1) {
    const fx = f * 0.015;
    const meta = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0065, 0.006, 0.044, 5)), boneRemainMat);
    meta.rotation.x = Math.PI / 2;
    meta.position.set(fx, 0, 0.02);
    const knuckle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0085, 6, 5)), boneRemainMat);
    knuckle.position.set(fx, 0, 0.044);
    const finger = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.0045, 0.054, 5)), boneRemainMat);
    finger.rotation.x = Math.PI / 2 + 0.34;
    finger.position.set(fx, -0.012, 0.068);
    hg.add(meta, knuckle, finger);
  }
  const thumb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.005, 0.048, 5)), boneRemainMat);
  thumb.rotation.set(Math.PI / 2, 0, -side * 0.65);
  thumb.position.set(side * 0.04, 0, 0.022);
  hg.add(thumb);
  return hg;
}

function buildRibcageAndSpine(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, boneRemainMat } = ctx;
  const torso = new THREE.Group();

  // Individual stacked vertebrae discs with dorsal spinous processes
  for (let v = 0; v < 9; v++) {
    const y = -0.22 + v * 0.062;
    const zCurve = -0.04 + Math.sin((v / 8) * Math.PI) * -0.025;
    const vert = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032 - v * 0.001, 0.034 - v * 0.001, 0.042, 8)),
      boneRemainMat,
    );
    vert.position.set(0, y, zCurve);
    const spinous = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.022, 0.046)), boneRemainMat);
    spinous.position.set(0, y - 0.006, zCurve - 0.042);
    spinous.rotation.x = 0.35;
    torso.add(vert, spinous);
  }

  // Flat sternum plate at front of chest
  const sternum = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.22, 0.018)), boneRemainMat);
  sternum.position.set(0, 0.14, 0.145);
  sternum.rotation.x = 0.08;
  torso.add(sternum);

  // 7 pairs of anatomically tapered curved ribs + costochondral sternum joints
  for (let r = 0; r < 7; r++) {
    const y = -0.04 + r * 0.048;
    const radius = 0.155 - Math.abs(r - 3.2) * 0.014;
    const rib = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius, 0.013, 6, 16, Math.PI * 1.56)),
      boneRemainMat,
    );
    rib.position.set(0, y, 0.022);
    rib.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI * 0.72);
    torso.add(rib);
    if (r >= 2 && r <= 6) {
      for (const s of [-1, 1]) {
        const joint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 5)), boneRemainMat);
        joint.position.set(s * 0.032, y + 0.02, 0.142);
        torso.add(joint);
      }
    }
  }

  // Clavicles (collarbones) & angled shoulder blades
  for (const s of [-1, 1]) {
    const clav = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.21, 6)), boneRemainMat);
    clav.rotation.z = Math.PI / 2 + s * 0.16;
    clav.rotation.y = s * 0.2;
    clav.position.set(s * 0.12, 0.28, 0.085);
    torso.add(clav);

    const scapula = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.018)), boneRemainMat);
    scapula.position.set(s * 0.11, 0.18, -0.085);
    scapula.rotation.z = s * 0.25;
    torso.add(scapula);
  }

  return torso;
}

function buildSculptedPelvis(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, boneRemainMat } = ctx;
  const p = new THREE.Group();
  const sacrum = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.11, 0.09)), boneRemainMat);
  p.add(sacrum);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.06, 0.04, 10)), boneRemainMat);
    wing.rotation.set(Math.PI / 2 + 0.35, 0, s * 0.45);
    wing.position.set(s * 0.11, 0.02, 0.03);
    p.add(wing);
  }
  return p;
}

function buildBoot(ctx: CorpseAssetContext, scale = 1): THREE.Group {
  const { trackGeo, rubberMat, steelDarkMat, brassMat } = ctx;
  const b = new THREE.Group();
  b.scale.setScalar(scale);
  const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.036, 0.27)), rubberMat);
  sole.position.set(0, 0.018, 0.03);
  // Molded lugged tread bars along outsole
  for (let lt = 0; lt < 5; lt++) {
    const lug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.012, 0.022)), steelDarkMat);
    lug.position.set(0, 0.008, -0.075 + lt * 0.056);
    b.add(lug);
  }
  const heel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.118, 0.046, 0.085)), rubberMat);
  heel.position.set(0, 0.023, -0.06);
  const vamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.116, 0.088, 0.145)), rubberMat);
  vamp.position.set(0, 0.072, 0.045);
  const toe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 10, 8)), rubberMat);
  toe.scale.set(0.95, 0.72, 1.08);
  toe.position.set(0, 0.066, 0.115);
  // Reinforced rubber toe bumper cap
  const bumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.104, 0.03, 0.028)), steelDarkMat);
  bumper.position.set(0, 0.042, 0.168);
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.068, 0.24, 10)), rubberMat);
  shaft.position.set(0, 0.17, -0.025);
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.064, 0.01, 6, 12)), rubberMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.285, -0.025);
  // Leather lacing & brass eyelets on front vamp/shaft
  for (let l = 0; l < 3; l++) {
    const ly = 0.13 + l * 0.042;
    const lz = 0.042 - l * 0.004;
    const lace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.064, 0.008, 0.01)), steelDarkMat);
    lace.position.set(0, ly, lz);
    lace.rotation.z = l % 2 === 0 ? 0.16 : -0.16;
    b.add(lace);
    for (const s of [-1, 1]) {
      const eyelet = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.006, 0.0022, 5, 8)), brassMat);
      eyelet.position.set(s * 0.03, ly, lz + 0.004);
      b.add(eyelet);
    }
  }
  b.add(sole, heel, vamp, toe, bumper, shaft, collar);
  return b;
}

/**
 * Detailed slumped worker skeleton with full ribcage, paired forearm/shin bones,
 * tattered coveralls belt, brass buckle, leather kirza boots, open-jaw wrench & solid hard hat.
 */
export function buildDetailedSlumpedSkeleton(
  ctx: CorpseAssetContext,
  withHat = true,
): THREE.Group {
  const { trackGeo, boneRemainMat, corpseSuitBlueMat, brassMat } = ctx;
  const g = new THREE.Group();

  const pelvis = buildSculptedPelvis(ctx);
  pelvis.position.set(0, 0.12, 0);
  g.add(pelvis);

  // Tattered cloth waist rag & leather belt with brass buckle
  const rag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.2)), corpseSuitBlueMat);
  rag.position.set(0, 0.14, 0.01);
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.048, 0.025)), brassMat);
  buckle.position.set(0, 0.18, 0.115);
  g.add(rag, buckle);

  const upper = buildRibcageAndSpine(ctx);
  upper.position.set(0, 0.42, -0.05);
  upper.rotation.set(0.28, 0.06, -0.06);
  g.add(upper);

  const sk = buildDetailedSkull(ctx);
  sk.position.set(0.05, 0.78, 0.06);
  sk.rotation.set(0.46, -0.34, 0.3);
  g.add(sk);

  for (const s of [-1, 1]) {
    const femur = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.02, 0.44, 8)), boneRemainMat);
    femur.position.set(s * 0.13, 0.09, 0.22);
    femur.rotation.set(Math.PI / 2 - 0.12, s * 0.2, 0);
    g.add(femur);
    const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), boneRemainMat);
    knee.position.set(s * 0.175, 0.1, 0.42);
    g.add(knee);

    const tibia = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.019, 0.016, 0.39, 7)), boneRemainMat);
    tibia.position.set(s * 0.2, 0.065, 0.59);
    tibia.rotation.set(Math.PI / 2, -s * 0.12, 0);
    const fibula = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.008, 0.37, 6)), boneRemainMat);
    fibula.position.set(s * 0.228, 0.062, 0.59);
    fibula.rotation.set(Math.PI / 2, -s * 0.12, 0);
    g.add(tibia, fibula);

    const boot = buildBoot(ctx, 0.96);
    boot.position.set(s * 0.23, 0, 0.78);
    boot.rotation.set(0.18, s * 0.28, s * 0.14);
    g.add(boot);

    const humerus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.016, 0.32, 7)), boneRemainMat);
    humerus.position.set(s * 0.235, 0.46, 0.02);
    humerus.rotation.set(0.28, 0, -s * 0.38);
    const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.011, 0.28, 6)), boneRemainMat);
    forearm.position.set(s * 0.31, 0.22, 0.12);
    forearm.rotation.set(1.12, 0, -s * 0.22);
    const ulna = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.008, 0.26, 6)), boneRemainMat);
    ulna.position.set(s * 0.328, 0.21, 0.12);
    ulna.rotation.set(1.12, 0, -s * 0.22);
    const hand = buildHandBones(ctx, s);
    hand.position.set(s * 0.34, 0.06, 0.24);
    hand.rotation.set(0.15, s * 0.4, 0);
    g.add(humerus, forearm, ulna, hand);
  }

  // Dropped open-jaw pipe wrench beside right bony hand
  const wrench = buildOpenJawWrench(ctx);
  wrench.position.set(0.46, 0.018, 0.28);
  wrench.rotation.y = 0.65;
  g.add(wrench);

  if (withHat) {
    const hat = buildDetailedHardHat(ctx);
    hat.position.set(0.56, 0.11, 0.08);
    hat.rotation.set(Math.PI * 0.92, 0.72, 0.24);
    g.add(hat);
  }

  return g;
}

/**
 * Detailed hanging chained skeleton with full anatomy & rusted wrist shackle irons.
 */
export function buildDetailedHangingSkeleton(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, boneRemainMat, steelRustedMat, steelDarkMat } = ctx;
  const hg = new THREE.Group();

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.022, 7, 14)), steelRustedMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.36, 0);
  hg.add(collar);

  const sk = buildDetailedSkull(ctx);
  sk.position.set(0, 0.52, 0.05);
  sk.rotation.set(0.42, 0.15, 0.22);
  hg.add(sk);

  const torso = buildRibcageAndSpine(ctx);
  torso.position.set(0, 0.08, 0);
  hg.add(torso);

  const pelvis = buildSculptedPelvis(ctx);
  pelvis.position.set(0, -0.22, 0);
  hg.add(pelvis);

  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.023, 0.018, 0.44, 7)), boneRemainMat);
    leg.position.set(s * 0.11, -0.46, 0);
    leg.rotation.z = s * 0.06;
    const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.014, 0.4, 7)), boneRemainMat);
    shin.position.set(s * 0.13, -0.86, 0.02);
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.014, 0.34, 6)), boneRemainMat);
    arm.position.set(s * 0.22, 0.14, 0.02);
    arm.rotation.z = s * 0.18;
    const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.011, 0.3, 6)), boneRemainMat);
    forearm.position.set(s * 0.27, -0.14, 0.04);
    const shackle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.042, 0.012, 6, 10)), steelDarkMat);
    shackle.rotation.x = Math.PI / 2;
    shackle.position.set(s * 0.27, -0.26, 0.04);
    const hand = buildHandBones(ctx, s);
    hand.position.set(s * 0.27, -0.32, 0.04);
    hand.rotation.x = Math.PI / 2;
    hg.add(leg, shin, arm, forearm, shackle, hand);
  }

  return hg;
}

function buildDetailedHead(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, corpseSkinMat, socketDarkMat } = ctx;
  const h = new THREE.Group();
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.142, 16, 14)), corpseSkinMat);
  cranium.scale.set(0.88, 1.05, 1.04);
  h.add(cranium);
  const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.118, 0.072, 0.115)), corpseSkinMat);
  jaw.position.set(0, -0.088, 0.042);
  h.add(jaw);
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.052, 5)), corpseSkinMat);
  nose.position.set(0, -0.006, 0.145);
  nose.rotation.x = Math.PI * 0.42;
  h.add(nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.056, 0.036)), corpseSkinMat);
    ear.position.set(s * 0.125, 0.005, -0.005);
    h.add(ear);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), socketDarkMat);
    eye.position.set(s * 0.044, 0.024, 0.128);
    h.add(eye);
  }
  const mouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.058, 0.022, 0.018)), socketDarkMat);
  mouth.position.set(0, -0.075, 0.104);
  h.add(mouth);
  return h;
}

function buildFleshedHand(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, corpseSkinMat } = ctx;
  const hg = new THREE.Group();
  const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.032, 0.082)), corpseSkinMat);
  hg.add(palm);
  for (let f = -1.5; f <= 1.5; f += 1) {
    const knuckle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 6, 6)), corpseSkinMat);
    knuckle.position.set(f * 0.019, 0.002, 0.042);
    const finger = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.009, 0.052, 4, 6)), corpseSkinMat);
    finger.rotation.x = Math.PI / 2 + 0.28;
    finger.position.set(f * 0.019, -0.008, 0.07);
    hg.add(knuckle, finger);
  }
  const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.01, 0.04, 4, 6)), corpseSkinMat);
  thumb.rotation.set(Math.PI / 2, 0, -0.6);
  thumb.position.set(0.05, 0, 0.018);
  hg.add(thumb);
  return hg;
}

/**
 * Detailed dead CNC / factory operator slumped forward across a steel shop stool.
 */
export function buildDetailedOperatorCorpse(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, corpseSuitBlueMat, steelDarkMat, steelRustedMat, brassMat, rubberMat } = ctx;
  const op = new THREE.Group();

  // Shop stool with cushioned rim
  const stoolSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 18)), steelDarkMat);
  stoolSeat.position.y = 0.52;
  const seatRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.238, 0.014, 6, 18)), rubberMat);
  seatRim.rotation.x = Math.PI / 2;
  seatRim.position.y = 0.52;
  op.add(stoolSeat, seatRim);
  for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.52, 7)), steelRustedMat);
    leg.position.set(lx, 0.26, lz);
    const ferrule = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.028, 8)), rubberMat);
    ferrule.position.set(lx, 0.014, lz);
    op.add(leg, ferrule);
  }
  // Cross-braces tying stool legs together
  for (const rotY of [Math.PI / 4, -Math.PI / 4]) {
    const brace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.39, 6)), steelRustedMat);
    brace.rotation.set(0, rotY, Math.PI / 2);
    brace.position.y = 0.24;
    op.add(brace);
  }
  const footRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.012, 6, 18)), steelDarkMat);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.18;
  op.add(footRing);

  // Seated legs & cuffed trousers with detailed kirza boots
  for (const s of [-1, 1]) {
    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.095, 0.34, 7, 12)), corpseSuitBlueMat);
    thigh.position.set(s * 0.14, 0.57, 0.18);
    thigh.rotation.x = Math.PI / 2 - 0.18;
    const shin = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.076, 0.36, 7, 12)), corpseSuitBlueMat);
    shin.position.set(s * 0.16, 0.26, 0.36);
    shin.rotation.x = 0.15;
    const boot = buildBoot(ctx, 1.0);
    boot.position.set(s * 0.16, 0, 0.44);
    op.add(thigh, shin, boot);
  }

  // Quilted Soviet coveralls torso + leather tool belt, buckle, pockets & collar
  const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.215, 0.4, 8, 16)), corpseSuitBlueMat);
  torso.position.set(0.02, 0.89, 0.24);
  torso.rotation.set(1.08, 0, -0.16);
  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.024, 6, 16)), rubberMat);
  belt.position.set(0.01, 0.72, 0.06);
  belt.rotation.x = Math.PI / 2 + 0.5;
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.048, 0.028)), brassMat);
  buckle.position.set(0.01, 0.68, 0.24);
  const pouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.11, 0.06)), rubberMat);
  pouch.position.set(-0.21, 0.74, 0.12);
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.028, 6, 14)), corpseSuitBlueMat);
  collar.position.set(0.06, 0.99, 0.47);
  collar.rotation.x = 0.95;
  // Chest pocket + clipped steel pen
  const chestPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.092, 0.105, 0.024)), corpseSuitBlueMat);
  chestPocket.position.set(-0.095, 0.94, 0.42);
  chestPocket.rotation.x = 1.08;
  const pocketPen = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6)), brassMat);
  pocketPen.position.set(-0.075, 0.985, 0.435);
  pocketPen.rotation.set(1.08, 0, -0.2);
  op.add(torso, belt, buckle, pouch, collar, chestPocket, pocketPen);

  // Detailed slumped head with jawline, nose, sunken eyes & ears
  const head = buildDetailedHead(ctx);
  head.position.set(0.09, 1.02, 0.61);
  head.rotation.set(0.35, 0.62, -0.52);
  op.add(head);

  // Arms + cuffed coverall sleeves + fleshed hands with distinct fingers + open-jaw wrench clutched
  const lArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.46, 6, 10)), corpseSuitBlueMat);
  lArm.position.set(-0.24, 0.68, 0.32);
  lArm.rotation.set(0.22, 0, 0.32);
  const lCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.014, 6, 12)), rubberMat);
  lCuff.position.set(-0.32, 0.46, 0.39);
  lCuff.rotation.set(Math.PI / 2 + 0.22, 0, 0.32);
  const lHand = buildFleshedHand(ctx);
  lHand.position.set(-0.34, 0.41, 0.41);
  lHand.rotation.set(0.85, 0.3, 0.25);

  const rArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.44, 6, 10)), corpseSuitBlueMat);
  rArm.position.set(0.22, 0.98, 0.48);
  rArm.rotation.set(1.42, -0.2, 0);
  const rCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.014, 6, 12)), rubberMat);
  rCuff.position.set(0.28, 1.03, 0.69);
  rCuff.rotation.set(0.15, -0.2, 0);
  const rHand = buildFleshedHand(ctx);
  rHand.position.set(0.29, 1.04, 0.74);
  rHand.rotation.set(0.2, -0.3, 0);
  op.add(lCuff, rCuff);

  const wrench = buildOpenJawWrench(ctx);
  wrench.position.set(0.34, 1.02, 0.78);
  wrench.rotation.set(0.1, 0.45, 0.2);

  // Solid yellow worker hard hat rolled onto floor next to stool
  const hat = buildDetailedHardHat(ctx);
  hat.position.set(0.68, 0.14, 0.32);
  hat.rotation.set(Math.PI * 0.92, 1.15, 0.24);
  op.add(lArm, lHand, rArm, rHand, wrench, hat);

  return op;
}

/**
 * Detailed dead security guard slumped against South Lobby floor with cap, belt, holster & stepped flashlight.
 */
export function buildDetailedGuardCorpse(ctx: CorpseAssetContext): THREE.Group {
  const { trackGeo, corpseSuitNavyMat, rubberMat, brassMat } = ctx;
  const grd = new THREE.Group();

  const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.21, 0.44, 8, 14)), corpseSuitNavyMat);
  torso.position.set(0, 0.44, 0);
  torso.rotation.set(-0.34, 0, 0.12);
  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.215, 0.026, 6, 16)), rubberMat);
  belt.position.set(0, 0.26, 0.06);
  belt.rotation.x = Math.PI / 2 - 0.3;
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.048, 0.028)), brassMat);
  buckle.position.set(0, 0.26, 0.265);
  const holster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.17, 0.11)), rubberMat);
  holster.position.set(0.22, 0.2, 0.06);
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.028, 6, 14)), corpseSuitNavyMat);
  collar.position.set(-0.02, 0.68, -0.09);
  collar.rotation.x = 1.2;
  // Shoulder epaulettes + chest badge pin
  for (const s of [-1, 1]) {
    const ep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.022, 0.06)), brassMat);
    ep.position.set(s * 0.19, 0.65, -0.06);
    ep.rotation.z = s * -0.18;
    grd.add(ep);
  }
  const chestBadge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 6)), brassMat);
  chestBadge.rotation.x = Math.PI / 2 - 0.34;
  chestBadge.position.set(0.1, 0.56, 0.18);
  // Belt radio transceiver + stub whip antenna
  const radioBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.125, 0.042)), rubberMat);
  radioBody.position.set(-0.215, 0.28, 0.06);
  const radioAnt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.004, 0.005, 0.15, 6)), rubberMat);
  radioAnt.position.set(-0.232, 0.415, 0.055);
  // ID badge lanyard loop around neck + plastic pass card
  const lanyard = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.095, 0.005, 5, 16)), brassMat);
  lanyard.position.set(-0.01, 0.62, 0.05);
  lanyard.rotation.x = 0.85;
  const passCard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.072, 0.006)), ctx.boneRemainMat);
  passCard.position.set(-0.06, 0.49, 0.195);
  passCard.rotation.set(-0.34, 0.15, 0.1);
  grd.add(torso, belt, buckle, holster, collar, chestBadge, radioBody, radioAnt, lanyard, passCard);

  const head = buildDetailedHead(ctx);
  head.position.set(-0.04, 0.78, -0.09);
  head.rotation.set(0.42, 0.28, 0.55);
  grd.add(head);

  // Peaked uniform cap fallen off right next to guard's shoulder
  const capCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.125, 0.075, 16)), corpseSuitNavyMat);
  capCrown.position.set(0.44, 0.042, -0.18);
  capCrown.rotation.z = 0.12;
  const capBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.126, 0.012, 6, 16)), rubberMat);
  capBand.rotation.x = Math.PI / 2;
  capBand.position.set(0.44, 0.02, -0.18);
  // Braided brass chin-cord across cap front
  const chinCord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.129, 0.0055, 5, 14, Math.PI * 0.9)), brassMat);
  chinCord.position.set(0.44, 0.028, -0.17);
  chinCord.rotation.set(Math.PI / 2 - 0.1, 0, Math.PI * 0.05);
  const capVisor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.015, 0.1)), rubberMat);
  capVisor.position.set(0.44, 0.016, -0.05);
  capVisor.rotation.x = 0.12;
  const badge = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 8, 8)), brassMat);
  badge.position.set(0.44, 0.06, -0.06);
  grd.add(capCrown, capBand, chinCord, capVisor, badge);

  // Dropped stepped metal flashlight resting near hand
  const flBody = buildDroppedFlashlight(ctx);
  flBody.rotation.y = 0.55;
  flBody.position.set(-0.48, 0.036, 0.34);
  grd.add(flBody);

  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.092, 0.58, 7, 12)), corpseSuitNavyMat);
    leg.position.set(s * 0.15, 0.11, 0.35);
    leg.rotation.set(Math.PI / 2, s * 0.18, 0);
    const boot = buildBoot(ctx, 1.0);
    boot.position.set(s * 0.21, 0, 0.72);
    boot.rotation.set(0.22, s * 0.25, s * 0.15);
    const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.42, 6, 10)), corpseSuitNavyMat);
    arm.position.set(s * 0.29, 0.28, 0.08);
    arm.rotation.set(0.55, 0, s * 0.38);
    const cuffStripe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.008, 6, 12)), brassMat);
    cuffStripe.position.set(s * 0.36, 0.12, 0.2);
    cuffStripe.rotation.set(Math.PI / 2 + 0.55, 0, s * 0.38);
    const hand = buildFleshedHand(ctx);
    hand.position.set(s * 0.38, 0.06, 0.24);
    hand.rotation.set(0.1, s * 0.4, 0);
    grd.add(leg, boot, arm, cuffStripe, hand);
  }

  return grd;
}
