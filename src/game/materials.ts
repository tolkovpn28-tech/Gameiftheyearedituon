import * as THREE from 'three';
import texCeilingSlab from '../assets/images/tex_ceiling_slab_1797869515862.jpg';
import texDiamondPlate from '../assets/images/tex_diamond_plate_1797869517726.jpg';
import texRustedSteel from '../assets/images/tex_rusted_steel_1797869490094.jpg';
import texWallBrick from '../assets/images/tex_wall_brick_1797869491017.jpg';
import texWallConcrete from '../assets/images/tex_wall_concrete_1797869492048.jpg';
import texWallTeal from '../assets/images/tex_wall_teal_1797869491191.jpg';
import texWetAsphalt from '../assets/images/tex_wet_asphalt_1797869493047.jpg';
import texWetConcrete from '../assets/images/tex_wet_concrete_1797869491171.jpg';
import {
  applyImageToPbrSet,
  createAnalogGaugeTexture,
  createBrushedMetalTextures,
  createCeilingTextures,
  createContactShadowTexture,
  createCorrugatedGatePbr,
  createEnamelSignPbr,
  createGateTexture,
  createHazardPbrMaps,
  createHazardStripeTexture,
  createLockerFrontTexture,
  createLouveredLockerPbr,
  createNotePaperTexture,
  createPaintedMetalTextures,
  createPipeTextures,
  createPuddleDecalTexture,
  createRubberTextures,
  createRustedSteelTextures,
  createSoftParticleTexture,
  createSovietWallTextures,
  createWetAsphaltTextures,
  createWetConcreteTextures,
  createWoodPlankTextures,
} from './textures';

export interface FactoryMaterialLibrary {
  floor: THREE.MeshStandardMaterial;
  wetAsphalt: THREE.MeshStandardMaterial;
  puddleDecal: THREE.MeshStandardMaterial;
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
  machineGreen: THREE.MeshStandardMaterial;
  craneYellow: THREE.MeshStandardMaterial;
  valveRed: THREE.MeshStandardMaterial;
  extinguisherRed: THREE.MeshStandardMaterial;
  railYellow: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  gaugeFace: THREE.MeshStandardMaterial;
  furnaceGlow: THREE.MeshStandardMaterial;
  fuseGlow: THREE.MeshStandardMaterial;
  batteryGlow: THREE.MeshStandardMaterial;
  notePaper: THREE.MeshStandardMaterial;
  glassDirty: THREE.MeshStandardMaterial;
  enamelSignNormal: THREE.CanvasTexture;
  enamelSignRough: THREE.CanvasTexture;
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
 * Adds lightweight world-space macro wetness, oil grime & puddle variation to concrete floors.
 * Uses 3 fast single-octave noise lookups (no clearcoat/iridescence double-BRDF cost!) so
 * damp puddles show calm atmospheric reflections instead of blinding sun-like specular spikes.
 */
function applyWetFloorShader(mat: THREE.MeshStandardMaterial, key: string, puddleThreshold = 0.58) {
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
        float indMacro = fnNoise2(vIndWorldPos.xz * 0.085);
        float indMid = fnNoise2(vIndWorldPos.xz * 0.19 + 4.1);
        float indMicro = fnNoise2(vIndWorldPos.xz * 0.48 + 19.3);
        float indPuddleMask = smoothstep(uPuddleThresh, uPuddleThresh + 0.16, indMacro * 0.62 + indMid * 0.24 + indMicro * 0.14);
        // Subtle grime & oil tonal darkening breaks up repeated floor slabs
        float indDirt = mix(0.72, 1.10, indMid);
        diffuseColor.rgb *= indDirt;
        // Wet water darkens concrete albedo physically (lower diffuse scatter when wet)
        diffuseColor.rgb *= mix(1.0, 0.44, indPuddleMask);
        // Subtle cold petrol oil tint inside damp puddles
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.86, 1.02, 1.08), indPuddleMask * 0.55);
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        // Dry concrete stays matte; damp puddles stay smooth enough for moody glow without harsh sun glare
        roughnessFactor = mix(max(roughnessFactor, 0.84), 0.30, indPuddleMask);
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
        float wMacro = fnNoise2(vec2(vIndWorldPos.x + vIndWorldPos.z, vIndWorldPos.y * 0.6) * 0.19);
        float wStreak = fnNoise2(vec2((vIndWorldPos.x + vIndWorldPos.z) * 1.4, vIndWorldPos.y * 0.18));
        // Break up identical neighboring wall blocks
        diffuseColor.rgb *= mix(0.72, 1.12, wMacro);
        diffuseColor.rgb *= mix(0.84, 1.04, wStreak);
        // Physical rising-damp darkening & deep baked floor-contact AO along y = 0..1.85m
        float floorAo = pow(smoothstep(0.0, 1.85, vIndWorldPos.y), 1.32);
        diffuseColor.rgb *= mix(0.16, 1.0, floorAo);
        // Overhead grime/soot & ceiling-corner contact occlusion
        float ceilSoot = 1.0 - smoothstep(4.0, 7.6, vIndWorldPos.y) * 0.40;
        diffuseColor.rgb *= ceilSoot;
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        // Subtle dampness along lower concrete/plaster base without making walls look slick or plastic
        float dampBand = 1.0 - smoothstep(0.0, 0.9, vIndWorldPos.y);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.58), dampBand * 0.45);
        `,
      );
  };
}

function applyCeilingWeatheringShader(mat: THREE.MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'ind_ceiling_v2';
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
        float cSoot = fnNoise2(vIndWorldPos.xz * 0.11 + 8.7);
        diffuseColor.rgb *= mix(0.55, 1.18, cSoot);
        `,
      );
  };
}

export function createFactoryMaterials(
  renderer: THREE.WebGLRenderer,
  isTouchHardware = false,
): FactoryMaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 1;
  const anisotropy = isTouchHardware ? Math.min(8, maxAniso) : Math.min(16, maxAniso);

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
  const hazardPbr = createHazardPbrMaps(anisotropy);
  const lockerDoorTex = createLockerFrontTexture(anisotropy);
  const lockerPbr = createLouveredLockerPbr(anisotropy);
  const gateTex = createGateTexture(anisotropy);
  const gatePbr = createCorrugatedGatePbr(anisotropy);
  const enamelSignPbr = createEnamelSignPbr(anisotropy);
  const pbrSize = isTouchHardware ? 512 : 1024;
  const detailSize = isTouchHardware ? 256 : 512;
  const machineGreenTex = createPaintedMetalTextures(anisotropy, '#325144', 5011, 0.44, detailSize);
  const craneYellowTex = createPaintedMetalTextures(anisotropy, '#b88622', 5077, 0.52, detailSize);
  const valveRedTex = createPaintedMetalTextures(anisotropy, '#9a251c', 5113, 0.42, detailSize);
  const extRedTex = createPaintedMetalTextures(anisotropy, '#8d1d17', 5171, 0.34, detailSize);
  const railYellowTex = createPaintedMetalTextures(anisotropy, '#ba8c24', 5209, 0.46, detailSize);
  const woodPlankTex = createWoodPlankTextures(anisotropy, false, detailSize);
  const woodDarkTex = createWoodPlankTextures(anisotropy, true, detailSize);
  const brassTex = createBrushedMetalTextures(anisotropy, '#b99342', '#4c462e', 6311, 0.28, detailSize);
  const copperTex = createBrushedMetalTextures(anisotropy, '#aa6238', '#335246', 6353, 0.3, detailSize);
  const chromeTex = createBrushedMetalTextures(anisotropy, '#a6b0b8', '#42474c', 6421, 0.18, detailSize);
  const rubberTex = createRubberTextures(anisotropy);
  const gaugeFaceTex = createAnalogGaugeTexture(anisotropy);
  const contactShadowTex = createContactShadowTexture();
  const softParticleTex = createSoftParticleTexture();
  const puddleDecalTex = createPuddleDecalTexture();
  const noteTex = createNotePaperTexture();

  // Immediately upgrade all primary surfaces from procedural fallback to real photorealistic Soviet JPG PBR sets!
  applyImageToPbrSet(floorTex, texWetConcrete, {
    normalStrength: 1.45,
    roughMin: 0.52,
    roughMax: 0.96,
    invertRoughness: true,
    albedoGain: 0.92,
    mapSize: pbrSize,
    sharpenStrength: 0.22,
  });
  applyImageToPbrSet(asphaltTex, texWetAsphalt, {
    normalStrength: 1.55,
    roughMin: 0.42,
    roughMax: 0.95,
    invertRoughness: true,
    albedoGain: 0.88,
    mapSize: pbrSize,
    sharpenStrength: 0.22,
  });
  applyImageToPbrSet(wallTealTex, texWallTeal, {
    normalStrength: 1.75,
    roughMin: 0.60,
    roughMax: 0.97,
    invertRoughness: true,
    albedoGain: 0.92,
    mapSize: pbrSize,
    sharpenStrength: 0.22,
  });
  applyImageToPbrSet(wallConcTex, texWallConcrete, {
    normalStrength: 1.65,
    roughMin: 0.68,
    roughMax: 0.97,
    invertRoughness: true,
    albedoGain: 0.9,
    mapSize: pbrSize,
    sharpenStrength: 0.22,
  });
  applyImageToPbrSet(wallBrickTex, texWallBrick, {
    normalStrength: 2.15,
    roughMin: 0.72,
    roughMax: 0.98,
    invertRoughness: true,
    albedoGain: 0.92,
    mapSize: pbrSize,
    sharpenStrength: 0.24,
  });
  applyImageToPbrSet(ceilTex, texCeilingSlab, {
    normalStrength: 1.45,
    roughMin: 0.74,
    roughMax: 0.97,
    invertRoughness: true,
    albedoGain: 0.82,
    mapSize: pbrSize,
    sharpenStrength: 0.2,
  });
  applyImageToPbrSet(rustTex, texRustedSteel, {
    normalStrength: 3.7,
    roughMin: 0.32,
    roughMax: 0.96,
    invertRoughness: true,
    metalMode: 'steel',
    albedoGain: 0.96,
    mapSize: pbrSize,
    sharpenStrength: 0.24,
  });
  applyImageToPbrSet(diamondTex, texDiamondPlate, {
    normalStrength: 4.3,
    roughMin: 0.24,
    roughMax: 0.92,
    invertRoughness: true,
    metalMode: 'diamond',
    albedoGain: 0.98,
    mapSize: pbrSize,
    sharpenStrength: 0.26,
  });

  // Concrete floor: smooth poured Soviet concrete slabs with calm damp sheen (fast MeshStandardMaterial!)
  const floor = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: floorTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.58,
  });
  applyWetFloorShader(floor, 'ind_wet_floor_v8', 0.54);

  // Rain-slick cracked exterior asphalt road
  const wetAsphalt = new THREE.MeshStandardMaterial({
    map: asphaltTex.map,
    normalMap: asphaltTex.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: asphaltTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.52,
  });
  applyWetFloorShader(wetAsphalt, 'ind_wet_asphalt_v7', 0.56);

  // Standing oil/water puddle decal: calm dark wet sheen (no clearcoat/iridescence GPU stall or blinding glare!)
  const puddleDecal = new THREE.MeshStandardMaterial({
    color: 0x0c161c,
    alphaMap: puddleDecalTex,
    transparent: true,
    opacity: 0.72,
    roughness: 0.28,
    metalness: 0.14,
    envMapIntensity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const wallTeal = new THREE.MeshStandardMaterial({
    map: wallTealTex.map,
    normalMap: wallTealTex.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: wallTealTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.92,
  });
  applyIndustrialWallShader(wallTeal, 'ind_wall_teal_v6');

  const wallConcrete = new THREE.MeshStandardMaterial({
    map: wallConcTex.map,
    normalMap: wallConcTex.normalMap,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: wallConcTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.88,
  });
  applyIndustrialWallShader(wallConcrete, 'ind_wall_conc_v6');

  const wallBrick = new THREE.MeshStandardMaterial({
    map: wallBrickTex.map,
    normalMap: wallBrickTex.normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: wallBrickTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.82,
  });
  applyIndustrialWallShader(wallBrick, 'ind_wall_brick_v6');

  // Coffered stained concrete ceiling slab with calm macro soot variation
  const ceiling = new THREE.MeshStandardMaterial({
    map: ceilTex.map,
    normalMap: ceilTex.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: ceilTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.06,
    envMapIntensity: 0.72,
  });
  applyCeilingWeatheringShader(ceiling);

  // Riveted weathered steel plates vs gritty matte rust patches
  const steelDark = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    color: 0x9aaab6,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.72,
  });

  const steelRusted = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(1.65, 1.65),
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.68,
  });

  const diamondPlate = new THREE.MeshStandardMaterial({
    map: diamondTex.map,
    normalMap: diamondTex.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: diamondTex.roughnessMap,
    metalnessMap: diamondTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.76,
  });

  const pipeWarm = new THREE.MeshStandardMaterial({
    map: pipeWarmTex.map,
    normalMap: pipeWarmTex.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughnessMap: pipeWarmTex.roughnessMap,
    metalnessMap: pipeWarmTex.metalnessMap,
    roughness: 0.94,
    metalness: 0.92,
    envMapIntensity: 0.74,
  });

  const pipeCool = new THREE.MeshStandardMaterial({
    map: pipeCoolTex.map,
    normalMap: pipeCoolTex.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughnessMap: pipeCoolTex.roughnessMap,
    metalnessMap: pipeCoolTex.metalnessMap,
    roughness: 0.92,
    metalness: 0.94,
    envMapIntensity: 0.76,
  });

  const hazard = new THREE.MeshStandardMaterial({
    map: hazardTex,
    normalMap: hazardPbr.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: hazardPbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.24,
    envMapIntensity: 0.62,
  });

  const lockerBody = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    normalMap: rustTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: rustTex.roughnessMap,
    metalnessMap: rustTex.metalnessMap,
    color: 0x627a86,
    roughness: 1.0,
    metalness: 0.92,
    envMapIntensity: 0.72,
  });

  const lockerDoor = new THREE.MeshStandardMaterial({
    map: lockerDoorTex,
    normalMap: lockerPbr.normalMap,
    normalScale: new THREE.Vector2(1.75, 1.75),
    roughnessMap: lockerPbr.roughnessMap,
    metalnessMap: lockerPbr.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.74,
  });

  const gateMat = new THREE.MeshStandardMaterial({
    map: gateTex,
    normalMap: gatePbr.normalMap,
    normalScale: new THREE.Vector2(1.85, 1.85),
    roughnessMap: gatePbr.roughnessMap,
    metalnessMap: gatePbr.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.74,
  });

  const machineGreen = new THREE.MeshStandardMaterial({
    map: machineGreenTex.map,
    normalMap: machineGreenTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: machineGreenTex.roughnessMap,
    metalnessMap: machineGreenTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.70,
  });

  const craneYellow = new THREE.MeshStandardMaterial({
    map: craneYellowTex.map,
    normalMap: craneYellowTex.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: craneYellowTex.roughnessMap,
    metalnessMap: craneYellowTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.68,
  });

  const valveRed = new THREE.MeshStandardMaterial({
    map: valveRedTex.map,
    normalMap: valveRedTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: valveRedTex.roughnessMap,
    metalnessMap: valveRedTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.72,
  });

  const extinguisherRed = new THREE.MeshStandardMaterial({
    map: extRedTex.map,
    normalMap: extRedTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: extRedTex.roughnessMap,
    metalnessMap: extRedTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.74,
  });

  const railYellow = new THREE.MeshStandardMaterial({
    map: railYellowTex.map,
    normalMap: railYellowTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: railYellowTex.roughnessMap,
    metalnessMap: railYellowTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.68,
  });

  const woodPlank = new THREE.MeshStandardMaterial({
    map: woodPlankTex.map,
    normalMap: woodPlankTex.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughnessMap: woodPlankTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.55,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    map: woodDarkTex.map,
    normalMap: woodDarkTex.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughnessMap: woodDarkTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.52,
  });

  const brass = new THREE.MeshStandardMaterial({
    map: brassTex.map,
    normalMap: brassTex.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: brassTex.roughnessMap,
    metalnessMap: brassTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.88,
  });

  const copper = new THREE.MeshStandardMaterial({
    map: copperTex.map,
    normalMap: copperTex.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: copperTex.roughnessMap,
    metalnessMap: copperTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.86,
  });

  const chrome = new THREE.MeshStandardMaterial({
    map: chromeTex.map,
    normalMap: chromeTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: chromeTex.roughnessMap,
    metalnessMap: chromeTex.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.92,
  });

  const rubber = new THREE.MeshStandardMaterial({
    map: rubberTex.map,
    normalMap: rubberTex.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: rubberTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.06,
    envMapIntensity: 0.45,
  });

  const ceramic = new THREE.MeshStandardMaterial({
    color: 0x8f8a7d,
    normalMap: enamelSignPbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 0.65,
  });

  const gaugeFace = new THREE.MeshStandardMaterial({
    map: gaugeFaceTex,
    roughness: 0.36,
    metalness: 0.08,
    emissive: new THREE.Color(0x282112),
    emissiveIntensity: 0.22,
    envMapIntensity: 0.60,
  });

  const furnaceGlow = new THREE.MeshStandardMaterial({
    color: 0x3b1708,
    emissive: new THREE.Color(0xff5a14),
    emissiveIntensity: 3.4,
    roughness: 0.38,
    metalness: 0.15,
  });

  const fuseGlow = new THREE.MeshStandardMaterial({
    color: 0x302614,
    emissive: new THREE.Color(0xffb538),
    emissiveIntensity: 2.4,
    roughness: 0.32,
    metalness: 0.52,
  });

  const batteryGlow = new THREE.MeshStandardMaterial({
    color: 0x163827,
    emissive: new THREE.Color(0x52eb94),
    emissiveIntensity: 2.0,
    roughness: 0.34,
    metalness: 0.42,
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
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.48,
    roughness: 0.32,
    metalness: 0.16,
    envMapIntensity: 0.65,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const materials = [
    floor, wetAsphalt, puddleDecal, wallTeal, wallConcrete, wallBrick, ceiling, steelDark, steelRusted,
    diamondPlate, pipeWarm, pipeCool, hazard, lockerBody, lockerDoor, gateMat,
    machineGreen, craneYellow, valveRed, extinguisherRed, railYellow,
    woodPlank, woodDark, brass, copper, chrome, rubber, ceramic, gaugeFace,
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
    hazardTex, hazardPbr.normalMap, hazardPbr.roughnessMap,
    lockerDoorTex, lockerPbr.normalMap, lockerPbr.roughnessMap, lockerPbr.metalnessMap,
    gateTex, gatePbr.normalMap, gatePbr.roughnessMap, gatePbr.metalnessMap,
    enamelSignPbr.normalMap, enamelSignPbr.roughnessMap,
    machineGreenTex.map, machineGreenTex.normalMap, machineGreenTex.roughnessMap, machineGreenTex.metalnessMap!,
    craneYellowTex.map, craneYellowTex.normalMap, craneYellowTex.roughnessMap, craneYellowTex.metalnessMap!,
    valveRedTex.map, valveRedTex.normalMap, valveRedTex.roughnessMap, valveRedTex.metalnessMap!,
    extRedTex.map, extRedTex.normalMap, extRedTex.roughnessMap, extRedTex.metalnessMap!,
    railYellowTex.map, railYellowTex.normalMap, railYellowTex.roughnessMap, railYellowTex.metalnessMap!,
    woodPlankTex.map, woodPlankTex.normalMap, woodPlankTex.roughnessMap,
    woodDarkTex.map, woodDarkTex.normalMap, woodDarkTex.roughnessMap,
    brassTex.map, brassTex.normalMap, brassTex.roughnessMap, brassTex.metalnessMap!,
    copperTex.map, copperTex.normalMap, copperTex.roughnessMap, copperTex.metalnessMap!,
    chromeTex.map, chromeTex.normalMap, chromeTex.roughnessMap, chromeTex.metalnessMap!,
    rubberTex.map, rubberTex.normalMap, rubberTex.roughnessMap,
    gaugeFaceTex, contactShadowTex, softParticleTex, puddleDecalTex, noteTex,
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
    machineGreen,
    craneYellow,
    valveRed,
    extinguisherRed,
    railYellow,
    woodPlank,
    woodDark,
    brass,
    copper,
    chrome,
    rubber,
    ceramic,
    gaugeFace,
    furnaceGlow,
    fuseGlow,
    batteryGlow,
    notePaper,
    glassDirty,
    enamelSignNormal: enamelSignPbr.normalMap,
    enamelSignRough: enamelSignPbr.roughnessMap,
    contactShadowTex,
    softParticleTex,
    puddleDecalTex,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
