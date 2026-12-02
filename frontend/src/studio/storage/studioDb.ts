import type { AssetRecord, DragonSpecies, IslandStudioConfig } from '../../runtime/types';
import { createSeedAssets, createSeedIslandConfigs, createSeedSpecies } from './seedData';

const DB_NAME = 'dragon_animation_studio_db';
const DB_VERSION = 1;

const STORES = {
  SPECIES: 'species',
  ASSETS: 'assets',
  ISLANDS: 'islandConfigs',
} as const;

export interface StudioProjectData {
  species: DragonSpecies[];
  assets: AssetRecord[];
  islandConfigs: Record<string, IslandStudioConfig>;
}

// In-memory fallback for environments without IndexedDB (e.g., Node/Vitest)
const memoryFallback: {
  initialized: boolean;
  species: Map<string, DragonSpecies>;
  assets: Map<string, AssetRecord>;
  islandConfigs: Map<string, IslandStudioConfig>;
} = {
  initialized: false,
  species: new Map(),
  assets: new Map(),
  islandConfigs: new Map(),
};

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function ensureMemorySeeded() {
  if (memoryFallback.initialized) return;
  for (const s of createSeedSpecies()) memoryFallback.species.set(s.id, s);
  for (const a of createSeedAssets()) memoryFallback.assets.set(a.id, a);
  const islands = createSeedIslandConfigs();
  for (const [id, cfg] of Object.entries(islands)) {
    memoryFallback.islandConfigs.set(id, cfg);
  }
  memoryFallback.initialized = true;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.SPECIES)) {
        db.createObjectStore(STORES.SPECIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ASSETS)) {
        db.createObjectStore(STORES.ASSETS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ISLANDS)) {
        db.createObjectStore(STORES.ISLANDS, { keyPath: 'islandId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function putInStore<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function deleteFromStore(db: IDBDatabase, storeName: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function clearStore(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadStudioProject(): Promise<StudioProjectData> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    return {
      species: Array.from(memoryFallback.species.values()),
      assets: Array.from(memoryFallback.assets.values()),
      islandConfigs: Object.fromEntries(memoryFallback.islandConfigs.entries()),
    };
  }

  const db = await openDb();
  let species = await getAllFromStore<DragonSpecies>(db, STORES.SPECIES);
  let assets = await getAllFromStore<AssetRecord>(db, STORES.ASSETS);
  let islandList = await getAllFromStore<IslandStudioConfig>(db, STORES.ISLANDS);

  // Remove deleted light-dragon if cached in IndexedDB
  if (species.some((s) => s.id === 'light-dragon')) {
    species = species.filter((s) => s.id !== 'light-dragon');
    await deleteFromStore(db, STORES.SPECIES, 'light-dragon');
  }
  if (assets.some((a) => a.id === 'asset_light_dragon_sheet')) {
    assets = assets.filter((a) => a.id !== 'asset_light_dragon_sheet');
    await deleteFromStore(db, STORES.ASSETS, 'asset_light_dragon_sheet');
  }

  if (species.length === 0) {
    species = createSeedSpecies();
    for (const s of species) await putInStore(db, STORES.SPECIES, s);
  }
  if (assets.length === 0) {
    assets = createSeedAssets();
    for (const a of assets) await putInStore(db, STORES.ASSETS, a);
  }
  if (islandList.length === 0) {
    const seededIslands = createSeedIslandConfigs();
    islandList = Object.values(seededIslands);
    for (const cfg of islandList) await putInStore(db, STORES.ISLANDS, cfg);
  }

  const islandConfigs: Record<string, IslandStudioConfig> = {};
  for (const cfg of islandList) {
    islandConfigs[cfg.islandId] = cfg;
  }

  return { species, assets, islandConfigs };
}

export async function saveSpeciesToDb(species: DragonSpecies): Promise<void> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    memoryFallback.species.set(species.id, species);
    return;
  }
  const db = await openDb();
  await putInStore(db, STORES.SPECIES, species);
}

export async function deleteSpeciesFromDb(speciesId: string): Promise<void> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    memoryFallback.species.delete(speciesId);
    return;
  }
  const db = await openDb();
  await deleteFromStore(db, STORES.SPECIES, speciesId);
}

export async function saveAssetToDb(asset: AssetRecord): Promise<void> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    memoryFallback.assets.set(asset.id, asset);
    return;
  }
  const db = await openDb();
  await putInStore(db, STORES.ASSETS, asset);
}

export async function deleteAssetFromDb(assetId: string): Promise<void> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    memoryFallback.assets.delete(assetId);
    return;
  }
  const db = await openDb();
  await deleteFromStore(db, STORES.ASSETS, assetId);
}

export async function saveIslandConfigToDb(cfg: IslandStudioConfig): Promise<void> {
  if (!hasIndexedDb()) {
    ensureMemorySeeded();
    memoryFallback.islandConfigs.set(cfg.islandId, cfg);
    return;
  }
  const db = await openDb();
  await putInStore(db, STORES.ISLANDS, cfg);
}

export async function resetStudioDbToSeed(): Promise<StudioProjectData> {
  const species = createSeedSpecies();
  const assets = createSeedAssets();
  const islandConfigs = createSeedIslandConfigs();

  if (!hasIndexedDb()) {
    memoryFallback.species = new Map(species.map((s) => [s.id, s]));
    memoryFallback.assets = new Map(assets.map((a) => [a.id, a]));
    memoryFallback.islandConfigs = new Map(Object.entries(islandConfigs));
    memoryFallback.initialized = true;
    return { species, assets, islandConfigs };
  }

  const db = await openDb();
  await clearStore(db, STORES.SPECIES);
  await clearStore(db, STORES.ASSETS);
  await clearStore(db, STORES.ISLANDS);

  for (const s of species) await putInStore(db, STORES.SPECIES, s);
  for (const a of assets) await putInStore(db, STORES.ASSETS, a);
  for (const cfg of Object.values(islandConfigs)) await putInStore(db, STORES.ISLANDS, cfg);

  return { species, assets, islandConfigs };
}
