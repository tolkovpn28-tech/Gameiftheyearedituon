import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type FactoryModelKey =
  | 'barrel'
  | 'barrel_stove'
  | 'metal_toolbox'
  | 'trash_can'
  | 'trash_can_rust'
  | 'pipe_wrench'
  | 'portable_generator'
  | 'power_box'
  | 'wooden_crate';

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
  barrel: '/assets/models/barrel_03/barrel_03_2k.gltf',
  barrel_stove: '/assets/models/barrel_stove/barrel_stove_1k.gltf',
  metal_toolbox: '/assets/models/metal_toolbox/metal_toolbox_1k.gltf',
  pipe_wrench: '/assets/models/pipe_wrench/pipe_wrench_1k.gltf',
  portable_generator: '/assets/models/portable_generator/portable_generator_2k.gltf',
  power_box: '/assets/models/power_box_01/power_box_01_1k.gltf',
  wooden_crate: '/assets/models/wooden_crate_01/wooden_crate_01_2k.gltf',
};

const TRASH_CAN_URL = '/assets/models/metal_trash_can/metal_trash_can_1k.gltf';
const UTILITY_BOX_TEX_URL = '/assets/models/utility_box_01/utility_box_01_diff_1k.jpg';

/**
 * Normalizes a GLTF mesh subtree: applies anisotropy, proper color spaces,
 * strips costly transmission passes on tiny glass lenses, sets shadow flags,
 * and re-pivots at bottom-center (x=0, y=0, z=0) so every prop sits flush.
 */
function normalizeModelGroup(
  raw: THREE.Object3D,
  anisotropy: number,
  isSoftwareGl: boolean,
  envIntensity = 1.25,
  centerZ = true,
): { group: THREE.Group; size: THREE.Vector3 } {
  raw.updateMatrixWorld(true);
  raw.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = mats.map((m) => {
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;
      // Avoid extra full-scene render pass from KHR_materials_transmission on small gauge glass
      if (m instanceof THREE.MeshPhysicalMaterial && m.transmission > 0.05) {
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xbcd0d8,
          transparent: true,
          opacity: 0.36,
          roughness: 0.14,
          metalness: 0.18,
          clearcoat: 0.8,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.8,
          depthWrite: false,
        });
        return glassMat;
      }

      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.anisotropy = anisotropy;
        m.map.needsUpdate = true;
      }
      if (m.normalMap) {
        m.normalMap.anisotropy = anisotropy;
        m.normalMap.needsUpdate = true;
      }
      if (m.roughnessMap) {
        m.roughnessMap.anisotropy = anisotropy;
      }
      if (m.metalnessMap) {
        m.metalnessMap.anisotropy = anisotropy;
      }
      if (m.aoMap) {
        m.aoMap.anisotropy = anisotropy;
      }
      m.envMapIntensity = envIntensity;
      m.needsUpdate = true;
      return m;
    });
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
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
    const norm = normalizeModelGroup(cleanGroup, anisotropy, isSoftwareGl, 1.35);
    clean = { key: 'trash_can', scene: norm.group, size: norm.size };
  }
  if (rustGroup.children.length > 0) {
    const norm = normalizeModelGroup(rustGroup, anisotropy, isSoftwareGl, 1.25);
    rust = { key: 'trash_can_rust', scene: norm.group, size: norm.size };
  }

  return { clean, rust };
}

export async function loadFactoryModels(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): Promise<ModelAssetPack> {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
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
          const env =
            key === 'portable_generator' || key === 'metal_toolbox' || key === 'pipe_wrench'
              ? 1.45
              : 1.2;
          const norm = normalizeModelGroup(gltf.scene, anisotropy, isSoftwareGl, env);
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
          const { clean, rust } = splitTrashCans(gltf.scene, anisotropy, isSoftwareGl);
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
