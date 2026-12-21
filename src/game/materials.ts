import * as THREE from 'three';
import {
  createCeilingTextures,
  createContactShadowTexture,
  createGateTexture,
  createHazardStripeTexture,
  createLockerFrontTexture,
  createNotePaperTexture,
  createPipeTextures,
  createPuddleDecalTexture,
  createRustedSteelTextures,
  createSoftParticleTexture,
  createSovietWallTextures,
  createWetAsphaltTextures,
  createWetConcreteTextures,
} from './textures';

export interface FactoryMaterialLibrary {
  floor: THREE.MeshPhysicalMaterial;
  wetAsphalt: THREE.MeshPhysicalMaterial;
  puddleDecal: THREE.MeshPhysicalMaterial;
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
  puddleDecalTex: THREE.CanvasTexture;
  dispose: () => void;
}

const WORLD_NOISE_GLSL = /* glsl */ `
float fnHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float fnNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = fnHash21(i);
  float b = fnHash21(i + vec2(1.0, 0.0));
  float c = fnHash21(i + vec2(0.0, 1.0));
  float d = fnHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fnFbm2(vec2 p) {
  float v = 0.0;
  v += 0.56 * fnNoise2(p);
  v += 0.28 * fnNoise2(p * 2.07 + 13.7);
  v += 0.16 * fnNoise2(p * 4.19 - 7.3);
  return v;
}
`;

function injectWorldPosVertex(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      varying vec3 vIndWorldPos;
      `,
    )
    .replace(
      '#include <worldpos_vertex>',
      /* glsl */ `
      #include <worldpos_vertex>
      vec4 indWp = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        indWp = instanceMatrix * indWp;
      #endif
      indWp = modelMatrix * indWp;
      vIndWorldPos = indWp.xyz;
      `,
    );
}

/**
 * Adds world-space macro wetness, oil grime & puddle variation to concrete floors.
 * Breaks up tiling completely: dry chalky concrete stays rough (0.90), while organic
 * damp puddles drop to near-mirror sheen reflecting sodium, teal & furnace PMREM lights!
 */
function applyWetFloorShader(mat: THREE.MeshPhysicalMaterial, key: string, puddleThreshold = 0.58) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPuddleThresh = { value: puddleThreshold };
    injectWorldPosVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uPuddleThresh;
        varying vec3 vIndWorldPos;
        ${WORLD_NOISE_GLSL}
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float indMacro = fnFbm2(vIndWorldPos.xz * 0.085);
        float indMicro = fnFbm2(vIndWorldPos.xz * 0.42 + 19.3);
        float indPuddleMask = smoothstep(uPuddleThresh, uPuddleThresh + 0.14, indMacro * 0.72 + indMicro * 0.28);
        // Subtle grime & oil tonal darkening breaks up repeated floor slabs
        float indDirt = mix(0.68, 1.12, fnFbm2(vIndWorldPos.xz * 0.16 + 4.1));
        diffuseColor.rgb *= indDirt;
        // Wet water darkens concrete albedo physically (lower diffuse scatter when wet!)
        diffuseColor.rgb *= mix(1.0, 0.48, indPuddleMask);
        // Faint dark petrol oil sheen hue inside deep puddles
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.88, 1.02, 1.08), indPuddleMask * 0.55);
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        // Dry concrete stays gritty/matte (~0.92), puddles drop crisp near-mirror (~0.06)!
        roughnessFactor = mix(max(roughnessFactor, 0.74), 0.06, indPuddleMask);
        `,
      )
      .replace(
        '#include <lights_physical_fragment>',
        /* glsl */ `
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat = saturate(mix(0.0, 0.96, indPuddleMask));
          material.clearcoatRoughness = clamp(mix(0.68, 0.055, indPuddleMask) + geometryRoughness, 0.045, 1.0);
        #endif
        `,
      );
  };
}

/**
 * Adds grounded floor-contact Ambient Occlusion, rising dampness, overhead soot,
 * and world-space weathering variation to instanced Soviet industrial walls.
 */
function applyIndustrialWallShader(mat: THREE.MeshStandardMaterial, key: string) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    injectWorldPosVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vIndWorldPos;
        ${WORLD_NOISE_GLSL}
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float wMacro = fnFbm2(vec2(vIndWorldPos.x + vIndWorldPos.z, vIndWorldPos.y * 0.6) * 0.19);
        float wStreak = fnNoise2(vec2((vIndWorldPos.x + vIndWorldPos.z) * 1.4, vIndWorldPos.y * 0.18));
        // Break up identical neighboring wall blocks
        diffuseColor.rgb *= mix(0.72, 1.12, wMacro);
        diffuseColor.rgb *= mix(0.84, 1.04, wStreak);
        // Physical rising-damp darkening & floor-contact AO along y = 0..1.15m!
        float floorAo = smoothstep(0.0, 1.15, vIndWorldPos.y);
        diffuseColor.rgb *= mix(0.32, 1.0, floorAo);
        // Overhead grime/soot creeping down below steel ceiling ribs
        float ceilSoot = 1.0 - smoothstep(3.4, 8.8, vIndWorldPos.y) * 0.34;
        diffuseColor.rgb *= ceilSoot;
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        // Damp bottom half of walls catches subtle low specular glints from flashlight & beacons
        float dampBand = 1.0 - smoothstep(0.0, 1.15, vIndWorldPos.y);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.38), dampBand * 0.68);
        `,
      );
  };
}

function applyCeilingWeatheringShader(mat: THREE.MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'ind_ceiling_v1';
  mat.onBeforeCompile = (shader) => {
    injectWorldPosVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vIndWorldPos;
        ${WORLD_NOISE_GLSL}
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float cSoot = fnFbm2(vIndWorldPos.xz * 0.11 + 8.7);
        diffuseColor.rgb *= mix(0.55, 1.18, cSoot);
        `,
      );
  };
}

export function createFactoryMaterials(renderer: THREE.WebGLRenderer): FactoryMaterialLibrary {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const floorTex = createWetConcreteTextures(anisotropy);
  const asphaltTex = createWetAsphaltTextures(anisotropy);
  const wallTealTex = createSovietWallTextures(anisotropy, 'teal');
  const wallConcTex = createSovietWallTextures(anisotropy, 'concrete');
  const wallBrickTex = createSovietWallTextures(anisotropy, 'brick');
  const ceilTex = createCeilingTextures(anisotropy);
  const rustTex = createRustedSteelTextures(anisotropy, false);
  const diamondTex = createRustedSteelTextures(anisotropy, true);
  const pipeWarmTex = createPipeTextures(anisotropy, '#854b2a');
  const pipeCoolTex = createPipeTextures(anisotropy, '#385b66');
  const hazardTex = createHazardStripeTexture(anisotropy);
  const lockerDoorTex = createLockerFrontTexture(anisotropy);
  const gateTex = createGateTexture(anisotropy);
  const contactShadowTex = createContactShadowTexture();
  const softParticleTex = createSoftParticleTexture();
  const puddleDecalTex = createPuddleDecalTexture();
  const noteTex = createNotePaperTexture();

  // Concrete floor: dry matte slabs vs world-space glossy rainwater/oil puddles (no plastic uniform clearcoat!)
  const floor = new THREE.MeshPhysicalMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(2.35, 2.35),
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.06,
    clearcoat: 0.96,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.55,
  });
  applyWetFloorShader(floor, 'ind_wet_floor_v2', 0.56);

  // Rain-slick exterior asphalt road
  const wetAsphalt = new THREE.MeshPhysicalMaterial({
    map: asphaltTex.map,
    normalMap: asphaltTex.normalMap,
    normalScale: new THREE.Vector2(2.25, 2.25),
    roughnessMap: asphaltTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.75,
  });
  applyWetFloorShader(wetAsphalt, 'ind_wet_asphalt_v1', 0.48);

  // Ultra-gloss standing puddle decal with faint motor-oil iridescence catching orange/teal plant lights!
  const puddleDecal = new THREE.MeshPhysicalMaterial({
    color: 0x0b1216,
    alphaMap: puddleDecalTex,
    transparent: true,
    opacity: 0.78,
    roughness: 0.04,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.65,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [180, 520],
    envMapIntensity: 2.35,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const wallTeal = new THREE.MeshStandardMaterial({
    map: wallTealTex.map,
    normalMap: wallTealTex.normalMap,
    normalScale: new THREE.Vector2(2.4, 2.4),
    roughnessMap: wallTealTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.05,
    envMapIntensity: 0.8,
  });
  applyIndustrialWallShader(wallTeal, 'ind_wall_teal_v2');

  const wallConcrete = new THREE.MeshStandardMaterial({
    map: wallConcTex.map,
    normalMap: wallConcTex.normalMap,
    normalScale: new THREE.Vector2(2.5, 2.5),
    roughnessMap: wallConcTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.05,
    envMapIntensity: 0.8,
  });
  applyIndustrialWallShader(wallConcrete, 'ind_wall_conc_v2');

  const wallBrick = new THREE.MeshStandardMaterial({
    map: wallBrickTex.map,
    normalMap: wallBrickTex.normalMap,
    normalScale: new THREE.Vector2(2.85, 2.85),
    roughnessMap: wallBrickTex.roughnessMap,
    roughness: 0.98,
    metalness: 0.04,
    envMapIntensity: 0.7,
  });
  applyIndustrialWallShader(wallBrick, 'ind_wall_brick_v2');

  // Waffle-ribbed concrete ceiling slab with macro soot variation
  const ceiling = new THREE.MeshStandardMaterial({
    map: ceilTex.map,
    normalMap: ceilTex.normalMap,
    normalScale: new THREE.Vector2(2.2, 2.2),
    roughnessMap: ceilTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.14,
    envMapIntensity: 0.7,
  });
  applyCeilingWeatheringShader(ceiling);

  // Bare steel rivets gleam (metalness 0.95) while powdery orange rust stays dead matte (0.06)!
  const steelDark = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(2.05, 2.05),
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    color: 0x73808a,
    roughness: 0.98,
    metalness: 0.96,
    envMapIntensity: 1.55,
  });

  const steelRusted = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(2.4, 2.4),
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    roughness: 1.0,
    metalness: 0.92,
    envMapIntensity: 1.45,
  });

  const diamondPlate = new THREE.MeshStandardMaterial({
    map: diamondTex.map,
    normalMap: diamondTex.normalMap,
    normalScale: new THREE.Vector2(2.6, 2.6),
    roughnessMap: diamondTex.roughnessMap,
    metalnessMap: diamondTex.metalnessMap,
    roughness: 0.96,
    metalness: 0.98,
    envMapIntensity: 1.65,
  });

  const pipeWarm = new THREE.MeshStandardMaterial({
    map: pipeWarmTex.map,
    normalMap: pipeWarmTex.normalMap,
    normalScale: new THREE.Vector2(2.1, 2.1),
    roughnessMap: pipeWarmTex.roughnessMap,
    metalnessMap: pipeWarmTex.metalnessMap,
    roughness: 0.98,
    metalness: 0.86,
    envMapIntensity: 1.35,
  });

  const pipeCool = new THREE.MeshStandardMaterial({
    map: pipeCoolTex.map,
    normalMap: pipeCoolTex.normalMap,
    normalScale: new THREE.Vector2(2.1, 2.1),
    roughnessMap: pipeCoolTex.roughnessMap,
    metalnessMap: pipeCoolTex.metalnessMap,
    roughness: 0.96,
    metalness: 0.9,
    envMapIntensity: 1.45,
  });

  const hazard = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.62,
    metalness: 0.18,
    envMapIntensity: 1.0,
  });

  const lockerBody = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    color: 0x5c727c,
    roughness: 0.92,
    metalness: 0.85,
    envMapIntensity: 1.25,
  });

  const lockerDoor = new THREE.MeshStandardMaterial({
    map: lockerDoorTex,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.52,
    metalness: 0.62,
    envMapIntensity: 1.25,
  });

  const gateMat = new THREE.MeshStandardMaterial({
    map: gateTex,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    metalnessMap: rustTex.metalnessMap,
    roughness: 0.72,
    metalness: 0.84,
    envMapIntensity: 1.35,
  });

  const furnaceGlow = new THREE.MeshStandardMaterial({
    color: 0x3b1708,
    emissive: new THREE.Color(0xff5a14),
    emissiveIntensity: 5.4,
    roughness: 0.35,
    metalness: 0.15,
  });

  const fuseGlow = new THREE.MeshStandardMaterial({
    color: 0x302614,
    emissive: new THREE.Color(0xffb538),
    emissiveIntensity: 2.8,
    roughness: 0.28,
    metalness: 0.55,
  });

  const batteryGlow = new THREE.MeshStandardMaterial({
    color: 0x163827,
    emissive: new THREE.Color(0x52eb94),
    emissiveIntensity: 2.2,
    roughness: 0.32,
    metalness: 0.45,
  });

  const notePaper = new THREE.MeshStandardMaterial({
    map: noteTex,
    emissive: new THREE.Color(0xcab98b),
    emissiveIntensity: 0.28,
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const glassDirty = new THREE.MeshStandardMaterial({
    color: 0x627f8f,
    emissive: new THREE.Color(0x3a5469),
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.48,
    roughness: 0.14,
    metalness: 0.25,
    envMapIntensity: 1.8,
    depthWrite: false,
  });

  const materials = [
    floor, wetAsphalt, puddleDecal, wallTeal, wallConcrete, wallBrick, ceiling, steelDark, steelRusted,
    diamondPlate, pipeWarm, pipeCool, hazard, lockerBody, lockerDoor, gateMat,
    furnaceGlow, fuseGlow, batteryGlow, notePaper, glassDirty,
  ];
  const textures = [
    floorTex.map, floorTex.normalMap, floorTex.roughnessMap,
    asphaltTex.map, asphaltTex.normalMap, asphaltTex.roughnessMap,
    wallTealTex.map, wallTealTex.normalMap, wallTealTex.roughnessMap,
    wallConcTex.map, wallConcTex.normalMap, wallConcTex.roughnessMap,
    wallBrickTex.map, wallBrickTex.normalMap, wallBrickTex.roughnessMap,
    ceilTex.map, ceilTex.normalMap, ceilTex.roughnessMap,
    rustTex.map, rustTex.normalMap, rustTex.roughnessMap, rustTex.metalnessMap!,
    diamondTex.map, diamondTex.normalMap, diamondTex.roughnessMap, diamondTex.metalnessMap!,
    pipeWarmTex.map, pipeWarmTex.normalMap, pipeWarmTex.roughnessMap, pipeWarmTex.metalnessMap!,
    pipeCoolTex.map, pipeCoolTex.normalMap, pipeCoolTex.roughnessMap, pipeCoolTex.metalnessMap!,
    hazardTex, lockerDoorTex, gateTex, contactShadowTex, softParticleTex, puddleDecalTex, noteTex,
  ];

  return {
    floor,
    wetAsphalt,
    puddleDecal,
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
    puddleDecalTex,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
