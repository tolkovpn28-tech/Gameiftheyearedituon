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

export interface ImagePbrBakeOptions {
  /** Sobel tangent-space normal intensity (higher = sharper cracks/pits/rivets). */
  normalStrength: number;
  /** Roughness range mapped from image luminance [minRough, maxRough]. */
  roughMin: number;
  roughMax: number;
  /** Invert luminance for roughness (true when darker crevices are rougher & bright worn metal/paint edges are smoother). */
  invertRoughness?: boolean;
  /** Optional metalness bake options (for rusted steel / diamond plate). */
  metalMode?: 'steel' | 'diamond';
  /** Maximum canvas dimension for baked data maps (defaults to 1024 on high-res photos). */
  mapSize?: number;
  /** Color tint / brightness multiplier baked into albedo (default 1.0). */
  albedoGain?: number;
  /** Subtle local-contrast unsharp clarity boost baked into albedo (0..0.5, default 0.2). */
  sharpenStrength?: number;
}

/**
 * Loads a bundled photorealistic JPG texture and bakes matching full-contrast
 * albedo + Sobel tangent-space normalMap + roughnessMap (+ optional metalnessMap)
 * directly onto the existing THREE.CanvasTexture instances so repeat/wrap/anisotropy
 * and shader bindings stay 100% intact with zero flicker or 404s.
 */
const pbrBakeQueue: Array<() => void> = [];
let pbrBakeScheduled = false;

function schedulePbrBake(job: () => void): void {
  pbrBakeQueue.push(job);
  if (pbrBakeScheduled) return;
  pbrBakeScheduled = true;
  const pump = () => {
    const next = pbrBakeQueue.shift();
    if (next) next();
    if (pbrBakeQueue.length > 0) {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => window.setTimeout(pump, 0));
      } else {
        window.setTimeout(pump, 16);
      }
    } else {
      pbrBakeScheduled = false;
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => window.setTimeout(pump, 0));
  } else {
    window.setTimeout(pump, 16);
  }
}

export function applyImageToPbrSet(
  set: PBRTextureSet,
  url: string,
  opts: ImagePbrBakeOptions,
): void {
  const img = new Image();
  img.decoding = 'async';
  img.crossOrigin = 'anonymous';
  img.onload = () => schedulePbrBake(() => {
    // Cap albedo to requested mapSize (512 mobile / 1024 desktop) for fast upload & low VRAM
    const maxAlbedo = opts.mapSize ? Math.max(256, Math.min(1024, opts.mapSize)) : 512;
    const targetW = Math.min(maxAlbedo, Math.max(256, img.naturalWidth || maxAlbedo));
    const targetH = Math.min(maxAlbedo, Math.max(256, img.naturalHeight || maxAlbedo));
    let albedoCanvas = set.map.image as HTMLCanvasElement;
    if (albedoCanvas.width !== targetW || albedoCanvas.height !== targetH) {
      const hi = document.createElement('canvas');
      hi.width = targetW;
      hi.height = targetH;
      albedoCanvas = hi;
      set.map.image = hi;
    }
    const aCtx = albedoCanvas.getContext('2d');
    if (aCtx) {
      aCtx.drawImage(img, 0, 0, targetW, targetH);
      const gain = opts.albedoGain ?? 1.0;
      const sharpen = opts.sharpenStrength ?? 0.2;
      if (Math.abs(gain - 1.0) > 0.01 || sharpen > 0.01) {
        const imgData = aCtx.getImageData(0, 0, targetW, targetH);
        const d = imgData.data;
        const orig = sharpen > 0.01 ? new Uint8ClampedArray(d) : null;
        const row = targetW * 4;
        const stripRows = targetH > 512 ? 256 : targetH;
        const processRows = (yStart: number) => {
          const yEnd = Math.min(targetH, yStart + stripRows);
          if (orig && sharpen > 0.01) {
            for (let y = yStart; y < yEnd; y++) {
              const ym = ((y - 1 + targetH) % targetH) * row;
              const yc = y * row;
              const yp = ((y + 1) % targetH) * row;
              for (let x = 0; x < targetW; x++) {
                const xm = ((x - 1 + targetW) % targetW) * 4;
                const xc = x * 4;
                const xp = ((x + 1) % targetW) * 4;
                const o = yc + xc;
                for (let ch = 0; ch < 3; ch++) {
                  const blur =
                    (orig[ym + xc + ch] + orig[yp + xc + ch] + orig[yc + xm + ch] + orig[yc + xp + ch]) * 0.25;
                  d[o + ch] = clampByte((orig[o + ch] + (orig[o + ch] - blur) * sharpen) * gain);
                }
              }
            }
          } else {
            for (let i = yStart * row; i < yEnd * row; i += 4) {
              d[i] = clampByte(d[i] * gain);
              d[i + 1] = clampByte(d[i + 1] * gain);
              d[i + 2] = clampByte(d[i + 2] * gain);
            }
          }
          if (yEnd < targetH) {
            schedulePbrBake(() => processRows(yEnd));
          } else {
            aCtx.putImageData(imgData, 0, 0);
            set.map.needsUpdate = true;
          }
        };
        processRows(0);
      } else {
        set.map.needsUpdate = true;
      }
    }

    // 2. Cap Sobel normal/roughness/metalness bake at 512px (4x faster CPU bake & 4x less VRAM, visually identical in horror lighting)
    const dataSize = Math.min(512, opts.mapSize ? Math.max(256, opts.mapSize) : 512);
    const [workC, workCtx] = makeCanvas(dataSize);
    workCtx.drawImage(img, 0, 0, dataSize, dataSize);
    const src = workCtx.getImageData(0, 0, dataSize, dataSize).data;

    const total = dataSize * dataSize;
    const hField = new Float32Array(total);
    const rField = new Float32Array(total);
    const mField = set.metalnessMap && opts.metalMode ? new Float32Array(total) : null;

    // Compute luminance stats for strong dynamic range in normal/roughness maps
    let minL = 1;
    let maxL = 0;
    for (let i = 0; i < total; i++) {
      const o = i * 4;
      const lum = (src[o] * 0.299 + src[o + 1] * 0.587 + src[o + 2] * 0.114) / 255;
      hField[i] = lum;
      if (lum < minL) minL = lum;
      if (lum > maxL) maxL = lum;
    }
    const span = Math.max(0.18, maxL - minL);

    for (let i = 0; i < total; i++) {
      const o = i * 4;
      const r = src[o] / 255;
      const g = src[o + 1] / 255;
      const b = src[o + 2] / 255;
      const lumNorm = Math.max(0, Math.min(1, (hField[i] - minL) / span));
      hField[i] = lumNorm;

      // Roughness contrast derived from real surface cavities / rust vs worn edges
      const rNorm = opts.invertRoughness ? 1 - lumNorm : lumNorm;
      let rough = opts.roughMin + rNorm * (opts.roughMax - opts.roughMin);

      if (mField && opts.metalMode) {
        // Detect orange/brown rust (high red relative to blue) -> non-metallic & rough!
        const rustness = smoothstep(0.08, 0.28, r - b) * smoothstep(0.03, 0.16, r - g * 0.85);
        if (opts.metalMode === 'diamond') {
          const lugBright = smoothstep(0.32, 0.72, lumNorm);
          mField[i] = Math.max(0.12, (0.72 + lugBright * 0.28) * (1 - rustness * 0.85));
          rough = Math.max(0.18, Math.min(0.96, rough * (1 - lugBright * 0.35) + rustness * 0.42));
        } else {
          mField[i] = Math.max(0.10, (0.86 - (1 - lumNorm) * 0.18) * (1 - rustness * 0.88));
          rough = Math.max(0.22, Math.min(0.98, rough + rustness * 0.46));
        }
      }
      rField[i] = Math.max(0.14, Math.min(0.99, rough));
    }

    // 3. Gently smooth single-pixel JPEG noise before Sobel normal baking (crisp relief, zero shimmer!)
    const smoothH = new Float32Array(total);
    const mask = dataSize - 1;
    for (let y = 0; y < dataSize; y++) {
      const ym = ((y - 1) & mask) * dataSize;
      const yc = y * dataSize;
      const yp = ((y + 1) & mask) * dataSize;
      for (let x = 0; x < dataSize; x++) {
        const xm = (x - 1) & mask;
        const xp = (x + 1) & mask;
        smoothH[yc + x] =
          (hField[ym + xm] + hField[ym + x] * 2 + hField[ym + xp] +
           hField[yc + xm] * 2 + hField[yc + x] * 4 + hField[yc + xp] * 2 +
           hField[yp + xm] + hField[yp + x] * 2 + hField[yp + xp]) / 16;
      }
    }
    let normalCanvas = set.normalMap.image as HTMLCanvasElement;
    if (normalCanvas.width !== dataSize || normalCanvas.height !== dataSize) {
      normalCanvas = heightFieldToNormalCanvas(smoothH, dataSize, opts.normalStrength);
      set.normalMap.image = normalCanvas;
    } else {
      const nCtx = normalCanvas.getContext('2d');
      if (nCtx) {
        const bakedNormal = heightFieldToNormalCanvas(smoothH, dataSize, opts.normalStrength);
        nCtx.drawImage(bakedNormal, 0, 0, dataSize, dataSize);
      }
    }
    set.normalMap.needsUpdate = true;

    // 4. Bake roughness map at full dataSize resolution
    let roughCanvas = set.roughnessMap.image as HTMLCanvasElement;
    const bakedRough = writeGrayFieldToCanvas(rField, dataSize);
    if (roughCanvas.width !== dataSize || roughCanvas.height !== dataSize) {
      set.roughnessMap.image = bakedRough;
    } else {
      const rCtx = roughCanvas.getContext('2d');
      if (rCtx) rCtx.drawImage(bakedRough, 0, 0, dataSize, dataSize);
    }
    set.roughnessMap.needsUpdate = true;

    // 5. Bake metalness map at full dataSize resolution if present
    if (set.metalnessMap && mField) {
      let metalCanvas = set.metalnessMap.image as HTMLCanvasElement;
      const bakedMetal = writeGrayFieldToCanvas(mField, dataSize);
      if (metalCanvas.width !== dataSize || metalCanvas.height !== dataSize) {
        set.metalnessMap.image = bakedMetal;
      } else {
        const mCtx = metalCanvas.getContext('2d');
        if (mCtx) mCtx.drawImage(bakedMetal, 0, 0, dataSize, dataSize);
      }
      set.metalnessMap.needsUpdate = true;
    }

    // Release transient scratch canvas backing store immediately after baking
    workC.width = 0;
    workC.height = 0;
  });
  img.src = url;
}

/**
 * Gritty industrial concrete floor slabs (instant procedural fallback before photo texture decode).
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
      const slabBias = ((sx * 7 + sy * 13) % 5 - 2) * 0.028;

      const macro = tileFbm(u, v, 4, 4, 1301, 0.54);
      const mid = tileFbm(u, v, 16, 3, 1399, 0.56);
      const grit = hashTile(x, y, size, 1777) - 0.5;

      // Clean beveled expansion joints at 0 and 0.5
      const jx = Math.min(x % (size >> 1), (size >> 1) - (x % (size >> 1)));
      const jy = Math.min(y % (size >> 1), (size >> 1) - (y % (size >> 1)));
      const jDist = Math.min(jx, jy) + (mid - 0.5) * 2.2;
      const joint = 1 - smoothstep(0.0, 4.5, jDist);
      const lip = smoothstep(3.5, 5.8, jDist) * (1 - smoothstep(5.8, 9.0, jDist));

      const crackN = Math.abs(tileFbm(u, v, 5, 4, 1523, 0.54) - 0.5);
      const crack = (1 - smoothstep(0.002, 0.015, crackN)) * 0.72;
      const stain = smoothstep(0.54, 0.78, tileFbm(u + 0.17, v + 0.31, 3, 2, 1607));

      let h = 0.55 + (macro - 0.5) * 0.22 + (mid - 0.5) * 0.18 + grit * 0.08;
      h -= joint * 0.52;
      h += lip * 0.09;
      h -= crack * 0.34;
      hField[i] = Math.max(0, Math.min(1, h));

      let base = 0.28 + slabBias + (macro - 0.5) * 0.12 + (mid - 0.5) * 0.08 + grit * 0.04;
      base -= joint * 0.18;
      base += lip * 0.04;
      base -= crack * 0.12;
      base *= 1 - stain * 0.26;
      const rC = clampByte(base * 255 * 0.96);
      const gC = clampByte(base * 255 * 0.99);
      const bC = clampByte(base * 255 * 1.01);

      const o = i * 4;
      aData[o] = rC;
      aData[o + 1] = gC;
      aData[o + 2] = bC;
      aData[o + 3] = 255;

      const dryR = 0.8 + mid * 0.14 + joint * 0.12;
      rField[i] = Math.max(0.24, Math.min(0.98, dryR * (1 - stain * 0.54)));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const roughC = writeGrayFieldToCanvas(rField, size);
  const normalC = heightFieldToNormalCanvas(hField, size, 3.1);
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
  jacketNormal: THREE.CanvasTexture;
  jacketRough: THREE.CanvasTexture;
  skinMap: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  skinRough: THREE.CanvasTexture;
  fleshMap: THREE.CanvasTexture;
  fleshNormal: THREE.CanvasTexture;
  fleshRough: THREE.CanvasTexture;
  eyeMap: THREE.CanvasTexture;
  helmetMap: THREE.CanvasTexture;
  helmetNormal: THREE.CanvasTexture;
} {
  const rng = mulberry32(7713);

  // --- 1. QUILTED CANVAS WORK JACKET (512x512 weave + oil stains + stitching + Sobel normal/rough) ---
  const jSize = 512;
  const [jc, jCtx] = makeCanvas(jSize);
  const [jb, jbCtx] = makeCanvas(jSize);
  const jH = new Float32Array(jSize * jSize);
  const jR = new Float32Array(jSize * jSize);

  jCtx.fillStyle = '#383331';
  jCtx.fillRect(0, 0, jSize, jSize);
  jbCtx.fillStyle = '#808080';
  jbCtx.fillRect(0, 0, jSize, jSize);

  // Cross-hatched heavy Soviet canvas weave & vertical quilted ribs
  for (let y = 0; y < jSize; y += 3) {
    jCtx.fillStyle = y % 6 === 0 ? 'rgba(255,250,240,0.065)' : 'rgba(0,0,0,0.16)';
    jCtx.fillRect(0, y, jSize, 1.5);
    jbCtx.fillStyle = y % 6 === 0 ? '#a8a8a8' : '#585858';
    jbCtx.fillRect(0, y, jSize, 1.5);
  }
  for (let x = 0; x < jSize; x += 4) {
    jCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.11)';
    jCtx.fillRect(x, 0, 1.5, jSize);
  }
  // Quilted horizontal stitch channels
  for (let q = 32; q < jSize; q += 64) {
    jCtx.strokeStyle = 'rgba(18, 15, 13, 0.55)';
    jCtx.lineWidth = 4;
    jCtx.beginPath(); jCtx.moveTo(0, q); jCtx.lineTo(jSize, q); jCtx.stroke();
    jCtx.strokeStyle = 'rgba(170, 155, 136, 0.36)';
    jCtx.setLineDash([7, 6]);
    jCtx.lineWidth = 1.6;
    jCtx.beginPath(); jCtx.moveTo(0, q + 3); jCtx.lineTo(jSize, q + 3); jCtx.stroke();
    jCtx.setLineDash([]);
  }
  // Grease, soot, dried rust & grime splatters
  for (let i = 0; i < 220; i++) {
    const gx = rng() * jSize;
    const gy = rng() * jSize;
    const gr = 6 + rng() * 32;
    const g = jCtx.createRadialGradient(gx, gy, 1, gx, gy, gr);
    const tone = rng() > 0.72 ? 'rgba(68, 28, 18,' : 'rgba(14, 12, 11,';
    g.addColorStop(0, `${tone}${0.22 + rng() * 0.34})`);
    g.addColorStop(1, `${tone}0)`);
    jCtx.fillStyle = g;
    jCtx.beginPath(); jCtx.arc(gx, gy, gr, 0, Math.PI * 2); jCtx.fill();
  }
  // Double-stitched seam border
  jCtx.strokeStyle = 'rgba(160, 134, 108, 0.48)';
  jCtx.setLineDash([9, 6]);
  jCtx.lineWidth = 3;
  jCtx.strokeRect(18, 18, jSize - 36, jSize - 36);
  jCtx.setLineDash([]);

  for (let y = 0; y < jSize; y++) {
    const v = y / jSize;
    const quiltWave = Math.abs(Math.sin((y / 64) * Math.PI));
    for (let x = 0; x < jSize; x++) {
      const u = x / jSize;
      const idx = y * jSize + x;
      const weave = (Math.sin(x * 1.15) * Math.cos(y * 1.15)) * 0.04;
      const grime = tileFbm(u, v, 6, 3, 7723);
      jH[idx] = Math.max(0, Math.min(1, 0.36 + quiltWave * 0.38 + weave + (grime - 0.5) * 0.14));
      jR[idx] = Math.max(0.46, Math.min(0.98, 0.88 - smoothstep(0.58, 0.8, grime) * 0.32));
    }
  }

  // --- 2. SCARRED MOTTLED HUMAN SKIN (512x512 pores, veins, stubble shadow, grime & Sobel normal) ---
  const sSize = 512;
  const [sc, sCtx] = makeCanvas(sSize);
  const sH = new Float32Array(sSize * sSize);
  const sR = new Float32Array(sSize * sSize);
  sCtx.fillStyle = '#b49788';
  sCtx.fillRect(0, 0, sSize, sSize);

  // Mottled gaunt pallor, bruised cool tones, flushed raw patches
  for (let i = 0; i < 420; i++) {
    const sx = rng() * sSize;
    const sy = rng() * sSize;
    const sr = 5 + rng() * 26;
    const pick = rng();
    sCtx.fillStyle =
      pick < 0.35
        ? 'rgba(84, 52, 52, 0.16)'
        : pick < 0.65
          ? 'rgba(72, 64, 58, 0.18)'
          : pick < 0.88
            ? 'rgba(218, 196, 180, 0.14)'
            : 'rgba(116, 34, 28, 0.14)';
    sCtx.beginPath(); sCtx.arc(sx, sy, sr, 0, Math.PI * 2); sCtx.fill();
  }
  // Fine pore stipple & heavy unshaven stubble speckles
  for (let i = 0; i < 2400; i++) {
    const px = rng() * sSize;
    const py = rng() * sSize;
    sCtx.fillStyle = rng() > 0.42 ? 'rgba(28, 22, 20, 0.28)' : 'rgba(230, 210, 198, 0.12)';
    sCtx.fillRect(px, py, 1.5, 1.5);
  }
  // Dark branching capillary veins & weathered facial creases
  for (let i = 0; i < 34; i++) {
    sCtx.strokeStyle = i % 3 === 0 ? 'rgba(102, 32, 32, 0.36)' : 'rgba(58, 42, 48, 0.34)';
    sCtx.lineWidth = 0.8 + rng() * 1.4;
    let x = rng() * sSize; let y = rng() * sSize;
    sCtx.beginPath(); sCtx.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rng() - 0.5) * 44; y += (rng() - 0.5) * 44; sCtx.lineTo(x, y); }
    sCtx.stroke();
  }
  // Grease & coal soot smears
  for (let i = 0; i < 42; i++) {
    const gx = rng() * sSize; const gy = rng() * sSize;
    const g = sCtx.createRadialGradient(gx, gy, 1, gx, gy, 14 + rng() * 26);
    g.addColorStop(0, 'rgba(28, 20, 16, 0.28)');
    g.addColorStop(1, 'rgba(28, 20, 16, 0)');
    sCtx.fillStyle = g;
    sCtx.beginPath(); sCtx.arc(gx, gy, 40, 0, Math.PI * 2); sCtx.fill();
  }

  for (let y = 0; y < sSize; y++) {
    const v = y / sSize;
    for (let x = 0; x < sSize; x++) {
      const u = x / sSize;
      const idx = y * sSize + x;
      const macro = tileFbm(u, v, 8, 3, 7741);
      const pores = tileFbm(u * 2, v * 2, 24, 2, 7753);
      const wrinkle = Math.abs(Math.sin(v * Math.PI * 16 + macro * 2.4)) * 0.08;
      sH[idx] = Math.max(0, Math.min(1, 0.45 + (macro - 0.5) * 0.26 + (pores - 0.5) * 0.22 + wrinkle));
      sR[idx] = Math.max(0.32, Math.min(0.88, 0.62 + (pores - 0.5) * 0.26 - smoothstep(0.62, 0.85, macro) * 0.22));
    }
  }

  // --- 3. WET GLISTENING BIO-INDUSTRIAL FLESH (512x512 striated muscle + glowing magma fissures) ---
  const fSize = 512;
  const [fc, fCtx] = makeCanvas(fSize);
  const fH = new Float32Array(fSize * fSize);
  const fR = new Float32Array(fSize * fSize);
  fCtx.fillStyle = '#290d0e';
  fCtx.fillRect(0, 0, fSize, fSize);
  for (let i = 0; i < 320; i++) {
    const fx = rng() * fSize; const fy = rng() * fSize;
    const fr = 6 + rng() * 34;
    fCtx.fillStyle = rng() > 0.42 ? 'rgba(92, 22, 18, 0.48)' : 'rgba(10, 4, 5, 0.56)';
    fCtx.beginPath(); fCtx.arc(fx, fy, fr, 0, Math.PI * 2); fCtx.fill();
  }
  // Striated muscle fibers
  for (let y = 0; y < fSize; y += 5) {
    fCtx.strokeStyle = y % 10 === 0 ? 'rgba(130, 34, 24, 0.25)' : 'rgba(12, 3, 3, 0.35)';
    fCtx.lineWidth = 2;
    fCtx.beginPath();
    for (let x = 0; x <= fSize; x += 32) {
      const yy = y + Math.sin(x * 0.04 + y * 0.1) * 4;
      if (x === 0) fCtx.moveTo(x, yy);
      else fCtx.lineTo(x, yy);
    }
    fCtx.stroke();
  }
  // Glowing arterial fissures
  for (let i = 0; i < 34; i++) {
    let x = rng() * fSize; let y = rng() * fSize;
    fCtx.strokeStyle = 'rgba(255, 78, 22, 0.85)';
    fCtx.lineWidth = 2.6 + rng() * 1.4;
    fCtx.beginPath(); fCtx.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rng() - 0.5) * 48; y += (rng() - 0.5) * 48; fCtx.lineTo(x, y); }
    fCtx.stroke();
    fCtx.strokeStyle = 'rgba(255, 198, 92, 0.55)';
    fCtx.lineWidth = 0.9;
    fCtx.stroke();
  }
  for (let y = 0; y < fSize; y++) {
    const v = y / fSize;
    for (let x = 0; x < fSize; x++) {
      const u = x / fSize;
      const idx = y * fSize + x;
      const fiber = Math.sin(v * Math.PI * 28 + tileFbm(u, v, 5, 2, 7789) * 3.0) * 0.18;
      const lump = tileFbm(u, v, 9, 3, 7793);
      fH[idx] = Math.max(0, Math.min(1, 0.5 + fiber + (lump - 0.5) * 0.34));
      fR[idx] = Math.max(0.18, Math.min(0.68, 0.32 + (1 - lump) * 0.24));
    }
  }

  // --- 4. REALISTIC BLOODSHOT EYE TEXTURE (512x512 sclera veins + amber-brown iris + dark limbal ring) ---
  const [ec, eCtx] = makeCanvas(512);
  eCtx.scale(2, 2);
  // Warm bloodshot sclera base
  eCtx.fillStyle = '#ddd0c0';
  eCtx.fillRect(0, 0, 256, 256);
  // Darkened corner shadowing
  const scleraShade = eCtx.createRadialGradient(128, 128, 30, 128, 128, 140);
  scleraShade.addColorStop(0, 'rgba(255,244,232,0)');
  scleraShade.addColorStop(0.7, 'rgba(135,54,42,0.28)');
  scleraShade.addColorStop(1, 'rgba(54,10,8,0.78)');
  eCtx.fillStyle = scleraShade;
  eCtx.fillRect(0, 0, 256, 256);
  // Fine red blood vessels radiating inward from outer edges
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + rng() * 0.16;
    eCtx.strokeStyle = `rgba(176, 26, 22, ${0.42 + rng() * 0.38})`;
    eCtx.lineWidth = 0.7 + rng() * 1.25;
    eCtx.beginPath();
    eCtx.moveTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
    eCtx.quadraticCurveTo(
      128 + Math.cos(a + (rng() - 0.5) * 0.25) * 86,
      128 + Math.sin(a + (rng() - 0.5) * 0.25) * 86,
      128 + Math.cos(a + (rng() - 0.5) * 0.18) * (46 + rng() * 16),
      128 + Math.sin(a + (rng() - 0.5) * 0.18) * (46 + rng() * 16),
    );
    eCtx.stroke();
  }
  // Dark outer limbal ring
  const irisR = 46;
  const irisGrad = eCtx.createRadialGradient(128, 128, 6, 128, 128, irisR);
  irisGrad.addColorStop(0, '#090302');
  irisGrad.addColorStop(0.28, '#1a0704');
  irisGrad.addColorStop(0.56, '#b84214');
  irisGrad.addColorStop(0.84, '#6e220c');
  irisGrad.addColorStop(1, '#120806');
  eCtx.fillStyle = irisGrad;
  eCtx.beginPath(); eCtx.arc(128, 128, irisR, 0, Math.PI * 2); eCtx.fill();
  // Radial iris striations
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    eCtx.strokeStyle = i % 2 === 0 ? 'rgba(255, 162, 74, 0.34)' : 'rgba(28, 8, 4, 0.48)';
    eCtx.lineWidth = 0.9;
    eCtx.beginPath();
    eCtx.moveTo(128 + Math.cos(a) * 16, 128 + Math.sin(a) * 16);
    eCtx.lineTo(128 + Math.cos(a) * 41, 128 + Math.sin(a) * 41);
    eCtx.stroke();
  }
  // Tiny pinprick maniacal pupil + crisp specular cornea dot
  eCtx.fillStyle = '#040202';
  eCtx.beginPath(); eCtx.arc(128, 128, 14, 0, Math.PI * 2); eCtx.fill();
  eCtx.fillStyle = 'rgba(255, 248, 232, 0.92)';
  eCtx.beginPath(); eCtx.arc(116, 114, 6.5, 0, Math.PI * 2); eCtx.fill();
  eCtx.fillStyle = 'rgba(255, 224, 180, 0.5)';
  eCtx.beginPath(); eCtx.arc(140, 140, 3.2, 0, Math.PI * 2); eCtx.fill();

  // --- 5. CHIPPED YELLOW SOVIET HARD HAT (512x512 with scuffs, cracks, oil & №13 stencil) ---
  const hSize = 512;
  const [hc, hCtx] = makeCanvas(hSize);
  const hH = new Float32Array(hSize * hSize);
  hCtx.save();
  hCtx.scale(2, 2);
  hCtx.fillStyle = '#b4871e';
  hCtx.fillRect(0, 0, 256, 256);
  // Dirty soot & grease band
  for (let i = 0; i < 320; i++) {
    const hx = rng() * 256; const hy = rng() * 256;
    hCtx.fillStyle = rng() > 0.35 ? 'rgba(28, 22, 16, 0.24)' : 'rgba(225, 196, 110, 0.16)';
    hCtx.fillRect(hx, hy, 3 + rng() * 14, 1.5 + rng() * 8);
  }
  // Scratched white/gray primer chips
  for (let i = 0; i < 110; i++) {
    hCtx.strokeStyle = rng() > 0.3 ? 'rgba(54, 48, 42, 0.65)' : 'rgba(218, 204, 172, 0.32)';
    hCtx.lineWidth = 0.8 + rng() * 1.2;
    const x = rng() * 256; const y = rng() * 256;
    hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x + (rng() - 0.5) * 28, y + (rng() - 0.5) * 16); hCtx.stroke();
  }
  // Red industrial stripe & crack
  hCtx.fillStyle = 'rgba(138, 26, 18, 0.78)';
  hCtx.fillRect(0, 116, 256, 18);
  hCtx.fillStyle = 'rgba(24, 20, 18, 0.88)';
  hCtx.font = 'bold 28px monospace';
  hCtx.textAlign = 'center';
  hCtx.fillText('13', 128, 102);
  hCtx.strokeStyle = 'rgba(15, 10, 8, 0.92)';
  hCtx.lineWidth = 2.4;
  hCtx.beginPath();
  hCtx.moveTo(76, 12); hCtx.lineTo(92, 54); hCtx.lineTo(84, 96); hCtx.lineTo(106, 132);
  hCtx.stroke();
  hCtx.restore();
  for (let y = 0; y < hSize; y++) {
    const v = y / hSize;
    for (let x = 0; x < hSize; x++) {
      const u = x / hSize;
      const idx = y * hSize + x;
      const scuff = tileFbm(u, v, 14, 2, 7811);
      hH[idx] = Math.max(0, Math.min(1, 0.58 + (scuff - 0.5) * 0.28));
    }
  }

  return {
    jacketMap: finalizeTexture(jc, true, anisotropy),
    jacketBump: finalizeTexture(jb, false, anisotropy),
    jacketNormal: finalizeTexture(heightFieldToNormalCanvas(jH, jSize, 2.2), false, anisotropy),
    jacketRough: finalizeTexture(writeGrayFieldToCanvas(jR, jSize), false, anisotropy),
    skinMap: finalizeTexture(sc, true, anisotropy),
    skinNormal: finalizeTexture(heightFieldToNormalCanvas(sH, sSize, 2.0), false, anisotropy),
    skinRough: finalizeTexture(writeGrayFieldToCanvas(sR, sSize), false, anisotropy),
    fleshMap: finalizeTexture(fc, true, anisotropy),
    fleshNormal: finalizeTexture(heightFieldToNormalCanvas(fH, fSize, 2.8), false, anisotropy),
    fleshRough: finalizeTexture(writeGrayFieldToCanvas(fR, fSize), false, anisotropy),
    eyeMap: finalizeTexture(ec, true, anisotropy),
    helmetMap: finalizeTexture(hc, true, anisotropy),
    helmetNormal: finalizeTexture(heightFieldToNormalCanvas(hH, hSize, 1.8), false, anisotropy),
  };
}

export function createHazardStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.scale(2, 2);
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
  for (let i = 0; i < 820; i++) {
    ctx.fillStyle = `rgba(22,18,14,${0.18 + rng() * 0.42})`;
    ctx.fillRect(rng() * 256, rng() * 256, 1.5 + rng() * 9, 0.8 + rng() * 3.2);
  }
  return finalizeTexture(c, true, anisotropy);
}

export function createLockerFrontTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.scale(2, 2);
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
  ctx.strokeStyle = '#4a3818';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(92, 100, 72, 22);
  ctx.fillStyle = '#141618';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Ш-13', 128, 116);
  ctx.fillStyle = '#181e20';
  ctx.fillRect(202, 128, 16, 36);
  ctx.fillStyle = '#737d82';
  ctx.fillRect(206, 134, 8, 24);
  const rng = mulberry32(319);
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = `rgba(104, 48, 22, ${0.14 + rng() * 0.34})`;
    ctx.fillRect(rng() * 256, 176 + rng() * 80, 2 + rng() * 12, 1.5 + rng() * 6);
  }
  // Fine brushed scratches on locker steel
  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle = 'rgba(180, 198, 206, 0.14)';
    ctx.lineWidth = 0.7;
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 34, y + (rng() - 0.5) * 10);
    ctx.stroke();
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
  // Subtle horizontal reinforced seam + rivets (text is rendered once on a dedicated enamel sign!)
  ctx.fillStyle = 'rgba(18, 22, 24, 0.55)';
  ctx.fillRect(0, 488, 1024, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fillRect(0, 512, 1024, 4);
  for (let rx = 28; rx < 1024; rx += 64) {
    ctx.fillStyle = 'rgba(12, 14, 16, 0.65)';
    ctx.beginPath();
    ctx.arc(rx, 500, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, true, anisotropy);
}

/** High-detail painted Soviet industrial steel door texture set (panel seams, rivets, wear, kick plate, stencil). */
export function createCompartmentDoorTextures(anisotropy: number): PBRTextureSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size);
  const [nc, nctx] = makeCanvas(size);
  const [rc, rctx] = makeCanvas(size);
  const rng = mulberry32(7717);

  // Base painted Soviet blue-grey/olive industrial steel
  const bg = actx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#495651');
  bg.addColorStop(0.5, '#3e4a46');
  bg.addColorStop(1, '#313b38');
  actx.fillStyle = bg;
  actx.fillRect(0, 0, size, size);

  // Neutral normal base & medium-matte painted steel roughness
  nctx.fillStyle = 'rgb(128,128,255)';
  nctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(148,148,148)';
  rctx.fillRect(0, 0, size, size);

  // Subtle vertical brushed sheet-metal variation
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const w = 1 + rng() * 4;
    const dark = rng() > 0.5;
    actx.fillStyle = dark ? `rgba(12,16,15,${0.03 + rng() * 0.06})` : `rgba(210,224,218,${0.02 + rng() * 0.04})`;
    actx.fillRect(x, 0, w, size);
    rctx.fillStyle = dark ? 'rgba(185,185,185,0.22)' : 'rgba(115,115,115,0.18)';
    rctx.fillRect(x, 0, w, size);
  }

  // Heavy stamped steel perimeter frame & recessed upper/lower panels
  const drawPanel = (x: number, y: number, w: number, h: number) => {
    actx.fillStyle = 'rgba(0,0,0,0.24)';
    actx.fillRect(x, y, w, h);
    actx.strokeStyle = 'rgba(20,25,24,0.85)';
    actx.lineWidth = 5;
    actx.strokeRect(x, y, w, h);
    actx.strokeStyle = 'rgba(195,210,204,0.2)';
    actx.lineWidth = 2;
    actx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    // Beveled normal edges
    nctx.strokeStyle = 'rgb(96,128,255)';
    nctx.lineWidth = 6;
    nctx.strokeRect(x, y, w, h);
    nctx.strokeStyle = 'rgb(160,128,255)';
    nctx.lineWidth = 2;
    nctx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    // Smooth inner recess edge wear
    rctx.strokeStyle = 'rgb(88,88,88)';
    rctx.lineWidth = 4;
    rctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  };
  drawPanel(28, 30, size - 56, 200);
  drawPanel(28, 256, size - 56, 152);

  // Dark bolted steel kick-plate along the bottom (above hazard trim)
  actx.fillStyle = '#262b2c';
  actx.fillRect(0, 422, size, 90);
  actx.strokeStyle = 'rgba(210,218,214,0.16)';
  actx.lineWidth = 2;
  actx.beginPath();
  actx.moveTo(0, 422);
  actx.lineTo(size, 422);
  actx.stroke();
  rctx.fillStyle = 'rgb(112,112,112)';
  rctx.fillRect(0, 422, size, 90);

  // Rivets running along frame border & horizontal stiffening seams
  const rivet = (rx: number, ry: number) => {
    actx.fillStyle = 'rgba(18,22,22,0.85)';
    actx.beginPath();
    actx.arc(rx, ry, 4.2, 0, Math.PI * 2);
    actx.fill();
    actx.fillStyle = 'rgba(210,220,214,0.38)';
    actx.beginPath();
    actx.arc(rx - 1.2, ry - 1.2, 1.8, 0, Math.PI * 2);
    actx.fill();
    nctx.fillStyle = 'rgb(172,172,255)';
    nctx.beginPath();
    nctx.arc(rx, ry, 4, 0, Math.PI * 2);
    nctx.fill();
  };
  for (let x = 20; x <= size - 20; x += 48) {
    rivet(x, 16);
    rivet(x, 242);
    rivet(x, 434);
    rivet(x, 496);
  }
  for (let y = 64; y <= 400; y += 56) {
    rivet(16, y);
    rivet(size - 16, y);
  }

  // Painted industrial wear, oil streaks & localized corner rust (restrained, crisp — NOT flat mud!)
  for (let i = 0; i < 62; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const h = 18 + rng() * 68;
    const w = 2 + rng() * 5;
    const g = actx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(72,38,18,0.38)');
    g.addColorStop(1, 'rgba(72,38,18,0)');
    actx.fillStyle = g;
    actx.fillRect(x, y, w, h);
    rctx.fillStyle = 'rgba(220,220,220,0.45)';
    rctx.fillRect(x, y, w, h * 0.7);
  }
  for (let i = 0; i < 110; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const lw = 6 + rng() * 34;
    const lh = 2 + rng() * 7;
    const rust = rng() > 0.45;
    actx.fillStyle = rust ? `rgba(104,52,24,${0.25 + rng() * 0.3})` : `rgba(26,30,30,${0.22 + rng() * 0.25})`;
    actx.fillRect(x, y, lw, lh);
    if (rust) {
      rctx.fillStyle = 'rgba(232,232,232,0.6)';
      rctx.fillRect(x, y, lw, lh);
    }
  }
  // Scratches around push-bar handle height
  for (let i = 0; i < 48; i++) {
    const sx = 80 + rng() * (size - 160);
    const sy = 250 + rng() * 115;
    actx.strokeStyle = 'rgba(182,190,186,0.28)';
    actx.lineWidth = 1.2;
    actx.beginPath();
    actx.moveTo(sx, sy);
    actx.lineTo(sx + (rng() - 0.5) * 32, sy + (rng() - 0.5) * 14);
    actx.stroke();
  }

  // Subtle horizontal lower louver slots for authentic Soviet fire-door detail
  for (let s = 0; s < 5; s++) {
    const ly = 330 + s * 14;
    actx.fillStyle = 'rgba(10,14,14,0.72)';
    actx.fillRect(108, ly, size - 216, 6);
    actx.fillStyle = 'rgba(185,200,194,0.16)';
    actx.fillRect(108, ly + 6, size - 216, 2);
    nctx.fillStyle = 'rgb(128,88,255)';
    nctx.fillRect(108, ly, size - 216, 5);
  }

  return {
    map: finalizeTexture(ac, true, anisotropy),
    normalMap: finalizeTexture(nc, false, anisotropy),
    roughnessMap: finalizeTexture(rc, false, anisotropy),
  };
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
  const size = 256;
  const rng = mulberry32(5519);
  const [c, ctx] = makeCanvas(size * 2);
  ctx.scale(2, 2);

  // Aged yellowed Soviet technical paper base
  ctx.fillStyle = '#d4c39b';
  ctx.fillRect(0, 0, size, size);

  // Paper fiber mottling & damp coffee/oil stains around edges
  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 10 + rng() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(130, 96, 54, 0.14)' : 'rgba(68, 52, 34, 0.10)');
    g.addColorStop(1, 'rgba(100, 74, 42, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Darkened worn border vignette
  const edge = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.25, size * 0.5, size * 0.5, size * 0.72);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(54, 38, 22, 0.36)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);

  // Faint fold crease lines
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5 + 3);
  ctx.moveTo(size * 0.48, 0);
  ctx.lineTo(size * 0.51, size);
  ctx.stroke();

  // Official Soviet form header rule & faded red stamp seal
  ctx.strokeStyle = 'rgba(42, 34, 28, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 40);
  ctx.lineTo(234, 40);
  ctx.stroke();
  ctx.fillStyle = 'rgba(148, 34, 26, 0.72)';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('ЗАВОД №13 · АКТ', 24, 30);

  // Realistic uneven handwritten/typewritten scrawl lines
  ctx.strokeStyle = 'rgba(34, 28, 24, 0.72)';
  ctx.lineWidth = 2.0;
  for (let y = 58; y < 224; y += 16) {
    if (y === 122) continue;
    const len = 110 + rng() * 105;
    ctx.beginPath();
    ctx.moveTo(24, y);
    for (let x = 32; x < 24 + len; x += 12) {
      ctx.lineTo(x, y + (rng() - 0.5) * 3.8);
    }
    ctx.stroke();
  }

  // Faded circular red ink stamp in lower-right corner
  ctx.save();
  ctx.translate(186, 186);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(156, 32, 26, 0.54)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(156, 32, 26, 0.5)';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('СЕКРЕТНО', 0, 3);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createPuddleDecalTexture(): THREE.CanvasTexture {
  const size = 256;
  const rng = mulberry32(8821);
  const [c, ctx] = makeCanvas(size);
  // Solid opaque black backing guarantees alphaMap green channel is strictly 0 outside lobes
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + rng() * 0.4;
    const dist = i === 0 ? 0 : 18 + rng() * 34;
    const x = size * 0.5 + Math.cos(ang) * dist;
    const y = size * 0.5 + Math.sin(ang) * dist;
    const r = i === 0 ? 78 : 34 + rng() * 38;
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0.0, 'rgba(235, 235, 235, 1.0)');
    g.addColorStop(0.68, 'rgba(198, 198, 198, 1.0)');
    g.addColorStop(0.9, 'rgba(64, 64, 64, 1.0)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 1.0)');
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

/**
 * Chipped Soviet enameled painted metal (machine olive-green, crane yellow, valve safety red).
 * Full matched albedo + Sobel normal (orange-peel paint, chips, scratches) + roughness + metalness!
 */
export function createPaintedMetalTextures(
  anisotropy: number,
  baseHex: string,
  seed: number,
  rustLevel = 0.42,
  size = 256,
): PBRTextureSet {
  const col = new THREE.Color(baseHex);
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
      const macro = tileFbm(u, v, 4, 3, seed, 0.54);
      const mid = tileFbm(u, v, 10, 3, seed + 37, 0.52);
      const peel = tileFbm(u, v, 24, 2, seed + 91, 0.48);
      const streak = tileFbm(u * 3.5, v * 0.5, 5, 2, seed + 149);

      const chipEdge = smoothstep(0.66 - rustLevel * 0.08, 0.74 - rustLevel * 0.08, macro * 0.65 + mid * 0.35);
      const rustMask = smoothstep(0.70 - rustLevel * 0.14, 0.80 - rustLevel * 0.1, macro * 0.6 + mid * 0.4);
      const oilGrime = smoothstep(0.56, 0.86, streak) * 0.42;

      // Paint layer stands slightly proud over chipped bare steel/rust!
      let h = 0.62 + (peel - 0.5) * 0.08 + (mid - 0.5) * 0.06;
      h -= chipEdge * 0.24 + rustMask * 0.12;
      hField[i] = Math.max(0, Math.min(1, h));

      let rC = col.r * (0.86 + macro * 0.26 + (peel - 0.5) * 0.05);
      let gC = col.g * (0.86 + macro * 0.26 + (peel - 0.5) * 0.05);
      let bC = col.b * (0.86 + macro * 0.26 + (peel - 0.5) * 0.05);

      // Bare scuffed gunmetal steel where enamel chipped off
      const bare = chipEdge * (1 - rustMask);
      rC = rC + (0.38 - rC) * bare;
      gC = gC + (0.40 - gC) * bare;
      bC = bC + (0.43 - bC) * bare;

      // Matte burnt-orange iron oxide rust patches
      rC = rC + (0.36 - rC) * rustMask;
      gC = gC + (0.16 - gC) * rustMask;
      bC = bC + (0.09 - bC) * rustMask;

      // Dark oil streaks
      rC *= 1 - oilGrime * 0.58;
      gC *= 1 - oilGrime * 0.56;
      bC *= 1 - oilGrime * 0.52;

      const o = i * 4;
      aData[o] = clampByte(rC * 255);
      aData[o + 1] = clampByte(gC * 255);
      aData[o + 2] = clampByte(bC * 255);
      aData[o + 3] = 255;

      const paintRough = 0.44 + (peel - 0.5) * 0.14 - oilGrime * 0.18;
      rField[i] = Math.max(0.22, Math.min(0.96, paintRough * (1 - bare) + 0.34 * bare + rustMask * 0.44));
      mField[i] = Math.max(0.08, Math.min(0.96, 0.32 * (1 - chipEdge) + 0.88 * bare + 0.08 * rustMask));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.9), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Weathered Soviet shipping-crate / workbench timber planks with grain fibers, knots, seams & grime.
 */
export function createWoodPlankTextures(anisotropy: number, dark = false, size = 256): PBRTextureSet {
  const seed = dark ? 6113 : 6047;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  const planks = 4;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankIdx = Math.floor(v * planks);
    const pv = (v * planks) % 1;
    const pEdge = Math.min(pv, 1 - pv);
    const seam = 1 - smoothstep(0.0, 0.055, pEdge);
    const plankTint = 0.88 + hashTile(plankIdx, 3, 16, seed) * 0.24;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const warp = tileFbm(u + plankIdx * 0.17, v * 0.8, 4, 2, seed + 23) * 0.18;
      const rings = Math.sin((pv * 18 + warp * 12) * Math.PI) * 0.5 + 0.5;
      const fiber = tileFbm(u * 1.2, v * 12, 8, 2, seed + 71);
      const grime = tileFbm(u, v, 4, 3, seed + 131);
      const dust = smoothstep(0.58, 0.85, grime) * 0.25;

      const h = 0.58 + (rings - 0.5) * 0.16 + (fiber - 0.5) * 0.12 - seam * 0.55;
      hField[i] = Math.max(0, Math.min(1, h));

      const baseR = dark ? 0.28 : 0.42;
      const baseG = dark ? 0.20 : 0.31;
      const baseB = dark ? 0.14 : 0.20;
      const grainMod = (0.78 + rings * 0.24 + (fiber - 0.5) * 0.14) * plankTint * (1 - dust);
      const sDark = 1 - seam * 0.65;

      const o = i * 4;
      aData[o] = clampByte(baseR * grainMod * sDark * 255);
      aData[o + 1] = clampByte(baseG * grainMod * sDark * 255);
      aData[o + 2] = clampByte(baseB * grainMod * sDark * 255);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.68, Math.min(0.98, 0.84 + (1 - rings) * 0.08 + seam * 0.1));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 2.2), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Brushed tarnished industrial metal (aged brass, oxidized copper, scratched chrome).
 */
export function createBrushedMetalTextures(
  anisotropy: number,
  baseHex: string,
  patinaHex: string,
  seed: number,
  baseRough = 0.28,
  size = 256,
): PBRTextureSet {
  const col = new THREE.Color(baseHex);
  const pat = new THREE.Color(patinaHex);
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
      const brush = tileFbm(u * 0.4, v * 12.0, 12, 2, seed, 0.46);
      const grime = tileFbm(u, v, 5, 3, seed + 59);
      const tarnish = smoothstep(0.58, 0.82, grime) * 0.62;

      hField[i] = Math.max(0, Math.min(1, 0.56 + (brush - 0.5) * 0.16 - tarnish * 0.12));
      const mult = 0.84 + brush * 0.32;
      const rC = col.r * mult * (1 - tarnish) + pat.r * tarnish;
      const gC = col.g * mult * (1 - tarnish) + pat.g * tarnish;
      const bC = col.b * mult * (1 - tarnish) + pat.b * tarnish;

      const o = i * 4;
      aData[o] = clampByte(rC * 255);
      aData[o + 1] = clampByte(gC * 255);
      aData[o + 2] = clampByte(bC * 255);
      aData[o + 3] = 255;

      rField[i] = Math.max(0.14, Math.min(0.92, baseRough + (brush - 0.5) * 0.1 + tarnish * 0.45));
      mField[i] = Math.max(0.28, Math.min(0.99, 0.94 - tarnish * 0.52));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.35), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Molded ribbed industrial rubber (hoses, tires, gaskets, flashlight grip).
 */
export function createRubberTextures(anisotropy: number): PBRTextureSet {
  const size = 128;
  const [albedoC, aCtx] = makeCanvas(size);
  const aImg = aCtx.createImageData(size, size);
  const aData = aImg.data;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rib = Math.sin(v * Math.PI * 16) * 0.5 + 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const grain = tileFbm(u, v, 12, 2, 7127);
      hField[i] = Math.max(0, Math.min(1, 0.35 + rib * 0.36 + (grain - 0.5) * 0.18));
      const t = 0.08 + grain * 0.05 + rib * 0.025;
      const o = i * 4;
      aData[o] = clampByte(t * 255);
      aData[o + 1] = clampByte(t * 255 * 1.02);
      aData[o + 2] = clampByte(t * 255 * 1.05);
      aData[o + 3] = 255;
      rField[i] = Math.max(0.68, Math.min(0.98, 0.88 - rib * 0.08));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.8), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Authentic Soviet analog pressure gauge face (aged yellowed enamel, crisp ticks, red danger arc, needle).
 */
export function createAnalogGaugeTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size * 2);
  ctx.scale(2, 2);
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.fillStyle = '#181c1e';
  ctx.fillRect(0, 0, size, size);

  const dialGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 118);
  dialGrad.addColorStop(0, '#dfd6be');
  dialGrad.addColorStop(0.75, '#c4b796');
  dialGrad.addColorStop(1, '#786c52');
  ctx.fillStyle = dialGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();

  // Red danger zone arc
  ctx.strokeStyle = '#a82218';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, -0.35, 0.65);
  ctx.stroke();

  // Major & minor dial ticks
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * 0.78 + (i / 24) * Math.PI * 1.44;
    const isMaj = i % 4 === 0;
    const r0 = isMaj ? 78 : 88;
    const r1 = 102;
    ctx.strokeStyle = i >= 18 ? '#8f1b14' : '#181614';
    ctx.lineWidth = isMaj ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Labels & subtle needle
  ctx.fillStyle = '#1c1a18';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('МПа', cx, cy + 56);
  ctx.font = 'bold 14px monospace';
  ctx.fillText('ГОСТ 2405', cx, cy - 34);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.42);
  ctx.fillStyle = '#141212';
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(0, -86);
  ctx.lineTo(6, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#332e28';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, true, anisotropy);
}

/**
 * Dedicated matched normal + roughness + metalness maps for stamped louvered steel locker doors!
 */
export function createLouveredLockerPbr(anisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);
  const mField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const grain = tileFbm(u, v, 8, 2, 3319);
      const rustBot = smoothstep(0.68, 0.96, v) * smoothstep(0.42, 0.72, grain);

      let h = 0.58 + (grain - 0.5) * 0.06;
      // Outer recessed door bezel
      if (x < 14 || x > 242 || y < 12 || y > 244) h -= 0.28;
      // Louvered horizontal slots matching createLockerFrontTexture
      if (x >= 46 && x <= 210 && ((y >= 26 && y <= 84) || (y >= 198 && y <= 232))) {
        const sy = (y - 26) % 10;
        if (sy < 5) h -= 0.42;
        else h += 0.14;
      }
      // Brass nameplate relief
      if (x >= 92 && x <= 164 && y >= 100 && y <= 122) h += 0.18;
      // Handle recess
      if (x >= 202 && x <= 218 && y >= 128 && y <= 164) h -= 0.24;

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.28, Math.min(0.96, 0.52 + rustBot * 0.4 + (grain - 0.5) * 0.1));
      mField[i] = Math.max(0.12, Math.min(0.95, 0.72 - rustBot * 0.56));
    }
  }

  return {
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 2.2), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Dedicated matched normal + roughness + metalness maps for corrugated heavy blast gates!
 */
export function createCorrugatedGatePbr(anisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);
  const mField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const isHazard = v > 0.8;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const corr = Math.sin((x / 8) * Math.PI * 2) * 0.5 + 0.5;
      const macro = tileFbm(u, v, 5, 3, 4493);
      const rust = smoothstep(0.62, 0.84, macro);
      hField[i] = Math.max(0, Math.min(1, 0.3 + corr * 0.48 - rust * 0.1));
      rField[i] = Math.max(0.28, Math.min(0.96, (isHazard ? 0.62 : 0.46) + rust * 0.36));
      mField[i] = Math.max(0.14, Math.min(0.94, (isHazard ? 0.22 : 0.86) - rust * 0.48));
    }
  }

  return {
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 2.3), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
    metalnessMap: finalizeTexture(writeGrayFieldToCanvas(mField, size), false, anisotropy),
  };
}

/**
 * Dedicated scuffed paint normal + roughness maps matching diagonal hazard stripes.
 */
export function createHazardPbrMaps(anisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const scuff = tileFbm(u, v, 8, 3, 991);
      const grit = tileFbm(u * 2, v * 2, 16, 2, 1013);
      const chip = smoothstep(0.68, 0.78, scuff);
      hField[i] = Math.max(0, Math.min(1, 0.58 + (grit - 0.5) * 0.14 - chip * 0.3));
      rField[i] = Math.max(0.36, Math.min(0.96, 0.58 + chip * 0.32 + (grit - 0.5) * 0.12));
    }
  }

  return {
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 1.8), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Shared bolted/scratched enamel steel normal & roughness maps for ALL Soviet wall & hanging signs!
 */
export function createEnamelSignPbr(anisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const hField = new Float32Array(size * size);
  const rField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const scratch = tileFbm(u * 2.4, v * 0.8, 8, 2, 8117);
      const rust = smoothstep(0.7, 0.88, tileFbm(u, v, 5, 3, 8123));
      let h = 0.56 + (scratch - 0.5) * 0.08 - rust * 0.14;

      // Embossed outer flange bezel
      const ex = Math.min(x, size - 1 - x);
      const ey = Math.min(y, size - 1 - y);
      if (Math.min(ex, ey) < 9) h += 0.16;

      // 4 raised corner hex bolt domes
      for (const [bx, by] of [[18, 18], [size - 18, 18], [18, size - 18], [size - 18, size - 18]]) {
        const d = Math.hypot(x - bx, y - by);
        if (d < 8) h += Math.sqrt(Math.max(0, 1 - (d / 8) ** 2)) * 0.42;
      }

      hField[i] = Math.max(0, Math.min(1, h));
      rField[i] = Math.max(0.26, Math.min(0.95, 0.44 + rust * 0.46 + (scratch - 0.5) * 0.1));
    }
  }

  return {
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 2.0), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Weathered porous aged bone PBR set for industrial skeletons & skulls.
 */
export function createBoneTextures(anisotropy: number): PBRTextureSet {
  const size = 256;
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
      const macro = tileFbm(u, v, 5, 3, 9103);
      const pores = tileFbm(u * 2, v * 2, 16, 2, 9137);
      const crackN = Math.abs(tileFbm(u, v, 7, 3, 9173) - 0.5);
      const crack = (1 - smoothstep(0.004, 0.02, crackN)) * 0.55;
      const stain = smoothstep(0.56, 0.84, macro);

      hField[i] = Math.max(0, Math.min(1, 0.58 + (pores - 0.5) * 0.24 - crack * 0.42));
      const tone = (0.74 + (macro - 0.5) * 0.18 + (pores - 0.5) * 0.08) * (1 - crack * 0.55) * (1 - stain * 0.28);
      const o = i * 4;
      aData[o] = clampByte(tone * 255 * 1.0);
      aData[o + 1] = clampByte(tone * 255 * 0.92);
      aData[o + 2] = clampByte(tone * 255 * 0.76);
      aData[o + 3] = 255;
      rField[i] = Math.max(0.52, Math.min(0.96, 0.68 + (1 - pores) * 0.18 + crack * 0.16));
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(heightFieldToNormalCanvas(hField, size, 2.2), false, anisotropy),
    roughnessMap: finalizeTexture(writeGrayFieldToCanvas(rField, size), false, anisotropy),
  };
}

/**
 * Crisp Soviet industrial accumulator label («АКБ Д-37 · 12В · ГОСТ 959»).
 */
export function createBatteryLabelTexture(anisotropy = 12): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(95979);

  ctx.fillStyle = '#c88c28';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#181a1c';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillRect(0, 210, 512, 46);
  ctx.strokeStyle = '#181a1c';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 56, 480, 144);

  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('АКБ · ГОСТ 959-79', 256, 32);

  ctx.fillStyle = '#161412';
  ctx.font = '900 72px "Arial Black", sans-serif';
  ctx.fillText('Д-37 · 12В', 256, 128);
  ctx.font = 'bold 26px monospace';
  ctx.fillText('ОПАСНО · КИСЛОТА · + / −', 256, 178);

  ctx.fillStyle = '#e2a43c';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('ЗАВОД №13 · РЕЗЕРВ ПИТАНИЯ', 256, 240);

  // Scuffs and oil grime
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(22, 18, 12, ${0.12 + rng() * 0.28})`;
    ctx.fillRect(rng() * 512, rng() * 256, 3 + rng() * 14, 2 + rng() * 8);
  }

  return finalizeTexture(c, true, anisotropy);
}

/**
 * Crisp Soviet luminous mechanical wristwatch face («КОМАНДИРСКИЕ») for the player wrist.
 */
export function createWatchDialTexture(anisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size);
  const cx = size * 0.5;
  const cy = size * 0.5;

  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  bg.addColorStop(0, '#1e2420');
  bg.addColorStop(0.78, '#101412');
  bg.addColorStop(1, '#080a09');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.fill();

  // Luminous radium-green ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? 88 : 102;
    const r1 = 114;
    ctx.strokeStyle = isHour ? '#b8f2b0' : '#6f8f6c';
    ctx.lineWidth = isHour ? 4.5 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#c8c0a8';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('СМЕНА-13', cx, cy - 34);
  ctx.fillStyle = '#b43024';
  ctx.fillText('★', cx, cy - 52);
  ctx.fillStyle = '#8fa088';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('17 КАМНЕЙ', cx, cy + 48);

  // Hands showing ~03:17
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((3.28 / 12) * Math.PI * 2);
  ctx.fillStyle = '#d8ffcf';
  ctx.fillRect(-4, -56, 8, 64);
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((17 / 60) * Math.PI * 2);
  ctx.fillStyle = '#e8ffe0';
  ctx.fillRect(-2.5, -84, 5, 92);
  ctx.restore();

  ctx.fillStyle = '#c99c4a';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, true, anisotropy);
}


