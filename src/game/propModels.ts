import * as THREE from 'three';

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
  g.addColorStop(0.0, 'rgba(255, 255, 245, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 224, 150, 0.95)');
  g.addColorStop(0.45, 'rgba(255, 145, 48, 0.48)');
  g.addColorStop(1.0, 'rgba(255, 90, 12, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Crisp hot cross-flare rays
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255, 244, 210, 0.45)';
  ctx.fillRect(half - 1.5, 4, 3, size - 8);
  ctx.fillRect(4, half - 1.5, size - 8, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface BoltGeometrySet {
  headGeo: THREE.CylinderGeometry;
  headCapGeo: THREE.CylinderGeometry;
  washerGeo: THREE.CylinderGeometry;
  shankGeo: THREE.CylinderGeometry;
  threadRingGeo: THREE.TorusGeometry;
  nutGeo: THREE.CylinderGeometry;
  steelMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  threadMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Shared machined Soviet M24 steel hex-bolt + washer + threaded shank + brass nut kit.
 * Zero extra GPU allocations across thrown bolts, ground pickups, and the throw hand animation.
 */
export function createSharedBoltAssets(): BoltGeometrySet {
  const headGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.036, 6);
  const headCapGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.008, 6);
  const washerGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.01, 14);
  const shankGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.21, 10);
  const threadRingGeo = new THREE.TorusGeometry(0.0255, 0.0038, 5, 10);
  const nutGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.032, 6);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xaab4bc,
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 0.75,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    emissive: new THREE.Color(0x2d1f06),
    emissiveIntensity: 0.35,
    metalness: 0.88,
    roughness: 0.3,
    envMapIntensity: 0.80,
  });
  const threadMat = new THREE.MeshStandardMaterial({
    color: 0x5c646b,
    metalness: 0.85,
    roughness: 0.44,
  });

  return {
    headGeo,
    headCapGeo,
    washerGeo,
    shankGeo,
    threadRingGeo,
    nutGeo,
    steelMat,
    brassMat,
    threadMat,
    dispose: () => {
      headGeo.dispose();
      headCapGeo.dispose();
      washerGeo.dispose();
      shankGeo.dispose();
      threadRingGeo.dispose();
      nutGeo.dispose();
      steelMat.dispose();
      brassMat.dispose();
      threadMat.dispose();
    },
  };
}

/**
 * Assembles one realistic heavy industrial hex-bolt with washer, machined threads, and hex nut.
 * Centered at origin, oriented along local Y axis (total length ~0.25m at scale=1).
 */
export function spawnDetailedHexBolt(
  assets: BoltGeometrySet,
  scale = 1,
  withNut = true,
): THREE.Group {
  const g = new THREE.Group();

  // Machined hex head + chamfered crown + recessed strength-grade stamp ring
  const head = new THREE.Mesh(assets.headGeo, assets.steelMat);
  head.position.y = 0.092;
  g.add(head);

  const cap = new THREE.Mesh(assets.headCapGeo, assets.steelMat);
  cap.position.y = 0.114;
  g.add(cap);

  const crownMark = new THREE.Mesh(assets.threadRingGeo, assets.threadMat);
  crownMark.rotation.x = Math.PI / 2;
  crownMark.scale.setScalar(0.92);
  crownMark.position.y = 0.118;
  g.add(crownMark);

  // Heavy flat washer collar under the head
  const washer = new THREE.Mesh(assets.washerGeo, assets.brassMat);
  washer.position.y = 0.07;
  g.add(washer);

  // Steel threaded shank
  const shank = new THREE.Mesh(assets.shankGeo, assets.steelMat);
  shank.position.y = -0.025;
  g.add(shank);

  // Machined thread ridges along lower half of shank
  for (let i = 0; i < 6; i++) {
    const tr = new THREE.Mesh(assets.threadRingGeo, assets.threadMat);
    tr.rotation.x = Math.PI / 2;
    tr.position.y = -0.015 - i * 0.019;
    g.add(tr);
  }

  // Optional heavy brass hex nut with chamfered outer faces threaded near tip
  if (withNut) {
    const nut = new THREE.Mesh(assets.nutGeo, assets.brassMat);
    nut.position.y = -0.088;
    nut.rotation.y = 0.28;
    g.add(nut);
    const nutBevelTop = new THREE.Mesh(assets.headCapGeo, assets.brassMat);
    nutBevelTop.scale.set(0.95, 0.75, 0.95);
    nutBevelTop.position.y = -0.071;
    nutBevelTop.rotation.y = 0.28;
    g.add(nutBevelTop);
    const nutBevelBot = new THREE.Mesh(assets.headCapGeo, assets.brassMat);
    nutBevelBot.scale.set(0.95, 0.75, 0.95);
    nutBevelBot.position.y = -0.105;
    nutBevelBot.rotation.set(Math.PI, 0.28, 0);
    g.add(nutBevelBot);
  }

  g.scale.setScalar(scale);
  return g;
}
