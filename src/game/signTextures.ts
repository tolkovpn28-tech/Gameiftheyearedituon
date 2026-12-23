import * as THREE from 'three';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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

function makeSignCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Generates weathered bolted Soviet enameled steel signs with rust streaks,
 * chipped paint, scratches, corner hex bolts, and distressed stencil typography
 * (zero flat digital UI rectangles!).
 */
export function createWallSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  arrow: 'left' | 'right' | 'up' | 'down' | 'none' = 'none',
): THREE.CanvasTexture {
  const W = 512;
  const H = 160;
  const [c, ctx] = makeSignCanvas(W * 2, H * 2);
  ctx.scale(2, 2);
  const rng = mulberry32(hashStr(title + subtitle + accentHex));

  // Brushed dark-slate weathered enamel steel base
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1e2529');
  bg.addColorStop(0.55, '#14191c');
  bg.addColorStop(1, '#0d1012');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal rolled-steel grain streaks
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, W, 1.5);
  }

  // Painted industrial framing & worn accent stripe
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.globalAlpha = 1.0;

  // Left Soviet hazard accent bar
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.82;
  ctx.fillRect(19, 19, 16, H - 38);
  ctx.globalAlpha = 1.0;

  // Diagonal worn stripes along bottom edge of plate
  ctx.save();
  ctx.beginPath();
  ctx.rect(19, H - 22, W - 38, 10);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(19, H - 22, W - 38, 10);
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.28;
  for (let sx = 0; sx < W + 40; sx += 26) {
    ctx.beginPath();
    ctx.moveTo(sx, H - 22);
    ctx.lineTo(sx + 10, H - 22);
    ctx.lineTo(sx + 2, H - 12);
    ctx.lineTo(sx - 8, H - 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Arrow glyph
  let arrowTxt = '';
  if (arrow === 'left') arrowTxt = '← ';
  if (arrow === 'right') arrowTxt = ' →';
  if (arrow === 'up') arrowTxt = '↑ ';
  if (arrow === 'down') arrowTxt = '↓ ';

  // Crisp stamped lettering with subtle dark drop-shadow
  const text = arrow === 'right' ? `${title}${arrowTxt}` : `${arrowTxt}${title}`;
  ctx.font = 'bold 44px "Oswald", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillText(text, 268, 66);
  ctx.fillStyle = '#ddd3c0';
  ctx.fillText(text, 266, 63);

  ctx.font = 'bold 21px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fillText(subtitle, 267, 113);
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.88;
  ctx.fillText(subtitle, 266, 111);
  ctx.globalAlpha = 1.0;

  // Heavy grime, oil mottling & chipped paint flecks across surface
  for (let i = 0; i < 42; i++) {
    const gx = rng() * W;
    const gy = rng() * H;
    const gr = 8 + rng() * 34;
    const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
    const isRust = rng() > 0.62;
    g.addColorStop(0, isRust ? 'rgba(98, 42, 18, 0.34)' : 'rgba(12, 10, 8, 0.32)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine scratches exposing bare steel
  for (let i = 0; i < 24; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    ctx.strokeStyle = rng() > 0.35 ? 'rgba(170, 178, 184, 0.22)' : 'rgba(42, 22, 12, 0.45)';
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rng() - 0.5) * 44, sy + (rng() - 0.5) * 14);
    ctx.stroke();
  }

  // Chipped rust around outer borders
  for (let i = 0; i < 65; i++) {
    const onEdge = rng() > 0.2;
    const cx = onEdge ? (rng() > 0.5 ? rng() * 28 : W - rng() * 28) : rng() * W;
    const cy = rng() * H;
    ctx.fillStyle = rng() > 0.35 ? 'rgba(82, 34, 14, 0.68)' : 'rgba(22, 16, 12, 0.72)';
    ctx.fillRect(cx, cy, 3 + rng() * 11, 2 + rng() * 7);
  }

  // 4 corner hex mounting bolts + vertical rust drip streaks beneath the top two!
  const bolts = [
    [28, 28],
    [W - 28, 28],
    [28, H - 28],
    [W - 28, H - 28],
  ];
  for (const [bx, by] of bolts) {
    if (by < H * 0.5) {
      const dripLen = 46 + rng() * 72;
      const dg = ctx.createLinearGradient(bx, by, bx, by + dripLen);
      dg.addColorStop(0, 'rgba(92, 36, 14, 0.75)');
      dg.addColorStop(0.55, 'rgba(72, 28, 12, 0.35)');
      dg.addColorStop(1, 'rgba(54, 22, 10, 0)');
      ctx.fillStyle = dg;
      ctx.fillRect(bx - 5, by + 2, 10, dripLen);
    }
    ctx.fillStyle = '#0e0c0a';
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c5248';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1814';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 3.5, by);
    ctx.lineTo(bx + 3.5, by);
    ctx.stroke();
  }

  // Subtle grime shadow along top & bottom edges
  const tb = ctx.createLinearGradient(0, 0, 0, H);
  tb.addColorStop(0, 'rgba(0,0,0,0.28)');
  tb.addColorStop(0.18, 'rgba(0,0,0,0)');
  tb.addColorStop(0.82, 'rgba(0,0,0,0)');
  tb.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = tb;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Scuffed, chipped painted concrete floor chevron stencil (zero clean vector UI look!).
 */
export function createFloorArrowTexture(colorHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeSignCanvas(128, 128);
  const rng = mulberry32(hashStr(colorHex));
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 14;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';

  // Painted stripe + chevron pointing along -Z
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(26, 86);
  ctx.lineTo(64, 42);
  ctx.lineTo(102, 86);
  ctx.stroke();

  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.moveTo(64, 124);
  ctx.lineTo(64, 52);
  ctx.stroke();
  ctx.globalAlpha = 1.0;

  // Chip paint away where boots and forklifts wore down the stencil!
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.35 + rng() * 0.65})`;
    ctx.fillRect(rng() * 128, rng() * 128, 2 + rng() * 9, 2 + rng() * 6);
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

