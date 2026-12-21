import * as THREE from 'three';
import { CELL_SIZE, MAIN_HALL_HEIGHT, WALL_HEIGHT } from './constants';
import type { FactoryMapData } from './factoryMap';
import type { FactoryMaterialLibrary } from './materials';
import { createWallSignTexture } from './signTextures';

export interface AnimatedLightEntry {
  x: number;
  y: number;
  z: number;
  color: number;
  distance: number;
  currentIntensity: number;
  currentColor: number;
  bulbMat?: THREE.MeshStandardMaterial;
  kind: 'fluorescent' | 'emergency' | 'furnace' | 'substation' | 'gate' | 'moon_window';
  baseIntensity: number;
  flickerSpeed: number;
  flickerSeed: number;
}

export interface LockerRig {
  id: string;
  doorPivot: THREE.Group;
  openAmount: number;
  targetOpen: number;
}

export interface SparkSystem {
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  points: THREE.Points;
  positions: Float32Array;
  velocities: Float32Array;
  life: Float32Array;
  timer: number;
  burstIntensity: number;
}

export interface TapeRig {
  id: string;
  ledMat: THREE.MeshStandardMaterial;
  reelL: THREE.Mesh;
  reelR: THREE.Mesh;
  playing: boolean;
}

export interface BuiltFactory {
  root: THREE.Group;
  animatedLights: AnimatedLightEntry[];
  lockerRigs: Map<string, LockerRig>;
  fuseMeshes: Map<string, THREE.Group>;
  batteryMeshes: Map<string, THREE.Group>;
  noteMeshes: Map<string, THREE.Mesh>;
  tapeRigs: Map<string, TapeRig>;
  breakerLever: THREE.Group;
  breakerSlotMats: THREE.MeshStandardMaterial[];
  breakerStatusMat: THREE.MeshStandardMaterial;
  gateLeft: THREE.Group;
  gateRight: THREE.Group;
  gateBeaconMat: THREE.MeshStandardMaterial;
  craneTrolley: THREE.Group;
  fanBlades: THREE.Group[];
  floorArrowMats: THREE.MeshBasicMaterial[];
  steamParticles: THREE.Points;
  steamData: Array<{
    ox: number;
    oy: number;
    oz: number;
    dx: number;
    dy: number;
    dz: number;
    life: number;
    maxLife: number;
    speed: number;
  }>;
  dustParticles: THREE.Points;
  sparkSystems: SparkSystem[];
  dispose: () => void;
}

export function buildFactoryScene(
  map: FactoryMapData,
  mats: FactoryMaterialLibrary,
  isSoftwareGl: boolean,
): BuiltFactory {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];
  const signTextures: THREE.CanvasTexture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  // Shared high-craft industrial materials
  const machineGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x314d41, roughness: 0.56, metalness: 0.52 }),
  );
  const valveRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9e241b, roughness: 0.42, metalness: 0.45 }),
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa66238, roughness: 0.34, metalness: 0.88 }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb99442, roughness: 0.32, metalness: 0.86 }),
  );
  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.94, metalness: 0.06 }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x56412d, roughness: 0.92, metalness: 0.04 }),
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3d2d1f, roughness: 0.95, metalness: 0.04 }),
  );
  const craneYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb58421, roughness: 0.58, metalness: 0.52 }),
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b867b, roughness: 0.28, metalness: 0.1 }),
  );
  const gaugeFaceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0cbb8, roughness: 0.65, metalness: 0.05 }),
  );
  const ingotGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: new THREE.Color(0xff420e),
      emissiveIntensity: 2.2,
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xba8b22, roughness: 0.54, metalness: 0.42 }),
  );
  const extinguisherRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8f1d18, roughness: 0.38, metalness: 0.55 }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa4ab, roughness: 0.24, metalness: 0.9 }),
  );
  const insulatorProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.12, 0.34),
    new THREE.Vector2(0.22, 0.46),
    new THREE.Vector2(0.11, 0.58),
    new THREE.Vector2(0.19, 0.7),
    new THREE.Vector2(0.1, 0.84),
    new THREE.Vector2(0.15, 0.94),
    new THREE.Vector2(0.05, 1.04),
    new THREE.Vector2(0.0, 1.04),
  ];
  const hvInsulatorGeo = trackGeo(new THREE.LatheGeometry(insulatorProfile, 14));

  // Helper returning exact local ceiling height for anchoring suspension rods
  const ceilingHeightAt = (x: number, z: number): number => {
    const cx = x / CELL_SIZE;
    const cz = z / CELL_SIZE;
    if (cx >= 10.4 && cx <= 18.6 && cz >= 9.6 && cz <= 22.6) {
      return MAIN_HALL_HEIGHT;
    }
    return WALL_HEIGHT;
  };

  // Helper to push AABB collider safely
  const addCollider = (x: number, z: number, hx: number, hz: number) => {
    map.propColliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });
  };

  // Grounding contact shadow disc helper
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const shadowDiscGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const addGroundShadow = (x: number, z: number, sx: number, sz: number) => {
    const s = new THREE.Mesh(shadowDiscGeo, shadowMat);
    s.rotation.x = -Math.PI / 2;
    s.scale.set(sx, sz, 1);
    s.position.set(x, 0.016, z);
    root.add(s);
  };

  // Helper: add vertical suspension rod/conduit from y0 to y1 with top flange
  const addSuspensionRod = (x: number, z: number, y0: number, y1: number, r = 0.032) => {
    const len = y1 - y0;
    if (len <= 0.05) return;
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, len, 6)), mats.steelDark);
    rod.position.set(x, y0 + len * 0.5, z);
    root.add(rod);
    const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 2.8, r * 2.8, 0.08, 8)), mats.steelRusted);
    flange.position.set(x, y1 - 0.04, z);
    root.add(flange);
  };

  // Helper: soft-fade volumetric light cone ShaderMaterial (fades vertically & at grazing edges — no hard triangle outlines!)
  const makeVolumetricConeMat = (colorHex: number, peakOpacity: number): THREE.ShaderMaterial =>
    trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uOpacity: { value: peakOpacity },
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
            vec3 n = normalize(vNormalView);
            vec3 v = normalize(vViewPos);
            float edgeFade = pow(abs(dot(n, v)), 2.25);
            float bottomFade = smoothstep(0.0, 0.42, vUv.y);
            float topFade = smoothstep(1.0, 0.78, vUv.y);
            float alpha = uOpacity * edgeFade * bottomFade * topFade;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );

  // --- 1. CONTINUOUS TILED WET CONCRETE FLOOR & CEILING ---
  const totalW = map.width * CELL_SIZE;
  const totalH = map.height * CELL_SIZE;
  const centerX = (map.width - 1) * CELL_SIZE * 0.5;
  const centerZ = (map.height - 1) * CELL_SIZE * 0.5;

  mats.floor.map!.repeat.set(map.width * 0.65, map.height * 0.65);
  mats.floor.normalMap!.repeat.set(map.width * 0.65, map.height * 0.65);
  mats.floor.roughnessMap!.repeat.set(map.width * 0.65, map.height * 0.65);

  const floorGeo = trackGeo(new THREE.PlaneGeometry(totalW + 24, totalH + 24));
  const floorMesh = new THREE.Mesh(floorGeo, mats.floor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(centerX, 0, centerZ);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Exterior night ground beyond South Gate
  const yardGeo = trackGeo(new THREE.PlaneGeometry(180, 90));
  const yardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f1317, roughness: 0.94, metalness: 0.08 }),
  );
  const yardMesh = new THREE.Mesh(yardGeo, yardMat);
  yardMesh.rotation.x = -Math.PI / 2;
  yardMesh.position.set(centerX, -0.02, totalH + 34);
  root.add(yardMesh);

  // Waffle-ribbed ceiling slab over Main Hall
  mats.ceiling.map!.repeat.set(map.width * 0.5, map.height * 0.5);
  mats.ceiling.normalMap!.repeat.set(map.width * 0.5, map.height * 0.5);
  mats.ceiling.roughnessMap!.repeat.set(map.width * 0.5, map.height * 0.5);
  const ceilGeo = trackGeo(new THREE.PlaneGeometry(totalW + 8, totalH + 8));
  const ceilMesh = new THREE.Mesh(ceilGeo, mats.ceiling);
  ceilMesh.rotation.x = Math.PI / 2;
  ceilMesh.position.set(centerX, MAIN_HALL_HEIGHT, centerZ);
  root.add(ceilMesh);

  // --- 2. INSTANCED WALL BLOCKS BY ARCHITECTURAL ZONE ---
  const wallCellsTeal: Array<{ x: number; z: number; h: number }> = [];
  const wallCellsBrick: Array<{ x: number; z: number; h: number }> = [];
  const wallCellsConc: Array<{ x: number; z: number; h: number }> = [];

  const getNeighborZone = (cx: number, cz: number) => {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx >= 0 && nx < map.width && nz >= 0 && nz < map.height && !map.isWallCell(nx, nz)) {
        return map.zones[nz * map.width + nx];
      }
    }
    return null;
  };

  for (let cz = 0; cz < map.height; cz++) {
    for (let cx = 0; cx < map.width; cx++) {
      if (!map.isWallCell(cx, cz)) continue;
      if (cz === map.height - 1 && cx >= 13 && cx <= 16) continue;
      const nZone = getNeighborZone(cx, cz);
      if (!nZone) continue;
      const pos = map.cellToWorld(cx, cz);
      const isMainAdjacent = nZone === 'main_hall';
      const h = isMainAdjacent ? MAIN_HALL_HEIGHT : WALL_HEIGHT;
      if (nZone === 'boiler' || nZone === 'main_hall') {
        wallCellsBrick.push({ x: pos.x, z: pos.z, h });
      } else if (nZone === 'substation' || nZone === 'pump' || nZone === 'storage') {
        wallCellsConc.push({ x: pos.x, z: pos.z, h });
      } else {
        wallCellsTeal.push({ x: pos.x, z: pos.z, h });
      }
    }
  }

  const dummy = new THREE.Object3D();

  const makeWallGeo = (h: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(CELL_SIZE, h, CELL_SIZE));
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const tileV = h / 4.2;
    for (let i = 0; i < uv.count; i++) {
      const faceIdx = Math.floor(i / 4);
      if (faceIdx !== 2 && faceIdx !== 3) {
        uv.setY(i, uv.getY(i) * tileV);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };

  const wallGeoLow = makeWallGeo(WALL_HEIGHT);
  const wallGeoTall = makeWallGeo(MAIN_HALL_HEIGHT);
  const baseGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.12, 0.44, CELL_SIZE + 0.12));
  const dadoGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.06, 0.1, CELL_SIZE + 0.06));
  const crownGeo = trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.14, 0.28, CELL_SIZE + 0.14));

  const addWallBatch = (list: Array<{ x: number; z: number; h: number }>, mat: THREE.Material) => {
    if (list.length === 0) return;
    const lows = list.filter((c) => c.h <= WALL_HEIGHT + 0.5);
    const talls = list.filter((c) => c.h > WALL_HEIGHT + 0.5);

    const emitGroup = (subset: Array<{ x: number; z: number; h: number }>, geo: THREE.BufferGeometry) => {
      if (subset.length === 0) return;
      const mesh = new THREE.InstancedMesh(geo, mat, subset.length);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;

      const baseMesh = new THREE.InstancedMesh(baseGeo, mats.steelDark, subset.length);
      const dadoMesh = new THREE.InstancedMesh(dadoGeo, mats.steelRusted, subset.length);
      const crownMesh = new THREE.InstancedMesh(crownGeo, mats.steelRusted, subset.length);

      subset.forEach((cell, i) => {
        dummy.position.set(cell.x, cell.h * 0.5, cell.z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, 0.22, cell.z);
        dummy.updateMatrix();
        baseMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, 1.55, cell.z);
        dummy.updateMatrix();
        dadoMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cell.x, cell.h - 0.14, cell.z);
        dummy.updateMatrix();
        crownMesh.setMatrixAt(i, dummy.matrix);
      });
      [mesh, baseMesh, dadoMesh, crownMesh].forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
        root.add(m);
      });
    };

    emitGroup(lows, wallGeoLow);
    emitGroup(talls, wallGeoTall);
  };

  addWallBatch(wallCellsTeal, mats.wallTeal);
  addWallBatch(wallCellsBrick, mats.wallBrick);
  addWallBatch(wallCellsConc, mats.wallConcrete);

  // Lower ceiling slabs over side wings (makes Главный цех tower overhead!)
  const addRoofSlab = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const p0 = map.cellToWorld(x0, z0);
    const p1 = map.cellToWorld(x1, z1);
    const w = p1.x - p0.x + CELL_SIZE;
    const d = p1.z - p0.z + CELL_SIZE;
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.35, d)), mats.ceiling);
    slab.position.set((p0.x + p1.x) * 0.5, y + 0.175, (p0.z + p1.z) * 0.5);
    root.add(slab);
  };
  addRoofSlab(1, 1, 9, 32, WALL_HEIGHT);
  addRoofSlab(20, 1, 28, 32, WALL_HEIGHT);
  addRoofSlab(10, 1, 19, 9, WALL_HEIGHT);
  addRoofSlab(10, 23, 19, 32, WALL_HEIGHT);

  // Heavy exposed ceiling cross-ribs across corridors & wings for architectural depth
  const beamGeoZ = trackGeo(new THREE.BoxGeometry(0.32, 0.42, 24));
  const wingBeamInst = new THREE.InstancedMesh(beamGeoZ, mats.steelDark, 10);
  const beamRows = [3.5, 6.5, 13.5, 17.5, 21.0, 26.5, 29.5, 13.5, 17.5, 21.0];
  const beamCols = [4.5, 4.5, 4.5, 4.5, 4.5, 14.5, 14.5, 24.5, 24.5, 24.5];
  for (let i = 0; i < 10; i++) {
    dummy.position.set(beamCols[i] * CELL_SIZE, WALL_HEIGHT - 0.21, beamRows[i] * CELL_SIZE);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.scale.set(1, 1, i === 5 || i === 6 ? 1.55 : 1.35);
    dummy.updateMatrix();
    wingBeamInst.setMatrixAt(i, dummy.matrix);
  }
  wingBeamInst.instanceMatrix.needsUpdate = true;
  wingBeamInst.computeBoundingSphere();
  root.add(wingBeamInst);

  // --- 3. MULTI-PART I-BEAM PILLARS, PRATT TRUSSES & OVERHEAD BRIDGE CRANE ---
  for (const pil of map.pillars) {
    const h = pil.tall ? MAIN_HALL_HEIGHT : WALL_HEIGHT;
    const g = new THREE.Group();
    g.position.set(pil.x, 0, pil.z);

    // Chamfered concrete plinth + steel baseplate + 4 anchor bolts
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.82, 1.16)), mats.hazard);
    plinth.position.y = 0.41;
    plinth.receiveShadow = true;
    g.add(plinth);
    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.08, 0.92)), mats.steelDark);
    basePlate.position.y = 0.86;
    g.add(basePlate);
    for (const bx of [-0.34, 0.34]) {
      for (const bz of [-0.34, 0.34]) {
        const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 6)), chromeMat);
        bolt.position.set(bx, 0.92, bz);
        g.add(bolt);
      }
    }

    // Flanged I-beam shaft
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, h - 0.86, 0.38)), mats.steelRusted);
    core.position.y = 0.86 + (h - 0.86) * 0.5;
    core.castShadow = !isSoftwareGl;
    g.add(core);
    for (const sz of [-0.21, 0.21]) {
      const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, h - 0.86, 0.09)), mats.steelDark);
      flange.position.set(0, 0.86 + (h - 0.86) * 0.5, sz);
      g.add(flange);
    }
    // Horizontal stiffener gusset collars every 2.8m
    for (let gy = 2.6; gy < h - 1.2; gy += 2.8) {
      const stiff = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.1, 0.56)), mats.steelRusted);
      stiff.position.y = gy;
      g.add(stiff);
    }
    // Top capital haunch seated flush against ceiling
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.36, 0.9)), mats.steelDark);
    cap.position.y = h - 0.18;
    g.add(cap);

    // Crane runway corbel bracket on tall Main Hall pillars
    if (pil.tall) {
      const dirIn = pil.x < 14.5 * CELL_SIZE ? 1 : -1;
      const corbel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.5, 0.55)), mats.steelDark);
      corbel.position.set(dirIn * 0.45, MAIN_HALL_HEIGHT - 2.95, 0);
      g.add(corbel);
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.2)), mats.steelRusted);
      brace.position.set(dirIn * 0.35, MAIN_HALL_HEIGHT - 3.35, 0);
      brace.rotation.z = dirIn * 0.72;
      g.add(brace);
    }

    root.add(g);
    addGroundShadow(pil.x, pil.z, 2.2, 2.2);
    addCollider(pil.x, pil.z, 0.58, 0.58);
  }

  // Continuous steel crane runway girders connecting Main Hall pillars (so crane beam sits ON rails!)
  for (const cx of [12.0, 17.0]) {
    const dirIn = cx < 14.5 ? 0.45 : -0.45;
    const girder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.56, 48)), mats.steelDark);
    girder.position.set(cx * CELL_SIZE + dirIn, MAIN_HALL_HEIGHT - 2.45, 16.0 * CELL_SIZE);
    root.add(girder);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 48)), chromeMat);
    rail.position.set(cx * CELL_SIZE + dirIn, MAIN_HALL_HEIGHT - 2.12, 16.0 * CELL_SIZE);
    root.add(rail);
  }

  // Towering Pratt steel roof trusses across Главный цех (anchored to side walls!)
  const trussSpan = 17.0 * CELL_SIZE - 12.0 * CELL_SIZE + 8;
  for (let cz = 11; cz <= 21; cz += 2.5) {
    const zPos = cz * CELL_SIZE;
    const chordBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussSpan, 0.32, 0.4)), mats.steelDark);
    chordBot.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.5, zPos);
    const chordTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussSpan, 0.28, 0.36)), mats.steelDark);
    chordTop.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 0.18, zPos);
    root.add(chordBot, chordTop);

    let flip = 1;
    for (let cx = 11.2; cx <= 17.8; cx += 1.32) {
      const vert = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.34, 0.16)), mats.steelDark);
      vert.position.set(cx * CELL_SIZE, MAIN_HALL_HEIGHT - 0.84, zPos);
      root.add(vert);
      if (cx < 17.2) {
        const diag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 1.78, 0.13)), mats.steelRusted);
        diag.position.set((cx + 0.66) * CELL_SIZE, MAIN_HALL_HEIGHT - 0.84, zPos);
        diag.rotation.z = flip * 0.78;
        root.add(diag);
        flip *= -1;
      }
    }
  }

  // Overhead yellow double-girder bridge crane resting directly ON runway rails!
  const craneW = (17.0 - 12.0) * CELL_SIZE;
  const craneGroup = new THREE.Group();
  craneGroup.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.65, 15.8 * CELL_SIZE);
  for (const dz of [-0.55, 0.55]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(craneW + 0.8, 0.78, 0.32)), craneYellowMat);
    beam.position.z = dz;
    beam.castShadow = !isSoftwareGl;
    craneGroup.add(beam);
  }
  for (const sx of [-craneW * 0.5 + 0.45, craneW * 0.5 - 0.45]) {
    const endTruck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.65, 2.2)), mats.steelDark);
    endTruck.position.set(sx, -0.22, 0);
    craneGroup.add(endTruck);
  }
  // Operator cab suspended from crane beam
  const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.65, 1.4)), craneYellowMat);
  cab.position.set(-craneW * 0.34, -1.2, 0.9);
  craneGroup.add(cab);
  const cabWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.75, 1.44)), mats.glassDirty);
  cabWin.position.set(-craneW * 0.34, -0.95, 0.9);
  craneGroup.add(cabWin);
  root.add(craneGroup);

  const craneTrolley = new THREE.Group();
  craneTrolley.position.set(14.5 * CELL_SIZE, MAIN_HALL_HEIGHT - 1.65, 15.8 * CELL_SIZE);
  const trolleyBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.72, 1.5)), mats.steelDark);
  trolleyBox.position.y = 0.2;
  craneTrolley.add(trolleyBox);
  const winchDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 14)), mats.steelRusted);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.y = 0.42;
  craneTrolley.add(winchDrum);
  for (const dx of [-0.22, 0.22]) {
    const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 5.4, 6)), mats.steelDark);
    cable.position.set(dx, -2.55, 0);
    craneTrolley.add(cable);
  }
  const hookBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.72, 0.42)), mats.hazard);
  hookBlock.position.y = -5.25;
  craneTrolley.add(hookBlock);
  const hookTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.06, 8, 16, Math.PI * 1.45)),
    mats.steelDark,
  );
  hookTorus.position.y = -5.82;
  hookTorus.rotation.z = Math.PI * 0.78;
  craneTrolley.add(hookTorus);
  root.add(craneTrolley);

  // High clerestory windows with steel mullions & soft Fresnel moonlight shafts
  const shaftMat = makeVolumetricConeMat(0x5c82a8, 0.075);
  for (let i = 0; i < 3; i++) {
    const zPos = (12.5 + i * 3.8) * CELL_SIZE;
    const wg = new THREE.Group();
    wg.position.set(10.52 * CELL_SIZE, 9.0, zPos);
    wg.rotation.y = Math.PI / 2;
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.5, 2.2)), mats.glassDirty);
    wg.add(pane);
    const frameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.7, 0.18, 0.24)), mats.steelDark);
    frameT.position.y = 1.1;
    const frameB = frameT.clone();
    frameB.position.y = -1.1;
    wg.add(frameT, frameB);
    for (let mx = -2.75; mx <= 2.75; mx += 1.375) {
      const mul = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.3, 0.18)), mats.steelDark);
      mul.position.x = mx;
      wg.add(mul);
    }
    root.add(wg);

    const shaft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 13.0, 20, 1, true)), shaftMat);
    shaft.position.set(12.2 * CELL_SIZE, 4.9, zPos);
    shaft.rotation.z = Math.PI * 0.16;
    root.add(shaft);
  }

  // Overhead grated steel catwalk bridge spanning north end of Main Hall (with yellow railings, columns & caged ladder!)
  {
    const catZ = 11.8 * CELL_SIZE;
    const catY = 5.45;
    const xMin = 10.55 * CELL_SIZE;
    const xMax = 18.45 * CELL_SIZE;
    const span = xMax - xMin;
    const catX = (xMin + xMax) * 0.5;
    const catGroup = new THREE.Group();
    catGroup.position.set(catX, catY, catZ);

    // Side I-beam stringers
    for (const sz of [-0.95, 0.95]) {
      const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.24, 0.12)), mats.steelDark);
      stringer.position.set(0, -0.06, sz);
      catGroup.add(stringer);
      // Yellow safety handrail top + mid + toe-board
      const topR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.07, 0.07)), railMat);
      topR.position.set(0, 1.08, sz);
      const midR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.055, 0.055)), railMat);
      midR.position.set(0, 0.58, sz);
      const toe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.14, 0.05)), railMat);
      toe.position.set(0, 0.09, sz);
      catGroup.add(topR, midR, toe);
      const postCount = 14;
      for (let i = 0; i <= postCount; i++) {
        const px = -span * 0.5 + (i / postCount) * span;
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 1.12, 0.065)), railMat);
        post.position.set(px, 0.56, sz);
        catGroup.add(post);
      }
    }
    // Instanced grated steel walkway deck slats
    const slatCount = 38;
    const slatGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.06, 1.84));
    const slats = new THREE.InstancedMesh(slatGeo, mats.steelRusted, slatCount);
    for (let i = 0; i < slatCount; i++) {
      dummy.position.set(-span * 0.49 + (i / (slatCount - 1)) * span * 0.98, 0.02, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slats.setMatrixAt(i, dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    slats.computeBoundingSphere();
    catGroup.add(slats);

    // Side structural cross-braces & wall-anchored support columns descending flush to floor
    for (const sx of [-span * 0.48, span * 0.48]) {
      for (const sz of [-0.9, 0.9]) {
        const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, catY, 0.22)), mats.steelDark);
        col.position.set(sx, -catY * 0.5, sz);
        catGroup.add(col);
        const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.42)), mats.steelRusted);
        plate.position.set(sx, -catY + 0.04, sz);
        catGroup.add(plate);
      }
    }
    // Overhead hanger rods tying catwalk up into Main Hall roof trusses
    for (const hx of [-span * 0.28, 0, span * 0.28]) {
      addSuspensionRod(catX + hx, catZ - 0.92, catY + 0.08, MAIN_HALL_HEIGHT - 1.5, 0.036);
      addSuspensionRod(catX + hx, catZ + 0.92, catY + 0.08, MAIN_HALL_HEIGHT - 1.5, 0.036);
    }
    // Vertical steel access ladder descending along the west side wall column
    const ladX = -span * 0.455;
    for (const lz of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, catY + 0.75, 0.055)), craneYellowMat);
      rail.position.set(ladX, -catY * 0.5 + 0.35, lz);
      catGroup.add(rail);
    }
    const rungGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6));
    const rungCount = 15;
    const rungs = new THREE.InstancedMesh(rungGeo, mats.steelRusted, rungCount);
    for (let i = 0; i < rungCount; i++) {
      dummy.position.set(ladX, -catY + 0.35 + i * 0.38, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rungs.setMatrixAt(i, dummy.matrix);
    }
    rungs.instanceMatrix.needsUpdate = true;
    rungs.computeBoundingSphere();
    catGroup.add(rungs);
    // Safety cage hoops around upper half of ladder
    for (const cy of [-2.4, -1.6, -0.8, 0.0]) {
      const hoop = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.42, 0.022, 6, 12, Math.PI * 1.15)),
        craneYellowMat,
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.rotation.z = -Math.PI * 0.075;
      hoop.position.set(ladX + 0.32, cy, 0);
      catGroup.add(hoop);
    }
    root.add(catGroup);
  }

  // Overhead steel cable trays loaded with armored power cables running down Main Hall walls
  for (const side of [-1, 1]) {
    const trayX = (side < 0 ? 10.68 : 18.32) * CELL_SIZE;
    const trayZStart = 10.8 * CELL_SIZE;
    const trayZEnd = 22.1 * CELL_SIZE;
    const trayLen = trayZEnd - trayZStart;
    const trayZMid = (trayZStart + trayZEnd) * 0.5;
    const trayY = 5.15;

    const trayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.06, trayLen)), mats.steelRusted);
    trayBase.position.set(trayX, trayY, trayZMid);
    root.add(trayBase);
    for (const sx of [-0.26, 0.26]) {
      const lip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.14, trayLen)), mats.steelDark);
      lip.position.set(trayX + sx, trayY + 0.06, trayZMid);
      root.add(lip);
    }
    // 3 bundled armored cables resting inside tray
    for (const cx of [-0.14, 0.0, 0.14]) {
      const cable = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, trayLen, 6)),
        cx === 0 ? copperMat : rubberMat,
      );
      cable.rotation.x = Math.PI / 2;
      cable.position.set(trayX + cx, trayY + 0.08, trayZMid);
      root.add(cable);
    }
    // Periodic ceiling hanger rods supporting the cable tray
    for (let z = trayZStart + 1.5; z < trayZEnd - 1.0; z += 6.0) {
      addSuspensionRod(trayX + side * -0.18, z, trayY + 0.06, MAIN_HALL_HEIGHT - 0.1, 0.028);
    }
  }

  // Hanging chains anchored to ceiling trusses with forged steel anchor plates & hooks!
  const chainSpots: Array<[number, number, number]> = [
    [12.8, 12.2, 4.4], [16.2, 12.2, 3.8], [13.4, 16.5, 5.0],
    [15.6, 16.8, 4.1], [12.5, 19.6, 4.5], [16.4, 19.8, 3.8],
  ];
  chainSpots.forEach(([cx, cz, len]) => {
    const p = map.cellToWorld(cx, cz);
    const topY = MAIN_HALL_HEIGHT - 1.5;
    addSuspensionRod(p.x, p.z, topY - len, topY, 0.036);
    const hook = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.16, 0.038, 8, 12, Math.PI * 1.4)),
      mats.steelRusted,
    );
    hook.position.set(p.x, topY - len - 0.14, p.z);
    hook.rotation.z = Math.PI * 0.78;
    root.add(hook);
  });

  // Reflective wet oil/water puddles across concrete floors
  const puddleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1015,
      roughness: 0.05,
      metalness: 0.9,
      transparent: true,
      opacity: 0.76,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const puddleSpots: Array<[number, number, number, number, number]> = [
    [14.2, 27.6, 2.2, 1.4, 0.3], [15.4, 24.4, 2.8, 1.6, -0.4],
    [13.8, 18.8, 3.2, 1.9, 0.2], [15.2, 12.6, 2.5, 1.5, 0.8],
    [4.6, 16.4, 2.4, 1.7, 0.5], [24.2, 16.2, 2.6, 1.4, -0.6],
    [3.8, 6.2, 3.4, 2.1, 0.1], [14.6, 5.0, 2.1, 1.3, 0.7],
    [9.5, 15.0, 1.8, 2.6, 0.0], [19.5, 18.0, 1.7, 2.4, 0.15],
  ];
  const puddleGeo = trackGeo(new THREE.CircleGeometry(1, 18));
  puddleSpots.forEach(([cx, cz, sx, sz, ry]) => {
    const p = map.cellToWorld(cx, cz);
    const mesh = new THREE.Mesh(puddleGeo, puddleMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = ry;
    mesh.scale.set(sx, sz, 1);
    mesh.position.set(p.x, 0.024, p.z);
    root.add(mesh);
  });

  // Spinning industrial exhaust fans MOUNTED STRICTLY FLUSH ON SOLID WALLS!
  const fanBlades: THREE.Group[] = [];
  const addExhaustFanWorld = (wx: number, wz: number, y: number, rotY: number) => {
    const housing = new THREE.Group();
    housing.position.set(wx, y, wz);
    housing.rotation.y = rotY;
    // Heavy bolted wall flange backing
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 2.65, 0.14)), mats.steelDark);
    plate.position.z = 0.02;
    housing.add(plate);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.14, 10, 22)), mats.steelRusted);
    ring.position.z = 0.14;
    housing.add(ring);
    const back = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.06, 18)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x040709 })),
    );
    back.position.z = 0.1;
    housing.add(back);
    const rotor = new THREE.Group();
    rotor.position.z = 0.18;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.92, 0.045)), mats.steelRusted);
      blade.rotation.z = a;
      blade.position.set(-Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0);
      blade.rotation.y = 0.34;
      rotor.add(blade);
    }
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 12)), mats.hazard);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    housing.add(rotor);
    // Protective wire guard bars
    for (const ang of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.24, 6)), mats.steelDark);
      bar.rotation.z = ang;
      bar.position.z = 0.29;
      housing.add(bar);
    }
    root.add(housing);
    fanBlades.push(rotor);
  };
  // Verified solid wall coordinates: West wall face x = 2.0, East wall face x = 114.0, North face of wall row 23 z = 90.0
  addExhaustFanWorld(2.02, 16.5 * CELL_SIZE, 4.7, Math.PI / 2);     // Boiler west wall
  addExhaustFanWorld(2.02, 4.5 * CELL_SIZE, 4.6, Math.PI / 2);      // Pump west wall
  addExhaustFanWorld(113.98, 15.0 * CELL_SIZE, 4.7, -Math.PI / 2);  // RMC east wall
  addExhaustFanWorld(113.98, 5.0 * CELL_SIZE, 4.6, -Math.PI / 2);   // Storage east wall
  addExhaustFanWorld(11.6 * CELL_SIZE, 89.98, 4.7, Math.PI);        // Main Hall south-west wall block (11..12, 23)
  addExhaustFanWorld(17.4 * CELL_SIZE, 89.98, 4.7, Math.PI);        // Main Hall south-east wall block (17..18, 23)

  // --- 4. OVERHEAD PIPING WITH CEILING HANGERS & BOLTED FLANGES ---
  const flangeGeo = trackGeo(new THREE.CylinderGeometry(1.38, 1.38, 0.14, 12));
  const addPipeRun = (ax: number, az: number, bx: number, bz: number, y: number, r: number, mat: THREE.Material) => {
    const len = Math.hypot(bx - ax, bz - az);
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, len, 12)), mat);
    pipe.position.set((ax + bx) * 0.5, y, (az + bz) * 0.5);
    if (alongX) pipe.rotation.z = Math.PI / 2;
    else pipe.rotation.x = Math.PI / 2;
    root.add(pipe);

    const steps = Math.max(2, Math.floor(len / 7.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const ceilY = ceilingHeightAt(px, pz);
      addSuspensionRod(px, pz, y + r * 0.9, ceilY, 0.036);
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r * 1.18, 0.03, 6, 12)), mats.steelDark);
      collar.position.set(px, y, pz);
      if (alongX) collar.rotation.y = Math.PI / 2;
      root.add(collar);

      if (i > 0 && i < steps) {
        const fl = new THREE.Mesh(flangeGeo, mats.steelDark);
        fl.scale.set(r, 1, r);
        fl.position.set(px + (alongX ? 1.1 : 0), y, pz + (alongX ? 0 : 1.1));
        if (alongX) fl.rotation.z = Math.PI / 2;
        else fl.rotation.x = Math.PI / 2;
        root.add(fl);
      }
    }
  };
  addPipeRun(2 * CELL_SIZE, 8.6 * CELL_SIZE, 27 * CELL_SIZE, 8.6 * CELL_SIZE, 5.4, 0.24, mats.pipeWarm);
  addPipeRun(2 * CELL_SIZE, 9.0 * CELL_SIZE, 27 * CELL_SIZE, 9.0 * CELL_SIZE, 5.9, 0.18, mats.pipeCool);
  addPipeRun(2 * CELL_SIZE, 24.4 * CELL_SIZE, 27 * CELL_SIZE, 24.4 * CELL_SIZE, 5.3, 0.22, mats.pipeWarm);
  addPipeRun(9.3 * CELL_SIZE, 4 * CELL_SIZE, 9.3 * CELL_SIZE, 26 * CELL_SIZE, 5.5, 0.2, mats.pipeCool);
  addPipeRun(19.7 * CELL_SIZE, 4 * CELL_SIZE, 19.7 * CELL_SIZE, 26 * CELL_SIZE, 5.5, 0.2, mats.pipeWarm);
  addPipeRun(1.6 * CELL_SIZE, 11.5 * CELL_SIZE, 1.6 * CELL_SIZE, 22 * CELL_SIZE, 4.9, 0.34, mats.pipeWarm);

  // --- 5. HIGH-POLY MULTI-PART WING HERO LANDMARKS ---
  // A. Главный цех: Multi-tier Blast Furnaces with bustle pipes, tuyeres, downcomers & grates!
  const buildFurnace = (cx: number, cz: number, sideDir: number) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);

    // Stepped octagonal brick hearth plinth
    const plinthLow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.35, 0.65, 8)), mats.wallConcrete);
    plinthLow.position.y = 0.325;
    g.add(plinthLow);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 1.1, 3.5)), mats.wallBrick);
    plinth.position.y = 1.05;
    g.add(plinth);

    // Conical bosh & cylindrical steel furnace shell
    const bosh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 1.5, 1.5, 18)), mats.steelDark);
    bosh.position.y = 2.25;
    g.add(bosh);
    const shell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.48, 1.78, 4.2, 20)), mats.steelRusted);
    shell.position.y = 5.0;
    shell.castShadow = !isSoftwareGl;
    g.add(shell);

    // Riveted structural belly bands
    for (const by of [2.9, 4.4, 5.9, 7.1]) {
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.66 - (by - 3) * 0.04, 0.075, 8, 22)), mats.steelDark);
      band.rotation.x = Math.PI / 2;
      band.position.y = by;
      g.add(band);
    }

    // Torus hot-blast bustle pipe wrapping waist + 6 tuyere nozzles into hearth
    const bustle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.18, 0.24, 10, 24)), mats.pipeWarm);
    bustle.rotation.x = Math.PI / 2;
    bustle.position.y = 3.2;
    g.add(bustle);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 8)), mats.steelDark);
      nozzle.position.set(Math.cos(a) * 1.88, 2.75, Math.sin(a) * 1.88);
      nozzle.rotation.z = -Math.cos(a) * 0.85;
      nozzle.rotation.x = Math.sin(a) * 0.85;
      g.add(nozzle);
    }

    // Curved overhead downcomer gas pipe anchored straight into ceiling hood
    const downCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideDir * 0.95, 7.8, 0),
      new THREE.Vector3(sideDir * 2.25, 8.2, 0.4),
      new THREE.Vector3(sideDir * 2.55, 5.4, 0.55),
      new THREE.Vector3(sideDir * 2.55, 0.6, 0.55),
    ]);
    const downcomer = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(downCurve, 22, 0.28, 10, false)), mats.steelDark);
    g.add(downcomer);

    // Flared chimney stack meeting roof slab cleanly (no gap!)
    const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.38, MAIN_HALL_HEIGHT - 7.0, 16)), mats.steelDark);
    stack.position.y = 7.0 + (MAIN_HALL_HEIGHT - 7.0) * 0.5;
    g.add(stack);

    // Glowing molten firebox door with cast-iron bolted frame & heavy bars
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 1.48, 0.34)), mats.steelDark);
    frame.position.set(0, 1.68, 1.72);
    g.add(frame);
    const grate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 1.12, 0.16)), mats.furnaceGlow);
    grate.position.set(0, 1.68, 1.83);
    g.add(grate);
    for (let i = -0.6; i <= 0.6; i += 0.24) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 1.24, 0.12)), mats.steelDark);
      bar.position.set(i, 1.68, 1.9);
      g.add(bar);
    }

    // Steel slag trough extending from furnace tap-hole to floor
    const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.36, 1.6)), mats.steelRusted);
    trough.position.set(0, 0.48, 2.3);
    g.add(trough);
    const molten = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.08, 1.4)), ingotGlowMat);
    molten.position.set(0, 0.64, 2.28);
    g.add(molten);

    root.add(g);
    addGroundShadow(p.x, p.z, 5.8, 5.8);
    addCollider(p.x, p.z, 2.0, 2.0);
  };
  buildFurnace(13.0, 14.5, -1);
  buildFurnace(16.0, 14.5, 1);

  // Detailed multi-part Industrial Conveyor Belt in Главный цех
  {
    const p = map.cellToWorld(14.5, 18.2);
    const cg = new THREE.Group();
    cg.position.set(p.x, 0, p.z);

    // Side steel C-channel rails
    for (const sz of [-0.68, 0.68]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 0.36, 0.14)), mats.steelRusted);
      rail.position.set(0, 1.18, sz);
      cg.add(rail);
      const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.18, 0.06)), craneYellowMat);
      skirt.position.set(0, 1.48, sz);
      cg.add(skirt);
    }
    // Belt surface
    const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 0.12, 1.16)), rubberMat);
    belt.position.set(0, 1.32, 0);
    cg.add(belt);
    // Instanced spinning-style steel rollers under belt
    const rollerGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 1.32, 10));
    const rollers = new THREE.InstancedMesh(rollerGeo, chromeMat, 13);
    for (let i = 0; i < 13; i++) {
      dummy.position.set(-3.6 + i * 0.6, 1.24, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rollers.setMatrixAt(i, dummy.matrix);
    }
    rollers.instanceMatrix.needsUpdate = true;
    rollers.computeBoundingSphere();
    cg.add(rollers);
    // Gusseted legs anchored with base plates flush on floor
    for (const sx of [-3.4, -1.1, 1.1, 3.4]) {
      for (const sz of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.12, 0.16)), mats.steelDark);
        leg.position.set(sx, 0.56, sz);
        cg.add(leg);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.06, 0.32)), mats.steelRusted);
        foot.position.set(sx, 0.03, sz);
        cg.add(foot);
      }
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.24)), mats.steelDark);
      cross.position.set(sx, 0.42, 0);
      cg.add(cross);
    }
    // Electric drive gearbox housing on side
    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 12)), machineGreenMat);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(3.4, 1.0, 1.12);
    cg.add(motor);
    // Steel billets & glowing hot ingot riding on the conveyor
    for (const [ix, hot] of [[-2.4, false], [-0.4, true], [1.8, false]] as Array<[number, boolean]>) {
      const ingot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.78, 0.28, 0.68)),
        hot ? ingotGlowMat : mats.steelDark,
      );
      ingot.position.set(ix, 1.52, (Math.sin(ix) * 0.1));
      ingot.rotation.y = ix * 0.15;
      cg.add(ingot);
    }
    root.add(cg);
    addGroundShadow(p.x, p.z, 8.8, 2.6);
    addCollider(p.x, p.z, 3.9, 0.85);
  }

  // B. Котельная: High-poly riveted horizontal boilers with domed caps, steam domes, ladders, valves & curved pipes!
  const buildBoiler = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    // Stepped brick cradle arches seated flush on floor
    for (const sx of [-1.85, 1.85]) {
      const cradle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 1.75, 2.8)), mats.wallBrick);
      cradle.position.set(sx, 0.875, 0);
      g.add(cradle);
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.25, 3.1)), mats.wallConcrete);
      pad.position.set(sx, 0.125, 0);
      g.add(pad);
    }

    // Horizontal steel drum + domed hemispherical caps
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 5.2, 22)), mats.steelRusted);
    drum.rotation.z = Math.PI / 2;
    drum.position.y = 2.55;
    drum.castShadow = !isSoftwareGl;
    g.add(drum);
    for (const sx of [-2.6, 2.6]) {
      const domeCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.45, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.steelDark,
      );
      domeCap.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      domeCap.position.set(sx, 2.55, 0);
      g.add(domeCap);
    }
    // Riveted girth straps
    for (const sx of [-1.9, 0, 1.9]) {
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.48, 0.06, 8, 24)), mats.steelDark);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 2.55, 0);
      g.add(strap);
    }
    // Top steam dome + pressure relief pipe ascending to ceiling
    const steamDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 14)), mats.steelDark);
    steamDome.position.set(-0.4, 4.15, 0);
    g.add(steamDome);
    const riserCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.4, 4.6, 0),
      new THREE.Vector3(-0.4, 5.8, 0),
      new THREE.Vector3(-0.4, 6.4, 0.8),
      new THREE.Vector3(-0.4, WALL_HEIGHT, 0.8),
    ]);
    const riser = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(riserCurve, 16, 0.19, 10, false)), mats.pipeWarm);
    g.add(riser);

    // Front glowing furnace hatch + bolted ring + pressure gauge + red handwheel
    const doorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.12, 10, 18)), mats.steelDark);
    doorRing.rotation.y = Math.PI / 2;
    doorRing.position.set(3.25, 2.4, 0);
    g.add(doorRing);
    const door = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.7, 16)), mats.furnaceGlow);
    door.position.set(3.23, 2.4, 0);
    door.rotation.y = Math.PI / 2;
    g.add(door);
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 16)), valveRedMat);
    wheel.position.set(2.9, 1.55, 1.1);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6)), valveRedMat);
      sp.position.set(2.9, 1.55, 1.1);
      sp.rotation.x = (i * Math.PI) / 4;
      g.add(sp);
    }
    // Pressure gauge dial
    const gaugeBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14)), brassMat);
    gaugeBody.rotation.z = Math.PI / 2;
    gaugeBody.position.set(2.92, 3.35, 0.72);
    g.add(gaugeBody);
    const gaugeFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.17, 14)), gaugeFaceMat);
    gaugeFace.rotation.y = Math.PI / 2;
    gaugeFace.position.set(2.98, 3.35, 0.72);
    g.add(gaugeFace);

    // Side steel access ladder anchored flush to floor & drum top
    for (const lx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 4.1, 0.06)), mats.steelDark);
      rail.position.set(-1.1 + lx, 2.05, 1.56);
      g.add(rail);
    }
    for (let ry = 0.45; ry < 4.0; ry += 0.42) {
      const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), mats.steelRusted);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(-1.1, ry, 1.56);
      g.add(rung);
    }

    root.add(g);
    addGroundShadow(p.x, p.z, 7.2, 4.2);
    addCollider(p.x, p.z, 2.9, 1.5);
  };
  buildBoiler(3.0, 14.0, 0);
  buildBoiler(6.0, 18.0, Math.PI);

  // C. РМЦ: Multi-part Soviet Lathes with chuck jaws, carriage, handwheels, tailstock & work lamp!
  const buildLathe = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    // Cast-iron cabinet pedestals + chip pan
    for (const sx of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.92, 1.15)), machineGreenMat);
      leg.position.set(sx, 0.46, 0);
      g.add(leg);
    }
    const chipPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.14, 1.38)), mats.steelDark);
    chipPan.position.set(0, 0.96, 0);
    g.add(chipPan);
    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 0.28, 0.72)), mats.steelRusted);
    bed.position.set(0, 1.15, 0);
    g.add(bed);

    // Geared headstock + chuck + 3 jaws
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.0, 1.02)), machineGreenMat);
    head.position.set(-1.12, 1.65, 0);
    g.add(head);
    const chuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.26, 16)), chromeMat);
    chuck.rotation.z = Math.PI / 2;
    chuck.position.set(-0.52, 1.62, 0);
    g.add(chuck);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.08)), mats.steelDark);
      jaw.position.set(-0.36, 1.62 + Math.sin(a) * 0.16, Math.cos(a) * 0.16);
      jaw.rotation.x = a;
      g.add(jaw);
    }
    // Leadscrew + workpiece rod
    const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 8)), chromeMat);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(0.35, 1.18, 0.42);
    g.add(screw);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 12)), chromeMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0.32, 1.62, 0);
    g.add(rod);

    // Cross-slide carriage + brass handwheels
    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.45, 0.32)), machineGreenMat);
    apron.position.set(0.32, 1.25, 0.46);
    g.add(apron);
    const hw1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.025, 8, 14)), brassMat);
    hw1.position.set(0.18, 1.24, 0.65);
    g.add(hw1);
    const hw2 = hw1.clone();
    hw2.position.set(0.48, 1.48, 0.56);
    g.add(hw2);
    const toolPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.24)), mats.steelDark);
    toolPost.position.set(0.32, 1.64, 0.18);
    g.add(toolPost);

    // Tailstock
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.52, 0.62)), machineGreenMat);
    tail.position.set(1.26, 1.55, 0);
    g.add(tail);
    const quill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.35, 10)), chromeMat);
    quill.rotation.z = Math.PI / 2;
    quill.position.set(0.92, 1.62, 0);
    g.add(quill);

    // Curved gooseneck work lamp mounted to headstock
    const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 6)), mats.steelDark);
    lampArm.position.set(-0.95, 2.45, -0.35);
    lampArm.rotation.z = -0.35;
    g.add(lampArm);
    const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.18, 10)), mats.steelDark);
    shade.position.set(-0.78, 2.75, -0.35);
    shade.rotation.z = -0.6;
    g.add(shade);

    root.add(g);
    addGroundShadow(p.x, p.z, 4.4, 2.4);
    addCollider(p.x, p.z, 1.65, 0.78);
  };
  buildLathe(23.5, 14.5, 0);
  buildLathe(26.2, 18.5, Math.PI);
  buildLathe(23.8, 20.4, 0.08);

  // D. Насосная: Detailed ribbed turbine pump skids with flanged pipes, valve wheels & cooling fins!
  const buildTurbine = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.58, 2.15)), mats.wallConcrete);
    plinth.position.y = 0.29;
    g.add(plinth);
    const skid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.18, 1.75)), mats.steelDark);
    skid.position.y = 0.67;
    g.add(skid);

    // Finned electric motor
    const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.55, 16)), machineGreenMat);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-0.85, 1.44, 0);
    g.add(motor);
    for (let i = -0.56; i <= 0.56; i += 0.22) {
      const fin = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.71, 0.04, 6, 16)), mats.steelDark);
      fin.rotation.y = Math.PI / 2;
      fin.position.set(-0.85 + i, 1.44, 0);
      g.add(fin);
    }

    // Coupling guard
    const coupling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 12)), craneYellowMat);
    coupling.rotation.z = Math.PI / 2;
    coupling.position.set(0.18, 1.44, 0);
    g.add(coupling);

    // Centrifugal volute pump casing + flanges
    const volute = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.82, 0.82, 0.92, 18)), mats.pipeCool);
    volute.rotation.z = Math.PI / 2;
    volute.position.set(0.92, 1.48, 0);
    g.add(volute);
    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, WALL_HEIGHT - 1.8, 12)), mats.pipeCool);
    riser.position.set(0.92, 1.8 + (WALL_HEIGHT - 1.8) * 0.5, 0);
    g.add(riser);
    const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.05, 8, 14)), valveRedMat);
    valve.position.set(0.92, 2.55, 0.38);
    g.add(valve);

    root.add(g);
    addGroundShadow(p.x, p.z, 4.8, 3.0);
    addCollider(p.x, p.z, 1.85, 1.0);
  };
  buildTurbine(4.2, 4.2, 0);
  buildTurbine(5.8, 6.4, Math.PI * 0.5);

  // Horizontal cylindrical coolant receiver tank on concrete saddles in Pump Station NE corner
  {
    const p = map.cellToWorld(6.35, 2.35);
    const tg = new THREE.Group();
    tg.position.set(p.x, 0, p.z);
    for (const sx of [-1.05, 1.05]) {
      const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 1.05, 1.38)), mats.wallConcrete);
      saddle.position.set(sx, 0.525, 0);
      tg.add(saddle);
    }
    const tankCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 2.9, 20)), mats.pipeCool);
    tankCyl.rotation.z = Math.PI / 2;
    tankCyl.position.y = 1.48;
    tg.add(tankCyl);
    for (const sx of [-1.45, 1.45]) {
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.pipeCool,
      );
      dome.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      dome.position.set(sx, 1.48, 0);
      tg.add(dome);
    }
    for (const bx of [-0.95, 0, 0.95]) {
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.78, 0.04, 8, 22)), mats.steelDark);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(bx, 1.48, 0);
      tg.add(strap);
    }
    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, WALL_HEIGHT - 2.24, 10)), mats.steelDark);
    riser.position.set(-0.6, 2.24 + (WALL_HEIGHT - 2.24) * 0.5, 0);
    tg.add(riser);
    const valve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.038, 8, 12)), valveRedMat);
    valve.position.set(-0.6, 2.38, 0.18);
    tg.add(valve);
    root.add(tg);
    addGroundShadow(p.x, p.z, 3.8, 2.2);
    addCollider(p.x, p.z, 1.75, 0.85);
  }

  // Vertical cylindrical fuel-oil storage tank with bund curb, conical roof, sight-glass & pipe riser in Boiler NW corner
  {
    const p = map.cellToWorld(1.85, 11.95);
    const og = new THREE.Group();
    og.position.set(p.x, 0, p.z);
    // Concrete containment bund curb
    const curb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.58, 1.66, 0.34, 18)), mats.wallConcrete);
    curb.position.y = 0.17;
    og.add(curb);
    // Main welded steel tank shell
    const shell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.28, 1.28, 4.35, 22)), mats.steelRusted);
    shell.position.y = 0.34 + 2.175;
    og.add(shell);
    for (const ry of [1.2, 2.35, 3.5, 4.65]) {
      const weld = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.3, 0.038, 6, 24)), mats.steelDark);
      weld.rotation.x = Math.PI / 2;
      weld.position.y = ry;
      og.add(weld);
    }
    // Conical bolted roof + vent pipe reaching ceiling
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.36, 0.62, 22)), mats.steelDark);
    roof.position.y = 4.69 + 0.31;
    og.add(roof);
    const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, WALL_HEIGHT - 5.2, 10)), mats.steelDark);
    vent.position.set(0, 5.2 + (WALL_HEIGHT - 5.2) * 0.5, 0);
    og.add(vent);
    // Sight-glass tube & valve on front face
    const sight = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 8)), chromeMat);
    sight.position.set(0.35, 2.2, 1.35);
    og.add(sight);
    const redWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.035, 8, 12)), valveRedMat);
    redWheel.position.set(-0.32, 1.35, 1.38);
    og.add(redWheel);
    const manway = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 14)), mats.steelDark);
    manway.rotation.x = Math.PI / 2;
    manway.position.set(-0.18, 0.92, 1.28);
    og.add(manway);
    root.add(og);
    addGroundShadow(p.x, p.z, 3.8, 3.8);
    addCollider(p.x, p.z, 1.38, 1.38);
  }

  // E. Подстанция: Multi-fin Transformers, Lathe HV insulators, overhead copper busbars & HERO Switchboard!
  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(map.breaker.x, 0, map.breaker.z);
  const cabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.9, 0.96)), mats.steelDark);
  cabBody.position.y = 1.45;
  breakerGroup.add(cabBody);
  const cabTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.54, 0.14, 1.06)), mats.steelRusted);
  cabTop.position.y = 2.94;
  breakerGroup.add(cabTop);
  // Conduit pipes rising straight from cabinet top to ceiling!
  for (const cx of [-1.2, -0.4, 0.4, 1.2]) {
    addSuspensionRod(map.breaker.x + cx, map.breaker.z, 2.95, WALL_HEIGHT, 0.075);
  }
  const panelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 1.56, 0.14)), mats.lockerBody);
  panelFrame.position.set(0, 1.66, 0.52);
  breakerGroup.add(panelFrame);

  const breakerSlotMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const sm = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x331614,
        emissive: new THREE.Color(0xc92c22),
        emissiveIntensity: 2.8,
        roughness: 0.3,
      }),
    );
    breakerSlotMats.push(sm);
    const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12)), sm);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(-0.78 + i * 0.55, 2.04, 0.6);
    breakerGroup.add(lamp);

    const socket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.44, 0.14)), mats.hazard);
    socket.position.set(-0.78 + i * 0.55, 1.52, 0.6);
    breakerGroup.add(socket);
  }

  const breakerLever = new THREE.Group();
  breakerLever.position.set(0.95, 1.58, 0.62);
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.58, 0.085)), chromeMat);
  arm.position.y = 0.25;
  breakerLever.add(arm);
  const grip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 10)),
    valveRedMat,
  );
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 0.52;
  breakerLever.add(grip);
  breakerLever.rotation.x = -0.6;
  breakerGroup.add(breakerLever);

  const breakerStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1310,
      emissive: new THREE.Color(0xdf3022),
      emissiveIntensity: 3.4,
      roughness: 0.25,
    }),
  );
  const statusBeacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.22, 0.2)), breakerStatusMat);
  statusBeacon.position.set(0, 3.08, 0.34);
  breakerGroup.add(statusBeacon);
  root.add(breakerGroup);
  addGroundShadow(map.breaker.x, map.breaker.z, 4.6, 2.2);
  addCollider(map.breaker.x, map.breaker.z, 1.72, 0.58);

  // High-voltage ribbed transformers with radiator cooling fins, ceramic Lathe insulators & copper busbars
  for (const tx of [12.0, 17.0]) {
    const p = map.cellToWorld(tx, 3.5);
    const tg = new THREE.Group();
    tg.position.set(p.x, 0, p.z);

    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.28, 3.7)), mats.wallConcrete);
    pad.position.y = 0.14;
    tg.add(pad);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.65, 2.9)), mats.steelRusted);
    body.position.y = 1.6;
    tg.add(body);
    // Oil conservator tank mounted atop transformer
    const oilTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 2.4, 14)), mats.steelDark);
    oilTank.rotation.x = Math.PI / 2;
    oilTank.position.set(0.6, 3.35, 0);
    tg.add(oilTank);
    // Cooling radiator fin banks on both sides
    for (let f = -1.1; f <= 1.1; f += 0.31) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 2.1, 0.06)), mats.steelDark);
      fin.position.set(0, 1.6, f);
      tg.add(fin);
    }
    // 3 ribbed ceramic HV insulator stacks using LatheGeometry
    for (const iz of [-0.9, 0, 0.9]) {
      const ins = new THREE.Mesh(hvInsulatorGeo, ceramicMat);
      ins.position.set(-0.45, 2.92, iz);
      tg.add(ins);
      const bus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 3.4, 8)), copperMat);
      bus.position.set(-0.45, 5.65, iz);
      tg.add(bus);
    }
    // Horizontal copper busbars linking across to breaker ceiling rack
    const spanBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 12.0, 8)), copperMat);
    spanBar.rotation.z = Math.PI / 2;
    spanBar.position.set(tx < 14.5 ? 2.4 : -2.4, 6.2, -0.9);
    tg.add(spanBar);

    root.add(tg);
    addGroundShadow(p.x, p.z, 3.6, 4.6);
    addCollider(p.x, p.z, 1.35, 1.85);
  }

  // Yellow safety railings with kick-plates framing Substation bay
  const addRail = (cx: number, cz: number, len: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, 0, p.z);
    rg.rotation.y = rotY;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.08)), railMat);
    topBar.position.y = 1.05;
    const midBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.06, 0.06)), railMat);
    midBar.position.y = 0.58;
    const kick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.14, 0.05)), railMat);
    kick.position.y = 0.07;
    rg.add(topBar, midBar, kick);
    const posts = Math.max(2, Math.round(len / 1.4) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -len * 0.5 + (i / (posts - 1)) * len;
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.1, 0.08)), railMat);
      post.position.set(px, 0.55, 0);
      rg.add(post);
      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.18)), mats.steelDark);
      shoe.position.set(px, 0.02, 0);
      rg.add(shoe);
    }
    root.add(rg);
  };
  addRail(12.0, 4.9, 3.1, 0);
  addRail(17.0, 4.9, 3.1, 0);

  // --- 5B. СКЛАД МЕТАЛЛА: Multi-tier steel pallet racks, coiled steel spools, I-beam stacks & SOVIET FORKLIFT! ---
  const addStorageRack = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const rg = new THREE.Group();
    rg.position.set(p.x, 0, p.z);
    rg.rotation.y = rotY;
    for (const sx of [-1.85, 0, 1.85]) {
      for (const sz of [-0.62, 0.62]) {
        const upright = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 4.0, 0.1)), mats.steelDark);
        upright.position.set(sx, 2.0, sz);
        rg.add(upright);
      }
    }
    for (const sy of [0.18, 1.55, 2.95]) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.09, 1.32)), mats.steelRusted);
      shelf.position.y = sy;
      rg.add(shelf);
    }
    // Load cargo pallets, wooden crates & steel wire spools onto shelves
    const c1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.92, 1.0)), woodMat);
    c1.position.set(-0.95, 0.68, 0);
    const c2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.78, 0.92)), woodDarkMat);
    c2.position.set(0.92, 2.0, 0);
    const spool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.85, 14)), chromeMat);
    spool.rotation.x = Math.PI / 2;
    spool.position.set(-0.92, 2.05, 0);
    const spool2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.78, 14)), copperMat);
    spool2.rotation.z = Math.PI / 2;
    spool2.position.set(0.85, 3.4, 0);
    rg.add(c1, c2, spool, spool2);

    root.add(rg);
    addGroundShadow(p.x, p.z, 4.4, 2.0);
    addCollider(p.x, p.z, rotY === 0 ? 1.95 : 0.78, rotY === 0 ? 0.78 : 1.95);
  };
  addStorageRack(24.2, 2.9, 0);
  addStorageRack(24.2, 7.2, 0);
  addStorageRack(27.0, 5.2, Math.PI / 2);

  // Detailed Soviet Warehouse Forklift in Storage Wing
  {
    const p = map.cellToWorld(25.2, 5.1);
    const fk = new THREE.Group();
    fk.position.set(p.x, 0, p.z);
    fk.rotation.y = -0.65;

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.88, 2.1)), craneYellowMat);
    body.position.set(0, 0.68, -0.2);
    fk.add(body);
    const counterW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 1.05, 0.68)), mats.steelDark);
    counterW.position.set(0, 0.78, -1.2);
    fk.add(counterW);
    // 4 rubber wheels with hubs
    for (const [wx, wz, r] of [[-0.68, 0.55, 0.32], [0.68, 0.55, 0.32], [-0.66, -1.05, 0.25], [0.66, -1.05, 0.25]]) {
      const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.22, 14)), rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, r, wz);
      fk.add(wheel);
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.25, 10)), mats.steelRusted);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, r, wz);
      fk.add(hub);
    }
    // Overhead safety cage
    for (const cx of [-0.58, 0.58]) {
      for (const cz of [-0.88, 0.38]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.08)), mats.steelDark);
        post.position.set(cx, 1.76, cz);
        fk.add(post);
      }
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.08, 1.38)), mats.steelDark);
    roof.position.set(0, 2.46, -0.25);
    fk.add(roof);
    // Twin hydraulic mast rails & steel forks
    for (const mx of [-0.42, 0.42]) {
      const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.75, 0.14)), mats.steelDark);
      mast.position.set(mx, 1.42, 0.96);
      fk.add(mast);
      const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.06, 1.25)), mats.steelRusted);
      fork.position.set(mx * 0.85, 0.14, 1.56);
      fk.add(fork);
    }
    const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.85, 0.08)), mats.steelDark);
    backrest.position.set(0, 0.54, 1.05);
    fk.add(backrest);

    root.add(fk);
    addGroundShadow(p.x, p.z, 2.6, 3.6);
    addCollider(p.x, p.z, 1.05, 1.4);
  }

  // --- 5C. WORKBENCHES WITH VISES, BOLLARDS, TOOL CABINETS & FIRE EXTINGUISHERS ---
  const addWorkbench = (wx: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, wz);
    wg.rotation.y = rotY;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.1, 0.92)), woodMat);
    top.position.y = 0.92;
    wg.add(top);
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.06, 0.78)), mats.steelRusted);
    shelf.position.y = 0.28;
    wg.add(shelf);
    for (const lx of [-0.98, 0.98]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.92, 0.08)), mats.steelDark);
        leg.position.set(lx, 0.46, lz);
        wg.add(leg);
      }
    }
    // Cast-iron bench vise
    const vise = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.24)), mats.steelDark);
    vise.position.set(0.75, 1.08, 0.25);
    wg.add(vise);
    const toolbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.24)), valveRedMat);
    toolbox.position.set(-0.58, 1.08, -0.1);
    wg.add(toolbox);
    root.add(wg);
    addGroundShadow(wx, wz, 2.6, 1.3);
    addCollider(wx, wz, rotY === 0 ? 1.15 : 0.52, rotY === 0 ? 0.52 : 1.15);
  };
  addWorkbench(22.2 * CELL_SIZE, 16.4 * CELL_SIZE, Math.PI / 2);
  addWorkbench(2.4 * CELL_SIZE, 19.6 * CELL_SIZE, Math.PI / 2);
  addWorkbench(17.8 * CELL_SIZE, 27.6 * CELL_SIZE, Math.PI / 2);

  // Wall-mounted red fire extinguishers anchored flush on solid walls
  const addExtinguisher = (wx: number, wz: number, rotY: number) => {
    const eg = new THREE.Group();
    eg.position.set(wx, 1.05, wz);
    eg.rotation.y = rotY;
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 12)), extinguisherRedMat);
    eg.add(tank);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), extinguisherRedMat);
    dome.position.y = 0.31;
    eg.add(dome);
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6)), rubberMat);
    nozzle.position.set(0.06, 0.38, 0.06);
    eg.add(nozzle);
    const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.06)), mats.steelDark);
    bracket.position.set(0, 0.1, -0.12);
    eg.add(bracket);
    root.add(eg);
  };
  addExtinguisher(10.5 * CELL_SIZE + 0.14, 28.0 * CELL_SIZE, Math.PI / 2);
  addExtinguisher(18.5 * CELL_SIZE - 0.14, 28.0 * CELL_SIZE, -Math.PI / 2);
  addExtinguisher(0.5 * CELL_SIZE + 0.14, 18.0 * CELL_SIZE, Math.PI / 2);
  addExtinguisher(28.5 * CELL_SIZE - 0.14, 12.5 * CELL_SIZE, -Math.PI / 2);
  addExtinguisher(0.5 * CELL_SIZE + 0.14, 5.5 * CELL_SIZE, Math.PI / 2);

  // Stacked steel pipes on wooden chocks inside corridors / storage
  const addPipeStack = (cx: number, cz: number, rotY = 0) => {
    const p = map.cellToWorld(cx, cz);
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = rotY;
    for (const sx of [-1.2, 1.2]) {
      const chock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.14, 1.25)), woodDarkMat);
      chock.position.set(sx, 0.07, 0);
      pg.add(chock);
    }
    for (const [py, pz] of [[0.28, -0.28], [0.28, 0], [0.28, 0.28], [0.54, -0.14], [0.54, 0.14]]) {
      const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 10)), mats.steelRusted);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, py, pz);
      pg.add(pipe);
    }
    root.add(pg);
    addGroundShadow(p.x, p.z, 3.6, 1.6);
    addCollider(p.x, p.z, rotY === 0 ? 1.6 : 0.65, rotY === 0 ? 0.65 : 1.6);
  };
  addPipeStack(23.2, 4.8, 0);
  addPipeStack(12.2, 20.8, Math.PI / 2);

  // F. Южная проходная: Heavy Ribbed Double Motorized Gate + Steel Floor Tracks + Guard Booth!
  const gateFrameW = 16.4;
  const gateTopBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateFrameW, 0.96, 1.48)), mats.hazard);
  gateTopBeam.position.set(map.gate.x, 5.45, map.gate.z);
  root.add(gateTopBeam);
  // Concrete support piers anchoring gate frame cleanly into side walls & floor
  for (const s of [-1, 1]) {
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 6.2, 1.35)), mats.wallConcrete);
    pier.position.set(map.gate.x + s * (gateFrameW * 0.5 - 0.4), 3.1, map.gate.z);
    root.add(pier);
  }
  const floorTrack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateFrameW + 6, 0.06, 0.52)), mats.steelDark);
  floorTrack.position.set(map.gate.x, 0.03, map.gate.z);
  root.add(floorTrack);

  const buildGateLeaf = (xOffset: number): THREE.Group => {
    const leaf = new THREE.Group();
    leaf.position.set(map.gate.x + xOffset, 0, map.gate.z);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.9, 4.96, 0.42)), mats.gateMat);
    panel.position.y = 2.5;
    leaf.add(panel);
    for (let rx = -3.0; rx <= 3.0; rx += 1.5) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 4.86, 0.52)), mats.steelDark);
      rib.position.set(rx, 2.5, 0);
      leaf.add(rib);
    }
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.45, 0.54)), mats.hazard);
    bar.position.y = 1.1;
    leaf.add(bar);
    root.add(leaf);
    return leaf;
  };
  const gateLeft = buildGateLeaf(-3.95);
  const gateRight = buildGateLeaf(3.95);

  const gateBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x331210,
      emissive: new THREE.Color(0xe62d20),
      emissiveIntensity: 3.8,
      roughness: 0.2,
    }),
  );
  const gateBeaconBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 12)), mats.steelDark);
  gateBeaconBase.position.set(map.gate.x, 6.01, map.gate.z - 0.35);
  const gateBeacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.46, 12)), gateBeaconMat);
  gateBeacon.position.set(map.gate.x, 6.3, map.gate.z - 0.35);
  root.add(gateBeaconBase, gateBeacon);

  // Exterior distant night silhouette towers beyond South Gate
  const siloMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.96 }));
  for (const [ox, oz, r, h] of [
    [-22, 26, 4.5, 28],
    [18, 30, 3.2, 34],
    [32, 20, 5.5, 22],
    [-8, 42, 6.0, 26],
  ]) {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.8, r, h, 12)), siloMat);
    tower.position.set(map.gate.x + ox, h * 0.5, map.gate.z + oz);
    root.add(tower);
  }

  // --- 6. INSTANCED ENVIRONMENTAL PROPS (Ribbed drums & framed wooden crates) ---
  const drumSpots: Array<[number, number]> = [
    [11.8, 27.6], [12.4, 28.0], [17.4, 27.5],
    [12.2, 12.2], [17.2, 12.5], [17.0, 19.2],
    [2.4, 19.2], [2.9, 19.5], [6.8, 12.4],
    [22.4, 19.6], [27.0, 13.0], [26.8, 20.6],
    [23.2, 3.6], [23.8, 3.9], [27.2, 6.8],
    [5.8, 2.8], [6.3, 3.0], [11.6, 5.8],
  ];
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 1.05, 14));
  const drumRibGeo = trackGeo(new THREE.TorusGeometry(0.385, 0.025, 6, 14));
  const drumInst = new THREE.InstancedMesh(drumGeo, mats.pipeWarm, drumSpots.length);
  const drumRibInst = new THREE.InstancedMesh(drumRibGeo, mats.steelDark, drumSpots.length * 2);
  const tintColor = new THREE.Color();
  drumSpots.forEach(([cx, cz], i) => {
    const p = map.cellToWorld(cx, cz);
    const s = 0.92 + (i % 4) * 0.04;
    dummy.position.set(p.x, 0.525 * s, p.z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    drumInst.setMatrixAt(i, dummy.matrix);
    tintColor.setHex(i % 3 === 0 ? 0x3b585f : i % 3 === 1 ? 0x7e4226 : 0x51594d);
    drumInst.setColorAt(i, tintColor);

    for (let r = 0; r < 2; r++) {
      dummy.position.set(p.x, (r === 0 ? 0.35 : 0.72) * s, p.z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      drumRibInst.setMatrixAt(i * 2 + r, dummy.matrix);
    }
    addGroundShadow(p.x, p.z, 1.35, 1.35);
  });
  [drumInst, drumRibInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    root.add(m);
  });
  if (drumInst.instanceColor) drumInst.instanceColor.needsUpdate = true;

  // Braced wooden shipping crates
  const crateSpots: Array<[number, number, number]> = [
    [16.8, 28.0, 0.2], [23.2, 7.2, 0.5], [27.2, 4.4, 0.1],
    [11.4, 21.6, -0.3], [7.2, 20.6, 0.4], [21.6, 12.2, -0.15],
  ];
  const crateGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.9, 1.1));
  const crateTrimGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.1, 1.18));
  const crateInst = new THREE.InstancedMesh(crateGeo, woodMat, crateSpots.length);
  const crateTrimInst = new THREE.InstancedMesh(crateTrimGeo, woodDarkMat, crateSpots.length * 2);
  crateSpots.forEach(([cx, cz, ry], i) => {
    const p = map.cellToWorld(cx, cz);
    dummy.position.set(p.x, 0.45, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    crateInst.setMatrixAt(i, dummy.matrix);

    for (let t = 0; t < 2; t++) {
      dummy.position.set(p.x, t === 0 ? 0.05 : 0.85, p.z);
      dummy.updateMatrix();
      crateTrimInst.setMatrixAt(i * 2 + t, dummy.matrix);
    }
    addGroundShadow(p.x, p.z, 1.9, 1.9);
  });
  [crateInst, crateTrimInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    root.add(m);
  });

  // --- 7. STEEL LOCKERS (verified wall-flush, interactive hiding!) ---
  const lockerRigs = new Map<string, LockerRig>();
  for (const l of map.lockers) {
    const lg = new THREE.Group();
    lg.position.set(l.x, 0, l.z);
    lg.rotation.y = l.rotY;

    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 2.38, 0.08)), mats.lockerBody);
    back.position.set(0, 1.19, -0.48);
    const sideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.38, 1.0)), mats.lockerBody);
    sideL.position.set(-0.59, 1.19, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.59;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.09, 1.04)), mats.lockerBody);
    top.position.set(0, 2.34, 0.02);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.14, 1.02)), mats.steelDark);
    base.position.set(0, 0.07, 0.01);
    lg.add(back, sideL, sideR, top, base);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.56, 1.2, 0.49);
    const doorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 2.18, 0.06)), mats.lockerDoor);
    doorMesh.position.set(0.56, 0, 0);
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.24, 0.08)), chromeMat);
    handle.position.set(0.98, 0, 0.06);
    doorPivot.add(doorMesh, handle);
    lg.add(doorPivot);

    root.add(lg);
    addGroundShadow(l.x, l.z, 2.1, 1.8);
    lockerRigs.set(l.id, { id: l.id, doorPivot, openAmount: 0, targetOpen: 0 });
  }

  // --- 8. GROUNDED COLLECTIBLES: FUSES (no floating halo ring!), BATTERIES, NOTES ---
  const fuseMeshes = new Map<string, THREE.Group>();
  for (const f of map.fuses) {
    // Heavy steel fuse pedestal anchored flush to floor
    const pedBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.16, 1.06)), mats.wallConcrete);
    pedBase.position.set(f.x, 0.08, f.z);
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.84, 0.78)), mats.steelDark);
    ped.position.set(f.x, 0.58, f.z);
    const pedTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.08, 0.9)), mats.hazard);
    pedTop.position.set(f.x, 1.04, f.z);
    // Steel contact clips holding the fuse flush on pedestal
    const clipL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.18, 0.26)), brassMat);
    clipL.position.set(f.x - 0.24, 1.15, f.z);
    const clipR = clipL.clone();
    clipR.position.x = f.x + 0.24;
    root.add(pedBase, ped, pedTop, clipL, clipR);
    addGroundShadow(f.x, f.z, 1.8, 1.8);
    addCollider(f.x, f.z, 0.52, 0.52);

    // Physical industrial cartridge fuse resting cleanly inside clips (NO floating halo marker!)
    const fg = new THREE.Group();
    fg.position.set(f.x, 1.24, f.z);
    fg.rotation.z = Math.PI / 2;
    const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.54, 14)), mats.fuseGlow);
    fg.add(core);
    for (const cy of [-0.25, 0.25]) {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.1, 14)), brassMat);
      cap.position.y = cy;
      fg.add(cap);
    }
    root.add(fg);
    fuseMeshes.set(f.id, fg);
  }

  const batteryMeshes = new Map<string, THREE.Group>();
  for (const b of map.batteries) {
    // Low grounded rubber mat/pallet pad so batteries never float
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.06, 0.55)), mats.steelDark);
    pad.position.set(b.x, 0.03, b.z);
    root.add(pad);
    addGroundShadow(b.x, b.z, 0.9, 0.9);

    const bg = new THREE.Group();
    bg.position.set(b.x, 0.27, b.z);
    const cell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 12)), mats.batteryGlow);
    bg.add(cell);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.07, 12)), brassMat);
    cap.position.y = 0.21;
    bg.add(cap);
    const nub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8)), chromeMat);
    nub.position.y = 0.26;
    bg.add(nub);
    root.add(bg);
    batteryMeshes.set(b.id, bg);
  }

  const noteMeshes = new Map<string, THREE.Mesh>();
  for (const n of map.notes) {
    const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.78, 0.75)), woodMat);
    crate.position.set(n.x, 0.39, n.z);
    root.add(crate);
    addGroundShadow(n.x, n.z, 1.35, 1.35);

    const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.54)), mats.notePaper);
    sheet.rotation.x = -Math.PI / 2;
    sheet.rotation.z = n.rotY;
    sheet.position.set(n.x, 0.79, n.z);
    root.add(sheet);
    noteMeshes.set(n.id, sheet);
  }

  // --- 9. SUSPENDED FLICKERING FLUORESCENT FIXTURES & EMERGENCY BEACONS (anchored to ceiling!) ---
  const animatedLights: AnimatedLightEntry[] = [];
  for (const lf of map.lights) {
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: lf.color,
        emissive: new THREE.Color(lf.color),
        emissiveIntensity: lf.kind === 'emergency' ? 3.2 : 2.1,
        roughness: 0.2,
      }),
    );
    const ceilY = ceilingHeightAt(lf.x, lf.z);

    if (lf.kind === 'fluorescent') {
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.42)), mats.steelDark);
      housing.position.set(lf.x, lf.y + 0.35, lf.z);
      const reflector = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.04, 0.36)), mats.steelRusted);
      reflector.position.set(lf.x, lf.y + 0.29, lf.z);
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.92, 10)), bulbMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(lf.x, lf.y + 0.22, lf.z);
      root.add(housing, reflector, tube);

      // Twin steel suspension rods running cleanly from lamp housing up to ceiling slab!
      addSuspensionRod(lf.x - 0.85, lf.z, lf.y + 0.42, ceilY, 0.025);
      addSuspensionRod(lf.x + 0.85, lf.z, lf.y + 0.42, ceilY, 0.025);

      // Soft Fresnel volumetric dust cone (zero hard triangle edges!)
      const coneH = Math.max(3.6, lf.y - 0.5);
      const coneMat = makeVolumetricConeMat(lf.color, 0.072);
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.65, coneH, 18, 1, true)), coneMat);
      cone.position.set(lf.x, lf.y + 0.2 - coneH * 0.5, lf.z);
      root.add(cone);
    } else if (lf.kind === 'emergency' || lf.kind === 'gate') {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10)), mats.steelDark);
      cap.position.set(lf.x, lf.y + 0.4, lf.z);
      const cage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.21, 0.28, 10)), bulbMat);
      cage.position.set(lf.x, lf.y + 0.22, lf.z);
      root.add(cap, cage);
      // Rigid steel drop-pipe anchored directly to ceiling!
      addSuspensionRod(lf.x, lf.z, lf.y + 0.44, ceilY, 0.032);

      const coneH = 4.4;
      const eConeMat = makeVolumetricConeMat(lf.color, 0.095);
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.85, coneH, 18, 1, true)), eConeMat);
      cone.position.set(lf.x, lf.y + 0.18 - coneH * 0.5, lf.z);
      root.add(cone);
    }

    animatedLights.push({
      x: lf.x,
      y: lf.y,
      z: lf.z,
      color: lf.color,
      distance: lf.distance,
      currentIntensity: lf.intensity,
      currentColor: lf.color,
      bulbMat,
      kind: lf.kind,
      baseIntensity: lf.intensity,
      flickerSpeed: lf.flickerSpeed,
      flickerSeed: lf.flickerSeed,
    });
  }

  // --- 10. PARTICLE SYSTEMS: STEAM, DUST, WALL-MOUNTED SPARKING BOXES ---
  const steamPerVent = 22;
  const steamTotal = map.steamVents.length * steamPerVent;
  const steamPos = new Float32Array(steamTotal * 3);
  const steamData: BuiltFactory['steamData'] = [];
  for (let v = 0; v < map.steamVents.length; v++) {
    const vent = map.steamVents[v];
    for (let i = 0; i < steamPerVent; i++) {
      const k = v * steamPerVent + i;
      const life = Math.random() * 2.4;
      steamData.push({
        ox: vent.x,
        oy: vent.y,
        oz: vent.z,
        dx: vent.dirX,
        dy: vent.dirY,
        dz: vent.dirZ,
        life,
        maxLife: 2.0 + Math.random() * 1.4,
        speed: 1.0 + Math.random() * 0.9,
      });
      steamPos[k * 3] = vent.x;
      steamPos[k * 3 + 1] = vent.y;
      steamPos[k * 3 + 2] = vent.z;
    }
  }
  const steamGeo = trackGeo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = trackMat(
    new THREE.PointsMaterial({
      map: mats.softParticleTex,
      color: 0xaebbc2,
      size: 1.85,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.NormalBlending,
    }),
  );
  const steamParticles = new THREE.Points(steamGeo, steamMat);
  steamParticles.frustumCulled = false;
  root.add(steamParticles);

  const dustCount = 340;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = 8 + Math.random() * (totalW - 16);
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 8.2;
    dustPos[i * 3 + 2] = 8 + Math.random() * (totalH - 16);
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: mats.softParticleTex,
      color: 0xbcb39f,
      size: 0.18,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dustParticles = new THREE.Points(dustGeo, dustMat);
  dustParticles.frustumCulled = false;
  root.add(dustParticles);

  // Wall-anchored sparking electrical junction boxes WITH steel conduit pipes running floor-to-ceiling!
  const sparkSystems: SparkSystem[] = [];
  for (const sb of map.sparkBoxes) {
    const ceilY = ceilingHeightAt(sb.x, sb.z);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.28)), mats.steelDark);
    box.position.set(sb.x, 2.25, sb.z);
    box.rotation.y = sb.rotY;
    root.add(box);
    // Steel conduit running up to ceiling AND down to floor
    const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, ceilY, 8)), mats.steelRusted);
    conduit.position.set(sb.x, ceilY * 0.5, sb.z);
    root.add(conduit);

    const sparkCount = 18;
    const positions = new Float32Array(sparkCount * 3);
    const velocities = new Float32Array(sparkCount * 3);
    const life = new Float32Array(sparkCount);
    const sg = trackGeo(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sm = trackMat(
      new THREE.PointsMaterial({
        color: 0xffc668,
        size: 0.24,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const pts = new THREE.Points(sg, sm);
    pts.frustumCulled = false;
    root.add(pts);

    sparkSystems.push({
      origin: new THREE.Vector3(sb.x, 2.2, sb.z),
      dir: new THREE.Vector3(Math.sin(sb.rotY), 0.2, Math.cos(sb.rotY)),
      points: pts,
      positions,
      velocities,
      life,
      timer: 0.8 + Math.random() * 2.5,
      burstIntensity: 0,
    });
  }

  // --- 11. RETRO CASSETTE TAPE PLAYERS ON STEEL WORKBENCHES ---
  const tapeRigs = new Map<string, TapeRig>();
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.46, metalness: 0.68 }),
  );
  const reelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xceb882, roughness: 0.48, metalness: 0.35 }),
  );
  for (const tp of map.tapes) {
    const tg = new THREE.Group();
    tg.position.set(tp.x, 0, tp.z);
    tg.rotation.y = tp.rotY;

    // 4-leg grounded steel pedestal table
    for (const lx of [-0.5, 0.5]) {
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.0, 0.06)), mats.steelRusted);
        leg.position.set(lx, 0.5, lz);
        tg.add(leg);
      }
    }
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.08, 0.72)), mats.diamondPlate);
    deskTop.position.y = 1.02;
    tg.add(deskTop);

    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.24, 0.44)), deckMat);
    deck.position.set(0, 1.18, 0);
    tg.add(deck);
    const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.04)), mats.steelDark);
    grille.position.set(-0.14, 1.17, 0.22);
    tg.add(grille);

    const reelGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14));
    const reelL = new THREE.Mesh(reelGeo, reelMat);
    reelL.position.set(-0.14, 1.31, 0);
    const reelR = new THREE.Mesh(reelGeo, reelMat);
    reelR.position.set(0.14, 1.31, 0);
    tg.add(reelL, reelR);

    const ledMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3b2c,
        emissive: new THREE.Color(0xff2a1c),
        emissiveIntensity: 3.0,
        roughness: 0.2,
      }),
    );
    const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), ledMat);
    led.position.set(0.24, 1.24, 0.23);
    tg.add(led);

    root.add(tg);
    addGroundShadow(tp.x, tp.z, 1.9, 1.5);
    tapeRigs.set(tp.id, { id: tp.id, ledMat, reelL, reelR, playing: false });
  }

  // --- 12. ARCHITECTURAL HAZARD LINTEL ARCHWAYS WITH SAFETY BOLLARDS ---
  const addArch = (cx: number, cz: number, rotY: number, width = 8.4) => {
    const p = map.cellToWorld(cx, cz);
    const ag = new THREE.Group();
    ag.position.set(p.x, 0, p.z);
    ag.rotation.y = rotY;
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.48, 0.62)), mats.hazard);
    beam.position.y = 4.6;
    ag.add(beam);
    for (const s of [-1, 1]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 4.84, 0.56)), mats.steelRusted);
      jamb.position.set(s * (width * 0.5 - 0.18), 2.42, 0);
      ag.add(jamb);
      // Flanged yellow/black safety bollard guarding each arch jamb
      const bx = s * (width * 0.5 - 0.62);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.08, 10)), mats.steelDark);
      base.position.set(bx, 0.04, 0);
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 1.05, 12)), craneYellowMat);
      bollard.position.set(bx, 0.56, 0);
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.24, 12)), mats.hazard);
      band.position.set(bx, 0.84, 0);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), craneYellowMat);
      cap.position.set(bx, 1.08, 0);
      ag.add(base, bollard, band, cap);
    }
    root.add(ag);
  };
  addArch(14.5, 22.8, 0, 12.4);
  addArch(14.5, 10.2, 0, 8.2);
  addArch(10.5, 12.5, Math.PI / 2, 8.2);
  addArch(18.5, 12.5, Math.PI / 2, 8.2);
  addArch(14.5, 26.8, 0, 10.2);

  // --- 13. SOVIET SUSPENDED SIGNS (framed & anchored by steel rods straight up to ceiling!) ---
  const addHangingSign = (
    cx: number,
    cz: number,
    y: number,
    rotY: number,
    title: string,
    sub: string,
    accent: string,
    arrow: 'left' | 'right' | 'up' | 'down' | 'none',
  ) => {
    const tex = createWallSignTexture(title, sub, accent, arrow);
    signTextures.push(tex);
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    const p = map.cellToWorld(cx, cz);
    const sg = new THREE.Group();
    sg.position.set(p.x, y, p.z);
    sg.rotation.y = rotY;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.96, 1.32, 0.1)), mats.steelDark);
    sg.add(frame);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.18)), mat);
    face.position.z = 0.056;
    const faceBack = face.clone();
    faceBack.position.z = -0.056;
    faceBack.rotation.y = Math.PI;
    sg.add(face, faceBack);
    root.add(sg);

    // Anchor twin hanger rods from sign top frame straight up to exact ceiling slab!
    const ceilY = ceilingHeightAt(p.x, p.z);
    const dx = Math.cos(rotY) * 1.45;
    const dz = -Math.sin(rotY) * 1.45;
    addSuspensionRod(p.x - dx, p.z - dz, y + 0.65, ceilY, 0.026);
    addSuspensionRod(p.x + dx, p.z + dz, y + 0.65, ceilY, 0.026);
  };

  addHangingSign(14.5, 25.4, 4.35, 0, 'ГЛАВНЫЙ ЦЕХ', 'СБОР ПРЕДОХРАНИТЕЛЕЙ', '#e06646', 'up');
  addHangingSign(11.6, 24.1, 3.9, 0, 'КОТЕЛЬНАЯ', 'К-1 · ЗАПАД', '#f0a23a', 'left');
  addHangingSign(17.4, 24.1, 3.9, 0, 'РМЦ', 'Р-2 · ВОСТОК', '#4cc4b0', 'right');
  addHangingSign(14.5, 10.2, 5.2, 0, 'ПОДСТАНЦИЯ', 'РУБИЛЬНИК · СЕВЕР', '#d9b44a', 'up');
  addHangingSign(10.8, 12.6, 4.2, Math.PI / 2, 'КОТЕЛЬНАЯ', 'К-1', '#f0a23a', 'up');
  addHangingSign(18.2, 12.6, 4.2, -Math.PI / 2, 'РМЦ', 'Р-2', '#4cc4b0', 'up');
  addHangingSign(14.5, 22.8, 4.8, Math.PI, 'ЮЖНАЯ ПРОХОДНАЯ', 'ВЫХОД', '#6fe39c', 'up');
  addHangingSign(9.5, 8.6, 4.2, 0, 'НАСОСНАЯ', 'Н-3 · С-З', '#4ea8de', 'left');
  addHangingSign(19.5, 8.6, 4.2, 0, 'СКЛАД', 'БАТАРЕИ Д-37', '#94a86e', 'right');

  // NOTE: No glowing floor chevron markers painted on the 3D world — all objective markers live solely on Radar / Map!
  const floorArrowMats: THREE.MeshBasicMaterial[] = [];

  return {
    root,
    animatedLights,
    lockerRigs,
    fuseMeshes,
    batteryMeshes,
    noteMeshes,
    tapeRigs,
    breakerLever,
    breakerSlotMats,
    breakerStatusMat,
    gateLeft,
    gateRight,
    gateBeaconMat,
    craneTrolley,
    fanBlades,
    floorArrowMats,
    steamParticles,
    steamData,
    dustParticles,
    sparkSystems,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
      signTextures.forEach((t) => t.dispose());
    },
  };
}
