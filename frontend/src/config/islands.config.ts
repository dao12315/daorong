export type IslandId =
  | 'dragon_haven'
  | 'breeding_isle'
  | 'evolution_peak'
  | 'ember_volcano'
  | 'frost_sanctuary'
  | 'ancient_forest'
  | 'battle_arena'
  | 'sky_expedition'
  | 'dragon_treasury';

export type AmbientEffectType =
  | 'sparkles'
  | 'magic_dust'
  | 'sun_rays'
  | 'embers'
  | 'snow'
  | 'fireflies'
  | 'wind_dust'
  | 'fast_clouds'
  | 'gold_sparkle';

export type DecorType =
  | 'wooden_cabin'
  | 'pond'
  | 'round_tree'
  | 'flower_bush'
  | 'pebble_rock'
  | 'pink_crystal'
  | 'purple_crystal'
  | 'cozy_nest'
  | 'waterfall_edge'
  | 'golden_temple'
  | 'ruined_pillar'
  | 'stone_stairs'
  | 'volcano_crater'
  | 'lava_pool'
  | 'obsidian_spike'
  | 'gear_forge'
  | 'ice_peak'
  | 'ice_crystal'
  | 'snow_pine'
  | 'frozen_pond'
  | 'ancient_tree'
  | 'vine_cluster'
  | 'herb_garden'
  | 'arena_stand'
  | 'arena_pillar'
  | 'banner_red'
  | 'banner_blue'
  | 'airship_dock'
  | 'wooden_mast'
  | 'docked_airship'
  | 'gold_gate'
  | 'gold_mound'
  | 'treasure_chest'
  | 'gilded_pillar';

export interface DecorPlacement {
  gridX: number;
  gridY: number;
  type: DecorType;
  scale?: number;
  flipX?: boolean;
  poiKind?: string;
}

export interface CustomIslandArtSpec {
  textureKey: string;
  assetUrl: string;
  width: number;
  height: number;
  diamondMidY: number;
  grassBottomY: number;
}

export interface CustomObjectPlacement {
  textureKey: string;
  assetUrl: string;
  gridX: number;
  gridY: number;
  targetWidth: number;
  originY?: number;
  poiKind?: string;
}

export interface IslandConfig {
  id: IslandId;
  order: number;
  name: string;
  unlockPlayerLevel: number;
  description: string;
  customArt?: CustomIslandArtSpec;
  customObjects?: CustomObjectPlacement[];
  skyColors: {
    top: string;
    bottom: string;
  };
  groundColors: {
    primary: string;
    secondary: string;
    accent: string;
    edge: string;
    borderTrim: string;
  };
  cliffColors: {
    top: string;
    mid: string;
    dark: string;
    vein?: string;
  };
  cloudTint: number;
  cloudSpeed: number;
  ambientType: AmbientEffectType;
  ambientColor: number;
  resource: {
    id: string;
    name: string;
    emoji: string;
    color: string;
    defaultAmount: number;
  };
  mapPosition: {
    xPct: number;
    yPct: number;
  };
  perimeterDecor: DecorPlacement[];
}

export const GRID_SIZE = 18;
export const WALKABLE_MIN = 3;
export const WALKABLE_MAX = 14; // 3..14 inclusive = 12x12 inner flat tiles
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export const ISLANDS_CONFIG: IslandConfig[] = [
  {
    id: 'dragon_haven',
    order: 1,
    name: 'Dragon Haven',
    unlockPlayerLevel: 1,
    description: 'Hòn đảo thảo nguyên thanh bình với thảm cỏ xanh mướt, hồ nước trong và căn nhà gỗ ấm áp.',
    customArt: {
      textureKey: 'art_dragon_haven',
      assetUrl: '/assets/islands/dragon_haven.png',
      width: 1182,
      height: 833,
      diamondMidY: 361.5,
      grassBottomY: 686,
    },
    customObjects: [
      {
        textureKey: 'obj_mossy_cottage',
        assetUrl: '/assets/objects/mossy_cottage.png',
        gridX: 4,
        gridY: 1,
        targetWidth: 198,
        originY: 0.86,
        poiKind: 'cottage',
      },
      {
        textureKey: 'obj_rune_shrine',
        assetUrl: '/assets/objects/rune_shrine.png',
        gridX: 1,
        gridY: 6,
        targetWidth: 108,
        originY: 0.88,
        poiKind: 'shrine',
      },
      {
        textureKey: 'obj_giant_mushrooms',
        assetUrl: '/assets/objects/giant_mushrooms.png',
        gridX: 10,
        gridY: 1,
        targetWidth: 90,
        originY: 0.88,
        poiKind: 'mushrooms',
      },
      {
        textureKey: 'obj_waterfall_pond',
        assetUrl: '/assets/objects/waterfall_pond.png',
        gridX: 14,
        gridY: 5,
        targetWidth: 210,
        originY: 0.72,
        poiKind: 'waterfall_pond',
      },
      {
        textureKey: 'obj_rainbow_crystal',
        assetUrl: '/assets/objects/rainbow_crystal.png',
        gridX: 15,
        gridY: 10,
        targetWidth: 82,
        originY: 0.88,
        poiKind: 'crystal',
      },
      {
        textureKey: 'obj_rainbow_crystal',
        assetUrl: '/assets/objects/rainbow_crystal.png',
        gridX: 1,
        gridY: 12,
        targetWidth: 74,
        originY: 0.88,
        poiKind: 'crystal',
      },
    ],
    skyColors: { top: '#5EB8F5', bottom: '#B8E6FF' },
    groundColors: {
      primary: '#6CC24A',
      secondary: '#5BAE3E',
      accent: '#8CE063',
      edge: '#478C30',
      borderTrim: '#3C7529',
    },
    cliffColors: { top: '#8B5A3C', mid: '#6B4229', dark: '#4A2C1A' },
    cloudTint: 0xffffff,
    cloudSpeed: 10,
    ambientType: 'sparkles',
    ambientColor: 0xfff5b8,
    resource: {
      id: 'berries',
      name: 'Berries',
      emoji: '🍓',
      color: '#ef4444',
      defaultAmount: 850,
    },
    mapPosition: { xPct: 14, yPct: 28 },
    perimeterDecor: [
      { gridX: 0, gridY: 2, type: 'round_tree' },
      { gridX: 1, gridY: 1, type: 'wooden_cabin', poiKind: 'cabin', scale: 1.05 },
      { gridX: 1, gridY: 3, type: 'flower_bush' },
      { gridX: 2, gridY: 0, type: 'round_tree', scale: 0.9 },
      { gridX: 3, gridY: 1, type: 'pond', poiKind: 'water', scale: 1.05 },
      { gridX: 5, gridY: 1, type: 'flower_bush' },
      { gridX: 6, gridY: 2, type: 'flower_bush' },
      { gridX: 8, gridY: 1, type: 'pebble_rock' },
      { gridX: 10, gridY: 1, type: 'flower_bush' },
      { gridX: 12, gridY: 1, type: 'pebble_rock' },
      { gridX: 13, gridY: 2, type: 'flower_bush' },
      { gridX: 15, gridY: 1, type: 'round_tree', scale: 1.05 },
      { gridX: 16, gridY: 2, type: 'round_tree', scale: 0.9 },
      { gridX: 15, gridY: 4, type: 'flower_bush' },
      { gridX: 16, gridY: 6, type: 'round_tree' },
      { gridX: 16, gridY: 8, type: 'pebble_rock' },
      { gridX: 15, gridY: 10, type: 'flower_bush' },
      { gridX: 16, gridY: 12, type: 'flower_bush' },
      { gridX: 16, gridY: 14, type: 'round_tree' },
      { gridX: 15, gridY: 16, type: 'pebble_rock' },
      { gridX: 13, gridY: 16, type: 'flower_bush' },
      { gridX: 11, gridY: 16, type: 'flower_bush' },
      { gridX: 9, gridY: 16, type: 'round_tree', scale: 1.05 },
      { gridX: 7, gridY: 16, type: 'flower_bush' },
      { gridX: 5, gridY: 16, type: 'pebble_rock' },
      { gridX: 3, gridY: 16, type: 'flower_bush' },
      { gridX: 1, gridY: 15, type: 'flower_bush' },
      { gridX: 1, gridY: 13, type: 'flower_bush' },
      { gridX: 1, gridY: 11, type: 'pebble_rock' },
      { gridX: 1, gridY: 9, type: 'round_tree' },
      { gridX: 2, gridY: 7, type: 'round_tree', scale: 0.92 },
      { gridX: 1, gridY: 5, type: 'flower_bush' },
    ],
  },
  {
    id: 'breeding_isle',
    order: 2,
    name: 'Breeding Isle',
    unlockPlayerLevel: 5,
    description: 'Đảo pha lê ngọc lam tràn ngập bụi phép hồng tím, thác nước nhỏ và các tổ ấp ven rìa.',
    skyColors: { top: '#6EC8F5', bottom: '#D2F0FF' },
    groundColors: {
      primary: '#52C7A3',
      secondary: '#42B290',
      accent: '#7BE3C1',
      edge: '#2F8F73',
      borderTrim: '#25735C',
    },
    cliffColors: { top: '#78628A', mid: '#594669', dark: '#3B2C47', vein: '#E86AD8' },
    cloudTint: 0xffe8fb,
    cloudSpeed: 12,
    ambientType: 'magic_dust',
    ambientColor: 0xe86ad8,
    resource: {
      id: 'magic_dust',
      name: 'Magic Dust',
      emoji: '✨',
      color: '#e86ad8',
      defaultAmount: 140,
    },
    mapPosition: { xPct: 33, yPct: 34 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'pink_crystal', poiKind: 'crystal' },
      { gridX: 2, gridY: 0, type: 'purple_crystal' },
      { gridX: 4, gridY: 1, type: 'cozy_nest', poiKind: 'nest' },
      { gridX: 7, gridY: 1, type: 'cozy_nest', poiKind: 'nest' },
      { gridX: 10, gridY: 1, type: 'flower_bush' },
      { gridX: 13, gridY: 1, type: 'pink_crystal' },
      { gridX: 15, gridY: 1, type: 'purple_crystal', poiKind: 'crystal' },
      { gridX: 16, gridY: 4, type: 'waterfall_edge', poiKind: 'water' },
      { gridX: 16, gridY: 8, type: 'flower_bush' },
      { gridX: 16, gridY: 12, type: 'pink_crystal' },
      { gridX: 15, gridY: 15, type: 'flower_bush' },
      { gridX: 11, gridY: 16, type: 'purple_crystal' },
      { gridX: 7, gridY: 16, type: 'flower_bush' },
      { gridX: 3, gridY: 16, type: 'pebble_rock' },
      { gridX: 1, gridY: 14, type: 'flower_bush' },
      { gridX: 1, gridY: 10, type: 'cozy_nest', poiKind: 'nest' },
      { gridX: 1, gridY: 6, type: 'flower_bush' },
      { gridX: 0, gridY: 4, type: 'pink_crystal' },
    ],
  },
  {
    id: 'evolution_peak',
    order: 3,
    name: 'Evolution Peak',
    unlockPlayerLevel: 10,
    description: 'Đỉnh thánh địa cổ đại với ngôi đền mái vàng rực rỡ và những cột đá dưới ánh nắng.',
    skyColors: { top: '#6BB6E8', bottom: '#FDE7B0' },
    groundColors: {
      primary: '#D6C596',
      secondary: '#C7B482',
      accent: '#EDE0B7',
      edge: '#9C8A5C',
      borderTrim: '#7D6D46',
    },
    cliffColors: { top: '#9B8962', mid: '#786847', dark: '#54472F', vein: '#F5C542' },
    cloudTint: 0xfff5d6,
    cloudSpeed: 14,
    ambientType: 'sun_rays',
    ambientColor: 0xfde047,
    resource: {
      id: 'sun_shards',
      name: 'Sun Shards',
      emoji: '☀️',
      color: '#facc15',
      defaultAmount: 65,
    },
    mapPosition: { xPct: 54, yPct: 26 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'golden_temple', poiKind: 'temple' },
      { gridX: 4, gridY: 1, type: 'stone_stairs' },
      { gridX: 7, gridY: 1, type: 'ruined_pillar' },
      { gridX: 10, gridY: 1, type: 'flower_bush' },
      { gridX: 14, gridY: 1, type: 'ruined_pillar' },
      { gridX: 16, gridY: 3, type: 'round_tree' },
      { gridX: 16, gridY: 7, type: 'pebble_rock' },
      { gridX: 16, gridY: 11, type: 'ruined_pillar' },
      { gridX: 15, gridY: 15, type: 'pebble_rock' },
      { gridX: 11, gridY: 16, type: 'flower_bush' },
      { gridX: 7, gridY: 16, type: 'ruined_pillar' },
      { gridX: 3, gridY: 16, type: 'pebble_rock' },
      { gridX: 1, gridY: 13, type: 'ruined_pillar' },
      { gridX: 1, gridY: 9, type: 'round_tree' },
      { gridX: 1, gridY: 5, type: 'ruined_pillar' },
    ],
  },
  {
    id: 'ember_volcano',
    order: 4,
    name: 'Ember Volcano',
    unlockPlayerLevel: 30,
    description: 'Hòn đảo núi lửa tro ấm với miệng núi lửa phun trào, dòng dung nham, gai obsidian và lò rèn bánh răng.',
    skyColors: { top: '#3A3452', bottom: '#E8A468' },
    groundColors: {
      primary: '#8C6248',
      secondary: '#6E4B3A',
      accent: '#A67758',
      edge: '#473026',
      borderTrim: '#2E1E17',
    },
    cliffColors: { top: '#3D2E36', mid: '#291E24', dark: '#171115', vein: '#FF6A00' },
    cloudTint: 0x735b6b,
    cloudSpeed: 15,
    ambientType: 'embers',
    ambientColor: 0xff7b00,
    resource: {
      id: 'fire_ore',
      name: 'Fire Ore',
      emoji: '🔥',
      color: '#f97316',
      defaultAmount: 20,
    },
    mapPosition: { xPct: 84, yPct: 30 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'volcano_crater', poiKind: 'volcano', scale: 1.15 },
      { gridX: 1, gridY: 4, type: 'lava_pool', poiKind: 'lava' },
      { gridX: 4, gridY: 1, type: 'lava_pool', poiKind: 'lava' },
      { gridX: 2, gridY: 7, type: 'obsidian_spike' },
      { gridX: 7, gridY: 2, type: 'obsidian_spike' },
      { gridX: 1, gridY: 9, type: 'gear_forge', flipX: true, poiKind: 'forge' },
      { gridX: 9, gridY: 1, type: 'gear_forge', poiKind: 'forge' },
      { gridX: 13, gridY: 1, type: 'obsidian_spike' },
      { gridX: 15, gridY: 2, type: 'lava_pool', poiKind: 'lava' },
      { gridX: 16, gridY: 5, type: 'obsidian_spike' },
      { gridX: 16, gridY: 9, type: 'pebble_rock' },
      { gridX: 16, gridY: 13, type: 'obsidian_spike' },
      { gridX: 15, gridY: 15, type: 'lava_pool', poiKind: 'lava' },
      { gridX: 11, gridY: 16, type: 'obsidian_spike' },
      { gridX: 6, gridY: 16, type: 'pebble_rock' },
      { gridX: 2, gridY: 15, type: 'obsidian_spike' },
      { gridX: 1, gridY: 13, type: 'pebble_rock' },
      { gridX: 1, gridY: 6, type: 'obsidian_spike' },
    ],
  },
  {
    id: 'frost_sanctuary',
    order: 5,
    name: 'Frost Sanctuary',
    unlockPlayerLevel: 50,
    description: 'Thánh địa băng giá với mặt tuyết nén tinh khiết, đỉnh băng nhọn, thông phủ tuyết và hồ băng.',
    skyColors: { top: '#7AB8E8', bottom: '#DFF4FF' },
    groundColors: {
      primary: '#E8F6FF',
      secondary: '#B5E3FA',
      accent: '#FFFFFF',
      edge: '#7EC4EB',
      borderTrim: '#58A3D1',
    },
    cliffColors: { top: '#80BCE0', mid: '#5693BA', dark: '#36688A', vein: '#DFF4FF' },
    cloudTint: 0xf0faff,
    cloudSpeed: 11,
    ambientType: 'snow',
    ambientColor: 0xffffff,
    resource: {
      id: 'frost_crystals',
      name: 'Frost Gems',
      emoji: '❄️',
      color: '#38bdf8',
      defaultAmount: 35,
    },
    mapPosition: { xPct: 12, yPct: 68 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'ice_peak', poiKind: 'ice_peak' },
      { gridX: 4, gridY: 1, type: 'ice_crystal' },
      { gridX: 7, gridY: 1, type: 'snow_pine' },
      { gridX: 11, gridY: 1, type: 'frozen_pond', poiKind: 'water' },
      { gridX: 15, gridY: 1, type: 'ice_peak' },
      { gridX: 16, gridY: 5, type: 'snow_pine' },
      { gridX: 16, gridY: 9, type: 'ice_crystal' },
      { gridX: 16, gridY: 13, type: 'snow_pine' },
      { gridX: 14, gridY: 16, type: 'ice_crystal' },
      { gridX: 9, gridY: 16, type: 'snow_pine' },
      { gridX: 5, gridY: 16, type: 'ice_crystal' },
      { gridX: 1, gridY: 14, type: 'snow_pine' },
      { gridX: 1, gridY: 10, type: 'ice_crystal' },
      { gridX: 1, gridY: 5, type: 'snow_pine' },
    ],
  },
  {
    id: 'ancient_forest',
    order: 6,
    name: 'Ancient Forest',
    unlockPlayerLevel: 100,
    description: 'Khu rừng cổ đại sương sớm với đại thụ tán rộng, dây leo rủ và vườn thảo dược huyền bí.',
    skyColors: { top: '#4D8A7B', bottom: '#B5DFC4' },
    groundColors: {
      primary: '#4C8C4A',
      secondary: '#3D753B',
      accent: '#68B064',
      edge: '#2C592B',
      borderTrim: '#1F401E',
    },
    cliffColors: { top: '#5E4B38', mid: '#453526', dark: '#2B2016', vein: '#57A64B' },
    cloudTint: 0xd9f2e4,
    cloudSpeed: 9,
    ambientType: 'fireflies',
    ambientColor: 0xa3e635,
    resource: {
      id: 'ancient_herbs',
      name: 'Herbs',
      emoji: '🌿',
      color: '#4ade80',
      defaultAmount: 50,
    },
    mapPosition: { xPct: 31, yPct: 72 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'ancient_tree', poiKind: 'ancient_tree' },
      { gridX: 4, gridY: 1, type: 'herb_garden', poiKind: 'garden' },
      { gridX: 8, gridY: 1, type: 'ancient_tree' },
      { gridX: 12, gridY: 1, type: 'flower_bush' },
      { gridX: 15, gridY: 1, type: 'ancient_tree' },
      { gridX: 16, gridY: 5, type: 'vine_cluster' },
      { gridX: 16, gridY: 9, type: 'herb_garden', poiKind: 'garden' },
      { gridX: 16, gridY: 13, type: 'vine_cluster' },
      { gridX: 13, gridY: 16, type: 'flower_bush' },
      { gridX: 9, gridY: 16, type: 'vine_cluster' },
      { gridX: 5, gridY: 16, type: 'pebble_rock' },
      { gridX: 1, gridY: 14, type: 'vine_cluster' },
      { gridX: 1, gridY: 10, type: 'ancient_tree' },
      { gridX: 1, gridY: 6, type: 'flower_bush' },
    ],
  },
  {
    id: 'battle_arena',
    order: 7,
    name: 'Battle Arena',
    unlockPlayerLevel: 150,
    description: 'Đấu trường đá cổ bao quanh bởi khán đài vòng cung, cột đá và cờ hiệu tung bay trong gió.',
    skyColors: { top: '#68ACE5', bottom: '#CFE9FF' },
    groundColors: {
      primary: '#B9B09E',
      secondary: '#A69C8A',
      accent: '#D1C8B6',
      edge: '#7E7668',
      borderTrim: '#5E574C',
    },
    cliffColors: { top: '#80776A', mid: '#615A50', dark: '#423D36' },
    cloudTint: 0xffffff,
    cloudSpeed: 16,
    ambientType: 'wind_dust',
    ambientColor: 0xe2e8f0,
    resource: {
      id: 'valor_crests',
      name: 'Valor',
      emoji: '⚔️',
      color: '#ef4444',
      defaultAmount: 12,
    },
    mapPosition: { xPct: 50, yPct: 72 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'arena_stand', poiKind: 'stand' },
      { gridX: 4, gridY: 1, type: 'banner_red' },
      { gridX: 7, gridY: 1, type: 'arena_stand', poiKind: 'stand' },
      { gridX: 10, gridY: 1, type: 'banner_blue' },
      { gridX: 14, gridY: 1, type: 'arena_pillar' },
      { gridX: 16, gridY: 4, type: 'banner_red' },
      { gridX: 16, gridY: 8, type: 'arena_pillar' },
      { gridX: 16, gridY: 12, type: 'banner_blue' },
      { gridX: 15, gridY: 15, type: 'arena_pillar' },
      { gridX: 11, gridY: 16, type: 'pebble_rock' },
      { gridX: 6, gridY: 16, type: 'pebble_rock' },
      { gridX: 2, gridY: 15, type: 'arena_pillar' },
      { gridX: 1, gridY: 11, type: 'banner_blue' },
      { gridX: 1, gridY: 7, type: 'arena_pillar' },
      { gridX: 1, gridY: 4, type: 'banner_red' },
    ],
  },
  {
    id: 'sky_expedition',
    order: 8,
    name: 'Sky Expedition',
    unlockPlayerLevel: 200,
    description: 'Bến cảng không lưu trên tầng mây với sàn gỗ cầu tàu, cột buồm và khinh khí cầu neo đậu.',
    skyColors: { top: '#4D9BE6', bottom: '#B8E3FF' },
    groundColors: {
      primary: '#A67C52',
      secondary: '#8E6742',
      accent: '#C2976B',
      edge: '#66482D',
      borderTrim: '#4A331E',
    },
    cliffColors: { top: '#7A6B5C', mid: '#594D41', dark: '#383028' },
    cloudTint: 0xffffff,
    cloudSpeed: 24,
    ambientType: 'fast_clouds',
    ambientColor: 0xe0f2fe,
    resource: {
      id: 'sky_fuel',
      name: 'Sky Fuel',
      emoji: '🧭',
      color: '#38bdf8',
      defaultAmount: 18,
    },
    mapPosition: { xPct: 69, yPct: 72 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'docked_airship', poiKind: 'airship' },
      { gridX: 5, gridY: 1, type: 'wooden_mast' },
      { gridX: 9, gridY: 1, type: 'airship_dock', poiKind: 'dock' },
      { gridX: 14, gridY: 1, type: 'wooden_mast' },
      { gridX: 16, gridY: 5, type: 'airship_dock', poiKind: 'dock' },
      { gridX: 16, gridY: 10, type: 'pebble_rock' },
      { gridX: 15, gridY: 15, type: 'wooden_mast' },
      { gridX: 10, gridY: 16, type: 'pebble_rock' },
      { gridX: 5, gridY: 16, type: 'wooden_mast' },
      { gridX: 1, gridY: 13, type: 'airship_dock' },
      { gridX: 1, gridY: 8, type: 'wooden_mast' },
      { gridX: 1, gridY: 4, type: 'pebble_rock' },
    ],
  },
  {
    id: 'dragon_treasury',
    order: 9,
    name: 'Dragon Treasury',
    unlockPlayerLevel: 400,
    description: 'Kho báu hoàng kim với sàn đá cẩm thạch tối viền vàng, cổng vàng rực rỡ và núi châu báu.',
    skyColors: { top: '#3C4F76', bottom: '#C9A46C' },
    groundColors: {
      primary: '#4F4A59',
      secondary: '#413C4A',
      accent: '#696275',
      edge: '#D9A441',
      borderTrim: '#9E7324',
    },
    cliffColors: { top: '#4A4352', mid: '#342E3B', dark: '#1F1B24', vein: '#F5C542' },
    cloudTint: 0xffe0a3,
    cloudSpeed: 12,
    ambientType: 'gold_sparkle',
    ambientColor: 0xf5c542,
    resource: {
      id: 'gold_bullion',
      name: 'Bullion',
      emoji: '👑',
      color: '#facc15',
      defaultAmount: 5,
    },
    mapPosition: { xPct: 88, yPct: 68 },
    perimeterDecor: [
      { gridX: 1, gridY: 1, type: 'gold_gate', poiKind: 'gate' },
      { gridX: 5, gridY: 1, type: 'gold_mound', poiKind: 'treasure' },
      { gridX: 9, gridY: 1, type: 'gilded_pillar' },
      { gridX: 13, gridY: 1, type: 'gold_mound', poiKind: 'treasure' },
      { gridX: 16, gridY: 3, type: 'gilded_pillar' },
      { gridX: 16, gridY: 7, type: 'treasure_chest', poiKind: 'chest' },
      { gridX: 16, gridY: 11, type: 'gilded_pillar' },
      { gridX: 15, gridY: 15, type: 'gold_mound' },
      { gridX: 10, gridY: 16, type: 'treasure_chest', poiKind: 'chest' },
      { gridX: 6, gridY: 16, type: 'gilded_pillar' },
      { gridX: 2, gridY: 15, type: 'gold_mound' },
      { gridX: 1, gridY: 11, type: 'treasure_chest', poiKind: 'chest' },
      { gridX: 1, gridY: 7, type: 'gilded_pillar' },
      { gridX: 1, gridY: 4, type: 'gold_mound' },
    ],
  },
];

export const ISLANDS_BY_ID: Record<IslandId, IslandConfig> = ISLANDS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<IslandId, IslandConfig>
);
