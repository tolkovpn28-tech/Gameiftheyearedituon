import * as THREE from 'three';

function makeSignCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Generates crisp Soviet painted metal directional signs for factory walls
 * so players ALWAYS understand where every wing is without getting lost!
 */
export function createWallSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  arrow: 'left' | 'right' | 'up' | 'down' | 'none' = 'none',
): THREE.CanvasTexture {
  const [c, ctx] = makeSignCanvas(512, 160);

  // Dark enameled steel plate
  ctx.fillStyle = '#12181d';
  ctx.fillRect(0, 0, 512, 160);

  // Outer painted frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  // Left color stripe
  ctx.fillStyle = accentHex;
  ctx.fillRect(16, 16, 18, 128);

  // Subtle weathered grime corners
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 128, 512, 32);

  // Arrow glyph
  let arrowTxt = '';
  if (arrow === 'left') arrowTxt = '← ';
  if (arrow === 'right') arrowTxt = ' →';
  if (arrow === 'up') arrowTxt = '↑ ';
  if (arrow === 'down') arrowTxt = '↓ ';

  ctx.fillStyle = '#f2ede2';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text =
    arrow === 'right' ? `${title}${arrowTxt}` : `${arrowTxt}${title}`;
  ctx.fillText(text, 266, 66);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(subtitle, 266, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates glowing floor chevron texture for intuitive color-coded pathfinding cables
 */
export function createFloorArrowTexture(colorHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeSignCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Painted stripe + chevron pointing along -Z
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(26, 86);
  ctx.lineTo(64, 42);
  ctx.lineTo(102, 86);
  ctx.stroke();

  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(64, 124);
  ctx.lineTo(64, 52);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
