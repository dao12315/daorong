import Phaser from 'phaser';
import { IsoMath } from '../iso/IsoMath';
import { IslandGrid } from '../iso/IslandGrid';
import { EventBus, GAME_EVENTS, PeacefulDragonState } from '../EventBus';

export class PeacefulDragon {
  public readonly name = 'Ember';
  public state: PeacefulDragonState = 'WALK';
  public hunger = 78; // 0..100

  private scene: Phaser.Scene;
  private grid: IslandGrid;
  private container: Phaser.GameObjects.Container;
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse;
  private moodBadge: Phaser.GameObjects.Text;

  private gx: number;
  private gy: number;
  private targetGx: number;
  private targetGy: number;
  private hasDestination = false;

  private elevation = 0;
  private stateTimer = 7;
  private badgeTimer = 0;
  private hungerTickTimer = 0;

  constructor(
    scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
    grid: IslandGrid,
    startGx = 8,
    startGy = 8
  ) {
    this.scene = scene;
    this.grid = grid;
    this.gx = startGx;
    this.gy = startGy;
    this.targetGx = startGx;
    this.targetGy = startGy;

    this.ensureAnimations();

    this.container = scene.add.container(0, 0);
    layer.add(this.container);

    // Soft elliptical ground shadow
    this.shadow = scene.add.ellipse(0, 4, 52, 22, 0x0f172a, 0.28);
    this.container.add(this.shadow);

    // Main animated pixel-art dragon sprite (192x192 cell, bottom-feet near y=174/192 = 0.906)
    this.sprite = scene.add.sprite(0, 2, 'fire_dragon_sheet', 0);
    this.sprite.setOrigin(0.5, 0.91);
    this.sprite.setScale(0.56);
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      if (this.state === 'HUNGRY') {
        this.feed();
      } else {
        this.spawnFloatingEmoji('♥', '#f472b6');
        this.setState('FULL', 5.5);
      }
    });
    this.container.add(this.sprite);

    this.moodBadge = scene.add
      .text(0, -82, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '14px',
        color: '#fef08a',
        stroke: '#1b1622',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.container.add(this.moodBadge);

    this.setState('WALK', 7.5);
    this.pickRandomDestination();
    this.syncPosition();
  }

  private ensureAnimations() {
    const anims = this.scene.anims;
    const defs: Array<{ key: string; frames: number[]; frameRate: number }> = [
      { key: 'fire_dragon_walk', frames: [0, 1, 2, 1], frameRate: 4.2 },
      { key: 'fire_dragon_fly', frames: [3, 4, 5, 4], frameRate: 5.0 },
      { key: 'fire_dragon_hungry', frames: [6, 7, 8, 7], frameRate: 2.4 },
      { key: 'fire_dragon_full', frames: [9, 10, 11, 10], frameRate: 2.2 },
    ];

    for (const def of defs) {
      if (anims.exists(def.key)) continue;
      anims.create({
        key: def.key,
        frames: anims.generateFrameNumbers('fire_dragon_sheet', { frames: def.frames }),
        frameRate: def.frameRate,
        repeat: -1,
      });
    }
  }

  public setState(nextState: PeacefulDragonState, durationSec?: number) {
    this.state = nextState;

    if (nextState === 'WALK') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.5, 10.5);
      this.sprite.play('fire_dragon_walk', true);
      this.moodBadge.setText('');
      this.pickRandomDestination();
    } else if (nextState === 'FLY') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.0, 9.5);
      this.sprite.play('fire_dragon_fly', true);
      this.moodBadge.setText('');
      this.pickRandomDestination();
    } else if (nextState === 'HUNGRY') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.0, 9.0);
      this.hunger = Math.min(this.hunger, 22);
      this.hasDestination = false;
      this.sprite.play('fire_dragon_hungry', true);
      this.moodBadge.setText('🍓?');
    } else {
      // FULL
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(5.5, 8.5);
      this.hunger = Math.max(this.hunger, 92);
      this.hasDestination = false;
      this.sprite.play('fire_dragon_full', true);
      this.moodBadge.setText('✨');
    }

    this.emitStatus();
  }

  public feed() {
    this.hunger = 100;
    this.spawnFloatingEmoji('🍓 +No!', '#fde047');
    this.setState('FULL', 7.0);
  }

  private emitStatus() {
    EventBus.emit(GAME_EVENTS.DRAGON_STATUS_UPDATE, {
      name: this.name,
      state: this.state,
      hunger: Math.round(this.hunger),
    });
  }

  private spawnFloatingEmoji(text: string, color: string) {
    const { worldX, worldY } = IsoMath.gridToWorld(this.gx, this.gy);
    const floater = this.scene.add
      .text(worldX, worldY - 82 - this.elevation, text, {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '13px',
        color,
        stroke: '#1b1622',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(2500);

    this.scene.tweens.add({
      targets: floater,
      y: floater.y - 34,
      alpha: 0,
      duration: 1300,
      ease: 'Sine.easeOut',
      onComplete: () => floater.destroy(),
    });
  }

  private pickRandomDestination() {
    for (let attempt = 0; attempt < 12; attempt++) {
      const tile = this.grid.getRandomWalkableTile();
      const dist = Math.hypot(tile.gridX - this.gx, tile.gridY - this.gy);
      if (dist >= 2.2) {
        this.targetGx = tile.gridX;
        this.targetGy = tile.gridY;
        this.hasDestination = true;
        return;
      }
    }
    this.hasDestination = false;
  }

  private chooseNextPeacefulState() {
    if (this.hunger <= 30) {
      this.setState('HUNGRY');
      return;
    }

    const roll = Math.random();
    if (this.state === 'HUNGRY') {
      // Gently resume strolling even if waiting calmly
      this.setState(roll < 0.6 ? 'WALK' : 'FLY');
      return;
    }

    if (roll < 0.46) {
      this.setState('WALK');
    } else if (roll < 0.78) {
      this.setState('FLY');
    } else if (this.hunger >= 60) {
      this.setState('FULL');
    } else {
      this.setState('HUNGRY');
    }
  }

  public update(time: number, deltaMs: number) {
    const dt = deltaMs / 1000;
    this.stateTimer -= dt;
    this.badgeTimer += dt;
    this.hungerTickTimer += dt;

    // Gentle hunger drain over time so states cycle naturally
    if (this.hungerTickTimer >= 1.5) {
      this.hungerTickTimer = 0;
      if (this.state === 'WALK' || this.state === 'FLY') {
        this.hunger = Math.max(15, this.hunger - 1.2);
        this.emitStatus();
      }
    }

    // Gentle roaming movement inside the 12x12 walkable grass plateau
    if ((this.state === 'WALK' || this.state === 'FLY') && this.hasDestination) {
      const dx = this.targetGx - this.gx;
      const dy = this.targetGy - this.gy;
      const dist = Math.hypot(dx, dy);
      const speed = this.state === 'FLY' ? 1.05 : 0.78; // unhurried, peaceful pace

      if (dist <= speed * dt) {
        this.gx = this.targetGx;
        this.gy = this.targetGy;
        this.hasDestination = false;
        if (this.stateTimer > 1.8) {
          this.pickRandomDestination();
        }
      } else {
        const nextGx = this.gx + (dx / dist) * speed * dt;
        const nextGy = this.gy + (dy / dist) * speed * dt;
        if (this.grid.isWalkable(Math.round(nextGx), Math.round(nextGy))) {
          this.gx = nextGx;
          this.gy = nextGy;
        } else {
          this.pickRandomDestination();
        }
        // Sprite naturally faces bottom-right (dx - dy > 0)
        this.sprite.setFlipX(dx - dy < 0);
      }
    }

    // Gentle peaceful float for FLY vs grounded for WALK/HUNGRY/FULL
    const targetElev =
      this.state === 'FLY' ? 24 + Math.sin(time * 0.0032) * 5 : 0;
    this.elevation = Phaser.Math.Linear(this.elevation, targetElev, 0.08);

    // Subtle soft bob on mood badge
    if (this.badgeTimer > 0) {
      this.moodBadge.y = -84 - this.elevation + Math.sin(time * 0.004) * 3;
    }

    if (this.stateTimer <= 0) {
      this.chooseNextPeacefulState();
    }

    this.syncPosition();
  }

  private syncPosition() {
    const { worldX, worldY } = IsoMath.gridToWorld(this.gx, this.gy);
    this.container.setPosition(worldX, worldY);
    this.container.setDepth(IsoMath.computeDepth(this.gx, this.gy, 8));

    this.sprite.y = 2 - this.elevation;
    const shadowScale = Math.max(0.68, 1 - this.elevation * 0.011);
    this.shadow.setScale(shadowScale);
    this.shadow.setAlpha(Math.max(0.16, 0.28 - this.elevation * 0.004));
  }

  public destroy() {
    this.container.destroy(true);
  }
}
