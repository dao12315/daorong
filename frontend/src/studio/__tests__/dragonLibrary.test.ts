import { beforeEach, describe, expect, it } from 'vitest';
import { resetStudioDbToSeed } from '../storage/studioDb';
import { slugifySpeciesId, useStudioStore } from '../store/useStudioStore';

describe('M1: Dragon Animation Studio - Dragon Library & Store', () => {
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

  it('loads seeded fire-dragon species, assets, and 9 island configs', () => {
    const state = useStudioStore.getState();
    expect(state.isLoaded).toBe(true);
    expect(state.speciesList.length).toBeGreaterThanOrEqual(1);
    const fireDragon = state.speciesList.find((s) => s.id === 'fire-dragon');
    expect(fireDragon).toBeDefined();
    expect(fireDragon?.animations).toHaveLength(4);
    expect(fireDragon?.states).toHaveLength(5);
    expect(Object.keys(state.islandConfigs)).toHaveLength(9);
  });

  it('slugifies species IDs cleanly', () => {
    expect(slugifySpeciesId('Frost Wyvern!')).toBe('frost-wyvern');
    expect(slugifySpeciesId('  Arcane   Dragon 2 ')).toBe('arcane-dragon-2');
  });

  it('creates a new species and rejects duplicate IDs', async () => {
    const res1 = await useStudioStore.getState().createSpecies({
      name: 'Frost Wyvern',
      element: 'ice',
      description: 'Rồng băng',
    });
    expect(res1.ok).toBe(true);
    expect(res1.species?.id).toBe('frost-wyvern');

    const resDup = await useStudioStore.getState().createSpecies({
      name: 'Frost Wyvern',
      element: 'ice',
    });
    expect(resDup.ok).toBe(false);
    expect(resDup.error).toContain('đã tồn tại');
  });

  it('duplicates, updates, and deletes a species cleanly', async () => {
    const cloned = await useStudioStore.getState().duplicateSpecies('fire-dragon');
    expect(cloned).not.toBeNull();
    expect(cloned?.id).toBe('fire-dragon-copy');
    expect(cloned?.name).toBe('Ember Fire Dragon (Copy)');

    await useStudioStore.getState().updateSpecies('fire-dragon-copy', {
      name: 'Crimson Dragon',
      version: '1.1.0',
    });

    const updated = useStudioStore
      .getState()
      .speciesList.find((s) => s.id === 'fire-dragon-copy');
    expect(updated?.name).toBe('Crimson Dragon');
    expect(updated?.version).toBe('1.1.0');

    useStudioStore.getState().addSampleInstance('fire-dragon-copy', 'ember_volcano', 'Ignis');
    expect(
      useStudioStore
        .getState()
        .sampleInstances.some((i) => i.speciesId === 'fire-dragon-copy')
    ).toBe(true);

    await useStudioStore.getState().deleteSpecies('fire-dragon-copy');
    expect(
      useStudioStore.getState().speciesList.some((s) => s.id === 'fire-dragon-copy')
    ).toBe(false);
    expect(
      useStudioStore
        .getState()
        .sampleInstances.some((i) => i.speciesId === 'fire-dragon-copy')
    ).toBe(false);
  });
});
