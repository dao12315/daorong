import { describe, expect, it } from 'vitest';
import { createBlankSpecies, createSeedAssets, createSeedSpecies } from '../storage/seedData';
import { validateSpeciesForExport } from '../validation/validateSpecies';

describe('M7: Export Center - Pre-export Validation', () => {
  it('passes seeded fire-dragon species without errors', () => {
    const [fireDragon] = createSeedSpecies();
    const assets = createSeedAssets();
    const issues = validateSpeciesForExport(fireDragon, assets);
    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
  });

  it('flags missing animations and missing asset references as errors', () => {
    const blank = createBlankSpecies({
      id: 'empty-dragon',
      name: 'Empty Dragon',
      element: 'wind',
    });
    blank.spriteSheetAssetId = 'non_existent_asset';

    const issues = validateSpeciesForExport(blank, []);
    const errors = issues.filter((i) => i.severity === 'error');
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });
});
