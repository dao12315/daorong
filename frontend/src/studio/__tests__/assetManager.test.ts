import { beforeEach, describe, expect, it } from 'vitest';
import { resetStudioDbToSeed } from '../storage/studioDb';
import { useStudioStore } from '../store/useStudioStore';
import {
  buildFrameRefsFromIndices,
  computeGridCut,
  validateImageFile,
} from '../utils/assetUtils';

describe('M2: Asset Manager - Validation, Sprite Cutter & Store', () => {
  beforeEach(async () => {
    await resetStudioDbToSeed();
    useStudioStore.setState({
      isStudioOpen: false,
      isLoaded: false,
      selectedSpeciesId: null,
      speciesList: [],
      assets: [],
      islandConfigs: {},
    });
    await useStudioStore.getState().initProject();
  });

  it('validates PNG and WebP files and rejects unsupported/empty files', () => {
    expect(validateImageFile({ name: 'dragon.png', type: 'image/png', size: 1024 }).valid).toBe(
      true
    );
    expect(validateImageFile({ name: 'dragon.webp', type: 'image/webp', size: 512 }).valid).toBe(
      true
    );
    expect(validateImageFile({ name: 'bad.jpg', type: 'image/jpeg', size: 512 }).valid).toBe(
      false
    );
    expect(validateImageFile({ name: 'empty.png', type: 'image/png', size: 0 }).valid).toBe(
      false
    );
  });

  it('computes grid cut accurately and warns on non-divisible dimensions', () => {
    const exact = computeGridCut(3200, 640, 160, 160);
    expect(exact.cols).toBe(20);
    expect(exact.rows).toBe(4);
    expect(exact.totalFrames).toBe(80);
    expect(exact.warnings).toHaveLength(0);

    const uneven = computeGridCut(300, 200, 128, 128);
    expect(uneven.cols).toBe(2);
    expect(uneven.rows).toBe(1);
    expect(uneven.remainderX).toBe(44);
    expect(uneven.remainderY).toBe(72);
    expect(uneven.warnings.length).toBeGreaterThan(0);
  });

  it('builds SpriteFrameRefs preserving pixel coordinates', () => {
    const refs = buildFrameRefsFromIndices(
      {
        id: 'asset_fire_dragon_sheet',
        cols: 20,
        frameWidth: 160,
        frameHeight: 160,
        totalFrames: 80,
      },
      [0, 21]
    );
    expect(refs).toHaveLength(2);
    expect(refs[0]).toMatchObject({ sheetIndex: 0, x: 0, y: 0, width: 160, height: 160 });
    expect(refs[1]).toMatchObject({ sheetIndex: 21, x: 160, y: 160, width: 160, height: 160 });
  });

  it('adds, updates, assigns frames to animation, and deletes assets cleanly', async () => {
    await useStudioStore.getState().addAssets([
      {
        id: 'asset_test_sheet',
        speciesId: 'fire-dragon',
        name: 'test_sheet.webp',
        format: 'spritesheet',
        src: 'data:image/webp;base64,AAAA',
        width: 512,
        height: 256,
        frameWidth: 128,
        frameHeight: 128,
        cols: 4,
        rows: 2,
        totalFrames: 8,
        hasAlpha: true,
        byteSize: 2048,
        createdAt: new Date().toISOString(),
      },
    ]);

    expect(useStudioStore.getState().assets.some((a) => a.id === 'asset_test_sheet')).toBe(true);

    const clip = await useStudioStore.getState().assignAssetFramesToAnimation({
      speciesId: 'fire-dragon',
      assetId: 'asset_test_sheet',
      frameIndices: [0, 1, 2, 3],
      targetAnimationId: '__new__',
      newAnimation: {
        name: 'breathing_fire',
        displayName: 'Breathing Fire',
        category: 'skill',
        fps: 15,
      },
    });

    expect(clip).not.toBeNull();
    expect(clip?.frames).toHaveLength(4);
    expect(clip?.fps).toBe(15);

    await useStudioStore.getState().deleteAsset('asset_test_sheet');
    expect(useStudioStore.getState().assets.some((a) => a.id === 'asset_test_sheet')).toBe(false);
  });
});
