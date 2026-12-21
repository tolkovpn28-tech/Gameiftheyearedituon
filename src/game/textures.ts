import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fast deterministic integer hash returning [0, 1] — seamlessly tileable via period wrapping!
function hashTile(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hashTile(ix, iy, period, seed);
  const b = hashTile(ix + 1, iy, period, seed);
  const c = hashTile(ix, iy + 1, period, seed);
  const d = hashTile(ix + 1, iy + 1, period, seed);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

/**
 * Multi-octave seamlessly tileable fBM returning [0..1] with crisp high-frequency grit.
 */
function tileFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
  persistence = 0.54,
): number {
  let sum = 0;
  let amp = 1.0;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u, v, p, seed + i * 97) * amp;
    norm += amp;
    amp *= persistence;
    p *= 2;
  }
  return sum / norm;
}

/**
 * Pixel-level Sobel 3x3 normal map from continuous Float32Array heightfield.
 * Eliminates the flat/banded smooth look of Canvas2D-quantized heightmaps!
 */
function heightFieldToNormalCanvas(
  hField: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const mask = size - 1; // power-of-two fast wrap!
  const at = (x: number, y: number) => hField[((y & mask) * size) + (x & mask)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      // Sobel 3x3 gradient (clean, isotropic, punchy bevels + crisp sand pores!)
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : v | 0;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function writeGrayFieldToCanvas(field: Float32Array, size: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = clampByte(field[i] * 255);
    const o = i * 4;
    d[o] = v;
    d[o + 1] = v;
    d[o + 2] = v;
    d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1K Gritty Pitted Industrial Concrete with pixel-level sand aggregate, air pores,
 * chipped slab expansion joints, sharp branching fractures, and dark oil puddles.
 */
export function createWetConcreteTextures(anisotropy: number): PBRTextureSet {
  const size = 512; // dense pixel relief + faster boot & lower VRAM, sharp with 8x anisotropy + Sobel normal!
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;

      // 2x2 slab variation
      const sx = x < size * 0.5 ? 0 : 1;
      const sy = y < size * 0.5 ? 0 : 1;
      const slabBias = ((sx * 7 + sy * 13) % 5 - 2) * 0.032;

      const macro = tileFbm(u, v, 4, 4, 1301, 0.55);
      const grit = tileFbm(u, v, 32, 3, 1399, 0.62);
      const fine = hashTile(x, y, size, 1451);

      // Tiny recessed air-bubble concrete pits
      const pitRaw = tileNoise(u, v, 64, 1487);
      const pit = pitRaw < 0.14 ? (0.14 - pitRaw) * 4.5 : 0;

      // Sharp chipped expansion joints at 0 and 0.5
      const jx = Math.min(x % (size >> 1), (size >> 1) - (x % (size >> 1)));
      const jy = Math.min(y % (size >> 1), (size >> 1) - (y % (size >> 1)));
      const jDist = Math.min(jx, jy) + (grit - 0.5) * 3.8;
      const joint = 1 - smoothstep(0.0, 4.2, jDist);
      const lipHighlight = smoothstep(3.2, 5.4, jDist) * (1 - smoothstep(5.4, 8.8, jDist));

      // Sharp jagged hairline fracture via ridged fBM!
      const crackN = Math.abs(tileFbm(u, v, 5, 4, 1523, 0.56) - 0.5);
      const crack = 1 - smoothstep(0.003, 0.017, crackN);

      // Organic damp/oil basin patches inside tile
      const stain = smoothstep(0.56, 0.78, tileFbm(u + 0.17, v + 0.31, 3, 3, 1607));

      // Height: multi-scale rough poured concrete (ZERO smooth regions!)
      let h = 0.52 + (macro - 0.5) * 0.24 + (grit - 0.5) * 0.36 + (fine - 0.5) * 0.22;
      h -= pit * 0.42;
      h -= joint * 0.58;
      h += lipHighlight * 0.10;
      h -= crack * 0.46;
      hField[i] = Math.max(0, Math.min(1, h));

      // Albedo: gritty grey-olive Soviet concrete, darkened in pores, joints, cracks & oil stains
      let base = 0.28 + slabBias + (macro - 0.5) * 0.14 + (grit - 0.5) * 0.15 + (fine - 0.5) * 0.07;
      base -= pit * 0.12;
      base -= joint * 0.20;
      base += lipHighlight * 0.06;
      base -= crack * 0.16;
      base *= 1 - stain * 0.34;
      const rC = clampByte(base * 255 * 0.98);
      const gC = clampByte(base * 255 * 1.01);
      const bC = clampByte(base * 255 * 0.99);

      const o = i * 4;
      aData[o] = rC;
      aData[o + 1] = gC;
      aData[o + 2] = bC;
      aData[o + 3] = 255;

      // Roughness: rough chalky grit (~0.88-0.98), smoother only inside stained oil spots (~0.18-0.38)
      const dryR = 0.80 + grit * 0.18 + pit * 0.06 + joint * 0.12;
      rField[i] = Math.max(0.12, Math.min(1.0, dryR * (1 - stain * 0.65)));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const roughC = writeGrayFieldToCanvas(rField, size);
  const normalC = heightFieldToNormalCanvas(hField, size, 4.4);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Gritty Soviet Industrial Walls:
 * - teal: organic fractal peeling oil paint over rough sandy plaster with raised paint lips
 * - concrete: rough wood-formwork precast panels with tie-rod cavities & weeping rust
 * - brick: chiseled rough kiln brick warped by noise, deeply recessed sandy mortar & soot
 */
export function createSovietWallTextures(anisotropy: number, variant: 'teal' | 'concrete' | 'brick'): PBRTextureSet {
  const size = 512;
  const seed = variant === 'teal' ? 2007 : variant === 'brick' ? 2013 : 2029;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const macro = tileFbm(u, v, 4, 4, seed, 0.55);
      const mid = tileFbm(u, v, 16, 3, seed + 53, 0.58);
      const grit = tileFbm(u, v, 64, 2, seed + 109, 0.65);
      const fine = hashTile(x, y, size, seed + 211);
      const streak = tileFbm(u * 4.5, v * 0.45, 8, 3, seed + 307);
      const botGrad = smoothstep(0.68, 1.0, v);
      const topGrad = 1 - smoothstep(0.0, 0.22, v);

      let rr = 0.35;
      let gg = 0.35;
      let bb = 0.35;
      let h = 0.5;
      let rough = 0.9;

      if (variant === 'brick') {
        const rows = 16;
        const cols = 8;
        // Warp coordinates slightly so brick edges feel chipped, worn, and hand-laid!
        const wu = u + (mid - 0.5) * 0.008;
        const wv = v + (mid - 0.5) * 0.011;
        const row = Math.floor(wv * rows);
        const rowOff = (row & 1) * 0.5;
        const bu = (wu * cols + rowOff) % 1;
        const bv = (wv * rows) % 1;
        const fracU = bu < 0 ? bu + 1 : bu;
        const fracV = bv < 0 ? bv + 1 : bv;

        const brickHash = hashTile(Math.floor(wu * cols + rowOff), row, 64, 2113);
        const chipMask = tileFbm(u, v, 24, 3, 2141);

        // Thick recessed rough mortar bed
        const edgeU = Math.min(fracU, 1 - fracU);
        const edgeV = Math.min(fracV, 1 - fracV);
        const edgeDist = Math.min(edgeU * 1.45, edgeV) - (chipMask - 0.5) * 0.045;
        const isBrick = smoothstep(0.055, 0.145, edgeDist);

        // Spalled missing brick faces
        const spall = chipMask > 0.72 ? (chipMask - 0.72) * 2.2 : 0;

        // Height: mortar deeply recessed (0.12), rough porous kiln brick protruding (0.68..0.95)
        const mortarH = 0.10 + grit * 0.18 + fine * 0.08;
        const brickH = 0.68 + (mid - 0.5) * 0.24 + (grit - 0.5) * 0.22 + (fine - 0.5) * 0.12 - spall * 0.28;
        h = mortarH + (brickH - mortarH) * isBrick;

        // Kiln-fired color variety (burnt ochre, deep terracotta, soot-blackened clinker)
        const char = brickHash > 0.82 ? 0.56 : 0.88 + brickHash * 0.28;
        const bR = (0.44 + (macro - 0.5) * 0.14 + (grit - 0.5) * 0.12) * char;
        const bG = (0.24 + (macro - 0.5) * 0.08 + (grit - 0.5) * 0.08) * char;
        const bB = (0.18 + (macro - 0.5) * 0.06 + (grit - 0.5) * 0.06) * char;

        const mTone = 0.28 + grit * 0.12 + fine * 0.06;
        rr = mTone + (bR - mTone) * isBrick;
        gg = mTone * 0.96 + (bG - mTone * 0.96) * isBrick;
        bb = mTone * 0.90 + (bB - mTone * 0.90) * isBrick;

        // Dark vertical moisture/soot streaks
        const soot = Math.max(botGrad * 0.65, topGrad * 0.42, smoothstep(0.62, 0.88, streak) * 0.35);
        rr *= 1 - soot;
        gg *= 1 - soot;
        bb *= 1 - soot;
        rough = 0.86 + (1 - isBrick) * 0.12 + grit * 0.06;
      } else if (variant === 'teal') {
        // Rough sandy plaster base visible everywhere on upper half & peeled flakes
        const plasterH = 0.42 + (macro - 0.5) * 0.16 + (mid - 0.5) * 0.24 + (grit - 0.5) * 0.28 + (fine - 0.5) * 0.18;
        const plasterR = 0.42 + (macro - 0.5) * 0.14 + (grit - 0.5) * 0.12 + (fine - 0.5) * 0.07;

        // Lower Soviet oil-paint dado with organic ragged peeling islands (NOT flat rectangles!)
        const splitLine = 0.47 + (mid - 0.5) * 0.014;
        const inDado = smoothstep(splitLine - 0.008, splitLine + 0.008, v);
        const peelNoise = tileFbm(u, v, 10, 4, 2243, 0.62);
        const peelMask = smoothstep(0.58, 0.64, peelNoise + botGrad * 0.12);
        const paintAlive = inDado * (1 - peelMask);

        // Raised chipped paint edge curl catches flashlight dramatically!
        const paintLip = smoothstep(0.52, 0.58, peelNoise + botGrad * 0.12) * (1 - peelMask) * inDado;

        // Vertical panel joint every 1/2 tile
        const seamDist = Math.min(x % (size >> 1), (size >> 1) - (x % (size >> 1)));
        const seam = 1 - smoothstep(0, 2.8, seamDist + (grit - 0.5) * 1.4);

        h = plasterH + paintAlive * (0.20 + (grit - 0.5) * 0.06) + paintLip * 0.14 - seam * 0.42;

        // Plaster vs faded cracked Soviet green-teal oil paint + ochre trim stripe
        const isStripe = Math.abs(v - splitLine) < 0.014 ? 1 : 0;
        const pR = 0.15 + (macro - 0.5) * 0.06 + (grit - 0.5) * 0.06;
        const pG = 0.30 + (macro - 0.5) * 0.09 + (grit - 0.5) * 0.07;
        const pB = 0.29 + (macro - 0.5) * 0.08 + (grit - 0.5) * 0.07;

        rr = plasterR + (pR - plasterR) * paintAlive;
        gg = plasterR * 1.02 + (pG - plasterR * 1.02) * paintAlive;
        bb = plasterR * 0.96 + (pB - plasterR * 0.96) * paintAlive;

        if (isStripe) {
          rr = 0.58 * (0.7 + grit * 0.3);
          gg = 0.42 * (0.7 + grit * 0.3);
          bb = 0.16 * (0.7 + grit * 0.3);
        }

        // Weeping rust streaks & damp stains from ceiling
        const rustS = smoothstep(0.64, 0.85, streak) * (topGrad * 0.8 + 0.28);
        rr = rr * (1 - rustS) + 0.36 * rustS;
        gg = gg * (1 - rustS) + 0.16 * rustS;
        bb = bb * (1 - rustS) + 0.08 * rustS;

        const darken = Math.max(seam * 0.65, botGrad * 0.55);
        rr *= 1 - darken;
        gg *= 1 - darken;
        bb *= 1 - darken;

        // Painted dado slightly semi-gloss (~0.52), peeled raw plaster dead chalky matte (~0.96)!
        rough = 0.94 - paintAlive * 0.38 + grit * 0.06;
      } else {
        // Rough poured precast concrete panels with horizontal formwork grain, air pockets & tie holes
        const formGrain = tileFbm(u * 0.5, v * 5.0, 12, 3, 2311);
        const pitRaw = tileNoise(u, v, 48, 2347);
        const pit = pitRaw < 0.17 ? (0.17 - pitRaw) * 4.2 : 0;

        const px = (x % (size >> 1)) / (size >> 1);
        const py = (y % (size >> 1)) / (size >> 1);
        const edge = Math.min(px, 1 - px, py, 1 - py);
        const seam = 1 - smoothstep(0.0, 0.025, edge + (grit - 0.5) * 0.008);

        // Recessed tie-rod bolt holes with weeping vertical rust!
        let hole = 0;
        let holeRust = 0;
        for (const [hx, hy] of [
          [0.18, 0.2],
          [0.82, 0.2],
          [0.18, 0.8],
          [0.82, 0.8],
        ]) {
          const dHole = Math.hypot(px - hx, py - hy);
          hole = Math.max(hole, 1 - smoothstep(0.018, 0.036, dHole));
          if (py >= hy && py <= hy + 0.34) {
            const dx = Math.abs(px - hx);
            const drop = 1 - smoothstep(0.0, 0.028 + (py - hy) * 0.09, dx);
            holeRust = Math.max(holeRust, drop * (1 - (py - hy) / 0.34) * (0.45 + streak * 0.55));
          }
        }

        h = 0.56 + (macro - 0.5) * 0.18 + (formGrain - 0.5) * 0.18 + (grit - 0.5) * 0.30 + (fine - 0.5) * 0.20;
        h -= pit * 0.45 + seam * 0.58 + hole * 0.72;

        const panelShade = ((Math.floor(x / (size >> 1)) + Math.floor(y / (size >> 1)) * 3) % 3 - 1) * 0.03;
        let tone = 0.36 + panelShade + (macro - 0.5) * 0.14 + (formGrain - 0.5) * 0.07 + (grit - 0.5) * 0.12 + (fine - 0.5) * 0.06;
        tone -= pit * 0.14 + seam * 0.24 + hole * 0.3;

        rr = tone * 0.96;
        gg = tone * 0.99;
        bb = tone * 1.02;

        const rAmt = Math.max(holeRust * 0.78, smoothstep(0.66, 0.88, streak) * topGrad * 0.65);
        rr = rr * (1 - rAmt) + 0.38 * rAmt;
        gg = gg * (1 - rAmt) + 0.16 * rAmt;
        bb = bb * (1 - rAmt) + 0.08 * rAmt;

        rr *= 1 - botGrad * 0.48;
        gg *= 1 - botGrad * 0.48;
        bb *= 1 - botGrad * 0.48;
        rough = 0.86 + pit * 0.10 + grit * 0.08 + rAmt * 0.08;
      }

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.28, Math.min(1.0, rough));
      const o = i * 4;
      aData[o] = clampByte(rr * 255);
      aData[o + 1] = clampByte(gg * 255);
      aData[o + 2] = clampByte(bb * 255);
      aData[o + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const roughC = writeGrayFieldToCanvas(rField, size);
  const normalC = heightFieldToNormalCanvas(hField, size, variant === 'brick' ? 5.6 : 4.8);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Rough gritty waffle-ribbed precast ceiling slab with damp mold patches & coarse aggregate.
 */
export function createCeilingTextures(anisotropy: number): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const macro = tileFbm(u, v, 4, 4, 3083);
      const grit = tileFbm(u, v, 48, 2, 3121, 0.65);
      const fine = hashTile(x, y, size, 3169);

      const ry = y % 128;
      const rx = x % 256;
      const ribY = ry < 22 ? 1 : 0;
      const ribX = rx < 18 ? 1 : 0;
      const seam = (ry >= 22 && ry < 27) || (rx >= 18 && rx < 22) ? 1 : 0;
      const isRib = Math.max(ribY, ribX);

      hField[i] = Math.max(
        0,
        Math.min(1, 0.36 + isRib * 0.42 - seam * 0.25 + (grit - 0.5) * 0.28 + (fine - 0.5) * 0.16),
      );
      let tone = 0.20 + isRib * 0.09 - seam * 0.10 + (macro - 0.5) * 0.12 + (grit - 0.5) * 0.10;
      tone *= 1 - smoothstep(0.6, 0.85, macro) * 0.45;
      const o = i * 4;
      aData[o] = clampByte(tone * 255 * 0.96);
      aData[o + 1] = clampByte(tone * 255 * 1.0);
      aData[o + 2] = clampByte(tone * 255 * 1.04);
      aData[o + 3] = 255;
      rField[i] = 0.86 + grit * 0.12;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 4.4), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Gritty riveted/corroded steel & diamond tread plate with pixel-level flaky rust scabs,
 * scratched bare steel edges, dielectric iron oxide metalnessMap & sharp Sobel normals!
 */
export function createRustedSteelTextures(anisotropy: number, diamondPlate = false): PBRTextureSet {
  const size = 512;
  const seed = diamondPlate ? 4041 : 4099;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);
  const mField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const macro = tileFbm(u, v, 5, 4, seed, 0.56);
      const mid = tileFbm(u, v, 20, 3, seed + 41, 0.62);
      const grit = tileFbm(u, v, 64, 2, seed + 83, 0.68);
      const fine = hashTile(x, y, size, seed + 131);

      // Anisotropic brushed rolling-mill steel grain
      const brush = tileFbm(u * 0.7, v * 12.0, 16, 2, seed + 173);

      // Organic flaky rust scab mask!
      const rustRaw = macro * 0.6 + mid * 0.3 + grit * 0.1;
      const rustMask = smoothstep(0.54, 0.66, rustRaw);

      let h = 0.62 + (brush - 0.5) * 0.09 + (fine - 0.5) * 0.08;
      let metal = 0.94;
      let rough = 0.34 + (brush - 0.5) * 0.14;
      let rC = 0.30 + (brush - 0.5) * 0.08;
      let gC = 0.34 + (brush - 0.5) * 0.08;
      let bC = 0.37 + (brush - 0.5) * 0.09;

      if (diamondPlate) {
        const cell = 32;
        const cx = Math.floor(x / cell);
        const cy = Math.floor(y / cell);
        const lx = (x % cell) - cell * 0.5;
        const ly = (y % cell) - cell * 0.5;
        const alt = (cx + cy) & 1;
        const rx = alt ? (lx + ly) * 0.7071 : (lx - ly) * 0.7071;
        const ry = alt ? (-lx + ly) * 0.7071 : (lx + ly) * 0.7071;
        const lug = (1 - smoothstep(7.5, 9.8, Math.abs(rx))) * (1 - smoothstep(2.0, 3.6, Math.abs(ry)));
        h += lug * 0.38;
        rough = Math.max(0.18, rough - lug * 0.16);
        rC += lug * 0.12;
        gC += lug * 0.13;
        bC += lug * 0.14;
      } else {
        // Welded panel seam + raised domical rivets with chipped rings
        const px = x % (size >> 1);
        const py = y % (size >> 1);
        const seamDist = Math.min(px, (size >> 1) - px, py, (size >> 1) - py);
        const seam = 1 - smoothstep(0.0, 3.6, seamDist);
        const wornEdge = smoothstep(3.2, 6.0, seamDist) * (1 - smoothstep(6.0, 12.0, seamDist));
        h -= seam * 0.44;
        rC += wornEdge * 0.12;
        gC += wornEdge * 0.13;
        bC += wornEdge * 0.14;
        rough -= wornEdge * 0.14;

        // Domical rivets along panel border
        const rivetRow = py < 22 || py > (size >> 1) - 22 || px < 22 || px > (size >> 1) - 22;
        if (rivetRow) {
          const rx = ((px - 12) % 32 + 32) % 32 - 16;
          const ry = ((py - 12) % 32 + 32) % 32 - 16;
          const dRiv = Math.hypot(rx, ry);
          if (dRiv < 6.5) {
            const dome = Math.sqrt(Math.max(0, 1 - (dRiv / 6.5) ** 2));
            h += dome * 0.32;
            rC += dome * 0.16;
            gC += dome * 0.17;
            bC += dome * 0.18;
            rough = Math.max(0.22, rough - dome * 0.12);
          }
        }
      }

      // Flaky scabbed iron-oxide rust (pitted low height, dead matte dielectric!)
      h -= rustMask * (0.14 + (1 - grit) * 0.24 + fine * 0.08);
      const rustR = 0.40 + (mid - 0.5) * 0.22 + (grit - 0.5) * 0.16;
      const rustG = 0.17 + (mid - 0.5) * 0.10 + (grit - 0.5) * 0.08;
      const rustB = 0.07 + (mid - 0.5) * 0.05;
      rC = rC + (rustR - rC) * rustMask;
      gC = gC + (rustG - gC) * rustMask;
      bC = bC + (rustB - bC) * rustMask;
      metal = metal * (1 - rustMask * 0.94);
      rough = rough + (0.94 - rough) * rustMask;

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.16, Math.min(1, rough));
      mField[i] = Math.max(0.04, Math.min(1, metal));

      const o = i * 4;
      aData[o] = clampByte(rC * 255);
      aData[o + 1] = clampByte(gC * 255);
      aData[o + 2] = clampByte(bC * 255);
      aData[o + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 5.2), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Gritty painted rusted pipe with flanged weld collars, flaking oxide scabs & condensation streaks.
 */
export function createPipeTextures(anisotropy: number, baseColor: string): PBRTextureSet {
  const size = 256;
  const seed = baseColor.charCodeAt(1) * 97;
  const col = new THREE.Color(baseColor);
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);
  const mField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const macro = tileFbm(u, v, 4, 4, seed);
      const grit = tileFbm(u, v, 32, 2, seed + 71, 0.65);
      const fine = hashTile(x, y, size, seed + 139);
      const drip = smoothstep(0.68, 0.88, tileFbm(u * 4, v * 0.5, 6, 3, seed + 193));

      const rust = smoothstep(0.54, 0.70, macro * 0.68 + grit * 0.32);
      const collar = 1 - smoothstep(0, 6, Math.abs((y % 64) - 32));

      hField[i] = Math.max(0, Math.min(1, 0.55 + collar * 0.38 - rust * 0.22 + (grit - 0.5) * 0.22 + (fine - 0.5) * 0.14));
      let rC = col.r * (0.8 + grit * 0.4);
      let gC = col.g * (0.8 + grit * 0.4);
      let bC = col.b * (0.8 + grit * 0.4);
      rC = rC + (0.40 - rC) * rust;
      gC = gC + (0.16 - gC) * rust;
      bC = bC + (0.07 - bC) * rust;

      const o = i * 4;
      aData[o] = clampByte(rC * 255);
      aData[o + 1] = clampByte(gC * 255);
      aData[o + 2] = clampByte(bC * 255);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.18, Math.min(1, (0.58 + rust * 0.38) * (1 - drip * 0.55)));
      mField[i] = Math.max(0.05, 0.65 + collar * 0.3 - rust * 0.6);
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 4.2), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Grimy weathered character fabric & mottled skin/bio-flesh textures for Denis!
 */
export function createCharacterTextures(anisotropy: number): {
  jacketMap: THREE.CanvasTexture;
  jacketBump: THREE.CanvasTexture;
  skinMap: THREE.CanvasTexture;
  fleshMap: THREE.CanvasTexture;
} {
  const rng = mulberry32(7713);

  const [jc, jCtx] = makeCanvas(512);
  const [jb, jbCtx] = makeCanvas(512);
  jCtx.fillStyle = '#2d2429';
  jCtx.fillRect(0, 0, 512, 512);
  jbCtx.fillStyle = '#808080';
  jbCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    jCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    jCtx.fillRect(0, y, 512, 1.5);
    jbCtx.fillStyle = y % 6 === 0 ? '#a8a8a8' : '#585858';
    jbCtx.fillRect(0, y, 512, 1.5);
  }
  for (let i = 0; i < 160; i++) {
    jCtx.fillStyle = `rgba(18, 12, 10, ${0.14 + rng() * 0.25})`;
    jCtx.beginPath(); jCtx.arc(rng() * 512, rng() * 512, 8 + rng() * 30, 0, Math.PI * 2); jCtx.fill();
  }
  jCtx.strokeStyle = 'rgba(130, 108, 92, 0.42)';
  jCtx.setLineDash([8, 6]);
  jCtx.lineWidth = 3;
  jCtx.strokeRect(18, 18, 476, 476);

  const [sc, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#ab9588';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    sCtx.fillStyle = rng() > 0.5 ? 'rgba(92, 62, 58, 0.16)' : 'rgba(215, 195, 180, 0.12)';
    sCtx.beginPath(); sCtx.arc(rng() * 256, rng() * 256, 3 + rng() * 14, 0, Math.PI * 2); sCtx.fill();
  }
  sCtx.strokeStyle = 'rgba(72, 42, 48, 0.32)';
  sCtx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) {
    let x = rng() * 256; let y = rng() * 256;
    sCtx.beginPath(); sCtx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 32; y += (rng() - 0.5) * 32; sCtx.lineTo(x, y); }
    sCtx.stroke();
  }

  const [fc, fCtx] = makeCanvas(512);
  fCtx.fillStyle = '#241011';
  fCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) {
    fCtx.fillStyle = rng() > 0.45 ? 'rgba(68, 22, 20, 0.45)' : 'rgba(12, 6, 7, 0.52)';
    fCtx.beginPath(); fCtx.arc(rng() * 512, rng() * 512, 6 + rng() * 34, 0, Math.PI * 2); fCtx.fill();
  }
  fCtx.strokeStyle = 'rgba(255, 62, 24, 0.78)';
  fCtx.lineWidth = 2.6;
  for (let i = 0; i < 24; i++) {
    let x = rng() * 512; let y = rng() * 512;
    fCtx.beginPath(); fCtx.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rng() - 0.5) * 48; y += (rng() - 0.5) * 48; fCtx.lineTo(x, y); }
    fCtx.stroke();
  }

  return {
    jacketMap: finalizeTexture(jc, true, anisotropy),
    jacketBump: finalizeTexture(jb, false, anisotropy),
    skinMap: finalizeTexture(sc, true, anisotropy),
    fleshMap: finalizeTexture(fc, true, anisotropy),
  };
}

export function createHazardStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = '#c4912a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#16181a';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 32 + 256, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  const rng = mulberry32(991);
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = `rgba(22,18,14,${0.18 + rng() * 0.42})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 11, 1 + rng() * 4);
  }
  return finalizeTexture(c, true, anisotropy);
}

export function createLockerFrontTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = '#364449';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1a2326';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 8, 236, 240);
  for (let y = 26; y <= 78; y += 10) {
    ctx.fillStyle = '#0f1416';
    ctx.fillRect(46, y, 164, 5);
    ctx.fillStyle = '#4c5d63';
    ctx.fillRect(46, y + 5, 164, 2);
  }
  for (let y = 198; y <= 228; y += 10) {
    ctx.fillStyle = '#0f1416';
    ctx.fillRect(46, y, 164, 5);
  }
  ctx.fillStyle = '#b9934c';
  ctx.fillRect(92, 100, 72, 22);
  ctx.fillStyle = '#141618';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Ш-13', 128, 116);
  ctx.fillStyle = '#181e20';
  ctx.fillRect(202, 128, 16, 36);
  ctx.fillStyle = '#737d82';
  ctx.fillRect(206, 134, 8, 24);
  const rng = mulberry32(319);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = `rgba(104, 48, 22, ${0.14 + rng() * 0.34})`;
    ctx.fillRect(rng() * 256, 180 + rng() * 76, 3 + rng() * 14, 2 + rng() * 8);
  }
  return finalizeTexture(c, true, anisotropy);
}

export function createGateTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024);
  ctx.fillStyle = '#2d3336';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 32) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 10, 1024);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(x + 16, 0, 12, 1024);
  }
  const rng = mulberry32(4409);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(95, 42, 18, 0.24)' : 'rgba(15, 17, 19, 0.22)';
    ctx.fillRect(rng() * 1024, rng() * 1024, 4 + rng() * 22, 2 + rng() * 14);
  }
  for (let i = -1024; i < 2048; i += 96) {
    ctx.fillStyle = '#c4912a';
    ctx.beginPath();
    ctx.moveTo(i, 820);
    ctx.lineTo(i + 48, 820);
    ctx.lineTo(i + 128, 1024);
    ctx.lineTo(i + 80, 1024);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfd6c8';
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ПРОХОДНАЯ №13', 512, 390);
  ctx.fillStyle = '#d43126';
  ctx.font = 'bold 68px monospace';
  ctx.fillText('ВЫХОД', 512, 510);
  return finalizeTexture(c, true, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.4)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSoftParticleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(210,220,225,0.42)');
  g.addColorStop(1, 'rgba(200,210,220,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createNotePaperTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.fillStyle = '#dfd4b8';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#332d26';
  for (let y = 18; y < 110; y += 11) {
    ctx.fillRect(14, y, 60 + ((y * 7) % 38), 3);
  }
  ctx.fillStyle = '#9e2b22';
  ctx.fillRect(14, 10, 44, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPuddleDecalTexture(): THREE.CanvasTexture {
  const size = 256;
  const rng = mulberry32(8821);
  const [c, ctx] = makeCanvas(size);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + rng() * 0.4;
    const dist = i === 0 ? 0 : 18 + rng() * 34;
    const x = size * 0.5 + Math.cos(ang) * dist;
    const y = size * 0.5 + Math.sin(ang) * dist;
    const r = i === 0 ? 78 : 34 + rng() * 38;
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.68, 'rgba(255, 255, 255, 0.78)');
    g.addColorStop(0.9, 'rgba(255, 255, 255, 0.25)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Coarse crushed-stone wet exterior asphalt with pixel-level gravel bump & tar crack seams.
 */
export function createWetAsphaltTextures(anisotropy: number): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const macro = tileFbm(u, v, 4, 3, 9917);
      const gravel = hashTile(x, y, size, 9949);
      const pebble = tileFbm(u, v, 64, 2, 9973, 0.72);
      const wet = smoothstep(0.50, 0.70, macro);
      const crackN = Math.abs(tileFbm(u, v, 6, 4, 9991) - 0.5);
      const crack = 1 - smoothstep(0.004, 0.018, crackN);

      hField[i] = Math.max(0, Math.min(1, 0.45 + (pebble - 0.5) * 0.46 + (gravel - 0.5) * 0.34 - crack * 0.48));
      const vTone = (0.10 + pebble * 0.11 + gravel * 0.06) * (1 - wet * 0.42) * (1 - crack * 0.65);
      const o = i * 4;
      aData[o] = clampByte(vTone * 255 * 0.96);
      aData[o + 1] = clampByte(vTone * 255 * 1.0);
      aData[o + 2] = clampByte(vTone * 255 * 1.05);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.10, (0.76 + pebble * 0.20) * (1 - wet * 0.74));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 4.8), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}
