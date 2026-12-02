import { create } from 'zustand';
import { ISLANDS_BY_ID, ISLANDS_CONFIG, IslandId } from '../config/islands.config';

export type HudTheme = 'dark' | 'wood';

export interface IslandProgressState {
  level: number;
  exp: number;
  expToNext: number;
  maxSlots: number; // 6 default, expandable to 9
  occupiedDragons: number; // 0 in Phase 1
}

interface GameStoreState {
  currentIslandId: IslandId;
  playerLevel: number;
  playerExp: number;
  playerExpToNext: number;
  gold: number;
  gems: number;
  devPreviewMode: boolean;
  hudTheme: HudTheme;
  debugOverlay: boolean;
  isWorldMapOpen: boolean;
  isIslandDetailOpen: boolean;
  isSettingsOpen: boolean;
  transitioningTo: IslandId | null;
  toastMessage: string | null;
  islandStates: Record<IslandId, IslandProgressState>;
  islandResources: Record<IslandId, number>;

  // Actions
  setCurrentIsland: (islandId: IslandId) => void;
  setTransitioningTo: (islandId: IslandId | null) => void;
  toggleDevPreviewMode: () => void;
  setPlayerLevel: (level: number) => void;
  setHudTheme: (theme: HudTheme) => void;
  setDebugOverlay: (enabled: boolean) => void;
  setWorldMapOpen: (open: boolean) => void;
  setIslandDetailOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  upgradeCurrentIsland: () => boolean;
  isIslandUnlocked: (islandId: IslandId) => boolean;
}

const initialIslandStates = ISLANDS_CONFIG.reduce(
  (acc, island) => {
    acc[island.id] = {
      level: island.id === 'dragon_haven' ? 3 : 1,
      exp: island.id === 'dragon_haven' ? 120 : 0,
      expToNext: island.id === 'dragon_haven' ? 200 : 150,
      maxSlots: island.id === 'dragon_haven' ? 7 : 6,
      occupiedDragons: island.id === 'dragon_haven' ? 2 : 0,
    };
    return acc;
  },
  {} as Record<IslandId, IslandProgressState>
);

const initialResources = ISLANDS_CONFIG.reduce(
  (acc, island) => {
    acc[island.id] = island.resource.defaultAmount;
    return acc;
  },
  {} as Record<IslandId, number>
);

export const useGameStore = create<GameStoreState>((set, get) => ({
  currentIslandId: 'dragon_haven',
  playerLevel: 12,
  playerExp: 680,
  playerExpToNext: 1000,
  gold: 15240,
  gems: 120,
  devPreviewMode: false,
  hudTheme: 'dark',
  debugOverlay: false,
  isWorldMapOpen: false,
  isIslandDetailOpen: false,
  isSettingsOpen: false,
  transitioningTo: null,
  toastMessage: null,
  islandStates: initialIslandStates,
  islandResources: initialResources,

  setCurrentIsland: (islandId) => set({ currentIslandId: islandId }),
  setTransitioningTo: (islandId) => set({ transitioningTo: islandId }),
  toggleDevPreviewMode: () =>
    set((s) => ({ devPreviewMode: !s.devPreviewMode })),
  setPlayerLevel: (level) => set({ playerLevel: Math.max(1, Math.min(500, level)) }),
  setHudTheme: (hudTheme) => set({ hudTheme }),
  setDebugOverlay: (debugOverlay) => set({ debugOverlay }),
  setWorldMapOpen: (isWorldMapOpen) => set({ isWorldMapOpen }),
  setIslandDetailOpen: (isIslandDetailOpen) => set({ isIslandDetailOpen }),
  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),

  showToast: (toastMessage) => set({ toastMessage }),
  clearToast: () => set({ toastMessage: null }),

  isIslandUnlocked: (islandId) => {
    const { devPreviewMode, playerLevel } = get();
    if (devPreviewMode) return true;
    const cfg = ISLANDS_BY_ID[islandId];
    return playerLevel >= cfg.unlockPlayerLevel;
  },

  upgradeCurrentIsland: () => {
    const { currentIslandId, gold, islandStates } = get();
    const cur = islandStates[currentIslandId];
    const upgradeCost = cur.level * 1200;
    if (gold < upgradeCost) {
      set({ toastMessage: `Cần ${upgradeCost.toLocaleString()} Gold để nâng cấp đảo!` });
      return false;
    }

    const nextLevel = cur.level + 1;
    // Unlock slots 7, 8, 9 as island levels up (Lv2 -> 7, Lv4 -> 8, Lv6 -> 9)
    const nextSlots = Math.min(9, 6 + Math.floor(nextLevel / 2));

    set({
      gold: gold - upgradeCost,
      islandStates: {
        ...islandStates,
        [currentIslandId]: {
          ...cur,
          level: nextLevel,
          exp: 0,
          expToNext: Math.round(cur.expToNext * 1.4),
          maxSlots: Math.max(cur.maxSlots, nextSlots),
        },
      },
      toastMessage:
        nextSlots > cur.maxSlots
          ? `${ISLANDS_BY_ID[currentIslandId].name} đạt Lv.${nextLevel}! Mở khóa Slot rồng #${nextSlots}!`
          : `${ISLANDS_BY_ID[currentIslandId].name} đã nâng lên Lv.${nextLevel}!`,
    });
    return true;
  },
}));
