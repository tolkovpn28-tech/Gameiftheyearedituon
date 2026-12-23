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
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#071410';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#25704a';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 180);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 192; y += 4) ctx.fillRect(0, y, 256, 1);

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
  tex.anisotropy = 12;
  return tex;
}

function createMachineLabelTexture(code: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#1b1f22';
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#a4aba2';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 72);
  // Corner rivets
  ctx.fillStyle = '#737974';
  for (const [rx, ry] of [[14, 14], [242, 14], [14, 66], [242, 66]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#dfd5be';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(code, 128, 38);
  ctx.fillStyle = '#c4964c';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(subtitle, 128, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  return tex;
}

function addSpokedHandwheel(
  ctx: MachineAssetContext,
  parent: THREE.Group,
  radius: number,
  rimMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): void {
  const { trackGeo, chromeMat, rubberMat } = ctx;
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;

  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius, radius * 0.13, 8, 20)),
    rimMat,
  );
  wg.add(rim);

  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, radius * 0.34, 10)),
    chromeMat,
  );
  hub.rotation.x = Math.PI / 2;
  wg.add(hub);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const spoke = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.065, radius * 0.085, radius * 0.92, 6)),
      rimMat,
    );
    spoke.position.set(Math.cos(a) * radius * 0.48, Math.sin(a) * radius * 0.48, 0);
    spoke.rotation.z = a - Math.PI / 2;
    wg.add(spoke);
  }

  // Revolving crank handle on rim
  const handle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.075, radius * 0.095, radius * 0.48, 8)),
    rubberMat,
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, radius * 0.96, radius * 0.26);
  wg.add(handle);

  parent.add(wg);
}

function addNameplate(
  ctx: MachineAssetContext,
  parent: THREE.Group,
  w: number,
  h: number,
  code: string,
  subtitle: string,
  x: number,
  y: number,
  z: number,
): void {
  const { trackGeo, trackMat, mats, signTextures } = ctx;
  const tex = createMachineLabelTexture(code, subtitle);
  signTextures.push(tex);
  const frame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04)),
    mats.steelDark,
  );
  frame.position.set(x, y, z);
  const face = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(w, h)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.46,
        metalness: 0.36,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
  face.position.set(x, y, z + 0.024);
  parent.add(frame, face);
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
  const { trackGeo, trackMat, mats, machineGreenMat, chromeMat, rubberMat, valveRedMat, copperMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  // Textured PBR cabinet enamel derived from wallConcrete/steel maps (no flat plastic boxes)
  const cabPaint = trackMat(
    (mats.machineGreen as THREE.MeshStandardMaterial).clone(),
  );
  cabPaint.color.setHex(0x465652);
  cabPaint.roughness = 0.72;
  cabPaint.metalness = 0.36;

  const cabCream = trackMat(
    (mats.wallConcrete as THREE.MeshStandardMaterial).clone(),
  );
  cabCream.color.setHex(0x888c82);
  cabCream.roughness = 0.76;
  cabCream.metalness = 0.18;

  const innerLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9de8ff,
      emissive: new THREE.Color(0x7fd8f0),
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  );
  const stackRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b1412, emissive: new THREE.Color(0xff4234), emissiveIntensity: 1.4, roughness: 0.28 }),
  );
  const stackAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f2410, emissive: new THREE.Color(0xff9d32), emissiveIntensity: 2.2, roughness: 0.26 }),
  );
  const stackGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162d20, emissive: new THREE.Color(0x3ad67e), emissiveIntensity: 0.35, roughness: 0.3 }),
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
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const windowGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2d30,
      roughness: 0.28,
      metalness: 0.18,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Vibration leveling feet with steel base flange pads
  for (const fx of [-1.45, 0, 1.45]) {
    for (const fz of [-0.95, 0.95]) {
      const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12)), mats.steelDark);
      pad.position.set(fx, 0.02, fz);
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 10)), mats.steelRusted);
      foot.position.set(fx, 0.09, fz);
      g.add(pad, foot);
    }
  }

  // Heavy lower base casting + recessed coolant pan apron + front access hatches
  const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.82, 2.22)), mats.steelDark);
  base.position.set(0, 0.52, 0);
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = true;
  g.add(base);
  const hazardSkirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.52, 0.16, 2.28)), mats.hazard);
  hazardSkirt.position.set(0, 0.22, 0);
  g.add(hazardSkirt);
  for (const hx of [-0.95, 0.95]) {
    const hatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.42, 0.06)), cabPaint);
    hatch.position.set(hx, 0.56, 1.12);
    const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.04)), chromeMat);
    latch.position.set(hx + (hx < 0 ? 0.36 : -0.36), 0.56, 1.16);
    g.add(hatch, latch);
  }

  // Rear vertical column & side structural enclosure panels (hollow chamber in front for depth)
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.88, 0.72)), cabPaint);
  backWall.position.set(0, 1.86, -0.74);
  backWall.castShadow = !isSoftwareGl;
  g.add(backWall);

  for (const sx of [-1.48, 1.48]) {
    const side = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 1.88, 1.42)), cabPaint);
    side.position.set(sx, 1.86, 0.34);
    side.castShadow = !isSoftwareGl;
    g.add(side);
    // Louvered heat vents on exterior flanks
    for (let lv = 0; lv < 4; lv++) {
      const vent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.07, 0.52)), mats.steelDark);
      vent.position.set(sx + (sx < 0 ? -0.23 : 0.23), 1.48 + lv * 0.16, 0.34);
      g.add(vent);
    }
  }
  const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.28, 2.26)), cabCream);
  roof.position.set(0, 2.74, 0.0);
  g.add(roof);
  // Recessed sliding door rail header
  const doorRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.09, 0.16)), mats.steelDark);
  doorRail.position.set(0, 2.58, 1.07);
  const botRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.08, 0.18)), mats.steelDark);
  botRail.position.set(0, 0.96, 1.06);
  g.add(doorRail, botRail);

  // Illuminated interior machining chamber: steel bed, T-slot vise table, coolant nozzle, spindle & tool changer
  const chamberBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.56, 0.08)), mats.steelRusted);
  chamberBack.position.set(0, 1.78, -0.36);
  g.add(chamberBack);
  const workTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.18, 0.78)), chromeMat);
  workTable.position.set(0, 1.15, 0.12);
  g.add(workTable);
  for (const tz of [-0.22, 0, 0.22]) {
    const slot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.02, 0.05)), mats.steelDark);
    slot.position.set(0, 1.242, 0.12 + tz);
    g.add(slot);
  }
  // Machine vise holding workpiece
  const viseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.1, 0.5)), mats.steelDark);
  viseBase.position.set(-0.08, 1.29, 0.12);
  const workpiece = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.32)), mats.steelRusted);
  workpiece.position.set(-0.08, 1.44, 0.12);
  g.add(viseBase, workpiece);

  const spindleBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 16)), machineGreenMat);
  spindleBody.position.set(0, 2.15, 0.1);
  g.add(spindleBody);
  const spindleCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14)), mats.steelDark);
  spindleCollar.position.set(0, 1.84, 0.1);
  const spindleNose = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.045, 0.3, 12)), chromeMat);
  spindleNose.position.set(0, 1.68, 0.1);
  const coolantPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8)), copperMat);
  coolantPipe.position.set(0.24, 1.72, 0.14);
  coolantPipe.rotation.z = 0.52;
  g.add(spindleCollar, spindleNose, coolantPipe);

  // Tool-changer carousel drum with visible tool holders upper-left inside chamber
  const tcDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16)), mats.steelDark);
  tcDrum.rotation.x = Math.PI / 2;
  tcDrum.position.set(-0.78, 2.18, -0.18);
  g.add(tcDrum);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const holder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.024, 0.16, 8)), chromeMat);
    holder.position.set(-0.78 + Math.cos(a) * 0.34, 2.18 + Math.sin(a) * 0.34, -0.14);
    holder.rotation.z = a - Math.PI / 2;
    g.add(holder);
  }
  const chamberLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.06, 0.12)), innerLampMat);
  chamberLamp.position.set(0, 2.52, 0.18);
  g.add(chamberLamp);

  // Twin sliding framed safety doors (one slightly ajar for eerie lived-in look)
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

  // Solid 3D framed nameplate badge above doors
  addNameplate(ctx, g, 1.18, 0.36, 'ОЦ-13 ЧПУ', 'ОБРАБАТ. ЦЕНТР · 380В', 0, 2.75, 1.14);

  // Cantilevered swivel CNC control pendant with CRT screen, bezel, keypad, cable conduit & E-stop button
  const armBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.52, 8)), mats.steelDark);
  armBase.position.set(1.58, 2.52, 0.78);
  const armBoom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.09, 0.12)), mats.steelDark);
  armBoom.position.set(1.78, 2.28, 0.96);
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.52, 2.55, 0.62),
    new THREE.Vector3(1.78, 2.52, 0.88),
    new THREE.Vector3(1.92, 2.12, 1.0),
  ]);
  const conduit = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(conduitCurve, 12, 0.024, 8, false)), rubberMat);

  const pendant = new THREE.Group();
  pendant.position.set(1.92, 1.62, 1.04);
  pendant.rotation.y = -0.34;
  const pBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.96, 0.34)), cabCream);
  const pBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.44, 0.04)), mats.steelDark);
  pBezel.position.set(0, 0.2, 0.165);
  const pScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.52, 0.38)), screenMat);
  pScreen.position.set(0, 0.2, 0.19);
  const pKeys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.32, 0.04)), mats.steelDark);
  pKeys.position.set(0, -0.22, 0.17);
  // Tactile CNC membrane keypad button grid + colored cycle-start / feed-hold keycaps
  const keyCapGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.036, 0.018));
  for (let kr = 0; kr < 3; kr++) {
    for (let kc = 0; kc < 5; kc++) {
      const kMat =
        kr === 2 && kc === 4
          ? stackGreenMat
          : kr === 2 && kc === 3
            ? valveRedMat
            : kr === 2 && kc === 2
              ? stackAmberMat
              : cabCream;
      const key = new THREE.Mesh(keyCapGeo, kMat);
      key.position.set(-0.145 + kc * 0.068, -0.145 - kr * 0.056, 0.194);
      pendant.add(key);
    }
  }
  const statusLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 10, 8)), stackAmberMat);
  statusLed.position.set(0.21, -0.09, 0.192);
  const eStopCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 12)), mats.hazard);
  eStopCollar.rotation.x = Math.PI / 2;
  eStopCollar.position.set(0.2, -0.38, 0.18);
  const eStop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 12)), valveRedMat);
  eStop.rotation.x = Math.PI / 2;
  eStop.position.set(0.2, -0.38, 0.205);
  const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10)), rubberMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.18, -0.38, 0.195);
  pendant.add(pBox, pBezel, pScreen, pKeys, statusLed, eStopCollar, eStop, dial);
  g.add(armBase, armBoom, conduit, pendant);

  // Side chip-auger conveyor chute sticking out left-rear with slotted grate
  const chipChute = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.42, 0.56)), mats.steelRusted);
  chipChute.position.set(-1.95, 0.62, -0.22);
  chipChute.rotation.z = -0.28;
  const chipBin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.52, 0.68)), mats.steelDark);
  chipBin.position.set(-2.12, 0.26, -0.22);
  const binRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.06, 0.74)), mats.steelRusted);
  binRim.position.set(-2.12, 0.52, -0.22);
  // Slotted steel chip grate slats across bin opening
  const grateGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.018, 0.032));
  for (let gi = -2; gi <= 2; gi++) {
    const slat = new THREE.Mesh(grateGeo, chromeMat);
    slat.position.set(-2.12, 0.555, -0.22 + gi * 0.115);
    g.add(slat);
  }
  g.add(chipChute, chipBin, binRim);

  // Roof oil-mist extractor tower + 3-tier industrial stack light beacon
  const mistFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.46, 0.06, 16)), mats.steelDark);
  mistFlange.position.set(-0.92, 2.84, -0.58);
  const mistTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.38, 0.85, 16)), machineGreenMat);
  mistTower.position.set(-0.92, 3.25, -0.58);
  const mistBandGeo = trackGeo(new THREE.TorusGeometry(0.37, 0.016, 8, 18));
  const mistBandLo = new THREE.Mesh(mistBandGeo, mats.steelDark);
  mistBandLo.rotation.x = Math.PI / 2;
  mistBandLo.position.set(-0.92, 3.08, -0.58);
  const mistBandHi = mistBandLo.clone();
  mistBandHi.position.y = 3.44;
  mistBandHi.scale.setScalar(0.95);
  const mistCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.36, 0.08, 16)), mats.steelDark);
  mistCap.position.set(-0.92, 3.68, -0.58);
  const mistDuct = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 10)), mats.steelDark);
  mistDuct.position.set(-0.92, 3.9, -0.58);
  const beaconPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.48, 8)), chromeMat);
  beaconPole.position.set(1.22, 3.06, 0.2);
  const segG = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 12)), stackGreenMat);
  segG.position.set(1.22, 3.35, 0.2);
  const segA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 12)), stackAmberMat);
  segA.position.set(1.22, 3.48, 0.2);
  const segR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 12)), stackRedMat);
  segR.position.set(1.22, 3.61, 0.2);
  const stackCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.04, 12)), mats.steelDark);
  stackCap.position.set(1.22, 3.69, 0.2);
  g.add(mistFlange, mistTower, mistBandLo, mistBandHi, mistCap, mistDuct, beaconPole, segG, segA, segR, stackCap);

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
  const { trackGeo, mats, machineGreenMat, craneYellowMat, chromeMat, brassMat, valveRedMat, rubberMat, copperMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  // Heavy base pan + coolant trough rim + bolt pads
  const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.28, 2.05)), mats.steelDark);
  base.position.set(0, 0.14, 0);
  base.receiveShadow = true;
  g.add(base);
  const baseLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.07, 2.13)), mats.steelRusted);
  baseLip.position.set(0, 0.26, 0);
  g.add(baseLip);

  // Heavy tapered vertical cast column + machined front dovetail ways
  const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 2.25, 1.05)), machineGreenMat);
  col.position.set(0, 1.38, -0.45);
  col.castShadow = !isSoftwareGl;
  g.add(col);
  for (const wx of [-0.34, 0.34]) {
    const way = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.62, 0.08)), chromeMat);
    way.position.set(wx, 1.25, 0.09);
    g.add(way);
  }

  // Side gearbox selector dials & speed lever cluster
  const dialFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16)), ctx.gaugeFaceMat);
  dialFace.rotation.z = Math.PI / 2;
  dialFace.position.set(0.55, 1.65, -0.35);
  const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.36, 0.05)), chromeMat);
  lever.position.set(0.62, 1.72, -0.2);
  lever.rotation.x = 0.45;
  const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), valveRedMat);
  knob.position.set(0.62, 1.88, -0.12);
  g.add(dialFace, lever, knob);

  // Massive overhanging ram head + turret ring + cooling-finned spindle motor
  const ram = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.56, 1.88)), machineGreenMat);
  ram.position.set(0, 2.38, 0.14);
  ram.castShadow = !isSoftwareGl;
  g.add(ram);
  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.72, 0.76)), mats.steelDark);
  head.position.set(0, 2.12, 0.85);
  g.add(head);
  const spindleMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 16)), mats.steelRusted);
  spindleMotor.position.set(0, 2.75, 0.52);
  for (let fin = 0; fin < 5; fin++) {
    const fRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.315, 0.315, 0.025, 16)), mats.steelDark);
    fRing.position.set(0, 2.55 + fin * 0.095, 0.52);
    g.add(fRing);
  }
  const motorCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.28, 0.09, 16)), mats.steelDark);
  motorCap.position.set(0, 3.04, 0.52);
  const drawbar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 6)), chromeMat);
  drawbar.position.set(0, 3.16, 0.52);
  const turretFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16)), mats.steelDark);
  turretFlange.position.set(0, 2.48, 0.85);
  g.add(spindleMotor, motorCap, drawbar, turretFlange);

  const quillCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 14)), mats.steelDark);
  quillCollar.position.set(0, 1.78, 0.85);
  const quill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.105, 0.38, 14)), chromeMat);
  quill.position.set(0, 1.58, 0.85);
  const cutter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 12)), brassMat);
  cutter.position.set(0, 1.32, 0.85);
  // Flexible coolant nozzle tube next to cutter
  const cCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.84, 0.82),
    new THREE.Vector3(-0.32, 1.56, 0.92),
    new THREE.Vector3(-0.16, 1.36, 0.88),
  ]);
  const coolantTube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cCurve, 10, 0.018, 6, false)), copperMat);
  g.add(quillCollar, quill, cutter, coolantTube);

  // Heavy elevating knee bracket, telescoping jack screw & accordion rubber way guard
  const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 12)), chromeMat);
  screw.position.set(0, 0.52, 0.48);
  const bellows = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.135, 0.34, 12)), rubberMat);
  bellows.position.set(0, 0.42, 0.48);
  const knee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.62, 0.96)), machineGreenMat);
  knee.position.set(0, 0.78, 0.36);
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.66)), mats.steelDark);
  saddle.position.set(0, 1.12, 0.52);
  // Long machined steel T-slot worktable
  const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.14, 0.52)), chromeMat);
  table.position.set(0, 1.24, 0.62);
  g.add(screw, bellows, knee, saddle, table);
  for (const tz of [-0.14, 0.14]) {
    const tSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.02, 0.04)), mats.steelDark);
    tSlot.position.set(0, 1.312, 0.62 + tz);
    g.add(tSlot);
  }
  for (const ex of [-1.05, 1.05]) {
    const endStop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.19, 0.56)), mats.steelDark);
    endStop.position.set(ex, 1.24, 0.62);
    g.add(endStop);
  }

  // Real spoked cast-iron handwheels with graduated micrometer dial collars
  for (const [hx, hy, hz, ry] of [
    [-1.12, 1.22, 0.62, Math.PI / 2],
    [1.12, 1.22, 0.62, Math.PI / 2],
  ] as const) {
    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14)), chromeMat);
    collar.rotation.z = ry;
    collar.position.set(hx, hy, hz);
    g.add(collar);
  }
  const frontCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 14)), chromeMat);
  frontCollar.rotation.x = Math.PI / 2;
  frontCollar.position.set(0, 0.98, 0.91);
  g.add(frontCollar);
  addSpokedHandwheel(ctx, g, 0.165, craneYellowMat, -1.18, 1.22, 0.62, -Math.PI / 2);
  addSpokedHandwheel(ctx, g, 0.165, craneYellowMat, 1.18, 1.22, 0.62, Math.PI / 2);
  addSpokedHandwheel(ctx, g, 0.195, valveRedMat, 0, 0.98, 0.98, 0);

  // Rear electrical control cabinet with door handle
  const elec = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.48, 0.42)), mats.steelRusted);
  elec.position.set(-0.72, 1.12, -0.78);
  const elecHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.05)), chromeMat);
  elecHandle.position.set(-0.46, 1.22, -0.55);
  g.add(elec, elecHandle);

  // Articulated halogen work lamp with glowing reflector bulb
  const lampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6)), mats.steelDark);
  lampPost.position.set(0.55, 1.92, 0.42);
  lampPost.rotation.z = -0.35;
  const lampShadeMat = ctx.trackMat(
    (craneYellowMat as THREE.MeshStandardMaterial).clone(),
  );
  lampShadeMat.side = THREE.DoubleSide;
  const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.18, 12, 1, true)), lampShadeMat);
  lampShade.position.set(0.42, 1.66, 0.68);
  lampShade.rotation.x = 0.5;
  const lampBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.045, 8, 8)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xffdf9a })),
  );
  lampBulb.position.set(0.42, 1.62, 0.72);
  g.add(lampPost, lampShade, lampBulb);

  addNameplate(ctx, g, 0.68, 0.22, '6Р13', 'ФРЕЗЕРНЫЙ СТАНОК', 0, 2.38, 1.09);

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
  const { trackGeo, trackMat, mats, machineGreenMat, craneYellowMat, chromeMat, rubberMat, copperMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.95, 0.92, 1.24)), machineGreenMat);
  bed.position.set(0, 0.46, 0);
  bed.castShadow = !isSoftwareGl;
  bed.receiveShadow = true;
  g.add(bed);
  const basePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.08, 0.16, 1.38)), mats.steelDark);
  basePad.position.y = 0.08;
  g.add(basePad);

  // Reciprocating precision worktable + magnetic chuck with pole lines & clamped workpiece
  const slideTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.16, 0.72)), mats.steelRusted);
  slideTable.position.set(0, 1.02, 0.14);
  const chuck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.52)), chromeMat);
  chuck.position.set(0, 1.18, 0.14);
  for (let i = -2; i <= 2; i++) {
    const pole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.015, 0.48)), mats.steelDark);
    pole.position.set(i * 0.22, 1.252, 0.14);
    g.add(pole);
  }
  const part = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.28)), mats.steelDark);
  part.position.set(0, 1.31, 0.14);
  g.add(slideTable, chuck, part);

  // Rear grinding column + open-front curved half-hood guard clearly showing the abrasive wheel!
  const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.65, 0.72)), mats.steelDark);
  col.position.set(0, 1.35, -0.42);
  const spindleBoss = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.52, 14)), machineGreenMat);
  spindleBoss.rotation.x = Math.PI / 2;
  spindleBoss.position.set(0, 1.56, -0.1);
  g.add(col, spindleBoss);

  const hoodMat = trackMat((craneYellowMat as THREE.MeshStandardMaterial).clone());
  hoodMat.side = THREE.DoubleSide;
  const wheelGuard = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 22, 1, true, Math.PI * 0.35, Math.PI * 1.18)),
    hoodMat,
  );
  wheelGuard.rotation.z = Math.PI / 2;
  wheelGuard.position.set(0, 1.56, 0.12);
  g.add(wheelGuard);
  // Inner rear cheek shield & front spark deflector tongue
  const cheek = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 20)), mats.steelDark);
  cheek.rotation.z = Math.PI / 2;
  cheek.position.set(-0.13, 1.56, 0.12);
  const sparkGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.04)), craneYellowMat);
  sparkGuard.position.set(0, 1.46, 0.58);
  sparkGuard.rotation.x = 0.35;
  g.add(cheek, sparkGuard);

  // Exposed abrasive grinding stone + steel flange nut (concrete PBR grit instead of flat color)
  const wheelStoneMat = trackMat(
    (mats.wallConcrete as THREE.MeshStandardMaterial).clone(),
  );
  wheelStoneMat.color.setHex(0x8e8679);
  wheelStoneMat.roughness = 0.94;
  wheelStoneMat.metalness = 0.04;
  const wheelStone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 24)),
    wheelStoneMat,
  );
  wheelStone.rotation.z = Math.PI / 2;
  wheelStone.position.set(0, 1.56, 0.12);
  const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 14)), chromeMat);
  flange.rotation.z = Math.PI / 2;
  flange.position.set(0.02, 1.56, 0.12);
  const flangeNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 6)), ctx.brassMat);
  flangeNut.rotation.z = Math.PI / 2;
  flangeNut.position.set(0.03, 1.56, 0.12);
  g.add(wheelStone, flange, flangeNut);

  // Table travel limit stop dogs along front edge of reciprocating table
  for (const sx of [-0.88, 0.88]) {
    const dog = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.1, 0.08)), craneYellowMat);
    dog.position.set(sx, 0.98, 0.52);
    g.add(dog);
  }

  // Front hydraulic apron, shift lever & real spoked handwheels
  const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.58, 0.36)), mats.steelDark);
  apron.position.set(0, 0.56, 0.74);
  const shiftLever = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6)), chromeMat);
  shiftLever.position.set(0, 0.68, 0.96);
  shiftLever.rotation.x = 0.45;
  const shiftKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 10, 8)), ctx.valveRedMat);
  shiftKnob.position.set(0, 0.79, 1.01);
  g.add(apron, shiftLever, shiftKnob);
  addSpokedHandwheel(ctx, g, 0.18, chromeMat, -0.46, 0.56, 0.96, 0);
  addSpokedHandwheel(ctx, g, 0.18, chromeMat, 0.46, 0.56, 0.96, 0);

  // Side coolant filtration tank with cooling fins, pump motor & flexible ribbed hose to wheel guard
  const tank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.72, 0.88)), mats.pipeCool);
  tank.position.set(1.88, 0.36, -0.15);
  for (let fin = 0; fin < 3; fin++) {
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.52, 0.74)), mats.steelDark);
    rib.position.set(2.22, 0.36, -0.15);
    if (fin === 1) rib.position.set(1.88, 0.36, 0.3);
    if (fin === 2) rib.position.set(1.88, 0.36, -0.6);
    if (fin > 0) rib.rotation.y = Math.PI / 2;
    g.add(rib);
  }
  const pumpMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 12)), rubberMat);
  pumpMotor.position.set(1.88, 0.88, -0.15);
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.88, 1.04, -0.15),
    new THREE.Vector3(1.38, 1.48, -0.12),
    new THREE.Vector3(0.45, 1.88, 0.1),
    new THREE.Vector3(0.08, 1.72, 0.38),
  ]);
  const coolantHose = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hoseCurve, 14, 0.028, 8, false)), copperMat);
  g.add(tank, pumpMotor, coolantHose);

  addNameplate(ctx, g, 0.68, 0.2, '3Л722', 'ПЛОСКОШЛИФ. СТАНОК', 0, 0.76, 0.94);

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
  const { trackGeo, mats, machineGreenMat, craneYellowMat, chromeMat, copperMat, rubberMat, gaugeFaceMat, isSoftwareGl } = ctx;
  const g = new THREE.Group();

  // Heavy twin steel C-frame side uprights + anchor pads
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

  // Moving upper hydraulic blade beam in hazard yellow/black stripes + protective finger guard bar
  const ramBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.56, 0.28)), mats.hazard);
  ramBlade.position.set(0, 1.48, 0.28);
  const steelKnife = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.64, 0.14, 0.08)), chromeMat);
  steelKnife.position.set(0, 1.16, 0.34);
  const fingerGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 0.12, 0.05)), craneYellowMat);
  fingerGuard.position.set(0, 0.98, 0.46);
  g.add(ramBlade, steelKnife, fingerGuard);

  // Coaxially aligned twin vertical hydraulic rams + chrome gland collars + mounting flanges
  for (const cx of [-0.95, 0.95]) {
    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.88, 16)), mats.steelDark);
    cyl.position.set(cx, 2.86, 0.26);
    const topFlange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16)), mats.steelRusted);
    topFlange.position.set(cx, 3.3, 0.26);
    const gland = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 16)), mats.steelRusted);
    gland.position.set(cx, 2.42, 0.26);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 14)), chromeMat);
    rod.position.set(cx, 2.04, 0.26);
    g.add(cyl, topFlange, gland, rod);
  }
  const oilManifold = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.15, 10)), copperMat);
  oilManifold.rotation.z = Math.PI / 2;
  oilManifold.position.set(0, 2.98, 0.0);
  g.add(oilManifold);
  // Flexible braided hydraulic hoses dropping from manifold into both ram cylinders
  for (const cx of [-0.95, 0.95]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 2.98, 0.0),
      new THREE.Vector3(cx * 1.12, 3.12, 0.12),
      new THREE.Vector3(cx, 3.04, 0.26),
    ]);
    g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hCurve, 10, 0.022, 6, false)), rubberMat));
  }

  // Front sheet-metal support extension arms + graduated ruler rail + foot pedal treadle bar
  for (const ax of [-1.05, 0, 1.05]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.86)), craneYellowMat);
    arm.position.set(ax, 0.86, 0.72);
    g.add(arm);
  }
  const frontRule = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.06, 0.08)), chromeMat);
  frontRule.position.set(0, 0.93, 1.08);
  g.add(frontRule);
  const pedalBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.06, 0.16)), rubberMat);
  pedalBar.position.set(0, 0.14, 0.62);
  pedalBar.rotation.x = 0.22;
  g.add(pedalBar);

  // Rear hydraulic oil power pack + upright gusset plates + pressure gauge bezel + rotary isolator switch
  const hydTank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.56)), mats.steelDark);
  hydTank.position.set(1.15, 0.92, -0.78);
  const gaugeBezel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.06, 16)), mats.steelDark);
  gaugeBezel.rotation.x = Math.PI / 2;
  gaugeBezel.position.set(1.45, 1.85, 0.51);
  const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16)), gaugeFaceMat);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(1.45, 1.85, 0.53);
  const isoBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.42, 0.16)), mats.steelRusted);
  isoBox.position.set(-1.45, 1.56, 0.52);
  const isoKnob = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.04, 0.08)), ctx.valveRedMat);
  isoKnob.position.set(-1.45, 1.56, 0.63);
  isoKnob.rotation.z = 0.45;
  g.add(hydTank, gaugeBezel, gauge, isoBox, isoKnob);

  // Solid 3D nameplate badge
  addNameplate(ctx, g, 1.12, 0.34, 'НГ-13', 'ГИЛЬОТИНА · 250 ТОНН', 0, 2.26, 0.45);

  return { group: g, hw: 1.84, hd: 0.92 };
}
