import {
  DecorPlacement,
  GRID_SIZE,
  IslandConfig,
  WALKABLE_MAX,
  WALKABLE_MIN,
} from '../../config/islands.config';
import type { IslandStudioConfig } from '../../runtime/types';

export type TileZone = 'WALKABLE_GROUND' | 'PERIMETER_DECOR';

export interface IslandTile {
  gridX: number;
  gridY: number;
  zone: TileZone;
  hasDecor: boolean;
}

export interface PerimeterPOI {
  gridX: number;
  gridY: number;
  kind: string;
  decorType: string;
}

/**
 * Manages the 18x18 isometric diamond island grid:
 * - Outer 3-tile ring: PERIMETER_DECOR (blocked, holds trees, structures, cliffs, POIs)
 * - Inner 12x12 area: WALKABLE_GROUND (100% flat & unobstructed for Phase 2 dragons)
 */
export class IslandGrid {
  public readonly size = GRID_SIZE;
  private readonly tiles: IslandTile[][];
  private readonly walkableTiles: IslandTile[] = [];
  private readonly perimeterPOIs: PerimeterPOI[] = [];
  private readonly blockedSet = new Set<string>();

  constructor(config: IslandConfig, studioOverride?: IslandStudioConfig) {
    const minX = studioOverride?.walkableMinX ?? WALKABLE_MIN;
    const maxX = studioOverride?.walkableMaxX ?? WALKABLE_MAX;
    const minY = studioOverride?.walkableMinY ?? WALKABLE_MIN;
    const maxY = studioOverride?.walkableMaxY ?? WALKABLE_MAX;

    if (studioOverride?.blockedTiles) {
      for (const b of studioOverride.blockedTiles) {
        this.blockedSet.add(`${b.gridX},${b.gridY}`);
      }
    }

    this.tiles = Array.from({ length: GRID_SIZE }, (_, gridX) =>
      Array.from({ length: GRID_SIZE }, (__, gridY) => {
        const inWalkableBox =
          gridX >= minX && gridX <= maxX && gridY >= minY && gridY <= maxY;
        const isBlocked = this.blockedSet.has(`${gridX},${gridY}`);
        const isInner = inWalkableBox && !isBlocked;

        const tile: IslandTile = {
          gridX,
          gridY,
          zone: isInner ? 'WALKABLE_GROUND' : 'PERIMETER_DECOR',
          hasDecor: isBlocked,
        };
        if (isInner) {
          this.walkableTiles.push(tile);
        }
        return tile;
      })
    );

    this.registerPerimeterDecor(config.perimeterDecor);
  }

  private registerPerimeterDecor(placements: DecorPlacement[]) {
    for (const item of placements) {
      if (!this.inBounds(item.gridX, item.gridY)) continue;
      // Enforce Phase 1 rule: never place decor in the inner flat walkable area
      if (this.isWalkable(item.gridX, item.gridY)) continue;

      this.tiles[item.gridX][item.gridY].hasDecor = true;
      if (item.poiKind) {
        this.perimeterPOIs.push({
          gridX: item.gridX,
          gridY: item.gridY,
          kind: item.poiKind,
          decorType: item.type,
        });
      }
    }
  }

  public inBounds(gridX: number, gridY: number): boolean {
    return gridX >= 0 && gridX < this.size && gridY >= 0 && gridY < this.size;
  }

  public getTile(gridX: number, gridY: number): IslandTile | null {
    if (!this.inBounds(gridX, gridY)) return null;
    return this.tiles[gridX][gridY];
  }

  /**
   * Extension hook for Phase 2: check if a grid tile is valid walkable ground.
   */
  public isWalkable(gridX: number, gridY: number): boolean {
    if (this.blockedSet.has(`${gridX},${gridY}`)) return false;
    const tile = this.getTile(gridX, gridY);
    return tile?.zone === 'WALKABLE_GROUND';
  }

  public getNearestWalkableTile(gridX: number, gridY: number): { gridX: number; gridY: number } {
    if (this.isWalkable(Math.round(gridX), Math.round(gridY))) {
      return { gridX: Math.round(gridX), gridY: Math.round(gridY) };
    }
    let best = this.walkableTiles[0] ?? { gridX: 8, gridY: 8 };
    let bestDist = Infinity;
    for (const t of this.walkableTiles) {
      const d = Math.hypot(t.gridX - gridX, t.gridY - gridY);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return { gridX: best.gridX, gridY: best.gridY };
  }

  /**
   * Extension hook for Phase 2: returns a random unobstructed flat tile inside the island center.
   */
  public getRandomWalkableTile(): { gridX: number; gridY: number } {
    if (this.walkableTiles.length === 0) return { gridX: 8, gridY: 8 };
    const idx = Math.floor(Math.random() * this.walkableTiles.length);
    const picked = this.walkableTiles[idx];
    return { gridX: picked.gridX, gridY: picked.gridY };
  }

  /**
   * Extension hook for Phase 2: returns interactive POI coordinates along the perimeter ring.
   */
  public getPerimeterPOIs(): PerimeterPOI[] {
    return [...this.perimeterPOIs];
  }

  public getAllTiles(): IslandTile[] {
    return this.tiles.flat();
  }
}
