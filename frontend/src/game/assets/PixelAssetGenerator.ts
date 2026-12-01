import Phaser from 'phaser';
import {
  DecorType,
  GRID_SIZE,
  ISLANDS_CONFIG,
  IslandConfig,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '../../config/islands.config';

const OUTLINE = '#1b1622';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shadeHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function registerTexture(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

/**
 * Deterministic pseudo-random helper for crisp pixel textures.
 */
function hash2d(x: number, y: number, seed = 1): number {
  let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n % 1000) / 1000;
}

/**
 * Generates crisp procedural Pixel Art textures for all 9 islands:
 * - Full unified floating island plateau + jagged multi-tiered cliff underbelly
 * - Detailed perimeter landmarks & foliage matching reference art
 * - Pixel clouds & ambient particles
 */
export class PixelAssetGenerator {
  private static generated = false;

  public static generateAll(scene: Phaser.Scene) {
    if (this.generated && scene.textures.exists('plateau_dragon_haven')) {
      return;
    }

    for (let idx = 0; idx < ISLANDS_CONFIG.length; idx++) {
      this.generateIslandPlateau(scene, ISLANDS_CONFIG[idx], idx + 1);
    }

    this.generateAllDecor(scene);
    this.generateClouds(scene);
    this.generateParticles(scene);

    this.generated = true;
  }

  /**
   * Generates a unified 1184x800 pixel-art floating island plateau aligned to the 18x18 IsoMath diamond.
   * Top diamond center sits at (592, 288).
   */
  private static generateIslandPlateau(scene: Phaser.Scene, island: IslandConfig, seed: number) {
    const W = 1184;
    const H = 800;
    const cx = W / 2; // 592
    const topY = 0;
    const totalDiamondW = GRID_SIZE * TILE_WIDTH; // 1152
    const totalDiamondH = GRID_SIZE * TILE_HEIGHT; // 576
    const halfW = totalDiamondW / 2; // 576
    const halfH = totalDiamondH / 2; // 288
    const midY = topY + halfH; // 288

    const [canvas, ctx] = createCanvas(W, H);
    const step = 4;

    const { primary, secondary, accent, edge, borderTrim } = island.groundColors;
    const { top: cliffTop, mid: cliffMid, dark: cliffDark, vein } = island.cliffColors;

    // 1. Draw thick multi-faceted floating rock cliff underbelly (columns from left tip to right tip)
    for (let x = cx - halfW; x < cx + halfW; x += step) {
      const dx = Math.abs(x + step / 2 - cx);
      const t = 1 - dx / halfW; // 0 at left/right tips, 1 at center bottom
      const frontEdgeY = midY + Math.round(t * halfH);

      // Cliff thickness tapers organically from ~48px at corners to ~200px near bottom point
      const wave =
        Math.sin((x - cx) * 0.045 + seed) * 10 +
        Math.cos((x - cx) * 0.11 + seed * 2) * 6;
      const cliffHeight = Math.max(
        34,
        Math.round(36 + Math.pow(t, 0.85) * 164 + wave)
      );

      const isLeftFace = x < cx;
      const litColor = isLeftFace ? cliffTop : cliffMid;
      const shadeColor = isLeftFace ? cliffMid : cliffDark;
      const facetBand = Math.floor(((x - (cx - halfW)) / 36) % 3);

      // Overhanging top ground lip (8px)
      px(ctx, x, frontEdgeY - 2, step, 8, edge);
      px(ctx, x, frontEdgeY + 6, step, 4, borderTrim);
      px(ctx, x, frontEdgeY + 10, step, 2, OUTLINE);

      // Rock column body
      const bodyTop = frontEdgeY + 12;
      const bodyH = cliffHeight - 14;
      px(ctx, x, bodyTop, step, bodyH, shadeColor);
      px(ctx, x, bodyTop, step, Math.round(bodyH * (facetBand === 0 ? 0.58 : 0.42)), litColor);

      // Vertical rock fissure shadows
      if (Math.abs(x - cx) % 48 < step) {
        px(ctx, x, bodyTop + 6, step, Math.max(8, bodyH - 16), cliffDark);
      }

      // Highlight bevel on left rock ridges
      if (isLeftFace && facetBand === 1) {
        px(ctx, x, bodyTop + 4, step, Math.round(bodyH * 0.35), shadeHex(cliffTop, 10));
      }

      // Glowing magma / crystal / gold veins on cliff walls
      if (vein && hash2d(Math.floor(x / 12), seed, 9) > 0.78 && bodyH > 60) {
        const vxStart = bodyTop + Math.round(bodyH * 0.15);
        const vxLen = Math.round(bodyH * 0.55);
        px(ctx, x, vxStart, step, vxLen, vein);
        if (island.id === 'ember_volcano') {
          px(ctx, x, vxStart + 4, step, Math.round(vxLen * 0.4), '#ffd000');
        }
      }

      // Dark pixel outline at bottom of cliff column
      px(ctx, x, bodyTop + bodyH, step, 4, OUTLINE);
    }

    // Hanging icicles on Frost Sanctuary or hanging vines on Ancient Forest
    if (island.id === 'frost_sanctuary') {
      for (let x = cx - halfW + 44; x < cx + halfW - 44; x += 44) {
        const t = 1 - Math.abs(x - cx) / halfW;
        const baseY = midY + Math.round(t * halfH) + Math.round(36 + Math.pow(t, 0.85) * 150);
        const len = 18 + Math.round(hash2d(x, 3, seed) * 26);
        for (let k = 0; k < len; k += 4) {
          const w = Math.max(4, Math.round(12 * (1 - k / len)));
          px(ctx, x - w / 2 - 2, baseY + k, w + 4, 4, OUTLINE);
          px(ctx, x - w / 2, baseY + k, w, 4, k < len * 0.45 ? '#dff4ff' : '#7ec4eb');
        }
      }
    } else if (island.id === 'ancient_forest') {
      for (let x = cx - halfW + 32; x < cx + halfW - 32; x += 36) {
        const t = 1 - Math.abs(x - cx) / halfW;
        const frontY = midY + Math.round(t * halfH) + 6;
        const vLen = 36 + Math.round(hash2d(x, 7, seed) * 70);
        px(ctx, x, frontY, 4, vLen, '#2d6e2d');
        px(ctx, x + 4, frontY + 8, 4, Math.max(8, vLen - 14), '#4ea843');
      }
    }

    // 2. Draw crisp pixel-art flat top plateau diamond
    for (let y = topY; y < topY + totalDiamondH; y += step) {
      const dy = Math.abs(y + step / 2 - midY);
      const halfSpan = Math.floor((1 - dy / halfH) * halfW);
      const startX = cx - Math.floor(halfSpan / step) * step;
      const endX = cx + Math.floor(halfSpan / step) * step;
      const rowW = Math.max(step, endX - startX);

      // Outer dark rim outline
      px(ctx, startX - step, y, step, step, OUTLINE);
      px(ctx, endX, y, step, step, OUTLINE);

      // Base flat ground fill
      px(ctx, startX, y, rowW, step, primary);

      // Subtle organic pixel patches across the plateau (still 100% flat!)
      for (let x = startX; x < endX; x += step) {
        const distFromEdge = Math.min(x - startX, endX - x);
        // Perimeter border ring shading (outer ~84px = ~3 perimeter tiles)
        if (distFromEdge < 56 || dy > halfH - 28) {
          if (distFromEdge < 14 || dy > halfH - 8) {
            px(ctx, x, y, step, step, edge);
          } else if (hash2d(x, y, seed + 2) > 0.45) {
            px(ctx, x, y, step, step, secondary);
          }
          continue;
        }

        // Gentle flat interior texture
        const n = hash2d(Math.floor(x / 12), Math.floor(y / 12), seed);
        if (n > 0.68) {
          px(ctx, x, y, step, step, secondary);
        } else if (n < 0.08) {
          px(ctx, x, y, step, step, accent);
        }

        // Tiny scattered flat meadow flowers / pebbles (non-blocking)
        const f = hash2d(x, y, seed + 19);
        if (island.id === 'dragon_haven' && f > 0.992) {
          px(ctx, x, y, step, step, f > 0.996 ? '#fff59d' : '#ffffff');
        } else if (island.id === 'breeding_isle' && f > 0.992) {
          px(ctx, x, y, step, step, '#fbcfe8');
        } else if (island.id === 'ember_volcano' && f > 0.99) {
          px(ctx, x, y, step, step, '#5c3c2e');
        } else if (island.id === 'dragon_treasury' && (Math.abs(x - cx) < 12 || Math.abs(y - midY) < 6)) {
          // Subtle golden inlay border lines on marble floor
          if (distFromEdge > 72 && distFromEdge < 84) {
            px(ctx, x, y, step, step, '#b08935');
          }
        }
      }
    }

    // Gold trim accent around Dragon Treasury plateau
    if (island.id === 'dragon_treasury') {
      for (let y = topY; y < topY + totalDiamondH; y += step) {
        const dy = Math.abs(y + step / 2 - midY);
        const halfSpan = Math.floor((1 - dy / halfH) * halfW);
        const startX = cx - Math.floor(halfSpan / step) * step;
        const endX = cx + Math.floor(halfSpan / step) * step;
        px(ctx, startX, y, step * 2, step, '#d9a441');
        px(ctx, endX - step * 2, y, step * 2, step, '#d9a441');
      }
    }

    registerTexture(scene, `plateau_${island.id}`, canvas);
  }

  private static generateAllDecor(scene: Phaser.Scene) {
    const builders: Record<DecorType, () => HTMLCanvasElement> = {
      wooden_cabin: () => this.drawWoodenCabin(),
      pond: () => this.drawPond('#4fa9e8', '#7cd0ff', true),
      frozen_pond: () => this.drawPond('#8ed8f8', '#dff6ff', false),
      round_tree: () => this.drawRoundTree('#2b6929', '#4ba342', '#74cf5e'),
      ancient_tree: () => this.drawAncientTree(),
      snow_pine: () => this.drawSnowPine(),
      flower_bush: () => this.drawFlowerBush(),
      pebble_rock: () => this.drawPebbleRock(),
      pink_crystal: () => this.drawCrystal('#a82499', '#e86ad8', '#ffb3f5'),
      purple_crystal: () => this.drawCrystal('#5e239d', '#9e4ce6', '#d8a6ff'),
      ice_crystal: () => this.drawCrystal('#348ac7', '#62b6e8', '#dff4ff'),
      cozy_nest: () => this.drawCozyNest(),
      waterfall_edge: () => this.drawWaterfallEdge(),
      golden_temple: () => this.drawGoldenTemple(),
      ruined_pillar: () => this.drawPillar('#a89870', '#d6c596', '#f2e4ba', true),
      gilded_pillar: () => this.drawPillar('#4c4359', '#d9a441', '#fde68a', false),
      arena_pillar: () => this.drawPillar('#787062', '#b9b09e', '#ded6c6', false),
      stone_stairs: () => this.drawStoneStairs(),
      volcano_crater: () => this.drawVolcanoCrater(),
      lava_pool: () => this.drawLavaPool(),
      obsidian_spike: () => this.drawObsidianSpike(),
      gear_forge: () => this.drawGearForge(),
      ice_peak: () => this.drawIcePeak(),
      vine_cluster: () => this.drawVineCluster(),
      herb_garden: () => this.drawHerbGarden(),
      arena_stand: () => this.drawArenaStand(),
      banner_red: () => this.drawBanner('#b91c1c', '#ef4444'),
      banner_blue: () => this.drawBanner('#1d4ed8', '#3b82f6'),
      airship_dock: () => this.drawAirshipDock(),
      wooden_mast: () => this.drawWoodenMast(),
      docked_airship: () => this.drawDockedAirship(),
      gold_gate: () => this.drawGoldGate(),
      gold_mound: () => this.drawGoldMound(),
      treasure_chest: () => this.drawTreasureChest(),
    };

    for (const [type, build] of Object.entries(builders)) {
      registerTexture(scene, `decor_${type}`, build());
    }
  }

  private static drawWoodenCabin(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(116, 110);
    px(ctx, 18, 86, 80, 12, 'rgba(0,0,0,0.3)');
    // Stone foundation
    px(ctx, 24, 74, 68, 16, OUTLINE);
    px(ctx, 27, 77, 62, 10, '#7c756c');
    // Walls
    px(ctx, 27, 42, 62, 34, OUTLINE);
    px(ctx, 30, 45, 36, 28, '#b87d4b');
    px(ctx, 66, 45, 20, 28, '#8f5d35');
    // Plank lines
    px(ctx, 30, 53, 56, 3, '#6e4526');
    px(ctx, 30, 63, 56, 3, '#6e4526');
    // Arched door
    px(ctx, 40, 54, 15, 22, OUTLINE);
    px(ctx, 43, 57, 9, 18, '#4a2c17');
    px(ctx, 49, 66, 3, 3, '#facc15');
    // Window
    px(ctx, 70, 50, 12, 12, OUTLINE);
    px(ctx, 73, 53, 6, 6, '#fde047');
    // Chimney
    px(ctx, 70, 12, 14, 24, OUTLINE);
    px(ctx, 73, 15, 8, 18, '#7c756c');
    // Shingled roof
    for (let i = 0; i < 16; i++) {
      const y = 16 + i * 2;
      const w = 20 + i * 5;
      const x = 58 - w / 2;
      px(ctx, x - 3, y, w + 6, 3, OUTLINE);
      px(ctx, x, y, w, 2, i % 2 === 0 ? '#8c4427' : '#ab5837');
    }
    return c;
  }

  private static drawPond(water: string, highlight: string, reeds: boolean): HTMLCanvasElement {
    const [c, ctx] = createCanvas(128, 68);
    px(ctx, 16, 20, 96, 32, OUTLINE);
    px(ctx, 26, 14, 76, 44, OUTLINE);
    px(ctx, 19, 23, 90, 26, '#6e6a63');
    px(ctx, 29, 17, 70, 38, '#878278');
    // Water body
    px(ctx, 24, 22, 80, 24, water);
    px(ctx, 34, 19, 60, 30, water);
    px(ctx, 34, 26, 22, 3, highlight);
    px(ctx, 64, 34, 20, 3, highlight);
    px(ctx, 48, 40, 14, 3, highlight);
    if (reeds) {
      px(ctx, 88, 6, 3, 20, '#3d7529');
      px(ctx, 94, 9, 3, 17, '#3d7529');
      px(ctx, 87, 3, 5, 6, '#6b4229');
      px(ctx, 93, 6, 5, 6, '#6b4229');
    }
    return c;
  }

  private static drawRoundTree(dark: string, mid: string, light: string): HTMLCanvasElement {
    const [c, ctx] = createCanvas(84, 98);
    px(ctx, 24, 84, 36, 8, 'rgba(0,0,0,0.28)');
    px(ctx, 34, 54, 16, 34, OUTLINE);
    px(ctx, 37, 57, 10, 28, '#75492b');
    px(ctx, 37, 57, 4, 28, '#96603b');
    // Layered canopy
    px(ctx, 12, 20, 60, 40, OUTLINE);
    px(ctx, 20, 10, 44, 54, OUTLINE);
    px(ctx, 15, 23, 54, 34, dark);
    px(ctx, 23, 13, 38, 44, dark);
    px(ctx, 18, 18, 46, 32, mid);
    px(ctx, 24, 13, 30, 20, light);
    px(ctx, 28, 16, 16, 8, shadeHex(light, 16));
    return c;
  }

  private static drawAncientTree(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(112, 120);
    px(ctx, 24, 104, 64, 10, 'rgba(0,0,0,0.32)');
    px(ctx, 40, 58, 32, 50, OUTLINE);
    px(ctx, 32, 96, 48, 12, OUTLINE);
    px(ctx, 43, 61, 26, 44, '#5c3c24');
    px(ctx, 46, 63, 10, 40, '#785032');
    px(ctx, 10, 18, 92, 46, OUTLINE);
    px(ctx, 22, 8, 68, 60, OUTLINE);
    px(ctx, 13, 21, 86, 40, '#234d28');
    px(ctx, 25, 11, 62, 50, '#2f6e33');
    px(ctx, 18, 18, 70, 30, '#418c44');
    px(ctx, 30, 14, 38, 16, '#64b862');
    px(ctx, 20, 58, 4, 20, '#56a34e');
    px(ctx, 86, 56, 4, 22, '#56a34e');
    return c;
  }

  private static drawSnowPine(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(72, 96);
    px(ctx, 20, 82, 32, 8, 'rgba(0,0,0,0.22)');
    px(ctx, 31, 66, 10, 20, OUTLINE);
    px(ctx, 33, 68, 6, 16, '#5c3c24');
    const tiers = [
      { y: 46, w: 48 },
      { y: 28, w: 38 },
      { y: 10, w: 26 },
    ];
    for (const t of tiers) {
      for (let i = 0; i < 10; i++) {
        const w = Math.max(6, Math.round((t.w * (i + 2)) / 11));
        const x = 36 - w / 2;
        px(ctx, x - 2, t.y + i * 2, w + 4, 3, OUTLINE);
        px(ctx, x, t.y + i * 2, w, 2, i < 4 ? '#e8f6ff' : '#2c6958');
      }
    }
    return c;
  }

  private static drawFlowerBush(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(58, 44);
    px(ctx, 8, 34, 42, 6, 'rgba(0,0,0,0.24)');
    px(ctx, 8, 12, 42, 24, OUTLINE);
    px(ctx, 16, 7, 26, 29, OUTLINE);
    px(ctx, 11, 15, 36, 18, '#2d6e2d');
    px(ctx, 19, 10, 20, 20, '#43963d');
    px(ctx, 19, 12, 14, 10, '#62bd53');
    px(ctx, 16, 18, 5, 5, '#ef4444');
    px(ctx, 31, 13, 5, 5, '#fde047');
    px(ctx, 37, 24, 5, 5, '#f472b6');
    px(ctx, 24, 24, 5, 5, '#c084fc');
    return c;
  }

  private static drawPebbleRock(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(58, 42);
    px(ctx, 8, 32, 40, 6, 'rgba(0,0,0,0.24)');
    px(ctx, 10, 16, 26, 18, OUTLINE);
    px(ctx, 13, 19, 20, 12, '#78736c');
    px(ctx, 16, 19, 12, 5, '#a39d94');
    px(ctx, 32, 21, 16, 13, OUTLINE);
    px(ctx, 35, 24, 10, 8, '#635f59');
    return c;
  }

  private static drawCrystal(dark: string, mid: string, light: string): HTMLCanvasElement {
    const [c, ctx] = createCanvas(64, 80);
    px(ctx, 14, 68, 36, 7, 'rgba(0,0,0,0.25)');
    px(ctx, 24, 10, 16, 60, OUTLINE);
    px(ctx, 29, 4, 6, 8, OUTLINE);
    px(ctx, 27, 13, 10, 54, mid);
    px(ctx, 27, 13, 5, 46, light);
    px(ctx, 32, 20, 5, 47, dark);
    px(ctx, 13, 34, 13, 34, OUTLINE);
    px(ctx, 16, 37, 7, 28, mid);
    px(ctx, 16, 37, 3, 20, light);
    px(ctx, 38, 40, 13, 28, OUTLINE);
    px(ctx, 41, 43, 7, 22, dark);
    return c;
  }

  private static drawCozyNest(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(64, 44);
    px(ctx, 10, 30, 44, 9, 'rgba(0,0,0,0.24)');
    px(ctx, 10, 12, 44, 22, OUTLINE);
    px(ctx, 13, 15, 38, 16, '#784f2a');
    px(ctx, 18, 15, 28, 10, '#a67442');
    px(ctx, 20, 18, 24, 7, '#4f3219');
    px(ctx, 22, 20, 20, 4, '#8ad9b8');
    return c;
  }

  private static drawWaterfallEdge(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(60, 80);
    px(ctx, 14, 12, 32, 60, OUTLINE);
    px(ctx, 17, 15, 26, 54, '#38bdf8');
    px(ctx, 22, 15, 8, 52, '#bae6fd');
    px(ctx, 36, 20, 5, 44, '#0284c7');
    px(ctx, 12, 62, 36, 10, '#e0f2fe');
    return c;
  }

  private static drawGoldenTemple(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(120, 114);
    px(ctx, 14, 96, 92, 10, 'rgba(0,0,0,0.3)');
    px(ctx, 16, 80, 88, 18, OUTLINE);
    px(ctx, 19, 83, 82, 12, '#c2b080');
    px(ctx, 24, 72, 72, 11, '#dfd0a3');
    for (const pxX of [24, 43, 67, 86]) {
      px(ctx, pxX, 38, 10, 36, OUTLINE);
      px(ctx, pxX + 3, 41, 4, 30, '#ede0b7');
    }
    px(ctx, 52, 46, 18, 26, '#362d20');
    for (let i = 0; i < 14; i++) {
      const w = 20 + i * 7;
      const x = 60 - w / 2;
      px(ctx, x - 3, 12 + i * 2, w + 6, 3, OUTLINE);
      px(ctx, x, 12 + i * 2, w, 2, i % 2 === 0 ? '#f5c542' : '#d99e26');
    }
    return c;
  }

  private static drawPillar(dark: string, mid: string, light: string, broken: boolean): HTMLCanvasElement {
    const [c, ctx] = createCanvas(46, 72);
    px(ctx, 10, 60, 26, 7, 'rgba(0,0,0,0.24)');
    const topY = broken ? 24 : 12;
    px(ctx, 13, 54, 20, 10, OUTLINE);
    px(ctx, 16, 57, 14, 5, dark);
    px(ctx, 15, topY, 16, 56 - topY, OUTLINE);
    px(ctx, 18, topY + 3, 10, 50 - topY, mid);
    px(ctx, 18, topY + 3, 5, 48 - topY, light);
    if (!broken) {
      px(ctx, 13, 10, 20, 7, OUTLINE);
      px(ctx, 16, 12, 14, 3, light);
    }
    return c;
  }

  private static drawStoneStairs(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(72, 52);
    for (let s = 0; s < 5; s++) {
      const y = 10 + s * 7;
      px(ctx, 12 - s * 2, y, 48 + s * 4, 9, OUTLINE);
      px(ctx, 15 - s * 2, y + 2, 42 + s * 4, 5, s % 2 === 0 ? '#dfd0a3' : '#c2b080');
    }
    return c;
  }

  /**
   * Towering erupting central volcano matching reference 02_ember_volcano_flat_desktop.jpg
   */
  private static drawVolcanoCrater(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(260, 170);
    px(ctx, 14, 142, 232, 18, 'rgba(0,0,0,0.35)');
    // Main volcanic mountain slope
    for (let i = 0; i < 60; i++) {
      const y = 28 + i * 2;
      const w = 68 + i * 2.9;
      const x = 130 - w / 2;
      px(ctx, x - 3, y, w + 6, 3, OUTLINE);
      px(ctx, x, y, w / 2, 2, i < 18 ? '#47363e' : '#32252b');
      px(ctx, 130, y, w / 2, 2, i < 18 ? '#36272e' : '#21181c');
    }
    // Glowing crater mouth
    px(ctx, 90, 22, 80, 16, OUTLINE);
    px(ctx, 94, 25, 72, 10, '#ff5500');
    px(ctx, 104, 26, 52, 6, '#ffb700');
    px(ctx, 114, 27, 32, 4, '#fff078');
    // Rising smoke cloud puffs
    px(ctx, 106, 6, 48, 12, 'rgba(130, 112, 126, 0.55)');
    px(ctx, 118, 0, 30, 10, 'rgba(155, 138, 148, 0.45)');
    // Twin glowing lava rivers cascading down slopes
    const leftRiver = [
      [110, 38, 8, 18],
      [102, 54, 10, 22],
      [92, 74, 12, 24],
      [78, 96, 14, 26],
      [62, 120, 18, 22],
    ];
    const rightRiver = [
      [142, 38, 8, 20],
      [150, 56, 10, 22],
      [162, 76, 12, 24],
      [174, 98, 14, 24],
      [186, 120, 18, 22],
    ];
    for (const [rx, ry, rw, rh] of [...leftRiver, ...rightRiver]) {
      px(ctx, rx - 2, ry, rw + 4, rh, OUTLINE);
      px(ctx, rx, ry, rw, rh, '#ff5500');
      px(ctx, rx + 2, ry + 2, Math.max(4, rw - 4), rh - 4, '#ffb700');
    }
    return c;
  }

  private static drawLavaPool(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(112, 58);
    px(ctx, 10, 12, 92, 32, OUTLINE);
    px(ctx, 14, 16, 84, 24, '#3d2a2e');
    px(ctx, 20, 19, 72, 18, '#ff5500');
    px(ctx, 30, 22, 48, 10, '#ff9900');
    px(ctx, 42, 24, 24, 6, '#ffe14d');
    return c;
  }

  private static drawObsidianSpike(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(58, 88);
    px(ctx, 12, 74, 34, 8, 'rgba(0,0,0,0.34)');
    for (let i = 0; i < 32; i++) {
      const w = 4 + Math.floor(i * 1.1);
      const x = 29 - w / 2;
      px(ctx, x - 3, 10 + i * 2, w + 6, 3, OUTLINE);
      px(ctx, x, 10 + i * 2, Math.ceil(w / 2), 2, '#3a2f47');
      px(ctx, 29, 10 + i * 2, Math.floor(w / 2), 2, '#1c1722');
    }
    px(ctx, 20, 68, 18, 5, '#ff6a00');
    return c;
  }

  private static drawGearForge(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(104, 96);
    px(ctx, 14, 80, 76, 10, 'rgba(0,0,0,0.34)');
    // Brass gear wheel
    px(ctx, 56, 12, 32, 32, OUTLINE);
    px(ctx, 60, 16, 24, 24, '#b88440');
    px(ctx, 68, 24, 8, 8, '#382a20');
    px(ctx, 52, 24, 40, 8, '#d9a441');
    px(ctx, 68, 8, 8, 40, '#d9a441');
    // Stone furnace
    px(ctx, 18, 34, 54, 48, OUTLINE);
    px(ctx, 22, 38, 46, 40, '#595154');
    px(ctx, 24, 40, 20, 36, '#756c70');
    // Glowing fire mouth
    px(ctx, 30, 54, 22, 22, OUTLINE);
    px(ctx, 33, 57, 16, 16, '#ff6a00');
    px(ctx, 36, 62, 10, 9, '#ffd000');
    // Chimney
    px(ctx, 28, 16, 14, 20, OUTLINE);
    px(ctx, 31, 19, 8, 14, '#40393b');
    return c;
  }

  private static drawIcePeak(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(108, 104);
    px(ctx, 14, 88, 80, 10, 'rgba(0,0,0,0.18)');
    for (let i = 0; i < 38; i++) {
      const w = 8 + i * 2.1;
      const x = 54 - w / 2;
      px(ctx, x - 3, 12 + i * 2, w + 6, 3, OUTLINE);
      px(ctx, x, 12 + i * 2, w / 2, 2, '#d6f0ff');
      px(ctx, 54, 12 + i * 2, w / 2, 2, '#62b6e8');
    }
    px(ctx, 48, 18, 8, 24, '#ffffff');
    return c;
  }

  private static drawVineCluster(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(64, 64);
    px(ctx, 10, 10, 44, 24, OUTLINE);
    px(ctx, 13, 13, 38, 18, '#367534');
    px(ctx, 18, 15, 28, 10, '#53a64e');
    px(ctx, 18, 32, 5, 22, '#2d632b');
    px(ctx, 31, 32, 5, 28, '#3d823a');
    px(ctx, 42, 32, 5, 18, '#2d632b');
    return c;
  }

  private static drawHerbGarden(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(84, 52);
    px(ctx, 10, 18, 64, 26, OUTLINE);
    px(ctx, 13, 21, 58, 20, '#5c3c24');
    px(ctx, 18, 24, 48, 14, '#412817');
    for (let x = 22; x <= 58; x += 12) {
      px(ctx, x, 14, 8, 14, '#4ade80');
      px(ctx, x + 2, 11, 5, 5, '#bef264');
    }
    return c;
  }

  private static drawArenaStand(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(116, 84);
    px(ctx, 10, 68, 96, 10, 'rgba(0,0,0,0.25)');
    for (let row = 0; row < 5; row++) {
      const y = 56 - row * 9;
      px(ctx, 12 + row * 3, y, 92 - row * 6, 11, OUTLINE);
      px(ctx, 15 + row * 3, y + 2, 86 - row * 6, 7, row % 2 === 0 ? '#b9b09e' : '#9c9382');
    }
    return c;
  }

  private static drawBanner(dark: string, bright: string): HTMLCanvasElement {
    const [c, ctx] = createCanvas(42, 76);
    px(ctx, 18, 8, 6, 62, OUTLINE);
    px(ctx, 20, 10, 2, 58, '#a67c52');
    px(ctx, 24, 12, 16, 24, OUTLINE);
    px(ctx, 24, 15, 13, 18, bright);
    px(ctx, 29, 17, 5, 14, dark);
    return c;
  }

  private static drawAirshipDock(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(98, 60);
    px(ctx, 10, 28, 78, 22, OUTLINE);
    px(ctx, 13, 31, 72, 16, '#9c6f44');
    for (let x = 18; x < 80; x += 10) {
      px(ctx, x, 31, 3, 16, '#6b4928');
    }
    px(ctx, 18, 18, 8, 18, OUTLINE);
    px(ctx, 20, 20, 4, 14, '#c29361');
    px(ctx, 72, 18, 8, 18, OUTLINE);
    px(ctx, 74, 20, 4, 14, '#c29361');
    return c;
  }

  private static drawWoodenMast(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(58, 92);
    px(ctx, 24, 10, 8, 74, OUTLINE);
    px(ctx, 26, 12, 4, 70, '#8f5d35');
    px(ctx, 10, 22, 36, 6, OUTLINE);
    px(ctx, 13, 28, 30, 30, OUTLINE);
    px(ctx, 16, 31, 24, 24, '#f1e7d0');
    px(ctx, 23, 36, 10, 14, '#dc2626');
    return c;
  }

  private static drawDockedAirship(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(128, 104);
    px(ctx, 22, 8, 84, 42, OUTLINE);
    px(ctx, 14, 16, 100, 26, OUTLINE);
    px(ctx, 25, 11, 78, 36, '#e3c79b');
    px(ctx, 17, 19, 94, 20, '#f5deb3');
    px(ctx, 28, 16, 72, 8, '#fff5db');
    px(ctx, 44, 11, 8, 36, '#b91c1c');
    px(ctx, 74, 11, 8, 36, '#b91c1c');
    px(ctx, 38, 50, 3, 18, '#4a331e');
    px(ctx, 86, 50, 3, 18, '#4a331e');
    px(ctx, 30, 66, 68, 24, OUTLINE);
    px(ctx, 33, 69, 62, 18, '#8f5d35');
    px(ctx, 38, 74, 52, 6, '#b57b4a');
    return c;
  }

  private static drawGoldGate(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(114, 104);
    px(ctx, 14, 88, 86, 10, 'rgba(0,0,0,0.34)');
    px(ctx, 18, 26, 18, 64, OUTLINE);
    px(ctx, 21, 29, 12, 58, '#d9a441');
    px(ctx, 78, 26, 18, 64, OUTLINE);
    px(ctx, 81, 29, 12, 58, '#d9a441');
    px(ctx, 16, 12, 82, 18, OUTLINE);
    px(ctx, 19, 15, 76, 12, '#f5c542');
    px(ctx, 48, 6, 18, 10, '#fde047');
    px(ctx, 36, 30, 42, 58, '#221d2b');
    px(ctx, 44, 38, 26, 50, '#342c40');
    return c;
  }

  private static drawGoldMound(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(78, 52);
    px(ctx, 10, 40, 58, 7, 'rgba(0,0,0,0.28)');
    px(ctx, 12, 20, 54, 24, OUTLINE);
    px(ctx, 24, 12, 30, 30, OUTLINE);
    px(ctx, 15, 23, 48, 18, '#d99e26');
    px(ctx, 27, 15, 24, 24, '#f5c542');
    px(ctx, 32, 18, 12, 8, '#fef08a');
    px(ctx, 20, 28, 5, 5, '#ef4444');
    px(ctx, 48, 26, 5, 5, '#38bdf8');
    return c;
  }

  private static drawTreasureChest(): HTMLCanvasElement {
    const [c, ctx] = createCanvas(58, 48);
    px(ctx, 10, 36, 38, 7, 'rgba(0,0,0,0.28)');
    px(ctx, 10, 14, 38, 26, OUTLINE);
    px(ctx, 13, 17, 32, 20, '#8f5d35');
    px(ctx, 13, 17, 32, 5, '#f5c542');
    px(ctx, 13, 27, 32, 3, '#d9a441');
    px(ctx, 25, 22, 8, 8, '#fde047');
    return c;
  }

  private static generateClouds(scene: Phaser.Scene) {
    const configs = [
      { w: 180, h: 68 },
      { w: 240, h: 80 },
      { w: 140, h: 56 },
    ];
    configs.forEach((s, idx) => {
      const [canvas, ctx] = createCanvas(s.w, s.h);
      const step = 4;
      // Stepped pixel clouds matching reference 01 & 03
      px(ctx, s.w * 0.1, s.h * 0.55, s.w * 0.8, s.h * 0.3, '#cfe6f7');
      px(ctx, s.w * 0.16, s.h * 0.3, s.w * 0.42, s.h * 0.5, '#ffffff');
      px(ctx, s.w * 0.42, s.h * 0.16, s.w * 0.34, s.h * 0.62, '#ffffff');
      px(ctx, s.w * 0.65, s.h * 0.38, s.w * 0.24, s.h * 0.4, '#ffffff');
      px(ctx, s.w * 0.06, s.h * 0.68, s.w * 0.88, step * 2, '#eef7ff');
      registerTexture(scene, `cloud_${idx}`, canvas);
    });
  }

  private static generateParticles(scene: Phaser.Scene) {
    const [dot, dCtx] = createCanvas(6, 6);
    px(dCtx, 1, 1, 4, 4, '#ffffff');
    registerTexture(scene, 'particle_dot', dot);

    const [spk, sCtx] = createCanvas(10, 10);
    px(sCtx, 4, 0, 2, 10, '#ffffff');
    px(sCtx, 0, 4, 10, 2, '#ffffff');
    registerTexture(scene, 'particle_sparkle', spk);
  }
}
