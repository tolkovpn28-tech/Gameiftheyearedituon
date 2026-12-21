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

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 3.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const [out, outCtx] = makeCanvas(w);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const u = sample(x, y - 1);
      const dn = sample(x, y + 1);
      let nx = (l - r) * strength;
      let ny = (u - dn) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      d[i] = Math.round((nx * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return out;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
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
 * 1K Wet Industrial Concrete with crisp slab seams, aggregate pores,
 * oil slick puddles, scuff marks, and hairline fractures.
 */
export function createWetConcreteTextures(anisotropy: number): PBRTextureSet {
  const size = 1024;
  const rng = mulberry32(1301);
  const [albedoC, aCtx] = makeCanvas(size);
  const [heightC, hCtx] = makeCanvas(size);
  const [roughC, rCtx] = makeCanvas(size);

  aCtx.fillStyle = '#404547';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#828282';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cecece';
  rCtx.fillRect(0, 0, size, size);

  // Tonal slab variation (2x2 large industrial slabs)
  for (let sy = 0; sy < 2; sy++) {
    for (let sx = 0; sx < 2; sx++) {
      const shade = 56 + Math.floor(rng() * 18);
      aCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 4})`;
      aCtx.fillRect(sx * 512, sy * 512, 512, 512);
    }
  }

  // Deep mottling & worn trolley paths
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 8 + rng() * 54;
    const shade = 38 + Math.floor(rng() * 48);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 1}, ${0.06 + rng() * 0.14})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const hVal = 92 + Math.floor(rng() * 72);
    hCtx.fillStyle = `rgba(${hVal},${hVal},${hVal},0.18)`;
    hCtx.beginPath();
    hCtx.arc(x, y, r * 0.68, 0, Math.PI * 2);
    hCtx.fill();
  }

  // Sharp beveled slab expansion joints + edge chipping
  for (let i = 0; i <= 2; i++) {
    const p = i * 512;
    aCtx.strokeStyle = 'rgba(14, 16, 18, 0.92)';
    aCtx.lineWidth = 7;
    hCtx.strokeStyle = '#1f1f1f';
    hCtx.lineWidth = 10;
    rCtx.strokeStyle = '#f2f2f2';
    rCtx.lineWidth = 10;
    aCtx.beginPath(); aCtx.moveTo(p, 0); aCtx.lineTo(p, size); aCtx.moveTo(0, p); aCtx.lineTo(size, p); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(p, 0); hCtx.lineTo(p, size); hCtx.moveTo(0, p); hCtx.lineTo(size, p); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(p, 0); rCtx.lineTo(p, size); rCtx.moveTo(0, p); rCtx.lineTo(size, p); rCtx.stroke();

    // Subtle light bevel along slab lip
    aCtx.strokeStyle = 'rgba(120, 128, 130, 0.25)';
    aCtx.lineWidth = 2;
    aCtx.beginPath(); aCtx.moveTo(p + 5, 0); aCtx.lineTo(p + 5, size); aCtx.moveTo(0, p + 5); aCtx.lineTo(size, p + 5); aCtx.stroke();
  }

  // Realistic branching fractures
  for (let c = 0; c < 22; c++) {
    let x = rng() * size;
    let y = rng() * size;
    aCtx.strokeStyle = 'rgba(12, 13, 14, 0.78)';
    aCtx.lineWidth = 1.2 + rng() * 1.8;
    hCtx.strokeStyle = '#161616';
    hCtx.lineWidth = 2.6;
    aCtx.beginPath();
    hCtx.beginPath();
    aCtx.moveTo(x, y);
    hCtx.moveTo(x, y);
    for (let s = 0; s < 12; s++) {
      x += (rng() - 0.5) * 62;
      y += (rng() - 0.5) * 62;
      aCtx.lineTo(x, y);
      hCtx.lineTo(x, y);
    }
    aCtx.stroke();
    hCtx.stroke();
  }

  // Wet mirror-like puddles & dark oil leaks
  for (let p = 0; p < 14; p++) {
    const px = rng() * size;
    const py = rng() * size;
    const rx = 46 + rng() * 110;
    const ry = 36 + rng() * 90;
    const rot = rng() * Math.PI;
    const isOil = p < 5;

    aCtx.save();
    aCtx.translate(px, py);
    aCtx.rotate(rot);
    const ag = aCtx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    if (isOil) {
      ag.addColorStop(0, 'rgba(10, 12, 14, 0.88)');
      ag.addColorStop(0.55, 'rgba(28, 22, 18, 0.62)');
      ag.addColorStop(0.8, 'rgba(24, 34, 38, 0.35)');
      ag.addColorStop(1, 'rgba(24, 34, 38, 0)');
    } else {
      ag.addColorStop(0, 'rgba(24, 34, 40, 0.62)');
      ag.addColorStop(0.7, 'rgba(30, 40, 46, 0.32)');
      ag.addColorStop(1, 'rgba(30, 40, 46, 0)');
    }
    aCtx.fillStyle = ag;
    aCtx.scale(1, ry / rx);
    aCtx.beginPath();
    aCtx.arc(0, 0, rx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();

    rCtx.save();
    rCtx.translate(px, py);
    rCtx.rotate(rot);
    const rg = rCtx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    rg.addColorStop(0, isOil ? 'rgba(16, 16, 16, 0.98)' : 'rgba(28, 28, 28, 0.94)');
    rg.addColorStop(0.75, 'rgba(60, 60, 60, 0.65)');
    rg.addColorStop(1, 'rgba(200, 200, 200, 0)');
    rCtx.fillStyle = rg;
    rCtx.scale(1, ry / rx);
    rCtx.beginPath();
    rCtx.arc(0, 0, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  // Heavy micro-aggregate grit & pebbles
  for (let i = 0; i < 16000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 28 + Math.floor(rng() * 96);
    aCtx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    aCtx.fillRect(x, y, 2, 2);
    if (i % 3 === 0) {
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(175,175,175,0.22)' : 'rgba(85,85,85,0.22)';
      hCtx.fillRect(x, y, 2, 2);
    }
  }

  const normalC = heightToNormalCanvas(heightC, 2.8);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * 1K Soviet Industrial Walls:
 * - teal: peeling oil-paint dado over aged cracked plaster + grime drips
 * - concrete: bolted precast reinforced concrete slabs with exposed tie-holes
 * - brick: deeply recessed weathered kiln brick with soot & mortar decay
 */
export function createSovietWallTextures(anisotropy: number, variant: 'teal' | 'concrete' | 'brick'): PBRTextureSet {
  const size = 1024;
  const rng = mulberry32(variant === 'teal' ? 2007 : variant === 'brick' ? 2013 : 2029);
  const [albedoC, aCtx] = makeCanvas(size);
  const [heightC, hCtx] = makeCanvas(size);
  const [roughC, rCtx] = makeCanvas(size);

  if (variant === 'brick') {
    aCtx.fillStyle = '#2d2622';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#2c2c2c';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e6e6e6';
    rCtx.fillRect(0, 0, size, size);

    const rows = 20;
    const cols = 10;
    const bh = size / rows;
    const bw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : bw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + off;
        const by = r * bh;
        const charred = rng() > 0.84 ? 0.62 : 1.0;
        const rr = Math.floor((104 + rng() * 52) * charred);
        const gg = Math.floor((60 + rng() * 28) * charred);
        const bb = Math.floor((44 + rng() * 20) * charred);
        aCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
        aCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);

        // Inner brick tonal highlight
        aCtx.fillStyle = `rgba(210, 145, 110, ${0.05 + rng() * 0.08})`;
        aCtx.fillRect(bx + 6, by + 6, bw - 14, bh * 0.42);

        const hv = 165 + Math.floor(rng() * 72);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        rCtx.fillStyle = `rgb(${180 + Math.floor(rng() * 45)},${180 + Math.floor(rng() * 45)},${180 + Math.floor(rng() * 45)})`;
        rCtx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      }
    }
    // Lower soot & heat darkening band
    const soot = aCtx.createLinearGradient(0, size * 0.55, 0, size);
    soot.addColorStop(0, 'rgba(12,10,9,0)');
    soot.addColorStop(1, 'rgba(10,8,7,0.72)');
    aCtx.fillStyle = soot;
    aCtx.fillRect(0, size * 0.55, size, size * 0.45);
  } else if (variant === 'teal') {
    // Upper dirty plaster
    aCtx.fillStyle = '#6f7470';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#9e9e9e';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#dedede';
    rCtx.fillRect(0, 0, size, size);

    // Classic Soviet mottled green-teal painted lower half
    const splitY = Math.floor(size * 0.48);
    aCtx.fillStyle = '#2b5250';
    aCtx.fillRect(0, splitY, size, size - splitY);
    // Double trim stripe between plaster & oil paint
    aCtx.fillStyle = '#182828';
    aCtx.fillRect(0, splitY - 12, size, 24);
    aCtx.fillStyle = '#b98f3a';
    aCtx.fillRect(0, splitY - 16, size, 6);
    // Slightly glossy oil paint roughness
    rCtx.fillStyle = '#848484';
    rCtx.fillRect(0, splitY, size, size - splitY);
    hCtx.fillStyle = '#c4c4c4';
    hCtx.fillRect(0, splitY - 8, size, size - splitY + 8);

    // Vertical panel joints
    aCtx.strokeStyle = 'rgba(16, 20, 20, 0.52)';
    aCtx.lineWidth = 4;
    hCtx.strokeStyle = '#404040';
    hCtx.lineWidth = 6;
    for (let x = 256; x < size; x += 256) {
      aCtx.beginPath(); aCtx.moveTo(x, 0); aCtx.lineTo(x, size); aCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke();
    }

    // Layered peeling/flaking paint patches exposing rough grey plaster
    for (let i = 0; i < 150; i++) {
      const x = rng() * size;
      const y = splitY + rng() * (size - splitY);
      const w = 10 + rng() * 48;
      const h = 6 + rng() * 26;
      aCtx.fillStyle = `rgba(104, 96, 86, ${0.45 + rng() * 0.42})`;
      aCtx.fillRect(x, y, w, h);
      aCtx.strokeStyle = 'rgba(20, 32, 30, 0.55)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(x, y, w, h);
      hCtx.fillStyle = '#5c5c5c';
      hCtx.fillRect(x, y, w, h);
      rCtx.fillStyle = '#e5e5e5';
      rCtx.fillRect(x, y, w, h);
    }
  } else {
    // Precast reinforced concrete panels with form-tie holes & bevel seams
    aCtx.fillStyle = '#5c6266';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#a4a4a4';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);

    for (let py = 0; py < 2; py++) {
      for (let px = 0; px < 4; px++) {
        const ox = px * 256;
        const oy = py * 512;
        const shade = 82 + Math.floor(rng() * 18);
        aCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 6})`;
        aCtx.fillRect(ox + 4, oy + 4, 248, 504);

        // Recessed tie-rod bolt holes
        for (const [bx, by] of [
          [ox + 44, oy + 90],
          [ox + 212, oy + 90],
          [ox + 44, oy + 420],
          [ox + 212, oy + 420],
        ]) {
          aCtx.fillStyle = '#1e2123';
          aCtx.beginPath(); aCtx.arc(bx, by, 7, 0, Math.PI * 2); aCtx.fill();
          hCtx.fillStyle = '#252525';
          hCtx.beginPath(); hCtx.arc(bx, by, 8, 0, Math.PI * 2); hCtx.fill();
          // Rust streak weeping down from tie hole
          const rGrad = aCtx.createLinearGradient(bx, by, bx, by + 110);
          rGrad.addColorStop(0, 'rgba(98, 46, 20, 0.55)');
          rGrad.addColorStop(1, 'rgba(98, 46, 20, 0)');
          aCtx.fillStyle = rGrad;
          aCtx.fillRect(bx - 4, by, 8, 110);
        }
      }
    }

    aCtx.strokeStyle = 'rgba(18, 20, 22, 0.85)';
    aCtx.lineWidth = 6;
    hCtx.strokeStyle = '#262626';
    hCtx.lineWidth = 9;
    for (let x = 0; x <= size; x += 256) {
      aCtx.beginPath(); aCtx.moveTo(x, 0); aCtx.lineTo(x, size); aCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke();
    }
    aCtx.beginPath(); aCtx.moveTo(0, 512); aCtx.lineTo(size, 512); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, 512); hCtx.lineTo(size, 512); hCtx.stroke();
  }

  // Heavy top water stains & vertical rust streaks
  for (let i = 0; i < 120; i++) {
    const x = rng() * size;
    const len = 70 + rng() * 380;
    const isRust = rng() > 0.52;
    const grad = aCtx.createLinearGradient(x, 0, x, len);
    grad.addColorStop(0, isRust ? 'rgba(98, 48, 22, 0.62)' : 'rgba(18, 22, 20, 0.54)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(x, 0, 2 + rng() * 16, len);
  }
  const botGrad = aCtx.createLinearGradient(0, size * 0.74, 0, size);
  botGrad.addColorStop(0, 'rgba(10, 12, 11, 0)');
  botGrad.addColorStop(1, 'rgba(10, 12, 11, 0.82)');
  aCtx.fillStyle = botGrad;
  aCtx.fillRect(0, size * 0.74, size, size * 0.26);

  // Micro surface grain
  for (let i = 0; i < 10000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 2.5;
    aCtx.fillStyle = rng() > 0.42 ? 'rgba(15,16,14,0.16)' : 'rgba(145,136,120,0.09)';
    aCtx.fillRect(x, y, s, s);
  }

  const normalC = heightToNormalCanvas(heightC, 3.2);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Ribbed precast ceiling slab texture so ceilings aren't blank dark grey planes!
 */
export function createCeilingTextures(anisotropy: number): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(3083);
  const [albedoC, aCtx] = makeCanvas(size);
  const [heightC, hCtx] = makeCanvas(size);
  const [roughC, rCtx] = makeCanvas(size);

  aCtx.fillStyle = '#2d3337';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#707070';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d2d2d2';
  rCtx.fillRect(0, 0, size, size);

  // Recessed waffle / coffered Soviet ceiling ribs
  for (let y = 0; y < size; y += 128) {
    aCtx.fillStyle = '#3b4247';
    aCtx.fillRect(0, y, size, 24);
    aCtx.fillStyle = '#1b2024';
    aCtx.fillRect(0, y + 24, size, 6);
    hCtx.fillStyle = '#cfcfcf';
    hCtx.fillRect(0, y, size, 24);
  }
  for (let x = 0; x < size; x += 256) {
    aCtx.fillStyle = '#353c41';
    aCtx.fillRect(x, 0, 18, size);
    hCtx.fillStyle = '#c4c4c4';
    hCtx.fillRect(x, 0, 18, size);
  }
  // Damp stains
  for (let i = 0; i < 110; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 12 + rng() * 44;
    aCtx.fillStyle = `rgba(14, 16, 15, ${0.08 + rng() * 0.22})`;
    aCtx.beginPath(); aCtx.arc(x, y, r, 0, Math.PI * 2); aCtx.fill();
  }
  const normalC = heightToNormalCanvas(heightC, 2.8);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

export function createRustedSteelTextures(anisotropy: number, diamondPlate = false): PBRTextureSet {
  const size = 1024;
  const rng = mulberry32(diamondPlate ? 4041 : 4099);
  const [albedoC, aCtx] = makeCanvas(size);
  const [heightC, hCtx] = makeCanvas(size);
  const [roughC, rCtx] = makeCanvas(size);

  aCtx.fillStyle = '#3c4247';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#6c6c6c';
  rCtx.fillRect(0, 0, size, size);

  if (diamondPlate) {
    const step = 48;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        const drawDiamond = (ctx: CanvasRenderingContext2D, col: string) => {
          ctx.save();
          ctx.translate(x + step * 0.5, y + step * 0.5);
          ctx.rotate(alt ? Math.PI / 4 : -Math.PI / 4);
          ctx.fillStyle = col;
          ctx.fillRect(-14, -4, 28, 8);
          ctx.restore();
        };
        drawDiamond(aCtx, '#5c646a');
        drawDiamond(hCtx, '#f0f0f0');
        drawDiamond(rCtx, '#3a3a3a');
      }
    }
  } else {
    // Riveted steel plates with welded seams
    aCtx.strokeStyle = 'rgba(14, 16, 18, 0.88)';
    aCtx.lineWidth = 6;
    hCtx.strokeStyle = '#282828';
    hCtx.lineWidth = 8;
    for (let qy = 0; qy < 2; qy++) {
      for (let qx = 0; qx < 2; qx++) {
        const ox = qx * 512;
        const oy = qy * 512;
        aCtx.strokeRect(ox + 4, oy + 4, 504, 504);
        hCtx.strokeRect(ox + 4, oy + 4, 504, 504);
        for (let r = 34; r < 490; r += 64) {
          for (const [rx, ry] of [
            [ox + r, oy + 26],
            [ox + r, oy + 486],
            [ox + 26, oy + r],
            [ox + 486, oy + r],
          ]) {
            aCtx.fillStyle = '#687076';
            aCtx.beginPath(); aCtx.arc(rx, ry, 7, 0, Math.PI * 2); aCtx.fill();
            hCtx.fillStyle = '#f2f2f2';
            hCtx.beginPath(); hCtx.arc(rx, ry, 7, 0, Math.PI * 2); hCtx.fill();
          }
        }
      }
    }
  }

  // Deep corrosion & warm rust blooms
  for (let i = 0; i < 160; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 88;
    const g = aCtx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, `rgba(128, 56, 22, ${0.48 + rng() * 0.42})`);
    g.addColorStop(0.6, `rgba(88, 38, 18, ${0.26 + rng() * 0.32})`);
    g.addColorStop(1, 'rgba(88, 38, 18, 0)');
    aCtx.fillStyle = g;
    aCtx.beginPath(); aCtx.arc(x, y, r, 0, Math.PI * 2); aCtx.fill();

    rCtx.fillStyle = 'rgba(232,232,232,0.52)';
    rCtx.beginPath(); rCtx.arc(x, y, r * 0.72, 0, Math.PI * 2); rCtx.fill();
  }

  // Metallic edge scratches
  aCtx.strokeStyle = 'rgba(180, 190, 198, 0.25)';
  for (let i = 0; i < 90; i++) {
    const sx = rng() * size;
    const sy = rng() * size;
    aCtx.lineWidth = 1 + rng() * 1.4;
    aCtx.beginPath();
    aCtx.moveTo(sx, sy);
    aCtx.lineTo(sx + (rng() - 0.5) * 90, sy + (rng() - 0.5) * 28);
    aCtx.stroke();
  }

  const normalC = heightToNormalCanvas(heightC, 3.2);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
  };
}

/**
 * Painted rusted pipe texture with flanged ribs & water condensation streaks.
 */
export function createPipeTextures(anisotropy: number, baseColor: string): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(baseColor.charCodeAt(1) * 97);
  const [albedoC, aCtx] = makeCanvas(size);
  const [heightC, hCtx] = makeCanvas(size);
  const [roughC, rCtx] = makeCanvas(size);

  aCtx.fillStyle = baseColor;
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);

  // Welded collar rings along pipe length
  for (let y = 64; y < size; y += 128) {
    aCtx.fillStyle = 'rgba(20, 18, 16, 0.6)';
    aCtx.fillRect(0, y, size, 10);
    hCtx.fillStyle = '#d8d8d8';
    hCtx.fillRect(0, y - 2, size, 14);
  }
  // Rust streaks
  for (let i = 0; i < 95; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 10 + rng() * 36;
    aCtx.fillStyle = `rgba(98, 42, 18, ${0.22 + rng() * 0.36})`;
    aCtx.beginPath(); aCtx.arc(x, y, r, 0, Math.PI * 2); aCtx.fill();
    rCtx.fillStyle = 'rgba(220,220,220,0.45)';
    rCtx.beginPath(); rCtx.arc(x, y, r * 0.8, 0, Math.PI * 2); rCtx.fill();
  }
  const normalC = heightToNormalCanvas(heightC, 2.4);
  return {
    map: finalizeTexture(albedoC, true, anisotropy),
    normalMap: finalizeTexture(normalC, false, anisotropy),
    roughnessMap: finalizeTexture(roughC, false, anisotropy),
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

  // Work jacket denim/canvas weave with seams & oil grime
  const [jc, jCtx] = makeCanvas(512);
  const [jb, jbCtx] = makeCanvas(512);
  jCtx.fillStyle = '#2d2429';
  jCtx.fillRect(0, 0, 512, 512);
  jbCtx.fillStyle = '#808080';
  jbCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    jCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    jCtx.fillRect(0, y, 512, 2);
    jbCtx.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
    jbCtx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 120; i++) {
    jCtx.fillStyle = `rgba(18, 12, 10, ${0.14 + rng() * 0.25})`;
    jCtx.beginPath(); jCtx.arc(rng() * 512, rng() * 512, 10 + rng() * 34, 0, Math.PI * 2); jCtx.fill();
  }
  // Stitch seams
  jCtx.strokeStyle = 'rgba(130, 108, 92, 0.35)';
  jCtx.setLineDash([8, 6]);
  jCtx.lineWidth = 3;
  jCtx.strokeRect(18, 18, 476, 476);

  // Pale unsettling stalker skin with dark pores & sunken shadows
  const [sc, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#ab9588';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    sCtx.fillStyle = rng() > 0.5 ? 'rgba(92, 62, 58, 0.14)' : 'rgba(215, 195, 180, 0.12)';
    sCtx.beginPath(); sCtx.arc(rng() * 256, rng() * 256, 4 + rng() * 18, 0, Math.PI * 2); sCtx.fill();
  }
  // Faint dark veins
  sCtx.strokeStyle = 'rgba(72, 42, 48, 0.28)';
  sCtx.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) {
    let x = rng() * 256; let y = rng() * 256;
    sCtx.beginPath(); sCtx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 32; y += (rng() - 0.5) * 32; sCtx.lineTo(x, y); }
    sCtx.stroke();
  }

  // Charred molten mutated flesh texture for Monster Denis
  const [fc, fCtx] = makeCanvas(512);
  fCtx.fillStyle = '#241011';
  fCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) {
    fCtx.fillStyle = rng() > 0.45 ? 'rgba(68, 22, 20, 0.42)' : 'rgba(12, 6, 7, 0.48)';
    fCtx.beginPath(); fCtx.arc(rng() * 512, rng() * 512, 8 + rng() * 38, 0, Math.PI * 2); fCtx.fill();
  }
  // Glowing crimson reactor veins
  fCtx.strokeStyle = 'rgba(255, 62, 24, 0.72)';
  fCtx.lineWidth = 2.4;
  for (let i = 0; i < 22; i++) {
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
  for (let i = 0; i < 280; i++) {
    ctx.fillStyle = `rgba(22,18,14,${0.14 + rng() * 0.34})`;
    ctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 14, 2 + rng() * 5);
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
  ctx.fillStyle = 'rgba(104, 48, 22, 0.42)';
  ctx.fillRect(20, 214, 210, 42);
  return finalizeTexture(c, true, anisotropy);
}

export function createGateTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024);
  ctx.fillStyle = '#2d3336';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 32) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 10, 1024);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(x + 16, 0, 12, 1024);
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
