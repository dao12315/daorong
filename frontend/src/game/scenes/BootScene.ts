import Phaser from 'phaser';
import { ISLANDS_CONFIG } from '../../config/islands.config';
import { PixelAssetGenerator } from '../assets/PixelAssetGenerator';
import { useGameStore } from '../../store/useGameStore';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload() {
    this.load.spritesheet('fire_dragon_sheet', '/assets/dragons/fire_dragon_sheet.png', {
      frameWidth: 160,
      frameHeight: 160,
    });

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
