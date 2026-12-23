import * as THREE from 'three';
import { createBrushedMetalTextures } from './textures';

/**
 * Generates a bright radial white-hot flare sprite texture for sparks & embers
 * (eliminates flat square PointsMaterial pixels!).
 */
export function createSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 255, 248, 1.0)');
  g.addColorStop(0.16, 'rgba(255, 228, 160, 0.96)');
  g.addColorStop(0.42, 'rgba(255, 142, 42, 0.5)');
  g.addColorStop(1.0, 'rgba(255, 84, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Crisp hot cross-flare rays + subtle diagonal micro-streaks
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255, 246, 218, 0.48)';
  ctx.fillRect(half - 1.4, 3, 2.8, size - 6);
  ctx.fillRect(3, half - 1.4, size - 6, 2.8);
  ctx.save();
  ctx.translate(half, half);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(255, 214, 140, 0.24)';
  ctx.fillRect(-0.9, -size * 0.34, 1.8, size * 0.68);
  ctx.fillRect(-size * 0.34, -0.9, size * 0.68, 1.8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an authentic backlit amber Soviet VU level meter dial («Электроника-302»).
 */
export function createVuMeterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 208;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);

  const bg = ctx.createRadialGradient(128, 96, 12, 128, 60, 148);
  bg.addColorStop(0, '#ffe19e');
  bg.addColorStop(0.65, '#c88d3a');
  bg.addColorStop(1, '#5d3812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 104);

  // Subtle curved scale arc (normal dark ink + red overload zone)
  ctx.strokeStyle = '#1d150c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(128, 142, 102, Math.PI * 1.24, Math.PI * 1.56);
  ctx.stroke();

  ctx.strokeStyle = '#a41e18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 142, 102, Math.PI * 1.56, Math.PI * 1.76);
  ctx.stroke();

  // Scale tick marks & dB markings
  const labels = ['-20', '-10', '-5', '0', '+3'];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const a = Math.PI * (1.24 + t * 0.52);
    const isRed = t > 0.62;
    const major = i % 2 === 0;
    const r0 = major ? 90 : 96;
    const r1 = 108;
    ctx.strokeStyle = isRed ? '#961914' : '#1b140c';
    ctx.lineWidth = major ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r0, 142 + Math.sin(a) * r0);
    ctx.lineTo(128 + Math.cos(a) * r1, 142 + Math.sin(a) * r1);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = isRed ? '#8f1712' : '#1e160d';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i / 2], 128 + Math.cos(a) * 76, 142 + Math.sin(a) * 76);
    }
  }

  ctx.fillStyle = '#241a0e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('дБ · УРОВЕНЬ', 128, 92);

  // Crisp angled meter needle
  ctx.strokeStyle = '#19110a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 108);
  ctx.lineTo(164, 24);
  ctx.stroke();

  // Inner glass edge vignette
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, 256, 104);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  return tex;
}

/**
 * Generates a high-contrast phosphor CRT dossier screen texture for the Sector-0 archival terminal.
 */
export function createSector0TerminalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#041216';
  ctx.fillRect(0, 0, 512, 384);

  const glow = ctx.createRadialGradient(256, 192, 30, 256, 192, 320);
  glow.addColorStop(0, 'rgba(34, 138, 162, 0.24)');
  glow.addColorStop(1, 'rgba(2, 10, 14, 0.92)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 384);

  // Border frame
  ctx.strokeStyle = '#4ad2e8';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 484, 356);
  ctx.strokeStyle = 'rgba(74, 210, 232, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 64, 468, 254);

  ctx.fillStyle = '#90f2ff';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('СЕКТОР-0 // АРХИВ «ОБЪЕКТ 13»', 28, 48);

  ctx.font = '18px monospace';
  ctx.fillStyle = '#5ee0f5';
  ctx.fillText('> ФАЙЛ:   ПРОТОКОЛ_1998_ДЕНИС.DAT', 38, 106);
  ctx.fillText('> СТАТУС: ДОСТУП РАЗРЕШЁН', 38, 138);
  ctx.fillText('> СМЕНА:  24.10.2007  03:17:04', 38, 170);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('> НОСИТЕЛЬ: ДИСК №0 ОБНАРУЖЕН', 38, 212);
  ctx.fillStyle = '#ff6b57';
  ctx.fillText('! ВНИМАНИЕ: АНОМАЛИЯ В ШАХТЕ -2', 38, 254);
  ctx.fillStyle = '#52c4d8';
  ctx.fillText('> _ [ГОТОВ К ИЗЪЯТИЮ]', 38, 296);

  // Status bar footer
  ctx.fillStyle = '#4ad2e8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ЗАВОД №13  ·  СОВ. СЕКРЕТНО  ·  ЭКР-04', 28, 350);

  // Subtle CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  return tex;
}

/**
 * Generates an authentic Soviet CO2 fire extinguisher («ОУ-5») wrap label band.
 */
export function createExtinguisherLabelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#e2dac8';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#9f1d17';
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillRect(0, 108, 256, 20);

  ctx.fillStyle = '#f5efe0';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ОУ-5 · ГОСТ', 128, 20);

  ctx.fillStyle = '#191714';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('ОГНЕТУШИТЕЛЬ', 128, 52);
  ctx.font = '13px monospace';
  ctx.fillText('1. СОРВАТЬ ПЛОМБУ', 128, 74);
  ctx.fillText('2. НАЖАТЬ РЫЧАГ', 128, 94);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  return tex;
}

export interface BoltGeometrySet {
  headGeo: THREE.CylinderGeometry;
  headCapGeo: THREE.CylinderGeometry;
  washerGeo: THREE.CylinderGeometry;
  lockWasherGeo: THREE.TorusGeometry;
  shankGeo: THREE.CylinderGeometry;
  tipConeGeo: THREE.CylinderGeometry;
  threadRingGeo: THREE.TorusGeometry;
  nutGeo: THREE.CylinderGeometry;
  steelMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  threadMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Shared machined Soviet M24 steel hex-bolt + flat/lock washers + chamfered threaded shank + brass nut kit.
 * Zero extra GPU allocations across thrown bolts, ground pickups, and the throw hand animation.
 */
export function createSharedBoltAssets(): BoltGeometrySet {
  const headGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.036, 6);
  const headCapGeo = new THREE.CylinderGeometry(0.037, 0.045, 0.009, 6);
  const washerGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.009, 16);
  const lockWasherGeo = new THREE.TorusGeometry(0.042, 0.0055, 6, 14, Math.PI * 1.82);
  const shankGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.195, 12);
  const tipConeGeo = new THREE.CylinderGeometry(0.025, 0.017, 0.018, 12);
  const threadRingGeo = new THREE.TorusGeometry(0.0256, 0.0038, 5, 12);
  const nutGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.032, 6);

  const steelTex = createBrushedMetalTextures(8, '#aab4bc', '#474f55', 8201, 0.28, 256);
  const brassTex = createBrushedMetalTextures(8, '#c99c4a', '#5a4a24', 8231, 0.3, 256);

  const steelMat = new THREE.MeshStandardMaterial({
    map: steelTex.map,
    normalMap: steelTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: steelTex.roughnessMap,
    metalnessMap: steelTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: brassTex.map,
    normalMap: brassTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: brassTex.roughnessMap,
    metalnessMap: brassTex.metalnessMap,
    emissive: new THREE.Color(0x2d1f06),
    emissiveIntensity: 0.35,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.82,
  });
  const threadMat = new THREE.MeshStandardMaterial({
    color: 0x5c646b,
    normalMap: steelTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: steelTex.roughnessMap,
    metalnessMap: steelTex.metalnessMap,
    metalness: 0.9,
    roughness: 1.0,
  });

  return {
    headGeo,
    headCapGeo,
    washerGeo,
    lockWasherGeo,
    shankGeo,
    tipConeGeo,
    threadRingGeo,
    nutGeo,
    steelMat,
    brassMat,
    threadMat,
    dispose: () => {
      headGeo.dispose();
      headCapGeo.dispose();
      washerGeo.dispose();
      lockWasherGeo.dispose();
      shankGeo.dispose();
      tipConeGeo.dispose();
      threadRingGeo.dispose();
      nutGeo.dispose();
      steelMat.dispose();
      brassMat.dispose();
      threadMat.dispose();
      steelTex.map.dispose();
      steelTex.normalMap.dispose();
      steelTex.roughnessMap.dispose();
      steelTex.metalnessMap?.dispose();
      brassTex.map.dispose();
      brassTex.normalMap.dispose();
      brassTex.roughnessMap.dispose();
      brassTex.metalnessMap?.dispose();
    },
  };
}

/**
 * Assembles one realistic heavy industrial hex-bolt with flat + split lock washers,
 * chamfered head/tip, machined threads, and hex nut.
 * Centered at origin, oriented along local Y axis (total length ~0.25m at scale=1).
 */
export function spawnDetailedHexBolt(
  assets: BoltGeometrySet,
  scale = 1,
  withNut = true,
): THREE.Group {
  const g = new THREE.Group();

  // Machined hex head + double chamfered crown & collar + recessed grade-stamp ring
  const head = new THREE.Mesh(assets.headGeo, assets.steelMat);
  head.position.y = 0.092;
  g.add(head);

  const cap = new THREE.Mesh(assets.headCapGeo, assets.steelMat);
  cap.position.y = 0.1145;
  g.add(cap);

  const headFlange = new THREE.Mesh(assets.headCapGeo, assets.steelMat);
  headFlange.position.y = 0.072;
  headFlange.rotation.x = Math.PI;
  headFlange.scale.set(1.04, 0.72, 1.04);
  g.add(headFlange);

  const crownMark = new THREE.Mesh(assets.threadRingGeo, assets.threadMat);
  crownMark.rotation.x = Math.PI / 2;
  crownMark.scale.setScalar(0.92);
  crownMark.position.y = 0.119;
  g.add(crownMark);

  // Heavy flat washer + split spring lock-washer under the head
  const washer = new THREE.Mesh(assets.washerGeo, assets.brassMat);
  washer.position.y = 0.064;
  g.add(washer);

  const lockWasher = new THREE.Mesh(assets.lockWasherGeo, assets.threadMat);
  lockWasher.rotation.set(Math.PI / 2 + 0.08, 0.4, 0);
  lockWasher.position.y = 0.055;
  g.add(lockWasher);

  // Steel threaded shank + chamfered lead-in tip cone
  const shank = new THREE.Mesh(assets.shankGeo, assets.steelMat);
  shank.position.y = -0.022;
  g.add(shank);

  const tip = new THREE.Mesh(assets.tipConeGeo, assets.steelMat);
  tip.position.y = -0.128;
  g.add(tip);

  // Machined thread ridges along lower half of shank
  for (let i = 0; i < 7; i++) {
    const tr = new THREE.Mesh(assets.threadRingGeo, assets.threadMat);
    tr.rotation.x = Math.PI / 2;
    tr.position.y = -0.01 - i * 0.0175;
    g.add(tr);
  }

  // Optional heavy brass hex nut with chamfered outer faces threaded near tip
  if (withNut) {
    const nut = new THREE.Mesh(assets.nutGeo, assets.brassMat);
    nut.position.y = -0.086;
    nut.rotation.y = 0.28;
    g.add(nut);
    const nutBevelTop = new THREE.Mesh(assets.headCapGeo, assets.brassMat);
    nutBevelTop.scale.set(0.95, 0.72, 0.95);
    nutBevelTop.position.y = -0.068;
    nutBevelTop.rotation.y = 0.28;
    g.add(nutBevelTop);
    const nutBevelBot = new THREE.Mesh(assets.headCapGeo, assets.brassMat);
    nutBevelBot.scale.set(0.95, 0.72, 0.95);
    nutBevelBot.position.y = -0.104;
    nutBevelBot.rotation.set(Math.PI, 0.28, 0);
    g.add(nutBevelBot);
  }

  g.scale.setScalar(scale);
  return g;
}
