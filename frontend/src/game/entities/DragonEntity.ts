import Phaser from 'phaser';
import { DragonAIState, DragonDTO } from '@dragon-isles/shared';
import { IsoMath } from '../core/IsoMath';
import { findIsoPath, TileNode } from '../core/Pathfinding';
import { gameBridge } from '../../bridge/GameBridge';
import {
  decideNextDragonAction,
  IslandEnvironmentPoints,
  TimeOfDay,
} from './DragonAI';

export class DragonEntity {
  public data: DragonDTO;
  public gx: number;
  public gy: number;
  public aiState: DragonAIState = 'IDLE';

  private scene: Phaser.Scene;
  private walkable: boolean[][];
  private envPoints: IslandEnvironmentPoints;
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Image;
  private selectionRing: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private statusBadge: Phaser.GameObjects.Text;

  private isSelected = false;
  private stateTimer = 0;
  private animTimer = 0;
  private frameIndex = 0;
  private elevation = 0;
  private path: TileNode[] = [];
  private moveSpeed = 1.6; // tiles per second
  private baseSpeed = 1.6; // tiles/sec

  constructor(
    scene: Phaser.Scene,
    data: DragonDTO,
    startGx: number,
    startGy: number,
    walkable: boolean[][]
    walkable: boolean[][],
    envPoints: IslandEnvironmentPoints
  ) {
    this.scene = scene;
    this.data = data;
    this.gx = startGx;
    this.gy = startGy;
    this.walkable = walkable;
    this.envPoints = envPoints;

    const { wx, wy } = IsoMath.gridToWorld(startGx, startGy);

    this.selectionRing = scene.add.graphics();
    this.selectionRing.lineStyle(2, 0x38bdf8, 0.95);
    this.selectionRing.strokeEllipse(0, 0, 38, 19);
    this.selectionRing.setVisible(false);

    this.shadow = scene.add.image(wx, wy + 2, 'iso_shadow');
    this.shadow.setScale(1.1);

    this.sprite = scene.add.sprite(wx, wy - 10, `dragon_${data.element}_0`);
    this.sprite.setScale(1.5);
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      gameBridge.emit('DRAGON_SELECTED', this.data.id);
      this.triggerReaction('INTERACT');
    });

    this.label = scene.add
      .text(wx, wy - 42, `${data.name} Lv.${data.level}`, {
        fontSize: '11px',
        color: '#ffffff',
        backgroundColor: '#0f172acc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5);

    this.statusBadge = scene.add
      .text(wx + 18, wy - 28, '', {
        fontSize: '12px',
        color: '#fef08a',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    this.syncVisualPosition();
    this.pickNextState();
    this.pickNextState('DAY');
  }

  public setSelected(selected: boolean) {
    this.isSelected = selected;
    this.selectionRing.setVisible(selected);
  }

  public updateData(data: DragonDTO) {
    this.data = data;
    this.label.setText(`${data.name} Lv.${data.level}`);
  }

  public triggerReaction(type: 'FEED' | 'INTERACT') {
    this.aiState = 'HAPPY';
    this.stateTimer = 1.6;
    this.path = [];

    const text = type === 'FEED' ? '+Yum!' : '♥ Happy!';
    const color = type === 'FEED' ? '#fde047' : '#f472b6';
    const { wx, wy } = IsoMath.gridToWorld(this.gx, this.gy);

    const floatTxt = this.scene.add
      .text(wx, wy - 50, text, {
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(999999);

    this.scene.tweens.add({
      targets: floatTxt,
      y: wy - 82,
      y: wy - 84,
      alpha: 0,
      duration: 1100,
      onComplete: () => floatTxt.destroy(),
    });
  }

  public update(deltaMs: number) {
  public update(deltaMs: number, timeOfDay: TimeOfDay) {
    const dt = deltaMs / 1000;
    this.stateTimer -= dt;
    this.animTimer += dt;

    // Frame animation (bobbing / wing flap)
    const animInterval = this.aiState === 'FLY' ? 0.16 : 0.35;
    // Frame animation speed based on state
    const animInterval =
      this.aiState === 'FLY' || this.aiState === 'RUN'
        ? 0.14
        : this.aiState === 'SLEEP'
          ? 0.7
          : 0.34;

    if (this.animTimer >= animInterval) {
      this.animTimer = 0;
      this.frameIndex = this.frameIndex === 0 ? 1 : 0;
      this.sprite.setTexture(`dragon_${this.data.element}_${this.frameIndex}`);
    }

    // Movement along A* path
    if ((this.aiState === 'WALK' || this.aiState === 'FLY') && this.path.length > 0) {
      // Move along A* path
      if (this.path.length > 0) {
        const target = this.path[0];
        const dx = target.x - this.gx;
        const dy = target.y - this.gy;
        const dist = Math.hypot(dx, dy);

        const speed = this.aiState === 'FLY' ? this.moveSpeed * 1.45 : this.moveSpeed;
        const speedMult =
          this.aiState === 'FLY' ? 1.55 : this.aiState === 'RUN' ? 1.8 : 1.0;
        const speed = this.baseSpeed * speedMult;

        if (dist <= speed * dt) {
          this.gx = target.x;
          this.gy = target.y;
          this.path.shift();
          if (this.path.length === 0) {
            if (this.path.length === 0 && (this.aiState === 'WALK' || this.aiState === 'RUN' || this.aiState === 'FLY')) {
              this.aiState = 'IDLE';
              this.stateTimer = Phaser.Math.FloatBetween(1.5, 3.5);
              this.stateTimer = Phaser.Math.FloatBetween(1.4, 3.0);
            }
          } else {
            this.gx += (dx / dist) * speed * dt;
            this.gy += (dy / dist) * speed * dt;
            this.sprite.setFlipX(dx - dy < 0);
          }
        }

        // Smooth elevation for FLY vs ground
        // Visual elevation & scale squash for states
        const targetElevation =
          this.aiState === 'FLY'
            ? 18 + Math.sin(this.scene.time.now * 0.006) * 4
            : this.aiState === 'HAPPY'
              ? Math.abs(Math.sin(this.scene.time.now * 0.012)) * 8
                ? 20 + Math.sin(this.scene.time.now * 0.006) * 4
                : this.aiState === 'HAPPY' || this.aiState === 'PLAY'
                  ? Math.abs(Math.sin(this.scene.time.now * 0.011)) * 7
                  : 0;
        this.elevation = Phaser.Math.Linear(this.elevation, targetElevation, 0.15);
        this.elevation = Phaser.Math.Linear(this.elevation, targetElevation, 0.16);

        if (this.aiState === 'SLEEP') {
          this.sprite.setScale(1.5, 1.3);
          this.statusBadge.setText('Zzz');
        } else if (this.aiState === 'EAT') {
          this.sprite.setScale(1.5);
          this.statusBadge.setText('🍖');
        } else if (this.aiState === 'PLAY' || this.aiState === 'HAPPY') {
          this.sprite.setScale(1.5);
          this.statusBadge.setText('✨');
        } else if (this.data.hunger < 35) {
          this.sprite.setScale(1.5);
          this.statusBadge.setText('!');
        } else {
          this.sprite.setScale(1.5);
          this.statusBadge.setText('');
        }

        if (this.stateTimer <= 0 && this.path.length === 0) {
          this.pickNextState();
          this.pickNextState(timeOfDay);
        }

        this.syncVisualPosition();
      }

  private pickNextState() {
    const roll = Math.random();
    const flyBonus =
      this.data.element === 'WIND' || this.data.element === 'ELECTRIC' ? 0.25 : 0.1;
  private pickNextState(timeOfDay: TimeOfDay) {
    const decision = decideNextDragonAction(this.data, timeOfDay, this.envPoints);
    this.aiState = decision.state;
    this.stateTimer = decision.durationSec;

    if (this.data.energy < 25 && roll < 0.5) {
      this.aiState = 'SLEEP';
      this.stateTimer = Phaser.Math.FloatBetween(3, 5);
      return;
      if (decision.targetPoint) {
        this.navigateTo(decision.targetPoint.gx, decision.targetPoint.gy);
      } else if (
        decision.state === 'WALK' ||
        decision.state === 'RUN' ||
        decision.state === 'FLY'
      ) {
        this.pickRandomDestination();
      }
    }

    if (roll < 0.35) {
      this.aiState = 'IDLE';
      this.stateTimer = Phaser.Math.FloatBetween(1.5, 3.5);
    } else if (roll < 0.35 + flyBonus) {
      this.aiState = 'FLY';
      this.pickRandomDestination();
      this.stateTimer = 6;
    } else {
      this.aiState = 'WALK';
      this.pickRandomDestination();
      this.stateTimer = 7;
  private navigateTo(tx: number, ty: number) {
    const path = findIsoPath(
      this.walkable,
      { x: Math.round(this.gx), y: Math.round(this.gy) },
      { x: Math.round(tx), y: Math.round(ty) }
    );
    if (path.length > 1) {
      this.path = path.slice(1);
    }
  }

  private pickRandomDestination() {
    const w = this.walkable.length;
    const h = this.walkable[0]?.length ?? 0;

    for (let attempt = 0; attempt < 12; attempt++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const tx = Phaser.Math.Between(2, w - 3);
        const ty = Phaser.Math.Between(2, h - 3);
        if (!this.walkable[tx]?.[ty]) continue;

        const path = findIsoPath(
          this.walkable,
          { x: Math.round(this.gx), y: Math.round(this.gy) },
          { x: tx, y: ty }
        );
        if (path.length > 1) {
          this.path = path.slice(1);
          return;
        }
      }
      this.aiState = 'IDLE';
      this.stateTimer = 2;
    }

  private syncVisualPosition() {
    const { wx, wy } = IsoMath.gridToWorld(this.gx, this.gy);
    const baseDepth = IsoMath.computeDepth(this.gx, this.gy, 20);

    if (this.isSelected) {
      this.selectionRing.setPosition(wx, wy + 2);
      this.selectionRing.setDepth(baseDepth - 2);
    }

    this.shadow.setPosition(wx, wy + 2);
    this.shadow.setDepth(baseDepth - 1);
    this.shadow.setAlpha(Math.max(0.15, 0.35 - this.elevation * 0.008));

    this.sprite.setPosition(wx, wy - 10 - this.elevation);
    this.sprite.setDepth(baseDepth);

    this.label.setPosition(wx, wy - 40 - this.elevation);
    this.label.setDepth(baseDepth + 5);

    this.statusBadge.setPosition(wx + 20, wy - 26 - this.elevation);
    this.statusBadge.setDepth(baseDepth + 6);
  }

  public destroy() {
    this.selectionRing.destroy();
    this.sprite.destroy();
    this.shadow.destroy();
    this.label.destroy();
    this.statusBadge.destroy();
  }
}
