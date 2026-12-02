import Phaser from 'phaser';
import { ISLANDS_CONFIG } from '../../config/islands.config';
import { PixelAssetGenerator } from '../assets/PixelAssetGenerator';
import { useGameStore } from '../../store/useGameStore';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload() {
    // Load smooth-cartoon 12-15fps atlases & separate shadow layer for both dragons
    for (const id of ['ember_pup', 'aqua_sprout'] as const) {
      this.load.image(`${id}_baby_shadow`, `/assets/dragons/${id}/baby/shadow.png`);
      this.load.atlas(
        `${id}_baby_front`,
        `/assets/dragons/${id}/baby/front/${id}_baby_front.png`,
        `/assets/dragons/${id}/baby/front/${id}_baby_front.json`
      );
      this.load.atlas(
        `${id}_baby_back`,
        `/assets/dragons/${id}/baby/back/${id}_baby_back.png`,
        `/assets/dragons/${id}/baby/back/${id}_baby_back.json`
      );
    }

    const loadedKeys = new Set<string>();
    for (const island of ISLANDS_CONFIG) {
      if (island.customArt && !loadedKeys.has(island.customArt.textureKey)) {
        loadedKeys.add(island.customArt.textureKey);
        this.load.image(island.customArt.textureKey, island.customArt.assetUrl);
      }
      if (island.customObjects) {
        for (const obj of island.customObjects) {
          if (!loadedKeys.has(obj.textureKey)) {
            loadedKeys.add(obj.textureKey);
            this.load.image(obj.textureKey, obj.assetUrl);
          }
        }
      }
    }
  }

  public create() {
    PixelAssetGenerator.generateAll(this);
    const initialIslandId = useGameStore.getState().currentIslandId;
    this.scene.start('BaseIslandScene', { islandId: initialIslandId });
  }
}
