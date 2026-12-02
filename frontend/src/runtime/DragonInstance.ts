import Phaser from 'phaser';
import type { IslandId } from '../config/islands.config';
import { IsoMath } from '../game/iso/IsoMath';
import type { IslandGrid } from '../game/iso/IslandGrid';
import { getPlaybackFrames, resolveAnimationClip } from './AnimationFallback';
import { decideNextBehavior, tickDragonStats } from './BehaviorEngine';
import { MovementEngine, type MovementMode, type NeighborPosition } from './MovementEngine';
import { StateMachineEngine } from './StateMachineEngine';
import type {
  BehaviorActionType,
  DragonSpecies,
  DragonStats,
  PersonalityProfile,
} from './types';

export interface DragonInstanceSnapshot {
  instanceId: string;
  speciesId: string;
  nickname: string;
  islandId: IslandId;
  gx: number;
  gy: number;
  stateName: string;
  behaviorAction: BehaviorActionType;
  stats: DragonStats;
  isMoving: boolean;
}

export class DragonInstance {
  public readonly instanceId: string;
  public readonly islandId: IslandId;
  public nickname: string;
  public species: DragonSpecies;
  public personality: PersonalityProfile;
  public stats: DragonStats;
  public behaviorAction: BehaviorActionType = 'wander';

  private scene: Phaser.Scene;
  private grid: IslandGrid;
  private container: Phaser.GameObjects.Container;
  private sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse;
  private moodBadge: Phaser.GameObjects.Text;

  private stateMachine: StateMachineEngine;
  private movement: MovementEngine;
  private getPhaserAnimKey: (speciesId: string, animId: string) => string | null;

  private elevation = 0;
  private behaviorTimer = 4.0;
  private aiEnabled = true;
  private allowFlying = true;
  private isDragging = false;
  private onSelectCallback?: (instance: DragonInstance) => void;

  constructor(params: {
    instanceId: string;
    species: DragonSpecies;
    islandId: IslandId;
    nickname: string;
    startGx: number;
    startGy: number;
    scene: Phaser.Scene;
    layer: Phaser.GameObjects.Container;
    grid: IslandGrid;
    personality?: PersonalityProfile;
    stats?: DragonStats;
    getPhaserAnimKey: (speciesId: string, animId: string) => string | null;
    onSelect?: (instance: DragonInstance) => void;
    draggable?: boolean;
  }) {
    this.instanceId = params.instanceId;
    this.species = params.species;
    this.islandId = params.islandId;
    this.nickname = params.nickname;
    this.scene = params.scene;
    this.grid = params.grid;
    this.getPhaserAnimKey = params.getPhaserAnimKey;
    this.onSelectCallback = params.onSelect;

    this.personality = params.personality
      ? { ...params.personality }
      : { ...params.species.behavior.defaultPersonality };
    this.stats = params.stats
      ? { ...params.stats }
      : { hunger: 80, energy: 90, happiness: 85 };

    this.stateMachine = new StateMachineEngine(
      params.species.states,
      params.species.transitions
    );
    const startTile = params.grid.getNearestWalkableTile(params.startGx, params.startGy);
    this.movement = new MovementEngine(
      startTile.gridX,
      startTile.gridY,
      params.species.movement
    );

    this.container = params.scene.add.container(0, 0);
    params.layer.add(this.container);

    this.shadow = params.scene.add.ellipse(0, 4, 52, 22, 0x0f172a, 0.28);
    this.container.add(this.shadow);

    // Fallback initial texture key
    const initialTexKey = this.resolveInitialTextureKey();
    this.sprite = params.scene.add.sprite(0, 2, initialTexKey, 0);
    this.sprite.setOrigin(0.5, params.species.movement.originY || 0.91);
    this.sprite.setScale(params.species.movement.spriteScale || 0.67);
    this.sprite.setInteractive({
      useHandCursor: true,
      draggable: Boolean(params.draggable),
    });

    this.sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.onSelectCallback?.(this);
      if (!params.draggable) {
        this.interact(this.stats.hunger < 35 ? 'feed' : 'pet');
      }
    });

    if (params.draggable) {
      this.sprite.on('dragstart', () => {
        this.isDragging = true;
        this.movement.stop();
      });
      this.sprite.on('drag', (_p: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        const worldPt = this.scene.cameras.main.getWorldPoint(
          _p.x,
          _p.y
        );
        const { gridX, gridY } = IsoMath.worldToGrid(worldPt.x, worldPt.y);
        this.movement.setPosition(gridX, gridY, this.grid);
        this.syncPosition();
        void dragX;
        void dragY;
      });
      this.sprite.on('dragend', () => {
        this.isDragging = false;
      });
    }

    this.container.add(this.sprite);

    this.moodBadge = params.scene.add
      .text(0, -82, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '13px',
        color: '#fef08a',
        stroke: '#1b1622',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.container.add(this.moodBadge);

    this.applyCurrentStateAnimation();
    this.movement.pickWanderDestination(this.grid, 'walk');
    this.syncPosition();
  }

  private resolveInitialTextureKey(): string {
    if (this.scene.textures.exists('fire_dragon_sheet')) return 'fire_dragon_sheet';
    return '__DEFAULT';
  }

  public getPosition(): { gx: number; gy: number } {
    return { gx: this.movement.gx, gy: this.movement.gy };
  }

  public setAiEnabled(enabled: boolean) {
    this.aiEnabled = enabled;
    if (!enabled) {
      this.movement.stop();
    }
  }

  public setAllowFlying(allow: boolean) {
    this.allowFlying = allow;
  }

  public setGrid(grid: IslandGrid) {
    this.grid = grid;
    this.movement.setPosition(this.movement.gx, this.movement.gy, grid);
    this.syncPosition();
  }

  public refreshSpecies(updated: DragonSpecies) {
    this.species = updated;
    this.stateMachine.updateConfig(updated.states, updated.transitions);
    this.movement.updateConfig(updated.movement);
    this.sprite.setOrigin(0.5, updated.movement.originY || 0.91);
    this.sprite.setScale(updated.movement.spriteScale || 0.67);
    this.applyCurrentStateAnimation();
  }

  public play(animationNameOrId: string) {
    const resolved = resolveAnimationClip(this.species, animationNameOrId);
    if (!resolved.clip) return;
    const animKey = this.getPhaserAnimKey(this.species.id, resolved.clip.id);
    if (animKey && this.scene.anims.exists(animKey)) {
      this.sprite.play(animKey, true);
    }
  }

  public moveTo(pos: { x: number; y: number }, mode: MovementMode = 'walk') {
    this.movement.moveTo(pos.x, pos.y, this.grid, mode);
    const targetState = mode === 'fly' ? 'FLYING' : 'WALKING';
    const st = this.species.states.find((s) => s.name === targetState);
    if (st && this.stateMachine.requestState(st.id, { force: true })) {
      this.applyCurrentStateAnimation();
    }
  }

  public setBehavior(action: BehaviorActionType) {
    this.behaviorAction = action;
    if (action === 'wander' || action === 'explore') {
      const mode: MovementMode = action === 'explore' && this.allowFlying ? 'fly' : 'walk';
      this.movement.pickWanderDestination(this.grid, mode);
    } else if (action === 'idle' || action === 'eat' || action === 'sleep') {
      this.movement.stop();
    }
  }

  public interact(type: 'pet' | 'feed' | 'play' | 'poke') {
    if (type === 'feed') {
      this.stats.hunger = 100;
      this.stats.happiness = Math.min(100, this.stats.happiness + 12);
      this.spawnFloatingText('🍓 +No!', '#fde047');
      this.moodBadge.setText('✨');
    } else if (type === 'pet') {
      this.stats.happiness = Math.min(100, this.stats.happiness + 10);
      this.spawnFloatingText('♥ Happy!', '#f472b6');
      this.moodBadge.setText('♥');
    } else if (type === 'play') {
      this.stats.happiness = Math.min(100, this.stats.happiness + 15);
      this.stats.energy = Math.max(0, this.stats.energy - 8);
      this.spawnFloatingText('★ Play!', '#38bdf8');
    }

    const happyState =
      this.species.states.find((s) => s.name === 'HAPPY' || s.name === 'REACTING') ??
      this.species.states[0];
    if (happyState && this.stateMachine.requestState(happyState.id, { force: true })) {
      this.behaviorTimer = 4.5;
      this.movement.stop();
      this.applyCurrentStateAnimation();
    }
  }

  public forceStateByName(stateName: string) {
    const target = this.species.states.find(
      (s) => s.name.toUpperCase() === stateName.toUpperCase()
    );
    if (target && this.stateMachine.requestState(target.id, { force: true })) {
      this.behaviorTimer = 6.0;
      if (target.name === 'WALKING' || target.name === 'WALK' || target.name === 'FLYING' || target.name === 'FLY') {
        this.movement.pickWanderDestination(
          this.grid,
          target.name.startsWith('FLY') ? 'fly' : 'walk'
        );
      } else {
        this.movement.stop();
      }
      this.applyCurrentStateAnimation();
    }
  }

  private applyCurrentStateAnimation() {
    const st = this.stateMachine.getCurrentState();
    const resolved = resolveAnimationClip(this.species, st.animationId || st.name);
    if (resolved.clip) {
      const animKey = this.getPhaserAnimKey(this.species.id, resolved.clip.id);
      if (animKey && this.scene.anims.exists(animKey)) {
        this.sprite.play(animKey, true);
        const playback = getPlaybackFrames(resolved.clip);
        if (playback.length > 0 && this.sprite.anims) {
          this.sprite.anims.timeScale = resolved.clip.playbackSpeed || 1;
        }
      }
    }

    if (st.name === 'HUNGRY') {
      this.moodBadge.setText('🍓?');
    } else if (st.name === 'SLEEPING') {
      this.moodBadge.setText('Zzz');
    } else if (st.name === 'HAPPY') {
      this.moodBadge.setText('✨');
    } else {
      this.moodBadge.setText('');
    }
  }

  private spawnFloatingText(text: string, color: string) {
    const { worldX, worldY } = IsoMath.gridToWorld(this.movement.gx, this.movement.gy);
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
      y: floater.y - 32,
      alpha: 0,
      duration: 1100,
      ease: 'Sine.easeOut',
      onComplete: () => floater.destroy(),
    });
  }

  public update(
    time: number,
    deltaMs: number,
    neighbors: NeighborPosition[],
    enableCollision: boolean
  ) {
    if (this.isDragging) return;
    const dtSec = Math.min(0.1, deltaMs / 1000);

    // 1. Tick stats
    this.stats = tickDragonStats(
      this.stats,
      this.species.behavior,
      this.behaviorAction,
      dtSec
    );

    // 2. Movement Engine
    const isMoving = this.movement.update(dtSec, this.grid, neighbors, enableCollision);
    this.sprite.setFlipX(this.movement.facingLeft);

    // 3. Behavior AI decision timer
    if (this.aiEnabled) {
      this.behaviorTimer -= dtSec;
      if (this.behaviorTimer <= 0) {
        const hasNearby = neighbors.some(
          (n) => Math.hypot(n.gx - this.movement.gx, n.gy - this.movement.gy) < 2.5
        );
        const decision = decideNextBehavior(
          this.species.behavior,
          this.personality,
          this.stats,
          { hasNearbyDragon: hasNearby, allowFlying: this.allowFlying }
        );
        this.behaviorAction = decision.action;
        this.behaviorTimer = decision.durationSec;

        if (decision.movementMode === 'none') {
          this.movement.stop();
        } else {
          this.movement.pickWanderDestination(this.grid, decision.movementMode);
        }

        // Request matching state
        for (const prefName of decision.preferredStateNames) {
          const st = this.species.states.find((s) => s.name === prefName);
          if (st) {
            if (this.stateMachine.requestState(st.id)) {
              this.applyCurrentStateAnimation();
            }
            break;
          }
        }
      }
    }

    // 4. State Machine transition rules
    if (
      this.stateMachine.tick(dtSec, {
        stats: this.stats,
        isMoving,
      })
    ) {
      this.applyCurrentStateAnimation();
    }

    // 5. Smooth flight elevation & badge bob
    const currentStateName = this.stateMachine.getCurrentState().name;
    const isFlying = currentStateName === 'FLYING' || currentStateName === 'FLY';
    const targetElev = isFlying ? 24 + Math.sin(time * 0.0042) * 5 : 0;
    this.elevation = Phaser.Math.Linear(this.elevation, targetElev, 0.12);
    this.moodBadge.y = -84 - this.elevation + Math.sin(time * 0.004) * 3;

    this.syncPosition();
  }

  private syncPosition() {
    const { worldX, worldY } = IsoMath.gridToWorld(this.movement.gx, this.movement.gy);
    this.container.setPosition(worldX, worldY);
    this.container.setDepth(IsoMath.computeDepth(this.movement.gx, this.movement.gy, 8));

    this.sprite.y = 2 - this.elevation;
    const shadowScale = Math.max(0.65, 1 - this.elevation * 0.011);
    this.shadow.setScale(shadowScale);
    this.shadow.setAlpha(Math.max(0.15, 0.28 - this.elevation * 0.004));
  }

  public getSnapshot(): DragonInstanceSnapshot {
    return {
      instanceId: this.instanceId,
      speciesId: this.species.id,
      nickname: this.nickname,
      islandId: this.islandId,
      gx: Number(this.movement.gx.toFixed(2)),
      gy: Number(this.movement.gy.toFixed(2)),
      stateName: this.stateMachine.getCurrentState().name,
      behaviorAction: this.behaviorAction,
      stats: { ...this.stats },
      isMoving: this.movement.hasDestination,
    };
  }

  public destroy() {
    this.container.destroy(true);
  }
}
