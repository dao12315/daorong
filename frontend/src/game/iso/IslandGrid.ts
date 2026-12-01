import {
  DecorPlacement,
  GRID_SIZE,
  IslandConfig,
  WALKABLE_MAX,
  WALKABLE_MIN,
} from '../../config/islands.config';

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

  constructor(config: IslandConfig) {
    this.tiles = Array.from({ length: GRID_SIZE }, (_, gridX) =>
      Array.from({ length: GRID_SIZE }, (__, gridY) => {
        const isInner =
          gridX >= WALKABLE_MIN &&
          gridX <= WALKABLE_MAX &&
          gridY >= WALKABLE_MIN &&
          gridY <= WALKABLE_MAX;

        const tile: IslandTile = {
          gridX,
          gridY,
          zone: isInner ? 'WALKABLE_GROUND' : 'PERIMETER_DECOR',
          hasDecor: false,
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
    const tile = this.getTile(gridX, gridY);
    return tile?.zone === 'WALKABLE_GROUND';
  }

  /**
   * Extension hook for Phase 2: returns a random unobstructed flat tile inside the island center.
   */
  public getRandomWalkableTile(): { gridX: number; gridY: number } {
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
