import Phaser from 'phaser';
import type { IslandId } from '../config/islands.config';
import type { IslandGrid } from '../game/iso/IslandGrid';
import { DragonInstance, type DragonInstanceSnapshot } from './DragonInstance';
import type {
  AssetRecord,
  DragonSpecies,
  DragonStats,
  PersonalityProfile,
} from './types';

export interface SpawnDragonParams {
  speciesId: string;
  islandId: IslandId;
  position?: { x: number; y: number };
  nickname?: string;
  personality?: PersonalityProfile;
  stats?: DragonStats;
  draggable?: boolean;
  onSelect?: (instance: DragonInstance) => void;
}

export class DragonRuntime {
  private scene: Phaser.Scene;
  private layer: Phaser.GameObjects.Container;
  private grid: IslandGrid;

  private speciesMap = new Map<string, DragonSpecies>();
  private assetMap = new Map<string, AssetRecord>();
  private instances = new Map<string, DragonInstance>();

  private revision = 1;
  private assetTextureKeys = new Map<string, string>();
  private animKeys = new Map<string, string>();

  public enableCollision = true;
  public aiEnabled = true;

  constructor(
    scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
    grid: IslandGrid
  ) {
    this.scene = scene;
    this.layer = layer;
    this.grid = grid;
  }

  public setGrid(grid: IslandGrid) {
    this.grid = grid;
    for (const inst of this.instances.values()) {
      inst.setGrid(grid);
    }
  }

  public setAiEnabled(enabled: boolean) {
    this.aiEnabled = enabled;
    for (const inst of this.instances.values()) {
      inst.setAiEnabled(enabled);
    }
  }

  public async registerAndLoad(
    speciesList: DragonSpecies[],
    assets: AssetRecord[]
  ): Promise<void> {
    this.speciesMap = new Map(speciesList.map((s) => [s.id, s]));
    this.assetMap = new Map(assets.map((a) => [a.id, a]));
    this.revision += 1;

    await this.ensureTexturesLoaded(assets);
    this.rebuildAnimations(speciesList);

    for (const inst of this.instances.values()) {
      const updated = this.speciesMap.get(inst.species.id);
      if (updated) {
        inst.refreshSpecies(updated);
      }
    }
  }

  private async ensureTexturesLoaded(assets: AssetRecord[]): Promise<void> {
    const loadPromises: Array<Promise<void>> = [];

    for (const asset of assets) {
      // Reuse built-in fire_dragon_sheet if unmodified default
      if (
        asset.id === 'asset_fire_dragon_sheet' &&
        asset.src === '/assets/dragons/fire_dragon_sheet.png' &&
        this.scene.textures.exists('fire_dragon_sheet')
      ) {
        this.assetTextureKeys.set(asset.id, 'fire_dragon_sheet');
        continue;
      }

      const texKey = `das_tex_${asset.id}_v${this.revision}`;
      this.assetTextureKeys.set(asset.id, texKey);

      if (this.scene.textures.exists(texKey)) continue;

      const p = new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (!this.scene.sys?.isActive()) {
            resolve();
            return;
          }
          if (!this.scene.textures.exists(texKey)) {
            this.scene.textures.addSpriteSheet(texKey, img, {
              frameWidth: Math.max(1, asset.frameWidth),
              frameHeight: Math.max(1, asset.frameHeight),
            });
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = asset.src;
      });
      loadPromises.push(p);
    }

    await Promise.all(loadPromises);
  }

  private rebuildAnimations(speciesList: DragonSpecies[]) {
    const anims = this.scene.anims;

    for (const species of speciesList) {
      for (const clip of species.animations) {
        const texKey =
          this.assetTextureKeys.get(clip.assetId) ??
          (this.scene.textures.exists('fire_dragon_sheet')
            ? 'fire_dragon_sheet'
            : null);

        if (!texKey || !this.scene.textures.exists(texKey)) continue;

        const animKey = `das_anim_${species.id}_${clip.id}_v${this.revision}`;
        this.animKeys.set(`${species.id}:${clip.id}`, animKey);

        if (anims.exists(animKey)) {
          anims.remove(animKey);
        }

        const orderedFrames = clip.reverse ? [...clip.frames].reverse() : clip.frames;
        const phaserFrames = orderedFrames.map((f) => ({
          key: texKey,
          frame: f.sheetIndex,
        }));

        if (phaserFrames.length > 0) {
          anims.create({
            key: animKey,
            frames: phaserFrames,
            frameRate: Math.max(1, clip.fps || 12),
            repeat: clip.loop ? -1 : 0,
          });
        }
      }
    }
  }

  public spawn(params: SpawnDragonParams): DragonInstance | null {
    const species = this.speciesMap.get(params.speciesId);
    if (!species) return null;

    const pos = params.position
      ? { x: params.position.x, y: params.position.y }
      : (() => {
          const t = this.grid.getRandomWalkableTile();
          return { x: t.gridX, y: t.gridY };
        })();

    const id = `inst_${species.id}_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 5)}`;

    const inst = new DragonInstance({
      instanceId: id,
      species,
      islandId: params.islandId,
      nickname: params.nickname ?? species.name,
      startGx: pos.x,
      startGy: pos.y,
      scene: this.scene,
      layer: this.layer,
      grid: this.grid,
      personality: params.personality,
      stats: params.stats,
      draggable: params.draggable,
      onSelect: params.onSelect,
      getPhaserAnimKey: (spId, clipId) => this.animKeys.get(`${spId}:${clipId}`) ?? null,
    });

    inst.setAiEnabled(this.aiEnabled);
    this.instances.set(id, inst);
    return inst;
  }

  public despawn(instanceId: string) {
    const inst = this.instances.get(instanceId);
    if (inst) {
      inst.destroy();
      this.instances.delete(instanceId);
    }
  }

  public clear() {
    for (const inst of this.instances.values()) {
      inst.destroy();
    }
    this.instances.clear();
  }

  public getInstances(): DragonInstance[] {
    return Array.from(this.instances.values());
  }

  public getSnapshots(): DragonInstanceSnapshot[] {
    return Array.from(this.instances.values()).map((i) => i.getSnapshot());
  }

  public getRegisteredAssets(): AssetRecord[] {
    return Array.from(this.assetMap.values());
  }

  public update(time: number, deltaMs: number) {
    if (this.instances.size === 0) return;
    const all = Array.from(this.instances.values());
    for (const inst of all) {
      const neighbors = all
        .filter((other) => other.instanceId !== inst.instanceId)
        .map((other) => {
          const p = other.getPosition();
          return { id: other.instanceId, gx: p.gx, gy: p.gy };
        });
      inst.update(time, deltaMs, neighbors, this.enableCollision);
    }
  }
}
