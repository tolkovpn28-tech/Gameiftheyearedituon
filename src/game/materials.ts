import * as THREE from 'three';
import {
  createCeilingTextures,
  createContactShadowTexture,
  createGateTexture,
  createHazardStripeTexture,
  createLockerFrontTexture,
  createNotePaperTexture,
  createPipeTextures,
  createRustedSteelTextures,
  createSoftParticleTexture,
  createSovietWallTextures,
  createWetConcreteTextures,
} from './textures';

export interface FactoryMaterialLibrary {
  floor: THREE.MeshStandardMaterial;
  wallTeal: THREE.MeshStandardMaterial;
  wallConcrete: THREE.MeshStandardMaterial;
  wallBrick: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelRusted: THREE.MeshStandardMaterial;
  diamondPlate: THREE.MeshStandardMaterial;
  pipeWarm: THREE.MeshStandardMaterial;
  pipeCool: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  lockerBody: THREE.MeshStandardMaterial;
  lockerDoor: THREE.MeshStandardMaterial;
  gateMat: THREE.MeshStandardMaterial;
  furnaceGlow: THREE.MeshStandardMaterial;
  fuseGlow: THREE.MeshStandardMaterial;
  batteryGlow: THREE.MeshStandardMaterial;
  notePaper: THREE.MeshStandardMaterial;
  glassDirty: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.CanvasTexture;
  softParticleTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFactoryMaterials(renderer: THREE.WebGLRenderer): FactoryMaterialLibrary {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const floorTex = createWetConcreteTextures(anisotropy);
  const wallTealTex = createSovietWallTextures(anisotropy, 'teal');
  const wallConcTex = createSovietWallTextures(anisotropy, 'concrete');
  const wallBrickTex = createSovietWallTextures(anisotropy, 'brick');
  const ceilTex = createCeilingTextures(anisotropy);
  const rustTex = createRustedSteelTextures(anisotropy, false);
  const diamondTex = createRustedSteelTextures(anisotropy, true);
  const pipeWarmTex = createPipeTextures(anisotropy, '#7c4729');
  const pipeCoolTex = createPipeTextures(anisotropy, '#385861');
  const hazardTex = createHazardStripeTexture(anisotropy);
  const lockerDoorTex = createLockerFrontTexture(anisotropy);
  const gateTex = createGateTexture(anisotropy);
  const contactShadowTex = createContactShadowTexture();
  const softParticleTex = createSoftParticleTexture();
  const noteTex = createNotePaperTexture();

  const floor = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.16,
  });

  const wallTeal = new THREE.MeshStandardMaterial({
    map: wallTealTex.map,
    normalMap: wallTealTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: wallTealTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.08,
  });

  const wallConcrete = new THREE.MeshStandardMaterial({
    map: wallConcTex.map,
    normalMap: wallConcTex.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: wallConcTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.07,
  });

  const wallBrick = new THREE.MeshStandardMaterial({
    map: wallBrickTex.map,
    normalMap: wallBrickTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: wallBrickTex.roughnessMap,
    roughness: 0.95,
    metalness: 0.05,
  });

  // Waffle-ribbed concrete ceiling slab with normal map (no more blank dark plane!)
  const ceiling = new THREE.MeshStandardMaterial({
    map: ceilTex.map,
    normalMap: ceilTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: ceilTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.22,
  });

  const steelDark = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x626c74,
    roughness: 0.56,
    metalness: 0.82,
  });

  const steelRusted = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: rustTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.72,
  });

  const diamondPlate = new THREE.MeshStandardMaterial({
    map: diamondTex.map,
    normalMap: diamondTex.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: diamondTex.roughnessMap,
    roughness: 0.58,
    metalness: 0.8,
  });

  const pipeWarm = new THREE.MeshStandardMaterial({
    map: pipeWarmTex.map,
    normalMap: pipeWarmTex.normalMap,
    roughnessMap: pipeWarmTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.56,
  });

  const pipeCool = new THREE.MeshStandardMaterial({
    map: pipeCoolTex.map,
    normalMap: pipeCoolTex.normalMap,
    roughnessMap: pipeCoolTex.roughnessMap,
    roughness: 0.54,
    metalness: 0.68,
  });

  const hazard = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.62,
    metalness: 0.22,
  });

  const lockerBody = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: 0x5c727c,
    roughness: 0.54,
    metalness: 0.72,
  });

  const lockerDoor = new THREE.MeshStandardMaterial({
    map: lockerDoorTex,
    roughness: 0.5,
    metalness: 0.62,
  });

  const gateMat = new THREE.MeshStandardMaterial({
    map: gateTex,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.56,
    metalness: 0.74,
  });

  const furnaceGlow = new THREE.MeshStandardMaterial({
    color: 0x2a140c,
    emissive: new THREE.Color(0xff5212),
    emissiveIntensity: 3.4,
    roughness: 0.4,
    metalness: 0.2,
  });

  const fuseGlow = new THREE.MeshStandardMaterial({
    color: 0x302614,
    emissive: new THREE.Color(0xffb538),
    emissiveIntensity: 2.6,
    roughness: 0.3,
    metalness: 0.5,
  });

  const batteryGlow = new THREE.MeshStandardMaterial({
    color: 0x163827,
    emissive: new THREE.Color(0x52eb94),
    emissiveIntensity: 2.1,
    roughness: 0.35,
    metalness: 0.45,
  });

  const notePaper = new THREE.MeshStandardMaterial({
    map: noteTex,
    emissive: new THREE.Color(0xcab98b),
    emissiveIntensity: 0.32,
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const glassDirty = new THREE.MeshStandardMaterial({
    color: 0x5c7684,
    emissive: new THREE.Color(0x3a5469),
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.55,
    roughness: 0.22,
    metalness: 0.2,
    depthWrite: false,
  });

  const materials = [
    floor, wallTeal, wallConcrete, wallBrick, ceiling, steelDark, steelRusted,
    diamondPlate, pipeWarm, pipeCool, hazard, lockerBody, lockerDoor, gateMat,
    furnaceGlow, fuseGlow, batteryGlow, notePaper, glassDirty,
  ];
  const textures = [
    floorTex.map, floorTex.normalMap, floorTex.roughnessMap,
    wallTealTex.map, wallTealTex.normalMap, wallTealTex.roughnessMap,
    wallConcTex.map, wallConcTex.normalMap, wallConcTex.roughnessMap,
    wallBrickTex.map, wallBrickTex.normalMap, wallBrickTex.roughnessMap,
    ceilTex.map, ceilTex.normalMap, ceilTex.roughnessMap,
    rustTex.map, rustTex.normalMap, rustTex.roughnessMap,
    diamondTex.map, diamondTex.normalMap, diamondTex.roughnessMap,
    pipeWarmTex.map, pipeWarmTex.normalMap, pipeWarmTex.roughnessMap,
    pipeCoolTex.map, pipeCoolTex.normalMap, pipeCoolTex.roughnessMap,
    hazardTex, lockerDoorTex, gateTex, contactShadowTex, softParticleTex, noteTex,
  ];

  return {
    floor,
    wallTeal,
    wallConcrete,
    wallBrick,
    ceiling,
    steelDark,
    steelRusted,
    diamondPlate,
    pipeWarm,
    pipeCool,
    hazard,
    lockerBody,
    lockerDoor,
    gateMat,
    furnaceGlow,
    fuseGlow,
    batteryGlow,
    notePaper,
    glassDirty,
    contactShadowTex,
    softParticleTex,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
