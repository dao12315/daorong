import Phaser from 'phaser';
import { IsoMath } from '../iso/IsoMath';
import { IslandGrid } from '../iso/IslandGrid';
import { EventBus, GAME_EVENTS } from '../EventBus';

export type DragonSpeciesId = 'ember_pup' | 'aqua_sprout';
export type DragonViewDir = 'front' | 'back';
export type DragonAnimName =
  | 'idle'
  | 'walk'
  | 'happy'
  | 'eat'
  | 'takeoff'
  | 'fly_idle'
  | 'fly_move'
  | 'land';

const BABY_SCALE = 0.42; // ~96px bounding box per rules section 0
const MAX_FLOAT_PX = 34; // <= +35% of ~96px baby height

export class CartoonDragon {
  public readonly id: DragonSpeciesId;
  public readonly displayName: string;
  public animState: DragonAnimName = 'idle';
  public viewDir: DragonViewDir = 'front';
  public facingIso: 'SE' | 'SW' | 'NE' | 'NW' = 'SE';

  private scene: Phaser.Scene;
  private grid: IslandGrid;
  private container: Phaser.GameObjects.Container;
  private shadow: Phaser.GameObjects.Image;
  private sprite: Phaser.GameObjects.Sprite;
  private badge: Phaser.GameObjects.Text;

  private gx: number;
  private gy: number;
  private targetGx: number;
  private targetGy: number;
  private hasDest = false;
  private currentSpeed = 0;

  private floatOffset = 0;
  private stateTimer = 3;
  private isFlying = false;

  constructor(
    scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
    grid: IslandGrid,
    id: DragonSpeciesId,
    displayName: string,
    startGx: number,
    startGy: number
  ) {
    this.scene = scene;
    this.grid = grid;
    this.id = id;
    this.displayName = displayName;
    this.gx = startGx;
    this.gy = startGy;
    this.targetGx = startGx;
    this.targetGy = startGy;

    this.ensureLinearFiltering();
    this.ensureAnimations();

    this.container = scene.add.container(0, 0);
    layer.add(this.container);

    // Separate shadow layer (child of root, never rotates with body)
    this.shadow = scene.add.image(0, 4, `${id}_baby_shadow`);
    this.shadow.setScale(0.62);
    this.shadow.setAlpha(0.82);
    this.container.add(this.shadow);

    // Smooth cartoon dragon sprite
    this.sprite = scene.add.sprite(0, 4, `${id}_baby_front`, 'idle_0');
    this.sprite.setOrigin(0.5, 0.89);
    this.sprite.setScale(BABY_SCALE);
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.playAction('happy');
      this.spawnFloater(this.id === 'ember_pup' ? '🔥 ♥' : '💧 ♥', '#fde047');
    });
    this.container.add(this.sprite);

    this.badge = scene.add
      .text(0, -104, '', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1e293b',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.container.add(this.badge);

    this.playAction(id === 'ember_pup' ? 'walk' : 'idle');
    this.syncVisual();
  }

  private ensureLinearFiltering() {
    for (const view of ['front', 'back'] as const) {
      const key = `${this.id}_baby_${view}`;
      if (this.scene.textures.exists(key)) {
        this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    }
    const shKey = `${this.id}_baby_shadow`;
    if (this.scene.textures.exists(shKey)) {
      this.scene.textures.get(shKey).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  private ensureAnimations() {
    const anims = this.scene.anims;
    const views: DragonViewDir[] = ['front', 'back'];

    for (const view of views) {
      const texKey = `${this.id}_baby_${view}`;
      if (!this.scene.textures.exists(texKey)) continue;

      const buildFrames = (names: string[]) =>
        names
          .filter((n) => this.scene.textures.get(texKey).has(n))
          .map((frame) => ({ key: texKey, frame }));

      const specs: Array<{
        name: DragonAnimName;
        seq: string[];
        frameRate: number;
        repeat: number;
      }> =
        view === 'front'
          ? [
              {
                name: 'idle',
                seq: [
                  'idle_0', 'idle_0', 'idle_1', 'idle_2', 'idle_2', 'idle_1',
                  'idle_0', 'idle_0', 'idle_1', 'idle_2', 'idle_1', 'idle_0',
                ],
                frameRate: 12,
                repeat: -1,
              },
              {
                name: 'walk',
                seq: ['walk_0', 'walk_1', 'idle_1', 'walk_2', 'walk_3', 'idle_1', 'walk_0', 'walk_1', 'walk_2', 'walk_3'],
                frameRate: 13,
                repeat: -1,
              },
              {
                name: 'happy',
                seq: ['happy_0', 'happy_1', 'happy_1', 'happy_0', 'happy_1', 'happy_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'eat',
                seq: ['idle_0', 'eat_0', 'eat_1', 'eat_0', 'eat_1', 'eat_0', 'happy_0', 'idle_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'takeoff',
                seq: ['idle_2', 'fly_1', 'fly_0', 'fly_2', 'fly_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'fly_idle',
                seq: ['fly_0', 'fly_2', 'fly_1', 'fly_2', 'fly_0', 'fly_2', 'fly_1', 'fly_2'],
                frameRate: 12,
                repeat: -1,
              },
              {
                name: 'fly_move',
                seq: ['fly_0', 'fly_2', 'fly_1', 'fly_2', 'fly_0', 'fly_1'],
                frameRate: 14,
                repeat: -1,
              },
              {
                name: 'land',
                seq: ['fly_0', 'fly_2', 'fly_1', 'idle_2', 'idle_0'],
                frameRate: 12,
                repeat: 0,
              },
            ]
          : [
              {
                name: 'idle',
                seq: [
                  'idle_0', 'idle_0', 'idle_1', 'idle_2', 'idle_2', 'idle_1',
                  'idle_0', 'idle_0', 'idle_1', 'idle_2', 'idle_1', 'idle_0',
                ],
                frameRate: 12,
                repeat: -1,
              },
              {
                name: 'walk',
                seq: ['walk_0', 'walk_1', 'walk_2', 'walk_1', 'walk_0', 'walk_1', 'walk_2', 'walk_1'],
                frameRate: 13,
                repeat: -1,
              },
              {
                name: 'happy',
                seq: ['happy_0', 'happy_1', 'happy_1', 'happy_0', 'happy_1', 'happy_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'eat',
                seq: ['idle_0', 'eat_0', 'idle_1', 'eat_0', 'idle_1', 'idle_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'takeoff',
                seq: ['idle_2', 'fly_1', 'fly_0', 'fly_1', 'fly_0'],
                frameRate: 12,
                repeat: 0,
              },
              {
                name: 'fly_idle',
                seq: ['fly_0', 'fly_1', 'fly_0', 'fly_1'],
                frameRate: 12,
                repeat: -1,
              },
              {
                name: 'fly_move',
                seq: ['fly_0', 'fly_1', 'fly_0', 'fly_1'],
                frameRate: 14,
                repeat: -1,
              },
              {
                name: 'land',
                seq: ['fly_0', 'fly_1', 'idle_2', 'idle_0'],
                frameRate: 12,
                repeat: 0,
              },
            ];

      for (const spec of specs) {
        const key = `${this.id}_${view}_${spec.name}`;
        if (anims.exists(key)) continue;
        const frames = buildFrames(spec.seq);
        if (frames.length === 0) continue;
        anims.create({
          key,
          frames,
          frameRate: spec.frameRate,
          repeat: spec.repeat,
        });
      }
    }
  }

  public playAction(action: DragonAnimName, durationOverride?: number) {
    this.animState = action;

    if (action === 'takeoff') {
      this.isFlying = true;
      this.hasDest = false;
      this.stateTimer = 0.8;
    } else if (action === 'fly_idle') {
      this.isFlying = true;
      this.hasDest = false;
      this.stateTimer = durationOverride ?? Phaser.Math.FloatBetween(3.5, 5.5);
    } else if (action === 'fly_move') {
      this.isFlying = true;
      this.stateTimer = durationOverride ?? Phaser.Math.FloatBetween(4.0, 6.5);
      this.pickRandomDestination();
    } else if (action === 'land') {
      this.isFlying = false;
      this.hasDest = false;
      this.stateTimer = 0.7;
    } else if (action === 'walk') {
      this.isFlying = false;
      this.stateTimer = durationOverride ?? Phaser.Math.FloatBetween(4.5, 7.5);
      this.pickRandomDestination();
    } else if (action === 'idle') {
      this.isFlying = false;
      this.hasDest = false;
      this.stateTimer = durationOverride ?? Phaser.Math.FloatBetween(3.0, 5.0);
    } else if (action === 'happy') {
      this.isFlying = false;
      this.hasDest = false;
      this.stateTimer = 1.2;
    } else if (action === 'eat') {
      this.isFlying = false;
      this.hasDest = false;
      this.stateTimer = 1.4;
    }

    this.playCurrentViewAnim();
    this.emitStatus();
  }

  private playCurrentViewAnim() {
    const key = `${this.id}_${this.viewDir}_${this.animState}`;
    if (this.scene.anims.exists(key)) {
      this.sprite.play(key, true);
    }
  }

  private updateDirectionFromDelta(dx: number, dy: number) {
    // Isometric screen vector: screenX ~ (dx - dy), screenY ~ (dx + dy)
    const sx = dx - dy;
    const sy = dx + dy;
    const prevView = this.viewDir;

    if (sy >= 0) {
      this.viewDir = 'front';
      this.facingIso = sx >= 0 ? 'SE' : 'SW';
      this.sprite.setFlipX(sx < 0);
    } else {
      this.viewDir = 'back';
      this.facingIso = sx >= 0 ? 'NE' : 'NW';
      this.sprite.setFlipX(sx < 0);
    }

    if (prevView !== this.viewDir) {
      this.playCurrentViewAnim();
      this.emitStatus();
    }
  }

  private emitStatus() {
    EventBus.emit(GAME_EVENTS.DRAGON_STATUS_UPDATE, {
      id: this.id,
      name: this.displayName,
      anim: this.animState,
      view: this.viewDir,
      facing: this.facingIso,
    });
  }

  private spawnFloater(text: string, color: string) {
    const { worldX, worldY } = IsoMath.gridToWorld(this.gx, this.gy);
    const fl = this.scene.add
      .text(worldX, worldY - 88 - this.floatOffset, text, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#1b1622',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(2500);

    this.scene.tweens.add({
      targets: fl,
      y: fl.y - 30,
      alpha: 0,
      duration: 1100,
      ease: 'Sine.easeOut',
      onComplete: () => fl.destroy(),
    });
  }

  private pickRandomDestination() {
    for (let i = 0; i < 12; i++) {
      const tile = this.grid.getRandomWalkableTile();
      if (Math.hypot(tile.gridX - this.gx, tile.gridY - this.gy) >= 2.2) {
        this.targetGx = tile.gridX;
        this.targetGy = tile.gridY;
        this.hasDest = true;
        return;
      }
    }
    this.hasDest = false;
  }

  private chooseNextState() {
    if (this.animState === 'takeoff') {
      this.playAction('fly_move');
      return;
    }
    if (this.animState === 'land') {
      this.playAction('idle');
      return;
    }
    if (this.isFlying) {
      const r = Math.random();
      if (r < 0.4) this.playAction('fly_idle');
      else if (r < 0.78) this.playAction('fly_move');
      else this.playAction('land');
      return;
    }

    const roll = Math.random();
    if (roll < 0.36) this.playAction('walk');
    else if (roll < 0.62) this.playAction('idle');
    else if (roll < 0.80) this.playAction('takeoff');
    else if (roll < 0.90) this.playAction('happy');
    else this.playAction('eat');
  }

  public update(time: number, deltaMs: number) {
    const dt = deltaMs / 1000;
    this.stateTimer -= dt;

    const moving = (this.animState === 'walk' || this.animState === 'fly_move') && this.hasDest;
    const targetSpeed = moving ? (this.animState === 'fly_move' ? 1.25 : 0.82) : 0;
    this.currentSpeed = Phaser.Math.Linear(this.currentSpeed, targetSpeed, 0.09);

    if (moving && this.currentSpeed > 0.02) {
      const dx = this.targetGx - this.gx;
      const dy = this.targetGy - this.gy;
      const dist = Math.hypot(dx, dy);

      if (dist <= this.currentSpeed * dt) {
        this.gx = this.targetGx;
        this.gy = this.targetGy;
        this.hasDest = false;
        if (this.stateTimer > 1.2) this.pickRandomDestination();
      } else {
        const nx = this.gx + (dx / dist) * this.currentSpeed * dt;
        const ny = this.gy + (dy / dist) * this.currentSpeed * dt;
        if (this.grid.isWalkable(Math.round(nx), Math.round(ny))) {
          this.gx = nx;
          this.gy = ny;
        } else {
          this.pickRandomDestination();
        }
        this.updateDirectionFromDelta(dx, dy);
      }
    }

    // Float altitude (<= +35% body height) & shadow scaling (-15% size, -30% alpha) per rules section 6.2.9
    let targetFloat = 0;
    if (this.animState === 'takeoff' || this.animState === 'fly_move') {
      targetFloat = MAX_FLOAT_PX;
    } else if (this.animState === 'fly_idle') {
      targetFloat = MAX_FLOAT_PX + Math.sin(time * 0.004) * 3.8; // ±4% hover bob
    }
    this.floatOffset = Phaser.Math.Linear(this.floatOffset, targetFloat, 0.1);

    if (this.stateTimer <= 0) {
      this.chooseNextState();
    }

    this.syncVisual();
  }

  private syncVisual() {
    const { worldX, worldY } = IsoMath.gridToWorld(this.gx, this.gy);
    this.container.setPosition(worldX, worldY);
    this.container.setDepth(IsoMath.computeDepth(this.gx, this.gy, 8));

    this.sprite.y = 4 - this.floatOffset;

    const floatNorm = Phaser.Math.Clamp(this.floatOffset / MAX_FLOAT_PX, 0, 1);
    this.shadow.setScale(0.62 * (1 - 0.15 * floatNorm));
    this.shadow.setAlpha(0.82 * (1 - 0.30 * floatNorm));
    this.badge.y = -98 - this.floatOffset;
  }

  public destroy() {
    this.container.destroy(true);
  }
}
