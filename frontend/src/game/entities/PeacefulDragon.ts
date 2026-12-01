import Phaser from 'phaser';
import { IsoMath } from '../iso/IsoMath';
import { IslandGrid } from '../iso/IslandGrid';
import { EventBus, GAME_EVENTS, PeacefulDragonState } from '../EventBus';

const BASE_SPRITE_SCALE = 0.56;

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
  private currentSpeed = 0;

  private elevation = 0;
  private walkPhase = 0;
  private stateTimer = 7;
  private emberTimer = 0;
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

    // 24-frame spritesheet (6 cols x 4 rows, 192x192 per frame)
    this.sprite = scene.add.sprite(0, 2, 'fire_dragon_sheet', 0);
    this.sprite.setOrigin(0.5, 0.91);
    this.sprite.setScale(BASE_SPRITE_SCALE);
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      if (this.state === 'HUNGRY') {
        this.feed();
      } else {
        this.spawnFloatingEmoji('♥', '#f472b6');
        this.setState('FULL', 6.0);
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

    this.setState('WALK', 8.0);
    this.pickRandomDestination();
    this.syncPosition();
  }

  private ensureAnimations() {
    const anims = this.scene.anims;
    const defs: Array<{ key: string; start: number; end: number; frameRate: number }> = [
      { key: 'fire_dragon_walk', start: 0, end: 5, frameRate: 7.5 },
      { key: 'fire_dragon_fly', start: 6, end: 11, frameRate: 8.5 },
      { key: 'fire_dragon_hungry', start: 12, end: 17, frameRate: 4.5 },
      { key: 'fire_dragon_full', start: 18, end: 23, frameRate: 4.2 },
    ];

    for (const def of defs) {
      if (anims.exists(def.key)) {
        anims.remove(def.key);
      }
      anims.create({
        key: def.key,
        frames: anims.generateFrameNumbers('fire_dragon_sheet', {
          start: def.start,
          end: def.end,
        }),
        frameRate: def.frameRate,
        repeat: -1,
      });
    }
  }

  public setState(nextState: PeacefulDragonState, durationSec?: number) {
    this.state = nextState;

    if (nextState === 'WALK') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(7.0, 11.0);
      this.sprite.play('fire_dragon_walk', true);
      this.moodBadge.setText('');
      this.pickRandomDestination();
    } else if (nextState === 'FLY') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.5, 10.0);
      this.sprite.play('fire_dragon_fly', true);
      this.moodBadge.setText('');
      this.pickRandomDestination();
    } else if (nextState === 'HUNGRY') {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.5, 9.5);
      this.hunger = Math.min(this.hunger, 22);
      this.hasDestination = false;
      this.sprite.play('fire_dragon_hungry', true);
      this.moodBadge.setText('🍓?');
    } else {
      this.stateTimer = durationSec ?? Phaser.Math.FloatBetween(6.0, 9.0);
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
    this.setState('FULL', 7.5);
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

  private spawnTailEmber() {
    if (!this.scene.textures.exists('particle_dot')) return;
    const { worldX, worldY } = IsoMath.gridToWorld(this.gx, this.gy);
    const tailOffsetX = this.sprite.flipX ? 28 : -28;
    const ember = this.scene.add
      .image(
        worldX + tailOffsetX + Phaser.Math.FloatBetween(-4, 4),
        worldY - 22 - this.elevation,
        'particle_dot'
      )
      .setTint(Math.random() < 0.5 ? 0xffd000 : 0xff7b00)
      .setScale(0.75)
      .setAlpha(0.75)
      .setDepth(this.container.depth - 1);

    this.scene.tweens.add({
      targets: ember,
      y: ember.y - Phaser.Math.FloatBetween(16, 26),
      x: ember.x + (this.sprite.flipX ? 8 : -8),
      alpha: 0,
      scale: 0.25,
      duration: 950,
      ease: 'Sine.easeOut',
      onComplete: () => ember.destroy(),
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
    this.emberTimer += dt;
    this.hungerTickTimer += dt;

    if (this.hungerTickTimer >= 1.5) {
      this.hungerTickTimer = 0;
      if (this.state === 'WALK' || this.state === 'FLY') {
        this.hunger = Math.max(15, this.hunger - 1.2);
        this.emitStatus();
      }
    }

    // Subtle warm tail-flame ember trail
    const emberInterval = this.state === 'FLY' ? 0.38 : 0.72;
    if (this.emberTimer >= emberInterval) {
      this.emberTimer = 0;
      this.spawnTailEmber();
    }

    // Smoothly eased movement within walkable 12x12 grass center
    const isMovingState = (this.state === 'WALK' || this.state === 'FLY') && this.hasDestination;
    const targetSpeed = isMovingState ? (this.state === 'FLY' ? 1.05 : 0.76) : 0;
    this.currentSpeed = Phaser.Math.Linear(this.currentSpeed, targetSpeed, 0.08);

    if (isMovingState && this.currentSpeed > 0.02) {
      const dx = this.targetGx - this.gx;
      const dy = this.targetGy - this.gy;
      const dist = Math.hypot(dx, dy);

      if (dist <= this.currentSpeed * dt) {
        this.gx = this.targetGx;
        this.gy = this.targetGy;
        this.hasDestination = false;
        if (this.stateTimer > 1.8) {
          this.pickRandomDestination();
        }
      } else {
        const nextGx = this.gx + (dx / dist) * this.currentSpeed * dt;
        const nextGy = this.gy + (dy / dist) * this.currentSpeed * dt;
        if (this.grid.isWalkable(Math.round(nextGx), Math.round(nextGy))) {
          this.gx = nextGx;
          this.gy = nextGy;
        } else {
          this.pickRandomDestination();
        }
        this.sprite.setFlipX(dx - dy < 0);
      }
    }

    // 60fps Secondary Motion: stride bounce, flight glide wave & tilt, cozy breathing
    let bounceY = 0;
    let scaleX = BASE_SPRITE_SCALE;
    let scaleY = BASE_SPRITE_SCALE;
    let targetRot = 0;

    if (this.state === 'WALK') {
      this.walkPhase += dt * 7.5;
      bounceY = Math.abs(Math.sin(this.walkPhase)) * 2.8;
      const squash = Math.sin(this.walkPhase * 2) * 0.015;
      scaleX = BASE_SPRITE_SCALE * (1 + squash);
      scaleY = BASE_SPRITE_SCALE * (1 - squash);
    } else if (this.state === 'FLY') {
      const hoverWave = Math.sin(time * 0.0042);
      targetRot = (this.sprite.flipX ? -1 : 1) * hoverWave * 0.035;
      const flapPulse = Math.cos(time * 0.0042) * 0.016;
      scaleX = BASE_SPRITE_SCALE * (1 + flapPulse);
      scaleY = BASE_SPRITE_SCALE * (1 - flapPulse * 0.8);
    } else if (this.state === 'FULL') {
      const breathe = Math.sin(time * 0.003);
      scaleX = BASE_SPRITE_SCALE * (1 + breathe * 0.02);
      scaleY = BASE_SPRITE_SCALE * (1 - breathe * 0.018);
    } else if (this.state === 'HUNGRY') {
      const sigh = Math.sin(time * 0.0024);
      scaleX = BASE_SPRITE_SCALE * (1 - sigh * 0.014);
      scaleY = BASE_SPRITE_SCALE * (1 + sigh * 0.016);
    }

    const targetElev =
      this.state === 'FLY' ? 26 + Math.sin(time * 0.0042) * 6.5 : bounceY;
    this.elevation = Phaser.Math.Linear(this.elevation, targetElev, 0.12);

    this.sprite.setScale(scaleX, scaleY);
    this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, targetRot, 0.1));
    this.moodBadge.y = -84 - this.elevation + Math.sin(time * 0.004) * 3;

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
    const shadowScale = Math.max(0.65, 1 - this.elevation * 0.011);
    this.shadow.setScale(shadowScale);
    this.shadow.setAlpha(Math.max(0.15, 0.28 - this.elevation * 0.004));
  }

  public destroy() {
    this.container.destroy(true);
  }
}
