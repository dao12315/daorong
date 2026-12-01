import { IslandId } from '../../config/islands.config';

const OUTLINE = '#1b1622';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawIsoBase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  topLight: string,
  topDark: string,
  rimColor: string,
  cliffTop: string,
  cliffMid: string,
  cliffDark: string,
  cliffDepth: number,
  veinColor?: string,
  icicles = false,
  vines = false
) {
  // Draw tapered rocky floating island underside
  for (let y = 0; y <= cliffDepth; y += 2) {
    const t = y / cliffDepth;
    const widthFactor = 1 - t * 0.72;
    const halfW = Math.round(rx * widthFactor);
    const jag = Math.round(Math.sin(y * 0.45) * 3);
    const rowY = cy + y;
    const w = Math.max(8, halfW * 2 + jag);
    const x = cx - Math.round(w / 2);

    // Outline
    px(ctx, x - 2, rowY, w + 4, 2, OUTLINE);
    // Left lit rock face / Right shaded rock face
    const leftW = Math.round(w * 0.48);
    px(ctx, x, rowY, leftW, 2, y < cliffDepth * 0.45 ? cliffTop : cliffMid);
    px(ctx, x + leftW, rowY, w - leftW, 2, y < cliffDepth * 0.45 ? cliffMid : cliffDark);

    // Facet ridges
    if (y % 6 === 0 && w > 24) {
      px(ctx, x + 8, rowY, 4, 4, cliffDark);
      px(ctx, x + w - 14, rowY, 4, 4, cliffTop);
    }

    // Theme veins (lava cracks / gold veins)
    if (veinColor && y > 4 && y < cliffDepth - 6) {
      if (y % 4 === 0) {
        px(ctx, cx - Math.round(w * 0.22), rowY, 3, 3, veinColor);
        px(ctx, cx + Math.round(w * 0.16), rowY + 2, 3, 3, veinColor);
      }
    }
  }

  // Optional hanging icicles (Frost Sanctuary)
  if (icicles) {
    for (let i = -3; i <= 3; i++) {
      const ix = cx + i * 14;
      const len = 10 + ((Math.abs(i) * 7) % 14);
      const startY = cy + cliffDepth - Math.abs(i) * 5 - 6;
      for (let k = 0; k < len; k += 2) {
        const w = Math.max(2, Math.round(6 * (1 - k / len)));
        px(ctx, ix - w / 2 - 1, startY + k, w + 2, 2, OUTLINE);
        px(ctx, ix - w / 2, startY + k, w, 2, k < 4 ? '#dff4ff' : '#7ec4eb');
      }
    }
  }

  // Optional hanging forest vines (Ancient Forest)
  if (vines) {
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const vx = cx + i * 12;
      const vLen = 14 + ((Math.abs(i) * 9) % 18);
      const startY = cy + 8;
      px(ctx, vx, startY, 2, vLen, '#2d6e2d');
      px(ctx, vx + 2, startY + 4, 2, Math.max(4, vLen - 6), '#4ea843');
    }
  }

  // Draw isometric flat plateau top (diamond-ellipse hybrid matching reference 03)
  for (let dy = -ry; dy <= ry; dy += 2) {
    const ratio = 1 - Math.abs(dy) / ry;
    const halfW = Math.round(rx * Math.pow(ratio, 0.78));
    if (halfW <= 0) continue;
    const y = cy + dy;
    px(ctx, cx - halfW - 2, y, halfW * 2 + 4, 2, OUTLINE);
    px(ctx, cx - halfW, y, halfW * 2, 2, dy < 0 ? topLight : topDark);
    if (dy > ry - 6) {
      px(ctx, cx - halfW, y, halfW * 2, 2, rimColor);
    }
  }
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1, dark = '#275e26', mid = '#469c3d', light = '#72cc58') {
  const s = scale;
  px(ctx, x - 2 * s, y, 4 * s, 10 * s, OUTLINE);
  px(ctx, x - 1 * s, y + 1 * s, 2 * s, 8 * s, '#6b4229');
  px(ctx, x - 10 * s, y - 12 * s, 20 * s, 14 * s, OUTLINE);
  px(ctx, x - 7 * s, y - 16 * s, 14 * s, 18 * s, OUTLINE);
  px(ctx, x - 9 * s, y - 11 * s, 18 * s, 12 * s, dark);
  px(ctx, x - 6 * s, y - 15 * s, 12 * s, 14 * s, mid);
  px(ctx, x - 4 * s, y - 13 * s, 8 * s, 6 * s, light);
}

function drawCrystalCluster(ctx: CanvasRenderingContext2D, x: number, y: number, dark: string, mid: string, light: string, h = 24) {
  for (let i = 0; i < h; i += 2) {
    const w = Math.max(4, Math.round((i / h) * 14));
    const pxX = x - Math.round(w / 2);
    px(ctx, pxX - 2, y - h + i, w + 4, 2, OUTLINE);
    px(ctx, pxX, y - h + i, Math.ceil(w / 2), 2, light);
    px(ctx, pxX + Math.ceil(w / 2), y - h + i, Math.floor(w / 2), 2, i < h * 0.5 ? mid : dark);
  }
}

const cachedThumbUrls: Partial<Record<IslandId, string>> = {};
let cachedAirshipUrl: string | null = null;
let cachedCloudUrl: string | null = null;

export function getWorldMapIslandDataUrl(id: IslandId): string {
  if (cachedThumbUrls[id]) return cachedThumbUrls[id]!;

  const [c, ctx] = makeCanvas(180, 140);
  const cx = 90;
  const cy = 78;

  switch (id) {
    case 'dragon_haven': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#73cc4e', '#5cb33c', '#3d7d27', '#8b5a3c', '#6b4229', '#4a2c1a', 34);
      // Grassy cave mound + bushes + trees (matching reference 03 top-left island)
      px(ctx, 52, 46, 36, 18, OUTLINE);
      px(ctx, 54, 48, 32, 14, '#529c36');
      px(ctx, 64, 52, 12, 10, '#291a12');
      drawTree(ctx, 42, 68, 1);
      drawTree(ctx, 128, 66, 1.1);
      drawTree(ctx, 102, 52, 0.9);
      // Cozy wooden cabin on right-back
      px(ctx, 84, 50, 22, 16, OUTLINE);
      px(ctx, 86, 52, 18, 12, '#a35433');
      px(ctx, 90, 56, 6, 8, '#fde047');
      // Flowers
      px(ctx, 58, 78, 4, 4, '#ef4444');
      px(ctx, 114, 76, 4, 4, '#fde047');
      px(ctx, 74, 86, 4, 4, '#ffffff');
      break;
    }

    case 'breeding_isle': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#62d9b2', '#47b892', '#2c8568', '#78628a', '#594669', '#3b2c47', 34, '#e86ad8');
      // Tall pink-purple crystal clusters along back-right
      drawCrystalCluster(ctx, 114, 68, '#9e4ce6', '#e86ad8', '#ffb8f6', 38);
      drawCrystalCluster(ctx, 130, 74, '#7e22ce', '#c026d3', '#f5d0fe', 28);
      drawCrystalCluster(ctx, 98, 62, '#a21caf', '#e86ad8', '#fbcfe8', 24);
      // Small crystals on left
      drawCrystalCluster(ctx, 44, 74, '#9e4ce6', '#e86ad8', '#ffb8f6', 18);
      // Cozy nests
      for (const [nx, ny] of [[66, 66], [84, 76], [62, 82]]) {
        px(ctx, nx - 10, ny - 4, 20, 10, OUTLINE);
        px(ctx, nx - 8, ny - 2, 16, 6, '#8f5d35');
        px(ctx, nx - 4, ny - 1, 8, 3, '#a7f3d0');
      }
      break;
    }

    case 'evolution_peak': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#e0cf9e', '#c7b482', '#8f7d4f', '#9b8962', '#786847', '#54472f', 34, '#f5c542');
      // Peak rock behind temple
      for (let i = 0; i < 36; i += 2) {
        const w = 10 + i * 1.4;
        px(ctx, 98 - w / 2 - 2, 18 + i, w + 4, 2, OUTLINE);
        px(ctx, 98 - w / 2, 18 + i, w, 2, i < 14 ? '#c2b080' : '#9c8a5c');
      }
      // Golden temple
      px(ctx, 68, 42, 40, 22, OUTLINE);
      px(ctx, 70, 44, 36, 18, '#ede0b7');
      for (const colX of [74, 82, 92, 100]) {
        px(ctx, colX, 44, 4, 18, '#b8a678');
      }
      for (let r = 0; r < 10; r += 2) {
        const rw = 14 + r * 3.2;
        px(ctx, 88 - rw / 2 - 2, 30 + r, rw + 4, 2, OUTLINE);
        px(ctx, 88 - rw / 2, 30 + r, rw, 2, '#f5c542');
      }
      // Ruined pillars on left & stairs down front
      px(ctx, 42, 54, 18, 20, OUTLINE);
      px(ctx, 44, 56, 4, 16, '#dfd0a3');
      px(ctx, 54, 56, 4, 16, '#dfd0a3');
      px(ctx, 78, 66, 20, 14, '#c2b080');
      px(ctx, 80, 70, 16, 2, '#786847');
      px(ctx, 80, 74, 16, 2, '#786847');
      break;
    }

    case 'ember_volcano': {
      drawIsoBase(ctx, cx, cy, 64, 24, '#7d5642', '#5c3c2e', '#36231c', '#3d2e36', '#291e24', '#171115', 38, '#ff6a00');
      // Towering volcano cone
      for (let i = 0; i < 42; i += 2) {
        const w = 24 + i * 1.8;
        px(ctx, cx - w / 2 - 2, 26 + i, w + 4, 2, OUTLINE);
        px(ctx, cx - w / 2, 26 + i, w / 2, 2, '#47363e');
        px(ctx, cx, 26 + i, w / 2, 2, '#2d2127');
      }
      // Smoke plume above crater
      px(ctx, 72, 10, 38, 12, '#645863');
      px(ctx, 78, 6, 24, 10, '#7d707b');
      // Glowing lava crater & rivers flowing down cliff
      px(ctx, 78, 24, 24, 6, '#ff6a00');
      px(ctx, 84, 24, 12, 4, '#ffd000');
      px(ctx, 86, 30, 6, 28, '#ff6a00');
      px(ctx, 82, 56, 10, 26, '#ff6a00');
      px(ctx, 84, 58, 4, 22, '#ffd000');
      px(ctx, 98, 48, 6, 30, '#ff6a00');
      break;
    }

    case 'frost_sanctuary': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#f0f9ff', '#bde4fa', '#7ec4eb', '#80bce0', '#5693ba', '#36688a', 30, '#ffffff', true, false);
      // Multiple jagged ice peaks
      const peaks = [
        { x: 56, h: 36, w: 26 },
        { x: 90, h: 48, w: 34 },
        { x: 122, h: 34, w: 24 },
      ];
      for (const p of peaks) {
        for (let i = 0; i < p.h; i += 2) {
          const w = Math.max(4, Math.round((i / p.h) * p.w));
          px(ctx, p.x - w / 2 - 2, 70 - p.h + i, w + 4, 2, OUTLINE);
          px(ctx, p.x - w / 2, 70 - p.h + i, Math.ceil(w / 2), 2, '#dff4ff');
          px(ctx, p.x, 70 - p.h + i, Math.floor(w / 2), 2, '#62b6e8');
        }
      }
      break;
    }

    case 'ancient_forest': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#54994f', '#3d753b', '#275226', '#5e4b38', '#453526', '#2b2016', 32, '#4ba342', false, true);
      // Huge ancient trees covering top
      drawTree(ctx, 56, 62, 1.5, '#1d4520', '#2e6e31', '#4ea84b');
      drawTree(ctx, 118, 60, 1.6, '#1d4520', '#2e6e31', '#4ea84b');
      drawTree(ctx, 88, 52, 1.8, '#17381a', '#255c28', '#449442');
      // Mossy glowing spots
      px(ctx, 72, 82, 6, 4, '#a3e635');
      px(ctx, 108, 84, 4, 4, '#a3e635');
      break;
    }

    case 'battle_arena': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#c7beac', '#a69c8a', '#756d5e', '#80776a', '#615a50', '#423d36', 34);
      // Circular stone Colosseum
      px(ctx, 46, 40, 88, 34, OUTLINE);
      px(ctx, 48, 42, 84, 30, '#b9b09e');
      px(ctx, 54, 46, 72, 16, '#7a7164');
      // Arches around colosseum front
      for (let ax = 54; ax <= 118; ax += 12) {
        px(ctx, ax, 58, 6, 10, '#3d3730');
      }
      // Red & Blue flags on top
      px(ctx, 52, 28, 3, 14, OUTLINE);
      px(ctx, 55, 28, 8, 8, '#ef4444');
      px(ctx, 88, 24, 3, 14, OUTLINE);
      px(ctx, 91, 24, 8, 8, '#ef4444');
      px(ctx, 124, 28, 3, 14, OUTLINE);
      px(ctx, 127, 28, 8, 8, '#3b82f6');
      break;
    }

    case 'sky_expedition': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#b5885c', '#8e6742', '#5e4228', '#7a6b5c', '#594d41', '#383028', 34);
      // Wooden ship hull & masts
      px(ctx, 54, 56, 72, 16, OUTLINE);
      px(ctx, 56, 58, 68, 12, '#8f5d35');
      px(ctx, 86, 26, 4, 32, OUTLINE);
      px(ctx, 90, 30, 20, 18, '#f1e7d0');
      px(ctx, 114, 34, 4, 24, OUTLINE);
      px(ctx, 118, 36, 14, 14, '#f1e7d0');
      // Floating docked airship above-left
      px(ctx, 42, 22, 34, 18, OUTLINE);
      px(ctx, 44, 24, 30, 14, '#f5deb3');
      px(ctx, 54, 24, 6, 14, '#b91c1c');
      px(ctx, 50, 42, 18, 8, '#784f2a');
      break;
    }

    case 'dragon_treasury': {
      drawIsoBase(ctx, cx, cy, 62, 24, '#5c5669', '#464152', '#d9a441', '#4a4352', '#342e3b', '#1f1b24', 34, '#f5c542');
      // Golden Vault Gate
      px(ctx, 72, 32, 36, 32, OUTLINE);
      px(ctx, 74, 34, 32, 28, '#d9a441');
      px(ctx, 82, 42, 16, 20, '#221d2b');
      px(ctx, 78, 28, 24, 6, '#fde047');
      // Glittering gold mounds & gems
      for (const [gx, gy, gw] of [[52, 68, 24], [104, 66, 26], [74, 74, 32]]) {
        px(ctx, gx - 2, gy - 8, gw + 4, 12, OUTLINE);
        px(ctx, gx, gy - 6, gw, 8, '#f5c542');
        px(ctx, gx + 4, gy - 8, gw - 8, 4, '#fef08a');
      }
      px(ctx, 60, 68, 4, 4, '#ef4444');
      px(ctx, 114, 66, 4, 4, '#38bdf8');
      px(ctx, 46, 36, 4, 4, '#fef08a');
      px(ctx, 132, 42, 4, 4, '#fef08a');
      break;
    }
  }

  const url = c.toDataURL();
  cachedThumbUrls[id] = url;
  return url;
}

export function getWorldMapAirshipDataUrl(): string {
  if (cachedAirshipUrl) return cachedAirshipUrl;
  const [c, ctx] = makeCanvas(44, 32);
  // Balloon
  px(ctx, 8, 2, 28, 16, OUTLINE);
  px(ctx, 4, 5, 36, 10, OUTLINE);
  px(ctx, 10, 4, 24, 12, '#e6c88a');
  px(ctx, 6, 7, 32, 6, '#f5deb3');
  px(ctx, 16, 4, 4, 12, '#b91c1c');
  px(ctx, 26, 4, 4, 12, '#b91c1c');
  // Ropes & cabin
  px(ctx, 14, 18, 2, 6, OUTLINE);
  px(ctx, 28, 18, 2, 6, OUTLINE);
  px(ctx, 12, 22, 20, 8, OUTLINE);
  px(ctx, 14, 24, 16, 4, '#8f5d35');
  cachedAirshipUrl = c.toDataURL();
  return cachedAirshipUrl;
}

export function getPixelCloudDataUrl(): string {
  if (cachedCloudUrl) return cachedCloudUrl;
  const [c, ctx] = makeCanvas(96, 40);
  px(ctx, 12, 18, 72, 16, '#dbeafe');
  px(ctx, 20, 10, 42, 20, '#ffffff');
  px(ctx, 46, 6, 30, 24, '#ffffff');
  px(ctx, 8, 22, 80, 10, '#eff6ff');
  cachedCloudUrl = c.toDataURL();
  return cachedCloudUrl;
}
