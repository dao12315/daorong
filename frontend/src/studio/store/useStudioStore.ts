import { create } from 'zustand';
import type { IslandId } from '../../config/islands.config';
import type {
  AnimationCategory,
  AnimationClip,
  AssetRecord,
  DragonInstanceData,
  DragonSpecies,
  ElementType,
  IslandStudioConfig,
  StudioModuleKey,
} from '../../runtime/types';
import { createBlankSpecies } from '../storage/seedData';
import {
  deleteAssetFromDb,
  deleteSpeciesFromDb,
  loadStudioProject,
  resetStudioDbToSeed,
  saveAssetToDb,
  saveIslandConfigToDb,
  saveSpeciesToDb,
} from '../storage/studioDb';
import { buildFrameRefsFromIndices } from '../utils/assetUtils';

export function slugifySpeciesId(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'dragon-species';
}

interface StudioStoreState {
  isStudioOpen: boolean;
  activeModule: StudioModuleKey;
  isLoaded: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  selectedSpeciesId: string | null;

  speciesList: DragonSpecies[];
  assets: AssetRecord[];
  islandConfigs: Record<string, IslandStudioConfig>;
  sampleInstances: DragonInstanceData[];

  openStudio: (module?: StudioModuleKey) => void;
  closeStudio: () => void;
  setActiveModule: (module: StudioModuleKey) => void;
  initProject: () => Promise<void>;
  selectSpecies: (speciesId: string | null) => void;

  createSpecies: (input: {
    id?: string;
    name: string;
    element: ElementType;
    description?: string;
  }) => Promise<{ ok: boolean; error?: string; species?: DragonSpecies }>;

  updateSpecies: (
    speciesId: string,
    patch: Partial<Omit<DragonSpecies, 'id' | 'createdAt'>>
  ) => Promise<void>;

  duplicateSpecies: (speciesId: string) => Promise<DragonSpecies | null>;
  deleteSpecies: (speciesId: string) => Promise<void>;
  resetProjectToSeed: () => Promise<void>;

  addSampleInstance: (speciesId: string, islandId: IslandId, nickname?: string) => void;
  removeSampleInstance: (instanceId: string) => void;

  // M2: Asset Manager actions
  addAssets: (records: AssetRecord[]) => Promise<void>;
  updateAsset: (assetId: string, patch: Partial<Omit<AssetRecord, 'id' | 'createdAt'>>) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;
  assignAssetFramesToAnimation: (params: {
    speciesId: string;
    assetId: string;
    frameIndices: number[];
    targetAnimationId: string | '__new__';
    newAnimation?: {
      name: string;
      displayName: string;
      category: AnimationCategory;
      fps: number;
    };
  }) => Promise<AnimationClip | null>;

  // M5-M8: Island Studio Config
  updateIslandConfig: (
    islandId: IslandId,
    patch: Partial<Omit<IslandStudioConfig, 'islandId'>>
  ) => Promise<void>;
}

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  isStudioOpen: false,
  activeModule: 'dashboard',
  isLoaded: false,
  isLoading: false,
  errorMessage: null,
  selectedSpeciesId: null,

  speciesList: [],
  assets: [],
  islandConfigs: {},
  sampleInstances: [
    {
      instanceId: 'inst_ember_01',
      speciesId: 'fire-dragon',
      nickname: 'Ember',
      islandId: 'dragon_haven',
      position: { x: 8, y: 8 },
      currentStateId: 'state_walking',
      stats: { hunger: 78, energy: 92, happiness: 85 },
      personality: {
        curiosity: 70,
        playfulness: 80,
        laziness: 25,
        aggression: 10,
        shyness: 15,
      },
      scale: 0.67,
    },
  ],

  openStudio: (module) => {
    set((s) => ({
      isStudioOpen: true,
      activeModule: module ?? s.activeModule,
    }));
    if (!get().isLoaded && !get().isLoading) {
      void get().initProject();
    }
  },

  closeStudio: () => set({ isStudioOpen: false }),

  setActiveModule: (activeModule) => set({ activeModule }),

  initProject: async () => {
    set({ isLoading: true, errorMessage: null });
    try {
      const data = await loadStudioProject();
      const firstId = data.species[0]?.id ?? null;
      set((s) => ({
        speciesList: data.species,
        assets: data.assets,
        islandConfigs: data.islandConfigs,
        selectedSpeciesId:
          s.selectedSpeciesId && data.species.some((sp) => sp.id === s.selectedSpeciesId)
            ? s.selectedSpeciesId
            : firstId,
        isLoaded: true,
        isLoading: false,
      }));
    } catch (err) {
      set({
        isLoading: false,
        errorMessage: err instanceof Error ? err.message : 'Failed to load studio project',
      });
    }
  },

  selectSpecies: (selectedSpeciesId) => set({ selectedSpeciesId }),

  createSpecies: async ({ id, name, element, description }) => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return { ok: false, error: 'Tên loài rồng không được để trống.' };
    }
    const candidateId = slugifySpeciesId(id?.trim() || trimmedName);
    const existing = get().speciesList;
    if (existing.some((s) => s.id === candidateId)) {
      return { ok: false, error: `ID "${candidateId}" đã tồn tại. Vui lòng chọn ID khác.` };
    }

    const created = createBlankSpecies({
      id: candidateId,
      name: trimmedName,
      element,
      description: description?.trim() ?? '',
    });

    await saveSpeciesToDb(created);
    set((s) => ({
      speciesList: [...s.speciesList, created],
      selectedSpeciesId: created.id,
    }));

    return { ok: true, species: created };
  },

  updateSpecies: async (speciesId, patch) => {
    const target = get().speciesList.find((s) => s.id === speciesId);
    if (!target) return;

    const updated: DragonSpecies = {
      ...target,
      ...patch,
      id: target.id,
      createdAt: target.createdAt,
      updatedAt: new Date().toISOString(),
    };

    await saveSpeciesToDb(updated);
    set((s) => ({
      speciesList: s.speciesList.map((sp) => (sp.id === speciesId ? updated : sp)),
    }));
  },

  duplicateSpecies: async (speciesId) => {
    const source = get().speciesList.find((s) => s.id === speciesId);
    if (!source) return null;

    const existingIds = new Set(get().speciesList.map((s) => s.id));
    let copyIndex = 1;
    let nextId = `${source.id}-copy`;
    while (existingIds.has(nextId)) {
      copyIndex += 1;
      nextId = `${source.id}-copy-${copyIndex}`;
    }

    const now = new Date().toISOString();
    const cloned: DragonSpecies = {
      ...JSON.parse(JSON.stringify(source)),
      id: nextId,
      name: `${source.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };

    await saveSpeciesToDb(cloned);
    set((s) => ({
      speciesList: [...s.speciesList, cloned],
      selectedSpeciesId: cloned.id,
    }));
    return cloned;
  },

  deleteSpecies: async (speciesId) => {
    await deleteSpeciesFromDb(speciesId);
    set((s) => {
      const nextList = s.speciesList.filter((sp) => sp.id !== speciesId);
      const nextSelected =
        s.selectedSpeciesId === speciesId ? (nextList[0]?.id ?? null) : s.selectedSpeciesId;
      return {
        speciesList: nextList,
        selectedSpeciesId: nextSelected,
        sampleInstances: s.sampleInstances.filter((inst) => inst.speciesId !== speciesId),
      };
    });
  },

  resetProjectToSeed: async () => {
    const data = await resetStudioDbToSeed();
    set({
      speciesList: data.species,
      assets: data.assets,
      islandConfigs: data.islandConfigs,
      selectedSpeciesId: data.species[0]?.id ?? null,
    });
  },

  addSampleInstance: (speciesId, islandId, nickname) => {
    const species = get().speciesList.find((s) => s.id === speciesId);
    if (!species) return;
    const count = get().sampleInstances.filter((i) => i.speciesId === speciesId).length + 1;
    const inst: DragonInstanceData = {
      instanceId: `inst_${speciesId}_${Date.now().toString(36)}`,
      speciesId,
      nickname: nickname?.trim() || `${species.name} #${count}`,
      islandId,
      position: { x: 7 + (count % 5), y: 7 + (count % 4) },
      currentStateId: species.states[0]?.id ?? 'state_idle',
      stats: { hunger: 85, energy: 90, happiness: 80 },
      personality: { ...species.behavior.defaultPersonality },
      scale: species.movement.spriteScale,
    };
    set((s) => ({ sampleInstances: [...s.sampleInstances, inst] }));
  },

  removeSampleInstance: (instanceId) => {
    set((s) => ({
      sampleInstances: s.sampleInstances.filter((i) => i.instanceId !== instanceId),
    }));
  },

  addAssets: async (records) => {
    if (records.length === 0) return;
    for (const r of records) {
      await saveAssetToDb(r);
    }
    set((s) => ({
      assets: [...s.assets, ...records],
    }));
  },

  updateAsset: async (assetId, patch) => {
    const existing = get().assets.find((a) => a.id === assetId);
    if (!existing) return;
    const updated: AssetRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
    };
    await saveAssetToDb(updated);
    set((s) => ({
      assets: s.assets.map((a) => (a.id === assetId ? updated : a)),
    }));
  },

  deleteAsset: async (assetId) => {
    await deleteAssetFromDb(assetId);
    const affectedSpecies = get().speciesList.filter((sp) => sp.spriteSheetAssetId === assetId);
    for (const sp of affectedSpecies) {
      await saveSpeciesToDb({
        ...sp,
        spriteSheetAssetId: null,
        updatedAt: new Date().toISOString(),
      });
    }
    set((s) => ({
      assets: s.assets.filter((a) => a.id !== assetId),
      speciesList: s.speciesList.map((sp) =>
        sp.spriteSheetAssetId === assetId
          ? { ...sp, spriteSheetAssetId: null, updatedAt: new Date().toISOString() }
          : sp
      ),
    }));
  },

  assignAssetFramesToAnimation: async ({
    speciesId,
    assetId,
    frameIndices,
    targetAnimationId,
    newAnimation,
  }) => {
    const species = get().speciesList.find((sp) => sp.id === speciesId);
    const asset = get().assets.find((a) => a.id === assetId);
    if (!species || !asset || frameIndices.length === 0) return null;

    const frames = buildFrameRefsFromIndices(asset, frameIndices);
    if (frames.length === 0) return null;

    let resultClip: AnimationClip;
    let nextAnimations: AnimationClip[];

    if (targetAnimationId === '__new__') {
      const clipName = (newAnimation?.name.trim() || 'custom_anim')
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_');
      resultClip = {
        id: `anim_${Date.now().toString(36)}`,
        name: clipName,
        displayName: newAnimation?.displayName.trim() || clipName,
        category: newAnimation?.category ?? 'custom',
        assetId,
        frames,
        fps: Math.max(1, newAnimation?.fps ?? 12),
        loop: true,
        reverse: false,
        playbackSpeed: 1,
        events: [],
      };
      nextAnimations = [...species.animations, resultClip];
    } else {
      const existing = species.animations.find((a) => a.id === targetAnimationId);
      if (!existing) return null;
      resultClip = {
        ...existing,
        assetId,
        frames,
      };
      nextAnimations = species.animations.map((a) =>
        a.id === targetAnimationId ? resultClip : a
      );
    }

    await get().updateSpecies(speciesId, {
      animations: nextAnimations,
      spriteSheetAssetId: species.spriteSheetAssetId ?? assetId,
    });
    return resultClip;
  },

  updateIslandConfig: async (islandId, patch) => {
    const current = get().islandConfigs[islandId];
    if (!current) return;
    const updated: IslandStudioConfig = {
      ...current,
      ...patch,
      islandId,
    };
    await saveIslandConfigToDb(updated);
    set((s) => ({
      islandConfigs: {
        ...s.islandConfigs,
        [islandId]: updated,
      },
    }));
  },
}));
