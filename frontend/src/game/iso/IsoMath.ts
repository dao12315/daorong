import Phaser from 'phaser';
import { TILE_HEIGHT, TILE_WIDTH } from '../../config/islands.config';

export interface GridCoord {
  gridX: number;
  gridY: number;
}

export interface WorldCoord {
  worldX: number;
  worldY: number;
}

export interface ScreenCoord {
  screenX: number;
  screenY: number;
}

/**
 * 3-layer Isometric coordinate helper:
 * Grid (tile indices) <-> World (Phaser world pixels) <-> Screen (canvas viewport pixels)
 */
export const IsoMath = {
  tileWidth: TILE_WIDTH,
  tileHeight: TILE_HEIGHT,

  gridToWorld(gridX: number, gridY: number): WorldCoord {
    const halfW = TILE_WIDTH / 2;
    const halfH = TILE_HEIGHT / 2;
    return {
      worldX: (gridX - gridY) * halfW,
      worldY: (gridX + gridY) * halfH,
    };
  },

  worldToGrid(worldX: number, worldY: number): GridCoord {
    const halfW = TILE_WIDTH / 2;
    const halfH = TILE_HEIGHT / 2;
    const gx = (worldX / halfW + worldY / halfH) / 2;
    const gy = (worldY / halfH - worldX / halfW) / 2;
    return {
      gridX: Math.round(gx),
      gridY: Math.round(gy),
    };
  },

  worldToScreen(
    worldX: number,
    worldY: number,
    camera: Phaser.Cameras.Scene2D.Camera
  ): ScreenCoord {
    const screenX = (worldX - camera.scrollX - camera.width / 2) * camera.zoom + camera.width / 2;
    const screenY = (worldY - camera.scrollY - camera.height / 2) * camera.zoom + camera.height / 2;
    return { screenX, screenY };
  },

  screenToWorld(
    screenX: number,
    screenY: number,
    camera: Phaser.Cameras.Scene2D.Camera
  ): WorldCoord {
    const worldPoint = camera.getWorldPoint(screenX, screenY);
    return {
      worldX: worldPoint.x,
      worldY: worldPoint.y,
    };
  },

  computeDepth(gridX: number, gridY: number, layerOffset = 0): number {
    return (gridX + gridY) * 10 + layerOffset;
  },
};
