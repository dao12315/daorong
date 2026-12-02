import type { IslandGrid } from '../game/iso/IslandGrid';
import type { MovementConfig } from './types';

export type MovementMode = 'walk' | 'run' | 'fly';

export interface NeighborPosition {
  id: string;
  gx: number;
  gy: number;
}

export class MovementEngine {
  public gx: number;
  public gy: number;
  public targetGx: number;
  public targetGy: number;
  public hasDestination = false;
  public currentSpeed = 0;
  public mode: MovementMode = 'walk';
  public facingLeft = false;

  private config: MovementConfig;

  constructor(startGx: number, startGy: number, config: MovementConfig) {
    this.gx = startGx;
    this.gy = startGy;
    this.targetGx = startGx;
    this.targetGy = startGy;
    this.config = config;
  }

  public updateConfig(config: MovementConfig) {
    this.config = config;
  }

  public moveTo(gx: number, gy: number, grid: IslandGrid, mode: MovementMode = 'walk') {
    const clamped = grid.getNearestWalkableTile(gx, gy);
    this.targetGx = clamped.gridX;
    this.targetGy = clamped.gridY;
    this.mode = mode === 'fly' && !this.config.canFly ? 'walk' : mode;
    this.hasDestination = true;
  }

  public stop() {
    this.hasDestination = false;
  }

  public setPosition(gx: number, gy: number, grid: IslandGrid) {
    const clamped = grid.getNearestWalkableTile(gx, gy);
    this.gx = clamped.gridX;
    this.gy = clamped.gridY;
    this.targetGx = clamped.gridX;
    this.targetGy = clamped.gridY;
    this.hasDestination = false;
    this.currentSpeed = 0;
  }

  public pickWanderDestination(grid: IslandGrid, mode: MovementMode = 'walk'): boolean {
    const radius = Math.max(1, this.config.wanderRadius || 5);
    for (let attempt = 0; attempt < 14; attempt++) {
      const tile = grid.getRandomWalkableTile();
      const dist = Math.hypot(tile.gridX - this.gx, tile.gridY - this.gy);
      if (dist >= 1.5 && dist <= radius + 2) {
        this.moveTo(tile.gridX, tile.gridY, grid, mode);
        return true;
      }
    }
    const fallback = grid.getRandomWalkableTile();
    this.moveTo(fallback.gridX, fallback.gridY, grid, mode);
    return true;
  }

  public getTargetSpeed(): number {
    if (!this.hasDestination) return 0;
    if (this.mode === 'fly') return this.config.flySpeed;
    if (this.mode === 'run') return this.config.runSpeed;
    return this.config.walkSpeed;
  }

  /**
   * Advances movement in continuous Isometric Grid space (gx, gy).
   * Returns true if the entity is actively moving.
   */
  public update(
    dtSec: number,
    grid: IslandGrid,
    neighbors: NeighborPosition[] = [],
    enableCollision = true
  ): boolean {
    const targetSpeed = this.getTargetSpeed();
    const rate = targetSpeed > this.currentSpeed ? this.config.acceleration : this.config.deceleration;
    const blend = Math.min(1, Math.max(0.05, rate * dtSec));
    this.currentSpeed = this.currentSpeed + (targetSpeed - this.currentSpeed) * blend;

    if (!this.hasDestination || this.currentSpeed < 0.02) {
      if (!this.hasDestination) this.currentSpeed = 0;
      return false;
    }

    const dx = this.targetGx - this.gx;
    const dy = this.targetGy - this.gy;
    const dist = Math.hypot(dx, dy);

    if (dist <= Math.max(0.08, this.currentSpeed * dtSec)) {
      this.gx = this.targetGx;
      this.gy = this.targetGy;
      this.hasDestination = false;
      this.currentSpeed = 0;
      return false;
    }

    let dirX = dx / dist;
    let dirY = dy / dist;

    // Soft separation from other dragons when collision is enabled
    if (enableCollision && neighbors.length > 0) {
      let sepX = 0;
      let sepY = 0;
      for (const n of neighbors) {
        const ndx = this.gx - n.gx;
        const ndy = this.gy - n.gy;
        const ndist = Math.hypot(ndx, ndy);
        if (ndist > 0.001 && ndist < 1.15) {
          const push = (1.15 - ndist) / 1.15;
          sepX += (ndx / ndist) * push * 0.85;
          sepY += (ndy / ndist) * push * 0.85;
        }
      }
      if (sepX !== 0 || sepY !== 0) {
        const combinedX = dirX + sepX;
        const combinedY = dirY + sepY;
        const len = Math.hypot(combinedX, combinedY) || 1;
        dirX = combinedX / len;
        dirY = combinedY / len;
      }
    }

    const step = this.currentSpeed * dtSec;
    const nextGx = this.gx + dirX * step;
    const nextGy = this.gy + dirY * step;

    const canStepBoth =
      !this.config.avoidObstacles || grid.isWalkable(Math.round(nextGx), Math.round(nextGy));

    if (canStepBoth) {
      this.gx = nextGx;
      this.gy = nextGy;
    } else {
      // Axis-sliding obstacle avoidance
      const canStepX = grid.isWalkable(Math.round(nextGx), Math.round(this.gy));
      const canStepY = grid.isWalkable(Math.round(this.gx), Math.round(nextGy));
      if (canStepX) {
        this.gx = nextGx;
      } else if (canStepY) {
        this.gy = nextGy;
      } else {
        // Blocked completely -> stop and let behavior pick another target
        this.hasDestination = false;
        this.currentSpeed = 0;
        return false;
      }
    }

    // Isometric screen-X direction: worldX = (gx - gy) * halfW
    if (Math.abs(dirX - dirY) > 0.01) {
      this.facingLeft = dirX - dirY < 0;
    }

    return true;
  }
}
