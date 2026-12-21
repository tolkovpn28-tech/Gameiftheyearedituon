import * as THREE from 'three';
import type { FactoryMaterialLibrary } from './materials';

export interface MachineAssetContext {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  signTextures: THREE.CanvasTexture[];
  mats: FactoryMaterialLibrary;
  machineGreenMat: THREE.Material;
  craneYellowMat: THREE.Material;
  chromeMat: THREE.Material;
  brassMat: THREE.Material;
  rubberMat: THREE.Material;
  valveRedMat: THREE.Material;
  copperMat: THREE.Material;
  gaugeFaceMat: THREE.Material;
  isSoftwareGl: boolean;
}

function createCncScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#071410';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#25704a';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 180);

  ctx.fillStyle = '#5effa8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ОЦ-13 ЧПУ · ПР.04', 16, 28);
  ctx.fillStyle = '#33bd74';
  ctx.font = '13px monospace';
  ctx.fillText('X: +142.80   G01', 16, 54);
  ctx.fillText('Y: -088.15   F420', 16, 74);
  ctx.fillText('Z: +024.40   S1850', 16, 94);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('СМЕН: 03:17  АВАРИЯ', 16, 122);
  ctx.fillStyle = '#279e5e';
  ctx.fillText('N0120 G90 X142.8 Y-88', 16, 148);
  ctx.fillText('N0130 M08 Z-14.0', 16, 166);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMachineLabelTexture(code: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1f22';
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#9aa199';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 72);
  ctx.fillStyle = '#d9cfb8';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(code, 128, 38);
  ctx.fillStyle = '#b98f46';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(subtitle, 128, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Full-scale enclosed CNC machining center (~3.5m × 2.3m × 2.8m tall)
 * Returns group + local bounding half-extents (hw, hd).
 */
export function buildCncCenter(ctx: MachineAssetContext): {
  group: THREE.Group;
  hw: number;
  hd: number;
} {
  const { trackGeo, trackMat, mats, machineGreenMat, craneYellowMat, chromeMat, rubberMat, valveRedMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  const cabPaint = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4846,
      roughness: 0.62,
      metalness: 0.38,
    }),
  );
  const cabCream = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b7e76,
      roughness: 0.68,
      metalness: 0.25,
    }),
  );
  const innerLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9de8ff,
      emissive: new THREE.Color(0x7fd8f0),
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  );
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f2410,
      emissive: new THREE.Color(0xff942e),
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  );
  const screenTex = createCncScreenTexture();
  ctx.signTextures.push(screenTex);
  const screenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: new THREE.Color(0x4be090),
      emissiveMap: screenTex,
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.1,
    }),
  );
  const badgeTex = createMachineLabelTexture('ОЦ-13 ЧПУ', 'ОБРАБАТ. ЦЕНТР · 380В');
  ctx.signTextures.push(badgeTex);
  const badgeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.48, metalness: 0.38 }),
  );
  const windowGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2d30,
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.42,
    }),
  );

  // Vibration leveling feet
  for (const fx of [-1.45, 0, 1.45]) {
    for (const fz of [-0.95, 0.95]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 10)), mats.steelDark);
      foot.position.set(fx, 0.07, fz);
      g.add(foot);
    }
  }

  // Heavy lower base casting + recessed coolant pan apron
  const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.82, 2.22)), mats.steelDark);
  base.position.set(0, 0.52, 0);
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = true;
  g.add(base);
  const hazardSkirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.52, 0.16, 2.28)), mats.hazard);
  hazardSkirt.position.set(0, 0.22, 0);
  g.add(hazardSkirt);

  // Rear vertical column & side structural enclosure panels (hollow chamber in front for realistic depth!)
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.88, 0.72)), cabPaint);
  backWall.position.set(0, 1.86, -0.74);
  backWall.castShadow = !isSoftwareGl;
  g.add(backWall);

  for (const sx of [-1.48, 1.48]) {
    const side = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 1.88, 1.42)), cabPaint);
    side.position.set(sx, 1.86, 0.34);
    side.castShadow = !isSoftwareGl;
    g.add(side);
  }
  const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.28, 2.26)), cabCream);
  roof.position.set(0, 2.74, 0.0);
  g.add(roof);

  // Illuminated interior machining chamber: steel bed, T-slot vise table, heavy spindle head & tool changer!
  const chamberBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.56, 0.08)), mats.steelRusted);
  chamberBack.position.set(0, 1.78, -0.36);
  g.add(chamberBack);
  const workTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.18, 0.78)), chromeMat);
  workTable.position.set(0, 1.15, 0.12);
  g.add(workTable);
  const workpiece = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.28, 0.44)), mats.steelDark);
  workpiece.position.set(-0.08, 1.38, 0.12);
  g.add(workpiece);
  const spindleBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 16)), machineGreenMat);
  spindleBody.position.set(0, 2.15, 0.1);
  g.add(spindleBody);
  const spindleNose = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.055, 0.34, 12)), chromeMat);
  spindleNose.position.set(0, 1.72, 0.1);
  g.add(spindleNose);
  // Tool-changer carousel drum tucked upper-left inside chamber
  const tcDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 14)), mats.steelDark);
  tcDrum.rotation.x = Math.PI / 2;
  tcDrum.position.set(-0.78, 2.18, -0.18);
  g.add(tcDrum);
  // Overhead interior chamber lamp strip
  const chamberLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.06, 0.12)), innerLampMat);
  chamberLamp.position.set(0, 2.52, 0.18);
  g.add(chamberLamp);

  // Twin sliding framed safety doors (one slightly ajar for eerie lived-in look!)
  for (const [dx, offsetZ, isOpen] of [[-0.62, 1.04, false], [0.58, 1.09, true]] as const) {
    const dg = new THREE.Group();
    dg.position.set(dx + (isOpen ? 0.28 : 0), 1.82, offsetZ);
    const frameBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.22, 0.08)), cabCream);
    frameBot.position.y = -0.78;
    const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.2, 0.08)), cabCream);
    frameTop.position.y = 0.78;
    const stL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.66, 0.08)), cabCream);
    stL.position.x = -0.56;
    const stR = stL.clone();
    stR.position.x = 0.56;
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.04, 1.38)), windowGlass);
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.42, 0.08)), chromeMat);
    handle.position.set(isOpen ? -0.46 : 0.46, -0.05, 0.06);
    dg.add(frameBot, frameTop, stL, stR, pane, handle);
    g.add(dg);
  }

  // Nameplate badge above doors
  const badge = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.36)), badgeMat);
  badge.position.set(0, 2.75, 1.14);
  g.add(badge);

  // Cantilevered swivel CNC control pendant with CRT screen & E-stop button
  const armBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.52, 8)), mats.steelDark);
  armBase.position.set(1.58, 2.52, 0.78);
  const armBoom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.09, 0.12)), mats.steelDark);
  armBoom.position.set(1.78, 2.28, 0.96);
  const pendant = new THREE.Group();
  pendant.position.set(1.92, 1.62, 1.04);
  pendant.rotation.y = -0.34;
  const pBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.96, 0.34)), cabCream);
  const pScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.52, 0.38)), screenMat);
  pScreen.position.set(0, 0.2, 0.175);
  const pKeys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.32, 0.04)), mats.steelDark);
  pKeys.position.set(0, -0.22, 0.17);
  const eStop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10)), valveRedMat);
  eStop.rotation.x = Math.PI / 2;
  eStop.position.set(0.2, -0.38, 0.195);
  const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 10)), rubberMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.18, -0.38, 0.19);
  pendant.add(pBox, pScreen, pKeys, eStop, dial);
  g.add(armBase, armBoom, pendant);

  // Side chip-auger conveyor chute sticking out right-rear
  const chipChute = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.42, 0.56)), mats.steelRusted);
  chipChute.position.set(-1.95, 0.62, -0.22);
  chipChute.rotation.z = -0.28;
  const chipBin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.52, 0.68)), mats.steelDark);
  chipBin.position.set(-2.12, 0.26, -0.22);
  g.add(chipChute, chipBin);

  // Roof oil-mist extractor tower + orange warning beacon pole
  const mistTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.38, 0.85, 14)), machineGreenMat);
  mistTower.position.set(-0.92, 3.25, -0.58);
  const mistDuct = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 10)), mats.steelDark);
  mistDuct.position.set(-0.92, 3.85, -0.58);
  const beaconPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.58, 8)), chromeMat);
  beaconPole.position.set(1.22, 3.12, 0.2);
  const beaconCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10)), beaconMat);
  beaconCap.position.set(1.22, 3.45, 0.2);
  g.add(mistTower, mistDuct, beaconPole, beaconCap);

  return { group: g, hw: 2.02, hd: 1.24 };
}

/**
 * Full-scale Soviet knee-type Vertical Milling Machine «6Р13» (~2.1m × 2.0m × 2.65m tall)
 */
export function buildVerticalMill(ctx: MachineAssetContext): {
  group: THREE.Group;
  hw: number;
  hd: number;
} {
  const { trackGeo, trackMat, mats, machineGreenMat, craneYellowMat, chromeMat, brassMat, valveRedMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.28, 2.05)), mats.steelDark);
  base.position.set(0, 0.14, 0);
  base.receiveShadow = true;
  g.add(base);

  // Heavy tapered vertical cast column
  const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 2.25, 1.05)), machineGreenMat);
  col.position.set(0, 1.38, -0.45);
  col.castShadow = !isSoftwareGl;
  g.add(col);
  // Side gearbox selector dials & speed chart plate
  const dialFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14)), ctx.gaugeFaceMat);
  dialFace.rotation.z = Math.PI / 2;
  dialFace.position.set(0.55, 1.65, -0.35);
  const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.36, 0.05)), chromeMat);
  lever.position.set(0.62, 1.72, -0.2);
  lever.rotation.x = 0.45;
  const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), valveRedMat);
  knob.position.set(0.62, 1.88, -0.12);
  g.add(dialFace, lever, knob);

  // Massive overhanging ram head
  const ram = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.56, 1.88)), machineGreenMat);
  ram.position.set(0, 2.38, 0.14);
  ram.castShadow = !isSoftwareGl;
  g.add(ram);
  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.72, 0.76)), mats.steelDark);
  head.position.set(0, 2.12, 0.85);
  g.add(head);
  const spindleMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 14)), mats.steelRusted);
  spindleMotor.position.set(0, 2.75, 0.52);
  g.add(spindleMotor);
  const quill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 12)), chromeMat);
  quill.position.set(0, 1.62, 0.85);
  const cutter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10)), brassMat);
  cutter.position.set(0, 1.32, 0.85);
  g.add(quill, cutter);

  // Heavy elevating knee bracket & vertical jack screw
  const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 10)), chromeMat);
  screw.position.set(0, 0.52, 0.48);
  const knee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.62, 0.96)), machineGreenMat);
  knee.position.set(0, 0.78, 0.36);
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.66)), mats.steelDark);
  saddle.position.set(0, 1.12, 0.52);
  // Long machined steel T-slot worktable
  const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.14, 0.52)), chromeMat);
  table.position.set(0, 1.24, 0.62);
  g.add(screw, knee, saddle, table);

  // Twin spoked cast-iron handwheels
  for (const hx of [-1.18, 1.18]) {
    const hw = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.025, 8, 14)), craneYellowMat);
    hw.rotation.y = Math.PI / 2;
    hw.position.set(hx, 1.22, 0.62);
    g.add(hw);
  }
  const frontWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.028, 8, 14)), valveRedMat);
  frontWheel.position.set(0, 0.98, 0.98);
  g.add(frontWheel);

  // Rear electrical control cabinet
  const elec = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.48, 0.42)), mats.steelRusted);
  elec.position.set(-0.72, 1.12, -0.78);
  g.add(elec);

  // Articulated halogen work lamp
  const lampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6)), mats.steelDark);
  lampPost.position.set(0.55, 1.92, 0.42);
  lampPost.rotation.z = -0.35;
  const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.18, 10)), craneYellowMat);
  lampShade.position.set(0.42, 1.66, 0.68);
  lampShade.rotation.x = 0.5;
  g.add(lampPost, lampShade);

  const badgeTex = createMachineLabelTexture('6Р13', 'ФРЕЗЕРНЫЙ СТАНОК');
  ctx.signTextures.push(badgeTex);
  const badge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.68, 0.22)),
    trackMat(new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.48, metalness: 0.35 })),
  );
  badge.position.set(0, 2.38, 1.09);
  g.add(badge);

  return { group: g, hw: 1.22, hd: 1.06 };
}

/**
 * Full-scale Industrial Surface / Cylindrical Grinder (~3.0m × 1.55m × 2.1m tall)
 */
export function buildSurfaceGrinder(ctx: MachineAssetContext): {
  group: THREE.Group;
  hw: number;
  hd: number;
} {
  const { trackGeo, trackMat, mats, machineGreenMat, craneYellowMat, chromeMat, rubberMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.95, 0.92, 1.24)), machineGreenMat);
  bed.position.set(0, 0.46, 0);
  bed.castShadow = !isSoftwareGl;
  bed.receiveShadow = true;
  g.add(bed);
  const basePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.08, 0.16, 1.38)), mats.steelDark);
  basePad.position.y = 0.08;
  g.add(basePad);

  // Reciprocating precision worktable + magnetic chuck
  const slideTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.16, 0.72)), mats.steelRusted);
  slideTable.position.set(0, 1.02, 0.14);
  const chuck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.52)), chromeMat);
  chuck.position.set(0, 1.18, 0.14);
  const part = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.12, 0.28)), mats.steelDark);
  part.position.set(0, 1.31, 0.14);
  g.add(slideTable, chuck, part);

  // Rear grinding column & hooded abrasive wheel
  const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.65, 0.72)), mats.steelDark);
  col.position.set(0, 1.35, -0.42);
  g.add(col);
  const wheelGuard = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 18)),
    craneYellowMat,
  );
  wheelGuard.rotation.z = Math.PI / 2;
  wheelGuard.position.set(0, 1.56, 0.12);
  g.add(wheelGuard);
  const wheelStone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x706c64, roughness: 0.94, metalness: 0.06 })),
  );
  wheelStone.rotation.z = Math.PI / 2;
  wheelStone.position.set(0.08, 1.56, 0.12);
  g.add(wheelStone);

  // Front hydraulic apron & dual handwheels
  const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.58, 0.36)), mats.steelDark);
  apron.position.set(0, 0.56, 0.74);
  g.add(apron);
  for (const hx of [-0.46, 0.46]) {
    const hw = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.025, 8, 14)), chromeMat);
    hw.position.set(hx, 0.56, 0.95);
    g.add(hw);
  }

  // Side coolant filtration tank with rubber hose
  const tank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.72, 0.88)), mats.pipeCool);
  tank.position.set(1.88, 0.36, -0.15);
  const pumpMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 12)), rubberMat);
  pumpMotor.position.set(1.88, 0.88, -0.15);
  g.add(tank, pumpMotor);

  return { group: g, hw: 1.88, hd: 0.86 };
}

/**
 * Full-scale Hydraulic Guillotine Shear / Sheet Press Brake (~3.6m × 1.35m × 2.75m tall)
 */
export function buildHydraulicShear(ctx: MachineAssetContext): {
  group: THREE.Group;
  hw: number;
  hd: number;
} {
  const { trackGeo, trackMat, mats, machineGreenMat, craneYellowMat, chromeMat, copperMat, gaugeFaceMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  // Heavy twin steel C-frame side uprights
  for (const sx of [-1.45, 1.45]) {
    const upright = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 2.55, 1.18)), machineGreenMat);
    upright.position.set(sx, 1.275, -0.08);
    upright.castShadow = !isSoftwareGl;
    g.add(upright);
    const footPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.16, 1.38)), mats.steelDark);
    footPad.position.set(sx, 0.08, 0);
    g.add(footPad);
  }

  // Massive lower bolster bed + upper crossbeam crown
  const lowerBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.42, 0.86, 0.92)), mats.steelDark);
  lowerBed.position.set(0, 0.43, 0.02);
  const crownBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.52, 0.62, 0.98)), mats.steelRusted);
  crownBeam.position.set(0, 2.24, -0.06);
  g.add(lowerBed, crownBeam);

  // Moving upper hydraulic blade beam in hazard yellow/black stripes
  const ramBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.56, 0.28)), mats.hazard);
  ramBlade.position.set(0, 1.48, 0.28);
  g.add(ramBlade);
  const steelKnife = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.64, 0.14, 0.08)), chromeMat);
  steelKnife.position.set(0, 1.16, 0.34);
  g.add(steelKnife);

  // Twin vertical hydraulic rams towering above the crown
  for (const cx of [-0.95, 0.95]) {
    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.82, 16)), mats.steelDark);
    cyl.position.set(cx, 2.68, -0.04);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 12)), chromeMat);
    rod.position.set(cx, 2.04, 0.18);
    g.add(cyl, rod);
  }
  const oilManifold = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8)), copperMat);
  oilManifold.rotation.z = Math.PI / 2;
  oilManifold.position.set(0, 2.75, -0.25);
  g.add(oilManifold);

  // Front sheet-metal support extension arms
  for (const ax of [-1.05, 0, 1.05]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.86)), craneYellowMat);
    arm.position.set(ax, 0.86, 0.72);
    g.add(arm);
  }

  // Hydraulic oil power pack mounted to right side
  const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12)), gaugeFaceMat);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(1.45, 1.85, 0.54);
  const badgeTex = createMachineLabelTexture('НГ-13', 'ГИЛЬОТИНА · 250 ТОНН');
  ctx.signTextures.push(badgeTex);
  const badge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.12, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.5, metalness: 0.35 })),
  );
  badge.position.set(0, 2.26, 0.45);
  g.add(gauge, badge);

  return { group: g, hw: 1.84, hd: 0.92 };
}
