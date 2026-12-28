import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from './assetUrl';

export type FactoryModelKey =
  | 'barrel'
  | 'barrel_stove'
  | 'metal_toolbox'
  | 'trash_can'
  | 'trash_can_rust'
  | 'pipe_wrench'
  | 'portable_generator'
  | 'power_box'
  | 'wooden_crate'
  | 'cross_pein_hammer'
  | 'crowbar'
  | 'industrial_wall_lamp'
  | 'jerrycan'
  | 'jerrycan_green'
  | 'sledgehammer'
  | 'street_lamp'
  | 'tool_cart'
  | 'utility_box_1'
  | 'utility_box_2'
  | 'concrete_road_barrier'
  | 'crt_monitor'
  | 'fire_alarm'
  | 'security_camera'
  | 'worn_metal_rack';

export interface NormalizedModelAsset {
  key: FactoryModelKey;
  scene: THREE.Group;
  size: THREE.Vector3;
}

export interface ModelAssetPack {
  models: Partial<Record<FactoryModelKey, NormalizedModelAsset>>;
  utilityBoxDiffTex: THREE.Texture | null;
  dispose: () => void;
}

const GLTF_URLS: Record<
  Exclude<FactoryModelKey, 'trash_can' | 'trash_can_rust'>,
  string
> = {
  barrel: assetUrl('assets/models/barrel_03/barrel_03_2k.gltf'),
  barrel_stove: assetUrl('assets/models/barrel_stove/barrel_stove_1k.gltf'),
  metal_toolbox: assetUrl('assets/models/metal_toolbox/metal_toolbox_1k.gltf'),
  pipe_wrench: assetUrl('assets/models/pipe_wrench/pipe_wrench_1k.gltf'),
  portable_generator: assetUrl('assets/models/portable_generator/portable_generator_2k.gltf'),
  power_box: assetUrl('assets/models/power_box_01/power_box_01_1k.gltf'),
  wooden_crate: assetUrl('assets/models/wooden_crate_01/wooden_crate_01_2k.gltf'),
  cross_pein_hammer: assetUrl('assets/models/cross_pein_hammer/cross_pein_hammer_1k.gltf'),
  crowbar: assetUrl('assets/models/crowbar_01/crowbar_01_1k.gltf'),
  industrial_wall_lamp: assetUrl('assets/models/industrial_wall_lamp/industrial_wall_lamp_1k.gltf'),
  jerrycan: assetUrl('assets/models/metal_jerrycan/metal_jerrycan_1k.gltf'),
  jerrycan_green: assetUrl('assets/models/metal_jerrycan_green/metal_jerrycan_green_1k.gltf'),
  sledgehammer: assetUrl('assets/models/sledgehammer_01/sledgehammer_01_1k.gltf'),
  street_lamp: assetUrl('assets/models/street_lamp_02/street_lamp_02_1k.gltf'),
  tool_cart: assetUrl('assets/models/tool_cart/tool_cart_1k.gltf'),
  utility_box_1: assetUrl('assets/models/utility_box_01/utility_box_01_1k.gltf'),
  utility_box_2: assetUrl('assets/models/utility_box_02/utility_box_02_1k.gltf'),
  concrete_road_barrier: assetUrl('assets/models/concrete_road_barrier/concrete_road_barrier_1k.gltf'),
  crt_monitor: assetUrl('assets/models/crt_monitor/scene.gltf'),
  fire_alarm: assetUrl('assets/models/fire_alarm/fire_alarm_1k.gltf'),
  security_camera: assetUrl('assets/models/security_camera_01/security_camera_01_1k.gltf'),
  worn_metal_rack: assetUrl('assets/models/worn_metal_rack/worn_metal_rack_1k.gltf'),
};

const TRASH_CAN_URL = assetUrl('assets/models/metal_trash_can/metal_trash_can_1k.gltf');
const UTILITY_BOX_TEX_URL = assetUrl('assets/models/utility_box_01/utility_box_01_diff_1k.jpg');

/**
 * Normalizes a GLTF mesh subtree: applies anisotropy, proper color spaces,
 * strips costly transmission passes on tiny glass lenses, tunes emissive lamp bulbs,
 * sets shadow flags, and re-pivots at bottom-center (or wall-flush z=0 for lamps).
 */
const SMALL_NO_SHADOW_KEYS = new Set<FactoryModelKey>([
  'power_box',
  'metal_toolbox',
  'pipe_wrench',
  'crowbar',
  'cross_pein_hammer',
  'sledgehammer',
  'jerrycan',
  'jerrycan_green',
  'trash_can',
  'trash_can_rust',
  'industrial_wall_lamp',
  'street_lamp',
  'crt_monitor',
  'fire_alarm',
  'security_camera',
]);

function capTextureSize(tex: THREE.Texture | null | undefined, maxDim: number): void {
  if (!tex || !tex.image) return;
  const img = tex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap;
  const w = (img as HTMLImageElement).naturalWidth || img.width || 0;
  const h = (img as HTMLImageElement).naturalHeight || img.height || 0;
  if (w <= maxDim && h <= maxDim) return;
  if (w <= 0 || h <= 0) return;
  const scale = maxDim / Math.max(w, h);
  const nw = Math.max(1, Math.round(w * scale));
  const nh = Math.max(1, Math.round(h * scale));
  try {
    const c = document.createElement('canvas');
    c.width = nw;
    c.height = nh;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img as CanvasImageSource, 0, 0, nw, nh);
    tex.image = c;
    tex.needsUpdate = true;
  } catch {
    // Keep original image if canvas draw fails
  }
}

function normalizeModelGroup(
  raw: THREE.Object3D,
  anisotropy: number,
  isSoftwareGl: boolean,
  isTouchHardware: boolean,
  envIntensity = 1.15,
  centerZ = true,
  key?: FactoryModelKey,
): { group: THREE.Group; size: THREE.Vector3 } {
  const maxTexDim = isSoftwareGl ? 512 : 1024;
  // Sketchfab CRT monitor faces +X in source FBX export; rotate so screen faces +Z like all other assets
  if (key === 'crt_monitor') {
    raw.rotation.y = -Math.PI / 2;
  }
  raw.updateMatrixWorld(true);
  const allowCastShadow =
    !isSoftwareGl && !isTouchHardware && !(key && SMALL_NO_SHADOW_KEYS.has(key));
  const replacedMats = new Set<THREE.Material>();
  const keptTexs = new Set<THREE.Texture>();
  raw.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = allowCastShadow;
    mesh.receiveShadow = !isTouchHardware;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = mats.map((m) => {
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;
      const matName = (m.name || '').toLowerCase();

      // Glowing bulb inside street lamp
      if (matName.includes('bulb')) {
        replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          color: 0xffd596,
          emissive: new THREE.Color(0xffaa44),
          emissiveIntensity: 3.0,
          roughness: 0.28,
          metalness: 0.05,
        });
      }

      // Frosted industrial caged sconce / street lamp glass (avoid costly transmission pass)
      if (matName.includes('wall_lamp_glass')) {
        replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          color: 0xffe4bc,
          emissive: new THREE.Color(0xffb454),
          emissiveIntensity: 2.0,
          transparent: true,
          opacity: 0.88,
          roughness: 0.30,
          metalness: 0.05,
        });
      }

      if (matName.includes('street_lamp_02_glass')) {
        replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          color: 0xffe7c2,
          emissive: new THREE.Color(0xffa942),
          emissiveIntensity: 0.8,
          transparent: true,
          opacity: 0.34,
          roughness: 0.30,
          metalness: 0.08,
          depthWrite: false,
        });
      }

      if (matName.includes('security_camera_01_glass')) {
        replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          color: 0x101820,
          roughness: 0.28,
          metalness: 0.32,
          transparent: true,
          opacity: 0.86,
          envMapIntensity: 0.30,
          depthWrite: false,
        });
      }

      // Avoid costly transmission & clearcoat passes on small gauge glass
      if (m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0.05) {
        replacedMats.add(m);
        return new THREE.MeshStandardMaterial({
          color: 0xbcd0d8,
          transparent: true,
          opacity: 0.36,
          roughness: 0.38,
          metalness: 0.08,
          envMapIntensity: 0.26,
          depthWrite: false,
        });
      }

      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.anisotropy = anisotropy;
        capTextureSize(m.map, maxTexDim);
      }
      if (m.normalMap) {
        m.normalMap.anisotropy = anisotropy;
        capTextureSize(m.normalMap, isSoftwareGl ? 256 : 512);
      }
      if (m.roughnessMap) {
        m.roughnessMap.anisotropy = anisotropy;
        capTextureSize(m.roughnessMap, isSoftwareGl ? 256 : 512);
      }
      if (m.metalnessMap) {
        m.metalnessMap.anisotropy = anisotropy;
        capTextureSize(m.metalnessMap, isSoftwareGl ? 256 : 512);
      }
      if (m.aoMap) {
        m.aoMap.anisotropy = anisotropy;
        capTextureSize(m.aoMap, isSoftwareGl ? 256 : 512);
      }
      if (key === 'industrial_wall_lamp' && m.emissiveMap) {
        m.emissiveIntensity = 1.05;
        capTextureSize(m.emissiveMap, 256);
      }
      if (key === 'crt_monitor' && !m.roughnessMap) {
        m.roughness = 0.62;
        m.metalness = 0.08;
      } else if (!m.roughnessMap) {
        m.roughness = Math.max(m.roughness, 0.38);
      }
      if (m.normalMap) {
        m.normalScale.multiplyScalar(0.8);
      }
      m.envMapIntensity = envIntensity;
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) keptTexs.add(value);
      }
      return m;
    });
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
  });
  replacedMats.forEach((m) => {
    for (const value of Object.values(m)) {
      if (value instanceof THREE.Texture && !keptTexs.has(value)) {
        value.dispose();
      }
    }
    m.dispose();
  });

  const box = new THREE.Box3().setFromObject(raw);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const wrapper = new THREE.Group();
  raw.position.x -= center.x;
  raw.position.y -= box.min.y;
  if (centerZ) {
    raw.position.z -= center.z;
  } else {
    // Keep wall-mount back flush at z=0
    raw.position.z -= box.min.z;
  }
  wrapper.add(raw);
  wrapper.updateMatrixWorld(true);

  return { group: wrapper, size };
}

function disposeObjectSubtree(obj: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();

  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geos.add(mesh.geometry);
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of list) {
      if (!m) continue;
      mats.add(m);
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) {
          texs.add(value);
        }
      }
    }
  });

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}

/**
 * Splits the two metal trash cans packed side-by-side inside `metal_trash_can_1k.gltf`
 * into two standalone normalized groups (`trash_can` and `trash_can_rust`).
 */
function splitTrashCans(
  scene: THREE.Group,
  anisotropy: number,
  isSoftwareGl: boolean,
  isTouchHardware: boolean,
): { clean: NormalizedModelAsset | null; rust: NormalizedModelAsset | null } {
  const cleanGroup = new THREE.Group();
  const rustGroup = new THREE.Group();

  scene.updateMatrixWorld(true);
  const children = [...scene.children];
  for (const child of children) {
    const name = child.name.toLowerCase();
    if (name.includes('rust')) {
      rustGroup.add(child);
    } else {
      cleanGroup.add(child);
    }
  }

  let clean: NormalizedModelAsset | null = null;
  let rust: NormalizedModelAsset | null = null;

  if (cleanGroup.children.length > 0) {
    const norm = normalizeModelGroup(
      cleanGroup,
      anisotropy,
      isSoftwareGl,
      isTouchHardware,
      0.26,
      true,
      'trash_can',
    );
    clean = { key: 'trash_can', scene: norm.group, size: norm.size };
  }
  if (rustGroup.children.length > 0) {
    const norm = normalizeModelGroup(
      rustGroup,
      anisotropy,
      isSoftwareGl,
      isTouchHardware,
      0.24,
      true,
      'trash_can_rust',
    );
    rust = { key: 'trash_can_rust', scene: norm.group, size: norm.size };
  }

  return { clean, rust };
}

export async function loadFactoryModels(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isTouchHardware = false,
): Promise<ModelAssetPack> {
  THREE.Cache.enabled = true;
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 1;
  const anisotropy = isTouchHardware ? Math.min(4, maxAniso) : Math.min(8, maxAniso);
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const models: Partial<Record<FactoryModelKey, NormalizedModelAsset>> = {};
  let utilityBoxDiffTex: THREE.Texture | null = null;

  const loadSingleGltf = (
    key: Exclude<FactoryModelKey, 'trash_can' | 'trash_can_rust'>,
    url: string,
  ) =>
    new Promise<void>((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          const isWallMount =
            key === 'industrial_wall_lamp' ||
            key === 'street_lamp' ||
            key === 'fire_alarm' ||
            key === 'security_camera';
          const env =
            key === 'portable_generator' ||
            key === 'metal_toolbox' ||
            key === 'pipe_wrench' ||
            key === 'tool_cart' ||
            key === 'crowbar' ||
            key === 'cross_pein_hammer' ||
            key === 'sledgehammer' ||
            key === 'security_camera'
              ? 0.34
              : key === 'concrete_road_barrier'
                ? 0.18
                : key === 'crt_monitor'
                  ? 0.24
                  : 0.28;
          const norm = normalizeModelGroup(
            gltf.scene,
            anisotropy,
            isSoftwareGl,
            isTouchHardware,
            env,
            !isWallMount,
            key,
          );
          models[key] = { key, scene: norm.group, size: norm.size };
          resolve();
        },
        undefined,
        (err) => {
          console.warn(`[ModelLibrary] Failed to load ${key} (${url}):`, err);
          resolve();
        },
      );
    });

  const loadTrashCan = () =>
    new Promise<void>((resolve) => {
      gltfLoader.load(
        TRASH_CAN_URL,
        (gltf) => {
          const { clean, rust } = splitTrashCans(
            gltf.scene,
            anisotropy,
            isSoftwareGl,
            isTouchHardware,
          );
          if (clean) models.trash_can = clean;
          if (rust) models.trash_can_rust = rust;
          resolve();
        },
        undefined,
        (err) => {
          console.warn(`[ModelLibrary] Failed to load trash cans:`, err);
          resolve();
        },
      );
    });

  const loadUtilityTex = () =>
    new Promise<void>((resolve) => {
      texLoader.load(
        UTILITY_BOX_TEX_URL,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = anisotropy;
          tex.needsUpdate = true;
          utilityBoxDiffTex = tex;
          resolve();
        },
        undefined,
        (err) => {
          console.warn(`[ModelLibrary] Failed to load utility box texture:`, err);
          resolve();
        },
      );
    });

  await Promise.all([
    ...Object.entries(GLTF_URLS).map(([k, url]) =>
      loadSingleGltf(k as Exclude<FactoryModelKey, 'trash_can' | 'trash_can_rust'>, url),
    ),
    loadTrashCan(),
    loadUtilityTex(),
  ]);

  return {
    models,
    utilityBoxDiffTex,
    dispose: () => {
      const disposedRoots = new Set<THREE.Object3D>();
      Object.values(models).forEach((asset) => {
        if (asset && !disposedRoots.has(asset.scene)) {
          disposedRoots.add(asset.scene);
          disposeObjectSubtree(asset.scene);
        }
      });
      utilityBoxDiffTex?.dispose();
    },
  };
}

/**
 * Helper to spawn a lightweight cloned instance of a normalized GLTF model.
 * Shares GPU geometries/materials/textures across every copy for zero extra VRAM.
 */
export function cloneNormalizedModel(
  asset: NormalizedModelAsset,
  scale = 1,
): THREE.Group {
  const copy = asset.scene.clone(true);
  copy.scale.setScalar(scale);
  return copy;
}
