import * as THREE from 'three';

/**
 * Generates a dark, moody Soviet metallurgical-plant IBL environment map via PMREM.
 * Replaces sterile white RoomEnvironment so wet concrete puddles, chrome valves,
 * steel girders, and pipes reflect real sodium-amber lights, molten furnace orange,
 * and cool cyan-teal high-bay strips instead of washed-out studio white.
 */
export function createIndustrialEnvironment(renderer: THREE.WebGLRenderer): {
  texture: THREE.Texture;
  dispose: () => void;
} {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030508);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Large dark factory hall enclosure so reflections stay moody and grounded
  const shellGeo = track(new THREE.BoxGeometry(36, 18, 36));
  const shellMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0x05090d, side: THREE.BackSide }),
  );
  envScene.add(new THREE.Mesh(shellGeo, shellMat));

  // Cool night skylight haze overhead (subtle cold steel-blue top sheen on pipes/machinery)
  const skyGeo = track(new THREE.PlaneGeometry(32, 32));
  const skyMat = trackM(new THREE.MeshBasicMaterial({ color: 0x0c1a28 }));
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(0, 8.9, 0);
  sky.rotation.x = Math.PI / 2;
  envScene.add(sky);

  // Overhead cool teal-cyan fluorescent strip bays (signature Alien: Isolation / Outlast specular ribbons)
  const stripGeo = track(new THREE.BoxGeometry(10, 0.25, 0.85));
  const coolStripMat = trackM(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.35, 2.6) }));
  const warmStripMat = trackM(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.85, 0.72) }));

  for (const [x, z, rotY, isWarm] of [
    [-7.5, -6, 0, false],
    [7.5, -6, 0, true],
    [-7.5, 6, 0, true],
    [7.5, 6, 0, false],
    [0, -11, 0, false],
    [0, 11, 0, true],
    [-12, 0, Math.PI / 2, false],
    [12, 0, Math.PI / 2, true],
  ] as const) {
    const m = new THREE.Mesh(stripGeo, isWarm ? warmStripMat : coolStripMat);
    m.position.set(x, 8.3, z);
    m.rotation.y = rotY;
    envScene.add(m);
  }

  // Fiery molten blast-furnace horizon glow on the North-East flank (rich amber reflections on wet floors!)
  const furnaceGeo = track(new THREE.PlaneGeometry(14, 6.5));
  const furnaceMat = trackM(new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 1.15, 0.28) }));
  const furnaceGlow = new THREE.Mesh(furnaceGeo, furnaceMat);
  furnaceGlow.position.set(17.5, 2.4, -4);
  furnaceGlow.rotation.y = -Math.PI / 2;
  envScene.add(furnaceGlow);

  // Subtle crimson emergency beacon glint on the South-West wall
  const redGeo = track(new THREE.SphereGeometry(1.1, 10, 8));
  const redMat = trackM(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 0.22, 0.16) }));
  const redBeacon = new THREE.Mesh(redGeo, redMat);
  redBeacon.position.set(-16, 4.5, 9);
  envScene.add(redBeacon);

  // Damp slate-olive floor bounce plane so undersides of pipes don't go pure #000 void
  const floorGeo = track(new THREE.PlaneGeometry(34, 34));
  const floorMat = trackM(new THREE.MeshBasicMaterial({ color: 0x0a0d0e }));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -8.8, 0);
  floor.rotation.x = -Math.PI / 2;
  envScene.add(floor);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());

  return {
    texture: rt.texture,
    dispose: () => {
      rt.dispose();
    },
  };
}

/**
 * Generates a realistic Soviet aluminum-reflector flashlight lens cookie/gobo texture.
 * Gives the SpotLight a crisp hot center beam, subtle parabolic reflector ring,
 * tiny lens imperfection variation, and organic soft spill falloff.
 */
export function createFlashlightCookieTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.49;

  // Main wide spill + hot incandescent tungsten center
  const base = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
  base.addColorStop(0.0, 'rgba(255, 248, 232, 1.0)');
  base.addColorStop(0.16, 'rgba(255, 238, 206, 0.94)');
  base.addColorStop(0.32, 'rgba(232, 214, 184, 0.58)');
  base.addColorStop(0.56, 'rgba(182, 174, 162, 0.30)');
  base.addColorStop(0.78, 'rgba(128, 126, 122, 0.14)');
  base.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric parabolic reflector artifact ring
  ctx.strokeStyle = 'rgba(255, 236, 198, 0.22)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Faint glass bezel shadow edge + dark micro-smudges for tactile lens realism
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 18; i++) {
    const ang = (i * 2.399) % (Math.PI * 2);
    const rr = (0.18 + ((i * 37) % 100) / 145) * maxR;
    const x = cx + Math.cos(ang) * rr;
    const y = cy + Math.sin(ang) * rr;
    const sr = 6 + (i % 5) * 3.5;
    const sg = ctx.createRadialGradient(x, y, 0, x, y, sr);
    sg.addColorStop(0, 'rgba(30, 26, 22, 0.14)');
    sg.addColorStop(1, 'rgba(30, 26, 22, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(x, y, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
