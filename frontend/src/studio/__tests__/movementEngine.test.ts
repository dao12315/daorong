import { describe, expect, it } from 'vitest';
import { ISLANDS_BY_ID } from '../../config/islands.config';
import { IslandGrid } from '../../game/iso/IslandGrid';
import { MovementEngine } from '../../runtime/MovementEngine';
import { DEFAULT_MOVEMENT_CONFIG } from '../storage/seedData';

describe('M5: Movement Engine & IslandGrid Obstacles', () => {
  it('blocks perimeter tiles and custom obstacle tiles', () => {
    const grid = new IslandGrid(ISLANDS_BY_ID.dragon_haven, {
      islandId: 'dragon_haven',
      walkableMinX: 3,
      walkableMaxX: 14,
      walkableMinY: 3,
      walkableMaxY: 14,
      blockedTiles: [{ gridX: 8, gridY: 8 }],
      spawns: [],
      behaviorModifiers: { activityMultiplier: 1, allowFlying: true },
    });

    expect(grid.isWalkable(1, 1)).toBe(false); // perimeter
    expect(grid.isWalkable(8, 8)).toBe(false); // custom obstacle
    expect(grid.isWalkable(5, 5)).toBe(true); // inner ground
  });

  it('moves toward target in grid space and updates facingLeft', () => {
    const grid = new IslandGrid(ISLANDS_BY_ID.dragon_haven);
    const engine = new MovementEngine(5, 8, DEFAULT_MOVEMENT_CONFIG);
    engine.moveTo(9, 8, grid, 'walk');

    for (let i = 0; i < 60; i++) {
      engine.update(0.1, grid);
    }

    expect(Math.round(engine.gx)).toBe(9);
    expect(Math.round(engine.gy)).toBe(8);
    expect(engine.hasDestination).toBe(false);
    expect(engine.facingLeft).toBe(false); // dx > 0 -> worldX increases -> facing right
  });

  it('never walks onto blocked obstacle tiles', () => {
    const grid = new IslandGrid(ISLANDS_BY_ID.dragon_haven, {
      islandId: 'dragon_haven',
      walkableMinX: 3,
      walkableMaxX: 14,
      walkableMinY: 3,
      walkableMaxY: 14,
      blockedTiles: [{ gridX: 7, gridY: 8 }],
      spawns: [],
      behaviorModifiers: { activityMultiplier: 1, allowFlying: true },
    });

    const engine = new MovementEngine(6, 8, DEFAULT_MOVEMENT_CONFIG);
    engine.moveTo(8, 8, grid, 'walk');
    for (let i = 0; i < 30; i++) {
      engine.update(0.1, grid);
      expect(
        Math.round(engine.gx) === 7 && Math.round(engine.gy) === 8
      ).toBe(false);
    }
  });
});
