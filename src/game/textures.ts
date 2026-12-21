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
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean Alien: Isolation-inspired industrial concrete floor slabs:
 * crisp beveled expansion joints, subtle smooth oil/damp variation, calm matte grain — ZERO shimmering!
 */
export function createWetConcreteTextures(anisotropy: number): PBRTextureSet {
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

      // 2x2 slab variation
      const sx = x < size * 0.5 ? 0 : 1;
      const sy = y < size * 0.5 ? 0 : 1;
      const slabBias = ((sx * 7 + sy * 13) % 5 - 2) * 0.022;

      // Smooth band-limited noise (zero 1-px white-noise static!)
      const macro = tileFbm(u, v, 4, 3, 1301, 0.5);
      const mid = tileFbm(u, v, 12, 2, 1399, 0.48);

      // Clean beveled expansion joints at 0 and 0.5
      const jx = Math.min(x % (size >> 1), (size >> 1) - (x % (size >> 1)));
      const jy = Math.min(y % (size >> 1), (size >> 1) - (y % (size >> 1)));
      const jDist = Math.min(jx, jy) + (mid - 0.5) * 1.4;
      const joint = 1 - smoothstep(0.0, 3.8, jDist);
      const lip = smoothstep(3.2, 5.2, jDist) * (1 - smoothstep(5.2, 8.2, jDist));

      // Subtle hairline expansion crack (smooth, never jagged noisy snow)
      const crackN = Math.abs(tileFbm(u, v, 4, 3, 1523, 0.5) - 0.5);
      const crack = (1 - smoothstep(0.002, 0.011, crackN)) * 0.55;

      // Soft damp/oil basin patches
      const stain = smoothstep(0.54, 0.78, tileFbm(u + 0.17, v + 0.31, 3, 2, 1607));

      // Calm continuous heightfield
      let h = 0.56 + (macro - 0.5) * 0.14 + (mid - 0.5) * 0.08;
      h -= joint * 0.42;
      h += lip * 0.06;
      h -= crack * 0.24;
      hField[i] = Math.max(0, Math.min(1, h));

      // Clean cool-slate industrial concrete palette
      let base = 0.29 + slabBias + (macro - 0.5) * 0.09 + (mid - 0.5) * 0.05;
      base -= joint * 0.15;
      base += lip * 0.03;
      base -= crack * 0.10;
      base *= 1 - stain * 0.26;
      const rC = clampByte(base * 255 * 0.94);
      const gC = clampByte(base * 255 * 0.99);
      const bC = clampByte(base * 255 * 1.03);

      const o = i * 4;
      aData[o] = rC;
      aData[o + 1] = gC;
      aData[o + 2] = bC;
      aData[o + 3] = 255;

      // Smooth readable roughness contrast: calm matte concrete (~0.80) vs smooth damp sheen (~0.28)
      const dryR = 0.74 + mid * 0.12 + joint * 0.14;
      rField[i] = Math.max(0.22, Math.min(0.98, dryR * (1 - stain * 0.58)));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const roughC = writeGrayFieldToCanvas(rField, size);
  const normalC = heightFieldToNormalCanvas(hField, size, 1.65);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Clean, calm Soviet + Alien: Isolation architectural walls:
 * - teal: crisp oil-painted dado with subtle peeling patches & clean steel-panel seam
 * - concrete: smooth precast formwork panels with recessed tie-rod holes & soft rust streaks
 * - brick: crisp kiln brick with clean recessed mortar & subtle soot — ZERO noisy static!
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
      const macro = tileFbm(u, v, 4, 3, seed, 0.5);
      const mid = tileFbm(u, v, 10, 2, seed + 53, 0.48);
      const soft = tileFbm(u, v, 20, 2, seed + 109, 0.45);
      const streak = tileFbm(u * 4.0, v * 0.45, 6, 2, seed + 307);
      const botGrad = smoothstep(0.7, 1.0, v);
      const topGrad = 1 - smoothstep(0.0, 0.22, v);

      let rr = 0.35;
      let gg = 0.35;
      let bb = 0.35;
      let h = 0.5;
      let rough = 0.85;

      if (variant === 'brick') {
        const rows = 16;
        const cols = 8;
        const wu = u + (mid - 0.5) * 0.004;
        const wv = v + (mid - 0.5) * 0.005;
        const row = Math.floor(wv * rows);
        const rowOff = (row & 1) * 0.5;
        const bu = (wu * cols + rowOff) % 1;
        const bv = (wv * rows) % 1;
        const fracU = bu < 0 ? bu + 1 : bu;
        const fracV = bv < 0 ? bv + 1 : bv;

        const brickHash = hashTile(Math.floor(wu * cols + rowOff), row, 64, 2113);
        const edgeU = Math.min(fracU, 1 - fracU);
        const edgeV = Math.min(fracV, 1 - fracV);
        const edgeDist = Math.min(edgeU * 1.45, edgeV);
        const isBrick = smoothstep(0.055, 0.135, edgeDist);

        // Clean recessed mortar bed + smooth kiln brick faces
        const mortarH = 0.22 + (soft - 0.5) * 0.06;
        const brickH = 0.72 + (mid - 0.5) * 0.12 + (soft - 0.5) * 0.06;
        h = mortarH + (brickH - mortarH) * isBrick;

        const char = brickHash > 0.82 ? 0.62 : 0.88 + brickHash * 0.22;
        const bR = (0.42 + (macro - 0.5) * 0.10 + (soft - 0.5) * 0.04) * char;
        const bG = (0.24 + (macro - 0.5) * 0.06 + (soft - 0.5) * 0.03) * char;
        const bB = (0.19 + (macro - 0.5) * 0.05 + (soft - 0.5) * 0.03) * char;

        const mTone = 0.26 + (soft - 0.5) * 0.05;
        rr = mTone + (bR - mTone) * isBrick;
        gg = mTone * 0.98 + (bG - mTone * 0.98) * isBrick;
        bb = mTone * 0.95 + (bB - mTone * 0.95) * isBrick;

        const soot = Math.max(botGrad * 0.52, topGrad * 0.34, smoothstep(0.64, 0.88, streak) * 0.26);
        rr *= 1 - soot;
        gg *= 1 - soot;
        bb *= 1 - soot;
        rough = 0.84 + (1 - isBrick) * 0.12;
      } else if (variant === 'teal') {
        // Clean plaster upper wall + signature Sevastopol / Soviet teal painted dado below
        const plasterH = 0.48 + (macro - 0.5) * 0.08 + (mid - 0.5) * 0.06;
        const plasterTone = 0.40 + (macro - 0.5) * 0.09 + (mid - 0.5) * 0.05;

        const splitLine = 0.48;
        const inDado = smoothstep(splitLine - 0.008, splitLine + 0.008, v);
        const peelNoise = tileFbm(u, v, 8, 3, 2243, 0.52);
        const peelMask = smoothstep(0.65, 0.72, peelNoise + botGrad * 0.08);
        const paintAlive = inDado * (1 - peelMask);

        const seamDist = Math.min(x % (size >> 1), (size >> 1) - (x % (size >> 1)));
        const seam = 1 - smoothstep(0, 3.0, seamDist);

        h = plasterH + paintAlive * 0.14 - seam * 0.32;

        // Clean ochre/amber industrial divider stripe
        const isStripe = Math.abs(v - splitLine) < 0.013 ? 1 : 0;
        const pR = 0.14 + (macro - 0.5) * 0.05 + (mid - 0.5) * 0.03;
        const pG = 0.28 + (macro - 0.5) * 0.07 + (mid - 0.5) * 0.04;
        const pB = 0.29 + (macro - 0.5) * 0.07 + (mid - 0.5) * 0.04;

        rr = plasterTone * 0.96 + (pR - plasterTone * 0.96) * paintAlive;
        gg = plasterTone * 1.00 + (pG - plasterTone * 1.00) * paintAlive;
        bb = plasterTone * 1.01 + (pB - plasterTone * 1.01) * paintAlive;

        if (isStripe) {
          rr = 0.56 * (0.85 + mid * 0.15);
          gg = 0.41 * (0.85 + mid * 0.15);
          bb = 0.16 * (0.85 + mid * 0.15);
        }

        const rustS = smoothstep(0.68, 0.88, streak) * (topGrad * 0.65 + 0.18);
        rr = rr * (1 - rustS) + 0.34 * rustS;
        gg = gg * (1 - rustS) + 0.17 * rustS;
        bb = bb * (1 - rustS) + 0.10 * rustS;

        const darken = Math.max(seam * 0.52, botGrad * 0.42);
        rr *= 1 - darken;
        gg *= 1 - darken;
        bb *= 1 - darken;

        // Semi-gloss painted dado catches clean cyan/amber strip reflections vs matte plaster above!
        rough = 0.88 - paintAlive * 0.42;
      } else {
        // Architectural precast concrete panels with crisp recessed bevel seams & tie-rod holes
        const formGrain = tileFbm(u * 0.5, v * 3.5, 8, 2, 2311);
        const px = (x % (size >> 1)) / (size >> 1);
        const py = (y % (size >> 1)) / (size >> 1);
        const edge = Math.min(px, 1 - px, py, 1 - py);
        const seam = 1 - smoothstep(0.0, 0.022, edge);

        let hole = 0;
        let holeRust = 0;
        for (const [hx, hy] of [
          [0.18, 0.2],
          [0.82, 0.2],
          [0.18, 0.8],
          [0.82, 0.8],
        ]) {
          const dHole = Math.hypot(px - hx, py - hy);
          hole = Math.max(hole, 1 - smoothstep(0.016, 0.032, dHole));
          if (py >= hy && py <= hy + 0.28) {
            const dx = Math.abs(px - hx);
            const drop = 1 - smoothstep(0.0, 0.022 + (py - hy) * 0.07, dx);
            holeRust = Math.max(holeRust, drop * (1 - (py - hy) / 0.28) * (0.4 + streak * 0.45));
          }
        }

        h = 0.58 + (macro - 0.5) * 0.10 + (formGrain - 0.5) * 0.07;
        h -= seam * 0.42 + hole * 0.56;

        const panelShade = ((Math.floor(x / (size >> 1)) + Math.floor(y / (size >> 1)) * 3) % 3 - 1) * 0.022;
        let tone = 0.35 + panelShade + (macro - 0.5) * 0.08 + (formGrain - 0.5) * 0.04;
        tone -= seam * 0.18 + hole * 0.24;

        rr = tone * 0.94;
        gg = tone * 0.99;
        bb = tone * 1.04;

        const rAmt = Math.max(holeRust * 0.62, smoothstep(0.68, 0.88, streak) * topGrad * 0.45);
        rr = rr * (1 - rAmt) + 0.34 * rAmt;
        gg = gg * (1 - rAmt) + 0.17 * rAmt;
        bb = bb * (1 - rAmt) + 0.10 * rAmt;

        rr *= 1 - botGrad * 0.4;
        gg *= 1 - botGrad * 0.4;
        bb *= 1 - botGrad * 0.4;
        rough = 0.80 + seam * 0.14 + rAmt * 0.10;
      }

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.32, Math.min(0.98, rough));
      const o = i * 4;
      aData[o] = clampByte(rr * 255);
      aData[o + 1] = clampByte(gg * 255);
      aData[o + 2] = clampByte(bb * 255);
      aData[o + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const roughC = writeGrayFieldToCanvas(rField, size);
  const normalC = heightFieldToNormalCanvas(hField, size, variant === 'brick' ? 2.1 : 1.7);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Clean waffle-ribbed precast ceiling slab — crisp structural ribs, zero shimmering noise!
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
      const macro = tileFbm(u, v, 4, 3, 3083);
      const mid = tileFbm(u, v, 10, 2, 3121, 0.45);

      const ry = y % 128;
      const rx = x % 256;
      const ribY = ry < 22 ? 1 : 0;
      const ribX = rx < 18 ? 1 : 0;
      const seam = (ry >= 22 && ry < 27) || (rx >= 18 && rx < 22) ? 1 : 0;
      const isRib = Math.max(ribY, ribX);

      hField[i] = Math.max(
        0,
        Math.min(1, 0.38 + isRib * 0.36 - seam * 0.2 + (mid - 0.5) * 0.08),
      );
      let tone = 0.21 + isRib * 0.08 - seam * 0.08 + (macro - 0.5) * 0.08;
      tone *= 1 - smoothstep(0.62, 0.88, macro) * 0.35;
      const o = i * 4;
      aData[o] = clampByte(tone * 255 * 0.92);
      aData[o + 1] = clampByte(tone * 255 * 0.99);
      aData[o + 2] = clampByte(tone * 255 * 1.06);
      aData[o + 3] = 255;
      rField[i] = 0.82 + (1 - isRib) * 0.1;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.55), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Clean Alien: Isolation brushed industrial steel & diamond tread plate with raised domical rivets
 * and calm matte rust patches (ZERO static sparkle!).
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
      const macro = tileFbm(u, v, 4, 3, seed, 0.5);
      const mid = tileFbm(u, v, 10, 2, seed + 41, 0.48);
      const brush = tileFbm(u * 0.5, v * 8.0, 12, 2, seed + 173, 0.45);

      const rustMask = smoothstep(0.60, 0.72, macro * 0.7 + mid * 0.3);

      let h = 0.62 + (brush - 0.5) * 0.04;
      let metal = 0.92;
      let rough = 0.36 + (brush - 0.5) * 0.08;
      let rC = 0.31 + (brush - 0.5) * 0.05;
      let gC = 0.36 + (brush - 0.5) * 0.05;
      let bC = 0.40 + (brush - 0.5) * 0.06;

      if (diamondPlate) {
        const cell = 32;
        const cx = Math.floor(x / cell);
        const cy = Math.floor(y / cell);
        const lx = (x % cell) - cell * 0.5;
        const ly = (y % cell) - cell * 0.5;
        const alt = (cx + cy) & 1;
        const rx = alt ? (lx + ly) * 0.7071 : (lx - ly) * 0.7071;
        const ry = alt ? (-lx + ly) * 0.7071 : (lx + ly) * 0.7071;
        const lug = (1 - smoothstep(7.2, 9.6, Math.abs(rx))) * (1 - smoothstep(1.9, 3.5, Math.abs(ry)));
        h += lug * 0.30;
        rough = Math.max(0.22, rough - lug * 0.14);
        rC += lug * 0.10;
        gC += lug * 0.11;
        bC += lug * 0.12;
      } else {
        const px = x % (size >> 1);
        const py = y % (size >> 1);
        const seamDist = Math.min(px, (size >> 1) - px, py, (size >> 1) - py);
        const seam = 1 - smoothstep(0.0, 3.4, seamDist);
        const wornEdge = smoothstep(3.0, 5.8, seamDist) * (1 - smoothstep(5.8, 12.0, seamDist));
        h -= seam * 0.36;
        rC += wornEdge * 0.09;
        gC += wornEdge * 0.10;
        bC += wornEdge * 0.11;
        rough -= wornEdge * 0.1;

        const rivetRow = py < 22 || py > (size >> 1) - 22 || px < 22 || px > (size >> 1) - 22;
        if (rivetRow) {
          const rx = ((px - 12) % 32 + 32) % 32 - 16;
          const ry = ((py - 12) % 32 + 32) % 32 - 16;
          const dRiv = Math.hypot(rx, ry);
          if (dRiv < 6.5) {
            const dome = Math.sqrt(Math.max(0, 1 - (dRiv / 6.5) ** 2));
            h += dome * 0.28;
            rC += dome * 0.13;
            gC += dome * 0.14;
            bC += dome * 0.15;
            rough = Math.max(0.24, rough - dome * 0.1);
          }
        }
      }

      h -= rustMask * 0.12;
      const rustR = 0.36 + (mid - 0.5) * 0.12;
      const rustG = 0.16 + (mid - 0.5) * 0.06;
      const rustB = 0.09 + (mid - 0.5) * 0.03;
      rC = rC + (rustR - rC) * rustMask;
      gC = gC + (rustG - gC) * rustMask;
      bC = bC + (rustB - bC) * rustMask;
      metal = metal * (1 - rustMask * 0.88);
      rough = rough + (0.90 - rough) * rustMask;

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.2, Math.min(0.98, rough));
      mField[i] = Math.max(0.08, Math.min(1, metal));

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
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.85), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Clean painted industrial pipe with flanged weld collars & subtle condensation streaks.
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
      const macro = tileFbm(u, v, 4, 3, seed);
      const mid = tileFbm(u, v, 10, 2, seed + 71, 0.45);
      const drip = smoothstep(0.68, 0.88, tileFbm(u * 3, v * 0.5, 4, 2, seed + 193));

      const rust = smoothstep(0.62, 0.78, macro * 0.7 + mid * 0.3);
      const collar = 1 - smoothstep(0, 6, Math.abs((y % 64) - 32));

      hField[i] = Math.max(0, Math.min(1, 0.56 + collar * 0.32 - rust * 0.12 + (mid - 0.5) * 0.06));
      let rC = col.r * (0.9 + mid * 0.2);
      let gC = col.g * (0.9 + mid * 0.2);
      let bC = col.b * (0.9 + mid * 0.2);
      rC = rC + (0.36 - rC) * rust;
      gC = gC + (0.16 - gC) * rust;
      bC = bC + (0.09 - bC) * rust;

      const o = i * 4;
      aData[o] = clampByte(rC * 255);
      aData[o + 1] = clampByte(gC * 255);
      aData[o + 2] = clampByte(bC * 255);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.22, Math.min(0.96, (0.46 + rust * 0.42) * (1 - drip * 0.4)));
      mField[i] = Math.max(0.1, 0.7 + collar * 0.25 - rust * 0.55);
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.45), false, anisotropy),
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
 * Smooth wet exterior asphalt road with gentle rain sheen & clean tar cracks — zero gravel snow!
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
      const mid = tileFbm(u, v, 14, 2, 9973, 0.45);
      const wet = smoothstep(0.48, 0.70, macro);
      const crackN = Math.abs(tileFbm(u, v, 5, 3, 9991) - 0.5);
      const crack = (1 - smoothstep(0.003, 0.014, crackN)) * 0.65;

      hField[i] = Math.max(0, Math.min(1, 0.52 + (mid - 0.5) * 0.14 - crack * 0.28));
      const vTone = (0.12 + mid * 0.06) * (1 - wet * 0.36) * (1 - crack * 0.55);
      const o = i * 4;
      aData[o] = clampByte(vTone * 255 * 0.92);
      aData[o + 1] = clampByte(vTone * 255 * 0.99);
      aData[o + 2] = clampByte(vTone * 255 * 1.06);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.18, (0.76 + mid * 0.12) * (1 - wet * 0.65));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.45), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}
